extends "res://main.gd"
## 暖垫。原 U 版继续提供模型、重力、拼图规则和故事段落。
var taken:Array[int]=[]
var edge_pick:=0.0
var held_name:=""
var last_return:=""
var last_landed:=-1
var reject_voice:AudioStreamPlayer

func _ready()->void:
	super()
	for check in [motion_switch,mute_switch]:
		for tone in ["font_pressed_color","font_hover_pressed_color","font_focus_color"]:
			check.add_theme_color_override(tone,Color("#512d24"))
	mute_switch.button_pressed=true
	reject_voice=AudioStreamPlayer.new()
	reject_voice.stream=_noise_stream(1)
	reject_voice.pitch_scale=.58
	reject_voice.volume_db=-22
	add_child(reject_voice)
	mute_switch.toggled.connect(func(silent:bool):
		if silent:reject_voice.stop())
	get_window().focus_exited.connect(_leave_grip)
	get_window().title="猫咪排座 · 暖垫"
	if OS.get_cmdline_user_args().has("--verify-sun"):
		set_process(false)
		var suite=load("res://sunmat_check.gd").new()
		add_child(suite)
		suite.call_deferred("run",self)

func _restart(at:int=0,show_cover:bool=false)->void:
	taken.clear()
	last_landed=-1
	last_return=""
	edge_pick=0.
	super(at,show_cover)

func _choose_puzzle_cat(i:int)->void:
	if i<0 or i>4 or pointer_id!=-99:return
	var placed_before:bool=motion.placed[i]!=0
	super(i)
	if placed_before and not motion.placed[i]:
		taken.erase(i)
		last_return=CAT_SHORT[i]+"回到垫边，其他位置不动。"
		last_rejection=last_return
		target_feedback_until=clock+2.5
		_sound_return()

func _accept(source:String,already_started:bool=false,dragged:bool=false)->bool:
	var i:int=motion.moving_index if already_started else _active_puzzle_cat()
	var placing:bool=puzzle_player_open and stage<5
	var ok:=super(source,already_started,dragged)
	if ok and placing:
		taken.append(i)
		last_landed=i
		last_return=""
		target_feedback_until=-1.
	return ok

func _sound_return()->void:
	if not mute_switch.button_pressed and is_instance_valid(reject_voice):reject_voice.play()

func _leave_grip()->void:
	if pointer_id==-99:return
	var was_held:bool=motion._held_index>=0
	_cancel_pointer()
	if was_held:
		last_return="已松手，"+held_name+"回到垫边。"
		_reject(last_return)
		target_feedback_until=clock+2.4
		_update_hud()

func _notification(what:int)->void:
	if what in [NOTIFICATION_WM_WINDOW_FOCUS_OUT,NOTIFICATION_APPLICATION_PAUSED]:
		_leave_grip()

func _input(event:InputEvent)->void:
	if event is InputEventKey and event.pressed and not event.echo and not drawer.visible and puzzle_player_open and stage<=5:
		if event.keycode==KEY_ESCAPE and pointer_id!=-99:
			_leave_grip()
			get_viewport().set_input_as_handled()
			return
		if event.keycode==KEY_Z and not taken.is_empty():
			_choose_puzzle_cat(taken.back())
			get_viewport().set_input_as_handled()
			return
		if pointer_id!=-99 and event.keycode in [KEY_SPACE,KEY_ENTER,KEY_KP_ENTER,KEY_H]:
			get_viewport().set_input_as_handled()
			return
	super(event)

# Always prefer the exact material triangle. For small misses sample a narrow
# rim around the cursor. A real hit and the native grip are still mandatory.
func _pointer_begin(id:int,p:Vector2)->bool:
	var ok:=super(id,p)
	if not ok or not pointer_motion or not puzzle_player_open:return ok
	edge_pick=0.
	var i:=_active_puzzle_cat()
	if i<0 or i>=5:return ok
	held_name=CAT_SHORT[i]
	if motion._held_index==i or not room_kinetics.ready:return ok
	var board=motion.ray_to_plane(camera,p,RUG_Y)
	if board!=null and Rect2(motion.pack_origin,Vector2(4,4)).has_point(Vector2(board.x,board.z)):return ok
	for distance in ([5.,10.,15.] if id>=0 else [4.,8.]):
		for step in 8:
			var near:=p+Vector2.from_angle(TAU*step/8.)*float(distance)
			if _over_ui(near) or motion.pick_cat(camera,near)!=i:continue
			var hit:Dictionary=motion.pick_details
			if not room_kinetics.begin(i,hit.native):return ok
			motion.begin_drag(i,hit.hit,motion.positions[i],motion.yaws[i])
			edge_pick=distance
			return ok
	return ok

func _pointer_end(id:int,p:Vector2,cancel:bool,source:String)->bool:
	var before:=rejected_count
	var ok:=super(id,p,cancel,source)
	if ok and puzzle_player_open and stage<5 and rejected_count>before:
		last_return=last_rejection
		target_feedback_until=clock+2.45
		if not cancel:_sound_return()
	return ok

func _placement_feedback(reason:String,after_return:bool=false)->String:
	match reason:
		"out-of-board":return "有部分在毯外，把整只猫移进格线。"
		"off-grid-center":return "贴近格心，等缝线旁出现对勾。"
		"occupied-conflict":return "会压到别的猫，换到空格试试。"
	return super(reason,after_return)

func _update_hud()->void:
	super()
	if not is_instance_valid(story_card) or not puzzle_player_open or cover or stage>5:return
	if motion.dragging_index>=0:
		story_box.visible=true
		story_card.visible=true
		heading.text=held_name+(" · 可以松手" if motion.preview_state==1 else " · 移到空格")
		caption.text=_placement_feedback("ok" if motion.preview_state==1 else motion.feedback_reason)
	elif motion.feedback_phase=="returning" or motion._mode=="recall":
		heading.text="回到垫边"
		caption.text=last_return if not last_return.is_empty() else last_rejection
	elif transition and last_landed>=0 and stage<5:
		heading.text=CAT_SHORT[last_landed]+"躺好了"
		caption.text="还空着 %d 格。"%(16-_count_cells(motion.occupancy))
	elif _ready_for_input() and clock>=target_feedback_until:
		if stage==0:
			caption.text="按住垫边的小猫，拖到空格。上方可以换猫。"
		elif stage<5:
			caption.text="点猫名取回，Z 取回上只。"
		else:
			caption.text="点猫名可取回。点「一起追光」看它们午睡。"
	_fit_paper()
