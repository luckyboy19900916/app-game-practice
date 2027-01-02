extends Node3D
## Procedural lighting and seascape. No reference assets or external dependencies.

var sea_mat: ShaderMaterial
var sky_mat: ShaderMaterial
var rain_mat: ShaderMaterial
var rain_mesh: MultiMeshInstance3D
var mist_layers: Array[MeshInstance3D] = []
var mist_mats: Array[ShaderMaterial] = []
var world_env: WorldEnvironment
var key_light: DirectionalLight3D
var rim_light: DirectionalLight3D
var flash_light: DirectionalLight3D
var storm := 1.0
var heart := 0.9
var last_time := 0.0
var heart_pos := Vector3(0.0, 4.0, -3.5)
var guide_target := Vector3(-5.0,0.4,-9.0)
var guide_amount := 0.0
var moon_reveal := 0.0
var guide_mist: MeshInstance3D
var guide_mist_mat: ShaderMaterial

const WATER_V4: Shader = preload("res://assets/environment/tidal_water.gdshader")
const SKY_V4: Shader = preload("res://assets/environment/maritime_sky.gdshader")
const WATER_LAYER := 1 << 19
var mirror_view: SubViewport
var mirror_camera: Camera3D
var mirror_frame := 0
var mirror_stress := 0.0
var mirror_suspended := false
var wake_heading := Vector2.UP
var wake_power := 0.0
var tide_clock := 0.0
var weather_motion := 1.0
var dock_factor := 1.0
const DOCK_WATER := Vector2(-3.2,1.4)
var sky_cache := Vector4(-10.,-10.,-10.,-10.)

func _make_planar() -> void:
	if DisplayServer.get_name() == "headless" or OS.get_cmdline_user_args().has("--no-sea-reflection"):
		return
	mirror_view = SubViewport.new()
	mirror_view.name = "TideReflection"
	mirror_view.size = Vector2i(384,216)
	mirror_view.render_target_update_mode = SubViewport.UPDATE_DISABLED
	mirror_view.transparent_bg = false
	mirror_view.msaa_3d = Viewport.MSAA_DISABLED
	mirror_view.positional_shadow_atlas_size = 0
	mirror_view.gui_disable_input = true
	mirror_view.world_3d = get_world_3d()
	add_child(mirror_view)
	mirror_camera = Camera3D.new()
	mirror_camera.name = "ReflectedCamera"
	mirror_camera.cull_mask = ((1 << 20)-1) & ~WATER_LAYER
	mirror_view.add_child(mirror_camera)
	mirror_camera.make_current()
	sea_mat.set_shader_parameter("planar_color", mirror_view.get_texture())

func _process(delta: float) -> void:
	if not is_instance_valid(mirror_camera):
		return
	var vp: Viewport = get_viewport()
	var cam: Camera3D = vp.get_camera_3d()
	if not is_instance_valid(cam) or cam == mirror_camera:
		return
	mirror_frame += 1
	# The lowest preset never pays for a second view. On sustained long frames
	# disable the optional reflection for this session; water and story still work.
	if mirror_frame > 120:
		mirror_stress = clampf(mirror_stress+(1.0 if delta > .031 else -.16),0.,30.)
		if mirror_stress > 20.:
			mirror_suspended = true
	if vp.scaling_3d_scale < .85 or mirror_suspended:
		mirror_view.render_target_update_mode = SubViewport.UPDATE_DISABLED
		sea_mat.set_shader_parameter("planar_amount",0.)
		return
	sea_mat.set_shader_parameter("planar_amount",1.)
	if (mirror_frame-1) % (3 if vp.scaling_3d_scale > .98 else 4) != 0:
		return
	var size := vp.get_visible_rect().size
	var w := 384 if vp.scaling_3d_scale > .98 else 288
	var output_size := Vector2i(w,clampi(roundi(w*size.y/maxf(1.,size.x)),100,440))
	if mirror_view.size != output_size:
		mirror_view.size = output_size
	mirror_camera.keep_aspect = cam.keep_aspect
	mirror_camera.fov = cam.fov
	mirror_camera.near = cam.near
	mirror_camera.far = minf(cam.far,155.)
	mirror_camera.cull_mask = cam.cull_mask & ~WATER_LAYER
	var tr := cam.global_transform.orthonormalized()
	var reflect_plane := Vector3(1.,-1.,1.)
	var mirror_basis := Basis(-tr.basis.x*reflect_plane, tr.basis.y*reflect_plane, tr.basis.z*reflect_plane)
	mirror_camera.global_transform = Transform3D(mirror_basis,tr.origin*reflect_plane)
	mirror_view.render_target_update_mode = SubViewport.UPDATE_ONCE

