extends RefCounted
## One voluntary touch on the grey cat after the picturebook page opens.
## Relative to original J4 placement. No occupancy/logic edits, no accumulated
## visual offsets, no autoplay. Mathematically planned contact is a candidate:
## the actual native paw surface and joint audit, not this request, prove it.
const GRAY:=3
const DURATION:=1.42
const REST_PAD:=Vector3(.194549777,.044494455,-.172663167)
const ROOT_FINAL:=Vector3(-.040,0.,.005)
const YAW_FINAL:=deg_to_rad(4.)
# Reach across an open patch of blanket in the ordinary player view,
# not straight up underneath the chin. The wrist remains one intact paw.
const REACH:=Vector3(.065,0.,.156)
const PLANT_FROM:=.53
const PLANT_TO:=.86
func duration_s()->float:return DURATION

func _result(offset:Vector3,yaw:float,frame:Dictionary,done:bool,active:bool)->Dictionary:
	return {"offset":offset,"yaw":yaw,"frame":frame,"done":done,"active":active}
func sample(i:int,elapsed:float,final_xf:Transform3D,rug_y:float,reduced:bool,already_shifted:bool=false)->Dictionary:
	if i!=GRAY:return _result(Vector3.ZERO,0.,{},false,false)
	if already_shifted:return _result(ROOT_FINAL,YAW_FINAL,{},true,false)
	# elapsed<0 means no motion has been requested. A low-motion user does
	# not begin this gesture. If switched to reduced during an active one,
	# callers may choose the same quiet terminal pose without intermediate frames.
	if elapsed<0.:return _result(Vector3.ZERO,0.,{},false,false)
	if reduced or elapsed>=DURATION:return _result(ROOT_FINAL,YAW_FINAL,{},true,false)
	var t:=clampf(elapsed,0.,DURATION)
	var move:=smoothstep(PLANT_FROM,PLANT_TO,t)
	var offset:=ROOT_FINAL*move
	var yaw:=YAW_FINAL*move
	var end_xf:=Transform3D(Basis(Vector3.UP,YAW_FINAL)*final_xf.basis,final_xf.origin+ROOT_FINAL)
	var current:=Transform3D(Basis(Vector3.UP,yaw)*final_xf.basis,final_xf.origin+offset)
	var rest:Vector3=final_xf*REST_PAD
	var rest_end:Vector3=end_xf*REST_PAD
	var plant:Vector3=rest+REACH
	plant.y=rug_y+.005
	var target:Vector3
	var phase:="notice"
	if t<.355:
		# A curled paw rises first, then opens into the empty foreground.
		# Pause briefly in silhouette before lowering into the fabric.
		var reach:=smoothstep(.095,.31,t)
		target=rest+REACH*reach+Vector3.UP*.086*smoothstep(.055,.23,t)
		phase="notice" if t<.055 else "lift_reach"
	elif t<PLANT_FROM:
		var lifted:=rest+REACH+Vector3.UP*.086
		target=lifted.lerp(plant,smoothstep(.355,PLANT_FROM,t))
		phase="lower"
	elif t<=PLANT_TO:
		target=plant
		phase="support"
	else:
		# The feet do not snap back to an old world point: the unweighting
		# starts from the same fixed anchor and ends at the new settled root.
		var relax:=smoothstep(PLANT_TO,1.22,t)
		target=plant.lerp(rest_end,relax)+Vector3.UP*.020*sin(PI*relax)
		phase="follow" if t<1.13 else "soft_rest"
	var weight:=smoothstep(.025,.07,t)*(1.-smoothstep(1.22,1.30,t))
	var planted:=t>=PLANT_FROM and t<=PLANT_TO
	var swing:=smoothstep(.055,.185,t)*(1.-smoothstep(.32,PLANT_FROM,t))
	if t>PLANT_TO:swing=.25*smoothstep(.86,.96,t)*(1.-smoothstep(1.08,1.22,t))
	var roll:=deg_to_rad(-10.0)*smoothstep(.29,.61,t)*(1.-smoothstep(.86,1.19,t))
	var load:=smoothstep(.49,.63,t)*(1.-smoothstep(.84,1.00,t))
	var settle:=smoothstep(.85,1.04,t)*(1.-smoothstep(1.10,1.37,t))
	var frame:Dictionary={"elapsed":t,"progress":t/DURATION,"phase":phase,"swing":swing,"support_weight":weight,"support_mesh":"Low resting forepaw Paw pad","support_local_root":REST_PAD,"support_vertex_index":35,"stance_index":0,"limb":"front_near","anchor_world":target,"swing_delta_world":target-rest,"roll":roll,"load":load,"settle":settle,"reduced":false,"root_xform":current,"rug_y":rug_y,"planted":planted}
	return _result(offset,yaw,frame,false,true)
