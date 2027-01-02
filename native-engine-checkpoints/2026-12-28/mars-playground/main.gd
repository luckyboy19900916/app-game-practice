extends Node3D
## Native, independently built miniature story. 12 player choices; real moving contact points.
const Env=preload("res://environment.gd")
const Cast=preload("res://cast.gd")
const Props=preload("res://props.gd")
const Motion=preload("res://motion.gd")
const CHAPTERS=[0,4,8,11]
const IDS=["mint","swing-1","swing-2","swing-3","sand","bean-1","bean-2","bean-3","grape","bear","horse","heart"]
const NAMES=["好像还有谁","轻轻推一下","再推一下","邀请圆圆","沙丘的小秘密","第一次跳跃","更高一点","滑梯的顶端","害羞的小葡萄","一个小礼物","我们去骑马","把爱心灯点亮","不再是一个人"]
const LINES=["秋千背后，有一双大眼睛。点点它吧。","圆圆有点害羞。推推空秋千，请它来玩。","再轻轻推一下，圆圆在看呢。","最后一下，帮它鼓起勇气。","沙子底下，好像有什么在动。","是豆豆！在火星上，跳得特别高。","再跳一次，试试更高的跳跃。","再加一点勇气，豆豆要跳上滑梯啦。","小车后面，露出一对长耳朵。","葡萄有点怕黑。把长椅上的小熊送给它。","抱着小熊就不怕啦。邀请葡萄骑小木马。","朋友们都有了喜欢的玩具。点亮心灯吧。","现在，谁都不是一个人了。晚安，火星。"]
const ACTIONS=["叫圆圆出来","推秋千 · 1/3","推秋千 · 2/3","推秋千 · 3/3","找沙中的朋友","跳一下 · 1/3","跳高 · 2/3","跳上滑梯 · 3/3","邀请葡萄","送给它小熊","骑上小木马","点亮爱心灯"]
const SHOTS=["原来是圆圆！慢慢来，不用害怕。","木座轻轻摇起来。圆圆探出身子。","圆圆跳得更近，想和我们一起玩。","等秋千慢慢停住，圆圆才安全地坐上去。","一阵暖沙飞起，豆豆蹦出来了。","好高的一跳！","这次跳得更高啦。","从滑梯顶端一路滑下来，哧溜！","是葡萄。它还有一点害怕。","小熊飞过来，葡萄把它抱在怀里。","木马轻轻摇起来，葡萄笑了。","秋千、滑梯、木马，一起热闹起来。"]
const HIDE=Vector2(-1.52,-.52)
const BURROW=Vector2(-2.72,.30)
const GRAPE_PEEK=Vector2(-2.63,.16)
const BEAN_HOME=Vector2(1.42,.22)
const GRAPE_SITE=Vector2(-1.62,1.75)
const FOOT=Vector2(2.66,1.02)
const FACE=.78539816339
var env
var cast
var props
var motion
var camera:Camera3D
var stage:=0
var chapter_start:=0
var elapsed:=0.0
var phase_elapsed:=0.0
var clock:=0.0
var transition:=false
var substep:=0
var ready_age:=0.0
var finished:=false
var cover:=true
var cover_clock:=0.0
var automatic:=false
var reduced_motion:=false
var accepted_count:=0
var human_count:=0
var synthetic_count:=0
var rejected_count:=0
var mint_sitting:=false
var bean_sliding:=false
var bean_unlocked:=false
var grape_riding:=false
var gifted:=false
var waving:=false
var glow:=0.0
var heap_amount:=0.0
var sad:=1.0
var glad:=0.0
var mint_pos:=Vector3.ZERO
var bean_pos:=Vector3.ZERO
var grape_pos:=Vector3.ZERO
var bean_pitch:=0.0
var bean_yaw:=FACE
var grape_yaw:=FACE
var mint_yaw:=FACE
var from_pos:=Vector3.ZERO
var from_scale:=Vector3.ONE
var bean_peak:=0.0
var slide_cycles:=0
var bean_loop_elapsed:=0.0
var jump_heights:=PackedFloat32Array()
var mount_clearance:=999.0
var slide_max_error:=0.0
var slide_record_count:=0
var gift_contact_error:=999.0
var last_slide_pos:=Vector3.ZERO
var pointer_id:=-99
var pointer_base:=Vector2.ZERO
var pointer_last:=Vector2.ZERO
var pointer_moved:=0.0
var drag_input:=0.0
var drag_goal:=0.0
var target_feedback_until:=-1.0
var camera_initialized:=false
var input_source:=""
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
var cues:Array[Dictionary]=[]

class Marker extends Control:
	var active:=false
	var pulse:=0.0
	var emphasis:=false
	var radius:=19.0
	func _draw()->void:
		if not active:return
		var r:=radius+1.5*pulse+3.0*float(emphasis)
		draw_arc(Vector2.ZERO,r,-PI*.86,-PI*.14,45,Color(0.09,.035,.025,.88),5,true)
		draw_arc(Vector2.ZERO,r,PI*.14,PI*.86,45,Color(0.09,.035,.025,.88),5,true)
		draw_arc(Vector2.ZERO,r,-PI*.86,-PI*.14,45,Color("#fff09d"),2.2,true)
		draw_arc(Vector2.ZERO,r,PI*.14,PI*.86,45,Color("#fff09d"),2.2,true)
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
	camera.near=.045
	camera.far=1900.0
	camera.fov=34.0
	add_child(camera)
	camera.make_current()
	_build_hud()
	_make_cues()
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

func _floor(p:Vector2)->Vector3:
	return Vector3(p.x,env.height_at(p.x,p.y),p.y)

