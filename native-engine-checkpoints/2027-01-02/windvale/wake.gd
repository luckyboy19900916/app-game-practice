extends Node3D
# World-space wake samples spread after the kite passes. The water doesn't rotate
# with the camera when the course bends around the boats.
var lake:ShaderMaterial
var crests=PackedVector4Array()
var strength=PackedVector2Array()
var points=[]
var drops=[]
var stream=[]
var spray=MultiMeshInstance3D.new()
var gust=MultiMeshInstance3D.new()
var rng=RandomNumberGenerator.new()
var now=0.
var acc=0.
var wind_acc=0.
var generated=0
var max_drops=0
var max_trail=0
var max_wind=0
var splash_audio=AudioStreamPlayer.new()

func pool(node,count,color):
	add_child(node)
	node.layers=2
	node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var m=MultiMesh.new()
	m.transform_format=MultiMesh.TRANSFORM_3D
	var gem=SphereMesh.new()
	gem.radial_segments=6
	gem.rings=2
	m.mesh=gem
	m.instance_count=count
	m.visible_instance_count=0
	node.multimesh=m
	var mat=StandardMaterial3D.new()
	mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.albedo_color=color
	if color.a<1.:mat.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
	node.material_override=mat
	node.custom_aabb=AABB(Vector3(-80,-1,-98),Vector3(160,50,160))

func _ready():
	rng.seed=3900
	crests.resize(20)
	strength.resize(20)
	pool(spray,300,Color(.76,1.,1.))
	pool(gust,70,Color(1.,.97,.79,.48))
	add_child(splash_audio)
	var wave=AudioStreamWAV.new()
	wave.mix_rate=22050
	wave.format=AudioStreamWAV.FORMAT_16_BITS
	wave.loop_mode=AudioStreamWAV.LOOP_FORWARD
	wave.loop_end=44100
	var pcm=PackedByteArray()
	pcm.resize(88200)
	var a=0.
	var b=0.
	for i in 44100:
		var white=rng.randf_range(-1.,1.)
		a=lerpf(a,white,.49)
		b=lerpf(b,a,.13)
		var t=i/22050.
		var s=(a-b)*(.57+.16*sin(t*PI*7.)+.102*sin(t*PI*21.))
		pcm.encode_s16(i*2,int(29000.*s))
	wave.data=pcm
	splash_audio.stream=wave
	splash_audio.volume_db=-60.

func reset():
	points.clear()
	drops.clear()
	stream.clear()
	spray.multimesh.visible_instance_count=0
	gust.multimesh.visible_instance_count=0
	if lake:lake.set_shader_parameter("trail_count",0)
	splash_audio.stop()
	generated=0
	max_drops=0
	max_wind=0
	max_trail=0
	now=0.
	acc=0.
	wind_acc=0.

func draw_wake():
	if not lake:return
	var count=mini(20,points.size())
	lake.set_shader_parameter("trail_count",count)
	if count<2:return
	for i in count:
		var f=points[roundi((1.-float(i)/(count-1))*(points.size()-1))]
		var age=(now-f[2])/2.35
		var edge=f[1]*(.91+age*2.83)
		var a=f[0]-edge
		var b=f[0]+edge
		crests[i]=Vector4(a.x,a.z,b.x,b.z)
		strength[i]=Vector2(age,f[3])
	lake.set_shader_parameter("crests",crests)
	lake.set_shader_parameter("strength",strength)

func step(dt,p,forward,speed,wind,amount,steer,sound):
	now+=dt
	var right=forward.cross(Vector3.UP).normalized()
	if sound and amount>.01:
		if not splash_audio.playing:splash_audio.play()
		splash_audio.volume_db=linear_to_db(.36*amount)
	elif splash_audio.playing:splash_audio.stop()
	while not points.is_empty() and now-points[0][2]>2.35:points.pop_front()
	if amount>.001 or (not points.is_empty() and points[-1][3]>.001):
		if points.is_empty() or p.distance_to(points[-1][0])>.127:
			points.append([p,right,now,amount])
	max_trail=maxi(max_trail,points.size())
	draw_wake()
	acc+=dt*amount*(85.+speed*36.)
	while acc>=1. and drops.size()<300:
		acc-=1.
		var side=1. if generated%2 else -1.
		var origin=p+right*side*rng.randf_range(.61,1.18)-forward*rng.randf_range(.05,.58)
		origin.y=.069
		var vel=right*side*rng.randf_range(1.72,3.52)+Vector3.UP*rng.randf_range(.9,4.32)-forward*rng.randf_range(.32,1.43)
		drops.append([origin,vel,rng.randf_range(.016,.062)])
		generated+=1
	for i in range(drops.size()-1,-1,-1):
		var a=drops[i]
		a[1].y-=10.45*dt
		a[0]+=a[1]*dt
		if a[0].y<.01:drops.remove_at(i)
	for j in drops.size():
		var d=drops[j]
		var r=d[2]
		var basis=Basis.looking_at(d[1],Vector3.UP)*Basis.from_scale(Vector3(r,r*.62,r*1.58))
		spray.multimesh.set_instance_transform(j,Transform3D(basis,d[0]))
	spray.multimesh.visible_instance_count=drops.size()
	max_drops=maxi(max_drops,drops.size())
	wind_acc+=dt*(17.*wind+10.*amount)
	while wind_acc>=1. and stream.size()<70:
		wind_acc-=1.
		var side=1. if rng.randf()>.5 else -1.
		var origin=p+right*rng.randf_range(2.01,4.62)*side+Vector3.UP*rng.randf_range(.13,2.13)+forward*rng.randf_range(1.,5.)
		stream.append([origin,-forward*6.+right*(steer*.127+side*.17)+Vector3.UP*rng.randf_range(-.23,.31),0.,rng.randf_range(.47,.8)])
	for j in range(stream.size()-1,-1,-1):
		var w=stream[j]
		w[0]+=w[1]*dt
		w[2]+=dt
		if w[2]>=w[3]:stream.remove_at(j)
	for j in stream.size():
		var w=stream[j]
		var basis=Basis.looking_at(w[1],Vector3.UP)*Basis.from_scale(Vector3(.014,.014,.49+.068*speed)*sin(PI*w[2]/w[3]))
		gust.multimesh.set_instance_transform(j,Transform3D(basis,w[0]))
	gust.multimesh.visible_instance_count=stream.size()
	max_wind=maxi(max_wind,stream.size())