extends Node3D
# Saffron Ridge. Survey distances are measured along -Z, facades face +Z.
# Buildings are instanced in small local clusters so distant villages can cull.
const X=Vector3.RIGHT
const Y=Vector3.UP
const Z=Vector3.BACK
const O=Vector3.ZERO
const I=Basis.IDENTITY
const CHESTNUT=0x875039
const WALNUT=0x5c3527
const PITCH=0x3f2b28
const LARCH=0xc68243
const BRICK=0xa74426
const FLAME=0xd9502e
const AMBER=0xffb330
const LIGHT=0xffb755
const GOLD=0xffc653
const WHITE=0xfff2d9
const CREAM=0xffe6ad
const NIGHT=0x203541
const JADE=0x127d79
const LEAF=0x4f822f
const CYAN=0x53bab5
const STONE=[0xbeb6a2,0x948978,0xb1a797,0xab9880,0xd6bf9c,0x90897d]
const TIMBER=[0x86482b,0xad6138,0x915431,0x9e5830,0xb36b3e]
const PETALS=[0xeb492a,0xffb520,0xfff7cb,0xf77352]
const PAINT=[0xc23524,0x167e83,0xca5328,0x34678e]
const TILES=[0xb6482d,0x1b6973,0xce6028,0x375b74]

var _path
var _material=ShaderMaterial.new()
var _library={}
var _tones={}
var _instances={}
var _pose=Transform3D.IDENTITY
var _rng=RandomNumberGenerator.new()
var _rotors=[]
var _fine=false
var _zone:Node3D
var _sails=[]

func _choice(a):
 return a[_rng.randi_range(0,a.size()-1)]

func _shade(code:int)->Color:
 if not _tones.has(code):
  _tones[code]=Color.hex((code<<8)|255).srgb_to_linear()
 return _tones[code]

func _round(id:String,a:float,b:float,n:int):
 var shape=CylinderMesh.new()
 shape.height=1.
 shape.radial_segments=n
 shape.rings=0
 shape.bottom_radius=a
 shape.top_radius=b
 _library[id]=shape

func _prepare():
 _material.shader=load("res://mills.gdshader")
 _library["timber"]=BoxMesh.new()
 _round("pole",.5,.5,8)
 _round("drum",.5,.5,32)
 _round("spire",.5,0.,24)
 _round("lime",.5,.359,32)
 _round("cap",.5,.387,32)
 _round("funnel",.35,.5,12)
 for res in [7,14]:
  var g=SphereMesh.new()
  g.radial_segments=res
  g.height=1.
  g.rings=3 if res==7 else 7
  _library["bud" if res==7 else "round"]=g
 _cloth()
 _pennant()

func _emit(key:String,p:Vector3,size:Vector3,col:int,kind:int=1,axis:Basis=I,phase:float=0.):
 var id=key+(":detail" if _fine else ":base")
 if not _instances.has(id):_instances[id]=[]
 var tr=_pose*Transform3D(axis*Basis.from_scale(size),p)
 _instances[id].append([tr,_shade(col),Color(float(kind),phase,0.,0.)])

func _flush():
 for id in _instances:
  var records=_instances[id]
  var mm=MultiMesh.new()
  mm.transform_format=MultiMesh.TRANSFORM_3D
  mm.use_colors=true
  mm.use_custom_data=true
  mm.mesh=_library[id.get_slice(":",0)]
  mm.instance_count=records.size()
  for i in records.size():
   mm.set_instance_transform(i,records[i][0])
   mm.set_instance_color(i,records[i][1])
   mm.set_instance_custom_data(i,records[i][2])
  var draw=MultiMeshInstance3D.new()
  draw.multimesh=mm
  draw.name=id.replace(":","_")
  draw.material_override=_material
  draw.visibility_range_end=104. if id.ends_with(":detail") else 262.
  draw.visibility_range_end_margin=6.
  draw.extra_cull_margin=2.5
  _zone.add_child(draw)
 _instances.clear()

func _start(tag:String,p:Vector3,yaw:float,k:float=1.):
 _zone=Node3D.new()
 _zone.name=tag
 _zone.transform=Transform3D(Basis(Y,yaw).scaled(Vector3.ONE*k),p)
 add_child(_zone)
 _pose=Transform3D.IDENTITY
 _fine=false

func _push(x:float,y:float,z:float,rot:Basis=I)->Transform3D:
 var old=_pose
 _pose*=Transform3D(rot,Vector3(x,y,z))
 return old

func _box(x,y,z,w,h,d,c,k=1,axis=I):
 _emit("timber",Vector3(x,y,z),Vector3(w,h,d),c,k,axis)

func _post(x,y,z,d,h,c,k=1):
 _emit("pole",Vector3(x,y,z),Vector3(d,h,d),c,k)

