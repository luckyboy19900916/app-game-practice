extends Node3D

# Ember, a little mountain pilot. The local forward vector is -Z.
# Geometry is batched per joint, including all embroidered details.
const O := Vector3.ZERO
const RUSSET := Color("#b9441d")
const FIRE := Color("#e85b22")
const MELON := Color("#ff933c")
const IVORY := Color("#fff0ce")
const MILK := Color("#fff9ea")
const ROSE := Color("#ff8673")
const DARK := Color("#382227")
const PAW := Color("#4a2927")
const EYE := Color("#170f1c")
const JADE := Color("#009c99")
const MINT := Color("#37cfb4")
const DEEP := Color("#153361")
const NAVY := Color("#102446")
const GOLD := Color("#ffb635")
const GLEAM := Color("#ffe78a")
const RED := Color("#dc2126")
const CORAL := Color("#ff513b")
const WINE := Color("#921b2a")
const BELT := Color("#763a23")

var scarf_anchor: Node3D
var torso: Node3D
var spine: Node3D
var skull: Node3D
var tail: Node3D
var eyes: Array[Node3D] = []
var ears: Array[Node3D] = []
var shoulders: Array[Node3D] = []
var elbows: Array[Node3D] = []
var legs: Array[Node3D] = []
var ankles: Array[Node3D] = []
var t := 0.0
var sway := 0.0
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
  m.material_override = _fabric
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

