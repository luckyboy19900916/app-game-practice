extends Node3D
## Civilian waystation for the independent bedtime flight; no external assets.
const N_RINGS:int=34
const GAP:float=7.
const CLEAR_RADIUS:float=6.8
const DARK_START:int=20
const DARK_COUNT:int=8
const METAL_SHADER:Shader=preload("res://assets/environment/oxidized_hull.gdshader")
const GLASS_SHADER:Shader=preload("res://assets/environment/observation_glass.gdshader")
const SKY_SHADER:Shader=preload("res://assets/environment/quiet_orbit_sky.gdshader")
const PLANET_SHADER:Shader=preload("res://assets/environment/blue_world.gdshader")
const HALO_SHADER:Shader=preload("res://assets/environment/world_atmosphere.gdshader")
const LAMP_CODE="""
shader_type spatial;
render_mode unshaded,cull_disabled;
uniform float power=1.;
void fragment(){ALBEDO=COLOR.rgb*(.020+2.16*power);}
"""
var chamber_root:Node3D
var world_env:WorldEnvironment
var fill:DirectionalLight3D
var rim:DirectionalLight3D
var planet:MeshInstance3D
var planet_mat:ShaderMaterial
var glass_mat:ShaderMaterial
var metal_mat:ShaderMaterial
var public_lamp_mat:ShaderMaterial
var dark_materials:Array[ShaderMaterial]=[]
var dark_lamps:Array[MeshInstance3D]=[]
var dark_values:PackedFloat32Array=[]
var light_pool:Array[OmniLight3D]=[]
var active_restored_count:=0
var time_prev:=0.
var clock:=0.
var rng:=RandomNumberGenerator.new()
var palette:Array[Color]=[]
var metal_faces:=0
var glass_faces:=0
var min_visible_radius:=99.
var room_outside:=0.
var dynamic_darkness:=1.

func _ready()->void:
	rng.seed=35161920
	palette=[Color("#467673").srgb_to_linear(),Color("#346060").srgb_to_linear(),Color("#588684").srgb_to_linear(),Color("#345358").srgb_to_linear(),Color("#65898a").srgb_to_linear(),Color("#848576").srgb_to_linear(),Color("#735746").srgb_to_linear()]
	_build_lighting()
	_build_universe()
	_build_station()
	_build_light_pool()
	animate(0.,0.,0,0.,0.,false)

func _new_mat(shader:Shader)->ShaderMaterial:
	var m:=ShaderMaterial.new();m.shader=shader
	return m

func _from_code(code:String)->ShaderMaterial:
	var sh:=Shader.new();sh.code=code
	return _new_mat(sh)

func _directional(tint:Color,energy:float,at:Vector3)->DirectionalLight3D:
	var light:=DirectionalLight3D.new()
	add_child(light)
	light.position=at;light.look_at(Vector3.ZERO)
	light.light_color=tint;light.light_energy=energy
	light.shadow_enabled=false
	return light

func _build_lighting()->void:
	var env:=Environment.new()
	env.background_mode=Environment.BG_SKY
	env.sky=Sky.new();env.sky.radiance_size=Sky.RADIANCE_SIZE_128
	env.sky.process_mode=Sky.PROCESS_MODE_QUALITY
	env.sky.sky_material=_new_mat(SKY_SHADER)
	env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color=Color("#8cbbb7")
	env.ambient_light_energy=.53
	env.reflected_light_source=Environment.REFLECTION_SOURCE_SKY
	env.tonemap_mode=Environment.TONE_MAPPER_ACES
	env.tonemap_exposure=1.1
	env.glow_enabled=true;env.glow_intensity=.72;env.glow_strength=.92
	env.glow_bloom=.012;env.glow_hdr_threshold=1.05;env.glow_hdr_scale=1.50
	env.fog_enabled=true;env.fog_mode=Environment.FOG_MODE_DEPTH
	env.fog_light_color=Color("#112833")
	env.fog_depth_begin=27.
	env.fog_depth_end=128.
	env.fog_density=.41
	env.fog_sky_affect=0.
	world_env=WorldEnvironment.new()
	world_env.name="FlightLightAndDepth"
	world_env.environment=env
	add_child(world_env)
	fill=_directional(Color("#b1d0e2"),.91,Vector3(24.,16.,12.))
	rim=_directional(Color("#77afa5"),.68,Vector3(-14.,8.,-11.))

