extends Node3D
## R8 original picture-book room. The play-plane remains exactly .05,
## and the actual shifted 4x4 board + all waiting slots remain unobstructed.
const GRID_START:=Vector2(-2.0,-2.9)
const GRID_SHIFT:=Vector2(.5,.9)
const CELL:=1.0
const RUG_Y:=.05
const RUG_CENTER:=Vector2(.20,.175)
const RUG_HALF:=Vector2(2.70,3.475)
const RUG_CORNER:=.56
const SUN_SOURCE:=Vector3(-.42,1.,-.46)
const ROOF_Y:=5.5
const ROOF_EXTENT:=30.0
const OAK:Shader=preload("res://assets/environment/honey_oak.gdshader")
const ROSE:Shader=preload("res://assets/environment/woven_rose.gdshader")
var world_env:WorldEnvironment
var sun:DirectionalLight3D
var bounce:DirectionalLight3D
var blue_fill:DirectionalLight3D
var diffuse_pool:OmniLight3D
var oak_floor:MeshInstance3D
var rug:MeshInstance3D
var roof:MeshInstance3D
var fringes:MeshInstance3D
var floor_mat:ShaderMaterial
var rug_mat:ShaderMaterial
var current_grid:=GRID_START
var sun_strength:=1.
var frame_quads:=0
var blocker_quads:=0
var roof_vertices:PackedVector3Array=PackedVector3Array()
var roof_normals:PackedVector3Array=PackedVector3Array()
var roof_indices:PackedInt32Array=PackedInt32Array()
var rng:=RandomNumberGenerator.new()

func _ready()->void:
	rng.seed=381247
	_build_lighting()
	_build_floor()
	_build_rug()
	_build_architecture()
	_build_broad_aperture()
	animate(0.,GRID_START,0,0.,true)

func _shader(s:Shader)->ShaderMaterial:
	var m:=ShaderMaterial.new()
	m.shader=s
	return m

func _mat(col:String,roughness:float=.85)->StandardMaterial3D:
	var m:=StandardMaterial3D.new()
	m.albedo_color=Color(col)
	m.roughness=roughness
	m.metallic=0.
	return m

func _dir(label:String,at:Vector3,col:Color,energy:float)->DirectionalLight3D:
	var l:=DirectionalLight3D.new()
	l.name=label
	add_child(l)
	l.position=at
	l.look_at(Vector3.ZERO)
	l.light_color=col
	l.light_energy=energy
	l.shadow_enabled=false
	l.light_specular=.10
	return l

func _build_lighting()->void:
	var e:=Environment.new()
	e.background_mode=Environment.BG_COLOR
	e.background_color=Color("#d8c8b5")
	e.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	e.ambient_light_color=Color("#eee1d6")
	e.ambient_light_energy=.45
	e.reflected_light_source=Environment.REFLECTION_SOURCE_DISABLED
	e.tonemap_mode=Environment.TONE_MAPPER_ACES
	e.tonemap_exposure=.98
	e.glow_enabled=false
	# Gentle real screen-space contact shading on top of direct cast shadows,
	# not painted dark bands or emissive highlights on the models.
	e.ssao_enabled=true
	e.ssao_radius=.75
	e.ssao_intensity=.80
	world_env=WorldEnvironment.new()
	world_env.name="WarmQuietReadingCorner"
	world_env.environment=e
	add_child(world_env)
	sun=_dir("BroadAfternoonWindowSun",SUN_SOURCE*14.,Color("#fff0d8"),1.03)
	sun.shadow_enabled=true
	sun.shadow_bias=.020
	sun.shadow_normal_bias=.22
	sun.shadow_blur=1.0
	sun.light_angular_distance=.72
	sun.directional_shadow_mode=DirectionalLight3D.SHADOW_ORTHOGONAL
	sun.directional_shadow_max_distance=37.
	sun.directional_shadow_fade_start=.94
	bounce=_dir("WarmOakFloorBounce",Vector3(4.,5.7,6.8),Color("#f2daca"),.23)
	bounce.light_specular=.05
	blue_fill=_dir("QuietWindowSkyFill",Vector3(-6.8,5.1,2.1),Color("#e5edf1"),.23)
	blue_fill.light_specular=.06
	diffuse_pool=OmniLight3D.new()
	diffuse_pool.name="BroadRoomDiffuseFill"
	diffuse_pool.light_color=Color("#fff1e1")
	diffuse_pool.light_energy=.34
	diffuse_pool.light_specular=.025
	diffuse_pool.omni_range=8.2
	diffuse_pool.omni_attenuation=1.22
	diffuse_pool.shadow_enabled=false
	add_child(diffuse_pool)

