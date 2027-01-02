extends "res://pilot.gd"
# Maple's hill bicycle. Origin at the ground midpoint. Local forward is -Z.
const WHEEL_R := 0.288
const AXLE := 0.460
const BB := Vector3(0,0.288,0.078)
const CRANK_R := 0.114
const HIP := Vector3(0,0.691,0.157)
const CHERRY := Color("#c32229")
const VERMILION := Color("#ff4831")
const PINE := Color("#066669")
const JADE_PAINT := Color("#0bc5ac")
const TIRES := Color("#202433")
const TREAD := Color("#373a46")
const GRIP := Color("#643826")
const LEATHER := Color("#ad5427")
const SADDLE := Color("#813921")
const GRAPHITE := Color("#25334a")
const STEEL := Color("#8babb9")
const CHROME := Color("#d3e5e3")
const BRASS := Color("#ed9b34")
const LEMON := Color("#ffdc77")
const X := Vector3.RIGHT
const Y := Vector3.UP
const Z := Vector3.BACK
var steer_unit: Node3D
var front_hub: Node3D
var rear_hub: Node3D
var crank: Node3D
var pedal_nodes: Array[Node3D] = []
var shoes: Array[Node3D] = []
var chain_links: MultiMesh
var _moulds: Dictionary = {}
var _coatings: Dictionary = {}
var _shiny: StandardMaterial3D
var _paint: StandardMaterial3D
var _lamp: StandardMaterial3D
var _red_light: StandardMaterial3D
var _last_distance := 0.0
var _rolling_speed := 0.0
var _braking := 0.0
var _wind := 0.0
var _flutter := 0.0

# Intercept the two shoe pivots while the original pilot builds.
func joint(parent: Node3D, title: String, at: Vector3) -> Node3D:
 var n := super.joint(parent,title,at)
 if title == "Shoe":
  shoes.append(n)
 return n

func _part(parent: Node3D, title: String, at: Vector3, coating: StandardMaterial3D) -> Node3D:
 var n := joint(parent,title,at)
 _coatings[n] = coating
 return n

func _stamp(bone: Node3D, tint: Color, arr: Array, center: Vector3, rot: Basis, size: Vector3) -> void:
 var vertices: PackedVector3Array = arr[Mesh.ARRAY_VERTEX]
 var normals: PackedVector3Array = arr[Mesh.ARRAY_NORMAL]
 var idx: PackedInt32Array = arr[Mesh.ARRAY_INDEX]
 var b := bucket(bone)
 var offset := b.vertices.size()
 for i in vertices.size():
  b.vertices.append(center+rot*(vertices[i]*size))
  b.normals.append((rot*(normals[i]/size)).normalized())
  b.colors.append(tint)
 for i in idx:
  b.indices.append(offset+i)

func _rod(bone: Node3D, tint: Color, a: Vector3, end: Vector3, radius: float, resolution := 12) -> void:
 if not _moulds.has(resolution):
  var shape := CylinderMesh.new()
  shape.top_radius = 1.0
  shape.bottom_radius = 1.0
  shape.height = 1.0
  shape.radial_segments = resolution
  _moulds[resolution] = shape.get_mesh_arrays()
 var d := end-a
 var rot := Basis(Quaternion(Y,d.normalized()))
 _stamp(bone,tint,_moulds[resolution],(a+end)*0.5,rot,Vector3(radius,d.length(),radius))

func _box(bone: Node3D, tint: Color, pos: Vector3, size: Vector3, rot := Basis.IDENTITY) -> void:
 if not _moulds.has("box"):
  _moulds["box"] = BoxMesh.new().get_mesh_arrays()
 _stamp(bone,tint,_moulds["box"],pos,rot,size)

func _circle(angle: float, radius: float, lateral := 0.0) -> Vector3:
 return Vector3(lateral,cos(angle)*radius,sin(angle)*radius)

# Lathe an elliptical cross section around the axle, also used for mudguards.
func _ring(bone: Node3D, tint: Color, center: Vector3, radius: float, lateral: float, depth: float, count := 64, start := 0.0, end := TAU, edges := 10) -> void:
 var b := bucket(bone)
 var offset := b.vertices.size()
 for i in count+1:
  var a := lerpf(start,end,float(i)/count)
  var normal := _circle(a,1.0)
  for j in edges:
   var u := TAU*j/edges
   b.vertices.append(center+normal*(radius+cos(u)*depth)+X*(sin(u)*lateral))
   b.normals.append((normal*cos(u)/depth+X*sin(u)/lateral).normalized())
   b.colors.append(tint)
   if i > 0:
    var q := offset+(i-1)*edges+j
    var r := q+1 if j+1<edges else q-edges+1
    b.indices.append_array(PackedInt32Array([q,r,q+edges,r,r+edges,q+edges]))

func _curve(bone: Node3D, c: Color, a: Vector3, b: Vector3, d: Vector3, e: Vector3, radius: float, steps := 14) -> void:
 var prev := a
 for j in range(1,steps+1):
  var p := a.bezier_interpolate(b,d,e,float(j)/steps)
  var ext := (p-prev).normalized()*radius*.16
  _rod(bone,c,prev-ext,p+ext,radius,8)
  prev = p

func _wheel(hub: Node3D, front: bool) -> void:
 var metal := _part(hub,"Spokes",O,_shiny)
 _ring(hub,TIRES,O,.257,.033,.031,76,0.0,TAU,16)
 _ring(metal,GRAPHITE,O,.225,.022,.014)
 _ring(metal,BRASS,O,.217,.019,.004)
 for s: float in [-1.0,1.0]:
  _ring(hub,IVORY,X*.028*s,.244,.003,.007,72)
  _ring(hub,LEATHER,X*.029*s,.25,.003,.003,72)
  _ring(metal,CHROME,X*.018*s,.228,.006,.004,72)
  _rod(metal,STEEL,X*.023*s,X*.03*s,.034,20)
  _rod(metal,GOLD,X*.06*s,X*.071*s,.018,6)
 for j in 44:
  var a := TAU*j/44.0
  for s: float in [-1.0,1.0]:
   var tread := Basis(X,a)*Basis(Y,s*.38)
   _box(hub,TREAD,_circle(a,.2834,s*.012),Vector3(.022,.007,.014),tread)
  _box(hub,Color("#2e3041"),_circle(a+.06,.2855),Vector3(.017,.004,.009),Basis(X,a+.06)*Basis(Y,-.23))
 for j in 24:
  var a := TAU*j/24.0
  var sign_x := -1.0 if j%2==0 else 1.0
  var spoke := _circle(a-.49*sign_x,.029,sign_x*.027)
  var rim := _circle(a,.219)
  _rod(metal,CHROME,spoke,rim,.0017,6)
  _rod(metal,BRASS,rim.lerp(spoke,.06),rim,.004,6)
  if j%12==3:
   _box(hub,LEMON,_circle(a,.161),Vector3(.012,.023,.051),Basis(X,a))
 _rod(metal,PINE,X*-.055,X*.055,.023,18)
 _rod(metal,STEEL,X*-.063,X*.063,.011)
 _rod(metal,GRAPHITE,Vector3(0,.21,0),Vector3(0,.182,0),.004)
 _ring(metal,STEEL,-X*.039,.076,.003,.009,42)
 for j in 6:
  var a := TAU*j/6.0
  _rod(metal,GRAPHITE,_circle(a,.017,-.039),_circle(a+.37,.076,-.039),.006,7)
 if not front:
  _ring(metal,GRAPHITE,X*.061,.048,.005,.009,34)
  _rod(metal,STEEL,X*.049,X*.058,.042,22)