const GUIDE_MIST_CODE = """
shader_type spatial;
render_mode unshaded,blend_add,cull_disabled,depth_draw_never,fog_disabled;
uniform float strength = 0.0;
uniform float clock = 0.0;
void fragment(){
	float mid=UV.x*2.-1.;
	float middle=exp(-4.6*mid*mid)*(1.-smoothstep(.72,1.,abs(mid)));
	float ends=smoothstep(0.,.07,UV.y)*(1.-smoothstep(.85,1.,UV.y));
	float breath=.84+.16*sin(clock*1.46+UV.y*11.);
	ALBEDO=vec3(.95,.48,.14);
	float drift=.86+.14*sin(UV.y*16.-clock*.27+mid*2.);
	ALPHA=strength*middle*ends*breath*drift*.12;
}
"""

const RAIN_CODE = """
shader_type spatial;
render_mode unshaded,blend_mix,cull_disabled,depth_draw_never,fog_disabled,world_vertex_coords;
uniform float clock=0.;
uniform float strength=1.;
uniform float lightning=0.;
varying float fade;
varying float iridescence;
float rand1(float k){return fract(sin(k*127.01)*43758.5453);}
void vertex(){
 float base_y=MODEL_MATRIX[3].y;
 float seed=rand1(float(INSTANCE_ID)+1.);
 float speed=11.4+4.6*seed;
 float y=mod(base_y-clock*speed,18.);
 float gust=.87+.13*sin(base_y*.64+clock*.47+seed*2.);
 // Slant and displacement point in the same wind direction as the breakers;
 // wraps occur only above/below the lens and are faded out.
 VERTEX.y+=y-base_y;
 VERTEX.xz+=vec2(-.35,-.175)*(y-base_y)*gust;
 float d=distance(CAMERA_POSITION_WORLD,VERTEX);
 float near=smoothstep(2.8,5.5,d);
 float far=1.-smoothstep(19.,40.,d);
 fade=near*far*smoothstep(.12,.65,y)*(1.-smoothstep(16.8,18.,y));
 float sheet=.63+.37*sin(MODEL_MATRIX[3].x*.25+MODEL_MATRIX[3].z*.19-clock*.82);
 fade*=sheet;
 iridescence=seed;
}
void fragment(){
 float taper=pow(max(0.,1.-abs(2.*UV.y-1.)),.66);
 float edge=1.-smoothstep(.18,.50,abs(UV.x-.5));
 ALBEDO=mix(vec3(.22,.34,.48),vec3(.36,.48,.61),iridescence)+lightning*.11;
 ALPHA=fade*strength*(.12+.12*iridescence)*taper*edge;
}
"""

