extends Node3D
# Brass pinwheels, hinged silk wings, and the short-lived pinwheel blossoms.
var road
var seals=[]
var foil=[]
var material:=StandardMaterial3D.new()
var bits:=MultiMesh.new()
var bursts:=[]
var st:SurfaceTool
const HONEY=Color("#ffc840")
const RED=Color("#dd4526")
const GOLD=Color("#ff9a1d")
const INK=Color("#463028")
const MINT=Color("#39e7df")
const PORCELAIN=Color("#fffbda")
const U=Vector3.UP
const Z=Vector3.BACK
const X=Vector3.RIGHT
func begin():
	st=SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)

func make_part(parent:Node3D):
	st.generate_normals()
	st.index()
	var part:=MeshInstance3D.new()
	part.mesh=st.commit()
	part.layers=4
	part.material_override=material
	parent.add_child(part)
	return part

func triangle(a,b,c,tint):
	st.set_color(tint)
	for p in [a,b,c]:st.add_vertex(p)

func strip(a,b,c,d,tint):
	triangle(a,b,c,tint)
	triangle(c,d,a,tint)

func tube(a,b,r,c):
	var dir=(b-a).normalized()
	var x=dir.cross(U if abs(dir.y)<.9 else X).normalized()*r
	var y=dir.cross(x)
	var prev=x
	for n in range(1,9):
		var t=n*TAU/8.
		var arm=x*cos(t)+y*sin(t)
		strip(a+arm,b+arm,b+prev,a+prev,c)
		triangle(b,b+arm,b+prev,c)
		prev=arm

func loop(radius:float,width:float,z:float,c):
	for k in 48:
		var a=U.rotated(Z,k*TAU/48.)
		var b=U.rotated(Z,(k+1)*TAU/48.)
		var offset=Z*z
		strip(a*radius+offset,b*radius+offset,b*(radius+width)+offset,a*(radius+width)+offset,c)

func emblem(air):
	begin()
	var tone=Color("#0e9296") if air else RED
	var tip=MINT if air else HONEY
	loop(.628,.072,-.01,INK)
	loop(.64,.046,.0,tip)
	loop(.654,.012,.02,PORCELAIN)
	loop(.49,.024,.02,tip)
	for i in 8:
		var a=U.rotated(Z,i*TAU/8.)
		var v=X.rotated(Z,i*TAU/8.)
		var inner=a*.087+Z*.055
		var hair=a*.54-v*.028
		var lip=a*.345+v*.118+Z*.094
		var join=a*.23-v*.088+Z*.041
		triangle(inner,hair,lip,tip)
		triangle(inner,join,hair,tone)
		triangle(lip,hair,a*.402+v*.051+Z*.11,PORCELAIN)
		triangle(a*.49,a*.713+v*.036,a*.713-v*.036,tip)
		triangle(a*.742,a*.652+v*.038,a*.652-v*.038,PORCELAIN)
	tube(-Z*.072,Z*.075,.145,INK)
	tube(Z*.078,Z*.11,.115,tip)
	tube(Z*.11,Z*.153,.066,tone)
	if air:
		for row in 2:
			for sign_x in [-1,1]:
				var mid=-U*(.17*row+.78)
				var e=mid+X*sign_x*.285-U*.17
				strip(mid,e,e-U*.095,mid-U*.095,tip)
	else:
		for sign_x in [-1.,1.]:
			var mid=-U*.637+X*sign_x*.114
			var e=mid-U*.32+X*sign_x*.095
			strip(mid-X*.04,mid+X*.04,e+X*.064,e-X*.048,tone)
	var part=make_part(self)
	var mesh=part.mesh
	part.queue_free()
	return mesh

