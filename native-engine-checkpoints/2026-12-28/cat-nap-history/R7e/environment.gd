extends Node3D
## Native Cat Nap environment: exact local original playable dimensions, with
## real movable physical apertures, textile geometry, wood and cloth shaders.
const GRID_START:=Vector2(-2.0,-2.9)
const GRID_SHIFT:=Vector2(.5,.9)
const CELL:=1.0
const RUG_Y:=.05
const RUG_CENTER:=Vector2(0.,.1)
const RUG_HALF:=Vector2(2.75,3.5)
const RUG_CORNER:=.42
const SUN_SOURCE:=Vector3(-.55,1.,-.70)
const ROOF_Y:=5.25
const ROOF_EXTENT:=32.0
const OAK:Shader=preload("res://assets/environment/honey_oak.gdshader")
const ROSE:Shader=preload("res://assets/environment/woven_rose.gdshader")
const DUST:Shader=preload("res://assets/environment/sun_dust.gdshader")

var world_env:WorldEnvironment
var sun:DirectionalLight3D
var bounce:DirectionalLight3D
var blue_fill:DirectionalLight3D
var diffuse_pool:OmniLight3D
var oak_floor:MeshInstance3D
var rug:MeshInstance3D
var roof:MeshInstance3D
var fringes:MeshInstance3D
var dust:MultiMeshInstance3D
var floor_mat:ShaderMaterial
var rug_mat:ShaderMaterial
var current_grid:=GRID_START
var last_t:=0.
var dust_clock:=0.
var sun_strength:=1.
var rng:=RandomNumberGenerator.new()
var dust_specs:PackedVector4Array=PackedVector4Array()
var dust_size:PackedFloat32Array=PackedFloat32Array()
var apertures:Array[Dictionary]=[]
var frame_quads:=0
var blocker_quads:=0
var cast_quad_count:=0
# Actual aperture mesh arrays. The ray-verification script reads the saved
# native mesh, not only these analytic definitions.
var roof_vertices:PackedVector3Array=PackedVector3Array()
var roof_normals:PackedVector3Array=PackedVector3Array()
var roof_indices:PackedInt32Array=PackedInt32Array()

func _ready()->void:
	rng.seed=214073
	_build_lighting()
	_build_floor()
	_build_rug()
	_build_architecture()
	_build_sun_apertures()
	_build_dust()
	animate(0.,GRID_START,0,0.,false)

func _shader(s:Shader)->ShaderMaterial:
	var m:=ShaderMaterial.new()
	m.shader=s
	return m

func _material(col:Color,roughness:float=.8)->StandardMaterial3D:
	var m:=StandardMaterial3D.new()
	m.albedo_color=col
	m.roughness=roughness
	return m

func _light(label:String,position:Vector3,col:Color,energy:float)->DirectionalLight3D:
	var l:=DirectionalLight3D.new()
	l.name=label
	add_child(l)
	l.position=position
	l.look_at(Vector3.ZERO)
	l.light_color=col
	l.light_energy=energy
	l.shadow_enabled=false
	return l

func _build_lighting()->void:
	var e:=Environment.new()
	e.background_mode=Environment.BG_COLOR
	e.background_color=Color("#e0c5a8")
	e.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	e.ambient_light_color=Color("#e3d6d0")
	e.ambient_light_energy=.475
	e.reflected_light_source=Environment.REFLECTION_SOURCE_DISABLED
	e.tonemap_mode=Environment.TONE_MAPPER_ACES
	e.tonemap_exposure=1.0
	e.glow_enabled=true
	e.glow_intensity=.16
	e.glow_strength=.80
	e.glow_bloom=.006
	e.glow_hdr_threshold=1.25
	e.glow_hdr_scale=1.25
	world_env=WorldEnvironment.new()
	world_env.name="QuietAfternoonInTheCatRoom"
	world_env.environment=e
	add_child(world_env)
	# One real directional sunlight, with real occluders and cast shadows.
	# Its world vector agrees with the visible playable pane projection.
	sun=_light("TheOneWarmSkylight",SUN_SOURCE*14.,Color("#ffdcaf"),1.10)
	sun.light_specular=.10
	sun.shadow_enabled=true
	sun.shadow_bias=.026
	sun.shadow_normal_bias=.26
	sun.shadow_blur=.92
	# Solar apparent diameter, instead of a nearly point-like hard source.
	# Real mullions stay, but fur in their penumbra retains readable gradients.
	sun.light_angular_distance=.53
	sun.directional_shadow_mode=DirectionalLight3D.SHADOW_ORTHOGONAL
	sun.directional_shadow_max_distance=47.
	sun.directional_shadow_fade_start=.91
	# Broad room bounce lifts dark cats without erasing real aperture shadows.
	bounce=_light("WarmWoodDiffuseBounce",Vector3(4.0,5.7,6.8),Color("#f7d8c2"),.26)
	bounce.light_specular=.075
	blue_fill=_light("SoftBlueWindowFill",Vector3(-7.0,4.8,2.5),Color("#d4e3ef"),.25)
	blue_fill.light_specular=.065
	# Warm diffuse bounce from the sun-filled center of the room. This broad,
	# unshadowed low-energy pool restores near-cat dark details without
	# adding a second sun or uniformly washing the distant wood floor.
	diffuse_pool=OmniLight3D.new()
	diffuse_pool.name="LocalSkylightDiffuseBounce"
	diffuse_pool.light_color=Color("#ffe1c3")
	diffuse_pool.light_energy=.68
	diffuse_pool.light_specular=.035
	diffuse_pool.omni_range=7.4
	diffuse_pool.omni_attenuation=1.32
	diffuse_pool.shadow_enabled=false
	add_child(diffuse_pool)

