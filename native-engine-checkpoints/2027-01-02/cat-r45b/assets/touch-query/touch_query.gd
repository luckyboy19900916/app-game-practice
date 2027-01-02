extends RefCounted
## Exact current material ray, same original whole-cat nearest ordering.
## Host: setup(self) after cast setup. invalidate() after every pose/root
## mutation and BEFORE an event query following a geometry restoration.
## Frame change, actual camera ray, and the imported rig skin revision are
## additionally guarded. The returned dictionary is a read-only witness;
## original skin grip payload is retained, adult node is a real MeshInstance.
const BLOCK:=48
const PADDING:=.000025
const TAIL_SHADER:="res://assets/story/rest-tail.gdshader"
var game
var topology:Dictionary={}
var current:Dictionary={}
var ray_answers:Dictionary={}
var process_frame:=-1
var revision:=0
var skin_epoch:=-1
var skin_xf:=Transform3D.IDENTITY
var prewarm_ms:=0.
var counts:Dictionary={}
var last_ms:=0.
func setup(host)->bool:
	game=host
	if game==null or game.cast==null:return false
	var t:=Time.get_ticks_usec()
	for i in 4:
		var reg:Node3D=game.cast.physics_visual_root(i)
		if reg==null:continue
		for n in reg.find_children("*","MeshInstance3D",true,false):
			var mi:=n as MeshInstance3D
			if mi==null or mi.mesh==null:continue
			_topology(mi.mesh)
			# Existing native morph mesh may be inactive at startup. Build
			# immutable connectivity now, never a guessed or cached pose.
			if mi.has_meta("afternoon_native_binding"):
				var meta:Variant=mi.get_meta("afternoon_native_binding")
				if meta is Dictionary and meta.get("native_mesh") is Mesh:_topology(meta.native_mesh)
	# Current source cast tag may differ from the generic metadata key.
	for a in game.cast._actors:
		for part in a.get("afternoon_parts",[]):
			if part is Dictionary and part.get("native_mesh") is Mesh:_topology(part.native_mesh)
	prewarm_ms=(Time.get_ticks_usec()-t)/1000.
	invalidate()
	return true
func invalidate()->void:
	revision+=1;current.clear();ray_answers.clear()
func _ensure_state()->void:
	var f:=Engine.get_process_frames()
	if process_frame!=f:process_frame=f;invalidate()
	var rig=game.cast.kit_rig
	if rig!=null and rig.ready:
		var sx:Transform3D=rig.skin.global_transform
		if skin_epoch!=rig.serial or skin_xf!=sx:
			skin_epoch=rig.serial;skin_xf=sx;invalidate()

func _bounds(v:PackedVector3Array,ids:PackedInt32Array,from:int,to:int)->AABB:
	var bl:=v[ids[from]];var bu:=bl
	for j in range(from+1,to):
		var p:=v[ids[j]];bl=bl.min(p);bu=bu.max(p)
	return AABB(bl,bu-bl).grow(PADDING)
func _blocks(v:PackedVector3Array,ix:PackedInt32Array)->Dictionary:
	var group_ids:=PackedInt32Array();var cuts:=PackedInt32Array([0])
	var static_bounds:Array[AABB]=[]
	for j in range(0,ix.size(),BLOCK*3):
		var q:=mini(j+BLOCK*3,ix.size())
		var known:Dictionary={}
		for k in range(j,q):
			var vi:=ix[k]
			if not known.has(vi):known[vi]=true;group_ids.append(vi)
		cuts.append(group_ids.size())
		static_bounds.append(_bounds(v,group_ids,cuts[-2],cuts[-1]))
	return {"ix":ix,"v":v,"group_ids":group_ids,"cuts":cuts,"bounds":static_bounds}
