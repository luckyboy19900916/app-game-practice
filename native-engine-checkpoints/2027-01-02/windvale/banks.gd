extends Node3D
# S coordinates advance downhill towards -Z; lateral coordinates are in metres.
const U = Vector3.UP
const R = Vector3.RIGHT
const F = Vector3.FORWARD
const LHS = [Vector2(28,61),Vector2(91,120),Vector2(184,232),Vector2(263,318)]
const RHS = [Vector2(9,30),Vector2(73,100),Vector2(198,224),Vector2(260,318)]
const ROAD = preload("res://bankroad.gdshader")
const HERB = preload("res://bankflora.gdshader")
var path
var dice = RandomNumberGenerator.new()
var pieces = {}
var stands = {}
var land = ShaderMaterial.new()
var plants = ShaderMaterial.new()
var st: SurfaceTool
var kind = 0.



func rnd(a,b):return dice.randf_range(a,b)
func direction(a):return Vector3(cos(a),0,sin(a))

func build(road):
	path=road
	dice.seed=146211
	land.shader=ROAD
	plants.shader=HERB
	var bits=PackedByteArray()
	bits.resize(256*256*4)
	for i in 256*256:bits.encode_u32(i*4,dice.randi())
	var noise=Image.create_from_data(256,256,false,Image.FORMAT_RGBA8,bits)
	noise.generate_mipmaps()
	land.set_shader_parameter("grain",ImageTexture.create_from_image(noise))
	make_models()
	for span in [Vector2(-16,139),Vector2(179,320)]:
		var a=span.x
		while a<span.y:
			var b=minf(a+24.,span.y)
			lay(a,b)
			a=b
		plant_strip(span.x,span.y)
	skirts(-16.,139.)
	skirts(179.,320.)
	undergrowth()
	batches()

func lay(a,b):
	var pos=PackedVector3Array()
	var normal=PackedVector3Array()
	var uv=PackedVector2Array()
	var idx=PackedInt32Array()
	var levels=[]
	# The adjacent cliff caps and shores use an exact half-metre lattice.
	for tick in range(-92,45):levels.append(tick*.5)
	for extra in [.25,.7,.93,1.24,1.72,2.24,2.55,2.8,3.25,3.76]:
		levels.append(extra)
		levels.append(-extra)
	levels.sort()
	var count=levels.size()
	var rows=roundi((b-a)*2)+1
	for i in rows:
		var s=a+i*.5
		for j in count:
			var l=levels[j]
			var p=path.bank(s,l)
			pos.append(p)
			uv.append(Vector2(l,s))
			if i and j:
				var k=i*count+j
				idx.append_array(PackedInt32Array([k-count-1,k-1,k,k,k-count,k-count-1]))
	for i in rows:
		for j in count:
			var k=i*count+j
			var dx=pos[k+1 if j<count-1 else k]-pos[k-1 if j else k]
			var dz=pos[k+count] if i+1<rows else path.bank(b+.5,levels[j])
			dz-=pos[k-count] if i else path.bank(a-.5,levels[j])
			normal.append(dx.cross(dz).normalized())
	var arrays=[]
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX]=pos
	arrays[Mesh.ARRAY_NORMAL]=normal
	arrays[Mesh.ARRAY_TEX_UV]=uv
	arrays[Mesh.ARRAY_INDEX]=idx
	var geo=ArrayMesh.new()
	geo.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	var strip=MeshInstance3D.new()
	strip.mesh=geo
	strip.material_override=land
	strip.name="Clay_%d"%int(a)
	add_child(strip)

func pt(p,c,n,w):
	st.set_color(c)
	st.set_normal(n.normalized())
	st.set_uv(Vector2(w,kind))
	st.add_vertex(p)

func tri(a,b,c,tint,n=U,w=0.):
	pt(a,tint,n,w)
	pt(b,tint,n,w)
	pt(c,tint,n,w)

func twig(a,b,r,t,c,sides=5):
	var d=(b-a).normalized()
	var u=d.cross(F if abs(d.z)<.84 else R).normalized()
	var v=d.cross(u)
	for j in sides:
		var i=TAU*j/sides
		var k=i+TAU/sides
		var p=u*cos(i)+v*sin(i)
		var q=u*cos(k)+v*sin(k)
		var n=p+q
		var col=c.darkened(.063*(j%3))
		tri(a+p*r,a+q*r,b+q*t,col,n)
		if t>.0001:tri(a+p*r,b+q*t,b+p*t,col,n)