func _frame(frame: Node3D, metal: Node3D) -> void:
 var collar := Vector3(0,.495,.143)
 var upper := Vector3(0,.581,-.348)
 var lower := Vector3(0,.467,-.39)
 _rod(frame,CHERRY,BB,collar,.031,20)
 _rod(frame,VERMILION,BB,lower,.032,20)
 _rod(frame,CHERRY,collar,upper,.023,20)
 _rod(frame,JADE_PAINT,lower,upper,.039,20)
 for end in [upper,lower]:
  _rod(metal,BRASS,end,end+(upper-lower).normalized()*.014,.042,24)
 for u: float in [.14,.19,.71,.76,.81]:
  _rod(metal,LEMON,BB.lerp(lower,u),BB.lerp(lower,u+.018),.033)
 _rod(frame,PINE,BB.lerp(lower,.26),BB.lerp(lower,.68),.033)
 _rod(frame,JADE_PAINT,BB.lerp(lower,.29),BB.lerp(lower,.654),.034)
 for s: float in [-1.0,1.0]:
  var hub := Vector3(.054*s,WHEEL_R,AXLE)
  _rod(frame,CHERRY,BB+X*.037*s,hub,.014)
  _rod(frame,VERMILION,collar+X*.014*s,hub,.012)
  _rod(metal,BRASS,hub,hub.lerp(collar,.125),.017)
  _rod(metal,STEEL,hub,hub+Vector3(-.016*s,.121,.257),.0036)
  _curve(frame,IVORY,BB.lerp(lower,.29)+X*.034*s,BB.lerp(lower,.49)+Vector3(.034*s,.036,0),BB.lerp(lower,.51)+Vector3(.034*s,-.033,0),BB.lerp(lower,.67)+X*.034*s,.0035)
 _rod(metal,CHROME,collar,Vector3(0,.558,.162),.018)
 _rod(metal,BRASS,collar,collar+Y*.017,.033)
 _rod(metal,GRAPHITE,Vector3(0,.536,.087),Vector3(0,.536,.203),.011)
 oval(frame,SADDLE,Vector3(0,.559,.172),Vector3(.132,.039,.106),O,0.0,22)
 oval(frame,LEATHER,Vector3(0,.576,.172),Vector3(.128,.028,.109),O,0.0,22)
 oval(frame,SADDLE,Vector3(0,.56,.075),Vector3(.061,.027,.114),O,0.0,20)
 for j in 9:
  var a := j*.36-1.44
  oval(metal,BRASS,Vector3(.128*sin(a),.56,.172+.104*cos(a)),Vector3(.006,.006,.006),O,0.0,8)
 var axle := Vector3(0,WHEEL_R,AXLE)
 _ring(frame,PINE,axle,.303,.042,.008,49,-.795,1.29)
 _ring(frame,JADE_PAINT,axle,.308,.04,.006,49,-.795,1.29)
 _ring(metal,BRASS,axle,.314,.004,.0025,49,-.795,1.29,6)
 _box(frame,GRAPHITE,axle+_circle(1.26,.314),Vector3(.088,.044,.035),Basis(X,-.33))

func _handlebar(fork: Node3D, metal: Node3D) -> void:
 var crown := Vector3(0,.319,.121)
 var stem := Vector3(0,.5,.086)
 _ring(fork,CHERRY,O,.307,.043,.009,38,-.91,1.011)
 _ring(metal,BRASS,O,.316,.004,.003,38,-.91,1.011,6)
 _rod(metal,CHROME,crown,Vector3(0,.446,.16),.021)
 _rod(metal,GRAPHITE,Vector3(0,.443,.16),stem,.024)
 _rod(metal,BRASS,-X*.043+stem,X*.043+stem,.026)
 for s: float in [-1.0,1.0]:
  var axle := X*.056*s
  _curve(fork,JADE_PAINT,axle,Vector3(.063*s,.104,.036),Vector3(.061*s,.244,.094),crown+X*.024*s,.019)
  _rod(metal,BRASS,axle,Vector3(.058*s,.065,.021),.021)
  _rod(metal,STEEL,axle,axle+Vector3(-.022*s,.163,-.207),.0036)
  var grip := Vector3(.188*s,.548,.164)
  _curve(metal,CHROME,stem,Vector3(.167*s,.5,.067),Vector3(.116*s,.548,.164),grip,.016)
  _rod(metal,BRASS,grip,grip+X*.166*s,.024)
  _rod(fork,GRIP,grip+X*.011*s,grip+X*.153*s,.026)
  for j in 8:
   var p := grip+X*s*(.018+.018*j)
   _rod(fork,LEATHER,p,p+X*.012*s,.0267)
  _rod(metal,GRAPHITE,grip+X*.166*s,grip+X*.172*s,.019)
  _curve(metal,GRAPHITE,grip,grip+Vector3(.017*s,.008,-.094),grip+Vector3(.061*s,0,-.089),grip+Vector3(.13*s,0,-.066),.006)
  _curve(fork,GRAPHITE,grip,grip+Vector3(.15*s,-.24,-.286),Vector3(-s*.151,.34,-.08),Vector3(-s*.015,.294,.102),.005,22)
 _curve(fork,GRAPHITE,Vector3(-.013,.294,.102),Vector3(-.09,.28,.105),Vector3(-.11,.145,.081),Vector3(-.061,.078,.042),.004)
 _box(fork,CHERRY,Vector3(-.055,.071,.04),Vector3(.032,.043,.05))
 var lamp := Vector3(0,.373,.029)
 _rod(metal,GRAPHITE,lamp,lamp+Z*.093,.053,24)
 _rod(metal,BRASS,lamp,lamp-Z*.025,.058,28)
 _rod(metal,NAVY,lamp-Z*.025,lamp-Z*.03,.052,28)
 var glass := _part(steer_unit,"Headlight",lamp,_lamp)
 oval(glass,MILK,Vector3(0,0,-.032),Vector3(.045,.045,.017),O,0.0,26)
 _rod(metal,BRASS,Vector3(.149,.535,.117),Vector3(.149,.583,.117),.009)
 oval(metal,GOLD,Vector3(.149,.586,.117),Vector3(.045,.035,.046))
 _rod(metal,GRAPHITE,Vector3(.149,.61,.117),Vector3(.149,.626,.117),.009)

func _chain_point(distance: float) -> Vector3:
 # Continuous path of two straight runs and two tangent arcs.
 var offset := AXLE-BB.z
 const BIG := .091
 const SMALL := .048
 var theta := asin((BIG-SMALL)/offset)
 var run := offset*cos(theta)
 var small_arc := SMALL*(PI-2.0*theta)
 var loop := 2.0*run + small_arc + BIG*(PI+2.0*theta)
 var d := fposmod(distance,loop)
 var b := BB+X*.079
 var r := Vector3(.079,WHEEL_R,AXLE)
 if d < run:
  return (b+_circle(theta,BIG)).lerp(r+_circle(theta,SMALL),d/run)
 d -= run
 if d < small_arc:
  return r+_circle(theta+d/SMALL,SMALL)
 d -= small_arc
 if d < run:
  return (r+_circle(PI-theta,SMALL)).lerp(b+_circle(PI-theta,BIG),d/run)
 return b+_circle(PI-theta+(d-run)/BIG,BIG)

