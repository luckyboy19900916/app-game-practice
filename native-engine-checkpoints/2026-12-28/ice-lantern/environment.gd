extends Node3D
## Winter lake: native geometry, original world-space material and real planar reflection.
const ICE_SHADER: Shader=preload("res://assets/environment/blue_ice.gdshader")
const SKY_SHADER: Shader=preload("res://assets/environment/aurora_sky.gdshader")
const ICE_LAYER:int=1<<19
const SURFACE_FX_LAYER:int=1<<18
var obstacles:Array[Dictionary]=[]
var ice: MeshInstance3D
var ice_mat:ShaderMaterial
var sky_mat:ShaderMaterial
var snow_surface_mat:ShaderMaterial
var world:WorldEnvironment
var key:DirectionalLight3D
var rim:DirectionalLight3D
var lantern_light:OmniLight3D
var sunset_weight:=1.0
var snow_flakes:MultiMeshInstance3D
var flakes_mat:ShaderMaterial
var mirror_view:SubViewport
var mirror_cam:Camera3D
var primary_cam:Camera3D
var frame_counter:=0
var mirror_long_stress:=0.
var mirror_off:=false
var mirror_fallback:=false
var mirror_last_report:=Vector2i.ZERO
var scene_clock:=0.
var weather_clock:=0.
var last_t:=0.
var dark:=0.
var sky_aurora:=0.
var sky_cache:=Vector3(-10.,-10.,-10.)
var rng:=RandomNumberGenerator.new()
var islands:Array[Dictionary]=[]
var water_light:Vector3=Vector3(0.,.72,1.)

func _ready()->void:
	rng.seed=729103
	_build_atmosphere()
	_build_ice()
	_build_shores()
	_build_trees()
	_build_snow()
	call_deferred("_build_reflection")
	animate(0.,0,Vector3(0.,0.,1.),water_light,0.,false)

func shader_mat(code:String)->ShaderMaterial:
	var sh:=Shader.new(); sh.code=code
	var mat:=ShaderMaterial.new(); mat.shader=sh
	return mat

func material_from_shader(shader:Shader)->ShaderMaterial:
	var mat:=ShaderMaterial.new();mat.shader=shader
	return mat

func _directional(color:Color,energy:float,location:Vector3)->DirectionalLight3D:
	var light:=DirectionalLight3D.new()
	add_child(light)
	light.position=location
	light.look_at(Vector3.ZERO)
	light.light_color=color
	light.light_energy=energy
	return light

func _build_atmosphere()->void:
	var env:=Environment.new()
	env.background_mode=Environment.BG_SKY
	env.sky=Sky.new()
	env.sky.process_mode=Sky.PROCESS_MODE_INCREMENTAL
	env.sky.radiance_size=Sky.RADIANCE_SIZE_64
	sky_mat=material_from_shader(SKY_SHADER)
	env.sky.sky_material=sky_mat
	env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color=Color("#adbfdf")
	env.ambient_light_energy=.45
	env.reflected_light_source=Environment.REFLECTION_SOURCE_DISABLED
	env.tonemap_mode=Environment.TONE_MAPPER_ACES
	env.tonemap_exposure=1.
	env.glow_enabled=true
	env.glow_intensity=.60
	env.glow_strength=.86
	env.glow_bloom=.018
	env.glow_hdr_threshold=1.12
	env.glow_hdr_scale=1.55
	env.fog_enabled=true
	env.fog_mode=Environment.FOG_MODE_DEPTH
	env.fog_depth_begin=19.
	env.fog_depth_end=47.
	env.fog_density=.32
	env.fog_light_color=Color("#253454")
	env.fog_sky_affect=0.
	world=WorldEnvironment.new()
	world.environment=env
	add_child(world)
	key=_directional(Color("#ffcca0"),.92,Vector3(-9.,4.6,-6.5))
	key.shadow_enabled=true
	key.directional_shadow_mode=DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	key.directional_shadow_split_1=.42
	key.directional_shadow_blend_splits=true
	key.light_angular_distance=.36
	key.directional_shadow_max_distance=29.
	key.shadow_bias=.035
	key.shadow_normal_bias=.68
	rim=_directional(Color("#9ab9e5"),.48,Vector3(8.,6.,6.))
	rim.shadow_enabled=false
	# The cast supplies a luminous model, not a point light. This is the only
	# actual lamp emitter, tethered to the very same animated world anchor.
	lantern_light=OmniLight3D.new()
	lantern_light.name="LanternWorldEmitter"
	lantern_light.light_color=Color("#ffc58c")
	lantern_light.light_energy=.88
	lantern_light.omni_range=2.35
	lantern_light.omni_attenuation=1.72
	lantern_light.light_specular=.22
	lantern_light.shadow_enabled=false
	add_child(lantern_light)

func _build_ice()->void:
	var plane:=PlaneMesh.new();plane.size=Vector2(70.,70.)
	ice=MeshInstance3D.new()
	ice.name="FrozenMirrorLake"
	ice.mesh=plane
	ice.layers=ICE_LAYER
	ice.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	ice_mat=material_from_shader(ICE_SHADER)
	var fracture_img:=Image.load_from_file("res://assets/environment/ice_fractures.png")
	if fracture_img!=null and not fracture_img.is_empty():
		fracture_img.generate_mipmaps()
		ice_mat.set_shader_parameter("fracture_map",ImageTexture.create_from_image(fracture_img))
	ice.material_override=ice_mat
	add_child(ice)

