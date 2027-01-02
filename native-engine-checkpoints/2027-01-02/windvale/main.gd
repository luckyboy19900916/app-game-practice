extends Node3D
var gulls=preload("res://flock.gd").new()
var scene: Dictionary
var root: Node3D
var cam: Camera3D
var env: Environment
var sun: DirectionalLight3D
var terrain: Dictionary
var groups: Dictionary = {}
var meshes: Dictionary = {}
var grass_shader: ShaderMaterial
var timer=0.
var frame=0
var flags=OS.get_cmdline_user_args()
var qa="capture" in flags
var verify="verify" in flags
var focus:Vector3
var water_map:ImageTexture

func v(a: Array) -> Vector3:
	return Vector3(a[0],a[1],a[2])

func shader(name:String) -> ShaderMaterial:
	var s=ShaderMaterial.new()
	s.shader=Shader.new()
	s.shader.code=FileAccess.get_file_as_string("res://"+name+".gdshader")
	return s

func _ready():
	seed(200203)
	root=Node3D.new()
	add_child(root)
	scene=JSON.parse_string(FileAccess.get_file_as_string("res://valley.json"))
	terrain=scene.terrain
	env=Environment.new()
	env.background_mode=Environment.BG_SKY
	env.reflected_light_source=Environment.REFLECTION_SOURCE_DISABLED
	env.sky=Sky.new()
	env.sky.sky_material=shader("sky")
	env.sky.process_mode=Sky.PROCESS_MODE_INCREMENTAL
	env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color=Color("#bec3f3")
	env.ambient_light_energy=scene.ambient*.35
	env.fog_enabled=scene.fogFar>0
	env.fog_mode=Environment.FOG_MODE_DEPTH
	env.fog_depth_begin=scene.fogFar*.052
	env.fog_depth_end=scene.fogFar*1.04
	env.fog_density=1.0
	env.fog_light_color=Color(scene.fog)
	env.fog_sky_affect=0.0
	env.glow_enabled=false
	env.glow_intensity=.80
	env.glow_strength=.73
	env.glow_hdr_threshold=1.21
	env.glow_blend_mode=Environment.GLOW_BLEND_MODE_ADDITIVE
	env.ssao_enabled=true
	env.ssao_radius=.87
	env.ssao_intensity=2.05
	var world=WorldEnvironment.new()
	world.environment=env
	root.add_child(world)
	sun=DirectionalLight3D.new()
	root.add_child(sun)
	sun.position=v(scene.sunPos)
	sun.look_at(Vector3.ZERO)
	sun.light_energy=scene.sun*.62
	sun.light_color=Color("#ffcf83")
	sun.shadow_enabled=true
	sun.directional_shadow_max_distance=85
	sun.shadow_opacity=.84
	sun.shadow_blur=2.7
	sun.shadow_bias=.12
	sun.shadow_normal_bias=1.8
	var fill=DirectionalLight3D.new()
	root.add_child(fill)
	fill.position=Vector3(-4,7,5)
	fill.look_at(Vector3.ZERO)
	fill.light_color=Color("#ffc294")
	fill.light_energy=.48
	build_terrain()
	build_models()
	var flowers=preload("res://ridge.gd").new()
	root.add_child(flowers)
	flowers.plant(self)
	build_harbor()
	root.add_child(preload("res://cascade.gd").new())
	root.add_child(gulls)
	var forest=preload("res://forest.gd").new()
	root.add_child(forest)
	forest.plant(scene.trees,shader("forest"))
	cam=Camera3D.new()
	root.add_child(cam)
	cam.fov=scene.fov
	cam.near=.035
	cam.far=300
	cam.current=true
	focus=v(scene.target)
	make_air()
	game_start()

func grass_mesh():
	var geo=SurfaceTool.new()
	geo.begin(Mesh.PRIMITIVE_TRIANGLES)
	for n in range(-1,2):
		var a=Vector3(n*.51,-.5,n*.36)
		var b=a+Vector3(.21*n,.47,.13*n)
		var c=b+Vector3(n*.86,.52-abs(n)*.18,.19*n)
		var width=Vector3(.26,0,.23*n)
		for p in [a-width,a+width,b-width*.79,b-width*.79,a+width,b+width*.79,b-width*.79,b+width*.79,c]:
			geo.set_normal(Vector3.UP)
			geo.add_vertex(p)
	return geo.commit()

func leaf_mesh():
	var geo=SurfaceTool.new()
	geo.begin(Mesh.PRIMITIVE_TRIANGLES)
	var rng=RandomNumberGenerator.new()
	rng.seed=385
	for i in 31:
		var a=i*2.39
		var radius=rng.randf_range(.08,.56)
		var pos=Vector3(radius*cos(a),rng.randf_range(-.25,.25),radius*sin(a))
		var along=Vector3(cos(a),rng.randf_range(-.89,.68),sin(a))*rng.randf_range(.122,.203)
		var wide=Vector3(-sin(a),rng.randf_range(-.4,.5),cos(a))*.093
		var lift=Vector3.UP*rng.randf_range(.025,.066)
		var normal=(Vector3.UP+pos*1.34).normalized()
		var polygon=[-along,wide*.78+lift,-along*.5+wide*.71, -along,along,wide*.78+lift,-along,-wide*.82+lift,along,-along,-along*.5-wide*.73,-wide*.82+lift]
		for p in polygon:
			geo.set_normal(normal)
			geo.add_vertex(pos+p)
	return geo.commit()

func mesh_type(key: String) -> Mesh:
	if meshes.has(key): return meshes[key]
	var geo
	match key:
		"spray":
			geo=leaf_mesh()
		"limb":
			geo=CylinderMesh.new()
			geo.top_radius=.345
			geo.bottom_radius=.5
			geo.height=1.
			geo.radial_segments=9
			geo.rings=0
		"small","stone":
			geo=SphereMesh.new()
			geo.radial_segments=6
			geo.rings=3
		"sphere":
			geo=SphereMesh.new()
			geo.radial_segments=16
			geo.rings=8
		"blade":
			geo=grass_mesh()
		"stem","cyl","cone":
			geo=CylinderMesh.new()
			geo.top_radius=.5 if key!="cone" else 0
			geo.bottom_radius=.5
			geo.height=1.0
			geo.radial_segments=5 if key=="stem" else 16
			geo.rings=0
		_:
			geo=BoxMesh.new()
	meshes[key]=geo
	return geo

func build_models():
	var batches = {}
	var pivot=v(scene.get("rotorPivot",[0,0,0]))
	for o in scene.objects:
		var key:String=o.get("group","")
		if not groups.has(key):
			var node=Node3D.new()
			groups[key]=node
			root.add_child(node)
			if key=="rotor":node.position=pivot
		var p=v(o.p)
		var s=v(o.s)
		var shape="blade" if key=="grass" else o.shape
		if shape=="sphere" and s.length()<.89:shape="small"
		if shape=="cyl" and s.x<.11:shape="stem"
		var k="%s|%s|%s|%s|%s|%s|%s"%[key,shape,o.get("metal",0),o.get("rough",.76),o.get("alpha",1),o.get("glow",0),o.color if o.has("glow") else ""]
		if key in ["leaf","grass","flower"] or shape in ["small","stem"]:k+="|%d|%d"%[floori(p.x/20.),floori(p.z/20.)]
		if not k in batches: batches[k]=[]
		batches[k].append(o)
	for k in batches:
		var items=batches[k]
		var o=items[0]
		var key:String=o.get("group","")
		var mesh=MultiMesh.new()
		mesh.transform_format=MultiMesh.TRANSFORM_3D
		mesh.mesh=mesh_type(k.split("|")[1])
		mesh.use_colors=true
		mesh.instance_count=items.size()
		for i in items.size():
			var a=items[i]
			var b=Basis.IDENTITY
			if a.has("r"): b=Basis.from_euler(v(a.r)*(PI/180.0),EULER_ORDER_XYZ)
			b=b*Basis.from_scale(v(a.s))
			mesh.set_instance_transform(i,Transform3D(b,v(a.p)-groups[key].position))
			mesh.set_instance_color(i,Color(a.color))
		var node=MultiMeshInstance3D.new()
		node.multimesh=mesh
		groups[key].add_child(node)
		if key in ["flower","grass"] or k.split("|")[1] in ["small","stem"]:
			node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			node.layers=2
		if key in ["leaf","bark","flower","pine"]:
			if key=="leaf":node.layers=2
			node.material_override=shader(key)
			if key=="flower":breeze.flowers.append(node.material_override)
		elif key=="grass":
			if not grass_shader:grass_shader=shader("grass")
			node.material_override=grass_shader
			node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		else:
			var mat=StandardMaterial3D.new()
			mat.vertex_color_use_as_albedo=true
			mat.vertex_color_is_srgb=true
			mat.roughness=o.get("rough",.76)
			mat.metallic=o.get("metal",0)
			if o.get("glow",0)>0:
				mat.emission_enabled=true
				mat.emission=Color(o.color)
				mat.emission_energy_multiplier=o.glow
			if o.get("alpha",1)<1:
				mat.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
				mat.albedo_color=Color(1,1,1,o.alpha)
				node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			node.material_override=mat
			if o.color=="#2db4ba":
				node.material_override=shader("water")
				lake_mat=node.material_override
				node.layers=2
				node.material_override.set_shader_parameter("topo",water_map)
				node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func build_terrain():
	var t=terrain
	var nx=int(t.nx)
	var nz=int(t.nz)
	var image=Image.create(nx,nz,false,Image.FORMAT_RF)
	var st=SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for j in nz:
		for i in nx:
			var k=j*nx+i
			image.set_pixel(i,j,Color(t.h[k],0,0))
			st.set_color(Color(t.colors[k]))
			st.add_vertex(Vector3(t.x+i*t.step,t.h[k],t.z+j*t.step))
	for j in nz-1:
		for i in nx-1:
			var k=j*nx+i
			for a in [k,k+1,k+nx,k+1,k+nx+1,k+nx]: st.add_index(a)
	st.generate_normals()
	var m=MeshInstance3D.new()
	m.mesh=st.commit()
	water_map=ImageTexture.create_from_image(image)
	m.material_override=shader("ground")
	breeze.ground=m.material_override
	root.add_child(m)

