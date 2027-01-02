extends Node3D
const Route=preload("res://sunlane.gd")
const Race=preload("res://race.gd")
var path=Route.new()
var state=Race.new(path)
var cam:=Camera3D.new()
var rider=preload("res://cycle.gd").new()
var pivot:=Node3D.new()
var place=preload("res://sunworld.gd").new()
var seals=preload("res://halos.gd").new()
var after=preload("res://afterimage.gd").new()
var audio=preload("res://wheel_sound.gd").new()
var layer:=CanvasLayer.new()
var overlay=preload("res://windhud30.gd").new()
var debris=preload("res://petals.gd").new()
var field
var shore
var glen:=preload("res://glen.gd").new()
var roadside=preload("res://trailwood.gd").new()
var final_gate
var passway
var mills
var summit
var clock:=0.
var view:=0
var counter:=0
var orbit:=false
var orbit_yaw:=0.
var orbit_pitch:=.18
var orbit_dist:=3.3
var orbit_focus:=Vector3.ZERO
var flags=OS.get_cmdline_user_args()
var jumps30:bool=(flags.is_empty() or "sunjump" in flags) and not Engine.has_meta("start_mail27")
var test30:bool="flightqa30" in flags
var postal:bool=not jumps30 and ("sunmail" in flags or Engine.has_meta("start_mail27"))
var fair30=preload("res://festival30.gd").new()
var lens30=preload("res://windcamera30.gd").new()
var auto30:=false
var record30:=[0,0.]
var bywater30:=false
var mail_test:bool="mailqa" in flags
var long_post:bool="valley" in flags
var depot=preload("res://postal_scene.gd").new()
var chase27=preload("res://postal_camera.gd").new()
var best27:=[]
var auto27:=false
func load_post_records():
	best27.clear()
	for suffix in ["return","valley"]:
		var f="user://windmail27_"+suffix+".json"
		var old=JSON.parse_string(FileAccess.get_file_as_string(f)) if FileAccess.file_exists(f) else null
		if typeof(old)==TYPE_ARRAY and old.size()==2 and typeof(old[0]) in [TYPE_INT,TYPE_FLOAT] and typeof(old[1]) in [TYPE_INT,TYPE_FLOAT] and old[0]>=600 and old[0]<=900 and old[1]>0.:best27.append(old)
		else:best27.append([0,0.])
var cloud_run:bool=flags.is_empty() or "sunshoal" in flags or "sunpod" in flags or "sunpodlive" in flags or "sunpodfilm" in flags
var group_test:bool="sunpod" in flags or "sunpodlive" in flags or "sunpodfilm" in flags
var flock24=preload("res://shoal.gd").new()
var records24={}
var crown=false
var prior_flight=false
var prior_land=0
var quick:bool="sunlook" in flags
var live:bool="sunlive" in flags or "sunpodlive" in flags
var replay:bool="sunride" in flags or "sunpod" in flags
var film:bool="sunfilm" in flags or "sunpodfilm" in flags
var automated:=quick or replay or live or film
var right_arm:bool="right" in flags
var quiet:=false
var free:=false
var hike
var saved
var reserve_arm:=0
var reserve_view:=0
var reserve_event:=0
var reserve_light:=false
var reserve_hud:=true
var held:=0
var track_pull:=0.
var hover:=0.
var recoil:=0.
var flight_events:=0
var real_ticks:=[]
var last_time:=0
var event_log:=[]
var screen_t:=0.
var flash:=""
var flare:=0.
var toast:=""
var book=preload("res://flightbook.gd").new()
var toast_time:=0.
var snapping:=false
var min_clear:=999.
var min_y:=999.
var photo_count:=0
var tester
var draw_time=0.
var peak_dt:=0.
var help:=false
func attach(path_name:String,under:Node):
	var p="res://"+path_name+".gd"
	if not FileAccess.file_exists(p):return null
	var n=load(p).new()
	under.add_child(n)
	return n

