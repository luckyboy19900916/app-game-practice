extends Node3D
## Independent civil spacecraft story. Actions are real projected goals or
## an explicit keyboard/UI alternative. All movement belongs to Motion.
const Env=preload("res://environment.gd")
const Cast=preload("res://cast.gd")
const Props=preload("res://props.gd")
const Motion=preload("res://motion.gd")
const CHAPTERS=[0,1,6,7]
const STARS=[Vector3(-2.4,1.6,-82),Vector3(2.6,-1.0,-98),Vector3(0.2,2.6,-114)]
const STOPS=[Vector3(0,-.35,0),Vector3(0,-.35,-45),Vector3(0,-.35,-73),Vector3(0,-.35,-89),Vector3(0,-.35,-105),Vector3(0,-.35,-121),Vector3(.7,.15,-127.7),Vector3(0,-.35,-252.5)]
const ROBOT_HOME=Vector3(2.4,.9,-130)
const IDS=["launch","gate","star-1","star-2","star-3","robot","headlight","window"]
const NAMES=["起飞之前","花瓣之门","第一颗星糖","第二颗星糖","最后一颗星糖","迷路的朋友","熄灭的灯环","家在那一边","晚安，小熊"]
const LINES=[
	"今天玩得真开心。点点小熊，出发回家。",
	"一道圆门挡在前面。点它中央的小灯，请它开门。",
	"左边有颗金色星星糖。点它，小熊会飞过去。",
	"还有一颗粉色的星星糖，在另一边。",
	"第三颗星星糖藏在更高一点的地方。",
	"红灯一闪一闪。小机器人找不到回家的路了。",
	"前面的灯都不亮了。打开飞船的大灯。",
	"小行星上有一扇亮窗。跟妈妈说：我回来啦。",
	"三颗星星糖，一颗给妈妈，一颗给朋友，一颗留给明天。"
]
const ACTIONS=["发动飞船","打开圆门","收第一颗","收第二颗","收第三颗","带它同行","打开大灯","敲敲窗户"]
const SHOTS=[
	"发动机轻轻响了。星光从窗外流过。",
	"花瓣一片片让开，路通啦。",
	"靠近它，小小的金光正等着我们。",
	"慢一点。它朝我们笑呢。",
	"三颗都收好啦，带回家吧。",
	"红灯变成青色。我们一起走。",
	"灯照着前方。一圈、一圈，又亮起来。",
	"妈妈听见敲窗声。飞船降落在家门前。"
]
var env
var cast
var props
var motion
var camera:Camera3D
var headlamp:SpotLight3D
var stage:=0
var elapsed:=0.0
var clock:=0.0
var phase:=0.0
var substep:=0
var ready_for_input:=false
var transition:=false
var finished:=false
var cover:=true
var cover_clock:=0.0
var cover_leg:=0
var reduced_motion:=false
var automatic:=false
var auto_wait:=0.0
var accepted_count:=0
var human_count:=0
var synthetic_count:=0
var rejected_count:=0
var chapter_start:=0
var gate_open:=0.0
var collected:=PackedByteArray([0,0,0])
var star_count:=0
var friend:=false
var headlight:=0.0
var landed:=0.0
var mom:=0.0
var night:=0.0
var restored_count:=0
var lit_order:=PackedInt32Array()
var crossing_distances:=PackedFloat32Array()
var pickup_distances:=PackedFloat32Array()
var input_source:=""
var pointer_id:=-99
var pointer_base:=Vector2.ZERO
var pointer_last:=Vector2.ZERO
var pointer_moved:=0.0
var drag_input:=0.0
var drag_goal:=0.0
var target_feedback_until:=-1.0
var camera_initialized:=false
var stage_when_last_ready:=-1
var last_ready:=false
var test_failures:Array[String]=[]
var overlay:Control
var title:Label
var title_sub:Label
var heading:Label
var caption:Label
var status:Label
var meter:ProgressBar
var help:Label
var story_box:VBoxContainer
var action_box:VBoxContainer
var primary:Button
var replay:Button
var options:Button
var drawer:PanelContainer
var chapter_menu:OptionButton
var motion_switch:CheckButton
var mute_switch:CheckButton
var marker:Marker
var voice:AudioStreamPlayer
var hum:AudioStreamPlayer
var audio_started:=false

class Marker extends Control:
	var active:=false
	var pulse:=0.0
	var emphasis:=false
	func _draw()->void:
		if not active:return
		var r:=21.0+1.5*pulse+3.0*float(emphasis)
		draw_arc(Vector2.ZERO,r,-PI*.79,-PI*.15,45,Color(0.01,0.04,0.08,.88),5,true)
		draw_arc(Vector2.ZERO,r,PI*.21,PI*.85,45,Color(0.01,0.04,0.08,.88),5,true)
		draw_arc(Vector2.ZERO,r,-PI*.79,-PI*.15,45,Color("#ffde9b"),2.2,true)
		draw_arc(Vector2.ZERO,r,PI*.21,PI*.85,45,Color("#ffde9b"),2.2,true)
		var diamond:=Vector2(0,-r-4)
		draw_colored_polygon(PackedVector2Array([diamond+Vector2(0,-4),diamond+Vector2(3,0),diamond+Vector2(0,4),diamond+Vector2(-3,0)]),Color("#fff0c1"))

