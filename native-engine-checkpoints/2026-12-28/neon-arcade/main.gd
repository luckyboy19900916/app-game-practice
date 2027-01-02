extends Node3D
## Original free claw-machine story, rebuilt in native 3D. Motion is the
## sole authority for the cabinet's real pick/hold/fall/return/out logic.
const KINDS=["star","octo","dino"]
const WANTS=["一颗星星","一只章鱼","一只恐龙"]
const NAMES=["小狐狸","小老鼠","小兔子"]
const CHAPTERS=[0,1,2,3]
const Y=.16
const STAND=Vector3(.00,Y,2.74)
const FLAP=Vector3(.87,.38,2.25)
const RESTS=[Vector3(-2.25,Y,2.50),Vector3(-2.80,Y,2.75),Vector3(-1.75,Y,2.80)]
const STARTS=[Vector3(-5.2,0,2.6),Vector3(-3.2,0,5.8),Vector3(3.3,0,-5.4)]
const FINAL_POS=[Vector3(.62,Y,2.72),Vector3(-.08,Y,2.80),Vector3(-.95,Y,2.95),Vector3(-.60,Y,2.62),Vector3(1.12,Y,2.92),Vector3(-1.40,Y,1.7)]
const NO_POINTER=-99

var env
var props
var cast
var motion
var camera:Camera3D
var stage:=0
var chapter_start:=0
var phase:="cover"
var phase_elapsed:=0.0
var clock:=0.0
var ready_age:=0.0
var transition:=true
var cover:=true
var finished:=false
var reduced_motion:=false
var automatic:=false
var accepted_count:=0
var story_accepted_count:=0
var human_count:=0
var synthetic_count:=0
var rejected_count:=0
var aim_count:=0
var drop_count:=0
var gift_indices:Array[int]=[-1,-1,-1]
var gifted:=PackedByteArray([0,0,0])
var gift_flight_index:=-1
var gift_from:=FLAP
var rain_strength:=1.0
var home_reveal:=0.0
var celebrate:=0.0
var last_machine_state:=""
var feedback:=""
var feedback_until:=-1.0
var actors:Array[Node3D]=[]
var face_targets:Array[Node3D]=[]
var gift_mounts:Array[Node3D]=[]
var actor_walk:Array[float]=[0.,0.,0.,0.,0.,0.]
var expressions:Array[float]=[0.,0.,0.,0.,0.,0.]
var actor_paths:Array=[]
var pointer_id:=NO_POINTER
var pointer_down:=Vector2.ZERO
var pointer_last:=Vector2.ZERO
var pointer_moved:=0.0
var pointer_aimed:=false
var cam_initialized:=false
var overlay:Control
var title:Label
var title_sub:Label
var status:Label
var want:Label
var want_badge:WantBadge
var want_card:Panel
var hud_near_previous:=false
var heading:Label
var caption:Label
var help:Label
var primary:Button
var replay:Button
var options:Button
var drawer:PanelContainer
var chapter_menu:OptionButton
var mute_switch:CheckButton
var motion_switch:CheckButton
var story_box:VBoxContainer
var action_box:VBoxContainer
var marker:Marker
var marker_pick_clock:=-1.0
var marker_pick_stage:=-1
var marker_pick_pixel:=Vector2.ZERO
var marker_pick_local:=Vector3.ZERO
var marker_pick_valid:=false
var acceptance_light:OmniLight3D
var home_hearts:Array[MeshInstance3D]=[]
var home_heart_materials:Array[StandardMaterial3D]=[]
var rain_audio:AudioStreamPlayer
var fx_audio:AudioStreamPlayer
var audio_started:=false
var test_failures:Array[String]=[]

class Marker extends Control:
	var active:=false
	var pulse:=0.0
	var radius:=24.0
	var story_corners:=PackedVector2Array()
	func story_paths()->Array[PackedVector2Array]:
		var result:Array[PackedVector2Array]=[]
		if story_corners.size()!=4:return result
		for i in range(4):
			var p:=story_corners[i]
			var a:=story_corners[(i+3)%4]-p
			var b:=story_corners[(i+1)%4]-p
			var arm:=clampf(minf(a.length(),b.length())*.21,9.,17.)
			result.append(PackedVector2Array([p+a.normalized()*arm,p,p+b.normalized()*arm]))
		return result
	func _draw()->void:
		if not active:return
		if story_corners.size()==4:
			for path in story_paths():
				draw_polyline(path,Color(.05,.07,.14,.84),4.,true)
				draw_polyline(path,Color("#ffe8ac"),2.2,true)
			return
		var r:=radius+2.0*pulse
		for a in [-PI*.92,PI*.08]:
			draw_arc(Vector2.ZERO,r,a,a+PI*.70,40,Color(.05,.07,.14,.88),5,true)
			draw_arc(Vector2.ZERO,r,a,a+PI*.70,40,Color("#ffe8ac"),2.3,true)

class WantBadge extends Control:
	var kind:=0
	func _draw()->void:
		var center:=Vector2(22,22)
		draw_circle(center,21.0,Color(.085,.055,.155,.92))
		draw_arc(center,20.0,0.,TAU,40,Color("#c785b7"),1.3,true)
		match kind:
			0:
				var poly:=PackedVector2Array()
				for i in range(10):
					var a:=float(i)*PI/5.-PI/2.
					poly.append(center+Vector2(cos(a),sin(a))*(15.0 if i%2==0 else 7.0))
				draw_colored_polygon(poly,Color("#ffe06e"))
			1:
				draw_circle(center+Vector2(0,-3),11,Color("#b995ec"))
				for i in range(5):draw_circle(center+Vector2((i-2)*5.5,8),4.1,Color("#b995ec"))
			2:
				draw_colored_polygon(PackedVector2Array([center+Vector2(-16,8),center+Vector2(-6,0),center+Vector2(-2,-10),center+Vector2(7,-14),center+Vector2(15,-7),center+Vector2(8,4),center+Vector2(6,12),center+Vector2(-6,12)]),Color("#83cf91"))
				draw_circle(center+Vector2(11,-9),1.7,Color("#243e49"))
		if kind!=2:
			draw_circle(center+Vector2(-4,-2),1.5,Color("#42304d"))
			draw_circle(center+Vector2(4,-2),1.5,Color("#42304d"))
			draw_arc(center+Vector2(0,1),3.1,0.,PI,10,Color("#42304d"),1.2,true)

func _ready()->void:
	env=load("res://environment.gd").new()
	add_child(env)
	props=load("res://props.gd").new()
	add_child(props)
	cast=load("res://cast.gd").new()
	add_child(cast)
	actors.assign([cast.keeper,cast.fox,cast.mouse,cast.rabbit,cast.kitten,cast.player])
	face_targets.assign([cast.keeper_target,cast.fox_target,cast.mouse_target,cast.rabbit_target,cast.kitten_target,cast.player_target])
	gift_mounts.assign([cast.fox_gift_mount,cast.mouse_hat_mount,cast.rabbit_gift_mount])
	motion=load("res://motion.gd").new()
	add_child(motion)
	motion.setup(props.toy_roots)
	camera=Camera3D.new()
	camera.near=.05
	camera.far=160.0
	camera.fov=30.0
	add_child(camera)
	camera.make_current()
	env.set_reflection_camera(camera)
	_build_hud()
	_build_audio()
	_build_acceptance_fx()
	_restart(0,true)
	var args:=OS.get_cmdline_user_args()
	automatic=args.has("--auto")
	if args.has("--verify"):
		set_process(false)
		call_deferred("_verify")
	elif args.has("--capture"):
		set_process(false)
		call_deferred("_capture")

func _ease(x:float)->float:
	var t:=clampf(x,0.,1.)
	return t*t*(3.-2.*t)

func _enter_phase(next:String)->void:
	phase=next
	phase_elapsed=0.0
	ready_age=0.0
	transition=next!="ready" and next!="ended"
	print("NEON_PHASE stage=",stage," phase=",phase," out=",motion.out_mask)

