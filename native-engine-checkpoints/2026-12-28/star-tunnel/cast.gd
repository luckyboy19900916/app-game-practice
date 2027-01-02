extends Node3D
## Native original civil transport and story cast. Main owns all world roots.
const MODEL:="res://assets/cast/Cast.glb"
var ship:Node3D
var pilot:Node3D
var lamp:Node3D
var robot:Node3D
var robot_target:Node3D
var mother:Node3D
var bear:Node3D
var headlight:Node3D
var engines:Array[Node3D]=[]
var joints:Dictionary={}
var asset_ok:=false
var _pilot_head:Node3D
var _pilot_body:Node3D
var _robot_body:Node3D
var _mother_reveal:Node3D
var _engine_lights:Array[StandardMaterial3D]=[]
var _nose_lights:Array[StandardMaterial3D]=[]
var _robot_lights:Array[StandardMaterial3D]=[]
var _beacon_lights:Array[StandardMaterial3D]=[]
var _cabin_light:OmniLight3D
var _last_t:=-1.0
var _friend_mix:=0.0
var _engine:=0.0
var _invite:=0.0
var _mother_mix:=0.0
var _skid_mix:=0.0
var _last_stage:=-1
var _last_friend:=false
var _friend_timer:=0.0
var _pose_calm:=1.0

func _ready()->void:
	var model:Node3D
	if FileAccess.file_exists(MODEL+".import") and ResourceLoader.exists(MODEL,"PackedScene"):
		var scene:=ResourceLoader.load(MODEL,"PackedScene") as PackedScene
		if scene:model=scene.instantiate() as Node3D
	if not model:
		var doc:=GLTFDocument.new()
		var state:=GLTFState.new()
		state.handle_binary_image=GLTFState.HANDLE_BINARY_EMBED_AS_UNCOMPRESSED
		if doc.append_from_file(MODEL,state)==OK:
			model=doc.generate_scene(state) as Node3D
	if not model:
		_fail()
		return
	add_child(model)
	for id in ["Ship","ShipShell","Cockpit","Canopy","LampAnchor","NoseLamp","PilotBody","PilotHead","PilotTarget","PilotEye0","PilotEye1","PilotLid0","PilotLid1","PilotScarf",
		"Robot","RobotBody","RobotTarget","RobotEye0","RobotEye1","RobotSad","RobotSmile","RobotAntenna","AntennaBulb","RobotHover","RobotHoverGlow",
		"Mother","MotherReveal","MotherBody","MotherHead","MotherEye0","MotherEye1","MotherLid0","MotherLid1"]:
		var n:=model.find_child(id,true,false) as Node3D
		if not n:
			push_error("Star ferry cast missing "+id);_fail();return
		joints[id]=n
	for side in ["L","R"]:
		for prefix in ["Engine","Exhaust","Skid","PilotArm","RobotArm","MotherArm"]:
			var id:=String(prefix)+String(side)
			var n:=model.find_child(id,true,false) as Node3D
			if not n:
				push_error("Star ferry cast missing "+id);_fail();return
			joints[id]=n
	ship=joints["Ship"];pilot=joints["PilotTarget"];lamp=joints["LampAnchor"]
	robot=joints["Robot"];robot_target=joints["RobotTarget"];mother=joints["Mother"]
	bear=pilot;headlight=lamp
	_pilot_head=joints["PilotHead"];_pilot_body=joints["PilotBody"]
	_robot_body=joints["RobotBody"];_mother_reveal=joints["MotherReveal"]
	engines.append(joints["EngineL"]);engines.append(joints["EngineR"])
	# Real glazing is translucent only, never depth-writing over the occupant.
	# The glTF stores a transparent fallback for any external editor.
	var glass_shader:=Shader.new()
	glass_shader.code="""
shader_type spatial;
render_mode blend_mix,depth_draw_never,cull_back;
void fragment(){
	float f=pow(1.0-abs(dot(NORMAL,VIEW)),2.8);
	ALBEDO=mix(vec3(.45,.66,.75),vec3(.70,.91,.96),f);
	ROUGHNESS=.20;METALLIC=.03;
	EMISSION=vec3(.08,.18,.25)*f*.31;
	ALPHA=.035+.235*f;
}"""
	var glazing:=ShaderMaterial.new()
	glazing.shader=glass_shader
	glazing.render_priority=4
	_replace_material(joints["Canopy"],glazing)
	# Compact, fading civilian propulsion glow, never a projectile or beam.
	var flow_shader:=Shader.new()
	flow_shader.code="""
shader_type spatial;
render_mode blend_add,depth_draw_never,cull_disabled,unshaded,shadows_disabled;
uniform vec3 tint:source_color=vec3(.35,.73,.92);
uniform float strength=.63;
void fragment(){
	float f=abs(dot(normalize(NORMAL),VIEW));
	float tail=pow(clamp(UV.y,0.,1.),2.25);
	ALBEDO=tint;
	EMISSION=tint*.50;
	ALPHA=tail*(.060+.24*f)*strength;
}"""
	for side in ["L","R"]:
		var m:=ShaderMaterial.new();m.shader=flow_shader;m.set_shader_parameter("strength",.45)
		_replace_material(joints["Exhaust"+side],m)
		_unique_emission(joints["Engine"+side],"nav_teal",_engine_lights)
	var h:=ShaderMaterial.new();h.shader=flow_shader;h.set_shader_parameter("strength",.42)
	_replace_material(joints["RobotHoverGlow"],h)
	_unique_emission(joints["NoseLamp"],"lamp_amber",_nose_lights)
	for k in ["RobotEye0","RobotEye1","RobotSad","RobotSmile"]:
		_unique_emission(joints[k],"robot_eye",_robot_lights)
	_unique_emission(joints["AntennaBulb"],"beacon",_beacon_lights)
	# Gentle cabin light is independent of the exterior ship navigation lamp.
	_cabin_light=OmniLight3D.new()
	_cabin_light.name="ReadingWarmth"
	_cabin_light.light_color=Color("#ffe0b8")
	_cabin_light.light_energy=.32
	_cabin_light.omni_range=1.48
	_cabin_light.omni_attenuation=1.5
	_cabin_light.shadow_enabled=false
	ship.add_child(_cabin_light)
	_cabin_light.position=Vector3(.07,1.10,.20)
	asset_ok=true
	animate(0,0,0,0,0,0,false,false)
	print("STAR_CAST_READY joints=",joints.size()," engine mats=",_engine_lights.size()," nose mats=",_nose_lights.size()," robot lights=",_robot_lights.size())

