extends Node3D
## R8 original five-cat clay troupe. Immutable sculpt GLBs are rigidly
## registered to the original four-by-four game roots. Motion alone owns
## position, yaw, occupancy and picking. This file only stages character
## expression and the small resting breath; it does not claim the old
## R5 morph rig or the separate R7 physical soft-body prototype.
const IDS:Array[String]=["black","calico","snow","tabby","kit"]
const NAMES:Array[String]=["Black","Calico","Snow","Tabby","Kit"]
const MODEL_DIR:="res://assets/r8-cats/"
const WholeKitSkin=preload("res://assets/player-nest/whole_kit_skin.gd")
const KIT_SOURCE="res://assets/player-nest/Mikan_SideRest.glb"
var kit_rig
const ANATOMICAL_LID=preload("res://assets/story/anatomical-lids.gdshader")
const AFTERNOON_BODY=preload("res://assets/story/afternoon-body.gdshader")
const REST_TAIL=preload("res://assets/story/rest-tail.gdshader")
const REG_OFF:Array[Vector3]=[Vector3(.025,0,0),Vector3.ZERO,Vector3.ZERO,Vector3(-.07,-.0013055466,-.21),Vector3.ZERO]
const REG_YAW:Array[float]=[0.,0.,0.,PI*1.5,0.]
const SOURCE_SHA:Array[String]=[
	"a2806e57393381be6e06f23ff091848520717787578068eda8e3424968ded73f",
	"a7d2961d600ef17509e1bc20daad17c8faa4a82f14176f1a15b1d5a00727c7fc",
	"f1d96af0bf798a10e07b664aff5d023b75eba85d1039b77566c2869828350372",
	"efdad29f05940add55e7956a6cdeed559be5ceadee8fdffef7f7fe89374fb059",
	"ccc0240a7c015c5b9cac4c1f6f88157a108d846ae1befea85770550900fc80c4"]
const TARGETS:Array[Vector3]=[Vector3(0,.45,-.42),Vector3(0,.44,-.30),Vector3(-.16,.42,-.12),Vector3(-.46,.43,-.46),Vector3(0,.21,.0)]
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
var _afternoon_diagnostic_zero:=false
const GroundedArt=preload("res://assets/settle/art-grounded.gd")
var living_stroke=preload("res://assets/living-stroke/living_stroke.gd").new()
const AFTERNOON_NATIVE_TAG:="afternoon_native_binding"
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
	print("R42_SHARED_KIT_CAST ",JSON.stringify({"ready":asset_ok,"cats":5,"source":"four unchanged R04 adults and one authentic 21-bone R40b skin","mesh_counts":_actors.map(func(a):return a.get("mesh_count",0)),"old_R5_morph_rig":false}))

func _find(parts:Array,token:String)->MeshInstance3D:
	for m in parts:
		if token in String(m.name).to_lower():return m as MeshInstance3D
	return null

func _load_actor(i:int,root:Node3D)->Dictionary:
	var id:=IDS[i]
	var source:=KIT_SOURCE if i==4 else MODEL_DIR+id+".glb"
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
		"head_pose":null,"head_basis":Basis.IDENTITY,"head_rest_pos":Vector3.ZERO,"head_euler":Vector3.ZERO,"paw_pose":null,"paw_basis":Basis.IDENTITY,"paw_euler":Vector3.ZERO,
		"right_paw_pose":null,"right_paw_basis":Basis.IDENTITY,"right_paw_euler":Vector3.ZERO,"right_paw_rest":Vector3.ZERO,"right_paw_offset":Vector3.ZERO,
		"pet_paw_pose":null,"pet_paw_basis":Basis.IDENTITY,"pet_paw_euler":Vector3.ZERO,"afternoon_front_paw":null,"afternoon_front_paw_basis":Basis.IDENTITY,"afternoon_front_paw_euler":Vector3.ZERO,"gray_first":0.,"gray_echo":0.,
		"kit_peek":{},"peek_amount":0.,"tail_mats":[],"tail_tip_delta":Vector3.ZERO,
		"touch_frame":{},"touch_handled":false,"touch_wrist":null,"touch_wrist_rest":Basis.IDENTITY,"touch_wrist_angle":0.,"touch_body_pose":Vector3.ZERO,"nearby_t":-1.,"nearby_revealed":false,"nearby_reduced":false,"ground_index":i,"ground_frame":{},"ground_angles":Vector3.ZERO,"ground_support":[Vector3.ZERO,Vector3.ZERO,Vector3.ZERO,Vector3.ZERO],"ground_rail":PackedVector3Array(),"ground_lengths":PackedFloat32Array(),"ground_bends":[Vector3.ZERO,Vector3.ZERO,Vector3.ZERO,Vector3.ZERO],"ground_bend_max":0.,"ground_floor_lift":0.,"ground_support_error":0.,"afternoon_parts":[],"afternoon_tail_parts":[],"afternoon_progress":0.,"afternoon_step":0.,"afternoon_gathered":false,"afternoon_reduced":false,"afternoon_front":Vector3.ZERO,"afternoon_belly":Vector3.ZERO,"afternoon_rump":Vector3.ZERO,"afternoon_dir":Vector3.ZERO,"afternoon_last_root":Vector3.ZERO,"afternoon_root_valid":false,"physics_owner":false,"pet_at":-100.,"partner_at":-100.,"partner_from":-1,"pet_count":0,"greet_at":-100.,"neighbor_at":-100.,"relationship":0.,"placed_at":-100.}
	if model==null or sha.to_lower()!=SOURCE_SHA[i]:
		_error_count+=1;push_error("R8 sculpt source missing or modified: "+source);heads.append(root);return state
	registration.add_child(model)
	if i==4:
		kit_rig=WholeKitSkin.new()
		if not kit_rig.setup(root,registration,model):
			_error_count+=1;push_error("Actual whole-kit authored skin binding failed");heads.append(root);return state
		state.mesh_count=1
		# Preserve the adults' original story gaze composition independently
		# from the small orange's new real physical face. This marker is
		# never a pick, contact, display or substitute geometry.
		var story_target:=Marker3D.new()
		story_target.name="OriginalStoryGazeAnchor_Kit"
		root.add_child(story_target);story_target.position=Vector3(-.012,.348,-.147)
		heads.append(story_target)
		var actual_head:=BoneAttachment3D.new()
		actual_head.bone_name="Head";kit_rig.skeleton.add_child(actual_head)
		joints[NAMES[4]+"Head"]=actual_head
		joints[NAMES[4]+"Body"]=kit_rig.skin
		return state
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
	# Actual source tail PBR remains intact; native tail morph is bound
	# together with the continuous afternoon body field later.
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
		state.head_basis=state.head_pose.basis;state.head_rest_pos=state.head_pose.position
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
	if i==0:
		state.afternoon_front_paw=_black_shelter_paw_pivot(model,actual_parts)
		if state.afternoon_front_paw:state.afternoon_front_paw_basis=state.afternoon_front_paw.basis
	if i==3:
		state.touch_wrist=_bind_touch_low_wrist(model,actual_parts)
		state.touch_wrist_rest=state.touch_wrist.basis
	if trunk and state.head_pose:_bind_afternoon_body(i,model,trunk,actual_parts,state)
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

func _bind_touch_low_wrist(model:Node3D,parts:Array)->Node3D:
	# Source tabby wrist overlap lies just behind the low palm.
	# Only the complete palm/pad/toe group rotates here; its actual
	# forearm and shoulder are native connected skin morphs.
	var p:=Node3D.new();p.name="TabbyLowRestingWrist"
	model.add_child(p);p.position=Vector3(-.003,.18,-.171)
	for n in parts:
		if "low resting forepaw" in String(n.name).to_lower():n.reparent(p,true)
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
	for part in a.afternoon_tail_parts:
		_update_native_part(a,part,a.afternoon_front,a.afternoon_belly,a.afternoon_rump)

func _black_shelter_paw_pivot(model:Node3D,parts:Array)->Node3D:
	var limb:=_find(parts,"long left forearm reaching out")
	if not limb:return null
	var anchor:=model.global_transform.affine_inverse()*(limb.global_transform*limb.get_aabb().get_center())
	# Actual shoulder end of the forearm lies back toward the real chest.
	# The entire softly joined arm and paw/toes follow the same small
	# gesture; no unparented paw or changing logical root.
	anchor+=Vector3(.047,-.015,.12)
	var p:=Node3D.new();p.name="BlackShelteringWholeForepaw"
	model.add_child(p);p.position=anchor
	for n in parts:
		var label:=String(n.name).to_lower()
		if n==limb or "extended front paw" in label:n.reparent(p,true)
	return p

func _look_head_toward_model(i:int,neighbor:int)->float:
	var a:Dictionary=_actors[i]
	if not a.head_pose:return 0.
	var q:Vector3=heads[neighbor].global_position-a.head_pose.global_position
	var v:Vector3=a.model.global_transform.basis.orthonormalized().inverse()*q
	# Rest face points toward local +Z on the actual reclining head.
	return clampf(atan2(v.x,v.z),-deg_to_rad(15.),deg_to_rad(15.))

func _afternoon_rail(i:int,model:Node3D,trunk:MeshInstance3D,neck:Vector3)->PackedVector3Array:
	# The exact original sculpt's authored trunk section centres, from
	# neck/chest through its natural bend to rump. Black and grey match
	# the original R04/R7 authored center lines. The three round04
	# companions use their own original loft sections, not one straight
	# rifle-shaped/global stretching rig.
	var ctrl: Array[Vector3]
	match i:
		0:ctrl=[Vector3(-.015,.40,-.86),Vector3(-.015,.335,-.67),Vector3(-.033,.335,-.47),Vector3(.018,.325,-.26),Vector3(.10,.30,-.04),Vector3(.09,.282,.20),Vector3(.055,.285,.43),Vector3(-.025,.305,.66),Vector3(-.08,.31,.86),Vector3(-.10,.29,1.00)]
		1:ctrl=[Vector3(.005,.345,-.79),Vector3(.013,.334,-.65),Vector3(-.018,.31,-.43),Vector3(-.125,.298,-.18),Vector3(-.174,.285,.09),Vector3(-.080,.286,.35),Vector3(.025,.29,.63),Vector3(.05,.245,.91),Vector3(.02,.19,1.10)]
		2:ctrl=[Vector3(-.429,.350,-.29),Vector3(-.412,.349,-.235),Vector3(-.346,.321,-.09),Vector3(-.194,.304,.098),Vector3(.055,.309,.26),Vector3(.267,.303,.36),Vector3(.424,.267,.43),Vector3(.47,.225,.48)]
		3:ctrl=[Vector3(-.235,.345,-.365),Vector3(-.260,.32,-.215),Vector3(-.285,.30,-.025),Vector3(-.280,.29,.16),Vector3(-.205,.28,.34),Vector3(-.020,.285,.47),Vector3(.205,.29,.52),Vector3(.365,.27,.52),Vector3(.45,.24,.51)]
		_:ctrl=[Vector3(-.028,.287,-.125),Vector3(-.035,.265,-.059),Vector3(-.026,.249,.049),Vector3(.008,.237,.168),Vector3(.022,.202,.276),Vector3(.012,.137,.322)]
	var tf:=model.global_transform.affine_inverse()*trunk.global_transform
	var rail:=PackedVector3Array([neck])
	for p in ctrl:
		var next:=tf*p
		if next.distance_to(rail[-1])>.005:rail.append(next)
	return rail

