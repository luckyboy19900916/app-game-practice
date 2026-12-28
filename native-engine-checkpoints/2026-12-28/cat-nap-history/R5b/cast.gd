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
const EYE_REST:Array[float]=[.76,.91,.67,.77,.99]


# R5 original per-vertex soft-body basis. Data from motion is read-only.
const MORPH_NAMES=["HeadX","BellyX","TailX","HeadZ","BellyZ","TailZ","YieldY","Respire","Droop","Gather"]
const SOFT_METRICS="res://assets/cast/soft_basis.json"
const SOFT_AMP=.55
var soft_asset_ok:=false
var _soft_meshes:Array=[]
var _soft_centers:Array[Vector3]=[]
var _soft_spans:Array[Vector3]=[]
var _soft_weights:Array=[]
var _soft_force:Array[Vector3]=[]
var _soft_rate:Array[Vector3]=[]
var _soft_lift:Array[float]=[]
var _soft_gather:Array[float]=[]
var _soft_offsets:Array[Vector3]=[]
var _soft_last_grab:Array[Vector3]=[]
var _soft_dt:=1./60.
var _soft_clock:=0.
var _soft_reset:=true
var _soft_phase:=0.0
var _soft_zone_states:Array=[]
var _soft_anchor_error:Array[Vector3]=[]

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
	_setup_soft()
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
	_held_edge=_ink_pair(shader,3.35,1.55,Color("#422c3c"),Color("#f4dfbb"),"Held")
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


func _setup_soft()->void:
	var file:=FileAccess.open(SOFT_METRICS,FileAccess.READ)
	if not file:
		push_error("CAT_R5_SOFT_METADATA_MISSING")
		return
	var decoded:Variant=JSON.parse_string(file.get_as_text())
	if not decoded is Dictionary or not decoded.has("metrics"):
		push_error("CAT_R5_SOFT_METADATA_INVALID")
		return
	var morph_meshes:=0
	for i in range(cats.size()):
		var metrics:Dictionary=decoded.metrics[NAMES[i]]
		var center:Variant=metrics.center
		var span:Variant=metrics.span
		_soft_centers.append(Vector3(center[0],center[1],center[2]))
		_soft_spans.append(Vector3(span[0],span[1],span[2]))
		var meshes:Array=[]
		for part in cats[i].find_children("*","MeshInstance3D",true,false):
			var mi:=part as MeshInstance3D
			if not mi or not mi.mesh:continue
			if mi.get_blend_shape_count()!=MORPH_NAMES.size():
				push_error("CAT_R5_SOFT_TARGET_MISSING "+mi.name)
				return
			var indices:PackedInt32Array=[]
			for shape_name in MORPH_NAMES:
				var idx:=mi.find_blend_shape_by_name(shape_name)
				if idx<0:
					push_error("CAT_R5_SOFT_NAME_MISSING "+mi.name+" "+shape_name)
					return
				indices.append(idx)
			# Keep vertex-displaced bounds conservatively visible near viewport edge.
			mi.extra_cull_margin=.35
			meshes.append({"mesh":mi,"indices":indices})
			morph_meshes+=1
		if meshes.is_empty():
			push_error("CAT_R5_SOFT_EMPTY "+NAMES[i])
			return
		_soft_meshes.append(meshes)
		_soft_weights.append(PackedFloat32Array([0.,0.,0.,0.,0.,0.,0.,0.,0.,0.]))
		_soft_force.append(Vector3.ZERO)
		_soft_rate.append(Vector3.ZERO)
		_soft_lift.append(0.)
		_soft_gather.append(0.)
		_soft_zone_states.append([Vector3.ZERO,Vector3.ZERO,Vector3.ZERO])
		_soft_anchor_error.append(Vector3.ZERO)
		_soft_offsets.append(Vector3.ZERO)
		_soft_last_grab.append(_soft_centers[i])
	soft_asset_ok=morph_meshes>=59
	print("CAT_R5_SOFT_READY meshes=",morph_meshes," basis=",MORPH_NAMES.size()," root/mask untouched")

func _soft_write(i:int,weights:PackedFloat32Array)->void:
	var old:PackedFloat32Array=_soft_weights[i]
	for k in range(weights.size()):
		if absf(weights[k]-old[k])<.0007:continue
		for e in _soft_meshes[i]:
			var instance:MeshInstance3D=e.mesh
			instance.set_blend_shape_value(e.indices[k],weights[k])
		old[k]=weights[k]
	_soft_weights[i]=old

# Real GPU morph vertices: grab-local quadratic blend interpolates continuous
# displacement across every body/head/limb surface. Coefficients form a spring
# with damping, driven by actual measured input velocity and acceleration.
# The one common subgeometry offset pins the chosen point; root, ray-pick and
# occupied cell masks remain owned by Motion. Once grounded only Y may yield.