const WIND_MIST_CODE = """
shader_type spatial;
render_mode unshaded,blend_mix,cull_disabled,depth_draw_never,fog_disabled;
uniform float clock=0.;
uniform float storm=1.;
uniform float flash=0.;
uniform float amplitude=.2;
uniform vec4 tint: source_color=vec4(.38,.50,.66,1.);
varying vec3 world_p;
float hs(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float ns(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.)),f.x),f.y);
}
void vertex(){world_p=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
 vec2 drift=vec2(world_p.x*.12+world_p.z*.039-clock*.23,world_p.y*.48-world_p.z*.032);
 float large=ns(drift+vec2(4.3,7.));
 float creases=ns(drift*vec2(1.9,2.6)+vec2(-clock*.07,3.1));
 float lace=ns(drift*vec2(4.8,2.9)+vec2(clock*.017,2.));
 float core=smoothstep(.27,.69,large*.55+creases*.30+lace*.15);
 float profile=exp(-pow((world_p.y-.66-.88*large)/(1.10+large*.53),2.));
 float bottom=smoothstep(-.35,.20,world_p.y);
 float lateral=smoothstep(.0,.095,UV.x)*(1.-smoothstep(.905,1.,UV.x));
 float edge=smoothstep(.03,.15,UV.y)*(1.-smoothstep(.83,.99,UV.y));
 float near=smoothstep(14.,23.,distance(CAMERA_POSITION_WORLD,world_p));
 ALBEDO=tint.rgb+vec3(.09,.14,.20)*flash;
 ALPHA=amplitude*storm*profile*core*near*edge*lateral*bottom;
}
"""

func build_wind_mist() -> void:
	# Three low physical air layers behind the characters. Only tiny transparent
	# ribbons; no screen overlay, framebuffer reads or global volumetric compute.
	var shared := shader_material(WIND_MIST_CODE)
	for layer in [
		[Vector3(-1.,1.86,-17.5),Vector2(66.,4.8),.35,Color("#5b7497")],
		[Vector3(-8.,2.04,-36.),Vector2(111.,5.4),.51,Color("#697f99")],
		[Vector3(4.,2.54,-67.),Vector2(176.,6.8),.57,Color("#748aa3")]
	]:
		var q:=QuadMesh.new()
		q.size=layer[1]
		var ribbon:=MeshInstance3D.new()
		ribbon.name="StormMistDepth_%d"%mist_layers.size()
		ribbon.mesh=q
		ribbon.position=layer[0]
		ribbon.layers=WATER_LAYER
		ribbon.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		var mat:=shared.duplicate() as ShaderMaterial
		mat.set_shader_parameter("amplitude",layer[2])
		mat.set_shader_parameter("tint",layer[3])
		ribbon.material_override=mat
		mist_layers.append(ribbon)
		mist_mats.append(mat)
		add_child(ribbon)

func _ready() -> void:
	build_atmosphere()
	build_sea()
	build_guide_mist()
	build_islands()
	build_wind_mist()
	build_rain()
	animate(0.0, 0)
	call_deferred("_make_planar")

func shader_material(source: String) -> ShaderMaterial:
	var material := ShaderMaterial.new()
	var sh := Shader.new()
	sh.code = source
	material.shader = sh
	return material

func build_atmosphere() -> void:
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = Sky.new()
	env.sky.process_mode = Sky.PROCESS_MODE_INCREMENTAL
	env.sky.radiance_size = Sky.RADIANCE_SIZE_64
	sky_mat = ShaderMaterial.new()
	sky_mat.shader = SKY_V4
	env.sky.sky_material = sky_mat
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("#92a3ba")
	env.ambient_light_energy = 0.29
	env.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED
	env.fog_enabled = true
	env.fog_mode = Environment.FOG_MODE_DEPTH
	env.fog_depth_begin = 21.0
	env.fog_depth_end = 105.0
	env.fog_density = 0.43
	env.fog_light_color = Color("#213346")
	env.fog_sky_affect = 0.0
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.0
	world_env = WorldEnvironment.new()
	world_env.environment = env
	add_child(world_env)
	key_light = directional(Color("#d4d9dd"), 0.71, Vector3(8.0,12.2,7.0))
	rim_light = directional(Color("#93b8db"), 1.06, Vector3(-8.0,12.0,-13.5))
	flash_light = directional(Color("#c1d9ff"), 0.0, Vector3(12.0,17.0,-9.0))
	key_light.shadow_enabled = true
	key_light.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	key_light.directional_shadow_max_distance = 30.0
	key_light.shadow_bias = 0.035
	key_light.shadow_normal_bias = 0.90
	rim_light.shadow_enabled = false

