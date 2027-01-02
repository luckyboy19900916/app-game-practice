extends Node3D
## Independent native adaptation. All interaction flows through _accept().
const Sea = preload("res://environment.gd")
const Giant = preload("res://giant.gd")
const Props = preload("res://props.gd")
const Quality = preload("res://quality.gd")
const Ambient = preload("res://ambient.gd")
const MotionCues = preload("res://motion.gd")
# Each prompt names the action; during its shot, the subtitle is a story beat rather than a loading message.
const TITLES = ["海上只剩一盏灯", "第二根木桩", "在两道浪之间", "最后一步", "借你一点光", "掌心里的岸", "给小船一条路", "等一等月亮"]
const LINES = [
	"孩子举着灯。面前的木桩，一根接一根伸进雨里。",
	"他把灯护在怀里，又向前挪了一步。",
	"浪头过去了。远处那尊石像，好像在等什么。",
	"还有一根木桩，就能把灯递给他了。",
	"巨人的胸口冷了很久。孩子举高了灯。",
	"一只石头手掌伸过来，在雨里等着他。",
	"海湾外有条小船。它找不到回家的方向。",
	"船靠岸了。乌云背后，还有谁没露面？"
]
const SHOT_LINES = [
	"靴底轻轻一响。灯还亮着。",
	"他跳过去，灯光在水里晃了一下。",
	"一阵浪从脚边滑过去。",
	"到了。孩子仰起头。",
	"一星灯火渡过雨幕，落进了石缝。",
	"掌心慢慢抬高了。两盏灯挨得很近。",
	"他把光投向水面。小船转过船头，循着光驶来。",
	"雨声渐轻。巨人低下手，把孩子送回木桩。"
]
const ACTIONS = ["跳到木桩", "再跳一步", "穿过浪花", "跳上末桩", "递出灯火", "跳上手掌", "为船引路", "拨开云雾"]
const CHAPTER_NAMES = ["渡桩", "借火", "归航", "月升"]
const DURATIONS = [0.82, 0.82, 0.95, 0.82, 3.0, 2.9, 5.3, 6.0]
const CHAPTERS = [0, 4, 6, 7]
const BOAT_START = Vector3(-5, 0.4, -9)
const BOAT_END = Vector3(-3.2, 0.4, 1.4)
const BOAT_BEND = Vector3(-8, 0.45, -3)
var sea
var giant
var props
var ambient
var camera: Camera3D
var stage: int = 0
var elapsed: float = 10.0
var clock: float = 0.0
var duration: float = 0.0
var drag_yaw: float = 0.0
var drag_goal: float = 0.0
var start_kid: Vector3
var pointer_id: int = -99
var pointer_start := Vector2.ZERO
var pointer_last := Vector2.ZERO
var pointer_moved: float = 0.0
var valid_count: int = 0
var human_count: int = 0
var auto_count: int = 0
var rejected_count: int = 0
var input_source: String = ""
var test_failures: Array[String] = []
var quality_level: int = 0
var automatic: bool = false
var auto_wait: float = 0.0
var reduced_motion: bool = false
var overlay: Control
var status: Label
var heading: Label
var hud_title: Label
var hud_subtitle: Label
var hud_settings: VBoxContainer
var drawer: PanelContainer
var menu_button: Button
var help_label: Label
var ink_accent: ColorRect
var missed_until := -10.0
var hover_goal := false
# Original local lantern, landing and transfer cues.
var cues
var story_card: PanelContainer
var action_card: HBoxContainer
var sound_button: CheckButton
var caption: Label
var meter: ProgressBar
var primary: Button
var replay: Button
var chapter: OptionButton
var quality_button: OptionButton
var motion_button: CheckButton
var marker: TargetMarker
var interactive: Array[Control] = []
var last_stage_draw: int = -1
var last_ready_draw: bool = false
var finishing: bool = false

class TargetMarker extends Control:
	var active := false
	var phase := 0.0
	var hover := false
	var helped := false
	func _draw() -> void:
		if not active:
			return
		var pulse := 0.5 + 0.5 * sin(phase * 2.0)
		var r := (21.0 if hover else 18.0) + pulse * 1.6
		if helped:
			r += 2.5
		# A pair of open ripples, never a solid target laid over the actor's face or light.
		for n in range(2):
			var a := (-0.81 if n == 0 else 0.19) * PI
			draw_arc(Vector2.ZERO, r, a, a+PI*0.64, 24, Color(0.045,0.075,0.09,0.85), 4.2, true)
			draw_arc(Vector2.ZERO, r, a, a+PI*0.64, 24, Color(1.0,0.87,0.57,0.95), 1.9, true)
		draw_arc(Vector2.ZERO, r+3.7, PI*0.31, PI*0.72, 16, Color(1.0,0.92,0.75,0.64), 1.0, true)
		var top := Vector2(0,-r-4.0)
		draw_colored_polygon(PackedVector2Array([top+Vector2(0,-5), top+Vector2(3.3,0), top+Vector2(0,4.5), top+Vector2(-3.3,0)]),Color("#fce1aa"))

