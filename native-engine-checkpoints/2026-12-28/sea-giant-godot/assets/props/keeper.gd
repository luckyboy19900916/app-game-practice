extends Node3D
## Keeper of the little flame. Each posture is driven by a story beat rather than a loop.
const F = preload("res://assets/props/forms.gd")
var body: Node3D
var head: Node3D
var arm_l: Node3D
var arm_r: Node3D
var legs: Array[Node3D] = []
var eyes: Array[Node3D] = []
var brows: Array[Node3D] = []
var scarf: Node3D
var tail2: Node3D
var lamp_swing: Node3D
var flame: Node3D
var lamp_anchor: Node3D
var light: OmniLight3D
var smile: Node3D
var oil := F.paint("BE8938",0.66)
var rim := F.paint("E3B75B",0.69)
var lining := F.paint("564332",0.83)
var dkoil := F.paint("835D2D",0.77)
var wool := F.paint("A75D46",0.90)
var cream := F.paint("E4CFA2",0.81)
var navy := F.paint("354C58",0.83)
var rubber := F.paint("354249",0.42)
var gum := F.paint("75614C",0.67)
var face := F.paint("DA9A77",0.84)
var blush := F.paint("C27E64",0.86)
var hair := F.paint("4A3530",0.81)
var pupil := F.paint("282C33",0.41)
var brass := F.paint("9F844A",0.38,0.53)
var iron := F.paint("324751",0.60,0.38)
var _last := -1
var _start := 0.0
var _old_t := 0.0
var _yaw := 0.0

func build() -> void:
	body=F.pivot(self,"BreathingBody",Vector3.ZERO)
	F.silhouette(body,"FlaredOilskin",[
		Vector4(.282,.001,.001,-.01),Vector4(.287,.177,.142,-.014),Vector4(.314,.209,.158,-.019),Vector4(.345,.216,.164,-.017),Vector4(.402,.201,.154,-.007),Vector4(.50,.177,.135,.004),Vector4(.578,.166,.140,.011),Vector4(.661,.197,.141,.014),Vector4(.709,.178,.135,.008),Vector4(.741,.113,.105,0),Vector4(.745,.001,.001,0)],oil,40,.10)
	var binding := F.silhouette(body,"StitchedHem",[Vector4(.320,.208,.157,-.020),Vector4(.330,.212,.162,-.020),Vector4(.338,.214,.164,-.018)],dkoil,40,.10)
	binding.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	F.sweep(body,"FrontPlacket",[Vector3(.018,.697,.151),Vector3(.022,.60,.15),Vector3(.019,.46,.146),Vector3(.013,.34,.161)],[.012,.012,.013,.012],dkoil)
	for i in range(3): F.ellipse(body,"HornButton",Vector3(.026,.43+.103*i,.160),Vector3(.024,.024,.015),brass)
	for k in [-1,1]:
		var s := float(k)
		F.sweep(body,"SlantPocket",[Vector3(.105*s,.477,.132),Vector3(.133*s,.498,.114),Vector3(.157*s,.523,.092)],[.011,.014,.011],dkoil,8)
		var leg:=F.pivot(body,"BentLeg",Vector3(.097*s,.341,-.008))
		legs.push_back(leg)
		F.sweep(leg,"RolledTrouser",[Vector3.ZERO,Vector3(.008*s,-.055,-.004),Vector3(.012*s,-.126,.022),Vector3(.007*s,-.197,.016)],[.081,.074,.066,.060],navy,16)
		var boot:=F.silhouette(leg,"StormBoot",[
			Vector4(-.326,.076,.124,.032),Vector4(-.313,.088,.132,.045),Vector4(-.276,.086,.124,.05),Vector4(-.249,.076,.098,.031),Vector4(-.222,.061,.064,.001),Vector4(-.174,.070,.070,-.004),Vector4(-.145,.072,.072,-.003)],rubber,24,.031)
		boot.rotation.y=.06*s
		F.silhouette(leg,"GumWelt",[Vector4(-.339,.075,.118,.041),Vector4(-.332,.086,.134,.043),Vector4(-.318,.088,.133,.044)],gum,24)
	# Thick wrap, with one sweeping tail recognizable against the windward silhouette.
	F.silhouette(body,"KnittedWrap",[Vector4(.704,.12,.116,.007),Vector4(.727,.16,.14,.011),Vector4(.758,.156,.142,.005),Vector4(.781,.127,.115,0)],wool,28,.052)
	scarf=F.pivot(body,"WindTail",Vector3(-.119,.741,-.052))
	var knots: Array = [Vector3.ZERO,Vector3(-.057,.002,-.043),Vector3(-.117,.011,-.090),Vector3(-.180,.019,-.133),Vector3(-.241,.009,-.156),Vector3(-.302,-.025,-.156)]
	_ribbon(scarf,"ScarfCloth",knots,[.037,.049,.052,.050,.056,.042],wool)
	_ribbon(scarf,"CreamYarn",[knots[4].lerp(knots[5],.10)+Vector3(0,0,.002),knots[4].lerp(knots[5],.23)+Vector3(0,0,.002)],[.053,.052],cream)
	tail2=F.pivot(body,"TieEnd",Vector3(-.119,.739,-.051))
	_ribbon(tail2,"ShortTie",[Vector3.ZERO,Vector3(-.055,-.020,-.051),Vector3(-.105,-.055,-.09),Vector3(-.16,-.081,-.077)],[.038,.045,.047,.038],wool)
	# Arms are jointed separately, so the lamp truly rises from the hand.
	arm_l=_make_arm(-1)
	arm_r=_make_arm(1)
	head=F.pivot(body,"LookPivot",Vector3(0,.787,0))
	_build_head()
	_build_lamp()