func directional(color: Color, energy: float, location: Vector3) -> DirectionalLight3D:
	var light := DirectionalLight3D.new()
	add_child(light)
	light.position = location
	light.look_at(Vector3(0.0,3.0,-3.0))
	light.light_color = color
	light.light_energy = energy
	return light

func build_sea() -> void:
	var plane := PlaneMesh.new()
	plane.size = Vector2(2,2)
	plane.subdivide_width = 210
	plane.subdivide_depth = 200
	var mesh := MeshInstance3D.new()
	mesh.mesh = plane
	mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mesh.extra_cull_margin = 2.0
	mesh.custom_aabb = AABB(Vector3(-110.,-1.5,-110.), Vector3(220.,3.,220.))
	mesh.layers = WATER_LAYER
	sea_mat = ShaderMaterial.new()
	sea_mat.shader = WATER_V4
	mesh.material_override = sea_mat
	add_child(mesh)

func build_guide_mist() -> void:
	# Two crossed tapered soft strips make one local lantern-like shaft.
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var xy := [Vector2(-.10,0.),Vector2(.10,0.),Vector2(-.52,1.),Vector2(.52,1.)]
	var uv := [Vector2(0.,0.),Vector2(1.,0.),Vector2(0.,1.),Vector2(1.,1.)]
	for side in range(2):
		for idx in [0,1,2,2,1,3]:
			var p: Vector2 = xy[idx]
			st.set_uv(uv[idx])
			st.add_vertex(Vector3(p.x,p.y,0.) if side == 0 else Vector3(0.,p.y,p.x))
	st.generate_normals()
	guide_mist = MeshInstance3D.new()
	guide_mist.mesh = st.commit()
	guide_mist.layers = WATER_LAYER
	guide_mist.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	guide_mist_mat = shader_material(GUIDE_MIST_CODE)
	guide_mist.material_override = guide_mist_mat
	guide_mist.visible = false
	add_child(guide_mist)

func update_guide_mist() -> void:
	if guide_mist == null:
		return
	var effective_guide := guide_amount*dock_factor
	guide_mist.visible = effective_guide > .025
	guide_mist_mat.set_shader_parameter("strength",effective_guide*heart)
	if not guide_mist.visible:
		return
	var origin := heart_pos+Vector3(-.045,.08,.60)
	var to_boat := guide_target+Vector3(0.,.76,0.)-origin
	var distance_to_boat := to_boat.length()
	if distance_to_boat < .25:
		guide_mist.visible = false
		return
	var axis := to_boat/distance_to_boat
	var right := axis.cross(Vector3.UP).normalized()
	if right.length_squared() < .01:
		right=Vector3.RIGHT
	var normal := right.cross(axis).normalized()
	guide_mist.global_transform = Transform3D(Basis(right,axis*distance_to_boat,normal),origin)