func _transmission(metal: Node3D) -> void:
 _rod(metal,GRAPHITE,BB-X*.093,BB+X*.093,.042,22)
 _rod(metal,BRASS,Vector3(.046,WHEEL_R,AXLE),Vector3(.083,WHEEL_R,AXLE),.023)
 _ring(metal,STEEL,Vector3(.078,WHEEL_R,AXLE),.045,.005,.006,28)
 _ring(crank,GRAPHITE,X*.079,.083,.006,.012,50)
 _ring(crank,BRASS,X*.086,.08,.003,.003,50)
 for i in 6:
  var a := TAU*i/6.0
  _rod(crank,BRASS,_circle(a,.019,.081),_circle(a+.24,.078,.081),.009)
  _rod(crank,CHROME,_circle(a,.064,.081),_circle(a,.064,.094),.006,6)
 for i in 2:
  var s := -1.0 if i == 0 else 1.0
  var end := X*s*.1+Y*s*CRANK_R
  _rod(crank,CHROME,X*.1*s,end,.013)
  _rod(crank,GRAPHITE,end-X*s*.006,end+X*s*.066,.012)
  var platform := _part(self,"Platform",O,_shiny)
  _box(platform,GRAPHITE,O,Vector3(.11,.022,.084))
  _box(platform,LEMON,Vector3(s*.055,0,0),Vector3(.006,.015,.059))
  _box(platform,CHERRY,Vector3(0,0,.042),Vector3(.089,.014,.005))
  pedal_nodes.append(platform)
 chain_links = MultiMesh.new()
 chain_links.transform_format = MultiMesh.TRANSFORM_3D
 chain_links.use_colors = true
 var link := BoxMesh.new()
 link.size = Vector3(.011,.009,.018)
 link.material = _shiny
 chain_links.mesh = link
 chain_links.instance_count = 72
 for j in 72:
  chain_links.set_instance_color(j,GRAPHITE if j%2==0 else STEEL)
 var inst := MultiMeshInstance3D.new()
 inst.multimesh = chain_links
 add_child(inst)

func _coat(metallic: float, rough: float, emit := Color.BLACK) -> StandardMaterial3D:
 var mat := _fabric.duplicate() as StandardMaterial3D
 mat.roughness = rough
 mat.metallic = metallic
 if emit != Color.BLACK:
  mat.emission_enabled = true
  mat.emission = emit
  mat.emission_energy_multiplier = 2.2
 return mat

# Defer the pilot's initial bake until the stitched cuffs, shoes and
# flight jacket have been added, so each joint still uses one mesh.
var _dressing := false
func bake() -> void:
 if not _dressing:
  super.bake()

func setup() -> void:
 if torso != null:
  return
 _dressing=true
 super.setup()
 _dressing=false
 _shiny = _coat(.47,.293)
 _paint = _coat(.103,.363)
 _lamp = _coat(.05,.18,Color("#ffe294"))
 _red_light = _coat(.07,.21,Color("#ff3330"))
 var frame := _part(self,"Lacquer frame",O,_paint)
 var metal := _part(self,"Hardware",O,_shiny)
 steer_unit = joint(self,"Steering",Vector3(0,WHEEL_R,-AXLE))
 front_hub = joint(steer_unit,"Front wheel",O)
 rear_hub = joint(self,"Rear wheel",Vector3(0,WHEEL_R,AXLE))
 crank = _part(self,"Chainset",BB,_shiny)
 _wheel(front_hub,true)
 _wheel(rear_hub,false)
 _frame(frame,metal)
 _mailbags(frame,metal)
 _dress(metal)
 _handlebar(_part(steer_unit,"Fork",O,_paint),_part(steer_unit,"Bar",O,_shiny))
 _transmission(metal)
 _scarves()
 bake()
 _brush_material()
 _footprint30()
 for n: Node3D in _coatings:
  for child in n.get_children():
   if child is MeshInstance3D:
    child.material_override = _coatings[n]
 _coatings.clear()
 _moulds.clear()
 pedal(0.0,0.0,0.0,0.0,0.0,0.0)

# One continuous bias-cut panel. Geometry in the bicycle frame lets the
# cloth shed the rider's shoulder twist and retain some world-down weight.
var _cape30: ShaderMaterial
var _cloth_bone30: Node3D
var _line30:=PackedVector3Array()
var _flow30:=PackedVector3Array()
var _last_anchor30:=Vector3.ZERO
var _last_wind30:=0.
var _flutter30:=0.
const CLOTH_STEP30:=.0802

func _scarves() -> void:
 _cloth_bone30=joint(scarf_anchor,"Wind mantle",O)
 _cape30=ShaderMaterial.new()
 _cape30.shader=preload("res://rider30_cloak.gdshader")
 var cloth:=SurfaceTool.new()
 cloth.begin(Mesh.PRIMITIVE_TRIANGLES)
 for row in 65:
  for col in 33:
   var u:=row/64.
   var v:=col/32.
   cloth.set_uv(Vector2(v,u))
   cloth.set_normal(Y)
   cloth.add_vertex(Vector3(-.73*u+(v-.5)*.51,-.45*u,.94*u))
   if row>0 and col>0:
    var a:=row*33+col
    for ix: int in [a-34,a-33,a-1,a-1,a-33,a]:
     cloth.add_index(ix)
 var surface:=MeshInstance3D.new()
 _cloth_bone30.add_child(surface)
 surface.mesh=cloth.commit()
 surface.material_override=_cape30
 surface.extra_cull_margin=2.
 surface.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_DOUBLE_SIDED
 _line30.resize(17)
 _flow30.resize(17)

func _mantle30(dt:float, pump:float, wing:float) -> void:
 var frame:=torso.transform*spine.transform
 var base:=frame*scarf_anchor.position
 _cloth_bone30.basis=frame.basis.inverse()
 var tick:=clampf(dt,0.,.084)
 var cold:=dt<=.00001 or _last_anchor30.distance_to(base)>.41
 var speed:=clampf(_wind*.86+.23*_flight30+.12*wing,0.,1.)
 var gust:=_load-_wind_lag
 var pressure:=clampf((_wind-_last_wind30)*12.,-.5,.5)
 _last_wind30=_wind
 _flutter30+=tick*(2.57+4.16*speed+.61*pump)
 var sub:=maxi(1,ceili(tick*90.))
 var h:=tick/sub
 var move:=(_last_anchor30-base)/sub
 _last_anchor30=base
 var effective_bank:=_counter*(1.-.43*_flight30)
 var rot:=Basis(Z,effective_bank*.61)
 var slack:=1.-speed
 var wave:=_flutter30+.28*sin(.71*_flutter30)
 var bias:=Vector3.ZERO
 var guides:=PackedVector3Array()
 guides.resize(17)
 # Follow the shoulders at the nape. Gravity takes over down the
 # panel. Only the outer folds feel the full low-pressure wake.
 for j in range(1,17):
  var u:=j/16.
  var f:=smoothstep(0.,.52,u)
  var corner:=smoothstep(.28,1.,u)
  var side:=-1.03+.526*u-.31*_wind_lag*corner-.131*gust
  var fall:=.223+.124*f+(.164+.93*slack)*corner+.19*_brake_dip
  fall+=.092*slack+.101*_squat30-.109*_flight30-.38*wing
  var back:=.94+.225*u-.373*slack*corner
  side-=.046*slack+.109*corner*sin(wave*.61-5.*u)
  var up:=(.071+.29*speed)*sin(wave-7.6*u)+(.043+.091*speed)*sin(1.44*wave-10.46*u)
  var ray:=rot*Vector3(side,-fall+f*up+.07*pump+.091*pressure,back)
  var slope:=ray.normalized()
  bias+=slope*CLOTH_STEP30
  guides[j]=bias
  if cold:
   _line30[j]=bias
   _flow30[j]=O
 if not cold:
  for k in sub:
   for j in range(1,17):
    var u:=j/16.
    var position0:=_line30[j]+move*(.76*u+.095)
    var prior:=_line30[j-1]
    var target:=guides[j]*.55+(prior+guides[j]-guides[j-1])*.45
    var vel:=_flow30[j]
    vel+=(target-position0)*(462.-306.*u)*h
    vel*=exp(-h*(19.-8.4*u))
    var p:=position0+vel*h
    var dir:=(p-prior).normalized()
    var next:=prior+dir*CLOTH_STEP30
    # Keep the mid-width of the cloth outside the carrier, even at rest.
    var drape:=smoothstep(.16,.68,u)
    next.x=minf(next.x,-.188*drape)
    var free_edge:=smoothstep(.58,1.,u)
    next.y=maxf(next.y,.674-base.y+.154*(1.-drape)-free_edge*(.105+.285*slack))
    _flow30[j]=((next-position0)/h).limit_length(3.8)
    _line30[j]=next
 _cape30.set_shader_parameter("nodes",_line30)
 _cape30.set_shader_parameter("clock",_flutter30)
 _cape30.set_shader_parameter("pace",speed)
 _cape30.set_shader_parameter("twist",_wind_lag+.26*gust)
 _cape30.set_shader_parameter("bank",effective_bank)
 _cape30.set_shader_parameter("neck_axis",frame.basis.x)
 _cape30.set_shader_parameter("neck_rear",frame.basis.z)

