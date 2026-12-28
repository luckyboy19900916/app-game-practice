extends Node3D
## Original illustrated cast. Only local posing is controlled here; main owns
## ground roots and story states. All materials and geometry live in Cast.glb.
const MODEL := "res://assets/cast/Cast.glb"
var girl:Node3D
var lantern:Node3D
var gosling:Node3D
var fox:Node3D
var mother:Node3D
var flock:Array[Node3D]=[]
var crows:Array[Node3D]=[]
var joints:Dictionary={}
var asset_ok:=false
var _bird_controls:Array[Array]=[]
var _crow_controls:Array[Array]=[]
var _last_t:=-1.0
var _cycle:=0.0
var _gos_cycle:=0.0
var _fox_cycle:=0.0
var _last_gos:=Vector3.ZERO
var _last_fox:=Vector3.ZERO
var _gos_move:=0.0
var _fox_move:=0.0
var _glide:=0.0
var _lean:=0.0
var _gaze:=0.0
var _gaze_y:=0.0
var _last_stage:=-1
var body:Node3D
var head:Node3D
var _lens:StandardMaterial3D
var _rest_flight:=Vector3.ZERO

func _ready() -> void:
	var model:Node3D
	if FileAccess.file_exists(MODEL+".import") and ResourceLoader.exists(MODEL,"PackedScene"):
		var scene:=ResourceLoader.load(MODEL,"PackedScene") as PackedScene
		if scene:
			model=scene.instantiate() as Node3D
	if not model:
		var doc:=GLTFDocument.new()
		var state:=GLTFState.new()
		state.handle_binary_image=GLTFState.HANDLE_BINARY_EMBED_AS_UNCOMPRESSED
		if doc.append_from_file(MODEL,state)==OK:
			model=doc.generate_scene(state) as Node3D
	if not model:
		_fail_anchors()
		return
	add_child(model)
	for id in ["Girl","GirlBody","GirlHead","LanternSwing","LanternAnchor","GirlEye0","GirlEye1","GirlLid0","GirlLid1","Scarf0","Scarf1","Scarf2",
		"Gosling","GosBody","GosHead","Fox","FoxBody","FoxHead","FoxTail","Mother","MotherBody","MotherNeck","FlightPrototype","CrowPrototype"]:
		var n:=model.find_child(id,true,false) as Node3D
		if not n:
			push_error("Ice cast missing "+id)
			_fail_anchors()
			return
		joints[id]=n
	for side in ["L","R"]:
		for prefix in ["Arm","Thigh","Shin","Boot","Braid","GosWing","GosFoot","FoxFore","FoxHind","FoxEar","MotherWing","MotherFoot"]:
			var id:=String(prefix)+String(side)
			var n:=model.find_child(id,true,false) as Node3D
			if not n:
				push_error("Ice cast missing "+id)
				_fail_anchors()
				return
			joints[id]=n
	girl=joints["Girl"]
	body=joints["GirlBody"]
	head=joints["GirlHead"]
	head.scale=Vector3.ONE*1.10
	lantern=joints["LanternAnchor"]
	gosling=joints["Gosling"]
	fox=joints["Fox"]
	mother=joints["Mother"]
	var template:Node3D=joints["FlightPrototype"]
	template.visible=false
	for i in range(7):
		var bird:=template.duplicate() as Node3D
		bird.name="MigratingGoose"+str(i)
		add_child(bird)
		bird.visible=false
		bird.scale=Vector3.ONE*(.77+.055*float(i%3))
		flock.append(bird)
		var controls:Array=[]
		for part in ["FlightBody","FlightWingL","FlightWingR","FlightTipL","FlightTipR"]:
			controls.append(bird.find_child(part,true,false))
		_bird_controls.append(controls)
	var crow_template:Node3D=joints["CrowPrototype"]
	crow_template.visible=false
	for i in range(3):
		var bird:=crow_template.duplicate() as Node3D
		bird.name="DistantCrow"+str(i)
		add_child(bird);bird.visible=false
		bird.scale=Vector3.ONE*(.64+.07*i)
		crows.append(bird)
		_crow_controls.append([bird.find_child("CrowWingL",true,false),bird.find_child("CrowWingR",true,false)])
	# Cloned glass emission material is owned by the child actor. Main can
	# use lantern.global_position as its single actual world-light anchor.
	var swing:Node3D=joints["LanternSwing"]
	var mesh:=swing as MeshInstance3D
	if not mesh:
		for n in swing.find_children("*","MeshInstance3D",true,false):
			mesh=n
			if mesh:break
	if mesh and mesh.mesh:
		for slot in range(mesh.mesh.get_surface_count()):
			var mat:=mesh.get_active_material(slot) as StandardMaterial3D
			if mat and mat.resource_name=="amber":
				_lens=mat.duplicate() as StandardMaterial3D
				mesh.set_surface_override_material(slot,_lens)
	_last_gos=gosling.global_position
	_last_fox=fox.global_position
	asset_ok=true
	animate(0,0,0,0,0)
	print("ICE_CAST_READY joints=",joints.size()," flock=",flock.size()," crows=",crows.size())

