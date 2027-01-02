extends Node3D
## Four original soft-sculpted story characters. Main/PlayMotion alone own
## world roots, jumps, pendulums, the slide, horse and toy trajectory.
const MODEL:="res://assets/cast/Cast.glb"
const Terrain=preload("res://environment.gd")
# Conservative sampled toe/heel/sole corners from the authored boot surface.
const BOOT_CONTACT=[Vector3(-.070,-.352,.220),Vector3(.070,-.352,.220),Vector3(-.075,-.358,.286),Vector3(.075,-.358,.286),Vector3(-.072,-.362,.359),Vector3(.072,-.362,.359),Vector3(-.039,-.350,.433),Vector3(.039,-.350,.433),Vector3(0,-.279,.210)]
var girl:Node3D
var yuanyuan:Node3D
var doudou:Node3D
var grape:Node3D
var girl_target:Node3D
var mint_target:Node3D
var bean_target:Node3D
var grape_target:Node3D
var yuanyuan_target:Node3D
var doudou_target:Node3D
var gift_mount:Node3D
var grape_hold:Node3D
var grape_hug:Node3D
var joints:Dictionary={}
var asset_ok:=false
var _girl_body:Node3D
var _girl_head:Node3D
var _gaze_world:=Vector3.ZERO
var _has_gaze:=false
var _grip_l_world:=Vector3.ZERO
var _grip_r_world:=Vector3.ZERO
var _has_grips:=false
var _last_t:=-1.0
var _last_roots:Dictionary={}
var _old_vy:Dictionary={}
var _squash:Dictionary={}
var _wave_mix:=0.0
var _sad_mix:=0.0
var _glad_mix:=0.0
var _girl_ride:=0.0
var _mint_ride:=0.0

func _ready()->void:
	var model:Node3D
	if FileAccess.file_exists(MODEL+".import") and ResourceLoader.exists(MODEL,"PackedScene"):
		var scene:=ResourceLoader.load(MODEL,"PackedScene") as PackedScene
		if scene:model=scene.instantiate() as Node3D
	if not model:
		var doc:=GLTFDocument.new()
		var state:=GLTFState.new()
		state.handle_binary_image=GLTFState.HANDLE_BINARY_EMBED_AS_UNCOMPRESSED
		if doc.append_from_file(MODEL,state)==OK:model=doc.generate_scene(state) as Node3D
	if not model:
		_fail();return
	add_child(model)
	var names:Array[String]=["Girl","GirlBody","GirlHead","GirlTarget","GirlSmile","GirlSad","HelmetGlass","HelmetFrame","Yuanyuan","Doudou","Grape","GiftMount","GrapeSmile","GrapeWorry"]
	for i in range(2):
		names.append("GirlEye"+str(i));names.append("GirlLid"+str(i))
	for side in ["L","R"]:
		for prefix in ["GirlUpper","GirlLower","GirlHand","GirlLeg"]:
			names.append(prefix+side)
	for kind in ["Mint","Bean","Grape"]:
		names.append(kind+"Body");names.append(kind+"Target")
		for i in range(1 if kind=="Bean" else 2):
			names.append(kind+"Eye"+str(i))
			names.append(kind+"Pupil"+str(i))
			names.append(kind+"Lid"+str(i))
		for side in ["L","R"]:
			names.append(kind+"Arm"+side);names.append(kind+"Foot"+side);names.append(kind+"Ear"+side)
	for id in names:
		var n:=model.find_child(id,true,false) as Node3D
		if not n:
			push_error("Mars cast missing "+id)
			_fail();return
		joints[id]=n
	girl=joints["Girl"];yuanyuan=joints["Yuanyuan"];doudou=joints["Doudou"];grape=joints["Grape"]
	_girl_body=joints["GirlBody"];_girl_head=joints["GirlHead"];girl_target=joints["GirlTarget"]
	mint_target=joints["MintTarget"];bean_target=joints["BeanTarget"];grape_target=joints["GrapeTarget"]
	yuanyuan_target=mint_target;doudou_target=bean_target
	gift_mount=joints["GiftMount"];grape_hold=gift_mount;grape_hug=gift_mount
	# Low-opacity, two-tone Fresnel visor. Direct BRDF mirror reflections
	# were larger than her head under the lamp; unshaded edges retain the glass
	# silhouette without covering her real worried/smiling eyes.
	var shader:=Shader.new()
	shader.code="""
shader_type spatial;
render_mode unshaded,blend_mix,depth_draw_never,cull_back,shadows_disabled;
void fragment(){
	float ndv=clamp(abs(dot(normalize(NORMAL),normalize(VIEW))),0.0,1.0);
	float f=pow(1.0-ndv,2.30);
	float edge=smoothstep(.79,1.0,f);
	ALBEDO=mix(vec3(.42,.58,.69),vec3(.83,.79,.66),edge);
	ALPHA=.014+.146*f+.025*edge;
}"""
	var glass:=ShaderMaterial.new();glass.shader=shader;glass.render_priority=4
	var helmet:Node3D=joints["HelmetGlass"]
	if helmet is MeshInstance3D:
		(helmet as MeshInstance3D).material_override=glass
		(helmet as MeshInstance3D).cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for part in helmet.find_children("*","MeshInstance3D",true,false):
		var m:=part as MeshInstance3D
		m.material_override=glass;m.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for n in [yuanyuan,doudou,grape]:
		_last_roots[n.name]=n.global_position;_old_vy[n.name]=0.0;_squash[n.name]=0.0
	asset_ok=true
	animate(0,0,Vector2.ZERO,1.0,0.0,false,false,false,false,false,false)
	print("MARS_CAST_READY joints=",joints.size()," gift foot anchor=",gift_mount.position)

