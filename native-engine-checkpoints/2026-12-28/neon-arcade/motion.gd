extends Node
## Free narrative arcade crane; all choices derive from a real world ray,
## carriage position, and authored mesh contact. No random rewards or money.
const CENTER:=Vector2(1.25,1.45)
const FLOOR:=1.19
const RAIL:=2.52
const REST:=2.34 # safe overhead carriage; original 2.16 is not clear above the piled models
const BASE_REST:=2.16
const HOLE:=Vector2(.69,1.81)
const FLAP:=Vector3(.87,.38,2.25)
const GLASS_MIN:=Vector2(.455,.805)
const GLASS_MAX:=Vector2(2.045,2.095)
const HOLE_MIN:=Vector2(.465,1.545)
const HOLE_MAX:=Vector2(.915,2.075)
const AIM_MIN:=Vector2(.67,1.01)
const AIM_MAX:=Vector2(1.83,1.87)
const TIP_RADIUS:=.026
const DECK=[
	["star",Vector3(1.41,1.19,1.79)],["octo",Vector3(1.79,1.19,1.41)],["dino",Vector3(.91,1.49,1.19)],
	["bunny",Vector3(1.79,1.19,1.81)],["bear",Vector3(1.07,1.19,1.81)],["duck",Vector3(.71,1.19,1.39)],
	["cat",Vector3(1.07,1.19,1.41)],["bear",Vector3(1.43,1.19,1.41)],["bunny",Vector3(.71,1.19,1.01)],
	["cat",Vector3(1.07,1.19,1.01)],["duck",Vector3(1.43,1.19,1.01)],["bunny",Vector3(1.79,1.19,1.01)],
	["bear",Vector3(1.61,1.47,1.19)],["cat",Vector3(1.27,1.48,1.17)]]
const YAW=[0.,0.,0.,.13,-.12,.22,-.14,.08,-.11,.21,-.20,.17,-.04,.12]
const KIND=["star","octo","dino"]
const ARM=[Vector3.ZERO,Vector3(.15,-.14,0),Vector3(.13,-.30,0),Vector3(.06,-.36,0)]
const TIP:=Vector3(.055,-.365,0)
const PIVOT:=Vector3(.05,-.03,0)
var input_ready:=false
var state:="rest"
var want:=""
var wanted_index:=-1
var claw_position:=Vector3(CENTER.x,REST,CENTER.y)
var target_xz:=CENTER
var velocity:=Vector2.ZERO
var grip:=0.
var claw_yaw:=0.
var _target_yaw:=0.
var grip_radius:=.0
var contact_height:=.22
var finger_angles:=PackedFloat32Array([.42,.42,.42])
var finger_tip_positions:=PackedVector3Array()
var over_index:=-1
var occupied_target:=-1
var held_index:=-1
var got_index:=-1
var round_success:=false
var out_mask:=0
var toy_positions:Array[Vector3]=[]
var toy_rotations:Array[Vector3]=[]
var toy_visible:=PackedByteArray()
var toy_out:=PackedByteArray()
var toy_taken:=PackedByteArray()
var attempts_log:Array[Dictionary]=[]
var state_log:Array[Dictionary]=[]
var pick_details:Dictionary={}
var contact_profiles:Array[Dictionary]=[]
var shapes:Array[Dictionary]=[]
var round_attempts:=0
var last_outcome:=""
var elapsed:=0.
var slip_pending:=false
var slip_performed:=false
var max_glass_violation:=0.
var max_held_anchor_error:=0.
var _roots:Array=[]
var _timer:=0.
var _lock:=-1
var _descent_y:=REST
var _carry_offset:=.60
var _closed:=PackedFloat32Array([-.12,-.12,-.12])
var _attempt:Dictionary={}
var _waypoints:Array[Vector2]=[]
var _waypoint:=0
var _fall_index:=-1
var _fall_start_y:=0.
var _fall_v:=0.
var _chute_start:=Vector3.ZERO
var _contact_samples:=0

func _ready()->void:
	reset(0)