func _ready()->void:
	env=Env.new()
	add_child(env)
	props=Props.new()
	add_child(props)
	cast=Cast.new()
	add_child(cast)
	motion=Motion.new()
	add_child(motion)
	camera=Camera3D.new()
	camera.near=0.045
	camera.far=1700.0
	camera.fov=47.0
	add_child(camera)
	camera.make_current()
	headlamp=SpotLight3D.new()
	headlamp.name="NavigationLamp"
	headlamp.light_color=Color("#ffedcd")
	headlamp.light_energy=0
	headlamp.spot_range=29
	headlamp.spot_angle=32
	headlamp.spot_angle_attenuation=1.0
	headlamp.spot_attenuation=1.0
	headlamp.shadow_enabled=false
	cast.lamp.add_child(headlamp)
	motion.ring_restored.connect(_on_ring)
	_build_hud()
	_restart(0)
	var args:=OS.get_cmdline_user_args()
	automatic=args.has("--auto")
	if args.has("--verify"):
		set_process(false)
		call_deferred("_verify")
	elif args.has("--capture"):
		set_process(false)
		call_deferred("_capture")
	else:
		_begin_cover()

func _begin_cover()->void:
	cover=true
	cover_clock=0
	cover_leg=0
	camera_initialized=false
	motion.reset(Vector3(0,-.35,0))
	motion.travel_to(Vector3(0,-.35,-32),4.6,true)
	_layout_hud()
	_update_hud()
	_update_camera(0,true)

func _restart(at:int=0)->void:
	cover=false
	finished=false
	chapter_start=clampi(at,0,7)
	stage=chapter_start
	clock=0.0
	elapsed=0.0
	phase=0.0
	substep=0
	transition=false
	ready_for_input=true
	accepted_count=0
	human_count=0
	synthetic_count=0
	rejected_count=0
	auto_wait=0
	drag_input=0
	drag_goal=0
	pointer_id=-99
	gate_open=1.0 if chapter_start>=2 else 0.0
	collected=PackedByteArray([0,0,0])
	star_count=clampi(chapter_start-2,0,3)
	for i in range(star_count):
		collected[i]=1
	friend=chapter_start>=6
	headlight=1.0 if chapter_start>=7 else 0.0
	mom=0.0
	landed=0.0
	night=0.0
	lit_order=PackedInt32Array()
	crossing_distances=PackedFloat32Array()
	pickup_distances=PackedFloat32Array()
	restored_count=8 if chapter_start>=7 else 0
	if props.has_method("reset"):
		props.reset()
	motion.reset(STOPS[chapter_start])
	motion.set_gate_open(gate_open)
	motion.set_headlight(headlight>0.5)
	if restored_count==8:
		motion.seed_restored(PackedInt32Array([20,21,22,23,24,25,26,27]))
	motion.set_drag(0)
	cast.robot.position=motion.position_world+Vector3(2.1,.62,.6) if friend else ROBOT_HOME
	cast.robot.visible=true
	cast.mother.visible=false
	cast.mother.position=props.mother_anchor.global_position
	cast.mother.rotation.y=props.mother_anchor.global_rotation.y
	camera_initialized=false
	stage_when_last_ready=-1
	_sync_actors(0)
	_update_camera(0,true)
	_layout_hud()
	_update_hud()
	print("STAR_RESTART at=",chapter_start," distance=",-motion.position_world.z)

func _start_story(human:bool=true)->void:
	if human:_begin_audio()
	_restart(0)

func _goal_id()->String:
	return IDS[stage] if stage<8 else "done"

func _target()->Vector3:
	if stage==0 or stage==6:
		return cast.pilot.global_position
	if stage==1:return props.gate_target.global_position
	if stage>=2 and stage<=4:return props.stars[stage-2].global_position
	if stage==5:return cast.robot_target.global_position
	if stage==7:return props.house_target.global_position
	return cast.ship.global_position

func _ready_for_input()->bool:
	return ready_for_input and not transition and not cover and not finished and stage<8

func _accept(source:String)->bool:
	if not _ready_for_input():
		rejected_count+=1
		return false
	accepted_count+=1
	if source in ["auto","capture","verify","benchmark","test"]:
		synthetic_count+=1
	else:
		human_count+=1
		_begin_audio()
	input_source=source
	var acted:=stage
	stage+=1
	elapsed=0.0
	phase=0.0
	substep=0
	transition=true
	ready_for_input=false
	auto_wait=0.0
	drag_goal=0.0
	motion.set_drag(0)
	print("STAR_INPUT target=",IDS[acted]," stage=",stage," source=",source)
	if audio_started and not mute_switch.button_pressed:
		voice.play()
	match acted:
		0:motion.travel_to(STOPS[1],8.0,true)
		1:pass
		2,3,4:
			var index:=acted-2
			motion.travel_to(STARS[index]+Vector3(0,0,1.2),6.5,true)
		5:
			motion.travel_to(STOPS[6],6.5,true)
		6:pass
		7:pass
	_update_hud()
	return true

func _ease(value:float)->float:
	var u:=clampf(value,0.0,1.0)
	return u*u*(3.0-2.0*u)

func _next_phase(value:int)->void:
	substep=value
	phase=0.0

func _finish_transition()->void:
	transition=false
	ready_for_input=stage<8
	substep=0
	phase=0.0
	drag_goal=0
	if stage==8:
		finished=true
		ready_for_input=false
	print("STAR_READY stage=",stage," distance=",-motion.position_world.z," sweets=",star_count," restored=",restored_count)
	_update_hud()

