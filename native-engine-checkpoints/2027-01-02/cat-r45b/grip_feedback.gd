extends RefCounted
## U: keep invalid-placement state and a truthful mesh/overlay probe, but
## never paint the cat. The authoritative board owns the red hatch, cross,
## clipped cells and explanatory feedback. An original material remains
## unchanged throughout held, illegal, valid and cancelled placement.
## WEAVE is referenced only to recognize and clear a stale legacy overlay;
## no ShaderMaterial is allocated or installed by this driver.
const WEAVE=preload("res://assets/feedback/invalid-knit.gdshader")
var bodies:Array=[]
var parts:Array=[]
var active_index:=-1
var assignments:=0

func _legacy_overlay(material:Material)->bool:
	if not material is ShaderMaterial:return false
	var shader:Shader=(material as ShaderMaterial).shader
	return shader!=null and (shader==WEAVE or shader.resource_path==WEAVE.resource_path)

func _restore_retired(index:int)->void:
	if index<0 or index>=parts.size():return
	for item in parts[index]:
		var part:MeshInstance3D=item[0]
		if not is_instance_valid(part):continue
		# Do not erase an unrelated overlay installed by another system.
		# Only a known legacy error weave can be replaced by the exact
		# previously captured original overlay, including a null original.
		if _legacy_overlay(part.material_overlay):
			part.material_overlay=item[1]
			assignments+=1

func bind(cats:Array)->void:
	# A rebind clears old known-weave assignments before taking a new
	# receipt. Fresh ordinary U actors never take this restoration path.
	for i in range(parts.size()):_restore_retired(i)
	bodies=cats.duplicate()
	parts.clear()
	active_index=-1
	for actor in bodies:
		var pieces:Array=[]
		for candidate in actor.find_children("*","MeshInstance3D",true,false):
			var node:=candidate as MeshInstance3D
			if node==null or node.mesh==null:continue
			var original:Material=node.material_overlay
			# An already-stale retired weave on a never-before-bound mesh
			# has no recoverable preceding overlay. Clear only that retired
			# pass, revealing the intact base/surface material; never guess
			# or modify any source material. All unrelated overlays survive.
			if _legacy_overlay(original):
				node.material_overlay=null
				original=null
				assignments+=1
			pieces.append([node,original])
		parts.append(pieces)

func set_target(index:int)->void:
	if index<0 or index>=bodies.size():index=-1
	if index!=active_index:
		# Retired external activation, if any, is cleaned at each state
		# transition. Normal U placement performs no overlay writes.
		for i in range(parts.size()):_restore_retired(i)
		active_index=index
	elif active_index>=0:
		# Also clean a stale legacy overlay injected on the active actor
		# after bind; ordinary repeated updates remain assignment-free.
		_restore_retired(active_index)

func probe()->Dictionary:
	var counts:=PackedInt32Array()
	var assigned:=PackedInt32Array()
	var restored:=true
	for i in range(parts.size()):
		var found:=0
		var actual:=0
		for item in parts[i]:
			var n:MeshInstance3D=item[0]
			if not is_instance_valid(n):continue
			actual+=1
			if _legacy_overlay(n.material_overlay):found+=1
			# In U the active cat is also required to retain its original.
			# Report actual material state; never fabricate zero assignments.
			if n.material_overlay!=item[1]:restored=false
		counts.append(actual)
		assigned.append(found)
	return {"active":active_index,"counts":counts,"assigned":assigned,"others_original":restored,"all_original":restored,"binding_writes":assignments}