func _build_floor()->void:
	var plane:=PlaneMesh.new()
	plane.size=Vector2(48.,48.)
	oak_floor=MeshInstance3D.new()
	oak_floor.name="WideGrainedNaturalOakBoards"
	oak_floor.mesh=plane
	floor_mat=_shader(OAK)
	oak_floor.material_override=floor_mat
	oak_floor.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(oak_floor)

func _ring(half:Vector2,r:float,y:float)->PackedVector3Array:
	var out:=PackedVector3Array()
	var centres:Array[Vector2]=[Vector2(half.x-r,half.y-r),Vector2(-half.x+r,half.y-r),Vector2(-half.x+r,-half.y+r),Vector2(half.x-r,-half.y+r)]
	for k in range(4):
		for i in range(17):
			var theta:=float(k)*PI*.5+PI*.5*float(i)/16.
			var p:=centres[k]+Vector2(cos(theta),sin(theta))*r+RUG_CENTER
			out.append(Vector3(p.x,y,p.y))
	return out

func _make_mesh(verts:PackedVector3Array,norms:PackedVector3Array,idx:PackedInt32Array,colors:PackedColorArray=PackedColorArray())->ArrayMesh:
	var a:Array=[]
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX]=verts
	a[Mesh.ARRAY_NORMAL]=norms
	a[Mesh.ARRAY_INDEX]=idx
	if not colors.is_empty():a[Mesh.ARRAY_COLOR]=colors
	var m:=ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a)
	return m

func _build_rug()->void:
	# Smooth softly rolled thick wool border. The actual flat play surface
	# remains untouched, y=.05; all geometrical thickness is below/at it.
	var rings:Array[PackedVector3Array]=[
		_ring(RUG_HALF-Vector2(.040,.040),RUG_CORNER-.040,.006),
		_ring(RUG_HALF-Vector2(.006,.006),RUG_CORNER-.006,.021),
		_ring(RUG_HALF,RUG_CORNER,.035),
		_ring(RUG_HALF-Vector2(.015,.015),RUG_CORNER-.015,RUG_Y)
	]
	var count:=rings[0].size()
	var v:=PackedVector3Array()
	var n:=PackedVector3Array()
	var idx:=PackedInt32Array()
	for j in range(rings.size()):
		for p in rings[j]:
			v.append(p)
			var q:=Vector2(p.x,p.z)-RUG_CENTER
			var outer:=Vector2(signf(q.x),signf(q.y))
			if absf(q.x)-RUG_HALF.x>absf(q.y)-RUG_HALF.y+.06:outer=Vector2(signf(q.x),0.)
			elif absf(q.y)-RUG_HALF.y>absf(q.x)-RUG_HALF.x+.06:outer=Vector2(0.,signf(q.y))
			var side:=Vector3(outer.x,[-.4,0.,.38,1.7][j],outer.y).normalized()
			n.append(side)
	for j in range(rings.size()-1):
		for i in range(count):
			var a:=j*count+i
			var b:=j*count+(i+1)%count
			var c:=a+count
			var d:=b+count
			idx.append_array(PackedInt32Array([a,b,c,c,b,d]))
	var top_start:=v.size()
	v.append(Vector3(RUG_CENTER.x,RUG_Y,RUG_CENTER.y))
	n.append(Vector3.UP)
	for p in rings[-1]:
		v.append(p)
		n.append(Vector3.UP)
	for i in range(count):
		idx.append_array(PackedInt32Array([top_start,top_start+1+i,top_start+1+(i+1)%count]))
	rug=MeshInstance3D.new()
	rug.name="ApricotLinenWoolRug_ExactBoardSurface"
	rug.mesh=_make_mesh(v,n,idx)
	rug_mat=_shader(ROSE)
	rug.material_override=rug_mat
	add_child(rug)
	_build_fringe()

