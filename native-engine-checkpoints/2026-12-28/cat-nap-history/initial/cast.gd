extends Node3D
## Five original storybook cats. All world roots and puzzle occupancy belong
## solely to main/Motion. This role poses sculpted local body/head/eyes/ears,
## paw and tucked tail; no physics/collision override or hidden tile model.
const MODEL:="res://assets/cast/Cast.glb"
const NAMES=["Black","Calico","Snow","Tabby","Kit"]
var cats:Array[Node3D]=[]
var targets:Array[Node3D]=[]
var heads:Array[Node3D]=[]
var joints:Dictionary={}
var asset_ok:=false
var _body_base:Array[Vector3]=[]
var _sleep_mix:Array[float]=[0.,0.,1.,0.,0.]
var _held_mix:Array[float]=[0.,0.,0.,0.,0.]
var _move_mix:Array[float]=[0.,0.,0.,0.,0.]
var _t_last:=-1.0

func _ready()->void:
	var model:Node3D
	if FileAccess.file_exists(MODEL+".import") and ResourceLoader.exists(MODEL,"PackedScene"):
		var scene:=ResourceLoader.load(MODEL,"PackedScene") as PackedScene
		if scene:model=scene.instantiate() as Node3D
	if not model:
		var doc:=GLTFDocument.new()
		var state:=GLTFState.new()
		state.handle_binary_image=GLTFState.HANDLE_BINARY_EMBED_AS_UNCOMPRESSED
		if doc.append_from_file(MODEL,state)==OK:model=doc.generate_scene(state) as Node3D
	if not model:
		_fail();return
	add_child(model)
	for name in NAMES:
		var required:Array[String]=[name,name+"Body",name+"Target",name+"Head",name+"Tail"]
		for side in ["L","R"]:
			for what in ["Ear","Eye","Lid","Front"]:required.append(name+what+side)
			if name in ["Black","Calico"]:required.append(name+"Back"+side)
		for label in required:
			var n:=model.find_child(label,true,false) as Node3D
			if not n:
				push_error("CAT_CAST_MISSING "+label);_fail();return
			joints[label]=n
		cats.append(joints[name]);targets.append(joints[name+"Target"]);heads.append(joints[name+"Head"])
		var body:Node3D=joints[name+"Body"];_body_base.append(body.position)
	# A deliberately thin warm ink edge on the original fur silhouettes.
	# The real lit fur remains PBR. An inverted shell only shows its outer
	# edge; downward expansion is suppressed to leave the actual rug contact.
	var line_shader:=Shader.new()
	line_shader.code="""
shader_type spatial;
render_mode unshaded,cull_front,depth_draw_never,shadows_disabled,blend_mix;
void vertex(){
	vec3 n=normalize(NORMAL);
	VERTEX+=vec3(n.x,max(n.y,0.0)*.30,n.z)*.006;
}
void fragment(){
	ALBEDO=vec3(.085,.048,.036);
	ALPHA=.49;
}"""
	var line:=ShaderMaterial.new();line.shader=line_shader;line.render_priority=1
	var edge_surfaces:=0
	for part in model.find_children("*","MeshInstance3D",true,false):
		var mesh:=part as MeshInstance3D
		for surf in range(mesh.mesh.get_surface_count()):
			var mat:=mesh.get_active_material(surf) as StandardMaterial3D
			if mat and mat.resource_name.begins_with("fur_"):
				mat.next_pass=line;edge_surfaces+=1
	asset_ok=true
	animate(0.0,0,-1,-1,[0.,0.,0.,0.,0.],[false,false,true,false,false],0.0,false)
	print("CAT_CAST_READY joints=",joints.size()," roots=",cats.size()," actual rug base=",_body_base," ink_edge_surfaces=",edge_surfaces)

func _fail()->void:
	push_error("Original Cast.glb unavailable; no fake gameplay tiles")
	# Keep interface safe for diagnostic failure. Main uses asset_ok and the
	# real verified roles; fallback has no visible substitute shape.
	if cats.is_empty():
		for id in NAMES:
			var root:=Node3D.new();root.name=id+"Fallback";add_child(root);cats.append(root)
			var a:=Node3D.new();root.add_child(a);a.position=Vector3.UP*.40;targets.append(a);heads.append(a)

