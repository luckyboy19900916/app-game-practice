extends RefCounted
var host
var frozen:=false
var pause_start:=0.
var switched_light:=false
var pause_pos:=0.
var switched:=0
var previous:=-1.
var shot_queue:=[.0,9.,19.,23.,27.,32.,35.,50.,74.,97.,118.,131.,144.,148.,171.,195.,211.,243.,260.,278.,309.,328.,345.,382.,411.,438.,453.,485.,509.,541.,557.,568.,587.,611.,628.,656.,671.,679.]
var snaps:=[]
var telemetry:=[]
var ended:=false
var framed:=false
var next_sample:=0.
var last_shot:=-1
var max_jitter:=.0
var timer:=0.
var space_down:=false
var log_idx:int=0
var stills=[]

func drive(dt:float):
	var h=host
	var g=h.state
	var k=h.counter
	if ended:return
	if h.quick:
		if k<7:return
		var i=floori((k-7)/6.)
		if i>=shot_queue.size():
			ended=true
			h.get_tree().quit()
			return
		if (k-7)%6==0:
			g.s=shot_queue[i]
			h.path.branch=1 if h.right_arm else -1
			g.arm=h.path.branch if g.s>=253. else 0
			g.mode=0 if i==0 else 1
			g.time=g.s*.1+2.
			g.speed=13.
			g.next=0
			while g.next<g.COUNT and g.STOPS[g.next]<g.s:g.next+=1
			g.lane=g.side()*.55
			g.yaw=atan2(h.path.forward(g.s).x,-h.path.forward(g.s).z)
			g.height=1.48 if g.s==148. or g.s==345. else 0.
			g.effort=.89
			h.clock=g.s*.1
			h.position_rider(.0)
			h.camera_pose(.0,true)
			h.layer.visible=not ("clean" in h.flags)
		return
	if h.screen_t>1.56 and g.mode==0:h.fake(KEY_W)
	if h.state.mode!=1:return
	# Windows clears held keys if a different app receives focus mid-replay.
	# Restore only keys held by this synthetic driver, never actual player input.
	if not Input.is_key_pressed(KEY_W):h.fake(KEY_W)
	if h.held and not Input.is_key_pressed(h.held):h.fake(h.held)
	if space_down and not Input.is_key_pressed(KEY_SPACE):h.fake(KEY_SPACE)
	if h.live:
		var now=Time.get_ticks_usec()
		if h.last_time:h.real_ticks.append((now-h.last_time)*.001)
		h.last_time=now
	if (h.replay or h.film) and not frozen and g.s>=147.7:
		if not h.orbit:
			h.tap(KEY_V)
			h.tap(KEY_B)
			h.tap(KEY_H)
			pause_start=h.screen_t
			pause_pos=g.s
		var u=clampf((h.screen_t-pause_start)/2.94,0.,1.)
		h.orbit_yaw=lerpf(-.02,2.89,smoothstep(0.,1.,u))
		h.orbit_pitch=.18+.12*sin(PI*u)
		h.orbit_dist=lerpf(4.43,3.46,smoothstep(.0,.86,u))
		if u<.999:return
		assert(absf(pause_pos-g.s)<.0001)
		h.tap(KEY_H)
		h.tap(KEY_V)
		frozen=true
	if h.film or h.replay:
		if g.s>=463. and not switched_light:
			h.tap(KEY_L)
			switched_light=true
		var cuts=[60.,83.,113.,285.,310.,329.,479.,508.,543.]
		if switched<cuts.size() and g.s>cuts[switched]:
			h.tap(KEY_C)
			switched+=1
		if g.s>16. and g.s<34. and h.layer.visible:h.tap(KEY_H)
		if g.s>=34. and (g.s<479. or g.s>=535.) and not h.layer.visible:h.tap(KEY_H)
		if g.s>=479. and g.s<535. and h.layer.visible:h.tap(KEY_H)
	var target=g.side()*1.30
	var a=g.wind
	if a.stage==a.RISING:
		target=a.aim
		if "wide" in h.flags:target=-a.aim
	if space_down and (a.stage==a.SETTLE or a.stage==a.THROUGH and g.time-a.crossed_at>=.238 and not "late" in h.flags or a.stage==a.RISING and "short" in h.flags and g.time-a.opened_at>.34):
		h.fake(KEY_SPACE,false)
		space_down=false
	if g.s>=242. and g.s<255.:
		target=1.74 if h.right_arm else -1.35
	var error=target-g.lane-g.vx*.118
	var key:=KEY_A if error<-.128 else (KEY_D if error>.128 else 0)
	if h.held!=key:
		if h.held:h.fake(h.held,false)
		if key:h.fake(key)
		h.held=key
	if g.sky() and g.gap()<.574 and g.ready_for_lift():
		if "tap" in h.flags:h.tap(KEY_SPACE)
		else:
			h.fake(KEY_SPACE)
			space_down=true
	if k%240==0:print("Station %.1f m   %d • %d   speed %.2f  / arm %d"%[g.s,g.hit,g.air_hit,g.speed,g.arm])
	if g.s>=next_sample:
		telemetry.append([g.s,g.lane,g.height,g.time,g.speed,g.next,g.hit,g.arm,h.view,a.stage,int(space_down),a.rings,a.dives,g.points])
		next_sample+=.5
		if g.s>previous:
			if previous>0.:max_jitter=maxf(max_jitter,g.s-previous)
			previous=g.s

