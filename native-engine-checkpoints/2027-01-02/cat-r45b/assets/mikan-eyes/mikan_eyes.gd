extends RefCounted
# R46: same real opaque head topology, two original lid skin morphs and inset eye cap.
# Geometry and colors derive from the original pinned R40b source. All interaction is
# still material query on exactly these triangle IDs, not a second pick proxy.
const D:="res://assets/mikan-eyes/"
const SHA:="ccc0240a7c015c5b9cac4c1f6f88157a108d846ae1befea85770550900fc80c4"
const PATCH:="9c708b244747beff5316deccdf348f091b661dbacef94f63abbed23ed1adfe7f"
const EYE_SHADER=preload("res://assets/mikan-eyes/eyes.gdshader")
var rig
var mesh_instance:MeshInstance3D
var original_mesh:Mesh
var derived_mesh:ArrayMesh
var original_material:Material
var original_override:Material
var eye_material:ShaderMaterial
var left:=PackedVector3Array()
var right:=PackedVector3Array()
var normal_l:=PackedVector3Array()
var normal_r:=PackedVector3Array()
var head_u:=Vector3(.949768033,.312948915,-.001913301)
var head_v:=Vector3(-.222559205,.671121114,-.707151929)
var head_origin:=Vector3(-.218,.176,.032)
var open_l:=0.
var open_r:=0.
var gaze_l:=Vector2.ZERO
var gaze_r:=Vector2.ZERO
var foreground:=-1
var touch_age:=0.
var last_contact:=-1
var had_touch:=false
var affected_bones:=245888
var max_offset:=.0198
var ready:=false
var morph_active:=false
var peak_l:=0.
var peak_r:=0.
var receipt:Dictionary={}
var events:Array[Dictionary]=[]
func _vec3(f:FileAccess,n:int)->PackedVector3Array:
	var a:=f.get_buffer(n*12).to_float32_array();var out:=PackedVector3Array();out.resize(n)
	for j in n:out[j]=Vector3(a[j*3],a[j*3+1],a[j*3+2])
	return out
func _vec2(f:FileAccess,n:int)->PackedVector2Array:
	var a:=f.get_buffer(n*8).to_float32_array();var out:=PackedVector2Array();out.resize(n)
	for j in n:out[j]=Vector2(a[j*2],a[j*2+1])
	return out