func blade(p,d,h,w,c,reach):
	var q=d.rotated(U,PI*.5)
	var mid=p+U*h*.68+d*reach*.34
	var end=p+U*h+d*reach
	var n=U+.74*d
	var root=c.darkened(.43)
	var tip=c.lerp(Color("#ede893"),.26)
	for s in [-1.,1.]:
		pt(p+q*s*w,root,n,0.)
		pt(mid+q*w*.64,c,n,.41)
		if s<0.:pt(mid-q*w*.64,c,n,.41)
		else:pt(p-q*w,root,n,0.)
	pt(mid-q*w*.64,c,n,.41)
	pt(mid+q*w*.64,c,n,.41)
	pt(end,tip,n,1.)

func grass(c,tall):
	kind=1.
	for j in (13 if tall else 10):
		var d=direction(2.4*j)
		var p=d*rnd(.016,.178)-U*.083
		var h=rnd(.23,.49) if tall else rnd(.105,.284)
		blade(p,d,h,rnd(.013,.028),c.darkened(rnd(0,.21)),rnd(.082,.236))
		if tall and j%4==0:
			var q=d.rotated(U,PI*.5)*.006
			var top=p+U*(h+.27)+d*.148
			var straw=Color("#e1bc67")
			pt(p-q,c,U,0.)
			pt(p+q,c,U,0.)
			pt(top,straw,U,.79)
			var axis=U*.166+d*.109
			for k in 7:
				var u=top+axis*k*.14
				var edge=q*(2.-.13*k)*(1 if k%2 else -1)
				tri(u,u+edge+U*.021,u+edge*1.52+U*.054+d*.017,straw.lightened(k*.033),U,.79)

func flower(c):
	kind=3.
	for j in 5:
		var d=direction(j*2.4)
		var center=d*rnd(.042,.21)+U*rnd(.23,.47)
		var q=d.rotated(U,PI*.5)*.006
		var bottom=d*.09-U*.067
		pt(bottom-q,Color("#497438"),U,0.)
		pt(bottom+q,Color("#68943c"),U,0.)
		pt(center,c,U,.76)
		var n=(U+d*.96).normalized()
		var u=q.normalized()
		var v=n.cross(u)
		var radius=rnd(.038,.075)
		for k in 8:
			var t=k*.7854
			var dir=(u*cos(t)+v*sin(t))*radius
			var side=n.cross(dir)*.29
			var end=center+dir+n*radius*.19
			var a=end-dir*.29+side
			var b=end-dir*.29-side
			tri(center,a,b,c,n,.76)
			tri(end,a,b,c.lightened(.126),n,.76)
			tri(center+n*radius*.31,center+dir*.35+side*.48,center+dir*.35-side*.48,Color("#ffae25"),n,.76)

func boulder():
	kind=4.
	var tiers=[]
	for h in [-.93,-.12,.63,.96]:
		var row=[]
		for j in 8:
			var a=j*TAU/8
			var d=direction(a)
			var p=d*(1.-abs(h)*.36)*rnd(.8,1.15)+U*(h+rnd(-.11,.11))
			if h>.8:p-=d*.19
			row.append(p)
		tiers.append(row)
	for k in 4:
		for j in 8:
			var p=tiers[k][j]
			var q=tiers[k][(j+1)%8]
			var a=tiers[k+1][j] if k<3 else U*.98
			var b=tiers[k+1][(j+1)%8] if k<3 else a
			var n=(a-p).cross(q-p).normalized()
			var c=Color.WHITE.darkened(.38-k*.084+rnd(-.05,.04))
			tri(p,a,q,c,n)
			if k<3:tri(a,b,q,c,n)