func _build_fringe()->void:
	var v:=PackedVector3Array()
	var n:=PackedVector3Array()
	var ids:=PackedInt32Array()
	var colors:=PackedColorArray()
	# Short tidy handmade cotton knots at both ends. Deliberately sparse and
	# muted. They sit outside every playable or waiting footprint.
	for end in [-1.,1.]:
		for i in range(78):
			var x:float=RUG_CENTER.x+lerpf(-2.12,2.12,float(i)/77.)+rng.randf_range(-.008,.008)
			var z0:float=RUG_CENTER.y+end*(RUG_HALF.y-.008)
			var length:float=rng.randf_range(.075,.124)
			var sway:float=rng.randf_range(-.022,.022)
			var width:float=rng.randf_range(.011,.017)
			var c:=Color("#ae806b").lerp(Color("#d4b39c"),rng.randf_range(0.,1.))
			var base:=v.size()
			for j in range(4):
				var u:=float(j)/3.
				var a:=Vector3(x+sway*u*u,.026-.020*u+.009*sin(PI*u),z0+end*length*u)
				v.append(a+Vector3(width*(1.-u*.51),0.,0.))
				v.append(a-Vector3(width*(1.-u*.51),0.,0.))
				n.append(Vector3.UP);n.append(Vector3.UP)
				colors.append(c);colors.append(c)
			for j in range(3):
				var a:=base+j*2
				ids.append_array(PackedInt32Array([a,a+2,a+1,a+1,a+2,a+3]))
	fringes=MeshInstance3D.new()
	fringes.name="QuietLinenEndKnots"
	fringes.mesh=_make_mesh(v,n,ids,colors)
	var m:=_mat("#ffffff",.98)
	m.vertex_color_use_as_albedo=true
	m.cull_mode=BaseMaterial3D.CULL_DISABLED
	fringes.material_override=m
	add_child(fringes)

func _box(parent:Node3D,label:String,size:Vector3,p:Vector3,m:Material)->MeshInstance3D:
	var item:=MeshInstance3D.new()
	item.name=label;item.position=p
	var mesh:=BoxMesh.new()
	mesh.size=size
	item.mesh=mesh;item.material_override=m
	item.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(item)
	return item

func _build_architecture()->void:
	# Back recess establishes a real small home rather than endless stage floor.
	# It is beyond the playable rectangle, and does not cast bars over faces.
	var back:=Node3D.new()
	back.name="CreamLimewashWindowRecess"
	add_child(back)
	var plaster:=_mat("#e5d3be",.97)
	var cream:=_mat("#f3e9d7",.89)
	var sill:=_mat("#a98a68",.77)
	var glass:=_mat("#c1d2d0",.44)
	_box(back,"LowLimewashWall",Vector3(17.,1.0,.15),Vector3(0.,.50,-5.35),plaster)
	_box(back,"LeftWall",Vector3(6.55,1.63,.15),Vector3(-5.32,1.815,-5.35),plaster)
	_box(back,"RightWall",Vector3(6.55,1.63,.15),Vector3(5.32,1.815,-5.35),plaster)
	_box(back,"QuietLintel",Vector3(17.,.30,.15),Vector3(0.,2.78,-5.35),plaster)
	_box(back,"WindowPaleSkyPane",Vector3(3.95,1.57,.035),Vector3(0.,1.81,-5.34),glass)
	_box(back,"RoundedPaleWoodSill",Vector3(4.18,.11,.40),Vector3(0.,1.005,-5.20),sill)
	for x in [-2.,0.,2.]:
		_box(back,"CreamUpright",Vector3(.073,1.62,.13),Vector3(x,1.81,-5.25),cream)
	_box(back,"TopWindowTrim",Vector3(4.14,.08,.13),Vector3(0.,2.62,-5.25),cream)
	_box(back,"ToeBoard",Vector3(17.,.125,.10),Vector3(0.,.0625,-5.22),sill)

