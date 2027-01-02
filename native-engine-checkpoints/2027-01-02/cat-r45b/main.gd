extends Node3D
## Native cozy shape puzzle; the independent motion component is the only
## authority for actual drag, occupancy, snap, return and shared pack shift.
const Env=preload("res://environment.gd")
const Cast=preload("res://cast.gd")
const Props=preload("res://props.gd")
const Motion=preload("res://motion.gd")
const GripFeedback=preload("res://grip_feedback.gd")
const AfternoonBook=preload("res://assets/afternoon/picturebook_cut.gd")
const PersonalPortrait=preload("res://assets/afternoon/personal_portrait.gd")
const WindowVeil=preload("res://assets/afternoon/linen_window_veil.gdshader")
const BOOK_FINISH:=1.15
const PlayerNest=preload("res://assets/player-nest/player_nest.gd")
const WelcomingPaw=preload("res://assets/welcoming-paw/welcoming_paw.gd")
var player_nest
var white_touch=preload("res://assets/living-stroke/white_touch_paw.gd").new()
var touch_query=preload("res://assets/touch-query/touch_query.gd").new()
var general_kit_attention_at:=-100.
var eye_warm_draws:=0
var eye_warm_frame:=-1
var eye_warmed:=false
var stroke_origin:Dictionary={}
var stroke_previous:=Vector2.ZERO
var stroke_time:=0.
var stroke_speed:=0.
var stroke_consumed:=false
var welcome:RefCounted
var welcome_grab_root:=Vector3.ZERO
var welcome_pending:=""
var welcome_pending_root:=Vector3.ZERO
var welcome_pending_start:=Vector3.ZERO
var welcome_pending_pixel:=Vector2.ZERO
# Original R41 quiet placement operates on the same single new skin
# used throughout the native ordinary game. The other four actors are intact.
var nearby_driver
# Optional final-portrait presentation. Native puzzle positions and masks
# never participate in this small, explicitly requested neighbour response.
var touch_settle_driver
var touch_settle_requested:=false
var touch_settle_started:=-1.
var touch_settle_shifted:=false
var touch_settle_render:Dictionary={}
var book_veil:ColorRect
var book_veil_mat:ShaderMaterial
var book_started:=-1.0
var book_generation:=0
var book_covered_drawn:=false
var book_draw_pending:=false
var book_headless_opaque_at:=-1.0
var book_last:Dictionary={}
var book_source_view:SubViewport
var book_source_texture_ok:=false
var book_source_used:=false
var book_source_has_drawn:=false
var book_source_camera:Camera3D
var book_source_pick_rows:Array[Dictionary]=[]
const CHAPTERS=[0,1,2,3,5,6]
const IDS=["black","calico","snow","tabby","kit","shift","pet"]
const NAMES=["长长的小黑猫","伸爪子的三花猫","团成球的小白猫","尾巴弯弯的灰猫","最后一格","太阳挪走啦","摸摸它们","午安，小猫"]
const LINES=["从头边或尾边捏住小黑猫，拖到亮起的长格。","三花伸着小爪子，找找和它一样的格子。","小白猫已经有点困了，轻轻把它送进圆圆的位置。","灰猫的尾巴要拐个弯，正好填上这个角落。","一小格太阳，恰好留给最小的小橘猫。","太阳慢慢挪了一点，点点猫咪，一起跟着它挪。","轻轻摸摸一只猫，或者留在这儿看一会儿。","五只小猫，一块太阳，睡得香香的。"]
const ACTIONS=["帮小黑猫躺好","帮三花躺好","帮小白猫躺好","帮灰猫躺好","帮小橘猫躺好","大家一起挪","轻轻摸摸它们"]
const SHOTS=["一竖条，正好！","小爪子也晒到太阳啦。","呼——它已经很困了。","尾巴绕一绕，正好！","一只不多，一只不少。太阳刚刚好。","一起找个舒服的位置。","呼噜……呼噜……"]
const GRID=Vector2(-2.0,-2.9)
const SHIFT=Vector2(.5,.9)
const RUG_Y=.05
var env
var props
var cast
var motion
var room_kinetics
# The solved puzzle and the voluntary afternoon portrait are two different
# coordinate spaces. Native occupancy, accepted drops and geometry are never
# overwritten by the gathering that starts only on the player's invitation.
var afternoon_driver
var afternoon_layout:="diagonal"
var quiet_portrait:=false
var queued_moving_pet:=-1
var queued_moving_source:=""
var afternoon_roots:Array[Transform3D]=[]
var afternoon_steps:Array[float]=[]
var grounded_frames:Array=[{},{},{},{},{}] # active per-actor frame, future modes never inferred from empty dictionaries
var last_wall_usec:=-1
var pet_cursor:=0
var pet_last:=-1
var pet_copy_until:=-1.
var pet_history:Array=[]
var pet_face_cache:Dictionary={}
const CAT_SHORT=["小黑","三花","白团","灰灰","橘宝"]
const PET_LINES=["小黑抬抬耳朵，慢慢合上眼。","三花向身边伸了伸暖和的小爪。","白团不睁眼，安静地蹭了一下。","灰灰侧过头，瞄了邻居一眼。","橘宝悄悄睁一只眼，又缩进阳光里。"]
var grip_feedback
var camera:Camera3D
var stage:=0
# Choice and hints describe visible controls, not a second board state.
var puzzle_player_open:=false
var puzzle_strip:Control
var puzzle_hint_on:=false
var puzzle_hint_mask:=0
var puzzle_wait_story_cover:=false
var puzzle_source_roots:Array[Vector3]=[]
var puzzle_source_yaws:Array[float]=[]
func _choose_puzzle_cat(i:int)->void:
	if not puzzle_player_open or cover or stage>5 or transition or drawer.visible or not _ready_for_input():return
	if not motion.select_cat(i):return
	stage=_placed_cats()
	ready_age=0.;puzzle_hint_on=false;puzzle_hint_mask=0;first_guide_dismissed=true
	target_feedback_until=-1.;last_rejection=""
	_sync_actors(0);_update_hud()
func _toggle_puzzle_hint()->void:
	if not puzzle_player_open or stage>=5 or not _ready_for_input() or drawer.visible:return
	puzzle_hint_on=not puzzle_hint_on
	puzzle_hint_mask=motion.hint_mask() if puzzle_hint_on else 0
	if puzzle_hint_on:
		first_guide_dismissed=true
		last_rejection="有一个可以继续拼下去的空位。也可以自己试试。" if puzzle_hint_mask!=0 else "这里暂时没有可继续的完整排法，可以点已放的小猫换个位置。"
		target_feedback_until=clock+2.5
	else:target_feedback_until=-1.
	_sync_actors(0);_update_hud()
func _active_puzzle_cat()->int:
	return int(motion.active_index) if puzzle_player_open else stage
var chapter_start:=0
var clock:=0.0
var elapsed:=0.0
var phase_elapsed:=0.0
var ready_age:=0.0
var intro:=false
var substep:=0
var transition:=false
var finished:=false
var cover:=true
var cover_clock:=0.0
var automatic:=false
var reduced_motion:=false
var accepted_count:=0
var human_count:=0
var synthetic_count:=0
var rejected_count:=0
var dragged_count:=0
var input_source:=""
var last_rejection:=""
var target_feedback_until:=-1.0
var pointer_id:=-99
var pointer_base:=Vector2.ZERO
var pointer_last:=Vector2.ZERO
var pointer_moved:=0.0
var pointer_motion:=false
var camera_initialized:=false
var local_stitch:Control
var last_stitch_px:=Vector2.ZERO
var last_stitch_was_wrong:=false
var rug_frame_points:Array[Vector3]=[]
var test_failures:Array[String]=[]
var overlay:Control
var title:Label
var title_sub:Label
var heading:Label
var caption:Label
var status:Label
var status_card:Panel
var story_card:Panel
var guide:DragGuide
var first_guide_dismissed:=false
var has_r4_preview:=false
var has_r4_reasons:=false
var has_r4_focus:=false
var has_r5_soft:=false
var last_pose_clock:float=-INF
var pose_evaluations:=0
var has_r5_edge_label:=false
var text_mode:=0
var font_menu:OptionButton
var status_stacked:=false
# A released slot is already reserved by Motion, but only the original
# end of its real seat transition is a completed placement in the HUD.
# No gameplay mutation, timer, extra wait or change to the gravity path.
var honest_settle_feedback:=true
var paper_key:=""
var paper_width:=0.0
var paper_height:=0.0
var paper_compact:=false
var paper_narrow:=false
var paper_pad:=18.0
const FONT_SCALES:=[1.0,1.25,1.50]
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
var cue_clock:=-1.0
var cue_origin:=Vector3.ZERO
var cue_nodes:Array[MeshInstance3D]=[]
var cue_mesh:Mesh
var cue_material:StandardMaterial3D

# A temporary, non-interactive demonstration of the first real drag.
# Its destination is calculated from the actual 16-cell target mask. It never
# moves a cat, changes the board, or covers the square under the pointer.
class DragGuide extends Control:
	var from_point:=Vector2.ZERO
	var to_point:=Vector2.ZERO
	var opacity:=0.0
	var age:=0.0
	var gentle:=false
	func _draw()->void:
		var delta:=to_point-from_point
		var dist:=delta.length()
		if opacity<.02 or dist<60.0:return
		var dir:=delta/dist
		var normal:=Vector2(-dir.y,dir.x)
		var a:=from_point+dir*minf(39.0,dist*.18)
		var b:=to_point-dir*minf(23.0,dist*.12)
		var mid:=(a+b)*.5+normal*minf(22.0,dist*.08)
		var shadow:=Color(.20,.13,.11,opacity*.73)
		var thread:=Color(1.0,.95,.78,opacity*.97)
		# Sewing-thread dashes; no need to read a paragraph before the first
		# action. A static arrow is used unchanged in reduced-motion mode.
		var count:=clampi(ceili(a.distance_to(b)/16.0),4,26)
		for i in range(count):
			var t:=float(i)/float(count)
			var u:=minf(1.0,(float(i)+.55)/float(count))
			var s:=a.lerp(mid,t).lerp(mid.lerp(b,t),t)
			var e:=a.lerp(mid,u).lerp(mid.lerp(b,u),u)
			draw_line(s,e,shadow,3.5,true)
			draw_line(s,e,thread,1.55,true)
		var f:=1.0 if gentle else .38+.55*(.5-.5*cos(clampf(age/1.9,0.0,1.0)*PI))
		var tip:=a.lerp(mid,f).lerp(mid.lerp(b,f),f)
		var tangent:Vector2=(mid-a).lerp(b-mid,f).normalized()
		var n:=Vector2(-tangent.y,tangent.x)
		var chevron:=PackedVector2Array([tip-tangent*7+n*4.5,tip,tip-tangent*7-n*4.5])
		draw_polyline(chevron,shadow,5.0,true)
		draw_polyline(chevron,thread,2.5,true)

class LocalStitch extends Control:
	var good:=false
	var lead:=Vector2(23,-19)
	func _draw()->void:
		# A small fabric pin beside this actual hover, never a badge on a
		# distant unrelated corner. Both states read without red/green.
		var ink:=Color("#5c3b35") if not good else Color("#34564a")
		var paper:=Color("#fff1d7")
		var ctr:=lead
		draw_line(Vector2.ZERO,ctr.normalized()*maxf(0.,ctr.length()-11.),ink,2.,true)
		draw_circle(ctr+Vector2(0,1.2),11.7,Color(.20,.12,.10,.24),true,-1,true)
		draw_circle(ctr,11.3,ink,true,-1,true);draw_circle(ctr,9.2,paper,true,-1,true)
		if good:
			draw_polyline(PackedVector2Array([ctr+Vector2(-4.,.3),ctr+Vector2(-1.,3.4),ctr+Vector2(5.,-3.5)]),ink,2.45,true)
		else:
			draw_line(ctr+Vector2(-3.3,-3.3),ctr+Vector2(3.3,3.3),ink,2.3,true)
			draw_line(ctr+Vector2(-3.3,3.3),ctr+Vector2(3.3,-3.3),ink,2.3,true)

class Marker extends Control:
	var active:=false
	var pulse:=0.0
	var emphasis:=false
	var radius:=28.0
	var group_corners:=PackedVector2Array()
	func group_paths()->Array[PackedVector2Array]:
		var result:Array[PackedVector2Array]=[]
		if group_corners.size()!=4:return result
		for i in range(4):
			var p:=group_corners[i]
			var previous:=group_corners[(i+3)%4]-p
			var next:=group_corners[(i+1)%4]-p
			var arm:=clampf(minf(previous.length(),next.length())*.09,12.0,21.0)
			result.append(PackedVector2Array([p+previous.normalized()*arm,p,p+next.normalized()*arm]))
		return result
	func _draw()->void:
		if not active:return
		if group_corners.size()==4:
			# An unobtrusive four-corner cue, entirely outside the real pack.
			# No central circle can cover a face or the calico's outstretched paw.
			var strength:=.86+.06*pulse
			for path in group_paths():
				draw_polyline(path,Color(.38,.20,.12,.70),4.0,true)
				draw_polyline(path,Color(1.0,.90,.60,strength),2.1,true)
			return
		var r:=radius+2.0*pulse+float(emphasis)*2.0
		draw_arc(Vector2.ZERO,r,-PI*.82,-PI*.16,48,Color(.31,.15,.10,.84),5,true)
		draw_arc(Vector2.ZERO,r,PI*.18,PI*.84,48,Color(.31,.15,.10,.84),5,true)
		draw_arc(Vector2.ZERO,r,-PI*.82,-PI*.16,48,Color("#fff2bf"),2.6,true)
		draw_arc(Vector2.ZERO,r,PI*.18,PI*.84,48,Color("#fff2bf"),2.6,true)
		var a:=Vector2(0,-r-5.0)
		draw_colored_polygon(PackedVector2Array([a+Vector2(0,-4),a+Vector2(3.5,0),a+Vector2(0,4),a+Vector2(-3.5,0)]),Color("#fff8d7"))

