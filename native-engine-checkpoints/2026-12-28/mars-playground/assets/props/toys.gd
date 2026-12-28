extends Node3D
## Turned wooden rocker and a sewn teddy. Actual rocker contacts use the same floor as the scene.
const F=preload("res://assets/props/forms.gd")
const ENV=preload("res://environment.gd")
const SH=preload("res://assets/props/workshop.gdshader")
const HORSE_AT:=Vector3(-.75,0.,2.25)
const HORSE_YAW:=-.15
var horse_base:Node3D
var horse_pivot:Node3D
var horse_mount:Node3D
var horse_target:Node3D
var teddy_home:Node3D
var teddy:Node3D
var teddy_target:Node3D
var pads:Array[Vector3]=[]
var contact_height:float=0.

func finish(hex:String,kind:int)->ShaderMaterial:
	var m:=ShaderMaterial.new();m.shader=SH;m.set_shader_parameter("tint",Color(hex));m.set_shader_parameter("kind",kind);return m

func build()->void:
	_make_horse()
	_make_bench_and_teddy()

# Each profile is a station x, y centre, radius-y and radius-z. Soft carved
# grain catches the warm lamp; the rocker is recognizable without decals.
func _carve(parent:Node3D,label:String,profiles:Array,material:Material)->MeshInstance3D:
	var loops:Array=[]
	for p in profiles:
		var ring:=PackedVector3Array()
		for i in range(32):
			var a:=TAU*i/32.
			ring.push_back(Vector3(p.x,p.y+cos(a)*p.z,sin(a)*p.w))
		loops.push_back(ring)
	return F.grid(parent,label,loops,material)

func _make_horse()->void:
	var wood:=finish("AC7445",1)
	var dark:=finish("75482E",1)
	var rocker:=finish("A74537",1)
	var leather:=finish("9C4138",5)
	var mane:=finish("D0A46A",1)
	var metal:=F.mat("C7A76D",.58,.34)
	var eyes:=F.mat("1E221E",.48,.03)
	var pupilwhite:=F.mat("D1BC90",.78)
	horse_base=F.pivot(self,"RockingHorseAtGround",Vector3(HORSE_AT.x,0,HORSE_AT.z));horse_base.rotation.y=HORSE_YAW
	horse_pivot=F.pivot(horse_base,"MovingRockingHorse")
	var body:=_carve(horse_pivot,"ContinuousCarvedBody",[
		Vector4(-.40,.49,.018,.025),Vector4(-.33,.52,.103,.107),Vector4(-.24,.53,.145,.139),Vector4(-.12,.54,.152,.15),Vector4(.10,.54,.150,.146),Vector4(.25,.555,.137,.125),Vector4(.30,.58,.102,.099),Vector4(.34,.60,.025,.024)],wood)
	# A curved, tapered neck changes silhouette naturally into the hand-carved head.
	F.tube(horse_pivot,"CurvedNeck",[Vector3(.205,.555,0),Vector3(.27,.66,0),Vector3(.34,.775,0),Vector3(.389,.88,0),Vector3(.405,.926,0)],[.115,.109,.090,.079,.071],wood,20)
	_carve(horse_pivot,"FriendlyHead",[
		Vector4(.31,.92,.023,.03),Vector4(.353,.947,.085,.084),Vector4(.43,.952,.091,.089),Vector4(.51,.925,.073,.075),Vector4(.58,.895,.061,.065),Vector4(.63,.895,.018,.034),Vector4(.645,.896,.002,.002)],wood)
	_carve(horse_pivot,"Muzzle",[Vector4(.533,.887,.015,.018),Vector4(.562,.886,.056,.052),Vector4(.62,.883,.059,.061),Vector4(.646,.885,.034,.038),Vector4(.65,.886,.012,.013)],mane)
	for s in [-1.,1.]:
		F.orb(horse_pivot,"Eye",Vector3(.463,.964,.079*s),Vector3(.051,.044,.023),eyes)
		F.orb(horse_pivot,"EyeGleam",Vector3(.455,.972,.089*s),Vector3(.015,.013,.008),pupilwhite)
		F.orb(horse_pivot,"MuzzleNostril",Vector3(.613,.905,.049*s),Vector3(.023,.022,.015),dark)
		var ear:=F.tube(horse_pivot,"RoundedPerkedEar",[Vector3(.384,1.00,.051*s),Vector3(.347,1.055,.062*s),Vector3(.358,1.112,.066*s),Vector3(.376,1.127,.065*s)],[.035,.041,.023,.004],wood,14)
		var inner:=F.orb(horse_pivot,"EarInner",Vector3(.363,1.067,.078*s),Vector3(.037,.064,.012),mane)
		inner.rotation.z=.20
		for e in [-1.,1.]:
			F.tube(horse_pivot,"TaperedLeg",[Vector3(e*.20,.48,.085*s),Vector3(e*.239,.35,.112*s),Vector3(e*.275,.19,.14*s),Vector3(e*.28,.11,.15*s)],[.064,.055,.047,.044],wood,14)
			F.board(horse_pivot,"RoundedHoof",Vector3(e*.282,.107,.15*s),Vector3(.127,.055,.109),.034,dark)
		var path:Array=[];var widths:Array=[]
		for i in range(33):
			var u:=float(i)/32.*2.-1.
			var pad_pt:=Vector3(.585*u,.068+.145*u*u,.158*s)
			path.push_back(pad_pt);widths.push_back(.041)
			pads.push_back(pad_pt+Vector3.DOWN*.038)
		F.tube(horse_pivot,"ContinuousPaintedRocker",path,widths,rocker,14)
		var tip_path:Array=[];var small:Array=[]
		for q in path:tip_path.push_back(q+Vector3(0,.020,.008*s));small.push_back(.012)
		F.tube(horse_pivot,"RoundedLaminatedInlay",tip_path,small,mane,8)
		F.rod(horse_pivot,"SmoothedHandGrip",Vector3(.37,.825,.035*s),Vector3(.37,.825,.188*s),.028,mane)
		F.orb(horse_pivot,"GripBead",Vector3(.37,.825,.193*s),Vector3(.083,.081,.081),metal)
		# Saddle stirrup straps are curved leather, safely tucked to the wooden toy.
		F.tube(horse_pivot,"SaddleStrap",[Vector3(-.08,.624,.105*s),Vector3(-.05,.538,.149*s),Vector3(-.04,.465,.145*s)],[.018,.019,.015],leather,9)
	F.tube(horse_pivot,"FlowingMane",[Vector3(.335,1.065,0),Vector3(.286,.955,0),Vector3(.26,.857,0),Vector3(.18,.744,0),Vector3(.116,.664,0)],[.049,.068,.065,.060,.016],mane,16)
	F.tube(horse_pivot,"Tail",[Vector3(-.34,.55,0),Vector3(-.425,.504,.014),Vector3(-.492,.435,.008),Vector3(-.531,.33,-.007),Vector3(-.515,.28,.001)],[.04,.058,.049,.033,.005],mane,16)
	F.board(horse_pivot,"PaddedSaddle",Vector3(-.045,.625,0),Vector3(.277,.05,.29),.065,leather)
	horse_mount=F.pivot(horse_pivot,"HorseSaddleTop",Vector3(-.05,.65,0));horse_mount.rotation.y=PI/2.
	horse_target=F.pivot(horse_pivot,"RideTheHorse",Vector3(-.01,.73,.03))
	rock_pose(0.)