func _new_anchor(label:String,parent:Node3D)->Node3D:
	var n:=Node3D.new();n.name=label;parent.add_child(n);return n

func _fail_anchors()->void:
	push_error("Original Ice Lantern cast could not load")
	girl=_new_anchor("GirlFallback",self)
	gosling=_new_anchor("GoslingFallback",self)
	fox=_new_anchor("FoxFallback",self)
	mother=_new_anchor("MotherFallback",self)
	lantern=_new_anchor("LanternFallback",girl);lantern.position=Vector3(-.2,.95,.25)

func _s(a:float,b:float,x:float)->float:
	var k:=clampf((x-a)/maxf(.0001,b-a),0,1)
	return k*k*(3.0-2.0*k)

func _pt(id:String,at:Vector3,towards:Vector3,rest:float)->void:
	var n:Node3D=joints[id]
	var d:=towards-at
	if d.length_squared()<.000001:return
	var y:=d.normalized()
	var z:=Vector3.BACK-y*Vector3.BACK.dot(y)
	if z.length_squared()<.01:z=Vector3.RIGHT-y*Vector3.RIGHT.dot(y)
	z=z.normalized()
	var x:=y.cross(z).normalized()
	z=x.cross(y).normalized()
	n.transform=Transform3D(Basis(x,y*d.length()/maxf(.001,rest),z),at)

# Both thighs and shins solve to the blades' real contact points. The
# blade is its own pivot at ice level, so pelvis bank does not bury it.
func _leg(id:String,hip:Vector3,foot:Vector3,yaw:float,roll:float,pitch:float)->void:
	var boot:Node3D=joints["Boot"+id]
	boot.position=foot
	boot.rotation=Vector3(pitch,yaw,roll)
	# Boot sole pivot is on the runner. Ankle centre is 0.116m above it.
	var ankle:Vector3=boot.transform*Vector3(0,.116,-.011)
	var d:=ankle-hip
	var dist:=d.length()
	var l1:=.205
	var l2:=.175
	var r:=clampf(dist,.07,l1+l2-.0015)
	var dir:=d.normalized()
	var a:=(l1*l1-l2*l2+r*r)/(2*r)
	var h:=sqrt(maxf(0,l1*l1-a*a))
	var forward:=Vector3.BACK-dir*Vector3.BACK.dot(dir)
	if forward.length_squared()<.01:forward=Vector3.RIGHT-dir*Vector3.RIGHT.dot(dir)
	var knee:=hip+dir*a+forward.normalized()*h
	_pt("Thigh"+id,hip,knee,.205)
	_pt("Shin"+id,knee,ankle,.175)

