extends Node3D
## Continuous skating and true traced flower-ring closure, in lake-world X/Z units.
## No version/state task advancement happens here; main owns the narrative.
signal flower_lit(index:int, total:int)
signal ring_closed(index:int)
const MAX_SPEED := 2.35
const MAX_TRAIL := 520
const SAMPLE_SPACING := 0.040
const PLAYER_PAD := 0.13
const X_LIMIT := 4.4
const Z_MIN := -4.4
const Z_MAX := 3.9
const NO_POINTER := -99
const RING_CENTERS := [Vector2(.35,-.35),Vector2(.4,2.05),Vector2(-1.42,1.35),Vector2(0,-.6)]
var position_xz := Vector2(.75,1.0)
var heading := 0.25
var velocity := Vector2.ZERO
var speed := 0.0
var lean := 0.0
var stride_phase := 0.0
var enabled := true
var ring_index := -1
var ring_points: Array[Vector2] = []
var lit := PackedByteArray()
var lit_count := 0
var closure_start := -1
var _closed := false
var _assist := false
var _next := -1
var _pointer_id := NO_POINTER
var _pointer_target := Vector2.ZERO
var _tap_valid := false
var _tap_target := Vector2.ZERO
var _tap_time := 0.0
var _direction := Vector2.ZERO
var _script_target := Vector2.ZERO
var _has_script_target := false
var _obstacles: Array = [{"center":Vector2(-1.42,1.35),"radii":Vector2(.65,.48),"turn":0.0}]
var _history: Array[Vector3] = []
var _trail: MultiMesh
var _trail_node: MultiMeshInstance3D
var _stamp := PackedFloat32Array()
var _gold := PackedByteArray()
var _faded := PackedByteArray()
var _trail_count := 0
var _trail_head := 0
var _clock := 0.0
var _fade_clock := 0.0
var _star_tail := false
var _sample_pos := Vector2.ZERO
var _sample_heading := 0.0
var _sample_valid := false

func _ready() -> void:
	name = "SkateMotion"
	_create_trail()
	reset()

func _create_trail() -> void:
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.vertex_color_use_as_albedo = true
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	var strip := PlaneMesh.new()
	strip.size = Vector2.ONE
	strip.material = mat
	_trail = MultiMesh.new()
	_trail.transform_format = MultiMesh.TRANSFORM_3D
	_trail.use_colors = true
	_trail.mesh = strip
	_trail.instance_count = MAX_TRAIL * 2
	_trail.visible_instance_count = 0
	_stamp.resize(MAX_TRAIL)
	_gold.resize(MAX_TRAIL)
	_faded.resize(MAX_TRAIL)
	_trail_node = MultiMeshInstance3D.new()
	_trail_node.name = "TwinBladeIceTraces"
	_trail_node.multimesh = _trail
	_trail_node.layers = 1 << 18
	_trail_node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_trail_node.gi_mode = GeometryInstance3D.GI_MODE_DISABLED
	_trail_node.custom_aabb = AABB(Vector3(-X_LIMIT-0.4,-0.05,Z_MIN-0.4),Vector3(2*X_LIMIT+.8,.20,Z_MAX-Z_MIN+.8))
	add_child(_trail_node)

func reset(at: Vector2 = Vector2(.75,1.0), facing:float = .25) -> void:
	position_xz = at
	heading = facing
	velocity = Vector2.ZERO
	speed = 0.0
	lean = 0.0
	stride_phase = 0.0
	enabled = true
	clear_target()
	_clear_input()
	finish_ring()
	_history.clear()
	_history.append(Vector3(at.x,at.y,facing))
	_trail_count = 0
	_trail_head = 0
	_clock = 0.0
	_fade_clock = 0.0
	_star_tail = false
	_sample_pos = at
	_sample_heading = facing
	_sample_valid = true
	if _trail!=null:
		_trail.visible_instance_count = 0

func set_enabled(value:bool) -> void:
	if enabled == value:
		return
	enabled = value
	_clear_input()

