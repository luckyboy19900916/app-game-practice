extends Node3D

# A stand is drawn with shared meshes. Keep variation in the silhouette,
# branch angle, individual blade shading and instance transforms.
var rng=RandomNumberGenerator.new()
var st:SurfaceTool
var foliage=0.
const UP=Vector3.UP

func r(a,b):return rng.randf_range(a,b)
func radial(a):return Vector3(cos(a),0,sin(a))
func tri(a,b,c,col,n=UP):
	st.set_normal(n.normalized())
	st.set_color(col)
	st.set_uv(Vector2(foliage,0))
	for p in [a,b,c]:st.add_vertex(p)

func stem(a,b,w,tip,col,sides=4):
	foliage=0.
	var d=(b-a).normalized()
	var tx=d.cross(Vector3.FORWARD if abs(d.z)<.8 else Vector3.RIGHT).normalized()
	var ty=d.cross(tx)
	for i in sides:
		var f=TAU*i/sides
		var g=f+TAU/sides
		var p=tx*cos(f)+ty*sin(f)
		var q=tx*cos(g)+ty*sin(g)
		var n=p+q
		tri(a+p*w,a+q*w,b+q*tip,col,n)
		if tip>.0001:tri(b+q*tip,b+p*tip,a+p*w,col,n)

func trunk(h,w,lean):
	var wood=Color("#684332")
	var joint=lean*.39+UP*h*.43
	stem(-UP*.22,joint,w*1.35,w*.72,wood,7)
	stem(joint,lean+UP*h,w*.75,.004,wood.lightened(.08),5)
	for j in 5:
		var direction=radial(j*1.257)
		stem(UP*.11,direction*w*2.45+UP*.015,w*.68,w*.39,wood)
		stem(direction*w*2.45+UP*.015,direction*w*5.3-UP*.077,w*.43,0.,wood)

func fir(variant):
	var lean=radial(r(0,TAU))*r(.028,.092)
	trunk(1.01,.032,lean)
	var palette=[["#0f373d","#28715a","#8ea63e"],["#163343","#2b6359","#679153"],["#233e40","#527639","#bfc746"],["#162e39","#215462","#598e78"]][variant]
	var count=27+variant
	for j in count:
		var t=j/float(count)
		var a=2.4*j+r(-.23,.23)
		var d=radial(a)
		var q=radial(a+PI*.5)
		var h=.24+t*.74
		var p=UP*h+lean*h
		var length=(.044+.26*pow(1.-t,.77))*r(.82,1.22)
		var tilt=r(-.29,.11)+t*.17
		var end=p+(d+UP*tilt)*length
		if j%2==0:stem(p,end,.014,0.,Color("#624037"))
		var base=Color(palette[0]).lerp(Color(palette[1]),.17+.76*t)
		var tip=Color(palette[1]).lerp(Color(palette[2]),.19+.61*t)
		foliage=1.
		for side in [-1,1]:
			var last=p
			var edge=p
			for k in 5:
				var f=(k+1)*.2
				var middle=p.lerp(end,f)+UP*(.057*sin(PI*f)+.031*f*f)
				var spread=(.054+length*.29)*(1.-f*.69)*r(.8,1.23)
				var new_edge=middle+q*side*spread-UP*spread*.67
				var tooth=new_edge+d*r(.028,.071)+q*side*r(.011,.036)-UP*r(.038,.094)
				var n=UP+q*side*.53+d*.34
				var col=base.lerp(tip,.64*f)
				tri(last,middle,edge,col,n)
				tri(edge,middle,new_edge,col,n)
				tri(edge,new_edge,tooth,base.lerp(tip,r(.33,.9)),n)
				if k%2==0:tri(middle,new_edge,middle+d*.062+side*q*.024-UP*.016,tip,n)
				last=middle
				edge=new_edge
		tri(end-q*.034,end+q*.034,end+d*.12+UP*.062,tip,d+UP)
	for i in 6:
		var p=lean+UP*.875
		tri(p,p+radial(i)*.078,lean+UP*1.12+radial(i)*.025,Color(palette[2]),radial(i)+UP)

func crown(center,w,base,tip):
	foliage=1.
	var roof=center+UP*w*.67
	var low=center-UP*w*.54
	var edge=center+Vector3.RIGHT*w
	for i in 8:
		var b=radial((i+1)*PI*.25)
		var next=center+(b*r(.68,1.1)+UP*r(-.38,.21))*w
		tri(edge,roof,next,base.lerp(tip,r(.33,.75)),b*.45+UP)
		tri(low,edge,next,base,b+.16*UP)
		edge=next
	for j in 16:
		var a=j*2.4
		var d=radial(a)
		var v=radial(a+PI*.5)
		var t=r(-.38,.91)
		var pivot=center+(d*(.64-.31*t)+UP*t)*w
		var out=pivot+(d*r(.39,.89)-UP*r(-.15,.47))*w
		var spread=w*r(.16,.41)
		var n=UP+d*.68
		var color=base.lerp(tip,clampf(t*.65+.27+r(-.18,.31),0.,1.))
		tri(pivot,pivot+v*spread+d*spread,out,color,n)
		tri(pivot,pivot-v*spread+d*spread,out,color,n)
		tri(pivot+UP*spread,pivot+v*spread,pivot+d*w*.5+v*w*.61,color.lightened(.045),n)

