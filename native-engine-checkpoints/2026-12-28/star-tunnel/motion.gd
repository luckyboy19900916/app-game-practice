extends Node3D
## A non-combat courier flight motor through the fixed star tunnel.
## All gameplay destinations are real coordinates. Narrative/activation belongs to main.
signal route_arrived(at:Vector3)
signal ring_restored(index:int)
const RING_GAP := 7.0
const TUNNEL_RADIUS := 7.5
const CLEAR_RADIUS := 6.8  # environment-certified narrowest inner radius
const CORRIDOR_LIMIT := 4.0
const HULL_PAD := 1.65
const GATE_Z := -57.0
const GATE_STOP := -54.75
const DARK_FIRST := 20
const DARK_LAST := 27
const MAX_SPEED := 10.0
const ACCEL := 5.0
const BRAKE := 5.8
var position_world := Vector3(0,-.35,0)
var velocity := Vector3.ZERO
var speed := 0.0
var roll := 0.0
var yaw := 0.0
var pitch := 0.0
var basis_world := Basis.IDENTITY
var drag := 0.0
var view_offset := 0.0
var gate_open := 0.0
var gate_blocked := false
var headlight := false
var restored_rings := PackedInt32Array()
var route_distance := 0.0
var peak_speed := 0.0
var min_wall_clearance := CLEAR_RADIUS
var _target := Vector3.ZERO
var _top := 8.0
var _active := false
var _arrived := true
var _stop := true
var _drag_goal := 0.0
var _coasting := false
var _clamp_count := 0

func _ready()->void:
	name="FlightMotion"
	reset()

func reset(at:Vector3=Vector3(0,-.35,0))->void:
	position_world=at
	position=at
	velocity=Vector3.ZERO
	speed=0.0
	roll=0.0
	yaw=0.0
	pitch=0.0
	basis_world=Basis.IDENTITY
	drag=0.0
	view_offset=0.0
	_drag_goal=0.0
	gate_open=0.0
	gate_blocked=false
	headlight=false
	restored_rings.clear()
	route_distance=0.0
	peak_speed=0.0
	min_wall_clearance=CLEAR_RADIUS-Vector2(at.x,at.y).length()-HULL_PAD
	_target=at
	_active=false
	_arrived=true
	_stop=true
	_coasting=false
	_clamp_count=0

func set_gate_open(value:float)->void:
	gate_open=clampf(value,0,1)

func set_headlight(value:bool)->void:
	headlight=value

## Chapter seek may explicitly reconstruct prior story state. This method never
## emits crossing events; gameplay must not call it to complete a chapter.
func seed_restored(indices)->void:
	restored_rings.clear()
	for i in range(DARK_FIRST,DARK_LAST+1):
		if i in indices:
			restored_rings.append(i)

func set_drag(value:float)->void:
	_drag_goal=clampf(value,-1.0,1.0)

func set_look(value:float)->void:
	set_drag(value)

func over_ring(index:int)->bool:
	return position_world.z<=-float(index)*RING_GAP

func near(at:Vector3, radius:float=1.1)->bool:
	return position_world.distance_to(at)<=maxf(radius,0.0)

func arrived()->bool:
	return _arrived

func target_world()->Vector3:
	return _target

func is_traveling()->bool:
	return _active

func clamp_count()->int:
	return _clamp_count

func _inside_tunnel(at:Vector3)->bool:
	return at.z>=-234.0 and at.z<=12.0

func _safe_target(at:Vector3)->Vector3:
	if not _inside_tunnel(at):
		return at
	var radial:=Vector2(at.x,at.y)
	if radial.length()>CORRIDOR_LIMIT:
		radial=radial.limit_length(CORRIDOR_LIMIT)
	return Vector3(radial.x,radial.y,at.z)

## A target outside the safe hull corridor cannot cause a false arrival.
## Destinations beyond the gate remain pending until it really opens.
func travel_to(at:Vector3,top_speed:float=8.0,stop:bool=true)->bool:
	var safe:=_safe_target(at)
	if not safe.is_equal_approx(at):
		return false
	_target=at
	_top=clampf(top_speed,.15,MAX_SPEED)
	_stop=stop
	_arrived=false
	_active=true
	_coasting=false
	gate_blocked=false
	if position_world.distance_to(_target)<.02 and velocity.length()<.08:
		_finish_at(_target)
	return true

func cruise_to(at:Vector3,top_speed:float=9.0)->bool:
	return travel_to(at,top_speed,false)

func halt()->void:
	# Used by terminal story state: physically brake in place over following ticks.
	_active=false
	_arrived=true
	_coasting=true

func _finish_at(at:Vector3)->void:
	position_world=at
	_active=false
	_arrived=true
	gate_blocked=false
	if _stop:
		velocity=Vector3.ZERO
		speed=0.0
		_coasting=false
	else:
		_coasting=true
	route_arrived.emit(at)

