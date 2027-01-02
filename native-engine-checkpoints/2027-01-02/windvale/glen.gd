extends Node3D
# Weathered shelves flank the split road. On the high bank, springs tumble into the central inlet.
const U=Vector3.UP
const X=Vector3.RIGHT
const Z=Vector3.BACK
var path
var stone:=ShaderMaterial.new()
var flow:=ShaderMaterial.new()
var rng:=RandomNumberGenerator.new()
var geo:=SurfaceTool.new()
var wet:=SurfaceTool.new()
var crest:=MultiMeshInstance3D.new()
var drops:=[]
var ledges:=0

func rnd(a,b):return rng.randf_range(a,b)
func face(a,b,c,normal:Vector3,shade):
	var flat:Vector3=(b-a).cross(c-a).normalized()
	if flat.dot(normal)<0.:flat=-flat
	var n=normal.normalized().lerp(flat,.62).normalized()
	geo.set_color(shade)
	geo.set_normal(n)
	for p in [a,b,c]:geo.add_vertex(p)

func block(at:Vector3,r:float,h:float,tilt:float):
	var count=11
	var a=rnd(0.,TAU)
	var skew=Vector3(rnd(-.19,.19),0,rnd(-.17,.17))*r
	var last:=[]
	var top=at+skew+U*h
	var hue=Color(1.,.924,.91).lerp(Color(.718,.851,.974),rnd(.0,.93))
	var depth=rnd(.64,1.16)
	var jitter=[]
	for j in count:jitter.append(rnd(.86,1.13))
	for k in 6:
		var row=[]
		var level=[-.15,.24,.59,.778,.94,1.][k]
		var width=[.96,1.08,.982,1.01,.79,.43][k]
		for j in count:
			var t=a+j*TAU/count+rnd(-.091,.091)
			var d=Vector3(sin(t),0,depth*cos(t))
			var dz=tilt*d.z+minf(h*.122,r*.088)*rnd(-1.,1.)
			var p=at+skew*level+U*(h*level+dz)+d*(r*jitter[j]*width*rnd(.9,1.12))
			row.append(p)
		if k:
			var center=at+skew*level+U*h*level
			for j in count:
				var p=row[j]
				var q=row[(j+1)%count]
				var prev=last[j]
				var n=(p+q)*.5-center+U*[.0,-.04,.06,.0,.38,.73][k]*r
				var shade=hue*(.48+level*.42+rnd(.0,.084))
				face(p,q,prev,n,shade)
				face(prev,q,last[(j+1)%count],n,shade*.94)
				if k==5:face(p,q,top,U,hue)
		last=row
	ledges+=1

func patch(p:Vector3,uv:Vector2,tag:Color):
	wet.set_uv(uv)
	wet.set_color(tag)
	wet.set_normal(U)
	wet.add_vertex(p)
func ribbon(station:float,width:float,tag:float):
	var start=path.bank(station,-path.widening(station)+3.39)
	var level=start.y+.09
	var x0=start.x+.02
	var finish=x0+8.33
	var foot=Vector3(finish,.55,-station)
	var shade=Color(.0,.0,tag)
	var prev=[]
	var k=0
	while k<=22:
		var t=k/22.
		var line=[]
		for i in 17:
			var u=i/16.
			var l=(u-.5)*width
			var s=station+l*(.81+.59*t)
			var slide=sin(17.*u+tag*4.)*.149+sin(39.*u+tag)*.044
			var x=x0+.59*l+8.33*t+slide*t
			var y=lerpf(level,.312,t*t)+.11*sin(t*PI)-.086*l
			var ground=path.bank(s,x-path.center_x(s))
			y=maxf(y,ground.y+.13)
			var p=Vector3(x,y+slide*.29+.36*sin(t*PI)*l*.04,-s)
			line.append(p)
			if k and i:
				var du=1./16.
				var dt=1./22.
				patch(prev[i-1],Vector2(u-du,t-dt),shade)
				patch(prev[i],Vector2(u,t-dt),shade)
				patch(p,Vector2(u,t),shade)
				patch(line[i-1],Vector2(u-du,t),shade)
				patch(prev[i-1],Vector2(u-du,t-dt),shade)
				patch(p,Vector2(u,t),shade)
		prev=line
		k+=1
	# Broken arcs of foam and ballistic droplets use the same emitter.
	for i in 9:
		var u=Vector2(0,0)
		var loc=foot+Vector3(rnd(-1.,1.4),.014*i,rnd(-.66,.66)*width)
		var size=Vector3(rnd(.89,2.4),0,rnd(.78,1.77))
		var ink=Color(.89,.0,rnd(.0,1.))
		for v in [u,Vector2.RIGHT,Vector2.ONE,u,Vector2.ONE,Vector2.DOWN]:
			patch(loc+Vector3(v.x*2.-1.,0.,v.y*2.-1.)*size,v,ink)
	for i in 82:
		var loc=foot+Vector3(rnd(-.54,.42),.034,rnd(-.54,.54)*width)
		drops.append([loc,Vector3(rnd(-.56,2.76),rnd(1.4,4.65),rnd(-1.6,1.6)),rnd(.0,1.),rnd(.023,.109)])

