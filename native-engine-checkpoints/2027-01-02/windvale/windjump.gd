extends "res://postal_ride.gd"
# The survey coordinate is -Z. Ramps are modelled in the same coordinates
# as the timber deck, with a short extension for the front wheel at takeoff.
const LIPS=[48.,124.,198.,327.,409.,535.,624.]
const LABELS=["风车湾","白桦弯","蓝湖岸","双瀑峡","松林口","镜水坡","钟楼镇"]
const RUN=7.6
const HILL=1.12
const END=665.
const PULL=9.81
const GOLD=2.55
const WINDOW=4.1
var airborne:=false
var loading:=.0
var released:=-1.
var release_power:=.0
var release_mark:=0.
var held_key:=false
var stand_by:=false
var arc_time:=.0
var hang:=.0
var peak_alt:=.0
var kick:=.0
var rebound:=.0
var flourish:=.0
var best_roll:=.0
var twist:=.0
var streak:=0
var clean:=false
var stars30:=[]
var passes30:=[]
var bank30:=0
var foil30:=.0
var launch_point:=Vector3.ZERO
var badge:=0
var show_for:=.0
var last_score:=0
var best_height:=.0
var best_length:=.0
var last_length:=.0
var effort30:=.0
var corner_side:=0
var art30:=0
var bonus_sec:=.0
var flight_rate:=.0
var arm30:=-1
var contacts30:=0
var impact30:=.0
var bearing30:=.0
var release_kind:=0
var early:=false
var done_clock:=.0
func begin30(side30:int):
	arm30=side30
	route_ids.clear()
	next=0
	s=1.75
	world_x=road.center_x(s)
	var d:Vector3=road.forward(s)
	yaw=atan2(d.x,-d.z)
	refresh()
func start():
	if mode==0:
		mode=1
		speed=2.1
func ahead30()->float:
	return (LIPS[next] if next<LIPS.size() else END)-s
static func profile(v:float)->float:
	var t:=maxf(.0,1.+v/RUN)
	return t*t*HILL
func road_contact(x:float,st:float)->Vector3:
	var p:=super.road_contact(x,st)
	for lip in LIPS:
		if st>=lip-RUN and (st<=lip or (s<=lip+.24 and st<=lip+.72 and not airborne)):
			p.y+=profile(st-lip)+.027
			break
	return p
func floor30(x:float,st:float)->Vector3:
	return super.road_contact(x,st)
func move30(dt:float,target:Vector2):
	# The tangent of the two roads is sampled at the current station. At
	# the split only the initial side matters. Riding against a soft verge
	# costs speed and turns the front wheel back onto the gravel.
	var pos_s:=target.y
	var w:float=road.widening(pos_s)
	var delta_x:float=target.x-road.center_x(pos_s)
	if w<.001:road.branch=0
	elif road.branch==0 or w<2.35:
		road.branch=1 if delta_x>.0 else -1
	if w>3.:corner_side=road.branch
	var lim:=2.375
	var off:float=road.offset(pos_s)
	var x:=clampf(delta_x,off-lim,off+lim)
	if w>0. and w<lim:x=clampf(delta_x,-w-lim,w+lim)
	var touched:=absf(delta_x-x)>.00001
	if touched:
		if not just_slid and edge_cooldown<.0001:
			impacts+=1
			edge_cooldown=1.21
		var side:=signf(delta_x-x)
		var f:Vector3=road.forward(pos_s)
		yaw=lerp_angle(yaw,atan2(f.x,-f.z)-side*.128,1.-exp(-dt*15.))
		speed*=exp(-dt*2.12)
	just_slid=touched
	s=pos_s
	world_x=road.center_x(pos_s)+x
func advance_border(delta:float,proposal:Vector2):
	move30(delta,proposal)
func pilot30()->Vector3:
	var lead:=2.02+speed*.304
	var look:=s+lead
	var side:int=road.branch if road.widening(s)>2.34 else arm30
	var target:float=road.center_x(look)+side*road.widening(look)
	var diff:=angle_difference(yaw,atan2(target-world_x,lead))
	var limit:=minf(.63,atan(BASE*BITE/maxf(2.,speed*speed)))
	var steering:=clampf(atan(2.*BASE*sin(diff)/lead)/limit,-1.,1.)
	var cruise:=10.77
	if s<25.:cruise=8.4
	if (s>240. and s<288.) or (s>341. and s<401.):cruise=9.5
	var pace:=clampf((cruise-speed)*.62+.38+.17*inclination,.0,1.)
	var slow:=clampf((speed-cruise-.12)*.43,.0,.8)
	return Vector3(steering,pace,slow)
