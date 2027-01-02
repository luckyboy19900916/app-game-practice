extends RefCounted
## A voluntary welcome in the quiet left portrait. No root, board, placement,
## camera, skin identity, animation cue, shadow or unrelated cat is changed.
## The white adult uses its own actual forearm, entire paw and its existing
## neck pivot. The same real kitten only tucks the neck by a measured small amount.
const SHA:="ccc0240a7c015c5b9cac4c1f6f88157a108d846ae1befea85770550900fc80c4"
const CHEEKS:Array[Vector3]=[
	Vector3(-.4138845,.0596255,.0249254),Vector3(-.4327085,.0582812,.0588371),
	Vector3(-.4362811,.0589414,.0812000),Vector3(-.4194910,.0583165,.1253180),
	Vector3(-.4381268,.0936439,.0241967),Vector3(-.4533370,.0932284,.0588442),
	Vector3(-.4562654,.0939274,.0764841),Vector3(-.4557772,.0936000,.0900000),
	Vector3(-.4445558,.0937571,.1252213),Vector3(-.4112995,.0936000,.1615507),
	Vector3(-.4421020,.1200000,.0240000),Vector3(-.4575874,.1200000,.0592000),
	Vector3(-.4605569,.1200000,.0812000),Vector3(-.4602385,.1200000,.0900000),
	Vector3(-.4502835,.1244000,.1252000),Vector3(-.4207103,.1288000,.1618701),
	Vector3(-.4343276,.1604116,.0228137),Vector3(-.4477376,.1612085,.0579883),
	Vector3(-.4519245,.1607229,.0856000),Vector3(-.4518563,.1605565,.0900000),
	Vector3(-.4405827,.1641974,.1253989),Vector3(-.4120093,.1603430,.1619862),
	Vector3(-.4254259,.1963049,.0592000),Vector3(-.4275674,.1951174,.0939895),
	Vector3(-.4160348,.1959662,.1252000),Vector3(-.43415004,.17848393,.12080002)]
const MAX_ARC:=deg_to_rad(52.)
const GAP_BUDGET:=.008
var game
var white:Node3D
var torso:MeshInstance3D
var shoulder:MeshInstance3D
var palm:MeshInstance3D
var white_head:Node3D
var white_skull:MeshInstance3D
var arm:Array[MeshInstance3D]=[]
var white_parts:Array[MeshInstance3D]=[]
var saved:Array[Dictionary]=[]
var saved_bones:Dictionary={}
var enabled:=false
var active:=false
var start_time:=0.0
var start_amount:=0.
var amount:=0.
var turn_amount:=0.
var lean_mm:=0.
var lean_budget:=0.
var lean_direction:=Vector3.ZERO
var allowed_arc:=MAX_ARC
var contact_anchor:=Vector3.ZERO
var chosen_root:=Vector3.ZERO
var pointer_intent:Dictionary={}
var notes:Array[Dictionary]=[]
var reason:="quiet"
var last_measure:Dictionary={}
var setup_ok:=false
var anatomical_back:=Vector3.BACK

func setup(host)->bool:
	game=host
	var a:Dictionary=game.cast._actors[2]
	white=a.model;white_head=a.head_pose;white_skull=game.cast.heads[2]
	if not white or not white_head or not white_skull:return false
	for n in white.find_children("*","MeshInstance3D",true,false):
		var mi:=n as MeshInstance3D
		if not mi or not mi.mesh:continue
		white_parts.append(mi)
		var label:=String(mi.name).to_lower()
		if "diagonal crescent sleeping torso" in label:torso=mi
		if "tucked opposite forearm" in label:shoulder=mi
		if "folded far forepaw palm" in label:palm=mi
		if "folded far forepaw" in label or "tucked opposite forearm" in label:arm.append(mi)
	setup_ok=torso!=null and shoulder!=null and palm!=null and arm.size()==12
	return setup_ok

func _nest():
	return game.player_nest
func _kit()->Node3D:
	return _nest().model if _nest()!=null else null
func _skel()->Skeleton3D:
	return _nest().skeleton if _nest()!=null else null
func _refresh()->void:
	# R42's actual same-skin triangle picker does not retain stale matrix data.
	# R41 fixture has no rig object; its fixed pick is only used after grab restore.
	var rig:Variant=null
	for prop in game.cast.get_property_list():
		if str(prop.name)=="kit_rig":rig=game.cast.get("kit_rig");break
	if rig!=null and rig.has_method("refresh_skin"):rig.refresh_skin()