func wing(sign_x:float,parent):
	begin()
	var pivot=Node3D.new()
	parent.add_child(pivot)
	pivot.position=Vector3(sign_x*.127,.86,.136)
	var R=Vector3.RIGHT*sign_x
	var nose=-Z*.38+U*.19
	var tail=Z*.47+U*.08
	var spars=[]
	for k in 7:
		var t=k/6.
		var spread=R*(1.47*t)
		var heave=U*(sin(PI*t)*.085+t*.212)
		var back=Z*t*t*.424
		var fore=nose+spread+heave+back
		var aft=tail+spread+heave+back-Z*(.67*pow(t,2.28))
		var mid=fore.lerp(aft,.41)+U*(.08-.04*t)
		var m=fore.lerp(mid,.31)
		spars.append([fore,mid,aft])
		tube(fore,mid,.008,INK)
		tube(mid,aft,.008,INK)
		if k:
			var prev=spars[k-1]
			var a=prev[0].lerp(prev[1],.31)
			var color=[PORCELAIN,HONEY,RED,PORCELAIN,HONEY,RED][k-1]
			strip(prev[0],fore,m,a,RED)
			strip(a,m,mid,prev[1],color)
			strip(prev[1],mid,aft,prev[2],color.lightened(.12))
			tube(prev[0],fore,.016,INK)
			tube(prev[2],aft,.014,GOLD)
			if k in [3,6]:tube(Vector3(0.,-.54,.12),fore,.012,INK)
	make_part(pivot)
	foil.append([pivot,sign_x])

func build(track,parent):
	road=track
	material.vertex_color_use_as_albedo=true
	material.vertex_color_is_srgb=true
	material.cull_mode=BaseMaterial3D.CULL_DISABLED
	material.roughness=.46
	material.metallic=.1
	material.emission_enabled=true
	material.emission=Color("#513819")
	var base=emblem(false)
	var elevated=emblem(true)
	for i in road.GATES.size():
		var s=road.GATES[i]
		var air=i in preload("res://race.gd").FLIERS
		for arm in ([-1,1] if s>road.SPLIT and s<road.JOIN else [0]):
			var n=MeshInstance3D.new()
			add_child(n)
			n.mesh=elevated if air else base
			n.layers=4
			n.material_override=material
			n.position=road.point(s,road.HAND[i]*1.29,arm)
			n.position.y+=2.37 if air else 1.08
			n.basis=Basis.looking_at(road.forward(s,0.,arm),U)
			seals.append([n,i,arm,n.position,n.basis])
	for sign_x in [-1.,1.]:wing(sign_x,parent)
	var part=MultiMeshInstance3D.new()
	var mesh:=PrismMesh.new()
	mesh.size=Vector3(.059,.036,.133)
	bits.mesh=mesh
	bits.transform_format=MultiMesh.TRANSFORM_3D
	bits.use_colors=true
	bits.instance_count=64
	bits.visible_instance_count=0
	part.multimesh=bits
	part.layers=4
	part.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var flash=StandardMaterial3D.new()
	flash.vertex_color_use_as_albedo=true
	flash.vertex_color_is_srgb=true
	flash.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	part.material_override=flash
	add_child(part)

func open(p:Vector3,air:bool):
	bursts.clear()
	for i in 64:
		var phi=i*2.4
		var shoot=Vector3(sin(phi)*1.58,.89+cos(phi)*1.76,randf_range(.08,1.27))*randf_range(.86,2.2)
		bursts.append([p,shoot,0.,randf_range(.32,.84)])
		bits.set_instance_color(i,[MINT if air else GOLD,HONEY,PORCELAIN,RED][i%4])
	bits.visible_instance_count=64

func update(t:float,dt:float,g):
	for entry in seals:
		var n=entry[0]
		var dist=float(road.GATES[entry[1]])-g.s
		n.visible=entry[1]>=g.next and dist<85. and (not entry[2] or g.arm==0 or entry[2]==g.arm)
		if not n.visible:continue
		var angle=t*1.69+entry[1]
		n.position=entry[3]+U*(.082*sin(angle*1.53))
		n.basis=entry[4]*Basis(U,sin(angle)*.235)*Basis(Z,.134*sin(angle*1.47))
		var zoom=.84+.15*smoothstep(1.,17.,dist)
		n.scale=Vector3.ONE*zoom
	for item in foil:
		var k=smoothstep(.0,.77,g.height)
		item[0].visible=k>.01
		if k<.01:continue
		item[0].rotation.z=item[1]*((1.-k)*1.32-.085+.032*cos(t*8.))
		item[0].scale=Vector3(maxf(.01,k),1.,.66+.34*k)
	if not bursts.is_empty():
		for i in bursts.size():
			var b=bursts[i]
			b[2]+=dt
			var q=b[2]
			var p=b[0]+b[1]*q-U*q*q*3.7
			var twist=Basis(Vector3(1,1,.5).normalized(),q*12.+i*.6)
			bits.set_instance_transform(i,Transform3D(twist.scaled(Vector3.ONE*maxf(.0001,1.-q/b[3])),p))
		if bursts[0][2]>.89:
			bursts.clear()
			bits.visible_instance_count=0