# A folded crown with an irregular round core and several scales of leaf fans.
# Consume the original 168 random draws to preserve the ground scatter layout.
func spray(p,r,base,top):
	var start=dice.state
	for k in 168:rnd(0.,1.)
	var after=dice.state
	dice.state=start
	var tilt=direction(rnd(0,TAU))*rnd(.07,.36)
	var h=rnd(.87,1.31)
	var rows=[]
	for j in 3:
		var row=[]
		var f=(j-1)*.58
		for k in 8:
			var a=k*PI*.25+j*.39
			var d=direction(a)
			var length=rnd(.83,1.06)*(.91-.41*abs(f))
			row.append(p+((U*h+tilt)*(f+rnd(-.12,.12))+d*length)*r)
		rows.append(row)
	for k in 8:
		var q=(k+1)%8
		var d=direction(k*PI*.25+.58)
		tri(p-U*r*h*.81,rows[0][k],rows[0][q],base,d+U*.15,.21)
		for j in 2:
			var n=d+(j*.63+.21)*U
			var c=base.lerp(top,.13+.24*j+rnd(-.08,.09))
			tri(rows[j][k],rows[j][q],rows[j+1][k],c,n,.26)
			tri(rows[j][q],rows[j+1][q],rows[j+1][k],c,n,.26)
		tri(rows[2][k],rows[2][q],p+(U*h+tilt)*r*.89,base.lerp(top,.63),U+d*.41,.29)
	for k in 34:
		var a=2.4*k
		var d=direction(a)
		var t=(k+.5)/17.-1.
		var q=direction(a+PI*.5)
		var normal=(d*sqrt(1.-t*t)+U*t).normalized()
		var origin=p+((U*h+tilt)*t*.69+d*sqrt(1.-t*t)*.68)*r
		var shaft=(normal*.64+U*rnd(.05,.51)+d*.46+q*rnd(-.31,.31)).normalized()
		var long=r*rnd(.31,.63)
		var c=base.lerp(top,clampf(.49+.45*t+rnd(-.25,.19),.02,1.))
		var n=normal*.7+U*.87
		var center=origin+shaft*long*.65
		var tip=origin+shaft*long-U*long*.21
		var arm=q*long*rnd(.27,.5)
		for side in [-1.,1.]:
			var edge=center+side*arm-U*long*.27
			tri(origin,edge,tip,c,n+q*side*.23,.72)
			tri(origin,edge,edge+side*arm*.71+shaft*long*.27,c.lightened(.038),n,.87)
	dice.state=after

func undergrowth():
	# Vermilion poppy bowls and dark seed cups grouped into three swathes.
	var save=dice.state
	dice.seed=331918
	for variant in 2:
		st=SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		kind=3.
		for i in 4:
			var d=direction(i*2.4)
			var stem=d*.145-U*.045
			var head=stem+d*.079+U*rnd(.56,.92)
			var side=d.rotated(U,PI*.5)
			var green=Color("#699342")
			var c=Color("#df3530") if variant==0 else Color("#ef711e")
			for k in 2:
				var left=side*.006 if k==0 else d*.006
				pt(stem-left,green,U,0.)
				pt(stem+left,green,U,0.)
				pt(head,green,U,.61)
			for k in 3:
				var q=stem.lerp(head,.29+.156*k)
				var out=side*(1 if k%2 else -1)
				tri(q,q+out*.113+U*.12,q+out*.043+d*.033+U*.078,green,U,.2+.11*k)
			var axis=(U*.59+d).normalized()
			var v=axis.cross(side)
			for k in 6:
				var t=k*TAU/6
				var a=side*cos(t)+v*sin(t)
				var b=axis.cross(a)
				var edge=head+a*.077+axis*rnd(.028,.062)
				var mid=head+a*.055+axis*.008
				var hue=c.lerp(Color("#ffb453"),rnd(.01,.18))
				for f in [-1.,1.]:
					var wing=mid+b*f*.032
					tri(head,mid,wing,c,axis,.61)
					tri(mid,wing,edge,hue,axis,.61)
					tri(wing,edge,edge+b*f*.028-a*.006,hue,axis,.61)
				tri(head+axis*.027,head+a*.024+b*.015,head+a*.024-b*.015,Color("#622f24"),axis,.61)
		st.index()
		pieces[14+variant]=st.commit()
	for band in [Vector3(4.,21.,-1.),Vector3(84.,95.,1.),Vector3(251.,264.,-1.)]:
		for i in 136:
			var s=rnd(band.x,band.y)
			var width=sin((s-band.x)/(band.y-band.x)*PI)
			var l=band.z*(3.35+.65*abs(sin(.81*s))+(2.31*width+.25)*rnd(.04,1.))
			var p=path.bank(s,l)
			if p.y<.22:continue
			var alt=sin(.82*s+l*.68)+rnd(-.74,.74)
			plant(14 if alt<.23 else 15,p,rnd(.79,1.21),rnd(.78,1.35)*(.87+.23*width),rnd(.79,1.21),Color.WHITE,rnd(0,TAU))
	dice.state=save

