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

# R4: selection follows the rendered cat, not its board cell. Every cat owns
# its own material handles; no root scale, collider, pick area or mesh is edited.
var _cat_furs:Array=[]
var _idle_edge:ShaderMaterial
var _focus_edge:ShaderMaterial
var _held_edge:ShaderMaterial
var _focus_index:int=-1
var _held_index:int=-1
var _ink_applied_focus:int=-2
var _edge_states:Array[int]=[-1,-1,-1,-1,-1]
const EYE_REST:Array[float]=[.83,.91,.67,.77,.99]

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
	# R4 builds the two focus/drag outlines once. Only one normal ink
	# pass exists on idle cats, and only the selected cat uses two passes.
	# All fur maps are original and embedded in Cast.glb.
	_setup_ink(model)
	var edge_surfaces:=0
	for mesh_root in cats:
		for part in mesh_root.find_children("*","MeshInstance3D",true,false):
			var mi:=part as MeshInstance3D
			if not mi or not mi.mesh: continue
			for surf in range(mi.mesh.get_surface_count()):
				var sm:=mi.get_active_material(surf) as StandardMaterial3D
				if sm and sm.resource_name.begins_with("fur_"): edge_surfaces+=1

	asset_ok=true
	animate(0.0,0,-1,-1,[0.,0.,0.,0.,0.],[false,false,true,false,false],0.0,false)
	print("CAT_CAST_READY joints=",joints.size()," roots=",cats.size()," actual rug base=",_body_base," ink_edge_surfaces=",edge_surfaces)


# A view-pixel offset, not a world-metre expansion. Both contours are
# outside the rendered silhouette, clipped by actual scene depth. The outer
# plum keyline holds on pale wood; the inner warm ivory holds on a dark cat.
# No lights, particles, permanent pulsing or additive bloom.
func _setup_ink(_model:Node3D)->void:
	var rest_shader:=Shader.new()
	rest_shader.code="""
shader_type spatial;
render_mode unshaded,cull_front,depth_draw_never,shadows_disabled,blend_mix;
void vertex(){
	vec3 n=normalize(NORMAL);
	VERTEX+=vec3(n.x,max(n.y,0.0)*.3,n.z)*.006;
}
void fragment(){ALBEDO=vec3(.062,.037,.033); ALPHA=.52;}
"""
	_idle_edge=ShaderMaterial.new()
	_idle_edge.resource_name="R4_RestInk"
	_idle_edge.shader=rest_shader
	_idle_edge.render_priority=1
	var shader:=Shader.new()
	shader.code="""
shader_type spatial;
render_mode unshaded,cull_front,depth_draw_never,shadows_disabled,blend_mix,fog_disabled;
uniform float width_px=2.0;
uniform vec4 ink:source_color=vec4(1.0);
void vertex(){
	vec4 view_pos=MODELVIEW_MATRIX*vec4(VERTEX,1.0);
	vec4 clip=PROJECTION_MATRIX*view_pos;
	vec3 vn=normalize(MODELVIEW_NORMAL_MATRIX*NORMAL);
	vec2 xy=(PROJECTION_MATRIX*vec4(vn,0.0)).xy*VIEWPORT_SIZE;
	vec2 unit_dir=xy/max(length(xy),.001);
	float px=width_px*clamp(VIEWPORT_SIZE.y/720.0,.78,1.7);
	clip.xy+=unit_dir*(2.0*px/VIEWPORT_SIZE)*clip.w;
	clip.z-=.00001*clip.w;
	POSITION=clip;
}
void fragment(){ALBEDO=ink.rgb; ALPHA=ink.a;}
"""
	_held_edge=_ink_pair(shader,4.05,2.15,Color("#422c3c"),Color("#fff2c7"),"Held")
	_focus_edge=_ink_pair(shader,2.25,1.05,Color("#4d373d"),Color("#f4d69c"),"Focus")
	for i in range(cats.size()):
		var local:Dictionary={}
		for part in cats[i].find_children("*","MeshInstance3D",true,false):
			var mi:=part as MeshInstance3D
			if not mi or not mi.mesh:continue
			for surf in range(mi.mesh.get_surface_count()):
				var mat:=mi.get_active_material(surf) as StandardMaterial3D
				if not mat or not mat.resource_name.begins_with("fur_"):continue
				var key:=mat.get_instance_id()
				if not local.has(key):
					var owned:=mat.duplicate(false) as StandardMaterial3D
					owned.resource_name=mat.resource_name+"_"+NAMES[i]+"_R4"
					owned.next_pass=_idle_edge
					# A low, tinted velvet grazing response, not a glassy rim.
					owned.rim_enabled=true
					owned.rim=.19 if i==0 else (.105 if i==2 else .135)
					owned.rim_tint=.77
					owned.metallic_specular=.32
					local[key]=owned
				mi.set_surface_override_material(surf,local[key])
		_cat_furs.append(local.values())
	_sync_ink(-1)

func _ink_pair(shader:Shader,outer_px:float,inner_px:float,outer:Color,inner:Color,label:String)->ShaderMaterial:
	var a:=ShaderMaterial.new()
	a.shader=shader
	a.resource_name="R4_"+label+"_Outer"
	a.render_priority=2
	a.set_shader_parameter("width_px",outer_px)
	a.set_shader_parameter("ink",outer)
	var b:=ShaderMaterial.new()
	b.shader=shader
	b.resource_name="R4_"+label+"_Inner"
	b.render_priority=3
	b.set_shader_parameter("width_px",inner_px)
	b.set_shader_parameter("ink",inner)
	a.next_pass=b
	return a

# Optional keyboard/accessible focus. Give priority to the one actively
# dragged cat; gameplay ownership, ray selection and input stay in motion.gd.
func set_focus_cat(index:int)->void:
	var bounded:int=index if index>=0 and index<NAMES.size() else -1
	if _focus_index==bounded:return
	_focus_index=bounded
	if asset_ok:_sync_ink(_held_index)

func _sync_ink(held:int)->void:
	if _held_index==held and _ink_applied_focus==_focus_index:return
	_ink_applied_focus=_focus_index
	_held_index=held
	for i in range(_cat_furs.size()):
		var state:int=2 if i==held else (1 if held<0 and i==_focus_index else 0)
		if _edge_states[i]==state:continue
		var edge:ShaderMaterial=_idle_edge if state==0 else (_focus_edge if state==1 else _held_edge)
		for mat in _cat_furs[i]:mat.next_pass=edge
		_edge_states[i]=state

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
	_sync_ink(dragging_index)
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
			var lid_shape:float=lerpf(EYE_REST[i],1.0,.80*h+.12*m)
			eye.scale=Vector3(1.,1.,maxf(.28,open*lid_shape))
			eye.visible=open>.21
			lid.visible=open<=.26
			lid.scale=Vector3.ONE