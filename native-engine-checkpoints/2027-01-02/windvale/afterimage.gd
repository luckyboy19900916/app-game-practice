extends Node3D
# Per-branch best time. Each trace has one longitudinal sample per metre.
var road
var records:={}
var ghost
var paint=StandardMaterial3D.new()
var active:=true
var comparison:=0.
var valid:=false
var was_best:=false
var branch:=0
var mark:=0
var prev:=0.
var materialized:=false

func init(r):
	road=r
	for a in [-1,1]:
		var name_id="user://halorun_%d.json"%a
		if not FileAccess.file_exists(name_id):continue
		var raw=JSON.parse_string(FileAccess.get_file_as_string(name_id))
		if typeof(raw)!=TYPE_ARRAY or raw.size()!=681:continue
		var validated:=true
		var last:=-1.
		for s in raw:
			if typeof(s)!=TYPE_ARRAY or s.size()!=5:
				validated=false
				break
			for x in s:
				if typeof(x) not in [TYPE_INT,TYPE_FLOAT] or not is_finite(x):validated=false
			if not validated or s[0]<=last or absf(s[1])>2.21 or absf(s[2])>5.16:
				validated=false
				break
			last=s[0]
		if validated:records[a]=raw
	paint.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	paint.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
	paint.albedo_color=Color("#73f8ec58")
	paint.cull_mode=BaseMaterial3D.CULL_BACK
	if not records.is_empty():spawn()

func tint(n:Node):
	if n is GeometryInstance3D:
		n.material_override=paint
		n.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		n.layers=4
	for child in n.get_children():tint(child)

func spawn():
	if ghost:return
	ghost=preload("res://cycle.gd").new()
	add_child(ghost)
	ghost.setup()
	tint(ghost)
	ghost.visible=false

func best(a:int)->float:
	if not a:
		if best(1)==0.:return best(-1)
		if best(-1)==0.:return best(1)
		return minf(best(-1),best(1))
	if a in records:return records[a].back()[0]
	return 0.

func reset():
	mark=0
	was_best=false
	branch=0
	prev=0.
	valid=false
	comparison=0.
	if ghost:ghost.visible=false

func record(g,save:bool):
	prev=best(g.arm)
	was_best=prev==0. or g.time<prev
	if g.arm==0 or not was_best or not save:return
	if g.trace.size()!=681:
		push_warning("Trace truncated, skipping personal best")
		was_best=false
		return
	var file=FileAccess.open("user://halorun_%d.json"%g.arm,FileAccess.WRITE)
	if file:
		file.store_string(JSON.stringify(g.trace))
		file.close()
	records[g.arm]=g.trace.duplicate(true)
	spawn()
	print("New personal best | arm ",g.arm," t ",g.time," samples ",g.trace.size())

func ride(dt,g):
	valid=false
	if ghost:ghost.visible=false
	if records.is_empty() or g.mode!=1:return
	var aim:=int(g.arm)
	if aim==0:aim=-1 if best(-1)==best(0) else 1
	if aim not in records:return
	if aim!=branch:
		branch=aim
		mark=0
	var trace=records[aim]
	var row:=clampi(floori(g.s),0,679)
	valid=true
	comparison=g.time-lerpf(trace[row][0],trace[row+1][0],g.s-row)
	if not active or not ghost or g.time>=trace.back()[0]:return
	while mark<679 and trace[mark+1][0]<g.time:mark+=1
	var a=trace[mark]
	var b=trace[mark+1]
	var t:=clampf((g.time-a[0])/maxf(.001,b[0]-a[0]),0.,1.)
	var s:=mark+t
	var lane:=lerpf(a[1],b[1],t)
	var gap=s-g.s
	if gap<.95 or gap>62. or (g.arm==0 and s>road.SPLIT+1.):return
	var d=road.forward(s,lane,aim)
	var yaw:=lerp_angle(a[3],b[3],t)
	var direct=Vector3(sin(yaw),d.y,-cos(yaw)).normalized()
	ghost.position=road.point(s,lane,aim)+Vector3.UP*(.012+lerpf(a[2],b[2],t))
	ghost.basis=Basis.looking_at(direct,Vector3.UP).rotated(direct,lerpf(a[4],b[4],t))
	ghost.pedal(dt,s,s*.98,0.,.88,0.)
	ghost.visible=true
	materialized=true