func _topology(mesh:Mesh)->Dictionary:
	var key:=mesh.get_instance_id()
	if topology.has(key):return topology[key]
	var surfaces:Array=[]
	var ordered:=PackedVector3Array();var legacy_surface:=PackedInt32Array()
	var legacy_triangle:=PackedInt32Array()
	for s in mesh.get_surface_count():
		var ar:=mesh.surface_get_arrays(s)
		var v:PackedVector3Array=ar[Mesh.ARRAY_VERTEX]
		var ix:PackedInt32Array=ar[Mesh.ARRAY_INDEX] if ar[Mesh.ARRAY_INDEX]!=null else PackedInt32Array()
		if ix.is_empty():
			ix.resize(v.size())
			for j in v.size():ix[j]=j
		if mesh.surface_get_primitive_type(s)!=Mesh.PRIMITIVE_TRIANGLES or ix.size()%3!=0:
			surfaces.append({});continue
		var row:=_blocks(v,ix)
		row.legacy_base=legacy_surface.size()
		for j in range(0,ix.size(),3):
			ordered.append(v[ix[j]]);ordered.append(v[ix[j+1]]);ordered.append(v[ix[j+2]])
			legacy_surface.append(s);legacy_triangle.append(int(j/3))
		surfaces.append(row)
	var faces:=mesh.get_faces()
	# TriangleMesh.get_faces snaps positions onto a 0.0001-local-unit grid.
	# This proves same original source order, not exact position equality
	# (the rendering uses the raw source indices/vertices). Keep actual
	# source vertices; never substitute the snapped query geometry.
	var old_order_aligned:=ordered.size()==faces.size()
	var max_snap:=0.
	if old_order_aligned:
		for j in ordered.size():
			var delta:=ordered[j].distance_to(faces[j]);max_snap=maxf(max_snap,delta)
			if delta>.00009:old_order_aligned=false
	var result={"mesh":mesh,"surfaces":surfaces,"old_order_aligned":old_order_aligned,"max_old_snap_local":max_snap}
	topology[key]=result
	return result
func _pose(mi:MeshInstance3D,top:Dictionary,portrait:bool)->Dictionary:
	var key:=mi.get_instance_id()
	if current.has(key):return current[key]
	var rows:Array=[];var got:=false
	for si in mi.mesh.get_surface_count():
		var meta:Dictionary=top.surfaces[si]
		if meta.is_empty():rows.append({});continue
		var v:=PackedVector3Array()
		if portrait and game.cast.has_method("afternoon_body_vertices"):v=game.cast.afternoon_body_vertices(mi,si)
		if v.is_empty() and si==0 and game.cast.has_method("story_lid_surface_vertices"):v=game.cast.story_lid_surface_vertices(mi)
		var material:=mi.get_active_material(si)
		# The old fixture mainly uses native weighted tails. For an actual
		# legacy rest-tail shader, reconstruct exactly its vertex code.
		if v.is_empty() and material is ShaderMaterial and material.shader.resource_path==TAIL_SHADER:
			var delta:Variant=material.get_shader_parameter("tip_delta")
			if delta is Vector3 and Vector3(delta)!=Vector3.ZERO:
				v=meta.v.duplicate()
				var uv:PackedVector2Array=mi.mesh.surface_get_arrays(si)[Mesh.ARRAY_TEX_UV2]
				for j in v.size():v[j]+=Vector3(delta)*uv[j].x
		if v.is_empty():rows.append({});continue
		got=true
		var posed:Array[AABB]=[]
		var ids:PackedInt32Array=meta.group_ids;var cuts:PackedInt32Array=meta.cuts
		for k in range(cuts.size()-1):posed.append(_bounds(v,ids,cuts[k],cuts[k+1]))
		rows.append({"v":v,"bounds":posed})
	var data={"dynamic":got,"rows":rows}
	current[key]=data
	return data