func _build_reflection()->void:
	if DisplayServer.get_name()=="headless" or OS.get_cmdline_user_args().has("--no-ice-reflection"):
		return
	mirror_view=SubViewport.new()
	mirror_view.name="RealIcePlanarReflection"
	mirror_view.size=Vector2i(960,540)
	mirror_view.transparent_bg=true
	mirror_view.render_target_update_mode=SubViewport.UPDATE_DISABLED
	mirror_view.msaa_3d=Viewport.MSAA_2X
	mirror_view.positional_shadow_atlas_size=0
	mirror_view.gui_disable_input=true
	mirror_view.world_3d=get_world_3d()
	add_child(mirror_view)
	mirror_cam=Camera3D.new()
	mirror_cam.name="IceMirrorCamera"
	mirror_cam.cull_mask=((1<<20)-1)&~(ICE_LAYER|SURFACE_FX_LAYER)
	mirror_view.add_child(mirror_cam)
	mirror_cam.make_current()
	ice_mat.set_shader_parameter("mirror_tex",mirror_view.get_texture())

func set_reflection_camera(camera:Camera3D)->void:
	primary_cam=camera

func sync_reflection(camera:Camera3D)->void:
	primary_cam=camera

func _process(delta:float)->void:
	if not is_instance_valid(mirror_cam):return
	var vp:=get_viewport()
	var camera:=primary_cam if is_instance_valid(primary_cam) else vp.get_camera_3d()
	if not is_instance_valid(camera) or camera==mirror_cam:return
	frame_counter+=1
	if frame_counter>120:
		mirror_long_stress=clampf(mirror_long_stress+(1. if delta>.034 else -.17),0.,30.)
		if mirror_long_stress>13. and not mirror_fallback:
			mirror_fallback=true
			mirror_long_stress=0.
		elif mirror_long_stress>24. and mirror_fallback:mirror_off=true
	if vp.scaling_3d_scale<.85 or mirror_off:
		mirror_view.render_target_update_mode=SubViewport.UPDATE_DISABLED
		ice_mat.set_shader_parameter("mirror_amount",0.)
		return
	ice_mat.set_shader_parameter("mirror_amount",1.)
	var high:=vp.scaling_3d_scale>.98 and not mirror_fallback
	if (frame_counter-1)%(2 if high else 3)!=0:return
	var size:=vp.get_visible_rect().size
	var width:=960 if high else 640
	var out:=Vector2i(width,clampi(roundi(width*size.y/maxf(1.,size.x)),120,960))
	if size.y>size.x:
		var h:=960 if high else 640
		out=Vector2i(clampi(roundi(h*size.x/maxf(1.,size.y)),120,960),h)
	if mirror_view.size!=out:mirror_view.size=out
	var aa:int=Viewport.MSAA_2X if high else Viewport.MSAA_DISABLED
	if mirror_view.msaa_3d!=aa:mirror_view.msaa_3d=aa
	if mirror_last_report!=out:
		mirror_last_report=out
		print("ICE_MIRROR actual=",mirror_view.size," aa=",mirror_view.msaa_3d," dynamic_fallback=",mirror_fallback," frame_stride=",2 if high else 3)
	mirror_cam.projection=camera.projection
	mirror_cam.keep_aspect=camera.keep_aspect
	mirror_cam.fov=camera.fov
	mirror_cam.size=camera.size
	mirror_cam.near=camera.near
	mirror_cam.far=minf(camera.far,85.)
	mirror_cam.cull_mask=camera.cull_mask&~(ICE_LAYER|SURFACE_FX_LAYER)
	var t:=camera.global_transform.orthonormalized()
	var flip:=Vector3(1.,-1.,1.)
	mirror_cam.global_transform=Transform3D(Basis(-t.basis.x*flip,t.basis.y*flip,t.basis.z*flip),t.origin*flip)
	mirror_view.render_target_update_mode=SubViewport.UPDATE_ONCE

func get_reflection_state()->Dictionary:
	if not is_instance_valid(mirror_view):return {"enabled":false,"backend":DisplayServer.get_name()}
	return {"enabled":not mirror_off and get_viewport().scaling_3d_scale>=.85,"size":str(mirror_view.size),"msaa":mirror_view.msaa_3d,"adaptive_fallback":mirror_fallback,"actual_render_backend":DisplayServer.get_name()}