const ISLAND_CODE = """
shader_type spatial;
render_mode cull_disabled;
uniform vec4 tint:source_color = vec4(.15,.21,.29,1.);
varying vec3 w;
float hash2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(hash2(i),hash2(i+vec2(1.,0.)),f.x),mix(hash2(i+vec2(0.,1.)),hash2(i+vec2(1.)),f.x),f.y);}
void vertex(){w=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
float broad=n(w.xz*.25+vec2(w.y*.05,w.y*.12));
 vec2 cut=vec2(w.x*.49+w.z*.31,w.y*1.42+w.x*.097+w.z*.132);
 float strata=abs(sin(cut.y*3.35+.60*n(cut*.9)*5.));
 float bed=smoothstep(.12,.32,strata);
 float facets=n(vec2(w.x*.66+w.y*.4,w.z*.82-w.y*.3));
 float quarry=.56+.31*broad+.18*facets+.11*bed;
 float fissure=1.-.36*smoothstep(.71,.92,n(vec2(cut.x*2.65,cut.y*.76)));
 float tideLine=smoothstep(-.05,1.4+.45*broad,w.y);
 vec3 base=tint.rgb*quarry*fissure*(.55+.45*tideLine);
 vec3 wn=normalize(mat3(INV_VIEW_MATRIX)*NORMAL);
 float moss=smoothstep(.49,.89,wn.y)*smoothstep(.9,4.4,w.y)*(.30+.70*broad);
 ALBEDO=mix(base,base*vec3(.70,.94,.62),moss*.66);
 float air=smoothstep(31.,95.,distance(CAMERA_POSITION_WORLD,w));
 EMISSION=vec3(.010,.020,.034)*air*(.8+.2*wn.y);
 ROUGHNESS=mix(.77,.99,tideLine);
 SPECULAR=mix(.19,.07,tideLine);
}
"""

func build_islands() -> void:
	# Silhouettes stagger in three real depth bands. Keep a clear shipping channel
	# beneath the giant's face; far land catches more aerial perspective.
	var islands := [
		[Vector3(-22.,-.83,-43.),Vector2(12.,10.),4.45,Color("#202c32")],
		[Vector3(-42.,-.65,-56.),Vector2(19.,15.),8.6,Color("#303a43")],
		[Vector3(-53.,-.75,-78.),Vector2(32.,15.),14.2,Color("#445464")],
		[Vector3(40.,-.7,-65.),Vector2(29.,12.),9.2,Color("#3a4b58")],
		[Vector3(38.,-.75,-34.),Vector2(15.,10.),4.85,Color("#202e34")],
		[Vector3(-6.,-.8,-94.),Vector2(38.,16.),6.8,Color("#536679")],
		[Vector3(64.,-.8,-91.),Vector2(31.,17.),13.1,Color("#4a5d70")],
	]
	var mat := shader_material(ISLAND_CODE)
	const NX := 73
	const NZ := 45
	for i in range(islands.size()):
		var item: Array = islands[i]
		var center: Vector3 = item[0]
		var extent: Vector2 = item[1]
		var height:float = item[2]
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		for z in range(NZ):
			for x in range(NX):
				var uv:=Vector2(float(x)/(NX-1),float(z)/(NZ-1))*2.-Vector2.ONE
				st.add_vertex(island_point(center,extent,height,uv,float(i)))
		for z in range(NZ-1):
			for x in range(NX-1):
				var a:=z*NX+x
				for idx in [a,a+1,a+NX,a+1,a+NX+1,a+NX]:
					st.add_index(idx)
		st.generate_normals()
		var node:=MeshInstance3D.new()
		node.name="CoastBand_%d"%i
		node.mesh=st.commit()
		var local_mat:=mat.duplicate() as ShaderMaterial
		local_mat.set_shader_parameter("tint",item[3])
		node.material_override=local_mat
		node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(node)
	# Low wave-cut arch and two groups of fractured basalt stacks give the bay a
	# recognizable shore rather than identical hemispherical islands.
	var ledge_mat:=mat.duplicate() as ShaderMaterial
	ledge_mat.set_shader_parameter("tint",Color("#333737"))
	var st:=SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	st.set_smooth_group(-1)
	_add_arch(st,Vector3(-20.8,-.34,-34.1))
	for data in [
		[Vector3(-24.1,-.43,-33.2),Vector3(1.6,2.5,1.27),38.],
		[Vector3(-25.3,-.42,-34.1),Vector3(1.95,4.5,1.60),66.],
		[Vector3(-26.9,-.48,-34.8),Vector3(2.2,3.9,1.64),15.],
		[Vector3(-28.4,-.50,-34.0),Vector3(2.45,2.8,1.8),77.],
		[Vector3(24.4,-.40,-38.2),Vector3(1.55,3.1,1.25),14.],
		[Vector3(26.05,-.42,-38.5),Vector3(1.75,4.0,1.52),73.],
		[Vector3(27.6,-.47,-38.0),Vector3(2.15,2.7,1.8),51.]
	]:
		_add_stack(st,data[0],data[1],data[2])
	st.generate_normals()
	var crags:=MeshInstance3D.new()
	crags.name="WaveCutArchAndSeaStacks"
	crags.mesh=st.commit()
	crags.material_override=ledge_mat
	crags.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(crags)