func setup(toy_roots:Array,_deck:Array=[])->void:
	_roots=toy_roots.duplicate()
	shapes.clear();contact_profiles.clear()
	for i in range(DECK.size()):
		var node:Node3D=_roots[i] if i<_roots.size() else null
		var parts:Array=[]
		var bounds:=AABB()
		var any:=false
		var h:=.22
		if is_instance_valid(node):
			var inv:=node.global_transform.affine_inverse()
			var nodes:Array=[node];nodes.append_array(node.find_children("*","MeshInstance3D",true,false))
			for child in nodes:
				if not child is MeshInstance3D:continue
				var n:=child as MeshInstance3D
				if n.mesh==null:continue
				var fs:PackedVector3Array=n.mesh.get_faces()
				if fs.size()<3:continue
				var transform:=inv*n.global_transform
				var local:=PackedVector3Array()
				for p in fs:local.append(transform*p)
				var a:=AABB(local[0],Vector3.ZERO)
				for p in local:a=a.expand(p)
				bounds=a if not any else bounds.merge(a);any=true
				parts.append({"faces":local,"box":a})
			for c in node.find_children("*","Node3D",true,false):
				if str(c.name).to_lower().contains("gripcenter"):
					h=(inv*c.global_position).y;break
		if not any:bounds=AABB(Vector3(-.15,0,-.15),Vector3(.3,.4,.3))
		shapes.append({"parts":parts,"aabb":bounds,"real_mesh":any,"grip_y":clampf(h,.12,.30)})
	for i in range(DECK.size()):
		contact_profiles.append(_build_profile(i))
		shapes[i]["layers"]=_layer_boxes(i)
	reset(0)
	for i in range(contact_profiles.size()):
		var p:Dictionary=contact_profiles[i]
		print("CRANE_PROFILE ",i," ",DECK[i][0]," valid=",p.valid," mesh=",shapes[i].real_mesh," gaps=",p.gaps," angle=",p.angles," offset=",p.offset)

func _home(i:int)->Vector3:return DECK[i][1]
func _xz(p:Vector3)->Vector2:return Vector2(p.x,p.z)
func _world(v:Vector2,y:float)->Vector3:return Vector3(v.x,y,v.y)
func _yaw(i:int)->float:return float(YAW[i])
func _yaw_dir(finger:int,orientation:float=0.)->Vector3:return Basis(Vector3.UP,float(finger)*TAU/3.+.5+orientation)*Vector3.RIGHT
func _finger_local(p:Vector3,angle:float)->Vector3:return PIVOT+Basis(Vector3(0,0,1),angle)*p
func _finger_world(p:Vector3,angle:float,i:int,center:Vector3,orientation:float=-999.)->Vector3:return center+Basis(Vector3.UP,float(i)*TAU/3.+.5+(claw_yaw if orientation==-999. else orientation))*_finger_local(p,angle)
func _tip_y(angle:float)->float:return _finger_local(TIP,angle).y
func _tip_r(angle:float)->float:return _finger_local(TIP,angle).x

func _radius_angle(r:float)->float:
	var lo:=-.30;var hi:=.47
	for j in range(14):
		var mid:=(lo+hi)*.5
		if _tip_r(mid)<r:lo=mid
		else:hi=mid
	return (lo+hi)*.5

func _ray_shape(i:int,o:Vector3,d:Vector3)->float:
	if i<0 or i>=shapes.size():return -1.
	var s:Dictionary=shapes[i]
	if not s.real_mesh:return -1.
	var outer:AABB=s.aabb
	if outer.grow(.0001).intersects_ray(o,d)==null:return -1.
	var near:=INF
	for part:Dictionary in s.parts:
		var box:AABB=part.box
		if box.grow(.00001).intersects_ray(o,d)==null:continue
		var faces:PackedVector3Array=part.faces
		for j in range(0,faces.size()-2,3):
			var hit:Variant=Geometry3D.ray_intersects_triangle(o,d,faces[j],faces[j+1],faces[j+2])
			if hit!=null:
				var distance:float=(hit-o).dot(d)
				if distance>=0.:near=minf(near,distance)
	return near if is_finite(near) else -1.

func _surface_radius(i:int,finger:int,y:float,orientation:float=-999.)->float:
	var d:=Basis(Vector3.UP,-_yaw(i))*_yaw_dir(finger,claw_yaw if orientation==-999. else orientation)
	var o:=d*.75+Vector3.UP*y
	var dist:=_ray_shape(i,o,-d)
	return .75-dist if dist>=0. and dist<=.80 else -1.