func setup(owner)->bool:
	rig=owner;mesh_instance=rig.skin
	if not rig.ready or mesh_instance==null or FileAccess.get_sha256("res://assets/player-nest/Mikan_SideRest.glb")!=SHA:return false
	if FileAccess.get_sha256(D+"mikan-eye-patch.bin")!=PATCH:return false
	var old:=mesh_instance.mesh
	if old==null or old.get_surface_count()!=1 or old.get_blend_shape_count()!=0:return false
	original_mesh=old
	original_material=mesh_instance.get_active_material(0);original_override=mesh_instance.get_surface_override_material(0)
	var ar:=old.surface_get_arrays(0)
	var n:int=ar[Mesh.ARRAY_VERTEX].size();var t:int=ar[Mesh.ARRAY_INDEX].size()/3
	var file:=FileAccess.open(D+"mikan-eye-patch.bin",FileAccess.READ)
	if file==null or file.get_32()!=0x4536344d or file.get_32()!=n or file.get_32()!=t or file.get_32()!=2:return false
	var uv:PackedVector2Array=_vec2(file,n);var aux:PackedVector2Array=_vec2(file,n)
	var clean:PackedFloat32Array=file.get_buffer(n*12).to_float32_array()
	left=_vec3(file,n);right=_vec3(file,n);normal_l=_vec3(file,n);normal_r=_vec3(file,n);file.close()
	if n!=rig.verts.size() or t!=rig.indices.size()/3 or clean.size()!=n*3:return false
	var v:PackedVector3Array=ar[Mesh.ARRAY_VERTEX]
	var base_norm:PackedVector3Array=ar[Mesh.ARRAY_NORMAL]
	var inc0:=v.duplicate();var inc1:=v.duplicate()
	for j in n:
		inc0[j]+=left[j];inc1[j]+=right[j]
	var shapes:Array[Array]=[]
	var l:Array=[];l.resize(Mesh.ARRAY_MAX);l[Mesh.ARRAY_VERTEX]=inc0;l[Mesh.ARRAY_NORMAL]=normal_l
	var r:Array=[];r.resize(Mesh.ARRAY_MAX);r[Mesh.ARRAY_VERTEX]=inc1;r[Mesh.ARRAY_NORMAL]=normal_r
	if ar[Mesh.ARRAY_TANGENT] is PackedFloat32Array:
		l[Mesh.ARRAY_TANGENT]=ar[Mesh.ARRAY_TANGENT];r[Mesh.ARRAY_TANGENT]=ar[Mesh.ARRAY_TANGENT]
	shapes.append(l);shapes.append(r)
	ar[Mesh.ARRAY_TEX_UV]=uv
	ar[Mesh.ARRAY_TEX_UV2]=aux
	ar[Mesh.ARRAY_CUSTOM0]=clean
	derived_mesh=ArrayMesh.new();derived_mesh.resource_name="Mikan unchanged real skin | paired physical eyelid morphs"
	derived_mesh.add_blend_shape("NearSignedMinusEye");derived_mesh.add_blend_shape("NearSignedPlusEye")
	derived_mesh.blend_shape_mode=Mesh.BLEND_SHAPE_MODE_NORMALIZED
	var flags:=Mesh.ARRAY_CUSTOM_RGB_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT
	derived_mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,ar,shapes,{},flags)
	if derived_mesh.get_surface_count()!=1:return false
	derived_mesh.surface_set_material(0,original_material)
	derived_mesh.custom_aabb=old.get_aabb().grow(.04)
	# Verify the real new render storage still contains the exact underlying arrays.
	var check:=derived_mesh.surface_get_arrays(0)
	if check[Mesh.ARRAY_VERTEX]!=v or check[Mesh.ARRAY_INDEX]!=ar[Mesh.ARRAY_INDEX] or check[Mesh.ARRAY_BONES]!=ar[Mesh.ARRAY_BONES]:return false
	if check[Mesh.ARRAY_WEIGHTS].size()!=ar[Mesh.ARRAY_WEIGHTS].size():return false
	var max_weight_err:=0.
	for i in ar[Mesh.ARRAY_WEIGHTS].size():max_weight_err=maxf(max_weight_err,absf(check[Mesh.ARRAY_WEIGHTS][i]-ar[Mesh.ARRAY_WEIGHTS][i]))
	if max_weight_err>.00003:return false
	eye_material=ShaderMaterial.new();eye_material.shader=EYE_SHADER
	if original_material is StandardMaterial3D:
		eye_material.set_shader_parameter("old_roughness",original_material.roughness)
		eye_material.set_shader_parameter("mirror_spec",original_material.metallic_specular)
	# Same MeshInstance3D, exact source arrays and same original Skeleton3D/Skin.
	mesh_instance.mesh=derived_mesh;mesh_instance.set_surface_override_material(0,original_override)
	ready=true
	receipt={"source":SHA,"patch":PATCH,"same_mesh_instance":mesh_instance.get_instance_id(),"base_vertices":n,"base_triangles":t,"bone_count":rig.skeleton.get_bone_count(),"weight_delta":max_weight_err,"same_vertex_and_index_and_joint_arrays":true,"two_blend_shapes":derived_mesh.get_blend_shape_count(),"max_offset":max_offset}
	print("R46_REAL_EYE_SKIN ",JSON.stringify(receipt))
	return true
func is_active()->bool:
	return ready and morph_active
func delta_for(v:int)->Vector3:
	if not morph_active:return Vector3.ZERO
	return left[v]*open_l+right[v]*open_r