func _ribbon(p:Node3D,label:String,centers:Array,widths:Array,m:Material) -> void:
	var rings: Array=[]
	for i in range(centers.size()):
		var c:Vector3=centers[i]
		var w:float=widths[i]
		# Triangular/four-point cloth cross section catches the key on both faces.
		rings.append(PackedVector3Array([c+Vector3(0,w*.62,.005),c+Vector3(0,0,.013),c-Vector3(0,w*.62,.003),c-Vector3(0,0,.005)]))
	var mi:=F.mesh_grid(p,label,rings,m)
	mi.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_DOUBLE_SIDED

func _make_arm(k:int) -> Node3D:
	var s:=float(k)
	var p:=F.pivot(body,"SewnSleeve",Vector3(.142*s,.674,.012))
	var elbow:=Vector3(.087*s,-.137,.009)
	var hand:= Vector3(.202*s,-.213,.150) if k==1 else Vector3(.115*s,-.285,.054)
	var fore:=elbow.lerp(hand,.55)
	var cuffp:=elbow.lerp(hand,.82)
	F.sweep(p,"OilskinSleeve",[Vector3(.001*s,.018,0),Vector3(.045*s,-.031,.006),elbow,fore,cuffp],[.058,.082,.070,.060,.054],oil,18)
	F.sweep(p,"TurnedCuff",[elbow.lerp(hand,.75),cuffp,elbow.lerp(hand,.91)],[.056,.058,.052],dkoil,16)
	F.ellipse(p,"Mitten",hand,Vector3(.106,.105,.109),rubber)
	F.ellipse(p,"Thumb",hand+Vector3(-.026*s,.013,.027),Vector3(.05,.055,.071),gum)
	return p

