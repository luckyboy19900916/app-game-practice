extends "res://sunhud.gd"
const ICE=Color("#92f5f9")
const TEA=Color("#092631e1")
const TONIC=Color("#f8eaaf")
const BLANK=Color("#b8d9d992")
const ORANGE=Color("#ff9354")
func manta_mark(c:Vector2,scale24:float,color24:Color,trim:Color):
	var lines=PackedVector2Array()
	for k in [-1,1]:
		var points=[]
		for v in [Vector2(0,-.56),Vector2(.22,-.54),Vector2(.43,-.24),Vector2(1,-.37),Vector2(.72,-.02),Vector2(.34,.12),Vector2(.0,.53)]:
			points.append(c+Vector2(v.x*k,v.y)*scale24)
		polygon(points,color24)
		draw_line(c+Vector2(.146*k,-.16)*scale24,c+Vector2(.53*k,-.11)*scale24,trim,maxf(1.1,scale24*.079),true)
	draw_polyline(PackedVector2Array([c+Vector2(0,.11)*scale24,c+Vector2(0,.56)*scale24,c+Vector2(.147,.73)*scale24,c+Vector2(.136,.91)*scale24]),color24,maxf(1.3,scale24*.083),true)
	draw_circle(c+Vector2(.0,-.27)*scale24,scale24*.071,trim,true,-1,true)

func tip_kite(p:Vector2,color24:Color):
	draw_polyline(PackedVector2Array([p+Vector2(-10,-6),p,p+Vector2(10,-6)]),DARK,6.,true)
	draw_polyline(PackedVector2Array([p+Vector2(-10,-6),p,p+Vector2(10,-6)]),color24,3.,true)

func ridge_label():
	card(25,22,237,63,TEA,30)
	manta_mark(Vector2(64,53),24.,ICE,DARK)
	txt("云 鳐 归 队",104,54,22,WHITE,-1)
	txt("W I N D V A L E    /    0 7",105,71,11,SUNNY,-1,num)

func ribbon24(x:float,y:float,g,done:bool=false):
	for i in 15:
		var p=Vector2(x+25.*i+11.*floori(i/3.),y)
		if done:p.x=x+29.*i+21.*floori(i/3.)
		var hit=g.marks[i]
		var color24=SUNNY if g.LEVELS[i] else ICE
		if hit==-1:
			draw_line(p+Vector2(-5,5),p+Vector2(5,-5),ORANGE,2.6,true)
		elif hit>0:
			manta_mark(p,12.5 if done else 10.5,color24,DARK)
			if hit==2:draw_circle(p+Vector2(0,10.),1.5,WHITE,true,-1,true)
		else:
			draw_arc(p,7.,0.,TAU,26,WHITE if g.index==i else BLANK,1.65,true)
			if g.index==i:draw_circle(p,3.6,color24,true,-1,true)
			else:draw_circle(p+Vector2(.0,-2.5 if g.LEVELS[i] else 2.5),2.29,color24,true,-1,true)
		if i%3==2 and i<14:
			var u=p.x+(25. if done else 18.)
			draw_line(Vector2(u,p.y-9),Vector2(u,p.y+9),SOFT,1.3,true)

