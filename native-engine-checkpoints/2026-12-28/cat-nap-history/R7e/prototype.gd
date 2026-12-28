extends SceneTree
const Rig=preload("res://feline_rig.gd")
const DirectorWitness=preload("res://director_witness.gd")
var shape_witness=DirectorWitness.new()
var side_witness:=false
var neutral_title:="R7d black cat - timing study"
var active_timing:="flow"
var running_source_hashes:Dictionary={}
var interactive_has_focus:=true
const ENV=preload("res://environment.gd")
const PROPS=preload("res://props.gd")
const RES:=Vector2i(1280,720)
const GRID:=Vector2(-2.,-2.9)
const GOALS={"black":Vector3(1.525,.05,-.9),"tabby":Vector3(-1.05,.048694454,-2.075)}
const STARTS={"black":Vector3(.30,.05,2.15),"tabby":Vector3(-.30,.048694454,2.05)}
const YAWS={"black":0.,"tabby":1.5*PI}
const OFFSETS={"black":Vector2(.025,0.),"tabby":Vector2(-.05,-.175)}
var stage:Node3D
var env
var props
var camera:Camera3D
var rig
var relay:Node
var status:Label
var pointer:Control
var current_kind:="black"
var current_soft:=true
var current_low:=false
var errors:Array[String]=[]
var checks:=0
var root_dir:=""
var proof:=false
var automated:=false
var headless:=false
var traces:Array[Dictionary]=[]
var live_record:Array[Dictionary]=[]
var prev_wall:=0.
var current_px:=Vector2.ZERO
var input_events:=0
var pointer_down:=false
var current_age:=0.
var illegal_route:=false
var proof_extremes:Array[Dictionary]=[]
var started_wall:=0.
var sample_name:=""
class InputRelay extends Node:
	var host
	func _input(e):host.receive(e)
class PointerRing extends Control:
	var at:=Vector2.ZERO
	var active:=false
	func _draw()->void:
		if active:
			draw_arc(at,8.,0.,TAU,32,Color(.16,.13,.15,.9),3.,true)
			draw_arc(at,8.,0.,TAU,32,Color(.98,.92,.68,.95),1.2,true)
func _initialize()->void:call_deferred("run")
func check(ok:bool,s:String)->void:
	checks+=1
	if not ok:errors.append(s);printerr(s)
func opt(prefix:String,default:String)->String:
	for a in OS.get_cmdline_user_args():
		if a.begins_with(prefix):return a.trim_prefix(prefix)
	return default
func receive(event)->void:
	if not is_instance_valid(rig):return
	if event is InputEventMouseButton and event.button_index==MOUSE_BUTTON_LEFT:
		input_events+=1
		current_px=event.position
		if event.pressed:
			pointer_down=rig.begin(camera,event.position)
		elif rig.mode=="drag":
			rig.point(event.position)
			rig.cancel_or_release(false)
			pointer_down=false
	elif event is InputEventMouseMotion and rig.mode=="drag":
		input_events+=1;current_px=event.position;rig.point(event.position)
	elif event is InputEventKey and event.pressed:
		if event.keycode==KEY_ESCAPE and rig.mode=="drag":
			input_events+=1;rig.cancel_or_release(true);pointer_down=false
		elif not automated:
			if event.keycode==KEY_R:spawn(current_kind,current_soft,current_low)
			elif event.keycode==KEY_1:spawn("black",current_soft,current_low)
			elif event.keycode==KEY_2:spawn("tabby",current_soft,current_low)
			elif event.keycode==KEY_P:
				active_timing="snap" if active_timing=="flow" else "flow"
				spawn(current_kind,current_soft,current_low)
			elif event.keycode==KEY_F:spawn(current_kind,not current_soft,current_low)
			elif event.keycode==KEY_L:spawn(current_kind,current_soft,not current_low)
func push_mouse(px:Vector2,pressed:bool)->void:
	var e:=InputEventMouseButton.new();e.button_index=MOUSE_BUTTON_LEFT;e.pressed=pressed;e.position=px;e.global_position=px
	root.push_input(e,true)
func push_motion(px:Vector2)->void:
	var e:=InputEventMouseMotion.new();e.position=px;e.global_position=px
	e.relative=px-current_px
	e.button_mask=MOUSE_BUTTON_MASK_LEFT
	root.push_input(e,true)
func push_cancel()->void:
	var e:=InputEventKey.new();e.keycode=KEY_ESCAPE;e.pressed=true
	root.push_input(e,true)
