extends "res://race.gd"
# A separate unscored bicycle. Leaving a tour never changes the active race.
const SITE=[23.,43.,61.,152.,304.,535.,618.]
const SIGNS=["向日葵田","芦苇浅湾","白帆磨坊","悬空天文台","双瀑峡谷","湖心长桥","风车镇"]
var stop:=0
var show:=false
var turntable:=0.
var delta_phi:=0.
var delta_y:=0.
var zoom:=1.

func choose(id:int):
	stop=posmod(id,SITE.size())
	s=SITE[stop]
	mode=1
	next=COUNT
	time=12.
	speed=8.34
	arm=1 if s>=road.SPLIT else 0
	road.branch=arm
	lane=0.
	vx=0.
	roll=0.
	lean=0.
	steer=0.
	vy=0.
	height=0.
	distance=0.
	brake=0.
	effort=.47
	yaw=atan2(road.forward(s).x,-road.forward(s).z)
	trace.clear()
	event={}
	wind=preload("res://updraft.gd").new()
	reset_angle()

func reset_angle():
	delta_phi=0.
	delta_y=0.
	zoom=1.
	turntable=0.

func coast(dt:float,turn:float,push:float,slow:float):
	var threshold=clampf(1.38*(8.34-speed)+9.81*road.forward(s).y+.189+.0176*speed*speed,.47,3.28)/3.28
	var work=maxf(threshold,push)
	if slow>0.:work=0.
	tick(dt,turn,work,slow)
	if s>676.9:
		s=0.
		arm=0
		road.branch=0
		trace.clear()
		stop=0
	if stop<SITE.size()-1 and s>(SITE[stop+1]+SITE[stop])*.5:stop+=1

func angle(e):
	if e is InputEventMouseMotion and e.button_mask:
		delta_phi-=e.relative.x*.0057
		delta_y=clampf(delta_y+e.relative.y*.0045,-.22,1.03)
	if e is InputEventMouseButton and e.pressed:
		if e.button_index==MOUSE_BUTTON_WHEEL_UP:zoom=maxf(.64,zoom*.89)
		if e.button_index==MOUSE_BUTTON_WHEEL_DOWN:zoom=minf(1.72,zoom*1.12)

func look(dt:float,host):
	turntable+=dt
	var eye=host.cam
	var at=Vector3.ZERO
	var origin=Vector3.ZERO
	var fov=48.
	var blur=false
	var y_min=.91
	match stop:
		0:
			at=Vector3(road.center_x(27.04243)+3.147,5.94722,-27.04243)
			origin=at+Vector3(-.66,.06,1.24)
			fov=36.
			blur=true
			y_min=4.77
		1:
			at=Vector3(road.center_x(48.)-15.6,.982,-48.)
			origin=at+Vector3(3.45,1.06,4.41)
			fov=42.
		2:
			at=road.bank(78.,12.)+Vector3.UP*7.5
			origin=road.point(59.,-1.53)+Vector3.UP*2.82
		3:
			at=Vector3(-8.,55.,-278.)
			origin=at+Vector3(-40.,-3.,123.)
			fov=36.
		4:
			at=Vector3(road.center_x(329.)-7.,5.22,-329.)
			origin=Vector3(road.center_x(311.)+6.7,4.4,-311.)
			fov=41.
		5:
			at=Vector3(road.center_x(620.)-5.,15.,-673.)
			origin=road.point(520.,.0)+Vector3.UP*22.
			fov=36.
		6:
			at=road.point(663.)+Vector3.UP*5.
			origin=road.point(618.,9.)+Vector3.UP*18.41
			fov=46.
	var v=origin-at
	var yaw0=atan2(v.x,v.z)+delta_phi+.109*sin(turntable*.348)
	var pitch0=clampf(asin(v.normalized().y)+delta_y+.027*sin(turntable*.471),-.51,1.32)
	var ray=Vector3(sin(yaw0)*cos(pitch0),sin(pitch0),cos(yaw0)*cos(pitch0))
	eye.position=at+ray*v.length()*zoom
	eye.position.y=maxf(y_min,eye.position.y)
	eye.look_at(at)
	eye.fov=fov
	var lens=host.place.lens
	lens.dof_blur_far_enabled=blur
	lens.dof_blur_near_enabled=blur
	if blur:
		var focus=at.distance_to(eye.position)
		lens.dof_blur_far_distance=focus+.29
		lens.dof_blur_far_transition=2.63
		lens.dof_blur_near_distance=maxf(.15,focus-.27)
		lens.dof_blur_near_transition=.43
		lens.dof_blur_amount=.127
	host.place.reflect()
