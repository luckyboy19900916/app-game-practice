extends Node
## Original procedural non-musical sea, wind and rain sound design.
## No network, sample library, melody, or automatic playback.
const RATE := 24000
const SECONDS := 8
var player: AudioStreamPlayer
var enabled := false
var muted := false
var current_stage := 0
var target_db := -28.0

func _ready() -> void:
	player = AudioStreamPlayer.new()
	add_child(player)
	player.volume_db = -80.0
	set_process(false)

func begin_audio() -> void:
	if enabled or muted or DisplayServer.get_name() == "headless":
		return
	enabled = true
	if player.stream == null:
		player.stream = _build_ambience()
	player.play()
	set_process(true)

func set_stage(stage: int) -> void:
	current_stage = clampi(stage, 0, 8)
	target_db = -26.0 if current_stage < 5 else (-30.0 if current_stage < 8 else -36.0)

func set_muted(value: bool) -> void:
	muted = value
	if not muted and not enabled:
		begin_audio()
	if enabled:
		set_process(true)

func _process(delta: float) -> void:
	var db := -80.0 if muted else target_db
	player.volume_db = lerpf(player.volume_db, db, 1.0 - exp(-2.6 * delta))

func _build_ambience() -> AudioStreamWAV:
	var rng := RandomNumberGenerator.new()
	rng.seed = 198442
	var n := RATE * SECONDS
	var a := PackedFloat32Array()
	a.resize(n)
	var low := 0.0
	var mid := 0.0
	var high := 0.0
	for i in range(n):
		var t := float(i) / float(RATE)
		var white := rng.randf_range(-1.0, 1.0)
		low = lerpf(low, white, 0.006)
		mid = lerpf(mid, white, 0.075)
		high = lerpf(high, white, 0.48)
		# Cyclic layered waves; no pitched tones.
		var swell := 0.66 + 0.20 * sin(TAU * t / 4.0) + 0.11 * sin(TAU * t / 8.0 + 1.5)
		var windy := 0.62 + 0.21 * sin(TAU * t / 8.0 + 0.7)
		var rain := (white - high) * 0.09
		a[i] = clampf(low * 2.2 * swell + mid * 0.53 * windy + rain, -0.8, 0.8)
	var seam := RATE / 8
	for i in range(seam):
		var f := float(i) / float(seam)
		var x := lerpf(a[n - seam + i], a[i], f)
		a[i] = x
		a[n - seam + i] = x
	var b := PackedByteArray()
	b.resize(n * 2)
	for i in range(n):
		b.encode_s16(i * 2, int(roundf(a[i] * 30000.0)))
	var out := AudioStreamWAV.new()
	out.format = AudioStreamWAV.FORMAT_16_BITS
	out.mix_rate = RATE
	out.stereo = false
	out.data = b
	out.loop_mode = AudioStreamWAV.LOOP_FORWARD
	out.loop_begin = 0
	out.loop_end = n
	return out