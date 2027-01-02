extends Node3D
const Craft=preload("res://postcraft.gd")
const Jump=preload("res://windjump.gd")
const BRICK=Color("#d73625")
const LAKE=Color("#11838b")
const LINEN=Color("#ffeac2")
const GOLD=Color("#ffb22e")
const FLOOR=[Color("#a45e32"),Color("#93532b"),Color("#ad6239"),Color("#aa6d40"),Color("#ba7746")]
const SIGNAL=[Color("#ec4f25"),Color("#15988b"),Color("#246294"),Color("#e38816")]
const UP=Vector3.UP
const X=Vector3.RIGHT
const Z=Vector3.BACK
var road
var cloth:=[]
var blades:=[]
var sparks:=MultiMeshInstance3D.new()
var petals:=[]
var plume:=ImmediateMesh.new()
var wakes:=[[],[]]
var last_station:=-1
var rng:=RandomNumberGenerator.new()
var silk_mesh:ArrayMesh
var deck_marks:=[]
func banner_mesh():
	var vertices=PackedVector3Array()
	var norms=PackedVector3Array()
	var uv=PackedVector2Array()
	var idx=PackedInt32Array()
	for k in 41:
		for j in 25:
			var u:=k/40.
			var v:=j/24.
			var a:=PI+TAU*v
			var y:=cos(a)
			var z:=sin(a)
			var aft:=smoothstep(.77,1.,u)
			var fin:=smoothstep(.71,.97,absf(y))
			var start:float=.342+.069*sin(7.*u)-.23*u*u
			var r:float=start+aft*.18
			vertices.append(Vector3((u-.096*aft*(1.-fin))*3.11,.06+u*.27-.16*sin(u*PI)+r*y,r*z*(1.-.84*aft)))
			norms.append(Vector3(.076,y,z).normalized())
			uv.append(Vector2(u,v))
			if k<40 and j<24:
				var a0:=k*25+j
				idx.append_array([a0,a0+1,a0+26,a0,a0+26,a0+25])
	var arr=[]
	arr.resize(Mesh.ARRAY_MAX)
	arr[Mesh.ARRAY_VERTEX]=vertices
	arr[Mesh.ARRAY_NORMAL]=norms
	arr[Mesh.ARRAY_TEX_UV]=uv
	arr[Mesh.ARRAY_INDEX]=idx
	silk_mesh=ArrayMesh.new()
	silk_mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arr)
func carp(p:Vector3,hue:int,k:float,dir:float,b):
	var r:=MeshInstance3D.new()
	r.mesh=silk_mesh
	var sh:=ShaderMaterial.new()
	sh.shader=preload("res://koinobori30.gdshader")
	sh.set_shader_parameter("dye",SIGNAL[posmod(hue,4)])
	sh.set_shader_parameter("shift",p.z*1.61+p.x*.75)
	r.material_override=sh
	add_child(r)
	r.position=p+X*(dir*.385*k)
	r.rotation.y=.24 if dir>0. else PI-.24
	r.scale=Vector3.ONE*k
	r.extra_cull_margin=.86*k
	r.visibility_range_end=135.
	cloth.append([sh,p.z])
	for dy in [-.294,.397]:
		b.stick(p,r.position+UP*dy*k,.013*k,LINEN)
func pinwheel(b,p:Vector3,k:int,size:float):
	var wheel=Craft.new()
	b.stick(p-Z*.20,p+Z*.11,.057*size,Craft.IRON)
	for i in 6:
		var a:=PI*i/3.
		var arm:=Vector3(cos(a),sin(a),0.)
		var basis:=Basis(Z,a)*Basis(X,.39)
		wheel.box(arm*size*.297,Vector3(.49,.178,.038)*size,SIGNAL[posmod(i+k,4)],basis)
		wheel.box(arm*size*.524,Vector3(.043,.195,.042)*size,LINEN,basis)
	wheel.oval(Z*.05*size,Vector3(.153,.153,.122)*size,GOLD)
	var n=wheel.finish(self,84.)
	n.position=p+Z*.105
	blades.append([n,2.9+.1*k])
func pole(b,at:Vector3,k:int,s:float,tall:float):
	var peak:=at+UP*tall
	b.stick(at-UP*.45,peak,.056,Craft.WOOD,10)
	b.oval(peak,Vector3(.117,.165,.117),GOLD)
	for i in 7:
		b.cyl(at+UP*(.13+i*.204),.079,.187,BRICK if i%2==0 else LINEN)
	b.cyl(peak-UP*.26,.093,.29,LAKE)
	carp(peak-UP*.55,k,1.04,s,b)
	carp(peak-UP*1.54,k+1,.736,s,b)
	pinwheel(b,at+UP*1.86,k,.82)
func deck30(st:float,l:float,side:int,u:float)->Vector3:
	return road.point(st,l,side)+UP*(Jump.profile(u)+.027)
