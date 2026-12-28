extends Node3D
## The wet miniature arcade street. The pavement, actual planar reflection,
## local warm/cold pools and rain are independent of gameplay props.
const Architecture=preload("res://assets/environment/arcade_architecture.gd")
const ROAD_SHADER:Shader=preload("res://assets/environment/wet_asphalt.gdshader")
const TILE_SHADER:Shader=preload("res://assets/environment/street_tiles.gdshader")
const SKY_SHADER:Shader=preload("res://assets/environment/tokyo_night.gdshader")
const RAIN_SHADER:Shader=preload("res://assets/environment/fine_rain.gdshader")
const MOON_SHADER:Shader=preload("res://assets/environment/quiet_moon.gdshader")
const MOON_CENTER:=Vector3(-6.2,-2.1,-37.2)
const ROAD_LAYER:=1<<16
const WEATHER_LAYER:=1<<17
const GAME_UI_LAYER:=1<<18
const STAGE_Y:=.16
const STAGE_X0:=-5.
const STAGE_X1:=3.6
const STAGE_Z0:=-5.
const STAGE_Z1:=3.1
const ROAD_Z0:=-5.
const ROAD_Z1:=6.45
const MACHINE_CENTER:=Vector3(1.25,.16,1.45)
const FRONT_STAND:=Vector3(0.,.16,2.74)
var world_env:WorldEnvironment
var arch:Architecture
var road:MeshInstance3D
var sidewalk:MeshInstance3D
var road_mat:ShaderMaterial
var tile_mat:ShaderMaterial
var inside_mat:ShaderMaterial
var sky_mat:ShaderMaterial
var moon:MeshInstance3D
var moon_mat:ShaderMaterial
var rain:MultiMeshInstance3D
var rain_mat:ShaderMaterial
var warm_front:SpotLight3D
var street_lamp:SpotLight3D
var moon_fill:DirectionalLight3D
var pools:Array[Dictionary]=[]
var rng:=RandomNumberGenerator.new()
var primary_cam:Camera3D
var mirror_camera:Camera3D
var mirror_view:SubViewport
var reflection_stress:=0.
var reflection_frame:=0
var reflection_fallback:=false
var reflection_off:=false
var reflection_last_size:=Vector2i.ZERO
var rain_value:=1.
var clear_value:=0.
var sky_clear_sent:=-1.
var storm_clock:=0.
var last_t:=0.
var rain_normal_count:=1380
var road_asset_count:=0
var tactile_count:=0
var is_reduced:=false

func _ready()->void:
	rng.seed=866429
	_build_lighting()
	_build_ground()
	arch=Architecture.new()
	arch.name="NativeArcadeArchitecture"
	add_child(arch)
	arch.build()
	_build_moon()
	_build_rain()
	animate(0.,0,1.,0.,false)
	call_deferred("_build_reflection")

func _shader(sh:Shader)->ShaderMaterial:
	var m:=ShaderMaterial.new()
	m.shader=sh
	return m
func _mat(c:String,rough:float=.72,metal:float=.0)->StandardMaterial3D:
	var m:=StandardMaterial3D.new()
	m.albedo_color=Color(c)
	m.roughness=rough
	m.metallic=metal
	return m

func _omni(label:String,p:Vector3,c:String,energy:float,reach:float,specular:float=.12,calm_gain:float=.0)->OmniLight3D:
	var l:=OmniLight3D.new()
	l.name=label
	l.position=p
	l.light_color=Color(c)
	l.light_energy=energy
	l.omni_range=reach
	l.omni_attenuation=1.13
	l.light_specular=specular
	l.shadow_enabled=false
	add_child(l)
	pools.append({"node":l,"energy":energy,"calm_gain":calm_gain})
	return l

