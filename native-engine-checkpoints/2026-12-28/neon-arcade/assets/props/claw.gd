extends Node3D
## True three-finger articulation. Motion owns each finger's local angle;
## these nodes are the actual physical meshes and attachment/contact points.
const F=preload("res://assets/props/forms.gd")
const RAIL:=2.52
const CENTRE:=Vector3(1.25,2.16,1.45)
var claw:Node3D
var head_anchor:Node3D
var claw_tip:Node3D
var fingers:Array[Node3D]=[]
var finger_tips:Array[Node3D]=[]
var truck:Node3D
var beam:Node3D
var cable:MeshInstance3D
var traced_cable:MeshInstance3D

func build()->void:
	var chrome:=F.mat("CED2DE",1)
	var gantry:=F.mat("594C73",0)
	var rubber:=F.mat("AD6C88",3)
	var pink:=F.mat("E56C9C",0)
	var seal:=F.mat("342A45",3)
	beam=F.pivot(self,"ActualMovingZRail",Vector3(CENTRE.x,RAIL,1.45))
	F.soft_box(beam,"BrushedAluminiumMovingBar",Vector3(0,.034,0),Vector3(.066,.057,1.235),.012,chrome)
	for z in [-.59,.59]:
		F.soft_box(beam,"ActualRailEndBearing",Vector3(0,0,z),Vector3(.14,.093,.12),.016,gantry)
		F.cylinder(beam,"RailBearingAxle",Vector3(0,-.010,z),.037,.090,chrome)
	truck=F.pivot(self,"MovingCarriage",Vector3(CENTRE.x,RAIL,CENTRE.z))
	F.soft_box(truck,"MotorHousing",Vector3(0,-.021,0),Vector3(.255,.074,.244),.037,gantry)
	F.soft_box(truck,"PinkCarriageTrim",Vector3(0,-.057,0),Vector3(.248,.017,.224),.026,pink)
	for x in [-.089,.089]:
		for z in [-.074,.074]:
			F.orb(truck,"GuidedRoller",Vector3(x,.026,z),Vector3(.052,.053,.053),chrome)
	F.cylinder(truck,"CableExitBushing",Vector3(0,-.050,0),.048,.026,chrome)
	var g:=CylinderMesh.new();g.bottom_radius=.011;g.top_radius=.011;g.height=1.;g.radial_segments=12
	cable=F.add(self,"RealTensionCable",g,seal)
	# A thin second steel strand makes the cable read as braided at close view.
	var strand:=CylinderMesh.new();strand.bottom_radius=.004;strand.top_radius=.004;strand.height=1.;strand.radial_segments=8
	traced_cable=F.add(self,"CableSteelHighlight",strand,chrome)
	claw=F.pivot(self,"ActualClawPalm",CENTRE)
	head_anchor=F.pivot(claw,"ClawHeadCenter")
	F.orb(claw,"PinkRoundedPalmHousing",Vector3.ZERO,Vector3(.170,.143,.170),pink)
	F.cylinder(claw,"UpperSuspensionSwivel",Vector3(0,.061,0),.043,.065,chrome)
	F.cylinder(claw,"LowerJointPlate",Vector3(0,-.052,0),.065,.027,chrome)
	claw_tip=F.pivot(claw,"ActualMeanTipPlane",Vector3(0,-.39,0))
	for i in range(3):
		var turn:=F.pivot(claw,"RadialFingerAssembly%d"%i);turn.rotation.y=float(i)*TAU/3.+.5
		var p:=F.pivot(turn,"ActualHinge%d"%i,Vector3(.05,-.03,0));fingers.append(p)
		# These finger meshes follow the actual mechanic's pivot angle exactly.
		F.rod(p,"SteelUpperLink",Vector3.ZERO,Vector3(.15,-.14,0),.024,chrome,.022)
		F.orb(p,"RoundedElbowJoint",Vector3(.15,-.14,0),Vector3(.059,.059,.056),chrome)
		F.rod(p,"SteelMiddleLink",Vector3(.15,-.14,0),Vector3(.13,-.30,0),.022,chrome,.019)
		F.rod(p,"CurvedTaperedFingerEnd",Vector3(.13,-.30,0),Vector3(.06,-.36,0),.018,chrome,.015)
		var tip:=F.pivot(p,"ContactPadCenter%d"%i,Vector3(.055,-.365,0));finger_tips.append(tip)
		F.orb(tip,"SoftPinkContactPad",Vector3.ZERO,Vector3(.052,.052,.050),rubber)
		# Real hinge caps and detail rivet, avoiding gratuitous bright clutter.
		var pin:=F.cylinder(p,"LivingHingePin",Vector3(0,0,0),.028,.054,chrome);pin.rotation.x=PI/2.
		var rivet:=F.cylinder(p,"ElbowRivet",Vector3(.15,-.14,.030),.014,.012,gantry);rivet.rotation.x=PI/2.
	pose(CENTRE,PackedFloat32Array([.42,.42,.42]))

func pose(world:Vector3,angles:PackedFloat32Array,yaw:float=0.)->void:
	claw.global_position=world
	claw.global_rotation=Vector3(0.,yaw,0.)
	# The swivel takes the solver's actual safe yaw; contact is valid through a
	# true transform chain rather than a fictitious animated mesh.
	truck.global_position=Vector3(world.x,RAIL,world.z)
	beam.global_position=Vector3(world.x,RAIL,1.45)
	var cable_start:=Vector3(world.x,RAIL-.063,world.z)
	var cable_end:=world+Vector3.UP*.094
	var length:=maxf(.004,cable_start.y-cable_end.y)
	cable.position=(cable_start+cable_end)*.5
	cable.scale=Vector3(1.,length,1.)
	traced_cable.position=cable.position+Vector3(.008,0.,.003)
	traced_cable.scale=Vector3(1.,length,1.)
	for i in range(3):
		fingers[i].rotation.z=angles[i] if i<angles.size() else .42
	var sum:=Vector3.ZERO
	for t in finger_tips:sum+=claw.to_local(t.global_position)
	claw_tip.position=Vector3(0,sum.y/3.,0)
