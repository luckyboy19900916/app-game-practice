extends Node3D
## Hand-authored room accessories placed at the original story's world locations.
## All decoration remains beyond the rug and drag/lift area.
const F=preload("res://assets/props/forms.gd")
var things:Dictionary={}
var cloth:Dictionary={}
var wood:ShaderMaterial
var thread:ShaderMaterial
var soil:ShaderMaterial

func _item(name_:String,x:float,z:float,yaw:float=0.)->Node3D:
	var n:=F.pivot(self,name_,Vector3(x,0,z));n.rotation.y=yaw;things[name_]=n;return n

func build()->void:
	wood=F.mat("98623C",1);thread=F.mat("C77662",4);soil=F.mat("69442C",5)
	_armchair()
	_shelf()
	_plant("Monstera",3.75,-2.1,.62,.85,7,1.53,.50,"BA6F51","487D4E",true,.40)
	_plant("Fern",-3.85,.4,.45,.65,12,1.05,.20,"E7CFAF","648F54",false,.13)
	_basket()
	_bowl("WaterDish",2.3,4.9,"608DAA",true)
	_bowl("KibbleDish",3.2,5.4,"E8CBA6",false)
	_fish_wand()
	_bed()
	_box()
	_scratch_post()
	_floor_cushion()

func _armchair()->void:
	var p:=_item("SageReadingChair",-3.6,-6.3,.25)
	var base:=F.mat("477956",0);var upholstery:=F.mat("568767",0);var seam:=F.mat("71976D",4)
	for x in [-1.09,1.09]:
		for z in [-.83,.83]:
			F.rod(p,"TurnedOakLeg",Vector3(x,.02,z),Vector3(x*.95,.31,z*.92),.063,wood,.11)
	F.pillow(p,"UpholsteredChairBase",Vector3(0,.55,0),Vector3(2.64,.73,2.20),base)
	F.pillow(p,"ActualSeatCushion",Vector3(0,1.01,.20),Vector3(2.14,.37,1.64),upholstery)
	F.oval_seam(p,"SeatStitchedWelt",Vector3(0,1.05,.20),1.02,.778,.019,seam,4.2)
	var back:=F.pillow(p,"PlumpBackRest",Vector3(0,1.22,-.90),Vector3(2.72,1.63,.53),base)
	back.rotation.x=-.09
	for s in [-1.,1.]:
		F.pillow(p,"CurvedChairArm",Vector3(s*1.24,1.10,0),Vector3(.55,1.02,2.15),upholstery)
		F.oval_seam(p,"ArmHandSewnWelt",Vector3(s*1.24,1.49,0),.215,.91,.015,seam,3.7)
	var pillow:=F.pivot(p,"OchreSpotPillow",Vector3(.14,1.45,-.17));pillow.rotation.y=.38;pillow.rotation.x=-.16
	F.pillow(pillow,"PaddedMustardFabric",Vector3.ZERO,Vector3(.91,.30,.83),F.mat("E8BB61",0),3.5)
	F.oval_seam(pillow,"CushionPiping",Vector3(0,.015,0),.433,.393,.015,F.mat("C69745",4),3.8)
	var stitch:=F.mat("F1D289",0)
	for i in range(7):
		var a:=TAU*i/7.
		F.orb(pillow,"TinyPillowEmbroidery",Vector3(cos(a)*.19,.159,sin(a)*.17),Vector3(.072,.010,.072),stitch)

func _pot(parent:Node3D,label:String,at:Vector3,r:float,h:float,hex:String)->Node3D:
	var p:=F.pivot(parent,label,at);var clay:=F.mat(hex,3)
	F.lathe(p,"ThrownCeramicBody",Vector3.ZERO,[Vector2(.001,.025),Vector2(r*.74,.025),Vector2(r*.82,.065),Vector2(r*.96,h*.75),Vector2(r,h*.92),Vector2(r,h),Vector2(r*.92,h+.015),Vector2(r*.85,h*.89),Vector2(r*.65,h*.19),Vector2(.001,h*.17)],clay)
	F.oval_seam(p,"GlazedRoundedPotRim",Vector3(0,h*.94,0),r*.96,r*.96,r*.047,F.mat(hex,3))
	F.lathe(p,"RichTerracottaSoil",Vector3.ZERO,[Vector2(.001,h*.83),Vector2(r*.86,h*.83),Vector2(r*.86,h*.86),Vector2(.001,h*.86)],soil,36)
	return p

