extends RefCounted
## Real native imported geometry binding. Part-specific path_id lets the
## existing 9-station shader receive main or branch uniforms per material.
## A gameplay caller should keep grid/commit in one coordinator, not per rig.
const Profiles=preload("feline_profiles.gd")
const STATIONS:=9
var authored:Dictionary={}
var source_parts:Array[Dictionary]=[]
var groups:Dictionary={}
var paths:Array[Dictionary]=[]
var kind:=""
var source_sha:=""
var source_root:Node3D
var owner:Node3D
var source_materials:Array[Material]=[]
var errors:Array[String]=[]
func mesh_nodes(n:Node,out:Array[MeshInstance3D])->void:
	if n is MeshInstance3D and n.mesh!=null:out.append(n)
	for c in n.get_children():mesh_nodes(c,out)
func native_tf(n:Node3D)->Transform3D:return owner.global_transform.affine_inverse()*n.global_transform
func local_center(n:MeshInstance3D)->Vector3:return native_tf(n)*n.get_aabb().get_center()
func resample(rail:PackedVector3Array,count:int)->PackedVector3Array:
	var arc:=PackedFloat32Array([0.]);var out:=PackedVector3Array()
	for i in range(1,rail.size()):arc.append(arc[-1]+rail[i].distance_to(rail[i-1]))
	for i in range(count):
		var aim:float=float(i)/(count-1)*arc[-1]
		var j:=0
		while j<arc.size()-2 and arc[j+1]<aim:j+=1
		out.append(rail[j].lerp(rail[j+1],(aim-arc[j])/maxf(.000001,arc[j+1]-arc[j])))
	return out
func cubic_at(path:PackedVector3Array,t:float)->Vector3:
	var u:=clampf(t,0.,1.)*(path.size()-1);var i:=mini(floori(u),path.size()-2);var f:=u-i
	var a:=path[maxi(0,i-1)];var b:=path[i];var c:=path[i+1];var d:=path[mini(path.size()-1,i+2)]
	return .5*(2.*b+(-a+c)*f+(2.*a-5.*b+4.*c-d)*f*f+(-a+3.*b-3.*c+d)*f*f*f)
func rail_from_controls(control:Array,tf:Transform3D)->PackedVector3Array:
	var out:=PackedVector3Array()
	for i in range(control.size()-1):
		var a:Vector3=control[maxi(0,i-1)];var b:Vector3=control[i];var c:Vector3=control[i+1];var d:Vector3=control[mini(control.size()-1,i+2)]
		for k in range(18):
			var t:=float(k)/18.
			var p:Vector3=.5*(2.*b+(-a+c)*t+(2.*a-5.*b+4.*c-d)*t*t+(-a+3.*b-3.*c+d)*t*t*t)
			out.append(tf*p)
	out.append(tf*control[-1])
	return out
func get_arc(rail:PackedVector3Array)->PackedFloat32Array:
	var arc:=PackedFloat32Array([0.])
	for i in range(1,rail.size()):arc.append(arc[-1]+rail[i].distance_to(rail[i-1]))
	return arc
func make_path(control:Array,tf:Transform3D,label:String)->Dictionary:
	var dense:=rail_from_controls(control,tf)
	var rest:=resample(dense,STATIONS)
	var table:=PackedVector3Array()
	for i in range(193):table.append(cubic_at(rest,float(i)/192.))
	var arc:=get_arc(dense)
	return {"label":label,"authored_dense":dense,"arc_m":arc[-1],"rest_path":rest,"curve_table":table}
func nearest_t(p:Vector3,path_id:int)->float:
	var table:PackedVector3Array=paths[path_id].curve_table;var v:=Vector2(p.x,p.z);var best:=INF;var at:=0.
	for i in range(table.size()-1):
		var a:=Vector2(table[i].x,table[i].z);var b:=Vector2(table[i+1].x,table[i+1].z);var e:=b-a
		var u:=clampf((v-a).dot(e)/maxf(.00000001,e.length_squared()),0.,1.)
		var d:=v.distance_squared_to(a+e*u)
		if d<best:best=d;at=(i+u)/float(table.size()-1)
	return at
