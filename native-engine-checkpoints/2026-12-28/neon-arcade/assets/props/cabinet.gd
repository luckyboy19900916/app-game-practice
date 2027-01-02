extends Node3D
## A real hollow cabinet, split felt floor with open chute and working console.
const F=preload("res://assets/props/forms.gd")
const GLASS=preload("res://assets/props/glass.gdshader")
const CENTER:=Vector3(1.25,.16,1.45)
const LEFT:=.455
const RIGHT:=2.045
const BACK:=.805
const FRONT:=2.095
const DECK_Y:=1.19
const HOLE:=Vector2(.69,1.81)
const HOLE_HALF:=Vector2(.225,.265)
const EXIT:=Vector3(.87,.38,2.25)
const RAIL_Y:=2.52
var deck_panels:Array[MeshInstance3D]=[]
var glass_panes:Array[MeshInstance3D]=[]
var button_target:Node3D
var outlet:Node3D
var hole_anchor:Node3D
var chute_curve:Curve3D
var box_anchor:Node3D
var shelter:Node3D
var shelter_flap:Node3D
var shelter_bedding:Node3D
var console_stick:Node3D
var button_cap:MeshInstance3D
var cabinet_top:MeshInstance3D
var tray:MeshInstance3D
var pink:ShaderMaterial
var cream:ShaderMaterial
var purple:ShaderMaterial
var edge:ShaderMaterial
var cyan:ShaderMaterial
var gold:ShaderMaterial
var steel:ShaderMaterial
var dark:ShaderMaterial

func build()->void:
	pink=F.mat("CD6292",0);cream=F.mat("F0D8D9",0);purple=F.mat("61448D",0);edge=F.mat("291D46",0)
	cyan=F.mat("43B2C5",5,.98);gold=F.mat("F2C76B",5,1.02);steel=F.mat("B7BBCD",1);dark=F.mat("41334D",0)
	_build_base()
	_build_window()
	_build_top()
	_build_control()
	_build_shelter()

func _base_panel(label:String,x0:float,x1:float,y0:float,y1:float,z:float)->void:
	F.soft_box(self,label,Vector3((x0+x1)*.5,(y0+y1)*.5,z),Vector3(x1-x0,y1-y0,.058),.021,pink)

func _build_base()->void:
	# A hollow structure, not a box covering the prize path. The four panels
	# around the front aperture leave a real 52cm wide, 63cm high throat.
	F.soft_box(self,"PinkCabinetPlinth",Vector3(1.25,.205,1.45),Vector3(1.70,.09,1.40),.075,pink)
	F.soft_box(self,"CabinetLeftWall",Vector3(.423,.695,1.45),Vector3(.064,.93,1.37),.027,pink)
	F.soft_box(self,"CabinetRightWall",Vector3(2.077,.695,1.45),Vector3(.064,.93,1.37),.027,pink)
	F.soft_box(self,"CabinetBackWall",Vector3(1.25,.695,.773),Vector3(1.60,.93,.064),.03,pink)
	_base_panel("FrontLeftOutletJamb",.40,.61,.245,1.165,2.120)
	_base_panel("FrontRightOutletJamb",1.13,2.10,.245,1.165,2.120)
	_base_panel("FrontPanelBelowOutlet",.61,1.13,.245,.34,2.120)
	_base_panel("FrontPanelAboveOutlet",.61,1.13,.970,1.165,2.120)
	var stripe:=F.mat("F2CFDA",0)
	for i in range(3):
		var bar:=F.box(self,"CandyStripeFront",Vector3(1.28+.30*i,.53,2.152),Vector3(.082,.48,.010),stripe);bar.rotation.z=.23
	for i in range(4):
		var bar:=F.box(self,"CandyStripeSide",Vector3(2.111,.53,.95+.31*i),Vector3(.009,.46,.082),stripe);bar.rotation.x=.24
	# Four independent trim parts also leave the opening completely clear.
	F.soft_box(self,"PrizeOpeningLeftFrame",Vector3(.575,.65,2.166),Vector3(.064,.65,.076),.018,dark)
	F.soft_box(self,"PrizeOpeningRightFrame",Vector3(1.165,.65,2.166),Vector3(.064,.65,.076),.018,dark)
	F.soft_box(self,"PrizeOpeningTopFrame",Vector3(.87,.982,2.166),Vector3(.65,.030,.076),.016,dark)
	F.soft_box(self,"PrizeOpeningLowerFrame",Vector3(.87,.307,2.166),Vector3(.65,.045,.076),.016,dark)
	# Accessible tray extends from the lower aperture and stops a toy's foot.
	tray=F.soft_box(self,"ActualPrizeTray",Vector3(.87,.35,2.245),Vector3(.52,.060,.44),.028,steel)
	for s in [-1.,1.]:
		F.soft_box(self,"RoundedTraySide",Vector3(.87+s*.279,.365,2.31),Vector3(.039,.062,.31),.018,cream)
	F.soft_box(self,"LowTraySafetyLip",Vector3(.87,.386,2.465),Vector3(.59,.025,.040),.014,cream)
	outlet=F.pivot(self,"PhysicalFrontPrizeOutlet",EXIT)
	F.lamp(self,"WarmPrizeMouth",Vector3(.87,.72,2.045),"F9B875",.20,.60)
	F.sign(self,"FreeGiftPlaque",Vector3(1.64,.808,2.156),"免费礼物",36,.0026,"F4D4C2")
	# There is no coin slot nor payment mechanism.

