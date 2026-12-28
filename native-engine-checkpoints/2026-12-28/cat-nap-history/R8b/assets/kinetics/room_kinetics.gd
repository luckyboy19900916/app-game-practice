extends RefCounted
## Runtime glue for the whole room. Five native actor adapters, one board.
## The game Motion controller is the only code that owns positions and masks.
const BASE:="res://assets/kinetics/"
const IDS=["black","calico","snow","tabby","kit"]
const FLOOR:=.05
var cast
var adapters:Array=[]
var drivers:Array=[]
var phases:Array[String]=[]
var clocks:Array[float]=[]
var residual:Array[float]=[]
var impact:Array[float]=[]
var badges:Array[bool]=[]
var start_yaws:Array[float]=[]
var accepted:Array[bool]=[]
var last_route:Array[float]=[]
var startups:Array=[]
var observations:Array=[]
var contacts:Array=[]
var failures:Array[String]=[]
var ready:=false

func bind(character_cast)->bool:
	cast=character_cast
	if not cast.has_method("physics_visual_root"):return false
	var klass=load(BASE+"r8_motion_adapter.gd")
	var gravity=load(BASE+"r8_gravity_driver.gd")
	var f:=FileAccess.open(BASE+"confirmed-attachment-pivots.json",FileAccess.READ)
	if not klass or not gravity or not f:return false
	var verified:Variant=JSON.parse_string(f.get_as_text());f.close()
	if not verified is Dictionary:return false
	for i in range(5):
		var t:=Time.get_ticks_usec()
		var a=klass.new()
		var ok:bool=a.attach(IDS[i],cast.cats[i],cast.physics_visual_root(i),cast.model_source_path(i),verified)
		if not ok:failures.append("Could not bind real "+IDS[i]+": "+str(a.errors));return false
		adapters.append(a);drivers.append(gravity.new());phases.append("idle");clocks.append(0.);residual.append(0.);impact.append(0.);badges.append(false);start_yaws.append(0.);accepted.append(false);last_route.append(-20.)
		startups.append({"cat":IDS[i],"ms":(Time.get_ticks_usec()-t)/1000.,"true_parts":a.meshes.size(),"paths":a.live_paths.size(),"verified_cache_hit":a.cache_loaded})
	ready=true
	print("FIVE_NATIVE_KINETICS ",JSON.stringify(startups))
	return true

func reset_game()->void:
	if not ready:return
	for i in range(5):
		if phases[i]!="idle" or adapters[i].overlay_visible:_rest(i)
		drivers[i].reset();accepted[i]=false;clocks[i]=0.;residual[i]=0.;impact[i]=0.;last_route[i]=-20.
	contacts.clear();observations.clear();failures.clear()

func set_display(i:int,p:Vector3,yaw:float)->void:
	var n:Node3D=cast.cats[i]
	n.global_position=p;n.global_rotation=Vector3(0.,yaw,0.)

func pick(i:int,from:Vector3,dir:Vector3,p:Vector3,yaw:float)->Dictionary:
	if not ready or i<0 or i>4 or accepted[i]:return {}
	set_display(i,p,yaw)
	return adapters[i].ray_pick(from,dir)

func begin(i:int,material:Dictionary)->bool:
	if not ready or i<0 or i>4 or accepted[i] or phases[i] in ["gravity","contact"]:return false
	if phases[i]!="idle":_rest(i)
	if not adapters[i].begin_grip(material):return false
	phases[i]="armed";clocks[i]=0.
	return true

func _owner(i:int,yes:bool)->void:
	cast.set_physics_pose_owner(i,yes)

func _rest(i:int)->void:
	set_invalid(i,false)
	adapters[i].phase_end();_owner(i,false)
	phases[i]="idle";clocks[i]=0.;residual[i]=0.;last_route[i]=-20.

func set_invalid(i:int,b:bool)->void:
	if not ready or i<0 or i>4 or badges[i]==b:return
	badges[i]=b
	for m:MeshInstance3D in adapters[i].meshes:
		var mat:=m.mesh.surface_get_material(0) as ShaderMaterial
		if mat:mat.set_shader_parameter("invalid_preview",b)

func _apply(i:int,mode:String,dt:float,reduced:bool,velocity:Vector3,age:float=0.,speed:float=0.)->void:
	if dt<=0.:return
	var frame={"phase":mode,"accepted":mode=="contact" or mode=="gravity-approach","floor_world_y":FLOOR,
		"root_velocity_world":velocity,"defer_material_upload":true,"reduced":reduced,"show_overlay":true,"release_age":age,"impact_normal_speed_m_s":speed}
	var result:Dictionary=adapters[i].apply_frame(frame,dt)
	if not result.get("valid",false):
		var err:String="native pose "+IDS[i]+" "+str(result)
		if err not in failures:failures.append(err);push_error(err)

