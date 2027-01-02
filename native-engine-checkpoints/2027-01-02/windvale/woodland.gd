extends Node3D
# Deterministic spruce, larch and rock groups. Vertex colours carry occlusion
# from the tier above; each instance contributes its own seasonal tint.
var rng:=RandomNumberGenerator.new()
var stands:={}
var stone:={}
var tree_mesh:=[]
var talus_mesh:=[]
var material=StandardMaterial3D.new()
const LO=Color("#084743")
const HI=Color("#628033")
const LARCH=Color("#c78c31")

func prepare():
	rng.seed=2911741
	material.vertex_color_use_as_albedo=true
	material.vertex_color_is_srgb=true
	material.roughness=1.
	material.cull_mode=BaseMaterial3D.CULL_DISABLED
	for j in range(5):tree_mesh.append(make_tree(j))
	for j in range(3):talus_mesh.append(make_rock(j))

func make_tree(j:int):
	var trunk:=SurfaceTool.new()
	trunk.begin(Mesh.PRIMITIVE_TRIANGLES)
	var levels:=6 if j==0 else 5
	var spoke:=14 if j<2 else 10
	var bias:=rng.randf_range(-.027,.027)
	for k in levels:
		var t:=float(k)/levels
		var a0:=rng.randf()*TAU
		var root:=Vector3(bias*t,t*.83-.12,0.)
		var tip:=Vector3(bias,1.0,0.) if k==levels-1 else (root+Vector3(0.,rng.randf_range(.36,.51),0.))
		var R:float=(.26-.17*t)*rng.randf_range(.86,1.06)
		var rim:=[]
		for i in spoke:
			var a:=a0+i*TAU/spoke
			var outer:bool=i%2==0
			var p:=Vector3(cos(a),0,sin(a))*R*rng.randf_range(.8,1.25)*(1. if outer else .46)
			p.y+=rng.randf_range(-.056,.027)+(.0 if outer else .096)
			rim.append(root+p)
		for i in spoke:
			var tone:=rng.randf_range(.76,.99)
			for p in [rim[i],rim[(i+1)%spoke],tip]:
				var v:float=clampf(tone*(.60+.45*p.y+(.16 if p!=tip else -.08)),.22,1.18)
				trunk.set_color(Color(v*.96,v,v*.90))
				trunk.add_vertex(p)
	trunk.generate_normals()
	return trunk.commit()

func make_rock(seed_id:int):
	var m:=SurfaceTool.new()
	m.begin(Mesh.PRIMITIVE_TRIANGLES)
	var lower:=[]
	var n:=7+seed_id
	for k in 3:
		var row:=[]
		for i in n:
			var a:=i*TAU/n
			var scale_x:=rng.randf_range(.84,1.13)*(1.-.155*k*k)
			row.append(Vector3(cos(a)*scale_x+.09*k,-.51+.6*k+rng.randf_range(-.13,.13),sin(a)*scale_x))
		for i in n:
			var h:float=rng.randf_range(.70,.99)
			if k>0:
				var i2:=(i+1)%n
				for p in [lower[i],lower[i2],row[i],row[i],lower[i2],row[i2]]:
					var w:float=(.71+.32*p.y)*h
					m.set_color(Color(w,w,w))
					m.add_vertex(p)
			if k==2:
				m.set_color(Color(h,h,h*.95))
				for p in [row[i],row[(i+1)%n],Vector3(.19,.81,0)]:m.add_vertex(p)
		lower=row
	m.generate_normals()
	return m.commit()

func queue_item(data:Dictionary,idx:int,loc:Vector3,size:Vector3,tone:Color):
	var key:=Vector2i(idx,floori(-loc.z/38.))
	var spin:=Basis(Vector3.UP,rng.randf_range(-PI,PI))
	if not data.has(key):data[key]=[]
	data[key].append([Transform3D(spin*Basis.from_scale(size),loc),tone])

func plant(p:Vector3):
	var wave:=.46+.34*sin(.082*p.z+.23*p.x)+.18*cos(.22*p.z)
	if p.y<1.5 or (wave<.22 and rng.randf()<.29):
		var rad:=rng.randf_range(.69,2.65)
		var shade:=Color("#73817b").lerp(Color("#ddbb88"),rng.randf())
		queue_item(stone,rng.randi_range(0,2),p+Vector3(-signf(p.x)*.39,0.,.0),Vector3(rad*.86,rad*rng.randf_range(.59,1.32),rad),shade)
	if rng.randf()>.53+.43*wave or p.y<.36:return
	var h:=rng.randf_range(3.32,7.98)*clampf(.69+wave*.58,.51,1.22)
	var wide:=h*rng.randf_range(.78,1.45)
	var loc:=p+Vector3(0.,-.24,0.)
	var color:=LO.lerp(HI,clampf(rng.randf_range(.15,.68)+.34*cos(.18*p.z+.33*p.x),0.,1.))
	if cos(.193*p.z+.09*p.x)+.54*wave>1.13 and rng.randf()>.30:
		color=HI.lerp(LARCH,rng.randf_range(.37,1.))
		wide*=.82
	queue_item(stands,rng.randi_range(0,4),loc,Vector3(wide,h,wide),color)
	if wave>.63 and rng.randf()>.52:
		queue_item(stands,rng.randi_range(0,4),loc+Vector3(.91,-.2,.78),Vector3(wide,h,wide)*.59,color.lightened(.05))

func finish():
	flush(stands,tree_mesh)
	flush(stone,talus_mesh)

func flush(data:Dictionary,meshes:Array):
	for key in data:
		var cells=data[key]
		var inst:=MultiMeshInstance3D.new()
		var field:=MultiMesh.new()
		field.transform_format=MultiMesh.TRANSFORM_3D
		field.use_colors=true
		field.mesh=meshes[key.x]
		field.instance_count=cells.size()
		for j in cells.size():
			field.set_instance_transform(j,cells[j][0])
			field.set_instance_color(j,cells[j][1])
		inst.multimesh=field
		inst.material_override=material
		inst.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(inst)
	data.clear()
