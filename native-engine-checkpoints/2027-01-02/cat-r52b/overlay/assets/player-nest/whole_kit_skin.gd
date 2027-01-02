extends RefCounted
# One real imported skeleton/skin, shared by every scene and both controllers.
# CPU queries use the same imported joint palette and weights as visible mesh.
# Conservative per-node bone bounds accelerate exact posed triangle hits and
# exact minimum posed source vertex. No old kit cache, old mesh, or proxy.
const D:="res://assets/player-nest/"
const SHA:="ccc0240a7c015c5b9cac4c1f6f88157a108d846ae1befea85770550900fc80c4"
var logical_root:Node3D
var registered_root:Node3D
var model:Node3D
var skin:MeshInstance3D
var skeleton:Skeleton3D
var meshes:Array[MeshInstance3D]=[]
var verts:=PackedVector3Array()
var indices:=PackedInt32Array()
var joint:=PackedInt32Array()
var weights:=PackedFloat32Array()
var order:=PackedInt32Array()
var boxes:Array[AABB]=[]
var tree:=PackedInt32Array()
var masks:=PackedInt32Array()
var region:=PackedByteArray()
var names:Array=[]
var groups:Array=[]
var rest_q:Array[Quaternion]=[]
var rest_p:Array[Vector3]=[]
var rest_scale:Array[Vector3]=[]
var rest_basis:Array[Basis]=[]
var rest_global:Array[Transform3D]=[]
var far_palm_pinned:=false
var rib_floor_adjusted:=false
var stroke_rib_y:=0.
var stroke_support_guard_count:=0
var stroke_support_min:=INF
var bone_ids:=PackedInt32Array()
var skin_mats:Array[Transform3D]=[]
var rest_mats:Array[Transform3D]=[]
var rest_vertices:=PackedVector3Array()
var rest_node_min:=PackedInt32Array()
var rest_min_id:=0
var changed_mask:=2097151
var posed_boxes:Array[AABB]=[]
var box_stamp:=PackedInt32Array()
var posed_verts:=PackedVector3Array()
var vert_stamp:=PackedInt32Array()
var serial:=1
var ready:=false
var cache_loaded:=false
var overlay_visible:=false # the same visible mesh is never an overlay.
var phase:="idle"
var errors:Array[String]=[]
var binding:Dictionary={}
var live_paths:Array=[]
var held_hit:Dictionary={}
var hold_angles:Array[Vector3]=[]
var angles:Array[Vector3]=[]
var pin_target:=Vector3.ZERO
var pin_shift:=Vector3.ZERO
var input_grip_error:=0.
var last_floor_index:=0
var last_support:Dictionary={}
var support_ms:=0.
var max_support_ms:=0.
var max_pick_ms:=0.
var last_support_eval:=0
var max_support_eval:=0
var last_pick_eval:=0
var max_pick_eval:=0
var last_velocity:=Vector3.ZERO
var idle_active:=false
var idle_started:=-100.
var quiet_mode:=false
var quiet_cancel_epoch:=-INF
var quiet_response_amount:=0.
var quiet_response_peak:=0.
var pose_log:Array[Dictionary]=[]
var import_receipt:Dictionary={}
var best_face_vertex:=-1
var physical_floor:=.05
var eye_detail:RefCounted
var eye_snapshot_override:=Vector2(-1.,-1.)
# R52b isolated source candidate. OFF selects the old motion equations.
# All palette/group indexes below refer to the verified native R40b skin proof, not GLB node order.
const R52_BEARING_SKIN := [0, 1, 2, 3, 6, 8]
const R52_TORSO_JOINTS := [1, 6, 7, 8]
const R52_CARRY_JOINTS := [1, 2, 3, 4, 6, 7, 8, 18]
var r52_enabled:bool="--r52-weight=off" not in OS.get_cmdline_user_args()
var r52_low:=PackedInt32Array() # Actual underside exemplars by native skin region and X/Z quadrant.
var r52_gain:=0.
var r52_bend:=Vector3.ZERO
var r52_leg_axis:=Vector3.ZERO
var r52_hock_axis:=Vector3.ZERO
var r52_far_low:=-1
var r52_far_axis:=Vector3.ZERO
var r52_legs:=0.
var r52_air_mix:=0.
var r52_loaded:=false
var r52_air:Array[Vector3]=[]
var r52_side:=-1 # Set only by a tightly reconciled actual contact witness.


