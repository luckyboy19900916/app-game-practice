extends RefCounted
# Rail coordinates are in metres. Each anchor after launch is a gate plane.
const COURSE=[
	Vector3(0,22.5,20),
	Vector3(.64,18.7,8),
	Vector3(-.1,12.5,-4),
	Vector3(2.7,8.5,-15),
	Vector3(2.6,5.93,-25),
	Vector3(-2.3,7.38,-34.6),
	Vector3(-12.3,5.85,-34.25),
	Vector3(-22.6,6.3,-42.5),
	Vector3(-18.86,8.5,-53.05),
	Vector3(-9.25,4.2,-54.9),
	Vector3(-.42,3.4,-49.7),
	Vector3(1.82,3.2,-40.5),
	Vector3(9.5,3.75,-34.3),
	Vector3(14.2,4.05,-42.8),
	Vector3(8.95,7.35,-53.2),
	Vector3(1.35,7.1,-55.5),
	Vector3(-5.,7.9,-63.)
]
const OFFSETS=[.34,-1.85,.8,1.72,-1.69,.78,-1.94,1.65,-1.8,1.86,-1.54,.76,1.74,-1.86,.21,1.79]
const RADIUS=1.53
const SPEED=5.45
var curve=Curve3D.new()
var gates=[]
var distances=[]
var length=0.
var along=0.
var lane=0.

func _init():
	curve.bake_interval=.09
	for i in COURSE.size():
		var prior=COURSE[maxi(0,i-1)]
		var after=COURSE[mini(i+1,COURSE.size()-1)]
		var tangent=(after-prior)/6.
		if i==0 or i==COURSE.size()-1:tangent*=2.
		curve.add_point(COURSE[i],-tangent,tangent)
	length=curve.get_baked_length()
	for i in OFFSETS.size():
		var s=curve.get_closest_offset(COURSE[i+1])
		distances.append(s)
		gates.append(course_at(s)+right(s)*OFFSETS[i])

func course_at(s:float)->Vector3:
	if s<0:return COURSE[0]+(COURSE[1]-COURSE[0]).normalized()*s
	if s>length:return COURSE[-1]+(COURSE[-1]-COURSE[-2]).normalized()*(s-length)
	return curve.sample_baked(s,true)

func direction(s:float)->Vector3:
	return (course_at(s+1.45)-course_at(s-1.45)).normalized()

func right(s:float)->Vector3:
	return direction(s).cross(Vector3.UP).normalized()

func bank(s:float)->float:
	return clampf(direction(s-2.).cross(direction(s+2.)).y*.73,-.39,.39)

func goal(i):
	return OFFSETS[mini(i,OFFSETS.size()-1)]

func automatic_side(i,v):
	var start=distances[i-1] if i>0 else 0.
	var q=smoothstep(.04,.88,(along-start)/(distances[i]-start))
	var wanted=lerpf(goal(i-1) if i else 0.,goal(i),q)
	var e=wanted-lane-.115*v
	return 1. if e>.1 else (-1. if e<-.1 else 0.)

func reset():
	along=0.
	lane=0.
