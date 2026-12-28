extends Node3D
## Rounded five pointed sugar sculptures in three colors, not flat outline icons.
const F=preload("res://assets/props/forms.gd")
const SH=preload("res://assets/props/sugar.gdshader")
var sculpt:Node3D
var candy_mat:ShaderMaterial
var halo:Sprite3D
var sparks:Array[MeshInstance3D]=[]
var sparkle_mat:StandardMaterial3D
var _age:float=-1.
var _prev:float=0.
var _collected:bool=false
var _index:int=0
var _color:Color
static var halo_texture:ImageTexture

func build(index:int,hex:String)->void:
	_index=index;_color=Color(hex)
	sculpt=F.pivot(self,"RoundedCandy")
	candy_mat=ShaderMaterial.new();candy_mat.shader=SH;candy_mat.set_shader_parameter("tint",_color)
	var shape:Array[Vector2]=[]
	for i in range(10):
		var a:=PI/2.+TAU*i/10.
		var r:=.60 if i%2==0 else .274
		shape.push_back(Vector2(cos(a)*r,sin(a)*r))
	var points:Array[Vector2]=[]
	# Round each convex and concave point with a short quadratic fillet.
	for i in range(10):
		var a:=shape[posmod(i-1,10)];var b:=shape[i];var c:=shape[(i+1)%10]
		var l:=b.lerp(a,.22);var r:=b.lerp(c,.22)
		for j in range(5):
			var u:=float(j)/4.
			points.push_back(l*(1.-u)*(1.-u)+2.*b*u*(1.-u)+r*u*u)
	var rows:Array=[]
	for profile in [Vector2(.001,-.14),Vector2(.53,-.136),Vector2(.80,-.111),Vector2(.95,-.077),Vector2(1.,-.024),Vector2(1.,.026),Vector2(.955,.083),Vector2(.82,.124),Vector2(.56,.15),Vector2(.001,.16)]:
		var a:=PackedVector3Array()
		for p in points:a.append(Vector3(p.x*profile.x,p.y*profile.x,profile.y))
		rows.push_back(a)
	F.grid(sculpt,"HandBeveledFivePetals",rows,candy_mat)
	var sugary:=F.mat(hex,.40,.07,.16)
	for i in range(6):
		var a:=TAU*i/6.+.11
		var r:=.125+.047*(i%2)
		var pearl:=F.orb(sculpt,"TinySugarPearl",Vector3(cos(a)*r,sin(a)*r,.151),Vector3(.024,.029,.015),sugary)
		pearl.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	# Quiet, colored halo. Its transparency never writes depth, and it stays behind candy.
	if halo_texture==null:
		var img:=Image.create(64,64,false,Image.FORMAT_RGBA8)
		for y in range(64):
			for x in range(64):
				var q:=Vector2((float(x)/63.-.5)*2.,(float(y)/63.-.5)*2.)
				var a:=exp(-q.length_squared()*5.6)*(1.-smoothstep(.68,1.,q.length()))
				img.set_pixel(x,y,Color(1.,1.,1.,a))
		halo_texture=ImageTexture.create_from_image(img)
	halo=Sprite3D.new();add_child(halo);halo.name="CandyGlow"
	halo.texture=halo_texture;halo.pixel_size=.029;halo.position.z=-.10
	halo.shaded=false;halo.billboard=BaseMaterial3D.BILLBOARD_ENABLED
	halo.modulate=Color(_color.r,_color.g,_color.b,.25)
	# A finite five-point burst on accepted collection; no travel/hit logic here.
	sparkle_mat=F.mat(hex,.46,0.,.95)
	for i in range(9):
		var s:=F.orb(self,"SugarSpark",Vector3.ZERO,Vector3(.055,.055,.055),sparkle_mat)
		s.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF;s.visible=false
		sparks.push_back(s)

func reset()->void:
	_collected=false;_age=-1.;_prev=0.
	sculpt.visible=true;sculpt.scale=Vector3.ONE;halo.visible=true
	for s in sparks:s.visible=false

func pose(t:float,collected:bool,reduced:bool)->void:
	var dt:=clampf(t-_prev,0.,.18)
	if t<_prev:dt=0.
	_prev=t
	if collected and not _collected:
		_collected=true;_age=0.
	elif not collected and _collected:
		reset()
	if _collected:_age+=dt
	var f:=0. if _age<0. else smoothstep(0.,.52,_age)
	sculpt.rotation.y=0.32*sin(t*(.82 if reduced else 1.55)+_index*.8) 
	sculpt.rotation.z=.11*sin(t*(.83 if reduced else 1.4)+float(_index))
	sculpt.position.y=.042*sin(t*(.7 if reduced else 1.9)+_index)* (0.4 if reduced else 1.0)
	var k:=maxf(.001,1.-f)
	sculpt.scale=Vector3.ONE*k
	sculpt.visible=f<.997
	halo.visible=f<.997
	halo.modulate.a=.23*k+.12*sin(PI*f)
	candy_mat.set_shader_parameter("collect_boost",sin(PI*f))
	for i in range(sparks.size()):
		var s:=sparks[i]
		s.visible=_collected and _age<.78 and not reduced
		if s.visible:
			var u:=clampf(_age/.78,0.,1.)
			var a:=TAU*i/sparks.size()+.3
			var radius:=.42+.75*smoothstep(0.,1.,u)
			s.position=Vector3(cos(a)*radius,sin(a)*radius+.16*u,-.21*sin(a*2.)*u)
			s.scale=Vector3.ONE*(.05+.95*sin(PI*u))