func _world_points(mi:MeshInstance3D,s:int=0)->PackedVector3Array:
	var v:PackedVector3Array=game.cast.afternoon_body_vertices(mi,s)
	if v.is_empty() and s==0:v=game.cast.story_lid_surface_vertices(mi)
	if v.is_empty():v=mi.mesh.surface_get_arrays(s)[Mesh.ARRAY_VERTEX]
	return v
func _closest_triangle(p:Vector3,a:Vector3,b:Vector3,c:Vector3)->Vector3:
	var ab:=b-a;var ac:=c-a;var ap:=p-a
	var d1:=ab.dot(ap);var d2:=ac.dot(ap)
	if d1<=0. and d2<=0.:return a
	var bp:=p-b;var d3:=ab.dot(bp);var d4:=ac.dot(bp)
	if d3>=0. and d4<=d3:return b
	var vc:=d1*d4-d3*d2
	if vc<=0. and d1>=0. and d3<=0.:return a+ab*(d1/maxf(.00000000001,d1-d3))
	var cp:=p-c;var d5:=ab.dot(cp);var d6:=ac.dot(cp)
	if d6>=0. and d5<=d6:return c
	var vb:=d5*d2-d1*d6
	if vb<=0. and d2>=0. and d6<=0.:return a+ac*(d2/maxf(.00000000001,d2-d6))
	var va:=d3*d6-d5*d4
	if va<=0. and d4-d3>=0. and d5-d6>=0.:
		var x:=d4-d3;var y:=d5-d6
		return b+(c-b)*(x/maxf(.00000000001,x+y))
	var inv:=1./maxf(.00000000001,va+vb+vc)
	return a+ab*(vb*inv)+ac*(vc*inv)

# The snapshot lasts for this synchronous gesture only. Blend weights, head
# pose, torso vertices and all triangle bounds are read anew on the next event.
# Contiguous native-triangle blocks are only a broad phase. Every winner is
# still an original cheek vs the exact closest point on a posed white triangle.
const RIB_BLOCK:=24
const DIST_BOUND_SLOP2:=0.0000005
func _rib_snapshot()->Dictionary:
	var tf:=torso.global_transform
	var pts:=_world_points(torso)
	var ix:PackedInt32Array=torso.mesh.surface_get_arrays(0)[Mesh.ARRAY_INDEX]
	var world_box:=AABB(tf*pts[0],Vector3.ZERO)
	for j in pts.size():
		var p:=tf*pts[j]
		pts[j]=p;world_box=world_box.expand(p)
	var tri_count:=int(ix.size()/3)
	var nb:=ceili(float(tri_count)/RIB_BLOCK)
	var lo:=PackedVector3Array();var hi:=PackedVector3Array()
	var block_lo:=PackedVector3Array();var block_hi:=PackedVector3Array()
	lo.resize(tri_count);hi.resize(tri_count);block_lo.resize(nb);block_hi.resize(nb)
	for ib in nb:
		var first:=ib*RIB_BLOCK;var last:=mini(first+RIB_BLOCK,tri_count)
		var low:=pts[ix[first*3]];var high:=low
		for it in range(first,last):
			var j:=it*3
			var a:=pts[ix[j]];var b:=pts[ix[j+1]];var c:=pts[ix[j+2]]
			var l:=a.min(b).min(c);var u:=a.max(b).max(c)
			lo[it]=l;hi[it]=u;low=low.min(l);high=high.max(u)
		block_lo[ib]=low;block_hi[ib]=high
	var center:=world_box.get_center()
	var back:=center-_center(white_skull);back.y=0.
	return {"pts":pts,"ix":ix,"lo":lo,"hi":hi,"block_lo":block_lo,"block_hi":block_hi,"center":center,"back":back.normalized()}

func _measure(root_world:Vector3)->Dictionary:
	return _measure_on(root_world,_rib_snapshot())