func _mesh_nodes(root:Node3D)->Array[MeshInstance3D]:
	var out:Array[MeshInstance3D]=[]
	if root is MeshInstance3D:out.append(root as MeshInstance3D)
	for n in root.find_children("*","MeshInstance3D",true,false):
		out.append(n as MeshInstance3D)
	return out

func _replace_material(root:Node3D,material:Material)->void:
	for mesh in _mesh_nodes(root):
		mesh.material_override=material
		mesh.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func _unique_emission(root:Node3D,name:String,out:Array[StandardMaterial3D])->void:
	for mesh in _mesh_nodes(root):
		if not mesh.mesh:continue
		for i in range(mesh.mesh.get_surface_count()):
			var src:=mesh.get_active_material(i) as StandardMaterial3D
			if not src:continue
			if src.resource_name!=name:continue
			var m:=src.duplicate() as StandardMaterial3D
			m.emission_enabled=true
			mesh.set_surface_override_material(i,m)
			out.append(m)

func _anchor(label:String,parent:Node3D,p:Vector3=Vector3.ZERO)->Node3D:
	var n:=Node3D.new();n.name=label;parent.add_child(n);n.position=p;return n

func _fail()->void:
	push_error("Original Star Tunnel cast could not load")
	ship=_anchor("ShipFallback",self);pilot=_anchor("PilotFallback",ship,Vector3(0,.9,-.3));lamp=_anchor("LampFallback",ship,Vector3(0,.03,-2.12))
	robot=_anchor("RobotFallback",self);robot_target=_anchor("RobotTargetFallback",robot,Vector3(0,.1,.4))
	mother=_anchor("MotherFallback",self);bear=pilot;headlight=lamp

func _smooth(a:float,b:float,t:float)->float:
	var k:=clampf((t-a)/maxf(.0001,b-a),0,1)
	return k*k*(3-2*k)

func _blink(prefix:String,t:float,period:float,offset:float)->void:
	var f:=fmod(t+offset,period)
	var opening:=1.0-.96*exp(-pow((f-.24)/.095,2))
	for i in range(2):
		var e:Node3D=joints[prefix+"Eye"+str(i)]
		var l:Node3D=joints[prefix+"Lid"+str(i)]
		e.visible=opening>.12;e.scale.y=maxf(.11,opening)
		l.visible=opening<.91;l.scale.y=maxf(.12,1-opening*.83)

