extends Node3D
# Independent red panda challenge. Coordinates are relative to the kite except
# camera placement and the two swept wingtips, which use world space.
const ROLL_TIME=1.12
const BONUS=320
var game
var enabled=false
var board=Node3D.new()
var rider=preload("res://pilot.gd").new()
var cloth=preload("res://silk.gd").new()
var gauge=preload("res://timing.gd").new()
var swoosh=AudioStreamPlayer.new()
var spins=0
var wins=0
var ring=-1
var turn=0.
var phase=0.
var direction=1.
var twist=0.
var age=0.
var grin=0.
var at_start=Vector3.ZERO
var start_cam=Vector3.ZERO
var start_look=Vector3.ZERO
var start_fov=46.
var from_preview=false
var end_cam=Vector3.ZERO
var end_focus=Vector3.ZERO
var end_fov=50.
var aim=0.
var clearance=999.
var lines=[[],[]]
var strokes=[]
var last_roll=0.

func setup(g):
	game=g
	game.kite.add_child(self)
	game.hud.add_child(gauge)
	gauge.mouse_filter=Control.MOUSE_FILTER_IGNORE
	add_child(board)
	board.rotation.x=.24
	board.position=Vector3(0,.158,.02)
	deck()
	board.add_child(rider)
	rider.setup()
	# A soft, pilot-only bounce from the sunlit paper lifts the face
	# when the character turns away from the valley sun.
	isolate(rider)
	var bounce=OmniLight3D.new()
	bounce.position=Vector3(1.15,1.47,1.26)
	bounce.light_color=Color("#ffebcf")
	bounce.light_energy=1.18
	bounce.omni_range=3.7
	bounce.light_cull_mask=8
	bounce.shadow_enabled=false
	add_child(bounce)
	add_child(cloth)
	cloth.setup()
	noise()
	for i in 2:
		var m=game.part(game,ImmediateMesh.new(),"#ffe59c" if i==0 else "#aafffa",Vector3.ZERO)
		m.layers=2
		m.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		strokes.append(m)
	disable()

func isolate(n:Node):
	if n is GeometryInstance3D:n.layers=9
	for child in n.get_children():isolate(child)

func deck():
	# A shallow, laminated bamboo platform under the feet. The grip follows
	# the slant of the central spar, with inset brass pegs.
	for layer in 4:
		var plate=CylinderMesh.new()
		plate.radial_segments=40
		plate.height=[.066,.017,.02,.005][layer]
		plate.top_radius=1.
		plate.bottom_radius=.9 if layer==0 else 1.
		var radius=[.392,.398,.374,.345][layer]
		var y=[-.073,-.034,-.016,-.0035][layer]
		var shade=["#5b3328","#fec369","#a9532e","#184859"][layer]
		game.part(board,plate,shade,Vector3(0,y,0),Vector3(radius,1.,1.48*radius))
	for i in 10:
		var a=TAU*i/10.
		game.part(board,game.mesh_type("sphere"),"#ffe192",Vector3(.314*cos(a),.002,.478*sin(a)),Vector3(.033,.017,.033))
	for i in [-1.,1.]:
		for j in [-1.,1.]:
			game.part(board,game.mesh_type("stem"),"#a76e34",Vector3(.222*i,-.085,.248*j),Vector3(.052,.115,.052))

func noise():
	# Aerodynamic buffeting in two vented bursts, one for each wing.
	add_child(swoosh)
	var sample=AudioStreamWAV.new()
	sample.mix_rate=22050
	sample.format=AudioStreamWAV.FORMAT_16_BITS
	var rnd=RandomNumberGenerator.new()
	rnd.seed=5562
	var data=PackedByteArray()
	data.resize(22050*2)
	var lo=0.
	var hi=0.
	for i in 22050:
		var x=i/22050.
		var weight=exp(-pow((x-.34)/.142,2))+.56*exp(-pow((x-.71)/.128,2))
		hi=lerpf(hi,rnd.randf_range(-1.,1.),.052+.21*weight)
		lo=lerpf(lo,hi,.016)
		data.encode_s16(2*i,int(19000*(hi-lo)*weight))
	sample.data=data
	swoosh.stream=sample

