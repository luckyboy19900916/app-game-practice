extends "res://main.gd"

# Same opt-in, wall-clock observation for both arms. No identifiers or raw input.
var observing := OS.get_cmdline_user_args().has("--trial")
var since := -1
var reported := false
var pause_count := 0
var run_id := 0
var completed := false

func _ready() -> void:
	var flags := OS.get_cmdline_user_args()
	if flags.has("--auto") or flags.has("auto") or flags.has("--verify") or flags.has("--capture"):
		observing = false
	super._ready()

func _restart(at: int) -> void:
	if observing:
		run_id += 1
		pause_count = 0
		completed = false
		since = -1
		print("TRIAL start=%d run=%d" % [at,run_id])
	super._restart(at)

func _record_time() -> int:
	if since < 0:
		return 0
	var ms := Time.get_ticks_msec() - since
	if ms > 5000 and not reported:
		reported = true
		pause_count += 1
		print("TRIAL pause stage=%d run=%d" % [stage,run_id])
	return ms

func _accept(source: String) -> bool:
	var ms := _record_time() if observing else 0
	var ok := super._accept(source)
	if observing and ok:
		print("TRIAL from=%d wait_ms=%d via=%s" % [stage-1,ms,source])
		since = -1
	return ok

func _process(delta: float) -> void:
	super._process(delta)
	if not observing or not _ready_for_input() or completed:
		return
	if stage == 8:
		completed = true
		var home: bool = props.kid.global_position.distance_to(_post(2)) < 0.02
		print("TRIAL end run=%d count=%d pauses=%d home=%s" % [run_id,valid_count,pause_count,home])
	elif since < 0:
		since = Time.get_ticks_msec()
		reported = false
	else:
		_record_time()