func _disc(y,d,h,c,k=1,form="drum"):
 _emit(form,Vector3(0,y,0),Vector3(d,h,d),c,k)

func _line(a:Vector3,b:Vector3,w:float,c:int,k:int=1,rounded:bool=false):
 var dir=b-a
 if dir.length()<.0001:return
 _emit("pole" if rounded else "timber",(a+b)*.5,Vector3(w,dir.length()+.004,w),c,k,Basis(Quaternion(Y,dir.normalized())))

func _orb(p,d,c,k=0):
 _emit("bud",p,Vector3.ONE*d,c,k)

func _button(x,y,z,d,len_z,c,k=5):
 _emit("pole",Vector3(x,y,z),Vector3(d,len_z,d),c,k,Basis(X,PI*.5))

func _pennant():
 var flag=SurfaceTool.new()
 flag.begin(Mesh.PRIMITIVE_TRIANGLES)
 for j in 5:
  var t=j/4.
  for i in 13:
   var f=i/12.
   var notch=.269*(1.-2.*absf(t-.5))
   flag.set_uv(Vector2(f,t))
   flag.add_vertex(Vector3(-.5+f*(1.-notch),t-.5,.025*sin(PI*f)))
   if i and j:
    var k=j*13+i
    for h in [k-14,k-1,k,k-14,k,k-13]:flag.add_index(h)
 flag.generate_normals()
 _library["banner"]=flag.commit()

func _cloth():
 # Each canvas panel has an actual camber along its chord. Open gutters
 # between the canvas and frame show the tapered timber lattice beneath.
 for j in 10:
  var g=SurfaceTool.new()
  g.begin(Mesh.PRIMITIVE_TRIANGLES)
  for y in 4:
   for x in 8:
    var u=x/7.
    var t=(j+y/3.)*.1
    g.set_uv(Vector2(u,t))
    var chord=lerpf(.72,1.47,t)
    g.add_vertex(Vector3(.08+chord*u,1.28+4.68*t,.062+.18*sin(PI*u)-.176*u+.062*cos(PI*t)))
    if x>0 and y>0:
     var n=y*8+x
     for i in [n-9,n-1,n,n-9,n,n-8]:g.add_index(i)
  g.generate_normals()
  _sails.append(g.commit())
 # Single shared surface per fabric colour. A city of sails remains cheap.
 var canvas=SurfaceTool.new()
 var bands=SurfaceTool.new()
 for j in 10:
  var target=bands if j in [1,8] else canvas
  target.append_from(_sails[j],0,Transform3D.IDENTITY)
 _library["canvas"]=canvas.commit()
 _library["stripe"]=bands.commit()
 _sails.clear()

func _rotor(col:int,index:int):
 _flush()
 var main=_zone
 _zone=Node3D.new()
 main.add_child(_zone)
 _zone.name="Sails"
 _zone.position=Vector3(0,9.11,4.03)
 _rotors.append([_zone,.32+index*.059,index*1.21+.355])
 _pose=Transform3D.IDENTITY
 for blade in 4:
  _pose=Transform3D(Basis(Z,PI*.5*blade),O)
  _box(0,3.02,-.066,.18,6.04,.19,WALNUT)
  _box(0,3.16,.035,.079,5.88,.051,LARCH)
  for j in 11:
   var t=j*.1
   var h=1.28+4.68*t
   var w=.861+.751*t
   var p=Vector3(-.163,h,.083+.062*cos(t*PI))
   _line(p,Vector3(w+.032,h,-.105+.062*cos(t*PI)),.062,CHESTNUT)
   _button(0,h,.143+.062*cos(t*PI),.069,.069,GOLD)
   if j==10:
    _line(p,Vector3(w+.077,h,-.105+.062*cos(t*PI)),.102,WALNUT)
  _line(Vector3(.836,1.17,-.039),Vector3(1.613,6.024,-.17),.088,WALNUT)
  _line(Vector3(.032,.57,-.113),Vector3(.859,1.31,-.073),.076,LARCH)
  _line(Vector3(.035,1.1,-.161),Vector3(1.613,6.,-.26),.028,CREAM,1,true)
  for j in 3:
   _box(0,.656+j*.086,-.027,.237,.058,.259,GOLD,5)
  _emit("canvas",O,Vector3.ONE,WHITE,8)
  _emit("stripe",O,Vector3.ONE,col,8)
  _line(Vector3(-.156,5.819,.139),Vector3(.129,5.819,.139),.117,GOLD,5)
  _line(Vector3(-.156,1.367,.188),Vector3(.129,1.367,.188),.117,GOLD,5)
 _pose=Transform3D.IDENTITY
 for item in [[-.14,1.66,.29,PITCH],[.024,1.45,.127,LARCH],[.159,1.198,.228,col],[.303,.846,.164,PITCH],[.433,.708,.16,GOLD]]:
  _emit("drum",Vector3(0,0,item[0]),Vector3(item[1],item[2],item[1]),item[3],1,Basis(X,PI*.5))
 for i in 12:
  var a=TAU*i/12.
  _button(.517*cos(a),.517*sin(a),.284,.1,.064,GOLD)
  _emit("bud",Vector3(.729*cos(a),.729*sin(a),.137),Vector3(.271,.099,.085),GOLD,5,Basis(Z,a))
 _emit("round",Vector3(0,0,.505),Vector3(.525,.337,.245),AMBER,5)
 _flush()
 _zone=main