func setup() -> void:
 if torso != null:
  return
 _fabric = StandardMaterial3D.new()
 _fabric.vertex_color_use_as_albedo = true
 _fabric.vertex_color_is_srgb = true
 _fabric.roughness = 0.74
 torso = joint(self,"Hips",Vector3(0,0.308,0))
 spine = joint(torso,"Flight jacket",O)
 skull = joint(spine,"Head",Vector3(0,0.45,-0.02))
 tail = joint(self,"Brush",O)
 for i in 2:
  var side := -1.0 if i == 0 else 1.0
  var foot := joint(self,"Shoe",Vector3(side*0.147,0.047,side*0.136))
  foot.rotation.y = -0.27*side
  oval(foot,DARK,Vector3(0,0,-0.021),Vector3(0.081,0.047,0.119))
  oval(foot,PAW,Vector3(0,0.023,-0.004),Vector3(0.078,0.058,0.104))
  for j in range(-1,2):
   oval(foot,DARK,Vector3(j*0.034,0.005,-0.098),Vector3(0.031,0.038,0.049))
  oval(foot,GOLD,Vector3(0,0.058,0),Vector3(0.073,0.018,0.076))
  var leg := joint(self,"Trouser",O)
  var ankle := joint(self,"Boot",O)
  legs.append(leg)
  ankles.append(ankle)
  oval(leg,DEEP,O,Vector3(0.095,0.73,0.096))
  oval(ankle,PAW,O,Vector3(0.071,0.68,0.077))
  var arm := joint(spine,"Sleeve",Vector3(0.182*side,0.299,0))
  shoulders.append(arm)
  var hand := joint(arm,"Mitten",Vector3(0,-0.184,0))
  elbows.append(hand)
  oval(arm,JADE,Vector3(0,-0.078,0),Vector3(0.095,0.151,0.098))
  oval(arm,DEEP,Vector3(0,-0.141,0),Vector3(0.086,0.068,0.089))
  oval(arm,GOLD,Vector3(0,-0.113,0),Vector3(0.094,0.02,0.096))
  oval(arm,MINT,Vector3(0,-0.087,0),Vector3(0.097,0.02,0.099))
  oval(hand,NAVY,Vector3(0,-0.04,0),Vector3(0.08,0.106,0.079))
  oval(hand,MINT,Vector3(0,-0.103,0),Vector3(0.079,0.033,0.078))
  _pilot_glove(hand,side)
 oval(torso,NAVY,O,Vector3(0.199,0.129,0.161))
 oval(spine,JADE,Vector3(0,0.2,0),Vector3(0.228,0.242,0.18),O,0.026,26)
 oval(spine,DEEP,Vector3(0,0.111,0),Vector3(0.231,0.138,0.181))
 oval(spine,NAVY,Vector3(0,0.034,0),Vector3(0.219,0.066,0.174))
 oval(spine,GOLD,Vector3(0,0.047,0),Vector3(0.223,0.024,0.179))
 oval(spine,MINT,Vector3(0,0.311,0),Vector3(0.241,0.107,0.164))
 for s: float in [-1.0,1.0]:
  seam(spine,DEEP,Vector3(0.11*s,0.34,0.118),Vector3(0.166*s,0.132,0.121),0.025)
  seam(spine,GOLD,Vector3(0.123*s,0.314,0.141),Vector3(0.159*s,0.16,0.145),0.006)
  seam(spine,GOLD,Vector3(0.137*s,0.207,0.145),Vector3(0.157*s,0.211,0.145),0.009)
  seam(spine,GOLD,Vector3(0,0.218,0.196),Vector3(0.106*s,0.259,0.178),0.012)
  seam(spine,GLEAM,Vector3(0.028*s,0.203,0.196),Vector3(0.087*s,0.223,0.189),0.008)
  seam(spine,GOLD,Vector3(0.027*s,0.182,0.194),Vector3(0.061*s,0.193,0.191),0.007)
  seam(spine,NAVY,Vector3(0.106*s,0.127,-0.158),Vector3(0.16*s,0.204,-0.121),0.014)
 oval(spine,NAVY,Vector3(0,0.211,0.173),Vector3(0.119,0.097,0.016))
 oval(spine,GOLD,Vector3(0,0.214,0.196),Vector3(0.037,0.047,0.009))
 oval(spine,RED,Vector3(0,0.214,0.201),Vector3(0.028,0.036,0.008))
 oval(spine,GLEAM,Vector3(0,0.215,0.208),Vector3(0.013,0.025,0.005),Vector3(0,0,-0.35))
 seam(spine,GOLD,Vector3(0,0.093,-0.18),Vector3(0,0.304,-0.17),0.009)
 for j in 3:
  oval(spine,GLEAM,Vector3(0.024,0.147+0.066*j,-0.179),Vector3(0.013,0.013,0.008))
 oval(spine,WINE,Vector3(0,0.379,0),Vector3(0.231,0.066,0.185))
 oval(spine,RED,Vector3(0,0.4,0),Vector3(0.243,0.06,0.197),Vector3(-0.074,0,-0.11))
 oval(spine,CORAL,Vector3(-0.02,0.386,0.17),Vector3(0.097,0.068,0.071),Vector3(0,0,-0.48))
 oval(spine,WINE,Vector3(-0.01,0.39,0.194),Vector3(0.061,0.066,0.058),Vector3(0,0,0.26))
 oval(spine,RED,Vector3(-0.022,0.39,0.204),Vector3(0.052,0.058,0.053),Vector3(0,0,0.3))
 scarf_anchor = joint(spine,"ScarfAnchor",Vector3(-0.042,0.39,0.246))
 _head()
 _brush()
 bake()
 pose(0.0,0.0,0.0,0.0,0.0)

# A cycle pilot has separately articulated wrists. The original flying
# pose keeps its open paws baked into the forearm.
func _pilot_glove(hand: Node3D, side: float) -> void:
 oval(hand,DARK,Vector3(0,-0.165,0),Vector3(0.074,0.087,0.072))
 oval(hand,PAW,Vector3(-0.055*side,-0.148,-0.023),Vector3(0.033,0.045,0.037))
 for j in range(-1,2):
  oval(hand,PAW,Vector3(j*0.035,-0.219,0),Vector3(0.031,0.043,0.051))
  oval(hand,ROSE,Vector3(j*0.035,-0.224,-0.049),Vector3(0.016,0.019,0.007))
 oval(hand,ROSE,Vector3(0,-0.175,-0.069),Vector3(0.032,0.03,0.007))

