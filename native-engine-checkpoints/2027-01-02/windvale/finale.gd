extends Node3D
# Sunwheel finish gate. Arch faces approaching riders along the +Z axis.
const X=Vector3.RIGHT
const Y=Vector3.UP
const Z=Vector3.BACK
const O=Vector3.ZERO
const I=Basis.IDENTITY
const CHESTNUT=0x875039
const WALNUT=0x5c3527
const FLAME=0xd9502e
const AMBER=0xffb330
const GOLD=0xffc653
const WHITE=0xfff2d9
const CREAM=0xffe6ad
const NIGHT=0x203541
const JADE=0x127d79
const STONE=[0xbeb6a2,0x948978,0xb1a797,0xab9880,0xd6bf9c,0x90897d]

var _path
var _material=ShaderMaterial.new()
var _library={}
var _tones={}
var _instances={}

var _zone:Node3D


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
 _material.shader=load("res://finale.gdshader")
 _library["timber"]=BoxMesh.new()
 _round("pole",.5,.5,8)
 _round("drum",.5,.5,32)
 _round("spire",.5,0.,24)
 _round("cap",.5,.387,32)
 for res in [7,14]:
  var g=SphereMesh.new()
  g.radial_segments=res
  g.height=1.
  g.rings=3 if res==7 else 7
  _library["bud" if res==7 else "round"]=g

 _pennant()

func _emit(key:String,p:Vector3,size:Vector3,col:int,kind:int=1,axis:Basis=I,phase:float=0.):
 var id=key
 if not _instances.has(id):_instances[id]=[]
 var tr=Transform3D(axis*Basis.from_scale(size),p)
 _instances[id].append([tr,_shade(col),Color(float(kind),phase,0.,0.)])

func _flush():
 for id in _instances:
  var records=_instances[id]
  var mm=MultiMesh.new()
  mm.transform_format=MultiMesh.TRANSFORM_3D
  mm.use_colors=true
  mm.use_custom_data=true
  mm.mesh=_library[id]
  mm.instance_count=records.size()
  for i in records.size():
   mm.set_instance_transform(i,records[i][0])
   mm.set_instance_color(i,records[i][1])
   mm.set_instance_custom_data(i,records[i][2])
  var draw=MultiMeshInstance3D.new()
  draw.multimesh=mm
  draw.name=id
  draw.material_override=_material
  draw.visibility_range_end=139.
  draw.visibility_range_end_margin=6.
  draw.extra_cull_margin=2.5
  _zone.add_child(draw)
 _instances.clear()

func _start(tag:String,p:Vector3,yaw:float,k:float=1.):
 _zone=Node3D.new()
 _zone.name=tag
 _zone.transform=Transform3D(Basis(Y,yaw).scaled(Vector3.ONE*k),p)
 add_child(_zone)

func _box(x,y,z,w,h,d,c,k=1,axis=I):
 _emit("timber",Vector3(x,y,z),Vector3(w,h,d),c,k,axis)

func _post(x,y,z,d,h,c,k=1):
 _emit("pole",Vector3(x,y,z),Vector3(d,h,d),c,k)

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


var _paper:MultiMesh
var _glints:MultiMesh
var _post_r:Node3D
var _showers:Node3D
const FESTIVE=[0xf63425,0xffb215,0x009ea0,0xffefd7,0xed4919,0x2983aa]

func _cloth_mesh():
 var st=SurfaceTool.new()
 st.begin(Mesh.PRIMITIVE_TRIANGLES)
 for i in 5:
  var f=i*.25
  for j in 2:
   st.set_uv(Vector2(float(j),f))
   st.add_vertex(Vector3((j-.5)*maxf(f,.01),f-.5,0))
  if i:
   for k in [-2,-1,0,0,-1,1]:st.add_index(2*i+k)
 st.generate_normals()
 _library["silk"]=st.commit()

func _rope(a:Vector3,b:Vector3,sag:float,n:int,size:float):
 var last=a
 for i in n:
  var q=(i+1.)/n
  var p=a.lerp(b,q)-Y*4.*q*(1.-q)*sag
  _line(last,p,.026,CHESTNUT,1,true)
  var h=p-last
  var u=h.normalized()
  var w=u.cross(Y).normalized()
  var v=w.cross(u)
  _emit("silk",(p+last)*.5-v*size*.49,Vector3(h.length()*.86,size,size),FESTIVE[i%6],8,Basis(u,v,w))
  _orb(p,.079,WHITE,10)
  last=p

