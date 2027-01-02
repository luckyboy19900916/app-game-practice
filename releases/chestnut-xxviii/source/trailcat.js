// Chestnut in festival dress. All fittings live on the original island rig.
// The shoulder stave frees all four paws for stairs and uneven ground.
function makeTrailCat(){
 const sides=[-1,1],dye=0x116976,ox=0x482438,silk=0xe73d2e,amber=0xe89a34,gold=0xffcc61,pearl=0xffebba
 const wear=branch(body),boots=branch(cat),staff=branch(wear,V(-.173,.369,-.217))
 const top=V(-.435,.501,.147),pendulum=branch(staff,top),fish=branch(pendulum,V(0,-.246,0))
 const fins=branch(fish,V(.124,0,0)),fringe=branch(fish,V(-.01,-.102,0)),knot=branch(wear,V(.017,.334,-.329))
 wear.name='锦鳞 · 云肩';boots.name='踏青';fish.name='桂月灯'
 wear.visible=boots.visible=false
 const mount=new Shapes(),pole=new Shapes(),sling=new Shapes(),shell=new Shapes(),scales=new Shapes(),vanes=new Shapes(),thread=new Shapes()
 const pulse=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const cords=new T.MeshStandardMaterial({vertexColors:true,roughness:.51,metalness:.19,side:T.DoubleSide})
 const bead=(g,x,y,z,a,b,c,color,N=12,rotation=null)=>g.egg(V(x,y,z),V(a,b,c),color,rotation,N)
 function cord(g,points,r,col,n=16,k=6){
   g.bend(points.map(q=>q.isVector3?q:V(...q)),r,col,n,k)
 }
 function stitch(g,points,r,col,n=16){
   const p=new T.CatmullRomCurve3(points).getSpacedPoints(n)
   for(let i=1;i<n;i+=2)g.bar(p[i-1],p[i],r,col,5)
 }
 // Shared vertices with independent UV seams; smooth normals even along
 // the paper's back fold. The colour map is painted once per costume.
 function painted(parent,name,U,H,point,brush,light=false,loop=false){
   const g=new T.BufferGeometry(),pos=[],uv=[],ix=[]
   for(let j=0;j<=H;j++)for(let i=0;i<=U;i++){
     const u=i/U,v=j/H,p=point(u,v)
     pos.push(p.x,p.y,p.z);uv.push(u,1-v)
     if(i&&j){
       const d=j*(U+1)+i,a=d-U-2
       ix.push(a,a+U+1,d,a,d,a+1)
     }
   }
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   g.setIndex(ix);g.computeVertexNormals()
   if(loop){
     const attr=g.attributes.normal
     for(let i=0;i<=U;i++){
       const end=H*(U+1)+i
       const n=V().fromBufferAttribute(attr,i).add(V().fromBufferAttribute(attr,end)).normalize()
       attr.setXYZ(i,n.x,n.y,n.z);attr.setXYZ(end,n.x,n.y,n.z)
     }
   }
   const c=document.createElement('canvas');c.width=1024;c.height=512
   const ctx=c.getContext('2d');brush(ctx)
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
   const m=light?new T.MeshBasicMaterial({map,side:T.DoubleSide}):new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.74})
   const obj=mesh(parent,g,m,!light);obj.name=name
   return m
 }
 function mark(c,col,x,y,r){
   c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
 }
 function star(c,x,y,size,col){
   c.fillStyle=col;c.beginPath()
   for(let i=0;i<8;i++){
     const r=size*(i%2?.296:1),a=i*PI/4
     c.lineTo(x+r*cos(a),y+1.24*r*sin(a))
   }
   c.closePath();c.fill()
 }
 function fibre(c,count,seed){
   const r=rng(seed)
   for(let j=0;j<count;j++){
     c.fillStyle=j%2?'rgba(42,12,13,.064)':'rgba(251,255,231,.092)'
     c.fillRect(1024*r(),512*r(),1+4*r(),1.2)
   }
 }
 // Short peacock silk mantle. It curves over the shoulder blades, with
 // scalloped corners cut higher to clear both hind legs and the tail.
 function cape(u,v){
   const a=(u-.5)*3.829,side=sin(a),rear=cos(a)
   const y=.493-.124*(1-rear)-v*(.239-.113*(1-rear))+.012*v*cos(5*a)
   const rho=sqrt(max(.025,1-((y-.286)/.269)**2))
   const hem=.015*v*v+.0037*v*sin(10*a)
   const x=(.269*rho+hem+.023*(1-v)*side*side)*side
   return V(x,y,-.063-(.272*rho+hem+.008*(1-v))*rear)
 }
 const brocade=painted(wear,'青绡绣云肩',64,20,cape,c=>{
   const bg=c.createLinearGradient(0,0,0,512)
   bg.addColorStop(0,'#113c49');bg.addColorStop(.38,'#167378');bg.addColorStop(.84,'#064862');bg.addColorStop(1,'#6c1624')
   c.fillStyle=bg;c.fillRect(0,0,1024,512)
   c.lineWidth=2.5;c.strokeStyle='rgba(107,201,190,.32)'
   for(let i=-2;i<=26;i++)for(let j=0;j<12;j++){
     const x=(i+j%2*.5)*44,y=38+j*44
     c.beginPath();c.arc(x,y,21,PI,2*PI);c.stroke()
     c.beginPath();c.arc(x,y,14,PI,2*PI);c.stroke()
   }
   c.fillStyle='#ad3928';c.fillRect(0,441,1024,71)
   for(const [r,w] of [[5,5],[26,9],[62,5],[78,2]]){
     c.strokeStyle='#f9ca67';c.lineWidth=w;c.strokeRect(r*.66,r,1024-r*1.32,512-2*r)
   }
   for(let i=0;i<28;i++)star(c,37+35*i,468,7,'#ffe5a4')
   c.lineCap='round'
   for(let s of sides){
     c.save();c.translate(512,0);c.scale(s,1)
     for(let j=0;j<3;j++){
       c.strokeStyle=['#f4b440','#ffedac','#ed8e35'][j]
       c.lineWidth=9-j
       c.beginPath();c.moveTo(92+j*16,303+j*27)
       c.bezierCurveTo(226,298+j*18,214+j*25,128,337+j*27,145+j*19)
       c.bezierCurveTo(403+j*23,165+j*22,341+j*24,246+j*30,302+j*27,194+j*20)
       c.stroke()
     }
     star(c,179,160,21,'#ffdb66');star(c,262,303,13,'#fdc463')
     mark(c,'#fff3c1',300,266,7);mark(c,'#e8c67c',210,128,6)
     c.restore()
   }
   mark(c,'#faba4e',512,237,107);mark(c,'#13394b',512,237,98)
   mark(c,'#42a293',512,237,88);mark(c,'#125267',512,237,83)
   c.fillStyle='#ffe590';c.beginPath()
   c.arc(512,235,68,-.54,3.69)
   c.bezierCurveTo(460,267,568,267,570,200);c.fill()
   star(c,514,194,24,'#fff5bf');star(c,562,171,8,'#edb963')
   fibre(c,37000,2771)
 })
 for(let [v,r,col] of [[0,.007,0x9c3625],[.978,.0063,0x932c2b],[.929,.0024,gold]]){
   cord(mount,Array.from({length:43},(_,k)=>cape(k/42,v)),r,col,50)
 }
 for(const s of sides){
   const x=s*.268
   cord(mount,[cape(s<0?0:1,.02),[x,.35,.025],[s*.196,.335,.127],[s*.132,.324,.181]],.014,silk,13)
   bead(mount,x,.337,-.017,.017,.024,.019,gold)
   bead(mount,x+s*.011,.337,-.017,.011,.015,.012,0x4ed4bd)
 }
 // A narrow vermilion facing rolls over the upper seam.
 const edge=Array.from({length:41},(_,k)=>cape(k/40,0))
 cord(mount,edge.map(p=>p.clone().add(V(0,.003,.008))),.013,0xbc3122,46)
 cord(mount,edge.map(p=>p.clone().add(V(0,.013,-.001))),.0029,0xffc463,46)
 for(let a of [.226,.775]){
   const p=cape(a,.359)
   bead(mount,p.x,p.y,p.z,.013,.013,.013,amber)
   bead(mount,p.x*1.039,p.y+.003,p.z-.009,.006,.006,.006,pearl)
 }
 // Walnut socket, crossed silk bindings and a thin, springy split-bamboo crook.
 cord(mount,[[-.104,.306,-.322],[-.145,.367,-.283],[-.174,.422,-.214],[-.184,.458,-.175]],.025,ox)
 for(let i=0;i<4;i++){
   const a=[[-.119,.324,-.318],[-.13,.343,-.309],[-.148,.37,-.283],[-.16,.393,-.245]][i]
   const p=V(...a),d=V(-.41,.68,.633)
   mount.bar(p.clone().addScaledVector(d,-.004),p.clone().addScaledVector(d,.004),.0269,i%2?amber:0xb03122,12)
 }
 const bamboo=[[-.005,-.043,-.04],[-.028,.049,.011],[-.119,.215,.086],[-.195,.361,.128],[-.293,.48,.149],[-.39,.517,.154],top]
 cord(pole,bamboo,.0125,0x915028,36,10)
 cord(pole,bamboo.map(p=>p.isVector3?p.clone().add(V(-.002,.002,-.01)):V(p[0]-.002,p[1]+.002,p[2]-.01)),.0036,0xe7ab52,32,6)
 const rod=new T.CatmullRomCurve3(bamboo.map(p=>p.isVector3?p:V(...p)))
 for(let a of [.054,.121,.151,.403,.639,.882,.925,.967]){
   pole.bar(rod.getPointAt(a-.011),rod.getPointAt(a+.011),.0147,a>.86?ox:0x574022,10)
   pole.bar(rod.getPointAt(a+.009),rod.getPointAt(a+.016),.0151,gold,10)
 }
 bead(pole,top.x,top.y,top.z,.019,.018,.018,amber)
 sling.bar(V(),V(0,-.052,0),.0044,0xcb4424)
 for(let s of sides)cord(sling,[[0,-.052,0],[.043*s,-.095,0],[.053*s,-.148,0],[.037*s,-.181,0]],.0036,gold,10)
 bead(sling,0,-.045,0,.011,.014,.011,0x21a396)
 bead(sling,0,-.059,0,.008,.006,.008,gold)
 // An illuminated paper carp. A single painted ellipsoid carries the
 // graduated silk, its fine wire ribs, and two matching scale fields.
 function carp(u,v,grow=0){
   const a=v*TAU,h=u*PI,lat=-cos(h)
   const puff=(.982+.018*cos(14*h))*sin(h)*(1.-.21*lat)
   const belly=.009*lat-.004*sin(h)
   return V(.141*lat,belly+(.097*puff+grow)*cos(a),(.081*puff+grow)*sin(a))
 }
 const shade=painted(fish,'流金鱼灯',72,60,(u,v)=>carp(u,v),c=>{
   const light=c.createLinearGradient(0,0,0,512)
   for(const [t,col] of [[0,'#c32f19'],[.115,'#ff7426'],[.24,'#ffbf50'],[.375,'#ffea96'],[.5,'#ffd896'],[.625,'#ffea96'],[.76,'#ffbf50'],[.885,'#ff7426'],[1,'#c32f19']])light.addColorStop(t,col)
   c.fillStyle=light;c.fillRect(0,0,1024,512)
   for(const s of sides){
     c.save();c.translate(0,s<0?512:0);c.scale(1,s)
     c.fillStyle='rgba(245,83,32,.82)'
     c.beginPath();c.moveTo(24,92);c.bezierCurveTo(196,-52,393,124,576,42)
     c.bezierCurveTo(724,-23,803,120,949,108);c.lineTo(1024,0);c.lineTo(0,0);c.fill()
     for(let k=0;k<5;k++)for(let j=0;j<6;j++){
       const x=394+j*77+33*(k%2),y=44+30*k
       c.beginPath();c.ellipse(x,y,48,24,0,-1.38,1.38)
       c.lineWidth=5.6;c.strokeStyle=k<3?'#d74c17':'#f18c28';c.stroke()
       c.beginPath();c.ellipse(x-4,y,42,21,0,-1.31,1.31)
       c.strokeStyle='#ffe896';c.lineWidth=3.6;c.stroke()
     }
     c.beginPath();c.moveTo(322,61);c.bezierCurveTo(415,112,396,171,302,193)
     c.lineWidth=18;c.strokeStyle='#e65822';c.stroke();c.lineWidth=5;c.strokeStyle='#ffc459';c.stroke()
     c.beginPath();c.moveTo(303,130);c.bezierCurveTo(334,140,330,154,302,163)
     c.lineWidth=5;c.strokeStyle='#fff1ae';c.stroke()
     mark(c,'#fff6ca',519,101,8);star(c,632,144,20,'#fff3a7')
     c.restore()
   }
   for(let k=0;k<=7;k++){
     const x=k*1024/7
     c.fillStyle='rgba(107,22,0,.121)';c.fillRect(x-4,0,7,512)
     c.fillStyle='rgba(255,237,144,.32)';c.fillRect(x+2,0,3,512)
   }
   fibre(c,32000,2124)
 },true,true)
 for(const j of [1,2,3,4,5,6]){
   const u=j/7
   cord(shell,Array.from({length:37},(_,k)=>carp(u,k/36,.00051)),j===2?.00155:.00112,j===2?0xc05318:0xe48128,36,5)
 }
 // Plump cheek, dark iris, little gold nostril and the split lips.
 for(let s of sides){
   const point=carp(.255,s>0?.218:.782)
   const eye=point.clone().add(V(-.0025,.002,s*.0014))
   for(const [k,x,r,col] of [[0,0,.027,0xa84116],[1,.003,.024,pearl],[2,.006,.019,0x54251b],[3,.008,.0145,0x261418]]){
     bead(shell,eye.x-x*.58,eye.y+.001*k,eye.z+s*x,r,r,r*.53,col,20,[0,-s*.55,0])
   }
   bead(scales,eye.x-.014,eye.y+.012,eye.z+s*.014,.0054,.005,.005,0xfff8d6)
   bead(shell,-.131,.009,s*.027,.004,.004,.005,0xab3d14)
   cord(shell,[[-.142,-.017,s*.009],[-.155,-.028,s*.027],[-.149,-.046,s*.054],[-.137,-.043,s*.068]],.0019,amber,14,5)
 }
 for(let s of sides)bead(scales,-.141,-.013+s*.007,0,.008,.008,.019,s<0?0xff6427:0xec4218,14)
 // Each fin is a shell with a scalloped, fluted outline, and separate
 // raised filaments that catch the gold of the lantern.
 function fan(g,p,rays,count=13){
   const P=(x,y)=>p(x,y).clone()
   for(let i=0;i<count;i++)for(let j=0;j<6;j++){
     const a=i/count,b=(i+1)/count,u=j/6,v=(j+1)/6
     const col=j===5?0xffad39:C(0xffce5c).lerp(C(0xe13919),.19+j*.137).multiplyScalar(.923+.102*cos(i*2.45))
     g.quad(P(a,u),P(b,u),P(b,v),P(a,v),col)
   }
   for(let k=0;k<=rays;k++){
     const a=k/rays
     cord(g,[P(a,0),P(a,.43),P(a,.767),P(a,1)],.00161,k%2?0xffb62c:0xffe39d,7,4)
   }
 }
 for(const s of sides){
   fan(vanes,(a,t)=>V(.003+t*(.054+.039*a+.006*sin(5.8*a)),.006+s*(.014*a+t*(.021+.061*a)),.006*sin(a*3.+s*3.*t)+.017*sin(4.*t)*a),5)
   fan(scales,(a,t)=>V(-.014+.074*t+.019*sin(PI*a)*t,-.016-.054*a*t,.076*s+.034*s*sin(t*2.3)+.014*s*a*t),4)
 }
 fan(scales,(a,t)=>V(-.069+.14*a+.026*t,.065+.018*sin(a*PI)+(.024+.028*sin(a*PI)+.003*sin(24*a))*t,.009*t*sin(a*5)),7,17)
 bead(shell,.12,.006,0,.014,.032,.029,0xd86d28,14)
 bead(shell,-.01,-.097,0,.017,.009,.017,amber)
 bead(shell,-.01,-.106,0,.012,.014,.012,0x268a7d)
 for(let i=0;i<15;i++){
   const a=i*TAU/15,r=.014+.008*cos(17*i)
   cord(thread,[[0,-.006,0],[.008*cos(a),-.029,.007*sin(a)],[r*cos(a),-.084+.006*sin(a*3),r*sin(a)]],.0032,[0xf33321,0xc2251c,0xfc6740][i%3],5,5)
 }
 bead(thread,0,-.021,0,.012,.006,.012,gold)
 // A tiny braided shell tag moves independently on the back of the cloak.
 const pendant=new Shapes()
 cord(pendant,[[0,0,0],[0,-.038,-.014],[.005,-.053,-.017]],.0047,silk,9)
 bead(pendant,0,-.026,-.012,.009,.008,.009,gold)
 bead(pendant,.004,-.053,-.017,.014,.017,.013,0x5bcbb3)
 for(const s of sides)cord(pendant,[[0,-.064,-.018],[.008*s,-.077,-.019],[.019*s,-.101,-.021]],.006,silk,7)
 for(const [g,n,m] of [[pole,staff,cords],[mount,wear,cords],[shell,fish,cords],[sling,pendulum,cords],[scales,fish,pulse],[vanes,fins,pulse],[thread,fringe,cords],[pendant,knot,cords]])g.done(n,m,false)
 const bloom=aura(fish,V(-.01,0,0),.967,0xff7c24,.26)
 const fire=aura(fish,V(-.032,0,0),.416,0xffbc39,.22)
 // A little catchlight sits at the foot of the lamp, never a point light.
 const pool=fadeShadow(boots,V(),.51,.439,.53)
 const ears=head.children.filter(n=>n.isGroup&&abs(abs(n.position.x)-.155)<.0001&&n.position.y>.23)
 const legs=[parts.pawL,parts.pawR,parts.hindL,parts.hindR].map((bone,i)=>{
   const front=i<2,s=i%2?1:-1,upper=branch(boots),g=new Shapes()
   const scale=front?V(.975,1.02,.935):V(.838,.795,.656)
   const foot=V(s*(front?.002:.024),0,front?.043:.069).multiply(scale)
   // Downward support samples from the actual velvet paw and pads. Keep
   // only the lower hull; individual hairs are too fine to affect support.
   const hull=[]
   for(const m of bone.children){
     if(!m.isMesh||!m.material.depthWrite)continue
     const p=m.geometry.attributes.position
     for(let k=0;k<p.count;k++){
       const y=p.getY(k)
       if(y<-.087)hull.push(p.getX(k)*scale.x,y*scale.y,p.getZ(k)*scale.z)
     }
   }
   const color=s<0?0xffefd3:0xe88a38
   // Soft hocks with a broad ankle and a tapered attachment into the coat.
   const haunch=new T.SphereGeometry(1,18,16)
   const pos=haunch.attributes.position
   for(let j=0;j<pos.count;j++){
     const y=pos.getY(j),r=1.02-.16*y+.073*sin(4.*y)
     pos.setXYZ(j,pos.getX(j)*r,y,pos.getZ(j)*r+.157*(1.-y*y))
   }
   haunch.computeVertexNormals()
   g.add(haunch,V(),front?V(.064,.658,.068):V(.092,.641,.097),(p,n)=>{
     const q=C(0xfff4df).lerp(C(color),soft(-.89,.29,p.y))
     if(!front){
       const stripe=p.y-.14*p.z+.056*cos(p.x*4.63)
       const value=.37*(1-soft(.063,.18,abs(stripe-.133)))+.19*(1-soft(.032,.119,abs(stripe-.386)))
       q.lerp(C(s<0?0xbf8b6a:0xb94f20),value)
     }
     return q.multiplyScalar(.96+.043*cos(p.z*4.7+p.x*3.25))
   })
   g.done(upper,rough,true)
   return {bone,front,s,scale,foot,upper,hull:new Float32Array(hull),shadow:fadeShadow(boots,V(),front?.196:.253,front?.216:.234,.6),locked:false,planted:V()}
 })
 // These transforms are the only shared rig properties changed by pose.
 const changed=[body,head,parts.tail,...ears,...legs.map(l=>l.bone)]
 const rest=changed.map(o=>[o,o.position.clone(),o.quaternion.clone(),o.scale.clone()])
 let active=false,prev=0,phase=0,walking=0,lead=0,bank=0,heave=0,crab=0
 let sw=0,swV=0,tw=0,twV=0,lastT=-1,stair=0
 const oldRole=V()
 const inv=new T.Quaternion(),basis=new T.Quaternion(),local=new T.Quaternion()
 const mat=new T.Matrix4(),eye=V(),tmp=V(),last=V(),axis=V(0,1,0)
 const clip=(x,a=0,b=1)=>max(a,min(b,x))
 function hide(){
   if(!active)return
   for(const [n,p,q,s] of rest){n.position.copy(p);n.quaternion.copy(q);n.scale.copy(s)}
   role.position.copy(oldRole)
   wear.visible=boots.visible=active=false
   for(const l of legs)l.locked=false
 }
 function pose(dt,state){
   let {t,speed,stride,climb,turn,act,celebrate,air,night,floor:floorY}=state
   const yaw=cat.rotation.y,cy=cos(yaw),sy=sin(yaw),origin=cat.position
   const wx=(x,z)=>origin.x+x*cy+z*sy,wz=(x,z)=>origin.z+z*cy-x*sy
   const ground=(x,z)=>{
     const h=floorY(x,z)
     return Number.isFinite(h)?h:origin.y
   }
   const restart=!active||t<lastT||last.distanceToSquared(origin)>.22||abs(stride-prev)>.35
   if(!active){oldRole.copy(role.position);active=wear.visible=boots.visible=true}
   const h=clip(dt,0,.1),quick=soft(.67,1.61,speed)
   const wheel=clip(turn*.34,-1,1),run=clip(speed/1.65)
   // The route only counts forward travel. Measure sidesteps from the
   // world displacement so a stationary A/D shuffle also plants the paws.
   const across=restart?0:(origin.x-last.x)*cy-(origin.z-last.z)*sy
   const slide=clip(across/max(h,.002),-.49,.49)*(1-soft(.1,.62,speed))*(1-air)
   const motion=max(soft(.015,.363,speed),soft(.15,1.45,abs(turn))*.54,soft(.01,.36,abs(slide))*.84)
   const strideLength=lerp(.464,.56,quick)-.081*abs(climb),dur=lerp(.624,.466,quick)
   if(restart){
     phase=stride/strideLength;walking=motion;lead=wheel;bank=0
     sw=swV=tw=twV=heave=crab=0;stair=climb
     for(const l of legs)l.locked=false
   }else{
     crab=damp(crab,slide/.49,19,h)
     phase+=(hypot(stride-prev,h*slide*1.53)+h*.114*abs(turn)*(1.-soft(.02,.57,speed)))/strideLength
     walking=damp(walking,motion,16,h)
     lead=damp(lead,wheel,11,h);bank=damp(bank,lead,6,h)
     stair=damp(stair,climb,9,h)
   }
   last.copy(origin);prev=stride;lastT=t
   const beat=TAU*phase,pace=walking*(1-air),sway=cos(beat-1.21)*pace
   const step=sin(2*beat+.27)*pace,breath=sin(2.86*t)
   const bow=.5+.5*sin(beat*2-.36)
   // The chest rises only where the leading paw really has a higher step.
   const fwd=ground(wx(0,.163),wz(0,.163))-origin.y
   const aft=ground(wx(0,-.153),wz(0,-.153))-origin.y
   const shift=clip(.47*max(fwd,aft)-.019,0,.081)*(1-air)
   heave=damp(heave,shift,shift>heave?32:17,h)
   const tilt=clip((aft-fwd)*1.36,-.292,.265)*(1-air)
   body.position.set(.019*sway+.012*bank,.012+.005*breath+(.027+.012*bow)*pace+.82*heave+.033*celebrate-.014*act,.007*step)
   body.rotation.set(tilt-.02*pace-.087*stair-.205*celebrate+.079*act+.032*step-.1*air,
     .041*sway+.047*lead,-.078*sway-.114*bank+.048*act)
   head.position.set(0,.41+.004*breath+.008*step,.06+.01*pace)
   head.rotation.set(-.56*body.rotation.x-.168*stair+.053*pace+.029*cos(t*2.2)+.11*act-.32*celebrate,
     .32*lead+.046*sin(t*1.9)-.248*act+.132*sin(7*t)*celebrate,
     .058*sway+.041*cos(2.31*t)-.104*act+.137*celebrate)
   for(const ear of ears){
     const s=Math.sign(ear.position.x),flick=exp(-1*(((t+s*.66)%4.38-1.79)/.124)**2)
     ear.rotation.set(-.077-.229*run-.091*air+.051*step+.154*flick,s*(.147+.049*cos(3*t+s))-.136*lead,
       -s*(.034+.158*flick+.073*run+.112*celebrate)+.066*bank)
   }
   parts.tail.position.set(.096,.193+.023*step,-.228)
   parts.tail.rotation.set(.101+.11*sin(beat-.93)*pace+.059*sin(t*3.02)+.18*air+.154*celebrate,
      .242+.35*pace+.197*sin(t*2.71)+.24*cos(beat-1.26)*pace+.39*bank,.061+.118*sin(t*2.24+.49)+.079*sway+.169*celebrate)
   inv.copy(body.quaternion).invert()
   const support=(leg,rot)=>{
     mat.makeRotationFromQuaternion(rot)
     const e=mat.elements,p=leg.hull
     let y=0
     for(let i=0;i<p.length;i+=3)y=min(y,e[1]*p[i]+e[5]*p[i+1]+e[9]*p[i+2])
     return -y
   }
   for(const l of legs){
     const {s,front,upper,bone}=l
     const offset=front?0:lerp(.695,.5,quick)
     const gait=(phase+(s>0?.5:0)+offset)%1
     const swing=clip((gait-dur)/(1-dur)),arch=sin(PI*swing)
     const drift=strideLength*(.5*dur-gait+soft(0,1,swing))
     const lift=front?clip(celebrate+act*(s<0?.816:0)):0
     const baseZ=front?.166-.026*abs(stair):-.152+.033*abs(stair)
     let x=(front?.109:.163)*s+.014*arch*s*pace+crab*drift*.79
     let z=baseZ+drift*pace*(1-abs(crab)*.91)+.021*air*(front?-1:1)
     const hold=gait<dur&&walking>.56&&lift<.03&&air<.028
     if(hold){
       if(!l.locked)l.planted.set(wx(x,z),0,wz(x,z))
       const dx=l.planted.x-origin.x,dz=l.planted.z-origin.z
       const a=dx*cy-dz*sy,b=dx*sy+dz*cy
       x=clip(a,x-.063,x+.063);z=clip(b,z-.059,z+.059)
     }
     l.locked=hold
     x+=s*lift*(.148+.027*sin(t*7.02+s));z+=lift*.114
     let y=ground(wx(x,z),wz(x,z))-origin.y
     // If the trailing paw would skip two risers, pull it in to the
     // intervening stone rather than stretching all the way down.
     if(y<-.21&&abs(stair)>.29&&air<.06){
       for(let k=0;k<4&&y<-.21;k++){
         z+=stair*.031
         y=ground(wx(x,z),wz(x,z))-origin.y
       }
     }
     let surface=y
     if(swing>0&&abs(stair)>.02){
       const ahead=ground(wx(x,z+.066),wz(x,z+.066))-origin.y
       const back=ground(wx(x,z-.063),wz(x,z-.063))-origin.y
       surface+=min(.166,max(ahead,back,y)-y)*soft(.008,.41,arch)
     }
     const roll=lift*(.164*sin(13*t+s)-s*.184)
     const pitch=pace*(.267*arch*cos(swing*PI)+.027*sin(TAU*gait))-.241*air-lift*(1.24+.136*sin(11.1*t+s))
     basis.setFromEuler(new T.Euler(pitch,s*.074-.056*lead,roll,'YXZ'))
     const hover=lerp(front?.069:.055,.101,quick)+.046*abs(stair)
     const contact=lerp(clip(surface,-.326,.35)+arch*pace*hover,.072+heave,air)
     const b=contact+.003+support(l,basis)+(.246+.041*cos(t*9+s))*lift
     tmp.copy(l.foot).applyQuaternion(basis)
     bone.position.set(x-tmp.x,b,z-tmp.z).sub(body.position).applyQuaternion(inv)
     bone.quaternion.multiplyQuaternions(inv,basis);bone.scale.copy(l.scale)
     // A short upper leg joins the planted paw to its moving shoulder.
     const low=tmp.set(0,front?.034:-.026,front?.01:.049).applyQuaternion(basis)
     eye.copy(bone.position).applyQuaternion(body.quaternion).add(body.position).add(low)
     tmp.set((front?.117:.132)*s,front?.246:.224,front?.077:-.125).applyQuaternion(body.quaternion).add(body.position)
     upper.position.lerpVectors(eye,tmp,.5)
     const span=tmp.sub(eye)
     upper.scale.y=max(.141,span.length())
     upper.quaternion.setFromUnitVectors(axis,span.normalize())
     l.shadow.position.set(x,y+.006,z)
     l.shadow.material.opacity=.43*(1-soft(0,.133,contact-y+lift*.28))*(1-air)
   }
   pool.position.set(0,ground(origin.x,origin.z)-origin.y+.004,-.041)
   pool.material.opacity=.44*(1-air)*(1-.9*abs(stair))
   // A damped pendulum and a second, delayed tassel respond to the
   // actual stride and turn. Cancel the body tilt at the suspension loop.
   const lateral=.051*sway-.146*bank-.2*act+.126*celebrate
   const fore=.097*step+.073*run+.062*stair-.156*air
   const n=max(1,Math.ceil(h*90)),interval=h/n
   for(let i=0;i<n;i++){
     swV+=interval*((lateral-sw)*98-10.7*swV)
     twV+=interval*((fore-tw)*137-10.1*twV)
     sw+=interval*swV;tw+=interval*twV
   }
   staff.rotation.set(.051*step+.038*act,-.054*lead,-.024*sway-.089*act-.056*celebrate)
   local.multiplyQuaternions(body.quaternion,staff.quaternion).invert()
   pendulum.quaternion.copy(local).multiply(basis.setFromEuler(new T.Euler(tw+.041*sin(t*3.41),.089*sin(t*2.74)+.15*lead,sw+.021*sin(3.77*t))))
   fish.rotation.set(.047*sin(t*3.38),.133*sin(3.41*t)+.034*pace,-.035+.037*cos(t*2.62))
   fins.rotation.y=.317*sin(4.86*t)+.173*step
   fringe.rotation.set(.106*sin(t*3.91)+.195*twV,-.149*sin(t*3.45),-.114*swV+.088*cos(5.47*t))
   knot.rotation.z=.17*sin(4.34*t)+.19*sway+.088*bank
   fish.updateWorldMatrix(true,false)
   eye.setFromMatrixPosition(fish.matrixWorld)
   role.position.copy(eye).addScaledVector(tmp.set(cy,0,-sy),.124)
   const flicker=.037*sin(t*6.38)+.019*sin(t*11.2)
   pulse.color.setScalar(.978+.192*night+.175*act+flicker)
   shade.color.setScalar(.975+.358*night+.313*act+.125*celebrate+flicker)
   bloom.material.opacity=.055+.211*night+.166*act
   fire.material.opacity=.029+.088*night+.111*act
   brocade.emissive.setRGB(.003*night,.013*night,.012*night)
 }
 return {pose,hide}
}
