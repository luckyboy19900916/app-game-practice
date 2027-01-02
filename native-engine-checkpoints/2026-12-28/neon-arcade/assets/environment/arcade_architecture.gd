extends Node3D
## Independently authored miniature streetside arcade building and authentic
## architectural details. Exact local baseline ground-floor clearances.
const X0:=-4.3
const X1:=2.2
const Z0:=-4.3
const Z1:=.6
const Y:=.16
const F1:=3.05
const F2:=5.40
const F3:=7.10
const WALL:Shader=preload("res://assets/environment/rain_glazed_wall.gdshader")
const SCREEN:Shader=preload("res://assets/environment/retro_screen.gdshader")
const NEON_HALO:Shader=preload("res://assets/environment/neon_halo.gdshader")
var rng:=RandomNumberGenerator.new()
var sign_font:SystemFont
var sign_face_font:SystemFont
var sign_face_msdf:=false
var sign_faces:Array[Label3D]=[]
var sign_face_specs:Array[Dictionary]=[]
var sign_face_bounds:Dictionary={}
var sign_face_fit_attempts:=0
var marquee_materials:Array[StandardMaterial3D]=[]
var sign_meshes:Array[MeshInstance3D]=[]
var neon_materials:Array[StandardMaterial3D]=[]
var screen_materials:Array[ShaderMaterial]=[]
var wall:ShaderMaterial
var top_wall:ShaderMaterial
var dark_wall:ShaderMaterial
var dark:StandardMaterial3D
var frame:StandardMaterial3D
var chrome:StandardMaterial3D
var weathered:StandardMaterial3D
var pink_neon:StandardMaterial3D
var pink_text:StandardMaterial3D
var cyan_neon:StandardMaterial3D
var gold_neon:StandardMaterial3D
var warm_neon:StandardMaterial3D
var faint_glass:StandardMaterial3D
var opaque_count:=0
var neon_count:=0
var arcade_count:=0
var sign_text_bounds:Dictionary={}

func _mat(color:String,roughness:float=.68,metallic:float=.0)->StandardMaterial3D:
	var m:=StandardMaterial3D.new()
	m.albedo_color=Color(color)
	m.roughness=roughness
	m.metallic=metallic
	return m

func _emitting(color:String,energy:float)->StandardMaterial3D:
	var m:=_mat(color,.39,.06)
	m.emission_enabled=true
	m.emission=Color(color)
	m.emission_energy_multiplier=energy
	neon_materials.append(m)
	return m
func _wall_mat(color:String,tiled:float)->ShaderMaterial:
	var m:=ShaderMaterial.new()
	m.shader=WALL
	m.set_shader_parameter("tint",Color(color))
	m.set_shader_parameter("tiled",tiled)
	return m

func _mesh(label:String,m:Mesh,mat:Material,p:Vector3,scale:Vector3=Vector3.ONE)->MeshInstance3D:
	var node:=MeshInstance3D.new()
	node.name=label
	node.mesh=m
	node.material_override=mat
	node.position=p
	node.scale=scale
	add_child(node)
	opaque_count+=1
	return node

func _box(label:String,p:Vector3,s:Vector3,m:Material)->MeshInstance3D:
	var mesh:=BoxMesh.new()
	mesh.size=s
	return _mesh(label,mesh,m,p)

func _slab(label:String,x0:float,x1:float,y0:float,y1:float,z0:float,z1:float,m:Material)->MeshInstance3D:
	return _box(label,Vector3((x0+x1)*.5,(y0+y1)*.5,(z0+z1)*.5),Vector3(x1-x0,y1-y0,z1-z0),m)

func _sphere(label:String,p:Vector3,r:float,scale:Vector3,m:Material,segments:int=20)->MeshInstance3D:
	var mesh:=SphereMesh.new()
	mesh.radius=r
	mesh.height=r*2.
	mesh.radial_segments=segments
	mesh.rings=maxi(6,segments/2)
	return _mesh(label,mesh,m,p,scale)

func _cyl(label:String,p:Vector3,r:float,h:float,m:Material,top:float=-1.,steps:int=16)->MeshInstance3D:
	var mesh:=CylinderMesh.new()
	mesh.bottom_radius=r
	mesh.top_radius=r if top<0. else top
	mesh.height=h
	mesh.radial_segments=steps
	mesh.rings=1
	return _mesh(label,mesh,m,p)

func _rod(label:String,a:Vector3,b:Vector3,r:float,m:Material,steps:int=10)->MeshInstance3D:
	var v:=b-a
	var rod:=_cyl(label,(a+b)*.5,r,v.length(),m,r,steps)
	rod.basis=Basis(Quaternion(Vector3.UP,v.normalized()))
	return rod

func _native_mesh(v:PackedVector3Array,n:PackedVector3Array,ids:PackedInt32Array,colors:PackedColorArray=PackedColorArray())->ArrayMesh:
	var a:Array=[]
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX]=v
	a[Mesh.ARRAY_NORMAL]=n
	a[Mesh.ARRAY_INDEX]=ids
	if not colors.is_empty():a[Mesh.ARRAY_COLOR]=colors
	var m:=ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a)
	return m

func _round_ring(w:float,h:float,r:float,z:float)->PackedVector3Array:
	var v:=PackedVector3Array()
	var centers:Array[Vector2]=[Vector2(w*.5-r,h*.5-r),Vector2(-w*.5+r,h*.5-r),Vector2(-w*.5+r,-h*.5+r),Vector2(w*.5-r,-h*.5+r)]
	for corner in range(4):
		for j in range(9):
			var a:=PI*.5*float(corner)+PI*.5*float(j)/8.
			var p:=centers[corner]+Vector2(cos(a),sin(a))*r
			v.append(Vector3(p.x,p.y,z))
	return v

