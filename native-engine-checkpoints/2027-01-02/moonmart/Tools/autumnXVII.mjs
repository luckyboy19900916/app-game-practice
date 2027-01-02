// Rain washed the lightest leaves into the kerb. Distances are metres.
// The lobes and veins share sample positions so even the creased edges meet.
export default function autumnXVII(T,add){
 const {sin,cos,PI,abs,max,min,floor,hypot}=Math
 let seed=903573
 const rnd=()=> (seed=seed*48271%2147483647)/2147483647
 const pick=a=>a[floor(rnd()*a.length)],range=(a,b)=>a+(b-a)*rnd()
 const v=(...p)=>new T.Vector3(...p),C=c=>new T.Color(c)
 const base='autumnXVII'
 // Weld the twelve vertices once for the many millimetre-scale beads.
 const bead=new T.BufferGeometry()
 {
  const xyz=new T.IcosahedronGeometry(.5,0).attributes.position
  const positions=[],map=new Map(),tri=[]
  for(let i=0;i<xyz.count;i++){
   const p=v().fromBufferAttribute(xyz,i).toArray(),key=p.join(',')
   if(!map.has(key)){map.set(key,positions.length/3);positions.push(...p)}
   tri.push(map.get(key))
  }
  bead.setAttribute('position',new T.Float32BufferAttribute(positions,3));bead.setIndex(tri);bead.computeVertexNormals()
 }
 const bits=(p,w,h,d,c,m='fruit',a=0)=>add(bead,{p:p.toArray(),s:[w,h,d],color:c,r:[0,a,0]},m,base)
 function panel(points,index,tint,mat='fruit',reverse=false){
  if(!index.length)return
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points.flatMap(p=>p.toArray()),3))
  g.setIndex(index);g.computeVertexNormals()
  add(g,{color:tint},mat,base,true)
  if(reverse){
   const b=g.clone()
   b.setIndex(index.slice().reverse());b.computeVertexNormals()
   add(b,{color:C(tint).multiplyScalar(.68)},'plastic',base,true)
  }
 }
 function band(points,width,tint,mat='paint',end=.42,lift=.00052){
  const vs=[],ix=[]
  for(let i=0;i<points.length;i++){
   const p=points[i].clone();p.y+=lift
   const d=points[min(i+1,points.length-1)].clone().sub(points[max(0,i-1)])
   const side=v(-d.z,0,d.x).normalize().multiplyScalar(width*.5*(1+(end-1)*i/(points.length-1)))
   vs.push(p.clone().sub(side),p.add(side))
   const j=i*2
   if(i)ix.push(j-2,j-1,j,j,j-1,j+1)
  }
  panel(vs,ix,tint,mat)
 }
 const amber=['#f4ae22','#eec143','#e69718','#c17915','#ccb545','#efba2d','#f8c457','#c99b31']
 const scarlet=['#ce351b','#a8261d','#ec6121','#d44514','#a43d20','#d9671f','#c93326']
 const occupied=[]
 function fallen(x,y,z,r,rot,fan=true){
  if(occupied.some(([a,b,s])=>hypot(a-x,b-z)<(r+s)*.68))return
  occupied.push([x,z,r])
  const tone=pick(fan?amber:scarlet),vein=C(tone).lerp(C(fan?'#fffba6':'#ffb453'),.43)
  const span=fan?range(.96,1.3):range(1.68,1.94)
  const length=range(1.,1.24),curve=range(.026,.181),tilt=range(-.056,.056),phase=6*rnd()
  const cs=cos(rot),sn=sin(rot)
  function at(u,w){
   const curl=curve*(u*u+.42*w*w)+.046*sin(10*u+phase)*w+.057*sin(w*6+phase)*u+.068*abs(u)+tilt*u
   return v(x+(u*cs+w*sn)*r,curl*r,z+(u*sn-w*cs)*r)
  }
  const count=fan?32:50,columns=[]
  const torn=rnd()<.23?floor(range(3,count-3)):-3
  const uneven=range(-.11,.11)
  for(let i=0;i<=count;i++){
   const a=span*(i*2/count-1)
   let extent
   if(fan){
    // Notched ginkgo fan, two gently rippled halves and a sinuous lip.
    extent=1.-.39*(a/span)**4-.31*Math.exp(-a*a*101)+.024*sin(i*1.26+phase)+range(-.047,.044)
   }else{
    // Five unequal palmate lobes with backward-facing secondary teeth.
    const lobe=min(4,floor(i/10)),k=i-lobe*10
    const profile=[.37,.58,.49,.78,.717,1.,.71,.79,.5,.56,.37]
    extent=profile[k]*[.64,.88,1.13,.88,.64][lobe]*range(.96,1.04)
   }
   extent*=1.+uneven*a
   if(torn===i)extent*=.79
   const u=sin(a)*extent,w=cos(a)*extent*length
   const col=[at(0,0)]
   for(const f of [.32,.65,.89,1.])col.push(at(u*f,w*f))
   columns.push(col)
  }
  const stem=[at(.043,-.63),at(-.007,-.39),at(-.012,-.17),columns[0][0]]
  const lowest=min(...columns.flat().map(p=>p.y),...stem.map(p=>p.y))
  for(const p of [...columns.flat(),...stem.slice(0,3)])p.y+=y+.00091-lowest
  // Different tissue colours across the fan. Preserve individual pleats while
  // allowing shared normals within a panel. Single-sided faces wind upward.
  for(let row=0;row<4;row++){
   const pts=[],ix=[]
   if(!row)pts.push(columns[0][0])
   for(let i=0;i<=count;i++){
    if(!row){
     pts.push(columns[i][1])
     if(i)ix.push(0,i+1,i)
    }else{
     const j=2*i
     pts.push(columns[i][row],columns[i][row+1])
     if(i)ix.push(j-2,j,j-1,j,j+1,j-1)
    }
   }
   const tint=C(tone).multiplyScalar([.69,.96,1.07,.82][row])
   panel(pts,ix,tint)
  }
  band(stem,r*.046,'#975428','fruit',.78,.00016)
  for(let i=fan?2:5;i<count;i+=fan?4:10){
   if(r<.027&&i%8===2)continue
   const ray=columns[i]
   band(ray,r*(fan?.018:.025),vein,'paint',.38)
   if(r>=.036)for(const s of [-1,1]){
    const m=columns[i+(fan?1:3)*s]
    band([ray[fan?2:1],m[fan?3:2],m[fan?4:3]],r*.012,vein,'paint',.41)
   }
  }
  // Water beads pool near a valley; small oxidised flecks sit on the lip.
  if(r>.043&&rnd()<.61){
   const p=pick(columns)[2].clone(),size=range(.0024,.005)
   p.y+=.00083;bits(p,size,.00166,size*1.04,'#98abb2','metal')
  }
  if(rnd()<.47){
   const p=pick(columns)[3].clone();p.y+=.0003
   bits(p,.004,.00073,.0026,'#763718')
  }
 }
 const drains=[-4.894,1.87,4.316]
 const clear=x=>drains.every(a=>abs(x-a)>.62)
 // Loosely pooled in the lee of each drain. No geometry over the grating.
 for(const [x,n,w] of [[-6.48,5,.42],[-4.04,7,.34],[-2.58,4,.56],[-.62,4,.25],[.87,7,.35],[2.86,9,.42],[3.58,5,.21],[5.38,5,.31],[7.4,3,.42]]){
  for(let i=0;i<n;i++){
   const xx=x+range(-w,w),r=range(.016,.022)
   if(!clear(xx))continue
   if(i%4===0)fallen(xx,-.018,3.437,range(.019,.027),PI*2*rnd(),rnd()<.6)
   else if(i%4===2)fallen(xx,.02,3.021,range(.031,.046),PI*2*rnd(),rnd()<.61)
   else fallen(xx,-.018,3.125+sin(xx*11)*.002,r,PI*2*rnd(),rnd()<.6)
  }
 }
 // Entrance, both sides of tactile strip and kerb lip.
 for(const [x,z,n,reach] of [[-5.65,1.74,5,.48],[-3.57,1.55,4,.27],[-2.07,2.12,3,.11],[-.92,1.18,2,.073],[.47,1.84,2,.08],[1.87,1.55,4,.33],[2.98,1.23,4,.2],[4.86,1.76,6,.43],[5.86,.67,5,.43],[6.28,2.04,3,.16]]){
  for(let i=0;i<n;i++)fallen(x+range(-reach,reach),-.001,z+range(-reach,reach),range(.034,.064),rnd()*PI*2,rnd()<.61)
 }
 for(const x of [-4.27,-3.41,-3.13,-.87,.61,1.56,2.95,3.13,3.75,4.3,5.98])
  fallen(x,-.001,2.64,range(.031,.052),PI*rnd(),rnd()<.6)
 for(const x of [-5.68,-4.1,-2.14,.13,1.06,2.71,3.53,5.63])
  fallen(x,.02,3.019,range(.03,.044),rnd()*PI*2,rnd()<.48)
 // Scarce leaves on unpainted asphalt, and a few on the raised white bars.
 for(const [x,z] of [[-3.87,4.35],[-2.73,5.1],[-1.11,4.18],[-.48,6.8],[-.045,3.83],[2.94,3.71],[3.09,3.85],[3.42,5.68],[4.35,6.7],[3.25,7.68],[3.76,8.37],[2.88,9.88],[3.49,10.06],[2.87,11.27],[1.61,11.35],[-1.15,8.08]])fallen(x,-.018,z,range(.035,.061),PI*2*rnd(),rnd()<.56)
 for(const [x,i] of [[.67,0],[1.926,1],[1.11,4],[2.14,8],[.87,11],[1.67,13]])fallen(x,-.005,3.77+i*.562,range(.039,.054),PI*2*rnd(),i!==1&&i!==8)

 // The gust left a handful of broader leaves beyond the moving water.
 for(const [x,z] of [[-4.04,3.78],[-3.92,3.88],[-1.84,3.75],[-.31,3.88],[.31,4.038],[1.9,4.049],[2.78,3.69],[3.65,3.82],[3.72,3.71],[5.04,3.77],[5.12,3.91]])fallen(x,-.018,z,range(.041,.068),PI*2*rnd(),rnd()<.63)
 function stick(a,b,diameter,tint){
  const d=b.clone().sub(a)
  const g=new T.CylinderGeometry(diameter*.34,diameter*.5,d.length(),6)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(v(0,1,0),d.normalize()))
  const p=a.clone().lerp(b,.5);g.translate(p.x,p.y,p.z)
  add(g,{color:tint},'plastic',base,true)
 }
 function twig(x,y,z,length,t,depth){
  const bark=pick(['#70402a','#8b5a38','#5d3728'])
  const p=v(x,y+.003,z)
  for(let i=0;i<5;i++){
   const q=p.clone().add(v(cos(t)*length*.2,0,sin(t)*length*.2))
   q.y=y+.002+sin(PI*(i+1)/5)*range(.001,.008)
   stick(p,q,.006-i*.00073,bark)
   if(i===1||i===3){
    const b=t+(i===1?1:-1)*.62,s=length*range(.17,.28)
    const bud=q.clone().add(v(cos(b)*s,range(.002,.013),sin(b)*s*depth))
    stick(q,bud,.0027,bark)
    bits(bud,.0047,.0039,.0055,'#ac6942')
   }
   t+=range(-.32,.32);p.copy(q)
  }
 }
 twig(-3.21,-.001,2.122,.23,.3,1)
 twig(2.61,.02,3.007,.212,-.045,.4)
 twig(-.39,-.018,3.813,.207,.48,1)
 twig(3.24,-.018,3.802,.33,.18,1)
 twig(1.832,-.005,4.33,.145,.2,1)
 twig(4.59,-.001,1.927,.192,-.22,1)

 // Sedges and tiny creeping herbs at the bases of corner posts and along
 // the joints between slabs. Keep the entry mat and tactile paving clear.
 function tuft(x,y,z,s){
  const m=['#334524','#52611e','#4a5925','#708035','#7e7f38']
  // A plantain rosette growing between cracked paving slabs.
  for(let j=0;j<9;j++){
   const a=2.399*j+.818,k=s*(.81+.23*cos(j))
   const local=(u,w,h)=>v(x+k*(u*cos(a)-w*sin(a)),y+k*h,z+k*(u*sin(a)+w*cos(a)))
   const pts=[local(0,0,-.002),local(.019,-.008,.028),local(.021,0,.032),local(.019,.008,.028),
    local(.044,-.014,.034),local(.045,0,.041),local(.044,.014,.034),local(.068,0,.023+.015*sin(j))]
   panel(pts,[0,2,1,0,3,2,1,2,5,1,5,4,2,3,6,2,6,5,4,5,7,5,6,7],
    ['#426342','#558536','#70812f'][j%3],'fruit',true)
   band([pts[2],pts[5],pts[7]],.00186*s,'#9b9f43','paint',.13,.00039)
  }
  for(let j=0;j<13;j++){
   const a=j*2.4+rnd()*.38,dir=v(cos(a),0,sin(a)),side=v(-sin(a),0,cos(a))
   const bottom=v(x,y-.005,z).addScaledVector(dir,s*rnd()*.018)
   const reach=range(.026,.085)*s,h=range(.037,.123)*s,b=s*range(.002,.005)
   const mid=bottom.clone().addScaledVector(dir,reach*.38);mid.y+=h*.72
   const top=bottom.clone().addScaledVector(dir,reach);top.y+=h
   const pts=[bottom.clone().addScaledVector(side,-b),bottom.clone().addScaledVector(side,b),
    mid.clone().addScaledVector(side,-b*.76),mid.clone().addScaledVector(side,b*.76),top]
   panel(pts,[0,1,2,2,1,3,2,3,4],pick(m),'fruit',true)
   if(j%4===0){
    const end=top.clone().addScaledVector(dir,.012*s);end.y+=.016*s
    stick(top,end,.0016*s,'#8d783e')
    bits(end,.005*s,.009*s,.005*s,'#aa9041')
   }
  }
 }
 for(const [x,z,r] of [[-5.641,.203,1.17],[-5.78,.212,.64],[5.567,.185,.65],[5.93,.259,.94],[6.237,.105,1.15],[-3.455,.175,.53],[-2.482,.145,.49],[-6.415,.984,.47],[6.403,1.978,.42],[-4.444,2.885,.33],[4.441,2.885,.35],[-2.468,2.879,.37],[3.461,2.884,.25]]){
  tuft(x,-.001,z,r)
  for(let j=0;j<12;j++){
   const p=v(x+range(-.087,.087)*r,0,z+range(-.026,.026)*r)
   bits(p,r*range(.009,.036),.006*r,r*range(.01,.025),pick(['#4f542d','#526228','#343d26']),'plastic',360*rnd())
  }
 }
 // A trail of windborne grit, seeds and torn flower petals beside the shop.
 for(const [x,z,r] of [[-4.18,2.835,.25],[-3.14,2.138,.16],[.89,2.106,.083],[2.103,1.586,.223],[2.752,2.065,.161],[4.03,2.741,.134],[5.94,1.76,.149]]){
  for(let i=0;i<13;i++){
   const p=v(x+range(-r,r),.0003,z+range(-.044,.044))
   const stone=pick(['#41434c','#4a4040','#736044','#614738','#917760'])
   bits(p,range(.004,.019),range(.002,.006),range(.004,.013),stone,'plastic',360*rnd())
  }
 }
 for(let i=0;i<16;i++){
  const p=v(range(1.965,3.028),.00088,range(1.401,2.21)),a=rnd()*PI*2
  const b=v(cos(a),0,sin(a)),c=v(-sin(a),0,cos(a))
  const petal=(x,h,z)=>p.clone().addScaledVector(b,x).addScaledVector(c,z).add(v(0,h,0))
  panel([p,petal(.014,.001,-.006),petal(.022,.004,-.004),petal(.021,.003,.004),petal(.013,.001,.006)],
   [0,4,1,4,3,1,1,3,2],pick(['#f6897d','#e3607c','#f8cc32','#edcb8b']))
 }
 // The wind dropped the leaf fans intact where the gravel slowed the water.
 // A longitudinal scatter follows the edge, without filling the boat channel.
 for(const [x,z,angle] of [[-.43,3.981,.17],[.977,4.609,1.13],[2.678,3.934,-.76],[3.225,3.697,2.13],[4.31,7.89,-.33],[-2.94,3.952,.97]]){
  for(let i=0;i<4;i++){
   const xx=x+.071*(i-1.5)+range(-.016,.016),zz=z+range(-.039,.039)
   if(xx>.065&&xx<2.56)continue
   fallen(xx,-.018,zz,range(.039,.064),angle+range(-.85,.85),i!==2)
  }
 }
 for(const [x,z,angle] of [[.67,3.8,-1.1],[2.018,4.34,.7],[.93,7.134,2.23],[1.56,9.921,.44]]){
  fallen(x-.106,-.005,z,.058,angle,false)
  fallen(x+.089,-.005,z+.023,.052,angle+.81,true)
 }
 for(const [x,z,angle] of [[-3.9,2.108,.65],[1.86,2.128,1.33],[3.761,1.693,-1.2],[4.34,2.118,.85],[-.218,1.397,-.8]]){
  for(let i=0;i<4;i++)fallen(x+.064*i,-.001,z+range(-.046,.064),range(.048,.069),angle+.72*i,i%3!==0)
 }
 // Crumpled thermal receipt at the crossing, darkened where the paper is
 // saturated. Its ink follows the warped sheet rather than hovering on top.
 {
  const cx=.648,cz=2.151,angle=-.512
  function paper(x,t,dy=0){
   const z=t*.173-.086
   const h=.00039+.021*abs(x)+.0014*(1+sin(t*10.62+x*27))+.016*max(0,(t-.82)/.18)**2*(.56+x*9)
   return v(cx+cos(angle)*x+sin(angle)*z,h+dy,cz+cos(angle)*z-sin(angle)*x)
  }
  function ink(x0,x1,a,b,tint,dy=.00045){
   panel([paper(x0,a,dy),paper(x0,b,dy),paper(x1,b,dy),paper(x1,a,dy)],[0,1,2,0,2,3],tint,'plastic')
  }
  for(let i=0;i<24;i++)for(let j=0;j<4;j++){
   const x=-.038+j*.019,a=i/24,b=(i+1)/24
   ink(x,x+.019,a,b,i===23?'#968774':i>17?'#b2a884':i<4?'#bba989':'#c5ba9d',0)
  }
  for(let i=0;i<19;i++)ink(-.038+.004*i,-.036+.004*i,1.,1.006,'#ae9c80',0)
  ink(-.027,.027,.087,.144,'#24545c')
  // The same crescent and opening-hours motif as the shop sign.
  const pale='#e4dcb0'
  for(let i=0;i<12;i++){
   const y=(i+.5)/6-1
   const u=.00385*Math.sqrt(1-y*y)
   const cut=.0035*Math.sqrt(max(0,1-(y+.29)**2))
   const end=min(u,.0021-cut)
   if(end> -u)ink(-.020-u,-.020+end,.094+i*.0037,.0978+i*.0037,pale,.00102)
  }
  for(const [index,mask] of ['abdeg','bcfg','bcefg'].entries()){
   const x=-.011+index*.00875
   for(const segment of mask){
    const row=segment==='a'?0:segment==='d'?2:1
    if('agd'.includes(segment))ink(x,x+.0058,.095+row*.018,.101+row*.018,pale,.00109)
    else{
     const dx='bc'.includes(segment)?.00463:0
     const dy='ec'.includes(segment)?.018:0
     ink(x+dx,x+dx+.00115,.095+dy,.119+dy,pale,.00109)
    }
   }
  }
  ink(-.024,.018,.153,.166,'#ba5838')
  for(let i=0;i<8;i++){
   const a=.217+i*.047
   ink(-.029,range(-.011,.008),a,a+.009,'#645442')
   ink(.018,.029,a,a+.009,'#635547')
  }
  ink(-.029,.029,.61,.62,'#5d534a')
  ink(.009,.029,.643,.67,'#4a423c')
  for(let j=0;j<26;j++){
   const x=-.028+.0021*j
   ink(x,x+range(.0005,.00167),.72,.79,'#483d31')
  }
  fallen(cx+.044,.003,cz-.044,.055,.71,true)
 }
}
