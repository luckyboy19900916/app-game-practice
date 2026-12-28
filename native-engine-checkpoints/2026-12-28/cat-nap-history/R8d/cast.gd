extends Node3D
## R8 original five-cat clay troupe. Immutable sculpt GLBs are rigidly
## registered to the original four-by-four game roots. Motion alone owns
## position, yaw, occupancy and picking. This file only stages character
## expression and the small resting breath; it does not claim the old
## R5 morph rig or the separate R7 physical soft-body prototype.
const IDS:Array[String]=["black","calico","snow","tabby","kit"]
const NAMES:Array[String]=["Black","Calico","Snow","Tabby","Kit"]
const MODEL_DIR:="res://assets/r8-cats/"
const ANATOMICAL_LID=preload("res://assets/story/anatomical-lids.gdshader")
const REST_TAIL=preload("res://assets/story/rest-tail.gdshader")
const REG_OFF:Array[Vector3]=[Vector3(.025,0,0),Vector3.ZERO,Vector3.ZERO,Vector3(-.07,-.0013055466,-.21),Vector3.ZERO]
const REG_YAW:Array[float]=[0.,0.,0.,PI*1.5,0.]
const SOURCE_SHA:Array[String]=[
	"a2806e57393381be6e06f23ff091848520717787578068eda8e3424968ded73f",
	"a7d2961d600ef17509e1bc20daad17c8faa4a82f14176f1a15b1d5a00727c7fc",
	"f1d96af0bf798a10e07b664aff5d023b75eba85d1039b77566c2869828350372",
	"efdad29f05940add55e7956a6cdeed559be5ceadee8fdffef7f7fe89374fb059",
	"1f89f15e734319d854c976e75d5825a5e358addc268ddbbeffb83f57aee75efc"]
const TARGETS:Array[Vector3]=[Vector3(0,.45,-.42),Vector3(0,.44,-.30),Vector3(-.16,.42,-.12),Vector3(-.46,.43,-.46),Vector3(0,.40,-.06)]
const OPEN_BASE:Array[float]=[1.,.76,0.,.88,0.]
const OPEN_PERIOD:Array[float]=[6.7,8.1,13.3,7.6,11.8]
const BLINK_OFFSET:Array[float]=[1.05,4.3,.2,3.17,2.8]
const BREATH_PERIOD:Array[float]=[3.9,4.4,3.5,4.8,3.2]
const BREATH_AMOUNT:Array[float]=[.014,.013,.017,.012,.013]
var cats:Array[Node3D]=[]
var targets:Array[Node3D]=[]
var heads:Array[Node3D]=[]
var joints:Dictionary={}
var asset_ok:=false
# Explicit: the immutable R8 sculpts do NOT have the former R5 blendshapes.
var soft_asset_ok:=false
var _actors:Array[Dictionary]=[]
var _packets:Array[Dictionary]=[]
var _focus_index:=-1
var _last_time:=-1.
var _error_count:=0
var _stage_seen:=-1
var _stage_clock:=0.
var _art_articulation_enabled:=true
var _last_pet_index:=-1
var _pair_black_calico:=false

func _ready()->void:
	for i in range(5):
		var root:=Node3D.new()
		root.name=NAMES[i]
		add_child(root)
		cats.append(root)
		var target:=Marker3D.new()
		target.name=NAMES[i]+"Target"
		root.add_child(target)
		target.position=TARGETS[i]
		targets.append(target)
		joints[NAMES[i]]=root
		joints[NAMES[i]+"Target"]=target
		_packets.append({})
		_actors.append(_load_actor(i,root))
	asset_ok=_error_count==0 and _actors.size()==5
	reset_soft_for_restart()
	animate(0.,0,-1,-1,[0.,0.,0.,0.,0.],[false,false,true,false,false],0.,false)
	print("R8_ORIGINAL_CLAY_CAST ",JSON.stringify({"ready":asset_ok,"cats":5,"source":"five immutable R04 GLBs","mesh_counts":_actors.map(func(a):return a.get("mesh_count",0)),"old_R5_morph_rig":false}))

func _find(parts:Array,token:String)->MeshInstance3D:
	for m in parts:
		if token in String(m.name).to_lower():return m as MeshInstance3D
	return null

func _load_actor(i:int,root:Node3D)->Dictionary:
	var id:=IDS[i]
	var source:=MODEL_DIR+id+".glb"
	var sha:=FileAccess.get_sha256(source)
	var registration:=Node3D.new()
	registration.name="OriginalSculptRegistration"
	root.add_child(registration)
	registration.position=REG_OFF[i];registration.rotation.y=REG_YAW[i]
	var doc:=GLTFDocument.new()
	var st:=GLTFState.new()
	st.handle_binary_image=GLTFState.HANDLE_BINARY_EMBED_AS_UNCOMPRESSED
	var model:Node3D
	if doc.append_from_file(source,st)==OK:model=doc.generate_scene(st) as Node3D
	var state:Dictionary={"id":id,"sha":sha,"registration":registration,"model":model,"mesh_count":0,"eyes":[],"ears":[],"brows":[],
		"breath":null,"sleep":0.,"alert":0.,"hold":0.,"expression":"waiting","placed":false,"reduced":false,
		"eye_open":[],"held":false,"breath_scale":1.,"pose_t":0.,
		"head_pose":null,"head_basis":Basis.IDENTITY,"head_euler":Vector3.ZERO,"paw_pose":null,"paw_basis":Basis.IDENTITY,"paw_euler":Vector3.ZERO,
		"right_paw_pose":null,"right_paw_basis":Basis.IDENTITY,"right_paw_euler":Vector3.ZERO,"right_paw_rest":Vector3.ZERO,"right_paw_offset":Vector3.ZERO,
		"pet_paw_pose":null,"pet_paw_basis":Basis.IDENTITY,"pet_paw_euler":Vector3.ZERO,"gray_first":0.,"gray_echo":0.,
		"kit_peek":{},"peek_amount":0.,"tail_mats":[],"tail_tip_delta":Vector3.ZERO,"physics_owner":false,"pet_at":-100.,"partner_at":-100.,"partner_from":-1,"pet_count":0,"greet_at":-100.,"neighbor_at":-100.,"relationship":0.,"placed_at":-100.}
	if model==null or sha.to_lower()!=SOURCE_SHA[i]:
		_error_count+=1;push_error("R8 sculpt source missing or modified: "+source);heads.append(root);return state
	registration.add_child(model)
	var parts:=model.find_children("*","MeshInstance3D",true,false)
	var actual_parts:Array=[]
	for p in parts:
		if p is MeshInstance3D and p.mesh!=null:actual_parts.append(p)
	state.mesh_count=actual_parts.size()
	var skull:=_find(actual_parts,"feline head")
	if skull==null:skull=_find(actual_parts,"feline skull")
	var trunk:MeshInstance3D
	match id:
		"black":trunk=_find(actual_parts,"belly and shoulder contour")
		"calico":trunk=_find(actual_parts,"long rounded shoulder loin hips")
		"snow":trunk=_find(actual_parts,"diagonal crescent sleeping torso")
		"tabby":trunk=_find(actual_parts,"l-shaped ribcage")
		"kit":trunk=_find(actual_parts,"small rounded chest belly rump")
	var tail:=_find(actual_parts,"tail")
	if skull==null or trunk==null or tail==null or actual_parts.size()<20:
		_error_count+=1;push_error("R8 authored anatomy incomplete: "+id)
	heads.append(skull if skull else root)
	joints[NAMES[i]+"Head"]=skull if skull else root
	if trunk:joints[NAMES[i]+"Body"]=trunk
	if tail:joints[NAMES[i]+"Tail"]=tail
	if tail and i in [3,4]:state.tail_mats=_bind_rest_tail(tail,i)
	if trunk:state.breath=_breath_pivot(model,trunk)
	for side in [1,-1]:
		var ear:=_find_side(actual_parts,"ear cup",side)
		if ear:
			var ep:=_ear_pivot(model,ear)
			state.ears.append({"pivot":ep,"side":side})
			joints[NAMES[i]+"Ear"+("R" if side==1 else "L")]=ear
		else:
			_error_count+=1;push_error("Missing sculpt ear "+id)
		var eye:=_make_eye(model,actual_parts,side,i)
		if not eye.is_empty():
			state.eyes.append(eye)
			joints[NAMES[i]+"Eye"+("R" if side==1 else "L")]=eye.anchor
		var brow:=_find_side(actual_parts,"brow",side)
		if brow:state.brows.append({"node":brow,"rest":brow.position,"side":side})
	if i in [0,1,3] and state.eyes.size()!=2:
		_error_count+=1;push_error("R8 open-eye sculpt binding failed "+id)
	if i in [2,4]:
		# The sleepy ivory cat and milk-tooth ginger kitten already have
		# softly curved original 3D eyelids: preserve their smiles.
		var lid_token:="sleeping curved upper lid" if i==2 else "happy crescent eyelid"
		for side in [1,-1]:
			var lid:=_find_side(actual_parts,lid_token,side)
			if lid:joints[NAMES[i]+"Lid"+("R" if side==1 else "L")]=lid
			else:_error_count+=1
			if i==4 and side==-1 and lid and skull:
				state.kit_peek=_make_kit_peek(model,skull,lid,side)
	if skull:
		state.head_pose=_head_pivot(model,skull,actual_parts,state)
		state.head_basis=state.head_pose.basis
		for e in state.ears:e.rest_basis=e.pivot.basis
		for b in state.brows:b.rest=b.node.position
	if i==1:
		state.paw_pose=_calico_paw_pivot(model,actual_parts)
		if state.paw_pose:state.paw_basis=state.paw_pose.basis
		state.right_paw_pose=_calico_right_paw_pivot(model,actual_parts)
		if state.right_paw_pose:
			state.right_paw_basis=state.right_paw_pose.basis;state.right_paw_rest=state.right_paw_pose.position
	if i in [0,4]:
		state.pet_paw_pose=_bind_pet_paw(model,actual_parts,i)
		if state.pet_paw_pose:state.pet_paw_basis=state.pet_paw_pose.basis
	return state