func tree(variant):
	kind=2.
	var bark=Color("#503532")
	var tint=[Color("#255347"),Color("#456333"),Color("#984021"),Color("#9f661b")][variant]
	var high=[Color("#70a350"),Color("#acbc4b"),Color("#fe762a"),Color("#ffce44")][variant]
	var lean=direction(rnd(0.,TAU))*rnd(.03,.098)
	var rings=[-U*.14,U*.045,U*.21-lean*.17,U*.402+lean*.29,U*.573+lean*.58,U*.781+lean,U*.993+lean]
	var widths=[.054,.039,.034,.027,.023,.014,.003]
	for k in 6:
		twig(rings[k],rings[k+1],widths[k],widths[k+1],bark,8)
	for k in 6:
		var d=direction(k*1.0472)
		var foot=d*.064+U*(.009+.007*cos(k*11.))
		twig(U*(.094+.016*cos(k*7.)),foot,.017,.022,bark,7)
		twig(foot,d*rnd(.094,.109)-U*.044,.022,.005,bark,7)
		twig(foot,foot+d*.027+d.rotated(U,PI*.5)*.036-U*.032,.012,.002,bark)
		var p=rings[2]+d*.024+U*(.018+.086*sin(2.6*k+variant*1.77))
		var end=p+d*.032+U*.029
		if k==variant+1:
			twig(p,end,.014,.008,bark,7)
			twig(end,end+d*.007+U*.006,.008,.006,Color("#b8905c"),7)
	for i in 12:
		var a=2.4*i
		var branch=direction(a)
		var root=rings[3+floori(i/4.)]
		var t=i/12.
		var reach=rnd(.233,.398)-t*.148+.012*cos(3.1*variant+i)
		var joint=root+U*(rnd(.111,.168)+.041*sin(i*2.47+variant))*1.04+branch*reach*.51
		var end=joint+U*rnd(.036,.164)+direction(a+.36)*reach*.51
		var off=joint+direction(a-.86)*reach*.47+U*.087
		twig(root,joint,.019-t*.008,.009,bark)
		twig(joint,end,.011,.003,bark)
		twig(joint,off,.008,.002,bark)
		var size=rnd(.111,.171)+.011*sin(i*2.43+variant*4.)
		spray(end,size,tint.lerp(high,.18*t),high)
		if i%2==0:spray(off,size*.82,tint,high.lerp(tint,.32))
		else:spray(joint,.103,tint.darkened(.07),high.lerp(tint,.37))
	spray(rings.back()+U*.055,.163,tint.lerp(high,.29),high)

func leaf():
	kind=.0
	var center=U*.011
	for j in 7:
		var a=(j-3)*.73
		var w=.047+.029*cos(a)
		var d=direction(a)
		var q=direction(a+PI*.5)*.014
		var m=d*w*.55+U*.007
		for sign_x in [-1,1]:
			var edge=m+q*sign_x
			tri(center,edge,d*w+U*.011,Color.WHITE.darkened(.061*j))
			tri(center,edge,m*.7+q*sign_x,Color.WHITE)
	tri(Vector3(-.068,.006,0),center+F*.003,center-F*.003,Color("#a15f20"))

# An open bough proxy keeps the shadow cost independent of leaf density.
func shadow_tree():
	kind=2.
	twig(-U*.13,U*.88,.034,.014,Color.WHITE,5)
	for j in 37:
		var h=.462+.54*j/37.+.037*cos(j*3.87)
		var d=direction(j*2.4)
		var q=d.cross(U)
		var l=.412-.21*j/37.+.06*sin(j*2.92)
		var p=U*h
		var b=p+U*.091+d*l
		tri(p-q*.036,b-q*.118,b+q*.118,Color.WHITE)
		tri(p+U*.138,b-q*.118,b+q*.118,Color.WHITE)
		tri(b+q*.114,b+d*.106,b-q*.025,Color.WHITE)
		tri(b-q*.114,b-d*.04,b+d*.092-q*.075,Color.WHITE)
		tri(b-U*.013,b+d*.127+q*.055,b+d*.092+q*.069,Color.WHITE)
		tri(b-U*.13,p,b,Color.WHITE)