func begin_drop(i:int,location:Vector3,goal:Vector3,vel:Vector3,yaw:float)->bool:
	if not ready or accepted[i] or phases[i] not in ["armed","held"]:return false
	set_display(i,location,yaw)
	var measured:Dictionary=adapters[i].surface_bottom(FLOOR)
	var gap:float=measured.get("gap",INF)
	if not drivers[i].start_drop(location,goal,vel,gap):return false
	set_invalid(i,false)
	_owner(i,true);accepted[i]=true;phases[i]="gravity";clocks[i]=0.;start_yaws[i]=yaw;last_route[i]=-20.
	observations.append({"event":"genuine_legal_release","cat":IDS[i],"root_y":location.y,"actual_gap":gap,"v":str(vel),"mesh":str(measured.get("mesh",""))})
	return true

func flight(i:int,dt:float,reduced:bool)->Dictionary:
	var d=drivers[i];var a=adapters[i]
	var result:Dictionary=d.step_drop(dt,func(proposal:Dictionary)->Dictionary:
		var h:=maxf(.000001,float(proposal.elapsed)-float(d.elapsed))
		var yaw:=lerp_angle(start_yaws[i],0.,smoothstep(0.,maxf(.001,float(d.alignment_duration)),float(proposal.elapsed)))
		set_display(i,proposal.root,yaw)
		var v:Vector3=(Vector3(proposal.root)-Vector3(d.root_position))/h
		v.y=proposal.vertical_velocity
		_apply(i,"gravity-approach",h,reduced,v,float(proposal.elapsed))
		return a.surface_bottom(FLOOR))
	if not result.get("valid",false):
		failures.append("native support step failed "+IDS[i]+": "+str(result));push_error(failures.back());return result
	var yaw:=lerp_angle(start_yaws[i],0.,smoothstep(0.,maxf(.001,float(d.alignment_duration)),float(d.elapsed)))
	result["yaw"]=yaw
	set_display(i,result.root,yaw)
	if float(d.elapsed)-last_route[i]>=.045:
		last_route[i]=d.elapsed
		observations.append({"event":"release_trajectory","cat":IDS[i],"elapsed":d.elapsed,"root_y":result.root.y,"floor_gap":result.get("actual_bottom_gap_m",0.)})
	if bool(result.get("contact",false)):
		phases[i]="contact";clocks[i]=0.;residual[i]=float(result.remaining_dt);impact[i]=float(result.impact_normal_speed_m_s)
		contacts.append({"cat":IDS[i],"after_release_s":result.contact_age,"first_surface":result.first_support_mesh,
			"native_region":result.first_support_group,"actual_impact_m_s":result.impact_normal_speed_m_s,"root_at_support":str(result.root),
			"near_surface_correction_m":result.correction_m,"aligned":result.alignment_complete})
	return result

func tick(motion,dt:float)->void:
	if not ready or dt<=0.:return
	for i in range(5):
		var mode:String=phases[i]
		if mode=="idle" or mode=="gravity":continue
		set_display(i,motion.positions[i],motion.yaws[i])
		if mode=="contact":
			var t:=residual[i] if clocks[i]==0. and residual[i]>=0. else dt
			residual[i]=-1.
			clocks[i]+=t
			if clocks[i]>1.22:_rest(i);continue
			_apply(i,"contact",t,motion.reduced_motion,Vector3.ZERO,clocks[i],impact[i]);continue
		if motion.dragging_index==i:
			if mode=="armed":_owner(i,true)
			phases[i]="held";clocks[i]+=dt
			_apply(i,"held",dt,motion.reduced_motion,motion._soft_velocity[i])
			set_invalid(i,motion.preview_state==2)
		elif motion._mode=="return" and motion.moving_index==i:
			if mode=="armed":_owner(i,true)
			phases[i]="return";clocks[i]=motion._timer
			set_invalid(i,false);_apply(i,"returning",dt,motion.reduced_motion,motion._soft_velocity[i],clocks[i])
		elif motion._held_index==i and mode=="armed":continue
		else:_rest(i)

func receipt()->Dictionary:
	return {"ready":ready,"runtime":"accepted R7e native-surface gravity on five actual R04 sculpts; board is authoritative",
		"startup":startups.duplicate(true),"contacts":contacts.duplicate(true),"events":observations.duplicate(true),"errors":failures.duplicate()}

func flush_display()->void:
	if not ready:return
	for i in range(5):
		if adapters[i].overlay_visible:adapters[i].update_materials()
