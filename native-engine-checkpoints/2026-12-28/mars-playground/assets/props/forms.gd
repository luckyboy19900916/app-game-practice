extends RefCounted
## Native authored round-edged playground fittings, swept profiles and sculpted children’s toys.

static func mat(color:String,roughness:float=.66,metallic:float=0.,glow:float=0.)->StandardMaterial3D:
	var m:=StandardMaterial3D.new()
	m.albedo_color=Color(color);m.roughness=roughness;m.metallic=metallic
	m.cull_mode=BaseMaterial3D.CULL_DISABLED
	if glow>0.:
		m.emission_enabled=true;m.emission=Color(color);m.emission_energy_multiplier=glow
	return m

static func pivot(parent:Node3D,label:String,pos:Vector3=Vector3.ZERO)->Node3D:
	var n:=Node3D.new();parent.add_child(n);n.name=label;n.position=pos;return n

static func add(parent:Node3D,label:String,mesh:Mesh,material:Material,pos:Vector3=Vector3.ZERO)->MeshInstance3D:
	var mi:=MeshInstance3D.new();parent.add_child(mi);mi.name=label;mi.mesh=mesh;mi.material_override=material;mi.position=pos
	return mi

static func grid(parent:Node3D,label:String,rings:Array,material:Material,colors:Array=[])->MeshInstance3D:
	var n:int=rings[0].size();var m:=rings.size()
	var vertices:=PackedVector3Array();var normals:=PackedVector3Array();var uv:=PackedVector2Array();var cols:=PackedColorArray();var indices:=PackedInt32Array()
	for j in range(m):
		for k in range(n+1):
			var i:=k%n
			var a:Vector3=rings[j][(i+1)%n]-rings[j][posmod(i-1,n)]
			var b:Vector3=rings[mini(j+1,m-1)][i]-rings[maxi(j-1,0)][i]
			var norm:Vector3=a.cross(b).normalized()
			if norm.length_squared()<.5:norm=Vector3.UP
			vertices.append(rings[j][i]);normals.append(norm);uv.append(Vector2(float(k)/n,float(j)/maxf(1,m-1)))
			if not colors.is_empty():cols.append(colors[j][i])
	for j in range(m-1):
		for i in range(n):
			var a:=j*(n+1)+i;var b:=a+n+1
			indices.append_array(PackedInt32Array([a,a+1,b,b,a+1,b+1]))
	var data:Array=[];data.resize(Mesh.ARRAY_MAX)
	data[Mesh.ARRAY_VERTEX]=vertices;data[Mesh.ARRAY_NORMAL]=normals;data[Mesh.ARRAY_TEX_UV]=uv;data[Mesh.ARRAY_INDEX]=indices
	if not colors.is_empty():data[Mesh.ARRAY_COLOR]=cols
	var mesh:=ArrayMesh.new();mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,data)
	return add(parent,label,mesh,material)

# Cross sections y, radius_x, radius_z, forward offset.
static func lathe(parent:Node3D,label:String,profiles:Array,material:Material,segments:int=48)->MeshInstance3D:
	var rows:Array=[]
	for p in profiles:
		var ring:=PackedVector3Array()
		for i in range(segments):
			var a:=TAU*i/segments
			ring.append(Vector3(p.y*sin(a),p.x,p.z*cos(a)+p.w))
		rows.append(ring)
	return grid(parent,label,rows,material)

# Transported curved pipe, ideal for inset bezel seams and gingerbread trim.
static func tube(parent:Node3D,label:String,path:Array,radii:Array,material:Material,sides:int=9)->MeshInstance3D:
	var rows:Array=[]
	var ref:=Vector3.ZERO
	for i in range(path.size()):
		var dir:Vector3=(path[mini(path.size()-1,i+1)]-path[maxi(0,i-1)]).normalized()
		if i==0:ref=Vector3.FORWARD if absf(dir.dot(Vector3.FORWARD))<.88 else Vector3.UP
		ref=(ref-dir*ref.dot(dir)).normalized()
		var second:=ref.cross(dir).normalized()
		var ring:=PackedVector3Array()
		for j in range(sides):
			var a:=TAU*j/sides
			ring.append(path[i]+(cos(a)*ref+sin(a)*second)*float(radii[i]))
		rows.append(ring)
	return grid(parent,label,rows,material)