func _shelf()->void:
	var p:=_item("LowOakPlantShelf",1.9,-5.9)
	var walnut:=F.mat("B77D47",1)
	F.board(p,"RoundedOakTop",Vector3(0,.68,0),Vector3(3.65,.15,1.05),walnut)
	for x in [-1.63,1.63]:
		for z in [-.39,.39]:
			F.rod(p,"TaperedShelfLeg",Vector3(x,.02,z),Vector3(x*.96,.65,z*.95),.064,wood,.087)
	F.board(p,"OakApron",Vector3(0,.56,.37),Vector3(3.18,.13,.055),wood)
	var planter:=F.pivot(p,"TerracottaSucculentBox",Vector3(-.58,.78,0))
	var terra:=F.mat("B96A4E",3)
	F.board(planter,"RoundedPlanterTray",Vector3(0,.08,0),Vector3(1.72,.15,.62),terra)
	for x in [-.85,.85]:F.board(planter,"ClayEndWall",Vector3(x,.25,0),Vector3(.09,.36,.62),terra)
	for z in [-.30,.30]:F.board(planter,"ClayLongWall",Vector3(0,.25,z),Vector3(1.70,.36,.09),terra)
	F.board(planter,"PlanterSoilBed",Vector3(0,.36,0),Vector3(1.57,.04,.49),soil)
	for i in range(7):
		var x:float=-.67+.221*i
		var z:float=.045*sin(i*2.7)
		var rosette:=F.pivot(planter,"SucculentRosette",Vector3(x,.36,z))
		for j in range(8):
			var a:float=j*TAU/8.+i*1.7
			var leaf:=F.orb(rosette,"FleshyLeaf",Vector3(cos(a)*.077,.062,sin(a)*.077),Vector3(.145,.11,.075),F.mat(["6A9B61","78A76C","88B681"][(i+j)%3],6))
			leaf.rotation.y=-a;leaf.rotation.z=.28
		F.orb(rosette,"SucculentHeart",Vector3(0,.095,0),Vector3(.09,.12,.09),F.mat("9BB77C",6))
	var pot:=_pot(p,"CactusPorcelainPot",Vector3(1.02,.78,.04),.225,.38,"E8D3AE")
	var cactus:=F.mat("69945D",6)
	F.orb(pot,"CactusBody",Vector3(0,.62,0),Vector3(.32,.61,.32),cactus)
	for a in range(8):
		var theta:=TAU*a/8.
		F.orb(pot,"CactusRib",Vector3(cos(theta)*.12,.61,sin(theta)*.12),Vector3(.09,.48,.09),F.mat("79A168",6))
	var offshoot:=F.orb(pot,"SideCactusBud",Vector3(.19,.51,.02),Vector3(.17,.29,.18),cactus);offshoot.rotation.z=-.55
	for k in range(5):
		var a:=TAU*k/5.;F.orb(pot,"CactusFlowerPetal",Vector3(cos(a)*.054,.917,sin(a)*.054),Vector3(.09,.07,.09),F.mat("D98277",0))
	F.orb(pot,"CactusFlowerPollen",Vector3(0,.941,0),Vector3(.05,.06,.05),F.mat("E9B964",0))
	_book(p,Vector3(1.53,.79,.15),.13,Vector3(.62,.10,.43),"6585A5")
	_book(p,Vector3(1.47,.90,.10),-.13,Vector3(.54,.09,.42),"D3AA64")

func _book(parent:Node3D,at:Vector3,yaw:float,size:Vector3,hex:String)->void:
	var p:=F.pivot(parent,"LinenSpineBook",at);p.rotation.y=yaw
	var color:=F.mat(hex,0);var pages:=F.mat("F0DEBD",5)
	F.board(p,"PaperBlock",Vector3(0,size.y*.5,0),size*Vector3(.92,.72,.92),pages)
	F.board(p,"BookLowerBinding",Vector3(0,.008,0),Vector3(size.x,.017,size.z),color)
	F.board(p,"BookUpperBinding",Vector3(0,size.y,0),Vector3(size.x,.017,size.z),color)
	F.pillow(p,"RoundLinenSpine",Vector3(-size.x*.47,size.y*.5,0),Vector3(.064,size.y,size.z),color)