func _build_floor()->void:
	var m:=PlaneMesh.new()
	m.size=Vector2(60.,60.)
	oak_floor=MeshInstance3D.new()
	oak_floor.name="LongHoneyOakFloor"
	oak_floor.mesh=m
	floor_mat=_shader(OAK)
	oak_floor.material_override=floor_mat
	oak_floor.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(oak_floor)

func _rug_ring(half:Vector2,r:float,y:float)->PackedVector3Array:
	var v:=PackedVector3Array()
	var centers:Array[Vector2]=[Vector2(half.x-r,half.y-r),Vector2(-half.x+r,half.y-r),Vector2(-half.x+r,-half.y+r),Vector2(half.x-r,-half.y+r)]
	for k in range(4):
		for i in range(13):
			var theta:=float(k)*PI*.5+PI*.5*float(i)/12.
			var p:=centers[k]+Vector2(cos(theta),sin(theta))*r+RUG_CENTER
			v.append(Vector3(p.x,y,p.y))
	return v

func _make_mesh(vertices:PackedVector3Array,normals:PackedVector3Array,idx:PackedInt32Array,colors:PackedColorArray=PackedColorArray())->ArrayMesh:
	var a:Array=[]
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX]=vertices
	a[Mesh.ARRAY_NORMAL]=normals
	a[Mesh.ARRAY_INDEX]=idx
	if not colors.is_empty():a[Mesh.ARRAY_COLOR]=colors
	var m:=ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a)
	return m

func _build_rug()->void:
	var ring_lower:=_rug_ring(RUG_HALF-Vector2(.028,.028),RUG_CORNER-.028,.003)
	var ring_mid:=_rug_ring(RUG_HALF,RUG_CORNER,.022)
	var ring_top:=_rug_ring(RUG_HALF,RUG_CORNER,RUG_Y)
	var rings:Array[PackedVector3Array]=[ring_lower,ring_mid,ring_top]
	var count:=ring_top.size()
	var verts:=PackedVector3Array()
	var norms:=PackedVector3Array()
	var indices:=PackedInt32Array()
	# True soft rolled textile edge. Top remains exactly RUG_Y at every point.
	for j in range(rings.size()):
		for i in range(count):
			var p:=rings[j][i]
			var side:=Vector3(p.x,0.,p.z-RUG_CENTER.y).normalized()
			if j==0:side=Vector3(side.x,-.24,side.z).normalized()
			if j==2:side=Vector3(side.x,.45,side.z).normalized()
			verts.append(p)
			norms.append(side)
	for j in range(2):
		for i in range(count):
			var a:=j*count+i
			var b:=j*count+(i+1)%count
			var c:=a+count
			var d:=b+count
			indices.append_array(PackedInt32Array([a,b,c,c,b,d]))
	var top_start:=verts.size()
	verts.append(Vector3(RUG_CENTER.x,RUG_Y,RUG_CENTER.y))
	norms.append(Vector3.UP)
	for p in ring_top:
		verts.append(p)
		norms.append(Vector3.UP)
	for i in range(count):
		indices.append_array(PackedInt32Array([top_start,top_start+1+i,top_start+1+(i+1)%count]))
	rug=MeshInstance3D.new()
	rug.name="RoseHerringboneWoolRugExactPlayableTop"
	rug.mesh=_make_mesh(verts,norms,indices)
	rug_mat=_shader(ROSE)
	rug.material_override=rug_mat
	add_child(rug)
	_build_binding_fringe()