func _build_universe()->void:
	var sphere:=SphereMesh.new()
	sphere.radius=245.;sphere.height=490.
	sphere.radial_segments=96;sphere.rings=48
	planet=MeshInstance3D.new();planet.name="DistantBlueGreenPlanet"
	planet.mesh=sphere
	planet.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	# A physical sphere, not a camera decal. The angle and size change as the
	# ship travels from the station to the house outside it.
	planet.position=Vector3(305.,-205.,-1300.)
	planet.rotation=Vector3(.12,-.37,.19)
	planet_mat=_new_mat(PLANET_SHADER)
	planet.material_override=planet_mat
	add_child(planet)
	var shell:=SphereMesh.new()
	shell.radius=250.;shell.height=500.
	shell.radial_segments=80;shell.rings=42
	var halo:=MeshInstance3D.new();halo.name="PlanetAtmosphereLimb"
	halo.mesh=shell;halo.position=planet.position
	halo.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	halo.material_override=_new_mat(HALO_SHADER)
	add_child(halo)

func _pos(theta:float,radius:float,z:float)->Vector3:
	return Vector3(cos(theta)*radius,sin(theta)*radius,z)

func _v(st:SurfaceTool,p:Vector3,tint:Color)->void:
	st.set_color(tint)
	st.add_vertex(p)
	min_visible_radius=minf(min_visible_radius,Vector2(p.x,p.y).length())

func _triangle(st:SurfaceTool,a:Vector3,b:Vector3,c:Vector3,tint:Color)->void:
	_v(st,a,tint);_v(st,b,tint);_v(st,c,tint)

func _quad(st:SurfaceTool,a:Vector3,b:Vector3,c:Vector3,d:Vector3,tint:Color)->void:
	_triangle(st,a,b,c,tint);_triangle(st,b,d,c,tint)

func _arc(st:SurfaceTool,theta0:float,theta1:float,r0:float,r1:float,z:float,width:float,tint:Color,bevel:float=.06)->void:
	# Chamfered curved machined cross-section, with real radial and axial depth.
	var b:=minf(bevel,minf((r1-r0)*.35,width*.29))
	var f:=z+width*.5;var back:=z-width*.5
	var profile:Array[Vector2]=[
		Vector2(r0+b,f),Vector2(r1-b,f),Vector2(r1,f-b),Vector2(r1,back+b),
		Vector2(r1-b,back),Vector2(r0+b,back),Vector2(r0,back+b),Vector2(r0,f-b)]
	var count:=maxi(1,ceili(absf(theta1-theta0)/.075))
	var rings:Array[PackedVector3Array]=[]
	for j in range(count+1):
		var a:=lerpf(theta0,theta1,float(j)/count)
		var q:=PackedVector3Array()
		for xy in profile:q.append(_pos(a,xy.x,xy.y))
		rings.append(q)
	for j in range(count):
		for k in range(profile.size()):
			var next:=(k+1)%profile.size()
			var c:=tint*(1.07 if k==0 else 1.14 if k%2==1 else .84 if k==6 else .92)
			c.a=1.
			_quad(st,rings[j][k],rings[j+1][k],rings[j][next],rings[j+1][next],c)
	# Closed end faces. Curvature is real geometry, not texture-only panels.
	for j in [0,count]:
		var center:=_pos(theta0 if j==0 else theta1,(r0+r1)*.5,z)
		for k in range(profile.size()):
			var next:=(k+1)%profile.size()
			if j==0:
				_triangle(st,rings[j][k],center,rings[j][next],tint*.80)
			else:
				_triangle(st,rings[j][next],center,rings[j][k],tint*.80)

func _beam(st:SurfaceTool,a:Vector3,b:Vector3,u_world:Vector3,width:float,depth:float,tint:Color)->void:
	var axis:=b-a
	if axis.length()<.002:return
	axis=axis.normalized()
	var across:=axis.cross(u_world).normalized()
	if across.length_squared()<.01:across=axis.cross(Vector3.UP).normalized()
	if across.length_squared()<.01:across=Vector3.RIGHT
	var radial:=across.cross(axis).normalized()
	across*=width*.5;radial*=depth*.5
	var p:=[a-across-radial,a+across-radial,a+across+radial,a-across+radial]
	var q:=[b-across-radial,b+across-radial,b+across+radial,b-across+radial]
	for i in range(4):
		var j:=(i+1)%4
		var c:=tint*(1.08 if i==0 else .86 if i==2 else .96)
		c.a=1.
		_quad(st,p[i],p[j],q[i],q[j],c)
	_quad(st,p[0],p[1],p[3],p[2],tint*.92)
	_quad(st,q[2],q[1],q[3],q[0],tint*.87)