func animate(t:float,stage:int,speed:float,turn:float,phase:float,reduced:bool=false)->void:
	if not asset_ok:return
	var dt:=1.0/60.0 if _last_t<0 else clampf(t-_last_t,0,.10)
	if t<_last_t or _last_stage<0:
		_cycle=0.0;_gos_cycle=0.0;_fox_cycle=0.0
		_last_gos=gosling.global_position;_last_fox=fox.global_position
		_gos_move=0;_fox_move=0
		dt=1.0/60.0
	_last_t=t
	_last_stage=stage
	var atten:=.48 if reduced else 1.0
	var g:=clampf(absf(speed)/1.15,0,1)
	_glide=lerpf(_glide,g,1-exp(-dt*7.4))
	_lean=lerpf(_lean,clampf(turn,-1.0,1.0)*_glide,1-exp(-dt*6.0))
	_cycle+=dt*(3.5+2.0*_glide)*_glide
	var w:=sin(_cycle)
	var bounce:=sin(_cycle*2.0)
	body.position=Vector3(w*.019*_glide,.431-.043*_glide+.005*bounce*_glide,.008*_glide)
	body.rotation=Vector3(.164*_glide+.008*bounce,-w*.055*_glide,-.265*_lean*atten)
	for side in ["L","R"]:
		var s:float=-1.0 if side=="L" else 1.0
		var k:=_cycle if s<0 else _cycle+PI
		var drive:=maxf(0,sin(k))
		var recover:=maxf(0,-sin(k))
		var spread:=.089+.118*drive*_glide
		var foot:=Vector3(s*spread,.026*recover*_glide,-.181*drive*_glide+.062*recover*_glide)
		var hip:Vector3=body.transform*Vector3(s*.090,-.015,0)
		var edge:=s*.049*drive*_glide*atten-.149*_lean*atten
		var toe:=s*(.05+.18*drive*_glide)+.13*_lean
		_leg(side,hip,foot,toe,edge,-.065*recover*_glide)
	var a:Node3D=joints["ArmR"]
	a.rotation=Vector3(-.13*_glide+.06*w*_glide,-.23*_glide,.18+.24*_glide-.06*w*_glide)
	var b:Node3D=joints["ArmL"]
	b.rotation=Vector3(-.08-.10*_glide+.05*w*_glide,.08*_lean,.025+.035*w*_glide)
	var sway:Node3D=joints["LanternSwing"]
	sway.rotation=Vector3(-b.rotation.x*.65-.07*_glide+sin(_cycle-.4)*.08*_glide*atten,0,-body.rotation.z*.73-b.rotation.z*.32)
	# Child's gaze attends to the actual story companion, not to the camera.
	var aim:=0.0
	var down:=.025
	if stage==0 or stage==3 or stage>=5:
		var target:Node3D=fox if stage==3 else (mother if stage>=5 and mother.visible else gosling)
		if target.visible:
			var local:=girl.to_local(target.global_position+Vector3.UP*(.28 if target==gosling else .50))
			aim=clampf(atan2(local.x,local.z),-.46,.46)
			down=clampf(atan2(.99-local.y,maxf(.4,Vector2(local.x,local.z).length())), -.19,.235)
	elif stage==1:
		down=.14
	elif stage==2:down=-.10
	_gaze=lerpf(_gaze,aim,1-exp(-dt*3.7))
	_gaze_y=lerpf(_gaze_y,down,1-exp(-dt*3.9))
	head.rotation=Vector3(_gaze_y+sin(t*.85)*.024*atten,_gaze-.036*w*_glide,-.017*_lean)
	var blink_phase:=fmod(t+2.14,5.85)
	var open:=1.0-.96*exp(-pow((blink_phase-.31)/.095,2))
	for i in range(2):
		var eye:Node3D=joints["GirlEye"+str(i)]
		var lid:Node3D=joints["GirlLid"+str(i)]
		eye.scale.y=maxf(.12,open);eye.visible=open>.12
		lid.visible=open<.88
		lid.scale.y=maxf(.10,1.0-open*.85)
	for i in range(3):
		var scarf:Node3D=joints["Scarf"+str(i)]
		scarf.rotation=Vector3(-.18*(1-_glide)*(1.0 if i==0 else .62)+sin(t*5.4-i*.86)*.14*(.3+.7*_glide)*atten,sin(t*4.3-i*.76)*.12*_glide*atten+_lean*.09,-.035*_lean)
	for side in ["L","R"]:
		var braid:Node3D=joints["Braid"+side]
		var s:float=-1.0 if side=="L" else 1.0
		braid.rotation=Vector3(.13*_glide+sin(t*4.0+s)*.08*_glide*atten,.035*_lean,-s*.035+_lean*.15*atten+.04*sin(t*3.3+s)*_glide)
	if _lens:
		_lens.emission_energy_multiplier=1.44+.065*sin(t*4.6)*atten+(.20 if stage>=3 else 0.0)
	_pose_gosling(t,stage,phase,dt,atten)
	_pose_fox(t,stage,phase,dt,atten)
	_pose_mother(t,stage,phase,atten)
	_pose_flock(t,stage,phase,atten)

