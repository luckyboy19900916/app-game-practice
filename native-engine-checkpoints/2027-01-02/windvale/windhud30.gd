extends "res://postal_hud.gd"
const SEA30=Color("#062d37e7")
const INK30=Color("#082934")
const LEMON30=Color("#ffe08a")
const KITE30=Color("#ff7851")
const MAP30=Color("#6ab9ae")
func kite30(p:Vector2,r:float,light:Color,shade:Color,tail:bool):
	var t:=p+Vector2(0.,-r)
	var d:=p+Vector2(0.,r)
	var x:=Vector2(.789,-.23)*r
	polygon([t,p+x,d],light)
	polygon([t,p+Vector2(-x.x,x.y),d],shade)
	draw_line(p+Vector2(-x.x,x.y),p+x,Color("#ffffda83"),1.,true)
	if tail:
		draw_polyline(PackedVector2Array([d,d+Vector2(.28,.21)*r,d+Vector2(.08,.458)*r,d+Vector2(-.17,.394)*r]),light,1.67,true)
var chart30_tex:ImageTexture
var compass30:=PackedVector2Array()
func map_data30():
	# Prebaked from the riding survey by qa/atlas30.gd. Linear filtering keeps
	# contact points stable as the disc rotates to follow the rider.
	var sheet:=Image.load_from_file("res://chart30.png")
	if sheet and not sheet.is_empty():chart30_tex=ImageTexture.create_from_image(sheet)
	for j in 72:compass30.append(Vector2.from_angle(TAU*j/72.)*71.)
func chart30(g):
	if compass30.is_empty():map_data30()
	var ctr:=Vector2(1181,611)
	var r:=.423
	var yaw:float=host.lens30.heading
	var focus:=Vector2(g.world_x,-g.s)+Vector2.UP.rotated(yaw)*8.6
	draw_circle(ctr,74.,SEA30,true,-1,true)
	var vs:=PackedVector2Array()
	var samples:=PackedVector2Array()
	for d in compass30:
		vs.append(ctr+d)
		var loc:=focus+d.rotated(yaw)*r
		samples.append((loc+Vector2(72.,744.))/Vector2(144.,784.))
	if chart30_tex:draw_polygon(vs,PackedColorArray([Color.WHITE]),samples,chart30_tex)
	var side:int=g.road.branch if g.road.widening(g.s)>2.34 else (g.arm30 if host.auto30 else 0)
	for d in [-1,1]:
		if side and d!=side:continue
		var strip:=PackedVector2Array()
		for j in range(37):
			var st:float=g.s+j*1.08
			var offset:float=g.road.center_x(st)+d*g.road.widening(st)
			var pt:Vector2=(Vector2(offset,-st)-focus).rotated(-yaw)/r
			if pt.length()>68. or st>665.:break
			strip.append(ctr+pt)
		if strip.size()>1:
			draw_polyline(strip,Color("#e7a247"),7.,true)
			draw_polyline(strip,LEMON30,3.,true)
		var lip:float=g.LIPS[g.next] if g.next<7 else g.END
		var mark:=Vector2(g.road.center_x(lip)+d*g.road.widening(lip),-lip)
		var dest:Vector2=(mark-focus).rotated(-yaw)/r
		if dest.length()<60. and not g.airborne:
			draw_circle(ctr+dest,10.3,INK30,true,-1,true)
			kite30(ctr+dest,8.5,LEMON30,GOLD,false)
		if not side and absf(g.s-327.)>112.:break
	var at:=ctr+Vector2(.0,8.6/r)
	heading_icon(at+Vector2(.0,1.),g.yaw-yaw,18.5,INK30)
	heading_icon(at,g.yaw-yaw,16.5,PAPER)
	heading_icon(at,g.yaw-yaw,12.4,Color("#f84b34"))
	draw_arc(ctr,71.,0.,TAU,84,Color("#ffebbaed"),2.6,true)
	for k in 16:
		var d:=Vector2.from_angle(TAU*k/16.-yaw)
		draw_line(ctr+d*(64. if k%4==0 else 67.),ctr+d*70.,INK30,1.5,true)
func name30(g):
	card(28,26,222,64,SEA30,19)
	kite30(Vector2(62,55),19.,LEMON30,KITE30,true)
	txt("逐风飞坡",90,58,23,PAPER,-1)
	txt("W I N D V A L E",91,78,12,AQUA,-1,num)
	if host.auto30:tag27(28,101,154,"G   辅助骑行")
func board30(g):
	card(895,26,356,60,SEA30,22)
	for k in 7:
		var light=Color("#568087")
		var shade=Color("#406467")
		if k<g.stars30.size():
			var score=g.stars30[k]
			light=[KITE30,AQUA,GOLD][score[0]]
			shade=LEMON30 if score[1] else light.darkened(.32)
		var p:=Vector2(924.+30.*k,55.)
		if k==g.next:draw_arc(p,14.,.0,TAU,32,PAPER,1.24,true)
		kite30(p,10.46,light,shade,false)
	draw_line(Vector2(1133.,39.),Vector2(1133.,73.),SOFT,1.2,true)
	txt("%04d"%g.points,1193,65,26,LEMON30,0,num)
