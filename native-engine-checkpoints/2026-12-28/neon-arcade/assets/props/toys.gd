extends Node3D
## Plush reserve stock, face embroidery, and the three independent prize assets.
## The 14 roots are stable for the motion solver; foot origin is always y=0.
const F=preload("res://assets/props/forms.gd")
const PRIZES=["res://assets/cast/GiftStar.glb","res://assets/cast/GiftOcto.glb","res://assets/cast/GiftDino.glb"]
const DECK=[
	["star",Vector3(1.41,1.19,1.79),"F1BE45"],
	["octo",Vector3(1.79,1.19,1.41),"956FC5"],
	["dino",Vector3(.91,1.49,1.19),"65AF79"],
	["bunny",Vector3(1.79,1.19,1.81),"DA82A8"],
	["bear",Vector3(1.07,1.19,1.81),"6DA7CC"],
	["duck",Vector3(.71,1.19,1.39),"E7C65C"],
	["cat",Vector3(1.07,1.19,1.41),"ECD4B5"],
	["bear",Vector3(1.43,1.19,1.41),"CF8B68"],
	["bunny",Vector3(.71,1.19,1.01),"E8D7BC"],
	["cat",Vector3(1.07,1.19,1.01),"D990BA"],
	["duck",Vector3(1.43,1.19,1.01),"E9C35C"],
	["bunny",Vector3(1.79,1.19,1.01),"6FAFD0"],
	["bear",Vector3(1.61,1.47,1.19),"E5B969"],
	["cat",Vector3(1.27,1.48,1.17),"859BCC"]]
const YAW=[0.,0.,0.,.13,-.12,.22,-.14,.08,-.11,.21,-.20,.17,-.04,.12]
var roots:Array[Node3D]=[]
var specs:Array[Dictionary]=[]
var original_assets:=PackedByteArray()
var face_dark:ShaderMaterial
var face_highlight:ShaderMaterial
var blush:ShaderMaterial
var muzzle:ShaderMaterial
var thread:ShaderMaterial

func build()->void:
	face_dark=F.mat("3E2937",3);face_highlight=F.mat("F9E9D9",3)
	blush=F.mat("DC9A9F",2);muzzle=F.mat("F2DFCB",2);thread=F.mat("795868",2)
	for i in range(DECK.size()):
		var data:Array=DECK[i];var kind:String=data[0]
		var p:=F.pivot(self,"Toy%02d_%s"%[i,kind],data[1]);p.rotation.y=YAW[i]
		p.set_meta("deck_index",i);p.set_meta("kind",kind)
		var loaded:=false
		if i<3:loaded=_load_prize(p,PRIZES[i])
		original_assets.append(1 if loaded else 0)
		if not loaded:
			# Temporary genuine primitive geometry, kept only until the
			# independent authored prize assets are ready. Final QA rejects
			# this fallback for all three requested plush gifts.
			if i<3:_placeholder_prize(p,kind,data[2])
			elif kind=="duck":_duck(p,data[2])
			elif i==12:
				# A small honey bear on an upper heap: retain the exact original
				# deck root while leaving safe overhead passage for the octopus.
				var mini_bear:=F.pivot(p,"SmallUpperHoneyBear")
				_animal(mini_bear,kind,data[2]);mini_bear.scale=Vector3.ONE*.64
			else:_animal(p,kind,data[2])
		roots.append(p)
		var bounds:=_local_bounds(p)
		var y:=.20
		for n in p.find_children("*","Node3D",true,false):
			if str(n.name).to_lower().contains("gripcenter"):
				y=p.to_local(n.global_position).y;break
		specs.append({"index":i,"kind":kind,"pos":data[1],"yaw":YAW[i],"radius":maxf(bounds.size.x,bounds.size.z)*.5,"height":bounds.size.y,"half_extents":bounds.size*.5,"grip_y":y,"grip_radius":maxf(bounds.size.x,bounds.size.z)*.35,"bounds":bounds,"authored_prize":loaded})

