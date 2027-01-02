extends Node3D
# Reeds and river stones follow the actual 48 cm contour. A second belt of
# drought-tolerant grasses covers the break of slope above the water level.
const U:=Vector3.UP
const R:=Vector3.RIGHT
const Z:=Vector3.BACK
const WATER:=.48
var road
var rng:=RandomNumberGenerator.new()
var material:=ShaderMaterial.new()
var st:SurfaceTool
var models=[]
var batches:={}
var distant:=false
var style:=0.

func sample_range(a:float,b:float)->float:
	return rng.randf_range(a,b)

func ray(a:float)->Vector3:
	return Vector3(cos(a),0,sin(a))

func begin(tag:float):
	style=tag
	st=SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	st.set_material(material)

func end():
	st.index()
	models.append(st.commit())

func pt(p:Vector3,n:Vector3,c:Color):
	st.set_uv(Vector2(style,0))
	st.set_normal(n.normalized())
	st.set_color(c)
	st.add_vertex(p)

func quad(a:Vector3,b:Vector3,c:Vector3,d:Vector3,n:Vector3,col:Color):
	for p in [a,b,c,a,c,d]:pt(p,n,col)

func pole(a:Vector3,b:Vector3,w:float,col:Color,sides:=5):
	var dir:=(b-a).normalized()
	var right:=dir.cross(R if absf(dir.x)<.9 else Z).normalized()
	for j in sides:
		var p:=right.rotated(dir,TAU*j/sides)*w
		var q:=right.rotated(dir,TAU*(j+1)/sides)*w
		quad(a+p,a+q,b+q,b+p,(p+q).normalized()+U*.13,col)

func pebble(small:=false):
	begin(0.)
	var seg:=7 if small else 11
	var rings:=[[-1.18,0.],[-.55,.92],[.39,.82],[.93,0.]] if small else [[-1.36,0.],[-.91,.78],[-.37,1.],[.28,.971],[.72,.804],[.92,.415],[.982,0.]]
	var prev:Array[Vector3]=[]
	for j in rings.size():
		var row:Array[Vector3]=[]
		var h:float=rings[j][0]
		var w:float=rings[j][1]
		for i in seg:
			var a:=i*TAU/seg
			var p:=ray(a+.078*h)*w
			p*=1.+.084*sin(a*3.-.63*h)+.077*cos(a*4.+.37*h)+.024*sin(9.13*p.x+7.7*p.z)
			p.y=h-.16*p.x+.106*sin(4.*p.z+h)
			p.x+=.097*h
			p.z+=.032*h
			row.append(p)
		if j:
			for i in seg:
				var k:=(i+1)%seg
				if j>1:stone_triangle(prev[i],prev[k],row[i])
				if j<rings.size()-1:stone_triangle(prev[k],row[k],row[i])
		prev=row
	end()

func stone_triangle(a:Vector3,b:Vector3,c:Vector3):
	var face:=(c-a).cross(b-a).normalized()
	for p:Vector3 in [a,b,c]:
		var radial:=(p*Vector3(1.,1.24,1.)+R*.087).normalized()
		var n:=radial.lerp(face,.59)
		pt(p,n,Color.WHITE*clampf(.757+p.y*.294,.36,1.))

func blade(a:float,h:float,r:float,width:float,col:Color):
	var d:=ray(a)
	var side:=ray(a+1.42)
	var root:=d*r*.22-.172*U
	var low:=d*r*.38+U*h*.421
	var mid:=d*r*.665+U*h*.812
	var tip:=d*r+U*h
	var n:=U+side*.34
	var w:=side*width
	var m:=w*.75+.12*d*width
	var p0:=root-w*.76
	var p1:=root+w*.76
	var p2:=low+w
	var p3:=low-w
	var p4:=mid+m
	var p5:=mid-m
	for p:Vector3 in [p0,p1,p2,p0,p2,p3,p3,p2,p4,p3,p4,p5,p5,p4,tip]:
		pt(p,n+d*p.y*.31,col*clampf(.49+.59*p.y/h,.32,1.))

