extends Node3D
# Clumps are built once. Wind bends the entire stalk including leaf blades,
# seed heads and the tiny individual flowers, without moving the root.
var rng=RandomNumberGenerator.new()
var colors=[Color("#eed1ff"),Color("#adb4ff"),Color("#ff917e")]

func put(out:Array,b:Basis,point:Vector3):
	out.append(Transform3D(b,point))

func clump(kind:int):
	var s=SurfaceTool.new()
	s.begin(Mesh.PRIMITIVE_TRIANGLES)
	var h=1. if kind==0 else 1.17
	for j in (11 if kind==0 else 7):
		var rot=j*2.39996
		var u=Vector3(cos(rot),0.,sin(rot))
		var v=Vector3(-u.z,0.,u.x)
		var r=.23+.085*sin(j*2.3)
		var w=.021+.022*sin(1.8*j)*sin(1.8*j)
		var d=Vector3.UP*(.41+.32*sin(.67*j)*sin(.67*j))
		var prev=u*.038-Vector3.UP*.08
		for k in 3:
			var a=float(k)/3.
			var b=float(k+1)/3.
			var q=d*b+u*(.038+r*b*b)-Vector3.UP*.22*b*b
			var e=w*(1.-a*a)
			var f=w*(1.-b*b)
			var c1=Color(.32,.47,.14).lerp(Color(1.26,1.29,.77),a)
			var c2=Color(.32,.47,.14).lerp(Color(1.26,1.29,.77),b)
			quad(s,prev-v*e,prev+v*e,q-v*f,q+v*f,c1,c2)
			prev=q
	if kind:
		for j in 3:
			var a=j*PI/3.
			var v=Vector3(cos(a),0,sin(a))*.0093
			quad(s,-v,v,-v*.42+Vector3.UP*h,v*.42+Vector3.UP*h,Color("#477832"),Color("#b5b043"))
		var n=18 if kind==1 else 29
		for i in n:
			var t=i/float(n)
			var angle=i*2.399
			var u=Vector3(cos(angle),0.,sin(angle))
			var v=Vector3(-u.z,0.,u.x)
			var y=h*(.63+.37*t)
			var p=Vector3.UP*y
			var a=1.-.61*t
			if kind==1:
				var tip=p+(.066*u+Vector3.UP*.156)*a
				quad(s,p-v*.017*a,p+v*.017*a,tip,tip,Color("#ebaa4f"),Color("#fff7c7"))
				var hair=tip+.044*Vector3.UP
				quad(s,p-v*.004*a,p+v*.004*a,hair,hair,Color("#fbca64"),Color("#fff9cc"))
			else:
				var r=.082*a
				var root=p+r*u
				var cap=Vector3.UP*r
				var c1=Color(.64+.55*t,.46+.57*t,.66+.52*t)
				var c2=Color(1.15,1.1,1.)
				quad(s,p-v*r*.19,p+v*r*.19,root-r*v*.65+cap*.26,root+r*v*.65+cap*.26,c1,c2)
				quad(s,root-r*v*.65+cap*.26,root+r*v*.65+cap*.26,root+cap*.81,root+cap*.81,c2,Color("#fffdea"))
	s.index()
	return s.commit()

func quad(s,a,b,c,d,low,high):
	for p in [a,b,c,b,d,c]:
		s.set_color(low if p==a or p==b else high)
		s.set_normal(Vector3.UP)
		s.add_vertex(p)

func plant(g):
	var game=g
	rng.seed=9934
	var material=game.shader("ridge")
	for kind in range(3):
		var placements=[]
		var palette=[]
		for j in [3050,490,85][kind]:
			var x=rng.randf_range(-8.5,7.1)
			var z=rng.randf_range(11.,25.9)
			var path=1.+2.5*sin((18.-z)*.21)+.25*sin(z*.6)
			if absf(x-path)<rng.randf_range(.51,.89):continue
			if z<20.4 and rng.randf()>.34:continue
			var pulse=.5+.25*cos(x*2.+z*2.7)+.25*sin(x*3.-z)
			if kind!=0 and pulse<.42:continue
			var group_color=colors[int(absf(floor(z*.54+x*.33)))%3]
			for i in ([1,4,8][kind]):
				var p=Vector3(x+rng.randf_range(-.32,.32),0,z+rng.randf_range(-.31,.31))
				p.y=game.height(p)-.021
				var scale=rng.randf_range(.56,1.06)*(.75+.47*pulse)
				var b=Basis(Vector3.UP,rng.randf_range(0.,TAU)).scaled(Vector3.ONE*scale)
				put(placements,b,p)
				var grass=Color("#88af3d").lerp(Color("#d7dc48"),rng.randf())
				palette.append(grass if kind==0 else (Color("#fff7c2") if kind==1 else group_color))
		var mm=MultiMesh.new()
		mm.transform_format=MultiMesh.TRANSFORM_3D
		mm.use_colors=true
		mm.mesh=clump(kind)
		mm.instance_count=placements.size()
		for i in placements.size():
			mm.set_instance_transform(i,placements[i])
			mm.set_instance_color(i,palette[i])
		var m=MultiMeshInstance3D.new()
		add_child(m)
		m.layers=2
		m.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		m.multimesh=mm
		m.material_override=material
		m.visibility_range_end=33.
		m.visibility_range_end_margin=5.
