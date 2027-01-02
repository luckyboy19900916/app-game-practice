extends RefCounted
# Manual keyboard tester. It sees position and jump telemetry and can send
# digital inputs, but cannot set a pose, score, takeoff speed or collision.
var fork:=-1
var errors:=false
var assist:=false
var wide:=false
var style:=true
var last_jump:=-1
var held:=false
var released:=-1
var stopped:=false
func keys(g)->Array:
	if g.mode!=1:return [0,0,0,0]
	if g.airborne:
		var t:=0
		if g.arc_time<.355*g.hang and g.arc_time>.047 and style:
			t=1 if g.next%2==0 else -1
		return [t,0,0,0]
	var reach:float=2.02+g.speed*.314
	var station:float=reach+g.s
	var x:float=g.road.center_x(station)+g.road.widening(station)*fork
	var ideal:=atan2(x-g.world_x,reach)
	var diff:=angle_difference(g.yaw,ideal)
	var turn:=int(signf(diff)) if absf(diff)>.026 else 0
	var pace:=11.38
	if g.s<25.:pace=8.4
	if (g.s>236. and g.s<300.) or (g.s>331. and g.s<402.):pace=9.41
	var gas:=int(g.speed<pace)
	var drag:=int(g.speed>pace+.73)
	if g.next!=last_jump:
		last_jump=g.next
		held=false
	if g.next<7:
		var to:float=g.LIPS[g.next]-g.s
		if to<16.8 and released!=last_jump:held=true
		var cue:=1.52
		if errors and g.next==0:cue=5.72
		if errors and g.next==3:cue=3.58
		if errors and g.next==1:cue=-1.
		if to<=cue:
			held=false
			released=last_jump
	else:held=false
	if assist:return [0,0,0,int(held)]
	return [turn,gas,drag,int(held)]
