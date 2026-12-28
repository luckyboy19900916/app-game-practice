extends Node3D
## Mars recesses: a gently moving rover dish, the revealable sand mound and actual heart lantern.
const F=preload("res://assets/props/forms.gd")
const ENV=preload("res://environment.gd")
const SH=preload("res://assets/props/workshop.gdshader")
const GLASS=preload("res://assets/props/glass-heart.gdshader")
const HEART=preload("res://assets/props/opal-heart.gdshader")
const REGOLITH=preload("res://assets/environment/mars_regolith.gdshader")
const LAMP_AT:=Vector3(1.40,2.95,-1.30)
var heap:Node3D
var heap_target:Node3D
var lamp_target:Node3D
var dish:Node3D
var core:MeshInstance3D
var core_mat:ShaderMaterial
var halo_mat:StandardMaterial3D
var glass:ShaderMaterial
var heap_amount:float=0.

func finish(hex:String,kind:int)->ShaderMaterial:
	var m:=ShaderMaterial.new();m.shader=SH;m.set_shader_parameter("tint",Color(hex));m.set_shader_parameter("kind",kind);return m
func build()->void:
	_make_rover()
	_make_heap()
	_make_lamp()

func _make_rover()->void:
	var r:=F.pivot(self,"LittleRover",Vector3(-2.35,ENV.ground_height(-2.35,.95)+.02,.95));r.rotation.y=-.5
	var panel:=finish("B7A185",0)
	var frame:=finish("756152",0)
	var oxide:=finish("9C5640",0)
	var tire:=F.mat("3E342D",.93)
	var rubber:=F.mat("655248",.81)
	var rim:=finish("BCA384",0)
	var solar:=F.mat("354C64",.41,.39)
	var solar_line:=F.mat("899C9F",.6,.28)
	var lens:=F.mat("8CBCC2",.36,.12,.48)
	F.board(r,"RoundedRoverCabin",Vector3(0,.298,0),Vector3(1.02,.36,.62),.104,panel)
	F.board(r,"UpperShelf",Vector3(-.055,.504,0),Vector3(.90,.045,.57),.051,frame)
	F.board(r,"WarmFrontCap",Vector3(.45,.344,0),Vector3(.206,.25,.47),.070,oxide)
	F.board(r,"SolarRack",Vector3(-.055,.560,0),Vector3(.87,.052,.49),.038,rim)
	for i in range(5):
		var x:float=-.39+.169*i
		F.board(r,"SolarCell",Vector3(x,.595,0),Vector3(.162,.021,.43),.018,solar)
		for j in range(2):
			F.rod(r,"CellBusbar",Vector3(x-.066,.608,-.108+.216*j),Vector3(x+.066,.608,-.108+.216*j),.0038,solar_line)
	for s in [-1.,1.]:
		F.rod(r,"BogieLink",Vector3(-.42,.29,.365*s),Vector3(.42,.29,.365*s),.038,frame)
		for i in [-1,0,1]:
			var x:=float(i)*.385
			# A thick toroidal tyre profile, not a six-box silhouette.
			var wheel:=F.pivot(r,"AgedTire",Vector3(x,.174,.40*s));wheel.rotation.x=PI/2.
			F.lathe(wheel,"SoftTire",[Vector4(-.071,.098,.098,0),Vector4(-.066,.152,.152,0),Vector4(-.039,.177,.177,0),Vector4(.039,.177,.177,0),Vector4(.066,.152,.152,0),Vector4(.071,.098,.098,0)],tire,32)
			F.cylinder(wheel,"Hub",Vector3(0,.076*s,0),.101,.044,rim,.096,24)
			F.cylinder(wheel,"HubCenter",Vector3(0,.102*s,0),.044,.018,frame,.039,16)
			for j in range(10):
				var a:=TAU*j/10.
				var tread:=F.board(wheel,"TyreTread",Vector3(sin(a)*.175,0,cos(a)*.175),Vector3(.041,.105,.012),.006,rubber)
				tread.rotation.y=a
	# Soft lamps on the nose, individual grille.
	for z in [-.136,.136]:
		F.orb(r,"RoverHeadlight",Vector3(.552,.392,z),Vector3(.057,.077,.12),lens)
	for i in range(3):
		F.rod(r,"SmallVent",Vector3(.557,.268+i*.045,-.08),Vector3(.557,.268+i*.045,.08),.009,frame)
	dish=F.pivot(r,"ListeningDish",Vector3(-.22,.598,0))
	F.rod(dish,"AntennaStalk",Vector3.ZERO,Vector3(0,.62,0),.031,rim)
	var bowl:=F.pivot(dish,"RaisedReceiver",Vector3(0,.622,0));bowl.rotation.z=.26
	var profile:Array=[]
	for j in range(13):
		var x:=float(j)/12.;var d:=x*x*.238
		profile.push_back(Vector4(d,x*.42,x*.42,0))
	for j in range(12,-1,-1):
		var x:=float(j)/12.;var d:=x*x*.238-.032
		profile.push_back(Vector4(d,x*.42,x*.42,0))
	F.lathe(bowl,"ParabolicDish",profile,panel,48)
	var path:Array=[];var widths:Array=[]
	for j in range(49):
		var a:=TAU*j/48.;path.push_back(Vector3(cos(a)*.42,.237,sin(a)*.42));widths.push_back(.016)
	F.tube(bowl,"RoundedDishLip",path,widths,rim,10)
	for s in [-1.,1.]:
		F.rod(bowl,"FeedSupport",Vector3(s*.30,.16,0),Vector3(0,.30,0),.014,frame)
	F.rod(bowl,"FeedPin",Vector3.ZERO,Vector3(0,.30,0),.016,frame)
	F.orb(bowl,"FeedBead",Vector3(0,.342,0),Vector3(.072,.072,.072),oxide)