func _afternoon_t(p:Vector3,rail:PackedVector3Array,lengths:PackedFloat32Array)->float:
	var best:=INF;var at:=0.
	for j in range(rail.size()-1):
		var a:=rail[j];var e:=rail[j+1]-a
		var q:=clampf((p-a).dot(e)/maxf(.0000001,e.length_squared()),0.,1.)
		var d:float=p.distance_squared_to(a+e*q)
		if d<best:
			best=d;at=(lengths[j]+q*e.length())/maxf(.0001,lengths[-1])
	return clampf(at,0.,1.)

func _afternoon_station_weights(t:float)->Vector3:
	if t<.55:
		var v:=smoothstep(.18,.55,t);return Vector3(1.-v,v,0.)
	var w:=smoothstep(.55,.88,t)
	return Vector3(0.,1.-w,w)

func _native_binding(mi:MeshInstance3D,tf:Transform3D,rail:PackedVector3Array,lengths:PackedFloat32Array,i:int,is_tail:bool)->Dictionary:
	# Native GLTF materials are reused exactly, including double-sided
	# surfaces. The grounded candidate adds true sampled rotational
	# morphs with corresponding transported normals/tangents plus a
	# connected arm-to-rigid-palm support correction.
	var original_mesh:=mi.mesh
	var surface_arrays:Array[Array]=[]
	var records:Array[Dictionary]=[]
	var original_materials:Array[Material]=[]
	var station_used:=Vector3.ZERO
	var touch_used:=Vector3.ZERO
	var touch_masks:Array[PackedFloat32Array]=[]
	var ground:=i in [0,3,4]
	var limb_info:=GroundedArt.part_limb(i,String(mi.name)) if ground else Vector2i(-1,0)
	var limb_desc:Dictionary=GroundedArt.limbs(i)[limb_info.x] if limb_info.x>=0 else {}
	var limb_at:=float(_afternoon_t(limb_desc.anchor,rail,lengths)) if not limb_desc.is_empty() else 0.
	var limb_center:=GroundedArt.rail_center(rail,lengths,limb_at) if not limb_desc.is_empty() else Vector3.ZERO
	var roll_used:=Vector3.ZERO
	var limb_used:=false
	var bend_used:=ground and limb_info.x>=0 and limb_info.y==0
	var weight_haunch:=bend_used and limb_info.x>=2
	var tail_used:=is_tail and i in [3,4]
	var tail_rail:=PackedVector3Array()
	var tail_lengths:=PackedFloat32Array()
	if tail_used:
		tail_rail=_tail_rail(i);tail_lengths=PackedFloat32Array([0.])
		for j in range(1,tail_rail.size()):tail_lengths.append(tail_lengths[-1]+tail_rail[j].distance_to(tail_rail[j-1]))
	for s in range(original_mesh.get_surface_count()):
		var arr:Array=original_mesh.surface_get_arrays(s)
		var vv:PackedVector3Array=arr[Mesh.ARRAY_VERTEX]
		var uv:=PackedVector2Array();uv.resize(vv.size())
		var rec:Dictionary={}
		var tw:=PackedFloat32Array();tw.resize(vv.size())
		var position_model:=PackedVector3Array();var center_model:=PackedVector3Array()
		var station:=PackedVector3Array();var limb_strength:=PackedFloat32Array();var elbow_strength:=PackedFloat32Array()
		var foot_station:=_afternoon_station_weights(limb_at)
		if ground:
			position_model.resize(vv.size());center_model.resize(vv.size());station.resize(vv.size());limb_strength.resize(vv.size());elbow_strength.resize(vv.size())
		for k in range(vv.size()):
			var pt:=tf*vv[k]
			var at:=1. if is_tail else _afternoon_t(pt,rail,lengths)
			var tip:=_tail_weight(vv[k],tail_rail,tail_lengths,i) if tail_used else 0.
			uv[k]=Vector2(at,tip)
			var st:=_afternoon_station_weights(at)
			# Dorsal soft displacement; preserve the actual lower support.
			# Continuous over adjacent authored pieces, zero on paws/tail at floor.
			var upper:=smoothstep(.14,.42,pt.y) if not is_tail else 0.
			tw[k]=upper
			touch_used=Vector3(maxf(touch_used.x,st.x*upper),maxf(touch_used.y,st.y*upper),maxf(touch_used.z,st.z*upper))
			station_used=Vector3(maxf(station_used.x,st.x),maxf(station_used.y,st.y),maxf(station_used.z,st.z))
			if ground:
				var w:=0. if limb_desc.is_empty() else GroundedArt.arm_weight(pt,limb_desc,limb_info.y==1)
				if weight_haunch:
					# Rear foot only carries the truly adjacent ankle
					# skin, not the bottom of the plump weight-bearing
					# hip. A longitudinal projection alone wrongly
					# drags its lower cushion with the pad.
					var ankle:Vector3=Vector3(limb_desc.anchor)+Vector3(0.,.065,-.012)
					w=1.-smoothstep(.05,.16,pt.distance_to(ankle))
				position_model[k]=pt
				center_model[k]=GroundedArt.rail_center(rail,lengths,at)
				station[k]=st.lerp(foot_station,w)
				limb_strength[k]=w
				elbow_strength[k]=GroundedArt.elbow_weight(pt,limb_desc,false) if bend_used else 0.
				if w>.00001:limb_used=true
				roll_used=Vector3(maxf(roll_used.x,station[k].x),maxf(roll_used.y,station[k].y),maxf(roll_used.z,station[k].z))
		arr[Mesh.ARRAY_TEX_UV2]=uv
		if ground:rec={"p":position_model,"center":center_model,"station":station,"limb_w":limb_strength,"foot_center":limb_center,"foot_station":foot_station,"elbow_w":elbow_strength}
		records.append(rec);touch_masks.append(tw)
		surface_arrays.append(arr)
		original_materials.append(mi.get_active_material(s))
	var channels:Array[Dictionary]=[]
	var native:=ArrayMesh.new()
	native.blend_shape_mode=Mesh.BLEND_SHAPE_MODE_NORMALIZED
	var inv:=tf.basis.inverse()
	var amp:=maxf(2.,.72*maxf(inv.x.length(),maxf(inv.y.length(),inv.z.length())))
	for station_index in range(3):
		if station_used[station_index]<=.000001:continue
		for axis in range(3):
			var label:="NapStation"+str(station_index)+"Axis"+str(axis)
			native.add_blend_shape(label)
			channels.append({"station":station_index,"axis":axis,"label":label,"kind":"field"})
	for station_index in range(3):
		if touch_used[station_index]<=.000001:continue
		for axis in range(3):
			var label:="HandUpperStation"+str(station_index)+"Axis"+str(axis)
			native.add_blend_shape(label)
			channels.append({"station":station_index,"axis":axis,"label":label,"kind":"touch"})
	if tail_used:
		for axis in range(3):
			var label:="OriginalTailTipAxis"+str(axis)
			native.add_blend_shape(label)
			channels.append({"station":3,"axis":axis,"label":label,"kind":"field"})
	if ground:
		for station_index in range(3):
			if roll_used[station_index]<=.000001:continue
			for ang in GroundedArt.angles(i):
				var label:="AnatomicalAxialRoll"+str(station_index)+"At"+str(int(ang))
				native.add_blend_shape(label)
				channels.append({"station":station_index,"angle":ang,"label":label,"kind":"roll"})
		if limb_used:
			for axis in range(3):
				var label:="ConnectedPlant"+str(limb_info.x)+"Axis"+str(axis)
				native.add_blend_shape(label)
				channels.append({"limb":limb_info.x,"axis":axis,"label":label,"kind":"support"})
	if bend_used:
		for axis in range(3):
			var label:="AnatomicalElbowBow"+str(limb_info.x)+"Axis"+str(axis)
			native.add_blend_shape(label)
			channels.append({"limb":limb_info.x,"axis":axis,"label":label,"kind":"bend"})
	var actual_deltas:Array[Array]=[]
	var arm_floor_samples:Array[Dictionary]=[]
	var floor_samples:Array[Dictionary]=[]
	for s in range(surface_arrays.size()):
		var arr:=surface_arrays[s]
		var vv:PackedVector3Array=arr[Mesh.ARRAY_VERTEX]
		var uv:PackedVector2Array=arr[Mesh.ARRAY_TEX_UV2]
		var rec:Dictionary=records[s]
		var has_normals:bool=arr[Mesh.ARRAY_NORMAL] is PackedVector3Array and arr[Mesh.ARRAY_NORMAL].size()==vv.size()
		var has_tangents:bool=arr[Mesh.ARRAY_TANGENT] is PackedFloat32Array and arr[Mesh.ARRAY_TANGENT].size()==4*vv.size()
		var blend_arrays:Array[Array]=[]
		var diffs:Array[PackedVector3Array]=[]
		var normal_to_world:=tf.basis.inverse().transposed()
		var normal_to_local:=tf.basis.transposed()
		for channel in channels:
			var target:=vv.duplicate()
			var target_norm:=PackedVector3Array()
			var target_tangent:=PackedFloat32Array()
			if has_normals:target_norm=arr[Mesh.ARRAY_NORMAL]
			if has_tangents:target_tangent=arr[Mesh.ARRAY_TANGENT]
			if channel.kind in ["field","support","bend","touch"]:
				var unit:=Vector3.ZERO;unit[int(channel.axis)]=amp
				for k in range(vv.size()):
					var amount:float=rec.elbow_w[k] if channel.kind=="bend" else rec.limb_w[k] if channel.kind=="support" else uv[k].y if int(channel.station)==3 else _afternoon_station_weights(uv[k].x)[int(channel.station)]
					if channel.kind=="touch":amount*=touch_masks[s][k]
					target[k]+=unit*amount
			else:
				if has_normals:target_norm=target_norm.duplicate()
				if has_tangents:target_tangent=target_tangent.duplicate()
				var rot:=Basis(Vector3.BACK,deg_to_rad(float(channel.angle)))
				var station_index:int=channel.station
				var foot_offset:=Vector3.ZERO
				if not limb_desc.is_empty():
					foot_offset=Vector3((rot*(Vector3(limb_desc.anchor)-limb_center))-(Vector3(limb_desc.anchor)-limb_center))*rec.foot_station[station_index]
				for k in range(vv.size()):
					var w:float=rec.limb_w[k]
					var offset:Vector3=rec.p[k]-rec.center[k]
					var own_station:float=_afternoon_station_weights(uv[k].x)[station_index]
					var body_delta:Vector3=(rot*offset-offset)*own_station
					if weight_haunch:
						# The near hip is a support mass, not a long
						# lever hanging from a rolling spine. Pivot
						# its rounded bulk locally about the actual
						# glTF haunch center and preserve its lower
						# cushion as the chest turns. The center
						# follows the hips horizontally, but the
						# loaded lower haunch does not tumble below
						# the rug.
						var hc:Vector3=tf.origin
						var ht:=_afternoon_t(hc,rail,lengths)
						var center:=GroundedArt.rail_center(rail,lengths,ht)
						var ra:Vector3=hc-center
						var center_shift:Vector3=rot*ra-ra
						center_shift.y=maxf(center_shift.y,0.)+.22*minf(center_shift.y,0.)
						var skin:Vector3=rec.p[k]-hc
						body_delta=center_shift*own_station+(rot*skin-skin)*own_station*.15
					# Whole distal paw stays level with the rug. Skin of
					# shoulder/foreleg smoothly interpolates its center-line
					# rotation to that same distal displacement.
					target[k]+=inv*(body_delta.lerp(foot_offset,w))
					var nw:=own_station*(1.-w)*(.15 if weight_haunch else 1.)
					if nw>.000001:
						if has_normals:
							var n:Vector3=target_norm[k]
							var nr:Vector3=(normal_to_local*(rot*(normal_to_world*n).normalized())).normalized()
							target_norm[k]=n.lerp(nr,nw).normalized()
						if has_tangents:
							var h:=4*k
							var t0:=Vector3(target_tangent[h],target_tangent[h+1],target_tangent[h+2])
							var tr:Vector3=(inv*(rot*(tf.basis*t0).normalized())).normalized()
							var tv:=t0.lerp(tr,nw).normalized()
							target_tangent[h]=tv.x;target_tangent[h+1]=tv.y;target_tangent[h+2]=tv.z
			if ground:
				var delta:=PackedVector3Array();delta.resize(vv.size())
				for k in range(vv.size()):delta[k]=target[k]-vv[k]
				diffs.append(delta)
			var shape:=[];shape.resize(Mesh.ARRAY_MAX)
			shape[Mesh.ARRAY_VERTEX]=target
			if has_normals:shape[Mesh.ARRAY_NORMAL]=target_norm
			if has_tangents:shape[Mesh.ARRAY_TANGENT]=target_tangent
			blend_arrays.append(shape)
		if ground:actual_deltas.append(diffs)
		# Keep actual lower envelope test points from the main torso and
		# haunch volumes, at several plausible body roll angles. These
		# are actual source vertex indices, never a fake floor sphere.
		if ground and ("belly and shoulder contour" in String(mi.name) or "small rounded chest belly rump" in String(mi.name) or "l-shaped ribcage" in String(mi.name).to_lower()):
			var picked:Dictionary={}
			for sector in range(3):
				for angle in [-72.,-48.,-24.,0.,24.,48.,72.]:
					var min_y:=INF;var best:=-1
					for k in range(vv.size()):
						var stv:=_afternoon_station_weights(uv[k].x)
						if stv[sector]<.25:continue
						var p:Vector3=rec.p[k];var center:Vector3=rec.center[k]
						var y:float=(center+(p-center).rotated(Vector3.BACK,deg_to_rad(angle))).y
						if y<min_y:min_y=y;best=k
					if best>=0:picked[best]=true
			for k in picked.keys():
				var ds:Array[Vector3]=[]
				for ch in range(channels.size()):ds.append(tf.basis*diffs[ch][k])
				floor_samples.append({"p":rec.p[k],"d":ds,"station":_afternoon_station_weights(uv[k].x)})
		# Actual arm envelope candidates at plausible roll/ankle
		# offset combinations. Include all lower extreme points in
		# each authored foreleg/haunch section, then compute a rounded
		# elbow arc against their real current native pose.
		if bend_used:
			var picked:Dictionary={}
			for angle in [-48.,-24.,0.,24.,48.]:
				for down in [-.28,-.14,0.,.12]:
					var min_y:=INF;var best:=-1
					for k in range(vv.size()):
						var pos:Vector3=rec.p[k];var center:Vector3=rec.center[k]
						var ry:float=(center+(pos-center).rotated(Vector3.BACK,deg_to_rad(angle))).y
						var y:float=ry+float(down)*float(rec.limb_w[k])
						if y<min_y:min_y=y;best=k
					if best>=0:picked[best]=true
			# Real source geometry samples across the full skin, not a
			# single joint point. Lower envelope exact at sampled poses;
			# Motion independently verifies the complete actual mesh.
			for k in range(0,vv.size(),maxi(1,int(vv.size()/50))):picked[k]=true
			for k in picked.keys():
				var ds:Array[Vector3]=[]
				for ch in range(channels.size()):ds.append(tf.basis*diffs[ch][k])
				arm_floor_samples.append({"p":rec.p[k],"d":ds,"bend_w":rec.elbow_w[k]})
		native.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arr,blend_arrays)
		if native.get_surface_count()>s:
			native.surface_set_material(s,original_materials[s])
		else:
			push_error("R8f native morph surface invalid "+str(mi.name));_error_count+=1
	native.custom_aabb=original_mesh.get_aabb().grow(maxf(1.2,.45*maxf(inv.x.length(),maxf(inv.y.length(),inv.z.length()))))
	var row:Dictionary={"node":mi,"original_mesh":original_mesh,"native_mesh":native,"materials":original_materials,
		"channels":channels,"amplitude":amp,"touch_masks":touch_masks,"basis":tf.basis,"tail_used":tail_used,"active":false,"ground":ground,"deltas":actual_deltas,"floor_samples":floor_samples,"arm_floor_samples":arm_floor_samples,"arm_limb":limb_info.x if bend_used else -1}
	mi.set_meta(AFTERNOON_NATIVE_TAG,row)
	return row