# A rush seed head is plumpest just below its crown. Split the stem at
# the foot of the spike, so the wind can bend it without visible daylight.
func rushes(tall:bool):
	begin(1.)
	for i in (16 if tall else 11):
		var h:=sample_range(.36,.86) if tall else sample_range(.16,.51)
		blade(i*2.39,h,sample_range(.11,.39),sample_range(.011,.024),Color("325526").lerp(Color("9ea551"),rng.randf()))
	if tall:
		for j in 2:
			var d:=ray(2.4*j)
			var q:=d*sample_range(.08,.23)+U*sample_range(.74,1.05)
			var axis:=(q+U*.25).normalized()
			var u:=axis.cross(Z).normalized()
			pole(-.21*U,q,.007,Color("819448"),4)
			pole(q+axis*.168,q+axis*.239,.0045,Color("c0a970"),4)
			var v:=u.cross(axis)
			var r:=.021+.004*j
			var last:=Vector3.ZERO
			var old_r:=0.
			for band in 5:
				var center:=q+axis*float([-.006,.008,.124,.167,.183][band])
				var w:=r*float([.18,.94,1.,.86,.22][band])
				var col:Color=[Color("644539"),Color("713b23"),Color("824529"),Color("a16834"),Color("c59c60")][band]
				if band:
					for k in 6:
						var t:=k*TAU/6.
						var a:=u*cos(t)+v*sin(t)
						var b:=u*cos(t+TAU/6.)+v*sin(t+TAU/6.)
						quad(last+a*old_r,last+b*old_r,center+b*w,center+a*w,a+b+U*.37,col)
				last=center
				old_r=w
	end()

func iris():
	begin(1.)
	for j in 7:blade(j*2.4,.27+.11*sin(j),.22,.014,Color("799646"))
	for j in 3:
		var p:=ray(j*2.4)*.167+U*sample_range(.317,.51)
		pole(-.132*U,p,.004,Color("709442"),3)
		var hue:=Color("f7e5af") if j==0 else Color("9e91fc")
		for k in 6:
			var d:=ray(k*TAU/6.+j)
			var w:=d.cross(U)*.025
			var face:=U+d*.51
			var q:=p+d*.035+U*.027
			var tip:=p+d*(.047 if k%2 else .065)+U*(.083 if k%2 else -.003)
			var mid:=p+d*.018+U*.016
			var m:=Color("fff3bd") if not k%2 else hue
			for v:Vector3 in [p,q+w,mid,p,mid,q-w,q+w,tip,mid,mid,tip,q-w]:
				pt(v,face,m if v==mid else hue)
		pole(p,p+U*.026,.007,Color("e7a82d"),4)
	end()

func lily():
	begin(2.)
	for i in 5:
		var p:=ray(i*2.4)*(.15+.085*i)+i*.0021*U
		var r:=sample_range(.112,.18)
		for j in 16:
			var a:=j*.369+i
			var color:=Color("396b40").lerp(Color("7b9b46"),.44+.12*sin(j+i))
			pt(p,U,color*.66)
			pt(p+ray(a)*r+U*(.012+.005*sin(3.*a)),U,color)
			pt(p+ray(a+.369)*r+U*(.012+.005*sin(3.*(a+.369))),U,color*1.17)
		if i==2:
			for j in 16:
				var d:=ray(j*2.4)
				var w:=d.cross(U)*.031
				var q:=p+d*.05+U*(.024+j*.003)
				var tip:=p+d*(.112-j*.004)+U*(.031+j*.006)
				for v:Vector3 in [p,q+w,tip,p,tip,q-w]:
					pt(v,U+d*.51,Color("d796a7") if v==p else Color("fff0e7"))
			pole(p,p+U*.081,.02,Color("ffad2d"))
	end()