func height(p: Vector3) -> float:
	var u=(p.x-terrain.x)/terrain.step
	var w=(p.z-terrain.z)/terrain.step
	var k=int(floor(w)*terrain.nx+floor(u))
	var j=int(k+terrain.nx)
	var h=terrain.h
	var a=u-floor(u)
	var b=w-floor(w)
	if a+b<=1.:return maxf(scene.lakeY,h[k]*(1.-a-b)+h[k+1]*a+h[j]*b)
	return maxf(scene.lakeY,h[k+1]*(1.-b)+h[j]*(1.-a)+h[j+1]*(a+b-1.))


const GATES = [
	Vector3(0,16.8,6),Vector3(-2.2,13.2,-6),Vector3(-5.7,10.,-17),
	Vector3(-.8,7.3,-29),Vector3(5.3,6,-39),Vector3(2.,5.8,-49),Vector3(-3.4,6.8,-60)
]
const LAUNCH=Vector3(0.,22.5,20.)
const RADIUS=2.65
const IVORY="#fff4c9"
const CORAL="#dc372a"
const GOLD="#ffaf17"
var rings=[]
var kite:Node3D
var tails=[]
var boom=[]
var breeze=preload("res://meadow.gd").new()
var aero=preload("res://aero.gd").new()
var orbit=preload("res://orbit.gd").new()
var panda_demo="acro" in flags
var demo_scale=2 if "smooth" in flags else 1
var live_test="livepilot" in flags
var real_ticks=[]
var last_draw=0
var button_held=0
var wind_demo="wind" in flags
var wake=preload("res://wake.gd").new()
var sheet:ShaderMaterial
var practice=false
var dip=0.
var dive=0.
var contact=0.
var length_wet=0.
var wet_hits=0
var wet_total=0
var meter:Label
var water_test="skim" in flags

func reset_water():
	dip=0.
	dive=0.
	contact=0.
	length_wet=0.
	wet_total=0
	wet_hits=0
	wake.reset()
	if sheet:sheet.set_shader_parameter("gust",0.)
	if harbor and rings.size()==16:
		for i in range(9,12):rings[i].position=track.gates[i]

func training():
	select_course(true)
	practice=true
	fly_start()

func sink(dt):
	var s=track.along
	var envelope=smoothstep(track.distances[8],track.distances[8]+5.1,s)*(1.-smoothstep(track.distances[12]-6.1,track.distances[12]-.6,s))
	var push=Input.is_key_pressed(KEY_SHIFT) and envelope>.0
	dip=move_toward(dip,1. if push else 0.,dt*1.54)
	dive=smoothstep(0.,1.,dip)*envelope
	var h=.804+.052*sin(elapsed*4.1)+.16*absf(roll)
	# Keep the original horizontal test. Wind rings follow the chosen altitude.
	for i in range(9,12):
		rings[i].position.y=lerpf(track.gates[i].y,h,dive)
	return h

func effects(dt):
	var wind=clampf(.18+breeze.strength*.53+smoothstep(0.,.35,breeze.boost)+maxf(thrust,0.)*.7+.066*absf(dx)+dive*.58,0.,1.)
	sheet.set_shader_parameter("gust",wind)
	contact=(1.-smoothstep(.86,1.42,kite.position.y))*dive
	if contact>.64:length_wet+=speed*dt
	var forward=track.direction(track.along) if harbor else Vector3.FORWARD
	forward.y=0.
	wake.step(dt,kite.position,forward.normalized(),speed,wind,contact,dx,not (muted or verify or qa))

var trail_points=[[],[]]
var mode="start"
var roll=0.
var elapsed=0.
var index=0
var hits=0
var points=0
var perfect=0
var combo=0
var flash=0.
var feedback=""
var thrust=0.
var dx=0.
var speed=0.
var hud:CanvasLayer
var tip:Label
var badge:Label
var title:Label
var score_label:Label
var result:Label
var pulse:Label
var high=0
var yaw=0.
var pitch=0.
var wind_player:AudioStreamPlayer
var ping:AudioStreamPlayer
var muted=false

func flat(color:String,energy:float=1.) -> StandardMaterial3D:
	var mat=StandardMaterial3D.new()
	mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.albedo_color=Color(color)*energy
	mat.cull_mode=BaseMaterial3D.CULL_DISABLED
	return mat

func part(parent:Node,mesh:Mesh,color:String,pos:Vector3,dimensions=Vector3.ONE):
	var node=MeshInstance3D.new()
	parent.add_child(node)
	node.mesh=mesh
	node.position=pos
	node.scale=dimensions
	node.material_override=flat(color)
	return node

func build_gates():
	for center in courses[int(harbor)]:
		var ring=Node3D.new()
		add_child(ring)
		ring.position=center
		if harbor:ring.look_at(center+track.direction(track.distances[rings.size()]))
		rings.append(ring)
		for radius in [RADIUS,RADIUS+.21]:
			var m=TorusMesh.new()
			var w=.09 if radius==RADIUS else .017
			m.inner_radius=radius-w
			m.outer_radius=radius+w
			m.rings=80
			m.ring_segments=8
			var rim=part(ring,m,GOLD if radius==RADIUS else IVORY,Vector3.ZERO)
			rim.rotation.x=PI/2
		for k in 32:
			var a=k*TAU/32
			var size=.18 if k%4==0 else .073
			var jewel=part(ring,mesh_type("box"),IVORY,Vector3(cos(a),sin(a),0)*RADIUS+Vector3.BACK*.087,Vector3(size,size,.057))
			jewel.rotation.z=a+PI/4
		for d in [-1,1]:
			var pointer=part(ring,mesh_type("box"),GOLD,Vector3(d*.22,RADIUS+.85,0),Vector3(.6,.18,.13))
			pointer.rotation.z=d*.7
	if not boom.is_empty():return
	for i in 26:
		var dot=part(self,mesh_type("box"),IVORY if i%2==0 else GOLD,Vector3.ZERO)
		dot.visible=false
		boom.append(dot)

var past=[[],[]]
func sail(u:float,vv:float,side:int):
	var front=-1.28+u*1.33-.115*sin(PI*u)
	var back=.91+.18*sin(PI*3.*u)-.65*u+.26*sin(PI*u)
	var z=lerpf(front,back,vv)
	var h=.035+.29*u*u-.27*z+.095*sin(PI*u)*sin(PI*vv)
	return Vector3(u*1.69*side,h,z)

var struts={}
func spar(a,b,w,tint):
	var d=b-a
	if not struts.has(tint):struts[tint]=[]
	var b1=Basis(Quaternion(Vector3.UP,d.normalized()))*Basis.from_scale(Vector3(w,d.length()+.006,w))
	struts[tint].append(Transform3D(b1,(a+b)*.5))