func _clearance(center:Vector3,i:int,angle:float,orientation:float=-999.)->float:
	var gap:=INF
	var pts:Array=ARM.duplicate()
	pts.append(TIP)
	for p:Vector3 in pts:
		var w:=_finger_world(p,angle,i,center,orientation)
		var r:=.031 if p!=TIP else TIP_RADIUS
		gap=minf(gap,minf(minf(w.x-GLASS_MIN.x,GLASS_MAX.x-w.x),minf(w.z-GLASS_MIN.y,GLASS_MAX.y-w.z))-r)
	return gap

func _safe_angle(center:Vector3,index:int,desired:float,orientation:float=-999.)->float:
	var a:=clampf(desired,-.36,.47)
	if _clearance(center,index,a,orientation)>=.002:return a
	var best:=-.36
	for j in range(28):
		var mid:=lerpf(-.36,a,float(j)/27.)
		if _clearance(center,index,mid,orientation)>=.002:best=mid
	return best

func _preferred_orientation(i:int)->float:
	# Put the closest higher neighboring toy between two opening fingers.
	var nearest:=.355;var dir:=Vector2.ZERO
	for j in range(DECK.size()):
		if j==i or _home(j).y<_home(i).y+.10:continue
		var delta:=_xz(_home(j)-_home(i));var dist:=delta.length()
		if dist<nearest:nearest=dist;dir=delta
	if dir==Vector2.ZERO:return 0.
	var center:=atan2(-dir.y,dir.x)
	# Lower nearby stock also occupies the approach. Place all of this
	# connected angular sector between two fingers rather than pointing the
	# next finger directly at the lower neighbor.
	var low:=0.;var high:=0.
	for j in range(DECK.size()):
		if j==i:continue
		var d:=_xz(_home(j)-_home(i))
		if d.length()>.385 or d.length()<.001:continue
		var da:=angle_difference(center,atan2(-d.y,d.x))
		if absf(da)<1.10:low=minf(low,da);high=maxf(high,da)
	return wrapf(center+(low+high)*.5-(.5+PI/3.),-PI/3.,PI/3.)

func _build_profile(i:int)->Dictionary:
	if i>=shapes.size() or not shapes[i].real_mesh:
		return {"valid":false,"angles":[-.12,-.12,-.12],"gaps":[999.,999.,999.],"offset":.60,"contacts":0,"height":.22}
	var base:float=shapes[i].grip_y
	var orientation:=_preferred_orientation(i)
	var best={"valid":false,"angles":[0.,0.,0.],"gaps":[999.,999.,999.],"offset":.60,"contacts":0,"height":base,"score":INF,"yaw":orientation}
	# Solve true three individual finger-pad centers against actual local
	# triangles. Try the authored grip ring first and only nearby layers.
	var layers:=[base-.055,base-.025,base,base+.025,base+.055]
	if i==1:layers.push_front(base-.09)
	for layer in layers:
		var offset:float=clampf(layer,.13,.31)-_tip_y(.19)
		var angles:Array[float]=[];var gaps:Array[float]=[]
		var contacts:=0;var score:=0.
		for j in range(3):
			var a:=.15;var r:=-1.
			for iter in range(4):
				r=_surface_radius(i,j,offset+_tip_y(a),orientation)
				if r<0.:break
				a=_radius_angle(r+TIP_RADIUS+.001)
			a=_safe_angle(_world(_xz(_home(i)),_home(i).y+offset),j,a,orientation)
			r=_surface_radius(i,j,offset+_tip_y(a),orientation)
			var gap:=_tip_r(a)-TIP_RADIUS-r if r>=0. else 1.
			angles.append(a);gaps.append(gap)
			if absf(gap)<.012:contacts+=1
			score+=absf(gap)
		if contacts>int(best.contacts) or (contacts==int(best.contacts) and score<float(best.score)):
			best={"valid":contacts>=2 and gaps.min()>-.012,"angles":angles,"gaps":gaps,"offset":offset,"contacts":contacts,"height":layer,"score":score,"yaw":orientation}
		if contacts==3 and score<.010:break
	return best

