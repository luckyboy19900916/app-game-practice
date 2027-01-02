extends "res://race.gd"
# A ground bicycle. Integrate yaw and XY from the fork angle, sampling the baked
# road under both axles. No road-following term is used away from boundaries.
const Survey=preload("res://postal_survey.gd")
const AXLE=.46
const BASE=.92
const LIMIT=20./3.6
const REACH=3.42
const BITE=7.65
const TURN_TIME=1.48
const TEXTS=["投递成功","精准投递","离信箱再近些","刹车到 20 km/h 以内","等信件落下","慢行掉头","请先停稳","已到路端，按 X 掉头","前方是草坡，转动车把"]
var route_ids:=Survey.LOCAL.duplicate()
var long_trip:=false
var world_x:=0.
var fork_angle:=0.
var bend_rate:=0.
var inclination:=0.
var front:=Vector3.ZERO
var back:=Vector3.ZERO
var anchor:=Vector3.ZERO
var axle_dir:=Vector3.FORWARD
var toe:=0.
var missed:=0
var impacts:=0
var landing:=0.
var message:=-1
var message_t:=0.
var launch_at:=Vector3.ZERO
var target_box:=-1
var delivery_t:=-1.
var u_t:=-1.
var heading_0:=0.
var turn_dir:=1.
var turning:=false
var turn_total:=0
var traveled:=0.
var loam:=0.
var encounter:=[]
var peak_bank:=0.
var peak_steer:=0.
var edge_cooldown:=0.
var speed_intent:=0.
var just_slid:=false
var brake_auto:=false
var under:=[]
var journey_end:=.0
var unlocked:=false
var in_motion:=false
var cold_time:=0.
var aborts:=0
func prepare(long_flag:bool):
	long_trip=long_flag
	route_ids=(Survey.VALLEY if long_trip else Survey.LOCAL).duplicate()
	next=0
	s=2.
	world_x=road.center_x(s)
	var fwd:Vector3=road.forward(s)
	yaw=atan2(fwd.x,-fwd.z)
	for i in Survey.BAYS.size():under.append(Survey.box_at(road,i))
	refresh()
func start():
	if mode==0:
		mode=1
		speed=.45
func goal_id()->int:
	return route_ids[mini(next,5)]
func goal()->Vector3:
	return under[goal_id()]
func gap()->float:
	return Vector2(world_x,-s).distance_to(Vector2(goal().x,goal().z))
func name_here()->String:
	return Survey.NAMES[goal_id()]
func road_contact(x:float,st:float)->Vector3:
	# Sampler matches the diagonal and half-metre rows in sunworld.lay.
	var s0:=floorf(st*2.)*.5
	var z:float=(st-s0)*2.
	var l:float=x-lerpf(road.center_x(s0),road.center_x(s0+.5),z)
	var w:=.5 if absf(l)<20. else 1.
	var a:=floorf(l/w)*w
	var u:float=(l-a)/w
	var p:float=road.bank(s0,a).y
	var q:float=road.bank(s0+.5,a+w).y
	var h:=0.
	if z>=u:h=(1.-z)*p+(z-u)*road.bank(s0+.5,a).y+u*q
	else:h=(1.-u)*p+(u-z)*road.bank(s0,a+w).y+z*q
	return Vector3(x,h,-st)
func refresh():
	var along:=Vector2(sin(yaw),cos(yaw))
	front=road_contact(world_x+along.x*AXLE,s+along.y*AXLE)
	back=road_contact(world_x-along.x*AXLE,s-along.y*AXLE)
	var scale_h:=1.
	for j in 3:
		var len_w:=front.distance_to(back)
		if absf(len_w-BASE)<.00009:break
		scale_h*=BASE/maxf(.01,len_w)
		front=road_contact(world_x+along.x*AXLE*scale_h,s+along.y*AXLE*scale_h)
		back=road_contact(world_x-along.x*AXLE*scale_h,s-along.y*AXLE*scale_h)
	anchor=(front+back)*.5
	axle_dir=(front-back).normalized()
	inclination=asin(clampf(axle_dir.y,-1.,1.))
	lane=world_x-road.center_x(s)-road.offset(s)
	arm=road.branch
func forward()->Vector3:
	return axle_dir
func tell(kind:int,duration:float=1.44):
	message=kind
	message_t=duration
func turn_about()->bool:
	if mode!=1 or u_t>=.0 or delivery_t>=.0:return false
	brake_auto=true
	turning=true
	turn_dir=1. if lane*cos(yaw)>.0 else -1.
	tell(5,1.52)
	return true
func send()->bool:
	if mode==0:
		start()
		return false
	if mode!=1 or unlocked or turning:return false
	if delivery_t>=.0:
		tell(4,.48)
		return false
	var length_m:=gap()
	var key:=-1
	if length_m>REACH:key=2
	elif speed>LIMIT+.00001:key=3
	else:key=1 if speed<=14./3.6 and length_m<=2.38 else 0
	var result={"index":next,"time":time,"id":goal_id(),"code":key,"s":s,"x":world_x,"speed":speed,"range":length_m,"destination":[goal().x,-goal().z],"points":points}
	if key>1:
		missed+=1
		combo=0
		event={"kind":-1}
		tell(key)
		encounter.append(result)
		return false
	target_box=goal_id()
	if next==5:brake_auto=true
	launch_at=anchor+Vector3.UP*1.05+axle_dir*.21+axle_dir.cross(Vector3.UP)*.24
	delivery_t=.0
	combo+=1
	hit+=1
	perfect+=int(key==1)
	points+=100+50*int(key==1)
	result.points=points
	encounter.append(result)
	tell(key,1.27)
	event={"kind":1}
	return true
