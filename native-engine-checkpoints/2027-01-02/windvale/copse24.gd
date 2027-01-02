extends RefCounted
# Small, reusable imprints of four summer shoots. R is coverage, G is
# transmitted light, B marks folded leaves and A separates the wood.
const TILE:=144
var gen:=RandomNumberGenerator.new()
var image:Image
var offset:=Vector2i.ZERO

func roll(a:float,b:float)->float:
	return gen.randf_range(a,b)

func dot_at(v:Vector2,col:Color):
	var x:=roundi(v.x)
	var y:=roundi(v.y)
	if x>1 and y>1 and x<TILE-2 and y<TILE-2:
		image.set_pixel(x+offset.x,y+offset.y,col)

func shoot(p:Vector2,end:Vector2,wood:float):
	var steps:=ceili(p.distance_to(end)*1.7)
	for i in steps+1:
		var b:=p.lerp(end,float(i)/steps)
		dot_at(b,Color(1.,.47,.5,1.))
		if wood>.8:dot_at(b+Vector2.RIGHT,Color(1.,.62,.5,1.))

func leaflet(p:Vector2,course:Vector2,length:float,tone:float):
	var span:=length*roll(.191,.336)
	var axis:=course.normalized()
	var side:=Vector2(axis.y,-axis.x)
	var arc:=span*roll(-.54,.54)
	var fold:=roll(-.36,.36)
	var n:=ceili(length*1.35)
	for i in n+1:
		var t:=float(i)/n
		var y:=p+axis*length*t+side*(arc*sin(t*PI))
		var a:=pow(sin(maxf(.003,minf(.997,t))*PI),.725)
		var radius:=span*a*(1.16-.39*t)*(.93+.07*cos(t*PI*11.))
		var width:=ceili(radius)
		for k in range(-width,width+1):
			var u:=float(k)/width
			var crease:=.197 if k==0 else (.079 if absf(fposmod(t*4.8-.63*absf(u),1.)-.5)<.076 else .0)
			var shade:=tone+.196*t-.123*absf(u)+u*fold*.446+crease
			var normal:=.5+u*.238+fold*.469
			dot_at(y+side*u*radius,Color(1.,clampf(shade,.1,1.),normal,0.))

func build()->ImageTexture:
	gen.seed=471085
	image=Image.create(2*TILE,2*TILE,false,Image.FORMAT_RGBA8)
	for j in 4:
		offset=Vector2i(j%2,j/2)*TILE
		var root:=Vector2(72,3)
		var elbow:=Vector2(roll(63.,86.),55.)
		var tip:=Vector2(roll(59.,85.),119.)
		shoot(root,elbow,1.)
		shoot(elbow,tip,.61)
		for i in 11:
			var u:=(i+roll(.04,.63))/11.
			var p:=root.lerp(elbow,2.*u) if u<.5 else elbow.lerp(tip,2.*u-1.)
			var sign_x:=1. if i%2==0 else -1.
			var extent:=.604+.38*sin(u*PI)-.197*u
			var end:=p+Vector2(roll(33.,49.)*sign_x*extent,roll(7.,26.)*extent)
			var axis:=(end-p).normalized()
			var side:=Vector2(axis.y,-axis.x)
			shoot(p,end,.7)
			var grade:=roll(.31,.608)+.104*u
			for k in 6:
				var pos:=p.lerp(end,(k+roll(.1,.59))/6.)
				var course:=axis*roll(.19,.92)+side*(1. if k%2 else -1.)
				leaflet(pos,course,roll(13.,23.),grade+roll(-.096,.131))
			leaflet(end-axis*3.,axis,roll(14.,21.),grade+.09)
		leaflet(tip-Vector2(0,5),Vector2(.14,1.),22.,.71)
	image.generate_mipmaps()
	return ImageTexture.create_from_image(image)
