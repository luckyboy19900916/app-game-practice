extends RefCounted
## Independent post-puzzle visual pose sampler. Coordinates are WORLD
## offsets from the already-shifted authoritative puzzle home. Never
## changes mask, logical root, game state, input, or shared shift.
const FINAL={
	"nest":[Vector3(-.875,0.,1.35),Vector3(-.25,0.,-.425),Vector3(-.60,0.,.10),Vector3(-.95,0.,-.30),Vector3(.075,0.,.675)],
	"crescent":[Vector3(-.325,0.,.55),Vector3(-.60,0.,-.45),Vector3(-.675,0.,.10),Vector3(-.90,0.,-.35),Vector3(-.025,0.,-.475)],
	"diagonal_first":[Vector3(-.775,0.,1.125),Vector3(-.675,0.,-.525),Vector3(-.625,0.,.15),Vector3(-.875,0.,.325),Vector3(-.625,0.,-.70)],
	"diagonal_kit_facing":[Vector3(-.805,0.,1.015),Vector3(-.675,0.,-.525),Vector3(-.625,0.,.15),Vector3(-.81,0.,.43),Vector3(-.65,0.,-.68)],
	"diagonal_kit_middle":[Vector3(-.805,0.,1.015),Vector3(-.675,0.,-.525),Vector3(-.625,0.,.15),Vector3(-.835,0.,.39),Vector3(-.60,0.,-.63)]}
const YAW={"nest":[72.,-15.,-20.,-22.,24.],"crescent":[21.,-40.,42.,-6.,-20.],"diagonal_first":[-35.,28.,-32.,24.,26.],"diagonal_kit_facing":[-35.,28.,-32.,24.,-136.],"diagonal_kit_middle":[-35.,28.,-32.,24.,-95.]}
# Selected middle-angle J4: outward room-making, kitten turns while
# apart, black takes its arc, and both approach without flying upward.
# Absolute XY in this table mean world X/Z (then subtract shifted home);
# the third value is relative root yaw in degrees.
const ROUTE_TIME=[0.,.22,.46,.66,.85,1.]
const SHIFTED_HOME=[Vector2(2.,0.),Vector2(1.,-.5),Vector2(-.5,1.),Vector2(-.5,-1.),Vector2(1.,1.5)]
const MIDDLE_ROUTE=[
	[Vector3(2.,0.,0.),Vector3(2.25,.235,0.),Vector3(2.,.52,-10.),Vector3(1.60,.89,-25.),Vector3(1.37,1.17,-35.),Vector3(1.195,1.015,-35.)],
	[Vector3(1.,-.5,0.),Vector3(.90,-.845,0.),Vector3(.625,-1.055,20.),Vector3(.375,-1.025,28.),Vector3(.36,-.96,28.),Vector3(.325,-1.025,28.)],
	[Vector3(-.5,1.,0.),Vector3(-.89,1.025,-8.),Vector3(-1.125,1.10,-26.),Vector3(-1.125,1.15,-32.),Vector3(-1.125,1.15,-32.),Vector3(-1.125,1.15,-32.)],
	[Vector3(-.5,-1.,0.),Vector3(-.915,-1.25,0.),Vector3(-1.125,-1.08,12.),Vector3(-1.28,-.745,20.),Vector3(-1.385,-.645,24.),Vector3(-1.335,-.610,24.)],
	[Vector3(1.,1.5,0.),Vector3(.905,1.935,0.),Vector3(.525,2.025,-42.),Vector3(.10,1.58,-80.),Vector3(.10,1.08,-95.),Vector3(.40,.87,-95.)]]
func _middle_sample(i:int,p:float,reduced:bool)->Dictionary:
	var j:=0
	while j<ROUTE_TIME.size()-2 and p>ROUTE_TIME[j+1]:j+=1
	var local:=clampf((p-float(ROUTE_TIME[j]))/(float(ROUTE_TIME[j+1])-float(ROUTE_TIME[j])),0.,1.)
	var u:=smoothstep(0.,1.,local)
	var a:Vector3=MIDDLE_ROUTE[i][j];var b:Vector3=MIDDLE_ROUTE[i][j+1]
	var pos:=a.lerp(b,u);var origin:Vector2=SHIFTED_HOME[i]
	var activity:=clampf(Vector2(b.x-a.x,b.y-a.y).length()/.23+absf(b.z-a.z)/100.,0.,1.)
	var pulse:=0. if reduced else sin(TAU*(2.6*p+.17*float(i)))*sin(PI*p)*activity
	return {"offset":Vector3(pos.x-origin.x,0.,pos.y-origin.y),"yaw":deg_to_rad(pos.z),"step":pulse}
func sample_pose(i:int,progress:float,reduced:bool,layout:String="nest")->Dictionary:
	if i<0 or i>=5:return {"offset":Vector3.ZERO,"yaw":0.,"step":0.}
	var key:="diagonal_kit_middle" if layout=="diagonal" else layout
	if not FINAL.has(key):key="diagonal_kit_middle"
	var p:=clampf(progress,0.,1.)
	if p<=0.:return {"offset":Vector3.ZERO,"yaw":0.,"step":0.}
	if p>=1. or reduced:return {"offset":FINAL[key][i],"yaw":deg_to_rad(YAW[key][i]),"step":0.}
	if key=="diagonal_kit_middle":return _middle_sample(i,p,reduced)
	# Historical composition IDs are stationary comparison plates; only
	# the selected diagonal route is a production animated movement.
	return {"offset":Vector3.ZERO,"yaw":0.,"step":0.}