func _ready():
	get_window().title="向阳风谷  ·  WINDVALE"
	if (test30 or mail_test) and DisplayServer.get_name()!="headless":
		get_window().unfocusable=true
	var now=Time.get_ticks_msec()
	seed(89922)
	path.post_way=postal
	if Engine.has_meta("start_mail27"):Engine.remove_meta("start_mail27")
	if postal or jumps30:cloud_run=false
	if FileAccess.file_exists("user://wind_jump30.json"):
		var won=JSON.parse_string(FileAccess.get_file_as_string("user://wind_jump30.json"))
		if typeof(won)==TYPE_ARRAY and won.size()==2 and typeof(won[0]) in [TYPE_INT,TYPE_FLOAT] and typeof(won[1]) in [TYPE_INT,TYPE_FLOAT] and won[0]>=0 and won[0]<=1400 and won[1]>0:record30=won
	load_post_records()
	get_viewport().msaa_3d=Viewport.MSAA_2X
	add_child(cam)
	cam.current=true
	cam.near=.052
	cam.far=1075.
	add_child(place)
	place.build(path,cam)
	print("Sunny ground built, ",Time.get_ticks_msec()-now," ms")
	mills=attach("mills",self)
	if mills:mills.build(path)
	summit=attach("summit",self)
	if summit:summit.build(path)
	shore=attach("reedbed",self)
	if shore:shore.build(path)
	add_child(glen)
	glen.build(path,place.land.get_shader_parameter("grain"))
	add_child(roadside)
	roadside.build(path)
	final_gate=attach("finale",self)
	if final_gate:final_gate.build(path)
	passway=attach("arroyo",self)
	if passway and summit:passway.build(path,summit)
	field=attach("sunflower",self)
	if field:field.build(path)
	print("Flower fields ",field!=null,", windmills ",mills!=null,", observatory ",summit!=null," / ",Time.get_ticks_msec()-now," ms")
	add_child(pivot)
	pivot.add_child(rider)
	rider.setup()
	add_child(seals)
	seals.build(path,pivot)
	add_child(flock24)
	flock24.build(path)
	for arm24 in [-1,1]:
		var f="user://ray_flight_%d.json"%arm24
		if FileAccess.file_exists(f):
			var best24=JSON.parse_string(FileAccess.get_file_as_string(f))
			if typeof(best24)==TYPE_ARRAY and best24.size()==3 and typeof(best24[0]) in [TYPE_FLOAT,TYPE_INT] and typeof(best24[1]) in [TYPE_FLOAT,TYPE_INT] and typeof(best24[2]) in [TYPE_FLOAT,TYPE_INT] and best24[0]>=0 and best24[0]<=2550 and best24[1]>0. and best24[2]>=0 and best24[2]<=15:records24[arm24]=best24
	add_child(debris)
	debris.build(path)
	add_child(after)
	after.init(path)
	layer.layer=3
	add_child(layer)
	layer.add_child(overlay)
	overlay.host=self
	add_child(audio)
	audio.setup()
	book.prepare(self)
	if postal:
		add_child(depot)
		depot.build(path)
	if mail_test:
		automated=true
		film="film27" in flags
		replay="still27" in flags
		live="live27" in flags
	if test30:
		automated=true
		film="film30" in flags
		replay="still30" in flags
		live="live30" in flags
		bywater30="right" in flags
	if automated:
		tester=preload("res://pod_driver.gd").new() if group_test else preload("res://sunplay.gd").new()
		if mail_test:tester=preload("res://qa/post_driver.gd").new()
		if test30:tester=preload("res://qa/flydrive30.gd").new()
		tester.host=self
	reset()
	if "suncoast" in flags:tour(true)
	print("Sunrun ready ",Time.get_ticks_msec()-now," ms | ",DisplayServer.get_name()," | previous medals ",after.records.size())