func _sheet(st:SurfaceTool,a0:float,a1:float,r:float,z0:float,z1:float)->void:
	var n:=maxi(1,ceili(absf(a1-a0)/.10))
	for i in range(n):
		var a:=lerpf(a0,a1,float(i)/n);var b:=lerpf(a0,a1,float(i+1)/n)
		_quad(st,_pos(a,r,z0),_pos(b,r,z0),_pos(a,r,z1),_pos(b,r,z1),Color.WHITE)

func _ring_is_open(index:int,theta:float)->bool:
	var a:=wrapf(theta,-PI,PI)
	if index<=1 or index==8:return false
	if index%4==0 and index<28:return false
	# Broad observation aperture facing the planet. Secondary open strips
	# reveal stars opposite it. Exit frames progressively become spacious.
	var upper:=1.08+.12*sin(float(index)*.75)
	var lower:=-.71+.08*cos(float(index)*.53)
	if index>=28:
		upper=1.38;lower=-.96
	if a>lower and a<upper:return true
	if index%3==2 and absf(a)>2.64:return true
	if index>=30 and a>1.88 and a<2.44:return true
	return false

func _frame_color(index:int,sector:int)->Color:
	var pick:=palette[(sector*3+index*11)%5]
	if index%4==0 or index==8:
		pick=palette[2].lerp(palette[5],.24)
	if sector%7==0:
		pick=pick.lerp(palette[5],.24)
	if index>=18 and index<=27:
		pick=pick.lerp(palette[3],.28)
	if index>=28:
		pick=pick.lerp(palette[5],.23)
	return pick

func _mesh(st:SurfaceTool,material:Material,label:String,parent:Node3D,shadow:bool=false,count_kind:int=0)->MeshInstance3D:
	st.index();st.generate_normals()
	var node:=MeshInstance3D.new()
	node.name=label;node.mesh=st.commit();node.material_override=material
	node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_ON if shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(node)
	if node.mesh and node.mesh.get_surface_count()>0:
		var a:Array=node.mesh.surface_get_arrays(0)
		var indices:PackedInt32Array=a[Mesh.ARRAY_INDEX]
		var tris:int=roundi(indices.size()/3.0) if indices.size()>0 else roundi(a[Mesh.ARRAY_VERTEX].size()/3.0)
		if count_kind==1:metal_faces+=tris
		elif count_kind==2:glass_faces+=tris
	return node
func _ring_shell(st:SurfaceTool,lamp:SurfaceTool,index:int)->void:
	var z:=-float(index)*GAP
	var big:=index%4==0 or index==8 or index==33
	var sectors:=30 if big else 28
	var inner:=6.96 if big else 7.16
	var outer:=8.32 if big else 7.97
	var depth:=1.64 if big else .98
	if index>=30:depth*=.90
	var dark:=Color("#263f46").srgb_to_linear()
	var brass:=Color("#86664e").srgb_to_linear()
	var warm:=Color(1.,.62,.28)
	var blue:=Color(.25,.93,.82)
	for k in range(sectors):
		var center:=TAU*(float(k)+.5)/sectors
		if _ring_is_open(index,center):continue
		var step:=TAU/sectors
		var a:=center-step*.47
		var b:=center+step*.47
		var c:=_frame_color(index,k)
		_arc(st,a,b,inner,outer,z,depth,c,.13 if big else .095)
		# The ring is assembled from individual machined panels with an inset
		# dark gasket and two narrower chamfered lip bands.
		_arc(st,a+.014,b-.014,inner-.044,inner+.059,z,depth*.53,c.lerp(dark,.55),.022)
		_arc(st,a,b,inner-.094,inner+.14,z+depth*.49,.112,c.lerp(palette[4],.42),.035)
		_arc(st,a,b,inner-.072,inner+.12,z-depth*.49,.093,c.lerp(dark,.30),.028)
		if big:
			_arc(st,a,b,outer+.06,outer+.37,z,.72,c.lerp(palette[3],.42),.065)
			if k%3==0:_arc(st,a+.035,b-.035,outer-.12,outer+.06,z+depth*.42,.20,brass,.055)
		if (k+index)%2==0:
			var l_theta:=center+(.018 if k%3==0 else -.017)
			var span:=step*(.30 if big else .22)
			_arc(st,l_theta-span,l_theta+span,inner-.126,inner-.051,z+depth*.43,.16,dark,.029)
			var glow_color:Color=warm if (k+index)%4!=1 else blue
			if index>=28:glow_color=warm.lerp(Color(1.,.78,.46),.35)
			_arc(lamp,l_theta-span*.89,l_theta+span*.89,inner-.143,inner-.070,z+depth*.448,.105,glow_color,.021)
		if k%3==0 or big:
			for bolt_a in [a+.041,b-.041]:
				var rr:=outer-.21 if big else outer-.17
				var p:=_pos(bolt_a,rr,z+depth*.5+.012)
				_beam(st,p,p+Vector3(0.,0.,.082),Vector3(cos(bolt_a),sin(bolt_a),0.),.098,.115,c.lerp(brass,.46))
				if big:
					var q:=_pos(bolt_a,inner+.30,z+depth*.5+.007)
					_beam(st,q,q+Vector3(0.,0.,.072),Vector3(cos(bolt_a),sin(bolt_a),0.),.073,.09,c.lerp(dark,.38))
		# Secondary warm/cool indicator window on the four major bulkheads, not
		# a full neon circle. Solid amber housing frames small readable lights.
		if big and k%5==2:
			var rr:=inner+.27
			_arc(st,a+.021,b-.021,rr,rr+.23,z+depth*.51,.10,dark,.023)
			_arc(lamp,a+.05,b-.05,rr+.044,rr+.184,z+depth*.575,.061,blue if index<28 else warm,.014)