func paint(b,p:Vector3,q:Vector3,r:float,h:float,c:Color):
	var cross:Vector3=(q-p).normalized().cross(UP).normalized()
	var face:Vector3=(q-p).normalized()
	b.box((p+q)*.5,Vector3(r,h,p.distance_to(q)+.004),c,Basis(cross,face.cross(cross),face))
func ramp(idx:int,side:int):
	var b=Craft.new()
	var s:float=Jump.LIPS[idx]
	var W:=2.514
	var dy:=Jump.RUN/35.
	var tint:Color=SIGNAL[idx%4]
	for i in 35:
		var u:float=-Jump.RUN+(i+.5)*dy
		var a:=deck30(s+u,-W,side,u)
		var d:=deck30(s+u,W,side,u)
		var tangent:=(deck30(s+u+dy*.5,.0,side,u+dy*.5)-deck30(s+u-dy*.5,.0,side,u-dy*.5))/dy
		var bx:=(d-a).normalized()
		var up:=bx.cross(tangent).normalized()
		var edge:=Basis(bx,up,-tangent)
		var width:=a.distance_to(d)
		var center:=(a+d)*.5
		var zone:bool=u> -Jump.GOLD
		var col:Color=FLOOR[(i*3+i/4)%5]
		if zone:col=col.lerp(Color("#e8a93d"),.64)
		b.box(center-up*.0425,Vector3(width,.083,dy-.007),col,edge,.91)
		# Painted edges and inlaid brass nail heads follow every individual board.
		for h in [-1.,1.]:
			var pos:Vector3=center+bx*h*2.27
			b.box(pos+up*.008,Vector3(.303,.019,dy),GOLD if zone else (LINEN if i%6<3 else tint),edge)
			b.box(pos+up*.017,Vector3(.062,.046,.063),Craft.COCOA if i%3 else Craft.BRASS)
			if i%6==0:
				b.box(pos-UP*.37,Vector3(.165,1.2,.147),Craft.COCOA)
			if i>12:
				b.box(center+bx*h*2.471-up*.191,Vector3(.106,.291,dy+.004),tint,edge,.8)
		for joint in [-1.879,1.879]:
			b.box(center+bx*joint+up*.005,Vector3(.066,.022,dy),GOLD if not zone else LINEN,edge)
		if i in [11,22,23,34]:
			b.box(center+up*.013,Vector3(3.72,.022,dy-.01),LINEN if i!=22 else GOLD,edge)
	for u in [-5.7,-3.93,-1.56,-.69]:
		for h in [-1.,1.]:
			var origin:=deck30(s+u,0.,side,u)+UP*.041
			var wing:=deck30(s+u-.59,1.126*h,side,u-.59)+UP*.041
			paint(b,origin,wing,.205,.032,LINEN if u< -2. else Color("#fff3da"))
	for h in [-1.,1.]:
		var pos:=deck30(s,2.67*h,side,.0)
		b.box(pos-UP*.83,Vector3(.245,1.61,.218),Craft.SHADE)
		pole(b,pos,idx+(0 if h<0. else 2),h,5.1+.4*h)
		for j in 2:
			var pos2:=deck30(s-Jump.RUN+3.66*j,h*2.55,side,-Jump.RUN+j*3.66)
			b.cyl(pos2+UP*.166,.087,.85,LAKE)
			b.oval(pos2+UP*.636,Vector3.ONE*.14,GOLD)
			b.cyl(pos2+UP*.416,.095,.16,LINEN)
		for j in 7:
			var u0:float=-Jump.RUN+j*Jump.RUN/7.
			var u1:float=u0+Jump.RUN/7.
			var l0:float=h*2.504
			var p0:=deck30(s+u0,l0,side,u0)
			var p1:=deck30(s+u1,l0,side,u1)
			var high0:float=lerpf(.018,.358,smoothstep(.0,4.,j))
			var high1:float=lerpf(.018,.358,smoothstep(.0,4.,j+1))
			b.beam(p0+UP*high0,p1+UP*high1,.094,.099,tint if j%2==0 else LINEN)
			b.stick(p0-UP*.201,p0+UP*high0,.046,Craft.COCOA)
		var back:Vector3=road.point(s-Jump.RUN,h*2.18,side)
		for offset in [0.,.212]:
			b.beam(back-UP*(offset+.07),pos-X*h*.42-UP*(.113+offset),.14,.16,Craft.COCOA)
	var obj=b.finish(self,164.)
	deck_marks.append(obj)