func _measure_on(root_world:Vector3,snap:Dictionary)->Dictionary:
	var pts:PackedVector3Array=snap.pts;var ix:PackedInt32Array=snap.ix
	var lo:PackedVector3Array=snap.lo;var hi:PackedVector3Array=snap.hi
	var block_lo:PackedVector3Array=snap.block_lo;var block_hi:PackedVector3Array=snap.block_hi
	var samples:=PackedVector3Array()
	var box:=AABB(root_world+CHEEKS[0],Vector3.ZERO)
	for cp in CHEEKS:
		var p:=root_world+cp;samples.append(p);box=box.expand(p)
	var smin:=box.position;var smax:=box.end
	box=box.grow(.34)
	var min2:=.34*.34;var best:=Vector3.ZERO;var source:=Vector3.ZERO
	# One original vertex per block supplies a rigorous upper bound, not a
	# substituted answer. Keep min2 separate so equal-distance ties are still
	# won by the original first triangle/cheek in immutable source order.
	var cutoff:=min2;var seed:=samples[int(samples.size()/2)]
	for ib in block_lo.size():
		cutoff=minf(cutoff,seed.distance_squared_to(pts[ix[ib*RIB_BLOCK*3]]))
	cutoff+=DIST_BOUND_SLOP2
	for ib in block_lo.size():
		var bl:=block_lo[ib];var bu:=block_hi[ib]
		if (bl-smax).max(smin-bu).max(Vector3.ZERO).length_squared()>cutoff:continue
		for it in range(ib*RIB_BLOCK,mini((ib+1)*RIB_BLOCK,lo.size())):
			var l:=lo[it];var u:=hi[it]
			if (l-smax).max(smin-u).max(Vector3.ZERO).length_squared()>cutoff:continue
			var j:=it*3
			var a:=pts[ix[j]];var b:=pts[ix[j+1]];var c:=pts[ix[j+2]]
			if not box.intersects(AABB(a,Vector3.ZERO).expand(b).expand(c).grow(.00001)):continue
			for p in samples:
				if p.distance_squared_to(p.clamp(l,u))>cutoff:continue
				var q:=_closest_triangle(p,a,b,c);var d:=p.distance_squared_to(q)
				if d<min2:
					min2=d;best=q;source=p;cutoff=minf(cutoff,d+DIST_BOUND_SLOP2)
	if best==Vector3.ZERO:return {"gap":.34,"candidate":false}
	var center:Vector3=snap.center;var back:Vector3=snap.back
	var along:=(best-center).dot(back)
	var toward:=source-best
	var face_side:=toward.normalized().dot(Vector3.RIGHT)
	return {"gap":sqrt(min2),"point":best,"cheek":source,"along_rib":along,"right_facing":face_side,"candidate":sqrt(min2)<.078 and absf(along)<.24 and face_side>.50}

func _center(node:MeshInstance3D)->Vector3:
	var v:=_world_points(node);var tf:=node.global_transform
	var box:=AABB(tf*v[0],Vector3.ZERO)
	for p in v:box=box.expand(tf*p)
	return box.get_center()

func _back()->Vector3:
	var d:Vector3=_center(torso)-_center(white_skull)
	d.y=0.
	return d.normalized()

func _hinge()->Vector3:
	# World root of the existing tucked opposite forearm rather than palm
	# center. Offset is along actual white skull->torso anatomical direction.
	return _center(shoulder)+anatomical_back*.060-Vector3.UP*.125

func _axis(hinge:Vector3,target:Vector3)->Vector3:
	var d:=target-hinge;d.y=0.
	return (Basis(Vector3.UP,deg_to_rad(-35.))*Vector3.UP.cross(d.normalized())).normalized()

func _arc_guard()->float:
	var h:=_hinge();var ax:=_axis(h,_kit().global_position)
	var b:=(AABB(Vector3(-.461,.00035,-.267),Vector3(.953,.34,.562)))
	var kb:=(_kit().global_transform*b).grow(.014)
	var top:=MAX_ARC
	# Vector3.rotated uses this same axis-angle basis. Build it once per
	# angular substep, not once for every vertex/substep pair.
	var rotations:Array[Basis]=[]
	var angles:=PackedFloat64Array()
	for k in range(1,14):
		var a:=deg_to_rad(4.*k);angles.append(a);rotations.append(Basis(ax,a))
	for node in arm:
		var v:=_world_points(node);var tf:=node.global_transform
		var w:=PackedVector3Array();w.resize(v.size())
		if v.is_empty():continue
		var bounds:=AABB(tf*v[0]-h,Vector3.ZERO)
		for j in v.size():
			w[j]=tf*v[j]-h;bounds=bounds.expand(w[j])
		# Every actual posed vertex is in bounds. A transformed enclosing
		# box may reject an ENTIRE angle only if separated from the original
		# kitten guard. Additional 0.5mm padding is conservative rounding
		# allowance. Uncertain angle -> test each original vertex normally.
		var possible:=PackedByteArray();possible.resize(13);var any:=false
		for k in 13:
			if angles[k]>top+.00001:break
			if (Transform3D(rotations[k],h)*bounds).grow(.0005).intersects(kb):
				possible[k]=1;any=true
		if not any:continue
		# Preserve the exact original vertex-first order, 4-degree steps
		# and the earlier two-step backoff, including in collisions.
		for delta in w:
			for k in 13:
				if angles[k]>top+.00001:break
				if not possible[k]:continue
				if kb.has_point(h+rotations[k]*delta):
					top=minf(top,deg_to_rad(4.*maxi(0,k-1)));break
	return top