func _ease(value:float)->float:
	var p:=clampf(value,0.0,1.0)
	return p*p*(3.0-2.0*p)

func _next_phase(index:int)->void:
	substep=index
	phase_elapsed=0.0

func _begin_cover()->void:
	cover=true
	cover_clock=0.0
	camera_initialized=false
	_layout_hud()
	_update_hud()
	_update_camera(0,true)

func _restart(at:int=0,show_cover:bool=false)->void:
	cover=show_cover
	finished=false
	chapter_start=clampi(at,0,11)
	stage=chapter_start
	clock=0.0
	elapsed=0.0
	phase_elapsed=0.0
	ready_age=0.0
	substep=0
	transition=false
	accepted_count=0
	human_count=0
	synthetic_count=0
	rejected_count=0
	pointer_id=-99
	drag_input=0.0
	drag_goal=0.0
	target_feedback_until=-1.0
	mint_sitting=chapter_start>=4
	bean_unlocked=chapter_start>=8
	bean_sliding=false
	_reset_evidence()
	grape_riding=chapter_start>=11
	gifted=chapter_start>=11
	waving=false
	glow=0.0
	heap_amount=1.0 if stage==4 else 0.0
	sad=0.0 if mint_sitting else 1.0
	glad=1.0 if mint_sitting else 0.0
	mint_pos=_floor(HIDE)-Vector3.UP*.28
	bean_pos=_floor(FOOT if bean_unlocked else BEAN_HOME)
	grape_pos=_floor(GRAPE_SITE if grape_riding else BURROW)-Vector3.UP*(0.0 if grape_riding else .12)
	bean_pitch=0.0
	bean_yaw=FACE
	grape_yaw=FACE
	mint_yaw=FACE
	props.reset()
	_reset_cues()
	motion.reset()
	motion.set_swings(mint_sitting,false,false)
	motion.request_rocking(grape_riding)
	_sync_actors(0)
	if gifted:_attach_gift()
	camera_initialized=false
	_update_camera(0,true)
	_layout_hud()
	_update_hud()
	print("MARS_RESTART at=",chapter_start," prior=",chapter_start)

func _reset_evidence()->void:
	jump_heights=PackedFloat32Array()
	slide_cycles=0
	bean_loop_elapsed=0.0
	mount_clearance=999.0
	slide_record_count=0
	slide_max_error=0.0
	gift_contact_error=999.0

func _start_story(human:bool=true)->void:
	if human:_begin_audio()
	_restart(0)

func _goal_id()->String:
	return IDS[stage] if stage<12 else "done"

func _target()->Vector3:
	if stage==0:return cast.mint_target.global_position
	if stage>=1 and stage<=3:return props.seat_targets[0].global_position
	if stage==4:return props.heap_target.global_position
	if stage>=5 and stage<=7:return cast.bean_target.global_position
	if stage==8:return cast.grape_target.global_position
	if stage==9:return props.teddy_target.global_position
	if stage==10:return props.horse_target.global_position
	if stage==11:return props.lamp_target.global_position
	return props.lamp_target.global_position

func _ready_for_input()->bool:
	return not transition and not cover and not finished and stage<12 and ready_age>(2.15 if stage==0 else (.66 if stage==8 else .24))

func _accept(source:String)->bool:
	if not _ready_for_input():
		rejected_count+=1
		return false
	if stage>=1 and stage<=3 and not motion.push_swing():
		rejected_count+=1
		return false
	var acted:=stage
	accepted_count+=1
	if source in ["auto","capture","verify","benchmark","test"]:
		synthetic_count+=1
	else:
		human_count+=1
		_begin_audio()
	if not mute_switch.button_pressed and audio_started:voice.play()
	input_source=source
	stage+=1
	elapsed=0.0
	phase_elapsed=0.0
	substep=0
	transition=true
	ready_age=0.0
	if acted==0 or (acted>=1 and acted<=3):
		from_pos=mint_pos
	elif acted==4:
		from_pos=_floor(BEAN_HOME)-Vector3.UP*.30
		bean_pos=from_pos
	elif acted>=5 and acted<=7:
		from_pos=bean_pos
		bean_peak=0.0
	elif acted==8 or acted==10:
		from_pos=grape_pos
	elif acted==9:
		from_pos=props.teddy.global_position
		from_scale=props.teddy.global_basis.get_scale()
		props.teddy.reparent(self,true)
	print("MARS_INPUT target=",IDS[acted]," source=",source," stage=",stage)
	return true

func _finish_transition()->void:
	transition=false
	phase_elapsed=0.0
	elapsed=0.0
	ready_age=0.0
	substep=0
	if stage==4:heap_amount=1.0
	if stage==8:
		grape_pos=_floor(BURROW)-Vector3.UP*.12
	if stage==12:finished=true
	print("MARS_READY stage=",stage," done=",finished)

func _ground_jump(a:Vector3,b:Vector3,t:float,h:float)->Vector3:
	return motion.jump_position(a,b,clampf(t,0.0,1.0),h)

func _set_mount(body:Node3D,anchor:Node3D)->void:
	body.global_transform=anchor.global_transform.orthonormalized()

func _attach_gift()->void:
	props.teddy.reparent(cast.gift_mount,false)
	props.teddy.transform=Transform3D(Basis.IDENTITY.scaled(Vector3.ONE*.62),Vector3.ZERO)
	gifted=true
	gift_contact_error=props.teddy.global_position.distance_to(cast.gift_mount.global_position)