func init_scene()->void:
	for engine_source in ["feline_rig.gd","organic.gdshader","prototype.gd","director_witness.gd","environment.gd","models/black.glb"]:
		running_source_hashes[engine_source]=FileAccess.get_sha256("res://"+engine_source)
	root.size=RES
	stage=Node3D.new();stage.name="ActualOriginalCatMaterialTest";root.add_child(stage);current_scene=stage
	env=ENV.new();stage.add_child(env)
	props=PROPS.new();stage.add_child(props)
	env.animate(0.,GRID,0,0.,true)
	camera=Camera3D.new();camera.fov=31.5;camera.near=.045;camera.far=80.;stage.add_child(camera)
	var look:=Vector3(-.20,.18,-.05)
	var direction:=Vector3(0.,sin(1.32),cos(1.32))
	var distance:=8.55/(2.*tan(deg_to_rad(camera.fov)*.5))
	camera.global_transform=Transform3D(Basis.looking_at(-direction),look+direction*distance);camera.make_current()
	if side_witness:shape_witness.setup_side(root,stage)
	# Generated test InputEvents enter the actual Viewport -> _input route.
	relay=InputRelay.new();relay.host=self;stage.add_child(relay)
	var layer:=CanvasLayer.new();stage.add_child(layer)
	status=Label.new();layer.add_child(status);status.position=Vector2(18,15)
	status.add_theme_font_size_override("font_size",18)
	status.add_theme_color_override("font_color",Color("#785453"))
	if not automated:
		var zh:=SystemFont.new();zh.font_names=PackedStringArray(["Microsoft YaHei UI","Microsoft YaHei","Noto Sans CJK SC","Arial"])
		status.add_theme_font_override("font",zh)
		status.add_theme_font_size_override("font_size",16)
		status.add_theme_color_override("font_color",Color("#fff4df"))
		var paper:=StyleBoxFlat.new();paper.bg_color=Color(.125,.098,.092,.93)
		paper.set_corner_radius_all(10);paper.content_margin_left=12;paper.content_margin_right=12;paper.content_margin_top=7;paper.content_margin_bottom=7
		status.add_theme_stylebox_override("normal",paper);status.mouse_filter=Control.MOUSE_FILTER_IGNORE
	pointer=PointerRing.new();pointer.mouse_filter=Control.MOUSE_FILTER_IGNORE
	layer.add_child(pointer)
func spawn(kind:String,soft:bool,low:bool)->bool:
	if is_instance_valid(rig):rig.free()
	current_kind=kind;current_soft=soft;current_low=low;pointer_down=false
	rig=Rig.new();stage.add_child(rig)
	var file:="res://models/"+kind+".glb"
	var ok:bool=rig.configure(kind,file,STARTS[kind],GOALS[kind],soft,low)
	if not ok:check(false,kind+" actual GLB configure failed "+rig.import_error);return false
	if not rig.has_method("set_timing_profile"):
		check(false,"Missing frozen native timing-preset implementation");return false
	var accepted=rig.call("set_timing_profile",active_timing)
	if accepted is bool and not accepted:check(false,"Rig refused explicit timing");return false
	rig.set_registration(YAWS[kind],OFFSETS[kind])
	if automated:shape_witness.bind_body(rig)
	if not proof and automated:prepare_extrema()
	update_visual()
	return true
func update_visual()->void:
	if not is_instance_valid(rig):return
	var goal:int=rig.goal_mask if not rig.occupied else 0
	props.animate(0.,GRID,rig.occupied_mask,goal,0,0,true)
	var mode_name:="SOFT" if current_soft else "RIGID"
	var low_name:=" / Reduced" if current_low else ""
	status.text="%s  |  %s%s   •  1 Black / 2 Tabby / F rigid-soft / L reduced / R restart"%[current_kind.capitalize(),mode_name,low_name]
	if not automated:
		var tip:="拖动小黑猫，把它放进最右边的一列。" if current_kind=="black" else "把灰猫轻轻放进左上角的弯格。"
		if rig.mode=="drag":
			tip="松手就能躺好。" if rig.valid_drop(rig.position) else "继续移动，到合适的位置再松手。"
		elif rig.mode=="return":
			tip="正在返回垫边，回到原位就能再抓。" if rig.release_status=="invalid" else "已取消，回到垫边就能再抓。"
		elif rig.mode=="settle" or rig.mode=="contact":
			tip="放对了，让它躺稳。"
		elif rig.occupied:tip="这只猫已安置。按 R 可重新开始。"
		elif rig.release_status=="invalid":tip="回到垫边了，可以再抓一次。"
		status.text=tip+"\n"+("FLOW · 轻缓" if active_timing=="flow" else "SNAP · 轻快")+"     P 换节奏     Esc 取消     R 重来"
	pointer.active=pointer_down and rig.mode=="drag";pointer.at=current_px;pointer.queue_redraw()