func _panel(label:String,p:Vector3,w:float,h:float,d:float,r:float,m:Material,yaw:float=0.)->MeshInstance3D:
	var v:=PackedVector3Array()
	var n:=PackedVector3Array()
	var ids:=PackedInt32Array()
	var bevel:=minf(.045,minf(d*.18,r*.32))
	var rings:Array[PackedVector3Array]=[
		_round_ring(w-2.*bevel,h-2.*bevel,r-bevel,-d*.5),
		_round_ring(w,h,r,-d*.5+bevel),
		_round_ring(w,h,r,d*.5-bevel),
		_round_ring(w-2.*bevel,h-2.*bevel,r-bevel,d*.5)]
	var count:=rings[0].size()
	for k in range(rings.size()):
		for point in rings[k]:
			var normal:=Vector3(point.x/w,point.y/h,0.).normalized()
			if k==0:normal=(normal+Vector3(0,0,-.62)).normalized()
			if k==3:normal=(normal+Vector3(0,0,.62)).normalized()
			v.append(point);n.append(normal)
	for j in range(3):
		for k in range(count):
			var a:=j*count+k;var b:=j*count+(k+1)%count
			var c:=a+count;var e:=b+count
			ids.append_array(PackedInt32Array([a,c,b,b,c,e]))
	for side in [0,3]:
		var z:float=-d*.5 if side==0 else d*.5
		var normal:=Vector3(0.,0.,-1. if side==0 else 1.)
		var start:=v.size()
		v.append(Vector3(0.,0.,z));n.append(normal)
		for pt in rings[side]:
			v.append(pt);n.append(normal)
		for k in range(count):
			if side==0:ids.append_array(PackedInt32Array([start,start+1+k,start+1+(k+1)%count]))
			else:ids.append_array(PackedInt32Array([start,start+1+(k+1)%count,start+1+k]))
	var node:=_mesh(label,_native_mesh(v,n,ids),m,p)
	node.rotation.y=yaw
	return node

func _tube(label:String,path:PackedVector3Array,r:float,mat:Material,sides:int=9)->MeshInstance3D:
	var v:=PackedVector3Array();var n:=PackedVector3Array();var ids:=PackedInt32Array()
	for i in range(path.size()):
		var dir:= (path[mini(path.size()-1,i+1)]-path[maxi(0,i-1)]).normalized()
		var u:=dir.cross(Vector3.FORWARD)
		if u.length_squared()<.005:u=dir.cross(Vector3.UP)
		u=u.normalized()
		var w:=dir.cross(u).normalized()
		for j in range(sides):
			var a:=TAU*float(j)/float(sides)
			var normal:=u*cos(a)+w*sin(a)
			v.append(path[i]+normal*r);n.append(normal)
	for i in range(path.size()-1):
		for j in range(sides):
			var a:=i*sides+j;var b:=i*sides+(j+1)%sides
			var c:=a+sides;var d:=b+sides
			ids.append_array(PackedInt32Array([a,b,c,c,b,d]))
	return _mesh(label,_native_mesh(v,n,ids),mat,Vector3.ZERO)

func _rounded_tube(label:String,p:Vector3,w:float,h:float,r:float,thickness:float,mat:Material)->MeshInstance3D:
	var path:=_round_ring(w,h,r,0.)
	var actual:=PackedVector3Array()
	for q in path:actual.append(q+p)
	actual.append(actual[0])
	return _tube(label,actual,thickness,mat,14)

func _text_mesh(label:String,value:String,p:Vector3,max_w:float,max_h:float,mat:Material,yaw:float=0.)->MeshInstance3D:
	var tm:=TextMesh.new()
	tm.font=sign_font
	tm.font_size=86
	tm.pixel_size=.008139535
	tm.text=value
	tm.depth=.012
	tm.curve_step=.47
	var bounds:=tm.get_aabb()
	var factor:=minf(max_w/maxf(bounds.size.x,.001),max_h/maxf(bounds.size.y,.001))
	factor=clampf(factor,.15,2.2)
	var center:Vector3=bounds.position+bounds.size*.5
	var rot:=Basis(Vector3.UP,yaw)
	var body:Material=mat
	if mat is StandardMaterial3D:
		var low:StandardMaterial3D=mat.duplicate()
		low.albedo_color=low.albedo_color.darkened(.39)
		low.emission_energy_multiplier*=.56
		body=low
	var item:=_mesh(label,tm,body,p-rot*center*factor,Vector3.ONE*factor)
	item.rotation.y=yaw
	item.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	sign_meshes.append(item)
	sign_text_bounds[value]={"width":bounds.size.x*factor,"height":bounds.size.y*factor,"valid":bounds.size.x>.01 and bounds.size.y>.01}
	_make_font_face(label,value,p,Vector2(bounds.size.x,bounds.size.y)*factor,mat,yaw)
	return item

func _property_exists(o:Object,key:String)->bool:
	for prop in o.get_property_list():
		if str(prop["name"])==key:return true
	return false

func _make_font_face(label:String,value:String,p:Vector3,bounds:Vector2,body:Material,yaw:float)->void:
	# A native fixed-world antialiased glyph face over the real shallow 3D
	# letter body. It is not a screen decal and appears in the same mirror.
	var face:=Label3D.new()
	face.name=label+"AntialiasedNeonFace"
	face.font=sign_face_font
	face.font_size=160
	face.pixel_size=.0062
	face.text=value
	face.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
	face.vertical_alignment=VERTICAL_ALIGNMENT_CENTER
	face.billboard=BaseMaterial3D.BILLBOARD_DISABLED
	face.fixed_size=false
	face.shaded=false
	face.double_sided=true
	face.no_depth_test=false
	face.alpha_cut=Label3D.ALPHA_CUT_DISABLED
	face.texture_filter=BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	face.outline_size=5
	var col:=Color("#ff78c3")
	if body is StandardMaterial3D:col=body.emission.lerp(Color.WHITE,.09)
	face.modulate=Color(col.r*1.10,col.g*1.10,col.b*1.10,1.)
	face.outline_modulate=Color(col.r*.73,col.g*.60,col.b*.76,.64)
	face.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	face.render_priority=1
	var rotation_basis:=Basis(Vector3.UP,yaw)
	face.position=p+rotation_basis*Vector3(0.,0.,.021)
	face.rotation.y=yaw
	add_child(face)
	sign_faces.append(face)
	sign_face_specs.append({"node":face,"bounds":bounds,"center":p,"yaw":yaw,"value":value})

