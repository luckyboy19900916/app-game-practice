extends Node3D
# The Last Swallow | scenery in metres. Local +Z points back toward the rider.
const OAK=0x935432
const DARK=0x4d302a
const HONEY=0xcd874a
const PINE=0x395752
const TEAL=0x2c7975
const IRON=0x374451
const IVORY=0xffe6b1
const GOLD=0xffb532
const LAMP=0xffbc57
const RED=0xc93f2b
const FLAGS=[0xf44f37,0xffbe39,0x36a69d,0xffefba,0xe76b3b]
const STONE=[0x887c6a,0x726a5e,0xa4937a,0x766e68,0x928e7d]
const OAKS=[0xb4733e,0xb77e48,0xa86539,0xc88a53,0xb67542,0xbb7b43]
var road
var rng=RandomNumberGenerator.new()
var frame=Transform3D.IDENTITY
var shapes={}
var batches={}
var material
var deck_mesh=ImmediateMesh.new()
var rotor
var rotor_mode=false
var tones={}
var elapsed=0.
var chimneys=[]


func tint(hex):
	if not tones.has(hex):tones[hex]=Color.hex((hex<<8)+255).srgb_to_linear()
	return tones[hex]

func pick(items):
	return items[rng.randi_range(0,items.size()-1)]

func register_meshes():
	material=ShaderMaterial.new()
	material.shader=Shader.new()
	material.shader.code=FileAccess.get_file_as_string("res://hamlet.gdshader")
	shapes["box"]=BoxMesh.new()
	for n in ["bar","disk","tower","point"]:
		var mesh=CylinderMesh.new()
		mesh.radial_segments=8 if n=="bar" else 24
		mesh.height=1.
		mesh.top_radius=.5 if n in ["bar","disk"] else (.38 if n=="tower" else 0.)
		mesh.bottom_radius=.5
		mesh.rings=1
		shapes[n]=mesh
	var ball=SphereMesh.new()
	ball.radial_segments=7
	ball.rings=3
	shapes["bud"]=ball
	var flag=PrismMesh.new()
	flag.size=Vector3.ONE
	shapes["flag"]=flag

func inst(shape,p,size,hex,kind=0,basis=Basis.IDENTITY):
	var pose=frame*Transform3D(basis*Basis.from_scale(size),p)
	var key=shape+"@"+("rotor" if rotor_mode else str(floori(-pose.origin.z/37.)))
	if not batches.has(key):batches[key]=[]
	batches[key].append([pose,tint(hex),kind])
	
func flush():
	for key in batches:
		var a=batches[key]
		var mm=MultiMesh.new()
		mm.transform_format=MultiMesh.TRANSFORM_3D
		mm.use_colors=true
		mm.use_custom_data=true
		mm.mesh=shapes[key.get_slice("@",0)]
		mm.instance_count=a.size()
		for j in a.size():
			mm.set_instance_transform(j,a[j][0])
			mm.set_instance_color(j,a[j][1])
			mm.set_instance_custom_data(j,Color(a[j][2],0,0,0))
		var group=MultiMeshInstance3D.new()
		group.name=key.replace("@","_")
		group.multimesh=mm
		group.material_override=material
		if key.ends_with("@rotor"):rotor.add_child(group)
		else:add_child(group)
	batches.clear()

func b(x,y,z,w,h,d,c,k=1,yaw=0.,tilt=0.):
	inst("box",Vector3(x,y,z),Vector3(w,h,d),c,k,Basis(Vector3.UP,yaw)*Basis(Vector3.BACK,tilt))

func post(x,y,z,d,h,c,k=1):
	inst("bar",Vector3(x,y,z),Vector3(d,h,d),c,k)

func ball(p,d,c,k=0):
	inst("bud",p,Vector3.ONE*d,c,k)

func ray(a,bp,width,c,k=1,round_beam=false):
	var delta=bp-a
	if delta.length()<.0001:return
	var basis=Basis(Quaternion(Vector3.UP,delta.normalized()))
	inst("bar" if round_beam else "box",(a+bp)*.5,Vector3(width,delta.length()+.006,width),c,k,basis)

func local(p,yaw=0.,scale_factor=1.):
	frame=Transform3D(Basis(Vector3.UP,yaw).scaled(Vector3.ONE*scale_factor),p)

func lantern(p,scale_factor):
	var f=frame
	frame*=Transform3D(Basis.IDENTITY.scaled(Vector3.ONE*scale_factor),p)
	post(0,0,0,.222,.313,LAMP,2)
	for sign_x in [-1.,1.]:
		post(0,.177*sign_x,0,.283,.065,IRON)
		for sign_z in [-1.,1.]:b(.083*sign_x,0,.083*sign_z,.023,.34,.023,DARK)
	inst("point",Vector3(0,.257,0),Vector3(.399,.127,.399),PINE)
	ball(Vector3(0,.335,0),.061,GOLD)
	frame=f