func _anchor(label:String,parent:Node3D,p:Vector3=Vector3.ZERO)->Node3D:
	var n:=Node3D.new();n.name=label;parent.add_child(n);n.position=p;return n
func _fail()->void:
	push_error("Original Mars cast could not load.")
	girl=_anchor("GirlFallback",self);yuanyuan=_anchor("RoundFallback",self);doudou=_anchor("BeanFallback",self);grape=_anchor("GrapeFallback",self)
	girl_target=_anchor("GirlFace",girl,Vector3.UP*.9);mint_target=_anchor("MintFace",yuanyuan,Vector3.UP*.41);bean_target=_anchor("BeanFace",doudou,Vector3.UP*.36);grape_target=_anchor("GrapeFace",grape,Vector3.UP*.48)
	yuanyuan_target=mint_target;doudou_target=bean_target;gift_mount=_anchor("GiftFoot",grape,Vector3(0,.075,.31));grape_hold=gift_mount;grape_hug=gift_mount

func set_gaze(target_world:Vector3)->void:
	if target_world.is_finite():_gaze_world=target_world;_has_gaze=true

func clear_gaze()->void:
	_has_gaze=false

func set_grips(left_world:Vector3,right_world:Vector3)->void:
	if left_world.is_finite() and right_world.is_finite():
		_grip_l_world=left_world;_grip_r_world=right_world;_has_grips=true

func clear_grips()->void:
	_has_grips=false

func _smooth(a:float,b:float,t:float)->float:
	var v:=clampf((t-a)/maxf(.001,b-a),0,1)
	return v*v*(3-2*v)

func _between(node:Node3D,at:Vector3,tip:Vector3,len_rest:float)->void:
	var d:=tip-at;var y:=d.normalized()
	if d.length_squared()<.000001:return
	var z:=Vector3.BACK-y*Vector3.BACK.dot(y)
	if z.length_squared()<.012:
		z=Vector3.RIGHT-y*Vector3.RIGHT.dot(y)
	z=z.normalized();var x:=y.cross(z).normalized();z=x.cross(y).normalized()
	node.transform=Transform3D(Basis(x,y*(d.length()/maxf(.01,len_rest)),z),at)

