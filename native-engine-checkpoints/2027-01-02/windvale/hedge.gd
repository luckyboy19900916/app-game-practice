extends "res://banks.gd"
# Groves, eroded margins and gravel, common to the sunny and shaded banks.
const SURVEY_27=preload("res://postal_survey.gd")
# The bank mesh is triangulated at half-metre stations. A flat chip
# perched at the analytic bank height would float on the tighter bends.
# Cache only the handful of vertices that touch an exposed chip.
var gravel_grid:Dictionary[Vector2i,Vector3]={}

func gravel_corner(k:Vector2i)->Vector3:
	if not gravel_grid.has(k):
		gravel_grid[k]=path.bank(.5*k.x,.5*k.y)
	return gravel_grid[k]

func surface_detail(s:float,l:float,id:int,w:float,h:float,d:float,angle:float,tone:Color):
	var k:=Vector2i(floori(s*2.),floori(l*2.))
	var du:=s*2.-k.x
	var dv:=l*2.-k.y
	var a:=gravel_corner(k)
	var diagonal:=gravel_corner(k+Vector2i.ONE)
	var u:Vector3
	var v:Vector3
	if du>dv:
		var b:=gravel_corner(k+Vector2i.RIGHT)
		u=b-a
		v=diagonal-b
	else:
		var b:=gravel_corner(k+Vector2i.DOWN)
		v=b-a
		u=diagonal-b
	var p:=a+u*du+v*dv
	if p.y<.57:return
	var normal:=v.cross(u).normalized()
	if id==13:p-=normal*.057*h
	plant(id,p,w,h,d,tone,angle,normal)

# A dislodged flake with a sheared top, bevels and an umber contact edge.
# Ten triangles per chip, shared by all the road segments.
func gravel():
	kind=4.
	var low:=[Vector3(-.88,-.46,-.64),Vector3(.49,-.46,-.95),Vector3(1.08,-.46,.48),Vector3(-.52,-.46,.86)]
	var top:=[Vector3(-.61,.48,-.37),Vector3(.32,.82,-.51),Vector3(.61,.69,.294),Vector3(-.35,.91,.38)]
	var cap:=Color(.61,.54,.49)
	tri(top[0],top[1],top[3],cap,Vector3(-.18,1.,-.22))
	tri(top[1],top[2],top[3],Color(.72,.66,.574),Vector3(.16,1.,.14))
	for j in 4:
		var k:=(j+1)%4
		var n:Vector3=((low[j]+low[k])*.55+U*1.31).normalized()
		var shade:=Color(.65,.58,.52)
		var rim:=cap.darkened(.028*j)
		pt(low[j],shade,n,0.)
		pt(low[k],shade,n,0.)
		pt(top[k],rim,n,0.)
		pt(low[j],shade,n,0.)
		pt(top[k],rim,n,0.)
		pt(top[j],rim,n,0.)

func scatter_chips(i:int,side:float):
	var lead_s:=0.
	var lead_l:=0.
	for j in 15:
		# Retain the original random draw order. Trees, shadows and larger
		# boulders must be identical with and without the postal detours.
		var s:float=i+rnd(.01,.99)
		var d:float=2.66-rnd(0.,1.)**2*2.44
		if j>10:d+=rnd(1.3,2.4)
		var h:float=rnd(.009,.049)
		var grain:float=rnd(.006,.079)
		var tint:float=rnd(0.,1.)
		var angle:float=rnd(0.,TAU)
		if j>10:d=1.46+.254*d
		var pair:bool=j in [3,7,9]
		if pair:
			# A few fragments close to a larger stone in each windrow.
			s=lead_s+.255*(tint-.5)
			d=lead_l+(grain-.04)*3.6
			h*=.57
		else:
			lead_s=s
			lead_l=d
		var width:float=path.widening(s)
		var l:float=side*(width+(-d if width>3.66 and j>=10 else d))
		var margin:=d
		if path.post_way and width==0.:
			var spur:=SURVEY_27.arm(s,side)
			if spur>.76:
				if j>=10:
					var outward:=1. if j%3!=0 else -1.
					l=side*(spur+outward*d*.664)
				margin=minf(absf(l),absf(absf(l)-spur)+.765)
		var patch:float=.43*sin(1.43*s+.61*l)+.37*cos(3.04*s+l*2.7)+.2*sin(6.1*l-.78*s)
		var fringe:=smoothstep(1.24,2.42,margin)
		if margin<2.27 and tint<.59-.36*patch-.26*fringe:continue
		var tone:=Color("#bc9060").lerp(Color("#614531"),tint)
		tone=tone.lerp(Color("#9d988a"),.16+grain*3.7)
		var r:float=h*(.61+.19*patch+.539*fringe)
		if margin>2.48:r+=minf(.024,(margin-2.48)*grain)
		surface_detail(s,l,13,r,r*(.296+.146*tint),r*(.49+.46*tint),angle,tone)