func _bind_afternoon_body(i:int,model:Node3D,trunk:MeshInstance3D,parts:Array,state:Dictionary)->void:
	var rail:=_afternoon_rail(i,model,trunk,state.head_rest_pos)
	var lengths:=PackedFloat32Array([0.])
	for j in range(1,rail.size()):lengths.append(lengths[-1]+rail[j].distance_to(rail[j-1]))
	state.ground_rail=rail;state.ground_lengths=lengths
	for node in parts:
		var mi:=node as MeshInstance3D
		if not mi or not mi.mesh or _face_part(String(mi.name)):continue
		var tf:=model.global_transform.affine_inverse()*mi.global_transform
		var is_tail:bool="tail" in String(mi.name).to_lower()
		var part:=_native_binding(mi,tf,rail,lengths,i,is_tail)
		state.afternoon_parts.append(part)
		if part.tail_used:state.afternoon_tail_parts.append(part)
		# Untouched original mesh/material until actual gathered pose.
		# No self-written body PBR; original glTF double-sided setting
		# survives also while native morphs are active.

func _body_field(t:float,front:Vector3,belly:Vector3,rump:Vector3)->Vector3:
	return front.lerp(belly,smoothstep(.18,.55,t)) if t<.55 else belly.lerp(rump,smoothstep(.55,.88,t))

func _channel_weight(a:Dictionary,part:Dictionary,channel:Dictionary,field:Array[Vector3])->float:
	if _afternoon_diagnostic_zero:return 0.
	if channel.kind=="roll":
		return GroundedArt.angular_mix(int(a.ground_index),Vector3(a.ground_angles)[int(channel.station)],float(channel.angle))
	if channel.kind in ["support","bend"]:
		var support:Array=a.ground_bends if channel.kind=="bend" else a.ground_support
		if int(channel.limb)>=support.size():return 0.
		var inverse:Basis=(a.model.global_transform.affine_inverse()*part.node.global_transform).basis.inverse()
		var v:Vector3=inverse*Vector3(support[int(channel.limb)])
		return v[int(channel.axis)]/float(part.amplitude)
	if channel.kind=="touch" and field.size()<7:return 0.
	return field[int(channel.station)+4 if channel.kind=="touch" else int(channel.station)][int(channel.axis)]/float(part.amplitude)

func _update_native_part(a:Dictionary,part:Dictionary,front:Vector3,belly:Vector3,rump:Vector3)->void:
	var mi:MeshInstance3D=part.node
	var amount:=front.length_squared()+belly.length_squared()+rump.length_squared()
	if part.tail_used:amount+=Vector3(a.tail_tip_delta).length_squared()
	if part.ground:amount+=Vector3(a.ground_angles).length_squared()
	var enabled:bool=_afternoon_diagnostic_zero or (not bool(a.physics_owner) and (bool(a.afternoon_gathered) or amount>.0000000001))
	if enabled and mi.mesh!=part.native_mesh:
		mi.mesh=part.native_mesh
		for j in range(part.materials.size()):mi.set_surface_override_material(j,part.materials[j])
	elif not enabled and mi.mesh!=part.original_mesh:
		mi.mesh=part.original_mesh
		for j in range(part.materials.size()):mi.set_surface_override_material(j,part.materials[j])
	part.active=enabled
	if not enabled:return
	var inverse:Basis=(a.model.global_transform.affine_inverse()*mi.global_transform).basis.inverse()
	var fields:Array[Vector3]=[inverse*front,inverse*belly,inverse*rump,Vector3(a.tail_tip_delta)]
	# Upper-only native morphs are owned by the live touch, not by a
	# common animated root. Use the same source weighting for CPU hit tests.
	var hand:Dictionary=living_stroke.data(int(a.ground_index))
	var u:float=float(hand.amp)*(0.28 if bool(a.reduced) else 1.)
	var touch_w:=_afternoon_station_weights(float(hand.station))
	var delta:Vector3=(Vector3(hand.dir)*.040-Vector3.UP*.053*(1.-.75*float(hand.face)))*u
	delta.y=minf(0.,delta.y)
	if bool(a.physics_owner) or not bool(a.afternoon_gathered):delta=Vector3.ZERO
	for j in 3:fields.append(inverse*(delta*touch_w[j]))
	for k in range(part.channels.size()):
		var channel:Dictionary=part.channels[k]
		var w:=_channel_weight(a,part,channel,fields)
		if absf(mi.get_blend_shape_value(k)-w)>.0000001:mi.set_blend_shape_value(k,w)

func afternoon_body_vertices(mi:MeshInstance3D,surface:int=0)->PackedVector3Array:
	# Reconstruct exactly the active native target positions and weights,
	# including axial rotations and articulated whole-paw plant. This
	# corresponds to actual GPU native mesh targets, not an animation
	# command or a fake proxy ground-point.
	if not mi.has_meta(AFTERNOON_NATIVE_TAG):return PackedVector3Array()
	var part:Dictionary=mi.get_meta(AFTERNOON_NATIVE_TAG)
	if mi.mesh!=part.native_mesh:
		var arr0:=mi.mesh.surface_get_arrays(surface)
		return arr0[Mesh.ARRAY_VERTEX]
	var arr:=mi.mesh.surface_get_arrays(surface)
	var vv:PackedVector3Array=arr[Mesh.ARRAY_VERTEX]
	if part.ground:
		var out:=vv.duplicate()
		var ds:Array=part.deltas[surface]
		for k in range(part.channels.size()):
			var w:=mi.get_blend_shape_value(k)
			if absf(w)<.000000001:continue
			var d:PackedVector3Array=ds[k]
			for h in range(out.size()):out[h]+=d[h]*w
		return out
	var uv:PackedVector2Array=arr[Mesh.ARRAY_TEX_UV2]
	var local_fields:Array[Vector3]=[Vector3.ZERO,Vector3.ZERO,Vector3.ZERO,Vector3.ZERO,Vector3.ZERO,Vector3.ZERO,Vector3.ZERO]
	for k in range(part.channels.size()):
		var c:Dictionary=part.channels[k]
		var field_id:int=int(c.station)+4 if c.kind=="touch" else int(c.station)
		var v:Vector3=local_fields[field_id]
		v[int(c.axis)]=mi.get_blend_shape_value(k)*float(part.amplitude)
		local_fields[field_id]=v
	var out:=PackedVector3Array();out.resize(vv.size())
	for k in range(vv.size()):
		var w:=_afternoon_station_weights(uv[k].x)
		out[k]=vv[k]+local_fields[0]*w.x+local_fields[1]*w.y+local_fields[2]*w.z+local_fields[3]*uv[k].y+(local_fields[4]*w.x+local_fields[5]*w.y+local_fields[6]*w.z)*float(part.touch_masks[surface][k])
	return out