const SNOW_CODE="""
shader_type spatial;
render_mode cull_disabled;
uniform float night_color=0.;
uniform float aurora_color=0.;
uniform vec3 lamp_world=vec3(0.,.7,1.);
varying vec3 w;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.)),f.x),f.y);}
void vertex(){w=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
 float broad=.67*n(w.xz*2.11)+.33*n(w.xz*5.7+3.);
 float tiny=n(w.xz*64.6+vec2(w.y*9.4,-w.y*16.));
 float edge=smoothstep(.031,.25,w.y);
 vec3 dusk_snow=vec3(.17,.26,.39);
 vec3 night_snow=vec3(.12,.24,.42);
 vec3 top=mix(mix(dusk_snow,night_snow,night_color),vec3(.115,.29,.315),aurora_color*.68);
 vec3 cold=mix(top*.47,top,edge);
 float warm=exp(-dot(w.xz-lamp_world.xz,w.xz-lamp_world.xz)/1.06)/(1.+abs(w.y-lamp_world.y)*.65);
 // A little red subsurface scattering below the actual short-range Omni;
 // nearest snow warms naturally, shaded far snow remains blue.
 vec3 rosy=mix(cold,vec3(.41,.17,.16),warm*.34);
 ALBEDO=rosy*(.84+.26*broad+.043*tiny)*(.85+.15*COLOR.r);
 EMISSION=vec3(.035,.008,.004)*warm*edge;
 ROUGHNESS=.94;SPECULAR=.10;
}
"""
const ROCK_CODE="""
shader_type spatial;
render_mode cull_disabled;
varying vec3 w;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.)),f.x),f.y);}
void vertex(){w=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
 float coarse=n(w.xz*4.+vec2(w.y*3.,w.y*.7));
 float beds=abs(sin(w.y*48.+w.x*.74+w.z*.62+coarse*3.));
 ALBEDO=mix(vec3(.031,.045,.069),vec3(.086,.096,.128),coarse)*(.68+.32*smoothstep(.09,.25,beds));
 ROUGHNESS=.83;SPECULAR=.18;
}
"""
const FROST_CODE="""
shader_type spatial;
render_mode unshaded,blend_mix,cull_disabled,depth_draw_never,fog_disabled;
varying vec3 w;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);}
void vertex(){w=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
 float grit=.64*n(w.xz*18.4)+.36*n(w.xz*44.2);
 ALBEDO=vec3(.063,.115,.198);
 ALPHA=COLOR.a*COLOR.a*smoothstep(.12,.82,grit+.24*COLOR.a)*.46;
}
"""
func get_obstacles()->Array[Dictionary]:
	return obstacles

func _isle(center:Vector2,radii:Vector2,turn:float,h:float,solid:bool,seed_value:float)->Dictionary:
	var data:Dictionary={"center":center,"radii":radii,"turn":turn,"height":h,"seed":seed_value}
	islands.append(data)
	if solid:
		obstacles.append({"center":center,"radii":radii*1.035,"turn":turn})
	return data

func _shape_point(i:Dictionary,a:float,r:float,y:float)->Vector3:
	var radii:Vector2=i["radii"];var center:Vector2=i["center"];var angle:float=i["turn"];var seed_value:float=i["seed"]
	var wobble:float=.035*sin(3.*a+seed_value)+.027*sin(5.*a-seed_value)+.015*sin(8.*a+seed_value*1.3)
	var p:=Vector2(cos(a)*radii.x,sin(a)*radii.y)*(1.+wobble)*r
	p=p.rotated(angle)
	return Vector3(center.x+p.x,y,center.y+p.y)

func _emit_tri(st:SurfaceTool,a:Vector3,b:Vector3,c:Vector3,color:Color=Color.WHITE)->void:
	for p in [a,b,c]:
		st.set_color(color)
		st.add_vertex(p)

func _emit_quad(st:SurfaceTool,a:Vector3,b:Vector3,c:Vector3,d:Vector3,color:Color=Color.WHITE)->void:
	_emit_tri(st,a,b,c,color);_emit_tri(st,b,d,c,color)

func _finish_mesh(st:SurfaceTool,mat:Material,label:String,layer:int=1,shadow:bool=true)->MeshInstance3D:
	st.index()
	st.generate_normals()
	var node:=MeshInstance3D.new()
	node.name=label
	node.mesh=st.commit()
	node.material_override=mat
	node.layers=layer
	node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_ON if shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(node)
	return node