func _build_binding_fringe()->void:
	var verts:=PackedVector3Array()
	var norms:=PackedVector3Array()
	var ids:=PackedInt32Array()
	var colors:=PackedColorArray()
	# Many short actual cotton tufts outside the two long playable end edges.
	# They are thin, flat, below rug top and never enter the puzzle cells.
	for end in [-1.,1.]:
		for i in range(122):
			var x:float=lerpf(-2.36,2.36,float(i)/121.)+rng.randf_range(-.008,.008)
			var root_z:float=RUG_CENTER.y+end*RUG_HALF.y
			var length:float=rng.randf_range(.076,.161)
			var sway:float=rng.randf_range(-.034,.034)
			var width:float=rng.randf_range(.009,.016)
			var hue:=Color("#d58d89").lerp(Color("#e8b29e"),rng.randf_range(0.,1.))
			var base:=verts.size()
			for j in range(4):
				var u:=float(j)/3.
				var z:float=root_z+end*(u*length-.010)
				var p:=Vector3(x+sway*u*u,.024-.015*u+.009*sin(PI*u),z)
				var w:float=width*(1.0-u*.55)
				verts.append(p+Vector3(w,0.,0.));verts.append(p-Vector3(w,0.,0.))
				norms.append(Vector3.UP);norms.append(Vector3.UP)
				colors.append(hue);colors.append(hue)
			for j in range(3):
				var a:=base+j*2
				ids.append_array(PackedInt32Array([a,a+2,a+1,a+1,a+2,a+3]))
	fringes=MeshInstance3D.new()
	fringes.name="HandTiedCottonFringe244Tufts"
	fringes.mesh=_make_mesh(verts,norms,ids,colors)
	var m:=_material(Color.WHITE,.94)
	m.vertex_color_use_as_albedo=true
	m.cull_mode=BaseMaterial3D.CULL_DISABLED
	fringes.material_override=m
	add_child(fringes)

func _box(parent:Node3D,label:String,size:Vector3,pos:Vector3,mat:Material,cast:bool=true)->MeshInstance3D:
	var mesh:=BoxMesh.new()
	mesh.size=size
	var item:=MeshInstance3D.new()
	item.name=label
	item.mesh=mesh
	item.material_override=mat
	item.position=pos
	if not cast:item.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(item)
	return item

func _build_architecture()->void:
	# Only the very distant back edge is furnished. Catted play area is
	# deliberately open; the roof is never visible to the overhead camera.
	var back:=Node3D.new()
	back.name="FarRoomWallAndWindowTrim"
	add_child(back)
	var plaster:=_material(Color("#ead8bd"),.96)
	var trim:=_material(Color("#aa724c"),.73)
	var wood:=_material(Color("#c69a6c"),.68)
	var glass:=_material(Color("#c4d4db"),.32)
	glass.metallic=.05
	# Back wall beyond the original chair/shelf, with a real recess, glazed
	# window and modest mullions. It never casts a competing direct shadow.
	_box(back,"LowerWarmPlaster",Vector3(23.,.94,.14),Vector3(-.8,.47,-9.05),plaster,false)
	_box(back,"LeftPlaster",Vector3(9.7,1.55,.14),Vector3(-7.45,1.715,-9.05),plaster,false)
	_box(back,"RightPlaster",Vector3(9.7,1.55,.14),Vector3(5.85,1.715,-9.05),plaster,false)
	_box(back,"TopLintel",Vector3(23.,.42,.14),Vector3(-.8,2.69,-9.05),plaster,false)
	_box(back,"OldOakBaseboard",Vector3(23.,.13,.11),Vector3(-.8,.066,-8.93),trim,false)
	_box(back,"RecessedWarmWindowGlass",Vector3(3.48,1.51,.025),Vector3(-.80,1.718,-9.04),glass,false)
	_box(back,"WindowLedge",Vector3(3.70,.12,.28),Vector3(-.8,.943,-8.93),wood,false)
	for j in range(5):
		_box(back,"RearWindowVerticalMullion%d"%j,Vector3(.061,1.54,.10),Vector3(-2.54+3.48*float(j)/4.,1.72,-8.93),wood,false)
	for j in range(3):
		_box(back,"RearWindowHorizontalMullion%d"%j,Vector3(3.56,.065,.105),Vector3(-.8,.965+1.51*float(j)/2.,-8.93),wood,false)

