extends Node3D
## Actual C/R03 mesh surfaces; rest geometry untouched in source GLBs.
## Flatten into one coordinate system and bind continuous curved material
## sections, preserving a common rigid transform for each facial/paw group.
const DEFORM=preload("res://organic.gdshader")
const N:=9
const SOURCE_PATHS={
	"black":[Vector3(-.015,.40,-1.01),Vector3(-.02,.36,-.84),Vector3(-.015,.335,-.67),
		Vector3(-.033,.335,-.47),Vector3(.018,.325,-.26),Vector3(.10,.30,-.04),
		Vector3(.09,.282,.20),Vector3(.055,.285,.43),Vector3(-.025,.305,.66),
		Vector3(-.08,.31,.86),Vector3(-.10,.29,1.00),Vector3(-.08,.23,1.10)],
	"tabby":[Vector3(-.23,.39,-.62),Vector3(-.23,.37,-.49),Vector3(-.235,.345,-.365),
		Vector3(-.26,.32,-.215),Vector3(-.285,.30,-.025),Vector3(-.28,.29,.16),
		Vector3(-.205,.28,.34),Vector3(-.02,.285,.47),Vector3(.205,.29,.52),
		Vector3(.365,.27,.52),Vector3(.45,.24,.51)]}
var kind:="black"
var visual_root:Node3D
var anatomy:Array[Dictionary]=[]
var materials:Array[ShaderMaterial]=[]
var raw_source:Node3D
var rest:=PackedVector3Array()
var live:=PackedVector3Array()
var masses:=PackedVector3Array()
var velocities:=PackedVector3Array()
var last_targets:=PackedVector3Array()
var curve_table:=PackedVector3Array()
var warp_pin:=Vector3.ZERO
var tail_lag:=Vector3.ZERO
var tail_world:=Vector3.ZERO
var tail_v:=Vector3.ZERO
var tail_target_prev:=Vector3.ZERO
var soft_contact:=0.
var contact_rebound:=0.
var contact_q:=0.
var contact_v:=0.
var contact_age:=1.
var approach_speed:=0.
var support_base_y:=0.
var timing_profile:="flow"
const FLOW_FREQ:=Vector3(12.0,10.6,9.7)
const SNAP_FREQ:=Vector3(14.2,12.5,11.4)
const BASE_CONTACT_FREQ:=Vector3(12.6,11.1,10.1)
var displayed_bend_angles:=PackedFloat32Array()
var tail_guard_points:=PackedVector3Array()
var release_tail_impulse:=Vector3.ZERO
var release_tail_residual:=Vector3.ZERO
var contact_tail_q:=Vector3.ZERO
var contact_tail_v:=Vector3.ZERO
var tail_hip_charge:=0.
var tail_unload_triggered:=false
var tail_unload_trigger_age:=-1.
var tail_transfer_signal:=0.

var cell_centers_local:=PackedVector2Array([Vector2.ZERO,Vector2.ZERO,Vector2.ZERO,Vector2.ZERO])
var cell_count:=0
var attachment_shifts:=PackedVector3Array()
var attachment_guard:Dictionary={}
var tail_shift:=Vector3.ZERO
var tail_min_y:=INF
var head_attachment_id:=0
var bend_angles:=PackedFloat32Array()
var bend_velocities:=PackedFloat32Array()
var local_drag_velocity:=Vector3.ZERO
var local_drag_acceleration:=Vector3.ZERO
var release_region_energy:=Vector3.ZERO
var contact_regions:=Vector3.ZERO
var rebound_regions:=Vector3.ZERO
var regional_contact_q:=Vector3.ZERO
var regional_contact_v:=Vector3.ZERO

var support_floor_local:=0.
var support_stage:="rest"
var first_support_age:=-1.
var support_probes:Dictionary={}
var body_peak_probe:Dictionary={}
var impact_drive:=0.
var last_bend_angles:Array=[]

var prior_root=Vector3.ZERO
var mode:="idle"
var held_hit:Dictionary={}
var held_t:=.5
var held_local:=Vector3.ZERO
var target_pixel:=Vector2.ZERO
var pointer_cam:Camera3D
var use_soft:=true
var reduced:=false
var rest_position:=Vector3.ZERO
var goal_position:=Vector3.ZERO
var release_start:=Vector3.ZERO
var release_end:=Vector3.ZERO
var release_age:=0.
var floor_y:=.05
var occupied:=false
var release_status:="idle"
var last_drop_candidate:Dictionary={}
var anchor_error:=0.
var source_sha:=""
var node_count:=0
var tri_count:=0
var import_error:=""
var groups:Dictionary={}
var contact_frames:Array[Dictionary]=[]
var own_shape:Array[Vector2i]=[]
var shape_offset:=Vector2.ZERO
var registered_offset:=Vector2.ZERO
var home_cell:=Vector2i.ZERO
var occupied_mask:=0
var seeded_mask:=0
var goal_mask:=0
const GRID:=Vector2(-2.,-2.9)
const SNAP_TOL:=.46
const DROP_GRAVITY:=9.81
var support_directional:Array[Dictionary]=[]
var support_low_band:Array[Dictionary]=[]
var support_exact_rest:Dictionary={}
var actual_bottom_gap:=0.
var last_surface_point:=Vector3.ZERO
var last_surface_group:="unknown"
var last_surface_mesh:="unknown"
var first_support_group:="none"
var first_support_mesh:="none"
var first_support_point:=Vector3.ZERO
var impact_normal_speed:=0.
var impact_root_speed:=0.
var release_initial_height:=0.
var release_initial_surface_gap:=0.
var release_vertical_velocity:=0.
var release_measured_vertical_velocity:=0.
var drag_world_velocity:=Vector3.ZERO
var shared_hand_velocity:=Vector3.ZERO
var fall_velocity:=0.
var align_start_velocity:=Vector2.ZERO
var align_duration:=0.
var impact_correction_m:=0.
var contact_pose_live:=PackedVector3Array()
var contact_pose_pin:=Vector3.ZERO
var contact_pose_tail:=Vector3.ZERO
var contact_pose_root_y:=0.
var early_surface_pose:=false
var surface_support_method:="unmeasured"

func set_timing_profile(name:String)->bool:
	if mode!="idle" or name not in ["flow","snap"]:return false
	timing_profile=name
	return true
func timing_freq()->Vector3:return SNAP_FREQ if timing_profile=="snap" else FLOW_FREQ
func timing_duration()->float:return .98 if timing_profile=="snap" else 1.20
func timing_tail_freq()->float:return 11.8 if timing_profile=="snap" else 9.2
func timing_parameters()->Dictionary:
	var f:=timing_freq()
	return {"name":timing_profile,"contact_angular_frequencies_rad_s":[f.x,f.y,f.z],
		"contact_damping_ratio":.31,"maximum_contact_time_s":timing_duration(),
		"tail_angular_frequency_rad_s":timing_tail_freq(),"tail_damping_ratio":.79,"tail_trigger":"actual hip loaded then unloading past neutral","tail_peak_limit_m":.035,
		"same_held_curvature":true,"same_release_approach":true,"same_positive_contact_shape_caps":true}

func support_group_for(part:Dictionary,u:Vector2)->String:
	if part.part_kind==0:
		return "belly_front" if u.x<.34 else "belly_mid" if u.x<.67 else "belly_rear"
	if str(part.group).begins_with("paw:"):
		return "forepaws" if u.x<.5 else "hindpaws"
	return str(part.group)
func build_surface_support()->void:
	# Actual mesh support witnesses, not a proxy root height/sphere. Native
	# lowest original vertex and low surface band are exact; directional
	# witnesses cover a tilted deformed cross-section during suspended fall.
	support_directional.clear();support_low_band.clear();support_exact_rest.clear()
	var min_y:=INF
	var slopes:=[Vector2.ZERO,Vector2(.32,0.),Vector2(-.32,0.),Vector2(0.,.32),Vector2(0.,-.32)]
	for part in anatomy:
		var verts:PackedVector3Array=part.verts;var uv:PackedVector2Array=part.uv
		var bins:=16 if part.part_kind==0 else 1
		var best:Dictionary={}
		for i in range(verts.size()):
			var v:=verts[i];var u:=uv[i]
			var group:=support_group_for(part,u)
			var witness:={"p":v,"uv":u,"kind":part.part_kind,"group":group,"mesh":part.name}
			if v.y<min_y:min_y=v.y;support_exact_rest=witness
			if v.y<=support_base_y+.085:support_low_band.append(witness)
			var bin:=mini(bins-1,floori(u.x*bins))
			for k in range(slopes.size()):
				var key:=bin*slopes.size()+k
				var value:float=v.y+Vector2(v.x,v.z).dot(slopes[k])
				if not best.has(key) or value<float(best[key].score):
					best[key]={"score":value,"witness":witness}
		for value in best.values():support_directional.append(value.witness)
