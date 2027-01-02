extends Node3D
# The Cloud Post, a hand-built paper carp. -X is the nose, +Z broadside.
const X := Vector3.RIGHT
const Y := Vector3.UP
const Z := Vector3.BACK
const O := Vector3.ZERO
const RED := Color("#d9341c")
const FIRE := Color("#ff6535")
const SCARLET := Color("#9c191e")
const ORANGE := Color("#ff8931")
const INK := Color("#172438")
const CREAM := Color("#ffedbf")
const WHITE := Color("#fff9e4")
const GOLD := Color("#ffb239")
const SUN := Color("#ffe378")
const BROWN := Color("#743929")
const JADE := Color("#028589")
const BLUE := Color("#0a5367")
var fish: Node3D
var prop: Node3D
var t := 0.0
var _moulds: Dictionary = {}
var cloth := ShaderMaterial.new()
var _light: StandardMaterial3D
var _timber: Node3D
var _fire: Node3D
var _spheres: Dictionary = {}
var _batches: Dictionary = {}
var _fabric: StandardMaterial3D

class Batch:
 var vertices := PackedVector3Array()
 var normals := PackedVector3Array()
 var colors := PackedColorArray()
 var indices := PackedInt32Array()

func joint(parent: Node3D, title: String, at: Vector3) -> Node3D:
 var n := Node3D.new()
 n.name = title
 parent.add_child(n)
 n.position = at
 return n

func bucket(bone: Node3D) -> Batch:
 if not _batches.has(bone):
  _batches[bone] = Batch.new()
 return _batches[bone] as Batch

func bake() -> void:
 for bone: Node3D in _batches:
  var b := bucket(bone)
  var attrs := []
  attrs.resize(Mesh.ARRAY_MAX)
  attrs[Mesh.ARRAY_VERTEX] = b.vertices
  attrs[Mesh.ARRAY_NORMAL] = b.normals
  attrs[Mesh.ARRAY_COLOR] = b.colors
  attrs[Mesh.ARRAY_INDEX] = b.indices
  var array_mesh := ArrayMesh.new()
  array_mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, attrs)
  var m := MeshInstance3D.new()
  m.mesh = array_mesh
  m.material_override = _light if bone==_fire else (_fabric if bone==_timber or bone==prop else cloth)
  bone.add_child(m)
 _batches.clear()
 _spheres.clear()

# Rounded shapes share the same topology. 'pinch' tapers the crown of a tuft.
func oval(bone: Node3D, tint: Color, pos: Vector3, radii: Vector3, angles := O, pinch := 0.0, res := 14) -> void:
 if not _spheres.has(res):
  var s := SphereMesh.new()
  s.radius = 1.0
  s.height = 2.0
  s.radial_segments = res
  s.rings = res >> 1
  _spheres[res] = s.get_mesh_arrays()
 var arr: Array = _spheres[res]
 var vertices: PackedVector3Array = arr[Mesh.ARRAY_VERTEX]
 var idx: PackedInt32Array = arr[Mesh.ARRAY_INDEX]
 var b := bucket(bone)
 var offset := b.vertices.size()
 var basis_local := Basis.from_euler(angles)
 for p in vertices:
  var stretch := 1.0 - pinch * p.y
  var n := Vector3(p.x, p.y * stretch + pinch * (p.x*p.x+p.z*p.z), p.z)
  p.x *= stretch
  p.z *= stretch
  b.vertices.append(pos + basis_local * (p*radii))
  b.normals.append((basis_local * (n/radii)).normalized())
  b.colors.append(tint)
 for i in idx:
  b.indices.append(i+offset)

func seam(bone: Node3D, tint: Color, a: Vector3, b: Vector3, r: float) -> void:
 var d := b-a
 oval(bone,tint,(a+b)*0.5,Vector3(r,d.length()*0.5+r,r),Quaternion(Vector3.UP,d.normalized()).get_euler(),0.0,10)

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

func _curve(bone: Node3D, c: Color, a: Vector3, b: Vector3, d: Vector3, e: Vector3, radius: float, steps := 14) -> void:
 var prev := a
 for j in range(1,steps+1):
  var p := a.bezier_interpolate(b,d,e,float(j)/steps)
  var ext := (p-prev).normalized()*radius*.16
  _rod(bone,c,prev-ext,p+ext,radius,8)
  prev = p


