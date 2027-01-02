extends RefCounted
# R42 same real skinned actor, original R41 quiet placement rules.
# A single imported, static skinned kitten stays visible throughout the
# destination portrait. Actual source triangle BVH picks this same skin.
# Conservative configuration space was built from ALL actual triangles of
# this fixed skin and adult quiet snapshots; it is not a low-poly collider.
const BASE:="res://assets/player-nest/"
const SHA:="ccc0240a7c015c5b9cac4c1f6f88157a108d846ae1befea85770550900fc80c4"
var game
var model:Node3D
var skin:MeshInstance3D
var skeleton:Skeleton3D
var ready:=false
var visible:=false
var branch:=""
var step:=.004
var fields:Dictionary={}
var planes:Array[Vector3]=[]
var root_base:=Vector3.ZERO
var offset:=Vector2.ZERO
var committed:=Vector2.ZERO
var armed:=false
var dragging:=false
var hand_floor_y:=.05
var start_px:=Vector2.ZERO
var last_hand:=Vector2.ZERO
var grip:Dictionary={}
var events:Array[Dictionary]=[]
var move_count:=0
var blocked_count:=0
var constraint_dir:=Vector2.ZERO
var max_input_ms:=0.
var max_pick_ms:=0.
var import_receipt:Dictionary={}
var active_file:Dictionary={}
func setup(host)->bool:
	game=host
	var began:=Time.get_ticks_usec()
	if FileAccess.get_sha256(BASE+"Mikan_SideRest.glb")!=SHA:return false
	var choice:="field-contact.json"
	if OS.get_cmdline_user_args().has("--nest-broad"):choice="field.json"
	elif OS.get_cmdline_user_args().has("--nest-precise"):choice="field-precise.json"
	var info:=FileAccess.open(BASE+choice,FileAccess.READ)
	if info==null:return false
	var meta=JSON.parse_string(info.get_as_text());info.close()
	if not meta is Dictionary or meta.kit_sha!=SHA:return false
	step=float(meta.step)
	for side in ["left","right"]:
		var f:Dictionary=meta.fields[side]
		var path:=BASE+str(f.file)
		if FileAccess.get_sha256(path)!=str(f.sha256):return false
		var data:=FileAccess.get_file_as_bytes(path)
		if data.size()!=int(f.width)*int(f.height) or bool(f.initial_blocked):return false
		fields[side]={"bytes":data,"origin":Vector2i(f.origin_cells[0],f.origin_cells[1]),"width":int(f.width),"height":int(f.height)}
	var rig=game.cast.kit_rig
	if rig==null or not rig.ready:return false
	model=rig.model;skin=rig.skin;skeleton=rig.skeleton
	if rig.verts.size()!=int(meta.verts) or rig.indices.size()!=int(meta.tris)*3:return false
	# Exact convex flat cap of actual original rug; all original kitten
	# x/z vertices' convex envelope erodes it for translation.
	var rv:PackedVector3Array=game.env.rug.mesh.surface_get_arrays(0)[Mesh.ARRAY_VERTEX]
	var top:=PackedVector2Array();var rug:MeshInstance3D=game.env.rug
	for p in rv:
		var w:Vector3=rug.global_transform*p
		if absf(w.y-.05)<.000001:top.append(Vector2(w.x,w.z))
	var poly:=Geometry2D.convex_hull(top)
	if poly.size()<5:return false
	var orientation:=0.
	for j in range(poly.size()-1):orientation+=poly[j].cross(poly[j+1])
	var orient:=1. if orientation>0. else -1.
	for j in range(poly.size()-1):
		var a:=poly[j];var c:=poly[j+1];var e:=c-a
		if e.length()<.0000001:continue
		var inward:=Vector2(-e.y,e.x).normalized()*orient
		var minproj:=INF
		for pt in meta.root_hull:minproj=minf(minproj,inward.dot(Vector2(pt[0],pt[1])))
		planes.append(Vector3(inward.x,inward.y,inward.dot(a)-minproj+.002))
	ready=true
	import_receipt=game.cast.kit_rig.import_receipt.duplicate(true)
	import_receipt["portrait_same_skin"]=true
	print("R42_NEST_SHARED_KIT ",JSON.stringify(import_receipt))
	return true
func reset()->void:
	visible=false;branch="";offset=Vector2.ZERO;committed=Vector2.ZERO;armed=false;dragging=false;grip={};events.clear();move_count=0;blocked_count=0;constraint_dir=Vector2.ZERO;max_input_ms=0.;max_pick_ms=0.