func reset():
	if free:tour(false)
	if held:fake(held,false)
	held=0
	state=preload("res://shoal_race.gd").new(path) if cloud_run else Race.new(path)
	if postal:
		state=preload("res://postal_ride.gd").new(path)
		state.prepare(long_post)
		depot.reset(state)
		auto27=false
		min_y=999.
		min_clear=999.
	if jumps30:
		if not fair30.is_inside_tree():
			add_child(fair30)
			fair30.setup(path)
		fair30.reset30()
		state=preload("res://windjump.gd").new(path)
		state.begin30(1 if bywater30 else -1)
		auto30=false
		min_y=999.
		min_clear=999.
	rider.stand30=jumps30
	if fair30.is_inside_tree():fair30.visible=jumps30
	if depot.is_inside_tree():depot.visible=postal
	flock24.visible=cloud_run
	if cloud_run:flock24.update(state,clock,.0,cam)
	prior_flight=false
	prior_land=0
	crown=false
	seals.visible=not postal and not jumps30
	for part in seals.foil:part[0].visible=false
	for item in seals.hoops:item[0].visible=false
	for n in seals.seals:n[0].visible=false
	seals.stream.clear_surfaces()
	if not postal and not jumps30:state.yaw=atan2(path.forward(0.).x,-path.forward(0.).z)
	after.reset()
	seals.bursts.clear()
	seals.bits.visible_instance_count=0
	view=0
	track_pull=0.
	hover=0.
	recoil=0.
	flight_events=0
	orbit=false
	flare=0.
	toast_time=0.
	position_rider(0.)
	camera_pose(0.,true)

func note(t:String):
	toast_time=1.9
	toast=t

func save_photo():
	if snapping:return
	snapping=true
	var caption24=book.label()
	var back=layer.visible
	layer.visible=false
	await RenderingServer.frame_post_draw
	var location="user://Sun-"+Time.get_datetime_string_from_system().replace(":","-")+"-%04d.png"%(Time.get_ticks_msec()%10000)
	var err=get_viewport().get_texture().get_image().save_png(location)
	layer.visible=back
	snapping=false
	if err==OK:
		photo_count+=1
		var in_book=book.put(location,caption24)
		note("已留影  ·  I 打开相册" if in_book else "图片已保存  ·  P 查看")
		print("Sunrun photo ",ProjectSettings.globalize_path(location))
	else:note("照片未保存  /  "+error_string(err))

func input_side()->float:
	return float(Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT))-float(Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT))

func clear_visuals():
	hover=0.
	track_pull=0.
	recoil=0.
	toast_time=0.
	flare=0.
	seals.bursts.clear()
	seals.bits.visible_instance_count=0
	for p in debris.puffs:p.n.visible=false
	orbit=false
	position_rider(.0)
	camera_pose(.0,true)
	if field:field.update_field(state.s,state.lane,.0)
	glen.pulse(clock,state.s,place.mix_level)

func tour(enter:bool):
	if free==enter:return
	free=enter
	if enter:
		saved=state
		reserve_arm=path.branch
		reserve_event=flight_events
		reserve_view=view
		reserve_light=place.amber
		reserve_hud=layer.visible
		layer.visible=true
		flight_events=0
		view=0
		hike=preload("res://leisure.gd").new(path)
		state=hike
		hike.choose(0)
		if after.ghost:after.ghost.visible=false
	else:
		state=saved
		path.branch=reserve_arm
		view=reserve_view
		flight_events=reserve_event
		place.amber=reserve_light
		layer.visible=reserve_hud
		hike=null
		saved=null
	for wing in seals.foil:wing[0].visible=not free and state.height>.01
	seals.visible=not free and not postal and not jumps30
	if fair30.is_inside_tree():fair30.visible=not free and jumps30
	if depot.is_inside_tree():depot.visible=not free and postal
	flock24.visible=cloud_run and not free
	if flock24.visible:flock24.update(state,clock,.0,cam)
	clear_visuals()

