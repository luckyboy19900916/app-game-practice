extends RefCounted
## Native soft-edged arcade props. Mesh grids use explicitly outward shading normals.
const PAINT=preload("res://assets/props/finish.gdshader")
static func mat(hex:String,kind:int=0,glow:float=0.)->ShaderMaterial:
	var m:=ShaderMaterial.new();m.shader=PAINT;m.set_shader_parameter("tint",Color(hex));m.set_shader_parameter("kind",kind);m.set_shader_parameter("glow",glow);return m
static func pivot(parent:Node3D,label:String,at:Vector3=Vector3.ZERO)->Node3D:
	var n:=Node3D.new();parent.add_child(n);n.name=label;n.position=at;return n
static func add(parent:Node3D,label:String,mesh:Mesh,material:Material,at:Vector3=Vector3.ZERO)->MeshInstance3D:
	var m:=MeshInstance3D.new();parent.add_child(m);m.name=label;m.mesh=mesh;m.material_override=material;m.position=at;return m
static func rings(parent:Node3D,label:String,rows:Array,material:Material)->MeshInstance3D:
	var n:int=rows[0].size();var m:=rows.size()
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
	var data:Array=[];data.resize(Mesh.ARRAY_MAX);data[Mesh.ARRAY_VERTEX]=vs;data[Mesh.ARRAY_NORMAL]=ns;data[Mesh.ARRAY_TEX_UV]=uv;data[Mesh.ARRAY_INDEX]=ids
	var mesh:=ArrayMesh.new();mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,data)
	return add(parent,label,mesh,material)
# Layered rounded rectangular mesh. Broad faces remain flat while corners and
# edges have a small real bevel, rather than relying on a normal map.
static func soft_box(parent:Node3D,label:String,at:Vector3,size:Vector3,radius:float,material:Material)->MeshInstance3D:
	var r:=minf(radius,minf(size.x,size.z)*.49);var bevel:=minf(r*.73,size.y*.30)
	var rows:Array=[]
	for level in [Vector3(-size.y*.5,bevel,1),Vector3(-size.y*.5+bevel*.38,bevel*.33,1),Vector3(-size.y*.5+bevel,0,1),Vector3(size.y*.5-bevel,0,1),Vector3(size.y*.5-bevel*.38,bevel*.33,1),Vector3(size.y*.5,bevel,1)]:
		var row:=PackedVector3Array()
		for quadrant in range(4):
			var a0:=quadrant*PI*.5
			var sx:=1. if quadrant<2 else -1.
			var sz:=1. if quadrant==0 or quadrant==3 else -1.
			for k in range(6):
				var a:=a0+PI*.5*k/5.
				row.append(Vector3(sx*(size.x*.5-r)+sin(a)*maxf(.0005,r-level.y),level.x,sz*(size.z*.5-r)+cos(a)*maxf(.0005,r-level.y)))
		rows.append(row)
	var bot:=PackedVector3Array();var top:=PackedVector3Array()
	for v in rows[0]:bot.append(Vector3(v.x*.0005,v.y,v.z*.0005))
	for v in rows[-1]:top.append(Vector3(v.x*.0005,v.y,v.z*.0005))
	rows.push_front(bot);rows.push_back(top)
	var m:=rings(parent,label,rows,material);m.position=at;return m
static func orb(parent:Node3D,label:String,at:Vector3,size:Vector3,material:Material)->MeshInstance3D:
	var g:=SphereMesh.new();g.radial_segments=24;g.rings=14;g.radius=.5;g.height=1.
	var m:=add(parent,label,g,material,at);m.scale=size;return m
static func box(parent:Node3D,label:String,at:Vector3,size:Vector3,material:Material)->MeshInstance3D:
	var b:=BoxMesh.new();b.size=size;return add(parent,label,b,material,at)
static func rod(parent:Node3D,label:String,a:Vector3,b:Vector3,r:float,material:Material,top:float=-1.,sides:int=16)->MeshInstance3D:
	var g:=CylinderMesh.new();g.height=a.distance_to(b);g.radial_segments=sides;g.rings=1;g.bottom_radius=r;g.top_radius=r if top<0. else top
	var m:=add(parent,label,g,material,(a+b)*.5);m.quaternion=Quaternion(Vector3.UP,(b-a).normalized());return m
static func tube(parent:Node3D,label:String,path:Array,radius:float,material:Material,n:int=8)->MeshInstance3D:
	var rows:Array=[];var ref:=Vector3.ZERO
	for i in range(path.size()):
		var dir:Vector3=(path[mini(path.size()-1,i+1)]-path[maxi(0,i-1)]).normalized()
		if i==0:ref=Vector3.FORWARD if absf(dir.z)<.85 else Vector3.RIGHT
		ref=(ref-dir*ref.dot(dir)).normalized();var side:=dir.cross(ref).normalized()
		var row:=PackedVector3Array()
		for k in range(n):
			var a:=TAU*k/n;row.append(path[i]+radius*(ref*cos(a)+side*sin(a)))
		rows.append(row)
	return rings(parent,label,rows,material)
static func cylinder(parent:Node3D,label:String,at:Vector3,r:float,h:float,material:Material,top:float=-1.)->MeshInstance3D:
	var g:=CylinderMesh.new();g.bottom_radius=r;g.top_radius=r if top<0 else top;g.height=h;g.radial_segments=32;return add(parent,label,g,material,at)
static func lathe(parent:Node3D,label:String,at:Vector3,profile:Array,material:Material,n:int=40)->MeshInstance3D:
	var rows:Array=[]
	for p in profile:
		var row:=PackedVector3Array()
		for j in range(n):
			var a:=TAU*j/n;row.append(Vector3(p.x*sin(a),p.y,p.x*cos(a)))
		rows.append(row)
	var m:=rings(parent,label,rows,material);m.position=at;return m
static func star(parent:Node3D,label:String,at:Vector3,r:float,thick:float,material:Material)->MeshInstance3D:
	var outline:=PackedVector2Array()
	for i in range(10):
		var a:=TAU*i/10.;var len:=r*(1. if i%2==0 else .49)
		outline.append(Vector2(len*sin(a),len*cos(a)))
	var rows:Array=[]
	for p in [Vector2(.002,-thick*.5),Vector2(.88,-thick*.5),Vector2(1.,0),Vector2(.88,thick*.5),Vector2(.002,thick*.5)]:
		var row:=PackedVector3Array()
		for q in outline:row.append(Vector3(q.x*p.x,q.y*p.x,p.y))
		rows.append(row)
	var m:=rings(parent,label,rows,material);m.position=at;return m
static func lamp(parent:Node3D,label:String,at:Vector3,hex:String,energy:float,reach:float)->OmniLight3D:
	var l:=OmniLight3D.new();parent.add_child(l);l.name=label;l.position=at;l.light_color=Color(hex);l.light_energy=energy;l.omni_range=reach;l.omni_attenuation=1.4;l.shadow_enabled=false;return l
static func sign(parent:Node3D,label:String,at:Vector3,content:String,px:int,pixel:float,hex:String,yaw:float=0.)->Label3D:
	var l:=Label3D.new();parent.add_child(l);l.name=label;l.position=at;l.rotation.y=yaw;l.text=content
	var font:=SystemFont.new();font.font_names=PackedStringArray(["Microsoft YaHei UI","SimHei","KaiTi","Arial"]);font.font_weight=500
	l.font=font;l.font_size=px;l.pixel_size=pixel;l.modulate=Color(hex);l.outline_size=3;l.outline_modulate=Color("#693e58");l.shaded=false
	return l