func _finial(x,y,d):
 _post(x,y-.077,0,d*.73,d*.44,GOLD,5)
 _emit("round",Vector3(x,y,0),Vector3.ONE*d,GOLD,5)
 _emit("spire",Vector3(x,y+d*.59,0),Vector3(d*.53,d*.85,d*.53),GOLD,5)

func _pier(side):
 var x=3.36*side
 _box(x,2.4,0,.42,5.14,.48,CHESTNUT)
 _box(x,2.4,.25,.338,4.92,.06,JADE)
 for i in [-1,1]:
  _box(x+i*.182,2.4,.288,.037,4.91,.04,GOLD,5)
 for i in 3:
  _box(x,.025+.221*i,0,.8-.06*i,.213,.81-.05*i,STONE[2+i],0)
 for h in [.62,.82,3.82,4.21,4.61,4.99]:
  _box(x,h,0,.576,.122,.61,WALNUT)
  _box(x,h+.066,0,.624,.059,.656,GOLD,5)
 for j in 14:
  for i in 2:
   _box(x+(i-.5)*.163,1.187+j*.163,.296,.163,.163,.032,WHITE if (j+i)%2 else 0xdc2321,0)
 for h in [1.,3.52]:
  _button(x,h,.311,.131,.083,GOLD)
 _line(Vector3(x,3.89,0),Vector3(x-side*1.1,5.,0),.177,CHESTNUT)
 _line(Vector3(x,3.89,.1),Vector3(x-side*1.1,5.,.1),.055,GOLD,5)
 _emit("cap",Vector3(x,5.234,0),Vector3(.775,.299,.775),JADE)
 _post(x,5.98,0,.089,1.53,CHESTNUT)
 _finial(x,6.8,.205)
 _emit("banner",Vector3(x+.93*side,6.12,0),Vector3(1.87,.91,1.52),0xe83021,7,Basis(Y,PI if side<0 else 0.))
 for j in [-1,1]:
  _post(x,6.12+j*.46,0,.132,.073,GOLD,5)
 _line(Vector3(x,4.87,0),Vector3(x+side*.79,4.87,0),.103,CHESTNUT)
 _line(Vector3(x,4.33,0),Vector3(x+side*.61,4.87,0),.074,CHESTNUT)
 var lantern=x+side*.703
 _post(lantern,4.59,0,.032,.64,WALNUT)
 _emit("round",Vector3(lantern,4.16,0),Vector3(.467,.588,.467),0xff5921,0)
 for i in [-1,1]:
  _post(lantern,4.16+i*.263,0,.296,.084,GOLD,5)
 _post(lantern,3.735,0,.08,.255,FLAME,0)

