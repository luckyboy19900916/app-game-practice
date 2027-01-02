// Daylight pollards. Island coordinates are metres, +Y up and +Z into the street.
// Replaces the two night trees on the Dawn branch. No dynamic actors or textures.
export default function streetTreeXX(T,add) {
 const {PI,sin,cos,min,max,abs,floor,sqrt}=Math,tau=PI*2
 const V=(...p)=>new T.Vector3(...p),Y=V(0,1,0),Z=V(0,0,1),X=V(1,0,0)
 const ray=a=>V(cos(a),0,sin(a))
 let seed=204179
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const pick=a=>a[floor(rnd()*a.length)],range=(a,b)=>a+(b-a)*rnd()
 const greens=['#153e22','#25522b','#316831','#3c823c','#538e35','#62a03b','#76af41','#91bc45','#a4c849','#bad451','#d8cf53']
 const bark=['#6e5b46','#786952','#695b46','#8c765c','#83715e','#615844']
 let peelSeed=72441
 const peel=()=> (peelSeed=peelSeed*48271%2147483647)/2147483647
 const scars=['#c0ad86','#b4a883','#a59572','#646649','#4c4f39','#787354']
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
     b.p.push(p.x,p.y,p.z)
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
   const u0=range(.27,.73),v0=range(.31,.69)
   const ru=range(.116,.26),rv=range(.138,.276)
   const q=A.clone().lerp(B,u0).lerp(C.clone().lerp(D,u0),v0)
   const loc=(u,v)=>A.clone().lerp(B,u).lerp(C.clone().lerp(D,u),v).addScaledVector(n,.0014)
   if(peel()<.53){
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
   const pts=[q.addScaledVector(n,.0022)],ix=[]
   for(let k=0;k<9;k++){
     const a=tau*k/9
     pts.push(loc(u0+ru*(.67+.43*rnd())*cos(a),v0+rv*(sin(a)*range(.61,1.06)+.174*sin(a*2))))
     ix.push(0,k+1,(k+1)%9+1)
   }
   shape(pts,ix,scars[seed%scars.length])
 }
 function limb(path,r,tip,n=8,segments=0,wood=baseMat,paint=null){
   if(segments)path=new T.CatmullRomCurve3(path).getPoints(segments)
   const len=path.length,twist=range(-.62,.61)
   let u,old,points=[],ix=[],uv=[],l=0
   const surface=Array.from({length:n},()=>pick(bark))
   for(let i=0;i<len;i++){
     const d=path[min(len-1,i+1)].clone().sub(path[max(0,i-1)]).normalize()
     const t=i/(len-1),p=path[i],ring=[]
     if(!u)u=(abs(d.z)>.88?X:Z).clone()
     u.addScaledVector(d,-d.dot(u)).normalize()
     const v=d.clone().cross(u)
     const width=tip+(r-tip)*(1-t)**1.14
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
         if(r>.116&&rnd()<.64){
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
 function clear(p){
   const {x,y,z}=p
   if(tree==='south'){
     if(z<7.86||z>15.21||x>6.34||y<2.8)return false
     if(z<10.72&&y<3.59&&x>2.92)return false
     if(z<10.58&&y<3.25)return false
     return true
   }
   if(y>6.97 || (x< -9.95&&y>6.55&&z<3.7)||z<1.47||z>6.91||(z>3.23&&y<3.07))return false
   if(tree==='west'){
     if(x> -8.38&&y<5.66||x> -7.985||x< -13.45||y<3.95&&x> -10.3)return false
     if(x< -11.65&&z<2.99&&y<4.45)return false
   }else{
     if(x<5.18||x>10.46||x>7.01&&x<7.94&&z<3.17)return false
     if(x<6.67&&y<6.18-.36*(z-2.8))return false
     if(x<6.67&&z<3.03&&y<4.94)return false
     if(x>7.93&&z<2.25&&y<4.2)return false
     if(x>8.21&&y>3.91&&z<3.42&&x<9.19)return false
   }
   return true
 }
 // The main and secondary lobes have different folds. Only the lowest
 // overhanging shoots need the full toothed edge at walking distance.
 const fine=[[-.209,-.036],[-.414,-.074],[-.37,.037],[-.497,.064],[-.348,.192],[-.323,.308],[-.553,.34],[-.503,.419],[-.682,.562],[-.521,.565],[-.563,.612],[-.381,.572],[-.254,.51],[-.27,.711],[-.191,.659],[-.171,.849],[-.125,.798],[0,1.068]]
 const full=[[-.43,.008],[-.293,.271],[-.64,.52],[-.327,.517],[-.25,.481],[-.196,.77],[-.137,.743],[0,1.079]]
 const far=[[-.414,.05],[-.266,.294],[-.625,.53],[-.227,.491],[0,1.065]]
 function outline(h){
   const pts=h.concat(h.slice(0,-1).reverse().map(([x,z])=>[-x,z]))
   const ix=[1,0,2],uv=[.5,0,.5,.4]
   for(let j=0;j<pts.length;j++){
     const [a,b]=pts[j]
     ix.push(1,j+2,(j+3)%(pts.length+2))
     uv.push(.5+.714*a,.065+.864*b)
   }
   return {pts,ix,uv}
 }
 const sprig=[far,full,fine,[[-.428,.063],[-.598,.529],[-.213,.474],[0,1.059]]].map(outline)
 function leaf(p,a,length,tone,lift){
   const front=V(cos(a),range(-.91,.47)+lift,sin(a)).normalize()
   const side=V(-sin(a),range(-.78,.77),cos(a)).normalize()
   const fold=range(.071,.226),droop=range(.048,.205),skew=range(-.062,.062)
   const q=(u,w)=>p.clone().addScaledVector(side,(u+skew*w)*length).addScaledVector(front,w*length)
     .addScaledVector(Y,length*(fold*sin(2.87*w)-.341*u*u-droop*w*w))
   const detail=tree==='south'&&p.y<4.11&&p.z<10.46&&p.x>-.31?2:(p.y<4.22?1:0)
   const {pts,ix,uv}=sprig[p.y>5.05?3:detail]
   const verts=[p,q(0,.408).addScaledVector(Y,.042*length)]
   for(const [x,z] of pts)verts.push(q(x,z))
   const c=greens[min(10,max(0,tone+pick([-2,-1,-1,0,0,0,0,1,1,2])))]
   shape(verts,ix,c,foliage,uv)
 }
 function twig(a,b,r0,r1,c='#706047'){
   const d=b.clone().sub(a).normalize()
   const u=d.clone().cross(abs(d.y)>.87?X:Y).normalize()
   const pts=[]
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
     const d=range(.41,.92),e=range(-.56,.84)
     const end=p.clone().addScaledVector(ray(a),d*reach).addScaledVector(Y,e*h)
     if(!clear(end))continue
     const mid=p.clone().lerp(end,.5).add(V(range(-.082,.082),.092,range(-.083,.083)))
     limb([p,mid,end],.023,.006,5)
     for(let j=0;j<(i%4?4:3);j++){
       const base=j<2?mid.clone().lerp(end,.331*j):end
       const b=a+range(-1.55,1.55)
       const tip=base.clone().addScaledVector(ray(b),reach*range(.15,.55)).addScaledVector(Y,h*range(-.36,.41))
       if(!clear(tip))continue
       twig(base,tip,.009,.0036)
       const light=dye+floor(1.52*e+range(-.78,.98))
       for(let k=0;k<4;k++){
         const c=b+k*2.413+range(-.35,.35)
         const origin=base.clone().lerp(tip,.238*(k+1))
         const spur=origin.clone().addScaledVector(ray(c),range(.138,.321)).addScaledVector(Y,range(-.179,.269))
         if(!clear(spur))continue
         twig(origin,spur,.0046,.0014,'#786838')
         for(let q=0;q<6;q++){
           const twist=c+(q%2?1:-1)*range(.73,1.67)
           const start=origin.clone().lerp(spur,(q+1)/6)
           leaf(start,twist,range(.098,.186),light+(q>3?1:0),.11*e)
         }
       }
     }
   }
 }
 function bough(path,width,r,h,num,dye,extra=0){
   const points=path.map(p=>V(...p))
   if(tree==='east')for(const p of points)p.x+=.102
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
 enamel(6.65,1.319,2.901,1)
 enamel(-10.923,1.328,2.899,1)
 enamel(-.858,1.373,12.744,-1)
 for(const b of buffers.values())send(b)
}