# External ramps use normalized envelopes and retain ownership of the
# bicycle pivot. The default riding modes need no changes.
var crouch30:=0.
var flight30:=0.
var stand30:=false
var _squat30:=0.
var _flight30:=0.
var _recover30:=0.
var _support30:=0.
var _still30:=0.
var _ground_y30:=.09
var _toe30:=Basis(Y,.286)*Basis(X,-.62)
var _brush_roll30:=0.
var _brush_speed30:=0.
func _footprint30() -> void:
 # Once per rig, solve the ground level from the actual tread geometry.
 _ground_y30=0.
 for child in shoes[0].get_children():
  if child is MeshInstance3D:
   var data:Array=child.mesh.surface_get_arrays(0)
   for v: Vector3 in data[Mesh.ARRAY_VERTEX]:
    _ground_y30=maxf(_ground_y30,-(_toe30*(child.transform*v)).y)

func _weight30(dt:float,speed:float) -> void:
 var h:=minf(dt,.085)
 var air:=clampf(flight30,0.,1.)
 var hold:=clampf(crouch30,0.,1.)*(1.-air)
 if h<=.00001:
  _recover30=0.
  _flight30=air
  _squat30=hold
  _support30=0.
  _still30=0.
  return
 _flight30=lerpf(_flight30,air,1.-exp(-33.*h))
 _squat30=lerpf(_squat30,hold,1.-exp(-19.*h))
 _recover30=lerpf(_recover30,clampf((_flight30-air)*13.,0.,1.)*(1.-smoothstep(.02,.34,air)),1.-exp(-h*18.))
 var parking:=stand30 and speed<.46 and _spin<.17 and absf(_counter)<.16 and maxf(air,lifted)<.01
 _still30=_still30+h if parking else 0.
 _support30=move_toward(_support30,1. if _still30>.16 else 0.,(3.13 if parking else 6.83)*h)

func _prop30() -> void:
 # Out over the platform first, then down onto the ball of the foot.
 var foot:=shoes[0]
 var u:=_support30
 var side:=smoothstep(.0,.63,u)
 var plant:=smoothstep(.34,1.,u)
 var p:=foot.position
 p.x=lerpf(p.x,-.308,side)
 p.y=lerpf(p.y,_ground_y30,plant)+.038*sin(PI*smoothstep(.0,.61,u))
 p.z=lerpf(p.z,.115,plant)
 foot.transform=Transform3D(foot.basis.slerp(_toe30,plant),p)

# The contact frame coincides with the bar axis, not the wrist bone.
# Finger curls and thumb stay in this frame while the sleeve swivels.
var gloves: Array[Node3D] = []
const WRIST := Vector3(0,.046,.037)
func _pilot_glove(hand: Node3D, side: float) -> void:
 var palm := joint(hand,"Handlebar grip",Vector3(0,-.177,0))
 gloves.append(palm)
 oval(hand,DEEP,Vector3(0,-.123,0),Vector3(.073,.045,.074))
 oval(hand,GOLD,Vector3(0,-.133,0),Vector3(.072,.009,.074),O,0.,14)
 oval(hand,DARK,Vector3(0,-.162,0),Vector3(.051,.044,.049))
 oval(palm,PAW,WRIST,Vector3(.058,.038,.043),O,0.,17)
 oval(palm,DARK,Vector3(0,.045,.002),Vector3(.065,.034,.049),O,0.,18)
 oval(palm,BELT,Vector3(0,.07,.011),Vector3(.054,.013,.031),O,0.,14)
 oval(palm,PIPING,Vector3(0,.079,.011),Vector3(.025,.005,.012),O,0.,10)
 oval(palm,GOLD,Vector3(0,.082,.011),Vector3(.01,.005,.01),O,0.,9)
 oval(palm,PAW,Vector3(-.046*side,.004,.038),Vector3(.022,.04,.019),Vector3(.31,0,.23*side),0.,13)
 for j in range(-1,2):
  var x := j*.037
  # Fingers bend around the 26.7 mm grip and tuck in below it.
  oval(palm,PAW,Vector3(x,.027,-.031),Vector3(.021,.037,.017),Vector3(.539,0,0),0.,13)
  oval(palm,DARK,Vector3(x,-.002,-.042),Vector3(.02,.026,.017),Vector3(-.28,0,0),0.,12)
  oval(palm,PAW,Vector3(x,-.026,-.026),Vector3(.018,.014,.021),Vector3(-.721,0,0),0.,11)
  oval(palm,PATINA,Vector3(x,-.035,-.018),Vector3(.013,.006,.013),O,0.,9)

# The outer pivot already carries the actual roll. Both angles are in radians,
# right positive. Supply once before pedal(); legacy callers keep steer alone.
var _has_corner := false
var _fork_input := 0.
var _roll_input := 0.
var _lever := 0.
var _load := 0.
var _counter := 0.
var _look := 0.
var _roll_rush := 0.
var _wind_lag := 0.
var _lag_speed := 0.
var _brake_dip := 0.
var _accel := 0.
var _bar_turn := 0.
func corner(fork_rad: float, bank_rad: float, brake: float = 0.0) -> void:
 _has_corner = true
 _fork_input = clampf(fork_rad,-.69,.69)
 _roll_input = clampf(bank_rad,-.86,.86)
 _lever = clampf(brake,0.,1.)

func _balance(dt: float, steer: float, speed: float) -> void:
 var fork := _fork_input if _has_corner else steer*(.38-.16*_wind)
 var bank := _roll_input if _has_corner else .405*steer*_wind
 var aim := clampf(.49*steer+.46*bank+.46*fork,-1.,1.)
 var demand := clampf(bank*1.75+.19*steer,-1.,1.)*(1.-.49*lifted)
 var brake_input := maxf(_braking,_lever if _has_corner else 0.)
 var tick := minf(dt,.09)
 if dt<=.0001:
  _load=demand
  _counter=bank
  _look=aim
  _roll_rush=0.
  _brake_dip=brake_input
  _accel=0.
  _wind_lag=demand
  _lag_speed=0.
 else:
  # Head leads, shoulders follow, the cloth and tail reverse last.
  _look=lerpf(_look,aim,1.-exp(-14.*tick))
  _counter=lerpf(_counter,bank,1.-exp(-9.*tick))
  _roll_rush=lerpf(_roll_rush,clampf(4.1*(bank-_counter),-1.,1.),1.-exp(-16.*tick))
  _load=lerpf(_load,demand,1.-exp(-7.7*tick))
  _brake_dip=lerpf(_brake_dip,brake_input,1.-exp(-10.*tick))
  _accel=lerpf(_accel,clampf((speed-_rolling_speed)*.51,-1.,1.),1.-exp(-6.*tick))
  var n := maxi(1,ceili(90.*tick))
  var h := tick/n
  for k in n:
   _lag_speed+=(56.*(demand-.48*_roll_rush-_wind_lag)-10.2*_lag_speed)*h
   _wind_lag+=_lag_speed*h
 _bar_turn=fork
 _has_corner=false

