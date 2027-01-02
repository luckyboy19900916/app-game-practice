extends SceneTree
# Direct setup is confined to this independent boundary test. No snapshots,
# recordings or release records are taken here.
func _init():
	var checks:=0
	var fail:=0
	var limit:=0.
	var longest:=0.
	var worst_error:=0.
	var guard:=0
	for n in 7:
		for branch in ([-1,1] if n==3 else [0]):
			var road=preload("res://sunlane.gd").new()
			road.branch=branch
			for off in [-2.21,-1.76,.0,1.76,2.21]:
				for v in [4.35,7.6,11.6,14.05]:
					for yaw_delta in [-.664,.0,.664]:
						for charge in [.0,.63,1.]:
							var g=preload("res://windjump.gd").new(road)
							g.mode=1
							g.next=n
							g.s=g.LIPS[n]-.001
							g.lane=off
							g.world_x=road.center_x(g.s)+road.offset(g.s)+off
							g.speed=v
							var axis=road.forward(g.s)
							g.yaw=atan2(axis.x,-axis.z)+yaw_delta
							g.released=1.15
							g.release_power=charge
							g.refresh()
							g.launch30()
							var peak_lane:=.0
							for step in 255:
								g.tick(1./120.,1.,.0,.0,false)
								peak_lane=maxf(peak_lane,absf(g.lane))
								if not g.airborne:break
								var launch:Dictionary=g.passes30.back()
								var err:float=launch.p[1]+launch.vy*g.arc_time-4.905*g.arc_time*g.arc_time-g.anchor.y
								worst_error=maxf(absf(err),worst_error)
							limit=maxf(limit,peak_lane)
							longest=maxf(longest,g.arc_time)
							guard+=int(g.contacts30>0)
							if g.next!=n+1 or g.airborne or peak_lane>2.381 or g.arc_time>=2.1 or g.art30!=0:
								if fail<5:print("FAIL ",[n,branch,yaw_delta,off,v,charge,g.lane,g.arc_time,g.next,g.art30])
								fail+=1
							checks+=1
	print("VERGE ",[checks,fail,limit,longest,worst_error,guard])
	quit(1 if fail or worst_error>.001 else 0)