func update_mills(t:float):
 _material.set_shader_parameter("breeze",t)
 for item in _rotors:
  item[0].rotation.z=item[1]*t+.048*sin(.68*t+item[2])+item[2]

func _lamp(x,y,z):
 _box(x,y+.39,z-.132,.083,.088,.454,PITCH)
 _line(Vector3(x,y+.39,z),Vector3(x,y+.19,z),.03,WALNUT)
 _post(x,y,z,.243,.335,LIGHT,10)
 for s in [-1.,1.]:
  _post(x,y+s*.176,z,.285,.047,NIGHT)
  for d in [-1.,1.]:_post(x+.091*s,y,z+.091*d,.025,.36,WALNUT)
 _emit("spire",Vector3(x,y+.257,z),Vector3(.338,.144,.338),JADE)
 _orb(Vector3(x,y-.23,z),.076,GOLD,5)

func _posy(x,y,z,w):
 var prev=_fine
 _fine=true
 _box(x,y,z,w,.235,.326,CHESTNUT)
 _box(x,y+.1,z,w+.076,.068,.377,LARCH)
 _box(x,y-.075,z+.163,w+.016,.046,.044,NIGHT)
 for i in 2:
  _box(x+(i-.5)*w*.68,y-.113,z,.08,.27,.362,WALNUT)
 var count=ceili(w/.155)
 for i in count:
  var a=x+((i+.5)/count-.5)*w
  var b=y+.16+_rng.randf_range(.0,.177)
  var d=z+_rng.randf_range(-.08,.095)
  _emit("bud",Vector3(a,b-.055,d),Vector3(.26,.215,.276),_choice([0x2d6a38,0x58832b,0x88a92d]),9)
  _orb(Vector3(a,b+.039,d+.067),.141,_choice(PETALS),9)
  if i%3==0:
   _orb(Vector3(a,b+.055,d+.126),.064,AMBER,9)
   _emit("bud",Vector3(a,y+.029,z+.185),Vector3(.156,.257,.135),LEAF,9)
 _fine=prev

func _window(x,y,z,col,box_flowers=true,lit=false):
 var old=_push(x,y,z)
 _box(0,0,0,1.17,1.444,.182,PITCH)
 for s in [-1.,1.]:
  _box(s*.561,0,.078,.091,1.538,.123,LARCH)
  _box(.0,s*.685,.077,1.253,.105,.137,LARCH)
  _box(.778*s,0,.047,.344,1.36,.112,col)
  _box(.778*s,-.012,.116,.294,1.265,.052,col)
  var was=_fine
  _fine=true
  for j in 7:
   _box(.778*s,-.455+.152*j,.155,.277,.113,.046,col,1,Basis(X,.3))
  for d in [-1.,1.]:
   _box(.778*s,d*.552,.166,.337,.094,.033,CREAM)
   _button(.893*s,d*.552,.19,.04,.033,PITCH)
  _fine=was
 _box(0,0,.105,.949,1.221,.054,LIGHT if lit else 0x42748b,10 if lit else 6)
 _box(0,.159,.146,1.002,.075,.058,CREAM)
 _box(0,0,.146,.069,1.293,.059,CREAM)
 _box(0,-.753,.05,1.414,.138,.404,WALNUT)
 _box(0,.779,.077,1.403,.125,.316,WALNUT)
 _box(0,.828,.217,1.483,.084,.138,col)
 if box_flowers:_posy(0,-.81,.284,1.234)
 _pose=old