func reset(chapter:int=0)->void:
	input_ready=false;state="rest";want="";wanted_index=-1
	claw_position=_world(CENTER,REST);target_xz=CENTER;velocity=Vector2.ZERO
	grip=0.;grip_radius=0.;contact_height=.22;claw_yaw=0.;_target_yaw=0.
	finger_angles=PackedFloat32Array([.42,.42,.42])
	over_index=-1;occupied_target=-1;held_index=-1;got_index=-1;round_success=false;out_mask=0
	toy_positions.clear();toy_rotations.clear();toy_visible.resize(DECK.size());toy_out.resize(DECK.size());toy_taken.resize(DECK.size())
	toy_out.fill(0);toy_taken.fill(0);toy_visible.fill(1)
	for i in range(DECK.size()):
		toy_positions.append(_home(i));toy_rotations.append(Vector3(0,_yaw(i),0))
	for i in range(clampi(chapter,0,3)):
		toy_out[i]=1;toy_taken[i]=1;toy_visible[i]=0;out_mask|=1<<i
	attempts_log.clear();state_log.clear();pick_details.clear()
	round_attempts=0;last_outcome="";elapsed=0.;slip_pending=false;slip_performed=false
	max_glass_violation=0.;max_held_anchor_error=0.;_timer=0.;_lock=-1;_fall_index=-1;_attempt.clear()
	_waypoints.clear();_contact_samples=0
	_refresh_tips()

func set_round(kind:String,scripted_slip:bool=false)->void:
	want=kind;wanted_index=KIND.find(kind);input_ready=wanted_index>=0 and not bool(toy_out[wanted_index])
	round_success=false;got_index=-1;slip_pending=scripted_slip and kind=="octo";slip_performed=false
	last_outcome="";round_attempts=0

func is_idle()->bool:return state=="rest"
func aim_at(p:Vector2)->bool:
	if not input_ready or not is_idle() or not p.is_finite():return false
	target_xz=Vector2(clampf(p.x,AIM_MIN.x,AIM_MAX.x),clampf(p.y,AIM_MIN.y,AIM_MAX.y))
	return true
func nudge(delta:Vector2,step:float=.12)->bool:return aim_at(target_xz+delta*step)

func ray_to_shelf(camera:Camera3D,pixel:Vector2)->Variant:
	var o:=camera.project_ray_origin(pixel);var d:=camera.project_ray_normal(pixel)
	if absf(d.y)<.00001:return null
	var t:float=(FLOOR+.22-o.y)/d.y
	if t<0:return null
	return o+d*t

func pick_toy(camera:Camera3D,pixel:Vector2)->int:
	pick_details={"index":-1,"method":"no-hit","pixel":pixel}
	var o:=camera.project_ray_origin(pixel);var d:=camera.project_ray_normal(pixel).normalized()
	var best:=INF;var chosen:=-1
	for i in range(DECK.size()):
		if toy_taken[i] or toy_out[i] or not toy_visible[i] or i>=shapes.size():continue
		var inv:=Basis(Vector3.UP,-toy_rotations[i].y)
		var a:=inv*(o-toy_positions[i]);var b:=inv*d
		var dist:=_ray_shape(i,a,b)
		if dist>=0. and dist<best:best=dist;chosen=i
	if chosen>=0:pick_details={"index":chosen,"method":"actual-mesh-triangle-ray","pixel":pixel,"hit":o+d*best,"distance":best}
	return chosen

func aim_from_screen(camera:Camera3D,pixel:Vector2)->bool:
	if not input_ready or not is_idle():return false
	var i:=pick_toy(camera,pixel)
	if i>=0:return aim_at(_xz(toy_positions[i]))
	var world:Variant=ray_to_shelf(camera,pixel)
	if world==null:return false
	var p:=_xz(world)
	if not Rect2(GLASS_MIN,GLASS_MAX-GLASS_MIN).grow(.20).has_point(p):return false
	pick_details={"index":-1,"method":"actual-shelf-plane-ray","pixel":pixel,"hit":world}
	return aim_at(p)

func drop()->bool:
	if not input_ready or not is_idle():return false
	round_attempts+=1;last_outcome=""
	_attempt={"round":want,"index":-1,"aim":[target_xz.x,target_xz.y],"start_s":elapsed,"start":claw_position,"states":[],"contact":{},"glass_violation_m":0.,"held_error_m":0.}
	_lock=-1;over_index=-1;held_index=-1;_fall_index=-1;_go("go")
	return true