func cancel_input() -> void:
	_clear_input()

func _clear_input() -> void:
	_pointer_id = NO_POINTER
	_tap_valid = false
	_tap_time = 0.0
	_direction = Vector2.ZERO
	_assist = false

func set_target(at:Vector2) -> void:
	_script_target = _bounded(at)
	_has_script_target = true

func clear_target() -> void:
	_has_script_target = false

func set_obstacles(obstacles:Array) -> void:
	_obstacles = []
	for data in obstacles:
		if data is Dictionary and data.get("center") is Vector2 and data.get("radii") is Vector2:
			_obstacles.append(data.duplicate())

func set_star_tail(value:bool) -> void:
	_star_tail = value

func _bounded(p:Vector2) -> Vector2:
	return Vector2(clampf(p.x,-X_LIMIT,X_LIMIT),clampf(p.y,Z_MIN,Z_MAX))

func point_begin(id:int, world_xz:Vector2) -> bool:
	if not enabled or _pointer_id!=NO_POINTER:
		return false
	_pointer_id=id
	_pointer_target=_bounded(world_xz)
	_tap_valid=false
	_assist=false
	_direction=Vector2.ZERO
	return true

func point_move(id:int, world_xz:Vector2) -> bool:
	if not enabled or id!=_pointer_id:
		return false
	_pointer_target=_bounded(world_xz)
	return true

func point_end(id:int, world_xz:Vector2, cancel:bool=false) -> bool:
	if id!=_pointer_id:
		return false
	_pointer_id=NO_POINTER
	_tap_target=_bounded(world_xz)
	_tap_valid=not cancel and enabled
	_tap_time=1.8 if _tap_valid else 0.0
	_assist=false
	return true

func set_direction(direction:Vector2) -> void:
	var d:=direction.limit_length(1.0) if enabled else Vector2.ZERO
	if d.length_squared()>0.01 and _direction.distance_squared_to(d)>0.001:
		_assist=false
		_tap_valid=false
	_direction=d

func request_assist() -> bool:
	if not enabled or ring_index<0 or _closed:
		return false
	_assist=true
	_tap_valid=false
	_direction=Vector2.ZERO
	_pointer_id=NO_POINTER
	if _next<0:
		_choose_nearest()
	return true

func is_assisted() -> bool:
	return _assist or (_pointer_id!=NO_POINTER and _inside_ring(_pointer_target)) or (_tap_valid and _inside_ring(_tap_target))

static func _heart_at(a:float) -> Vector2:
	return Vector2(1.6*pow(sin(a),3.0),-.6-1.6*(13.0*cos(a)-5.0*cos(2.0*a)-2.0*cos(3.0*a)-cos(4.0*a))/17.0)

static func points_for_ring(index:int) -> Array[Vector2]:
	var pts:Array[Vector2] = []
	match index:
		0,1,2:
			var c:Vector2=RING_CENTERS[index]
			var n:=12 if index==2 else 10
			var rx:=1.0 if index==2 else (.86 if index==0 else .8)
			var rz:=.86 if index==0 else .8
			for i in range(n):
				var a:=TAU*float(i)/n
				pts.append(c+Vector2(sin(a)*rx,cos(a)*rz))
		3:
			# Equal arc spacing on the heart; include smooth closing segment.
			var fine:Array[Vector2] = [_heart_at(PI)]
			var run:=PackedFloat32Array([0.0])
			var length:=0.0
			for i in range(1,481):
				var p:=_heart_at(PI+TAU*float(i)/480.0)
				length+=p.distance_to(fine[-1])
				fine.append(p)
				run.append(length)
			var j:=1
			for i in range(24):
				var wanted:=length*float(i)/24.0
				while j<480 and run[j]<wanted:
					j+=1
				var t:=clampf((wanted-run[j-1])/maxf(run[j]-run[j-1],.000001),0.0,1.0)
				pts.append(fine[j-1].lerp(fine[j],t))
	return pts