func _ready() -> void:
	sea = Sea.new()
	add_child(sea)
	giant = Giant.new()
	giant.position = Vector3(0, 0, -5)
	add_child(giant)
	props = Props.new()
	add_child(props)
	cues = MotionCues.new()
	add_child(cues)
	camera = Camera3D.new()
	camera.near = 0.05
	camera.far = 500.0
	camera.fov = 46.0
	add_child(camera)
	camera.make_current()
	ambient = Ambient.new()
	add_child(ambient)
	_build_hud()
	Quality.apply(get_viewport(), quality_level)
	_restart(0)
	var args := OS.get_cmdline_user_args()
	automatic = args.has("--auto") or args.has("auto")
	if args.has("--verify") or args.has("verify"):
		set_process(false)
		call_deferred("_run_verify")
	elif args.has("--capture") or args.has("capture"):
		set_process(false)
		call_deferred("_capture")

func _style(bg: Color, border: Color, radius: int = 10) -> StyleBoxFlat:
	var box := StyleBoxFlat.new()
	box.bg_color = bg
	box.border_color = border
	box.set_border_width_all(1)
	box.set_corner_radius_all(radius)
	box.content_margin_left = 14.0
	box.content_margin_right = 14.0
	box.content_margin_top = 9.0
	box.content_margin_bottom = 9.0
	return box

func _label(text: String, size_px: int, color: Color = Color("#eef1ec")) -> Label:
	var l := Label.new()
	l.text = text
	l.add_theme_font_size_override("font_size", size_px)
	l.add_theme_color_override("font_color", color)
	l.add_theme_color_override("font_shadow_color", Color(0.02, 0.06, 0.09, 0.85))
	l.add_theme_constant_override("shadow_offset_x", 1)
	l.add_theme_constant_override("shadow_offset_y", 2)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l

func _ui_button(title: String, bright: bool = false) -> Button:
	var b := Button.new()
	b.text = title
	b.focus_mode = Control.FOCUS_ALL
	b.custom_minimum_size = Vector2(72,44)
	b.add_theme_font_size_override("font_size",15)
	var dark := Color(0.032,0.060,0.084,0.88)
	var edge := Color(0.70,0.74,0.72,0.36)
	b.add_theme_stylebox_override("normal",_style(Color("#e7c991") if bright else dark,Color("#ffe7b1") if bright else edge,7))
	b.add_theme_stylebox_override("hover",_style(Color("#fee1a8") if bright else Color("#243540"),Color("#ffdf9a"),7))
	b.add_theme_stylebox_override("pressed",_style(Color("#caaa72") if bright else Color("#33434b"),Color("#ffdf9a"),7))
	b.add_theme_stylebox_override("disabled",_style(Color(0.06,0.1,0.13,0.53),Color(0.48,0.57,0.59,0.32),7))
	if bright:
		for n in ["font_color","font_hover_color","font_pressed_color","font_focus_color"]:
			b.add_theme_color_override(n,Color("#172731"))
	b.add_theme_color_override("font_disabled_color",Color("#c5ced0"))
	var focus_style := _style(Color.TRANSPARENT,Color("#fff3c5"),7)
	focus_style.set_border_width_all(3)
	b.add_theme_stylebox_override("focus",focus_style)
	return b