func _pose_gosling(t:float,stage:int,phase:float,dt:float,atten:float)->void:
	var delta:=(gosling.global_position-_last_gos);delta.y=0
	var gs:=clampf(delta.length()/maxf(.001,dt)/.66,0,1) if delta.length()<.12 else 0.0
	_last_gos=gosling.global_position
	_gos_move=lerpf(_gos_move,gs,1-exp(-dt*7.0))
	_gos_cycle+=dt*TAU*2.35*_gos_move
	var wadd:=sin(_gos_cycle)
	var gbody:Node3D=joints["GosBody"]
	gbody.position.y=.011*absf(wadd)*_gos_move
	gbody.rotation.z=.075*wadd*_gos_move*atten+.017*sin(t*2.6)
	var gh:Node3D=joints["GosHead"]
	var seek:=girl
	if stage>=5 and mother.visible:seek=mother
	var dir:=gosling.to_local(seek.global_position)
	var yaw:=clampf(atan2(dir.x,dir.z),-.56,.56)
	var sad:=1.0 if stage==0 and phase<.9 else 0.0
	gh.rotation=Vector3(.015+.13*sad-.035*sin(_gos_cycle)*_gos_move, yaw*.60, .04*sin(t*1.7))
	for side in ["L","R"]:
		var s:float=-1.0 if side=="L" else 1.0
		var f:Node3D=joints["GosFoot"+side]
		var k:=_gos_cycle+(PI if s>0 else 0.0)
		f.position=Vector3(s*.044,maxf(0,sin(k))*.018*_gos_move,.021+.031*cos(k)*_gos_move)
		f.rotation.x=-sin(k)*.11*_gos_move
		var wing:Node3D=joints["GosWing"+side]
		var flit:=.55 if stage==5 and phase>4.15 and phase<6.70 else (.35 if sad>0 else .05)
		wing.rotation.z=s*(.12+flit*absf(sin(t*8.5))*atten+.10*_gos_move*absf(wadd))
		wing.rotation.y=-s*.10*flit

func _pose_fox(t:float,stage:int,phase:float,dt:float,atten:float)->void:
	var delta:=fox.global_position-_last_fox;delta.y=0
	var fs:=clampf(delta.length()/maxf(.001,dt)/.82,0,1) if delta.length()<.15 else 0.
	_last_fox=fox.global_position
	_fox_move=lerpf(_fox_move,fs,1-exp(-dt*6.0))
	_fox_cycle+=dt*TAU*1.9*_fox_move
	var rock:=sin(_fox_cycle)
	var fb:Node3D=joints["FoxBody"]
	fb.rotation=Vector3(.027*rock*_fox_move,0,.035*sin(_fox_cycle*.5)*_fox_move)
	fb.position.y=.012*absf(rock)*_fox_move
	var fh:Node3D=joints["FoxHead"]
	var dir:=fox.to_local(girl.global_position+Vector3.UP*.60)
	var yaw:=clampf(atan2(dir.x,dir.z),-.50,.50)
	fh.rotation=Vector3(-.13+.06*rock*_fox_move,yaw*.58,.056*sin(t*1.4)*atten)
	var tail:Node3D=joints["FoxTail"]
	tail.rotation=Vector3(.025*sin(t*2.1),(.14+.18*_fox_move)*sin(t*3.3)*atten,.065*cos(t*2.3)*atten)
	for side in ["L","R"]:
		var s:float=-1.0 if side=="L" else 1.0
		var k:=_fox_cycle+(PI if s>0 else 0.0)
		var fore:Node3D=joints["FoxFore"+side]
		var hind:Node3D=joints["FoxHind"+side]
		fore.rotation.x=sin(k)*.34*_fox_move
		hind.rotation.x=-sin(k)*.32*_fox_move
		fore.position.y=.167+.008*maxf(0,sin(k))*_fox_move
		hind.position.y=.171+.009*maxf(0,-sin(k))*_fox_move
		var ear:Node3D=joints["FoxEar"+side]
		ear.rotation.z=s*(.07+.075*sin(t*2.1+s)*atten)