func _input(e):
	if book.opened:
		book.controls(e)
		return
	if e is InputEventKey and e.pressed and not e.echo and e.keycode==KEY_I:
		book.open()
		return
	if e is InputEventKey and e.pressed and not e.echo:
		if e.keycode==KEY_F:
			tour(not free)
			return
		if free:
			if e.keycode in [KEY_Q,KEY_E]:
				hike.choose(hike.stop+(1 if e.keycode==KEY_E else -1))
				clear_visuals()
				return
			if e.keycode==KEY_T or (hike.show and e.keycode in [KEY_SPACE,KEY_V,KEY_ESCAPE]):
				hike.show=not hike.show
				hike.reset_angle()
				clear_visuals()
				return
			if e.keycode==KEY_ESCAPE and not orbit:
				tour(false)
				return
			if e.keycode==KEY_G:return
	if e is InputEventKey and e.pressed and not e.echo:
		if e.keycode==KEY_9 and not jumps30:
			if free:tour(false)
			jumps30=true
			postal=false
			cloud_run=false
			reset()
			return
		if jumps30 and not free and not orbit:
			match e.keycode:
				KEY_G:
					auto30=not auto30
					if state.mode==0:state.start()
					note("辅助骑行  ·  你来控制空格起跳和空中侧倾" if auto30 else "手动骑行")
					return
				KEY_TAB:
					if state.s<252.:
						bywater30=not bywater30
						state.arm30=1 if bywater30 else -1
						note("辅助路线  ·  河湾" if bywater30 else "辅助路线  ·  山脊")
					return
				KEY_SPACE:
					if state.mode==2:reset()
					if state.mode==0:state.start()
					return
		if e.keycode==KEY_8 and not postal:
			if path.post_way:
				if free:tour(false)
				jumps30=false
				postal=true
				cloud_run=false
				reset()
			else:
				Engine.set_meta("start_mail27",true)
				get_tree().reload_current_scene.call_deferred()
			return
		if postal and not free and not orbit:
			match e.keycode:
				KEY_TAB:
					long_post=not long_post
					reset()
					return
				KEY_X:
					state.turn_about()
					return
				KEY_G:
					auto27=not auto27
					if state.mode==0:state.start()
					note("辅助骑行    ·    到站后按空格投信" if auto27 else "已切回手动骑行")
					return
				KEY_SPACE:
					if state.mode==2:reset()
					state.send()
					return
	if e is InputEventMouseButton and e.pressed and e.button_index==MOUSE_BUTTON_LEFT and not free and state.mode==0 and not orbit and layer.visible:
		if jumps30:
			if Rect2(165,531,352,58).has_point(e.position):state.start()
			elif Rect2(532,531,306,58).has_point(e.position):
				auto30=true
				state.start()
			elif Rect2(854,531,261,58).has_point(e.position):tour(true)
		elif postal:
			if Rect2(202,544,392,54).has_point(e.position):state.start()
			elif Rect2(604,544,261,54).has_point(e.position):
				long_post=not long_post
				reset()
			elif Rect2(875,544,204,54).has_point(e.position):tour(true)
		elif cloud_run:
			if Rect2(273,537,316,53).has_point(e.position):state.start()
			elif Rect2(603,537,193,53).has_point(e.position):tour(true)
			elif Rect2(810,537,197,53).has_point(e.position):
				cloud_run=false
				reset()
		else:
			if Rect2(312,538,367,56).has_point(e.position):state.start()
			elif Rect2(693,538,275,56).has_point(e.position):tour(true)
		return
	if free and hike.show:hike.angle(e)
	if e is InputEventKey and e.pressed and not e.echo:
		match e.keycode:
			KEY_F11:
				var window=get_window()
				window.mode=Window.MODE_WINDOWED if window.mode==Window.MODE_FULLSCREEN else Window.MODE_FULLSCREEN
			KEY_ESCAPE,KEY_4:
				if orbit:
					orbit=false
					camera_pose(0.,true)
				else:go("main")
			KEY_5:go("courier")
			KEY_6,KEY_7:
				if free:tour(false)
				postal=false
				jumps30=false
				cloud_run=e.keycode==KEY_7
				reset()
			KEY_J:save_photo()
			KEY_L:
				place.amber = not place.amber
				note("落日" if place.amber else "晴昼")
			KEY_B:
				if orbit:
					place.portrait=not place.portrait
					note("人像景深" if place.portrait else "全景对焦")
			KEY_P:OS.shell_open(ProjectSettings.globalize_path("user://"))
			KEY_G:
				if cloud_run and not free:return
				after.active=not after.active
				note("已开启纪录骑手" if after.active else "已隐藏纪录骑手")
			KEY_M:
				quiet=not quiet
				if audio:audio.mute(quiet)
			KEY_H:layer.visible=not layer.visible
			KEY_R:
				reset()
				state.start()
			KEY_C:
				if not orbit and state.mode==1:view=(view+1)%(4 if (postal or jumps30) and not free else 3)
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
					if (not cloud_run or free) and not state.jump() and state.speed<2.31:note("踩踏到 9 km/h 以上再展翼")
			KEY_W,KEY_UP:
				if state.mode==0 and not orbit:state.start()
	if orbit:
		if e is InputEventMouseMotion and e.button_mask:
			orbit_yaw-=e.relative.x*.006
			orbit_pitch=clampf(orbit_pitch+e.relative.y*.004,.055,1.23)
		if e is InputEventMouseButton and e.pressed:
			if e.button_index==MOUSE_BUTTON_WHEEL_UP:orbit_dist=maxf(1.35,orbit_dist*.89)
			if e.button_index==MOUSE_BUTTON_WHEEL_DOWN:orbit_dist=minf(6.,orbit_dist*1.12)

