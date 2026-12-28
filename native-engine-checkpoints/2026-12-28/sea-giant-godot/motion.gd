extends Node3D
## Small, localized story accents only. World-space billboards share one draw.
## sample() is seekable: direct chapter entry, replay and reduced motion are safe.
const MOTES := 18
var _batch: MultiMesh
var _draw: MultiMeshInstance3D
var _used := 0

func _ready() -> void:
	name = "StoryContactCues"
	var ramp := Gradient.new()
	ramp.offsets = PackedFloat32Array([0.0, 0.13, 0.26, 0.49, 0.77, 1.0])
	ramp.colors = PackedColorArray([Color(1,1,1,1), Color(1,1,1,0.95), Color(1,1,1,0.64), Color(1,1,1,0.22), Color(1,1,1,0.045), Color(1,1,1,0)])
	var tex := GradientTexture2D.new()
	tex.width = 64
	tex.height = 64
	tex.gradient = ramp
	tex.fill = GradientTexture2D.FILL_RADIAL
	tex.fill_from = Vector2(0.5,0.5)
	tex.fill_to = Vector2(0.5,1.0)
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	mat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	mat.billboard_keep_scale = true
	mat.vertex_color_use_as_albedo = true
	mat.albedo_texture = tex
	var plane := QuadMesh.new()
	plane.size = Vector2.ONE
	plane.material = mat
	_batch = MultiMesh.new()
	_batch.transform_format = MultiMesh.TRANSFORM_3D
	_batch.use_colors = true
	_batch.mesh = plane
	_batch.instance_count = MOTES
	_batch.visible_instance_count = 0
	_draw = MultiMeshInstance3D.new()
	_draw.name = "SharedContactSprites"
	_draw.multimesh = _batch
	_draw.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_draw.gi_mode = GeometryInstance3D.GI_MODE_DISABLED
	_draw.custom_aabb = AABB(Vector3(-15,-3,-20),Vector3(30,18,33))
	add_child(_draw)
	_draw.visible = false

func _mote(p:Vector3, width:float, tint:Color) -> void:
	if _used >= MOTES or width < 0.003 or tint.a < 0.003:
		return
	_batch.set_instance_transform(_used,Transform3D(Basis.from_scale(Vector3.ONE * width),to_local(p)))
	_batch.set_instance_color(_used,tint)
	_used += 1

static func _ease(u:float) -> float:
	var k := clampf(u,0.0,1.0)
	return k*k*(3.0-2.0*k)

static func _curve(a:Vector3, b:Vector3, u:float) -> Vector3:
	var k := clampf(u,0.0,1.0)
	var wind := Vector3(-0.32,0.78,0.41)
	return a.bezier_interpolate(a+(b-a)*0.22+wind,b-(b-a)*0.29+Vector3(-0.12,0.56,0.34),b,k)

func sample(stage:int, elapsed:float, duration:float, child_world:Vector3, wick_world:Vector3, heart_world:Vector3, reduced:bool) -> void:
	if _batch == null:
		return
	_used = 0
	# An origin-bound droplet fan answers the landing, then disappears; no looping sparks.
	if not reduced and stage >= 1 and stage <= 4 and duration > 0.0:
		var age := elapsed-duration
		if age >= 0.0 and age < 0.36:
			for i in range(8):
				var end := 0.24+float((i*7+stage)%5)*0.029
				var q := clampf(age/end,0.0,1.0)
				var theta := float(stage)*0.77+float(i)*2.399963
				var reach := (0.07+0.035*float(i%4)) + (0.13+float(i%3)*0.055)*q
				var height := 0.025+sin(q*PI)*(0.06+0.025*float(i%3))
				var d := Vector3(cos(theta)*reach,height,sin(theta)*reach)
				_mote(child_world+d,0.055+0.015*float(i%2),Color(0.65,0.82,0.85,(1.0-q)*0.54))
	if stage == 5 and elapsed >= 0.11 and elapsed < 1.64 and duration > 0.0:
		var dst := heart_world + Vector3(0,0,0.35)
		# Lift the warm filament out of its metal cage and onto the front of the chest glass.
		var src := wick_world+Vector3(0,0.035,0)
		var u := clampf((elapsed-0.15)/0.83,0.0,1.0)
		var birth := _ease((elapsed-0.11)/0.13)
		var tail_fade := 1.0-_ease((elapsed-0.98)/0.28)
		if not reduced and tail_fade > 0.0:
			for i in range(9):
				var k := clampf((elapsed-0.15-float(i)*0.018)/0.83,0.0,1.0)
				if k <= 0.0 and i > 0:
					continue
				var f := float(i)/8.0
				var p := _curve(src,dst,_ease(k))
				var sweep := sin(k*PI)*f
				p += Vector3(0.025*sin(k*8.0+f*3.0),0.012*cos(f*4.0),0)*sweep
				var tint := Color(1.0,lerpf(0.79,0.47,f),lerpf(0.36,0.15,f),(1.0-f*0.8)*0.9*birth*tail_fade)
				_mote(p,lerpf(0.25,0.075,f),tint)
			if u < 1.0:
				_mote(_curve(src,dst,_ease(u)),0.095,Color(1.0,0.96,0.77,0.98*birth))
		# A restrained stationary resolution; deliberately static in the reduced-motion path.
		var response := _ease((elapsed-0.81)/0.22)*(1.0-_ease((elapsed-1.08)/0.52))
		if response > 0.0:
			_mote(dst,0.33 if reduced else 0.40+response*0.07,Color(1.0,0.69,0.33,response*(0.46 if reduced else 0.74)))
	_batch.visible_instance_count = _used
	_draw.visible = _used > 0

## Used by headless acceptance to verify choreography; no simulated GPU metrics.
func cue_count() -> int:
	return _used