func _build_hud() -> void:
	var layer := CanvasLayer.new()
	add_child(layer)
	overlay = Control.new()
	layer.add_child(overlay)
	overlay.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	overlay.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var theme := Theme.new()
	var sans := SystemFont.new()
	sans.font_names = PackedStringArray(["Microsoft YaHei UI","Microsoft YaHei","Noto Sans CJK SC","Arial"])
	var story_font := SystemFont.new()
	story_font.font_names = PackedStringArray(["KaiTi","STKaiti","SimSun","Noto Serif CJK SC","Microsoft YaHei UI"])
	theme.default_font = sans
	theme.default_font_size = 16
	overlay.theme = theme
	# Small running title and chapter slug leave the main image free to tell the story.
	ink_accent = ColorRect.new()
	ink_accent.color = Color("#d7ae70")
	ink_accent.mouse_filter = Control.MOUSE_FILTER_IGNORE
	overlay.add_child(ink_accent)
	hud_title = _label("海上的大个子",23,Color("#f1ead8"))
	hud_title.add_theme_font_override("font", story_font)
	overlay.add_child(hud_title)
	hud_subtitle = _label("逐 光   /   雨 夜 绘 本",12,Color("#d7bb85"))
	overlay.add_child(hud_subtitle)
	status = _label("",13,Color("#e6d7b7"))
	overlay.add_child(status)
	meter = ProgressBar.new()
	meter.min_value = 0.0
	meter.max_value = 8.0
	meter.show_percentage = false
	var bg := _style(Color(0.58,0.69,0.71,0.32),Color.TRANSPARENT,1)
	var fill := _style(Color("#d9b978"),Color.TRANSPARENT,1)
	for sb in [bg,fill]:
		sb.content_margin_top = 0
		sb.content_margin_bottom = 0
	meter.add_theme_stylebox_override("background",bg)
	meter.add_theme_stylebox_override("fill",fill)
	meter.mouse_filter = Control.MOUSE_FILTER_IGNORE
	overlay.add_child(meter)
	menu_button = _ui_button("选项",false)
	menu_button.tooltip_text = "选择章节、画质、声音与轻动效（Esc 收起）"
	menu_button.pressed.connect(func(): _set_drawer(not drawer.visible))
	overlay.add_child(menu_button)
	interactive.append(menu_button)
	drawer = PanelContainer.new()
	drawer.add_theme_stylebox_override("panel",_style(Color(0.035,0.063,0.084,0.96),Color("#576871"),8))
	drawer.visible = false
	overlay.add_child(drawer)
	hud_settings = VBoxContainer.new()
	drawer.add_child(hud_settings)
	hud_settings.add_theme_constant_override("separation",8)
	chapter = OptionButton.new()
	for i in range(CHAPTER_NAMES.size()):
		chapter.add_item("第%s幕 · %s" % [["一","二","三","四"][i],CHAPTER_NAMES[i]])
	chapter.tooltip_text = "直接从这一幕开始"
	hud_settings.add_child(chapter)
	chapter.item_selected.connect(func(i: int): _restart(CHAPTERS[i]); _set_drawer(false))
	interactive.append(chapter)
	quality_button = OptionButton.new()
	for i in range(3):
		quality_button.add_item("画质 · "+Quality.label(i))
	quality_button.tooltip_text = "渲染品质"
	hud_settings.add_child(quality_button)
	quality_button.item_selected.connect(func(i: int): quality_level = i; Quality.apply(get_viewport(), i))
	interactive.append(quality_button)
	motion_button = CheckButton.new()
	motion_button.text = "轻动效"
	motion_button.tooltip_text = "镜头更稳，关闭手动环视、提示脉动与次要飞行动效"
	hud_settings.add_child(motion_button)
	motion_button.toggled.connect(func(v: bool): reduced_motion = v; drag_goal = 0.0)
	interactive.append(motion_button)
	sound_button = CheckButton.new()
	sound_button.text = "静音"
	hud_settings.add_child(sound_button)
	sound_button.toggled.connect(func(v: bool): ambient.set_muted(v))
	interactive.append(sound_button)
	replay = _ui_button("从头再看  ·  R")
	hud_settings.add_child(replay)
	replay.pressed.connect(func(): _restart(0); _set_drawer(false))
	interactive.append(replay)
	for c in [chapter,quality_button,motion_button,sound_button]:
		c.custom_minimum_size = Vector2(134,38)
		c.add_theme_font_size_override("font_size",14)
	story_card = PanelContainer.new()
	overlay.add_child(story_card)
	var empty := StyleBoxEmpty.new()
	story_card.add_theme_stylebox_override("panel",empty)
	story_card.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var text_box := VBoxContainer.new()
	text_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	text_box.add_theme_constant_override("separation",7)
	story_card.add_child(text_box)
	heading = _label(TITLES[0],31,Color("#fff0cb"))
	heading.add_theme_font_override("font",story_font)
	heading.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	text_box.add_child(heading)
	caption = _label(LINES[0],16,Color("#e7ecea"))
	caption.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	text_box.add_child(caption)
	action_card = HBoxContainer.new()
	overlay.add_child(action_card)
	action_card.mouse_filter = Control.MOUSE_FILTER_IGNORE
	primary = _ui_button(ACTIONS[0],true)
	primary.custom_minimum_size = Vector2(142,44)
	action_card.add_child(primary)
	primary.pressed.connect(_primary_pressed)
	interactive.append(primary)
	help_label = _label("轻点光圈 · 空格前进 · Tab 选项",13,Color("#d8dbd1"))
	help_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	overlay.add_child(help_label)
	marker = TargetMarker.new()
	marker.mouse_filter = Control.MOUSE_FILTER_IGNORE
	overlay.add_child(marker)
	overlay.resized.connect(_layout_hud)
	_layout_hud()

func _set_drawer(is_open: bool) -> void:
	drawer.visible = is_open
	menu_button.text = "收起" if is_open else "选项"
	# Explicit focus makes the drawer usable with a keyboard alone.
	if is_open:
		chapter.grab_focus()
	else:
		menu_button.grab_focus()