func begin_ring(index:int) -> void:
	finish_ring()
	if index<0 or index>3:
		return
	ring_index=index
	ring_points=points_for_ring(index)
	lit.resize(ring_points.size())
	lit.fill(0)
	lit_count=0
	closed_reset()

func closed_reset() -> void:
	closure_start=-1
	_closed=false
	_next=-1
	_assist=false

func finish_ring() -> void:
	ring_index=-1
	ring_points.clear()
	lit.clear()
	lit_count=0
	closed_reset()
	_tap_valid=false

func ring_complete() -> bool:
	return _closed and ring_index>=0

func ring_has_all_flowers() -> bool:
	return ring_index>=0 and lit_count==ring_points.size()

func _inside_ring(p:Vector2) -> bool:
	if ring_index<0 or _closed:
		return false
	var c:Vector2=RING_CENTERS[ring_index]
	var r:=0.40 if ring_index==3 else 0.46
	return p.distance_to(c)<=r

func _choose_nearest() -> void:
	_next=-1
	var best:=INF
	for i in range(ring_points.size()):
		if lit[i]!=0:
			continue
		var d:=position_xz.distance_to(ring_points[i])
		if d<best:
			best=d
			_next=i

func _choose_following() -> void:
	if ring_has_all_flowers():
		_next=closure_start
		return
	if _next<0:
		_choose_nearest()
		return
	for j in range(1,ring_points.size()+1):
		var k:=(_next+j)%ring_points.size()
		if lit[k]==0:
			_next=k
			return

func guide_point() -> Vector2:
	if ring_index<0 or _closed:
		return position_xz
	if ring_has_all_flowers() and closure_start>=0:
		return ring_points[closure_start]
	if _next<0:
		_choose_nearest()
	elif lit[_next]!=0:
		_choose_following()
	return ring_points[_next] if _next>=0 else position_xz

func _segment_distance(p:Vector2,a:Vector2,b:Vector2) -> float:
	var d:=b-a
	var u:=clampf((p-a).dot(d)/maxf(d.length_squared(),0.0000001),0.0,1.0)
	return p.distance_to(a+d*u)

func _detect_ring(from:Vector2,to:Vector2) -> void:
	if not enabled or ring_index<0 or _closed or from.distance_squared_to(to)<0.000000001:
		return
	var radius:=0.15 if ring_index==3 else 0.20
	# Evaluate closure before collecting new flowers, so the last flower cannot
	# make a nearby start register as a simultaneous, fake closing contact.
	if ring_has_all_flowers() and closure_start>=0:
		if _segment_distance(ring_points[closure_start],from,to)<=radius:
			_closed=true
			_assist=false
			_tap_valid=false
			ring_closed.emit(ring_index)
		return
	for i in range(ring_points.size()):
		if lit[i]==0 and _segment_distance(ring_points[i],from,to)<=radius:
			if closure_start<0:
				closure_start=i
			lit[i]=1
			lit_count+=1
			flower_lit.emit(i,lit_count)
	if ring_has_all_flowers():
		_next=closure_start

func _lead() -> Dictionary:
	if enabled:
		if _direction.length_squared()>0.01:
			return {"target":_bounded(position_xz+_direction*2.0),"keen":false}
		if _pointer_id!=NO_POINTER:
			if _inside_ring(_pointer_target):
				return {"target":guide_point(),"keen":true}
			return {"target":_pointer_target,"keen":false}
		if _assist and ring_index>=0 and not _closed:
			return {"target":guide_point(),"keen":true}
		if _tap_valid:
			if _inside_ring(_tap_target):
				return {"target":guide_point(),"keen":true}
			return {"target":_tap_target,"keen":false}
	if _has_script_target:
		return {"target":_script_target,"keen":false}
	return {}

