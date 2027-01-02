extends Node3D
const Body=preload("res://cloud_ray.gd")
const PathState=preload("res://shoal_race.gd")
const UP=Vector3.UP
const A=Color("#fff4c6")
const B=Color("#61f9ff")
const C=Color("#ffd03f")
var manta:MeshInstance3D
var school=[]
var aura:=ImmediateMesh.new()
var glow:=MeshInstance3D.new()
var road
var clock=0.
var pool
var debug_frames=0
var count=0
var zoom=.0
var flight=false
var fade=.0
var visible_babies=0
var lead_on:=false
var target_pos:=Vector3.ZERO
var heading:=Vector3.ZERO
var line_side:=Vector3.RIGHT
var seeded=false
var crest=Vector3.ZERO
var leader_t:float=0.
var active
var running_time=.0
var engine_flag=0

func build(track):
	road=track
	var material=ShaderMaterial.new()
	material.shader=load("res://ray24.gdshader")
	manta=MeshInstance3D.new()
	manta.mesh=Body.new().make(true)
	manta.material_override=material
	manta.name="长夜领航"
	add_child(manta)
	var small=Body.new().make(false)
	for i in 15:
		var ray=MeshInstance3D.new()
		ray.mesh=small
		ray.name="Cloud_%02d"%(i+1)
		ray.material_override=material
		add_child(ray)
		ray.set_instance_shader_parameter("hatch",1.)
		ray.set_instance_shader_parameter("token",.0 if PathState.LEVELS[i] else 1.)
		school.append(ray)
	add_child(glow)
	glow.mesh=aura
	glow.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var m=StandardMaterial3D.new()
	m.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
	m.vertex_color_use_as_albedo=true
	m.vertex_color_is_srgb=true
	m.cull_mode=BaseMaterial3D.CULL_DISABLED
	glow.material_override=m
	glow.layers=4

func set_pose(node:Node3D,pos:Vector3,tangent:Vector3,roll:float,radius:float):
	node.position=pos
	var front=tangent.normalized()
	node.basis=Basis.looking_at(front,UP).rotated(front,roll).scaled(Vector3.ONE*radius)

func vert(p:Vector3,col:Color):
	aura.surface_set_color(col)
	aura.surface_add_vertex(p)
func diamond(p:Vector3,x:Vector3,y:Vector3,col:Color):
	vert(p+x,col)
	vert(p+y,col)
	vert(p-x,col)
	vert(p-x,col)
	vert(p-y,col)
	vert(p+x,col)

func ripple(p:Vector3,r:Vector3,f:Vector3,t:float,kind:bool,active_ray:bool):
	var col=Color("#ffa12c") if kind else Color("#28e5ff")
	for i in 25:
		var u=i*2.4+t*.75
		var k=sin(i*8.812+t*3.6)
		var q=p+r*cos(u)*(1.17+.28*k)+UP*sin(u)*(.86+.26*k)+f*(.27*sin(u*3.)-.25)
		var scale_k=(.066+.025*k)*(1.04 if active_ray else .5)
		diamond(q,r*scale_k*.58,UP*scale_k*1.39,A if i%2 else col)
	if not active_ray:return
	for side in [-1.,1.]:
		for step in 3:
			var s=float(step)*.08
			var pt=p+r*(1.24+s)*side+UP*(.06*sin(t*4.)+.03)
			var tint=col
			tint.a=1.-step*.28
			diamond(pt,r*.066,UP*.17,tint)
	# A physical string of bright flecks trails into the near side of the target.
	for j in 17:
		var h=fposmod(j*.5-t*4.,8.5)
		var k=(1.-h/8.5)
		var q=p-f*h+r*(sin(h*1.2+t*.32)*.28)+UP*(.106*cos(h*1.2+t*.82)-.30)
		var tint=col
		tint.a=k
		diamond(q,r*.041*k,UP*.064*k+f*.17,tint)

func target(g,i:int,arm:int)->Vector3:
	return road.point(g.entry(i),g.guide(i),arm)+UP*(g.target_y(i)+1.03)

