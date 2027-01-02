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
func set_registration(yaw:float,offset:Vector2)->void:
	rotation.y=yaw;registered_offset=offset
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
	# The visible root is flattened; high-frequency features stay physical
	# geometry with their original materials, no reference-derived texture.
	visual_root=Node3D.new();visual_root.name="SectionTransportedOriginalMeshes";add_child(visual_root)
	for n in nodes:build_part(n)
	node_count=nodes.size()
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
	var up:=tangent.cross(side)
	return Basis(side,up,tangent)
func deform_vertex(v:Vector3,u:Vector2,part_kind:int,include_pin:bool=true)->Vector3:
	var old:=curve(rest,u.x);var now:=curve(live,u.x)
	var a:=section_frame(rest,u.x);var b:=section_frame(live,u.x)
	var displacement:=v-old
	var q:=now+b*(a.transposed()*displacement)
	if include_pin:q-=warp_pin
	if part_kind==2:q+=tail_lag*u.y*u.y
	elif part_kind==3:q+=tail_lag*(.13*u.y*u.y)
	if part_kind==0 and (soft_contact>0. or contact_rebound>0.):
		var body:=smoothstep(.06,.28,u.x)*(1.-.65*smoothstep(.82,1.,u.x))
		var h:=maxf(0.,q.y-support_floor_local)
		q.y=support_floor_local+h*(1.-.36*body*soft_contact+.26*body*contact_rebound)
		var lateral:=displacement.dot(a.x)
		var spread:=clampf(lateral*.08*body*soft_contact,-.015,.015)
		var flat_side:=Vector2(b.x.x,b.x.z).normalized()
		q.x+=flat_side.x*spread;q.z+=flat_side.y*spread
	return q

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

func build_part(n:MeshInstance3D)->void:
	var group:=cluster(str(n.name))
	var mode_kind:=0
	if group=="head" or group.begins_with("paw:"):mode_kind=1
	elif group=="tail":mode_kind=2
	elif group=="ear":mode_kind=3
	var rigid_t:float=groups.get(group,{}).get("t",0.)
	if group=="ear":rigid_t=groups.head.t
	if group=="tail":rigid_t=1.
	var part_mesh:=ArrayMesh.new()
	var tf:=global_transform.affine_inverse()*n.global_transform
	var normal_tf:=tf.basis.inverse().transposed()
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
			if mode_kind==2:weight=clampf(p.distance_to(tail_root)/maxf(.001,mx),0.,1.)
			if mode_kind==3:weight=clampf((mx-p.z)/maxf(.001,mx-mn),0.,1.)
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
	live=rest.duplicate()
	warp_pin=Vector3.ZERO;tail_lag=Vector3.ZERO
	masses=PackedVector3Array();velocities=PackedVector3Array();last_targets=PackedVector3Array()
	for p in rest:
		var w:=global_transform*p
		masses.append(w);last_targets.append(w);velocities.append(Vector3.ZERO)
	tail_world=global_transform*rest[-1];tail_target_prev=tail_world;tail_v=Vector3.ZERO
	soft_contact=0.;contact_rebound=0.;contact_q=0.;contact_v=0.;contact_age=1.;approach_speed=0.
	support_floor_local=support_base_y;support_stage="rest";first_support_age=-1.;impact_drive=0.
