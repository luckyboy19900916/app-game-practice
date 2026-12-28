extends Node3D
## Independent native storytelling and input. Motion owns physical skating and ring-hit logic.
const World = preload("res://environment.gd")
const Actors = preload("res://cast.gd")
const Tasks = preload("res://props.gd")
const Glide = preload("res://motion.gd")
const START = Vector2(0.75,1.0)
const RESCUE = Vector2(-0.8,-1.0)
const FOX_ISLE = Vector2(-1.42,1.35)
const MOTHER_SITE = Vector2(-0.18,-0.98)
const CHICK_SITE = Vector2(-0.14,-0.25)
const CHAPTER_POS = [START,Vector2(-0.22,-0.75),Vector2(0.85,1.95),Vector2(-0.15,1.35),Vector2(0.72,0.55)]
const RING_CENTERS = [Vector2(0.35,-0.35),Vector2(0.40,2.05),FOX_ISLE,Vector2(0.0,-0.6)]
const RING_COUNTS = [10,10,12,24]
const NAMES = ["掉队的小雁","冰下的朋友","掉落的星星","雪堆里的秘密","送给妈妈的光","终于见面","晚安，冰湖"]
const PROMPTS = [
	"天快黑了。一只小雁掉了队。滑到它身边。",
	"冰底下有个影子在睡觉。绕着冰花滑一圈，把它叫醒。",
	"一颗星星落进冰里。沿冰花继续滑，让灯更亮一点。",
	"小岛上的雪堆在打呼噜。绕着它滑一圈。",
	"妈妈在天上找不到小雁。我们在冰上画一颗最大的心。",
	"雁妈妈看见了！它循着冰上的灯，飞向小雁。",
	"小雁回到了妈妈身边。春天再来玩。"
]
const COMPLETION = ["别怕，我带你去找妈妈。","小鱼醒了。它也来帮忙。","星星融进了灯里。","雪堆里钻出一只小狐狸。","冰上亮起一盏大灯！"]
var env
var cast
var props
var motion
var camera: Camera3D
var stage := 0
var stage_elapsed := 0.0
var clock := 0.0
var completion_elapsed := -1.0
var chapter_start := 0
var automatic := false
var automatic_synthetic := false
var reduced_motion := false
var user_inputs := 0
var assisted_inputs := 0
var synthetic_assists := 0
var completed_flowers := 0
var completed_rings := 0
var reached_gosling := false
var reunited := false
var farewell := false
var stage_marked := false
var cover := false
var cover_clock := 0.0
var cover_index := 0
const COVER_POINTS = [Vector2(0.35,2.80),Vector2(-0.52,0.70),Vector2(-0.92,-0.4),Vector2(0.15,-1.25),Vector2(1.15,-0.15),Vector2(1.05,0.25)]
var ready_for_control := false
var ring_active := false
var heart_strength := 0.0
var chapter_button: OptionButton
var options_button: Button
var drawer: PanelContainer
var assist_button: Button
var retry_button: Button
var quit_test_failures:Array[String] = []
var help_label:Label
var title:Label
var scene_name:Label
var subtitle:Label
var progress_bar:ProgressBar
var status_label:Label
var overlay:Control
var story_box: VBoxContainer
var action_box: VBoxContainer
var focus := Vector2.ZERO
var framing_initialized := false
var active_pointer := -99
var held_keys := {}
var next_assist := 0.0
var auto_request_pending := false
var input_ring_flower_seen := 0
var previous_flowers := 0
var chapter_anchors_ready := false
var end_gosling_start := Vector3.ZERO
var end_mother_start := Vector3.ZERO
var portrait := false

func _ready() -> void:
	env = World.new()
	add_child(env)
	props = Tasks.new()
	add_child(props)
	cast = Actors.new()
	add_child(cast)
	motion = Glide.new()
	add_child(motion)
	if env.get("obstacles") != null:
		motion.set_obstacles(env.obstacles)
	camera = Camera3D.new()
	camera.far = 90.0
	camera.near = 0.05
	add_child(camera)
	camera.make_current()
	if env.has_method("set_reflection_camera"):
		env.set_reflection_camera(camera)
	motion.flower_lit.connect(_on_flower)
	_build_hud()
	_restart(0)
	# Real engine captures use the same time stepping and target logic as normal play,
	# but no human input is reported from captures or --verify.
	var args:=OS.get_cmdline_user_args()
	automatic = args.has("--auto")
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
	cover_clock=0.0
	cover_index=0
	cover_clock=0.0
	motion.reset(Vector2(1.10,-1.32),-0.38)
	motion.set_enabled(false)
	motion.set_target(COVER_POINTS[0])
	cast.gosling.visible=true
	cast.fox.visible=false
	cast.mother.visible=false
	cast.gosling.position=Vector3(1.40,0,-1.80)
	_layout_hud()
	_tick_hud()

func _start_story(human:bool=true)->void:
	if human: _begin_audio()
	cover=false
	_restart(0)
	_layout_hud()