func _ready()->void:
	honest_settle_feedback=not OS.get_cmdline_user_args().has("--honest-settle=off")
	if ResourceLoader.exists("res://assets/settle/neighbor_motion.gd"):
		var touch_script=load("res://assets/settle/neighbor_motion.gd")
		if touch_script:touch_settle_driver=touch_script.new()
	var af=load("res://assets/afternoon/cuddle_motion.gd")
	if ResourceLoader.exists("res://assets/grounded/nearby_support.gd"):
		var ns=load("res://assets/grounded/nearby_support.gd")
		if ns:nearby_driver=ns.new()
	if af:afternoon_driver=af.new()
	else:push_error("Afternoon portrait movement is unavailable.")
	for arg:String in OS.get_cmdline_user_args():
		if arg.begins_with("--portrait-layout="):
			var name0:=arg.get_slice("=",1)
			if name0 in ["nest","crescent","diagonal"]:afternoon_layout=name0
	env=Env.new()
	add_child(env)
	_prepare_rug_frame()
	props=Props.new()
	add_child(props)
	cast=Cast.new()
	add_child(cast)
	motion=Motion.new()
	add_child(motion)
	motion.setup(cast.cats)
	motion.portrait_duration=BOOK_FINISH # Tilt of sunlight, one honest story cut, a nearby settling gesture.
	grip_feedback=GripFeedback.new()
	grip_feedback.bind(cast.cats)
	# Original art and expressive pose are visible at rest. Only a real
	# captured material point swaps to its own continuously bent native skin.
	room_kinetics=preload("res://assets/kinetics/room_kinetics.gd").new()
	if room_kinetics.bind(cast):
		motion.kinetics=room_kinetics
	else:push_error("Five native feline bindings did not initialize: "+str(room_kinetics.failures))
	has_r4_preview=props.has_method("set_clipped_mask") and "preview_clipped_mask" in motion
	has_r4_reasons="feedback_reason" in motion
	has_r4_focus=cast.has_method("set_focus_cat")
	has_r5_soft=cast.has_method("apply_soft_frame") and motion.has_method("soft_frame")
	has_r5_edge_label=props.has_method("set_dragging_root")
	camera=Camera3D.new()
	camera.near=.045
	camera.far=130.0
	camera.fov=31.5
	add_child(camera)
	camera.make_current()
	_build_hud()
	_make_cues()
	player_nest=PlayerNest.new()
	if not player_nest.setup(self):push_error("R42 shared skin or triangle field failed binding")
	welcome=WelcomingPaw.new()
	if not welcome.setup(self):push_error("R43 actual white anatomy binding failed")
	if not touch_query.setup(self):push_error("R45 exact current mesh pick binding failed")
	if not white_touch.setup(self):push_error("R45 direct white paw binding failed")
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
		# First launch is the playable room. No mandatory title click or passive delay.
		_layout_hud();_update_hud()

func _ease(x:float)->float:
	var t:=clampf(x,0.0,1.0)
	return t*t*(3.0-2.0*t)

func _next_phase(value:int)->void:
	substep=value
	phase_elapsed=0.0

func _begin_cover()->void:
	cover=true
	cover_clock=0.0
	transition=false
	intro=false
	motion.reset(0,true)
	camera_initialized=false
	_sync_actors(0)
	_update_camera(0,true)
	_layout_hud()
	_update_hud()

func _restart(at:int=0,show_cover:bool=false)->void:
	if is_instance_valid(cast):cast.living_stroke.reset()
	white_touch.reset()
	stroke_origin={};stroke_consumed=false;general_kit_attention_at=-100.
	welcome_pending=""
	if welcome!=null:welcome.cancel()
	if player_nest!=null:player_nest.reset()
	touch_settle_requested=false;touch_settle_started=-1.;touch_settle_shifted=false;touch_settle_render={}
	book_started=-1.;book_generation+=1;book_covered_drawn=false;book_draw_pending=false;book_headless_opaque_at=-1.;book_last={}
	_book_forget_source();book_source_used=false;book_source_has_drawn=false
	if is_instance_valid(book_veil):book_veil.visible=false
	cover=show_cover
	quiet_portrait=false
	if is_instance_valid(overlay):overlay.visible=true
	puzzle_wait_story_cover=false;puzzle_hint_on=false;puzzle_hint_mask=0;puzzle_source_roots.clear();puzzle_source_yaws.clear()
	pet_cursor=0;pet_last=-1;pet_copy_until=-1.;pet_history.clear();queued_moving_pet=-1;afternoon_roots.clear();afternoon_steps.clear()
	finished=false
	chapter_start=clampi(at,0,6)
	stage=chapter_start
	clock=0.0
	elapsed=0.0
	phase_elapsed=0.0
	ready_age=0.0
	substep=0
	transition=false
	intro=false
	accepted_count=0
	human_count=0
	synthetic_count=0
	rejected_count=0
	dragged_count=0
	first_guide_dismissed=false
	last_rejection=""
	target_feedback_until=-1
	pointer_id=-99
	pointer_motion=false
	cue_clock=-1;last_stitch_was_wrong=false
	if is_instance_valid(local_stitch):local_stitch.visible=false
	for n in cue_nodes:n.visible=false
	last_pose_clock=-INF
	pose_evaluations=0
	if cast.has_method("reset_soft_for_restart"):cast.reset_soft_for_restart()
	puzzle_player_open=chapter_start==0 and not show_cover
	motion.open_puzzle=puzzle_player_open
	motion.reset(chapter_start,show_cover)
	if not cover:
		if stage==0:
			# motion.reset already put the real active cat on the waiting mat.
			intro=false;transition=false
			motion.visible_cats[0]=1
		elif stage==5:
			motion.start_sun_drift() # invitation starts, input is available immediately
	camera_initialized=false
	_sync_actors(0)
	_update_camera(0,true)
	_layout_hud()
	_update_hud()
	print("CAT_RESTART chapter=",chapter_start," cover=",cover," mask=",motion.occupancy)

func _start_story(human:bool=true)->void:
	if human:_begin_audio()
	_restart(0)

func _goal_id()->String:
	return IDS[stage] if stage<7 else "done"

func _group_target()->Vector3:
	var p:Vector2=motion.pack_origin+Vector2.ONE*2.0
	return Vector3(p.x,.52,p.y)

func _target()->Vector3:
	if stage<5:return cast.targets[clampi(_active_puzzle_cat(),0,4)].global_position
	return _group_target()

func _ready_for_input()->bool:
	return not transition and not cover and not finished and stage<7 and not motion.is_busy() and motion.dragging_index<0

func _active_mask()->int:
	if stage>=5 or cover or transition:return 0
	if puzzle_player_open:return puzzle_hint_mask if puzzle_hint_on else 0
	return motion.goal_mask(stage)

func _accepted_source(source:String)->void:
	accepted_count+=1
	if source in ["capture","verify","test","auto","benchmark"]:
		synthetic_count+=1
	else:
		human_count+=1
		_begin_audio()
	if not mute_switch.button_pressed and audio_started:voice.play()

func _accept(source:String,already_started:bool=false,dragged:bool=false)->bool:
	var allowed:=not transition and not cover and not finished and stage<7
	if not allowed or (not already_started and not _ready_for_input()):
		rejected_count+=1
		return false
	var acted:=int(motion.moving_index) if (stage<5 and already_started) else (_active_puzzle_cat() if stage<5 else stage)
	var ok:=true
	if stage<5 and not already_started:
		ok=motion.request_placement(clampi(_active_puzzle_cat(),0,4),source)
	elif stage==5:
		if puzzle_player_open:
			puzzle_source_roots=motion.positions.duplicate();puzzle_source_yaws=motion.yaws.duplicate()
			# Explicit optional story: the original free arrangement remains the
			# source image through the page cover; the published group portrait
			# is an authored later scene, not a claimed solved-board position.
			puzzle_wait_story_cover=true
			ok=motion.occupancy==65535
		else:ok=motion.start_shuffle()
		if ok:
			book_started=clock;book_generation+=1;book_covered_drawn=false;book_draw_pending=false;book_headless_opaque_at=-1.
			book_source_used=false;book_source_has_drawn=false;_book_take_source()
	elif stage==6:
		if pet_last<0:_respond_to_pet(pet_cursor)
		ok=motion.start_sleep(pet_last)
	if not ok:
		rejected_count+=1
		last_rejection="还没有躺到正确的位置"
		target_feedback_until=clock+1.4
		return false
	_accepted_source(source)
	if dragged:dragged_count+=1
	if acted<5:puzzle_hint_on=false;puzzle_hint_mask=0;first_guide_dismissed=true
	input_source=source
	stage+=1
	elapsed=0.0
	phase_elapsed=0.0
	substep=0
	transition=true
	ready_age=0.0
	print("CAT_INPUT id=",IDS[clampi(acted,0,6)]," source=",source," mask=",motion.occupancy," stage=",stage)
	return true

func _finish_transition()->void:
	transition=false
	intro=false
	ready_age=0.0
	elapsed=0.0
	phase_elapsed=0.0
	substep=0
	if stage<5:
		if puzzle_player_open:
			if motion.active_index<0 or motion.placed[motion.active_index]:
				for i in 5:
					if not motion.placed[i]:motion.select_cat(i);break
		else:motion.active_index=stage
	if stage==7:finished=true
	print("CAT_READY stage=",stage," mask=",motion.occupancy," done=",finished)

func _transition(dt:float)->void:
	if not transition:return
	phase_elapsed+=dt
	var t:=phase_elapsed
	if intro:
		if substep==0 and t>=1.55:
			motion.enter([0],0)
			_next_phase(1)
		elif substep==1 and not motion.is_busy():
			_finish_transition()
		return
	if puzzle_player_open and stage in [1,2,3,4]:
		if not motion.is_busy():_finish_transition()
		return
	if stage>=1 and stage<=4:
		if substep==0 and not motion.is_busy():
			# The settled animal responds itself. Save the one expressive
			# shared flourish for the player's deliberate goodnight touch.
			_next_phase(1)
		elif substep==1 and t>=.10:
			# One clear waiting cat. The kitten peeks in on its own turn, not
			# as a second apparent choice while the tabby is active.
			motion.enter([stage],stage)
			_next_phase(2)
		elif substep==2 and not motion.is_busy():
			_finish_transition()
	elif stage==5:
		# The fifth animal may still be falling. After genuine contact
		# the sun can move on its own, but following it is immediately
		# the player's action rather than a six-second input lockout.
		if not motion.is_busy():
			if not puzzle_player_open:motion.start_sun_drift()
			_finish_transition()
	elif stage==6:
		if puzzle_wait_story_cover:
			# The source remains the player's real arrangement until the
			# existing renderer confirms a completely opaque presented frame.
			if reduced_motion or book_covered_drawn:
				if not motion.normalize_to_canonical_for_story() or not motion.start_shuffle():
					push_error("A completed free arrangement could not enter its requested picturebook scene")
					return
				puzzle_wait_story_cover=false
			else:return
		if not motion.is_busy():
			_finish_transition()
			if queued_moving_pet>=0:
				# A genuine touch while a neighbour was walking is not lost.
				queued_moving_pet=-1
				_accept(queued_moving_source);queued_moving_source=""
	elif stage==7:
		if not motion.is_busy():_finish_transition()

func _sleep_fraction()->float:
	var n:=0
	for s in motion.asleep:n+=int(s)
	return float(n)/5.0

func _portrait_visible()->bool:
	return not cover and stage>=6 and motion.occupancy==65535 and afternoon_driver!=null

func _portrait_progress()->float:
	if not _portrait_visible():return 0.0
	if motion.shift_complete:return 1.0
	return clampf(float(motion._timer)/maxf(.001,float(motion._duration)),0.,1.) if motion._mode=="shuffle" else 0.0

func _book_forget_source()->void:
	if is_instance_valid(book_veil_mat):
		book_veil_mat.set_shader_parameter("has_source",false)
		book_veil_mat.set_shader_parameter("source_room",null)
	if is_instance_valid(book_source_view):book_source_view.queue_free()
	book_source_view=null;book_source_texture_ok=false;book_source_camera=null;book_source_pick_rows.clear()

func _book_source_did_render(epoch:int)->void:
	if epoch!=book_generation or not is_instance_valid(book_source_view) or not is_instance_valid(book_veil_mat):return
	var tex=book_source_view.get_texture()
	if tex!=null:
		book_veil_mat.set_shader_parameter("source_room",tex)
		book_veil_mat.set_shader_parameter("has_source",true)
		book_source_texture_ok=true;book_source_has_drawn=true
		# Keep cheap native mesh/transform references, not copied render targets or
		# approximate head circles, so a tap follows the room actually visible in the edit.
		book_source_pick_rows.clear()
		for i in 5:
			if i==4 and cast.kit_rig!=null and cast.kit_rig.skin.is_visible_in_tree():
				book_source_pick_rows.append({"i":4,"kit_skin_snapshot":cast.kit_rig.snapshot_skin()})
				continue
			var reg:Node3D=cast.physics_visual_root(i)
			for n in reg.find_children("*","MeshInstance3D",true,false):
				var mi:=n as MeshInstance3D
				if not mi or not mi.mesh or not mi.is_visible_in_tree():continue
				book_source_pick_rows.append({"i":i,"xf":mi.global_transform,"bb":mi.global_transform*mi.get_aabb(),"mesh":mi.mesh})

func _book_take_source()->void:
	_book_forget_source()
	if reduced_motion or DisplayServer.get_name()=="headless":return
	var cv:=get_viewport().get_camera_3d()
	if not is_instance_valid(cv):return
	var vp:=SubViewport.new();vp.name="OneFrameRealRoomNoUI"
	vp.size=Vector2i(get_viewport().get_visible_rect().size);vp.own_world_3d=false;vp.world_3d=get_world_3d()
	vp.disable_3d=false;vp.transparent_bg=false;vp.gui_disable_input=true
	vp.msaa_3d=get_viewport().msaa_3d;vp.screen_space_aa=get_viewport().screen_space_aa
	vp.render_target_update_mode=SubViewport.UPDATE_ONCE
	add_child(vp);book_source_view=vp
	var cam:=Camera3D.new();cam.fov=cv.fov;cam.near=cv.near;cam.far=cv.far;cam.keep_aspect=cv.keep_aspect
	cam.cull_mask=cv.cull_mask;cam.environment=cv.environment;cam.attributes=cv.attributes
	vp.add_child(cam);cam.global_transform=cv.global_transform;cam.make_current();book_source_camera=cam
	RenderingServer.frame_post_draw.connect(_book_source_did_render.bind(book_generation),CONNECT_ONE_SHOT)