func build_kite():
	kite=Node3D.new()
	add_child(kite)
	var paper=shader("paper")
	sheet=paper
	breeze.game=self
	breeze.grass=grass_shader
	add_child(breeze)
	add_child(wake)
	wake.lake=lake_mat
	var satin=shader("ribbon")
	for side in [-1,1]:
		var mesh=ImmediateMesh.new()
		var wing=part(kite,mesh,IVORY,Vector3.ZERO)
		wing.material_override=paper
		mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
		for i in 36:
			for j in 12:
				for off in [Vector2.ZERO,Vector2.RIGHT,Vector2.DOWN,Vector2.RIGHT,Vector2.ONE,Vector2.DOWN]:
					var uv=Vector2((i+off.x)/36.,(j+off.y)/12.)
					mesh.surface_set_uv(uv)
					mesh.surface_add_vertex(sail(uv.x,uv.y,side))
		mesh.surface_end()
		for i in 18:
			for t in [0.,1.]:
				var a=sail(i/18.,t,side)
				var b=sail((i+1.)/18.,t,side)
				spar(a,b,.021,"#c67b39" if i%4 else "#ffe395")
			var u=i/18.
			spar(sail(u,.45,side)-Vector3.UP*.022,sail(u+1./18.,.45,side)-Vector3.UP*.022,.027,"#dc943b")
		var anchor=sail(.975,.91,side)
		part(kite,mesh_type("sphere"),GOLD,anchor,Vector3(.095,.088,.096))
		var line=part(self,ImmediateMesh.new(),IVORY,Vector3.ZERO)
		line.material_override=satin
		tails.append(line)
	var start=sail(0.,0.,1)+Vector3.UP*.008
	var end=sail(0.,1.,1)+Vector3.UP*.008
	spar(start,end,.032,"#eab25a")
	for tint in struts:
		var spars=MultiMesh.new()
		spars.transform_format=MultiMesh.TRANSFORM_3D
		spars.mesh=mesh_type("stem")
		spars.instance_count=struts[tint].size()
		for j in spars.instance_count:spars.set_instance_transform(j,struts[tint][j])
		var sticks=MultiMeshInstance3D.new()
		kite.add_child(sticks)
		sticks.multimesh=spars
		sticks.material_override=flat(tint)
		sticks.layers=2
		sticks.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for i in 9:
		part(kite,mesh_type("sphere"),"#7d3518",start.lerp(end,i/8.),Vector3(.046,.039,.057))

func ribbons(dt):
	# Verlet integration at up to 120 Hz, with aerodynamic drag and length constraints.
	var steps=clampi(ceili(dt*120.),1,8)
	var delta=dt/steps
	for i in 2:
		var side=i*2-1
		var trail=trail_points[i]
		var start=kite.to_global(sail(.975,.91,side))
		var back=(track.direction(track.along)*-1. if harbor else Vector3.BACK)
		var lateral=kite.basis.x
		const N=32
		const REST=.124
		if trail.is_empty():
			past[i]=[]
			for j in N:
				var pp=start+(back-Vector3.UP*.27)*REST*j
				trail.append(pp)
				past[i].append(pp)
		var origin=trail[0]
		for step in steps:
			trail[0]=origin.lerp(start,(step+1.)/steps)
			for j in range(1,N):
				var t=j/float(N)
				var pos=trail[j]
				var vel=(pos-past[i][j])*exp(-6.4*delta)
				past[i][j]=pos
				var gust=elapsed*(7.1+.39*speed)-t*11.+i*.87
				var wind=back*(speed*1.95+4.)+lateral*(sin(gust)*14.+side*5.2-1.9*dx)-Vector3.UP*(16.+5.*cos(gust*.72))
				trail[j]=pos+vel+wind*delta*delta
			for j in range(1,N):
				var d=trail[j]-trail[j-1]
				var t=j/float(N)
				var aim=(back+Vector3.DOWN*.29+lateral*(side*.18-dx*.039+sin(elapsed*6.-t*9.+i)*.19)).normalized()
				var free_dir=d.normalized()
				var tension=.32 if free_dir.dot(back)<.35 else .078
				trail[j]=trail[j-1]+free_dir.lerp(aim,tension).normalized()*REST
		if breeze.enabled and kite.position.z> -14.:
			for j in range(1,N):
				var floor_y=height(trail[j])+.32
				if trail[j].y<floor_y:
					trail[j].y=floor_y
					past[i][j].y=floor_y
		if dive>.01:
			for j in range(1,N):
				if trail[j].y<.072:
					trail[j].y=.072
					past[i][j].y=.072
		var mesh=tails[i].mesh
		mesh.clear_surfaces()
		mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
		for j in N:
			var t=j/float(N-1)
			var a=.45*sin(9.*t-6.*elapsed+i*.9)+roll*.43
			var w=(lateral*cos(a)+kite.basis.y*sin(a))*.072*(1.-t*.65)
			mesh.surface_set_uv(Vector2(0,t))
			mesh.surface_add_vertex(trail[j]-w)
			mesh.surface_set_uv(Vector2(1,t))
			mesh.surface_add_vertex(trail[j]+w)
		mesh.surface_end()

func meadow_start():
	select_course(false)
	breeze.enabled=true
	fly_start()

func pilot_start():
	select_course(false)
	breeze.enabled=true
	aero.enabled=true
	fly_start()
	mode="ready"
	aero.at_start=kite.position
	aero.preview(1./60.)
	update_ui()

func fly_start():
	aero.from_preview=mode=="ready"
	aero.reset()
	var low=breeze.enabled
	breeze.clear()
	breeze.enabled=low
	reset_water()
	mode="fly"
	index=8 if practice else 0
	hits=0
	points=0
	combo=0
	perfect=0
	thrust=0.
	flash=0.
	speed=6.
	elapsed=0.
	roll=0.
	dx=0.
	kite.position=LAUNCH
	kite.rotation=Vector3.ZERO
	trail_points=[[],[]]
	kite.show()
	for node in tails:node.show()
	for node in boom:node.hide()
	show_rings()
	if harbor:
		track.reset()
		if practice:track.along=track.distances[8]-8.
		route_camera()
	else:
		if breeze.enabled:
			kite.position.y=height(kite.position)+2.08
			for i in 2:rings[i].position.y=height(GATES[i])+2.08
		follow()

func show_rings():
	for i in rings.size():
		var ring=rings[i]
		ring.visible=mode=="fly" and i>=index and i<index+3 and (not practice or i<13)
		ring.get_child(0).material_override.albedo_color=Color(GOLD if i==index else "#8ef5f2")
		ring.scale=Vector3.ONE*(track.RADIUS/RADIUS if harbor else 1.)

func follow():
	var p=kite.position
	var ahead=clampf((p.z+14.)/25.,0.,1.)
	var lateral=roll*1.52
	var ride=smoothstep(-16.,-6.,p.z) if breeze.enabled else 0.
	var back=6.62+.42*thrust-.65*ride
	cam.position=p+Vector3(lateral,2.52+.68*ahead+.082*sin(elapsed*2.44),back)
	cam.position.y=maxf(cam.position.y+ride*1.37,height(cam.position)+1.46)
	if ride>.0:cam.position.y=maxf(cam.position.y,lerpf(cam.position.y,height(cam.position)+2.63,ride))
	while blocked(cam.position) and cam.position.y<45.:cam.position.y+=.3
	cam.look_at(p+Vector3(-lateral*.14,1.38-.08*ahead-.92*ride,-1.92))
	cam.rotation.z=-roll*.067
	cam.fov=59.5+thrust*4.3+2.4*absf(roll)+7.*ride+7.*breeze.zoom
	if aero.enabled:aero.follow()

func cross_ring(radius:float):
	if radius<=(track.RADIUS if harbor else RADIUS):
		var exact=radius<=(.58 if harbor else .93)
		perfect+=int(exact)
		hits+=1
		combo+=1
		var added=(180 if exact else 100)+10*(combo-1)
		points+=added
		feedback=("正中环心" if exact else "穿过风环")+"    +%d    ·    %d 连击"%[added,combo]
		if aero.enabled:aero.judge(exact)
		if not muted and not verify and not qa:ping.play()
		for node in boom:node.show()
	else:
		combo=0
		feedback="错过风环    ·    继续追风"
		for node in boom:node.hide()
	index+=1
	flash=1.
	show_rings()
	if index==rings.size() or (practice and index==13):
		mode="done"
		if points>high and not practice and not breeze.enabled:
			high=points
			record[int(harbor)]=points
			if not qa and not verify and not replay and not "hud" in flags:
				var f=FileAccess.open("res://harbor.bin" if harbor else "res://best.bin",FileAccess.WRITE)
				if f:f.store_32(high)

