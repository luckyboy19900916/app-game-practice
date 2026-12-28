extends Node3D
## Independent native Mars diorama. Terrain height follows the local MIT
## playable baseline coordinate contract so all story anchors remain accurate.
const HALF:=3.25
const DOME_XZ:=Vector2(-1.55,-1.60)
const DOME_RADIUS:=1.95
const LAMP_POSITION:=Vector3(1.40,2.95,-1.30)

static func _smooth_any(a:float,b:float,x:float)->float:
	var t:=clampf((x-a)/(b-a),0.,1.)
	return t*t*(3.-2.*t)

static func ground_height(x:float,z:float)->float:
	var d:=Vector2(x-DOME_XZ.x-.1,z-DOME_XZ.y-.1).length()
	var h:=.10*sin(x*1.3+.6)*cos(z*1.1)+.06*sin(x*2.6-z*2.1)
	h+=.75*exp(-d*d*.42)+.22*_smooth_any(1.5,-3.,x+z)+.16*_smooth_any(1.6,3.2,x-z)
	h-=.10*_smooth_any(1.5,3.6,x+z)
	for p in [Vector2(-.97,.43),Vector2(-.05,-.49)]:
		h-=.07*exp(-Vector2(x-p.x,z-p.y).length_squared()*9.)
	for i in range(9):
		var t:=float(i)/8.
		var sx:=-.75+t*.55+sin(t*5.)*.12+(.09 if i%2 else -.09)
		var sz:=-.85+t*1.15-(.05 if i%2 else -.05)
		var e:=pow(x-sx,2.)*90.+pow(z-sz,2.)*40.
		h-=.05*exp(-e)
		h+=.015*exp(-pow(sqrt(e)-1.6,2.)*4.)
	return h

func height_at(x:float,z:float)->float:
	return ground_height(x,z)
const SAND_SHADER:Shader=preload("res://assets/environment/mars_regolith.gdshader")
const CLIFF_SHADER:Shader=preload("res://assets/environment/stratified_edge.gdshader")
const PANEL_SHADER:Shader=preload("res://assets/environment/weathered_dome.gdshader")
const RIB_SHADER:Shader=preload("res://assets/environment/oxidized_ribs.gdshader")
const SKY_SHADER:Shader=preload("res://assets/environment/mars_night_sky.gdshader")
const EARTH_SHADER:Shader=preload("res://assets/environment/distant_earth.gdshader")
const AIR_SHADER:Shader=preload("res://assets/environment/earth_atmosphere.gdshader")
var world_env:WorldEnvironment
var lamp:SpotLight3D
var warm_bounce:OmniLight3D
var cool_fill:DirectionalLight3D
var earth:MeshInstance3D
var ground_mesh:MeshInstance3D
var side_mesh:MeshInstance3D
var dome_shell:MeshInstance3D
var dome_frame:MeshInstance3D
var lamp_glow:=0.
var last_t:=0.
var dust_clock:=0.
var dust_mesh:MultiMeshInstance3D
var dust_mat:ShaderMaterial
var rng:=RandomNumberGenerator.new()
var decorative_rocks:Array[Dictionary]=[]
var panel_count:=0
var broken_panels:=0
var rib_count:=0
var reserved_props:Array[Dictionary]=[]

func _ready()->void:
	rng.seed=748129
	_set_reserved()
	_build_lighting()
	_build_space()
	_build_terrain()
	_build_dome()
	_build_details()
	_build_dust()
	animate(0.,0,0.,false)

func _shader(shader:Shader)->ShaderMaterial:
	var material:=ShaderMaterial.new()
	material.shader=shader
	return material

func _inline(code:String)->ShaderMaterial:
	var sh:=Shader.new()
	sh.code=code
	return _shader(sh)

func _light_at(color:Color,energy:float,position:Vector3)->DirectionalLight3D:
	var light:=DirectionalLight3D.new()
	add_child(light)
	light.position=position
	light.look_at(Vector3.ZERO)
	light.light_color=color
	light.light_energy=energy
	light.shadow_enabled=false
	return light