func nearest_arc(p:Vector3,rail:PackedVector3Array,arc:PackedFloat32Array,cap:float)->float:
	var best:=INF;var at:=0.
	for i in range(rail.size()-1):
		var e:=rail[i+1]-rail[i]
		var u:=clampf((p-rail[i]).dot(e)/maxf(1.e-9,e.length_squared()),0.,1.)
		var d:=p.distance_squared_to(rail[i]+e*u)
		if d<best:best=d;at=lerpf(arc[i],arc[i+1],u)
	if p.distance_to(rail[-1])<=cap+.006:return 1.
	return clampf(at/maxf(.001,arc[-1]),0.,1.)
func cluster(name:String,paw_prefixes:Array)->String:
	if name==Profiles.TAILS[kind]:return "tail"
	for paw in paw_prefixes:
		if name.begins_with(str(paw)+" "):return "paw:"+str(paw)
	if "ear cup" in name:return "ear"
	if name==Profiles.SKULLS[kind] or "whisker" in name or "cheek" in name or "muzzle" in name or "nose" in name or "mouth" in name or "eye surround" in name or "pupil" in name or "iris" in name or "catchlight" in name or "eyelid" in name or "upper lid" in name or "brow" in name or "forehead" in name:return "head"
	return "body"
func path_id_for(name:String,g:String)->int:
	if kind=="calico" and (name==Profiles.BRANCH_MESH or g=="paw:"+Profiles.BRANCH_PAW):return 1
	return 0