func _on_ring(index:int)->void:
	if index<20 or index>27 or lit_order.has(index):
		return
	lit_order.append(index)
	crossing_distances.append(-motion.position_world.z)
	restored_count=clampi(motion.restored_rings.size(),0,8)
	if audio_started and not mute_switch.button_pressed:
		voice.play()
	print("STAR_RING_RESTORED index=",index," distance=",-motion.position_world.z)

func _transition(dt:float)->void:
	if not transition:return
	phase+=dt
	match stage:
		1:
			if motion.arrived():_finish_transition()
		2:
			if substep==0:
				gate_open=_ease(phase/2.2)
				motion.set_gate_open(gate_open)
				if phase>=2.55:
					gate_open=1.0
					motion.set_gate_open(1.0)
					_next_phase(1)
					motion.travel_to(STOPS[2],8.1,true)
			elif motion.arrived():_finish_transition()
		3,4,5:
			var index:=stage-3
			if substep==0:
				if motion.near(STARS[index],1.65) and motion.arrived():
					pickup_distances.append(motion.position_world.distance_to(STARS[index]))
					collected[index]=1
					star_count+=1
					_next_phase(1)
					if audio_started and not mute_switch.button_pressed:
						voice.play()
					print("STAR_SWEET_COLLECTED index=",index," near=",pickup_distances[-1])
			elif substep==1 and phase>=0.65:
				_next_phase(2)
				motion.travel_to(STOPS[stage],7.5,true)
			elif substep==2 and motion.arrived():_finish_transition()
		6:
			if substep==0 and motion.arrived() and motion.near(ROBOT_HOME,3.4):
				friend=true
				_next_phase(1)
			elif substep==1 and phase>=1.25:_finish_transition()
		7:
			if substep==0:
				headlight=_ease(phase/.7)
				motion.set_headlight(headlight>0.51)
				if phase>=1.0:
					_next_phase(1)
					headlight=1.0
					motion.set_headlight(true)
					motion.cruise_to(Vector3(0,-.35,-224),9.5)
			elif substep==1 and -motion.position_world.z>=223.9:
				_next_phase(2)
				motion.travel_to(STOPS[7],9.5,true)
			elif substep==2 and motion.arrived():_finish_transition()
		8:
			# Knock, see mother, settle above the pad, then actually land.
			if substep==0:
				mom=_ease((phase-.33)/1.2)
				if phase>=1.8:
					_next_phase(1)
					var p:Vector3=props.pad.global_position+Vector3(0,1.65,4.2)
					motion.travel_to(p,4.5,true)
			elif substep==1 and motion.arrived():
				_next_phase(2)
				motion.travel_to(props.pad.global_position+Vector3.UP*.57,2.25,true)
			elif substep==2:
				headlight=move_toward(headlight,0.0,dt*.65)
				motion.set_headlight(headlight>0.5)
				if motion.arrived():
					landed=1.0
					_next_phase(3)
			elif substep==3:
				night=_ease(phase/2.0)
				# The welcome stays: the window opens and mother remains visible
				# until the player chooses replay or another chapter.
				mom=1.0
				if phase>=2.0:
					night=1
					mom=1.0
					headlight=0
					_finish_transition()

func _sync_actors(dt:float)->void:
	cast.ship.global_position=motion.position_world
	var ship_basis:Basis=motion.basis_world
	cast.ship.global_transform=Transform3D(ship_basis,motion.position_world)
	headlamp.light_energy=headlight*3.7
	if friend:
		var target:Vector3=cast.ship.global_position+Vector3(2.1,.62,.6)
		if stage==8 and landed>0.5:
			target=props.pad.global_position+Vector3(2.18,.85,1.35)
		cast.robot.global_position=cast.robot.global_position.lerp(target,1-exp(-maxf(0.0,dt)*4.0))
		cast.robot.rotation.y=lerp_angle(cast.robot.rotation.y,0.0,1-exp(-maxf(0.0,dt)*4.0))
	else:
		cast.robot.global_position=ROBOT_HOME
		cast.robot.rotation.y=0.0
	cast.mother.global_position=props.mother_anchor.global_position
	cast.mother.global_rotation.y=props.mother_anchor.global_rotation.y
	cast.mother.visible=mom>0.015
	cast.animate(clock,stage,motion.speed,motion.roll,elapsed,headlight,friend,reduced_motion)
	if cast.has_method("pose_mother"):
		cast.pose_mother(clock,mom,landed>0.5)
	props.animate(clock,gate_open,collected,mom,landed,night,reduced_motion)
	env.animate(clock,-motion.position_world.z,restored_count,headlight,night,reduced_motion)

