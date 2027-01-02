extends Node3D
var road
var subject
var rng:=RandomNumberGenerator.new()
var floats:=[]
var flock:=[]
const X=Vector3.RIGHT
const U=Vector3.UP
const Z=Vector3.BACK
const INK=Color("#53382c")
const ROPE=Color("#d4ac69")
const BLUE=Color("#1f747b")
const RED=Color("#d33b19")
const YEL=Color("#ffbf3b")
const MILK=Color("#fff5cb")
const MOSS=Color("#6f982d")
const FERN=Color("#376038")

func build(r,scenery):
	road=r
	subject=scenery
	rng.seed=932284
	for arm in [-1.,1.]:
		var previous:Vector3
		for i in 40:
			var s=274.2+i*2.67
			var p=road.bank(s,arm*(road.widening(s)-2.83))
			var shade=RED if arm<0. else BLUE
			var picket=.82 if i%3 else 1.02
			subject.drum(p,-.38,picket,.072,.068,INK,6)
			subject.drum(p,picket-.21,picket-.075,.081,.079,shade,6)
			subject.drum(p,picket-.074,picket,.075,.07,ROPE,6,1.,true)
			if i%3==0:
				subject.jewel(p+U*1.052,.062,.115,YEL,6)
			if i>0:
				for height in [.31,.677]:
					var a=previous+U*height
					for k in range(1,5):
						var t=k*.25
						var b=previous.lerp(p,t)+U*(height-.142*sin(PI*t))
						subject.beam(a,b,.022,ROPE,5)
						a=b
			previous=p
		# Two windvanes mark the choice, well off the rideable shoulder.
		var root=road.bank(256.,arm*3.07)
		var color=RED if arm<0. else BLUE
		subject.beam(root-U*.23,root+U*3.7,.067,INK,9)
		var cap=root+U*3.63
		subject.jewel(cap,.119,.196,YEL,7)
		var v=X*arm
		for j in 7:
			var a=cap-U*.24+v*j*.204
			var b=a+v*.204
			subject.quad(a,b,b-U*(.64-.028*j),a-U*(.66-.028*j),color,Z,4.,arm)
		var c=root+U*2.35
		subject.stone_cube(c,1.25,.674,.082,INK)
		subject.stone_cube(c+Z*.055,1.14,.591,.031,color)
		c+=Z*.086
		var last=c+v*.36
		for t in [-1.,1.]:subject.beam(last,c+X*arm*.144+U*t*.184,.047,MILK,6)
		subject.beam(last,c-v*.368,.041,MILK,6)
	subject.submit("Fork and ravine",self)
	for item in [Vector3(-50.,29.,-146.),Vector3(89.,43.,-364.),Vector3(46.,24.,-541.),Vector3(-48.,21.,-708.)]:
		balloon(item)
	for i in 3:
		var node=Node3D.new()
		add_child(node)
		for k in 9:
			var p=Vector3(rng.randf_range(-12.,12.),rng.randf_range(-2.,2.),rng.randf_range(-6.,6.))
			for side in [-1.,1.]:
				subject.face(p,p+Z*.36+X*.63*side,p+Z*.25,INK,U)
				subject.face(p+Z*.36+X*.63*side,p+X*side*.96+U*.23+Z*.66,p+Z*.25,INK,U)
				subject.face(p+Z*.31,p+X*.17*side+Z*.75,p,MILK,U)
		subject.submit("Sail swifts",node)
		flock.append([node,Vector3(-17.,24.,-116.-i*209.)])
	
func balloon(loc:Vector3):
	var node=Node3D.new()
	add_child(node)
	var pos=loc
	var tints=[RED,MILK,YEL,MILK] if pos.x>0. else [BLUE,MILK,YEL,MILK]
	for k in 16:
		var a=subject.az(TAU*k/16.)
		var b=subject.az(TAU*(k+1)/16.)
		var old=a*.99-U*4.1
		var before=b*.99-U*4.1
		for j in 10:
			var theta=(j+1)*PI*.1
			var r=3.72*sin(theta)+.31
			var h=(.38-cos(theta))*4.54
			var v=a*r+U*h
			var w=b*r+U*h
			var tone=tints[k%4]
			if j==1 or j==7:tone=YEL
			subject.quad(old,before,w,v,tone,(old+before+w+v)*.25-U*.45,3.)
			old=v
			before=w
		if k%4==0:subject.beam(a*.96-U*4.02,a*.674-U*5.88,.045,INK)
	subject.jewel(U*6.,.52,.72,RED)
	subject.drum(Vector3.ZERO,-4.21,-3.89,1.14,1.11,INK,12)
	subject.drum(Vector3.ZERO,-6.96,-5.83,.72,.88,ROPE,9,1.,true)
	subject.drum(Vector3.ZERO,-6.15,-5.82,.88,.89,INK,9)
	subject.submit("Midsummer balloon",node)
	node.position=pos
	floats.append([node,pos])

func update_pass(t:float):
	for item in floats:
		var p=item[1]
		item[0].position=p+X*(7.*sin(t*.11+p.z))+U*(1.7*sin(t*.293+p.x))+Z*(2.3*sin(t*.049))
		item[0].rotation=Vector3(.048*sin(t*.67),.086*t,.05*sin(t*.479+p.x))
	for item in flock:
		var p=item[1]
		var theta=t*.09+p.z
		item[0].position=p+Vector3(72.*sin(theta),4.1*sin(t*.36),52.*cos(theta))
		item[0].rotation.y=theta-1.57
		item[0].rotation.z=.183*sin(t*.46)
