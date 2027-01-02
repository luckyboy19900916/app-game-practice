extends RefCounted
# The enamel post boxes, brass hardware, stamped paper and small inn furniture
# all share a single coloured mesh per stationary unit.
var shapes:={}
var vertex:=PackedVector3Array()
var normal:=PackedVector3Array()
var uv:=PackedVector2Array()
var color:=PackedColorArray()
var index:=PackedInt32Array()
var paint:ShaderMaterial
var turn:=Basis.IDENTITY
var offset:=Vector3.ZERO
const U=Vector3.UP
const X=Vector3.RIGHT
const Z=Vector3.BACK
const O=Vector3.ZERO
const INK=Color("#14282b")
const TEAL=Color("#14716b")
const TALC=Color("#fff5da")
const BRASS=Color("#e7ad49")
const COCOA=Color("#603327")
const WOOD=Color("#b67742")
const SHADE=Color("#40241e")
const WINE=Color("#aa2820")
const ROSE=Color("#e94728")
const GOLD=Color("#ffcc53")
const IRON=Color("#3a4547")
func _init():
	paint=ShaderMaterial.new()
	paint.shader=preload("res://postcraft.gdshader")
	var b=BoxMesh.new()
	b.size=Vector3.ONE
	shapes[0]=b.surface_get_arrays(0)
	for n in [6,8,10,18,30]:
		var c=CylinderMesh.new()
		c.radial_segments=n
		c.height=1.
		c.top_radius=1.
		c.bottom_radius=1.
		c.rings=0
		shapes[n]=c.surface_get_arrays(0)
	var ball=SphereMesh.new()
	ball.radius=1.
	ball.height=2.
	ball.radial_segments=10
	ball.rings=5
	shapes[1]=ball.surface_get_arrays(0)
func finish(parent:Node3D,dist:=128.)->MeshInstance3D:
	var arrays:=[]
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX]=vertex
	arrays[Mesh.ARRAY_NORMAL]=normal
	arrays[Mesh.ARRAY_TEX_UV]=uv
	arrays[Mesh.ARRAY_COLOR]=color
	arrays[Mesh.ARRAY_INDEX]=index
	var result:=MeshInstance3D.new()
	result.mesh=ArrayMesh.new()
	result.mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	result.material_override=paint
	result.visibility_range_end=dist
	parent.add_child(result)
	vertex=PackedVector3Array()
	normal=PackedVector3Array()
	color=PackedColorArray()
	uv=PackedVector2Array()
	index=PackedInt32Array()
	offset=O
	turn=Basis.IDENTITY
	return result
func shape(which:int,at:Vector3,size:Vector3,b:Basis,c:Color,surface:=0.):
	var data:Array=shapes[which]
	var v:PackedVector3Array=data[Mesh.ARRAY_VERTEX]
	var n:PackedVector3Array=data[Mesh.ARRAY_NORMAL]
	var ii:PackedInt32Array=data[Mesh.ARRAY_INDEX]
	var f:=vertex.size()
	var trans:=Transform3D(turn*b.scaled_local(size),offset+turn*at)
	var inv:=trans.basis.inverse().transposed()
	var srgb:=c.srgb_to_linear()
	var tag=Vector2(surface,.0)
	vertex.append_array(trans*v)
	for p in n:
		normal.append((inv*p).normalized())
		color.append(srgb)
		uv.append(tag)
	for i in ii:index.append(f+i)
func box(at:Vector3,size:Vector3,c:Color,b:=Basis.IDENTITY,surf:=0.):
	shape(0,at,size,b,c,surf)
func oval(at:Vector3,size:Vector3,c:Color,b:=Basis.IDENTITY):
	shape(1,at,size,b,c)
func cyl(at:Vector3,r:float,h:float,c:Color,n:=18,b:=Basis.IDENTITY):
	shape(n,at,Vector3(r,h,r),b,c)
func stick(a:Vector3,b:Vector3,r:float,c:Color,n:=6):
	var d:=b-a
	var cross:=d.normalized().cross(Z if absf(d.normalized().z)<.95 else X).normalized()
	cyl((a+b)*.5,r,d.length(),c,n,Basis(cross,d.normalized(),cross.cross(d.normalized())))
func beam(a:Vector3,b:Vector3,width:float,thick:float,c:Color,surf:=.81):
	var d:=b-a
	var cross:=d.normalized().cross(Z if absf(d.normalized().z)<.93 else X).normalized()
	shape(0,(a+b)*.5,Vector3(width,d.length(),thick),Basis(cross,d.normalized(),cross.cross(d.normalized())),c,surf)
func hoop(at:Vector3,r:float,g:float,c:Color,a:=.0,b:=TAU,n:=22):
	for i in n:
		var f:=lerpf(a,b,float(i)/n)
		var t:=lerpf(a,b,float(i+1)/n)
		stick(at+Vector3(cos(f),sin(f),0.)*r,at+Vector3(cos(t),sin(t),0.)*r,g,c)
