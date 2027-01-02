// Wet summer plane trees. City coordinates are metres, +Y up and +Z into the street.
// Replaces the two night trees on the Dawn branch. No dynamic actors or textures.
export default function streetTreeXXIII(T,add) {
 const {PI,sin,cos,min,max,abs,floor,sqrt}=Math,tau=PI*2
 const V=(...p)=>new T.Vector3(...p),Y=V(0,1,0),Z=V(0,0,1),X=V(1,0,0)
 const ray=a=>V(cos(a),0,sin(a))
 let seed=204179
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const pick=a=>a[floor(rnd()*a.length)],range=(a,b)=>a+(b-a)*rnd()
 const greens=['#1f4532','#275136','#3a6739','#43793b','#568939','#669d4b','#79a949','#98bd50','#b3c859','#ccd670','#ddd571']
 const bark=['#a59379','#b1a082','#a49375','#aa9776','#9f937a','#9e9276']
 let peelSeed=72441
 const peel=()=> (peelSeed=peelSeed*48271%2147483647)/2147483647
 const scars=['#d4c6ab','#baba8b','#a69f71','#88896c','#74775d','#969368']
 const baseMat='oak',foliage='canopy'
 const buffers=new Map()
 const send=b=>{
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(b.p,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2))
   g.setIndex(b.ix)
   g.computeVertexNormals()
   for(const [i,n] of b.normals)g.attributes.normal.setXYZ(i,n.x,n.y,n.z)
   add(g,{color:b.c},b.m,'avenueXX',true)
 }
 function shape(points,indices,c,m=baseMat,uv=null,normals=null){
   const key=c+m
   let b=buffers.get(key)
   if(!b||b.p.length+points.length*3>148500){
     if(b)send(b)
     b={p:[],ix:[],uv:[],normals:[],c,m}
     buffers.set(key,b)
   }
   let offset=b.p.length/3
   for(const p of points){
     // Bend every attached twig and its leaf bases with a continuous field.
     // The inventory discs and the iron grates remain level.
     const {x,y,z}=p
     const f=max(0,min(1,(y-1.66)*1.3))
     const w=f*(.048*sin(y*5.23+x*1.41+z*1.72)+.033*sin(7.4*x+2.43*y-1.11*z))
     const h=f*(.025*cos(2.52*x+3.5*z+y*.61)-.041*sin(1.7*y-.92*z+x*4.34))
     const k=f*(.037*sin(4.7*y-.93*x+3.32*z)+.019*cos(y*11.3+2.67*x))
     b.p.push(x+w,y+h,z+k)
     if(!uv)b.uv.push(.93*p.x+.44*p.z,-.77*p.y)
   }
   if(uv)b.uv.push(...uv)
   for(const j of indices)b.ix.push(j+offset)
   if(normals)normals.forEach((n,i)=>b.normals.push([offset+i,n]))
 }
 function box(x,y,z,w,h,d,c,m='metal'){
   const g=new T.BoxGeometry(w,h,d).translate(x,y,z)
   add(g,{color:c},m,'avenueXX',true)
 }
 function bar(a,b,r,c,m='metal',n=8){
   const d=b.clone().sub(a)
   const g=new T.CylinderGeometry(r,r,d.length(),n)
   g.applyQuaternion(new T.Quaternion().setFromUnitVectors(Y,d.normalize())).translate(...a.clone().lerp(b,.5).toArray())
   add(g,{color:c},m,'avenueXX',true)
 }
 // The peeling patches sit on individual bark facets. Their edges run in
 // different directions, following the twists of the cambium.
 function scale(A,B,C,D,n,seed){
   const u0=range(.303,.697),v0=range(.326,.674)
   const ru=range(.137,.295),rv=range(.139,.276)
   // Stay on the matching triangle of the fluted trunk, even on tight bends.
   const loc=(u,v)=>A.clone().multiplyScalar(1-max(u,v)).addScaledVector(D,min(u,v))
     .addScaledVector(u>v?B:C,abs(u-v)).addScaledVector(n,.0016)
   const q=loc(u0,v0)
   if(peel()<.43){
     const c=peel(),wide=width=>width*(.7+.3*peel())
     const L=[],idx=[]
     const start=peel()*.49+.12
     for(let i=0;i<5;i++){
       const mid=.44+.21*sin(i*.67+c*12)
       const w=wide(.3)*(.58+.41*sin(i*.9))
       const f=start+i*.083
       L.push(loc(mid-w,f-.057*peel()),loc(mid+w,f+.045*peel()))
       const o=i*2
       if(i)idx.push(o-2,o-1,o,o,o-1,o+1)
     }
     shape(L,idx,scars[(seed+2)%6])
   }
   const pts=[q.addScaledVector(n,.0007)],ix=[]
   for(let k=0;k<9;k++){
     const a=tau*k/9
     pts.push(loc(u0+ru*(.67+.43*rnd())*cos(a),v0+rv*(sin(a)*range(.61,1.06)+.174*sin(a*2))))
     ix.push(0,k+1,(k+1)%9+1)
   }
   shape(pts,ix,scars[seed%scars.length])
 }
 function limb(path,r,tip,n=8,segments=0,wood=baseMat,paint=null){
   if(segments)path=new T.CatmullRomCurve3(path).getPoints(segments)
   if(r>.04&&path.at(-1).y>2.7)spines[tree].push(path)
   const len=path.length,twist=range(-.62,.61)
   let u,old,points=[],ix=[],uv=[],l=0
   const surface=Array.from({length:n},()=>pick(bark))
   for(let i=0;i<len;i++){
     const d=path[min(len-1,i+1)].clone().sub(path[max(0,i-1)]).normalize()
     const t=i/(len-1),p=path[i],ring=[]
     if(!u)u=(abs(d.z)>.88?X:Z).clone()
     u.addScaledVector(d,-d.dot(u)).normalize()
     const v=d.clone().cross(u)
     const width=(tip+(r-tip)*(1-t)**1.06)*(1+.049*sin(t*14+twist*10)+.023*cos(t*25-twist))
     if(i)l+=path[i].distanceTo(path[i-1])
     for(let j=0;j<n;j++){
       const b=tau*j/n,a=b+t*twist+.09*sin(6*t)
       const w=width*(1+.081*sin(b*4.+t*9.)+.043*sin(7*b-t*4.2)+.037*cos(b*3+t*5))
       const pt=p.clone().addScaledVector(u,cos(a)*w).addScaledVector(v,sin(a)*w)
       if(tree!=='south'&&pt.y<1.31)pt.z=2.757+(pt.z-2.757)*.87
       ring.push(pt)
     }
     if(r<.072){
       const off=points.length
       for(let j=0;j<n;j++){
         points.push(ring[j]);uv.push(tau*r*j/n,-l)
         const a=off+j,b=off+(j+1)%n
         if(i)ix.push(a-n,b-n,b,b,a,a-n)
       }
     }else if(i){
       for(let j=0;j<n;j++){
         const k=(j+1)%n
         const A=old[j],B=old[k],C=ring[j],D=ring[k]
         const L=path[i].distanceTo(path[i-1]),x=tau*r*j/n,w=tau*r/n
         const normals=[A,B,D,C].map((pt,k)=>pt.clone().sub(path[k<2?i-1:i]).normalize())
         shape([A,B,D,C],[0,1,2,0,2,3],surface[j],wood,[x,L-l,x+w,L-l,x+w,-l,x,-l],normals)
         if(r>.116&&rnd()<.56){
           const normal=B.clone().sub(A).cross(C.clone().sub(A)).normalize()
           scale(A,B,C,D,normal,floor(rnd()*6))
         }
       }
     }
     old=ring
   }
   if(points.length)shape(points,ix,paint||pick(bark),wood,uv)
 }
 let tree=''
 const spines={east:[],west:[],south:[]}
 function clear(p){
   const {x,y,z}=p
   if(tree==='south'){
     if(z<7.86||z>15.21||x>6.34||y<2.8)return false
     if(z<10.72&&y<3.59&&x>2.92)return false
     if(z<10.58&&y<3.44)return false
     return true
   }
   if(y>6.97 || (x< -9.95&&y>6.55&&z<3.7)||z<1.47||z>6.91||(z>3.23&&y<3.07))return false
   if(tree==='west'){
     if(x> -8.38&&y<5.66||x> -7.985||x< -13.45||y<3.95&&x> -10.3)return false
     if(x< -11.65&&z<2.99&&y<4.45)return false
   }else{
     if(x<5.18||x>10.46||x>6.95&&x<8.03&&z<3.31)return false
     if(x<6.67&&y<6.33-.36*(z-2.8))return false
     if(x<6.67&&z<3.03&&y<4.94)return false
     if(x>7.93&&z<2.25&&y<4.2)return false
     if(x>8.21&&y>3.91&&z<3.42&&x<9.19)return false
   }
   return true
 }
 // Plane leaves share a lifted centre, a hanging terminal lobe and two
 // asymmetrical shoulders. Use one indexed fan even on the saw-toothed edge.
 function outline(half){
   const pts=[[0,0],...half,...half.slice(0,-1).reverse().map(([x,t])=>[-x,t])]
   const ix=[],uv=[.5,.428]
   for(let j=0;j<pts.length;j++){
     const [x,t]=pts[j]
     ix.push(0,(j+1)%pts.length+1,j+1)
     uv.push(.5+.772*x,.018+.932*t)
   }
   return {pts,ix,uv}
 }
 const sprig=[
   [[-.411,.15],[-.559,.494],[-.213,.579],[0,1.026]],
   [[-.377,.037],[-.277,.22],[-.585,.421],[-.448,.527],[-.229,.501],[-.185,.78],[0,1.042]],
   [[-.198,-.017],[-.366,.045],[-.273,.196],[-.43,.239],[-.518,.372],[-.642,.444],[-.443,.49],[-.508,.554],[-.255,.547],[-.157,.77],[-.176,.846],[0,1.039]],
   [[-.328,.117],[-.403,.419],[0,1.016]]
 ].map(outline)
 function leaf(p,a,length,tone,lift){
   const front=V(cos(a),range(-.91,.648)+lift,sin(a)).normalize()
   const side=V(-sin(a),0,cos(a)).applyAxisAngle(front,range(-.84,.78))
   const up=side.clone().cross(front).normalize()
   const roll=range(-.36,.36),fold=range(.053,.164),droop=range(.123,.316)
   const l=range(.76,1.018),skew=range(-.095,.092)
   const detail=tree==='south'&&p.y<4.058&&p.z<10.026&&p.x>-.46?2:(p.y<4.43&&p.z>2.71?1:0)
   const form=detail===2?2:detail===1?1:(rnd()<.64?3:0)
   const {pts,ix,uv}=sprig[form]
   const verts=[],normals=[]
   const raised=up.clone().lerp(Y,.31).addScaledVector(front,.084).normalize()
   function push(u,t){
     const x=l*u*(1+skew*Math.sign(u))
     const y=fold*sin(2.85*t)-droop*t*t-.37*x*x+roll*x*t
     const v=p.clone().addScaledVector(front,t*length).addScaledVector(side,(x+skew*t*t)*length)
     verts.push(v.addScaledVector(up,y*length))
     normals.push(raised.clone().addScaledVector(side,.493*x-roll*t*.41).addScaledVector(front,(droop*1.35+.12)*(t-.32)).normalize())
   }
   if(form!==3)push(0,.427)
   for(const [x,t] of pts)push(x,t)
   const warm=.73*sin(3.18*p.x-.83*p.z)+.42*cos(4.17*p.y+2.63*p.z)
   const c=greens[min(10,max(0,Math.round(tone+warm+range(-1.34,1.31))))]
   if(form===3)shape(verts,[0,2,1,0,3,2,0,4,3,0,5,4],c,foliage,uv.slice(2),normals)
   else shape(verts,ix,c,foliage,uv,normals)
 }
 function twig(a,b,r0,r1,c='#706047'){
   const d=b.clone().sub(a).normalize()
   const u=d.clone().cross(abs(d.y)>.87?X:Y).normalize()
   const pts=[]
   if(r1<.002){
     const n=d.clone().multiplyScalar(.84).addScaledVector(Y,.16).normalize()
     const normals=[n]
     pts.push(b)
     for(let i=0;i<3;i++){
       const k=u.clone().applyAxisAngle(d,tau*i/3)
       pts.push(a.clone().addScaledVector(k,r0))
       normals.push(k)
     }
     shape(pts,[1,2,0,2,3,0,3,1,0],c,baseMat,null,normals)
     return
   }
   for(let i=0;i<3;i++){
     const k=u.clone().applyAxisAngle(d,tau*i/3)
     pts.push(a.clone().addScaledVector(k,r0),b.clone().addScaledVector(k,r1))
   }
   shape(pts,[0,2,3,3,1,0,2,4,5,5,3,2,4,0,1,1,5,4],c)
 }
 function head(p,reach,h,count,dye){
   const offset=rnd()*tau
   for(let i=0;i<Math.round(count*.88);i++){
     const a=i*2.39996+offset+range(-.28,.28)
     const d=range(.36,.941),e=range(-.611,.93)
     const end=p.clone().addScaledVector(ray(a),d*reach).addScaledVector(Y,e*h)
     if(!clear(end))continue
     const mid=p.clone().lerp(end,.5).add(V(range(-.082,.082),.092,range(-.083,.083)))
     limb([p,mid,end],.023,.005,4)
     for(let j=0;j<(i%4?4:3);j++){
       const base=j<2?mid.clone().lerp(end,.331*j):end
       const b=a+range(-1.55,1.55)
       const tip=base.clone().addScaledVector(ray(b),reach*range(.15,.55)).addScaledVector(Y,h*range(-.36,.41))
       if(!clear(tip))continue
       twig(base,tip,.009,.0036)
       const light=dye+floor(1.44*e+range(-.76,1.08))
       for(let k=0;k<4;k++){
         const c=b+k*2.413+range(-.54,.54)
         const origin=base.clone().lerp(tip,.238*(k+1))
         const spur=origin.clone().addScaledVector(ray(c),range(.126,.302)).addScaledVector(Y,range(-.179,.269))
         if(!clear(spur))continue
         twig(origin,spur,.0046,.0014,'#786838')
         for(let q=0;q<6;q++){
           const twist=c+(q%2?1:-1)*range(.47,1.52)*(1.18-q*.094)
           const start=origin.clone().lerp(spur,(q+1)/6)
           leaf(start,twist,range(.104,.182),light+(q>3?1:0),.11*e)
         }
       }
     }
   }
 }
 function bough(path,width,r,h,num,dye,extra=0){
   const points=path.map(p=>V(...p))
   if(tree==='east')for(const p of points)p.x+=.102
   // Snap branch bases to a point on the parent spline, not its chord.
   if(points[0].y>1.08){
     const start=points[0]
     let nearest=start,best=.175*.175
     for(const spine of spines[tree])for(let i=1;i<spine.length;i++){
       const candidate=new T.Line3(spine[i-1],spine[i]).closestPointToPoint(start,true,V())
       const dist=start.distanceToSquared(candidate)
       if(dist<best){nearest=candidate;best=dist}
     }
     points[0]=nearest
   }
   limb(points,width,.017,width>.145?17:10,(points.length-1)*3)
   if(num)head(points.at(-1),r,h,num,dye)
   if(extra)head(points.at(-2),r*.712,h*.67,extra,dye-1)
 }
 // Split cast iron frames sit INSIDE the service strip behind the curb.
 // Leave the tactile strip, drains and the letter landing untouched.
 function grate(x,y,z,south=false){
   const w=south?.68:.574,d=south?.426:.188
   const soil='#453823',iron='#303c39',patina='#606c5c'
   box(x,y+.003,z,w*2,.012,d*2,soil,'plastic')
   for(const side of [-1,1]){
     box(x,y+.012,z+side*(d-.012),2*w,.023,.024,iron)
     box(x+side*(w-.012),y+.012,z,.024,.023,2*d-.044,iron)
     box(x+side*(w*.69),y+.012,z,.016,.019,2*d-.048,patina)
     for(let j=0;j<11;j++){
       const k=.392+.052*j
       box(x+side*k*w,y+.012,z,.014,.019,d*2-.048,iron)
     }
     box(x+side*.68*w,y+.013,z,.625*w,.022,.015,patina)
     for(const sign of [-1,1]){
       const p=V(x+side*(w-.036),y+.011,z+sign*(d-.04))
       bar(p,p.clone().addScaledVector(Y,.014),.013,patina)
     }
   }
   // Root flares, dried litter and clusters of plantain in the gaps.
   for(let j=0;j<9;j++){
     const a=tau*j/9,b=a+range(-.26,.26)
     const point=(a,h,f)=>V(x+w*.48*cos(a)*f,y+h,z+d*.799*sin(a)*f)
     limb([point(a,.43,.24),point(a,.117,.69),point(b,.032,.91),point(b,.004,1.16)],.081,.008,7,8)
   }
   for(let j=0;j<11;j++){
     const sign=j%2?1:-1
     const p=V(x+sign*w*range(.34,.92),y+.011,z+d*range(-.78,.78))
     for(let k=0;k<7;k++){
       const a=2.39*k+j,h=range(.032,.113)
       const delta=ray(a),side=ray(a+1.56).multiplyScalar(range(.004,.014))
       const mid=p.clone().addScaledVector(delta,h*.291).addScaledVector(Y,h*.654)
       const tip=p.clone().addScaledVector(delta,h*.73).addScaledVector(Y,h*range(.315,1.024))
       shape([p,mid.clone().sub(side),mid.clone().add(side),tip],[0,1,2,2,1,3],pick(greens.slice(2,8)),foliage,[.5,0,.09,.56,.91,.56,.5,1])
     }
   }
 }
 // West. Pollarded to leave the ramen sign and the street light unobstructed.
 tree='west'
 grate(-10.92,-.001,2.757)
 bough([[-10.92,-.03,2.757],[-10.919,.25,2.753],[-10.903,1.18,2.743],[-10.947,1.95,2.75],[-10.754,2.75,2.739],[-10.828,3.492,2.627],[-10.609,4.245,2.73],[-10.647,4.959,2.649],[-10.34,5.628,2.716],[-9.892,6.121,2.584]],.19,1.27,1.03,12,6,5)
 bough([[-10.767,2.769,2.75],[-10.183,3.199,2.91],[-9.879,3.919,3.321],[-9.468,4.567,3.275],[-9.054,4.904,3.15]],.098,1.051,.92,10,6,3)
 bough([[-9.473,4.56,3.267],[-9.374,5.234,3.251],[-8.832,5.897,2.916],[-8.499,6.115,2.865]],.073,.92,.78,9,7)
 bough([[-10.604,4.235,2.731],[-10.11,4.826,2.415],[-9.972,5.163,2.148],[-9.536,5.704,2.089]],.077,.91,.7,7,4)
 bough([[-10.912,1.921,2.749],[-11.143,2.963,2.953],[-11.179,3.337,3.499],[-11.619,3.925,3.823],[-12.064,4.413,3.821]],.106,1.21,.921,11,4,4)
 bough([[-10.842,3.449,2.641],[-11.478,3.972,2.682],[-11.978,4.804,2.636],[-12.601,5.372,2.513]],.094,1.07,1.014,9,5)
 bough([[-11.987,4.798,2.647],[-11.909,5.382,2.315],[-11.393,6.196,2.123]],.061,1.03,.82,9,6)
 bough([[-10.641,4.958,2.654],[-10.856,5.389,3.251],[-10.847,5.392,3.756],[-10.554,5.716,4.398]],.068,1.2,.95,10,6,3)
 bough([[-10.777,2.758,2.741],[-10.536,3.397,3.168],[-10.152,3.753,4.068],[-9.777,4.27,4.752]],.095,.998,.884,9,5)
 // East. The trunk is between the side alley and the terminal pole.
 tree='east'
 grate(6.592,-.001,2.757)
 bough([[6.49,-.032,2.757],[6.492,.212,2.757],[6.544,1.08,2.755],[6.546,2.101,2.725],[6.624,2.758,2.713],[6.53,3.681,2.956],[6.719,4.457,3.312],[6.577,5.146,3.199],[6.644,5.767,2.863],[6.262,6.313,2.64]],.186,1.09,.92,11,6,5)
 bough([[6.593,2.615,2.713],[6.812,3.031,3.021],[7.232,3.462,3.59],[7.683,3.624,3.783],[8.254,4.207,3.687],[9.02,4.231,3.725]],.101,1.026,.746,10,5,4)
 bough([[7.673,3.617,3.774],[7.761,4.333,3.86],[8.199,4.942,4.108],[8.943,5.321,4.076]],.066,1.067,.91,11,6,3)
 bough([[6.714,4.457,3.307],[7.183,5.256,3.705],[7.234,5.946,3.986],[7.873,6.415,4.123]],.081,1.134,.862,12,7)
 bough([[6.564,3.533,2.924],[6.821,3.836,3.626],[6.914,4.217,4.41],[7.476,4.568,4.926]],.092,1.124,.922,11,4,4)
 bough([[6.726,4.457,3.317],[6.532,4.765,3.964],[6.243,5.243,4.547],[5.768,5.511,5.09]],.086,1.114,.866,12,7,4)
 bough([[6.246,5.231,4.543],[6.217,5.767,4.19],[6.493,6.217,4.125]],.056,1.078,.77,9,7)
 bough([[6.546,3.626,2.907],[6.541,4.215,2.51],[6.767,5.256,2.03],[6.704,5.939,1.99]],.079,.913,.992,10,4)
 // South. The crown reaches over the carriageway but has a raised skirt
 // along its centre so the player can still frame the whole shop sign.
 tree='south'
 grate(-.82,-.0225,12.99,true)
 bough([[-0.820,-.055,12.99],[-0.849,.424,12.956],[-0.862,1.101,12.947],[-0.771,2.268,12.887],[-0.884,3.024,12.623],[-0.739,3.712,12.326],[-0.408,4.581,12.159],[-0.525,5.535,12.036],[0.115,6.525,11.936]],.254,1.236,.98,11,6)
 bough([[-0.839,2.696,12.751],[-0.686,3.075,12.564],[0.134,3.326,11.269],[0.617,3.788,10.481],[0.527,3.845,9.745],[0.889,3.736,9.031]],.133,1.067,.824,10,6,4)
 bough([[0.139,3.312,11.27],[1.138,3.585,10.701],[1.945,3.931,10.177],[2.234,3.991,9.489]],.069,.927,.768,8,5)
 bough([[0.636,3.785,10.47],[0.183,4.273,10.065],[-0.558,4.489,9.809],[-1.173,4.477,9.458]],.074,1.16,.846,9,6)
 bough([[-0.695,3.716,12.313],[-0.551,4.385,11.946],[0.399,4.871,11.129],[1.333,5.266,10.353],[0.966,5.763,9.698]],.117,1.175,1.111,12,7,5)
 bough([[-0.421,4.571,12.166],[0.784,5.083,11.558],[1.784,5.519,11.158],[3.073,5.687,10.534]],.097,1.344,1.071,9,5,5)
 bough([[-0.714,3.721,12.307],[0.424,3.883,11.767],[1.830,4.379,11.159],[3.137,4.519,10.633],[4.208,4.887,10.321]],.111,1.184,.952,11,6,4)
 bough([[3.165,4.522,10.621],[3.801,4.409,10.068],[4.323,4.619,9.246],[4.953,4.434,8.831]],.069,1.139,.856,10,5,3)
 bough([[-0.907,3.057,12.615],[-1.603,3.514,12.409],[-1.685,4.101,11.741],[-2.007,4.253,11.256],[-2.872,4.775,11.343]],.107,1.29,.947,9,5,4)
 bough([[-0.386,4.559,12.141],[-1.412,4.73,12.663],[-2.148,5.443,13.011],[-3.003,5.846,13.037]],.098,1.27,.944,8,6)
 // Response shoots at old pruning scars. Keep the lower growth behind
 // the sight line of the shop fascia and above the open traffic lanes.
 tree='west'
 bough([[-10.754,2.75,2.739],[-10.68,3.097,3.202],[-10.75,3.241,3.681],[-10.550,3.825,3.937]],.078,.842,.592,8,5)
 bough([[-9.879,3.919,3.321],[-9.806,4.185,3.048],[-9.517,4.463,2.703]],.067,.692,.553,6,6)
 tree='east'
 bough([[6.812,3.031,3.021],[6.892,3.398,3.352],[6.845,3.472,3.749],[7.141,3.657,3.961]],.073,.676,.503,8,6)
 bough([[6.541,4.215,2.51],[6.767,4.742,2.546],[6.856,5.099,2.946],[6.687,5.258,3.297]],.051,.589,.536,8,6)
 bough([[7.683,3.624,3.783],[8.029,3.792,3.903],[8.263,3.641,4.223]],.047,.599,.435,7,4)
 tree='south'
 bough([[.617,3.788,10.481],[1.037,3.827,10.126],[1.241,3.691,9.776],[1.644,3.799,9.378]],.051,.693,.454,6,6)
 bough([[1.945,3.931,10.177],[2.239,4.047,10.318],[2.748,3.927,10.223]],.048,.669,.512,6,5)
 tree='east'
 bough([[6.704,5.939,1.99],[6.812,6.128,2.134],[6.791,6.474,2.42]],.024,.384,.27,4,7)
 bough([[6.541,4.215,2.51],[6.656,4.444,2.87],[6.681,4.518,3.219]],.038,.39,.31,5,5)
 // A few bent blades and clover in worn seams of the street grilles.
 // Seed these separately: changing weeds never relocates overhead branches.
 function underfoot(x,y,z,w,d){
   for(let k=0;k<17;k++){
     const s=k%2?1:-1
     const p=V(x+s*range(.37,.868)*w,y+.017,z+range(-.522,.522)*d)
     for(let j=0;j<6;j++){
       const a=range(0,tau),dir=ray(a),edge=ray(a+PI*.5),h=range(.038,.113)
       const m=p.clone().addScaledVector(dir,.37*h).addScaledVector(Y,h*.76)
       const n=m.clone().addScaledVector(dir,.32*h).addScaledVector(Y,h*.124)
       const q=n.clone().addScaledVector(dir,.24*h).addScaledVector(Y,range(-.038,.012))
       shape([p,m.clone().addScaledVector(edge,-.006),m.clone().addScaledVector(edge,.006),n.clone().addScaledVector(edge,-.003),n.clone().addScaledVector(edge,.003),q],[0,1,2,1,3,4,4,2,1,3,5,4],pick(greens.slice(3,9)),foliage,[.5,0,.22,.44,.78,.44,.38,.66,.62,.66,.5,1])
     }
     for(let j=0;j<3;j++){
       const a=range(0,tau),h=range(.05,.129)
       const tip=p.clone().addScaledVector(ray(a),h*.45).addScaledVector(Y,h)
       twig(p,tip,.0015,.0007,'#879742')
       const r=range(.009,.021)
       for(let m=0;m<3;m++){
         const dir=ray(a+m*tau/3),side=dir.clone().cross(Y)
         const center=tip.clone().addScaledVector(dir,r).addScaledVector(Y,.009)
         const pt=(u,v)=>center.clone().addScaledVector(dir,r*u).addScaledVector(side,r*v)
         shape([tip,pt(-.31,-.83),pt(.72,-.64),pt(1,0),pt(.65,.55),pt(-.48,.78)],[0,1,2,2,3,0,0,3,4,4,5,0],pick(greens.slice(3,9)),foliage,[.5,0,.13,.32,.18,.84,.5,1,.8,.79,.87,.27])
       }
     }
   }
 }
 underfoot(6.592,-.001,2.757,.574,.188)
 underfoot(-10.92,-.001,2.757,.574,.188)
 underfoot(-.82,-.0225,12.99,.68,.426)
 // Pale dry leaves have collected against the outer bars. Keep the slots,
 // paving and adjacent paper-boat lane clear.
 function litter(x,y,z){
   for(let j=0;j<9;j++){
     const a=range(-.71,.72),s=j%2?-1:1
     const origin=V(x+s*range(.277,.407),y+.031,z+range(-.098,.098))
     const along=ray(a).multiplyScalar(s*range(.062,.117))
     const side=along.clone().cross(Y)
     const {pts,ix,uv}=sprig[2]
     const q=(u,t)=>origin.clone().addScaledVector(along,t).addScaledVector(side,.83*u)
       .addScaledVector(Y,.013*abs(u)+.011*t*t+.0028*sin(t*11+j))
     shape([q(0,.427),...pts.map(([u,t])=>q(u,t))],ix,pick(['#c99847','#ba793c','#a38a43','#dfaf59']),foliage,uv)
     twig(origin,origin.clone().addScaledVector(along,-.32).addScaledVector(Y,.008),.0015,.00066,'#a67031')
   }
 }
 litter(6.592,-.001,2.757)
 litter(-10.92,-.001,2.757)
 litter(-.82,-.0225,12.99)
 // Paired hanging seed heads on two of the older plane-tree boughs.
 function seeds(p){
   const end=p.clone().add(V(.033,-.093,.021))
   twig(p,end,.003,.002,'#97854d')
   for(const side of [-1,1]){
     const center=end.clone().add(V(side*.031,-range(.042,.108),range(-.021,.021)))
     twig(end,center,.002,.0008,'#ab8041')
     const g=new T.IcosahedronGeometry(range(.019,.024),1)
     const pt=g.attributes.position
     const nodes=[],indices=[]
     for(let i=0;i<pt.count;i++){
       nodes.push(V().fromBufferAttribute(pt,i).add(center))
       indices.push(i)
     }
     shape(nodes,indices,side<0?'#a68d4f':'#ac8343')
     g.dispose()
   }
 }
 seeds(V(7.243,3.657,3.961))
 seeds(V(8.365,3.641,4.223))
 seeds(V(-10.75,3.241,3.681))
 seeds(V(.617,3.788,10.481))
 // Enamelled plane-leaf inventory medallions, facing the road.
 function enamel(x,y,z,sign){
   const p=V(x,y,z)
   const front=(u,v,d)=>p.clone().add(V(sign*u,v,sign*d))
   const edge='#ad9158',spruce='#174e42',leaf='#ded49a'
   bar(front(0,0,-.074),front(0,0,.002),.066,edge,'metal',28)
   bar(front(0,0,.002),front(0,0,.004),.06,spruce,'plastic',28)
   const mark=[[-.004,-.034],[.004,-.034],[.003,-.009],[.033,-.014],[.022,-.004],[.045,.016],[.019,.009],[.016,.025],[.008,.017],[0,.047],[-.008,.017],[-.016,.025],[-.019,.009],[-.045,.016],[-.022,-.004],[-.033,-.014],[-.003,-.009]]
   const pts=[front(0,0,.005),...mark.map(([a,b])=>front(a,b,.005))]
   const ix=[1,2,3,1,3,17]
   for(let j=3;j<17;j++)ix.push(0,j,j+1)
   ix.push(0,17,3)
   shape(pts,ix,leaf,'metal')
   for(const i of [-1,1])bar(front(.052*i,0,.004),front(.052*i,0,.008),.0039,edge)
 }
 enamel(6.65,1.319,2.929,1)
 enamel(-10.923,1.328,2.925,1)
 enamel(-.858,1.373,12.719,-1)
 for(const b of buffers.values())send(b)
}