func _spot(label:String,p:Vector3,target:Vector3,c:String,energy:float,reach:float,angle:float,shadows:bool)->SpotLight3D:
	var l:=SpotLight3D.new()
	l.name=label
	l.position=p
	l.light_color=Color(c)
	l.light_energy=energy
	l.spot_range=reach
	l.spot_angle=angle
	l.spot_attenuation=1.13
	l.spot_angle_attenuation=.68
	l.light_specular=.12
	l.shadow_enabled=shadows
	l.shadow_bias=.037
	l.shadow_normal_bias=.32
	l.shadow_blur=1.20
	l.light_size=.12
	add_child(l)
	l.look_at(target)
	return l

func _build_lighting()->void:
	var e:=Environment.new()
	e.background_mode=Environment.BG_SKY
	var sky:=Sky.new()
	sky.radiance_size=Sky.RADIANCE_SIZE_32
	sky.process_mode=Sky.PROCESS_MODE_QUALITY
	sky_mat=_shader(SKY_SHADER)
	sky.sky_material=sky_mat
	e.sky=sky
	e.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	e.ambient_light_color=Color("#a19bc5")
	e.ambient_light_energy=.39
	e.reflected_light_source=Environment.REFLECTION_SOURCE_DISABLED
	e.tonemap_mode=Environment.TONE_MAPPER_ACES
	e.tonemap_exposure=1.0
	e.glow_enabled=true
	e.glow_intensity=.62
	e.glow_strength=.88
	e.glow_bloom=.021
	e.glow_hdr_threshold=1.0
	e.glow_hdr_scale=1.43
	e.fog_enabled=true
	e.fog_mode=Environment.FOG_MODE_EXPONENTIAL
	e.fog_density=.0035
	e.fog_light_color=Color("#473b61")
	e.fog_light_energy=.68
	e.fog_sky_affect=.06
	world_env=WorldEnvironment.new()
	world_env.name="IndigoWetTokyoEvening"
	world_env.environment=e
	add_child(world_env)
	moon_fill=DirectionalLight3D.new()
	moon_fill.name="SoftBlueNightFill"
	moon_fill.light_color=Color("#a2b9f2")
	moon_fill.light_energy=.44
	moon_fill.light_specular=.09
	moon_fill.shadow_enabled=false
	add_child(moon_fill)
	moon_fill.position=Vector3(4.8,7.,7.5)
	moon_fill.look_at(Vector3(0.,1.,0.))
	# Real warm entry light, physically localized on the dry threshold and
	# actual front sidewalk where the small visitors stand.
	warm_front=_spot("WarmEntranceActualShadow",Vector3(-.70,2.82,1.11),Vector3(.25,.18,2.53),"#ffcf9e",3.95,6.20,71.,true)
	street_lamp=_spot("AmberUtilityLamp",Vector3(-4.16,3.58,2.65),Vector3(-3.83,.02,3.55),"#ffc486",2.75,5.50,61.,false)
	# Individually limited neon spill. High walls keep their cool/dim volume
	# while the physical awning and children's faces remain warmly readable.
	for i in range(3):
		_omni("MagentaSignSpill%d"%i,Vector3(-3.0+float(i)*1.83,4.32,1.15),"#ed559f",.74,3.55,.07)
	_omni("CornerCyanSignSpill",Vector3(2.62,4.1,.83),"#48c7df",.75,3.45,.09)
	_omni("CornerBlueStoreSpill",Vector3(2.42,2.28,.44),"#70b3e3",.67,3.4,.08)
	for i in range(3):
		var c:PackedStringArray=PackedStringArray(["#f7a6c8","#f5bb87","#97cadd"])
		_omni("WarmArcadeInterior%d"%i,Vector3(-3.0+float(i)*1.57,2.28,.15),c[i],1.02,3.0,.06,.07)
	_omni("CabinetFrontFaceSoftBounce",Vector3(.90,1.77,2.45),"#e8cef3",.58,3.2,.05,.06)
	_omni("VendingWindowGentleSpill",Vector3(3.18,1.08,-1.90),"#c5dcf0",.54,2.3,.08)
	_omni("FestoonRoofWarmPool",Vector3(-1.87,6.13,.11),"#ffbd78",.68,3.0,.07,.04)
	_omni("RabbitRoofWarmEdge",Vector3(1.18,6.92,1.1),"#ffd2d9",.69,2.9,.06,.04)
	# Quiet cool skylight bounce on the rear water tank and upper roof, not a
	# third front sign light. Keeps the miniature silhouette from crushing.
	_omni("RoofSlateSkyBounce",Vector3(-2.75,7.9,-1.42),"#a0aceb",.87,4.80,.07,.04)