func _head() -> void:
 oval(skull,FIRE,Vector3(0,0.127,0),Vector3(0.281,0.215,0.226),O,0.062,32)
 oval(skull,RUSSET,Vector3(0,0.091,0.048),Vector3(0.279,0.174,0.186),O,0.067,28)
 oval(skull,IVORY,Vector3(0,0.048,-0.044),Vector3(0.26,0.116,0.171),O,0.0,24)
 for i in 2:
  var s := -1.0 if i == 0 else 1.0
  var ear := joint(skull,"Ear",Vector3(0.171*s,0.243,0.021))
  ears.append(ear)
  oval(ear,IVORY,Vector3(0,0.044,0),Vector3(0.087,0.126,0.055),O,0.39,22)
  oval(ear,RUSSET,Vector3(0,0.022,0.011),Vector3(0.081,0.112,0.053),O,0.41,20)
  oval(ear,DARK,Vector3(0,0.052,-0.028),Vector3(0.066,0.093,0.038),O,0.41,20)
  oval(ear,ROSE,Vector3(0,0.043,-0.039),Vector3(0.052,0.073,0.031),O,0.37)
  for j in 3:
   oval(ear,IVORY,Vector3((j-1)*0.023,0.015,-0.067),Vector3(0.017,0.042-j*0.004,0.013),Vector3(0,0,(j-1)*-0.39),0.65,10)
  # Cheek ruff, tear markings, snowy eyebrows and blush.
  oval(skull,IVORY,Vector3(0.215*s,0.087,-0.085),Vector3(0.07,0.11,0.075),Vector3(0,0,-s*1.16),0.45)
  oval(skull,IVORY,Vector3(0.226*s,0.044,-0.031),Vector3(0.062,0.084,0.061),Vector3(0,0,-s*1.77),0.59)
  oval(skull,MELON,Vector3(0.231*s,0.122,0.028),Vector3(0.069,0.077,0.074),Vector3(0,0,-s*0.91),0.42)
  oval(skull,RUSSET,Vector3(0.126*s,0.115,-0.149),Vector3(0.104,0.108,0.067),Vector3(-0.023,-s*0.41,s*0.25),0.07,20)
  oval(skull,BELT,Vector3(0.147*s,0.072,-0.159),Vector3(0.033,0.081,0.038),Vector3(-0.1,-s*0.48,s*0.53),0.37)
  oval(skull,MILK,Vector3(0.156*s,0.177,-0.165),Vector3(0.041,0.019,0.029),Vector3(0,-s*0.5,s*0.23))
  oval(skull,ROSE,Vector3(0.193*s,0.073,-0.162),Vector3(0.032,0.014,0.013),Vector3(0,-s*0.61,0))
  oval(skull,IVORY,Vector3(0.054*s,0.122,-0.209),Vector3(0.024,0.072,0.014),Vector3(0,0,s*0.61),0.47)
  var eye := joint(skull,"Eye",Vector3(s*0.116,0.115,-0.215))
  eyes.append(eye)
  oval(eye,EYE,O,Vector3(0.039,0.047,0.021),O,0.0,20)
  oval(eye,BELT,Vector3(0,-0.011,-0.006),Vector3(0.034,0.032,0.018))
  oval(eye,EYE,Vector3(0,0.006,-0.01),Vector3(0.029,0.032,0.018))
  oval(eye,MILK,Vector3(-0.009,0.02,-0.027),Vector3(0.011,0.012,0.005))
  oval(eye,IVORY,Vector3(0.012,-0.017,-0.024),Vector3(0.0054,0.005,0.003))
  # Brass goggles resting above the eyebrows.
  var lens := joint(skull,"Goggle",Vector3(0.116*s,0.258,-0.17))
  lens.rotation = Vector3(0.46,-s*0.32,s*0.068)
  oval(lens,BELT,O,Vector3(0.119,0.091,0.042),O,0.0,24)
  oval(lens,GOLD,Vector3(0,0,-0.018),Vector3(0.109,0.084,0.038),O,0.0,26)
  oval(lens,NAVY,Vector3(0,0,-0.028),Vector3(0.098,0.072,0.037),O,0.0,26)
  oval(lens,JADE,Vector3(0,0.011,-0.039),Vector3(0.089,0.059,0.029),O,0.0,26)
  oval(lens,MINT,Vector3(-0.011,0.023,-0.056),Vector3(0.058,0.029,0.011),Vector3(0,0,0.25))
  oval(lens,MILK,Vector3(-0.03,0.029,-0.066),Vector3(0.033,0.007,0.004),Vector3(0,0,0.38))
  oval(lens,MILK,Vector3(0.019,0.041,-0.065),Vector3(0.009,0.006,0.004))
 oval(skull,GOLD,Vector3(0,0.265,-0.186),Vector3(0.045,0.017,0.018))
 # Curved leather goggle strap and stitching at the back of the head.
 for j in 30:
  var a := lerpf(-2.22,2.22,j/30.0)
  var b := lerpf(-2.22,2.22,(j+1)/30.0)
  var start := Vector3(0.272*sin(a),0.184-0.025*cos(a),0.212*cos(a)+0.011)
  var end := Vector3(0.272*sin(b),0.184-0.025*cos(b),0.212*cos(b)+0.011)
  seam(skull,BELT,start,end,0.028)
  seam(skull,GOLD,start+Vector3(0,0.012,0.026*cos(a)),start.lerp(end,0.55)+Vector3(0,0.012,0.026*cos(b)),0.0034)
 oval(skull,GOLD,Vector3(0.061,0.157,0.244),Vector3(0.039,0.039,0.012),O,0.0,18)
 oval(skull,DEEP,Vector3(0.061,0.157,0.25),Vector3(0.029,0.03,0.011))
 oval(skull,GLEAM,Vector3(0.061,0.157,0.256),Vector3(0.011,0.024,0.009),Vector3(0,0,-0.57))
 for j in 3:
  oval(skull,MELON if j == 1 else FIRE,Vector3((j-1)*0.045,0.317,0.015),Vector3(0.041,0.052+j*0.008,0.051),Vector3(-0.55,0,0.62),0.48)
 oval(skull,DARK,Vector3(0,0.009,-0.223),Vector3(0.058,0.039,0.03))
 oval(skull,ROSE,Vector3(0,-0.005,-0.241),Vector3(0.035,0.021,0.016))
 for s: float in [-1.0,1.0]:
  oval(skull,MILK,Vector3(s*0.037,0.05,-0.219),Vector3(0.058,0.047,0.053))
  for j in 3:
   oval(skull,BELT,Vector3(s*(0.044+0.012*j),0.051+(j%2)*0.01,-0.271+j*0.004),Vector3(0.003,0.003,0.002),O,0.0,8)
 oval(skull,EYE,Vector3(0,0.084,-0.272),Vector3(0.037,0.025,0.021),O,-0.33,20)
 oval(skull,IVORY,Vector3(-0.009,0.095,-0.29),Vector3(0.009,0.004,0.003))