func string(a,z,sag,count,colors=FLAGS):
	var prev=a
	for j in range(1,count+1):
		var t=j/float(count)
		var q=a.lerp(z,t)-Vector3.UP*4.*sag*t*(1.-t)
		ray(prev,q,.021,IVORY)
		var span=q-prev
		var width=minf(.49,span.length()*.83)
		var basis=Basis(Vector3.UP,atan2(-span.z,span.x))*Basis(Vector3.BACK,PI+asin(span.normalized().y))
		inst("flag",(prev+q)*.5-Vector3.UP*.284,Vector3(width,.536,.024),colors[j%colors.size()],4,basis)
		prev=q

func quad(a,z,c,d,hex):
	var n=(c-a).cross(z-a).normalized()
	var flip=n.y<0.
	if flip:n=-n
	deck_mesh.surface_set_normal(n)
	deck_mesh.surface_set_color(tint(hex))
	for v in ([a,d,c,a,c,z] if flip else [a,z,c,a,c,d]):deck_mesh.surface_add_vertex(v)

func bridge():
	frame=Transform3D.IDENTITY
	var deck=MeshInstance3D.new()
	deck.mesh=deck_mesh
	var oak=material.duplicate()
	oak.set_shader_parameter("deck",true)
	deck.material_override=oak
	add_child(deck)
	deck_mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
	for j in 160:
		var s=139.+j*.25
		var c=pick(OAKS)
		for i in 16:
			var l=(i-8)*.31875
			quad(road.point(s,l),road.point(s,l+.31875),road.point(s+.25,l+.31875),road.point(s+.25,l),c)
		for side in [-1.,1.]:
			var a=road.point(s,2.55*side)
			var z=road.point(s+.25,2.55*side)
			quad(a,z,z-Vector3.UP*.178,a-Vector3.UP*.178,OAK)
			var t=road.point(s+.125,2.28*side)
			post(t.x,t.y+.002,t.z,.042,.008,IRON,0)
	deck_mesh.surface_end()
	for side in [-1.,1.]:
		for j in 21:
			var s=139.+j*2.
			var a=road.point(s,side*2.78)
			var lamp=j%4==0
			var height=1.32 if lamp else 1.04
			var p=a+Vector3.UP*height
			ray(a-Vector3.UP*.57,p,.208,DARK)
			for h in [-.08,.14,height-.116]:
				inst("box",a+Vector3.UP*h,Vector3(.232,.069,.232),IRON)
			inst("box",p,Vector3(.265,.085,.265),HONEY,1)
			if lamp:
				var base=p+Vector3.RIGHT*side*.184
				ray(p,base,.173,IRON)
				lantern(base+Vector3.UP*.298,1.25)
			if j==20:break
			var z=road.point(s+2.,side*2.78)
			ray(a-Vector3.UP*.286-Vector3.RIGHT*side*.141,z-Vector3.UP*.286-Vector3.RIGHT*side*.141,.394,DARK)
			ray(a+Vector3.UP*.204,z+Vector3.UP*.204,.083,OAK)
			ray(a+Vector3.UP*.921,z+Vector3.UP*.921,.103,HONEY)
			ray(a+Vector3.UP*.842,z+Vector3.UP*.842,.058,OAK)
			for i in range(1,4):
				var q=a.lerp(z,i*.25)
				ray(q+Vector3.UP*.21,q+Vector3.UP*.87,.067,OAK)
			var prev=a+Vector3.UP*.775
			for i in range(1,9):
				var t=i/8.
				var q=a.lerp(z,t)+Vector3.UP*(.775-.81*t*(1.-t))
				ray(prev,q,.034,IVORY,1,true)
				prev=q
		for j in 11:
			var s=139.+4.*j
			var a=road.point(s,side*2.37)
			post(a.x,.5*(a.y-1.2),a.z,.416,a.y+.93,OAK)
			inst("bar",a-Vector3.UP*.64,Vector3(.44,.138,.44),IRON)
			ray(a-Vector3.UP*.333,road.point(s,0.)-Vector3.UP*.333,.244,OAK)
			ray(a-Vector3.UP*1.72,road.point(s,.55*side)-Vector3.UP*.41,.196,DARK)
			if j<10:
				var z=road.point(s+4.,side*2.37)
				ray(a-Vector3.UP*1.74,z-Vector3.UP*.39,.173,OAK)
				ray(a-Vector3.UP*.39,z-Vector3.UP*1.74,.173,OAK)
				for l in [1.3,.32]:
					ray(road.point(s,l*side)-Vector3.UP*.23,road.point(s+4.,l*side)-Vector3.UP*.23,.194,DARK)