func _restart(at:int) -> void:
	cover=false
	chapter_start=clampi(at,0,4)
	clock=0.0
	user_inputs=0
	assisted_inputs=0
	synthetic_assists=0
	completed_flowers=0
	completed_rings=0
	reached_gosling=chapter_start > 0
	reunited=false
	farewell=false
	heart_strength=0.0
	framing_initialized=false
	input_ring_flower_seen=0
	previous_flowers=0
	active_pointer=-99
	held_keys.clear()
	cast.girl.rotation=Vector3.ZERO
	cast.gosling.rotation=Vector3.ZERO
	cast.fox.rotation=Vector3.ZERO
	cast.mother.rotation=Vector3.ZERO
	motion.reset(CHAPTER_POS[chapter_start],0.25)
	props.reset()
	props.set_fish_state(2 if chapter_start>=2 else 0)
	props.set_star_state(2 if chapter_start>=3 else 0)
	motion.set_star_tail(chapter_start>=3)
	props.set_fox_revealed(chapter_start>=4)
	cast.gosling.position=Vector3(RESCUE.x,0,RESCUE.y) if chapter_start==0 else Vector3(CHAPTER_POS[chapter_start].x-0.4,0,CHAPTER_POS[chapter_start].y+0.48)
	cast.fox.position=Vector3(FOX_ISLE.x,0.14,FOX_ISLE.y) if chapter_start<4 else cast.gosling.position+Vector3(-0.56,0,0)
	cast.gosling.visible=true
	cast.fox.visible=chapter_start>=4
	cast.mother.visible=false
	cast.mother.position=Vector3(-1.8,7.0,-2.4)
	_enter_stage(chapter_start)
	_layout_hud()
	_sync_actor_positions(0.0)
	_update_camera(0.0,true)
	_tick_hud()

func _enter_stage(next:int) -> void:
	stage=next
	stage_elapsed=0.0
	completion_elapsed=-1.0
	stage_marked=false
	ring_active=false
	input_ring_flower_seen=0
	next_assist=0.0
	auto_request_pending=false
	ready_for_control=false
	active_pointer=-99
	motion.set_direction(Vector2.ZERO)
	motion.set_enabled(false)
	motion.clear_target()
	if stage==1:
		props.set_fish_state(1)
	elif stage==2:
		props.set_star_state(1)
	elif stage==3:
		props.set_fox_revealed(false)
	elif stage==5:
		cast.mother.visible=true
		end_gosling_start=cast.gosling.global_position
		end_mother_start=Vector3(-1.8,5.2,-2.9)
		motion.set_target(Vector2(0.72,-0.72))
	elif stage==6:
		farewell=true
		motion.set_enabled(true)
	print("ICE_STAGE ",stage," rings=",completed_rings," flowers=",completed_flowers)
	_tick_hud()

func _enable_ready() -> void:
	if ready_for_control or stage>=5 or completion_elapsed>=0.0:
		return
	ready_for_control=true
	motion.set_enabled(true)
	if stage>=1:
		ring_active=true
		motion.begin_ring(stage-1)
		props.set_ring(stage-1,motion.ring_points)
		if props.has_method("set_hint"):
			props.set_hint(Vector3.ZERO,false)
	elif props.has_method("set_hint"):
		props.set_hint(Vector3(RESCUE.x,0,RESCUE.y),true)
	_tick_hud()

func _on_flower(index:int, _total:int) -> void:
	if not ring_active:
		return
	input_ring_flower_seen+=1
	props.light_flower(index)
	if audio_begun and not mute_button.button_pressed:
		voice_bus.play()

func _finish_current() -> void:
	if completion_elapsed>=0.0:
		return
	completion_elapsed=0.0
	ready_for_control=false
	active_pointer=-99
	motion.set_enabled(false)
	motion.set_direction(Vector2.ZERO)
	if props.has_method("set_hint"):
		props.set_hint(Vector3.ZERO,false)
	if stage==0:
		reached_gosling=true
	else:
		completed_flowers+=RING_COUNTS[stage-1]
		completed_rings+=1
		props.complete_ring(stage-1)
		motion.finish_ring()
		ring_active=false
		if stage==1:
			props.set_fish_state(2)
		elif stage==2:
			props.set_star_state(2)
			motion.set_star_tail(true)
		elif stage==3:
			props.set_fox_revealed(true)
			cast.fox.visible=true
			cast.fox.position=Vector3(FOX_ISLE.x,0.15,FOX_ISLE.y)
		elif stage==4:
			motion.set_target(Vector2(0.72,-0.72))
	_tick_hud()

func _stage_step(dt:float) -> void:
	if stage<5:
		if not ready_for_control and completion_elapsed<0.0 and stage_elapsed>(3.2 if stage==0 else 1.0):
			_enable_ready()
		if stage==0 and ready_for_control and motion.position_xz.distance_to(RESCUE)<0.66:
			_finish_current()
		if stage>=1 and ring_active and motion.ring_complete():
			_finish_current()
		if completion_elapsed>=0.0:
			completion_elapsed+=dt
			if stage==4:
				heart_strength=move_toward(heart_strength,1.0,dt*0.72)
			var hold_time:=1.4 if stage<4 else 2.1
			if completion_elapsed>=hold_time:
				_enter_stage(stage+1)
	elif stage==5:
		if stage_elapsed > 5.1 and not reunited:
			reunited=true
			_tick_hud()
		if stage_elapsed > 11.3:
			_enter_stage(6)
	elif stage==6:
		pass

func _ease(u:float)->float:
	u=clampf(u,0,1)
	return u*u*(3.0-2.0*u)

func _face_motion(who:Node3D,where:Vector3,dt:float,speed:float=6.0)->void:
	var delta:=where-who.position
	if Vector2(delta.x,delta.z).length_squared()>0.0025:
		var angle:=atan2(delta.x,delta.z)
		who.rotation.y=lerp_angle(who.rotation.y,angle,1-exp(-dt*speed))

func _follow(who:Node3D,distance:float,dt:float,speed:float) ->void:
	var target:Vector3=motion.behind(distance)
	_face_motion(who,target,dt)
	who.position=who.position.lerp(target,1-exp(-dt*speed))