func _face_part(label:String)->bool:
	var n:=label.to_lower()
	return "feline head" in n or "feline skull" in n or "cheek mass" in n or "muzzle cushion" in n or "whisker" in n or "mouth " in n or "button nose" in n or "brow" in n or "forehead" in n or "eyelid" in n or "upper lid" in n or "eye surround" in n or "iris" in n or "pupil" in n or "catchlight" in n or "ear cup" in n

func _head_pivot(model:Node3D,skull:MeshInstance3D,parts:Array,state:Dictionary)->Node3D:
	# Move the REAL full head cluster around the neck, never independently
	# drift eyes, face or ears. Small angles preserve the authored shoulder
	# connection and keep the core inside its assigned silhouette.
	var tf:=model.global_transform.affine_inverse()*skull.global_transform
	var basis:=tf.basis.orthonormalized()
	var s:=tf.basis.x.length()/.405
	var pivot:=Node3D.new();pivot.name="HeadGazeAtNeck"
	model.add_child(pivot)
	pivot.transform=Transform3D(basis,tf.origin+basis*Vector3(0.,-.062*s,.115*s))
	var groups:Array=[]
	for e in state.eyes:groups.append(e.anchor)
	for e in state.ears:groups.append(e.pivot)
	if not state.kit_peek.is_empty():groups.append(state.kit_peek.anchor)
	# Keep each existing eye/ear cluster grouped and its rest transform exact.
	for node in groups:node.reparent(pivot,true)
	for m in parts:
		if not _face_part(String(m.name)):continue
		var grouped:=false
		for gr in groups:
			if gr.is_ancestor_of(m):grouped=true;break
		if not grouped:m.reparent(pivot,true)
	return pivot

func _calico_paw_pivot(model:Node3D,parts:Array)->Node3D:
	var shoulder:=_find(parts,"calico left relaxed shoulder")
	var limb:=_find(parts,"calico short bent shoulder elbow foreleg")
	if not shoulder or not limb:return null
	var anchor:=model.global_transform.affine_inverse()*(shoulder.global_transform*shoulder.get_aabb().get_center())
	var p:=Node3D.new();p.name="CalicoWholeBentFrontLeg"
	model.add_child(p);p.position=anchor
	# One continuous arm/elbow/palm/toe cluster, not a floating mitten.
	# The very small kneading arc starts from the real shoulder seam.
	for n in parts:
		var label:=String(n.name).to_lower()
		if n==shoulder or n==limb or "calico reaching upturned left paw" in label:n.reparent(p,true)
	return p

func _calico_right_paw_pivot(model:Node3D,parts:Array)->Node3D:
	var shoulder:=_find(parts,"calico right shoulder")
	var limb:=_find(parts,"calico right curved upper foreleg")
	if not shoulder or not limb:return null
	var anchor:=model.global_transform.affine_inverse()*(shoulder.global_transform*shoulder.get_aabb().get_center())
	var p:=Node3D.new();p.name="WholeRightForepawTowardBlack"
	model.add_child(p);p.position=anchor
	for n in parts:
		var label:=String(n.name).to_lower()
		if n==shoulder or n==limb or "calico right forepaw over chest" in label:n.reparent(p,true)
	return p

func _bind_pet_paw(model:Node3D,parts:Array,i:int)->Node3D:
	# Only the actual joint/arm/whole pad-and-toe group, never a loose
	# hand-like mitt. Inward local tuck after pet is different from the
	# calico reach and is absent while the real body overlay owns pose.
	var shoulder:=_find(parts,"bent right elbow" if i==0 else "kit little bent shoulder 1")
	if not shoulder:return null
	var anchor:=model.global_transform.affine_inverse()*(shoulder.global_transform*shoulder.get_aabb().get_center())
	var p:=Node3D.new();p.name="BlackWholeFoldedForeleg" if i==0 else "KitWholeOneShortForefoot"
	model.add_child(p);p.position=anchor
	for n in parts:
		var label:=String(n.name).to_lower()
		if i==0:
			if n==shoulder or "soft connecting folded forearm" in label or "relaxed folded front paw" in label:n.reparent(p,true)
		else:
			if n==shoulder or "kit short front foot 1" in label:n.reparent(p,true)
	return p

func _eye_target_offset(eye:Dictionary,target:int,strength:float)->Vector2:
	if target<0 or target>=heads.size() or strength<=0.:return Vector2.ZERO
	# The actual neighboring nose is in WORLD space. A sideways grey
	# cat has a different local eye plane from an upright calico; using
	# world-to-eye direction avoids making every resident look left.
	var a:Node3D=eye.anchor
	var direction:=a.global_transform.basis.orthonormalized().inverse()*(heads[target].global_position-a.global_position)
	var plane:=Vector2(direction.x,direction.z)
	if plane.length()<.0001:return Vector2.ZERO
	return plane.normalized()*Vector2(.016,.013)*clampf(strength,0.,1.)

func _ellipsoid_inverse(anchor:Node3D,mi:MeshInstance3D)->Transform3D:
	var box:=mi.get_aabb()
	var e:=box.size*.5
	e=Vector3(maxf(.0001,e.x),maxf(.0001,e.y),maxf(.0001,e.z))
	var sphere:=anchor.global_transform.affine_inverse()*mi.global_transform*Transform3D(Basis.IDENTITY.scaled(e),box.get_center())
	return sphere.affine_inverse()

