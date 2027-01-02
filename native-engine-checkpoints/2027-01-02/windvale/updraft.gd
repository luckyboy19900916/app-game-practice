extends RefCounted
# The bicycle rides a thermal behind a blue pinwheel. A feathering stall makes
# an early release reversible only on the next launch. Timing runs on race time.
const IDLE=0
const RISING=1
const THROUGH=2
const DIVING=3
const SETTLE=4
const WINDOW:=.54
const DIST:=18.5
const ALT:=4.40
const AIM={2:1,6:-1,9:1,11:-1}
const REWARD:=200
const PERFECT:=150
var stage:=0
var wheel:=-1
var rings:=0
var dives:=0
var stat:=[0,0,0,0]
var crossed_at:=0.
var opened_at:=0.
var destination:=0.
var aim:=0.
var last_result:=""
var since:=0.
var impact:=0.
var wake:=0.
var power:=0.
var high:=0.
var history:=[]
var marker:=-1

func stamp(g,k:String):
	last_result=k
	since=g.time
	history.append({"index":wheel,"label":k,"s":g.s,"t":g.time,"height":g.height,"lateral":g.lane,"vx":g.vx,"speed":g.speed,"target":aim,"points":g.points})

func launch(g,index:int):
	stage=RISING
	opened_at=g.time
	wheel=index
	marker=g.FLIERS.find(wheel)
	destination=g.STOPS[index]+DIST
	aim=1.16*AIM[index]
	g.vy=maxf(5.74,g.vy*.62+4.2)
	stamp(g,"lift")

func miss(g,reason:String):
	stage=SETTLE
	stat[marker]=-1
	g.vy=minf(-.68,g.vy*.43)
	stamp(g,reason)

func control(g,held:bool):
	if stage==RISING:
		if not held:
			miss(g,"short")
		elif g.time-opened_at>2.67:
			miss(g,"slow")
		elif g.s>=destination:
			var error=Vector2(g.lane-aim,g.height-ALT)
			if error.length_squared()>1.25*1.25:
				miss(g,"wide")
			else:
				stage=THROUGH
				crossed_at=g.time
				rings+=1
				stat[marker]=1
				g.points+=REWARD
				stamp(g,"ring")
	elif stage==THROUGH:
		if g.time-crossed_at>WINDOW:
			stage=SETTLE
			g.vy=-1.85
			stamp(g,"late")
		elif not held:
			stage=DIVING
			g.vy=-4.7
			stamp(g,"dive")

func gravity(g,dt:float)->float:
	wake=maxf(0.,wake-dt)
	power=maxf(0.,power-dt)
	impact=maxf(0.,impact-dt)
	high=maxf(high,g.height)
	if stage==RISING or stage==THROUGH:
		# Damped vertical lift, bounded even at very low frame rates.
		return clampf(8.15*g.vy+19.2*(g.height-ALT),-12.,15.)
	if stage==DIVING:return 12.9
	return g.G

func touchdown(g):
	impact=.36
	if stage==DIVING:
		power=1.93
		wake=2.39
		dives+=1
		stat[marker]=2
		g.points+=PERFECT
		g.speed=minf(21.8,g.speed+4.65)
		stamp(g,"surge")
	elif stage==RISING or stage==THROUGH:
		miss(g,"short")
		g.vy=.0
	stage=IDLE
