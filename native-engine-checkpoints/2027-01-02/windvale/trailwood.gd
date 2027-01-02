extends Node3D
# Rough-hewn chestnut fences, pegged joints and wind socks at the five thermals.
const U=Vector3.UP
const R=Vector3.RIGHT
const WOOD=Color("#96592d")
const TILE=Color("#af7646")
const IRON=Color("#374141")
const BRAID=Color("#d7bc86")
const EDGE=Color("#eed283")
const CUT=Color("#d29457")
var rng=RandomNumberGenerator.new()
var mesh:SurfaceTool
var path
var fabric
var wood
func rnd(low,high):
	return rng.randf_range(low,high)
func pt(x,n,u,v,tint):
	mesh.set_normal(n)
	mesh.set_uv(Vector2(u,v))
	mesh.set_color(tint)
	mesh.add_vertex(x)
func quad(a,b,c,d,n,color,w=1.,h=1.,bias=0.):
	pt(a,n,0.,bias,color)
	pt(b,n,w,bias,color)
	pt(c,n,w,bias+h,color)
	pt(c,n,w,bias+h,color)
	pt(d,n,.0,bias+h,color)
	pt(a,n,.0,bias,color)
func spar(a,b,w,h,c,axis=U,k=1.,sides=8,twist=0.):
	var along=(b-a).normalized()
	var x=along.cross(axis).normalized().rotated(along,twist)
	var y=x.cross(along).normalized()
	var size=b.distance_to(a)
	var origin=rnd(.01,8.9)
	var rim=PackedVector3Array()
	var bevel=.645
	var square=[Vector2(1.,bevel),Vector2(bevel,1.),Vector2(-bevel,1.),Vector2(-1.,bevel),Vector2(-1.,-bevel),Vector2(-bevel,-1.),Vector2(bevel,-1.),Vector2(1.,-bevel)]
	for i in sides:
		var dv=square[i] if sides==8 else Vector2.from_angle(i*TAU/sides)
		rim.append((x*dv.x*w+y*dv.y*h)*.5)
	for j in sides:
		var p=rim[j]
		var q=rim[(j+1)%sides]
		var normal=(q-p).cross(along).normalized()
		if normal.dot(p)<0.:normal=-normal
		var tint=c.darkened(rnd(.0,.12))
		quad(a+p,a+q,b+q*k,b+p*k,normal,tint,q.distance_to(p),size,origin)
		for v in [0.,1.]:
			var point=a if v<.5 else b
			var r=1. if v<.5 else k
			var col=c.lerp(CUT,.31)
			var n=along*(2.*v-1.)
			pt(point,n,.0,.0,col)
			pt(point+p*r,n,p.x,p.z,col)
			pt(point+q*r,n,q.x,q.z,col)
func pin(at,face):
	spar(at+face*.04,at+face*.078,.035,.035,IRON,U,.76,6)
func section(where:int,count:int,k:int,arm:int=0):
	var old
	var line=2.93+rnd(.02,.27)
	for j in count+1:
		var s=where+j*2.14+rnd(-.065,.065)
		var bay27=preload("res://postal_survey.gd").arm(s,k) if path.post_way and arm==0 else .0
		var lateral=path.offset(s,arm)+(maxf(line,2.52+bay27)+sin(.23*s)*.079)*k
		var base=path.bank(s,lateral)
		var f=path.forward(s,.0,arm)
		var outv=f.cross(U).normalized()*k
		var y=(U+outv*rnd(-.039,.099)+f*rnd(-.057,.031)).normalized()
		var tip=base+y*(.92+rnd(.0,.18))
		var warm=WOOD.lerp(TILE,rnd(.0,.92))
		spar(base-y*.31,tip,.141,.16,warm,f,rnd(.86,1.02),8,.074*sin(s))
		spar(tip,tip+y*.038,.144,.166,CUT,f,.68)
		if j%4==0 or j in [0,count]:
			spar(tip-y*.147,tip-y*.058,.156,.176,IRON,f,.995)
			spar(tip-y*.119,tip-y*.104,.162,.183,EDGE,f,.992)
		var pair=[]
		for h in [.382,.751]:
			var dot_at=base+y*(h+rnd(-.022,.026))-outv*.081
			pair.append(dot_at)
			pin(dot_at,-outv)
		if j:
			for v in 2:
				var a=old[v]
				var b=pair[v]
				var d=(b-a).normalized()*.062
				spar(a-d,b+d,.078,.112,warm.lerp(TILE,.38),U,rnd(.86,1.03),8,rnd(-.082,.082))
			if j%4==1:
				spar(old[0]+outv*.072,pair[1]+outv*.072,.061,.077,warm.darkened(.15))
			if j%4==0:
				spar(old[1]+outv*.072,pair[0]+outv*.072,.061,.077,warm.darkened(.15))
		old=pair