func _load_prize(parent:Node3D,path:String)->bool:
	var node:Node3D=null
	if ResourceLoader.exists(path):
		var packed:=load(path) as PackedScene
		if packed!=null:node=packed.instantiate() as Node3D
	if node==null:
		var document:=GLTFDocument.new()
		var state:=GLTFState.new()
		state.handle_binary_image=GLTFState.HANDLE_BINARY_EMBED_AS_UNCOMPRESSED
		if document.append_from_file(path,state)==OK:node=document.generate_scene(state) as Node3D
	if node==null:return false
	parent.add_child(node);node.position=Vector3.ZERO;node.rotation=Vector3.ZERO
	return not node.find_children("*","MeshInstance3D",true,false).is_empty()

func _local_bounds(parent:Node3D)->AABB:
	var any:=false;var out:=AABB()
	for m:MeshInstance3D in parent.find_children("*","MeshInstance3D",true,false):
		if m.mesh==null:continue
		var box:=m.mesh.get_aabb();var basis:Transform3D=parent.global_transform.affine_inverse()*m.global_transform
		for i in range(8):
			var v:=basis*box.get_endpoint(i)
			out=out.expand(v) if any else AABB(v,Vector3.ZERO);any=true
	return out

func _eyes(parent:Node3D,y:float,z:float,wide:float=.051,radius:float=.013)->void:
	for s in [-1.,1.]:
		F.orb(parent,"InsetEmbroideredEye",Vector3(s*wide,y,z),Vector3(radius*1.72,radius*2.12,radius*.66),face_dark)
		F.orb(parent,"EyeTinyThreadGlint",Vector3(s*wide+.004,y+.006,z+.005),Vector3(radius*.57,radius*.56,radius*.23),face_highlight)
		F.orb(parent,"BlushEmbroidery",Vector3(s*(wide+.037),y-.030,z-.009),Vector3(.037,.019,.010),blush)

func _mouth(parent:Node3D,at:Vector3,scale_:float=1.)->void:
	var pts:Array=[]
	for v in [Vector2(-.023,.007),Vector2(-.017,-.002),Vector2(-.009,-.010),Vector2(0,-.012),Vector2(.009,-.010),Vector2(.018,-.003),Vector2(.023,.007)]:
		pts.append(at+Vector3(v.x,v.y,0.)*scale_)
	F.tube(parent,"HandEmbroideredSmile",pts,.0037*scale_,thread,6)

func _animal(p:Node3D,kind:String,hex:String)->void:
	var main:=F.mat(hex,2);var seam:=F.mat(hex,2)
	var bunny:=kind=="bunny";var cat:=kind=="cat"
	# Compact soft toy bodies fit the actual 36cm stock spacing. The joins
	# intentionally overlap under the plush skin, not exposed robot spheres.
	F.orb(p,"StuffedBeanBody",Vector3(0,.120,-.011),Vector3(.213,.235,.205),main)
	F.orb(p,"SoftBellyPatch",Vector3(0,.124,.067),Vector3(.137,.143,.054),muzzle)
	F.orb(p,"PlushRoundHead",Vector3(0,.248,.003),Vector3(.240,.191,.210),main)
	F.orb(p,"SoftSnoutPatch",Vector3(0,.220,.088),Vector3(.102,.058,.056),muzzle)
	for s in [-1.,1.]:
		var foot:=F.orb(p,"RoundedSeamedFoot",Vector3(s*.067,.041,.056),Vector3(.105,.082,.125),main);foot.rotation.y=s*.16
		F.orb(p,"StitchedFootPad",Vector3(s*.067,.032,.114),Vector3(.074,.051,.016),muzzle)
		var arm:=F.orb(p,"SoftRoundedArm",Vector3(s*.101,.137,.016),Vector3(.083,.122,.092),main);arm.rotation.z=s*.28
		if bunny:
			var ear:=F.orb(p,"TallSoftRabbitEar",Vector3(s*.058,.327,-.007),Vector3(.072,.141,.052),main);ear.rotation.z=-s*.18
			var inset:=F.orb(p,"RabbitEarFeltLining",Vector3(s*.061,.334,.016),Vector3(.040,.098,.018),blush);inset.rotation.z=-s*.18
		elif cat:
			var earshape:=CylinderMesh.new();earshape.top_radius=.002;earshape.bottom_radius=.051;earshape.height=.093;earshape.radial_segments=6
			var ear:=F.add(p,"TriangularSoftCatEar",earshape,main,Vector3(s*.079,.329,-.005));ear.scale.z=.67;ear.rotation.z=-s*.25
			var small:=CylinderMesh.new();small.top_radius=.001;small.bottom_radius=.030;small.height=.065;small.radial_segments=5
			var lining:=F.add(p,"CatEarPinkLining",small,blush,Vector3(s*.081,.332,.023));lining.scale.z=.34;lining.rotation.z=-s*.25
		else:
			F.orb(p,"SmallRoundBearEar",Vector3(s*.089,.323,.002),Vector3(.083,.079,.049),main)
			F.orb(p,"BearEarFeltLining",Vector3(s*.089,.325,.026),Vector3(.045,.042,.016),muzzle)
	_eyes(p,.27,.105,.051,.015)
	F.orb(p,"TinyButtonNose",Vector3(0,.231,.116),Vector3(.028,.018,.016),face_dark)
	_mouth(p,Vector3(0,.212,.115),.64)
	# One delicate wool seam along the back, and tiny hand-stitch at chest.
	var back:Array=[]
	for i in range(17):
		var a:=PI*i/16.;back.append(Vector3(0,.124+cos(a)*.101,-.015-sin(a)*.102))
	F.tube(p,"FineBackSewnSeam",back,.0028,seam,5)
	F.pivot(p,"GripCenter",Vector3(0,.184,0))
	F.pivot(p,"GrabTop",Vector3(0,.398 if bunny else (.38 if cat else .365),0))

