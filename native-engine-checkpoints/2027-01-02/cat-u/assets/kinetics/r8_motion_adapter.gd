extends RefCounted
## Drop-in visual/material adapter for R8 five cats. Motion owns logical
## root, pointer, masks, entry, accepted release. This NEVER moves logical
## roots or commits a slot. All physical material paths are registered
## under the existing logical root; true grip and support APIs are native.
const Profiles=preload("feline_profiles.gd")
const Binding=preload("native_feline_binding.gd")
const ShaderRef=preload("organic_reference.gdshader")
const N:=9
const BreedLanguage=preload("l_breed_language.gd")
var kind:=""
var logical_root:Node3D
var original_visual:Node3D
var registered_root:Node3D
var overlay:Node3D
var binding:RefCounted
var meshes:Array[MeshInstance3D]=[]
var states:Array[Dictionary]=[]
var live_paths:Array[PackedVector3Array]=[]
var cluster_shifts:Dictionary={}
var group_min:Dictionary={}
var group_guards:Dictionary={}
var path_lateral_max:Array[float]=[]
var support_witnesses:Array[Dictionary]=[]
var support_low:Array[Dictionary]=[]
var support_near:Array[Dictionary]=[]
var cache_loaded:=false
var minimum_rest_y:=INF
var exact_rest_support:Dictionary={}
var held_hit:Dictionary={}
var warp_pin:=Vector3.ZERO
var free_tail:=Vector3.ZERO
var tail_v:=Vector3.ZERO
var tail_shift:=Vector3.ZERO
var tail_release_impulse:=Vector3.ZERO
var tail_loaded:=0.
var tail_triggered:=false
var tail_signal:=0.
var regional_q:=Vector3.ZERO
var regional_v:=Vector3.ZERO
var contact_by_path:Dictionary={}
var rebound_by_path:Dictionary={}
var ground_local:=0.
var floor_world:=.05
var cells:=PackedVector2Array()
var previous_root:=Vector3.ZERO
var observed_velocity:=Vector3.ZERO
var observed_acceleration:=Vector3.ZERO
# Only the long black cat has an actual 90-degree play turn. Track the
# world direction of its eight material spans, not a canned grab animation.
var i_yaw_prev:=0.
var i_yaw_lag:=PackedFloat32Array()
var i_yaw_rate:=PackedFloat32Array()
var i_last_turn_rate:=0.
var i_wrist:=0.
var i_brace:=0.
var i_banked_wrist:=0.
var i_banked_tail:=Vector3.ZERO
var i_banked_path:=PackedVector3Array()
var i_banked_pin:=Vector3.ZERO
var i_support_t:=.85
var i_pulse_age:=Vector3.ZERO
var i_impact_v:=Vector3.ZERO
var i_wrist_axes:Dictionary={}
# J: real gravity-supported, fixed-length 3D spine. A cat retains its
# suspended pose under a stationary hand; it is not a time-driven bend.
var j_pitch:=PackedFloat32Array()
var j_yaw:=PackedFloat32Array()
var j_initial_support_root:=.05
var j_support_anchor_index:=0
var j_release_start_pitch:=PackedFloat32Array()
var j_release_start_yaw:=PackedFloat32Array()
var j_last_height:=0.
var j_floor_scale:=1.
# K: independent spatial memory for the real tracked hand translating,
# not just the change of root yaw. Off-hand spans trail the drag.
var k_prev_grip_world:=Vector3.ZERO
var k_hand_v:=Vector3.ZERO
var k_hand_a:=Vector3.ZERO
var k_lag:=PackedFloat32Array()
var k_lag_rate:=PackedFloat32Array()
# L: four different native anatomies, each with true section lengths and
# velocity-correlated phase. The accepted black K solver remains isolated.
var l_profile:Dictionary={}
var l_angles:Array[Dictionary]=[]
var l_released:Array[Dictionary]=[]
var l_banked_paths:Array[PackedVector3Array]=[]
var l_banked_pin:=Vector3.ZERO
var l_banked_tail:=Vector3.ZERO
var l_contact_path:=0
var l_contact_t:=.5
var l_main_support_t:=.5
var l_first_root:=.05
var l_contact_impulse:=Vector3.ZERO
var l_contact_pulse_age:=Vector3.ZERO
const I_FORE:={"paw:extended front paw":1.0,"paw:relaxed folded front paw":0.80}
var phase:="idle"
var contact_started:=false
var contact_age:=0.
var input_grip_error:=0.
var ready:=false
var overlay_visible:=false
var original_visibility_before:=true
var tail_guard_points:=PackedVector3Array()
var errors:Array[String]=[]
func v3(value:Variant,fallback:Vector3=Vector3.ZERO)->Vector3:
	if value is Vector3:return value
	if value is Array and value.size()==3:return Vector3(value[0],value[1],value[2])
	return fallback
func attach(label:String,root:Node3D,registered_visual:Node3D,source_path:String,anchor_manifest:Dictionary)->bool:
	if ready or label not in Profiles.IDS or not is_instance_valid(root):return false
	kind=label;logical_root=root;original_visual=registered_visual
	registered_root=Node3D.new();registered_root.name="NativeSoftRegistration_"+kind
	logical_root.add_child(registered_root)
	registered_root.transform=Transform3D(Basis(Vector3.UP,Profiles.REG_YAW[kind]),Profiles.REG_OFF[kind])
	binding=Binding.new()
	var cat_manifest:Dictionary=anchor_manifest.get("cats",{}).get(kind,anchor_manifest)
	var cache_file:String=get_script().resource_path.get_base_dir().path_join("cache").path_join(kind+".bin")
	cache_loaded=binding.bind_cached(kind,source_path,registered_root,cat_manifest,cache_file)
	if not cache_loaded:binding=Binding.new()
	if not cache_loaded and not binding.bind(kind,source_path,registered_root,cat_manifest):
		errors.append_array(binding.errors);registered_root.queue_free();return false
	for g in binding.groups:
		if not binding.groups[g].pivot_verified:errors.append("unverified native seam "+g)
	if not binding.authored.get("tail_attachment_verified",false):errors.append("unverified true tail root")
	if kind=="calico" and not binding.paths[1].get("parent_verified",false):errors.append("unverified side arm root")
	if not errors.is_empty():registered_root.queue_free();return false
	overlay=Node3D.new();overlay.name="NativeSectionTransportOverlay";registered_root.add_child(overlay)
	meshes=binding.materialize(overlay,ShaderRef);overlay.visible=false
	cells=binding.local_registered_cells()
	if not cache_loaded or not import_guard_state(binding.cached_guards):build_support_and_guards()
	if kind!="black":l_profile=BreedLanguage.profile(kind)
	reset_dynamics()
	if kind=="black":
		for g in I_FORE:
			var data:Dictionary=binding.groups[g]
			var reach:Vector3=data.center-data.pivot
			i_wrist_axes[g]=reach.cross(Vector3.UP).normalized()
	ready=true
	return true
func section_frame(path:PackedVector3Array,t:float)->Basis:
	var a:Vector3=binding.cubic_at(path,minf(t+.012,1.))-binding.cubic_at(path,maxf(t-.012,0.))
	var tangent:=a.normalized() if a.length()>=.000001 else Vector3(0.,0.,1.)
	var side:=Vector3.UP.cross(tangent)
	if side.length()<.000001:side=Vector3.RIGHT.cross(tangent)
	side=side.normalized()
	return Basis(side,tangent.cross(side),tangent)
func transport(v:Vector3,t:float,id:int,with_pin:bool=true)->Vector3:
	var rest:PackedVector3Array=binding.paths[id].rest_path;var live:=live_paths[id]
	var q:Vector3=binding.cubic_at(live,t)+section_frame(live,t)*(section_frame(rest,t).transposed()*(v-binding.cubic_at(rest,t)))
	return q-warp_pin if with_pin else q
func show_overlay(show:bool)->void:
	if not ready:return
	if overlay_visible==show:return
	overlay_visible=show;overlay.visible=show
	if is_instance_valid(original_visual):
		if show:original_visibility_before=original_visual.visible;original_visual.visible=false
		else:original_visual.visible=original_visibility_before