# Ground contact is solved with the actual curved underside. At every allowed
# small rotation, the most penetrating point is lifted to the terrain.
func rock_pose(angle:float)->void:
	var a:=clampf(angle,-.35,.35)
	horse_pivot.rotation.z=a
	var yaw_basis:=Basis(Vector3.UP,HORSE_YAW)
	var rock_basis:=Basis(Vector3.BACK,a)
	var min_y:float=-999.
	for c in pads:
		var p:=yaw_basis*(rock_basis*c)+HORSE_AT
		min_y=maxf(min_y,ENV.ground_height(p.x,p.z)-p.y)
	horse_base.position=HORSE_AT+Vector3.UP*min_y
	contact_height=min_y

func min_rock_clearance()->float:
	var min_c:=999.
	for p in pads:
		var q:=horse_pivot.to_global(p)
		min_c=minf(min_c,q.y-ENV.ground_height(q.x,q.z))
	return min_c

func _make_bench_and_teddy()->void:
	var pos:=Vector3(2.35,ENV.ground_height(2.35,1.95),1.95)
	var bench:=F.pivot(self,"OldBirchBench",pos)
	var slat:=finish("B08055",1)
	var metal:=finish("57392E",0)
	var brass:=F.mat("C2A37C",.61,.36)
	# Four seat slats with top at h+.43, bevels and small bolt heads.
	for i in range(4):
		F.board(bench,"RoundedSeatSlat",Vector3(-.18+i*.12,.411,0),Vector3(.115,.038,1.18),.018,slat)
		for s in [-1.,1.]:F.orb(bench,"BenchBolt",Vector3(-.18+i*.12,.436,.49*s),Vector3(.025,.012,.025),brass)
	for i in range(3):
		var b:=F.board(bench,"SoftBackSlat",Vector3(.30+i*.02,.56+i*.13,0),Vector3(.045,.102,1.18),.018,slat);b.rotation.z=-.15
	for side in [-1.,1.]:
		var f:=Vector3(-.18,0,.50*side)
		f.y=ENV.ground_height(pos.x+f.x,pos.z+f.z)-pos.y-.04
		F.rod(bench,"BenchFrontLeg",f,Vector3(-.18,.39,.50*side),.037,metal)
		var a:=Vector3(.25,0,.50*side);a.y=ENV.ground_height(pos.x+a.x,pos.z+a.z)-pos.y-.04
		F.tube(bench,"BentBackSupport",[a,Vector3(.22,.31,.5*side),Vector3(.25,.48,.5*side),Vector3(.43,.95,.5*side)],[.038,.035,.033,.031],metal,12)
		F.tube(bench,"GentleArmRest",[Vector3(.30,.73,.52*side),Vector3(.18,.745,.52*side),Vector3(-.08,.70,.52*side),Vector3(-.22,.66,.52*side),Vector3(-.22,.46,.52*side)],[.03,.033,.033,.031,.029],metal,12)
	var homepos:=Vector3(2.28,ENV.ground_height(2.35,1.95)+.44,1.75)
	teddy_home=F.pivot(self,"TeddyOnBench",homepos);teddy_home.rotation.y=-.35
	teddy=F.pivot(teddy_home,"LittleFabricGift")
	_build_teddy()
	teddy_target=F.pivot(teddy,"TeddyGiftTarget",Vector3(0,.31,.05))

