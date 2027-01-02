extends "res://starwheel.gd"
# Suspended astrolabes. Each ring has its own slim curved rim and counterweight.
const WIND=preload("res://updraft.gd")
const TEAL=Color("#108585")
const GILT=Color("#ffd253")
const DAWN=Color("#ffffca")
var hoops=[]
var wind_mat:=StandardMaterial3D.new()
var stream:=ImmediateMesh.new()
var jet:=MeshInstance3D.new()
var path_left:=[]
var path_right:=[]
var streak_time:=0.
var next_point:=0.
var foil_level:=0.
var pilot
var running

func ring_arc(a,b,r,w,z,shade):
	var aa=U.rotated(Z,a)
	var bb=U.rotated(Z,b)
	strip(aa*r+Z*z,bb*r+Z*z,bb*(r+w)+Z*z,aa*(r+w)+Z*z,shade)

func make_halo(inner:bool):
	begin()
	for i in 96:
		var a=i*TAU/96.
		var b=(i+1)*TAU/96.
		var d=U.rotated(Z,a)
		var e=U.rotated(Z,b)
		var v=X.rotated(Z,a)
		if inner:
			tube(d*1.84,e*1.84,.06,GOLD if i%12<3 or i%12>8 else GILT)
			tube(d*1.95,e*1.95,.035,INK)
			if i%12>1 and i%12<10:
				ring_arc(a,b,1.85,.085,.015,TEAL)
				ring_arc(a,b,1.883,.017,.042,DAWN)
			if i%12==0:
				var tip=d*2.22
				var mid=d*1.91+Z*.151
				var p=d*1.58
				for k in [-1.,1.]:
					var ear=d*1.92+v*.173*k
					triangle(mid,tip,ear,DAWN if k<0. else GILT)
					triangle(p,mid,ear,RED if k<0. else GOLD)
				tube(mid,mid+Z*.05,.082,INK)
				tube(mid+Z*.05,mid+Z*.085,.063,MINT)
		else:
			if i%24<20:
				ring_arc(a,b,1.629,.047,.05,DAWN if i%3==0 else GILT)
			if i%3==0:
				var p=Z*.026
				var h=1.486 if i%12==0 else 1.553
				triangle(d*h+p,d*1.619-v*.047+p,d*1.619+v*.047+p,DAWN)
	if inner:
		# Feathered enamel vanes carry the two directions of the wind vane.
		for q in [-1.,1.]:
			for i in 3:
				var f=2.06+.036*i
				var p=X*q*f+U*(.371-.31*i)
				var tip=p+X*q*(1.36-.26*i)+U*(.427-.048*i)
				var notch=p.lerp(tip,.76)-U*.214
				var root=p-U*.259
				var fold=p.lerp(notch,.48)+Z*.106
				triangle(p,fold,tip,DAWN)
				triangle(tip,fold,notch,GILT)
				triangle(fold,root,notch,TEAL)
				triangle(root,fold,p,MINT)
				tube(p,tip,.026,GILT)
				tube(notch,root,.019,INK)
	var part=make_part(self)
	var mesh=part.mesh
	part.queue_free()
	return mesh

func build(track,parent):
	super.build(track,parent)
	pilot=parent
	wind_mat.vertex_color_use_as_albedo=true
	wind_mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	wind_mat.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
	wind_mat.cull_mode=BaseMaterial3D.CULL_DISABLED
	jet.material_override=wind_mat
	jet.mesh=stream
	jet.layers=4
	jet.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(jet)
	var outer=make_halo(true)
	var inner=make_halo(false)
	var gild=material.duplicate()
	gild.metallic=.24
	gild.roughness=.38
	gild.emission=Color("#855015")
	var sun=gild.duplicate()
	sun.emission=Color("#ffb445")
	sun.emission_energy_multiplier=1.65
	for i in [2,6,9,11]:
		var s=road.GATES[i]+WIND.DIST
		for arm in ([-1,1] if s>road.SPLIT and s<road.JOIN else [0]):
			var hoop=MeshInstance3D.new()
			add_child(hoop)
			hoop.mesh=outer
			hoop.layers=4
			hoop.material_override=gild
			hoop.position=road.point(s,1.16*WIND.AIM[i],arm)+U*(WIND.ALT+1.)
			hoop.basis=Basis.looking_at(road.forward(s,0.,arm),U)
			hoop.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			var ticks=MeshInstance3D.new()
			ticks.mesh=inner
			ticks.layers=4
			ticks.material_override=sun
			ticks.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			hoop.add_child(ticks)
			hoops.append([hoop,ticks,s,arm,i,hoop.basis])
			hoop.visible=false

func trail(a:Array,at:Vector3,dir:Vector3,emit:bool,burning:bool,t:float):
	if emit:
		a.push_front([at,dir,t,burning])
	while a.size() and t-a.back()[2]>.435:a.pop_back()
	if a.size()<2:return
	for pass_i in 2:
		stream.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
		for item in a:
			var k=clampf((t-item[2])/.435,0.,1.)
			var w=(.095 if pass_i==0 else .022)*(1.-k*.78)
			var x=item[0]+U*k*k*.39
			var d=item[1]*w
			var c=Color("#ff9c26" if item[3] else "#2edacf") if pass_i==0 else Color("#fffbd4")
			c.a=(.42 if pass_i==0 else .96)*(1.-k)*(1.-k)
			stream.surface_set_color(c)
			stream.surface_add_vertex(x-d)
			stream.surface_set_color(c)
			stream.surface_add_vertex(x+d)
		stream.surface_end()

func update(t:float,dt:float,g):
	super.update(t,dt,g)
	var a=g.wind
	if running!=g:
		running=g
		path_left.clear()
		path_right.clear()
		foil_level=0.
		next_point=0.
	var passed=a.stage==WIND.THROUGH
	for item in hoops:
		var rim=item[0]
		var remaining=item[2]-g.s
		rim.visible=not ("encounters" in g) and remaining> -5.9 and remaining<61. and (not item[3] or g.arm==item[3]) and g.mode==1
		if not rim.visible:continue
		var hit=passed and item[4]==a.wheel
		var grow=1.+(.46*smoothstep(.0,.36,g.time-a.crossed_at) if hit else 0.)
		rim.scale=Vector3.ONE*(1.-smoothstep(47.,61.,remaining))*grow
		item[1].rotation.z=-t*1.06-2.4*clampf((11.-remaining)/11.,0.,1.)
	var flying=a.stage in [WIND.RISING,WIND.THROUGH,WIND.DIVING]
	if "encounters" in g:flying=g.height>.95
	foil_level=lerpf(foil_level,1. if flying else 0.,1.-exp(-dt*10.))
	for item in foil:
		if item[0].visible:
			item[0].scale.x*=1.+.155*foil_level
			item[0].rotation.z+=item[1]*foil_level*(.112+.063*sin(t*5.6))
	stream.clear_surfaces()
	streak_time+=dt
	var sample_now=streak_time>=next_point
	var prop=a.power>.1 and g.mode==1
	if sample_now:next_point=streak_time+.0077
	for i in 2:
		var k=foil[i][1]
		var tip:Vector3=foil[i][0].global_transform*Vector3(1.47*k,.363,.12)
		if not flying:tip=pilot.global_transform*Vector3(.29*k,.36,.52)
		var across=pilot.basis.y*.87+pilot.basis.x*(.52*k)
		trail(path_left if i==0 else path_right,tip,across,sample_now and (flying and g.height>1. or prop and g.height<.13),prop or passed or a.stage==WIND.DIVING,streak_time)