func _link_bay(st:SurfaceTool,glass:SurfaceTool,lamp:SurfaceTool,index:int)->bool:
	if index>=N_RINGS-1:return false
	var z:=-float(index)*GAP
	var dark:=Color("#28434a").srgb_to_linear()
	var pale:=Color("#648386").srgb_to_linear()
	var copper:=Color("#795e49").srgb_to_linear()
	var has_glass:=false
	# Six long flanking girders run down the station shaft; they are intentionally
	# not a grid of square hoops. Their angle rhythm stays coherent through bays.
	for j in range(10):
		var a:=TAU*(float(j)+.5)/10.
		if _ring_is_open(index,a) or _ring_is_open(index+1,a):continue
		var rail_r:=8.17+(0.15 if index%4==0 else 0.)
		var radial:=Vector3(cos(a),sin(a),0.)
		_beam(st,_pos(a,rail_r,z-.38),_pos(a,rail_r,z-GAP+.38),radial,.38,.48,dark)
		_beam(st,_pos(a+.025,rail_r+.19,z-.54),_pos(a+.025,rail_r+.19,z-GAP+.54),radial,.09,.11,pale)
		if (j+index)%3==0:
			# Asymmetric diagonal struts are outboard of the flight corridor.
			var next_a:=a+TAU/10.
			if not _ring_is_open(index,next_a) and not _ring_is_open(index+1,next_a):
				_beam(st,_pos(a,8.39,z-.90),_pos(next_a,8.39,z-GAP+.91),radial,.19,.27,dark.lerp(pale,.2))
		if index%3==1 and j%3==2:
			var at:=_pos(a,8.68,z-3.1)
			var begin:=at+Vector3(0.,0.,1.14)
			var end:=at-Vector3(0.,0.,1.14)
			_beam(st,begin,end,radial,1.05,.84,pale.lerp(dark,.30))
			_beam(st,begin+radial*.44,end+radial*.44,radial,.82,.11,copper)
	# Curved longitudinal wall bays: only a fraction of circumference, leaving
	# actual deep open sections for planet and stars.
	for a in [-1.56,1.67,2.88]:
		if _ring_is_open(index,a) or _ring_is_open(index+1,a):continue
		var span:=.26+.08*sin(float(index)*1.31+a)
		var first:float=float(a)-span
		var last:float=float(a)+span
		var c:=_frame_color(index,roundi(a*10.+17.))
		var ar:=7.91+.10*sin(float(index)+a)
		_arc(st,first,last,ar,ar+.34,z-3.50,4.42,c,.12)
		_arc(st,first+.018,last-.018,ar-.08,ar+.035,z-3.50,3.76,c.lerp(dark,.42),.055)
		# Embedded housing ribs avoid a single flat unbroken slab.
		for offset in [-1.42,1.42]:
			_arc(st,first,last,ar-.12,ar+.085,z-3.50+offset,.12,pale,.037)
		if index<DARK_START or index>=DARK_START+DARK_COUNT:
			var c_lamp:=Color(.14,.67,.60) if index<28 else Color(.95,.53,.23)
			_arc(lamp,a-.055,a+.055,ar-.135,ar-.073,z-3.50,.52,c_lamp,.026)
	# A few true observation bays shaped like wide curved glass, with visible
	# structural edges and open space in between. Planet remains visible through.
	if index>2 and index<30 and index%4 in [1,2] and _ring_is_open(index,.3):
		var a0:=-.36+.13*sin(float(index))
		var a1:=.87+.09*cos(float(index)*.83)
		var z0:=z-1.03;var z1:=z-GAP+1.18
		var rr:=8.29
		_sheet(glass,a0+.025,a1-.025,rr,z0-.075,z1+.075)
		has_glass=true
		_arc(st,a0,a1,rr-.06,rr+.115,z0,.17,pale,.026)
		_arc(st,a0,a1,rr-.06,rr+.115,z1,.17,pale,.026)
		for a in [a0,a0+.43*(a1-a0),a1]:
			var radial:=Vector3(cos(a),sin(a),0.)
			_beam(st,_pos(a,rr,z0),_pos(a,rr,z1),radial,.095,.13,pale)
	var zc:=z-3.5
	if index in [1,5,12,17,29,32]:
		# Small outboard civilian communications/storage housings, silhouette
		# only; the central navigable corridor remains empty.
		var a:=2.08 if index%2==0 else -2.46
		var rad:=Vector3(cos(a),sin(a),0.)
		_beam(st,_pos(a,8.75,zc+.72),_pos(a,8.75,zc-.72),rad,1.15,.79,pale.lerp(copper,.19))
		_arc(st,a-.072,a+.072,8.25,8.43,zc,.55,dark,.08)
	return has_glass

