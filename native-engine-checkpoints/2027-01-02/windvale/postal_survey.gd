extends RefCounted
# World Z = -s. Lateral offsets have the same sign as world X.
const BAYS=[Vector2(12.,3.4),Vector2(35.5,4.4),Vector2(75.,3.35),Vector2(86.,-3.55),Vector2(107.,-4.25),Vector2(157.,-4.65),Vector2(212.,-3.65),Vector2(432.,4.),Vector2(498.,-3.7),Vector2(642.,4.4)]
const LOCAL=[1,2,4,5,3,0]
const VALLEY=[1,4,6,7,8,9]
const NAMES=["花田邮局","葵花小径","白帆磨坊","桦树坡","溪谷牧场","山湾驿舍","松林栈道","水车小站","桥头果园","风车镇"]
const VERMILION=Color("#dd5935")
const TEAL=Color("#13847d")
const PAINT=[VERMILION,TEAL,Color("#2c76a1"),Color("#9c4653"),Color("#266b56"),VERMILION,TEAL,Color("#c8612a"),Color("#50778a"),VERMILION]
static func arm(s:float,k:float)->float:
	var extent:=0.
	for b in BAYS:
		if b.x>s+14.:break
		if b.x<s-14. or b.y*k<=0.:continue
		extent=maxf(extent,absf(b.y)*(1.-smoothstep(.0,14.,absf(b.x-s))))
	return extent
static func marker(i:int)->Vector2:
	var b:Vector2=BAYS[i]
	return Vector2(b.x,b.y+1.93*signf(b.y))
static func box_at(road,i:int)->Vector3:
	var b:=marker(i)
	return road.bank(b.x,b.y)
static func delta(s:float,l:float)->float:
	var a:=arm(s,l)
	return absf(l)-a if a>=.055 else absf(l)
static func pad(s:float,l:float)->float:
	if absf(l)<.58 or absf(l)>10. or (s>226. and s<418.):return 0.
	var a:=arm(s,l)
	if a<.045:return 0.
	return smoothstep(.58,2.24,absf(l))*smoothstep(.045,1.9,a)*(1.-smoothstep(2.03,3.88,absf(l)-a))
