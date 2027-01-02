extends Node3D
## Independent room props; no puzzle state mutation. The grid display has
## the exact same 16 cells as the main story and follows the moving sunshine.
const Furniture=preload("res://assets/props/furniture.gd")
const Meshes=preload("res://assets/props/forms.gd")
const GRID_SHADER=preload("res://assets/props/cat-grid.gdshader")
const RUG_Y:=.05
const ORIGINAL_GRID:=Vector2(-2,-2.9)
var grid_root:Node3D
var cell_anchors:Array[Node3D]=[]
var grid_mesh:MeshInstance3D
var solved_overlay:=-1.0
func set_solved_overlay(value:float)->void:
	if absf(solved_overlay-value)<.001:return
	solved_overlay=value
	if grid_material:grid_material.set_shader_parameter("solved_fade",maxf(0.,value) if value>=0. else 1.)
var grid_material:ShaderMaterial
var neutral_puzzle_grid:=false
var room_items:Node3D
var grid_origin:=ORIGINAL_GRID
var occupied_mask:=0
var goal_mask:=0
var preview_mask:=0
var preview_state:=0
var preview_clipped_mask:=0
var _requested_clipped_mask:=0
var _last_feedback_material:=PackedInt32Array([-1,-1,-1,-2,-1,-1])
var _last_clock_tick:=-1000000
var feedback_uniform_writes:=0
const BADGE_CORNERS=[Vector2(-.27,-.27),Vector2(4.27,-.27),Vector2(-.27,4.27),Vector2(4.27,4.27)]
var _drag_camera:Camera3D
var _held_root:=Vector3.INF
var badge_corner:=-1

func set_dragging_root(camera:Camera3D,world_root:Vector3)->void:
	_drag_camera=camera
	_held_root=world_root

func _choose_badge()->int:
	if preview_state==0:return -1
	# Select a visible corner far from the hovered body projected onto the
	# rug. Avoid moving the badge while its current corner remains safe.
	var center:=Vector2(2.,2.)
	var visible:Array[bool]=[true,true,true,true]
	var has_camera:=is_instance_valid(_drag_camera) and is_instance_valid(_drag_camera.get_viewport())
	if _held_root.is_finite():
		center=Vector2(_held_root.x,_held_root.z)-grid_origin
		if has_camera and not _drag_camera.is_position_behind(_held_root):
			var pixel:=_drag_camera.unproject_position(_held_root)
			var ro:=_drag_camera.project_ray_origin(pixel)
			var rd:=_drag_camera.project_ray_normal(pixel)
			if absf(rd.y)>.000001:
				var t:=(RUG_Y-ro.y)/rd.y
				if t>0.:
					var at:=ro+rd*t
					center=Vector2(at.x,at.z)-grid_origin
	else:
		var shown:=preview_mask if preview_mask!=0 else preview_clipped_mask
		var n:=0
		var sum:=Vector2.ZERO
		for i in range(16):
			if (shown&(1<<i))!=0:
				sum+=Vector2(float(i%4)+.5,float(i>>2)+.5);n+=1
		if n>0:center=sum/float(n)
	if has_camera:
		var viewport:=_drag_camera.get_viewport().get_visible_rect().grow(-18.)
		for i in range(4):
			var corner:Vector2=BADGE_CORNERS[i]+grid_origin
			var world:=Vector3(corner.x,RUG_Y,corner.y)
			visible[i]=not _drag_camera.is_position_behind(world) and viewport.has_point(_drag_camera.unproject_position(world))
		if not visible.has(true):visible.fill(true)
	var best:=-1
	var distance:=-1.
	for i in range(4):
		if not visible[i]:continue
		var d:float=BADGE_CORNERS[i].distance_to(center)
		if d>distance:
			best=i;distance=d
	if badge_corner>=0 and visible[badge_corner]:
		var prior:float=BADGE_CORNERS[badge_corner].distance_to(center)
		if prior>=2.4 and distance-prior<.9:return badge_corner
	return best