func _sync_actor_positions(dt:float) -> void:
	var p:Vector2=motion.position_xz
	cast.girl.position=Vector3(p.x,0,p.y)
	# Shoe/blade matching while sliding is always owned by the motion heading.
	# When there is no active stride, turn to the actual story companion.
	if motion.speed>0.34 or (completion_elapsed<0.0 and stage<5):
		cast.girl.rotation.y=motion.heading
	elif stage==5:
		var goodbye:=_ease((stage_elapsed-8.0)/1.3)
		var companion:Vector3=Vector3(MOTHER_SITE.x,0,MOTHER_SITE.y).lerp(cast.mother.global_position,goodbye)
		_face_motion(cast.girl,companion,dt,4.2)
	elif stage==6 and motion.speed<0.34 and cast.fox.visible:
		# Once the geese are gone, let the girl turn back to the friend at her side.
		_face_motion(cast.girl,cast.fox.global_position,dt,2.2)
	elif stage==0 and completion_elapsed>=0.0:
		_face_motion(cast.girl,Vector3(RESCUE.x,0,RESCUE.y),dt,4.0)
	elif stage>=1 and stage<=4 and completion_elapsed>=0.0:
		var center:Vector2=RING_CENTERS[stage-1]
		var story_pos:=center.lerp(p+Vector2(0,0.62),0.20)
		_face_motion(cast.girl,Vector3(story_pos.x,0,story_pos.y),dt,3.0)
	else:
		cast.girl.rotation.y=motion.heading
	if stage==0:
		if stage_elapsed<2.25:
			var u:=_ease(stage_elapsed/2.25)
			cast.gosling.position=Vector3(1.7,4.7,-2.6).lerp(Vector3(RESCUE.x,0,RESCUE.y),u)
			cast.gosling.rotation.z=(1-u)*sin(stage_elapsed*8)*0.42
		else:
			cast.gosling.position=Vector3(RESCUE.x,0,RESCUE.y)
			cast.gosling.rotation.z=0
			_face_motion(cast.gosling,cast.girl.position,dt)
	elif stage<5:
		_follow(cast.gosling,0.95,dt,5.2)
	if cast.fox.visible and stage<5:
		_follow(cast.fox,1.65,dt,4.0)
	elif cast.fox.visible and stage>=5:
		var rest_spot:=Vector3(1.20,0,-0.35)
		cast.fox.position=cast.fox.position.lerp(rest_spot,1-exp(-dt*1.8))
		_face_motion(cast.fox,Vector3(MOTHER_SITE.x,0,MOTHER_SITE.y),dt)
	if stage==5:
		var t:=stage_elapsed
		var down:=_ease((t-0.95)/2.4)
		var landed:=Vector3(MOTHER_SITE.x,0,MOTHER_SITE.y)
		cast.mother.position=end_mother_start.lerp(landed,down)
		_face_motion(cast.mother,Vector3(CHICK_SITE.x,0,CHICK_SITE.y),dt,2.6)
		var nest_move:=_ease((t-3.3)/1.8)
		var chick_target:=Vector3(CHICK_SITE.x,0,CHICK_SITE.y)
		cast.gosling.position=end_gosling_start.lerp(chick_target,nest_move)
		_face_motion(cast.gosling,landed,dt,5.0)
		if t>8.0:
			var fly:=_ease((t-8.0)/3.1)
			var sky:=Vector3(-3.7,5.4,-4.6)
			cast.mother.position=landed.lerp(sky,fly)
			cast.mother.rotation.y = lerp_angle(cast.mother.rotation.y,atan2(sky.x-landed.x,sky.z-landed.z),1-exp(-dt*2.0))
			cast.gosling.position=cast.mother.position+Vector3(0,0.11,0.21)
			cast.gosling.rotation.y=cast.mother.rotation.y
	if stage==6:
		cast.gosling.visible=false
		cast.mother.visible=false
	var turn_value:float=float(motion.lean)
	cast.animate(clock,stage,motion.speed,turn_value,stage_elapsed,reduced_motion)

func _target_camera()->Vector2:
	var p:Vector2=motion.position_xz
	if cover:
		var friend:Vector3=cast.gosling.position
		return p.lerp(Vector2(friend.x,friend.z),0.32) + Vector2(-0.18,0.03)
	if stage==0:
		return p.lerp(RESCUE,0.47)+Vector2(-0.17,0.15)
	if stage>=1 and stage<=4:
		var center:Vector2=RING_CENTERS[stage-1]
		var wander:=clampf((p.distance_to(center)-1.5)/2.0,0.0,1.0)
		var weight:=lerpf(0.22,0.50,wander)
		return center.lerp(p,weight)+Vector2(-0.20,0.12)
	if stage==5:
		var center:=Vector2(0.04,-0.61)
		if stage_elapsed<3.3 or stage_elapsed>8.0:
			var mother:Vector3=cast.mother.position
			var follow_strength:=0.16*(1.0-_ease((stage_elapsed-9.25)/1.1))
			center=center.lerp(Vector2(mother.x,mother.z),follow_strength)
		return center+Vector2(-0.12,0.14)
	return Vector2(0,-0.5).lerp(p,0.24)+Vector2(-0.22,0.1)