func _update_camera(dt:float,snap:bool=false)->void:
	var p:Vector3=motion.position_world
	var size:=get_viewport().get_visible_rect().size
	var portrait:=size.x<size.y
	var eye:=p+Vector3(0.95,1.95,7.0)
	var look:=Vector3(p.x*.35,p.y*.35,p.z-22)
	var fov:=47.0
	if cover:
		eye=p+Vector3(0.72,2.1,7.7)
		look=Vector3(.18,-.15,p.z-28)
	elif stage==0:
		eye=p+Vector3(1.35,1.85,6.4)
		look=Vector3(.2,.0,p.z-17)
		fov=47
	elif stage==1:
		eye=p+Vector3(.48,1.9,7.3)
		look=Vector3(.1,.0,p.z-18)
	elif stage>=2 and stage<=4:
		var direction:float=-1.0 if stage==2 else 1.0
		eye=p+Vector3(direction*.72,1.95,7.2)
		look=Vector3(p.x*.25,p.y*.20,p.z-18)
	elif stage==5:
		eye=p+Vector3(-.9,1.95,7.1)
		look=Vector3(.4,.25,p.z-17)
	elif stage==6:
		eye=p+Vector3(-1.5,2.0,6.7)
		look=Vector3(.35,.25,p.z-17)
	elif stage==7:
		eye=p+Vector3(-.6,2.2,7.5)
		look=Vector3(.0,.1,p.z-25)
		# Establish the house from port as the ship truly exits. Camera, not
		# the aircraft or window, moves sideward to reveal the visitor.
		var approach:=_ease((-p.z-238.0)/14.5)
		eye=eye.lerp(Vector3(-5.8,2.9,-241.9),approach)
		look=look.lerp(Vector3(.85,-.8,-256.6),approach)
		fov=lerpf(47.0,47.0,approach)
	elif stage==8:
		var hello:=_ease(elapsed/1.05)
		var above_eye:=Vector3(-5.8,2.9,-241.9).lerp(Vector3(-6.2,3.4,-245.5),hello)
		var above_look:=Vector3(.85,-.8,-256.6).lerp(Vector3(.85,-1.05,-258.7),hello)
		# The port view keeps the window face and little bear separated.
		# Only after the craft has actually approached the landing pad do
		# we arc gently toward the final warm house / ship / planet tableau.
		var landed_view:=_ease((-p.z-257.4)/3.95)
		eye=above_eye.lerp(Vector3(1.25,3.15,-246.4),landed_view)
		look=above_look.lerp(Vector3(.6,-1.0,-261.3),landed_view)
		fov=lerpf(46.0,43.0,landed_view)
	if portrait:
		# Extra horizontal room on vertical screens without shrinking all
		# desktop compositions; target safety is checked below.
		fov+=17.0
		eye=look+(eye-look)*1.09
	eye.x+=drag_input*(.63 if portrait else .85)
	look.x+=drag_input*.30
	var desired:=Transform3D(Basis.looking_at(look-eye),eye)
	if stage==8 or (stage==7 and -p.z>247.0):
		# Preserve the actual ship, pad, window and companion in all media.
		# Increase camera depth only where the projected bounds require it.
		var aspect:=maxf(.25,size.x/maxf(1.0,size.y))
		var half_tan:=tan(deg_to_rad(fov)*.5)
		var inverse:=desired.affine_inverse()
		var needed_depth:=0.0
		var bounds:Array[Vector3]=[
			props.mother_anchor.global_position+Vector3(0,.46,0),
			props.mother_anchor.global_position+Vector3(-1.55,1.5,0),
			props.pad.global_position+Vector3(2.5,0,0),
			props.pad.global_position+Vector3(-2.5,0,2.35),
			cast.robot.global_position+Vector3(0,.66,0),
			cast.robot.global_position+Vector3(.52,0,0)
		]
		for x in [-2.12,2.12]:
			for z in [-2.08,2.08]:
				for y in [-.56,1.15]:
					bounds.append(cast.ship.global_transform*Vector3(x,y,z))
		for bound in bounds:
			var sample:=inverse*bound
			var depth:=maxf(.1,-sample.z)
			var target_depth:=maxf(absf(sample.x)/(half_tan*aspect*.86),absf(sample.y)/(half_tan*.77))
			needed_depth=maxf(needed_depth,target_depth-depth)
		if needed_depth>0:
			eye+=desired.basis.z*(needed_depth+.10)
			desired=Transform3D(desired.basis,eye)
	if _ready_for_input():
		var local:Vector3=desired.affine_inverse()*_target()
		var depth:=maxf(.12,-local.z)
		var half_y:=depth*tan(deg_to_rad(fov)*.5)
		var half_x:=half_y*maxf(.25,size.x/maxf(1.0,size.y))
		var ox:=local.x-clampf(local.x,-half_x*.68,half_x*.68)
		var oy:=local.y-clampf(local.y,-half_y*.61,half_y*.70)
		if absf(ox)+absf(oy)>.01:
			var gain:=clampf(eye.distance_to(look)/depth,.05,1.45)
			look+=(desired.basis.x*ox+desired.basis.y*oy)*gain
			desired=Transform3D(Basis.looking_at(look-eye),eye)
	var alpha:=1.0 if snap or not camera_initialized else 1-exp(-dt*(3.75 if not reduced_motion else 3.1))
	camera_initialized=true
	camera.global_transform=camera.global_transform.interpolate_with(desired,alpha)
	camera.fov=lerpf(camera.fov,fov,alpha)

func _advance(dt:float)->void:
	clock+=dt
	elapsed+=dt
	drag_input=lerpf(drag_input,0.0 if reduced_motion else drag_goal,1-exp(-dt*4.0))
	motion.set_drag(0.0 if reduced_motion else drag_input)
	motion.advance(dt,reduced_motion)
	if cover:
		cover_clock+=dt
		if motion.arrived():
			motion.reset(Vector3(0,-.35,0))
			motion.travel_to(Vector3(0,-.35,-32),4.6,true)
			camera_initialized=false
		_sync_actors(dt)
		_update_camera(dt)
		if automatic and cover_clock>=3.2:
			_start_story(false)
		return
	_transition(dt)
	_sync_actors(dt)
	_update_camera(dt)
	if automatic and _ready_for_input():
		auto_wait+=dt
		if auto_wait>1.2:_accept("auto")
	_update_hud()

