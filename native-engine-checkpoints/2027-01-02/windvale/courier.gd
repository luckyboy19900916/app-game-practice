extends Node3D
const Route=preload("res://lane.gd")
const Dispatch=preload("res://dispatch.gd")
var path=Route.new()
var state=Dispatch.new(path)
var cam:=Camera3D.new()
var rider=preload("res://cycle.gd").new()
var pivot:=Node3D.new()
var place=preload("res://horizon.gd").new()
var banks=preload("res://banks.gd").new()
var letters=preload("res://waypost.gd").new()
var wing
var village
var layer:=CanvasLayer.new()
var overlay
var audio
var debris=preload("res://slipstream.gd").new()
var flock=preload("res://roost.gd").new()
var clock:=0.
var opening:=0.
var view:=0
var hand:=0.
var counter:=0
var orbit:=false
var orbit_yaw:=0.
var orbit_pitch:=.18
var orbit_dist:=3.3
var orbit_focus:=Vector3.ZERO
var flags=OS.get_cmdline_user_args()
var movie:bool="postal" in flags
var testing:bool="mailtest" in flags
var live:bool="maillive" in flags
var quick:bool="maillook" in flags
var recording:bool="postfilm" in flags
var demo={}
var quiet:=false
var held:=0
var time_steps:=[]
var real_ticks:=[]
var last_time:=0
var best:=0
var snaps:=[]
var marker:=0
var event_log:=[]
var dispatch_count:=0
var orbit_clock:=0.
var screen_t:=0.
var flash:=""
var flare:=0.
var snap_id:=0
var seen_shots={}
var review_start:=0.
var switched:=false
var trailer_ready:=false
var shutter_count:=0
var first_resume:=false
var view_start:=false
var freeze_s:=-1.
var testing_back:=false
var min_y:=999.
var min_clear:=999.

func attach(path_name:String,under:Node):
	var p="res://"+path_name+".gd"
	if not FileAccess.file_exists(p):return null
	var n=load(p).new()
	under.add_child(n)
	return n

func _ready():
	seed(89922)
	get_viewport().msaa_3d=Viewport.MSAA_2X
	add_child(cam)
	cam.current=true
	cam.near=.043
	cam.far=306.
	add_child(place)
	place.build(path,cam)
	# The two bridgeheads are part of the lake mesh.
	add_child(banks)
	banks.build(path)
	village=attach("hamlet",self)
	if village:village.build(path)
	wing=attach("skyfish",self)
	if wing:wing.setup()
	add_child(letters)
	letters.build(path,state)
	add_child(pivot)
	pivot.add_child(rider)
	rider.setup()
	add_child(debris)
	debris.build(path)
	add_child(flock)
	flock.build(path)
	layer.layer=3
	add_child(layer)
	overlay=attach("waybill",layer)
	if overlay:overlay.host=self
	audio=attach("wheel_sound",self)
	if audio:audio.setup()
	if FileAccess.file_exists("user://post_record.cfg"):
		var cfg:=ConfigFile.new()
		if cfg.load("user://post_record.cfg")==OK:best=clampi(cfg.get_value("ride","score",0),0,2400)
	reset()
	print("Courier started. Windmill ",village!=null,", skyfish ",wing!=null,", native ",DisplayServer.get_name())
	if testing:checks.call_deferred()

func reset():
	if held:fake(held,false)
	held=0
	state=Dispatch.new(path)
	state.yaw=atan2(path.forward(0.).x,-path.forward(0.).z)
	letters.state=state
	letters.clear_all()
	flock.reset()
	opening=0.
	view=0
	orbit=false
	hand=0.
	flare=0.
	position_rider(0.)
	camera_pose(0.,true)

func input_side()->float:
	return float(Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT))-float(Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT))

