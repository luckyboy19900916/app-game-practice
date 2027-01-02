// Chestnut — centimetre-scale details, metre units, shared legacy rig.
function makeKitten(){
 const {sin,cos,sqrt,pow,exp,abs,max,min,PI}=Math, tau=PI*2
 const v=(...x)=>new T.Vector3(...x), c=h=>new T.Color(h)
 const smooth=(a,b,x)=>{let t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
 const hill=(x,y)=>exp(-x*x-y*y)
 let seed=19345
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 const group=(p,x=0,y=0,z=0)=>{const o=new T.Group();p.add(o);o.position.set(x,y,z);return o}
 const milk=0xfff1d8,snow=0xfffaea,ginger=0xed8731,burnt=0xbc501b,
 cocoa=0x76402f,umber=0x462025,pink=0xf58a8b,cherry=0xda3724,ink=0x30171b
 // Merge all surfaces sharing a material and rigid transform. Each bone
 // remains raycastable. Fine hairs skip depth writes to avoid ambient occlusion speckles.
 const naps=[],batches=new Map(),ears=[],eyes=[],lids=[]
 const plush=new T.MeshStandardMaterial({roughness:.95,vertexColors:true})
 const fleece=new T.MeshStandardMaterial({roughness:.95,vertexColors:true,depthWrite:false})
 // Fine directionally combed pile, bandlimited below one pixel. Kept in local
 // space to prevent sliding under rotation, and independent of room light.
 plush.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 coatLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncoatLocal=position;')
   shader.fragmentShader='varying vec3 coatLocal;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec3 k=coatLocal;
     float slope=clamp(k.x*4.,-1.,1.);
     vec2 strand=vec2(k.x+k.y*.39*slope+k.z*.19,k.y-.16*k.z)*vec2(540.,133.);
     float widthK=max(fwidth(k.x),max(fwidth(k.y),fwidth(k.z)));
     vec2 cell=floor(strand);
     vec3 q=fract(vec3(cell.xyx)*vec3(.1031,.103,.0973));
     q+=dot(q,q.yzx+33.33);
     float grain=fract((q.x+q.y)*q.z);
     diffuseColor.rgb*=1.+.155*(grain-.5)*(1.-smoothstep(.0008,.004,widthK));
   `)
 }
 const glassy=new T.MeshStandardMaterial({roughness:.31,vertexColors:true,metalness:.06})
 const brass=new T.MeshStandardMaterial({roughness:.34,vertexColors:true,metalness:.28})
 const glint=new T.MeshBasicMaterial({vertexColors:true})
 function batch(bone,mat){
   if(!batches.has(bone))batches.set(bone,new Map())
   const m=batches.get(bone)
   if(!m.has(mat))m.set(mat,{p:[],n:[],c:[],i:[]})
   return m.get(mat)
 }
 function finish(){
   for(const [bone,materials] of batches)for(const [mat,b] of materials){
     const g=new T.BufferGeometry()
     for(const [key,array] of [['position',b.p],['normal',b.n],['color',b.c]])g.setAttribute(key,new T.Float32BufferAttribute(array,3))
     g.setIndex(b.i)
     const m=new T.Mesh(g,mat)
     m.userData.tag='cat'
     if(mat===fleece){m.renderOrder=1;naps.push(m)}
     m.castShadow=mat===plush||mat===brass
     m.receiveShadow=mat!==glint
     bone.add(m);if(mat!==fleece)pickable.push(m)
   }
   batches.clear()
 }
 // The first parameter runs around the surface, the second root to tip.
 // Share smooth normals across the seam. Hair roots interpolate the exact
 // sampled coat and follow a separate flow field for face, bib and ears.
 function skin(bone,shape,paint,U=24,W=14,mat=plush,count=0,comb=null){
   let b=batch(bone,mat)
   const base=b.p.length/3,pts=[],cols=[],ns=[]
   function add(p,n,k){
     b.p.push(p.x,p.y,p.z);b.n.push(n.x,n.y,n.z);b.c.push(k.r,k.g,k.b)
   }
   for(let j=0;j<=W;j++)for(let i=0;i<U;i++){
     const a=tau*i/U,t=j/W,p=shape(a,t)
     pts.push(p);cols.push(typeof paint==='function'?paint(p,a,t):c(paint))
   }
   for(let j=0;j<=W;j++)for(let i=0;i<U;i++){
     const ix=i+j*U,r=j*U+(i+1)%U,l=j*U+(i+U-1)%U
     let tangent=pts[r].clone().sub(pts[l])
     if(tangent.lengthSq()<1e-17){
       const k=j===0?U:-U;tangent.subVectors(pts[r+k],pts[l+k])
     }
     const up=pts[j<W?ix+U:ix].clone().sub(pts[j?ix-U:ix])
     const n=tangent.cross(up).normalize()
     ns.push(n)
     add(pts[ix],n,cols[ix])
     if(j<W)b.i.push(base+ix,base+r,base+ix+U,base+ix+U,base+r,base+r+U)
   }
   if(!count)return
   b=batch(bone,fleece)
   for(let k=0;k<count;k++){
     const j=Math.floor(rand()*W),i=Math.floor(rand()*U),a=j*U+i,r=j*U+(i+1)%U
     const x=rand(),y=rand()
     const blend=h=>h[a].clone().lerp(h[r],x).lerp(h[a+U].clone().lerp(h[r+U],x),y)
     const p=blend(pts),n=blend(ns).normalize(),col=blend(cols)
     const d=comb?comb(p,n):v(.15*n.x,-.65,-.21)
     if(!d)continue
     const f=.55+rand()*.8
     d.addScaledVector(n,.40-.8*d.dot(n)).add(v(rand()-.5,rand()-.5,rand()-.5).multiplyScalar(.45))
     const span=d.clone().cross(n).normalize().multiplyScalar(.00132*(.52+rand()))
     const tip=p.clone().addScaledVector(d,.013*f)
     const m=b.p.length/3
     p.addScaledVector(n,-.00053)
     col.multiplyScalar(.79+.32*rand())
     add(p.clone().sub(span),n,col);add(p.add(span),n,col)
     add(tip,n,col.multiplyScalar(1.19))
     b.i.push(m,m+1,m+2)
   }
 }
 function sphere(bone,pos,radii,paint,rot=null,N=20,M=12,mat=plush,hairs=0,comb=null,deform=null){
   const e=rot?new T.Euler(...rot):null
   skin(bone,(a,t)=>{
     const h=(t-.5)*PI,b=cos(h)
     const p=v(b*sin(a),sin(h),b*cos(a))
     if(deform)deform(p)
     p.multiply(v(...radii))
     if(e)p.applyEuler(e)
     return p.add(v(...pos))
   },paint,N,M,mat,hairs,comb)
 }
 function pipe(bone,points,radius,shade,mat=plush,u=8,w=18,hairs=0,comb=null){
   const curve=new T.CatmullRomCurve3(points.map(p=>v(...p)))
   const frames=curve.computeFrenetFrames(w,false)
   const centers=curve.getSpacedPoints(w)
   skin(bone,(a,t)=>{
     const n=Math.round(w*t),r=typeof radius==='function'?radius(t):radius
     return centers[n].clone().addScaledVector(frames.normals[n],cos(a)*r).addScaledVector(frames.binormals[n],sin(a)*r)
   },shade,u,w,mat,hairs,comb)
 }
 // Rounded pear skull with full cheeks and a subtly flattened bridge.
 function face(p){
   const {x,y,z}=p,X=abs(x),s=x<0?-1:1
   const q=c(snow).lerp(c(milk),smooth(.11,-.081,y))
   const e=.0032*sin(300*x+2*cos(183*z))+.0017*sin(392*y)
   const blaze=.042+.087*smooth(.36,.105,y)+.012*sin(22*y)+.014*s
   const cap=.224-.133*smooth(.164,.332,X)-.086*smooth(.14,-.03,z)+.011*sin(x*45)
   let patch=min(X-blaze,y-cap)
   patch=max(patch,.105-Math.hypot((x+.028)*.83,(z+.19)*.98))
   const stripe=.014*sin(22*y+9*z)+X-.11*z
   const flame=smooth(-.004,.004,-x+.012*sin(28*y)+e)
   const color=c(cocoa).lerp(c(ginger),flame)
   color.lerp(c(umber).lerp(c(burnt),flame),.86*max(
     hill((stripe-.106)/.018,(y-.296)/.073),
     hill((stripe-.164)/.017,(y-.278)/.064),
     hill((y-.157-.355*z)/.014,(z-.122)/.105),
     hill((y-.112-.39*z)/.013,(z-.113)/.096)))
   q.lerp(color,smooth(-.006,.006,patch+e))
   if(z>.11){
     q.lerp(c(0xfb705c),.81*hill((X-.186)/.044,(y-.079)/.024))
     q.lerp(c(0xb26637),.32*hill((X-.108)/.067,(y-.151)/.069))
     q.lerp(c(snow),.89*hill((X-.119)/.031,(y-.229)/.011))
   }
   return q
 }
 sphere(head,[0,.15,.012],[.323,.25,.255],face,null,144,80,plush,16000,(p,n)=>{
   const {x,y,z}=p
   if(z>.18&&abs(x)<.169&&y<.198)return null
   if(y>.263)return v(.42*n.x,.30,-.59)
   return v(.89*n.x,-.60,-.53)
 },p=>{
   p.x*=1-.126*p.y
   p.z*=1-.084*p.y
   if(p.z>0)p.z+=.056*hill(p.x/.57,(p.y+.27)/.52)*p.z
 })
 // Amber irises, dark limbal edge and two reflections on the cornea.
 for(const s of [-1,1]){
   const eye=group(parts.eyes,s*.111,.003,.003)
   eye.rotation.set(-.124,s*.304,-s*.053)
   eyes.push(eye)
   sphere(eye,[0,0,0],[.056,.061,.027],(p)=>{
     const r=Math.hypot(p.x/.056,p.y/.061)
     const a=Math.atan2(p.y,p.x)
     const hue=c(0xffbd50).lerp(c(0x753019),smooth(-.056,.017,p.y))
     hue.multiplyScalar(1.01+.099*sin(25*a+6*r)+.061*cos(17*a))
     hue.lerp(c(0x2f1412),smooth(.831,.948,r))
     hue.lerp(c(0x130d17).lerp(c(0x4a5062),smooth(-.004,.05,p.y)),smooth(.766,.703,Math.hypot(p.x/.057,(p.y-.006)/.071)))
     return hue
   },null,72,40,glassy)
   sphere(eye,[-.014,.024,.023],[.013,.014,.0053],0xfffdec,null,20,12,glint)
   sphere(eye,[.015,.013,.026],[.0051,.0052,.003],0xfff9ef,null,12,8,glint)
   sphere(eye,[.019,-.034,.020],[.0056,.0027,.0016],0xffdc94,[0,0,.45],12,8,glint)
   sphere(eye,[.028,-.027,.020],[.0018,.0019,.0012],0xffdc94,null,10,6,glint)
   const lid=group(head,s*.111,.149,.266)
   lid.rotation.copy(eye.rotation);lids.push(lid)
   pipe(lid,[[-.05,-.005,0],[-.029,.009,0],[0,.014,.003],[.029,.009,0],[.05,-.005,0]],t=>.001+.0058*pow(sin(t*PI),.53),ink)
   // The muzzle lobes blend into the white blaze behind the nose.
   sphere(head,[.043*s,.081,.261],[.061,.044,.034],snow,[0,s*.137,.087*s],28,16)
   pipe(head,[[0,.099,.298],[0,.084,.298],[s*.015,.069,.293],[s*.035,.067,.294],[s*.055,.079,.294]],t=>.0029+.0019*sin(PI*t),0x582725)
   sphere(head,[s*.055,.079,.294],[.00295,.00295,.00295],0x582725,null,10,6)
   for(const [x,y,z] of [[.059,.095,.293],[.071,.081,.289],[.083,.094,.283]]){
     sphere(head,[s*x,y,z],[.0026,.0022,.0017],0xb47957,null,10,6)
   }
   for(let i=-1;i<=1;i++){
     const y=.064+i*.012
     pipe(head,[[s*.077,y,.274],[s*.159,y+.011*i,.271],[s*.278,y+.031*i+.004,.252],[s*(.367-.026*abs(i)),y+.051*i-.005,.214]],t=>.0021*(1-.94*t),0x774531,plush,6,15)
   }
   // Double-layered ears. The outer rim rolls into the recessed pink shell.
   const ear=group(head,s*.155,.235,-.011);ears.push(ear)
   function earPoint(a,t){
     const u=sin(a),w=cos(a),r=pow(1-t,.47)*(1-.476*t)
     const inward=smooth(.647,.941,w)*smooth(.908,.71,t)*smooth(.16,.358,t)
     return v(.134*r*u+s*.082*t,.28*t,.155*r*w+.036*t-.069*inward*r)
   }
   skin(ear,earPoint,(p,a,t)=>{
     const w=cos(a),r=smooth(.713,.818,w)*smooth(.85,.793,t)*smooth(.158,.33,t)
     const k=c(s<0?ginger:cocoa).lerp(c(s<0?burnt:umber),.49*smooth(.58,.99,t))
     k.lerp(c(0xffd5a9),smooth(.586,.81,w)*smooth(.12,.316,t)*smooth(.934,.812,t))
     return k.lerp(c(0xffaa91).lerp(c(0xd45255),.72*smooth(.68,.13,t)),r)
   },44,28,plush,970,(p,n)=>n.z>.41?null:v(.41*s,.79,-.33))
   for(let i=0;i<4;i++){
     const x=(.003+i*.016)*s
     sphere(ear,[x,.086+i*.003,.085-i*.002],[.017,.037-.003*i,.016],milk,[.04,0,(.82-.216*i)*s],16,12,plush,87,(p,n)=>v(.4*s,.82,.25),p=>p.x*=1-.77*p.y)
   }
 }
 sphere(head,[0,.111,.295],[.029,.017,.016],(p)=>c(0xbd4353).lerp(c(0xfc9687),smooth(.094,.12,p.y)),null,32,18,glassy,0,null,p=>p.x*=1+.54*p.y)
 sphere(head,[-.007,.119,.308],[.006,.0022,.0016],0xffc6b8,null,16,10)
 for(const s of [-1,1])sphere(head,[s*.016,.107,.306],[.004,.0022,.0018],0x972c3d,[0,0,s*.34],12,8)
 // Three swept tufts on the crown soften the forehead in profile.
 for(let i=0;i<3;i++){
   sphere(head,[-.026+i*.035,.381-.007*abs(i-1),.051],[.031,.041-.006*i,.042],milk,[-.4,.1,-.66],20,16,plush,132,null,p=>p.x*=1-.77*p.y)
 }
 // Warm cream bib, asymmetric saddle and striped haunch.
 sphere(body,[0,.286,-.063],[.2575,.247,.2375],(p)=>{
   const {x,y,z}=p
   const q=c(milk)
   q.lerp(c(cocoa),smooth(.06,.047,z+.274+abs(x-.092)*.47-.08*cos(y*14)))
   q.lerp(c(ginger),smooth(-.059,-.077,x+.81*(z+.131)+.077*cos(y*11)))
   q.lerp(c(snow),smooth(.135,.103,abs(x)+abs(y-.324)*.336+.012*sin(y*110))*smooth(.04,.12,z))
   return q.multiplyScalar(1-.22*smooth(.28,.381,y))
 },null,48,30,plush,3490)
 for(const s of [-1,1]){
   const front=s<0?parts.pawL:parts.pawR,hind=s<0?parts.hindL:parts.hindR
   sphere(front,[0,.008,.008],[.066,.129,.071],p=>c(milk).lerp(c(ginger),s===1?smooth(.011,.035,p.y):0),[-.205,0,0],20,14,plush,530)
   sphere(hind,[s*.024,-.031,.069],[.1065,.1215,.149],p=>{
     const fade=smooth(-.112,-.057,p.y-.27*p.z)
     const marks=hill((p.y-.13*p.z+.031)/.011,(p.z-.024)/.09)+hill((p.y-.13*p.z-.011)/.012,(p.z-.036)/.104)
     return c(snow).lerp(c(s>0?ginger:milk).lerp(c(s>0?burnt:cocoa),.69*marks),fade)
   },null,36,24,plush,1300)
   // Foot centres and support heights match the existing contact solver.
   sphere(front,[s*.002,-.091,.043],[.0785,.056,.095],snow,null,26,15,plush,650,(p,n)=>n.y<-.55?null:v(n.x*.33,-.34,.55))
   for(const j of [-1,0,1]){
     sphere(front,[j*.038,-.098,.103-.012*abs(j)],[.033,.038,.037],snow,null,16,10,plush,88)
   }
   for(const [bone,x,y,z] of [[front,s*.002,-.149,.041],[hind,s*.024,-.151,.064]]){
     sphere(bone,[x,y+.012,z-.011],[.037,.014,.026],pink,null,18,10)
     for(const j of [-1,1]){
       sphere(bone,[x+.022*j,y+.011,z-.018],[.017,.011,.017],pink,null,10,8)
     }
     for(const j of [-1.5,-.5,.5,1.5]){
       sphere(bone,[x+j*.026,y+.011+.0026*abs(j),z+.047-.011*j*j],[.0115,.009,.015],pink,[.32,0,j*-.24],12,8)
     }
   }
 }
 // Velvet collar and a miniature slotted bell, below the chin.
 skin(body,(a,t)=>{
   const h=(t-.5)*tau
   return v((.25+.013*cos(h))*sin(a),.351-.035*cos(a)+.027*sin(h),-.035+(.24+.013*cos(h))*cos(a))
 },(p,a,t)=>c(cherry).lerp(c(0xffce64),.94*(abs(abs(t-.5)-.18)<.032)),56,22)
 sphere(body,[0,.284,.231],[.046,.044,.043],0xffc233,null,24,16,brass)
 sphere(body,[0,.316,.215],[.012,.023,.012],0xe59a1e,null,18,10,brass)
 sphere(body,[0,.269,.272],[.008,.008,.003],ink,null,14,10)
 pipe(body,[[0,.267,.272],[0,.252,.261],[0,.243,.248]],.0029,ink)
 pipe(body,[[-.045,.287,.229],[-.032,.287,.262],[0,.287,.275],[.032,.287,.262],[.045,.287,.229]],.0036,0xffd259,brass)
 sphere(body,[-.013,.299,.272],[.008,.003,.0019],0xffea91,[0,0,.33],14,8,glint)
 // A single curved sweep avoids visible bead joints along the tail.
 const sweep=group(parts.tail)
 pipe(sweep,[[0,0,0],[.143,.013,-.08],[.296,.109,-.135],[.356,.257,-.141],[.342,.361,-.098],[.278,.424,-.049],[.246,.431,-.027]],
   t=>.057*(.88+.34*t)*sqrt(max(.00001,1-pow(max(0,(t-.909)/.091),2))),
   (p,a,t)=>{
     const u=t+.014*sin(3*a+2*t)
     return c(cocoa).lerp(c(ginger),smooth(.201,.22,u)).lerp(c(0xa53a19),max(hill((u-.357)/.056,0),hill((u-.61)/.047,0))).lerp(c(milk),smooth(.748,.775,u))
   },plush,28,62,3500,(p,n)=>v(.63-p.y*2.15,.01+.7*smooth(.01,.15,p.y),-.07))
 finish()
 return {step(dt,tm){
   // Cull only subpixel flyaways at the room overview distance.
   const detail=typeof cam==='undefined'||cam.position.distanceToSquared(cat.position)<(naps[0].visible?46:40)
   for(const m of naps)m.visible=detail
   const shut=parts.eyes.scale.y<.35
   for(let i=0;i<2;i++){
     const s=i?1:-1,t=tm+i*1.33
     const twitch=exp(-pow((t%5.36-2.08)/.18,2))
     ears[i].rotation.set(-.054+.025*sin(3.34*t)+.135*twitch,s*(.174+.041*sin(t*1.67)),-s*(.032+.15*twitch+.106*shut))
     eyes[i].visible=!shut
     lids[i].visible=shut
   }
   sweep.rotation.set(.049*sin(4.3*tm),.073*sin(3.74*tm),.034*cos(3.42*tm))
 }}
}
