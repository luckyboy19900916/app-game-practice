extends Node3D
## V4: The Keeper of Soundings. Original consolidated, UV-mapped mineral sculpture,
## joint-local geometry, state-driven animation. Authoring source: assets/giant/.
## Child/heart/palm contracts stay compatible with the original eight-stage story.
const MODEL := "res://assets/giant/Keeper.glb"
var heart: Node3D
var hand: Node3D
var body: Node3D
var head: Node3D
var lens: Node3D
var banner: Node3D
var joints: Dictionary = {}
var amber_mats: Array[StandardMaterial3D] = []
var amber_colours: Array[Color] = []
var lamp: OmniLight3D
var pose_stage := -1
var stage_time := 0.0
var last_clock := -1.0
var wake := 0.0
var eye_open := 0.0
var reach := 0.0
var lift := 0.0
var follow_boat := 0.0
var rest := 0.0
var greet := 0.0
var sculpt_valid := false
var gaze_child := Vector3.ZERO
var gaze_boat := Vector3.ZERO
var targets_received := false

func _ready() -> void:
	var model: Node3D
	# If an editor-imported version exists, use it. Play.cmd from a freshly
	# unpacked source tree also works: the GLB includes all eight original maps.
	if FileAccess.file_exists(MODEL + ".import") and ResourceLoader.exists(MODEL, "PackedScene"):
		var scene := ResourceLoader.load(MODEL, "PackedScene") as PackedScene
		if scene:
			model = scene.instantiate() as Node3D
	if model == null:
		var doc := GLTFDocument.new()
		var state := GLTFState.new()
		state.handle_binary_image = GLTFState.HANDLE_BINARY_EMBED_AS_UNCOMPRESSED
		var err := doc.append_from_file(MODEL, state)
		if err == OK:
			model = doc.generate_scene(state) as Node3D
	if model == null:
		push_error("Keeper GLB could not be loaded: " + MODEL)
		_emergency_anchors()
		return
	add_child(model)
	for id in ["Body", "Head", "Heart", "Lens", "Pennant", "EyeR", "EyeL", "LidR", "LidL",
			"UpperR", "UpperL", "LowerR", "LowerL", "PalmR", "PalmL", "GazeR", "GazeL",
			"FingerR0","FingerR1","FingerR2","FingerR3","FingerL0","FingerL1","FingerL2","FingerL3"]:
		var n := model.find_child(id, true, false) as Node3D
		if not n:
			push_error("Keeper joint is missing: " + id)
			_emergency_anchors()
			return
		joints[id] = n
	body = joints["Body"]
	head = joints["Head"]
	heart = joints["Heart"]
	lens = joints["Lens"]
	banner = joints["Pennant"]
	hand = Node3D.new()
	hand.name = "HandSurfaceAnchor"
	joints["PalmR"].add_child(hand)
	# Top of actual palm stone, below the child's boots, not the finger tips.
	hand.position = Vector3(.025,.218,.30)
	var lens_mesh := lens as MeshInstance3D
	if not lens_mesh:
		for child in lens.find_children("*","MeshInstance3D",true,false):
			lens_mesh = child as MeshInstance3D
			if lens_mesh:
				break
	if lens_mesh and lens_mesh.mesh:
		for slot in range(lens_mesh.mesh.get_surface_count()):
			var src := lens_mesh.get_active_material(slot) as StandardMaterial3D
			if src:
				var mat := src.duplicate() as StandardMaterial3D
				mat.emission_enabled = true
				mat.emission_operator = BaseMaterial3D.EMISSION_OP_MULTIPLY
				amber_mats.append(mat)
				amber_colours.append(mat.albedo_color)
				lens_mesh.set_surface_override_material(slot,mat)
	lamp = OmniLight3D.new()
	lamp.name = "FresnelSpill"
	lamp.light_color = Color("#ffb66b")
	lamp.omni_range = 4.9
	lamp.light_energy = 0.0
	lamp.shadow_enabled = false
	heart.add_child(lamp)
	lamp.position = Vector3(0,0,.38)
	sculpt_valid = true
	animate(0,0)
	print("KEEPER_READY original sculpt; joints=",joints.size()," lens_materials=",amber_mats.size())

func _emergency_anchors() -> void:
	# Keep automated QA capable of reporting a failed asset instead of crashing.
	heart = Node3D.new()
	add_child(heart)
	heart.position = Vector3(0,5.39,1.14)
	hand = Node3D.new()
	add_child(hand)
	hand.position = Vector3(1.65,1.70,4.40)
	print("KEEPER_ASSET_ERROR")

# Caller supplies actual world-space child's face and vessel cabin points.
# Missing or stale chapter caller is handled by a deterministic local fallback.
func set_attention_targets(child_world: Vector3, boat_world: Vector3) -> void:
	if child_world.is_finite() and boat_world.is_finite():
		gaze_child=child_world
		gaze_boat=boat_world
		targets_received=true

