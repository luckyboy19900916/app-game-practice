extends RefCounted
# Keep the six newest postcards in memory only while the book is open.
# The original full-resolution PNGs survive page turnover.
const FILE="user://windvale_album24.json"
const STOPS=preload("res://leisure.gd").SIGNS
const SITES=preload("res://leisure.gd").SITE
var items=[]
var textures=[]
var opened=false
var focus=-1
var show_after=true
var ui
var host
var stored=""
var glow_until=0
var busy=false
var paper=Color("#fff7de")
var dark=Color("#133232")
func prepare(h):
	host=h
	ui=h.overlay
	read()
func read():
	items=[]
	if not FileAccess.file_exists(FILE):return
	var list=JSON.parse_string(FileAccess.get_file_as_string(FILE))
	if typeof(list)!=TYPE_ARRAY:return
	for entry in list:
		if items.size()==6:break
		if typeof(entry)!=TYPE_DICTIONARY or not entry.has_all(["file","line","caption"]):continue
		if typeof(entry.file)!=TYPE_STRING or typeof(entry.line)!=TYPE_STRING or typeof(entry.caption)!=TYPE_STRING:continue
		if not entry.file.begins_with("Sun-") or entry.file.get_file()!=entry.file or not entry.file.ends_with(".png"):continue
		if entry.line.length()>72 or entry.caption.length()>28:continue
		if FileAccess.file_exists("user://"+entry.file):items.append(entry)

func label():
	var h=host
	var s=h.state
	var near_id=0
	for i in 7:
		if absf(s.s-SITES[i])<absf(s.s-SITES[near_id]):near_id=i
	var title=STOPS[h.hike.stop] if h.free else STOPS[near_id]
	var color_clock="暮色" if h.place.mix_level>.61 else "晴昼"
	if s.s>=260. and s.s<393. and not h.free:title="河湾航线" if s.arm==1 else "山脊航线"
	if s.mode==2 and not h.free:title="全员归队" if h.cloud_run and s.hit==15 else "抵达风车镇"
	var lines="%03d M    /    %02d KM/H    /    %.1f M"%[roundi(s.s),roundi(s.speed*3.6),s.height]
	return {"caption":color_clock+"  ·  "+title,"line":lines}

func put(path:String,info:Dictionary):
	info["file"]=path.get_file()
	items.push_front(info)
	if items.size()>6:items.resize(6)
	var file=FileAccess.open(FILE,FileAccess.WRITE)
	if not file:return false
	file.store_string(JSON.stringify(items))
	file.close()
	return true
func open():
	if host.snapping or busy:return
	read()
	textures=[]
	var valid=[]
	for data in items:
		var im=Image.load_from_file("user://"+data.file)
		if im==null or im.is_empty():continue
		if im.get_width()>2048:im.resize(1920,maxi(1,roundi(im.get_height()*1920./im.get_width())),Image.INTERPOLATE_LANCZOS)
		im.generate_mipmaps()
		textures.append(ImageTexture.create_from_image(im))
		valid.append(data)
	items=valid
	focus=-1
	opened=true
	show_after=host.layer.visible
	host.layer.visible=true
	host.audio.mute(true)
	ui.queue_redraw()

func close():
	opened=false
	focus=-1
	textures=[]
	host.audio.mute(host.quiet)
	host.layer.visible=show_after
	host.note("收好相册   ·   I 随时翻看")
	ui.queue_redraw()
func export():
	if busy or textures.is_empty():return
	busy=true
	ui.queue_redraw()
	await RenderingServer.frame_post_draw
	var path="user://Windvale-"+Time.get_datetime_string_from_system().replace(":","-")+"-%d.png"%Time.get_ticks_msec()
	var code=host.get_viewport().get_texture().get_image().save_png(path)
	stored=path if code==OK else ""
	glow_until=Time.get_ticks_msec()+1760
	busy=false
	print("ALBUM_EXPORT ",path.get_file()," status ",code)

