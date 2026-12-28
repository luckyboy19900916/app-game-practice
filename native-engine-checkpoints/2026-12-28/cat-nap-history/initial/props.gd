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

func animate(t:float,origin:Vector2,occupied:int,goal:int,preview:int,state:int,reduced:bool=false)->void:
	grid_origin=origin
	grid_root.position=Vector3(origin.x,RUG_Y,origin.y)
	occupied_mask=occupied&0xffff
	goal_mask=goal&0xffff
	preview_mask=preview&0xffff
	preview_state=clampi(state,-1,1)
	grid_material.set_shader_parameter("occupied_mask",occupied_mask)
	grid_material.set_shader_parameter("goal_mask",goal_mask)
	grid_material.set_shader_parameter("preview_mask",preview_mask)
	grid_material.set_shader_parameter("preview_state",preview_state)
	grid_material.set_shader_parameter("clock",0. if reduced else t)
	grid_material.set_shader_parameter("still_motion",reduced)
	# No rigid visual squares/cloud over the underlying sunlit wool.
	grid_mesh.visible=occupied_mask!=0 or goal_mask!=0 or preview_state!=0

func cell_center(index:int)->Vector3:
	assert(index>=0 and index<16)
	return cell_anchors[index].global_position

func reset()->void:
	animate(0.,ORIGINAL_GRID,0,0,0,0,true)
