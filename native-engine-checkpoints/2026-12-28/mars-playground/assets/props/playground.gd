extends Node3D
## The play equipment is physical geometry with one joint per moving seat;
## the same Curve3D generates the slide and guides the character's motion.
const F=preload("res://assets/props/forms.gd")
const ENV=preload("res://environment.gd")
const SH=preload("res://assets/props/workshop.gdshader")
const SW_HEIGHT:=2.12
const CHAIN_LENGTH:=1.52
var seats:Array[Node3D]=[]
var seat_mounts:Array[Node3D]=[]
var seat_targets:Array[Node3D]=[]
var slide_curve:Curve3D
var swing:Node3D
var slide_mesh:MeshInstance3D

func finish(hex:String,type:int)->ShaderMaterial:
	var m:=ShaderMaterial.new();m.shader=SH;m.set_shader_parameter("tint",Color(hex));m.set_shader_parameter("kind",type);return m

func _floor(x:float,z:float)->float:return ENV.ground_height(x,z)

func build()->void:
	_make_swing()
	_make_slide()

func _make_swing()->void:
	swing=F.pivot(self,"OldRedSwing",Vector3(-.50,0,0));swing.rotation.y=PI/4.
	var red:=finish("A34C37",0)
	var warm_red:=finish("C16A48",0)
	var copper:=finish("AC977D",0)
	var nut:=F.mat("79614C",.62,.48)
	var board_mat:=finish("C08C59",1)
	var rim_mat:=finish("785038",1)
	# Welded red frame, closed caps, no disconnected bars.
	F.rod(swing,"MainBeam",Vector3(-1.5,SW_HEIGHT,0),Vector3(1.5,SW_HEIGHT,0),.063,red)
	for side in [-1.,1.]:
		var top:=Vector3(side*1.38,SW_HEIGHT+.01,0)
		F.orb(swing,"RoundedBeamCap",top,Vector3(.168,.156,.156),warm_red)
		for s in [-1.,1.]:
			var base:=Vector3(side*1.62,0,s*.62)
			var pt:=swing.to_global(base)
			base.y=_floor(pt.x,pt.z)-.035
			F.rod(swing,"ActualSlopingLeg",base+Vector3.UP*.04,top,.052,red)
			F.cylinder(swing,"Footing",base+Vector3.UP*.025,.100,.069,nut,.085,18)
			var weld:=F.orb(swing,"SmoothFootCap",base+Vector3.UP*.07,Vector3(.12,.11,.12),warm_red)
			weld.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		F.rod(swing,"SideSafetyBrace",Vector3(side*1.51,1.07,-.31),Vector3(side*1.51,1.07,.31),.034,red)
		F.orb(swing,"CrossbraceWeld",Vector3(side*1.51,1.07,-.31),Vector3(.091,.091,.091),warm_red)
		F.orb(swing,"CrossbraceWeld",Vector3(side*1.51,1.07,.31),Vector3(.091,.091,.091),warm_red)
	for seat_x in [-.62,.62]:
		for chain_x in [-.25,.25]:
			var hinge:=F.cylinder(swing,"ForgedHinge",Vector3(seat_x+chain_x,SW_HEIGHT,0),.082,.102,copper,.082,20)
			hinge.rotation.z=PI/2.
		var seat:=F.pivot(swing,"SwingHinge",Vector3(seat_x,SW_HEIGHT,0));seats.push_back(seat)
		var chain_mesh:=_make_chain_mesh()
		F.add(seat,"TwoInterlockingChains",chain_mesh,copper)
		# Thick rounded wooden seat; its top plane is exactly mount y=-1.52.
		F.board(seat,"RoundedBirchSeat",Vector3(0,-CHAIN_LENGTH-.038,0),Vector3(.65,.076,.31),.064,board_mat)
		for j in range(2):
			F.tube(seat,"RoundedSeatEndgrain",[Vector3(-.278,-CHAIN_LENGTH-.038,(-.104 if j==0 else .104)),Vector3(-.133,-CHAIN_LENGTH-.05,(-.108 if j==0 else .108)),Vector3(.133,-CHAIN_LENGTH-.05,(-.108 if j==0 else .108)),Vector3(.278,-CHAIN_LENGTH-.038,(-.104 if j==0 else .104))],[.009,.011,.011,.009],rim_mat,7)
		for cx in [-.25,.25]:
			F.orb(seat,"ChainSeatBolt",Vector3(cx,-CHAIN_LENGTH+.012,0),Vector3(.047,.024,.047),nut)
		var mount:=F.pivot(seat,"ActualSeatTopMount",Vector3(0,-CHAIN_LENGTH,0));seat_mounts.push_back(mount)
		var target:=F.pivot(mount,"PushThisSwing",Vector3(0,.075,.045));seat_targets.push_back(target)

func _make_chain_mesh()->ArrayMesh:
	var st:=SurfaceTool.new();st.begin(Mesh.PRIMITIVE_TRIANGLES)
	const A:=14
	const B:=7
	for cx in [-.25,.25]:
		for link in range(26):
			var y:= -.026-float(link)*(CHAIN_LENGTH-.051)/25.
			var yaw:=PI/2. if link%2 else 0.
			var rot:=Basis(Vector3.UP,yaw)
			for i in range(A):
				for j in range(B):
					for q in [Vector2i(i,j),Vector2i((i+1)%A,j),Vector2i((i+1)%A,(j+1)%B),Vector2i(i,j),Vector2i((i+1)%A,(j+1)%B),Vector2i(i,(j+1)%B)]:
						var a:float=TAU*float(q.x)/A;var b:float=TAU*float(q.y)/B
						var normal:=Vector3(cos(a)*cos(b),sin(a)*cos(b),sin(b)).normalized()
						var p:=Vector3(cos(a)*.024,sin(a)*.032,0)+normal*.0085
						st.set_normal(rot*normal);st.set_uv(Vector2(float(q.x)/A,float(q.y)/B))
						st.add_vertex(Vector3(cx,y,0)+rot*p)
	return st.commit()