func _ground_mesh(label:String,m:Mesh,mat:Material,p:Vector3)->MeshInstance3D:
	var n:=MeshInstance3D.new()
	n.name=label
	n.mesh=m
	n.material_override=mat
	n.position=p
	n.layers=ROAD_LAYER
	n.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(n)
	road_asset_count+=1
	return n
func _ground_box(label:String,p:Vector3,s:Vector3,mat:Material)->MeshInstance3D:
	var m:=BoxMesh.new();m.size=s
	return _ground_mesh(label,m,mat,p)
func _make_tiles(color:String,size:Vector2,kind:float)->ShaderMaterial:
	var m:=_shader(TILE_SHADER)
	m.set_shader_parameter("tint",Color(color))
	m.set_shader_parameter("tile_size",size)
	m.set_shader_parameter("pattern_kind",kind)
	return m

func _build_ground()->void:
	var depth:=ROAD_Z1-ROAD_Z0
	var z:=.5*(ROAD_Z0+ROAD_Z1)
	var foundation:=_shader(Architecture.WALL)
	foundation.set_shader_parameter("tint",Color("#514763"))
	foundation.set_shader_parameter("tiled",0.0)
	foundation.set_shader_parameter("weather",.82)
	var asphalt_edge:=_mat("#32334c",.73,.06)
	_ground_box("MiniatureStreetLowerDiorama",Vector3(0.,-.66,z),Vector3(10.12,.89,depth+.12),foundation)
	_ground_box("AsphaltRoadSubstrate",Vector3(0.,-.142,z),Vector3(10.0,.282,depth),asphalt_edge)
	road_mat=_shader(ROAD_SHADER)
	var road_plane:=PlaneMesh.new()
	road_plane.size=Vector2(10.,depth)
	road=_ground_mesh("RealPlanarMirrorPuddledAsphalt",road_plane,road_mat,Vector3(0.,0.,z))
	tile_mat=_make_tiles("#75718d",Vector2(.40,.40),.8)
	inside_mat=_make_tiles("#726187",Vector2(.50,.50),.35)
	sidewalk=_ground_box("RaisedSidewalkExactOriginalPlatform",Vector3((STAGE_X0+STAGE_X1)*.5,STAGE_Y*.5,(STAGE_Z0+STAGE_Z1)*.5),Vector3(STAGE_X1-STAGE_X0,STAGE_Y,STAGE_Z1-STAGE_Z0),tile_mat)
	var curb:=_mat("#8c8ba5",.66,.07)
	_ground_box("FrontRoundedCurbStone",Vector3((STAGE_X0+STAGE_X1)*.5,.078,STAGE_Z1),Vector3(STAGE_X1-STAGE_X0+.02,.158,.12),curb)
	_ground_box("RightCurbStone",Vector3(STAGE_X1,.078,(STAGE_Z0+STAGE_Z1)*.5),Vector3(.12,.158,STAGE_Z1-STAGE_Z0),curb)
	_ground_box("ShopCheckerboardInteriorFloor",Vector3((-4.3+2.2)*.5,.183,(-4.3+.7)*.5),Vector3(6.5,.045,5.),inside_mat)
	# Repeated actual tactile ceramic stones and small relief bumps; all
	# visually above the stage but below the real actor/contact anchors.
	var centers:Array[Vector3]=[]
	for i in range(26):centers.append(Vector3(-4.84+float(i)*.32,STAGE_Y+.007,2.72))
	for i in range(24):centers.append(Vector3(3.20,STAGE_Y+.007,2.40-float(i)*.32))
	tactile_count=centers.size()
	var mat:=_mat("#bda053",.79,.02)
	var box:=BoxMesh.new();box.size=Vector3(.286,.014,.286)
	var mm:=MultiMesh.new();mm.transform_format=MultiMesh.TRANSFORM_3D;mm.mesh=box;mm.instance_count=centers.size()
	var n:=MultiMeshInstance3D.new()
	n.name="FiftyTactileYellowTiles"
	n.multimesh=mm;n.material_override=mat;n.layers=ROAD_LAYER
	n.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(n)
	for i in range(centers.size()):mm.set_instance_transform(i,Transform3D(Basis.IDENTITY,centers[i]))
	var bumps:=MultiMesh.new();bumps.transform_format=MultiMesh.TRANSFORM_3D
	var disc:=CylinderMesh.new();disc.top_radius=.021;disc.bottom_radius=.025;disc.height=.009;disc.radial_segments=8
	bumps.mesh=disc;bumps.instance_count=centers.size()*9
	var d:=MultiMeshInstance3D.new();d.name="IndividualTactileCeramicDots"
	d.multimesh=bumps;d.material_override=_mat("#d6b365",.85,.02);d.layers=ROAD_LAYER;d.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(d)
	for i in range(centers.size()):
		for j in range(9):
			var p:Vector3=centers[i]+Vector3((float(j%3)-1.)*.064,.010,(floorf(float(j)/3.)-1.)*.064)
			bumps.set_instance_transform(i*9+j,Transform3D(Basis.IDENTITY,p))
	# Actual small storm drains and a recessed base-layer detail; not
	# another road overlay and never in the interaction lanes.
	var grill:=_mat("#252839",.59,.35)
	for x in [-3.40,2.61]:
		_ground_box("SunkenSidewalkDrain",Vector3(x,.001,3.22),Vector3(.54,.016,.22),grill)
		for i in range(8):
			_ground_box("DrainGrilleLine",Vector3(x-.22+float(i)*.062,.012,3.22),Vector3(.016,.012,.198),curb)
	for x in [-3.0,2.4]:
		var m:=CylinderMesh.new();m.top_radius=.146;m.bottom_radius=.146;m.height=.035;m.radial_segments=20
		var plate:=_ground_mesh("BaseRecessDarkDrain",m,grill,Vector3(x,-.64,ROAD_Z1+.057))
		plate.rotation.x=PI*.5

