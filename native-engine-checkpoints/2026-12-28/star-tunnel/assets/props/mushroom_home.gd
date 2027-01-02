extends Node3D
## A little terracotta observatory on a sculpted planetoid. The window is a
## genuine opening with two hinged frosted panes, not an opaque glow sticker.
const F=preload("res://assets/props/forms.gd")
const COTTAGE=preload("res://assets/props/cottage.gdshader")
var target:Node3D
var mother_anchor:Node3D
var pad:Node3D
var panes:Array[Node3D]=[]
var pane_material:StandardMaterial3D
var inner_material:StandardMaterial3D
var pad_lamps:Array[StandardMaterial3D]=[]
var window_light:OmniLight3D
var home_light:OmniLight3D
var mast_mat:StandardMaterial3D
var house_body:Node3D

func build()->void:
	_build_asteroid()
	house_body=F.pivot(self,"TerracottaHome",Vector3(-.9,.3,-.4))
	var porcelain:=ShaderMaterial.new();porcelain.shader=COTTAGE;porcelain.set_shader_parameter("tint",Color("DFCBB1"))
	var tile:=ShaderMaterial.new();tile.shader=COTTAGE;tile.set_shader_parameter("roof",true);tile.set_shader_parameter("tint",Color("B74C3A"))
	var terracotta:=F.mat("91493B",.66,.12)
	var copper:=F.mat("A07552",.47,.31)
	var cream:=F.mat("C6B499",.79)
	var stone:=F.mat("7E7B68",.84)
	var roof_rim:=F.mat("793E37",.63,.13)
	F.add(house_body,"WarmRoundWall",_perforated_wall(),porcelain)
	# Rounded foundation, a broad roof overhang and scalloped tiles.
	F.lathe(house_body,"MasonryFoundation",[Vector4(.0,1.34,1.34,0),Vector4(.045,1.43,1.43,0),Vector4(.115,1.39,1.39,0),Vector4(.20,1.33,1.33,0)],stone)
	F.lathe(house_body,"EavesBand",[Vector4(1.48,1.27,1.27,0),Vector4(1.52,1.44,1.44,0),Vector4(1.59,1.46,1.46,0),Vector4(1.62,1.44,1.44,0)],roof_rim)
	var cap:Array=[]
	for i in range(23):
		var a:=PI*.5*float(i)/22.
		var r:=1.45*cos(a)
		var y:=1.58+1.18*sin(a)
		cap.push_back(Vector4(y,maxf(.004,r),maxf(.004,r),0))
	F.lathe(house_body,"CopperClayDome",cap,tile,76)
	F.lathe(house_body,"RoofFinialBase",[Vector4(2.72,.15,.15,0),Vector4(2.76,.19,.19,0),Vector4(2.83,.13,.13,0),Vector4(2.88,.068,.068,0)],terracotta,32)
	F.tube(house_body,"Antenna",[Vector3(0,2.85,0),Vector3(0,3.18,0),Vector3(0,3.49,0)],[.027,.022,.013],copper,10)
	mast_mat=F.mat("FED298",.39,.1,.68)
	F.orb(house_body,"HomeBeacon",Vector3(0,3.52,0),Vector3(.14,.14,.14),mast_mat)
	_build_window(copper,cream)
	_build_door(copper,stone)
	_build_side_window(-1.47,copper)
	_build_side_window(1.54,copper)
	_build_yard()
	_build_pad()

func _radius(y:float)->float:
	return lerpf(1.33,1.24,clampf(y/1.52,0,1.))

func _perforated_wall()->ArrayMesh:
	const N:=112
	const M:=62
	var st:=SurfaceTool.new();st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in range(N):
		var a0:=TAU*float(i)/N;var a1:=TAU*float(i+1)/N
		var center_a:float=(a0+a1)*.5
		for j in range(M):
			var y0:=1.54*float(j)/M;var y1:=1.54*float(j+1)/M
			var yy:float=(y0+y1)*.5
			var dx:=wrapf(center_a-.25,-PI,PI)*1.29
			if Vector2(dx,yy-.95).length()<.455:continue
			var coord:Array[Vector2]=[Vector2(a0,y0),Vector2(a1,y0),Vector2(a1,y1),Vector2(a0,y1)]
			for k in [0,1,2,0,2,3]:
				var v:Vector2=coord[k]
				st.set_uv(Vector2(v.x/TAU,v.y/1.54))
				st.set_normal(Vector3(sin(v.x),.057,cos(v.x)).normalized())
				st.add_vertex(Vector3(sin(v.x)*_radius(v.y),v.y,cos(v.x)*_radius(v.y)))
	return st.commit()