func _deck_part(label:String,x0:float,x1:float,z0:float,z1:float,material:Material)->void:
	var m:=F.box(self,label,Vector3((x0+x1)*.5,DECK_Y-.027,(z0+z1)*.5),Vector3(x1-x0,.054,z1-z0),material)
	deck_panels.append(m)

func _build_window()->void:
	var felt:=F.mat("B18DC2",4)
	var hole_x0:=HOLE.x-HOLE_HALF.x;var hole_x1:=HOLE.x+HOLE_HALF.x
	var hole_z0:=HOLE.y-HOLE_HALF.y;var hole_z1:=HOLE.y+HOLE_HALF.y
	_deck_part("LeftDeckStrip",LEFT,hole_x0,BACK,FRONT,felt)
	_deck_part("RightPlushDeck",hole_x1,RIGHT,BACK,FRONT,felt)
	_deck_part("RearDeckAroundChute",hole_x0,hole_x1,BACK,hole_z0,felt)
	_deck_part("FrontDeckAroundChute",hole_x0,hole_x1,hole_z1,FRONT,felt)
	hole_anchor=F.pivot(self,"RealOpenChuteHole",Vector3(HOLE.x,DECK_Y,HOLE.y))
	# Very thin recessed rim surrounds the real open aperture; nothing spans it.
	var trim:=F.mat("B6D9DD",0)
	F.box(self,"ChuteRimRight",Vector3(hole_x1+.009,DECK_Y+.003,HOLE.y),Vector3(.014,.012,HOLE_HALF.y*2.),trim)
	F.box(self,"ChuteRimBack",Vector3(HOLE.x,DECK_Y+.003,hole_z0-.009),Vector3(HOLE_HALF.x*2.,.012,.014),trim)
	_build_chute()
	# Back enamel panel and real four slim pillars; front and both side panes
	# are 3D transparent low-alpha materials, not a painted toy screenshot.
	F.soft_box(self,"DuskLavenderBack",Vector3(1.25,1.882,.777),Vector3(1.61,1.39,.052),.024,purple)
	var inner:=F.mat("8C77AE",0)
	for x in [.68,1.25,1.82]:
		F.soft_box(self,"EmbossedBackSection",Vector3(x,1.89,.809),Vector3(.51,1.20,.012),.020,inner)
	for i in range(8):
		var x:=.58+.19*i
		F.star(self,"PrintedTinyBackStar",Vector3(x,2.24+.11*sin(i*2.3),.82),.036,.011,F.mat("D1AFD8",5,.18))
	var column_enamel:=F.mat("D2ADC3",0)
	for x in [.422,2.078]:
		for z in [.772,2.127]:
			F.soft_box(self,"CreamStructuralCornerColumn",Vector3(x,1.90,z),Vector3(.060,1.47,.064),.022,column_enamel)
			F.rod(self,"ProtectedCyanCornerTube",Vector3(x,1.205,z),Vector3(x,2.590,z),.012,cyan)
	# Interior supporting front/back rails; the y=2.52 carriage hangs below.
	for z in [.835,2.063]:
		F.soft_box(self,"FixedRailEndMount",Vector3(1.25,2.548,z),Vector3(1.57,.047,.045),.011,steel)
		F.rod(self,"ActualXRail",Vector3(.48,RAIL_Y,z),Vector3(2.02,RAIL_Y,z),.018,steel)
	_glass("FrontTransparentPane",Vector3(1.25,1.891,FRONT),Vector2(RIGHT-LEFT,1.40),0.)
	_glass("RightTransparentPane",Vector3(RIGHT,1.891,1.45),Vector2(FRONT-BACK,1.40),PI/2.)
	_glass("LeftTransparentPane",Vector3(LEFT,1.891,1.45),Vector2(FRONT-BACK,1.40),-PI/2.)