func flight(dt:float,side:float,gas:float):
	if harbor:
		harbor_flight(dt,side,gas)
		return
	elapsed+=dt
	thrust=move_toward(thrust,gas,dt*3.)
	speed=6.45+2.05*thrust+3.35*smoothstep(0.,.61,breeze.boost)
	var p=kite.position
	var target=GATES[index]
	var origin=GATES[index-1] if index else LAUNCH
	dx=move_toward(dx,side*6.9,dt*25)
	roll=lerpf(roll,-dx*.077,dt*6.)
	p.z-=speed*dt
	# Narrow only over the roofs and masts at the edges of the course.
	var island=1.-smoothstep(5.,12.,absf(p.z+44.))
	var east=1.-smoothstep(3.,9.,absf(p.z+58.))
	p.x=clampf(p.x+dx*dt,-8.4+3.27*island,8.4-1.4*east)
	var f=clampf(inverse_lerp(origin.z,target.z,p.z),0.,1.)
	p.y=lerpf(origin.y,target.y,f)+sin(PI*f)*.31
	p.y=maxf(p.y,height(p)+1.48)
	if breeze.enabled:
		var w=smoothstep(-16.,-6.,p.z)
		var xmid=-2.2*smoothstep(6.,18.,12.-p.z)
		p.x=clampf(p.x,lerpf(-8.4+3.27*island,xmid-3.02,w),lerpf(8.4-1.4*east,xmid+2.71,w))
		var safe=maxf(height(p)+2.08,height(p+Vector3(1.66,0,0))+1.37)
		safe=maxf(safe,height(p+Vector3(-1.66,0,0))+1.37)
		safe+=smoothstep(1.52,2.67,absf(p.x-xmid))*1.09
		p.y=lerpf(p.y,safe,w)
		breeze.update(dt,p,speed)
	kite.position=p
	kite.rotation=Vector3(-.15+sin(elapsed*3.)*.04,roll*.51,roll+.024*sin(elapsed*2.48))
	if breeze.enabled:
		kite.rotation.x+=smoothstep(-15.,-7.,p.z)*(-.21+.047*sin(elapsed*8.))+.22*sin(PI*clampf((-6.-p.z)/10.,0.,1.))
		kite.rotation.z*=1.-.33*smoothstep(-13.,-6.,p.z)
		kite.rotation.z+=breeze.strength*.042*sin(elapsed*7.)
	if aero.enabled:aero.flight(dt)
	ribbons(dt)
	effects(dt)
	follow()
	if p.z<=target.z:cross_ring(p.distance_to(rings[index].position))

func reset_view(next:String="start"):
	orbit.close()
	aero.disable()
	breeze.clear()
	reset_water()
	practice=false
	mode=next
	flash=0.
	kite.hide()
	for node in tails+boom+rings:node.hide()
	cam.position=v(scene.camera)
	cam.fov=scene.fov
	cam.look_at(focus)
	yaw=cam.rotation.y
	pitch=cam.rotation.x

func roam(dt):
	var d=Vector3(axis(KEY_D,KEY_A),axis(KEY_SPACE,KEY_CTRL),axis(KEY_S,KEY_W))
	slide((cam.basis*d.normalized())*dt*(13. if Input.is_key_pressed(KEY_SHIFT) else 6.))

func axis(plus,minus):
	return int(Input.is_key_pressed(plus))-int(Input.is_key_pressed(minus))

func panel(anchor:Vector2,offset:Vector2,size:int,clr:String,bg:String="#112d3acd")->Label:
	var label=Label.new()
	hud.add_child(label)
	label.anchor_left=anchor.x
	label.anchor_right=anchor.x
	label.anchor_top=anchor.y
	label.anchor_bottom=anchor.y
	label.grow_horizontal=Control.GROW_DIRECTION_BOTH if anchor.x==.5 else (Control.GROW_DIRECTION_BEGIN if anchor.x==1. else Control.GROW_DIRECTION_END)
	label.position=anchor*Vector2(1280,720)+offset
	var f=SystemFont.new()
	f.font_names=["Microsoft YaHei UI","Microsoft YaHei"]
	f.font_weight=600
	label.add_theme_font_override("font",f)
	label.add_theme_font_size_override("font_size",size)
	label.add_theme_color_override("font_color",Color(clr))
	var style=StyleBoxFlat.new()
	style.bg_color=Color(bg)
	style.set_corner_radius_all(19)
	style.content_margin_left=21
	style.content_margin_right=21
	style.content_margin_top=9
	style.content_margin_bottom=9
	label.add_theme_stylebox_override("normal",style)
	label.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
	return label

func make_ui():
	hud=CanvasLayer.new()
	add_child(hud)
	hud.visible=not qa
	title=panel(Vector2.ZERO,Vector2(28,25),20,IVORY)
	title.text="风之山谷    /    逐风纸鸢"
	badge=panel(Vector2(1,0),Vector2(-28,25),18,IVORY)
	tip=panel(Vector2(.5,1),Vector2(0,-68),17,IVORY)
	result=panel(Vector2(.5,1),Vector2(0,-146),26,"#1b4343","#fff5d3f0")
	pulse=panel(Vector2(.5,0),Vector2(0,94),19,"#113831","#ffde88f0")
	meter=panel(Vector2(0,1),Vector2(26,-123),18,"#eafff1","#063e4fe9")
	score_label=panel(Vector2(.5,0),Vector2(0,26),19,IVORY)
	update_ui()

func update_ui():
	title.text="02   /   湖心回旋    ·    进阶" if harbor else "01   /   山谷初飞    ·    入门"
	var flying=mode=="fly"
	var total=5 if practice else rings.size()
	if practice:title.text="03   /   掠水练习    ·    5 环"
	meter.position=Vector2(442,25) if mode=="done" else Vector2(26,597)
	meter.visible=harbor and ((flying and (practice or index in [7,8,9,10,11,12])) or (mode=="done" and (practice or length_wet>.0)))
	var state="按住 Shift  压低" if index>8 else "准备掠水  ·  按住 Shift"
	if dive>.0:state="正在压低" if dip<1. and Input.is_key_pressed(KEY_SHIFT) else "自动回升"
	if contact>.64:state="掠水中   %.2f m"%kite.position.y
	if index>=13:state="掠水达成" if length_wet>=25. and wet_hits>=3 else "掠水记录"
	meter.text="%s      /      %.1f m  ·  水环 %d / 3"%[state,length_wet,wet_hits]
	score_label.visible=flying
	result.visible=mode in ["start","done"]
	pulse.visible=flying and flash>0
	pulse.text=feedback
	pulse.modulate.a=clampf(flash*3.,0.,1.)
	pulse.position.y=92+flash*16
	score_label.text="风环   %d / %d       ·       %d 分       ·       %.1f 秒"%[hits,total,points,elapsed]
	badge.text="最佳   %d 分       ·       M %s"%[high,"开声音" if muted else "静音"]
	if breeze.enabled:
		title.text="01   /   乘风起飞    ·    草浪"
		badge.text="风能   %d %%      ·      %.1f m/s"%[roundi(100.*breeze.energy),speed]
		if breeze.spent:badge.text="顺风 %.1f 秒      ·      %.1f m/s"%[breeze.boost,speed] if breeze.boost>.0 else "已借风     ·     峰值 %.1f m/s"%breeze.peak
	if practice:badge.text="目标  ·  掠水 25 m  +  水环 3 次"
	match mode:
		"start":
			result.text="1  山谷初飞    /    2  湖心回旋    /    3  掠水练习      ·      空格起飞   %d 环"%rings.size()
			tip.text="4  小枫翻飞     E  乘风起飞     A / D  转向     W / S  调速     F  自由飞行     C  巡游     H  隐藏界面"
		"fly":
			tip.text="A / D  调整方向       W / S  加减速       R  重飞       Esc  返回"
			if harbor:tip.text=["沿山谷俯冲","绕过红帆","掠过旅店与木桥","沿北岸回旋","绕过蓝帆","飞向钟楼"][[0,0,0,1,1,2,2,3,3,3,4,4,4,4,5,5][index]]+"      ·      "+tip.text
			if breeze.enabled:
				if index<2:tip.text="A / D  追随金色草浪蓄风      ·      目标 65%      ·      W / S  调速"
				elif breeze.boost>0.:tip.text="顺风加速     ·     A / D  瞄准风环      ·      S  减速"
				elif not breeze.spent and index<6:tip.text="空格  释放风能加速     ·     A / D  瞄准风环" if breeze.energy>=.65 else "蓄风未满 65%     ·     继续追环，或按 R 再试"
			if meter.visible:tip.text="Shift 掠水  ·  放开回升     A / D 转向     W / S 调速     R 重飞"
		"done":
			result.text="%s    ·    %d 分     /     穿环 %d 次     正中 %d 次     %.1f 秒"%["全环达成" if hits==total else "抵达湖岸",points,hits,perfect,elapsed]
			tip.text="1 / 2  选关     3 掠水练习       空格  再飞一次       F  自由飞行       Esc  返回山顶"
		"film":
			tip.text="C  返回山顶       H  隐藏界面"
		"free":
			tip.text="拖动环顾     WASD 移动     空格 / Ctrl 升降     Shift 加速     H 隐藏界面     Esc 返回"

	if mode=="free" and timer-last_contact<.7:
		tip.text="前方有障碍    ·    按住空格升高，或向两侧绕行"
	if aero.enabled:aero.ui()