func _sample_lid_skin(skull:MeshInstance3D,anchor:Node3D)->Dictionary:
	# Skin pigment is the actual forehead under this eye. This matters
	# especially for the calico: cream/orange/dark facial patches should
	# NOT receive one identical beige eyelid. Read original PBR + the
	# nearest painted vertex colors, without altering the frozen source.
	var color:=Color.WHITE;var tint:=Vector3.ONE
	var rough:=.83;var metal:=0.;var spec:=.5
	if skull!=null and skull.mesh!=null:
		var original:=skull.get_active_material(0) as StandardMaterial3D
		if original:
			color=original.albedo_color;rough=original.roughness;metal=original.metallic;spec=original.metallic_specular
			if original.vertex_color_use_as_albedo:
				var near:=INF;var nearest:=Vector3.ZERO
				var q:=anchor.global_position
				var weighted:=Vector3.ZERO;var total:=0.
				for j in range(skull.mesh.get_surface_count()):
					var arr:=skull.mesh.surface_get_arrays(j)
					var vv:PackedVector3Array=arr[Mesh.ARRAY_VERTEX]
					var cc=arr[Mesh.ARRAY_COLOR]
					if not cc is PackedColorArray or cc.size()!=vv.size():continue
					for k in range(vv.size()):
						var w:=skull.global_transform*vv[k]
						var d:=q.distance_squared_to(w)
						if d<near:near=d;nearest=w
				if near<INF:
					for j in range(skull.mesh.get_surface_count()):
						var arr:=skull.mesh.surface_get_arrays(j)
						var vv:PackedVector3Array=arr[Mesh.ARRAY_VERTEX]
						var cc=arr[Mesh.ARRAY_COLOR]
						if not cc is PackedColorArray or cc.size()!=vv.size():continue
						for k in range(vv.size()):
							var d:=nearest.distance_to(skull.global_transform*vv[k])
							if d>.052:continue
							var w:=1./maxf(.004,d)
							weighted+=Vector3(cc[k].r,cc[k].g,cc[k].b)*w;total+=w
				if total>0.:tint=weighted/total
	return {"albedo":color,"tint":tint,"rough":rough,"metal":metal,"spec":spec}

func _lid_patch_mesh(side:float)->ArrayMesh:
	# Parametric actual surface: long horizontal arcs close to a point
	# at the inner and outer corners. Vertex shader raises this real
	# triangulated skin onto the eye's measured forehead envelope.
	const NX:=26
	const NY:=9
	var p:=PackedVector3Array();var uv:=PackedVector2Array();var norms:=PackedVector3Array();var ids:=PackedInt32Array()
	for y in range(NY+1):
		for x in range(NX+1):
			var s:=float(x)/NX;var v:=float(y)/NY
			p.append(Vector3((s*2.-1.)*.15,.04,side*.1*v))
			uv.append(Vector2(s,v));norms.append(Vector3.UP)
	for y in range(NY):
		for x in range(NX):
			var a:=y*(NX+1)+x;var b:=a+1;var c:=(y+1)*(NX+1)+x;var d:=c+1
			ids.append_array(PackedInt32Array([a,c,b,b,c,d]))
	var arr:=[];arr.resize(Mesh.ARRAY_MAX)
	arr[Mesh.ARRAY_VERTEX]=p;arr[Mesh.ARRAY_NORMAL]=norms;arr[Mesh.ARRAY_TEX_UV]=uv;arr[Mesh.ARRAY_INDEX]=ids
	var mesh:=ArrayMesh.new();mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arr)
	mesh.custom_aabb=AABB(Vector3(-.30,-.25,-.30),Vector3(.60,.60,.60))
	return mesh

func _bind_anatomical_lids(anchor:Node3D,parts:Array,skull:MeshInstance3D,half_w:float,half_h:float,i:int)->Dictionary:
	var pigment:=_sample_lid_skin(skull,anchor)
	var skins:Array[ShaderMaterial]=[]
	var shells:Array[MeshInstance3D]=[]
	var valid_parts:Array[MeshInstance3D]=[]
	for node in parts:
		if node is MeshInstance3D and node.mesh:valid_parts.append(node)
	for side in [-1.,1.]:
		var node:=MeshInstance3D.new()
		node.name="SculptedUpper3DLid" if side<0. else "SculptedLower3DLid"
		node.mesh=_lid_patch_mesh(side)
		var m:=ShaderMaterial.new();m.shader=ANATOMICAL_LID
		m.set_shader_parameter("skin_albedo",pigment.albedo)
		m.set_shader_parameter("skin_vertex_sample",pigment.tint)
		m.set_shader_parameter("skin_roughness",pigment.rough)
		m.set_shader_parameter("skin_metallic",pigment.metal)
		m.set_shader_parameter("skin_specular",pigment.spec)
		m.set_shader_parameter("half_width",half_w)
		m.set_shader_parameter("half_height",half_h)
		m.set_shader_parameter("lid_side",side)
		m.set_shader_parameter("almond_power",[.83,1.06,1.,.96,1.12][i])
		m.set_shader_parameter("lid_arc",half_h*.16)
		m.set_shader_parameter("aperture",1.)
		node.material_override=m;node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		anchor.add_child(node);node.visible=false
		shells.append(node);skins.append(m)
	return {"shells":shells,"materials":skins,"layers":valid_parts,"skull":skull}

func _refresh_eyelids(eye:Dictionary)->void:
	var data:Dictionary=eye.get("lid_data",{})
	if data.is_empty():return
	var amount:float=eye.get("open_amount",1.)
	var enabled:=amount>=.18 and amount<.965
	for node in data.shells:node.visible=enabled
	if not enabled:return
	var anchor:Node3D=eye.anchor
	for m in data.materials:
		m.set_shader_parameter("aperture",amount)
		m.set_shader_parameter("layer_count",data.layers.size())
		if data.skull:m.set_shader_parameter("skull_inverse",_ellipsoid_inverse(anchor,data.skull))
		for j in range(mini(4,data.layers.size())):
			m.set_shader_parameter("eye"+str(j)+"_inverse",_ellipsoid_inverse(anchor,data.layers[j]))

func _front_lid_y_cpu(inv:Transform3D,xz:Vector2)->float:
	var p:=inv*Vector3(xz.x,0.,xz.y)
	var d:=inv.basis*Vector3.UP
	var a:=maxf(.0000001,d.dot(d));var b:=p.dot(d);var c:=p.dot(p)-1.
	var v:=b*b-a*c
	return (-b+sqrt(v))/a if v>=0. else -1000.

func _rounded_lid_union_cpu(a:float,b:float)->float:
	if a< -900.:return b
	if b< -900.:return a
	const k:=.009
	var h:=clampf(.5+.5*(b-a)/k,0.,1.)
	return lerpf(a,b,h)+k*h*(1.-h)

func story_lid_surface_vertices(mi:MeshInstance3D)->PackedVector3Array:
	# Read-only exact CPU reproduction of the actual runtime skin mesh's
	# vertex shader, available to the independent geometry reviewer.
	# Returns mesh-local positions; use mi.global_transform afterward.
	var result:=PackedVector3Array()
	var material:=mi.material_override as ShaderMaterial
	if not material or material.shader!=ANATOMICAL_LID:return result
	var arr:=mi.mesh.surface_get_arrays(0);var uv:PackedVector2Array=arr[Mesh.ARRAY_TEX_UV]
	var count:int=material.get_shader_parameter("layer_count")
	var w:float=material.get_shader_parameter("half_width")
	var h:float=material.get_shader_parameter("half_height")
	var side:float=material.get_shader_parameter("lid_side")
	var amount:float=material.get_shader_parameter("aperture")
	var power:float=material.get_shader_parameter("almond_power")
	var arc:float=material.get_shader_parameter("lid_arc")
	var skull_inverse:Transform3D=material.get_shader_parameter("skull_inverse")
	var layers:Array[Transform3D]=[]
	for j in range(mini(4,count)):layers.append(material.get_shader_parameter("eye"+str(j)+"_inverse"))
	for param in uv:
		var u:=param.x*2.-1.
		var arch:=sqrt(maxf(0.,1.-u*u));var inner:=pow(maxf(0.,1.-u*u),power)
		var center:=h*.11+arc*inner
		var x:=u*w*lerpf(.84,1.14,param.y)
		var zi:=center+side*h*amount*inner*(.81 if side<0. else 1.)
		var zo:=center+side*h*1.45*arch
		var z:=lerpf(zi,zo,param.y);var xz:=Vector2(x,z)
		var y:=_front_lid_y_cpu(skull_inverse,xz)
		for layer in layers:y=_rounded_lid_union_cpu(y,_front_lid_y_cpu(layer,xz))
		if y< -900.:y=-.015
		y+=.0042+.0032*maxf(0.,1.-u*u)*sin(PI*param.y)
		result.append(Vector3(x,y,z))
	return result