func _process(dt:float)->void:
	_advance(minf(dt,.05))

func _primary()->void:
	if cover:
		_start_story(true)
	elif finished:
		_restart(0)
	else:
		_accept("button")

func _over_ui(p:Vector2)->bool:
	if drawer.visible and drawer.get_global_rect().has_point(p):return true
	for c in [primary,options,replay]:
		if c.is_visible_in_tree() and c.get_global_rect().has_point(p):return true
	return false

func _tap(p:Vector2,source:String)->bool:
	if cover:
		_start_story(true)
		return true
	if not _ready_for_input() or camera.is_position_behind(_target()):
		rejected_count+=1
		return false
	var target_px:=camera.unproject_position(_target())
	var radius:=clampf(get_viewport().get_visible_rect().size.y*.077,40.0,69.0)
	if p.distance_to(target_px)>radius:
		rejected_count+=1
		target_feedback_until=clock+2.2
		return false
	return _accept(source)

func _pointer_begin(id:int,p:Vector2)->bool:
	if pointer_id!=-99 or _over_ui(p) or drawer.visible:return false
	pointer_id=id
	pointer_base=p
	pointer_last=p
	pointer_moved=0
	return true

func _pointer_move(id:int,p:Vector2)->bool:
	if id!=pointer_id:return false
	pointer_moved=maxf(pointer_moved,p.distance_to(pointer_base))
	if not reduced_motion:
		drag_goal=clampf(drag_goal+(p.x-pointer_last.x)/maxf(1.0,get_viewport().get_visible_rect().size.x)*2.4,-1.0,1.0)
	pointer_last=p
	return true

func _pointer_end(id:int,p:Vector2,cancel:bool,source:String)->bool:
	if id!=pointer_id:return false
	_pointer_move(id,p)
	pointer_id=-99
	if pointer_moved<12 and not cancel and not _over_ui(p):_tap(p,source)
	return true

func _notification(what:int)->void:
	if what==NOTIFICATION_APPLICATION_FOCUS_OUT:
		pointer_id=-99
		drag_goal=0

func _input(event:InputEvent)->void:
	if not is_instance_valid(camera):return
	if event is InputEventKey and event.pressed and not event.echo and event.keycode==KEY_TAB and get_viewport().gui_get_focus_owner()==null:
		options.grab_focus()
		get_viewport().set_input_as_handled()
		return
	if event.device==-1:return
	var used:=false
	if event is InputEventScreenTouch:
		used=_pointer_begin(event.index,event.position) if event.pressed else _pointer_end(event.index,event.position,event.canceled,"touch")
	elif event is InputEventScreenDrag:
		used=_pointer_move(event.index,event.position)
	elif event is InputEventMouseButton and event.button_index==MOUSE_BUTTON_LEFT:
		used=_pointer_begin(-2,event.position) if event.pressed else _pointer_end(-2,event.position,false,"mouse")
	elif event is InputEventMouseMotion:
		used=_pointer_move(-2,event.position)
	if used:get_viewport().set_input_as_handled()

func _unhandled_key_input(event:InputEvent)->void:
	if not event is InputEventKey or not event.pressed:return
	if drawer.visible:
		if event.keycode==KEY_ESCAPE and not event.echo:_show_options(false)
		return
	match event.keycode:
		KEY_LEFT:drag_goal=maxf(-1.0,drag_goal-.14)
		KEY_RIGHT:drag_goal=minf(1.0,drag_goal+.14)
		KEY_SPACE,KEY_ENTER,KEY_KP_ENTER:
			if event.echo:return
			if cover:_start_story(true)
			elif finished:_restart(0)
			else:_accept("keyboard")
		KEY_R:
			if event.echo:return
			_restart(0)
		KEY_M:
			if event.echo:return
			mute_switch.button_pressed=not mute_switch.button_pressed
		_:return
	get_viewport().set_input_as_handled()

func _noise_stream(kind:int)->AudioStreamWAV:
	# Original filtered air and contact foley. No melody or copyrighted score.
	var rng:=RandomNumberGenerator.new()
	rng.seed=9981+kind*123
	var rate:=22050
	var duration:=2.2 if kind==0 else 0.19
	var n:=int(duration*rate)
	var bytes:=PackedByteArray()
	bytes.resize(n*2)
	var low:=0.0
	var mid:=0.0
	for i in range(n):
		var t:=float(i)/rate
		var v:=rng.randf_range(-1,1)
		low=lerpf(low,v,0.038)
		mid=lerpf(mid,v,0.24)
		var out:=0.0
		if kind==0:
			out=(low*.54+mid*.115)*pow(sin(PI*float(i)/float(n-1)),.55)*.69
		else:
			out=(mid*.6+low*.42)*exp(-t*15.0)*minf(t*105,1.0)*.7
		bytes.encode_s16(i*2,int(clampf(out,-1,1)*32760))
	var audio:=AudioStreamWAV.new()
	audio.format=AudioStreamWAV.FORMAT_16_BITS
	audio.mix_rate=rate
	audio.data=bytes
	if kind==0:
		audio.loop_mode=AudioStreamWAV.LOOP_FORWARD
		audio.loop_end=n
	return audio

func _begin_audio()->void:
	if audio_started:return
	audio_started=true
	if not mute_switch.button_pressed:hum.play()