func make_audio():
	# Two short, locally synthesized sound effects.
	for wind in [true,false]:
		var track=AudioStreamPlayer.new()
		add_child(track)
		var stream=AudioStreamWAV.new()
		stream.mix_rate=22050
		stream.format=AudioStreamWAV.FORMAT_16_BITS
		var count=66150 if wind else 8100
		var pcm=PackedByteArray()
		pcm.resize(count*2)
		var low=0.
		for i in count:
			var t=i/22050.
			low=low*.96+.04*randf_range(-1,1)
			var s=low if wind else .23*sin(3500.*t+2400.*t*t)*exp(-t*13.)*minf(1.,t*120.)
			pcm.encode_s16(i*2,int(32760*s))
		stream.data=pcm
		if wind:
			stream.loop_mode=AudioStreamWAV.LOOP_FORWARD
			stream.loop_end=count
			wind_player=track
		else:ping=track
		track.stream=stream
	if not qa and not verify and not "profile" in flags:wind_player.play()

func game_start():
	if FileAccess.file_exists("res://best.bin"):
		var file=FileAccess.open("res://best.bin",FileAccess.READ)
		if file and file.get_length()==4:high=clampi(file.get_32(),0,1470)
	record[0]=high
	courses.append(track.gates)
	if FileAccess.file_exists("res://harbor.bin"):
		var file=FileAccess.open("res://harbor.bin",FileAccess.READ)
		if file and file.get_length()==4:record[1]=clampi(file.get_32(),0,4080)
	build_kite()
	make_audio()
	make_ui()
	orbit.game=self
	add_child(orbit)
	aero.setup(self)
	select_course(replay)
	if ("pilot" in flags or Engine.has_meta("courier_left")) and not verify:pilot_start()
	if Engine.has_meta("courier_left"):Engine.remove_meta("courier_left")
	if verify:run_checks()

func _input(e):
	if qa or verify or replay or kite==null:return
	if e is InputEventKey and e.pressed and not e.echo and e.keycode==KEY_V and aero.enabled:
		orbit.toggle()
		return
	if orbit.on:
		if e is InputEventKey and e.pressed and not e.echo:
			if e.keycode==KEY_H:
				hud.visible = not hud.visible
			if e.keycode==KEY_ESCAPE:orbit.close()
			if e.keycode==KEY_M:
				muted=not muted
				wind_player.stream_paused=muted
				if muted:
					ping.stop()
					aero.swoosh.stop()
		else:orbit.move_camera(e)
		return
	if e is InputEventKey and e.pressed and not e.echo:
		match e.keycode:
			KEY_1,KEY_2:select_course(e.keycode==KEY_2)
			KEY_3:training()
			KEY_4:pilot_start()
			KEY_5:get_tree().change_scene_to_file.call_deferred("res://courier.tscn")
			KEY_6:get_tree().change_scene_to_file.call_deferred("res://sunny.tscn")
			KEY_E:meadow_start()
			KEY_SPACE:
				if mode in ["start","done","ready"]:fly_start()
				elif aero.enabled:aero.press()
				elif breeze.enabled:breeze.release()
			KEY_R:fly_start()
			KEY_ESCAPE:select_course(harbor)
			KEY_C:
				if mode=="film":reset_view()
				else:
					reset_view("film")
					reel=0.
			KEY_F:
				if mode=="free":reset_view()
				else:reset_view("free")
			KEY_H:
				hud.visible = not hud.visible
			KEY_M:
				muted=not muted
				wind_player.stream_paused=muted
				ping.stop()
				wake.splash_audio.stop()
				breeze.sound.stop()
				aero.swoosh.stop()
	if e is InputEventMouseMotion and mode=="free" and e.button_mask:
		yaw-=e.relative.x*.0035
		pitch=clampf(pitch-e.relative.y*.0035,-1.45,1.45)
		cam.rotation=Vector3(pitch,yaw,0)

func _process(dt):
	if verify:return
	frame+=1
	dt=minf(dt,.05)
	if panda_demo and frame==1 and absf(dt-1./60.)<.00005:demo_scale=2
	var freeze_at=291*demo_scale+1
	if panda_demo and frame==freeze_at:tap(KEY_V)
	if panda_demo and frame==freeze_at+90*demo_scale:tap(KEY_V)
	if orbit.on:
		if panda_demo:orbit.show_pass(float(frame-freeze_at)/(90.*demo_scale-1.))
		orbit.position_camera(dt)
		if panda_demo and frame%demo_scale==0:
			var ix=roundi(float(frame)/demo_scale)
			if ix in [300,310,320,333,350,363,376]:save_frame("orbit"+str(ix))
		return
	timer+=dt
	groups.rotor.rotation.z=-timer*.59
	groups.balloons.position=Vector3(sin(timer*.25)*1.7,sin(timer*.63)*.34,0.)
	grass_shader.set_shader_parameter("player",cam.position)
	wind_player.volume_db=-13.+3.*thrust+4.*smoothstep(0.,.32,breeze.boost) if mode=="fly" else -23.
	if replay and "overture" in flags:
		if frame<=90:
			hud.hide()
			var f=frame/90.
			cam.position=v(scene.camera)+Vector3(1.4*f,1.86*f,-5.42*f)
			cam.look_at(Vector3(-2.3,10.8,-32.))
		elif frame<=220:
			var f=(frame-90)/130.
			cam.position=Vector3(3.34-f*2.4,1.53-f*.34,-13.9-10.8*f)
			cam.look_at(Vector3(-.73,3.52,-30.))
			cam.fov=63.
		elif frame<=325:
			var f=(frame-220)/105.
			cam.position=Vector3(-3.7+f*4.6,7.3+f*4.6,-36.-f*7.)
			cam.look_at(Vector3(-3.,15.9+f*2.,-74.))
			cam.fov=67.
		elif frame==326:
			reset_view()
			hud.show()
		elif frame==374:fly_start()
	elif replay and frame==48:fly_start()
	if panda_demo:
		acro_demo(dt)
	elif live_test:
		live_pilot(dt)
	elif wind_demo:
		if frame==1:test_key(KEY_E)
		if frame==2:test_key(KEY_E,false)
		if mode=="fly":
			if index==2 and kite.position.z< -7.9 and not breeze.spent:
				test_key(KEY_SPACE)
				test_key(KEY_SPACE,false)
			flight(dt,wind_pilot(),0.)
		if frame in [15,32,51,76,94,113,126,149,161,171,180,202,220,270,345,375]:save_frame("wind"+str(frame))
		if frame==390:
			print("Wind demo hits ",hits," score ",points," energy ",breeze.energy," peak speed ",breeze.peak," time ",elapsed)
			get_tree().quit()
	elif water_test:
		if frame==1:
			test_key(KEY_3)
			test_key(KEY_3,false)
			test_key(KEY_SHIFT)
		if mode=="fly":flight(dt,track.automatic_side(index,dx),0.)
		if frame in [32,83,102,123,142,167,189,214,241,278,310]:save_frame("water"+str(frame))
		if frame==326:
			print("Practice: ",hits," gates / ",wet_hits," water gates / ",length_wet," m")
			get_tree().quit()
	elif "kitephoto" in flags:paper_view()
	elif "profile" in flags:profile()
	elif mode=="fly" and not qa:
		if replay:
			flight(dt,track.automatic_side(index,dx),0.)
			if frame==(737 if "overture" in flags else 411):save_frame("route2")
		else:flight(dt,axis(KEY_D,KEY_A),axis(KEY_W,KEY_S))
	if replay and end_frame>0 and frame==end_frame+85:
		print("Replay ",hits," gates ",points," points ",elapsed," seconds")
		get_tree().quit()
	if mode=="ready":aero.preview(dt)
	if mode=="done" and aero.enabled:aero.finish(dt)
	if mode=="free":roam(dt)
	if mode=="film":
		reel+=dt
		tour(reel)
	if mode=="done" and (not wake.points.is_empty() or not wake.drops.is_empty() or not wake.stream.is_empty()):
		wake.step(dt,kite.position,Vector3.FORWARD,0.,0.,0.,0.,false)
	update_air(dt)
	if not qa:gulls.step(dt,kite.position if mode=="fly" else cam.position)
	if flash<=0. and boom[0].visible:
		for node in boom:node.hide()
	if flash>0.:
		flash=maxf(0.,flash-dt)
		for i in boom.size():
			var d=Vector3(cos(i*2.4),sin(i*2.4),0)
			boom[i].position=rings[index-1].position+d*(1.-flash)*(3+i%3)+(track.direction(track.along) if harbor else Vector3.FORWARD)*(1.-flash)*6.
			boom[i].rotation.z=timer*3.+i
			boom[i].scale=Vector3.ONE*maxf(.001,flash*.12)
	update_ui()
	if "hud" in flags:
		if frame==24:
			save_frame("hud")
			fly_start()
		if frame==54:save_frame("first")
		if frame==64:
			for i in 810:
				if mode=="fly":steer_test()
		if frame==95:
			save_frame("finish")
			get_tree().quit()
	if qa:
		if frame==24:
			save_frame("hero")
			fly_start()
			for i in 393:
				steer_test()
				flash=maxf(0.,flash-1./60.)
		if frame==42:
			save_frame("second")
			reset_view("free")
			tour(2.6)
		if frame==58:
			save_frame("cinema")
			tour(11.5)
		if frame==76:
			save_frame("shore")
			tour(20.)
		if frame==94:
			save_frame("mill")
			cam.position=Vector3(-6.,4.91,-32.5)
			cam.look_at(Vector3(-14.,4.4,-44.))
			cam.fov=52.
		if frame==111:
			save_frame("harbor")
			cam.position=Vector3(-20.6,3.75,-35.3)
			cam.look_at(Vector3(-31.,3.18,-44.))
			cam.fov=63.
		if frame==119:
			save_frame("grove")
			cam.position=Vector3(-1.2,10.65,-38.)
			cam.look_at(Vector3(-3.2,16.4,-74.))
			cam.fov=64.
		if frame==137:
			save_frame("falls")
			cam.position=Vector3(1.95,1.23,-21.6)
			cam.look_at(Vector3(-.01,2.76,-29.4))
			for i in 57:gulls.step(1./60.,Vector3(0,6,-26))
		if frame==153:
			save_frame("birds")
			cam.position=Vector3(-.81,1.66,-56.3)
			cam.look_at(Vector3(-4.49,3.6,-66.9))
		if frame==169:
			save_frame("spray")
			get_tree().quit()