func _build_moon()->void:
	var sphere:=SphereMesh.new()
	sphere.radius=1.55
	sphere.height=3.10
	sphere.radial_segments=48
	sphere.rings=24
	moon=MeshInstance3D.new()
	moon.name="QuietDistantMoonFixedWorld"
	moon.mesh=sphere
	moon.position=MOON_CENTER
	moon.layers=WEATHER_LAYER
	moon.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	moon_mat=_shader(MOON_SHADER)
	moon.material_override=moon_mat
	moon.visible=false
	add_child(moon)

func _build_rain()->void:
	rain=MultiMeshInstance3D.new()
	rain.name="RealSpatialRainFineStreaks"
	var mm:=MultiMesh.new()
	mm.transform_format=MultiMesh.TRANSFORM_3D
	mm.use_custom_data=true
	var q:=QuadMesh.new();q.size=Vector2(2.,1.)
	mm.mesh=q
	mm.instance_count=rain_normal_count
	rain.multimesh=mm
	rain_mat=_shader(RAIN_SHADER)
	rain.material_override=rain_mat
	rain.layers=WEATHER_LAYER
	rain.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	rain.custom_aabb=AABB(Vector3(-10.,-2.,-10.),Vector3(20.,18.,20.))
	add_child(rain)
	for i in range(mm.instance_count):
		var p:=Vector3(rng.randf_range(-8.8,8.8),0.,rng.randf_range(-8.,9.0))
		mm.set_instance_transform(i,Transform3D(Basis.IDENTITY,p))
		mm.set_instance_custom_data(i,Color(rng.randf(),rng.randf(),rng.randf(),rng.randf()))