func _make_island_geometry(rock:SurfaceTool,snow:SurfaceTool,frost:SurfaceTool,o:Dictionary)->void:
	var sz:Vector2=o["radii"];var h:float=o["height"];var center:Vector2=o["center"]
	var count:=clampi(roundi((sz.x+sz.y)*19.),32,84)
	var rock_rings:Array[PackedVector3Array]=[]
	var snow_rings:Array[PackedVector3Array]=[]
	for spec in [[.87,-.035],[1.009,.008],[1.02,.32*h],[.972,.58*h]]:
		var ring:=PackedVector3Array()
		for j in range(count):
			var a:=TAU*j/count
			var variation:=.023*h*sin(a*4.+float(o["seed"]))+.016*h*sin(a*9.)
			ring.append(_shape_point(o,a,spec[0],spec[1]+variation))
		rock_rings.append(ring)
	for spec in [[1.016,.35],[1.018,.52],[.98,.83],[.89,1.0],[.60,1.08],[.29,1.10]]:
		var ring:=PackedVector3Array()
		for j in range(count):
			var a:=TAU*j/count
			var variation:=.072*sin(a*3.+float(o["seed"]))+.031*sin(a*7.-float(o["seed"]))
			ring.append(_shape_point(o,a,spec[0],h*(spec[1]+variation)))
		snow_rings.append(ring)
	for j in range(count):
		var k:=(j+1)%count
		for r in range(rock_rings.size()-1):
			_emit_quad(rock,rock_rings[r][j],rock_rings[r][k],rock_rings[r+1][j],rock_rings[r+1][k])
		for r in range(snow_rings.size()-1):
			var tint:=Color(.86+.10*sin(float(j)*.65+r*.8),.88,.87)
			_emit_quad(snow,snow_rings[r][j],snow_rings[r][k],snow_rings[r+1][j],snow_rings[r+1][k],tint)
		_emit_tri(snow,snow_rings[-1][j],snow_rings[-1][k],Vector3(center.x,h*1.12,center.y))
		var a:=TAU*j/count;var b:=TAU*k/count
		var rr:=minf(sz.x,sz.y)
		var rim_width:=minf(.32,.11+rr*.18)
		var r_in:=.97;var r_mid:=1.+rim_width/maxf(.21,rr)*.46;var r_out:=1.+rim_width/maxf(.21,rr)
		var a0:=_shape_point(o,a,r_in,.004)
		var a1:=_shape_point(o,a,r_mid,.005)
		var a2:=_shape_point(o,a,r_out,.006)
		var b0:=_shape_point(o,b,r_in,.004)
		var b1:=_shape_point(o,b,r_mid,.005)
		var b2:=_shape_point(o,b,r_out,.006)
		for pair in [[a0,b0,a1],[b0,b1,a1],[a1,b1,a2],[b1,b2,a2]]:
			for p in pair:
				var v:Vector3=p
				var alpha:=clampf(1.-(v.y-.004)/.002,0.,1.)
				frost.set_color(Color(1.,1.,1.,alpha));frost.add_vertex(v)

func _build_shores()->void:
	# Original landscape scale and snow-island locations. Distinct shapes, with
	# a slight clearance margin at outer banks reserved for the sliding circles.
	_isle(Vector2(-2.5,-6.95),Vector2(2.50,1.25),.12,.29,false,1.)
	_isle(Vector2(2.9,-7.),Vector2(1.9,1.),-.15,.30,false,2.)
	_isle(Vector2(.5,-7.9),Vector2(1.55,.73),.03,.28,false,4.)
	_isle(Vector2(-2.75,-2.55),Vector2(1.38,.78),.12,.25,true,5.)
	_isle(Vector2(2.75,-2.2),Vector2(1.37,.72),-.22,.25,true,8.)
	_isle(Vector2(2.75,1.75),Vector2(1.04,1.10),.20,.24,true,11.)
	_isle(Vector2(-3.2,3.5),Vector2(1.38,1.10),.30,.27,true,16.)
	_isle(Vector2(-1.42,1.35),Vector2(.65,.48),.00,.13,true,19.)
	for o in [
		[Vector2(-.62,-2.9),Vector2(.36,.19),.1],
		[Vector2(.72,-3.85),Vector2(.28,.16),-.1],
		[Vector2(-1.35,-4.35),Vector2(.39,.18),.3],
		[Vector2(-2.15,.1),Vector2(.28,.20),-.2],
		[Vector2(1.83,.05),Vector2(.18,.14),.3],
		[Vector2(1.95,3.60),Vector2(.38,.23),.4],
		[Vector2(2.25,-4.60),Vector2(.30,.17),.0],
		[Vector2(1.61,2.88),Vector2(.08,.07),.0]
	]:
		_isle(o[0],o[1],o[2],.085 if o[1].x<.25 else .11,true,rng.randf_range(0.,25.))
	for o in [
		[Vector2(-6.4,-1.2),Vector2(1.7,1.1)],[Vector2(-6.0,2.2),Vector2(.6,.4)],
		[Vector2(-7.6,4.2),Vector2(1.9,1.2)],[Vector2(-4.9,.6),Vector2(.45,.28)],
		[Vector2(-4.7,-4.4),Vector2(.70,.35)],[Vector2(6.2,-3.4),Vector2(1.6,.9)],
		[Vector2(5.5,.2),Vector2(.55,.38)],[Vector2(7.6,1.6),Vector2(1.8,1.3)],
		[Vector2(5.,4.),Vector2(1.2,.7)],[Vector2(-9.6,1.2),Vector2(1.2,.9)],
		[Vector2(10.,-1.5),Vector2(1.5,1.)],[Vector2(.6,8.6),Vector2(5.5,1.6)],
		[Vector2(-1.,6.9),Vector2(.4,.2)],[Vector2(-8.3,-8.1),Vector2(3.,1.7)],
		[Vector2(8.1,-8.5),Vector2(3.9,2.0)],[Vector2(-13.0,-4.7),Vector2(3.8,2.0)],
		[Vector2(14.,-3.3),Vector2(4.4,2.)]
	]:
		_isle(o[0],o[1],rng.randf_range(-.3,.4),rng.randf_range(.20,.36),false,rng.randf_range(0.,30.))
	# Real, merged layered snow cap/stone/frost geometry, not repeated white disks.
	var rock:=SurfaceTool.new();rock.begin(Mesh.PRIMITIVE_TRIANGLES)
	var snow:=SurfaceTool.new();snow.begin(Mesh.PRIMITIVE_TRIANGLES)
	var frost:=SurfaceTool.new();frost.begin(Mesh.PRIMITIVE_TRIANGLES)
	for o in islands:_make_island_geometry(rock,snow,frost,o)
	_finish_mesh(rock,shader_mat(ROCK_CODE),"GlacialStoneShelves")
	snow_surface_mat=shader_mat(SNOW_CODE)
	_finish_mesh(snow,snow_surface_mat,"ScallopedSnowCaps")
	_finish_mesh(frost,shader_mat(FROST_CODE),"FrostedShoreEdges",SURFACE_FX_LAYER,false)
