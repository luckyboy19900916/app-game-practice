extends "res://skyhud.gd"
const Post=preload("res://postal_survey.gd")
const FOG=Color("#0a2b32e9")
const WHEAT=Color("#ffe79d")
const AQUA=Color("#81f5d2")
const BORDER=Color("#fff4c581")
const HOT=Color("#ff9164")
func tag27(x:float,y:float,w:float,label:String):
	card(x,y,w,43,FOG,21.)
	txt(label,x+.5*w,y+28,17,WHITE)
func heading_icon(p:Vector2,a:float,d:float,col:Color):
	var n:=Vector2(sin(a),-cos(a))
	var side:=n.orthogonal()
	polygon([p+n*d,p+(side*.684-n*.685)*d,p-n*.31*d,p+(-side*.684-n*.685)*d],col)
func road_line(g,ctr:Vector2,st:float,l:float,dir:float)->Vector2:
	var world:=Vector2(g.road.center_x(st)+l-g.world_x,g.s-st)
	return ctr+world.rotated(-dir)*2.78
func guide_map(g):
	# Moving, heading-up paper map with the two actual forks and every turnout.
	var ctr:=Vector2(1180,609)
	draw_circle(ctr,77.,FOG,true,-1,true)
	draw_circle(ctr,72.4,Color("#6e9569"),true,-1,true)
	draw_arc(ctr,74.7,0.,TAU,72,BORDER,1.37,true)
	var dir:float=g.yaw
	var p:=Vector2.ZERO
	for variant in [0,1,-1,2,-2]:
		var strip:=PackedVector2Array()
		for j in range(-29,32):
			var st:float=g.s+float(j)
			var gap:float=g.road.widening(st)
			var l:=0.
			var valid:=st> -5. and st<680.
			if variant==0:valid=valid and gap<.135
			elif absi(variant)==1:
				valid=valid and gap>.0
				l=gap*variant
			else:
				l=Post.arm(st,variant)*signf(variant)
				valid=valid and absf(l)>.031
			p=road_line(g,ctr,st,l,dir)
			if not valid or p.distance_to(ctr)>67.:
				if strip.size()>1:
					draw_polyline(strip,Color("#5b5c3e"),9.9 if absi(variant)<2 else 6.7,true)
					draw_polyline(strip,Color("#f2d895"),7.78 if absi(variant)<2 else 5.45,true)
				strip=PackedVector2Array()
				continue
			strip.append(p)
	if g.next<6:
		var to:=Vector2(g.goal().x-g.world_x,g.goal().z+g.s).rotated(-dir)
		var mark:=ctr+(to*2.78).limit_length(61.)
		draw_circle(mark,9.1,FOG,true,-1,true)
		draw_circle(mark,6.9,SUNNY,true,-1,true)
		if to.length()>24.:heading_icon(mark,to.angle()+PI*.5,6.1,DARK)
	heading_icon(ctr,.0,14.,DARK)
	heading_icon(ctr,.0,10.,SNOW)
func ribbon(g):
	card(26,25,310,58,FOG,24)
	envelope(Vector2(58,54),1.3,SUNNY,DARK)
	txt("风车邮路",87,61,20,WHITE,-1)
	draw_line(Vector2(191,41),Vector2(191,68),SOFT,1.4)
	txt("进镇长线" if g.long_trip else "花田往返",255,61,18,AQUA)
	card(906,25,348,58,FOG,24)
	for i in 6:
		var pt:=Vector2(936.+i*34.,54.)
		envelope(pt,1.06,SUNNY if i<g.hit else (AQUA if i==g.hit else Color("#52706c")),DARK)
	draw_line(Vector2(1137,40),Vector2(1137,68),SOFT,1.5)
	txt("%03d"%g.points,1180,62,25,WHEAT,0,num)
	txt("分",1225,61,17,PAPER)