func _apply_afternoon_field(a:Dictionary,front:Vector3,belly:Vector3,rump:Vector3)->void:
	a.afternoon_front=front;a.afternoon_belly=belly;a.afternoon_rump=rump
	if a.head_pose:a.head_pose.position=a.head_rest_pos+front
	for part in a.afternoon_parts:_update_native_part(a,part,front,belly,rump)

func set_afternoon_diagnostic_zero(enabled:bool)->void:
	# The director's true A/A/B gathered pose witness: force native mesh
	# and all native weights zero, preserving pose, root, lights,
	# camera, head and all original material resource identities.
	_afternoon_diagnostic_zero=enabled
	for a in _actors:
		if a.model:
			for part in a.afternoon_parts:
				_update_native_part(a,part,a.afternoon_front,a.afternoon_belly,a.afternoon_rump)

func afternoon_native_material_proof()->Dictionary:
	var meshes:=0;var active:=0;var source_surfaces:=0;var matching:=0;var double_sided:=0;var shaders:=0;var channels:=0
	for a in _actors:
		for part in a.afternoon_parts:
			meshes+=1
			var mi:MeshInstance3D=part.node
			if mi.mesh==part.native_mesh:active+=1
			channels+=part.channels.size()
			for j in range(part.materials.size()):
				source_surfaces+=1
				var m:=mi.get_active_material(j)
				if m==part.materials[j]:matching+=1
				if m is StandardMaterial3D and m.cull_mode==BaseMaterial3D.CULL_DISABLED:double_sided+=1
				if m is ShaderMaterial:shaders+=1
	return {"meshes":meshes,"active_native_meshes":active,"source_surfaces":source_surfaces,"exact_original_material_resources":matching,
		"double_sided_original_materials":double_sided,"custom_body_surface_shaders":shaders,"native_channel_count":channels,"diagnostic_zero":_afternoon_diagnostic_zero}

func set_afternoon_frame(i:int,progress:float,step:float,gathered:bool,reduced:bool)->void:
	# Single real game clock supplied by main/Motion. No private timer,
	# no root position or yaw mutation, never begin before the player's
	# deliberate sunny rearrangement tap.
	if i<0 or i>=_actors.size():return
	var a:Dictionary=_actors[i]
	if a.model==null:return
	var world:=cats[i].global_position
	var last:Vector3=a.afternoon_last_root
	if a.afternoon_root_valid and gathered:
		var shift:=world-last;shift.y=0.
		if shift.length()>.0002:
			var d:Vector3=a.model.global_transform.basis.orthonormalized().inverse()*shift
			d.y=0.
			if d.length()>.0002:a.afternoon_dir=Vector3(a.afternoon_dir).lerp(d.normalized(),.28) if Vector3(a.afternoon_dir).length()>.01 else d.normalized()
	a.afternoon_last_root=world;a.afternoon_root_valid=gathered
	a.afternoon_progress=clampf(progress,0.,1.) if gathered else 0.
	a.afternoon_step=clampf(step,-1.,1.) if gathered and not reduced else 0.
	a.afternoon_gathered=gathered;a.afternoon_reduced=reduced
	if not gathered:
		_apply_afternoon_field(a,Vector3.ZERO,Vector3.ZERO,Vector3.ZERO)
		a.afternoon_dir=Vector3.ZERO

func _toward_neighbor_model(i:int,neighbor:int)->Vector3:
	var a:Dictionary=_actors[i]
	var d:=cats[neighbor].global_position-cats[i].global_position
	d.y=0.
	var p:Vector3=a.model.global_transform.basis.orthonormalized().inverse()*d
	p.y=0.;return p.normalized() if p.length()>.00001 else Vector3.ZERO

func _afternoon_story_cue(i:int,p:float)->float:
	# All pulses share the actual supplied 0..1 game movement interval,
	# but the intent occurs in different beats. No stopwatch of our own.
	match i:
		3:return _pulse(p,.05,.16,.20,.27) # grey lifts cheek toward calico first
		1:return _pulse(p,.27,.16,.20,.28) # calico answers with chest and left arm
		0:return _pulse(p,.24,.16,.21,.27) # long cat curves beside the little one
		4:return _pulse(p,.51,.13,.18,.17) # small delayed step/approach
		2:return _pulse(p,.19,.17,.24,.26) # separate side stretch/quiet rest
	return 0.

func set_grounded_step(i:int,frame:Dictionary)->void:
	# Director supplies this once per actual clock after logical roots
	# have been placed, before animate(). The art never sets a root.
	if i<0 or i>=_actors.size():return
	_actors[i].ground_frame=frame.duplicate()

func _clear_grounded(a:Dictionary)->void:
	a.ground_angles=Vector3.ZERO
	a.ground_support=[Vector3.ZERO,Vector3.ZERO,Vector3.ZERO,Vector3.ZERO]
	a.ground_bends=[Vector3.ZERO,Vector3.ZERO,Vector3.ZERO,Vector3.ZERO];a.ground_bend_max=0.
	a.ground_floor_lift=0.;a.ground_support_error=0.
	a.touch_wrist_angle=0.;a.touch_body_pose=Vector3.ZERO
	if a.touch_wrist:a.touch_wrist.basis=a.touch_wrist_rest


func _grounded_floor_lift(a:Dictionary,front:Vector3,belly:Vector3,rump:Vector3,plane:float)->Vector3:
	var lift:=Vector3.ZERO
	var witness:Array[Dictionary]=[]
	for part in a.afternoon_parts:
		if not part.ground or part.floor_samples.is_empty():continue
		var inverse:Basis=part.basis.inverse()
		var fields:Array[Vector3]=[inverse*front,inverse*belly,inverse*rump,Vector3.ZERO]
		var values:=PackedFloat32Array()
		for c in part.channels:values.append(_channel_weight(a,part,c,fields))
		for item in part.floor_samples:
			var p:Vector3=item.p
			for k in range(values.size()):
				if absf(values[k])>.000001:p+=Vector3(item.d[k])*values[k]
			witness.append({"y":(a.model.global_transform*p).y,"w":item.station})
	for pass_index in range(3):
		for item in witness:
			var w:Vector3=item.w
			var shortfall:float=plane-float(item.y)-w.dot(lift)
			if shortfall>0.:lift+=w*shortfall/maxf(.1,w.length_squared())
	return lift

func _grounded_arm_bends(a:Dictionary,front:Vector3,belly:Vector3,rump:Vector3,plane:float,active_limb:int,load:float)->void:
	var bends:Array=a.ground_bends
	var i:int=a.ground_index
	if active_limb>=0:
		var side:=GroundedArt.elbow_side(i,active_limb)
		bends[active_limb]=Vector3(side*(.041 if i==0 else .027)*load, (.028 if i==0 else .019)*load, 0.)
	a.ground_bends=bends
	var extra:Array[float]=[0.,0.,0.,0.]
	for part in a.afternoon_parts:
		var limb:int=part.arm_limb
		if limb<0 or part.arm_floor_samples.is_empty():continue
		var inverse:Basis=part.basis.inverse()
		var fields:Array[Vector3]=[inverse*front,inverse*belly,inverse*rump,Vector3.ZERO]
		var values:=PackedFloat32Array()
		for c in part.channels:values.append(_channel_weight(a,part,c,fields))
		for item in part.arm_floor_samples:
			var p:Vector3=item.p
			for k in range(values.size()):
				if absf(values[k])>.000001:p+=Vector3(item.d[k])*values[k]
			var shortfall:float=plane-(a.model.global_transform*p).y
			if shortfall>0.:extra[limb]=maxf(extra[limb],shortfall/maxf(.30,float(item.bend_w)))
	for limb in range(4):
		var b:Vector3=bends[limb]
		b.y+=minf(extra[limb],.155 if i==0 else .137)
		bends[limb]=b
		a.ground_bend_max=maxf(float(a.ground_bend_max),b.y)
	a.ground_bends=bends


func _grounded_support_base(a:Dictionary,source:Vector3,desc:Dictionary,front:Vector3,belly:Vector3,rump:Vector3)->Vector3:
	# Evaluate the whole actual palm. A common roll displacement around
	# its authored pad anchor is applied to every toe and every pad;
	# station translation remains the real source vertex's weight.
	var rail:PackedVector3Array=a.ground_rail
	var lens:PackedFloat32Array=a.ground_lengths
	var t0:=_afternoon_t(source,rail,lens)
	var t1:=_afternoon_t(desc.anchor,rail,lens)
	var center:=GroundedArt.rail_center(rail,lens,t1)
	var station:=_afternoon_station_weights(t1)
	var angles:Vector3=a.ground_angles
	var roll_delta:=Vector3.ZERO
	for j in range(3):roll_delta+=GroundedArt.rotated_displacement(int(a.ground_index),desc.anchor,center,angles[j])*station[j]
	return source+_body_field(t0,front,belly,rump)+roll_delta

