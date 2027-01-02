extends RefCounted
# Material-located, hand-driven response. No ownership of cat roots or grid.
var enabled:bool=not OS.get_cmdline_user_args().has("--r45-off")
var cells:Array[Dictionary]=[]
var active:=-1
var taken:Dictionary={}
var last_pixel:=Vector2.ZERO
var last_sample:=0.
var press_clock:=0.
var press_pixel:=Vector2.ZERO
var last_point:=Vector3.ZERO
var live_on:=false
var events:Array[Dictionary]=[]
var speed:=0.
func _init()->void:
	reset()
func reset()->void:
	cells.clear()
	for i in 5:cells.append({"amp":0.,"goal":0.,"face":0.,"station":.5,"side":0.,"aim":Vector3.ZERO,"normal":Vector3.UP,"hand_aim":Vector3.ZERO,"hand_normal":Vector3.UP,"hand_dir":Vector3.ZERO,"hand_target_dir":Vector3.ZERO,"hand_origin":Vector3.ZERO,"dir":Vector3.ZERO,"target_dir":Vector3.ZERO,"t":0.,"hold_until":0.,"piece":"","triangle":-1})
	active=-1;taken={};live_on=false;speed=0.;events.clear()
func data(i:int)->Dictionary:return cells[i]
func _locate(i:int,h:Dictionary,cast:Node3D)->void:
	var a:Dictionary=cast._actors[i];var s:=cells[i]
	var local:=Vector3.ZERO;var side:=0.;var station:=.5;var face:=0.
	if i==4:
		local=h.get("source_local",Vector3.ZERO)
		var group:String=h.get("group","")
		face=1. if group in ["Cranium","Rest cheek","Up cheek","Chin","Near muzzle","Far muzzle","Bridge","Nose","Near ear bowl","Up ear bowl","Neck"] else .12
		station=clampf(float(h.get("main_t",.5)),0.,1.)
		side=clampf(local.z/.22,-1.,1.)
	else:
		local=a.model.to_local(h.world)
		face=1. if cast._face_part(String(h.get("part",""))) or (h.get("node") is Node3D and a.head_pose.is_ancestor_of(h.node)) else .12
		station=cast._afternoon_t(local,a.ground_rail,a.ground_lengths)
		var rel:Vector3=local-Vector3(a.head_rest_pos)
		side=clampf(rel.x/.24,-1.,1.)
	# The press target is the actual world point, not a guessed screen zone.
	s.face=face;s.station=station;s.side=side;s.aim=local;s.normal=a.model.global_transform.basis.inverse()*Vector3(h.get("normal",Vector3.UP));s.piece=h.get("part","");s.triangle=h.get("triangle",-1)
func begin(h:Dictionary,p:Vector2,t:float,cast:Node3D)->bool:
	if h.is_empty():return false
	active=int(h.cat);taken=h.duplicate();last_pixel=p;press_pixel=p;press_clock=t;last_sample=t
	last_point=h.world;speed=0.;live_on=true
	_locate(active,h,cast)
	var s:=cells[active];s.goal=1.;s.hold_until=t+.19;s.target_dir=Vector3.ZERO;s.t=t
	s.hand_aim=s.aim;s.hand_normal=s.normal;s.hand_origin=h.world;s.hand_dir=Vector3.ZERO;s.hand_target_dir=Vector3.ZERO
	events.append({"event":"touch","cat":active,"triangle":s.triangle,"piece":s.piece,"world":h.world,"pixel":p,"stage":cast.get_parent().stage})
	return true
func sample_needed(p:Vector2,t:float)->bool:
	return active>=0 and p.distance_to(last_pixel)>=3. and t-last_sample>=.045
func move(p:Vector2,t:float,h:Dictionary,cast:Node3D)->void:
	if active<0:return
	var dt:=maxf(.012,t-last_sample)
	speed=p.distance_to(last_pixel)/dt
	if h.is_empty() or int(h.cat)!=active:
		cells[active].goal=0.;cells[active].target_dir=Vector3.ZERO;live_on=false
		last_pixel=p;last_sample=t
		return
	var a:Dictionary=cast._actors[active]
	var local:Vector3=a.model.global_transform.basis.orthonormalized().inverse()*(Vector3(h.world)-last_point)
	local.y*=.4
	var dir:=local.limit_length(.12)/.12
	var s:=cells[active]
	var former_hand:Vector3=s.hand_aim
	_locate(active,h,cast)
	# A returning palm can become the next genuine ray winner. Record
	# that real skin hit, but do not use our own moving paw as its target.
	# Keep the actual physical hand ray on its last real contact plane.
	var n:String=String(h.get("part","")).to_lower()
	if active==2 and ("folded far forepaw" in n or "tucked opposite forearm" in n):
		var camera:Camera3D=cast.get_parent().camera
		var normal:Vector3=(a.model.global_transform.basis*Vector3(s.hand_normal)).normalized()
		var o:=camera.project_ray_origin(p);var d:=camera.project_ray_normal(p)
		var den:=d.dot(normal)
		if absf(den)>.06:
			var q:=normal.dot(Vector3(s.hand_origin)-o)/den
			if q>0.:s.hand_aim=a.model.to_local(o+d*q)
	else:
		s.hand_aim=s.aim;s.hand_normal=s.normal;s.hand_origin=h.world
	s.hand_target_dir=(Vector3(s.hand_aim)-former_hand).limit_length(.12)/.12
	s.goal=1.;s.hold_until=t+.15;s.target_dir=dir;s.t=t
	last_point=h.world;taken=h.duplicate();last_pixel=p;last_sample=t;live_on=true
	events.append({"event":"stroke","cat":active,"piece":s.piece,"triangle":s.triangle,"world":h.world,"pixel":p,"direction":dir})
func release(t:float,cancel:=false)->int:
	var i:=active
	if i>=0:
		var s:=cells[i];s.goal=0.;s.target_dir=Vector3.ZERO;s.hand_target_dir=Vector3.ZERO
		s.hold_until=t if cancel or not live_on else maxf(s.hold_until,t+.09)
		events.append({"event":"cancel" if cancel else "release","cat":i,"live":live_on})
	active=-1;taken={};live_on=false
	return i
func clear(i:int)->void:
	if active==i:active=-1;live_on=false;taken={}
	var s:=cells[i];s.amp=0.;s.goal=0.;s.dir=Vector3.ZERO;s.target_dir=Vector3.ZERO;s.hand_dir=Vector3.ZERO;s.hand_target_dir=Vector3.ZERO;s.hold_until=-100.
func tick(dt:float,t:float,enabled:bool)->void:
	for i in 5:
		var s:=cells[i]
		var target:=float(s.goal) if active==i and live_on else (1. if t<float(s.hold_until) else 0.)
		if not enabled:target=0.
		if active==i and t-s.t>.22:
			s.target_dir=Vector3.ZERO;s.hand_target_dir=Vector3.ZERO
		# Touch pressure settles on a still finger; no continuing waving.
		s.amp=lerpf(float(s.amp),target,1.-exp(-maxf(0.,dt)*(22. if target>float(s.amp) else 8.)))
		s.dir=Vector3(s.dir).lerp(Vector3(s.target_dir) if target>.001 else Vector3.ZERO,1.-exp(-maxf(0.,dt)*15.))
		s.hand_dir=Vector3(s.hand_dir).lerp(Vector3(s.hand_target_dir) if target>.001 else Vector3.ZERO,1.-exp(-maxf(0.,dt)*15.))
		if s.amp<.0005:s.amp=0.
