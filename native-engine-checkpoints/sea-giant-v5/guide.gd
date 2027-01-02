extends "res://giant.gd"

# Anticipate the next movement with eyes first, then wrists. The right hand
# remains the moving floor, so recompute the pose from the base animation.
var landing := Vector3.ZERO
var destination := Vector3.ZERO

func set_attention_targets(child_world: Vector3, boat_world: Vector3) -> void:
	destination = boat_world
	super.set_attention_targets(child_world,boat_world)

func animate(t: float, step: int) -> void:
	if not sculpt_valid:
		return
	var u := maxf(0.0, t - last_clock)
	var beat := stage_time + u if step == pose_stage and t >= last_clock else 0.0
	var kid := gaze_child
	var boat := destination
	if step == 5:
		# Lead the player from the lantern to the open palm.
		gaze_child = kid.lerp(hand.global_position, _smooth(1.15,2.15,beat)*0.9)
	if step == 6:
		gaze_child = kid.lerp(boat,_smooth(1.52,2.7,beat))
	if step == 7:
		# Let the eyes return from the harbour to the last post before moonrise.
		gaze_boat = boat.lerp(landing,_smooth(3.65,5.25,beat))
	if step == 8:
		gaze_child = landing.lerp(kid,_smooth(1.35,2.46,beat))
		gaze_boat = gaze_child
	super.animate(t,step)
	var left: Node3D = joints["PalmL"]
	var right: Node3D = joints["PalmR"]
	var invite := _smooth(1.45,2.65,beat) if step == 6 else (1.0-_smooth(0.0,1.1,beat) if step == 7 else 0.0)
	var send_home := _smooth(3.84,5.12,beat) if step == 7 else (1.0-_smooth(1.30,2.25,beat) if step == 8 else 0.0)
	left.rotation.y -= 0.68*invite
	left.rotation.x -= 0.48*invite
	left.rotation.z += 0.32*invite
	right.rotation.y += 0.34*send_home
	right.rotation.x += 0.10*send_home
	if step == 5:
		right.rotation.y += 0.22*_smooth(1.0,2.25,beat)
	elif step == 6:
		right.rotation.y += 0.22*(1.0-_smooth(0.0,0.95,beat))