# Unequal two-link IK. Above reach we share the extra length, never move
# the contact. The bend pole is expressed in the bicycle's frame.
func _hinge(start: Vector3, target: Vector3, guide: Vector3, first: float, second: float) -> Vector3:
 var path := target-start
 var dist := maxf(.00001,path.length())
 var axis := path/dist
 var plane := guide-axis*guide.dot(axis)
 if plane.length_squared()<.000001:
  plane=axis.cross(Y if absf(axis.y)<.8 else Z)
 var extension := maxf(1.,dist*1.013/(first+second))
 var a := first*extension
 var b := second*extension
 var along := clampf(.5*(dist+(a*a-b*b)/dist),0.,a)
 return start+axis*along+plane.normalized()*sqrt(maxf(.000001,a*a-along*along))

func _hand(i: int, greet: float) -> void:
 var s := -1.0 if i==0 else 1.0
 var hello := clampf(greet,0.,1.) if i==1 else 0.
 var back := torso.transform*spine.transform
 var base := back*shoulders[i].position
 var contact := steer_unit.transform*Transform3D(Basis.IDENTITY,Vector3(.266*s,.548,.164))
 var wrist := contact*WRIST
 var roll := _load*s
 var folded := smoothstep(.12,.59,s*_bar_turn)
 var knee_up := smoothstep(.46,.648,(ankles[i].transform*Vector3(0,.5,0)).y)
 var clearance := folded*knee_up
 var pole := Vector3(s*(.741+.157*roll+.73*clearance+.26*_squat30),-.515+.2*_brake_dip+.91*clearance+.173*_squat30,.74+.23*roll-.23*clearance)
 var elbow := _hinge(base,wrist,pole,.187,.18)
 var palm_rot := contact.basis
 if hello>0.:
  var wave := sin(t*9.1)
  var lift := (Y+Vector3(.58,0,-.81)*(.67+.446*wave)).normalized()
  var fore_dir := (wrist-elbow).normalized()
  var reach := lerpf(wrist.distance_to(elbow),.19,hello)
  # Sweep outward first. This keeps the paw away from the cheek.
  var upper_guide := Vector3(.21,.045,-.012)
  var upper_dir := (elbow-base).normalized().slerp(upper_guide.normalized(),hello)
  elbow=base+upper_dir*lerpf(elbow.distance_to(base),upper_guide.length(),hello)
  var opening := Vector3(1.,.006,-.2).normalized()
  var swing := fore_dir.slerp(opening,hello).slerp(opening.slerp(lift,hello),hello)
  wrist=elbow+swing*reach
  palm_rot=palm_rot.slerp(Basis.from_euler(Vector3(-1.14,-.68,-.26+.37*wave)),hello)
 var upper := _down_arm(elbow-base,.184)
 var lower := _down_arm(wrist-elbow,.18)*Basis(Y,PI)
 shoulders[i].basis=back.basis.inverse()*upper
 elbows[i].transform=Transform3D(upper,base).affine_inverse()*Transform3D(lower,elbow)
 gloves[i].transform=Transform3D(lower,elbow).affine_inverse()*Transform3D(palm_rot,wrist-palm_rot*WRIST)

func _down_arm(delta: Vector3, length: float) -> Basis:
 var y := -delta.normalized()
 var z := (X if absf(y.x)<.981 else Z).cross(y).normalized()
 return Basis(y.cross(z),y*delta.length()/length,z)

var lifted:=0.
var aero_power:=0.
var dive:=0.
var spring:=0.
func soar(amount:float,energy:float,drop:float,compression:float):
 lifted=amount
 aero_power=energy
 dive=drop
 spring=compression