func _restart(at:int=0,show_cover:bool=false)->void:
	_cancel_pointer()
	chapter_start=clampi(at,0,3)
	stage=chapter_start
	clock=0.; phase_elapsed=0.; ready_age=0.
	cover=show_cover; finished=false
	accepted_count=0;story_accepted_count=0;human_count=0;synthetic_count=0;rejected_count=0;aim_count=0;drop_count=0
	gift_indices=[-1,-1,-1]
	gifted=PackedByteArray([0,0,0])
	gift_flight_index=-1
	rain_strength=1.;home_reveal=0.;celebrate=0.
	last_machine_state="";feedback="";feedback_until=-1.
	marker_pick_clock=-1.;marker_pick_stage=-1;marker_pick_valid=false
	if is_instance_valid(acceptance_light):acceptance_light.light_energy=0.
	for h in home_hearts:h.visible=false
	actor_paths=[]
	for i in range(6):
		actor_paths.append({})
		actor_walk[i]=0.
		expressions[i]=0.
		actors[i].visible=i in [0,4,5]
		actors[i].global_rotation=Vector3.ZERO
	for i in range(3):
		actors[i+1].global_position=STARTS[i]
		if i<chapter_start:
			actors[i+1].visible=true
			actors[i+1].global_position=RESTS[i]
			gift_indices[i]=i
			gifted[i]=1
			expressions[i+1]=.7
	actors[0].global_position=Vector3(-.95,Y,1.35)
	actors[0].rotation.y=.24
	actors[4].global_position=props.box_anchor.global_position
	actors[4].rotation.y=.25
	actors[5].global_position=Vector3(-1.68,Y,1.10)
	actors[5].rotation.y=.38
	cast.clear_focus()
	motion.reset(chapter_start)
	cam_initialized=false
	_enter_phase("cover" if cover else "arrival")
	if not cover:_start_chapter()
	_sync_scene()
	_update_camera(0.,true)
	_update_hud()

func _begin_cover()->void:
	_restart(0,true)

func _start_story(human:bool=false)->void:
	if human:_start_audio()
	if not cover:return
	cover=false
	_start_chapter()
	_update_hud()

func _start_chapter()->void:
	if stage<3:
		_enter_phase("arrival")
		_begin_arrival(stage)
	else:
		_enter_phase("kitten_intro")
		expressions[4]=0.

func _begin_arrival(round_i:int)->void:
	var actor:=round_i+1
	actors[actor].visible=true
	expressions[actor]=.28
	var points:Array[Vector3]=[]
	match round_i:
		0:points=[Vector3(-4.75,Y,2.58),Vector3(-2.4,Y,2.75),STAND]
		1:points=[Vector3(-2.9,0,3.6),Vector3(-2.6,Y,3.0),Vector3(-1.4,Y,2.85),STAND]
		2:points=[Vector3(3.3,Y,-4.8),Vector3(3.3,Y,1.5),Vector3(2.35,Y,1.9),Vector3(2.30,Y,2.85),STAND]
	_move(actor,points,2.15)

func _move(index:int,points:Array[Vector3],speed:float=1.8)->void:
	var all:Array[Vector3]=[actors[index].global_position]
	all.append_array(points)
	var lengths:Array[float]=[]
	var total:=0.
	for i in range(all.size()-1):
		var leng:=maxf(.001,all[i].distance_to(all[i+1]))
		lengths.append(leng);total+=leng
	actor_paths[index]={"points":all,"lengths":lengths,"total":total,"time":0.,"duration":maxf(.45,total/maxf(.3,speed))}

func _advance_paths(dt:float)->void:
	for i in range(6):
		var path:Dictionary=actor_paths[i]
		if path.is_empty():
			actor_walk[i]=move_toward(actor_walk[i],0.,dt*4.)
			continue
		var old:=actors[i].global_position
		path.time=minf(path.time+dt,path.duration)
		var u:float=path.time/path.duration
		var travel:float=path.total*_ease(u)
		var pts:Array=path.points
		var seg:=0
		for leng:float in path.lengths:
			if travel<=leng or seg>=path.lengths.size()-1:break
			travel-=leng;seg+=1
		var pos:Vector3=pts[seg].lerp(pts[seg+1],clampf(travel/path.lengths[seg],0.,1.))
		actors[i].global_position=pos
		var flat:=Vector2(pos.x-old.x,pos.z-old.z)
		var vel:=flat.length()/maxf(dt,.001)
		if flat.length()>.001:
			var yaw:=atan2(flat.x,flat.y)
			actors[i].rotation.y=lerp_angle(actors[i].rotation.y,yaw,1.-exp(-dt*7.0))
		actor_walk[i]=move_toward(actor_walk[i],clampf(vel/1.45,0.,1.),dt*5.)
		if u>=1.:
			actors[i].global_position=pts[-1]
			actor_paths[i]={}
		else:actor_paths[i]=path

func _face(index:int,target:Vector3,dt:float)->void:
	if not actor_paths[index].is_empty():return
	var off:Vector3=target-actors[index].global_position
	if Vector2(off.x,off.z).length()>.05:
		actors[index].rotation.y=lerp_angle(actors[index].rotation.y,atan2(off.x,off.z),1.-exp(-dt*4.))

func _audience_gaze(index:int,subject:Vector3,weight:float)->Vector3:
	# Actual actor-to-camera and actor-to-subject directions, blended before
	# turning. This preserves the friend looking toward the real mechanism
	# or their companion while showing a readable three-quarter face.
	var eye:=actors[index].global_position+Vector3.UP*.65
	var audience:Vector3=(camera.global_position-eye).normalized()
	var towards:Vector3=(subject-eye).normalized()
	return eye+audience.lerp(towards,clampf(weight,0.,1.)).normalized()*3.

func _ready_for_input()->bool:
	if cover or finished or transition or phase!="ready" or ready_age<.24:return false
	return motion.input_ready and motion.is_idle() if stage<3 else stage<5

func _target()->Vector3:
	if stage<3:return _toy_target(clampi(stage,0,2))
	if stage==3:return cast.kitten_target.global_position
	if stage==4:return cast.keeper_target.global_position
	return Vector3(0,1.1,2.7)

func _toy_target(index:int)->Vector3:
	return props.toy_roots[index].global_position+Vector3.UP*.16

func _mark_feedback(text_value:String)->void:
	feedback=text_value
	feedback_until=clock+2.2

func _note_source(source:String)->void:
	if source in ["verify","capture","test","auto","benchmark"]:synthetic_count+=1
	else:human_count+=1

func _drop(source:String="button")->bool:
	if not _ready_for_input() or stage>=3:
		rejected_count+=1;return false
	if not motion.drop():
		rejected_count+=1;return false
	drop_count+=1
	_note_source(source)
	if source not in ["verify","capture","test","auto","benchmark"]:_start_audio()
	print("NEON_DROP stage=",stage," aim=",motion.target_xz)
	return true

func _accept_story(source:String)->bool:
	if not _ready_for_input() or stage<3 or stage>4:
		rejected_count+=1;return false
	if source not in ["verify","capture","test","auto","benchmark"]:_start_audio()
	_note_source(source)
	accepted_count+=1
	story_accepted_count+=1
	if stage==3:
		expressions[4]=.9
		_enter_phase("kitten_wake")
	else:
		expressions[0]=.9;expressions[4]=.8
		_enter_phase("home")
		stage=5
		_move(0,[Vector3(-.60,Y,2.0),Vector3(.10,Y,2.75),Vector3(1.95,Y,2.85)],1.8)
		_play_fx()
	print("NEON_STORY stage=",stage," accepted=",accepted_count)
	return true

func _new_ready()->void:
	_enter_phase("ready")
	if stage<3:
		motion.set_round(KINDS[stage],stage==1)
		expressions[stage+1]=.45

func _on_prize()->void:
	var i:int=motion.take_prize()
	if i<0:return
	gift_indices[stage]=i
	gift_flight_index=i
	gift_from=motion.toy_positions[i]
	expressions[stage+1]=1.
	accepted_count+=1
	_enter_phase("gift")
	_play_fx()
	print("NEON_PRIZE stage=",stage," toy=",i," out=",motion.out_mask," accepted=",accepted_count)