func choose_grab(which:String)->Dictionary:
	# Candidate screen point must be accepted by actual native triangle ray.
	# Pick opposite anatomical zones, not arbitrary scripted roots.
	var candidates:Array[Dictionary]=[]
	for part in rig.anatomy:
		var name:String=part.name.to_lower()
		var favorable:=("rounded broad feline head" in name or "muzzle cushion" in name or "cheek" in name or ("front paw" in name and "palm" in name)) if which=="head" else ("haunch" in name or "hind paw" in name or "back paw" in name or "tail" in name or "hind thigh" in name)
		if not favorable:continue
		var bb:AABB=part.aabb
		for x in [.30,.50,.70]:
			for z in [.30,.50,.70]:
				var local:=bb.position+Vector3(x,.80,z)*bb.size
				var px:=camera.unproject_position(rig.global_transform*local)
				if not root.get_visible_rect().grow(-2.).has_point(px):continue
				var hit:Dictionary=rig.ray_pick(camera,px)
				if hit.is_empty():continue
				var t:float=hit.t
				if which=="head":
					var actual:String=hit.part.to_lower()
					# Grip actual head/cheek mass, not a delicate whisker
					# or eye decal that happened to project over it.
					if not ("rounded broad feline head" in actual or "soft cheek mass" in actual or "muzzle cushion" in actual):continue
				if which=="head" and t>.32:continue
				if which=="tail" and t<.65:continue
				candidates.append({"px":px,"hit":hit,"rank":t if which=="head" else 1.-t})
	if candidates.is_empty():return {}
	candidates.sort_custom(func(a,b):return a.rank<b.rank)
	return candidates[0]
func root_goal(t:float)->Vector3:
	# Both rigid and soft receive identical pointer path: lift, diagonal
	# pull, sudden reverse, stop, pull back, legal final home.
	var a:Vector3=STARTS[current_kind];var h:Vector3=GOALS[current_kind]
	var p1:=a.lerp(h,.52)+Vector3(-.70,0.,.28)
	var p2:=h+Vector3(-.72,0.,.44)
	var p3:=h+Vector3(.32,0.,-.30)
	var p4:=h+Vector3(-.48,0.,.36)
	if t<.55:return a.lerp(p1,t/.55)
	if t<.84:return p1.lerp(p2,(t-.55)/.29)
	if t<1.12:return p2.lerp(p3,(t-.84)/.28)
	if t<1.63:return p3
	if t<1.88:return p3.lerp(p4,(t-1.63)/.25)
	var end:=h+Vector3(-1.,0.,0.) if illegal_route and current_kind=="black" else h+Vector3(1.,0.,0.) if illegal_route else h
	return p4.lerp(end,clampf((t-1.88)/.32,0.,1.))
func place_target(t:float)->Vector2:
	var target:=root_goal(t)
	target.y=rig.floor_y+minf(.88,maxf(0.,t)*4.2)
	var desired:Vector3=target+rig.global_transform.basis*rig.held_local
	return camera.unproject_position(desired)
func prepare_extrema()->void:
	proof_extremes.clear()
	for part in rig.anatomy:
		var vv:PackedVector3Array=part.verts;var uv:PackedVector2Array=part.uv
		if vv.is_empty():continue
		var ids:Dictionary={}
		for axis in range(3):
			for signv in [-1.,1.]:
				var chosen:=0
				var maximum:=-INF
				for k in range(vv.size()):
					var n:float=vv[k][axis]*signv
					if n>maximum:maximum=n;chosen=k
				ids[chosen]=true
		if part.group=="body":
			for bin in range(6):
				var best:=-INF
				var pick:=-1
				for k in range(vv.size()):
					if mini(5,floori(uv[k].x*6.))!=bin:continue
					var center:Vector3=rig.curve(rig.rest,uv[k].x)
					var d:float=(vv[k]-center).length_squared()
					if d>best:best=d;pick=k
				if pick>=0:ids[pick]=true
		for id in ids:
			proof_extremes.append({"p":vv[id],"uv":uv[id],"kind":part.part_kind})
