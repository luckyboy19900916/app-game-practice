extends Node
## Motion and physically continuous facility trajectories; no scene-tree writes.
## Coordinates: original slide +Z downhill, swing local X hinges and horse local Z.
## Pendulum is an authored low-gravity harmonic approximation (not Newtonian simulation).
## The 2.1 rad/s angular rate, .62 rad envelope and strong settling match original.

const SWING_OMEGA: float = 2.1
const SWING_LIMIT: float = 0.62
const SETTLE_THRESHOLD: float = 0.06
const MAX_SUBSTEP: float = 1.0 / 240.0
const HORSE_MAX: float = 0.15

var angles := Vector2.ZERO
var velocities := Vector2.ZERO
var max_amplitudes := Vector2.ZERO
var push_count: int = 0
var push_log: Array[Dictionary] = []
var last_push_result: Dictionary = {}
var horse_angle: float = 0.0
var horse_velocity: float = 0.0
var horse_phase: float = 0.0
var horse_amplitude: float = 0.03
var horse_omega: float = 1.6
var elapsed: float = 0.0
var reduced_motion: bool = false
var occupied: bool = false
var settling: bool = false
var celebrating: bool = false
var rocking: bool = false

func _ready() -> void:
	reset()

func reset() -> void:
	angles = Vector2.ZERO
	velocities = Vector2(0.0, 0.16 * SWING_OMEGA)
	max_amplitudes = Vector2(0.0, amplitude(1))
	push_count = 0
	push_log.clear()
	last_push_result.clear()
	horse_angle = 0.0
	horse_velocity = 0.0
	horse_phase = 0.0
	horse_amplitude = 0.03
	horse_omega = 1.6
	elapsed = 0.0
	reduced_motion = false
	occupied = false
	settling = false
	celebrating = false
	rocking = false

func amplitude(index: int) -> float:
	if index != 0 and index != 1:
		return 0.0
	return sqrt(angles[index] * angles[index] + pow(velocities[index] / SWING_OMEGA, 2.0))

func swing_angle_degrees(index: int) -> float:
	return rad_to_deg(angles[clampi(index, 0, 1)])

func swing_seat_position(pivot_world: Transform3D, seat_offset: Vector3, index: int) -> Vector3:
	# pivot_world is the UNROTATED hinge transform (existing hinge orientation preserved).
	return pivot_world * (Basis(Vector3.RIGHT, -angles[clampi(index, 0, 1)]) * seat_offset)

func set_swings(left_occupied: bool, left_settling: bool, finale: bool) -> void:
	occupied = left_occupied
	settling = left_settling and not occupied
	celebrating = finale

func request_rocking(active: bool) -> void:
	rocking = active

func can_mount() -> bool:
	return amplitude(0) <= SETTLE_THRESHOLD + 0.000001

func push_swing() -> bool:
	# Each click adds angular energy at the existing angle, not an angle teleport.
	# Clip requested energy, never the seat position; all three legitimate pushes
	# deliberately use distinct safe levels and are recorded for audit.
	if occupied or settling or push_count >= 3:
		return false
	var pre := amplitude(0)
	var before_angle := angles.x
	var before_velocity := velocities.x
	var limit := SWING_LIMIT if not reduced_motion else 0.48
	# A mid-story accessibility toggle may leave higher inherited energy; never cut angle.
	limit = maxf(limit, pre)
	var planned := (0.30 + 0.145 * float(push_count)) if not reduced_motion else (0.20 + 0.12 * float(push_count))
	var target := minf(limit, maxf(planned, pre + (0.11 if not reduced_motion else 0.075)))
	var direction := 1.0
	if absf(before_velocity) > 0.0001:
		direction = signf(before_velocity)
	elif absf(before_angle) > 0.0001:
		direction = -signf(before_angle)
	velocities.x = direction * SWING_OMEGA * sqrt(maxf(0.0,target * target - before_angle * before_angle))
	push_count += 1
	var post := amplitude(0)
	max_amplitudes.x = maxf(max_amplitudes.x, post)
	last_push_result = {
		"push": push_count, "time": elapsed, "angle_before": before_angle,
		"angle_after": angles.x, "velocity_before": before_velocity,
		"velocity_after": velocities.x, "amplitude_before": pre,
		"amplitude_after": post, "energy_increment": 0.5 * SWING_OMEGA * SWING_OMEGA * (post * post - pre * pre),
		"reduced": reduced_motion
	}
	push_log.append(last_push_result.duplicate(true))
	return true

func advance(dt: float, reduced: bool = false) -> void:
	reduced_motion = reduced
	if not is_finite(dt) or dt <= 0.0:
		return
	# Bound sub-step for stability and preserve positive elapsed time. Main clamps
	# wall-clock separately; visual probes can run at arbitrary rates.
	var count := maxi(1, ceili(dt / MAX_SUBSTEP))
	var step := dt / float(count)
	for i in range(count):
		_step(step)

