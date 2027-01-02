extends Node3D
## R8 room has three coherent accessory groups, not a showroom of props.
## All shape placement, cats and input remain in the original motion/props code.
const F=preload("res://assets/props/forms.gd")
var things:Dictionary={}
var oak:ShaderMaterial
var pale_oak:ShaderMaterial
var linen:ShaderMaterial

func _pivot(label:String,x:float,z:float,yaw:float=0.)->Node3D:
	var p:=F.pivot(self,label,Vector3(x,0.,z))
	p.rotation.y=yaw
	things[label]=p
	return p

func build()->void:
	oak=F.mat("997758",1)
	pale_oak=F.mat("BD9A74",1)
	linen=F.mat("D9C6AF",0)
	_reading_bench()
	_rubber_plant()
	_mending_basket()

func _book(parent:Node3D,label:String,pos:Vector3,size:Vector3,hex:String,yaw:float)->void:
	# An original hand-bound small volume with visible paper edges and a
	# cloth spine, no printed external jacket artwork.
	var p:=F.pivot(parent,label,pos)
	p.rotation.y=yaw
	var cover:=F.mat(hex,0)
	var paper:=F.mat("E7D8BB",5)
	F.board(p,"StackedPaperSignatures",Vector3.ZERO,Vector3(size.x*.94,size.y*.76,size.z*.94),paper)
	F.board(p,"ClothHardCoverTop",Vector3(0.,size.y*.46,0.),Vector3(size.x,size.y*.13,size.z),cover)
	F.board(p,"ClothHardCoverBottom",Vector3(0.,-size.y*.46,0.),Vector3(size.x,size.y*.13,size.z),cover)
	F.pillow(p,"RoundedFabricSpine",Vector3(-size.x*.47,0.,0.),Vector3(size.x*.065,size.y*1.04,size.z),cover,3.4)
	var gilt:=F.mat("D1AE75",3)
	F.board(p,"SubtleEmbossedLineLong",Vector3(size.x*.06,size.y*.535,-size.z*.12),Vector3(size.x*.41,.009,size.z*.027),gilt)
	F.board(p,"SubtleEmbossedLineShort",Vector3(size.x*.015,size.y*.535,-size.z*.04),Vector3(size.x*.29,.008,size.z*.018),gilt)
	var mark:=F.pillow(p,"LinenRibbonPageMarker",Vector3(-size.x*.13,-size.y*.18,size.z*.56),Vector3(.045,.013,size.z*.22),F.mat("AC6E63",0),3.)
	mark.rotation.x=-.18

func _open_book(parent:Node3D,at:Vector3)->void:
	# Tiny original open picture book: actual paired bowed leaves, a cloth
	# board, binding, simple hand-printed abstract art; no external jacket.
	var b:=F.pivot(parent,"OpenPictureBook",at)
	b.rotation.y=.13
	var cloth_cover:=F.mat("869489",0)
	var page:=F.mat("E5D5B8",5)
	var aged:=F.mat("CAB69A",5)
	var ink:=F.mat("9C7B71",0)
	var green:=F.mat("779082",0)
	F.board(b,"OpenClothBoards",Vector3(0.,.010,0.),Vector3(.84,.032,.48),cloth_cover)
	F.rod(b,"RoundedBookBinding",Vector3(0.,.024,-.223),Vector3(0.,.024,.223),.022,cloth_cover)
	for side in [-1.,1.]:
		var p:=F.pivot(b,"OpenLeafPage",Vector3(side*.205,.045,0.))
		p.rotation.z=side*.075
		F.pillow(p,"LayeredPageBlock",Vector3.ZERO,Vector3(.398,.048,.451),aged,5.)
		F.pillow(p,"BowedCreamTopLeaf",Vector3(0.,.026,0.),Vector3(.390,.021,.442),page,4.4)
		if side<0.:
			F.pillow(p,"OriginalPrintedCrescent",Vector3(-.040,.040,-.075),Vector3(.16,.006,.15),green,2.)
			F.pillow(p,"CrescentNegativeSpace",Vector3(-.005,.045,-.091),Vector3(.128,.006,.126),page,2.)
			F.pillow(p,"ThreeLittlePrintedPawPads",Vector3(-.03,.040,.062),Vector3(.053,.006,.041),ink,2.)
			for k in range(3):
				F.orb(p,"TinyPrintedToe",Vector3(-.071+.038*k,.045,.105-absf(k-1)*.006),Vector3(.025,.007,.021),ink)
		else:
			for k in range(4):
				F.board(p,"QuietTypesettingLine",Vector3(-.012,.041,-.100+.060*k),Vector3(.225-.022*k,.006,.011),ink)
	var bookmark:=F.pillow(b,"SmallWornRoseBookmark",Vector3(.008,.028,.270),Vector3(.044,.012,.082),F.mat("AF7772",0),3.)
	bookmark.rotation.x=-.24