func _input(e):
	if e is InputEventKey and e.pressed and not e.echo:
		match e.keycode:
			KEY_ESCAPE,KEY_4:
				if orbit:
					orbit=false
					camera_pose(0.,true)
				else:return_air()
			KEY_M:
				quiet=not quiet
				if audio:audio.mute(quiet)
			KEY_H:layer.visible=not layer.visible
			KEY_5:reset()
			KEY_6:get_tree().change_scene_to_file.call_deferred("res://sunny.tscn")
			KEY_R:
				reset()
				state.start()
			KEY_C:
				if not orbit and state.mode==1:view=(view+1)%3
			KEY_V:
				orbit=not orbit
				if orbit:
					orbit_focus=pivot.position+Vector3.UP*.88
					orbit_dist=clampf(cam.position.distance_to(orbit_focus),1.75,5.5)
					var rel=cam.position-orbit_focus
					orbit_yaw=atan2(rel.x,rel.z)
					orbit_pitch=asin(rel.normalized().y)
				else:camera_pose(0.,true)
			KEY_SPACE:
				if orbit:return
				if state.mode!=1:
					if state.mode==2:reset()
					state.start()
				else:
					var result=state.send()
					if result>=0:flock.ring(state.s)
					if result>0:
						var from=pivot.position+pivot.basis*Vector3(state.SIDE[state.next-1]*.22,.91,-.16)
						letters.deliver(state.next-1,from)
						if audio:audio.bell(true)
					elif result==0 and audio:audio.bell(false)
			KEY_W,KEY_UP:
				if state.mode==0 and not orbit:state.start()
	if orbit:
		if e is InputEventMouseMotion and e.button_mask:
			orbit_yaw-=e.relative.x*.006
			orbit_pitch=clampf(orbit_pitch+e.relative.y*.004,.055,1.23)
		if e is InputEventMouseButton and e.pressed:
			if e.button_index==MOUSE_BUTTON_WHEEL_UP:orbit_dist=maxf(1.35,orbit_dist*.89)
			if e.button_index==MOUSE_BUTTON_WHEEL_DOWN:orbit_dist=minf(6.,orbit_dist*1.12)

func return_air():
	Engine.set_meta("courier_left",true)
	get_tree().change_scene_to_file.call_deferred("res://main.tscn")

func position_rider(dt):
	pivot.position=path.point(state.s,state.lane)+Vector3.UP*.012
	var tangent:Vector3=state.forward()
	var fall:=0.0
	if state.mode==1:
		fall=-state.lean
	pivot.basis=Basis.looking_at(tangent,Vector3.UP).rotated(tangent,-fall)
	var wave:=0.
	if state.mode==0:wave=.985
	elif state.mode==2:wave=smoothstep(.18,1.32,state.finish_timer)
	else:wave=1.-smoothstep(0.,.39,state.time)
	rider.pedal(dt,state.distance,state.pedal,state.steer,state.effort,wave)
	var off:=Vector3.UP*.45
	for sign_t in [-1.,1.]:
		var axle=pivot.position+tangent*.46*sign_t
		var l:float=axle.x-path.center_x(-axle.z)
		var under:float=path.point(-axle.z,l).y
		min_y=minf(min_y,axle.y-under)