func _arch(x,z,col):
 var old=_push(x,0,z)
 _box(0,1.375,0,1.674,2.75,.33,PITCH)
 _emit("drum",Vector3(0,2.66,0),Vector3(1.67,.321,1.67),PITCH,1,Basis(X,PI*.5))
 _emit("drum",Vector3(0,2.632,.133),Vector3(1.431,.088,1.431),0x406a75,6,Basis(X,PI*.5))
 for j in range(-2,3):
  var a=j*.562
  _line(Vector3(0,2.594,.193),Vector3(sin(a)*.68,2.634+cos(a)*.679,.193),.053,LARCH)
 for j in 9:
  var c=CREAM if j==4 else _choice(STONE)
  var a=(j-4)*.346
  _box(.961*sin(a),2.646+.961*cos(a),.082,.337,.342 if j!=4 else .492,.492,c,2,Basis(Z,-a))
 for s in [-1.,1.]:
  for j in 6:
   _box(s*.965,.223+.438*j,.032,.323,.423,.399,_choice(STONE),2)
  _box(.943*s,2.542,.082,.462,.153,.495,WHITE,2)
  for j in 4:
   _box(s*(.096+.183*j),1.504,.167,.172,2.161,.122,col)
  for h in [.765,2.265]:
   _box(.419*s,h,.249,.656,.14,.072,PITCH)
   _button(s*.275,h,.302,.063,.049,GOLD)
  _button(.121*s,1.393,.27,.161,.128,GOLD)
 _box(0,2.609,.172,1.537,.129,.165,WALNUT)
 for i in 3:
  _box(0,.354-i*.157,.392+.342*i,2.268,.209,.44,_choice(STONE),2)
  _box(0,.462-i*.157,.403+.342*i,2.325,.041,.466,0xe1c494,2)
 _lamp(1.302,2.287,.287)
 _pose=old

func _eaves(y:float,r:float,count:int,col:int):
 var t=_pose
 for i in count:
  var th=TAU*i/count
  _pose=t*Transform3D(Basis(Y,th),O)
  _box(0,y,r,.89*TAU*r/count,.227,.359,col)
  _box(0,y-.128,r-.045,.153,.156,.325,WALNUT)
  _orb(Vector3(0,y-.239,r+.038),.119,GOLD,5)
 _pose=t

func _look(s:float,l:float,station:float)->float:
 var a=_path.bank(s,l)
 var b=_path.bank(s-station,0.)
 var angle=atan2(b.x-a.x,b.z-a.z)
 return clampf(angle-.14*signf(l),-1.13,-.32) if l>0. else clampf(angle+.14,.32,1.13)

func _mill(s:float,l:float,index:int,scale_factor:float):
 var col=PAINT[index]
 var roof=TILES[index]
 _start("Windmill%d"%index,_path.bank(s,l),_look(s,l,20.),scale_factor)
 _disc(.013,6.05,2.77,0x787066,2)
 _disc(5.511,5.931,8.53,0xffefd3,3,"lime")
 for row in 6:
  for i in 24:
   var a=(i+.5*(row%2))*TAU/24.
   var r=2.973+_rng.randf_range(.0,.04)
   _box(r*sin(a),-.36+.312*row,r*cos(a),.789,.291,.317,_choice(STONE),2,Basis(Y,a))
 for band in [[1.318,6.19,.12,0xe4c899],[1.471,6.044,.18,CHESTNUT],[4.112,5.611,.159,WALNUT],[4.393,6.933,.31,CHESTNUT],[4.555,7.046,.11,LARCH],[8.485,4.741,.274,WALNUT],[8.671,4.932,.153,col],[9.628,4.961,.207,PITCH]]:
  _disc(band[0],band[1],band[2],band[3])
 _arch(0,3.,JADE if index%2==0 else FLAME)
 # The gallery uses a full ring of paired balusters and cantilevered brackets.
 var old=_pose
 for j in 28:
  var angle=TAU*j/28
  _pose=Transform3D(Basis(Y,angle),O)
  _box(0,5.094,3.376,.105,1.073,.111,WALNUT)
  _box(.381,5.103,3.345,.071,.914,.085,LARCH)
  for h in [4.774,5.504]:
   _box(.375,h,3.332,.787,.112,.127,CREAM if h>5. else CHESTNUT,1,Basis(Y,PI/28.))
  if j%2==0:
   _line(Vector3(0,3.408,2.6),Vector3(0,4.29,3.372),.135,WALNUT)
   _box(0,5.644,3.376,.15,.088,.149,col)
   if j%6==0:_posy(0,4.923,3.51,1.08)
  if j%4==0:
   if j!=0:_window(0,2.738,2.812,JADE if index%2==0 else FLAME,true,j%8==0)
   _window(0,6.837,2.408,col,false,j%12==0)
  if j%4==2:
   _box(0,6.574,2.438,.139,3.822,.182,CHESTNUT,1,Basis(X,-.103))
   _line(Vector3(0,7.372,2.37),Vector3(.863,8.477,2.146),.112,CHESTNUT)
   _line(Vector3(0,7.372,2.37),Vector3(-.863,8.477,2.146),.112,CHESTNUT)
 _pose=old
 _eaves(9.622,2.444,32,col)
 _disc(9.769,5.64,.142,GOLD,5)
 # Swept roof: five overlapping courses and a bell-shaped ridge cap.
 for j in 5:
  var width=5.981*pow(.764,j)
  var h=.395+.047*j
  _disc(9.792+.38*j+.021*j*j+h*.5,width,h+.092,roof,12,"cap")
  _disc(9.826+.38*j+.021*j*j,width,.067,col)
 _disc(12.387,1.831,.927,roof,12,"spire")
 _disc(11.99,1.837,.066,GOLD,5)
 for i in 16:
  var a=TAU*i/16.
  var q=Vector3(sin(a),0,cos(a))
  for j in 5:
   var r=2.99*pow(.764,j)
   var y=9.792+.38*j+.021*j*j
   _line(Y*y+q*r,Y*(y+.426+.052*j)+q*r*.786,.047,col)
 _post(0,12.989,0,.103,1.447,WALNUT)
 _orb(Vector3(0,12.762,0),.356,GOLD,5)
 _orb(Vector3(0,13.731,0),.205,GOLD,5)
 # Bifurcated swallowtail pennant.
 _emit("banner",Vector3(1.039,13.343,0),Vector3(2.091,.699,.914),FLAME,7)
 _post(0,13.337,0,.138,.701,GOLD,5)
 _line(Vector3(0,9.11,.756),Vector3(0,9.11,4.069),.646,PITCH,1,true)
 _emit("drum",Vector3(0,9.104,2.141),Vector3(1.047,.627,1.047),WALNUT,1,Basis(X,PI*.5))
 _garden(s,index,true)
 _rotor(col,index)