func _advance_story(dt:float)->void:
	phase_elapsed+=dt
	match phase:
		"arrival":
			if actor_paths[stage+1].is_empty() and phase_elapsed>=2.4:
				_enter_phase("wish")
		"wish":
			if phase_elapsed>=1.05:
				_new_ready()
		"ready":
			ready_age+=dt
			if stage<3 and motion.round_success:
				_on_prize()
		"gift":
			if phase_elapsed>=1.00 and gift_flight_index>=0:
				gifted[stage]=1
				gift_flight_index=-1
				_enter_phase("delight")
		"delight":
			if phase_elapsed>=1.6:
				var prev:=stage
				_move(prev+1,[Vector3(-1.02,Y,2.86),RESTS[prev]],1.65)
				stage+=1
				if stage<3:
					_enter_phase("arrival")
					_begin_arrival(stage)
				else:
					_enter_phase("kitten_intro")
		"kitten_intro":
			if phase_elapsed>=1.6:_new_ready()
		"kitten_wake":
			if phase_elapsed>=2.2:
				stage=4
				_enter_phase("keeper_intro")
		"keeper_intro":
			if phase_elapsed>=.9:_new_ready()
		"home":
			home_reveal=move_toward(home_reveal,1.,dt*.7)
			if actor_paths[0].is_empty() and phase_elapsed>=2.2 and actor_paths[4].is_empty() and actors[4].global_position.distance_to(Vector3(2.42,Y,2.95))>.10:
				_move(4,[Vector3(2.75,.49,2.55),Vector3(2.75,Y,2.90),Vector3(2.42,Y,2.95)],1.1)
			if phase_elapsed>=4.8 and actor_paths[0].is_empty() and actor_paths[4].is_empty():
				_enter_phase("home_hold")
		"home_hold":
			if phase_elapsed>=1.4:
				_enter_phase("clearing")
				# Distinct small lanes prevent the three friends walking across
				# one another, while the keeper and kitten arrive as a family.
				_move(0,[FINAL_POS[0]],1.1)
				_move(1,[Vector3(-1.80,Y,2.12),Vector3(-.35,Y,2.10),FINAL_POS[1]],1.18)
				_move(2,[Vector3(-2.20,Y,2.95),FINAL_POS[2]],1.1)
				_move(3,[Vector3(-1.35,Y,2.67),FINAL_POS[3]],1.1)
				_move(4,[FINAL_POS[4]],1.08)
				_move(5,[FINAL_POS[5]],1.1)
		"clearing":
			rain_strength=move_toward(rain_strength,0.,dt*.38)
			celebrate=move_toward(celebrate,1.,dt*.45)
			if phase_elapsed>=3.7 and rain_strength<=.01:
				_enter_phase("final_hold")
				for i in range(6):expressions[i]=1.
		"final_hold":
			if phase_elapsed>=3.3:
				finished=true
				_enter_phase("ended")
		"ended":
			pass

func _sync_scene()->void:
	props.apply_motion(motion)
	props.set_shelter(home_reveal)
	if cast.has_method("set_kitten_box_pose"):
		var inside:=1. if stage<=4 or cover else 0.
		if stage==5 and phase=="home" and actors[4].global_position.distance_to(props.box_anchor.global_position)<.10 and actor_paths[4].is_empty():
			inside=clampf(actors[0].global_position.distance_to(Vector3(1.95,Y,2.85))/.48,0.,1.)
		cast.set_kitten_box_pose(inside)
	if not cover and stage<3:
		var desired:Vector3=props.toy_roots[stage].global_position+Vector3.UP*.15
		if motion.held_index>=0:desired=motion.toy_positions[motion.held_index]+Vector3.UP*.17
		var focus_weight:=.62 if not motion.is_idle() else .23+.07*sin(clock*1.4)
		cast.set_focus(stage+1,_audience_gaze(stage+1,desired,focus_weight))
		cast.set_focus(0,_audience_gaze(0,face_targets[stage+1].global_position,.42))
	elif not cover and stage>=3 and stage<=5 and rain_strength>.03:
		cast.set_focus(0,_audience_gaze(0,face_targets[4].global_position,.58 if phase=="home_hold" else .43))
		cast.set_focus(4,_audience_gaze(4,face_targets[0].global_position,.54 if phase=="home_hold" else .29))
	elif stage>=5:
		for i in range(6):cast.set_focus(i,Vector3(.5,1.2,5.0))
	if cast.has_method("set_home_relax_clock"):
		cast.set_home_relax_clock(phase_elapsed if phase=="home_hold" else -1.)
	cast.animate(clock,stage,actor_walk,expressions,gifted,home_reveal*rain_strength,reduced_motion)
	# Only the already delivered physical toy leaves the machine authority.
	# Its real mesh flies from the outlet, then follows an actual hand/hat anchor.
	for i in range(3):
		if not bool(gifted[i]):continue
		var idx:int=gift_indices[i]
		if idx<0:continue
		var root_node:Node3D=props.toy_roots[idx]
		var mount:Node3D=gift_mounts[i]
		root_node.global_transform=mount.global_transform
		root_node.scale=Vector3.ONE*(1.10 if i==1 else .90)
		root_node.visible=true
	if gift_flight_index>=0 and stage<3:
		var root_node:Node3D=props.toy_roots[gift_flight_index]
		var mount:Node3D=gift_mounts[stage]
		var u:=_ease(phase_elapsed/.95)
		root_node.global_position=gift_from.lerp(mount.global_position,u)+Vector3.UP*sin(PI*u)*(.16 if reduced_motion else .54)
		root_node.global_rotation=Vector3(0,lerp_angle(0.,mount.global_rotation.y,u),0)
		root_node.scale=Vector3.ONE*lerpf(1.,1.10 if stage==1 else .90,u)
		root_node.visible=true
	env.animate(clock,stage,rain_strength,celebrate,reduced_motion)

func _reaction_machine()->void:
	var st:String=motion.state
	if st==last_machine_state:return
	last_machine_state=st
	if st in ["wrong","no","return","back"]:
		_mark_feedback("不是朋友想要的，轻轻放回去。")
		if stage<3:expressions[stage+1]=-.45
	elif st in ["slip","oops"]:
		_mark_feedback("哎呀，滑下来了。再试一次！")
		if stage<3:expressions[stage+1]=-.30
	elif st=="miss":
		_mark_feedback("没夹住，移动一点再试。")
		if stage<3:expressions[stage+1]=-.25
	elif st=="rest":
		if stage<3:expressions[stage+1]=.48
	if st in ["shut","slip","miss","won","open"]:_play_fx()

func _advance(dt:float)->void:
	dt=clampf(dt,0.,.10)
	clock+=dt
	_advance_paths(dt)
	motion.advance(dt,reduced_motion)
	_reaction_machine()
	if not cover:
		_advance_story(dt)
		if stage<3:
			var subject:Vector3=props.toy_roots[stage].global_position
			var weight:=.36 if not motion.is_idle() else .18
			_face(stage+1,_audience_gaze(stage+1,subject,weight),dt)
		if stage==3:_face(4,_audience_gaze(4,actors[0].global_position,.11),dt)
		elif stage==4:_face(0,_audience_gaze(0,actors[4].global_position,.30),dt)
		elif stage==5:
			_face(0,_audience_gaze(0,actors[4].global_position,.34 if rain_strength>.1 else 0.),dt)
			_face(4,_audience_gaze(4,actors[0].global_position,.30 if rain_strength>.1 else 0.),dt)
		if automatic and _ready_for_input() and ready_age>1.4:
			if stage<3:
				motion.aim_at(Vector2(_toy_target(stage).x,_toy_target(stage).z))
				_drop("auto")
			else:_accept_story("auto")
	elif automatic and clock>2.5:_start_story(false)
	for i in range(3):
		if bool(gifted[i]) and not (stage==i and phase=="gift") and actor_paths[i+1].is_empty():
			_face(i+1,Vector3(.7,1.,5.),dt)
	_sync_scene()
	_update_camera(dt)
	_update_acceptance_fx(dt)
	_update_hud()
	if audio_started and is_instance_valid(rain_audio):
		rain_audio.volume_db=lerpf(-70.,-28.,rain_strength)

func _process(dt:float)->void:
	_advance(minf(dt,.05))

func _camera_fit(points:Array[Vector3],look:Vector3,basis:Basis,dist:float,ht:float,aspect:float,limit_x:float=.82,limit_y:float=.80)->float:
	for point in points:
		var q:=basis.transposed()*(point-look)
		dist=maxf(dist,maxf(q.z+absf(q.x)/maxf(.01,ht*aspect*limit_x),q.z+absf(q.y)/maxf(.01,ht*limit_y)))
	return dist

func _actor_frame(index:int,h:float,half_width:float)->Array[Vector3]:
	var pts:Array[Vector3]=[]
	var origin:=actors[index].global_position
	for x in [-half_width,half_width]:
		for y in [0.,h]:
			for z in [-half_width,half_width]:pts.append(origin+Vector3(x,y,z))
	return pts