func camera_pose(dt:float,cut:=false):
	var s:float=state.s
	var pos:Vector3=pivot.position
	var target:=pos+Vector3.UP*.87
	var tangent:Vector3=path.forward(s)
	var right:=tangent.cross(Vector3.UP).normalized()
	var follow:=Vector3.ZERO
	var fov:=49.
	var bank:=0.
	if orbit:
		var p:=Vector3(sin(orbit_yaw)*cos(orbit_pitch),sin(orbit_pitch),cos(orbit_yaw)*cos(orbit_pitch))
		follow=orbit_focus+p*orbit_dist
		target=orbit_focus
		fov=47.
	elif state.mode==0:
		follow=pos+right*(2.4+.24*sin(clock*.64))-tangent*(1.53+.14*cos(clock*.5))+Vector3.UP*1.58
		target=pos+Vector3.UP*.85
		fov=47.
	elif state.mode==2:
		var t:=smoothstep(.0,2.25,state.finish_timer)
		var orbit_a:float=t*1.165+.098*sin(state.finish_timer*.94)
		follow=pos+right*2.8*sin(orbit_a)-tangent*(4.48-2.82*t)+Vector3.UP*(1.57+.42*(1.-t))
		target=pos+Vector3.UP*.87
		fov=lerpf(57.,46.,t)
	else:
		var speed:float=state.speed
		var move:=smoothstep(0.,1.41,state.time)
		var reach:float=lerpf(3.85,4.63,speed/14.)
		var sm:Vector3=(path.point(s+3.)-path.point(s-3.)).normalized()
		var ahead:Vector3=path.point(s+4.)-path.point(s)
		var lane_camera:Vector3=Vector3.RIGHT*state.lane*.67
		var nose:Vector3=path.point(s)+lane_camera
		follow=nose-sm*reach+Vector3.UP*(1.86+.075*sin(state.pedal)*state.effort*.16)
		target=nose+ahead*.49+Vector3.UP*1.48
		fov=52.5+speed*.27+smoothstep(.0,.85,state.boost)*2.6
		bank=state.roll*.065
		if view==1:
			follow=pos-sm*2.69+Vector3.UP*1.07+right*(.58+state.lane*-.14)
			target=pos+Vector3.UP*.89+ahead*.43
			fov=61.
		if view==2:
			follow=path.point(s-5.9,state.lane*.35)+Vector3.UP*3.67
			target=nose+ahead*.67+Vector3.UP*.97
			fov=55.
		if move<1.:
			follow=(pos+right*2.5-tangent*1.64+Vector3.UP*1.58).lerp(follow,move)
			target=(pos+Vector3.UP*.86).lerp(target,move)
			fov=lerpf(47.,fov,move)
	var local_x:float=follow.x-path.center_x(-follow.z)
	if -follow.z>139. and -follow.z<179.:
		if absf(local_x)>1.8 and not orbit:follow.x=path.center_x(-follow.z)+clampf(local_x,-1.8,1.8)
		follow.y=maxf(follow.y,path.point(-follow.z).y+.5)
	else:
		var surface:Vector3=path.bank(-follow.z,local_x)
		follow.y=maxf(follow.y,surface.y+.46)
	var a:=1. if cut or orbit else 1.-exp(-dt*16.)
	cam.position=cam.position.lerp(follow,a)
	cam.fov=lerpf(cam.fov,fov,a)
	cam.look_at(target)
	cam.rotate_object_local(Vector3.BACK,bank)
	place.reflect()
	var min_h:Vector3=path.bank(-cam.position.z,cam.position.x-path.center_x(-cam.position.z))
	min_clear=minf(min_clear,cam.position.y-min_h.y)

func handle_notice():
	if state.event.is_empty():return
	var e=state.event
	if e.kind!=-2:event_log.append(e.duplicate())
	if e.kind>0 and e.kind<3:
		flash=("正中投递" if e.kind==2 else "信件送达")+"   +"+str(e.amount)+"   ·   "+str(state.combo)+" 连投"
		flare=1.12
	elif e.kind<0:
		flash="靠近信箱一侧再按空格" if e.kind==-2 else "错过信箱   ·   继续骑行"
		flare=.83
	elif e.kind==3:
		if state.points>best and not (testing or movie or live or quick or recording):
			var cfg=ConfigFile.new()
			best=state.points
			cfg.set_value("ride","score",best)
			cfg.save("user://post_record.cfg")
	state.event={}

func _process(dt):
	if testing:return
	counter+=1
	var delta:=minf(dt,.065)
	screen_t+=delta
	if movie or quick or live or recording:scripted(delta)
	if not orbit:
		clock+=delta
		if state.mode==1 or state.mode==2:
			handle_notice()
			var n:=maxi(1,ceili(delta*120.))
			var push:=float(Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP))
			var slow:=float(Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN))
			var turn:=input_side()
			for i in n:
				state.tick(delta/n,turn,push,slow)
			handle_notice()
		position_rider(delta)
		letters.update_scene(delta)
		debris.ride(delta,state,pivot)
		flock.step(delta,state.s)
		flare=maxf(0.,flare-delta)
		if village:village.update_scene(delta)
		if wing:
			var fish_s:float=state.s+34.+4.2*sin(clock*.21)
			var h:float=maxf(path.deck(state.s)+8.45,path.deck(fish_s)+10.6)
			wing.position=Vector3(maxf(path.center_x(fish_s)-1.,path.center_x(state.s)+5.7+7.2*sin(clock*.35)),h+1.23*sin(clock*.52),-fish_s)
			wing.rotation.y=.12+.21*sin(clock*.43)
			wing.update_scene(delta)
		if audio:
			audio.ride(delta,state)
			if (recording or movie) and state.mode==2 and state.finish_timer>2.31:
				audio.fade_out(smoothstep(2.31,2.94,state.finish_timer))
	camera_pose(delta)
	if overlay:overlay.queue_redraw()
	if movie or quick or live or recording:after_frame()