func disable():
	enabled=false
	visible=false
	from_preview=false
	gauge.hide()
	if swoosh.is_inside_tree():swoosh.stop()
	for s in strokes:s.hide()

func reset():
	visible=enabled
	turn=0.
	phase=0.
	twist=0.
	ring=-1
	spins=0
	wins=0
	age=0.
	grin=0.
	aim=0.
	clearance=999.
	last_roll=0.
	lines=[[],[]]
	gauge.hide()
	for s in strokes:
		s.hide()
		s.mesh.clear_surfaces()

func preview(dt):
	age+=dt
	var k=game.kite
	k.position=at_start+Vector3(.042*sin(age*1.4),.104*sin(age*2.61),.06*cos(age*2.))
	k.rotation=Vector3(-.26+.045*sin(age*2.23),-.09+.045*sin(age*.98),.058*sin(age*2.1)-.072)
	grin=1.
	dress(dt,0.,5.,0.)
	game.ribbons(dt)
	var c=game.cam
	var a=.90+.14*cos(age*.78)
	start_cam=k.position+Vector3(3.28*sin(a),1.43+.17*sin(age*.83),3.28*cos(a))
	start_look=k.position+Vector3(-.10,.51,0)
	start_fov=43.8
	c.position=start_cam
	c.look_at(start_look)
	c.fov=start_fov

func eta():
	if game.mode!="fly" or game.index>=7:return 99.
	return (game.kite.position.z-game.GATES[game.index].z)/maxf(1.,game.speed)

func press():
	if not enabled or game.mode!="fly" or game.index<2 or game.index>5:return
	if turn>0. or ring==game.index:return
	ring=game.index
	turn=.000001
	spins+=1
	direction=-1. if (game.dx>.1 or (absf(game.dx)<=.1 and ring%2==0)) else 1.
	if not game.muted and not game.verify and not game.qa:swoosh.play()

func flight(dt):
	age+=dt
	phase=0.
	twist=0.
	if turn>0.:
		turn+=dt
		phase=clampf(turn/ROLL_TIME,0.,1.)
		twist=direction*TAU*smoothstep(0.,1.,phase)
		if phase>=1.:
			turn=0.
			phase=0.
			twist=0.
	var k=game.kite
	# The roll is local to the kite. The chase camera stays level.
	k.rotate_object_local(Vector3.BACK,twist)
	last_roll=sin(PI*phase)
	grin=1.-smoothstep(.04,.61,age) if from_preview else 0.
	dress(dt,clampf(-game.roll*1.82,-1.,1.),game.speed,last_roll)
	vortices(dt)
	if turn>0.:
		for side in [-1,1]:
			var wing=k.to_global(game.sail(1.,.6,side))
			clearance=minf(clearance,wing.y-game.height(wing))

func dress(dt,bank,speed,power):
	rider.pose(dt,bank,power,grin,phase)
	var neck=to_local(rider.scarf_anchor.global_position)
	cloth.step(dt,neck,speed,bank,power,phase)

func vortices(dt):
	# Traces of the actual wing tips, in world space. They draw a double
	# helix only when the player rotates the kite.
	for i in 2:
		var strip=strokes[i]
		var mesh=strip.mesh
		mesh.clear_surfaces()
		var samples=lines[i]
		if turn>0.:
			samples.append([game.kite.to_global(game.sail(1.,.47,i*2-1)),age])
		while not samples.is_empty() and age-samples[0][1]>.47:samples.pop_front()
		strip.visible=samples.size()>=2
		if not strip.visible:continue
		mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
		for j in samples.size():
			var p=samples[j][0]
			var dir=(samples[mini(j+1,samples.size()-1)][0]-samples[maxi(j-1,0)][0]).normalized()
			var width=dir.cross((game.cam.position-p).normalized()).normalized()*.035*maxf(0.,1.-(age-samples[j][1])/.47)
			mesh.surface_add_vertex(p-width)
			mesh.surface_add_vertex(p+width)
		mesh.surface_end()