func setup(root:Node3D,registration:Node3D,imported:Node3D)->bool:
	logical_root=root;registered_root=registration;model=imported
	if FileAccess.get_sha256(D+"Mikan_SideRest.glb")!=SHA:return false
	var mi:=model.find_children("*","MeshInstance3D",true,false);var sk:=model.find_children("*","Skeleton3D",true,false)
	if mi.size()!=1 or sk.size()!=1:return false
	skin=mi[0];skeleton=sk[0];meshes=[skin]
	if skin.mesh==null or skin.mesh.get_surface_count()!=1 or skeleton.get_bone_count()!=21:return false
	var arr:=skin.mesh.surface_get_arrays(0)
	verts=arr[Mesh.ARRAY_VERTEX];indices=arr[Mesh.ARRAY_INDEX];joint=arr[Mesh.ARRAY_BONES];weights=arr[Mesh.ARRAY_WEIGHTS]
	var started:=Time.get_ticks_usec()
	var f:=FileAccess.open(D+"pick.bin",FileAccess.READ)
	if f==null or f.get_32()!=0x41314256:return false
	var vc:=f.get_32();var tc:=f.get_32();var nc:=f.get_32();var oc:=f.get_32()
	if vc!=verts.size() or tc*3!=indices.size() or oc!=tc:return false
	var xyz:=f.get_buffer(vc*12).to_float32_array();var src:=f.get_buffer(tc*12).to_int32_array()
	order=f.get_buffer(tc*4).to_int32_array();var buf:=f.get_buffer(nc*40);f.close()
	var vert_delta:=0.;var eq:=0
	for i in vc:vert_delta=maxf(vert_delta,verts[i].distance_to(Vector3(xyz[i*3],xyz[i*3+1],xyz[i*3+2])))
	for i in tc:
		var a:=[indices[i*3],indices[i*3+1],indices[i*3+2]];a.sort()
		var b:=[src[i*3],src[i*3+1],src[i*3+2]];b.sort()
		if a==b:eq+=1
	if vert_delta>.00001 or eq!=tc:return false
	# Use actual source face order for the accelerator. Render triangles
	# checked identical even if engine changes winding on import.
	indices=src;tree.resize(nc*4);posed_boxes.resize(nc);box_stamp.resize(nc);posed_verts.resize(vc);vert_stamp.resize(vc)
	for i in nc:
		var at:=i*40
		var lo:=Vector3(buf.decode_float(at),buf.decode_float(at+4),buf.decode_float(at+8))
		var hi:=Vector3(buf.decode_float(at+12),buf.decode_float(at+16),buf.decode_float(at+20))
		boxes.append(AABB(lo,hi-lo))
		for k in 4:tree[i*4+k]=buf.decode_s32(at+24+k*4)
	var note:Dictionary=JSON.parse_string(FileAccess.get_file_as_string(D+"skin-proof.json"))
	if note.skin_sha!=SHA or FileAccess.get_sha256(D+"skin-proof.bin")!=note.proof_sha:return false
	names=note.bone_names;groups=note.regions
	f=FileAccess.open(D+"skin-proof.bin",FileAccess.READ)
	if f==null or f.get_32()!=0x4232534b or f.get_32()!=vc or f.get_32()!=nc:return false
	var j:=f.get_buffer(vc*4);var w:=f.get_buffer(vc*16).to_float32_array();masks=f.get_buffer(nc*4).to_int32_array();region=f.get_buffer(vc);f.close()
	var weight_delta:=0.
	for i in joint.size():
		if joint[i]!=j[i]:return false
		weight_delta=maxf(weight_delta,absf(weights[i]-w[i]))
	if weight_delta>.00003:return false
	var native_skin:=skin.skin
	if native_skin==null or native_skin.get_bind_count()!=21:return false
	for k in 21:
		var id:=native_skin.get_bind_bone(k)
		if id<0:id=skeleton.find_bone(native_skin.get_bind_name(k))
		if id<0 or skeleton.get_bone_name(id)!=names[k]:return false
		bone_ids.append(id);rest_q.append(skeleton.get_bone_pose_rotation(id));rest_p.append(skeleton.get_bone_pose_position(id));rest_scale.append(skeleton.get_bone_pose_scale(id))
		rest_basis.append(skeleton.get_bone_global_pose(id).basis.orthonormalized())
		rest_global.append(skeleton.get_bone_global_pose(id))
		angles.append(Vector3.ZERO);hold_angles.append(Vector3.ZERO);skin_mats.append(Transform3D.IDENTITY)
	# A true upper cheek vertex, not a painted or invisible old head proxy.
	var best:=INF
	for i in vc:
		if int(region[i]) not in [13,15,17]:continue
		var score:=verts[i].distance_squared_to(Vector3(-.30,.26,.07))
		if score<best:best=score;best_face_vertex=i
	if best_face_vertex<0:return false
	binding={"source_parts":[{"name":"Mikan continuous skin","group":"body","path_id":0,"aabb":boxes[0],"verts":verts,"indices":indices}],"paths":[]}
	ready=true
	refresh_skin()
	var rest_error:=0.
	rest_vertices.resize(vc)
	if r52_enabled:
		r52_low.resize(36);r52_low.fill(-1)
	for i in vc:
		rest_vertices[i]=vertex_at(i)
		rest_error=maxf(rest_error,rest_vertices[i].distance_to(verts[i]))
		if r52_enabled:
			var zone:=int(region[i])
			# Only broad bearing material: ribs, scapula, haunch, belly and either front sole.
			# A tail tip/hock brushing first never counts as the opposite body touching.
			if zone==9 and (r52_far_low<0 or verts[i].y<verts[r52_far_low].y):r52_far_low=i
			if zone in R52_BEARING_SKIN:
				var slot:=zone*4+int(verts[i].x>=rest_global[6].origin.x)+2*int(verts[i].z>=rest_global[6].origin.z)
				var prev:=r52_low[slot]
				if prev<0 or verts[i].y<verts[prev].y:r52_low[slot]=i
	if rest_error>.00006:ready=false;return false
	rest_mats=skin_mats.duplicate()
	# Exact undeformed minimizer of every source BVH node. When none
	# of its actual influencing bones changed, that entire branch can
	# be resolved in O(1), rather than re-scanning a broad flat underside.
	rest_node_min.resize(nc)
	for k in range(nc-1,-1,-1):
		var at:=k*4;var node_best:=-1
		if tree[at+3]>0:
			for a0 in range(tree[at+2],tree[at+2]+tree[at+3]):
				var j0:=order[a0]*3
				for z0 in 3:
					var i0:=indices[j0+z0]
					if node_best<0 or rest_vertices[i0].y<rest_vertices[node_best].y:node_best=i0
		else:
			var l:=rest_node_min[tree[at]];var r:=rest_node_min[tree[at+1]]
			node_best=l if rest_vertices[l].y<rest_vertices[r].y else r
		rest_node_min[k]=node_best
	rest_min_id=rest_node_min[0];changed_mask=0
	import_receipt={"skin_sha":SHA,"same_mesh_id":skin.get_instance_id(),"bones":21,"vertices":vc,"triangles":tc,"import_vertex_delta":vert_delta,"weight_quantization_delta":weight_delta,"rest_skin_sample_delta":rest_error,"source_triangle_sets":eq,"setup_ms":(Time.get_ticks_usec()-started)/1000.}
	print("R42_SHARED_REAL_SKIN ",JSON.stringify(import_receipt))
	eye_detail=preload("res://assets/mikan-eyes/mikan_eyes.gd").new()
	if not eye_detail.setup(self):push_error("R46 exact actual eye skin binding failed");return false
	return true