func bind(label:String,file:String,host:Node3D,verified_anchors:Dictionary={})->bool:
	kind=label;owner=host;source_sha=FileAccess.get_sha256(file)
	if kind not in Profiles.IDS or source_sha.to_lower()!=str(Profiles.SHA.get(kind,"")).to_lower():errors.append("source SHA mismatch: "+kind);return false
	var doc:=GLTFDocument.new();var st:=GLTFState.new()
	st.handle_binary_image=GLTFState.HANDLE_BINARY_EMBED_AS_UNCOMPRESSED
	if doc.append_from_file(file,st)!=OK:errors.append("native GLB read failed");return false
	source_root=doc.generate_scene(st) as Node3D
	if source_root==null:errors.append("native GLB invalid");return false
	owner.add_child(source_root)
	var meshes:Array[MeshInstance3D]=[];mesh_nodes(source_root,meshes)
	var names:Dictionary={};var paw_prefixes:Array=[]
	for m in meshes:
		var n:=str(m.name).to_lower()
		names[n]=m
		if n.ends_with(" palm"):paw_prefixes.append(n.trim_suffix(" palm"))
	paw_prefixes.sort()
	for token in [Profiles.TRUNKS[kind],Profiles.SKULLS[kind],Profiles.TAILS[kind]]:
		if not names.has(token):errors.append("missing anatomy "+token)
	if paw_prefixes.size()!=4:errors.append("expected four authored palm groups, got "+str(paw_prefixes))
	if not errors.is_empty():return false
	paths.append(make_path(Profiles.MAIN[kind],native_tf(names[Profiles.TRUNKS[kind]]),"main head/shoulder/abdomen/hip"))
	if kind=="calico":
		if not names.has(Profiles.BRANCH_MESH):errors.append("side foreleg absent");return false
		var path:=make_path(Profiles.CALICO_ARM,native_tf(names[Profiles.BRANCH_MESH]),"left shoulder/elbow/wrist branch")
		paths.append(path)
		paths[1]["parent_t"]=nearest_t(paths[1].rest_path[0],0)
		paths[1]["parent_path_id"]=0
		paths[1]["root_pivot"]=paths[1].rest_path[0]
	var tail_rail:=rail_from_controls(Profiles.TAIL[kind],native_tf(names[Profiles.TAILS[kind]]))
	var tail_arc:=get_arc(tail_rail)
	authored={"tail_rail":tail_rail,"tail_arc_m":tail_arc[-1],"tail_tip":tail_rail[-1],"tail_tip_radius":Profiles.TIP_RAD[kind],"source_mesh_count":meshes.size()}
	if verified_anchors.get("source_sha","").to_lower()==source_sha.to_lower():
		var ta:Dictionary=verified_anchors.get("tail_attachment",{})
		if ta.get("confirmed_surface_crossing",false):
			var pivot:=Vector3(ta.pivot[0],ta.pivot[1],ta.pivot[2])
			authored["tail_attachment_pivot"]=pivot;authored["tail_attachment_t"]=nearest_t(pivot,0);authored["tail_attachment_verified"]=true
		if kind=="calico":
			var ba:Dictionary=verified_anchors.get("branch_attachment",{})
			if ba.get("confirmed_surface_crossing",false):
				var pivot:=Vector3(ba.pivot[0],ba.pivot[1],ba.pivot[2])
				paths[1]["verified_parent_pivot"]=pivot;paths[1]["verified_parent_t"]=nearest_t(pivot,0);paths[1]["parent_verified"]=true
	var anchors:Dictionary={"head":names[Profiles.SKULLS[kind]]}
	for paw in paw_prefixes:anchors["paw:"+str(paw)]=names[str(paw)+" palm"]
	var anchor_keys:=anchors.keys();anchor_keys.sort()
	for i in range(anchor_keys.size()):
		var g:String=anchor_keys[i];var native:MeshInstance3D=anchors[g];var cn:=local_center(native)
		var id:=path_id_for(str(native.name).to_lower(),g)
		var pivot:=cn;var proven:=false;var connected_mesh:=""
		if verified_anchors.get("source_sha","").to_lower()==source_sha.to_lower() and verified_anchors.get("groups",{}).has(g):
			var r:Dictionary=verified_anchors.groups[g]
			if r.get("confirmed_surface_crossing",false):
				pivot=Vector3(r.pivot[0],r.pivot[1],r.pivot[2]);connected_mesh=r.parent_mesh;proven=true
		groups[g]={"id":i+1,"path_id":id,"center":cn,"rigid_t":nearest_t(cn,id),"pivot":pivot,"attach_t":nearest_t(pivot,id),
			"pivot_verified":proven,"verified_parent_mesh":connected_mesh,"mesh_count":0,"vertex_count":0}
	for m in meshes:
		var name:=str(m.name).to_lower();var g:=cluster(name,paw_prefixes);var id:=path_id_for(name,g)
		var tf:=native_tf(m);var normal_tf:=tf.basis.inverse().transposed()
		var pk:=0;var rigid_t:=0.;var attachment_id:=0
		if g=="head" or g.begins_with("paw:"):
			pk=1;rigid_t=groups[g].rigid_t;attachment_id=groups[g].id
		elif g=="tail":pk=2;rigid_t=1.
		elif g=="ear":pk=3;rigid_t=groups.head.rigid_t;attachment_id=groups.head.id
		for s in range(m.mesh.get_surface_count()):
			var arr:=m.mesh.surface_get_arrays(s);var verts:PackedVector3Array=arr[Mesh.ARRAY_VERTEX]
			var norms=arr[Mesh.ARRAY_NORMAL];var flat:=PackedVector3Array();var nout:=PackedVector3Array();var uv2:=PackedVector2Array()
			flat.resize(verts.size());uv2.resize(verts.size())
			if norms is PackedVector3Array and norms.size()==verts.size():nout.resize(verts.size())
			var ymin:=INF;var ymax:=-INF
			for j in range(verts.size()):
				var p:=tf*verts[j];flat[j]=p;ymin=minf(ymin,p.y);ymax=maxf(ymax,p.y)
				if not nout.is_empty():nout[j]=(normal_tf*norms[j]).normalized()
			for j in range(flat.size()):
				var p:=flat[j];var t:=nearest_t(p,id) if pk==0 else rigid_t;var weight:=0.
				if pk==1:weight=float(attachment_id)
				elif pk==2:weight=nearest_arc(p,tail_rail,tail_arc,Profiles.TIP_RAD[kind])
				elif pk==3:weight=clampf((p.y-ymin)/maxf(.001,ymax-ymin),0.,1.)
				uv2[j]=Vector2(t,weight)
			var indices=arr[Mesh.ARRAY_INDEX];var ids:=PackedInt32Array()
			if indices is PackedInt32Array and not indices.is_empty():ids=indices
			else:
				ids.resize(flat.size())
				for j in range(flat.size()):ids[j]=j
			var box:=AABB(flat[0],Vector3.ZERO)
			for p in flat:box=box.expand(p)
			var material:=m.mesh.surface_get_material(s)
			var packet:={"name":name,"group":g,"path_id":id,"part_kind":pk,"attachment_id":attachment_id,"verts":flat,"normals":nout,"uv2":uv2,
				"indices":ids,"source_material":material,"source_uv":arr[Mesh.ARRAY_TEX_UV],"source_vertex_colors":arr[Mesh.ARRAY_COLOR],"aabb":box}
			source_parts.append(packet)
			if g=="head" or g.begins_with("paw:"):
				groups[g].mesh_count+=1;groups[g].vertex_count+=flat.size()
	return errors.is_empty()
