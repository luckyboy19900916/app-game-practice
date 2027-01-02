extends Node
# Flight and pilot transforms remain unchanged while the user moves the camera.
var game
var on=false
var saved:Transform3D
var saved_fov=50.
var origin=Vector3.ZERO
var initial=Vector3.ZERO
var yaw=0.
var tilt=0.
var distance=4.
var mix_in=0.
var stored_db=-12.

func toggle():
	if on:
		close()
		return
	if not game.aero.enabled:return
	on=true
	saved=game.cam.transform
	saved_fov=game.cam.fov
	origin=game.kite.to_global(Vector3(0.,.5,0.))
	var delta=game.cam.position-origin
	yaw=atan2(delta.x,delta.z)
	distance=delta.length()
	tilt=asin(clampf(delta.y/distance,-.99,.99))
	initial=Vector3(yaw,tilt,distance)
	mix_in=0.
	stored_db=game.wind_player.volume_db
	game.wind_player.volume_db=-30.
	game.aero.swoosh.stream_paused=true

func close():
	if not on:return
	on=false
	game.cam.transform=saved
	game.cam.fov=saved_fov
	game.wind_player.volume_db=stored_db
	game.aero.swoosh.stream_paused=false
	game.update_ui()

func move_camera(e):
	if e is InputEventMouseMotion and e.button_mask:
		yaw-=e.relative.x*.007
		tilt=clampf(tilt+e.relative.y*.006,-.87,1.26)
	if e is InputEventMouseButton and e.pressed:
		if e.button_index==MOUSE_BUTTON_WHEEL_UP:distance=maxf(2.,distance*.9)
		if e.button_index==MOUSE_BUTTON_WHEEL_DOWN:distance=minf(8.4,distance/.9)

func position_camera(dt:float):
	mix_in=minf(mix_in+dt*4.,1.)
	var dir=Vector3(sin(yaw)*cos(tilt),sin(tilt),cos(yaw)*cos(tilt))
	var q=origin+dir*distance
	# Sweep the line of sight inward to avoid buildings and banks.
	for i in range(2,22):
		var test=origin+dir*distance*float(i)/21.
		if test.y<game.height(test)+.42 or game.blocked(test):
			q=origin+dir*maxf(1.44,distance*float(i-1)/21.)
			break
	q.y=maxf(q.y,game.height(q)+.36)
	game.cam.position=q
	game.cam.look_at(origin)
	game.cam.fov=lerpf(saved_fov,47.,smoothstep(0.,1.,mix_in))
	game.title.text="环绕镜头    /    暂停飞行"
	game.badge.text="H   隐藏界面"
	game.pulse.hide()
	game.result.hide()
	game.score_label.hide()
	game.aero.gauge.hide()
	game.tip.text="鼠标拖动  环绕     ·     滚轮  调远近     ·     V  继续飞行"
	game.update_air(0.)

func drag(dx,dy):
	var motion=InputEventMouseMotion.new()
	motion.button_mask=MOUSE_BUTTON_MASK_LEFT
	motion.relative=Vector2(dx,dy)
	Input.parse_input_event(motion)
	Input.flush_buffered_events()

func show_pass(t):
	# Drive a real drag around the suspended pilot for the automated demo.
	var q=smoothstep(0.,.39,t)*(1.-smoothstep(.61,1.,t))
	var wish=initial.lerp(Vector3(2.29,-.32,3.42),q)
	drag((yaw-wish.x)/.007,(wish.y-tilt)/.006)
	distance=wish.z