func _slide_bean(t:float)->void:
	bean_sliding=true
	var u:float=clampf(t,0.0,1.0)
	bean_pos=motion.slide_position(props.slide_curve,u)
	var tangent:Vector3=motion.slide_tangent(props.slide_curve,u)
	bean_pitch=clampf(atan2(-tangent.y,tangent.z)*.54,-.45,.52)
	bean_yaw=0.0
	last_slide_pos=bean_pos
	slide_record_count+=1
	slide_max_error=maxf(slide_max_error,bean_pos.distance_to(props.slide_curve.get_closest_point(bean_pos)))

func _slide_exit(t:float)->void:
	bean_sliding=false
	bean_pos=_ground_jump(last_slide_pos,_floor(FOOT),t,.19)
	bean_pitch=lerpf(bean_pitch,0.0,clampf(t,0.0,1.0))
	bean_yaw=lerp_angle(bean_yaw,FACE,_ease(t))

func _transition(dt:float)->void:
	if not transition:return
	phase_elapsed+=dt
	var t:=phase_elapsed
	match stage:
		1:
			mint_pos=_ground_jump(from_pos,_floor(HIDE)-Vector3.UP*.13,t/.68,.46)
			if t>=.76:
				mint_pos=_floor(HIDE)-Vector3.UP*.13
			if t>=1.42:_finish_transition()
		2:
			mint_pos=from_pos.lerp(_floor(HIDE),_ease(t/.56))
			if t>=.85:_finish_transition()
		3:
			mint_pos=_ground_jump(from_pos,_floor(Vector2(-1.66,-.10)),t/.66,.23)
			if t>=.85:_finish_transition()
		4:
			match substep:
				0:
					mint_pos=_ground_jump(from_pos,_floor(Vector2(-1.66,-.10)),t/.74,.29)
					if t>=.78:_next_phase(1)
				1:
					if motion.amplitude(0)<=.06:
						mount_clearance=motion.amplitude(0)
						from_pos=mint_pos
						_next_phase(2)
				2:
					var approach:=_floor(Vector2(-1.42,-.02))
					mint_pos=_ground_jump(from_pos,approach,t/.5,.18)
					if t>=.54:
						from_pos=mint_pos
						_next_phase(3)
				3:
					var seat:Vector3=props.seat_mounts[0].global_position
					mint_pos=_ground_jump(from_pos,seat,t/.88,.46)
					mint_yaw=lerp_angle(mint_yaw,FACE,_ease(t/.88))
					if t>=.88:
						mint_sitting=true
						_burst(seat+Vector3.UP*.78)
						_next_phase(4)
				4:
					if t>=1.38:_finish_transition()
		5:
			heap_amount=1.0-_ease(t/.34)
			bean_pos=_ground_jump(from_pos,_floor(BEAN_HOME),t/.82,.72)
			bean_yaw=FACE
			if t>=1.38:_finish_transition()
		6,7:
			var d:=1.04 if stage==6 else 1.24
			var h:=.90 if stage==6 else 1.50
			bean_pos=_ground_jump(from_pos,_floor(BEAN_HOME),t/d,h)
			bean_peak=maxf(bean_peak,bean_pos.y-_floor(BEAN_HOME).y)
			if t>=d+.22:
				jump_heights.append(bean_peak)
				_finish_transition()
		8:
			match substep:
				0:
					var top:Vector3=props.slide_curve.get_point_position(0)
					bean_pos=_ground_jump(from_pos,top,t/1.35,1.30)
					var f:=clampf(t/1.35,0,1)
					bean_peak=maxf(bean_peak,bean_pos.y-lerpf(from_pos.y,top.y,f))
					bean_yaw=lerp_angle(FACE,0,_ease(t/1.35))
					if t>=1.35:
						jump_heights.append(bean_peak)
						bean_sliding=true
						_next_phase(1)
				1:
					_slide_bean(0)
					if t>=.55:_next_phase(2)
				2:
					_slide_bean(t/1.55)
					if t>=1.55:_next_phase(3)
				3:
					_slide_exit(t/.47)
					if t>=.47:
						bean_pos=_floor(FOOT)
						bean_pitch=0.0
						slide_cycles+=1
						_burst(bean_pos+Vector3.UP*.65)
						bean_unlocked=true
						bean_loop_elapsed=0
						_next_phase(4)
				4:
					if t>=1.15:_finish_transition()
		9:
			grape_pos=_ground_jump(from_pos,_floor(GRAPE_SITE),t/1.12,.86)
			grape_yaw=FACE
			if t>=1.72:_finish_transition()
		10:
			if not gifted:
				var goal:Vector3=cast.gift_mount.global_position
				var f:=clampf(t/1.3,0,1)
				props.teddy.global_position=motion.transfer_position(from_pos,goal,f,.95)
				props.teddy.global_basis=Basis(Vector3.UP,lerp_angle(-.35,cast.grape.global_rotation.y,_ease(f))).scaled(from_scale.lerp(Vector3.ONE*.62,_ease(f)))
				if t>=1.3:
					_attach_gift()
					_burst(cast.grape.global_position+Vector3.UP*.92)
			if t>=2.35:_finish_transition()
		11:
			var saddle:Vector3=props.horse_mount.global_position
			grape_pos=_ground_jump(from_pos,saddle,t/.98,.49)
			grape_yaw=lerp_angle(FACE,props.horse_mount.global_rotation.y,_ease(t/.98))
			if t>=.98 and not grape_riding:
				grape_riding=true
				_burst(saddle+Vector3.UP*.91)
			if t>=2.10:_finish_transition()
		12:
			if t-dt<.64 and t>=.64:
				_burst(props.lamp_target.global_position+Vector3.UP*.46,3)
			glow=_ease(t/1.35)
			waving=t>.65
			if t>=5.7:
				waving=false
				_finish_transition()