func set_open(a:float,b:float,aim_l:Vector2=Vector2.ZERO,aim_r:Vector2=Vector2.ZERO)->void:
	if not ready:return
	a=clampf(a,0.,.80);b=clampf(b,0.,.80)
	if a+b>1.:
		var total:=a+b
		a/=total;b/=total
	if a<.0003:a=0.
	if b<.0003:b=0.
	if absf(a-open_l)<.0001 and absf(b-open_r)<.0001 and gaze_l.distance_to(aim_l)<.0001 and gaze_r.distance_to(aim_r)<.0001:return
	open_l=a;open_r=b;gaze_l=aim_l;gaze_r=aim_r
	peak_l=maxf(peak_l,a);peak_r=maxf(peak_r,b)
	mesh_instance.set_blend_shape_value(0,a);mesh_instance.set_blend_shape_value(1,b)
	var current:=a+b>.0001
	if current!=morph_active:
		mesh_instance.set_surface_override_material(0,eye_material if current else original_override)
	morph_active=current
	if current:
		eye_material.set_shader_parameter("open_minus",a);eye_material.set_shader_parameter("open_plus",b)
		eye_material.set_shader_parameter("gaze_minus",aim_l);eye_material.set_shader_parameter("gaze_plus",aim_r)
	# The original native exact LBS picker must query these two morph deltas.
	rig.refresh_skin()
func reset()->void:
	if not ready:return
	set_open(0.,0.)
	had_touch=false;touch_age=0.;last_contact=-1;foreground=-1
func update_from_touch(stroke:Dictionary,dt:float,enabled:bool,reduced:bool=false)->void:
	if not ready:return
	if not enabled or reduced:
		reset();return
	var p:float=clampf(float(stroke.get("amp",0.)),0.,1.)
	var hit:int=int(stroke.get("triangle",-1))
	var aim:Vector3=Vector3(stroke.get("aim",Vector3.ZERO))
	var u:float=(aim-head_origin).dot(head_u);var v:float=(aim-head_origin).dot(head_v)
	var touched_side:=1 if u>=0. else -1
	if p>.04 and hit>=0:
		if not had_touch:
			touch_age=0.;foreground=touched_side;had_touch=true
			events.append({"event":"actual-skin-eye-attention","triangle":hit,"piece":str(stroke.get("piece","")),"side":foreground,"source_local":aim,"face":stroke.get("face",0.)})
		touch_age+=dt
		if p>.60 and absf(u)>.05 and hit!=last_contact:foreground=touched_side
		last_contact=hit
	elif p<.014:
		had_touch=false;touch_age=0.
	var strength:=lerpf(.80,1.,float(stroke.get("face",0.)))
	var primary:=.80*p*strength
	var secondary:=.145*p*smoothstep(.10,.29,touch_age)
	var gl:=primary if foreground==-1 else secondary
	var gr:=primary if foreground==1 else secondary
	var next_l:=lerpf(open_l,gl,1.-exp(-maxf(dt,0.)*(15. if gl>open_l else 7.)))
	var next_r:=lerpf(open_r,gr,1.-exp(-maxf(dt,0.)*(15. if gr>open_r else 7.)))
	var focus_l:=Vector2(clampf((u+.101)*.11,-.009,.009),clampf(v*.07,-.005,.005))
	var focus_r:=Vector2(clampf((u-.101)*.11,-.009,.009),clampf(v*.07,-.005,.005))
	var fall:=1.-exp(-maxf(dt,0.)*9.)
	set_open(next_l,next_r,gaze_l.lerp(focus_l*p,fall),gaze_r.lerp(focus_r*p,fall))
func probe()->Dictionary:
	return {"ready":ready,"source":SHA,"patch":PATCH,"left":open_l,"right":open_r,"gaze_minus":gaze_l,"gaze_plus":gaze_r,"peak_left":peak_l,"peak_right":peak_r,"same_skin_instance":mesh_instance.get_instance_id() if ready else -1,"actual_touch_events":events.duplicate(true)}
