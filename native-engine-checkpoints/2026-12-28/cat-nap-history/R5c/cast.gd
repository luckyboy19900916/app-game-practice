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
const MORPH_NAMES=["Spine0X","Spine1X","Spine2X","Spine3X","Spine4X","Spine0Z","Spine1Z","Spine2Z","Spine3Z","Spine4Z","YieldY","Respire","Droop","Gather","TailFlex","EarFlex"]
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


var _rbf_points:Array=[]
var _rbf_inverse:Array=[]
var _rbf_sigma:Array[float]=[]
var _rbf_samples:Array=[]
var _rbf_grad:Array[float]=[0.,0.,0.,0.,0.]
var _rbf_scale:Array[float]=[1.,1.,1.,1.,1.]
const RBF_MAX_XZ:Array[float]=[.72,.43,.24,.42,.090]
const RBF_MAX_GRAD:Array[float]=[.67,.48,.30,.44,.17]
const HEAD_XZ=[Vector2(0.,-1.41),Vector2(0.,-1.02),Vector2(-.32,-.42),Vector2(-.52,-.53),Vector2(0.,-.17)]
const TAIL_XZ=[Vector2(-.20,1.69),Vector2(-.09,1.23),Vector2(.61,.47),Vector2(.70,-.54),Vector2(.29,.24)]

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
		var sites:Array=[]
		for point in metrics.points:sites.append(Vector2(point[0],point[1]))
		_rbf_points.append(sites)
		_rbf_inverse.append(metrics.inverse)
		_rbf_sigma.append(float(metrics.sigma))
		_rbf_setup_samples(i,_soft_centers[i],_soft_spans[i])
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
		_soft_weights.append(_zero_morph())
		_soft_force.append(Vector3.ZERO)
		_soft_rate.append(Vector3.ZERO)
		_soft_lift.append(0.)
		_soft_gather.append(0.)
		_soft_zone_states.append([Vector3.ZERO,Vector3.ZERO,Vector3.ZERO,Vector3.ZERO,Vector3.ZERO])
		_soft_anchor_error.append(Vector3.ZERO)
		_soft_offsets.append(Vector3.ZERO)
		_soft_last_grab.append(_soft_centers[i])
	soft_asset_ok=morph_meshes==30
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

# True normalized Gaussian spatial weights and analytic plane derivatives.
# Black is a continuous long spine; every other shape is genuinely X/Z.
func _rbf_at(i:int,p:Vector2)->Dictionary:
	var sites:Array=_rbf_points[i]
	var sigma2:float=_rbf_sigma[i]*_rbf_sigma[i]
	var w:=PackedFloat32Array([]);var dx:=PackedFloat32Array([]);var dz:=PackedFloat32Array([])
	var total:=0.;var avgx:=0.;var avgz:=0.
	for q in sites:
		var d:Vector2=p-q
		if i==0:d.x=0.
		var t:=exp(-d.length_squared()/(2.*sigma2))
		var gx:float=-d.x/sigma2;var gz:float=-d.y/sigma2
		w.append(t);dx.append(gx);dz.append(gz)
		total+=t;avgx+=t*gx;avgz+=t*gz
	total=maxf(1e-12,total);avgx/=total;avgz/=total
	for k in range(5):
		w[k]/=total;dx[k]=w[k]*(dx[k]-avgx);dz[k]=w[k]*(dz[k]-avgz)
	return {"w":w,"dx":dx,"dz":dz}

func _rbf_setup_samples(i:int, center:Vector3,span:Vector3)->void:
	var sample:Array=[]
	if i==0:
		for z in range(17):
			sample.append(_rbf_at(i,Vector2(center.x,center.z+span.z*(float(z)/16.-.5))))
	else:
		for z in range(5):
			for x in range(5):
				sample.append(_rbf_at(i,Vector2(center.x+span.x*(float(x)/4.-.5),center.z+span.z*(float(z)/4.-.5))))
	_rbf_samples.append(sample)

func _zero_morph()->PackedFloat32Array:
	var a:=PackedFloat32Array([])
	a.resize(MORPH_NAMES.size())
	return a

func _g2(p:Vector2,c:Vector2,r:Vector2)->float:
	var v:Vector2=(p-c)/r
	return exp(-v.length_squared())