func reset_dynamics()->void:
	states.clear();live_paths.clear();contact_by_path.clear();rebound_by_path.clear()
	for p in binding.paths:
		var a:=PackedFloat32Array();a.resize(N-1);a.fill(0.)
		var v:=PackedFloat32Array();v.resize(N-1);v.fill(0.)
		var s:=PackedFloat32Array();s.resize(N);s.fill(0.)
		var sv:=PackedFloat32Array();sv.resize(N);sv.fill(0.)
		states.append({"angle":a,"omega":v,"sag":s,"sag_v":sv})
		live_paths.append(p.rest_path.duplicate())
		var id:=live_paths.size()-1;contact_by_path[id]=Vector3.ZERO;rebound_by_path[id]=Vector3.ZERO
	for g in binding.groups:cluster_shifts[g]=Vector3.ZERO
	warp_pin=Vector3.ZERO;free_tail=Vector3.ZERO;tail_v=Vector3.ZERO;tail_shift=Vector3.ZERO;tail_release_impulse=Vector3.ZERO
	tail_loaded=0.;tail_triggered=false;tail_signal=0.;regional_q=Vector3.ZERO;regional_v=Vector3.ZERO
	contact_started=false;contact_age=0.;input_grip_error=0.
	previous_root=registered_root.global_position;observed_velocity=Vector3.ZERO;observed_acceleration=Vector3.ZERO
	i_yaw_prev=registered_root.global_rotation.y
	i_yaw_lag.resize(N-1);i_yaw_lag.fill(0.)
	i_yaw_rate.resize(N-1);i_yaw_rate.fill(0.)
	i_last_turn_rate=0.;i_wrist=0.;i_brace=0.;i_banked_wrist=0.
	i_banked_tail=Vector3.ZERO;i_banked_pin=Vector3.ZERO;i_banked_path=PackedVector3Array()
	i_pulse_age=Vector3.ZERO;i_support_t=.85
	j_pitch.resize(N-1);j_pitch.fill(0.)
	j_yaw.resize(N-1);j_yaw.fill(0.)
	j_release_start_pitch=PackedFloat32Array();j_release_start_yaw=PackedFloat32Array()
	j_initial_support_root=.05;j_support_anchor_index=0;j_last_height=0.;j_floor_scale=1.
	k_prev_grip_world=Vector3.ZERO;k_hand_v=Vector3.ZERO;k_hand_a=Vector3.ZERO
	k_lag.resize(N-1);k_lag.fill(0.);k_lag_rate.resize(N-1);k_lag_rate.fill(0.)
	if kind!="black":
		l_angles.clear();l_released.clear();l_banked_paths.clear()
		for _p in binding.paths:
			var zero:=PackedFloat32Array();zero.resize(N-1);zero.fill(0.)
			l_angles.append({"pitch":zero.duplicate(),"yaw":zero.duplicate(),"lag":zero.duplicate(),"rate":zero.duplicate()})
		l_banked_pin=Vector3.ZERO;l_banked_tail=Vector3.ZERO;l_contact_path=0
		l_contact_t=.5;l_main_support_t=.5;l_first_root=.05
		l_contact_impulse=Vector3.ZERO;l_contact_pulse_age=Vector3.ZERO
	phase="idle";update_materials()
func phase_end()->void:
	if not ready:return
	if phase=="idle" and not overlay_visible and held_hit.is_empty():return
	held_hit={};reset_dynamics();show_overlay(false)
func ray_pick(world_origin:Vector3,world_direction:Vector3)->Dictionary:
	if not ready:return {}
	var inv:=registered_root.global_transform.affine_inverse()
	var d:Vector3=(inv.basis*world_direction).normalized()
	var hit:Dictionary=binding.ray_pick_local(inv*world_origin,d)
	if not hit.is_empty():hit["world"]=registered_root.global_transform*hit.local
	return hit
func begin_grip(hit:Dictionary)->bool:
	if not ready or hit.is_empty() or not hit.has("path_id") or not hit.has("group") or not hit.has("verts") or not hit.has("weights"):return false
	if hit.verts.size()!=3 or hit.uv.size()!=3:return false
	reset_dynamics();held_hit=hit.duplicate(true);phase="held"
	k_prev_grip_world=registered_root.to_global(held_hit.local)
	return true
func actual_cells(slot_world_root:Vector3=Vector3.INF)->PackedVector2Array:
	var inv:=registered_root.global_transform.affine_inverse();var out:=PackedVector2Array()
	var shift:=Vector2.ZERO
	# M preserves the original directions and anatomical outlines, but
	# translates the same native registered cells to the actual accepted
	# slot. This avoids clipping an alternative solution toward the
	# nonexistent old story HOME during its physically measured impact.
	if slot_world_root.is_finite():
		var canonical:=Profiles.logical_home(kind)
		shift=Vector2(slot_world_root.x-canonical.x,slot_world_root.z-canonical.z)
	for c in Profiles.SHAPES[kind]:
		var p:Vector2=Profiles.GRID+Vector2(Profiles.HOMES[kind]+c)+Vector2(.5,.5)+shift
		var q:Vector3=inv*Vector3(p.x,floor_world,p.y)
		out.append(Vector2(q.x,q.z))
	while out.size()<4:out.append(Vector2.ZERO)
	return out
func inside(p:Vector2)->bool:
	for i in range(Profiles.SHAPES[kind].size()):
		var d:=p-cells[i]
		if absf(d.x)<=.500001 and absf(d.y)<=.500001:return true
	return false
func safe(p:Vector2)->bool:
	if not inside(p):return false
	for x in [-.010,.010]:
		for z in [-.010,.010]:
			if not inside(p+Vector2(x,z)):return false
	return true
func distance_outside(p:Vector2)->float:
	var best:=INF
	for i in range(Profiles.SHAPES[kind].size()):
		var d:=p-cells[i]
		best=minf(best,Vector2(maxf(absf(d.x)-.5,0.),maxf(absf(d.y)-.5,0.)).length())
	return best
func fit_delta(p:Vector2,d:Vector2)->Vector2:
	if d.length_squared()<1.e-12:return d
	if not safe(p):return d if safe(p+d) else Vector2.ZERO
	for i in range(Profiles.SHAPES[kind].size()):
		var a:=p-cells[i];var b:=p+d-cells[i]
		if absf(a.x)<=.49 and absf(a.y)<=.49 and absf(b.x)<=.49 and absf(b.y)<=.49:return d
	var lo:=0.;var hi:=1.;var fail:=false
	for t in [.25,.5,.75,1.]:
		if safe(p+d*t):lo=t
		else:hi=t;fail=true;break
	if not fail:return d
	for _i in range(7):
		var t:float=(lo+hi)*.5
		if safe(p+d*t):lo=t
		else:hi=t
	return d*lo
func blend_region(v:Vector3,t:float)->float:
	return lerpf(v.x,v.y,smoothstep(.15,.50,t)) if t<.5 else lerpf(v.y,v.z,smoothstep(.50,.88,t))
func contact_vertical_gain(id:int)->float:
	var f:Dictionary=Profiles.RESPONSE[kind]
	return float(f.get("branch_vertical_gain",f.vertical_gain)) if id==1 else float(f.vertical_gain)
func contact_warp(q:Vector3,v:Vector3,t:float,id:int)->Vector3:
	var cr:Vector3=contact_by_path[id];var rr:Vector3=rebound_by_path[id]
	if cr==Vector3.ZERO and rr==Vector3.ZERO:return q
	var rest:PackedVector3Array=binding.paths[id].rest_path
	var a:=section_frame(rest,t);var b:=section_frame(live_paths[id],t)
	var body:=smoothstep(.06,.28,t)*(1.-.65*smoothstep(.82,1.,t))
	var c:=body*blend_region(cr,t);var r:=body*blend_region(rr,t)
	q.y=ground_local+maxf(0.,q.y-ground_local)*(1.+(-.34*c+.32*r)*contact_vertical_gain(id))
	var lateral:float=(v-binding.cubic_at(rest,t)).dot(a.x)
	var side:=Vector2(b.x.x,b.x.z).normalized();var forward:=Vector2(b.z.x,b.z.z).normalized()
	var spread:=clampf(lateral*(.38*c-.23*r),-.095,.095)
	var longitudinal:float=-.18*(t-.53)*(c-.55*r)
	var delta:=fit_delta(Vector2(q.x,q.z),side*spread+forward*longitudinal)
	q.x+=delta.x;q.z+=delta.y
	return q
