extends Node3D
## R8 original five-cat clay troupe. Immutable sculpt GLBs are rigidly
## registered to the original four-by-four game roots. Motion alone owns
## position, yaw, occupancy and picking. This file only stages character
## expression and the small resting breath; it does not claim the old
## R5 morph rig or the separate R7 physical soft-body prototype.
const IDS:Array[String]=["black","calico","snow","tabby","kit"]
const NAMES:Array[String]=["Black","Calico","Snow","Tabby","Kit"]
const MODEL_DIR:="res://assets/r8-cats/"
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
		"eye_open":[],"held":false,"breath_scale":1.,"pose_t":0.}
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
	return state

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
	return {"anchor":anchor,"aperture":aperture,"lid":lid,"pupil":pupil,"glint":glint,"pupil_rest":pupil.position,
		"pupil_scale":pupil.scale,"glint_rest":glint.position if glint else Vector3.ZERO,"side":side}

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
	for i in range(_actors.size()):
		var a:Dictionary=_actors[i]
		a.sleep=0.;a.alert=0.;a.hold=0.;a.placed=false;a.held=false
		a.expression="waiting";a.eye_open=[];a.reduced=false;a.breath_scale=1.;a.pose_t=0.
		_packets[i]={}
		if a.breath:a.breath.scale=Vector3.ONE
		for e in a.ears:e.pivot.rotation=Vector3.ZERO
		for b in a.brows:b.node.position=b.rest
		for eye in a.eyes:_pose_eye(eye,1.,0.,0.)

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
	var closed:=a<.125
	eye.aperture.visible=not closed
	eye.lid.visible=closed
	eye.aperture.scale=Vector3(1.,1.,maxf(.10,a))
	var gaze:=Vector3(gaze_x,0.,gaze_z)*smoothstep(.18,.48,a)
	eye.pupil.position=eye.pupil_rest+gaze
	if eye.glint:eye.glint.position=eye.glint_rest+gaze

func animate(t:float,stage:int,moving_index:int,dragging_index:int,landed:Array,asleep:Array,_sleepy:float,reduced:bool)->void:
	var dt:=clampf(t-_last_time,0.,.10) if _last_time>=0. else 1./60.
	_last_time=t
	for i in range(_actors.size()):
		var a:Dictionary=_actors[i]
		if a.model==null:continue
		var packet:Dictionary=_packets[i]
		var held:=i==dragging_index or bool(packet.get("held",false))
		var focus:=i==_focus_index or (i==stage and stage<5)
		var placed:=i<stage
		var sleeping:=bool(asleep[i]) if i<asleep.size() else false
		var release_kind:String=packet.get("release_kind","")
		var returning:=release_kind!="" and release_kind!="placed" and release_kind!="tap" and not held and not placed
		var active_move:=i==moving_index and not placed
		var resting:=placed or (sleeping and not focus)
		# A placed character warms into sleep slightly differently; only
		# the one being handled looks alert. A rejected cat recomposes
		# itself with calm ears, never a frightened full-face jump.
		var sleepy_target:=1. if resting and not held else 0.
		var sleep_speed:float=[2.6,2.2,3.1,1.7,3.6][i]
		a.sleep=_approach(a.sleep,sleepy_target,sleep_speed,dt,reduced)
		a.hold=_approach(a.hold,1. if held else 0.,8. if held else 4.,dt,reduced)
		a.alert=_approach(a.alert,1. if held else .58 if focus and not resting else .25 if active_move else 0.,5.,dt,reduced)
		a.placed=placed;a.held=held;a.reduced=reduced;a.pose_t=t
		var expression:="held" if held else "returning gently" if returning else "sleeping" if a.sleep>.90 else "settling to sleep" if resting else "curious" if i==0 and focus else "stretching" if i==1 and focus else "dozing" if i==2 else "wry watchful" if i==3 and focus else "baby smile" if i==4 else "quiet"
		a.expression=expression
		var open_amount:float=OPEN_BASE[i]
		if i in [0,1,3]:open_amount=lerpf(open_amount,1.04 if i==0 else .94 if i==1 else .97,a.hold)
		open_amount*=1.-float(a.sleep)
		if returning:open_amount*=.86
		var blink:=_blink(i,t,reduced)
		if not held and a.sleep<.78:open_amount*=1.-.98*blink
		var velocity:Vector3=packet.get("velocity_local",Vector3.ZERO)
		var gaze:float=[.009,-.008,0.,.013,0.][i]
		# The open cats share the actual face design, not one expression:
		# black wide curious eyes, calico almond languor, tabby asymmetric
		# sly half-lids. Pupils move only a little inside true irises.
		gaze+=clampf(velocity.x*.002,-.011,.011)*float(a.hold) if not reduced else 0.
		var gaze_z:float=-.004*float(a.hold)
		var eye_amounts:Array[float]=[]
		for eye in a.eyes:
			var side:int=eye.side
			var side_aperture:=open_amount
			if i==1:side_aperture*=.91 if side==-1 else 1.0
			if i==3:side_aperture*=.73 if side==1 else 1.02
			_pose_eye(eye,side_aperture,gaze,gaze_z)
			eye_amounts.append(side_aperture)
		a.eye_open=eye_amounts
		# Original 3D ear cups flex by a few degrees from their real bases;
		# sleepy Snow keeps face closed, tiny Kit has a milk-tooth smile.
		for e in a.ears:
			var side:float=float(e.side)
			var personality:float=1.0 if i==0 else .72 if i==1 else .45 if i==2 else .68 if i==3 else 1.12
			var unequal:float=.45 if (i==2 and side<0.) or (i==3 and side>0.) else 1.
			var angle:float=deg_to_rad(2.1*float(a.alert)*personality*unequal+2.8*float(a.hold)*personality*unequal)
			if returning:angle=-deg_to_rad(2.0)*personality*unequal
			if reduced:angle=0.
			e.pivot.rotation=Vector3(-angle*.38,angle*.15*side,-angle*side)
		for brow in a.brows:
			var bump:float=(.006 if i==4 else .003 if i==2 else 0.)*float(a.hold)
			if reduced:bump=0.
			brow.node.position=brow.rest+Vector3(0.,bump,0.)
		var breath:=1.
		if resting and not held and not reduced and a.breath:
			var wave:=.5-.5*cos(TAU*(t/BREATH_PERIOD[i]+float(i)*.137))
			breath=1.+BREATH_AMOUNT[i]*wave*float(a.sleep)
		if a.breath:a.breath.scale=Vector3(1.,breath,1.)
		a.breath_scale=breath

func r8_probe(i:int)->Dictionary:
	if i<0 or i>=_actors.size():return {}
	var a:Dictionary=_actors[i]
	return {"id":a.id,"source_sha256":a.sha,"actual_mesh_count":a.mesh_count,"expression":a.expression,
		"asset_valid":a.model!=null and a.sha.to_lower()==SOURCE_SHA[i],"eye_apertures":a.eye_open.duplicate(),
		"closed_eyes_authored":i in [2,4],"held":a.held,"placed":a.placed,
		"reduced_stable":bool(a.reduced) and absf(float(a.breath_scale)-1.)<.000001,
		"breath_scale":a.breath_scale,"soft_body_integrated":false,"registration_offset":REG_OFF[i],"registration_yaw":REG_YAW[i]}

func soft_probe(i:int)->Dictionary:
	# Compatibility with historical inspector, never a false pass.
	var p:=r8_probe(i)
	p["enabled"]=false;p["names"]=[];p["actual"]=PackedFloat32Array()
	p["mesh_count"]=0
	return p