func _build_lighting()->void:
	var e:=Environment.new()
	e.background_mode=Environment.BG_SKY
	e.sky=Sky.new()
	e.sky.radiance_size=Sky.RADIANCE_SIZE_64
	e.sky.process_mode=Sky.PROCESS_MODE_QUALITY
	e.sky.sky_material=_shader(SKY_SHADER)
	e.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	e.ambient_light_color=Color("#99a4c0")
	e.ambient_light_energy=.239
	e.reflected_light_source=Environment.REFLECTION_SOURCE_SKY
	e.tonemap_mode=Environment.TONE_MAPPER_ACES
	e.tonemap_exposure=1.0
	e.glow_enabled=true
	e.glow_intensity=.43
	e.glow_strength=.74
	e.glow_bloom=.008
	e.glow_hdr_threshold=1.23
	e.glow_hdr_scale=1.40
	e.fog_enabled=false
	world_env=WorldEnvironment.new()
	world_env.name="QuietMartianNight"
	world_env.environment=e
	add_child(world_env)
	cool_fill=_light_at(Color("#9eafe0"),.40,Vector3(6.,4.2,7.6))
	cool_fill.name="EarthBlueFill"
	# One broad near-downward heart light at its physical lamp anchor. The
	# steep distance falloff leaves the far red sands and dome in night, while
	# the wide cone reaches the raised slide and nearby warm metal. A generous
	# source radius softens long shadows without double-projection seams.
	lamp=SpotLight3D.new()
	lamp.name="ActualWarmPlaygroundHeartLight"
	lamp.position=LAMP_POSITION
	lamp.light_color=Color("#ffc085")
	lamp.light_energy=10.75
	lamp.spot_range=8.7
	lamp.spot_angle=77.
	lamp.spot_attenuation=1.18
	lamp.spot_angle_attenuation=.42
	lamp.light_specular=.13
	lamp.shadow_enabled=true
	lamp.shadow_bias=.032
	lamp.shadow_normal_bias=.41
	lamp.shadow_blur=1.85
	lamp.light_size=.28
	add_child(lamp)
	lamp.look_at(Vector3(.85,.0,-.80))
	# Low warm regolith bounce lifts faces/undersides and shadow detail locally,
	# without shining on the distant sky or replacing the single shadow source.
	warm_bounce=OmniLight3D.new()
	warm_bounce.name="LocalRedSandDiffuseBounce"
	warm_bounce.position=Vector3(-.15,.82,2.15)
	warm_bounce.light_color=Color("#ffca99")
	warm_bounce.light_energy=.73
	warm_bounce.omni_range=5.05
	warm_bounce.omni_attenuation=1.45
	warm_bounce.light_specular=.035
	warm_bounce.shadow_enabled=false
	add_child(warm_bounce)

func _build_space()->void:
	var sphere:=SphereMesh.new()
	sphere.radius=4.3
	sphere.height=8.6
	sphere.radial_segments=64
	sphere.rings=32
	earth=MeshInstance3D.new()
	earth.name="FarBlueEarth"
	earth.mesh=sphere
	earth.position=Vector3(-32.,-33.,-110.)
	earth.rotation=Vector3(.16,.78,-.23)
	earth.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	earth.material_override=_shader(EARTH_SHADER)
	add_child(earth)
	var halo:=SphereMesh.new()
	halo.radius=4.42;halo.height=8.84
	halo.radial_segments=64;halo.rings=30
	var h:=MeshInstance3D.new()
	h.name="EarthAtmosphere"
	h.mesh=halo;h.position=earth.position
	h.material_override=_shader(AIR_SHADER)
	h.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(h)

func _edge(t:float,k:int)->float:
	return HALF+.07*sin(t*2.3+float(k)*2.)+.05*sin(t*5.7+float(k))+.025*sin(t*13.+float(k)*3.)

func _top_point(u:float,v:float)->Vector3:
	var x0:=u*HALF
	var z0:=v*HALF
	var x:=u*_edge(z0,1 if u>0. else 2)
	var z:=v*_edge(x0,3 if v>0. else 4)
	var r:=maxf(absf(u),absf(v))
	return Vector3(x,ground_height(x,z)-.10*_smooth_any(.965,1.,r),z)

func _v(st:SurfaceTool,p:Vector3,c:Color)->void:
	st.set_color(c)
	st.add_vertex(p)

func _tri(st:SurfaceTool,a:Vector3,b:Vector3,c:Vector3,tint:Color=Color.WHITE)->void:
	_v(st,a,tint);_v(st,b,tint);_v(st,c,tint)

func _quad(st:SurfaceTool,a:Vector3,b:Vector3,c:Vector3,d:Vector3,tint:Color=Color.WHITE)->void:
	_tri(st,a,b,c,tint);_tri(st,b,d,c,tint)

func _finish(st:SurfaceTool,mat:Material,label:String,shadow:bool=true)->MeshInstance3D:
	st.index()
	st.generate_normals()
	var node:=MeshInstance3D.new()
	node.name=label
	node.mesh=st.commit()
	node.material_override=mat
	node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_ON if shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(node)
	return node