func _book_frame_was_drawn(epoch:int)->void:
	if epoch==book_generation and book_started>=0.:
		book_covered_drawn=true;book_draw_pending=false

func _book_sample(gathered:bool)->Dictionary:
	var t:=clampf(clock-book_started,0.,1.3) if book_started>=0. else 1.3
	var d:Dictionary
	if not gathered:d={"cover":0.,"branch":0,"settle":0.,"requires_full_cover":false};t=-1.
	elif book_started<0. or reduced_motion:d={"cover":0.,"branch":1,"settle":1.,"requires_full_cover":false};t=1.3
	else:
		d=AfternoonBook.envelope(t,false,book_covered_drawn)
		if bool(d.get("requires_full_cover",false)):
			if DisplayServer.get_name()=="headless":
				# Deterministic logic checks acknowledge after one full simulation tick.
				if book_headless_opaque_at<0.:book_headless_opaque_at=clock
				elif clock>book_headless_opaque_at+.00001:book_covered_drawn=true
			elif not book_draw_pending:
				book_draw_pending=true
				RenderingServer.frame_post_draw.connect(_book_frame_was_drawn.bind(book_generation),CONNECT_ONE_SHOT)
	d["elapsed"]=t;d["covered_frame_drawn"]=book_covered_drawn;d["reduced"]=reduced_motion
	if is_instance_valid(book_veil):
		book_veil.visible=float(d.cover)>.001
		book_veil_mat.set_shader_parameter("cover",d.cover)
	if book_source_texture_ok and float(d.cover)>.04:book_source_used=true
	if gathered and t>.78 and book_source_texture_ok:_book_forget_source()
	d["actual_old_room_capture_drawn"]=book_source_has_drawn;d["actual_old_room_composited"]=book_source_used
	book_last=d;return d

func _sample_touch_settle(base:Transform3D,destination:bool,progress:float,pt:float)->Dictionary:
	var result:Dictionary={"offset":Vector3.ZERO,"yaw":0.,"frame":{},"active":false,"done":false}
	if not destination or touch_settle_driver==null or not cast.has_method("set_touch_settle"):return result
	var duration:float=touch_settle_driver.duration_s()
	if touch_settle_requested and reduced_motion:touch_settle_requested=false
	if touch_settle_requested and progress>=.9999 and pt>=BOOK_FINISH:
		touch_settle_requested=false
		touch_settle_started=clock
	if touch_settle_started>=0. and (clock-touch_settle_started>=duration or reduced_motion):
		touch_settle_shifted=true;touch_settle_started=-1.
	if touch_settle_started>=0.:
		result=touch_settle_driver.sample(3,clock-touch_settle_started,base,motion.RUG_Y,false,false)
	elif touch_settle_shifted:
		result=touch_settle_driver.sample(3,duration,base,motion.RUG_Y,false,false)
		result["frame"]={}
		result["active"]=false
		result["done"]=true
	return result

func _own_left_portrait()->bool:
	return puzzle_player_open and motion.placed_masks.size()==5 and motion.placed_masks[0]==4369
func _uses_known_right_portrait()->bool:
	return not puzzle_player_open or (motion.placed_masks.size()==5 and motion.placed_masks[0]==34952)
func _sync_actors(dt:float)->void:
	if welcome!=null:welcome.before_cast()
	white_touch.before_cast()
	var gathered:=_portrait_visible()
	var progress:=_portrait_progress()
	var page:=_book_sample(gathered)
	var destination:=gathered and int(page.branch)==1
	var known_right:=_uses_known_right_portrait()
	var own_left:=_own_left_portrait()
	var pt:=float(page.elapsed)
	afternoon_roots.resize(5);afternoon_steps.resize(5)
	var touch_frame:Dictionary={}
	touch_settle_render={}
	for i in range(5):
		var n:Node3D=cast.cats[i]
		n.visible=bool(motion.visible_cats[i])
		var where:Vector3=motion.positions[i]
		var yaw0:float=motion.yaws[i]
		var footfall:=0.
		if gathered:
			if puzzle_player_open:
				# The destination is THIS player's arrangement in the new warm
				# patch, not an editorial replacement. Motion keeps each cat's
				# placed cell and moves the common group origin.
				if destination:
					# Neither choice revises owned puzzle coordinates. Each
					# actual arrangement has a differently composed late scene.
					where=motion.home_at(i,GRID+SHIFT);yaw0=0.
					if own_left:
						var pp:Dictionary=PersonalPortrait.own_left_pose(i,pt,reduced_motion)
						where+=Vector3(pp.get("offset",Vector3.ZERO));yaw0=float(pp.get("yaw",0.))
					elif known_right:
						# This is exactly the existing tested right-black art,
						# appropriate to the right-black arrangement only.
						var pp:Dictionary=afternoon_driver.sample_pose(i,1.,true,afternoon_layout)
						where+=Vector3(pp.get("offset",Vector3.ZERO))+AfternoonBook.approach(i,pt,reduced_motion)
						yaw0=float(pp.get("yaw",0.))
				elif puzzle_source_roots.size()==5:
					where=puzzle_source_roots[i];yaw0=puzzle_source_yaws[i]
			elif destination:
				var ps:Dictionary=afternoon_driver.sample_pose(i,1.,true,afternoon_layout)
				where=motion.world_home(i,GRID+SHIFT)+Vector3(ps.get("offset",Vector3.ZERO))+AfternoonBook.approach(i,pt,reduced_motion)
				yaw0=float(ps.get("yaw",0.))
			else:
				where=motion.world_home(i,GRID);yaw0=0.
		if i==3 and known_right:
			var base:=Transform3D(Basis(Vector3.UP,yaw0),where)
			var touch:=_sample_touch_settle(base,destination,progress,pt)
			where+=Vector3(touch.get("offset",Vector3.ZERO))
			yaw0+=float(touch.get("yaw",0.))
			touch_frame=touch.get("frame",{}).duplicate(true)
			touch_settle_render={"active":bool(touch.get("active",false)),"done":bool(touch.get("done",false)),"offset":where-base.origin,"yaw_delta":yaw0-base.basis.get_euler().y,"elapsed":(clock-touch_settle_started if touch_settle_started>=0. else -1.),"planted":bool(touch_frame.get("planted",false)),"phase":str(touch_frame.get("phase",""))}
			if not touch_frame.is_empty():
				touch_frame["root_xform"]=Transform3D(Basis(Vector3.UP,yaw0),where)
				touch_frame["rug_y"]=motion.RUG_Y
		n.global_transform=Transform3D(Basis(Vector3.UP,yaw0),where)
		afternoon_roots[i]=n.global_transform;afternoon_steps[i]=footfall
	# Each animated limb reads the complete set of registered world roots.
	# The authored ground-contact frame affects only post-puzzle presentation.
	if cast.has_method("set_grounded_step"):
		for i in 5:
			var gf:Dictionary={}
			if destination and known_right and nearby_driver!=null and nearby_driver.has_method("sample_nearby"):
				var final_xf:Transform3D=cast.cats[i].global_transform
				final_xf.origin-=AfternoonBook.approach(i,pt,reduced_motion)
				gf=nearby_driver.sample_nearby(i,pt,cast.cats[i].global_transform,final_xf,motion.RUG_Y,reduced_motion)
				if not gf.is_empty():
					gf["progress"]=progress;gf["room_phase"]=motion._mode;gf["duration_s"]=motion.portrait_duration
					gf["root_xform"]=cast.cats[i].global_transform;gf["rug_y"]=motion.RUG_Y
					gf["reduced"]=reduced_motion;gf["gathered"]=true
			grounded_frames[i]=gf
			cast.set_grounded_step(i,gf)
	# All neighbour centres for this tick must be final before any of the
	# five local shoulder, gaze or paw controllers reads its partner.
	if cast.has_method("set_afternoon_frame"):
		for i in 5:cast.set_afternoon_frame(i,1. if destination else 0.,0.,destination,reduced_motion)
	if cast.has_method("set_nearby_settle"):
		for i in 5:cast.set_nearby_settle(i,pt,destination and known_right,reduced_motion)
	if cast.has_method("set_touch_settle"):
		for i in 5:
			cast.set_touch_settle(i,touch_frame if i==3 else {})
	# Receiving six touch/mouse position messages at one instant is not six
	# physics steps. Roots/board feedback below still update immediately.
	if clock!=last_pose_clock:
		cast.living_stroke.tick(dt,clock,stage>=6 and not cover and not drawer.visible)
		last_pose_clock=clock
		pose_evaluations+=1
		cast.animate(clock,stage,motion.moving_index,motion.dragging_index,motion.landed,Array(motion.asleep),_sleep_fraction(),reduced_motion,motion.placed if puzzle_player_open else PackedByteArray(),int(motion.active_index))
		# Motion owns occupancy; every cat can continue yielding after release.
		if has_r5_soft:
			for i in range(5):
				cast.apply_soft_frame(i,motion.soft_frame(i),reduced_motion)
	if player_nest!=null:
		# Original adult art has already sampled the intact original cast.
		# The actual same skinned actor carries the player's visual placement;
		# the original adult story pose and logical roots stay intact.
		var prototype_page:bool=destination and puzzle_player_open and (own_left or known_right) and afternoon_layout=="diagonal"
		player_nest.update(prototype_page,"left" if own_left else "right",cast.cats[4].global_position,dt)
	if welcome!=null:
		if not welcome_pending.is_empty():
			if not quiet_portrait or not destination or player_nest.armed or player_nest.model.global_position.distance_to(welcome_pending_root)>.001:
				welcome_pending="";welcome.on_pointer_release(camera,welcome_pending_pixel,true)
			elif not cast.kit_rig.has_quiet_pose():
				# The frozen welcome's cheek samples are the actual neutral
				# source skin, not arbitrary animated cheek points. Wait for
				# the same actor's local response to finish before measuring.
				var pending:=welcome_pending;welcome_pending=""
				if pending=="release":welcome.on_kit_release(welcome_pending_start)
				else:welcome.on_pointer_release(camera,welcome_pending_pixel,false)
		welcome.update(dt,destination and quiet_portrait and finished and stage==7)
	white_touch.update(dt)
	if cast.kit_rig!=null and cast.kit_rig.eye_detail!=null:
		var eye=cast.kit_rig.eye_detail
		var enabled:bool=_stroke_enabled() and destination and stage>=6 and player_nest!=null and not player_nest.armed
		var state:Dictionary=cast.living_stroke.data(4)
		if enabled and float(state.amp)<.014 and clock-general_kit_attention_at<.92 and not reduced_motion:
			# An explicit normal button/key salutation has no invented skin hit.
			var age:=maxf(0.,clock-general_kit_attention_at)
			var cue:=smoothstep(0.,.18,age)*(1.-smoothstep(.42,.92,age))
			eye.set_open(.12*cue,.50*cue,Vector2.ZERO,Vector2.ZERO)
		else:eye.update_from_touch(state,dt,enabled,reduced_motion)
		# Real ordinary displayed kitten prewarms the same shader in its
		# neutral closed state, once, well before end-page first contact.
		# No hidden overlay, no artificial eye opening. Restore original
		# PBR after at least two actual normal process-frame opportunities.
		if cast.living_stroke.enabled and not eye_warmed and cast.kit_rig.skin.is_visible_in_tree() and stage<6:
			var fr:=Engine.get_process_frames()
			if fr!=eye_warm_frame:
				eye_warm_frame=fr;eye_warm_draws+=1
				if eye_warm_draws<=3:
					eye.eye_material.set_shader_parameter("open_minus",0.);eye.eye_material.set_shader_parameter("open_plus",0.)
					cast.kit_rig.skin.set_surface_override_material(0,eye.eye_material)
				else:
					cast.kit_rig.skin.set_surface_override_material(0,eye.original_override);eye_warmed=true
	if room_kinetics!=null and room_kinetics.ready:
		room_kinetics.flush_display()
	if is_instance_valid(grip_feedback):
		grip_feedback.set_target(motion.dragging_index if motion.dragging_index>=0 and motion.preview_state==2 else -1)
	if has_r5_edge_label:
		props.set_dragging_root(camera,motion.positions[motion.dragging_index] if motion.dragging_index>=0 else Vector3.INF)
	# Focus only the active cat when it can be grabbed; the cast's genuine
	# dragging state takes precedence. No marketing halo on the ending frame.
	if has_r4_focus:cast.set_focus_cat(_active_puzzle_cat() if stage<5 and _ready_for_input() else -1)
	if has_r4_preview:props.set_clipped_mask(motion.preview_clipped_mask)
	var goal:=_active_mask()
	var completed_alpha:=(0. if destination else 1.) if gathered else (1.0 if stage==5 and motion.occupancy==65535 else -1.0)
	props.set_solved_overlay(completed_alpha)
	# The stitched record stays under the solved pieces; only the *sun* has
	# moved at the invitation. Once voluntarily followed, its seams fade out.
	var shown_grid:Vector2=motion.pack_origin if stage>=5 and motion.occupancy==65535 else motion.grid_origin
	if gathered:shown_grid=GRID+SHIFT if destination else GRID
	# Free play keeps the sixteen neutral seams visible without leaking a solution.
	props.neutral_puzzle_grid=puzzle_player_open and not cover and stage<=5
	# Keep the existing legal footprint visible after release, only for the
	# immutable committed reservation. This is a view of that one mask,
	# not a live draggable preview, and no new check/cursor badge is drawn.
	var pending:=_pending_settle_cat()
	var board_preview:int=motion.placed_masks[pending] if pending>=0 else motion.preview_mask
	var board_state:int=1 if pending>=0 else (-1 if motion.preview_state==2 else motion.preview_state)
	props.animate(clock,shown_grid,motion.occupancy,goal,board_preview,board_state,reduced_motion)
	env.animate(clock,motion.grid_origin,stage,_sleep_fraction(),reduced_motion)
	touch_query.invalidate()