func terrain_hash(ix:int,iz:int,seed_value:float)->float:
	var x:=sin(float(ix)*127.1+float(iz)*311.7+74.21*seed_value)*43758.5453
	return x-floorf(x)

func terrain_noise(p:Vector2,seed_value:float)->float:
	var ix:=floori(p.x)
	var iz:=floori(p.y)
	var f:=p-Vector2(ix,iz)
	var w:=f*f*(Vector2(3.,3.)-f*2.)
	return lerpf(lerpf(terrain_hash(ix,iz,seed_value),terrain_hash(ix+1,iz,seed_value),w.x),lerpf(terrain_hash(ix,iz+1,seed_value),terrain_hash(ix+1,iz+1,seed_value),w.x),w.y)

func island_point(center: Vector3,extent: Vector2,h: float,uv: Vector2,index:float)->Vector3:
	var x:=uv.x
	var z:=uv.y
	var bearing:=atan2(z,x)
	var outer:=uv+Vector2(.112*sin(z*3.8+index),.032*sin(x*4.1-index))
	var incision:=terrain_noise(uv*Vector2(8.8,5.2),index)*.09
	var edge:=outer.length()+.108*sin(3.*bearing+index)+.053*sin(8.*bearing-index)+incision
	var toe:=1.-smoothstep(.85,1.02,edge)
	var uplift:=maxf(0.,1.-edge)
	# Abrupt wave-cut front edges; folded and asymmetric crown at rear.
	var cliff:=pow(uplift,.34)
	var spine:=exp(-pow((z+.32+.24*sin(x*4.2+index))/.55,2.))
	var shoulder:=.54+.38*terrain_noise(uv*Vector2(3.7,4.3)+Vector2(2.3,1.7),index)
	var crack:=terrain_noise(uv*Vector2(13.,6.1),index+.9)
	var small:=terrain_noise(uv*Vector2(23.7,14.3),index+8.1)
	var razor:float=1.-absf(sin(uv.x*18.3+uv.y*5.5+crack*3.6+index))
	var faceted:float=.084*(razor-.40)*cliff+.075*(small-.44)*cliff
	var top:=toe*(cliff*(.52*shoulder+.40*spine)+faceted)
	var terrace:=floorf(top*14.)/14.
	top=lerpf(top,terrace,.33*smoothstep(-.10,.68,z))
	return center+Vector3(x*extent.x,maxf(0.,h*top),z*extent.y)

func _quad(st:SurfaceTool,a:Vector3,b:Vector3,c:Vector3,d:Vector3)->void:
	for vtx in [a,b,c,b,d,c]:
		st.add_vertex(vtx)

func _add_stack(st:SurfaceTool,p:Vector3,d:Vector3,seed_value:float)->void:
	var n:=9
	var rings:Array[PackedVector3Array]=[]
	for i in range(5):
		var u:=float(i)/4.
		var ring:=PackedVector3Array()
		var rad:float=[1.16,.93,.82,.75,.61][i]
		for j in range(n):
			var a:=TAU*float(j)/n+.15*sin(seed_value)
			var k:=rad*(.93+.20*sin(5.*a+seed_value)+.105*sin(2.*a+i*.75)+.075*sin(j*5.+seed_value+i*1.64))
			var lift:=d.y*u*(.90+.15*cos(a+.3*seed_value))+.10*sin(j*3.+i+seed_value)
			ring.append(p+Vector3(d.x*k*cos(a)+u*d.x*.16,lift,d.z*k*sin(a)-u*d.z*.13))
		rings.append(ring)
	for i in range(4):
		for j in range(n):
			var q:=(j+1)%n
			_quad(st,rings[i][j],rings[i][q],rings[i+1][j],rings[i+1][q])
	var crown:=p+Vector3(d.x*.16,.95*d.y,-d.z*.13)
	for j in range(n):
		for vtx in [crown,rings[4][j],rings[4][(j+1)%n]]:
			st.add_vertex(vtx)

