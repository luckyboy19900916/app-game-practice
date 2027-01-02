extends Node
## Native 4x4 shape placement and actual 3D ray picking. Main displays these
## transforms, never independently changes grid occupancy or accepted drops.
const OpenRules=preload("m_grid_rules.gd")
const GRID:=Vector2(-2.0,-2.9)
const CELL:=1.0
const RUG_Y:=0.05
const SHIFT:=Vector2(.5,.9)
const PICK_LAYER:=1<<18
const NO_POINTER:=-99999
const SHAPES=[
	[Vector2i(0,0),Vector2i(0,1),Vector2i(0,2),Vector2i(0,3)],
	[Vector2i(1,0),Vector2i(0,1),Vector2i(1,1),Vector2i(1,2)],
	[Vector2i(0,0),Vector2i(1,0),Vector2i(0,1),Vector2i(1,1)],
	[Vector2i(0,0),Vector2i(1,0),Vector2i(0,1)],
	[Vector2i(0,0)]
]
const OFFSETS=[Vector2(.5,2),Vector2(1.5,1.5),Vector2(1,1),Vector2(1,1),Vector2(.5,.5)]
const HOMES=[Vector2i(3,0),Vector2i(1,0),Vector2i(0,2),Vector2i(0,0),Vector2i(2,3)]
const WAIT_XZ=[Vector2(.1,2.75),Vector2(.2,2.85),Vector2(0,2.6),Vector2(-1.05,2.45),Vector2(1.25,2.55)]
const WAIT_YAWS=[PI/2.0,.15,.3,.12,-.25]
const NAMES=["black","calico","snow","tabby","kit"]
const SNAP_TOL:=.46
const LIFT_ROOT_Y:=RUG_Y+.90
const PICK_SIZE:=Vector3(.90,.86,.90)
const PICK_Y:=.44
const DRAG_MIN_PX:=12.0

var kinetics
var portrait_duration:=2.35 # Only the voluntarily followed post-puzzle sequence.
var real_gravity:=false
var contact_slide_velocity:=Vector3.ZERO
var pointer_pre_event_root:=Vector3.INF
var pointer_pre_event_cat:=-1
var gravity_receipts:Array=[]
var positions:Array[Vector3]=[]
var yaws:Array[float]=[]
var visible_cats:=PackedByteArray()
var placed:=PackedByteArray()
var asleep:=PackedByteArray()
var landed:Array[float]=[]
var occupancy:=0
# Normal play is a real free puzzle. Optional old chapter shortcuts keep
# their canonical instructional seed without changing ordinary play.
var open_puzzle:=false
# No extra tolerance veto in the free puzzle: the same nearest registered footprint owns preview and release.
var honest_open_snap:bool="--honest-snap=off" not in OS.get_cmdline_user_args()
var story_normalized:=false
var placed_masks:Array[int]=[]
var placed_cells:Array[Vector2i]=[]
var recall_log:Array[Dictionary]=[]
var occupied_mask:int:
	get:return occupancy
var grid_origin:=GRID
var pack_origin:=GRID
var active_index:=-1
var moving_index:=-1
var dragging_index:=-1
var preview_mask:=0
var preview_state:=0
# Visual feedback only. A partially off-board shape may paint its in-bounds
# remainder, but mask_for/candidate/commit remain the sole legality authority.
var preview_clipped_mask:=0
var feedback_reason:=""

var feedback_phase:String:
	get:
		if _mode=="recall":return "recalling"
		if _mode=="return":return "returning"
		if _mode in ["settle","seat-align"]:return "settling"
		if dragging_index>=0:return "dragging"
		if _held_index>=0:return "holding"
		return "idle"

func clipped_mask_for(index:int,cell:Vector2i)->int:
	if index<0 or index>=SHAPES.size():return 0
	var shown:=0
	for local:Vector2i in SHAPES[index]:
		var p:=cell+local
		if p.x>=0 and p.x<4 and p.y>=0 and p.y<4:
			shown|=1<<(p.y*4+p.x)
	return shown
var placement_log:Array[Dictionary]=[]
var rejections:Array[Dictionary]=[]
var drag_log:Array[Dictionary]=[]
var sleep_log:Array[Dictionary]=[]
var shift_log:Array[Dictionary]=[]
var pick_details:Dictionary={}
var elapsed:=0.0
var sleep_done:=false
var shift_complete:=false
var sun_shifted:=false
var reduced_motion:=false
var entry_indices:Array[int]=[]

var _cats:Array[Node3D]=[]
var _areas:Array[Area3D]=[]
var _mode:="none"
var _timer:=0.0
var _duration:=0.0
var invite_sun_active:=false
var invite_sun_age:=0.
var chosen_pet:=-1
var sleep_order:Array[int]=[0,1,2,3,4]
var _aim_cell:=Vector2i(-1000,-1000)
var _aim_age:=0.
var _move_from:=Vector3.ZERO
var _move_to:=Vector3.ZERO
var _move_yaw_from:=0.0
var _move_yaw_to:=0.0
var _entry_starts:Dictionary={}
var _entry_hops:=1
var _drift_from:=GRID
var _pack_from:=GRID
var _pointer_id:=NO_POINTER
var _pointers:Dictionary={}
var _blocked_pointers:=false
var _held_index:=-1
var _held_hit:=Vector3.ZERO
var _held_pick_method:="unknown"
var _grab_offset:=Vector3.ZERO
var grab_offset:Vector3:
	get:return _grab_offset
var _pointer_start:=Vector2.ZERO
var _pointer_px:=Vector2.ZERO
var _far:=0.0
var _pointer_camera:Camera3D
var _drag_pose_target:=Vector3.ZERO
var _drag_pose_valid:=false

# R5 authoritative *observed* root kinematics for deforming the appearance,
# never collision dimensions, footprint, pose targets, or occupancy. The
# pose solver writes roots; this reader measures that motion once per advance.
const SOFT_RELEASE_WINDOW:=.55
const SOFT_MAX_SPEED:=12.0
const SOFT_MAX_ACCEL:=90.0
const SOFT_MAX_IMPULSE:=7.0
var _soft_pre_positions:Array[Vector3]=[]
var _soft_velocity:Array[Vector3]=[]
var _soft_accel:Array[Vector3]=[]
var _soft_grab:Array[Vector3]=[]
var _soft_release_world:Array[Vector3]=[]
var _soft_release_age:Array[float]=[]
var _soft_release_kind:Array[String]=[]
var _soft_frames:Array[Dictionary]=[]
# R5b: Two independent world-coordinate point masses follow the rigid
# mid/far anchors. No acceleration-to-displacement feed-forward. The
# grabbed point remains exactly at the kinematic motion root + grab offset.
# For an isolated reversal, the midpoint (23rad/s) reacts sooner than
# the free end (10.8rad/s). Cast converts these actual lag vectors into
# continuous local mesh sections without a second horizontal spring.
const MID_OMEGA:=23.0
const FAR_OMEGA:=10.8
const MID_DAMPING:=.72
const FAR_DAMPING:=.56
var _anchor_valid:=PackedByteArray([0,0,0,0,0])
var _anchor_grab:Array[Vector3]=[]
var _anchor_mid:Array[Vector3]=[]
var _anchor_far:Array[Vector3]=[]
var _mass_mid:Array[Vector3]=[]
var _mass_far:Array[Vector3]=[]
var _mass_mid_v:Array[Vector3]=[]
var _mass_far_v:Array[Vector3]=[]
var _target_mid_prev:Array[Vector3]=[]
var _target_far_prev:Array[Vector3]=[]

# R5c continuous surface-control locations, shared verbatim with Cast.
# Five anchors per authored body, not five copies of the long-cat axis.
# All positions are root-local meters. Calico/Tabby follow their actual
# branches and corners; Snow/Kit use compact two-dimensional supports.
const BODY_SPINE_XZ=[
	[Vector2(0,-1.5),Vector2(0,-.75),Vector2(0,0),Vector2(0,.75),Vector2(0,1.5)],
	[Vector2(0,-1.05),Vector2(0,-.35),Vector2(-.85,0),Vector2(0,.40),Vector2(0,1.05)],
	[Vector2(-.5,-.5),Vector2(.5,-.5),Vector2(0,0),Vector2(-.5,.5),Vector2(.5,.5)],
	[Vector2(-.52,.65),Vector2(-.52,.15),Vector2(-.52,-.52),Vector2(.05,-.52),Vector2(.64,-.52)],
	[Vector2(0,-.24),Vector2(-.24,0),Vector2(0,0),Vector2(.24,0),Vector2(0,.24)]
]
const SPINE_LIMITS=[.65,.40,.24,.40,.09]
const CONTACT_WEIGHT=[1.,.9,.82,.85,.63]
var _spine_points:Array=[]
var _spine_pos:Array=[]
var _spine_vel:Array=[]
var _spine_targets:Array=[]
var _spine_dist:Array=[]
var _spine_lag:Array=[]
var _spine_lag_vel:Array=[]
var _contact_q:Array[float]=[]
var _contact_v:Array[float]=[]
var _contact_age:Array[float]=[]
var _contact_impact:Array[float]=[]
var _contact_approach:Array[float]=[]
const CONTACT_DURATION:=.78