func _fit_sign_faces()->void:
	sign_face_fit_attempts+=1
	var pending:=false
	for spec in sign_face_specs:
		var face:Label3D=spec["node"]
		var aabb:=face.get_aabb()
		if aabb.size.x<.0001 or aabb.size.y<.0001:
			pending=true
			continue
		var target:Vector2=spec["bounds"]
		var center:Vector3=spec["center"]
		var yaw:float=spec["yaw"]
		## Label3D AABB includes the full typographic line (ascent and descent),
		## whereas TextMesh uses visible contour bounds. Fit string advance
		## slightly wider, preserving natural glyph aspect and optical center.
		var scale_factor:=target.x/aabb.size.x*1.035
		var local_center:=aabb.position+aabb.size*.5
		var rot:=Basis(Vector3.UP,yaw)
		face.scale=Vector3.ONE*scale_factor
		face.position=center+rot*Vector3(0.,0.,.021)-rot*local_center*scale_factor
		sign_face_bounds[spec["value"]]={"width":aabb.size.x*scale_factor,"height":aabb.size.y*scale_factor,"valid":true,"font_msdf":sign_face_msdf}
	if pending and sign_face_fit_attempts<3:call_deferred("_fit_sign_faces")

func _sign_halo(label:String,p:Vector3,outer:Vector2,inner:Vector2,side_sign:bool=false)->void:
	var m:=ShaderMaterial.new()
	m.shader=NEON_HALO
	m.render_priority=-1
	var size:=Vector2(5.85,1.98) if not side_sign else Vector2(.90,2.90)
	m.set_shader_parameter("panel_size",size)
	m.set_shader_parameter("outer_size",outer)
	m.set_shader_parameter("inner_size",inner)
	if side_sign:
		m.set_shader_parameter("outer_color",Color("#ff4cb0"))
		m.set_shader_parameter("outer_radius",.10)
		m.set_shader_parameter("outer_spread",.095)
		m.set_shader_parameter("inner_gain",0.)
		m.set_shader_parameter("center_gain",.0)
	var q:=QuadMesh.new();q.size=size
	var veil:=_mesh(label,q,m,p)
	veil.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func _star(label:String,p:Vector3,r:float,m:Material)->MeshInstance3D:
	var v:=PackedVector3Array([Vector3.ZERO])
	var n:=PackedVector3Array([Vector3(0,0,1)])
	var ids:=PackedInt32Array()
	for i in range(10):
		var a:=PI*.5+TAU*float(i)/10.
		var size:=r if i%2==0 else r*.47
		v.append(Vector3(cos(a)*size,sin(a)*size,0.))
		n.append(Vector3(0,0,1))
	for i in range(10):ids.append_array(PackedInt32Array([0,1+(i+1)%10,1+i]))
	var o:=_mesh(label,_native_mesh(v,n,ids),m,p)
	o.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return o

func build()->void:
	rng.seed=295812
	sign_font=SystemFont.new()
	sign_font.font_names=PackedStringArray(["Microsoft YaHei UI","Microsoft YaHei","SimHei","KaiTi","Arial"])
	sign_font.font_weight=400
	sign_face_font=SystemFont.new()
	sign_face_font.font_names=sign_font.font_names
	sign_face_font.font_weight=400
	if _property_exists(sign_face_font,"multichannel_signed_distance_field"):
		sign_face_font.set("multichannel_signed_distance_field",true)
		sign_face_msdf=bool(sign_face_font.get("multichannel_signed_distance_field"))
		if _property_exists(sign_face_font,"msdf_size"):sign_face_font.set("msdf_size",96)
		if _property_exists(sign_face_font,"msdf_pixel_range"):sign_face_font.set("msdf_pixel_range",12)
	elif _property_exists(sign_face_font,"oversampling"):
		sign_face_font.set("oversampling",2.)
	wall=_wall_mat("#777088",1.)
	top_wall=_wall_mat("#8a8195",1.)
	dark_wall=_wall_mat("#53506b",.0)
	dark=_mat("#211e35",.62,.12)
	frame=_mat("#5b5c79",.58,.29)
	chrome=_mat("#afb6ca",.37,.72)
	weathered=_mat("#959ab7",.63,.25)
	pink_neon=_emitting("#f439a3",1.52)
	pink_text=_emitting("#ff64b2",1.73)
	cyan_neon=_emitting("#2bc9dd",1.37)
	gold_neon=_emitting("#ffbd55",1.30)
	warm_neon=_emitting("#ffd2a0",1.14)
	faint_glass=_mat("#8bc9e9",.20,.08)
	faint_glass.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
	faint_glass.albedo_color=Color(.55,.77,.92,.20)
	faint_glass.cull_mode=BaseMaterial3D.CULL_DISABLED
	_build_building()
	_build_awning()
	_build_signs()
	_build_upper()
	_build_arcades()
	_build_capsules()
	_build_side_and_street()
	call_deferred("_fit_sign_faces")