func refresh_skin()->void:
	if not ready:return
	skeleton.force_update_all_bone_transforms()
	var conversion:=skin.global_transform.affine_inverse()*skeleton.global_transform
	changed_mask=0
	for k in 21:
		skin_mats[k]=conversion*skeleton.get_bone_global_pose(bone_ids[k])*skin.skin.get_bind_pose(k)
		if rest_mats.size()!=21 or skin_mats[k]!=rest_mats[k]:changed_mask|=1<<k
	if eye_detail!=null and eye_detail.is_active():changed_mask|=int(eye_detail.affected_bones)
	serial+=1

func _eye_read_active()->bool:
	return eye_snapshot_override.x+eye_snapshot_override.y>.0001 if eye_snapshot_override.x>=0. else eye_detail!=null and eye_detail.is_active()

func vertex_at(v:int)->Vector3:
	if changed_mask==0 and rest_vertices.size()==verts.size():return rest_vertices[v]
	if vert_stamp[v]==serial:return posed_verts[v]
	var at:=v*4;var out:=Vector3.ZERO
	var source:=verts[v]
	if _eye_read_active():
		if eye_snapshot_override.x>=0.:source+=eye_detail.left[v]*eye_snapshot_override.x+eye_detail.right[v]*eye_snapshot_override.y
		else:source+=eye_detail.delta_for(v)
	for k in 4:
		var q:float=weights[at+k]
		if q>0.:out+=(skin_mats[joint[at+k]]*source)*q
	posed_verts[v]=out;vert_stamp[v]=serial;return out

func bounds_at(n:int)->AABB:
	if box_stamp[n]==serial:return posed_boxes[n]
	var b:=boxes[n];var m:int=masks[n];var combined:=AABB();var found:=false
	if _eye_read_active() and (m&int(eye_detail.affected_bones))!=0:b=b.grow(float(eye_detail.max_offset))
	for k in 21:
		if (m&(1<<k))==0:continue
		var q:AABB=skin_mats[k]*b
		if not found:combined=q;found=true
		else:combined=combined.merge(q)
	# Nonnegative source influence union is a conservative exact posed
	# bound; expansion covers engine's normalized-weight quantization.
	combined=combined.grow(.00012);posed_boxes[n]=combined;box_stamp[n]=serial
	return combined

func ray_pick(world_origin:Vector3,world_direction:Vector3)->Dictionary:
	return _ray_at(world_origin,world_direction,skin.global_transform)

func snapshot_skin()->Dictionary:
	return {"transform":skin.global_transform,"matrices":skin_mats.duplicate(),"changed":changed_mask,"skin":skin.get_instance_id(),"eyes":Vector2(eye_detail.open_l,eye_detail.open_r) if eye_detail!=null else Vector2.ZERO}

func ray_pick_snapshot(o:Vector3,d:Vector3,snapshot:Dictionary)->Dictionary:
	if snapshot.get("skin",-1)!=skin.get_instance_id():return {}
	var previous:=skin_mats.duplicate();var change:=changed_mask
	skin_mats=snapshot.matrices.duplicate();changed_mask=int(snapshot.changed);eye_snapshot_override=snapshot.get("eyes",Vector2.ZERO);serial+=1
	var result:=_ray_at(o,d,snapshot.transform)
	skin_mats=previous;changed_mask=change;eye_snapshot_override=Vector2(-1.,-1.);serial+=1
	return result

func _ray_at(world_origin:Vector3,world_direction:Vector3,tf:Transform3D)->Dictionary:
	if not ready:return {}
	var start:=Time.get_ticks_usec();var inv:=tf.affine_inverse()
	var ro:=inv*world_origin;var rd:Vector3=(inv.basis*world_direction).normalized()
	var todo:Array[int]=[0];var best:=INF;var actual:=-1;var hit:=Vector3.ZERO;var tested:=0
	while not todo.is_empty():
		var n:int=todo.pop_back()
		var q:Variant=bounds_at(n).intersects_ray(ro,rd)
		if not q is Vector3 or ro.distance_to(q)>best+.00001:continue
		var at:=n*4
		if tree[at+3]>0:
			for j in range(tree[at+2],tree[at+2]+tree[at+3]):
				var tr:=order[j];var k:=tr*3
				var p:Variant=Geometry3D.ray_intersects_triangle(ro,rd,vertex_at(indices[k]),vertex_at(indices[k+1]),vertex_at(indices[k+2]));tested+=1
				if p is Vector3:
					var dist:=ro.distance_to(p)
					if dist<best:best=dist;actual=tr;hit=p
		else:
			todo.append(tree[at]);todo.append(tree[at+1])
	max_pick_ms=maxf(max_pick_ms,(Time.get_ticks_usec()-start)/1000.);last_pick_eval=tested;max_pick_eval=maxi(max_pick_eval,tested)
	if actual<0:return {}
	var ix:=actual*3;var a:=vertex_at(indices[ix]);var b:=vertex_at(indices[ix+1]);var c:=vertex_at(indices[ix+2])
	var e0:=b-a;var e1:=c-a;var v:=hit-a;var d00:=e0.dot(e0);var d01:=e0.dot(e1);var d11:=e1.dot(e1);var denom:=d00*d11-d01*d01
	if absf(denom)<1.e-15:return {}
	var y:=(d11*v.dot(e0)-d01*v.dot(e1))/denom;var z:=(d00*v.dot(e1)-d01*v.dot(e0))/denom
	var ws:=Vector3(1.-y-z,y,z)
	var local_rest:=verts[indices[ix]]*ws.x+verts[indices[ix+1]]*ws.y+verts[indices[ix+2]]*ws.z
	var world:=tf*hit;var semantic:String=groups[region[indices[ix]]]
	return {"kind":0,"group":semantic,"part":"Mikan continuous skin","part_index":0,"triangle_id":actual,"triangle":actual,"skin":skin.get_instance_id(),"path_id":0,"local":registered_root.to_local(world),"source_local":local_rest,"world":world,"verts":PackedVector3Array([verts[indices[ix]],verts[indices[ix+1]],verts[indices[ix+2]]]),"weights":ws,"main_t":clampf((local_rest.x+.46056)/.95141,0.,1.),"t":clampf((local_rest.x+.46056)/.95141,0.,1.)}