func _bean_loop(dt:float)->void:
	if not bean_unlocked or (transition and stage==8):return
	bean_loop_elapsed+=dt
	var t:=fmod(bean_loop_elapsed,6.30)
	var foot:=_floor(FOOT)
	var top:Vector3=props.slide_curve.get_point_position(0)
	if t<1.80:
		bean_sliding=false
		bean_pos=foot
		bean_yaw=FACE
		bean_pitch=0.0
	elif t<3.15:
		bean_sliding=false
		bean_pos=_ground_jump(foot,top,(t-1.80)/1.35,1.35)
		bean_yaw=lerp_angle(FACE,0,_ease((t-1.8)/1.35))
	elif t<3.70:
		_slide_bean(0)
	elif t<5.25:
		_slide_bean((t-3.70)/1.55)
	elif t<5.72:
		_slide_exit((t-5.25)/.47)
	else:
		bean_sliding=false
		bean_pos=foot
		bean_yaw=FACE
		bean_pitch=0.0
		if t-dt<5.72:slide_cycles+=1

func _sync_actors(dt:float)->void:
	motion.set_swings(mint_sitting,transition and stage==4 and substep>=1 and not mint_sitting,stage>=12)
	motion.request_rocking(grape_riding)
	props.animate(clock,motion.angles,motion.horse_angle,heap_amount,glow,reduced_motion)
	_set_mount(cast.girl,props.seat_mounts[1])
	if mint_sitting:
		_set_mount(cast.yuanyuan,props.seat_mounts[0])
	else:
		cast.yuanyuan.global_position=mint_pos
		cast.yuanyuan.global_rotation=Vector3(0,mint_yaw,0)
	cast.yuanyuan.visible=true
	cast.doudou.visible=stage>=5
	cast.doudou.global_position=bean_pos
	cast.doudou.global_rotation=Vector3(bean_pitch,bean_yaw,0)
	cast.grape.visible=stage>8 or (stage==8 and not transition)
	if grape_riding:
		_set_mount(cast.grape,props.horse_mount)
	else:
		cast.grape.global_position=grape_pos
		cast.grape.global_rotation=Vector3(0,grape_yaw,0)
	sad=lerpf(sad,0.0 if mint_sitting else 1.0,1-exp(-dt*3.5))
	glad=1.0 if mint_sitting else .16
	var gaze:Vector3=cast.yuanyuan.global_position+Vector3.UP*.42
	if cover or (stage==0 and ready_age<1.2):gaze=cast.girl.global_position+cast.girl.global_basis.z*2.0+Vector3.UP*.36
	if stage>=4 and stage<8:gaze=cast.doudou.global_position+Vector3.UP*.36
	if stage>=8 and stage<12:gaze=cast.grape.global_position+Vector3.UP*.4
	cast.set_gaze(gaze)
	cast.animate(clock,stage,motion.velocities,sad,glad,mint_sitting,bean_sliding,grape_riding,gifted,waving,reduced_motion)
	env.animate(clock,stage,glow,reduced_motion)