func deform(v:Vector3,u:Vector2,pk:int,id:int,g:String,pin:bool=true)->Vector3:
	# Artist's original forepaw and toes swing together around their proven
	# wrist intersection, before the existing spine transport. Shader uses
	# the identical local Rodrigues rotation and unchanged true-grip pin.
	if kind=="black" and pk==1 and i_wrist>.000001 and i_wrist_axes.has(g):
		var p:Vector3=binding.groups[g].pivot
		v=p+Basis(i_wrist_axes[g],i_wrist*float(I_FORE[g]))*(v-p)
	var q:=transport(v,u.x,id,pin)
	if pk==0:return contact_warp(q,v,u.x,id)
	if pk==1:q+=cluster_shifts.get(g,Vector3.ZERO)
	elif pk==2:q+=tail_shift+free_tail*u.y*u.y
	elif pk==3:q+=cluster_shifts.get("head",Vector3.ZERO)+free_tail*(.13*u.y*u.y)
	return q
func deform_part_vertex(part_index:int,vertex_index:int)->Vector3:
	var p:Dictionary=binding.source_parts[part_index]
	return deform(p.verts[vertex_index],p.uv2[vertex_index],p.part_kind,p.path_id,p.group)
func export_guard_state()->Dictionary:
	return {"group_min":group_min,"group_guards":group_guards,"path_lateral_max":path_lateral_max,
		"support_witnesses":support_witnesses,"support_low":support_low,"support_near":support_near,
		"minimum_rest_y":minimum_rest_y,"exact_rest_support":exact_rest_support,"tail_guard_points":tail_guard_points}
func import_guard_state(g:Dictionary)->bool:
	if g.is_empty() or not g.has("support_near") or not g.has("exact_rest_support"):return false
	group_min=g.group_min;group_guards=g.group_guards;minimum_rest_y=g.minimum_rest_y;exact_rest_support=g.exact_rest_support
	tail_guard_points=g.tail_guard_points
	path_lateral_max.clear()
	for x in g.path_lateral_max:path_lateral_max.append(x)
	support_witnesses.clear();support_low.clear();support_near.clear()
	for x in g.support_witnesses:support_witnesses.append(x)
	for x in g.support_low:support_low.append(x)
	for x in g.support_near:support_near.append(x)
	return not support_witnesses.is_empty() and not exact_rest_support.is_empty()

func build_support_and_guards()->void:
	var candidates:Dictionary={}
	for id in range(binding.paths.size()):path_lateral_max.append(0.)
	for i in range(binding.source_parts.size()):
		var p:Dictionary=binding.source_parts[i]
		var key:String="head" if p.group=="ear" else p.group
		if p.part_kind!=0:group_min[key]=minf(float(group_min.get(key,INF)),p.aabb.position.y)
		if p.part_kind!=0:
			if not group_guards.has(key):group_guards[key]=PackedVector2Array()
			var pts:PackedVector2Array=group_guards[key]
			for a in range(16):
				var angle:float=a*TAU/16.;var dir:=Vector2(cos(angle),sin(angle));var best:=-INF;var pick:=Vector2.ZERO
				for v in p.verts:
					var q:=Vector2(v.x,v.z);var dv:=q.dot(dir)
					if dv>best:best=dv;pick=q
				pts.append(pick)
			group_guards[key]=pts
		for j in range(p.verts.size()):
			var v:Vector3=p.verts[j];var u:Vector2=p.uv2[j]
			if p.part_kind==2:
				var xy:=Vector2(v.x,v.z);var near_edge:=false
				for x in [-.05,.05]:
					for z in [-.05,.05]:
						if not inside(xy+Vector2(x,z)):near_edge=true
				if near_edge:tail_guard_points.append(Vector3(xy.x,xy.y,u.y*u.y))
			if v.y<minimum_rest_y:
				minimum_rest_y=v.y;exact_rest_support={"part":i,"vertex":j}
			if p.part_kind==0:
				var id:int=p.path_id;var path:PackedVector3Array=binding.paths[id].rest_path
				var lateral:=absf((v-binding.cubic_at(path,u.x)).dot(section_frame(path,u.x).x))
				path_lateral_max[id]=maxf(path_lateral_max[id],lateral)
			var bin:=mini(15,floori(u.x*16.)) if p.part_kind==0 else 0
			# Actual underside witness in each native part/section.
			for slope in range(5):
				var d:Vector2=Vector2.ZERO if slope==0 else Vector2(.32,0.) if slope==1 else Vector2(-.32,0.) if slope==2 else Vector2(0.,.32) if slope==3 else Vector2(0.,-.32)
				var score:float=v.y+Vector2(v.x,v.z).dot(d)
				var wkey:=str(i)+":"+str(bin)+":"+str(slope)
				if not candidates.has(wkey) or score<float(candidates[wkey].y):candidates[wkey]={"part":i,"vertex":j,"y":score}
	for c in candidates.values():support_witnesses.append(c)
	for i in range(binding.source_parts.size()):
		var p:Dictionary=binding.source_parts[i]
		for j in range(p.verts.size()):
			if p.verts[j].y<=minimum_rest_y+.085:support_low.append({"part":i,"vertex":j})
			if p.verts[j].y<=minimum_rest_y+.026:support_near.append({"part":i,"vertex":j})
func exact_rest_pose()->bool:
	if kind=="black" and i_wrist>.000001:return false
	if warp_pin.length_squared()>1.e-10 or free_tail.length_squared()>1.e-10 or tail_shift.length_squared()>1.e-10:return false
	for id in range(live_paths.size()):
		var r:PackedVector3Array=binding.paths[id].rest_path
		for i in range(r.size()):
			if live_paths[id][i].distance_squared_to(r[i])>1.e-10:return false
		if contact_by_path[id]!=Vector3.ZERO or rebound_by_path[id]!=Vector3.ZERO:return false
	for v in cluster_shifts.values():
		if v.length_squared()>1.e-10:return false
	return true
func measure_witnesses(points:Array[Dictionary],plane_y:float,result:Dictionary)->Dictionary:
	var best:float=result.get("gap",INF)
	for witness in points:
		var p:Dictionary=binding.source_parts[witness.part]
		var q:Vector3=registered_root.global_transform*deform_part_vertex(witness.part,witness.vertex)
		var gap:float=q.y-plane_y
		if gap<best:
			best=gap;result={"gap":gap,"point":q,"mesh":p.name,"group":p.group,"path_id":p.path_id,"method":"native directional/underbody actual vertex"}
	return result
func surface_bottom(plane_y:float)->Dictionary:
	if not ready:return {"gap":INF,"error":"unbound native material"}
	# Once the actual deform paths/anchors are identity near floor, the
	# exact original global minimum from ALL source vertices is valid
	# without scanning each dense torso vertex every 16ms.
	if exact_rest_pose():
		var witness:=exact_rest_support;var p:Dictionary=binding.source_parts[witness.part]
		var q:Vector3=registered_root.global_transform*p.verts[witness.vertex]
		return {"gap":q.y-plane_y,"point":q,"mesh":p.name,"group":p.group,"path_id":p.path_id,"method":"exact all-source identity minimum"}
	var result:=measure_witnesses(support_witnesses,plane_y,{})
	var h:=registered_root.global_position.y+minimum_rest_y-plane_y
	if h<.14:
		# Near-floor actual narrow band plus directional minima. Any actual
		# near-zero/crossing result in nonidentity deformation gets the full
		# wider underside scan, so contact is not based on a guessed root.
		result=measure_witnesses(support_near,plane_y,result)
		if result.get("gap",INF)<=.020 and not contact_started:
			result=measure_witnesses(support_low,plane_y,result)
			result["method"]="full native underside near-contact refinement"
	return result

func guarded_shift(g:String,d:Vector3)->Vector3:
	if not contact_started:return d
	d.y=maxf(d.y,ground_local-float(group_min.get(g,ground_local)))
	var xy:=Vector2(d.x,d.z)
	if xy.length_squared()<1.e-12:return d
	var lo:=0.;var hi:=1.
	for i in range(9):
		var at:=hi if i==0 else (lo+hi)*.5;var valid:=true
		for p in group_guards.get(g,PackedVector2Array()):
			var q:Vector2=p+xy*at
			if inside(p):
				if not inside(q):valid=false;break
			elif distance_outside(q)>distance_outside(p)+.000001:valid=false;break
		if valid:
			lo=at
			if i==0:break
		else:hi=at
	d.x*=lo;d.z*=lo
	return d
func guard_tail_tip(d:Vector3)->Vector3:
	if not contact_started:return d
	d.y=maxf(0.,d.y)
	var xy:=Vector2(d.x,d.z)
	if xy.length_squared()<1.e-12:return d
	var lo:=0.;var hi:=1.
	for i in range(9):
		var f:=hi if i==0 else (lo+hi)*.5;var valid:=true
		for p in tail_guard_points:
			var original:=Vector2(p.x,p.y);var q:=original+Vector2(tail_shift.x,tail_shift.z)+xy*p.z*f
			if inside(original):
				if not inside(q):valid=false;break
			elif distance_outside(q)>distance_outside(original)+.000001:valid=false;break
		if valid:
			lo=f
			if i==0:break
		else:hi=f
	d.x*=lo;d.z*=lo
	return d