func _build_reflection()->void:
	if DisplayServer.get_name()=="headless" or OS.get_cmdline_user_args().has("--no-arcade-reflection"):return
	mirror_view=SubViewport.new()
	mirror_view.name="ActualWetStreetPlanarReflection"
	mirror_view.size=Vector2i(768,432)
	mirror_view.transparent_bg=true
	mirror_view.render_target_update_mode=SubViewport.UPDATE_DISABLED
	mirror_view.msaa_3d=Viewport.MSAA_2X
	mirror_view.positional_shadow_atlas_size=0
	mirror_view.gui_disable_input=true
	mirror_view.world_3d=get_world_3d()
	add_child(mirror_view)
	mirror_camera=Camera3D.new()
	mirror_camera.name="TrueMirrorOfCurrentDirectorCamera"
	mirror_camera.cull_mask=((1<<20)-1)&~(ROAD_LAYER|WEATHER_LAYER|GAME_UI_LAYER)
	mirror_view.add_child(mirror_camera)
	mirror_camera.make_current()
	road_mat.set_shader_parameter("mirror_tex",mirror_view.get_texture())

func set_reflection_camera(camera:Camera3D)->void:
	primary_cam=camera
func sync_reflection(camera:Camera3D)->void:
	primary_cam=camera

func _process(delta:float)->void:
	if not is_instance_valid(mirror_camera):return
	var vp:=get_viewport()
	var cam:=primary_cam if is_instance_valid(primary_cam) else vp.get_camera_3d()
	if not is_instance_valid(cam) or cam==mirror_camera:return
	reflection_frame+=1
	if reflection_frame>120:
		reflection_stress=clampf(reflection_stress+(1. if delta>.035 else -.16),0.,40.)
		if reflection_stress>17. and not reflection_fallback:
			reflection_fallback=true
			reflection_stress=0.
		elif reflection_stress>29. and reflection_fallback:reflection_off=true
	if vp.scaling_3d_scale<.83 or reflection_off:
		mirror_view.render_target_update_mode=SubViewport.UPDATE_DISABLED
		road_mat.set_shader_parameter("mirror_amount",0.)
		return
	var high:=vp.scaling_3d_scale>.95 and not reflection_fallback
	var stride:=2 if high else 3
	if is_reduced:stride=maxi(stride,3)
	road_mat.set_shader_parameter("mirror_amount",1.)
	if (reflection_frame-1)%stride!=0:return
	var view_size:=vp.get_visible_rect().size
	var width:=768 if high else 512
	var actual:=Vector2i(width,clampi(roundi(float(width)*view_size.y/maxf(1.,view_size.x)),96,width))
	if view_size.y>view_size.x:
		actual=Vector2i(clampi(roundi(float(width)*view_size.x/maxf(1.,view_size.y)),96,width),width)
	if mirror_view.size!=actual:mirror_view.size=actual
	var aa:=Viewport.MSAA_2X if high else Viewport.MSAA_DISABLED
	if mirror_view.msaa_3d!=aa:mirror_view.msaa_3d=aa
	if reflection_last_size!=actual:
		reflection_last_size=actual
		print("ARCADE_MIRROR actual=",actual," msaa=",mirror_view.msaa_3d," fallback=",reflection_fallback," stride=",stride)
	mirror_camera.projection=cam.projection
	mirror_camera.keep_aspect=cam.keep_aspect
	mirror_camera.fov=cam.fov
	mirror_camera.size=cam.size
	mirror_camera.near=cam.near
	mirror_camera.far=minf(cam.far,115.)
	mirror_camera.cull_mask=cam.cull_mask&~(ROAD_LAYER|WEATHER_LAYER|GAME_UI_LAYER)
	# This is a physical reflected camera at y=-camera.y. No model squash
	# or screen-tracked sign. A single horizontal flip samples the viewport.
	var t:=cam.global_transform.orthonormalized()
	var flip:=Vector3(1.,-1.,1.)
	mirror_camera.global_transform=Transform3D(Basis(-t.basis.x*flip,t.basis.y*flip,t.basis.z*flip),t.origin*flip)
	mirror_view.render_target_update_mode=SubViewport.UPDATE_ONCE

