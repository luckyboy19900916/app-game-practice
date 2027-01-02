extends RefCounted
# The two sides of the mantle, tapered cephalic fins, eyes and tail have
# independent sections, but share one animated skin and one draw per animal.
var verts=PackedVector3Array()
var normals=PackedVector3Array()
var params=PackedVector2Array()
var roles=PackedVector2Array()
var indices=PackedInt32Array()
func put(p:Vector3,n:Vector3,u:float,v:float,part:float,w:float):
	verts.append(p)
	normals.append(n.normalized())
	params.append(Vector2(u,v))
	roles.append(Vector2(part,w))

func face(k:int,d:int,reverse:bool=false):
	if reverse:indices.append_array(PackedInt32Array([k,k+d,k+1,k+1,k+d,k+d+1]))
	else:indices.append_array(PackedInt32Array([k,k+1,k+d,k+1,k+d+1,k+d]))

func web(x:float,v:float,side:float)->Vector3:
	var a=minf(absf(x),1.)
	var cap=pow(maxf(.00001,1.-a*a),.66)
	var nose=-.395+.535*pow(a,1.37)-.054*exp(-pow((a-.16)*9.,2.))
	var chord=(.97-.69*pow(a,.69)+.118*exp(-a*a*27.))*cap+.0014
	var z=nose+v*chord
	var shell=pow(maxf(0.,sin(v*PI)),.605)
	var thickness=.0105+.123*exp(-a*a*18.)+.027*(1.-a)
	var y=side*shell*cap*thickness
	y+=cap*(.044-.061*v)*sin(PI*v)+.051*a*a
	y+=.010*sin(a*34.+v*2.)*pow(v,4.)*cap
	return Vector3(x,y,z)

func wing(nx:int,nz:int):
	for sign_y in [1.,-1.]:
		for i in nz+1:
			var v=float(i)/nz
			for j in nx+1:
				var x=sin((float(j)/nx-.5)*PI)
				var p=web(x,v,sign_y)
				var dx=web(x+.001,v,sign_y)-web(x-.001,v,sign_y)
				var dz=web(x,v+.0006,sign_y)-web(x,v-.0006,sign_y)
				var n=dz.cross(dx)*sign_y
				put(p,n,x,v,0.,sign_y)
				if i>0 and j>0:face(verts.size()-nx-3,nx+1,sign_y<0.)

func bead(center:Vector3,scale_v:Vector3,part:float):
	for i in 9:
		var theta=PI*i/8.
		for j in 13:
			var phi=TAU*j/12.
			var normal=Vector3(cos(phi)*sin(theta),cos(theta),sin(phi)*sin(theta))
			put(center+normal*scale_v,normal/scale_v,float(j)/12.,float(i)/8.,part,.0)
			if i>0 and j>0:face(verts.size()-15,13,true)

func spine(code:int,sign_x:float,t:float)->Vector3:
	if code==1:
		return Vector3(sign_x*(.151+.042*sin(PI*t)-.078*t),-.013+.057*t*t-.040*sin(t*PI),-.315-.311*t)
	if code==2:
		return Vector3(.0,.023+.043*sin(t*PI*1.3),.40+1.266*t)
	if code==3:
		return Vector3(sign_x*(.043+.129*t+.012*sin(PI*t)),.015+.132*t,.38+.613*t)
	return Vector3(.0,.07+.075*sin(PI*t),.022+.473*t)

func tendril(code:int,k:float,count:int):
	for i in count+1:
		var t=float(i)/count
		var p=spine(code,k,t)
		var axis=(spine(code,k,t+.002)-spine(code,k,t-.002)).normalized()
		var right=Vector3.UP.cross(axis).normalized()
		var up=axis.cross(right)
		var w=.08
		var h=.08
		match code:
			1:
				w=.081-.068*t
				h=.046-.026*t
			2:
				w=.034-.031*t+.034*exp(-pow((t-.935)*26.,2.))
				h=w*(.674-.38*t)
			3:
				w=.052*(1.-pow(t,4.))
				h=.006
			4:
				w=.057*(1.-.96*t)
				h=.125*pow(sin(PI*t),2.)+.013
		for j in 11:
			var phi=TAU*j/10.
			var off=right*cos(phi)*w+up*sin(phi)*h
			put(p+off,right*cos(phi)*h+up*sin(phi)*w,t,j/10.,code,k)
			if i>0 and j>0:face(verts.size()-13,11,true)

func make(close_up:bool)->ArrayMesh:
	wing(64 if close_up else 32,22 if close_up else 11)
	tendril(2,1.,38 if close_up else 19)
	tendril(4,1.,13)
	for k in [-1.,1.]:
		tendril(1,k,11)
		tendril(3,k,18)
		var e=Vector3(.191*k,.054,-.277)
		bead(e,Vector3(.047,.044,.058),5.)
		bead(e+Vector3(k*.020,.005,-.011),Vector3(.038,.036,.04),6.)
		bead(e+Vector3(k*.042,.03,-.023),Vector3(.011,.01,.012),7.)
	var buf=[]
	buf.resize(Mesh.ARRAY_MAX)
	buf[Mesh.ARRAY_VERTEX]=verts
	buf[Mesh.ARRAY_NORMAL]=normals
	buf[Mesh.ARRAY_TEX_UV]=params
	buf[Mesh.ARRAY_TEX_UV2]=roles
	buf[Mesh.ARRAY_INDEX]=indices
	var mesh=ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,buf)
	mesh.custom_aabb=AABB(Vector3(-1.22,-.74,-.95),Vector3(2.44,1.61,2.78))
	return mesh