func _smooth(a: float,b: float,x: float) -> float:
	var s := clampf((x-a)/(b-a),0,1)
	return s*s*(3-2*s)

func _limb(n: Node3D,a: Vector3,b: Vector3,side: float) -> void:
	var delta := b-a
	var y := delta.normalized()
	# Stable anatomical forward: no 180-degree skin twist when pointing down.
	var z := Vector3.BACK - y*Vector3.BACK.dot(y)
	if z.length_squared()<.05:
		z = Vector3(side,0,.2)-y*Vector3(side,0,.2).dot(y)
	z = z.normalized()
	var x := y.cross(z).normalized()
	z=x.cross(y).normalized()
	n.transform = Transform3D(Basis(x,y*(delta.length()/2.59),z),a)

func animate(t: float, stage: int) -> void:
	if not sculpt_valid:
		return
	var dt := 1.0/60.0 if last_clock<0.0 else clampf(t-last_clock,0,.12)
	var rewound := t < last_clock-.001
	if stage != pose_stage or rewound:
		pose_stage=stage
		stage_time=0.0
	if rewound:
		dt=1.0/60.0
		if stage<5:
			wake=0.0
			reach=0.0
			lift=0.0
			eye_open=0.0
			follow_boat=0.0
			rest=0.0
			greet=0.0
	last_clock=t
	stage_time+=dt
	# Action has readable choreography: the donated light arrives before the
	# eyelids open and BEFORE the offered forearm moves. Lift only after landing;
	# on farewell, keep hand offered until the child has safely stepped off.
	var want_wake:=0.0
	var want_eyes:=0.0
	var want_reach:=0.0
	var want_lift:=0.0
	if stage==5:
		want_wake=_smooth(.48,1.04,stage_time)
		want_eyes=_smooth(.79,1.27,stage_time)
		want_reach=_smooth(1.00,2.14,stage_time)
	elif stage==6 or stage==7:
		want_wake=1.0
		want_eyes=1.0
		want_reach=1.0
		want_lift=_smooth(.90,2.48,stage_time) if stage==6 else 1.0
	elif stage>=8:
		want_wake=1.0
		want_eyes=1.0-_smooth(4.18,5.25,stage_time)
		want_reach=1.0-_smooth(2.09,3.76,stage_time)
		want_lift=1.0-_smooth(.10,1.28,stage_time)
	wake=lerpf(wake,want_wake,1-exp(-dt*7.1))
	eye_open=lerpf(eye_open,want_eyes,1-exp(-dt*8.5))
	reach=lerpf(reach,want_reach,1-exp(-dt*7.2))
	lift=lerpf(lift,want_lift,1-exp(-dt*7.4))
	follow_boat=lerpf(follow_boat,1.0 if stage==7 else 0.0,1-exp(-dt*1.7))
	rest=lerpf(rest,1.0-_smooth(.05,1.8,stage_time) if stage==8 else 0.0,1-exp(-dt*3.4))
	greet=lerpf(greet,(sin(PI*_smooth(.3,2.6,stage_time)) if stage==5 else 0.0),1-exp(-dt*2.1))
	var breath:=sin(t*.73+.45)
	var slow:=sin(t*.32)
	body.position=Vector3(.012*slow,.032*breath,.014*sin(t*.44))
	body.rotation=Vector3(.012*breath,.025*reach-.066*follow_boat,-.016*reach+.006*slow)
	# Turn to the child's face and the boat's actual route, never the active
	# camera. The skull does not overrotate; small ocular movement completes
	# the glance. The sleep pose remains neutral and eyes stay closed.
	var fallback_child:=Vector3(.8,1.75,3.4)
	if stage>=6 and stage<8:
		fallback_child=body.to_local(hand.global_position+Vector3.UP*.92)
	elif stage>=8:
		fallback_child=Vector3(1.7,1.77,5.6)
	var fallback_boat:=Vector3(-5.0,1.03,-4.0).lerp(Vector3(-3.2,1.03,6.4),_smooth(0,5.3,stage_time))
	var cb:=body.to_local(gaze_child) if targets_received else fallback_child
	var bb:=body.to_local(gaze_boat) if targets_received else fallback_boat
	var target:=cb.lerp(bb,follow_boat)
	var from_eyes:=head.position + Vector3(0.0,1.16,.40)
	var aim_vec:=target-from_eyes
	var aim_yaw:=atan2(aim_vec.x,aim_vec.z)
	var aim_pitch:=atan2(-aim_vec.y,maxf(.2,Vector2(aim_vec.x,aim_vec.z).length()))
	var attention:=wake*(1.0-_smooth(4.3,5.70,stage_time) if stage>=8 else 1.0)
	var head_wanted:=Vector3(lerpf(.15,clampf(aim_pitch,.08,.47),attention)+.014*breath,
		lerpf(-.028,clampf(aim_yaw,-.69,.64),attention),
		-.04+.042*greet-.033*reach+.043*rest)
	head.rotation=Vector3(lerp_angle(head.rotation.x,head_wanted.x,1-exp(-dt*3.9)),
		lerp_angle(head.rotation.y,head_wanted.y,1-exp(-dt*3.6)),
		lerp_angle(head.rotation.z,head_wanted.z,1-exp(-dt*3.0)))
	var look_x:=clampf(sin(aim_yaw-head.rotation.y)*.126,-.107,.107)*attention
	var look_y:=-clampf((aim_pitch-head.rotation.x)*.080,-.026,.027)*attention
	var pulse:=.99+.025*sin(t*2.05)
	var heartbeat:=sin(PI*_smooth(.61,1.26,stage_time)) if stage==5 else 0.0
	lens.scale=Vector3.ONE*(1.0+wake*.016*breath+.026*heartbeat)
	for i in range(amber_mats.size()):
		var m:=amber_mats[i]
		var base:=amber_colours[i]
		var exposure:=lerpf(.34,1.0,wake)
		m.albedo_color=Color(base.r*exposure,base.g*exposure,base.b*exposure,1)
		m.emission=Color(1.0,.91,.76,1.0)
		m.emission_energy_multiplier=(.006+(.62+.09*heartbeat)*wake)*pulse
	lamp.light_energy=(.012+.83*wake+.13*heartbeat)*pulse
	var blink_t:=fmod(t+1.63,8.7)
	var blink:=1.0-.95*exp(-pow((blink_t-.32)/.095,2))
	for side in ["R","L"]:
		var eye:Node3D=joints["Eye"+side]
		var lid:Node3D=joints["Lid"+side]
		var openness:=clampf(eye_open*blink,0,1)
		eye.visible=openness>.065
		eye.scale=Vector3(1,maxf(.07,openness),1)
		lid.visible=openness<.97
		lid.scale=Vector3(1,maxf(.03,1-openness),1)
		var gaze:Node3D=joints["Gaze"+side]
		var vergence:float=(.007 if side=="L" else -.007)*attention
		gaze.position=gaze.position.lerp(Vector3(look_x+vergence,look_y,0),1-exp(-dt*7.4))
	# Bend only the torn pennant around the mast, never the rest of the crown.
	banner.rotation.x=.021*sin(t*2.1)+.012*sin(t*3.3)
	banner.rotation.y=.018*sin(t*1.58+.4)
	var rs:=Vector3(1.60,5.76,-.06)
	var re:=Vector3(2.24,3.72,-.005).lerp(Vector3(2.54,3.52,2.00),reach)
	re=re.lerp(Vector3(2.49,4.11,1.15),lift*reach)
	var rw:=Vector3(2.12,1.55,.26).lerp(Vector3(1.63,1.51,4.05),reach)
	rw=rw.lerp(Vector3(1.91,3.72,1.73),lift*reach)
	_limb(joints["UpperR"],rs,re,1)
	_limb(joints["LowerR"],re,rw,1)
	var pr:Node3D=joints["PalmR"]
	pr.position=rw
	pr.rotation=Vector3(lerpf(1.05,-.035,reach),.087*reach,lerpf(-.105,.003,reach))
	var ls:=Vector3(-1.64,5.62,-.11)
	var le:=Vector3(-2.12,3.61,-.055).lerp(Vector3(-2.33,3.64,.20),wake)
	var lw:=Vector3(-1.99,1.43,.16).lerp(Vector3(-2.16,2.06,.69),wake)
	# Off hand gently guides the boat without crossing the amber lens.
	le=le.lerp(Vector3(-2.78,4.30,.37),follow_boat)
	lw=lw.lerp(Vector3(-3.79,4.28,.99),follow_boat)
	_limb(joints["UpperL"],ls,le,-1)
	_limb(joints["LowerL"],le,lw,-1)
	var pl:Node3D=joints["PalmL"]
	pl.position=lw
	pl.rotation=Vector3(1.04-.52*wake-.53*follow_boat,-.13-.46*follow_boat,.16+.03*greet)
	for i in range(4):
		var fr:Node3D=joints["FingerR"+str(i)]
		var fl:Node3D=joints["FingerL"+str(i)]
		# Each digit opens in sequence; dorsal tip flex is not shared by the child anchor.
		fr.rotation.x=-lerpf(.60+.065*i,.045+.023*i,clampf(reach*1.16-.035*i,0,1))
		fr.rotation.y=reach*(float(i)-1.5)*.060
		fl.rotation.x=-lerpf(.49+.05*i,.055+.08*i,clampf(wake*.55+follow_boat*.50,0,1))
		fl.rotation.y=(float(i)-1.5)*(.02+.06*follow_boat)