func _crown():
 for i in 24:
  var x=-3.36+i*.28
  var a=Vector3(x,5.481-.074*x*x,0)
  var b=Vector3(x+.28,5.481-.074*(x+.28)*(x+.28),0)
  var axis=Basis(X+Y*(b.y-a.y)/.28,Y,Z)
  var m=(a+b)*.5
  _emit("timber",m,Vector3(.284,.884,.491),JADE,1,axis)
  for j in [-1,1]:
   _emit("timber",m+Y*.433*j,Vector3(.29,.114,.566),WALNUT,1,axis)
   _emit("timber",m+Y*.491*j,Vector3(.29,.059,.61),GOLD,5,axis)
   _emit("timber",m+Y*.131*j+Z*.26,Vector3(.281,.265,.044),WHITE if (i%2==0)==(j>0) else 0xe32117,0,axis)
  _orb(m-Y*.505+Z*.291,.089,WHITE,10)
 for j in [-1,1]:
  _rope(Vector3(j*.31,5.07,.32),Vector3(j*3.36,4.221,.32),.366,8,.462)
 for i in 16:
  var rot=Basis(Z,i*TAU/16.)
  var p=Vector3(0,5.57,.431)+rot.y*.684
  _emit("round",p,Vector3(.293,.67,.199),GOLD if i%2 else AMBER,5,rot)
  _emit("round",p+Z*.081,Vector3(.084,.43,.063),CREAM,0,rot)
 for data in [[1.394,.425,CHESTNUT],[1.316,.511,GOLD],[1.204,.557,JADE],[1.037,.594,NIGHT]]:
  _emit("drum",Vector3(0,5.57,data[1]),Vector3(data[0],.171,data[0]),data[2],0,Basis(X,PI*.5))
 # Spoked golden bicycle emblem
 for side in [-1,1]:
  var c=Vector3(.264*side,5.475,.697)
  for j in 16:
   _line(c+Basis(Z,j*TAU/16.).x*.166,c+Basis(Z,(j+1)*TAU/16.).x*.166,.038,WHITE,0,true)
 var pts=[[-.265,-.095],[-.132,.121],[.173,.121],[.265,-.095],[.128,.259],[.236,.259]]
 for pair in [[0,1],[1,2],[2,3],[2,4],[4,5]]:
  var a=pts[pair[0]]
  var b=pts[pair[1]]
  _line(Vector3(a[0],5.57+a[1],.706),Vector3(b[0],5.57+b[1],.706),.046,GOLD,10,true)
 _line(Vector3(-.132,5.691,.706),Vector3(-.014,5.475,.706),.046,GOLD,10,true)
 _line(Vector3(-.014,5.475,.706),Vector3(.173,5.691,.706),.046,GOLD,10,true)
 _line(Vector3(-.014,5.475,.706),Vector3(-.265,5.475,.706),.046,GOLD,10,true)
 _box(-.143,5.725,.71,.176,.047,.054,WHITE,0)

func _approach(side):
 var prev:Vector3
 for s in [660.,666.,673.,680.]:
  var p=_path.bank(s,side*3.36)-position
  var height=2.8 if s<680 else 3.88
  var top=p+Y*height
  if s<680.:
   _post(p.x,p.y+height*.5,p.z,.108,height+.49,CHESTNUT)
   _post(p.x,p.y+.468,p.z,.152,.921,JADE)
   for h in [.16,.91,height,height+.19]:
    _post(p.x,p.y+h,p.z,.164,.072,GOLD,5)
   _orb(top+Y*.31,.183,GOLD,5)
   _emit("banner",top+X*side*.606-Y*.315,Vector3(1.208,.649,1.1),JADE if s==666. else 0xf44822,7,Basis(Y,PI if side<0 else 0.))
  if s>660.:
   _rope(prev,top,.677,10,.491)
  prev=top

func _stripe():
 # Sample each square at its corners. The check pattern stays on the camber.
 for j in 3:
  for i in 18:
   var s=680.+(j-1.)*.275
   var l=(i-8.5)*.275
   var m=_path.point(s,l)-position
   var u=(_path.point(s,l+.14)-_path.point(s,l-.14))/.28
   var w=(_path.point(s-.14,l)-_path.point(s+.14,l))/.28
   _emit("timber",m+Y*.021,Vector3(.275,.018,.275),WHITE if (i+j)%2 else 0xe7221a,0,Basis(u,Y,w))
 for j in [-1,1]:
  var s=680.+j*.477
  var v=_path.point(s,-2.48)-position
  for i in 12:
   var a=_path.point(s,(i+1.)*4.96/12.-2.48)-position
   _line(v+Y*.014,a+Y*.014,.032,WHITE,0)
   v=a

func _burst(key:String,n:int,kind:int)->MultiMesh:
 var mm=MultiMesh.new()
 mm.transform_format=MultiMesh.TRANSFORM_3D
 mm.use_colors=true
 mm.use_custom_data=true
 mm.mesh=_library[key]
 mm.instance_count=n
 for i in n:
  mm.set_instance_color(i,_shade(FESTIVE[int(floor(i*1.382))%6] if kind==9 else (GOLD if i%3 else WHITE)))
  mm.set_instance_custom_data(i,Color(kind,0.,0.,0.))
 var inst=MultiMeshInstance3D.new()
 inst.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
 inst.multimesh=mm
 inst.material_override=_material
 inst.extra_cull_margin=1.
 _showers.add_child(inst)
 return mm