func controls(e):
	if busy:return
	if e is InputEventKey and e.pressed and not e.echo:
		var c=e.keycode
		if c==KEY_I:close()
		elif c==KEY_ESCAPE or c==KEY_BACKSPACE:
			if focus>=0:focus=-1
			else:close()
		elif c==KEY_J:export()
		elif c==KEY_P:OS.shell_open(ProjectSettings.globalize_path("user://"))
		elif c==KEY_SPACE:focus=-1 if focus>=0 or items.is_empty() else 0
		elif not items.is_empty():
			if c>=KEY_1 and c<=KEY_6 and c-KEY_1<items.size():
				focus=c-KEY_1 if focus!=c-KEY_1 else -1
			elif c in [KEY_LEFT,KEY_RIGHT]:
				focus=posmod((focus if focus>=0 else 0)+(1 if c==KEY_RIGHT else -1),items.size())
	if e is InputEventMouseButton and e.pressed:
		if e.button_index==MOUSE_BUTTON_RIGHT or e.position.y>=656.:
			if focus>=0:focus=-1
			else:close()
		elif e.button_index==MOUSE_BUTTON_LEFT:
			if focus>=0:focus=-1
			else:
				for i in items.size():
					if slot(i).has_point(e.position):focus=i
		elif e.button_index in [MOUSE_BUTTON_WHEEL_UP,MOUSE_BUTTON_WHEEL_DOWN] and not items.is_empty():
			focus=posmod(maxi(focus,0)+(1 if e.button_index==MOUSE_BUTTON_WHEEL_DOWN else -1),items.size())
	ui.queue_redraw()

func slot(i:int):
	return Rect2(46+401*(i%3),85+284*floori(i/3.),385,268)
func print_image(i:int,r:Rect2):
	var photo=textures[i]
	var frame=Vector2(photo.get_width(),photo.get_height())
	var ratio=minf(r.size.x/frame.x,r.size.y/frame.y)
	var rect=Rect2(r.get_center()-frame*ratio*.5,frame*ratio)
	ui.draw_rect(r,dark)
	ui.draw_texture_rect(photo,rect,false)

func draw():
	var hour=Time.get_ticks_msec()
	ui.draw_rect(Rect2(0,0,1280,720),Color("#0c2629f5"))
	ui.manta_mark(Vector2(72,45),24.,ui.ICE,dark)
	ui.txt("风谷相册",113,57,29,paper,-1)
	ui.txt("W I N D V A L E      /      F L I G H T     L O G",274,54,14,ui.ICE,-1,ui.num)
	ui.txt("%02d   /   06"%items.size(),1220,56,22,paper,1,ui.num)
	ui.draw_line(Vector2(46,71),Vector2(1234,71),ui.SOFT,1.,true)
	if focus<0:
		for i in 6:
			var r=slot(i)
			var p=r.position
			if i>=items.size():
				ui.draw_rect(r,Color("#194044"))
				ui.draw_rect(r.grow(-6.),Color("#315255"),false,1.)
				ui.manta_mark(r.get_center()-Vector2(0,28),32.,Color("#527274"),dark)
				ui.txt("J 留影   ·   第 %d 张"%(i+1),p.x+192,p.y+171,16,ui.SOFT)
				continue
			ui.draw_rect(r,paper)
			print_image(i,Rect2(p+Vector2(8,8),Vector2(369,207.56)))
			ui.txt(items[i].caption,p.x+13,p.y+241,17,dark,-1)
			ui.txt(items[i].line,p.x+13,p.y+258,12,Color("#456667"),-1,ui.num)
			ui.draw_circle(p+Vector2(353,242),16.,Color("#ba512f"),true,-1,true)
			ui.txt(str(i+1),p.x+353,p.y+248,16,paper,0,ui.num)
	else:
		ui.draw_rect(Rect2(186,84,908,562),paper)
		print_image(focus,Rect2(196,94,888,499.5))
		ui.txt(items[focus].caption,211,628,20,dark,-1)
		ui.txt(items[focus].line,997,627,16,dark,1,ui.num)
		ui.manta_mark(Vector2(1043,618),21.,Color("#ba512f"),paper)
	if not busy:
		var line="1 – 6 或点击放大      ←  → 翻页     J 导出这一页     P 打开目录      I 继续骑行"
		if focus>=0:line="点照片回到六格     ←  → 翻页     J 导出明信片     P 打开目录      I 继续骑行"
		if textures.is_empty():line="先按 I 返回骑行，再按 J 留影。这里会保留最近的六张照片。"
		if hour<glow_until:line="已保存   ·   P 打开照片目录" if stored!="" else "保存失败，请确认目录可写"
		ui.txt(line,640,690,18,paper)
	else:
		ui.txt("向 阳 风 谷        /        云 鳐 归 队",640,689,17,ui.ICE)
