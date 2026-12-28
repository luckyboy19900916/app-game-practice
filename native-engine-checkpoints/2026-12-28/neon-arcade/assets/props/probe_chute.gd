extends SceneTree
const Props=preload("res://props.gd")
func _initialize()->void:call_deferred("_run")
func _run()->void:
	var p:=Props.new();root.add_child(p)
	var names=["FrontLeftOutletJamb","FrontRightOutletJamb","FrontPanelBelowOutlet","FrontPanelAboveOutlet","PrizeOpeningLeftFrame","PrizeOpeningRightFrame","PrizeOpeningTopFrame","PrizeOpeningLowerFrame","RoundedIvoryJoystickConsole","ConsoleUnderBezel","LowTraySafetyLip","RoundedTraySide","ChuteRimRight","ChuteRimBack"]
	var obstacles:Dictionary={}
	for n in p.cabinet.find_children("*","MeshInstance3D",true,false):
		for prefix in names:
			if str(n.name).begins_with(prefix):
				obstacles[str(n.name)]=n.global_transform*n.mesh.get_aabb();break
	var total_hits:=0
	for i in range(3):
		var toy:=p.toy_roots[i];var points:=PackedVector3Array()
		for n:MeshInstance3D in toy.find_children("*","MeshInstance3D",true,false):
			var local:Transform3D=toy.global_transform.affine_inverse()*n.global_transform
			for surface in range(n.mesh.get_surface_count()):
				var vertices:PackedVector3Array=n.mesh.surface_get_arrays(surface)[Mesh.ARRAY_VERTEX]
				for v in vertices:points.append(local*v)
		var lower_envelope:=99.;var max_lateral:=0.
		for v in points:
			lower_envelope=minf(lower_envelope,v.y+(.35/.44)*v.z)
			max_lateral=maxf(max_lateral,absf(v.x-(.18/.44)*v.z))
		var hits:Dictionary={};var max_y:=0.;var intervals:Dictionary={}
		for s in range(101):
			var u:=float(s)/100.;var pos:=Vector3(.69,.73,1.81).lerp(Vector3(.87,.38,2.25),u)
			var envelope:AABB=p.toy_specs[i].bounds;envelope.position+=pos
			var candidates:Array=[]
			for k in obstacles.keys():
				if obstacles[k].intersects(envelope):candidates.append(k)
			if candidates.is_empty():continue
			for v in points:
				var x:=pos+v
				for k in candidates:
					if obstacles[k].grow(-.001).has_point(x):
						hits[k]=int(hits.get(k,0))+1;max_y=maxf(max_y,x.y);total_hits+=1
						var bounds:Vector2=intervals.get(k,Vector2(u,u));bounds.x=minf(bounds.x,u);bounds.y=maxf(bounds.y,u);intervals[k]=bounds
		print("CHUTE_TARGET ",i," points=",points.size()," hits=",hits," max_y=",max_y," intervals=",intervals," lower_slope_envelope=",lower_envelope," max_guide_lateral=",max_lateral)
		if lower_envelope<=-.140 or max_lateral>=.230:total_hits+=1
	print("PRIZE_SHELL_VERTEX_INTRUSIONS=",total_hits)
	quit(0 if total_hits==0 else 1)