func _make_heap()->void:
	var base:=Vector3(1.42,ENV.ground_height(1.42,.22)-.015,.22)
	heap=F.pivot(self,"MovingSandHill",base)
	var sand:=ShaderMaterial.new();sand.shader=REGOLITH
	var rows:Array=[]
	for j in range(16):
		var u:=float(j)/15.
		var ring:=PackedVector3Array()
		for i in range(48):
			var a:=TAU*i/48.
			var radius:float=(.46*(1.-u)+.005)*(1.+.043*sin(a*4.+.3)+.026*cos(a*7.+u*2.))
			var x:=cos(a)*radius+.035*u;var z:=sin(a)*radius*.80-.019*u
			# Irregular terrain-conforming edge, smooth deeper center of the mound.
			var edge_y:float=ENV.ground_height(base.x+x,base.z+z)-base.y
			var y:=lerpf(edge_y-.015,.34*sin(u*PI*.5)+.028*sin(a*3.+u*4.)*(1.-u),smoothstep(0.,.31,u))
			ring.push_back(Vector3(x,y,z))
		rows.push_back(ring)
	var mound:=F.grid(heap,"PillowedRedSand",rows,sand)
	# World-space regolith is identical to the floor, and this clockwise
	# radial mound uses the outward rather than inward generated normals.
	var mesh_arrays:Array=mound.mesh.surface_get_arrays(0)
	var normals:PackedVector3Array=mesh_arrays[Mesh.ARRAY_NORMAL]
	for i in range(normals.size()):normals[i]=-normals[i]
	mesh_arrays[Mesh.ARRAY_NORMAL]=normals
	var upper_mesh:=ArrayMesh.new();upper_mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,mesh_arrays);mound.mesh=upper_mesh
	heap_target=F.pivot(heap,"TapTheHiddenBean",Vector3(0,.25,0))