func _solve_obstacles(at:Vector2) -> Vector2:
	var p:=at
	for o in _obstacles:
		var center:Vector2=o["center"]
		var r:Vector2=o["radii"]+Vector2.ONE*PLAYER_PAD
		var angle:=float(o.get("turn",0.0))
		var local:Vector2=(p-center).rotated(-angle)
		var unit:=Vector2(local.x/maxf(.01,r.x),local.y/maxf(.01,r.y))
		var k:=unit.length()
		if k<1.0:
			if k<.00001:
				unit=Vector2(1,0)
				k=1.0
			var edge:=unit/k*r
			p=center+edge.rotated(angle)
	return _bounded(p)

## Route-level assist detours around blocking ellipses. Manual control can still
## skate right to an island edge. Only recompute a waypoint, never teleport.
func _detour(target:Vector2) -> Vector2:
	var answer:=target
	var best:=INF
	for o in _obstacles:
		var center:Vector2=o["center"]
		var radii:Vector2=o["radii"]+Vector2.ONE*(PLAYER_PAD+.025)
		var rot:=float(o.get("turn",0.0))
		var a:Vector2=(position_xz-center).rotated(-rot)/radii
		var b:Vector2=(target-center).rotated(-rot)/radii
		var d:=b-a
		var k:=clampf(-a.dot(d)/maxf(.000001,d.length_squared()),0.0,1.0)
		if (a+d*k).length()>1.001 or b.length()<1.0:
			continue
		var dist:=position_xz.distance_to(center)
		if dist>=best:
			continue
		best=dist
		var start_angle:=a.angle()
		var delta_angle:=wrapf(b.angle()-start_angle,-PI,PI)
		var take:=signf(delta_angle)*minf(absf(delta_angle),.50)
		if absf(take)<.10:
			take=.10
		var arc:=Vector2.from_angle(start_angle+take)*radii*1.10
		answer=center+arc.rotated(rot)
	return _bounded(answer)

func _substep(dt:float, reduced:bool) -> void:
	_clock+=dt
	if _tap_valid:
		_tap_time-=dt
		if _tap_time<=0.0:
			_tap_valid=false
	var prev:=position_xz
	var was:=heading
	var lead:=_lead()
	if not lead.is_empty():
		var target:Vector2=lead["target"]
		if bool(lead["keen"]) or _has_script_target:
			target=_detour(target)
		var offset:=target-position_xz
		var distance:=offset.length()
		var keen:=bool(lead["keen"])
		var desired_yaw:=atan2(offset.x,offset.y) if distance>.00001 else heading
		var error:=wrapf(desired_yaw-heading,-PI,PI)
		# Steering is deliberately limited, with quicker low-speed pivoting.
		var turn_limit:=lerpf(5.7,3.3,clampf(speed/MAX_SPEED,0.0,1.0))
		heading=wrapf(heading+clampf(error*5.9,-turn_limit,turn_limit)*dt,-PI,PI)
		var aligned:=maxf(0.0,cos(error))
		var max_v:=1.55 if keen else MAX_SPEED
		var desired_speed:=minf(max_v,distance*(4.8 if keen else 3.0))*(.14+.86*aligned)
		if distance<.055:
			desired_speed=0.0
		var fwd:=Vector2(sin(heading),cos(heading))
		var v:=fwd*desired_speed
		var response:=7.8 if keen else 4.8
		velocity=velocity.lerp(v,1.0-exp(-dt*response))
		var braking:=distance<.10 and not keen
		if braking:
			velocity*=exp(-dt*5.5)
	else:
		velocity*=exp(-dt*1.55)
	if velocity.length_squared()<0.000006:
		velocity=Vector2.ZERO
	var desired:=prev+velocity*dt
	position_xz=_solve_obstacles(desired)
	if position_xz.distance_squared_to(desired)>0.000000001:
		# Remove the blocked component instead of accumulating speed into an edge.
		velocity=(position_xz-prev)/maxf(dt,.000001)
	speed=velocity.length()
	var turn:=wrapf(heading-was,-PI,PI)/maxf(dt,.000001)
	var target_lean:=clampf(turn/3.0,-1.0,1.0)*clampf(speed/1.2,0.0,1.0)*(0.33 if reduced else 1.0)
	lean=lerpf(lean,target_lean,1.0-exp(-dt*6.7))
	stride_phase=fposmod(stride_phase+speed*dt*1.9,TAU)
	_detect_ring(prev,position_xz)
	_update_sample()