func _reading_bench()->void:
	# Left reading nook fully beside the board rather than clipped at its top.
	var p:=_pivot("LowReadingBench",-3.96,-2.44,-.105)
	for x in [-.82,.82]:
		for z in [-.265,.265]:
			F.rod(p,"SplayedTurnedLeg",Vector3(x*1.06,.035,z*1.13),Vector3(x*.92,.51,z*.92),.055,oak,.085)
	F.board(p,"SoftRoundedOakApron",Vector3(0.,.51,0.),Vector3(1.97,.14,.80),oak)
	F.board(p,"GentlyRadiusedOakSeat",Vector3(0.,.625,0.),Vector3(2.20,.16,.89),pale_oak)
	var undyed:=F.mat("D5C7B1",0)
	var sage:=F.mat("8A9D86",0)
	F.pillow(p,"FlaxPadUnderThrow",Vector3(-.53,.746,.008),Vector3(.94,.19,.74),undyed,4.7)
	F.pillow(p,"FoldedSageThrow",Vector3(-.56,.852,-.065),Vector3(.80,.115,.57),sage,5.2)
	var drape:=F.pillow(p,"SoftTurnedThrowEdge",Vector3(-.55,.72,.345),Vector3(.70,.29,.16),sage,3.6)
	drape.rotation.x=-.22
	F.oval_seam(p,"LinenPadHandSewnPiping",Vector3(-.53,.76,.008),.447,.343,.011,F.mat("B9A891",4),4.2)
	_book(p,"ClosedOatJournal",Vector3(.53,.739,-.035),Vector3(.78,.076,.47),"B2A08B",-.12)
	_open_book(p,Vector3(.54,.786,.025))

func _rubber_plant()->void:
	var p:=_pivot("CeramicPottedIndoorPlant",3.78,-1.36,-.11)
	var clay:=F.mat("B98872",3)
	var rim:=F.mat("E3C8AD",3)
	var soil:=F.mat("705644",5)
	var stem:=F.mat("78876A",6)
	# A wheel-thrown pot with recessed real interior, rounded glaze rim and
	# a subtly irregular broad shape.
	F.lathe(p,"HandThrownStonewarePot",Vector3.ZERO,[
		Vector2(.001,.023),Vector2(.25,.023),Vector2(.30,.055),Vector2(.35,.18),Vector2(.37,.38),
		Vector2(.354,.53),Vector2(.345,.574),Vector2(.315,.588),Vector2(.300,.556),
		Vector2(.307,.45),Vector2(.26,.16),Vector2(.001,.12)
	],clay,58)
	F.oval_seam(p,"RolledSatinGlazeLip",Vector3(0.,.568,0.),.341,.341,.022,rim)
	F.lathe(p,"DarkPottingSoil",Vector3.ZERO,[Vector2(.001,.492),Vector2(.301,.49),Vector2(.304,.515),Vector2(.001,.521)],soil,48)
	# Broad oval leaves of unequal arch, direction, height and pitch.
	# They grow from separate branching stems, not a sphere of flat polygons.
	var greens=[F.mat("54715E",6),F.mat("6C8970",6),F.mat("7D9678",6)]
	var blooms=[
		[-.32,.60,.30,.52,.180,.12,-.07],
		[.74,.78,.42,.52,.16,.11,-.04],
		[1.58,.66,.31,.56,.17,.12,-.04],
		[2.48,.99,.30,.47,.16,.10,.07],
		[3.38,.74,.36,.49,.17,.12,-.03],
		[4.16,.92,.28,.53,.16,.18,.04],
		[5.10,.61,.26,.54,.17,.15,-.04],
		[5.89,.86,.31,.43,.15,.14,.04],
		[.17,1.10,.19,.36,.12,.12,.10]
	]
	for i in range(blooms.size()):
		var b:Array=blooms[i]
		var a:float=b[0]
		var forward:=Vector3(sin(a),0.,cos(a))
		var start:=Vector3(0.,float(b[1]),0.)+forward*float(b[2])
		var stempath:Array=[Vector3(.035*sin(a),.512,.035*cos(a)),Vector3(0.,lerpf(.512,start.y,.50),0.)+forward*float(b[2])*.28,start]
		F.tube(p,"CurvedLivingStem%02d"%i,stempath,.015-float(i%3)*.001,stem,8)
		var direction:=Vector3(forward.x,float(b[6]),forward.z)
		F.leaf(p,"OrganicOvalLeaf%02d"%i,start,direction,float(b[3]),float(b[4]),float(b[5]),false,greens[i%greens.size()])
		# Actual central vein slightly follows the arch, subtle not fluorescent.
		var path:Array=[]
		for j in range(9):
			var u:=float(j)/8.
			path.append(start+forward*float(b[3])*u+Vector3.UP*(float(b[5])*sin(PI*u*.92)+float(b[6])*u+.006))
		F.tube(p,"SoftLeafMidrib%02d"%i,path,.0065,stem,5)
	# A low ceramic saucer catches the real sunlight on its curved outside.
	F.lathe(p,"UnmatchedSmallDripSaucer",Vector3.ZERO,[Vector2(.001,.006),Vector2(.383,.006),Vector2(.405,.034),Vector2(.385,.069),Vector2(.353,.071),Vector2(.345,.043),Vector2(.001,.035)],rim,52)