func apply_materials()->void:
	for material in materials:
		material.set_shader_parameter("rest_path",rest)
		material.set_shader_parameter("live_path",live)
		material.set_shader_parameter("grip_pin",warp_pin)
		material.set_shader_parameter("free_tail",tail_lag)
		material.set_shader_parameter("soft_contact",soft_contact)
		material.set_shader_parameter("contact_rebound",contact_rebound)
		material.set_shader_parameter("support_floor_local",support_floor_local)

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
	if mode!="idle":return false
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
	if accepted:occupied_mask|=goal_mask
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
func update_curve(dt:float,anchored:bool,amplitude:float)->void:
	if not use_soft:
		live=rest.duplicate();warp_pin=Vector3.ZERO;tail_lag=Vector3.ZERO
		anchor_error=0.;return
	# Nine independent world-position material masses, graded by actual triangle
	# grip parameter. Gravity acts more strongly at the unsupported sections.
	# All deformed path points (not the root) can lag in X, Y and Z.
	var inv:=global_transform.affine_inverse()
	var low:=.17 if reduced else 1.
	var clearing:=maxf(0.,position.y-floor_y)
	var gravity_envelope:=smoothstep(.06,.65,clearing)
	for i in range(N):
		var distance:=absf(float(i)/(N-1)-held_t)
		var k:=clampf(distance/maxf(.20,maxf(held_t,1.-held_t)),0.,1.)
		var soft_distance:=pow(k,.66)
		var drape:float=(.48 if kind=="black" else .39)*pow(smoothstep(.04,1.,k),1.12)
		var target:=global_transform*rest[i]-Vector3.UP*drape*gravity_envelope
		var f:=follow_point(masses[i],velocities[i],last_targets[i],target,lerpf(36.,8.8,soft_distance),lerpf(.96,.45,soft_distance),dt)
		masses[i]=f[0];velocities[i]=f[1];last_targets[i]=target
		var raw:=inv*masses[i]-rest[i]
		var xy:=Vector2(raw.x,raw.z)
		var horizontal_cap:float=(.74 if kind=="black" else .59)*(.08+.92*soft_distance)
		var d:=xy.length()
		if d>.000001:xy*=horizontal_cap*tanh(d/maxf(.001,horizontal_cap))/d
		var ycap:float=(.51 if kind=="black" else .44)*(.065+.935*k)
		var y:=clampf(raw.y,-ycap,ycap*.38)
		live[i]=rest[i]+Vector3(xy.x,y,xy.y)*amplitude*low
	# A shallow smoothing of displacements, never of the original anatomy,
	# keeps local curvature continuously transmitted over the real belly.
	for pass_id in range(2):
		var prev:=live.duplicate()
		for i in range(1,N-1):
			var middle:Vector3=prev[i]-rest[i]
			var side_mean:Vector3=((prev[i-1]-rest[i-1])+(prev[i+1]-rest[i+1]))*.5
			var blend:=.12+.07*absf(float(i)/(N-1)-held_t)
			live[i]=rest[i]+middle.lerp(side_mean,blend)
	# Elastic longitudinal bounds protect arc thickness without scaling faces.
	# More constraint sweeps than R7: shape may bend, not shear or self-fold.
	for pass_id in range(9):
		for ii in range(N-1):
			var i:=ii if pass_id%2==0 else N-2-ii
			var edge:=live[i+1]-live[i];var rest_len:=rest[i+1].distance_to(rest[i])
			var length:=edge.length()
			if length<.00001:continue
			var clamped:=clampf(length,rest_len*.84,rest_len*1.18)
			if absf(clamped-length)>.00001:
				var change:=edge*((length-clamped)/length)
				var wa:=.10+.90*absf(float(i)/(N-1)-held_t)
				var wb:=.10+.90*absf(float(i+1)/(N-1)-held_t)
				live[i]+=change*wa/(wa+wb)
				live[i+1]-=change*wb/(wa+wb)
	# The rump follows its trunk frame; free tail carries its own damped,
	# LIMITED local residual. The belly remains the main visible motion.
	var tail_target:=global_transform*rest[-1]-Vector3.UP*(.08*gravity_envelope)
	var tail:=follow_point(tail_world,tail_v,tail_target_prev,tail_target,11.5,.7,dt)
	tail_world=tail[0];tail_v=tail[1];tail_target_prev=tail_target
	var tlag:=inv*tail_world-rest[-1]
	tlag=Vector3(tlag.x*.55,clampf(tlag.y,-.10,.07),tlag.z*.55)
	tail_lag=tlag.limit_length(.17 if kind=="black" else .13)*amplitude*low
	# Exact barycentric material pin, same 3D transport/contact math as GPU.
	if anchored and not held_hit.is_empty():
		var tri:PackedVector3Array=held_hit.verts;var uv:PackedVector2Array=held_hit.uv;var w:Vector3=held_hit.weights
		var part_kind:int=held_hit.kind
		var warped:=deform_vertex(tri[0],uv[0],part_kind,false)*w.x+deform_vertex(tri[1],uv[1],part_kind,false)*w.y+deform_vertex(tri[2],uv[2],part_kind,false)*w.z
		warp_pin=warped-held_local
		var exact:=deform_vertex(tri[0],uv[0],part_kind,true)*w.x+deform_vertex(tri[1],uv[1],part_kind,true)*w.y+deform_vertex(tri[2],uv[2],part_kind,true)*w.z
		anchor_error=exact.distance_to(held_local)
	else:
		warp_pin*=exp(-dt*16.)
		if amplitude<.001:warp_pin=Vector3.ZERO
	# Conservative near-floor envelope preventing any tilted rigid cluster
	# from crossing the board during the descent; all mesh vertices sampled
	# independently in QA. The airborne full-amplitude path is untouched.
	if not anchored and clearing<.64:
		var fade:=smoothstep(.015,.64,clearing)
		for i in range(N):live[i]=rest[i].lerp(live[i],fade)
		tail_lag*=fade;warp_pin*=fade