func _build_terrain()->void:
	# Entire playable surface has the exact reference contact-height formula.
	# Relief beyond the outermost 3.5% creates the cutaway diorama edge only.
	const N:=164
	var top:=SurfaceTool.new();top.begin(Mesh.PRIMITIVE_TRIANGLES)
	for j in range(N+1):
		for i in range(N+1):
			var p:=_top_point(float(i)/N*2.-1.,float(j)/N*2.-1.)
			top.set_uv(Vector2(float(i)/N,float(j)/N))
			top.add_vertex(p)
	for j in range(N):
		for i in range(N):
			var a:=j*(N+1)+i
			for index in [a,a+1,a+N+1,a+1,a+N+2,a+N+1]:
				top.add_index(index)
	top.generate_normals()
	ground_mesh=MeshInstance3D.new()
	ground_mesh.name="OchreMarsRegolithPlaySurface"
	ground_mesh.mesh=top.commit()
	ground_mesh.material_override=_shader(SAND_SHADER)
	add_child(ground_mesh)
	# Stone section below the soil; uneven strata, eroded corners and broken
	# shelf edges create a physical suspended slab, not a rectangular box.
	const SEG:=136
	var seam:=PackedVector3Array()
	for j in range(SEG):seam.append(_top_point(float(j)/SEG*2.-1.,-1.))
	for j in range(SEG):seam.append(_top_point(1.,float(j)/SEG*2.-1.))
	for j in range(SEG):seam.append(_top_point(1.-float(j)/SEG*2.,1.))
	for j in range(SEG):seam.append(_top_point(-1.,1.-float(j)/SEG*2.))
	var m:=seam.size()
	var layers:Array[PackedVector3Array]=[]
	var depths:=[0.,.045,.105,.18,.29,.42,.57,.75,.94,1.12,1.31]
	for k in range(depths.size()):
		var depth:float=depths[k]
		var row:=PackedVector3Array()
		for j in range(m):
			var p:=seam[j]
			if k==0:
				row.append(p)
				continue
			var ledge:=.037*sin(j*.119+k*.73)+.039*sin(j*.48-k*.31)+.016*sin(j*1.12+k*.8)
			var shift:=1.-depth*.115+ledge*(.66+.34*depth)
			if k in [3,6,8]:shift+=.015
			var bottom:=.069*sin(j*.197+k*.61)+.032*cos(j*.63+k*1.7)
			var y:=p.y*(1.-minf(depth*.76,1.))-depth*.91+bottom*(.13+.57*depth)
			row.append(Vector3(p.x*shift,y,p.z*shift))
		layers.append(row)
	var side:=SurfaceTool.new();side.begin(Mesh.PRIMITIVE_TRIANGLES)
	for k in range(layers.size()-1):
		for j in range(m):
			var i:=(j+1)%m
			var tone:=.67+.20*sin(j*.53+k*.4)+.10*sin(j*.13-k*.7)
			var tint:=Color(tone,tone*.79,tone*.57)
			_quad(side,layers[k][j],layers[k][i],layers[k+1][j],layers[k+1][i],tint)
	# Natural underside closure, mostly hidden from the chosen story camera.
	var center:=Vector3(0.,-1.27,0.)
	for j in range(m):
		_tri(side,layers[-1][j],layers[-1][(j+1)%m],center,Color(.53,.44,.33))
	side_mesh=_finish(side,_shader(CLIFF_SHADER),"TornStrataAndFracturedUnderside")
func _dome_height()->float:
	return ground_height(DOME_XZ.x,DOME_XZ.y)-.55

func _dome_point(a:float,e:float,r:float)->Vector3:
	return Vector3(DOME_XZ.x+cos(a)*cos(e)*r,_dome_height()+sin(e)*r,DOME_XZ.y+sin(a)*cos(e)*r)

func _dome_open(i:int,j:int)->bool:
	var a:=.2+TAU*(float(i)+.5)/14.
	var d:=absf(wrapf(a-PI*.25,-PI,PI))
	return d<.95-float(j)*.10

func _tube(st:SurfaceTool,pts:PackedVector3Array,rad0:float,rad1:float,tint:Color,n:int=8)->void:
	if pts.size()<2:return
	var rings:Array[PackedVector3Array]=[]
	for i in range(pts.size()):
		var dir:Vector3=pts[mini(i+1,pts.size()-1)]-pts[maxi(0,i-1)]
		if dir.length_squared()<.0000001:dir=Vector3.UP
		dir=dir.normalized()
		var reference:=Vector3.RIGHT if absf(dir.dot(Vector3.UP))>.91 else Vector3.UP
		var u:=dir.cross(reference).normalized()
		var v:=dir.cross(u).normalized()
		var r:=lerpf(rad0,rad1,float(i)/(pts.size()-1))
		var points:=PackedVector3Array()
		for j in range(n):
			var a:=TAU*j/n
			points.append(pts[i]+(u*cos(a)+v*sin(a))*r)
		rings.append(points)
	for i in range(rings.size()-1):
		for j in range(n):
			var k:=(j+1)%n
			_quad(st,rings[i][j],rings[i][k],rings[i+1][j],rings[i+1][k],tint)