func _build_chute()->void:
	# The vertical aperture descends to a real curved shallow trough within
	# the lower body, and the trough opens onto the front prize tray.
	chute_curve=Curve3D.new();chute_curve.bake_interval=.018
	var pts:Array[Vector3]=[Vector3(.69,.73,1.81),Vector3(.75,.613333,1.956667),Vector3(.81,.496667,2.103333),Vector3(.87,.38,2.25)]
	for i in range(pts.size()):
		var tangent:Vector3=(pts[mini(i+1,pts.size()-1)]-pts[maxi(0,i-1)])/6.
		chute_curve.add_point(pts[i],-tangent,tangent)
	var rows:Array=[]
	var trough:=F.mat("6A607E",1)
	for i in range(25):
		var p:=chute_curve.sample_baked(chute_curve.get_baked_length()*i/24.,true)
		var ring:=PackedVector3Array()
		# Clearance from all 31k actual prize vertices along the downhill path:
		# the octopus' low rear tentacle extends .1315m below the foot-path
		# height at its own Z. This open guide is lower than that envelope.
		for v in [Vector2(-.255,.07),Vector2(-.247,-.030),Vector2(-.232,-.142),Vector2(0,-.142),Vector2(.232,-.142),Vector2(.247,-.030),Vector2(.255,.07),Vector2(.255,-.165),Vector2(-.255,-.165)]:
			ring.append(p+Vector3(v.x,v.y,0.))
		rows.append(ring)
	var m:=F.rings(self,"ContinuousChuteUnderDeck",rows,trough)
	# Correct physical shading orientation for top-facing downhill surface.
	var arr:Array=m.mesh.surface_get_arrays(0);var ns:PackedVector3Array=arr[Mesh.ARRAY_NORMAL]
	if ns[3].y<0.:
		for i in range(ns.size()):ns[i]=-ns[i]
		arr[Mesh.ARRAY_NORMAL]=ns
		var fixed:=ArrayMesh.new();fixed.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arr);m.mesh=fixed
	# The two slight guides are inside the lower body, not extra obstruction
	# above the toy floor. A real opening remains visible at the front.

func _glass(label:String,at:Vector3,size:Vector2,yaw:float)->void:
	var mat:=ShaderMaterial.new();mat.shader=GLASS
	var mesh:=QuadMesh.new();mesh.size=size
	var m:=F.add(self,label,mesh,mat,at);m.rotation.y=yaw
	m.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	glass_panes.append(m)

func _build_top()->void:
	cabinet_top=F.soft_box(self,"RoundedPurpleMarquee",Vector3(1.25,2.87,1.45),Vector3(1.76,.52,1.46),.075,F.mat("8F5B9C",0,.025))
	var inlay:=F.mat("35254D",0)
	for y in [2.622,3.111]:
		F.rod(self,"FrontMarqueeCyanTube",Vector3(.427,y,2.181),Vector3(2.073,y,2.181),.014,cyan)
		F.rod(self,"SideMarqueeCyanTube",Vector3(2.123,y,.78),Vector3(2.123,y,2.123),.014,cyan)
		F.rod(self,"BackMarqueeCyanTube",Vector3(.427,y,.719),Vector3(2.073,y,.719),.014,cyan)
		F.rod(self,"OtherMarqueeTube",Vector3(.377,y,.78),Vector3(.377,y,2.123),.014,cyan)
	F.soft_box(self,"FrontRecessedMarqueePanel",Vector3(1.25,2.865,2.187),Vector3(1.56,.381,.028),.019,inlay)
	var side:=F.soft_box(self,"SideRecessedMarqueePanel",Vector3(2.128,2.865,1.45),Vector3(1.30,.381,.028),.019,inlay);side.rotation.y=PI/2.
	var front_text:=F.sign(self,"GoldenClawMarqueeText",Vector3(1.25,2.867,2.210),"抓娃娃",68,.00395,"FFE3A0")
	var side_text:=F.sign(self,"GoldenSideMarqueeText",Vector3(2.151,2.867,1.45),"抓娃娃",64,.00345,"FFE3A0",PI/2.)
	for text in [front_text,side_text]:
		text.modulate=Color(1.20,.74,.29,1.)
		text.outline_modulate=Color(.66,.33,.12,.84)
	var starmat:=F.mat("DF94CF",5,.42)
	for x in [.60,1.90]:F.star(self,"MarqueeStar",Vector3(x,2.86,2.211),.077,.025,starmat)
	for z in [.92,1.98]:
		var star:=F.star(self,"SideMarqueeStar",Vector3(2.151,2.86,z),.060,.025,starmat);star.rotation.y=PI/2.
	# Ceiling is genuinely lit but beams point inside the cabinet; this does
	# not wash the whole arcade or obscure the reflection through the glass.
	var light_panel:=F.mat("E9D9DC",5,.29)
	F.soft_box(self,"RecessedCeilingDiffuser",Vector3(1.25,2.609,1.45),Vector3(1.50,.025,1.20),.017,light_panel)
	for x in [.88,1.62]:
		F.soft_box(self,"WarmInsideLightStrip",Vector3(x,2.587,1.45),Vector3(.065,.018,1.03),.008,light_panel)
		F.lamp(self,"SoftCabinetToyLight",Vector3(x,2.37,1.43),"F9DFC3",.32,1.90)