func _plant(label:String,x:float,z:float,r:float,height:float,count:int,length:float,width:float,pot_col:String,leaf_col:String,split:bool,turn:float)->void:
	var p:=_item(label,x,z);var pot:=_pot(p,"HandmadeFlowerpot",Vector3.ZERO,r,height,pot_col)
	var leaf_mat:=F.mat(leaf_col,6);var stem_mat:=F.mat("6A8A43",6);var young:=F.mat("85A363",6)
	for i in range(count):
		var a:=TAU*i/count+turn+.10*sin(float(i)*4.1);var dir:=Vector3(cos(a),0,sin(a))
		var len:float=length*(.78+.20*cos(i*1.9));var start:=Vector3(0,height*.86,0)+dir*r*.08
		var leaf_base:=Vector3(0,height+.16+.10*sin(i*1.2),0)+dir*r*.43
		# Tall western leaves never cover the moved sun (right edge x=2.5).
		if split and dir.x<0.:
			len=minf(len,maxf(.36,(x+leaf_base.x-2.65-absf(dir.z)*width)/maxf(-dir.x,.05)))
		F.tube(pot,"ArchedLeafStem",[start,start.lerp(leaf_base,.55)+Vector3.UP*.11,leaf_base],.024 if split else .014,stem_mat)
		dir.y=.10*sin(i*2.2)-.05
		F.leaf(pot,"LobedGreenLeaf" if split else "FernLeaf",leaf_base,dir,len,width*(.86+.10*sin(i*3.)),.25 if split else .18,split,young if i%4==0 else leaf_mat)
		# A fine sculpted central vein follows the actual leaf fold.
		var path:Array=[];var forward:=Vector3(dir.x,0,dir.z).normalized()
		for j in range(12):
			var u:=float(j)/11.
			path.append(leaf_base+forward*len*u+Vector3.UP*((.25 if split else .18)*sin(u*PI*.92)+dir.y*u+.006))
		F.tube(pot,"FineLeafMidrib",path,.008 if split else .005,stem_mat,5)

func _yarn(parent:Node3D,label:String,at:Vector3,r:float,hex:String)->Node3D:
	var b:=F.pivot(parent,label,at)
	var yarn:=F.mat(hex,4);var ridge:=F.mat(hex,4)
	F.orb(b,"WoolBall",Vector3.ZERO,Vector3.ONE*r*2.,yarn)
	for i in range(5):
		var rot:=Basis.from_euler(Vector3(.66*i,.76*i,.11*i))
		var path:Array=[]
		for j in range(23):
			var a:=TAU*j/22.
			path.append(rot*Vector3(cos(a)*r*1.005,sin(a)*r*1.005,.13*r*sin(a*2.+i)))
		F.tube(b,"PhysicalWoolWrap",path,r*.03,ridge,5)
	return b

func _basket()->void:
	var p:=_item("WovenYarnBasket",-2.7,4.6)
	var wicker:=F.mat("BE935E",2);var rim:=F.mat("A47B49",2)
	F.lathe(p,"OpenWickerVessel",Vector3.ZERO,[Vector2(.001,.035),Vector2(.60,.035),Vector2(.65,.075),Vector2(.72,.32),Vector2(.77,.53),Vector2(.74,.565),Vector2(.68,.53),Vector2(.60,.26),Vector2(.52,.11),Vector2(.001,.11)],wicker)
	F.oval_seam(p,"RolledBraidedBasketLip",Vector3(0,.55,0),.745,.745,.065,rim)
	for j in range(9):
		var u:=float(j)/8.;var rad:=lerpf(.635,.745,u);var h:=lerpf(.10,.49,u)
		var path:Array=[]
		for k in range(65):
			var a:=TAU*k/64.;path.append(Vector3(rad*sin(a),h+.011*sin(a*16.+j*PI),rad*cos(a)))
		F.tube(p,"InterlacedRattanStrand",path,.018,rim,5)
	_yarn(p,"SoftBlueYarn",Vector3(-.25,.46,-.15),.33,"729EC1")
	_yarn(p,"GoldenYarn",Vector3(.30,.48,.1),.29,"DDB45C")
	_yarn(p,"CoralYarn",Vector3(.01,.66,.38),.26,"C46C72")
	var loose:=_item("RolledCoralBall",-1.1,5.6)
	_yarn(loose,"LooseYarn",Vector3(0,.24,0),.24,"C87379")
	F.tube(self,"TrailingIntactWoolThread",[Vector3(-1.10,.08,5.60),Vector3(-1.43,.019,5.73),Vector3(-1.67,.020,5.70),Vector3(-1.90,.018,5.50),Vector3(-2.17,.028,5.23),Vector3(-2.42,.30,5.06),Vector3(-2.48,.61,5.0)],.013,thread,6)

