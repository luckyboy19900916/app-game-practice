// 小汀 — a river kingfisher. Local forward -Z, feet at y=0. All colours are sRGB.
// Each joint is baked into one vertex-coloured mesh. Pinions morph between
// folded and extended fans while the shoulder controls the downstroke.
function makeKingfisher(parent){
 const root=node(parent,'小汀'),body=node(root,'胸腹',0,.194,0)
 const neck=node(body,'颈',0,.124,-.134),head=node(neck,'头')
 const tip=node(head,'喙尖',0,-.013,-.348),tail=node(body,'尾',0,-.028,.147)
 const {cos,sin,atan2,sqrt,abs,pow}=Math
 const Z=vec(0,0,1),Y=vec(0,1,0),batch=new Map(),eyes=[],wings=[],legs=[]
 const dark=0x092446,ink=0x101828,blue=0x075095,sky=0x149ee5,lagoon=0x038b90,
 mint=0x40dfcc,jade=0x047b76,ice=0x7aebe8,cream=0xfff2cf,white=0xfffdf2,
 amber=0xf28926,honey=0xffbc56,rust=0xce491a,pink=0xf6633e
 const fabric=new T.MeshStandardMaterial({vertexColors:true,roughness:.61,metalness:.058})
 const eyeMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.191,metalness:.13})
 const identity=new T.Quaternion()
 function add(b,g,tint,at=vec(),rot=identity,radii=vec(1,1,1),grade=.14){
   const m=new T.Matrix4().compose(at,rot,radii)
   g.applyMatrix4(m)
   if(!batch.has(b))batch.set(b,{positions:[],normals:[],colors:[],ids:[]})
   const q=batch.get(b),offset=q.positions.length/3
   const P=g.attributes.position,N=g.attributes.normal,shade=color(tint)
   for(let j=0;j<P.count;j++){
    const v=vec().fromBufferAttribute(P,j),n=vec().fromBufferAttribute(N,j)
    const c=shade.clone().multiplyScalar(1+grade*n.y)
    q.positions.push(v.x,v.y,v.z);q.normals.push(n.x,n.y,n.z);q.colors.push(c.r,c.g,c.b)
   }
   for(const id of g.index.array)q.ids.push(offset+id)
 }
 function oval(b,c,x,y,z,a,h,d,rx=0,ry=0,rz=0,n=18){
  add(b,new T.SphereGeometry(1,n,Math.max(7,n>>1)),c,vec(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),vec(a,h,d))
 }
 function line(b,c,p,q,r,e=r,n=9){
   const delta=q.clone().sub(p)
   add(b,new T.CylinderGeometry(e,r,delta.length(),n),c,p.clone().lerp(q,.5),new T.Quaternion().setFromUnitVectors(Y,delta.normalize()))
 }
 function arc(b,c,pts,r){
  add(b,new T.TubeGeometry(new T.CatmullRomCurve3(pts),12,r,6,false),c)
 }
 function finish(b,q,material=fabric){
  const g=new T.BufferGeometry()
  for(const [slot,a] of [['position',q.positions],['normal',q.normals],['color',q.colors]])g.setAttribute(slot,new T.Float32BufferAttribute(a,3))
  g.setIndex(q.ids)
  const mesh=new T.Mesh(g,material)
  mesh.castShadow=mesh.receiveShadow=true
  b.add(mesh);return mesh
 }
 // A lens section following the shaft, tapering to a tip. The distal band,
 // raised central shaft and edge colour are baked into the same surface.
 function feather(b,c,base,end,normal,width,depth,accent=null,detail=10){
   if(!batch.has(b))batch.set(b,{positions:[],normals:[],colors:[],ids:[]})
   const q=batch.get(b),N=detail,M=12,offset=q.positions.length/3
   const D=end.clone().sub(base),L=D.length(),d=D.clone().normalize()
   const w=normal.clone().cross(d).normalize(),n=d.clone().cross(w)
   const primary=color(c),edge=color(accent??c)
   for(let i=0;i<=N;i++){
    const u=i/N,v=.002+.996*u,s=pow(sin(pi*v),.638)*(.957+.073*v)
    const dv=.638*pi*cos(pi*v)*pow(sin(pi*v),-.362)*(.957+.073*v)+.073*pow(sin(pi*v),.638)
    for(let j=0;j<M;j++){
     const a=j*2*pi/M,f=cos(a),h=sin(a),ridge=abs(f)<.01
     const p=base.clone().addScaledVector(D,u).addScaledVector(w,s*width*f)
       .addScaledVector(n,depth*(s*h*(ridge?1.15:1)+.46*sin(pi*u)))
     const norm=w.clone().multiplyScalar(f*depth/width).addScaledVector(n,h).addScaledVector(d,-dv*depth/L).normalize()
     const col=primary.clone().lerp(edge,accent===null?0:clamp((u-.674)*5,0,1)*(.8-.56*abs(f)))
       .multiplyScalar((.768+.295*u+.131*norm.y)*(ridge?1.22:abs(f)>.84?.76:1))
     q.positions.push(p.x,p.y,p.z);q.normals.push(norm.x,norm.y,norm.z);q.colors.push(col.r,col.g,col.b)
     if(i>0){
      const a0=offset+(i-1)*M+j,a1=offset+(i-1)*M+(j+1)%M
      q.ids.push(a0,a1,a0+M,a1,a1+M,a0+M)
     }
    }
   }
 }
 // Rufous belly, clean white bib, blue mantle and the turquoise spinal flash.
 oval(body,rust,0,.004,.009,.132,.147,.209,.301,0,0,34)
 oval(body,amber,0,-.003,-.017,.135,.143,.191,.274,0,0,34)
 oval(body,honey,0,-.017,-.087,.115,.112,.138,.234,0,0,24)
 oval(body,cream,0,.056,-.14,.113,.091,.099,.47,0,0,26)
 oval(body,lagoon,0,.046,.051,.131,.097,.19,.381,0,0,32)
 for(let i=-3;i<=3;i++){
  const x=.022*i
  feather(body,abs(i)<2?sky:jade,vec(x,.156-abs(x)*.23,-.01),vec(x*.81,.023,.233-abs(x)*.37),Y,.024,.034,abs(i)<2?ice:mint)
 }
 for(let i=-4;i<=4;i++){
  const f=i/4
  feather(tail,abs(i)>2?blue:sky,vec(.04*f,0,0),vec(.096*f,-.057,.219-.028*f*f),Y,.031,.017,abs(i)>2?lagoon:mint)
 }
 // The face is built up in colour fields. All facial details inherit neck motion.
 oval(head,lagoon,0,0,0,.143,.121,.153,0,0,0,36)
 oval(head,jade,0,.032,.014,.142,.092,.139,0,0,0,32)
 oval(head,cream,0,-.072,-.038,.118,.062,.114,.07,0,0,28)
 oval(head,white,0,-.066,-.084,.089,.049,.084,.28,0,0,26)
 for(const side of [-1,1]){
  const s=side
  oval(head,dark,s*.084,.001,-.069,.059,.048,.085,.18,-s*.41,0,30)
  oval(head,amber,s*.127,-.015,-.027,.025,.04,.062,-.12,-s*.12)
  oval(head,cream,s*.116,-.022,.054,.031,.029,.068,-.29,s*.37)
  oval(head,blue,s*.119,-.046,-.045,.016,.012,.071,-.08,-s*.19)
  oval(head,honey,s*.12,.046,-.098,.009,.006,.029,-.24,-s*.632)
  for(let j=0;j<4;j++){
   feather(head,j%2?sky:lagoon,vec(.115*s,-.042+j*.005,-.11),vec(.133*s,-.05+j*.005,.045),vec(s,0,0),.01,.012,mint)
  }
  const socket=node(head,'眼眶',s*.121,.009,-.111)
  socket.quaternion.setFromUnitVectors(Z,vec(s*.737,.056,-.673).normalize())
  oval(socket,0xb97328,0,0,.004,.041,.04,.016)
  oval(socket,0x211c22,0,0,.007,.039,.038,.019)
  const iris=node(socket,'琥珀眼')
  oval(iris,0x6a381b,0,0,.009,.034,.034,.021)
  oval(iris,0x070e18,0,.003,.013,.031,.031,.021,0,0,0,28)
  oval(iris,white,.009*s,.016,.032,.0073,.0073,.003)
  oval(iris,0xb9eaff,-.011*s,-.008,.033,.0031,.0031,.0018)
  const lid=node(socket,'眼睑')
  oval(lid,dark,0,0,.019,.041,.039,.018)
  arc(lid,ink,[vec(-.035,.002,.031),vec(0,-.007,.038),vec(.035,.002,.031)],.002)
  eyes.push({iris,lid})
 }
 // Layered crown, with little mint-coloured tips in staggered rows.
 for(let row=0;row<5;row++)for(let j=-5;j<=5;j++){
  const a=row*.475-.99,u=(j+.3*(row%2))*.206
  const at=f=>vec(.142*sin(u),.128*cos(u)*cos(f),.157*cos(u)*sin(f)+.006)
  const n=vec(sin(u),cos(u)*cos(a),cos(u)*sin(a))
  const p=at(a),q=at(a+.661)
  q.z+=row===4?.029:.003
  feather(head,[jade,lagoon,0x087378,0x068393][(row+j+12)%4],p,q,n,.0185,.0105,(j+row)%2?mint:0x20a9ac)
 }
 // Top and bottom mandibles taper independently. The seam splits at the gape.
 for(const s of [-1,1]){
  line(head,s>0?ink:0x392629,vec(0,s*.014-.011,-.113),vec(0,s*.0016-.013,-.347),.031,.0016,22)
  line(head,s>0?0x293648:0xd96126,vec(0,s*.031-.011,-.14),vec(0,s*.001-.013,-.337),.011,.001,16)
  oval(head,0x090d14,s*.022,.011,-.171,.003,.004,.012,0,-s*.15)
  line(head,0x090d14,vec(s*.024,-.011,-.134),vec(s*.0004,-.013,-.346),.003,.0008)
 }
 for(const s of [-1,1]){
  // The toes stand exactly on zero and curl at the tips.
  const leg=node(root,'红足',.055*s,0,.006)
  legs.push(leg)
  line(leg,0xcb4325,vec(0,.015,-.004),vec(0,.063,.035),.011,.013)
  line(leg,pink,vec(0,.063,.035),vec(0,.107,-.007),.012,.017)
  oval(leg,0xef6234,0,.064,.035,.014,.013,.014)
  oval(leg,pink,0,.014,-.006,.023,.011,.024)
  for(const j of [-1,0,1,2]){
   const end=j===2?vec(.016*s,.006,.065):vec(.032*j,.006,-.09+.014*abs(j))
   const mid=end.clone().multiplyScalar(.59);mid.y=.014
   arc(leg,pink,[vec(0,.012,.002),mid,end],.006)
   oval(leg,rust,mid.x,mid.y,mid.z,.0074,.007,.008)
   line(leg,0x4e3531,end,vec(end.x*1.13,.001,end.z*1.13),.005,.0006)
  }
  const pivot=node(body,'肩',s*.096,.046,-.058)
  const rootWing=node(pivot,'覆翼')
  oval(rootWing,0x107ea1,.018*s,-.013,.047,.049,.084,.091,.33)
  oval(rootWing,blue,.016*s,-.029,.118,.035,.092,.152,.33,0,0,26)
  oval(rootWing,lagoon,.028*s,-.002,.072,.025,.076,.113,.41)
  function fan(spread){
   const key={}
   for(let k=0;k<3;k++){
    const count=[13,11,9][k]
    for(let i=0;i<count;i++){
     const f=i/(count-1),u=f-.5,rank=[.0,.029,.056][k]
     const base=spread?vec(s*(.006+.056*(2-k)),.013+rank*.44,-.053+.123*f):
        vec(s*(.027+k*.014),.068-.158*f,.079-.046*k)
     const tipP=spread?vec(s*([.476,.315,.197][k]-.237*f*f*(1-k*.17)-.02*cos(pi*2*f)),.017+rank*.79-.071*f*f,
        [-.016,-.041,-.048][k]+(.425-.066*k)*f-.057*f*f):
        vec(s*(.046+rank*.382-.075*u*u),.038-.159*f-k*.001,[.293,.227,.155][k]-.072*f-.122*u*u)
     const tint=[[0x123d77,0x034f90,0x0364a8],[0x0879b1,0x0979ac,0x048698],[lagoon,jade,0x0ca29c]][k][i%3]
     const accent=k===0?0x299cbd:k===1?sky:i%2?ice:mint
     const norm=spread?vec(s*.05,1,0):vec(s,.18-.36*f,.05)
     feather(key,tint,base,tipP,norm,spread?[.051,.046,.039][k]:[.020,.023,.026][k],spread?.011:.012,accent,14)
    }
   }
   const q=batch.get(key);batch.delete(key);return q
  }
  const folded=fan(false),open=fan(true)
  const mesh=finish(pivot,folded)
  mesh.geometry.morphAttributes.position=[new T.Float32BufferAttribute(open.positions,3)]
  mesh.geometry.morphAttributes.normal=[new T.Float32BufferAttribute(open.normals,3)]
  mesh.updateMorphTargets();mesh.frustumCulled=false
  wings.push({pivot,mesh,rootWing,s})
 }
 for(const [bone,q] of batch)finish(bone,q,eyes.some(e=>e.iris===bone)?eyeMat:fabric)
 batch.clear()
 function pose(t,air,stroke,peck,headYaw,blink,crest){
  const fly=clamp(air,0,1),dip=clamp(peck,0,1),tilt=clamp(crest,0,1)
  const flap=sin(stroke),breath=sin(t*3.14)
  body.position.y=.194+(1-fly)*.004*breath+fly*.009*flap
  body.rotation.x=.037*breath*(1-dip)*(1-fly)-.278*dip-.204*fly
  neck.rotation.y=headYaw
  head.rotation.z=tilt*.316*(1-dip)+.025*sin(t*2)*(1-dip)
  const rest=.028*sin(t*4.41)+.129*fly+.138*tilt
  // Solve the height of the beak tip in the bird's own frame. Rotation of
  // root is completely left to the caller, including while tracking food.
  const pitch=body.rotation.x,H=body.position.y+neck.position.y*cos(pitch)-neck.position.z*sin(pitch)
  const A=cos(pitch)*cos(head.rotation.z)-sin(pitch)*sin(headYaw)*sin(head.rotation.z)
  const B=-sin(pitch)*cos(headYaw)
  const cy=tip.position.y,cz=tip.position.z
  const X=A*cy+B*cz,Y0=-A*cz+B*cy
  const target=Math.asin(clamp((.011-H)/Math.hypot(X,Y0),-.999,.999))-atan2(X,Y0)
  head.rotation.x=rest+(target-rest)*dip
  for(const {iris,lid} of eyes){
    iris.scale.y=Math.max(.012,1-blink)
    lid.visible=blink>.03
    lid.scale.y=Math.max(.01,blink)
    lid.position.y=.034*(1-blink)
  }
  for(const {pivot,mesh,rootWing,s} of wings){
   pivot.position.x=s*(.086+.014*fly)
   pivot.rotation.z=s*(fly*(flap*.99+.131)+.019*breath)
   pivot.rotation.y=s*(fly*.111*cos(stroke)-.054*tilt*(1-fly))
   mesh.morphTargetInfluences[0]=fly
   rootWing.scale.set(1+.62*fly,1-.69*fly,1-.47*fly)
  }
  tail.rotation.x=sin(t*3.06)*.065-dip*.289+fly*.345
  tail.rotation.y=.107*sin(2.31*t)+.083*fly*cos(stroke)
  tail.scale.x=1+.331*fly
  for(const foot of legs){
    foot.rotation.x=-1.126*fly
    foot.scale.setScalar(1-.413*fly)
    foot.position.setY(fly*.139)
    foot.position.z=.006+fly*.127
  }
 }
 pose(0,0,0,0,0,0,0)
 return {root,pose,tip}
}