func _update_camera(dt:float,snap:bool=false)->void:
	var sz:=get_viewport().get_visible_rect().size
	var aspect:=maxf(.36,sz.x/maxf(1.0,sz.y))
	var frame:=clampi(stage-(1 if transition else 0),0,12)
	var look:=Vector3(-.09,.62,.04)
	var dist:=13.3
	var fov:=34.0
	var terminal_down:=0.0
	var az:=FACE
	var pitch:=.55
	if not cover:
		match frame:
			0:
				look=Vector3(-.64,1.08,-.06)
				dist=6.45
				pitch=.43
				az=.77
				if ready_age<1.85 and not transition:
					var alone:float=1.0-_ease(ready_age/1.85)
					look=look.lerp(Vector3(-.10,1.22,-.13),alone)
					dist=lerpf(6.45,6.22,alone)
					pitch=lerpf(.43,.40,alone)
			1,2,3:
				look=Vector3(-.55,1.08,-.04)
				dist=6.52
				az=.76
				pitch=.44
				if transition and stage==4 and mint_sitting:
					# The actual safe mounting has happened. Stay with the two faces.
					var together:=_ease(phase_elapsed/.55)
					dist=lerpf(6.52,6.03,together)
					look=look.lerp(Vector3(-.54,1.10,-.03),together)
					az=lerpf(.76,.68,together)
					pitch=lerpf(.44,.40,together)
			4:
				look=Vector3(1.68,.92,-.16)
				dist=7.18
				az=.778
				pitch=.48
				if transition and stage==5:
					# A new friend rises from the same sand mound, with ground contact visible.
					var reveal:=_ease(phase_elapsed/.75)
					dist=lerpf(7.18,5.82,reveal)
					look=look.lerp(Vector3(1.43,.74,.13),reveal)
					pitch=lerpf(.48,.43,reveal)
			5,6,7:
				look=Vector3(1.98,1.06,-.42)
				dist=7.38
				az=.778
				pitch=.48
				if transition and stage in [6,7]:
					var jump_frame:=_ease(phase_elapsed/.65)
					dist=lerpf(7.38,6.48,jump_frame)
					look=look.lerp(Vector3(1.66,1.14,-.16),jump_frame)
				if transition and stage==8:
					# Real curve and both entrances remain in view during take-off/descent.
					look=Vector3(2.20,1.12,-.56)
					dist=6.94
					az=.79
					pitch=.49
			8:
				look=Vector3(-1.75,.80,.85)
				dist=6.70
				az=.64
				pitch=.54
				if transition and stage==9:
					var welcome:=_ease(maxf(0,phase_elapsed-.38)/.75)
					look=look.lerp(Vector3(-1.58,.69,1.62),welcome)
					dist=lerpf(6.70,6.10,welcome)
					az=lerpf(.64,.45,welcome)
					pitch=lerpf(.54,.40,welcome)
			9:
				look=Vector3(.16,.75,1.60)
				dist=7.70
				az=.72
				pitch=.48
				if transition and stage==10:
					# Move with the travelling gift toward its actual recipient; then hold a hug.
					var arrival:=_ease(maxf(0,phase_elapsed-.45)/.95)
					look=look.lerp(Vector3(-1.57,.53,1.82),arrival)
					dist=lerpf(7.70,4.86,arrival)
					az=lerpf(.72,.35,arrival)
					pitch=lerpf(.48,.32,arrival)
			10:
				look=Vector3(-1.04,.82,1.90)
				dist=6.32
				az=.55
				pitch=.42
				if transition and stage==11:
					var ride:=_ease(maxf(0,phase_elapsed-.35)/.8)
					look=look.lerp(Vector3(-.82,.72,2.25),ride)
					dist=lerpf(6.32,5.25,ride)
					az=lerpf(.55,.60,ride)
					pitch=lerpf(.42,.36,ride)
					# Finish the close saddle performance first. Then drift outward
					# before the real heart prompt, so its first view has full context.
					var open_park:=_ease(maxf(0.0,phase_elapsed-1.50)/.57)
					look=look.lerp(Vector3(-.10,.50,.02),open_park)
					dist=lerpf(dist,11.85,open_park)
					fov=lerpf(fov,36.5,open_park)
					az=lerpf(az,.79,open_park)
					pitch=lerpf(pitch,.36,open_park)
					terminal_down=.58*open_park
			11,12:
				look=Vector3(-.10,.50,.02)
				dist=11.85
				az=.79
				pitch=.36
				fov=36.5
				terminal_down=.58
				if transition and stage==12:
					# The real light rises; retain the suspended island silhouette.
					var warmth:=_ease(phase_elapsed/1.4)*(1.0-_ease(maxf(0,phase_elapsed-4.4)/1.3))
					dist=lerpf(11.85,11.52,warmth)
					look=look.lerp(Vector3(-.11,.56,.17),warmth)
					az=lerpf(.79,.80,warmth)
					pitch=lerpf(.36,.30,warmth)
					terminal_down=lerpf(.58,.52,warmth)
	if aspect<1.12:
		# A portrait view widens only as far as the same scene needs; do not turn away.
		dist*=maxf(1.0,1.12/aspect)
		if aspect<.8:look.y-=.08
	az+=drag_input*(.025 if frame==8 and not transition else .19)
	var direction:=Vector3(sin(az)*cos(pitch),sin(pitch),cos(az)*cos(pitch))
	var eye:=look+direction*dist
	var desired:=Transform3D(Basis.looking_at(look-eye),eye)
	if terminal_down>0.0:
		# Keep the same physical focal distance. Move the framing plane down
		# to include the entire ground cutaway, rather than leaving its base off-frame.
		var shift_down:Vector3=-desired.basis.y*terminal_down*(1.0 if aspect>=1.1 else .55)
		eye+=shift_down
		look+=shift_down
		desired=Transform3D(desired.basis,eye)
	# Wide and landscape compositions retain the real globe, rather than
	# zooming out the actors or letting the source light leave the picture.
	# The conservative local sphere box includes the physical glass envelope.
	var fit_lamp:=not cover and frame<=7 and aspect>=1.1
	if fit_lamp:
		var lamp_local:Vector3=desired.affine_inverse()*props.lamp_target.global_position
		var d:=maxf(.50,-lamp_local.z)
		var r:=.405
		var ht:=tan(deg_to_rad(fov)*.5)
		var top_y:=20.0 if frame>=4 else 30.0
		var right_x:=sz.x-136.0
		var max_x:float=(right_x/maxf(1.0,sz.x)*2.0-1.0)*ht*aspect
		var max_y:float=(1.0-top_y/maxf(1.0,sz.y)*2.0)*ht
		var move_x:=maxf(0.0,lamp_local.x+r-(d-r)*max_x)
		var move_y:=maxf(0.0,lamp_local.y+r-(d-r)*max_y)
		var shift:=desired.basis.x*move_x+desired.basis.y*move_y
		look+=shift
		eye+=shift
		desired=Transform3D(desired.basis,eye)
	if _ready_for_input():
		# Keep actual targets in a safe central projection, not in progress/subtitle chrome.
		var local:Vector3=desired.affine_inverse()*_target()
		var depth:=maxf(.15,-local.z)
		var lim_y:=depth*tan(deg_to_rad(fov)*.5)
		var lim_x:=lim_y*aspect
		var off_x:=local.x-clampf(local.x,-lim_x*.65,lim_x*.66)
		var bottom_limit:=.66 if fit_lamp else .50
		var top_limit:=.86 if stage==11 and aspect>=1.1 else .58
		var off_y:=local.y-clampf(local.y,-lim_y*bottom_limit,lim_y*top_limit)
		if absf(off_x)+absf(off_y)>.002:
			var gain:=clampf(dist/depth,.55,1.30)
			look+=(desired.basis.x*off_x+desired.basis.y*off_y)*gain
			desired=Transform3D(Basis.looking_at(look-eye),eye)
	var flowing_wide:=not cover and (frame>=11 or (transition and stage==11 and phase_elapsed>1.5))
	var camera_rate:=3.5 if reduced_motion else (4.8 if flowing_wide else 4.25)
	var a:=1.0 if snap or not camera_initialized else 1.0-exp(-dt*camera_rate)
	camera_initialized=true
	camera.global_transform=camera.global_transform.interpolate_with(desired,a)
	camera.fov=lerpf(camera.fov,fov,a)