func prompt30(g):
	var d:float=g.ahead30()
	var stage:bool=g.next<7 and d<22. and not g.airborne
	var show:bool=g.show_for>.0
	if not show and not g.airborne:
		var w:=250.
		var title:=str(g.next+1)+"    "+str(g.LABELS[g.next]) if g.next<7 else "终点"
		card(640-w*.5,27,w,49,SEA30,20.)
		txt(title,539,59,19,PAPER,-1)
		txt("%d m"%ceili(d),741,59,20,AQUA,1,num)
	elif show:
		var label=["错过起跳","腾空落地","精准起跳","侧倾回正"][g.badge]
		card(470,26,340,59,SEA30,25.)
		txt(label,574,64,21,PAPER)
		txt("%.1f m"%g.last_length,675,64,18,AQUA,0,num)
		txt("+%d"%g.last_score,750,65,24,LEMON30 if g.badge else KITE30,0,num)
	elif g.airborne:
		card(515,27,250,49,SEA30,20.)
		txt("离地  %.1f 米"%g.height,640,59,20,PAPER)
	var word:=""
	var tint:=PAPER
	if stage:
		if g.released>=.0 and not g.early:
			word="准备腾空" if g.release_power>=.52 else "蓄力不足"
			tint=LEMON30
		elif g.early:
			word="松早了   ·   再按住空格"
			tint=KITE30
		elif d<=g.GOLD:
			word="松开空格起跳"
			tint=LEMON30
		elif g.loading>.08:
			word="保持按住   ·   金区松开"
		else:word="按住空格蓄力"
		card(441,601,398,88,SEA30,25.)
		txt(word,640,634,21,tint)
		var x:=478.
		var y:=656.
		var size:=324.
		draw_line(Vector2(x,y),Vector2(x+size,y),SOFT,10.,true)
		draw_line(Vector2(x,y),Vector2(x+size*g.loading,y),AQUA,7.,true)
		var zone:float=size*(1.-g.GOLD/13.)
		draw_rect(Rect2(x+zone,y-8.,size-zone,16.),GOLD)
		var marker:=x+size*clampf(1.-d/13.,.0,1.)
		draw_rect(Rect2(marker-4.,y-14.,8.,28.),DARK)
		draw_rect(Rect2(marker-2.5,y-13.,5.,26.),PAPER)
		return
	if g.airborne:
		word="按 A 或 D 侧倾，落地前松开"
		if g.best_roll>=.482:word="松开回正" if absf(g.twist)>.182 else "已回正   +50"
		tint=AQUA
	elif g.speed<.42:word="W 踩踏出发    ·    G 辅助骑行"
	elif g.s>214. and g.s<260.:word="前方岔路     左走山脊     右走河湾"
	elif g.time<4.87:word="W 踩踏    A / D 转向    S 刹车"
	elif g.time<9.55:word="G 辅助骑行    ·    空格仍由你控制"
	elif g.next==7 and d<21.:word="冲向终点"
	if not word.is_empty():
		card(439,631,402,53,SEA30,25.)
		txt(word,640,666,19,tint)
func _draw():
	if not host:return
	if not host.jumps30 or host.free or host.orbit or host.book.opened:
		super._draw()
		return
	var g=host.state
	name30(g)
	if g.mode==0:
		if compass30.is_empty():map_data30()
		var record=host.record30
		card(984,29,266,51,SEA30,23.)
		txt("最佳  %04d   /   1400"%record[0],1117,62,20,GOLD)
		card(165,531,352,58,SUNNY,24)
		txt("空格   出发",341,569,22,DARK)
		card(532,531,306,58,SEA30,24)
		txt("G   辅助骑行",685,569,21,PAPER)
		card(854,531,261,58,SEA30,24)
		txt("F   谷中漫骑",984,569,21,PAPER)
		card(165,601,950,86,SEA30,22)
		txt("七座木坡     按住空格蓄力，白线进入金区时松开。腾空后按 A 或 D 侧倾，落地前松开。",640,635,18,PAPER)
		txt("W 踩踏    A / D 转向    S 刹车     C 换镜头    V 环拍    8 风车邮路    7 云鳐    6 金环",640,669,17,AQUA)
	elif g.mode==1:
		board30(g)
		sun_dial(g)
		chart30(g)
		prompt30(g)
	else:
		board30(g)
		card(278.,517.,724.,158.,SEA30,30.)
		txt("风筝节终点     %d 分"%g.points,640,563,29,LEMON30)
		txt("精准 %d / 7     侧倾 %d 次    最远 %.1f 米    用时 %.1f 秒"%[g.perfect,g.art30,g.best_length,g.journey_end],640,605,20,PAPER)
		txt("R  再来      F  漫骑      8  邮路      J  留影",640,646,18,AQUA)
		if host.crown:tag27(505,105,270,"个人新纪录")
	if host.toast_time>.0:
		card(386,107,508,43,SEA30,20.)
		txt(host.toast,640,135,17,WHITE)
