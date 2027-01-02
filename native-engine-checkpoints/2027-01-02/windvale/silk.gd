extends Node3D
# Two scarf ends in kite-local metres. Both use the pilot's neck, without
# inheriting the scale of the pilot rig. +Z is downstream and +X is starboard.
const N := 32
const ACROSS := 8
const STRIDE := ACROSS + 1
const ROWS := N + 1
const PER_END := ROWS * STRIDE
const SIZE := 2 * PER_END
const LONG := 1.35
const SHORT := 1.085

var _fabric: MeshInstance3D
var _mesh := ArrayMesh.new()
var _arrays := []
var _vertices := PackedVector3Array()
var _normals := PackedVector3Array()
var _line := PackedVector3Array()
var _velocity := PackedVector3Array()
var _heading := PackedVector3Array()
var _last := Vector3.ZERO
var _started := false
var _phase := 0.0
var _lean := 0.0
var _pressure := 0.0
var _whip := 0.0
var _roll_force := Vector2.ZERO

func setup() -> void:
	if is_instance_valid(_fabric):
		return
	_fabric = MeshInstance3D.new()
	_fabric.name = "TwinSilk"
	_fabric.mesh = _mesh
	_fabric.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_fabric.custom_aabb = AABB(Vector3(-2.3,-.65,-.5), Vector3(3.7,3.5,3.))
	var material := ShaderMaterial.new()
	var code := Shader.new()
	code.code = FileAccess.get_file_as_string("res://silk.gdshader")
	material.shader = code
	_fabric.material_override = material
	add_child(_fabric)
	_line.resize(2 * ROWS)
	_velocity.resize(2 * ROWS)
	_heading.resize(2 * ROWS)
	_vertices.resize(SIZE)
	_normals.resize(SIZE)
	var uv := PackedVector2Array()
	var ids := PackedInt32Array()
	uv.resize(SIZE)
	for layer in 2:
		for j in ROWS:
			for i in STRIDE:
				var n := layer * PER_END + j * STRIDE + i
				# The second strip uses the interval [2,3] in U.
				uv[n] = Vector2(layer * 2.0 + float(i)/ACROSS, float(j)/N)
				if j == N or i == ACROSS:
					continue
				ids.append_array(PackedInt32Array([n,n+STRIDE,n+1,n+1,n+STRIDE,n+STRIDE+1]))
	_arrays.resize(Mesh.ARRAY_MAX)
	_arrays[Mesh.ARRAY_TEX_UV] = uv
	_arrays[Mesh.ARRAY_INDEX] = ids

func _anchor(p: Vector3, layer: int) -> Vector3:
	return p + (Vector3(-.012,.025,.003) if layer == 0 else Vector3(.007,-.026,.012))

func _advance(h: float, p: Vector3, pace: float, layer: int) -> void:
	var base := layer * ROWS
	var rest := (LONG if layer == 0 else SHORT) / N
	var lower := layer == 1
	var shift := 1.47 if lower else 0.0
	var decay := exp(-21.*h)
	_line[base] = _anchor(p, layer)
	for i in range(1, ROWS):
		var u := float(i)/N
		var phase := _phase-u*(7.6-1.45*pace)+shift
		var ripple := sin(phase)+.41*sin(phase*1.71+u*2.4+shift)
		var lateral := (-.64 if lower else -1.06) + .26*_lean + .18*_whip
		lateral += .21*cos(phase*.73) * u + .32*_roll_force.x
		var rise := (-.244 if lower else .085) + .13*pace + .13*_pressure
		rise += (.37+.21*u)*ripple + .23*_roll_force.y - .12*_lean
		# First few links leave the knot before entering the turbulent wake.
		var loose := smoothstep(.0,.28,u)
		lateral = lerpf(-.54 if lower else -.88, lateral, loose)
		rise = lerpf(-.20 if lower else .11, rise, loose)
		var wind := Vector3(clampf(lateral,-1.62,-.18),rise,1.+.23*_pressure).normalized()
		var idx := base+i
		var prev := _line[idx-1]
		var dir := wind
		if _started:
			# Angular spring with a small amount of bending stiffness shared by
			# adjacent links. Rebuilding from unit tangents prevents stretching.
			var old := _heading[idx]
			var desired := wind
			if i>1:
				desired = wind.lerp(_heading[idx-1],.17)
			var stiffness := lerpf(565.,245.,u) + 76.*pace
			var velocity := _velocity[idx]*decay+(desired-old)*(stiffness*h)
			velocity -= old*old.dot(velocity)
			dir = (old+h*velocity).normalized()
			_velocity[idx] = velocity
		else:
			_velocity[idx] = Vector3.ZERO
		_heading[idx] = dir
		var next := prev + dir*rest
		# Keep the underside above the tail and the cambered paper.
		var floor_y := maxf(.035-.27*next.z+.11*next.x*next.x+.13,p.y-.295)
		next.y = clampf(next.y,floor_y,p.y+.46)
		_line[idx] = next