func point_of(hit:Dictionary)->Vector3:
	if hit.is_empty():return Vector3.INF
	var i:=int(hit.triangle_id)*3;var w:Vector3=hit.weights
	return vertex_at(indices[i])*w.x+vertex_at(indices[i+1])*w.y+vertex_at(indices[i+2])*w.z

func held_world()->Vector3:
	if held_hit.is_empty():return Vector3.INF
	return skin.to_global(point_of(held_hit))

func surface_bottom(plane_y:float)->Dictionary:
	if not ready:return {"gap":INF}
	var start:=Time.get_ticks_usec();var tf:=skin.global_transform
	var best_id:=last_floor_index;var best:=tf*vertex_at(best_id)
	var todo:Array[int]=[0];var tested:=0
	var horizontal:=absf(tf.basis.x.y)<.0000001 and absf(tf.basis.z.y)<.0000001 and tf.basis.y.y>0.
	if horizontal and rest_node_min.size()==boxes.size() and changed_mask==0:
		best_id=rest_min_id;best=tf*rest_vertices[best_id];todo.clear()
	while not todo.is_empty():
		var n:int=todo.pop_back()
		var b:AABB=tf*bounds_at(n)
		if b.position.y>best.y+.000002:continue
		if horizontal and rest_node_min.size()==boxes.size() and (masks[n]&changed_mask)==0:
			var rid:=rest_node_min[n];var rp:=tf*rest_vertices[rid]
			if rp.y<best.y:best=rp;best_id=rid
			continue
		var at:=n*4
		if tree[at+3]>0:
			for j in range(tree[at+2],tree[at+2]+tree[at+3]):
				var ix:=order[j]*3
				for k in 3:
					var id:=indices[ix+k];var p:=tf*vertex_at(id);tested+=1
					if p.y<best.y:best=p;best_id=id
		else:
			var l:=tree[at];var r:=tree[at+1]
			var lb:AABB=tf*bounds_at(l);var rb:AABB=tf*bounds_at(r)
			if lb.position.y<rb.position.y:todo.append(r);todo.append(l)
			else:todo.append(l);todo.append(r)
	last_floor_index=best_id;last_support_eval=tested;max_support_eval=maxi(max_support_eval,tested)
	support_ms=(Time.get_ticks_usec()-start)/1000.;max_support_ms=maxf(max_support_ms,support_ms)
	last_support={"gap":best.y-plane_y,"point":best,"mesh":"Mikan continuous skin","group":str(groups[region[best_id]]),"source_vertex":best_id,"tested":tested,"ms":support_ms,"method":"actual imported LBS source vertex; all noncandidate leaves proven above minimizer by skin-weight convex bound"}
	return last_support.duplicate(true)

func _apply_angles(q:Array[Vector3],refresh:bool=true)->void:
	if far_palm_pinned:
		skeleton.set_bone_pose_position(bone_ids[10],rest_p[10]);far_palm_pinned=false
	if rib_floor_adjusted:
		skeleton.set_bone_pose_position(bone_ids[7],rest_p[7]);rib_floor_adjusted=false;stroke_rib_y=0.
	for k in 21:
		var v:Vector3=q[k]*PI/180.
		var rot:=Quaternion.IDENTITY
		if v.length_squared()>.00000000001:rot=Quaternion((rest_basis[k].inverse()*v.normalized()).normalized(),v.length())
		skeleton.set_bone_pose_rotation(bone_ids[k],rest_q[k]*rot)
	if refresh:refresh_skin()

func angle_set()->Array[Vector3]:
	var out:Array[Vector3]=[];out.resize(21);out.fill(Vector3.ZERO);return out

func _lerp_pose(goal:Array[Vector3],alpha:float,refresh:bool=true)->void:
	for k in 21:
		angles[k]=angles[k].lerp(goal[k],alpha)
		if angles[k].distance_squared_to(goal[k])<.0001:angles[k]=goal[k]
	_apply_angles(angles,refresh)

func _anchor_grip()->void:
	if held_hit.is_empty():return
	var local:Vector3=model.to_local(skin.to_global(point_of(held_hit)))
	pin_shift=pin_target-local
	model.position=pin_shift
	input_grip_error=registered_root.to_local(skin.to_global(point_of(held_hit))).distance_to(pin_target)

# Only add transfer for a material point actually borne by the torso.
# At a rear grip the rear lever tends to zero; a distal paw/face is not a fake rib grip.
func _r52_clear()->void:
	r52_gain=0.;r52_legs=0.;r52_air_mix=0.;r52_loaded=false;r52_air.clear()
	r52_side=-1

func _r52_down_axis(d:Vector3)->Vector3:
	var h:=Vector3(d.x,0.,d.z)
	return h.normalized().cross(Vector3.DOWN) if h.length_squared()>.000001 else Vector3.ZERO

