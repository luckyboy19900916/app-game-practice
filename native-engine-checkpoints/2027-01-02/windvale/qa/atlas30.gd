extends SceneTree
# Three texels per metre, north up. The riding surface is overlaid from live
# steering / branch choice. The same survey provides lakes and plot positions.
func _init():
	var lane=preload("res://sunlane.gd").new()
	var atlas:=Image.create(432,2352,false,Image.FORMAT_RGB8)
	var deep:=Color("#3286b0")
	var lake:=Color("#5ebed0")
	var shore:=Color("#ffeaba")
	var wheat:=Color("#dbbd59")
	var field:=Color("#b1cb73")
	var trees:=Color("#518e5f")
	var pines:=Color("#396d5a")
	var stone:=Color("#ebcf8a")
	for row in 2352:
		var st:=744.-row/3.
		var delta:float=lane.center_x(st)
		var arm:float=lane.widening(st)
		var valley:bool=st>589. and st<683.
		for col in 432:
			var x:=col/3.-72.-delta
			var gap:=absf(absf(x)-arm)
			var pool:float=lane.pool(st,x)
			var wave:=sin(x*1.43+st*.39)+cos(st*1.63+x*.338)
			var sun:=.5+.14*sin(x*.445+st*.158)+.18*cos(st*.685)+.087*wave
			var contour:=smoothstep(8.,32.,gap+4.3*sin(st*.317)+wave*1.4)
			var c:=field.lerp(trees,clampf(.2*sun+.84*contour,.0,1.))
			if gap>12. and sun>.57:
				c=c.lerp(pines,.19 if sun<.67 else .44)
			if gap>3.4 and gap<10.+wave and (sin(st*.184+x*.154)+sin(st*.055)>.42 or (st<83. and x>0.)):
				c=c.lerp(wheat,.48 if sin(x*3.+st*.68)>.03 else .81)
			if valley and gap<16.:c=c.lerp(stone,.57)
			if pool>.21:
				c=c.lerp(shore,smoothstep(.21,.37,pool))
				c=c.lerp(lake,smoothstep(.37,.5,pool))
				c=c.lerp(deep,smoothstep(.62,1.,pool)*(.25+.54*contour))
				if pool>.84 and sin(st*1.95+x*.09)>.96 and cos(x*.52-st*1.31)>.69:c=c.lightened(.27)
			if gap<3.12:c=Color("#987651") if gap>2.62 else Color("#f0d99e")
			for pad in lane.PLOTS:
				if absf(st-pad.x)>5.:continue
				var uv:=Vector2(x-pad.y,st-pad.x).rotated(.26)
				if absf(uv.x)<3.6 and absf(uv.y)<3.9:
					c=shore
					if absf(uv.x)<2.81 and absf(uv.y)<3.2:c=Color("#ad5336") if uv.x>.0 else Color("#ea8750")
			atlas.set_pixel(col,row,c)
	var code:=atlas.save_png("res://chart30.png")
	print("ATL30 ",[atlas.get_size(),code])
	quit(code)