func material_packet(part:Dictionary,live_paths:Array[PackedVector3Array],pin:Vector3,cluster_shifts:Dictionary,contact_by_path:Dictionary,tail_lag:Vector3)->Dictionary:
	# R7e shader is per material; using path_id here avoids a new combined
	# shader or a second solver root. Shared exact pin from true picked face.
	var id:int=part.path_id;var g:String=part.group
	return {"rest_path":paths[id].rest_path,"live_path":live_paths[id],"grip_pin":pin,"part_kind":part.part_kind,
		"attachment_shift_local":cluster_shifts.get("head" if g=="ear" else g,Vector3.ZERO),
		"contact_regions":contact_by_path.get(id,Vector3.ZERO),"free_tail":tail_lag,"path_id":id}
func native_grip_record(part_index:int,triangle_id:int,weights:Vector3)->Dictionary:
	# CPU true ray intersects actual native surface; caller passes the
	# discovered triangle and barycentrics. Group/angular branch remain explicit.
	var p:Dictionary=source_parts[part_index];var base:=triangle_id*3
	if base<0 or base+2>=p.indices.size():return {}
	var points:=PackedVector3Array();var uv:=PackedVector2Array()
	for k in range(3):
		var index:int=p.indices[base+k];points.append(p.verts[index]);uv.append(p.uv2[index])
	var loc:=points[0]*weights.x+points[1]*weights.y+points[2]*weights.z
	var t:=uv[0].x*weights.x+uv[1].x*weights.y+uv[2].x*weights.z
	return {"part":p.name,"group":p.group,"kind":p.part_kind,"path_id":p.path_id,"verts":points,"uv":uv,"weights":weights,"local":loc,"t":t,
		"main_t":paths[1].parent_t if p.path_id==1 else t}

func barycentric(p:Vector3,a:Vector3,b:Vector3,c:Vector3)->Vector3:
	var v0:=b-a;var v1:=c-a;var v2:=p-a
	var d00:=v0.dot(v0);var d01:=v0.dot(v1);var d11:=v1.dot(v1);var d20:=v2.dot(v0);var d21:=v2.dot(v1)
	var den:=d00*d11-d01*d01
	if absf(den)<1.e-12:return Vector3(1.,0.,0.)
	var v:=(d11*d20-d01*d21)/den;var w:=(d00*d21-d01*d20)/den
	return Vector3(1.-v-w,v,w)
func ray_pick_local(origin:Vector3,direction:Vector3)->Dictionary:
	var best:=INF;var hit:Dictionary={}
	for i in range(source_parts.size()):
		var p:=source_parts[i]
		if p.aabb.intersects_ray(origin,direction)==null:continue
		var verts:PackedVector3Array=p.verts;var ids:PackedInt32Array=p.indices
		for j in range(0,ids.size()-2,3):
			var a:=verts[ids[j]];var b:=verts[ids[j+1]];var c:=verts[ids[j+2]]
			var q=Geometry3D.ray_intersects_triangle(origin,direction,a,b,c)
			if q is Vector3:
				var d:float=origin.distance_to(q)
				if d>=best:continue
				best=d;hit=native_grip_record(i,j/3,barycentric(q,a,b,c));hit["part_index"]=i;hit["triangle_id"]=j/3
	return hit