# The rings share exactly the same profile at their edges.
func _brush() -> void:
 var b := bucket(tail)
 var segments := 24
 for row in 50:
  for y in 2:
   var u := (row+y)/50.0
   var tint := RUSSET if int(floorf((row+2)/6.0)) % 2 == 0 else FIRE.lightened(0.21)
   if row >= 43:
    tint = IVORY
   var mid := _curl(u)
   var tangent := (_curl(u+0.001)-_curl(u-0.001)).normalized()
   var out := tangent.cross(Vector3.RIGHT).normalized()
   var slope := (_radius(u+0.001)-_radius(u-0.001))/maxf(0.00001,(_curl(u+0.001)-_curl(u-0.001)).length())
   for i in segments:
    var phi := TAU*i/segments
    var ring := out*sin(phi)+Vector3.RIGHT*cos(phi)
    var ripples := 1.0+0.011*sin(phi*8+u*12)+0.009*sin(u*TAU*6)
    b.vertices.append(mid+ring*_radius(u)*ripples)
    b.normals.append((ring-tangent*slope).normalized())
    b.colors.append(tint)
    if y == 1:
     var a := b.vertices.size()-segments-1
     var c := a+1 if i+1 < segments else a-segments+1
     b.indices.append_array(PackedInt32Array([a,a+segments,c,c,a+segments,c+segments]))

