extends Node3D
## Real playground facilities. Pose accepts authoritative angles from motion/director.
const Play=preload("res://assets/props/playground.gd")
const Toys=preload("res://assets/props/toys.gd")
const ParkCorner=preload("res://assets/props/corner.gd")
var seats:Array[Node3D]=[]
var seat_mounts:Array[Node3D]=[]
var seat_targets:Array[Node3D]=[]
var slide_curve:Curve3D
var horse_pivot:Node3D
var horse_mount:Node3D
var horse_target:Node3D
var teddy:Node3D
var teddy_target:Node3D
var teddy_home:Node3D
var heap:Node3D
var heap_target:Node3D
var lamp_target:Node3D
var _playground:Play
var _toys:Toys
var _corner:ParkCorner

func _ready()->void:
	_playground=Play.new();add_child(_playground);_playground.name="PlayableEquipment";_playground.build()
	seats=_playground.seats;seat_mounts=_playground.seat_mounts;seat_targets=_playground.seat_targets;slide_curve=_playground.slide_curve
	_toys=Toys.new();add_child(_toys);_toys.name="HorseAndGift";_toys.build()
	horse_pivot=_toys.horse_pivot;horse_mount=_toys.horse_mount;horse_target=_toys.horse_target
	teddy=_toys.teddy;teddy_target=_toys.teddy_target;teddy_home=_toys.teddy_home
	_corner=ParkCorner.new();add_child(_corner);_corner.name="RoverSandAndHeart";_corner.build()
	heap=_corner.heap;heap_target=_corner.heap_target;lamp_target=_corner.lamp_target
	reset()

func animate(t:float,angles:Vector2,horse_angle:float,heap_amount:float,glow:float,reduced:bool=false)->void:
	_playground.pose(angles)
	_toys.rock_pose(horse_angle)
	_corner.pose(t,heap_amount,glow,reduced)

func slide_at(u:float)->Vector3:return _playground.slide_at(u)
func slide_tangent(u:float)->Vector3:return _playground.slide_tangent(u)
func reset()->void:
	_toys.reset_gift()
	animate(0.,Vector2.ZERO,0.,0.,0.,true)

