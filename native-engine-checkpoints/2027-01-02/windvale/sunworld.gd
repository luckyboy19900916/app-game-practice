extends Node3D
var road
var amber:=false
var mix_level:=0.
var cam:Camera3D
var fill:=DirectionalLight3D.new()
var lens:=CameraAttributesPractical.new()
var portrait:=false
var reflected:=Camera3D.new()
var mirror:=SubViewport.new()
var sun:=DirectionalLight3D.new()
var env:=Environment.new()
var lake:=MeshInstance3D.new()
var random:=RandomNumberGenerator.new()
var land=ShaderMaterial.new()
var tex:=Image.create(193,761,false,Image.FORMAT_RF)
var flora=preload("res://hedge.gd").new()
var forest=preload("res://forest_summer.gd").new()

func build(track,eye:Camera3D):
	road=track
	cam=eye
	cam.attributes=lens
	random.seed=141035
	env.background_mode=Environment.BG_SKY
	env.reflected_light_source=Environment.REFLECTION_SOURCE_DISABLED
	env.sky=Sky.new()
	var sky_mat:=ShaderMaterial.new()
	sky_mat.shader=load("res://summer.gdshader")
	land.shader=load("res://clay.gdshader")
	land.set_shader_parameter("post_route",road.post_way)
	var bits=PackedByteArray()
	bits.resize(256*256*4)
	for i in 256*256:bits.encode_u32(i*4,random.randi())
	var grain=Image.create_from_data(256,256,false,Image.FORMAT_RGBA8,bits)
	grain.generate_mipmaps()
	var grain_tex:=ImageTexture.create_from_image(grain)
	land.set_shader_parameter("grain",grain_tex)
	sky_mat.set_shader_parameter("grain",grain_tex)
	env.sky.sky_material=sky_mat
	env.sky.process_mode=Sky.PROCESS_MODE_REALTIME
	env.fog_enabled=true
	env.fog_mode=Environment.FOG_MODE_DEPTH
	env.fog_depth_begin=41.
	env.fog_depth_end=484.
	env.fog_density=.61
	env.fog_depth_curve=1.05
	env.fog_light_color=Color("#a7c4d6")
	env.fog_sky_affect=0.
	env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color=Color("#c2d6f6")
	env.ambient_light_energy=.54
	env.ssao_enabled=true
	env.ssao_radius=.89
	env.ssao_intensity=2.58
	env.tonemap_mode=Environment.TONE_MAPPER_FILMIC
	env.tonemap_exposure=1.095
	env.adjustment_enabled=true
	env.adjustment_contrast=1.073
	env.adjustment_saturation=.978
	env.tonemap_white=5.
	var world=WorldEnvironment.new()
	add_child(world)
	world.environment=env
	add_child(sun)
	sun.position=Vector3(-65,61,-44)
	sun.look_at(Vector3.ZERO)
	sun.light_energy=1.76
	sun.light_color=Color("#ffe4ba")
	sun.shadow_enabled=true
	sun.directional_shadow_max_distance=62.
	sun.shadow_opacity=.94
	sun.shadow_blur=1.48
	sun.shadow_bias=.065
	sun.shadow_normal_bias=1.27
	add_child(fill)
	fill.position=Vector3(4,6,8)
	fill.look_at(Vector3.ZERO)
	fill.light_energy=.34
	fill.light_color=Color("#fff1d8")
	add_child(forest)
	forest.prepare()
	tex.fill(Color(-1.9,0,0))
	for i in range(-32,728,40):lay(i,i+40)
	for side in [-1.,1.]:
		for i in range(-12,724):
			for k in 3:
				var s=i+random.randf_range(-.68,.68)
				var l=road.widening(s)+random.randf_range(17.4,73.)
				if l<27. and not road.plantable(s,side*l):continue
				var p=road.bank(s,side*l)
				if p.y>1. and (l>30. or sin(s*.19+l*.09)>.58):
					forest.plant(p)

	forest.finish()
	add_child(flora)
	flora.build(road)
	surface()

