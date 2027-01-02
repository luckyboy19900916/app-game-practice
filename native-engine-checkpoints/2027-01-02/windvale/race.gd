extends RefCounted
# S is the road parameter. Velocity follows the true tangent in metres per second.
const STOPS=preload("res://sunlane.gd").GATES
const SIDE=preload("res://sunlane.gd").HAND
const COUNT=13
const FLIERS=[2,6,9,11]
const LIFT=5.86
const G=10.73
var wind=preload("res://updraft.gd").new()
var height:=0.
var vy:=0.
var launches:=0
var air_hit:=0
var arm:=0
var trace:=[]
var road
var mode := 0
var s := 0.0
var speed := 0.0
var lane := 0.0
var vx := 0.0
var lean := 0.0
var distance := 0.0
var pedal := 0.0
var effort := 0.0
var boost := 0.0
var combo := 0
var peak := 0
var points := 0
var hit := 0
var perfect := 0
var next := 0
var time := 0.0
var brake := 0.
var steer := 0.
var yaw := 0.
var roll := 0.
var step_m := 0.
var last_meter := 0.
var max_speed := 0.
var finish_timer := 0.
var event:Dictionary={}
var stamps=[]
var tire := 0.

func _init(course):
	road=course
	road.branch=0
	stamps.resize(COUNT)
	stamps.fill(0)

func start():
	if mode==0:
		mode=1
		speed=2.8

func eta()->float:
	return STOPS[next]-s if next<COUNT else 999.

func side()->float:
	return SIDE[next] if next<COUNT else 0.

func sky()->bool:
	return next in FLIERS

func gap()->float:
	return eta()/maxf(.08,-road.forward(s).z*speed)

func ready_for_lift()->bool:
	return mode==1 and speed>2.3 and height<=.002 and vy<=0.

func jump()->bool:
	if not ready_for_lift():return false
	launches+=1
	vy=LIFT
	return true

func collect(held:bool):
	var dx:=absf(lane-side()*1.29)
	var centered:=dx<=.42
	var altitude:=height>=.86 if sky() else height<.83
	var valid:=dx<.94 and altitude
	if valid:
		combo+=1
		peak=maxi(peak,combo)
		if sky():air_hit+=1
		if centered:perfect+=1
		hit+=1
		points+=(185 if centered else 120)+(90 if sky() else 0)+mini(combo-1,5)*20
		stamps[next]=2 if centered else 1
		boost=2.12 if centered else 1.28
		speed=minf(maxf(17.5,speed),speed+(.86 if centered else .44))
		if sky() and held:wind.launch(self,next)
	else:
		stamps[next]=-1
		combo=0
	event={"kind":stamps[next],"i":next,"lane":lane,"height":height,"air":sky(),"side":dx<.94,"time":time}
	next+=1

func tick(dt:float,turn:float,push:float,slow:float,hold_wings:bool=false):
	if mode==0:return
	if mode==2:
		finish_timer+=dt
		turn=0.
		slow=1.
		push=0.
	else:
		time+=dt
	wind.control(self,hold_wings)
	var gravity:float=wind.gravity(self,dt)
	var dir:Vector3=road.forward(s)
	var uphill:float=dir.y
	var bend:float=road.curvature(s)
	var grip:=smoothstep(1.68,2.13,absf(lane))
	var outside:=smoothstep(2.01,2.14,absf(lane))
	var coasting:=1.-push
	var work:=maxf(push,.14*coasting)*(1.-slow)
	effort=lerpf(effort,work,1.-exp(-dt*5.6))
	brake=lerpf(brake,slow,1.-exp(-dt*12.))
	boost=maxf(0.,boost-dt)
	var assist:=smoothstep(0.,.37,boost)
	var accel:float=3.28*effort+2.41*assist-9.81*uphill-.189-.0176*speed*speed-8.9*brake-grip*.72-outside*1.71
	if wind.power>0.:accel+=(5.34+1.5*push)*smoothstep(.0,.23,wind.power)*(1.-brake)
	if mode==2:accel=-maxf(6.,speed*speed/maxf(1.,2.*(691.-s)))
	speed=clampf(speed+dt*accel,0. if mode==2 or brake>.16 else 2.15,maxf(speed,17.5+4.3*smoothstep(.0,.56,wind.power)))
	max_speed=maxf(max_speed,speed)
	var swing:=maxf(.1,speed/9.)
	var drift:float=clampf(-bend*speed*speed*.108,-1.15,1.15)
	var desire:=turn*minf(4.1,2.27+speed*.19)+drift-.11*lane
	if mode==2:desire=-2.6*lane
	vx=lerpf(vx,desire*minf(1.,speed*.36),1.-exp(-dt*7.85))
	if absf(lane)>2.02 and vx*lane>0.:vx*=exp(-22.*dt)
	lane=clampf(lane+vx*dt,-2.09,2.09)
	var x_delta:float=dir.x*speed+vx
	var target:=atan2(x_delta,maxf(.65,-dir.z*speed))
	var edge:=clampf((target-yaw)*1.1,-.5,.5)
	steer=lerpf(steer,clampf(.43*turn+bend*5.2+edge,-1.,1.),1.-exp(-dt*6.5))
	yaw=lerp_angle(yaw,target,1.-exp(-dt*9.))
	var tilt:=clampf(atan((bend*speed*speed+turn*1.47*swing)/9.81),-.52,.52)
	lean=lerpf(lean,tilt,1.-exp(-dt*7.0))
	roll=lerpf(roll,lean,1.-exp(-dt*8.))
	step_m=speed*dt
	distance+=step_m
	pedal+=step_m*(1.37+.43*push)*effort*.53*(1.-smoothstep(.33,1.45,height)*.97)
	tire+=step_m*(.33+grip)
	if vy!=0. or height>0.:
		height+=vy*dt-.5*gravity*dt*dt
		vy-=gravity*dt
		if height<=0.:
			height=0.
			vy=0.
			wind.touchdown(self)
	var was:=s
	s=minf(691.,s-step_m*dir.z)
	if mode!=1:return
	if was<road.SPLIT and s>=road.SPLIT:
		arm=1 if lane>0. else -1
		road.branch=arm
	if s>=trace.size() and trace.size()<=680:
		trace.append([time,lane,height,yaw,lean])
	if next<COUNT and eta()<=0.:collect(hold_wings)
	if s>=680.:
		mode=2
		event={"kind":3,"i":next}

func forward()->Vector3:
	var tangent:Vector3=road.forward(s,lane)
	var y:=clampf(tangent.y+vy*.028*smoothstep(.0,.29,height),-.49,.49)
	var flat:=Vector3(sin(yaw),0,-cos(yaw))
	return (flat*sqrt(1.-y*y)+Vector3.UP*y).normalized() if mode==1 else tangent