# A roll of hand-laid pantiles. A single repeatable course catches daylight
# along every clay barrel. Nine rows overlap on each slope of the farmhouse.
func _pantiles():
 var g=SurfaceTool.new()
 g.begin(Mesh.PRIMITIVE_TRIANGLES)
 for j in 19:
  for k in 7:
   var z=(j+k/6.)/19.-.5
   var h=.913*pow(sin(PI*k/6.),.64)
   for i in 2:
    g.set_uv(Vector2(i,z+.5))
    g.add_vertex(Vector3(i-.5,h+.23*i,z))
   if k:
    var ix=j*14+k*2
    for index in [ix-2,ix-1,ix,ix,ix-1,ix+1]:g.add_index(index)
 g.generate_normals()
 _library["pantile"]=g.commit()
 var t=PrismMesh.new()
 t.size=Vector3.ONE
 _library["gable"]=t

func _gable(w,d,base,rise,paint,decor=true):
 var run=w*.5+.406
 var depth=d+.85
 var pitch=atan2(rise,run)
 var span=sqrt(run*run+rise*rise)
 _emit("gable",Vector3(0,base+rise*.5,0),Vector3(run*2.,rise,d),0xffecc1,3)
 for s in [-1.,1.]:
  var turn=Basis(Y,.0 if s>0. else PI)*Basis(Z,-pitch)
  var mid=Vector3(s*run*.5,base+rise*.5,0)
  var up=turn*Y
  _box(mid.x,mid.y,0,span+.15,.184,depth,BRICK if paint==0 else TILES[paint],4,turn)
  if decor:
   for j in 11:
    var p=mid+turn*X*span*((j+.5)/11.-.5)+up*(.09+.004*(j%2))
    _emit("pantile",p,Vector3(span/11.+.042,.091,depth),TILES[paint] if j%4 else PAINT[paint],4,turn)
  _box(s*run,base-.063,0,.224,.282,depth+.159,WALNUT)
  _box(s*run,base+.067,0,.25,.077,depth+.179,LARCH)
  for k in [-1.,1.]:
   var z=k*(depth*.5+.05)
   _box(mid.x,mid.y,z,span+.319,.273,.14,WALNUT,1,turn)
   _box(mid.x,mid.y+.043,z+k*.077,span+.297,.09,.072,CREAM,1,turn)
   _box(mid.x,mid.y+.128,z,span+.306,.107,.17,TILES[paint],4,turn)
   _button(run*s,base,z+.119*k,.116,.049,GOLD)
   _box(0,base-.079,k*(d*.5+.05),w+.16,.236,.139,WALNUT)
   if decor:
    _box(s*run*.437,base+rise*.274,k*(d*.5+.043),.146,rise*.533,.11,CHESTNUT)
    _line(Vector3(s*run*.904,base,d*.5*k),Vector3(s*run*.445,base+rise*.491,d*.5*k),.149,WALNUT)
    _line(Vector3(.116*s,base+rise*.835,d*.5*k),Vector3(s*run*.472,base+.032,d*.5*k),.128,CHESTNUT)
  if decor:
   for j in 10:
    var z=(j-4.5)*depth*.096
    _box(s*(run-.322),base-.119,z,.74,.165,.147,_choice(TIMBER))
    _box(s*(run-.06),base-.116,z,.119,.179,.176,GOLD)
 for k in [-1.,1.]:
  var z=k*(d*.5+.052)
  _box(0,base+rise*.473,z,.135,.98*rise,.137,CHESTNUT)
  _box(0,base+rise*.69,z,run*.562,.118,.142,WALNUT)
 _line(Vector3(0,base+rise+.134,-depth*.5-.201),Vector3(0,base+rise+.134,depth*.5+.201),.283,PAINT[paint],4,true)
 for i in 12:
  var z=depth*((i+.5)/12.-.5)
  _line(Vector3(0,base+rise+.134,z-.033),Vector3(0,base+rise+.134,z+.033),.313,TILES[paint],4,true)