func lay(a,b):
	var pos=PackedVector3Array()
	var normal=PackedVector3Array()
	var uv=PackedVector2Array()
	var idx=PackedInt32Array()
	var levels=[]
	for i in range(-92,93,2):
		if abs(i)>34:levels.append(float(i))
	for i in range(-34,35):
		if abs(i)>20:levels.append(float(i))
	for i in range(-40,41):levels.append(float(i)*.5)
	levels.sort()
	var count=levels.size()
	var rows=roundi((b-a)*2)+1
	for i in rows:
		var s=a+i*.5
		for j in count:
			var l=levels[j]
			var p=road.bank(s,l)
			pos.append(p)
			uv.append(Vector2(l,s))
			if fmod(s,1.)==0. and j:
				var before=pos[pos.size()-2]
				for xx in range(maxi(-96,ceili(before.x)),mini(97,ceili(p.x))):
					var h=lerpf(before.y,p.y,(xx-before.x)/(p.x-before.x))-.48
					tex.set_pixel(xx+96,int(s)+32,Color(h,0.,0.))
			if i and j:
				var k=i*count+j
				idx.append_array(PackedInt32Array([k-count-1,k-1,k,k,k-count,k-count-1]))
	for i in rows:
		for j in count:
			var k=i*count+j
			var dx=pos[k+1 if j<count-1 else k]-pos[k-1 if j else k]
			var dz=pos[k+count] if i+1<rows else road.bank(b+.5,levels[j])
			dz-=pos[k-count] if i else road.bank(a-.5,levels[j])
			normal.append(dx.cross(dz).normalized())
	var arrays=[]
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX]=pos
	arrays[Mesh.ARRAY_NORMAL]=normal
	arrays[Mesh.ARRAY_TEX_UV]=uv
	arrays[Mesh.ARRAY_INDEX]=idx
	var geo=ArrayMesh.new()
	geo.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	var strip=MeshInstance3D.new()
	strip.mesh=geo
	strip.material_override=land
	strip.name="Clay_%d"%int(a)
	strip.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(strip)

func surface():
	mirror.size=Vector2i(448,252)
	mirror.render_target_update_mode=SubViewport.UPDATE_ALWAYS
	add_child(mirror)
	mirror.add_child(reflected)
	reflected.cull_mask=1
	reflected.far=224.
	reflected.current=true
	add_child(lake)
	lake.layers=2
	var plane:=PlaneMesh.new()
	plane.size=Vector2(177,740)
	lake.mesh=plane
	lake.position=Vector3(0,.48,-338)
	lake.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var mat:=ShaderMaterial.new()
	mat.shader=load("res://merelake.gdshader")
	mat.set_shader_parameter("shores",ImageTexture.create_from_image(tex))
	mat.set_shader_parameter("lake_view",mirror.get_texture())
	lake.material_override=mat

func shift(dt:float,photo:bool,distance:float,scene):
	var target=1. if amber else 0.
	if mix_level!=target:
		mix_level=move_toward(mix_level,target,dt*.85)
		var u=smoothstep(0.,1.,mix_level)
		env.sky.sky_material.set_shader_parameter("evening",u)
		lake.material_override.set_shader_parameter("evening",u)
		if scene:scene.mat.set_shader_parameter("evening",u)
		env.fog_light_color=Color("#a7c4d6").lerp(Color("#e0846e"),u)
		env.ambient_light_color=Color("#c2d6f6").lerp(Color("#877fa8"),u)
		env.ambient_light_energy=lerpf(.54,.63,u)
		env.tonemap_exposure=lerpf(1.095,1.21,u)
		sun.position=Vector3(-65,61,-44).lerp(Vector3(25.,20.,-90.),u)
		sun.look_at(Vector3.ZERO)
		land.set_shader_parameter("ground_sun",Vector2(sun.position.x,sun.position.z)/sun.position.y)
		sun.light_color=Color("#ffe4ba").lerp(Color("#ffad5f"),u)
		sun.light_energy=lerpf(1.76,2.12,u)
		fill.light_color=Color("#fff1d8").lerp(Color("#f4bb9f"),u)
		fill.light_energy=lerpf(.34,.315,u)
	lens.dof_blur_far_enabled=photo and portrait
	lens.dof_blur_near_enabled=photo and portrait
	if photo and portrait:
		lens.dof_blur_far_distance=distance+.86
		lens.dof_blur_far_transition=4.6
		lens.dof_blur_near_distance=maxf(.06,distance-.92)
		lens.dof_blur_near_transition=.93
		lens.dof_blur_amount=.095

func reflect():
	var at=-cam.position.z
	var near_water=at<248. or (at>257. and at<386.) or (at>420. and at<603.)
	mirror.render_target_update_mode=SubViewport.UPDATE_ALWAYS if near_water else SubViewport.UPDATE_DISABLED
	var flip:=Vector3(1,-1,1)
	reflected.fov=cam.fov
	reflected.position=cam.position*flip+Vector3.UP*.96
	reflected.look_at(reflected.position-cam.basis.z*flip,-cam.basis.y*flip)