func _add_arch(st:SurfaceTool,p:Vector3)->void:
	var rings:Array[PackedVector3Array]=[]
	for i in range(19):
		var u:=float(i)/18.
		var a:=PI*u
		var ring:=PackedVector3Array()
		for j in range(8):
			var b:=TAU*float(j)/8.
			var rad:=.49+.30*absf(cos(a))+.15*sin(a*4.2)+.10*sin(b*3.+a*3.)+.048*sin(a*7.+b*4.)
			var dx:=cos(a)*(2.20+cos(b)*rad)+.29*sin(a)
			var dy:=sin(a)*(2.55+cos(b)*rad)+.13*cos(a*3.)-.12
			var dz:=sin(b)*rad*.86+.41*cos(a)+.07*sin(a*7.+b)
			ring.append(p+Vector3(dx,dy,dz))
		rings.append(ring)
	for i in range(18):
		for j in range(8):
			var q:=(j+1)%8
			_quad(st,rings[i][j],rings[i][q],rings[i+1][j],rings[i+1][q])

func build_rain() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 92371
	var quad := QuadMesh.new()
	quad.size = Vector2(.008,.43)
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = quad
	mm.instance_count = 2350
	for i in range(mm.instance_count):
		var pos:=Vector3(rng.randf_range(-21.,21.),rng.randf_range(0.,18.),rng.randf_range(-32.,18.))
		var tilt:=Vector3(-.35,1.,-.175).normalized()
		var orientation:=Basis(Quaternion(Vector3.UP,tilt))*Basis(Vector3.UP,rng.randf_range(-PI,PI))
		var width:=rng.randf_range(.65,1.42)
		var height:=rng.randf_range(.55,1.48)
		var basis:=Basis(orientation.x*width,orientation.y*height,orientation.z)
		mm.set_instance_transform(i,Transform3D(basis,pos))
	rain_mesh = MultiMeshInstance3D.new()
	rain_mesh.multimesh = mm
	rain_mesh.layers = WATER_LAYER
	rain_mesh.extra_cull_margin = 22
	rain_mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	rain_mat = shader_material(RAIN_CODE)
	rain_mesh.material_override = rain_mat
	add_child(rain_mesh)

func set_heart_position(pos:Vector3) -> void:
	heart_pos = pos
	if sea_mat != null:
		sea_mat.set_shader_parameter("heart_position",heart_pos)

func set_guide_target(pos:Vector3) -> void:
	var offset := Vector2(pos.x-guide_target.x,pos.z-guide_target.z)
	var ds := offset.length()
	if ds > .0003 and ds < .7:
		wake_heading = wake_heading.lerp(offset/ds,.30).normalized()
		wake_power = lerpf(wake_power,clampf(ds*27.,0.,1.),.23)
	else:
		wake_power *= .91
	guide_target = pos
	# The boat has reached shelter: gracefully extinguish air and water guidance,
	# even while the narrative is still waiting in the 'moon' interaction.
	dock_factor = smoothstep(.48,2.20,Vector2(pos.x,pos.z).distance_to(DOCK_WATER))
	if sea_mat != null:
		sea_mat.set_shader_parameter("guide_light",guide_amount*dock_factor)
		sea_mat.set_shader_parameter("wake_heading",wake_heading)
		sea_mat.set_shader_parameter("wake_strength",wake_power)
		sea_mat.set_shader_parameter("guide_position",guide_target)
	update_guide_mist()