func _r52_grip(hit:Dictionary)->void:
	_r52_clear()
	if not r52_enabled:return
	var at:=int(hit.triangle_id)*3
	var bc:Vector3=hit.weights
	var material:=Vector3.ZERO
	var torso:=0.
	for k in 3:
		var v:=indices[at+k];var w:float=bc[k]
		material+=rest_vertices[v]*w
		for j in 4:
			var slot:=v*4+j
			if joint[slot] in R52_TORSO_JOINTS:torso+=w*weights[slot]
	var hips:=rest_global[1].origin
	var spine:=hips-rest_global[8].origin
	spine.y=0.
	var span:=spine.length()
	if span<.001:return
	var axis:=spine/span
	var lever:=hips-material
	lever.y=0.
	var along:=lever.dot(axis)
	r52_gain=smoothstep(.08,.82,along/span)*smoothstep(.12,.84,torso)
	# Limit the out-of-plane roll: a lateral grasp must not turn this sleeping face away.
	var side:=(lever-axis*along).limit_length(span*.22)
	r52_bend=_r52_down_axis(axis*maxf(span*.36,along)+side)
	r52_leg_axis=_r52_down_axis(rest_global[5].origin-rest_global[3].origin)
	r52_hock_axis=_r52_down_axis(rest_global[5].origin-rest_global[4].origin)
	r52_far_axis=_r52_down_axis(rest_vertices[r52_far_low]-rest_global[2].origin) if r52_far_low>=0 else Vector3.ZERO

func _r52_load(q:Array[Vector3],lift:float,dt:float)->void:
	var u:=r52_gain*smoothstep(.012,.36,lift)
	r52_legs=lerpf(r52_legs,u,1.-exp(-8.*dt)) # the real tucked hock follows the load, not a keyed delay
	if u<=.00001 and r52_legs<=.00001:return
	r52_loaded=true
	# Pelvis is the parent of the front chain in this actual skin. Counterturn along
	# the continuous short spine so the held rib and face do not rotate with the rump.
	# Only rotations, never scaled bone lengths, displaced skin vertices, or a second mesh.
	var belly_turn:=r52_bend*(28.*u)
	q[1]+=belly_turn
	q[6]-=belly_turn*.33;q[7]-=belly_turn*.48;q[8]-=belly_turn*.19
	q[18]-=belly_turn*.74 # carried tail base, not a heavier substitute for the body
	q[3]+=r52_leg_axis*(12.*r52_legs);q[4]+=r52_hock_axis*(6.*r52_legs)
	q[2]+=r52_far_axis*(5.*r52_legs)

func _r52_bank(i:int)->int:
	var r:=int(region[i])
	if r==2 or (r>=9 and r<=11):return 1 # posterior: haunch or hind limb
	if r==3:return 1 if rest_vertices[i].x>=rest_global[6].origin.x else 0
	if r==0 or r==1 or (r>=5 and r<=8):return 0 # anterior: ribs/shoulder or forelimb
	return -1 # head/tail is not declared a planted load-bearing limb

func _r52_contact_begin(frame:Dictionary,floor:float)->void:
	# Native flight rolls back its root translation, and the room can separately
	# interpolate yaw. A reported hit group alone cannot identify a current anchor.
	# R52b never fixes X/Z. Only a tightly consistent current witness may choose a cosmetic rate bank.
	r52_side=-1
	var before:=last_floor_index
	var support:=surface_bottom(floor)
	var v:=int(support.get("source_vertex",-1))
	var reported:=Vector3(frame.get("support_point_world",Vector3.INF))
	var current:=Vector3(support.get("point",Vector3.INF))
	var gap:=float(support.get("gap",INF))
	var witness_error:=reported.distance_to(current) if reported.is_finite() and current.is_finite() else INF
	var reason:=""
	if v<0 or v>=verts.size() or before!=v:
		reason="native_minimizer_changed"
	elif str(support.get("group",""))!=str(frame.get("support_group","")) or str(support.get("mesh",""))!=str(frame.get("support_mesh","")):
		reason="native_group_or_mesh_changed"
	elif not is_finite(witness_error) or witness_error>.0005 or not is_finite(gap) or absf(gap)>.00075:
		reason="native_world_witness_not_reconciled"
	elif _r52_bank(v)<0:
		reason="contact_not_in_a_load_bank"
	if reason!="":
		pose_log.append({"event":"r52b_rate_bank_rejected","reason":reason,"prior_vertex":before,"current_vertex":v,"witness_error_m":witness_error if is_finite(witness_error) else -1.,"current_gap_m":gap if is_finite(gap) else -1.,"native_group":frame.get("support_group",""),"current_group":support.get("group","")})
		return
	r52_side=_r52_bank(v)
	pose_log.append({"event":"r52b_rate_bank_witness","vertex":v,"group":support.group,"world_error_m":witness_error,"current_gap_m":gap,"bank":r52_side})

func _r52_other_gap()->float:
	if r52_side<0:return INF
	# A small set of rest-region/quadrant representatives gives only a sampled
	# relative-distance upper estimate against the preceding measured minimizer.
	# It is NOT an exact new minimum, a second contact time, or proof of load.
	# Subtraction cancels common root vertical travel before this new pose solve.
	var ymin:=skin.to_global(vertex_at(last_floor_index)).y
	var best:=INF
	for v in r52_low:
		if v>=0 and _r52_bank(v)==1-r52_side:
			best=minf(best,skin.to_global(vertex_at(v)).y-ymin)
	return maxf(0.,best)

