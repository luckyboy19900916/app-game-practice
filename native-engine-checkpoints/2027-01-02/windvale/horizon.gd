extends Node3D
# The distant shoreline is also drawn in the mirror. Its undersides are closed
# at the two bridgeheads to keep the reflection continuous right up to shore.
var road
var cam:Camera3D
var reflected:=Camera3D.new()
var mirror:=SubViewport.new()
var sun:=DirectionalLight3D.new()
var env:=Environment.new()
var lake:=MeshInstance3D.new()
var random:=RandomNumberGenerator.new()
var shapes:=SurfaceTool.new()
var forest=preload("res://woodland.gd").new()

func build(track,eye:Camera3D):
	road=track
	cam=eye
	random.seed=141035
	env.background_mode=Environment.BG_SKY
	env.reflected_light_source=Environment.REFLECTION_SOURCE_DISABLED
	env.sky=Sky.new()
	var sky_mat:=ShaderMaterial.new()
	sky_mat.shader=load("res://alpine.gdshader")
	env.sky.sky_material=sky_mat
	env.sky.process_mode=Sky.PROCESS_MODE_REALTIME
	env.fog_enabled=true
	env.fog_mode=Environment.FOG_MODE_DEPTH
	env.fog_depth_begin=25.
	env.fog_depth_end=295.
	env.fog_density=.67
	env.fog_depth_curve=1.21
	env.fog_light_color=Color("#a2c4da")
	env.fog_sky_affect=0.
	env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color=Color("#c2d6f6")
	env.ambient_light_energy=.57
	env.ssao_enabled=true
	env.ssao_radius=.73
	env.ssao_intensity=2.58
	env.tonemap_mode=Environment.TONE_MAPPER_FILMIC
	env.tonemap_exposure=1.15
	env.adjustment_enabled=true
	env.adjustment_contrast=1.089
	env.adjustment_saturation=1.12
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
	sun.shadow_opacity=.87
	sun.shadow_blur=1.48
	sun.shadow_bias=.065
	sun.shadow_normal_bias=1.27
	var fill:=DirectionalLight3D.new()
	add_child(fill)
	fill.position=Vector3(4,6,8)
	fill.look_at(Vector3.ZERO)
	fill.light_energy=.34
	fill.light_color=Color("#fff1d8")
	shapes.begin(Mesh.PRIMITIVE_TRIANGLES)
	add_child(forest)
	forest.prepare()
	for side in [-1,1]:
		skirts(side)
		crescent(side)
	var cliffs:=preload("res://bluffs.gd").new()
	add_child(cliffs)
	cliffs.build(road)
	for s in [-16.,320.]:
		var prev:Vector3=road.bank(s,-46.)
		for i in range(-91,45):
			var next:Vector3=road.bank(s,i*.5)
			quad(prev,next,Vector3(next.x,-1.,next.z),Vector3(prev.x,-1.,prev.z),Color("#827468"))
			prev=next
	for j in range(3):
		var prev=[]
		for ix in range(-160,163,2):
			var row=[]
			for step in 16:
				var z:=334.+step*3.+j*31.
				var high:float=2.5+sin(ix*.084+j*4.)*5.+cos(ix*.186)*2.3+16.*j+3.6*sin(ix*.157+step*.7)
				var yy:float=-3.+(18.+high+random.randf_range(-1.8,1.8))*sin(PI*step/15.)
				row.append(Vector3(ix,yy,-z))
				if j==0 and step<8 and yy>.1:forest.plant(row.back())
				if prev and step:
					quad(prev[step-1],prev[step],row[step],row[step-1],color_at(yy,j+1))
			prev=row
	forest.finish()
	for st in [shapes]:
		st.generate_normals()
		var block:=MeshInstance3D.new()
		block.mesh=st.commit()
		var m:=StandardMaterial3D.new()
		m.vertex_color_use_as_albedo=true
		m.vertex_color_is_srgb=true
		m.cull_mode=BaseMaterial3D.CULL_DISABLED
		m.roughness=1.
		block.material_override=m
		block.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(block)
	surface()