func _layout_hud() -> void:
	if not is_instance_valid(action_card):
		return
	var sz := overlay.size
	if sz.x < 1.0:
		sz = get_viewport().get_visible_rect().size
	var portrait := sz.x < sz.y * 0.95 or sz.x < 600.0
	var pad := 16.0 if portrait else clampf(sz.x*0.029,24,42)
	var y0 := 17.0 if portrait else 26.0
	ink_accent.position = Vector2(pad,y0+3)
	ink_accent.size = Vector2(2,36)
	hud_title.position = Vector2(pad+11,y0-4)
	hud_title.add_theme_font_size_override("font_size",20 if portrait else 23)
	hud_subtitle.position = Vector2(pad+12,y0+23)
	status.position = Vector2(pad,75 if portrait else 101)
	meter.position = Vector2(pad,96 if portrait else 125)
	meter.size = Vector2(121 if portrait else 168,3)
	menu_button.position = Vector2(sz.x-pad-72,y0-4)
	drawer.position = Vector2(sz.x-pad-170,y0+46)
	drawer.size = Vector2(170,0)
	heading.add_theme_font_size_override("font_size",23 if portrait else 32)
	caption.add_theme_font_size_override("font_size",15 if portrait else 17)
	if portrait:
		story_card.position = Vector2(pad,sz.y-176)
		story_card.size = Vector2(maxf(205.0,sz.x-pad*2.0),82)
	else:
		story_card.position = Vector2(pad,sz.y-118.0 if stage >= 7 else 143.0)
		story_card.size = Vector2(clampf(sz.x*0.257,235.0,373.0),94)
	action_card.position = Vector2(sz.x-pad-142,sz.y-61)
	action_card.size = Vector2(142,44)
	help_label.position = Vector2(sz.x-pad-205,sz.y-85)
	help_label.size = Vector2(205,20)

func _primary_pressed() -> void:
	if stage == 8 and _ready_for_input():
		_restart(0)
	else:
		_accept("button")

func _restart(at: int) -> void:
	stage = clampi(at, 0, 8)
	ambient.set_stage(stage)
	elapsed = 100.0
	duration = 0.0
	valid_count = 0
	human_count = 0
	auto_count = 0
	rejected_count = 0
	auto_wait = 0.0
	drag_yaw = 0.0
	drag_goal = 0.0
	pointer_id = -99
	finishing = false
	clock = 0.0
	missed_until = -10.0
	hover_goal = false
	var post_index := mini(stage, 4) if stage < 8 else 2
	props.kid.global_position = _post(post_index)
	props.boat.global_position = BOAT_END if stage >= 7 else BOAT_START
	start_kid = props.kid.global_position
	props.kid.rotation.y = 0.55 if stage == 0 else -1.72
	props.boat.rotation.y = 0.14 if stage >= 7 else 0.25
	# Advance a small, exact warm-up of real animation to settle chapter starts.
	for i in range(90):
		# Chapter starts on the palm use the preceding animation sample's
		# hand anchor directly; the actor root is snapped only after warm-up.
		_set_giant_attention(true)
		giant.animate(float(i) / 30.0, stage)
		sea.animate(float(i) / 30.0, stage)
		props.animate(float(i) / 30.0, stage)
	clock = 3.0
	if sea.has_method("set_heart_position"):
		sea.set_heart_position(giant.heart.global_position)
	if sea.has_method("set_guide_target"):
		sea.set_guide_target(props.boat.global_position)
	if stage == 6 or stage == 7:
		props.kid.global_position = giant.hand.global_position
	_sample_cues()
	_camera_update(0.0, true)
	last_stage_draw = -1
	_update_hud()

func _post(index: int) -> Vector3:
	var p: Vector3 = props.posts[clampi(index, 0, props.posts.size() - 1)]
	return p + Vector3(0, 0.05, 0)

func _ready_for_input() -> bool:
	return elapsed >= duration

func _goal_id() -> String:
	if stage < 4:
		return "post-%d" % (stage + 1)
	return ["heart", "hand", "boat", "moon", "done"][stage - 4]

func _target() -> Vector3:
	if stage < 4:
		return _post(stage + 1) + Vector3(0, 0.18, 0)
	if stage == 4:
		return giant.heart.global_position
	if stage == 5:
		return giant.hand.global_position + Vector3(0, 0.15, 0)
	if stage == 6:
		return props.boat.global_position + Vector3(0, 0.9, 0)
	# Select an actual marker supplied by the environment when available.
	if sea.has_method("moon_target"):
		return sea.moon_target()
	return camera.global_position + Vector3(-0.30, 0.36, -0.90).normalized() * 100.0

func _accept(source: String) -> bool:
	if stage >= 8 or not _ready_for_input():
		rejected_count += 1
		return false
	start_kid = props.kid.global_position
	duration = DURATIONS[stage]
	stage += 1
	ambient.set_stage(stage)
	elapsed = 0.0
	valid_count += 1
	if source == "auto" or source == "capture":
		auto_count += 1
	elif source == "mouse" or source == "touch" or source == "keyboard" or source == "button":
		human_count += 1
		ambient.begin_audio()
	input_source = source
	missed_until = -10.0
	hover_goal = false
	print("INPUT_ACCEPT stage=%d source=%s" % [stage, source])
	auto_wait = 0.0
	return true

func _ease(t: float) -> float:
	t = clampf(t, 0.0, 1.0)
	return t * t * (3.0 - 2.0 * t)

func _hop(a: Vector3, b: Vector3, u: float, height: float = 0.7) -> Vector3:
	u = clampf(u, 0.0, 1.0)
	# Ease both ends, so the feet do not snap at takeoff or landing. The gentle
	# mode keeps only a low arc, not a reduced frame-rate or slower controls.
	var travel := _ease(u)
	var arch := sin(PI * travel) * (0.18 if reduced_motion else height)
	return a.lerp(b, travel) + Vector3.UP * arch