func actual_projected_sample_bounds()->Rect2:
	var mn:=Vector2(INF,INF);var mx:=Vector2(-INF,-INF)
	for pp in proof_extremes:
		var q:Vector3=rig.deform_vertex(pp.p,pp.uv,pp.kind,true)
		var px:=camera.unproject_position(rig.global_transform*q)
		mn=mn.min(px);mx=mx.max(px)
	return Rect2(mn,mx-mn)
func route_header(kind:String,which:String,soft:bool,low:bool,choice:Dictionary,cancel:bool)->Dictionary:
	var hit:Dictionary=choice.hit
	return {"cat":kind,"grip":which,"soft":soft,"reduced":low,"cancel":cancel,"illegal_release_trial":illegal_route,
		"actual_grab_part":hit.part,"actual_grab_group":hit.group,"actual_grab_t":hit.t,
		"grab_local":[hit.local.x,hit.local.y,hit.local.z],"source_sha":rig.source_sha,
		"actual_mesh_nodes":rig.node_count,"surface_triangles":rig.tri_count,"camera_position":[camera.position.x,camera.position.y,camera.position.z],"camera_fov":camera.fov,
		"primary_view":"Frozen R7 V2 game camera; no per-cat fit or camera tracking.","diagnostic_side_camera":shape_witness.metadata(),
		"timing_profile":active_timing,"timing_parameters":rig.trace().get("timing_parameters",{}),"native_runtime_source_at_process_start":running_source_hashes.duplicate(true),"input_scope":"Generated native InputEvents via Window.push_input/_input; not a physical user."}
func assess(t:float)->Dictionary:
	var info:Dictionary=rig.trace()
	info["age"]=t;info["pointer"]=[current_px.x,current_px.y]
	info["authored_trunk_vertex_sections"]=shape_witness.sample(rig,camera,false)
	info["authored_tail_tip"]=shape_witness.true_tail_tip(rig,camera)
	var material_point:Vector3=rig.global_transform*rig.held_local
	if rig.mode=="drag":
		var px:=camera.unproject_position(material_point)
		info["projected_anchor_px_error"]=px.distance_to(current_px)
	return info
func rigid_pair_samples()->Array:
	var groups:Dictionary={}
	for p in rig.anatomy:
		if not (str(p.group)=="head" or str(p.group).begins_with("paw:")):continue
		if not groups.has(p.group):groups[p.group]=[]
		var vv:PackedVector3Array=p.verts;var uv:PackedVector2Array=p.uv
		if vv.size()<2:continue
		groups[p.group].append({"p":vv[0],"uv":uv[0],"mesh":p.name,"actual_kind":p.part_kind})
		groups[p.group].append({"p":vv[vv.size()/2],"uv":uv[uv.size()/2],"mesh":p.name,"actual_kind":p.part_kind})
	var samples:Array=[]
	for group in groups:
		var g:Array=groups[group]
		if g.size()<2:continue
		var best:=-1.;var a:Dictionary={};var b:Dictionary={}
		for x in g:
			for y in g:
				var d:float=x.p.distance_to(y.p)
				if x.mesh!=y.mesh and d>best:best=d;a=x;b=y
		if best>.01:samples.append({"group":group,"a":a,"b":b,"rest_distance":best})
	return samples
func rigid_sample_error(samples:Array)->float:
	var maximum:=0.
	for pair in samples:
		var a:Vector3=rig.deform_vertex(pair.a.p,pair.a.uv,pair.a.actual_kind,true)
		var b:Vector3=rig.deform_vertex(pair.b.p,pair.b.uv,pair.b.actual_kind,true)
		maximum=maxf(maximum,absf(a.distance_to(b)-float(pair.rest_distance)))
	return maximum