func planter(x,y,z,w):
	b(x,y,z,w,.225,.242,OAK)
	for side in [-1.,1.]:b(x+w*.35*side,y,z+.125,.063,.24,.016,IRON)
	b(x,y+.094,z,w+.043,.059,.281,HONEY)
	for i in 9:
		var p=Vector3(x+(i/8.-.5)*(w-.14),y+.16+rng.randf_range(-.02,.123),z+rng.randf_range(-.04,.108))
		ball(p,.182,pick([0x42944e,0x749f37,0x366b3c]))
		ball(p+Vector3(.047,.078,.032),.13,pick([0xf95029,0xffdf69,0xff9677,0xffffc9]))

func window(x,y,z,trim,flowers=true,light=true):
	b(x,y,z,1.08,1.37,.095,DARK)
	b(x,y,z+.047,.903,1.158,.051,LAMP if light else 0x427e88,2 if light else 0)
	for i in [-1.,1.]:
		b(x+i*.64,y,z+.025,.218,1.27,.071,trim)
		for j in [-1.,1.]:b(x+i*.64,y+j*.48,z+.078,.236,.072,.04,HONEY)
	b(x,y,z+.087,.061,1.23,.043,IVORY)
	b(x,y+.12,z+.087,.943,.062,.043,IVORY)
	b(x,y-.68,z+.071,1.24,.098,.248,HONEY)
	if flowers:planter(x,y-.79,z+.153,1.21)

func gable(w,d,base,rise,tile):
	var run=w*.5+.37
	var len_s=sqrt(run*run+rise*rise)
	var a=atan2(rise,run)
	for i in [-1.,1.]:
		b(run*i*.5,base+.5*rise,0,len_s+.12,.205,d+.83,tile,1,0,-i*a)
		for j in range(1,10):
			var t=j*.104
			b(run*i*t,base+(1.-t)*rise+.116,0,.117,.086,d+.86,tile,1,0,-i*a)
		for k in [-1.,1.]:
			b(run*i*.5,base+.5*rise,k*(.46+d*.5),len_s+.22,.185,.124,DARK,1,0,-i*a)
			b(run*i*.5,base+.5*rise+.059,k*(.53+d*.5),len_s+.24,.055,.067,IVORY,1,0,-i*a)
		b(i*run,base-.02,0,.134,.171,d+.92,DARK)
	b(0,base+rise+.09,0,.237,.187,d+1.,DARK)

func marker(text,p,size):
	var nameplate=Label3D.new()
	var font=SystemFont.new()
	font.font_names=["Microsoft YaHei UI","Microsoft YaHei"]
	font.font_weight=700
	nameplate.font=font
	nameplate.font_size=72
	nameplate.outline_size=6
	nameplate.text=text
	nameplate.modulate=Color("#ffedb4")
	nameplate.outline_modulate=Color("#542b1d")
	nameplate.pixel_size=size/72.
	nameplate.double_sided=false
	nameplate.transform=frame*Transform3D(Basis.IDENTITY,p)
	nameplate.visibility_range_end=52.
	add_child(nameplate)
	

func dock(w,d):
	for j in 17:
		var x=(j-8)*w/17.
		b(x,-.14,0,w/17.-.009,.23,d,pick(OAKS))
	for i in [-1.,0.,1.]:
		b(0,-.365,i*(d*.5-.31),w,.236,.264,DARK)
		for j in [-1.,0.,1.]:
			var x=j*(w*.5-.24)
			var z=i*(d*.5-.31)
			var h=frame.origin.y+2.1
			post(x,-h*.5-.18,z,.314,h,OAK)
			post(x,-.56,z,.34,.21,IRON)
			if j!=0.:ray(Vector3(x,-2.,z),Vector3(x*.34,-.35,z),.159,DARK)

