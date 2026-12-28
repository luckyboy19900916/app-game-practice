extends Node3D
## Native arcade machine geometry. No paid play and no hidden state machine.
## The world-space motion solver owns real toy poses and every finger angle.
const Cabinet=preload("res://assets/props/cabinet.gd")
const Mechanism=preload("res://assets/props/claw.gd")
const Stock=preload("res://assets/props/toys.gd")
var cabinet:Node3D
var mechanism:Node3D
var stock:Node3D
var toy_roots:Array[Node3D]=[]
var toy_specs:Array[Dictionary]=[]
var claw:Node3D
var head_anchor:Node3D
var claw_tip:Node3D
var fingers:Array[Node3D]=[]
var finger_tips:Array[Node3D]=[]
var button_target:Node3D
var outlet:Node3D
var hole_anchor:Node3D
var chute_curve:Curve3D
var box_anchor:Node3D
var shelter:Node3D

func _ready()->void:
	cabinet=Cabinet.new();cabinet.name="HollowPrizeCabinet";add_child(cabinet);cabinet.build()
	mechanism=Mechanism.new();mechanism.name="MechanicalCrane";add_child(mechanism);mechanism.build()
	stock=Stock.new();stock.name="FourteenPrizeStock";add_child(stock);stock.build()
	toy_roots=stock.roots;toy_specs=stock.specs
	claw=mechanism.claw;head_anchor=mechanism.head_anchor;claw_tip=mechanism.claw_tip
	fingers=mechanism.fingers;finger_tips=mechanism.finger_tips
	button_target=cabinet.button_target;outlet=cabinet.outlet;hole_anchor=cabinet.hole_anchor;chute_curve=cabinet.chute_curve
	box_anchor=cabinet.box_anchor;shelter=cabinet.shelter

func apply_motion(motion)->void:
	mechanism.pose(motion.claw_position,motion.finger_angles,motion.claw_yaw)
	for i in range(mini(toy_roots.size(),motion.toy_positions.size())):
		if i<motion.toy_taken.size() and motion.toy_taken[i]!=0:continue
		var toy:=toy_roots[i]
		if toy.get_parent()!=stock:toy.reparent(stock,true)
		toy.global_position=motion.toy_positions[i]
		toy.global_rotation=motion.toy_rotations[i]
		toy.scale=Vector3.ONE
		toy.visible=motion.toy_visible[i]!=0
	var v:Vector2=motion.velocity
	cabinet.console_stick.rotation=Vector3(clampf(v.y*.20,-.33,.33),0.,clampf(-v.x*.20,-.33,.33))
	# The finger angles and coordinate evidence remain exact; these control
	# surfaces only echo the physical motor's present velocity, not fake motion.
	cabinet.button_cap.position.y=1.142 if str(motion.state) in ["go","align"] else 1.155

func set_shelter(value:float)->void:
	cabinet.set_shelter(value)

func set_gift_pose(index:int,world:Vector3,rotation_:Vector3,shown:bool=true)->void:
	if index<0 or index>=toy_roots.size():return
	var node:=toy_roots[index];node.global_position=world;node.global_rotation=rotation_;node.visible=shown