func cue(g):
	var dist:float=g.gap()
	var diff:=angle_difference(g.yaw,atan2(g.goal().x-g.world_x,-g.goal().z-g.s))
	var behind:bool=absf(diff)>1.948 and dist>g.REACH
	var tint:=SUNNY
	var label:=""
	var k:=mini(6,g.next+1)
	if g.message_t>.0 and g.message>=0:
		label=g.TEXTS[g.message]
		if g.message<2:
			tint=AQUA
			label+="    +%d"%(150 if g.message==1 else 100)
		elif g.message in [2,3,6,7,8]:tint=HOT
	elif g.turning:label="掉头中"
	elif behind:label="目标在身后     X  刹停掉头"
	elif dist<=g.REACH:
		if g.speed>g.LIMIT:
			tint=HOT
			label="S   刹车到 20 km/h 以内"
		else:
			tint=AQUA
			label="空格    投递信件"
	elif dist<12. and g.speed>5.25:
		tint=HOT
		label="S   刹车     靠近信箱再投递"
	elif dist<7.:label="再靠近一些     %s"%("往左" if diff<0. else "往右")
	elif g.speed<.22:label="W  踩踏出发     G  辅助骑行"
	elif g.time<5.:label="A / D   转向     S   刹车     X   掉头"
	else:label="V  环拍      J  留影      I  相册      C  换视角"
	if g.next<6:
		card(475,25,330,58,FOG,23)
		draw_circle(Vector2(509,54),19.,Color("#244f4e"),true,-1,true)
		heading_icon(Vector2(509,54),diff,13.,SUNNY)
		txt("%02d"%k,548,61,19,WHEAT,0,num)
		txt(g.name_here(),621,61,19,WHITE)
		txt("%d m"%ceili(dist),781,61,19,AQUA,1,num)
	var width:=436. if label.length()>=15 else 364.
	card(640.-width*.5,633.,width,54.,FOG,25)
	txt(label,640,668,19,tint)
	if dist<=13. and g.next<6:
		draw_line(Vector2(513,680),Vector2(767,680),SOFT,3.,true)
		draw_line(Vector2(513,680),Vector2(513.+254.*(1.-clampf(dist/13.,.0,1.)),680),tint,3.,true)
	if host.auto27:tag27(26.,98.,156.,"G   辅助骑行")
func _draw():
	if not host:return
	if not host.postal or host.free or host.orbit or host.book.opened:
		super._draw()
		return
	var g=host.state
	if g.mode==0:
		card(29,28,278,74,FOG,24)
		envelope(Vector2(67,64),1.78,SUNNY,DARK)
		txt("风车邮路",109,64,25,WHITE,-1)
		txt("W I N D V A L E",109,85,13,WHEAT,-1,num)
		var best=host.best27[int(g.long_trip)]
		card(943,27,309,56,FOG,25)
		txt("最佳   %03d   /   900"%best[0],1132,62,18,SUNNY)
		envelope(Vector2(984,55),1.35,AQUA,DARK)
		card(202,544,392,54,SUNNY,26)
		txt("空格   出发    ·    "+("进镇长线" if g.long_trip else "花田往返"),398,579,21,DARK)
		card(604,544,261,54,FOG,26)
		txt("Tab    切换路线",734,579,20,WHITE)
		card(875,544,204,54,FOG,26)
		txt("F    漫骑",977,579,20,WHITE)
		card(201,610,879,74,FOG,23)
		txt("W 踩踏     A / D 转向     S 刹车     靠近信箱后降至 20 km/h 以内，按空格投信",640,638,18,WHITE)
		txt("X 刹停掉头       G 辅助骑行       6 金环       7 云鳐       J 留影       I 相册",640,668,16,AQUA)
	elif g.mode==1:
		ribbon(g)
		cue(g)
		sun_dial(g)
		guide_map(g)
	elif g.mode==2:
		ribbon(g)
		card(313,529,654,143,FOG,28)
		txt("六封信已送达",640,571,27,WHEAT)
		txt("精准 %d / 6      骑行 %d 米      用时 %.1f 秒"%[g.perfect,roundi(g.distance),g.journey_end],640,610,20,WHITE)
		txt("R  再来     Tab  换路线     J  留影     F  漫骑",640,648,18,AQUA)
		if host.crown:tag27(492,101,296,"新纪录    ·    已存入本机")
	if host.toast_time>.0:
		card(369,105,542,43,FOG,20)
		txt(host.toast,640,133,17,WHITE)
