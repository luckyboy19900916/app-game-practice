extends RefCounted
var bearing:=0.
var pad:=.0
var look_offset:=Vector3.ZERO
# Limit the chase boom in the local frame of each post. Slide parallel
# to the striped canopy when the rider turns out of a bay.
var closest_post:=999.
var tyre_frame:=0.
var post_corrections:=0
func clear_posts(h,eye:Vector3,margin:float,measure:=false)->Vector3:
	for i in h.state.route_ids:
		var node:Node3D=h.depot.houses[i]
		if absf(eye.z-node.position.z)>7.5:continue
		var p:Vector3=node.to_local(eye)
		var fade:=1.-smoothstep(2.35,5.18,absf(p.x))
		fade*=1.-smoothstep(3.28,4.52,p.y)
		if fade<=.0:continue
		var delta:=margin-p.z
		# Smooth entry to the constraint, leaving the unobstructed view alone.
		if delta>-.42:
			var push:=delta if delta>=.42 else (delta+.42)*(delta+.42)/1.68
			p.z+=push*fade
			eye=node.to_global(p)
			if not measure:post_corrections+=1
		if measure and absf(p.x)<=2.22 and p.y<3.2:
			closest_post=minf(closest_post,p.z)
	return eye

# Camera tracks the bicycle, not the road spline. The mailbox shifts the
# composition before a throw, and remains in view during the letter's flight.
func place_camera(h,dt:float,cut:bool):
	var g=h.state
	var cam:Camera3D=h.cam
	var b:Vector3=g.anchor
	var k:=1. if cut else 1.-exp(-11.41*dt)
	if cut:
		bearing=g.yaw
		pad=0.
		look_offset=Vector3.ZERO
	bearing=lerp_angle(bearing,g.yaw,1. if cut else 1.-exp(-dt*(6.2 if g.turning else 8.17)))
	var dir:=Vector3(sin(bearing),0.,-cos(bearing))
	var side:=dir.cross(Vector3.UP)
	var pace:=smoothstep(1.,12.,g.speed)
	var dest:Vector3=g.goal()
	var soon:=1.-smoothstep(3.2,9.2,b.distance_to(dest))
	if g.delivery_t>=.0:soon=1.
	var box_mix:float=soon*(1.-smoothstep(5.,10.,g.speed)) if g.mode==1 and not g.turning else .0
	var signed_box:float=clampf(side.dot(dest-b)*.4,-1.,1.)*box_mix
	pad=lerpf(pad,signed_box,k)
	var eye:=b-dir*(3.96+.64*pace)+Vector3.UP*(1.69+.22*pace)-side*pad*1.41
	var at:=b+dir*(1.59+.53*pace)+Vector3.UP*1.29
	# Keep the local offset across a goal change. A weighted absolute
	# destination would pull the camera toward the next distant post.
	var shift:Vector3=(dest+Vector3.UP*1.06-at).limit_length(4.7)*box_mix*.38
	look_offset=look_offset.lerp(shift,1.-exp(-dt*7.8))
	at+=look_offset
	var fov:=48.6+4.79*pace
	var roll:float=g.roll*.094
	if g.mode==0:
		var t:float=h.clock*.368
		eye=b+side*(2.25+.34*sin(t))-dir*3.37+Vector3.UP*1.36
		at=b+Vector3.UP*.78+dir*.91+side*.638
		fov=46.81
	elif g.mode==2:
		var a:=smoothstep(.0,2.68,g.finish_timer)
		at=b.lerp(dest,.429)+Vector3.UP*.798
		var horizon:=at-dir*4.79+Vector3.UP*1.65
		var overlook:=at+Vector3(-5.52,1.41,2.13 if g.long_trip else -.81)
		eye=horizon.lerp(overlook,a)
		fov=lerpf(54.,48.4,a)
		roll=.0
	elif h.view==1:
		eye=b-dir*2.35+Vector3.UP*1.19+side*.641
		at=b+dir*1.73+Vector3.UP*.95
		fov=61.
	elif h.view==2:
		eye=b-dir*5.11+Vector3.UP*4.71
		at=b+dir*2.84+Vector3.UP*.78
		fov=53.
	elif h.view==3:
		eye=b-dir*.85-side*3.63+Vector3.UP*.94
		at=b+dir*.5+Vector3.UP*.91
		fov=47.
	var cut_to_start:float=0. if g.mode==0 else smoothstep(.0,1.76,g.time)
	if g.mode==1 and cut_to_start<1.:
		eye=(b+side*(2.25+.34*sin(h.clock*.368))-dir*3.37+Vector3.UP*1.36).lerp(eye,cut_to_start)
		at=(b+Vector3.UP*.78+dir*.91+side*.638).lerp(at,cut_to_start)
		fov=lerpf(46.81,fov,cut_to_start)
	if cut:
		closest_post=999.
		post_corrections=0
		tyre_frame=0.
	eye=clear_posts(h,eye,1.61)
	var terrain:=g.road_contact(eye.x,-eye.z) as Vector3
	var clear:=.83
	var dx:float=absf(eye.x-h.path.center_x(-eye.z))-h.path.widening(-eye.z)
	if dx>2.49:clear=lerpf(.83,2.29,smoothstep(2.49,3.68,dx))
	eye.y=maxf(eye.y,terrain.y+clear)
	cam.position=clear_posts(h,cam.position.lerp(eye,k),1.18,true)
	var floor_p:Vector3=g.road_contact(cam.position.x,-cam.position.z)
	cam.position.y=maxf(cam.position.y,floor_p.y+.67)
	# When a canopy shortens the boom, preserve wheel clearance in frame.
	# Pitch derives from the projected contact patches, independently of yaw.
	var chase:bool=g.mode==1 and h.view==0
	if chase:
		var plane:Vector3=b-cam.position
		plane.y=0.
		var tight:=1.-smoothstep(2.15,3.69,plane.length())
		at=at.lerp(b+Vector3.UP*.78,tight*.84)
		fov+=9.*tight
	cam.fov=lerpf(cam.fov,fov,k)
	if chase:
		var heading:Vector3=at-cam.position
		heading.y=0.
		var span:=heading.length()
		heading=heading.normalized()
		var down:=atan2(cam.position.y-at.y,span)
		var need:=down-.12
		for sign27 in [-1.,1.]:
			var wheel:Vector3=b+g.forward()*.46*sign27-cam.position
			need=maxf(need,atan2(-wheel.y+.048,maxf(.05,wheel.dot(heading)))-deg_to_rad(cam.fov)*.348)
		var inc:=need-down
		if inc>-.042:
			var rise:=inc if inc>=.042 else (inc+.042)*(inc+.042)/.168
			at.y=cam.position.y-tan(minf(1.12,down+rise))*span
	cam.look_at(at)
	cam.rotate_object_local(Vector3.BACK,roll)
	if chase and h.mail_test and DisplayServer.get_name()!="headless":
		for sign27 in [-1.,1.]:
			var spot:Vector3=b+g.forward()*.46*sign27
			tyre_frame=maxf(tyre_frame,cam.unproject_position(spot).y/h.get_viewport().get_visible_rect().size.y)
	h.place.reflect()
	h.min_clear=minf(h.min_clear,cam.position.y-floor_p.y)