func _panel_chip(i:int,j:int,ix:int,iy:int,nx:int,ny:int)->bool:
	# Deterministic sheared corners on a few plates, actual holes exposing the
	# frame rather than painting fake cracks over an intact shell.
	if (i+j)%5==0 and ix+iy>nx+ny-4:return true
	if (i*2+j*3)%9==0 and ix<2 and iy>ny-3:return true
	if (i*3+j)%13==2 and ix>=nx-1 and iy<=1:return true
	return false

func _plate(st:SurfaceTool,ribs:SurfaceTool,i:int,j:int,c:Color,partial:bool=false)->void:
	var a0:=.2+TAU*float(i)/14.+.011
	var a1:=.2+TAU*float(i+1)/14.-.011
	var e0:=-.05+1.38*float(j)/5.+.010
	var e1:=-.05+1.38*float(j+1)/5.-.011
	if partial:
		e1=lerpf(e0,e1,.40)
		a1=lerpf(a0,a1,.67)
	const NX:=6
	const NY:=5
	var outer:Array[PackedVector3Array]=[]
	var inner:Array[PackedVector3Array]=[]
	for iy in range(NY+1):
		var e:=lerpf(e0,e1,float(iy)/NY)
		var row0:=PackedVector3Array();var row1:=PackedVector3Array()
		for ix in range(NX+1):
			var a:=lerpf(a0,a1,float(ix)/NX)
			var bow:=.009*sin(PI*float(ix)/NX)*sin(PI*float(iy)/NY)*sin(float(i*17+j*7)+.6)
			row0.append(_dome_point(a,e,DOME_RADIUS-.021+bow))
			row1.append(_dome_point(a,e,DOME_RADIUS-.061+bow))
		outer.append(row0);inner.append(row1)
	for iy in range(NY):
		for ix in range(NX):
			if _panel_chip(i,j,ix,iy,NX,NY):
				continue
			var t:=c*(.88+.13*sin(float(ix)*.81+float(iy)*.40+i))
			t.a=1.
			_quad(st,outer[iy][ix],outer[iy][ix+1],outer[iy+1][ix],outer[iy+1][ix+1],t)
			_quad(st,inner[iy][ix+1],inner[iy][ix],inner[iy+1][ix+1],inner[iy+1][ix],t*.68)
			if ix==0 or _panel_chip(i,j,ix-1,iy,NX,NY):
				_quad(st,inner[iy][ix],outer[iy][ix],inner[iy+1][ix],outer[iy+1][ix],c*.77)
			if ix==NX-1 or _panel_chip(i,j,ix+1,iy,NX,NY):
				_quad(st,outer[iy][ix+1],inner[iy][ix+1],outer[iy+1][ix+1],inner[iy+1][ix+1],c*.74)
			if iy==0 or _panel_chip(i,j,ix,iy-1,NX,NY):
				_quad(st,outer[iy][ix],outer[iy][ix+1],inner[iy][ix],inner[iy][ix+1],c*.79)
			if iy==NY-1 or _panel_chip(i,j,ix,iy+1,NX,NY):
				_quad(st,inner[iy+1][ix],inner[iy+1][ix+1],outer[iy+1][ix],outer[iy+1][ix+1],c*.77)
	# Tiny actual rivet heads and punched mounting brackets. Less detail at back.
	for f in [.17,.83]:
		for g in [.18,.82]:
			var a:=lerpf(a0,a1,f)
			var e:=lerpf(e0,e1,g)
			var p:=_dome_point(a,e,DOME_RADIUS-.010)
			var q:=_dome_point(a,e,DOME_RADIUS+.015)
			_tube(ribs,PackedVector3Array([p,q]),.015,.012,Color("#a48368").srgb_to_linear(),7)

