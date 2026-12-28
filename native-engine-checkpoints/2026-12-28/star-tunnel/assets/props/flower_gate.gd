extends Node3D
## Six real solid leaves, opening on outer tangent hinges like a mechanical flower.
const F=preload("res://assets/props/forms.gd")
const FACEMAT=preload("res://assets/props/petal-panel.gdshader")
const HINGE:=7.52
const OPEN_ANGLE:=deg_to_rad(102.0)
var target:Node3D
var leaves:Array[Node3D]=[]
var panels:Array[ShaderMaterial]=[]
var switch_visual:Node3D
var switch_core:StandardMaterial3D
var indicator:StandardMaterial3D
var ring_light:OmniLight3D
var opening:float=0.

func build()->void:
	var bronze:=F.mat("627E70",.43,.57)
	var casing:=F.mat("173F42",.56,.52)
	var lip:=F.mat("A3C2B0",.40,.52)
	var gasket:=F.mat("0E3034",.77,.05)
	var brass:=F.mat("BE9960",.45,.49)
	indicator=F.mat("C2E8C9",.38,.09,.48)
	F.xy_ring(self,"DeepBezel",7.52,.31,casing,.0)
	F.xy_ring(self,"RecessGasket",7.19,.09,gasket,.235)
	F.xy_ring(self,"BeveledFaceLip",7.48,.097,bronze,.28)
	F.xy_ring(self,"BronzeThread",7.68,.044,brass,.18)
	F.xy_ring(self,"BackBezel",7.51,.11,lip,-.29)
	for k in range(6):
		var a:=TAU*(float(k)+.5)/6.0
		var seat:=F.pivot(self,"LeafSeat%d"%k,Vector3(cos(a)*HINGE,sin(a)*HINGE,0))
		seat.rotation.z=a
		# Two fixed hinge journals and a rolling pin, tangent to the portal.
		var path:Array=[Vector3(-.04,-1.04,-.06),Vector3(-.04,-.80,-.06),Vector3(-.04,.80,-.06),Vector3(-.04,1.04,-.06)]
		F.tube(seat,"TangentialPivot",path,[.17,.21,.21,.17],bronze,14)
		for side in [-1.,1.]:
			var j:=F.cylinder(seat,"HingeCollar",Vector3(-.04,.83*side,-.06),.25,.17,brass, .23,20)
			j.rotation.x=0.0
			var jewel:=F.orb(seat,"HingeIndicator",Vector3(.05,.49*side,.28),Vector3(.135,.135,.070),indicator)
			jewel.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		var leaf:=F.pivot(seat,"OpeningPetal%d"%k)
		leaves.append(leaf)
		var material:=ShaderMaterial.new();material.shader=FACEMAT
		material.set_shader_parameter("base_color",Color("679990") if k%2==0 else Color("729E93"))
		panels.append(material)
		F.add(leaf,"ShapedEnamelPetal",_leaf_shell(1.),material)
		var inner_path:Array=[]
		for j in range(7):
			var u:=.36+.35*float(j)/6.
			inner_path.push_back(_section(u,.50,.15))
		var sizes:Array=[]
		for j in range(inner_path.size()):sizes.push_back(.016+.006*sin(float(j)*PI/6.))
		F.tube(leaf,"EtchedCenterRib",inner_path,sizes,bronze,8)
		# Thin structural coupling just inside the outer shoe; it moves with its leaf.
		F.tube(leaf,"Linkage",[Vector3(-.82,-.34,-.165),Vector3(-.51,-.34,-.23),Vector3(-.16,-.34,-.23),Vector3(-.02,-.34,-.13)],[.074,.073,.073,.064],lip,10)
		F.tube(leaf,"Linkage",[Vector3(-.82,.34,-.165),Vector3(-.51,.34,-.23),Vector3(-.16,.34,-.23),Vector3(-.02,.34,-.13)],[.074,.073,.073,.064],lip,10)
	target=F.pivot(self,"OpenTheFlower",Vector3(0,0,.32))
	switch_visual=F.pivot(target,"WelcomeLight")
	switch_core=F.mat("91E5DC",.31,.13,1.16)
	var milk:=F.mat("A8DDD0",.37,.16,.18)
	var rim:=F.mat("4B837B",.40,.62)
	var button:=F.cylinder(switch_visual,"DoorControl",Vector3(0,0,-.02),.56,.24,rim,.55,40)
	button.rotation.x=PI/2.
	F.xy_ring(switch_visual,"WarmGasket",.48,.043,brass,.12)
	F.xy_ring(switch_visual,"RingStatus",.41,.028,switch_core,.145)
	F.orb(switch_visual,"OpalSwitch",Vector3(0,0,.126),Vector3(.68,.68,.185),milk)
	F.orb(switch_visual,"TinyLight",Vector3(0,0,.199),Vector3(.27,.27,.058),switch_core)
	for k in range(6):
		var a:=TAU*k/6.
		F.orb(switch_visual,"ButtonPearl",Vector3(cos(a)*.32,sin(a)*.32,.224),Vector3(.055,.055,.021),switch_core)
	ring_light=F.lamp(switch_visual,"GuidingDoorLight",Vector3(0,0,1.),"A2ECE0",2.,4.2)