func cabin(s,side,gap,type_id,high=false,stilt=false,station=false):
	var roofs=[RED,0x35636a,0x9b4b33,0x344965,0xd56032]
	var trims=[TEAL,RED,0x356963,0xad612d,0x597560]
	var tile=roofs[type_id%5]
	var trim=trims[type_id%5]
	var w=6.8 if station else rng.randf_range(4.67,5.77)
	var d=4.8 if station else rng.randf_range(3.6,4.6)
	var top=5.53 if high else 3.02
	var paint=pick([0xffdfaa,0xf1bc78,0xffeac6,0xffd397])
	var anchor=road.bank(s,side*gap)
	if stilt:anchor.y=maxf(1.49,road.point(s).y-.23)
	else:anchor.y=maxf(anchor.y,road.bank(s,side*(gap-2.)).y)+.196
	local(anchor,-side*(.81 if station else rng.randf_range(.29,.96)))
	var z=d*.5
	if stilt:
		dock(w+1.91,d+3.36)
		pier(w,d,s,station)
	else:
		b(0,-1.88,0,w+.194,3.68,d+.195,0x8e7863,3)
		for i in 7:
			b(0,-.16-.29*i,0,w+.224,.039,d+.219,0x66584f,3)
	b(0,top*.5,0,w,top,d,paint,0)
	b(0,.14,0,w+.08,.231,d+.08,DARK)
	b(0,top-.16,0,w+.155,.185,d+.176,OAK)
	for i in [-1.,1.]:
		for k in [-1.,1.]:b(i*w*.5,top*.5,k*z,.173,top+.02,.178,DARK)
		b(i*w*.5,top*.5,0,.131,top,.173,OAK)
		b(i*w*.5,top+.11,0,.238,.191,d+.6,OAK)
		for f in (2 if high else 1):
			var mid=1.53+2.51*f
			window(i*(w*.5-.961),mid,z+.04,trim,f==0 or type_id%2==0,rng.randf()>.26)
			var old=frame
			frame*=Transform3D(Basis(Vector3.UP,i*PI*.5),Vector3(i*w*.5,0,0))
			for k in [-1.,1.]:
				window(k*d*.24,mid,.035,trim,f==0,k==i)
			frame=old
	for i in 11:
		b(0,top+.132*i,0,w*(1.-i/11.),.137,d-.021,paint,0)
	for i in [-1.,1.]:
		b(i*.765,top*.5,z+.054,.129,top,.151,OAK)
		ray(Vector3(i*w*.48,top-.12,z+.09),Vector3(i*.16,top+1.29,z+.09),.126,OAK)
	gable(w,d,top-.043,1.58,tile)
	b(.06,top+.51,z+.08,.57,.62,.059,DARK)
	b(.06,top+.51,z+.12,.434,.452,.071,LAMP,2)
	b(.06,top+.51,z+.17,.052,.51,.055,IVORY)
	b(.06,top+.51,z+.17,.52,.063,.055,IVORY)
	for h in range(4):
		b(-w*.27,top+1.48+h*.173,-.75,.535,.178,.462,0x94634a,3)
	b(-w*.27,top+2.04,-.75,.646,.146,.531,DARK)
	if type_id in [0,2,4]:chimneys.append(frame*Vector3(-w*.27,top+2.12,-.75))
	b(-w*.27,top+1.14,-.75,.53,.89,.46,0xa66847,3)
	b(0,1.12,z+.035,1.24,2.26,.143,DARK)
	for j in range(7):b((j-3)*.146,1.05,z+.113,.139,2.08,.071,trim)
	b(0,1.49,z+.164,.694,.635,.031,LAMP,2)
	for k in [-1.,0.,1.]:b(.294*k,1.49,z+.198,.04,.703,.025,OAK)
	b(0,1.49,z+.201,.722,.04,.033,OAK)
	ball(Vector3(.377,.93,z+.203),.115,GOLD)
	b(0,.056,z+.38,1.45,.133,.65,0x9b886e,3)
	lantern(Vector3(.771,2.03,z+.296),.9)
	if high:
		b(0,2.84,0,w+.19,.18,d+.17,DARK)
		window(0,4.03,z+.065,trim,false)
		b(0,2.68,z+.443,w+.105,.185,1.01,OAK)
		for j in 17:
			b((j-8)*w/16.,3.16,z+.902,.064,.959,.069,DARK)
		b(0,3.63,z+.902,w+.186,.092,.12,HONEY)
		for i in [-1.,1.]:
			b(i*w*.49,3.63,z+.47,.113,.091,.91,HONEY)
			ray(Vector3(i*w*.426,1.82,z+.155),Vector3(i*w*.426,2.69,z+.81),.155,OAK)
			planter(i*w*.265,3.43,z+1.07,1.334)
	else:
		var wide=w if station else 2.1
		for j in 11:
			var c=trim if j%2 else IVORY
			inst("box",Vector3((j-5)*wide/11.,2.536,z+.474),Vector3(wide/11.,.099,1.05),c,0,Basis(Vector3.RIGHT,.267))
			b((j-5)*wide/11.,2.313,z+.99,wide/11.,.194,.088,c,0)
	detail(w,d,top,type_id,high,station)
	if station:
		b(0,3.476,z+.23,2.35,.826,.16,TEAL)
		marker("枫 湖 驿",Vector3(0,3.461,z+.333),.46)
		for i in [-1.,1.]:
			b(i*2.63,1.26,z+1.01,.154,2.51,.154,DARK)
			lantern(Vector3(i*2.63,2.07,z+1.17),1.08)
	frame=Transform3D.IDENTITY


