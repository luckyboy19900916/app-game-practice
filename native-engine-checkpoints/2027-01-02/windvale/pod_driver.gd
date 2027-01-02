extends RefCounted
# This driver sends only key events and mouse motion. Scores, rider positions,
# targets and timestamps come from the running project.
var host
var lifted=false
var ended=false
var shots=[]
var path=[]
var hint:=0
var prior=-1
var since=-1.
var span=0.
var timer=.0
var paused=false
var orb_started=false
var flashed=false
var rotated=false
var frozen_at=.0
var cuts=0
var last_shot=-1
var end_pic=false
var commands=[]
var clock=0.
var turns=[]
var posture=[]
var samples=[]
var free_back=false
var trial=false
var keyboard_back=false
var next_sample=.0
const STILLS=[5,16,27,39,51,63,67,73,87,94,110,122,143,169,178,194,201,226,242,269,286,300,309,324,337,354,366,386,419,444,457,486,513,534,552,580,599,618,643,667]
func key(k:int,pressed:bool):
	host.fake(k,pressed)
	commands.append([host.counter,k,int(pressed)])
func drive(dt):
	if ended:return
	var h=host
	var g=h.state
	if h.screen_t>1.72 and g.mode==0:
		h.tap(KEY_SPACE)
		key(KEY_W,true)
	if g.mode!=1:return
	if not Input.is_key_pressed(KEY_W):key(KEY_W,true)
	if h.live:
		var stamp=Time.get_ticks_usec()
		if h.last_time:h.real_ticks.append((stamp-h.last_time)*.001)
		h.last_time=stamp
	if (h.replay or h.film) and not paused and g.s>180. and not "straight" in h.flags:
		if not orb_started:
			orb_started=true
			frozen_at=g.time
			h.tap(KEY_V)
			h.tap(KEY_H)
		clock+=dt
		var u=smoothstep(.0,1.,clock/2.83)
		if u<1.:
			var delta=InputEventMouseMotion.new()
			delta.relative=Vector2(-3.02*(u-span)/.006,.204*(sin(PI*u)-sin(PI*span))/.004)
			delta.button_mask=MOUSE_BUTTON_MASK_LEFT
			Input.parse_input_event(delta)
			Input.flush_buffered_events()
			span=u
			return
		assert(is_equal_approx(frozen_at,g.time))
		h.tap(KEY_V)
		h.tap(KEY_H)
		paused=true
	if (h.replay or h.film) and not "straight" in h.flags:
		if g.s>422. and not flashed:
			h.tap(KEY_L)
			flashed=true
		var seq=[129.,143.,149.,277.,292.,332.,374.,389.,413.,523.,539.,554.]
		if cuts<seq.size() and g.s>=seq[cuts]:
			h.tap(KEY_C)
			cuts+=1
		var off=(g.s>=17. and g.s<41.) or (g.s>335. and g.s<371.) or (g.s>519. and g.s<553.)
		if off==h.layer.visible:h.tap(KEY_H)
	var i=mini(14,g.index)
	var x=g.guide(i)
	var goal=g.LEVELS[i]==1
	if g.s<31.:x=.0
	if "mistakes" in h.flags:
		if i==0:x=-x
		if i==1:goal=not goal
	if g.s>=233. and g.s<259.:x=1.42 if h.right_arm else -1.4
	if g.index>=15:x=0.
	if g.s>g.RUNS[i/3]+g.PERIOD or g.s<g.RUNS[i/3]-6.:goal=false
	var error=x-g.lane-g.vx*.119
	var next_key=KEY_A if error<-.12 else (KEY_D if error>.12 else 0)
	if h.held!=next_key:
		if h.held:key(h.held,false)
		h.held=next_key
	if next_key and not Input.is_key_pressed(next_key):key(next_key,true)
	if lifted!=goal:
		lifted=goal
		key(KEY_SPACE,goal)
	if lifted and not Input.is_key_pressed(KEY_SPACE):key(KEY_SPACE,true)
	if g.s>=next_sample:
		path.append([g.s,g.lane,g.height,g.time,g.speed,g.index,g.hit,g.arm,h.view,g.zone,int(lifted),g.schools,g.points])
		next_sample+=.5
	if h.counter%360==0:print("Pilot ",g.s," air ",g.height," family ",g.hit," st ",g.points)
func snap(title:String):
	if "noimages" in host.flags or DisplayServer.get_name()=="headless":return
	await RenderingServer.frame_post_draw
	if host.get_viewport().get_texture().get_image().save_png("res://qa/"+title+".png")==OK:shots.append(title)
func after_frame():
	if ended:return
	var h=host
	var g=h.state
	var prefix="river" if h.right_arm else "hill"
	if "mistakes" in h.flags:prefix="retry"+prefix
	if h.replay:
		if h.counter==31:snap(prefix+"Intro")
		if h.orbit and clock>1.91 and not rotated:
			snap(prefix+"Turn")
			rotated=true
		if g.mode==1:
			if last_shot+1<STILLS.size() and g.s>=STILLS[last_shot+1]:
				last_shot+=1
				snap(prefix+str(STILLS[last_shot]))
			if g.index>hint:
				hint=g.index
				snap(prefix+"Meet"+str(hint))
			if g.index<g.TOTAL and g.entry(g.index)-g.s<5.9 and prior!=g.index:
				prior=g.index
				snap(prefix+"Near"+str(prior))
		if g.mode==2 and not end_pic and g.finish_timer>2.49:
			snap(prefix+"End")
			end_pic=true
	if g.mode==2 and g.finish_timer>3.22:
		ended=true
		var label="live" if h.live else ("film" if h.film else "ride")
		var result={"time":g.time,"route":g.arm,"hit":g.hit,"perfect":g.perfect,"score":g.points,"combo":g.peak,"events":g.encounters,"photos":shots,"orbit":paused,"camera_cut":cuts,"max_speed":g.max_speed,"camera_clearance":h.min_clear,"min_wheel":h.min_y,"input":path,"commands":commands,"frame_ms":h.real_ticks,"teams":g.schools,"peak":g.max_alt,"takeoff":g.launches24,"land":g.landed,"air_distance":g.dist_air,"switches":g.change,"high_seconds":g.high_time,"low_seconds":g.low_time,"total_frames":h.counter}
		if not "noimages" in h.flags:
			var file=FileAccess.open("res://qa/"+label+prefix+".json",FileAccess.WRITE)
			if file:
				file.store_string(JSON.stringify(result))
				file.close()
		print("SCHOOL ",prefix," t %.3f  %d of 15 • %d of 5 • %d points • route %d • camera %.2f • wheel %.3f • air %.2f • snapshots %d"%[g.time,g.hit,g.schools,g.points,g.arm,h.min_clear,h.min_y,g.dist_air,shots.size()])
		if h.live:
			h.real_ticks.sort()
			print("Timing ",h.real_ticks.size()," p95 ",h.real_ticks[floori(h.real_ticks.size()*.95)]," max ",h.real_ticks.back())
		var good=g.points==g.final_score() and g.hit==15 and g.schools==5
		if "mistakes" in h.flags:good=g.hit==13 and g.peak==13 and g.schools==4 and g.bad_height==1 and g.bad_lane==1
		h.get_tree().quit(0 if good and g.arm==(1 if h.right_arm else -1) and g.landed==5 else 5)
	elif h.screen_t>95.:
		print("Timed out on ",g.s)
		h.get_tree().quit(9)