func _pose_mother(t:float,stage:int,phase:float,atten:float)->void:
	# Story's real timing: parent descends 0.95--3.35s, gosling reaches her
	# by 5.1s; hold a visible nuzzle from 4.6 until 7.8s BEFORE ascent.
	var embrace:=_s(4.25,5.02,phase)*(1-_s(7.28,8.03,phase)) if stage==5 else 0.0
	var flight:=maxf(1.0-_s(2.9,3.35,phase),_s(7.8,8.5,phase)) if stage==5 else 0.0
	var n:Node3D=joints["MotherNeck"]
	var dir:=mother.to_local(gosling.global_position+Vector3.UP*.14)
	var look:=clampf(atan2(dir.x,dir.z),-.35,.35)
	n.rotation=Vector3(.065+embrace*.74+.016*sin(t*2.3)-flight*.16,look*.48,.025*sin(t*1.20)*(1.0-embrace*.70))
	var body_pose:Node3D=joints["MotherBody"]
	body_pose.rotation=Vector3(.02*embrace-.08*flight+.026*sin(t*TAU*2.10)*flight,0,0)
	# Actual contact solve in the mother's moving body space. Permit the
	# flexible base of the long neck to settle inward *inside* her breast
	# as the head bows, instead of sliding the mother's or chick's roots.
	var chick_head:Node3D=joints["GosHead"]
	var chick_bill:Vector3=body_pose.to_local(chick_head.to_global(Vector3(0,.029,.160)))
	var bill_from_neck:=n.basis*Vector3(0,.323,.239)
	var wanted_bill:=chick_bill+Vector3(0,.018,-.014)
	var flex:=wanted_bill-bill_from_neck
	var settled:=Vector3(clampf(flex.x,-.036,.036),clampf(flex.y,.205,.31),clampf(flex.z,-.073,.174))
	n.position=Vector3(0,.288,.174).lerp(settled,embrace)
	for side in ["L","R"]:
		var s:float=-1.0 if side=="L" else 1.0
		var w:Node3D=joints["MotherWing"+side]
		w.position=Vector3(s*.135,.318,.066+.055*embrace)
		w.scale=Vector3(1,1,1+.30*embrace)
		var flap:=sin(t*TAU*2.1)
		# Flap during actual flight; in reunion swing the layered remiges
		# around toward the chick instead of splaying rigidly sideways.
		w.rotation=Vector3(.040*sin(t*1.2)+.13*embrace+.22*flight*flap,-s*(embrace*2.64+.82*flight),s*(.07+embrace*.28+flight*(.42+.72*flap))*atten)
		var f:Node3D=joints["MotherFoot"+side]
		f.rotation.x=.60*flight

func _pose_flock(t:float,stage:int,phase:float,atten:float)->void:
	for i in range(flock.size()):
		var bird:=flock[i]
		var controls:=_bird_controls[i]
		var wing_l:Node3D=controls[1];var wing_r:Node3D=controls[2]
		var tip_l:Node3D=controls[3];var tip_r:Node3D=controls[4]
		bird.visible=stage==0 or stage>=4
		var idx:=float(i)
		var rank:=floori((idx+1.0)*.5)
		var side:float=-1.0 if i%2==0 else 1.0
		if i==0:side=0.0
		var x:float;var z:float;var y:float;var heading:float
		if stage==5:
			var a:=phase*.35+idx*.29
			x=sin(a)*2.55;z=-.8+cos(a)*2.30;y=1.70+.19*sin(a+idx)
			heading=atan2(cos(a),-sin(a))
		elif stage>=6:
			x=-1.35+phase*.54+side*rank*.22;z=-2.1-phase*.48+rank*.23
			y=1.65+phase*.20+.11*(i%3);heading=2.30
			bird.visible=phase<7.0
		else:
			var u:=fmod(t*.34+i*.025,6.7)-3.35
			x=u-side*.15*rank;z=-2.8-side*rank*.24-.20*rank
			y=1.43+.10*(i%3);heading=PI*.50
		bird.position=Vector3(x,y+.025*sin(t*3+idx),z)
		bird.rotation=Vector3(-.065,heading,.035*sin(t*.9+idx))
		var flap:=sin(t*TAU*1.75+idx*.35)
		var delay:=sin(t*TAU*1.75+idx*.35-.67)
		wing_l.rotation.z=-(.13+.48*flap)*atten;wing_r.rotation.z=(.13+.48*flap)*atten
		tip_l.rotation.z=-(.05+.48*delay)*atten;tip_r.rotation.z=(.05+.48*delay)*atten
	for i in range(crows.size()):
		var bird:=crows[i];bird.visible=stage<4
		var a:=t*.32+float(i)*2.1;var r:=2.25+.22*i
		bird.position=Vector3(sin(a)*r,1.18+.24*i+sin(a*3)*.06,cos(a)*r-.4)
		bird.rotation.y=atan2(cos(a),-sin(a))
		var cl:Node3D=_crow_controls[i][0];var cr:Node3D=_crow_controls[i][1]
		var f:=sin(t*TAU*2.2+i)
		cl.rotation.z=-(.10+.57*f)*atten;cr.rotation.z=(.10+.57*f)*atten