func surface_gap_measure()->Dictionary:
	# At the final registered, undeformed support pose the original minimum
	# was taken over EVERY imported source vertex, so its contact is exact.
	# During falling deformation evaluate actual native material witnesses;
	# near the floor extend to every original underside vertex in the band.
	var unchanged:=warp_pin.length_squared()<1.e-12 and tail_lag.length_squared()<1.e-12 and contact_regions==Vector3.ZERO and rebound_regions==Vector3.ZERO
	if unchanged:
		for i in range(N):
			if live[i].distance_squared_to(rest[i])>1.e-12:unchanged=false;break
	var lowest:=INF;var point:=Vector3.ZERO;var group:="unknown";var mesh:="unknown"
	if unchanged and not support_exact_rest.is_empty():
		point=global_transform*support_exact_rest.p
		lowest=point.y-floor_y-support_base_y;group=support_exact_rest.group;mesh=support_exact_rest.mesh
		surface_support_method="exact-original-global-minimum"
	else:
		var near:=position.y-floor_y<.14
		# Both lists contain actual vertices of the native mesh, transformed
		# by identical CPU/GPU formulas. No AABB treated as collision geometry.
		for w in support_directional:
			var q:Vector3=global_transform*deform_vertex(w.p,w.uv,w.kind)
			var gap:float=q.y-floor_y-support_base_y
			if gap<lowest:lowest=gap;point=q;group=w.group;mesh=w.mesh
		if near:
			for w in support_low_band:
				var q:Vector3=global_transform*deform_vertex(w.p,w.uv,w.kind)
				var gap:float=q.y-floor_y-support_base_y
				if gap<lowest:lowest=gap;point=q;group=w.group;mesh=w.mesh
		surface_support_method="actual-directional+underbelly-band" if near else "actual-directional-surface-witnesses"
	actual_bottom_gap=lowest;last_surface_point=point;last_surface_group=group;last_surface_mesh=mesh
	return {"gap":lowest,"point":point,"group":group,"mesh":mesh}
func contact_support_sample()->void:
	# Grounded shape still uses native support witnesses rather than a
	# fabricated root-gap zero. Full mesh contact interval is independently
	# audited; this small set keeps native real-time input responsive.
	var points:Array[Dictionary]=[support_exact_rest]
	for p in support_probes.values():points.append(p)
	var minimum:=INF
	for p in points:
		if p.is_empty():continue
		var q:Vector3=global_transform*deform_vertex(p.p,p.uv,p.kind)
		var gap:float=q.y-floor_y-support_base_y
		if gap<minimum:
			minimum=gap;last_surface_point=q;last_surface_group=str(p.get("group",p.get("name","unknown")));last_surface_mesh=str(p.get("mesh","native support witness"))
	actual_bottom_gap=minimum
	surface_support_method="actual-native-contact-support-witness"

func begin_legal_fall()->void:
	release_initial_height=maxf(0.,position.y-floor_y)
	var measure:=surface_gap_measure()
	release_initial_surface_gap=maxf(0.,measure.gap)
	release_measured_vertical_velocity=drag_world_velocity.y
	# The hand's auto-lift is not a launch. Preserve actual DOWNWARD
	# velocity on release; never turn the auto-lift into upward throwing.
	release_vertical_velocity=minf(0.,drag_world_velocity.y)
	fall_velocity=release_vertical_velocity
	var world_v:=shared_hand_velocity.limit_length(5.)
	align_start_velocity=Vector2(world_v.x,world_v.z)
	# Same root release motion for rigid and soft, independent of material deformation.
	var estimate:float=(release_vertical_velocity+sqrt(maxf(0.,release_vertical_velocity*release_vertical_velocity+2.*DROP_GRAVITY*release_initial_height)))/DROP_GRAVITY
	align_duration=clampf(estimate*.47,.020,.20)
	first_support_age=-1.;first_support_group="none";first_support_mesh="none"
	impact_normal_speed=0.;impact_root_speed=0.;impact_correction_m=0.
	early_surface_pose=false;contact_pose_live=rest.duplicate()
func registration_at(t:float)->Vector2:
	var a:=Vector2(release_start.x,release_start.z);var b:=Vector2(release_end.x,release_end.z)
	if t>=align_duration:return b
	var u:=clampf(t/maxf(.001,align_duration),0.,1.);var u2:=u*u;var u3:=u2*u
	# C1 Hermite: actual hand horizontal velocity at release, exact registered
	# target and zero speed before expected touchdown, concurrent with gravity.
	return (2.*u3-3.*u2+1.)*a+(u3-2.*u2+u)*align_start_velocity*align_duration+(-2.*u3+3.*u2)*b
func enter_surface_contact(dt:float,gap_before:float,measure:Dictionary,old_v:float)->void:
	var next_gap:float=measure.gap
	var fraction:=clampf(gap_before/maxf(.000001,gap_before-next_gap),0.,1.) if gap_before>0. else 0.
	var hit_dt:=dt*fraction
	impact_normal_speed=maxf(0.,(gap_before-next_gap)/maxf(dt,.000001))
	impact_root_speed=maxf(0.,-(old_v-DROP_GRAVITY*hit_dt))
	# Surface crossing has been detected on actual material geometry.
	# Remove only the small penetration of this integration step.
	impact_correction_m=maxf(0.,-next_gap)
	var candidate_position:=position
	position.y+=impact_correction_m
	release_age-=dt-hit_dt
	var xy:=registration_at(release_age);position.x=xy.x;position.z=xy.y
	first_support_age=release_age;first_support_group=measure.group;first_support_mesh=measure.mesh
	first_support_point=measure.point+(position-candidate_position)
	contact_pose_live=live.duplicate();contact_pose_pin=warp_pin;contact_pose_tail=tail_lag;contact_pose_root_y=position.y
	early_surface_pose=absf(position.y-floor_y)>.001
	if not early_surface_pose:
		position.y=floor_y
		live=rest.duplicate();warp_pin=Vector3.ZERO;tail_lag=Vector3.ZERO;displayed_bend_angles.fill(0.)
	support_floor_local=support_base_y+floor_y-position.y
	mode="contact";support_stage="surface-support";contact_age=0.
	fall_velocity=0.;contact_q=0.;approach_speed=impact_normal_speed
	# Impact uses measured normal approach speed, NOT retrospective peak or
	# a prescribed landing clock. Low drops carry proportionately less load.
	impact_drive=minf(23.,impact_normal_speed*5.10)
	var regional_weight:=Vector3(.58,.83,1.) if kind=="black" else Vector3(.72,.98,.69)
	var carry:=release_region_energy*exp(-release_age*1.10)+angular_region_energy()*.25
	var carry_scale:=clampf(impact_normal_speed/4.2,0.,1.)
	regional_contact_q=Vector3.ZERO
	regional_contact_v=(regional_weight*impact_drive+carry*.22*carry_scale).limit_length(35.)*(timing_freq()/BASE_CONTACT_FREQ) if use_soft else Vector3.ZERO
	contact_tail_q=Vector3.ZERO;contact_tail_v=Vector3.ZERO
	tail_hip_charge=0.;tail_unload_triggered=false;tail_unload_trigger_age=-1.;tail_transfer_signal=0.
	contact_frames.append({"impact":impact_normal_speed,"impact_root_speed":impact_root_speed,
		"first_support_age":first_support_age,"first_support_mesh":first_support_mesh,
		"first_support_group":first_support_group,"pre_gap":gap_before,"crossed_gap":next_gap,
		"source":"actual native surface crossing under gravity"})
	update_attachment_shifts()
	surface_gap_measure()
	var left:=dt-hit_dt
	if left>.000001:advance_contact(left)

func set_registration(yaw:float,offset:Vector2)->void:
	rotation.y=yaw;registered_offset=offset
	cell_centers_local.clear()
	var inv_basis:=global_transform.basis.inverse()
	for c in own_shape:
		var board:=GRID+Vector2(home_cell+c)+Vector2(.5,.5)
		var v:=inv_basis*Vector3(board.x-goal_position.x,0.,board.y-goal_position.z)
		cell_centers_local.append(Vector2(v.x,v.z))
	cell_count=cell_centers_local.size()
	while cell_centers_local.size()<4:cell_centers_local.append(Vector2.ZERO)
	build_attachment_guards()
	reset_dynamics()
	apply_materials()