func _effective_target()->Vector3:
	gate_blocked=false
	if gate_open<.94 and position_world.z>GATE_Z and _target.z<GATE_STOP:
		gate_blocked=true
		# The near hull surface keeps clearance even at rest.
		var t:=_target
		t.z=GATE_STOP
		return t
	return _target

func _scan_planes(before:Vector3,after:Vector3)->void:
	if not headlight or after.z>=before.z:
		return
	for i in range(DARK_FIRST,DARK_LAST+1):
		if i in restored_rings:
			continue
		var plane:=-float(i)*RING_GAP
		if before.z>plane and after.z<=plane:
			var k:=clampf((plane-before.z)/(after.z-before.z),0,1)
			var crossing:=before.lerp(after,k)
			if Vector2(crossing.x,crossing.y).length()<=CORRIDOR_LIMIT+.001:
				restored_rings.append(i)
				# Event order is physical forward crossing order, no timer or lookahead.
				ring_restored.emit(i)

func _safety(before:Vector3,wanted:Vector3,dt:float)->Vector3:
	var p:=_safe_target(wanted)
	if gate_open<.94 and before.z>=GATE_STOP-.01 and p.z<GATE_STOP:
		p.z=GATE_STOP
		gate_blocked=true
	if p.distance_squared_to(wanted)>0.0000001:
		_clamp_count+=1
		velocity=(p-before)/maxf(.000001,dt)
	return p

func _update_orientation(dt:float,reduced:bool)->void:
	drag=lerpf(drag,_drag_goal,1.0-exp(-dt*4.8))
	view_offset=drag*(.26 if reduced else .82)
	var f:=velocity.normalized() if velocity.length_squared()>.001 else Vector3(0,0,-1)
	var wanted_yaw:=clampf(atan2(-f.x,maxf(.65,-f.z)),-.25,.25)
	var wanted_pitch:=clampf(atan2(f.y,maxf(.65,-f.z)),-.18,.18)
	var wanted_roll:=clampf(-velocity.x*.035-drag*.10,-.21,.21)
	if reduced:
		wanted_yaw*=.45
		wanted_pitch*=.42
		wanted_roll*=.20
	var rate:=1.0-exp(-dt*5.5)
	yaw=lerpf(yaw,wanted_yaw,rate)
	pitch=lerpf(pitch,wanted_pitch,rate)
	roll=lerpf(roll,wanted_roll,rate)
	basis_world=Basis.from_euler(Vector3(pitch,yaw,roll))

func _substep(dt:float,reduced:bool)->void:
	var before:=position_world
	if _active:
		var target:=_effective_target()
		var offset:=target-position_world
		var left:=offset.length()
		if left<.018:
			position_world=target
			if gate_blocked:
				velocity=Vector3.ZERO
			else:
				_finish_at(target)
		else:
			var forward:=offset/left
			var desired_speed:=_top if not _stop and not gate_blocked else minf(_top,sqrt(2.0*BRAKE*left))
			# Slightly tighter low-speed capture helps stop close to candy and pad.
			if _stop or gate_blocked:
				desired_speed=minf(desired_speed,maxf(.09,left*5.3))
			var desired:=forward*desired_speed
			var max_delta:=(BRAKE if desired.length()<velocity.length() else ACCEL)*dt
			velocity=velocity.move_toward(desired,max_delta)
			var moved:=velocity*dt
			# Snap only a last sub-centimetre/sub-step overshoot along this route,
			# never a story checkpoint. Preserve cruise velocity for next leg.
			if moved.dot(offset)>0 and moved.length()>=left and moved.normalized().dot(forward)>.96:
				position_world=target
				if gate_blocked:
					velocity=Vector3.ZERO
				else:
					_finish_at(target)
			else:
				position_world=_safety(before,before+moved,dt)
	elif _coasting:
		# If main does not chain a cruise leg on arrival, brake without more motion.
		# It can chain instantly and retain the previous forward velocity.
		velocity=velocity.move_toward(Vector3.ZERO,BRAKE*dt)
		if velocity.length_squared()<.000001:
			velocity=Vector3.ZERO
			_coasting=false
	else:
		velocity=Vector3.ZERO
	speed=velocity.length()
	peak_speed=maxf(peak_speed,speed)
	route_distance+=position_world.distance_to(before)
	if _inside_tunnel(position_world):
		min_wall_clearance=minf(min_wall_clearance,CLEAR_RADIUS-HULL_PAD-Vector2(position_world.x,position_world.y).length())
	_scan_planes(before,position_world)
	_update_orientation(dt,reduced)

func advance(delta:float,reduced_motion:bool=false)->void:
	var remaining:=clampf(delta,0.0,.12)
	while remaining>.000001:
		var step:=minf(remaining,1.0/120.0)
		_substep(step,reduced_motion)
		remaining-=step
	position=position_world
	# Main uses basis_world for ship presentation; actual route position remains
	# unaffected by look-drag so players cannot accidentally miss an action.