func mail(at:Vector3,scale:float):
	var s:=scale
	box(at,Vector3(.45,.287,.034)*s,TALC)
	for sign27 in [-1.,1.]:
		for i in 4:
			box(at+Vector3(sign27*.213,(i-1.5)*.066,.019)*s,Vector3(.023,.039,.006)*s,WINE if i%2==0 else TEAL,Basis(Z,.43))
		for face27 in [-1.,1.]:
			var z:Vector3=Z*face27*.019*s
			stick(at+z+Vector3(sign27*.209,.123,0.)*s,at+z-Vector3(0,.035,0)*s,.009*s,COCOA)
			stick(at+z+Vector3(sign27*.194,-.128,0.)*s,at+z+Vector3(sign27*.059,.006,0)*s,.006*s,WOOD)
			cyl(at+z-U*.026*s,.047*s,.02*s,ROSE,10,Basis(X,PI*.5))
			cyl(at+z*1.51-U*.026*s,.026*s,.006*s,BRASS,6,Basis(X,PI*.5))
func post_box(col:Color):
	var hi:=col.lightened(.244)
	var low:=col.darkened(.33)
	var direct:=Basis(X,PI*.5)
	# Block footing, cedar timbers, enamel fluting and riveted brass plate.
	box(Vector3(0.,-.107,0.),Vector3(.648,.345,.53),Color("#736859"))
	box(Vector3(0.,.076,0.),Vector3(.476,.07,.40),SHADE)
	for sign27 in [-1.,1.]:
		box(Vector3(.139*sign27,.375,0.),Vector3(.143,.634,.23),WOOD,Basis.IDENTITY,1.)
		stick(Vector3(.139*sign27,.31,.0),Vector3(.395*sign27,.682,.0),.045,COCOA)
		box(Vector3(.139*sign27,.163,0.),Vector3(.155,.136,.242),INK)
		box(Vector3(.139*sign27,.219,0.),Vector3(.16,.034,.247),BRASS)
	box(U*.676,Vector3(.972,.081,.672),INK)
	box(U*.734,Vector3(.912,.039,.614),BRASS)
	box(U*1.07,Vector3(.862,.682,.569),col)
	box(U*1.395,Vector3(.895,.082,.616),low)
	cyl(U*1.447,.438,.578,col,30,direct)
	hoop(Vector3(0.,1.442,.29),.443,.033,BRASS,0.,PI,22)
	hoop(Vector3(0.,1.442,-.285),.444,.032,low,0.,PI)
	hoop(Vector3(0.,1.442,.299),.352,.012,hi,.0,PI)
	for sign27 in [-1.,1.]:
		box(Vector3(sign27*.396,1.044,.298),Vector3(.037,.548,.033),hi)
		for i in 3:
			box(Vector3(sign27*.44,1.113-i*.068,.0),Vector3(.022,.038,.276),low)
		for h in [.804,1.304]:
			cyl(Vector3(sign27*.395,h,.331),.025,.025,GOLD,10,direct)
		cyl(Vector3(sign27*.438,1.404,0.),.139,.049,BRASS,18,Basis(Z,PI*.5))
		cyl(Vector3(sign27*.474,1.404,0.),.112,.028,TEAL,18,Basis(Z,PI*.5))
		for d in range(2):
			box(Vector3(sign27*.496,1.404,.0),Vector3(.03,.061,.156),TALC,Basis(X,.22*sign27))
	box(Vector3(0.,1.263,.321),Vector3(.703,.137,.072),BRASS)
	box(Vector3(.0,1.257,.36),Vector3(.632,.077,.018),INK)
	box(Vector3(0.,1.356,.354),Vector3(.734,.037,.15),hi,Basis(X,.113))
	box(Vector3(.0,.995,.301),Vector3(.62,.333,.035),low)
	mail(Vector3(0.,.995,.338),.883)
	cyl(Vector3(0.,1.563,.303),.13,.029,BRASS,18,direct)
	cyl(Vector3(0.,1.563,.324),.107,.024,TEAL,18,direct)
	cyl(Vector3(0.,1.563,.344),.066,.019,GOLD,6,direct)
	for i in 2:
		for k in [-1.,1.]:
			var y:=1.555-i*.051
			beam(Vector3(k*.121,y,.32),Vector3(k*(.292-i*.052),y+.049,.32),.027,.026,TALC,.0)
	cyl(U*1.906,.067,.068,BRASS)
	oval(U*1.999,Vector3.ONE*.076,GOLD)
func flag(col:Color):
	stick(O,U*.788,.025,INK,10)
	oval(U*.801,Vector3.ONE*.045,GOLD)
	for i in 7:
		var a:=float(i)/6.
		box(Vector3(.030+.045*i,.654+.04*sin(3.14*a),.047*sin(5.*a)),Vector3(.047,.204-a*.045,.035),col if i!=5 else TALC)
