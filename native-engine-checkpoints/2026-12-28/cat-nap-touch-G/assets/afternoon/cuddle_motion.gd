extends RefCounted
const StancePlan=preload("res://assets/grounded/stance_plan.gd")
const SHARED_SHIFT:=Vector3(.5,0.,.9)
const GROUND_Y:=.05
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
	[Vector3(2.,0.,0.),Vector3(2.12,.235,0.),Vector3(1.95,.52,-10.),Vector3(1.55,.86,-25.),Vector3(1.36,1.06,-35.),Vector3(1.195,1.015,-35.)],
	[Vector3(1.,-.5,0.),Vector3(.90,-.845,0.),Vector3(.625,-1.055,20.),Vector3(.375,-1.025,28.),Vector3(.36,-.96,28.),Vector3(.325,-1.025,28.)],
	[Vector3(-.5,1.,0.),Vector3(-.89,1.025,-8.),Vector3(-1.125,1.10,-26.),Vector3(-1.125,1.15,-32.),Vector3(-1.125,1.15,-32.),Vector3(-1.125,1.15,-32.)],
	[Vector3(-.5,-1.,0.),Vector3(-.915,-1.25,0.),Vector3(-1.125,-1.08,12.),Vector3(-1.28,-.745,20.),Vector3(-1.385,-.645,24.),Vector3(-1.335,-.610,24.)],
	[Vector3(1.,1.5,0.),Vector3(.80,1.66,-7.),Vector3(.40,1.58,-38.),Vector3(.16,1.28,-75.),Vector3(.23,1.02,-95.),Vector3(.40,.87,-95.)]]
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
## Root motion is still the user's five solved logical homes plus the
## common shared drift. This only samples the same world visual root,
## so an anchor can be fixed in world space and never writes a root.
func duration_s()->float:return 2.35
func _world_visual(i:int,p:float,layout:String)->Transform3D:
	var d:Dictionary=sample_pose(i,p,false,layout)
	var h:Vector2=SHIFTED_HOME[i]
	var root:=Vector3(h.x,GROUND_Y,h.y)+Vector3(d.offset)+SHARED_SHIFT*(smoothstep(0.,1.,p)-1.)
	return Transform3D(Basis(Vector3.UP,float(d.yaw)),root)
func sample_grounded(i:int,progress:float,reduced:bool,layout:String="diagonal")->Dictionary:
	var p:=clampf(progress,0.,1.)
	if reduced or p<=0. or p>=1. or not StancePlan.STANCES.has(i) or layout not in ["diagonal","diagonal_kit_middle"]:return {}
	var r:Dictionary={"active":true,"progress":p,"roll":StancePlan.roll_at(i,p),"phase":"roll" if p<.80 else "settle","support_weight":0.,"load":0.,"planted":false,"stance_index":-1,"settle":smoothstep(.80,1.,p),"support_mesh":"","support_name":"","rug_y":GROUND_Y}
	var idx:int=StancePlan.active_stance(i,p)
	if idx<0:
		# The tiny supine kitten's original short forelimb cannot be
		# honestly planted by stretching 24cm downward. It reaches toward
		# the partner while the earlier real near hind-pad supports the
		# small side nudge. No anchor/plant is issued for this gesture.
		if i==4 and p>=.55 and p<=.84:
			r["phase"]="reach_neighbor"
			r["intent_limb"]="front_left"
			r["intent_weight"]=smoothstep(.55,.66,p)*(1.-smoothstep(.74,.84,p))
			r["intent_target_local_root"]=Vector3(-.246469,.317400,.203068)
			r["planted"]=false
		return r
	var s:Dictionary=StancePlan.STANCES[i][idx]
	var weight:float=StancePlan.envelope(s,p)
	var phase:String=StancePlan.phase_at(s,p)
	# A single deterministic world anchor derived once from the actual
	# midpoint root, estimated rolled support projection, and measured rug.
	# It is invariant over the whole reach/plant/follow interval.
	var mid:float=(float(s.plant)+float(s.leave))*.5
	var t:Transform3D=_world_visual(i,mid,layout);var near:Vector2=s.near
	var anchor:Vector3=t*Vector3(near.x,0.,near.y);anchor.y=GROUND_Y+(.005 if i==0 else .002)
	var world_root:Transform3D=_world_visual(i,p,layout)
	var local:Vector3=world_root.affine_inverse()*anchor
	r.merge({"phase":phase,"phase_progress":StancePlan.phase_progress(s,p),"support_weight":weight,"load":weight,"planted":phase=="plant","stance_index":idx,
		"support_mesh":s.mesh,"support_name":s.mesh,"support_limb":s.limb,"support_vertex_index":s.vertex,
		"support_local_root":s.rest,"support_world":anchor,"anchor_world":anchor,"target_local_root":local,"offset_local":local-Vector3(s.rest),
		"front_left_world":anchor if s.limb=="front_left" else Vector3.ZERO,"hind_left_world":anchor if s.limb=="hind_left" else Vector3.ZERO,
		"plant_start":s.plant,"plant_end":s.leave},true)
	return r