func canoe():
	begin(2.)
	# Painted clinker hull, varnished ribs, rolled blanket and crossed oar.
	for side in [-1.,1.]:
		var prev=[]
		for j in 21:
			var t:=j*.1-1.
			var radius:float=.485*(1.-t*t)+.018
			var h:=.269+.209*pow(absf(t),3.)
			var row=[]
			for i in 4:
				var p:=Vector3(radius*side*(.55+.15*i),-.138+(h+.138)*i/3.,1.77*t)
				row.append(p)
				if not j:continue
				if i:
					quad(prev[i-1],prev[i],p,row[i-1],Vector3(side,.35,.52*t),[Color.WHITE,Color("743822"),Color("bf4023"),Color("cc4f25")][i])
				if i==3:
					pole(prev[i],p,.034,Color("ffe1a3"))
					if side>0:
						quad(Vector3(-prev[0].x,-.059,prev[0].z),prev[0],row[0],Vector3(-row[0].x,-.059,p.z),U,Color("78412b"))
			prev=row
	for z in [-.94,.0,.97]:
		var w=.465*(1.-z*z/3.14)
		quad(Vector3(-w,.219,z-.133),Vector3(w,.219,z-.133),Vector3(w,.219,z+.133),Vector3(-w,.219,z+.133),U,Color("cd8a4c"))
	pole(Vector3(-.21,.32,-.94),Vector3(.19,.32,-.94),.142,Color("315862"),9)
	pole(Vector3(-.49,.34,.83),Vector3(.62,.39,-.91),.025,Color("e29b4c"))
	quad(Vector3(-.45,.34,.77),Vector3(-.83,.333,1.05),Vector3(-.72,.333,1.17),Vector3(-.5,.34,.92),U,Color("af6233"))
	# The stems close the old open seam. A rubbed brass sheer, limber ribs
	# and two cross straps secure the folded bedroll at the after thwart.
	for i in [-1.,1.]:
		var p:=Vector3(0.,-.144,i*1.771)
		pole(p,p+U*.651,.036,Color("673724"),7)
		pole(p+U*.581,p+U*.651,.041,Color("d39a53"),7)
		for k in range(1,20,3):
			var t:=.1*k-1.
			var w:float=(.485*(1.-t*t)+.018)*i
			var h:=.269+.209*pow(absf(t),3.)
			pole(Vector3(w*.563,-.071,t*1.77),Vector3(w*.975,h-.008,t*1.77),.019,Color("dfaa68"),5)
		for j in 20:
			var a:=j*.1-1.
			var b:=a+.1
			var q:=Vector3((.485*(1.-a*a)+.018)*i*.866,.137+.139*pow(absf(a),3.),1.77*a)
			var r:=Vector3((.485*(1.-b*b)+.018)*i*.866,.137+.139*pow(absf(b),3.),1.77*b)
			pole(q,r,.009,Color("ffa84a"),4)
		var u:=Vector3(i*.128,.32,-.94)
		pole(u-.017*R,u+.017*R,.147,Color("bb8851"),11)
		var stop:=Vector3(i*.357,.253,.926)
		pole(stop,stop+U*.116,.019,Color("704c39"),5)
		pole(stop+U*.106-.068*Z,stop+U*.106+.068*Z,.022,Color("b88b44"),5)
	# Rope coiled by the oar blade.
	var last:=Vector3.ZERO
	for j in 44:
		var a:=j*.48
		var r:=.043+.0017*j
		var q:=Vector3(.093+sin(a)*r,.229+j*.00049,.966+cos(a)*r)
		if j:pole(last,q,.008,Color("dfb66e"),4)
		last=q

	end()

var anchors:=PackedVector3Array()
func shore_roots():
	var result:=anchors
	anchors=PackedVector3Array()
	return result

func place(kind:int,p:Vector3,s:Vector3,c:Color,angle:float):
	if kind<=3 and p.y>.39 and absf(p.x)<47.:anchors.append(p)
	if not batches.has(kind):batches[kind]=[]
	batches[kind].append([Transform3D(Basis(U,angle).scaled_local(s),p),c])

func flush():
	for kind in batches:
		var items:Array=batches[kind]
		var mm:=MultiMesh.new()
		mm.transform_format=MultiMesh.TRANSFORM_3D
		mm.use_colors=true
		mm.mesh=models[kind]
		mm.instance_count=items.size()
		for i in items.size():
			mm.set_instance_transform(i,items[i][0])
			mm.set_instance_color(i,items[i][1])
		var obj:=MultiMeshInstance3D.new()
		obj.multimesh=mm
		obj.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		obj.visibility_range_end=158. if distant else [86.,62.,89.,56.,67.,185.,36.,35.][kind]
		if kind>=6:obj.layers=2
		obj.extra_cull_margin=.48
		add_child(obj)
	batches.clear()

func rock(p:Vector3,r:float):
	var col:=Color("606564").lerp(Color("baa789"),rng.randf())
	place(0,p-Vector3.UP*.09*r,Vector3(r,sample_range(.43,.8)*r,r*sample_range(.68,1.38)),col,rng.randf()*TAU)

func bank(s:float,l:float)->Vector3:
	return road.bank(s,l)

