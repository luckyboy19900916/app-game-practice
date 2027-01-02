extends RefCounted
## Small native mesh library for the handcrafted room.
const SURFACE=preload("res://assets/props/room-craft.gdshader")

static func mat(hex:String,kind:int=0)->ShaderMaterial:
	var m:=ShaderMaterial.new()
	m.shader=SURFACE
	m.set_shader_parameter("tint",Color(hex))
	m.set_shader_parameter("kind",kind)
	return m

static func pivot(parent:Node3D,label:String,at:Vector3=Vector3.ZERO)->Node3D:
	var n:=Node3D.new()
	parent.add_child(n);n.name=label;n.position=at
	return n

static func add(parent:Node3D,label:String,mesh:Mesh,material:Material,at:Vector3=Vector3.ZERO)->MeshInstance3D:
	var m:=MeshInstance3D.new()
	parent.add_child(m);m.name=label;m.mesh=mesh;m.material_override=material;m.position=at
	return m

static func rings(parent:Node3D,label:String,rows:Array,material:Material)->MeshInstance3D:
	var n:int=rows[0].size();var m:int=rows.size()
	var vs:=PackedVector3Array();var ns:=PackedVector3Array();var uv:=PackedVector2Array();var ids:=PackedInt32Array()
	for j in range(m):
		for k in range(n+1):
			var i:=k%n
			var arc:Vector3=rows[j][(i+1)%n]-rows[j][posmod(i-1,n)]
			var along:Vector3=rows[mini(j+1,m-1)][i]-rows[maxi(j-1,0)][i]
			var normal:=arc.cross(along).normalized()
			if normal.length_squared()<.01:normal=Vector3.UP
			vs.append(rows[j][i]);ns.append(normal);uv.append(Vector2(float(k)/n,float(j)/maxi(m-1,1)))
	for j in range(m-1):
		for i in range(n):
			var a:=j*(n+1)+i;var b:=a+n+1
			ids.append_array(PackedInt32Array([a,b,a+1,a+1,b,b+1]))
	var data:Array=[];data.resize(Mesh.ARRAY_MAX)
	data[Mesh.ARRAY_VERTEX]=vs;data[Mesh.ARRAY_NORMAL]=ns;data[Mesh.ARRAY_TEX_UV]=uv;data[Mesh.ARRAY_INDEX]=ids
	var mesh:=ArrayMesh.new();mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,data)
	return add(parent,label,mesh,material)

static func lathe(parent:Node3D,label:String,at:Vector3,profile:Array,material:Material,n:int=48)->MeshInstance3D:
	var rows:Array=[]
	for p in profile:
		var ring:=PackedVector3Array()
		for i in range(n):
			var a:=TAU*float(i)/n
			ring.append(Vector3(float(p.x)*sin(a),float(p.y),float(p.x)*cos(a)))
		rows.append(ring)
	var m:=rings(parent,label,rows,material);m.position=at
	return m

static func pillow(parent:Node3D,label:String,at:Vector3,size:Vector3,material:Material,shape:float=4.3)->MeshInstance3D:
	var rows:Array=[]
	for p in [Vector2(.002,-.49),Vector2(.82,-.48),Vector2(.96,-.37),Vector2(1.,-.20),Vector2(1.,.19),Vector2(.96,.37),Vector2(.80,.48),Vector2(.002,.51)]:
		var row:=PackedVector3Array()
		for i in range(48):
			var a:=TAU*float(i)/48.
			var sx:=sin(a);var cz:=cos(a)
			row.append(Vector3(signf(sx)*pow(absf(sx),2./shape)*size.x*.5*p.x,p.y*size.y,signf(cz)*pow(absf(cz),2./shape)*size.z*.5*p.x))
		rows.append(row)
	var m:=rings(parent,label,rows,material);m.position=at
	return m