func _chimney(x,eaves,z):
 var old=_push(x,eaves,z)
 _box(0,.398,0,.72,2.512,.738,0xa4513c,2)
 for j in 5:
  for d in [-1.,1.]:
   _box(.173*d,.643+j*.193,.009,.337,.171,.747,_choice([0xb04d32,0x9d4837,0xc56344,0x9e4b3a]),2)
 _box(0,1.566,0,.84,.181,.842,0x673830,2)
 _box(0,1.693,0,.91,.111,.92,0xcf7954,2)
 for s in [-1.,1.]:
  _post(.202*s,1.908,0,.247,.383,NIGHT)
  _post(.202*s,2.092,0,.303,.093,0x873e31)
 for j in 6:
  _emit("bud",Vector3(-.173,2.073,0),Vector3.ONE*.724,0xe4ded0,11,I,j/6.)
 _pose=old


func _barn(s:float,l:float,design:int,k:float,upper=false):
 _start("Croft%d"%int(s),_path.bank(s,l),_look(s,l,9.3),k)
 var w=7.392
 var d=4.85
 var col=[JADE,0xbb4021,0x376e90,0xbd3921][design]
 var eaves=3.981+(2.388 if upper else 0.)
 _box(0,(eaves+.246)*.5,0,w,eaves-.246,d,0xffebbe if design%2==0 else 0xffeccf,3)
 _box(0,-.225,0,w+.097,1.664,d+.096,0x8c7661,2)
 for side in [-1.,1.]:
  for j in 11:
   for row in 2:
    _box((j-5)*w/11.,.142+row*.307,d*.508*side,w/11.-.013,.288,.226,_choice(STONE),2)
  for q in [-1.,1.]:
   _box((w*.5-.047)*q,eaves*.509,(d*.5-.037)*side,.23,eaves,.237,WALNUT)
   _box(1.31*q,eaves*.501,d*.5*side,.16,eaves,.16,CHESTNUT)
   _line(Vector3(q*2.309,eaves-.106,d*.5*side),Vector3(q*3.609,eaves-1.087,d*.5*side),.151,CHESTNUT)
  _box(0,.677,side*d*.501,w+.212,.157,.207,CHESTNUT)
  _box(w*.5*side,.677,0,.168,.154,d+.179,CHESTNUT)
  _box(w*.5*side,3.57,0,.183,.179,d+.248,WALNUT)
  _window(side*2.48,2.051,d*.507,col,true,side>0.)
  var old=_push(side*w*.5,0,0,Basis(Y,side*PI*.5))
  for q in [-1.,1.]:
   _window(q*1.108,2.046,.056,col,q>0.,q<0.)
   if upper:_window(q*1.108,4.919,.056,col,true,q>0.)
  _pose=old
  if upper:
   _box(0,3.539,d*.501*side,w+.189,.22,.212,WALNUT)
   _box(side*w*.501,3.539,0,.226,.22,d+.163,WALNUT)
   _window(side*2.451,4.941,d*.507,col,true)
 _arch(0,d*.5,col)
 if upper:
  _window(0,4.922,d*.507,col,false,true)
  _box(0,3.674,2.863,3.592,.198,1.086,CHESTNUT)
  for j in 11:
   _box(.335*(j-5),4.215,3.34,.103,.921,.103,col)
   if j%5==0:_posy(.294*(j-5),3.963,3.53,.97)
  _box(0,4.693,3.34,3.616,.104,.153,WALNUT)
  for u in [-1.,1.]:
   _line(Vector3(u*1.41,2.809,2.431),Vector3(u*1.41,3.65,3.322),.14,CHESTNUT)
   _box(u*1.69,4.693,2.903,.115,.119,1.037,WALNUT)
   _box(u*1.69,4.215,2.886,.095,.958,.11,col)
 _gable(w,d,eaves,2.707,design)
 if s==493. or s==624.:
  _dial(eaves+1.076,d*.5+.116)
 else:
  _window(0,eaves+1.072,d*.5+.128,col,true,not upper)
 if design!=3:
  _vine(Vector3(-3.486,eaves-.219,d*.5+.153))
 if design==1 or design==3:
  _vine(Vector3(3.614,eaves-.293,d*.5+.163))
 var back=_push(0,0,-d*.5,Basis(Y,PI))
 _box(0,1.888,.021,.197,2.304,.158,WALNUT)
 for k2 in [-1.,1.]:
  _window(2.297*k2,2.16,.014,col,false,false)
  if upper:_window(2.297*k2,4.889,.018,col,false,false)
 _pose=back
 _chimney(-1.739,eaves+1.28,-1.08)
 # Side dormer with a porthole, pointed crown and molded horizontal apron.
 var old=_push(2.765,eaves+.775,.319,Basis(Y,PI*.5))
 _box(0,.208,-.321,1.544,1.074,1.17,0xffeabc,3)
 _gable(1.54,1.108,.735,.741,design,false)
 _emit("drum",Vector3(0,.417,.583),Vector3(.821,.129,.821),col,1,Basis(X,PI*.5))
 _emit("drum",Vector3(0,.416,.669),Vector3(.617,.081,.617),LIGHT,10,Basis(X,PI*.5))
 _box(0,.418,.714,.062,.655,.033,NIGHT)
 _box(0,.421,.714,.644,.063,.034,NIGHT)
 _box(0,.031,.645,1.619,.13,.289,CHESTNUT)
 _pose=old
 _garden(s,design,false)
 _flush()