func _frame_anchors()->Array[Vector3]:
	var anchors:Array[Vector3]=[
		cast.girl.global_position+Vector3(0,0.10,0),
		cast.girl.global_position+Vector3(0,1.38,0)
	]
	# Camera fit only; no changes to physical flower positions or actors.
	if stage==0 and not cover:
		anchors.append(Vector3(RESCUE.x,0.15,RESCUE.y))
	if stage>=1 and stage<=4:
		var center:Vector2=RING_CENTERS[stage-1]
		var radius:=Vector2(0.98,0.98) if stage<3 else Vector2(1.10,0.9) if stage==3 else Vector2(1.70,1.55)
		for x in [-1.0,1.0]:
			for z in [-1.0,1.0]:
				anchors.append(Vector3(center.x+radius.x*x,0.02,center.y+radius.y*z))
	elif stage>=5:
		for x in [-1.0,1.0]:
			for z in [-1.0,1.0]:
				anchors.append(Vector3(x*1.70,0.02,-0.6+z*1.55))
	if cast.gosling.visible:
		var small_bird:Vector3=cast.gosling.global_position+Vector3.UP*0.45
		# The near take-off stays in shot, but birds naturally leave the frame.
		# Release far airborne actors from the composition *before* stage 6.
		if stage==5 and stage_elapsed>8.9:
			small_bird=small_bird.lerp(Vector3(-1.04,1.10,-1.7),_ease((stage_elapsed-9.0)/1.40))
		anchors.append(small_bird)
	if cast.fox.visible:
		anchors.append(cast.fox.global_position+Vector3.UP*0.6)
	if cast.mother.visible:
		var m:Vector3=cast.mother.global_position
		if stage==5 and stage_elapsed>8.9:
			m=m.lerp(Vector3(-1.08,0.95,-1.72),_ease((stage_elapsed-9.0)/1.40))
		anchors.append(m+Vector3(0,0.86,0))
		anchors.append(m+Vector3(-0.70,0.35,0))
		anchors.append(m+Vector3(0.70,0.35,0))
	return anchors

func _update_camera(dt:float,snap:bool=false)->void:
	var size:=get_viewport().get_visible_rect().size
	portrait=size.x<size.y
	var desired:=_target_camera()
	if not framing_initialized:
		focus=desired
		framing_initialized=true
	focus=focus.lerp(desired,1.0 if snap else 1-exp(-dt*(3.2 if reduced_motion else 2.5)))
	# More intimate book-like shots. The fit below preserves real accessible
	# route bounds on all aspect ratios and opens as the skater moves away.
	var height:=8.7
	var slope:=5.55
	var fov:=38.0
	var speed:=2.45
	if cover:
		height=6.90
		slope=4.95
		fov=38.0
	elif stage==0:
		var approach:=_ease(maxf(0.0,completion_elapsed)/0.65)
		height=8.2-0.82*approach
		slope=5.90-0.52*approach
	elif stage>=1 and stage<=3:
		var reveal:=_ease(maxf(0.0,completion_elapsed)/0.52)
		height=8.7-1.15*reveal
		slope=5.6-0.65*reveal
	elif stage==4:
		var reveal:=_ease(maxf(0.0,completion_elapsed)/0.58)
		height=9.0-1.4*reveal
		slope=5.0-0.85*reveal
		fov=39.0
	elif stage==5:
		var intimate:=_ease((stage_elapsed-2.8)/1.9)*(1.0-_ease((stage_elapsed-7.4)/1.3))
		var farewell_rest:=_ease((stage_elapsed-9.30)/1.20)
		height=8.8-1.45*intimate-1.15*farewell_rest
		slope=5.1-0.85*intimate-0.37*farewell_rest
		fov=39.0
		# Ease toward the final grounded composition while the pair recedes.
		if stage_elapsed>9.30:
			speed=3.6
	elif stage==6:
		height=7.65
		slope=4.73
		fov=39.0
	# In reduced-motion mode always use the full working frame: no reveal zoom.
	if reduced_motion:
		height=maxf(8.75,height)
		slope=maxf(5.4,slope)
		speed=2.7
	var look:=Vector3(focus.x,0,focus.y)
	var eye:=Vector3(focus.x,height,focus.y+slope)
	var basis:=Basis.looking_at(look-eye)
	var desired_t:=Transform3D(basis,eye)
	var inverse:=desired_t.affine_inverse()
	var aspect:=maxf(0.25,size.x/maxf(1.0,size.y))
	var half_tan:=tan(deg_to_rad(fov)*0.5)
	var extra_depth:=0.0
	# Safely compose all active flowers, child and companions. Unlike fixed
	# portrait zoom, scale only when the actual scene needs more room.
	for anchor in _frame_anchors():
		var point:=inverse*anchor
		var depth:float=-point.z
		var needed:=maxf(absf(point.x)/(half_tan*aspect*(0.78 if portrait else 0.80)),absf(point.y)/(half_tan*0.72))
		extra_depth=maxf(extra_depth,needed-depth)
	if extra_depth>0.0:
		eye+=basis.z*(extra_depth+0.18)
		desired_t=Transform3D(basis,eye)
	var distance:=camera.global_position.distance_to(look)
	if eye.distance_to(look)>distance+0.32:
		speed=maxf(speed,6.0)
	var alpha:=1.0 if snap else 1-exp(-dt*speed)
	camera.global_transform=camera.global_transform.interpolate_with(desired_t,alpha)
	camera.fov=lerpf(camera.fov,fov,alpha)
	if env.has_method("sync_reflection"):
		env.sync_reflection(camera)

func _advance(dt:float) -> void:
	if cover:
		cover_clock+=dt
		clock+=dt
		if motion.position_xz.distance_to(COVER_POINTS[cover_index])<0.18:
			cover_index=(cover_index+1)%COVER_POINTS.size()
			motion.set_target(COVER_POINTS[cover_index])
		motion.advance(dt,reduced_motion)
		var p:Vector2=motion.position_xz
		cast.girl.position=Vector3(p.x,0,p.y)
		cast.girl.rotation.y=motion.heading
		_follow(cast.gosling,0.78,dt,5.0)
		cast.animate(clock,0,motion.speed,motion.lean,cover_clock,reduced_motion)
		var lamp_pos:Vector3=cast.lantern.global_position
		env.animate(clock,0,cast.girl.global_position,lamp_pos,0,reduced_motion)
		props.animate(clock,dt,cast.girl.global_position,lamp_pos,reduced_motion)
		_update_camera(dt)
		if automatic and cover_clock>4.2: _start_story(false)
		return
	clock+=dt
	stage_elapsed+=dt
	# Programmatic route drives the same actual movement as the assist button,
	# never directly calls a task completion method.
	if automatic and ready_for_control and not auto_request_pending:
		_request_assist(true)
	if stage>=5:
		heart_strength=move_toward(heart_strength,1,dt)
	motion.advance(dt,reduced_motion)
	_stage_step(dt)
	_sync_actor_positions(dt)
	var lamp:Vector3=cast.lantern.global_position
	props.animate(clock,dt,cast.girl.global_position,lamp,reduced_motion)
	env.animate(clock,stage,cast.girl.global_position,lamp,heart_strength,reduced_motion)
	_update_camera(dt)
	_tick_hud()