func gravel():
	kind=4.
	for j in 6:
		var p=direction(j*TAU/6.)*.933
		var q=direction((j+1)*TAU/6.)*.933
		var c=Color.WHITE.darkened(.029*j)
		tri(p,q,U*.94,c,U+p*.56)
		tri(p,q,-U*.92,c.darkened(.36),U+p)

func make_models():
	for j in 14:
		st=SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		match j:
			0,1,2,3:tree(j)
			4:boulder()
			5:grass(Color("#8bac44"),false)
			6:grass(Color("#82994a"),true)
			7:flower(Color("#fff3ba"))
			8:flower(Color("#ffb42b"))
			9:flower(Color("#d492b6"))
			10:leaf()
			11:grass(Color("#528347"),false)
			12:shadow_tree()
			13:gravel()
		st.index()
		pieces[j]=st.commit()

func clear_for_big(s,l):
	if s< -13 or (s>133 and s<185):return false
	for zone in (LHS if l<0 else RHS):
		if s>zone.x-2.6 and s<zone.y+2.6 and abs(l)<20.5:return false
	return true

func plant(id,p,w,h,d,col,angle,align=U):
	var s=-p.z
	var gap=maxf(w,d)*1.22 if id in [4,13] else (.68 if id>4 else 5.9)
	if s>139.-gap and s<179.+gap:return
	var cell=Vector3i(id,floori(-p.z/24.),0)
	if not stands.has(cell):stands[cell]=[]
	var b=Basis(Quaternion(U,align))*Basis(U,angle)*Basis.from_scale(Vector3(w,h,d))
	stands[cell].append([Transform3D(b,p),col])
	if id<4:
		var proxy=Vector3i(12,cell.y,0)
		if not stands.has(proxy):stands[proxy]=[]
		stands[proxy].append([Transform3D(b,p),col])

func scatter(id,s,l,scale):
	var pos=path.bank(s,l)
	if pos.y<.08:return
	var light=rnd(.74,1.09)
	plant(id,pos,scale,rnd(.72,1.26)*scale,scale,Color(light,light,light),rnd(0,6.28))

func skirts(a,b):
	# The meadow thins to low shrubs on the exposed slope. Keep large
	# objects and all visible clusters clear of building pads.
	for j in range(int(a),int(b)):
		for k in 5:
			var s=j+rnd(.12,.88)
			var l=rnd(-25.,-7.)
			if not clear_for_big(s,l):continue
			var size=rnd(1.28,2.28)
			for i in 5:
				scatter(11,s+rnd(-.53,.53),l+rnd(-.68,.68),size)
			if k==1:scatter(6,s,l,size)