func update(is_destination:bool,side:String,base:Vector3,dt:float=0.)->void:
	if not ready:return
	if not is_destination:
		if visible:
			cancel();game.cast.kit_rig.quiet_mode=false;model.transform=Transform3D.IDENTITY
		visible=false;return
	if not visible or branch!=side:
		branch=side;active_file=fields.get(branch,{})
		if active_file.is_empty():return
		game.cast.kit_rig.portrait_rest()
	root_base=base
	# Original cast root stays available for adult story pose sampling;
	# this is the very same new skin that was held and landed, in its
	# neutral authored side rest, not a second portrait-only model.
	model.global_transform=Transform3D(Basis.IDENTITY,base+Vector3(offset.x,0.,offset.y))
	visible=true
	# A real regrab may interrupt the one-pet bone response. Continuously
	# restore the established rest pose while maintaining the projected
	# *same material* point, unless the actual placement constraint stops it.
	var rig=game.cast.kit_rig
	if dragging and dt>0. and not grip.is_empty() and rig.has_quiet_pose():
		var previous:Vector2=game.camera.unproject_position(skin.to_global(rig.point_of(grip)))
		rig.quiet_unwind(dt)
		var local:Vector3=rig.point_of(grip)
		var o:Vector3=game.camera.project_ray_origin(previous);var d:Vector3=game.camera.project_ray_normal(previous)
		if absf(d.y)>.000001:
			var at:=o+d*((root_base.y+local.y-o.y)/d.y)
			var wanted:=Vector2(at.x-local.x,at.z-local.z)
			var prior:=Vector2(root_base.x,root_base.z)+offset
			var permitted:=sweep(prior,wanted-prior)
			offset=permitted-Vector2(root_base.x,root_base.z)
			model.global_transform=Transform3D(Basis.IDENTITY,base+Vector3(offset.x,0.,offset.y))
func pick(o:Vector3,d:Vector3)->Dictionary:
	if not visible or not ready:return {}
	var hit:Dictionary=game.cast.kit_rig.ray_pick(o,d)
	max_pick_ms=maxf(max_pick_ms,game.cast.kit_rig.max_pick_ms)
	return hit
func allow(q:Vector2,guard:float=.015)->bool:
	if not ready or active_file.is_empty():return false
	for p in planes:
		if p.x*q.x+p.y*q.y<p.z:return false
	# A source vertex translated by any subcell displacement can occupy
	# just the floor or ceil grid-shift on each axis. Check all four (not
	# nearest-cell only). The SAT field includes the complete source face.
	var g0:=Vector2i(floori(q.x/step-guard),floori(q.y/step-guard))-Vector2i(active_file.origin)
	var g1:=Vector2i(ceili(q.x/step+guard),ceili(q.y/step+guard))-Vector2i(active_file.origin)
	var width:int=active_file.width;var height:int=active_file.height
	var data:PackedByteArray=active_file.bytes
	for z in range(maxi(0,g0.y),mini(height,g1.y+1)):
		for x in range(maxi(0,g0.x),mini(width,g1.x+1)):
			if data[z*width+x]!=0:return false
	return true
func response_clear()->bool:
	if not visible or not ready:return false
	var origin:=Vector2(root_base.x+offset.x,root_base.z+offset.y)
	for dir in [Vector2.RIGHT,Vector2.LEFT,Vector2.UP,Vector2.DOWN,Vector2(.707,.707),Vector2(.707,-.707),Vector2(-.707,.707),Vector2(-.707,-.707)]:
		if not allow(origin+Vector2(dir)*.088):return false
	return true
func plane(camera:Camera3D,p:Vector2)->Variant:
	var o:=camera.project_ray_origin(p);var d:=camera.project_ray_normal(p)
	if absf(d.y)<.000001:return null
	var t:=(hand_floor_y-o.y)/d.y
	if t<0.:return null
	var q:=o+d*t
	return Vector2(q.x,q.z)
func begin(camera:Camera3D,p:Vector2,hit:Dictionary)->bool:
	if not visible or not ready or hit.is_empty() or hit.skin!=skin.get_instance_id():return false
	# A genuine native source triangle in the very same visible skin.
	armed=true;dragging=false;grip=hit.duplicate(true);start_px=p
	game.cast.kit_rig.quiet_cancel(float(game.cast._actors[4].pet_at))
	hand_floor_y=float(hit.world.y)
	var q:Variant=plane(camera,p)
	if q==null:armed=false;return false
	last_hand=q
	events.append({"event":"arm","triangle":grip.triangle,"pixel":p,"world":hit.world,"root":model.global_position,"mask":game.motion.occupancy})
	return true