func _update_camera(dt:float,snap:bool=false)->void:
	if pointer_id!=NO_POINTER and not snap:return
	var sz:=get_viewport().get_visible_rect().size
	var aspect:=maxf(.35,sz.x/maxf(1.,sz.y))
	var look:=Vector3(-.15,2.20,.50)
	var yaw:=.58
	var pitch:=.46
	var span:=14.6
	var fov:=24.
	var broad:=cover
	var fit_points:Array[Vector3]=[]
	if not cover:
		if stage<3:
			if phase in ["ready"]:
				look=Vector3(1.10,1.55,1.50)
				yaw=[.33,.49,.25][stage];pitch=.38 if stage==1 else .34;span=3.72;fov=28.
				for x in [.34,2.16]:
					for y in [.12,3.18]:
						for z in [.70,2.36]:
							fit_points.append(Vector3(x,y,z))
			elif phase in ["arrival","wish"]:
				var p:=actors[stage+1].global_position
				look=p.lerp(Vector3(.7,1.10,2.1),.35)+Vector3.UP*.52
				yaw=.43;pitch=.37;span=4.8;fov=31.
				fit_points=[p+Vector3.UP*.75,Vector3(1.25,1.5,1.45)]
			else:
				look=Vector3(.48,.95,2.30);yaw=.37;pitch=.28;span=3.55;fov=30.
				fit_points=[actors[stage+1].global_position+Vector3.UP*.70,props.outlet.global_position,props.toy_roots[maxi(0,gift_flight_index)].global_position]
		elif stage==3:
			look=Vector3(2.50,.87,2.36);yaw=.35;pitch=.30;span=2.70;fov=29.
			fit_points=[face_targets[4].global_position]
		elif stage==4:
			# Both the person who can help and the little cat really beside
			# the cabinet are in the same purposeful two-subject frame.
			look=Vector3(.78,1.00,1.90);yaw=.30;pitch=.33;span=4.38;fov=30.
			fit_points=_actor_frame(0,1.33,.34)
			fit_points.append_array(_actor_frame(4,.94,.28))
		elif phase in ["home","home_hold"]:
			look=Vector3(2.00,1.10,2.58);yaw=.21;pitch=.32;span=3.70;fov=30.
			fit_points=_actor_frame(0,1.35,.34)
			fit_points.append_array(_actor_frame(4,.94,.28))
			if phase=="home_hold":
				# A close side-triangle, the physical umbrella still overhead
				# and a strip of rain-silver road below the two readable faces.
				look=Vector3(1.30,1.10,2.55);yaw=.16;pitch=.36;span=4.65;fov=30.
				fit_points.append_array(_actor_frame(0,1.89,.68))
		elif phase in ["clearing","final_hold"]:
			look=Vector3(.0,1.25,2.3);yaw=.39;pitch=.37;span=5.45;fov=30.
			for actor in actors:fit_points.append(actor.global_position+Vector3.UP*.65)
			if phase=="final_hold":
				# Let the street breathe back out after the actual group arrives.
				# Replay appears only after the broad final camera has settled.
				var wide:=_ease((phase_elapsed-.65)/1.80)
				look=look.lerp(Vector3(-.15,2.34,.50),wide)
				yaw=lerpf(yaw,.58,wide);pitch=lerpf(pitch,.46,wide);span=lerpf(span,14.6,wide);fov=lerpf(fov,24.,wide)
				broad=wide>.97
		elif phase=="ended":
			look.y=2.34
			broad=true
	if broad:
		for x in [-5.06,5.06]:
			for z in [-5.06,6.524]:fit_points.append(Vector3(x,-1.105,z))
		for x in [-4.3,2.60]:
			for z in [-4.3,.60]:fit_points.append(Vector3(x,7.1,z))
		# Actual water-tower apex rectangle, rabbit ear tips and antenna.
		for x in [-3.58,-2.22]:
			for z in [-3.60,-2.24]:fit_points.append(Vector3(x,8.824,z))
		fit_points.append(Vector3(.48,8.736,-3.59))
		fit_points.append(Vector3(.47,8.35,0.))
		fit_points.append(Vector3(1.23,8.35,0.))
	if aspect<1.0:
		var width:=10.5 if broad else (3.20 if stage<3 and phase=="ready" else 3.65)
		span=maxf(span,width/aspect)
		look.x+=.12
	var ht:=tan(deg_to_rad(fov)*.5)
	var dir:=Vector3(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch))
	var basis:=Basis.looking_at(-dir)
	var dist:=span/(2.*ht)
	dist=_camera_fit(fit_points,look,basis,dist,ht,aspect,.88 if broad else .78,(.92 if cover else .95) if broad else .79)
	if _ready_for_input():
		dist=_camera_fit([_target()],look,basis,dist,ht,aspect,.68,.62)
	var mat:=Transform3D(basis,look+dir*dist)
	var a:=1.0 if snap or not cam_initialized else 1.-exp(-dt*(3.6 if reduced_motion else 4.4))
	cam_initialized=true
	camera.global_transform=camera.global_transform.interpolate_with(mat,a)
	camera.fov=lerpf(camera.fov,fov,a)

func _ray_sphere(pixel:Vector2,center:Vector3,radius:float)->bool:
	# Actual world-space intersection with a three-dimensional interaction
	# volume. This does not fall back to an arbitrary screen-radius hotspot.
	var origin:=camera.project_ray_origin(pixel)
	var direction:=camera.project_ray_normal(pixel).normalized()
	var v:=center-origin
	var t:=v.dot(direction)
	return t>0. and (v-direction*t).length_squared()<=radius*radius

func _pick_story(pixel:Vector2)->bool:
	if stage<3 or stage>4:return false
	var center:=_target()
	return _ray_sphere(pixel,center,.34 if stage==3 else .43)

func _over_ui(p:Vector2)->bool:
	if drawer.visible and drawer.get_global_rect().has_point(p):return true
	for c in [options,primary,replay]:
		if c.is_visible_in_tree() and c.get_global_rect().has_point(p):return true
	return false

func _aim(pixel:Vector2)->bool:
	if stage>=3 or not _ready_for_input():return false
	var ok:bool=motion.aim_from_screen(camera,pixel)
	if ok:aim_count+=1
	return ok

func _pointer_begin(id:int,p:Vector2)->void:
	if _over_ui(p):return
	if pointer_id!=NO_POINTER:
		_cancel_pointer()
		return
	pointer_id=id
	pointer_down=p;pointer_last=p;pointer_moved=0.;pointer_aimed=false
	if not cover and stage<3 and _ready_for_input() and not _ray_sphere(p,props.button_target.global_position,.13):
		pointer_aimed=_aim(p)

func _pointer_move(id:int,p:Vector2)->void:
	if pointer_id!=id:return
	pointer_moved=maxf(pointer_moved,p.distance_to(pointer_down))
	pointer_last=p
	if stage<3 and not cover and _ready_for_input() and pointer_moved>3.0:
		pointer_aimed=_aim(p) or pointer_aimed

func _pointer_end(id:int,p:Vector2,canceled:bool=false,source:String="pointer")->bool:
	if pointer_id!=id:return false
	var moved:=maxf(pointer_moved,p.distance_to(pointer_down))
	pointer_id=NO_POINTER
	if canceled or _over_ui(p):return false
	if cover:
		if moved<26.:_start_story(true);return true
		return false
	if finished:
		return false
	if stage<3:
		if moved<22. and _ready_for_input() and _ray_sphere(p,props.button_target.global_position,.13):
			return _drop(source)
		return pointer_aimed
	if moved<24. and _pick_story(p):return _accept_story(source)
	rejected_count+=1
	_mark_feedback("点亮起的位置，和它说句话。")
	return false

func _cancel_pointer()->void:
	pointer_id=NO_POINTER
	pointer_moved=0.
	pointer_aimed=false

func _notification(what:int)->void:
	if what==NOTIFICATION_APPLICATION_FOCUS_OUT:_cancel_pointer()

func _primary()->void:
	if cover:_start_story(true)
	elif finished:_restart(0)
	elif stage<3:_drop("button")
	else:_accept_story("button")

