extends RefCounted
## Root-only gravity integrator, intentionally no Node3D writes, pointer or
## occupancy. Motion owns acceptance and the sole logical root. One start
## per accepted placement, one native surface contact. Source: tested R7e.
const G:=9.81
var active:=false
var contact_committed:=false
var elapsed:=0.
var root_position:=Vector3.ZERO
var release_start:=Vector3.ZERO
var goal_position:=Vector3.ZERO
var release_velocity:=Vector3.ZERO
var vertical_velocity:=0.
var alignment_duration:=0.
var previous_gap:=0.
var initial_gap:=0.
var pending:Dictionary={}
var event:Dictionary={}
func reset()->void:
	active=false;contact_committed=false;pending.clear();event.clear()
	elapsed=0.;vertical_velocity=0.;previous_gap=0.;initial_gap=0.
func start_drop(root_pos:Vector3,goal_pos:Vector3,actual_root_velocity:Vector3,initial_surface_gap:float)->bool:
	if active or contact_committed or not pending.is_empty():return false
	if not root_pos.is_finite() or not goal_pos.is_finite() or not actual_root_velocity.is_finite() or not is_finite(initial_surface_gap):return false
	root_position=root_pos;release_start=root_pos;goal_position=goal_pos
	release_velocity=actual_root_velocity.limit_length(5.)
	# Auto-lift is not a launch. Preserve physical downward velocity.
	vertical_velocity=minf(0.,actual_root_velocity.y)
	release_velocity.y=vertical_velocity
	initial_gap=maxf(0.,initial_surface_gap);previous_gap=initial_gap
	var root_height:=maxf(0.,root_pos.y-goal_pos.y)
	var estimate:float=(vertical_velocity+sqrt(maxf(0.,vertical_velocity*vertical_velocity+2.*G*root_height)))/G
	alignment_duration=clampf(estimate*.47,.020,.20)
	elapsed=0.;active=true;return true
func registration_at(t:float)->Vector2:
	var a:=Vector2(release_start.x,release_start.z);var b:=Vector2(goal_position.x,goal_position.z)
	if t>=alignment_duration:return b
	var u:=clampf(t/maxf(.001,alignment_duration),0.,1.);var u2:=u*u;var u3:=u2*u
	var v:=Vector2(release_velocity.x,release_velocity.z)
	return (2.*u3-3.*u2+1.)*a+(u3-2.*u2+u)*v*alignment_duration+(-2.*u3+3.*u2)*b
func propose_step(dt:float)->Dictionary:
	if not active or not pending.is_empty():return {"valid":false,"active":active,"root":root_position}
	if dt<=0. or dt>.020001 or not is_finite(dt):return {"valid":false,"active":true,"needs_subdivision":true,"root":root_position}
	var next_time:=elapsed+dt
	var xy:=registration_at(next_time)
	var next_root:=Vector3(xy.x,root_position.y+vertical_velocity*dt-.5*G*dt*dt,xy.y)
	pending={"dt":dt,"elapsed_before":elapsed,"elapsed":next_time,"root_before":root_position,"root":next_root,"vertical_before":vertical_velocity,
		"vertical_velocity":vertical_velocity-G*dt,"previous_gap":previous_gap}
	return {"valid":true,"active":true,"root":next_root,"elapsed":next_time,"vertical_velocity":pending.vertical_velocity,"alignment_duration":alignment_duration}
func resolve_surface(surface:Dictionary)->Dictionary:
	if pending.is_empty() or not active:return {"valid":false,"active":active,"root":root_position}
	if not surface.has("gap") or not is_finite(float(surface.gap)):
		pending.clear();active=false
		return {"valid":false,"active":false,"root":root_position,"error":"actual/native surface measurement required"}
	var p:=pending;pending={}
	var gap:=float(surface.gap);var dt:float=p.dt;var old_gap:float=p.previous_gap
	var next:Vector3=p.root;var next_v:float=p.vertical_velocity
	if gap>.0000005 or next_v>=0.:
		root_position=next;elapsed=p.elapsed;vertical_velocity=next_v;previous_gap=gap
		return {"valid":true,"active":true,"contact":false,"root":root_position,"elapsed":elapsed,"actual_bottom_gap_m":gap,"vertical_velocity":vertical_velocity,"remaining_dt":0.}
	var fraction:=clampf(old_gap/maxf(.000001,old_gap-gap),0.,1.) if old_gap>0. else 0.
	var hit_dt:=dt*fraction
	elapsed=float(p.elapsed_before)+hit_dt
	var normal_speed:=maxf(0.,(old_gap-gap)/maxf(dt,.000001))
	var root_speed:=maxf(0.,-(float(p.vertical_before)-G*hit_dt))
	var correction:=maxf(0.,-gap)
	var xy:=registration_at(elapsed)
	root_position=Vector3(xy.x,next.y+correction,xy.y)
	var point:Vector3=surface.get("point",Vector3(next.x,goal_position.y,next.z))
	point+=root_position-next
	active=false;contact_committed=true;vertical_velocity=0.;previous_gap=0.
	event={"valid":true,"active":false,"contact":true,"root":root_position,"elapsed":elapsed,
		"contact_age":elapsed,"first_support_age":elapsed,"impact_normal_speed_m_s":normal_speed,"impact_root_speed_m_s":root_speed,
		"first_support_group":str(surface.get("group","native-surface")),"first_support_mesh":str(surface.get("mesh","unknown")),
		"first_support_point":point,"correction_m":correction,"pre_crossing_gap_m":old_gap,"crossing_gap_m":gap,
		"remaining_dt":dt-hit_dt,"alignment_complete":elapsed>=alignment_duration-.000001}
	return event.duplicate(true)
func step_drop(dt:float,sample_surface:Callable)->Dictionary:
	# sample_surface receives the proposal. Caller applies proposed logical
	# root and material pose, then returns actual support witness, never root-only.
	var left:=dt;var result:Dictionary={}
	while active and left>.000001:
		var h:=minf(.02,left)
		var proposal:=propose_step(h)
		if not proposal.get("valid",false):return proposal
		var measured=sample_surface.call(proposal)
		if not measured is Dictionary:return {"valid":false,"active":false,"root":root_position,"error":"native support callback must return Dictionary"}
		result=resolve_surface(measured)
		left-=h
		if result.get("contact",false):
			result.remaining_dt+=left
			return result
		if not result.get("valid",false):return result
	return result
