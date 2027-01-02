// Hand-carved branch, folded hull and a six-sided oiled-paper lamp.
// Static details share instanced draws. Flower layers are real curved petals.
function makeFlowerPier(parent){
 const {sin,cos,abs,pow}=Math,TAU=2*pi
 let seed=371
 function random(){return (seed=seed*48271%2147483647)/2147483647}
 const piece=node(parent,'溪边横枝'),boat=node(parent,'折一盏河灯')
 const pin=vec(-.705,.097,-6.15),warm=0xffbd63
 const geos={berry:new T.SphereGeometry(1,10,7),stem:new T.CylinderGeometry(1,1,1,8),brick:new T.BoxGeometry(),bud:new T.SphereGeometry(1,15,8)}
 const m=new T.MeshStandardMaterial({roughness:.78,metalness:.026})
 function batch(g){
  const list={},d=new T.Object3D()
  function put(kind,p,size,col,rot){
   d.position.copy(p);d.scale.set(...size)
   if(rot?.isQuaternion)d.quaternion.copy(rot);else d.rotation.set(...(rot||[0,0,0]))
   d.updateMatrix();(list[kind]??=[]).push([d.matrix.clone(),col])
  }
  function line(a,b,r,col){
   const gap=b.clone().sub(a)
   put('stem',a.clone().lerp(b,.5),[r,gap.length()+r*.44,r],col,new T.Quaternion().setFromUnitVectors(vec(0,1,0),gap.normalize()))
  }
  function end(){
   for(const [shape,items] of Object.entries(list)){
    const mesh=new T.InstancedMesh(geos[shape],m,items.length)
    items.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color(c))})
    mesh.castShadow=mesh.receiveShadow=true;g.add(mesh)
   }
  }
  return {put,line,end}
 }
 const b=batch(piece)
 function limb(points,radius,finish){
  const path=new T.CatmullRomCurve3(points),n=19,around=10
  const ff=path.computeFrenetFrames(n,false)
  const pos=[],idx=[],rgb=[]
  for(let i=0;i<=n;i++){
   const p=path.getPointAt(i/n)
   for(let j=0;j<around;j++){
    const a=TAU*j/around+.15*sin(i*.48),r=lerp(radius,finish,i/n)*(1+.064*sin(7*a+1.9*i))
    const dir=ff.normals[i].clone().multiplyScalar(cos(a)).addScaledVector(ff.binormals[i],sin(a))
    pos.push(...p.clone().addScaledVector(dir,r).toArray())
    const c=color(0x633d2f).lerp(color(0xac7946),.09+.12*(1+sin(j*5.2+.11*i))+.11*random())
    if(dir.y>.69&&random()>.51)c.lerp(color(0x85a944),.66)
    rgb.push(c.r,c.g,c.b)
    if(i<n){
     const a0=i*around+j,a1=i*around+(j+1)%around
     idx.push(a0,a1,a0+around,a1,a1+around,a0+around)
    }
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setIndex(idx);geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.92}))
  piece.add(mesh);mesh.castShadow=mesh.receiveShadow=true
  return path
 }
 const branch=limb([vec(-2.35,-.42,-6.79),vec(-1.93,-.04,-6.50),vec(-1.66,.094,-6.42),vec(-1.29,-.022,-6.24),vec(-.89,.032,-6.18),vec(-.68,.046,-6.15),vec(-.49,.05,-6.159),vec(-.362,.12,-6.15)],.17,.027)
 for(let i=0;i<44;i++){
  const k=.2+random()*.42,p=branch.getPointAt(k)
  b.put('berry',p.add(vec(random()*.055,.078+random()*.019,random()*.104)),[.047,.029,.037],i%3?0x7d9f3c:0xabc54e)
 }
 function spray(points){
  const path=limb(points,.038,.005)
  for(let i=1;i<=12;i++){
   const p=path.getPointAt(.23+i*.06),a=i*2.4
   const tip=p.clone().add(vec(.083*cos(a),.049+.074*random(),.112*sin(a)))
   b.line(p,tip,.006,0x95523c)
   if(i%4===1||i===12){
    for(let j=0;j<5;j++){
     const u=j*TAU/5
     b.put('bud',tip.clone().add(vec(.052*cos(u),.052*sin(u),.005)),[.05,.035,.017],j%2?0xffe1d2:0xffacc0,[0,.4*sin(j),u])
    }
    b.put('berry',tip.clone().add(vec(0,0,.025)),[.024,.024,.019],0xffad4b)
    for(let j=0;j<6;j++){
     const u=TAU*j/6
     b.put('berry',tip.clone().add(vec(.018*cos(u),.022*sin(u),.041)),[.006,.006,.007],0xffea82)
    }
   }else{
    b.put('bud',tip,[.044,.012,.097],i%3?0x659545:0xb4cb5e,[-.53,a,.35])
    if(i%3===2)b.put('berry',tip.clone().add(vec(.04,.024,.017)),[.027,.035,.029],0xf88da3)
   }
  }
 }
 spray([vec(-1.59,.075,-6.4),vec(-1.48,.36,-6.5),vec(-1.58,.61,-6.71),vec(-1.33,.98,-6.74)])
 spray([vec(-1.42,.03,-6.3),vec(-1.26,-.035,-5.98),vec(-1.22,-.09,-5.76),vec(-1.07,-.06,-5.54)])
 b.end()
 const h=batch(boat),post=vec(.073,.147,-.057)
 // Curved sides of the skiff and cherry-coloured gunwales.
 const ribs=[]
 for(let i=0;i<=14;i++){
  const t=i/7-1,w=.305*(1-pow(abs(t),2.4))+.012
  const y=.096+.132*pow(abs(t),3.2)
  ribs.push([vec(t*.517,y,-w),vec(t*.517,y,w),vec(t*.517,.006+.12*pow(abs(t),3.5),0)])
  h.put('brick',vec(t*.48,.053+.094*pow(abs(t),3),0),[.071,.03,w*1.74],i%2?0xbe7041:0xf2ac63)
 }
 const hue=[0xa93824,0xe5763b,0xffdc8b,0xc54a27]
 const p=[],c=[]
 for(let i=0;i<14;i++)for(let s of [0,1]){
  const a=ribs[i],d=ribs[i+1]
  for(let j=0;j<3;j++){
   const t=j/3,t1=(j+1)/3
   for(let v of [a[s].clone().lerp(a[2],t),d[s].clone().lerp(d[2],t),a[s].clone().lerp(a[2],t1),d[s].clone().lerp(d[2],t),d[s].clone().lerp(d[2],t1),a[s].clone().lerp(a[2],t1)]){
    p.push(...v.toArray());c.push(...color(hue[(j+(i+s)%2)%4]).toArray())
   }
  }
  h.line(a[s],d[s],.013,0xffbd63)
 }
 const hull=new T.BufferGeometry()
 hull.setAttribute('position',new T.Float32BufferAttribute(p,3));hull.setAttribute('color',new T.Float32BufferAttribute(c,3));hull.computeVertexNormals()
 boat.add(new T.Mesh(hull,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.7})))
 h.put('stem',post,[.178,.078,.178],0x963c24)
 const pane=new T.MeshStandardMaterial({color:0xffeabd,emissive:0xff8427,emissiveIntensity:.04,roughness:.84})
 const lamp=new T.Mesh(new T.CylinderGeometry(.173,.145,.297,6),pane)
 lamp.position.copy(post);lamp.position.y=.328
 boat.add(lamp)
 for(let k=0;k<6;k++){
  const a=k*TAU/6
  h.line(vec(post.x+.145*sin(a),.177,post.z+.145*cos(a)),vec(post.x+.175*sin(a),.482,post.z+.175*cos(a)),.009,0x903923)
  const d=a+pi/6
  h.put('brick',vec(post.x+.141*sin(d),.333,post.z+.141*cos(d)),[.049,.049,.006],0xd6502d,[0,d,.785])
 }
 for(const [r,y,shade] of [[.147,.185,0xcd5c2e],[.19,.486,0x863721],[.175,.51,0xf7b443],[.124,.532,0xc74426],[.062,.559,0xffbc4a]]){
  h.put('stem',vec(post.x,y,post.z),[r,.023,r],shade)
 }
 h.put('berry',vec(post.x,.59,post.z),[.032,.042,.032],0xf6b444)
 h.end()
 const lampLight=new T.PointLight(0xff782b,0,2.97)
 lampLight.position.copy(lamp.position);lampLight.position.z+=.205
 boat.add(lampLight)
 const glow=sprite(boat,[post.x,.345,.147],1.38,0xff9a32)
 const petals=[],locks=[[-.26,.145,.05],[.301,.157,.087],[.019,.163,.189]]
 for(let k=0;k<3;k++){
  const flower=node(parent,'花信 '+k),f=batch(flower)
  for(let i=0;i<12;i++){
   const a=TAU*i/6+(i>=6?.5:0),r=i<6?.067:.043
   f.put('bud',vec(sin(a)*r,i<6?0:.019,cos(a)*r),[.043,.017,.072],(i<6?[0xfe6682,0xff9c27,0xfee4c8]:[0xffbfa9,0xffe275,0xffffed])[k],[-.28,a,.0])
  }
  f.put('berry',vec(0,.031,0),[.044,.032,.044],0xef8a27)
  for(let i=0;i<9;i++)f.put('berry',vec(.035*cos(i*.698),.06,.035*sin(i*.698)),[.01,.014,.01],0xffdc60)
  f.end();petals.push(flower)
 }
 const sparks=Array.from({length:31},()=>sprite(parent,[0,0,0],.144,0xffbc48))
 function shine(t,k,amount){
  pane.emissiveIntensity=.045+k*(1.81+.1*sin(13*t))
  lampLight.intensity=k*(.74+.041*cos(13*t));glow.material.opacity=.01+.72*k
  for(let i=0;i<sparks.length;i++){
   const u=(i*.6142+.31*t)%1, a=2.39*i+t
   const s=sparks[i]
   s.visible=amount>.001
   if(!s.visible)continue
   s.position.copy(boat.position).add(vec((.26+.39*u)*cos(a),.22+1.25*u,.42*sin(a)+u*.76))
   s.material.opacity=amount*sin(pi*u)
  }
 }
 return {boat,pin,petals,slots:locks.map(p=>vec(...p)),shine}
}