func advance(delta:float,reduced_motion:bool=false) -> void:
	var remaining:=clampf(delta,0.0,0.12)
	# Sub-step continuous movement with at most 1/120s integration.
	while remaining>0.000001:
		var dt:=minf(remaining,1.0/120.0)
		_substep(dt,reduced_motion)
		remaining-=dt
	if _clock-_fade_clock>=.08333:
		_fade_clock=_clock
		_age_trail(reduced_motion)

func _update_sample() -> void:
	if not _sample_valid:
		_sample_pos=position_xz
		_sample_heading=heading
		_sample_valid=true
		return
	if _sample_pos.distance_to(position_xz)<SAMPLE_SPACING:
		return
	var center:=position_xz
	var from:=_sample_pos
	_history.append(Vector3(center.x,center.y,heading))
	if _history.size()>720:
		_history.pop_front()
	if _trail!=null:
		var l0:=Vector2(cos(_sample_heading),-sin(_sample_heading))*.057
		var l1:=Vector2(cos(heading),-sin(heading))*.057
		var slot:=_trail_head
		var hue:=Color(.90,.68,.34,.58) if _star_tail else Color(.67,.88,1.0,.47)
		for j in range(2):
			var sign_:float=1.0 if j==0 else -1.0
			var a:=from+l0*sign_
			var b:=center+l1*sign_
			var d:=b-a
			var mid:=(a+b)*.5
			var basis:=Basis(Vector3.UP,atan2(d.x,d.y))*Basis.from_scale(Vector3(.024 if j==0 else .02,1.0,maxf(.006,d.length()*1.11)))
			_trail.set_instance_transform(slot*2+j, Transform3D(basis, Vector3(mid.x,.017+j*.001,mid.y)))
			_trail.set_instance_color(slot*2+j,hue)
		_stamp[slot]=_clock
		_gold[slot]=int(_star_tail)
		_faded[slot]=0
		_trail_head=(_trail_head+1)%MAX_TRAIL
		_trail_count=mini(MAX_TRAIL,_trail_count+1)
		_trail.visible_instance_count=_trail_count*2
	_sample_pos=center
	_sample_heading=heading

func _age_trail(reduced:bool) -> void:
	if _trail==null:
		return
	for i in range(_trail_count):
		if _faded[i]!=0:
			continue
		var age:=_clock-_stamp[i]
		var fade:=1.0-smoothstep(4.0,15.0,age)
		var opacity:=fade*(.70 if reduced else 1.0)
		var hue:=Color(.90,.68,.34,.58*opacity) if _gold[i]!=0 else Color(.67,.88,1.0,.47*opacity)
		for j in range(2):
			_trail.set_instance_color(i*2+j,hue)
		if age>=15.0:
			_faded[i]=1

func behind(distance:float) -> Vector3:
	var p:=behind_pose(distance)
	return Vector3(p.x,0,p.y)

## Returns x,z,heading. Followers should interpolate; exact distance follows path, not world straight-line.
func behind_pose(distance:float) -> Vector3:
	var cursor:=Vector3(position_xz.x,position_xz.y,heading)
	var remain:=maxf(distance,0.0)
	for i in range(_history.size()-1,-1,-1):
		var next:=_history[i]
		var d:=Vector2(cursor.x,cursor.y).distance_to(Vector2(next.x,next.y))
		if remain<=d and d>0.00001:
			var k:=remain/d
			return Vector3(lerpf(cursor.x,next.x,k),lerpf(cursor.y,next.y,k),lerp_angle(cursor.z,next.z,k))
		remain-=d
		cursor=next
	return cursor

func trail_segment_count() -> int:
	return _trail_count