func _ready_now()->bool:
	return setup_ok and enabled and _kit()!=null and _nest().visible and str(_nest().branch)=="left" and game.quiet_portrait and game.stage==7 and game.finished and not _nest().armed

func _activate(tag:String,known:Dictionary={})->void:
	if not _ready_now():return
	# A second user gesture can invite a glance without pulling the already
	# resting paw back to its face. All geometry remains at chosen location.
	var overlay_dirty:=not saved.is_empty() or not saved_bones.is_empty()
	before_cast()
	var base:Vector3=_kit().global_position
	# A normal kitten grab already restored both actors before drag. Even
	# so, never reuse the endpoint if there was an outstanding overlay.
	var frame:Dictionary
	var result:Dictionary
	if known.is_empty() or overlay_dirty:
		frame=_rib_snapshot();result=_measure_on(base,frame)
	else:
		frame=known.frame;result=known.result
	last_measure=result
	if not bool(result.get("candidate",false)):
		notes.append({"event":"not-near-white-rib","source":tag,"root":base,"measure":result});return
	anatomical_back=frame.back
	var a:=_arc_guard()
	if a<deg_to_rad(28.):
		notes.append({"event":"unsafe-arc-no-welcome","source":tag,"root":base,"arc_deg":rad_to_deg(a)});return
	active=true;chosen_root=base;contact_anchor=result.point
	start_amount=amount;start_time=game.clock;allowed_arc=a
	lean_direction=(Vector3(result.point)-Vector3(result.cheek));lean_direction.y=0.
	lean_direction=lean_direction.normalized()
	lean_budget=clampf(float(result.gap)-GAP_BUDGET,0.,.011)
	reason=tag
	notes.append({"event":"welcome-accepted","source":tag,"root":base,"measure":result,"arc_deg":rad_to_deg(a),"neck_budget_mm":lean_budget*1000.})

func on_kit_release(start_world:Vector3)->void:
	if not _ready_now():return
	var end:Vector3=_kit().global_position
	if end.distance_to(start_world)<.070:return
	var frame:=_rib_snapshot()
	var initial:=_measure_on(start_world,frame)
	var final:=_measure_on(end,frame)
	notes.append({"event":"real-hand-release","start_root":start_world,"end_root":end,"initial_gap":float(initial.gap),"end_gap":float(final.gap)})
	# Merely releasing a kitten already resting beside the white one should
	# not replay an authored scene. Only a deliberately approached material.
	if float(initial.gap)>.105 and float(final.gap)<float(initial.gap)-.035:
		_activate("hand-brought-kitten",{"frame":frame,"result":final})

func _white_hit(camera:Camera3D,p:Vector2)->Dictionary:
	if game._pet_at_live(p)!=2:return {}
	var o:=camera.project_ray_origin(p);var d:=camera.project_ray_normal(p).normalized()
	var best:=INF;var hit:Dictionary={}
	for mi in white_parts:
		if not mi.is_visible_in_tree():continue
		var tf:=mi.global_transform
		if (tf*mi.get_aabb()).grow(.16).intersects_ray(o,d)==null:continue
		var inv:=tf.affine_inverse();var ro:=inv*o;var rd:Vector3=(inv.basis*d).normalized()
		for s in mi.mesh.get_surface_count():
			var v:=_world_points(mi,s)
			var ix:PackedInt32Array=mi.mesh.surface_get_arrays(s)[Mesh.ARRAY_INDEX]
			for k in range(0,ix.size(),3):
				var q:Variant=Geometry3D.ray_intersects_triangle(ro,rd,v[ix[k]],v[ix[k+1]],v[ix[k+2]])
				if q is Vector3:
					var world:=tf*Vector3(q);var dst:=world.distance_to(o)
					if dst<best:best=dst;hit={"part":str(mi.name),"triangle":int(k/3),"world":world}
	if hit.is_empty():return {}
	var n:String=String(hit.part).to_lower()
	if "forepaw" in n or "paw pillow" in n or "forearm" in n or "pillow side shoulder" in n or "feline skull" in n or "cheek mass" in n or "muzzle" in n or "whisker" in n or "eyelid" in n or "nose" in n or "mouth" in n or "ear cup" in n:return hit
	return {}

func on_pointer_press(camera:Camera3D,p:Vector2)->void:
	pointer_intent={}
	if not _ready_now():return
	var h:=_white_hit(camera,p)
	if not h.is_empty():pointer_intent={"pixel":p,"hit":h}