func _drive_grounded(i:int,a:Dictionary,frame:Dictionary,reduced:bool)->void:
	_clear_grounded(a)
	var p:float=a.afternoon_progress
	var roll_deg:=rad_to_deg(float(frame.get("roll",0.))) if not reduced else 0.
	# The two anatomical poses are deliberately asymmetric, genuinely
	# rolling from back through a side/chest prop. The lumbar and
	# pelvis are not rotated by the same rigid angle as the shoulder.
	roll_deg=clampf(roll_deg,-35.,35.) if i==0 else clampf(roll_deg,-48.,48.)
	var load:=clampf(float(frame.get("load",frame.get("support_weight",0.))),0.,1.) if not reduced else 0.
	var side_amount:=absf(roll_deg)/(35. if i==0 else 48.)
	var phase:=String(frame.get("phase",""))
	var support_name:=String(frame.get("support_mesh",frame.get("support_name","")))
	var support_id:=GroundedArt.support_index(i,support_name)
	var rear_support:=support_id>=2
	var pelvis_factor:=.43 if rear_support else .22
	a.ground_angles=Vector3(roll_deg,roll_deg*(.58 if i==0 else .62),roll_deg*pelvis_factor)
	var front:=Vector3.ZERO;var belly:=Vector3.ZERO;var rump:=Vector3.ZERO
	if side_amount>.0001:
		var direction:Vector3=a.afternoon_dir
		direction.y=0.
		if direction.length()<=.001:direction=_toward_neighbor_model(i,4 if i==0 else 0)
		else:direction=direction.normalized()
		# Supported forequarters push the rib cage forward, not the
		# pelvis at once; the second support transfers the gentle bow
		# to the hips. Height varies by station and actual contact phase.
		var lead:=load*(.35 if rear_support else 1.)
		var follow:=load*(1. if rear_support else .25)
		if i==0:
			front=direction*.031*lead+Vector3.UP*(.024*side_amount+.012*lead)
			belly=direction*.012*(lead-follow)+Vector3.UP*(.007*side_amount+.003*lead)
			rump=direction*.027*follow+Vector3.UP*(.004*side_amount+.014*follow)
		else:
			front=direction*.014*lead+Vector3.UP*(.012*side_amount+.005*lead)
			belly=direction*.009*(lead-follow)+Vector3.UP*(.006*side_amount)
			rump=direction*.016*follow+Vector3.UP*(.004*side_amount+.004*follow)
		# Preserve the exact original rest groups while the native
		# locomotion deformation owns every shoulder-to-paw vertex.
		if a.pet_paw_pose:a.pet_paw_pose.basis=a.pet_paw_basis
		if a.afternoon_front_paw:a.afternoon_front_paw.basis=a.afternoon_front_paw_basis
		if a.breath:a.breath.scale=Vector3.ONE
	# The last part of the intentional movement curls the long cat
	# into the same close final C, and the small one settles its chin.
	# There is no abrupt switch from the native prop into a rigid pose.
	var rest_weight:=smoothstep(.76,1.,p)
	if i==0 and rest_weight>0.:
		var near:=_toward_neighbor_model(i,4);var side:=Vector3(-1. if near.x<0. else 1.,0.,0.)
		front+=(side*.026+Vector3.UP*.024)*rest_weight
		belly+=(-side*.060+Vector3.UP*.004)*rest_weight
		rump+=(side*.018+Vector3.UP*.012)*rest_weight
	elif i==4 and rest_weight>0.:
		front+=(_toward_neighbor_model(i,0)*.006+Vector3.UP*.017)*rest_weight
		belly+=Vector3.UP*.004*rest_weight
	var rug_y:=float(frame.get("rug_y",cats[i].global_position.y))
	if side_amount>.0001:
		var floor_lift:=_grounded_floor_lift(a,front,belly,rump,rug_y+.003)
		front.y+=floor_lift.x;belly.y+=floor_lift.y;rump.y+=floor_lift.z
		a.ground_floor_lift=maxf(floor_lift.x,maxf(floor_lift.y,floor_lift.z))
	var support_weight:=clampf(float(frame.get("support_weight",0.)),0.,1.) if not reduced else 0.
	if support_id>=0 and support_weight>.0001 and frame.has("anchor_world") and frame.has("support_local_root"):
		var desc:=GroundedArt.limbs(i)[support_id]
		var source:Vector3=a.model.global_transform.affine_inverse()*(cats[i].global_transform*Vector3(frame.support_local_root))
		var anchor:Vector3=a.model.global_transform.affine_inverse()*Vector3(frame.anchor_world)
		var base:=_grounded_support_base(a,source,desc,front,belly,rump)
		var correction:Vector3=(anchor-base)*support_weight
		var fields:Array=a.ground_support;fields[support_id]=correction;a.ground_support=fields
		a.ground_support_error=(anchor-(base+correction)).length()
	if side_amount>.0001:
		var limbs:=GroundedArt.limbs(i)
		var support_fields:Array=a.ground_support
		for limb in range(limbs.size()):
			if limb==support_id and support_weight>=.9999:continue
			var other:Dictionary=limbs[limb]
			var q:=_grounded_support_base(a,other.anchor,other,front,belly,rump)+Vector3(support_fields[limb])
			var shortfall:float=rug_y+.005-(a.model.global_transform*q).y
			if shortfall>0.:support_fields[limb]=Vector3(support_fields[limb])+Vector3.UP*shortfall
		# The baby has a genuinely short curled forelimb. Do not
		# demand that it reach two shoulder lengths down to the rug.
		# Show one small visible paw extending toward its companion;
		# the real rear pad/hip is its earlier support.
		var intent:=clampf(float(frame.get("intent_weight",0.)),0.,1.) if i==4 and not reduced else 0.
		var active_art_limb:=support_id
		var active_art_load:=support_weight
		if intent>.0001:
			support_fields[0]+=Vector3(-.062,-.012,.022)*intent
			if active_art_limb<0:active_art_limb=0;active_art_load=intent*.7
		a.ground_support=support_fields
		_grounded_arm_bends(a,front,belly,rump,rug_y+.005,active_art_limb,active_art_load)
	_apply_afternoon_field(a,front,belly,rump)
	if a.head_pose and side_amount>.0001:
		# Real full-face and ear group rolls less than the ribcage.
		# The neck looks up from the side support as the chest rises;
		# the cat remains expressive and the skull is never squashed.
		var head_roll:=deg_to_rad(roll_deg*(.48 if i==0 else .39))
		var chin:=deg_to_rad(-8.*side_amount if i==0 else -11.*side_amount)
		var local_head:=Vector3(a.head_euler)
		var curious:=_pulse(p,.035,.12,.34,.23)
		if curious>.0:
			var yaw_hint:=clampf(_look_head_toward_model(i,4 if i==0 else 0),-.17,.17)
			local_head.y=lerpf(local_head.y,yaw_hint,curious*.7)
		a.head_pose.basis=Basis(Vector3.BACK,head_roll)*a.head_basis*Basis.from_euler(local_head+Vector3(chin,0.,0.))

func grounded_art_probe(i:int)->Dictionary:
	if i<0 or i>=_actors.size():return {}
	var a:Dictionary=_actors[i]
	return {"frame":a.ground_frame,"actual_native_angles_deg":a.ground_angles,
		"actual_local_paw_displacements":a.ground_support,"actual_local_elbow_bows":a.ground_bends,"max_bow_m":a.ground_bend_max,"floor_lift_m":a.ground_floor_lift,
		"commanded_anchor_error_m":a.ground_support_error,"root_owned_by_art":false,
		"head_basis":a.head_pose.basis if a.head_pose else Basis.IDENTITY}


func set_nearby_settle(i:int,t:float,revealed:bool,reduced:bool)->void:
	# One real page-turn clock arrives from main. No autonomous
	# movement, no root transforms, no simulated footfall under the
	# chapter cut. Reduced motion goes directly to the same rest.
	if i<0 or i>=_actors.size():return
	var a:Dictionary=_actors[i]
	a.nearby_t=t if revealed and t>=0. else -1.
	a.nearby_revealed=revealed
	a.nearby_reduced=reduced

func _nearby_cue(i:int,a:Dictionary)->float:
	if not bool(a.nearby_revealed) or bool(a.nearby_reduced):return 0.
	var t:float=a.nearby_t
	if t<0. or t>=1.20:return 0.
	match i:
		0:return _pulse(t,.46,.12,.18,.30) # notices and leaves a little room
		4:return _pulse(t,.62,.13,.15,.26) # baby leans and re-folds its little paw
		3:return _pulse(t,.70,.12,.12,.24) # grey hears the movement
		1:return _pulse(t,.83,.11,.09,.17) # calico replies after the grey
	return 0. # white sleeps through the page

func _nearby_fields(i:int,a:Dictionary,front:Vector3,belly:Vector3,rump:Vector3)->Array[Vector3]:
	var out:Array[Vector3]=[front,belly,rump]
	var cue:=_nearby_cue(i,a)
	if cue<=.00001:return out
	var near:=_toward_neighbor_model(i,4 if i==0 else 0 if i==4 else 1 if i==3 else 3)
	var t:float=a.nearby_t
	# A small connected chest-to-haunch settling movement, distinct
	# from the page's 4闂?cm framing adjustment. No walk cycle,
	# whole-body slide, or claim that two cat surfaces have touched.
	match i:
		0:
			var release:=_pulse(t,.81,.11,.06,.20)
			out[0]+=near*.010*cue+Vector3.UP*(.019*cue-.009*release)
			out[1]+=-near*.011*cue-Vector3.UP*.003*release
			out[2]+=near*.006*cue-Vector3.UP*.006*release
			var limb:=0 if near.x<0. else 1
			var palms:Array=a.ground_support
			palms[limb]=near*.019*cue+Vector3.UP*.007*cue
			a.ground_support=palms
			var bows:Array=a.ground_bends
			bows[limb]=near*.009*cue+Vector3.UP*.012*cue
			a.ground_bends=bows
		4:
			var release:=_pulse(t,.87,.10,.06,.15)
			out[0]+=near*.006*cue+Vector3.UP*(.010*cue-.008*release)
			out[1]+=-Vector3.UP*.003*release
			var limb:=0 if near.x<0. else 1
			var palms:Array=a.ground_support
			# Short original paw reaches toward black and folds back,
			# no fake floor contact or stretched infant shoulder.
			palms[limb]=near*.031*cue+Vector3.UP*.006*cue
			a.ground_support=palms
			var bows:Array=a.ground_bends
			bows[limb]=near*.011*cue+Vector3.UP*.009*cue
			a.ground_bends=bows
		3:
			out[0]+=near*.005*cue+Vector3.UP*.010*cue
			out[1]+=Vector3.UP*.004*cue
		1:
			out[0]+=near*.004*cue+Vector3.UP*.009*cue
			out[1]+=Vector3.UP*.003*cue
	return out


func _nearby_true_support(a:Dictionary,front:Vector3,belly:Vector3,rump:Vector3)->void:
	var f:Dictionary=a.ground_frame
	var weight:=clampf(float(f.get("support_weight",0.)),0.,1.)
	if weight<=.00001 or not f.has("anchor_world") or not f.has("support_local_root"):return
	var limb:=GroundedArt.support_index(0,String(f.get("support_mesh","")))
	if limb!=3:return # only the agreed existing outer rear pad, never a high front paw
	var desc:=GroundedArt.limbs(0)[limb]
	var source:Vector3=a.model.global_transform.affine_inverse()*(cats[0].global_transform*Vector3(f.support_local_root))
	var anchor:Vector3=a.model.global_transform.affine_inverse()*Vector3(f.anchor_world)
	var base:=_grounded_support_base(a,source,desc,front,belly,rump)
	var corr:Vector3=(anchor-base)*weight
	var fields:Array=a.ground_support;fields[limb]=corr;a.ground_support=fields
	a.ground_support_error=(anchor-base-corr).length()
	_grounded_arm_bends(a,front,belly,rump,float(f.get("rug_y",.05))+.005,limb,weight*.25)


func set_touch_settle(i:int,frame:Dictionary)->void:
	if i<0 or i>=_actors.size():return
	var a:Dictionary=_actors[i]
	a.touch_frame=frame.duplicate() if i==3 else {}
	if i==3 and not frame.is_empty() and not bool(frame.get("reduced",false)):a.touch_handled=true
	if i==3 and frame.is_empty() and a.touch_wrist:
		a.touch_wrist.basis=a.touch_wrist_rest;a.touch_wrist_angle=0.