func _build_station()->void:
	metal_mat=_new_mat(METAL_SHADER)
	glass_mat=_new_mat(GLASS_SHADER)
	public_lamp_mat=_from_code(LAMP_CODE)
	chamber_root=Node3D.new();chamber_root.name="LongCivilianOrbitWaystation"
	add_child(chamber_root)
	dark_values.resize(DARK_COUNT);dark_values.fill(0.)
	# Spatially split meshes permit the engine to cull past chambers naturally.
	for begin in range(0,N_RINGS,4):
		var chunk:=Node3D.new();chunk.name="ChamberBlock_%02d"%begin
		chamber_root.add_child(chunk)
		var hull:=SurfaceTool.new();hull.begin(Mesh.PRIMITIVE_TRIANGLES)
		var glass:=SurfaceTool.new();glass.begin(Mesh.PRIMITIVE_TRIANGLES)
		var static_lamps:=SurfaceTool.new();static_lamps.begin(Mesh.PRIMITIVE_TRIANGLES)
		var glazed:=false
		var has_static:=false
		for index in range(begin,mini(begin+4,N_RINGS)):
			if index>=DARK_START and index<DARK_START+DARK_COUNT:
				var lamp:=SurfaceTool.new();lamp.begin(Mesh.PRIMITIVE_TRIANGLES)
				_ring_shell(hull,lamp,index)
				var mat:=_from_code(LAMP_CODE);mat.set_shader_parameter("power",0.)
				var node:=_mesh(lamp,mat,"BlackoutRingLamp_%02d"%index,chunk)
				dark_lamps.append(node);dark_materials.append(mat)
			else:
				_ring_shell(hull,static_lamps,index)
				has_static=true
			glazed=_link_bay(hull,glass,static_lamps,index) or glazed
		_mesh(hull,metal_mat,"MachinedArcPanelsAndFramework",chunk,false,1)
		if glazed:_mesh(glass,glass_mat,"TransparentObservationBay",chunk,false,2)
		if has_static:_mesh(static_lamps,public_lamp_mat,"NavigationWarmAndCoolEmitters",chunk)
	# Four subtle numbered faceplates make scale legible without HUD clutter.
	for index in [0,4,8,12,16,28,32]:
		var l:=Label3D.new();l.name="StationBayNumber_%02d"%index
		l.text="WAY %02d"%(index+1)
		l.font_size=38;l.pixel_size=.0085
		l.modulate=Color("#aeb9ae").srgb_to_linear()
		l.outline_size=0;l.no_depth_test=false
		l.position=_pos(2.44,7.82,-float(index)*GAP+.89)
		l.rotation.z=-.70
		chamber_root.add_child(l)

