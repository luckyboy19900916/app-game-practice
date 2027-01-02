extends RefCounted
## Material-only invalid placement cue. No duplicate cat meshes, writes to
## movement, clock, source material, textures, occupancy or scoring.
const WEAVE=preload("res://assets/feedback/invalid-knit.gdshader")
var bodies:Array=[]
var parts:Array=[]
var ink:=ShaderMaterial.new()
var detail_ink:=ShaderMaterial.new()
var active_index:=-1
var last_frame:=Transform3D.IDENTITY
var has_frame:=false
var assignments:=0
func bind(cats:Array)->void:
	bodies=cats.duplicate()
	parts.clear()
	ink.shader=WEAVE
	detail_ink.shader=WEAVE
	detail_ink.set_shader_parameter("veil",.40)
	for actor in bodies:
		var pieces:Array=[]
		for candidate in actor.find_children("*","MeshInstance3D",true,false):
			var node:=candidate as MeshInstance3D
			if node==null or node.mesh==null:continue
			var id:=String(node.name).to_lower()
			var is_detail:bool=id.contains("eye") or id.contains("lid") or id.contains("nose") or id.contains("whisk")
			pieces.append([node,node.material_overlay,is_detail])
		parts.append(pieces)
func _write(index:int,on:bool)->void:
	if index<0 or index>=parts.size():return
	for item in parts[index]:
		var part:MeshInstance3D=item[0]
		if not is_instance_valid(part):continue
		if on:part.material_overlay=detail_ink if bool(item[2]) else ink
		else:part.material_overlay=item[1]
		assignments+=1
func set_target(index:int)->void:
	if index<0 or index>=bodies.size():index=-1
	if index!=active_index:
		_write(active_index,false)
		active_index=index
		has_frame=false
		_write(active_index,true)
	if active_index<0:return
	var root3:Node3D=bodies[active_index]
	var basis_now:=root3.global_transform
	if has_frame and basis_now.is_equal_approx(last_frame):return
	has_frame=true
	last_frame=basis_now
	var garment_frame:=basis_now.affine_inverse()
	ink.set_shader_parameter("coat_from_world",garment_frame)
	detail_ink.set_shader_parameter("coat_from_world",garment_frame)
func probe()->Dictionary:
	var counts:=PackedInt32Array()
	var assigned:=PackedInt32Array()
	var restored:=true
	for i in range(parts.size()):
		var found:=0
		for item in parts[i]:
			var n:MeshInstance3D=item[0]
			var ours:bool=n.material_overlay==ink or n.material_overlay==detail_ink
			if ours:found+=1
			if i!=active_index and n.material_overlay!=item[1]:restored=false
		counts.append(parts[i].size())
		assigned.append(found)
	return {"active":active_index,"counts":counts,"assigned":assigned,"others_original":restored,"binding_writes":assignments}