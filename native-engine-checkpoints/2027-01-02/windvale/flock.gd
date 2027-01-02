extends Node3D
# A pair of small colonies move independently. Each bird starts its own take-off,
# follows an elliptical circuit and flares into the same patch of open water.
const REST=[Vector3(.55,.121,-29.4),Vector3(2.14,.133,-27.6),Vector3(3.97,.14,-29.18),Vector3(.35,.11,-25.83),Vector3(-1.11,.13,-45.25),Vector3(1.56,.12,-45.8),Vector3(3.,.14,-44.53)]
var flock=[]
var sphere=SphereMesh.new()
var mats={}
var clock=0.
var launches=0
const WHITE="fff8da"
const SILVER="c9d4d5"
const BLACK="263646"

func part(parent,p,s,hex,rx=0.):
	var n=MeshInstance3D.new()
	n.mesh=sphere
	if not mats.has(hex):
		var mat=StandardMaterial3D.new()
		mat.albedo_color=Color(hex)
		mat.roughness=.78
		mat.emission_enabled=true
		mat.emission=Color(hex)
		mat.emission_energy_multiplier=.22
		mats[hex]=mat
	n.material_override=mats[hex]
	parent.add_child(n)
	n.position=p
	n.scale=s
	n.rotation.x=rx
	return n

func _ready():
	sphere.radius=.5
	sphere.height=1.
	sphere.radial_segments=10
	sphere.rings=5
	for i in REST.size():
		var bird=Node3D.new()
		add_child(bird)
		bird.position=REST[i]
		part(bird,Vector3.ZERO,Vector3(.344,.313,.713),WHITE)
		part(bird,Vector3(0,.115,-.216),Vector3(.21,.33,.204),WHITE,-.4)
		part(bird,Vector3(0,.224,-.307),Vector3(.266,.252,.276),WHITE)
		part(bird,Vector3(0,.204,-.478),Vector3(.079,.066,.216),"ff8c23",-.03)
		part(bird,Vector3(0,.042,.343),Vector3(.294,.053,.385),SILVER,-.23)
		var wings=[]
		for sign_x in [-1,1]:
			part(bird,Vector3(sign_x*.112,.263,-.367),Vector3.ONE*.044,BLACK)
			var arm=Node3D.new()
			bird.add_child(arm)
			arm.position=Vector3(sign_x*.108,.073,-.085)
			part(arm,Vector3(sign_x*.21,0,.051),Vector3(.575,.116,.372),WHITE)
			var elbow=Node3D.new()
			arm.add_child(elbow)
			elbow.position=Vector3(.367*sign_x,0,0)
			part(elbow,Vector3(sign_x*.137,.004,.067),Vector3(.523,.086,.31),SILVER)
			for j in 3:
				var tip=part(elbow,Vector3(sign_x*(.332-.061*j),0,.099+.077*j),Vector3(.413,.044,.104),BLACK if j==0 else SILVER)
				tip.rotation.y=-sign_x*(.17+j*.135)
			wings.append([arm,elbow,sign_x])
		var ripple=MeshInstance3D.new()
		var ring=TorusMesh.new()
		ring.inner_radius=.421
		ring.outer_radius=.441
		ring.rings=22
		ring.ring_segments=4
		ripple.mesh=ring
		ripple.material_override=mats[SILVER]
		ripple.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(ripple)
		ripple.position=Vector3(REST[i].x,.016,REST[i].z)
		flock.append([bird,wings,ripple,-1.,0.])
	step(0.,Vector3.ZERO)

func step(dt,actor):
	clock+=dt
	for i in flock.size():
		var f=flock[i]
		var bird=f[0]
		var home=REST[i]
		var phase=i*4.51
		var side=1. if i in [0,2,3,4] else -1.
		f[4]-=dt
		if f[3]<0. and f[4]<0. and actor.distance_to(home)<10.4+i*.27:
			launches+=1
			f[3]=0.
		var duration=7.6+i*.27
		if f[3]>=0.:
			f[3]+=dt
			if f[3]>=duration:
				f[3]=-1.
				f[4]=5.
		var t=maxf(0.,f[3])/duration
		var angle=t*TAU
		var wing=smoothstep(0.,.051,t)*(1.-smoothstep(.935,1.,t))
		var air=smoothstep(0.,.24,t)*(1.-smoothstep(.735,1.,t))
		var heading=side*(angle+.22)+.19*sin(phase)+.33*(1.-wing)*sin(clock*1.3+phase)
		var dist=6.+.3*i
		var arc=Vector3(side*(1.-cos(angle))*dist*.76,(4.56+.39*i)*air,-dist*sin(angle))
		arc=arc.rotated(Vector3.UP,-side*.22)
		bird.position=home+arc+Vector3.UP*(.036+.149*air)*sin(4.*clock+phase)
		bird.rotation=Vector3(.19*sin(angle)+.046*sin(clock*5.+phase),-heading,-side*.28*air)
		for limb in f[1]:
			var beat=clock*(12.7-.28*i)+phase
			limb[0].rotation.z=limb[2]*lerpf(-.23,.31+.69*sin(beat),wing)
			limb[0].rotation.y=-limb[2]*lerpf(1.39,0.,wing)
			limb[1].rotation.z=-limb[2]*wing*(.35+.37*cos(beat))
		f[2].visible=t<.13 or t>.956
		f[2].scale=Vector3.ONE*(.83+.135*sin(phase+clock*3.)+minf(t,1.-t)*5.)
