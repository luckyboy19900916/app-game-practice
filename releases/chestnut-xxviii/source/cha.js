// Porcelain, lacquer and liquid. Dimensions are in the same coordinates as the lodge.
// Pieces are built on a turning profile. Each contiguous glaze is drawn in a single mesh.
function gardenTea(){
 const group=branch(scene,V(.56,2.563,.34)),base=branch(group,V(0,.203,0)),handle=branch(base)
 const finish=new T.MeshStandardMaterial({vertexColors:true,roughness:.31,metalness:.14,side:T.DoubleSide})
 const random=rng(5825), ink=0x17485d, jade=0x599994, ice=0x9ecbc4, white=0xd5ebdd, copper=0xb4792e, gold=0xe3ab53, wine=0x883020, lacquerRed=0x5c2117
 const clay=new Shapes(),shine=new Shapes()
 function turn(shape,profile,color,origin=V(),n=48,rotation){
  const lathe=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),n)
  shape.add(lathe,origin,unit,color,rotation);lathe.dispose()
 }
 function ring(shape,r,y,t,c,x=0,z=0,n=44){
   let g=new T.TorusGeometry(r,t,6,n)
   shape.add(g,V(x,y,z),unit,c,[PI/2,0,0]);g.dispose()
 }
 function lace(s,r,y,f,count,col,ph=0){
   for(let i=0;i<count;i++){
    const a=TAU*(i/count)+ph
    s.egg(radial(r,a,y),V(.0026*f,.008*f,.0037*f),col,[0,-a,.1],7)
   }
 }
 function sprig(s,r,y,start,w,color,bloom){
   const at=(a,h,d=0)=>radial(r+d,a+start,y+h*w)
   s.bend([at(-.78,-.01),at(-.43,.002),at(.015,-.002),at(.52,.013),at(.93,.01)],.00147*w,color)
   for(const [a,h,b] of [[-.58,.01,.92],[-.38,-.009,-.35],[.15,.011,.72],[.45,-.002,-.7],[.68,.024,.62]]){
    s.egg(at(a,h,.0009),V(.0019*w,.005*w,.011*w),color,[b,-a-start,0,'YXZ'],9)
   }
   for(const [a,h] of [[-.13,.011],[.92,.009]]){
    for(let l=0;l<5;l++){
     const k=l*TAU/5
     s.egg(at(a+.085*cos(k),h+.005*sin(k),.0016),V(.00165,.0048*w,.0049*w),bloom,[0,-a-start,0],8)
    }
    s.egg(at(a,h,.0031),V(.0017,.0034*w,.0034*w),gold,[0,-a-start,0],7)
   }
 }
 // Bent apron, brass inlay, edges wrapped in rosewood.
 const bench=new Shapes(),brass=new Shapes()
 for(const x of [-1,1])for(const z of [-1,1]){
   let p=V(x*.423,0,z*.159)
   turn(bench,[[.032,0],[.036,.007],[.027,.024],[.02,.048],[.029,.105],[.041,.152],[.035,.17]],0x5c2013,p,12)
   turn(brass,[[.031,.011],[.03,.02]],copper,p,12)
   bench.bend([p.clone().add(V(-x*.115,.146,0)),p.clone().add(V(-x*.052,.127,0)),p.clone().add(V(0,.044,0))],.015,0x712916)
 }
 for(let i=-1;i<=1;i++)bench.box(V(0,.182,i*.15),V(.948,.04,.15),[0x853922,0x913f22,0x83321e][i+1])
 for(let i=0;i<92;i++){
   let z=(random()-.5)*.439,x=random()*.66-.33
   bench.box(V(x,.2022,z),V(.03+.22*random(),.00025,.0011+.0014*random()),i%2?0x943e22:0x75311d)
 }
 for(let k of [-1,1]){
   for(let i=0;i<2;i++){
    const y=.157+i*.024
    brass.bar(V(-.477,y,k*.229),V(.477,y,k*.229),i?.002:.0034,i?gold:copper)
    brass.bar(V(k*.479,y,-.231),V(k*.479,y,.231),.0026,copper)
   }
   bench.box(V(0,.151,k*.201),V(.924,.05,.041),0x531e12)
   bench.box(V(0,.179,k*.219),V(.984,.044,.022),lacquerRed)
   bench.box(V(k*.468,.177,0),V(.022,.045,.456),lacquerRed)
   for(let i=-6;i<=6;i++){
    let x=i*.061
    brass.egg(V(x,.14,k*.222),V(.006,.006,.002),i%2?copper:gold,null,8)
   }
 }
 // Woven indigo runner hanging over the front and back edges.
 const runner=new Shapes()
 for(let i=0;i<25;i++){
   const x=-.373+i*.016
   let color=[0x163a45,0x1e5050,0x24474a][i%3]
   if(i===1||i===23)color=0xb48c4e
   runner.box(V(x,.204,0),V(.016,.003,.474),color)
   for(const k of [-1,1]){
    runner.box(V(x,.147,.235*k),V(.016,.117,.005),color)
    runner.bar(V(x,.104,k*.236),V(x+.003,.06+random()*.011,k*.243),.002,0xcca368,5)
    runner.egg(V(x,.115,k*.239),V(.0065,.0065,.001),gold,[0,0,.785],4)
   }
   if(i>1&&i<23)for(const k of [-1,1]){
     const h=.15+.014*sin(i*.652)
     runner.bar(V(x-.008,h,k*.238),V(x+.008,.15+.014*sin((i+1)*.652),k*.238),.0011,0xc99b59,5)
   }
 }
 runner.done(group);bench.done(group,lacquer);brass.done(group,finish)
 fadeShadow(group,V(0,.012,0),1.54,.995,.94)
 for(let x of [-.423,.423])for(let z of [-.159,.159])fadeShadow(group,V(x,.008,z),.24,.19,.92)
 fadeShadow(group,V(-.583,.011,-.736),.91,.713,.9)
 // Slender tea scoop & two camellia leaves beside the warming tile.
 const trim=new Shapes()
 for(let x of [.151,.366])trim.bar(V(x,.006,.145),V(x,.006,.185),.0068,ink)
 trim.bar(V(.095,.014,.164),V(.359,.014,.164),.0056,0xb87130)
 trim.egg(V(.367,.017,.164),V(.038,.008,.014),0xc18948,[0,0,.07],18)
 trim.bar(V(.083,.013,.164),V(.097,.013,.164),.006,copper)
 for(let i=0;i<7;i++)trim.egg(V(-.346+.043*sin(i*2.4),.007,-.123+.064*cos(i)),V(.007,.0026,.027),i%2?0x396038:0x637839,[0,i*.93,0],9)
 turn(trim,[[0,.002],[.143,.003],[.134,.013],[.028,.014],[0,.014]],0x31241c,V(.281,0,-.052))
 ring(trim,.121,.013,.003,copper,.281,-.052)
 trim.done(base,finish)
 // Warm persimmon clay with a hand-painted plum branch on each side.
 turn(clay,[[.045,0],[.083,.007],[.104,.027],[.12,.053],[.124,.084],[.116,.118],[.097,.142],[.069,.158],[0,.159]],wine)
 turn(clay,[[.068,.154],[.074,.16],[.068,.167],[.046,.178],[.014,.182],[.011,.19],[.018,.194],[.015,.205],[0,.209]],lacquerRed)
 for(let [r,y,d] of [[.069,.155,.003],[.074,.163,.002],[.015,.199,.0016],[.081,.009,.0023],[.122,.068,.002]])ring(shine,r,y,d,gold)
 lace(shine,.12,.062,.66,52,copper)
 for(let a of [PI/2,-PI/2]){
   sprig(shine,.122,.086,a,1.21,0x45231b,0xffcca2)
 }
 // Variable-width swan-neck spout, with a hollow lip.
 const sp=[[-.088,.067,.044],[-.121,.079,.036],[-.149,.113,.028],[-.17,.14,.02],[-.199,.154,.015],[-.225,.158,.0165]]
 const tip=V(-.225,.158,0)
 for(let i=1;i<sp.length;i++){
   const [x,y,r]=sp[i-1],[X,Y,R]=sp[i]
   let a=V(x,y,0),b=V(X,Y,0),d=b.clone().sub(a)
   let rot=new T.Quaternion().setFromUnitVectors(up,d.clone().normalize())
   const part=new T.CylinderGeometry(R,r,d.length()+.003,20,1,true)
   clay.add(part,a.clone().lerp(b,.5),unit,wine,rot);part.dispose()
   if(i===sp.length-1){
     let lip=new T.TorusGeometry(R,.0029,8,24)
     shine.add(lip,tip,unit,gold,new T.Quaternion().setFromUnitVectors(south,d.normalize()));lip.dispose()
     clay.egg(tip,V(.003,.015,.015),0x130c0b,null,12)
   }else clay.egg(b,V(R,R,R),wine,null,20)
 }
 clay.bend([V(.078,.128,0),V(.158,.161,0),V(.207,.14,0),V(.206,.089,0),V(.168,.043,0),V(.113,.037,0),V(.082,.049,0)],.014,0x682115,34,12)
 for(let i=0;i<10;i++){
    let a=(i/9-.5)*1.57
    shine.egg(V(.155+.056*cos(a),.109+.061*sin(a),0),V(.016,.005,.016),i%2?0xb57136:0xc99454,[0,0,a],14)
 }
 clay.done(handle,finish);shine.done(handle,finish)
 const shadow=fadeShadow(base,V(.281,.017,-.052),.5,.39,.69)
 const cups=[]
 for(let i=0;i<2;i++){
   let g=branch(base,V(i?.018:-.186,.003,i?-.058:.028)),bowl=new Shapes(),orn=new Shapes()
   const col=i?0x4a8292:jade
   turn(bowl,[[.027,0],[.044,0],[.044,.009],[.057,.014],[.075,.034],[.082,.06],[.083,.092],[.086,.101],[.082,.103],[.08,.102],[.078,.083],[.076,.049],[.065,.027],[.042,.016],[0,.016]],i?0x9ac4d4:white)
   turn(orn,[[.044,.009],[.059,.014],[.077,.035],[.083,.061]],col)
   turn(orn,[[.088,.003],[.097,.009],[.095,.015],[.059,.005]],col)
   lace(orn,.077,.04,1.24,26,i?0x9fcee3:ice)
   for(let k=0;k<3;k++)sprig(orn,.083,.076,k*TAU/3+1.49,.78,ink,i?0xc45836:0xde7851)
   for(const [r,y] of [[.096,.014],[.086,.101],[.082,.061],[.044,.009]])ring(orn,r,y,.00175,gold)
   bowl.done(g,finish);orn.done(g,finish)
   fadeShadow(g,V(0,.0028,0),.335,.34,.88)
   const amber=mesh(g,new T.CylinderGeometry(1,1,.002,48),new T.MeshStandardMaterial({color:i?0x9d350a:0xdb710c,roughness:.19,metalness:.23,emissive:0x843807,emissiveIntensity:.21}),false)
   const bud=branch(g),petals=new Shapes()
   for(let j=0;j<8;j++){
     let a=j*TAU/8
     petals.egg(radial(.015,a,.003),V(.017,.003,.009),j%2?0xffc470:0xffe5b6,[0,-a,.32],12)
   }
   petals.egg(V(0,.007,0),V(.011,.007,.011),0xe48d10,null,10);petals.done(bud,lacquer,false)
   let line=branch(g),edge=new Shapes()
   ring(edge,1,0,.019,0xffdf76,0,0,48)
   edge.done(line,luminous,false)
   const smoke=[]
   for(let n=0;n<7;n++){
     const w=aura(g,V(),.12,0xffead8,0)
     smoke.push(w)
   }
   cups.push({g,amber,smoke,bud,line,shine:aura(g,V(0,.097,0),.27,0xffac50,.25)})
 }
 // Translucent filaments on a parabola from the moving tip. Reuse the buffer.
 const ribbon=new T.BufferGeometry(),xyz=new Float32Array(29*10*3),index=[],tints=[]
 for(let i=0;i<=28;i++)for(let j=0;j<10;j++){
    let a=i*10+j,b=i*10+(j+1)%10
    if(i<28)index.push(a,b,b+10,a,b+10,a+10)
    const c=C([0xffe8ad,0xffffec,0xfcc666,0xe4751e,0xa74e09,0xf99e15,0xffea92,0xf7940b,0xe6a856,0xfeb558][j])
    tints.push(c.r,c.g,c.b)
 }
 ribbon.setIndex(index)
 ribbon.setAttribute('position',new T.BufferAttribute(xyz,3).setUsage(T.DynamicDrawUsage))
 ribbon.setAttribute('color',new T.Float32BufferAttribute(tints,3))
 const stream=mesh(base,ribbon,new T.MeshBasicMaterial({transparent:true,opacity:.94,depthWrite:false,vertexColors:true,side:T.DoubleSide}),false)
 stream.frustumCulled=false
 const splashes=new Shapes()
 for(let i=0;i<14;i++)splashes.egg(radial(.033+.019*random(),i*2.4,random()*.054),V(.002,.004+.002*random(),.002),0xffde86,null,7)
 const drops=splashes.done(base,luminous,false)
 const rest=V(.281,.015,-.052),carrier=V(),anchor=V(.147,.16,0)
 let lift=0,pour=0
 const reset=()=>{lift=pour=0;handle.rotation.z=0;handle.position.copy(rest);stream.visible=drops.visible=false;group.visible=false}
 reset()
 function animate(t,dt,index,levels,down,over,mode){
   group.visible=true
   const aim=cups[min(1,index)].g.position
   const lifted=mode==='pour'||mode==='drain'
   lift=damp(lift,lifted?1:0,5.8,dt)
   pour=damp(pour,down?1:0,16,dt)
   const spill=soft(.24,.79,pour)
   const angle=lift*(.118+.575*pour+.017*sin(3*t))
   handle.rotation.z=angle
   let lip=tip.clone().applyAxisAngle(south,angle)
   let to=aim.clone().add(V(.113,.341+.015*cos(t*2.21),-.006)).sub(lip)
   handle.position.copy(rest).lerp(to,lift)
   handle.position.y+=.242*sin(PI*lift)
   shadow.position.set(handle.position.x,.017,handle.position.z)
   shadow.material.opacity=.74-.53*lift
   const start=lip.add(handle.position)
   carrier.copy(anchor).applyAxisAngle(south,angle).add(handle.position).add(base.position).add(group.position).y+=.061
   stream.visible=drops.visible=spill>.004&&lift>.85
   if(stream.visible){
     let y=.029+.067*pow(clamp(levels[index]||0),.58)
     for(let i=0;i<=28;i++){
       let u=i/28
       let x=lerp(start.x,aim.x,u),z=lerp(start.z,aim.z,u),v=lerp(start.y,y,u*(.24+.76*u))
       let r=(.0095-.006*u+.00086*cos(21*u-t*28))*spill
       for(let j=0;j<10;j++){
          let k=3*(i*10+j),a=TAU*j/10
          xyz[k]=x+cos(a)*r+.0009*sin(24*t+u*12)
          xyz[k+1]=v+.29*cos(a)*r
          xyz[k+2]=z+sin(a)*r
       }
     }
     ribbon.attributes.position.needsUpdate=true
     drops.rotation.y=t*7
     drops.position.set(aim.x,y,aim.z)
     drops.scale.setScalar((over?1.26:.74)*spill)
   }
   for(const [i,c] of cups.entries()){
     const level=clamp(levels[i]),y=.026+.071*pow(level,.58)
     const active=i===index&&mode==='pour'
     c.amber.visible=level>.002
     c.amber.position.y=y
     c.amber.scale.set(.049+.028*soft(0,.56,level),1,.049+.028*soft(0,.56,level))
     c.shine.material.opacity=active?(.28+.078*sin(t*5)):.03*level
     c.bud.visible=i<index
     c.bud.position.set(.008*cos(t*.86+i),max(.091,y+.005),-.024+.009*sin(t*.85))
     c.bud.rotation.set(.04*sin(t),.48*t+.21*i,.09*cos(2*t+i))
     c.line.visible=active
     c.line.scale.setScalar(.087+.003*sin(t*5.8))
     c.line.position.y=.108+.004*sin(t*4.7)
     for(let j=0;j<c.smoke.length;j++){
       let u=(t*.69+j/7)%1,a=j*25+i
       let w=c.smoke[j]
       w.position.set(.018*cos(a)+.024*sin(u*7+t*2+i)+.047*u*u,y+.285*u,.025*sin(a+u*9))
       w.material.opacity=soft(.12,.61,level)*sin(u*PI)*.17
       w.scale.set(.035+.046*u,.115+.089*u,1)
       w.material.rotation=.19*sin(5*u+t*2)
     }
   }
 }
 return {group,animate,reset,carrier}
}