func go(dest:String):
	if dest=="main":Engine.set_meta("courier_left",true)
	get_tree().change_scene_to_file.call_deferred("res://"+dest+".tscn")

func position_rider(dt):
	rider.stand30=jumps30 and not free
	rider.crouch30=state.weight30() if jumps30 and not free else .0
	rider.flight30=state.flourish if jumps30 and not free else .0
	if (postal or jumps30) and not free:
		pivot.position=state.anchor+Vector3.UP*.006
		if rider.has_method("corner"):rider.corner(state.fork_angle,state.lean,state.brake)
	else:
		pivot.position=path.point(state.s,state.lane)+Vector3.UP*(.006+state.height)
	var tangent:Vector3=state.forward()
	var fall:=0.0
	if state.mode==1:
		fall=-state.lean
	pivot.basis=Basis.looking_at(tangent,Vector3.UP).rotated(tangent,-fall)
	var wave:=0.
	if state.mode==0:wave=.985
	elif state.mode==2:wave=smoothstep(.18,1.32,state.finish_timer)
	else:wave=1.-smoothstep(0.,.39,state.time)
	if (postal or jumps30) and not free and state.mode==1:wave=.0
	var springs=state.wind
	var downforce=float(springs.stage==springs.DIVING)
	if cloud_run and not free:downforce=smoothstep(.5,8.,-state.vy)
	if dt>0.:
		hover=lerpf(hover,smoothstep(.1,1.72,state.height),1.-exp(-dt*7.))
		track_pull=lerpf(track_pull,smoothstep(.0,.56,springs.power),1.-exp(-dt*6.))
		recoil=lerpf(recoil,downforce,1.-exp(-dt*9.))
	var shock=sin((1.-springs.impact/.36)*PI*2.)*springs.impact/.36
	rider.soar(0. if jumps30 and not free else hover,track_pull,recoil,shock)
	rider.pedal(dt,state.distance,state.pedal,state.steer,state.effort,wave)
	
	for sign_t in [-1.,1.]:
		var axle=pivot.position+tangent*.46*sign_t
		var l:float=axle.x-path.center_x(-axle.z)
		var under:float=state.road_contact(axle.x,-axle.z).y if (postal or jumps30) and not free else path.bank(-axle.z,l).y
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
	if free and hike.show:
		hike.look(dt,self)
		return
	if jumps30 and not free and not orbit:
		lens30.focus(self,dt,cut)
		return
	if postal and not free and not orbit:
		chase27.place_camera(self,dt,cut)
		return
	if orbit:
		var p:=Vector3(sin(orbit_yaw)*cos(orbit_pitch),sin(orbit_pitch),cos(orbit_yaw)*cos(orbit_pitch))
		follow=orbit_focus+p*orbit_dist
		target=orbit_focus
		fov=47.
	elif state.mode==0:
		follow=pos+right*(2.75+.14*sin(clock*.64))-tangent*(1.95+.14*cos(clock*.5))+Vector3.UP*1.58
		target=pos+Vector3.UP*.73
		fov=47.
		if cloud_run:
			follow=pos+right*2.15-tangent*4.34+Vector3.UP*1.54
			target=pos+tangent*1.58+right*.68+Vector3.UP*1.161
			fov=42.
	elif state.mode==2:
		var t:=smoothstep(.0,2.25,state.finish_timer)
		var orbit_a:float=t*1.165+.098*sin(state.finish_timer*.94)
		follow=pos+right*2.8*sin(orbit_a)-tangent*(4.48-2.82*t)+Vector3.UP*(1.57+.42*(1.-t))
		target=pos+Vector3.UP*.74
		fov=lerpf(57.,51.,t)
		if cloud_run:
			follow=pos+right*3.25*sin(orbit_a*.74)-tangent*(5.21-.85*t)+Vector3.UP*(1.84+.72*(1.-t))
			target=pos+tangent*1.61+Vector3.UP*1.41
			fov=lerpf(57.,48.,t)
	else:
		var speed:float=state.speed
		var move:=smoothstep(0.,1.41,state.time)
		var reach:float=lerpf(3.81,4.50,speed/17.5)
		var sm:Vector3=(path.point(s+3.)-path.point(s-3.)).normalized()
		var ahead:Vector3=path.point(s+4.)-path.point(s)
		var lane_camera:Vector3=Vector3.RIGHT*state.lane*.67
		var nose:Vector3=path.point(s)+lane_camera
		follow=nose-sm*reach+Vector3.UP*(1.861+.089*sin(state.pedal)*state.effort*.143)
		target=nose+ahead*.52+Vector3.UP*1.309
		fov=50.24+speed*.242+smoothstep(.0,.85,state.boost)*2.6
		bank=state.roll*.065
		if view==1:
			follow=pos-sm*2.69+Vector3.UP*1.07+right*(.58+state.lane*-.14)
			target=pos+Vector3.UP*.89+ahead*.43
			fov=61.
		if view==2:
			follow=path.point(s-5.9,state.lane*.35)+Vector3.UP*4.63
			target=nose+ahead*.57+Vector3.UP*1.37
			fov=55.
		var lift=smoothstep(1.32,4.22,state.height)
		if view==0:
			# Rise with the thermal but leave the horizon in frame. Anticipate the dive.
			follow-=sm*(.38*lift+.46*track_pull)
			follow.y+=lift*.53-.165*track_pull
			target.y+=clampf(state.vy*.10,-.83,.59)*lift-.39*lift
			fov+=2.4*lift+4.05*track_pull+1.16*recoil
			bank+=state.roll*lift*.106
			if cloud_run and not free:
				var wind_lift=smoothstep(.08,2.01,state.height)
				follow.y+=.93*wind_lift
				follow+=right*wind_lift*(.27+state.lane*.13)
				follow-=sm*.63*wind_lift
				target.y+=clampf(.54-state.vy*.044,-.12,1.09)*wind_lift
				if state.index<state.TOTAL:
					var aim_y=state.target_y(state.index)
					var approach=1.-smoothstep(11.,33.,state.entry(state.index)-state.s)
					target.y+=clampf((aim_y-state.height)*.134,-.52,.81)*approach
				fov+=3.7*wind_lift
				bank+=state.roll*.12
		elif view==1:
			follow.y+=lift*.34
			target.y+=.055*state.vy*lift
		follow.y+=state.height*lerpf(.57,.932,lift)
		target.y+=state.height*lerpf(.63,.91,lift)
		if state.wind.impact>0.:
			var u=state.wind.impact/.36
			var d=sin(u*TAU)*u
			follow.y+=d*.104
			target.y+=d*.042
		if move<1.:
			follow=(pos+right*2.76-tangent*1.99+Vector3.UP*1.58).lerp(follow,move)
			target=(pos+Vector3.UP*.86).lerp(target,move)
			fov=lerpf(47.,fov,move)
			if cloud_run and not free:
				var init_eye=pos+right*2.15-tangent*4.34+Vector3.UP*1.54
				follow=init_eye.lerp(nose-sm*reach+Vector3.UP*1.86,move)
				target=(pos+tangent*1.58+right*.68+Vector3.UP*1.161).lerp(nose+ahead*.52+Vector3.UP*1.309,move)
				fov=lerpf(42.,50.24+speed*.242,move)
	var local_x:float=follow.x-path.center_x(-follow.z)
	var surface:Vector3=path.bank(-follow.z,local_x)
	follow.y=maxf(follow.y,surface.y+.55)
	var a:=1. if cut or orbit else 1.-exp(-dt*16.)
	cam.position=cam.position.lerp(follow,a)
	cam.fov=lerpf(cam.fov,fov,a)
	cam.look_at(target)
	cam.rotate_object_local(Vector3.BACK,bank)
	place.reflect()
	var min_h:Vector3=path.bank(-cam.position.z,cam.position.x-path.center_x(-cam.position.z))
	min_clear=minf(min_clear,cam.position.y-min_h.y)