func _move_actors(dt: float = 1.0/60.0) -> void:
	if stage <= 4:
		var p := _post(stage)
		props.kid.global_position = _hop(start_kid, p, elapsed / maxf(duration, 0.01)) if stage > 0 and not _ready_for_input() else p
		if not _ready_for_input():
			var d := p - start_kid
			props.kid.rotation.y = lerp_angle(props.kid.rotation.y, atan2(d.x,d.z),1.0-exp(-dt*10.0))
	elif stage == 5:
		props.kid.global_position = _post(4)
	elif stage == 6:
		props.kid.global_position = _hop(start_kid, giant.hand.global_position, elapsed / 0.95, 0.85) if elapsed < 0.95 else giant.hand.global_position
	elif stage == 7:
		props.kid.global_position = giant.hand.global_position
	elif stage == 8:
		if elapsed < 1.3:
			props.kid.global_position = giant.hand.global_position
		elif elapsed < 2.3:
			props.kid.global_position = _hop(giant.hand.global_position, _post(4), (elapsed - 1.3) / 1.0, 0.9)
		elif elapsed < 3.25:
			props.kid.global_position = _hop(_post(4), _post(3), (elapsed - 2.3) / 0.95)
		elif elapsed < 4.2:
			props.kid.global_position = _hop(_post(3), _post(2), (elapsed - 3.25) / 0.95)
		else:
			props.kid.global_position = _post(2)
	if stage < 7:
		props.boat.global_position = BOAT_START
	elif stage == 7:
		var u := _ease(elapsed / maxf(duration, 0.01))
		props.boat.global_position = BOAT_START.lerp(BOAT_BEND, u).lerp(BOAT_BEND.lerp(BOAT_END, u), u)
	else:
		props.boat.global_position = BOAT_END
	# On the return trip, feet lead each jump. After landing the child takes
	# one breath, then looks up at the giant in profile instead of the boat.
	if stage == 8:
		var facing := -1.73
		if elapsed >= 4.44:
			facing = -1.97
		elif elapsed >= 1.3:
			var leg: Vector3
			if elapsed < 2.3:
				leg = _post(4) - giant.hand.global_position
			elif elapsed < 3.25:
				leg = _post(3) - _post(4)
			else:
				leg = _post(2) - _post(3)
			if leg.x*leg.x+leg.z*leg.z > 0.002:
				facing = atan2(leg.x,leg.z)
		var turn_rate := (3.6 if reduced_motion else 6.7) if elapsed < 4.44 else (2.3 if reduced_motion else 3.2)
		props.kid.rotation.y = lerp_angle(props.kid.rotation.y,facing,1.0-exp(-dt*turn_rate))
	elif stage >= 4 and (stage != 4 or _ready_for_input()):
		var gaze: Vector3 = giant.heart.global_position if stage <= 6 else props.boat.global_position
		var gaze_dir: Vector3 = gaze-props.kid.global_position
		if gaze_dir.x*gaze_dir.x+gaze_dir.z*gaze_dir.z > 0.06:
			var aim := -1.73 if stage <= 6 else atan2(gaze_dir.x,gaze_dir.z)
			props.kid.rotation.y = lerp_angle(props.kid.rotation.y,aim,1.0-exp(-dt*2.6))
	if stage == 7:
		var progress := _ease(elapsed/maxf(duration,0.01))
		var tangent := (BOAT_BEND-BOAT_START).lerp(BOAT_END-BOAT_BEND,progress)
		props.boat.rotation.y = lerp_angle(props.boat.rotation.y,atan2(tangent.x,tangent.z),1.0-exp(-dt*2.6))

func _sample_cues() -> void:
	if is_instance_valid(cues):
		cues.sample(stage,elapsed,duration,props.kid.global_position,props.lantern.global_position,giant.heart.global_position,reduced_motion)