func crate(x:float,z:float,rng:RandomNumberGenerator,goods:Color,base:=.0):
	var o:=Vector3(x,base,z)
	for k in [-1.,1.]:
		for q in [-1.,1.]:
			box(o+Vector3(k*.352,.242,q*.247),Vector3(.062,.53,.062),WOOD,Basis.IDENTITY,1.)
		for i in 3:
			box(o+Vector3(0.,.077+.158*i,k*.283),Vector3(.779,.132,.052),WOOD.lightened(.046*i),Basis.IDENTITY,1.)
			box(o+Vector3(.376*k,.077+.158*i,.0),Vector3(.04,.132,.556),COCOA,Basis.IDENTITY,1.)
			for q in [-1.,1.]:cyl(o+Vector3(.328*q,.077+.158*i,.311*k),.013,.009,IRON,6,Basis(X,PI*.5))
	box(o+U*.34,Vector3(.724,.087,.53),SHADE)
	for i in 16:
		var as_f:=floorf(i/4.)
		var a:=Vector3((i%4-1.5)*.161,.447+rng.randf()*.061,(as_f-1.5)*.113)
		oval(o+a,Vector3(.087,.081,.087),goods.lightened(rng.randf()*.21))
		if i%3:oval(o+a+Vector3(.029,.081,0.),Vector3(.044,.015,.031),TEAL,Basis(Z,.43))
func keg(x:float,z:float,h:float):
	var o:=Vector3(x,0.,z)
	cyl(o+U*h*.485,h*.346,h,WOOD,10)
	cyl(o+U*h*.505,h*.387,h*.55,WOOD.lightened(.045),10)
	for t in [.076,.244,.736,.949]:
		cyl(o+U*t*h,h*(.356 if t<.13 or t>.9 else .399),.049,IRON,10)
	cyl(o+U*h*.996,h*.26,.017,COCOA,10)
func stool(p:Vector3):
	oval(p,Vector3(.43,.08,.36),WOOD)
	for t in 3:
		var d=Vector3(cos(t*TAU/3.),0.,sin(t*TAU/3.))
		stick(p+d*.185,p+d*.31-U*.551,.047,COCOA,8)
func kiosk(k:int,c:Color,rng:RandomNumberGenerator):
	var side:=1. if k%2 else -1.
	# Slatted, striped canopy. Short crates flank the post, set back off the trail.
	var awning:=c if k%3 else Color("#b7472c")
	for x in [-1.42,1.42]:
		box(Vector3(x,.87,-.854),Vector3(.135,3.56,.147),COCOA,Basis.IDENTITY,1.)
		box(Vector3(x,2.44,-.854),Vector3(.162,.24,.173),BRASS)
		beam(Vector3(x,1.891,-.845),Vector3(x,2.51,-.059),.081,.082,WOOD)
		beam(Vector3(x,2.38,-.095),Vector3(x,2.96,-1.68),.092,.116,WOOD)
	box(Vector3(0,2.508,-.118),Vector3(3.31,.157,.15),SHADE,Basis.IDENTITY,1.)
	box(Vector3(0,2.984,-1.71),Vector3(3.39,.132,.147),COCOA)
	for j in 11:
		var x:float=(j-5)*.319
		var tint:=awning if j%2==0 else TALC
		box(Vector3(x,2.799,-.897),Vector3(.319, .055,1.886),tint,Basis(X,.312))
		box(Vector3(x,2.434,-.006),Vector3(.317,.166,.049),tint)
		oval(Vector3(x,2.361,-.006),Vector3(.159,.116,.043),tint)
	for j in 5:
		box(Vector3(0,.278+.233*j,-1.146),Vector3(2.781,.205,.088),WOOD.darkened(.047*j),Basis.IDENTITY,1.)
	bridge_light(side)
	crate(-side*.994,-.197,rng,Color("#cc3323") if k%3 else Color("#ffc348"))
	keg(side*.93,-.32,.817)
	if k%2==0:stool(Vector3(side*1.646,.47,-.079))
	else:crate(-side*1.863,-.261,rng,Color("#9dba34"))
func bridge_light(x:float):
	x*=.907
	stick(Vector3(x,2.469,-.125),Vector3(x,2.07,-.125),.018,IRON)
	cyl(Vector3(x,1.93,-.125),.117,.314,GOLD,6)
	for y in [1.776,2.085]:cyl(Vector3(x,y,-.125),.149,.047,IRON,6)
	for n in 6:
		var d:=Vector3(cos(n*PI/3.)*.117,0.,sin(n*PI/3.)*.117)
		stick(Vector3(x,1.774,-.125)+d,Vector3(x,2.095,-.125)+d,.011,IRON)