func _advance(dt:float)->void:
	dt=clampf(dt,0.0,.11)
	clock+=dt
	elapsed+=dt
	drag_input=lerpf(drag_input,0.0 if reduced_motion else drag_goal,1-exp(-dt*5.0))
	motion.advance(dt,reduced_motion)
	if cover:
		cover_clock+=dt
		_sync_actors(dt)
		_update_camera(dt)
		_update_hud()
		if automatic and cover_clock>3.2:_start_story(false)
		return
	if not transition and not finished:
		ready_age+=dt
		if stage==8:
			# A genuine small ground-level step out from behind the rover; only
			# offer the goal once both eyes are naturally in view.
			var peek:=_ease(ready_age/.60)
			var spot:Vector2=BURROW.lerp(GRAPE_PEEK,peek)
			grape_pos=_floor(spot)-Vector3.UP*lerpf(.12,0.0,peek)
	_transition(dt)
	_bean_loop(dt)
	_sync_actors(dt)
	_update_camera(dt)
	_update_cues(dt)
	if automatic and _ready_for_input() and ready_age>2.5:_accept("auto")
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

func _label(content:String,px:int,color:Color=Color("#fff5e7"))->Label:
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
	var tint:=Color("#efd4a2") if bright else Color(.12,.067,.054,.86)
	var edge:=Color("#fff0c7") if bright else Color(.82,.55,.40,.55)
	b.add_theme_stylebox_override("normal",_style(tint,edge))
	b.add_theme_stylebox_override("hover",_style(Color("#ffe5b4") if bright else Color("#623c32"),Color("#ffe0a4")))
	b.add_theme_stylebox_override("pressed",_style(Color("#c5a16b") if bright else Color("#8d5041"),Color("#ffe0a4")))
	var focus_style:=_style(Color.TRANSPARENT,Color("#fff0c1"))
	focus_style.set_border_width_all(3)
	b.add_theme_stylebox_override("focus",focus_style)
	if bright:
		for k in ["font_color","font_hover_color","font_pressed_color","font_focus_color"]:
			b.add_theme_color_override(k,Color("#42241d"))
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
	title=_label("火星游乐场",30)
	title.add_theme_font_override("font",serif)
	overlay.add_child(title)
	title_sub=_label("小 小 的 朋 友 们",13,Color("#f3d3b7"))
	overlay.add_child(title_sub)
	status=_label("",13,Color("#e2c88e"))
	overlay.add_child(status)
	meter=ProgressBar.new()
	meter.min_value=0
	meter.max_value=12.0
	meter.show_percentage=false
	for n in ["background","fill"]:
		var bar:=_style(Color(.92,.72,.52,.26) if n=="background" else Color("#edd29a"),Color.TRANSPARENT,1)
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
	caption=_label("",16,Color("#f3e6df"))
	caption.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	story_box.add_child(caption)
	action_box=VBoxContainer.new()
	action_box.mouse_filter=Control.MOUSE_FILTER_IGNORE
	action_box.add_theme_constant_override("separation",6)
	overlay.add_child(action_box)
	help=_label("轻点光圈 · 空格",13,Color("#f3dccb"))
	help.horizontal_alignment=HORIZONTAL_ALIGNMENT_RIGHT
	action_box.add_child(help)
	primary=_button("开始游玩",true)
	action_box.add_child(primary)
	primary.pressed.connect(_primary)
	replay=_button("再玩一次",true)
	action_box.add_child(replay)
	replay.pressed.connect(func():_restart(0))
	options=_button("选项",false)
	overlay.add_child(options)
	options.pressed.connect(func():_show_options(not drawer.visible))
	drawer=PanelContainer.new()
	drawer.add_theme_stylebox_override("panel",_style(Color(.08,.034,.028,.96),Color("#ab7859")))
	drawer.visible=false
	overlay.add_child(drawer)
	var stack:=VBoxContainer.new()
	stack.add_theme_constant_override("separation",8)
	drawer.add_child(stack)
	stack.add_child(_label("火 星 游 乐 日 记",15,Color("#ead7a5")))
	chapter_menu=OptionButton.new()
	for s in ["01 圆圆与秋千","02 豆豆与滑梯","03 葡萄与木马","04 爱心灯"]:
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
	hum.volume_db=-34
	voice.volume_db=-24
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
	status.position=Vector2(pad,25)
	meter.position=Vector2(pad,49)
	meter.size=Vector2(150 if narrow else 177,3)
	story_box.position=Vector2(pad,sz.y-188 if narrow else sz.y-101)
	story_box.size=Vector2(sz.x-pad*2 if narrow else clampf(sz.x*.40,310,475),90)
	heading.add_theme_font_size_override("font_size",23 if narrow else 29)
	caption.add_theme_font_size_override("font_size",15 if narrow else 18)
	options.position=Vector2(sz.x-pad-92,20)
	drawer.position=Vector2(sz.x-pad-177,72)
	action_box.position=Vector2(sz.x-pad-168,sz.y-84)
	action_box.size=Vector2(168,63)