const WOOD_CODE="""
shader_type spatial;
render_mode cull_disabled;
varying vec3 w;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.)),f.x),f.y);}
void vertex(){w=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
 float scale=n(vec2(w.x*15.+w.z*15.,w.y*1.7));
 float groove=abs(sin(w.x*52.+w.z*39.+3.8*scale+w.y*.27));
 vec3 bark=mix(vec3(.047,.031,.031),vec3(.112,.074,.062),scale)*(.64+.36*smoothstep(.1,.6,groove));
 vec3 wn=normalize(mat3(INV_VIEW_MATRIX)*NORMAL);
 float frost=smoothstep(.45,.92,wn.y)*smoothstep(.48,.87,scale)*COLOR.r;
 ALBEDO=mix(bark,vec3(.47,.55,.64),frost*.88);
 ROUGHNESS=.92;SPECULAR=.10;
}
"""
const FIR_CODE="""
shader_type spatial;
render_mode cull_disabled;
varying vec3 w;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.)),f.x),f.y);}
void vertex(){w=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
 vec3 wn=normalize(mat3(INV_VIEW_MATRIX)*NORMAL);
 float coarse=n(w.xz*4.7+vec2(w.y*3.8,w.y*1.05));
 float needle=abs(sin((w.x+w.z*.61)*110.+w.y*36.+coarse*6.));
 vec3 pine=mix(vec3(.023,.051,.053),vec3(.052,.100,.094),coarse)*(.78+.22*needle);
 float clumps=smoothstep(.37,.68,coarse*.68+.32*n(w.xz*12.2+w.y*2.2));
 float snow=clamp(COLOR.r*(.42+.58*smoothstep(-.12,.75,wn.y))*clumps,0.,1.);
 vec3 crystals=vec3(.46,.57,.69)*(.90+.10*n(w.xz*47.));
 ALBEDO=mix(pine,crystals,snow*.98);
 ROUGHNESS=.88;SPECULAR=.16;
}
"""
const GRASS_CODE="""
shader_type spatial;
render_mode cull_disabled;
void fragment(){
 ALBEDO=mix(vec3(.073,.052,.047),vec3(.245,.173,.101),COLOR.r);
 ROUGHNESS=.92;SPECULAR=.09;
}
"""
func _tube(st:SurfaceTool,pts:PackedVector3Array,rad0:float,rad1:float,c:Color,n:int=7)->void:
	if pts.size()<2:return
	var rings:Array[PackedVector3Array]=[]
	for i in range(pts.size()):
		var tangent:Vector3=pts[mini(i+1,pts.size()-1)]-pts[maxi(0,i-1)]
		if tangent.length()<.001:tangent=Vector3.UP
		tangent=tangent.normalized()
		var ref:=Vector3.UP if absf(tangent.dot(Vector3.UP))<.9 else Vector3.RIGHT
		var ax:=tangent.cross(ref).normalized()
		var az:=tangent.cross(ax).normalized()
		var rad:=lerpf(rad0,rad1,float(i)/float(pts.size()-1))
		var ring:=PackedVector3Array()
		for j in range(n):
			var theta:=TAU*j/n
			ring.append(pts[i]+(ax*cos(theta)+az*sin(theta))*rad*(.93+.09*sin(float(j)*3.4+float(i)*1.9)))
		rings.append(ring)
	for i in range(rings.size()-1):
		for j in range(n):
			var k:=(j+1)%n
			_emit_quad(st,rings[i][j],rings[i][k],rings[i+1][j],rings[i+1][k],c)

func _branch(st:SurfaceTool,p:Vector3,heading:Vector3,length_v:float,width:float,depth:int,seed_value:float)->void:
	var vec:=heading.normalized()
	var pts:=PackedVector3Array([p])
	var count:=4 if depth>=2 else 3
	var q:=p
	for i in range(count):
		vec=vec.lerp(Vector3(vec.x+.09*sin(seed_value+float(i)*2.),vec.y+.12,vec.z+.10*cos(seed_value-float(i))),.46).normalized()
		q+=vec*length_v/count
		pts.append(q)
	_tube(st,pts,width,maxf(.005,width*.17),Color(.65,.70,.77),6 if width>.04 else 4)
	if depth<=0:return
	for i in range(2,count+1):
		var parent_point:Vector3=pts[i]
		var a:=rng.randf_range(-1.12,1.12)+(.66 if i%2==0 else -.66)
		var rotated:=vec.rotated(Vector3.UP,a)
		rotated.y=clampf(rotated.y+.22+rng.randf_range(-.14,.19),.18,.93)
		var secondary:=length_v*(.50-.13*float(i-2)/maxf(1.,float(count-2)))*rng.randf_range(.81,1.14)
		_branch(st,parent_point,rotated,secondary,width*.45,depth-1,seed_value+float(i)*7.1)