# Parametric longitudinal strips. Their vertices stay in fish-centred space
# so the wind shader moves bamboo stays and paper together without tearing.
func _strip(p: Vector3,q: Vector3,normal: Vector3,c: Color,first: bool) -> void:
 var batch := bucket(fish)
 var i := batch.vertices.size()
 batch.vertices.append(p)
 batch.vertices.append(q)
 for j in 2:
  batch.normals.append(normal)
  batch.colors.append(c)
 if not first:
  batch.indices.append_array(PackedInt32Array([i-2,i-1,i,i,i-1,i+1]))

func _size(x: float) -> float:
 var u := clampf((x+5.66)/11.3,0.0,1.0)
 return .57+.26*(1-u)+1.79*pow(maxf(0,sin(u*PI)),.59)*(1.0-.48*u)-.36*u*u

func _skin(x: float,a: float,extra := 0.0) -> Vector3:
 var radius := _size(x)+extra
 return Vector3(x,cos(a)*radius+.067*x,sin(a)*.83*radius)

func _n(x: float,a: float) -> Vector3:
 return (_skin(x,a+.005)-_skin(x,a-.005)).cross(_skin(x+.006,a)-_skin(x-.006,a)).normalized()

func _band(x: float,thick: float,c: Color,extra: float,bend := 0.0) -> void:
 for j in 73:
  var a := TAU*j/72.0
  var u := x+bend*sin(a)*sin(a)
  _strip(_skin(u,a,extra),_skin(u+thick,a,extra),_n(u,a),c,j==0)

func _body() -> void:
 for i in 100:
  var x := -5.66+11.3*i/100.0
  for j in 81:
   var a := j*TAU/80
   var tint := RED if x< -2.45 else SCARLET
   tint = tint.lerp(CREAM,smoothstep(.24,.59,-cos(a)))
   _strip(_skin(x,a),_skin(x+.1131,a),_n(x,a),tint,j==0)
 # A rounded gold rim surrounding the dark paper lantern aperture.
 oval(fish,INK,Vector3(-5.666,-.38,0),Vector3(.045,.83,.69),O,0.0,30)
 for i in 2:
  var h := -5.669+i*.164
  for j in 60:
   var a := j*TAU/60
   _rod(fish,SUN if i==0 else BROWN,_skin(h,a),_skin(h,a+TAU/60),.082 if i==0 else .041,8)
 for x: float in [-5.22,-4.6,-3.8,-3.04,-2.45,-1.74,-1.02,-.31,.42,1.15,1.9,2.63,3.37,4.1,4.84,5.4]:
  _band(x,.03,GOLD.darkened(.18),.013)
 for j in 16:
  var a := j*TAU/16
  for k in 40:
   var x := -5.62+k*.28
   _strip(_skin(x,a-.006,.009),_skin(x,a+.006,.009),_n(x,a),GOLD.darkened(.19),k==0)
 # Overlapping lacquered scales. Each patch ends in a curved gold stitch.
 for i in 12:
  for j in range(-7,8):
   var a := (j+(.5 if i%2==0 else 0.0))*.296
   var x := -2.39+i*.604
   var hue := [RED,FIRE,RED,ORANGE,RED][posmod(2*j+3*i,5)] as Color
   if (abs(j)*2+i*3)%11==0 or abs(j)==6 and i%4==1:
    hue = JADE
   if abs(j)==7:
    hue = GOLD if i%3==0 else CREAM
   var strip := -1
   for band in 4:
    strip += 1
    for k in 11:
     var f := (k-5)/5.0
     var theta := a+f*.148
     var bend := .271*(1.0-f*f)
     var cut := .021+.271*(1.0-pow(1.0-absf(f),2.0))
     var width := (.586+bend-cut)/3.0
     var left := x+cut+width*band
     if band==3:
      width = .039
     var col := SUN if strip==3 else hue.lightened(.052*band)
     _strip(_skin(left,theta,.047),_skin(left+width,theta,.047),_n(left,theta),col,k==0)
 # Curved gill cover and tail bindings.
 for side: float in [-1.0,1.0]:
  for j in 3:
   for k in 40:
    var angle := .14+k*.0631
    var x := -3.26+.963*sin(angle)+j*.154
    var col := [SUN,BLUE,GOLD][j] as Color
    var width := .078 if j!=1 else .145
    _strip(_skin(x,side*angle,.091),_skin(x+width,side*angle,.091),_n(x,side*angle),col,k==0)
  var eye := _skin(-4.16,side*1.426,.035)
  for j in 6:
   var radius := [.784,.698,.607,.54,.415,.374][j] as float
   var tint := [SCARLET,SUN,JADE,CREAM,GOLD,INK][j] as Color
   var spot := eye+Vector3(-.047*j,.014*j,side*(.035*j))
   oval(fish,tint,spot,Vector3(radius,radius,.27),Vector3(0,-side*.405,0),0.0,34)
  oval(fish,WHITE,eye+Vector3(-.47,.245,side*.344),Vector3(.132,.14,.072))
  oval(fish,SUN,eye+Vector3(-.259,-.069,side*.436),Vector3(.062,.059,.045))
  var whisk := Vector3(-5.49,-.62,side*.67)
  var bend := Vector3(-6.351,-1.09,side*1.599)
  var tip := Vector3(-4.011,-1.77,side*2.43)
  _curve(fish,GOLD,whisk,Vector3(-6.04,-.26,side*.88),Vector3(-6.54,-.471,side*1.561),bend,.047)
  _curve(fish,SUN,bend,Vector3(-6.146,-1.75,side*1.78),Vector3(-5.131,-2.17,side*2.21),tip,.035)
  oval(fish,JADE,tip,Vector3(.159,.083,.099))
  oval(fish,ORANGE,_skin(-5.13,side*.904,.012),Vector3(.217,.136,.143))
 _band(4.95,.3,BLUE,.071)
 _band(5.24,.138,GOLD,.071)
 _band(5.46,.117,JADE,.071)