func configure(label:String,source_file:String,initial:Vector3,goal:Vector3,soft:bool,low:bool)->bool:
	kind=label;use_soft=soft;reduced=low;rest_position=initial;goal_position=goal;floor_y=initial.y
	if kind=="black":
		own_shape=[Vector2i(0,0),Vector2i(0,1),Vector2i(0,2),Vector2i(0,3)]
		shape_offset=Vector2(.5,2.);home_cell=Vector2i(3,0);seeded_mask=0
	else:
		own_shape=[Vector2i(0,0),Vector2i(1,0),Vector2i(0,1)]
		shape_offset=Vector2(1.,1.);home_cell=Vector2i(0,0);seeded_mask=(0x8888|0x0464|0x3300)
	occupied_mask=seeded_mask;goal_mask=mask_for(home_cell)
	source_sha=FileAccess.get_sha256(source_file)
	var doc:=GLTFDocument.new();var state:=GLTFState.new()
	if doc.append_from_file(source_file,state)!=OK:import_error="read GLB";return false
	var obj:=doc.generate_scene(state)
	if not obj is Node3D:import_error="generated root";return false
	raw_source=obj as Node3D;add_child(raw_source)
	raw_source.visible=false
	var nodes:Array[MeshInstance3D]=[];gather(raw_source,nodes)
	if nodes.is_empty():import_error="empty geometry";return false
	var body:MeshInstance3D=null
	for n in nodes:
		if "belly and shoulder contour" in str(n.name).to_lower() or "l-shaped ribcage" in str(n.name).to_lower():body=n
	if body==null:import_error="no anatomical body";return false
	# The authored centerline coordinates come from the original generator,
	# then receive the actual GLB node transform; not guessed eye positions.
	var body_tf:=global_transform.affine_inverse()*body.global_transform
	var pts:=PackedVector3Array()
	for q:Vector3 in SOURCE_PATHS[kind]:pts.append(body_tf*q)
	rest=resample(pts,N);live=rest.duplicate()
	for i in range(193):curve_table.append(curve(rest,float(i)/192.))
	# Head and paws each get one common spine parameter; accessory meshes
	# preserve real 3D distances, including pupils, muzzle and toe arrays.
	support_base_y=INF;support_probes.clear();body_peak_probe.clear()
	var anchors:Dictionary={}
	for n in nodes:
		var k:=cluster(str(n.name))
		if k=="head" and "rounded broad feline head" in str(n.name).to_lower():
			anchors[k]=center(n)
		elif k.begins_with("paw:") and " palm" in str(n.name).to_lower():anchors[k]=center(n)
	var head_t:=nearest_t(anchors.get("head",rest[0]))
	for k in anchors:
		groups[k]={"center":anchors[k],"t":nearest_t(anchors[k])}
	groups["head"]["t"]=head_t
	var group_names:=groups.keys()
	group_names.sort()
	attachment_shifts.resize(group_names.size()+1)
	attachment_shifts.fill(Vector3.ZERO)
	for index in range(group_names.size()):
		var key:String=group_names[index]
		var g:Dictionary=groups[key]
		var pivot:Vector3=g.center
		# Actual measured original elbow/palm intersection region from the R7b
		# triangle-interface audit (0.273..0.284,.378..419,-.547..399).
		if kind=="black" and key=="paw:relaxed folded front paw":pivot=Vector3(.277,.399,-.465)
		g["pivot"]=pivot;g["attach_t"]=nearest_t(pivot);g["id"]=index+1
		if key=="head":head_attachment_id=index+1

	# The visible root is flattened; high-frequency features stay physical
	# geometry with their original materials, no reference-derived texture.
	visual_root=Node3D.new();visual_root.name="SectionTransportedOriginalMeshes";add_child(visual_root)
	for n in nodes:build_part(n)
	node_count=nodes.size()
	build_surface_support()
	raw_source.queue_free()
	position=initial;mode="idle";occupied=false;prior_root=position
	reset_dynamics()
	apply_materials()
	return true
func gather(n:Node,out:Array[MeshInstance3D])->void:
	if n is MeshInstance3D and (n as MeshInstance3D).mesh!=null:out.append(n as MeshInstance3D)
	for c in n.get_children():gather(c,out)
func center(n:MeshInstance3D)->Vector3:
	return global_transform.affine_inverse()*(n.global_transform*n.get_aabb().get_center())
func cluster(s:String)->String:
	var x:=s.to_lower()
	if "tail" in x:return "tail"
	if "ear cup" in x or "pinna" in x:return "ear"
	if "head" in x or "cheek mass" in x or "muzzle" in x or "eye " in x or "pupil" in x or "iris" in x or "mouth" in x or "nose" in x or "whisker" in x or "catchlight" in x or "forehead" in x:return "head"
	if "paw" in x or "toe" in x:
		var cut:=x.length()
		for token in [" palm"," paw pad"," toe"]:
			var i:=x.find(token)
			if i>=0:cut=mini(cut,i)
		return "paw:"+x.substr(0,cut)
	return "body"
func resample(points:PackedVector3Array,count:int)->PackedVector3Array:
	var d:=PackedFloat32Array([0.])
	for i in range(1,points.size()):d.append(d[-1]+points[i].distance_to(points[i-1]))
	var out:=PackedVector3Array()
	for i in range(count):
		var aim:=float(i)/float(count-1)*d[-1]
		var j:=0
		while j<d.size()-2 and d[j+1]<aim:j+=1
		out.append(points[j].lerp(points[j+1],(aim-d[j])/maxf(.0001,d[j+1]-d[j])))
	return out
func curve(path:PackedVector3Array,t:float)->Vector3:
	var u:=clampf(t,0.,1.)*float(N-1)
	var i:=mini(floori(u),N-2)
	var f:=u-float(i)
	var a:=path[maxi(0,i-1)];var b:=path[i];var c:=path[i+1];var d:=path[mini(N-1,i+2)]
	return .5*(2.*b+(-a+c)*f+(2.*a-5.*b+4.*c-d)*f*f+(-a+3.*b-3.*c+d)*f*f*f)
func nearest_t(p:Vector3)->float:
	var xy:=Vector2(p.x,p.z);var best:=INF;var at:=0.
	for i in range(curve_table.size()-1):
		var a:=Vector2(curve_table[i].x,curve_table[i].z)
		var b:=Vector2(curve_table[i+1].x,curve_table[i+1].z)
		var o:=b-a
		var q:=clampf((xy-a).dot(o)/maxf(.00000001,o.length_squared()),0.,1.)
		var dist:=xy.distance_squared_to(a+o*q)
		if dist<best:best=dist;at=(float(i)+q)/float(curve_table.size()-1)
	return at
func section_frame(path:PackedVector3Array,t:float)->Basis:
	var v:=curve(path,minf(t+.012,1.))-curve(path,maxf(t-.012,0.))
	var tangent:=v.normalized() if v.length()>=.000001 else Vector3(0.,0.,1.)
	var side:=Vector3.UP.cross(tangent)
	if side.length()<.000001:side=Vector3.RIGHT.cross(tangent)
	side=side.normalized()
	return Basis(side,tangent.cross(side),tangent)
func inside_cell(p:Vector2)->bool:
	for i in range(cell_count):
		var d:=p-cell_centers_local[i]
		if absf(d.x)<=.500001 and absf(d.y)<=.500001:return true
	return false
func safe_cell(p:Vector2)->bool:
	if not inside_cell(p):return false
	for x in [-.010,.010]:
		for z in [-.010,.010]:
			if not inside_cell(p+Vector2(x,z)):return false
	return true
func outside_distance(p:Vector2)->float:
	var best:=INF
	for i in range(cell_count):
		var d:=p-cell_centers_local[i]
		var q:=Vector2(maxf(absf(d.x)-.5,0.),maxf(absf(d.y)-.5,0.))
		best=minf(best,q.length())
	return best
func limit_contact_xz(base:Vector2,delta:Vector2)->Vector2:
	if cell_count==0 or delta.length_squared()<1e-12:return delta
	if not safe_cell(base):
		return delta if safe_cell(base+delta) else Vector2.ZERO
	for i in range(cell_count):
		var p:=base-cell_centers_local[i];var q:=base+delta-cell_centers_local[i]
		if absf(p.x)<=.49 and absf(p.y)<=.49 and absf(q.x)<=.49 and absf(q.y)<=.49:return delta
	var lo:=0.;var hi:=1.;var failed:=false
	for t in [.25,.5,.75,1.]:
		if safe_cell(base+delta*t):lo=t
		else:hi=t;failed=true;break
	if not failed:return delta
	for i in range(7):
		var mid:float=(lo+hi)*.5
		if safe_cell(base+delta*mid):lo=mid
		else:hi=mid
	return delta*lo
func region_blend(regions:Vector3,t:float)->float:
	return lerpf(regions.x,regions.y,smoothstep(.15,.50,t)) if t<.5 else lerpf(regions.y,regions.z,smoothstep(.50,.88,t))
func rigid_transport(v:Vector3,t:float,include_pin:bool=true)->Vector3:
	var a:=section_frame(rest,t);var b:=section_frame(live,t)
	var q:=curve(live,t)+b*(a.transposed()*(v-curve(rest,t)))
	if include_pin:q-=warp_pin
	return q
func contact_warp(q:Vector3,v:Vector3,t:float)->Vector3:
	if contact_regions==Vector3.ZERO and rebound_regions==Vector3.ZERO:return q
	var a:=section_frame(rest,t);var b:=section_frame(live,t)
	var body:=smoothstep(.06,.28,t)*(1.-.65*smoothstep(.82,1.,t))
	var c:=body*region_blend(contact_regions,t)
	var r:=body*region_blend(rebound_regions,t)
	q.y=support_floor_local+maxf(0.,q.y-support_floor_local)*(1.-.34*c+.32*r)
	var lateral:float=(v-curve(rest,t)).dot(a.x)
	var side:=Vector2(b.x.x,b.x.z).normalized()
	var forward:=Vector2(b.z.x,b.z.z).normalized()
	var spread:=clampf(lateral*(.38*c-.23*r),-.095,.095)
	var longitudinal:float=-.18*(t-.53)*(c-.55*r)
	var shift:=limit_contact_xz(Vector2(q.x,q.z),side*spread+forward*longitudinal)
	q.x+=shift.x;q.z+=shift.y
	return q