func face_disc(x,y,z,d,color_hex):
	inst("disk",Vector3(x,y,z),Vector3(d,.071,d),color_hex,0,Basis(Vector3.RIGHT,PI*.5))

func buoy(loc,r):
	for j in 20:
		var a=TAU*j/20.
		var z=TAU*(j+1)/20.
		var p=loc+Vector3(r*sin(a),r*cos(a),0)
		var q=loc+Vector3(r*sin(z),r*cos(z),0)
		ray(p,q,r*.37,IVORY if j%5<2 else 0xf55425,0,true)

func pier(w,d,s,station):
	var old=frame
	var p=frame*Vector3(-w*.5-.858,.031,d*.39)
	var z=road.bank(-p.z,3.32)
	z.y+=.072
	frame=Transform3D.IDENTITY
	var n=ceili((p.x-z.x)/.247)
	if n>1:
		for i in n:
			var a=p.lerp(z,(i+.5)/n)
			b(a.x,a.y-.088,a.z,(p.x-z.x)/n-.006,.151,1.56,OAKS[i%6])
		for side in [-1.,1.]:
			var off=Vector3.BACK*side*.681
			ray(p+off-Vector3.UP*.176,z+off-Vector3.UP*.176,.18,DARK)
			for j in 3:
				var a=p.lerp(z,j*.5)+off
				post(a.x,a.y+.22,a.z,.112,1.09,OAK)
				post(a.x,a.y+.791,a.z,.153,.075,IVORY)
			ray(p+off+Vector3.UP*.686,z+off+Vector3.UP*.686,.067,HONEY)
	frame=old
	var front=d*.5+1.46
	for i in [-1.,1.]:
		var x=i*(w*.5+.775)
		post(x,.415,front,.167,1.06,DARK)
		post(x,.934,front,.217,.098,IVORY)
		post(x,.761,front,.179,.139,HONEY)
		if i>0:
			post(x,.425,.1,.167,1.056,DARK)
			ray(Vector3(x,.741,front),Vector3(x,.741,.1),.074,HONEY)
	if station or s>270.:
		buoy(Vector3(w*.5+.29,.746,front+.102),.338)
		b(w*.5+.29,.511,front,.086,1.103,.086,OAK)

func clock_face(p):
	var r=frame
	frame*=Transform3D(Basis.IDENTITY,p)
	face_disc(0,0,0,1.247,DARK)
	face_disc(0,0,.059,1.158,HONEY)
	face_disc(0,0,.114,1.036,IVORY)
	for j in 12:
		var a=TAU*j/12.
		b(.441*cos(a),.441*sin(a),.155,.089,.032,.029,DARK,0,0,a)
	ray(Vector3(0,0,.184),Vector3(-.236,.147,.184),.052,DARK)
	ray(Vector3(0,0,.193),Vector3(.249,.293,.193),.041,DARK)
	ball(Vector3(0,0,.223),.108,RED)
	frame=r

func station_props(w,z):
	var edge=z+1.126
	var x=-w*.5+.343
	post(x,.667,edge,.469,1.394,RED,0)
	for a in [.135,1.04,1.322]:post(x,a,edge,.508,.063,DARK,0)
	inst("bud",Vector3(x,1.394,edge),Vector3(.533,.231,.533),RED)
	b(x,1.171,edge+.231,.28,.076,.047,DARK,0)
	b(x,.807,edge+.228,.251,.147,.052,IVORY,0)
	b(x,.831,edge+.262,.197,.027,.026,RED,0)
	var bx=1.628
	for i in [-1.,1.]:
		b(bx+.571*i,.219,edge,.084,.465,.478,IRON)
		b(bx+.571*i,.63,edge-.217,.09,.55,.088,IRON)
	for j in range(4):
		b(bx,.473,edge+(j-1.5)*.119,1.548,.069,.103,HONEY)
		b(bx,.571+.112*j,edge-.211,1.548,.093,.059,OAK)
	b(-1.492,.264,edge,.716,.487,.394,0xb34e25)
	for i in [-1.,1.]:b(-1.492+.224*i,.264,edge,.061,.522,.411,IVORY)
	b(-1.492,.546,edge,.283,.073,.093,DARK)
	frame*=Transform3D(Basis.IDENTITY,Vector3(w*.5-.128,0,edge))
	b(0,1.24,0,.121,2.46,.117,DARK)
	b(0,1.482,.109,.782,1.038,.099,TEAL)
	b(0,1.382,.177,.659,.733,.034,IVORY)
	for j in range(5):
		b(-.069,1.624-.121*j,.207,.426-.023*j,.027,.018,IRON,0)
		b(.194,1.624-.121*j,.207,.079,.027,.018,RED,0)
	b(0,1.922,.184,.431,.051,.061,GOLD)
	clock_face(Vector3(0,2.663,0))

