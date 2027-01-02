extends RefCounted
# S is the road parameter. Velocity follows the true tangent in metres per second.
const STOPS = [27.,61.,95.,128.,159.,193.,226.,254.,285.]
const SIDE = [1.,-1.,-1.,1.,-1.,1.,-1.,1.,-1.]
const COUNT = 9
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

func close_enough()->bool:
	return lane*side()>=.5 and eta()<=10. and eta()>=-.4

func send()->int:
	if mode!=1 or next>=COUNT or eta()>10. or eta()<-.4:return 0
	if lane*side()<.5:
		event={"kind":-2,"i":next}
		return -2
	var precise:=absf(eta()-4.1)<=1.95 and lane*side()>1.06
	var k:=2 if precise else 1
	combo+=1
	peak=maxi(peak,combo)
	if precise:perfect+=1
	var bonus:=(180 if precise else 100)+mini(combo-1,5)*15
	boost=1.66 if precise else .88
	points+=bonus
	hit+=1
	stamps[next]=k
	event={"kind":k,"i":next,"amount":bonus,"gap":eta(),"side":lane}
	next+=1
	return k

func tick(dt:float,turn:float,push:float,slow:float):
	if mode==0:return
	if mode==2:
		finish_timer+=dt
		turn=0.
		slow=1.
		push=0.
	else:
		time+=dt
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
	var accel:float=2.68*effort+1.46*assist-9.81*uphill-.189-.0176*speed*speed-8.9*brake-grip*.72-outside*1.71
	if mode==2:accel=-maxf(6.,speed*speed/maxf(1.,2.*(306.-s)))
	speed=clampf(speed+dt*accel,0. if mode==2 or brake>.16 else 2.15,14.6)
	max_speed=maxf(max_speed,speed)
	var swing:=maxf(.1,speed/9.)
	var drift:float=clampf(-bend*speed*speed*.108,-1.15,1.15)
	var desire:=turn*minf(4.1,2.0+speed*.20)+drift-.11*lane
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
	pedal+=step_m*(1.37+.43*push)*effort*.53
	tire+=step_m*(.33+grip)
	s=minf(306.,s-step_m*dir.z)
	if mode==1 and next<COUNT and eta()<-.4:
		stamps[next]=-1
		combo=0
		event={"kind":-1,"i":next}
		next+=1
	if mode==1 and s>=300.:
		mode=2
		event={"kind":3,"i":next}

func forward()->Vector3:
	var tangent:Vector3=road.forward(s,lane)
	var y:=tangent.y
	var flat:=Vector3(sin(yaw),0,-cos(yaw))
	return (flat*sqrt(1.-y*y)+Vector3.UP*y).normalized() if mode==1 else tangent
