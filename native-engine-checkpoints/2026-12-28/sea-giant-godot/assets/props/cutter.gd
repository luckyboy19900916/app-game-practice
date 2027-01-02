extends Node3D
## A clinker pilot cutter: asymmetric stern, raised bow, carved guard strakes,
## raked hand-built cabin and a hoisted swallowtail burgee when homeward bound.
const F=preload("res://assets/props/forms.gd")
# z station, half beam, keel elevation, raised sheer above calm water.
const LINES=[Vector4(-1.28,.27,-.085,.135),Vector4(-1.20,.36,-.171,.117),Vector4(-.93,.51,-.248,.104),Vector4(-.56,.604,-.307,.086),Vector4(-.13,.641,-.319,.080),Vector4(.30,.615,-.301,.095),Vector4(.62,.54,-.239,.112),Vector4(.91,.39,-.154,.176),Vector4(1.18,.203,-.042,.252),Vector4(1.39,.048,.095,.338),Vector4(1.435,.012,.218,.343)]
var teal:=F.paint("365960",.58,.08)
var boot:=F.paint("653E32",.67)
var tan:=F.paint("B69C71",.72)
var enamel:=F.paint("ABA99A",.61,.06)
var dark:=F.paint("354348",.58,.20)
var wood:=F.paint("70513C",.75)
var rope:=F.paint("847258",.90)
var rust:=F.paint("945642",.65)
var gold:=F.paint("B59152",.47,.30)
var lamp:StandardMaterial3D
var navlight:OmniLight3D
var pennant:Node3D
var skipper:Node3D
var _last:=-1
var _start:=0.0
var _prev:=0.0