func _reset_soft()->void:
	_soft_pre_positions.clear();_soft_velocity.clear();_soft_accel.clear()
	_soft_grab.clear();_soft_release_world.clear()
	_soft_release_age.clear();_soft_release_kind.clear();_soft_frames.clear()
	_anchor_valid.fill(0);_anchor_grab.clear();_anchor_mid.clear();_anchor_far.clear()
	_mass_mid.clear();_mass_far.clear();_mass_mid_v.clear();_mass_far_v.clear()
	_target_mid_prev.clear();_target_far_prev.clear()
	_spine_points.clear();_spine_pos.clear();_spine_vel.clear();_spine_targets.clear()
	_spine_dist.clear();_spine_lag.clear();_spine_lag_vel.clear()
	_contact_q.clear();_contact_v.clear();_contact_age.clear();_contact_impact.clear();_contact_approach.clear()
	for i in range(5):
		_soft_pre_positions.append(positions[i])
		_soft_velocity.append(Vector3.ZERO)
		_soft_accel.append(Vector3.ZERO)
		_soft_grab.append(Vector3.ZERO)
		_soft_release_world.append(Vector3.ZERO)
		_soft_release_age.append(SOFT_RELEASE_WINDOW)
		_soft_release_kind.append("")
		_anchor_grab.append(Vector3.ZERO);_anchor_mid.append(Vector3.ZERO);_anchor_far.append(Vector3.ZERO)
		_mass_mid.append(positions[i]);_mass_far.append(positions[i])
		_mass_mid_v.append(Vector3.ZERO);_mass_far_v.append(Vector3.ZERO)
		_target_mid_prev.append(positions[i]);_target_far_prev.append(positions[i])
		var sp:=PackedVector3Array()
		var world_pts:=PackedVector3Array()
		var zero:=PackedVector3Array()
		var d:=PackedFloat32Array()
		for v:Vector2 in BODY_SPINE_XZ[i]:
			sp.append(Vector3(v.x,.3,v.y))
			world_pts.append(positions[i])
			zero.append(Vector3.ZERO);d.append(0.)
		_spine_points.append(sp);_spine_pos.append(world_pts.duplicate());_spine_targets.append(world_pts)
		_spine_vel.append(zero.duplicate());_spine_lag.append(zero.duplicate());_spine_lag_vel.append(zero)
		_spine_dist.append(d)
		_contact_q.append(0.);_contact_v.append(0.);_contact_age.append(CONTACT_DURATION)
		_contact_impact.append(0.);_contact_approach.append(0.)
		_soft_frames.append({"grab_local":Vector3.ZERO,"velocity_local":Vector3.ZERO,"acceleration_local":Vector3.ZERO,
			"held":false,"dragging":false,"settle":0.,"impulse":Vector3.ZERO,"release_age":SOFT_RELEASE_WINDOW,"release_kind":"",
			"mid_anchor_local":Vector3.ZERO,"far_anchor_local":Vector3.ZERO,"mid_lag_local":Vector3.ZERO,"far_lag_local":Vector3.ZERO,
			"mid_lag_velocity_local":Vector3.ZERO,"far_lag_velocity_local":Vector3.ZERO,
			"soft_spine_points_local":_spine_points[i],"soft_spine_lags_local":_spine_lag[i],
			"soft_spine_lag_velocities_local":_spine_lag_vel[i],"soft_spine_grip_distances":_spine_dist[i],
			"contact_depth":0.,"contact_rebound":0.,"contact_age":CONTACT_DURATION,"contact_impact_speed":0.})

func soft_frame(index:int)->Dictionary:
	# The cast reads the latest sample; it never mutates this dictionary.
	return _soft_frames[index] if index>=0 and index<_soft_frames.size() else {}

func _capture_release(index:int,kind:String)->void:
	if index<0 or index>=5 or _soft_frames.size()!=5:return
	if _held_index!=index and dragging_index!=index:return
	_soft_grab[index]=_grab_offset
	_soft_release_world[index]=_soft_velocity[index].limit_length(SOFT_MAX_IMPULSE) if dragging_index==index else Vector3.ZERO
	_soft_release_age[index]=0.
	_soft_release_kind[index]=kind

func _plane_world(index:int,local:Vector3)->Vector3:
	var world:Vector3=positions[index]+Basis(Vector3.UP,yaws[index])*local
	world.y=0.
	return world

func _far_from_grip(index:int,grab:Vector3)->Vector3:
	# Use only actual assigned cell interiors. Farthest assigned-cell
	# sample remains a meaningful material anchor of L/T as well as strip.
	var off:Vector2=OFFSETS[index]
	var far:=Vector3.ZERO
	var dist:=-1.
	for cell:Vector2i in SHAPES[index]:
		for dx in [-.36,.36]:
			for dz in [-.36,.36]:
				var p:=Vector3(float(cell.x)+.5-off.x+dx,grab.y,float(cell.y)+.5-off.y+dz)
				var d:float=Vector2(p.x-grab.x,p.z-grab.z).length_squared()
				if d>dist:dist=d;far=p
	return far

func _cell_center_local(index:int,cell:Vector2i)->Vector2:
	var off:Vector2=OFFSETS[index]
	return Vector2(float(cell.x)+.5-off.x,float(cell.y)+.5-off.y)

func _nearest_shape_cell(index:int,p:Vector2)->Vector2i:
	var best:Vector2i=SHAPES[index][0]
	var d:=INF
	for cell:Vector2i in SHAPES[index]:
		var cur:=_cell_center_local(index,cell).distance_squared_to(p)
		if cur<d:d=cur;best=cell
	return best

func _body_path_distance(index:int,a:Vector3,b:Vector3)->float:
	# The L/T branch follows occupied-cell connectivity, never a shortcut
	# through a forbidden corner. Within a single cell use true distance.
	var p:=Vector2(a.x,a.z);var q:=Vector2(b.x,b.z)
	var first:=_nearest_shape_cell(index,p)
	var last:=_nearest_shape_cell(index,q)
	if first==last:return p.distance_to(q)
	var queue:Array[Vector2i]=[first]
	var distance:Dictionary={first:0}
	while not queue.is_empty():
		var at:Vector2i=queue.pop_front()
		if at==last:break
		for step in [Vector2i.UP,Vector2i.DOWN,Vector2i.LEFT,Vector2i.RIGHT]:
			var next:Vector2i=at+step
			if SHAPES[index].has(next) and not distance.has(next):
				distance[next]=distance[at]+1;queue.append(next)
	var count:=float(distance.get(last,4))
	# Euclidean lower bound and smooth local offsets prevent a near-grab
	# sample across a common cell edge from unduly acting like a free tip.
	var path:=p.distance_to(_cell_center_local(index,first))+count+q.distance_to(_cell_center_local(index,last))
	return lerpf(p.distance_to(q),path,.62)

func _seed_spine(index:int,grab:Vector3)->void:
	var points:PackedVector3Array=_spine_points[index]
	var targets:PackedVector3Array=_spine_targets[index]
	var pos:PackedVector3Array=_spine_pos[index]
	var vel:PackedVector3Array=_spine_vel[index]
	var dist:PackedFloat32Array=_spine_dist[index]
	var furthest:=.001
	for k in range(5):
		var here:=_plane_world(index,points[k])
		targets[k]=here;pos[k]=here;vel[k]=Vector3.ZERO
		dist[k]=_body_path_distance(index,grab,points[k])
		furthest=maxf(furthest,dist[k])
	for k in range(5):dist[k]/=furthest
	_spine_targets[index]=targets;_spine_pos[index]=pos
	_spine_vel[index]=vel;_spine_dist[index]=dist

func _seed_anchor(index:int,grip:Vector3)->void:
	_seed_spine(index,grip)
	_anchor_grab[index]=grip
	_anchor_far[index]=_far_from_grip(index,grip)
	_anchor_mid[index]=grip.lerp(_anchor_far[index],.48)
	var m:=_plane_world(index,_anchor_mid[index])
	var f:=_plane_world(index,_anchor_far[index])
	_target_mid_prev[index]=m;_target_far_prev[index]=f
	_mass_mid[index]=m;_mass_far[index]=f
	_mass_mid_v[index]=Vector3.ZERO;_mass_far_v[index]=Vector3.ZERO
	_anchor_valid[index]=1

func _integrate_anchor(pos:Vector3,vel:Vector3,target_prev:Vector3,target:Vector3,omega:float,zeta:float,dt:float)->Array[Vector3]:
	# Position-space spring in world XZ. Damping is relative to real
	# endpoint velocity so constant travel catches up instead of leaving
	# a static elongation; changing direction creates true inertia.
	var target_v:Vector3=((target-target_prev)/dt).limit_length(25.)
	var n:=maxi(1,ceili(dt/.004))
	var h:=dt/float(n)
	for sub in range(n):
		var anchor:=target_prev.lerp(target,float(sub+1)/float(n))
		var drive:=omega*omega*(anchor-pos)+2.*zeta*omega*(target_v-vel)
		vel+=drive.limit_length(1100.)*h
		vel=vel.limit_length(35.)
		pos+=vel*h
		# Prevent invalid huge pointer teleports from causing numerical
		# divergence. Ordinary user-scale motion is *not* hard-limited here.
		var separation:=pos-anchor
		if separation.length()>2.0:
			pos=anchor+separation.limit_length(2.)
			if vel.dot(separation)>0.:vel=vel.slide(separation.normalized())
	return [pos,vel,target_v]