func pedal(dt: float, meters: float, cadence: float, steer: float, effort: float, greet: float) -> void:
 var speed := absf(meters-_last_distance)/maxf(.001,dt)
 _last_distance = meters
 if dt>.0001 and speed<30.0:
  var brake := smoothstep(.26,.94,_rolling_speed-speed)*(1.-lifted)
  _braking=lerpf(_braking,brake,1.-exp(-dt*(15. if brake>_braking else 4.6)))
  _rolling_speed=lerpf(_rolling_speed,speed,1.-exp(-dt*5.4))
 elif dt<=.0001:
  speed=0.
  _rolling_speed=0.
  _braking=0.
 _wind = lerpf(_wind,clampf(speed*.128,0,1),1.0-exp(-dt*4.0))
 t += dt
 var speed_stroke := minf(1.,absf(cadence-_last_stroke)/maxf(.0001,dt)*.23)
 _last_stroke=cadence
 _spin=lerpf(_spin,speed_stroke,1.-exp(-12.*dt))
 _pressure=lerpf(_pressure,_spin*effort*(1.-greet)*(1.-lifted),1.-exp(-8.*dt))
 _slip=lerpf(_slip,steer,1.-exp(-6.*dt))
 _flutter+=dt*(3.05+3.1*_wind+1.4*aero_power)
 _wag+=dt*(3.16+.53*_wind-.7*lifted)
 _balance(dt,steer,speed)
 _weight30(dt,speed)
 var pose_load := _load*(1.-.71*greet)
 _red_light.emission_energy_multiplier=1.57+4.2*_brake_dip
 var pedal_beat := cos(cadence-.39)
 var pedal_sway := sin(cadence-.22)*_spin
 var brace := clampf(.83*_pressure+.29*maxf(0.,_accel),0.,1.)*(1.-greet)
 var air_sway := sin(_wag*.81)*lifted
 # A steering column canted along the head tube. Calibrate the actual
 # projected wheel heading, and keep the axle on the bicycle centreline.
 const RAKE := .353
 var fork_axis := Vector3(0,cos(RAKE),sin(RAKE))
 var yaw := -atan(tan(_bar_turn)/cos(RAKE))
 steer_unit.basis=Basis(fork_axis,yaw)
 var damping_step := clampf(dt,0.,.06)
 _spring_rate+=damping_step*(53.*(spring*.16+_load*.059-pedal_beat*_pressure*.021-_flap)-9.4*_spring_rate)
 _flap=clampf(_flap+_spring_rate*damping_step,-.094,.094)
 _brush_shader.set_shader_parameter("seconds",t)
 _brush_shader.set_shader_parameter("speed",_wind)
 _brush_shader.set_shader_parameter("bank",_wind_lag)
 var flight_cover := smoothstep(.0,.27,lifted)
 _brush_shader.set_shader_parameter("hop",flight_cover)
 _brush_shader.set_shader_parameter("whip",_flap*8.0)
 var bob := sin(cadence*2.0-.43)*_spin
 var push := pedal_beat*_pressure
 # Shift over the active pedal, drop the inside shoulder and resist
 # braking at the wrists. Hips stay on the saddle even at full lean.
 var lean := .369+effort*.268-.185*greet+.038*bob*brace-.135*lifted+.18*dive+.13*aero_power+.115*spring
 lean+=.064*_brake_dip+.041*absf(_load)+.041*_accel
 var compression:=minf(1.,_squat30+.56*_recover30)
 var plant:=smoothstep(.04,.93,_support30)
 var charge:=compression*(1.-plant)
 lean+=.242*charge+.067*_flight30+.019*absf(pose_load)-.097*plant
 lean=minf(lean,.914)
 var swing := pedal_sway*(.008+.026*brace)+.032*pose_load-.007*air_sway
 var hip_roll := -.071*pedal_sway*brace-.057*pose_load+.012*air_sway
 rear_hub.rotation.x = -meters/WHEEL_R
 front_hub.rotation.x = -meters/WHEEL_R
 crank.rotation.x = -cadence
 torso.position=HIP+Vector3(swing,.007*effort+.014*brace*(1.+bob)+.003*sin(t*4.3),-.029*effort-.008*push)
 torso.position+=Vector3(-.014*lifted*steer,.044*lifted-.053*spring+.031*aero_power-.014*_brake_dip,-.029*dive-.033*aero_power+.022*_brake_dip)
 torso.position+=Vector3(-.091*plant+.023*_flight30*_slip,-.035*plant-.045*charge+.072*_flight30,.036*charge-.074*_flight30-.016*plant)
 torso.basis=Basis(Z,hip_roll+.077*plant)*Basis(Y,.067*push+.105*plant)
 var press := -.167*pose_load-.041*_roll_rush+.028*air_sway
 spine.rotation=Vector3(-lean,-.179*_look*(1.-greet)-.53*greet-.022*push,press+.025*pedal_sway*brace)
 # Aim into the exit. A partial counter-roll keeps the horizon readable.
 var gaze_yaw := -.51*_look*(1.-greet)-2.17*greet+.041*sin(t*2.37)-.028*push
 var gaze_pitch := -.183*lean+.072*greet+.026*sin(t*3.17)+.019*bob
 gaze_pitch+=-.058*charge+.093*_flight30
 var gaze_roll := .49*_counter*(1.-greet)+.094*greet*cos(t*5.4)-.022*push
 skull.position.y=.45-.038*charge+.011*_flight30
 var gaze:=Basis(Z,gaze_roll)*Basis(Y,gaze_yaw)*Basis(X,gaze_pitch)
 # Yield the crouch to the inner bar in a hairpin. Keep eye tracking
 # independent of the shoulder correction, and never move the grip.
 if compression+_flight30>.00001:
  var end_l:=steer_unit.transform*Vector3(-.266,.548,.164)
  var end_r:=steer_unit.transform*Vector3(.266,.548,.164)
  for iteration in 4:
   var face:=torso.transform*spine.transform*skull.position+gaze.y*.127
   var pad_space:=minf(face.distance_to(end_l),face.distance_to(end_r))
   if pad_space>.319:break
   spine.rotation.x+=minf(.107,(.32-pad_space)*2.45)
 skull.basis=(torso.basis*spine.basis).inverse()*gaze
 var blink := smoothstep(.974,.995,cos(t*1.88+2.11+.33*sin(t*1.81)))
 for i in 2:
  var s := -1.0 if i==0 else 1.0
  # Phase zero is top dead centre for each side. A level shoe in the
  # power stroke rolls toe down as it clears the bottom of the arc.
  var phase := cadence+(PI if i==0 else 0.)
  var power := .5+.5*sin(phase)
  var pitch := -.049+_spin*(.155*sin(phase-.27)-.041*cos(2.*phase-.47)-.036)
  pitch+=.042*brace*power-.068*_brake_dip-.045*lifted
  var p := crank.transform*Vector3(.164*s,s*CRANK_R,0)
  var pad := Transform3D(Basis(X,pitch),p)
  pedal_nodes[i].transform=pad
  shoes[i].transform=pad*Transform3D(Basis(Y,-.063*s),Vector3(0,.06,.022))
  if i==0 and _support30>0.:
   _prop30()
  var ankle := shoes[i].transform*Vector3(0,.045,.013)
  var hip := torso.transform*Vector3(s*.104,0,0)
  var steer_clearance := smoothstep(.15,.578,s*_bar_turn)*smoothstep(.225,.39,p.y)
  var knee_out := maxf(.021,.225+.081*_load*s-.37*steer_clearance)
  knee_out+=(.13*charge+.184*plant+.115*_flight30)*(1.-steer_clearance)
  # A sharply folded bar can pass directly over the rising knee.
  # Tuck that thigh toward the frame; the shin remains on its pedal.
  knee_out-=.157*smoothstep(.511,.689,s*_bar_turn)*steer_clearance
  var knee := _hinge(hip,ankle,Vector3(knee_out*s,.03,-1),.219,.224)
  if knee.x*s<.126:
   knee=_hinge(hip,ankle,Vector3((knee_out+(.126-knee.x*s)*4.9)*s,.03,-1),.219,.224)
  _span(legs[i],hip,knee)
  _span(ankles[i],knee,ankle)
  _hand(i,greet)
  var twitch := smoothstep(.91,.998,cos(t*2.33+s*.31))*sin(27.3*t+s)
  ears[i].rotation=Vector3(.072+.21*effort+.11*_wind+.041*sin(t*10.5+s)+twitch*.08,-.17*s+.04*push,-s*(.47+.065*_wind+.062*cos(4.6*t+s)+twitch*.105))
  eyes[i].scale.y = 1.0-.923*blink
  panniers[i].rotation=Vector3(.014*_wind*sin(12.*t+s)-_flap*.19,.005*push,_flap*.6+.014*s+.011*push)
  panniers[i].position.y=.388+_flap*.041+s*.0027*push
  panniers[i].scale=Vector3(.962,.929,1.)
 tail.position = torso.transform*Vector3(.034,.043+.014*lifted,.095)
 var tail_y := -.127-.047*cos(_wag*1.13)-.022*effort+.055*spring+.087*greet-.109*_flight30-.039*charge
 var spread := .869+.136*sin(_wag)-.139*_wind_lag+.19*greet-.063*push+.085*_roll_rush
 # The brush hangs off the moving pelvis with slower pitch than the ears.
 var brush_dt:=minf(dt,.048)
 _brush_speed30+=brush_dt*(87.*(tail_y-_brush_roll30)-12.3*_brush_speed30)
 _brush_roll30+=brush_dt*_brush_speed30
 if dt<=.00001:_brush_roll30=tail_y
 tail_y=_brush_roll30
 _mantle30(dt,bob*_pressure,flight_cover)
 # Tuck the brush beneath the right sail, above the pannier.
 var tuck := clampf(.807-tail.position.y,-.08,.075)
 tail.rotation = Vector3(lerpf(tail_y,-.092-tuck+.036*sin(_wag),flight_cover),lerpf(spread,1.187+.082*sin(_wag)+.078*_slip,flight_cover),.037*steer*lifted-.037*push)
 # Chain advances one pitch radius per radian, independent of road speed.
 var offset := AXLE-BB.z
 var a := asin(.043/offset)
 var pitch_len := (offset*cos(a)*2.0+.048*(PI-2.0*a)+.091*(PI+2.0*a))/72.0
 for j in 72:
  var d := j*pitch_len-cadence*.091
  var dir := (_chain_point(d+.002)-_chain_point(d-.002)).normalized()
  chain_links.set_instance_transform(j,Transform3D(Basis(X,dir.cross(X),dir),_chain_point(d)))


# The load hangs from the rack, independently of the rider's hips.
# Rounded leather has a continuous normal at each join in the rolled edges.
const CUIR := Color("#9b4627")
const FLAP := Color("#c76b32")
const PATINA := Color("#632d22")
const PIPING := Color("#e39853")
const SKY_INK := Color("#126d82")
const THREAD := Color("#ffdaa0")
var panniers: Array[Node3D] = []
var _pressure := 0.0
var _slip := 0.0
var _spring_rate := 0.0
var _last_stroke := 0.0
var _spin := 0.0
var _wag := 0.0
var _flap := 0.0

