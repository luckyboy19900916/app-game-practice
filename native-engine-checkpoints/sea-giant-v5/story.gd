extends "res://observer.gd"

const HINT_AFTER := 3.4
const HINTS := ["点第一根木桩","点下一根木桩","跟着浪花过桩","去最后一根木桩","点胸前的灯","点摊开的掌心","点远处的小船","点月亮，送孩子回家"]
# A moon behind thin cloud occupies the same projection as the final tap.
# The sky takes over during the return shot.
class MoonThroughCloud extends Control:
	func _draw() -> void:
		for r in range(46,10,-2):
			draw_circle(Vector2.ZERO,r,Color(0.62,0.81,1.0,0.019),true,-1.0,true)
		draw_circle(Vector2.ZERO,12.0,Color(0.85,0.93,1.0,0.54),true,-1.0,true)
		draw_arc(Vector2.ZERO,11.5,0.38,3.76,36,Color("ffe5be"),2.3,true)
		for i in range(3):
			var y := 1.0-i*2.0
			draw_line(Vector2(-20.0+i*6.0,y),Vector2(10.0+i*7.0,y-2.0),Color(0.13,0.22,0.32,0.32),2.5,true)
var moon := MoonThroughCloud.new()
var waiting := 0.0
var hinted := false

func _ready() -> void:
	super._ready()
	sound_button.button_pressed = true
	moon.mouse_filter = Control.MOUSE_FILTER_IGNORE
	overlay.add_child(moon)
	overlay.move_child(moon,0)
	get_viewport().size_changed.connect(_cancel_gesture)

func _cancel_gesture() -> void:
	pointer_id = -99
	hover_goal = false

func _pointer_begin(id: int, p: Vector2) -> bool:
	if not _ready_for_input():
		return false
	return super._pointer_begin(id,p)

func _set_giant_attention(warmup: bool = false) -> void:
	giant.landing = _post(4) + Vector3.UP * 0.45
	super._set_giant_attention(warmup)

func _reset_wait() -> void:
	_cancel_gesture()
	waiting = 0.0
	hinted = false

func _restart(at: int) -> void:
	_reset_wait()
	super._restart(at)

func _accept(source: String) -> bool:
	if not super._accept(source):
		return false
	_reset_wait()
	_update_hud()
	return true

func _tick(dt: float) -> void:
	if _ready_for_input() and not drawer.visible and stage < 8:
		waiting += dt
	super._tick(dt)

func _update_hud() -> void:
	super._update_hud()
	moon.visible = stage == 7 and _ready_for_input() and not camera.is_position_behind(_target())
	if moon.visible:
		moon.position = camera.unproject_position(_target())
	if stage == 8 or not _ready_for_input():
		return
	if not hinted and waiting >= HINT_AFTER:
		hinted = true
		if observing:
			print("TRIAL hint stage=%d" % stage)
	# The first three seconds belong to the story. Keyboard and scene taps
	# are available immediately. Opening the chapter drawer pauses the cue.
	help_label.visible = hinted and not drawer.visible
	action_card.visible = help_label.visible
	marker.active = marker.active and hinted
	if hinted:
		help_label.text = HINTS[stage]
	if stage == 7:
		caption.text = "巨人望回木桩，等月光照亮归途。"
	if stage == 6:
		caption.text = "巨人转向海湾，浪尖上有盏小灯。"

func _run_verify() -> void:
	automatic = false
	_check(ambient.muted and sound_button.button_pressed,"silent start")
	for at in CHAPTERS:
		_restart(at)
		for i in range(at,8):
			_check(not marker.active and not action_card.visible, "quiet entry %d" % i)
			var point := camera.unproject_position(_target())
			_check(not _tap(point + Vector2(180,120),"test"),"empty sea")
			_pointer_begin(2,point)
			_pointer_move(2,point + Vector2(0,50))
			_pointer_end(2,point,false,"test")
			_pointer_begin(2,point)
			_pointer_end(2,point,true,"test")
			_pointer_begin(2,point)
			_notification(NOTIFICATION_APPLICATION_FOCUS_OUT)
			_pointer_end(2,point,false,"test")
			_check(i == stage,"drag cancel focus %d" % i)
			for n in range(225):
				_tick(1.0/60)
			_check(marker.active and action_card.visible and help_label.visible, "delayed hint %d" % i)
			point = camera.unproject_position(_target())
			_check(not _is_ui(point),"goal visible %d" % i)
			_pointer_begin(2,point)
			_pointer_end(2,point,false,"test")
			_check(i+1 == stage and not _accept("test"),"one tap %d" % i)
			_pointer_begin(2,point)
			_settle()
			_pointer_end(2,camera.unproject_position(_target()),false,"test")
			_check(i+1 == stage, "release from previous shot ignored")
		_check(valid_count == 8-at and props.kid.global_position.distance_to(_post(2)) < .02, "return %d" % at)
		_primary_pressed()
		_check(stage == 0 and valid_count == 0, "replay %d" % at)
	print("V5 paths=8/4/2/1 15 gesture, hint and stale-release cases")
	super._run_verify()