func verify_route(kind:String,which:String,soft:bool,low:bool,cancel:bool,illegal:bool=false)->void:
	illegal_route=illegal
	if not spawn(kind,soft,low):return
	var choice:=choose_grab(which)
	check(not choice.is_empty(),kind+" actual "+which+" mesh pick")
	if choice.is_empty():return
	var h:=route_header(kind,which,soft,low,choice,cancel)
	push_mouse(choice.px,true)
	check(rig.mode=="drag","real Window input reached ray picker")
	if rig.mode!="drag":return
	var sample_rows:Array[Dictionary]=[]
	var peak:=0.;var max_anchor:=0.;var peak_body_curvature:=0.
	var rigid_samples:=rigid_pair_samples();var max_rigid_error:=0.
	var positive_contact:=0.;var rebound:=0.
	var min_margin:=INF
	check(shape_witness.slices.size()==4,"four real material bands on an authored shoulder/belly/hip mesh")
	if kind=="black":check(shape_witness.tip_refs.size()>=8,"actual closed cap of authored curled tail, not outermost point")
	for j in range(264):
		var t:=float(j+1)/120.
		push_motion(place_target(t))
		rig.advance(1./120.)
		update_visual()
		var sample:=assess(t)
		max_anchor=maxf(max_anchor,float(sample.anchor_error_m))
		max_rigid_error=maxf(max_rigid_error,rigid_sample_error(rigid_samples))
		for d in sample.slice_delta_m:peak=maxf(peak,Vector3(d[0],d[1],d[2]).length())
		for i in range(NATIVE_N()-1):
			check(sample.segment_length_ratios[i]>.72 and sample.segment_length_ratios[i]<1.35,"continuous rest-length bounds")
		if j%4==0:
			sample_rows.append(sample)
			var box:=actual_projected_sample_bounds()
			min_margin=minf(min_margin,minf(minf(box.position.x,box.position.y),minf(RES.x-box.end.x,RES.y-box.end.y)))
	push_motion(place_target(2.2))
	# One final actual state update at legal cursor before the release.
	rig.advance(1./120.)
	if cancel:push_cancel()
	else:push_mouse(place_target(2.2),false)
	check(rig.release_status==("cancelled" if cancel else "invalid" if illegal else "accepted"),"strict original home, invalid release or cancel")
	if illegal:check(rig.last_drop_candidate.reason!="ok" and not rig.last_drop_candidate.valid,"actual wrong candidate reason")
	var mask:int=rig.occupied_mask
	check(mask==(rig.seeded_mask if (cancel or illegal) else (rig.seeded_mask|rig.goal_mask)),"actual placement mask preserved")
	for j in range(260):
		rig.advance(1./120.)
		update_visual()
		var sample:=assess(2.2+float(j+1)/120.)
		positive_contact=maxf(positive_contact,float(sample.contact_depth));rebound=maxf(rebound,float(sample.contact_rebound))
		max_rigid_error=maxf(max_rigid_error,rigid_sample_error(rigid_samples))
		if j%4==0:
			sample_rows.append(sample)
			var box:=actual_projected_sample_bounds()
			min_margin=minf(min_margin,minf(minf(box.position.x,box.position.y),minf(RES.x-box.end.x,RES.y-box.end.y)))
		if j>=184 and rig.mode=="idle":break
	check(max_anchor<.0002,"barycentric pin stable at material point")
	check(min_margin>4.,"whole-cat conservative sampled screen margin")
	check(max_rigid_error<.0001 and rigid_samples.size()>=5,"actual face/eye/paw feature distances unchanged")
	if soft and not low:
		check(peak>.13,"measured non-rigid motion, not a visual score")
		if not cancel and not illegal:
			check(positive_contact>.08 and rebound>.012,"accepted landing records compression and rebound")
	if not soft:check(peak<.00001 and positive_contact==0. and rebound==0.,"rigid negative truly rigid")
	check(rig.mode=="idle","release ends at idle")
	check(rig.position.distance_to(STARTS[kind] if (cancel or illegal) else GOALS[kind])<.001,"exact returned or home world root")
	h["peak_material_displacement_m"]=peak
	h["max_anchor_error_m"]=max_anchor
	h["minimum_sampled_screen_margin_px"]=min_margin
	h["actual_rigid_cluster_pair_max_distance_error_m"]=max_rigid_error
	h["actual_rigid_cluster_pair_count"]=rigid_samples.size()
	h["contact_peak"]=positive_contact
	h["rebound_peak"]=rebound
	h["final_mask"]=mask
	h["actual_drop_candidate"]=rig.last_drop_candidate
	h["samples"]=sample_rows
	traces.append(h)
func NATIVE_N()->int:return 9
func frame_capture(folder:String,number:int,t:float)->void:
	var image:=root.get_texture().get_image()
	if image==null or image.get_width()!=RES.x or image.get_height()!=RES.y:
		check(false,"Real GPU invalid image");return
	var err:=image.save_jpg(folder+"/frame%04d.jpg"%number,.91)
	if err!=OK:check(false,"Frame write "+str(err))
	if side_witness:check(shape_witness.save_side(folder,number),"actual same-tick diagnostic image")
