extends RefCounted
var heading:=.0
var line:=.0
var warmth:=.0
var anticipation:=.0
var floor_m:=1000.
var air_peak_y:=.0
var low_wheel:=.0
var pan_velocity:=.0
var max_slew:=.0
var last:=Vector3.ZERO
var ready:=false
var view_index:=-1
var sway:=.0
var arch:=.0
var fade:=1.
var old_eye:=Vector3.ZERO
var old_center:=Vector3.ZERO
var old_lens:=.0
var follow_eye:=Vector3.ZERO
var follow_center:=Vector3.ZERO
var follow_lens:=.0
func focus(h,dt:float,cut:bool):
	var g=h.state
	var cam:Camera3D=h.cam
	var a:Vector3=g.anchor
	var t:float=h.clock
	var air:bool=g.airborne
	var ride:bool=g.mode==1
	var blend:=1. if cut else 1.-exp(-dt*12.7)
	if cut:
		ready=false
		heading=g.yaw
		sway=.0
		anticipation=.0
		arch=.0
		line=.0
		warmth=.0
		if not ride:
			low_wheel=.0
			max_slew=.0
			floor_m=1000.
		view_index=h.view
		fade=1.
	elif h.view!=view_index:
		old_eye=follow_eye
		old_center=follow_center
		old_lens=follow_lens
		fade=.0
		view_index=h.view
	var st:float=g.s
	var v:=smoothstep(.2,12.,g.speed)
	var u:float=g.arc_time/g.hang if air else .0
	var lift:=smoothstep(.0,.54,u)*(1.-smoothstep(.54,.994,u)) if air else .0
	var layer:float=g.height if air else .0
	var ramp:float=smoothstep(10.,.0,g.ahead30()) if not air and g.next<7 else .0
	var drift:float=clampf(g.lane*.19,-.36,.36)
	var ahead:Vector3=g.road.forward(st+6.21)
	var wish:float=g.yaw
	var lead:=angle_difference(wish,atan2(ahead.x,-ahead.z))
	anticipation=lerpf(anticipation,clampf(lead*.61,-.17,.17),1.-exp(-dt*4.7))
	heading=lerp_angle(heading,wish+anticipation,1.-exp(-dt*7.6))
	var phi:=heading
	var dir:=Vector3(sin(phi),.0,-cos(phi))
	var side:=dir.cross(Vector3.UP)
	var road:float=g.floor30(a.x,st).y
	var path_up:float=(g.road.point(st+4.25,g.lane).y-road)/4.25
	line=lerpf(line,clampf(path_up,-.146,.146),1.-exp(-dt*3.44))
	sway=lerpf(sway,g.lean*(.11 if air else .39),1.-exp(-dt*4.11))
	arch=lerpf(arch,lift,1.-exp(-dt*9.2))
	warmth=lerpf(warmth,g.boost,1.-exp(-dt*8.31))
	# Closely follow displacement while filtering direction and rate of roll.
	var pull:=4.08+v*.44+arch*.628
	var eye:=a-dir*pull+UP30*(1.676+.287*v-.728*line-.3*layer+.19*ramp)-side*(sway+drift+arch*.76)
	var center:=a+dir*(1.472+v*.51)+UP30*(1.105+3.05*line-.255*layer+.139*ramp)+side*.07
	var fov:=49.7+v*3.21+warmth*1.45+arch*2.07
	var bank:=sway*.232
	var start:=1. if ride else .0
	if h.view==1:
		eye=a-dir*3.01+UP30*(1.41-.245*layer)+side*1.215
		center=a+dir*1.13+UP30*(1.027-.187*layer)
		fov=60.4
	elif h.view==2:
		eye=a-dir*5.85+UP30*(4.39-.37*layer)
		center=a+dir*2.42+UP30*(.52-.28*layer)
		fov=55.1
	elif h.view==3:
		eye=a-dir*1.47+UP30*(1.12-.082*layer)-side*2.05
		var axis:float=g.road.center_x(-eye.z)+g.road.offset(-eye.z)
		eye.x=axis+clampf(eye.x-axis,-1.94,1.94)
		center=a+dir*.42+UP30*(.73-.085*layer)
		fov=clampf(rad_to_deg(2.*atan2(1.41,maxf(.7,a.distance_to(eye)))),48.,79.)
	if g.mode==0 or (ride and g.time<1.783):
		start=.0 if g.mode==0 else smoothstep(.0,1.783,g.time)
		var soft:=.223*sin(.36*t)
		var opening:=a+side*(2.502+soft)-dir*(3.157-soft*.768)+UP30*1.107
		var place:=a+UP30*.573+dir*.861+side*.54
		eye=opening.lerp(eye,start)
		center=place.lerp(center,start)
		fov=lerpf(48.65,fov,start)
	elif g.mode==2:
		var ease:=smoothstep(.15,3.8,g.finish_timer)
		var radial:Vector3=-dir*cos(ease*2.06)+side*sin(ease*2.06)
		eye=eye.lerp(a+radial*3.99+UP30*1.205,ease)
		center=center.lerp(a+UP30*.42+side*.235,ease)
		fov=lerpf(fov,46.86,ease)
		bank*=1.-ease
	if fade<1.:
		fade=minf(1.,fade+dt/.786)
		var progress:=smoothstep(.0,1.,fade)
		eye=a+old_eye.slerp(eye-a,progress)
		center=a+old_center.lerp(center-a,progress)
		fov=lerpf(old_lens,fov,progress)
	follow_eye=eye-a
	follow_center=center-a
	follow_lens=fov
	var floor_eye:float=g.floor30(eye.x,-eye.z).y
	var earth:float=g.road_contact(eye.x,-eye.z).y
	eye.y=maxf(eye.y,maxf(earth+.634,floor_eye+.705))
	cam.position=cam.position.lerp(eye,blend)
	if h.view==3 and ride and start>=.99 and fade>=.99:
		var bank_axis:float=g.road.center_x(-cam.position.z)+g.road.offset(-cam.position.z)
		cam.position.x=bank_axis+clampf(cam.position.x-bank_axis,-2.02,2.02)
	var min_clear:float=g.road_contact(cam.position.x,-cam.position.z).y
	cam.position.y=maxf(cam.position.y,min_clear+.55)
	floor_m=minf(floor_m,cam.position.y-min_clear)
	cam.fov=lerpf(cam.fov,fov,blend)
	# Constrain the projected line from the camera to each tyre, not a fixed pitch.
	var forward:=center-cam.position
	forward.y=0.
	var span:=forward.length()
	forward=forward.normalized()
	var down:=atan2(cam.position.y-center.y,span)
	var aim:=down-.12
	for sign30 in [-1.,1.]:
		var p:Vector3=a+g.axle_dir*(sign30*.46)-cam.position
		aim=maxf(aim,atan2(-p.y+.048,maxf(.05,p.dot(forward)))-deg_to_rad(cam.fov)*.352)
	var inc:=aim-down
	if inc>-.04:down+=inc if inc>.04 else (inc+.04)*(inc+.04)/.16
	center.y=cam.position.y-tan(minf(1.18,down))*span
	cam.look_at(center)
	cam.rotate_object_local(Vector3.BACK,bank)
	if h.test30 and ride and DisplayServer.get_name()!="headless":
		for pos in [g.front,g.back]:
			var uv:Vector2=cam.unproject_position(pos)/h.get_viewport().get_visible_rect().size
			low_wheel=maxf(low_wheel,uv.y)
		if dt>.0 and ready and h.view==view_index:max_slew=maxf(max_slew,rad_to_deg((-cam.global_basis.z).angle_to(last))/dt)
		ready=true
		last=-cam.global_basis.z
		view_index=h.view
	h.place.reflect()
const UP30=Vector3.UP
