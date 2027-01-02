function islandPier(){
 const p=V(2.14,.435,4.384),boards=new Shapes(),glasses=new Shapes(),gilt=new Shapes()
 const r=rng(6317)
 const x1=1.43,x2=2.85,z1=3.53,z2=5.21
 const red=0x7b3a24,edge=0x42261c,timber=0x93643f,brass=0xb38042
 for(let i=0;i<12;i++){
  const z=3.55+i*.147
  boards.box(V(2.14,.377,z),V(1.506+r()*.068,.1,.14),C(timber).multiplyScalar(.74+r()*.47),[0,(r()-.5)*.018,(r()-.5)*.006])
  for(let k=0;k<13;k++){
   const q=V(1.61+r()*1.09,.429,z+.104*(r()-.5))
   boards.box(q,V(.11+.36*r(),.002,.0019+.0021*r()),C(0x694127).multiplyScalar(.9+r()*.56),[0,.041*r(),0])
  }
  for(let x of [1.585,2.693])gilt.bar(V(x,.4,z),V(x,.435,z),.014,edge)
 }
 for(let x of [1.587,2.694])boards.box(V(x,.297,4.34),V(.098,.122,1.86),edge)
 for(let x of [x1,x2]){
  for(let z of [3.64,4.41,5.135]){
    const top=.6+(z===4.41?.33:0)
    boards.bar(V(x,-.21,z),V(x,top,z),.063,edge,12)
    for(let i=0;i<3;i++)gilt.bar(V(x,top-.123+i*.028,z),V(x,top-.097+i*.028,z),.071,i===2?brass:0xc8965c,12)
    boards.bar(V(x,top-.047,z),V(x,top,z),.083,0x302528,12)
  }
 }
 const lamploc=V(2.855,1.135,4.41)
 function lamp(q,s){
  const L=(x,y,z)=>q.clone().add(V(x,y,z).multiplyScalar(s))
  boards.box(L(0,-.217,0),V(.4,.066,.4).multiplyScalar(s),edge)
  glasses.box(q,V(.284,.379,.284).multiplyScalar(s),0xffd078)
  for(let side of [-1,1]){
    for(let turn of [-1,1]){
      boards.bar(L(.15*side,-.2,.15*turn),L(.15*side,.202,.15*turn),.022*s,red)
      boards.bar(L(.046*side,-.2,.148*turn),L(.046*side,.202,.148*turn),.005*s,edge)
    }
    for(let h of [-.143,.143])boards.bar(L(-.159,h,.148*side),L(.159,h,.148*side),.011*s,red)
  }
  for(let i=0;i<4;i++)boards.box(L(0,.19+i*.039,0),V(.48-i*.096,.045,.48-i*.096).multiplyScalar(s),i===1?brass:0x252d2f)
  gilt.egg(L(0,.37,0),V(.05,.083,.05).multiplyScalar(s),brass,null,19)
 }
 lamp(lamploc,.97)
 // Fretwork trim on the glazed panels, rope and a small mooring knot.
 const rope=new Shapes()
 for(const side of [-1,1]){
    for(const j of [-1,1])for(let k of [-1,1]){
       let a=V(side*.122,k*.12,j*.151).add(lamploc)
       let b=a.clone().add(V(-side*.061,0,0)),c=a.clone().add(V(0,-k*.047,0))
       gilt.bar(b,c,.0051,brass);boards.bar(a,b,.004,edge);boards.bar(a,c,.004,edge)
    }
    for(let n=0;n<3;n++){
      let x=2.14+.71*side,z=3.64+n*.749,y=n===1?.826:.495
      for(let i=0;i<4;i++){
         const tor=new T.TorusGeometry(.074,.009,6,20)
         rope.add(tor,V(x,y+.015*i,z+(n===1?.021:n===2?-.003:0)),unit,i%2?0xb87d44:0xc89156,[PI*.5+.061*i,0,.05])
         tor.dispose()
      }
    }
 }
 const twine=[]
 for(let i=0;i<270;i++){
    let a=i*TAU/54,r=.059+.00054*i
    twine.push(V(1.735+r*sin(a),.444+.003*sin(3*a),4.79+r*cos(a)))
 }
 rope.bend(twine,.0112,0xa66d3b,265,6)
 rope.bend([twine.at(-1),V(1.571,.452,5.049),V(1.421,.469,5.027),V(1.354,.508,5.132)],.0112,0xba8445)
 rope.done(root)
 fadeShadow(root,V(1.745,.437,4.78),.63,.53,.79)
 const pot=V(2.64,.53,3.92)
 boards.egg(pot,V(.153,.169,.153),0x2b6a69,null,19)
 boards.bar(pot.clone().addScaledVector(up,.062),pot.clone().addScaledVector(up,.15),.13,0x356055,21)
 for(let i=0;i<16;i++){
    const q=pot.clone().addScaledVector(up,.104),dir=radial(1,2.4*i)
    const end=q.clone().addScaledVector(dir,r()*.16).addScaledVector(up,.21+r()*.21)
    boards.bar(q,end,.004,0x385627,5)
    const mid=end.clone().lerp(q,.43)
    boards.egg(mid,V(.027,.109,.033),0x849338,[.58,0,.53*sin(i)])
    boards.egg(end,V(.022,.022,.022),0xffb043)
    for(let j=0;j<7;j++){
       const a=j*TAU/7
       boards.egg(end.clone().add(radial(.027,a,.004)),V(.024,.009,.012),i%3?0xffad32:0xffe9ca,[.08,-a,.66,'YXZ'],9)
    }
 }
 boards.done(root);gilt.done(root,lacquer)
 const glow=new T.MeshBasicMaterial({color:0xffcc7d})
 glasses.done(root,glow,false)
 const light=aura(scene,lamploc.clone().add(V(-.05,.034,.22)),1.62,0xff9732,.56)
 const spot=fadeShadow(scene,V(p.x,.439,p.z),1.043,.78,.83)
 const hanging=branch(scene)
 const flickers=[],embers=[],lanterns=[]
 const count=205,bits=new T.BufferGeometry(),xyz=new Float32Array(3*count),rgb=new Float32Array(3*count)
 const points=new T.Points(bits,new T.PointsMaterial({size:.106,map:dots,vertexColors:true,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
 for(let i=0;i<count;i++){
   const theta=r()*TAU,len=r(),sun=i%5===0
   const x=cos(theta)*(3.4+len*4.66),z=sin(theta)*(2.+len*3.92)
   const y=max(0,env.ground(x,z))+.18+r()**2*(sun?4.54:1.32)
   flickers.push({x,y,z,s:r()*5.74,w:.32+r()*.66})
 }
 bits.setAttribute('position',new T.BufferAttribute(xyz,3))
 bits.setAttribute('color',new T.BufferAttribute(rgb,3));points.frustumCulled=false;scene.add(points)
 const halos=points.clone();halos.material=points.material.clone();halos.material.size=.423;halos.material.opacity=.14;scene.add(halos)
 // Pleated sky lanterns with alternating varnished ribs. One instanced draw.
 const skin=new Shapes(),panel=14,redPaper=C(0xf06127)
 for(let k=0;k<panel;k++){
   const d=radial(1,TAU*k/panel),n=radial(1,TAU*(k+1)/panel)
   const pos=(d,r,h)=>d.clone().multiplyScalar(r).addScaledVector(up,h)
   const layers=[[-.26,.128],[-.19,.192],[.17,.184],[.26,.12]]
   for(let j=1;j<4;j++){
     const [lo,a]=layers[j-1],[hi,b]=layers[j]
     let col=(j===2?redPaper:C(0xd73a17)).clone().multiplyScalar(.73+.17*sin(k*1.7)+.33*(j===2))
     skin.quad(pos(d,a,lo),pos(n,a,lo),pos(n,b,hi),pos(d,b,hi),col)
     skin.bar(pos(d,a,lo),pos(d,b,hi),.005,0x601915,4)
   }
   skin.bar(pos(d,.134,-.261),pos(n,.134,-.261),.012,0x763d2f,4)
   skin.tri(pos(d,.127,.26),pos(n,.127,.26),V(0,.262,0),0xbd261b)
 }
 skin.egg(V(0,-.255,0),V(.085,.062,.085),C(0xffcd58).multiplyScalar(2))
 const item=skin.done(hanging,luminous)
 hanging.remove(item)
 const all=new T.InstancedMesh(item.geometry,item.material,56);all.count=0;all.frustumCulled=false;scene.add(all)
 function lantern(p,t){
  const node=new T.Object3D()
  const glow=aura(scene,p,1.73,0xff8338,.31)
  lanterns.push({p:p.clone(),t,node,glow,seed:r()*5.97,f:.57+r()*.65})
  if(lanterns.length>56)drop()
 }
 function drop(){
   const n=lanterns.shift()
   if(n){scene.remove(n.glow);n.glow.material.dispose()}
 }
 function clear(){while(lanterns.length)drop()}
 function update(t,night,wind,lit){
   spot.position.copy(cat.position);spot.position.y+=.004
   spot.visible=cat.position.y>.38
   light.material.opacity=(.134+night*.47)*(.943+.052*cos(t*8.3))
   glow.color.set(0xffbc62).multiplyScalar(.52+1.79*night)
   for(let i=0;i<count;i++){
    const m=flickers[i],j=i*3,a=t*m.w+m.s
    xyz[j]=m.x+.272*sin(a)+.29*cos(.71*a+m.s);xyz[j+1]=m.y+.22*sin(a*2.1);xyz[j+2]=m.z+.34*cos(.76*a)
    const br=(.49+.51*cos(m.s*5+2.71*a))**3*(.56+night*1.82+lit*.84)
    rgb[j]=br;rgb[j+1]=br*(i%3?.71:.97);rgb[j+2]=br*(i%3?.113:.293)
   }
   bits.attributes.position.needsUpdate=bits.attributes.color.needsUpdate=true
   let countLiving=0
   for(let i=lanterns.length-1;i>=0;i--){
    const b=lanterns[i],u=t-b.t
    if(u>19.){scene.remove(b.glow);b.glow.material.dispose();lanterns.splice(i,1);continue}
    let s=soft(.0,.73,u)*(1-soft(14,18,u))*b.f
    let n=b.node
    n.position.copy(b.p).add(V(.53*sin(u*.44+b.seed)+.117*u,.22+u*(.46+.162*b.f),-.19*u))
    n.rotation.set(.12*sin(1.34*u),.48*u,.11*cos(b.seed+.99*u))
    n.scale.setScalar(s);n.updateMatrix();all.setMatrixAt(countLiving++,n.matrix)
    b.glow.position.copy(n.position).addScaledVector(south,.18)
    b.glow.scale.setScalar(1.93*s);b.glow.material.opacity=.28+.047*sin(4.125*u)
   }
   all.count=countLiving;all.instanceMatrix.needsUpdate=true
 }
 return {update,lantern,clear,lanterns}
}