func _build_building()->void:
	# Open ground-floor front; occupied space is the real exact dimensions.
	_slab("RearGlazedTileWall",X0,X1,Y,F1,Z0,Z0+.44,wall)
	_slab("LeftShopWall",X0,X0+.22,Y,F1,Z0,Z1,wall)
	_slab("RightPartialShopWall",X1-.22,X1,Y,F1,Z0,Z1-1.29,wall)
	_slab("FrontRightPillar",X1-.25,X1,Y,F1,Z1-.26,Z1,dark_wall)
	_slab("FrontLeftPillar",X0,X0+.22,Y,F1,Z1-.24,Z1,dark_wall)
	_slab("GroundCeiling",X0,X1,F1-.15,F1+.02,Z0,Z1,dark_wall)
	_slab("FirstFloorFacade",X0,X1,F1,F2,Z0,Z1,wall)
	_slab("DeepUpperCornice",X0-.12,X1+.12,F2,F2+.19,Z0-.11,Z1+.12,dark_wall)
	_slab("SetbackThirdStorey",X0+.50,X1-1.4,F2+.18,F3,Z0+.10,Z1-1.4,top_wall)
	_slab("RooftopCoping",X0+.42,X1-1.31,F3,F3+.16,Z0,Z1-1.30,dark_wall)
	_slab("SecondFloorRoofWalk",X0+.07,X1-.06,F2+.18,F2+.204,Z0+.07,Z1+.03,dark_wall)
	_slab("FrontParapet",X0-.11,X1+.10,F2+.18,F2+.43,Z1,Z1+.10,frame)
	_slab("RightParapet",X1-.01,X1+.10,F2+.18,F2+.43,Z0,Z1,frame)
	_slab("BottomTileTrim",X0+.24,X1-.22,Y+.03,Y+.16,Z0+.45,Z0+.54,dark)
	# Thin weathered trims and building frame transitions.
	for x in [X0+.09,X1-.09]:
		_box("VerticalFrontTileSeam",Vector3(x,4.25,Z1+.016),Vector3(.055,2.34,.045),frame)
	_box("TransomRail",Vector3((X0+X1)*.5,F1-.075,Z1+.025),Vector3(X1-X0+.12,.14,.078),frame)
	_box("CorniceLip",Vector3((X0+X1)*.5,F2-.06,Z1+.06),Vector3(X1-X0+.17,.085,.095),frame)

func _build_awning()->void:
	var w:=X1-X0+.20
	var stripes:=24
	var verts:=PackedVector3Array();var norms:=PackedVector3Array();var idx:=PackedInt32Array();var cols:=PackedColorArray()
	var raspberry:=Color("#a53b80");var white:=Color("#e9ccdc")
	for i in range(stripes):
		var x0:float=X0-.10+w*float(i)/stripes
		var x1:float=X0-.10+w*float(i+1)/stripes
		var color:=raspberry if i%2==0 else white
		for j in range(7):
			var t:=float(j)/6.
			var z:=Z1+.02+.87*t
			var y:=F1+.40-.10*t+.035*sin(PI*t)
			var base:=verts.size()
			verts.append(Vector3(x0,y,z));verts.append(Vector3(x1,y,z))
			norms.append(Vector3(0,.96,.27));norms.append(Vector3(0,.96,.27))
			cols.append(color);cols.append(color)
			if j>0:
				idx.append_array(PackedInt32Array([base-2,base,base-1,base-1,base,base+1]))
		# Real curved short cloth scallop below the front edge, one per stripe.
		for j in range(9):
			var t:=float(j)/8.
			var x:=lerpf(x0,x1,t)
			var upper:=F1+.30
			var hem:=upper-.045-.09*sin(PI*t)
			var base:=verts.size()
			verts.append(Vector3(x,upper,Z1+.89));verts.append(Vector3(x,hem,Z1+.904))
			norms.append(Vector3(0,0,1));norms.append(Vector3(0,0,1))
			cols.append(color);cols.append(color)
			if j>0:idx.append_array(PackedInt32Array([base-2,base-1,base,base,base-1,base+1]))
	var mat:=_mat("#ffffff",.89,.0)
	mat.vertex_color_use_as_albedo=true
	mat.cull_mode=BaseMaterial3D.CULL_DISABLED
	_mesh("SewnFabricPinkAndCreamScallopedAwning",_native_mesh(verts,norms,idx,cols),mat,Vector3.ZERO)
	_rod("AwningFrontMetalSupport",Vector3(X0-.10,F1+.30,Z1+.875),Vector3(X1+.10,F1+.30,Z1+.875),.025,frame)
	for x in [X0+.25,X0+2.,X0+4.,X1-.16]:
		_rod("AwningBracket",Vector3(x,F1+.32,Z1),Vector3(x,F1+.24,Z1+.80),.023,frame)
	for i in range(17):
		var x:float=X0+.10+float(i)*.40
		var bulb:=_sphere("MarqueeIncandescentBulb",Vector3(x,F1+.235,Z1+.84),.046,Vector3.ONE,[warm_neon,pink_neon,cyan_neon][i%3],12)
		bulb.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		neon_count+=1