func _dial(y:float,z:float):
 var old=_push(0,y,z)
 _emit("drum",O,Vector3(1.81,.201,1.81),WALNUT,1,Basis(X,.5*PI))
 _emit("drum",Vector3(0,0,.096),Vector3(1.635,.103,1.635),GOLD,5,Basis(X,.5*PI))
 _emit("drum",Vector3(0,0,.149),Vector3(1.504,.061,1.504),0x1b4b52,0,Basis(X,.5*PI))
 for i in 12:
  var a=i*TAU/12.
  _box(.597*sin(a),.597*cos(a),.185,.069,.219 if i%3==0 else .120,.041,WHITE,0,Basis(Z,-a))
 _line(Z*.217,Vector3(-.45,.322,.217),.061,CREAM)
 _line(Z*.219,Vector3(.28,.241,.219),.084,GOLD)
 _button(0,0,.26,.164,.109,FLAME)
 _pose=old

func _vine(p:Vector3):
 _fine=true
 for j in 7:
  var root=p+Vector3((-.17 if p.x>0. else .17)*j,-.13*sin(j*.715),0)
  var length=9-j if j%2==1 else 3
  for k in length:
   var pt=root+Vector3(.072*sin(k*1.52),-.14*k,.028*sin(j+k))
   _emit("bud",pt,Vector3(.293,.283,.246),_choice([0x7d9f32,0x396734,0x4a8f29,0x699c29]),9)
   if (k+j)%3==1:_orb(pt+Z*.107,.133,0xca5b51,9)
 _fine=false

# Sample actual terrain at the foot of each rail or stepping stone. Local
# channels face the approaching rider; banks are indexed in survey space.
func _foot(x:float,z:float)->Vector3:
 var p=_zone.transform*Vector3(x,0,z)
 var s=-p.z
 var ground=_path.bank(s,p.x-_path.center_x(s))
 return _zone.transform.affine_inverse()*ground

func _rail(a:Vector3,b:Vector3,count:int,white:bool):
 var prev=O
 var tone=0xffe5ac if white else 0xb06e36
 for j in range(count+1):
  var q=a.lerp(b,j/float(count))
  var p=_foot(q.x,q.z)
  var axis=Basis(Y,atan2(a.z-b.z,b.x-a.x))
  _emit("timber",p+.47*Y,Vector3(.157,1.285,.165),tone,1,axis)
  _emit("timber",p+1.085*Y,Vector3(.192,.083,.203),WALNUT,1,axis)
  _emit("timber",p+1.155*Y,Vector3(.148,.071,.146),LARCH,1,axis)
  if j:
   for h in [.423,.884]:
    _line(prev+Y*h,p+Y*h,.112,tone)
    _orb(p+Y*h+axis*Z*.071,.081,PITCH,5)
   if j==2:
    _line(prev+Y*.446-axis*Z*.074,p+Y*.861-axis*Z*.074,.068,CHESTNUT)
  prev=p

func _wheel(p:Vector3,r:float):
 var old=_push(p.x,p.y,p.z,Basis(X,-.139)*Basis(Y,-.26))
 for i in 16:
  var a=TAU*i/16.
  _box(r*sin(a),r*cos(a),0,r*.415,.104,.137,_choice(TIMBER),1,Basis(Z,-a))
  _box((r+.052)*sin(a),(r+.052)*cos(a),0,r*.44,.031,.15,NIGHT,5,Basis(Z,-a))
  if i%2==0:
   _line(O,Vector3(r*sin(a),r*cos(a),0),.052,LARCH)
 _button(0,0,0,.264,.315,WALNUT)
 _button(0,0,.167,.182,.107,GOLD)
 _pose=old