func _surface(layer: int) -> void:
	var base := layer*ROWS
	var shift := 1.41 if layer == 1 else 0.
	for i in ROWS:
		var u := float(i)/N
		var p := _line[base+i]
		var fwd := (_line[base+mini(i+1,N)]-_line[base+maxi(0,i-1)]).normalized()
		var across := Vector3.UP.cross(fwd).normalized()
		var up := fwd.cross(across)
		var wave := _phase - u*8.1 + shift
		var twist := (1.47 if layer == 0 else 1.74)+.26*_lean
		twist += (.23+.42*u)*sin(wave*.74)+.19*cos(wave*1.56+shift)
		twist += u*(.44*_roll_force.x+.22*_whip)
		twist = lerpf(twist,1.61 if layer == 0 else 1.84,.43*smoothstep(.66,1.,u))
		var side := across*cos(twist)+up*sin(twist)
		var normal := fwd.cross(side)
		var width := (.080 if layer == 0 else .070)*(.50+.50*smoothstep(0.,.19,u))
		for j in STRIDE:
			var k := float(j)*2./ACROSS-1.
			var arch := .009+.005*cos(wave)
			var pleat := k*PI*1.47+wave*.57
			var fold := (1.-k*k)*arch+.006*sin(pleat)+.003*sin(2.*pleat)
			var slope := (-2.*k*arch+.0277*cos(pleat)+.0277*cos(2.*pleat))/width
			var edge := smoothstep(.89,1.,u)*(.044*absf(k)+.011*k)
			var n := layer*PER_END+i*STRIDE+j
			_vertices[n] = p+side*(width*k)+normal*fold+fwd*edge
			_normals[n] = (normal-side*slope).normalized()

func step(dt: float, origin: Vector3, speed: float, bank: float, boost: float, trick: float) -> void:
	if not is_instance_valid(_fabric):
		setup()
	var delta := clampf(dt,.0001,.06667)
	var substeps := clampi(ceili(delta*120.),1,8)
	var h := delta/substeps
	var pace := clampf((speed-4.0)/7.0,0.,1.)
	if not _started or origin.distance_squared_to(_last)>.22:
		_started = false
		_last = origin
	for s in substeps:
		var pivot := _last.lerp(origin,(s+1.)/substeps)
		var lean_input := clampf(bank,-1.,1.)
		_whip = lerpf(_whip,lean_input-_lean,1.-exp(-7.*h))
		_lean = lerpf(_lean,lean_input,1.-exp(-5.6*h))
		_pressure = lerpf(_pressure,clampf(boost,0.,1.),1.-exp(-8.*h))
		var angle := TAU*clampf(trick,0.,1.)
		_roll_force = _roll_force.lerp(Vector2(sin(angle),1.-cos(angle)),1.-exp(-9.*h))
		_phase += h*(6.1+3.6*pace+1.7*_pressure)
		for layer in 2:
			_advance(h,pivot,pace,layer)
		_started = true
	_last = origin
	for layer in 2:
		_surface(layer)
	_arrays[Mesh.ARRAY_VERTEX] = _vertices
	_arrays[Mesh.ARRAY_NORMAL] = _normals
	_mesh.clear_surfaces()
	_mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,_arrays)
