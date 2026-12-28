extends RefCounted
## Original small sculptural story props, built as native Godot meshes.

static func paint(color:Color,roughness:float=.75,metal:float=0.,intensity:float=0.)->StandardMaterial3D:
	var m:=StandardMaterial3D.new()
	m.albedo_color=color
	m.roughness=roughness
	m.metallic=metal
	m.cull_mode=BaseMaterial3D.CULL_DISABLED
	if intensity>0.:
		m.emission_enabled=true
		m.emission=color
		m.emission_energy_multiplier=intensity
	return m

static func add_mesh(parent:Node3D,name_v:String,data:Mesh,material:Material)->MeshInstance3D:
	var mi:=MeshInstance3D.new()
	parent.add_child(mi); mi.name=name_v; mi.mesh=data; mi.material_override=material
	return mi

static func pivot(parent:Node3D,label:String,pos:Vector3)->Node3D:
	var n:=Node3D.new(); parent.add_child(n); n.name=label; n.position=pos
	return n

static func tri(st:SurfaceTool,a:Vector3,b:Vector3,c:Vector3,color:Color=Color.WHITE)->void:
	st.set_color(color); st.add_vertex(a); st.add_vertex(b); st.add_vertex(c)

# Five broad golden points meet a hand-beveled, gently domed core. Face normals
# are kept coherent so it reads as a golden talisman rather than a flat icon.
static func star(parent:Node3D)->Node3D:
	var star_root:=pivot(parent,"FallenStar",Vector3.ZERO)
	var metal:=paint(Color("ffb13f"),.33,.31,.62)
	var face:=paint(Color("ffcf68"),.34,.12,.86)
	var edge:=paint(Color("D48C31"),.39,.40,.50)
	var verts: Array[Vector3]=[]
	for i in range(10):
		var angle:=PI/2.0+TAU*i/10.0
		var r:=.302 if i%2==0 else .141
		verts.append(Vector3(cos(angle)*r,sin(angle)*r,0))
	var f:=SurfaceTool.new(); f.begin(Mesh.PRIMITIVE_TRIANGLES)
	var e:=SurfaceTool.new(); e.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in range(verts.size()):
		var j:=(i+1)%verts.size()
		var a:=verts[i]; var b:=verts[j]
		var A:=a*.86+Vector3(0,0,.046)
		var B:=b*.86+Vector3(0,0,.046)
		tri(f,Vector3(0,0,.088),B,A)
		tri(e,A,B,a);tri(e,a,B,b)
		var backa:=a*.80-Vector3(0,0,.041)
		var backb:=b*.80-Vector3(0,0,.041)
		tri(f,Vector3(0,0,-.074),backa,backb)
		tri(e,backa,a,b);tri(e,backa,b,backb)
	f.generate_normals();e.generate_normals()
	add_mesh(star_root,"DomedStar",f.commit(),face)
	add_mesh(star_root,"BurnishedBevel",e.commit(),edge)
	# Minuscule inner ornament, just enough warmth to show the core's sphere.
	var core_mesh:=SphereMesh.new();core_mesh.radius=.068;core_mesh.height=.136;core_mesh.radial_segments=16;core_mesh.rings=8
	var core:=add_mesh(star_root,"LivingCore",core_mesh,metal)
	core.scale=Vector3(1.,1.,.31);core.position.z=.075
	return star_root

static func mound(parent:Node3D,center:Vector3)->Node3D:
	var root:=pivot(parent,"SnoringSnowdrift",center)
	# Irregular drifting snow continuous across three lobes, with a scalloped
	# contact silhouette. Top snow is soft blue-white; compressed edges cool.
	var m:=paint(Color.WHITE,.93)
	m.vertex_color_use_as_albedo=true
	var rings:Array[PackedVector3Array]=[]
	var tint:Array[PackedColorArray]=[]
	const N:=40
	for j in range(11):
		var ratio:=float(j)/10.
		var r:=1.-ratio
		var h:float=sin(ratio*PI*.51)*.40
		var ring:=PackedVector3Array()
		var cols:=PackedColorArray()
		for i in range(N):
			var a:=TAU*float(i)/N
			var uneven:=1.+.09*cos(3.*a+1.5)+.05*sin(5.*a+.9)
			var bump:float=.046*sin(a*2.+.7)*sin(ratio*PI)+.029*sin(4.*a+.5)*r
			var pos:=Vector3(cos(a)*(.395*r+.002)*uneven+.082*ratio,h+bump,sin(a)*(.313*r+.002)*uneven-.036*ratio)
			ring.push_back(pos)
			var col:=Color("8dacce").lerp(Color("f0f4ff"),smoothstep(.05,.7,ratio))
			col=col.srgb_to_linear()*(.91+.09*sin(3.*a+j*.7))
			cols.push_back(col)
		rings.push_back(ring);tint.push_back(cols)
	var s:=SurfaceTool.new();s.begin(Mesh.PRIMITIVE_TRIANGLES)
	s.set_smooth_group(0)
	for j in range(rings.size()-1):
		for i in range(N):
			var k:=(i+1)%N
			for ix in [Vector2i(j,i),Vector2i(j+1,k),Vector2i(j+1,i),Vector2i(j,i),Vector2i(j,k),Vector2i(j+1,k)]:
				s.set_color(tint[ix.x][ix.y])
				s.set_uv(Vector2(float(ix.y)/N,float(ix.x)/10.))
				s.add_vertex(rings[ix.x][ix.y])
	s.generate_normals()
	add_mesh(root,"PillowedDrift",s.commit(),m)
	return root

