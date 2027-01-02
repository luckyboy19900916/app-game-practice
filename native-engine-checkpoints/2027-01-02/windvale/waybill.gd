extends Control
var host
var body:=SystemFont.new()
var num:=SystemFont.new()
const PAPER=Color("#fff8dc")
const GOLD=Color("#ffce59")
const MINT=Color("#9df2c8")
const DARK=Color("#103439")
const GLASS=Color("#0c3136df")
const SOFT=Color("#fffdf44f")
const RED=Color("#c94225")
const SNOW=Color("#fffdf4")
func _ready():
	body.font_names=["Microsoft YaHei UI","Microsoft YaHei"]
	body.font_weight=700
	num.font_names=["Bahnschrift","Segoe UI"]
	num.font_weight=700
	mouse_filter=Control.MOUSE_FILTER_IGNORE
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)

func txt(value:String,x:float,y:float,px:int,col:Color=PAPER,align:=0,face:Font=null):
	var f:=face if face else body
	var w:=f.get_string_size(value,HORIZONTAL_ALIGNMENT_LEFT,-1,px).x
	draw_string(f,Vector2(roundf(x-w*(.5+.5*align)),roundf(y)),value,HORIZONTAL_ALIGNMENT_LEFT,-1,px,col)

func card(x:float,y:float,w:float,h:float,col:Color=GLASS,r:float=20.):
	var box=StyleBoxFlat.new()
	box.bg_color=col
	box.set_corner_radius_all(int(r))
	box.shadow_size=5
	box.shadow_color=Color("#09232d30")
	box.shadow_offset=Vector2(0,2)
	draw_style_box(box,Rect2(x,y,w,h))

func polygon(points:Array,color:Color):
	draw_colored_polygon(PackedVector2Array(points),color)

func envelope(p:Vector2,k:float,c:Color,ink:Color):
	draw_rect(Rect2(p-Vector2(11,7.5)*k,Vector2(22,15)*k),c)
	draw_polyline(PackedVector2Array([p+Vector2(-11,-6)*k,p+Vector2(0,.84)*k,p+Vector2(11,-6)*k]),ink,maxf(1.,k*1.7),true)
	draw_circle(p+Vector2(0,1.5)*k,2.1*k,ink,true,-1.,true)

func speedo(g):
	var center:=Vector2(98,622)
	draw_circle(center,71,GLASS,true,-1,true)
	draw_arc(center,68,.0,TAU,80,Color("#fffbd499"),1.5,true)
	draw_arc(center,59,2.32,7.105,70,SOFT,6.,true)
	draw_arc(center,59,2.32,2.32+4.785*g.speed/14.6,70,GOLD if g.boost<=0 else MINT,7.,true)
	for k in 11:
		var dir:=Vector2.from_angle(2.32+4.785*k/10.)
		draw_line(center+dir*49.,center+dir*54.,PAPER,1.7,true)
	txt(str(roundi(g.speed*3.6)),98,635,47,SNOW,0,num)
	txt("KM / H",98,658,13,GOLD,0,num)

func route(g):
	var center:=Vector2(1181,621)
	draw_circle(center,72.,GLASS,true,-1,true)
	draw_circle(center,67.,Color("#479683"),true,-1,true)
	draw_arc(center,68,0.,TAU,80,PAPER,2.,true)
	var sample=host.path
	var here:float=sample.center_x(g.s)
	var positions:=[]
	for row in range(-64,65,2):
		var delta:float=(38.-row)/2.56
		var s:float=g.s+delta
		var x:float=2.66*(sample.center_x(s)-here)
		var edge:=sqrt(maxf(.0,64.*64.-row*row))
		var ray:=Vector2(x,row)
		if ray.length()<=62.5:positions.push_front(ray+center)
		var left:float=center.x-edge
		var t:float=center.y+row
		if s>=139. and s<179.:
			draw_line(Vector2(left,t),Vector2(left+2.*edge,t),Color("#60c9c5"),2.2)
			continue
		var opposite:=center.x+edge
		var bank:=clampf(center.x+x+15.+2.9*sin(s*.45)+smoothstep(2.,15.,sample.deck(s))*22.,left,opposite)
		var ridge:=clampf(center.x+x-16.+8.*sin(s*.21),left,opposite)
		draw_line(Vector2(left,t),Vector2(bank,t),Color("#aabc59"),2.25)
		draw_line(Vector2(left,t),Vector2(ridge,t),Color("#779d46"),2.25)
		if bank<opposite:draw_line(Vector2(bank,t),Vector2(minf(bank+2.7,opposite),t),Color("#d9d47d"),2.2)
		if s>180. and int(s/10)%3==0:
			var a:=clampf(center.x+x-16.,left,opposite)
			draw_line(Vector2(a,t),Vector2(minf(a+7.,opposite),t),Color("#cc7244"),2.1)
	draw_arc(center,66,0.,TAU,80,PAPER,2.,true)
	if positions.size()>1:
		draw_polyline(PackedVector2Array(positions),DARK,10.,true)
		draw_polyline(PackedVector2Array(positions),PAPER,6.,true)
	for j in range(g.next,g.COUNT):
		var d:float=g.STOPS[j]-g.s
		if d>43.:break
		var p:=Vector2(2.66*(sample.center_x(g.s+d)-here)+g.SIDE[j]*9.,38.-2.56*d)
		if p.length()<57.:
			draw_circle(p+center,8.,DARK)
			envelope(p+center,.51,GOLD,DARK)
	var arrow:=center+Vector2(0,38)
	var dir=sample.forward(g.s)
	var phi:=atan2(dir.x,-dir.z)
	var shape:=[]
	for v in [Vector2(0,-10),Vector2(8,9),Vector2(0,6),Vector2(-8,9)]:shape.append(arrow+v.rotated(phi))
	polygon(shape,RED)
	shape.append(shape[0])
	draw_polyline(PackedVector2Array(shape),PAPER,1.4,true)

