extends "res://waybill.gd"
const BLUE=Color("#7ef9ed")
const JAM=Color("#f07345")
const PINE=Color("#18363ada")
const WHITE=Color("#fffced")
const SUNNY=Color("#ffce44")

func flower(p:Vector2,r:float,col:Color,gold:bool):
	var n=14 if gold else 8
	for i in n:
		var ang:float=TAU*i/n
		var a:=Vector2.from_angle(ang)
		var v:=a.orthogonal()
		polygon([p+a*r*.2,p+(a*.65+v*(.19 if gold else .265))*r,p+a*r,p+(a*.68-v*.116)*r],col)
	draw_circle(p,r*.417,Color("#5b301a") if gold else PINE,true,-1,true)
	draw_circle(p,r*.206,Color("#a45a24") if gold else col,true,-1,true)

func time_text(t:float)->String:
	if t==.0:return "—"
	return "%02d:%05.2f"%[floori(t/60.),fmod(t,60.)]

func sun_dial(g):
	var center:=Vector2(100,607)
	draw_circle(center,71.,PINE,true,-1,true)
	draw_arc(center,69,0.,TAU,90,Color("#fffbeaa8"),1.6,true)
	draw_arc(center,59,2.42,7.01,78,SOFT,6.,true)
	var hot=Color("#ffa031") if g.wind.power>0. else (BLUE if g.boost>.06 else SUNNY)
	draw_arc(center,59,2.42,2.42+4.59*clampf(g.speed/21.8,0.,1.),78,hot,6.,true)
	for k in 21:
		var d:=Vector2.from_angle(2.42+4.59*k/20.)
		draw_line(center+d*(47. if k%5==0 else 51.),center+d*55.,WHITE,1.43,true)
	txt("%02d"%roundi(g.speed*3.6),100,620,46,WHITE,0,num)
	txt("KM / H",100,643,14,hot,0,num)
	txt("%d m"%roundi(g.distance),100,665,14,WHITE,0,num)

func map(g):
	var c:=Vector2(1180,607)
	var p=host.path
	draw_circle(c,72.,PINE,true,-1,true)
	draw_circle(c,67.,Color("#94aa54"),true,-1,true)
	var mid=g.s+16.
	var line_here=p.center_x(g.s)+p.offset(g.s)*.8
	for i in range(-64,65,2):
		var s=mid-i*.5
		var w=sqrt(64.*64.-i*i)
		var x=p.center_x(s)-line_here
		var a=maxf(-w,2.*x-p.widening(s)*2.-20.-sin(s*.16)*6.)
		var b=minf(w,x*2.+p.widening(s)*2.+24.+sin(s*.33)*4.)
		var hue=Color("#739758")
		if p.pool(s,-20.)>.45:hue=Color("#40aba3")
		if a>-w and a<w:draw_line(c+Vector2(-w,i),c+Vector2(a,i),hue,2.25)
		if p.pool(s,20.)>.45 and b<w and b> -w:draw_line(c+Vector2(b,i),c+Vector2(w,i),Color("#40aba3"),2.25)
		if p.widening(s)>6.:
			var radius=(p.widening(s)-4.)*2.
			a=clampf(x*2.-radius,-w,w)
			b=clampf(x*2.+radius,-w,w)
			draw_line(c+Vector2(a,i),c+Vector2(b,i),Color("#40aba3"),2.25)
	for arm in [-1,1]:
		var nodes:=PackedVector2Array()
		for y in range(-63,64,2):
			var s=mid-y*.5
			var d=Vector2(2.*(p.center_x(s)-line_here+p.offset(s,arm)),y)
			if d.length()<=62.5:nodes.append(d+c)
		if nodes.size()>1:
			draw_polyline(nodes,DARK,9.,true)
			draw_polyline(nodes,PAPER,5.,true)
	for j in range(g.next,g.COUNT):
		var s=g.STOPS[j]
		if s-g.s>49:break
		var o=Vector2(2.*(p.center_x(s)-line_here+p.offset(s))+g.SIDE[j]*3.2,2.*(mid-s))
		if o.length()<57:
			draw_circle(c+o,7.,PINE)
			flower(c+o,6.,BLUE if j in g.FLIERS else SUNNY,false)
	draw_arc(c,67.,.0,TAU,96,PAPER,2.,true)
	var loc:=Vector2(2.*(p.offset(g.s)*.2+g.lane),32.)
	var dir=p.forward(g.s)
	var phi:=atan2(dir.x,-dir.z)
	var pts:=[]
	for v in [Vector2(0,-10),Vector2(8,9),Vector2(0,6),Vector2(-8,9)]:pts.append(c+loc+v.rotated(phi))
	polygon(pts,RED)
	pts.append(pts[0])
	draw_polyline(PackedVector2Array(pts),WHITE,1.5,true)