func deform_vertex(v:Vector3,u:Vector2,part_kind:int,include_pin:bool=true)->Vector3:
	var q:=rigid_transport(v,u.x,include_pin)
	if part_kind==0:return contact_warp(q,v,u.x)
	if part_kind==1:
		var aid:=roundi(u.y)
		if aid>=0 and aid<attachment_shifts.size():q+=attachment_shifts[aid]
	elif part_kind==2:q+=tail_lag*u.y*u.y+tail_shift
	elif part_kind==3:
		q+=tail_lag*(.13*u.y*u.y)
		if head_attachment_id>=0 and head_attachment_id<attachment_shifts.size():q+=attachment_shifts[head_attachment_id]
	return q
func build_attachment_guards()->void:
	attachment_guard.clear();tail_min_y=INF;tail_guard_points.clear()
	for p in anatomy:
		var mode_kind:int=p.part_kind
		var group:String=p.group
		if mode_kind==2:
			for i in range(p.verts.size()):
				var v:Vector3=p.verts[i];var uv:Vector2=p.uv[i]
				tail_min_y=minf(tail_min_y,v.y)
				var xy:=Vector2(v.x,v.z)
				var near_edge:=false
				for x in [-.055,.055]:
					for z in [-.055,.055]:
						if not inside_cell(xy+Vector2(x,z)):near_edge=true
				if near_edge:tail_guard_points.append(Vector3(xy.x,xy.y,uv.y*uv.y))
			continue
		if mode_kind!=1 and mode_kind!=3:continue
		var aid:int=roundi(p.uv[0].y) if mode_kind==1 else head_attachment_id
		if not attachment_guard.has(aid):attachment_guard[aid]={"min_y":INF,"points":PackedVector2Array()}
		var g:Dictionary=attachment_guard[aid]
		var verts:PackedVector3Array=p.verts
		# Preserve original extrema and all concave-cell critical directions.
		for v in verts:g.min_y=minf(g.min_y,v.y)
		var pts:PackedVector2Array=g.points
		for a in range(16):
			var angle:=a*TAU/16.
			var direction:=Vector2(cos(angle),sin(angle));var best:=-INF;var point:=Vector2.ZERO
			for v in verts:
				var xy:=Vector2(v.x,v.z);var projection:=xy.dot(direction)
				if projection>best:best=projection;point=xy
			pts.append(point)
		g.points=pts
func constrained_contact_tail(desired:Vector3)->Vector3:
	# Actual geometry guard: retain every tail vertex near any exterior
	# cell edge, including original appendage overhang. Uniform scale of
	# the tip residual preserves one continuous attached tail deformation.
	desired.y=maxf(0.,desired.y)
	var d:=Vector2(desired.x,desired.z)
	if d.length_squared()<1.e-12:return desired
	var lo:=0.;var hi:=1.
	for i in range(9):
		var at:=hi if i==0 else (lo+hi)*.5
		var valid:=true
		for sample in tail_guard_points:
			var base:=Vector2(sample.x,sample.y);var end:=base+d*at*sample.z
			if inside_cell(base):
				if not inside_cell(end):valid=false;break
			elif outside_distance(end)>outside_distance(base)+.000001:valid=false;break
		if valid:
			lo=at
			if i==0:break
		else:hi=at
	desired.x*=lo;desired.z*=lo
	return desired
func update_contact_tail(dt:float)->void:
	# Delayed by a REAL support transfer, not a prescribed clock offset.
	# Store the loading phase, then let unloading past neutral release the
	# independent curled tip's tension. Reduced-motion adds no late wag.
	if not use_soft or reduced:
		tail_lag=Vector3.ZERO;return
	var hip:=regional_contact_q.z
	tail_hip_charge=maxf(tail_hip_charge,clampf(hip,0.,1.))
	if not tail_unload_triggered:
		if tail_hip_charge>.12 and hip<=0. and regional_contact_v.z<-.06:
			tail_unload_triggered=true;tail_unload_trigger_age=contact_age
			var actual_dir:=Vector2(release_tail_impulse.x,release_tail_impulse.z).normalized()
			if actual_dir.length_squared()<.00001:actual_dir=Vector2(release_tail_residual.x,release_tail_residual.z).normalized()
			var transfer_speed:=minf(.085,absf(regional_contact_v.z)*.012)
			contact_tail_v=Vector3(actual_dir.x*transfer_speed,.026,actual_dir.y*transfer_speed)
		else:
			tail_lag=Vector3.ZERO;return
	var direction:=Vector2(release_tail_impulse.x,release_tail_impulse.z)
	if direction.length_squared()<.0001:direction=Vector2(release_tail_residual.x,release_tail_residual.z)
	direction=direction.normalized()
	# Real rebound load times the stored preceding hip charge. A first-order
	# tissue-tension transfer plus the damped endpoint gives the final late
	# pulse after torso recoil, rather than another perpetual bounce.
	var recoil:=clampf(maxf(0.,-hip)/maxf(.20,tail_hip_charge*.42),0.,1.)
	var transfer_rate:=16. if recoil>tail_transfer_signal else (4.1 if timing_profile=="flow" else 5.2)
	tail_transfer_signal=lerpf(tail_transfer_signal,recoil,1.-exp(-dt*transfer_rate))
	var target:=Vector3(direction.x*tail_transfer_signal*.047,tail_transfer_signal*.015,direction.y*tail_transfer_signal*.047)
	var w:=timing_tail_freq();var sub:=maxi(1,ceili(dt/.0035));var h:=dt/sub
	for j in range(sub):
		contact_tail_v+=(w*w*(target-contact_tail_q)-2.*.79*w*contact_tail_v)*h
		contact_tail_q=(contact_tail_q+contact_tail_v*h).limit_length(.035)
	var fade:=1.-smoothstep(timing_duration()-.16,timing_duration(),contact_age)
	tail_lag=constrained_contact_tail(contact_tail_q*fade)

func guarded_attachment_shift(aid:int,desired:Vector3)->Vector3:
	if contact_regions==Vector3.ZERO and rebound_regions==Vector3.ZERO:return desired
	if not attachment_guard.has(aid):return desired
	var g:Dictionary=attachment_guard[aid]
	desired.y=maxf(desired.y,support_floor_local-float(g.min_y))
	var delta:=Vector2(desired.x,desired.z)
	if delta.length_squared()<1.e-12:return desired
	var lo:=0.;var hi:=1.
	for i in range(9):
		var at:=hi if i==0 else (lo+hi)*.5
		var valid:=true
		for p in g.points:
			var base:Vector2=p
			var end:=base+delta*at
			if inside_cell(base):
				if not inside_cell(end):valid=false;break
			elif outside_distance(end)>outside_distance(base)+.000001:valid=false;break
		if valid:
			lo=at
			if i==0:break
		else:hi=at
	desired.x*=lo;desired.z*=lo
	return desired
func update_attachment_shifts()->void:
	for gname in groups:
		var g:Dictionary=groups[gname]
		var aid:int=g.id;var p:Vector3=g.pivot
		var rigid:=rigid_transport(p,g.t,false)
		var body:=contact_warp(rigid_transport(p,g.attach_t,false),p,g.attach_t)
		attachment_shifts[aid]=guarded_attachment_shift(aid,body-rigid)
	var pivot:=rest[-1]
	tail_shift=contact_warp(rigid_transport(pivot,1.,false),pivot,1.)-rigid_transport(pivot,1.,false)
	if contact_regions!=Vector3.ZERO or rebound_regions!=Vector3.ZERO:
		tail_shift.y=maxf(tail_shift.y,support_floor_local-tail_min_y)
		# Tail retains original appendage registration when loaded.
		tail_shift.x=0.;tail_shift.z=0.

func register_support(p:Vector3,u:Vector2,mode_kind:int,group:String)->void:
	# A small set of actual representative surface vertices, never fake spheres.
	# Full-geometry floor/footprint checks are performed separately by motion audit.
	var group_name:=group
	if mode_kind==0:
		group_name="belly_near" if u.x<.34 else "belly_mid" if u.x<.67 else "belly_far"
	elif group.begins_with("paw:"):
		group_name="forepaws" if u.x<.5 else "hindpaws"
	elif group=="ear":group_name="head_ears"
	elif group=="head":group_name="head_ears"
	var sample:={"p":p,"uv":u,"kind":mode_kind,"name":group}
	if not support_probes.has(group_name) or p.y<float(support_probes[group_name].p.y):
		support_probes[group_name]=sample
	if mode_kind==0 and u.x>.28 and u.x<.83:
		if body_peak_probe.is_empty() or p.y>float(body_peak_probe.p.y):body_peak_probe=sample
	support_base_y=minf(support_base_y,p.y)