func _prepare_rug_frame()->void:
	# Fixed world geometry, rather than the translated sun/occupied cells.
	# AABB corners conservatively cover the actual wool and every fringe tuft.
	rug_frame_points.clear()
	for n in [env.rug,env.fringes]:
		if not is_instance_valid(n):continue
		var bb:AABB=n.get_aabb()
		for ix in [0,1]:
			for iy in [0,1]:
				for iz in [0,1]:
					rug_frame_points.append(n.global_transform*(bb.position+Vector3(ix,iy,iz)*bb.size))

func _frame_distance(world_point:Vector3,look:Vector3,frame:Basis,ht:float,aspect:float,xlimit:float,ylimit:float)->float:
	# Solve perspective bounds in the intended camera basis. Increasing only
	# the necessary distance leaves the fixed geometry safe without zoom jumps.
	var q:=frame.transposed()*(world_point-look)
	return maxf(q.z+absf(q.x)/maxf(.01,ht*aspect*xlimit),q.z+absf(q.y)/maxf(.01,ht*ylimit))

func _update_camera(dt:float,snap:bool=false)->void:
	# During a real drag the camera is held fixed so the saved local grab point
	# retains the same ray mapping throughout the entire physical placement.
	if pointer_id!=-99 and not snap:return
	if not snap and _portrait_visible() and book_started>=0. and not reduced_motion and not book_covered_drawn:return
	var sz:=get_viewport().get_visible_rect().size
	var aspect:=maxf(.35,sz.x/maxf(1.0,sz.y))
	# Frame the actual board and the inset waiting spot, rather than a page of
	# empty wood reserved for prose. No auto-reframe while the hand is down.
	# Keep the puzzle readable, but show the deep sill and the cats' faces instead of a flat plan.
	# A small viewpoint change is earned by the player's follow-light tap.
	# During the puzzle (and in reduced motion) the readable axis stays put.
	var gathered:=not reduced_motion and not cover and stage>=6
	var pitch:=1.08 if gathered else 1.18
	var portrait_yaw:=.105 if gathered else 0.
	var fov:=31.5
	var shift:Vector2=motion.grid_origin-GRID
	var game_mid:=Vector3(shift.x,.13,-.90+shift.y)
	var after:=stage>=5 and not cover
	# During the sunshine cue the light moves first, the cats do not.
	# Keep both the real animals and the future target in frame until they
	# move together, including native head/ear height beyond the old boxes.
	var pack_shift:Vector2=motion.pack_origin-GRID
	var pack_mid:=Vector3(pack_shift.x,.13,-.90+pack_shift.y)
	var center:=game_mid.lerp(pack_mid,.60) if after else game_mid
	var look:=Vector3(center.x,.14,center.z+(.94 if not after else .12))
	# Reserve the lower edge only during the first handoff. Do not back
	# the camera away from the finished portrait, or move it under a hand.
	if stage==0 and not after:look.z+=.13
	var span:=7.12 if not after else 6.13
	if cover:look.z+=.10
	if aspect<.92:span=maxf(span,5.55/aspect)
	var ht:=tan(deg_to_rad(fov)*.5)
	var direction:=Vector3(sin(portrait_yaw)*cos(pitch),sin(pitch),cos(portrait_yaw)*cos(pitch))
	var frame:=Basis.looking_at(-direction)
	var distance:=span/(2.*ht)
	# Only actual playable bounds constrain presentation; decorative fringe is
	# allowed to leave the canvas, like a real tabletop seen from above.
	for sx in [-1.,1.]:
		for sz0 in [-1.,1.]:
			var corner:=game_mid+Vector3(sx*2.16,.03,sz0*2.18)
			distance=maxf(distance,_frame_distance(corner,look,frame,ht,aspect,.88,.86))
	if after:
		for dx in [-2.02,2.02]:
			for dz in [-2.02,2.02]:
				var margin_cat:=pack_mid+Vector3(dx,.69,dz)
				distance=maxf(distance,_frame_distance(margin_cat,look,frame,ht,aspect,.87,.83))
	if not after:
		for xx in [-2.00,2.30]:
			var wait_corner:=Vector3(xx,.18,3.62)
			distance=maxf(distance,_frame_distance(wait_corner,look,frame,ht,aspect,.91,.89))
	var eye:=look+direction*distance
	var desired:=Transform3D(frame,eye)
	var a:=1.0 if snap or not camera_initialized else 1.0-exp(-dt*(3.65 if not reduced_motion else 2.6))
	camera_initialized=true
	camera.global_transform=camera.global_transform.interpolate_with(desired,a)
	camera.fov=lerpf(camera.fov,fov,a)

func _advance(dt:float)->void:
	var total:=clampf(dt,0.,.50)
	var left:=total
	while left>.000001:
		var h:=minf(.033333334,left)
		_state_step(h);left-=h
	_sync_actors(total)
	_update_camera(total)
	_update_cues(total)
	_update_hud()
func _state_step(dt:float)->void:
	clock+=dt
	elapsed+=dt
	motion.advance(dt,reduced_motion)
	if cover:
		cover_clock+=dt
		if automatic and cover_clock>2.5:_start_story(false)
		return
	if not transition and not finished and not motion.is_busy():ready_age+=dt
	_transition(dt)
	if automatic and _ready_for_input() and ready_age>1.6:_accept("auto")

func _process(dt:float)->void:
	# Do not turn a renderer/readback stall into seconds of unwanted
	# hovering. Capped resume after window suspension; true simulation
	# is substepped, expensive visual synchronization only once per render.
	var wall:=Time.get_ticks_usec()
	var t:=dt if last_wall_usec<0 else (wall-last_wall_usec)/1000000.
	last_wall_usec=wall
	_advance(clampf(t,0.,.5))


func _set_quiet_portrait(value:bool)->void:
	if value and (not finished or stage!=7 or drawer.visible):return
	if not value:
		welcome_pending=""
		if cast.kit_rig.eye_detail!=null:cast.kit_rig.eye_detail.reset()
		cast.living_stroke.release(clock,true)
	if not value and welcome!=null:welcome.cancel()
	if not value and player_nest!=null:player_nest.cancel()
	quiet_portrait=value
	if is_instance_valid(overlay):overlay.visible=not value
	if value:get_viewport().gui_release_focus()
	# The simulation and real five cat hit areas stay alive when the player
	# elects to remove prose. Nothing auto-advances; blank tap/H/Esc returns.

func _primary()->void:
	if finished and stage==7:_set_quiet_portrait(true)
	elif cover:_start_story(true)
	elif stage>=6 and (finished or _ready_for_input() or stage==7):
		_respond_to_pet(pet_cursor)
		if stage==6:_accept("button")
	else:_accept("button")

func _over_ui(p:Vector2)->bool:
	if drawer.visible and drawer.get_global_rect().has_point(p):return true
	if is_instance_valid(puzzle_strip) and puzzle_strip.is_visible_in_tree() and puzzle_strip.get_global_rect().has_point(p):return true
	for c in [primary,options,replay]:
		if c.is_visible_in_tree() and c.get_global_rect().has_point(p):return true
	return false

func _reject(reason:String)->void:
	rejected_count+=1
	last_rejection=reason
	target_feedback_until=clock+1.55
	ready_age=0.0

func _book_source_hit(p:Vector2)->int:
	if not is_instance_valid(book_source_camera):return -1
	var sz:=get_viewport().get_visible_rect().size
	var sp:=p*Vector2(book_source_view.size)/sz
	var o:=book_source_camera.project_ray_origin(sp);var d:=book_source_camera.project_ray_normal(sp).normalized()
	var nearest:=INF;var picked:=-1
	for row in book_source_pick_rows:
		if row.has("kit_skin_snapshot"):
			var real:Dictionary=cast.kit_rig.ray_pick_snapshot(o,d,row.kit_skin_snapshot)
			if not real.is_empty():
				var dist:float=o.distance_to(real.world)
				if dist<nearest:nearest=dist;picked=4
			continue
		var bb:AABB=row.bb
		if bb.grow(.002).intersects_ray(o,d)==null:continue
		var xf:Transform3D=row.xf;var inv:=xf.affine_inverse()
		var ro:=inv*o;var rd:Vector3=(inv.basis*d).normalized()
		var msh:Mesh=row.mesh;var key:=msh.get_instance_id()
		if not pet_face_cache.has(key):pet_face_cache[key]=msh.get_faces()
		var faces:PackedVector3Array=pet_face_cache[key]
		for k in range(0,faces.size()-2,3):
			var q:Variant=Geometry3D.ray_intersects_triangle(ro,rd,faces[k],faces[k+1],faces[k+2])
			if q is Vector3:
				var dst:float=o.distance_to(xf*q)
				if dst<nearest:nearest=dst;picked=int(row.i)
	return picked

func _pet_at(p:Vector2)->int:
	if book_source_texture_ok and int(book_last.get("branch",0))==1 and float(book_last.get("cover",0.))>.001:
		var uv:=p/get_viewport().get_visible_rect().size
		var across:=.72*(1.-uv.x)+.28*uv.y
		var h:=float(book_last.cover)*1.4-.20
		var old_alpha:=smoothstep(-.125,.125,h-across)
		if old_alpha>=.50:return _book_source_hit(p)
	return _pet_at_live(p)

func _pet_at_live(p:Vector2)->int:
	return int(_material_pet_hit(p).get("cat",-1))

func _material_pet_hit(p:Vector2)->Dictionary:
	return touch_query.resolve(p)

func _material_pet_hit_reference(p:Vector2)->Dictionary:
	var o:=camera.project_ray_origin(p)
	var d:=camera.project_ray_normal(p).normalized()
	var nearest:=INF;var hit:Dictionary={}
	for i in range(5):
		if not motion.visible_cats[i] or not motion.placed[i]:continue
		if i==4 and cast.kit_rig!=null and cast.kit_rig.ready:
			var real:Dictionary=cast.kit_rig.ray_pick(o,d)
			if not real.is_empty():
				var dist:float=o.distance_to(real.world)
				if dist<nearest:nearest=dist;hit=real.duplicate();hit.cat=i
			continue
		var reg:Node3D=cast.physics_visual_root(i)
		if not reg.visible:
			var k:Dictionary=room_kinetics.adapters[i].ray_pick(o,d)
			if not k.is_empty():
				var dk:float=o.distance_to(k.world)
				if dk<nearest:nearest=dk;hit=k.duplicate();hit.cat=i
			continue
		for n in reg.find_children("*","MeshInstance3D",true,false):
			var mi:=n as MeshInstance3D
			if not mi or not mi.mesh or not mi.is_visible_in_tree():continue
			# The visible post-puzzle body, lid and tail can move beyond the
			# frozen GLB local AABB. Broad phase uses WORLD metres, not raw mesh
			# units; only actual current material triangle hits can pick a cat.
			var box:AABB=mi.global_transform*mi.get_aabb()
			if box.grow(.26).intersects_ray(o,d)==null:continue
			var inv:=mi.global_transform.affine_inverse()
			var ro:Vector3=inv*o;var rd:Vector3=(inv.basis*d).normalized()
			var got_deformed:=false
			for si in mi.mesh.get_surface_count():
				var v:=PackedVector3Array()
				if _portrait_visible() and cast.has_method("afternoon_body_vertices"):
					v=cast.afternoon_body_vertices(mi,si)
				if v.is_empty() and si==0 and cast.has_method("story_lid_surface_vertices"):
					v=cast.story_lid_surface_vertices(mi)
				if v.is_empty():continue
				got_deformed=true
				var arr:=mi.mesh.surface_get_arrays(si)
				var idx:PackedInt32Array=arr[Mesh.ARRAY_INDEX] if arr[Mesh.ARRAY_INDEX]!=null else PackedInt32Array()
				var ct:int=idx.size() if not idx.is_empty() else v.size()
				for j in range(0,ct-2,3):
					var ia:=j if idx.is_empty() else idx[j];var ib:=j+1 if idx.is_empty() else idx[j+1];var ic:=j+2 if idx.is_empty() else idx[j+2]
					var q:Variant=Geometry3D.ray_intersects_triangle(ro,rd,v[ia],v[ib],v[ic])
					if q is Vector3:
						var dst:float=o.distance_to(mi.global_transform*q)
						if dst<nearest:nearest=dst;hit={"cat":i,"world":mi.global_transform*q,"part":String(mi.name),"node":mi,"triangle":j/3,"surface":si}
			if got_deformed or mi.get_aabb().intersects_ray(ro,rd)==null:continue
			var key:=mi.mesh.get_instance_id()
			if not pet_face_cache.has(key):pet_face_cache[key]=mi.mesh.get_faces()
			var faces:PackedVector3Array=pet_face_cache[key]
			for j in range(0,faces.size()-2,3):
				var q:Variant=Geometry3D.ray_intersects_triangle(ro,rd,faces[j],faces[j+1],faces[j+2])
				if q is Vector3:
					var dst:float=o.distance_to(mi.global_transform*q)
					if dst<nearest:nearest=dst;hit={"cat":i,"world":mi.global_transform*q,"part":String(mi.name),"node":mi,"triangle":j/3}
	return hit

func _respond_to_pet(i:int,located:bool=false)->bool:
	if i<0 or i>=5:return false
	if not located and i==3 and stage>=6 and _uses_known_right_portrait() and not reduced_motion and touch_settle_driver!=null and not touch_settle_shifted and touch_settle_started<0.:
		touch_settle_requested=true
	pet_cursor=i;pet_last=i;pet_copy_until=clock+1.9
	if i==4 and cast.living_stroke.enabled:general_kit_attention_at=-100. if located else clock
	pet_history.append({"cat":i,"time":clock,"mask":motion.occupancy,"stage":stage})
	if cast.has_method("pet"):cast.pet(i,reduced_motion,located)
	elif cast.has_method("greet"):cast.greet(i,reduced_motion)
	return true

func _pet_target(i:int)->Vector3:
	if i==4 and cast.kit_rig!=null and cast.kit_rig.ready:return cast.kit_rig.head_world()
	var head:=cast.heads[i] as MeshInstance3D
	if head:return head.to_global(head.get_aabb().get_center())
	return cast.targets[i].global_position