# Three independent anatomical curve regions, evaluated identically to the
# original R5b generated target positions. Smooth neck/haunch transition.
func _zone_weights(u:float)->Vector3:
	var a:=clampf((u-.17)/.28,0.,1.)
	var b:=clampf((u-.56)/.28,0.,1.)
	var h:=1.-a*a*(3.-2.*a)
	var t:=b*b*(3.-2.*b)
	return Vector3(h,1.-h-t,t)

func _zone_mix(w:Vector3,mid:Vector3,far:Vector3,dmax:float)->Vector3:
	var f:=clampf(w.x/maxf(.15,dmax),0.,1.)
	if f<.45:return mid*(f/.45)
	return mid.lerp(far,(f-.45)/.55)

func reset_soft_for_restart()->void:
	_t_last=-1.
	_soft_reset=true
	_soft_clock=0.
	if not soft_asset_ok:return
	for i in range(5):
		_soft_force[i]=Vector3.ZERO;_soft_rate[i]=Vector3.ZERO
		_soft_lift[i]=0.;_soft_gather[i]=0.
		_soft_offsets[i]=Vector3.ZERO
		_soft_last_grab[i]=_soft_centers[i]
		_soft_zone_states[i]=[Vector3.ZERO,Vector3.ZERO,Vector3.ZERO]
		_soft_anchor_error[i]=Vector3.ZERO
		_soft_write(i,PackedFloat32Array([0.,0.,0.,0.,0.,0.,0.,0.,0.,0.]))
		var body:Node3D=joints[NAMES[i]+"Body"]
		body.position=_body_base[i]
		body.scale=Vector3.ONE
		heads[i].rotation=Vector3.ZERO
		joints[NAMES[i]+"Tail"].rotation=Vector3.ZERO