func _welt(bone: Node3D, tint: Color, pos: Vector3, size: Vector3, roll: float, turn := Basis.IDENTITY) -> void:
 var b := bucket(bone)
 var half := size*.5
 var inside := half-Vector3.ONE*roll
 # Separate grids on each of six faces, with paired edge normals.
 var knots := [-1.,-.61,0.,0.,.61,1.]
 for axis in 3:
  var a := (axis+1)%3
  var c := (axis+2)%3
  for side: float in [-1.,1.]:
   for i in 6:
    for j in 6:
     var p := O
     p[axis]=side*half[axis]
     p[a]=(-inside[a] if j<3 else inside[a])+roll*float(knots[j])
     p[c]=(-inside[c] if i<3 else inside[c])+roll*float(knots[i])
     var core := p.clamp(-inside,inside)
     var normal := (p-core).normalized()
     var n := b.vertices.size()
     b.vertices.append(pos+turn*(core+roll*normal))
     b.normals.append(turn*normal)
     b.colors.append(tint)
     if i>0 and j>0:
      if side>0.:
       b.indices.append_array(PackedInt32Array([n-7,n-1,n-6,n-6,n-1,n]))
      else:
       b.indices.append_array(PackedInt32Array([n-7,n-6,n-1,n-6,n,n-1]))

func _postal_mark(n: Node3D, s: float) -> void:
 # A flap with a folded cream envelope and a red enamel wax seal.
 var badge := Vector3(.092*s,.031,.004)
 var theta := Basis(X,-.119)
 _welt(n,PATINA,badge,Vector3(.012,.113,.175),.005,theta)
 _box(n,IVORY,badge+X*.006*s,Vector3(.006,.092,.153),theta)
 var mid := badge+X*.01*s
 for sign_z: float in [-1.,1.]:
  _rod(n,LEATHER,mid+theta*Vector3(0,-.007,.003*sign_z),mid+theta*Vector3(0,.044,.074*sign_z),.0038,6)
  _rod(n,PIPING,mid+theta*Vector3(0,.006,.001*sign_z),mid+theta*Vector3(0,-.043,.071*sign_z),.0026,6)
 _rod(n,BRASS,mid,mid+X*.008*s,.023,12)
 oval(n,CHERRY,mid+X*.008*s,Vector3(.007,.019,.019),O,0.,10)
 _box(n,GLEAM,mid+X*.015*s,Vector3(.002,.012,.012),Basis(X,.785))

func _mailbags(frame: Node3D, metal: Node3D) -> void:
 var leather := _coat(.018,.67)
 for s: float in [-1.,1.]:
  var h := Vector3(s*.062,WHEEL_R,AXLE)
  var post := Vector3(.081*s,.496,.449)
  var back := Vector3(.081*s,.496,.63)
  _rod(metal,GRAPHITE,h,post,.009)
  _rod(metal,BRASS,h,back,.008)
  _rod(metal,GRAPHITE,post,back,.014)
  _rod(metal,STEEL,post,Vector3(s*.05,.479,.195),.006)
  _rod(metal,CHROME,post,post+X*s*.08,.009)
  _rod(metal,CHROME,back,back+X*s*.08,.009)
  var carrier := _part(self,"Mail bag",Vector3(.215*s,.388,.553),leather)
  panniers.append(carrier)
  _welt(carrier,PATINA,Vector3(0,-.012,0),Vector3(.156,.247,.26),.032)
  _welt(carrier,CUIR,Vector3(0,-.003,0),Vector3(.16,.225,.265),.028)
  _welt(carrier,FLAP,Vector3(0,.067,0),Vector3(.172,.116,.278),.028)
  _welt(carrier,PATINA,Vector3(0,.014,0),Vector3(.173,.028,.275),.012)
  _welt(carrier,PIPING,Vector3(0,.022,0),Vector3(.175,.013,.279),.006)
  _welt(carrier,BELT,Vector3(0,.108,.004),Vector3(.175,.043,.25),.02)
  _welt(carrier,FLAP,Vector3(0,.115,.004),Vector3(.167,.04,.252),.019)
  _postal_mark(carrier,s)
  # Shaped brass buckle and a single strap on the narrow rear face.
  _welt(carrier,PATINA,Vector3(0,-.005,.134),Vector3(.046,.19,.018),.008)
  _welt(carrier,SADDLE,Vector3(0,-.037,.143),Vector3(.032,.127,.009),.004)
  for sign_x: float in [-1.,1.]:
   _box(carrier,GOLD,Vector3(.025*sign_x,.005,.152),Vector3(.007,.048,.008))
   _box(carrier,GOLD,Vector3(0,.005+sign_x*.021,.152),Vector3(.05,.007,.008))
   _rod(carrier,GOLD,Vector3(.053*sign_x,.066,.134),Vector3(.053*sign_x,.066,.144),.008,8)
   _rod(carrier,BRASS,Vector3(.054*sign_x,-.09,.121),Vector3(.054*sign_x,-.09,.134),.0068,8)
   for i in 8:
    _box(carrier,THREAD,Vector3(.058*sign_x,-.073+i*.018,.134 if i<4 else .139),Vector3(.0028,.009,.003))
   _box(carrier,LEATHER,Vector3(.068*sign_x,-.03,.121),Vector3(.009,.121,.009))
   for i in 9:
    _box(carrier,THREAD,Vector3(s*.081,-.077,i*.023-.092),Vector3(.002,.0028,.013))
  _box(carrier,GLEAM,Vector3(0,.009,.158),Vector3(.005,.03,.006))
  for i in 3:
   _rod(carrier,DARK,Vector3(0,-.045-i*.019,.146),Vector3(0,-.045-i*.019,.15),.0036,7)
  # Corner protectors and reflective tabs face traffic.
  _welt(carrier,BELT,Vector3(0,-.102,.112),Vector3(.131,.039,.035),.014)
  _box(carrier,VERMILION,Vector3(0,-.103,.131),Vector3(.094,.014,.007))
  _box(carrier,LEMON,Vector3(0,-.1,.136),Vector3(.087,.005,.002))
  if s<0.:
   # Cartographer's roll bound in blue waxed cotton. The ends reveal the paper spiral.
   var scroll := Vector3(.001,.182,.008)
   _rod(carrier,SKY_INK,scroll-Z*.118,scroll+Z*.118,.053,24)
   for k: float in [-1.,1.]:
    _rod(carrier,IVORY,scroll+Z*k*.113,scroll+Z*k*.126,.046,22)
    _rod(carrier,PATINA,scroll+Z*k*.126,scroll+Z*k*.129,.023,20)
    _rod(carrier,THREAD,scroll+Z*k*.129,scroll+Z*k*.13,.018,16)
    _rod(carrier,BELT,scroll+Z*k*.13,scroll+Z*k*.131,.011,14)
    _rod(carrier,DARK,scroll+Z*k*.046,scroll+Z*k*.069,.056,20)
    _rod(carrier,LEATHER,scroll+Z*k*.049,scroll+Z*k*.066,.057,20)
    _box(carrier,GOLD,scroll+Vector3(-.057,0,.058*k),Vector3(.007,.036,.025))
    _box(carrier,PATINA,scroll+Vector3(-.061,0,.058*k),Vector3(.004,.025,.013))
    for edge: float in [-1.,1.]:
     _rod(carrier,BELT,Vector3(.049*edge,.179,.057*k),Vector3(.055*edge,.119,.057*k),.009,7)
  else:
   _curve(carrier,PATINA,Vector3(0,.129,-.071),Vector3(0,.156,-.044),Vector3(0,.156,.044),Vector3(0,.129,.071),.008,8)
 # Hand-carved ruby lens, brass bezel and rear mud flap.
 var tailpost := Vector3(0,.398,.773)
 _rod(metal,PATINA,tailpost-Z*.029,tailpost+Z*.006,.05,22)
 _rod(metal,BRASS,tailpost,tailpost+Z*.012,.046,24)
 _rod(frame,WINE,tailpost+Z*.012,tailpost+Z*.016,.037,24)
 _welt(frame,GRIP,Vector3(0,.303,.753),Vector3(.084,.128,.014),.006,Basis(X,-.1))
 _box(frame,BRASS,Vector3(0,.256,.765),Vector3(.077,.009,.004))
 for s: float in [-1.,1.]:
  _rod(metal,BRASS,Vector3(.026*s,.332,.754),Vector3(.026*s,.332,.762),.005,7)
  _rod(metal,BRASS,Vector3(0,.284,.763),Vector3(.025*s,.301,.763),.0034,7)
  _rod(metal,THREAD,Vector3(0,.277,.763),Vector3(.016*s,.285,.763),.0021,6)
 # Removable compass on the stem. The glass is tilted toward the rider.
 var instrument := steer_unit
 var aim_compass := Basis(X,.45)
 var faceplate := Vector3(0,.557,.096)
 var pin := aim_compass.y
 _rod(instrument,PATINA,faceplate-pin*.055,faceplate+pin*.007,.039,16)
 _rod(instrument,BRASS,faceplate+pin*.006,faceplate+pin*.019,.042,20)
 _rod(instrument,PINE,faceplate+pin*.018,faceplate+pin*.021,.035,20)
 for q in 8:
  var needle := aim_compass*Basis(Y,TAU*q/8.)
  _box(instrument,IVORY,faceplate+pin*.022+needle.z*.027,Vector3(.003,.002,.008),needle)
 _rod(instrument,LEMON,faceplate+pin*.022,faceplate+aim_compass*Vector3(.011,.022,-.019),.004,6)
 _rod(instrument,RED,faceplate+pin*.022,faceplate+aim_compass*Vector3(-.011,.022,.019),.004,6)
 oval(instrument,MILK,faceplate+pin*.025,Vector3(.005,.003,.005),O,0.,8)
 var glass := _part(self,"Stoplight",tailpost,_red_light)
 oval(glass,RED,Z*.014,Vector3(.031,.031,.015),O,0.,16)
 oval(glass,IVORY,Vector3(-.008,.011,.027),Vector3(.009,.005,.002),O,0.,8)