func _group_hit(p:Vector2)->bool:
	var picked:int=motion.pick_cat(camera,p)
	if picked>=0 and bool(motion.placed[picked]):return true
	var hit=motion.ray_to_plane(camera,p,RUG_Y)
	if hit==null:return false
	var q:Vector3=hit
	var rel:=Vector2(q.x,q.z)-Vector2(motion.pack_origin)
	return rel.x>=0 and rel.y>=0 and rel.x<4.0 and rel.y<4.0

func _tap(p:Vector2,source:String)->bool:
	if cover:
		_start_story(source not in ["capture","verify","test","auto","benchmark"])
		return true
	if stage==6 and transition and motion._mode=="shuffle":
		var crossing_cat:=_pet_at(p)
		if crossing_cat<0:return false
		queued_moving_pet=crossing_cat;queued_moving_source=source
		return _respond_to_pet(crossing_cat)
	if stage>=6 and (stage==7 or not transition):
		var chosen:=_pet_at(p)
		if chosen<0:
			if quiet_portrait:_set_quiet_portrait(false);return true
			return false
		_respond_to_pet(chosen)
		return _accept(source) if stage==6 else true
	if not _ready_for_input():
		_reject("等猫咪安稳下来")
		return false
	if stage<5 and puzzle_player_open:
		var i:=_active_puzzle_cat()
		if i>=0 and motion.pick_cat(camera,p)==i and cast.has_method("greet"):cast.greet(i,reduced_motion)
		return false
	if stage<5:
		if motion.pick_cat(camera,p)==stage:
			# A curious pat is not permission to solve the puzzle in one click.
			last_rejection="按住它，再拖进属于它的空位。"
			target_feedback_until=clock+1.75
			if cast.has_method("greet"):cast.greet(stage,reduced_motion)
			return false
		if not motion.can_tap(camera,p,stage):
			_reject("拖住垫边的小猫，或轻点它要去的格子。")
			return false
	elif not _group_hit(p):
		_reject("点点太阳里的小猫")
		return false
	return _accept(source)

func _stroke_enabled()->bool:
	# Never apply a live touch to an image hidden by the book transition.
	return cast.living_stroke.enabled and stage>=6 and not cover and (stage==7 or not transition) and not (book_source_texture_ok and float(book_last.get("cover",0.))>.001)

func _pointer_begin(id:int,p:Vector2)->bool:
	if not is_instance_valid(camera) or _over_ui(p) or drawer.visible:return false
	if pointer_id!=-99:
		if id!=pointer_id:
			cast.living_stroke.release(clock,true)
			stroke_origin={};stroke_consumed=false
			if welcome!=null:welcome.cancel()
			if player_nest!=null:player_nest.cancel()
			if pointer_motion and stage<5:motion.begin_pointer(camera,p,id,_active_puzzle_cat())
			motion.cancel_pointer()
			pointer_id=-99
			pointer_motion=false
			_reject("一次只抱一只小猫")
		return false
	if not welcome_pending.is_empty() and welcome!=null:
		welcome_pending=""
		welcome.on_pointer_release(camera,welcome_pending_pixel,true)
	pointer_id=id
	pointer_base=p
	pointer_last=p
	pointer_moved=0.0
	pointer_motion=false
	stroke_origin={};stroke_previous=p;stroke_time=clock;stroke_speed=0.;stroke_consumed=false
	if _stroke_enabled():
		var actual:=_material_pet_hit(p)
		if not actual.is_empty():
			stroke_origin=actual.duplicate()
			if int(actual.cat)==4 and welcome!=null and welcome.active:
				welcome.on_kit_grab();touch_query.invalidate()
				var fresh:=_material_pet_hit(p)
				if int(fresh.get("cat",-1))==4:actual=fresh;stroke_origin=fresh.duplicate()
				else:
					actual.world=cast.kit_rig.skin.to_global(cast.kit_rig.point_of(actual))
					stroke_origin=actual.duplicate()
			if quiet_portrait and welcome!=null and int(actual.cat)==2:
				if welcome.active:welcome.cancel();touch_query.invalidate()
				# The same already verified frontmost white material; keep the
				# explicit R43 face/palm intent, not a duplicate all-cat scan.
				welcome.pointer_intent={}
				var n:String=String(actual.get("part","")).to_lower()
				if welcome._ready_now() and ("forepaw" in n or "paw pillow" in n or "forearm" in n or "pillow side shoulder" in n or "feline skull" in n or "cheek mass" in n or "muzzle" in n or "whisker" in n or "eyelid" in n or "nose" in n or "mouth" in n or "ear cup" in n):
					welcome.pointer_intent={"pixel":p,"hit":{"part":actual.part,"triangle":actual.triangle,"world":actual.world}}
			cast.living_stroke.begin(actual,p,clock,cast)
			_respond_to_pet(int(actual.cat),true)
			if int(actual.cat)==4:cast.kit_rig.quiet_cancel(float(cast._actors[4].pet_at))
			stroke_consumed=true
		elif quiet_portrait and welcome!=null:welcome.on_pointer_press(camera,p)
	elif not cast.living_stroke.enabled and quiet_portrait and finished and stage==7 and player_nest!=null and player_nest.visible and _pet_at_live(p)==4:
		if welcome!=null:welcome.on_kit_grab()
		welcome_grab_root=player_nest.model.global_position
		var h:Dictionary=player_nest.pick(camera.project_ray_origin(p),camera.project_ray_normal(p))
		player_nest.begin(camera,p,h)
	elif quiet_portrait and welcome!=null and not cast.living_stroke.enabled:
		welcome.on_pointer_press(camera,p)
	elif _ready_for_input() and stage<5:
		pointer_motion=motion.begin_pointer(camera,p,id,_active_puzzle_cat())
	return true

func _pointer_move(id:int,p:Vector2)->bool:
	if id!=pointer_id:return false
	pointer_moved=maxf(pointer_moved,p.distance_to(pointer_base))
	pointer_last=p
	if player_nest!=null and player_nest.armed and quiet_portrait:
		player_nest.move(camera,p)
	elif _stroke_enabled():
		var stroke=cast.living_stroke
		if p.distance_squared_to(stroke_previous)>.1:
			var dt:=maxf(.010,clock-stroke_time)
			var speed_now:=p.distance_to(stroke_previous)/dt
			stroke_speed=lerpf(stroke_speed,speed_now,.52)
			stroke_previous=p;stroke_time=clock
		var from_kit:bool=quiet_portrait and player_nest!=null and player_nest.visible and int(stroke_origin.get("cat",-1))==4
		var actual:Dictionary={}
		var sampled:bool=stroke.sample_needed(p,clock) or (stroke.active<0 and p.distance_to(pointer_base)>3.)
		if sampled:actual=_material_pet_hit(p)
		# A slow, short brush over the same actual skin stays a stroke.
		# Continuous departure from the skin or a clearly directed pull
		# transfers authority to the existing persistent physical placement.
		var pulled:bool=from_kit and pointer_moved>=12. and (stroke_speed>125. or pointer_moved>43. or (sampled and int(actual.get("cat",-1))!=4 and pointer_moved>=17.))
		if pulled:
			stroke.clear(4)
			if welcome!=null:welcome.on_kit_grab()
			welcome_grab_root=player_nest.model.global_position
			var rig=cast.kit_rig
			if rig.eye_detail!=null:rig.eye_detail.reset()
			rig.quiet_cancel(float(cast._actors[4].pet_at));rig.quiet_unwind(1.)
			var grab:=stroke_origin.duplicate()
			grab.world=rig.skin.to_global(rig.point_of(grab))
			# The source triangle was actually pressed, not a new hidden guess.
			if player_nest.begin(camera,pointer_base,grab):player_nest.move(camera,p)
			touch_query.invalidate()
		elif sampled:
			if stroke.active>=0 and not actual.is_empty() and int(actual.cat)!=stroke.active:
				stroke.release(clock)
				stroke.begin(actual,p,clock,cast);_respond_to_pet(int(actual.cat),true);stroke_consumed=true
			elif stroke.active>=0:stroke.move(p,clock,actual,cast)
			elif not actual.is_empty():
				stroke.begin(actual,p,clock,cast);_respond_to_pet(int(actual.cat),true);stroke_consumed=true
	elif pointer_motion:
		motion.move_pointer(camera,p,id)
		if motion.dragging_index>=0:first_guide_dismissed=true
		_sync_actors(0)
	return true

func _pointer_end(id:int,p:Vector2,cancel:bool,source:String)->bool:
	if id!=pointer_id:return false
	_pointer_move(id,p)
	var held:=pointer_motion
	var far:=pointer_moved
	var had_stroke:=stroke_consumed
	cast.living_stroke.release(clock,cancel)
	stroke_origin={};stroke_consumed=false
	pointer_id=-99
	pointer_motion=false
	var nest_dragged:=false
	if player_nest!=null and player_nest.armed:
		if cancel:
			nest_dragged=player_nest.dragging
			player_nest.cancel()
		else:nest_dragged=player_nest.release()
	if nest_dragged:
		if not cancel and welcome!=null:
			if cast.kit_rig.has_quiet_pose():
				welcome_pending="release";welcome_pending_root=player_nest.model.global_position;welcome_pending_start=welcome_grab_root
			else:welcome.on_kit_release(welcome_grab_root)
		_sync_actors(0)
		return true
	if held:
		var result:Dictionary=motion.end_pointer(camera,p,id,cancel)
		if result.get("action","none")=="placed":
			_accept(source,true,true)
		elif result.get("action","none")=="returned":
			if not cancel:
				local_stitch.good=false;last_stitch_was_wrong=true
				if local_stitch.lead.length()<8.:local_stitch.lead=Vector2(22,-20)
				if not local_stitch.visible:last_stitch_px=p
			_reject(_placement_feedback(str(result.get("reason","")),true) if not cancel else "已松手取消。小猫回到垫边，可以重新拖。")
		elif not cancel and far<12 and not _over_ui(p):
			_tap(p,source)
	else:
		if had_stroke:
			if not cancel and stage==6 and _ready_for_input():_accept(source)
		elif not cancel and far<12 and not _over_ui(p):_tap(p,source)
	if welcome!=null:
		if not cancel and quiet_portrait and not welcome.pointer_intent.is_empty() and cast.kit_rig.has_quiet_pose():
			welcome_pending="white-touch";welcome_pending_root=player_nest.model.global_position;welcome_pending_pixel=p
			cast.kit_rig.quiet_cancel(float(cast._actors[4].pet_at))
		else:welcome.on_pointer_release(camera,p,cancel)
	if cancel or far>=12:_sync_actors(0)
	return true

func _cancel_pointer()->void:
	if is_instance_valid(cast) and cast.kit_rig!=null and cast.kit_rig.eye_detail!=null:cast.kit_rig.eye_detail.reset()
	general_kit_attention_at=-100.
	if is_instance_valid(cast):cast.living_stroke.release(clock,true)
	white_touch.reset()
	stroke_origin={};stroke_consumed=false;general_kit_attention_at=-100.
	welcome_pending=""
	if welcome!=null:welcome.cancel()
	if player_nest!=null:player_nest.cancel()
	touch_query.invalidate()
	if is_instance_valid(motion):motion.cancel_pointer()
	pointer_id=-99
	pointer_motion=false

func _notification(what:int)->void:
	if what==NOTIFICATION_APPLICATION_FOCUS_OUT:_cancel_pointer()

func _input(event:InputEvent)->void:
	if not is_instance_valid(camera):return
	if event is InputEventKey and event.pressed and not event.echo and puzzle_player_open and stage<=5 and not drawer.visible and not cover:
		if event.keycode>=KEY_1 and event.keycode<=KEY_5:
			_choose_puzzle_cat(int(event.keycode-KEY_1));get_viewport().set_input_as_handled();return
		if event.keycode==KEY_H:
			_toggle_puzzle_hint();get_viewport().set_input_as_handled();return
	if event is InputEventKey and event.pressed and not event.echo and finished:
		if event.keycode==KEY_H or (quiet_portrait and event.keycode in [KEY_ESCAPE,KEY_TAB]):
			_set_quiet_portrait(not quiet_portrait if event.keycode==KEY_H else false)
			get_viewport().set_input_as_handled();return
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
		KEY_SPACE,KEY_ENTER,KEY_KP_ENTER:
			if event.echo:return
			if cover:_start_story(true)
			elif stage>=6 and (stage==7 or _ready_for_input()):
				_respond_to_pet(pet_cursor)
				if stage==6:_accept("keyboard")
			else:_accept("keyboard")
		KEY_LEFT,KEY_RIGHT:
			if stage<6 or event.echo:return
			pet_cursor=posmod(pet_cursor+(-1 if event.keycode==KEY_LEFT else 1),5)
			pet_copy_until=-1.;_update_hud()
		KEY_R:
			if event.echo:return
			_restart(0)
		KEY_M:
			if event.echo:return
			mute_switch.button_pressed=not mute_switch.button_pressed
		_:return
	get_viewport().set_input_as_handled()

func _make_cues()->void:
	var mesh:=ArrayMesh.new()
	var verts:=PackedVector3Array()
	for i in range(36):
		var a:=TAU*float(i)/36.0
		var b:=TAU*float(i+1)/36.0
		var p:=Vector3(pow(sin(a),3),(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))/17.0,0)
		var q:=Vector3(pow(sin(b),3),(13*cos(b)-5*cos(2*b)-2*cos(3*b)-cos(4*b))/17.0,0)
		verts.append(Vector3.ZERO);verts.append(p);verts.append(q)
	var arrays:Array=[]
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX]=verts
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	cue_mesh=mesh
	cue_material=StandardMaterial3D.new()
	cue_material.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	cue_material.cull_mode=BaseMaterial3D.CULL_DISABLED
	cue_material.albedo_color=Color("#df726f")
	for i in range(5):
		var node:=MeshInstance3D.new()
		node.mesh=cue_mesh
		node.material_override=cue_material
		node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		node.visible=false
		add_child(node)
		cue_nodes.append(node)

func _burst(at:Vector3)->void:
	cue_origin=at
	cue_clock=0.0

