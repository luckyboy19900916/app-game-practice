extends Node3D
## Original six storybook actors. Motion/main alone own every world root and
## actual prize trajectory. Here: genuine local walking contact, expressive
## faces, two-bone sleeve and paw reach, rigid actual gift/umbrella anchors.
const MODEL:="res://assets/cast/Cast.glb"
const NAMES=["Keeper","Fox","Mouse","Rabbit","Kitten","Player"]
const SIZES=[1.62,1.30,1.16,1.30,1.00,1.35]
var keeper:Node3D
var fox:Node3D
var mouse:Node3D
var rabbit:Node3D
var kitten:Node3D
var player:Node3D
var keeper_target:Node3D
var fox_target:Node3D
var mouse_target:Node3D
var rabbit_target:Node3D
var kitten_target:Node3D
var player_target:Node3D
var fox_gift_mount:Node3D
var mouse_hat_mount:Node3D
var rabbit_gift_mount:Node3D
var keeper_umbrella_mount:Node3D
var umbrella_mount:Node3D
var umbrella:Node3D
var actors:Array[Node3D]=[]
var targets:Array[Node3D]=[]
var heads:Array[Node3D]=[]
var joints:Dictionary={}
var asset_ok:=false
var _walk_mix:Array[float]=[0.,0.,0.,0.,0.,0.]
var _phase:Array[float]=[0.,.37,.72,1.16,1.59,2.02]
var _emo:Array[float]=[0.,0.,0.,0.,0.,0.]
var _gift_mix:Array[float]=[0.,0.,0.]
var _focus:Array[Vector3]=[Vector3.ZERO,Vector3.ZERO,Vector3.ZERO,Vector3.ZERO,Vector3.ZERO,Vector3.ZERO]
var _has_focus:=[false,false,false,false,false,false]
var _foot_support:PackedFloat32Array
var _last_t:=-1.0
var _umbrella_mix:=0.0
var _box_target:=1.0
var _box_mix:=1.0
var _kitten_box_explicit:=false
var _home_relax_clock:=-1.0

# Optional elapsed clock from the director's genuine stopped home_hold beat.
# Missing caller, replay, moving, seated, or umbrella not open => normal eyes.
func set_home_relax_clock(elapsed:float)->void:
	_home_relax_clock=elapsed if is_finite(elapsed) else -1.

func _home_eye_open(index:int,reduced:bool)->float:
	if reduced:return .86 if index==0 else .80
	var base:=.96 if index==0 else .94
	var center:=1.02 if index==0 else .54
	var width:=.145 if index==0 else .17
	var soft_min:=.16 if index==0 else .14
	return base-(base-soft_min)*exp(-pow((_home_relax_clock-center)/width,2.))

# Director supplies the actual box occupancy/timing; never move its root.
func set_kitten_box_pose(amount:float)->void:
	_box_target=clampf(amount,0.,1.)
	_kitten_box_explicit=true