func wall()->float:return float(Time.get_ticks_usec())/1000000.
func advance_elapsed(seconds:float)->void:
	# R7c manual and capture use identical wall-time consumption under load.
	var left:=maxf(0.,seconds)
	while left>.000001:
		var dt:=minf(.02,left)
		rig.advance(dt)
		left-=dt
func timed_frame_step(prev:float)->float:
	await process_frame
	var n:=wall()
	advance_elapsed(n-prev)
	update_visual()
	await RenderingServer.frame_post_draw
	return n
func proof_route(kind:String,which:String,soft:bool,low:bool,cancel:bool,illegal:bool=false)->void:
	illegal_route=illegal
	if not spawn(kind,soft,low):return
	var choice:=choose_grab(which)
	if not check_choice(choice,kind,which):return
	var name:=kind+"_"+which+"_"+("soft" if soft else "rigid")+("_low" if low else "")+("_illegal" if illegal else "")
	var folder:=root_dir+"/"+name
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(folder))
	if side_witness:DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(folder+"/side"))
	var report:=route_header(kind,which,soft,low,choice,cancel)
	var frames:Array[Dictionary]=[]
	var frame_id:=0
	var warm:=wall()
	while wall()-warm<.25:
		await process_frame
		await RenderingServer.frame_post_draw
	frame_capture(folder,frame_id,0);frames.append({"file":"frame%04d.jpg"%frame_id,"age":-.04,"state":assess(-.04)});frame_id+=1
	push_mouse(choice.px,true)
	if not check_mode():return
	var start:=wall();var previous:=start;var last_sample:=-1.
	while wall()-start<2.2:
		var t:=wall()-start
		push_motion(place_target(t))
		previous=await timed_frame_step(previous)
		var age:=wall()-start
		if age-last_sample>=1./24.:
			frame_capture(folder,frame_id,age)
			frames.append({"file":"frame%04d.jpg"%frame_id,"age":age,"state":assess(age)})
			frame_id+=1;last_sample=age
	push_motion(place_target(2.2));rig.advance(1./120.)
	if cancel:push_cancel()
	else:push_mouse(place_target(2.2),false)
	var release_wall:=wall();report["release_age"]=release_wall-start
	check(rig.release_status==("cancelled" if cancel else "invalid" if illegal else "accepted"),"real-time final release")
	previous=release_wall
	while wall()-release_wall<1.75 or (rig.mode!="idle" and wall()-release_wall<2.20):
		previous=await timed_frame_step(previous)
		var age:=wall()-start
		if age-last_sample>=1./24.:
			frame_capture(folder,frame_id,age)
			frames.append({"file":"frame%04d.jpg"%frame_id,"age":age,"state":assess(age)})
			frame_id+=1;last_sample=age
	check(rig.mode=="idle","normal-time recovery complete")
	report["frames"]=frames;report["elapsed"]=wall()-start;report["final_mask"]=rig.occupied_mask
	report["actual_drop_candidate"]=rig.last_drop_candidate
	report["mode_at_end"]=rig.mode
	report["normal_time"]="Native wall-clock actual rendered frames; capture interval is observed, not synthesized. No audio. Data not performance benchmark."
	var f:=FileAccess.open(folder+"/route.json",FileAccess.WRITE)
	if f:f.store_string(JSON.stringify(report," "));f.close()
	traces.append({"folder":folder,"kind":kind,"grip":which,"soft":soft,"reduced":low,"frames":frames.size(),
		"release_age":report.release_age,"elapsed":report.elapsed,"final_mask":report.final_mask})
	print("R7_NATIVE_TRAIL_READY ",name," frames ",frames.size()," mask ",report.final_mask)
func check_choice(choice:Dictionary,kind:String,which:String)->bool:
	check(not choice.is_empty(),kind+" "+which+" actual native choice")
	return not choice.is_empty()
func check_mode()->bool:
	check(rig.mode=="drag","native graphical input accepted")
	return rig.mode=="drag"
func on_manual_focus_out()->void:
	interactive_has_focus=false;pointer_down=false
	if is_instance_valid(rig) and rig.mode=="drag":rig.cancel_or_release(true)
	prev_wall=wall()
	update_visual()