func _update_cues(dt:float)->void:
	if cue_clock<0:return
	cue_clock+=dt
	for i in range(cue_nodes.size()):
		var n:=cue_nodes[i]
		var u:=clampf((cue_clock-i*.085)/1.4,0.0,1.0)
		n.visible=cue_clock>i*.085 and u<1
		if n.visible:
			var a:=float(i)*TAU/5.0+.4
			var offset:=Vector3(cos(a),0,sin(a))*(.35 if reduced_motion else .28+.35*u)
			offset.y=.1 if reduced_motion else .10+u*.35
			var k:=.14*(1.0-_ease(maxf(0,u-.68)/.32))
			n.global_transform=Transform3D(camera.global_basis.orthonormalized().scaled(Vector3.ONE*k),cue_origin+offset)
	if cue_clock>1.9:cue_clock=-1.0

func _noise_stream(kind:int)->AudioStreamWAV:
	# Original non-melodic room air and a soft contact. No imported score.
	var rng:=RandomNumberGenerator.new()
	rng.seed=81292+kind*345
	var rate:=22050
	var duration:=2.20 if kind==0 else .23
	var n:=int(duration*rate)
	var bytes:=PackedByteArray()
	bytes.resize(n*2)
	var low:=0.0
	var mid:=0.0
	for i in range(n):
		var t:=float(i)/rate
		var v:=rng.randf_range(-1,1)
		low=lerpf(low,v,.013)
		mid=lerpf(mid,v,.19)
		var out:=0.0
		if kind==0:
			out=(low*.52+mid*.07)*pow(sin(PI*float(i)/float(n-1)),.5)*.62
		else:
			out=(low*.64+mid*.22)*exp(-t*16.0)*minf(t*90,1.0)*.65
		bytes.encode_s16(i*2,int(clampf(out,-1,1)*32760))
	var stream:=AudioStreamWAV.new()
	stream.format=AudioStreamWAV.FORMAT_16_BITS
	stream.mix_rate=rate
	stream.data=bytes
	if kind==0:
		stream.loop_mode=AudioStreamWAV.LOOP_FORWARD
		stream.loop_end=n
	return stream

func _begin_audio()->void:
	if audio_started:return
	audio_started=true
	if not mute_switch.button_pressed:hum.play()

func _set_mute(v:bool)->void:
	if v:
		hum.stop()
		voice.stop()
	elif audio_started:hum.play()

func _style(bg:Color,border:Color,r:int=10)->StyleBoxFlat:
	var b:=StyleBoxFlat.new()
	b.bg_color=bg
	b.border_color=border
	b.set_border_width_all(1)
	b.set_corner_radius_all(r)
	b.content_margin_left=14
	b.content_margin_right=14
	b.content_margin_top=7
	b.content_margin_bottom=7
	return b

func _label(content:String,px:int,color:Color=Color("#512d24"))->Label:
	var l:=Label.new()
	l.text=content
	l.add_theme_font_size_override("font_size",px)
	l.add_theme_color_override("font_color",color)
	l.add_theme_color_override("font_outline_color",Color(.99,.90,.74,.82))
	l.add_theme_constant_override("outline_size",3)
	l.mouse_filter=Control.MOUSE_FILTER_IGNORE
	return l

func _button(content:String,bright:bool=false)->Button:
	var b:=Button.new()
	b.text=content
	b.focus_mode=Control.FOCUS_ALL
	b.custom_minimum_size=Vector2(92,44)
	var ink:=Color("#fff5df") if bright else Color("#603a2b")
	b.add_theme_stylebox_override("normal",_style(Color("#b05b43") if bright else Color(.99,.90,.75,.94),Color("#8a4836")))
	b.add_theme_stylebox_override("hover",_style(Color("#c26a4b") if bright else Color("#fff0cf"),Color("#a05f43")))
	b.add_theme_stylebox_override("pressed",_style(Color("#934631") if bright else Color("#ead1a9"),Color("#a05f43")))
	var focus:=_style(Color.TRANSPARENT,Color("#7e4e37"))
	focus.set_border_width_all(3)
	b.add_theme_stylebox_override("focus",focus)
	for k in ["font_color","font_hover_color","font_pressed_color","font_focus_color"]:b.add_theme_color_override(k,ink)
	return b

func _paper_card()->Panel:
	var p:=Panel.new()
	p.mouse_filter=Control.MOUSE_FILTER_IGNORE
	var s:=_style(Color("#fbf1e1e8"),Color("#bc9e80a8"),9)
	s.shadow_color=Color(.19,.10,.07,.12)
	s.shadow_size=2
	s.shadow_offset=Vector2(0,2)
	p.add_theme_stylebox_override("panel",s)
	return p

func _ink_on_paper(lbl:Label)->void:
	lbl.add_theme_constant_override("outline_size",0)
	lbl.add_theme_color_override("font_shadow_color",Color.TRANSPARENT)

func _build_hud()->void:
	var book_layer:=CanvasLayer.new();book_layer.name="AfternoonWindowBetweenPages";book_layer.layer=1;add_child(book_layer)
	book_veil=ColorRect.new();book_veil.name="WarmWindowTimeCut";book_layer.add_child(book_veil)
	book_veil.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT);book_veil.mouse_filter=Control.MOUSE_FILTER_IGNORE
	book_veil_mat=ShaderMaterial.new();book_veil_mat.shader=WindowVeil;book_veil.material=book_veil_mat;book_veil.visible=false
	var layer:=CanvasLayer.new();layer.layer=2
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
	title=_label("小猫挤一挤",52,Color("#673824"))
	title.add_theme_font_override("font",serif)
	overlay.add_child(title)
	title_sub=_label("谁 都 想 睡 在 太 阳 底 下",20,Color("#86503b"))
	overlay.add_child(title_sub)
	status_card=_paper_card()
	overlay.add_child(status_card)
	status=_label("",15,Color("#4b3027"))
	_ink_on_paper(status)
	overlay.add_child(status)
	meter=ProgressBar.new()
	meter.min_value=0
	meter.max_value=16.0
	meter.show_percentage=false
	for key in ["background","fill"]:
		var bar:=_style(Color(.53,.31,.22,.24) if key=="background" else Color("#a85239"),Color.TRANSPARENT,2)
		bar.content_margin_top=0
		bar.content_margin_bottom=0
		meter.add_theme_stylebox_override(key,bar)
	meter.mouse_filter=Control.MOUSE_FILTER_IGNORE
	overlay.add_child(meter)
	story_card=_paper_card()
	overlay.add_child(story_card)
	story_box=VBoxContainer.new()
	story_box.mouse_filter=Control.MOUSE_FILTER_IGNORE
	story_box.add_theme_constant_override("separation",6)
	overlay.add_child(story_box)
	heading=_label("",27,Color("#632f29"))
	heading.add_theme_font_override("font",serif)
	_ink_on_paper(heading)
	heading.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	story_box.add_child(heading)
	caption=_label("",16,Color("#513027"))
	_ink_on_paper(caption)
	caption.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	story_box.add_child(caption)
	action_box=VBoxContainer.new()
	action_box.mouse_filter=Control.MOUSE_FILTER_IGNORE
	action_box.add_theme_constant_override("separation",5)
	overlay.add_child(action_box)
	help=_label("拖到发光格 · 轻点辅助",13,Color("#6a4336"))
	help.horizontal_alignment=HORIZONTAL_ALIGNMENT_RIGHT
	action_box.add_child(help)
	primary=_button("开始午后",true)
	primary.custom_minimum_size.x=168
	action_box.add_child(primary)
	primary.pressed.connect(_primary)
	replay=_button("再睡一遍",true)
	action_box.add_child(replay)
	replay.pressed.connect(func():_restart(0))
	options=_button("选项",false)
	overlay.add_child(options)
	options.pressed.connect(func():_show_options(not drawer.visible))
	drawer=PanelContainer.new()
	drawer.add_theme_stylebox_override("panel",_style(Color(.99,.92,.80,.97),Color("#ae7859")))
	drawer.visible=false
	overlay.add_child(drawer)
	var stack:=VBoxContainer.new()
	stack.add_theme_constant_override("separation",8)
	drawer.add_child(stack)
	stack.add_child(_label("午 后 小 日 记",15,Color("#774634")))
	chapter_menu=OptionButton.new()
	for s in ["01 小黑猫","02 三花猫","03 小白猫","04 灰猫与橘猫","05 太阳挪一挪","06 午安"]:
		chapter_menu.add_item(s)
	chapter_menu.custom_minimum_size=Vector2(153,40)
	stack.add_child(chapter_menu)
	chapter_menu.item_selected.connect(func(i:int):_restart(CHAPTERS[i]);_show_options(false))
	motion_switch=CheckButton.new()
	motion_switch.text="轻动效"
	motion_switch.custom_minimum_size=Vector2(153,38)
	stack.add_child(motion_switch)
	motion_switch.toggled.connect(func(v:bool):reduced_motion=v)
	font_menu=OptionButton.new()
	for label in ["字号：标准","字号：大字","字号：特大"]:font_menu.add_item(label)
	font_menu.custom_minimum_size=Vector2(153,36)
	stack.add_child(font_menu)
	font_menu.item_selected.connect(func(i:int):_set_text_mode(i))
	mute_switch=CheckButton.new()
	mute_switch.text="静音"
	mute_switch.custom_minimum_size=Vector2(153,38)
	stack.add_child(mute_switch)
	mute_switch.toggled.connect(_set_mute)
	for check in [motion_switch,mute_switch]:
		check.add_theme_color_override("font_color",Color("#623a2b"))
		check.add_theme_color_override("font_hover_color",Color("#623a2b"))
	var restart_menu:=_button("从头再来")
	stack.add_child(restart_menu)
	var assist:=_button("辅助安置 · 空格")
	stack.add_child(assist)
	assist.pressed.connect(func():_show_options(false);_primary())
	restart_menu.pressed.connect(func():_restart(0);_show_options(false))
	local_stitch=LocalStitch.new()
	local_stitch.mouse_filter=Control.MOUSE_FILTER_IGNORE
	local_stitch.visible=false
	overlay.add_child(local_stitch)
	guide=DragGuide.new()
	guide.mouse_filter=Control.MOUSE_FILTER_IGNORE
	overlay.add_child(guide)
	guide.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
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
	voice.volume_db=-21
	var Strip=load("res://assets/props/m_choice_strip.gd")
	if Strip:
		puzzle_strip=Strip.new();puzzle_strip.name="PuzzleChoiceStrip"
		overlay.add_child(puzzle_strip);puzzle_strip.call("create")
		puzzle_strip.connect("cat_chosen",_choose_puzzle_cat)
		puzzle_strip.connect("hint_requested",_toggle_puzzle_hint)
	overlay.resized.connect(_layout_hud)
	_layout_hud()

func _show_options(v:bool)->void:
	_cancel_pointer()
	drawer.visible=v
	options.text="收起" if v else "选项"
	if v:chapter_menu.grab_focus()
	else:options.grab_focus()
	_update_hud()

func _set_text_mode(i:int)->void:
	text_mode=clampi(i,0,2)
	paper_key=""
	_layout_hud()
	_update_hud()

func _settle_counter_layout()->void:
	# Godot reshapes the previous font on a deferred layout pass. Without
	# this second contraction a large→standard switch can retain the old
	# Control width even though the glyphs already use the correct size.
	if is_instance_valid(status):status.reset_size()

func _pending_settle_cat()->int:
	if not honest_settle_feedback or not puzzle_player_open:return -1
	var i:int=motion.moving_index
	# Motion's first physical hit may be only the tail. Neither the
	# internal committed mask nor landed=1 (first hit) means the root
	# has completed its old actual seat/align route. Never gate input.
	if i>=0 and i<5 and motion._mode in ["settle","seat-align"] and bool(motion.placed[i]) and motion.placed_masks[i]>0:return i
	return -1

func _settled_display_mask()->int:
	var i:=_pending_settle_cat()
	return motion.occupancy & ~int(motion.placed_masks[i]) if i>=0 else motion.occupancy

func _counter_text()->String:
	var split:="\n" if status_stacked else "    "
	var pending:=_pending_settle_cat()
	if pending>=0:
		# Acceptance is immediate, and the strip says which cat is settling.
		# The visual bar still counts only seated cats' actual filled cells.
		return "已安置猫  %d/5%s已预留  %d格"%[_placed_cats()-1,split,_count_cells(motion.placed_masks[pending])]
	return "已安置猫  %d/5%s已填格  %d/16"%[_placed_cats(),split,_count_cells(motion.occupancy)]

func _fit_paper()->void:
	if cover or not is_instance_valid(story_card):return
	var sig:=str(paper_width)+"/"+str(text_mode)+"/"+heading.text+"/"+caption.text
	if sig!=paper_key:
		paper_key=sig
		var w:=maxf(32,paper_width-28)
		var hf:Font=heading.get_theme_font("font")
		var cf:Font=caption.get_theme_font("font")
		var hs:int=heading.get_theme_font_size("font_size")
		var cs:int=caption.get_theme_font_size("font_size")
		var hh:=hf.get_multiline_string_size(heading.text,HORIZONTAL_ALIGNMENT_LEFT,w,hs).y
		var ch:=cf.get_multiline_string_size(caption.text,HORIZONTAL_ALIGNMENT_LEFT,w,cs).y
		paper_height=maxf(57.0,ceilf(hh+ch+25.0))
		story_card.size=Vector2(paper_width,paper_height)
		story_box.size=Vector2(w,paper_height-14)
	var sz:=overlay.size
	# Keep the explicit one-key alternate out of the kitten's reachable
	# corner on compact landscape. The player can always grasp the actual cat.
	var action_h:=0.
	var visible_actions:=0
	for child in [help,primary,replay]:
		if child.visible:
			action_h+=child.get_combined_minimum_size().y
			visible_actions+=1
	action_h=maxf(42.,action_h+maxi(0,visible_actions-1)*5.)
	action_box.size=Vector2(174.,action_h)
	var action_default:=Vector2(sz.x-paper_pad-174.,sz.y-(11. if paper_compact else 16.)-action_h)
	var action_goal:=action_default
	if paper_compact and stage<7 and not transition and pointer_id==-99 and not camera.is_position_behind(_target()):
		var goal_px:=camera.unproject_position(_target())
		if Rect2(action_default,Vector2(174,action_h)).grow(8.).has_point(goal_px):
			action_goal.y=options.position.y+options.size.y+10.
	if pointer_id==-99:action_box.position=action_goal
	var top:=maxf(status_card.position.y+status_card.size.y+9,options.position.y+options.size.y+9)
	var low:=sz.y-paper_height-(88.0 if paper_narrow else 15.0)
	var preferred:=Vector2(paper_pad,top if paper_narrow else low)
	var other:=Vector2(paper_pad,low if paper_narrow else top)
	# In the small landscape/portrait window a waiting cat can be just
	# underneath one of the old fixed prose positions. Choose the opposite
	# anchor only when a genuine goal would be hidden. Freeze choice in drag.
	if stage<7 and not transition and pointer_id==-99 and not camera.is_position_behind(_target()):
		var hit:=camera.unproject_position(_target())
		if Rect2(preferred,Vector2(paper_width,paper_height)).grow(9).has_point(hit) and not Rect2(other,Vector2(paper_width,paper_height)).grow(9).has_point(hit):
			preferred=other
	elif pointer_id!=-99:
		preferred=story_card.position
	story_card.position=preferred
	story_box.position=preferred+Vector2(14,8)