func update_shifts()->void:
	for g in binding.groups:
		var a:Dictionary=binding.groups[g];var p:Vector3=a.pivot;var id:int=a.path_id
		var atom:=transport(p,a.rigid_t,id,false)
		var tissue:=contact_warp(transport(p,a.attach_t,id,false),p,a.attach_t,id)
		cluster_shifts[g]=guarded_shift(g,tissue-atom)
	var p:Vector3=binding.authored.tail_attachment_pivot;var t:float=binding.authored.tail_attachment_t
	tail_shift=contact_warp(transport(p,t,0,false),p,t,0)-transport(p,1.,0,false)
	if contact_started:
		tail_shift=guarded_shift("tail",tail_shift)
func i_inertial_turn(dt:float,pin_t:float)->void:
	var yaw:=registered_root.global_rotation.y
	var d:=wrapf(yaw-i_yaw_prev,-PI,PI)
	i_yaw_prev=yaw;i_last_turn_rate=clampf(d/maxf(dt,.0001),-15.,15.)
	var n:=maxi(1,ceili(dt/.0035));var h:=dt/n
	for j in n:
		for i in N-1:
			var t:float=(i+.5)/(N-1)
			var span:=maxf(.32,maxf(pin_t,1.-pin_t))
			var far:=clampf(absf(t-pin_t)/span,0.,1.)
			# Wrist/chest nearest the actual material point follow promptly.
			# The long far end has rotational inertia in WORLD coordinates.
			var mass:=smoothstep(.06,.90,far)*(.74+.26*t)
			var k:=lerpf(28.,6.4,mass)
			var z:=lerpf(.89,.70,mass)
			var lag:=float(i_yaw_lag[i])-d/n
			var av:=float(i_yaw_rate[i])+(-k*k*lag-2.*z*k*float(i_yaw_rate[i]))*h
			i_yaw_rate[i]=clampf(av,-16.,16.)
			i_yaw_lag[i]=clampf(lag+i_yaw_rate[i]*h,-1.20,1.20)
func angular_step(id:int,dt:float,local_vel:Vector3,local_acc:Vector3,pin_t:float,scale:float,reduced:bool)->void:
	var state:Dictionary=states[id];var angles:PackedFloat32Array=state.angle;var omega:PackedFloat32Array=state.omega
	var sag:PackedFloat32Array=state.sag;var sag_v:PackedFloat32Array=state.sag_v
	var rest:PackedVector3Array=binding.paths[id].rest_path;var cfg:Dictionary=Profiles.DYNAMICS[kind]
	var bend_limit:float=cfg.get("arm_bend_rad",.29) if id==1 else cfg.bend_cap_rad
	var sag_cap:float=cfg.get("arm_lag_m",.10) if id==1 else cfg.sag_m
	var rate:float=Profiles.RESPONSE[kind].branch_rate if id==1 else Profiles.RESPONSE[kind].air_rate
	var low:=.17 if reduced else 1.
	var count:=maxi(1,ceili(dt/.0035));var h:=dt/count
	for j in range(count):
		var next:=omega.duplicate()
		for i in range(N-1):
			var t:float=(i+.5)/(N-1);var k:=clampf(absf(t-pin_t)/maxf(.2,maxf(pin_t,1.-pin_t)),0.,1.)
			var side:=section_frame(rest,t).x.lerp(section_frame(rest,pin_t).x,.25).normalized()
			var drive:=clampf(-local_vel.dot(side)*.19-local_acc.dot(side)*.006,-1.,1.)*(1. if t>=pin_t else -1.)*(.90*(.65*k+.35*smoothstep(0.,1.,k))+.28*sin(PI*k))*bend_limit/.78
			var w:=lerpf(17.5,9.1,k)*rate;var z:=lerpf(.84,.48,k)
			var couple:=120.*(angles[maxi(0,i-1)]+angles[mini(N-2,i+1)]-2.*angles[i])+3.4*(omega[maxi(0,i-1)]+omega[mini(N-2,i+1)]-2.*omega[i])
			next[i]=clampf(omega[i]+(w*w*(drive-angles[i])-2.*z*w*omega[i]+couple)*h,-9.,9.)
		omega=next
		for i in range(N-1):angles[i]=clampf(angles[i]+omega[i]*h,-bend_limit,bend_limit)
		for i in range(N):
			var t:float=float(i)/(N-1);var k:=clampf(absf(t-pin_t)/maxf(.2,maxf(pin_t,1.-pin_t)),0.,1.)
			var target:float=-sag_cap*smoothstep(0.,1.,k)*scale
			var w:=lerpf(23.,11.,k)*rate;var z:=.75
			sag_v[i]+=(w*w*(target-sag[i])-2.*z*w*sag_v[i])*h
			sag[i]=clampf(sag[i]+sag_v[i]*h,-sag_cap,sag_cap*.10)
	state.angle=angles;state.omega=omega;state.sag=sag;state.sag_v=sag_v
	var distributed:=angles.duplicate()
	for _i in range(2):
		var old:=distributed.duplicate()
		for j in range(N-1):distributed[j]=lerpf(old[j],(old[maxi(0,j-1)]+old[mini(N-2,j+1)])*.5,.25)
	if kind=="black" and id==0:
		for j in N-1:
			# The angular term has variation even when translation is zero.
			# Integrating each rotated native edge preserves authored length.
			distributed[j]=clampf(distributed[j]*.76+i_yaw_lag[j],-1.18,1.18)
	var live:=rest.duplicate()
	if id==0:
		var pin:=clampi(roundi(pin_t*(N-1)),0,N-1)
		for i in range(pin,N-1):live[i+1]=live[i]+Basis(Vector3.UP,distributed[i]*low*scale)*(rest[i+1]-rest[i])
		for j in range(pin):
			var i:=pin-1-j
			live[i]=live[i+1]-Basis(Vector3.UP,distributed[i]*low*scale)*(rest[i+1]-rest[i])
		for i in range(N):
			live[i].y=rest[i].y+sag[i]*low*scale
			if kind=="black":
				var t:=float(i)/(N-1)
				# Forequarters gather above the rug during the approach; haunch
				# support remains available. This height is banked at true contact.
				live[i].y+=i_brace*(1.-smoothstep(.12,.82,t))
	else:
		# Real separate Calico branch, rooted on verified shoulder seam.
		var parent:Dictionary=binding.paths[id]
		var pivot:Vector3=parent.verified_parent_pivot;var t:float=parent.verified_parent_t
		var twist:=section_frame(live_paths[0],t)*section_frame(binding.paths[0].rest_path,t).transposed()
		var root_point:=transport(pivot,t,0,false)+twist*(rest[0]-pivot)
		live[0]=root_point
		for i in range(N-1):
			var e:Vector3=twist*(rest[i+1]-rest[i])
			live[i+1]=live[i]+Basis(Vector3.UP,distributed[i]*low*scale)*e
		for i in range(1,N):live[i].y+=sag[i]*low*scale*float(i)/(N-1)
	live_paths[id]=live
func j_compose(rest:PackedVector3Array,pin_index:int,pitches:PackedFloat32Array,yaws:PackedFloat32Array,pitch_scale:float=1.)->PackedVector3Array:
	# Every original span keeps its actual chord length in three dimensions.
	# Propagate outwards from the original gripping region, then exact
	# material triangle pinning supplies the final sub-span translation.
	var edges:=PackedVector3Array()
	for i in N-1:
		var e:=Basis(Vector3.UP,float(yaws[i]))*(rest[i+1]-rest[i])
		var side:=Vector3.UP.cross(e.normalized()).normalized()
		if side.length_squared()<.000001:side=Vector3.RIGHT
		edges.append(Basis(side,float(pitches[i])*pitch_scale)*e)
	var out:=rest.duplicate()
	for i in range(pin_index,N-1):out[i+1]=out[i]+edges[i]
	for n in pin_index:
		var i:=pin_index-1-n
		out[i]=out[i+1]-edges[i]
	return out