func _process(dt:float)->void:
	_advance(minf(dt,0.05))

func _request_assist(synthetic:bool=false)->void:
	if not ready_for_control:
		return
	if synthetic:
		synthetic_assists+=1
	else:
		assisted_inputs+=1
	if stage==0:
		motion.set_target(RESCUE)
	else:
		motion.request_assist()
	auto_request_pending=true

func _world_xz(px:Vector2)->Vector2:
	var o:=camera.project_ray_origin(px)
	var d:=camera.project_ray_normal(px)
	if absf(d.y)<0.0001:
		return motion.position_xz
	var intersect:=o+d*(-o.y/d.y)
	return Vector2(clampf(intersect.x,-4.4,4.4),clampf(intersect.z,-4.4,3.9))

func _over_ui(p:Vector2)->bool:
	if drawer.visible and drawer.get_global_rect().has_point(p): return true
	for ui in [assist_button,options_button,retry_button]:
		if ui.is_visible_in_tree() and ui.get_global_rect().has_point(p): return true
	return false

func _start_pointer(id:int,p:Vector2)->bool:
	if active_pointer!=-99 or _over_ui(p) or drawer.visible:
		return false
	if cover:
		_start_story(true)
		return true
	if not (ready_for_control or stage==6):
		return false
	active_pointer=id
	motion.clear_target()
	motion.point_begin(id,_world_xz(p))
	user_inputs+=1
	_begin_audio()
	return true

func _move_pointer(id:int,p:Vector2)->bool:
	if id!=active_pointer: return false
	motion.point_move(id,_world_xz(p))
	return true

func _end_pointer(id:int,p:Vector2,cancel:bool)->bool:
	if id!=active_pointer: return false
	motion.point_end(id,_world_xz(p),cancel)
	active_pointer=-99
	return true

func _direction_keys()->Vector2:
	var x:=int(held_keys.has(KEY_RIGHT) or held_keys.has(KEY_D))-int(held_keys.has(KEY_LEFT) or held_keys.has(KEY_A))
	var z:=int(held_keys.has(KEY_DOWN) or held_keys.has(KEY_S))-int(held_keys.has(KEY_UP) or held_keys.has(KEY_W))
	return Vector2(x,z).normalized()

func _input(event:InputEvent)->void:
	if not is_instance_valid(camera):
		return
	var handled:=false
	if event is InputEventKey and event.pressed and not event.echo and event.keycode==KEY_TAB and get_viewport().gui_get_focus_owner()==null:
		options_button.grab_focus()
		get_viewport().set_input_as_handled()
		return
	if event.device==-1:
		return
	if event is InputEventScreenTouch:
		handled=_start_pointer(event.index,event.position) if event.pressed else _end_pointer(event.index,event.position,event.canceled)
	elif event is InputEventScreenDrag:
		handled=_move_pointer(event.index,event.position)
	elif event is InputEventMouseButton and event.button_index==MOUSE_BUTTON_LEFT:
		handled=_start_pointer(-2,event.position) if event.pressed else _end_pointer(-2,event.position,false)
	elif event is InputEventMouseMotion:
		handled=_move_pointer(-2,event.position)
	if handled:
		get_viewport().set_input_as_handled()

func _unhandled_key_input(event:InputEvent)->void:
	if not event is InputEventKey: return
	if drawer.visible:
		if event.pressed and not event.echo and event.keycode==KEY_ESCAPE: _show_options(false)
		return
	if event.keycode in [KEY_UP,KEY_DOWN,KEY_LEFT,KEY_RIGHT,KEY_W,KEY_A,KEY_S,KEY_D]:
		if not (ready_for_control or stage==6): return
		if event.pressed:
			held_keys[event.keycode]=true
			if not event.echo:
				user_inputs+=1
				_begin_audio()
			motion.clear_target()
		else: held_keys.erase(event.keycode)
		motion.set_direction(_direction_keys())
		get_viewport().set_input_as_handled()
	elif event.pressed and not event.echo:
		if event.keycode==KEY_SPACE:
			if cover:
				_start_story(true)
				return
			_begin_audio()
			_request_assist(false)
		elif event.keycode==KEY_R:
			_restart(0)
		else:
			return
		get_viewport().set_input_as_handled()

func _notification(what:int)->void:
	if what==NOTIFICATION_APPLICATION_FOCUS_OUT:
		active_pointer=-99
		held_keys.clear()
		if is_instance_valid(motion):
			motion.cancel_input()

var audio_begun:=false
var mute_button:CheckButton
var wind_bus:AudioStreamPlayer
var skate_bus:AudioStreamPlayer
var voice_bus:AudioStreamPlayer
var voice_samples:Array[AudioStreamWAV] = []

