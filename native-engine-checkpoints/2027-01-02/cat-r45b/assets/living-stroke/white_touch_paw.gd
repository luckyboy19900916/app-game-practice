extends RefCounted
# A direct hand response of the white adult's actual folded soft palm.
# The original R43 shoulder attachment/12 physical pieces are reused;
# the actual touched white surface, not the kitten, sets this aim.
var game
var arm:Array[MeshInstance3D]=[]
var saved:Array[Dictionary]=[]
var ready:=false
var applied:=Quaternion.IDENTITY
var last_center:=Vector3.ZERO
var current_center:=Vector3.ZERO
var current_hinge:=Vector3.ZERO
var current_target:=Vector3.ZERO
var max_arc:=0.
var min_floor:=INF
var max_palm_travel:=0.
var max_forearm_extension:=0.
func setup(host)->bool:
	game=host
	if game.welcome!=null:
		for n in game.welcome.arm:arm.append(n)
	ready=arm.size()==12 and game.welcome.palm!=null
	return ready
func before_cast()->void:
	for q in saved:
		if is_instance_valid(q.node):q.node.global_transform=q.tf
	saved.clear()
func reset()->void:
	before_cast();applied=Quaternion.IDENTITY;max_arc=0.;min_floor=INF;max_palm_travel=0.;max_forearm_extension=0.
func update(dt:float)->void:
	if not ready:return
	var s:Dictionary=game.cast.living_stroke.data(2)
	var u:float=float(s.amp)*(0.32 if game.reduced_motion else 1.)
	if not game.cast.living_stroke.enabled or game.stage<6 or game.cover or game.welcome.active:
		applied=Quaternion.IDENTITY;return
	if u<.0005 and applied.get_angle()<.0003:return
	var torso=game.welcome
	var actual_model:Node3D=game.cast._actors[2].model
	var hinge:Vector3=torso._hinge()
	var center:Vector3=torso._center(torso.palm)
	var normal:Vector3=(actual_model.global_transform.basis*Vector3(s.get("hand_normal",Vector3.UP))).normalized()
	if normal.length_squared()<.01:normal=Vector3.UP
	# Place the paw centre outside the actual struck skin, with a short
	# bounded lead along the actual stroke direction. No palm teleport.
	var touch:Vector3=actual_model.to_global(Vector3(s.hand_aim))
	var tangent:Vector3=actual_model.global_transform.basis*Vector3(s.hand_dir)
	var aim:=touch+normal*.115+tangent*.065
	var r:=center-hinge;var e:=aim-hinge
	var goal:=Quaternion.IDENTITY
	if u>.001 and r.length_squared()>.001 and e.length_squared()>.001:
		var q:=Quaternion(r.normalized(),e.normalized())
		var a:=minf(q.get_angle(),deg_to_rad(34.))*u
		if a>.0001:goal=Quaternion(q.get_axis(),a)
	applied=applied.slerp(goal,1.-exp(-maxf(0.,dt)*15.))
	var angle:=applied.get_angle()
	if angle<.0003:applied=Quaternion.IDENTITY;return
	var rot:=Basis(applied)
	# A rigid arc buried the palm in its own torso. Keep the real shoulder
	# hinge, then allow a small wrist reach OUT of the contacted surface.
	# Only the soft forearm length along its measured axis changes; the
	# entire palm/toes/beans stay an undistorted rigid anatomical cluster.
	var radial:=rot*r
	var out_dir:Vector3=(normal+Vector3.UP*.32).normalized()
	var extend:float=clampf(angle/deg_to_rad(34.),0.,1.)
	var distal:Vector3=(radial+out_dir*.055*extend).limit_length(r.length()*1.20)
	var align:=Quaternion(radial.normalized(),distal.normalized())
	var orient:=Basis(align)*rot
	var stretch:=distal.length()/maxf(.001,r.length())
	var axis:=r.normalized();var k:=stretch-1.
	var axial:=Basis(Vector3.RIGHT+axis*(axis.x*k),Vector3.UP+axis*(axis.y*k),Vector3.BACK+axis*(axis.z*k))
	var forearm_basis:=orient*axial
	var palm_world:=hinge+distal
	# Ground check against each actual current arm vertex, never root lift.
	var min_y:=INF
	for node in arm:
		var tf:=node.global_transform
		var is_shoulder:bool=node==torso.shoulder
		for p in torso._world_points(node):
			var q:Vector3=hinge+forearm_basis*(tf*p-hinge) if is_shoulder else palm_world+orient*(tf*p-center)
			min_y=minf(min_y,q.y)
	if min_y<.05:applied=Quaternion.IDENTITY;return
	for node in arm:
		var tf:=node.global_transform
		saved.append({"node":node,"tf":tf})
		if node==torso.shoulder:node.global_transform=Transform3D(forearm_basis*tf.basis,hinge+forearm_basis*(tf.origin-hinge))
		else:node.global_transform=Transform3D(orient*tf.basis,palm_world+orient*(tf.origin-center))
	max_forearm_extension=maxf(max_forearm_extension,stretch-1.)
	last_center=center;current_center=palm_world;current_target=aim;current_hinge=hinge
	max_arc=maxf(max_arc,rad_to_deg(applied.get_angle()));min_floor=minf(min_floor,min_y);max_palm_travel=maxf(max_palm_travel,current_center.distance_to(center))
func probe()->Dictionary:
	return {"angle":rad_to_deg(applied.get_angle()),"max_angle":max_arc,"palm":current_center,"neutral_palm":last_center,"target":current_target,"hinge":current_hinge,"max_travel":max_palm_travel,"max_forearm_extension":max_forearm_extension,"min_floor":min_floor if min_floor<INF else -1.,"actual_parts":arm.size()}