func _camera_update(dt: float, snap: bool = false) -> void:
	# Low child-height opening, widening to the returning boat; shared screen
	# direction (+Z toward the viewer) through the whole sequence. No aim shake.
	var walk := float(mini(stage,3))/3.0
	if stage > 0 and stage <= 3 and not _ready_for_input():
		walk = (float(stage-1)+_ease(elapsed/maxf(duration,0.01)))/3.0
	var eye := Vector3(8.8,2.60,10.6).lerp(Vector3(7.4,2.85,9.5),walk)
	var look := Vector3(-1.90,3.65,-2.20).lerp(Vector3(-1.75,3.85,-2.95),walk)
	var fov := lerpf(48.5,47.5,walk)
	if stage == 4:
		# Both the tiny lamp near the foot of the giant and the unlit heart
		# share one frame. The deliberate negative space is left of the child.
		eye = Vector3(5.9,3.35,7.9)
		look = Vector3(-1.85,4.28,-3.83)
		fov = 47.0
	elif stage == 5:
		# A gentle travel with the departing ember: upward, then settle back
		# toward the waiting hand. Reduced-motion holds one clean two-shot.
		var lift := sin(PI*_ease(clampf(elapsed/2.65,0.0,1.0))) if not reduced_motion else 0.0
		eye = Vector3(5.6,3.2,8.7) + Vector3(-0.48,0.28,-0.48)*lift
		look = Vector3(-1.25,4.12,-3.1) + Vector3(0.28,0.25,-0.16)*lift
		fov = 46.5 - lift*1.1
	elif stage == 6:
		# A three-quarter two-shot: the child and face on the right, the new
		# boat target on separate blue water to the left, not on the giant's arm.
		eye = Vector3(0.15,4.70,9.70)
		look = Vector3(-1.9,4.55,-4.6)
		fov = 45.5
	elif stage == 7:
		# The left-hand viewpoint frees the diagonal from chest to hull. Instead
		# of widening immediately to the clouds, follow the boat during passage.
		var passage := _ease(clampf(elapsed/4.0,0.0,1.0))
		var reveal := _ease(clampf((elapsed-3.7)/1.7,0.0,1.0))
		if duration <= 0.01 or reduced_motion:
			passage = 1.0
			reveal = 1.0
		eye = Vector3(-3.9,3.70,10.3).lerp(Vector3(-3.95,3.8,14.65),passage)
		look = Vector3(-2.6,3.90,-5.2).lerp(Vector3(-3.1,4.05,-6.05),reveal)
		fov = lerpf(48.5,51.0,reveal)
	elif stage == 8:
		# Keep the moon / warm heart / landed boat in a stable final triangle.
		eye = Vector3(-4.30,4.10,13.60)
		look = Vector3(-3.0,4.60,-6.40)
		fov = 48.0
	var sz := get_viewport().get_visible_rect().size
	if sz.x < sz.y:
		fov += 17.0
		eye = look + (eye - look) * 1.16
	drag_yaw = lerpf(drag_yaw, 0.0 if reduced_motion else drag_goal, 1.0 - exp(-dt * 5.0))
	eye = look + (eye - look).rotated(Vector3.UP, drag_yaw)
	var target := (_target() if stage < 7 else eye + Vector3(-0.30, 0.36, -0.90).normalized() * 100.0) if stage < 8 else look
	var desired := Transform3D(Basis.looking_at(look - eye, Vector3.UP), eye)
	# Nudge aim only if the current target would lie outside a comfortable safe rectangle.
	if stage < 8 and (stage != 7 or _ready_for_input()):
		var local := desired.affine_inverse() * target
		var depth := maxf(0.1, -local.z)
		var half_y := depth * tan(deg_to_rad(fov) * 0.5)
		var half_x := half_y * maxf(0.3, sz.x / maxf(1.0, sz.y))
		var offset_x := local.x - clampf(local.x, -half_x * 0.69, half_x * 0.69)
		var sky_headroom := 0.79 if stage == 7 and sz.x >= sz.y else 0.64
		var offset_y := local.y - clampf(local.y, -half_y * 0.63, half_y * sky_headroom)
		if absf(offset_x) + absf(offset_y) > 0.01:
			var angular_gain := clampf(look.distance_to(eye)/depth,0.04,1.55)
			look += (desired.basis.x * offset_x + desired.basis.y * offset_y) * angular_gain
			desired = Transform3D(Basis.looking_at(look - eye, Vector3.UP), eye)
	var drift_rate := 2.35 if stage >= 5 else 3.25
	var k := 1.0 if snap else 1.0 - exp(-dt * (2.4 if reduced_motion else drift_rate))
	camera.global_transform = camera.global_transform.interpolate_with(desired, k)
	camera.fov = lerpf(camera.fov, fov, k)

func _set_giant_attention(chapter_warmup: bool = false) -> void:
	if not giant.has_method("set_attention_targets"):
		return
	# Use previous actor sample to avoid a feedback loop (hand anchors are
	# animated by giant.animate and actors are positioned immediately after).
	var child: Vector3 = giant.hand.global_position if chapter_warmup and (stage == 6 or stage == 7) else props.kid.global_position
	giant.set_attention_targets(child + Vector3.UP * 0.92, props.boat.global_position + Vector3.UP * 0.63)

func _tick(dt: float) -> void:
	clock += dt
	elapsed += dt
	sea.animate(clock, stage)
	_set_giant_attention()
	giant.animate(clock, stage)
	props.animate(clock, stage)
	_move_actors(dt)
	_sample_cues()
	if sea.has_method("set_heart_position"):
		sea.set_heart_position(giant.heart.global_position)
	if sea.has_method("set_guide_target"):
		sea.set_guide_target(props.boat.global_position)
	_camera_update(dt)
	if automatic and _ready_for_input() and stage < 8:
		auto_wait += dt
		if auto_wait > 1.3:
			_accept("auto")
	_update_hud()

func _process(delta: float) -> void:
	_tick(minf(delta, 0.05))

