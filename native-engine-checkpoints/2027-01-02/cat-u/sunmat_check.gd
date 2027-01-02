extends Node
## Run in an imported Godot 4.8 copy with res://sunmat.tscn -- --verify-sun.
## --pictures additionally saves PNGs to the project root on a real renderer.
var game
var m
var pics:=false
var errors:Array[String]=[]
var rounds:=0
var contacts:=0
var id:=-2

func ensure(ok:bool,msg:String)->void:
	if not ok:
		errors.append(msg)
		push_error(msg)

func advance(seconds:float)->void:
	for j in ceili(seconds*20):game._advance(.05)

func settle()->void:
	for k in 120:
		if game._ready_for_input():break
		game._advance(.05)
	ensure(game._ready_for_input(),"not ready")
	advance(.1)

func image_at(label:String)->void:
	if not pics or rounds>0:return
	await RenderingServer.frame_post_draw
	game.get_viewport().get_texture().get_image().save_png("res://"+label+".png")

func send(kind:String,p:Vector2)->void:
	var e
	if id>=0:
		e=InputEventScreenDrag.new() if kind=="move" else InputEventScreenTouch.new()
		e.index=id
	else:
		e=InputEventMouseMotion.new() if kind=="move" else InputEventMouseButton.new()
		if kind!="move":e.button_index=MOUSE_BUTTON_LEFT
	if kind!="move":e.pressed=kind=="down"
	e.position=p
	game._input(e)

func press(key:Key)->void:
	var k:=InputEventKey.new()
	k.keycode=key;k.pressed=true
	if key==KEY_R:game._unhandled_key_input(k)
	else:game._input(k)

func grip(i:int,edge:bool=false)->void:
	var center:Vector2=game.camera.unproject_position(game.cast.targets[i].global_position)
	var p:Vector2=center
	if m.pick_cat(game.camera,p)!=i:
		for n in 240:
			p=center+Vector2.from_angle(n*2.4)*sqrt(float(n))*4.
			if m.pick_cat(game.camera,p)==i:break
	if edge:
		for k in 320:
			p.x+=2.
			if m.pick_cat(game.camera,p)!=i:break
	send("down",p)
	ensure(m._held_index==i,"miss "+str(i)+" "+str(p))
	if edge:ensure(game.edge_pick>0,"missed edge")

func drag(i:int,target:Vector3,edge:bool=false)->Vector2:
	grip(i,edge)
	var pixel:Vector2=m.drag_target_pixel(game.camera,i,target)
	send("move",pixel);advance(.4)
	ensure(m.dragging_index==i,"lost drag "+str(i))
	return pixel

func check_board(expected:int)->void:
	var mask:=0
	var placed:=0
	for i in 5:
		ensure((m.placed_masks[i]&mask)==0,"overlap")
		mask|=m.placed_masks[i]
		if m.placed[i]:
			placed+=1
			ensure(m.visible_cats[i] and m.positions[i].distance_to(m.home(i))<.001,"floating "+str(i)+" "+str(m.positions[i])+" vs "+str(m.home(i)))
		else:
			ensure(m.placed_masks[i]==0,"stray mask")
	ensure(mask==m.occupancy and placed==expected and game.stage==expected,"wrong count")
	ensure(m.dragging_index<0 and m._held_index<0 and m._pointers.is_empty(),"stuck pointer")
	ensure(not game.puzzle_hint_on and game.puzzle_hint_mask==0,"hint activated")
	ensure(game.room_kinetics.failures.is_empty(),"contact failure")

func put(i:int,count:int)->void:
	var before:int=game.room_kinetics.contacts.size()
	var p:=drag(i,m.home(i))
	send("up",p);settle()
	check_board(count)
	ensure(game.room_kinetics.contacts.size()==before+1,"missing first contact")
	contacts+=game.room_kinetics.contacts.size()-before

func run(host)->void:
	game=host;m=game.motion
	pics=OS.get_cmdline_user_args().has("--pictures")
	ensure(game.mute_switch.button_pressed,"not muted")
	advance(.4)
	await image_at("start")
	for k in 5:
		id=-2 if k%2==0 else 4
		check_board(0)
		var p:=drag(0,m.home(0)+Vector3(1.3,0,0),true)
		await image_at("outside")
		send("up",p);settle();check_board(0)
		p=drag(0,m.home(0))
		game.notification(NOTIFICATION_WM_WINDOW_FOCUS_OUT if k%2==0 else NOTIFICATION_APPLICATION_FOCUS_OUT)
		send("up",p);settle();check_board(0)
		put(0,1)
		p=drag(1,m.root_for(1,Vector2i(2,0)))
		send("up",p);settle();check_board(1)
		ensure("压" in game.last_return,"missing overlap text")
		for i in range(1,5):
			put(i,i+1)
			if i==2:await image_at("three")
		ensure(m.occupancy==65535,"not full")
		await image_at("full")
		var take:int=4-k
		var old:int=m.placed_masks[take]
		press(KEY_Z if k==0 else KEY_1+take)
		settle();check_board(4)
		ensure(m.occupancy==65535-old and m.active_index==take,"wrong retrieval")
		put(take,5)
		print("SUNMAT round ",k+1," contacts ",contacts," mask ",m.occupancy," errors ",errors.size())
		press(KEY_R);advance(.2)
		check_board(0)
		rounds+=1
		if not errors.is_empty():break
	print("SUNMAT result ",rounds," ",contacts," ",errors)
	get_tree().quit(0 if errors.is_empty() else 1)