# Sparse runners at the broken pavement edge, denser mats between the
# postal shoulders and the first sunflower rows. Reuse model 5 from the
# grass library, with its shadow-free batching and wind, on a separate RNG.
var runners:=RandomNumberGenerator.new()
func turf_margin(i:int,side:float):
	var station:=i+.5
	var turn:float=SURVEY_27.arm(station,side) if path.post_way else 0.
	var count:=7
	if turn>.3:count=25
	elif path.widening(station)>4.:count=11
	for j in count:
		var s:=i+runners.randf()
		var width:float=path.widening(s)
		var arc:float=SURVEY_27.arm(s,side) if turn>.1 else 0.
		var f:=runners.randf()
		var sweep:=.47*cos(s*1.07+side*1.3)+.32*sin(2.61*s+side)+.21*cos(s*.223)
		var scrub:=arc>.53
		var radius:=maxf(width+2.34,arc+1.575)
		var rim:=f*.54-.286-.165*sweep
		if j>=7:
			if width>3.54:
				radius=width-2.34
				rim*= -1.
			elif arc>3.65 and j<11:
				radius=lerpf(2.23,arc-1.51,f)
				rim=.064*sweep
			else:
				rim=.214+f*1.12+.162*sweep
		var l:=side*(radius+rim)
		if arc>.54:
			# Leave the foot of the letter box and its post clear.
			var clear:=false
			for bay in SURVEY_27.BAYS:
				if absf(s-bay.x)<.42 and absf(l-bay.y-side*1.93)<.414:
					clear=true
					break
			if clear:continue
		var gap:=minf(absf(absf(l)-width),absf(absf(l)-arc)+.765)
		if gap<1.925:continue
		if not scrub and runners.randf()>.448+.453*sweep:continue
		var green:=runners.randf()
		var vigour:=smoothstep(1.941,2.79,gap)
		var w:float=(.48+.33*vigour+.324*green)*(.853+.17*sweep)
		var h:float=(.22+.67*vigour)*(.62+.98*runners.randf())
		var tint:=Color("#829f89").lerp(Color("#eedfa1"),green)
		surface_detail(s,l,5,w,h,w*.84,runners.randf()*TAU,tint)

func build(road):
	path=road
	dice.seed=72652
	runners.seed=275402
	plants.shader=HERB
	make_models()
	for i in range(-11,701):
		for side in [-1.,1.]:
			scatter_chips(i,side)
			turf_margin(i,side)
			if i%4==0:
				var s=i+rnd(.01,1.64)
				var l=side*(path.widening(s)+rnd(7.,22.))
				if path.plantable(s,l) and sin(s*.13+side*1.9)<.52:
					var size=rnd(5.1,11.6)
					var shape=size*rnd(.72,1.08)
					plant(dice.randi_range(0,1),path.bank(s,l),shape,size,shape,Color("#efffeb"),rnd(0,TAU))
			if i%2==0:
				var s=i+rnd(0.,1.)
				var l=side*(path.widening(s)+rnd(3.7,9.6))
				if path.plantable(s,l) and sin(s*.29+side*2.)>.27:
					for j in 4:
						var p=path.bank(s+rnd(-.91,.91),l+rnd(-.2,.93))
						var h=rnd(.17,.64)
						plant(4,p-Vector3.UP*.24*h,h,h*rnd(.78,1.32),h*.84,Color("#87816f"),rnd(0,TAU))
	gravel_grid.clear()
	batches()

func plant(id,p,w,h,d,col,angle,align=U):
	var s=-p.z
	if id<2:
		var l=p.x-path.center_x(s)
		for plot in path.PLOTS:
			if s>plot.x-49. and s<plot.x and signf(l)==signf(plot.y) and absf(l)<19.:
				w*=.26
				h*=.137
				d*=.26
				break
	var cell=Vector3i(id,floori(-p.z/22.),0)
	if not stands.has(cell):stands[cell]=[]
	var b=Basis(Quaternion(U,align))*Basis(U,angle)*Basis.from_scale(Vector3(w,h,d))
	stands[cell].append([Transform3D(b,p),col])
	if id<4:
		var proxy=Vector3i(12,cell.y,0)
		if not stands.has(proxy):stands[proxy]=[]
		stands[proxy].append([Transform3D(b,p),col])