func detail(w,d,top,k,high,station):
	var z=d*.5
	if station:
		var old=frame
		station_props(w,z)
		frame=old
	elif k in [0,2,4]:
		for i in [-1.,1.]:
			for j in range(5):
				b(i*w*.5,2.416+.085*j,0,.095,.026,d-.032,OAK)
		for j in range(5):
			b(0,2.416+.085*j,0,w+.028,.024,d+.039,OAK)
		var old=frame
		frame*=Transform3D(Basis.IDENTITY,Vector3(w*.5+.407,0,z+.57))
		post(0,.308,0,.467,.63,OAK)
		for i in [-1.,1.]:post(0,.312+i*.195,0,.498,.055,IRON)
		for i in 8:
			var a=TAU*i/8.
			inst("bud",Vector3(.169*sin(a),.676,.165*cos(a)),Vector3(.162,.43,.159),0x658037,0,Basis(Vector3.UP,a)*Basis(Vector3.RIGHT,.64))
			ball(Vector3(.189*sin(a),.866+.072*sin(3.*a),.192*cos(a)),.171,0xee6f2f if i%2 else 0xffce4a)
		frame=old
	if high and k in [0,1,2]:
		var side=1. if k==0 else -1.
		var old=frame
		frame*=Transform3D(Basis(Vector3.UP,side*PI*.5),Vector3(side*w*.347,top+.315,.65))
		b(0,.27,0,1.26,.78,1.37,IVORY,0)
		b(0,.41,.714,.77,.576,.084,DARK)
		b(0,.41,.772,.66,.462,.041,LAMP,2)
		b(0,.41,.803,.053,.512,.051,DARK)
		for i in [-1.,1.]:
			b(.396*i,.91,0,.969,.123,1.734,TEAL,1,0,-.54*i)
		frame=old

func mill():
	var s=94.
	var a=road.bank(s,-9.45)
	local(a,.31)
	inst("disk",Vector3(0,-1.8,0),Vector3(5.68,5.8,5.68),0x8a7865,3)
	inst("tower",Vector3(0,4.19,0),Vector3(5.39,6.86,5.39),0xffedd0)
	for j in 7:
		inst("disk",Vector3(0,.84-.37*j,0),Vector3(5.739,.047,5.739),0x63534a,3)
	for data in [[1.18,5.49,.193,DARK],[4.06,6.02,.24,OAK],[7.56,4.55,.28,DARK],[7.79,4.93,.18,RED]]:
		inst("disk",Vector3(0,data[0],0),Vector3(data[1],data[2],data[1]),data[3],1)
	inst("point",Vector3(0,9.,0),Vector3(5.08,2.61,5.08),RED)
	inst("point",Vector3(0,9.71,0),Vector3(2.99,1.85,2.99),0xe5502d)
	post(0,10.65,0,.089,1.56,DARK)
	ball(Vector3(0,11.45,0),.264,GOLD)
	b(.64,11.13,0,1.37,.53,.055,RED,4)
	var f=frame
	for j in 24:
		var theta=TAU*j/24.
		frame=f*Transform3D(Basis(Vector3.UP,theta),Vector3.ZERO)
		post(0,4.65,2.89,.094,1.03,OAK)
		b(.369,5.137,2.84,.808,.111,.111,IVORY,1,PI/24.)
		if j%2==0:ray(Vector3(0,3.2,2.387),Vector3(0,4.08,2.916),.134,DARK)
		if j%3==0:
			if j!=0:window(0,2.54,2.54,TEAL,j%2==0)
			b(0,6.28,2.21,.76,1.107,.177,TEAL)
			b(0,6.28,2.316,.576,.923,.061,LAMP,2)
			b(0,6.28,2.365,.062,.984,.058,DARK)
			b(0,6.28,2.365,.58,.061,.052,DARK)
	frame=f
	b(0,1.35,2.64,1.56,2.76,.233,DARK)
	for j in 9:b(.144*(j-4),1.28,2.775,.138,2.52,.127,OAK)
	for y in [.45,1.23,2.19]:b(0,y,2.86,1.32,.088,.069,IRON)
	lantern(Vector3(.98,2.11,2.67),1.19)
	for j in 5:b(0,.089-.161*j,2.95+.33*j,1.88,.237,.37,STONE[j],3)
	rotor=Node3D.new()
	rotor.transform=frame*Transform3D(Basis.IDENTITY,Vector3(0,7.665,3.417))
	add_child(rotor)
	ray(Vector3(0,7.665,1.),Vector3(0,7.665,3.54),.59,DARK,1,true)
	rotor_mode=true
	frame=Transform3D.IDENTITY
	inst("disk",Vector3.ZERO,Vector3(1.34,.45,1.34),DARK,1,Basis(Vector3.RIGHT,PI*.5))
	inst("disk",Vector3(0,0,.263),Vector3(1.024,.18,1.024),RED,0,Basis(Vector3.RIGHT,PI*.5))
	ball(Vector3(0,0,.345),.5,GOLD)
	for k in 4:
		frame=Transform3D(Basis(Vector3.BACK,k*PI*.5),Vector3.ZERO)
		b(0,2.79,0,.168,5.125,.158,DARK)
		for j in 8:
			b(.607,1.79+.47*j,-.068,1.094,.47,.061,RED if j in [0,6] else IVORY,0)
			b(.581,1.556+.47*j,-.008,1.259,.035,.061,HONEY)
		b(1.159,3.417,-.031,.077,3.806,.089,DARK)
		b(.577,5.336,.012,1.376,.093,.107,DARK)
		b(0,5.25,.021,.211,.136,.195,GOLD)
	rotor_mode=false
	frame=Transform3D.IDENTITY