func _ready()->void:
	var model:Node3D
	if FileAccess.file_exists(MODEL+".import") and ResourceLoader.exists(MODEL,"PackedScene"):
		var scene:=ResourceLoader.load(MODEL,"PackedScene") as PackedScene
		if scene:model=scene.instantiate() as Node3D
	if not model:
		var doc:=GLTFDocument.new();var state:=GLTFState.new();state.handle_binary_image=GLTFState.HANDLE_BINARY_EMBED_AS_UNCOMPRESSED
		if doc.append_from_file(MODEL,state)==OK:model=doc.generate_scene(state) as Node3D
	if not model:
		push_error("NEON original character GLB failed");return
	add_child(model)
	for id in NAMES:
		var labels:Array[String]=[id,id+"Body",id+"Coat",id+"Head",id+"Tail",id+"Target",id+"MouthSmile",id+"MouthNeutral",id+"MouthSad"]
		for side in ["L","R"]:
			for what in ["Leg","Upper","Lower","Hand","Eye","Lid","Ear"]:labels.append(id+what+side)
		for label in labels:
			var n:=model.find_child(label,true,false) as Node3D
			if not n:
				push_error("NEON_CAST_MISSING "+label);return
			joints[label]=n
		actors.append(joints[id]);targets.append(joints[id+"Target"]);heads.append(joints[id+"Head"])
	for label in ["FoxGiftMount","MouseHatMount","RabbitGiftMount","KeeperUmbrellaMount","KeeperUmbrella","KeeperUmbrellaCanopy"]:
		var n:=model.find_child(label,true,false) as Node3D
		if not n:
			push_error("NEON_CAST_MISSING "+label);return
		joints[label]=n
	keeper=actors[0];fox=actors[1];mouse=actors[2];rabbit=actors[3];kitten=actors[4];player=actors[5]
	keeper_target=targets[0];fox_target=targets[1];mouse_target=targets[2];rabbit_target=targets[3];kitten_target=targets[4];player_target=targets[5]
	fox_gift_mount=joints["FoxGiftMount"];mouse_hat_mount=joints["MouseHatMount"];rabbit_gift_mount=joints["RabbitGiftMount"]
	keeper_umbrella_mount=joints["KeeperUmbrellaMount"];umbrella_mount=keeper_umbrella_mount;umbrella=joints["KeeperUmbrella"]
	# Real authored foot geometry, measured once into a tiny support lookup
	# common to all six scale-baked role feet. No floating gait or clipping.
	_build_foot_support(joints["FoxLegL"],1.30)
	asset_ok=true
	animate(0.,0,[0.,0.,0.,0.,0.,0.],[0.,0.,0.,0.,0.,0.],PackedByteArray([0,0,0]),0.,false)
	print("NEON_CAST_READY six=",actors.size()," joints=",joints.size()," real foot samples table=",_foot_support.size()," rigid gift mounts=",fox_gift_mount.position,",",mouse_hat_mount.position,",",rabbit_gift_mount.position)

func _build_foot_support(root:Node3D,s:float)->void:
	var samples:=PackedVector2Array()
	var ms:Array=[]
	if root is MeshInstance3D:ms.append(root)
	ms.append_array(root.find_children("*","MeshInstance3D",true,false))
	for item in ms:
		var m:=item as MeshInstance3D
		var tr:=root.global_transform.affine_inverse()*m.global_transform
		for j in range(m.mesh.get_surface_count()):
			var vs:PackedVector3Array=m.mesh.surface_get_arrays(j)[Mesh.ARRAY_VERTEX]
			for v in vs:
				var p:Vector3=(tr*v)/s
				if p.y<-.065:samples.append(Vector2(p.y,p.z))
	_foot_support.resize(201)
	for j in range(201):
		var a:=float(j)*.01-1.40
		var y:=INF
		for p in samples:y=minf(y,p.x*cos(a)-p.y*sin(a))
		_foot_support[j]=y if y<INF else -.171

func _foot_min(angle:float)->float:
	var k:=clampf((angle+1.40)*100.,0.,200.)
	var a:=int(floor(k));var b:=mini(a+1,200)
	return minf(_foot_support[a],_foot_support[b])-.00002

func set_focus(index:int,world:Vector3)->void:
	if index>=0 and index<6 and world.is_finite():_focus[index]=world;_has_focus[index]=true

func clear_focus(index:int=-1)->void:
	if index<0:
		for i in range(6):_has_focus[i]=false
	elif index<6:_has_focus[index]=false

func _between(node:Node3D,at:Vector3,tip:Vector3,rest:float)->void:
	var d:=tip-at
	if d.length_squared()<.0000005:return
	var y:=d.normalized()
	var z:=Vector3.BACK-y*Vector3.BACK.dot(y)
	if z.length_squared()<.012:z=Vector3.RIGHT-y*Vector3.RIGHT.dot(y)
	z=z.normalized();var x:=y.cross(z).normalized();z=x.cross(y).normalized()
	node.transform=Transform3D(Basis(x,y*(d.length()/maxf(.001,rest)),z),at)