func _make_slide()->void:
	slide_curve=Curve3D.new();slide_curve.bake_interval=.023
	var points:Array[Vector3]=[Vector3(2.55,1.84,-2.05),Vector3(2.55,1.78,-1.75),Vector3(2.53,1.32,-1.15),Vector3(2.50,.78,-.50),Vector3(2.48,.40,0),Vector3(2.47,.29,.45)]
	for i in range(points.size()):
		var prev:=points[maxi(i-1,0)];var next:=points[mini(i+1,points.size()-1)]
		var tangent:Vector3=(next-prev)/6.0
		slide_curve.add_point(points[i],-tangent,tangent)
	var slide_m:=finish("B9804D",3)
	var rail:=finish("944334",0)
	var rung:=finish("D2AE7B",0)
	var jaw:=F.mat("9C7A5D",.58,.38)
	var profile:Array[Vector2]=[Vector2(-.45,.15),Vector2(-.41,.17),Vector2(-.366,.11),Vector2(-.34,.026),Vector2(-.32,0),Vector2(0,0),Vector2(.32,0),Vector2(.34,.026),Vector2(.366,.11),Vector2(.41,.17),Vector2(.45,.15),Vector2(.43,-.044),Vector2(-.43,-.044)]
	var rows:Array=[]
	var rail_r:Array=[]
	var rail_l:Array=[]
	var widths:Array=[]
	for i in range(65):
		var u:=float(i)/64.
		var p:=slide_at(u);var tangent:=slide_tangent(u)
		var sideways:=Vector3(tangent.z,0.,-tangent.x).normalized()
		var up:Vector3=tangent.cross(sideways).normalized()
		if up.y<0.:up=-up
		var ring:=PackedVector3Array()
		for v in profile:ring.push_back(p+sideways*v.x+up*v.y)
		rows.push_back(ring)
		rail_l.push_back(p+sideways*(-.425)+up*.169)
		rail_r.push_back(p+sideways*.425+up*.169)
		widths.push_back(.034)
	# Body and soft round edge trim made from the actual same continuous center path.
	slide_mesh=F.grid(self,"ContinuousSlideTrough",rows,slide_m)
	# F.grid uses the right-handed cross-product convention, but the upper
	# riding surface here is clockwise to Godot. Keep its existing outward
	# clockwise triangles and explicitly orient its shading normals outward.
	var arrays:Array=slide_mesh.mesh.surface_get_arrays(0)
	var normals:PackedVector3Array=arrays[Mesh.ARRAY_NORMAL]
	for i in range(normals.size()):normals[i]=-normals[i]
	arrays[Mesh.ARRAY_NORMAL]=normals
	var remeshed:=ArrayMesh.new();remeshed.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	slide_mesh.mesh=remeshed
	F.tube(self,"SlideRoundedLeftLip",rail_l,widths,rail,10)
	F.tube(self,"SlideRoundedRightLip",rail_r,widths,rail,10)
	# Single path up the back: two true rails, rounded ladder treads and top handloops.
	var high:=slide_at(0.)
	var start_z:=-2.75
	var start_y:=_floor(high.x,start_z)
	for s in [-1.,1.]:
		var x:float=high.x+float(s)*.37
		var low:=Vector3(x,_floor(x,start_z)-.04,start_z)
		var upper:=Vector3(x,high.y+.015,high.z)
		F.rod(self,"LadderSideRail",low,upper,.041,rail)
		F.cylinder(self,"LadderBoot",low+Vector3.UP*.03,.073,.068,jaw,.066,14)
		var path:Array=[];var rr:Array=[]
		for i in range(17):
			var a:=PI*i/16.
			path.push_back(Vector3(x,high.y+sin(a)*.43,high.z-.09+(1.-cos(a))*.245));rr.push_back(.039)
		F.tube(self,"RoundTopHandGrab",path,rr,rail,12)
		for u in [.31,.56,.86]:
			var q:=slide_at(u)
			var down:=Vector3(q.x+s*.31,_floor(q.x+s*.31,q.z)-.04,q.z)
			var upper2:=q+Vector3(.30*s,-.026,0)
			if upper2.y>down.y+.075:
				F.rod(self,"SlideSupportLeg",down,upper2,.035,rail)
				F.cylinder(self,"SlideFooting",down+Vector3.UP*.025,.070,.055,jaw,.064,14)
	for i in range(6):
		var u:=float(i+1)/6.5
		var rung_pos:=Vector3(high.x,lerpf(start_y+.03,high.y,u),lerpf(start_z,high.z,u))
		F.board(self,"RoundedTread",rung_pos,Vector3(.72,.049,.14),.026,rung)
	var landing:=slide_at(1.)
	F.orb(self,"SoftEndCap",landing+Vector3(0,-.022,0),Vector3(.78,.092,.19),rail)

func slide_at(u:float)->Vector3:
	return slide_curve.sample_baked(slide_curve.get_baked_length()*clampf(u,0.,1.),true)

func slide_tangent(u:float)->Vector3:
	var a:=slide_at(maxf(0.,u-.003));var b:=slide_at(minf(1.,u+.003))
	return (b-a).normalized()

func pose(angles:Vector2)->void:
	seats[0].rotation.x=-angles.x
	seats[1].rotation.x=-angles.y