func _smooth_bound(value:Vector3,maximum:float)->Vector3:
	# Preserve changing response magnitudes instead of plateauing peaks.
	var n:=value.length()
	if n<.000001:return Vector3.ZERO
	return value*(maximum*tanh(n/maximum)/n)

func _clear_spine_packet(index:int,packet:Dictionary)->void:
	var lag:PackedVector3Array=_spine_lag[index]
	var lagv:PackedVector3Array=_spine_lag_vel[index]
	var changed:=false
	for k in range(5):
		if lag[k]!=Vector3.ZERO or lagv[k]!=Vector3.ZERO:
			lag[k]=Vector3.ZERO;lagv[k]=Vector3.ZERO;changed=true
	if changed:
		_spine_lag[index]=lag;_spine_lag_vel[index]=lagv
		packet["soft_spine_lags_local"]=lag
		packet["soft_spine_lag_velocities_local"]=lagv

func _advance_spine(index:int,packet:Dictionary,dt:float,scale:float,inv:Basis)->void:
	var points:PackedVector3Array=_spine_points[index]
	var targets:PackedVector3Array=_spine_targets[index]
	var pos:PackedVector3Array=_spine_pos[index]
	var vel:PackedVector3Array=_spine_vel[index]
	var dist:PackedFloat32Array=_spine_dist[index]
	var lag:PackedVector3Array=_spine_lag[index]
	var lagv:PackedVector3Array=_spine_lag_vel[index]
	for k in range(5):
		var t:=dist[k]
		var target:=_plane_world(index,points[k])
		# A continuous variation of true material response. Not a staged
		# animation triggered by timer, velocity or script move command.
		var w:=lerpf(36.,FAR_OMEGA,t)
		var z:=lerpf(.92,FAR_DAMPING,t)
		var state:=_integrate_anchor(pos[k],vel[k],targets[k],target,w,z,dt)
		pos[k]=state[0];vel[k]=state[1];targets[k]=target
		var limit:=float(SPINE_LIMITS[index])*(.14+.86*pow(t,1.1))
		var pin_near:=smoothstep(0.,.16,t)
		lag[k]=inv*_smooth_bound(pos[k]-target,maxf(.012,limit))*scale*pin_near
		lagv[k]=inv*(vel[k]-state[2]).limit_length(20.)*scale*pin_near
	_spine_targets[index]=targets;_spine_pos[index]=pos;_spine_vel[index]=vel
	_spine_lag[index]=lag;_spine_lag_vel[index]=lagv
	packet["soft_spine_points_local"]=points;packet["soft_spine_lags_local"]=lag
	packet["soft_spine_lag_velocities_local"]=lagv;packet["soft_spine_grip_distances"]=dist

func _clear_anchor_packet(i:int,packet:Dictionary)->void:
	_clear_spine_packet(i,packet)
	_anchor_valid[i]=0
	packet["mid_anchor_local"]=Vector3.ZERO
	packet["far_anchor_local"]=Vector3.ZERO
	packet["mid_lag_local"]=Vector3.ZERO
	packet["far_lag_local"]=Vector3.ZERO
	packet["mid_lag_velocity_local"]=Vector3.ZERO
	packet["far_lag_velocity_local"]=Vector3.ZERO

func _advance_anchor(i:int,packet:Dictionary,dt:float,held:bool)->void:
	if not held and (_anchor_valid[i]==0 or _soft_release_age[i]>=SOFT_RELEASE_WINDOW):
		_clear_anchor_packet(i,packet)
		return
	if held and (_anchor_valid[i]==0 or _anchor_grab[i].distance_to(_soft_grab[i])>.0001):
		_seed_anchor(i,_soft_grab[i])
	var tmid:=_plane_world(i,_anchor_mid[i])
	var tfar:=_plane_world(i,_anchor_far[i])
	var m:=_integrate_anchor(_mass_mid[i],_mass_mid_v[i],_target_mid_prev[i],tmid,MID_OMEGA,MID_DAMPING,dt)
	var f:=_integrate_anchor(_mass_far[i],_mass_far_v[i],_target_far_prev[i],tfar,FAR_OMEGA,FAR_DAMPING,dt)
	_mass_mid[i]=m[0];_mass_mid_v[i]=m[1];_target_mid_prev[i]=tmid
	_mass_far[i]=f[0];_mass_far_v[i]=f[1];_target_far_prev[i]=tfar
	# Only airborne shapes may move laterally. The visual box is already
	# 0.95m high during root horizontal motion; approach to ground smoothly
	# extinguishes lag before contact, preserving R4's exact occupied cells.
	var clearance:=smoothstep(.68,.90,positions[i].y)
	var release_decay:=1. if held else 1.-smoothstep(.24,SOFT_RELEASE_WINDOW,_soft_release_age[i])
	var scale:=clearance*release_decay*(.15 if reduced_motion else 1.)
	var inv:=Basis(Vector3.UP,-yaws[i])
	var max_mid:=.36 if i==0 else .23
	var max_far:=.65 if i==0 else .39
	packet["mid_anchor_local"]=_anchor_mid[i]
	packet["far_anchor_local"]=_anchor_far[i]
	packet["mid_lag_local"]=inv*_smooth_bound(_mass_mid[i]-tmid,max_mid)*scale
	packet["far_lag_local"]=inv*_smooth_bound(_mass_far[i]-tfar,max_far)*scale
	packet["mid_lag_velocity_local"]=inv*(_mass_mid_v[i]-m[2]).limit_length(20.)*scale
	packet["far_lag_velocity_local"]=inv*(_mass_far_v[i]-f[2]).limit_length(20.)*scale
	_advance_spine(i,packet,dt,scale,inv)

func _advance_contact(dt:float,prior_mode:String,prior_moving:int)->void:
	var released:=prior_mode=="settle" or prior_mode=="return"
	var group_landing:=prior_mode=="shuffle"
	for i in range(5):
		var descent:=maxf(0.,(_soft_pre_positions[i].y-positions[i].y)/dt)
		var eligible:bool=(released and i==prior_moving) or group_landing
		var close:bool=positions[i].y<RUG_Y+.56
		if eligible and close and descent>.0001:
			_contact_approach[i]=maxf(_contact_approach[i]*exp(-dt*2.2),descent)
		if eligible and _soft_pre_positions[i].y>RUG_Y+.000001 and positions[i].y<=RUG_Y+.000001:
			# Real contact pulse from descent sampled during approach. The
			# eased root may reach zero instantaneous velocity right at floor,
			# so use the decayed peak of the real final approach instead.
			_contact_impact[i]=maxf(_contact_approach[i],descent)
			_contact_approach[i]=0.
			_contact_age[i]=0.;_contact_q[i]=0.
			_contact_v[i]=clampf(_contact_impact[i]*8.6,0.,25.)*float(CONTACT_WEIGHT[i])
		if _contact_age[i]<CONTACT_DURATION:
			var omega:=20.+float(i)*1.8
			var z:=.36 if not reduced_motion else .92
			var q:=_contact_q[i]
			var v:=_contact_v[i]
			var count:=maxi(1,ceili(dt/.004))
			var h:=dt/float(count)
			for sub in range(count):
				v+=(-omega*omega*q-2.*z*omega*v)*h
				q+=v*h
			_contact_age[i]=minf(CONTACT_DURATION,_contact_age[i]+dt)
			_contact_q[i]=q;_contact_v[i]=v
		elif _contact_q[i]!=0. or _contact_v[i]!=0.:
			_contact_q[i]=0.;_contact_v[i]=0.
		var packet:Dictionary=_soft_frames[i]
		# Signed response: positive = squash, negative = small return past
		# rest. Both only affect vertical body surface, never footprint.
		var scale:=.16 if reduced_motion else 1.
		packet["contact_depth"]=clampf(_contact_q[i],0.,1.)*scale
		packet["contact_rebound"]=clampf(-_contact_q[i],0.,.46)*scale
		packet["contact_age"]=_contact_age[i]
		packet["contact_impact_speed"]=_contact_impact[i] if _contact_age[i]<CONTACT_DURATION else 0.

