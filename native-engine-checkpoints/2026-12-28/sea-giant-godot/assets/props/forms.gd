extends RefCounted
## Authored ring lofts and transported swept curves. No import-cache dependency.
static func mesh_grid(parent: Node3D, label: String, layers: Array, material: Material, colors: Array = []) -> MeshInstance3D:
	var count: int = layers[0].size()
	var height: int = layers.size()
	var vertices := PackedVector3Array()
	var normals := PackedVector3Array()
	var uv := PackedVector2Array()
	var indices := PackedInt32Array()
	var tints := PackedColorArray()
	for j in range(height):
		for k in range(count + 1):
			var i := k % count
			var b: Vector3 = layers[j][(i + count - 1) % count]
			var f: Vector3 = layers[j][(i + 1) % count]
			var lo: Vector3 = layers[maxi(0, j - 1)][i]
			var hi: Vector3 = layers[mini(height - 1, j + 1)][i]
			var n := (f-b).cross(hi-lo).normalized()
			if n.length_squared() < 0.1: n = Vector3.UP
			vertices.push_back(layers[j][i])
			normals.push_back(n)
			uv.push_back(Vector2(float(k)/count, 1.0-float(j)/(height-1)))
			if not colors.is_empty(): tints.push_back(colors[j][i])
	for j in range(height-1):
		for i in range(count):
			var a := j*(count+1)+i
			var c := a+count+1
			indices.append_array(PackedInt32Array([a,c,a+1,a+1,c,c+1]))
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = vertices
	arrays[Mesh.ARRAY_NORMAL] = normals
	arrays[Mesh.ARRAY_TEX_UV] = uv
	arrays[Mesh.ARRAY_INDEX] = indices
	if not colors.is_empty(): arrays[Mesh.ARRAY_COLOR] = tints
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	var mi := MeshInstance3D.new()
	mi.name = label
	mi.mesh = mesh
	mi.material_override = material
	parent.add_child(mi)
	return mi

# Each row specifies y, x-radius, z-radius, and forward sweep. Folds grow soft
# toward shoulders and settle into an asymmetric dropped hem below the waist.
static func silhouette(p: Node3D, label: String, profiles: Array, m: Material, cuts: int = 24, folds: float = 0.0) -> MeshInstance3D:
	var layers := []
	for j in range(profiles.size()):
		var r: Vector4 = profiles[j]
		var ring := PackedVector3Array()
		var u := float(j)/float(profiles.size()-1)
		for i in range(cuts):
			var a := TAU*i/cuts
			var f := folds*(0.56+0.44*cos(u*PI))*(0.55*sin(5*a+u)+0.45*sin(8*a-u*1.5))
			ring.push_back(Vector3(sin(a)*r.y*(1+f),r.x+f*r.z*0.50,cos(a)*r.z*(1+f)+r.w))
		layers.push_back(ring)
	return mesh_grid(p,label,layers,m)

static func sweep(p: Node3D, label: String, path: Array, widths: Array, m: Material, sides: int = 8) -> MeshInstance3D:
	var layers := []
	var ref := Vector3.ZERO
	for k in range(path.size()):
		var axis: Vector3 = path[mini(k+1,path.size()-1)]-path[maxi(k-1,0)]
		axis = axis.normalized()
		if k==0: ref = Vector3.FORWARD if absf(axis.dot(Vector3.FORWARD))<0.85 else Vector3.RIGHT
		ref = (ref-axis*ref.dot(axis)).normalized()
		var v := ref.cross(axis).normalized()
		var ring := PackedVector3Array()
		for i in range(sides):
			var t := TAU*i/sides
			ring.push_back(path[k]+(cos(t)*ref+sin(t)*v)*float(widths[k]))
		layers.push_back(ring)
	return mesh_grid(p,label,layers,m)

static func ellipse(p: Node3D, label: String, center: Vector3, size: Vector3, m: Material) -> MeshInstance3D:
	var stages := []
	for j in range(13):
		var a := lerpf(-PI/2.0+0.001,PI/2.0-0.001,float(j)/12.0)
		stages.push_back(Vector4(sin(a)*size.y*0.5,cos(a)*size.x*0.5,cos(a)*size.z*0.5,0))
	var mi := silhouette(p,label,stages,m,20)
	mi.position=center
	return mi

static func pivot(p: Node3D, label: String, pos: Vector3) -> Node3D:
	var n := Node3D.new()
	n.name=label
	p.add_child(n)
	n.position=pos
	return n

static func paint(color: String, roughness: float, metallic: float = 0.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color=Color(color)
	m.roughness=roughness
	m.metallic=metallic
	return m

static func glow(color: String, intensity: float) -> StandardMaterial3D:
	var m := paint(color,0.45)
	m.emission_enabled=true
	m.emission=Color(color)
	m.emission_energy_multiplier=intensity
	return m