func _update_hud()->void:
	if not is_instance_valid(overlay):return
	var ready:=_ready_for_input()
	title.visible=cover
	title_sub.visible=cover
	story_box.visible=not cover
	status.visible=not cover
	meter.visible=not cover
	primary.visible=(cover or ready) and not drawer.visible
	replay.visible=finished and not cover and not drawer.visible
	help.visible=(cover or ready or finished) and not drawer.visible
	primary.text="开始游玩" if cover else ACTIONS[mini(stage,11)]
	help.text="点任意画面 · 空格" if cover else ("也可按 R 重来" if finished else ("轻点金色光圈" if clock<target_feedback_until else "点光圈 · 空格"))
	if not cover:
		var friends:=int(mint_sitting)+int(bean_unlocked)+int(grape_riding)
		status.text="%02d / 12  ·  朋友 %d/3"%[stage,friends]
		meter.value=clampf(float(stage),0.0,12.0)
		chapter_menu.select(0 if stage<4 else (1 if stage<8 else (2 if stage<11 else 3)))
		if stage==0 and not ready:
			heading.text="一个人在火星上"
			caption.text="小小的游乐场里，宇航员一个人荡着秋千。"
		elif transition:
			heading.text=NAMES[maxi(0,stage-1)]
			caption.text=SHOTS[maxi(0,stage-1)]
			if stage==4 and substep>=4:
				heading.text="两位小朋友"
				caption.text="圆圆终于坐上秋千了。"
			if stage==8 and substep>=2:
				heading.text="哧溜！"
				caption.text="豆豆喜欢上了滑梯。"
		else:
			heading.text=NAMES[stage]
			caption.text=LINES[stage]
	var target_visible:=ready and not drawer.visible and not camera.is_position_behind(_target())
	if target_visible:
		var pix:=camera.unproject_position(_target())
		target_visible=get_viewport().get_visible_rect().grow(-26).has_point(pix)
		if target_visible:marker.position=pix
	marker.active=target_visible
	marker.radius=28.0 if stage==0 else 19.0
	marker.pulse=0.0 if reduced_motion else sin(clock*2.2)
	marker.emphasis=clock<target_feedback_until
	marker.queue_redraw()

func _check(ok:bool,label:String)->void:
	if not ok:test_failures.append(label)
	print(("PASS " if ok else "FAIL ")+label)

func _run_to(condition:Callable,max_seconds:float=30)->bool:
	for i in range(int(60*max_seconds)):
		if condition.call():return true
		_advance(1.0/60.0)
	return condition.call()

func _settle(seconds:float=.95)->void:
	for i in range(int(60*seconds)):_advance(1.0/60.0)

func _visible_goal()->bool:
	if stage>=12:return false
	if camera.is_position_behind(_target()):return false
	var px:=camera.unproject_position(_target())
	return get_viewport().get_visible_rect().grow(-23).has_point(px) and not _over_ui(px)

func _verify()->void:
	automatic=false
	_restart(0)
	_check(_run_to(func():return _ready_for_input()),"lonely introduction reaches first active goal")
	_settle(.65)
	_check(stage==0 and accepted_count==0 and _goal_id()=="mint","fresh story state")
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
	for i in range(12):
		_check(stage==i and _ready_for_input() and _goal_id()==IDS[i],"goal "+IDS[i])
		drag_goal=-1.0 if i%2==0 else 1.0
		_settle(1.05)
		_check(_visible_goal(),"on-screen interactive target "+IDS[i])
		_check(_tap(camera.unproject_position(_target()),"verify"),"projected target accepted "+IDS[i])
		_check(not _accept("verify"),"transition rejects repeat press")
		_check(_run_to(func():return _ready_for_input() or finished,30.0),"physical action settles "+IDS[i])
	_check(accepted_count==12 and synthetic_count==12 and human_count==0,"exactly twelve choices; no human proof claimed")
	_check(motion.push_count==3 and mint_sitting and mount_clearance<=.060001,"three pushes and safe actual pendulum mounting")
	var pushes_good:bool=motion.push_log.size()==3
	for ev in motion.push_log:pushes_good=pushes_good and ev.energy_increment>0 and absf(ev.angle_before-ev.angle_after)<.0001
	_check(pushes_good,"three genuine incremental impulses without angle jumps")
	_check(jump_heights.size()==3 and jump_heights[0]>.88 and jump_heights[1]>1.47 and jump_heights[2]>1.27,"three recorded parabolic jumps")
	_check(bean_unlocked and slide_cycles>=1 and slide_record_count>40 and slide_max_error<.034,"actual slide curve reached and descended")
	_check(gifted and props.teddy.get_parent()==cast.gift_mount and gift_contact_error<.01,"physical gift reaches grape's attachment")
	_check(grape_riding and cast.grape.global_position.distance_to(props.horse_mount.global_position)<.01,"grape on actual rocking saddle")
	_check(mint_sitting and cast.yuanyuan.global_position.distance_to(props.seat_mounts[0].global_position)<.01,"mint on actual moving seat")
	_check(finished and glow>.99,"glowing heart and replayable ending")
	_settle(8.0)
	_check(slide_cycles>=2 and motion.horse_amplitude>.1,"continuing actual play after finale")
	print("MARS_PHYSICS pushes=",motion.push_log," mount_amp=",mount_clearance," heights=",jump_heights," slide_error=",slide_max_error," slide_cycles=",slide_cycles," gift_error=",gift_contact_error)
	for at in CHAPTERS:
		_restart(at)
		_check(_run_to(func():return _ready_for_input()) and stage==at,"chapter start "+str(at))
		for i in range(at,12):
			_accept("verify")
			_check(_run_to(func():return _ready_for_input() or finished,30.0),"chapter "+str(at)+" advances "+str(i))
		_check(finished and accepted_count==12-at,"chapter complete "+str(at))
	_restart(0)
	_check(not mint_sitting and not bean_unlocked and not grape_riding and not gifted and not finished and glow==0 and stage==0 and accepted_count==0 and motion.push_count==0 and props.teddy.get_parent()!=cast.gift_mount,"replay resets actors, lamp, push count and gift")
	print("VERIFICATION ","PASS" if test_failures.is_empty() else "FAIL"," failures=",test_failures)
	get_tree().quit(0 if test_failures.is_empty() else 1)

