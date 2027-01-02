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

func _window_throw(parent:Node3D)->void:
	# Real continuous lofted fabric, visible top folds wrapping around the
	# rounded window-seat front with a hanging lower end. Unlike a stack of
	# pillows, this is one authored surface with folded volume and seam.
	var paths:Array[Vector2]=[
		Vector2(-.72,1.027),Vector2(-.40,1.032),Vector2(-.10,1.029),Vector2(.23,1.022),
		Vector2(.56,1.019),Vector2(.80,1.011),Vector2(.99,.948),Vector2(1.11,.805),
		Vector2(1.145,.565),Vector2(1.135,.335),Vector2(1.092,.215)
	]
	var rows:=33
	var cols:=19
	var width:=.90
	var center_z:=.76
	var vs:=PackedVector3Array()
	var ns:=PackedVector3Array()
	var uv:=PackedVector2Array()
	var ids:=PackedInt32Array()
	for i in range(rows):
		var v:=float(i)/float(rows-1)
		var a:=v*float(paths.size()-1)
		var k:=mini(floori(a),paths.size()-2)
		var u0:=a-float(k)
		var p:Vector2=paths[k].lerp(paths[k+1],u0)
		for j in range(cols):
			var u:=float(j)/float(cols-1)
			var s:=u*2.-1.
			var fold:=sin(u*TAU*2.15+.32*cos(v*PI))*lerpf(.013,.037,smoothstep(.44,.92,v))
			var taper:=1.-.085*smoothstep(.60,1.,v)
			var x:=p.x+fold*smoothstep(.52,1.,v)
			var y:=p.y+fold*(1.-.68*smoothstep(.48,1.,v))
			var z:=center_z+s*width*.5*taper+.032*sin(v*PI*1.7)*sin(u*PI)
			if v>.82:y+=.018*sin(u*TAU*1.4)*smoothstep(.82,1.,v)
			vs.append(Vector3(x,y,z))
			ns.append(Vector3.UP)
			uv.append(Vector2(u,v))
	for i in range(rows):
		for j in range(cols):
			var along:=vs[mini(i+1,rows-1)*cols+j]-vs[maxi(i-1,0)*cols+j]
			var across:=vs[i*cols+mini(j+1,cols-1)]-vs[i*cols+maxi(j-1,0)]
			var n:=across.cross(along).normalized()
			ns[i*cols+j]=n
	for i in range(rows-1):
		for j in range(cols-1):
			var a:=i*cols+j
			var b:=a+cols
			ids.append_array(PackedInt32Array([a,b,a+1,a+1,b,b+1]))
	var data:Array=[]
	data.resize(Mesh.ARRAY_MAX)
	data[Mesh.ARRAY_VERTEX]=vs
	data[Mesh.ARRAY_NORMAL]=ns
	data[Mesh.ARRAY_TEX_UV]=uv
	data[Mesh.ARRAY_INDEX]=ids
	var mesh:=ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,data)
	F.add(parent,"SingleContinuousBlueGreenWindowThrow",mesh,F.mat("829996",9))
	var hem:=F.mat("758F88",4)
	for j in [0,cols-1]:
		var edge:Array=[]
		for i in range(rows):edge.append(vs[i*cols+j])
		F.tube(parent,"WovenThrowLongBoundEdge",edge,.009,hem,6)
	var last:Array=[]
	for j in range(cols):last.append(vs[(rows-1)*cols+j])
	F.tube(parent,"WovenThrowEndHem",last,.010,hem,6)

func _reading_bench()->void:
	# Built-in seat touching the actual left window wainscot (x=-5.35).
	# It is architecturally one corner: cool painted joinery, warm wood sill,
	# sage cushion, real draped knitting throw and original open book.
	var p:=_pivot("IntegratedWindowSeat",-4.2812,-1.84,0.)
	p.scale=Vector3(.88,1.,.87)
	var paint:=F.mat("839084",10)
	var inset:=F.mat("969E91",10)
	var seat_oak:=F.mat("B29572",1)
	var cushion:=F.mat("A8ADA1",0)
	var cream:=F.mat("D9C9B1",0)
	F.board(p,"BuiltInWindowSeatPlinth",Vector3(0.,.067,0.),Vector3(1.97,.134,3.13),paint)
	F.board(p,"PaintedWindowSeatStorageBody",Vector3(0.,.370,0.),Vector3(1.91,.60,3.06),paint)
	# Two coherent below-seat panel faces, restrained metal handles.
	for z in [-.747,.747]:
		F.board(p,"WindowSeatInsetFlatShakerPanel",Vector3(.963,.377,z),Vector3(.060,.442,1.34),inset)
		F.rod(p,"SmallRoundedAgedBrassPull",Vector3(1.008,.50,z-.095),Vector3(1.008,.50,z+.095),.023,F.mat("B39768",3))
	F.board(p,"WarmContinuousWindowSeatOakCap",Vector3(0.,.715,0.),Vector3(2.02,.15,3.17),seat_oak)
	F.pillow(p,"SoftSageWindowSeatCushion",Vector3(-.12,.869,-.03),Vector3(1.68,.210,2.91),cushion,5.0)
	F.oval_seam(p,"CushionGentlyStitchedWelt",Vector3(-.12,.89,-.03),.798,1.393,.014,F.mat("84968B",4),4.7)
	# A small lumbar pillow resting in the corner, no towering furniture.
	var pillow:=F.pillow(p,"NaturalLinenLumbarPillow",Vector3(-.49,1.003,-.96),Vector3(.67,.27,1.00),cream,3.9)
	pillow.rotation.y=.08
	F.oval_seam(p,"LinenPillowBoundHem",Vector3(-.49,1.00,-.96),.312,.465,.012,F.mat("BEAA91",4),3.8)
	# Original book on the seat and the cloth is logically the knitting
	# carried from the basket immediately below it, rather than random props.
	_book(p,"OatClothJournal",Vector3(.32,.977,-.46),Vector3(.77,.07,.45),"A89983",-.12)
	_open_book(p,Vector3(.36,1.017,-.43))
	_window_throw(p)

func _rubber_plant()->void:
	var p:=_pivot("CeramicPottedIndoorPlant",4.53,-1.23,0.)
	p.position.y=.18
	F.board(p,"BuiltInLowPaintedPlantLedge",Vector3(.37,-.10,0.),Vector3(1.31,.18,1.50),F.mat("929D90",10))
	F.board(p,"WarmOakPlantLedgeCap",Vector3(.37,-.016,0.),Vector3(1.36,.06,1.55),F.mat("B39775",1))
	var clay:=F.mat("95A598",3)
	var rim:=F.mat("C8C4A8",3)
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
	var greens=[F.mat("4F6B59",6),F.mat("64856E",6),F.mat("789678",6)]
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
	var p:=_pivot("RattanMendingBasket",-3.90,.54,-.025)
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
	var blue:=F.mat("7D9894",4)
	F.orb(p,"AQuietBallOfBlueYarn",Vector3(.20,.43,.12),Vector3(.43,.42,.42),blue)
	# A single small winding detail suggests its story without scattered toys.
	var thread:=F.mat("708D87",4)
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