# Scripted inputs go through the same Godot input events as manual flight.
func tap(code:int):
	var checking=verify
	verify=false
	test_key(code)
	test_key(code,false)
	verify=checking

func pilot_keys():
	var chase=GATES[index].x-kite.position.x-dx*.13
	var key=KEY_A if chase<-.115 else (KEY_D if chase>.115 else 0)
	if button_held!=key:
		if button_held:test_key(button_held,false)
		if key:test_key(key)
		button_held=key

func let_go():
	if button_held:test_key(button_held,false)
	button_held=0

func live_pilot(dt):
	if frame==2:tap(KEY_4)
	if frame==74:tap(KEY_SPACE)
	if mode=="fly":
		var now=Time.get_ticks_usec()
		if last_draw:real_ticks.append((now-last_draw)*.001)
		last_draw=now
		pilot_keys()
		if index>=2 and index<=5 and aero.ring!=index and aero.eta()<=.57:tap(KEY_SPACE)
		flight(dt,axis(KEY_D,KEY_A),0.)
		if mode=="done":
			let_go()
			real_ticks.sort()
			var real_s=real_ticks.reduce(func(a,b):return a+b,0.)/1000.
			var n=real_ticks.size()
			var record_live={"frames":n,"duration":real_s,"mean_fps":n/real_s,"p50_ms":real_ticks[int(n*.5)],"p95_ms":real_ticks[int(n*.95)],"p99_ms":real_ticks[int(n*.99)],"gates":hits,"score":points,"tricks":aero.wins,"simulation":elapsed}
			var log_file=FileAccess.open("res://qa/livepilot.json",FileAccess.WRITE)
			log_file.store_string(JSON.stringify(record_live,"  "))
			log_file.close()
			print("Live: ",record_live)
			get_tree().quit()

func acro_demo(dt:float):
	var moment=roundi(float(frame)/demo_scale)
	if moment>291:moment-=90
	if frame==1:tap(KEY_4)
	if frame==63*demo_scale+1:tap(KEY_SPACE)
	if mode=="fly":
		pilot_keys()
		if index>=2 and index<=5 and aero.ring!=index and aero.eta()<=.57:
			print("SPACE hoop=",index+1," frame=",frame," eta=",snappedf(aero.eta(),.001))
			tap(KEY_SPACE)
		flight(dt,axis(KEY_D,KEY_A),0.)
		if mode=="done":let_go()
	if frame%demo_scale==0 and moment in [8,32,56,78,98,117,150,176,192,201,211,216,220,223,227,232,235,237,240,249,265,276,289,292,312,323,339,342,363,378,386,412,446,467,492,510]:
		save_frame("panda"+str(moment))
	# Let the movie audio driver flush the last mixer buffer before shutdown.
	if moment>=502:
		wind_player.volume_db=lerpf(-23.,-70.,smoothstep(502.,513.,moment))
	if frame==513*demo_scale:wind_player.stop()
	if frame==609*demo_scale:
		print("Pilot replay hits=",hits," perfect=",perfect," rolls=",aero.spins," upside down=",aero.wins," score=",points," time=",elapsed," min clearance=",aero.clearance)
		get_tree().quit()

func test_panda():
	var original=record.duplicate()
	for variant in ["normal","on_time","late","early","fast","sixty"]:
		tap(KEY_4)
		assert(mode=="ready" and aero.enabled and aero.visible)
		aero.preview(1./30.)
		if variant=="on_time":
			var held_cam=cam.transform
			var held_kite=kite.transform
			tap(KEY_V)
			assert(orbit.on)
			verify=false
			orbit.drag(-210.,-24.)
			var wheel=InputEventMouseButton.new()
			wheel.button_index=MOUSE_BUTTON_WHEEL_UP
			wheel.pressed=true
			Input.parse_input_event(wheel)
			Input.flush_buffered_events()
			verify=true
			orbit.position_camera(.05)
			assert(cam.transform!=held_cam and kite.transform==held_kite and orbit.distance<orbit.initial.z)
			tap(KEY_SPACE)
			assert(mode=="ready")
			tap(KEY_V)
			assert(not orbit.on and cam.transform.is_equal_approx(held_cam))
			print("Orbit freeze, mouse drag, wheel and exact camera restoration passed")
		tap(KEY_SPACE)
		assert(mode=="fly")
		tap(KEY_SPACE)
		assert(aero.spins==0)
		var hz=60. if variant=="sixty" else 30.
		var edge=.57
		if variant=="early":edge=1.05
		if variant=="late":edge=.21
		var near=1000.
		var nick=0
		var min_view=1000.
		var worst=1.
		for i in 1150:
			if mode=="done":break
			pilot_keys()
			if variant!="normal" and index>=2 and index<=5 and aero.ring!=index and aero.eta()<=edge:
				tap(KEY_SPACE)
				tap(KEY_SPACE)
			flight(1./hz,axis(KEY_D,KEY_A),1. if variant=="fast" else 0.)
			update_ui()
			if blocked(cam.position):nick+=1
			near=minf(near,cam.position.y-height(cam.position))
			if aero.turn>0.:
				worst=minf(worst,kite.basis.y.y)
				min_view=minf(min_view,kite.position.distance_to(cam.position))
			assert(aero.rider.global_transform.is_finite() and cam.transform.is_finite())
		let_go()
		var target=4 if variant in ["on_time","fast","sixty"] else 0
		print("Pilot ",variant," gates=",hits," centers=",perfect," attempts=",aero.spins," inverted=",aero.wins," score=",points," time=",snappedf(elapsed,.01)," orientation=",snappedf(worst,.01)," camera hits=",nick," above grass=",snappedf(near,.01)," wing clearance=",snappedf(aero.clearance,.01))
		assert(mode=="done" and hits==7 and aero.wins==target and record==original)
		if variant!="normal":assert(aero.spins==4 and aero.clearance>.38 and worst<-.85 and min_view>2.)
		assert(nick==0 and near>.66)
		for i in 31:aero.finish(1./30.)
		tap(KEY_R)
		assert(mode=="fly" and aero.wins==0 and aero.spins==0 and points==0)
		tap(KEY_ESCAPE)
		assert(mode=="start" and not aero.enabled and not aero.gauge.visible and not kite.visible)
	print("Pilot mode passed. Previous records unchanged.")

func save_frame(id):
	if "noimages" in flags:return
	get_viewport().get_texture().get_image().save_png("res://qa/"+id+".png")

func steer_test():
	var x=GATES[index].x-kite.position.x
	flight(1./60.,clampf((x-dx*.125)*1.4,-1.,1.),0.)

func test_key(key,pressed=true):
	var e=InputEventKey.new()
	e.keycode=key
	e.pressed=pressed
	Input.parse_input_event(e)
	Input.flush_buffered_events()