func _half_disc(side:int)->ArrayMesh:
	var st:=SurfaceTool.new();st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in range(25):
		var a:=lerpf(-PI/2.,PI/2.,float(i)/25.);var b:=lerpf(-PI/2.,PI/2.,float(i+1)/25.)
		var p:=Vector3(cos(a)*.396*side,sin(a)*.396,0)
		var q:=Vector3(cos(b)*.396*side,sin(b)*.396,0)
		for v in [Vector3.ZERO,p,q]:
			st.set_uv(Vector2(v.x/.8+.5,v.y/.8+.5));st.set_normal(Vector3.BACK);st.add_vertex(v)
	return st.commit()

func _build_window(copper:Material,cream:Material)->void:
	var socket:=F.pivot(house_body,"OpenOculus",Vector3(.35,.95,1.31))
	socket.rotation.y=.25
	mother_anchor=F.pivot(socket,"MotherWindowAnchor")
	target=F.pivot(socket,"HomecomingWindow",Vector3(0,0,.13))
	var carved:=F.mat("6F523D",.65,.16)
	var rim:=F.mat("BA9061",.52,.39)
	# The opening through the wall remains available for a real head and hands.
	F.xy_ring(socket,"OculusStone",.46,.092,cream,.015)
	F.xy_ring(socket,"WarmBronzeRim",.424,.055,rim,.078)
	F.xy_ring(socket,"RecessWood",.408,.033,carved,-.056)
	for i in range(10):
		var a:=TAU*i/10.
		F.orb(socket,"RimRivet",Vector3(cos(a)*.465,sin(a)*.465,.101),Vector3(.035,.035,.025),copper)
	inner_material=F.mat("C88848",.78,0.,.31)
	var back:=F.cylinder(socket,"CozyRoomBehind",Vector3(0,0,-.39),.44,.035,inner_material,.44,40)
	back.rotation.x=PI/2.
	pane_material=F.mat("E3AE6B",.32,.10,.92)
	pane_material.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
	pane_material.albedo_color=Color(1.,.66,.31,.70)
	for s in [-1,1]:
		var hinge:=F.pivot(socket,"WindowHinge",Vector3(.39*s,0,.106))
		panes.append(hinge)
		var disc:=F.add(hinge,"FrostedAmberGlass",_half_disc(s),pane_material,Vector3(-.39*s,0,0))
		disc.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		F.tube(hinge,"WoodenMullion",[Vector3(-.39*s,-.392,.012),Vector3(-.39*s,.0,.012),Vector3(-.39*s,.392,.012)],[.016,.016,.016],carved,7)
		F.tube(hinge,"PaneUpperBar",[Vector3(-.40*s,.066,.009),Vector3(-.18*s,.067,.009),Vector3(-.009*s,.068,.009)],[.012,.012,.012],carved,7)
		F.orb(hinge,"BiscuitHandle",Vector3(-.334*s,-.019,.044),Vector3(.039,.046,.050),copper)
	window_light=F.lamp(socket,"FamiliarWindowLight",Vector3(0,0,.58),"FFC787",1.15,3.45)
	home_light=F.lamp(house_body,"SoftYardWarmth",Vector3(.1,.46,1.98),"FFAE6E",.40,2.75)

func _arch_poly()->PackedVector2Array:
	var a:=PackedVector2Array([Vector2(-.325,0),Vector2(.325,0),Vector2(.325,.72)])
	for i in range(1,13):
		var t:=PI*i/12.;a.push_back(Vector2(.325*cos(t),.72+.305*sin(t)))
	return a

func _build_door(copper:Material,stone:Material)->void:
	var socket:=F.pivot(house_body,"RoundedFrontDoor",Vector3(-.47,.13,1.295));socket.rotation.y=-.34
	var outline:=_arch_poly()
	var dark:=F.mat("68432F",.70,.0)
	var trim:=F.mat("9E6E43",.62,.12)
	var st:=SurfaceTool.new();st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in range(1,outline.size()-1):
		for v in [outline[0],outline[i],outline[i+1]]:
			st.set_normal(Vector3.BACK);st.set_uv(Vector2(v.x/.65+.5,v.y));st.add_vertex(Vector3(v.x,v.y,.016))
	F.add(socket,"CarvedArchDoor",st.commit(),dark)
	var path:Array=[];var r:Array=[]
	for v in outline:path.push_back(Vector3(v.x,v.y,.042));r.push_back(.055)
	path.push_back(Vector3(outline[0].x,outline[0].y,.042));r.push_back(.055)
	F.tube(socket,"DoorFrame",path,r,trim,10)
	for i in [-2,-1,0,1,2]:
		var x:=float(i)*.107;var top:=.72+.305*sqrt(maxf(0.,1.-pow(x/.325,2.)))
		F.tube(socket,"ShapedWoodSlat",[Vector3(x,.04,.031),Vector3(x,.46,.031),Vector3(x,top-.025,.031)],[.006,.007,.005],trim,6)
	F.orb(socket,"PocketKnob",Vector3(.212,.44,.072),Vector3(.083,.083,.074),copper)
	F.lathe(socket,"StoneStep",[Vector4(-.13,.43,.29,.22),Vector4(-.08,.43,.30,.22),Vector4(.006,.37,.27,.22)],stone,30)