func relay_notice():
	var g=state
	if g.soaring and not prior_flight:audio.catch_air(0)
	if prior_land!=g.landed:
		audio.catch_air(2)
		debris.landing(pivot.position)
	prior_land=g.landed
	prior_flight=g.soaring
	if g.event.is_empty():return
	var e=g.event
	g.event={}
	if e.kind==3 and e.i==g.COUNT and g.mode==2:
		audio.bell(true)
		var prev=records24.get(g.arm,[0,9999.,0])
		crown=g.points>prev[0] or (g.points==prev[0] and g.time<prev[1])
		if crown and not automated:
			records24[g.arm]=[g.points,g.time,g.hit]
			var file=FileAccess.open("user://ray_flight_%d.json"%g.arm,FileAccess.WRITE)
			if file:
				file.store_string(JSON.stringify(records24[g.arm]))
				file.close()
		return
	if e.kind>0:
		seals.open(pivot.position+Vector3.UP*1.18,g.LEVELS[e.i]==0)
		audio.bell(true)
		if e.trio:audio.catch_air(2)
		flash=("全队加速" if e.trio else ("正中" if e.kind==2 else "归队"))+"    +%d"%e.gain
		flare=1.12
	else:
		audio.bell(false)
		flash="错过了    再靠左一点" if e.lane>g.guide(e.i) else "错过了    再靠右一点"
		if e.dy>g.SAFE_Y:flash="错过了    起飞太晚" if g.LEVELS[e.i] else "错过了    记得松手"
		flare=.94