func row(s:float,side:float):
	if road.pool(s,side*10.)<.5:return
	var a:=3.1
	var b:=12.
	if bank(s,b*side).y>WATER:return
	for j in 9:
		var u:=(a+b)*.5
		if bank(s,u*side).y>WATER:a=u
		else:b=u
	var edge:=a*side
	var p:=bank(s,edge)
	var shade:=sin(s*.831+.57*sin(s*.59))+.58*sin(s*.312+side)+.28*sin(s*1.88)
	if shade>.17:
		var spread:=sample_range(.72,1.37)
		place(2,p-U*.024,Vector3.ONE*spread,Color.WHITE,rng.randf()*TAU)
		if shade>.87:
			place(2,p+R*side*.42-U*.066,Vector3.ONE*spread*.68,Color("ecf28c"),rng.randf()*TAU)
	if shade<.65:
		rock(p,sample_range(.126,.542))
		for i in 2:rock(p+ray(rng.randf()*TAU)*.25,sample_range(.087,.229))
	if rng.randf()<.209:
		place(3,p+U*.03,Vector3.ONE*sample_range(.87,1.72),Color.WHITE,rng.randf()*TAU)
	if rng.randf()<.089:
		var q:=p+R*side*sample_range(.83,2.47)
		q.y=.502
		place(4,q,Vector3.ONE*sample_range(.72,1.34),Color.WHITE,rng.randf()*TAU)
	for j in 4:
		var l:=side*(3.18+(.515*j)+sample_range(-.12,.18))
		var q:=bank(s,l)
		if q.y<WATER+.15:continue
		var m:=.87+.25*sin(.78*s+l*1.52)+.21*cos(1.841*s)
		if rng.randf()<.91:
			var seed_turn:=rng.randf()*TAU
			var volume:=.71+.25*sin(seed_turn+shade)+.23*cos(l*.88+s*1.39)
			if volume>.38:place(1,q-U*.035,Vector3(m,m*volume,m),Color.WHITE.lerp(Color("c7deda"),.53+.4*sin(seed_turn)),seed_turn)
		if rng.randf()<.19:rock(q,sample_range(.095,.343)*m)
		if rng.randf()<.14:place(3,q,Vector3.ONE*m,Color.WHITE,rng.randf()*TAU)
	if shade<-.48:
		var q:=bank(s,edge*.89)
		var h:=q.y-WATER
		var r:=sample_range(.38,.97)
		place(0,q-U*(h*.55),Vector3(r*1.18,h*.63+r*.49,r*.88),Color("656969").lerp(Color("aa9e83"),rng.randf()),rng.randf()*TAU)
	if absf(shade)>.44:
		var mid:=bank(s,edge*.794)
		place(1,mid-U*.068,Vector3.ONE*sample_range(.96,1.53),Color("cfffd9"),rng.randf()*TAU)
		if rng.randf()<.23:place(3,mid,Vector3.ONE*sample_range(.88,1.17),Color.WHITE,rng.randf()*TAU)

func far_cove(a:float,b:float,side:float):
	for i in range(22,96):
		var l:=side*(i*.5+rng.randf()*.48)
		var lo:=a
		var hi:=b
		if bank(lo,l).y>WATER or bank(hi,l).y<WATER:continue
		for j in 8:
			var t:=(lo+hi)*.5
			if bank(t,l).y>WATER:hi=t
			else:lo=t
		var p:=bank(lo,l)
		var shade:=sin(l*.79)+.46*sin(l*1.8)
		if shade<.58:
			rock(p,sample_range(.47,1.55))
			rock(p+R*.72,sample_range(.31,.58))
		if shade>-.39:
			place(2,p,Vector3.ONE*sample_range(.92,1.88),Color.WHITE,rng.randf()*TAU)
			place(1,p+R*.3,Vector3.ONE*1.5,Color.WHITE,rng.randf()*TAU)
		if shade>.89:place(3,p,Vector3.ONE*2.,Color.WHITE,rng.randf()*TAU)
	flush()