func _build_signs()->void:
	var cx:float=(X0+X1)*.5-.15
	var cy:=4.36
	var sign_z:=Z1+.18
	_panel("MainArcadeSignPorcelainCase",Vector3(cx,cy,sign_z),5.55,1.70,.26,.14,dark)
	_panel("InsetIndigoSignPanel",Vector3(cx,cy,sign_z+.138),5.37,1.52,.035,.115,_mat("#18112c",.42,.10))
	_sign_halo("LocalSoftPinkCyanSignScattering",Vector3(cx,cy,sign_z+.169),Vector2(5.34,1.49),Vector2(5.08,1.25))
	_rounded_tube("RealCyanOuterNeonTube",Vector3(cx,cy,sign_z+.185),5.34,1.49,.18,.043,cyan_neon)
	_rounded_tube("RealPinkInnerNeonTube",Vector3(cx,cy,sign_z+.19),5.08,1.25,.145,.027,pink_neon)
	_text_mesh("ReadableRaisedMainChineseNeon","星光游戏厅",Vector3(cx+.45,cy,sign_z+.222),4.00,.77,pink_text)
	var planet:=Vector3(cx-2.0,cy+.025,sign_z+.225)
	_sphere("GoldenPlanetSignSymbol",planet,.31,Vector3(1.0,.96,.26),gold_neon,22)
	var orbit:=PackedVector3Array()
	for j in range(73):
		var a:=TAU*float(j)/72.
		var xx:=cos(a)*.46;var yy:=sin(a)*.105
		var q:=Vector3(xx*cos(.32)-yy*sin(.32),xx*sin(.32)+yy*cos(.32),.095+sin(a)*.030)+planet
		orbit.append(q)
	_tube("RealPlanetaryRingNeon",orbit,.020,warm_neon,10)
	_star("LittlePlanetSpark",planet+Vector3(.35,.38,.08),.075,warm_neon)
	_star("LittlePlanetSparkBlue",planet+Vector3(-.35,.23,.08),.054,cyan_neon)
	neon_count+=6
	var sx:=X1+.34
	var sz:=Z1-.11
	_panel("VerticalCornerSign",Vector3(sx,4.30,sz),.74,2.70,.27,.081,dark)
	_sign_halo("LocalSoftCornerSignScattering",Vector3(sx,4.30,sz+.149),Vector2(.61,2.55),Vector2(.60,2.54),true)
	_rounded_tube("VerticalPinkTubeFrame",Vector3(sx,4.30,sz+.162),.61,2.55,.10,.027,pink_neon)
	_text_mesh("TwentyFourHoursNumerals","24",Vector3(sx,5.09,sz+.190),.42,.44,cyan_neon)
	_text_mesh("TwentyFourHoursHour","小",Vector3(sx,4.32,sz+.190),.41,.44,cyan_neon)
	_text_mesh("TwentyFourHoursTime","时",Vector3(sx,3.56,sz+.190),.41,.44,cyan_neon)
	_box("CornerSideCyanBar",Vector3(sx+.375,4.30,sz),Vector3(.023,2.48,.16),cyan_neon).cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for y in [3.28,5.32]:
		_rod("SignWallMount",Vector3(X1-.04,y,sz-.03),Vector3(sx-.31,y,sz-.03),.037,frame)
	neon_count+=5
	_panel("CapsuleMarquee",Vector3(-3.65,2.23,Z1+1.01),1.04,.42,.11,.055,dark)
	_rounded_tube("CapsuleGoldTube",Vector3(-3.65,2.23,Z1+1.082),.91,.32,.05,.014,gold_neon)
	_text_mesh("CapsuleReadable","扭蛋",Vector3(-3.65,2.23,Z1+1.10),.55,.22,gold_neon)

func _window(p:Vector3,w:float,h:float,yaw:float,on:bool,color:String)->void:
	var r:=Basis(Vector3.UP,yaw)
	_panel("RecessedWindowJamb",p,w+.15,h+.13,.085,.035,dark,yaw)
	var glassmat:Material=(_emitting(color,.69) if on else _mat("#283752",.33,.16))
	_panel("WindowInteriorGlass",p+r*Vector3(0.,0.,.055),w,h,.035,.020,glassmat,yaw)
	var bar:=_box("WindowVerticalMullion",p+r*Vector3(0.,0.,.084),Vector3(.035,h,.045),frame)
	bar.rotation.y=yaw
	var sill:=_box("StoneWindowSill",p+r*Vector3(0.,-h*.5-.055,.083),Vector3(w+.17,.075,.18),weathered)
	sill.rotation.y=yaw
	if on:
		var slat:=_mat("#695470",.76,.0)
		for i in range(4):
			if i==3 and rng.randf()<.46:continue
			var item:=_box("WarmInteriorBlind",p+r*Vector3(0.,h*.33-float(i)*h*.085,.087),Vector3(w*.91,.018,.026),slat)
			item.rotation.y=yaw