func _build_dome()->void:
	var plates:=SurfaceTool.new();plates.begin(Mesh.PRIMITIVE_TRIANGLES)
	var frame:=SurfaceTool.new();frame.begin(Mesh.PRIMITIVE_TRIANGLES)
	var palette:Array[Color]=[Color("#a79b87").srgb_to_linear(),Color("#8b8171").srgb_to_linear(),Color("#bab09b").srgb_to_linear(),Color("#7a7f78").srgb_to_linear(),Color("#a39685").srgb_to_linear()]
	var iron:=Color("#8a725e").srgb_to_linear()
	var darker:=Color("#695c51").srgb_to_linear()
	for j in range(5):
		for i in range(14):
			if _dome_open(i,j):
				broken_panels+=1
				continue
			var gone:bool=(i*7+j*13)%11==0 or (j>=3 and (i*5+j)%7==0)
			if gone:
				broken_panels+=1
				if (i+j)%3==1 and j>0:
					_plate(plates,frame,i,j,palette[(i*3+j)%palette.size()],true)
				continue
			_plate(plates,frame,i,j,palette[(i*3+j*2)%palette.size()])
			panel_count+=1
	# Strong continuous geodesic meridians with thinner longitudinal ties.
	# Front opening remains clear around the hidden mint character.
	for i in range(14):
		var left_open:=_dome_open((i+13)%14,0)
		var right_open:=_dome_open(i,0)
		var from:=3.9 if left_open and right_open else 0.
		var points:=PackedVector3Array()
		for j in range(19):
			var v:=lerpf(from,5.,float(j)/18.)
			var a:=.2+TAU*float(i)/14.
			var e:=-.05+1.38*v/5.
			points.append(_dome_point(a,e,DOME_RADIUS+.019))
		_tube(frame,points,.050 if left_open or right_open else .044,.037,iron,10)
		rib_count+=1
		if not (left_open and right_open):
			var p:=points[0]
			_tube(frame,PackedVector3Array([p-Vector3.UP*.11,p+.055*Vector3.UP]),.090,.065,darker,12)
	for j in range(6):
		var e:=-.05+1.38*float(j)/5.
		for i in range(14):
			if _dome_open(i,mini(j,4)) and _dome_open(i,maxi(0,j-1)):continue
			var points:=PackedVector3Array()
			for step in range(9):
				var a:=.2+TAU*(float(i)+float(step)/8.)/14.
				points.append(_dome_point(a,e,DOME_RADIUS+.029))
			_tube(frame,points,.031 if j>0 else .043,.031,iron.lerp(darker,.28),8)
			rib_count+=1
	var top_y:=_dome_height()+sin(1.33)*DOME_RADIUS
	var collar:=PackedVector3Array()
	var r:=cos(1.33)*DOME_RADIUS
	for j in range(65):
		var a:=TAU*j/64.
		collar.append(Vector3(DOME_XZ.x+cos(a)*r,top_y+.02,DOME_XZ.y+sin(a)*r))
	_tube(frame,collar,.061,.061,iron,12)
	# Worn fasteners around the roof vent plus two small truncated rib tips.
	for k in range(12):
		var a:=TAU*k/12.
		var p:=Vector3(DOME_XZ.x+cos(a)*r,top_y+.081,DOME_XZ.y+sin(a)*r)
		_tube(frame,PackedVector3Array([p,p+Vector3.UP*.026]),.019,.017,darker,8)
	dome_shell=_finish(plates,_shader(PANEL_SHADER),"BrokenHabitatShellPlates")
	dome_frame=_finish(frame,_shader(RIB_SHADER),"OxidizedDomeRibsAndVentCollar")
func _set_reserved()->void:
	# Props and story actors share these clearance zones; raised decorative
	# stones are never placed on any route or play surface.
	reserved_props=[
		{"center":Vector2(-.50,0.),"radius":1.76,"shape":"circle"},
		{"center":Vector2(2.52,-1.10),"half":Vector2(.55,1.90),"shape":"rect"},
		{"center":Vector2(1.42,.22),"radius":.58,"shape":"circle"},
		{"center":Vector2(-.75,2.25),"radius":.74,"shape":"circle"},
		{"center":Vector2(-2.35,.95),"radius":.87,"shape":"circle"},
		{"center":Vector2(2.35,1.95),"half":Vector2(.41,.73),"shape":"rect"},
		{"center":Vector2(1.40,-1.30),"radius":.48,"shape":"circle"},
		{"center":Vector2(-1.52,-.52),"radius":.56,"shape":"circle"},
		{"center":Vector2(-2.72,.30),"radius":.37,"shape":"circle"},
		{"center":Vector2(1.25,2.55),"radius":.27,"shape":"circle"},
	]

func _clear_point(p:Vector2,r:float)->bool:
	if absf(p.x)+r>3.23 or absf(p.y)+r>3.23:return false
	for o in reserved_props:
		var d:Vector2=p-o["center"]
		if o["shape"]=="circle":
			if d.length()<float(o["radius"])+r:return false
		else:
			var q:Vector2=o["half"]
			if absf(d.x)<q.x+r and absf(d.y)<q.y+r:return false
	return true

