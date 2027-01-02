extends RefCounted
# QA only. Pure pursuit, with a look-ahead and an on/off key threshold.
const Survey=preload("res://postal_survey.gd")
var branch:=1
var late:=false
var early:=false
var rang:=false
var last_mark:=-1
func aim(g,at:float,dir:float)->float:
	var x:float=g.road.center_x(at)+g.road.widening(at)*branch
	var reach:int=4 if dir>0 and not g.long_trip else 6
	for i in range(0 if dir>0 else 4,reach):
		var b:Vector2=Survey.BAYS[g.route_ids[i]]
		if absf(b.x-at)>14.:continue
		x+=b.y*(1.-smoothstep(0.,14.,absf(b.x-at)))
	return x
func predict(g)->Array:
	if g.mode!=1 or g.unlocked:return [0,0,0,0,0]
	var dir:float=-1. if g.next>=4 and not g.long_trip else 1.
	if g.turning:return [0,0,0,0,0]
	if dir<0. and g.turn_total==0:return [0,0,0,0,1]
	var id:int=g.goal_id()
	var close:float=g.gap()
	var d:float=(Survey.BAYS[id].x-g.s)*dir
	var speed:float=g.speed
	var up:=2.02+.29*speed
	var ahead:float=g.s+up*dir
	var tx:=aim(g,ahead,dir)
	var goal:=atan2(tx-g.world_x,up*dir)
	var err:=angle_difference(g.yaw,goal)
	var steer:=signi(int(signf(err))) if absf(err)>.035 else 0
	var go:=1
	var brake:=0
	var v:=10.08
	if g.s<24.:v=8.41
	if g.s>247. and g.s<284.:v=8.45
	var mail:=0
	if g.delivery_t>=.0:v=3.31 if g.next==3 and dir>0 and not g.long_trip else 7.
	else:
		v=minf(v,sqrt(9.61+maxf(.0,d-2.83)*9.46))
		if d<2.99:v=2.89
		if close<2.18 and d<.24 and speed<3.78:mail=1
		if close<=3.39 and d<-.24 and speed<4.9:mail=1
		if early and not rang and d<20.:
			mail=1
			rang=true
		if late and g.next==0 and not rang:
			v=8.29
			if close<3.25:
				mail=1
				rang=true
				brake=1
	if absf(err)>.49:v=minf(v,5.86)
	if speed>v:go=0
	if speed>v+.45:brake=1
	return [steer,go,brake,mail,0]