func _hit_fields(cat:int,node:MeshInstance3D,s:int,triangle:int,local_triangle:int,ix:Vector3i,q:Vector3,a:Vector3,b:Vector3,c:Vector3,tf:Transform3D)->Dictionary:
	var ab:=b-a;var ac:=c-a;var ap:=q-a
	var uu:=ab.dot(ab);var vv:=ac.dot(ac);var uv:=ab.dot(ac)
	var den:=uu*vv-uv*uv
	var w:=Vector3(1.,0.,0.)
	if absf(den)>1.e-18:
		w.y=(vv*ap.dot(ab)-uv*ap.dot(ac))/den;w.z=(uu*ap.dot(ac)-uv*ap.dot(ab))/den;w.x=1.-w.y-w.z
	var normal:Vector3=((tf.basis*ab).cross(tf.basis*ac)).normalized()
	return {"cat":cat,"node":node,"part":String(node.name),"surface":s,"triangle":triangle,"surface_triangle":local_triangle,"indices":ix,"world":tf*q,"local":q,"source_local":q,"bary":w,"weights":w,"normal":normal,"posed_verts":PackedVector3Array([a,b,c]),"method":"actual current rendered triangle"}
func _scan(cat:int,mi:MeshInstance3D,si:int,meta:Dictionary,v:PackedVector3Array,bs:Array,tf:Transform3D,o:Vector3,ro:Vector3,rd:Vector3,nearest:float,legacy:bool)->Dictionary:
	var best:=nearest;var hit:Dictionary={}
	var ix:PackedInt32Array=meta.ix
	for bi in bs.size():
		var box:AABB=bs[bi]
		var entry:Variant=box.intersects_ray(ro,rd)
		if not entry is Vector3:continue
		if not box.has_point(ro) and o.distance_to(tf*Vector3(entry))>best+.00005:continue
		counts.blocks=int(counts.get("blocks",0))+1
		for j in range(bi*BLOCK*3,mini((bi+1)*BLOCK*3,ix.size()),3):
			# Original index stream is kept in the original occurrence order
			# even if equal-distance overlapping faces share a vertex.
			var ia:=ix[j];var ib:=ix[j+1];var ic:=ix[j+2]
			var a:=v[ia];var b:=v[ib];var c:=v[ic]
			var q:Variant=Geometry3D.ray_intersects_triangle(ro,rd,a,b,c)
			if q is Vector3:
				var dst:=o.distance_to(tf*Vector3(q))
				if dst<best:
					best=dst;var tr:=int(j/3)
					var legacy_tr:=tr+int(meta.get("legacy_base",0)) if legacy else tr
					hit=_hit_fields(cat,mi,si,legacy_tr,tr,Vector3i(ia,ib,ic),q,a,b,c,tf)
					if Vector3(hit.normal).dot(tf.basis*rd)>0.:hit.normal=-Vector3(hit.normal)
					var source:PackedVector3Array=meta.v;var bary:Vector3=hit.bary
					hit.source_verts=PackedVector3Array([source[ia],source[ib],source[ic]])
					hit.source_local=source[ia]*bary.x+source[ib]*bary.y+source[ic]*bary.z
	return hit
func _kit_detail(rig,hit:Dictionary,ray_direction:Vector3)->Dictionary:
	if hit.is_empty():return {}
	hit=hit.duplicate();hit.cat=4;hit.node=rig.skin;hit.surface=0;hit.surface_triangle=hit.triangle
	var at:=int(hit.triangle)*3
	var ids:=Vector3i(rig.indices[at],rig.indices[at+1],rig.indices[at+2]);hit.indices=ids
	var a:Vector3=rig.vertex_at(ids.x);var b:Vector3=rig.vertex_at(ids.y);var c:Vector3=rig.vertex_at(ids.z)
	var tf:Transform3D=rig.skin.global_transform
	hit.normal=((tf.basis*(b-a)).cross(tf.basis*(c-a))).normalized()
	if Vector3(hit.normal).dot(ray_direction)>0.:hit.normal=-Vector3(hit.normal)
	hit.bary=hit.weights;hit.posed_verts=PackedVector3Array([a,b,c]);hit.method="actual current imported LBS triangle"
	return hit