func _roof_quad(x0:float,x1:float,z0:float,z1:float)->void:
	var off:=Vector2(SUN_SOURCE.x,SUN_SOURCE.z)*(ROOF_Y-RUG_Y)/SUN_SOURCE.y
	var at:=roof_vertices.size()
	for p in [Vector2(x0,z0),Vector2(x1,z0),Vector2(x1,z1),Vector2(x0,z1)]:
		roof_vertices.append(Vector3(p.x+off.x,ROOF_Y,p.y+off.y))
		roof_normals.append(Vector3.UP)
	roof_indices.append_array(PackedInt32Array([at,at+1,at+2,at,at+2,at+3]))
	blocker_quads+=1

func _build_broad_aperture()->void:
	# Real, shadow-only architectural frame. The light opening is deliberately
	# much larger than the board, with no internal crossbars. It follows the
	# actual story shift while all cat faces remain well inside broad daylight.
	var lo:=Vector2(-3.65,-4.45)
	var hi:=Vector2(3.65,4.10)
	_roof_quad(-ROOF_EXTENT,ROOF_EXTENT,-ROOF_EXTENT,lo.y)
	_roof_quad(-ROOF_EXTENT,ROOF_EXTENT,hi.y,ROOF_EXTENT)
	_roof_quad(-ROOF_EXTENT,lo.x,lo.y,hi.y)
	_roof_quad(hi.x,ROOF_EXTENT,lo.y,hi.y)
	roof=MeshInstance3D.new()
	roof.name="SingleWideDaylightOpening_NoBarsOverCats"
	roof.mesh=_make_mesh(roof_vertices,roof_normals,roof_indices)
	var m:=_mat("#ffffff",.9)
	m.cull_mode=BaseMaterial3D.CULL_DISABLED
	roof.material_override=m
	roof.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY
	add_child(roof)

func animate(t:float,grid_origin:Vector2,stage:int,sleepy:float,reduced:bool=false)->void:
	if roof==null:return
	current_grid=grid_origin
	var delta:=grid_origin-GRID_START
	roof.position=Vector3(delta.x,0.,delta.y)
	var calm:=clampf(sleepy,0.,1.)
	sun_strength=1.-.085*calm
	sun.light_energy=1.03*sun_strength
	sun.light_color=Color("#fff0d8").lerp(Color("#ffe5c5"),calm*.42)
	bounce.light_energy=.23-.012*calm
	blue_fill.light_energy=.23-.018*calm
	world_env.environment.ambient_light_energy=.45-.012*calm
	diffuse_pool.position=Vector3(grid_origin.x+2.,2.6,grid_origin.y+2.1)
	diffuse_pool.light_energy=.34-.022*calm

func get_environment_state()->Dictionary:
	return {"grid_origin":str(current_grid),"roof_world_offset":str(roof.position),"rug_y":RUG_Y,"rug_full_width":RUG_HALF.x*2.,"rug_full_depth":RUG_HALF.y*2.,"shadow_caster_mode":roof.cast_shadow,"shadow_frame_quads":frame_quads,"shadow_blocker_quads":blocker_quads,"sun_direction":str(-sun.global_transform.basis.z),"sun_energy":sun.light_energy,"beam_direction":str(SUN_SOURCE.normalized()),"sun_intensity_factor":sun_strength,"local_diffuse_position":str(diffuse_pool.position),"local_diffuse_energy":diffuse_pool.light_energy,"local_diffuse_shadow":diffuse_pool.shadow_enabled,"dust_visible_count":0}