func _r52_settle(dt:float)->void:
	# On an ambiguous or non-bearing native contact retain the old return rates.
	if r52_side<0:
		_lerp_pose(angle_set(),1.-exp(-dt*16.))
		return
	# The chosen bank yields; the soft sample estimate modulates the other bank.
	# No second touchdown is inferred or emitted.
	var distance:=_r52_other_gap()
	var close:=1.-smoothstep(.003,.048,distance) if is_finite(distance) else 0.
	for k in 21:
		var rate:=13.
		if k in [1,6,7,8,18]:rate=6.2+9.*close
		elif k in [2,3,4,5]:rate=21. if r52_side==1 else 4.5+14.*close
		elif k in [9,10,11,12,13]:rate=21. if r52_side==0 else 4.5+14.*close
		rate=lerpf(16.,rate,r52_air_mix)
		angles[k]=angles[k].lerp(Vector3.ZERO,1.-exp(-dt*rate))
		if angles[k].length_squared()<.0001:angles[k]=Vector3.ZERO
	_apply_angles(angles)

func begin_grip(hit:Dictionary)->bool:
	if not ready or hit.get("skin",-1)!=skin.get_instance_id() or not hit.has("triangle_id"):return false
	held_hit=hit.duplicate(true);hold_angles=angles.duplicate();pin_target=registered_root.to_local(hit.world)
	_r52_grip(hit)
	phase="armed";input_grip_error=0.;last_velocity=Vector3.ZERO
	pose_log.append({"event":"grip","triangle":hit.triangle_id,"region":hit.group,"world":hit.world,"instance":skin.get_instance_id()})
	return true

func phase_end()->void:
	_r52_clear()
	if not held_hit.is_empty():pose_log.append({"event":"pose-owner-rest","instance":skin.get_instance_id(),"pin_shift":pin_shift})
	held_hit={};phase="idle";input_grip_error=0.;last_velocity=Vector3.ZERO

func reset()->void:
	_r52_clear()
	if eye_detail!=null:eye_detail.reset()
	held_hit={};phase="idle";quiet_mode=false;quiet_cancel_epoch=-INF;quiet_response_amount=0.;quiet_response_peak=0.;idle_active=false;idle_started=-100.;angles=angle_set();hold_angles=angle_set();pin_shift=Vector3.ZERO;input_grip_error=0.;last_velocity=Vector3.ZERO
	model.transform=Transform3D.IDENTITY
	for k in 21:
		skeleton.set_bone_pose_position(bone_ids[k],rest_p[k]);skeleton.set_bone_pose_scale(bone_ids[k],rest_scale[k])
	_apply_angles(angles);pose_log.clear()

func _floor_correction(plane_y:float,exact_contact:bool=false)->void:
	var probe:=surface_bottom(plane_y);var gap:float=probe.gap
	if gap<.00015 or exact_contact:
		var delta:=.00035-gap
		# Registration root remains logical. The actual skin's surface
		# normal correction keeps support continuous while the root seats.
		model.global_position.y+=delta;pin_shift=model.position

func idle_frame(t:float,dt:float,focus:bool,placed:bool,stage:int,greet:float,pet:float,reduced:bool)->void:
	if not ready or not held_hit.is_empty() or phase!="idle":return
	if focus and not idle_active:idle_started=t
	idle_active=focus
	if quiet_mode:return # R41 rigid collision field needs exact resting skin.
	var q:=angle_set()
	if focus and not placed and stage<5:
		# A clearly readable, actual head/ear and tucked-palm response to
		# being chosen. The painted sleepy lids do not pretend to open.
		var age:=maxf(0.,t-idle_started)
		var alert:=maxf(.36,smoothstep(0.,.24,age)*(1.-.64*smoothstep(.65,1.38,age)))
		alert=maxf(alert,greet)
		var u:=alert*(.40 if reduced else 1.)
		q[14]=Vector3(0.,0.,-4.3)*u
		q[15]=Vector3(0.,1.3,-8.6)*u
		q[17]=Vector3(3.2,1.5,-.7)*u
		q[12]=Vector3(-6.2,0.,0.)*u
		q[13]=Vector3(-2.4,.8,0.)*u
		q[20]=Vector3(0.,2.,-1.2)*u
	var desired_speed:=18. if stage>=6 else 8.0
	var amount:=1.-exp(-maxf(dt,.001)*desired_speed)
	var changed:=false
	for k in 21:
		if angles[k].distance_squared_to(q[k])>.00000001:changed=true;break
	if not changed and model.position.length_squared()<.00000001:return
	_lerp_pose(q,amount)
	model.position=model.position.lerp(Vector3.ZERO,amount)
	_floor_correction(physical_floor,false)

func quiet_cancel(epoch:float)->void:
	quiet_cancel_epoch=epoch

func has_quiet_pose()->bool:
	if eye_detail!=null and eye_detail.is_active():return true
	for q in angles:
		if q.length_squared()>.0001:return true
	return false

func quiet_unwind(dt:float)->void:
	if not quiet_mode or not has_quiet_pose():return
	_lerp_pose(angle_set(),1.-exp(-maxf(.0001,dt)*26.))
	quiet_response_amount=move_toward(quiet_response_amount,0.,dt*9.)

func quiet_response(dt:float,epoch:float,pet:float,clear:bool,armed:bool,reduced:bool)->void:
	if not quiet_mode or armed:return
	var strength:=0. if epoch==quiet_cancel_epoch else pet
	var strength_scale:=1. if clear else .38
	var u:=strength*strength_scale*(.42 if reduced else 1.)
	var goal:=angle_set()
	# Actual cheek rises and the coarse sleeping face turns toward an
	# attentive state; top ear and small paw answer once, then settle.
	# The painted closed lids are unchanged, not falsely described as open.
	goal[14]=Vector3(0.,0.,-4.3)*u
	goal[15]=Vector3(0.,1.3,-8.6)*u
	goal[17]=Vector3(3.2,1.5,-.7)*u
	if clear:
		goal[12]=Vector3(-6.2,0.,0.)*u
		goal[13]=Vector3(-2.4,.8,0.)*u
		goal[20]=Vector3(0.,2.,-1.2)*u
	quiet_response_amount=lerpf(quiet_response_amount,u,1.-exp(-maxf(.001,dt)*11.))
	quiet_response_peak=maxf(quiet_response_peak,quiet_response_amount)
	var changed:=false
	for k in 21:
		if angles[k].distance_squared_to(goal[k])>.000001:changed=true;break
	if changed:_lerp_pose(goal,1.-exp(-maxf(.001,dt)*11.))