func _update_hud() -> void:
	var ready := _ready_for_input()
	if last_stage_draw != stage or last_ready_draw != ready:
		if last_stage_draw != stage:
			_layout_hud()
		last_stage_draw = stage
		last_ready_draw = ready
		var ci := 0 if stage < 4 else 1 if stage < 6 else 2 if stage < 7 else 3
		var chapter_text: String = ["一","二","三","四"][ci]
		status.text = "第%s幕  ·  %s     %02d / 08" % [chapter_text,CHAPTER_NAMES[ci],mini(stage+1,8)]
		meter.value = stage
		if stage < 8:
			var source_step := stage if ready else maxi(0,stage-1)
			heading.text = TITLES[source_step]
			caption.text = LINES[stage] if ready else SHOT_LINES[source_step]
			primary.text = ACTIONS[stage] if ready else "…"
			primary.disabled = not ready
		else:
			heading.text = "晚安，大个子"
			caption.text = "小船睡在港湾，灯火睡在石头里。" if ready else SHOT_LINES[7]
			primary.text = "再读一遍" if ready else "…"
			primary.disabled = not ready
		chapter.select(ci)
	var failed := clock < missed_until
	help_label.text = "看一眼金色光圈，再轻点它" if failed else ("轻点光圈 · 空格前进 · Tab 选项" if stage < 8 else "也可按 R 从头再看")
	help_label.visible = ready and not drawer.visible
	action_card.visible = ready and not drawer.visible
	var visible_target := ready and stage < 8 and not camera.is_position_behind(_target())
	if visible_target:
		var p := camera.unproject_position(_target())
		var bounds := get_viewport().get_visible_rect().grow(-28.0)
		visible_target = bounds.has_point(p)
		if visible_target:
			marker.position = p
	marker.active = visible_target and not drawer.visible
	marker.hover = hover_goal
	marker.helped = failed
	marker.phase = 0.0 if reduced_motion else clock
	marker.queue_redraw()

func _is_ui(p: Vector2) -> bool:
	if drawer.visible and drawer.get_global_rect().has_point(p):
		return true
	for c in interactive:
		if c.is_visible_in_tree() and c.get_global_rect().has_point(p):
			return true
	return false

func _tap(p: Vector2, source: String) -> bool:
	if stage >= 8 or not _ready_for_input() or camera.is_position_behind(_target()):
		rejected_count += 1
		return false
	var target_px := camera.unproject_position(_target())
	var radius := clampf(get_viewport().get_visible_rect().size.y * 0.07, 35.0, 62.0)
	if p.distance_to(target_px) > radius:
		if source == "mouse" or source == "touch":
			missed_until = clock+2.7
		rejected_count += 1
		return false
	return _accept(source)

func _pointer_begin(id: int, p: Vector2) -> bool:
	if pointer_id != -99 or _is_ui(p):
		return false
	if drawer.visible:
		_set_drawer(false)
		return true
	pointer_id = id
	pointer_start = p
	pointer_last = p
	pointer_moved = 0.0
	return true

func _pointer_move(id: int, p: Vector2) -> bool:
	if id != pointer_id:
		return false
	pointer_moved = maxf(pointer_moved, p.distance_to(pointer_start))
	if not reduced_motion:
		drag_goal = clampf(drag_goal - (p.x - pointer_last.x) / maxf(1.0, get_viewport().get_visible_rect().size.x) * 0.75, -0.21, 0.21)
	pointer_last = p
	return true

func _pointer_end(id: int, p: Vector2, cancel: bool, source: String) -> bool:
	if id != pointer_id:
		return false
	_pointer_move(id, p)
	pointer_id = -99
	if not cancel and pointer_moved < 11.0 and not _is_ui(p):
		_tap(p, source)
	return true

func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT:
		pointer_id = -99

func _input(event: InputEvent) -> void:
	if not is_instance_valid(camera):
		return
	# Without an active GUI focus Godot may not choose an initial control on
	# the first Tab in a 3D scene. Seed focus on demand (never steal Space).
	if event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_TAB:
		if is_instance_valid(menu_button) and get_viewport().gui_get_focus_owner() == null:
			menu_button.grab_focus()
			get_viewport().set_input_as_handled()
			return
	# Emulated mouse/touch input is ignored to prevent double activation on real touch.
	if event.device == -1:
		return
	var used := false
	if event is InputEventScreenTouch:
		if event.pressed:
			used = _pointer_begin(event.index, event.position)
		else:
			used = _pointer_end(event.index, event.position, event.canceled, "touch")
	elif event is InputEventScreenDrag:
		used = _pointer_move(event.index, event.position)
	elif event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		if event.pressed:
			used = _pointer_begin(-2, event.position)
		else:
			used = _pointer_end(-2, event.position, false, "mouse")
	elif event is InputEventMouseMotion:
		if stage < 8 and _ready_for_input() and not camera.is_position_behind(_target()):
			hover_goal = event.position.distance_to(camera.unproject_position(_target())) <= 43.0
		used = _pointer_move(-2, event.position)
	if used:
		get_viewport().set_input_as_handled()