func _ready()->void:
	room_items=Furniture.new()
	room_items.name="HandcraftedRoomItems"
	add_child(room_items)
	room_items.build()
	grid_root=Meshes.pivot(self,"RealSunGrid",Vector3(ORIGINAL_GRID.x,RUG_Y,ORIGINAL_GRID.y))
	for row in range(4):
		for col in range(4):
			var index:=row*4+col
			var anchor:=Meshes.pivot(grid_root,"Cell%02d"%index,Vector3(col+.5,0.,row+.5))
			anchor.set_meta("cell_index",index)
			cell_anchors.append(anchor)
	grid_material=ShaderMaterial.new()
	grid_material.shader=GRID_SHADER
	var plane:=PlaneMesh.new()
	plane.size=Vector2(5.0,5.0)
	grid_mesh=Meshes.add(grid_root,"SunlitStitchedPlacementHints",plane,grid_material,Vector3(2.,.008,2.))
	grid_mesh.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	animate(0.,ORIGINAL_GRID,0,0,0,0,true)

func set_clipped_mask(value:int)->void:
	_requested_clipped_mask=value&0xffff

func animate(t:float,origin:Vector2,occupied:int,goal:int,preview:int,state:int,reduced:bool=false,clipped:int=-1)->void:
	if grid_origin!=origin:
		grid_origin=origin
		grid_root.position=Vector3(origin.x,RUG_Y,origin.y)
	occupied_mask=occupied&0xffff
	goal_mask=goal&0xffff
	preview_mask=preview&0xffff
	var clip_value:=_requested_clipped_mask if clipped<0 else clipped
	preview_clipped_mask=clip_value&0xffff if state<0 and preview_mask==0 else 0
	preview_state=clampi(state,-1,1)
	# The actual material hover is tagged beside its own footprint in main.
	var selected_badge:=-1
	if selected_badge!=badge_corner:
		badge_corner=selected_badge
		grid_material.set_shader_parameter("badge_corner",badge_corner)
		feedback_uniform_writes+=1
	# Keep the warm rug unobstructed at the end. While puzzling, the 4 x 4
	# keylines and acceptance/rejection symbols are produced by ONE draw call.
	grid_mesh.visible=neutral_puzzle_grid or goal_mask!=0 or preview_state!=0 or (occupied_mask==65535 and solved_overlay>.001)
	# Program parameters change only on actual state transitions. Share one
	# 24 Hz decorative stitch pulse; the placement masks update immediately.
	_cached_uniform(0,"occupied_mask",occupied_mask)
	_cached_uniform(1,"goal_mask",goal_mask)
	_cached_uniform(2,"preview_mask",preview_mask)
	_cached_uniform(3,"preview_state",preview_state)
	_cached_uniform(4,"clipped_mask",preview_clipped_mask)
	var quiet:=1 if reduced else 0
	if _last_feedback_material[5]!=quiet:
		_last_feedback_material[5]=quiet
		grid_material.set_shader_parameter("still_motion",reduced)
		feedback_uniform_writes+=1
	var tick:=0 if reduced or not grid_mesh.visible else floori(t*24.0)
	if tick!=_last_clock_tick:
		_last_clock_tick=tick
		grid_material.set_shader_parameter("clock",float(tick)/24.0)
		feedback_uniform_writes+=1

func _cached_uniform(slot:int,key:StringName,value:int)->void:
	if _last_feedback_material[slot]==value:return
	_last_feedback_material[slot]=value
	grid_material.set_shader_parameter(key,value)
	feedback_uniform_writes+=1

func cell_center(index:int)->Vector3:
	assert(index>=0 and index<16)
	return cell_anchors[index].global_position

func reset()->void:
	_held_root=Vector3.INF;_drag_camera=null
	_requested_clipped_mask=0
	animate(0.,ORIGINAL_GRID,0,0,0,0,true)
