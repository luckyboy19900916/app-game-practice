extends Node3D
const Survey=preload("res://postal_survey.gd")
const C=preload("res://postcraft.gd")
var houses:=[]
var pennants:=[]
var lids:=[]
var lamps:=[]
var pins:=[]
var bells:=[]
var orb:Node3D
var letter:Node3D
var pieces:=[]
var track
var bird_group:=[]
var motion:=[]
var last_id:=-1
var arrival:=-1.
var highlights:=[]
var parcel_hit:=false
func build(path):
	track=path
	var m=C.new()
	var random:=RandomNumberGenerator.new()
	random.seed=91722
	for i in Survey.BAYS.size():
		var b:Vector2=Survey.BAYS[i]
		var facing:=float(signf(b.y))
		var root=Node3D.new()
		root.name="Mailbox%02d"%i
		add_child(root)
		houses.append(root)
		root.position=Survey.box_at(track,i)
		root.rotation.y=-PI*.5*facing+facing*(.31 if i not in [0,3] else -.29)
		var c:Color=Survey.PAINT[i]
		m.post_box(c)
		if i in [0,2,5,7,9]:m.kiosk(i,c,random)
		else:
			m.keg(.98,-.386,.778)
			m.crate(-.981,-.274,random,Color("#de4828") if i%4 else Color("#e9c443"))
			m.crate(-1.776,-.481,random,Color("#fbab23"))
			m.stool(Vector3(1.542,.478,-.112))
			m.stick(Vector3(-.641,-.18,-.376),Vector3(-.641,2.71,-.376),.047,C.COCOA,10)
			m.cyl(Vector3(-.641,2.66,-.376),.064,.127,C.BRASS)
			for bit in range(11):
				var tint:=C.TALC if bit==8 else c
				m.box(Vector3(-.641-.064*(bit+.5),2.431-.009*bit,-.374+.07*sin(bit*.574)),Vector3(.071,.35-.021*bit,.038),tint)
		m.finish(root,110.)
		m.flag(C.ROSE if c!=Survey.VERMILION else C.GOLD)
		var pennant=m.finish(root,84.)
		pennant.position=Vector3(.424,1.438,.12)
		pennants.append(pennant)
		m.mail(Vector3.ZERO,.89)
		var note=m.finish(root,52.)
		note.position=Vector3(0,1.08,.448)
		note.rotation.x=-.22
		lids.append(note)
		m.cyl(Vector3.ZERO,.046,.095,C.GOLD,10)
		m.cyl(Vector3.UP*.104,.058,.124,C.ROSE,10)
		m.oval(Vector3.UP*.195,Vector3(.075,.104,.075),C.GOLD)
		var ping=m.finish(root,95.)
		ping.position=Vector3(0,2.,0.)
		lamps.append(ping)
		var hat=Node3D.new()
		root.add_child(hat)
		hat.position=Vector3(0.,2.437 if i not in [0,2,5,7,9] else 3.13,.34)
		m.hoop(Vector3.ZERO,.36,.035,C.BRASS)
		m.cyl(Vector3.ZERO,.361,.078,C.TEAL,30,Basis(Vector3.RIGHT,PI*.5))
		m.mail(Vector3(0.,0.,.067),1.08)
		m.beam(Vector3(-.085,-.363,0.),Vector3(0.,-.468,0.),.046,.052,C.GOLD)
		m.beam(Vector3(.085,-.363,0.),Vector3(0.,-.468,0.),.046,.052,C.GOLD)
		m.finish(hat,129.)
		pins.append(hat)
		var bird=Node3D.new()
		root.add_child(bird)
		bird.position=Vector3(-.383,1.641,.127)
		m.oval(Vector3.ZERO,Vector3(.116,.096,.073),C.TEAL)
		m.oval(Vector3(.064,.006,.005),Vector3(.074,.073,.068),C.TALC)
		m.oval(Vector3(.103,.083,.004),Vector3(.068,.074,.065),C.INK)
		for front in [-1.,1.]:
			m.oval(Vector3(.137,.103,front*.05),Vector3.ONE*.015,C.TALC)
			m.oval(Vector3(.143,.104,front*.058),Vector3.ONE*.009,C.INK)
		m.oval(Vector3(.182,.084,.0),Vector3(.046,.025,.021),C.GOLD)
		m.oval(Vector3(-.144,.019,.0),Vector3(.104,.021,.046),C.INK,Basis(Vector3.BACK,-.19))
		for foot in [-1.,1.]:m.stick(Vector3(foot*.026,-.057,.0),Vector3(foot*.026,-.119,.0),.009,C.BRASS)
		m.finish(bird,29.)
		var wings=[]
		for side in [-1.,1.]:
			m.oval(Vector3(-.035,.0,.101*side),Vector3(.081,.029,.114),C.TEAL)
			for j in 5:m.oval(Vector3(.034-j*.028,.0,(.184-j*.018)*side),Vector3(.023,.022,.112),C.INK)
			var feather=m.finish(bird,32.)
			feather.position=Vector3(0.,.037,side*.028)
			wings.append(feather)
		bird_group.append([bird,wings])
	m.mail(Vector3.ZERO,1.11)
	letter=m.finish(self)
	m.oval(Vector3.ZERO,Vector3.ONE*.046,C.GOLD)
	orb=m.finish(self)
	for i in 27:
		m.box(Vector3.ZERO,Vector3(.042,.077,.021),[C.TALC,C.GOLD,C.ROSE,C.TEAL][i%4])
		pieces.append(m.finish(self,23.))