func _bare_tree(st:SurfaceTool,at:Vector3,h:float,lean:Vector2,seed_value:float)->void:
	var pts:=PackedVector3Array()
	for i in range(8):
		var t:=float(i)/7.
		pts.append(at+Vector3(lean.x*t*t+.065*sin(t*8.+seed_value)*t,h*t,lean.y*t*t+.07*cos(t*7.+seed_value)*t))
	_tube(st,pts,h*.035,h*.004,Color(.7,.7,.75),10)
	for i in range(2,7):
		var t:=float(i)/7.
		for j in range(2):
			var a:=seed_value+float(i)*2.37+float(j)*2.72+rng.randf_range(-.27,.27)
			var dir:=Vector3(cos(a),.31+rng.randf_range(.04,.33),sin(a))
			var l:=h*(.44-.23*t)*rng.randf_range(.81,1.13)
			_branch(st,pts[i],dir,l,h*.015*(1.-.57*t),2,seed_value+a)
	_branch(st,pts[6],Vector3(-.19,.96,.14),h*.20,h*.008,1,seed_value+1.2)

func _bough(st:SurfaceTool,p:Vector3,a:float,length_v:float,depth_v:float,seed_value:float)->void:
	var d:=Vector3(cos(a),0.,sin(a))
	var side:=Vector3(-sin(a),0.,cos(a))
	var sections:=6
	var profile:=8
	var rings:Array[PackedVector3Array]=[]
	for i in range(sections):
		var t:=float(i)/(sections-1)
		var ring:=PackedVector3Array()
		var w:=length_v*(.23+.07*sin(t*8.+seed_value))*sin(PI*clampf(t*.99+.025,0.,1.))
		var thickness:=maxf(.008,depth_v*(.22+.78*sin(PI*t)))
		var center:=p+d*(length_v*t)+Vector3.UP*(depth_v*.19*sin(t*PI)-depth_v*.54*t*t)
		for j in range(profile):
			var b:=TAU*j/profile
			var needle:=1.+.16*sin(float(j)*6.+float(i)*3.+seed_value)
			ring.append(center+side*(sin(b)*w*needle)+Vector3.UP*(cos(b)*thickness*needle))
		rings.append(ring)
	for i in range(sections-1):
		for j in range(profile):
			var k:=(j+1)%profile
			var b:float=TAU*(float(j)+.5)/profile
			var snow_weight:=maxf(0.,cos(b))*(.83+.16*sin(seed_value+float(i)*.54))
			snow_weight*=.98-.23*float(i)/(sections-1)
			_emit_quad(st,rings[i][j],rings[i][k],rings[i+1][j],rings[i+1][k],Color(snow_weight,.6,.51))

func _fir(wood:SurfaceTool,foliage:SurfaceTool,at:Vector3,h:float,spread:float)->void:
	var top:=at+Vector3(rng.randf_range(-.12,.12),h,rng.randf_range(-.12,.12))
	_tube(wood,PackedVector3Array([at,at.lerp(top,.41),at.lerp(top,.71),top]),h*.023,.009,Color(.37,.4,.44),7)
	var a0:=rng.randf_range(0.,TAU)
	for k in range(10):
		var t:=float(k)/9.
		var y:=h*(.20+.76*t)
		var n:=roundi(10.-4.7*t)
		var width:=h*.31*spread*(1.-.89*t)
		for j in range(n):
			var a:=a0+float(k)*1.48+TAU*j/n+rng.randf_range(-.15,.15)
			var rad:=width*rng.randf_range(.83,1.18)
			var p:=at+Vector3(0.,y+rng.randf_range(-h*.035,h*.035),0.)
			_bough(foliage,p,a,rad,h*.047*(1.-.42*t),float(k*11+j))
			if k<8 and j%2==0:
				var d:=Vector3(cos(a),-.09,sin(a))
				_bough(foliage,p+d*rad*.32,a+(.63 if j%4==0 else -.63),rad*.57,h*.035,float(k+j)*1.7)
	_bough(foliage,top-Vector3.UP*h*.12,a0,h*.08,h*.037,3.17)

func _reed(st:SurfaceTool,p:Vector3,height:float,width:float,a:float,lean:float)->void:
	var d:=Vector3(cos(a),0.,sin(a))
	var side:=Vector3(-sin(a),0.,cos(a))
	var mid:=p+Vector3.UP*height*.53+d*height*lean*.22
	var top:=p+Vector3.UP*height+d*height*lean
	_emit_quad(st,p-side*width*.5,p+side*width*.5,mid-side*width*.36,mid+side*width*.36,Color(.48,.5,.6))
	_emit_tri(st,mid-side*width*.36,top,mid+side*width*.36,Color(.90,.9,.9))