# Real upper/lower limb reach: wrist centre placed at the actual chain point,
# elbow bends forwards and out a little. Applies from the seat-root coordinate
# frame, so root swing rotations cannot break hand/chain contact.
func _girl_arm(side:String,hand_goal:Vector3,waving:float)->void:
	var s:float=-1.0 if side=="L" else 1.0
	var hip:=_girl_body.transform*Vector3(s*.200,.365,.009)
	var goal:=hand_goal
	var d:=goal-hip
	var r:=clampf(d.length(),.045,.400)
	var dir:=d.normalized()
	if dir.length_squared()<.01:dir=Vector3.UP
	var l1:=.208;var l2:=.198
	var a:=(l1*l1-l2*l2+r*r)/(2*r)
	var h:=sqrt(maxf(0,l1*l1-a*a))
	var bend:=Vector3(s*.32,.06,1.0)
	bend=(bend-dir*bend.dot(dir)).normalized()
	if bend.length_squared()<.01:bend=Vector3.BACK
	var elbow:=hip+dir*a+bend*h
	var upper:Node3D=joints["GirlUpper"+side]
	var lower:Node3D=joints["GirlLower"+side]
	var mitten:Node3D=joints["GirlHand"+side]
	_between(upper,hip,elbow,.205);_between(lower,elbow,goal,.193)
	mitten.position=goal
	mitten.rotation=Vector3(.03*waving,.16*s*waving,s*.56*waving)

func animate(t:float,stage:int,swing_velocity:Vector2,sad:float,glad:float,mint_sitting:bool,bean_sliding:bool,grape_riding:bool,gifted:bool,waving:bool,reduced:bool=false)->void:
	if not asset_ok:return
	var dt:=1.0/60.0 if _last_t<0 else clampf(t-_last_t,0,.10)
	if _last_t<0 or t<_last_t:
		dt=1.0/60.0
		_wave_mix=0.0;_sad_mix=clampf(sad,0,1);_glad_mix=clampf(glad,0,1)
		for n in [yuanyuan,doudou,grape]:
			_last_roots[n.name]=n.global_position;_old_vy[n.name]=0.0;_squash[n.name]=0.0
	_last_t=t
	var calm:=.52 if reduced else 1.0
	_sad_mix=lerpf(_sad_mix,clampf(sad,0,1),1-exp(-dt*3.8))
	_glad_mix=lerpf(_glad_mix,clampf(glad,0,1),1-exp(-dt*4.0))
	_wave_mix=lerpf(_wave_mix,1.0 if waving else 0.0,1-exp(-dt*5.4))
	_girl_ride=lerpf(_girl_ride,clampf(swing_velocity.y/2.1,-1,1),1-exp(-dt*7.0))
	_mint_ride=lerpf(_mint_ride,clampf(swing_velocity.x/2.1,-1,1),1-exp(-dt*7.0))
	_girl_body.position=Vector3(0,.10,0)
	_girl_body.rotation=Vector3(.085*_girl_ride*calm+.038*_sad_mix,0,-.020*sin(t*.8)*calm)
	var yaw:float=-.27-.10*_sad_mix+.065*sin(t*.9)
	var pitch:float=.04+.19*_sad_mix
	if _has_gaze:
		var p:=_girl_body.to_local(_gaze_world)
		var d:=p-Vector3(0,.82,.015)
		# Follow the genuine friend without burying her eyes behind her
		# hair or helmet as she watches a lower, tiny friend.
		yaw=clampf(atan2(d.x,d.z),-.83,.83)
		pitch=clampf(atan2(-d.y,maxf(.25,Vector2(d.x,d.z).length())),-.16,.205)
	_girl_head.rotation=Vector3(lerp_angle(_girl_head.rotation.x,pitch,1-exp(-dt*3.9)),lerp_angle(_girl_head.rotation.y,yaw,1-exp(-dt*3.6)),.048+.028*sin(t*.85)*calm)
	# Girl sits on the physical board; both mittens at matching seat-local
	# hanging-chain positions. One only lets go when the story waves.
	for side in ["L","R"]:
		var s:float=-1.0 if side=="L" else 1.0
		var chain:=Vector3(s*.25,.63,0)
		if _has_grips:
			var ext:=girl.to_local(_grip_l_world if side=="L" else _grip_r_world)
			if ext.length_squared()<2.1:
				chain=ext
		var factor:=_wave_mix if side=="L" else 0.0
		var waved:=Vector3(-.330-.030*sin(t*4.1)*calm,.815+.032*sin(t*5.0)*calm,.085)
		_girl_arm(side,chain.lerp(waved,factor),factor)
		var leg:Node3D=joints["GirlLeg"+side]
		_clear_girl_boot(leg,-.50-_girl_ride*.27*calm+.016*sin(t*2.6+s),.015*s,-.018*s)
	joints["GirlSmile"].visible=_sad_mix<.56 or _glad_mix>.35
	joints["GirlSad"].visible=not joints["GirlSmile"].visible
	_girl_blink(t)
	_pose_friend("Mint",yuanyuan,t,stage,dt,calm,mint_sitting,false,false,gifted)
	_pose_friend("Bean",doudou,t,stage,dt,calm,false,bean_sliding,false,gifted)
	_pose_friend("Grape",grape,t,stage,dt,calm,false,false,grape_riding,gifted)

