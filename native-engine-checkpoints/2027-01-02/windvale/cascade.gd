extends Node3D
# Positions are spillway lips. Time parametrizes ballistic segments so texture
# streaks accelerate as the curtain falls.
var tiers=[
	[Vector3(-5.55,28.49,-78.85),Vector3(-5.44,15.26,-74.79),4.22,6.21],
	[Vector3(-5.48,15.26,-73.64),Vector3(-4.65,6.78,-70.26),5.45,7.14],
	[Vector3(-4.62,6.78,-69.11),Vector3(-4.41,-.08,-65.89),6.42,8.88]
]
var rng=RandomNumberGenerator.new()
var spray=[]

func surface(mesh,shader_name):
	var node=MeshInstance3D.new()
	add_child(node)
	node.mesh=mesh
	var mat=ShaderMaterial.new()
	mat.shader=Shader.new()
	mat.shader.code=FileAccess.get_file_as_string("res://"+shader_name+".gdshader")
	node.material_override=mat
	node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return node

func spill(start,finish,width,end_width):
	var mesh=ImmediateMesh.new()
	mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in range(-4,26):
		for j in 29:
			for p in [Vector2.ZERO,Vector2.RIGHT,Vector2.DOWN,Vector2.DOWN,Vector2.RIGHT,Vector2.ONE]:
				var t=(i+p.y)/26.
				var u=(j+p.x)/29.
				var center=start.lerp(finish,t)
				center.y=lerpf(start.y,finish.y,pow(maxf(0.,t),2.))
				if t<0.:center.z+=t*9.
				center.x+=(u-.5)*lerpf(width,end_width,t)
				if width>1.:center.z+=.15*sin(u*12.+start.x)+.05*sin(u*36.)+.15*(.5-abs(u-.5))
				mesh.surface_set_uv(Vector2(u,t))
				mesh.surface_add_vertex(center)
	mesh.surface_end()
	var flow=surface(mesh,"fall")
	flow.material_override.set_shader_parameter("duration",sqrt(2.*(start.y-finish.y)/9.81))
	flow.material_override.set_shader_parameter("phase",start.y)
	if width<1.:return
	if finish.y>0.:
		var pan=PlaneMesh.new()
		pan.size=Vector2(end_width+1.2,4.)
		var pool=surface(pan,"basin")
		pool.position=finish-Vector3(0,.04,.78)
	for i in 14:
		var q=QuadMesh.new()
		q.size=Vector2(rng.randf_range(1.9,4.6),rng.randf_range(1.4,3.8))
		var item=surface(q,"mist")
		item.position=finish+Vector3(rng.randf_range(-.5,.5)*end_width,.48,rng.randf_range(.21,1.4))
		item.material_override.set_shader_parameter("phase",i*2.46+start.y)
		item.layers=2
		spray.append(item)

func _ready():
	rng.seed=183
	for a in tiers:
		spill(a[0],a[1],a[2],a[3])
		for side in [-1.,1.]:
			var start=a[0]+Vector3(side*a[2]*.46,-.05,.17)
			var impact=a[1]+Vector3(side*a[3]*(.485+.024*sin(a[0].y+side)),0.,.23)
			spill(start,impact,.46,.68)
			if side*cos(a[0].y)>0.:spill(start+Vector3(0,0,.11),impact+Vector3(-side*.58,0.,.22),.24,.39)