func _peek_ellipse(parent:Node3D,label:String,p:Vector3,size:Vector3,col:Color)->MeshInstance3D:
	var material:=StandardMaterial3D.new()
	material.albedo_color=col;material.roughness=.78
	var mesh:=SphereMesh.new();mesh.radius=1.;mesh.height=2.;mesh.radial_segments=20;mesh.rings=12
	mesh.material=material
	var o:=MeshInstance3D.new();o.name=label;o.mesh=mesh
	parent.add_child(o);o.position=p;o.scale=size
	return o

func _make_kit_peek(model:Node3D,skull:MeshInstance3D,original_lid:MeshInstance3D,side:int)->Dictionary:
	# Only the little ginger kitten gets ONE sleepy peek. Use the actual
	# authored skull transform and the R04 facial proportions; this is a
	# separate original geometric sliver, never a copied bitmap/comic decal.
	# The other original smiling sculpted eyelid stays closed.
	var tf:=model.global_transform.affine_inverse()*skull.global_transform
	var s:=tf.basis.x.length()/.405;var face:=tf.basis.orthonormalized()
	var anchor:=Node3D.new();anchor.name="KitOneSleepyEyeAnchor"
	model.add_child(anchor)
	anchor.transform=Transform3D(face*Basis.from_euler(Vector3(.39,-float(side)*.09,0.)),tf.origin+face*Vector3(float(side)*.172,.220,.142)*s)
	var gate:=Node3D.new();gate.name="KitSleepyEyeOpening";anchor.add_child(gate)
	var cocoa:=Color("483039")
	var gold:=Color("b98035")
	_peek_ellipse(gate,"KitPeekEyeRim",Vector3.ZERO,Vector3(.137,.035,.089)*s,cocoa)
	_peek_ellipse(gate,"KitPeekEyeAmber",Vector3(0.,.023,.014)*s,Vector3(.119,.025,.080)*s,gold)
	var pupil:=_peek_ellipse(gate,"KitPeekEyePupil",Vector3(-.010,.040,.021)*s,Vector3(.038,.017,.055)*s,cocoa)
	var glint:=_peek_ellipse(gate,"KitPeekEyeCatchlight",Vector3(-.025,.051,.016)*s,Vector3(.014,.009,.012)*s,Color("e6c292"))
	var lid_data:=_bind_anatomical_lids(anchor,gate.get_children(),skull,.137*s,.089*s,4)
	original_lid.reparent(anchor,true);gate.visible=false
	return {"anchor":anchor,"aperture":gate,"lid":original_lid,"pupil":pupil,"glint":glint,"pupil_rest":pupil.position,"pupil_scale":pupil.scale,"glint_rest":glint.position,"side":side,"lid_data":lid_data,"open_amount":0.}

func _arc_curve(a:Vector3,b:Vector3,c:Vector3,d:Vector3,t:float)->Vector3:
	return .5*((2.*b)+(-a+c)*t+(2.*a-5.*b+4.*c-d)*t*t+(-a+3.*b-3.*c+d)*t*t*t)

func _tail_rail(i:int)->PackedVector3Array:
	# Actual authored R04 tube control stations, in the exported tail
	# MESH-LOCAL Godot coordinates. No proxy end or bounding-box centre.
	var ctrl:Array[Vector3]
	if i==3:
		ctrl=[Vector3(.259,.260,.469),Vector3(.397,.226,.407),Vector3(.608,.183,.30),Vector3(.739,.166,.139),Vector3(.656,.163,-.027),Vector3(.485,.164,-.045),Vector3(.428,.175,.065)]
	else:
		ctrl=[Vector3(.165,.100,.233),Vector3(.272,.094,.297),Vector3(.352,.103,.228),Vector3(.366,.118,.142),Vector3(.322,.136,.068),Vector3(.265,.155,.044),Vector3(.240,.163,.089)]
	var rail:=PackedVector3Array()
	for j in range(ctrl.size()-1):
		for k in range(12):
			rail.append(_arc_curve(ctrl[maxi(0,j-1)],ctrl[j],ctrl[j+1],ctrl[mini(ctrl.size()-1,j+2)],float(k)/12.))
	rail.append(ctrl[-1]);return rail

func _tail_weight(p:Vector3,rail:PackedVector3Array,lengths:PackedFloat32Array,i:int)->float:
	var distance:=INF;var progress:=0.
	for j in range(rail.size()-1):
		var e:=rail[j+1]-rail[j]
		var q:=clampf((p-rail[j]).dot(e)/maxf(.0000001,e.length_squared()),0.,1.)
		var test:=rail[j]+e*q
		var dist:=test.distance_squared_to(p)
		if dist<distance:
			distance=dist;progress=(lengths[j]+q*e.length())/maxf(.0001,lengths[-1])
	var tip_radius:=.028 if i==3 else .016
	if p.distance_to(rail[-1])<=tip_radius:progress=1.
	return pow(smoothstep(.48,1.,progress),1.6)

func _bind_rest_tail(node:MeshInstance3D,i:int)->Array[ShaderMaterial]:
	var mats:Array[ShaderMaterial]=[]
	var rail:=_tail_rail(i)
	var lengths:=PackedFloat32Array([0.])
	for j in range(1,rail.size()):lengths.append(lengths[-1]+rail[j].distance_to(rail[j-1]))
	var old:=node.mesh
	var mesh:=ArrayMesh.new()
	for j in range(old.get_surface_count()):
		var arr:Array=old.surface_get_arrays(j)
		var vv:PackedVector3Array=arr[Mesh.ARRAY_VERTEX]
		var uv2:=PackedVector2Array();uv2.resize(vv.size())
		for k in range(vv.size()):uv2[k]=Vector2(_tail_weight(vv[k],rail,lengths,i),0.)
		arr[Mesh.ARRAY_TEX_UV2]=uv2
		mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arr)
		var original:=node.get_active_material(j) as StandardMaterial3D
		if not original:continue
		var mat:=ShaderMaterial.new();mat.shader=REST_TAIL
		mat.set_shader_parameter("clay_color",original.albedo_color)
		mat.set_shader_parameter("clay_roughness",original.roughness)
		mat.set_shader_parameter("clay_metallic",original.metallic)
		mat.set_shader_parameter("clay_specular",original.metallic_specular)
		mat.set_shader_parameter("vertex_tint",original.vertex_color_use_as_albedo)
		if original.albedo_texture:
			mat.set_shader_parameter("has_texture",true);mat.set_shader_parameter("clay_texture",original.albedo_texture)
		mat.set_shader_parameter("tip_delta",Vector3.ZERO)
		mesh.surface_set_material(j,mat);mats.append(mat)
	node.mesh=mesh
	return mats

func _set_rest_tail(a:Dictionary,d:Vector3)->void:
	a.tail_tip_delta=d
	for m in a.tail_mats:m.set_shader_parameter("tip_delta",d)

func _restore_art_pose(a:Dictionary)->void:
	_set_rest_tail(a,Vector3.ZERO)
	if a.head_pose:a.head_pose.basis=a.head_basis
	if a.paw_pose:a.paw_pose.basis=a.paw_basis
	if a.right_paw_pose:
		a.right_paw_pose.basis=a.right_paw_basis;a.right_paw_pose.position=a.right_paw_rest
	a.right_paw_offset=Vector3.ZERO
	if a.pet_paw_pose:a.pet_paw_pose.basis=a.pet_paw_basis
	a.pet_paw_euler=Vector3.ZERO;a.gray_first=0.;a.gray_echo=0.
	a.head_euler=Vector3.ZERO;a.paw_euler=Vector3.ZERO;a.right_paw_euler=Vector3.ZERO
	for e in a.ears:e.pivot.basis=e.get("rest_basis",Basis.IDENTITY)
	for b in a.brows:b.node.position=b.rest
	if a.breath:a.breath.scale=Vector3.ONE