func _unhandled_input(event:InputEvent)->void:
	if event is InputEventMouseButton and event.button_index==MOUSE_BUTTON_LEFT:
		if event.pressed:_pointer_begin(-2,event.position)
		else:_pointer_end(-2,event.position,false,"mouse")
	elif event is InputEventMouseMotion and pointer_id==-2:
		_pointer_move(-2,event.position)
	elif event is InputEventScreenTouch:
		if event.pressed:_pointer_begin(event.index,event.position)
		else:_pointer_end(event.index,event.position,event.canceled,"touch")
	elif event is InputEventScreenDrag:
		_pointer_move(event.index,event.position)
	elif event is InputEventKey and event.pressed:
		var direction:=Vector2.ZERO
		match event.keycode:
			KEY_LEFT,KEY_A:
				direction.x=-1.
			KEY_RIGHT,KEY_D:
				direction.x=1.
			KEY_UP,KEY_W:
				direction.y=-1.
			KEY_DOWN,KEY_S:
				direction.y=1.
		if direction.length_squared()>.1 and _ready_for_input() and stage<3:
			if motion.nudge(direction,.11):aim_count+=1
			get_viewport().set_input_as_handled()
		elif not event.echo:
			match event.keycode:
				KEY_SPACE,KEY_ENTER,KEY_KP_ENTER:
					if cover:_start_story(true)
					elif finished:_restart(0)
					elif stage<3:_drop("keyboard")
					else:_accept_story("keyboard")
					get_viewport().set_input_as_handled()
				KEY_R:_restart(0);get_viewport().set_input_as_handled()
				KEY_M:mute_switch.button_pressed=not mute_switch.button_pressed;get_viewport().set_input_as_handled()
				KEY_TAB:
					if get_viewport().gui_get_focus_owner()==null:
						options.grab_focus()
						get_viewport().set_input_as_handled()
				KEY_ESCAPE:
					_show_options(not drawer.visible)
					get_viewport().set_input_as_handled()

func _label(content:String,px:int,color:Color)->Label:
	var l:=Label.new()
	l.text=content
	l.add_theme_font_size_override("font_size",px)
	l.add_theme_color_override("font_color",color)
	l.add_theme_color_override("font_outline_color",Color(.025,.025,.07,.94))
	l.add_theme_constant_override("outline_size",4)
	l.mouse_filter=Control.MOUSE_FILTER_IGNORE
	return l

func _style(bg:Color,border:Color,r:int=12)->StyleBoxFlat:
	var box:=StyleBoxFlat.new()
	box.bg_color=bg;box.border_color=border
	box.set_border_width_all(1)
	box.set_corner_radius_all(r)
	box.content_margin_left=16;box.content_margin_right=16
	box.content_margin_top=8;box.content_margin_bottom=8
	return box

func _button(content:String,bright:bool=false)->Button:
	var b:=Button.new()
	b.text=content
	b.custom_minimum_size=Vector2(92,44)
	var bg:=Color("#a94c87") if bright else Color(.10,.08,.19,.90)
	var border:=Color("#ffbfdd") if bright else Color("#a67fb9")
	b.add_theme_stylebox_override("normal",_style(bg,border))
	b.add_theme_stylebox_override("hover",_style(bg.lightened(.16),border))
	b.add_theme_stylebox_override("pressed",_style(bg.darkened(.12),Color("#fff0c6")))
	b.add_theme_stylebox_override("focus",_style(Color(0,0,0,0),Color("#ffdf94")))
	b.add_theme_stylebox_override("disabled",_style(bg.darkened(.35),border.darkened(.4)))
	for k in ["font_color","font_pressed_color","font_hover_color","font_focus_color"]:b.add_theme_color_override(k,Color("#fff3dd"))
	return b

func _build_hud()->void:
	var layer:=CanvasLayer.new()
	add_child(layer)
	overlay=Control.new()
	overlay.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	overlay.mouse_filter=Control.MOUSE_FILTER_IGNORE
	layer.add_child(overlay)
	var th:=Theme.new()
	var font:=SystemFont.new()
	font.font_names=PackedStringArray(["Microsoft YaHei UI","Microsoft YaHei","SimHei","Arial"])
	th.default_font=font
	th.default_font_size=15
	overlay.theme=th
	var serif:=SystemFont.new()
	serif.font_names=PackedStringArray(["KaiTi","STKaiti","SimSun","Microsoft YaHei UI"])
	title=_label("星光游戏厅",58,Color("#ffe5b3"))
	title.add_theme_font_override("font",serif)
	overlay.add_child(title)
	title_sub=_label("雨 夜 里 ， 有 一 盏 温 暖 的 灯",20,Color("#e7bddb"))
	overlay.add_child(title_sub)
	want_card=Panel.new()
	want_card.mouse_filter=Control.MOUSE_FILTER_IGNORE
	want_card.add_theme_stylebox_override("panel",_style(Color(.065,.045,.13,.88),Color(.48,.29,.52,.64),12))
	overlay.add_child(want_card)
	want_card.visible=false
	status=_label("0 / 3 玩偶 · 0 / 2 相遇",15,Color("#d6cbee"))
	overlay.add_child(status)
	want=_label("",26,Color("#ffefd1"))
	overlay.add_child(want)
	want_badge=WantBadge.new()
	want_badge.mouse_filter=Control.MOUSE_FILTER_IGNORE
	overlay.add_child(want_badge)
	story_box=VBoxContainer.new()
	story_box.mouse_filter=Control.MOUSE_FILTER_IGNORE
	overlay.add_child(story_box)
	heading=_label("",31,Color("#ffefd2"))
	heading.add_theme_font_override("font",serif)
	heading.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	story_box.add_child(heading)
	caption=_label("",17,Color("#e7e0f1"))
	caption.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	story_box.add_child(caption)
	action_box=VBoxContainer.new()
	action_box.mouse_filter=Control.MOUSE_FILTER_IGNORE
	overlay.add_child(action_box)
	help=_label("",13,Color("#e4ccea"))
	help.horizontal_alignment=HORIZONTAL_ALIGNMENT_RIGHT
	action_box.add_child(help)
	primary=_button("开始故事",true)
	primary.pressed.connect(_primary)
	action_box.add_child(primary)
	replay=_button("再看一遍",true)
	replay.pressed.connect(func():_restart(0))
	action_box.add_child(replay)
	options=_button("选项")
	options.pressed.connect(func():_show_options(not drawer.visible))
	overlay.add_child(options)
	drawer=PanelContainer.new()
	drawer.add_theme_stylebox_override("panel",_style(Color(.09,.06,.17,.96),Color("#ac81bd")))
	overlay.add_child(drawer)
	var stack:=VBoxContainer.new()
	stack.add_theme_constant_override("separation",10)
	drawer.add_child(stack)
	chapter_menu=OptionButton.new()
	for name_value in ["狐狸的星星","老鼠的章鱼","兔子的恐龙","箱里的猫咪"]:
		chapter_menu.add_item(name_value)
	chapter_menu.item_selected.connect(func(i):_restart(CHAPTERS[i]);_show_options(false))
	stack.add_child(chapter_menu)
	motion_switch=CheckButton.new()
	motion_switch.text="轻动效"
	motion_switch.toggled.connect(func(value):reduced_motion=value)
	stack.add_child(motion_switch)
	mute_switch=CheckButton.new()
	mute_switch.text="静音"
	mute_switch.toggled.connect(func(value):_mute(value))
	stack.add_child(mute_switch)
	var begin:=_button("从头再来")
	begin.pressed.connect(func():_restart(0);_show_options(false))
	stack.add_child(begin)
	drawer.visible=false
	marker=Marker.new()
	marker.mouse_filter=Control.MOUSE_FILTER_IGNORE
	overlay.add_child(marker)
	overlay.resized.connect(_layout_hud)
	_layout_hud()

func _show_options(value:bool)->void:
	_cancel_pointer()
	drawer.visible=value
	options.text="收起" if value else "选项"
	if value:chapter_menu.grab_focus()
	else:options.grab_focus()
	_update_hud()