func animate(t:float,stage:int,speed:float,turn:float,phase:float,headlight_value:float,friend:bool,reduced:bool=false)->void:
	if not asset_ok:return
	var dt:=1.0/60.0 if _last_t<0 else clampf(t-_last_t,0,.10)
	if t<_last_t:
		dt=1.0/60.0;_friend_mix=0.0;_invite=0.0;_mother_mix=0.0;_skid_mix=0.0;_engine=0.0;_friend_timer=0.0
	_last_t=t
	_last_stage=stage
	if friend and not _last_friend:_friend_timer=0.0
	_last_friend=friend
	if friend:_friend_timer+=dt
	var calm:=.55 if reduced else 1.0
	_pose_calm=calm
	var vis_speed:=clampf(absf(speed)/8.2,0,1)
	_friend_mix=lerpf(_friend_mix,1.0 if friend else 0.0,1-exp(-dt*3.1))
	_engine=lerpf(_engine,vis_speed,1-exp(-dt*3.4))
	var wait_pose:=stage==0 and absf(speed)<1.2 or stage==6 and headlight_value<.35
	var invite_target:=1.0 if wait_pose else 0.0
	_invite=lerpf(_invite,invite_target,1-exp(-dt*3.6))
	# During launch invitation and when switching on the room lamp, seated
	# bear turns shoulders AND head to the visible side of the clear canopy.
	# Actual vessel direction/roll never changes here.
	var side:float=-1.0 if stage==0 else 1.0
	var shoulder_turn:=side*.57*_invite
	# Near home the real face in the real window becomes the focus. Resolve
	# bearing from the current vessel frame; no camera or gameplay root moves.
	var home_dir:=Vector3.ZERO
	var home_yaw:=0.0
	if stage>=7 and is_instance_valid(mother):
		home_dir=ship.to_local(mother.global_position+Vector3.UP*.052)-Vector3(0,.815,-.31)
		home_yaw=wrapf(atan2(home_dir.x,home_dir.z)-PI,-PI,PI)
		shoulder_turn+=clampf(home_yaw*.27,-.48,.48)
	_pilot_body.rotation=Vector3(.014*sin(t*1.9)*calm,PI+shoulder_turn,-.044*clampf(turn,-1,1))
	var yaw:=side*1.69*_invite
	if stage==5:
		yaw=-1.20
	elif friend and stage==6 and headlight_value>.5:yaw=-.29
	elif stage>=7:
		yaw=clampf(home_yaw-shoulder_turn,-1.48,1.48)
	else:
		yaw+=sin(t*.82)*.14*(1.0-_invite)*calm
	var pitch:=.015+sin(t*1.25)*.036*calm-.12*_invite
	if stage>=7 and home_dir.length_squared()>.04:
		pitch=clampf(atan2(-home_dir.y,Vector2(home_dir.x,home_dir.z).length()),-.17,.27)
	_pilot_head.rotation=Vector3(lerp_angle(_pilot_head.rotation.x,pitch,1-exp(-dt*4.3)),lerp_angle(_pilot_head.rotation.y,yaw,1-exp(-dt*4.0)),.034*sin(t*.77)*calm)
	for k in ["L","R"]:
		var s:float=-1.0 if k=="L" else 1.0
		var paw:Node3D=joints["PilotArm"+k]
		var wave:=.18*sin(t*4.4)*_invite*calm if s<0 else 0.0
		paw.rotation=Vector3(-.11+vis_speed*.035+.09*_invite*wave,-s*.10+s*.17*_invite,s*(.05+.31*_invite)+wave)
	var scarf:Node3D=joints["PilotScarf"]
	scarf.rotation=Vector3(.041*sin(t*3.2)*calm,-.055*clampf(turn,-1,1),.09*sin(t*2.6)*calm)
	_blink("Pilot",t,5.7,1.3)
	# Soft thrust follows normal cruise; no targeting or weapon behaviour.
	for s in ["L","R"]:
		var plume:Node3D=joints["Exhaust"+s]
		plume.scale=Vector3(.83+.17*_engine,.86+.14*_engine,.35+.93*_engine)
		plume.visible=_engine>.055
		var nodes:=_mesh_nodes(plume)
		for mesh in nodes:
			if mesh.material_override is ShaderMaterial:
				(mesh.material_override as ShaderMaterial).set_shader_parameter("strength",.28+.51*_engine)
		var skid:Node3D=joints["Skid"+s]
		skid.position.y=-.397-.035*_skid_mix
	_skid_mix=lerpf(_skid_mix,_smooth(2.1,5.1,phase) if stage>=8 else 0.0,1-exp(-dt*4.6))
	for m in _engine_lights:
		m.emission=Color("#9bdde8")
		m.emission_energy_multiplier=.34+.82*_engine
	for m in _nose_lights:
		m.emission=Color("#ffe2ae")
		m.emission_energy_multiplier=.045+1.5*headlight_value
	_cabin_light.light_energy=.32+.13*_invite+.08*_friend_mix
	_pose_robot(t,stage,phase,dt,calm)
	var reveal:=_smooth(.40,1.65,phase) if stage==8 else 0.0
	_mother_mix=lerpf(_mother_mix,reveal,1-exp(-dt*4.8))
	_pose_mother(t,_mother_mix,calm,false)