func _advance_soft(dt:float)->void:
	var max_age:=SOFT_RELEASE_WINDOW
	for i in range(5):
		var old_velocity:=_soft_velocity[i]
		var root_velocity:=(positions[i]-_soft_pre_positions[i])/dt
		if not root_velocity.is_finite():root_velocity=Vector3.ZERO
		root_velocity=root_velocity.limit_length(SOFT_MAX_SPEED)
		var filtered:=old_velocity.lerp(root_velocity,1.-exp(-dt*24.0))
		var dv:=(filtered-old_velocity)/dt
		_soft_velocity[i]=filtered
		_soft_accel[i]=_soft_accel[i].lerp(dv.limit_length(SOFT_MAX_ACCEL),1.-exp(-dt*17.0))
		var held:=i==_held_index or i==dragging_index
		if held:
			_soft_grab[i]=_grab_offset
			_soft_release_world[i]=Vector3.ZERO
			_soft_release_age[i]=max_age
			_soft_release_kind[i]=""
		else:
			_soft_release_age[i]=minf(max_age,_soft_release_age[i]+dt)
		var r:=_soft_release_age[i]/max_age
		var fade:=pow(1.0-r,2.0)
		if not held and r>=1.0:
			_soft_release_world[i]=Vector3.ZERO
			_soft_grab[i]=Vector3.ZERO
			_soft_release_kind[i]=""
		var inv:=Basis(Vector3.UP,-yaws[i])
		var packet:Dictionary=_soft_frames[i]
		packet["grab_local"]=_soft_grab[i]
		packet["velocity_local"]=inv*_soft_velocity[i]
		packet["acceleration_local"]=inv*_soft_accel[i]
		packet["held"]=held
		packet["dragging"]=i==dragging_index
		packet["settle"]=clampf(landed[i],0.,1.)
		packet["impulse"]=inv*_soft_release_world[i]*fade
		packet["release_age"]=_soft_release_age[i]
		packet["release_kind"]=_soft_release_kind[i]
		_advance_anchor(i,packet,dt,held)

func setup(cats:Array)->void:
	for old in _areas:
		if is_instance_valid(old):old.free()
	_cats.clear()
	_areas.clear()
	for i in range(mini(5,cats.size())):
		var root_node:=cats[i] as Node3D
		if not is_instance_valid(root_node):continue
		_cats.append(root_node)
		var area:=Area3D.new()
		area.name="CatNapPickVolume_"+NAMES[i]
		area.collision_layer=PICK_LAYER
		area.collision_mask=0
		area.monitoring=false
		area.monitorable=true
		area.input_ray_pickable=false
		area.set_meta("cat_index",i)
		root_node.add_child(area)
		_areas.append(area)
		for cell:Vector2i in SHAPES[i]:
			var shape:=BoxShape3D.new()
			var volume:=_local_pick_box(i,cell)
			shape.size=volume.size
			var collider:=CollisionShape3D.new()
			collider.shape=shape
			collider.position=volume.center
			area.add_child(collider)
	reset()

func _local_pick_box(index:int,p:Vector2i)->Dictionary:
	# Fill ONLY shared edges among cells belonging to the same cat. This seals
	# the actual 2x2 snow-cat centre (not a pixel-radius escape) and preserves
	# .05m inset on each exposed edge. The non-symmetric boxes never extend
	# outside their own assigned cell; Area3D and live ray use identical boxes.
	var shape:Array=SHAPES[index]
	var left:=.5 if shape.has(p+Vector2i(-1,0)) else PICK_SIZE.x*.5
	var right:=.5 if shape.has(p+Vector2i(1,0)) else PICK_SIZE.x*.5
	var back:=.5 if shape.has(p+Vector2i(0,-1)) else PICK_SIZE.z*.5
	var front:=.5 if shape.has(p+Vector2i(0,1)) else PICK_SIZE.z*.5
	var off:Vector2=OFFSETS[index]
	var center:=Vector3(float(p.x)+.5-off.x+(right-left)*.5,PICK_Y,float(p.y)+.5-off.y+(front-back)*.5)
	var size:=Vector3(left+right,PICK_SIZE.y,back+front)
	return {"center":center,"size":size}

func _local_pick_center(index:int,p:Vector2i)->Vector3:
	return _local_pick_box(index,p).center

func reset(stage:int=0,show_cover:bool=false)->void:
	if kinetics!=null:kinetics.reset_game()
	invite_sun_active=false;invite_sun_age=0.;chosen_pet=-1;_aim_cell=Vector2i(-1000,-1000);_aim_age=0.;sleep_order=[0,1,2,3,4]
	real_gravity=false;gravity_receipts.clear();pointer_pre_event_root=Vector3.INF;pointer_pre_event_cat=-1
	positions.clear();yaws.clear();landed.clear()
	visible_cats.resize(5);visible_cats.fill(0)
	placed.resize(5);placed.fill(0)
	asleep.resize(5);asleep.fill(0)
	occupancy=0
	placed_masks.clear();placed_cells.clear();recall_log.clear()
	story_normalized=stage>=6 and not show_cover
	grid_origin=GRID+SHIFT if stage>=6 and not show_cover else GRID
	pack_origin=grid_origin
	elapsed=0.0
	_mode="none";_timer=0.0;_duration=0.0
	placement_log.clear();rejections.clear();drag_log.clear();sleep_log.clear();shift_log.clear()
	entry_indices.clear();_entry_starts.clear()
	moving_index=-1;dragging_index=-1
	active_index=clampi(stage,0,4) if stage<5 and not show_cover else -1
	preview_mask=0;preview_state=0;preview_clipped_mask=0;feedback_reason=""
	sun_shifted=stage>=6 and not show_cover
	shift_complete=sun_shifted
	sleep_done=false
	_pointer_id=NO_POINTER;_pointers.clear();_blocked_pointers=false;_held_index=-1
	_drag_pose_valid=false;_pointer_camera=null;_far=0.0
	_grab_offset=Vector3.ZERO;pick_details={}
	var prior:=3 if show_cover else clampi(stage,0,5)
	for i in range(5):
		positions.append(wait_at(i))
		yaws.append(float(WAIT_YAWS[i]))
		landed.append(0.0)
		placed_masks.append(0);placed_cells.append(Vector2i(-99,-99))
		if i<prior:
			placed[i]=1;visible_cats[i]=1
			positions[i]=world_home(i,pack_origin);yaws[i]=0.0
			placed_masks[i]=goal_mask(i);placed_cells[i]=HOMES[i]
			occupancy|=placed_masks[i]
		elif show_cover or i==active_index:
			visible_cats[i]=1
	_reset_soft()
	# Seeds are chapter/cover setup, not accepted placements; logs remain empty.
	_sync_pick_layers()

func _sync_pick_layers()->void:
	# Invisible waiting/offstage cats have no active physics ray volumes.
	for i in range(mini(visible_cats.size(),_areas.size())):
		if not is_instance_valid(_areas[i]):continue
		var layer:=PICK_LAYER if visible_cats[i] else 0
		if _areas[i].collision_layer!=layer:_areas[i].collision_layer=layer

func world_home(index:int,origin:Vector2)->Vector3:
	if index<0 or index>=5:return Vector3.ZERO
	var a:Vector2i=HOMES[index]
	var o:Vector2=OFFSETS[index]
	return Vector3(origin.x+(float(a.x)+o.x)*CELL,RUG_Y,origin.y+(float(a.y)+o.y)*CELL)

func home_at(index:int,origin:Vector2)->Vector3:
	# A real solved puzzle has its own arrangement. Both the actual
	# physics roots and the story renderer can ask for that SAME nest
	# at any translated sun origin. Chapters keep their authored pose.
	if open_puzzle and index>=0 and index<5 and index<placed_cells.size() and bool(placed[index]) and placed_cells[index].x>=0:
		var a:Vector2i=placed_cells[index]
		var o:Vector2=OFFSETS[index]
		return Vector3(origin.x+(float(a.x)+o.x)*CELL,RUG_Y,origin.y+(float(a.y)+o.y)*CELL)
	return world_home(index,origin)

func root_for(index:int,cell:Vector2i,_turn:int=0)->Vector3:
	if index<0 or index>=5:return Vector3.ZERO
	var o:Vector2=OFFSETS[index]
	return Vector3(pack_origin.x+(float(cell.x)+o.x)*CELL,RUG_Y,pack_origin.y+(float(cell.y)+o.y)*CELL)

func selected_turn(_index:int=-1)->int:return 0

func home(index:int)->Vector3:
	return home_at(index,pack_origin)

func _choose_waiting(index:int)->void:
	active_index=index
	for i in 5:visible_cats[i]=1 if placed[i] or i==index else 0
	if index>=0 and index<5 and not placed[index]:
		positions[index]=wait_at(index);yaws[index]=float(WAIT_YAWS[index])
	_sync_pick_layers()

func select_cat(index:int)->bool:
	# The player can try any remaining cat and deliberately take a
	# misplaced cat out again. Only one waiting cat is visible at once.
	if not open_puzzle or story_normalized or index<0 or index>=5 or is_busy() or _held_index>=0 or dragging_index>=0 or not _pointers.is_empty():return false
	if index==active_index and not placed[index]:return true
	if not placed[index]:
		_choose_waiting(index);return true
	# Recalling never erases anyone else's cells. The actual previous
	# accepted slot is removed, not the old authored story-home mask.
	var old_mask:=placed_masks[index]
	if old_mask<=0:return false
	var before:=occupancy
	var previous_cell:=placed_cells[index]
	var from:=positions[index];var from_yaw:=yaws[index]
	if kinetics!=null and kinetics.ready:
		if not kinetics.release_placement(index):return false
	placed[index]=0;placed_masks[index]=0;placed_cells[index]=Vector2i(-99,-99)
	occupancy=occupancy&(~old_mask)&65535
	# The player may retract even after a complete arrangement, before
	# choosing the story cut. The selected puzzle board itself never
	# changes origin simply because sunlight preview was shown.
	invite_sun_active=false;invite_sun_age=0.;sun_shifted=false;shift_complete=false;grid_origin=pack_origin
	preview_mask=0;preview_state=0;preview_clipped_mask=0;feedback_reason="recalled"
	active_index=index
	for i in 5:visible_cats[i]=1 if placed[i] or i==index else 0
	_sync_pick_layers()
	moving_index=index;_mode="recall";_timer=0.;_duration=maxf(.48,.28+Vector2(from.x-wait_at(index).x,from.z-wait_at(index).z).length()/8.)
	_move_from=from;_move_to=wait_at(index);_move_yaw_from=from_yaw;_move_yaw_to=float(WAIT_YAWS[index])
	recall_log.append({"index":index,"cell":previous_cell,"mask":old_mask,"before":before,"after":occupancy,"from":from,"time":elapsed})
	return true