func fake(code:int,down:bool=true):
	var e:=InputEventKey.new()
	e.keycode=code
	e.pressed=down
	Input.parse_input_event(e)
	Input.flush_buffered_events()
func tap(code:int):
	fake(code)
	fake(code,false)

func nearest(delta:float):
	var target:float=state.side()*1.51
	if state.next>=state.COUNT:target=0.
	var error:float=target-state.lane-state.vx*.11
	var k:=KEY_A if error<-.128 else (KEY_D if error>.128 else 0)
	if held!=k:
		if held:fake(held,false)
		if k:fake(k)
		held=k
	if state.eta()<4.54 and state.next<state.COUNT and state.close_enough():tap(KEY_SPACE)

func scripted(dt):
	if quick:
		if counter<=6:return
		var views:=[.0,8.,25.,42.,61.,77.,87.,118.,136.,143.,156.,167.,180.,201.,224.,249.,275.,295.,306.]
		var i:=floori((counter-7)/6.)
		if i>=views.size():
			get_tree().quit()
			return
		if (counter-7)%6==0:
			state.s=views[i]
			state.mode=0 if i==0 else (2 if i==18 else 1)
			state.finish_timer=2.9 if i==18 else 0.
			state.yaw=atan2(path.forward(state.s).x,-path.forward(state.s).z)
			state.time=2.5
			state.speed=5.
			state.effort=.75
			state.next=0
			while state.next<state.COUNT and state.STOPS[state.next]<state.s:state.next+=1
			clock=state.s*.092
			position_rider(0.)
			camera_pose(0.,true)
		return
	if (movie or recording) and state.s>=148. and not first_resume:
		if not orbit:
			tap(KEY_V)
			review_start=screen_t
			freeze_s=state.s
		var u:=clampf((screen_t-review_start)/2.75,0.,1.)
		var blend:=smoothstep(0.,1.,u)
		orbit_yaw=lerpf(.05,2.58,blend)
		orbit_pitch=.16+.14*sin(PI*u)
		orbit_dist=lerpf(4.15,3.30,smoothstep(.0,.61,u))
		if u<.999:return
		assert(absf(state.s-freeze_s)<.00001)
		tap(KEY_V)
		first_resume=true
	if not live and state.s>65. and not view_start:
		tap(KEY_C)
		view_start=true
	if state.s>88. and view==1:tap(KEY_C)
	if state.s>118. and view==2:tap(KEY_C)
	if (state.mode==0 and screen_t>=1.72) or (state.mode==1 and not Input.is_key_pressed(KEY_W)):fake(KEY_W)
	if state.mode==1:
		nearest(dt)
		if counter%120==0:print("Mail t=",state.time," s=",state.s," speed=",state.speed," cadence effort=",state.effort," key=",Input.is_key_pressed(KEY_W))
		if live:
			var now=Time.get_ticks_usec()
			if last_time:real_ticks.append((now-last_time)*.001)
			last_time=now

func save_step(title:String):
	if "noimages" in flags:return
	if get_viewport().get_texture().get_width()>0:
		get_viewport().get_texture().get_image().save_png("res://qa/"+title+".png")
func after_frame():
	if quick:
		if counter>=12 and counter%6==0:save_step("ride"+str(counter/6))
		return
	if movie:
		if counter==23:save_step("wave")
		if orbit:
			var tt:=screen_t-review_start
			for k in 4:
				if tt>(.4+.73*k) and shutter_count==k:
					save_step("postOrbit"+str(k))
					shutter_count+=1
		else:
			for s in [8,17,23,24,30,42,56,72,81,92,110,125,136,142,163,178,195,218,243,260,277,292,300]:
				if state.s>=s and not seen_shots.has(s):
					save_step("post"+str(s))
					seen_shots[s]=true
		if state.mode==2 and state.finish_timer>=2.58 and not trailer_ready:
			trailer_ready=true
			save_step("arrive")
	if state.mode==2 and state.finish_timer>3.2:
		complete()