func _set_mute(value:bool)->void:
	if value:
		hum.stop()
		voice.stop()
	elif audio_started:
		hum.play()

func _style(bg:Color,border:Color,r:int=8)->StyleBoxFlat:
	var box:=StyleBoxFlat.new()
	box.bg_color=bg
	box.border_color=border
	box.set_border_width_all(1)
	box.set_corner_radius_all(r)
	box.content_margin_left=14
	box.content_margin_right=14
	box.content_margin_top=7
	box.content_margin_bottom=7
	return box

func _label(content:String,px:int,color:Color=Color("#eef6e7"))->Label:
	var l:=Label.new()
	l.text=content
	l.add_theme_font_size_override("font_size",px)
	l.add_theme_color_override("font_color",color)
	l.add_theme_color_override("font_shadow_color",Color(.01,.025,.045,.87))
	l.add_theme_constant_override("shadow_offset_x",1)
	l.add_theme_constant_override("shadow_offset_y",2)
	l.mouse_filter=Control.MOUSE_FILTER_IGNORE
	return l

func _button(content:String,bright:bool=false)->Button:
	var b:=Button.new()
	b.text=content
	b.focus_mode=Control.FOCUS_ALL
	b.custom_minimum_size=Vector2(92,44)
	var tint:=Color("#efd4a2") if bright else Color(.025,.074,.095,.83)
	var edge:=Color("#fff0c7") if bright else Color(.54,.75,.74,.42)
	b.add_theme_stylebox_override("normal",_style(tint,edge))
	b.add_theme_stylebox_override("hover",_style(Color("#ffe5b4") if bright else Color("#29434a"),Color("#ffe0a4")))
	b.add_theme_stylebox_override("pressed",_style(Color("#c5a16b") if bright else Color("#42646a"),Color("#ffe0a4")))
	var focus_style:=_style(Color.TRANSPARENT,Color("#fff0c1"))
	focus_style.set_border_width_all(3)
	b.add_theme_stylebox_override("focus",focus_style)
	if bright:
		for k in ["font_color","font_hover_color","font_pressed_color","font_focus_color"]:
			b.add_theme_color_override(k,Color("#213e40"))
	return b

func _build_hud()->void:
	var layer:=CanvasLayer.new()
	add_child(layer)
	overlay=Control.new()
	layer.add_child(overlay)
	overlay.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	overlay.mouse_filter=Control.MOUSE_FILTER_IGNORE
	var default_theme:=Theme.new()
	var font:=SystemFont.new()
	font.font_names=PackedStringArray(["Microsoft YaHei UI","Microsoft YaHei","SimHei","Arial"])
	var serif:=SystemFont.new()
	serif.font_names=PackedStringArray(["KaiTi","STKaiti","SimSun","Microsoft YaHei UI"])
	default_theme.default_font=font
	default_theme.default_font_size=15
	overlay.theme=default_theme
	title=_label("星星隧道",30)
	title.add_theme_font_override("font",serif)
	overlay.add_child(title)
	title_sub=_label("回 家 的 那 一 边",13,Color("#c9cda4"))
	overlay.add_child(title_sub)
	status=_label("",13,Color("#e2c88e"))
	overlay.add_child(status)
	meter=ProgressBar.new()
	meter.min_value=0
	meter.max_value=8.0
	meter.show_percentage=false
	for n in ["background","fill"]:
		var bar:=_style(Color(.78,.91,.84,.26) if n=="background" else Color("#edd29a"),Color.TRANSPARENT,1)
		bar.content_margin_top=0
		bar.content_margin_bottom=0
		meter.add_theme_stylebox_override(n,bar)
	meter.mouse_filter=Control.MOUSE_FILTER_IGNORE
	overlay.add_child(meter)
	story_box=VBoxContainer.new()
	story_box.mouse_filter=Control.MOUSE_FILTER_IGNORE
	story_box.add_theme_constant_override("separation",7)
	overlay.add_child(story_box)
	heading=_label("",29,Color("#fff1c6"))
	heading.add_theme_font_override("font",serif)
	heading.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	story_box.add_child(heading)
	caption=_label("",16,Color("#e2ece9"))
	caption.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	story_box.add_child(caption)
	action_box=VBoxContainer.new()
	action_box.mouse_filter=Control.MOUSE_FILTER_IGNORE
	action_box.add_theme_constant_override("separation",6)
	overlay.add_child(action_box)
	help=_label("轻点光圈 · 空格",13,Color("#d9e7df"))
	help.horizontal_alignment=HORIZONTAL_ALIGNMENT_RIGHT
	action_box.add_child(help)
	primary=_button("开始旅程",true)
	action_box.add_child(primary)
	primary.pressed.connect(_primary)
	replay=_button("再读一遍",true)
	action_box.add_child(replay)
	replay.pressed.connect(func():_restart(0))
	options=_button("选项",false)
	overlay.add_child(options)
	options.pressed.connect(func():_show_options(not drawer.visible))
	drawer=PanelContainer.new()
	drawer.add_theme_stylebox_override("panel",_style(Color(.01,.06,.08,.94),Color("#587c7b")))
	drawer.visible=false
	overlay.add_child(drawer)
	var stack:=VBoxContainer.new()
	stack.add_theme_constant_override("separation",8)
	drawer.add_child(stack)
	stack.add_child(_label("星 际 旅 行 札 记",15,Color("#ead7a5")))
	chapter_menu=OptionButton.new()
	for s in ["01 出发","02 圆门","03 暗环","04 回家"]:
		chapter_menu.add_item(s)
	stack.add_child(chapter_menu)
	chapter_menu.custom_minimum_size=Vector2(144,40)
	chapter_menu.item_selected.connect(func(i:int):_restart(CHAPTERS[i]);_show_options(false))
	motion_switch=CheckButton.new()
	motion_switch.text="轻动效"
	motion_switch.custom_minimum_size=Vector2(144,38)
	stack.add_child(motion_switch)
	motion_switch.toggled.connect(func(v:bool):reduced_motion=v;drag_goal=0)
	mute_switch=CheckButton.new()
	mute_switch.text="静音"
	mute_switch.custom_minimum_size=Vector2(144,38)
	stack.add_child(mute_switch)
	mute_switch.toggled.connect(_set_mute)
	var restart_menu:=_button("从头再来")
	stack.add_child(restart_menu)
	restart_menu.pressed.connect(func():_restart(0);_show_options(false))
	marker=Marker.new()
	marker.mouse_filter=Control.MOUSE_FILTER_IGNORE
	overlay.add_child(marker)
	hum=AudioStreamPlayer.new()
	voice=AudioStreamPlayer.new()
	add_child(hum)
	add_child(voice)
	hum.stream=_noise_stream(0)
	voice.stream=_noise_stream(1)
	hum.volume_db=-26
	voice.volume_db=-18
	overlay.resized.connect(_layout_hud)
	_layout_hud()