func _touch_fields(a:Dictionary,front:Vector3,belly:Vector3,rump:Vector3)->Array[Vector3]:
	var f:Dictionary=a.touch_frame
	var t:=float(f.get("elapsed",-1.))
	var out:Array[Vector3]=[front,belly,rump]
	if t<0. or t>=1.42 or bool(f.get("reduced",false)):return out
	# Read from the back of the room: listen, extend the paw, let the
	# planted wrist receive the ribcage; the softer lumbar mass arrives
	# later, then weight leaves the chest before the haunch finishes.
	var awake:=_pulse(t,.015,.10,.19,.30)
	var chest:=_pulse(t,.32,.26,.24,.32)
	var lumbar:=_pulse(t,.51,.22,.18,.37)
	var hip:=_pulse(t,.64,.17,.13,.34)
	var load:=clampf(float(f.get("load",0.)),0.,1.)
	var swing:=clampf(float(f.get("swing",0.)),0.,1.)
	var weight:=clampf(float(f.get("support_weight",0.)),0.,1.)
	var roll:=clampf(rad_to_deg(float(f.get("roll",0.))),-12.,12.)
	a.ground_angles=Vector3(roll,roll*.48,roll*.12)
	var direction:Vector3=a.model.global_transform.basis.orthonormalized().inverse()*Vector3(.065,0.,.156)
	direction.y=0.;direction=direction.normalized()
	# The near forelimb reaches first. The intact, broad ribcage
	# lifts later on the support, while the low lumbar and curled
	# hip stay soft; mass settles in reverse rather than the root
	# translating the same still silhouette.
	front+=direction*(.018*awake+.059*chest)+Vector3.UP*(.024*awake+.079*chest)
	belly+=direction*.026*lumbar+Vector3.UP*.021*lumbar
	rump+=direction*.013*hip+Vector3.UP*.009*hip
	a.touch_body_pose=Vector3(chest,lumbar,hip)
	# Preserve the sculpt's original palm and toe proportions. Only
	# the actual wrist flexes during liftoff, returning flat before
	# contact, while native forearm skin follows its own shoulder.
	if a.touch_wrist:
		a.touch_wrist_angle=deg_to_rad(21.*swing)
		a.touch_wrist.basis=a.touch_wrist_rest*Basis(Vector3.RIGHT,a.touch_wrist_angle)
	var rug_y:=float(f.get("rug_y",.05))
	var local_lift:=_grounded_floor_lift(a,front,belly,rump,rug_y+.001)
	front.y+=local_lift.x;belly.y+=local_lift.y;rump.y+=local_lift.z
	a.ground_floor_lift=maxf(local_lift.x,maxf(local_lift.y,local_lift.z))
	if weight>.00001 and f.has("anchor_world") and f.has("support_local_root"):
		var source:Vector3=a.model.global_transform.affine_inverse()*(cats[3].global_transform*Vector3(f.support_local_root))
		var target:Vector3=a.model.global_transform.affine_inverse()*Vector3(f.anchor_world)
		var desc:Dictionary=GroundedArt.limbs(3)[0]
		var base:=_grounded_support_base(a,source,desc,front,belly,rump)
		if a.touch_wrist and swing>.00001:
			# Pose the actual same source vertex as the native target:
			# rotate its body-grid/roll point about the REAL wrist,
			# then add translation fields in current model coordinates.
			var at:=_afternoon_t(source,a.ground_rail,a.ground_lengths)
			var field:=_body_field(at,front,belly,rump)
			var pivot:Vector3=a.touch_wrist.position
			var rot:Basis=a.touch_wrist.basis*a.touch_wrist_rest.inverse()
			base=pivot+rot*(base-field-pivot)+field
		var corr:Vector3=(target-base)*weight
		var fields:Array=a.ground_support;fields[0]=corr;a.ground_support=fields
		a.ground_support_error=(target-base-corr).length()
	# Preserve initial hind-foot support when the soft chest tips.
	# No other cat or logical root moves from these local fields.
	var supports:Array=a.ground_support
	var limbs:=GroundedArt.limbs(3)
	for limb in range(1,limbs.size()):
		var descriptor:Dictionary=limbs[limb]
		var q:=_grounded_support_base(a,descriptor.anchor,descriptor,front,belly,rump)
		var shortfall:float=rug_y+.004-(a.model.global_transform*q).y
		if shortfall>0.:supports[limb]=Vector3.UP*shortfall
	a.ground_support=supports
	_grounded_arm_bends(a,front,belly,rump,rug_y+.004,0,maxf(load,swing*.38))
	# Full face (skull, cheeks, pupils, nose, ears) pivots from its
	# original neck. The short head attention precedes the ribcage
	# support. It looks up to the player, then tucks down and closes.
	if a.head_pose:
		var focus:=_pulse(t,.025,.115,.35,.35)
		var viewer:Vector3=a.model.global_transform.basis.orthonormalized().inverse()*(Vector3(1.037,a.head_pose.global_position.y,5.214)-a.head_pose.global_position)
		var facing:=clampf(atan2(viewer.x,viewer.z),-.235,.235)
		var he:=Vector3(a.head_euler)
		he.y=lerpf(he.y,facing,focus)
		he.x+=deg_to_rad(-13.)*focus+deg_to_rad(4.3)*float(f.get("settle",0.))
		he.z+=deg_to_rad(-3.5)*chest
		a.head_pose.basis=Basis(Vector3.BACK,deg_to_rad(roll*.40))*a.head_basis*Basis.from_euler(he)
	out=[front,belly,rump]
	return out

func touch_art_probe(i:int)->Dictionary:
	if i<0 or i>=_actors.size():return {}
	var a:Dictionary=_actors[i]
	return {"frame":a.touch_frame,"wrist_pitch_rad":a.touch_wrist_angle,"chest_lumbar_hip_envelopes":a.touch_body_pose,
		"actual_paw_shift":a.ground_support,"actual_joint_bow":a.ground_bends,"root_owned_by_art":false,
		"head_basis":a.head_pose.basis if a.head_pose else Basis.IDENTITY}


func _drive_afternoon(i:int,a:Dictionary,held:bool,reduced:bool,pet_strength:float,friend_strength:float,gray_first:float,gray_echo:float)->void:
	if a.afternoon_parts.is_empty():return
	var s:Dictionary=living_stroke.data(i)
	var u:float=float(s.amp)*(0.28 if reduced else 1.)
	var eligible:bool=bool(a.afternoon_gathered) and _art_articulation_enabled and not held and not bool(a.physics_owner)
	if not eligible:
		_clear_grounded(a)
		_apply_afternoon_field(a,Vector3.ZERO,Vector3.ZERO,Vector3.ZERO);return
	var p:float=a.afternoon_progress
	var step:float=a.afternoon_step
	_clear_grounded(a)
	if i in [0,4] and not a.ground_frame.is_empty() and p<.9999:
		_drive_grounded(i,a,a.ground_frame,reduced)
		return
	var moving:=p>.0001 and p<.9999 and not reduced
	var cue:=_afternoon_story_cue(i,p) if moving else 0.
	var scale:float=[1.,.94,.70,.89,.46][i]
	var d:Vector3=a.afternoon_dir
	if d.length()<.01:
		var near:int=[4,3,0,1,0][i]
		d=_toward_neighbor_model(i,near)
	d.y=0.;if d.length()>.001:d=d.normalized()
	var front:=Vector3.ZERO;var belly:=Vector3.ZERO;var rump:=Vector3.ZERO
	if moving:
		var env:=sin(PI*p)
		var stride:=absf(step)
		# The hand-off of body mass is visible in the real material
		# curve: forequarter rises, then hips catch up while the belly
		# bows slightly. Root remains exact floor. No rigid-body bob
		# and no uniform volume scale.
		front=d*(.019*stride)+Vector3.UP*(.064*maxf(0.,step)+.010*env)
		belly=d*(.005*step)+Vector3.UP*(.017*stride+.008*env)
		rump=-d*(.014*stride)+Vector3.UP*(.053*maxf(0.,-step)+.008*env)
		if i==3:
			var near:=_toward_neighbor_model(i,1)
			front+=Vector3.UP*.035*cue+near*.007*cue
			belly+=near*.004*cue
		elif i==1:
			var near:=_toward_neighbor_model(i,3)
			front+=Vector3.UP*.027*cue+near*.009*cue
		elif i==0:
			var near:=_toward_neighbor_model(i,4)
			belly+=near*.013*cue+Vector3.UP*.012*cue
			front+=Vector3.UP*.023*cue
		elif i==4:
			front+=Vector3.UP*.037*cue
			rump+=Vector3.UP*.012*cue
		elif i==2:
			var stretch:=Vector3(-.56,0.,-.83).normalized()
			front+=stretch*.017*cue+Vector3.UP*.020*cue
			rump-=stretch*.012*cue
		front*=scale;belly*=scale;rump*=scale
	# Roots already embody the close group layout. Once at rest, make
	# the final local anatomy quiet rather than pushing cats farther
	# through a neighboring volume. A physical pet earns a distinct
	# brief connected chest/rump response only in the actual touched
	# animal and the delayed reply; reduced mode remains still.
	# The selected group portrait is physically rooted. Its long black
	# cat now actually rests in a gentle concave C around the kitten:
	# chest and hip are toward the little one but the central abdomen
	# bows AWAY from its body, retaining the negative space. No moving
	# root or whole-body spin. Use the actual final world direction.
	var rest_weight:=smoothstep(.76,1.,p)
	if i==0 and rest_weight>0.:
		var near:=_toward_neighbor_model(i,4)
		var side:=Vector3(-1. if near.x<0. else 1.,0.,0.)
		front+=(side*.026+Vector3.UP*.024)*rest_weight
		belly+=(-side*.060+Vector3.UP*.004)*rest_weight
		rump+=(side*.018+Vector3.UP*.012)*rest_weight
	elif i==4 and rest_weight>0.:
		var near:=_toward_neighbor_model(i,0)
		front+=(near*.006+Vector3.UP*.017)*rest_weight
		belly+=Vector3.UP*.004*rest_weight
	if p>.965 and not reduced:
		var pet_body:=maxf(0. if bool(a.get("pet_located",false)) else pet_strength,friend_strength*.75)
		match i:
			0:
				front+=Vector3.UP*.032*pet_body;belly+=Vector3.UP*.007*pet_body
			1:
				front+=Vector3.UP*.022*pet_body;belly+=Vector3.UP*.010*pet_body
			2:
				front+=Vector3.UP*.017*pet_body;rump+=Vector3.UP*.012*pet_body
			3:
				front+=Vector3.UP*(.026*maxf(gray_first,pet_body)+.012*gray_echo);belly+=Vector3.UP*.008*pet_body
			4:
				front+=Vector3.UP*.027*pet_body;belly+=Vector3.UP*.006*pet_body
	# In reduced motion the gathered final resting arrangement is
	# still present as a static pose, but there is no step, body pulse,
	# cheek sequence or delayed curl. A direct chapter enters instantly.
	if reduced and p<.9999:front=Vector3.ZERO;belly=Vector3.ZERO;rump=Vector3.ZERO
	if not reduced and a.nearby_revealed and p>=.9999:
		var near_fields:=_nearby_fields(i,a,front,belly,rump)
		front=near_fields[0];belly=near_fields[1];rump=near_fields[2]
		if i==0 and a.nearby_t<1.20:_nearby_true_support(a,front,belly,rump)
	if i==3 and not reduced and p>=.9999 and not a.touch_frame.is_empty():
		var touch_fields:=_touch_fields(a,front,belly,rump)
		front=touch_fields[0];belly=touch_fields[1];rump=touch_fields[2]
	if u>.0005 and p>=.9999:
		# Real authored station weights from the actual touched skin point.
		var w:=_afternoon_station_weights(float(s.station))
		var tangent:Vector3=Vector3(s.dir);tangent.y=0.
		var face:=float(s.face)
		var lift:=Vector3.UP*(.008+.025*face)
		var push:=tangent*.012
		var delta:Vector3=(lift+push)*u
		front+=delta*(w.x+.36*face)
		belly+=delta*w.y*.78
		rump+=delta*w.z*.55
	_apply_afternoon_field(a,front,belly,rump)

func _restore_art_pose(a:Dictionary)->void:
	_clear_grounded(a);a.ground_frame={};a.nearby_t=-1.;a.nearby_revealed=false;a.nearby_reduced=false;a.touch_frame={};a.touch_handled=false
	_set_rest_tail(a,Vector3.ZERO)
	if not a.afternoon_parts.is_empty():_apply_afternoon_field(a,Vector3.ZERO,Vector3.ZERO,Vector3.ZERO)
	if a.head_pose:a.head_pose.basis=a.head_basis
	if a.paw_pose:a.paw_pose.basis=a.paw_basis
	if a.right_paw_pose:
		a.right_paw_pose.basis=a.right_paw_basis;a.right_paw_pose.position=a.right_paw_rest
	a.right_paw_offset=Vector3.ZERO
	if a.pet_paw_pose:a.pet_paw_pose.basis=a.pet_paw_basis
	if a.afternoon_front_paw:a.afternoon_front_paw.basis=a.afternoon_front_paw_basis
	a.afternoon_front_paw_euler=Vector3.ZERO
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
	if i==4:return KIT_SOURCE
	return MODEL_DIR+IDS[i]+".glb" if i>=0 and i<IDS.size() else ""