func hint_placement(index:int=-1)->Dictionary:
	var i:=active_index if index<0 else index
	if i<0 or i>=5 or placed[i]:return {}
	if not open_puzzle:
		return {"index":i,"cell":HOMES[i],"mask":goal_mask(i),"snapped":world_home(i,pack_origin)}
	var remain:Array=[]
	for j in 5:
		if not placed[j]:remain.append(j)
	var solution:=OpenRules.solve(SHAPES,occupancy,remain)
	if not solution.has(i):return {}
	var option:Dictionary=solution[i].duplicate()
	option["snapped"]=root_for(i,option.cell);return option

func hint_mask()->int:
	return int(hint_placement().get("mask",0))

func normalize_to_canonical_for_story()->bool:
	# Compatibility name for the voluntary story handoff. In normal
	# play the solved arrangement is the player's own nest, and is
	# NEVER normalized, even behind the book's opaque transition.
	if occupancy!=65535 or is_busy():return false
	if story_normalized:return true
	for i in 5:
		if not placed[i]:return false
	var previous:=placed_masks.duplicate()
	if open_puzzle:
		var union:=0
		for i in 5:
			var mask:=placed_masks[i]
			if mask<=0 or mask!=mask_for(i,placed_cells[i]) or (union&mask)!=0:return false
			union|=mask
		if union!=65535:return false
		for i in 5:
			if kinetics!=null and kinetics.ready:kinetics.finalize_pose(i)
			landed[i]=0.
		story_normalized=true
		shift_log.append({"kind":"voluntary-own-nest-story-lock","before_masks":previous,"story_masks":placed_masks.duplicate(),"cells":placed_cells.duplicate(),"time":elapsed})
		return true
	# A directly opened guided chapter retains its authored layout.
	for i in 5:
		if kinetics!=null and kinetics.ready:kinetics.finalize_pose(i)
		placed_cells[i]=HOMES[i];placed_masks[i]=goal_mask(i)
		positions[i]=world_home(i,pack_origin);yaws[i]=0.;landed[i]=0.
	story_normalized=true
	shift_log.append({"kind":"voluntary-canonical-story-cut","before_masks":previous,"story_masks":placed_masks.duplicate(),"time":elapsed})
	return true

func wait_at(index:int)->Vector3:
	var p:Vector2=WAIT_XZ[clampi(index,0,4)]
	return Vector3(p.x,RUG_Y,p.y)

func set_grid(origin:Vector2)->void:
	grid_origin=origin

func mask_for(index:int,cell:Vector2i)->int:
	if index<0 or index>=5:return -1
	var mask:=0
	for local:Vector2i in SHAPES[index]:
		var p:=cell+local
		if p.x<0 or p.x>=4 or p.y<0 or p.y>=4:return -1
		mask|=1<<(p.y*4+p.x)
	return mask

func goal_mask(index:int)->int:
	if index<0 or index>=5:return -1
	return mask_for(index,HOMES[index])

func candidate(index:int,root_world:Vector3)->Dictionary:
	var d:Dictionary={"index":index,"cell":Vector2i(-99,-99),"mask":-1,"valid":false,"reason":"invalid-cat","residual":Vector2.ZERO,"occupancy_before":occupancy,"root_world":root_world,"snapped":Vector3.ZERO}
	if index<0 or index>=5 or not root_world.is_finite():return d
	var off:Vector2=OFFSETS[index]
	var v:=(Vector2(root_world.x,root_world.z)-pack_origin)/CELL-off
	var cell:=Vector2i(roundi(v.x),roundi(v.y))
	var residue:=v-Vector2(cell)
	var mask:=mask_for(index,cell)
	d.cell=cell;d.mask=mask;d.residual=residue
	d.snapped=Vector3(pack_origin.x+(float(cell.x)+off.x)*CELL,RUG_Y,pack_origin.y+(float(cell.y)+off.y)*CELL)
	if placed[index]:
		d.reason="already-placed";return d
	if mask<0:
		d.reason="out-of-board";return d
	if mask&occupancy:
		d.reason="occupied-conflict";return d
	if (not open_puzzle or story_normalized or not honest_open_snap) and (absf(residue.x)>SNAP_TOL or absf(residue.y)>SNAP_TOL):
		d.reason="off-grid-center";return d
	if not open_puzzle:
		if cell!=HOMES[index] or mask!=goal_mask(index):
			d.reason="wrong-shape-home";return d
		if index!=active_index:
			d.reason="wrong-turn";return d
	d.reason="ok";d.valid=true
	return d

func note_rejection(index:int,reason:String,source:String,root_world:Vector3=Vector3.ZERO)->void:
	rejections.append({"index":index,"reason":reason,"source":source,"world":root_world,"mask":occupancy,"time":elapsed})

func commit(index:int,root_world:Vector3,source:String)->bool:
	# The sole normal-play occupancy writer: all pointer and assist mechanisms
	# must use the same geometric candidate and 16-bit definitive mask.
	if _mode!="none" or sun_shifted or (open_puzzle and (story_normalized or index!=active_index)):
		note_rejection(index,"motion-locked",source,root_world);return false
	var d:=candidate(index,root_world)
	if not d.valid:
		note_rejection(index,str(d.reason),source,root_world);return false
	var mask:int=d.mask
	var old:=occupancy
	occupancy|=mask
	placed[index]=1;placed_masks[index]=mask;placed_cells[index]=d.cell
	placement_log.append({"index":index,"name":NAMES[index],"source":source,"root_world":root_world,"snapped":d.snapped,"cell":d.cell,"mask":mask,"before":old,"after":occupancy,"residual":d.residual,"time":elapsed})
	_start_settle(index)
	return true

func drag_target_pixel(camera:Camera3D,index:int,root_world:Vector3)->Vector2:
	# Project the desired canonical root's SAME actual local grabbed point
	# at drag height. This can drive real InputEvent tests without bypassing
	# production unprojection/validation.
	if not is_instance_valid(camera) or index<0 or index>=5:return Vector2.ZERO
	var p:=Vector3(root_world.x,LIFT_ROOT_Y,root_world.z)+_grab_offset
	return camera.unproject_position(p)

func _start_settle(index:int)->void:
	var pointer_release:=dragging_index==index
	_capture_release(index,"placed")
	real_gravity=false
	if pointer_release and kinetics!=null and kinetics.ready:
		real_gravity=kinetics.begin_drop(index,positions[index],home(index),_soft_velocity[index],yaws[index])
		if not real_gravity:push_error("Accepted real pointer without material gravity: "+NAMES[index])
	_mode="settle";_timer=0.0;_duration=.70
	moving_index=index
	_move_from=positions[index]
	_move_to=home(index)
	_move_yaw_from=yaws[index];_move_yaw_to=0.0
	active_index=-1
	dragging_index=-1
	preview_mask=0;preview_state=0;preview_clipped_mask=0;feedback_reason="ok"
	_held_index=-1;_drag_pose_valid=false

func request_placement(index:int,source:String="assist")->bool:
	if index<0 or index>=5:return false
	if not open_puzzle:return commit(index,home(index),source)
	# Optional keyboard/mobile assistance, never a requirement for legal
	# manual play and never invoked merely by touching a bare board cell.
	var answer:=hint_placement(index)
	if answer.is_empty():
		feedback_reason="no-completion-rearrange"
		note_rejection(index,feedback_reason,source,positions[index]);return false
	return commit(index,answer.snapped,source)

func is_busy()->bool:
	return _mode!="none"

func enter(indices:Array,active:int)->bool:
	if is_busy():return false
	entry_indices.clear();_entry_starts.clear()
	for value in indices:
		var i:=int(value)
		if i<0 or i>=5 or placed[i]:continue
		entry_indices.append(i)
		visible_cats[i]=1
		# Short, characterful step in from the edge of the waiting cushion.
		# No empty interval while a cat makes six hops through invisible space.
		var offsets:=[Vector2(-.24,1.23),Vector2(-.90,1.12),Vector2(.37,1.18),Vector2(-1.05,.95),Vector2(.62,1.12)]
		var from:=wait_at(i)+Vector3(offsets[i].x,0.,offsets[i].y)
		# Keep all motion outside the occupied puzzle area.
		positions[i]=from;yaws[i]=float(WAIT_YAWS[i])
		_entry_starts[i]=from
	active_index=active
	if entry_indices.is_empty():
		if active>=0 and active<5:visible_cats[active]=1
		_sync_pick_layers()
		return true
	_sync_pick_layers()
	_entry_hops=2 if active==4 else 1
	_duration=[.44,.49,.57,.49,.42][clampi(active,0,4)]
	_timer=0.0;_mode="enter";moving_index=active
	return true