func build(track):
	road=track
	rng.seed=625456
	material.shader=preload("res://reedbed.gdshader")
	var grain:=RandomNumberGenerator.new()
	grain.seed=568261
	var bits:=PackedByteArray()
	bits.resize(128*128*4)
	for i in 128*128:bits.encode_u32(i*4,grain.randi())
	var noise:=Image.create_from_data(128,128,false,Image.FORMAT_RGBA8,bits)
	noise.generate_mipmaps()
	material.set_shader_parameter("grit",ImageTexture.create_from_image(noise))
	pebble()
	rushes(false)
	rushes(true)
	iris()
	lily()
	canoe()
	for zone in [Vector3(0,85,-1),Vector3(98,253,1),Vector3(460,585,1),Vector3(504,585,-1)]:
		for i in range(int(zone.x),int(zone.y)):
			for j in 3:row(i+(j+rng.randf())/3.,zone.z)
			if i%24==0:flush()
		flush()
	distant=true
	far_cove(56.,81.,-1.)
	far_cove(199.,252.,1.)
	far_cove(553.,585.,1.)
	far_cove(563.,585.,-1.)
	distant=false
	for p in [Vector3(48.,-15.6,.98),Vector3(166.,11.3,-.48),Vector3(549.,-19.6,.73)]:
		var q:=bank(p.x,p.y)
		q.y=.48
		place(5,q,Vector3.ONE*1.1,Color.WHITE,p.z)
		flush()

	pebble(true)
	eelgrass()
	for zone in [Vector3(0,85,-1),Vector3(98,253,1),Vector3(460,585,1),Vector3(504,585,-1)]:
		apron(zone.x,zone.y,zone.z)

func update_shore(t:float):
	material.set_shader_parameter("age",t)

# A flooded apron of pale sand wraps around the same survey contour as
# the bank. Its falloff ends below the existing bed, including at both tips.
func waterline(s:float,side:float)->float:
	if road.pool(s,side*10.)<.5 or bank(s,side*12.).y>WATER:return 0.
	var a:=3.05
	var b:=12.
	for j in 10:
		var mid:=(a+b)*.5
		if bank(s,side*mid).y>WATER:a=mid
		else:b=mid
	return (a+b)*.5*side

func bed_at(s:float,x:float,side:float,u:float)->Vector3:
	var run:=4.51+1.31*sin(s*.247+.62*side)+.739*sin(s*.554+.19)+.24*sin(s*1.32)
	if side<0. and s<82.:run+=2.34*(1.-smoothstep(47.,82.,s))
	if side>0.:run=lerpf(3.12,run,smoothstep(2.,8.,absf(s-166.)))
	var a:=maxf(u,0.)
	var fall:=.043+.078*a+.49*pow(a,2.12)+1.72*smoothstep(.84,1.49,a)
	var wash:=.047*sin(2.28*s+.87*a)+.054*cos(.71*s-6.14*a)+.029*sin(4.*s+11.7*a)
	return Vector3(x+side*run*u,WATER-fall+wash,-s)

func apron(a:float,b:float,side:float):
	var vert:=PackedVector3Array()
	var normals:=PackedVector3Array()
	var shades:=PackedColorArray()
	var uv:=PackedVector2Array()
	var tris:=PackedInt32Array()
	var spans:Array[Vector2]=[]
	var last:=-1
	var count:=roundi((b-a)*2.5)
	var cols:=16
	for k in count:
		var s:=a+.4*k
		var edge:=waterline(s,side)
		if edge==0.:
			last=-1
			continue
		var x:=bank(s,edge).x
		var index:=vert.size()
		if last<0:spans.append(Vector2(k,k))
		else:spans[spans.size()-1].y=k
		for j in cols:
			var u:=(j-1)*.108
			var p:=bed_at(s,x,side,u)
			var slope:=bed_at(s,x,side,u+.002)-bed_at(s,x,side,u-.002)
			var lateral:=bed_at(s+.002,x,side,u)-bed_at(s-.002,x,side,u)
			vert.append(p)
			normals.append(slope.cross(lateral).normalized()*side)
			shades.append(Color.WHITE)
			uv.append(Vector2(3.,u))
			if j and last>=0:
				var i:=index+j
				var h:=last+j
				tris.append_array(PackedInt32Array([h-1,i-1,i,h-1,i,h]))
		last=index
	# Only populate continuous sections. Trim detached triangles into the
	# existing terrain in the last 2.8 metres of any flooded segment.
	var offset:=0
	for span in spans:
		for k in range(int(span.x),int(span.y)+1):
			var end:=minf(k-span.x,span.y-k)
			if end<7.:
				for j in cols:
					var q:=vert[offset+j]
					q.y-=(1.-smoothstep(0.,7.,end))*2.52
					vert[offset+j]=q
			elif k%2==0:
				scatter(a+k*.4,vert[offset+1].x,side)
			offset+=cols
			if k%48==0:flush()
		flush()
	if tris.is_empty():return
	var arrays:=[]
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX]=vert
	arrays[Mesh.ARRAY_NORMAL]=normals
	arrays[Mesh.ARRAY_COLOR]=shades
	arrays[Mesh.ARRAY_TEX_UV]=uv
	arrays[Mesh.ARRAY_INDEX]=tris
	var shoal:=ArrayMesh.new()
	shoal.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	var obj:=MeshInstance3D.new()
	obj.mesh=shoal
	obj.material_override=material
	obj.layers=2
	obj.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(obj)