func set_physics_pose_owner(i:int,owned:bool)->void:
	if i<0 or i>=_actors.size():return
	var a:Dictionary=_actors[i]
	if bool(a.physics_owner)==owned:return
	a.physics_owner=owned
	if i==4:return # actual one-skin rig, no visible mesh or pose reset on ownership transition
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

func pet(i:int,reduced:bool=false,located:bool=false)->bool:
	if i<0 or i>=_actors.size():return false
	var a:Dictionary=_actors[i]
	# Terminal/huddle pet is independent from packing input and must not
	# interfere while the actual rigid/deform overlay owns a moving cat.
	if not bool(a.placed) or bool(a.held) or bool(a.physics_owner):return false
	var t:=maxf(0.,_last_time)
	a.pet_at=-100. if reduced else t;a.pet_count=int(a.pet_count)+1
	a.pet_reduced=reduced;a.pet_located=located
	_last_pet_index=i
	var partner:int=[1,0,-1,1,1][i]
	if partner>=0 and not located:
		var b:Dictionary=_actors[partner]
		if b.placed and not b.physics_owner and not b.held:
			b.partner_at=-100. if reduced else t+(.43 if i==3 else .20);b.partner_from=i
	if i in [0,1] and not located:_pair_black_calico=true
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
	# The board and adjacent pointer mark the exact invalid target
	# without recolouring the animal. No always-on outline around
	# every cat; attention is expressed by its own eyes and ears instead.
	_focus_index=index if index>=0 and index<5 else -1

func reset_soft_for_restart()->void:
	if kit_rig!=null and kit_rig.ready:kit_rig.reset()
	_last_time=-1.
	_focus_index=-1
	_stage_seen=-1;_stage_clock=0.
	_last_pet_index=-1;_pair_black_calico=false;_afternoon_diagnostic_zero=false
	for i in range(_actors.size()):
		var a:Dictionary=_actors[i]
		a.sleep=0.;a.alert=0.;a.hold=0.;a.placed=false;a.held=false
		a.expression="waiting";a.eye_open=[];a.reduced=false;a.breath_scale=1.;a.pose_t=0.
		a.greet_at=-100.;a.neighbor_at=-100.;a.placed_at=-100.;a.relationship=0.;a.peek_amount=0.;a.physics_owner=false
		a.pet_at=-100.;a.partner_at=-100.;a.partner_from=-1;a.pet_count=0
		a.afternoon_progress=0.;a.afternoon_step=0.;a.afternoon_gathered=false;a.afternoon_root_valid=false;a.afternoon_dir=Vector3.ZERO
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