func _bowl(label:String,x:float,z:float,col:String,water:bool)->void:
	var p:=_item(label,x,z)
	var ceramic:=F.mat(col,3)
	F.lathe(p,"CeramicBowlRealInterior",Vector3.ZERO,[Vector2(.001,.022),Vector2(.275,.022),Vector2(.300,.045),Vector2(.365,.10),Vector2(.415,.20),Vector2(.425,.265),Vector2(.387,.28),Vector2(.362,.232),Vector2(.30,.13),Vector2(.23,.092),Vector2(.001,.092)],ceramic)
	F.oval_seam(p,"GlazeLip",Vector3(0,.264,0),.407,.407,.027,ceramic)
	F.oval_seam(p,"CeramicFootRing",Vector3(0,.056,0),.291,.291,.021,F.mat("B69E7B",3))
	if water:
		F.lathe(p,"StillWater",Vector3.ZERO,[Vector2(.001,.191),Vector2(.343,.191),Vector2(.357,.202),Vector2(.001,.202)],F.mat("A7D2D9",7),48)
	else:
		var bits:=F.mat("AD7947",5)
		for i in range(21):
			var a:=i*2.399963;var r:=.27*sqrt(float(i)/21.)
			var pellet:=F.orb(p,"DryFoodKibble",Vector3(cos(a)*r,.138+.012*sin(i*2.7),sin(a)*r),Vector3(.102,.055,.088),bits);pellet.rotation.y=a

func _fish_wand()->void:
	var p:=_item("LittleFishWand",2.6,3.9)
	F.rod(p,"SmoothWoodHandle",Vector3(0,.045,0),Vector3(-1.20,.045,.60),.033,F.mat("D7B27A",1),.022)
	F.tube(p,"ToyLine",[Vector3(-1.20,.035,.60),Vector3(-1.33,.018,.69),Vector3(-1.48,.025,.79)],.009,thread,5)
	var fish:=F.pivot(p,"BlueFishToy",Vector3(-1.64,.105,.82));fish.rotation.y=-.45
	var cloth_blue:=F.mat("80ADB8",0)
	F.pillow(fish,"StuffedFishBody",Vector3.ZERO,Vector3(.49,.18,.29),cloth_blue,2.)
	F.oval_seam(fish,"FishHandStitchedEdge",Vector3(0,.015,0),.225,.125,.011,F.mat("578692",4))
	for s in [-1.,1.]:
		var tail:=F.pillow(fish,"FishSeamedTailLobe",Vector3(-.27,-.003,s*.08),Vector3(.25,.088,.13),cloth_blue,2.6);tail.rotation.y=s*.48
	F.orb(fish,"ButtonFishEye",Vector3(.135,.085,0),Vector3(.055,.022,.056),F.mat("40545A",3))
	F.orb(fish,"EyeThreadDot",Vector3(.145,.100,-.010),Vector3(.012,.006,.015),F.mat("F5DABE",0))