func _pose_robot(t:float,stage:int,phase:float,dt:float,calm:float)->void:
	var wave:=_smooth(.0,.6,_friend_timer)*(1.0-_smooth(2.9,4.9,_friend_timer))*_friend_mix
	var sad:=1.0-_friend_mix
	_robot_body.position=Vector3(0,.050*sin(t*2.3)*calm,0)
	_robot_body.rotation=Vector3(.105*sad+.014*sin(t*1.4),-.27*_friend_mix+.045*sin(t*1.3)*calm,.13*sin(t*1.4)*sad*calm+.065*sin(t*2.3)*_friend_mix*calm)
	var b:=fmod(t+1.6,4.7)
	var blink:=1.0-.91*exp(-pow((b-.22)/.093,2))
	for i in range(2):
		var e:Node3D=joints["RobotEye"+str(i)]
		e.scale=Vector3(1.0, maxf(.09,lerpf(.42,.99,_friend_mix)*blink),1.0)
	var rs:Node3D=joints["RobotSad"];var rp:Node3D=joints["RobotSmile"]
	rs.visible=_friend_mix<.48;rp.visible=_friend_mix>=.48
	for k in ["L","R"]:
		var s:float=-1.0 if k=="L" else 1.0
		var arm:Node3D=joints["RobotArm"+k]
		var hello:=wave*(.84+.45*sin(t*6.2)*calm) if s<0 else 0.0
		arm.rotation=Vector3(.065*sin(t*2.8+s)*calm, .15*_friend_mix,-s*(-.10+.15*sad+hello))
	var antenna:Node3D=joints["RobotAntenna"]
	antenna.rotation=Vector3(.07*sin(t*2.3)*calm+.20*sad,0,sin(t*3.1)*.10*calm)
	for m in _robot_lights:
		m.emission=Color("#6bcad9").lerp(Color("#b1ffe9"),_friend_mix)
		m.emission_energy_multiplier=.48+.42*_friend_mix
	for m in _beacon_lights:
		m.albedo_color=Color("#e55d50").lerp(Color("#e6c67a"),_friend_mix)
		m.emission=m.albedo_color
		m.emission_energy_multiplier=.50+.14*_friend_mix
	var hover:Node3D=joints["RobotHoverGlow"]
	hover.scale.y=.81+.09*sin(t*5.0)*calm+.19*_friend_mix

func pose_mother(t:float,reveal:float,landed:bool=false)->void:
	# Main owns explicit reveal and landing. This is the authoritative
	# override after animate(), not a separate timed fade-out.
	if asset_ok:_pose_mother(t,clampf(reveal,0,1),_pose_calm,landed)

func _pose_mother(t:float,r:float,calm:float,landed:bool)->void:
	# Mother root is centred/oriented at the actual house window. Only her
	# local upper body leans forwards or ducks back. No changes to house.
	_mother_reveal.visible=r>.016
	_mother_reveal.position=Vector3(0, -.095*(1-r),lerpf(-.34,.045,r))
	_mother_reveal.rotation=Vector3(-.045*r,0,0)
	var h:Node3D=joints["MotherHead"]
	var dir:=mother.to_local(pilot.global_position)
	var face_yaw:=clampf(atan2(dir.x,dir.z),-.40,.40)
	h.rotation=Vector3(-.06+.065*sin(t*1.9)*r*calm,face_yaw*r+.035*sin(t*.8)*r,.043*sin(t*1.65)*r*calm)
	var left:Node3D=joints["MotherArmL"];var right:Node3D=joints["MotherArmR"]
	left.rotation=Vector3(-.15,0,-.35*r)
	var salute:=1.08*r+.095*sin(t*2.0)*r*calm if landed else 2.22*r+.28*sin(t*5.1)*r*calm
	right.rotation=Vector3(-.13-.06*sin(t*2.8)*r,.055,salute)
	_blink("Mother",t,6.3,2.5)