func flags(st:float,k:int,high:float,w:float):
	var b=Craft.new()
	var p:Vector3=road.point(st)
	for side in [-1.,1.]:
		pole(b,p+X*side*w,k,side,high+2.07)
	var q:=p-X*w+UP*high
	for j in 16:
		var f:float=(j+1.)/16.
		var now:=p+Vector3(w*(2.*f-1.),high-.64*sin(PI*f),.04*sin(j))
		b.stick(q,now,.026,Craft.COCOA)
		var a:=(q+now)*.5
		var basis:=Basis(Z,atan2(now.y-q.y,now.x-q.x))*Basis(X,.15*cos(j*1.9))
		var ink:Color=SIGNAL[(j+k)%4]
		for n in 4:
			b.box(a-basis.y*(.06+.127*n),Vector3((2.*w/16.)*(.84-.18*n),.13,.029),ink if n!=1 else LINEN,basis)
		q=now
	b.finish(self,153.)
func setup(path):
	road=path
	banner_mesh()
	for i in Jump.LIPS.size():
		if i==3:
			ramp(i,1)
			ramp(i,-1)
		else:ramp(i,0)
	flags(11.65,0,5.13,3.82)
	flags(246.,2,5.,3.46)
	flags(661.,3,5.6,4.37)
	var mesh:=BoxMesh.new()
	mesh.size=Vector3(.041,.144,.023)
	var mat:=StandardMaterial3D.new()
	mat.vertex_color_use_as_albedo=true
	mat.emission_enabled=true
	mat.emission=Color(.26,.12,.01)
	mesh.material=mat
	var mm:=MultiMesh.new()
	mm.transform_format=MultiMesh.TRANSFORM_3D
	mm.use_colors=true
	mm.mesh=mesh
	mm.instance_count=96
	mm.visible_instance_count=0
	add_child(sparks)
	sparks.multimesh=mm
	rng.seed=194711
	var line:=MeshInstance3D.new()
	line.mesh=plume
	var paper:=StandardMaterial3D.new()
	paper.vertex_color_use_as_albedo=true
	paper.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	paper.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
	paper.cull_mode=BaseMaterial3D.CULL_DISABLED
	line.material_override=paper
	line.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(line)
func reset30():
	for a in wakes:a.clear()
	last_station=-1
	petals.clear()
	plume.clear_surfaces()
	sparks.multimesh.visible_instance_count=0
func swarm30(g):
	var full:int=96 if g.mode==2 else 43
	for j in full:
		var p:Vector3=g.anchor+Vector3(rng.randf_range(-.24,.24),.35,.0)
		var v:Vector3=Vector3(rng.randf_range(-3.,3.),rng.randf_range(1.45,4.58),rng.randf_range(-1.35,1.13))+g.axle_dir*g.speed*.76
		if g.mode==2:
			p+=Vector3(rng.randf_range(-3.,3.),3.58,rng.randf_range(-3.,3.))
			v*=.54
		var tint:Color=SIGNAL[j%4] if j%3 else Color("#fff49f")
		petals.append([p,v,.0,tint])
func update30(g,t:float,dt:float,bike:Node3D):
	for pair in cloth:
		if absf(g.s+pair[1])<145.:pair[0].set_shader_parameter("moment",t)
	for pair in blades:
		if absf(g.s+pair[0].position.z)<91.:pair[0].rotation.z=t*pair[1]
	if (g.next!=last_station and g.mode!=2) or (g.mode==2 and last_station!=8):
		if (g.next>0 and g.badge>0 and g.show_for>1.01) or g.mode==2:swarm30(g)
		last_station=g.next if g.mode!=2 else 8
	var j:=0
	for a in petals:
		a[2]+=dt
		a[0]+=a[1]*dt
		a[1].y-=dt*6.58
		a[1].x+=dt*.494
		var f:float=1.-smoothstep(.56,1.12,a[2])
		if j>=96:break
		var turn:=Basis(Vector3(.79,.36,.39).normalized(),a[2]*14.+j*4.11)*Basis(UP,t*5.+j)
		sparks.multimesh.set_instance_transform(j,Transform3D(turn.scaled(Vector3.ONE*maxf(.001,f)),a[0]))
		sparks.multimesh.set_instance_color(j,a[3])
		j+=1
	sparks.multimesh.visible_instance_count=j
	while not petals.is_empty() and petals[0][2]>1.12:petals.pop_front()
	plume.clear_surfaces()
	for k in 2:
		var p:Vector3=bike.global_transform*Vector3(.215*(k*2.-1.),.65,.26)
		var a:Array=wakes[k]
		if (g.airborne and g.release_kind>0) or g.boost>.69:a.append([p,t])
		while not a.is_empty() and t-a.front()[1]>.32:a.pop_front()
		if a.size()<2:continue
		plume.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
		for v in a:
			var strength:=1.-smoothstep(.02,.316,t-float(v[1]))
			var pos:Vector3=v[0]+Vector3(.24*(k*2.-1.),-.147,.0)*(1.-strength)
			plume.surface_set_color(Color(1.,.845,.214,.74*strength))
			plume.surface_add_vertex(pos+UP*.024*strength)
			plume.surface_set_color(Color(1.,.985,.69,.57*strength))
			plume.surface_add_vertex(pos-UP*.024*strength)
		plume.surface_end()