func _go(name:String)->void:
	state=name;_timer=0.
	if _attempt.has("states"):_attempt.states.append({"state":name,"t":elapsed,"claw":claw_position,"claw_yaw_rad":claw_yaw,"held":held_index})
	state_log.append({"state":name,"time":elapsed,"kind":want,"index":_lock})
func _finish(outcome:String)->void:
	last_outcome=outcome
	if _attempt.has("states"):
		_attempt["outcome"]=outcome;_attempt["end_s"]=elapsed;_attempt["out_mask"]=out_mask
		_attempt["end_claw"]=claw_position
		_attempt["end_toy"]=toy_positions[_lock] if _lock>=0 else null
		attempts_log.append(_attempt.duplicate(true))
	_attempt.clear()
	_lock=-1;over_index=-1;held_index=-1;_fall_index=-1;_timer=0.
	target_xz=_xz(claw_position);velocity=Vector2.ZERO;_target_yaw=0.
	grip=0.
	if outcome=="won":round_success=true;input_ready=false
	_go("rest")

func take_prize()->int:
	if not round_success or got_index<0 or toy_taken[got_index]:return -1
	var i:=got_index
	toy_taken[i]=1;toy_visible[i]=1
	return i

func _nearest(center:Vector2,threshold:float=.105)->int:
	var best:=threshold;var which:=-1
	for i in range(DECK.size()):
		if toy_out[i] or toy_taken[i] or i>=contact_profiles.size():continue
		var dist:=center.distance_to(_xz(toy_positions[i]))
		if dist<best:best=dist;which=i
	return which

func _move_xz(to:Vector2,speed:float,dt:float)->bool:
	var p:=_xz(claw_position);var delta:=to-p;var distance:=delta.length()
	var ideal:=delta.normalized()*minf(speed,sqrt(maxf(0.,distance*2.*7.))) if distance>.0001 else Vector2.ZERO
	velocity=velocity.move_toward(ideal,7.*dt)
	if distance<=maxf(.001,velocity.length()*dt) and distance<.018:
		p=to;velocity=Vector2.ZERO;claw_position.x=p.x;claw_position.z=p.y;return true
	var step:=velocity*dt
	if step.length()>distance and step.dot(delta)>0.:step=delta
	p+=step
	# The carriage never leaves the original toy-bearing cabinet footprint.
	p=Vector2(clampf(p.x,AIM_MIN.x,AIM_MAX.x),clampf(p.y,AIM_MIN.y,AIM_MAX.y))
	claw_position.x=p.x;claw_position.z=p.y
	return p.distance_to(to)<.002 and velocity.length()<.03

func _move_y(y:float,speed:float,dt:float)->bool:
	claw_position.y=move_toward(claw_position.y,y,speed*dt)
	return absf(claw_position.y-y)<.0001

func _angles(dt:float)->void:
	var sum:=0.
	for j in range(3):
		var open:=.42
		if _lock>=0 and state in ["down","shut","up","carry","wrong","return","return-open"]:
			open=minf(.42,_closed[j]+.105)
		var desired:=lerpf(open,_closed[j],grip)
		var safe:=_safe_angle(claw_position,j,desired)
		finger_angles[j]=_safe_angle(claw_position,j,move_toward(finger_angles[j],safe,2.6*dt))
		sum+=_tip_r(finger_angles[j])
	grip_radius=sum/3.

func _refresh_tips()->void:
	finger_tip_positions=PackedVector3Array()
	for j in range(3):
		finger_tip_positions.append(_finger_world(TIP,finger_angles[j],j,claw_position))
		var outside:=maxf(0.,-_clearance(claw_position,j,finger_angles[j]))
		max_glass_violation=maxf(max_glass_violation,outside)
		if _attempt.has("states"):_attempt["glass_violation_m"]=maxf(float(_attempt.glass_violation_m),outside)

func _held_sync()->void:
	if held_index<0:return
	var pos:=claw_position-Vector3.UP*_carry_offset
	toy_positions[held_index]=pos
	var err:=toy_positions[held_index].distance_to(pos)
	max_held_anchor_error=maxf(max_held_anchor_error,err)
	if _attempt.has("states"):_attempt["held_error_m"]=maxf(float(_attempt.held_error_m),err)

