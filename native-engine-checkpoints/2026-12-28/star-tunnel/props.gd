extends Node3D
## Independent original story props. Motion remains authoritative for all collection.
const Gate=preload("res://assets/props/flower_gate.gd")
const Sweet=preload("res://assets/props/sugar_star.gd")
const House=preload("res://assets/props/mushroom_home.gd")
const SWEET_POS:Array[Vector3]=[Vector3(-2.4,1.6,-82.),Vector3(2.6,-1.0,-98.),Vector3(.2,2.6,-114.)]
const SWEET_HEX:Array[String]=["FFD04E","EA669F","65DDF3"]
var gate_target:Node3D
var stars:Array[Node3D]=[]
var house_target:Node3D
var pad:Node3D
var mother_anchor:Node3D
var _gate:Gate
var _home:House
var _sweets:Array[Sweet]=[]

func _ready()->void:
	_gate=Gate.new();add_child(_gate);_gate.name="FlowerAirlock";_gate.position=Vector3(0,0,-57)
	_gate.build();gate_target=_gate.target
	for i in range(3):
		var candy:=Sweet.new();add_child(candy);candy.name="StarCandy%d"%i
		candy.position=SWEET_POS[i];candy.build(i,SWEET_HEX[i]);_sweets.push_back(candy);stars.push_back(candy)
	_home=House.new();add_child(_home);_home.name="LittleHome";_home.position=Vector3(0,-2.6,-262);_home.build()
	house_target=_home.target;pad=_home.pad;mother_anchor=_home.mother_anchor
	reset()

func animate(t:float,gate_open:float,collected:PackedByteArray,mom:float,landed:float,night:float,reduced:bool=false)->void:
	_gate.pose(t,gate_open,reduced)
	for i in range(_sweets.size()):_sweets[i].pose(t,i<collected.size() and collected[i]>0,reduced)
	_home.pose(t,clampf(mom,0.,1.),clampf(landed,0.,1.),clampf(night,0.,1.),reduced)

func reset()->void:
	_gate.pose(0.,0.,true)
	for candy in _sweets:candy.reset()
	_home.pose(0.,0.,0.,0.,true)