func follow():
	var c=game.cam
	var k=game.kite.position
	var high=smoothstep(-16.,-6.,k.z)
	var weight=last_roll*last_roll
	var target=k+Vector3(-game.roll*.35,.79-.04*high-1.24*weight,-.99)
	var closer=.795+.123*weight
	c.position=c.position.lerp(k,1.-closer)
	c.position.y=maxf(c.position.y,game.height(c.position)+1.24)
	if from_preview and age<1.13:
		var t=smoothstep(0.,1.13,age)
		c.position=start_cam.lerp(c.position,t)+Vector3(0,.45*sin(PI*t),0)
		target=(start_look+k-at_start).lerp(target,t)
		c.position+=Vector3(0,0,k.z-at_start.z)*(1.-t)
		c.position.y=maxf(c.position.y,game.height(c.position)+1.)
		c.fov=lerpf(start_fov,52.+7.*high,t)
	else:c.fov=52.+7.*high+weight*3.1+2.3*game.thrust
	c.look_at(target)
	c.rotation.z=game.roll*-.073+direction*.036*sin(phase*TAU)
	end_cam=c.position
	end_fov=c.fov
	end_focus=target

func judge(exact:bool):
	if game.index<2 or game.index>5:return
	if game.index==ring and phase>=.36 and phase<=.64 and game.kite.basis.y.y<-.23:
		wins+=1
		game.points+=BONUS
		game.feedback=("倒悬正中" if exact else "倒悬穿环")+"   +320    ·    %d / 4"%wins
	elif game.index==ring:
		game.feedback="起转早了    ·    稍晚再按" if phase>.64 or phase==0. else "起转晚了    ·    提前一点"

func finish(dt):
	age+=dt
	aim+=dt
	grin=smoothstep(.42,1.53,aim)
	var c=game.cam
	var k=game.kite
	var t=smoothstep(.09,2.0,aim)
	k.rotation.z=lerpf(k.rotation.z,.063*sin(aim*2.),minf(1.,dt*4.))
	k.rotation.y=lerpf(k.rotation.y,-.08,minf(1.,dt*4.))
	dress(dt,0.,4.4,0.)
	game.ribbons(dt)
	c.position=end_cam.lerp(k.position+Vector3(2.8,1.54,1.73),t)
	c.fov=lerpf(end_fov,44.,t)
	c.look_at(end_focus.lerp(k.position+Vector3(0,.44,0),t))

func ui():
	var fly=game.mode=="fly"
	var playable=fly and game.index>=2 and game.index<6
	game.title.text="04    /    小枫    ·    云上翻飞"
	game.badge.text="倒悬穿环    %d / 4"%wins
	game.result.visible=game.mode in ["ready","done"]
	gauge.set_state(eta(),phase,playable,ring==game.index or turn>0.,game.kite.basis.y.y<-.3,wins)
	if game.mode=="ready":
		game.result.text="空格起飞    ·    和小枫一起翻过风环"
		game.tip.text="A / D  转向      第 3 至 6 环  ·  白点进金区时按空格      V  环绕镜头      Esc  其他路线"
	elif game.mode=="done":
		game.result.text="倒悬 %d / 4     ·     风环 %d / 7     ·     %d 分     ·     %.1f 秒"%[wins,game.hits,game.points,game.elapsed]
		game.tip.text="R  再飞一次      4  回到起点      V  环绕镜头      Esc  其他路线"
	elif playable:
		game.tip.text="正在翻转   ·   V  定格环绕" if turn>0. else ("空格   ·   现在翻转！" if gauge.valid else "等白点进入金区   ·   按空格翻转")
		if ring==game.index and turn==0.:game.tip.text="本环已翻转    ·    A / D  调整方向"
		var rim=game.rings[game.index].get_child(0)
		rim.material_override.albedo_color=Color("#61ffe9" if gauge.valid and turn==0. else "#ffad1d")
	elif fly:
		game.tip.text="A / D  转向      W / S  调速      第 3 环开始翻转" if game.index<2 else "朝最后一个风环飞去    ·    A / D  转向"