func build(road,grain):
	path=road
	rng.seed=358413
	stone.shader=preload("res://shale.gdshader")
	stone.set_shader_parameter("grit",grain)
	flow.shader=preload("res://spray21.gdshader")
	flow.set_shader_parameter("grit",grain)
	geo.begin(Mesh.PRIMITIVE_TRIANGLES)
	wet.begin(Mesh.PRIMITIVE_TRIANGLES)
	for sign_x in [-1.,1.]:
		for i in range(275,380):
			var s=i+rnd(-.46,.46)
			var width=road.widening(s)
			var head=sign_x<0 and (absf(s-326.)<4.2 or absf(s-337.)<2.45)
			if width<5.17:continue
			for k in 3:
				var d=rnd(3.38,4.68) if k==0 else (rnd(4.74,6.41) if k==1 else rnd(6.74,9.61))
				if d>width-.22:continue
				var p=road.bank(s,sign_x*(width-d))
				var r=minf(d-2.97,rnd(.61,1.55))
				if head:continue
				var h=maxf(p.y+.34,.74)+r*rnd(.09,.71)
				block(Vector3(p.x,-.21,p.z),r,h,.164*r)
				for j in 3:
					var small=p+Vector3(rnd(-.71,.71),-.31,rnd(-.73,.73))*r
					if small.y<.07:small.y=.21
					var w=r*rnd(.17,.57)
					block(small,w,w*rnd(.63,1.06),.211*w)
	for spans in [Vector3(325.,4.79,.1),Vector3(328.3,2.77,.63),Vector3(337.,3.67,.93)]:
		ribbon(spans.x,spans.y,spans.z)
	var solid=MeshInstance3D.new()
	geo.index()
	solid.mesh=geo.commit()
	solid.material_override=stone
	add_child(solid)
	var falls=MeshInstance3D.new()
	wet.index()
	falls.mesh=wet.commit()
	falls.material_override=flow
	falls.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(falls)
	var foam=MultiMesh.new()
	var grain_mesh=SphereMesh.new()
	grain_mesh.radius=.57
	grain_mesh.height=1.14
	grain_mesh.radial_segments=5
	grain_mesh.rings=2
	foam.mesh=grain_mesh
	foam.transform_format=MultiMesh.TRANSFORM_3D
	foam.instance_count=drops.size()
	crest.multimesh=foam
	var pearl=StandardMaterial3D.new()
	pearl.albedo_color=Color("#cef5f6")
	pearl.roughness=.28
	crest.material_override=pearl
	crest.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(crest)
	visible=false

func pulse(t:float,s:float,dusk:float):
	visible=s>136. and s<416.
	if not visible:return
	flow.set_shader_parameter("clock",t)
	flow.set_shader_parameter("dusk",dusk)
	for j in drops.size():
		var o=drops[j]
		var span=2.*o[1].y/9.81
		var age=fmod(t+o[2],span)
		var size=o[3]*sin(PI*age/span)
		crest.multimesh.set_instance_transform(j,Transform3D(Basis.from_scale(Vector3(.94,1.36,.91)*size),o[0]+o[1]*age-U*4.905*age*age))