func _arm(id:String,s:String,size:float,goal:Vector3,roll:float)->void:
	var sign:float=-1.0 if s=="L" else 1.0
	var shoulder:=Vector3(sign*.118,.367,.010)*size
	var d:=goal-shoulder
	var dir:=d.normalized()
	if dir.length_squared()<.1:dir=Vector3.DOWN
	var l1:=.130*size;var l2:=.126*size
	var r:=clampf(d.length(),.02*size,l1+l2-.0002)
	var at:=(l1*l1-l2*l2+r*r)/(2*r)
	var bend:=Vector3(sign*.40,-.18,1.0)
	bend=(bend-dir*bend.dot(dir)).normalized()
	if bend.length_squared()<.01:bend=Vector3.RIGHT
	var elbow:=shoulder+dir*at+bend*sqrt(maxf(0.,l1*l1-at*at))
	_between(joints[id+"Upper"+s],shoulder,elbow,l1)
	_between(joints[id+"Lower"+s],elbow,goal,l2)
	var hand:Node3D=joints[id+"Hand"+s]
	hand.position=goal;hand.rotation=Vector3(.11*roll,0.,sign*.23*roll)

func animate(t:float,stage:int,walk:Array,expression:Array,gifts:PackedByteArray,home_reveal:float,reduced:bool)->void:
	if not asset_ok:return
	var dt:=1.0/60.0 if _last_t<0 or t<_last_t else clampf(t-_last_t,0.,.1)
	var reset:=_last_t<0 or t<_last_t
	_last_t=t
	var calm:=.38 if reduced else 1.
	for j in range(3):
		var target:=float(j<gifts.size() and bool(gifts[j]))
		_gift_mix[j]=target if reset else lerpf(_gift_mix[j],target,1-exp(-dt*11.0))
	var um:=clampf(home_reveal,0.,1.)
	_umbrella_mix=um if reset else lerpf(_umbrella_mix,um,1-exp(-dt*8.0))
	if reset and stage<5:_home_relax_clock=-1.
	var sit_goal:=_box_target if _kitten_box_explicit else float(stage<5)
	_box_mix=sit_goal if reset else lerpf(_box_mix,sit_goal,1-exp(-dt*7.6))
	umbrella.visible=_umbrella_mix>.025
	var canopy:Node3D=joints["KeeperUmbrellaCanopy"]
	var unfold:=lerpf(.10,1.0,_umbrella_mix)
	canopy.scale=Vector3(unfold,1.,unfold)
	# No additional motion or false interaction: only the real two partners,
	# stationary and standing close by under the actual unfolded umbrella.
	# The other four characters, eyes before rescue, and all attachment/pose
	# transforms outside these two Eye/Lid nodes are intentionally unchanged.
	var home_rest:bool=stage==5 and _home_relax_clock>=0. and _home_relax_clock<=1.4 and walk.size()>=5 and absf(float(walk[0]))<.06 and absf(float(walk[4]))<.06 and _box_mix<.08 and home_reveal>.85 and _umbrella_mix>.90 and _has_focus[0] and _has_focus[4] and keeper.global_position.distance_to(kitten.global_position)<.80 and absf(keeper.global_position.y-kitten.global_position.y)<.04
	for i in range(6):
		var id:String=NAMES[i];var size:float=SIZES[i]
		var move:=clampf(absf(float(walk[i])),0.,1.) if i<walk.size() else 0.0
		var e0:=clampf(float(expression[i]),-1.,1.) if i<expression.size() else 0.0
		if reset:
			_walk_mix[i]=move;_emo[i]=e0;_phase[i]=i*.37
		else:
			_walk_mix[i]=lerpf(_walk_mix[i],move,1-exp(-dt*9.0))
			_emo[i]=lerpf(_emo[i],e0,1-exp(-dt*5.8))
		var w:=_walk_mix[i];var emo:=_emo[i]
		var joy:=maxf(0.,emo);var sorrow:=maxf(0.,-emo)
		if w>.02:_phase[i]+=dt*(4.4+5.8*w)
		else:_phase[i]=lerpf(_phase[i],roundf(_phase[i]/PI)*PI,1-exp(-dt*10.))
		var gait:=sin(_phase[i])*w*calm
		var wa:=-gait*.43;var wb:=gait*.43
		var sit:=_box_mix if i==4 else 0.
		var legL:Node3D=joints[id+"LegL"];var legR:Node3D=joints[id+"LegR"]
		var hip_y:=.170*size
		var contact:=minf(hip_y+size*_foot_min(wa),hip_y+size*_foot_min(wb))
		var walk_y:=maxf(0.,-contact)+.008*size*absf(gait)
		var body:Node3D=joints[id+"Body"]
		var by:=lerpf(walk_y,-.145*size,sit)
		body.position=Vector3(0.,by,0.)
		if i==4:
			# Real seated lower body on the cushion. Knees/feet fold forward
			# instead of the standing cat sinking into the open box. Every
			# pose uses the actual support table, including the folded angle.
			var la:=lerpf(wa,-1.11,sit);var lb:=lerpf(wb,-1.11,sit)
			for j in range(2):
				var leg:Node3D=legL if j==0 else legR
				var angle:=la if j==0 else lb
				var walking_angle:=wa if j==0 else wb
				var sign:float=-1.0 if j==0 else 1.0
				var clear:=lerpf(walk_y+hip_y+size*_foot_min(walking_angle),.0008,sit)
				leg.position=Vector3(sign*lerpf(.075,.084,sit)*size,-by-size*_foot_min(angle)+clear,-.050*size*sit)
				leg.rotation=Vector3(angle,0.,sign*.025*sit)
		else:
			legL.position=Vector3(-.075*size,hip_y,0.)
			legR.position=Vector3(.075*size,hip_y,0.)
			legL.rotation=Vector3(wa,0.,0.)
			legR.rotation=Vector3(wb,0.,0.)
		# Body and attachments stay rigid unit scale; only local coat softly
		# breathes. The three physical prizes never acquire parent scaling.
		var coat:Node3D=joints[id+"Coat"]
		coat.scale=Vector3(1.+.003*sin(t*2.3+i),lerpf(1.,.73,sit)*(1.+.009*sin(t*2.0+i)),1.+.003*sin(t*2.3+i))
		coat.position.y=.082*size*sit
		var head:Node3D=heads[i]
		head.position=Vector3(0.,(.540-.035*sit)*size,(.022+.018*sit)*size)
		var sleep:=i==4 and (stage<3 or (stage==3 and e0<.20))
		var yaw:=.075*sin(t*.91+i)*calm
		var pitch:=.052*sorrow-.034*joy+.025*w
		if _has_focus[i] and not sleep:
			var d:=head.to_local(_focus[i])
			# head.to_local includes the last pose; target from body/head root
			# to avoid accumulating look rotation across frames.
			d=body.to_local(_focus[i])-head.position
			if d.length_squared()>.02:
				# True focus remains the partner supplied by main; the
				# smaller adoption turn preserves the two visible faces.
				var adoption:=stage>=5 and home_reveal>.06 and (i==0 or i==4)
				var limit:=.45 if adoption else .74
				yaw=clampf(atan2(d.x,d.z),-limit,limit)
				pitch+=clampf(atan2(-d.y,maxf(.20,Vector2(d.x,d.z).length())),-.26 if adoption and i==4 else -.19,.24 if adoption and i==0 else .20)
		if sleep:
			pitch=.22+.045*sit+.025*sin(t*1.65);yaw=.013*sin(t)
		head.rotation=Vector3(lerp_angle(head.rotation.x,pitch,1-exp(-dt*6.2)),lerp_angle(head.rotation.y,yaw,1-exp(-dt*6.0)),.023*sin(t*1.10+i)*calm+.045*sorrow-.018*joy)
		var hat:=i==2 and _gift_mix[1]>.68
		var carry:=_gift_mix[0] if i==1 else (_gift_mix[2] if i==3 else 0.0)
		for sd in ["L","R"]:
			var sign:float=-1.0 if sd=="L" else 1.0
			var hand_goal:=Vector3(sign*.170,.215,.105+sign*gait*.065)*size
			# Expectation opens one paw slightly; worry keeps it near chest.
			hand_goal.y+=.018*size*joy-.022*size*sorrow
			if i in [1,3] and carry>.001:
				var mount:Node3D=fox_gift_mount if i==1 else rabbit_gift_mount
				var grip:=mount.position+Vector3(sign*(.166 if i==1 else .122),.180 if i==1 else .171,.026)
				hand_goal=hand_goal.lerp(grip,carry)
			if i==0 and sd=="R":hand_goal=hand_goal.lerp(keeper_umbrella_mount.position,_umbrella_mix)
			if i==0 and sd=="L":
				var welcome:=Vector3(-.145,.265,.158)*size
				if _has_focus[i] and _umbrella_mix>.1:
					var near:=body.to_local(_focus[i])
					welcome.x=clampf(near.x*.16,-.15*size,.045*size)
					welcome.z=.196*size
				hand_goal=hand_goal.lerp(welcome,_umbrella_mix*.8)
			if i==4:
				# Folded mitts rest gently across the knees while inside.
				var lap:=Vector3(sign*.127,.223,.124)*size
				hand_goal=hand_goal.lerp(lap,sit)
				if joy>.5:
					hand_goal.y+=.025*size*joy*(1-sit*.8)
					if stage>=5 and home_reveal>.05:hand_goal=hand_goal.lerp(Vector3(sign*.142,.247,.145)*size,(1-sit)*.25)
			_arm(id,sd,size,hand_goal,maxf(carry,_umbrella_mix if i==0 and sd=="R" else 0.0))
			var ear:Node3D=joints[id+"Ear"+sd]
			ear.visible=not hat
			ear.rotation=Vector3(.05*sorrow-.045*joy+.050*absf(gait),0.,sign*(.055*sorrow-.026*joy)+.045*sin(t*1.73+i+sign)*calm)
			var phase:=fmod(t+i*.71+.9,4.1+float(i)*.13)
			var open:=1.-.97*exp(-pow((phase-.25)/.10,2))
			if sleep:open=0.
			elif home_rest and i in [0,4]:open=_home_eye_open(i,reduced)
			var eye:Node3D=joints[id+"Eye"+sd];var lid:Node3D=joints[id+"Lid"+sd]
			eye.scale.y=maxf(.17,open);eye.visible=open>.18;lid.visible=open<=.23
		joints[id+"MouthSmile"].visible=joy>.43
		joints[id+"MouthSad"].visible=sorrow>.22
		joints[id+"MouthNeutral"].visible=joy<=.43 and sorrow<=.22
		var tail:Node3D=joints[id+"Tail"]
		var tail_y:=sin(t*(2.+joy*2.0)+i)*(.035+.10*joy)*calm
		var tail_x:=.08*sorrow-.04*joy+.020*sin(t*2.1+i)*calm
		if i==4:
			# Tuck the real tail IN the box, behind and beside the lower
			# haunch. No hidden clipping or collision-free visual substitute.
			tail.position=Vector3(.020*sit,(.195+.033*sit),lerpf(-.125,-.068,sit))*size
			tail.rotation=Vector3(lerpf(tail_x,.04,sit),lerp_angle(tail_y,PI*.55,sit),0.)
		else:
			tail.rotation=Vector3(tail_x,tail_y,0.)