func animate(t: float,stage: int) -> void:
	if sea_mat == null:
		return
	var dt := clampf(t-last_time,0.0,0.15)
	var parent_node := get_parent()
	var gentle: bool = bool(parent_node.get("reduced_motion")) if is_instance_valid(parent_node) and "reduced_motion" in parent_node else false
	weather_motion = move_toward(weather_motion,.34 if gentle else 1.,dt*1.7)
	if t < last_time-.04:
		tide_clock = t
	tide_clock += dt * (.38+.62*weather_motion)
	last_time = t
	var rain_target := 1.0
	match stage:
		5: rain_target = 0.82
		6: rain_target = 0.60
		7: rain_target = 0.35
		8: rain_target = 0.0
	storm = move_toward(storm,rain_target,dt*0.40)
	var heart_target := 0.10
	if stage == 0:
		heart_target = 0.90
	elif stage >= 5:
		heart_target = 1.0
	heart = move_toward(heart,heart_target,dt*0.90)
	guide_amount = move_toward(guide_amount,1.0 if stage == 7 else 0.0,dt*1.35)
	if stage < 8:
		moon_reveal=0.0
	else:
		moon_reveal=move_toward(moon_reveal,1.0,dt*.72)
	# A single restrained flash separated by long dark intervals.
	var phase := fmod(t+0.4,11.5)
	var flicker := pow(maxf(0.0,1.0-absf(phase-2.8)*3.0),2.0)*0.65*storm
	if stage >= 7 or gentle:
		flicker = 0.0
	var sky_values := Vector4(roundf((1.-storm)*32.)/32.,roundf(moon_reveal*32.)/32.,flicker,floorf(tide_clock*4.)*.25)
	# No diffuse/specular lighting depends on the sky cubemap. Do not invalidate
	# its radiance map every simulation tick for identical scalar parameters.
	if sky_values.x != sky_cache.x: sky_mat.set_shader_parameter("clear_amount",sky_values.x)
	if sky_values.y != sky_cache.y: sky_mat.set_shader_parameter("moon_reveal",sky_values.y)
	if sky_values.z != sky_cache.z: sky_mat.set_shader_parameter("lightning",sky_values.z)
	if sky_values.w != sky_cache.w: sky_mat.set_shader_parameter("drift",sky_values.w)
	sky_cache = sky_values
	sea_mat.set_shader_parameter("moon_reveal",moon_reveal)
	sea_mat.set_shader_parameter("clock",tide_clock)
	sea_mat.set_shader_parameter("storm_strength",storm)
	sea_mat.set_shader_parameter("lightning",flicker)
	sea_mat.set_shader_parameter("heart_glow",heart)
	sea_mat.set_shader_parameter("heart_position",heart_pos)
	sea_mat.set_shader_parameter("guide_position",guide_target)
	sea_mat.set_shader_parameter("guide_light",guide_amount*dock_factor)
	guide_mist_mat.set_shader_parameter("strength",guide_amount*dock_factor*heart)
	guide_mist_mat.set_shader_parameter("clock",tide_clock)
	update_guide_mist()
	rain_mesh.visible = storm > 0.04
	rain_mat.set_shader_parameter("clock",tide_clock)
	rain_mat.set_shader_parameter("strength",storm*weather_motion)
	rain_mat.set_shader_parameter("lightning",flicker)
	var air_strength:=pow(storm,.84)*(.67+.33*weather_motion)
	for i in range(mist_layers.size()):
		mist_layers[i].visible=air_strength>.015
		mist_mats[i].set_shader_parameter("clock",tide_clock)
		mist_mats[i].set_shader_parameter("storm",air_strength)
		mist_mats[i].set_shader_parameter("flash",flicker)
	key_light.light_energy = 0.71+0.074*(1.0-storm)
	rim_light.light_energy = 1.06+0.095*(1.0-storm)
	flash_light.light_energy = flicker*1.8