func test_water():
	var before=record.duplicate()
	for variant in ["off","hold","release","left","right","pulse","full"]:
		verify=false
		test_key(KEY_3)
		test_key(KEY_3,false)
		assert(practice and index==8 and mode=="fly")
		verify=true
		if variant=="full":
			select_course(true)
			fly_start()
		var low=100.
		var min_wing=100.
		var recovered=0.
		var held=false
		for f in 1300:
			if mode=="done":break
			var down=variant!="off"
			if variant=="release":down=track.along<119.
			if variant=="pulse":down=f%60<35
			if held!=down:
				test_key(KEY_SHIFT,down)
				held=down
			var auto=track.automatic_side(index,dx)
			var steer=-1. if variant=="left" else 1. if variant=="right" else auto
			flight(1./30.,steer,1. if variant in ["left","right"] else 0.)
			low=minf(low,kite.position.y)
			for sign_x in [-1,1]:
				min_wing=minf(min_wing,kite.to_global(sail(1.,.98,sign_x)).y)
			if track.along>124. and track.along<130.:recovered=kite.position.y
		test_key(KEY_SHIFT,false)
		print("Water ",variant," hits=",hits," wet gates=",wet_hits," distance=",snappedf(length_wet,.01)," low=",snappedf(low,.01)," clearance=",snappedf(min_wing,.01)," particles=",wake.generated," wake=",wake.max_trail," streaks=",wake.max_wind)
		assert(min_wing>.0 and mode=="done")
		if variant=="off":assert(hits==5 and low>3. and wake.generated==0 and wake.max_trail==0)
		if variant in ["hold","full"]:
			assert(hits==(16 if variant=="full" else 5) and wet_hits==3 and length_wet>25.)
			assert(low<.9 and wake.max_drops>25 and wake.max_trail>16 and wake.max_wind>4)
		if variant=="release":assert(recovered>3. and wet_hits==1)
		assert(before==record)
	select_course(false)
	assert(not practice and not harbor and wake.points.is_empty() and wake.drops.is_empty())

func test_wind():
	var original=record.duplicate()
	var baseline=0.
	for variant in ["charge","boost","idle","left","right"]:
		verify=false
		test_key(KEY_E)
		test_key(KEY_E,false)
		verify=true
		assert(breeze.enabled and mode=="fly" and not harbor)
		breeze.release()
		assert(not breeze.spent)
		var min_clear=20.
		var overlaps=0
		var min_eye=20.
		var min_pt=Vector3.ZERO
		var max_slope=0.
		for i in 600:
			if mode=="done":break
			if variant!="charge" and index==2 and kite.position.z< -7.9 and not breeze.spent:
				verify=false
				test_key(KEY_SPACE)
				test_key(KEY_SPACE,false)
				verify=true
			var steer=wind_pilot()
			if variant in ["left","right","idle"]:steer=-1. if variant=="left" else (1. if variant=="right" else 0.)
			var previous=kite.position
			flight(1./30.,steer,1. if variant in ["left","right"] else 0.)
			max_slope=maxf(max_slope,absf(kite.position.y-previous.y))
			min_eye=minf(min_eye,cam.position.y-height(cam.position))
			if blocked(cam.position):overlaps+=1
			if kite.position.z<-16.:continue
			for k in [-1.,-.5,0.,.5,1.]:
				var pt=kite.to_global(Vector3(1.66*k,.122,.173))
				if pt.y-height(pt)<min_clear:
					min_clear=pt.y-height(pt)
					min_pt=pt
				if blocked(pt):overlaps+=1
			for j in range(1,11):
				var check=cam.position.lerp(kite.position,j*.09)
				if blocked(check) or check.y<height(check):overlaps+=1
		print("Meadow ",variant," hits=",hits," centers=",perfect," energy=",snappedf(breeze.energy,.01)," boost=",breeze.spent," speed=",breeze.peak," time=",snappedf(elapsed,.01)," contacts=",overlaps," clearance=",snappedf(min_clear,.01)," near=",min_pt," maxDY=",snappedf(max_slope,.01)," eye=",snappedf(min_eye,.01)," leaves=",breeze.picked)
		assert(record==original and mode=="done")
		assert(overlaps==0 and min_clear>.48 and min_eye>1. and max_slope<.85)
		if variant=="charge":
			baseline=elapsed
			assert(hits==7 and not breeze.spent)
		if variant=="boost":
			assert(hits==7 and breeze.spent and elapsed<baseline-.75 and breeze.peak>9. and breeze.picked>300)
		if variant in ["idle","left","right"]:assert(not breeze.spent and breeze.energy<.65)
		breeze.release()
		assert(breeze.boost==0.)
	select_course(false)
	assert(not breeze.enabled and not breeze.spent and breeze.leaves.is_empty())
	
func wind_pilot():
	var wanted=breeze.center(kite.position.z-1.08) if index<2 else GATES[index].x
	return clampf((wanted-kite.position.x-dx*.13)*1.6,-1.,1.)

func run_checks():
	verify=false
	test_key(KEY_SPACE)
	test_key(KEY_SPACE,false)
	assert(mode=="fly")
	verify=true
	var held=0
	for i in 1000:
		if mode=="done":break
		var x=GATES[index].x-kite.position.x-dx*.125
		var next=KEY_A if x<-.1 else (KEY_D if x>.1 else 0)
		if next!=held:
			if held:test_key(held,false)
			held=next
			if held:test_key(held)
		flight(1./60.,axis(KEY_D,KEY_A),axis(KEY_W,KEY_S))
	if held:test_key(held,false)
	print("Piloted: ",hits," hits, ",perfect," centers, ",points," points, ",elapsed," seconds.")
	assert(mode=="done" and hits==7)
	fly_start()
	for i in 1300:
		if mode=="done":break
		flight(1./60.,0.,-1.)
	print("No steering: ",hits," hits.")
	assert(hits<7 and mode=="done")
	verify=false
	test_key(KEY_F)
	test_key(KEY_F,false)
	assert(mode=="free")
	assert(blocked(Vector3(-13,5,-44)))
	assert(blocked(Vector3(-4,1,-32)))
	assert(blocked(Vector3(-22.6,2,-43)))
	assert(blocked(Vector3(11,17,-3)))
	cam.position=Vector3(-4,2,-29)
	slide(Vector3(0,0,-6))
	print("Stopped at ",cam.position.z)
	assert(absf(cam.position.z+31.048)<.1 and not blocked(cam.position))
	slide(Vector3(0,6,0))
	slide(Vector3(0,0,-4))
	assert(cam.position.z< -34.)
	print("Harbor: collision and overflight passed, ",scene.obstacles.size()," proxies")
	reset_view("free")
	var start=cam.position
	test_key(KEY_W)
	roam(.03)
	test_key(KEY_W,false)
	assert(cam.position.distance_to(start)>.03)
	test_key(KEY_ESCAPE)
	test_key(KEY_ESCAPE,false)
	verify=true
	assert(mode=="start" and not kite.visible)
	for dir in [-1.,1.]:
		fly_start()
		for i in 665:
			if mode=="done":break
			flight(1./60.,dir,1.)
			assert(not blocked(cam.position))
		assert(mode=="done")
	print("Flight checks passed")
	verify=false
	test_key(KEY_2)
	test_key(KEY_2,false)
	assert(harbor and rings.size()==16)
	test_key(KEY_SPACE)
	test_key(KEY_SPACE,false)
	verify=true
	route_checks=true
	var held2=0
	for variant in [0,1,-1,2]:
		fly_start()
		for i in 1600:
			if mode=="done":break
			var steer=track.automatic_side(index,dx) if variant==0 else clampi(variant,-1,1) if variant!=2 else 0
			var wanted=KEY_D if steer>0 else (KEY_A if steer<0 else 0)
			if wanted!=held2:
				if held2:test_key(held2,false)
				held2=wanted
				if held2:test_key(held2)
			flight(1./30.,axis(KEY_D,KEY_A),0. if variant==0 else 1.)
			if variant==0:gulls.step(1./30.,kite.position)
		print("Harbor run ",variant," gates ",hits," centers ",perfect," score ",points," time ",elapsed," lifts ",camera_lifts)
		if variant==0:assert(hits==16 and mode=="done")
	if held2:test_key(held2,false)
	print("Wildlife takeoffs: ",gulls.launches)
	assert(gulls.launches>=7)
	for i in 320:gulls.step(1./30.,Vector3.ZERO)
	for f in gulls.flock:assert(f[3]<0.)
	test_water()
	test_wind()
	test_panda()
	print("All routes tested.")
	get_tree().quit()


var mirror:SubViewport
var reflected:Camera3D
var lake_mat:ShaderMaterial
var air:ShaderMaterial
var birds=[]
var sun_dir=Vector3(-.065,.25,-1.).normalized()

func make_air():
	mirror=SubViewport.new()
	mirror.size=Vector2i(512,288)
	mirror.render_target_update_mode=SubViewport.UPDATE_ALWAYS
	add_child(mirror)
	reflected=Camera3D.new()
	mirror.add_child(reflected)
	reflected.cull_mask=5
	cam.cull_mask=3
	reflected.far=300.
	reflected.current=true
	lake_mat.set_shader_parameter("reflection",mirror.get_texture())
	var layer=CanvasLayer.new()
	layer.layer=0
	add_child(layer)
	var wash=ColorRect.new()
	wash.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	wash.mouse_filter=Control.MOUSE_FILTER_IGNORE
	layer.add_child(wash)
	air=shader("air")
	wash.material=air
	for i in 16:
		var bird=Node3D.new()
		root.add_child(bird)
		var s=1.12+.3*sin(i*7.18)
		for side in [-1,1]:
			var arm=Node3D.new()
			bird.add_child(arm)
			part(arm,mesh_type("sphere"),"#211f31",Vector3(.32*side,0,0),Vector3(.77,.105,.23))
			var tip=part(arm,mesh_type("sphere"),"#211f31",Vector3(.83*side,-.064,.11),Vector3(.55,.076,.16))
			tip.rotation.z=-side*.29
			tip.rotation.y=-side*.38
		bird.scale=Vector3.ONE*s
		birds.append(bird)