var _brush_shader: ShaderMaterial

func _dress(metal: Node3D) -> void:
 # A lined flight jacket with a flexible collar and leather stitching.
 for s: float in [-1.,1.]:
  var k := 0 if s<0. else 1
  for j in 5:
   var a := .139+s*.004+j*.033
   var x := s*(.167-(a-.135)*.22)
   _rod(spine,IVORY,Vector3(x,a,.146),Vector3(x-s*.002,a+.011,.146),.0028,6)
  for j in 4:
   var theta := .167+.23*j
   var start := Vector3(.222*s*sin(theta),.058,.178*cos(theta))
   var end := Vector3(.222*s*sin(theta+.109),.058,.178*cos(theta+.109))
   _rod(spine,THREAD,start,end,.0031,6)
  # Heel guards and instep straps.
  oval(shoes[k],GRIP,Vector3(0,-.017,-.021),Vector3(.082,.031,.118),O,0.,14)
  oval(shoes[k],DARK,Vector3(0,-.032,-.017),Vector3(.084,.017,.121),O,0.,14)
  _box(shoes[k],BRASS,Vector3(s*.069,.021,.036),Vector3(.014,.03,.028))
  _box(shoes[k],PATINA,Vector3(s*.076,.021,.036),Vector3(.004,.018,.015))
  _curve(shoes[k],LEATHER,Vector3(.072*s,.021,.038),Vector3(.066*s,.081,-.041),Vector3(-.066*s,.081,-.041),Vector3(-.072*s,.021,.038),.008,8)
  # Flat rubber tread makes one exact contact patch with the platform.
  _welt(shoes[k],TIRES,Vector3(0,-.041,-.021),Vector3(.132,.016,.134),.007)
  _welt(shoes[k],LEATHER,Vector3(0,-.015,.069),Vector3(.119,.038,.057),.016)
  _box(shoes[k],LEMON,Vector3(0,-.01,.098),Vector3(.059,.012,.003))
  for j in 3:
   _rod(shoes[k],LEATHER,Vector3(s*.071,-.022,-.066+.032*j),Vector3(s*.078,-.011,-.073+.032*j),.004,6)
  oval(ankles[k],DEEP,Vector3(0,-.254,0),Vector3(.074,.134,.077),O,0.,16)
  oval(ankles[k],MINT,Vector3(0,-.247,0),Vector3(.075,.061,.077),O,0.,16)
  oval(ankles[k],GOLD,Vector3(0,-.183,0),Vector3(.074,.024,.077),O,0.,16)
  # Two bias folds at the collar lead into the scarf knot.
  _curve(spine,VERMILION,Vector3(.195*s,.36,.089),Vector3(.145*s,.381,.183),Vector3(.092*s,.419,.208),Vector3(-.035,.369+.028*s,.237),.012,10)
  _curve(spine,PIPING,Vector3(.165*s,.372,.127),Vector3(.13*s,.38,.18),Vector3(.05*s,.397,.22),Vector3(-.031,.37,.236),.0037,9)
  # Burnished fork ferrules and a pair of leather cable ties.
  for j in 2:
   var p := Vector3(s*.059,.137+.031*j,.054+.01*j)
   _rod(steer_unit,BRASS,p-Y*.006,p+Vector3(0,.006,.005),.021,12)
  _rod(metal,CHROME,X*s*.089+BB,X*s*.114+BB,.023,14)
  _rod(metal,GOLD,X*s*.113+BB,X*s*.119+BB,.015,6)
  _rod(metal,BRASS,Vector3(s*.072,WHEEL_R,AXLE),Vector3(s*.086,WHEEL_R,AXLE),.014,6)
  # Hair tufts interrupt the outline behind the ears.
  oval(skull,Color("#ef742a"),Vector3(s*.231,.077,.103),Vector3(.068,.072,.032),Vector3(-.41,s*.71,-s*1.73),.42,12)
  oval(skull,Color("#ba461d"),Vector3(s*.211,.065,.126),Vector3(.059,.074,.029),Vector3(-.52,s*.61,-s*1.9),.59,12)
  oval(ears[k],MILK,Vector3(-s*.031,.073,.045),Vector3(.03,.048,.011),Vector3(.03,-s*.4,-s*.35),.63,10)
 # A second row of stitches on the back of the goggle strap.
 for i in 19:
  var a := -.96+i*.104
  var b := a+.051
  _rod(skull,PIPING,Vector3(.297*sin(a),.172-.025*cos(a),.237*cos(a)+.011),Vector3(.297*sin(b),.172-.025*cos(b),.237*cos(b)+.011),.0025,6)
 # Crown of the wind crest on the back of the jacket.
 for i in 6:
  var a := TAU*i/6.
  _rod(spine,LEMON,Vector3(.043*cos(a),.214+.053*sin(a),.198),Vector3(.053*cos(a),.214+.062*sin(a),.195),.004,6)

func _brush_material() -> void:
 _brush_shader=ShaderMaterial.new()
 _brush_shader.shader=preload("res://hero24_tail.gdshader")
 for child in tail.get_children():
  if child is MeshInstance3D:
   child.material_override=_brush_shader