# The right swing passes over a raised patch. The true seat bottom can be
# only .112m above soil, so the girl dynamically lifts her boots rather
# than sinking into the real terrain. Use actual world heel/toe sample points
# from the sculpt and the environment's one canonical height function.
func _boot_gap(leg:Node3D,angle:float,yaw:float,roll:float)->float:
	var pose:=girl.global_transform*Transform3D(Basis.from_euler(Vector3(angle,yaw,roll)),leg.position)
	var gap:=INF
	for v in BOOT_CONTACT:
		var p:Vector3=pose*v
		gap=minf(gap,p.y-Terrain.ground_height(p.x,p.z))
	return gap

func _clear_girl_boot(leg:Node3D,desired:float,yaw:float,roll:float)->void:
	var pitch:=desired
	if _boot_gap(leg,pitch,yaw,roll)<.034:
		var safe:=maxf(-1.50,desired-1.10)
		if _boot_gap(leg,safe,yaw,roll)>=.034:
			var low:=safe;var high:=desired
			for i in range(5):
				var mid:float=(low+high)*.50
				if _boot_gap(leg,mid,yaw,roll)>=.034:low=mid
				else:high=mid
			pitch=low
		else:pitch=safe
	leg.rotation=Vector3(pitch,yaw,roll)

func _girl_blink(t:float)->void:
	var p:=fmod(t+1.5,5.9)
	var openness:=1.0-.96*exp(-pow((p-.26)/.095,2))
	for i in range(2):
		var e:Node3D=joints["GirlEye"+str(i)]
		var lid:Node3D=joints["GirlLid"+str(i)]
		e.scale.y=maxf(.11,openness);e.visible=openness>.10
		lid.visible=openness<.90;lid.scale.y=maxf(.11,1-openness*.85)

func _motion_squash(root:Node3D,dt:float,grounded:bool,calm:float)->float:
	var id:=root.name
	var old:Vector3=_last_roots[id]
	var delta:=root.global_position-old
	var vy:=delta.y/maxf(.001,dt) if delta.length()<.27 else 0.0
	_last_roots[id]=root.global_position
	var vy0:float=_old_vy[id]
	_old_vy[id]=vy
	var end:float=_squash[id]
	if grounded and vy0<-.35 and absf(vy)<.22:end=maxf(end,.16*calm)
	end*=exp(-dt*8.5)
	_squash[id]=end
	if not grounded:end=0.0
	return end-.035*clampf(vy/1.8,-1,1)*calm if grounded else 0.0

