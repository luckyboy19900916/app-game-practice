extends RefCounted
## Source-sculpt specific, local anatomical support. Coordinates are the
## original GLB model units (registration is owned by the board root).
## The pads and toes never change size or drift from their own palm.
static func limbs(i:int)->Array[Dictionary]:
	var out:Array[Dictionary]=[]
	if i==0:
		out=[
			{"name":"Extended front paw","arm":["long left forearm"],"anchor":Vector3(-.39940,.18320,-.90628),"shoulder":Vector3(-.246,.285,-.485)},
			{"name":"Relaxed folded front paw","arm":["bent right elbow","soft connecting folded forearm"],"anchor":Vector3(.30696,.37020,-.49144),"shoulder":Vector3(.181,.285,-.317)},
			{"name":"Hind leg and back paw 1","arm":["hind haunch 1"],"anchor":Vector3(.17927,.019,1.06351),"shoulder":Vector3(.128,.250,.735)},
			{"name":"Hind leg and back paw -1","arm":["hind haunch -1"],"anchor":Vector3(-.33294,.019,1.06351),"shoulder":Vector3(-.246,.250,.735)}]
	elif i==4:
		out=[
			{"name":"Kit short front foot -1","arm":["kit little bent shoulder -1"],"anchor":Vector3(-.19147,.3424,.18307),"shoulder":Vector3(-.129,.279,.072)},
			{"name":"Kit short front foot 1","arm":["kit little bent shoulder 1"],"anchor":Vector3(.19147,.3564,.21107),"shoulder":Vector3(.129,.286,.100)},
			{"name":"Kit side visible hind foot 1","arm":["kit small haunch 1"],"anchor":Vector3(.22376,.0888,.33698),"shoulder":Vector3(.146,.185,.240)},
			{"name":"Kit side visible hind foot -1","arm":["kit small haunch -1"],"anchor":Vector3(-.22376,.0888,.33698),"shoulder":Vector3(-.146,.185,.240)}]
	elif i==3:
		out=[
			{"name":"Low resting forepaw","arm":["other relaxed forearm"],"anchor":Vector3(.037337,.0458,-.264548),"shoulder":Vector3(-.061,.215,-.118)},
			{"name":"Cheek-support front paw","arm":["tabby raised left forearm"],"anchor":Vector3(-.550469,.3100,-.235486),"shoulder":Vector3(-.48,.275,-.03)},
			{"name":"Near hind paw","arm":["tabby curved hind thigh 1"],"anchor":Vector3(.45797,.018,.649861),"shoulder":Vector3(.167,.210,.458)},
			{"name":"Far hind paw","arm":["tabby curved hind thigh -1"],"anchor":Vector3(.184112,.0174,.787816),"shoulder":Vector3(.027,.210,.690)}]
	return out

static func part_limb(i:int,label:String)->Vector2i:
	var n:=label.to_lower()
	var all:=limbs(i)
	for l in range(all.size()):
		if String(all[l].name).to_lower() in n:return Vector2i(l,1) # complete palm, pads, toes, detail
		for token in all[l].arm:
			if String(token) in n:return Vector2i(l,0) # smoothly connected arm/haunch
	return Vector2i(-1,0)

static func support_index(i:int,label:String)->int:
	var n:=label.to_lower()
	var all:=limbs(i)
	for j in range(all.size()):
		if String(all[j].name).to_lower() in n:return j
	return -1

static func arm_weight(p:Vector3,descriptor:Dictionary,whole_paw:bool)->float:
	if whole_paw:return 1.
	var start:Vector3=descriptor.shoulder
	var end:Vector3=descriptor.anchor
	var edge:=end-start
	var along:float=(p-start).dot(edge)/maxf(.000001,edge.length_squared())
	# No translation on the shoulder attachment; a continuous, shaped
	# foreleg, then a full rigid paw. Both side of the wrist have the
	# same displacement. This is based on source anatomical coordinates.
	return smoothstep(.05,.78,along)

static func rail_center(rail:PackedVector3Array,lengths:PackedFloat32Array,t:float)->Vector3:
	var target:=clampf(t,0.,1.)*lengths[-1]
	for j in range(1,lengths.size()):
		if lengths[j]>=target:
			return rail[j-1].lerp(rail[j],(target-lengths[j-1])/maxf(.000001,lengths[j]-lengths[j-1]))
	return rail[-1]

static func angles(i:int)->Array[float]:
	return [-35.,35.] if i==0 else [-18.,-9.,9.,18.] if i==3 else [-48.,-24.,24.,48.]

static func angular_mix(i:int,angle:float,shape_angle:float)->float:
	# Piecewise adjacent normalized target interpolation. Each sample
	# is a real rotation; intermediate chords are restricted to 36掳,
	# avoiding a single 70掳 collapsing cross section.
	if absf(angle)<.00001 or signf(angle)!=signf(shape_angle):return 0.
	var a:=absf(angle);var b:=absf(shape_angle)
	if i==0:return clampf(a/35.,0.,1.)
	if i==3:
		if b<12.:return a/9. if a<=9. else clampf((18.-a)/9.,0.,1.)
		return clampf((a-9.)/9.,0.,1.)
	if b<30.:return a/24. if a<=24. else clampf((48.-a)/24.,0.,1.)
	return clampf((a-24.)/24.,0.,1.)

static func rotated_displacement(i:int,p:Vector3,center:Vector3,angle:float)->Vector3:
	var d:=Vector3.ZERO
	for sample in angles(i):
		var w:=angular_mix(i,angle,sample)
		if w>0.:d+=((p-center).rotated(Vector3.BACK,deg_to_rad(sample))-(p-center))*w
	return d


static func elbow_weight(p:Vector3,descriptor:Dictionary,whole_paw:bool)->float:
	if whole_paw:return 0.
	var start:Vector3=descriptor.shoulder
	var end:Vector3=descriptor.anchor
	var axis:=end-start
	var u:=clampf((p-start).dot(axis)/maxf(.000001,axis.length_squared()),0.,1.)
	# A broad, anatomical elbow/haunch arch rather than translating
	# an entire rod: a connected shoulder cap and distal wrist retain a
	# fraction, the center of the actual bent foreleg carries the most.
	return .36+.64*sin(PI*u)

static func elbow_side(i:int,limb:int)->float:
	var desc:=limbs(i)[limb]
	return signf(Vector3(desc.anchor).x)
