extends Node3D
# One static batch for both abutments, including the outer mountain returns.
var road
var mesh:=ImmediateMesh.new()
var rng:=RandomNumberGenerator.new()
var edge:=139.
var axis:=-1.
const UP:=Vector3.UP

func build(track):
	road=track
	rng.seed=63112
	var inst:=MeshInstance3D.new()
	var mat:=StandardMaterial3D.new()
	mat.cull_mode=BaseMaterial3D.CULL_DISABLED
	mat.vertex_color_use_as_albedo=true
	mat.vertex_color_is_srgb=true
	mat.roughness=.95
	mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLES,mat)
	for s in [139.,179.]:
		edge=s
		axis=-1. if s<150. else 1.
		bank()
	mesh.surface_end()
	inst.mesh=mesh
	add_child(inst)

func dice(a:float,b:float)->float:
	return rng.randf_range(a,b)

func face(a:Vector3,b:Vector3,c:Vector3,col:Color,out:Vector3):
	var n:=(c-a).cross(b-a).normalized()
	if n.dot(out)<0.:
		n=-n
		var swap:=c
		c=b
		b=swap
	mesh.surface_set_normal(n)
	mesh.surface_set_color(col)
	mesh.surface_add_vertex(a)
	mesh.surface_add_vertex(b)
	mesh.surface_add_vertex(c)

func at(l:float,t:float)->Vector3:
	var top:Vector3=road.bank(edge,l)
	var u:=smoothstep(2.6,6.8,absf(l))
	var wide:=4.8+smoothstep(4.,31.,-l)*3.9+sin(.54*l+edge)*1.05+.44*cos(l*1.27)
	var s:=edge-axis*t*lerpf(1.86,wide,u)
	var crag:=.22*sin(2.*l+edge)+.19*cos(18.*t+.56*l)+.29*sin(.6*l+t*5.)
	var h:=lerpf(top.y,-1.1,smoothstep(.03,1.,t))
	h+=sin(t*PI)*u*crag*clampf(top.y*.18,.44,2.1)
	return Vector3(road.center_x(s)+l,h,-s)

func bank():
	var prev=[]
	for k in range(-92,45):
		var l:=k*.5
		var row=[]
		for j in 17:
			var t:=j/16.
			var p:=at(l,t)
			row.append(p)
			if j and k>-92:
				var a:Vector3=prev[j-1]
				var b:Vector3=row[j-1]
				var c:Vector3=prev[j]
				var moss:=smoothstep(.29,.07,t+.077*sin(l*1.67)+.049*cos(l*.56))
				var col:=Color("887767").lerp(Color("af9e83"),.5+.28*cos(t*34.+l*.27)+.19*sin(l*.74))
				col=col.lerp(Color("a3a541"),moss).lerp(Color("635d56"),smoothstep(.68,.04,p.y)*.72)
				col*=dice(.94,1.06)
				face(a,b,p,col,UP)
				face(p,c,a,col*.976,UP)
			if j and (k==-92 or k==44):
				var a:Vector3=row[j-1]
				var b:=Vector3(p.x+9.*signf(l),-1.7,p.z)
				var c:=Vector3(a.x+9.*signf(l),-1.7,a.z)
				face(a,p,b,Color("87786b"),Vector3.RIGHT*signf(l))
				face(a,b,c,Color("87786b"),Vector3.RIGHT*signf(l))
		prev=row
	# Interlocked outcrops, broad dark footings, lichen on sunlit tops.
	for i in 158:
		var l:=dice(-46.,-4.) if i<134 else dice(3.86,7.2)
		var t:=dice(.16,.89)
		var p:=at(l,t)
		var size:=dice(.33,1.1)*clampf(-l*.084,.55,2.45)
		var r:=Vector3(size*1.29,size*dice(.65,1.45),size)
		var base:=Color("786a60").lerp(Color("baa684"),rng.randf())
		mound(p-r.y*.24*UP,r,base,Color("93933d") if t<.35 else base*1.08,7)
	for i in 89:
		var l:=dice(-45.,-4.35) if i<69 else dice(4.,6.7)
		var p:=at(l,dice(.025,.39))
		var h:=dice(.21,.87)*clampf(-l*.12,.6,1.6)
		var c:=Color("798831").lerp(Color("e29422"),rng.randf())
		mound(p,Vector3(h*1.2,h,h),c,c*1.15,6)
	for i in 245:
		var l:=dice(-18.,-3.08) if i<160 else dice(3.1,7.)
		var p:=at(l,dice(.025,.37))-.09*UP
		for j in 6:
			var d:=Vector3(dice(-.21,.21),0,dice(-.24,.24))
			var w:=Vector3(dice(-.06,.06),0,.042)
			face(p+d-w,p+d+w,p+1.63*d+UP*dice(.25,.62),Color("84952d").lerp(Color("f6bd48"),rng.randf()),UP)
	for l in [-44.,-39.,-36.,-28.,-26.,-19.,-15.,-12.,-7.5,5.45]:
		var h:=dice(2.4,5.3) if l<0 else 2.3
		var p:=at(l,dice(.07,.21))
		mound(p+UP*.16*h,Vector3(.12,h*.52,.13),Color("674134"),Color("674134"),5)
		var c:=Color("305547").lerp(Color("72852e"),rng.randf())
		for j in 5:
			var w:=h*(.236-.034*j)
			var offset:=Vector3(dice(-.11,.11),.327*h+j*h*.14,dice(-.1,.1))
			mound(p+offset,Vector3(w,.186*h,w),c*(.78+j*.085),c*1.11,8,true)

	# Acer crowns cluster along the soil pockets, above the high-water line.
	for l in [-40.,-31.,-23.,-16.8,-9.3,4.63]:
		var p:=at(l,.19)
		var h:=dice(2.15,3.86) if l<0. else 1.44
		var shade:=Color("bd411a").lerp(Color("e88c19"),rng.randf())
		mound(p+UP*.21*h,Vector3(.115,h*.55,.12),Color("543733"),Color("674134"),6)
		for j in 9:
			var k:=j*2.39996
			var r:=h*dice(.16,.25)
			var q:=p+h*Vector3(.206*cos(k)*float(j)/8.,.82-j*.031,.205*sin(k)*float(j)/8.)
			mound(q,Vector3(r*1.21,r*.88,r),shade*(1.06-j*.033),shade*1.21,7)

func mound(p:Vector3,r:Vector3,base:Color,cap:Color,n:int,pine:=false):
	var phase:=dice(0.,TAU)
	var a:=Vector3.ZERO
	var b:=Vector3.ZERO
	var a0:=a
	var b0:=b
	var tip:=p+UP*r.y
	for i in n+1:
		var phi:=phase+i*TAU/n
		var dir:=Vector3(cos(phi),0.,sin(phi))*dice(.76,1.19)
		var u:=p+(dir+UP*dice(-.66,-.31))*r
		var v:=p+(dir*(.25 if pine else dice(.57,.95))+UP*dice(.39,.8))*r
		if i==0:
			a0=u
			b0=v
		if i==n:
			u=a0
			v=b0
		if i:
			var c:=base*dice(.91,1.07)
			var outward:=(v+b+u+a)*.25-p
			outward.y=0.
			face(a,u,v,c*.89,outward)
			face(v,b,a,c,outward)
			face(v,b,tip,cap,UP)
			face(a,u,p-UP*r.y,c*.75,-UP)
		a=u
		b=v
