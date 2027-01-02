extends "res://skyfish.gd"
# The delivery bell startles terns ahead of the rider. Sailboats and terns
# share the same mesh builder as the airborne carp, without copying its rig.
var course
var boats:=[]
var birds:=[]
var groups:=[]
var starts:=[]
var lifted:=0
const ROOSTS=[38.,75.,141.,169.,221.,265.]
const SIDE_BANK=[1.,-1.,1.,-1.,1.,1.]
const SLATE=Color("#7c91a2")
const AIR=Color("#fff9e7")

func panel(bone:Node3D,tint:Color,a:Vector3,b:Vector3,c:Vector3,d:Vector3):
 var geom:=bucket(bone)
 var i:=geom.vertices.size()
 var n:=(c-a).cross(b-a).normalized()
 for p in [a,b,c,d]:
  geom.vertices.append(p)
  geom.normals.append(n)
  geom.colors.append(tint)
 for j in [0,1,2,2,3,0]:geom.indices.append(i+j)

func build(track):
 course=track
 var paper:=Shader.new()
 paper.code="""
shader_type spatial;
render_mode cull_disabled;
void fragment() {
 ALBEDO=pow(COLOR.rgb,vec3(2.15));
 ROUGHNESS=0.82;
 if (!FRONT_FACING) NORMAL *= -1.;
}
"""
 cloth.shader=paper
 for i in 5:
  var boat:=joint(self,"LakeCourier",O)
  skiff(boat,[RED,JADE,ORANGE,RED,BLUE][i])
  boats.append(boat)
 for k in ROOSTS.size():
  groups.append(-1.)
  for j in 4:
   var s:float=ROOSTS[k]+j*.83
   var l:float=SIDE_BANK[k]*(1.43+.61*sin(2.4*j+k))
   var perch:Vector3=course.point(s,l)+Y*.126
   starts.append(perch)
   var bird:=joint(self,"Tern",perch)
   birds.append(tern(bird))
 bake()
 reset()

func skiff(boat:Node3D,band:Color):
 oval(boat,BROWN,Y*.15,Vector3(2.35,.49,.84),O,.04)
 oval(boat,GOLD,Y*.35,Vector3(2.36,.24,.84))
 oval(boat,BLUE,Y*.43,Vector3(2.28,.22,.77))
 oval(boat,BROWN,Y*.58,Vector3(2.19,.13,.72))
 _rod(boat,BROWN,X*.22,X*.22+Y*5.36,.052)
 _rod(boat,GOLD,Y*.73-X*1.8,Y*.73+X*1.8,.053)
 panel(boat,band,Vector3(.19,5.3,0),Vector3(.19,4.85,0),Vector3(-.79,4.76,.15),Vector3(-.42,5.07,.1))
 for sgn in [-1.,1.]:
  var span:=2.13 if sgn<0. else 1.4
  var prev:=[]
  for i in 8:
   var u:=i/7.
   var y:float=.86+u*(3.96 if sgn<0. else 3.24)
   var hem:=[]
   for j in 5:
    var d:=j*.25
    hem.append(Vector3(.22+sgn*(.065+span*d*(1.-.96*u)),y+(.12-u*.34)*d,sin(PI*d)*.36*(1.-u)))
   if i>0:
    for m in 4:
     var tone:=band if (i==2 or i==6 or (sgn<0 and i<=4)) else AIR
     panel(boat,tone,prev[m],hem[m],hem[m+1],prev[m+1])
    if i%2==0:_rod(boat,CREAM,hem.front(),hem.back(),.022)
   prev=hem
 _rod(boat,INK,Vector3(-2.17,.47,0),Vector3(.22,5.12,0),.016)
 _rod(boat,INK,Vector3(2.17,.47,0),Vector3(.22,4.62,0),.016)
 for sign_x in [-1.,1.]:
  for step in 3:
   oval(boat,CREAM,Vector3(sign_x*(1.4+step*.69),.015,sin(step*1.8)*.48),Vector3(.63,.022,.044),O,0,8)

func tern(bird:Node3D):
 oval(bird,AIR,O,Vector3(.081,.084,.209),O,0.,9)
 oval(bird,AIR,Y*.071-Z*.16,Vector3(.076,.076,.08),O,0.,8)
 oval(bird,INK,Y*.102-Z*.16,Vector3(.075,.048,.08),O,0.,8)
 oval(bird,ORANGE,Y*.061-Z*.246,Vector3(.021,.024,.072),O,0.,8)
 var entry:=[bird]
 for sgn in [-1.,1.]:
  var w:=joint(bird,"Wing",Vector3(.037*sgn,.036,-.043))
  entry.append(w)
  var a:Vector3=X*sgn*.261+Y*.078
  var b:Vector3=X*sgn*.48+Y*.067+Z*.155
  panel(w,AIR,-Z*.047,Z*.094,a+Z*.128,a-Z*.019)
  panel(w,SLATE,a-Z*.019,a+Z*.128,b+Z*.034,b-Z*.027)
  panel(w,INK,b-Z*.027,b+Z*.034,b+Z*.131+X*sgn*.075,b+Z*.098+X*sgn*.068)
  panel(bird,AIR,Z*.123,Z*.11+X*sgn*.048,Z*.32+X*sgn*.096,Z*.272)
  _rod(bird,ORANGE,X*.044*sgn,X*.044*sgn-Y*.123,.009,5)
 return entry

func reset():
 for i in groups.size():groups[i]=-1.
 lifted=0
 step(0.,0.)

func ring(s:float):
 for i in ROOSTS.size():
  if groups[i]<0 and ROOSTS[i]>s and ROOSTS[i]<s+24.:
   groups[i]=.01
   lifted+=1

func step(dt:float,s:float):
 t+=dt
 for j in boats.size():
  var boat:Node3D=boats[j]
  var center:Vector3=[Vector3(39,0,-84),Vector3(27,0,-131),Vector3(20,0,-169),Vector3(32,0,-219),Vector3(22,0,-290)][j]
  var a:=.136*t+2.4*j
  boat.position=center+Vector3(3.8*sin(a),.034*sin(t*2.7+j),3.3*cos(a))
  boat.rotation=Vector3(.06*sin(t*1.6+j),.82+.62*sin(a),.03*sin(t+j))
 for k in groups.size():
  if groups[k]<.0 and ROOSTS[k]<s+6.8:groups[k]=.01
  if groups[k]>=.0:groups[k]+=dt
  for j in 4:
   var i:=k*4+j
   var b:Node3D=birds[i][0]
   var f:=maxf(0.,groups[k]-.14*j)
   b.visible=f<7.3 and absf(ROOSTS[k]-s)<80.
   if not b.visible:continue
   var side:float=SIDE_BANK[k] if k>1 else 1.
   var open:=smoothstep(.0,.26,f)
   var flight:=smoothstep(.0,1.54,f)
   var flutter:=sin(16.1*f+j*.57)*.68*(1.-smoothstep(1.6,2.7,f))+.22+.11*sin(t*4.+j)
   var flap:=lerpf(-1.46,flutter,open)
   birds[i][1].rotation=Vector3(.0,1.19*(1.-open),-flap)
   birds[i][2].rotation=Vector3(.0,-1.19*(1.-open),flap)
   b.rotation=Vector3(.51*open*(1.-flight),-.58*side+.2*sin(t+i),-.22*flight*sin(f+j))
   b.position=starts[i]+Vector3(side*f*(3.45+.62*j),.021*sin(t*3.4+i)+f*1.19+open*.42+flight*(1.58+.44*j+sin(f*2.+j)*.55),-f*(5.8+i*.066))