func _section(r:float,v:float,z:float)->Vector3:
	var rr:=lerpf(.215,7.44,r)
	var width:=PI/6.-lerpf(.065,.010,smoothstep(.04,.35,r))
	var a:float=(2.*v-1.)*width
	# Rounded chamfer near the outer shoe; a real gap remains between closed sectors.
	var bevel:=.15*pow(absf(2.*v-1.),7.)*smoothstep(.83,1.,r)
	rr-=bevel
	return Vector3(cos(a)*rr-HINGE,sin(a)*rr,z)

func _leaf_shell(dummy:float)->ArrayMesh:
	const N:=16
	const M:=18
	var st:=SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for side in [-1,1]:
		st.set_smooth_group(-1)
		for j in range(M):
			for k in range(N):
				var u0:=float(j)/M;var u1:=float(j+1)/M
				var v0:=float(k)/N;var v1:=float(k+1)/N
				var z:float=.12*float(side)
				var profile:Array[Vector2]=[Vector2(u0,v0),Vector2(u1,v0),Vector2(u1,v1),Vector2(u0,v1)]
				for i in ([0,2,1,0,3,2] if side==1 else [0,1,2,0,2,3]):
					var uv:Vector2=profile[i]
					var depth:float=z+.065*sin(uv.x*PI)*side*(.7+.3*cos((uv.y-.5)*PI))
					st.set_normal(Vector3(0,0,side));st.set_uv(uv);st.add_vertex(_section(uv.x,uv.y,depth))
	# Four edges join back to front, sharing UVs. These are solid moving door leaves.
	for edge in range(4):
		var count:=M if edge<2 else N
		for j in range(count):
			var f0:=float(j)/count;var f1:=float(j+1)/count
			var u0:=Vector2(f0,float(edge)) if edge<2 else Vector2(float(edge-2),f0)
			var u1:=Vector2(f1,float(edge)) if edge<2 else Vector2(float(edge-2),f1)
			var points:Array[Vector3]=[_section(u0.x,u0.y,.12),_section(u1.x,u1.y,.12),_section(u1.x,u1.y,-.12),_section(u0.x,u0.y,-.12)]
			var normal:Vector3=(points[1]-points[0]).cross(Vector3.FORWARD).normalized()
			for k in [0,1,2,0,2,3]:
				st.set_normal(normal);st.set_uv(u0 if k in [0,3] else u1);st.add_vertex(points[k])
	return st.commit()

func pose(t:float,value:float,reduced:bool)->void:
	opening=clampf(value,0.,1.)
	for i in range(leaves.size()):
		# Sequential arrival, same fully open state. True hinge motion, not scale vanishing.
		var p:=clampf((opening-.018*i)/(1.-.018*i),0.,1.)
		var turn:=smoothstep(0.,1.,p)
		leaves[i].rotation.y=-OPEN_ANGLE*turn
		panels[i].set_shader_parameter("progress",turn)
	var fade:=1.-smoothstep(.05,.30,opening)
	switch_visual.scale=Vector3.ONE*maxf(.001,fade)
	switch_visual.visible=fade>.012
	var pulse:=1. if reduced else 1.+.14*sin(t*3.2)
	switch_core.emission_energy_multiplier=fade*(1.14+.22*pulse)
	ring_light.light_energy=fade*2.0*pulse
	indicator.emission_energy_multiplier=.37+1.30*smoothstep(.45,1.,opening)

func aperture_radius()->float:
	# Minimum XY radial projection of the six moving leaf tips. Housing limits opening.
	var minimum:=7.12
	for node in leaves:
		for r in [0.,.5,1.]:
			for v in [0.,.5,1.]:
				var at:=node.to_global(_section(r,v,.14))
				var local:=to_local(at)
				minimum=minf(minimum,Vector2(local.x,local.y).length())
	return minimum