func _build_teddy()->void:
	var plush:=finish("B77B49",2)
	var beige:=finish("DDAD74",2)
	var seam:=finish("805333",2)
	var tie:=finish("AE493A",5)
	var eyes:=F.mat("241A16",.50,.08)
	var glint:=F.mat("F5D4A2",.52)
	F.orb(teddy,"PlushPearsBelly",Vector3(0,.206,0),Vector3(.33,.38,.28),plush)
	F.orb(teddy,"BellyPatch",Vector3(0,.215,.104),Vector3(.235,.247,.108),beige)
	F.orb(teddy,"StuffedHead",Vector3(0,.488,.015),Vector3(.327,.31,.309),plush)
	for s in [-1.,1.]:
		var e:=F.orb(teddy,"RoundedFabricEar",Vector3(.12*s,.615,.004),Vector3(.128,.137,.100),plush);e.rotation.z=s*.22
		F.orb(teddy,"EarPanel",Vector3(.12*s,.621,.042),Vector3(.084,.094,.035),beige)
		F.orb(teddy,"ButtonEye",Vector3(.065*s,.527,.147),Vector3(.038,.040,.027),eyes)
		F.orb(teddy,"ButtonEyeCatch",Vector3(.065*s-.006,.537,.159),Vector3(.011,.010,.006),glint)
		var arm:=F.orb(teddy,"SoftArm",Vector3(.165*s,.261,.044),Vector3(.115,.232,.126),plush)
		arm.rotation.z=-.35*s;arm.rotation.x=.17
		var foot:=F.orb(teddy,"SoftFoot",Vector3(.095*s,.062,.118),Vector3(.139,.116,.233),plush)
		foot.rotation.y=.12*s
		F.orb(teddy,"FootPad",Vector3(.095*s,.044,.218),Vector3(.089,.064,.036),beige)
	F.orb(teddy,"CreamMuzzle",Vector3(0,.461,.148),Vector3(.154,.111,.103),beige)
	F.orb(teddy,"EmbroideredNose",Vector3(0,.484,.195),Vector3(.053,.036,.028),eyes)
	F.tube(teddy,"LittleSmile",[Vector3(-.038,.451,.196),Vector3(-.020,.436,.202),Vector3(0,.438,.205),Vector3(.020,.436,.202),Vector3(.038,.451,.196)],[.004,.005,.004,.005,.004],seam,7)
	var wrap:Array=[];var wr:Array=[]
	for i in range(33):
		var a:=TAU*i/32.
		wrap.push_back(Vector3(cos(a)*.103,.363,.014+sin(a)*.105));wr.push_back(.024)
	F.tube(teddy,"RedRibbon",wrap,wr,tie,9)
	for s in [-1.,1.]:
		var bow:=F.orb(teddy,"LooseRibbonBow",Vector3(.052*s,.355,.125),Vector3(.121,.058,.037),tie);bow.rotation.z=s*.28
	F.orb(teddy,"RibbonKnot",Vector3(0,.349,.145),Vector3(.045,.045,.041),tie)
	# Tightly stitched belly seam, avoids dark outlines on face.
	for i in range(7):
		var y:=.111+.024*i
		F.tube(teddy,"BellyStitch",[Vector3(-.010,y,.158),Vector3(.010,y+.005,.159)],[.0027,.0027],seam,5)
	teddy.scale=Vector3.ONE*.95

func reset_gift()->void:
	if teddy.get_parent()!=teddy_home:teddy.reparent(teddy_home,false)
	teddy.position=Vector3.ZERO;teddy.rotation=Vector3.ZERO;teddy.scale=Vector3.ONE*.95