func _unhandled_key_input(event: InputEvent) -> void:
	if not event is InputEventKey or not event.pressed or event.echo:
		return
	if drawer.visible:
		if event.keycode == KEY_ESCAPE:
			_set_drawer(false)
			get_viewport().set_input_as_handled()
		return
	match event.keycode:
		KEY_SPACE, KEY_ENTER, KEY_KP_ENTER:
			if stage == 8 and _ready_for_input():
				_restart(0)
			else:
				_accept("keyboard")
		KEY_R:
			_restart(0)
		KEY_LEFT:
			drag_goal = maxf(-0.21, drag_goal - 0.05)
		KEY_RIGHT:
			drag_goal = minf(0.21, drag_goal + 0.05)
		_:
			return
	get_viewport().set_input_as_handled()

func _check(ok: bool, name: String) -> void:
	if not ok:
		test_failures.append(name)
	print(("PASS " if ok else "FAIL ") + name)

func _settle() -> void:
	for i in range(int(ceil(maxf(1.2, duration - elapsed + 1.1) * 30.0))):
		_tick(1.0 / 30.0)

func _run_verify() -> void:
	automatic = false
	_restart(0)
	_check(is_instance_valid(cues), "native V4 contact cues attached")
	_set_drawer(true)
	_check(drawer.visible and chapter.is_visible_in_tree(), "options expose all chapters")
	_set_drawer(false)
	_check(not drawer.visible, "options close without changing stage")
	_check(props.posts.size() == 5, "five posts: origin plus four targets")
	_check(stage == 0 and _goal_id() == "post-1", "restart begins at post-1")
	_settle()
	var p := camera.unproject_position(_target())
	var ignored := _tap(p + V2(150, 160), "test_wrong")
	_check(not ignored and stage == 0, "off-target rejected")
	_pointer_begin(7, p)
	_pointer_move(7, p + V2(0, 40))
	_pointer_move(7, p)
	_pointer_end(7, p, false, "touch")
	_check(stage == 0, "vertical drag including return does not tap")
	_pointer_begin(7, p)
	_pointer_end(7, p, true, "touch")
	_check(stage == 0, "cancelled touch does not tap")
	_check(_tap(p, "test"), "projected goal accepted")
	_check(not _accept("test"), "transition rejects double press")
	_settle()
	for i in range(1, 8):
		_check(stage == i and _ready_for_input(), "ready stage %d / %s" % [i, _goal_id()])
		drag_goal = -0.21 if i % 2 == 0 else 0.21
		for j in range(120):
			_tick(1.0 / 60.0)
		var point := camera.unproject_position(_target())
		_check(not camera.is_position_behind(_target()) and get_viewport().get_visible_rect().has_point(point), "target %s remains on screen" % _goal_id())
		_check(not _is_ui(point), "target outside interactive UI %s" % _goal_id())
		_check(_tap(point, "test"), "projected target advances %s" % i)
		_settle()
	_check(stage == 8 and valid_count == 8 and human_count == 0 and auto_count == 0, "exactly eight accepted steps; synthetic not counted human")
	_check(props.boat.global_position.distance_to(BOAT_END) < 0.01, "boat reaches home")
	_check(props.kid.global_position.distance_to(_post(2)) < 0.02, "child returns to the posts")
	for at in CHAPTERS:
		_restart(at)
		_settle()
		for i in range(at, 8):
			_accept("test")
			_settle()
		_check(stage == 8 and valid_count == 8 - at, "chapter %d completes with %d actions" % [at, 8 - at])
	_restart(0)
	for i in range(120):
		_tick(1.0 / 60.0)
	_check(stage == 0 and valid_count == 0 and props.kid.global_position.distance_to(_post(0)) < 0.02, "replay restored initial state")
	print("VERIFICATION " + ("PASS" if test_failures.is_empty() else "FAIL") + " failures=" + str(test_failures.size()))
	get_tree().quit(0 if test_failures.is_empty() else 1)

func V2(x: float, y: float) -> Vector2:
	return Vector2(x, y)

func _capture() -> void:
	automatic = false
	_restart(0)
	_settle()
	var wanted := {0: "01-storm", 4: "02-heart", 6: "03-hand", 7: "04-boat", 8: "05-calm"}
	for i in range(9):
		if wanted.has(stage):
			await _save_capture(str(wanted[stage]))
		if stage < 8:
			_accept("capture")
			if stage == 5:
				for j in range(38):
					_tick(1.0 / 60.0)
				await _save_capture("02a-gift-flight")
			if stage == 7:
				for j in range(80):
					_tick(1.0 / 60.0)
				await _save_capture("04a-guiding")
			if stage == 8:
				for j in range(180):
					_tick(1.0 / 60.0)
				await _save_capture("05a-return")
			_settle()
	print("CAPTURE COMPLETE automated=" + str(auto_count) + " human=" + str(human_count))
	get_tree().quit()

func _save_capture(name: String) -> void:
	await get_tree().process_frame
	await RenderingServer.frame_post_draw
	var img := get_viewport().get_texture().get_image()
	var filename := "res://qa/" + name + ".png"
	var err := img.save_png(filename)
	print("CAPTURE " + filename + " result=" + str(err) + " real frame, stage=" + str(stage) + " elapsed=" + str(elapsed) + " quality=" + str(Quality.sample()))