func _bed()->void:
	var p:=_item("EmptyDenimCatBed",-6.4,-1.3)
	var denim:=F.mat("7899B8",0)
	F.lathe(p,"RoundPaddedBed",Vector3.ZERO,[Vector2(.001,.045),Vector2(.84,.045),Vector2(1.10,.075),Vector2(1.28,.16),Vector2(1.31,.32),Vector2(1.23,.48),Vector2(1.10,.61),Vector2(.94,.62),Vector2(.81,.49),Vector2(.79,.32),Vector2(.81,.15),Vector2(.001,.15)],denim)
	F.pillow(p,"CreamCozyBedPad",Vector3(0,.18,0),Vector3(1.81,.25,1.81),F.mat("E6D0B1",0),2.)
	F.oval_seam(p,"InnerBedPiping",Vector3(0,.31,0),.83,.83,.023,F.mat("B7A184",4))
	F.oval_seam(p,"DenimRimSeam",Vector3(0,.59,0),1.025,1.025,.020,F.mat("B2C3D2",4))
	_yarn(p,"NeglectedGoldenToy",Vector3(.25,.38,.20),.16,"D6AB54")

func _box()->void:
	var p:=_item("OpenCardboardBox",-9.8,-2.,-.30)
	var kraft:=F.mat("C79A63",5);var inner:=F.mat("AC7D49",5);var taped:=F.mat("E3BC87",5)
	F.board(p,"BoxBottom",Vector3(0,.035,0),Vector3(2.,.07,1.5),inner)
	for s in [-1.,1.]:
		F.board(p,"LongCardboardWall",Vector3(0,.45,s*.73),Vector3(2.,.90,.058),kraft)
		F.board(p,"ShortCardboardWall",Vector3(s*.97,.45,0),Vector3(.059,.90,1.48),kraft)
		var flap:=F.pivot(p,"CreasedLongFlap",Vector3(0,.92,s*.73));flap.rotation.x=s*.49
		F.board(flap,"FoldedFlap",Vector3(0,0,s*.32),Vector3(1.93,.039,.64),kraft)
		var end:=F.pivot(p,"CreasedShortFlap",Vector3(s*.97,.92,0));end.rotation.z=-s*.6
		F.board(end,"FoldedFlap",Vector3(s*.29,0,0),Vector3(.58,.040,1.45),kraft)
	F.board(p,"PackingTapeBottom",Vector3(0,.084,0),Vector3(.12,.007,1.41),taped)

func _scratch_post()->void:
	var p:=_item("SisalScratchingTower",5.7,-3.)
	var cloth_pad:=F.mat("CDB18D",0);var rope:=F.mat("B49261",8);var trim:=F.mat("927D63",4)
	F.pillow(p,"RoundedTowerBase",Vector3(0,.07,0),Vector3(2.18,.14,2.18),cloth_pad,3.)
	F.oval_seam(p,"BasePipedEdge",Vector3(0,.099,0),1.025,1.025,.022,trim,3.)
	F.rod(p,"RopeWrappedPost",Vector3(0,.14,0),Vector3(0,2.33,0),.30,rope)
	# A visible uninterrupted helical winding instead of disjoint circles.
	var spiral:Array=[]
	for i in range(289):
		var u:=float(i)/288.;var angle:=u*TAU*24.
		spiral.append(Vector3(.303*cos(angle),.16+2.14*u,.303*sin(angle)))
	F.tube(p,"ActualSisalWinding",spiral,.021,rope,5)
	F.pillow(p,"PaddedUpperPlatform",Vector3(0,2.37,0),Vector3(1.90,.16,1.90),cloth_pad,3.)
	F.oval_seam(p,"TowerPlatformPiping",Vector3(0,2.42,0),.893,.893,.022,trim,3.)
	F.tube(p,"ToyHangingThread",[Vector3(.62,2.43,0),Vector3(.72,2.05,.06),Vector3(.75,1.61,.10)],.013,thread,6)
	_yarn(p,"HangingCoralPom",Vector3(.75,1.48,.10),.125,"C87379")

func _floor_cushion()->void:
	var p:=_item("MustardFloorPillow",6.,2.4,.50)
	F.pillow(p,"SoftSquareTuftedPillow",Vector3(0,.19,0),Vector3(2.0,.37,2.0),F.mat("D7A658",0),3.6)
	F.oval_seam(p,"PillowSewnBorder",Vector3(0,.25,0),.91,.91,.025,F.mat("B58C4A",4),3.7)
	F.orb(p,"FabricTuft",Vector3(0,.38,0),Vector3(.15,.064,.15),F.mat("AB8146",0))