func local_registered_cells()->PackedVector2Array:
	var inv:=Profiles.registered_home(kind).affine_inverse()
	var out:=PackedVector2Array()
	for cell in Profiles.SHAPES[kind]:
		var xz:Vector2=Profiles.GRID+Vector2(Profiles.HOMES[kind]+cell)+Vector2(.5,.5)
		var p:Vector3=inv*Vector3(xz.x,.05,xz.y);out.append(Vector2(p.x,p.z))
	while out.size()<4:out.append(Vector2.ZERO)
	return out
func materialize(host:Node3D,shader:Shader)->Array[MeshInstance3D]:
	# Real shader-ready native arrays, no render needed. Identity transport
	# packets validated against original flattened mesh arrays in QA.
	var out:Array[MeshInstance3D]=[]
	var cells:=local_registered_cells()
	for p in source_parts:
		var arr:=[];arr.resize(Mesh.ARRAY_MAX)
		arr[Mesh.ARRAY_VERTEX]=p.verts
		if not p.normals.is_empty():arr[Mesh.ARRAY_NORMAL]=p.normals
		if p.source_uv is PackedVector2Array and not p.source_uv.is_empty():arr[Mesh.ARRAY_TEX_UV]=p.source_uv
		arr[Mesh.ARRAY_TEX_UV2]=p.uv2
		if p.source_vertex_colors is PackedColorArray and not p.source_vertex_colors.is_empty():arr[Mesh.ARRAY_COLOR]=p.source_vertex_colors
		arr[Mesh.ARRAY_INDEX]=p.indices
		var mesh:=ArrayMesh.new();mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arr)
		var material:=ShaderMaterial.new();material.shader=shader
		var id:int=p.path_id
		material.set_shader_parameter("part_kind",p.part_kind)
		material.set_shader_parameter("rest_path",paths[id].rest_path);material.set_shader_parameter("live_path",paths[id].rest_path)
		material.set_shader_parameter("grip_pin",Vector3.ZERO);material.set_shader_parameter("attachment_shift_local",Vector3.ZERO)
		material.set_shader_parameter("free_tail",Vector3.ZERO);material.set_shader_parameter("contact_regions",Vector3.ZERO);material.set_shader_parameter("rebound_regions",Vector3.ZERO)
		material.set_shader_parameter("cell_centers_local",cells);material.set_shader_parameter("cell_count",Profiles.SHAPES[kind].size())
		var source:Material=p.source_material
		if source is StandardMaterial3D:
			material.set_shader_parameter("clay_color",source.albedo_color)
			material.set_shader_parameter("clay_roughness",source.roughness)
			material.set_shader_parameter("clay_metallic",source.metallic)
			material.set_shader_parameter("vertex_tint",source.vertex_color_use_as_albedo)
			if source.albedo_texture!=null:
				material.set_shader_parameter("has_texture",true);material.set_shader_parameter("clay_texture",source.albedo_texture)
		mesh.surface_set_material(0,material)
		var node:=MeshInstance3D.new();node.name="Bound_"+str(p.name).replace(" ","_");node.mesh=mesh
		node.set_meta("path_id",id);node.set_meta("group",p.group);node.set_meta("attachment_id",p.attachment_id)
		host.add_child(node);out.append(node)
	source_root.visible=false
	return out

const CACHE_SCHEMA:="R8_NATIVE_BINDING_GUARD_v1"
var cache_loaded:=false
var cached_guards:Dictionary={}
func bytes_sha(data:PackedByteArray)->String:
	var h:=HashingContext.new();h.start(HashingContext.HASH_SHA256);h.update(data)
	return h.finish().hex_encode()
func cache_signature(file:String,manifest:Dictionary)->Dictionary:
	var dir:String=get_script().resource_path.get_base_dir()
	return {"schema":CACHE_SCHEMA,"source_sha":FileAccess.get_sha256(file).to_lower(),
		"profiles_sha":FileAccess.get_sha256(dir.path_join("feline_profiles.gd")),
		"binder_sha":FileAccess.get_sha256(dir.path_join("native_feline_binding.gd")),
		"adapter_sha":FileAccess.get_sha256(dir.path_join("r8_motion_adapter.gd")),
		"shader_sha":FileAccess.get_sha256(dir.path_join("organic_reference.gdshader")),
		"anchor_sha":JSON.stringify(manifest,"",true).sha256_text(),
		"registered_shape_sha":var_to_str([Profiles.registered_home(kind),Profiles.SHAPES[kind],Profiles.mask(kind)]).sha256_text()}