func _box(i:int,at:Vector3)->AABB:
	if i>=shapes.size():return AABB(at+Vector3(-.15,0,-.15),Vector3(.30,.40,.30))
	var a:AABB=shapes[i].aabb
	var t:=Transform3D(Basis(Vector3.UP,_yaw(i)),at)
	var b:=AABB(t*a.position,Vector3.ZERO)
	for x in [0.,1.]:
		for y in [0.,1.]:
			for z in [0.,1.]:b=b.expand(t*(a.position+a.size*Vector3(x,y,z)))
	return b

# AABB of every genuine mesh cross sectional slab (world yaw is fixed).
# Using slab geometry instead of one crude whole-toy AABB permits the
# elevated pile's tiny ear/top and another toy's lower hem to pass safely.
const SLAB_STEP:=.018
func _layer_boxes(i:int)->Array:
	var s:Dictionary=shapes[i]
	if not s.real_mesh:return []
	var bins:Dictionary={}
	var rotation:=Basis(Vector3.UP,_yaw(i))
	for part:Dictionary in s.parts:
		var ff:PackedVector3Array=part.faces
		for k in range(0,ff.size()-2,3):
			var a:=rotation*ff[k];var b:=rotation*ff[k+1];var c:=rotation*ff[k+2]
			var lo:=mini(floori(a.y/SLAB_STEP),mini(floori(b.y/SLAB_STEP),floori(c.y/SLAB_STEP)))
			var hi:=maxi(floori(a.y/SLAB_STEP),maxi(floori(b.y/SLAB_STEP),floori(c.y/SLAB_STEP)))
			var vv:=[a,b,c]
			for idx in range(lo,hi+1):
				var miny:=idx*SLAB_STEP;var maxy:=miny+SLAB_STEP
				var points:Array[Vector3]=[]
				for p:Vector3 in vv:
					if p.y>=miny-.000001 and p.y<=maxy+.000001:points.append(p)
				for e in range(3):
					var p:Vector3=vv[e];var q:Vector3=vv[(e+1)%3]
					if absf(p.y-q.y)<.0000001:continue
					for y:float in [miny,maxy]:
						var t:float=(y-p.y)/(q.y-p.y)
						if t>0. and t<1.:points.append(p.lerp(q,t))
				for p in points:
					var v:=_xz(p)
					if bins.has(idx):
						var r:Rect2=bins[idx];bins[idx]=r.expand(v)
					else:bins[idx]=Rect2(v,Vector2.ZERO)
	var keys:=bins.keys();keys.sort()
	var out:Array=[]
	for idx:int in keys:
		var rect:Rect2=bins[idx]
		out.append({"lo":idx*SLAB_STEP,"hi":(idx+1)*SLAB_STEP,"rect":rect})
	return out

func layered_overlap(i:int,ai:Vector3,j:int,aj:Vector3,margin:float=.002)->bool:
	if not _box(i,ai).grow(margin).intersects(_box(j,aj)):return false
	var aa:Array=shapes[i].get("layers",[]);var bb:Array=shapes[j].get("layers",[])
	if aa.is_empty() or bb.is_empty():return true
	for a:Dictionary in aa:
		if float(a.hi)+ai.y+margin<aj.y+float(bb[0].lo) or float(a.lo)+ai.y-margin>aj.y+float(bb[-1].hi):continue
		var ra:Rect2=a.rect;ra.position+=_xz(ai);ra=ra.grow(margin)
		for b:Dictionary in bb:
			if float(a.hi)+ai.y+margin<float(b.lo)+aj.y or float(b.hi)+aj.y+margin<float(a.lo)+ai.y:continue
			var rb:Rect2=b.rect;rb.position+=_xz(aj)
			if ra.intersects(rb):return true
	return false

func _carry_clear(from:Vector2,to:Vector2,i:int)->bool:
	var y:=REST-_carry_offset
	var steps:=maxi(2,ceili(from.distance_to(to)/.025))
	for k in range(steps+1):
		var p:=from.lerp(to,float(k)/float(steps))
		var b:=_box(i,_world(p,y)).grow(.004)
		if b.position.x<GLASS_MIN.x or b.end.x>GLASS_MAX.x or b.position.z<GLASS_MIN.y or b.end.z>GLASS_MAX.y:return false
		for j in range(DECK.size()):
			if i==j or toy_out[j] or toy_taken[j]:continue
			if layered_overlap(i,_world(p,y),j,toy_positions[j],.002):return false
	return true

