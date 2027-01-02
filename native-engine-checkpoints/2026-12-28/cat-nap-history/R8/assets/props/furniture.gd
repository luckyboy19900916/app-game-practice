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

func _reading_bench()->void:
	var p:=_pivot("LowReadingBench",-.40,-4.43,.045)
	# Soft rounded oak bench, not an oversized block competing with cats.
	for x in [-1.00,1.00]:
		for z in [-.29,.29]:
			F.rod(p,"SplayedTurnedLeg",Vector3(x*1.05,.035,z*1.13),Vector3(x*.92,.54,z*.92),.058,oak,.092)
	F.board(p,"SoftRoundedOakApron",Vector3(0.,.54,0.),Vector3(2.36,.15,.86),oak)
	F.board(p,"GentlyRadiusedOakSeat",Vector3(0.,.66,0.),Vector3(2.62,.17,1.00),pale_oak)
	# Folded flax throw, a single muted sage accent knit layer, with actual
	# rounded volume and the fabric lip folding over the front seat.
	var undyed:=F.mat("D7C9B2",0)
	var sage:=F.mat("8A9C83",0)
	F.pillow(p,"FlaxPadUnderThrow",Vector3(-.52,.775,0.),Vector3(1.30,.21,.80),undyed,4.7)
	F.pillow(p,"FoldedSageThrow",Vector3(-.58,.901,-.055),Vector3(1.03,.135,.67),sage,5.2)
	var drape:=F.pillow(p,"SoftTurnedThrowEdge",Vector3(-.56,.75,.38),Vector3(.89,.38,.17),sage,3.6)
	drape.rotation.x=-.20
	F.oval_seam(p,"LinenPadHandSewnPiping",Vector3(-.52,.80,0.),.615,.366,.012,F.mat("BBAA94",4),4.2)
	_book(p,"OatClothJournal",Vector3(.61,.791,-.04),Vector3(.57,.094,.40),"AAA18C",-.13)
	_book(p,"DustyBluePoetryVolume",Vector3(.65,.885,-.015),Vector3(.50,.080,.36),"82958F",.16)

func _rubber_plant()->void:
	var p:=_pivot("CeramicPottedIndoorPlant",3.72,-2.60,-.11)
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
	var p:=_pivot("RattanMendingBasket",-3.68,1.31,-.12)
	var wicker:=F.mat("B89D78",2)
	var rim:=F.mat("AA8562",4)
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