func on_manual_focus_in()->void:
	interactive_has_focus=true;prev_wall=wall()
func wire_manual_focus()->void:
	if not root.focus_exited.is_connected(on_manual_focus_out):root.focus_exited.connect(on_manual_focus_out)
	if not root.focus_entered.is_connected(on_manual_focus_in):root.focus_entered.connect(on_manual_focus_in)
func advance_manual_delta(dt:float)->void:
	if not interactive_has_focus:return
	if dt>.5:
		# An actual long OS suspension isn't a valid drag segment. Safely
		# return it without committing; restart the clock next process frame.
		pointer_down=false
		if rig.mode=="drag":rig.cancel_or_release(true)
		update_visual();return
	advance_elapsed(dt);update_visual()
func interactive_loop()->void:
	spawn("black",true,false);wire_manual_focus();prev_wall=wall()
	while true:
		await process_frame
		var now:=wall();var dt:=now-prev_wall;prev_wall=now
		advance_manual_delta(dt)
func run()->void:
	var run_id:=opt("--run-id=","first")
	active_timing=opt("--timing=","flow")
	if active_timing not in ["flow","snap"]:check(false,"Unknown selected profile (use flow or snap)");quit(2);return
	for c in run_id:
		if not "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-".contains(c):check(false,"Invalid run id");quit(2);return
	proof=OS.get_cmdline_user_args().has("--captures")
	automated=proof or OS.get_cmdline_user_args().has("--verify")
	headless=DisplayServer.get_name()=="headless"
	side_witness=proof and OS.get_cmdline_user_args().has("--side-witness")
	root.title=neutral_title
	if proof and headless:check(false,"Actual GPU required, no fake output");quit(2);return
	root_dir="res://proof/"+run_id
	if automated and DirAccess.dir_exists_absolute(ProjectSettings.globalize_path(root_dir)):check(false,"Use new run id");quit(2);return
	init_scene()
	prev_wall=wall()
	if not automated:
		await interactive_loop();return
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(root_dir))
	if proof:
		var only:=opt("--cat=","both")
		var taskset:=opt("--routes=","all")
		if taskset not in ["all","two-landings","head-hold","first-cat"]:check(false,"Unknown route preset");quit(2);return
		for kind in ["black","tabby"]:
			if only!="both" and only!=kind:continue
			if taskset=="first-cat":
				for which in ["head","tail"]:
					for soft in [false,true]:await proof_route(kind,which,soft,false,which=="head")
				continue
			if taskset=="two-landings":
				for soft in [false,true]:await proof_route(kind,"tail",soft,false,false)
				continue
			if taskset=="head-hold":
				for soft in [false,true]:await proof_route(kind,"head",soft,false,true)
				continue
			for which in ["head","tail"]:
				for soft in [false,true]:
					await proof_route(kind,which,soft,false,which=="head")
			await proof_route(kind,"tail",true,true,false)
			await proof_route(kind,"head",false,false,false,true)
			await proof_route(kind,"head",true,false,false,true)
	else:
		var only_verify:=opt("--cat=","both")
		for kind in ["black","tabby"]:
			if only_verify!="both" and only_verify!=kind:continue
			for which in ["head","tail"]:
				for soft in [false,true]:verify_route(kind,which,soft,false,which=="head")
			verify_route(kind,"tail",true,true,false)
			verify_route(kind,"head",false,false,false,true)
			verify_route(kind,"head",true,false,false,true)
	var report={"engine":Engine.get_version_info().string,"adapter":RenderingServer.get_video_adapter_name(),
		"backend":DisplayServer.get_name(),"method":RenderingServer.get_current_rendering_method(),
		"captured_real_gpu":proof,"native_runtime_source_at_process_start":running_source_hashes.duplicate(true),"timing_profile":active_timing,"tests":checks,"errors":errors,"input_events":input_events,
		"routes":traces,"scope":"Real R03 source mesh. Old fixed placement logic. Generated input events. Not full five-cat gameplay or human acceptance. No sound."}
	var f:=FileAccess.open(root_dir+"/summary.json",FileAccess.WRITE)
	if f:f.store_string(JSON.stringify(report," "));f.close()
	print("R7_PROTOTYPE_RESULT ",JSON.stringify({"errors":errors,"tests":checks,"routes":traces.size(),"input_events":input_events,"gpu":proof}))
	quit(0 if errors.is_empty() else 2)