func update_air(_dt):
	for i in birds.size():
		var bird=birds[i]
		var t=timer+i*3.78
		bird.position=Vector3(-7.+(i-8)*1.72+10.*sin(timer*.19),28.9+1.84*sin(i*4.28)+.75*sin(t*.6),-35.-abs(i-8)*1.79+sin(t)*1.8)
		bird.rotation.y=-.45+.63*sin(timer*.27)
		bird.rotation.z=.18*sin(t*1.13)
		bird.get_child(0).rotation.z=-.24-.38*sin(t*4.9)
		bird.get_child(1).rotation.z= .24+.38*sin(t*4.9)
	var point=cam.position+sun_dir*100.
	air.set_shader_parameter("sun_pos",cam.unproject_position(point)/get_viewport().get_visible_rect().size)
	air.set_shader_parameter("intensity",smoothstep(.26,.87,-cam.basis.z.dot(sun_dir)))
	var flip=Vector3(1,-1,1)
	reflected.fov=cam.fov
	reflected.position=cam.position*flip
	reflected.look_at(reflected.position-cam.basis.z*flip,-cam.basis.y*flip)

var reel=0.
func tour(t):
	var segment=fmod(t,24.)
	var f=fmod(segment,8.)/8.
	if segment<8.:
		cam.position=Vector3(-3.+3.*f,21.2,16.-11.*f)
		cam.look_at(Vector3(3.,16.,-21.))
		cam.fov=58.
	elif segment<16.:
		cam.position=Vector3(7.-6.*f,2.25+.83*f,-20.-5.*f)
		cam.look_at(Vector3(-5.,6.8,-51.))
		cam.fov=53.
	else:
		cam.position=Vector3(-1.+6.*f,18.+2.*f,9.-6.*f)
		cam.look_at(Vector3(11.,19.,-3.))
		cam.fov=56.

var grid={}
var last_contact=-4.

func build_harbor():
	var mesh=ImmediateMesh.new()
	mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
	for tri in scene.sails:
		var a=v(tri[0])
		var b=v(tri[1])
		var c=v(tri[2])
		mesh.surface_set_normal((c-a).cross(b-a).normalized())
		mesh.surface_set_color(Color(tri[3]).srgb_to_linear())
		mesh.surface_set_uv(Vector2(tri[4] if tri.size()>4 else -1.,0.))
		for pt in [a,b,c]:mesh.surface_add_vertex(pt)
	mesh.surface_end()
	var m=MeshInstance3D.new()
	root.add_child(m)
	m.mesh=mesh
	m.material_override=shader("cliff")
	for item in scene.obstacles:
		var box=AABB(v(item),Vector3(item[3],item[4],item[5])).grow(.21)
		for x in range(floori(box.position.x/4.),1+floori(box.end.x/4.)):
			for z in range(floori(box.position.z/4.),1+floori(box.end.z/4.)):
				var key=Vector2i(x,z)
				if not grid.has(key):grid[key]=[]
				grid[key].append(box)

func blocked(pt):
	var key=Vector2i(floori(pt.x/4.),floori(pt.z/4.))
	for box in grid.get(key,[]):
		if box.has_point(pt):return true
	return false

func slide(step):
	var p=cam.position
	var count=maxi(1,ceili(step.length()/.095))
	for n in count:
		for axis_id in [1,0,2]:
			if abs(step[axis_id])<.00001:continue
			var trial=p
			trial[axis_id]+=step[axis_id]/count
			trial.x=clampf(trial.x,-66,66)
			trial.z=clampf(trial.z,-94,33)
			trial.y=clampf(trial.y,height(trial)+.85,51.)
			if blocked(trial):
				last_contact=timer
				continue
			p=trial
	cam.position=p

var track=preload("res://river.gd").new()
var harbor=false
var courses=[GATES]
var record=[0,0]
var distance_to_gate=0.
var replay="replay" in flags
var end_frame=0
var route_checks=false
var camera_lifts=0

func select_course(second:bool):
	if rings.size()>0:
		reset_view()
		for r in rings:r.free()
		rings.clear()
	harbor=second
	high=record[int(harbor)]
	build_gates()
	reset_view()
	if harbor:
		cam.position=Vector3(-6.,5.5,-30.6)
		cam.look_at(Vector3(-16.,4.1,-44.))
		cam.fov=56.

func route_camera(h=.765):
	var s=track.along
	var turn=track.bank(s)
	var face=track.direction(s)
	var side=track.right(s)
	var p=track.course_at(s)+side*track.lane
	p.y=lerpf(p.y,h,dive)
	face.y*=1.-dive
	face=face.normalized()
	kite.position=p
	kite.basis=Basis.looking_at(face,Vector3.UP)*Basis.from_euler(Vector3(-.146+.036*sin(elapsed*3.7)+dive*.075,.019*sin(elapsed*2.17),roll+.024*sin(elapsed*2.48)))
	var behind=5.74+.24*thrust+dive*1.97
	var eye=track.course_at(s-behind)+track.right(s-behind)*track.lane*.59
	eye.y=p.y+2.23+dive*1.63+.085*sin(elapsed*2.44)+maxf(0.,-face.y)*3.9
	eye.y=maxf(eye.y,height(eye)+1.3)
	if blocked(eye):
		camera_lifts+=1
		while blocked(eye) and eye.y<45.:eye.y+=.15
	cam.position=eye
	var aim=track.course_at(s+2.34)+side*(track.lane*.78)+Vector3.UP*1.3
	aim.y=lerpf(aim.y,p.y-.51,dive)
	cam.look_at(aim)
	cam.rotation.z=-turn*.117+.008*sin(elapsed*2.31)
	cam.fov=63.+thrust*3.
	if route_checks:
		for d in [-1.,-.5,0.,.5,1.]:
			var wing=kite.to_global(Vector3(d*1.64,.19,.21))
			assert(not blocked(wing) and wing.y>height(wing))
		for j in range(1,11):
			assert(not blocked(eye.lerp(p,j*.09)))

func harbor_flight(dt,side,gas):
	elapsed+=dt
	thrust=move_toward(thrust,gas,dt*2.65)
	speed=track.SPEED+thrust*1.54
	var old=track.along
	track.along+=speed*dt
	dx=move_toward(dx,side*4.25,dt*18.)
	var old_lane=track.lane
	track.lane=clampf(track.lane+dx*dt,-2.58,2.58)
	roll=lerpf(roll,clampf(-dx*.091+track.bank(track.along),-.61,.61),dt*5.75)
	route_camera(sink(dt))
	ribbons(dt)
	effects(dt)
	distance_to_gate=track.distances[index]-track.along
	if distance_to_gate<=0:
		var fraction=clampf((track.distances[index]-old)/(track.along-old),0.,1.)
		var miss=absf(lerpf(old_lane,track.lane,fraction)-track.goal(index))
		if contact>.64:
			wet_total+=1
			if miss<=track.RADIUS:wet_hits+=1
		cross_ring(miss)
		if contact>.64 and miss<=track.RADIUS:feedback="掠水穿环    ·    "+feedback
		if mode=="done" and replay:end_frame=frame

var sample_times=[]
var prev_tick=0
func profile():
	if frame==3:
		select_course(true)
		fly_start()
		for i in 362:flight(1./30.,track.automatic_side(index,dx),0.)
		flash=0.
		for n in boom:n.hide()
		update_ui()
	if frame==15:save_frame("route2")
	if frame>=54:
		var tick=Time.get_ticks_usec()
		if prev_tick:sample_times.append((tick-prev_tick)/1000.)
		prev_tick=tick
	if frame==204:
		sample_times.sort()
		var data={"avg_fps":150000./sample_times.reduce(func(a,b):return a+b,0.),"p95_ms":sample_times[142],"draw_calls":Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME),"triangles":Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME),"vram_mib":Performance.get_monitor(Performance.RENDER_VIDEO_MEM_USED)/1048576.}
		print(data)
		var f=FileAccess.open("res://qa/"+flags[-1]+".json",FileAccess.WRITE)
		f.store_string(JSON.stringify(data,"  "))
		get_tree().quit()

func paper_view():
	if frame==2:
		select_course(true)
		fly_start()
		hud.visible=false
	if frame>=3:
		flight(1./30.,track.automatic_side(index,dx),0.)
		var target=kite.position
		cam.position=target+Vector3(.62,2.74,2.54)
		cam.look_at(target+Vector3.BACK*.095)
		cam.fov=38.
		for ring in rings:ring.hide()
	if frame==34:
		save_frame("kite")
		get_tree().quit()