func snap(title:String):
	var h=host
	if "noimages" in h.flags or DisplayServer.get_name()=="headless":return
	await RenderingServer.frame_post_draw
	var file="res://qa/"+title+".png"
	if h.get_viewport().get_texture().get_image().save_png(file)==OK:snaps.append(title)

func after_frame():
	var h=host
	if ended:return
	var k=h.counter
	var g=h.state
	var prefix="east" if h.right_arm else "west"
	if h.quick:
		if k>=7 and (k-7)%6==4:snap(("elook" if h.right_arm else "sun")+str(roundi(g.s)))
		return
	if g.mode==1:
		var air=g.wind
		while log_idx<air.history.size():
			var action=air.history[log_idx]
			log_idx+=1
			if h.replay:snap(prefix+"-"+str(action.index)+"-"+action.label)
		if h.replay and air.stage==air.RISING:
			var off=air.destination-g.s
			var mark=prefix+"-"+str(air.wheel)+"-"
			for reach in [14,10,6,3]:
				var code=mark+"Sky"+str(reach)
				if off<reach and not code in stills:
					stills.append(code)
					snap(code)
		if h.replay and air.power>0. and air.power<1.675:
			var code=prefix+"-"+str(air.wheel)+"-Dust"
			if not code in stills:
				stills.append(code)
				snap(code)
	if h.replay:
		if k==27:snap(prefix+"Boot")
		if h.orbit and not framed and h.screen_t-pause_start>2.14:
			framed=true
			snap(prefix+"Fly")
		if last_shot+1<shot_queue.size() and g.mode==1 and g.s>=shot_queue[last_shot+1]:
			last_shot+=1
			snap(prefix+str(int(shot_queue[last_shot])))
		if g.mode==2 and g.finish_timer>=.53 and g.finish_timer<.57 and not prefix+"Cross" in snaps:snap(prefix+"Cross")
		if g.mode==2 and g.finish_timer>2.37 and not prefix+"Finish" in snaps and g.finish_timer<2.42:snap(prefix+"Finish")
	if g.mode==2 and g.finish_timer>3.25:
		ended=true
		var result={"time":g.time,"route":g.arm,"hit":g.hit,"air":g.air_hit,"perfect":g.perfect,"score":g.points,"combo":g.peak,"samples":g.trace.size(),"events":h.event_log,"photos":snaps,"sweep":frozen,"camera_cut":switched,"max_speed":g.max_speed,"camera_clearance":h.min_clear,"min_wheel":h.min_y,"input":telemetry,"frame_ms":h.real_ticks,"wind":g.wind.history,"hoops":g.wind.rings,"dives":g.wind.dives,"max_height":g.wind.high}
		var group="live" if h.live else ("film" if h.film else "ride")
		if not "noimages" in h.flags:
			var out=FileAccess.open("res://qa/"+group+prefix+".json",FileAccess.WRITE)
			if out:out.store_string(JSON.stringify(result))
		print("Finish ",prefix," t %.2f  %d seals • %d sky • %d points • %d samples • route %d • camera %.2f • wheel %.3f • snapshots %d"%[g.time,g.hit,g.air_hit,g.points,g.trace.size(),g.arm,h.min_clear,h.min_y,snaps.size()])
		if h.live:
			h.real_ticks.sort()
			print("Live frames %d p50 %.2f p95 %.2f p99 %.2f"%[h.real_ticks.size(),h.real_ticks[floori(h.real_ticks.size()*.5)],h.real_ticks[floori(h.real_ticks.size()*.95)],h.real_ticks[floori(h.real_ticks.size()*.99)]])
		var good=g.wind.rings==4 and g.wind.dives==4 and g.points==5165
		if "late" in h.flags:good=g.wind.rings==4 and g.wind.dives==0
		if "wide" in h.flags or "short" in h.flags or "tap" in h.flags:good=g.wind.rings==0
		print("Golden rings ",g.wind.rings,"/4  boost ",g.wind.dives,"/4  top %.1f km/h  peak %.2f m"%[g.max_speed*3.6,g.wind.high])
		h.get_tree().quit(0 if good and g.hit==13 and g.air_hit==4 and g.arm==(1 if h.right_arm else -1) else 4)
	if h.screen_t>90.:
		print("Sunrun timed out station ",g.s)
		h.get_tree().quit(9)
