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
var grid_material:ShaderMaterial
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
	plane.size=Vector2(4.,4.)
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
	# Keep the warm rug unobstructed at the end. While puzzling, the 4 x 4
	# keylines and acceptance/rejection symbols are produced by ONE draw call.
	grid_mesh.visible=goal_mask!=0 or preview_state!=0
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
	_requested_clipped_mask=0
	animate(0.,ORIGINAL_GRID,0,0,0,0,true)