func launch30():
	var before:=speed
	var grade:=0
	if released>=.0 and released<=WINDOW and release_power>=.52 and before>=4.3:
		grade=2 if released<=GOLD and release_power>=.88 else 1
	release_kind=grade
	launch_point=anchor
	airborne=true
	arc_time=.0
	twist=.0
	best_roll=.0
	peak_alt=.0
	flight_rate=inclination
	var pop:=.646 if grade==0 else (1.47 if grade==1 else 2.56)
	vy=before*sin(inclination)+pop
	speed=before*cos(inclination)
	bearing30=yaw
	hang=(vy+sqrt(vy*vy+2.*PULL*HILL))/PULL
	hang=maxf(.42,hang)
	# Split the approach into a physical takeoff and a free ballistic arc.
	# The outer rails exclude a launch into the gorge. A centred rider's
	# existing line passes through this angular interval unchanged.
	var arc_distance:=maxf(speed*hang,.01)
	for refinement in 4:
		var along:=maxf(.01,cos(bearing30)*arc_distance)
		var advance:float=road.center_x(s+along)+road.offset(s+along)-world_x
		bearing30=clampf(bearing30,atan2(advance-2.062,along),atan2(advance+2.062,along))
	yaw=bearing30
	launches+=1
	clean=false
	passes30.append({"n":next,"at":time,"station":s,"p":[anchor.x,anchor.y,anchor.z],"v":speed,"vy":vy,"yaw":bearing30,"charge":release_power,"left":released,"kind":grade,"speed":before,"side":road.branch})
	event={"kind":4,"good":grade}
	loading=.0
func settle30():
	airborne=false
	height=0.
	flourish=.0
	rebound=.43
	impact30=absf(vy)
	last_length=Vector2(anchor.x-launch_point.x,anchor.z-launch_point.z).length()
	best_length=maxf(last_length,best_length)
	best_height=maxf(best_height,peak_alt)
	var value:=release_kind
	clean=absf(twist)<.182
	var styled:=value>0 and clean and best_roll>=.482
	if value>0:
		hit+=1
		combo+=1
		if value==2:perfect+=1
		if styled:art30+=1
		peak=maxi(peak,combo)
	else:
		combo=0
		missed+=1
	last_score=(150 if value==2 else (100 if value==1 else 0))+(50 if styled else 0)
	badge=3 if styled else value
	points+=last_score
	stars30.append([value,int(styled),last_score])
	show_for=1.73
	var p:Dictionary=passes30.back()
	p.final=[anchor.x,anchor.y,anchor.z]
	p.elapsed=arc_time
	p.top=peak_alt
	p.length=last_length
	p.spin=best_roll
	p.level=absf(twist)
	p.landed=time
	p.points=last_score
	p.total=points
	event={"kind":5,"good":badge}
	lean=twist*.51
	roll=lean
	twist=.0
	kick=.0
	vy=.0
	loading=.0
	released=-1.
	release_power=.0
	early=false
	if value>0:
		boost=1.43
		bonus_sec=.58 if styled else .31
	if not clean:speed*=.83
	next+=1
	refresh()