func _layout_hud()->void:
	if not is_instance_valid(overlay):return
	var sz:=overlay.size
	if sz.x<1.:sz=get_viewport().get_visible_rect().size
	var narrow:=sz.x<sz.y
	var short:=sz.y<470.
	var pad:=18. if narrow else 32.
	title.position=Vector2(pad,sz.y-(235 if narrow else 146))
	title.add_theme_font_size_override("font_size",46 if narrow else 58)
	title_sub.position=Vector2(pad,sz.y-(170 if narrow else 71))
	title_sub.add_theme_font_size_override("font_size",15 if narrow else 19)
	var near_ui:=not cover and stage<3 and phase in ["wish","ready"] and not drawer.visible
	hud_near_previous=near_ui
	status.position=Vector2(pad,20.)
	want.position=Vector2(pad+52.,51.)
	want_badge.position=Vector2(pad,43.)
	want.add_theme_font_size_override("font_size",20 if narrow or short else 24)
	story_box.position=Vector2(pad,sz.y-(176 if narrow else 95))
	story_box.size=Vector2(sz.x-pad*2. if narrow else (minf(278.,sz.x*.34) if short else clampf(sz.x*.40,280.,490.)),88.)
	heading.add_theme_font_size_override("font_size",23 if narrow or short else 30)
	caption.add_theme_font_size_override("font_size",14 if narrow or short else 17)
	want_card.visible=near_ui
	if near_ui:
		# Wide framing leaves a real dark street-side strip on the right.
		# Compact vertical screens instead use the safe top-left band.
		var card_width:=202. if not narrow else minf(214.,sz.x-pad*2.)
		var x:=sz.x-pad-card_width if not narrow else pad
		var y:=71. if not narrow else 69.
		want_card.position=Vector2(x,y)
		want_card.size=Vector2(card_width,104.)
		status.position=Vector2(x+12.,y+9.)
		want_badge.position=Vector2(x+12.,y+42.)
		want.position=Vector2(x+61.,y+34.)
		want.add_theme_font_size_override("font_size",18 if short or narrow else 20)
		if not narrow and sz.x/sz.y>=1.50:
			# The octopus cabinet's real side vending panel is brighter and
			# projects farther right. Its feedback needs the inner dark strip.
			var inset:=42. if stage==1 else 4.
			story_box.position=Vector2(x+inset,y+116.)
			story_box.size=Vector2(card_width-inset-4.,112.)
			heading.add_theme_font_size_override("font_size",20 if short else (22 if stage==1 else 24))
			caption.add_theme_font_size_override("font_size",13 if short else 15)
	action_box.position=Vector2(sz.x-pad-176,sz.y-79)
	action_box.size=Vector2(176.,64.)
	options.position=Vector2(sz.x-pad-92,17.)
	drawer.position=Vector2(sz.x-pad-185,68.)

func _head_rect(index:int,center:Vector2)->Rect2:
	# The GLB head node itself has a mesh, as well as children (ears/eyes).
	# Conservatively project the actual visible complete head. Nothing
	# changes the physical story target or its existing world hit volume.
	var head:Node3D=cast.heads[index]
	var meshes:Array[Node]=head.find_children("*","MeshInstance3D",true,false)
	if head is MeshInstance3D:meshes.push_front(head)
	var mn:=Vector2(INF,INF)
	var mx:=Vector2(-INF,-INF)
	var count:=0
	for mesh in meshes:
		if not mesh.is_visible_in_tree() or mesh.mesh==null:continue
		var bb:AABB=mesh.get_aabb()
		for x in [0,1]:
			for y in [0,1]:
				for z in [0,1]:
					var w:Vector3=mesh.global_transform*(bb.position+Vector3(x,y,z)*bb.size)
					if camera.is_position_behind(w):continue
					var p:=camera.unproject_position(w)
					mn=mn.min(p);mx=mx.max(p);count+=1
	if count==0:
		mn=center-Vector2.ONE*29.
		mx=center+Vector2.ONE*29.
	return Rect2(mn,mx-mn)

func _head_cue(index:int,center:Vector2)->PackedVector2Array:
	var bounds:=_head_rect(index,center).grow(8.)
	return PackedVector2Array([bounds.position-center,Vector2(bounds.end.x,bounds.position.y)-center,bounds.end-center,Vector2(bounds.position.x,bounds.end.y)-center])

func _update_hud()->void:
	if not is_instance_valid(overlay):return
	title.visible=cover;title_sub.visible=cover
	status.visible=not cover
	var near_ui:=not cover and stage<3 and phase in ["wish","ready"] and not drawer.visible
	if near_ui!=hud_near_previous:_layout_hud()
	want.visible=near_ui
	want_card.visible=near_ui
	want_badge.visible=want.visible
	want_badge.kind=clampi(stage,0,2);want_badge.queue_redraw()
	story_box.visible=not cover
	var ready:=_ready_for_input()
	primary.visible=(cover or (phase=="ready" and stage<5)) and not drawer.visible
	primary.disabled=not cover and not ready
	replay.visible=finished and not drawer.visible
	help.visible=(cover or phase=="ready" or finished) and not drawer.visible
	if cover:
		primary.text="开始故事";help.text="点画面 · 空格"
	elif stage<3:
		primary.text="抓！" if motion.is_idle() else "正在抓取…"
		help.text="免费玩 · 拖爪／方向键"
	elif finished:help.text="也可按 R 重来"
	else:
		primary.text="唤醒小猫" if stage==3 else "叫店长"
		help.text="点亮的位置 · 空格"
	var gifts_done:=0
	for flag in gifted:gifts_done+=int(flag)
	status.text="%d / 3 玩偶 · %d / 2 相遇"%[gifts_done,story_accepted_count]
	if stage<3:
		want.text=NAMES[stage]+"想要"+String.chr(10)+WANTS[stage]
		match phase:
			"arrival":
				heading.text=NAMES[stage]+"来了"
				caption.text="外面在下雨，进来暖一暖。"
			"wish":
				heading.text="你能帮它吗？"
				caption.text="拖动爪子，对准喜欢的玩偶。"
			"ready":
				heading.text="再试一次" if stage==1 and clock<feedback_until and feedback.contains("滑") else "对准它，抓！"
				caption.text=feedback if clock<feedback_until else ("点或拖机舱中的玩偶，也可用方向键；按抓或空格。" if motion.is_idle() else "爪子正在工作，等它回来。")
			"gift","delight":
				heading.text=["给你，星星！","章鱼变成雨帽！","嗷呜，恐龙！"][stage]
				caption.text="有了喜欢的小伙伴，就不怕雨啦。"
			_:
				heading.text="星光游戏厅";caption.text="温暖的小小玩具。"
	elif stage==3:
		heading.text="箱子里还有谁？"
		caption.text="轻轻点小猫。它不要娃娃，它想要一个家。"
	elif stage==4:
		heading.text="快去叫店长"
		caption.text="请熊店长帮忙，给小猫一个温暖的家。"
	elif phase in ["home","home_hold"]:
		heading.text="来吧，这里就是你的家"
		caption.text="小猫再也不用躲在冷雨里。"
	elif phase in ["clearing","final_hold"]:
		heading.text="雨停了"
		caption.text="大家都找到了温暖的地方。"
	else:
		heading.text="晚安，星光游戏厅"
		caption.text="有一盏灯，一直为朋友亮着。"
	# Godot wrap minimum sizes can briefly retain the previous scene's
	# height. Keep the actual noninteractive caption container compact after
	# the current labels have reflowed into their new rail.
	if near_ui and overlay.size.x/maxf(1.,overlay.size.y)>=1.50:
		story_box.size.y=maxf(112.,heading.get_combined_minimum_size().y+caption.get_combined_minimum_size().y+8.)
	marker.active=false
	marker.story_corners=PackedVector2Array()
	if ready and not drawer.visible and not camera.is_position_behind(_target()):
		var pix:=camera.unproject_position(_target())
		if stage<3:
			# Cache a real ray/triangle hit in the prize's own local space,
			# not a stale 2D pixel. Reproject each frame while the lens eases.
			# Periodic optical revalidation handles any geometry occlusion.
			var root_node:Node3D=props.toy_roots[stage]
			if marker_pick_stage!=stage or clock>marker_pick_clock+.24:
				marker_pick_stage=stage
				marker_pick_clock=clock
				marker_pick_pixel=_toy_pixel(stage)
				var hit:Dictionary=motion.pick_details
				marker_pick_valid=marker_pick_pixel.x>=0. and hit.get("index",-1)==stage and hit.get("hit") is Vector3
				if marker_pick_valid:marker_pick_local=root_node.to_local(hit["hit"])
			if marker_pick_valid:
				pix=camera.unproject_position(root_node.to_global(marker_pick_local))
			else:pix=Vector2(-1000.,-1000.)
		marker.active=get_viewport().get_visible_rect().grow(-22.).has_point(pix) and not _over_ui(pix)
		marker.position=pix
		marker.radius=22.
		if stage>=3:marker.story_corners=_head_cue(4 if stage==3 else 0,pix)
	marker.pulse=0. if reduced_motion else sin(clock*2.2)
	marker.queue_redraw()