func wall(start,count,side):
	frame=Transform3D.IDENTITY
	for j in count:
		var s=start+.972*j
		var p=road.bank(s,3.86*side)
		var q=road.bank(s+.972,3.86*side)
		var basis=Basis(Vector3.UP,-atan2(q.x-p.x,1.))
		for k in 4:
			var size=Vector3(.54 if k==3 else .46,.16 if k==3 else .238,p.distance_to(q)-.021)
			var t=.5 if k%2 else .34
			var v=p.lerp(q,t)+Vector3.UP*(.193*k-.057+rng.randf_range(-.032,.032))
			inst("box",v,size,pick(STONE),3,basis*Basis(Vector3.RIGHT,rng.randf_range(-.074,.074)))
		if j%3==0:
			inst("bud",p+Vector3.UP*.611,Vector3(.448,.127,.482),0x7b893b)

func fence(start,count,side):
	frame=Transform3D.IDENTITY
	for j in count+1:
		var a=road.bank(start+j*2.,side*3.21)
		post(a.x,a.y+.439,a.z,.137,1.134,DARK)
		post(a.x,a.y+.856,a.z,.159,.149,HONEY)
		post(a.x,a.y+1.005,a.z,.178,.069,IVORY)
		if j==count:break
		var z=road.bank(start+(j+1)*2.,side*3.21)
		for h in [.46,.84]:
			var prior=a+Vector3.UP*h
			for k in range(1,7):
				var t=k/6.
				var q=a.lerp(z,t)+Vector3.UP*(h-.74*t*(1.-t))
				ray(prior,q,.043,0xf5cf8e,1,true)
				prior=q

func bend(s,side):
	var a=road.bank(s,3.372*side)
	local(a,-side*.285)
	post(0,.809,0,.124,1.991,DARK)
	b(0,1.523,0,.842,.881,.121,IRON)
	b(0,1.523,.07,.784,.818,.034,GOLD,0)
	for k in [-1.,1.]:b(0,1.523+.144*k,.097,.515,.137,.021,IRON,0,0,k*side*.727)
	post(0,.629,0,.157,.189,IVORY)
	frame=Transform3D.IDENTITY