func stalk(start,k,group):
	var arm=k if path.widening(start)>3. else 0
	var bay27=preload("res://postal_survey.gd").arm(start,k) if path.post_way and arm==0 else .0
	var x=path.offset(start,arm)+k*maxf(3.09,bay27+2.78)
	var base=path.bank(start,x)
	var forward=path.forward(start,.0,arm)
	var outward=forward.cross(U)*k
	var up=(U+outward*.046).normalized()
	var peak=base+up*(2.34+.26*sin(group*1.91))
	spar(base-U*.24,peak,.092,.092,WOOD,forward,.72,10)
	spar(base-U*.12,base+up*.41,.215,.221,IRON,forward,.74)
	for h in [.085,.38,.49]:
		spar(base+up*h,base+up*(h+.034),.137,.137,BRAID,forward,1.,10)
	spar(peak-up*.28,peak+up*.055,.092,.092,IRON,forward,.97,10)
	spar(peak+up*.035,peak+up*.171,.154,.154,EDGE,forward,.04,10)
	spar(peak-up*.23,peak-up*.19,.102,.102,EDGE,forward,1.,10)
	var peg=peak-up*.125
	for loc in [outward*.159,-outward*.159,U*.163,-U*.163]:
		spar(peg,peg+forward*.32+loc,.015,.015,BRAID,U,1.,5)
	return [peg+forward*.32,forward,outward,k,group]

func windsock(origin,f,x,k,id):
	var tint=Color("#f35a27") if k<0 else Color("#077990")
	for i in 18:
		var pos=ribbon(f,i/18.,origin)
		var next=ribbon(f,(i+1)/18.,origin)
		var col=tint if i%8<4 else Color("#ffefc4")
		for j in 14:
			var phi=TAU*j/14.
			var p=x*cos(phi)+U*sin(phi)
			var q=x*cos(phi+TAU/14.)+U*sin(phi+TAU/14.)
			var r=.169-.091*i/18.
			var tip=.169-.091*(i+1)/18.
			quad(pos+p*r,pos+q*r,next+q*tip,next+p*tip,(p+q).normalized(),col,.074,1./18.,i/18.)
	for j in 3:
		var start=ribbon(f,1.,origin)+x*(j-1)*.071
		for i in 9:
			var p=start+f*i*.073-U*i*.012
			var q=p+f*.073-U*.012
			quad(p-U*.022,p+U*.022,q+U*.022,q-U*.022,x,EDGE if j==1 else tint,.041,.056,1.+i*.056)
func ribbon(f,t,p):
	return p+f*1.21*t-U*.21*t*t

func begin_batch():
	mesh=SurfaceTool.new()
	mesh.begin(Mesh.PRIMITIVE_TRIANGLES)
func finish_batch(mat,extent):
	mesh.index()
	var object=MeshInstance3D.new()
	object.mesh=mesh.commit()
	object.material_override=mat
	object.visibility_range_end=extent
	object.extra_cull_margin=.6
	add_child(object)
func build(course):
	path=course
	rng.seed=2086956
	wood=ShaderMaterial.new()
	wood.shader=preload("res://chestnut24.gdshader")
	fabric=ShaderMaterial.new()
	fabric.shader=wood.shader
	fabric.set_shader_parameter("cloth",true)
	for spans in [[[7,5,-1],[36,6,-1],[49,4,1],[88,6,-1]],[[113,5,1],[139,7,1],[166,5,1],[197,5,1],[231,6,-1]],[[278,7,-1,1],[279,9,1,-1],[304,6,-1,1],[301,9,1,-1]],[[334,9,-1,1],[341,9,1,-1],[372,6,1,-1],[374,6,-1,1]],[[411,5,-1],[446,6,-1],[476,5,1],[502,4,1],[517,4,-1]],[[536,6,1],[554,4,-1],[565,4,1],[580,5,-1],[596,4,1]]]:
		begin_batch()
		for spec in spans:section.callv(spec)
		finish_batch(wood,128.)
	var markers=[]
	begin_batch()
	for n in 5:
		for side in [-1,1]:
			var s=preload("res://shoal_race.gd").RUNS[n]
			markers.append(stalk(s,side,n))
	finish_batch(wood,169.)
	begin_batch()
	for m in markers:windsock.callv(m)
	finish_batch(fabric,173.)