func quad(a:Vector3,b:Vector3,c:Vector3,d:Vector3,tint:Color):
	shapes.set_color(tint)
	if (c-a).cross(b-a).y>0.:
		for p in [a,b,c,a,c,d]:shapes.add_vertex(p)
	else:
		for p in [a,c,b,a,d,c]:shapes.add_vertex(p)

func color_at(y:float,j:int)->Color:
	var k:=random.randf_range(-1.35,1.35)+y
	var c:=Color("#234440") if j==0 else Color("#497075")
	if k<1.9:c=Color("#555544")
	if k>19.:c=Color("#617986")
	if k>35.:c=Color("#687a95")
	if k>42.:c=Color("#b2c8d7")
	if k>48.:c=Color("#fcf5ec")
	return c.lightened(random.randf_range(0.,.09)).darkened(random.randf_range(0.,.14))

func skirts(side):
	for n in range(-32,640):
		var s:=n*.5
		if s>=139.0 and s<179.0:continue
		var a:Vector3=road.bank(s,22. if side>0 else -46.)
		var b:Vector3=road.bank(s+.5,22. if side>0 else -46.)
		quad(a,b,Vector3(b.x+side*9.,-1.7,b.z),Vector3(a.x+side*9.,-1.7,a.z),Color("#779063"))

func crescent(side):
	for j in 3:
		var prev=[]
		for n in range(-102,411,3):
			var row=[]
			for k in 17:
				var u:=k/16.
				var x:float=side*(52.+43.*j+u*57.+7.*sin(n*.055)+4.*cos(n*.126))
				var h:float=18.+j*15.+12.*cos(n*.037-.623*j)+5.*sin(n*.1+j*3.)+4.1*cos(.222*n+u)
				var y:float=-3.+maxf(7.,h+random.randf_range(-1.73,1.73)*(j+1))*pow(sin(PI*u) if u<1. else 0.,1.4)
				var p:=Vector3(x,y,-n+random.randf_range(-.8,.8))
				row.append(p)
				if k and prev:quad(prev[k-1],prev[k],p,row[k-1],color_at(y,j))
				if j==0 and y>-.74 and y<23. and k<10:
					for z in 3:forest.plant(p+Vector3(random.randf_range(-1.,1.),0.,random.randf_range(-1.55,1.55)))
			prev=row

func surface():
	mirror.size=Vector2i(448,252)
	mirror.render_target_update_mode=SubViewport.UPDATE_ALWAYS
	add_child(mirror)
	mirror.add_child(reflected)
	reflected.cull_mask=1
	reflected.far=298.
	reflected.current=true
	add_child(lake)
	lake.layers=2
	var plane:=PlaneMesh.new()
	plane.size=Vector2(410,640)
	lake.mesh=plane
	lake.position=Vector3(0,0,-144)
	lake.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var mat:=ShaderMaterial.new()
	mat.shader=load("res://turquoise.gdshader")
	var tex:=Image.create(96,337,false,Image.FORMAT_RF)
	tex.fill(Color(-1.,0,0))
	for k in 337:
		var s:=k-16.
		if s>139. and s<179.:continue
		for i in 96:
			var l:float=i-48.-road.center_x(s)
			if l>22. or l< -46.:continue
			tex.set_pixel(i,k,Color(road.bank(s,l).y,0,0))
	mat.set_shader_parameter("shores",ImageTexture.create_from_image(tex))
	mat.set_shader_parameter("lake_view",mirror.get_texture())
	lake.material_override=mat

func reflect():
	var flip:=Vector3(1,-1,1)
	reflected.fov=cam.fov
	reflected.position=cam.position*flip
	reflected.look_at(reflected.position-cam.basis.z*flip,-cam.basis.y*flip)