func get_reflection_state()->Dictionary:
	if not is_instance_valid(mirror_view):return {"enabled":false,"backend":DisplayServer.get_name(),"reason":"headless_or_disabled"}
	return {"enabled":not reflection_off and get_viewport().scaling_3d_scale>=.83,"size":str(mirror_view.size),"msaa":mirror_view.msaa_3d,"fallback":reflection_fallback,"real_backend":DisplayServer.get_name(),"cull_mask":mirror_camera.cull_mask,"mirrored_camera_y":mirror_camera.global_position.y}

func animate(t:float,stage:int,rain_strength:float,celebrate:float,reduced:bool=false)->void:
	if rain==null:return
	var dt:=clampf(t-last_t,0.,.12)
	if t<last_t-.06:storm_clock=0.
	last_t=t
	is_reduced=reduced
	storm_clock+=dt*(.20 if reduced else 1.)
	rain_value=clampf(rain_strength,0.,1.)
	clear_value=1.-rain_value
	var happy:=clampf(celebrate,0.,1.)
	rain.visible=rain_value>.018
	rain.multimesh.visible_instance_count=410 if reduced else rain_normal_count
	rain_mat.set_shader_parameter("rain_strength",rain_value)
	rain_mat.set_shader_parameter("rain_clock",storm_clock)
	rain_mat.set_shader_parameter("reduced",1. if reduced else 0.)
	road_mat.set_shader_parameter("rain_strength",rain_value)
	road_mat.set_shader_parameter("rain_clock",storm_clock)
	road_mat.set_shader_parameter("clear_amount",clear_value)
	tile_mat.set_shader_parameter("rain_strength",.30+.70*rain_value)
	inside_mat.set_shader_parameter("rain_strength",.0)
	if absf(clear_value-sky_clear_sent)>.022 or (clear_value==1. and sky_clear_sent<.999) or (clear_value==0. and sky_clear_sent>0.):
		sky_mat.set_shader_parameter("cleared",clear_value)
		sky_clear_sent=clear_value
	moon.visible=clear_value>.10
	moon_mat.set_shader_parameter("reveal",smoothstep(.12,.76,clear_value))
	warm_front.light_energy=3.95+.25*clear_value+.17*happy
	street_lamp.light_energy=2.75+.10*clear_value
	moon_fill.light_energy=.44+.10*clear_value
	world_env.environment.ambient_light_energy=.39+.023*clear_value
	for pool in pools:
		var l:OmniLight3D=pool["node"]
		l.light_energy=float(pool["energy"])+float(pool["calm_gain"])*happy
	arch.animate(t,happy,reduced)

func get_environment_state()->Dictionary:
	return {"road_top":0.,"road_z_end":ROAD_Z1,"stage_height":STAGE_Y,"stage_extents":[STAGE_X0,STAGE_X1,STAGE_Z0,STAGE_Z1],"machine_center":str(MACHINE_CENTER),"front_stand":str(FRONT_STAND),"rain":rain_value,"clear":clear_value,"rain_visible":rain.visible,"rain_instances":rain.multimesh.visible_instance_count,"fixed_moon_world":str(moon.position),"moon_visible":moon.visible,"tactile_tiles":tactile_count,"road_meshes":road_asset_count,"native_architecture_meshes":arch.opaque_count,"native_background_arcades":arch.arcade_count,"native_sign_bounds":arch.sign_text_bounds,"real_reflection":get_reflection_state()}