func build() -> void:
	var layers:Array=[]
	var colors:Array=[]
	# The cross section is built outboard from keel to sheer and back over deck.
	var section: Array[Vector2]=[Vector2(0,0),Vector2(.16,.045),Vector2(.41,.15),Vector2(.66,.30),Vector2(.85,.54),Vector2(.97,.79),Vector2(1,.955),Vector2(.985,1),Vector2(.82,.995),Vector2(.40,1.00),Vector2(0,1.024),Vector2(-.40,1),Vector2(-.82,.995),Vector2(-.985,1),Vector2(-1,.955),Vector2(-.97,.79),Vector2(-.85,.54),Vector2(-.66,.30),Vector2(-.41,.15),Vector2(-.16,.045)]
	var mat:=F.paint("FFFFFF",.66,.075)
	mat.vertex_color_use_as_albedo=true
	var at:=0
	for station in LINES:
		var v:Vector4=station
		var ring:=PackedVector3Array()
		var shades:=PackedColorArray()
		for j in range(section.size()):
			var s:=section[j]
			ring.push_back(Vector3(v.y*s.x,lerpf(v.z,v.w,s.y),v.x))
			var color:Color
			if j>=7 and j<=13: color=Color("766248")
			elif s.y>.925: color=Color("BDAB80")
			elif s.y>.55: color=Color("325855")
			elif s.y>.29: color=Color("344F50")
			else: color=Color("6B483D")
			var hue:=1.+.029*sin(at*.95+j*.80)
			shades.push_back(color.srgb_to_linear()*hue)
		layers.append(ring)
		colors.append(shades)
		at+=1
	F.mesh_grid(self,"PaintedCarvelHull",layers,mat,colors)
	# Transom cover: nested loop -> near-center creates a convex plank surface.
	var endrings: Array=[]
	var start:PackedVector3Array=layers[0]
	var tiny:=PackedVector3Array()
	for p in start: tiny.push_back(Vector3(p.x*.04,p.y*.04,-1.295))
	endrings.append(tiny); endrings.append(start)
	F.mesh_grid(self,"PlankedTransom",endrings,teal)
	for k in [-1,1]:
		var signf:=float(k)
		var g:Array=[]
		var pale:Array=[]
		var shoe:Array=[]
		var sizes:Array=[]
		for v in LINES:
			g.append(Vector3(v.y*signf,v.w+.008,v.x))
			pale.append(Vector3(v.y*.989*signf,lerpf(v.z,v.w,.831),v.x))
			shoe.append(Vector3(v.y*.91*signf,lerpf(v.z,v.w,.63),v.x))
			sizes.append(.021 if v.x<1.3 else .012)
		F.sweep(self,"Gunwale",g,sizes,tan,10)
		F.sweep(self,"CreamCoveLine",pale,sizes.map(func(x):return x*.58),enamel,8)
		F.sweep(self,"ClinkerLap",shoe,sizes.map(func(x):return x*.55),teal,8)
		for z in [-.81,-.25,.25,.68]:
			var x:=signf*(.51 if z>.55 or z<-.7 else .59)
			F.sweep(self,"RailStanchion",[Vector3(.96*x,.107,z),Vector3(x,.232,z)],[.011,.011],dark)
		var rail:Array=[Vector3(.49*signf,.245,-.92),Vector3(.56*signf,.253,-.60),Vector3(.61*signf,.243,-.22),Vector3(.603*signf,.251,.25),Vector3(.54*signf,.267,.57),Vector3(.45*signf,.291,.78)]
		F.sweep(self,"TubularLifeline",rail,[.012,.012,.012,.012,.012,.012],enamel)
	# Working wheelhouse leans aft, with curved roof, window band and two-toned steambent frames.
	_cabin("IvoryWheelhouse",[[.103,.353,.359,-.353],[.143,.363,.365,-.353],[.355,.324,.332,-.371],[.527,.307,.306,-.409]],enamel)
	lamp=F.glow("D4A368",.32)
	_cabin("RakedGlass",[[.321,.333,.346,-.371],[.345,.334,.345,-.375],[.505,.309,.322,-.4]],lamp)
	_cabin("OxbloodEaves",[[.500,.320,.335,-.403],[.518,.381,.371,-.402],[.547,.378,.370,-.403],[.576,.291,.308,-.407]],rust)
	_cabin("CreamRoofCap",[[.556,.329,.326,-.406],[.579,.290,.297,-.406],[.589,.143,.176,-.408]],tan)
	for k in [-1,0,1]:
		var s:=float(k)
		F.sweep(self,"FrontMullion",[Vector3(.272*s,.319,-.029),Vector3(.248*s,.509,-.079)],[.012 if k==0 else .016,.014],dark)
	for k in [-1,1]:
		for z in [-.59,-.40,-.21]:
			F.sweep(self,"SideMullion",[Vector3(.331*k,.320,z),Vector3(.306*k,.51,z-.015)],[.014,.016],dark)
	# Closed roadstead lights and a miniature life ring with four canvas wraps.
	for k in [-1,1]:
		var side:=float(k)
		var ringpos:=Vector3(.37*side,.257,-.32)
		_loop_side(self,"HeavingRing",ringpos,.094,.019,rust)
		for j in range(4):
			var t:=TAU*j/4.0
			F.sweep(self,"WhiteRingBinding",[ringpos+Vector3(0,.093*cos(t-.13),.093*sin(t-.13)),ringpos+Vector3(0,.094*cos(t+.13),.094*sin(t+.13))],[.022,.022],enamel)
	for i in range(5):
		var z:=.222+.128*i
		var wide:=maxf(.11,.51-(z-.22)*.39)
		F.sweep(self,"HatchDeckLine",[Vector3(-wide,.105+(z-.22)*.046,z),Vector3(0,.111+(z-.22)*.046,z+.018),Vector3(wide,.105+(z-.22)*.046,z)],[.005,.005,.005],wood,6)
	# A working signal mast, not a glowing antenna.
	F.sweep(self,"TaperedMast",[Vector3(0,.552,-.45),Vector3(0,.839,-.5),Vector3(0,1.15,-.552)],[.028,.020,.012],wood,12)
	F.sweep(self,"Gaff",[Vector3(-.215,.875,-.513),Vector3(.180,.899,-.513)],[.015,.014],tan)
	F.sweep(self,"Headstay",[Vector3(0,1.13,-.55),Vector3(0,.883,-.14),Vector3(0,.356,1.372)],[.006,.006,.008],rope)
	F.sweep(self,"AftStay",[Vector3(0,1.09,-.54),Vector3(.241,.157,-1.17)],[.005,.007],rope)
	var lens:=F.ellipse(self,"MastLamp",Vector3(0,.923,-.508),Vector3(.084,.082,.085),F.glow("FFE0A3",.8))
	lens.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	pennant=F.pivot(self,"HoistedBurgee",Vector3(.01,.97,-.54))
	_flag()
	for k in [-1,1]:
		var x:float=float(k)*.49
		F.sweep(self,"FenderPainter",[Vector3(x,.256,-.80),Vector3(x*1.035,.203,-.79),Vector3(x*1.087,.112,-.79)],[.008,.008,.009],rope)
		var fender:=F.silhouette(self,"CorkFender",[Vector4(-.05,.008,.008,0),Vector4(-.035,.039,.039,0),Vector4(.046,.051,.051,0),Vector4(.104,.038,.038,0),Vector4(.120,.009,.009,0)],enamel,16)
		fender.position=Vector3(x*1.10,0,-.79)
		fender.rotation.x=-.17
	# A storm-watching skipper shows up out of the shelter when a light is offered.
	skipper=F.pivot(self,"SkipperLookout",Vector3(.234,.122,-.852))
	F.silhouette(skipper,"SouWesterCoat",[Vector4(0,.072,.059,0),Vector4(.087,.072,.055,0),Vector4(.168,.084,.053,.005),Vector4(.201,.047,.041,0)],F.paint("726F50",.78),16)
	F.ellipse(skipper,"SkipperFace",Vector3(0,.244,0),Vector3(.114,.123,.107),F.paint("B68B6B",.84))
	F.silhouette(skipper,"SoWesterBrim",[Vector4(.261,.062,.073,-.008),Vector4(.273,.078,.088,-.011),Vector4(.283,.063,.065,0),Vector4(.305,.048,.05,0),Vector4(.315,.027,.038,0)],rust,16)
	navlight=OmniLight3D.new()
	add_child(navlight)
	navlight.position=Vector3(0,.43,-.032)
	navlight.omni_range=2.7
	navlight.light_color=Color("F7CE92")
	navlight.light_energy=.34
	navlight.shadow_enabled=false