func leader(g,t:float,dt:float,cut:bool):
	var sh=road.forward(g.s)
	var lateral=sh.cross(UP).normalized()
	var p=road.point(g.s,g.lane)
	var lifted=smoothstep(0.,1.51,g.time)
	var home:Vector3=p+sh*4.58-lateral*3.28+UP*(2.31+.186*sin(1.57*t))
	var home_dir=(-sh*.65+lateral*.75-UP*.265).normalized()
	var home_turn=.164*sin(1.48*t+.83)-.391
	var dest=home
	var fwd=home_dir
	var bank=home_turn
	var scale_ray=2.39
	if g.mode==2:
		var v=smoothstep(.06,2.29,g.finish_timer)
		dest=p+sh*(6.62-2.89*v)+lateral*(-4.+2.64*v)+UP*(2.26+.22*sin(t*2.1))
		fwd=(-sh*.69+lateral*.81+UP*.033).normalized()
		bank=.18*sin(t*1.64)-.156
	elif g.mode==1:
		var slide=sin(.102*g.s+.313*t+.75)
		var arc=6.35*slide+1.18
		var beyond=clampf(g.s+15.6+3.4*sin(.46*t),0.,701.)
		var branch=1 if g.arm==1 else -1
		if g.arm==0 and g.s<253.:branch=1 if g.lane>0. else -1
		var altitude=5.24+1.38*sin(t*.916)+.48*cos(t*.31)+g.height*.76
		var away=road.point(beyond,arc,branch)+UP*altitude
		var inside=road.bank(beyond,away.x-road.center_x(beyond)).y
		away.y=maxf(inside+3.08,away.y)
		var sweep=road.forward(beyond,.0,branch)
		var next_dir=(sweep+lateral*(.718*cos(.102*g.s+.313*t+.75))+UP*(.126*cos(t*.916))).normalized()
		dest=home.lerp(away,lifted)
		fwd=home_dir.slerp(next_dir,lifted)
		if fwd.length()<.18:fwd=sh
		bank=lerpf(home_turn,-.42*slide+.081*sin(t*2.05),lifted)
		scale_ray=lerpf(2.39,3.38,lifted)
	if cut or not seeded:
		heading=fwd.normalized()
		crest=dest
	else:
		heading=heading.slerp(fwd.normalized(),1.-exp(-dt*6.35)).normalized()
		crest=crest.lerp(dest,1.-exp(-dt*10.35))
	seeded=true
	manta.set_instance_shader_parameter("flip_time",t*2.31+.84)
	set_pose(manta,crest,heading,bank,scale_ray)

func update(g,t:float,dt:float,eye:Camera3D):
	var cut=active!=g
	active=g
	leader(g,t,dt,cut)
	aura.clear_surfaces()
	var writing=false
	visible_babies=0
	var acc=0
	var arm=g.arm if g.arm else (1 if g.lane>0. else -1)
	var forward=road.forward(g.s)
	var side=forward.cross(UP).normalized()
	var center=road.point(g.s,g.lane)+UP*g.height
	for i in 15:
		var child=school[i]
		var phase=t*3.24+i*1.619
		var direction=forward
		var anchor=Vector3.ZERO
		var bank=.16*sin(phase*.64)
		var small=.0
		var dt_since=g.time-g.encounters[i].time if i<g.encounters.size() else .0
		var saved=g.marks[i]>0
		child.visible=false
		if g.mode==0:
			if i>1:continue
			anchor=manta.position+side*(1.36+i*1.31)+UP*(.63*cos(phase*.47)-.7)+forward*(.9+.35*i)
			direction=(-forward+side*.21).normalized()
			small=.57
		elif saved:
			var rank=g.hit-acc-1
			acc+=1
			var sgn=-1. if rank%2 else 1.
			var row=floori(rank/2.)
			if g.mode==2:
				var tm=g.finish_timer
				var group=1.74+.6*row
				var sway=sin(t*1.02+rank*.77)
				anchor=center+forward*(2.41+.94*row+cos(phase*.47)*.46)+side*sgn*(group+.32*sway)
				anchor.y+=1.31+.44*row+.33*sin(phase*.64)+.61*smoothstep(1.,3.,tm)
				direction=(-forward+side*.35*sgn).normalized()
				small=.57
			else:
				if rank>=4:continue
				var u=smoothstep(.0,.81,dt_since)
				var companion=center+side*(2.50+.69*row+.31*cos(.67*t+rank))*sgn+forward*(2.16+2.34*row+.51*cos(.69*t+rank*29.))
				companion.y+=1.36+row*.62+.27*sin(phase*.69)
				anchor=(center+UP*1.13).lerp(companion,u)+UP*(sin(PI*u)*1.08)
				direction=(forward+side*(.13*sin(phase*.29)+sgn*.26*(1.-u))).normalized()
				small=lerpf(.88,.57,u)
				bank+=1.21*(1.-u)*sgn
		elif g.mode==1 and i>=g.index and g.entry(i)-g.s<59.:
			var d=g.entry(i)-g.s
			anchor=target(g,i,arm)
			anchor.y+=.155*sin(phase)+.28
			direction=(-road.forward(g.entry(i),g.guide(i),arm)-UP*.445+side*(.36 if g.guide(i)>0 else -.36)).normalized()
			small=1.085*(1.-smoothstep(45.,59.,d))
			bank=.25+.27*sin(phase*.45)
			if i==g.index:target_pos=anchor
			if not writing:
				aura.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
				writing=true
			ripple(anchor,direction.cross(UP).normalized(),-direction,t,g.LEVELS[i]==1,i==g.index)
		else:continue
		if small<.003:continue
		child.visible=true
		visible_babies+=1
		child.set_instance_shader_parameter("flip_time",phase)
		child.set_instance_shader_parameter("rescued",1.-smoothstep(.0,.73,dt_since) if saved else .0)
		set_pose(child,anchor,direction,bank,small)
	if writing:aura.surface_end()
