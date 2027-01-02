extends Node3D
## Original maritime story props. Geometry and materials generated locally.
const Keeper=preload("res://assets/props/keeper.gd")
const Cutter=preload("res://assets/props/cutter.gd")
const Piles=preload("res://assets/props/piles.gd")
const Shore=preload("res://assets/props/shore.gd")
var _keeper:Keeper
var _cutter:Cutter
var kid: Node3D
var boat: Node3D
var lantern: Node3D
var posts: Array[Vector3] = [Vector3(2.0,0.8,5.0),Vector3(2.2,0.8,3.35),Vector3(1.65,0.8,1.65),Vector3(1.0,0.8,0.0),Vector3(0.8,0.8,-1.6)]
var _kid_body: Node3D
var _lamp: OmniLight3D
var _boat_lamp: OmniLight3D
var _beacon: SpotLight3D
var _beam_pivot: Node3D
var _drift_nodes: Array[Node3D] = []

func _ready() -> void:
	_make_posts()
	_make_kid()
	_make_boat()
	_make_tower()
	_make_debris()

func _mat(hex: String, rough: float, metal: float=0.0, glow: float=0.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = Color(hex)
	m.roughness = rough
	m.metallic = metal
	if glow > 0.0:
		m.emission_enabled = true
		m.emission = Color(hex)
		m.emission_energy_multiplier = glow
	return m


# Tiny deterministic PBR atlas generator; no imported assets and no worker-thread
# timing dependency during automated capture. Values are shared by material family.
var _pbr_cache: Dictionary = {}

func _grain(u: float, v: float, style: String, noise: FastNoiseLite) -> float:
	var macro := noise.get_noise_2d(u*100.0,v*100.0)
	match style:
		"wood":
			var drift := noise.get_noise_2d(u*48.0,v*11.0)
			var grain := sin(TAU*(u*18.0+drift*0.46+0.10*sin(v*TAU*1.4)))
			var finer := sin(TAU*(u*47.0+drift*0.70))
			return 0.53+0.19*grain+0.055*finer+0.14*macro
		"fabric":
			var warp := sin(TAU*u*28.0)
			var weft := sin(TAU*v*28.0)
			var seams := 0.085*(warp*weft)
			return 0.50+seams+0.12*macro+0.04*sin(TAU*(u+v)*4.0)
		"metal":
			var scratches := noise.get_noise_2d(u*23.0,v*370.0)
			return 0.53+0.27*scratches+0.10*macro
		"hull":
			var boards := sin(TAU*(u*9.0+0.025*sin(v*TAU)))
			var seam := pow(maxf(boards,0.0),12.0)
			var chip := noise.get_noise_2d(u*218.0,v*218.0)
			return 0.58-0.23*seam+0.12*macro+0.07*chip
	return 0.5+macro*0.18

func _pbr_maps(style: String) -> Array[Texture2D]:
	if _pbr_cache.has(style):
		return _pbr_cache[style]
	const N := 128
	var noise := FastNoiseLite.new()
	noise.seed=6321
	noise.noise_type=FastNoiseLite.TYPE_SIMPLEX_SMOOTH
	noise.frequency=0.055
	noise.fractal_octaves=3
	var samples := PackedFloat32Array()
	samples.resize(N*N)
	for y in range(N):
		for x in range(N):
			samples[y*N+x]=_grain(float(x)/N,float(y)/N,style,noise)
	var a := Image.create(N,N,false,Image.FORMAT_RGB8)
	var r := Image.create(N,N,false,Image.FORMAT_RGB8)
	var nm := Image.create(N,N,false,Image.FORMAT_RGB8)
	for y in range(N):
		for x in range(N):
			var height := samples[y*N+x]
			var hleft := samples[y*N+posmod(x-1,N)]
			var hright := samples[y*N+posmod(x+1,N)]
			var hup := samples[posmod(y-1,N)*N+x]
			var hdown := samples[posmod(y+1,N)*N+x]
			var amt := 1.1 if style=="wood" else (0.65 if style=="hull" else 0.38)
			var n := Vector3((hleft-hright)*amt,(hdown-hup)*amt,1.0).normalized()
			var shade := clampf(0.73+height*0.31,0.0,1.0)
			var rough := clampf(0.70+height*0.24,0.0,1.0)
			a.set_pixel(x,y,Color(shade,shade,shade))
			r.set_pixel(x,y,Color(rough,rough,rough))
			nm.set_pixel(x,y,Color(n.x*0.5+0.5,n.y*0.5+0.5,n.z*0.5+0.5))
	a.generate_mipmaps()
	r.generate_mipmaps()
	nm.generate_mipmaps(true)
	var maps: Array[Texture2D] = [ImageTexture.create_from_image(a),ImageTexture.create_from_image(r),ImageTexture.create_from_image(nm)]
	_pbr_cache[style]=maps
	return maps

func _surface(m: StandardMaterial3D, style: String, tile: Vector3=Vector3.ONE, depth: float=1.0) -> void:
	var maps := _pbr_maps(style)
	m.albedo_texture=maps[0]
	m.roughness_texture=maps[1]
	m.roughness_texture_channel=BaseMaterial3D.TEXTURE_CHANNEL_RED
	m.normal_enabled=true
	m.normal_texture=maps[2]
	m.normal_scale=depth
	m.uv1_scale=tile
	m.texture_filter=BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC

func _node(p: Node3D, at: Vector3) -> Node3D:
	var n := Node3D.new()
	p.add_child(n)
	n.position = at
	return n

func _shape(p: Node3D, mesh: Mesh, at: Vector3, material: Material, scale_v: Vector3=Vector3.ONE) -> MeshInstance3D:
	var n := MeshInstance3D.new()
	n.mesh = mesh
	n.material_override = material
	p.add_child(n)
	n.position = at
	n.scale = scale_v
	return n

func _box(p: Node3D, at: Vector3, size: Vector3, m: Material) -> MeshInstance3D:
	var g := BoxMesh.new()
	g.size = size
	return _shape(p,g,at,m)

func _round(p: Node3D, at: Vector3, size: Vector3, m: Material) -> MeshInstance3D:
	var g := SphereMesh.new()
	g.radius = 0.5
	g.height = 1.0
	g.radial_segments = 24
	g.rings = 12
	return _shape(p,g,at,m,size)

func _cyl(p: Node3D, at: Vector3, bottom: float, top: float, h: float, m: Material, segments: int=24) -> MeshInstance3D:
	var g := CylinderMesh.new()
	g.bottom_radius = bottom
	g.top_radius = top
	g.height = h
	g.radial_segments = segments
	g.rings = 1
	return _shape(p,g,at,m)

func _rod(p: Node3D, a: Vector3, b: Vector3, radius: float, m: Material) -> MeshInstance3D:
	var v := b-a
	var g := _cyl(p,(a+b)*0.5,radius,radius,v.length(),m,10)
	g.quaternion = Quaternion(Vector3.UP,v.normalized())
	return g

func _ring(p: Node3D, at: Vector3, inside: float, outside: float, m: Material, rot: Vector3=Vector3.ZERO) -> MeshInstance3D:
	var g := TorusMesh.new()
	g.inner_radius = inside
	g.outer_radius = outside
	g.rings = 24
	g.ring_segments = 12
	var n := _shape(p,g,at,m)
	n.rotation = rot
	return n

func _light(p: Node3D, at: Vector3, color: Color, energy: float, reach: float) -> OmniLight3D:
	var l := OmniLight3D.new()
	p.add_child(l)
	l.position=at
	l.light_color=color
	l.light_energy=energy
	l.omni_range=reach
	l.shadow_enabled=false
	return l

func _make_posts() -> void:
	Piles.build(self,posts)

func _make_debris() -> void:
	var hemp := _mat("6f6351",0.94)
	var bark := _mat("504339",0.85)
	_surface(hemp,"fabric",Vector3(0.45,1,1),0.55)
	_surface(bark,"wood",Vector3(1,0.9,1),0.75)
	# Waterlogged ship timbers, out of the playable stepping-stone corridor.
	var pieces: Array[Vector3] = [
		Vector3(5.6,-0.03,2.5),Vector3(7.4,-0.07,-0.8),
		Vector3(-5.8,-0.04,4.2),Vector3(-8.9,-0.06,-5.4),
		Vector3(6.9,-0.035,-9.2), Vector3(-3.8,-0.08,0.4)]
	for i in range(pieces.size()):
		var d := _node(self,pieces[i])
		_drift_nodes.append(d)
		d.rotation.y = float(i)*1.62-0.5
		var length_v := 1.65+float(i%3)*0.56
		Shore.wrack(d,i,length_v,bark,hemp)
	# Dark coast-side pier frames create depth without competing with lighthouse or story.
	var bank := _node(self,Vector3(15.6,-0.10,-25.5))
	var rock := _mat("18252d",0.94)
	var plank := _mat("293037",0.89)
	var roof := _mat("17242a",0.88)
	_surface(plank,"wood",Vector3(0.7,0.8,1),0.35)
	_round(bank,Vector3(0,-0.2,-2.6),Vector3(12,1.6,8),rock)
	_box(bank,Vector3(0,0.83,1.7),Vector3(6.1,0.28,2.4),plank)
	for x in [-2.7,-0.9,0.9,2.7]:
		for z in [0.75,2.65]:
			_cyl(bank,Vector3(x,0.22,z),0.11,0.10,1.5,plank,10)
			_rod(bank,Vector3(x,1.06,z),Vector3(x,1.45,z),0.05,plank)
	_rod(bank,Vector3(-2.7,1.35,2.65),Vector3(2.7,1.35,2.65),0.042,plank)
	for x in [-3.5,0.0,3.1]:
		var shed := _node(bank,Vector3(x,0,-3.9))
		_box(shed,Vector3(0,1.25,0),Vector3(2.6,1.7,2.1),plank)
		var left := _box(shed,Vector3(-0.69,2.18,0),Vector3(1.65,0.14,2.5),roof)
		left.rotation.z=0.36
		var right := _box(shed,Vector3(0.69,2.18,0),Vector3(1.65,0.14,2.5),roof)
		right.rotation.z=-0.36
		var window := _mat("7a674b",0.72,0,0.18)
		_box(shed,Vector3(-0.44,1.36,1.06),Vector3(0.25,0.30,0.025),window)
		_box(shed,Vector3(0.34,1.36,1.06),Vector3(0.25,0.30,0.025),window)
	# Left coastline, only slight silhouette distinct from the central protagonist.
	var remains := _node(self,Vector3(-18.5,0,-31))
	for i in range(3):
		_box(remains,Vector3(i*2.3,0.45,0),Vector3(1.35,0.16,1.1),plank)
		_cyl(remains,Vector3(i*2.3,0.14,0.3),0.16,0.15,1.4,plank,10)
	_rod(remains,Vector3(-1.1,0.8,-0.2),Vector3(3.0,2.7,-0.2),0.11,plank)

func _make_kid() -> void:
	kid=_node(self,posts[0]+Vector3.UP*.05)
	kid.name="KeeperRoot"
	_keeper=Keeper.new(); kid.add_child(_keeper); _keeper.build()
	lantern=_keeper.lamp_anchor
	_kid_body=_keeper.body
	_lamp=_keeper.light

func _make_boat() -> void:
	boat=_node(self,Vector3(-5,.4,-9))
	boat.name="CutterRouteAnchor"
	_cutter=Cutter.new(); boat.add_child(_cutter); _cutter.build()
	_boat_lamp=_cutter.navlight

func _make_tower() -> void:
	var tower := _node(self,Vector3(-10,0,-24))
	_beam_pivot=Shore.beacon(tower)
	_beacon = SpotLight3D.new()
	_beam_pivot.add_child(_beacon)
	_beacon.rotation.x=-0.12
	_beacon.light_color=Color("ffd8a0")
	_beacon.light_energy=0.76
	_beacon.spot_range=28.0
	_beacon.spot_angle=12.0
	_beacon.shadow_enabled=false

func animate(t: float, stage: int) -> void:
	var r: Node = get_parent()
	var reduced: bool = r != null and "reduced_motion" in r and bool(r.get("reduced_motion"))
	_keeper.pose(t,stage,reduced)
	_cutter.pose(t,stage,reduced)
	var w := .16 if reduced else 1.0
	for i in range(_drift_nodes.size()):
		var d := _drift_nodes[i]
		d.position.y=-0.055+.029*sin(t*.85+float(i)*1.3)*w
		d.rotation.z=.035*sin(t*1.05+float(i))*w
		d.rotation.x=.024*cos(t*.94+float(i))*w
	if is_instance_valid(_beam_pivot):
		_beam_pivot.rotation.y=t*.25 if not reduced else .12

