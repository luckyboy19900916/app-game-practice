extends RefCounted
# Independent input controller. The player is driven only by keyboard events.
var host
var nav=preload("res://qa/post_nav.gd").new()
var done:=false
var start_t:=-1.
var pictures:=[]
var controls:=[]
var telemetry:=[]
var stamp:=.0
var issued:={}
var snap_q:=[]
var already:={}
var samples:=[]
var previous:=0
var attempted:=0
var camera_n:=0
var filming:=false
var turns:=0
var title:=""
var seq:=0
var elapsed:=0.
var over:=false
var seen_fail:=false
var shot_id:=0
var input_ready:=false
var nominal:="short"
var peak_angle:=.0
var prev_angle:=.0
func send(k:int,v:bool):
	if issued.get(k,false)!=v:
		issued[k]=v
		host.fake(k,v)
		controls.append([host.counter,k,int(v)])
func tap(k:int):
	host.tap(k)
	controls.append([host.counter,k,2])
func drive(dt:float):
	if done:return
	var h=host
	var g=h.state
	if not input_ready:
		input_ready=true
		nav.branch=1 if "right" in h.flags else -1
		nav.early="mistakes" in h.flags
		nav.late="late" in h.flags
		nominal="short" if not g.long_trip else ("ridge" if nav.branch<0 else "river")
		nominal+=("late" if nav.late else ("miss" if nav.early else ""))
		for parm in h.flags:
			if parm.begins_with("run="):nominal=parm.substr(4).validate_filename()
		if "gold" in h.flags:tap(KEY_L)
	if h.screen_t>1.43 and g.mode==0:
		tap(KEY_SPACE)
		start_t=h.screen_t
	if g.mode!=1:return
	if h.live:
		var us=Time.get_ticks_usec()
		if previous:samples.append((us-previous)*.001)
		previous=us
	if "angles" in h.flags:
		var want:=0
		if g.s>41. and g.s<53.:want=1
		if g.s>57. and g.s<69.:want=3
		if g.s>85. and g.s<95.:want=2
		if g.s>102. and g.s<128.:want=3
		if g.s>268. and g.s<294.:want=2
		if g.s>324. and g.s<357.:want=3
		if h.view!=want:
			for i in posmod(want-h.view,4):tap(KEY_C)
	if "bare" in h.flags and h.layer.visible:tap(KEY_H)
	if "reel" in h.flags:
		var display:bool=not ((g.s>8. and g.s<31. and g.next==0) or (g.s>47. and g.s<70. and g.next==1) or (g.turn_total>0 and g.s<130. and g.s>94.))
		if display!=h.layer.visible:tap(KEY_H)
	var cmd=nav.predict(g)
	send(KEY_A,cmd[0]<0)
	send(KEY_D,cmd[0]>0)
	send(KEY_W,cmd[1]==1)
	send(KEY_S,cmd[2]==1)
	if cmd[3]:tap(KEY_SPACE)
	if cmd[4]:tap(KEY_X)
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
	if h.counter==33:snap("Start")
	if g.mode==1:
		elapsed+=1
		if g.time>=stamp:
			telemetry.append([g.time,g.s,g.world_x,g.speed,g.steer,g.fork_angle,g.lean,g.lane,g.yaw,g.pedal,g.arm,g.brake])
			stamp+=.09
		if "boom" in h.flags and g.time>=26.8 and g.time<30.2:snap("Exit"+str(floori(g.time*5.)))
		if g.s>=4.:snap("Road")
		if g.s>=11.:snap("Office")
		if g.s>=15.:snap("Fifteen")
		if g.s>=18.:snap("Valley")
		if g.s>=20.8:snap("Lake")
		if g.s>=23.:snap("Chase")
		if g.s>=26.:snap("Path")
		if g.s>=29.:snap("Meadow")
		if g.s>=33. and g.speed<4.6:snap("Brake")
		if g.delivery_t>.301:snap("Post"+str(g.next))
		if g.delivery_t>.663:snap("Door"+str(g.next))
		if g.s>=51.:snap("Shore")
		if g.s>=63.:snap("Mill")
		if g.s>=68.:snap("Close")
		if g.s>=81.:snap("Slope")
		if g.s>=94.:snap("Wood")
		if g.s>=119.:snap("Farm")
		if g.s>=135.:snap("Bay")
		if g.s>=150.:snap("Drift")
		if g.s>=156.9:snap("Drift2")
		if g.u_t>.51:snap("Turn")
		if g.u_t>1.09:snap("Pivot")
		if g.u_t>1.33:snap("Coast")
		if g.turn_total>0 and g.s<143.:snap("Back")
		if g.turn_total>0 and g.s<110.:snap("Return")
		if g.turn_total>0 and g.s<60.:snap("Sun")
		if absf(g.lean)>.316 and g.s>44.:snap("Lean")
		if g.s>253.:snap("Fork")
		if g.s>280.:snap("Canyon")
		if g.s>313.:snap("Ridge")
		if g.s>331.:snap("Falls")
		if g.s>531.:snap("Bridge")
		if g.s>596.:snap("Town")
		if g.message>1 and g.missed>0:snap("Miss")
	if g.mode==2 and g.finish_timer>2.11:snap("End")
	if not snap_q.is_empty():write_shot(snap_q.pop_front())
	if g.mode==2 and g.finish_timer>3.19 or h.screen_t>120.:
		done=true
		var report={"time":g.time,"route":nominal,"hit":g.hit,"failed":g.missed,"end":g.journey_end,"perfect":g.perfect,"score":g.points,"events":g.encounter,"photos":pictures,"max_speed":g.max_speed,"lowest_tyre":h.chase27.tyre_frame,"post_clearance":h.chase27.closest_post,"boom_updates":h.chase27.post_corrections,"min_camera":h.min_clear,"min_wheel":h.min_y,"commands":controls,"ft_ms":samples,"pose":telemetry,"turns":g.turn_total,"peak_lean":g.peak_bank,"edge":g.impacts,"distance":g.distance,"frames":h.counter}
		var file=FileAccess.open("res://qa/"+nominal+".json",FileAccess.WRITE)
		if file:
			file.store_string(JSON.stringify(report))
			file.close()
		print("MAIL ",nominal," t %.3f  %d of 6 • %d points • reset %d • camera %.2f • wheel %.3f • edge %d • snapshots %d"%[g.time,g.hit,g.points,g.missed,h.min_clear,h.min_y,g.impacts,pictures.size()])
		if h.live and samples.size()>10:
			samples.sort()
			print("ms intervals ",samples.size()," p95 ",samples[floori(samples.size()*.95)]," max ",samples.back())
		h.get_tree().quit(0 if g.hit==6 and g.mode==2 else 8)