func _build_upper()->void:
	_window(Vector3(-3.10,6.35,Z1-1.4+.017),.75,.84,0.,true,"#ffbe77")
	_window(Vector3(-1.93,6.35,Z1-1.4+.017),.75,.84,0.,false,"#3b4764")
	_window(Vector3(-.65,6.35,Z1-1.4+.017),.75,.84,0.,true,"#a989d8")
	_window(Vector3(X1+.012,4.40,-.62),.79,.84,PI*.5,true,"#ffc078")
	_window(Vector3(X1+.012,4.40,-2.10),.79,.84,PI*.5,false,"#4a5577")
	_window(Vector3(X1+.012,4.40,-3.42),.79,.84,PI*.5,true,"#f39dc1")
	_window(Vector3(X1-1.4+.012,6.35,-2.23),.69,.79,PI*.5,false,"#4a5577")
	_window(Vector3(X1-1.4+.012,6.35,-3.41),.69,.79,PI*.5,true,"#ffc483")
	# Air-conditioning condenser, mesh grille and utility down-pipes.
	_panel("SideCondenserCasing",Vector3(X1+.20,3.42,-1.58),.86,.63,.43,.065,weathered,PI*.5)
	var fan:=Vector3(X1+.435,3.42,-1.58)
	var circle:=PackedVector3Array()
	for j in range(49):
		var a:=TAU*float(j)/48.
		circle.append(fan+Vector3(0.,cos(a)*.238,sin(a)*.238))
	_tube("CondenserFanRim",circle,.022,dark,8)
	for i in range(6):
		var a:=PI*float(i)/6.
		_rod("CondenserGrille",fan+Vector3(.013,cos(a)*.218,sin(a)*.218),fan-Vector3(-.013,cos(a)*.218,sin(a)*.218),.010,frame)
	_rod("CopperWaterDownpipe",Vector3(X1+.094,.27,-4.01),Vector3(X1+.094,5.20,-4.01),.065,weathered)
	var pipe:=PackedVector3Array([Vector3(X1+.12,.24,-3.79),Vector3(X1+.12,3.36,-3.79),Vector3(X1+.12,3.45,-3.70),Vector3(X1+.12,3.45,-2.05)])
	_tube("ServiceConduit",pipe,.038,frame,8)
	# Real roof water tank, retaining bands, support frame and ladder.
	var tank:=Vector3(-2.90,F3+.96,-2.92)
	_cyl("GalvanisedRooftopTank",tank,.68,1.11,weathered,.68,32)
	_sphere("WaterTankDomedCap",tank+Vector3(0.,.56,0.),.68,Vector3(1.,.30,1.),weathered,24)
	for y in [-.43,.12,.45]:
		var path:=PackedVector3Array()
		for j in range(41):
			var a:=TAU*float(j)/40.
			path.append(tank+Vector3(cos(a)*.693,y,sin(a)*.693))
		_tube("TankRetainingBand",path,.022,frame,8)
	for x in [-.42,.42]:
		for z in [-.42,.42]:
			_rod("TankSupportLeg",Vector3(tank.x+x,F3+.14,tank.z+z),Vector3(tank.x+x,F3+.43,tank.z+z),.054,frame)
	for x in [-2.36,-2.10]:
		_rod("TankLadderRail",Vector3(x,F3+.12,-2.29),Vector3(x,F3+1.62,-2.29),.020,chrome,8)
	for j in range(6):
		_rod("TankLadderRung",Vector3(-2.36,F3+.24+float(j)*.24,-2.29),Vector3(-2.10,F3+.24+float(j)*.24,-2.29),.015,chrome,8)
	_panel("RoofVentBox",Vector3(-.65,F3+.35,-3.20),.72,.42,.62,.045,weathered)
	_cyl("RoofVentStack",Vector3(1.33,F2+.38,-3.18),.27,.36,weathered,.23,18)
	_sphere("VentRainCap",Vector3(1.33,F2+.57,-3.18),.29,Vector3(1.,.27,1.),frame,16)
	_panel("RoofServiceHatch",Vector3(1.54,F2+.38,-2.04),.62,.37,.76,.05,weathered)
	_rod("RadioAerial",Vector3(.48,F3+.11,-3.59),Vector3(.48,F3+1.55,-3.59),.022,chrome,8)
	for i in range(4):
		var y:float=F3+.82+float(i)*.19
		var a:float=.39-float(i)*.055
		_rod("AerialCrossBar",Vector3(.48-a,y,-3.59),Vector3(.48+a,y,-3.59),.012,chrome,8)
	_sphere("SmallAerialMarker",Vector3(.48,F3+1.60,-3.59),.036,Vector3.ONE,pink_neon,10)
	# The familiar rooftop bunny, made as a soft curved sculpted sign mascot.
	var mascot:=Vector3(.85,F2+1.26,.035)
	var cream:=_mat("#ecd9d4",.61,.04)
	var ears:=_mat("#e6a1bb",.65,.0)
	var eye:=_mat("#352a43",.46,.06)
	var cheek:=_mat("#dc809b",.72,.0)
	_panel("MascotRoofMount",Vector3(mascot.x,F2+.31,mascot.z),1.43,.26,.84,.075,dark)
	_sphere("RoundRooftopRabbitHead",mascot,.84,Vector3(1.05,.93,.81),cream,30)
	for s in [-1.,1.]:
		var ear:=_sphere("RooftopRabbitEar",mascot+Vector3(s*.38,1.04,-.035),.30,Vector3(.84,2.12,.70),cream,22)
		ear.rotation.z=-s*.15
		var lobe:=_sphere("VelvetInnerEar",mascot+Vector3(s*.38,1.06,.115),.21,Vector3(.65,2.05,.40),ears,18)
		lobe.rotation.z=-s*.15
		_sphere("RabbitBlackEye",mascot+Vector3(s*.29,.105,.639),.081,Vector3(.92,1.13,.52),eye,18)
		_sphere("SmallEyeCatchlight",mascot+Vector3(s*.29-.017,.130,.681),.021,Vector3.ONE,warm_neon,10)
		_sphere("RabbitCheek",mascot+Vector3(s*.48,-.15,.537),.126,Vector3(1.09,.62,.37),cheek,18)
	_sphere("RabbitMuzzle",mascot+Vector3(0.,-.20,.573),.215,Vector3(1.15,.66,.42),cream,18)
	_sphere("RabbitLittleNose",mascot+Vector3(0.,-.13,.686),.050,Vector3(1.,.68,.55),cheek,14)
	# Roof festoon string lights leave a warm silhouette under the cool rain.
	var wire:=PackedVector3Array()
	for i in range(33):
		var t:=float(i)/32.
		var p:=Vector3(X0+.28+4.18*t,F2+1.33-absf(sin(t*PI*3.))*.34,Z1-.56)
		wire.append(p)
		if i%3==1:
			_sphere("FestoonWarmBulb",p+Vector3(0.,-.065,.012),.053,Vector3(1.,1.15,1.),warm_neon,12)
	_tube("FestoonBlackWire",wire,.013,dark,8)
	for x in [X0+.28,X0+4.46]:
		_rod("FestoonSupportPost",Vector3(x,F2+.19,Z1-.56),Vector3(x,F2+1.38,Z1-.56),.019,frame,8)