func _build_side_window(angle:float,copper:Material)->void:
	var p:=F.pivot(house_body,"SleepingSideWindow",Vector3(sin(angle)*1.28,.91,cos(angle)*1.28))
	p.rotation.y=angle
	var brown:=F.mat("765744",.70,.16)
	var amber:=F.mat("DAAD80",.55,.05,.32)
	var m:=F.cylinder(p,"SmallHousePorthole",Vector3(0,0,.015),.20,.055,amber,.20,28);m.rotation.x=PI/2.
	F.xy_ring(p,"BrassPortholeRing",.22,.035,copper,.05)
	F.tube(p,"SmallWindowCross",[Vector3(0,-.185,.075),Vector3(0,.185,.075)],[.012,.012],brown,7)

func _build_asteroid()->void:
	var stone:=ShaderMaterial.new();stone.shader=preload("res://assets/props/asteroid-stone.gdshader")
	var rows:Array=[];var colors:Array=[]
	var levels:Array[Vector4]=[
		Vector4(-2.58,.50,.42,.03),Vector4(-2.39,2.12,1.59,-.08),Vector4(-2.09,3.70,2.81,-.11),Vector4(-1.62,4.91,3.52,.03),Vector4(-1.01,5.55,3.85,.08),
		Vector4(-.41,5.79,3.96,.08),Vector4(-.13,5.54,3.80,.01),Vector4(.075,4.93,3.47,-.02),Vector4(.115,3.58,2.61,-.08),Vector4(.138,1.90,1.57,-.08),Vector4(.14,.055,.055,-.08)
	]
	for j in range(levels.size()):
		var v:=levels[j];var a:=PackedVector3Array();var tint:=PackedColorArray()
		for i in range(44):
			var t:=TAU*i/44.
			var top:=smoothstep(7.,10.,float(j))
			var dent:=1.+(.054*sin(t*3.+j*.31)+.031*sin(t*7.+.5*j)+.022*cos(t*12.-j))* (1.-top)
			var rock_y:=v.x+(.075*sin(5.*t+j*.79)+.093*cos(3.*t-j*.52))*(1.-top)
			a.push_back(Vector3(.53+v.y*cos(t)*dent,rock_y,v.w+v.z*sin(t)*dent))
			var earth:=Color("344B48").lerp(Color("77766B"),clampf(float(j)/8.,0.,1.))
			tint.push_back(earth.srgb_to_linear()*(.89+.12*sin(t*5.+j*2.)))
		rows.push_back(a);colors.push_back(tint)
	# Flat crystalline side facets, smooth top terrace; color/vein texture flows continuously.
	var st:=SurfaceTool.new();st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for j in range(rows.size()-1):
		for i in range(44):
			var k:=(i+1)%44
			for ids in [[Vector2i(j,i),Vector2i(j+1,i),Vector2i(j+1,k)],[Vector2i(j,i),Vector2i(j+1,k),Vector2i(j,k)]]:
				var a:Vector3=rows[ids[0].x][ids[0].y]
				var b:Vector3=rows[ids[1].x][ids[1].y]
				var c:Vector3=rows[ids[2].x][ids[2].y]
				var mid:Vector3=(a+b+c)/3.
				var normal:Vector3=(b-a).cross(c-a).normalized()
				var outward:=Vector3(mid.x-.53,1.8 if j>=6 else (-.7 if j<2 else 0.),mid.z)
				if normal.dot(outward)<0.:normal=-normal
				if j>=7:normal=Vector3(normal.x*.38,maxf(.56,normal.y),normal.z*.38).normalized()
				for ix in ids:
					st.set_normal(normal)
					st.set_uv(Vector2(float(ix.y)/44.,float(ix.x)/maxf(1.,rows.size()-1)))
					st.add_vertex(rows[ix.x][ix.y])
	F.add(self,"LittlePlanetoid",st.commit(),stone)

