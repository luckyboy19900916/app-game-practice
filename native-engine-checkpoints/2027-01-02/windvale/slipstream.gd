extends Node3D
# Baked Color gradients soften the two tire contact patches. Leaves drift in
# world space and gain an outward velocity when the bicycle passes them.
var path
var puffs:Array=[]
var leaves:Array=[]
var sparks:Array=[]
var spot:=Node3D.new()
var rng:=RandomNumberGenerator.new()
var age:=0.
var spawn:=0.
var ptr:=0
var sign_flip:=1.
var material_cache={}
var square:=PlaneMesh.new()
var soft=GradientTexture2D.new()

func material(tint:String,alpha:float,contact:bool=false):
	var key=tint+str(alpha)
	if material_cache.has(key):return material_cache[key]
	var m=StandardMaterial3D.new()
	m.albedo_color=Color(tint)
	m.albedo_color.a=alpha
	m.cull_mode=BaseMaterial3D.CULL_DISABLED
	m.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	if alpha<1.:
		m.albedo_texture=soft
		m.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
		if not contact:m.billboard_mode=BaseMaterial3D.BILLBOARD_ENABLED
	material_cache[key]=m
	return m

func build(track):
	path=track
	add_child(spot)
	rng.seed=8735
	soft.fill=GradientTexture2D.FILL_RADIAL
	soft.fill_from=Vector2(.5,.5)
	soft.fill_to=Vector2(.5,0)
	soft.gradient=Gradient.new()
	soft.gradient.colors=PackedColorArray([Color.WHITE,Color(1.,1.,1.,.24),Color(1.,1.,1.,0.)])
	soft.gradient.offsets=PackedFloat32Array([0.,.52,1.])
	soft.width=64
	soft.height=64
	for z in [-.46,.46,0.]:
		var n=MeshInstance3D.new()
		spot.add_child(n)
		n.mesh=square
		n.layers=4
		n.position=Vector3(0,.016,z)
		n.material_override=material("#2a170f",.42 if z!=0. else .26,true)
		n.scale=Vector3(.106,1.,.24) if z!=0. else Vector3(.407,1.,.87)
		n.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var plane=QuadMesh.new()
	for i in 36:
		var n=MeshInstance3D.new()
		add_child(n)
		n.mesh=plane
		n.layers=4
		n.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		n.material_override=material("#f7d898",.182 if i%2 else .099)
		n.visible=false
		puffs.append({"n":n,"age":0.,"speed":Vector3.ZERO})
	var st=SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for side in [-1.,1.]:
		var mid=Vector3(.027*side,.017,.002)
		for p in [Vector3(0,0,-.07),mid,Vector3.ZERO,Vector3.ZERO,mid,Vector3(0,.005,.062)]:st.add_vertex(p)
	var mesh=st.commit()
	for i in 96:
		var n=MeshInstance3D.new()
		n.mesh=mesh
		n.layers=4
		n.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		n.material_override=material(["#ffd34d","#ed7e19","#ad4217","#d7c936","#fff0b6"][i%5],1.)
		add_child(n)
		var o={"n":n,"seed":rng.randf()*TAU,"speed":Vector3.ZERO,"sc":rng.randf_range(.63,1.28)}
		leaves.append(o)
		plant(o,rng.randf_range(-5.,43.))
func plant(o,at):
	at=clampf(at,-12.,318.)
	var x:=rng.randf_range(-5.,5.)
	o.n.position=path.point(at,x)+Vector3.UP*rng.randf_range(1.2,6.7)
	o.speed=Vector3(rng.randf_range(.31,.94),rng.randf_range(-.93,-.54),-.43)
	o.n.scale=Vector3.ONE*o.sc

func ride(dt:float,g,parent):
	var p:Vector3=parent.position
	age+=dt
	spot.position=p-Vector3.UP*.012
	spot.basis=Basis.looking_at(g.forward(),Vector3.UP)
	spot.rotate_object_local(Vector3.BACK,sin((g.s-6.)*.073)*.033)
	if g.mode==1 and g.speed>4. and (g.s<139. or g.s>179.):
		spawn+=dt*g.speed
		if spawn>.33:
			spawn-=.33
			var cloud=puffs[ptr]
			ptr=(ptr+1)%puffs.size()
			cloud.age=.01
			cloud.n.visible=true
			cloud.n.position=p-g.forward()*.52+Vector3.UP*.082
			cloud.speed=Vector3(rng.randf_range(-.74,.74),rng.randf_range(.24,.54),.65)
	for o in puffs:
		if not o.n.visible:continue
		o.age+=dt
		o.n.position+=o.speed*dt
		o.n.scale=Vector3.ONE*(.051+.48*sin(o.age*4.9))
		if o.age>.6:o.n.visible=false
	for o in leaves:
		var n:Node3D=o.n
		if -n.position.z<g.s-9. or -n.position.z>g.s+58.:
			plant(o,g.s+rng.randf_range(26.,43.))
		var delta:Vector3=n.position-p
		if g.speed>3. and delta.length_squared()<1.7:
			o.speed.y+=dt*4.
			o.speed.x+=signf(delta.x)*dt*4.
		n.position+=dt*(o.speed+Vector3(.59*sin(age*2.31+o.seed),.24*sin(age*1.71+o.seed),.26*cos(age+o.seed)))
		n.rotation=Vector3(age*2.12+o.seed,age*1.71+o.seed,age*3.42+o.seed)
		var s:float=-n.position.z
		if n.position.y<path.deck(s)+.096:plant(o,g.s+rng.randf_range(.55,39.))
		n.visible=delta.length_squared()>1.3 and n.position.distance_squared_to(get_viewport().get_camera_3d().position)>1.35