func set_art_articulation_enabled(enabled:bool)->void:
	# The physical rig can opt out of these small separate local art
	# gestures when it owns a grabbed body's actual deformation.
	_art_articulation_enabled=enabled
	if not enabled:
		for a in _actors:_restore_art_pose(a)

func physics_visual_root(i:int)->Node3D:
	# Exact existing rigid-registration child, including the original
	# asset and its art helpers. The motion overlay may hide this subtree;
	# no extra duplicate mesh is created here.
	return _actors[i].registration as Node3D if i>=0 and i<_actors.size() else null

func model_source_path(i:int)->String:
	return MODEL_DIR+IDS[i]+".glb" if i>=0 and i<IDS.size() else ""

func set_physics_pose_owner(i:int,owned:bool)->void:
	if i<0 or i>=_actors.size():return
	var a:Dictionary=_actors[i]
	if bool(a.physics_owner)==owned:return
	a.physics_owner=owned
	if owned:
		_restore_art_pose(a)
		for eye in a.eyes:_pose_eye(eye,1.,0.,0.)
		if not a.kit_peek.is_empty():_pose_eye(a.kit_peek,0.,0.,0.)
		a.peek_amount=0.;a.breath_scale=1.

func greet(i:int,reduced:bool=false)->void:
	if i<0 or i>=_actors.size():return
	var a:Dictionary=_actors[i]
	if a.model==null:return
	a.greet_at=maxf(0.,_last_time)
	# A deliberate pat is an expression only; no root, mask, or score.
	a.greet_reduced=reduced

func pet(i:int,reduced:bool=false)->bool:
	if i<0 or i>=_actors.size():return false
	var a:Dictionary=_actors[i]
	# Terminal/huddle pet is independent from packing input and must not
	# interfere while the actual rigid/deform overlay owns a moving cat.
	if not bool(a.placed) or bool(a.held) or bool(a.physics_owner):return false
	var t:=maxf(0.,_last_time)
	a.pet_at=-100. if reduced else t;a.pet_count=int(a.pet_count)+1
	a.pet_reduced=reduced
	_last_pet_index=i
	var partner:int=[1,0,-1,1,1][i]
	if partner>=0:
		var b:Dictionary=_actors[partner]
		if b.placed and not b.physics_owner and not b.held:
			b.partner_at=-100. if reduced else t+(.43 if i==3 else .20);b.partner_from=i
	if i in [0,1]:_pair_black_calico=true
	return true

func _pulse(age:float,start:float,rise:float,hold:float,fall:float)->float:
	var x:=age-start
	if x<=0. or x>=rise+hold+fall:return 0.
	return smoothstep(0.,rise,x)*(1.-smoothstep(rise+hold,rise+hold+fall,x))

func _relationship(i:int,stage:int,age:float)->float:
	# Actual adjacent animals settle in their own turns. One gentle
	# exchange, with different time offsets and durations, not periodic
	# synchronized animation painted on every animal at once.
	if i==0:
		if stage==2:return _pulse(age,.22,.48,1.6,1.10)
		if stage==5:return _pulse(age,.55,.56,1.50,1.22)
		if stage==6:return _pulse(age,.18,.50,.95,1.05)
	elif i==1:
		if stage==2:return _pulse(age,.32,.60,1.25,1.0)
		if stage==4:return _pulse(age,.42,.65,1.30,1.20)
		if stage==5:return _pulse(age,1.0,.65,.9,1.3)
	elif i==2:
		if stage==3:return _pulse(age,.54,.65,.80,1.3)
		if stage==5:return _pulse(age,.2,.65,1.0,1.40)
	elif i==3:
		if stage==4:return _pulse(age,.22,.48,1.80,1.1)
		if stage==5:return _pulse(age,.9,.44,1.40,1.25)
		if stage==6:return _pulse(age,.7,.5,.6,.9)
	elif i==4:
		if stage==5:return _pulse(age,.4,.62,.95,1.10)
		if stage==6:return _pulse(age,.24,.56,.46,1.0)
	return 0.

func _find_side(parts:Array,token:String,side:int)->MeshInstance3D:
	var suffix:=" "+str(side)
	for m in parts:
		var label:=String(m.name).to_lower()
		if token in label and (label.ends_with(suffix) or label.ends_with("_"+str(side))):
			return m as MeshInstance3D
	return null

func _breath_pivot(model:Node3D,mesh:MeshInstance3D)->Node3D:
	# Fixed foot-level pivot on the actual belly mesh. No horizontal push,
	# no root scaling, no detached paws: the tiny raised belly breath is
	# used only when relaxing after genuine placement. The original shape
	# is restored completely for grabbing and reduced motion.
	var box:=mesh.get_aabb()
	var p:=box.get_center()
	p.y=box.position.y
	var local:=model.global_transform.affine_inverse()*(mesh.global_transform*p)
	var pivot:=Node3D.new();pivot.name="BellyRestBreath"
	model.add_child(pivot);pivot.position=local
	mesh.reparent(pivot,true)
	return pivot

func _ear_pivot(model:Node3D,mesh:MeshInstance3D)->Node3D:
	var box:=mesh.get_aabb()
	var p:=box.get_center();p.y=box.position.y+box.size.y*.16
	var local:=model.global_transform.affine_inverse()*(mesh.global_transform*p)
	var pivot:=Node3D.new();pivot.name="RealEarBase"
	model.add_child(pivot);pivot.position=local
	mesh.reparent(pivot,true)
	return pivot

func _make_eye(model:Node3D,parts:Array,side:int,i:int)->Dictionary:
	var outer:=_find_side(parts,"eye surround",side)
	if outer==null:return {}
	var iris:=_find_side(parts,"iris",side)
	var pupil:=_find_side(parts,"pupil",side)
	var glint:=_find_side(parts,"catchlight",side)
	if iris==null or pupil==null:return {}
	var tf:=model.global_transform.affine_inverse()*outer.global_transform
	var width:=tf.basis.x.length()
	var thick:=tf.basis.y.length()
	var height:=tf.basis.z.length()
	var anchor:=Node3D.new();anchor.name="AnatomicalEye"+str(side)
	model.add_child(anchor)
	anchor.transform=Transform3D(tf.basis.orthonormalized(),tf.origin)
	var aperture:=Node3D.new();aperture.name="EyeOpening"
	anchor.add_child(aperture)
	for n in [outer,iris,pupil,glint]:
		if n:n.reparent(aperture,true)
	# On a real blink/gradual sleep, a new short clay-dark curved lid
	# replaces the narrow iris rather than showing a squeezed yellow dot.
	# The source eyes and geometry remain unchanged on disk.
	var lid:=_closed_lid(width*.73,thick+.006,i,side)
	lid.name="RestingCurvedEyelid"+str(side)
	anchor.add_child(lid);lid.visible=false
	var skull:=_find(parts,"feline head")
	if skull==null:skull=_find(parts,"feline skull")
	var lid_data:=_bind_anatomical_lids(anchor,[outer,iris,pupil,glint],skull,width,height,i)
	return {"anchor":anchor,"aperture":aperture,"lid":lid,"pupil":pupil,"glint":glint,"pupil_rest":pupil.position,
		"pupil_scale":pupil.scale,"glint_rest":glint.position if glint else Vector3.ZERO,"side":side,"lid_data":lid_data,"open_amount":1.}

