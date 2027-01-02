extends Node3D
# Lacquered wooden mailboxes, brass wing flags and the letter's arcing flight.
var road
var state
var boxes:Array=[]
var flags:Array=[]
var glints:Array=[]
var parcels:Array=[]
var t:=0.
var cache:Dictionary={}
var pulse:=0.
var rand:=RandomNumberGenerator.new()
const RED="#c33529"
const GOLD="#efad31"
const INK="#183f47"
const EGGSHELL="#fff3c7"

func piece(parent:Node,mesh:Mesh,pos:Vector3,scale3:Vector3,c:String,glow:=0.)->MeshInstance3D:
	var n:=MeshInstance3D.new()
	parent.add_child(n)
	n.mesh=mesh
	n.position=pos
	n.scale=scale3
	var key:=c+str(glow)
	if not cache.has(key):
		var mat:=StandardMaterial3D.new()
		mat.albedo_color=Color(c)
		mat.roughness=.57
		if glow>0.:
			mat.emission_enabled=true
			mat.emission=Color(c)
			mat.emission_energy_multiplier=glow
		cache[key]=mat
	n.material_override=cache[key]
	return n

var cube:=BoxMesh.new()
var oval:=SphereMesh.new()
var stem:=CylinderMesh.new()
func bar(parent:Node,a:Vector3,b:Vector3,r:float,c:String):
	var n:=piece(parent,cube,(a+b)*.5,Vector3(r,a.distance_to(b),r),c)
	n.quaternion=Quaternion(Vector3.UP,(b-a).normalized())
	return n

func letter(parent:Node,at:Vector3,sz:float):
	var n:=Node3D.new()
	parent.add_child(n)
	n.position=at
	n.scale=Vector3.ONE*sz
	piece(n,cube,Vector3.ZERO,Vector3(.56,.36,.049),EGGSHELL,.24)
	for sign_i in [-1.,1.]:
		bar(n,Vector3(sign_i*.275,.16,.028),Vector3(0,-.04,.028),.018,RED)
		bar(n,Vector3(sign_i*.26,-.16,.028),Vector3(sign_i*.104,.016,.028),.013,GOLD)
	piece(n,oval,Vector3(0,-.035,.046),Vector3(.096,.096,.03),RED)
	return n

func build(path,sim):
	road=path
	state=sim
	rand.seed=15319
	stem.height=1.
	stem.radial_segments=14
	oval.radial_segments=12
	oval.rings=6
	for i in state.COUNT:
		var side:float=state.SIDE[i]
		var s:float=state.STOPS[i]
		var box:=Node3D.new()
		add_child(box)
		box.position=road.point(s,2.37*side)
		box.rotation.y=-side*.34
		var loc:=Vector3(0.,1.22,0.)
		piece(box,cube,Vector3(0,.42,0),Vector3(.144,1.13,.144),"#643621")
		piece(box,cube,Vector3(0,.092,0),Vector3(.27,.24,.27),INK)
		piece(box,cube,loc,Vector3(.54,.54,.44),RED)
		piece(box,cube,loc+Vector3(0,-.24,0),Vector3(.62,.068,.5),INK)
		piece(box,cube,loc+Vector3(0,.255,0),Vector3(.63,.07,.5),GOLD)
		piece(box,cube,loc+Vector3(0,.327,0),Vector3(.60,.09,.49),RED)
		piece(box,cube,loc+Vector3(0,.125,.225),Vector3(.385,.071,.018),INK)
		letter(box,loc+Vector3(0,-.082,.227),.52)
		var arm:=Node3D.new()
		box.add_child(arm)
		arm.position=loc+Vector3(.30*side,-.03,0)
		piece(arm,cube,Vector3(0,.42,0),Vector3(.042,.88,.042),GOLD)
		piece(arm,cube,Vector3(.17*side,.77,0),Vector3(.34,.182,.068),RED)
		flags.append(arm)
		var marker:=Node3D.new()
		box.add_child(marker)
		marker.position=Vector3(0,2.12,0)
		letter(marker,Vector3.ZERO,1.15)
		for j in [-1.,1.]:
			for k in 3:
				bar(marker,Vector3(j*.32,.096-k*.085,0),Vector3(j*(.68-.09*k),.21-k*.119,0),.069,GOLD)
		# Old brass studs mark the useful delivery threshold at the verge.
		for n in 3:
			var a:Vector3=road.point(s-4.0-n*.36,side*2.09)
			var b:Vector3=road.point(s-4.19-n*.36,side*1.67)
			bar(self,a+Vector3.UP*.016,b+Vector3.UP*.016,.036,EGGSHELL)
		glints.append(marker)
		boxes.append(box)

func deliver(i:int,origin:Vector3):
	var envelope=letter(self,origin,.69)
	var end:Vector3=boxes[i].position+Vector3(0,1.39,.18)
	parcels.append({"node":envelope,"a":origin,"b":end,"u":0.})
	glints[i].visible=false

func update_scene(dt:float):
	t+=dt
	for i in boxes.size():
		var d:float=state.STOPS[i]-state.s
		boxes[i].visible=d> -22. and d<100.
		if not boxes[i].visible:continue
		var mark=glints[i]
		mark.visible=state.stamps[i]==0 and d<44.
		mark.position.y=2.20+sin(3.4*t+i)*.11
		mark.rotation.y=sin(2.*t+i)*.34+state.SIDE[i]*.18
		var size:=.88+.3*smoothstep(8.,28.,d)
		mark.scale=Vector3.ONE*size
		var target:float=PI*.54 if state.stamps[i]>0 else 0.
		flags[i].rotation.x=lerpf(flags[i].rotation.x,target,1.-exp(-12.*dt))
	for a in parcels.duplicate():
		a.u+=dt/.41
		var u:float=minf(1.,a.u)
		a.node.position=a.a.lerp(a.b,u)+Vector3.UP*sin(u*PI)*1.40
		a.node.scale=Vector3.ONE*(.84-.49*u)
		a.node.rotation=Vector3(u*PI*1.99,0.,sin(u*TAU)*.63)
		if u>=1.:
			a.node.queue_free()
			parcels.erase(a)

func clear_all():
	for p in parcels:p.node.queue_free()
	parcels.clear()