func _rock(st:SurfaceTool,base:Vector3,r:float,h:float,seed_value:float)->void:
	var rings:Array[PackedVector3Array]=[]
	var n:=11 if r>.11 else 8
	var heights:=[-.08,.18,.49,.78,.97]
	var radii:=[.78,1.02,.91,.65,.22]
	var a0:=seed_value*.073
	for j in range(heights.size()):
		var row:=PackedVector3Array()
		for k in range(n):
			var a:=TAU*k/n+a0
			var radial:float=radii[j]*(.86+.14*sin(3.*a+seed_value)+.13*sin(7.*a+j*.92))
			var yy:float=h*(heights[j]+.06*sin(a*5.+j+seed_value))
			row.append(base+Vector3(cos(a)*r*radial+.14*r*float(j)/4.,yy,sin(a)*r*radial-.09*r*float(j)/4.))
		rings.append(row)
	for j in range(rings.size()-1):
		for i in range(n):
			var next:=(i+1)%n
			var value:=.58+.22*sin(i*.77+j*.48+seed_value)
			_quad(st,rings[j][i],rings[j][next],rings[j+1][i],rings[j+1][next],Color(value,.59,.47))
	var center:=base+Vector3(.14*r,h,-.09*r)
	for i in range(n):_tri(st,rings[-1][i],rings[-1][(i+1)%n],center,Color(.75,.61,.52))

func _vase(st:SurfaceTool,origin:Vector3,profile:Array,tint:Color,n:int=28)->void:
	var rows:Array[PackedVector3Array]=[]
	for ring in profile:
		var points:=PackedVector3Array()
		for i in range(n):
			var a:=TAU*i/n
			points.append(origin+Vector3(cos(a)*ring[1],ring[0],sin(a)*ring[1]))
		rows.append(points)
	for j in range(rows.size()-1):
		for i in range(n):
			var next:=(i+1)%n
			_quad(st,rows[j][i],rows[j][next],rows[j+1][i],rows[j+1][next],tint)

func _leaf(st:SurfaceTool,origin:Vector3,a:float,length_v:float,tint:Color)->void:
	var d:=Vector3(cos(a),0.,sin(a))
	var side:=Vector3(-sin(a),0.,cos(a))
	var rows:Array[PackedVector3Array]=[]
	for i in range(9):
		var t:=float(i)/8.
		var center:=origin+d*(t*length_v)+Vector3.UP*(sin(PI*t*.82)*length_v*.38)
		var w:=length_v*.29*sin(PI*t)
		var thickness:=.014*sin(PI*t)
		rows.append(PackedVector3Array([center-side*w,center+Vector3.UP*thickness,center+side*w]))
	for i in range(8):
		for j in range(2):
			var c:=tint*(.76+.24*sin(float(i)*.40+.4))
			c.a=1.
			_quad(st,rows[i][j],rows[i][j+1],rows[i+1][j],rows[i+1][j+1],c)

func _stems(st:SurfaceTool,p:Vector3,n:int,height:float)->void:
	var bark:=Color("#78523a").srgb_to_linear()
	for i in range(n):
		var a:=rng.randf_range(0.,TAU)
		var len:=height*rng.randf_range(.46,1.0)
		var spread:=rng.randf_range(.16,.48)
		var d:=Vector3(cos(a),0.,sin(a))
		var start:=p+d*rng.randf_range(.012,.034)
		var mid:=p+d*len*spread*.49+Vector3.UP*len*.50
		var top:=p+d*len*spread+Vector3.UP*len
		_tube(st,PackedVector3Array([start,mid,top]),.010,.0027,bark,6)
		var branch:=mid+Vector3(rng.randf_range(-.08,.08),len*.24,rng.randf_range(-.08,.08))
		_tube(st,PackedVector3Array([mid,branch]),.0059,.0016,bark,5)