# Keep the old road's transform sequence, trunk, and separate shadow proxy.
# Only the broadleaf models get the material with shoot masks.
var bud_rng:=RandomNumberGenerator.new()

func batches():
	var canopy:=ShaderMaterial.new()
	canopy.shader=preload("res://copse24.gdshader")
	canopy.set_shader_parameter("shoots",preload("res://copse24.gd").new().build())
	var first:=get_child_count()
	super.batches()
	for i in range(first,get_child_count()):
		var group:=get_child(i) as MultiMeshInstance3D
		if group.multimesh.mesh in [pieces[0],pieces[1],pieces[2],pieces[3]]:
			group.material_override=canopy

func bud(a:float,b:float)->float:
	return bud_rng.randf_range(a,b)

func shoot_point(p:Vector3,n:Vector3,c:Color,tile:Vector2,u:float,t:float):
	st.set_color(c)
	st.set_normal(n.normalized())
	st.set_uv(Vector2(2.,0.)+(tile+Vector2(u,t)*.996+Vector2(.002,.002))*.5)
	st.add_vertex(p)

func fan(root:Vector3,axis:Vector3,side:Vector3,outer:Vector3,tint:Color,bright:Color):
	var tile:=Vector2(bud_rng.randi_range(0,1),bud_rng.randi_range(0,1))
	var tip:=root+axis
	var center:=root+axis*.54+U*axis.length()*.111
	var n:=outer*.83+U*.784
	var base:=tint.lerp(bright,.21)
	var end:=tint.lerp(bright,.696)
	var l:=side.normalized()*.36
	for strip in 2:
		var a:=root if strip==0 else center
		var b:=center if strip==0 else tip
		var s1:=side*(.72 if strip==0 else 1.)
		var s2:=side*(1. if strip==0 else .89)
		var dark:=base if strip==0 else end
		var light:=end if strip==0 else bright
		var t:=strip*.5
		shoot_point(a-s1,n-l,dark,tile,0.,t)
		shoot_point(a+s1,n+l,dark,tile,1.,t)
		shoot_point(b-s2,n-l,light,tile,0.,t+.5)
		shoot_point(b-s2,n-l,light,tile,0.,t+.5)
		shoot_point(a+s1,n+l,dark,tile,1.,t)
		shoot_point(b+s2,n+l,light,tile,1.,t+.5)

func spray(p,r,base,top):
	# The parent consumes exactly 168 draws per crown node. The new
	# geometry stream can vary without affecting any subsequent scatter.
	bud_rng.seed=dice.state
	for k in 168:rnd(0.,1.)
	var start:=bud(-PI,PI)
	var height:=bud(.8,1.16)
	var bark:=Color("#503927")
	# Three shaded fans cross at the inner fork. Their gaps leave the
	# underlying branches visible without exposing a radial hub.
	for j in 3:
		var compass:Vector3=direction(start+j*2.094)
		var origin:Vector3=p-(U*.46+compass*.29)*r
		var axis:Vector3=(U*.912+compass*.719)*r
		var arm:Vector3=compass.cross(U)*.68*r
		fan(origin,axis,arm,compass*.68,base.darkened(.18),base.lerp(top,.32))
	for i in 7:
		var v:float=(i+.5)/3.5-1.
		var radial:Vector3=direction(start+2.4*i+bud(-.12,.12))
		var out:=radial*sqrt(1.-v*v)+U*v
		var perp:=radial.cross(U)
		var fork:Vector3=p+(out*.295+perp*bud(-.14,.14)-U*.091)*r
		var end:Vector3=fork+(out*.28+U*.12)*r
		twig(p,fork,r*.033,r*.019,bark,3)
		twig(fork,end,r*.021,r*.006,bark,3)
		for j in 3:
			var s:=float(j-1)
			var dir:Vector3=(out+perp*s*bud(.55,.83)+U*bud(-.24,.61)).normalized()
			var axis:Vector3=(dir*Vector3(1.,height,1.)+U*.077)*r*bud(.76,.983)
			var side:=perp.rotated(dir,bud(-1.42,1.42))
			side=(side-dir*dir.dot(side)).normalized()*r*bud(.421,.566)
			var shade:=clampf(.411+.39*v+bud(-.177,.159),.08,.96)
			var tint:Color=base.lerp(top,.264*shade).darkened(.089)
			var bright:Color=base.lerp(top,shade+.04)
			fan(fork if j!=1 else fork.lerp(end,.59),axis,side,out,tint,bright)