func _heart_mesh()->ArrayMesh:
	# Original simple geometric symbol; world-sized and never an overlay.
	var curve:=PackedVector3Array()
	for i in range(41):
		var t:=TAU*float(i)/40.
		var x:=16.*pow(sin(t),3.)
		var y:=13.*cos(t)-5.*cos(2.*t)-2.*cos(3.*t)-cos(4.*t)
		curve.append(Vector3(x*.00265,y*.00265,0.))
	var st:=SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in range(curve.size()-1):
		st.add_vertex(Vector3.ZERO)
		st.add_vertex(curve[i])
		st.add_vertex(curve[i+1])
	return st.commit()

func _build_acceptance_fx()->void:
	acceptance_light=OmniLight3D.new()
	acceptance_light.name="GentleWarmReunionBounce"
	acceptance_light.light_color=Color("#ffca9d")
	acceptance_light.light_energy=0.
	acceptance_light.light_specular=.045
	acceptance_light.omni_range=1.45
	acceptance_light.omni_attenuation=1.7
	acceptance_light.shadow_enabled=false
	acceptance_light.visible=false
	add_child(acceptance_light)
	var mesh:=_heart_mesh()
	for i in range(3):
		var fragment:=MeshInstance3D.new()
		fragment.name="TinyReunionHeart"+str(i)
		fragment.mesh=mesh
		fragment.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		var mat:=StandardMaterial3D.new()
		mat.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
		mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
		mat.cull_mode=BaseMaterial3D.CULL_DISABLED
		mat.billboard_mode=BaseMaterial3D.BILLBOARD_ENABLED
		mat.albedo_color=Color(.96,.65,.58,0.)
		fragment.material_override=mat
		fragment.visible=false
		add_child(fragment)
		home_hearts.append(fragment)
		home_heart_materials.append(mat)

func _fx_screen_rect(p:Vector3,radius:float)->Rect2:
	var center:=camera.unproject_position(p)
	var edge:=camera.unproject_position(p+(camera.global_basis.x+camera.global_basis.y)*radius)
	var half:=(edge-center).abs()
	return Rect2(center-half,half*2.)

func _update_acceptance_fx(dt:float)->void:
	if not is_instance_valid(acceptance_light):return
	for heart in home_hearts:heart.visible=false
	var active:=not cover and stage==5 and phase=="home_hold" and home_reveal>.95 and rain_strength>.1
	var energy:=.24*_ease(phase_elapsed/.34) if active else 0.
	acceptance_light.light_energy=move_toward(acceptance_light.light_energy,energy,maxf(.001,dt)*.76)
	acceptance_light.visible=acceptance_light.light_energy>.002
	if not acceptance_light.visible and not active:return
	var keeper_face:Vector3=cast.keeper_target.global_position
	var kitten_face:Vector3=cast.kitten_target.global_position
	var mid:Vector3=(keeper_face+kitten_face)*.5
	var front:Vector3=camera.global_position-mid
	front.y=0.
	front=front.normalized()
	# A faint localized warm bounce from the shop beneath the opened canopy,
	# visible only after the actual reunion. No flash or permanent fill.
	acceptance_light.global_position=mid+Vector3.UP*.33+front*.22
	if reduced_motion or not active:return
	var left:Vector3=camera.global_basis.x.normalized()
	var h0:=_head_rect(0,camera.unproject_position(keeper_face)).grow(5.)
	var h4:=_head_rect(4,camera.unproject_position(kitten_face)).grow(5.)
	var pole_start:=camera.unproject_position(cast.keeper_umbrella_mount.global_position)
	var canopy:Node3D=cast.joints["KeeperUmbrellaCanopy"]
	var pole_end:=camera.unproject_position(canopy.global_position)
	var pole:=Rect2(pole_start.min(pole_end),pole_start.max(pole_end)-pole_start.min(pole_end)).grow(6.)
	var anchors:Array[Vector3]=[keeper_face-left*.48+Vector3.UP*.06,kitten_face+left*.43+Vector3.UP*.07,kitten_face+left*.58+Vector3.UP*.20]
	for i in range(home_hearts.size()):
		var u:=clampf((phase_elapsed-float(i)*.12)/1.05,0.,1.)
		var alpha:=pow(maxf(0.,sin(PI*u)),1.3)*.56
		if alpha<.04:continue
		var p:Vector3=anchors[i]+Vector3.UP*(.18*u)+front*.06+left*(float(i-1)*u*.022)
		if camera.is_position_behind(p):continue
		var size:=lerpf(.76,1.,_ease(u))
		var outline:=_fx_screen_rect(p,.055*size).grow(2.)
		if h0.intersects(outline) or h4.intersects(outline) or pole.intersects(outline):continue
		if not get_viewport().get_visible_rect().grow(-13.).encloses(outline):continue
		var heart:=home_hearts[i]
		heart.global_position=p
		heart.scale=Vector3.ONE*size
		home_heart_materials[i].albedo_color=Color(.98,.67+float(i)*.035,.55+float(i)*.06,alpha)
		heart.visible=true

func _noise_stream(rain:bool)->AudioStreamWAV:
	var rate:=22050
	var length:=rate*2 if rain else 3500
	var stream:=AudioStreamWAV.new()
	stream.mix_rate=rate
	stream.format=AudioStreamWAV.FORMAT_16_BITS
	var data:=PackedByteArray()
	data.resize(length*2)
	var random:=RandomNumberGenerator.new();random.seed=27413 if rain else 8388
	var low:=0.
	for i in range(length):
		var white:=random.randf_range(-1.,1.)
		low=lerpf(low,white,.075 if rain else .30)
		var u:=float(i)/float(length)
		var fade:=1. if rain else exp(-u*8.)*minf(1.,u*45.)
		var sample:=int(clampf((low*.64+white*.14)*fade,-1.,1.)*32760.)
		data.encode_s16(i*2,sample)
	stream.data=data
	if rain:
		stream.loop_mode=AudioStreamWAV.LOOP_FORWARD
		stream.loop_begin=0;stream.loop_end=length
	return stream

func _build_audio()->void:
	rain_audio=AudioStreamPlayer.new();add_child(rain_audio)
	rain_audio.stream=_noise_stream(true);rain_audio.volume_db=-28.
	fx_audio=AudioStreamPlayer.new();add_child(fx_audio)
	fx_audio.stream=_noise_stream(false);fx_audio.volume_db=-21.

func _start_audio()->void:
	if audio_started:return
	audio_started=true
	if not mute_switch.button_pressed:rain_audio.play()

func _mute(value:bool)->void:
	if not is_instance_valid(rain_audio):return
	rain_audio.stream_paused=value
	fx_audio.stream_paused=value
	if not value and audio_started and not rain_audio.playing:rain_audio.play()

func _play_fx()->void:
	if audio_started and not mute_switch.button_pressed:fx_audio.play()

func _check(ok:bool,label:String)->void:
	if not ok:test_failures.append(label)
	print(("PASS " if ok else "FAIL ")+label)

func _run_to(condition:Callable,max_seconds:float=30.)->bool:
	for i in range(int(60.*max_seconds)):
		if condition.call():return true
		_advance(1./60.)
	return condition.call()

func _settle(seconds:float)->void:
	for i in range(int(seconds*60.)):_advance(1./60.)

func _toy_pixel(index:int)->Vector2:
	# A pixel is valid only if the actual world ray hits that mesh, including
	# occlusion by the other real toys. The center is not assumed selectable.
	var root_node:Node3D=props.toy_roots[index]
	var center:=_toy_target(index)
	var try_px:=camera.unproject_position(center)
	if motion.pick_toy(camera,try_px)==index:return try_px
	for h in [.10,.18,.25,.31,.05,.36]:
		for x in [0.,-.07,.07,-.12,.12]:
			for z in [0.,-.07,.07,-.12,.12]:
				var wp:=root_node.global_position+Vector3(x,h,z)
				if camera.is_position_behind(wp):continue
				try_px=camera.unproject_position(wp)
				if not _over_ui(try_px) and motion.pick_toy(camera,try_px)==index:return try_px
	return Vector2(-1000.,-1000.)

func _visible_goal()->bool:
	if not _ready_for_input():return false
	var pixel:=_toy_pixel(stage) if stage<3 else camera.unproject_position(_target())
	return get_viewport().get_visible_rect().grow(-21.).has_point(pixel) and not _over_ui(pixel) and (stage<3 or _pick_story(pixel))