func _build_details()->void:
	var stones:=SurfaceTool.new();stones.begin(Mesh.PRIMITIVE_TRIANGLES)
	var shrubs:=SurfaceTool.new();shrubs.begin(Mesh.PRIMITIVE_TRIANGLES)
	var pot:=SurfaceTool.new();pot.begin(Mesh.PRIMITIVE_TRIANGLES)
	var plant:=SurfaceTool.new();plant.begin(Mesh.PRIMITIVE_TRIANGLES)
	for o in [
		[Vector2(-2.95,2.23),.15,.11],
		[Vector2(-2.72,2.48),.12,.10],
		[Vector2(.69,2.84),.10,.085],
		[Vector2(-1.74,2.02),.080,.068],
		[Vector2(.37,-2.65),.196,.14],
		[Vector2(.08,-2.76),.12,.09],
		[Vector2(-2.98,-.27),.101,.080],
		[Vector2(1.23,2.98),.113,.085],
		[Vector2(3.05,.56),.064,.048],
		[Vector2(-.2,2.96),.061,.049],
		[Vector2(-2.54,-2.88),.10,.076]
	]:
		var pos:Vector2=o[0];var r:float=o[1];var h:float=o[2]
		if not _clear_point(pos,r):continue
		_rock(stones,Vector3(pos.x,ground_height(pos.x,pos.y)-.016,pos.y),r,h,rng.randf_range(0.,100.))
		decorative_rocks.append({"position":pos,"radius":r,"raised":true})
	for i in range(180):
		var p:=Vector2(rng.randf_range(-3.09,3.09),rng.randf_range(-3.09,3.09))
		var r:=rng.randf_range(.012,.044)
		if not _clear_point(p,r+.017):continue
		_rock(stones,Vector3(p.x,ground_height(p.x,p.y)-r*.15,p.y),r,r*rng.randf_range(.43,.72),rng.randf_range(0.,100.))
		decorative_rocks.append({"position":p,"radius":r,"raised":false})
	# Small fractured rock projections only on outer cutaway edges below play.
	for i in range(24):
		var a:=TAU*float(i)/24.+rng.randf_range(-.11,.11)
		var u:=cos(a);var v:=sin(a)
		var m:=maxf(absf(u),absf(v))
		var p:=_top_point(u/m,v/m)
		var q:=Vector3(p.x*.97,p.y-rng.randf_range(.48,.98),p.z*.97)
		var r:=rng.randf_range(.09,.19)
		_rock(stones,q,r,r*.72,rng.randf_range(0.,100.))
	for o in [
		[Vector2(-2.90,2.94),10,.38],[Vector2(-2.44,2.98),8,.32],
		[Vector2(3.07,-2.99),8,.36],[Vector2(-3.06,1.84),6,.35],
		[Vector2(3.04,2.95),6,.29],[Vector2(3.08,-.92),5,.28]
	]:
		var p:Vector2=o[0]
		if _clear_point(p,.105):
			_stems(shrubs,Vector3(p.x,ground_height(p.x,p.y)-.01,p.y),o[1],o[2])
	# Original lone pot of life near the front of the small world.
	var origin:=Vector3(1.25,ground_height(1.25,2.55),2.55)
	_vase(pot,origin,[[.0,.13],[.025,.148],[.23,.18],[.26,.197],[.285,.196],[.287,.171],[.247,.162]],Color("#849198").srgb_to_linear(),36)
	_vase(stones,origin,[[.247,.159],[.247,.001]],Color(.63,.44,.31),28)
	var green:=Color("#659c4e").srgb_to_linear()
	_tube(plant,PackedVector3Array([origin+Vector3.UP*.247,origin+Vector3(.018,.38,0.),origin+Vector3(-.019,.52,.016),origin+Vector3(-.007,.59,.023)]),.016,.005,green,9)
	for o in [[.31,.38,.195],[2.56,.44,.188],[4.23,.51,.139],[1.12,.57,.107]]:
		var offset:=origin+Vector3(0.,o[1],.01)
		_leaf(plant,offset,o[0],o[2],green.lerp(Color("#a3cd70").srgb_to_linear(),o[1]-.2))
	_finish(stones,_shader(CLIFF_SHADER),"RegolithRocksAndPebbles")
	_finish(shrubs,_shader(RIB_SHADER),"SparseDryMartianStems")
	_finish(pot,_shader(RIB_SHADER),"WeatheredLittlePlantBucket")
	var leaf_mat:=StandardMaterial3D.new()
	leaf_mat.vertex_color_use_as_albedo=true
	leaf_mat.roughness=.84
	leaf_mat.cull_mode=BaseMaterial3D.CULL_DISABLED
	_finish(plant,leaf_mat,"LivingGreenSprout")