func _cabin(label:String,levels:Array,m:Material) -> void:
	var rings: Array=[]
	var arc:Array[Vector2]=[Vector2(0,1),Vector2(.78,1),Vector2(.96,.92),Vector2(1,.65),Vector2(1,-.72),Vector2(.93,-.94),Vector2(.72,-1),Vector2(-.72,-1),Vector2(-.93,-.94),Vector2(-1,-.72),Vector2(-1,.65),Vector2(-.96,.92),Vector2(-.78,1)]
	for v in levels:
		var ring:=PackedVector3Array()
		for p in arc: ring.push_back(Vector3(p.x*v[1],v[0],v[3]+p.y*v[2]))
		rings.append(ring)
	var last:PackedVector3Array=rings[-1]
	var cap:=PackedVector3Array()
	for p in last: cap.push_back(Vector3(p.x*.01,p.y+.003,(p.z-levels[-1][3])*.01+levels[-1][3]))
	rings.append(cap)
	F.mesh_grid(self,label,rings,m)

func _loop_side(parent:Node3D,label:String,org:Vector3,r:float,wire:float,m:Material) -> void:
	var path: Array=[]; var sizes:Array=[]
	for i in range(23):
		var a:=TAU*i/22.0
		path.append(org+Vector3(0,r*cos(a),r*sin(a)))
		sizes.append(wire)
	F.sweep(parent,label,path,sizes,m,8)

func _flag() -> void:
	var st:=SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var points:Array[Vector3]=[Vector3.ZERO,Vector3(0,-.157,0),Vector3(-.143,-.018,-.015),Vector3(-.127,-.142,-.011),Vector3(-.302,-.046,-.043),Vector3(-.227,-.092,-.027),Vector3(-.304,-.126,-.050)]
	for tri in [[0,2,1],[1,2,3],[2,4,5],[2,5,3],[3,5,6]]:
		for i in tri:
			st.set_uv(Vector2(-points[i].x*3.,-points[i].y*6.))
			st.add_vertex(points[i])
	st.generate_normals()
	var m:=F.paint("B95E3E",.83)
	m.cull_mode=BaseMaterial3D.CULL_DISABLED
	var mesh:=MeshInstance3D.new()
	mesh.mesh=st.commit(); mesh.material_override=m; mesh.name="Swallowtail"
	pennant.add_child(mesh)
	F.sweep(pennant,"FlagHoist",[Vector3(.002,.008,0),Vector3(.002,-.164,0)],[.009,.010],enamel)

func pose(t:float,stage:int,reduced:bool)->void:
	if _last!=stage or t<_prev:
		_last=stage; _start=t
	_prev=t
	var w:=.14 if reduced else 1.
	var ack:=smoothstep(.28,1.38,maxf(0.,t-_start)) if stage==7 else (1. if stage>=8 else 0.)
	var strength:=.40 if stage>=8 else .86
	rotation.z=(.032*sin(t*1.65)+.017*sin(t*2.79+.53))*strength*w
	rotation.x=(.027*sin(t*1.42+.4)+.011*cos(t*2.11))*strength*w
	var flutter:=.15*sin(t*3.5)+.036*sin(t*7.2)
	pennant.rotation.y=(.25+flutter*w)
	pennant.rotation.z=(.085+.067*sin(t*4.17)*w)
	pennant.position.y=.865+.259*ack
	skipper.rotation.y=-.42-.64*ack
	skipper.position.y=.077+.062*ack
	lamp.emission_energy_multiplier=.28+.36*ack
	navlight.light_energy=.29+.21*ack