func _build_arcades()->void:
	var palette:PackedStringArray=PackedStringArray(["#7d4bb8","#af457e","#318bb5","#c48236"])
	for i in range(4):
		var x:float=-2.85+float(i)*1.02
		var z:=-.79
		var m:=_mat(palette[i],.55,.13)
		_panel("VintageArcadeLowerCabinet",Vector3(x,Y+.50,z),.84,1.0,.88,.075,m)
		_panel("SlopingArcadeHeadCabinet",Vector3(x,Y+1.50,z-.14),.84,1.02,.63,.075,m)
		_panel("CRTScreenBezel",Vector3(x,Y+1.48,z+.193),.76,.65,.050,.044,dark)
		var sm:=ShaderMaterial.new()
		sm.shader=SCREEN
		sm.set_shader_parameter("variant",i)
		screen_materials.append(sm)
		var q:=QuadMesh.new();q.size=Vector2(.67,.54)
		var monitor:=_mesh("ActualRetroGameScreen",q,sm,Vector3(x,Y+1.48,z+.226))
		monitor.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		var marquee_tints:PackedStringArray=PackedStringArray(["#84549d","#b98151","#44809b","#a46751"])
		var marquee:=_emitting(marquee_tints[i],.26)
		marquee.roughness=.72
		marquee_materials.append(marquee)
		_panel("SmallSoftEnamelTopMarquee",Vector3(x,Y+1.90,z+.205),.74,.20,.04,.025,marquee)
		var control:=_box("TiltedArcadeControlDeck",Vector3(x,Y+1.07,z+.34),Vector3(.77,.079,.46),dark)
		control.rotation.x=-.14
		_rod("ArcadeJoystickShaft",Vector3(x-.20,Y+1.10,z+.34),Vector3(x-.20,Y+1.24,z+.34),.016,chrome)
		_sphere("ArcadeJoystickBall",Vector3(x-.20,Y+1.27,z+.34),.048,Vector3.ONE,pink_neon,12)
		for j in range(3):
			_cyl("ArcadeControlButton",Vector3(x+.025+float(j)*.13,Y+1.15,z+.35),.034,.024,[gold_neon,cyan_neon,pink_neon][j],.034,12)
		_box("CoinSlotAndReturn",Vector3(x,Y+.40,z+.454),Vector3(.10,.28,.028),chrome)
		_cyl("ArcadeStoolFoot",Vector3(x,Y+.038,z+1.03),.18,.066,dark,.18,16)
		_rod("ArcadeStoolStem",Vector3(x,Y+.055,z+1.03),Vector3(x,Y+.44,z+1.03),.035,chrome)
		_cyl("ArcadeSoftStoolSeat",Vector3(x,Y+.46,z+1.03),.21,.095,m,.20,20)
		arcade_count+=1
	for i in range(3):
		_box("CeilingNeonStrip",Vector3(-3.6+float(i)*2.3,F1-.17,-.28),Vector3(1.31,.055,.075),[pink_neon,cyan_neon,pink_neon][i]).cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for i in range(5):
		_star("InteriorLittleStar",Vector3(-1.03+float(i)*.48,2.40+float(i%2)*.13,Z0+.47),.12,[gold_neon,pink_neon,cyan_neon][i%3])

func _build_capsules()->void:
	var colors:PackedStringArray=PackedStringArray(["#e9b844","#d780b1","#67bb9c","#778dcd"])
	var ball_mats:Array[StandardMaterial3D]=[_mat("#e779a0",.58),_mat("#6dceef",.52),_mat("#f5d57b",.54),_mat("#82caa1",.56)]
	var grouped:Array[Array]=[[],[],[],[]]
	for i in range(2):
		for j in range(2):
			var x:float=-4.+float(i)*.62;var z:float=Z1+.55;var y:=Y+float(j)*.86
			var m:=_mat(colors[i*2+j],.46,.16)
			_panel("CapsuleRoundedShell",Vector3(x,y+.41,z),.58,.82,.58,.060,m)
			_panel("CapsuleDarkDisplayBed",Vector3(x,y+.54,z+.302),.46,.38,.023,.030,dark)
			for n in range(9):
				grouped[(n+i+j)%4].append(Vector3(x-.15+float(n%3)*.15,y+.40+floorf(float(n)/3.)*.105,z+.327))
			var glass:=_box("CapsuleGlassLip",Vector3(x,y+.54,z+.395),Vector3(.46,.38,.012),faint_glass)
			glass.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			var coin:=_cyl("CapsuleTurnKnob",Vector3(x-.09,y+.21,z+.313),.075,.034,chrome,.075,16)
			coin.rotation.x=PI*.5
			_box("CapsuleChute",Vector3(x+.13,y+.16,z+.315),Vector3(.16,.14,.026),dark)
	for k in range(grouped.size()):
		var mm:=MultiMesh.new();mm.transform_format=MultiMesh.TRANSFORM_3D
		var mesh:=SphereMesh.new();mesh.radius=.063;mesh.height=.126;mesh.radial_segments=10;mesh.rings=6
		mm.mesh=mesh
		mm.instance_count=grouped[k].size()
		var node:=MultiMeshInstance3D.new();node.name="ColoredCapsulesBatch%d"%k
		node.multimesh=mm;node.material_override=ball_mats[k]
		add_child(node)
		for n in range(mm.instance_count):
			mm.set_instance_transform(n,Transform3D(Basis.IDENTITY.scaled(Vector3(1.,1.,.72)),grouped[k][n]))