func finish():
	var a=road.point(300.)
	local(a)
	for side in [-1.,1.]:
		b(side*3.476,1.74,0,.35,5.86,.44,DARK)
		b(side*3.476,.188,0,.648,1.32,.643,0x8b8578,3)
		for y in [1.,3.53,4.29,4.65]:
			b(side*3.476,y,0,.455,.146,.538,HONEY)
		ray(Vector3(3.46*side,3.13,0),Vector3(side*2.001,4.28,0),.23,OAK)
		ball(Vector3(3.476*side,4.935,0),.382,GOLD)
		lantern(Vector3(side*3.476,2.51,.35),1.52)
		b(side*3.476,2.77,.247,.092,.078,.35,IRON)
		b(side*3.476,4.702,0,.633,.224,.636,TEAL)
	b(0,4.36,0,8.96,.377,.4,DARK)
	b(0,4.607,0,9.12,.187,.542,RED)
	b(0,4.711,0,9.2,.071,.591,IVORY)
	b(0,4.221,.254,3.18,1.015,.247,HONEY)
	b(0,4.221,.389,3.08,.916,.122,TEAL)
	marker("枫 湖 驿",Vector3(0,4.213,.474),.589)
	inst("disk",Vector3(0,5.16,.131),Vector3(1.39,.35,1.39),DARK,0,Basis(Vector3.RIGHT,PI*.5))
	inst("disk",Vector3(0,5.16,.338),Vector3(1.193,.138,1.193),RED,0,Basis(Vector3.RIGHT,PI*.5))
	inst("disk",Vector3(0,5.16,.432),Vector3(.694,.116,.694),GOLD,0,Basis(Vector3.RIGHT,PI*.5))
	for side in [-1.,1.]:
		for j in 3:
			b(side*(1.27-.17*j),5.36-.196*j,.05,1.78-.32*j,.139,.187,IVORY,1,0,side*.236)
		for j in 4:
			var theta=.26+j*.38
			b(side*.476*cos(theta),5.16+.476*sin(theta),.426,.156,.062,.056,IVORY,1,0,theta*side)
	string(Vector3(-3.436,3.85,.08),Vector3(3.436,3.85,.08),.586,17)
	frame=Transform3D.IDENTITY
	for s in [188.,282.]:
		var p=road.point(s)
		for side in [-1.,1.]:
			var q=p+Vector3(side*4.28,4.15,0)
			ray(q-Vector3.UP*6.,q,.131,OAK)
			ball(q,.229,IVORY)
		string(p+Vector3(-4.28,3.966,0),p+Vector3(4.28,3.966,0),.792,17)

func build(path):
	road=path
	rng.seed=504183
	register_meshes()
	bridge()
	mill()
	cabin(17.,1.,8.91,1)
	cabin(34.,-1.,8.36,0,true)
	cabin(51.,-1.,9.,2)
	cabin(81.,1.,8.5,4,true)
	cabin(108.,-1.,8.2,1)
	cabin(117.,-1.,10.2,3,true)
	cabin(191.,-1.,9.35,0,true)
	cabin(202.,-1.,8.23,3)
	cabin(211.7,-1.,9.42,2,true)
	cabin(225.,-1.,10.8,1)
	cabin(202.,1.,9.73,4,false,true)
	cabin(216.,1.,10.56,3,true,true)
	cabin(269.,-1.,9.34,2)
	cabin(277.,-1.,11.3,1,true)
	cabin(285.,-1.,8.63,0)
	cabin(268.,1.,10.68,1,true,true)
	cabin(285.,1.,10.72,4,false,true)
	cabin(313.,1.,10.56,0,false,true,true)
	wall(29.,8,-1.)
	wall(46.,9,-1.)
	wall(98.,8,-1.)
	wall(190.,8,-1.)
	wall(212.,6,-1.)
	wall(269.,6,-1.)
	fence(8.,6,1.)
	fence(68.,5,-1.)
	fence(128.,5,1.)
	fence(180.,6,1.)
	fence(232.,6,-1.)
	fence(246.,4,1.)
	for s in [19.,23.,27.,108.,112.,199.,203.,207.,273.,277.]:bend(s,1.)
	for s in [74.,78.,82.,240.,244.,248.]:bend(s,-1.)
	finish()
	flush()
	smoke()

func smoke():
	var mm=MultiMesh.new()
	mm.transform_format=MultiMesh.TRANSFORM_3D
	mm.use_custom_data=true
	mm.mesh=QuadMesh.new()
	mm.instance_count=chimneys.size()*7
	for i in chimneys.size():
		for j in 7:
			mm.set_instance_transform(i*7+j,Transform3D(Basis.IDENTITY,chimneys[i]))
			mm.set_instance_custom_data(i*7+j,Color(i*.411+j/7.,0,0,0))
	var plumes=MultiMeshInstance3D.new()
	var shader=ShaderMaterial.new()
	shader.shader=Shader.new()
	shader.shader.code=FileAccess.get_file_as_string("res://hamlet_smoke.gdshader")
	plumes.multimesh=mm
	plumes.material_override=shader
	plumes.extra_cull_margin=4.
	plumes.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	plumes.layers=2
	add_child(plumes)

func update_scene(dt:float):
	elapsed+=dt
	if is_instance_valid(rotor):rotor.rotation.z=.47+elapsed*.39