func _fan(base: Vector3, a: Vector3,b: Vector3, bend: Vector3,n: Vector3, count: int, teal := false) -> void:
 for i in count:
  var edges := PackedVector3Array()
  for j in 9:
   var f := float(j)/8
   var u := float(i)/count
   var v := float(i+1)/count
   var p := base+(a.lerp(b,u)+bend*sin(u*PI))*f+n*.23*sin(f*PI)
   var q := base+(a.lerp(b,v)+bend*sin(v*PI))*f+n*.23*sin(f*PI)
   var hue := JADE.lerp(BLUE,u) if teal else FIRE.lerp(SCARLET,u)
   if i%2==1:
    hue = hue.lightened(.126)
   _strip(p,q,n,SUN if j==8 else (GOLD if j==7 else hue),j==0)
   edges.append(p)
  if i%2==0:
   for h in 8:
    _rod(fish,GOLD,edges[h],edges[h+1],.025,6)

func _fins() -> void:
 _fan(Vector3(-1.32,1.96,0),Vector3(.6,1.69,0),Vector3(5,-.69,0),Vector3(.45,.38,0),Z,12)
 for s: float in [-1.0,1.0]:
  _fan(Vector3(5.28,.35,0),Vector3(3.41,s*2.24,0),Vector3(1.65,-.038*s,0),Vector3(.137,.093*s,0),Z,10)
  _fan(_skin(-1.95,s*1.875),Vector3(.71,-1.47,s*1.17),Vector3(2.52,.092,s*.59),Vector3(.46,-.41,s*.73),Vector3(0,-.35,s),10,true)
  _fan(_skin(2.48,s*2.15),Vector3(.86,-.92,s*.74),Vector3(1.97,.37,s*.22),Vector3(.36,-.14,s*.38),Vector3(0,-.35,s),8)
  for k in 2:
   for j in 41:
    var f := j*.025
    var p := Vector3(3.223+f*(5.7-k*.58),-.86-1.52*f+.32*sin(9*f)+.43*s*f-.46*k*f,s*(.661+1.49*f))
    _strip(p,p+Y*(.188-.122*f),Z,JADE if k==1 else SUN,j==0)