func build(road):
 _path=road
 position=road.point(680.)
 _prepare()
 _cloth_mesh()
 _start("Laurel",O,0.)
 _crown()
 _stripe()
 for side in [-1,1]:
  _approach(side)
 _flush()
 for side in [-1,1]:
  _start("PillarL" if side<0 else "PillarR",O,0.)
  if side>0:_post_r=_zone
  _pier(side)
  _flush()
 var st=SurfaceTool.new()
 st.begin(Mesh.PRIMITIVE_TRIANGLES)
 for i in 8:
  st.add_vertex(O)
  for h in [i,i+1]:
   st.add_vertex(Basis(Z,h*PI*.25).x*(.135 if h%2 else .565))
 st.generate_normals()
 _library["star"]=st.commit()
 _showers=Node3D.new()
 _showers.visible=false
 add_child(_showers)
 _paper=_burst("timber",216,9)
 _glints=_burst("star",96,10)

func _spray(mm:MultiMesh,t:float,s:float,spark:bool):
 var base:Vector3=_path.point(s)-position
 var cam=get_viewport().get_camera_3d()
 var eye:Vector3=to_local(cam.global_position) if cam else Vector3(0.,1.,30.)
 for i in mm.instance_count:
  var side=1. if i%2 else -1.
  var r=fposmod(i*.6180339887,1.)
  var v=fposmod(i*.146921+sin(i*26.)*.75,1.)
  var q=fposmod(i*.3177+cos(i*13.)*.5,1.)
  var p:Vector3
  var size:Vector3
  var axis:Basis
  if spark:
   var age=t-r*2.72
   var k=clampf(age/.91,0.,1.)
   var x=side*(.78+v*1.52+.19*sin(6.*k+i))
   p=base+Basis(Y,1.02*smoothstep(.0,2.28,t))*Vector3(x,.08+q*2.01+.42*k,-.67-v*1.11)
   var a=(.046+.103*q)*pow(sin(k*PI),2.)
   size=Vector3.ONE*maxf(.0001,a)
   axis=Basis(Y,1.04*smoothstep(.0,2.28,t))*Basis(Z,.41*sin(5.*k+i))
  else:
   var age=t-.23*r-(i%3)*.39
   var k=maxf(age,0.)
   var flight=(1.-exp(-2.65*k))
   var x=side*(3.06-flight*(1.11+q*2.25)+.24*sin(k*6.+i)*flight)
   var y=.56+(2.13+v*3.69)*(1.-exp(-4.5*k))-k*1.85
   var z=-(i%3)*4.68-r*3.69+flight*.77*sin(i*16.+k)
   p=Vector3(_path.center_x(680.-z)-position.x+x,y,z)
   var scale_p=smoothstep(.31,1.45,p.distance_to(eye))*smoothstep(0.,.08,age)*smoothstep(.02,.41,y)*(1.-smoothstep(2.54,3.51,t))
   size=Vector3(.044,.116,.005)*maxf(.0001,scale_p*(.65+.56*r))
   axis=Basis(Z,i+age*(3.+v*7.))*Basis(Y,age*(6.+r*7.)+i)*Basis(X,age*3.)
  mm.set_instance_transform(i,Transform3D(axis*Basis.from_scale(size),p))

func update_finish(t:float,state):
 visible=state.s>512.
 if not visible:return
 _material.set_shader_parameter("breeze",t)
 var win:bool=state.mode==2
 var clock:float=state.finish_timer if win else 0.
 # Only cut away the near pier when a stopped, off-centre rider's camera
 # orbit would pass through it. All other views retain both piers.
 _post_r.visible=true
 if win and state.s<683.5:
  var cam=get_viewport().get_camera_3d()
  if cam:
   var eye=to_local(cam.global_position)
   var rider:Vector3=_path.point(state.s,state.lane)-position
   var near=Geometry2D.get_closest_point_to_segment(Vector2(3.36,0.),Vector2(eye.x,eye.z),Vector2(rider.x,rider.z))
   _post_r.visible=near.distance_to(Vector2(3.36,0.))>.71
 _showers.visible=win and clock<3.63
 if _showers.visible:
  _spray(_paper,clock,state.s,false)
  _spray(_glints,clock,state.s,true)