func _reed_patch(st:SurfaceTool,p:Vector3,r:float,n:int,h:float)->void:
	for i in range(n):
		var angle:=rng.randf_range(0.,TAU)
		var dist:=sqrt(rng.randf())*r
		var base:=p+Vector3(cos(angle)*dist,0.,sin(angle)*dist*.65)
		_reed(st,base,h*rng.randf_range(.52,1.16),rng.randf_range(.014,.034),rng.randf_range(0.,TAU),rng.randf_range(.17,.52))

func _build_trees()->void:
	var wood:=SurfaceTool.new();wood.begin(Mesh.PRIMITIVE_TRIANGLES)
	var needles:=SurfaceTool.new();needles.begin(Mesh.PRIMITIVE_TRIANGLES)
	var grass:=SurfaceTool.new();grass.begin(Mesh.PRIMITIVE_TRIANGLES)
	for o in [
		[Vector3(-3.57,.25,-2.55),3.92,Vector2(-.45,-.10),2.],
		[Vector3(3.58,.24,-2.24),4.09,Vector2(.35,-.08),5.],
		[Vector3(-3.07,.26,-6.86),4.80,Vector2(-.39,.16),9.],
		[Vector3(2.29,.26,-7.),4.65,Vector2(.36,.20),12.],
		[Vector3(-6.47,.2,-1.17),4.55,Vector2(-.28,.26),17.],
		[Vector3(6.35,.18,-3.45),4.90,Vector2(.45,.18),23.],
		[Vector3(7.45,.18,1.45),4.2,Vector2(.43,.16),25.],
		[Vector3(-7.58,.23,4.1),3.75,Vector2(-.33,.10),31.]
	]:_bare_tree(wood,o[0],o[1],o[2],o[3])
	for o in [
		[Vector3(-4.37,.24,-7.),3.42,.98],[Vector3(-2.07,.27,-7.62),2.81,1.06],
		[Vector3(.42,.26,-7.9),2.78,1.0],[Vector3(3.9,.27,-7),3.18,1.02],
		[Vector3(3.09,.20,-7.81),2.47,.91],[Vector3(-6.87,.21,-1.93),3.31,1.05],
		[Vector3(7.,.22,-3.67),3.05,.97],[Vector3(7.89,.24,1.7),2.64,1.02],
		[Vector3(-8.5,.23,-8.37),3.6,.97],[Vector3(-9.51,.23,-8.4),2.78,.94],
		[Vector3(8.21,.25,-8.73),3.5,1.04],[Vector3(10.1,.25,-9.),3.18,.99],
		[Vector3(-12.45,.30,-4.73),3.87,.97],[Vector3(-13.8,.31,-5.16),3.29,.93],
		[Vector3(12.87,.30,-3.74),3.80,1.05],[Vector3(14.31,.31,-3.3),3.56,.96]
	]:_fir(wood,needles,o[0],o[1],o[2])
	for o in [
		[Vector3(-3.13,.26,-2.29),.48,62,.55],
		[Vector3(-3.42,.24,-2.8),.48,50,.68],
		[Vector3(3.24,.25,-2.22),.45,64,.72],
		[Vector3(3.11,.23,1.96),.48,48,.55],
		[Vector3(-3.24,.27,3.81),.46,60,.64],
		[Vector3(-3.72,.27,3.43),.55,60,.71],
		[Vector3(-6.2,.2,-1.25),.65,80,.76],
		[Vector3(6.24,.22,-3.38),.65,77,.80],
		[Vector3(-7.62,.22,4.2),.73,70,.79],
		[Vector3(-3.80,.30,-6.37),.52,64,.78],
		[Vector3(3.1,.27,-6.51),.50,65,.79]
	]:_reed_patch(grass,o[0],o[1],o[2],o[3])
	_finish_mesh(wood,shader_mat(WOOD_CODE),"SilhouetteBarkAndWinterTwigs")
	_finish_mesh(needles,shader_mat(FIR_CODE),"SnowLadenSculptedFirBoughs")
	_finish_mesh(grass,shader_mat(GRASS_CODE),"WinterOchreReeds")