func _plant(p:Vector3,s:float)->void:
	var pot:=_mat("#746484",.75,.02)
	var soil:=_mat("#34262d",.93,.0)
	var plant_mat:Array[StandardMaterial3D]=[_mat("#337b66",.76),_mat("#478d70",.72),_mat("#275e59",.71)]
	_cyl("StreetCeramicPlanter",p+Vector3(0.,.17*s,0.),.18*s,.33*s,pot,.23*s,18)
	_cyl("DarkPlantSoil",p+Vector3(0.,.333*s,0.),.205*s,.018*s,soil,.205*s,18)
	for i in range(10):
		var a:float=float(i)*TAU/10.+rng.randf_range(-.20,.20)
		var tip:=p+Vector3(cos(a)*rng.randf_range(.20,.34)*s,rng.randf_range(.53,.74)*s,sin(a)*rng.randf_range(.20,.34)*s)
		_rod("PlantStem",p+Vector3(0.,.34*s,0.),tip,.013*s,plant_mat[i%3],6)
		var leaf:=_sphere("GlazedLeaf",tip,.12*s,Vector3(1.22,.34,1.73),plant_mat[i%3],12)
		leaf.rotation=Vector3(.20+sin(a)*.25,-a,.16*cos(a))

func _build_side_and_street()->void:
	# Raised board, exact original sidewalk position. Machine and kitten box
	# are intentionally absent here and implemented by the gameplay props.
	var board:=Vector3(-1.35,Y+.57,2.15)
	var a:=_panel("StreetWelcomeBoardFace",board+Vector3(0.,0.,.12),.73,.98,.052,.043,dark)
	a.rotation.x=-.22
	var b:=_panel("StreetWelcomeBoardBack",board-Vector3(0.,0.,.12),.72,.95,.052,.043,frame)
	b.rotation.x=.22
	_text_mesh("OpenWelcomeChinese","开门",board+Vector3(0.,.16,.18),.53,.23,cyan_neon)
	_text_mesh("WelcomeGuestsChinese","迎客",board+Vector3(0.,-.16,.22),.53,.23,warm_neon)
	for x in [-1.65,-1.05]:
		_rod("WelcomeBoardFoot",Vector3(x,Y+.01,1.91),Vector3(x,Y+.01,2.38),.024,frame)
	# Vending machine front is +X, leaving the actual right walking lane open.
	var vm:=Vector3(2.54,Y+.88,-1.90)
	var vending:=_mat("#b95061",.49,.18)
	_panel("VendingMachineRoundedMetal",vm,.93,1.74,.65,.073,vending,PI*.5)
	_panel("VendingLitDisplay",vm+Vector3(.348,.26,0.),.79,.86,.024,.041,_emitting("#c5e7ee",.76),PI*.5)
	var bottles:Array[StandardMaterial3D]=[_mat("#df678d",.53,.08),_mat("#efb469",.49,.08),_mat("#80c9a3",.53,.08),_mat("#71b5e0",.53,.08)]
	for row in range(3):
		_box("BottleShelf",vm+Vector3(.371,.01+float(row)*.26,0.),Vector3(.069,.021,.73),frame)
		for j in range(6):
			_cyl("VendingBottleSilhouette",vm+Vector3(.388,.11+float(row)*.26,-.304+float(j)*.12),.043,.16,bottles[(j+row)%4],.034,10)
	var vg:=_box("VendingClearGlassWindow",vm+Vector3(.457,.26,0.),Vector3(.014,.86,.78),faint_glass)
	vg.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_panel("VendingPickupHatch",vm+Vector3(.353,-.58,0.),.56,.23,.035,.04,dark,PI*.5)
	_panel("BlueVendingCompanion",Vector3(2.64,Y+.63,-3.0),.69,1.27,.63,.055,_mat("#497eaa",.49,.16),PI*.5)
	_panel("CompanionGoldenDisplay",Vector3(2.97,Y+.83,-3.0),.54,.53,.025,.04,warm_neon,PI*.5)
	_plant(Vector3(-2.42,Y,1.74),1.0)
	_plant(Vector3(3.08,Y,.20),.88)
	# Slender utility lamp and real suspended wires. Original entry lanes clear.
	var x:=-4.65;var z:=2.20
	_rod("StreetUtilityPole",Vector3(x,.13,z),Vector3(x,6.35,z),.087,weathered,14)
	for i in range(6):
		_cyl("PoleSafetyBand",Vector3(x,.30+float(i)*.192,z),.099,.105,(_mat("#b69a54",.75) if i%2==0 else dark),.099,12)
	for y in [5.55,6.02]:
		_rod("PowerCrossarm",Vector3(x-.51,y,z),Vector3(x+.51,y,z),.035,frame)
	_rod("StreetLampSupport",Vector3(x,3.49,z),Vector3(x+.49,3.76,z+.45),.032,frame)
	_cyl("StreetWarmLampHood",Vector3(x+.49,3.76,z+.45),.19,.14,frame,.10,16)
	_sphere("StreetWarmLampGlass",Vector3(x+.49,3.665,z+.45),.087,Vector3(1.,.64,1.),warm_neon,16)
	for spec in [[Vector3(x-.49,6.02,z),Vector3(-3.22,6.90,-.80),.37],[Vector3(x+.49,6.02,z),Vector3(-2.20,6.67,-.80),.41],[Vector3(x+.49,5.55,z),Vector3(-2.64,5.20,.68),.32]]:
		var p:=PackedVector3Array()
		for i in range(27):
			var t:=float(i)/26.
			var cable_start:Vector3=spec[0];var cable_end:Vector3=spec[1]
			p.append(cable_start.lerp(cable_end,t)-Vector3.UP*float(spec[2])*4.*t*(1.-t))
		_tube("SaggingPowerCable",p,.014,dark,7)

func animate(t:float,celebrate:float,reduced:bool)->void:
	var soft:float=1.0 if reduced else .982+.018*sin(t*.82)
	# No flashing, no sign strobing. The mild warm response is controlled by
	# the actual narrative rain-clear transition.
	pink_neon.emission_energy_multiplier=1.41*soft*(1.+.032*celebrate)
	pink_text.emission_energy_multiplier=1.60*soft*(1.+.025*celebrate)
	cyan_neon.emission_energy_multiplier=1.28*soft
	gold_neon.emission_energy_multiplier=1.30*(1.+.045*celebrate)