func _build_head() -> void:
	# Nested ring path sweeps from the back of the hood over the brow, then
	# turns inward. The opening is real cloth geometry; the face is not pasted on.
	var loops: Array=[]
	var rimloops: Array=[]
	var innerloops: Array=[]
	var sec: Array=[Vector4(-.168,.026,.030,.152),Vector4(-.146,.124,.124,.144),Vector4(-.112,.179,.178,.141),Vector4(-.053,.210,.205,.143),Vector4(.021,.224,.211,.146),Vector4(.093,.221,.213,.144),Vector4(.142,.211,.200,.141),Vector4(.160,.204,.191,.142),Vector4(.168,.186,.175,.141),Vector4(.152,.177,.161,.143),Vector4(.110,.168,.152,.141)]
	for j in range(sec.size()):
		var a:Vector4=sec[j]
		var ring:=PackedVector3Array()
		for i in range(42):
			var phi:=TAU*i/42.0
			var z:=a.x+.068*maxf(-cos(phi),0.0)*smoothstep(.04,.16,a.x)-.022*maxf(cos(phi),0.0)*smoothstep(.06,.16,a.x)
			ring.push_back(Vector3(a.y*sin(phi)*(1+.017*cos(3*phi+j*.25)),a.w-a.z*cos(phi),z))
		loops.append(ring)
		if j>=6 and j<=8: rimloops.append(ring)
		if j>=8: innerloops.append(ring)
	F.mesh_grid(head,"StormHood",loops.slice(0,7),oil)
	F.mesh_grid(head,"BoundBrim",rimloops,rim)
	F.mesh_grid(head,"HoodShadow",innerloops,lining)
	F.sweep(head,"CrownTopstitch",[Vector3(0,.256,-.138),Vector3(0,.307,-.1),Vector3(0,.350,-.037),Vector3(0,.357,.040),Vector3(0,.350,.122),Vector3(0,.34,.201)],[.003,.004,.004,.004,.004,.003],dkoil,7)
	var skull := F.silhouette(head,"TaperedFace",[Vector4(.001,.025,.05,.083),Vector4(.021,.081,.076,.086),Vector4(.062,.127,.094,.091),Vector4(.110,.148,.103,.095),Vector4(.155,.145,.104,.095),Vector4(.218,.140,.10,.087),Vector4(.263,.115,.084,.074),Vector4(.277,.068,.067,.076),Vector4(.286,.008,.008,.076)],face,32)
	skull.rotation.z=.015
	# Three tapered brush-shaped locks and a soft freckled nose.
	for i in range(3):
		var x:float=-.104+float(i)*.064
		F.sweep(head,"TaperedForelock",[Vector3(x-.008,.245,.151),Vector3(x+.004,.239,.178),Vector3(x+.025,.224,.183),Vector3(x+.042,.207+(i%2)*.014,.185)],[.027,.036,.027,.002],hair,12)
	for k in [-1,1]:
		var s:=float(k)
		var eye:=F.pivot(head,"Eyelid",Vector3(s*.064,.158,.190))
		eye.rotation.y=.22*s
		F.ellipse(eye,"DarkIris",Vector3.ZERO,Vector3(.039,.046,.018),pupil)
		F.ellipse(eye,"Catchlight",Vector3(.005,.009,.009),Vector3(.011,.012,.005),cream)
		eyes.push_back(eye)
		var brow:=F.pivot(head,"Expression",Vector3(s*.062,.190,.185))
		F.sweep(brow,"Brow",[Vector3(-.020,.000,0),Vector3(.000,.005,.002),Vector3(.021,.001,-.002)],[.003,.007,.002],hair)
		brows.push_back(brow)
		var cheek:=F.ellipse(head,"WindPink",Vector3(s*.095,.110,.178),Vector3(.049,.022,.008),blush)
		cheek.rotation.y=.37*s
	F.ellipse(head,"ColdNose",Vector3(0,.127,.204),Vector3(.052,.043,.043),blush)
	smile=F.pivot(head,"Mouth",Vector3(0,.074,.190))
	F.sweep(smile,"SmileLine",[Vector3(-.029,.007,-.003),Vector3(-.015,.001,0),Vector3(0,0,.002),Vector3(.015,.001,0),Vector3(.030,.008,-.004)],[.002,.003,.004,.003,.002],hair)

func _build_lamp() -> void:
	# A weighted, suspended paraffin lantern: glass chimney, shaped flame, oil reservoir and twin guard.
	lamp_swing = F.pivot(arm_r,"SwingFromGlove",Vector3(.207,-.229,.153))
	F.sweep(lamp_swing,"Bail",[Vector3(-.084,-.111,0),Vector3(-.080,-.042,0),Vector3(-.049,-.004,0),Vector3(-.019,.012,0),Vector3(.024,.012,0),Vector3(.055,-.001,0),Vector3(.081,-.043,0),Vector3(.085,-.111,0)],[.007,.008,.008,.008,.008,.008,.008,.007],brass,10)
	lamp_anchor=F.pivot(lamp_swing,"WickAnchor",Vector3(0,-.226,0))
	F.silhouette(lamp_anchor,"EnamelTank",[Vector4(-.112,.036,.036,0),Vector4(-.105,.076,.076,0),Vector4(-.098,.084,.084,0),Vector4(-.080,.082,.082,0),Vector4(-.068,.066,.066,0),Vector4(-.061,.057,.057,0)],iron)
	F.silhouette(lamp_anchor,"VentCap",[Vector4(.055,.059,.059,0),Vector4(.062,.088,.088,0),Vector4(.073,.088,.088,0),Vector4(.089,.059,.059,0),Vector4(.108,.038,.038,0),Vector4(.120,.037,.037,0)],brass)
	var glass:=F.paint("C9D0B6",.13)
	glass.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
	glass.albedo_color=Color(.82,.85,.74,.21)
	var chimney:=F.silhouette(lamp_anchor,"ClearChimney",[Vector4(-.063,.045,.045,0),Vector4(-.056,.059,.059,0),Vector4(-.037,.068,.068,0),Vector4(-.006,.067,.067,0),Vector4(.039,.049,.049,0),Vector4(.061,.051,.051,0)],glass,26)
	chimney.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for k in [-1,1]:
		var s:=float(k)
		F.sweep(lamp_anchor,"WireGuard",[Vector3(s*.055,-.083,0),Vector3(s*.081,-.056,0),Vector3(s*.085,.022,0),Vector3(s*.078,.072,0),Vector3(s*.049,.089,0)],[.008,.011,.010,.009,.006],iron,10)
	flame=F.silhouette(lamp_anchor,"TeardropFlame",[Vector4(-.047,.009,.009,0),Vector4(-.037,.027,.025,0),Vector4(-.019,.038,.026,0),Vector4(.007,.024,.019,0),Vector4(.025,.012,.011,.004),Vector4(.049,.001,.001,.011)],F.glow("FFD595",1.65),20)
	light=OmniLight3D.new()
	lamp_anchor.add_child(light)
	light.light_color=Color("FFD3A0")
	light.omni_range=2.65
	light.light_energy=.85
	light.shadow_enabled=false