func _build_control()->void:
	var plate:=F.soft_box(self,"RoundedIvoryJoystickConsole",Vector3(1.25,1.073,2.286),Vector3(1.37,.10,.35),.05,cream)
	# Flat top cleanly supports the actual spring cap and three-dimensional joystick.
	F.soft_box(self,"ConsoleUnderBezel",Vector3(1.25,1.02,2.28),Vector3(1.40,.06,.37),.04,purple)
	console_stick=F.pivot(self,"ActualJoystickGimbal",Vector3(.90,1.129,2.29))
	F.cylinder(console_stick,"JoystickGasket",Vector3.ZERO,.056,.028,dark)
	F.rod(console_stick,"JoystickMetalShaft",Vector3.ZERO,Vector3(0,.18,.015),.021,steel)
	F.orb(console_stick,"RoundJoystickPinkKnob",Vector3(0,.193,.015),Vector3(.125,.125,.125),F.mat("E26A82",3))
	F.cylinder(self,"ButtonMetalRing",Vector3(1.55,1.129,2.31),.118,.032,steel)
	button_cap=F.cylinder(self,"RealGoldenGrabButton",Vector3(1.55,1.155,2.31),.107,.035,gold,.101)
	button_target=F.pivot(self,"ActualPressTarget",Vector3(1.55,1.173,2.31))
	F.sign(self,"LittleGrabInstruction",Vector3(1.55,1.18,2.31),"抓",28,.0024,"88552E").rotation.x=-PI/2.
	# Small exposed machine joinery, not painted-on decals.
	for x in [.62,1.88]:
		var screw:=F.cylinder(self,"ConsoleFastener",Vector3(x,1.125,2.40),.018,.009,steel);screw.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func _build_shelter()->void:
	shelter=F.pivot(self,"KindWarmKittenBox",Vector3(2.75,.16,2.35))
	var boxmat:=F.mat("4E79B4",6);var seam:=F.mat("6D99C3",0);var soft:=F.mat("E6C89F",2)
	F.soft_box(shelter,"ShelterFloor",Vector3(0,.045,0),Vector3(.62,.09,.50),.035,boxmat)
	for x in [-.289,.289]:
		F.soft_box(shelter,"KittenBoxSide",Vector3(x,.14,0),Vector3(.050,.26,.49),.020,boxmat)
	F.soft_box(shelter,"KittenBoxBack",Vector3(0,.14,-.224),Vector3(.61,.25,.048),.020,boxmat)
	F.soft_box(shelter,"LowEntryWall",Vector3(0,.078,.224),Vector3(.61,.15,.047),.019,boxmat)
	F.soft_box(shelter,"SoftRestingCushion",Vector3(0,.102,0),Vector3(.49,.076,.385),.041,soft)
	box_anchor=F.pivot(shelter,"ActualKittenRestingFoot",Vector3(0,.14,0))
	shelter_flap=F.pivot(shelter,"OpenRearCardboardFlap",Vector3(0,.272,-.224))
	F.soft_box(shelter_flap,"FriendlyShelterFold",Vector3(0,.035,-.125),Vector3(.60,.037,.27),.027,seam)
	shelter_bedding=F.pivot(shelter,"LittleHomeBlanket",Vector3(0,.0,0))
	F.soft_box(shelter_bedding,"SoftCoralBlanketOverEdge",Vector3(0,.165,.243),Vector3(.35,.050,.10),.031,F.mat("D99A9A",2))
	F.star(shelter_bedding,"WarmHomeStarBadge",Vector3(0,.14,.278),.055,.022,F.mat("EBC36E",5,.52))
	set_shelter(0.)

func set_shelter(value:float)->void:
	var v:=clampf(value,0.,1.)
	shelter_flap.rotation.x=lerpf(-.20,-1.15,v)
	shelter_bedding.visible=v>.015
	shelter_bedding.scale=Vector3.ONE*lerpf(.55,1.,v)