func _barrel(p:Vector3,k:float):
 var old=_push(p.x,p.y,p.z,I.scaled(Vector3.ONE*k))
 _disc(.486,.757,.976,0x814326)
 _disc(.498,.824,.684,CHESTNUT)
 for j in 14:
  var a=j*TAU/14.
  var r=.396
  _box(sin(a)*r,.487,cos(a)*r,.161,.928,.053,_choice(TIMBER),1,Basis(Y,a))
 for y in [.114,.32,.817,.948]:_disc(y,.872,.057,NIGHT,5)
 _disc(.964,.751,.026,LARCH)
 _pose=old

func _garden(n:float,design:int,mill:bool):
 # A cartwheel and a leaning stack of staves at the gables. Bushes are
 # interrupted by the gateway; never assume a flat slope under the terrace.
 var reach=4.832 if mill else 4.218
 var width=4.171 if mill else 3.852
 var white=(design%2==1)
 for s in [-1.,1.]:
  _rail(Vector3(s*1.389,0,reach),Vector3(s*width,0,reach-.496),2,white)
  _rail(Vector3(s*width,0,reach-.496),Vector3(s*(width+.672),0,.581),2,white)
  for j in 8:
   var x=s*(width+.723+_rng.randf_range(-.233,.253))
   var z=_rng.randf_range(-1.928,2.423)
   var p=_foot(x,z)
   var c=_choice([0x568c2b,0x819a28,0x466e37,0x88ae26])
   var size=_rng.randf_range(.587,1.264)
   _emit("bud",p+Y*.33,Vector3(1.,.921,1.117)*size,c,9)
   for i in 4:
    var theta=i*TAU*.25
    _orb(p+Vector3(sin(theta)*size*.32,.36+size*.304,cos(theta)*size*.32),.141,_choice(PETALS),9)
 for j in 3:
  var q=_foot(.061*sin(j),reach-.439+j*.596)
  _emit("pole",q-.041*Y,Vector3(1.23,.147,.691),STONE[j+1],2,Basis(Y,.18*sin(j)))
 var side=1. if int(n)%2==0 else -1.
 _barrel(_foot(2.761*side,2.431 if mill else 3.237),.86)
 _barrel(_foot(3.298*side,1.871 if mill else 3.479),.682)
 _wheel(_foot(-2.59*side,2.511 if mill else 3.263)+Y*.631,.583)
 if mill:
  # Stitched flour sacks beneath the gallery.
  for j in 3:
   var p=_foot(-3.222*side,1.119+j*.462)
   var h=.858-.13*j
   _emit("round",p+Y*(h*.445),Vector3(.48,h,.452),0xdfbf87,3,Basis(Z,-.017))
   _emit("pole",p+Y*h*.877,Vector3(.231,.076,.218),CHESTNUT)
   _emit("funnel",p+Y*h*.994,Vector3(.287,.164,.287),0xeec791,3)
   _emit("pole",p+Y*h*.311,Vector3(.47,.104,.436),BRICK)
 if not mill and design in [1,2]:
  # Striped linen shade. The bottom face curves into a row of scallops.
  var col=FLAME if design==1 else JADE
  for j in 9:
   var x=(j-4)*.311
   var c=col if j%2==0 else WHITE
   _box(x,3.351,2.994,.316,.071,1.209,c,0,Basis(X,.377))
   _box(x,3.051,3.558,.317,.183,.057,c,0)
   _emit("bud",Vector3(x,2.971,3.552),Vector3(.333,.202,.066),c)
  for d in [-1.,1.]:
   _line(Vector3(d*1.272,2.648,2.488),Vector3(d*1.272,3.085,3.557),.081,WALNUT)
   _post(d*1.272,1.488,3.561,.079,3.346,CHESTNUT)
   _orb(Vector3(d*1.272,3.191,3.557),.141,GOLD)

func build(road):
 _path=road
 _rng.seed=217443
 _prepare()
 _pantiles()
 _mill(78.,12.,0,1.)
 _mill(212.,-14.,1,.92)
 _mill(454.,14.,2,1.04)
 _mill(633.,-15.,3,.89)
 _barn(131.,-11.,0,.98)
 _barn(493.,-12.,1,1.)
 _barn(610.,11.,0,.94)
 _barn(617.,-12.,2,.947,true)
 _barn(624.,13.,3,.893,true)
 _barn(638.,11.6,2,1.)
 _barn(648.,-11.,0,.932)
 _barn(656.,12.,0,.854,true)
 _barn(666.,-13.,1,.907,true)
 _barn(676.,11.,3,.98)
 update_mills(0.)