func handle_notice():
	if state.event.is_empty():return
	var e=state.event
	event_log.append(e.duplicate())
	if event_log.size()>100:event_log.pop_front()
	if e.kind>0 and e.kind<3:
		var p=path.point(path.GATES[e.i],path.HAND[e.i]*1.29)+Vector3.UP*(2.37 if e.air else 1.08)
		seals.open(p,e.air)
		audio.bell(true)
		var skill="展翼" if e.air else ("正中" if e.kind==2 else "采集")
		flash="%s   × %d      %d 分"%[skill,state.combo,state.points]
		flare=1.03
	elif e.kind<0:
		flash="稍早按空格展翼" if e.air and e.side else ("贴地拾取金风轮" if e.side else "靠向风轮那一侧")
		flare=1.38
		audio.bell(false)
	elif e.kind==3:
		audio.bell(true)
		after.record(state,not automated)
	state.event={}

func flight_notice():
	var a=state.wind
	while flight_events<a.history.size():
		var e=a.history[flight_events]
		flight_events+=1
		match e.label:
			"lift":
				audio.catch_air(0)
			"ring":
				seals.open(pivot.position+Vector3.UP*1.15,true)
				flash="穿过金环    +200 分"
				flare=.65
				audio.catch_air(1)
			"surge":
				flash="压翼加速    +150 分"
				flare=1.34
				debris.landing(pivot.position)
				audio.catch_air(2)
			"short","wide","late","slow":
				flash={"short":"空格要按到穿环","wide":"对准金环中心","late":"穿环后立即松开空格","slow":"踩踏加速再穿环"}[e.label]
				flare=1.65