static func tube(parent:Node3D,label:String,path:Array,radius:float,material:Material,n:int=7)->MeshInstance3D:
	var rows:Array=[]
	var ref:=Vector3.ZERO
	for i in range(path.size()):
		var dir:Vector3=(path[mini(path.size()-1,i+1)]-path[maxi(0,i-1)]).normalized()
		if i==0:ref=Vector3.FORWARD if absf(dir.z)<.85 else Vector3.RIGHT
		ref=(ref-dir*ref.dot(dir)).normalized()
		var side:=dir.cross(ref).normalized()
		var row:=PackedVector3Array()
		for k in range(n):
			var a:=TAU*k/n
			row.append(path[i]+radius*(ref*cos(a)+side*sin(a)))
		rows.append(row)
	return rings(parent,label,rows,material)

static func rod(parent:Node3D,label:String,a:Vector3,b:Vector3,r:float,material:Material,top:float=-1.)->MeshInstance3D:
	var g:=CylinderMesh.new();g.height=a.distance_to(b);g.radial_segments=14;g.rings=1;g.bottom_radius=r;g.top_radius=r if top<0. else top
	var m:=add(parent,label,g,material,(a+b)*.5);m.quaternion=Quaternion(Vector3.UP,(b-a).normalized())
	return m

static func orb(parent:Node3D,label:String,at:Vector3,size:Vector3,material:Material)->MeshInstance3D:
	var g:=SphereMesh.new();g.radial_segments=20;g.rings=12;g.radius=.5;g.height=1.
	var m:=add(parent,label,g,material,at);m.scale=size;return m

static func oval_seam(parent:Node3D,label:String,at:Vector3,rx:float,rz:float,r:float,material:Material,shape:float=2.)->MeshInstance3D:
	var path:Array=[]
	for i in range(65):
		var a:=TAU*i/64.
		path.append(at+Vector3(signf(sin(a))*pow(absf(sin(a)),2./shape)*rx,0.,signf(cos(a))*pow(absf(cos(a)),2./shape)*rz))
	return tube(parent,label,path,r,material,6)

static func board(parent:Node3D,label:String,at:Vector3,size:Vector3,material:Material)->MeshInstance3D:
	return pillow(parent,label,at,size,material,12.)

# Rounded pointed leaf with true folded veins, split-edge lobes and a curved stem.
static func leaf(parent:Node3D,label:String,start:Vector3,dir:Vector3,length:float,width:float,arch:float,scalloped:bool,material:Material)->MeshInstance3D:
	var vs:=PackedVector3Array();var ns:=PackedVector3Array();var uv:=PackedVector2Array();var idx:=PackedInt32Array()
	var forward:=Vector3(dir.x,0,dir.z).normalized()
	var side:=Vector3(forward.z,0,-forward.x)
	for i in range(17):
		var t:=float(i)/16.
		var w:=maxf(.002,width*pow(sin(PI*t),.74))
		if scalloped:w*=.77+.23*absf(sin(t*PI*6.))
		var center:=start+forward*length*t+Vector3.UP*(arch*sin(t*PI*.92)+dir.y*t)
		for j in range(5):
			var a:=float(j)*.5-1.
			var p:=center+side*w*a+Vector3.DOWN*(absf(a)*w*.15)
			vs.append(p);uv.append(Vector2(float(j)/4.,t));ns.append(Vector3.UP)
	# A smooth leaf normal is genuinely bent along the longitudinal arch and across the crease.
	for i in range(17):
		for j in range(5):
			var across:Vector3=vs[i*5+mini(j+1,4)]-vs[i*5+maxi(j-1,0)]
			var along:Vector3=vs[mini(i+1,16)*5+j]-vs[maxi(i-1,0)*5+j]
			var normal:=along.cross(across).normalized()
			if normal.y<0.:normal=-normal
			if normal.length_squared()>.1:ns[i*5+j]=normal
	for i in range(16):
		for j in range(4):
			var a:=i*5+j;idx.append_array(PackedInt32Array([a,a+5,a+1,a+1,a+5,a+6]))
	var data:Array=[];data.resize(Mesh.ARRAY_MAX);data[Mesh.ARRAY_VERTEX]=vs;data[Mesh.ARRAY_NORMAL]=ns;data[Mesh.ARRAY_TEX_UV]=uv;data[Mesh.ARRAY_INDEX]=idx
	var mesh:=ArrayMesh.new();mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,data)
	return add(parent,label,mesh,material)
