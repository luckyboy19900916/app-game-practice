extends SceneTree
func _init():
	var checks:=0
	var fail:=0
	for hz in [24,30,60,90]:
		for side in [-1,1]:
			for assist in [false,true]:
				for mistake in [false,true]:
					var road=preload("res://sunlane.gd").new()
					var g=preload("res://windjump.gd").new(road)
					var nav=preload("res://qa/carve30.gd").new()
					nav.fork=side
					nav.errors=mistake
					nav.assist=assist
					g.begin30(side)
					g.start()
					var dt:float=1./hz
					var n:=ceili(dt*120.)
					var worst:=0.
					var drift:=0.
					var peak_speed:=.0
					while g.mode==1 and g.time<120.:
						var keys=nav.keys(g)
						var send:=Vector3(keys[0],keys[1],keys[2])
						if assist and not g.airborne:send=g.pilot30()
						for j in n:
							g.tick(dt/n,send.x,send.y,send.z,keys[3]>0)
							if g.airborne:
								var last=g.passes30.back()
								var dh:float=float(last.p[1])+last.vy*g.arc_time-4.905*g.arc_time*g.arc_time
								worst=maxf(worst,absf(dh-g.anchor.y))
							drift=maxf(drift,absf(g.lane))
							peak_speed=maxf(peak_speed,g.speed)
					var ok:bool=g.mode==2 and g.next==7 and g.corner_side==side and g.points==(950 if mistake else 1400) and g.impacts==0 and worst<.001
					print("CASE ",[hz,side,assist,mistake]," pts ",g.points," side ",g.corner_side," hit ",g.hit," style ",g.art30," edge ",g.impacts," drift ",snappedf(drift,.01)," air error ",snappedf(worst,.00001)," time ",snappedf(g.time,.02)," ",ok)
					if not ok:fail+=1
					if hz==30 and not mistake and side==-1:
						for p in g.passes30:print("jump ",p.n," ",[snappedf(p.elapsed,.01),snappedf(p.top,.01),snappedf(p.length,.01),snappedf(p.spin,.01),p.points])
					checks+=1
	print("TOTAL ",checks," failed ",fail)
	quit(1 if fail else 0)