func _closed_lid(half_width:float,height:float,i:int,side:int)->MeshInstance3D:
	var color:=Color("383034")
	if i==1:color=Color("51413b")
	elif i==3:color=Color("41403c")
	var material:=StandardMaterial3D.new()
	material.albedo_color=color;material.roughness=.82;material.cull_mode=BaseMaterial3D.CULL_DISABLED
	var verts:=PackedVector3Array();var norms:=PackedVector3Array();var idx:=PackedInt32Array()
	const SEG:=12
	const RING:=7
	for q in range(SEG+1):
		var s:=2.*float(q)/SEG-1.
		var z:=.022*(1.-s*s)
		var pos:=Vector3(s*half_width,height,z)
		var tangent:=Vector3(half_width,0.,-.044*s).normalized()
		var across:=Vector3(tangent.z,0.,-tangent.x).normalized()
		var radius:=.0077*(.40+.60*pow(maxf(0.,1.-s*s),.4))
		for k in range(RING):
			var angle:=TAU*float(k)/RING
			var norm:=Vector3.UP*cos(angle)+across*sin(angle)
			verts.append(pos+norm*radius);norms.append(norm)
	for q in range(SEG):
		for k in range(RING):
			var n:=(k+1)%RING
			var a:=q*RING+k;var b:=q*RING+n;var c:=(q+1)*RING+k;var d:=(q+1)*RING+n
			idx.append_array(PackedInt32Array([a,b,c,b,d,c]))
	var arr:=[];arr.resize(Mesh.ARRAY_MAX)
	arr[Mesh.ARRAY_VERTEX]=verts;arr[Mesh.ARRAY_NORMAL]=norms;arr[Mesh.ARRAY_INDEX]=idx
	var mesh:=ArrayMesh.new();mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arr)
	mesh.surface_set_material(0,material)
	var node:=MeshInstance3D.new();node.mesh=mesh
	return node

func set_focus_cat(index:int)->void:
	# The board already marks the exact target and invalid grip is shown
	# on the actual material by GripFeedback. No always-on outline around
	# every cat; attention is expressed by its own eyes and ears instead.
	_focus_index=index if index>=0 and index<5 else -1

func reset_soft_for_restart()->void:
	_last_time=-1.
	_focus_index=-1
	_stage_seen=-1;_stage_clock=0.
	_last_pet_index=-1;_pair_black_calico=false
	for i in range(_actors.size()):
		var a:Dictionary=_actors[i]
		a.sleep=0.;a.alert=0.;a.hold=0.;a.placed=false;a.held=false
		a.expression="waiting";a.eye_open=[];a.reduced=false;a.breath_scale=1.;a.pose_t=0.
		a.greet_at=-100.;a.neighbor_at=-100.;a.placed_at=-100.;a.relationship=0.;a.peek_amount=0.;a.physics_owner=false
		a.pet_at=-100.;a.partner_at=-100.;a.partner_from=-1;a.pet_count=0
		_restore_art_pose(a)
		_packets[i]={}
		if a.breath:a.breath.scale=Vector3.ONE
		for e in a.ears:e.pivot.basis=e.get("rest_basis",Basis.IDENTITY)
		for b in a.brows:b.node.position=b.rest
		for eye in a.eyes:_pose_eye(eye,1.,0.,0.)
		if not a.kit_peek.is_empty():_pose_eye(a.kit_peek,0.,0.,0.)

func apply_soft_frame(i:int,data:Dictionary,reduced:bool)->void:
	# Real user input, invalid-return and actual root velocity may inform
	# facial attention. They DO NOT masquerade as a five-cat deforming
	# rig; integration of the independent new physics is separate.
	if i<0 or i>=_packets.size():return
	_packets[i]={"held":bool(data.get("held",false)),"dragging":bool(data.get("dragging",false)),
		"velocity_local":data.get("velocity_local",Vector3.ZERO),"release_kind":String(data.get("release_kind","")),
		"release_age":float(data.get("release_age",1.)),"settle":float(data.get("settle",0.)),"reduced":reduced}

func _approach(now:float,target:float,rate:float,dt:float,stop:bool)->float:
	if stop:return target
	return lerpf(now,target,1.-exp(-rate*maxf(dt,0.)))

func _blink(i:int,t:float,reduced:bool)->float:
	if reduced:return 0.
	var phase:=fmod(t+BLINK_OFFSET[i],OPEN_PERIOD[i])
	var s:=phase-(OPEN_PERIOD[i]-.31)
	if s<0. or s>.31:return 0.
	return sin(PI*clampf(s/.31,0.,1.))

func _pose_eye(eye:Dictionary,amount:float,gaze_x:float,gaze_z:float)->void:
	var a:=clampf(amount,0.,1.08)
	# Eye's authored thickness and X width stay fixed; narrow on its
	# actual slanted facial plane. The aperture cap is a gentle curve.
	var closed:=a<.18
	eye.aperture.visible=not closed
	eye.lid.visible=closed
	eye.aperture.scale=Vector3.ONE
	eye.open_amount=a
	var gaze:=Vector3(gaze_x,0.,gaze_z)*smoothstep(.18,.48,a)
	eye.pupil.position=eye.pupil_rest+gaze
	if eye.glint:eye.glint.position=eye.glint_rest+gaze
	_refresh_eyelids(eye)