func _show_options(value:bool)->void:
	drawer.visible=value
	options.text="收起" if value else "选项"
	pointer_id=-99
	drag_goal=0
	if value:chapter_menu.grab_focus()
	else:options.grab_focus()
	_update_hud()

func _layout_hud()->void:
	if not is_instance_valid(overlay):return
	var sz:=overlay.size
	if sz.x<1:sz=get_viewport().get_visible_rect().size
	var narrow:=sz.x<sz.y
	var pad:=18.0 if narrow else 34.0
	title.position=Vector2(pad,sz.y-238 if narrow else sz.y-174) if cover else Vector2(pad,23)
	title.add_theme_font_size_override("font_size",(45 if narrow else 66) if cover else (22 if narrow else 29))
	title_sub.position=Vector2(pad,sz.y-178 if narrow else sz.y-91) if cover else Vector2(pad,58)
	title_sub.add_theme_font_size_override("font_size",(18 if narrow else 21) if cover else 12)
	status.position=Vector2(pad,78)
	meter.position=Vector2(pad,102)
	meter.size=Vector2(150 if narrow else 177,3)
	story_box.position=Vector2(pad,sz.y-179 if narrow else 126)
	story_box.size=Vector2(sz.x-pad*2 if narrow else clampf(sz.x*.23,232,330),90)
	heading.add_theme_font_size_override("font_size",24 if narrow else 29)
	caption.add_theme_font_size_override("font_size",15 if narrow else 16)
	options.position=Vector2(sz.x-pad-92,20)
	drawer.position=Vector2(sz.x-pad-177,72)
	action_box.position=Vector2(sz.x-pad-154,sz.y-84)
	action_box.size=Vector2(154,63)

func _update_hud()->void:
	if not is_instance_valid(overlay):return
	var ready:=_ready_for_input()
	story_box.visible=not cover
	status.visible=not cover
	meter.visible=not cover
	primary.visible=(cover or ready) and not drawer.visible
	replay.visible=finished and not cover and not drawer.visible
	help.visible=(cover or ready or finished) and not drawer.visible
	primary.text="开始旅程" if cover else ACTIONS[mini(stage,7)]
	help.text="点任意画面 · 空格" if cover else ("也可按 R 重来" if finished else ("请轻点金色光圈" if clock<target_feedback_until else "轻点光圈 · 空格"))
	if not cover:
		status.text="%02d / 08   ·   星糖 %d/3"%[stage,star_count]
		if stage>=6:
			status.text+="   ·   灯环 %d/8"%restored_count
		meter.value=clampf(float(stage),0.0,8.0)
		var chapter:=0 if stage==0 else 1 if stage<6 else 2 if stage<7 else 3
		chapter_menu.select(chapter)
		heading.text=NAMES[stage]
		if finished:
			caption.text=LINES[8]
		elif ready:
			caption.text=LINES[stage]
		elif transition:
			caption.text="妈妈探出头来：欢迎回家！" if stage==8 and mom>.7 and landed<.5 else SHOTS[maxi(0,stage-1)]
		else:
			caption.text=LINES[stage]
	var target_visible:=ready and not drawer.visible and not camera.is_position_behind(_target())
	if target_visible:
		var pix:=camera.unproject_position(_target())
		target_visible=get_viewport().get_visible_rect().grow(-26).has_point(pix)
		if target_visible:
			marker.position=pix
	marker.active=target_visible
	marker.pulse=0 if reduced_motion else sin(clock*2.2)
	marker.emphasis=clock<target_feedback_until
	marker.queue_redraw()
	if audio_started and hum.playing:
		hum.volume_db=lerpf(hum.volume_db,lerpf(-34,-22,clampf(float(motion.speed)/9.5,0,1)),.12)

func _check(ok:bool,label:String)->void:
	if not ok:test_failures.append(label)
	print(("PASS " if ok else "FAIL ")+label)