func advance_border(delta:float,proposal:Vector2):
	var st:=clampf(proposal.y,-5.,679.8)
	var limit_end:=absf(st-proposal.y)>.0001
	var expand:float=road.widening(st)
	var local_x:float=proposal.x-road.center_x(st)
	if expand<.02:
		road.branch=0
	elif expand<2.4 or road.branch==0:
		road.branch=1 if local_x>.0 else -1
	var off:float=road.offset(st)
	var left:float=2.57+maxf(.0,Survey.arm(st,-1.)-1.71)
	var right:float=2.57+maxf(.0,Survey.arm(st,1.)-1.71)
	var close:=clampf(local_x-off,-left,right)
	var packed_x:float=close+off
	if expand>0. and expand<2.55:packed_x=clampf(local_x,-expand-left,expand+right)
	var wall:=local_x-packed_x
	var touched:=absf(wall)>.00001
	if touched:
		var tangent:Vector3=road.forward(st,close)
		var span:=Vector2(tangent.x,-tangent.z)
		var dir:=Vector2(sin(yaw),cos(yaw))
		var proj:=dir.dot(span)
		var heading:=atan2(span.x,span.y)
		if proj<0.:heading+=PI
		var damping:=minf(1.,delta*12.)
		yaw=lerp_angle(yaw,heading,damping)
		speed*=exp(-delta*(1.82+6.57*(1.-absf(proj))))
		if not just_slid and edge_cooldown<=0.:
			impacts+=1
			edge_cooldown=1.65
			if message_t<=0.:tell(8,1.)
	if limit_end:
		speed=0.
		tell(7,1.52)
	just_slid=touched or limit_end
	s=st
	world_x=road.center_x(st)+packed_x
func tick(dt:float,turn:float,push:float,slow:float,unused:=false):
	if mode==2:
		finish_timer+=dt
		return
	if mode!=1:return
	time+=dt
	message_t=maxf(.0,message_t-dt)
	edge_cooldown=maxf(.0,edge_cooldown-dt)
	if delivery_t>=.0:
		delivery_t+=dt
		if delivery_t>=.77:
			delivery_t=-1.
			next+=1
			if next>=route_ids.size():
				unlocked=true
				brake_auto=true
				journey_end=time
				event={"kind":2}
	if brake_auto or (delivery_t>=.0 and not long_trip and next==3):
		slow=1.
		push=.0
	if slow>.02:push=.0
	if unlocked and speed<.19:
		speed=0.
		mode=2
		steer=.0
		lean=.0
		fork_angle=.0
		return
	if turning and speed<.18:
		if u_t<.0:
			u_t=.0
			speed=.0
			heading_0=yaw
			turn_total+=1
		u_t=minf(TURN_TIME,u_t+dt)
		var a:=u_t/TURN_TIME
		yaw=heading_0+turn_dir*PI*smoothstep(.0,1.,a)
		steer=turn_dir*sin(PI*a)
		fork_angle=.48*steer
		lean=-.076*steer
		roll=.0
		effort=.0
		refresh()
		if u_t>=TURN_TIME-.000001:
			u_t=-1.
			turning=false
			brake_auto=false
			message_t=.0
		return
	var extra:=Survey.arm(s,lane)
	var margin:=absf(lane)
	loam=smoothstep(1.95,2.62,margin) * (1. if extra<.1 else smoothstep(1.1,1.87,absf(margin-extra)))
	var above:=maxf(.0,speed-11.6)
	var fatigue:=maxf(.04,1.-smoothstep(8.4,14.2,speed))
	var power:=(4.65-.079*speed)*fatigue*push
	var resist:=.178+.0138*speed*speed+loam*(1.68+.32*speed)+above*.32
	var accel:=power-resist-9.81*axle_dir.y-slow*(7.89+speed*.15)
	if speed<.09 and push<.05 and accel<1.:accel=.0
	speed=clampf(speed+dt*accel,.0,16.25)
	if speed<.09 and slow>.0:speed=0.
	max_speed=maxf(speed,max_speed)
	effort=lerpf(effort,push,1.-exp(-dt*8.47))
	brake=lerpf(brake,slow,1.-exp(-dt*12.))
	steer=lerpf(steer,turn,1.-exp(-dt*(11. if turn else 15.8)))
	var max_fork:=minf(.63,atan(BASE*BITE/maxf(2.,speed*speed)))
	fork_angle=max_fork*steer
	var direct:=speed*tan(fork_angle)/BASE
	bend_rate=direct
	var tilt:=atan(direct*speed/9.81)
	lean=lerpf(lean,tilt,1.-exp(-dt*8.58))
	roll=lerpf(roll,lean,1.-exp(-dt*6.8))
	peak_bank=maxf(peak_bank,absf(lean))
	peak_steer=maxf(peak_steer,absf(fork_angle))
	var mid:=yaw+.5*dt*direct
	yaw=wrapf(yaw+dt*direct,-PI,PI)
	var horizontal:=speed*dt*cos(inclination)
	var old_pos:=anchor
	advance_border(dt,Vector2(world_x,s)+Vector2(sin(mid),cos(mid))*horizontal)
	refresh()
	step_m=old_pos.distance_to(anchor)
	distance+=step_m
	pedal+=effort*minf(10.4,.95+.92*speed)*dt*smoothstep(.0,.66,speed)
	tire+=step_m
	traveled+=absf(anchor.z-old_pos.z)
	if speed>1.:in_motion=true