func _ease(x:float)->float:
	var u:=clampf(x,0.0,1.0)
	return u*u*(3.0-2.0*u)

func hop_position(a:Vector3,b:Vector3,t:float,height:float)->Vector3:
	var u:=clampf(t,0.,1.)
	return a.lerp(b,_ease(u))+Vector3.UP*(4.*u*(1.-u)*maxf(0.,height))

func _safe_air_move(a:Vector3,b:Vector3,t:float,reduced:bool=false)->Vector3:
	# Lift above every grounded cat before translating x/z; descend ONLY at
	# the already validated target/wait position. A single common lift avoids
	# passing through adjacent settled cats even during the assist hop.
	var u:=clampf(t,0.,1.)
	var clearance:=maxf(LIFT_ROOT_Y,maxf(a.y,b.y))
	if u<.20:return Vector3(a.x,lerpf(a.y,clearance,_ease(u/.20)),a.z)
	if u<.80:
		var f:=(u-.20)/.60
		var p:=a.lerp(b,_ease(f))
		p.y=clearance+pow(sin(PI*f),2.)*(.035 if reduced else .16)
		return p
	return Vector3(b.x,lerpf(clearance,b.y,_ease((u-.80)/.20)),b.z)

func return_position(a:Vector3,b:Vector3,t:float,height:float=.35)->Vector3:
	var u:=clampf(t,0.,1.)
	return a.lerp(b,_ease(u))+Vector3.UP*pow(sin(PI*u),2.0)*maxf(0.,height)

func group_shift_position(a:Vector3,delta:Vector3,t:float,height:float=0.)->Vector3:
	var u:=clampf(t,0.,1.)
	return a+delta*_ease(u)+Vector3.UP*pow(sin(PI*u),2.0)*maxf(0.,height)

func start_sun_drift()->bool:
	if occupancy!=65535 or (open_puzzle and not story_normalized):return false
	if sun_shifted or invite_sun_active:return true
	if is_busy():return false
	active_index=-1;cancel_pointer()
	invite_sun_active=true;invite_sun_age=0.;_drift_from=grid_origin
	shift_log.append({"kind":"sun-invitation","time":elapsed,"sun":grid_origin,"pack":pack_origin})
	return true

func _move_invited_sun(dt:float)->void:
	if not invite_sun_active:return
	invite_sun_age+=dt
	var u:=clampf(invite_sun_age/(.78 if not reduced_motion else .40),0.,1.)
	grid_origin=_drift_from.lerp(GRID+SHIFT,_ease(u))
	if u>=1.:
		grid_origin=GRID+SHIFT;sun_shifted=true;invite_sun_active=false
		shift_log.append({"kind":"sun-finished","time":elapsed,"sun":grid_origin,"pack":pack_origin})

func start_shuffle()->bool:
	if is_busy() or occupancy!=65535 or (open_puzzle and not story_normalized):return false
	if not sun_shifted and not invite_sun_active and not start_sun_drift():return false
	active_index=-1;cancel_pointer()
	_pack_from=pack_origin
	shift_log.append({"kind":"follow-on-user-touch","time":elapsed,"sun":grid_origin,"pack":pack_origin})
	if reduced_motion:
		# A deliberate scene cut, never a high-speed version of the 1.7s walk.
		grid_origin=GRID+SHIFT;pack_origin=grid_origin;sun_shifted=true;invite_sun_active=false
		for i in 5:
			positions[i]=home(i);landed[i]=0.
			if not open_puzzle:yaws[i]=0.
		shift_complete=true;_finish_mode()
		shift_log.append({"kind":"pack-shuffle-finish","presentation":"reduced-static-cut","time":elapsed,"sun":grid_origin,"pack":pack_origin,"occupancy":occupancy})
	else:
		_mode="shuffle";_timer=0.;_duration=portrait_duration
	return true

func start_sleep(first:int=0)->bool:
	if is_busy() or occupancy!=65535 or not shift_complete:return false
	chosen_pet=clampi(first,0,4)
	sleep_order.clear();sleep_order.append(chosen_pet)
	var neighbor:int=[1,4,3,1,1][chosen_pet]
	if neighbor!=chosen_pet:sleep_order.append(neighbor)
	for i in [2,0,3,4,1]:
		if i not in sleep_order:sleep_order.append(i)
	_mode="sleep";_timer=0.;_duration=1.02 if not reduced_motion else .43
	sleep_done=false
	return true

func advance(dt:float,reduced:bool=false)->void:
	reduced_motion=reduced
	if dt<=0 or not is_finite(dt):return
	dt=minf(dt,.12)
	if _soft_pre_positions.size()!=5:_reset_soft()
	# Take pre-state for this specific step, excluding stage/entry teleports.
	for i in range(5):_soft_pre_positions[i]=positions[i]
	if pointer_pre_event_cat>=0 and pointer_pre_event_root.is_finite():
		_soft_pre_positions[pointer_pre_event_cat]=pointer_pre_event_root
	pointer_pre_event_cat=-1;pointer_pre_event_root=Vector3.INF
	var prior_mode:=_mode
	var prior_moving:=moving_index
	_advance_roots(dt,reduced)
	_advance_soft(dt)
	_advance_contact(dt,prior_mode,prior_moving)
	if kinetics!=null:kinetics.tick(self,dt)

func _advance_roots(dt:float,reduced:bool=false)->void:
	reduced_motion=reduced
	if dt<=0 or not is_finite(dt):return
	dt=minf(dt,.12)
	elapsed+=dt
	_move_invited_sun(dt)
	for i in range(5):
		landed[i]=maxf(0.,landed[i]-dt*3.5)
	if dragging_index>=0 and _mode=="none":
		_update_drag(dt)
	if _mode=="none":return
	_timer=minf(_duration,_timer+dt)
	var u:=_timer/maxf(.001,_duration)
	match _mode:
		"enter":
			var progress:=float(_entry_hops)*u
			var f:=fposmod(progress,1.0)
			var height:=float([.09,.10,.025,.055,.12][clampi(active_index,0,4)])
			var h:=4.*f*(1.-f)*(0.0 if reduced else height)
			for i in entry_indices:
				positions[i]=(_entry_starts[i] as Vector3).lerp(wait_at(i),_ease(u))+Vector3.UP*h
			if u>=1.0:
				for i in entry_indices:positions[i]=wait_at(i);landed[i]=.55
				entry_indices.clear();_finish_mode()
		"settle","return","recall":
			var i:=moving_index
			var settling:=_mode=="settle"
			if settling and real_gravity:
				var flight:Dictionary=kinetics.flight(i,dt,reduced)
				if not flight.get("valid",false):
					real_gravity=false
					push_error("Surface flight did not resolve; retaining one committed mask.")
					return
				positions[i]=flight.root;yaws[i]=flight.yaw
				if flight.get("contact",false):
					landed[i]=1.;real_gravity=false
					gravity_receipts.append({"cat":NAMES[i],"mask":occupancy,"clock":elapsed,"root":str(positions[i]),"support":str(flight.first_support_mesh),"normal_speed":flight.impact_normal_speed_m_s,"elapsed":flight.contact_age})
					var dest:=home(i)
					var delta:=Vector2(positions[i].x-dest.x,positions[i].z-dest.z)
					# A hanging cat can touch with a foot while its body COM/root
					# still has height. This is not a second placement or fake hit.
					var remaining_h:float=positions[i].y-dest.y
					var unravel:bool=(i==0 or flight.get("first_support_mesh","")!="") and absf(remaining_h)>.01
					if delta.length()>.004 or absf(yaws[i])>.01 or unravel:
						# Very low, fast releases may touch the actual material
						# before horizontal/yaw registration is complete. Finish
						# the short registration on the rug, never snap, hover or
						# write the board twice. Contact continues during the nudge.
						_mode="seat-align";_timer=0.
						_duration=clampf(.075+.12*delta.length()+.045*absf(yaws[i]),.09,.30)
						if unravel:_duration=maxf(_duration,clampf(.235+.15*absf(remaining_h),.24,.30))
						_move_from=positions[i];_move_to=dest
						_move_yaw_from=yaws[i];_move_yaw_to=0.
						contact_slide_velocity=(dest-_move_from)/maxf(.03,_duration)
						contact_slide_velocity=contact_slide_velocity.limit_length(2.2)
						contact_slide_velocity.y=0.
						if unravel and remaining_h>0.:
							# Monotone Hermite, no more than twice the remaining average
							# vertical speed and no faster than the observed first impact.
							contact_slide_velocity.y=-minf(float(flight.get("impact_root_speed_m_s",0.)),minf(2.2,2.*remaining_h/_duration))
					else:
						positions[i].x=dest.x;positions[i].z=dest.z;yaws[i]=0.
						_finish_mode()
				return
			# Assisted placement and rejected-return keep their own non-gravity paths.
			positions[i]=_safe_air_move(_move_from,_move_to,u,reduced)
			yaws[i]=lerp_angle(_move_yaw_from,_move_yaw_to,_ease(minf(1.,u/.80)))
			if u>=1.0:
				positions[i]=_move_to;yaws[i]=_move_yaw_to;landed[i]=1.0 if settling else .60
				_finish_mode()
		"seat-align":
			var i:=moving_index
			var u2:=u*u;var u3:=u2*u
			positions[i]=(2.*u3-3.*u2+1.)*_move_from+(u3-2.*u2+u)*contact_slide_velocity*_duration+(-2.*u3+3.*u2)*_move_to
			yaws[i]=lerp_angle(_move_yaw_from,0.,_ease(u))
			if u>=1.:
				positions[i]=_move_to;yaws[i]=0.;_finish_mode()
		"drift":
			grid_origin=_drift_from.lerp(GRID+SHIFT,_ease(u))
			if u>=1.0:
				grid_origin=GRID+SHIFT;sun_shifted=true
				shift_log.append({"kind":"sun-drift-finish","time":elapsed,"sun":grid_origin,"pack":pack_origin})
				_finish_mode()
		"shuffle":
			# All five original player-assigned slots travel with the sun.
			# No crossing, substituted layout, or mask rewrite is required.
			# Guided chapter homes remain their original authored ones.
			pack_origin=_pack_from.lerp(GRID+SHIFT,_ease(u))
			for i in range(5):
				positions[i]=home_at(i,pack_origin)
				if not open_puzzle:yaws[i]=0.
			if u>=1.:
				grid_origin=GRID+SHIFT;pack_origin=grid_origin;invite_sun_active=false;sun_shifted=true
				for i in range(5):positions[i]=home(i);landed[i]=.38
				shift_complete=true
				shift_log.append({"kind":"pack-shuffle-finish","time":elapsed,"sun":grid_origin,"pack":pack_origin,"occupancy":occupancy})
				_finish_mode()
		"sleep":
			var beats:Array=[0.,.18,.35,.55,.72]
			for slot in range(sleep_order.size()):
				var i:int=sleep_order[slot]
				if not asleep[i] and u>=float(beats[slot]):
					asleep[i]=1;sleep_log.append({"index":i,"name":NAMES[i],"time":elapsed,"stage_time":_timer,"first_pet":chosen_pet})
			if u>=1.:sleep_done=true;_finish_mode()

