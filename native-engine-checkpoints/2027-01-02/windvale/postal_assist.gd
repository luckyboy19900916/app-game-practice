extends RefCounted
# Optional rider assistance. This returns handlebar, pedalling and brake inputs.
# It cannot deliver letters, teleport the rider or change the selected contract.
const Survey=preload("res://postal_survey.gd")
static func course(g,st:float,forward_sign:float)->float:
	var fork:int=g.road.branch
	if not fork:fork=-1 if g.lane<-.08 else 1
	var x:float=g.road.center_x(st)+fork*g.road.widening(st)
	var side:=0.
	for id in g.route_ids:
		var spot:Vector2=Survey.BAYS[id]
		if absf(spot.x-st)>=14.:continue
		if not g.long_trip:
			if id in [0,3] and forward_sign>.0:continue
			if id not in [0,3] and forward_sign<.0:continue
		side+=spot.y*(1.-smoothstep(.0,14.,absf(st-spot.x)))
	if absf(g.s-Survey.BAYS[g.goal_id()].x)<14. and g.delivery_t<0.:
		var bay:Vector2=Survey.BAYS[g.goal_id()]
		side=bay.y*(1.-smoothstep(.0,14.,absf(st-bay.x)))
	return x+side
static func guide(g)->Vector3:
	if g.turning or g.unlocked:return Vector3(.0,.0,1.)
	var sign27:=1. if cos(g.yaw)>=.0 else -1.
	var lead:float=1.64+g.speed*.277
	var ahead:float=g.s+lead*sign27
	var tx:=course(g,ahead,sign27)
	var error:=angle_difference(g.yaw,atan2(tx-g.world_x,lead*sign27))
	var max_turn:float=minf(.63,atan(g.BASE*g.BITE/maxf(2.,g.speed*g.speed)))
	var angle:=atan(2.*g.BASE*sin(error)/lead)
	var steer:=clampf(angle/max_turn,-1.,1.)
	var until:float=(Survey.BAYS[g.goal_id()].x-g.s)*sign27
	var v:=8.45
	if g.delivery_t<0.:
		if until<=.06 or (g.gap()<2.22 and until<.85):v=.0
		else:v=minf(8.45,sqrt(maxf(.0,(until+.08)*6.64)))
		if until<4.:v=minf(v,3.46)
	elif not g.long_trip and g.next==3:v=.0
	if absf(error)>.41:v=minf(v,4.3)
	if v<=.1:return Vector3(steer,.0,1.)
	var power:=clampf(.44*(v-g.speed)+.19+.16*g.inclination,.0,1.)
	var brake:=clampf(.42*(g.speed-v),.0,1.)
	return Vector3(steer,power,brake)