func _layout_hud()->void:
	if not is_instance_valid(overlay):return
	var sz:=overlay.size
	if sz.x<1:sz=get_viewport().get_visible_rect().size
	var narrow:=sz.x<sz.y
	var pad:=18.0 if narrow else 34.0
	title.position=Vector2(pad,sz.y-240 if narrow else sz.y-155)
	title.add_theme_font_size_override("font_size",47 if narrow else 62)
	title_sub.position=Vector2(pad,sz.y-167 if narrow else sz.y-68)
	title_sub.add_theme_font_size_override("font_size",14 if narrow else 18)
	var compact:=sz.y<470.0
	if compact:pad=14.
	var opt_w:=76.0 if narrow or compact else 92.0
	options.custom_minimum_size.x=opt_w
	options.size=Vector2(opt_w,44)
	options.position=Vector2(sz.x-pad-opt_w,16)
	var scale_font:float=FONT_SCALES[text_mode]
	var stat_font:=roundi((13.0 if sz.x<420.0 else 15.0)*scale_font)
	status.add_theme_font_size_override("font_size",stat_font)
	var sf:Font=status.get_theme_font("font")
	var available:=maxf(112.0,sz.x-2*pad-opt_w-12.0)
	var single_w:=ceilf(sf.get_string_size("已安置猫  5/5    已填格  16/16",HORIZONTAL_ALIGNMENT_LEFT,-1,stat_font).x)+26.0
	status_stacked=single_w>available
	status.text=_counter_text()
	status.reset_size()
	var stw:=minf(available,ceilf(sf.get_string_size("已填格  16/16",HORIZONTAL_ALIGNMENT_LEFT,-1,stat_font).x)+29.) if status_stacked else single_w
	var sth:=ceilf(sf.get_height(stat_font))*(2.0 if status_stacked else 1.0)+(21.0 if status_stacked else 20.0)
	status_card.position=Vector2(pad,15)
	status_card.size=Vector2(stw,sth)
	status.position=status_card.position+Vector2(12,4)
	call_deferred("_settle_counter_layout")
	meter.position=status_card.position+Vector2(12,sth-8.0)
	meter.size=Vector2(stw-24,3)
	paper_pad=pad
	paper_compact=compact
	paper_narrow=narrow
	paper_width=minf(sz.x-pad*2,292.0) if narrow else (minf(232.,sz.x*.36) if compact else clampf(sz.x*.24,235.,290.))
	story_box.add_theme_constant_override("separation",1)
	heading.add_theme_font_size_override("font_size",roundi((20.0 if compact else (21.0 if narrow else 24.0))*scale_font))
	caption.add_theme_font_size_override("font_size",roundi((14.0 if compact else (15.0 if narrow else 16.0))*scale_font))
	paper_key=""
	drawer.position=Vector2(sz.x-pad-maxf(185.0,drawer.size.x),maxf(4.,minf(70.,sz.y-drawer.get_combined_minimum_size().y-6.)))
	action_box.position=Vector2(sz.x-pad-174,sz.y-84)
	action_box.size=Vector2(174,64)
	if is_instance_valid(puzzle_strip):puzzle_strip.call("position_for",sz,scale_font)
	_fit_paper()

func _count_cells(mask:int)->int:
	var n:=0
	for i in range(16):
		if (mask&(1<<i))!=0:n+=1
	return n

func _placed_cats()->int:
	var n:=0
	for placed in motion.placed:n+=int(bool(placed))
	return n

func _placement_feedback(reason:String,after_return:bool=false)->String:
	match reason:
		"ok":return "落点对了。松手后，小猫会躺进亮格。"
		"out-of-board":return "有一部分还在毯外，把整只猫移进亮格。"
		"occupied-conflict":return "这里有别的猫了，移到还空着的亮格。"
		"wrong-shape-home":return "这个形状放不下，找同轮廓的亮格。"
		"off-grid-center":return "再挪一点，让小猫和格线对齐。"
		"multi-pointer":return "一次只抱一只小猫。"
		"pointer-cancel":return "已取消，可以重新拖。"
	return "小猫回到垫边，重新拖到同形的亮格。" if after_return else "沿亮格移动，整只猫都要在里面。"

func _update_first_guide(ready:bool)->void:
	var age:=ready_age-.55
	var show:bool=ready and not puzzle_player_open and stage==0 and not first_guide_dismissed and pointer_id==-99 and not drawer.visible and age>=0.0 and age<4.0
	guide.visible=show
	if not show:return
	var mask:int=motion.goal_mask(0)
	var center:=Vector3.ZERO
	var count:=0
	for i in range(16):
		if (mask & (1<<i))!=0:
			center+=props.cell_anchors[i].global_position
			count+=1
	if count==0:
		guide.visible=false
		return
	center/=float(count)
	guide.from_point=camera.unproject_position(_target())
	guide.to_point=camera.unproject_position(center)
	guide.gentle=reduced_motion
	guide.age=age
	guide.opacity=.86 if reduced_motion else .82*minf(1.,age/.28)*clampf((4.0-age)/.5,0.,1.)
	guide.queue_redraw()

func _group_cue(center:Vector2)->PackedVector2Array:
	# Native shapes all remain in the physical 4x4 cells and at most .703m
	# above the rug. Project the actual translated pack volume with a small
	# generous envelope, so the decorative strokes cannot overlap any cats.
	var origin:Vector2=motion.pack_origin
	var mn:=Vector2(INF,INF)
	var mx:=Vector2(-INF,-INF)
	for x in [-.10,4.10]:
		for z in [-.10,4.10]:
			for y in [.05,.81]:
				var p:=camera.unproject_position(Vector3(origin.x+x,y,origin.y+z))
				mn=mn.min(p)
				mx=mx.max(p)
	var safe:=Rect2(mn,mx-mn).grow(6.0)
	return PackedVector2Array([safe.position-center,Vector2(safe.end.x,safe.position.y)-center,safe.end-center,Vector2(safe.position.x,safe.end.y)-center])

func _update_local_stitch()->void:
	if not is_instance_valid(local_stitch):return
	var on:bool=motion.dragging_index>=0 and motion.preview_state!=0 and not drawer.visible
	if on:
		var i:int=motion.dragging_index
		var mask:int=motion.preview_mask if motion.preview_mask!=0 else motion.preview_clipped_mask
		var screen:=get_viewport().get_visible_rect().size
		var best:=INF
		var anchor:=pointer_last
		var tag:=anchor+Vector2(33,-28.)
		var protect:=Rect2(camera.unproject_position(motion.positions[i])+Vector2(-24,-24),Vector2(48,48))
		var skull=cast.heads[i] as MeshInstance3D
		if skull:
			var box:=skull.get_aabb()
			var h:=camera.unproject_position(skull.to_global(box.get_center()))
			protect=Rect2(h-Vector2.ONE*16.,Vector2.ONE*32.)
			for corner in range(8):protect=protect.expand(camera.unproject_position(skull.to_global(box.get_endpoint(corner))))
			protect=protect.grow(20.)
		for k in range(16):
			if not (mask&(1<<k)):continue
			var cell_world:Vector3=props.cell_anchors[k].global_position
			var cell_center_px:=camera.unproject_position(cell_world)
			for q in [Vector2i.UP,Vector2i.RIGHT,Vector2i.DOWN,Vector2i.LEFT]:
				var neighbor:=Vector2i(k%4,k/4)+Vector2i(q)
				if neighbor.x>=0 and neighbor.x<4 and neighbor.y>=0 and neighbor.y<4 and (mask&(1<<(neighbor.y*4+neighbor.x))):continue
				var p:=camera.unproject_position(cell_world+Vector3(.5*float(q.x),0.,.5*float(q.y)))
				var dir:Vector2=(p-cell_center_px).normalized()
				var center:Vector2=(p+dir*23.).clamp(Vector2(15,15),screen-Vector2(15,15))
				var score:=p.distance_to(pointer_last)+(.015*center.distance_to(pointer_last))
				if protect.has_point(center):score+=900.
				if _over_ui(center):score+=600.
				if score<best:best=score;anchor=p;tag=center
		if mask==0 and protect.has_point(tag):
			var away:Vector2=(anchor-protect.get_center()).normalized()
			if away.length()<.5:away=Vector2.RIGHT
			tag=anchor+away*48.
		last_stitch_px=anchor.clamp(Vector2(14,14),screen-Vector2(14,14))
		local_stitch.lead=tag.clamp(Vector2(13,13),screen-Vector2(13,13))-last_stitch_px
		last_stitch_was_wrong=motion.preview_state==2
		local_stitch.good=not last_stitch_was_wrong
	var returning:bool=motion.feedback_phase=="returning" and last_stitch_was_wrong
	local_stitch.visible=(on or returning) and not drawer.visible
	if local_stitch.visible:
		local_stitch.position=last_stitch_px
		local_stitch.queue_redraw()

func _update_hud()->void:
	if not is_instance_valid(overlay):return
	var dragging:bool=motion.dragging_index>=0
	var ready:=_ready_for_input() and not dragging
	var pending:=_pending_settle_cat()
	if is_instance_valid(puzzle_strip):
		puzzle_strip.visible=puzzle_player_open and stage<=5 and not cover and not drawer.visible
		if puzzle_strip.visible:puzzle_strip.call("refresh",motion.placed,int(motion.active_index),ready,puzzle_hint_on,pending)
	title.visible=cover
	title_sub.visible=cover
	var wants_paper:bool=not cover and (finished or stage>=5 or (motion.feedback_phase in ["returning","recalling"]) or clock<target_feedback_until or (not dragging and not transition and (ready_age<4.5 or ready_age>8.)))
	story_box.visible=wants_paper
	status.visible=not cover
	status_card.visible=not cover
	story_card.visible=wants_paper
	meter.visible=not cover
	primary.visible=(cover or (ready and stage>=5) or (finished and stage==7)) and not drawer.visible
	replay.visible=(stage==7 or (stage==6 and ready)) and not cover and not drawer.visible
	help.visible=(cover or finished) and not drawer.visible
	primary.text="静静看一会儿" if finished and stage==7 else "开始午后" if cover else ("辅助安置 · 空格" if stage<5 else "一起追光" if stage==5 else "摸摸"+CAT_SHORT[pet_cursor])
	help.text="点画面 · 空格" if cover else ("静观时点空白处返回" if finished else "← → 选猫 · 空格轻摸 · R 重来")
	if not cover:
		var count_copy:=_counter_text()
		if status.text!=count_copy:
			status.text=count_copy
			status.reset_size()
		meter.value=_count_cells(_settled_display_mask())
		var display_stage:=stage-1 if pending>=0 else stage
		chapter_menu.select(0 if display_stage==0 else (1 if display_stage==1 else (2 if display_stage==2 else (3 if display_stage<=4 else (4 if display_stage==5 else 5)))))
		if intro:
			heading.text="今天的太阳"
			caption.text="午后，天窗漏下一块暖暖的太阳。猫咪们都来了。"
		elif motion.feedback_phase=="recalling" and stage<5:
			heading.text="已取回，可以重放"
			caption.text="等"+CAT_SHORT[int(motion.active_index)]+"回到垫边，再拖到合适的空格。"
		elif motion.feedback_phase=="returning" and stage<5:
			heading.text="回垫边歇一下"
			caption.text="这里放不下。回到原处，就可以再抓。"
		elif dragging and stage<5:
			var valid:bool=motion.preview_state==1
			heading.text="可以松手了" if valid else "移动中的"+["小黑猫","三花猫","小白猫","灰猫","小橘猫"][stage]
			var reason:String=str(motion.feedback_reason) if has_r4_reasons else ""
			caption.text="抱着走，靠近绣线里的空位。" if reason=="carrying-to-sun" else _placement_feedback("ok" if valid else reason)
		elif clock<target_feedback_until and stage<5 and not transition:
			heading.text=NAMES[stage]
			caption.text=last_rejection
		elif stage>=6 and clock<pet_copy_until and pet_last>=0:
			heading.text=CAT_SHORT[pet_last]+"的午安"
			# Do not narrate an unseen hug or dictate a relationship. The animals,
			# not a claim on the card, carry this small optional scene.
			caption.text="再待一会儿，或点点别的小猫。"
		elif transition:
			if stage==5 and substep>=1:
				heading.text="太阳慢慢挪呀挪"
				caption.text="光斑慢慢走了，猫咪们还躺在原来的地方。"
			elif stage==6:
				heading.text="过了一小会儿"
				caption.text="窗边那块暖光，刚好睡得下。"
			elif stage==7:
				heading.text="轻轻说声午安"
				caption.text=SHOTS[6]
			else:
				heading.text=NAMES[maxi(0,stage-1)]
				caption.text=SHOTS[maxi(0,stage-1)]
		else:
			heading.text=["长条光斑","给三花留个拐角","一团暖光","花尾绕个弯","刚好一格","阳光往那边挪了","你想摸摸谁？","午安，小猫"][stage]
			caption.text=["按住小黑猫，拖进右边的长格。","按住三花，给伸出的爪留个拐角。","把困困的小白放进方形空位。","轮到灰猫，找一块拐弯的空位。","把小橘抱进最后一格。","点一下猫群，陪它们追上这束光。","摸摸其中一只，看看它怎么和你道午安。","想再摸摸哪只都可以，也可以重新铺这张毯。"][stage]
	if puzzle_player_open and stage<5 and not cover and not transition and not dragging and motion.feedback_phase not in ["returning","recalling"]:
		if clock<target_feedback_until and not last_rejection.is_empty():
			heading.text="慢慢试";caption.text=last_rejection
		elif stage==0:
			heading.text="把暖垫拼满"
			caption.text="上方任选一只猫，拖到合适的空格。点已放的猫名可以换位置。"
		else:
			heading.text="再试一只"
			caption.text="顺序由你。想换位置，点上方已放的猫；需要帮忙再点提示。"
	if pending>=0 and stage==5:
		# Reuse the already-visible final story card. No premature solved
		# caption, no new panel, and no action gate other than the old one.
		heading.text=CAT_SHORT[pending]+"正在安顿"
		caption.text="已为它留好%d格，落稳后就齐了。"%_count_cells(motion.placed_masks[pending])
	if puzzle_player_open and stage==5 and ready:
		heading.text="暖垫正好填满"
		caption.text="要换还可以重摆。准备好时，点「一起追光」进入猫咪的下午。"
	_fit_paper()
	_update_local_stitch()
	_update_first_guide(ready)
	# A cat is the focus, not a permanent ring. Show extra directional help
	# only when requested/idle, retain the clear target for group actions.
	var visible_target:=ready and (stage>=5 or (not puzzle_player_open and (ready_age>8.0 or clock<target_feedback_until))) and not drawer.visible and not camera.is_position_behind(_target())
	marker.group_corners=PackedVector2Array()
	if visible_target:
		var pix:=camera.unproject_position(_target())
		visible_target=get_viewport().get_visible_rect().grow(-24).has_point(pix)
		if visible_target:
			marker.position=pix
			if stage>=5:marker.group_corners=_group_cue(pix)
	marker.active=visible_target
	marker.radius=29.0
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
	if stage>=7:return false
	if camera.is_position_behind(_target()):return false
	var px:=camera.unproject_position(_target())
	return get_viewport().get_visible_rect().grow(-23).has_point(px) and not _over_ui(px)