func _draw():
	if host==null:return
	var g=host.state
	var c:=Vector2(640,360)
	if host.orbit:
		card(28,26,194,43)
		txt("环绕取景   /   暂停",125,54,17)
		card(375,648,530,43)
		txt("拖动旋转      滚轮缩放      H 隐藏界面      V 继续骑行",640,676,17)
		return
	if g.mode!=1:
		card(26,24,204,51)
		draw_circle(Vector2(53,49.5),18.,GOLD,true,-1,true)
		envelope(Vector2(53,49.5),1.,DARK,GOLD)
		txt("枫湖风邮",85,57,21,SNOW,-1)
		txt("05",203,57,18,GOLD,0,num)
	card(902,24,351,51)
	for i in g.COUNT:
		var pos:=Vector2(925.+i*27.,50.)
		var col:Color=GOLD if g.stamps[i]==2 else (MINT if g.stamps[i]==1 else Color("#73908f"))
		if g.stamps[i]<0:
			draw_line(pos-Vector2(6,0),pos+Vector2(6,0),Color("#e98d6d"),3,true)
		else:
			envelope(pos,.89,SNOW if i==g.next else col,DARK)
	txt(str(g.hit)+" / 9",1208,57,21,PAPER,0,num)
	if g.mode==0:
		card(415,555,450,66,PAPER,25)
		txt("空格出发    ·    沿湖送出九封信",640,597,25,DARK)
		card(246,637,788,50)
		txt("A / D 转向     W 踩踏     S 刹车     靠近信箱一侧按空格投递     4 放纸鸢",640,669,19)
		if host.best>0:
			card(28,92,179,40)
			txt("最佳    "+str(host.best)+" 分",117.5,119,17,GOLD)
	elif g.mode==2:
		card(339,535,602,78,PAPER,27)
		txt("送达 %d / 9     正中 %d     %d 分     %.1f 秒"%[g.hit,g.perfect,g.points,g.time],640,585,25,DARK)
		card(356,635,568,48)
		txt("R 再骑一程      V 环绕      4 纸鸢挑战      H 隐藏界面",640,666,18)
	else:
		speedo(g)
		route(g)
		card(26,24,352,51)
		txt("%d 分      %.1f 秒      %d m"%[g.points,g.time,maxi(0,roundi(300.-g.s))],202,57,20)
		draw_line(Vector2(58,68),Vector2(346,68),SOFT,2.)
		draw_line(Vector2(58,68),Vector2(58.+288.*clampf(g.s/300.,0.,1.),68),GOLD,3.)
		if host.flare>0.:
			card(26,87,304,46,MINT if host.flash.contains("+") else PAPER)
			txt(host.flash,178,117,18,DARK)
		if g.eta()<maxf(18.2,g.speed*1.82):
			var side:="左侧  A" if g.side()<0. else "右侧  D"
			var tag:="空格投递" if g.close_enough() else ("保持路线" if g.lane*g.side()>=.5 else "向"+side+" 靠近")
			var col:Color=GOLD if g.close_enough() else PAPER
			card(473,605,334,77,GLASS,25)
			txt("%s     %d 米     %s"%["左" if g.side()<0 else "右",maxi(0,ceili(g.eta())),tag],640,640,20,col)
			draw_line(Vector2(505,660),Vector2(775,660),SOFT,4.)
			draw_line(Vector2(505+270.*.395,660),Vector2(505+270.*.785,660),GOLD,6.)
			draw_circle(Vector2(505+270.*clampf(1.-g.eta()*.1,0.,1.),660),7.,SNOW,true,-1,true)
		elif g.next==g.COUNT:
			card(494,643,292,44)
			txt("前方终点   ·   枫湖驿",640,672,18)
		else:
			card(423,642,434,45)
			txt("C 切换跟车镜头      V 环绕      R 重来",640,671,17)