func _roof_point(x:float,z:float)->Vector3:
	# Place the actual blocker on the incoming solar ray for the indicated
	# projected position on the rug. This is independent of camera orientation.
	var off:=Vector2(SUN_SOURCE.x,SUN_SOURCE.z)*(ROOF_Y-RUG_Y)/SUN_SOURCE.y
	return Vector3(x+off.x,ROOF_Y,z+off.y)

func _roof_quad(x0:float,x1:float,z0:float,x2:float,x3:float,z1:float)->void:
	if minf(x1-x0,x3-x2)<.00001 or z1-z0<.00001:return
	var at:=roof_vertices.size()
	roof_vertices.append_array(PackedVector3Array([_roof_point(x0,z0),_roof_point(x1,z0),_roof_point(x3,z1),_roof_point(x2,z1)]))
	for i in range(4):roof_normals.append(Vector3.UP)
	roof_indices.append_array(PackedInt32Array([at,at+1,at+2,at,at+2,at+3]))
	cast_quad_count+=1

func _edge(a:Dictionary,z:float,far_side:bool=false)->float:
	return float(a["x"])+float(a["shear"])*(z-float(a["z"]))+(float(a["nx"])*float(a["dx"]) if far_side else 0.)

func _build_sun_apertures()->void:
	# Three openings, all in the same architectural roof plane and on the
	# same real light rays: two slanted far windows and the exact 4x4 skylight.
	# The plane is invisible to observers but not the directional shadow map.
	apertures=[
		{"x":-12.6,"z":-3.3,"nx":5,"nz":3,"dx":1.3,"dz":1.1,"shear":.62,"width":.062},
		{"x":-5.4,"z":-7.9,"nx":5,"nz":3,"dx":1.3,"dz":1.1,"shear":.62,"width":.062},
		{"x":GRID_START.x,"z":GRID_START.y,"nx":4,"nz":4,"dx":CELL,"dz":CELL,"shear":0.,"width":.066}
	]
	var bounds:Array[float]=[-ROOF_EXTENT,ROOF_EXTENT]
	for a in apertures:
		bounds.append(float(a["z"]))
		bounds.append(float(a["z"])+float(a["nz"])*float(a["dz"]))
	bounds.sort()
	# Partition the broad roof into trapezoids around the three disjoint
	# window openings. No giant solid plane crosses an aperture.
	for i in range(bounds.size()-1):
		var z0:=bounds[i];var z1:=bounds[i+1]
		if z1-z0<.00001:continue
		var mid:=(z0+z1)*.5
		var left0:=-ROOF_EXTENT;var left1:=-ROOF_EXTENT
		for a in apertures:
			var low:float=a["z"]
			var high:float=low+float(a["nz"])*float(a["dz"])
			if mid<=low or mid>=high:continue
			var before:=cast_quad_count
			_roof_quad(left0,_edge(a,z0),z0,left1,_edge(a,z1),z1)
			blocker_quads+=cast_quad_count-before
			left0=_edge(a,z0,true)
			left1=_edge(a,z1,true)
		var before:=cast_quad_count
		_roof_quad(left0,ROOF_EXTENT,z0,left1,ROOF_EXTENT,z1)
		blocker_quads+=cast_quad_count-before
	for window in apertures:
		var z0:float=window["z"]
		var z1:float=z0+float(window["nz"])*float(window["dz"])
		var width:float=window["width"]
		for i in range(int(window["nx"])+1):
			var offset:float=float(i)*float(window["dx"])
			var x0:=_edge(window,z0)+offset
			var x1:=_edge(window,z1)+offset
			var before:=cast_quad_count
			_roof_quad(x0-width*.5,x0+width*.5,z0,x1-width*.5,x1+width*.5,z1)
			frame_quads+=cast_quad_count-before
		for i in range(int(window["nz"])+1):
			var z:=z0+float(i)*float(window["dz"])
			var za:=maxf(z0,z-width*.5)
			var zb:=minf(z1,z+width*.5)
			var before:=cast_quad_count
			_roof_quad(_edge(window,za),_edge(window,za,true),za,_edge(window,zb),_edge(window,zb,true),zb)
			frame_quads+=cast_quad_count-before
	roof=MeshInstance3D.new()
	roof.name="ArchitecturalSkylightAndSideWindowsShadowOnly"
	roof.mesh=_make_mesh(roof_vertices,roof_normals,roof_indices)
	var m:=_material(Color.WHITE,.8)
	m.cull_mode=BaseMaterial3D.CULL_DISABLED
	roof.material_override=m
	roof.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY
	add_child(roof)