func reset(g):
	last_id=-1
	arrival=-1.
	parcel_hit=false
	letter.visible=false
	orb.visible=false
	for n in pieces:n.visible=false
	for i in houses.size():
		houses[i].visible=i in g.route_ids
		pennants[i].rotation.z=-1.456
		lids[i].visible=false
		pins[i].visible=false
		lamps[i].visible=false
		bird_group[i][0].visible=true
func pulse(idx:int,age:float):
	var b=houses[idx].position+Vector3.UP*1.39
	for j in pieces.size():
		var item=pieces[j]
		item.visible=age>=.0 and age<1.29
		if not item.visible:continue
		var v:=Vector3(sin(j*2.4),1.13+1.98*absf(cos(j*3.18)),cos(j*2.4))*(.61+.7*absf(sin(j*8.19)))
		item.position=b+v*age-Vector3.UP*3.4*age*age
		item.rotation=Vector3(j+6.24*age,j*2.+age*5.77,j*.03+age*3.3)
		item.scale=Vector3.ONE*(1.-smoothstep(.66,1.29,age))
func update_posts(g,t,frame,cam):
	if g.delivery_t>=.0:
		if g.target_box!=last_id:
			last_id=g.target_box
			arrival=t+.527
		var a:=clampf(g.delivery_t/.535,.0,1.)
		var end:Vector3=houses[last_id].to_global(Vector3(0.,1.262,.381))
		var arc:=a*(1.-a)
		letter.visible=a<.997
		letter.position=g.launch_at.lerp(end,a)+Vector3.UP*arc*3.54
		letter.basis=Basis.looking_at((letter.position-cam.position).normalized(),Vector3.UP)
		letter.rotate_object_local(Vector3.BACK,.12+.54*sin(a*TAU))
		letter.scale=Vector3.ONE*(.85+.88*arc-.45*smoothstep(.8,1.,a))
		orb.visible=a<.96
		orb.position=letter.position+Vector3.UP*.21
	else:
		letter.visible=false
		orb.visible=false
	if arrival>0.:pulse(last_id,t-arrival)
	for i in g.route_ids:
		var elapsed:float=t-arrival if i==last_id else (-3. if g.route_ids.find(i)>=g.next else 3.)
		var claimed:=elapsed>=.0
		var active:bool=i==g.goal_id() and not claimed and g.next<6
		pins[i].visible=active
		if active:
			pins[i].rotation.y=atan2(cam.position.x-pins[i].global_position.x,cam.position.z-pins[i].global_position.z)-houses[i].rotation.y
			pins[i].position.y=(2.714 if i not in [0,2,5,7,9] else 3.42)+.122*sin(t*3.4)
		lamps[i].visible=claimed
		lids[i].visible=claimed
		pennants[i].rotation.z=lerpf(-1.456,.11,smoothstep(.0,.39,elapsed))
		var b=bird_group[i][0]
		b.visible=elapsed<1.79
		if not b.visible:continue
		var fly:=maxf(.0,elapsed+.082)
		b.position=Vector3(-.381,1.673,.208)+Vector3(-1.87,2.92,1.43)*fly+Vector3.UP*.018*sin(4.33*t+i)
		b.rotation.y=lerpf(.142,3.62,smoothstep(.0,.32,fly))+.18*sin(t*2.6+i)
		b.rotation.z=-.26*smoothstep(.0,.32,fly)
		var wing_angle:=lerpf(1.13,.97*sin(45.*fly),smoothstep(.0,.16,fly))
		bird_group[i][1][0].rotation.x=-wing_angle
		bird_group[i][1][1].rotation.x=wing_angle