func fly30(dt:float,turn:float):
	time+=dt
	arc_time+=dt
	var old:=anchor
	# x,z are free flight. Steering is expressed as a tabletop in mid-air;
	# gravity is in world coordinates. Only the real wheel contacts end it.
	var horizontal:=Vector3(sin(bearing30),.0,-cos(bearing30))
	anchor+=horizontal*speed*dt+Vector3.UP*(vy*dt-.5*PULL*dt*dt)
	s=-anchor.z
	world_x=anchor.x
	lane=world_x-road.center_x(s)-road.offset(s)
	if absf(lane)>2.38:
		var wall:=signf(lane)
		lane=2.365*wall
		world_x=road.center_x(s)+road.offset(s)+lane
		anchor.x=world_x
		var tangent30:Vector3=road.forward(s)
		bearing30=atan2(tangent30.x,-tangent30.z)-wall*.12
		yaw=bearing30
		speed*=.93
		if edge_cooldown<=.0:
			impacts+=1
			contacts30+=1
			edge_cooldown=1.
	vy-=PULL*dt
	distance+=anchor.distance_to(old)
	tire+=speed*dt
	var progress:=clampf(arc_time/hang,0.,1.)
	flourish=sin(progress*PI)
	twist=lerpf(twist,turn*.89,1.-exp(-dt*(7.4 if turn else 9.81)))
	best_roll=maxf(best_roll,absf(twist))
	lean=twist
	roll=lerpf(roll,twist,1.-exp(-dt*6.))
	steer=lerpf(steer,turn*.41,1.-exp(-dt*6.))
	fork_angle=-.34*twist
	effort=lerpf(effort,.0,1.-exp(-dt*10.))
	var fl:=floor30(world_x+horizontal.x*AXLE,s-horizontal.z*AXLE)
	var bk:=floor30(world_x-horizontal.x*AXLE,s+horizontal.z*AXLE)
	var tangent:float=asin((fl-bk).normalized().y)
	inclination=lerpf(flight_rate+.208*smoothstep(.46,1.83,s-float(LIPS[next]))*sin(PI*minf(progress*1.63,1.)),tangent-.135*flourish,smoothstep(.18,.87,progress))
	axle_dir=horizontal*cos(inclination)+Vector3.UP*sin(inclination)
	front=anchor+axle_dir*AXLE
	back=anchor-axle_dir*AXLE
	height=maxf(.0,anchor.y-(fl.y+bk.y)*.5)
	peak_alt=maxf(peak_alt,height)
	if vy<0. and (minf(front.y-fl.y,back.y-bk.y)<=.014 or arc_time>2.1):
		settle30()
func tick(dt:float,turn:float,push:float,slow:float,hold:=false):
	if mode==2:
		finish_timer+=dt
		if speed>0.:
			speed=maxf(.0,speed-8.72*dt)
			var step:=speed*dt
			var node30:Vector3=road.forward(s)
			s+=-node30.z*step
			world_x+=node30.x*step
			distance+=step
			pedal+=.71*step
			yaw=lerp_angle(yaw,atan2(node30.x,-node30.z),1.-exp(-dt*4.))
			lean=lerpf(lean,.0,1.-exp(-dt*7.))
			fork_angle*=exp(-dt*9.)
			effort*=exp(-dt*6.)
			refresh()
		return
	if mode!=1:return
	show_for=maxf(.0,show_for-dt)
	rebound=maxf(.0,rebound-dt)
	boost=maxf(.0,boost-dt)
	if airborne:
		held_key=hold
		fly30(dt,turn)
		return
	var left:=ahead30()
	if next<LIPS.size():
		if hold and left<21.5:
			loading=clampf(loading+dt*1.83,.0,1.)
			if loading>.16:
				released=-1.
				early=false
		if held_key and not hold and loading>0.:
			released=left
			release_power=loading
			loading=.0
			early=left>WINDOW
	held_key=hold
	var fwd:Vector3=road.forward(s)
	if next<LIPS.size() and left<6.9:
		var guide:float=road.center_x(s+8.)+road.offset(s+8.)-world_x
		var middle:=atan2(guide,8.)
		var cone:=lerpf(.096,.75,smoothstep(.0,6.9,left))
		var limit:=middle+clampf(angle_difference(middle,yaw),-cone,cone)
		yaw=lerp_angle(yaw,limit,1.-exp(-dt*15.))
	var bearing:=atan2(fwd.x,-fwd.z)
	var away:=angle_difference(bearing,yaw)
	# Restrict extreme steering without moving a neutral rider to the centre.
	if absf(away)>.68 and turn*away>0.:turn=0.
	yaw=wrapf(bearing+clampf(away,-.79,.79),-PI,PI)
	if bonus_sec>0.:
		speed=minf(15.8,speed+dt*2.94)
		bonus_sec=maxf(.0,bonus_sec-dt)
	super.tick(dt,turn,push,slow,false)
	if next<LIPS.size() and s>=LIPS[next]:
		launch30()
	elif s>=END and next==LIPS.size():
		mode=2
		journey_end=time
		done_clock=time
		event={"kind":6}
func weight30()->float:
	var squash:=maxf(.0,sin((1.-rebound/.43)*PI))*smoothstep(1.,6.,impact30)
	return maxf(squash,loading)