func authored_tail_rail(tf:Transform3D)->Dictionary:
	# Source R03 Blender tail control points, converted Y-up by native node
	# transform. A continuous sampled spline approximates actual material
	# arc length, rather than the distance to the curled loop's farthest bulge.
	var points:=PackedVector3Array()
	var ctrl:Array= [Vector3(-.09,.23,1.03),Vector3(.015,.16,1.27),Vector3(.205,.13,1.43),Vector3(.355,.11,1.375),Vector3(.402,.112,1.225),Vector3(.321,.12,1.20)] if kind=="black" else [Vector3(.259,.260,.469),Vector3(.397,.226,.407),Vector3(.608,.183,.30),Vector3(.739,.166,.139),Vector3(.656,.163,-.027),Vector3(.485,.164,-.045),Vector3(.428,.175,.065)]
	for i in range(ctrl.size()-1):
		var a:Vector3=ctrl[maxi(0,i-1)];var b:Vector3=ctrl[i];var c:Vector3=ctrl[i+1];var d:Vector3=ctrl[mini(ctrl.size()-1,i+2)]
		for k in range(18):
			var t:=float(k)/18.
			var q:=.5*(2.*b+(-a+c)*t+(2.*a-5.*b+4.*c-d)*t*t+(-a+3.*b-3.*c+d)*t*t*t)
			points.append(tf*q)
	points.append(tf*ctrl[-1])
	var arc:=PackedFloat32Array([0.])
	for i in range(1,points.size()):arc.append(arc[-1]+points[i].distance_to(points[i-1]))
	return {"points":points,"arc":arc}
func tail_arc_weight(p:Vector3,rail:Dictionary)->float:
	var points:PackedVector3Array=rail.points;var arc:PackedFloat32Array=rail.arc
	var best:=INF;var pos:=0.
	for i in range(points.size()-1):
		var edge:=points[i+1]-points[i]
		var t:=clampf((p-points[i]).dot(edge)/maxf(1.e-9,edge.length_squared()),0.,1.)
		var d:=p.distance_squared_to(points[i]+edge*t)
		if d<best:best=d;pos=lerpf(arc[i],arc[i+1],t)
	var weight:=clampf(pos/maxf(.001,arc[-1]),0.,1.)
	# The true original welded tip cap has radius .023m. Its whole ring
	# is the final material section, even in a closed curl.
	if p.distance_to(points[-1])<=.029:weight=1.
	return weight

func build_part(n:MeshInstance3D)->void:
	var group:=cluster(str(n.name))
	var mode_kind:=0
	if group=="head" or group.begins_with("paw:"):mode_kind=1
	elif group=="tail":mode_kind=2
	elif group=="ear":mode_kind=3
	var rigid_t:float=groups.get(group,{}).get("t",0.)
	var attachment_id:int=groups.get(group,{}).get("id",0)
	if group=="ear":rigid_t=groups.head.t;attachment_id=head_attachment_id
	if group=="tail":rigid_t=1.;attachment_id=-1
	var part_mesh:=ArrayMesh.new()
	var tf:=global_transform.affine_inverse()*n.global_transform
	var normal_tf:=tf.basis.inverse().transposed()
	var tail_rail:=authored_tail_rail(tf) if mode_kind==2 else {}
	for s in range(n.mesh.get_surface_count()):
		var arr:=n.mesh.surface_get_arrays(s)
		var verts:PackedVector3Array=arr[Mesh.ARRAY_VERTEX]
		var normals=arr[Mesh.ARRAY_NORMAL]
		var flat:=PackedVector3Array();flat.resize(verts.size())
		var uv:=PackedVector2Array();uv.resize(verts.size())
		var tail_root:=rest[-1]
		var mn:=INF;var mx:=-INF
		if mode_kind==2:
			for v in verts:mx=maxf(mx,(tf*v).distance_to(tail_root))
		if mode_kind==3:
			for v in verts:
				var d:float=(tf*v).z;mn=minf(mn,d);mx=maxf(mx,d)
		for k in range(verts.size()):
			var p:=tf*verts[k];flat[k]=p
			if normals is PackedVector3Array and normals.size()==verts.size():normals[k]=(normal_tf*normals[k]).normalized()
			var t:=nearest_t(p) if mode_kind==0 else rigid_t
			var weight:=0.
			if mode_kind==2:weight=tail_arc_weight(p,tail_rail)
			if mode_kind==3:weight=clampf((mx-p.z)/maxf(.001,mx-mn),0.,1.)
			if mode_kind==1:weight=float(attachment_id)
			uv[k]=Vector2(t,weight)
			register_support(p,uv[k],mode_kind,group)
		arr[Mesh.ARRAY_VERTEX]=flat;arr[Mesh.ARRAY_TEX_UV2]=uv
		if normals is PackedVector3Array:arr[Mesh.ARRAY_NORMAL]=normals
		# Imported tangent spaces are not used by any frozen material (none
		# has normal texture). Clear stale tangents after nonuniform flatten.
		arr[Mesh.ARRAY_TANGENT]=null
		part_mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arr)
		var clay:=ShaderMaterial.new();clay.shader=DEFORM
		clay.set_shader_parameter("part_kind",mode_kind)
		clay.set_meta("attachment_id",attachment_id)
		var source:=n.mesh.surface_get_material(s)
		if source is StandardMaterial3D:
			clay.set_shader_parameter("clay_color",source.albedo_color)
			clay.set_shader_parameter("clay_roughness",source.roughness)
			clay.set_shader_parameter("clay_metallic",source.metallic)
			clay.set_shader_parameter("vertex_tint",source.vertex_color_use_as_albedo)
			if source.albedo_texture!=null:
				clay.set_shader_parameter("has_texture",true);clay.set_shader_parameter("clay_texture",source.albedo_texture)
		part_mesh.surface_set_material(s,clay);materials.append(clay)
		var indices=arr[Mesh.ARRAY_INDEX]
		var ids:=PackedInt32Array()
		if indices is PackedInt32Array and indices.size()>0:ids=indices
		else:
			ids.resize(flat.size())
			for j in range(flat.size()):ids[j]=j
		tri_count+=ids.size()/3
		var box:=AABB(flat[0],Vector3.ZERO)
		for v in flat:box=box.expand(v)
		anatomy.append({"name":str(n.name),"group":group,"part_kind":mode_kind,"verts":flat,"uv":uv,"ids":ids,"aabb":box})
	part_mesh.custom_aabb=AABB(Vector3(-3.,-1.,-3.),Vector3(6.,4.,6.))
	var new_node:=MeshInstance3D.new()
	new_node.name="OriginalSurface_"+str(n.name)
	new_node.mesh=part_mesh
	visual_root.add_child(new_node)
func reset_dynamics()->void:
	live=rest.duplicate();warp_pin=Vector3.ZERO;tail_lag=Vector3.ZERO;tail_shift=Vector3.ZERO
	masses=PackedVector3Array();velocities=PackedVector3Array();last_targets=PackedVector3Array()
	for p in rest:
		var w:=global_transform*p
		masses.append(w);last_targets.append(w);velocities.append(Vector3.ZERO)
	bend_angles.resize(N-1);bend_angles.fill(0.)
	bend_velocities.resize(N-1);bend_velocities.fill(0.)
	displayed_bend_angles.resize(N-1);displayed_bend_angles.fill(0.)
	release_tail_impulse=Vector3.ZERO;release_tail_residual=Vector3.ZERO;contact_tail_q=Vector3.ZERO;contact_tail_v=Vector3.ZERO
	tail_hip_charge=0.;tail_unload_triggered=false;tail_unload_trigger_age=-1.;tail_transfer_signal=0.
	local_drag_velocity=Vector3.ZERO;local_drag_acceleration=Vector3.ZERO
	release_region_energy=Vector3.ZERO
	regional_contact_q=Vector3.ZERO;regional_contact_v=Vector3.ZERO
	contact_regions=Vector3.ZERO;rebound_regions=Vector3.ZERO
	attachment_shifts.fill(Vector3.ZERO)
	tail_world=global_transform*rest[-1];tail_target_prev=tail_world;tail_v=Vector3.ZERO
	soft_contact=0.;contact_rebound=0.;contact_q=0.;contact_v=0.;contact_age=1.;approach_speed=0.
	support_floor_local=support_base_y;support_stage="rest";first_support_age=-1.;impact_drive=0.
	drag_world_velocity=Vector3.ZERO;shared_hand_velocity=Vector3.ZERO;fall_velocity=0.;release_initial_height=0.;release_initial_surface_gap=0.;release_vertical_velocity=0.;release_measured_vertical_velocity=0.;impact_normal_speed=0.;impact_root_speed=0.;first_support_group="none";first_support_mesh="none";first_support_point=Vector3.ZERO;impact_correction_m=0.;actual_bottom_gap=0.;early_surface_pose=false;align_duration=0.;align_start_velocity=Vector2.ZERO
	prior_root=position