func _make_lamp()->void:
	var x:=LAMP_AT.x;var z:=LAMP_AT.z
	var stand:=F.pivot(self,"HandmadeHeartLamp",Vector3(x,ENV.ground_height(x,z),z))
	var dark:=finish("694033",0)
	var oxide:=finish("AC6342",0)
	var bronze:=F.mat("AE8061",.56,.45)
	var height:=LAMP_AT.y-stand.position.y
	for k in range(3):
		var a:=TAU*k/3.+.50
		var px:=cos(a)*.42;var pz:=sin(a)*.42
		var low:=Vector3(px,ENV.ground_height(x+px,z+pz)-stand.position.y-.02,pz)
		F.tube(stand,"TripodLeg",[low+Vector3.UP*.02,Vector3(px*.64,.35,pz*.64),Vector3(.02*cos(a),.75,.02*sin(a))],[.037,.037,.028],dark,10)
		F.cylinder(stand,"TripodFoot",low+Vector3.UP*.025,.067,.055,bronze,.06,16)
	F.rod(stand,"UprightLampPole",Vector3(0,.08,0),Vector3(0,height-.42,0),.045,dark)
	for t in [.78,height-.62]:
		F.cylinder(stand,"WarmCableCollar",Vector3(0,t,0),.067,.105,oxide,.063,22)
	F.lathe(stand,"TurnedLampholder",[Vector4(height-.59,.12,.12,0),Vector4(height-.54,.16,.16,0),Vector4(height-.47,.165,.165,0),Vector4(height-.40,.112,.112,0),Vector4(height-.35,.085,.085,0)],bronze,36)
	for k in range(5):
		var a:=TAU*k/5.
		var path:Array=[]
		var widths:Array=[]
		for j in range(9):
			var u:=float(j)/8.;var rr:=.11+.105*sin(u*PI*.9)
			path.push_back(Vector3(cos(a)*rr,height-.48-u*(.26+.035*(k%3)),sin(a)*rr));widths.push_back(.009)
		F.tube(stand,"StretchedWire",path,widths,dark,6)
	# A short floor cable follows the true surface, not float above it.
	var path:Array=[];var widths:Array=[]
	for i in range(31):
		var u:=float(i)/30.;var X:=x+.16+u*.90+.12*sin(u*9.);var Z:=z+.20+u*.34+.16*cos(u*7.)
		path.push_back(Vector3(X,ENV.ground_height(X,Z)+.014,Z));widths.push_back(.015)
	F.tube(self,"GroundCable",path,widths,dark,7)
	lamp_target=F.pivot(self,"TouchTheHeart",LAMP_AT)
	var globe:=SphereMesh.new();globe.radius=.395;globe.height=.79;globe.radial_segments=48;globe.rings=28
	glass=ShaderMaterial.new();glass.shader=GLASS;glass.render_priority=4
	var g:=F.add(lamp_target,"FresnelGlassGlobe",globe,glass)
	g.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	core_mat=ShaderMaterial.new();core_mat.shader=HEART
	var shape:Array=[]
	for i in range(64):
		var a:=PI+TAU*i/64.
		var px:=pow(sin(a),3.)*.205
		var py:float=(13.*cos(a)-5.*cos(2.*a)-2.*cos(3.*a)-cos(4.*a))*.205/17.
		shape.push_back(Vector2(px,py))
	var rows:Array=[]
	for uv in [Vector2(.005,-.071),Vector2(.56,-.066),Vector2(.86,-.045),Vector2(1.,-.018),Vector2(1.,.018),Vector2(.86,.045),Vector2(.56,.066),Vector2(.005,.071)]:
		var row:=PackedVector3Array()
		for p in shape:row.append(Vector3(p.x*uv.x,p.y*uv.x,uv.y))
		rows.push_back(row)
	core=F.grid(lamp_target,"SolidGlowingHeart",rows,core_mat)
	core.rotation.y=PI/4;core.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	# A localized warm veil, not a second scene light. The center is naturally
	# occluded by the opaque heart; a transparent billboard softens its glow.
	var img:=Image.create(72,72,false,Image.FORMAT_RGBA8)
	for py in range(72):
		for px in range(72):
			var q:=Vector2(float(px)/71.*2.-1.,float(py)/71.*2.-1.)
			var r:=q.length()
			var a:=exp(-r*r*4.5)*(1.-smoothstep(.62,1.,r))
			img.set_pixel(px,py,Color(1.,1.,1.,a))
	halo_mat=StandardMaterial3D.new()
	halo_mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	halo_mat.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
	halo_mat.blend_mode=BaseMaterial3D.BLEND_MODE_ADD
	halo_mat.billboard_mode=BaseMaterial3D.BILLBOARD_ENABLED
	halo_mat.albedo_texture=ImageTexture.create_from_image(img)
	halo_mat.albedo_color=Color(1.,.50,.17,.08)
	halo_mat.render_priority=-2
	halo_mat.depth_draw_mode=BaseMaterial3D.DEPTH_DRAW_DISABLED
	var soft:=QuadMesh.new();soft.size=Vector2(1.70,1.70)
	var haze:=F.add(lamp_target,"GlassHeartSoftHalo",soft,halo_mat)
	haze.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func pose(t:float,amount:float,glow_v:float,reduced:bool)->void:
	dish.rotation.y=(-.28+.18*sin(t*.45)) if not reduced else -.24
	heap_amount=clampf(amount,0.,1.)
	heap.visible=heap_amount>.008
	var body:=.78+.22*heap_amount
	var breathe:=1.+(0.0 if reduced else .036*sin(t*3.1)*heap_amount)
	heap.scale=Vector3(body,heap_amount*breathe,body)
	var power:=clampf(glow_v,0.,1.)
	var pulse:=1. if reduced else .96+.04*sin(t*2.10)
	core_mat.set_shader_parameter("energy",(.58+.64*power)*pulse)
	glass.set_shader_parameter("strength",.59+.32*power)
	halo_mat.albedo_color=Color(1.,.50,.17,.08+.14*power)
	core.scale=Vector3.ONE*(1.+(.06 if reduced else .09*pulse)*power)