func apply_soft_frame(i:int,data:Dictionary,reduced:bool)->void:
	if not soft_asset_ok or i<0 or i>=5:return
	var dt:=clampf(_soft_dt,0.,.06)
	var center:=_soft_centers[i]
	var span:=_soft_spans[i]
	var actively_dragging:bool=bool(data.get("dragging",data.get("held",false)))
	var held:bool=bool(data.get("held",false))
	var release_age:float=float(data.get("release_age",1.))
	var settle:float=clampf(float(data.get("settle",0.)),0.,1.)
	var airborne:float=clampf((cats[i].position.y-.075)/.24,0.,1.)
	var residual:=not held and airborne>0. and release_age<.55
	var grab:Vector3=data.get("grab_local",_soft_last_grab[i])
	if held:_soft_last_grab[i]=grab
	else:grab=_soft_last_grab[i]
	var gx:=clampf((grab.x-center.x)/span.x,-.58,.58)
	var gz:=clampf((grab.z-center.z)/span.z,-.58,.58)
	var ug:=clampf(gz+.5,0.,1.)
	var qg:=gz*gz+.72*gx*gx
	# Motion owns TWO independently integrated real position springs. No extra
	# caster spring, velocity-derived fake jiggle or dependency on message rate.
	var mid:Vector3=data.get("mid_lag_local",Vector3.ZERO)
	var far:Vector3=data.get("far_lag_local",Vector3.ZERO)
	mid.y=0.;far.y=0.
	var maxmid:=.38 if i==0 else .25
	var maxfar:=.68 if i==0 else .40
	mid=(mid*(.85 if i==0 else .95)).limit_length(maxmid);far=(far*(1.42 if i==0 else 1.20)).limit_length(maxfar)
	if not actively_dragging and not residual or airborne<.001:
		mid=Vector3.ZERO;far=Vector3.ZERO
	var ma:Vector3=data.get("mid_anchor_local",center)
	var fa:Vector3=data.get("far_anchor_local",center)
	var um:=clampf((ma.z-center.z)/span.z+.5,0.,1.)
	var uf:=clampf((fa.z-center.z)/span.z+.5,0.,1.)
	var wg:=_zone_weights(ug);var wm:=_zone_weights(um);var wf:=_zone_weights(uf)
	var mat:=Basis(Vector3(wg.x,wm.x,wf.x),Vector3(wg.y,wm.y,wf.y),Vector3(wg.z,wm.z,wf.z))
	var zone:Array[Vector3]=[Vector3.ZERO,Vector3.ZERO,Vector3.ZERO]
	if absf(mat.determinant())>.11 and absf(uf-ug)>.26:
		var inv:=mat.inverse()
		var x:=inv*Vector3(0.,mid.x,far.x)
		var z:=inv*Vector3(0.,mid.z,far.z)
		for k in range(3):
			zone[k]=Vector3(x[k],0.,z[k]).limit_length(maxfar*1.18)
	else:
		# Side or center grab: keep three zones continuous even when the
		# anatomical projection of the three real anchors is degenerate.
		var dmax:=maxf(absf(.02-ug),absf(.98-ug))
		for k in range(3):
			var dist:=absf(float(k)*.48+.02-ug)
			zone[k]=_zone_mix(Vector3(dist,0.,0.),mid,far,dmax)
	var pin:=zone[0]*wg.x+zone[1]*wg.y+zone[2]*wg.z
	var mid_test:=zone[0]*wm.x+zone[1]*wm.y+zone[2]*wm.z-pin
	var far_test:=zone[0]*wf.x+zone[1]*wf.y+zone[2]*wf.z-pin
	_soft_anchor_error[i]=Vector3((mid_test-mid).length(),(far_test-far).length(),0.)
	_soft_zone_states[i]=[zone[0]-pin,zone[1]-pin,zone[2]-pin]
	_soft_force[i]=far
	_soft_rate[i]=data.get("far_lag_velocity_local",Vector3.ZERO)
	if _soft_reset:
		_soft_lift[i]=0.;_soft_gather[i]=0.
	var lift_wish:=airborne*(.75 if actively_dragging else .10 if residual else 0.)
	if reduced:lift_wish*=.12
	var lift:=lerpf(_soft_lift[i],lift_wish,1.-exp(-dt*14.))
	if not actively_dragging and not residual:lift=0.
	_soft_lift[i]=lift
	var gather_wish:=airborne*(.44 if actively_dragging else .12 if residual else 0.)
	if reduced:gather_wish*=.12
	var gather:=lerpf(_soft_gather[i],gather_wish,1.-exp(-dt*11.))
	if not actively_dragging and not residual:gather=0.
	_soft_gather[i]=gather
	var gather_grip:=Vector3(-.27*gx*span.x*(1.-1.5*gz*gz),0.,.080*gz*span.z*(1.-gx*gx))
	var offset:=-pin+Vector3(0.,.155*lift*qg,0.)-gather_grip*gather
	var body:Node3D=joints[NAMES[i]+"Body"]
	body.position+=offset*body.scale
	_soft_offsets[i]=offset*body.scale
	# Tip articulation follows local difference, never integrates an angle.
	# Vertex deformation is the visually dominant curvature; these just let
	# facial parts and tucked tail acknowledge it. No sticky twist at contact.
	var head_bend:=clampf((zone[1].x-zone[0].x)/maxf(.45,span.z*.4),-.20,.20)
	var tail_bend:=clampf((zone[2].x-zone[1].x)/maxf(.45,span.z*.4),-.24,.24)
	var head_pitch:=clampf((zone[1].z-zone[0].z)*.12,-.10,.10)
	heads[i].rotation.y+=head_bend*.16
	heads[i].rotation.x+=head_pitch
	var tail:Node3D=joints[NAMES[i]+"Tail"]
	tail.rotation.y+=tail_bend*.19
	tail.rotation.z=clampf(tail_bend*.28,-.065,.065)
	for side in ["L","R"]:
		var ear:Node3D=joints[NAMES[i]+"Ear"+side]
		ear.rotation.z-=head_bend*.16
		ear.rotation.x-=head_pitch*.31
	var land_y:=settle*(1.0 if not reduced else .10)
	var breath:float=(sin(_soft_clock*(1.32-.24*_sleep_mix[i])+i*1.31)*.5+.5)
	breath*=.54 if not reduced else .08
	breath*=1.-float(actively_dragging)*.75
	var w:=PackedFloat32Array([zone[0].x/SOFT_AMP,zone[1].x/SOFT_AMP,zone[2].x/SOFT_AMP,zone[0].z/SOFT_AMP,zone[1].z/SOFT_AMP,zone[2].z/SOFT_AMP,land_y,breath,lift,gather])
	_soft_write(i,w)

# Actual mesh instance values and anchored subgeometry state for independent QA.
# This is not proof of raster appearance; use actual rendered silhouettes too.
func soft_probe(i:int)->Dictionary:
	if not soft_asset_ok or i<0 or i>=5:return {}
	var sample:Dictionary=_soft_meshes[i][0]
	var actual:=PackedFloat32Array([])
	var instance:MeshInstance3D=sample.mesh
	for idx in sample.indices:actual.append(instance.get_blend_shape_value(idx))
	return {"enabled":true,"mesh":str(instance.name),"mesh_count":_soft_meshes[i].size(),"names":MORPH_NAMES,
		"actual":actual,"grab_local":_soft_last_grab[i],"anchored_body_offset":_soft_offsets[i],
		"head_rotation":heads[i].rotation,"tail_rotation":joints[NAMES[i]+"Tail"].rotation,
		"body_scale":joints[NAMES[i]+"Body"].scale,"force":_soft_force[i],"force_rate":_soft_rate[i],"actual_zone_forces":_soft_zone_states[i],"anchor_errors_m":_soft_anchor_error[i]}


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
	_soft_dt=dt
	_soft_clock=t
	_soft_reset=reset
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
		tail.rotation=Vector3(0.,(.012*sin(t*1.6+i*1.5)+.012*sin(t*4.2+i)*m+.008*h)*calm*(1-.63*zz),0.)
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