func _build_light_pool()->void:
	# Real warm/cool light pools follow the nearest civil navigation fixtures.
	# Only nearby fixtures are active, keeping native Forward+ cost bounded even
	# though all 34 rings have geometrically modeled emitters.
	for j in range(8):
		var light:=OmniLight3D.new()
		light.name="NearbyStationFixture_%d"%j
		light.shadow_enabled=false
		light.omni_range=11.5
		light.omni_attenuation=1.60
		light.light_specular=.28
		add_child(light)
		light_pool.append(light)

func _pool_update(distance:float,night:float)->void:
	var near_idx:=roundi(distance/GAP)
	for j in range(light_pool.size()):
		var offset:=floori(float(j)/2.)-1
		var r:=near_idx+int(offset)
		var light:=light_pool[j]
		if r<0 or r>=N_RINGS:
			light.visible=false
			continue
		light.visible=true
		var restore:=1.
		if r>=DARK_START and r<DARK_START+DARK_COUNT:
			restore=dark_values[r-DARK_START]
		var a:=.97 if j%2==0 else 3.95
		if _ring_is_open(r,a):
			a=1.72 if j%2==0 else 4.33
		light.position=_pos(a,6.19,-float(r)*GAP+.31)
		light.light_color=Color("#ffd99d") if j%2==0 else Color("#7ee1d3")
		var fade:=1.-smoothstep(3.4,23.,absf(float(r)*GAP-distance))
		light.light_energy=2.70*restore*fade*(1.-night*.28)
		light.visible=light.light_energy>.006

func animate(t:float,distance:float,restored_count:int,headlight:float,night:float,reduced:bool=false)->void:
	if metal_mat==null:return
	var dt:=clampf(t-time_prev,0.,.15)
	var reset:=t<time_prev-.08 or restored_count<active_restored_count
	if reset:clock=t
	time_prev=t
	clock+=dt*(.30 if reduced else 1.)
	active_restored_count=clampi(restored_count,0,DARK_COUNT)
	var light_total:=0.
	for i in range(DARK_COUNT):
		var target:=1. if i<active_restored_count else 0.
		if reset:dark_values[i]=target
		else:dark_values[i]=move_toward(dark_values[i],target,dt*2.35)
		dark_materials[i].set_shader_parameter("power",dark_values[i])
		light_total+=dark_values[i]
	var dark_band:=smoothstep(DARK_START*GAP-27.,DARK_START*GAP-5.,distance)*(1.-smoothstep((DARK_START+DARK_COUNT)*GAP+5.,(DARK_START+DARK_COUNT)*GAP+23.,distance))
	dynamic_darkness=1.-dark_band*(1.-light_total/DARK_COUNT)*.83
	room_outside=smoothstep(221.,244.,distance)
	var ambient:=lerpf(.13,.53,dynamic_darkness)
	world_env.environment.ambient_light_energy=lerpf(ambient,.43,room_outside)*(1.-night*.26)
	fill.light_energy=lerpf(.28,.91,dynamic_darkness)*(1.-night*.18)
	rim.light_energy=lerpf(.22,.68,dynamic_darkness)*(1.-night*.15)
	world_env.environment.fog_density=lerpf(.41,.021,room_outside)
	world_env.environment.fog_enabled=room_outside<.995
	world_env.environment.fog_light_color=Color("#112833").lerp(Color("#0d1826"),dark_band*(1.-dynamic_darkness))
	glass_mat.set_shader_parameter("brightness",dynamic_darkness)
	metal_mat.set_shader_parameter("night_k",dynamic_darkness)
	planet_mat.set_shader_parameter("clock",clock)
	_pool_update(distance,night)
	# Headlight is physically mounted by the main scene. Its value intentionally
	# cannot light an unrestored ring; only restored_count from real crossing can.

func get_dark_lit_count()->int:
	var lit:=0
	for energy in dark_values:
		if energy>.98:lit+=1
	return lit

func get_environment_state()->Dictionary:
	return {"rings":N_RINGS,"spacing":GAP,"minimum_vertex_radius":min_visible_radius,"metal_triangles":metal_faces,"glass_triangles":glass_faces,"dark_count":DARK_COUNT,"restored_requested":active_restored_count,"dark_lit":get_dark_lit_count(),"dark_powers":Array(dark_values),"dynamic_darkness":dynamic_darkness,"outside_open":room_outside}