func complete():
	var result:={"seconds":state.time,"meters":state.distance,"points":state.points,"hits":state.hit,"perfect":state.perfect,"peak":state.max_speed,"low_wheel":min_y,"low_camera":min_clear,"events":event_log}
	result.bell_flights=flock.lifted
	if live and real_ticks:
		real_ticks.sort()
		var size_t:=real_ticks.size()
		var seconds:float=real_ticks.reduce(func(a,b):return a+b,0.)/1000.
		result.frames=size_t
		result.duration=seconds
		result.mean_fps=size_t/seconds
		result.p95_ms=real_ticks[int(.95*size_t)]
	var f:=FileAccess.open("res://qa/"+("rideLive" if live else ("rideFilm" if recording else "rideTrial"))+".json",FileAccess.WRITE)
	if f:
		f.store_string(JSON.stringify(result,"  "))
		f.close()
	print("Mail labels ",state.hit," perfect ",state.perfect," points ",state.points," duration ",state.time," peak ",state.max_speed," min wheel ",min_y," clearance ",min_clear)
	get_tree().quit(0 if state.hit==9 else 3)

func check_model():
	var evidence:=[]
	for case in ["paced","coast","center","brake","late"]:
		var trial=Dispatch.new(path)
		trial.start()
		var pressed:=false
		var meter_at_brake:=0.
		for i in 16200:
			var dt:=1./120.
			var aim:float=trial.side()*1.41
			var turn:=clampf((aim-trial.lane-trial.vx*.08)*1.5,-1.,1.)
			if case=="center":turn=0.
			if case=="brake" and i==388:meter_at_brake=trial.speed
			if case=="brake" and i==600:assert(trial.speed<meter_at_brake*.16)
			var gate:float=2. if case=="late" else 4.51
			if trial.eta()<gate and case!="center" and trial.lane*trial.side()>.52:
				var n:int=trial.next
				trial.send()
				assert(trial.next==n+1)
				assert(trial.send()==0)
			trial.tick(dt,turn,0. if case=="coast" else 1.,1. if case=="brake" and i>=388 and i<620 else 0.)
			assert(absf(trial.lane)<=2.091 and trial.speed>=0. and trial.speed<=14.601)
			if trial.mode==2:break
		assert(trial.mode==2)
		var line:={"case":case,"hits":trial.hit,"perfect":trial.perfect,"score":trial.points,"seconds":trial.time}
		print("sim ",line)
		evidence.append(line)
	assert(evidence[0].score==2070)
	assert(evidence[1].seconds>evidence[0].seconds and evidence[3].seconds>evidence[0].seconds)
	assert(evidence[2].hits==0 and evidence[2].score==0)
	assert(evidence[4].perfect==0 and evidence[4].hits==9)
	var test=Dispatch.new(path)
	test.start()
	test.s=22.
	test.lane=-1.2
	assert(test.send()==-2 and test.next==0)
	var f=FileAccess.open("res://qa/post-model.json",FileAccess.WRITE)
	if f:
		f.store_string(JSON.stringify(evidence,"  "))
		f.close()
func checks():
	check_model()
	tap(KEY_SPACE)
	assert(state.mode==1)
	tap(KEY_C)
	assert(view==1)
	tap(KEY_C)
	assert(view==2)
	tap(KEY_V)
	assert(orbit)
	tap(KEY_V)
	assert(not orbit)
	tap(KEY_H)
	assert(not layer.visible)
	tap(KEY_H)
	tap(KEY_M)
	assert(quiet and layer.visible)
	tap(KEY_M)
	tap(KEY_R)
	assert(state.next==0 and state.points==0 and state.mode==1)
	tap(KEY_5)
	assert(state.mode==0 and not quiet)
	print("Checked camera, orbit, sound, restart and all riding scenarios.")
	get_tree().quit()