const FLAKES_CODE="""
shader_type spatial;
render_mode unshaded,blend_mix,cull_disabled,depth_draw_never,fog_disabled,world_vertex_coords;
uniform float clock=0.;
uniform float strength=.45;
varying float fade;
void vertex(){
 float seed=fract(sin(float(INSTANCE_ID)*93.71+2.)*43758.5453);
 float base_y=MODEL_MATRIX[3].y;
 float y=mod(base_y-clock*(.44+.41*seed),8.5);
 VERTEX.y+=y-base_y;
 VERTEX.xz+=vec2(-.19,-.08)*(y-base_y)+vec2(.06,.035)*sin(clock*.8+seed*16.);
 float d=distance(CAMERA_POSITION_WORLD,VERTEX);
 fade=smoothstep(1.5,4.,d)*(1.-smoothstep(17.,29.,d))*smoothstep(.1,.7,y)*(1.-smoothstep(7.4,8.5,y));
}
void fragment(){
 float shape=1.-smoothstep(.15,.47,length(UV-.5));
 ALBEDO=vec3(.60,.72,.92);
 ALPHA=fade*strength*shape*.46;
}
"""
func _build_snow()->void:
	var quad:=QuadMesh.new();quad.size=Vector2(.027,.039)
	var mm:=MultiMesh.new()
	mm.transform_format=MultiMesh.TRANSFORM_3D
	mm.mesh=quad
	mm.instance_count=660
	for j in range(mm.instance_count):
		var p:=Vector3(rng.randf_range(-11.,11.),rng.randf_range(0.,8.5),rng.randf_range(-11.,11.))
		var facing:=Basis(Vector3.UP,rng.randf_range(-PI,PI))*Basis(Vector3.RIGHT,-.42)
		var size:=rng.randf_range(.61,1.6)
		var basis:=Basis(facing.x*size,facing.y*size,facing.z)
		mm.set_instance_transform(j,Transform3D(basis,p))
	snow_flakes=MultiMeshInstance3D.new()
	snow_flakes.name="QuietDriftingSnow"
	snow_flakes.multimesh=mm
	snow_flakes.layers=SURFACE_FX_LAYER
	snow_flakes.extra_cull_margin=12.
	snow_flakes.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	flakes_mat=shader_mat(FLAKES_CODE)
	snow_flakes.material_override=flakes_mat
	add_child(snow_flakes)

func set_lantern_position(pos:Vector3)->void:
	water_light=pos
	if ice_mat!=null:ice_mat.set_shader_parameter("lamp_position",water_light)

func animate(t:float,stage:int,skater_pos:Vector3,lantern_world:Vector3,heart_strength:float,reduced:bool=false)->void:
	if ice_mat==null:return
	# Restart reinitializes the colour progression rather than retaining aurora.
	var dt:=clampf(t-last_t,0.,.17)
	if t<last_t-.08:
		dark=0.
		sky_aurora=0.
		weather_clock=t
		scene_clock=t
	last_t=t
	weather_clock+=dt*(.29 if reduced else 1.)
	scene_clock+=dt*(.30 if reduced else 1.)
	var target_dark:float=[.00,.22,.40,.57,.81,.93,1.][clampi(stage,0,6)]
	var target_aurora:=0.
	if stage>=4:
		target_aurora=maxf(.14,clampf(heart_strength,0.,1.))
	if stage>=5:target_aurora=1.
	dark=move_toward(dark,target_dark,dt*.24)
	sky_aurora=move_toward(sky_aurora,target_aurora,dt*.53)
	water_light=lantern_world
	ice_mat.set_shader_parameter("clock",scene_clock)
	ice_mat.set_shader_parameter("dusk",dark)
	ice_mat.set_shader_parameter("aurora",sky_aurora)
	ice_mat.set_shader_parameter("heart_strength",heart_strength)
	ice_mat.set_shader_parameter("skater_position",skater_pos)
	ice_mat.set_shader_parameter("lamp_position",water_light)
	var values:=Vector3(roundf(dark*48.)/48.,roundf(sky_aurora*48.)/48.,floorf(scene_clock*4.)*.25)
	if values.x!=sky_cache.x:sky_mat.set_shader_parameter("night",values.x)
	if values.y!=sky_cache.y:sky_mat.set_shader_parameter("aurora",values.y)
	if values.z!=sky_cache.z:sky_mat.set_shader_parameter("clock",values.z)
	sky_cache=values
	sunset_weight=1.-smoothstep(.025,.52,dark)
	# Low western dusk key casts real diagonal, lengthened branches across the
	# lake. The fill stays blue; the warmer key recedes through the first circles.
	var key_position:=Vector3(-6.,10.,-4.).lerp(Vector3(-9.,4.6,-6.5),sunset_weight)
	if not key.position.is_equal_approx(key_position):
		key.position=key_position
		key.look_at(Vector3.ZERO)
	key.light_color=Color("#81a9e1").lerp(Color("#ffd0a3"),sunset_weight)
	key.light_energy=lerpf(.67,.94,sunset_weight)
	rim.light_color=Color("#8fabe0").lerp(Color("#9fbae9"),sunset_weight).lerp(Color("#7bcab5"),sky_aurora*.76)
	rim.light_energy=.43+.08*sunset_weight+.15*sky_aurora
	world.environment.ambient_light_color=Color("#81a0d6").lerp(Color("#95aadd"),sunset_weight)
	world.environment.ambient_light_energy=.41+.07*sunset_weight
	lantern_light.global_position=water_light
	lantern_light.light_energy=lerpf(.77,.91,sunset_weight)+.14*heart_strength
	snow_surface_mat.set_shader_parameter("night_color",dark)
	snow_surface_mat.set_shader_parameter("aurora_color",sky_aurora)
	snow_surface_mat.set_shader_parameter("lamp_world",water_light)
	flakes_mat.set_shader_parameter("clock",weather_clock)
	flakes_mat.set_shader_parameter("strength",(.51-.20*dark)*(.27 if reduced else 1.))