func _rbf_mix(w:PackedFloat32Array,coeff:Array[Vector3])->Vector3:
	var s:=Vector3.ZERO
	for k in range(5):s+=coeff[k]*w[k]
	return s

func reset_soft_for_restart()->void:
	_t_last=-1.;_soft_reset=true;_soft_clock=0.
	if not soft_asset_ok:return
	for i in range(5):
		_soft_force[i]=Vector3.ZERO;_soft_rate[i]=Vector3.ZERO
		_soft_lift[i]=0.;_soft_gather[i]=0.;_soft_offsets[i]=Vector3.ZERO
		_soft_last_grab[i]=_soft_centers[i]
		_soft_zone_states[i]=[Vector3.ZERO,Vector3.ZERO,Vector3.ZERO,Vector3.ZERO,Vector3.ZERO]
		_soft_anchor_error[i]=Vector3.ZERO;_rbf_grad[i]=0.;_rbf_scale[i]=1.
		_soft_write(i,_zero_morph())
		var body:Node3D=joints[NAMES[i]+"Body"]
		body.position=_body_base[i];body.scale=Vector3.ONE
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
	var contact:float=clampf(float(data.get("contact_depth",0.)),0.,1.)
	var rebound:float=clampf(float(data.get("contact_rebound",0.)),0.,1.)
	var airborne:float=clampf((cats[i].position.y-.075)/.24,0.,1.)
	var residual:=not held and airborne>0. and release_age<.55
	var grab:Vector3=data.get("grab_local",_soft_last_grab[i])
	if held:_soft_last_grab[i]=grab
	else:grab=_soft_last_grab[i]
	var gp:=Vector2(grab.x,grab.z)
	var gx:=clampf((grab.x-center.x)/span.x,-.58,.58)
	var gz:=clampf((grab.z-center.z)/span.z,-.58,.58)
	var qg:=gz*gz+.72*gx*gx
	var raw:Variant=data.get("soft_spine_lags_local",[])
	var raw_points:Variant=data.get("soft_spine_points_local",[])
	var coefficients:Array[Vector3]=[Vector3.ZERO,Vector3.ZERO,Vector3.ZERO,Vector3.ZERO,Vector3.ZERO]
	var desired:Array[Vector3]=[Vector3.ZERO,Vector3.ZERO,Vector3.ZERO,Vector3.ZERO,Vector3.ZERO]
	var peak:=0.
	var canmove:=actively_dragging or residual
	if canmove and raw.size()==5 and raw_points.size()==5:
		for k in range(5):
			var point:Vector3=raw_points[k]
			var expected:Vector2=_rbf_points[i][k]
			if expected.distance_to(Vector2(point.x,point.z))>.005:
				canmove=false
			var v:Vector3=raw[k]
			v.y=0.
			var gain:float=[1.19,1.05,.90,1.08,.80][i]
			desired[k]=(v*gain).limit_length(RBF_MAX_XZ[i])
			peak=maxf(peak,desired[k].length())
	if canmove and peak>.0001:
		var inverse:Array=_rbf_inverse[i]
		for row in range(5):
			for col in range(5):
				coefficients[row]+=desired[col]*float(inverse[row][col])
		# Compact cats use a stronger smoothing regularizer: their head/face
		# and horizontal width never collapse into a diagonal strip.
		var interp:float=[1.,1.,.82,1.,.45][i]
		for k in range(5):coefficients[k]=desired[k].lerp(coefficients[k],interp)
	var grabweights:=_rbf_at(i,gp)
	var pin:=_rbf_mix(grabweights.w,coefficients)
	var maxgrad:=0.;var maxshift:=0.
	if peak>.0001 and canmove:
		for sample in _rbf_samples[i]:
			var a:=_rbf_mix(sample.dx,coefficients);var b:=_rbf_mix(sample.dz,coefficients)
			maxgrad=maxf(maxgrad,sqrt(a.length_squared()+b.length_squared()))
			maxshift=maxf(maxshift,(_rbf_mix(sample.w,coefficients)-pin).length())
	var safe_scale:=minf(1.,minf(RBF_MAX_GRAD[i]/maxf(.0001,maxgrad),RBF_MAX_XZ[i]/maxf(.0001,maxshift)))
	if not canmove or airborne<.001:safe_scale=0.
	for k in range(5):coefficients[k]*=safe_scale
	pin*=safe_scale
	_rbf_grad[i]=maxgrad*safe_scale;_rbf_scale[i]=safe_scale
	var errs:=0.;var actual:Array=[]
	for k in range(5):
		var q:Vector2=_rbf_points[i][k]
		var val:=_rbf_mix(_rbf_at(i,q).w,coefficients)-pin
		actual.append(val)
		errs=maxf(errs,(val-(desired[k]*safe_scale-pin)).length())
	_soft_zone_states[i]=actual
	_soft_anchor_error[i]=Vector3(errs,0.,0.)
	_soft_force[i]=actual[4]-actual[0]
	_soft_rate[i]=data.get("far_lag_velocity_local",Vector3.ZERO)
	if _soft_reset:_soft_lift[i]=0.;_soft_gather[i]=0.
	var lift_wish:=airborne*(.62 if actively_dragging else .10 if residual else 0.)
	if reduced:lift_wish*=.12
	var lift:=lerpf(_soft_lift[i],lift_wish,1.-exp(-dt*14.))
	if i==3:lift*=.72
	if i==4:lift*=.55
	if not canmove:lift=0.
	_soft_lift[i]=lift
	var gathering:float=[.23,.20,.10,.16,.055][i]
	var gw:=airborne*(gathering if actively_dragging else gathering*.22 if residual else 0.)
	if reduced:gw*=.10
	var gather:=lerpf(_soft_gather[i],gw,1.-exp(-dt*12.))
	if not canmove:gather=0.
	_soft_gather[i]=gather
	var gather_grip:=Vector3(-.19*gx*span.x*(1.-gz*gz),0.,.055*gz*span.z*(1.-gx*gx))
	# Real tail and ear motion is within the integrated skin, not separate
	# pieces rotating or accumulating Euler angles.
	var curl:=sin(_soft_clock*1.6+i*1.3)*(.045 if not reduced else .006)
	var tip:=clampf((_soft_force[i].x)*1.6,-.54,.54) if canmove else curl
	var ear:=clampf((actual[1].x-actual[0].x)*1.3,-.35,.35) if canmove else curl*.65
	var tg:=_g2(gp,TAIL_XZ[i],Vector2(.29,.28))
	var hx:Vector2=HEAD_XZ[i]
	var eg:=_g2(gp,hx+Vector2(.24,-.245),Vector2(.19,.17))-_g2(gp,hx+Vector2(-.24,-.245),Vector2(.19,.17))
	var tip_pin:=Vector3(.065*tg*tip+.041*eg*ear,.020*tg*tip,0.) if canmove else Vector3.ZERO
	var offset:=-pin+Vector3(0.,.115*lift*qg,0.)-gather_grip*gather-tip_pin
	var body:Node3D=joints[NAMES[i]+"Body"]
	body.position+=offset*body.scale;_soft_offsets[i]=offset*body.scale
	# The visible unified skin and face all receive the same continuous RBF.
	# Legacy named joints remain stable markers, face is not a separately
	# rotated shell on top of the body.
	heads[i].rotation=Vector3.ZERO
	joints[NAMES[i]+"Tail"].rotation.z=0.
	var land_y:=contact-rebound
	var breath:float=(sin(_soft_clock*(1.32-.24*_sleep_mix[i])+i*1.31)*.5+.5)
	breath*=.52 if not reduced else .065
	breath*=1.-float(actively_dragging)*.75
	var w:=PackedFloat32Array([])
	for v in coefficients:w.append(v.x/SOFT_AMP)
	for v in coefficients:w.append(v.z/SOFT_AMP)
	w.append(land_y);w.append(breath);w.append(lift);w.append(gather);w.append(tip);w.append(ear)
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
		"body_scale":joints[NAMES[i]+"Body"].scale,"force":_soft_force[i],"force_rate":_soft_rate[i],"actual_zone_forces":_soft_zone_states[i],"anchor_errors_m":_soft_anchor_error[i],"spine_gradient":_rbf_grad[i],"limiter_scale":_rbf_scale[i]}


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
		var sx:=1.
		var sy:=1.
		var sz:=1.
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