func _foley(kind:int)->AudioStreamWAV:
	# Entirely original, non-musical motion foley: air, ice scratch and one
	# short timbral glimmer sound, with click-free fades (no score or melodies).
	var rate:=22050
	var seconds:=2.4 if kind<2 else 0.26
	var n:=int(rate*seconds)
	var bytes:=PackedByteArray()
	bytes.resize(n*2)
	var rng:=RandomNumberGenerator.new()
	rng.seed=35771+kind*726
	var slow:float=0.0
	var old:float=0.0
	for i in range(n):
		var t:=float(i)/rate
		var raw:=rng.randf_range(-1,1)
		slow=lerpf(slow,raw,0.031 if kind==0 else 0.29)
		var envlp:=sin(PI*float(i)/float(n-1))
		var wave:=0.0
		if kind==0:
			wave=(slow*.66+(raw-old)*0.025)*envlp*(0.68+0.32*sin(t*2.6))*0.45
		elif kind==1:
			wave=(raw-slow)*envlp*(0.24+0.18*sin(TAU*5.0*t)*sin(TAU*5.0*t))*0.32
		else:
			wave=(raw-slow)*pow(maxf(0,1.0-t/seconds),3.0)*0.12*minf(1,t*100)
		old=raw
		bytes.encode_s16(i*2,int(clampf(wave,-1,1)*32760))
	var audio:=AudioStreamWAV.new()
	audio.format=AudioStreamWAV.FORMAT_16_BITS
	audio.mix_rate=rate
	audio.data=bytes
	if kind<2:
		audio.loop_mode=AudioStreamWAV.LOOP_FORWARD
		audio.loop_end=n
	return audio

func _setup_foley()->void:
	wind_bus=AudioStreamPlayer.new()
	skate_bus=AudioStreamPlayer.new()
	voice_bus=AudioStreamPlayer.new()
	add_child(wind_bus)
	add_child(skate_bus)
	add_child(voice_bus)
	wind_bus.stream=_foley(0)
	skate_bus.stream=_foley(1)
	voice_bus.stream=_foley(2)
	wind_bus.volume_db=-23
	skate_bus.volume_db=-42
	voice_bus.volume_db=-19

func _begin_audio()->void:
	if audio_begun: return
	audio_begun=true
	if not mute_button.button_pressed:
		wind_bus.play()
		skate_bus.play()

func _mute(muted:bool)->void:
	if muted:
		wind_bus.stop()
		skate_bus.stop()
		voice_bus.stop()
	elif audio_begun:
		wind_bus.play()
		skate_bus.play()

func _style(color:Color,border:Color,radius:int=8)->StyleBoxFlat:
	var s:=StyleBoxFlat.new()
	s.bg_color=color
	s.border_color=border
	s.set_border_width_all(1)
	s.set_corner_radius_all(radius)
	s.content_margin_left=13
	s.content_margin_right=13
	s.content_margin_top=7
	s.content_margin_bottom=7
	return s

func _label(value:String, font_size:int, col:Color=Color("#fff2dc"))->Label:
	var l:=Label.new()
	l.text=value
	l.add_theme_font_size_override("font_size",font_size)
	l.add_theme_color_override("font_color",col)
	l.add_theme_color_override("font_shadow_color",Color(0.02,0.045,0.08,0.82))
	l.add_theme_constant_override("shadow_offset_x",1)
	l.add_theme_constant_override("shadow_offset_y",2)
	l.mouse_filter=Control.MOUSE_FILTER_IGNORE
	return l

func _button(value:String,bright:bool=false)->Button:
	var b:=Button.new()
	b.text=value
	b.custom_minimum_size=Vector2(90,44)
	b.focus_mode=Control.FOCUS_ALL
	var default_color:=Color("#eac992") if bright else Color(0.02,0.075,0.11,0.78)
	var edge:=Color("#ffe2b2") if bright else Color(0.70,0.80,0.87,0.46)
	b.add_theme_stylebox_override("normal",_style(default_color,edge))
	b.add_theme_stylebox_override("hover",_style(Color("#f9e6b6") if bright else Color("#264353"),Color("#ffe6c2")))
	b.add_theme_stylebox_override("pressed",_style(Color("#cca561") if bright else Color("#315466"),Color("#ffe6c2")))
	var focus_style:=_style(Color.TRANSPARENT,Color("#fff0ca"))
	focus_style.set_border_width_all(3)
	b.add_theme_stylebox_override("focus",focus_style)
	if bright:
		for k in ["font_color","font_hover_color","font_pressed_color","font_focus_color"]:
			b.add_theme_color_override(k,Color("#203443"))
	return b