func _adapter_detail(cat:int,adapter,hit:Dictionary)->Dictionary:
	if hit.is_empty():return {}
	hit=hit.duplicate();hit.cat=cat;hit.bary=hit.weights;hit.triangle=hit.triangle_id
	# This is the pre-existing hidden authored-registration binding path.
	# Retain original grip semantics outside the visible quiet portrait.
	var p:Dictionary=adapter.binding.source_parts[int(hit.part_index)]
	var idx:PackedInt32Array=p.indices;var at:=int(hit.triangle)*3
	hit.indices=Vector3i(idx[at],idx[at+1],idx[at+2]);hit.surface=int(p.get("surface",-1))
	var vv:PackedVector3Array=hit.verts;var tf:Transform3D=adapter.registered_root.global_transform
	hit.normal=((tf.basis*(vv[1]-vv[0])).cross(tf.basis*(vv[2]-vv[0]))).normalized()
	hit.method="original registered mesh triangle"
	return hit
func resolve(pixel:Vector2,force:bool=false)->Dictionary:
	if game==null or game.camera==null:return {}
	_ensure_state()
	if force:invalidate()
	var t:=Time.get_ticks_usec()
	var o:Vector3=game.camera.project_ray_origin(pixel);var d:Vector3=game.camera.project_ray_normal(pixel).normalized()
	if not force and ray_answers.has(pixel):
		var saved:Dictionary=ray_answers[pixel]
		if saved.o==o and saved.d==d:
			last_ms=(Time.get_ticks_usec()-t)/1000.;return saved.hit.duplicate()
	counts={"blocks":0,"cache":0,"kit_ms":0.}
	var nearest:=INF;var out:Dictionary={}
	var portrait:bool=game._portrait_visible()
	for i in range(5):
		if not game.motion.visible_cats[i] or not game.motion.placed[i]:continue
		var rig=game.cast.kit_rig
		if i==4 and rig!=null and rig.ready:
			# The official current-skin BVH is still the exact chooser.
			var ktime:=Time.get_ticks_usec();var real:Dictionary=rig.ray_pick(o,d);counts.kit_ms=(Time.get_ticks_usec()-ktime)/1000.
			if not real.is_empty():
				var dist:=o.distance_to(real.world)
				if dist<nearest:nearest=dist;out=_kit_detail(rig,real,d)
			continue
		var reg:Node3D=game.cast.physics_visual_root(i)
		if not reg.visible:
			var adapter=game.room_kinetics.adapters[i]
			var ah:Dictionary=adapter.ray_pick(o,d)
			if not ah.is_empty() and o.distance_to(ah.world)<nearest:
				nearest=o.distance_to(ah.world);out=_adapter_detail(i,adapter,ah)
			continue
		for n in reg.find_children("*","MeshInstance3D",true,false):
			var mi:=n as MeshInstance3D
			if mi==null or mi.mesh==null or not mi.is_visible_in_tree():continue
			var tf:=mi.global_transform
			var box:=(tf*mi.get_aabb()).grow(.26)
			var broad:Variant=box.intersects_ray(o,d)
			if broad==null:continue
			# Original broad bound is NOT assumed to enclose all current
			# deformation tightly enough for occlusion rejection. Only actual
			# per-block current vertices are used for nearest-distance pruning.
			var inv:=tf.affine_inverse();var ro:=inv*o;var rd:=(inv.basis*d).normalized()
			var top:=_topology(mi.mesh);var posed:=_pose(mi,top,portrait)
			var h:Dictionary={}
			if posed.dynamic:
				for si in posed.rows.size():
					var row:Dictionary=posed.rows[si]
					if row.is_empty():continue
					h=_scan(i,mi,si,top.surfaces[si],row.v,row.bounds,tf,o,ro,rd,nearest,false)
					if not h.is_empty():nearest=o.distance_to(h.world);out=h
			elif mi.get_aabb().intersects_ray(ro,rd)!=null:
				for si in top.surfaces.size():
					var mm:Dictionary=top.surfaces[si]
					if mm.is_empty():continue
					h=_scan(i,mi,si,mm,mm.v,mm.bounds,tf,o,ro,rd,nearest,true)
					if not h.is_empty():nearest=o.distance_to(h.world);out=h
	ray_answers[pixel]={"o":o,"d":d,"hit":out}
	last_ms=(Time.get_ticks_usec()-t)/1000.
	return out.duplicate()