func _run_to(condition:Callable,max_seconds:float=45)->bool:
	for i in range(int(60*max_seconds)):
		if condition.call():return true
		_advance(1.0/60.0)
	return condition.call()

func _settle(seconds:float=.95)->void:
	for i in range(int(60*seconds)):_advance(1.0/60.0)

func _visible_goal()->bool:
	if stage>=8:return false
	if camera.is_position_behind(_target()):return false
	var px:=camera.unproject_position(_target())
	return get_viewport().get_visible_rect().grow(-23).has_point(px) and not _over_ui(px)

func _verify()->void:
	automatic=false
	_restart(0)
	_settle()
	_check(stage==0 and accepted_count==0 and _goal_id()=="launch","fresh story state")
	var px:=camera.unproject_position(_target())
	_check(not _tap(px+Vector2(150,140),"test") and stage==0,"wrong tap rejected")
	_pointer_begin(7,px)
	_pointer_move(7,px+Vector2(0,70))
	_pointer_move(7,px)
	_pointer_end(7,px,false,"touch")
	_check(stage==0,"return drag never triggers target")
	_pointer_begin(7,px)
	_pointer_end(7,px,true,"touch")
	_check(stage==0,"cancelled pointer not accepted")
	for i in range(8):
		_check(stage==i and _ready_for_input() and _goal_id()==IDS[i],"goal "+IDS[i])
		drag_goal=-1.0 if i%2==0 else 1.0
		_settle(1.25)
		_check(_visible_goal(),"on-screen interactive target "+IDS[i])
		_check(_tap(camera.unproject_position(_target()),"verify"),"projected target accepted "+IDS[i])
		_check(not _accept("verify"),"transition rejects repeat press")
		_check(_run_to(func():return _ready_for_input() or finished,45.0),"real travel and action settle "+IDS[i])
	_check(accepted_count==8 and synthetic_count==8 and human_count==0,"exactly eight steps; synthetic not human")
	_check(star_count==3 and collected==PackedByteArray([1,1,1]) and pickup_distances.size()==3,"collected all three within physical radius")
	var near:=true
	for d in pickup_distances:near=near and d<=1.65
	_check(near,"all pickups actual proximity")
	_check(friend,"robot follows")
	_check(restored_count==8 and lit_order==PackedInt32Array([20,21,22,23,24,25,26,27]),"eight bad rings restored sequentially")
	var crossed:=crossing_distances.size()==8
	for i in range(crossing_distances.size()):
		crossed=crossed and absf(crossing_distances[i]-float(20+i)*7.0)<.22
	_check(crossed,"lamp rings triggered at actual crossing")
	_check(landed>.99 and motion.position_world.distance_to(props.pad.global_position+Vector3.UP*.57)<.05 and finished,"actual landing and ending")
	for at in CHAPTERS:
		_restart(at)
		_check(stage==at and _ready_for_input(),"chapter start "+str(at))
		for i in range(at,8):
			_accept("verify")
			_check(_run_to(func():return _ready_for_input() or finished,45.0),"chapter "+str(at)+" advances "+str(i))
		_check(finished and accepted_count==8-at,"chapter complete "+str(at))
	_restart(0)
	_check(star_count==0 and restored_count==0 and not friend and not finished and gate_open==0 and stage==0 and accepted_count==0,"replay reset")
	print("VERIFICATION ","PASS" if test_failures.is_empty() else "FAIL"," failures=",test_failures)
	get_tree().quit(0 if test_failures.is_empty() else 1)

func _save_capture(name:String)->void:
	for i in range(3):
		await get_tree().process_frame
		await RenderingServer.frame_post_draw
	var img:=get_viewport().get_texture().get_image()
	var result:=img.save_png("res://qa/"+name+".png")
	print("CAPTURE ",name," result=",result," stage=",stage," ready=",_ready_for_input()," distance=",-motion.position_world.z," elapsed=",elapsed," rings=",restored_count)

func _capture()->void:
	automatic=false
	_restart(0)
	_begin_cover()
	_settle(2.25)
	await _save_capture("00-cover")
	_start_story(false)
	_settle(.55)
	var names:=["01-launch","02-gate","03-star1","04-star2","05-star3","06-robot","07-dark","08-home"]
	for i in range(8):
		if not _ready_for_input() or stage!=i:
			print("CAPTURE_FAIL stage=",stage," expected=",i);get_tree().quit(1);return
		_settle(.55)
		await _save_capture(names[i])
		_accept("capture")
		if i==1:
			_run_to(func():return gate_open>=.997,5.0)
			await _save_capture("02a-gate-open")
		elif i==5:
			_run_to(func():return friend and phase>=.40,14.0)
			await _save_capture("06a-buddy")
		elif i==6:
			_run_to(func():return restored_count>=8,32.0)
			_settle(.45)
			await _save_capture("07a-relit")
		elif i==7:
			_run_to(func():return mom>=.96,5.0)
			await _save_capture("08a-mom")
		if not _run_to(func():return _ready_for_input() or finished,48.0):
			print("CAPTURE_FAIL transition ",i);get_tree().quit(1);return
	await _save_capture("09-ending")
	print("CAPTURE COMPLETE accepted=",accepted_count," sweet=",star_count," rings=",restored_count," landed=",landed," human=",human_count," synthetic=",synthetic_count)
	get_tree().quit(0 if finished and star_count==3 and restored_count==8 and accepted_count==8 else 1)