func plant_strip(a,b):
	for j in range(int(a),int(b)):
		var curve=absf(path.curvature(j))
		var turn=clampf(curve*28.,0.,1.)
		for side in [-1.,1.]:
			# Mown fringe becomes dense tall grass further up the bank.
			for i in 64:
				var s=j+rnd(.04,.96)
				var l=side*(2.52+pow(rnd(0.,1.),1.55)*5.8)
				var t=absf(l)
				var cluster=.5+.5*sin(.86*s+.94*t+side*4.)*sin(s*.51-.72*t)
				var size=(.48+.66*smoothstep(2.42,3.38,t))*(.78+.56*cluster)
				var id=11 if rnd(.0,1.)<.28 else 5
				if i%4==0 and t>3.3 and cluster>.36:id=6
				scatter(id,s,l,size)
			for i in 7:
				var s=j+rnd(.1,.9)
				var t=side*rnd(3.31,6.4)
				if sin(s*.67+t)*.65+.35*sin(s*1.76)>.13:
					scatter(7+i%3,s,t,rnd(.66,1.21))
			for i in 12:
				var s=j+rnd(.07,.93)
				var t=side*rnd(2.56,4.21)
				var size=rnd(.034,.21)
				if abs(t)<3.15:size*=.47
				var p=path.bank(s,t)
				plant(13 if size<.12 else 4,p-U*size*.29,size,size*rnd(.33,.94),size*.84,Color("#887366"),rnd(0.,6.28))
			if j%3==0:
				var s=j+rnd(0.,1.)
				var t=side*rnd(4.1,9.6)
				if clear_for_big(s,t):
					for k in 5:
						var p=path.bank(s+rnd(-.81,.81),t+rnd(-.6,.6))
						var size=rnd(.31,.82)
						plant(4,p-U*size*.36,size,size*rnd(.56,1.37),size*.89,Color("#82796e"),rnd(0.,6.28))
			if j%4==0:
				var s=j+rnd(.05,1.42)
				var t=side*(rnd(4.06,6.32)+turn*.78)
				if clear_for_big(s,t) and rnd(0.,1.)<.83:
					var p=path.bank(s,t)
					if p.y>path.point(s).y-1.28:
						var h=rnd(7.73,10.76)
						var id=dice.randi_range(0,3) if j%8==0 else dice.randi_range(0,1)
						var width=h*rnd(.88,1.16)
						h=maxf(h,(path.deck(s)-p.y+3.52)/.41)
						plant(id,p,width,h,width,Color.WHITE,rnd(0.,TAU))
			# Spilled gravel & curling leaves follow the outside of bends.
			for k in 9:
				var s=j+rnd(.099,.9)
				var l=side*(2.55-pow(rnd(0.,1.),2.2)*2.4)
				var p=path.point(s,l)
				var size=rnd(.012,.061)
				var shade=Color("#c89967").lerp(Color("#786648"),rnd(0.,1.))
				plant(13,p-U*.001,size,size*.31,size*.68,shade,rnd(0.,TAU))
				if k<turn*1.53 and abs(l)>1.15:
					var n=(path.point(s,l+.02)-p).cross(path.point(s+.02,l)-p).normalized()
					plant(10,p+U*.008,1.,1.,1.,Color("#ed922e") if j%3 else Color("#d44c20"),rnd(0.,TAU),n)
		# Distant tiers on the high bank; randomised spacing avoids sawtooth silhouettes.
		for k in 3:
			var s=j+rnd(.03,.97)
			var t=-rnd(8.,43.)
			if k==0 and clear_for_big(s,t):
				var h=rnd(5.5,11.)
				plant(dice.randi_range(0,3) if j%5==0 else posmod(j,2),path.bank(s,t),h*.87,h,h*.87,Color("#dfebe3"),rnd(0.,TAU))
			elif not (s>137.8 and s<180.2):
				var p=path.bank(s,t)
				if t< -20:
					var scale=rnd(.47,2.21)
					plant(4,p-U*.37*scale,scale,scale*.82,scale*.89,Color("#6c7066"),rnd(0.,TAU))
		if j%2==0:
			for k in 7:
				var s=j+rnd(.12,1.7)
				var t=rnd(4.1,21.4)
				var p=path.bank(s,t)
				if p.y<.89 and p.y>-.82 and clear_for_big(s,t):
					var scale=minf(t-3.44,rnd(.24,1.06))
					plant(4,p-U*.16,scale,scale*.77,scale,Color("#797569"),rnd(0.,TAU))

func batches():
	for key in stands:
		var m=MultiMesh.new()
		var rows=stands[key]
		var id=key.x
		m.transform_format=MultiMesh.TRANSFORM_3D
		m.use_colors=true
		m.mesh=pieces[id]
		m.instance_count=rows.size()
		for k in rows.size():
			m.set_instance_transform(k,rows[k][0])
			m.set_instance_color(k,rows[k][1])
		var bucket=MultiMeshInstance3D.new()
		bucket.multimesh=m
		bucket.material_override=plants
		bucket.extra_cull_margin=.74
		if id==12:
			bucket.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY
			bucket.visibility_range_end=90.
		elif id>=5:
			# Small ground cover is below the line of sight from the water camera.
			bucket.layers=4
			bucket.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			bucket.visibility_range_end=48. if id==10 else 64.
		elif id<4:
			bucket.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			bucket.visibility_range_end=158.
		else:bucket.visibility_range_end=123.
		add_child(bucket)
	stands.clear()