func sweep(from:Vector2,delta:Vector2)->Vector2:
	if delta.length()<.00000001:return from
	# Exact grid boundary traversal/supercover. For every intersected
	# translation cell test its interior and boundary; no diagonal corner
	# can be skipped by a fixed frame/point sample. Rug erosion is convex.
	# Internal swept roots retain 0.48mm numerical boundary reserve.
	# Include both expanded floor/ceil boundary lines in the continuous
	# supercover; exact integer lines alone would miss a tiny guard strip.
	var guard:=.16
	var times:Array[float]=[0.,1.]
	for axis in 2:
		var a:=from[axis];var b:=a+delta[axis]
		if absf(delta[axis])<.000000001:continue
		for k in range(floori(minf(a,b)/step)-1,ceili(maxf(a,b)/step)+2):
			for fraction:float in [-guard,0.,guard]:
				var t:float=((float(k)+fraction)*step-a)/delta[axis]
				if t>.000000001 and t<.999999999:times.append(t)
	times.sort()
	var last:=from
	for j in range(1,times.size()):
		var prev:float=times[j-1];var next:float=times[j]
		for t in [(prev+next)*.5,next]:
			var q:Vector2=from+delta*t
			if not allow(q,guard):
				blocked_count+=1
				var bad:=q
				for k in 8:
					var mid:Vector2=(last+bad)*.5
					if allow(mid,guard):last=mid
					else:bad=mid
				# The skin now has a real rotated parent in R42. Retain a
				# sub-millimetre safe retreat from the lattice boundary so
				# parent/global float round trips cannot strand the next grab.
				var retreat:=minf(.00012,maxf(0.,last.distance_to(from)*.40))
				var safe:=last-delta.normalized()*retreat
				return safe if retreat>0. and allow(safe,guard) else last
			last=q
	return last
func move(camera:Camera3D,p:Vector2)->void:
	if not armed:return
	if not dragging:
		if p.distance_to(start_px)<12.:return
		dragging=true;events.append({"event":"drag","triangle":grip.triangle,"pixel":p,"root":model.global_position})
	var ts:=Time.get_ticks_usec()
	var raw:Variant=plane(camera,p)
	if not raw is Vector2:return
	var delta:Vector2=raw-last_hand
	last_hand=raw
	# button-up at the same coordinate must not erase the prior blocked
	# direction. A new actual hand moving away can then leave the boundary.
	if delta.length_squared()<.000000000001:return
	var prior:=Vector2(root_base.x,root_base.z)+offset
	var wanted:=prior+delta
	var target:=sweep(prior,delta)
	if target.distance_to(wanted)>.00002:
		# If the player changes the hand direction away from the previous
		# block, resolve their requested *components* along the boundary.
		# Nothing automatically travels around a neighbor while the hand
		# keeps pushing it; reverse/regrasp can leave a diagonal corner.
		var dir:=delta.normalized()
		if constraint_dir.length_squared()<.01:constraint_dir=dir
		elif dir.dot(constraint_dir)<.55:
			var rem:=wanted-target
			var xfirst:=sweep(target,Vector2(rem.x,0.))
			xfirst=sweep(xfirst,Vector2(0.,wanted.y-xfirst.y))
			var zfirst:=sweep(target,Vector2(0.,rem.y))
			zfirst=sweep(zfirst,Vector2(wanted.x-zfirst.x,0.))
			var better:=xfirst if xfirst.distance_squared_to(wanted)<zfirst.distance_squared_to(wanted) else zfirst
			if better.distance_squared_to(wanted)<target.distance_squared_to(wanted):target=better
	else:constraint_dir=Vector2.ZERO
	offset=target-Vector2(root_base.x,root_base.z)
	model.global_transform=Transform3D(Basis.IDENTITY,root_base+Vector3(offset.x,0.,offset.y))
	move_count+=1;max_input_ms=maxf(max_input_ms,(Time.get_ticks_usec()-ts)/1000.)
func release()->bool:
	if not armed:return false
	var did:=dragging
	if dragging:
		committed=offset
		events.append({"event":"placed-by-hand","root":model.global_position,"offset":committed,"triangle":grip.triangle,"mask":game.motion.occupancy,"blocked_samples":blocked_count})
	armed=false;dragging=false;grip={}
	return did
func cancel()->void:
	if armed and dragging:
		offset=committed
		if visible:model.global_transform=Transform3D(Basis.IDENTITY,root_base+Vector3(offset.x,0.,offset.y))
		events.append({"event":"cancel-uncommitted","root":model.global_position,"mask":game.motion.occupancy})
	armed=false;dragging=false;grip={}