func apply_materials()->void:
	for material in materials:
		material.set_shader_parameter("rest_path",rest)
		material.set_shader_parameter("live_path",live)
		material.set_shader_parameter("grip_pin",warp_pin)
		material.set_shader_parameter("free_tail",tail_lag)
		material.set_shader_parameter("soft_contact",soft_contact)
		material.set_shader_parameter("contact_rebound",contact_rebound)
		material.set_shader_parameter("support_floor_local",support_floor_local)
		material.set_shader_parameter("cell_centers_local",cell_centers_local)
		material.set_shader_parameter("cell_count",cell_count)
		material.set_shader_parameter("contact_regions",contact_regions)
		material.set_shader_parameter("rebound_regions",rebound_regions)
		var aid:int=material.get_meta("attachment_id",0)
		material.set_shader_parameter("attachment_shift_local",tail_shift if aid==-1 else attachment_shifts[aid] if aid>0 and aid<attachment_shifts.size() else Vector3.ZERO)

func barycentric(p:Vector3,a:Vector3,b:Vector3,c:Vector3)->Vector3:
	var v0:=b-a;var v1:=c-a;var v2:=p-a
	var d00:=v0.dot(v0);var d01:=v0.dot(v1);var d11:=v1.dot(v1);var d20:=v2.dot(v0);var d21:=v2.dot(v1)
	var den:=d00*d11-d01*d01
	if absf(den)<1e-12:return Vector3(1.,0.,0.)
	var v:=(d11*d20-d01*d21)/den;var w:=(d00*d21-d01*d20)/den
	return Vector3(1.-v-w,v,w)
func ray_pick(cam:Camera3D,pixel:Vector2)->Dictionary:
	# Actual mesh triangle intersection in model root-local coordinates.
	# At idle/landed horizontal warp is zero; no proxy rectangles.
	if mode=="drag" or mode=="return" or mode=="settle":return {}
	var inv:=global_transform.affine_inverse()
	var origin:=inv*cam.project_ray_origin(pixel)
	var direction:=(inv.basis*cam.project_ray_normal(pixel)).normalized()
	var best:=INF;var result:Dictionary={}
	for part in anatomy:
		if part.aabb.intersects_ray(origin,direction)==null:continue
		var verts:PackedVector3Array=part.verts;var uv:PackedVector2Array=part.uv;var ids:PackedInt32Array=part.ids
		for k in range(0,ids.size()-2,3):
			var a:=verts[ids[k]];var b:=verts[ids[k+1]];var c:=verts[ids[k+2]]
			var hit=Geometry3D.ray_intersects_triangle(origin,direction,a,b,c)
			if hit is Vector3:
				var d:float=origin.distance_to(hit)
				if d>=best:continue
				best=d
				var weights:=barycentric(hit,a,b,c)
				result={"part":part.name,"group":part.group,"kind":part.part_kind,
					"verts":PackedVector3Array([a,b,c]),"uv":PackedVector2Array([uv[ids[k]],uv[ids[k+1]],uv[ids[k+2]]]),
					"weights":weights,"local":hit,"t":uv[ids[k]].x*weights.x+uv[ids[k+1]].x*weights.y+uv[ids[k+2]].x*weights.z}
	return result
func mask_for(cell:Vector2i)->int:
	var mask:=0
	for local in own_shape:
		var c:=cell+local
		if c.x<0 or c.x>=4 or c.y<0 or c.y>=4:return -1
		mask|=1<<(c.y*4+c.x)
	return mask

func candidate_drop(root_candidate:Vector3)->Dictionary:
	# Exact immutable historical cell solver. A fixed visual registration
	# is subtracted; shape, HOMES and mask exclusion are not widened.
	var d:Dictionary={"valid":false,"reason":"invalid","world":[root_candidate.x,root_candidate.y,root_candidate.z],
		"before":occupied_mask,"proposed_mask":-1,"goal_mask":goal_mask}
	if occupied or not root_candidate.is_finite():return d
	var logical:=Vector2(root_candidate.x,root_candidate.z)-registered_offset
	var v:=logical-GRID-shape_offset
	var cell:=Vector2i(roundi(v.x),roundi(v.y))
	var residue:=v-Vector2(cell)
	var mask:=mask_for(cell)
	d["logical_cell"]=[cell.x,cell.y];d["residual"]=[residue.x,residue.y];d["proposed_mask"]=mask
	if mask<0:d.reason="out-of-board"
	elif (mask&occupied_mask)!=0:d.reason="occupied-conflict"
	elif cell!=home_cell or mask!=goal_mask:d.reason="wrong-shape-home"
	elif absf(residue.x)>SNAP_TOL or absf(residue.y)>SNAP_TOL:d.reason="off-center"
	else:d.reason="ok";d.valid=true
	return d
func valid_drop(root_candidate:Vector3)->bool:
	return bool(candidate_drop(root_candidate).valid)
func root_to_pointer(cam:Camera3D,px:Vector2,height:float)->Variant:
	var ro:=cam.project_ray_origin(px);var rd:=cam.project_ray_normal(px)
	if absf(rd.y)<1e-7:return null
	var held_world_offset:=global_transform.basis*held_local
	var t:=(height+held_world_offset.y-ro.y)/rd.y
	if t<0.:return null
	var at:=ro+rd*t
	return Vector3(at.x-held_world_offset.x,height,at.z-held_world_offset.z)
func begin(cam:Camera3D,px:Vector2)->bool:
	if mode!="idle" or occupied:return false
	var hit:=ray_pick(cam,px)
	if hit.is_empty():return false
	held_hit=hit;held_local=hit.local;held_t=hit.t
	pointer_cam=cam;target_pixel=px
	mode="drag";release_status="held"
	reset_dynamics()
	return true
func point(px:Vector2)->void:
	if mode=="drag":target_pixel=px
func cancel_or_release(cancel:bool)->bool:
	if mode!="drag":return false
	last_drop_candidate=candidate_drop(position)
	var accepted:=not cancel and bool(last_drop_candidate.valid)
	last_drop_candidate["explicit_cancel"]=cancel
	mode="settle" if accepted else "return"
	release_status="accepted" if accepted else "cancelled" if cancel else "invalid"
	release_start=position;release_end=goal_position if accepted else rest_position
	release_age=0.;occupied=accepted
	release_region_energy=angular_region_energy()
	release_tail_impulse=global_transform.basis.inverse()*tail_v;release_tail_residual=tail_lag
	if accepted:
		occupied_mask|=goal_mask;begin_legal_fall()
	# Freeze selected material point metadata for release trace but fade
	# pin weight once the player has released the mouse.
	return accepted
func follow_point(pos:Vector3,vel:Vector3,past:Vector3,target:Vector3,w:float,z:float,dt:float)->Array[Vector3]:
	# Delayed fully 3D material masses. Target-velocity feedforward is modest,
	# so a speed change transfers first to the shoulder then mid-body then rump.
	var target_v:=((target-past)/dt).limit_length(28.)
	var substeps:=maxi(1,ceili(dt/.0035));var h:=dt/substeps
	for step in range(substeps):
		var q:=past.lerp(target,float(step+1)/substeps)
		var drive:=w*w*(q-pos)+2.*z*w*(target_v*.35-vel)
		vel=(vel+drive.limit_length(1200.)*h).limit_length(32.)
		pos+=vel*h
		var d:=pos-q
		if d.length()>1.75:pos=q+d.limit_length(1.75)
	return [pos,vel]
func angular_region_energy()->Vector3:
	var energy:=Vector3.ZERO;var weight:=Vector3.ZERO
	for i in range(N-1):
		var t:float=(i+.5)/(N-1)
		var idx:=0 if t<.34 else 1 if t<.67 else 2
		energy[idx]+=absf(bend_velocities[i])+1.8*absf(bend_angles[i]);weight[idx]+=1.
	for i in range(3):energy[i]/=maxf(1.,weight[i])
	return energy