func _finish_mode()->void:
	var finished_mode:=_mode
	_mode="none";_timer=0.;_duration=0.;moving_index=-1
	if open_puzzle and finished_mode in ["settle","seat-align"] and active_index<0:
		var waiting:=-1
		for i in 5:
			if not placed[i]:waiting=i;break
		_choose_waiting(waiting)

## Ray/shape-volume interaction. A real restored Area3D is exposed, with live
## oriented volume intersection as authoritative fallback when physics world
## transforms have not synchronized (headless/fixed simulation).
func ray_to_plane(camera:Camera3D,pixel:Vector2,y:float)->Variant:
	if not is_instance_valid(camera):return null
	var origin:=camera.project_ray_origin(pixel)
	var direction:=camera.project_ray_normal(pixel)
	if absf(direction.y)<.000001:return null
	var t:=(y-origin.y)/direction.y
	if t<0.0:return null
	var p:=origin+direction*t
	return p if p.is_finite() else null

func _slab(origin:Vector3,direction:Vector3,lo:Vector3,hi:Vector3)->float:
	var t0:=0.0
	var t1:=INF
	for ax in range(3):
		if absf(direction[ax])<.0000001:
			if origin[ax]<lo[ax] or origin[ax]>hi[ax]:return -1.0
		else:
			var a:=(lo[ax]-origin[ax])/direction[ax]
			var b:=(hi[ax]-origin[ax])/direction[ax]
			t0=maxf(t0,minf(a,b));t1=minf(t1,maxf(a,b))
			if t0>t1:return -1.0
	return t0 if t1>=0.0 else -1.0

func _root_ray(index:int,origin:Vector3,direction:Vector3)->float:
	if index>=_cats.size() or not visible_cats[index]:return -1.0
	# Actual authoritative model root (motion pose). This also avoids stale
	# external scene-tree transform updates in scripted fixed-step headless.
	var transform:=Transform3D(Basis(Vector3.UP,yaws[index]),positions[index])
	var inverse:=transform.affine_inverse()
	var o:=inverse*origin
	var dr:=inverse.basis*direction
	var best:=INF
	for cell:Vector2i in SHAPES[index]:
		var volume:=_local_pick_box(index,cell)
		var c:Vector3=volume.center
		var half:Vector3=volume.size*.5
		var t:=_slab(o,dr,c-half,c+half)
		if t>=0.0:best=minf(best,t)
	return best if is_finite(best) else -1.0

func pick_cat(camera:Camera3D,pixel:Vector2)->int:
	pick_details={"index":-1,"method":"no-hit","pixel":pixel}
	if not is_instance_valid(camera):return -1
	var a:=camera.project_ray_origin(pixel)
	var b:=camera.project_ray_normal(pixel).normalized()
	if kinetics!=null and kinetics.ready:
		var i:=active_index
		if i<0 or i>4 or placed[i] or not visible_cats[i]:return -1
		var native:Dictionary=kinetics.pick(i,a,b,positions[i],yaws[i])
		if native.is_empty():return -1
		pick_details={"index":i,"method":"native-render-mesh-triangle","hit":native.world,"native":native,"pixel":pixel,"distance":a.distance_to(native.world)}
		return i
	var best:=INF
	var at:=-1
	for i in range(5):
		var t:=_root_ray(i,a,b)
		if t>=0.0 and t<best:
			best=t;at=i
	if at<0:return -1
	var phys_index:=-1
	# Try actual Area3D ray intersection where engine world exists; ignore stale
	# answers, always verify live world-space rotated shape volumes.
	var world:=camera.get_world_3d()
	if world!=null and world.direct_space_state!=null:
		var rq:=PhysicsRayQueryParameters3D.create(a,a+b*200.0,PICK_LAYER)
		rq.collide_with_areas=true;rq.collide_with_bodies=false
		var hit:=world.direct_space_state.intersect_ray(rq)
		if not hit.is_empty() and is_instance_valid(hit.collider):
			phys_index=int(hit.collider.get_meta("cat_index",-1))
	pick_details={"index":at,"method":"physics-area-and-live-obb" if phys_index==at else "live-obb-ray","physics_index":phys_index,"hit":a+b*best,"distance":best,"pixel":pixel}
	return at

func ghost_at(camera:Camera3D,pixel:Vector2,index:int)->bool:
	if open_puzzle:return false
	if index<0 or index>=5 or placed[index]:return false
	var p:Variant=ray_to_plane(camera,pixel,RUG_Y)
	if p==null:return false
	var cell:=Vector2i(floori((p.x-pack_origin.x)/CELL),floori((p.z-pack_origin.y)/CELL))
	if cell.x<0 or cell.x>=4 or cell.y<0 or cell.y>=4:return false
	return bool(goal_mask(index)&(1<<(cell.y*4+cell.x)))

func can_tap(camera:Camera3D,pixel:Vector2,index:int)->bool:
	if is_busy() or index<0 or index>=5 or active_index!=index:return false
	var pick:=pick_cat(camera,pixel)
	if pick>=0:return pick==index
	return ghost_at(camera,pixel,index)

func begin_drag(index:int,grab_hit_world:Vector3,root_world:Vector3,yaw:float=0.)->bool:
	if index<0 or index>=5 or placed[index] or is_busy():return false
	# A new material grip starts with this hand's real movement, not
	# the final downward velocity of the previous invalid-return arc.
	if _soft_velocity.size()==5:
		_soft_velocity[index]=Vector3.ZERO;_soft_accel[index]=Vector3.ZERO
		_soft_release_world[index]=Vector3.ZERO;_soft_pre_positions[index]=root_world
	_grab_offset=Basis(Vector3.UP,yaw).inverse()*(grab_hit_world-root_world)
	_held_hit=grab_hit_world
	_held_pick_method=str(pick_details.get("method","unknown"))
	_held_index=index;_aim_age=0.;_aim_cell=Vector2i(-1000,-1000)
	return true

func drag_plane_height(lift_y:float=LIFT_ROOT_Y)->float:
	return lift_y+_grab_offset.y

func drag_pose(pointer_world:Vector3,yaw:float=0.,lift_y:float=LIFT_ROOT_Y)->Vector3:
	var d:=Basis(Vector3.UP,yaw)*_grab_offset
	return Vector3(pointer_world.x-d.x,lift_y,pointer_world.z-d.z)

func _ideal_pose(camera:Camera3D,pixel:Vector2,yaw:float,lift:float)->Variant:
	var p:Variant=ray_to_plane(camera,pixel,drag_plane_height(lift))
	if p==null:return null
	var root:=drag_pose(p,yaw,lift)
	root.x=clampf(root.x,-15.,15.);root.z=clampf(root.z,-15.,15.)
	return root