func _aim_index(index:int)->bool:
	var p:=_toy_pixel(index)
	if p.x<0.:return false
	return _aim(p)

func _tap(p:Vector2,source:String="test")->bool:
	if cover:_start_story(source not in ["verify","capture","test","auto","benchmark"]);return true
	if _over_ui(p):return false
	if stage<3:
		if _ray_sphere(p,props.button_target.global_position,.13):return _drop(source)
		return _aim(p)
	if _pick_story(p):return _accept_story(source)
	return false

func _outcome()->String:
	if motion.attempts_log.is_empty():return ""
	return str(motion.attempts_log[-1].get("outcome",""))

func _verify()->void:
	_restart(0)
	_check(_run_to(func():return _ready_for_input(),20),"fox arrived and true cabinet control enabled")
	_settle(.55)
	_check(props.toy_roots.size()==14 and motion.out_mask==0,"fourteen actual toy roots, none out")
	_check(_visible_goal(),"star actual ray and UI-safe")
	var wrong:=-1
	for i in range(3,14):
		if _aim_index(i):
			wrong=i
			break
	_check(wrong>=3,"real decoy ray aim")
	if wrong>=3:
		_check(_drop("verify"),"wrong toy actual mechanical cycle")
		_check(_run_to(func():return _ready_for_input(),18),"wrong toy returned and machine restored")
		_check(_outcome()=="wrong" and motion.out_mask==0 and accepted_count==0,"wrong grab does not earn reward")
	_settle(.40)
	for i in range(3):
		_check(stage==i and _ready_for_input(),"actual round "+str(i))
		_settle(.55)
		if i==2:
			# Hole-centre empty grab, using the authoritative physical aim.
			# This is a synthetic physics check; independent QA also sends
			# actual directional key presses to make the corresponding miss.
			_check(motion.aim_at(Vector2(.69,1.81)) and _drop("verify"),"actual empty hole mechanical cycle")
			_check(_run_to(func():return _ready_for_input(),16),"empty claw returns")
			_check(_outcome()=="miss" and motion.out_mask==3 and accepted_count==2,"empty pull creates no reward")
		_check(_visible_goal(),"actual requested toy ray "+KINDS[i])
		_check(_aim_index(i),"precise world toy aiming "+KINDS[i])
		_check(_drop("verify"),"actual drop "+KINDS[i])
		_check(not _drop("verify"),"duplicate drop while engaged blocked")
		if i==1:
			_check(_run_to(func():return _ready_for_input(),18),"actual first octopus slip returns")
			_check(_outcome()=="slip" and motion.out_mask==1 and accepted_count==1,"scripted physical slip earns nothing")
			_check(_aim_index(i) and _drop("verify"),"same octopus retry")
		_check(_run_to(func():return stage>i and _ready_for_input(),35),"actual gift delivered, next goal "+str(i))
		_check(accepted_count==i+1 and bool(gifted[i]) and motion.out_mask==((1<<(i+1))-1),"one unique earned toy "+str(i))
		_check(gift_indices[i]==i and bool(motion.toy_taken[i]),"actual toy marked transferred from cabinet")
	_check(stage==3 and motion.out_mask==7 and accepted_count==3,"three unique actual toys, no duplicate or money")
	_settle(.55)
	_check(_visible_goal(),"kitten real world ray")
	_check(_tap(camera.unproject_position(_target()),"verify"),"wake actual kitten hit")
	_check(_run_to(func():return stage==4 and _ready_for_input(),10),"keeper actual next target")
	_settle(.55)
	_check(_visible_goal(),"keeper projected target")
	_check(_tap(camera.unproject_position(_target()),"verify"),"call actual keeper")
	_check(_run_to(func():return finished,30),"home, clearing, finale")
	_check(accepted_count==5 and rain_strength<=.01 and home_reveal>.98 and motion.out_mask==7,"five real goals, rain stops, house given")
	for chapter in [1,2,3]:
		_restart(chapter)
		_check(motion.out_mask==((1<<chapter)-1),"chapter prior genuine seed, no fake attempts "+str(chapter))
		_check(motion.attempts_log.is_empty() and accepted_count==0,"chapter retains no invented successes")
		_check(_run_to(func():return _ready_for_input(),20),"chapter target ready")
		_settle(.55)
		_check(_visible_goal(),"chapter ray accessible")
	_restart(0)
	_check(motion.out_mask==0 and accepted_count==0 and gifted==PackedByteArray([0,0,0]) and rain_strength==1.,"replay restores fourteen and rain")
	print("VERIFICATION ","PASS" if test_failures.is_empty() else "FAIL"," failures=",test_failures)
	get_tree().quit(0 if test_failures.is_empty() else 1)

func _save_capture(name:String)->void:
	for i in range(3):
		await get_tree().process_frame
		await RenderingServer.frame_post_draw
	var image:=get_viewport().get_texture().get_image()
	var err:=image.save_png("res://qa/"+name+".png")
	print("CAPTURE ",name," result=",err," stage=",stage," phase=",phase," claw=",motion.state," held=",motion.held_index," mask=",motion.out_mask," ready=",_ready_for_input())

func _capture_fail(why:String)->void:
	print("CAPTURE_FAIL ",why," stage=",stage," phase=",phase," motion=",motion.state)
	get_tree().quit(1)

func _capture()->void:
	automatic=false
	_restart(0,true)
	_settle(1.8)
	await _save_capture("00-cover")
	_start_story(false)
	if not _run_to(func():return _ready_for_input(),20):_capture_fail("initial ready");return
	var names:=["01-fox","02-mouse","03-rabbit"]
	var grip_names:=["01a-crane-star","02a-crane-octo","03a-crane-dino"]
	var held_names:=["01c-star-held","02c-octo-held","03b-dino-held"]
	for i in range(3):
		if stage!=i or not _ready_for_input():_capture_fail("round ready");return
		_settle(.55)
		await _save_capture(names[i])
		if i==0:
			var decoy:=-1
			for j in range(3,14):
				if _aim_index(j):decoy=j;break
			if decoy<0 or not _drop("capture") or not _run_to(func():return _ready_for_input(),22):_capture_fail("wrong return");return
			if _outcome()!="wrong":_capture_fail("wrong outcome");return
			_settle(.30)
			await _save_capture("01b-wrong-return")
		if not _aim_index(i) or not _drop("capture"):_capture_fail("true toy aim");return
		if not _run_to(func():return motion.state=="shut",12):_capture_fail("closed fingers");return
		_settle(.22)
		await _save_capture(grip_names[i])
		if i==1:
			if not _run_to(func():return motion.state in ["slip","oops"],12):_capture_fail("scripted real slip");return
			var y0:float=motion.toy_positions[i].y
			if not _run_to(func():return motion.toy_positions[i].y<y0-.10,3):_capture_fail("actual .10m falling toy");return
			await _save_capture("02b-slip")
			if not _run_to(func():return _ready_for_input(),18) or _outcome()!="slip":_capture_fail("slip return");return
			_settle(.35)
			if not _aim_index(i) or not _drop("capture"):_capture_fail("octopus retry");return
		var y_base:float=1.49 if i==2 else 1.19
		if not _run_to(func():return motion.held_index==i and motion.toy_positions[i].y>=y_base+.25,15):_capture_fail("real holding");return
		await _save_capture(held_names[i])
		if not _run_to(func():return stage>i and _ready_for_input(),35):_capture_fail("gift next");return
	_settle(.55)
	await _save_capture("04-kitten")
	if not _tap(camera.unproject_position(_target()),"capture") or not _run_to(func():return stage==4 and _ready_for_input(),10):_capture_fail("wake");return
	_settle(.55)
	await _save_capture("05-keeper")
	if not _tap(camera.unproject_position(_target()),"capture") or not _run_to(func():return phase=="home_hold",15):_capture_fail("home");return
	_settle(.38)
	await _save_capture("05a-home")
	if not _run_to(func():return phase=="final_hold",12):_capture_fail("clear");return
	_settle(.45)
	await _save_capture("06a-clearing")
	if not _run_to(func():return finished,10):_capture_fail("end");return
	await _save_capture("06-ending")
	print("CAPTURE COMPLETE accepted=",accepted_count," out=",motion.out_mask," drops=",drop_count," synthetic=",synthetic_count)
	get_tree().quit(0 if finished and accepted_count==5 and motion.out_mask==7 else 1)