func advance(dt:float)->void:
	if dt<=0. or not is_finite(dt):return
	dt=minf(dt,.06)
	var before:=position
	if mode=="drag":
		var h:=move_toward(position.y,floor_y+.88,dt*4.2)
		var root_target:Variant=root_to_pointer(pointer_cam,target_pixel,h)
		if root_target!=null:position=root_target
		var scale:=smoothstep(floor_y+.23,floor_y+.83,h)
		support_stage="suspended" if h>floor_y+.30 else "lifting"
		update_curve(dt,true,scale)
	elif mode=="settle" or mode=="return":
		release_age+=dt
		var u:=clampf(release_age/.76,0.,1.)
		var accepted:=release_status=="accepted"
		support_stage="approach" if accepted else "returning"
		if u<.69:
			var f:=smoothstep(0.,.69,u)
			position=release_start.lerp(Vector3(release_end.x,floor_y+.88,release_end.z),f)
		else:
			position=Vector3(release_end.x,lerpf(floor_y+.88,floor_y,smoothstep(.69,1.,u)),release_end.z)
		# Hold sufficient draped volume through the free descent, but fit the
		# immutable slot exactly before contact. Cancellation never claims
		# a loaded touchdown. It simply returns to the saved pose.
		var amplitude:=1.-smoothstep(.18,.76,release_age)
		update_curve(dt,false,amplitude)
		var descent:=maxf(0.,(before.y-position.y)/dt)
		if position.y<floor_y+.62:approach_speed=maxf(approach_speed*exp(-dt*1.6),descent)
		if u>=1.:
			position=release_end
			live=rest.duplicate();warp_pin=Vector3.ZERO;tail_lag=Vector3.ZERO
			support_floor_local=support_base_y
			if accepted:
				mode="contact";support_stage="surface-support"
				first_support_age=release_age;contact_age=0.;contact_q=0.
				impact_drive=minf(24.,approach_speed*4.7)
				contact_v=impact_drive if use_soft else 0.
				contact_frames.append({"impact":approach_speed,"first_support_age":first_support_age,"source":"accepted drop"})
			else:
				mode="idle";support_stage="returned-rest";held_hit={}
	elif mode=="contact":
		release_age+=dt;contact_age+=dt
		var n:=maxi(1,ceili(dt/.0035));var h:=dt/n
		# Zero horizontal centreline motion now: the original contact surface and head/palm clusters
		# retain registered pose; local abdomen transfer deforms against the floor.
		# A lightly damped spring gives one visible negative response then
		# smaller follow-up compression, without lifting the root or paw clusters.
		for k in range(n):
			contact_v+=(-17.5*17.5*contact_q-2.*(.27 if not reduced else .88)*17.5*contact_v)*h
			contact_q+=contact_v*h
		soft_contact=clampf(contact_q,0.,1.)*(.17 if reduced else 1.) if use_soft else 0.
		contact_rebound=clampf(-contact_q,0.,.48)*(.17 if reduced else 1.) if use_soft else 0.
		support_stage="abdomen-loaded" if soft_contact>.09 else "rebound-supported" if contact_rebound>.025 else "surface-support"
		if contact_age>=.93:
			soft_contact=0.;contact_rebound=0.;contact_q=0.;contact_v=0.
			mode="idle";held_hit={};support_stage="settled"
	support_floor_local=support_base_y+floor_y-position.y
	apply_materials()
	prior_root=position

func trace()->Dictionary:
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
		"physics_time_since_release":release_age if mode!="drag" and release_status!="idle" else -1.,
		"support_plane_local_y":support_floor_local,"original_minimum_surface_local_y":support_base_y,
		"sampled_surface_gaps_m":gaps,"upper_abdomen_contact_displacement_m":squash_m,"impact_drive":impact_drive,
		"release_status":release_status,"drop_candidate":last_drop_candidate,"occupied":occupied,"occupied_mask":occupied_mask,"goal_mask":goal_mask}