func on_pointer_release(camera:Camera3D,p:Vector2,cancelled:bool)->void:
	var intent:=pointer_intent;pointer_intent={}
	if cancelled or intent.is_empty() or not _ready_now():return
	var begin:Vector2=intent.pixel;var motion:=p-begin
	# White material under the actual press. The person may tap the face or
	# follow their own direction toward the visible kitten, not a fixed zone.
	var target:Vector2=camera.unproject_position(_kit().global_position+Vector3(-.23,.23,.055))
	var towards:Vector2=target-begin
	if motion.length()<12. or (motion.dot(towards)>0. and motion.normalized().dot(towards.normalized())>.38):
		notes.append({"event":"white-face-forearm-intent","actual_hit":intent.hit,"press":begin,"release":p})
		_activate("hand-invites-white")

func before_cast()->void:
	for row in saved:
		if is_instance_valid(row.node):row.node.global_transform=row.transform
	saved.clear()
	var s:=_skel()
	if s!=null:
		for bone in saved_bones.keys():s.set_bone_pose_position(int(bone),saved_bones[bone])
		if not saved_bones.is_empty():s.force_update_all_bone_transforms()
	saved_bones.clear()

func cancel()->void:
	before_cast()
	var had:=active or amount>.0001
	active=false;amount=0.;turn_amount=0.;lean_mm=0.;lean_budget=0.;pointer_intent={}
	if had:notes.append({"event":"welcome-cancelled-and-original-geometry-restored","reason":reason})
	reason="quiet"
	_refresh()

func on_kit_grab()->void:
	cancel()

func update(_dt:float,is_destination:bool)->void:
	enabled=setup_ok and is_destination
	if not enabled:
		if active or amount>.0001:cancel()
		return
	if not active:return
	if _kit()==null or _nest().armed or _kit().global_position.distance_to(chosen_root)>.001:
		cancel();return
	var age:float=game.clock-start_time
	if game.reduced_motion:age=2.
	var rise:=smoothstep(.24,1.10,age)
	amount=lerpf(start_amount,1.,rise)
	# The attention turn precedes the separate shoulder movement. Eyes
	# remain the original sleepy lids, not invented iris stickers.
	var attention:=smoothstep(.025,.28,age)*(1.-smoothstep(.78,1.65,age))
	turn_amount=.72*attention+.28*smoothstep(.0,.24,age)
	var h:=_hinge();var axis:=_axis(h,chosen_root)
	var a:=Basis(axis,allowed_arc*amount)
	for node in arm:
		var rest:=node.global_transform
		saved.append({"node":node,"transform":rest})
		node.global_transform=Transform3D(a*rest.basis,h+a*(rest.origin-h))
	# Original white face pivot: no translation. Turn toward the real chosen
	# kitten on its anatomical neck, then rest with a small looking bias.
	var ht:=white_head.global_transform
	var f:=_center(white_skull)
	var v:=chosen_root-f;v.y=0.
	
	# White face originally points toward camera/belly, not directly at
	# kitten. The signed acute tilt is intentionally bounded from the real bearing.
	var sign0:=1. if v.x>=0. else -1.
	var yaw:=Basis(Vector3.UP,sign0*deg_to_rad(12.)*turn_amount)
	var tilt:=Basis(Vector3.FORWARD,deg_to_rad(-3.)*turn_amount)
	saved.append({"node":white_head,"transform":ht})
	white_head.global_transform=Transform3D(yaw*tilt*ht.basis,ht.origin)
	# The Neck position is a kinematic, real skin move; the selected root,
	# shoulder pivot, near forepaw and four support zones do not move.
	var s:=_skel()
	lean_mm=lean_budget*1000.*smoothstep(.83,1.65,age)
	if s!=null and lean_mm>.00001:
		var neck:=s.find_bone("Neck")
		if neck>=0:
			var bp:=s.get_bone_pose_position(neck)
			saved_bones[neck]=bp
			var parent:=s.get_bone_parent(neck)
			var parent_xf:=s.global_transform*s.get_bone_global_pose(parent)
			var d:Vector3=parent_xf.basis.inverse()*(lean_direction*(lean_mm*.001))
			s.set_bone_pose_position(neck,bp+d)
			s.force_update_all_bone_transforms()
			_refresh()

func probe()->Dictionary:
	return {"active":active,"amount":amount,"turn_amount":turn_amount,"neck_mm":lean_mm,"why":reason,"notes":notes.duplicate(true),"same_kit_root":str(chosen_root),"last_measure":last_measure}
