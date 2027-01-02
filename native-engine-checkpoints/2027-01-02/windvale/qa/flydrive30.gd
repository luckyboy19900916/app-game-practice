extends RefCounted
var host
var nav=preload("res://qa/carve30.gd").new()
var nominal:="Glide"
var done:=false
var started:=false
var init:=false
var issued:={}
var controls:=[]
var previous:=0
var samples:=[]
var already:={}
var pictures:=[]
var snap_q:=[]
var poses:=[]
var biggest:=0.
var worst:=.0
var stock:=0
var hold_view:=0
var grade:=[]
var start_tick:=0
var viewtrace:=[]
var landing_index:=-1
var used:=.0
var meter:=[]
func send(k:int,v:bool):
	if issued.get(k,false)!=v:
		issued[k]=v
		host.fake(k,v)
		controls.append([host.counter,k,int(v)])
func tap(k:int):
	host.tap(k)
	controls.append([host.counter,k,2])
func drive(_dt:float):
	if done:return
	var h=host
	var g=h.state
	if not init:
		init=true
		nav.fork=1 if "right" in h.flags else -1
		nav.assist="assist" in h.flags
		nav.errors="mistakes" in h.flags
		for param in h.flags:
			if param.begins_with("run="):nominal=param.substr(4).validate_filename()
		if "gold" in h.flags:tap(KEY_L)
	if not started and h.screen_t>=1.7:
		started=true
		start_tick=h.counter
		tap(KEY_G if nav.assist else KEY_SPACE)
	if g.mode==2 and h.view!=0:hold_view=0
	if g.mode!=1:return
	if h.live:
		var now=Time.get_ticks_usec()
		if previous:samples.append((now-previous)*.001)
		previous=now
	if "angles" in h.flags:
		var want:=0
		if (g.s>94. and g.s<151.) or (g.s>518. and g.s<562.):want=3
		if (g.s>242. and g.s<285.) or (g.s>345. and g.s<362.):want=2
		if g.s>212. and g.s<228.:want=1
		if h.view!=want:
			for q in posmod(want-h.view,4):tap(KEY_C)
	if "reel" in h.flags:
		var clean:bool=(g.s>8. and g.s<27.) or (g.s>89. and g.s<150.) or (g.s>271. and g.s<310.) or (g.s>427. and g.s<467.) or (g.s>515. and g.s<563.)
		if h.layer.visible==clean:tap(KEY_H)
	if "bare" in h.flags and h.layer.visible:tap(KEY_H)
	if "amber" in h.flags and g.s>411. and not h.place.amber:tap(KEY_L)
	var keys=nav.keys(g)
	send(KEY_W,keys[1]==1)
	send(KEY_A,keys[0]==-1)
	send(KEY_D,keys[0]==1)
	send(KEY_S,keys[2]==1)
	send(KEY_SPACE,keys[3]==1)
func snap(id:String):
	if already.has(id) or not host.replay:return
	already[id]=true
	if "noimages" in host.flags or DisplayServer.get_name()=="headless":return
	snap_q.append(nominal+id)
func write_shot(name:String):
	await RenderingServer.frame_post_draw
	if host.get_viewport().get_texture().get_image().save_png("res://qa/"+name+".png")==OK:pictures.append(name)
func after_frame():
	if done:return
	var h=host
	var g=h.state
	if h.counter==34:snap("Start")
	if g.mode==1:
		var prev:float=poses.back()[1] if not poses.is_empty() else .0
		if g.s>=prev+.414 or g.airborne:
			poses.append([h.counter,g.s,g.time,g.world_x,g.speed,g.yaw,g.lean,g.height,g.anchor.y,g.points,g.lane,g.next,int(g.airborne),g.arm,g.pedal,h.view])
		if g.airborne:
			var jump=g.passes30.back()
			var eq:float=jump.p[1]+jump.vy*g.arc_time-4.905*g.arc_time*g.arc_time
			worst=maxf(worst,absf(eq-g.anchor.y))
		if viewtrace.is_empty() or viewtrace.back()[1]!=h.view:viewtrace.append([h.counter,h.view])
		var stage:int=0 if g.mode==0 else g.next
		if g.airborne:stage+=10
		if grade.is_empty() or grade.back()[1]!=stage:grade.append([h.counter,stage,g.s,g.points])
		if g.s>12.:snap("StartRoll")
		if g.s>19.5:snap("Lake")
		if g.s>=21.2:snap("Road")
		if g.s>25.6:snap("Wheel")
		if g.s>31.8:snap("Curve")
		if g.s>38.3:snap("Ramp")
		if g.s>42.35:snap("Charge")
		if g.s>45.76:snap("Gold")
		if g.s>47.96:snap("Lip")
		if g.airborne:
			var u:float=g.arc_time/g.hang
			if u>=.124:snap("Take"+str(g.next))
			if u>=.284:snap("Carve"+str(g.next))
			if u>=.426:snap("Air"+str(g.next))
			if u>=.674:snap("Glide"+str(g.next))
			if u>=.90:snap("Drop"+str(g.next))
		if g.next>0 and g.show_for>1.6:snap("Land"+str(g.next))
		if g.next>0 and g.show_for>1.04 and g.show_for<1.35:snap("Award"+str(g.next))
		if g.s>=72.:snap("Mill")
		if g.s>=114.:snap("Side")
		if g.s>=159.:snap("Drift")
		if g.s>=186.:snap("Wood")
		if g.s>=216.:snap("Hand")
		if g.s>=248.:snap("Fork")
		if g.s>=279.:snap("Split")
		if g.s>=298.:snap("Gorge")
		if g.s>=315.:snap("Rise")
		if g.s>=344.5:snap("River")
		if g.s>=382.:snap("Pass")
		if g.s>=476.:snap("Field")
		if g.s>=527.:snap("LakePath")
		if g.s>=583.:snap("Town")
		if g.s>=646.:snap("Street")
		if g.s>=657.:snap("Goal")
		if g.s>=69. and "short" in h.flags:
			h.get_tree().quit()
			done=true
	if g.mode==2 and g.finish_timer>3.41:snap("End")
	if not snap_q.is_empty():write_shot(snap_q.pop_front())
	if (g.mode==2 and g.finish_timer>4.27) or h.screen_t>105.:
		var summary={"frames":h.counter,"started":start_tick,"time":g.journey_end,"side":g.corner_side,"missed":g.missed,"hit":g.hit,"perfect":g.perfect,"style":g.art30,"score":g.points,"distance":g.distance,"edge":g.impacts,"cleared":g.mode==2,"jumps":g.passes30,"mistakes":nav.errors,"assist":h.auto30,"max_roll":g.peak_bank,"tyre":h.lens30.low_wheel,"tyre_clearance":h.min_y,"ground":h.lens30.floor_m,"slew":h.lens30.max_slew,"views":viewtrace,"ballistic_err":worst,"stage":grade,"input":controls,"motion":poses,"ms":samples,"photos":pictures}
		var f=FileAccess.open("res://qa/"+nominal+".json",FileAccess.WRITE)
		if f:
			f.store_string(JSON.stringify(summary))
			f.close()
		print("HILLS ",nominal," ",[g.journey_end,g.next,g.hit,g.perfect,g.art30,g.points,g.impacts,g.corner_side,h.lens30.low_wheel,h.min_y,h.lens30.max_slew,pictures.size()])
		done=true
		h.get_tree().quit(0 if g.mode==2 else 8)
