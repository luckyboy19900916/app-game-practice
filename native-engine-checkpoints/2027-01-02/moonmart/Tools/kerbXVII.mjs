// Eastbank quayside utilities. All dimensions in metres, +Y up.
// City.add consumes the already transformed vertices (custom=true) and assigns
// world-aligned UVs for paving. No changes to route, collision, or lighting.
export default function kerbXVII(T,add){
 const {cos,sin,PI:pi}=Math, tau=2*pi
 let state=525177
 const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
 const range=(a,b)=>a+(b-a)*rand(),pick=list=>list[Math.floor(list.length*rand())]
 const iron='#414549',rub='#837e74',coal='#131719',slot='#070a0e',wet='#25292e',rust='#5f493c',steel='#717879',brass='#ac8a5b'
 const dark=[coal,wet,'#252527','#26272b','#332f2b'],cast=['#565756','#474b4e','#52545a','#4e504e','#434849']
 const rim=['#7c7d7a','#626163','#696961','#696b6e']
 const batches=new Map()
 let part='edge',cx=0,cz=0
 function batch(col,m){
   const key=part+m+col
   if(!batches.has(key))batches.set(key,{p:[],ix:[],mat:m,col,area:part})
   return batches.get(key)
 }
 // Independent facets preserve the small cast-steel chamfers in direct light.
 function face(c,m,a,b,d,e){
   const h=batch(c,m),n=h.p.length/3
   h.p.push(...a,...b,...d);h.ix.push(n,n+1,n+2)
   if(e){h.p.push(...e);h.ix.push(n,n+2,n+3)}
 }
 function flush(){
   for(const {p,ix,col,mat,area} of batches.values()){
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals()
     add(g,{color:col},mat,'kerb'+area,true)
   }
   batches.clear()
 }
 const pt=(x,z,h)=>[cx+x,h,cz+z]
 const rot=(x,z,a)=>[x*cos(a)-z*sin(a),x*sin(a)+z*cos(a)]
 const polar=(a,r,h,x=0,z=0)=>pt(x+r*cos(a),z+r*sin(a),h)
 // Loops advance CCW in XZ. For a horizontal upper face use reverse winding.
 function skin(out,inside,c,m='metal'){
   for(let j=0;j<out.length;j++){
     const k=(j+1)%out.length
     face(c,m,out[j],inside[j],inside[k],out[k])
   }
 }
 function lid(path,c,m='metal'){
   const q=path.reduce((a,b)=>a.map((v,i)=>v+b[i]/path.length),[0,0,0])
   for(let i=0;i<path.length;i++)face(c,m,q,path[(i+1)%path.length],path[i])
 }
 function turn(x,z,profile,n=48,spin=0){
   let prev
   for(const [r,h,c,m='metal'] of profile){
     if(r===0){lid(prev,c,m);break}
     const next=Array.from({length:n},(_,j)=>polar(spin+tau*j/n,r,h,x,z))
     if(prev)skin(prev,next,c,m)
     prev=next
   }
 }
 function pad(x,z,w,d,bot,top,r,b,c,angle=0,bevel=rub,side=wet,m='metal',steps=2){
   const path=(inset,h)=>{
     const out=[]
     for(let j=0;j<4;j++){
       const u=(j===0||j===3?1:-1)*(w*.5-r),v=(j<2?1:-1)*(d*.5-r)
       for(let k=0;k<=steps;k++){
         const a=(j+k/steps)*pi/2
         const [dx,dz]=rot(u+(r-inset)*cos(a),v+(r-inset)*sin(a),angle)
         out.push(pt(x+dx,z+dz,h))
       }
     }
     return out
   }
   let edge=path(0,top-b)
   if(bot<top-b-.00001)skin(path(0,bot),edge,side,m)
   if(b>0){
     const next=path(b,top);skin(edge,next,bevel,m);edge=next
   }
   lid(edge,c,m)
 }
 function relief(a,b,w,h,c,m='metal',base=h-.0025){
   const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)
   pad((a[0]+b[0])*.5,(a[1]+b[1])*.5,l+w*.48,w,base,h,w*.31,Math.min(.0008,w*.23,(h-base)*.44),c,Math.atan2(dz,dx),c,iron,m,1)
 }
 // A fanned chord of darker aggregate around the seat of each frame.
 function grit(x,z,h,r,c,m='plastic'){
   const a=range(0,tau),q=[0,1.65,3.3,4.9].map((s,i)=>polar(a+s,i%2?r*range(.33,.71):r,h,x,z))
   face(c,m,q[0],q[3],q[2],q[1])
 }
 // Small locking heads, sunk in a washer with a hex socket and an oxide ring.
 function bolt(x,z,h,r=.013){
   turn(x,z,[[r*1.36,h-.001],[r*1.27,h+.0005,coal,'plastic'],[r*1.07,h+.0009,rust],[r*.95,h+.0009,steel],[r*.89,h+.0003,iron],[0,0,coal,'plastic']],16)
   turn(x,z,[[r*.798,h],[r*.798,h+.0025,iron],[r*.66,h+.0037,rub],[r*.34,h+.0037,steel],[r*.31,h+.002,iron],[0,0,coal,'plastic']],6,rand()*tau)
 }
 // A tapered sill section. Each chip is cut out of the silhouette using
 // independent break points on the top, nose and vertical face.
 const joint='#343133',chips=['#737474','#797975','#6a7074','#777876','#71767a','#686c6b']
 const burn=['#404143','#3a3c3c','#5b5752','#636364'],stone='#91959a'
 const surveyHeight=new Map()
 function block(i){
   cx=.994*i;cz=3.017
   const left=-.4925,right=.4925,H=.0195+range(-.002,.0015),tilt=range(-.002,.002)
   const events=[],nodes=[left,left+.0034,left+.009,right-.009,right-.0034,right]
   const n=i===2?4:1+Math.floor(rand()*(Math.abs(i)<7?4:2))
   for(let j=0;j<n;j++){
     const x=-.47+.94*(j+range(.25,.75))/n
     const size=rand()<.19||i===2&&j===1?range(.014,.024):range(.003,.012)
     const half=size*range(1.34,2.33)
     const a=x-half,b=x+half
     events.push([a,x,b,size])
     nodes.push(a,x-.37*half,x+.11*half,x+.53*half,b)
   }
   const rise=x=>H+tilt*x
   surveyHeight.set(i,rise(.406))
   const cuts=nodes.sort((a,b)=>a-b).map(x=>{
     const near=Math.min(x-left,right-x),end=near<.008?1-near/.008:0
     const chip=events.find(([a,t,b])=>x>a&&x<b)
     const raw=chip?chip[3]*(1-Math.abs(x-chip[1])/(chip[2]-chip[1]))**.65:0
     const f=raw*range(.70,1.18),dy=raw*range(.44,.81)
     const h=rise(x)-end*.0055,back=-.0765+end*.005,z=.0765-.005*end
     const lip=z-.014-f
     const yz=[[h-.052,back],[h-.006,back],[h-.0016,back+.002],[h,back+.006],[h,lip],[h-.0017-dy*.31,lip+.006+f*.28],[h-.006-dy*.74,z-.003-f*.19],[h-.012-dy,z-f*.065],[h-.036+range(-.002,.002),z],[h-.064,z-.001]]
     return {f,q:yz.map(([y,u],k)=>{
       const dx=k<5||k>7?0:f*.133*sin(k*1.84+x*178)
       return pt(x+dx,u,y+tilt*dx)
     })}
   })
   for(let j=1;j<cuts.length;j++){
     const a=cuts[j-1],b=cuts[j]
     for(let k=0;k<a.q.length-1;k++){
       const bad=(a.f+b.f)>.004&&k>=4&&k<=6
       const c=bad?pick(chips):k===8?pick(dark):stone
       const m=c===stone?'paving':'plastic'
       const A=a.q[k],B=a.q[k+1],C=b.q[k+1],D=b.q[k]
       if(bad){
         // Most fractured facets retain the concrete grain. Pale exposed
         // aggregate on a few of the fresh breaks is a different material.
         const speck=rand()>.75
         const tone=speck?pick(chips):c
         face(stone,'paving',A,B,C)
         if(speck&&k===5)face(tone,m,A,C,D)
         else face(stone,'paving',A,C,D)
       }else face(c,m,A,B,C,D)
     }
   }
   // End cheeks and recessed expansion joint, with a gritty top edge.
   for(const [j,s] of [[0,1],[cuts.length-1,-1]]){
     const p=cuts[j].q
     for(let k=1;k<p.length-1;k++)face(joint,'plastic',p[0],p[k+(s===1?1:0)],p[k+(s===1?0:1)])
   }
   if(i<14)pad(.497,0,.010,.143,-.035,H-.008,.001,0,'#373833',0,iron,joint,'plastic',1)
   for(let k=0;k<(Math.abs(i)<6?76:22);k++){
     const x=k%3===0?pick([-1,1])*range(.461,.48):range(-.476,.476)
     const z=range(-.063,.055)
     if(z>.023&&events.some(([a,t,b])=>x>a-.004&&x<b+.004))continue
     grit(x,z,rise(x)+.00029,range(.0009,.0036),pick(k%4?burn:chips))
   }
   // Dark wet silt follows the underside without covering the paving surface.
   // The breaks and trapped aggregate differ from stone to stone.
   let toe=[left,-.0147]
   for(let j=1;j<=19;j++){
     const next=[left+.985*j/19,range(-.0164,-.0138)]
     const u=toe[0],v=next[0]
     face(pick(dark),'plastic',pt(u,.083,-.018),pt(v,.083,-.018),pt(v,.0766,next[1]),pt(u,.0766,toe[1]))
     const r=range(.001,.0035)
     grit(range(u,v),range(.080,.095),-.0171,r,pick(burn))
     toe=next
   }
   // A few forked hairlines. Keep the common surface between the scores.
   if(i%3===1||i===0||i===-2||i===2){
     let x=range(-.334,.318)
     const edge=events.find(([a,t,b])=>x>a&&x<b)
     if(edge)x=edge[2]+.017
     let a=[x,.060]
     function scratch(p,q,w,c){
       const y=u=>rise(u)+.00037
       face(c,'plastic',pt(p[0]-w,p[1],y(p[0]-w)),pt(p[0]+w,p[1],y(p[0]+w)),pt(q[0]+w*.8,q[1],y(q[0]+w*.8)),pt(q[0]-w*.8,q[1],y(q[0]-w*.8)))
     }
     for(let t=0;t<10;t++){
       const b=[a[0]+range(-.008,.012),a[1]-.012]
       scratch(a,b,.0011-t*.000057,pick([joint,'#343639']))
       if(t===3||t===6){
         let p=a
         for(let k=0;k<4;k++){
           const q=[p[0]+(t===3?1:-1)*range(.003,.012),p[1]-range(.001,.009)]
           scratch(p,q,.00051,'#484848');p=q
         }
       }
       a=b
     }
   }
 }
 for(let i=-14;i<=14;i++)block(i)
 // Flush survey pins on the ends of selected stones. The recessed cross,
 // central punch and dark washer are cut separately from the brass lip.
 for(const i of [-11,-6,-1,1,4,7,10]){
   const x=.406,z=-.014
   cx=.994*i;cz=3.017
   const top=surveyHeight.get(i)
   turn(x,z,[[.021,top-.004],[.021,top+.00019,coal],[.0175,top+.00021,coal],[.0165,top+.0018,brass],[.0141,top+.0023,'#836849'],[.0137,top+.0015,rust],[0,0,'#b8935a']],24)
   for(const t of [0,pi/2])pad(x,z,.022,.0017,top+.0013,top+.0019+t*.00009,.00054,.00018,wet,t,rust,coal,'plastic',1)
   turn(x,z,[[.0026,top+.00217],[0,0,coal,'plastic']],10)
 }
 flush()

 // Thin cast-in foundry marks. All lettering is made from geometry.
 const glyphs={
   D:'00 04 24 33 31 20 00',0:'10 20 31 33 24 14 03 01 10',4:'20 03 33 /20 24',
   E:'30 00 04 34 /02 22',B:'00 04 24 33 22 02 /00 20 31 22',
   1:'01 10 14 /04 24',7:'00 30 14','-':'02 32'
 }
 function mark(text,x,z,h,H,c){
   const s=H/4
   for(let j=0;j<text.length;j++){
     const left=x+(j-(text.length-1)*.5)*5*s-1.5*s
     for(const path of glyphs[text[j]].split('/')){
       let a
       for(const pair of path.trim().split(' ')){
         const b=[left+s*Number(pair[0]),z+s*(Number(pair[1])-2)]
         if(a)relief(a,b,s*.77,h,c,'metal',h-Math.min(.0015,.32*s))
         a=b
       }
     }
   }
 }
 function drain(x){
   cx=x;cz=3.277
   // Splayed bedding against the asphalt. Leave 3 mm clearance at the
   // nearest enamel shoulder stud, which sits outside the taper.
   const corners=(u,v,r,h)=>{
     const p=[]
     for(let j=0;j<4;j++)for(let k=0;k<=4;k++){
       const a=(j+k/4)*pi/2
       p.push(pt((j===0||j===3?1:-1)*u+r*cos(a),(j<2?1:-1)*v+r*sin(a),h))
     }
     return p
   }
   skin(corners(.337,.136,.034,-.0185),corners(.337,.136,.018,-.0078),'#403e39','plastic')
   for(const s of [-1,1])for(let j=0;j<53;j++){
     const z=range(.156,.166)
     grit(range(-.334,.334),s*z,-.0072-(z-.154)*.664,range(.001,.003),pick([iron,rust,wet]))
   }
   // Oxidised bedding lip, dark well and four forged perimeter rails.
   pad(0,0,.716,.310,-.022,-.0165,.019,.003,slot,0,rust,wet,'plastic',4)
   for(const s of [-1,1]){
     const colour=pick(cast)
     pad(0,s*.142,.712,.024,-.017,.002,.007,.0028,colour,0,pick(rim),rust)
     pad(0,s*.122,.606,.016,-.0167,.001,.004,.002,colour,0,steel,coal)
     pad(.3295*s,0,.053,.259,-.017,.002,.009,.0032,colour,0,pick(rim),rust)
     pad(.296*s,0,.012,.228,-.0167,.001,.004,.002,colour,0,steel,coal)
     for(const j of [-1,1])bolt(.33*s,.098*j,.002,.012)
     // T-shaped key slots and raised chevrons on the two end plates.
     pad(.329*s,0,.012,.055,.0019,.0028,.003,.0006,slot,0,iron,coal,'plastic',3)
     pad(.329*s,.023*s,.023,.011,.002,.003,.002,.0005,slot,0,iron,coal,'plastic')
     for(const j of [-1,1])for(let n=0;n<3;n++){
       const z=j*(.041+.013*n)
       relief([s*.316,z-.003],[s*.342,z+.004],.003,.0035,rub,'metal',.0019)
     }
     // The steel collar shows the adjacent stone's dark oxide and sand.
     for(let k=0;k<45;k++){
       const u=range(-.346,.346)
       grit(u,.142*s,.00235,range(.001,.004),pick([iron,rust,wet]))
     }
   }
   // Elliptical-ended slots run across the direction of travel. A lower tie
   // and support stringers can be seen through the gaps at oblique angles.
   for(const s of [-1,1]){
     pad(0,.067*s,.584,.009,-.0166,-.0098,.002,.001,wet,0,rust,coal)
     pad(0,.027*s,.583,.006,-.0166,-.012,.002,.001,iron,0,wet,coal)
   }
   pad(0,0,.583,.022,-.0166,-.0011,.004,.0018,iron,0,rub,coal)
   for(let j=-7;j<=7;j++){
     const u=j*.0362
     pad(u,0,.016,.230,-.0168,.001,.005,.0027,pick(cast),0,pick(rim),wet,'metal',2)
     for(const s of [-1,1]){
       // Cast fillets at both ends thicken the bar where it meets the rail.
       pad(u,s*.107,.022,.014,-.011,.0001,.004,.0015,iron,0,rub,wet)
       for(const t of [-1,1]){
         const v=(.058+.021*t)*s
         relief([u-.004,v-.002],[u+.004,v+.002],.0033,.0022,pick(rim),'metal',.0008)
       }
     }
   }
   for(const t of [-1,1]){
     // Rib spacing at edge is narrower on the mould.
     pad(.278*t,0,.010,.229,-.0163,.001,.004,.0018,iron,0,rub,wet)
     for(let j=0;j<4;j++){
       const u=(.162+.035*j)*t
       pad(u,.142,.027,.004,.0017,.003,.0013,.0005,steel,0,rub,iron)
       pad(u,-.142,.027,.004,.0017,.003,.0013,.0005,steel,0,rub,iron)
     }
   }
   mark('D400',0,.142,.0036,.014,rub)
   mark('EB-17',0,-.142,.0036,.014,steel)
   // Isolated pinpricks of oxide in the non-polished regions.
   for(let j=-7;j<=7;j++){
     const x=j*.0362
     for(let k=0;k<6;k++)grit(x+range(-.003,.003),range(-.097,.097),.00121,range(.0004,.0021),pick([rust,wet,iron]))
   }
 }
 part='drain'
 for(const x of [-4.894,1.87,4.316]){drain(x);flush()}
 // Eastbank rainwater access cover, set over the old flat plate. The backing
 // clears the old highest lug (-7.2 mm). Keep the centre of the casting low.
 function cover(){
   part='lid';cx=3.325;cz=4.123
   turn(0,0,[
      [.409,-.020],[.403,-.014,'#353437','plastic'],[.383,-.010,'#443f3c','plastic'],
      [.376,-.007,wet],[.371,-.0032,steel],[.359,-.0032,iron],
      [.356,-.0045,rub],[.354,-.0066,coal],[.349,-.0066,slot,'plastic'],
      [.347,-.0031,steel],[.343,-.0015,iron],[.339,-.0015,rub],
      [.336,-.0039,iron],[.295,-.0039,'#454648'],[.293,-.002,steel],
      [.289,-.002,iron],[.285,-.0052,wet],[.173,-.0052,'#303537'],
      [.170,-.002,steel],[.166,-.002,iron],[.163,-.0046,wet],
      [.156,-.0046,'#5f5244'],[.154,-.0021,brass],[.150,-.0021,'#8f795a'],
      [.147,-.0046,rust],[0,0,'#33383a']
   ],112)
   // Outer weather ring and the six paired lug pockets.
   for(let i=0;i<180;i++){
     const a=rand()*tau,r=range(.379,.399)
     grit(r*cos(a),r*sin(a),-.0098-(r-.383)*.20,range(.0017,.005),pick(burn))
   }
   for(let j=0;j<12;j++){
     const a=tau*j/12
     const [x,z]=rot(.316,0,a)
     if(j%2===0)bolt(x,z,-.0039,.0128)
     else {
       pad(x,z,.020,.045,-.004,-.0023,.007,.0008,coal,a,iron,wet,'plastic')
       pad(x,z,.012,.036,-.0024,-.0017,.005,.0003,slot,a,wet,coal,'plastic')
     }
     for(let t=0;t<6;t++){
       const b=a+.108+t*.0615
       const [u,v]=rot(.316,0,b)
       pad(u,v,.026,.009,-.004,-.0011,.0034,.001, t%2?iron:pick(cast),b+.16,pick(rim),wet,'metal',1)
     }
   }
   // Three courses of staggered anti-slip cleats. Their chamfers catch
   // headlamps and their alternating pitch leads away from the medallion.
   for(const [r,N,dir] of [[.193,28,1],[.231,34,-1],[.267,40,1]]){
     for(let j=0;j<N;j++){
       const a=tau*(j+.5)/N
       const [u,v]=rot(r,0,a)
       if(Math.abs(v)<.069&&r<.264)continue
       pad(u,v,.032,.017,-.00535,-.0001,.005,.0022,pick(cast),a+dir*.59,pick(rim),iron,'metal',2)
     }
   }
   for(const s of [-1,1]){
     const x=.211*s
     pad(x,0,.059,.116,-.0053,-.0014,.013,.0026,iron,0,rub,wet,'metal',4)
     pad(x,0,.036,.086,-.0015,-.00075,.012,.0005,coal,0,wet,iron,'plastic',4)
     pad(x,0,.025,.074,-.0008,-.00042,.008,.00035,slot,0,wet,coal,'plastic',4)
     pad(x,0,.041,.015,-.001,.0016,.004,.0012,steel,0,rub,iron)
     for(let j=0;j<8;j++){
       const a=s*.58+j*.268
       const p=rot(.365,0,a)
       grit(...p,-.0029,.004,rust)
     }
   }
   // Scuffed points of bare metal and irregular oxidation in the low areas.
   for(let i=0;i<290;i++){
     const a=rand()*tau,r=range(.182,.277)
     grit(r*cos(a),r*sin(a),-.00499,range(.00085,.0038),pick([rust,'#353233','#4a423b','#464543']),i%6?'plastic':'metal')
   }
   for(let k=0;k<12;k++){
     const a=tau*(k+.187)/12,r=.365
     for(let j=0;j<14;j++){
       const t=a+range(-.087,.064),u=r+range(-.003,.003)
       grit(u*cos(t),u*sin(t),-.00295,range(.00045,.0029),pick([rust,'#5c5346',iron,wet]))
     }
   }
   // Moon bridge above the river. The lower half reads 雨水 in raised strokes.
   turn(0,-.078,[[.038,-.0048],[.038,-.001,rust],[.035,.0009,brass],[0,0,'#866d4d']],48)
   const wave=(y,w,amp)=>Array.from({length:49},(_,j)=>{
     const x=w*(j-24)/24
     return [x,y+amp*cos(x*74)]
   })
   function castStroke(p,q,width,c,h){
     const dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz)
     pad((p[0]+q[0])/2,(p[1]+q[1])/2,l+width*.33,width,-.0048,h,.32*width,.00115,c,Math.atan2(dz,dx),rub,iron,'metal',1)
   }
   for(let j=0;j<2;j++){
     const path=wave(-.021+j*.016,.123-j*.008,.0048)
     // The wavy stroke has a continuous bevel, so there are no overlapping
     // end caps or thin light leaks between the individual cast segments.
     const side=(v,h)=>path.map(([x,z])=>pt(x,z+v,h))
     const row=(d,h)=>[...side(-d,h),...side(d,h).reverse()]
     const foot=row(.004,-.0048),neck=row(.004,-.0006),top=row(.0028,.00045)
     skin(foot,neck,iron);skin(neck,top,rub)
     for(let k=0;k<path.length-1;k++)face('#7d7c70','metal',top[k],top.at(-1-k),top.at(-2-k),top[k+1])
   }
   for(let s of [-1,1]){
     castStroke([.037*s,-.036],[.087*s,-.068],.0085,rub,.0009)
     castStroke([.087*s,-.068],[.111*s,-.044],.0085,rub,.001)
   }
   const glyph=[
     [[-89,19],[-14,19]],[[-82,99],[-82,41],[-20,41],[-20,98],[-31,95]],[[-51,21],[-51,96]],
     [[-72,53],[-62,61]],[[-72,73],[-62,81]],[[-42,53],[-32,61]],[[-42,73],[-32,81]],
     [[48,14],[48,98],[35,94]],[[12,43],[35,43],[28,64],[10,85]],[[49,37],[61,65],[84,85]],[[58,56],[80,33]]
   ]
   for(const path of glyph)for(let k=1;k<path.length;k++){
     const scaled=i=>path[i].map(v=>v*.00094)
     castStroke(scaled(k-1),scaled(k),.0084,'#9d896b',.0008+(k%4)*.0001)
   }
   flush()
 }
 cover()
}