func k_update_hand(dt:float,held:bool,returning:bool)->void:
	var hand:=registered_root.to_global(held_hit.get("local",Vector3.ZERO))
	var direct:Vector3=(hand-k_prev_grip_world)/maxf(.0005,dt)
	k_prev_grip_world=hand
	direct.y=0.
	# The true material point moves with the ordinary pointer. World-space
	# memory remains coherent when the player turns the cat sideways.
	direct=direct.limit_length(6.2) if held else (direct.limit_length(3.0) if returning else Vector3.ZERO)
	var old:=k_hand_v
	k_hand_v=k_hand_v.lerp(direct,1.-exp(-dt*24.))
	var measured_a:=((k_hand_v-old)/maxf(.0005,dt)).limit_length(44.)
	k_hand_a=k_hand_a.lerp(measured_a,1.-exp(-dt*16.))

func k_section_lag(i:int,dt:float,side:float,mass:float,far:float,local_hand:Vector3,local_a:Vector3,side_axis:Vector3)->float:
	# If the hand moves right, both ends trail left. Head-side spans
	# are propagated backwards, so their signed yaw is opposite to
	# the rear-side spans. Input is measured in world then projected
	# onto this exact local cross-section, never guessed from screen.
	var drive:=local_hand.dot(side_axis)*.56+local_a.dot(side_axis)*.028
	var angle_limit:=1.23 if side<0. else 1.43
	var goal:float=-side*angle_limit*mass*tanh(drive)
	# Near sections have shorter response; heavy hips and tail continue
	# briefly when the hand slows or reverses. There is no idle sine.
	var w:=lerpf(25.,15.,far) if side<0. else lerpf(24.,9.6,far)
	var z:=lerpf(.85,.74,far)
	var steps:=maxi(1,ceili(dt/.0035));var h:=dt/steps
	var v:=float(k_lag_rate[i]);var q:=float(k_lag[i])
	for _n in steps:
		v=clampf(v+(w*w*(goal-q)-2.*z*w*v)*h,-14.,14.)
		q=clampf(q+v*h,-1.45,1.45)
	k_lag[i]=q;k_lag_rate[i]=v
	return q

func j_gravity_path(dt:float,pin_t:float,height:float,held:bool,returning:bool,flight:bool,release_age:float,reduced:bool)->void:
	var rest:PackedVector3Array=binding.paths[0].rest_path
	var anchor:=clampi(roundi(pin_t*(N-1)),0,N-1)
	var low:=.17 if reduced else 1.
	var arc:=float(binding.paths[0].arc_m)
	if flight and phase!="gravity-approach":
		j_release_start_pitch=j_pitch.duplicate();j_release_start_yaw=j_yaw.duplicate()
	var q:=smoothstep(.012,.30,height)
	if not flight:k_update_hand(dt,held,returning)
	var inv:=registered_root.global_transform.basis.inverse()
	var k_local_v:=inv*k_hand_v
	var k_local_a:=inv*k_hand_a
	for i in N-1:
		var t:float=(i+.5)/(N-1)
		var sign_side:=1. if t>pin_t else -1.
		var distance:=absf(t-pin_t)*arc
		var side_arc:=maxf(.10,arc*(1.-pin_t if sign_side>0. else pin_t))
		var far:=clampf(distance/side_arc,0.,1.)
		# Longer unsupported sides carry more mass. The neck is somewhat
		# more articulated than the broad hip; close hand sections stay
		# continuous. This is an equilibrium posture, not a wiggle cycle.
		var leverage:=smoothstep(.065,.52,distance)
		var mass_curve:=lerpf(.67,1.0,smoothstep(.10,.91,far))*leverage
		var tilt:=1.18 if sign_side<0. else 1.29
		# Keep enough natural off-hand gravity curvature at rest, but
		# reduce the previous fixed sway bias: motion should be able to
		# gather the SAME cat in opposite directions through its waist.
		var asym:=.43 if sign_side<0. else .51
		var p:=sign_side*tilt*mass_curve*low*q
		var curve:=sign_side*asym*mass_curve
		# Gravity is bounded by the actual distance from the floor. Until
		# support is lost, the distant end trails below the lifted hands.
		# The witness constraint below resolves real paw and torso extent.
		var inertia:=float(i_yaw_lag[i])*.26
		var drag_lag:=float(k_lag[i])
		if not flight:
			var axis:=section_frame(rest,t).x.lerp(section_frame(rest,pin_t).x,.24).normalized()
			drag_lag=k_section_lag(i,dt,sign_side,mass_curve,far,k_local_v,k_local_a,axis)
		var y:=clampf(curve+drag_lag+inertia,-1.25,1.25)*low*smoothstep(.065,.50,height)
		var rate:=lerpf(25.,13.,far)
		if flight:
			# Once released, the lateral gathering relaxes before the board
			# impact. Vertical suspension persists long enough for a real
			# first-contact region at a root still above its final slot.
			if not j_release_start_pitch.is_empty():
				p=float(j_release_start_pitch[i])*(1.-.24*smoothstep(.025,.31,release_age))
				y=float(j_release_start_yaw[i])*(1.-smoothstep(.020,.195,release_age))
			j_pitch[i]=p;j_yaw[i]=y
		elif returning:
			j_pitch[i]=lerpf(j_pitch[i],p*.65,1.-exp(-dt*rate))
			j_yaw[i]=lerpf(j_yaw[i],y*.50,1.-exp(-dt*rate))
		else:
			j_pitch[i]=lerpf(j_pitch[i],p,1.-exp(-dt*rate))
			# The direction term was already integrated with independent
			# mass and damping. Do not filter it again into a stiff pose.
			j_yaw[i]=y
	# Keep the barely lifted root pinned without allowing far-end floor
	# penetration. Solve the height restriction by changing SPAN ANGLES,
	# never translating the grabbed material or scaling the whole cat.
	j_floor_scale=1.
	live_paths[0]=j_compose(rest,anchor,j_pitch,j_yaw)
	if not flight:
		for _pass in range(3):
			update_shifts()
			if held:compute_pin()
			var witness:=measure_witnesses(support_witnesses,floor_world,{})
			var gap:=float(witness.get("gap",.10))
			# At the beginning, the distant mass is genuinely supported.
			# Higher up it must cleanly detach rather than drag a tail tip
			# across the rug during the entire held posture.
			var clearance:=.010+.205*smoothstep(.42,.88,height)
			if gap>=clearance:break
			var budget:=maxf(.005,height-clearance)
			j_floor_scale*=clampf(budget/maxf(budget+.001,height-gap+.012),.025,.97)
			live_paths[0]=j_compose(rest,anchor,j_pitch,j_yaw,j_floor_scale)
		# Bounded floor support becomes the actual takeoff pose. Do not
		# bank the unavailable underwater desired gravity angle.
		if j_floor_scale<1.:
			for i in N-1:j_pitch[i]*=j_floor_scale
	j_last_height=height

func j_seated_path(frame:Dictionary,dt:float)->void:
	var rest:PackedVector3Array=binding.paths[0].rest_path
	var a:=contact_age+dt
	var actual_root:=registered_root.global_position.y
	var seat_drop:=maxf(0.,j_initial_support_root-actual_root)
	var start_y:=j_initial_support_root
	var home_y:=float(frame.get("contact_home_root_y",floor_world))
	var travel:=maxf(.001,start_y-home_y)
	var seat:=clampf(seat_drop/travel,0.,1.)
	var anchor:=j_support_anchor_index
	# The first support point stays near its initial world position as
	# the root descends. Each progressively farther span relaxes later.
	# Each span is reconstructed at its original chord length.
	var v:=rest.duplicate()
	var anchor_relax:=smoothstep(.035,.25,a)
	v[anchor]=rest[anchor].lerp(i_banked_path[anchor]-i_banked_pin,1.-anchor_relax)
	v[anchor].y+=seat_drop*(1.-anchor_relax)
	var edges:=PackedVector3Array()
	for i in N-1:
		var t:float=(i+.5)/(N-1)
		var delay:=absf(t-i_support_t)*.135
		var amount:=maxf(smoothstep(delay,delay+.25,a),smoothstep(.18,.94,seat)*.72)
		var early:=i_banked_path[i+1]-i_banked_path[i]
		var target:=rest[i+1]-rest[i]
		edges.append(early.normalized().slerp(target.normalized(),amount)*target.length())
	for i in range(anchor,N-1):v[i+1]=v[i]+edges[i]
	for n in anchor:
		var i:=anchor-1-n
		v[i]=v[i+1]-edges[i]
	live_paths[0]=v
	warp_pin=Vector3.ZERO