func wordmark():
	card(27,24,227,64,PINE,31)
	flower(Vector2(61,56),25.,SUNNY,true)
	txt("向 阳 风 谷",99,55,23,WHITE,-1)
	txt("G O L D E N    R I N G S",101,73,11,SUNNY,-1,num)

func _draw():
	if not host:return
	var g=host.state
	var best=host.after
	if host.toast_time>.0:
		card(385,111,510,46,PINE,22)
		txt(host.toast,640,141,16,WHITE)
	if host.orbit:
		card(27,24,232,48,PINE)
		txt("环绕拍照    /    暂停",143,55,18)
		card(198,643,884,47,PINE,21)
		txt("拖动旋转     滚轮缩放     B 景深     L 光照     J 保存照片     H 隐藏界面     V 继续",640,674,17)
		return
	if host.free:
		var site=host.hike
		card(26,23,276,58,PINE,23)
		txt("%02d   /   07"%[site.stop+1],49,59,17,SUNNY,-1,num)
		txt(site.SIGNS[site.stop],206,59,20,WHITE)
		if site.show:
			card(216,641,848,49,PINE,23)
			txt("Q  E   换景      拖动旋转     滚轮变焦     L 日落     J 留影     H 隐藏     T 返回骑行",640,673,17,WHITE)
		else:
			card(1053,23,197,58,PINE,23)
			txt("漫骑",1104,59,19,WHITE)
			txt("%02d km/h"%roundi(g.speed*3.6),1184,60,21,SUNNY,0,num)
			card(208,641,864,48,PINE,23)
			txt("Q  E   换地点      T 风景镜头      V 环拍     L 日落     J 留影     I 相册     W 加速     S 刹车     F 返回",640,672,16,WHITE)
		return
	if g.mode!=1:
		wordmark()
		card(888,27,362,55,PINE,26)
		txt("山脊    "+time_text(best.best(-1)),970,61,17,PAPER)
		txt("河湾    "+time_text(best.best(1)),1155,61,17,BLUE)
		if g.mode==0:
			card(312,538,367,56,PAPER,28)
			txt("空格    /    金环飞渡",495,575,23,DARK)
			card(693,538,275,56,PINE,28)
			txt("F    /    自由漫骑",831,575,22,SUNNY)
			card(228,606,824,84,PINE,29)
			txt("W 踩踏    S 刹车    A / D 转向拾取风轮    V 拍照    7 云鳐归队    M 声音",640,638,18,WHITE)
			txt("遇蓝风轮按住空格起飞     ·     对准空中金环     ·     穿过后松开空格加速",640,671,18,SUNNY)
		else:
			var arm="山脊" if g.arm==-1 else "河湾"
			card(266,502,748,109,PAPER,30)
			var gain="新纪录" if best.was_best else "已抵达"
			if host.automated:gain="已抵达"
			txt("%s  ·  %s      %s      %d 分"%[arm,gain,time_text(g.time),g.points],640,547,27,DARK)
			txt("风轮 %d / 13      金环 %d / 4      压翼 %d / 4      极速 %.0f km/h"%[g.hit,g.wind.rings,g.wind.dives,g.max_speed*3.6],640,584,19,DARK)
			card(307,630,666,51,PINE)
			txt("R 重骑     F 漫骑     V 拍照     4 放纸鸢     5 送信     6 起点",640,663,18)
		return
	sun_dial(g)
	map(g)
	card(26,25,242,59,PINE,27)
	txt(time_text(g.time),48,59,26,SNOW,-1,num)
	txt("%d m"%maxi(0,ceili(680.-g.s)),244,58,18,SUNNY,1,num)
	draw_line(Vector2(53,71),Vector2(241,71),SOFT,2.,true)
	draw_line(Vector2(53,71),Vector2(53.+188.*clampf(g.s/680.,0.,1.),71),SUNNY,3.,true)
	card(866,25,387,58,PINE,27)
	for j in 13:
		var x=Vector2(893+j*22,54)
		var color=BLUE if j in g.FLIERS else SUNNY
		if g.stamps[j]>0:flower(x,10.,color,false)
		elif g.stamps[j]==0:
			draw_arc(x,6.,0.,TAU,32,color if j==g.next or j in g.FLIERS else SOFT,2.35,true)
			if j==g.next:draw_circle(x,2.,color,true,-1,true)
		else:draw_line(x-Vector2(5,0),x+Vector2(5,0),JAM,2.7,true)
	txt("%d/13"%g.hit,1207,61,19,SNOW,0,num)
	if best.valid:
		card(29,93,206,40,PINE)
		txt("纪录差   %+.2f 秒"%best.comparison,132,119,16,BLUE if best.comparison<0. else WHITE)
	if host.flare>0.:
		card(969,93,279,43,PAPER if g.combo==0 else BLUE)
		txt(host.flash,1108,121,17,DARK)
	var w=g.wind
	if g.s>105.:
		card(31,476,138,39,PINE,20)
		for j in 4:
			var loc=Vector2(57+28*j,495)
			draw_arc(loc,9.,0.,TAU,32,SUNNY if w.stat[j]>0 else (JAM if w.stat[j]<0 else Color("#fffed883")),2.44,true)
			if w.stat[j]==2:flower(loc,6.25,SUNNY,true)
			if w.stat[j]<0:draw_line(loc-Vector2(4,4),loc+Vector2(4,4),JAM,1.6,true)
	if w.stage==w.RISING:
		var aimed=absf(w.aim-g.lane)<.87
		var direction="对准了" if aimed else ("A   向左" if g.lane>w.aim else "向右   D")
		card(419,637,442,56,PINE,25)
		txt("按住空格      %s      离金环 %d m"%[direction,maxi(0,ceili(w.destination-g.s))],640,673,20,SUNNY if aimed else WHITE)
	elif w.stage==w.THROUGH:
		card(449,635,382,61,SUNNY,28)
		txt("松开空格    ·    压翼加速",640,671,23,DARK)
		draw_line(Vector2(499,683),Vector2(499.+282.*(1.-(g.time-w.crossed_at)/w.WINDOW),683),DARK,3.,true)
	elif w.stage==w.DIVING or w.power>.01:
		card(465,637,350,55,PINE,24)
		txt(("压翼俯冲" if w.power<=0. else "着地加速   +150 分")+"     /     %d km/h"%roundi(g.speed*3.6),640,672,19,SUNNY)
	elif g.s>242. and g.s<253.:
		card(380,638,520,60,PINE,28)
		txt("A 左  山脊        %d 米后分岔        河湾  右 D"%ceili(253.-g.s),640,677,21,SUNNY)
	elif g.s>208. and g.s<=242.:
		card(428,94,424,37,PINE,18)
		txt("分岔口在风轮后 11 米    /    左山脊   右河湾",640,119,15,BLUE)
		guidance(g)
	elif g.s>=253. and g.s<266.:
		card(513,641,254,43,PINE,21)
		txt("西坡  ·  迎风山脊" if g.arm==-1 else "东坡  ·  翡翠河湾",640,669,18,SUNNY)
	elif g.next==13:
		card(501,640,278,47,PINE,22)
		txt("迎风冲线    /    风车镇",640,671,18)
	elif g.eta()<maxf(19.,g.speed*2.07):guidance(g)
	elif g.s<96.:
		card(351,644,578,42,PINE,21)
		txt("C 镜头    V 拍照    F 漫骑    L 光照    H 隐藏    R 重来    G 影子",640,671,16)
	elif g.boost>.15:
		card(555,648,170,38,PINE,19)
		txt("顺风加速    × %d"%g.combo,640,674,16,BLUE)

func guidance(g):
	var cue="A   向左" if g.side()<0. else "向右   D"
	var col=BLUE if g.sky() else SUNNY
	var in_lane=absf(g.lane-g.side()*1.29)<.86
	var action="保持" if in_lane else "靠近"
	if g.sky():
		action="接近后长按空格"
		if g.height>.12:action="滑翔中"
		elif g.ready_for_lift() and g.gap()<=.82:action="按住空格起飞"
		elif g.speed<2.4:action="W 踩踏"
	var hot=g.sky() and g.gap()<=.82 and g.height<.12 and g.ready_for_lift()
	card(433,641,414,52,BLUE if hot else PINE,26)
	txt("%s      %d m      %s"%[cue,maxi(0,ceili(g.eta())),action],640,675,20,DARK if hot else col)