func _build_hud()->void:
	var layer:=CanvasLayer.new()
	add_child(layer)
	overlay=Control.new()
	layer.add_child(overlay)
	overlay.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	overlay.mouse_filter=Control.MOUSE_FILTER_IGNORE
	var font:=SystemFont.new()
	font.font_names=PackedStringArray(["Microsoft YaHei UI","Microsoft YaHei","SimHei","Arial"])
	var serif:=SystemFont.new()
	serif.font_names=PackedStringArray(["KaiTi","STKaiti","SimSun","Microsoft YaHei UI"])
	var theme:=Theme.new()
	theme.default_font=font
	theme.default_font_size=15
	overlay.theme=theme
	title=_label("冰上的灯",26)
	title.add_theme_font_override("font",serif)
	overlay.add_child(title)
	status_label=_label("",13,Color("#f5dcab"))
	overlay.add_child(status_label)
	progress_bar=ProgressBar.new()
	progress_bar.min_value=0
	progress_bar.max_value=1
	progress_bar.show_percentage=false
	progress_bar.mouse_filter=Control.MOUSE_FILTER_IGNORE
	for n in ["background","fill"]:
		var bar:=_style(Color(0.9,0.92,0.85,0.22) if n=="background" else Color("#e9c47d"),Color.TRANSPARENT,1)
		bar.content_margin_bottom=0
		bar.content_margin_top=0
		progress_bar.add_theme_stylebox_override(n,bar)
	overlay.add_child(progress_bar)
	story_box=VBoxContainer.new()
	story_box.mouse_filter=Control.MOUSE_FILTER_IGNORE
	story_box.add_theme_constant_override("separation",6)
	overlay.add_child(story_box)
	scene_name=_label("",32)
	scene_name.add_theme_font_override("font",serif)
	scene_name.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	story_box.add_child(scene_name)
	subtitle=_label("",17,Color("#ebf0ef"))
	subtitle.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	story_box.add_child(subtitle)
	action_box=VBoxContainer.new()
	action_box.mouse_filter=Control.MOUSE_FILTER_IGNORE
	action_box.add_theme_constant_override("separation",5)
	overlay.add_child(action_box)
	help_label=_label("按住冰面 · 方向键",13,Color("#d8e5e4"))
	help_label.horizontal_alignment=HORIZONTAL_ALIGNMENT_RIGHT
	action_box.add_child(help_label)
	assist_button=_button("陪我滑一圈",true)
	action_box.add_child(assist_button)
	assist_button.pressed.connect(func():
		if cover:
			_start_story(true)
		else:
			_begin_audio()
			_request_assist(false))
	retry_button=_button("再滑一遍",true)
	action_box.add_child(retry_button)
	retry_button.pressed.connect(func(): _restart(0))
	options_button=_button("选项")
	overlay.add_child(options_button)
	options_button.pressed.connect(func():_show_options(not drawer.visible))
	drawer=PanelContainer.new()
	drawer.add_theme_stylebox_override("panel",_style(Color(0.02,0.075,0.11,0.96),Color("#71858c")))
	drawer.visible=false
	overlay.add_child(drawer)
	var stack:=VBoxContainer.new()
	stack.add_theme_constant_override("separation",9)
	drawer.add_child(stack)
	var c:=_label("冰 湖 札 记",15,Color("#f0ca91"))
	stack.add_child(c)
	chapter_button=OptionButton.new()
	for i in range(5):
		chapter_button.add_item("第 %d 幕 · %s"%[i+1,NAMES[i]])
	stack.add_child(chapter_button)
	chapter_button.item_selected.connect(func(i:int):_restart(i);_show_options(false))
	chapter_button.custom_minimum_size=Vector2(145,42)
	var motion_switch:=CheckButton.new()
	motion_switch.text="轻动效"
	motion_switch.custom_minimum_size=Vector2(145,38)
	stack.add_child(motion_switch)
	motion_switch.toggled.connect(func(v:bool): reduced_motion=v)
	mute_button=CheckButton.new()
	mute_button.text="静音"
	mute_button.custom_minimum_size=Vector2(145,38)
	stack.add_child(mute_button)
	mute_button.toggled.connect(_mute)
	var again:=_button("从头再看")
	stack.add_child(again)
	again.pressed.connect(func():_restart(0);_show_options(false))
	_setup_foley()
	overlay.resized.connect(_layout_hud)
	_layout_hud()

func _show_options(value:bool)->void:
	drawer.visible=value
	options_button.text="收起" if value else "选项"
	if value:
		held_keys.clear()
		active_pointer=-99
		motion.set_direction(Vector2.ZERO)
		if motion.has_method("cancel_input"): motion.cancel_input()
		chapter_button.grab_focus()
	else:
		options_button.grab_focus()
	_tick_hud()

func _layout_hud()->void:
	var sz:=overlay.size
	if sz.x<1: sz=get_viewport().get_visible_rect().size
	var is_narrow:=sz.x<sz.y
	var pad:=18.0 if is_narrow else 38.0
	title.position=Vector2(pad,sz.y-258.0 if is_narrow else sz.y-184.0) if cover else Vector2(pad,24)
	title.add_theme_font_size_override("font_size",(45 if is_narrow else 64) if cover else (22 if is_narrow else 30))
	status_label.position=Vector2(pad,64)
	progress_bar.position=Vector2(pad,86)
	progress_bar.size=Vector2(144 if is_narrow else 186,3)
	story_box.position=Vector2(pad,sz.y-188 if is_narrow else sz.y-96) if cover else Vector2(pad,sz.y-174 if is_narrow else 119)
	story_box.size=Vector2(sz.x-pad*2.0 if is_narrow else clampf(sz.x*.26,250,340),92)
	scene_name.add_theme_font_size_override("font_size",(23 if is_narrow else 28) if cover else (23 if is_narrow else 31))
	subtitle.add_theme_font_size_override("font_size",15 if is_narrow else 17)
	options_button.position=Vector2(sz.x-pad-90,20)
	drawer.position=Vector2(sz.x-pad-189,74)
	action_box.position=Vector2(sz.x-pad-155,sz.y-83)
	action_box.size=Vector2(155,63)