func animate(t:float,stage:int,moving_index:int,dragging_index:int,landed:Array,asleep:Array,_sleepy:float,reduced:bool)->void:
	var dt:=clampf(t-_last_time,0.,.10) if _last_time>=0. else 1./60.
	_last_time=t
	if stage!=_stage_seen:
		_stage_seen=stage;_stage_clock=t
	var stage_age:=maxf(0.,t-_stage_clock)
	for i in range(_actors.size()):
		var a:Dictionary=_actors[i]
		if a.model==null:continue
		var packet:Dictionary=_packets[i]
		var held:=i==dragging_index or bool(packet.get("held",false))
		var focus:=i==_focus_index or (i==stage and stage<5)
		var placed:=i<stage
		if placed and not a.placed:a.placed_at=t
		var sleeping:=bool(asleep[i]) if i<asleep.size() else false
		var release_kind:String=packet.get("release_kind","")
		var returning:=release_kind!="" and release_kind!="placed" and release_kind!="tap" and not held and not placed
		var active_move:=i==moving_index and not placed
		var resting:=placed or (sleeping and not focus)
		var relationship:=_relationship(i,stage,stage_age) if placed and not held and stage<6 else 0.
		var pet_rise:float=[.27,.36,.22,.31,.19][i]
		var pet_strength:=_pulse(t-float(a.pet_at),0.,pet_rise,.50,.83)
		var friend_strength:=_pulse(t-float(a.partner_at),0.,.35,.52,.91)
		if i==1 and a.partner_from==3:friend_strength=_pulse(t-float(a.partner_at),0.,.38,.64,.77)
		var gray_first:=_pulse(t-float(a.pet_at),.02,.28,.37,.40) if i==3 else 0.
		var gray_echo:=_pulse(t-float(a.pet_at),.94,.24,.34,.43) if i==3 else 0.
		var greet_strength:=_pulse(t-float(a.greet_at),0.,.18,.22,.56)
		if placed and stage>=6:
			relationship=maxf(pet_strength,friend_strength)
			# After a deliberate pat involving the black/calico pair,
			# leave a gentle stable proximity intent, not an eternal
			# automated show. It is a reach into safe space, NOT a claim
			# of actual inter-animal contact.
			if _pair_black_calico and i in [0,1]:relationship=maxf(relationship,.48)
			greet_strength=maxf(greet_strength,pet_strength)
		if held:relationship=0.
		if reduced:
			gray_first=0.;gray_echo=0.
			relationship=.48 if _pair_black_calico and i in [0,1] and placed and stage>=6 else 0.
			greet_strength=0.;pet_strength=0.;friend_strength=0.
		a.relationship=relationship;a.gray_first=gray_first;a.gray_echo=gray_echo
		# Do not close all five eyes as soon as they reach their tiles.
		# The first three open-eyed characters keep distinct drowsy
		# apertures while sharing one sunny patch and settle at different
		# times after the deliberate last goodnight. Snow is content to
		# keep its original sleeping face throughout.
		var settled_target:float=[.88,.96,1.,.92,1.][i]
		if stage>=7:
			var final_delay:float=[1.25,.55,0.,2.45,.72][i]
			settled_target=lerpf(settled_target,1.,smoothstep(final_delay,final_delay+1.60,stage_age))
		var wake_cue:=relationship if stage<6 else maxf(maxf(pet_strength,friend_strength),maxf(gray_first,gray_echo))
		if i in [0,1,3]:settled_target*=1.-.72*wake_cue
		var sleepy_target:=settled_target if resting and not held else 0.
		if greet_strength>0. and i in [0,1,3]:sleepy_target*=1.-.75*greet_strength
		var sleep_speed:float=[2.45,1.95,3.1,1.65,3.25][i]
		a.sleep=_approach(a.sleep,sleepy_target,sleep_speed,dt,reduced)
		a.hold=_approach(a.hold,1. if held else 0.,8. if held else 4.,dt,reduced)
		a.alert=_approach(a.alert,1. if held else .58 if focus and not resting else .25 if active_move else 0.,5.,dt,reduced)
		a.placed=placed;a.held=held;a.reduced=reduced;a.pose_t=t
		var expression:="quiet"
		if held:expression="held"
		elif returning:expression="returning gently"
		elif i==3 and gray_echo>.10:expression="grey answers with cheek and ear"
		elif i==3 and gray_first>.10:expression="grey looks toward calico"
		elif i==1 and a.partner_from==3 and friend_strength>.10:expression="calico returns grey's look"
		elif pet_strength>.12:expression=["petting: blink and tucked paw","petting: soft reach","petting: sleepy ears","petting: chin turn","petting: tucked baby paw"][i]
		elif friend_strength>.14:expression=["returning a look","answering nearby friend","listening","side-ear reply","soft little peek"][i]
		elif greet_strength>.15:expression="gentle greeting"
		elif relationship>.25:
			expression=["curious toward friend","reaching toward friend","listening in sleep","watchful toward friend","drowsy peek"][i]
		elif a.sleep>.92:expression="sleeping"
		elif resting:expression=["drowsy keeping watch","comfortable stretch","dozing","chin resting","baby nap"][i]
		elif i==0 and focus:expression="curious"
		elif i==1 and focus:expression="stretching"
		elif i==2:expression="dozing"
		elif i==3 and focus:expression="wry watchful"
		elif i==4:expression="baby smile"
		a.expression=expression
		if bool(a.physics_owner):
			# The separate native physics mesh owns the visible held/landing
			# body. Keep the original registration pose intact and do not
			# generate a second competing blink, head turn or paw motion.
			a.eye_open=[1.,1.] if not a.eyes.is_empty() else []
			continue

		var open_amount:float=OPEN_BASE[i]
		if i in [0,1,3]:open_amount=lerpf(open_amount,1.04 if i==0 else .94 if i==1 else .97,a.hold)
		open_amount*=1.-float(a.sleep)
		if returning:open_amount*=.86
		var blink:=_blink(i,t,reduced)
		# A deliberate pat also earns a single slow feline blink; the
		# black cat looks back afterwards rather than keeping both eyes
		# squashed into a permanent yellow line.
		var slow_blink:=_pulse(t-float(a.pet_at),.46,.34,.12,.37) if i in [0,3] and not reduced else 0.
		if not held and a.sleep<.90:open_amount*=1.-.98*maxf(blink,slow_blink)
		var velocity:Vector3=packet.get("velocity_local",Vector3.ZERO)
		var gaze:float=[.009,-.008,0.,.013,0.][i]
		var neighbor_gaze:float=[-.017,-.015,0.,.015,0.][i]
		if stage>=6 and _pair_black_calico:
			if i==0:gaze=-.009
			elif i==1 and not (a.partner_from in [3,4] and friend_strength>.13):
				gaze=.009;neighbor_gaze=.015
		gaze+=neighbor_gaze*relationship
		gaze+=clampf(velocity.x*.002,-.011,.011)*float(a.hold) if not reduced else 0.
		var gaze_z:float=-.004*float(a.hold)+.003*greet_strength
		var eye_amounts:Array[float]=[]
		var look_target:=-1
		var look_strength:=relationship
		if i==0 and _pair_black_calico and stage>=6:look_target=1
		if i==1 and stage>=6:
			if a.partner_from in [3,4] and friend_strength>.08:look_target=a.partner_from
			elif _pair_black_calico:look_target=0
		if i==3 and maxf(gray_first,gray_echo)>.05:look_target=1;look_strength=maxf(gray_first,gray_echo)
		for eye in a.eyes:
			var side:int=eye.side
			var side_aperture:=open_amount
			if i==1:side_aperture*=.91 if side==-1 else 1.0
			if i==3:side_aperture*=.73 if side==1 else 1.02
			if i==0 and pet_strength>.12:
				side_aperture=maxf(side_aperture,.91*pet_strength*(1.-slow_blink)) if side==1 else side_aperture*.28
			if i==3 and gray_first>.12:side_aperture=maxf(side_aperture,.83*gray_first*(.88 if side==1 else 1.))
			if i==1 and a.partner_from==3 and friend_strength>.12:side_aperture=maxf(side_aperture,.76*friend_strength*(.92 if side==-1 else 1.))
			var true_gaze:=_eye_target_offset(eye,look_target,look_strength)
			if look_target>=0:
				_pose_eye(eye,side_aperture,true_gaze.x,true_gaze.y)
			else:_pose_eye(eye,side_aperture,gaze,gaze_z)
			eye_amounts.append(side_aperture)
		a.eye_open=eye_amounts
		if not a.kit_peek.is_empty():
			# One relaxed amber slit, not two new round startled eyes.
			# Briefly wakes on a pat/real pickup or a neighbor settling,
			# then the original smiling clay lid receives a slow return.
			var peek_target:=maxf(maxf(.38*float(a.hold),.50*greet_strength),.46*relationship)
			if reduced or not _art_articulation_enabled:peek_target=0.
			a.peek_amount=_approach(a.peek_amount,peek_target,4.4,dt,reduced)
			_pose_eye(a.kit_peek,a.peek_amount,-.004,0.)

		# Full anatomical head group pivots gently from its own neck.
		# At rest each orientation is a little different; gaze toward the
		# actual neighboring cat is a timed exchange. No action updates
		# another cat's root/collision or deforms the held source mesh.
		var allowed:=_art_articulation_enabled and not held
		var rest_bias:Vector3=[Vector3(.1,-1.2,-.6),Vector3(.2,1.1,.4),Vector3(-.4,-1.5,.8),Vector3(.2,1.8,-.7),Vector3(-.6,0,.6)][i]* (1. if placed else 0.)
		var neighbor_head:Vector3=[Vector3(.6,-2.0,-.5),Vector3(.9,3.0,1.0),Vector3(-.8,-3.0,1.1),Vector3(.1,2.3,-1.0),Vector3(-3.8,2.0,1.1)][i]
		var greeting_head:Vector3=[Vector3(-1.9,-1.2,-.6),Vector3(-1.2,-1.8,.8),Vector3(-.8,1.5,.9),Vector3(.7,2.3,-.8),Vector3(-3.4,-1.2,1.2)][i]
		if stage>=6 and i==1:
			if a.partner_from==3 and friend_strength>.13:neighbor_head.y=-3.0
			elif a.partner_from==4 and friend_strength>.13:neighbor_head=Vector3(2.1,.4,.7)
			elif _pair_black_calico:greeting_head.y=1.8
		var target_head:=rest_bias+neighbor_head*relationship+greeting_head*greet_strength
		if i==3:target_head+=Vector3(-1.3,1.5,-.9)*gray_first+Vector3(.85,.62,-1.65)*gray_echo
		target_head*=PI/180.
		if not allowed:target_head=Vector3.ZERO
		if reduced:
			# A chosen final pair can keep its settled static relation with
			# no oscillation. Untouched cats retain the original rest.
			target_head=Vector3(0.,deg_to_rad(-1.6 if i==0 else 1.6),0.) if _pair_black_calico and i in [0,1] and placed and stage>=6 else Vector3.ZERO
		a.head_euler=Vector3.ZERO if not allowed else target_head if reduced else Vector3(a.head_euler).lerp(target_head,1.-exp(-4.5*dt))
		if a.head_pose:a.head_pose.basis=a.head_basis*Basis.from_euler(a.head_euler)
		if a.paw_pose:
			# The calico's entire bent shoulder, elbow, palm and toes make
			# one short relaxed stretch toward the nearby grey cat. A
			# three-degree arc stays inside the original foreleg clearance.
			var left_reply:=friend_strength if a.partner_from==3 else 0.
			var gesture:=maxf(relationship,.62*greet_strength) if allowed and stage<6 else left_reply if allowed and not reduced else 0.
			var paw_target:=Vector3(0.,-3.5,-2.2)*PI/180.*gesture
			a.paw_euler=Vector3.ZERO if not allowed else paw_target if reduced else Vector3(a.paw_euler).lerp(paw_target,1.-exp(-5.0*dt))
			a.paw_pose.basis=a.paw_basis*Basis.from_euler(a.paw_euler)
		if a.right_paw_pose:
			# Real right shoulder + elbow + palm + toes stay one pose
			# cluster. This short arc is towards the black cat's side,
			# bounded within the calico's registered clearing.
			var toward_black:float=0.
			if placed and stage>=6 and _pair_black_calico and allowed:
				toward_black=maxf(.57,pet_strength if i==1 else 0.)
				if a.partner_from==0:toward_black=maxf(toward_black,friend_strength)
			var right_target:=Vector3(0.,5.0,-6.0)*PI/180.*toward_black
			a.right_paw_euler=Vector3.ZERO if not allowed else right_target if reduced else Vector3(a.right_paw_euler).lerp(right_target,1.-exp(-4.8*dt))
			a.right_paw_pose.basis=a.right_paw_basis*Basis.from_euler(a.right_paw_euler)
			# Entire attached shoulder/elbow/palm/toes are closer in the
			# true measured X+/Y+/Z- direction; not an isolated drifting paw.
			var shoulder_target:=Vector3(.024,.004,-.003)*toward_black
			a.right_paw_offset=Vector3.ZERO if not allowed else shoulder_target if reduced else Vector3(a.right_paw_offset).lerp(shoulder_target,1.-exp(-4.8*dt))
			a.right_paw_pose.position=a.right_paw_rest+a.right_paw_offset
		if a.pet_paw_pose:
			var pulse:=_pulse(t-float(a.pet_at),.33,.35,.42,.76) if i==0 else _pulse(t-float(a.pet_at),.12,.26,.40,.58)
			if not allowed or reduced:pulse=0.
			var tuck:Vector3=Vector3(0.,5.,8.) if i==0 else Vector3(-11.,0.,6.)
			a.pet_paw_euler=Vector3.ZERO if not allowed or reduced else Vector3(a.pet_paw_euler).lerp(tuck*PI/180.*pulse,1.-exp(-6.*dt))
			a.pet_paw_pose.basis=a.pet_paw_basis*Basis.from_euler(a.pet_paw_euler)

		# Real ear cups at the base of the connected head. Black turns
		# one ear, grey inclines the opposite ear, Snow hears a neighbor
		# but keeps sleeping, kitten perks briefly. The tiny base rotations
		# are deliberately different instead of five synchronized wags.
		for e in a.ears:
			var side:float=float(e.side)
			var personality:float=1.0 if i==0 else .72 if i==1 else .45 if i==2 else .68 if i==3 else 1.12
			var unequal:float=.45 if (i==2 and side<0.) or (i==3 and side>0.) else 1.
			var turn:float=[1.9,1.3,3.0,2.1,2.7][i]*relationship*(1. if side>0. else .35)
			if i==3:turn+=4.2*gray_echo*(1. if side<0. else .30)
			var angle:float=deg_to_rad(2.1*float(a.alert)*personality*unequal+2.8*float(a.hold)*personality*unequal+turn+2.4*greet_strength*unequal)
			if returning:angle=-deg_to_rad(2.0)*personality*unequal
			if reduced or not _art_articulation_enabled:angle=0.
			e.pivot.basis=e.get("rest_basis",Basis.IDENTITY)*Basis.from_euler(Vector3(-angle*.38,angle*.22*side,-angle*side))
		for brow in a.brows:
			var bump:float=(.006 if i==4 else .003 if i==2 else 0.)*maxf(float(a.hold),.7*greet_strength)
			if reduced or not _art_articulation_enabled:bump=0.
			brow.node.position=brow.rest+Vector3(0.,bump,0.)
		var breath:=1.
		if resting and not held and not reduced and a.breath and _art_articulation_enabled:
			var wave:=.5-.5*cos(TAU*(t/BREATH_PERIOD[i]+float(i)*.137))
			breath=1.+BREATH_AMOUNT[i]*wave*float(a.sleep)
		if a.breath:a.breath.scale=Vector3(1.,breath,1.)
		a.breath_scale=breath
		# Grey and the baby have one late, quiet inward curl of only the
		# authored tail's free end after being patted. The material and
		# real tail root remain unchanged. Suppress it in reduced mode,
		# when grabbed/physically owned, or on restart.
		if not a.tail_mats.is_empty():
			var tail_pulse:=_pulse(t-float(a.pet_at),.44,.42,.16,.70) if allowed and not reduced and placed else 0.
			var local_delta:=Vector3(-.0062,.009,.0148) if i==3 else Vector3(-.006,.007,.0115)
			_set_rest_tail(a,local_delta*tail_pulse)
		# Head rotations update the actual local eye-plane masks in the
		# same frame; no stale frame of a floating or squashed eye.
		for eye in a.eyes:_refresh_eyelids(eye)
		if not a.kit_peek.is_empty():_refresh_eyelids(a.kit_peek)