func _curl(u: float) -> Vector3:
 return Vector3(0,-0.101*sin(u*PI)+0.126*u*u,0.752*u-0.045*pow(u,4.0))

func _radius(u: float) -> float:
 return (0.078+0.07*sin(u*PI*0.78))*sqrt(maxf(0.0,1.0-pow(absf(u),9.0)))

func _span(node: Node3D, a: Vector3, b: Vector3) -> void:
 node.position = (a+b)*0.5
 node.basis = Basis(Quaternion(Vector3.UP,(a-b).normalized())).scaled_local(Vector3(1,a.distance_to(b),1))

func pose(dt: float, bank: float, boost: float, greet: float, trick: float) -> void:
 t += dt
 sway = lerpf(sway,bank,1.0-exp(-9.5*dt))
 var duck := sin(PI*trick)
 var lean := (0.19+sway*sway*0.1+0.34*boost+0.27*duck)*(1.0-greet*0.78)
 torso.position = Vector3(0.052*sway,0.316-0.056*boost-0.091*duck+0.009*sin(4.6*t),0.017+0.043*boost)
 spine.rotation = Vector3(-lean,-0.688*greet-0.128*sway,-0.263*sway)
 skull.rotation = Vector3(lean*0.68+greet*0.052+sin(t*3.58)*0.042,-1.636*greet-0.39*sway+(0.131-0.077*greet)*sin(t*1.97),0.121*sway+0.107*greet*sin(5.3*t))
 var blink := smoothstep(0.974,0.999,cos(t*1.88+2.11))
 for i in 2:
  var s := -1.0 if i == 0 else 1.0
  var foot := Vector3(s*0.147,0.073,s*0.136)
  var hip := torso.position + Vector3(s*0.108,0,s*0.056)
  var knee := foot.lerp(hip,0.475) + Vector3(0.034*s+0.022*sway,0,-0.092-0.052*duck-0.027*boost)
  _span(legs[i],hip,knee)
  _span(ankles[i],knee,foot)
  var wave := greet if i == 1 else 0.0
  var a := 1.01+0.33*cos(t*2.4+0.4*s)+0.58*s*sway-0.27*boost-0.26*duck
  shoulders[i].rotation = Vector3((-0.27-0.43*boost)*(1.0-wave),1.648*wave,s*lerpf(a,2.1,wave))
  elbows[i].rotation = Vector3(0.46-0.19*boost,0,s*lerpf(-0.21,1.17+0.57*sin(t*10.4),wave))
  ears[i].rotation = Vector3((0.094+boost*0.34)+0.055*sin(t*11.4+s),-0.17*s,-s*(0.52+0.062*cos(4.6*t+s)+0.069*boost))
  if wave > 0.001:
   # Rotate the paw so the pads face the camera while it arcs to the side.
   var lateral := Vector3(0.6,0,-0.8)
   var y := -(Vector3.UP+(.868+.476*sin(10.2*t))*lateral).normalized()
   var x := y.cross(Vector3(-0.8,-0.15,-0.6)).normalized()
   var gesture := Basis(x,y,x.cross(y))
   var local_gesture := (spine.basis*shoulders[i].basis).inverse()*gesture
   elbows[i].basis = elbows[i].basis.slerp(local_gesture,wave)
  eyes[i].scale.y = 1.0-0.925*blink
 tail.position = torso.position + Vector3(0,-0.013,0.106)
 tail.rotation = Vector3(-0.084-0.088*sin(t*4.8)-duck*0.28,0.36+0.506*sin(t*3.3)+0.097*sin(6.6*t)*greet-0.294*greet-0.47*sway,0)