func _build_yard()->void:
	var path_mat:=F.mat("77786C",.93)
	var pale:=F.mat("A3A18D",.81)
	for i in range(6):
		var f:=float(i)/5.
		var root:=F.pivot(self,"LittlePath",Vector3(-1.25+2.3*f,.176,1.08+.42*sin(f*PI)))
		root.rotation.y=.16*sin(i*2.1)
		F.lathe(root,"RoundedSteppingStone",[Vector4(0.,.18,.135,0),Vector4(.032,.235,.17,0),Vector4(.068,.19,.14,0),Vector4(.080,.055,.043,0)],pale if i%2==0 else path_mat,14)
	# A single little tiered evergreen beside the doorway, silhouette carved by curved profiles.
	var tree:=F.pivot(self,"LittlePine",Vector3(-3.25,.07,.45))
	var bark:=F.mat("6D5D47",.92)
	var needle:=F.mat("395F4A",.81)
	var tip:=F.mat("56826A",.82)
	F.lathe(tree,"PineTrunk",[Vector4(0.,.095,.09,0),Vector4(.67,.055,.051,0)],bark,15)
	for k in range(3):
		var y:=.35+.30*k;var r:=.48-.12*k
		var rings:Array=[]
		for j in range(7):
			var f:=float(j)/6.
			var a:=PackedVector3Array()
			for i in range(30):
				var p:=TAU*i/30.
				var RR:=r*(1.-f)*(.72+.27*cos(f*PI*.5))*(1.+.11*sin(p*5.+k))
				a.push_back(Vector3(cos(p)*RR,y+f*.74-.082*sin(p*5.+k)*(1.-f),sin(p)*RR*.88))
			rings.push_back(a)
		F.grid(tree,"CurvedNeedleTier%d"%k,rings,tip if k==2 else needle)
	# Three small moss stones outside the landing corridor.
	for i in range(5):
		var a:=TAU*i/5.+.29
		var root:=F.pivot(self,"QuietPebble",Vector3(-3.05+cos(a)*1.15,.07,2.0+sin(a)*.86))
		F.lathe(root,"Pebble",[Vector4(0.,.15,.12,0),Vector4(.09,.22,.17,0),Vector4(.18,.14,.12,0),Vector4(.19,.019,.018,0)],path_mat,14)

func _build_pad()->void:
	pad=F.pivot(self,"RealTouchdown",Vector3(3.08,.35,.65))
	var base:=F.mat("284C4E",.46,.54)
	var top:=ShaderMaterial.new(); top.shader=preload("res://assets/props/landing-deck.gdshader")
	var rim:=F.mat("D2B982",.62,.31)
	var inner:=F.mat("455E58",.77,.27)
	F.lathe(pad,"LandingPlatform",[Vector4(-.28,2.30,2.30,0),Vector4(-.225,2.45,2.45,0),Vector4(-.12,2.48,2.48,0),Vector4(-.035,2.44,2.44,0),Vector4(.0,2.31,2.31,0),Vector4(.0,.01,.01,0)],base,84)
	F.lathe(pad,"PadTop",[Vector4(.002,2.31,2.31,0),Vector4(.005,.002,.002,0)],top,96)
	var rings:=F.pivot(pad,"QuietGroundMarkers",Vector3(0,.013,0));rings.rotation.x=-PI/2.
	F.xy_ring(rings,"OchrePerimeter",2.27,.026,rim)
	F.xy_ring(rings,"LandingInset",1.96,.016,inner)
	F.xy_ring(rings,"SoftInnerCircle",.67,.012,rim)
	for i in range(12):
		var a:=TAU*i/12.
		var x:=cos(a)*2.23;var z:=sin(a)*2.23
		var m:=F.mat("8DECCF",.50,.13,.38);pad_lamps.append(m)
		F.lathe(pad,"ArrivalLamp%d"%i,[Vector4(.01,.065,.065,0),Vector4(.026,.087,.087,0),Vector4(.055,.080,.080,0),Vector4(.071,.060,.06,0)],m,18).position=Vector3(x,0,z)
		var stripe:=F.pivot(pad,"RadialTread",Vector3(x*.82,.017,z*.82))
		stripe.rotation.y=-a
		F.tube(stripe,"FloorGrip",[Vector3(-.10,0,0),Vector3(.11,0,0)],[.012,.012],inner,6)

func pose(t:float,mom:float,landed:float,night:float,reduced:bool)->void:
	var reveal:=smoothstep(.02,.85,clampf(mom,0.,1.))
	for i in range(panes.size()):
		var side:=1. if i==1 else -1.
		panes[i].rotation.y=side*deg_to_rad(104.)*reveal
	pane_material.emission_energy_multiplier=lerpf(.88,.46,reveal)*lerpf(1.,.86,night)
	inner_material.emission_energy_multiplier=.38+.36*reveal
	window_light.light_energy=(1.15+.65*reveal)*(1.-.12*night)
	home_light.light_energy=.38+.20*reveal
	mast_mat.emission_energy_multiplier=.64 if reduced else (.52+.19*sin(t*1.8))*(1.-.30*night)
	for i in range(pad_lamps.size()):
		var p:=1. if reduced else .66+.22*sin(t*1.35-.24*i)
		pad_lamps[i].emission_energy_multiplier=p*(.67+.24*landed)*(1.-.11*night)