const DUST_CODE="""
shader_type spatial;
render_mode unshaded,blend_add,cull_disabled,depth_draw_never,fog_disabled,world_vertex_coords;
uniform float clock=0.;
uniform float strength=.45;
uniform vec3 light_position=vec3(1.4,2.95,-1.3);
varying float fade;
void vertex(){
 float seed=fract(sin(float(INSTANCE_ID)*137.58+8.)*43758.5453);
 vec3 phase=vec3(seed*17.,seed*31.,seed*47.);
 vec3 drift=vec3(sin(clock*.29+phase.x)*.19,sin(clock*.19+phase.y)*.28,cos(clock*.24+phase.z)*.17);
 VERTEX+=drift;
 float dist=distance(VERTEX,light_position);
 float cam=distance(VERTEX,CAMERA_POSITION_WORLD);
 fade=(.36+.64*sin(seed*17.+clock*.38)*sin(seed*17.+clock*.38))/(1.+dist*dist*.54);
 fade*=smoothstep(.7,2.0,cam)*(1.-smoothstep(12.,24.,cam));
}
void fragment(){
 float a=1.-smoothstep(.12,.48,length(UV-.5));
 ALBEDO=vec3(.98,.46,.13);
 ALPHA=fade*a*a*strength*.36;
}
"""
const STAR_STREAK_CODE="""
shader_type spatial;
render_mode unshaded,blend_add,cull_disabled,depth_draw_never,fog_disabled;
uniform float strength=0.;
void fragment(){
 float longitudinal=pow(clamp(UV.x,0.,1.),2.5)*(1.-smoothstep(.87,1.,UV.x));
 float width=pow(max(0.,1.-abs(UV.y*2.-1.)),2.6);
 ALBEDO=vec3(.91,.73,.49);
 ALPHA=strength*longitudinal*width*.82;
}
"""
var finale_streak:MeshInstance3D
var streak_mat:ShaderMaterial
var finale_age:=-1.
var previous_stage:=-1
func _build_dust()->void:
	var q:=QuadMesh.new();q.size=Vector2(.031,.035)
	var mm:=MultiMesh.new()
	mm.transform_format=MultiMesh.TRANSFORM_3D
	mm.mesh=q
	mm.instance_count=145
	for i in range(mm.instance_count):
		var p:=Vector3(rng.randf_range(-3.,3.),rng.randf_range(.22,3.8),rng.randf_range(-3.,3.))
		var basis:=Basis(Vector3.UP,rng.randf_range(-PI,PI))*Basis(Vector3.RIGHT,-.54)
		var scale_factor:=rng.randf_range(.58,1.35)
		basis=Basis(basis.x*scale_factor,basis.y*scale_factor,basis.z)
		mm.set_instance_transform(i,Transform3D(basis,p))
	dust_mesh=MultiMeshInstance3D.new()
	dust_mesh.name="QuietWarmDesertDust"
	dust_mesh.multimesh=mm
	dust_mesh.extra_cull_margin=3.
	dust_mesh.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	dust_mat=_inline(DUST_CODE)
	dust_mesh.material_override=dust_mat
	add_child(dust_mesh)
	var ribbon:=QuadMesh.new();ribbon.size=Vector2(6.2,.19)
	finale_streak=MeshInstance3D.new()
	finale_streak.name="DistantFinaleShootingStar"
	finale_streak.mesh=ribbon
	finale_streak.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	streak_mat=_inline(STAR_STREAK_CODE)
	finale_streak.material_override=streak_mat
	finale_streak.visible=false
	add_child(finale_streak)

func animate(t:float,stage:int,glow:float,reduced:bool=false)->void:
	if lamp==null:return
	var dt:=clampf(t-last_t,0.,.14)
	if t<last_t-.08:
		dust_clock=t
		lamp_glow=0.
		finale_age=-1.
		previous_stage=-1
	last_t=t
	dust_clock+=dt*(.27 if reduced else 1.)
	lamp_glow=move_toward(lamp_glow,clampf(glow,0.,1.),dt*2.05)
	lamp.light_energy=10.75+1.08*lamp_glow+(.035*sin(dust_clock*1.7) if not reduced else 0.)
	lamp.light_color=Color("#ffc085").lerp(Color("#ffcd96"),lamp_glow*.64)
	warm_bounce.light_energy=.73+.19*lamp_glow
	world_env.environment.ambient_light_energy=.239+.025*lamp_glow
	cool_fill.light_energy=.40+.026*lamp_glow
	dust_mat.set_shader_parameter("clock",dust_clock)
	dust_mat.set_shader_parameter("strength",(.47+.17*lamp_glow)*(.25 if reduced else 1.))
	if stage>=12 and previous_stage<12:finale_age=0.
	if stage<12:finale_age=-1.
	if finale_age>=0.:finale_age+=dt
	previous_stage=stage
	finale_streak.visible=stage>=12 and not reduced and finale_age>.08 and finale_age<1.42
	if finale_streak.visible:
		var u:=clampf((finale_age-.08)/1.34,0.,1.)
		var from:=Vector3(-72.,-30.,-50.)
		var to:=Vector3(-61.,-36.,-61.)
		var p:=from.lerp(to,u)
		var x:Vector3=(to-from).normalized()
		var n:=(-p).normalized()
		var y:=n.cross(x).normalized()
		var z:=x.cross(y).normalized()
		finale_streak.transform=Transform3D(Basis(x,y,z),p)
		streak_mat.set_shader_parameter("strength",sin(PI*u)*.75)
	else:
		streak_mat.set_shader_parameter("strength",0.)

func get_environment_state()->Dictionary:
	return {"half":HALF,"lamp_position":str(lamp.position),"lamp_energy":lamp.light_energy,"light_glow":lamp_glow,"earth_position":str(earth.position),"dome_panels":panel_count,"open_or_broken_panels":broken_panels,"dome_ribs":rib_count,"raised_decor":decorative_rocks.size(),"shooting_star":finale_streak.visible}