func _drag_start(index:int,root_world:Vector3,source:String="verify")->Vector2:
	var p:=camera.unproject_position(cast.targets[index].global_position)
	_pointer_begin(-2,p)
	var dest:Vector2=motion.drag_target_pixel(camera,index,root_world)
	_pointer_move(-2,dest)
	_settle(.58)
	return dest

func _verify()->void:
	automatic=false
	_restart(0)
	_check(_run_to(func():return _ready_for_input()),"intro and actual entrance complete")
	_settle(.5)
	_check(stage==0 and motion.occupancy==0 and accepted_count==0 and _goal_id()=="black","initial board is genuinely empty")
	_settle(1.10)
	_check(cast.has_method("r8_probe"),"R8 art adapter supplies five individual loaded meshes")
	if cast.has_method("r8_probe"):
		for cat_index in range(5):
			var probe:Dictionary=cast.r8_probe(cat_index)
			var asset:String="res://assets/r8-cats/"+IDS[cat_index]+".glb"
			_check(probe.get("id","")==IDS[cat_index] and int(probe.get("actual_mesh_count",0))>0 and probe.get("source_sha256","")==FileAccess.get_sha256(asset),"real approved R04 model for "+IDS[cat_index])
	var visual_samples:=pose_evaluations
	for duplicate_notification in range(8):_sync_actors(0.0)
	_check(pose_evaluations==visual_samples,"R5b input notifications without elapsed time never add spring or pose steps")
	_advance(1.0/60.0)
	_check(pose_evaluations==visual_samples+1,"R5b one elapsed game tick advances the output pose exactly once")
	_check(guide.visible and guide.from_point.distance_to(guide.to_point)>60.0 and motion.occupancy==0,"R4 noninteractive first-use guide to actual target cells")
	_check(status_card.visible and story_card.visible and status_card.mouse_filter==Control.MOUSE_FILTER_IGNORE and story_card.mouse_filter==Control.MOUSE_FILTER_IGNORE,"R8 concise first-use cue is legible and does not intercept dragging")
	# Real projected press and preserved grab offset, wrong shape in free board.
	var p:=_drag_start(stage,motion.home(stage)+Vector3(-1,0,0))
	_check(motion.dragging_index==0 and motion.preview_state==2,"actual black lift and invalid footprint preview")
	var coat:Dictionary=grip_feedback.probe()
	_check(coat.active==0 and coat.assigned==PackedInt32Array([0,0,0,0,0]) and coat.counts[0]>0 and coat.all_original and coat.binding_writes==0,"U invalid target is tracked without repainting the actual first cat mesh set")
	var writes_before:int=coat.binding_writes
	for repeated_event in range(5):_sync_actors(0.0)
	_check(grip_feedback.probe().binding_writes==writes_before,"R5c duplicate updates never rebind the same feedback materials")
	_pointer_end(-2,p,false,"verify")
	_check(stage==0 and motion.occupancy==0 and accepted_count==0,"wrong free column returns and never advances")
	_check(_run_to(func():return _ready_for_input(),5),"wrong drop returns to wait")
	# A release at a valid home is still invalid if the input was cancelled.
	p=_drag_start(0,motion.home(0))
	_check(motion.dragging_index==0 and motion.preview_state==1,"valid footprint preview before cancellation")
	_check(grip_feedback.probe().active==-1 and grip_feedback.probe().others_original,"R5c legal destination restores every original surface overlay before release")
	_pointer_end(-2,p,true,"verify")
	_check(stage==0 and motion.occupancy==0,"valid-position pointer cancel never commits")
	_check(grip_feedback.probe().active==-1 and grip_feedback.probe().others_original,"R5c cancellation is visually and logically clean")
	_check(_run_to(func():return _ready_for_input(),5),"canceled cat returns")
	var counts:=[4,8,12,15,16]
	for i in range(5):
		_check(stage==i and _ready_for_input() and _goal_id()==IDS[i],"goal "+IDS[i])
		_settle(.45)
		_check(_visible_goal(),"world projected actual target "+IDS[i])
		if i==2:
			var occupied:Vector3=motion.world_home(i,motion.pack_origin)+Vector3(1,0,-2)
			var bad:Dictionary=motion.candidate(i,occupied)
			_check(not bad.valid and not motion.commit(i,occupied,"verify"),"wrong overlapping footprint rejected without placement")
			_check(_count_cells(motion.occupancy)==counts[i-1],"occupied cells unchanged after rejection")
		if i in [0,2,3]:
			p=_drag_start(i,motion.home(i))
			_check(motion.dragging_index==i and motion.preview_state==1,"real correct drag shape "+IDS[i])
			_pointer_end(-2,p,false,"verify")
			_check(stage==i+1,"actual drag committed "+IDS[i])
		elif i==1:
			var mask:int=motion.goal_mask(i)
			var cell:=-1
			for j in range(16):
				if mask&(1<<j):cell=j;break
			var ghost:Vector3=props.cell_anchors[cell].global_position
			_check(_tap(camera.unproject_position(ghost),"verify"),"actual plane ghost click")
		else:
			_check(_accept("verify"),"keyboard/button uses same exact occupancy commit")
		_check(not _accept("verify"),"transition rejects duplicate input")
		_check(_count_cells(motion.occupancy)==counts[i],"exact unique occupied count after "+IDS[i])
		_update_hud()
		_check(status.text.contains("已安置猫  %d/5"%[i+1]) and status.text.contains("已填格  %d/16"%counts[i]),"R4 labeled counters grounded in board state "+IDS[i])
		_check(_run_to(func():return _ready_for_input() or finished,30),"continuous placement and next entrance "+IDS[i])
	_check(motion.occupancy==65535 and motion.placement_log.size()==5,"five genuine placements tile 16/16 uniquely")
	var masks_good:=true
	var masks:=0
	for ev in motion.placement_log:
		masks_good=masks_good and (masks&int(ev.mask))==0
		masks|=int(ev.mask)
	_check(masks_good and masks==65535,"actual placement log has no duplicate cells")
	_check(stage==5 and (motion.invite_sun_active or motion.sun_shifted) and motion.pack_origin.distance_to(GRID)<.001,"immediate interactive sunlight invitation; all real cats remain in original pack until touch")
	_check(_tap(camera.unproject_position(_group_target()),"verify"),"actual shared pack click")
	_check(_run_to(func():return _ready_for_input(),10),"all five cats really moved")
	_check(stage==6 and motion.pack_origin.distance_to(GRID+SHIFT)<.001,"all cats moved as one pack exactly .5,.9")
	var fit:=true;var changed:=0
	for i in range(5):
		fit=fit and motion.positions[i].distance_to(motion.home(i))<.006
		var expected:Dictionary=afternoon_driver.sample_pose(i,1.,reduced_motion,afternoon_layout) if afternoon_driver!=null else {}
		var at:Vector3=motion.home(i)+Vector3(expected.get("offset",Vector3.ZERO))
		fit=fit and cast.cats[i].global_position.distance_to(at)<.006
		if cast.cats[i].global_position.distance_to(motion.home(i))>.07 or absf(float(expected.get("yaw",0.)))>.15:changed+=1
	_check(fit and changed>=4 and motion.occupancy==65535,"full signed puzzle stays canonical; post-puzzle native portrait really changes at least four actors")
	_check(not props.grid_mesh.visible,"stitches really disappeared after the voluntary gathering")
	var pet_pixel:=camera.unproject_position(_pet_target(3))
	_check(_pet_at(pet_pixel)==3 and _tap(pet_pixel,"verify"),"actual tabby mesh receives the player's chosen goodnight")
	_check(_run_to(func():return finished,12),"sequential sleep and ending")
	_check(motion.asleep==PackedByteArray([1,1,1,1,1]) and motion.sleep_done,"all five actual sleep flags")
	for i in range(5):
		var pp:=camera.unproject_position(_pet_target(i))
		_check(_pet_at(pp)==i and _tap(pp,"verify") and pet_last==i and motion.occupancy==65535,"actual distinct ending pet "+IDS[i])
	_check(accepted_count==7 and synthetic_count==7 and human_count==0 and dragged_count==3,"seven goals including three real synthetic drags; not human proof")
	for at in CHAPTERS:
		_restart(at)
		_check(_run_to(func():return _ready_for_input(),20) and stage==at,"chapter start "+str(at))
		for i in range(at,7):
			_check(_accept("verify"),"chapter actual target "+str(at)+":"+str(i))
			_check(_run_to(func():return _ready_for_input() or finished,30),"chapter settles "+str(i))
		_check(finished and accepted_count==7-at and motion.occupancy==65535,"chapter complete "+str(at))
	_restart(0)
	_check(stage==0 and motion.occupancy==0 and motion.asleep==PackedByteArray([0,0,0,0,0]) and motion.grid_origin.distance_to(GRID)<.001 and accepted_count==0,"replay resets full board, sun, eyes and counts")
	print("VERIFICATION ","PASS" if test_failures.is_empty() else "FAIL"," failures=",test_failures)
	get_tree().quit(0 if test_failures.is_empty() else 1)

func _save_capture(name:String)->void:
	for i in range(3):
		await get_tree().process_frame
		await RenderingServer.frame_post_draw
	var img:=get_viewport().get_texture().get_image()
	var result:=img.save_png("res://qa/"+name+".png")
	print("CAPTURE ",name," result=",result," stage=",stage," mask=",motion.occupancy," action=",motion.moving_index," dragging=",motion.dragging_index," ready=",_ready_for_input())

func _capture()->void:
	automatic=false
	_restart(0,true)
	_begin_cover()
	_settle(1.8)
	await _save_capture("00-cover")
	_start_story(false)
	if not _run_to(func():return _ready_for_input(),20):get_tree().quit(1);return
	var names:=["01-black","02-calico","03-snow","04-tabby","05-kit","06-shift","07-pet"]
	for i in range(7):
		if not _ready_for_input() or stage!=i:
			print("CAPTURE_FAIL stage=",stage," expected=",i);get_tree().quit(1);return
		_settle(.55)
		await _save_capture(names[i])
		if i==0:
			var p:=_drag_start(0,motion.home(0)+Vector3(-1,0,0),"capture")
			_pointer_end(-2,p,false,"capture")
			# The original 01b is the settled return, not an airborne instant.
			if not _run_to(func():return _ready_for_input(),5):get_tree().quit(1);return
			_settle(.30)
			await _save_capture("01b-wrong-return")
			# Same-state evidence: hold a real cat partway toward its proper
			# home, separately from the deliberately invalid release.
			var start_pixel:=camera.unproject_position(cast.targets[0].global_position)
			_pointer_begin(-2,start_pixel)
			var halfway:Vector3=motion.wait_at(0).lerp(motion.home(0),.56)
			p=motion.drag_target_pixel(camera,0,halfway)
			_pointer_move(-2,p)
			_settle(.58)
			await _save_capture("01a-drag")
			p=motion.drag_target_pixel(camera,0,motion.home(0))
			_pointer_move(-2,p)
			_settle(.45)
			_pointer_end(-2,p,false,"capture")
		elif i==2 or i==3:
			var p:=_drag_start(i,motion.home(i),"capture")
			_pointer_end(-2,p,false,"capture")
		else:
			_accept("capture")
		if i==4:
			_run_to(func():return not motion.is_busy() and motion.occupancy==65535,5)
			_settle(.10)
			await _save_capture("05a-full")
		elif i==5:
			_settle(.47)
			await _save_capture("06a-shuffling")
		elif i==6:
			_run_to(func():return motion.sleep_done,8)
			_settle(.25)
			await _save_capture("07a-asleep")
		if not _run_to(func():return _ready_for_input() or finished,30):
			print("CAPTURE_FAIL transition ",i);get_tree().quit(1);return
	await _save_capture("08-ending")
	print("CAPTURE COMPLETE accepted=",accepted_count," mask=",motion.occupancy," drag=",dragged_count," asleep=",motion.asleep," human=",human_count," synthetic=",synthetic_count)
	get_tree().quit(0 if finished and accepted_count==7 and motion.occupancy==65535 and motion.sleep_done else 1)