func update_angular_wave(dt:float)->void:
	var instant:Vector3=global_transform.basis.inverse()*(position-prior_root)/dt
	instant.y=0.;instant=instant.limit_length(12.)
	var old:=local_drag_velocity
	local_drag_velocity=local_drag_velocity.lerp(instant,1.-exp(-dt*23.))
	var acceleration:=((local_drag_velocity-old)/dt).limit_length(48.)
	local_drag_acceleration=local_drag_acceleration.lerp(acceleration,1.-exp(-dt*16.))
	var count:=maxi(1,ceili(dt/.0035));var h:=dt/count
	for step in range(count):
		var next_v:=bend_velocities.duplicate()
		for i in range(N-1):
			var t:float=(i+.5)/(N-1)
			var distance:=absf(t-held_t);var k:=clampf(distance/maxf(.20,maxf(held_t,1.-held_t)),0.,1.)
			var side:=section_frame(rest,t).x.lerp(section_frame(rest,held_t).x,.25).normalized()
			var input:=clampf(-local_drag_velocity.dot(side)*.19-local_drag_acceleration.dot(side)*.006,-1.,1.)
			var sign_grab:=1. if t>=held_t else -1.
			var force:=input*sign_grab*(.90*(.65*k+.35*smoothstep(0.,1.,k))+.28*sin(PI*k))
			var drive:=force*(.86 if kind=="black" else .92)
			var prev:=bend_angles[maxi(0,i-1)];var next:=bend_angles[mini(N-2,i+1)]
			var pv:=bend_velocities[maxi(0,i-1)];var nv:=bend_velocities[mini(N-2,i+1)]
			var coupling:=120.*(prev+next-2.*bend_angles[i])+3.4*(pv+nv-2.*bend_velocities[i])
			var w:=lerpf(17.5,9.1,k);var z:=lerpf(.84,.48,k)
			# Adjacent relative-angle torque transfers the reversing hand
			# impulse through shoulder/waist/hip. Nonuniform phase is stateful.
			var angular_acc:=w*w*(drive-bend_angles[i])-2.*z*w*bend_velocities[i]+coupling
			next_v[i]=clampf(bend_velocities[i]+angular_acc*h,-9.,9.)
		bend_velocities=next_v
		for i in range(N-1):
			var cap:=.78 if kind=="black" else .68
			bend_angles[i]=clampf(bend_angles[i]+bend_velocities[i]*h,-cap,cap)
func curved_planar_path(amplitude:float)->PackedVector3Array:
	var path:=rest.duplicate()
	var pin:=clampi(roundi(held_t*(N-1)),0,N-1)
	var low:=.17 if reduced else 1.
	# Two shallow, symmetric neighboring-angle redistribution passes.
	# Adjacent angular strain is spread over multiple tissue sections;
	# endpoint states/real phase remain, without increasing bend amplitude.
	var distributed:=bend_angles.duplicate()
	for pass_id in range(2):
		var old:=distributed.duplicate()
		for i in range(N-1):
			var left:=old[maxi(0,i-1)];var right:=old[mini(N-2,i+1)]
			distributed[i]=lerpf(old[i],(left+right)*.5,.25)
	displayed_bend_angles=distributed.duplicate()
	for i in range(N-1):displayed_bend_angles[i]*=amplitude*low
	path[pin]=rest[pin]
	for i in range(pin,N-1):
		var e:=rest[i+1]-rest[i]
		path[i+1]=path[i]+Basis(Vector3.UP,displayed_bend_angles[i])*e
	for ii in range(pin):
		var i:=pin-1-ii
		var e:=rest[i+1]-rest[i]
		path[i]=path[i+1]-Basis(Vector3.UP,displayed_bend_angles[i])*e
	return path

func update_curve(dt:float,anchored:bool,amplitude:float)->void:
	if not use_soft:
		live=rest.duplicate();warp_pin=Vector3.ZERO;tail_lag=Vector3.ZERO;tail_shift=Vector3.ZERO
		attachment_shifts.fill(Vector3.ZERO);anchor_error=0.;return
	update_angular_wave(dt)
	var inv:=global_transform.affine_inverse()
	var low:=.17 if reduced else 1.
	var clearing:=maxf(0.,position.y-floor_y)
	var gravity_envelope:=smoothstep(.06,.65,clearing)
	var floor_fade:=1. if anchored else smoothstep(.015,.64,clearing)
	var planar:=curved_planar_path(amplitude*floor_fade)
	for i in range(N):
		var distance:=absf(float(i)/(N-1)-held_t)
		var k:=clampf(distance/maxf(.20,maxf(held_t,1.-held_t)),0.,1.)
		var soft_distance:=pow(k,.66)
		var drape:float=(.44 if kind=="black" else .36)*pow(smoothstep(.04,1.,k),1.12)
		var target:=global_transform*rest[i]-Vector3.UP*drape*gravity_envelope
		var f:=follow_point(masses[i],velocities[i],last_targets[i],target,lerpf(36.,8.8,soft_distance),lerpf(.96,.45,soft_distance),dt)
		masses[i]=f[0];velocities[i]=f[1];last_targets[i]=target
		var raw:=inv*masses[i]-rest[i]
		var ycap:float=(.47 if kind=="black" else .40)*(.065+.935*k)
		var y:=clampf(raw.y,-ycap,ycap*.38)
		live[i]=Vector3(planar[i].x,rest[i].y+y*amplitude*low*floor_fade,planar[i].z)
	# Slightly spread vertical sag strain over real neighboring slices,
	# not the frozen anatomy itself, to prevent a single mid-body hinge.
	for pass_id in range(2):
		var previous:=live.duplicate()
		for i in range(1,N-1):
			var y0:=previous[i].y-rest[i].y
			var side_y:=((previous[i-1].y-rest[i-1].y)+(previous[i+1].y-rest[i+1].y))*.5
			live[i].y=rest[i].y+lerpf(y0,side_y,.20)
	# Arc links softly constrain 3D stretch while the angular state
	# independently propagates. Rotation itself preserves planar edge lengths.
	for pass_id in range(6):
		for ii in range(N-1):
			var i:=ii if pass_id%2==0 else N-2-ii
			var edge:=live[i+1]-live[i];var rest_len:=rest[i+1].distance_to(rest[i])
			var length:=edge.length()
			if length<.00001:continue
			var clamped:=clampf(length,rest_len*.85,rest_len*1.20)
			if absf(clamped-length)>.00001:
				var change:=edge*((length-clamped)/length)
				var wa:=.10+.90*absf(float(i)/(N-1)-held_t);var wb:=.10+.90*absf(float(i+1)/(N-1)-held_t)
				live[i]+=change*wa/(wa+wb);live[i+1]-=change*wb/(wa+wb)
	var tail_target:=global_transform*rest[-1]-Vector3.UP*(.08*gravity_envelope)
	var tail:=follow_point(tail_world,tail_v,tail_target_prev,tail_target,11.5,.7,dt)
	tail_world=tail[0];tail_v=tail[1];tail_target_prev=tail_target
	var tlag:=inv*tail_world-rest[-1]
	tlag=Vector3(tlag.x*.42,clampf(tlag.y,-.09,.07),tlag.z*.42)
	tail_lag=tlag.limit_length(.105 if kind=="black" else .085)*amplitude*low*floor_fade
	update_attachment_shifts()
	if anchored and not held_hit.is_empty():
		var tri:PackedVector3Array=held_hit.verts;var uv:PackedVector2Array=held_hit.uv;var w:Vector3=held_hit.weights
		var part_kind:int=held_hit.kind
		var warped:=deform_vertex(tri[0],uv[0],part_kind,false)*w.x+deform_vertex(tri[1],uv[1],part_kind,false)*w.y+deform_vertex(tri[2],uv[2],part_kind,false)*w.z
		warp_pin=warped-held_local
		var exact:=deform_vertex(tri[0],uv[0],part_kind,true)*w.x+deform_vertex(tri[1],uv[1],part_kind,true)*w.y+deform_vertex(tri[2],uv[2],part_kind,true)*w.z
		anchor_error=exact.distance_to(held_local)
	else:
		warp_pin*=exp(-dt*16.)*floor_fade
		if amplitude<.001:warp_pin=Vector3.ZERO

func advance_contact(dt:float)->void:
	release_age+=dt;contact_age+=dt
	var xy:=registration_at(release_age);position.x=xy.x;position.z=xy.y
	var pose_weight:=1.-smoothstep(0.,.085,contact_age) if early_surface_pose else 0.
	if early_surface_pose:
		for i in range(N):live[i]=rest[i].lerp(contact_pose_live[i],pose_weight)
		warp_pin=contact_pose_pin*pose_weight
		position.y=lerpf(floor_y,contact_pose_root_y,pose_weight)
	if pose_weight<=.001:
		early_surface_pose=false;position.y=floor_y;live=rest.duplicate();warp_pin=Vector3.ZERO;displayed_bend_angles.fill(0.)
	support_floor_local=support_base_y+floor_y-position.y
	var n:=maxi(1,ceili(dt/.0035));var h:=dt/n;var freq:=timing_freq()
	for k in range(n):
		var vnext:=regional_contact_v
		for i in range(3):
			var left:=regional_contact_q[maxi(0,i-1)];var right:=regional_contact_q[mini(2,i+1)]
			var lv:=regional_contact_v[maxi(0,i-1)];var rv:=regional_contact_v[mini(2,i+1)]
			var coupling:=28.*(left+right-2.*regional_contact_q[i])+1.8*(lv+rv-2.*regional_contact_v[i])
			var z:=.31 if not reduced else .91
			vnext[i]+=(-freq[i]*freq[i]*regional_contact_q[i]-2.*z*freq[i]*regional_contact_v[i]+coupling)*h
		regional_contact_v=vnext;regional_contact_q+=regional_contact_v*h
	var low:=.17 if reduced else 1.
	for i in range(3):
		contact_regions[i]=clampf(regional_contact_q[i],0.,1.)*low if use_soft else 0.
		rebound_regions[i]=clampf(-regional_contact_q[i],0.,.48)*low if use_soft else 0.
	soft_contact=maxf(contact_regions.x,maxf(contact_regions.y,contact_regions.z))
	contact_rebound=maxf(rebound_regions.x,maxf(rebound_regions.y,rebound_regions.z))
	support_stage="abdomen-loaded" if soft_contact>.09 else "rebound-supported" if contact_rebound>.025 else "surface-support"
	update_attachment_shifts();update_contact_tail(dt)
	if pose_weight>.001:tail_lag+=contact_pose_tail*pose_weight
	# If a real earlier deformed surface touched, continue its short blend
	# with actual surface support, not a sudden snap to nominal root floor.
	if early_surface_pose:
		var m:=surface_gap_measure()
		if m.gap<0.:
			position.y-=m.gap;support_floor_local=support_base_y+floor_y-position.y;update_attachment_shifts()
			surface_gap_measure()
	else:
		# Registered rest belly vertex remains grounded by exact contact warp
		# (height above support plane is zero). Early-pose path checked above.
		contact_support_sample()
	if contact_age>=timing_duration():
		soft_contact=0.;contact_rebound=0.;contact_q=0.;contact_v=0.
		regional_contact_q=Vector3.ZERO;regional_contact_v=Vector3.ZERO
		contact_regions=Vector3.ZERO;rebound_regions=Vector3.ZERO
		contact_tail_q=Vector3.ZERO;contact_tail_v=Vector3.ZERO;tail_lag=Vector3.ZERO
		position=release_end;live=rest.duplicate();warp_pin=Vector3.ZERO
		support_floor_local=support_base_y;update_attachment_shifts();surface_gap_measure()
		mode="idle";held_hit={};support_stage="settled"