func _plant_far_forepaw(extra_y:float=0.)->void:
	# Actual distal palm global rest anchor. The surrounding skin is the
	# original LBS, not a second paw or an invisible support proxy.
	# Rotate the real shoulder-attached foreleg toward its unchanged sole,
	# then remove only the small residual at the distal joint.
	var leg:=bone_ids[9];var palm:=bone_ids[10]
	var parent:=skeleton.get_bone_parent(leg)
	var shoulder:=skeleton.get_bone_global_pose(parent)
	var active_leg:=skeleton.get_bone_global_pose(leg)
	var desired:=rest_global[10]
	desired.origin.y+=extra_y
	var from:Vector3=active_leg.basis*rest_p[10]
	var to:Vector3=desired.origin-active_leg.origin
	if from.length_squared()>.000001 and to.length_squared()>.000001:
		var turn:=Quaternion(from.normalized(),to.normalized())
		var basis:=shoulder.basis.inverse()*Basis(turn)*active_leg.basis
		skeleton.set_bone_pose_rotation(leg,basis.orthonormalized().get_rotation_quaternion())
	var now_leg:=skeleton.get_bone_global_pose(leg)
	var local:=now_leg.affine_inverse()*desired
	skeleton.set_bone_pose_position(palm,local.origin)
	skeleton.set_bone_pose_rotation(palm,local.basis.orthonormalized().get_rotation_quaternion())
	far_palm_pinned=true

func _restore_rib_floor(support:Dictionary)->bool:
	# The actual lower rib was already a support surface. Resolve its
	# measured minimum along the upper-rib attachment, not the cat root.
	# LBS descendant weights tell how much of this actual vertex follows.
	var v:=int(support.get("source_vertex",-1))
	if v<0:return false
	var share:=0.
	for k in 4:
		var j:=int(joint[v*4+k])
		if j>=7 and j<=17:share+=weights[v*4+k]
	if share<.08:return false
	var needed:=(-float(support.gap)+.00035)/share
	if needed<0. or stroke_rib_y+needed>.034:return false
	var parent:=skeleton.get_bone_global_pose(skeleton.get_bone_parent(bone_ids[7]))
	stroke_rib_y+=needed
	skeleton.set_bone_pose_position(bone_ids[7],rest_p[7]+parent.basis.inverse()*Vector3.UP*stroke_rib_y)
	rib_floor_adjusted=true
	_plant_far_forepaw()
	return true

func stroke_response(dt:float,s:Dictionary,u:float,clear:bool)->void:
	if not quiet_mode:return
	var goal:=angle_set()
	var face:=float(s.face)
	var station:=float(s.station)
	var turn:=clampf(Vector3(s.dir).z+float(s.side)*.4,-1.,1.)
	var x:=clampf(Vector3(s.dir).x,-1.,1.)
	# Coordinated same-skin neck/head, the two ears and a previously
	# validated short palm envelope. Direction changes the actual joints.
	# Keep lower supports unchanged and avoid pushing head into a neighbour.
	var safe:=1. if clear else .72
	goal[14]=Vector3(0.,0.,-4.3)*u*(.90+.10*face)*(1. if clear else .88)
	goal[15]=Vector3(0.,1.3*(.65+.35*turn),-8.6)*u*(.92+.08*face)*(1. if clear else .88)
	goal[17]=Vector3(3.2,1.5,-.7)*u*(.78+.22*turn)
	# Shoulder/rib are the actual pressed body for the guest's first
	# right-arrangement point. Fold the upper skin locally, not its root.
	var body:=u*(1.-face)*safe
	goal[7]=Vector3(0.,2.3*turn,2.8)*body*(1.-smoothstep(.48,.85,station))
	goal[8]=Vector3(0.,1.8*turn,2.6)*body*(1.-smoothstep(.48,.85,station))
	goal[16]=Vector3(1.2,0.,-.6)*u*(.50-.45*turn)
	if clear:
		var paw:=maxf(.25,1.-absf(station-.35)*1.6)*(1.-.45*face)
		goal[12]=Vector3(-6.2,0.,0.)*u*paw*(.72+.28*x)
		goal[13]=Vector3(-2.4,.8,0.)*u*paw
	goal[20]=Vector3(0.,2.,-1.2)*u*(1.-face)*station
	quiet_response_amount=u;quiet_response_peak=maxf(quiet_response_peak,u)
	_lerp_pose(goal,1.-exp(-maxf(.001,dt)*15.),false)
	var needs_plant:=angles[7].length_squared()+angles[8].length_squared()>.0001
	if needs_plant:_plant_far_forepaw()
	refresh_skin()
	if needs_plant:
		var ground:=surface_bottom(.05)
		for pass_id in 3:
			if float(ground.gap)>=-.00015:break
			stroke_support_guard_count+=1
			var group:String=ground.group
			if group in ["Far forepaw","Far foreleg"]:
				_plant_far_forepaw(-float(ground.gap)+.00035)
			elif not _restore_rib_floor(ground):break
			refresh_skin();ground=surface_bottom(.05)
		if float(ground.gap)<-.0005:
			# Do not permit a failed correction to push material below wool.
			# Retain the independently safe facial response.
			angles[7]=Vector3.ZERO;angles[8]=Vector3.ZERO
			_apply_angles(angles);ground=surface_bottom(.05)
		stroke_support_min=minf(stroke_support_min,float(ground.gap))