func deciduous(kind,variant):
	var thin=kind==1
	var lean=radial(r(0,TAU))*r(.04,.13)
	trunk(.94,.026 if thin else .037,lean)
	var base=Color("#175043") if thin else Color("#386030")
	var tip=Color("#a0c942") if thin else Color("#cfdb59")
	if kind==3:
		base=Color("#a32c16")
		tip=Color("#ffca3e")
	if variant%2==1:
		tip=tip.lerp(Color("#f99527") if kind==3 else Color("#58a96a"),.6)
		base=base.darkened(.19)
	for j in 13:
		var h=.26+.048*j
		var a=j*2.4
		var d=radial(a)
		var p=lean*h+UP*h
		var width=(.09 if thin else .23)*r(.62,1.24)
		var b=p+d*width*.71+UP*r(.047,.128)
		var q=b+radial(a+r(-.6,.6))*width*.42+UP*r(.049,.167)
		stem(p,b,.018,.011,Color("#513735"))
		stem(b,q,.012,.004,Color("#68432a"))
		var size=(.106 if thin else .167)*r(.76,1.26)
		crown(q,size,base.lerp(tip,.31*h),tip)
		crown(b+d*.024,size*.75,base,tip.lerp(base,.24))
	crown(lean+UP*.98,.11,base,tip)

func border(kind):
	var reed=kind==4
	if kind==7:
		for j in 14:
			var a=radial(j*2.4)
			var p=a*r(.03,.61)
			tri(p,p-UP*.12+a*.26,p+radial(j*2.4+1.4)*.35,Color("#96a245").darkened(r(0,.42)))
		return
	for j in 25:
		var a=j*2.4
		var dir=radial(a)
		var q=radial(a+PI*.5)
		var p=dir*r(.02,.38)-UP*.16
		var h=r(.57,1.16) if reed else r(.24,.54)
		var end=p+UP*h+dir*r(.04,.37)
		var mid=p.lerp(end,.62)+UP*.077
		var col=Color("#75a645") if kind==6 else Color("#608531")
		var tip=col.lerp(Color("#e7ce56"),r(.15,.87))
		foliage=1.
		tri(p-q*.036,mid+q*.04,mid-q*.04,col,dir+UP)
		tri(p+q*.036,mid+q*.04,p-q*.036,col,dir+UP)
		tri(mid-q*.04,mid+q*.04,end,tip,dir+UP)
		if reed and j%6==0:
			stem(p,end,.009,.008,Color("#978344"))
			stem(end,end+UP*.14,.026,.021,Color("#a4512b"))
		elif kind==5 and j%2==0:
			for i in 4:
				var s=p.lerp(end,.32+.155*i)+UP*.12
				for side in [-1,1]:tri(s,s+dir*.16,s+q*side*.13+dir*.09,tip)

# A coarse set of leafy vanes contributes to reflection and shadow maps.
func shadow_model(kind):
	st=SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	stem(-UP*.07,UP*.8,.037,0.,Color("#583825"),4)
	foliage=1.
	var shade=Color(["#2b634c","#416a39","#7b9729","#e1861f"][kind])
	for j in 23:
		var t=float(j)/23.
		var a=j*2.41
		var d=radial(a)
		var q=radial(a+PI*.5)
		var w=.12+.215*(1.-t) if kind==0 else (.16 if kind==1 else .37)
		var p=UP*(.3+.61*t)
		var end=p+d*w-UP*.05
		var col=shade.darkened(.26*(1.-t))
		tri(p+UP*.17,end-q*w*.58,end+q*w*.61,col,d+UP)
		tri(p,end-q*w*.58,end+q*w*.61,col,d)
	st.index()
	return st.commit()

func model(kind,variation):
	st=SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	rng.seed=5320+kind*16+variation
	match kind:
		0:fir(variation)
		1,2,3:deciduous(kind,variation)
		_:border(kind)
	st.index()
	return st.commit()

func plant(trees,material):
	rng.seed=568
	var variants={}
	var reflections=[[],[],[],[]]
	var buckets={}
	for data in trees:
		var kind=int(data[4])
		var variant=rng.randi_range(0,3) if kind<4 else 0
		if kind<4:reflections[kind].append(data)
		var name_key=kind*4+variant
		var cell=Vector3i(floori(data[0]/66.),floori((data[2]+34.)/64.),name_key)
		if not buckets.has(cell):buckets[cell]=[]
		buckets[cell].append(data)
	for k in 4:
		buckets[Vector3i(0,0,50+k)]=reflections[k]
		variants[50+k]=shadow_model(k)
	for cell in buckets:
		var rows=buckets[cell]
		var kind=int(rows[0][4])
		if not variants.has(cell.z):variants[cell.z]=model(kind,cell.z%4)
		var batch=MultiMesh.new()
		batch.transform_format=MultiMesh.TRANSFORM_3D
		batch.mesh=variants[cell.z]
		batch.use_colors=true
		batch.instance_count=rows.size()
		for i in rows.size():
			var row=rows[i]
			var b=Basis(Vector3.UP,row[5])*Basis.from_scale(Vector3(row[6],1.,row[6])*row[3])
			batch.set_instance_transform(i,Transform3D(b,Vector3(row[0],row[1],row[2])))
			batch.set_instance_color(i,Color(row[7],row[7],row[7],1.))
		var instance=MultiMeshInstance3D.new()
		add_child(instance)
		instance.multimesh=batch
		instance.material_override=material
		if cell.z>=50:
			instance.layers=4
		else:
			instance.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			instance.layers=2