func advance(dt:float)->void:
	if dt<=0. or not is_finite(dt):return
	if dt>.021:
		var remaining:=dt
		while remaining>.000001:
			var h:=minf(.02,remaining)
			advance(h);remaining-=h
		return
	var before:=position
	if mode=="drag":
		var h:=move_toward(position.y,floor_y+.88,dt*4.2)
		var root_target:Variant=root_to_pointer(pointer_cam,target_pixel,h)
		if root_target!=null:position=root_target
		drag_world_velocity=(position-before)/dt
		shared_hand_velocity=shared_hand_velocity.lerp(drag_world_velocity.limit_length(12.),1.-exp(-dt*23.))
		var scale:=smoothstep(floor_y+.23,floor_y+.83,h)
		support_stage="suspended" if h>floor_y+.30 else "lifting"
		update_curve(dt,true,scale)
	elif mode=="settle":
		# Legal release has no hover stage. Gravity starts on the first step,
		# while the separate horizontal registration converges in parallel.
		var gap_before:=actual_bottom_gap;var old_v:=fall_velocity
		release_age+=dt;fall_velocity=old_v-DROP_GRAVITY*dt
		var xy:=registration_at(release_age)
		position=Vector3(xy.x,before.y+old_v*dt-.5*DROP_GRAVITY*dt*dt,xy.y)
		support_stage="gravity-approach"
		support_floor_local=support_base_y+floor_y-position.y
		var amplitude:=1.-smoothstep(.22,.82,release_age)
		update_curve(dt,false,amplitude)
		var measure:=surface_gap_measure()
		if measure.gap<=.0000005 and fall_velocity<0.:
			enter_surface_contact(dt,gap_before,measure,old_v)
	elif mode=="return":
		# Cancellation and illegal returns retain the original independent
		# safe scripted recovery, never receive accepted impact energy.
		release_age+=dt
		var u:=clampf(release_age/.76,0.,1.)
		support_stage="returning"
		if u<.69:
			var f:=smoothstep(0.,.69,u)
			position=release_start.lerp(Vector3(release_end.x,floor_y+.88,release_end.z),f)
		else:
			position=Vector3(release_end.x,lerpf(floor_y+.88,floor_y,smoothstep(.69,1.,u)),release_end.z)
		var amplitude:=1.-smoothstep(.22,.82,release_age)
		update_curve(dt,false,amplitude)
		if u>=1.:
			position=release_end;live=rest.duplicate();warp_pin=Vector3.ZERO;tail_lag=Vector3.ZERO;displayed_bend_angles.fill(0.)
			support_floor_local=support_base_y;update_attachment_shifts();mode="idle";support_stage="returned-rest";held_hit={}
	elif mode=="contact":advance_contact(dt)
	support_floor_local=support_base_y+floor_y-position.y
	apply_materials();prior_root=position

func trace()->Dictionary:
	var attachment_trace:Array=[]
	for a in attachment_shifts:attachment_trace.append([a.x,a.y,a.z])
	var deltas:Array=[]
	var lengths:Array=[]
	var bends:Array=[]
	var sag_min:=0.;var sag_max:=0.
	for i in range(N):
		var q:=live[i]-rest[i]-warp_pin
		deltas.append([q.x,q.y,q.z]);sag_min=minf(sag_min,q.y);sag_max=maxf(sag_max,q.y)
		if i<N-1:lengths.append(live[i].distance_to(live[i+1])/rest[i].distance_to(rest[i+1]))
		if i>0 and i<N-1:
			var rest_angle:float=(rest[i]-rest[i-1]).angle_to(rest[i+1]-rest[i])
			var live_angle:float=(live[i]-live[i-1]).angle_to(live[i+1]-live[i])
			bends.append(rad_to_deg(live_angle-rest_angle))
	var gaps:Dictionary={}
	for key in support_probes:
		var p:Dictionary=support_probes[key]
		var q:=deform_vertex(p.p,p.uv,p.kind)
		gaps[key]=q.y-support_floor_local
	var squash_m:=0.
	if not body_peak_probe.is_empty():
		var pp:=body_peak_probe
		var q:=deform_vertex(pp.p,pp.uv,pp.kind)
		var no_contact:Vector3=curve(live,pp.uv.x)+section_frame(live,pp.uv.x)*(section_frame(rest,pp.uv.x).transposed()*(pp.p-curve(rest,pp.uv.x)))-warp_pin
		squash_m=no_contact.y-q.y
	return {"root":[position.x,position.y,position.z],"mode":mode,"held_t":held_t,
		"held_grab":[held_local.x,held_local.y,held_local.z],"anchor_error_m":anchor_error,
		"slice_delta_m":deltas,"segment_length_ratios":lengths,"intrinsic_turn_delta_degrees":bends,
		"vertical_material_range_m":sag_max-sag_min,"lowest_slice_delta_m":sag_min,"highest_slice_delta_m":sag_max,
		"tail_lag":[tail_lag.x,tail_lag.y,tail_lag.z],"contact_depth":soft_contact,"contact_rebound":contact_rebound,
		"support":support_stage,"first_support_age":first_support_age,
		"release_initial_height_m":release_initial_height,"release_initial_surface_gap_m":release_initial_surface_gap,"release_vertical_velocity_m_s":release_vertical_velocity,"release_measured_vertical_velocity_m_s":release_measured_vertical_velocity,"fall_vertical_speed_m_s":fall_velocity,"impact_normal_speed_m_s":impact_normal_speed,"impact_root_speed_m_s":impact_root_speed,"first_support_group":first_support_group,"first_support_mesh":first_support_mesh,"first_support_point":[first_support_point.x,first_support_point.y,first_support_point.z],"actual_bottom_gap_m":actual_bottom_gap,"support_measurement":surface_support_method,"impact_correction_m":impact_correction_m,"horizontal_alignment_duration_s":align_duration,"release_horizontal_velocity_m_s":[align_start_velocity.x,align_start_velocity.y],
		"timing_profile":timing_profile,"timing_parameters":timing_parameters(),"displayed_bend_angles_rad":Array(displayed_bend_angles),"contact_tail_q":[contact_tail_q.x,contact_tail_q.y,contact_tail_q.z],"tail_unload_triggered":tail_unload_triggered,"tail_unload_trigger_age":tail_unload_trigger_age,"tail_hip_charge":tail_hip_charge,"tail_transfer_signal":tail_transfer_signal,"release_tail_impulse":[release_tail_impulse.x,release_tail_impulse.y,release_tail_impulse.z],"bend_angles_rad":Array(bend_angles),"bend_velocities_rad_s":Array(bend_velocities),"contact_regions":[contact_regions.x,contact_regions.y,contact_regions.z],"rebound_regions":[rebound_regions.x,rebound_regions.y,rebound_regions.z],"release_angular_energy":[release_region_energy.x,release_region_energy.y,release_region_energy.z],"attachment_shifts":attachment_trace,"tail_shift":[tail_shift.x,tail_shift.y,tail_shift.z],
		"physics_time_since_release":release_age if mode!="drag" and release_status!="idle" else -1.,
		"support_plane_local_y":support_floor_local,"original_minimum_surface_local_y":support_base_y,
		"sampled_surface_gaps_m":gaps,"upper_abdomen_contact_displacement_m":squash_m,"impact_drive":impact_drive,
		"release_status":release_status,"drop_candidate":last_drop_candidate,"occupied":occupied,"occupied_mask":occupied_mask,"goal_mask":goal_mask}