func begin_pointer(camera:Camera3D,pixel:Vector2,id:int,index:int=-1)->bool:
	if _pointers.has(id):return false
	if not _pointers.is_empty():
		_pointers[id]=true
		_abort_hold("multi-pointer","touch")
		_blocked_pointers=true
		return true
	if is_busy():return false
	_pointers[id]=true
	_pointer_id=id;_pointer_start=pixel;_pointer_px=pixel;_far=0.0
	_pointer_camera=camera;_held_index=-1;_drag_pose_valid=false;feedback_reason="";preview_clipped_mask=0
	if index>=0 and index==active_index and index<5:
		var picked:=pick_cat(camera,pixel)
		if picked==index:
			if kinetics!=null and kinetics.ready and not kinetics.begin(index,pick_details.get("native",{})):
				return true
			begin_drag(index,pick_details.hit,positions[index],yaws[index])
	return true

func move_pointer(camera:Camera3D,pixel:Vector2,id:int)->bool:
	if not _pointers.has(id):return false
	if _blocked_pointers or id!=_pointer_id:return true
	_pointer_camera=camera;_pointer_px=pixel
	_far=maxf(_far,pixel.distance_to(_pointer_start))
	if _held_index>=0 and _far>=DRAG_MIN_PX and _mode=="none":
		if dragging_index<0:
			dragging_index=_held_index
			drag_log.append({"kind":"lift","cat":dragging_index,"time":elapsed,"grab_local":_grab_offset,"actual_hit":_held_hit,"root_before":positions[dragging_index],"pick_method":_held_pick_method})
		# Keep the material under the real pointer on its current lift
		# plane. A quick low throw must not leave the cat metres back on
		# the apron and then drag it across the rug only after mouse-up.
		if kinetics!=null and kinetics.ready:
			var i:=dragging_index
			var locked:Variant=_ideal_pose(camera,pixel,yaws[i],positions[i].y)
			if locked!=null:
				if pointer_pre_event_cat<0:pointer_pre_event_cat=i;pointer_pre_event_root=positions[i]
				positions[i].x=locked.x;positions[i].z=locked.z
		_update_preview()
	return true

func _update_preview(dt:float=0.)->void:
	if dragging_index<0:return
	var v:Variant=_ideal_pose(_pointer_camera,_pointer_px,0.,LIFT_ROOT_Y)
	if v==null:
		preview_mask=0;preview_state=2;preview_clipped_mask=0;feedback_reason="ray-plane-miss";_drag_pose_valid=false;return
	_drag_pose_target=v;_drag_pose_valid=true
	var d:=candidate(dragging_index,v)
	preview_mask=int(d.mask) if int(d.mask)>=0 else 0
	preview_clipped_mask=preview_mask if int(d.mask)>=0 else clipped_mask_for(dragging_index,d.cell)
	if d.valid:
		feedback_reason="ok";preview_state=1;_aim_cell=d.cell;_aim_age=0.;return
	# Carrying a cat from its waiting spot is not an error. A failed
	# candidate becomes visible after the player actually aims at the
	# board; a rejected button-up is still authoritative at every position.
	var ground:Variant=ray_to_plane(_pointer_camera,_pointer_px,RUG_Y)
	var on_board:=false
	if ground is Vector3:
		var rel:=Vector2(ground.x,ground.z)-pack_origin
		on_board=Rect2(-.10,-.10,4.20,4.20).has_point(rel)
	var aimed:bool=d.cell==_aim_cell
	_aim_age=_aim_age+dt if aimed else 0.
	_aim_cell=d.cell
	var from_apron:=Vector2(v.x-wait_at(dragging_index).x,v.z-wait_at(dragging_index).z).length()
	var deliberate:=on_board and from_apron>.44 and _aim_age>=(.09 if int(d.mask)>=0 else .18)
	if deliberate:
		feedback_reason=str(d.reason);preview_state=2
	else:
		preview_mask=0;preview_clipped_mask=0;preview_state=0;feedback_reason="carrying-to-sun"

func _update_drag(dt:float)->void:
	if dragging_index<0:return
	var i:=dragging_index
	var p:=positions[i]
	var lift:=move_toward(p.y,LIFT_ROOT_Y,3.8*dt)
	# The stretched black cat is handed to the player sideways. Just lifting
	# a paw must not rotate the whole body off-screen around the pointer.
	# Turn toward its slot as the *actual hand* travels toward the rug.
	var desired_yaw:=0.
	if i==0 and is_instance_valid(_pointer_camera):
		var from_grip:Variant=ray_to_plane(_pointer_camera,_pointer_start,RUG_Y)
		var travel:Variant=ray_to_plane(_pointer_camera,_pointer_px,RUG_Y)
		if from_grip is Vector3 and travel is Vector3:
			var forward:=maxf(0.,float(from_grip.z)-float(travel.z))
			var along:=smoothstep(.12,1.34,forward)
			desired_yaw=lerp_angle(float(WAIT_YAWS[i]),0.,along)
	yaws[i]=lerp_angle(yaws[i],desired_yaw,1.0-exp(-dt*14.0))
	var goal:Variant=_ideal_pose(_pointer_camera,_pointer_px,yaws[i],lift)
	if goal!=null:
		var horizontal:=Vector2(goal.x,goal.z) if kinetics!=null and kinetics.ready else (Vector2(p.x,p.z).move_toward(Vector2(goal.x,goal.z),28.0*dt) if lift>=RUG_Y+.83 else Vector2(p.x,p.z))
		positions[i]=Vector3(horizontal.x,lift,horizontal.y)
	else:positions[i].y=lift
	_update_preview(dt)

func _start_return(index:int,reason:String,source:String,pose:Vector3)->void:
	if index<0 or index>=5:return
	_capture_release(index,reason)
	note_rejection(index,reason,source,pose)
	drag_log.append({"kind":"return","cat":index,"time":elapsed,"reason":reason,"release_world":pose,"actual_root_before":positions[index],"mask":occupancy})
	_mode="return";_timer=0.;_duration=maxf(.45,.24+Vector2(positions[index].x-wait_at(index).x,positions[index].z-wait_at(index).z).length()/8.0)
	moving_index=index;dragging_index=-1
	_move_from=positions[index];_move_to=wait_at(index)
	_move_yaw_from=yaws[index];_move_yaw_to=float(WAIT_YAWS[index])
	preview_mask=0;preview_state=0;preview_clipped_mask=0;feedback_reason=reason

func _abort_hold(reason:String,source:String)->void:
	if dragging_index>=0 and _mode=="none":
		_start_return(dragging_index,reason,source,positions[dragging_index])
	elif _held_index>=0:
		_capture_release(_held_index,reason)
		feedback_reason=reason
		note_rejection(_held_index,reason,source,positions[_held_index])
	_held_index=-1;_pointer_id=NO_POINTER;_pointer_camera=null
	_drag_pose_valid=false;_far=0.;preview_mask=0;preview_state=0;preview_clipped_mask=0

func cancel_pointer()->void:
	_abort_hold("pointer-cancel","cancel")
	_pointers.clear();_blocked_pointers=false

func end_drag()->void:
	cancel_pointer()

func end_pointer(camera:Camera3D,pixel:Vector2,id:int,cancel:bool=false)->Dictionary:
	var out:Dictionary={"action":"none","reason":"","source":"touch" if id>=0 else "mouse"}
	if not _pointers.has(id):return out
	if _blocked_pointers:
		_pointers.erase(id)
		if _pointers.is_empty():_blocked_pointers=false
		out.reason="multi-pointer";return out
	if id!=_pointer_id:
		_pointers.erase(id);return out
	move_pointer(camera,pixel,id)
	_pointers.erase(id)
	var index:=dragging_index
	var source: String=str(out.source)+"-drag"
	if cancel:
		var had_drag:=index>=0
		_abort_hold("pointer-cancel",source)
		out.action="returned" if had_drag else "none";out.reason="pointer-cancel"
		return out
	if index>=0:
		# The actual final cursor ray, preserved grabbed local point and final
		# canonical yaw define the proposed released root. Visual follow has a
		# bounded speed; settling begins at current real visual transform.
		var ideal:Variant=_ideal_pose(camera,pixel,0.,LIFT_ROOT_Y)
		if ideal!=null:
			var diagnostic:=candidate(index,ideal)
			drag_log.append({"kind":"release","cat":index,"time":elapsed,"released_root":ideal,"actual_drag_root":positions[index],"candidate_mask":diagnostic.mask,"candidate_cell":diagnostic.cell,"candidate_reason":diagnostic.reason})
			if diagnostic.valid and commit(index,ideal,source):
				out.action="placed";out.source=source;out.reason="ok"
			else:
				_start_return(index,str(diagnostic.reason),source,ideal)
				out.action="returned";out.source=source;out.reason=diagnostic.reason
		else:
			_start_return(index,"ray-plane-miss",source,positions[index])
			out.action="returned";out.reason="ray-plane-miss"
	elif _far<DRAG_MIN_PX:
		_capture_release(_held_index,"tap")
		out.action="tap";out.reason="tap"
	else:
		out.reason="drag-not-picked"
	_held_index=-1;_pointer_id=NO_POINTER;_pointer_camera=null
	_drag_pose_valid=false;_far=0.;preview_mask=0;preview_state=0;preview_clipped_mask=0
	return out