func l_branch_transform(rest:PackedVector3Array,angles:Dictionary,pitch_scale:float)->PackedVector3Array:
	# Native Calico branch is attached to the measured shoulder pivot; it
	# is not an independent object and never floats away from the torso.
	var par:Dictionary=binding.paths[1]
	var t:float=par.verified_parent_t;var pivot:Vector3=par.verified_parent_pivot
	var twist:=section_frame(live_paths[0],t)*section_frame(binding.paths[0].rest_path,t).transposed()
	var branch:=rest.duplicate()
	branch[0]=transport(pivot,t,0,false)+twist*(rest[0]-pivot)
	for j in N-1:
		var e:Vector3=twist*(Basis(Vector3.UP,float(angles.yaw[j]))*(rest[j+1]-rest[j]))
		var side:=Vector3.UP.cross(e.normalized()).normalized()
		if side.length_squared()<.000001:side=Vector3.RIGHT
		branch[j+1]=branch[j]+Basis(side,float(angles.pitch[j])*pitch_scale)*e
	return branch

func l_recompose(main_t:float,pitch_scale:float=1.)->void:
	var rest:PackedVector3Array=binding.paths[0].rest_path
	var pin_index:=clampi(roundi(main_t*(N-1)),0,N-1)
	live_paths[0]=j_compose(rest,pin_index,l_angles[0].pitch,l_angles[0].yaw,pitch_scale)
	if live_paths.size()==2:
		live_paths[1]=l_branch_transform(binding.paths[1].rest_path,l_angles[1],pitch_scale)

func l_gravity_paths(dt:float,main_t:float,height:float,held:bool,returning:bool,flight:bool,release_age:float,reduced:bool)->void:
	if not flight:k_update_hand(dt,held,returning)
	elif phase!="gravity-approach":l_released=l_angles.duplicate(true)
	var inv:=registered_root.global_transform.basis.inverse()
	var hand_v:=inv*k_hand_v;var hand_a:=inv*k_hand_a
	var low:=.17 if reduced else 1.
	var height_gain:=smoothstep(.018,.32,height)
	var lateral_gain:=smoothstep(.055,.43,height)
	var branch_grip:=int(held_hit.get("path_id",0))==1
	var bp:float=held_hit.get("t",0.) if branch_grip else 0.
	var p:=l_profile
	for id in live_paths.size():
		var rest:PackedVector3Array=binding.paths[id].rest_path
		var pin_t:float=main_t if id==0 else bp
		var arc:float=binding.paths[id].arc_m
		var st:Dictionary=l_angles[id]
		for i in N-1:
			var t:float=(i+.5)/(N-1)
			var side:=1. if t>pin_t else -1.
			var far:=clampf(absf(t-pin_t)/maxf(.10,1.-pin_t if side>0. else pin_t),0.,1.)
			var d:=absf(t-pin_t)*arc
			var art:Dictionary=BreedLanguage.influence(kind,id,t,pin_t)
			var reach:float=maxf(.05,float(p.leverage_m)*(0.65 if id==1 else 1.))
			var mass:=smoothstep(.028,reach,d)*lerpf(.65,1.,smoothstep(.10,.88,far))
			var pitch_cap:float=p.branch_pitch if id==1 else (p.pitch_front if side<0. else p.pitch_rear)
			var drag_cap:float=p.branch_drag if id==1 else (p.drag_front if side<0. else p.drag_rear)
			var curl_cap:float=p.branch_curl if id==1 else (p.curl_front if side<0. else p.curl_rear)
			# Branch root tangents agree across the actual shoulder seam.
			# The elbow/outer wrist gain freedom only out on its own rail.
			if id==1:
				mass*=.25+.75*smoothstep(.05,.30,t)
			var tilt:=side*pitch_cap*mass*float(art.get("pitch",1.))*height_gain*low
			var natural:=side*curl_cap*mass*float(art.get("curl",1.))
			var axis:=section_frame(rest,t).x
			# The curved/L-shaped breeds keep their own local tangent;
			# a global single bend axis would iron out the actual folds.
			axis=axis.lerp(section_frame(rest,pin_t).x,.13).normalized()
			var drive:=hand_v.dot(axis)*.56+hand_a.dot(axis)*.028
			var goal:float=-side*drag_cap*mass*float(art.get("drag",1.))*tanh(drive)
			var w:=lerpf(maxf(25.,float(p.neck_rate)),float(p.neck_rate if side<0. else p.hip_rate),far)
			if id==1:w=lerpf(maxf(25.,float(p.branch_rate)),float(p.branch_rate),far)
			var z:float=p.damping
			if flight and not l_released.is_empty():
				# All nonblack cats start exposing their proper board
				# silhouettes on release, before real first collision.
				# Retain only their own lesser residual hanging weight.
				st.pitch[i]=float(l_released[id].pitch[i])*(1.-.57*smoothstep(.035,.255,release_age))
				st.yaw[i]=float(l_released[id].yaw[i])*(1.-smoothstep(.012,float(p.flight_unfold_s),release_age))
			else:
				var steps:=maxi(1,ceili(dt/.0035));var h:=dt/steps
				var x:float=st.lag[i];var v:float=st.rate[i]
				for _n in steps:
					v=clampf(v+(w*w*(goal-x)-2.*z*w*v)*h,-12.,12.)
					x=clampf(x+v*h,-1.15,1.15)
				st.lag[i]=x;st.rate[i]=v
				var y:=clampf(natural+x,-1.07,1.07)*lateral_gain*low
				if returning:
					tilt*=.62;y*=.5
				st.pitch[i]=lerpf(float(st.pitch[i]),tilt,1.-exp(-dt*w))
				st.yaw[i]=y
		l_angles[id]=st
	l_recompose(main_t)
	if not flight:
		var fit:=1.
		for _pass in range(3):
			update_shifts()
			if held:compute_pin()
			var witness:=measure_witnesses(support_witnesses,floor_world,{})
			var gap:=float(witness.get("gap",.10))
			var clearance:=.010+float(p.air_clearance)*smoothstep(.35,.88,height)
			if gap>=clearance:break
			var budget:=maxf(.005,height-clearance)
			fit*=clampf(budget/maxf(budget+.001,height-gap+.012),.025,.97)
			l_recompose(main_t,fit)
		if fit<1.:
			for st in l_angles:
				for i in N-1:st.pitch[i]*=fit

func l_capture_first_support(frame:Dictionary)->void:
	l_banked_paths.clear()
	for path in live_paths:l_banked_paths.append(path.duplicate())
	l_banked_pin=warp_pin;l_banked_tail=free_tail
	l_first_root=float(frame.get("contact_initial_root_y",registered_root.global_position.y))
	# Read the actual native hit, including a possible Calico branch paw.
	# Its UV material station is taken from the nearest posed source
	# triangle witness, not inferred from a misleading bent bounding box.
	l_contact_path=0;l_contact_t=.5
	if frame.get("support_point_world") is Vector3:
		var at:=registered_root.to_local(frame.support_point_world)
		var mesh:String=frame.get("support_mesh","")
		var best:=INF
		for part in binding.source_parts:
			if part.name!=mesh:continue
			for vi in part.verts.size():
				var posed:=deform(part.verts[vi],part.uv2[vi],part.part_kind,part.path_id,part.group)
				var d2:=posed.distance_squared_to(at)
				if d2<best:
					best=d2;l_contact_path=part.path_id;l_contact_t=part.uv2[vi].x
		if best==INF:l_contact_t=binding.nearest_t(at,0)
	l_main_support_t=float(binding.paths[1].verified_parent_t) if l_contact_path==1 else l_contact_t