func animate(t:float,_stage:int,moving_index:int,dragging_index:int,landed:Array,asleep:Array,sleepy:float,reduced:bool)->void:
	if not asset_ok:return
	var dt:=1.0/60.0 if _t_last<0 or t<_t_last else clampf(t-_t_last,0.0,.1)
	var reset:=_t_last<0 or t<_t_last
	_t_last=t
	var calm:=.35 if reduced else 1.0
	for i in range(NAMES.size()):
		var id:String=NAMES[i]
		var sleeping:bool=i==2 or (i<asleep.size() and bool(asleep[i]))
		var held:=float(i==dragging_index)
		var moving:=float(i==moving_index)
		var soft_land:=clampf(float(landed[i]),0,1) if i<landed.size() else 0.0
		if reset:
			_sleep_mix[i]=float(sleeping);_held_mix[i]=held;_move_mix[i]=moving
		else:
			_sleep_mix[i]=lerpf(_sleep_mix[i],float(sleeping),1-exp(-dt*9.2))
			_held_mix[i]=lerpf(_held_mix[i],held,1-exp(-dt*10.0))
			_move_mix[i]=lerpf(_move_mix[i],moving,1-exp(-dt*7.0))
		var zz:=_sleep_mix[i]
		var h:=_held_mix[i]
		var m:=_move_mix[i]
		var dream:=maxf(zz,clampf(sleepy,0,1)*.62)
		var breath:=sin(t*lerpf(1.47,1.03,dream)+i*1.31)*calm
		var body:Node3D=joints[id+"Body"]
		# Original fixed cell silhouette. The small bounded horizontal motion
		# is deliberately inside the measured original shape inset after the larger R2 forms.
		var sx:=1.+.005*breath+.009*soft_land*calm-.010*h
		var sy:=1.+.026*breath*(.75+.25*dream)-.102*soft_land*calm+.028*h+.013*m*calm
		var sz:=1.+.004*breath+.007*soft_land*calm+.004*m*calm-.010*h
		body.scale=Vector3(sx,sy,sz)
		# Compensate the exact authored minimum-rest-y offset as scale
		# changes, so breathing never makes a sleeping cat hover/sink.
		var base:Vector3=_body_base[i]
		body.position=Vector3(base.x,base.y*sy,base.z)
		var head:Node3D=heads[i]
		head.rotation=Vector3(-.020*h+.012*sin(t*1.23+i)*calm*(1-zz*.60),.020*sin(t*.89+i*.64)*calm*(.30+.70*m+.45*h),.013*sin(t*1.14+i*1.4)*calm+.018*h)
		var tail:Node3D=joints[id+"Tail"]
		tail.rotation.y=(.012*sin(t*1.6+i*1.5)+.012*sin(t*4.2+i)*m+.008*h)*calm*(1-.63*zz)
		# Contained local tail wiggle. No arm/ear crosses a cell's visible
		# border, including the two concave cats' unoccupied notches.
		for side in ["L","R"]:
			var s:float=-1.0 if side=="L" else 1.0
			var ear:Node3D=joints[id+"Ear"+side]
			ear.rotation=Vector3(.015*sin(t*1.26+i+s)*calm*(1-zz),s*.022*h,s*.030*m*calm+.017*sin(t*1.70+i+s)*calm*(1-zz*.45))
			var front:Node3D=joints[id+"Front"+side]
			front.rotation.x=s*.014*sin(t*1.85+i)*calm*(.3+.70*m)+.016*h
			if id in ["Black","Calico"]:
				var back:Node3D=joints[id+"Back"+side]
				back.rotation.x=.014*sin(t*2.0+i+s)*calm*(.4+.6*m)
			var phase:=fmod(t+(i+1)*.83,4.7+float(i)*.43)
			var blink:=1.0-.98*exp(-pow((phase-.27)/.105,2))
			if h>.55:blink=maxf(blink,.74)
			var open:=clampf((1-zz)*blink,0,1)
			if id=="Snow":open=0
			var eye:Node3D=joints[id+"Eye"+side]
			var lid:Node3D=joints[id+"Lid"+side]
			eye.scale=Vector3(1.,1.,maxf(.28,open))
			eye.visible=open>.21
			lid.visible=open<=.26
			lid.scale=Vector3.ONE