func _pose_friend(kind:String,root:Node3D,t:float,stage:int,dt:float,calm:float,mint_sit:bool,sliding:bool,riding:bool,gifted:bool)->void:
	var body:Node3D=joints[kind+"Body"]
	var mode:=mint_sit or sliding or riding
	var squash:=_motion_squash(root,dt,not mode,calm)
	var happy:=_glad_mix if kind!="Grape" else maxf(_glad_mix*.55,1.0 if gifted else 0.0)
	var stretch:=0.0 if kind=="Grape" and gifted else squash
	var sw:=.010*sin(t*2.4+(.8 if kind=="Bean" else 0.0))*calm*(.2+.8*happy)
	if mint_sit:
		body.position=Vector3(0,.004,0);body.scale=Vector3(.90,1,.98)
		body.rotation=Vector3(.12*_mint_ride*calm,0,.018*sin(t*1.2))
	elif sliding:
		body.position=Vector3(0,.005,0);body.scale=Vector3(1.00,.91,1.04)
		body.rotation=Vector3(.025*sin(t*3.1)*calm,0,.010*sin(t*1.7))
	elif riding:
		body.position=Vector3(0,.008,0);body.scale=Vector3.ONE
		body.rotation=Vector3(.047*sin(t*4.2)*calm,0,.026*sin(t*4.2+.5)*calm)
	else:
		body.position=Vector3(0,maxf(0.,.006+sw*.45),0)
		body.scale=Vector3(1+stretch*.30,1-stretch*.60,1+stretch*.28)
		body.rotation=Vector3(.02*sin(t*1.6)*calm,0,sw*.85)
	var look:=body.to_local(girl.global_position+Vector3.UP*.9)
	var gaze_x:=clampf(sin(atan2(look.x,look.z))*.024,-.027,.027)
	var gaze_y:=clampf((look.y-.45)*.017,-.017,.017)
	var p:=fmod(t+(1.2 if kind=="Mint" else (2.62 if kind=="Bean" else 3.4)),5.1 if kind=="Bean" else 6.2)
	var op:=1.0-.96*exp(-pow((p-.25)/.11,2))
	if kind=="Grape":
		joints["GrapeSmile"].visible=gifted
		joints["GrapeWorry"].visible=not gifted
		# An alert, shy gaze is still visible in shadow; worry is expressed
		# by the curved mouth and ears rather than half-close both eyes.
		if not gifted:op*=.96
	for i in range(1 if kind=="Bean" else 2):
		var e:Node3D=joints[kind+"Eye"+str(i)]
		var pupil:Node3D=joints[kind+"Pupil"+str(i)]
		var lid:Node3D=joints[kind+"Lid"+str(i)]
		e.scale.y=maxf(.10,op);e.visible=op>.10
		lid.visible=op<.60;lid.scale.y=maxf(.10,1-op)
		var v:=Vector3(gaze_x*(1.32 if kind=="Bean" else 1.0),gaze_y,0)
		pupil.position=pupil.position.lerp(v,1-exp(-dt*6.2))
	for side in ["L","R"]:
		var s:float=-1.0 if side=="L" else 1.0
		var foot:Node3D=joints[kind+"Foot"+side]
		var rest:=Vector3(s*(.104 if kind=="Mint" else .090),0,.026)
		if mint_sit:
			foot.position=Vector3(s*.109,-.073+.014*_mint_ride*calm,.208)
			foot.rotation=Vector3(-.23-.18*_mint_ride*calm,.12*s,.035*s)
		elif sliding:
			# Keep the entire core and limb width within the 0.60m trough.
			foot.position=Vector3(s*.092,0,.177)
			foot.rotation=Vector3(-.045,0,0)
		elif riding:
			foot.position=Vector3(s*.159,-.128,.102)
			foot.rotation=Vector3(.16,.16*s,-.22*s)
		else:
			foot.position=rest
			foot.rotation=Vector3.ZERO
		var shoulder_x:=.251 if kind=="Mint" else (.213 if kind=="Bean" else .201)
		var shoulder_y:=.255 if kind!="Grape" else .288
		var hip:Vector3=body.transform*Vector3(s*shoulder_x,shoulder_y,.032)
		var arm:Node3D=joints[kind+"Arm"+side]
		var arm_len:=.17 if kind=="Mint" else (.142 if kind=="Bean" else .165)
		var target:=Vector3(s*(shoulder_x+.043),shoulder_y-.112+.017*sin(t*2.7+s)*happy*calm,.100)
		if mint_sit:
			target=Vector3(s*.25,.485,0)
		elif sliding:
			# Arms fold forward, not sideways over the guards.
			hip.x=s*.188
			target=Vector3(s*.198,.222,.174)
		elif kind=="Grape" and gifted:
			# Real toy foot anchor is on body. Both soft paws surround toy
			# at its middle rather than crossing its face or moving its root.
			target=body.transform*Vector3(s*.140,.251,.327)
		elif happy>.65:
			target.y+=.062*maxf(0,sin(t*3.4+s))*happy*calm
		_between(arm,hip,target,arm_len)
		var ear:Node3D=joints[kind+"Ear"+side]
		if kind=="Mint":
			ear.rotation=Vector3(.085*sin(t*2.2+s)*calm+.14*(1-happy),0,s*(.16*(1-happy)+.095*sin(t*3.6+s)*calm))
		elif kind=="Grape":
			var perk:=1.0 if gifted else .0
			ear.rotation=Vector3(.05*sin(t*2.4+s)*calm,0,s*(.28*(1-perk)-.30*perk+.10*sin(t*3.5+s)*calm))
		else:
			ear.rotation.z=s*(.05+.03*sin(t*2.2)*calm)