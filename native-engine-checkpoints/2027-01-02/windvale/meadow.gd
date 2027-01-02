extends Node3D
# Wind follows a curving ribbon over the meadow. The two fixed crossings keep the
# gust centre on the first pair of rings while the inside of each bend oscillates.
var enabled=false
var strength=0.
var energy=0.
var age=0.
var boost=0.
var zoom=0.
var spent=false
var sampled=0.
var picked=0
var leaves=[]
var motes=MultiMeshInstance3D.new()
var rng=RandomNumberGenerator.new()
var streamers=MeshInstance3D.new()
var per_second=0.
var game
var grass
var flowers=[]
var ground
var peak=0.
var sound=AudioStreamPlayer.new()

func _ready():
	rng.seed=91273
	add_child(motes)
	motes.layers=2
	motes.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var m=MultiMesh.new()
	m.transform_format=MultiMesh.TRANSFORM_3D
	m.use_colors=true
	var bud=SphereMesh.new()
	bud.radial_segments=6
	bud.rings=2
	m.mesh=bud
	m.instance_count=520
	m.visible_instance_count=0
	motes.multimesh=m
	var tint=StandardMaterial3D.new()
	tint.vertex_color_use_as_albedo=true
	tint.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	motes.material_override=tint
	add_child(streamers)
	streamers.mesh=ImmediateMesh.new()
	streamers.layers=2
	streamers.material_override=game.flat("#ffefa6",1.13)
	streamers.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(sound)
	var wave=AudioStreamWAV.new()
	wave.mix_rate=22050
	wave.format=AudioStreamWAV.FORMAT_16_BITS
	var pcm=PackedByteArray()
	pcm.resize(44100*2)
	var a=0.
	var b=0.
	for i in 44100:
		var f=i/44100.
		a=lerpf(a,rng.randf_range(-1.,1.),.11+.08*sin(PI*f))
		b=lerpf(b,a,.013)
		var n=.6*(a-b)*minf(1.,f*11.)*pow(1.-f,1.17)
		pcm.encode_s16(i*2,int(n*32500))
	wave.data=pcm
	sound.stream=wave

func center(z):
	if z>6.:
		return sin(PI*(z-6.)/14.)*(1.13+.44*sin(age*2.1))
	var t=clampf((6.-z)/12.,0.,1.)
	return -2.2*t-sin(t*PI)*(.94+.55*sin(age*2.1))

func clear():
	enabled=false
	strength=0.
	energy=0.
	age=0.
	boost=0.
	spent=false
	zoom=0.
	sampled=0.
	picked=0
	peak=0.
	per_second=0.
	sound.stop()
	leaves.clear()
	motes.multimesh.visible_instance_count=0
	streamers.mesh.clear_surfaces()
	set_field(Vector3(0,0,60))

func set_field(p):
	var v=Vector4(p.x,p.z,age,1. if enabled and p.z>-18. else 0.)
	for s in [grass,ground]+flowers:
		if s:s.set_shader_parameter("field",v)

func release():
	if enabled and game.mode=="fly" and not spent and energy>=.65 and game.index>=2 and game.index<6:
		spent=true
		boost=3.25*energy
		if not game.muted and not game.verify:sound.play()

func update(dt,p,speed):
	age+=dt
	var diff=absf(p.x-center(p.z))
	strength=(1.-smoothstep(.65,1.68,diff))*smoothstep(-6.,-4.,p.z)
	if p.z>=-6.:
		sampled+=strength*dt*speed
		energy=clampf(sampled/21.8,0.,1.)
	boost=maxf(0.,boost-dt)
	zoom=move_toward(zoom,smoothstep(0.,.75,boost),dt*3.8)
	peak=maxf(peak,speed)
	set_field(p)
	var surface=smoothstep(-11.,-6.,p.z)
	per_second+=dt*(17.+129.*strength)*surface+dt*103.*smoothstep(0.,.3,boost)
	while per_second>=1.:
		per_second-=1.
		picked+=1
		var side=1. if picked%2==0 else -1.
		var q=p+Vector3(side*rng.randf_range(.52,2.06),0.,rng.randf_range(-.92,.3))
		q.y=game.height(q)+.32 if p.z>-7. else p.y-.49
		var v=Vector3(side*rng.randf_range(.9,3.48),rng.randf_range(1.92,5.2),rng.randf_range(-3.,.84))
		if p.z<-7.:v.y-=2.3
		leaves.append([q,v,0.,rng.randf_range(.66,1.54),rng.randf_range(.051,.134),picked%5])
	var colors=[Color(1.,.47,.034),Color(1.35,1.22,.45),Color(.63,.99,.16),Color(1.,.81,.15),Color(1.,.29,.041)]
	for j in range(leaves.size()-1,-1,-1):
		var leaf=leaves[j]
		leaf[2]+=dt
		leaf[1].y-=3.87*dt
		leaf[0]+=leaf[1]*dt
		if leaf[2]>=leaf[3]:leaves.remove_at(j)
	for j in mini(leaves.size(),520):
		var a=leaves[j]
		var r=a[4]*sin(PI*a[2]/a[3])
		var b=Basis.from_euler(Vector3(a[2]*8.,j*2.71+a[2]*6.,a[2]*3.61))*Basis.from_scale(Vector3(r*1.46,r*.26,r*.77))
		motes.multimesh.set_instance_transform(j,Transform3D(b,a[0]))
		motes.multimesh.set_instance_color(j,colors[a[5]])
	motes.multimesh.visible_instance_count=mini(leaves.size(),520)
	wind_lines(p)

func wind_lines(p):
	var mesh=streamers.mesh
	mesh.clear_surfaces()
	if boost>.02:
		for side in [-1.,1.]:
			for k in 3:
				mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
				for j in 29:
					var f=j/28.
					var t=age*6.+f*5.+k*TAU/3.
					var radius=(.28+f*.44)*smoothstep(0.,.4,f)
					var q=p+Vector3(side*(1.46+1.09*f+radius*cos(t)),.26+.55*f+radius*sin(t)+side*game.roll*1.47*(1.-f),f*4.42)
					var normal=Vector3(.006,.021 if k==0 else .009,0)*sin(PI*f)*zoom
					mesh.surface_add_vertex(q+normal)
					mesh.surface_add_vertex(q-normal)
				mesh.surface_end()
	if p.z<-7.:return
	for k in 13:
		var sign_x=1. if k%2 else -1.
		var start=19.-fmod(3.73*k+age*(6.75+(k%3)),28.)
		if start<-6.3 or start>p.z+6.:continue
		mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
		for j in 17:
			var f=j/16.
			var z=start-f*2.86
			var x=center(z)+sign_x*(.95+.39*sin(k*2.6+f*2.1))
			var q=Vector3(x,0,z)
			q.y=game.height(q)+.47+.28*sin(f*2.4+k)+.19*(k%3)
			var normal=Vector3(.029,.017,0.)*sin(PI*f)
			mesh.surface_add_vertex(q+normal)
			mesh.surface_add_vertex(q-normal)
		mesh.surface_end()