func _process(dt):
	if book.opened:
		overlay.queue_redraw()
		return
	counter+=1
	var delta:=minf(dt,.0667)
	screen_t+=delta
	toast_time=maxf(.0,toast_time-delta)
	if tester:tester.drive(delta)
	place.shift(delta,orbit,orbit_dist,summit)
	if not orbit:
		clock+=delta
		if not quick and not (free and hike.show) and (state.mode==1 or state.mode==2):
			var n:=maxi(1,ceili(delta*120.))
			var push:=float(Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP))
			var slow:=float(Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN))
			var turn:=input_side()
			if postal and not free and auto27 and state.mode==1:
				var assist=preload("res://postal_assist.gd").guide(state)
				if turn==.0:turn=assist.x
				if push==.0 and slow==.0:
					push=assist.y
					slow=assist.z
			if jumps30 and not free and auto30 and state.mode==1 and not state.airborne:
				var support=state.pilot30()
				if test30 and "track30" in flags and ((turn!=0. or push!=0. or slow!=0.) or counter%8==0):
					print("IN30 ",[counter,state.s,turn,push,slow,state.yaw,state.lane,support.x,state.speed,state.steer])
				if turn==.0:turn=support.x
				if push==.0 and slow==.0:
					push=support.y
					slow=support.z
			var hold=Input.is_key_pressed(KEY_SPACE)
			for i in n:
				if free:hike.coast(delta/n,turn,push,slow)
				else:state.tick(delta/n,turn,push,slow,hold)
			if not free:
				if jumps30:reward30()
				elif postal:mail_notice()
				elif cloud_run:relay_notice()
				else:
					handle_notice()
					flight_notice()
		position_rider(delta)
		if jumps30 and not free:
			fair30.update30(state,clock,delta,pivot)
		elif postal and not free:
			depot.update_posts(state,clock,pivot,cam)
		elif not free:
			seals.update(clock,delta,state)
			if cloud_run:flock24.update(state,clock,delta,cam)
			else:after.ride(delta,state)
		if not (free and hike.show):debris.ride(delta,state,pivot)
		flare=maxf(0.,flare-delta)
		if mills:mills.update_mills(clock)
		if shore:shore.update_shore(clock)
		glen.pulse(clock,state.s,place.mix_level)
		if passway:passway.update_pass(clock)
		if field:field.update_field(hike.SITE[hike.stop] if free and hike.show else state.s,state.lane,delta)
		if summit:summit.update_summit(clock)
		audio.ride(delta,state)
		if free and hike.show:
			audio.wheel.volume_db=-55.
			audio.wind.volume_db=-18.
		if (film or replay) and state.mode==2 and state.finish_timer>2.31:
			audio.fade_out(smoothstep(2.31,2.94,state.finish_timer))
	camera_pose(delta)
	if final_gate:
		final_gate.visible=not ((postal or jumps30) and not free)
		if final_gate.visible:final_gate.update_finish(clock,state)
	overlay.queue_redraw()
	if tester:tester.after_frame()

func reward30():
	var g=state
	if g.event.is_empty():return
	var evnt=g.event
	g.event={}
	if evnt.kind==4:
		audio.catch_air(1)
		return
	if evnt.kind==5:
		audio.bell(evnt.good>0)
		return
	if evnt.kind!=6:return
	audio.bell(true)
	crown=g.points>record30[0] or (g.points==record30[0] and g.journey_end<record30[1])
	if automated:crown=false
	if crown:
		record30=[g.points,g.journey_end]
		var f=FileAccess.open("user://wind_jump30.json",FileAccess.WRITE)
		if f:
			f.store_string(JSON.stringify(record30))
			f.close()
func mail_notice():
	var g=state
	if g.event.is_empty():return
	var kind=g.event.kind
	g.event={}
	if kind<0:
		audio.bell(false)
		return
	audio.bell(true)
	if kind!=2:return
	var idx=int(g.long_trip)
	var old=best27[idx]
	crown=g.points>old[0] or (g.points==old[0] and g.journey_end<old[1])
	if automated:crown=false
	if crown and not automated:
		best27[idx]=[g.points,g.journey_end]
		var suffix="valley" if idx else "return"
		var file=FileAccess.open("user://windmail27_"+suffix+".json",FileAccess.WRITE)
		if file:
			file.store_string(JSON.stringify(best27[idx]))
			file.close()
func fake(code:int,down:bool=true):
	var e:=InputEventKey.new()
	e.keycode=code
	e.pressed=down
	Input.parse_input_event(e)
	Input.flush_buffered_events()
func tap(code:int):
	fake(code)
	fake(code,false)