func r8_probe(i:int)->Dictionary:
	if i<0 or i>=_actors.size():return {}
	var a:Dictionary=_actors[i]
	return {"id":a.id,"source_sha256":a.sha,"actual_mesh_count":a.mesh_count,"expression":a.expression,
		"asset_valid":a.model!=null and a.sha.to_lower()==SOURCE_SHA[i],"eye_apertures":a.eye_open.duplicate(),
		"closed_eyes_authored":i in [2,4],"held":a.held,"placed":a.placed,
		"reduced_stable":bool(a.reduced) and absf(float(a.breath_scale)-1.)<.000001,
		"breath_scale":a.breath_scale,"relationship_gesture":a.relationship,"head_pose_radians":a.head_euler,"paw_pose_radians":a.paw_euler,
		"kit_peek_aperture":a.peek_amount,"true_eye_aperture_mask":false,"real_3d_skin_lids":true,"tail_tip_delta":a.tail_tip_delta,"tail_tip_flex_enabled":not a.tail_mats.is_empty(),"right_paw_pose_radians":a.right_paw_euler,"right_paw_offset_m":a.right_paw_offset,"pet_paw_pose_radians":a.pet_paw_euler,"gray_first_look":a.gray_first,"gray_echo":a.gray_echo,"pet_count":a.pet_count,"pet_partner":a.partner_from,"paired_black_calico":_pair_black_calico,"physics_pose_owner":a.physics_owner,"art_articulation_enabled":_art_articulation_enabled,"soft_body_integrated":false,"registration_offset":REG_OFF[i],"registration_yaw":REG_YAW[i]}

func soft_probe(i:int)->Dictionary:
	# Compatibility with historical inspector, never a false pass.
	var p:=r8_probe(i)
	p["enabled"]=false;p["names"]=[];p["actual"]=PackedFloat32Array()
	p["mesh_count"]=0
	return p