func _route_to_hole(i:int)->bool:
	_waypoints.clear();_waypoint=0
	var start:=_xz(claw_position)
	if _carry_clear(start,HOLE,i):
		_waypoints.append(HOLE);return true
	# Small visibility graph of real available aisle centers; any returned
	# edge is validated against conservatively rotated model AABBs.
	var nodes:Array[Vector2]=[start,HOLE]
	for x in [.69,.91,1.13,1.35,1.57,1.79]:
		for z in [1.07,1.30,1.53,1.81]:nodes.append(Vector2(x,z))
	var prev:Dictionary={};var seen:Dictionary={0:true}
	var queue:Array[int]=[0]
	while not queue.is_empty():
		var a:int=queue.pop_front()
		if a==1:break
		for n in range(1,nodes.size()):
			if seen.has(n):continue
			if _carry_clear(nodes[a],nodes[n],i):
				seen[n]=true;prev[n]=a;queue.append(n)
	if not seen.has(1):return false
	var q:=1
	while q!=0:
		_waypoints.push_front(nodes[q]);q=int(prev[q])
	return true

func _hole_fits(i:int)->bool:
	var b:=_box(i,_world(HOLE,0.))
	return b.position.x>=HOLE_MIN.x+.002 and b.end.x<=HOLE_MAX.x-.002 and b.position.z>=HOLE_MIN.y+.002 and b.end.z<=HOLE_MAX.y-.002

func _contact()->bool:
	if _lock<0 or _lock>=contact_profiles.size():return false
	var profile:Dictionary=contact_profiles[_lock]
	var errors:Array=[];var contact:=0
	var home:=toy_positions[_lock]
	for j in range(3):
		var p:=_finger_world(TIP,finger_angles[j],j,claw_position)
		var y:=p.y-home.y
		var rr:=_surface_radius(_lock,j,y)
		var gap:=_xz(p).distance_to(_xz(home))-TIP_RADIUS-rr if rr>=0. else 1.
		if absf(gap)<.016:contact+=1
		errors.append({"finger":j,"gap_m":gap,"tip":p,"mesh_radius_m":rr,"contact_y_m":y})
	_attempt["contact"]={"valid":bool(profile.valid) and contact>=2 and _xz(claw_position).distance_to(_xz(home))<.004,"count":contact,"points":errors,"root":home,"palm":claw_position,"claw_yaw_rad":claw_yaw}
	_contact_samples+=1
	return bool(_attempt.contact.valid)