func _step(dt: float) -> void:
	elapsed += dt
	for i in range(2):
		var amp := amplitude(i)
		var damping: float
		if i == 0 and not occupied:
			damping = 3.2 if settling else (0.42 if reduced_motion else 0.22)
		else:
			var target := (0.48 if celebrating else 0.42) if occupied else 0.16
			if reduced_motion:
				target *= 0.48
			# Small feedback gain on velocity (pumping or braking), not angle scaling.
			damping = clampf((amp - target) * 3.3, -0.95, 2.0)
			# A mathematically exact zero equilibrium cannot be pumped through velocity
			# feedback alone; a minute continuous torque seeds an occupied stopped seat.
			if amp < 0.008:
				velocities[i] += 0.25 * dt
		var a: float = angles[i]
		var v: float = velocities[i]
		# Exact free harmonic rotation then velocity-only exponential work.
		# Preserves undamped amplitude at every integration step and damps monotonically
		# for an empty seat, including during settling. Drive approaches target smoothly.
		var c := cos(SWING_OMEGA * dt)
		var s := sin(SWING_OMEGA * dt)
		var next_a := a * c + v * s / SWING_OMEGA
		var next_v := (v * c - a * SWING_OMEGA * s) * exp(-damping * dt)
		# Angular position stays continuous. Energy envelope guards the next motion,
		# never scales the already established angle.
		var max_v := SWING_OMEGA * sqrt(maxf(0.0, SWING_LIMIT * SWING_LIMIT - next_a * next_a))
		angles[i] = clampf(next_a, -SWING_LIMIT, SWING_LIMIT)
		velocities[i] = clampf(next_v, -max_v, max_v)
		max_amplitudes[i] = maxf(max_amplitudes[i], amplitude(i))
	var want_amp := HORSE_MAX if rocking else 0.03
	var want_omega := 4.2 if rocking else 1.6
	if reduced_motion:
		want_amp *= 0.42
		want_omega *= 0.62
	# Ease frequency instead of reusing sin(time*new_frequency): no phase snap.
	var old := horse_angle
	horse_amplitude = lerpf(horse_amplitude, want_amp, 1.0 - exp(-2.0 * dt))
	horse_omega = lerpf(horse_omega, want_omega, 1.0 - exp(-2.5 * dt))
	horse_phase = fposmod(horse_phase + horse_omega * dt, TAU)
	horse_angle = sin(horse_phase) * horse_amplitude
	horse_velocity = (horse_angle - old) / dt

func jump_position(from: Vector3, to: Vector3, t: float, height: float) -> Vector3:
	# Parabolic low-gravity trajectory. Exact endpoints even at a moving mount
	# snapshot, initial/final vertical velocity explicit; squash belongs to cast.
	var u := clampf(t, 0.0, 1.0)
	return from.lerp(to, u) + Vector3.UP * maxf(0.0, height) * 4.0 * u * (1.0 - u)

func jump_velocity(from: Vector3, to: Vector3, t: float, height: float, duration: float) -> Vector3:
	if duration <= 0.0:
		return Vector3.ZERO
	var u := clampf(t, 0.0, 1.0)
	return (to - from + Vector3.UP * maxf(0.0, height) * 4.0 * (1.0 - 2.0 * u)) / duration

func slide_progress(t: float) -> float:
	# Original accelerated normalized progress, with world path arc-length baking.
	var u := clampf(t, 0.0, 1.0)
	return 0.35 * u + 0.65 * u * u

func slide_position(curve: Curve3D, t: float) -> Vector3:
	if curve == null or curve.point_count == 0:
		return Vector3.ZERO
	return curve.sample_baked(curve.get_baked_length() * slide_progress(t), true)

func slide_tangent(curve: Curve3D, t: float) -> Vector3:
	if curve == null or curve.point_count < 2:
		return Vector3.FORWARD
	var distance := curve.get_baked_length() * slide_progress(t)
	var d := minf(0.025, maxf(0.001, curve.get_baked_length() * 0.025))
	var a := curve.sample_baked(maxf(0.0, distance - d), true)
	var b := curve.sample_baked(minf(curve.get_baked_length(), distance + d), true)
	return (b - a).normalized()

func slide_pitch(curve: Curve3D, t: float) -> float:
	var tangent := slide_tangent(curve, t)
	return atan2(-tangent.y, tangent.z) * 0.75

func transfer_position(from: Vector3, to: Vector3, t: float, height: float) -> Vector3:
	# Teddy is carried by a gentle authored arc. Smooth endpoint velocity,
	# distinct from a ballistic leap; world anchor reattachment occurs at t=1.
	var u := clampf(t, 0.0, 1.0)
	var s := u * u * (3.0 - 2.0 * u)
	var lift := pow(sin(PI * u), 2.0) * maxf(0.0, height)
	return from.lerp(to, s) + Vector3.UP * lift