func l_seated_paths(frame:Dictionary,dt:float)->void:
	if not contact_started:l_capture_first_support(frame)
	var age:=contact_age+dt
	var seat_drop:=maxf(0.,l_first_root-registered_root.global_position.y)
	var seat:=clampf(seat_drop/maxf(.001,l_first_root-float(frame.get("contact_home_root_y",floor_world))),0.,1.)
	var duration:float=l_profile.contact_unfold_s;var delay_s:float=l_profile.contact_delay_s
	var rest:PackedVector3Array=binding.paths[0].rest_path
	var bank:=l_banked_paths[0]
	var anchor:=clampi(roundi(l_main_support_t*(N-1)),0,N-1)
	var v:=rest.duplicate()
	var anchor_relax:=smoothstep(.015,duration,age)
	v[anchor]=rest[anchor].lerp(bank[anchor]-l_banked_pin,1.-anchor_relax)
	v[anchor].y+=seat_drop*(1.-anchor_relax)
	var edges:=PackedVector3Array()
	for i in N-1:
		var t:float=(i+.5)/(N-1)
		var delay:=absf(t-l_main_support_t)*delay_s
		var amount:=maxf(smoothstep(delay,delay+duration,age),smoothstep(.18,.94,seat)*.72)
		var a:=bank[i+1]-bank[i];var target:=rest[i+1]-rest[i]
		edges.append(a.normalized().slerp(target.normalized(),amount)*target.length())
	for i in range(anchor,N-1):v[i+1]=v[i]+edges[i]
	for n in anchor:
		var i:=anchor-1-n
		v[i]=v[i+1]-edges[i]
	live_paths[0]=v
	if live_paths.size()==2:
		var p:Dictionary=binding.paths[1]
		var t:float=p.verified_parent_t;var pivot:Vector3=p.verified_parent_pivot
		var original:PackedVector3Array=p.rest_path
		var branch_bank:=l_banked_paths[1]
		var old_twist:=section_frame(bank,t)*section_frame(rest,t).transposed()
		var new_twist:=section_frame(v,t)*section_frame(rest,t).transposed()
		var branch:=original.duplicate()
		branch[0]=transport(pivot,t,0,false)+new_twist*(original[0]-pivot)
		for i in N-1:
			var sample:float=(i+.5)/(N-1)
			var delay:=absf(sample-l_contact_t)*delay_s if l_contact_path==1 else .045+sample*delay_s*.65
			var q:=maxf(smoothstep(delay,delay+duration,age),smoothstep(.18,.94,seat)*.72)
			var early:Vector3=old_twist.transposed()*(branch_bank[i+1]-branch_bank[i])
			var target:Vector3=original[i+1]-original[i]
			branch[i+1]=branch[i]+new_twist*(early.normalized().slerp(target.normalized(),q)*target.length())
		live_paths[1]=branch
	warp_pin=Vector3.ZERO

func l_keep_contact()->void:
	# Enforce real sustained support without changing the root, body
	# lengths, shoulder seam or puzzle state. All rails move in unison.
	for _pass in range(2):
		var sample:=measure_witnesses(support_witnesses,floor_world,{})
		var gap:=float(sample.get("gap",0.))
		if absf(gap-.0025)<.002:break
		var offset:=.0025-gap
		for id in live_paths.size():
			for i in N:live_paths[id][i].y+=offset
		update_shifts()
		free_tail=guard_tail_tip(free_tail)

func compute_pin()->void:
	if held_hit.is_empty():warp_pin=Vector3.ZERO;input_grip_error=0.;return
	var v:PackedVector3Array=held_hit.verts;var u:PackedVector2Array=held_hit.uv;var w:Vector3=held_hit.weights
	var pk:int=held_hit.kind;var id:int=held_hit.path_id;var g:String=held_hit.group
	var q:=deform(v[0],u[0],pk,id,g,false)*w.x+deform(v[1],u[1],pk,id,g,false)*w.y+deform(v[2],u[2],pk,id,g,false)*w.z
	warp_pin=q-held_hit.local
	var exact:=deform(v[0],u[0],pk,id,g)*w.x+deform(v[1],u[1],pk,id,g)*w.y+deform(v[2],u[2],pk,id,g)*w.z
	input_grip_error=exact.distance_to(held_hit.local)
func update_contact(dt:float,reduced:bool,impact:float)->void:
	var tune:Dictionary=Profiles.RESPONSE[kind]
	var freq:Vector3=tune.contact_freq
	if not contact_started:
		contact_started=true;contact_age=0.;regional_q=Vector3.ZERO
		var weight:Vector3=tune.weight
		regional_v=(weight*minf(23.,maxf(0.,impact)*5.10*float(tune.impact_gain))).limit_length(35.)*(freq/Vector3(12.6,11.1,10.1))
		if kind=="black":
			i_impact_v=regional_v
			regional_v=Vector3.ZERO
			i_pulse_age=Vector3(absf(.18-i_support_t),absf(.50-i_support_t),absf(.86-i_support_t))*.145
		else:
			l_contact_impulse=regional_v;regional_v=Vector3.ZERO
			l_contact_pulse_age=Vector3(absf(.18-l_main_support_t),absf(.50-l_main_support_t),absf(.86-l_main_support_t))*float(l_profile.contact_delay_s)
		if tail_release_impulse.length_squared()<.000001:tail_release_impulse=registered_root.global_transform.basis.inverse()*observed_velocity
	contact_age+=dt
	var n:=maxi(1,ceili(dt/.0035));var h:=dt/n
	for _k in range(n):
		if kind=="black":
			var before:=contact_age-dt+_k*h
			for i in 3:
				if before-.0000001<=i_pulse_age[i] and i_pulse_age[i]<before+h-.0000001:
					regional_v[i]+=i_impact_v[i]
		else:
			var before:=contact_age-dt+_k*h
			for i in 3:
				if before-.0000001<=l_contact_pulse_age[i] and l_contact_pulse_age[i]<before+h-.0000001:
					regional_v[i]+=l_contact_impulse[i]
		var next:=regional_v
		for i in range(3):
			var coupling:=28.*(regional_q[maxi(0,i-1)]+regional_q[mini(2,i+1)]-2.*regional_q[i])+1.8*(regional_v[maxi(0,i-1)]+regional_v[mini(2,i+1)]-2.*regional_v[i])
			var z:float=.91 if reduced else tune.contact_damping[i]
			next[i]+=(-freq[i]*freq[i]*regional_q[i]-2.*z*freq[i]*regional_v[i]+coupling)*h
		regional_v=next;regional_q+=regional_v*h
	var cfg:Dictionary=Profiles.DYNAMICS[kind]
	var low:=.17 if reduced else 1.
	for id in range(live_paths.size()):
		var local_scale:float=cfg.contact_multiplier
		if id==1:local_scale*=.42
		local_scale=minf(local_scale,float(cfg.side_cap_m)/maxf(.001,.38*path_lateral_max[id]))
		var c:=Vector3.ZERO;var r:=Vector3.ZERO
		for i in range(3):
			c[i]=clampf(regional_q[i],0.,1.)*local_scale*low;r[i]=clampf(-regional_q[i],0.,.48)*local_scale*low
		contact_by_path[id]=c;rebound_by_path[id]=r
	# Late true tip response triggered by hip unloading, not fake idle sine.
	var hip:=regional_q.z;tail_loaded=maxf(tail_loaded,clampf(hip,0.,1.))
	if not reduced and tail_loaded>.12 and hip<=0. and regional_v.z<-.06:tail_triggered=true
	if not tail_triggered or reduced:free_tail=Vector3.ZERO
	else:
		var recoil:=clampf(maxf(0.,-hip)/maxf(.20,tail_loaded*.42),0.,1.)
		tail_signal=lerpf(tail_signal,recoil,1.-exp(-dt*(16. if recoil>tail_signal else float(tune.tail_signal_decay))))
		var d:=Vector2(tail_release_impulse.x,tail_release_impulse.z).normalized()
		var cap:float=cfg.tail_late_cap_m
		var target:=Vector3(d.x*tail_signal*cap*.95,tail_signal*cap*.38,d.y*tail_signal*cap*.95)
		var tw:float=tune.tail_contact_rate
		tail_v+=(tw*tw*(target-free_tail)-2.*.79*tw*tail_v)*dt
		free_tail=(free_tail+tail_v*dt).limit_length(cap)*(1.-smoothstep(tune.tail_fade.x,tune.tail_fade.y,contact_age))