func animate(t:float,stage:int,moving_index:int,dragging_index:int,landed:Array,asleep:Array,_sleepy:float,reduced:bool,actual_placed:PackedByteArray=PackedByteArray(),actual_selected:int=-1)->void:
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
		var focus:=i==_focus_index or ((i==actual_selected if actual_placed.size()==5 else i==stage) and stage<5)
		var placed:=bool(actual_placed[i]) if actual_placed.size()==5 else i<stage
		if placed and not a.placed:a.placed_at=t
		var sleeping:=bool(asleep[i]) if i<asleep.size() else false
		var release_kind:String=packet.get("release_kind","")
		var returning:=release_kind!="" and release_kind!="placed" and release_kind!="tap" and not held and not placed
		var active_move:=i==moving_index and not placed
		var resting:=placed or (sleeping and not focus)
		var relationship:=_relationship(i,stage,stage_age) if actual_placed.is_empty() and placed and not held and stage<6 else 0.
		var pet_rise:float=[.27,.36,.22,.31,.19][i]
		var pet_strength:=_pulse(t-float(a.pet_at),0.,pet_rise,.50,.83)
		var friend_strength:=_pulse(t-float(a.partner_at),0.,.35,.52,.91)
		var stroke:Dictionary=living_stroke.data(i)
		var stroke_u:float=float(stroke.amp)*(0.28 if reduced else 1.)
		if i==4 and kit_rig!=null and kit_rig.ready:
			# One producer for this actual skin at a time. The original
			# story holds its same rig; physics owns the exact pressed material.
			a.placed=placed;a.held=held;a.reduced=reduced;a.pose_t=t
			a.expression="held by the real skin" if held else "resting side-lying" if placed else "looks up and curls paw" if focus else "resting"
			a.sleep=1. if resting and not held else 0.;a.hold=1. if held else 0.
			if not bool(a.physics_owner):
				var host=get_parent()
				var pn=host.player_nest
				if kit_rig.quiet_mode and pn!=null and pn.visible and (host.quiet_portrait or living_stroke.enabled):
					if stroke_u>.0005 and not pn.armed and (host.welcome==null or not host.welcome.active):
						kit_rig.stroke_response(dt,stroke,stroke_u,pn.response_clear());continue
					var generic_strength:=pet_strength
					if host.welcome!=null and host.welcome.active:generic_strength=0.
					kit_rig.quiet_response(dt,float(a.pet_at),generic_strength,pn.response_clear(),pn.armed,reduced)
				else:kit_rig.idle_frame(t,dt,focus,placed,stage,_pulse(t-float(a.greet_at),0.,.18,.22,.56),pet_strength,reduced)
			continue
		if i==1 and a.partner_from==3:friend_strength=_pulse(t-float(a.partner_at),0.,.38,.64,.77)
		var gray_first:=_pulse(t-float(a.pet_at),.02,.28,.37,.40) if i==3 else 0.
		var gray_echo:=_pulse(t-float(a.pet_at),.94,.24,.34,.43) if i==3 else 0.
		var greet_strength:=_pulse(t-float(a.greet_at),0.,.18,.22,.56)
		var touch_time:=float(a.touch_frame.get("elapsed",-1.))
		var touch_active:=i==3 and touch_time>=0. and touch_time<1.42 and not reduced and not held
		if i==3 and a.touch_handled:
			if t-float(a.pet_at)>2.4 and not touch_active:a.touch_handled=false
			else:
				# The original generic pat remains as an input/count,
				# but its old head/paw/tail pulse does not compete with
				# the one deliberate native touch-and-settle gesture.
				pet_strength=0.;friend_strength=0.;gray_first=0.;gray_echo=0.;greet_strength=0.
		# Keep the calico's original, delayed answer to a tabby touch.
		# It is an expression on the neighboring cat measured from pet_at,
		# not an extra translation or a replay of the tabby's paw action.
		var move_cue:=0.
		if a.afternoon_gathered and a.afternoon_progress>.0001 and a.afternoon_progress<.9999 and not reduced:
			move_cue=_afternoon_story_cue(i,a.afternoon_progress)
			if i==3:gray_first=maxf(gray_first,move_cue);gray_echo=maxf(gray_echo,_pulse(a.afternoon_progress,.65,.10,.14,.10))
			elif i==1:friend_strength=maxf(friend_strength,move_cue)
		var nearby_cue:=_nearby_cue(i,a) if a.afternoon_gathered and not reduced and not held else 0.
		if nearby_cue>.0001:
			move_cue=maxf(move_cue,nearby_cue*.55)
			if i==3:gray_first=maxf(gray_first,nearby_cue*.20)
			if i==1:friend_strength=maxf(friend_strength,nearby_cue*.16)
		if placed and stage>=6:
			relationship=maxf(pet_strength,friend_strength)
			# After a deliberate pat involving the black/calico pair,
			# leave a gentle stable proximity intent, not an eternal
			# automated show. It is a reach into safe space, NOT a claim
			# of actual inter-animal contact.
			if _pair_black_calico and i in [0,1]:relationship=maxf(relationship,.48)
			greet_strength=maxf(greet_strength,pet_strength)
		relationship=maxf(relationship,move_cue)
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
		wake_cue=maxf(wake_cue,move_cue*.62)
		if i in [0,1,3]:settled_target*=1.-.72*wake_cue
		var sleepy_target:=settled_target if resting and not held else 0.
		if greet_strength>0. and i in [0,1,3]:sleepy_target*=1.-.75*greet_strength
		var sleep_speed:float=[2.45,1.95,3.1,1.65,3.25][i]
		if i==3 and a.touch_handled and (not touch_active or touch_time>=.86):sleepy_target=1.;sleep_speed=12.
		if a.nearby_revealed and a.nearby_t>.95 and a.nearby_t<1.20 and not held:sleepy_target=1.;sleep_speed=14.
		a.sleep=_approach(a.sleep,sleepy_target,sleep_speed,dt,reduced)
		a.hold=_approach(a.hold,1. if held else 0.,8. if held else 4.,dt,reduced)
		a.alert=_approach(a.alert,1. if held else .58 if focus and not resting else .25 if active_move else 0.,5.,dt,reduced)
		a.placed=placed;a.held=held;a.reduced=reduced;a.pose_t=t
		var expression:="quiet"
		if touch_active:expression="tabby: "+String(a.touch_frame.get("phase","settle"))
		elif held:expression="held"
		elif move_cue>.15:expression=["curving beside the kitten","stretching toward the grey cat","side stretch","lifting cheek toward calico","small step beside black"][i]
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
		if i==3 and touch_active:
			look_target=1;look_strength=_pulse(touch_time,.11,.19,.20,.22)
		if move_cue>.08 and i!=2:look_target=[4,3,-1,1,0][i];look_strength=move_cue
		for eye in a.eyes:
			var side:int=eye.side
			var side_aperture:=open_amount
			if i==1:side_aperture*=.91 if side==-1 else 1.0
			if i==3:side_aperture*=.73 if side==1 else 1.02
			if i==0 and pet_strength>.12:
				side_aperture=maxf(side_aperture,.91*pet_strength*(1.-slow_blink)) if side==1 else side_aperture*.28
			if i==3 and gray_first>.12:side_aperture=maxf(side_aperture,.83*gray_first*(.88 if side==1 else 1.))
			if i==1 and a.partner_from==3 and friend_strength>.12:side_aperture=maxf(side_aperture,.76*friend_strength*(.92 if side==-1 else 1.))
			# At ordinary play distance, a settled half-iris reads like
			# a yellow rectangle against the black face. Keep the original
			# complete imported eye or the authored soft closed curve;
			# only a narrow, short transition passes through the 3D lid.
			if i==0 and a.afternoon_gathered and not reduced and a.afternoon_progress>.0001 and a.afternoon_progress<.50:
				var curiosity:=_pulse(float(a.afternoon_progress),.018,.022,.24,.08)
				if side==-1:side_aperture=maxf(side_aperture,curiosity)
				else:side_aperture=maxf(side_aperture,curiosity*.82)
			if a.nearby_revealed and not reduced and a.nearby_t>=.38 and a.nearby_t<1.2 and not held:
				if i==0:
					var notice:=_pulse(float(a.nearby_t),.44,.06,.18,.19)
					side_aperture=maxf(side_aperture,notice*(1. if side==-1 else .88))
				elif i==3:
					var listen:=_pulse(float(a.nearby_t),.72,.07,.08,.16)
					side_aperture=maxf(side_aperture,.82*listen if side==-1 else .60*listen)
				if a.nearby_t>1.04 and pet_strength<.1:side_aperture=0.
			if i==3 and touch_active:
				var notice_eye:=_pulse(touch_time,.035,.08,.46,.24)
				side_aperture=notice_eye*(1. if side<0 else .93)
			elif i==3 and a.touch_handled and pet_strength<.01:
				side_aperture=0.
			side_aperture=smoothstep(.43,.49,side_aperture)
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
			# The small cat keeps its original sleepy smile in locomotion.
			# A deliberately earned wake uses one naturally open peek
			# rather than a persistent narrow yellow line.
			if a.afternoon_gathered and (a.afternoon_progress<.9999 or (a.nearby_revealed and a.nearby_t<1.2)):peek_target=0.
			peek_target=smoothstep(.42,.48,peek_target)
			a.peek_amount=_approach(a.peek_amount,peek_target,9.0,dt,reduced)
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
		if move_cue>0.:
			var move_turn:Vector3=[Vector3(-1.3,-2.1,-.6),Vector3(-1.0,2.1,1.0),Vector3(-1.8,-1.0,.5),Vector3(-2.1,1.1,-1.0),Vector3(-3.1,1.6,.7)][i]
			target_head+=move_turn*move_cue
		target_head*=PI/180.
		if a.afternoon_gathered and float(a.afternoon_progress)>.76 and allowed:
			var rest_weight:=smoothstep(.76,1.,float(a.afternoon_progress))
			if i==0:
				# Actually turn nose/cheek/ears toward the kitten inside
				# the new C, not simply move two pupils on the face.
				target_head.y=lerpf(target_head.y,_look_head_toward_model(i,4),rest_weight)
				target_head.x+=deg_to_rad(-1.7)*rest_weight
			elif i==4:
				target_head.y=lerpf(target_head.y,clampf(_look_head_toward_model(i,0),-.12,.12),rest_weight)
				target_head.x+=deg_to_rad(-3.0)*rest_weight
			elif i==3:
				target_head.y=lerpf(target_head.y,clampf(_look_head_toward_model(i,1),-.16,.16),rest_weight*.75)
		if nearby_cue>.0 and allowed and i in [0,4]:
			target_head.x+=deg_to_rad(-5.5 if i==0 else -6.0)*nearby_cue
		if stroke_u>0. and allowed and stage>=6:
			var aim:float=clampf(float(stroke.side)+Vector3(stroke.dir).x*.6,-1.,1.)
			var face:float=float(stroke.face)
			target_head+=Vector3(-4.6-6.5*face,aim*(5.5+6.*face),-aim*(2.+5.*face))*PI/180.*stroke_u
		if not allowed:target_head=Vector3.ZERO
		if reduced:
			# A chosen final pair can keep its settled static relation with
			# no oscillation. Untouched cats retain the original rest.
			target_head=Vector3(0.,deg_to_rad(-1.6 if i==0 else 1.6),0.) if _pair_black_calico and i in [0,1] and placed and stage>=6 else Vector3.ZERO
			if a.afternoon_gathered and float(a.afternoon_progress)>=.9999 and i in [0,3,4]:
				target_head=Vector3(-.026 if i in [0,4] else 0.,clampf(_look_head_toward_model(i,4 if i==0 else 1 if i==3 else 0),-.26 if i==0 else -.15,.26 if i==0 else .15),0.)
		a.head_euler=Vector3.ZERO if not allowed else target_head if reduced else Vector3(a.head_euler).lerp(target_head,1.-exp(-(12. if stroke_u>.001 else 4.5)*dt))
		if a.head_pose:a.head_pose.basis=a.head_basis*Basis.from_euler(a.head_euler)
		if a.paw_pose:
			# The calico's entire bent shoulder, elbow, palm and toes make
			# one short relaxed stretch toward the nearby grey cat. A
			# three-degree arc stays inside the original foreleg clearance.
			var left_reply:=friend_strength if a.partner_from==3 else 0.
			if i==1:
				left_reply=maxf(left_reply,.82*move_cue)
				if a.afternoon_gathered:left_reply=maxf(left_reply,.45*smoothstep(.76,1.,float(a.afternoon_progress)))
			var gesture:=maxf(relationship,.62*greet_strength) if allowed and stage<6 else left_reply if allowed else 0.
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
		if a.afternoon_front_paw:
			var rest_weight:=smoothstep(.76,1.,float(a.afternoon_progress)) if a.afternoon_gathered and allowed else 0.
			var shelter:=Vector3(-1.0,5.2,-1.8)*PI/180.*rest_weight
			a.afternoon_front_paw_euler=Vector3.ZERO if not allowed else shelter if reduced else Vector3(a.afternoon_front_paw_euler).lerp(shelter,1.-exp(-5.0*dt))
			a.afternoon_front_paw.basis=a.afternoon_front_paw_basis*Basis.from_euler(a.afternoon_front_paw_euler)

		# Real ear cups at the base of the connected head. Black turns
		# one ear, grey inclines the opposite ear, Snow hears a neighbor
		# but keeps sleeping, kitten perks briefly. The tiny base rotations
		# are deliberately different instead of five synchronized wags.
		for e in a.ears:
			var side:float=float(e.side)
			var personality:float=1.0 if i==0 else .72 if i==1 else .45 if i==2 else .68 if i==3 else 1.12
			var unequal:float=.45 if (i==2 and side<0.) or (i==3 and side>0.) else 1.
			var turn:float=[1.9,1.3,3.0,2.1,2.7][i]*relationship*(1. if side>0. else .35)
			if i==4 and a.afternoon_gathered and not reduced:turn+=6.2*_pulse(float(a.afternoon_progress),.04,.10,.18,.16)*(1. if side<0. else .25)
			if i==3 and touch_active:turn+=6.8*_pulse(touch_time,.045,.13,.22,.26)*(1. if side<0. else .31)
			if i==3:turn+=4.2*gray_echo*(1. if side<0. else .30)
			if i==4 and nearby_cue>.0:turn+=6.*nearby_cue*(1. if side<0. else .32)
			if i==0 and nearby_cue>.0:turn+=3.8*nearby_cue*(1. if side<0. else .25)
			var angle:float=deg_to_rad(2.1*float(a.alert)*personality*unequal+2.8*float(a.hold)*personality*unequal+turn+2.4*greet_strength*unequal)
			if stroke_u>0. and stage>=6:
				var own:=.42+.58*(.5+.5*side*clampf(float(stroke.side)+Vector3(stroke.dir).x,-1.,1.))
				angle+=deg_to_rad(7.+9.*float(stroke.face))*stroke_u*own
			if returning:angle=-deg_to_rad(2.0)*personality*unequal
			if reduced or not _art_articulation_enabled:angle=0.
			e.pivot.basis=e.get("rest_basis",Basis.IDENTITY)*Basis.from_euler(Vector3(-angle*.38,angle*.22*side,-angle*side))
		for brow in a.brows:
			var bump:float=(.006 if i==4 else .003 if i==2 else 0.)*maxf(float(a.hold),.7*greet_strength)
			if reduced or not _art_articulation_enabled:bump=0.
			brow.node.position=brow.rest+Vector3(0.,bump,0.)
		var breath:=1.
		if resting and not held and not reduced and not touch_active and a.breath and _art_articulation_enabled and (not a.afternoon_gathered or a.afternoon_progress>=.9999):
			var wave:=.5-.5*cos(TAU*(t/BREATH_PERIOD[i]+float(i)*.137))
			breath=1.+BREATH_AMOUNT[i]*wave*float(a.sleep)
		if a.breath:a.breath.scale=Vector3(1.,breath,1.)
		a.breath_scale=breath
		# Grey and the baby have one late, quiet inward curl of only the
		# authored tail's free end after being patted. The material and
		# real tail root remain unchanged. Suppress it in reduced mode,
		# when grabbed/physically owned, or on restart.
		if not a.afternoon_tail_parts.is_empty():
			var tail_pulse:=_pulse(t-float(a.pet_at),.44,.42,.16,.70) if allowed and not reduced and placed else 0.
			if i==3 and touch_active:tail_pulse=_pulse(touch_time,.79,.12,.08,.30)
			elif i==3 and a.touch_handled:tail_pulse=0.
			var local_delta:=Vector3(-.0062,.009,.0148) if i==3 else Vector3(-.006,.007,.0115)
			_set_rest_tail(a,local_delta*tail_pulse)
		# Head rotations update the actual local eye-plane masks in the
		# same frame; no stale frame of a floating or squashed eye.
		for eye in a.eyes:_refresh_eyelids(eye)
		if not a.kit_peek.is_empty():_refresh_eyelids(a.kit_peek)
		_drive_afternoon(i,a,held,reduced,pet_strength,friend_strength,gray_first,gray_echo)

func r8_probe(i:int)->Dictionary:
	if i<0 or i>=_actors.size():return {}
	var a:Dictionary=_actors[i]
	return {"id":a.id,"source_sha256":a.sha,"actual_mesh_count":a.mesh_count,"expression":a.expression,
		"touch_settle_active":not a.touch_frame.is_empty(),"touch_wrist_pitch_rad":a.touch_wrist_angle,"touch_body_pose":a.touch_body_pose,"asset_valid":a.model!=null and a.sha.to_lower()==SOURCE_SHA[i],"eye_apertures":a.eye_open.duplicate(),
		"closed_eyes_authored":i in [2,4],"held":a.held,"placed":a.placed,
		"reduced_stable":bool(a.reduced) and absf(float(a.breath_scale)-1.)<.000001,
		"breath_scale":a.breath_scale,"relationship_gesture":a.relationship,"head_pose_radians":a.head_euler,"paw_pose_radians":a.paw_euler,
		"kit_peek_aperture":a.peek_amount,"true_eye_aperture_mask":false,"real_3d_skin_lids":true,"tail_tip_delta":a.tail_tip_delta,"tail_tip_flex_enabled":not a.afternoon_tail_parts.is_empty(),"right_paw_pose_radians":a.right_paw_euler,"right_paw_offset_m":a.right_paw_offset,"pet_paw_pose_radians":a.pet_paw_euler,"gray_first_look":a.gray_first,"gray_echo":a.gray_echo,"pet_count":a.pet_count,"pet_partner":a.partner_from,"paired_black_calico":_pair_black_calico,"physics_pose_owner":a.physics_owner,"art_articulation_enabled":_art_articulation_enabled,"soft_body_integrated":false,"afternoon_gathered":a.afternoon_gathered,"afternoon_progress":a.afternoon_progress,"afternoon_step":a.afternoon_step,"afternoon_front":a.afternoon_front,"afternoon_belly":a.afternoon_belly,"afternoon_rump":a.afternoon_rump,"afternoon_surface_parts":a.afternoon_parts.size(),"afternoon_native_morph":true,"afternoon_front_paw_radians":a.afternoon_front_paw_euler,"registration_offset":REG_OFF[i],"registration_yaw":REG_YAW[i]}

func soft_probe(i:int)->Dictionary:
	# Compatibility with historical inspector, never a false pass.
	var p:=r8_probe(i)
	p["enabled"]=false;p["names"]=[];p["actual"]=PackedFloat32Array()
	p["mesh_count"]=0
	return p















func _exit_tree()->void:
	if kit_rig!=null and kit_rig.eye_detail!=null:kit_rig.eye_detail.rig=null