func material_export(m:Material)->Dictionary:
	if not m is StandardMaterial3D:return {"valid":false}
	var d:={"valid":true,"albedo":m.albedo_color,"roughness":m.roughness,"metallic":m.metallic,"vertex_tint":m.vertex_color_use_as_albedo,"texture":{}}
	if m.albedo_texture!=null:
		var image:Image=m.albedo_texture.get_image()
		if image==null or image.is_empty():return {"valid":false}
		var pixels:PackedByteArray=image.get_data()
		d.texture={"width":image.get_width(),"height":image.get_height(),"format":image.get_format(),"mipmaps":image.has_mipmaps(),
			"pixels":pixels,"pixel_sha":bytes_sha(pixels)}
	return d
func material_import(d:Dictionary)->StandardMaterial3D:
	if not d.get("valid",false):return null
	var m:=StandardMaterial3D.new();m.albedo_color=d.albedo;m.roughness=d.roughness;m.metallic=d.metallic;m.vertex_color_use_as_albedo=d.vertex_tint
	if not d.texture.is_empty():
		var t:Dictionary=d.texture;var pixels:PackedByteArray=t.pixels
		if bytes_sha(pixels)!=t.pixel_sha:return null
		var img:=Image.create_from_data(t.width,t.height,t.mipmaps,t.format,pixels)
		if img==null or img.is_empty() or bytes_sha(img.get_data())!=t.pixel_sha:return null
		m.albedo_texture=ImageTexture.create_from_image(img)
	return m
func write_cache(file:String,cache_file:String,manifest:Dictionary,guard_data:Dictionary)->bool:
	if FileAccess.file_exists(cache_file) or source_parts.is_empty():return false
	var packets:Array[Dictionary]=[]
	for p in source_parts:
		var q:=p.duplicate();var data:=material_export(p.source_material)
		if not data.valid:return false
		q.erase("source_material");q["material_data"]=data;packets.append(q)
	var payload:={"authored":authored,"paths":paths,"groups":groups,"parts":packets,"guards":guard_data}
	var blob:={"signature":cache_signature(file,manifest),"kind":kind,"payload_sha":bytes_sha(var_to_bytes(payload)),"payload":payload}
	var f:=FileAccess.open(cache_file,FileAccess.WRITE)
	if f==null:return false
	f.store_var(blob,false);f.close()
	return true
func bind_cached(label:String,file:String,host:Node3D,manifest:Dictionary,cache_file:String)->bool:
	kind=label;owner=host
	if not FileAccess.file_exists(cache_file) or kind not in Profiles.IDS:return false
	source_sha=FileAccess.get_sha256(file)
	if source_sha.to_lower()!=Profiles.SHA[kind]:return false
	var f:=FileAccess.open(cache_file,FileAccess.READ)
	if f==null:return false
	var b=f.get_var(false);f.close()
	if not b is Dictionary or b.get("kind","")!=kind or b.get("signature",{})!=cache_signature(file,manifest):return false
	var payload:Dictionary=b.get("payload",{})
	if payload.is_empty() or bytes_sha(var_to_bytes(payload))!=b.get("payload_sha",""):return false
	var packets:Array[Dictionary]=[]
	for p in payload.parts:
		var q:Dictionary=p.duplicate();var mat:=material_import(q.material_data)
		if mat==null:return false
		q.erase("material_data");q["source_material"]=mat;packets.append(q)
	# Exact cached native geometry from approved GLB and runtime/pivot SHA.
	authored=payload.authored;groups=payload.groups;paths.clear()
	for p in payload.paths:paths.append(p)
	source_parts=packets;cached_guards=payload.guards
	source_root=Node3D.new();source_root.name="VerifiedOfflineNativeBinding";owner.add_child(source_root);source_root.visible=false
	cache_loaded=true
	return not source_parts.is_empty()