func pose(t:float, stage:int, reduced:bool) -> void:
	var dt:=clampf(t-_old_t,0,.12)
	if stage!=_last or t<_old_t:
		_start=t
		if t<_old_t or _last<0: _yaw=0.0
		_last=stage
	_old_t=t
	var u:=maxf(0,t-_start)
	var w:=.16 if reduced else 1.0
	var hop:=0.0
	if stage in [1,2,3,4,6]: hop=sin(PI*clampf(u/(.94 if stage in [3,6] else .82),0,1))
	if stage==8 and u>1.30 and u<4.20: hop=absf(sin((u-1.3)*PI/.965))
	var offer:=0.0
	if stage==4: offer=.49*smoothstep(.52,1.22,u)
	if stage==5: offer=.49+.51*smoothstep(.02,.48,u)-.31*smoothstep(1.45,2.80,u)
	if stage==6: offer=.68-.34*smoothstep(.7,1.55,u)
	if stage==7: offer=.34+.23*smoothstep(.22,1.28,u)
	if stage==8: offer=.55*(1.-smoothstep(.5,1.4,u))
	var calm:=smoothstep(.2,2.1,u) if stage==8 else 0.0
	var air:=hop*w
	body.position.y=.008*sin(2.4*t)*w-.027*air
	body.rotation.z=w*(.022*sin(t*1.75)-.07*hop)-.034*offer
	body.rotation.x=.12*air-.06*offer
	# Gameplay owns world facing. Keep this small head-and-waist counterturn local.
	var target:float=.085*offer-.04*air
	_yaw=lerp_angle(_yaw,target,1.0-exp(-dt*4.6))
	body.rotation.y=_yaw
	head.rotation.x=(-.17 if stage==0 else -.09)-.27*offer+.11*air+calm*.11
	head.rotation.y=(.24 if stage>=6 else -.19)+.075*sin(t*.91)*w
	head.rotation.z=.055-.11*offer+.035*sin(t*1.27)*w
	arm_r.rotation.x=-.05-.91*offer+.21*air
	arm_r.rotation.z=.08+.41*offer+.22*air
	arm_l.rotation.z=-.16-.42*air
	arm_l.rotation.x=-.12-.19*air
	var wave:=0.0
	if stage==7: wave=smoothstep(.4,1.55,u)*(1.-smoothstep(3.8,5.3,u))
	arm_l.rotation.z-=.60*wave
	arm_l.rotation.x-=.50*wave
	arm_l.rotation.z+=.11*sin(t*6.2)*wave*w
	for j in range(legs.size()):
		var v:=1.0 if j==0 else -.65
		legs[j].rotation.x=(.48*air+.013*sin(t*1.9)*w)*v
		legs[j].rotation.z=(-.09+.085*air)*v
	scarf.rotation.z=(-.07+.14*sin(t*3.9)+.047*sin(t*7.1))*w
	scarf.rotation.y=(.12*sin(t*2.7)+.05*sin(t*5.7))*w
	tail2.rotation.z=(.13*sin(t*3.35+.8)-.06)*w
	smile.scale=Vector3(.85+.26*calm, .70+.64*offer+.25*calm,1)
	var blink:=1.0
	var cycle:=fmod(t+1.19,4.71)
	if cycle<.16: blink=1.0-.91*sin(PI*cycle/.16)
	for j in range(eyes.size()):
		eyes[j].scale.y=blink*(1-.17*calm)
		brows[j].rotation.z=(.14-.22*calm-.13*offer)*(1 if j==0 else -1)
	var twist:=Basis(Vector3.UP,global_rotation.y+_yaw+.30)
	lamp_swing.global_basis=twist*Basis(Vector3.FORWARD,(.047*sin(t*2.45)+.20*hop)*w)*Basis(Vector3.RIGHT,.065*sin(t*2.13+.3)*w)
	flame.scale=Vector3(1+.027*sin(t*7.2)*w,1+.060*sin(t*8.1+.2)*w,1)
	light.light_energy=lerpf(.88,.57,offer)*(1+.023*sin(t*7.0)*w)