func _duck(p:Node3D,hex:String)->void:
	var main:=F.mat(hex,2);var orange:=F.mat("DE9255",3)
	F.orb(p,"SoftDuckBody",Vector3(0,.104,-.018),Vector3(.245,.208,.265),main)
	F.orb(p,"StuffedDuckHead",Vector3(0,.248,.020),Vector3(.216,.196,.207),main)
	F.orb(p,"FeltDuckBill",Vector3(0,.235,.129),Vector3(.117,.041,.082),orange)
	for s in [-1.,1.]:
		F.orb(p,"DuckFluffyWing",Vector3(s*.105,.112,-.005),Vector3(.071,.095,.173),main)
		F.orb(p,"LittleDuckFoot",Vector3(s*.061,.025,.063),Vector3(.093,.050,.102),orange)
	_eyes(p,.274,.116,.043,.014)
	F.pivot(p,"GripCenter",Vector3(0,.176,0))
	F.pivot(p,"GrabTop",Vector3(0,.346,0))

func _placeholder_prize(p:Node3D,kind:String,hex:String)->void:
	var main:=F.mat(hex,2)
	if kind=="star":
		F.star(p,"StandInPuffyStar",Vector3(0,.190,0),.188,.17,main)
		_eyes(p,.212,.076,.046,.014);_mouth(p,Vector3(0,.168,.09),.65)
	elif kind=="octo":
		F.orb(p,"StandInOctopus",Vector3(0,.215,0),Vector3(.325,.320,.325),main)
		for i in range(8):
			var a:=TAU*i/8.;F.orb(p,"StandInRoundedTentacle",Vector3(cos(a)*.125,.060,sin(a)*.125),Vector3(.087,.12,.087),main)
		_eyes(p,.215,.151,.052,.017);_mouth(p,Vector3(0,.175,.163),.78)
	else:
		F.orb(p,"StandInDinosaurBody",Vector3(0,.122,-.025),Vector3(.225,.245,.225),main)
		F.orb(p,"StandInDinosaurHead",Vector3(0,.290,.025),Vector3(.223,.195,.215),main)
		F.orb(p,"StandInDinosaurSnout",Vector3(0,.245,.123),Vector3(.139,.093,.086),main)
		F.orb(p,"StandInDinosaurTail",Vector3(0,.077,-.143),Vector3(.100,.100,.129),main)
		_eyes(p,.300,.122,.051,.014)
	F.pivot(p,"GripCenter",Vector3(0,.22,0));F.pivot(p,"GrabTop",Vector3(0,.39,0))