func _mending_basket()->void:
	var p:=_pivot("RattanMendingBasket",-3.68,1.48,-.07)
	var wicker:=F.mat("B19A82",2)
	var rim:=F.mat("A1846B",4)
	F.lathe(p,"HandwovenRoundedRattanVessel",Vector3.ZERO,[
		Vector2(.001,.025),Vector2(.38,.025),Vector2(.43,.074),Vector2(.51,.23),Vector2(.56,.40),
		Vector2(.55,.47),Vector2(.51,.486),Vector2(.48,.45),Vector2(.46,.25),Vector2(.37,.10),Vector2(.001,.10)
	],wicker,58)
	F.oval_seam(p,"RolledRattanBasketLip",Vector3(0.,.462,0.),.533,.533,.038,rim)
	# Real alternating ring geometry under the quieter textile shader.
	for j in range(6):
		var u:=float(j)/5.
		var rad:=lerpf(.443,.546,u)
		var y:=lerpf(.115,.416,u)
		var path:Array=[]
		for k in range(57):
			var a:=TAU*float(k)/56.
			path.append(Vector3(rad*sin(a),y+.009*sin(a*12.+j*PI),rad*cos(a)))
		F.tube(p,"HandOverUnderWeave%02d"%j,path,.0125,rim,5)
	var folded:=F.pillow(p,"FoldedCreamMendingLinen",Vector3(-.16,.43,-.04),Vector3(.60,.22,.52),linen,4.6)
	folded.rotation.y=-.14
	var blue:=F.mat("849B9C",4)
	F.orb(p,"AQuietBallOfBlueYarn",Vector3(.20,.43,.12),Vector3(.43,.42,.42),blue)
	# A single small winding detail suggests its story without scattered toys.
	var thread:=F.mat("627F83",4)
	for i in range(5):
		var a:=float(i)*PI/5.
		var path:Array=[]
		for k in range(33):
			var t:=TAU*float(k)/32.
			path.append(Vector3(.20,.43,.12)+Vector3(cos(t)*.207,sin(t)*.207*cos(a),sin(t)*.207*sin(a)))
		F.tube(p,"VisibleYarnWrap%02d"%i,path,.0095,thread,5)

	# One continuous slack end follows the yarn over the rim, onto the
	# boards, and gently points toward the waiting area. It stops outside
	# all puzzle and waiting footprints, avoiding a false placement cue.
	var strand:Array=[
		Vector3(.22,.59,.15),Vector3(.36,.57,.22),Vector3(.47,.48,.33),
		Vector3(.53,.32,.43),Vector3(.57,.14,.50),Vector3(.60,.020,.59),
		Vector3(.73,.017,.72),Vector3(.91,.018,.84),Vector3(.98,.015,.98),
		Vector3(.94,.015,1.10),Vector3(.84,.015,1.11),Vector3(.79,.015,1.04),
		Vector3(.84,.015,.99),Vector3(.91,.014,1.00)
	]
	F.tube(p,"OneLooseWoolThreadTowardTheMat",strand,.0105,thread,7)