func _draw():
	if not host:return
	if host.book.opened:
		host.book.draw()
		return
	if not host.cloud_run or host.orbit or host.free:
		super._draw()
		return
	var g=host.state
	if host.toast_time>.0:
		card(493,100,294,40,TEA,22)
		txt(host.toast,640,126,16,WHITE)
	if g.mode==0:
		ridge_label()
		card(897,23,354,57,TEA,28)
		var l=host.records24.get(-1,[0,0,0])
		var r=host.records24.get(1,[0,0,0])
		txt("山脊   %d / 15"%int(l[2]),983,58,18,WHITE)
		txt("河湾   %d / 15"%int(r[2]),1160,58,18,ICE)
		card(273,537,316,53,SUNNY,26)
		txt("空格    /    伴飞出发",431,572,22,DARK)
		card(603,537,193,53,TEA,26)
		txt("F   自由漫骑",700,571,19,WHITE)
		card(810,537,197,53,TEA,26)
		txt("6   金环飞渡",908,571,19,WHITE)
		card(266,607,748,83,TEA,23)
		txt("A / D 靠近小鳐     W 加速     S 刹车     V 环拍     J 留影     I 相册     L 日落",640,638,18,WHITE)
		manta_mark(Vector2(341,663),13.,SUNNY,DARK)
		txt("金色   按住空格升高",448,672,18,SUNNY)
		manta_mark(Vector2(590,663),13.,ICE,DARK)
		txt("蓝色   松开滑低",678,672,18,ICE)
		txt("集齐一队就加速",879,672,18,WHITE)
		return
	if g.mode==2:
		ridge_label()
		card(329,492,622,128,TEA,24)
		var title=("迎风山脊" if g.arm<0 else "翡翠河湾")+"   /   "+("全员归队" if g.hit==15 else "抵达风车镇")
		txt(title,640,529,24,WHITE)
		ribbon24(395,556,g,true)
		txt("%d 只归队      %d / 5 队       %d 分      %s"%[g.hit,g.schools,g.points,time_text(g.time)],640,604,18,SUNNY)
		card(313,637,654,47,TEA,23)
		txt("R 重来     V 拍照     F 漫骑     4 纸鸢     5 风邮     6 金环     7 起点",640,668,17,WHITE)
		if host.crown and not host.automated:
			card(1062,24,183,49,SUNNY,23)
			txt("刷新路线纪录",1153,56,18,DARK)
		return
	var idx=g.index
	var band24=mini(floori(idx/3.),4)
	if idx%3==0 and idx>0 and g.s<g.entry(idx-1)+9.:band24=floori((idx-1)/3.)
	var region24=g.NAMES[band24]
	sun_dial(g)
	map(g)
	card(26,22,268,61,TEA,29)
	txt(region24,48,56,19,WHITE,-1)
	txt(time_text(g.time),268,57,22,SUNNY,1,num)
	draw_line(Vector2(49,68),Vector2(268,68),SOFT,2.,true)
	draw_line(Vector2(49,68),Vector2(49.+219.*clampf(g.s/680.,0.,1.),68),SUNNY,3.,true)
	card(747,22,506,61,TEA,29)
	ribbon24(775,51,g)
	txt("%d/15"%g.hit,1201,59,19,SNOW,0,num)
	if host.flare>0.:
		card(986,94,253,39,ICE if g.combo>0 else ORANGE)
		txt(host.flash,1112,120,17,DARK)
	if g.s>210. and g.s<253.:
		card(425,34,430,45,TEA,20)
		txt("A   山脊     /    %d m 后分岔    /    河湾   D"%ceil(253.-g.s),640,63,17,SUNNY)
	elif g.s>=253. and g.s<269.:
		card(509,31,258,44,TEA,20)
		txt("迎风山脊" if g.arm<0 else "翡翠河湾",638,60,18,SUNNY)
	if idx>=g.TOTAL:
		card(461,637,358,50,TEA,25)
		txt("最后 %d m     /     风车镇"%maxi(0,ceili(680.-g.s)),640,670,19,SUNNY)
		return
	var hi=g.LEVELS[idx]==1
	var tint=SUNNY if hi else ICE
	var gap=g.entry(idx)-g.s
	var sign24=g.guide(idx)-g.lane
	var on_line=absf(sign24)<g.SAFE_X
	var label24="保持方向" if on_line else ("A  靠左" if sign24<.0 else "D  靠右")
	var goal24="按住空格  升高" if hi else "松开空格  滑低"
	if gap<46.:
		var camera=host.cam
		var dest=host.flock24.target_pos
		if gap>3.5 and not camera.is_position_behind(dest):
			var p=camera.unproject_position(dest)
			if p.x>36. and p.x<1243. and p.y>130. and p.y<592.:
				tip_kite(p-Vector2(0,clampf(715./(gap+4.),21.,78.)),tint)
		card(404,625,472,65,TEA,23)
		manta_mark(Vector2(440,654),17.,tint,DARK)
		txt(label24,516,660,18,WHITE)
		txt(goal24,678,660,19,tint)
		txt("%d m"%ceili(gap),820,660,19,WHITE,0,num)
		draw_line(Vector2(444,675),Vector2(836,675),SOFT,3.,true)
		draw_line(Vector2(444,675),Vector2(444.+392.*(1.-clampf(gap/29.,.0,1.)),675),tint,3.,true)
	else:
		card(397,640,486,46,TEA,22)
		txt("A / D 转向    C 换镜头    V 环拍    J 留影    I 相册    F 漫骑",640,670,16)
	if g.height>.12 or g.soaring:
		card(34,478,134,39,TEA,19)
		txt("%.1f m"%g.height,99,504,18,ICE if g.height<3.9 else SUNNY,0,num)
	if g.wind.power>.25:
		card(555,104,170,35,SUNNY,17)
		txt("乘风加速",640,128,16,DARK)