func _post() -> void:
 var mid := Vector3(-.23,-4.2,0)
 _box(_timber,BROWN,mid,Vector3(2.78,.74,1.02))
 _box(_timber,BLUE,mid-Y*.373,Vector3(2.56,.12,.93))
 _box(_timber,GOLD,mid+Y*.37,Vector3(2.95,.09,1.115))
 for s: float in [-1.0,1.0]:
  for i in 13:
   _box(_timber,ORANGE if i%2 else GOLD,mid+Vector3((i-6)*.21,0,s*.518),Vector3(.197,.635,.035))
  for h: float in [-.28,.24]:
   _box(_timber,BROWN,mid+Vector3(0,h,s*.545),Vector3(2.81,.056,.038))
  var mark := mid+Z*.592*s
  _box(_timber,JADE,mark,Vector3(1.05,.724,.068))
  _box(_timber,CREAM,mark+Z*s*.05,Vector3(.736,.454,.05))
  for j: float in [-1.0,1.0]:
   _rod(_timber,RED,mark+Vector3(j*.346,.191,.088*s),mark+Vector3(0,-.068,.088*s),.024)
   var anchor := mid+Vector3(j*1.19,.39,s*.502)
   var knot := _skin(-.23+j*2.74,s*2.42,.03)
   _rod(_timber,BROWN,anchor,knot,.034)
   _rod(_timber,GOLD,anchor,_skin(-.23+j*.73,s*2.64),.021)
   oval(_timber,BLUE,knot,Vector3(.19,.154,.166))
   _box(_timber,BLUE,anchor-Y*.385,Vector3(.14,.793,.163))
   var lamp := anchor+Y*.23+Z*s*.112
   oval(_fire,CREAM,lamp,Vector3(.164,.211,.164))
   for r: float in [-1.0,1.0]:
    _rod(_timber,RED,lamp+Y*.18*r,lamp+Y*.24*r,.127)
 _rod(_timber,GOLD,mid+X*1.2,mid+X*1.735,.128)
 oval(prop,RED,O,Vector3(.144,.17,.17))
 for j in 3:
  var a := j*TAU/3
  oval(prop,JADE,Vector3(0,.443*cos(a),.443*sin(a)),Vector3(.058,.44,.146),Vector3(a,.34,0),-.29)

func setup() -> void:
 fish = joint(self,"CloudPost",O)
 _timber = joint(fish,"Postbox",O)
 _fire = joint(fish,"Lanterns",O)
 prop = joint(fish,"Rotor",Vector3(1.445,-4.2,0))
 _fabric = StandardMaterial3D.new()
 _fabric.vertex_color_use_as_albedo = true
 _fabric.vertex_color_is_srgb = true
 _light = _fabric.duplicate() as StandardMaterial3D
 _light.emission_enabled = true
 _light.emission = SUN
 _light.emission_energy_multiplier = 1.35
 var paper := Shader.new()
 paper.code = """
shader_type spatial;
render_mode cull_disabled;
uniform float clock;
void vertex(){
 float k = smoothstep(3.45,9.2,VERTEX.x);
 VERTEX.z += k*1.28*sin(clock*1.95-VERTEX.x*.73);
 VERTEX.y += k*.32*sin(clock*2.05-VERTEX.x*1.13);
 VERTEX.y += smoothstep(1.85,3.4,abs(VERTEX.z))*.215*sin(clock*2.27);
 if(!OUTPUT_IS_SRGB){ COLOR.rgb = pow(COLOR.rgb,vec3(2.2)); }
}
void fragment(){
 ALBEDO = COLOR.rgb;
 EMISSION = COLOR.rgb*.21;
 ROUGHNESS = .76;
}
"""
 cloth.shader = paper
 _body()
 _fins()
 _post()
 bake()
 _moulds.clear()

func update_scene(dt: float) -> void:
 t += dt
 fish.position.y = .192*sin(t*.782)
 fish.rotation = Vector3(.061*sin(t*.916),.049*sin(t*.68),.037*cos(t*.98))
 prop.rotation.x = t*9.7
 cloth.set_shader_parameter("clock",t)