func _save_capture(name:String)->void:
	for i in range(3):
		await get_tree().process_frame
		await RenderingServer.frame_post_draw
	var img:=get_viewport().get_texture().get_image()
	var result:=img.save_png("res://qa/"+name+".png")
	print("CAPTURE ",name," result=",result," stage=",stage," ready=",_ready_for_input()," elapsed=",elapsed," phase=",phase_elapsed," substep=",substep)

func _capture()->void:
	automatic=false
	_restart(0)
	_begin_cover()
	_settle(2.25)
	await _save_capture("00-cover")
	_start_story(false)
	_settle(.90)
	await _save_capture("00a-alone")
	if not _run_to(func():return _ready_for_input()):
		get_tree().quit(1);return
	var names:=["01-mint","02-swing1","03-swing2","04-swing3","05-sand","06-bean1","07-bean2","08-bean3","09-grape","10-bear","11-horse","12-heart"]
	for i in range(12):
		if not _ready_for_input() or stage!=i:
			print("CAPTURE_FAIL stage=",stage," expected=",i);get_tree().quit(1);return
		_settle(.55)
		await _save_capture(names[i])
		_accept("capture")
		if i==3:
			_run_to(func():return mint_sitting and phase_elapsed>=.45,20.0)
			await _save_capture("04a-seated")
		elif i==4:
			_settle(.40)
			await _save_capture("05a-emerge")
		elif i==7:
			_run_to(func():return substep==2 and phase_elapsed>=.72,6.0)
			await _save_capture("08a-slide")
		elif i==9:
			_run_to(func():return gifted,4.0)
			_settle(.42)
			await _save_capture("10a-hug")
		elif i==10:
			_run_to(func():return grape_riding,4.0)
			_settle(.45)
			await _save_capture("11a-riding")
		elif i==11:
			_run_to(func():return glow>=.99,4.0)
			_settle(.50)
			await _save_capture("12a-together")
		if not _run_to(func():return _ready_for_input() or finished,30.0):
			print("CAPTURE_FAIL transition ",i);get_tree().quit(1);return
	await _save_capture("13-ending")
	print("CAPTURE COMPLETE accepted=",accepted_count," pushes=",motion.push_count," jumps=",jump_heights," slide_cycles=",slide_cycles," human=",human_count," synthetic=",synthetic_count)
	get_tree().quit(0 if finished and accepted_count==12 and mint_sitting and gifted and grape_riding and bean_unlocked else 1)

## A restrained original coral-heart flourish on completed friendship beats.
func _make_cues()->void:
	var mesh:=ArrayMesh.new()
	var verts:=PackedVector3Array()
	for i in range(36):
		var a:=TAU*float(i)/36.0
		var b:=TAU*float(i+1)/36.0
		var p:=Vector3(pow(sin(a),3), (13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))/17.0,0)
		var q:=Vector3(pow(sin(b),3), (13*cos(b)-5*cos(2*b)-2*cos(3*b)-cos(4*b))/17.0,0)
		verts.append(Vector3.ZERO)
		verts.append(p)
		verts.append(q)
	var arrays:Array=[]
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX]=verts
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	var mat:=StandardMaterial3D.new()
	mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.cull_mode=BaseMaterial3D.CULL_DISABLED
	mat.albedo_color=Color("#ffc1a8")
	mat.emission_enabled=true
	mat.emission=Color("#ee876d")
	mat.emission_energy_multiplier=.25
	for i in range(12):
		var n:=MeshInstance3D.new()
		n.mesh=mesh
		n.material_override=mat
		n.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		n.visible=false
		add_child(n)
		cues.append({"node":n,"age":4.0,"life":1.65,"origin":Vector3.ZERO,"offset":Vector3.ZERO,"size":.085})

func _reset_cues()->void:
	for d in cues:
		d.age=4.0
		d.node.visible=false

func _burst(at:Vector3,count:int=3)->void:
	var made:=0
	for d in cues:
		if float(d.age)<float(d.life):continue
		var idx:=float(made)
		d.origin=at
		d.offset=Vector3((idx-1.0)*.17,.08+absf(idx-1.0)*.08,0)
		d.age=0.0
		d.life=1.52+idx*.10
		d.size=.075+.016*float(made%2)
		made+=1
		if made>=count:break

func _update_cues(dt:float)->void:
	for d in cues:
		d.age=float(d.age)+dt
		var n:MeshInstance3D=d.node
		var life:float=d.life
		var u:=clampf(float(d.age)/life,0.0,1.0)
		n.visible=u<1.0
		if not n.visible:continue
		var origin:Vector3=d.origin
		var off:Vector3=d.offset
		if not reduced_motion:
			off+=Vector3(off.x*u*.6,.52*u,.06*sin(u*PI))
		var factor:float=.92 if reduced_motion else (.46+.54*sin(clampf(u*1.25,0,1)*PI*.5))*(1.0-_ease(maxf(0,u-.72)/.28))
		n.global_transform=Transform3D(camera.global_basis.orthonormalized().scaled(Vector3.ONE*float(d.size)*factor),origin+off)