static func xy_ring(parent:Node3D,label:String,radius:float,width:float,material:Material,height:float=.0)->MeshInstance3D:
	var path:Array=[];var r:Array=[]
	for j in range(73):
		var t:=TAU*j/72.
		path.push_back(Vector3(radius*cos(t),radius*sin(t),height));r.push_back(width)
	return tube(parent,label,path,r,material,12)

static func orb(parent:Node3D,label:String,pos:Vector3,size:Vector3,material:Material)->MeshInstance3D:
	var mesh:=SphereMesh.new();mesh.radial_segments=20;mesh.rings=12;mesh.radius=.5;mesh.height=1.
	var mi:=add(parent,label,mesh,material,pos);mi.scale=size
	return mi

static func cylinder(parent:Node3D,label:String,pos:Vector3,radius:float,height:float,material:Material,top:float=-1.,segments:int=40)->MeshInstance3D:
	var c:=CylinderMesh.new(); c.bottom_radius=radius;c.top_radius=radius if top<0. else top;c.height=height;c.radial_segments=segments;c.rings=1
	return add(parent,label,c,material,pos)

static func lamp(parent:Node3D,label:String,pos:Vector3,color:String,energy:float,reach:float)->OmniLight3D:
	var l:=OmniLight3D.new();parent.add_child(l);l.name=label;l.position=pos;l.light_color=Color(color);l.light_energy=energy;l.omni_range=reach;l.shadow_enabled=false
	return l

# Beveled rounded wooden/metal board with top at size.y/2.
static func board(parent:Node3D,label:String,pos:Vector3,size:Vector3,radius:float,material:Material)->MeshInstance3D:
	var rows:Array=[]
	var bevel:=minf(size.y*.32,radius*.36)
	for p in [Vector2(-size.y*.5,bevel),Vector2(-size.y*.5+bevel,0.),Vector2(size.y*.5-bevel,0.),Vector2(size.y*.5,bevel)]:
		var ring:=PackedVector3Array()
		for s in range(4):
			var a0:=float(s)*PI*.5
			var sx:=1. if s in [0,1] else -1.
			var sz:=1. if s in [0,3] else -1.
			var rr:=maxf(.001,radius-p.y)
			var x0:=maxf(0.,size.x*.5-radius)
			var z0:=maxf(0.,size.z*.5-radius)
			for i in range(6):
				var a:=a0+(PI*.5)*float(i)/5.
				ring.append(Vector3(sx*x0+sin(a)*rr,p.x,sz*z0+cos(a)*rr))
		rows.push_back(ring)
	# End caps as concentric rings keep the top and bottom comfortably rounded.
	var cap0:=PackedVector3Array();var cap1:=PackedVector3Array()
	for v in rows[0]:cap0.append(Vector3(v.x*.001,v.y,v.z*.001))
	for v in rows[-1]:cap1.append(Vector3(v.x*.001,v.y,v.z*.001))
	rows.push_front(cap0);rows.push_back(cap1)
	var mi:=grid(parent,label,rows,material);mi.position=pos;return mi

static func rod(parent:Node3D,label:String,a:Vector3,b:Vector3,width:float,material:Material)->MeshInstance3D:
	var g:=CylinderMesh.new();g.bottom_radius=width;g.top_radius=width;g.height=a.distance_to(b);g.radial_segments=12;g.rings=1
	var mi:=add(parent,label,g,material,(a+b)*.5)
	mi.quaternion=Quaternion(Vector3.UP,(b-a).normalized());return mi