func portrait_rest()->void:
	# Visible continuous skin, no switching model or controller. Quiet
	# interaction collision field is for this proven neutral bone pose.
	if quiet_mode:return
	quiet_mode=true;angles=angle_set();pin_shift=Vector3.ZERO
	model.transform=Transform3D.IDENTITY
	_apply_angles(angles)

func apply_frame(frame:Dictionary,dt:float)->Dictionary:
	if not ready:return {"valid":false}
	var next:String=frame.get("phase","idle");var reduced:bool=frame.get("reduced",false)
	var floor:float=frame.get("floor_world_y",.05);physical_floor=floor
	var lift:=maxf(0.,logical_root.global_position.y-floor)
	var target:=angle_set()
	var h:=smoothstep(.02,.65,lift)
	var v:Vector3=registered_root.global_transform.basis.inverse()*Vector3(frame.get("root_velocity_world",Vector3.ZERO))
	last_velocity=last_velocity.lerp(v,1.-exp(-dt*22.))
	var t:float=held_hit.get("main_t",.5)
	var fore:=1.-smoothstep(.24,.72,t)
	var orient:=2.*fore-1.
	var scale:=.36 if reduced else 1.
	if reduced and r52_loaded:_r52_clear() # no new movement in Reduce Motion, even if toggled while held
	if next=="held":
		# Actual weighted short spine/neck/forepaw respond to a grip and real
		# travel. Grip pin is solved after all bones, not by rigid root.
		var side:=clampf(last_velocity.z/5.,-1.,1.)
		var stretch:=clampf(last_velocity.x/6.,-1.,1.)
		target[6]=Vector3(0.,-4.*side,-4.*orient+1.2*stretch)*h*scale
		target[7]=Vector3(0.,-3.*side,-3.*orient+.8*stretch)*h*scale
		target[8]=Vector3(0.,-2.*side,-1.5*orient)*h*scale
		target[14]=Vector3(0.,1.2*side,-2.2-1.3*fore)*scale
		target[15]=Vector3(0.,.8*side,-4.8-.7*fore)*scale
		target[12]=Vector3(-8.,0.,.8*side)*h*scale
		target[13]=Vector3(-3.8,0.,.7)*h*scale
		target[9]=Vector3(-2.3,0.,0.)*h*scale
		target[20]=Vector3(0.,-3.*side,-1.5)*h*scale
		if r52_enabled and not reduced and r52_gain>.00001:_r52_load(target,lift,dt)
		var old:=angles.duplicate()
		_lerp_pose(target,1.-exp(-dt*11.))
		_anchor_grip()
		var lower:AABB=skin.global_transform*bounds_at(0)
		# Its whole real skinned source is provably in the air; no need
		# to force an exact floor query on every high held frame.
		var floor_gap:float=lower.position.y-floor
		if floor_gap<.001:floor_gap=float(surface_bottom(floor).gap)
		if floor_gap<-.0004:
			# A true pin never loses material merely to satisfy ground.
			# At low takeoff use the previously available pose rather than
			# forcing the authored feet through wool.
			for pass_i in 3:
				for k in 21:angles[k]=angles[k].lerp(hold_angles[k],.62)
				_apply_angles(angles);_anchor_grip()
				if surface_bottom(floor).gap>=-.0004:break
		phase=next
	elif next=="gravity-approach":
		# Real driver samples the uncorrected current mesh to measure the
		# first surface crossing, including actual shifted skin and sag.
		if r52_loaded and not reduced:
			# Release removes the hand, not the body's pose or its displacement in mid-air.
			# The unmodified gravity driver still samples this exact skin every substep.
			if phase!="gravity-approach":
				r52_air=angles.duplicate()
				# After the real floor/pin guard, not merely the requested angle.
				r52_air_mix=smoothstep(.6,9.,angles[1].length())
				if r52_air_mix<=.00001:r52_loaded=false
			if r52_air.size()==21:
				for k in R52_CARRY_JOINTS:target[k]=r52_air[k]*r52_air_mix
		_lerp_pose(target,1.-exp(-dt*9.))
		model.position=model.position.lerp(Vector3.ZERO,(1.-exp(-dt*10.))*(1.-r52_air_mix))
		pin_shift=model.position
		phase=next
	elif next=="contact":
		if r52_loaded and not reduced:
			if phase!="contact":_r52_contact_begin(frame,floor)
			_r52_settle(dt)
		else:_lerp_pose(target,1.-exp(-dt*16.))
		model.position.x=lerpf(model.position.x,0.,1.-exp(-dt*17.));model.position.z=lerpf(model.position.z,0.,1.-exp(-dt*17.))
		_floor_correction(floor,true)
		phase=next
	elif next=="returning":
		_lerp_pose(target,1.-exp(-dt*11.))
		model.position=model.position.lerp(Vector3.ZERO,1.-exp(-dt*13.));pin_shift=model.position
		_floor_correction(floor,false);phase=next
	return {"valid":true,"phase":phase,"anchor_error_m":input_grip_error,"visible_skin_instance":skin.get_instance_id(),"source_sha":SHA}

func update_materials()->void:pass
func deform_part_vertex(_part:int,v:int)->Vector3:return vertex_at(v)
func head_world()->Vector3:return skin.to_global(vertex_at(best_face_vertex)) if ready else logical_root.global_position
func read_spine()->Dictionary:
	return {"ready":ready,"kind":"kit","phase":phase,"actual_bone_angles":angles,"actual_instance":skin.get_instance_id(),"anchor_error_m":input_grip_error,"surface":last_support,"source_sha":SHA}