func _tick_hud()->void:
	if not is_instance_valid(overlay): return
	if cover:
		title.text="冰上的灯"
		scene_name.text="送小雁去找妈妈"
		subtitle.text="一段滑过冬夜的故事"
		status_label.visible=false
		progress_bar.visible=false
		assist_button.visible=not drawer.visible
		assist_button.text="开始滑冰"
		help_label.visible=not drawer.visible
		help_label.text="点冰面，或按空格"
		retry_button.visible=false
		return
	status_label.visible=true
	progress_bar.visible=true
	scene_name.text=NAMES[stage]
	var progress_text:=""
	if stage>=1 and stage<=4:
		var amount:int=int(motion.lit_count) if ring_active else RING_COUNTS[stage-1] if completion_elapsed>=0 else 0
		progress_text="   ·   %d / %d 朵"%( [amount,RING_COUNTS[stage-1]])
		progress_bar.value=float(amount)/RING_COUNTS[stage-1]
	else:
		progress_bar.value=1.0 if stage>=5 or completion_elapsed>=0 else 0.0
	status_label.text="第 %d 幕 · %s%s"%[mini(stage+1,5),"逐光" if stage<5 else "归巢",progress_text]
	subtitle.text=COMPLETION[stage] if stage<5 and completion_elapsed>=0.0 else ("小雁扑进妈妈的怀抱。" if stage==5 and reunited else PROMPTS[stage])
	assist_button.visible=ready_for_control and stage<5 and not drawer.visible
	assist_button.text="陪我滑过去" if stage==0 else "陪我滑一圈"
	retry_button.visible=stage==6 and not drawer.visible
	help_label.visible=(ready_for_control or stage==6) and not drawer.visible
	help_label.text="按住冰面 · 方向键" if stage==0 else "点冰圈中心 · 空格辅助" if stage<5 else "R 键重看 · 自由滑冰"
	if stage<5: chapter_button.select(stage)
	if audio_begun and not mute_button.button_pressed:
		skate_bus.volume_db=lerpf(skate_bus.volume_db,lerpf(-45,-24,clampf(float(motion.speed)/2.1,0,1)),0.16)

func _check(ok:bool,label:String)->void:
	if not ok: quit_test_failures.append(label)
	print(("PASS " if ok else "FAIL ")+label)

func _run_to(condition:Callable,max_seconds:float=40.0)->bool:
	# Drive fixed 60Hz simulation with same motion/route, never bypass ring hits.
	for i in range(int(max_seconds*60)):
		if condition.call(): return true
		_advance(1.0/60.0)
	return condition.call()

func _verify()->void:
	automatic=false
	_restart(0)
	_check(stage==0 and motion.position_xz.distance_to(START)<0.01,"fresh start on ice")
	_check(_run_to(func():return ready_for_control,4.0),"lost chick has landed and input unlocked")
	_request_assist(true)
	_check(_run_to(func():return reached_gosling,22.0),"actual skating reaches lost chick")
	for i in range(1,5):
		_check(_run_to(func():return stage==i and ready_for_control,5.0),"chapter %d active"%i)
		_check(motion.ring_points.size()==RING_COUNTS[i-1],"chapter %d original flower count"%i)
		_request_assist(true)
		_check(_run_to(func():return completion_elapsed>=0.0 and stage==i,60.0),"chapter %d full drawn path completed"%i)
	_check(completed_rings==4 and completed_flowers==56,"all 56 original frost flowers activated")
	_check(_run_to(func():return reunited,18.0),"mother landed and reunited")
	_check(_run_to(func():return stage==6,16.0),"farewell and replay available")
	_check(user_inputs==0 and assisted_inputs==0 and synthetic_assists==5,"synthetic assist not counted as human")
	for at in range(1,5):
		_restart(at)
		_check(_run_to(func():return ready_for_control,3.0) and stage==at,"seek chapter %s resets correct ring"%at)
		_check(motion.ring_points.size()==RING_COUNTS[at-1],"seek chapter %s correct flower total"%at)
	_restart(0)
	_check(completed_flowers==0 and completed_rings==0 and not farewell and not reunited and motion.position_xz.distance_to(START)<0.01,"replay resets all story progress")
	print("VERIFICATION ", "PASS" if quit_test_failures.is_empty() else "FAIL"," failures=",quit_test_failures)
	get_tree().quit(0 if quit_test_failures.is_empty() else 1)

func _save_capture(name:String)->void:
	# Reflections use a live GPU SubViewport; allow drawn frames to settle.
	for i in range(4):
		await get_tree().process_frame
		await RenderingServer.frame_post_draw
	var img:=get_viewport().get_texture().get_image()
	var result:=img.save_png("res://qa/"+name+".png")
	print("CAPTURE ",name," result=",result," stage=",stage," time=",stage_elapsed," actualGPUFrame=true")

func _capture()->void:
	automatic=false
	_restart(0)
	_begin_cover()
	_run_to(func():return cover_clock>=1.85,5.0)
	await _save_capture("01-dusk")
	_start_story(false)
	_run_to(func():return ready_for_control,5.0)
	await _save_capture("02a-approach")
	_request_assist(true)
	_run_to(func():return completion_elapsed>=0.4 and stage==0,25.0)
	await _save_capture("02-rescue")
	var names:=["03-fish","04-star","05-fox","06-heart"]
	for i in range(1,5):
		if not _run_to(func():return stage==i and ready_for_control,8.0):
			print("CAPTURE FAIL missing stage ",i);get_tree().quit(1);return
		_request_assist(true)
		if not _run_to(func():return completion_elapsed>=(1.35 if i==4 else 1.02) and stage==i,70.0):
			print("CAPTURE FAIL uncompleted ring ",i);get_tree().quit(1);return
		await _save_capture(names[i-1])
	_run_to(func():return stage==5 and stage_elapsed>=5.45,18.0)
	await _save_capture("07-reunion")
	_run_to(func():return stage==5 and stage_elapsed>=9.05,8.0)
	await _save_capture("07a-farewell")
	_run_to(func():return stage==6,15.0)
	await _save_capture("08-ending") # first appearance, identical comparison state
	_run_to(func():return stage==6 and stage_elapsed>=1.15,2.0)
	await _save_capture("08b-settled")
	print("CAPTURE COMPLETE flowers=",completed_flowers," rings=",completed_rings," human=",user_inputs," synthetic=",synthetic_assists)
	get_tree().quit(0 if stage==6 and completed_flowers==56 else 1)
