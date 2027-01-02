extends "res://race.gd"
# The tow starts over five separate patches of warm air. Rubber tyres,
# road tangent, drag, two real forks and steering are shared with the old lap.
const RUNS=[45.,151.,279.,433.,560.]
const NAMES=["向日葵田","观星岛","双瀑峡谷","芦苇湖","风车镇"]
const LANES=[-1,1,-1, 1,-1,1, -1,1,1, 1,1,-1, -1,1,-1]
const LEVELS=[1,0,1, 0,1,0, 1,1,0, 0,1,1, 1,0,1]
const LOW=1.63
const HIGH=6.15
const SAFE_X=1.18
const SAFE_Y=1.56
const TOTAL=15
const PERIOD=86.
var marks=[]
var encounters=[]
var schools=0
var index:=0
var zone:=-1
var held_up:=false
var change:=0
var altitude:=0.
var captured:=0
var launches24:=0
var landed:=0
var marks_high:=0
var bad_lane:=0
var bad_height:=0
var was_in:=false
var inside_time:=0.
var max_alt:=0.
var low_time:=0.
var high_time:=0.
var land_timer:=0.
var air_entered:=0.
var soaring:=false
var drop_start:=0.
var dist_air:=0.
var lost:=0
var assembly:=false

func _init(course):
	super(course)
	next=COUNT
	marks.resize(TOTAL)
	marks.fill(0)

func jump()->bool:
	return false

func entry(n:int)->float:
	return RUNS[n/3]+24.+26.*(n%3)

func guide(n:int)->float:
	return 1.30*LANES[n]

func target_y(n:int)->float:
	return HIGH if LEVELS[n] else LOW

func region(where:float)->int:
	for j in RUNS.size():
		if where>=RUNS[j] and where<RUNS[j]+PERIOD:return j
	return -1

func allowed(n:int)->bool:
	return n<TOTAL and absf(lane-guide(n))<=SAFE_X and absf(height-target_y(n))<=SAFE_Y

func meet(i:int):
	var dx=absf(lane-guide(i))
	var dy=absf(height-target_y(i))
	var landed_ok=dx<=SAFE_X and dy<=SAFE_Y
	var bullseye=dx<=.42 and dy<=.65
	var earned=0
	var trio=false
	if landed_ok:
		hit+=1
		combo+=1
		peak=maxi(peak,combo)
		if LEVELS[i]:marks_high+=1
		if bullseye:perfect+=1
		marks[i]=2 if bullseye else 1
		earned=140 if bullseye else 100
		boost=1.20
		if i%3==2 and marks[i-1]>0 and marks[i-2]>0:
			schools+=1
			trio=true
			earned+=90
			wind.power=1.77
			wind.wake=2.01
			speed=minf(21.8,speed+4.07)
	else:
		marks[i]=-1
		combo=0
		lost+=1
		if dx>SAFE_X:bad_lane+=1
		if dy>SAFE_Y:bad_height+=1
	points+=earned
	var ev={"i":i,"kind":marks[i],"lane":lane,"dx":dx,"dy":dy,"s":s,"held":held_up,"height":height,"speed":speed,"time":time,"gain":earned,"chain":combo,"trio":trio,"zone":zone,"total":points}
	encounters.append(ev)
	event=ev
	index+=1

func tick(dt:float,turn:float,push:float,slow:float,lift:bool=false):
	if mode==0:return
	var previous:=s
	var y:=height
	var u:=vy
	var p:=pedal
	# Keep the inherited drivetrain on the road. The air tow has its own
	# vertically damped model, without triggering the gold-ring minigame.
	height=.0
	vy=.0
	super.tick(dt,turn,maxf(.68,push),slow,false)
	height=y
	vy=u
	pedal=lerpf(pedal,p,smoothstep(.16,.85,height)*.96)
	land_timer=maxf(.0,land_timer-dt)
	zone=region(s)
	soaring=zone>=0 and mode==1
	if lift!=held_up:
		held_up=lift
		if soaring:change+=1
	if soaring:
		if not was_in:
			launches24+=1
			air_entered=time
			inside_time=0.
		inside_time+=dt
		if held_up:high_time+=dt
		else:low_time+=dt
		altitude=HIGH if held_up else LOW
		# Smooth step response, 70 cm settling envelope in about 0.85 s.
		var acc=clampf(29.6*(altitude-height)-9.15*vy,-23.7,24.8)
		var vv=clampf(vy+acc*dt,-9.6,10.4)
		height+=dt*(vy+vv)*.5
		vy=vv
		max_alt=maxf(height,max_alt)
		dist_air+=step_m
	elif height>0.:
		if was_in:drop_start=s
		altitude=.0
		var velocity=maxf(-10.65,vy-16.2*dt)
		height+=dt*.5*(velocity+vy)
		vy=velocity
		if height<=.0:
			height=.0
			vy=.0
			landed+=1
			land_timer=.5
			wind.impact=.36
	was_in=soaring
	if index<TOTAL and previous<entry(index) and s>=entry(index):meet(index)
	if mode==2:assembly=true

func final_score()->int:
	return 140*TOTAL+90*RUNS.size()