func apply_frame(frame:Dictionary,dt:float)->Dictionary:
	if not ready or dt<=0. or not is_finite(dt):return {"valid":false,"error":"adapter not bound or invalid dt"}
	# Motion remains sole root writer. Use real world root motion if external
	# observed velocity not supplied. No pointer, occupancy or root mutation.
	var next_phase:String=frame.get("phase","idle");var reduced:bool=frame.get("reduced",false)
	if next_phase in ["idle","placed","done"]:
		phase_end();return {"valid":true,"phase":"idle","anchor_error_m":0.}
	if next_phase in ["held","dragging","drag","holding"] and held_hit.is_empty():
		if not begin_grip(frame.get("actual_hit",{})):return {"valid":false,"error":"true native barycentric grip required"}
	floor_world=float(frame.get("floor_world_y",.05));ground_local=floor_world-registered_root.global_position.y
	cells=actual_cells(v3(frame.get("slot_world_root",Vector3.INF),Vector3.INF))
	var observed:Vector3=(registered_root.global_position-previous_root)/dt
	var target_v:Vector3=v3(frame.get("root_velocity_world",observed),observed).limit_length(12.)
	var old:=observed_velocity;observed_velocity=observed_velocity.lerp(target_v,1.-exp(-dt*23.))
	var accel:Vector3=v3(frame.get("root_acceleration_world",(observed_velocity-old)/dt),(observed_velocity-old)/dt).limit_length(48.)
	observed_acceleration=observed_acceleration.lerp(accel,1.-exp(-dt*16.))
	var local_v:Vector3=registered_root.global_transform.basis.inverse()*observed_velocity;var local_a:Vector3=registered_root.global_transform.basis.inverse()*observed_acceleration
	var held:=next_phase in ["held","dragging","drag","holding"]
	if not held and phase in ["held","dragging","drag","holding"]:
		tail_release_impulse=registered_root.global_transform.basis.inverse()*v3(frame.get("release_velocity_world",observed_velocity),observed_velocity)
	var returning:=next_phase in ["return","returning","invalid","cancel"]
	var contact:=next_phase in ["contact","surface-support","abdomen-loaded","rebound-supported"] and bool(frame.get("accepted",false))
	var height:=maxf(0.,registered_root.global_position.y+minimum_rest_y-floor_world)
	var scale:=smoothstep(.015,.55,height)
	if returning:scale*=1.-smoothstep(.05,.76,float(frame.get("release_age",0.)))
	if contact:
		if kind=="black":
			if not contact_started:
				i_banked_path=live_paths[0].duplicate();i_banked_pin=warp_pin
				i_banked_tail=free_tail;i_banked_wrist=i_wrist
				if frame.get("support_point_world") is Vector3:
					var support_local:Vector3=registered_root.to_local(frame.support_point_world)
					i_support_t=binding.nearest_t(support_local,0)
				j_initial_support_root=float(frame.get("contact_initial_root_y",registered_root.global_position.y))
				j_support_anchor_index=clampi(roundi(i_support_t*(N-1)),0,N-1)
			var a:=contact_age+dt
			j_seated_path(frame,dt)
			var fore_delay:=absf(.15-i_support_t)*.145
			i_wrist=i_banked_wrist*(1.-smoothstep(fore_delay,fore_delay+.295,a))
		else:
			l_seated_paths(frame,dt)
		update_contact(dt,reduced,float(frame.get("impact_normal_speed_m_s",0.)))
		if kind=="black" and not tail_triggered:free_tail+=i_banked_tail*(1.-smoothstep(.025,.20,contact_age))
		elif kind!="black" and not tail_triggered:free_tail+=l_banked_tail*(1.-smoothstep(.020,.19,contact_age))
	else:
		for id in range(live_paths.size()):contact_by_path[id]=Vector3.ZERO;rebound_by_path[id]=Vector3.ZERO
		if contact_started:return {"valid":false,"error":"contact phase may not restart before phase_end"}
		var main_t:float=held_hit.get("main_t",.5)
		if kind=="black":
			i_inertial_turn(dt,main_t)
			var m:=.15 if reduced else 1.
			var flight:=next_phase=="gravity-approach"
			var drop_speed:=maxf(0.,-target_v.y)
			var bracing:=smoothstep(.4,2.9,drop_speed) if flight else 0.
			i_brace=lerpf(i_brace,.205*m*bracing,1.-exp(-dt*16.))
			# Rotate the original palms about authored wrist seams. The
			# restrained cat gathers its forepaws while lifted and keeps
			# them briefly braced as its true first support reaches the rug.
			var gather:=clampf(.42+.10*absf(i_last_turn_rate),0.,.78)*smoothstep(.025,.42,height) if held else (.43+.21*bracing if flight else 0.)
			i_wrist=lerpf(i_wrist,gather*m,1.-exp(-dt*(13. if flight else 11.)))
		if kind=="black":
			j_gravity_path(dt,main_t,height,held,returning,next_phase=="gravity-approach",float(frame.get("release_age",0.)),reduced)
		else:
			l_gravity_paths(dt,main_t,height,held,returning,next_phase=="gravity-approach",float(frame.get("release_age",0.)),reduced)
		var cap:float=Profiles.DYNAMICS[kind].tail_air_cap_m
		var target:Vector3=(-local_v*.045).limit_length(cap)
		if kind=="black":
			var tail_point:Vector3=binding.authored.tail_rail[-1]
			var pivot:Vector3=binding.cubic_at(binding.paths[0].rest_path,main_t)
			target=(target-Vector3.UP.cross(tail_point-pivot)*i_last_turn_rate*.040).limit_length(cap)
		target.y=clampf(target.y,-cap*.52,cap*.40)
		var tw:float=Profiles.RESPONSE[kind].tail_air_rate
		tail_v+=(tw*tw*(target-free_tail)-2.*.69*tw*tail_v)*dt
		free_tail=(free_tail+tail_v*dt).limit_length(cap)*scale*(.17 if reduced else 1.)
		update_shifts()
		if held:compute_pin()
		else:warp_pin*=exp(-dt*16.)*scale
	update_shifts()
	if contact:
		free_tail=guard_tail_tip(free_tail)
		if kind=="black":
			# Continue real support after the first collision while the
			# body uncoils. Merely interpolating to rest made the true
			# support lift off again halfway through the root's seat-down.
			# Translate the posed rail along the support normal, NOT the
			# logical root, keeping all of its spans and joints rigidly
			# continuous as successively more of the cat meets the rug.
			for _pass in range(2):
				var sample:=measure_witnesses(support_witnesses,floor_world,{})
				var gap:=float(sample.get("gap",0.))
				if absf(gap-.003)<.002:break
				var offset:=.003-gap
				for k in N:live_paths[0][k].y+=offset
				update_shifts()
				free_tail=guard_tail_tip(free_tail)
		else:l_keep_contact()
	if not bool(frame.get("defer_material_upload",false)):update_materials()
	show_overlay(bool(frame.get("show_overlay",true)));previous_root=registered_root.global_position;phase=next_phase
	return {"valid":true,"phase":phase,"anchor_error_m":input_grip_error,"contact_age_s":contact_age,"tail_displacement_m":free_tail.length()}
func update_materials()->void:
	if meshes.is_empty():return
	for i in range(meshes.size()):
		var p:Dictionary=binding.source_parts[i];var id:int=p.path_id;var mat:ShaderMaterial=meshes[i].mesh.surface_get_material(0)
		if kind=="black" and i_wrist_axes.has(p.group):
			mat.set_shader_parameter("wrist_axis_local",i_wrist_axes[p.group])
			mat.set_shader_parameter("wrist_pivot_local",binding.groups[p.group].pivot)
			mat.set_shader_parameter("wrist_curl",i_wrist*float(I_FORE[p.group]))
		mat.set_shader_parameter("live_path",live_paths[id]);mat.set_shader_parameter("rest_path",binding.paths[id].rest_path)
		mat.set_shader_parameter("grip_pin",warp_pin);mat.set_shader_parameter("free_tail",free_tail)
		mat.set_shader_parameter("attachment_shift_local",tail_shift if p.group=="tail" else cluster_shifts.get("head" if p.group=="ear" else p.group,Vector3.ZERO))
		mat.set_shader_parameter("contact_regions",contact_by_path[id]);mat.set_shader_parameter("rebound_regions",rebound_by_path[id]);mat.set_shader_parameter("contact_vertical_gain",contact_vertical_gain(id))
		mat.set_shader_parameter("support_floor_local",ground_local);mat.set_shader_parameter("cell_centers_local",cells if cells.size()==4 else binding.local_registered_cells())
		mat.set_shader_parameter("cell_count",Profiles.SHAPES[kind].size())
func head_pose()->Transform3D:
	if not ready:return Transform3D.IDENTITY
	var t:float=binding.groups.head.rigid_t;var rest:PackedVector3Array=binding.paths[0].rest_path;var live:=live_paths[0]
	var b:=section_frame(live,t)*section_frame(rest,t).transposed()
	var p:Vector3=binding.cubic_at(live,t)-b*binding.cubic_at(rest,t)-warp_pin+cluster_shifts.get("head",Vector3.ZERO)
	return Transform3D(b,p)
func read_spine()->Dictionary:
	return {"ready":ready,"kind":kind,"phase":phase,"live_paths":live_paths,"grip_pin":warp_pin,"head_pose":head_pose(),
		"anchor_error_m":input_grip_error,"contact_regions":contact_by_path,"rebound_regions":rebound_by_path,
		"contact_age_s":contact_age,"tail_displacement_m":free_tail.length(),"original_root":logical_root,"writes_game_occupancy":false}