func _advance_sub(dt:float,reduced:bool)->void:
	elapsed+=dt;_timer+=dt
	if state in ["rest","go","align"]:claw_yaw=rotate_toward(claw_yaw,_target_yaw,2.6*dt)
	var slow:=.88 if reduced else 1.0
	match state:
		"rest":
			grip=move_toward(grip,0.,dt*3.)
			_move_xz(target_xz,2.0*slow,dt);_move_y(REST,1.1,dt)
			over_index=_nearest(_xz(claw_position)) if input_ready else -1
			occupied_target=over_index
		"go":
			if _move_xz(target_xz,2.0*slow,dt):
				_lock=_nearest(_xz(claw_position))
				if _lock>=0:
					_attempt.index=_lock;_attempt["picked_kind"]=DECK[_lock][0]
					target_xz=_xz(toy_positions[_lock])
					var pr:Dictionary=contact_profiles[_lock]
					_closed=PackedFloat32Array(pr.angles);_carry_offset=float(pr.offset);contact_height=float(pr.height);_target_yaw=float(pr.get("yaw",0.))
					_descent_y=minf(REST,toy_positions[_lock].y+_carry_offset)
					_go("align")
				else:
					_descent_y=FLOOR+.56;_closed=PackedFloat32Array([-.12,-.12,-.12]);_go("down")
		"align":
			if _move_xz(target_xz,.8,dt) and absf(angle_difference(claw_yaw,_target_yaw))<.002:_go("down")
		"down":
			grip=move_toward(grip,0.,dt*4.)
			if _move_y(_descent_y,.85*slow,dt):_go("shut")
		"shut":
			grip=move_toward(grip,1.,dt*2.7)
			if _timer>.52 and grip>=.999:
				if _lock>=0 and _contact():
					held_index=_lock;_held_sync();_go("up")
				else:_go("miss")
		"up":
			var arrived:=_move_y(REST,.90*slow,dt)
			_held_sync()
			if slip_pending and held_index==wanted_index and DECK[held_index][0]=="octo" and toy_positions[held_index].y-_home(held_index).y>.20:
				slip_pending=false;slip_performed=true
				_go("slip-open")
			elif arrived:
				if held_index!=wanted_index:_go("wrong")
				elif not _hole_fits(held_index) or not _route_to_hole(held_index):
					_attempt["blocked_safe_path"]=true;_go("wrong")
				else:_go("carry")
		"wrong":
			if _timer>.45:_go("return")
		"return":
			if _move_y(_home(_lock).y+_carry_offset,1.0*slow,dt):
				_held_sync()
				_go("return-open")
			else:_held_sync()
		"return-open":
			grip=move_toward(grip,0.,dt*4.)
			if grip<.08:
				held_index=-1;toy_positions[_lock]=_home(_lock);_go("back")
		"back":
			grip=move_toward(grip,0.,dt*3.)
			if _timer>.25 and _move_y(REST,1.05,dt):_finish("blocked" if bool(_attempt.get("blocked_safe_path",false)) else "wrong")
		"miss":
			grip=move_toward(grip,0.,dt*3.)
			if _move_y(REST,1.05,dt) and _timer>.35:_finish("miss")
		"slip-open":
			grip=move_toward(grip,0.,dt*4.0)
			if grip<.15:
				_fall_index=held_index;_fall_start_y=toy_positions[held_index].y;_fall_v=0.;held_index=-1;_go("slip")
		"slip":
			grip=move_toward(grip,0.,dt*4.)
			_move_y(REST,1.1,dt)
			_fall_v+=8.0*dt
			if _fall_index>=0:
				var p:=toy_positions[_fall_index]
				p.y=maxf(_home(_fall_index).y,p.y-_fall_v*dt);toy_positions[_fall_index]=p
				if p.y<=_home(_fall_index).y+.000001:
					toy_positions[_fall_index]=_home(_fall_index);_attempt["landed_back"]=true
			if _timer>.42 and absf(claw_position.y-REST)<.001 and toy_positions[_lock].distance_to(_home(_lock))<.0001:_finish("slip")
		"carry":
			if _waypoint>=_waypoints.size():_go("open")
			elif _move_xz(_waypoints[_waypoint],.90*slow,dt):
				_waypoint+=1
				if _waypoint>=_waypoints.size():_go("open")
			_held_sync()
		"open":
			grip=move_toward(grip,0.,dt*3.6)
			if grip<=.30 and held_index>=0:
				_fall_index=held_index;_fall_start_y=toy_positions[held_index].y;_fall_v=0.
				_attempt["release_root"]=toy_positions[held_index];_attempt["hole_center_error_m"]=_xz(toy_positions[held_index]).distance_to(HOLE)
				held_index=-1;_go("fall")
		"fall":
			grip=move_toward(grip,0.,dt*3.)
			_fall_v+=8.0*dt
			var p:=toy_positions[_fall_index];p.y=maxf(.73,p.y-_fall_v*dt);toy_positions[_fall_index]=p
			if p.y<=.73001:
				_attempt["through_hole"]=true;_chute_start=p;_go("chute")
		"chute":
			var u:=clampf(_timer/.75,0.,1.)
			var e:=u*u*(3.-2.*u)
			toy_positions[_fall_index]=_chute_start.lerp(FLAP,e)
			if u>=1.:
				got_index=_fall_index;toy_positions[got_index]=FLAP;toy_out[got_index]=1;out_mask|=1<<got_index
				_attempt["outlet_contact_m"]=toy_positions[got_index].distance_to(FLAP);_finish("won")
	_angles(dt);_held_sync();_refresh_tips()

func advance(dt:float,reduced:bool=false)->void:
	# Substep real continuous mechanical motion. No offscreen counts.
	var remaining:=clampf(dt,0.,.11)
	while remaining>.0000001:
		var step:=minf(remaining,1./120.)
		_advance_sub(step,reduced)
		remaining-=step