func _build_dust()->void:
	dust=MultiMeshInstance3D.new()
	dust.name="QuietSunshaftDust"
	var mm:=MultiMesh.new()
	mm.transform_format=MultiMesh.TRANSFORM_3D
	mm.use_colors=true
	var mesh:=SphereMesh.new()
	mesh.radius=1.;mesh.height=2.;mesh.radial_segments=7;mesh.rings=4
	mm.mesh=mesh
	mm.instance_count=52
	dust.multimesh=mm
	dust.material_override=_shader(DUST)
	dust.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(dust)
	for i in range(mm.instance_count):
		var x:=rng.randf_range(.13,3.87)
		var z:=rng.randf_range(.13,3.87)
		var h:=rng.randf_range(.15,3.65)
		var phase:=rng.randf_range(0.,TAU)
		dust_specs.append(Vector4(x,z,h,phase))
		dust_size.append(rng.randf_range(.006,.013))

func _update_dust(reduced:bool,sleepy:float)->void:
	var mm:=dust.multimesh
	mm.visible_instance_count=24 if reduced else mm.instance_count
	var clock:=0. if reduced else dust_clock
	for i in range(mm.visible_instance_count):
		var spec:=dust_specs[i]
		var h:=fposmod(spec.z+clock*.032+.14*sin(clock*.31+spec.w),3.65)+.18
		var p:=Vector3(current_grid.x+spec.x+SUN_SOURCE.x/SUN_SOURCE.y*(h-RUG_Y)+.10*sin(spec.w+clock*.27),h,current_grid.y+spec.y+SUN_SOURCE.z/SUN_SOURCE.y*(h-RUG_Y)+.09*cos(spec.w+clock*.22))
		var size:=dust_size[i]
		mm.set_instance_transform(i,Transform3D(Basis.IDENTITY.scaled(Vector3.ONE*size),p))
		var alpha:float=(.039+.106*(.5+.5*sin(spec.w+clock*.73)))*(1.-.25*sleepy)*(.52 if reduced else 1.)
		mm.set_instance_color(i,Color(1.,.78,.48,alpha))

func animate(t:float,grid_origin:Vector2,stage:int,sleepy:float,reduced:bool=false)->void:
	if roof==null:return
	var dt:=clampf(t-last_t,0.,.13)
	if t<last_t-.05:dust_clock=0.
	last_t=t
	if not reduced:dust_clock+=dt
	current_grid=grid_origin
	var delta:=current_grid-GRID_START
	roof.position=Vector3(delta.x,0.,delta.y)
	var calm:=clampf(sleepy,0.,1.)
	sun_strength=1.-.13*calm
	sun.light_energy=1.10*sun_strength
	sun.light_color=Color("#ffdcaf").lerp(Color("#ffd2a6"),calm*.65)
	bounce.light_energy=.26-.018*calm
	blue_fill.light_energy=.25-.022*calm
	world_env.environment.ambient_light_energy=.475-.014*calm
	diffuse_pool.position=Vector3(current_grid.x+2.+SUN_SOURCE.x*.9,2.65,current_grid.y+2.+SUN_SOURCE.z*.9)
	diffuse_pool.light_energy=.68-.055*calm
	floor_mat.set_shader_parameter("grid_origin",current_grid)
	floor_mat.set_shader_parameter("sun_strength",sun_strength)
	rug_mat.set_shader_parameter("grid_origin",current_grid)
	rug_mat.set_shader_parameter("sun_strength",sun_strength)
	_update_dust(reduced,calm)

func get_environment_state()->Dictionary:
	return {"grid_origin":str(current_grid),"roof_world_offset":str(roof.position),"rug_y":RUG_Y,"rug_full_width":RUG_HALF.x*2.,"rug_full_depth":RUG_HALF.y*2.,"shadow_caster_mode":roof.cast_shadow,"shadow_frame_quads":frame_quads,"shadow_blocker_quads":blocker_quads,"sun_direction":str(-sun.global_transform.basis.z),"sun_energy":sun.light_energy,"beam_direction":str(SUN_SOURCE.normalized()),"sun_intensity_factor":sun_strength,"local_diffuse_position":str(diffuse_pool.position),"local_diffuse_energy":diffuse_pool.light_energy,"local_diffuse_shadow":diffuse_pool.shadow_enabled,"dust_visible_count":dust.multimesh.visible_instance_count}