func scatter(s:float,x:float,side:float):
	var shoal:=sin(s*.58+side)+.53*cos(s*.26)+.47*sin(s*1.67)
	var u:=sample_range(.085,.601)
	var pos:=bed_at(s,x,side,u)
	if shoal>.35:
		var r:=sample_range(.129,.467)
		rock(pos+U*r*.087,r)
		for j in 3:
			var q:=bed_at(s,x,side,u+sample_range(-.127,.118))
			q.z+=sample_range(-.27,.31)
			rock(q,sample_range(.075,.206))
	for j in (23 if shoal>.1 else 8):
		var q:=bed_at(s,x,side,clampf(u+sample_range(-.27,.24),.011,.86))
		q.z+=sample_range(-.29,.31)
		var r:=sample_range(.034,.119)
		q.y-=r*.062
		var col:=Color("536161").lerp(Color("d6b680"),rng.randf())
		place(6,q,Vector3(r*1.36,r*.67,r*.86),col,rng.randf()*TAU)
	if shoal<-.52:
		for j in 4:
			var q:=bed_at(s,x,side,sample_range(.23,.788))
			q.z+=sample_range(-.24,.24)
			place(7,q-U*.043,Vector3.ONE*sample_range(.58,1.26),Color.WHITE,rng.randf()*TAU)
	if shoal>.99 and u<.46:
		place(2,pos-U*.026,Vector3.ONE*sample_range(.73,1.12),Color.WHITE,rng.randf()*TAU)

	# Long gravel tongues fan out into the lake at the mouths of runnels.
	# The banks are high here, so the outer edge can be seen from the road.
	var fan:=sin(s*.44+side)+.64*cos(s*.766)+.39*sin(1.37*s)
	if fan>.27:
		var t:=.742+.106*sin(.47*s)
		var out:=bed_at(s,x,side,t)
		var radius:=sample_range(.256,.593)
		place(0,out,Vector3(radius*1.24,radius*.94,radius*.91),Color("545d57").lerp(Color("ad9a72"),rng.randf()),rng.randf()*TAU)
		for i in 8:
			var r:=sample_range(.051,.155)
			var q:=bed_at(s,x,side,t+sample_range(-.16,.099))
			q.z+=sample_range(-.318,.343)
			place(6,q,Vector3(r,r*.87,r*1.22),Color("82938c").lerp(Color("b39165"),rng.randf()),rng.randf()*TAU)
		if fan>.761:
			var site:=bed_at(s,x,side,t-.121)
			place(2,site-U*.021,Vector3.ONE*sample_range(1.02,1.42),Color("e5e7b9"),rng.randf()*TAU)
	elif fan<-.81:
		var pad:=bed_at(s,x,side,sample_range(.668,1.017))
		pad.y=WATER+.018
		place(4,pad,Vector3.ONE*sample_range(.846,1.29),Color.WHITE,sample_range(.0,TAU))


func eelgrass():
	begin(4.)
	for i in 13:
		var d:=ray(i*2.39)
		var r:=sample_range(.041,.213)
		var w:=d.cross(U)*sample_range(.011,.023)
		var h:=sample_range(.14,.352)
		var stem:=Color("376539").lerp(Color("87ab47"),rng.randf())
		var old:=d*r*.16-U*.077
		var wide:=w
		for j in range(1,5):
			var t:=j*.25
			var tip:=d*t*r+t*h*U+R*(.12*t+.048*t*sin(6.*t+i))
			var fw:=w*(1.-.95*t*t)
			quad(old-wide,old+wide,tip+fw,tip-fw,U*.82+d*.4,stem*(.54+.47*t))
			old=tip
			wide=fw
	end()
