// Dawn only. A crank-operated folding sunshade under the original fascia.
// Local metres, Y up, +Z towards the street. No new collision or light actors.
export default function awningXXIII(T,add){
 const {sin,cos,PI:pi,sqrt,abs,pow,max,min}=Math,rad=pi/180,deg=180/pi,tau=2*pi
 const V=(...v)=>new T.Vector3(...v),unit=[1,1,1],zero=[0,0,0],up=V(0,1,0)
 const v=a=>V(...a),orient=r=>r.isQuaternion?r:new T.Quaternion().setFromEuler(new T.Euler(...r.map(x=>x*rad)))
 let seed=480821
 const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 let frame=new T.Quaternion(),origin=V()
 function local(p,r,fn){
  const old=frame,offset=origin
  origin=v(p).applyQuaternion(frame).add(offset);frame=old.clone().multiply(orient(r))
  fn();origin=offset;frame=old
 }
 const lib=new Map(),cache=(key,fn)=>{if(!lib.has(key))lib.set(key,fn());return lib.get(key)}
 function put(g,p,s,color,m='plastic',r=zero){
  const e=new T.Euler().setFromQuaternion(frame.clone().multiply(orient(r)),'XYZ')
  add(g,{color,p:v(p).applyQuaternion(frame).add(origin).toArray(),s,r:[e.x*deg,e.y*deg,e.z*deg]},m,'awningXX')
 }
 const cube=new T.BoxGeometry()
 // Shared low poly seed for the tiny flour flecks, with normalized
 // outward normals rather than splitting all 8 faces at the corners.
 const fleck=new T.BufferGeometry()
 const axis=[1,0,0,0,1,0,0,0,1,-1,0,0,0,-1,0,0,0,-1]
 fleck.setAttribute('position',new T.Float32BufferAttribute(axis.map(x=>x*.5),3))
 fleck.setAttribute('normal',new T.Float32BufferAttribute(axis,3))
 fleck.setAttribute('uv',new T.Float32BufferAttribute(Array(12).fill(.5),2))
 fleck.setIndex([0,1,2,2,1,3,3,1,5,5,1,0,0,2,4,2,3,4,3,5,4,5,0,4])
 const box=(p,s,c,m,r)=>put(cube,p,s,c,m,r)
 const ball=(p,s,c,m='plastic',r=zero,n=10,k=6)=>put(cache('s'+n+','+k,()=>new T.SphereGeometry(.5,n,k)),p,s,c,m,r)
 const cyl=(p,w,h,c,m='metal',r=zero,n=12,top=1)=>put(cache('d'+n+','+top,()=>new T.CylinderGeometry(.5*top,.5,1,n)),p,[w,h,w],c,m,r)
 function rod(a,b,d,c,m='metal',n=8,top=1){
  const A=v(a),B=v(b),L=A.distanceTo(B)
  cyl(A.lerp(B,.5).toArray(),d,L,c,m,new T.Quaternion().setFromUnitVectors(up,v(b).sub(v(a)).normalize()),n,top)
 }
 function wire(points,d,c,m='metal',n=12,k=6){
  const g=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v)),n,d*.5,k,false)
  put(g,zero,unit,c,m)
 }
 const arc=(n,fn)=>Array.from({length:n+1},(_,k)=>fn(k/n))
 function grid(nx,ny,fn,c,m='plastic',flip=false){
  const pos=[],uv=[],idx=[]
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   let a=i/nx,b=j/ny
   pos.push(...fn(a,b,i,j));uv.push(a,b)
   if(i&&j){
    let d=j*(nx+1)+i,l=d-1,r=d-1-nx,k=r-1
    if(flip)idx.push(k,l,r,r,l,d)
    else idx.push(k,r,l,r,d,l)
   }
  }
  const g=new T.BufferGeometry()
  g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
  if(typeof c!=='function'){put(g,zero,unit,c,m);return}
  // Vary toasted crust by small facets while retaining the common smooth
  // normals along every shared edge. One export colour per mesh input.
  const patches=new Map()
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   const shade=c((i+.5)/nx,(j+.5)/ny,i,j),base=6*(i+j*nx)
   if(!patches.has(shade))patches.set(shade,[])
   patches.get(shade).push(...idx.slice(base,base+6))
  }
  for(const [shade,indices] of patches){
   const remap=new Map(),p=[],n=[],u=[],list=[]
   for(const i of indices){
    if(!remap.has(i)){
     remap.set(i,p.length/3);p.push(...pos.slice(i*3,i*3+3));u.push(uv[2*i],uv[2*i+1])
     n.push(...g.attributes.normal.array.slice(i*3,i*3+3))
    }
    list.push(remap.get(i))
   }
   const patch=new T.BufferGeometry()
   patch.setAttribute('position',new T.Float32BufferAttribute(p,3))
   patch.setAttribute('normal',new T.Float32BufferAttribute(n,3))
   patch.setAttribute('uv',new T.Float32BufferAttribute(u,2))
   patch.setIndex(list);put(patch,zero,unit,shade,m)
  }
 }
 const sides=[-1,1],sea='#248678',foam='#f6e1b1',pale='#ffedc5',pine='#11545a',mid='#317f77'
 const rim='#eaaa4d',brass='#cc7f3e',white='#d5e2d6',iron='#2e4145',dark='#16282b',steel='#829692'
 const right=-1.24,left=-5.49,center=(left+right)*.5,W=right-left,stripes=17,w=W/stripes
 // Cassette fixed below the sill. Rear bearings at Z=.344, front lead
 // bar at Z=2.278. The clear height beneath the lowest scallop is 2.18 m.
 box([center,3.002,.211],[W+.046,.094,.089],iron,'metal')
 box([center,3.046,.27],[W+.054,.029,.2],pine,'paint')
 cyl([center,2.973,.347],.144,W+.021,sea,'plastic',[0,0,90],20)
 box([center,2.897,.283],[W+.023,.026,.133],steel,'metal')
 cyl([center,2.429,2.278],.081,W+.017,iron,'metal',[0,0,90],16)
 box([center,2.423,2.248],[W-.018,.053,.043],white,'paint')
 box([center,2.406,2.276],[W,.018,.063],pine,'paint')
 for(const s of sides){
  const end=center+s*W/2
  local([end,2.976,.342],zero,()=>{
   const x=s*.012
   box([x,-.004,-.043],[.033,.167,.2],pine,'paint')
   cyl([x,0,0],.177,.035,steel,'metal',[0,0,90],16)
   cyl([s*.033,0,0],.124,.013,white,'paint',[0,0,90],16)
   cyl([s*.044,0,0],.057,.014,dark,'metal',[0,0,90],12)
   cyl([s*.055,0,0],.035,.011,rim,'metal',[0,0,90],6)
  })
  cyl([end+s*.009,2.429,2.278],.087,.026,pine,'paint',[0,0,90])
  cyl([end+s*.025,2.429,2.278],.047,.012,brass,'metal',[0,0,90],8)
  const x=end-s*.195
  // Bearing saddle, front tension rail and paired knuckle of the folding arms.
  box([x,2.983,.178],[.147,.193,.048],steel,'metal')
  box([x,2.884,.283],[.135,.088,.196],iron,'metal')
  box([x,2.848,.363],[.095,.049,.138],white,'paint')
  for(const b of sides){
   cyl([x+b*.047,2.886,.39],.023,.026,brass,'metal',[90,0,0],6)
   cyl([x+b*.047,2.914,.353],.019,.016,white,'metal',[90,0,0],6)
  }
  const A=[x,2.827,.418],B=[x-s*.572,2.531,1.325],C=[x-s*.046,2.343,2.234]
  for(const [a,b] of [[A,B],[B,C]]){
   let d=v(b).sub(v(a)),L=d.length()
   const q=new T.Quaternion().setFromUnitVectors(up,d.normalize())
   local(v(a).lerp(v(b),.5).toArray(),q,()=>{
    box(zero,[.047,L-.035,.051],white,'paint')
    for(const k of sides)box([k*.024,0,0],[.004,L-.112,.027],steel,'metal')
    for(const k of sides)box([0,k*(L*.5-.055),0],[.057,.062,.062],pine,'paint')
   })
  }
  for(const [xx,y,z] of [A,B,C]){
   cyl([xx,y,z],.084,.077,steel,'metal')
   cyl([xx,y,z],.088,.021,dark,'metal')
   cyl([xx,y-.043,z],.069,.017,white,'paint')
   cyl([xx,y-.057,z],.037,.014,brass,'metal',zero,6)
  }
  box([C[0],2.392,2.245],[.158,.038,.072],iron,'metal')
  for(let k of sides)cyl([C[0]+k*.052,2.371,2.245],.021,.012,white,'metal',zero,6)
  // The removable winding crank docks in the ring on the west bearing.
  if(s<0){
   wire([[end-.028,2.937,.344],[end-.028,2.887,.356],[end-.028,2.838,.38]],.024,iron)
   put(new T.TorusGeometry(.035,.007,6,18),[end-.028,2.806,.38],unit,brass,'metal')
  }
 }
 for(const x of [-5.119,-4.13,-2.54,-1.52]){
  box([x,3.048,.193],[.127,.048,.123],steel,'metal')
  box([x,3.09,.214],[.116,.091,.042],pine,'paint')
  for(const s of sides)cyl([x+.036*s,3.066,.241],.018,.014,white,'metal',[90,0,0],6)
 }
 // The cloth descends to a round nose rail, rolls over, then hangs free.
 // Each face has its own normals because the stock shader culls back faces.
 function cloth(x,t,h=0){
  let u=(x-left)/W,a=pi*t
  let wave=.013*cos(tau*u*17+.24*sin(a*3))+.009*sin(tau*u*6.2+t*1.53)+.004*sin(u*233-2*t)*cos(9*t)
  return [x,3.044-.571*t-.077*sin(a)+sin(a)*wave+h,.358+1.92*t]
 }
 function hem(i,u,t,d=0){
  let scallop=.081*pow(max(0,sin(pi*u)),.61)
  const x=left+w*(i+u),y=2.43-(.143+scallop)*t+.009*sin(x*4.3)*t+.007*cos(11*x+t)*t
  return [x+.004*t*t*sin(x*11),y,2.322+t*(.022*sin(x*21+t)+.014*cos(x*5)+.007*sin(pi*u*2)+.005*sin(x*73)*t)+d]
 }
 const under=['#286662','#c2ae8b']
 for(let i=0;i<stripes;i++){
  const x0=left+w*i,top=i%2?'#e6d3af':'#347e71',c=i%2?'#fff1cd':'#48aa96'
  for(const inside of [false,true]){
   const tint=inside?under[i%2]:top,k=inside?.0017:0
   grid(6,8,(u,t)=>cloth(x0+w*u,t,-k),tint,'plastic',!inside)
   grid(1,5,(u,t)=>[x0+w*u,2.43+(.043-k)*cos(t*pi/2),2.278+(.044-k)*sin(t*pi/2)],tint,'plastic',!inside)
   grid(12,4,(u,t)=>hem(i,u,t,-k),inside?tint:(u,t)=>t<.23?(i%2?'#c2b08d':'#255e57'):t>.81?(i%2?'#dac399':'#33786a'):tint,'plastic',!inside)
  }
  // Narrow binding and a contrasting double needle seam.
  for(const a of [.052,.948]){
   let band=i%2?'#c69556':'#78baa1'
   grid(1,8,(u,t)=>cloth(x0+w*a+u*.005,t,.0016),band,'plastic',true)
   grid(1,5,(u,t)=>hem(i,a+u*.021,t,.001),band,'plastic',true)
  }
  wire(arc(11,u=>hem(i,u,1)),.009,i%2?brass:pine,'plastic',13,5)
  grid(12,1,(u,t)=>hem(i,u,.92+.026*t,.0016),i%2?'#d79754':pale,'plastic',true)
  grid(4,1,(u,t)=>hem(i,u,.034+.022*t,.0017),c,'plastic',true)
  if(i===0||i===stripes-1){
   let u=i===0?0:1
   wire(arc(12,t=>cloth(x0+w*u,t)),.011,pine,'plastic',14,5)
   wire(arc(6,t=>hem(i,u,t)),.009,pine,'plastic',6,5)
  }
 }


 // The five original seat slats have a common upper surface at Y=.4835.
 // Woven willow hamper and a loose folded tea cloth on the west end.
 const seat=.4835,oak='#b26936',reed='#d59249',maple='#efb266',umber='#75401e'
 const ash=['#c68a50','#dba55e','#bc844d','#e1a863','#c88439']
 const basket=[-3.968,seat,.704]
 local(basket,zero,()=>{
  const A=.212,B=.173
  const ring=(a,y,delta=0)=>{
   const k=.804+.194*min(y/.163,1)+delta
   return [A*sin(a)*k,y,B*cos(a)*k]
  }
  cyl([0,.009,0],.244,.018,umber,'wood')
  // Folded baking parchment tucked into the base supports the rolls.
  put(new T.CylinderGeometry(1,.92,.066,24),[0,.054,.014],[.168,1,.113],pale,'plastic')
  ball([0,.084,.071],[.283,.068,.123],'#e1c49b','plastic',zero,12,6)
  put(new T.CylinderGeometry(1,.815,.142,36,1,true),[0,.082,0],[A*.95,1,B*.95],umber,'wood')
  put(new T.CylinderGeometry(1,1,.009,32),[0,.011,0],[A*.819,1,B*.819],oak,'wood')
  for(let i=0;i<36;i++){
   let a=i*tau/36
   rod(ring(a,.011),ring(a,.157),.011,ash[i%5],'wood',6)
  }
  // Alternating over-under weave. Hide the ends under the binding.
  for(let j=0;j<11;j++){
   let y=.022+.0122*j
   const pts=arc(72,t=>ring(t*tau,y+.0018*sin(t*tau*4+j),.024*cos(18*t*tau+pi*j)))
   wire(pts,.0118,ash[j%5],'wood',108,5)
  }
  for(const y of [.01,.159]){
   wire(arc(36,t=>ring(t*tau,y)),.011,oak,'wood',44,7)
   for(const s of sides)wire(arc(120,t=>ring(t*tau,y+.005*sin(t*tau*33)*s,.031*cos(t*tau*33)*s)),.01,s>0?maple:reed,'wood',160,6)
  }
  for(const s of sides){
   wire([[.173*s,.149,-.088],[.208*s,.214,-.066],[.221*s,.229,-.012],[.213*s,.213,.054],[.18*s,.151,.081]],.018,reed,'wood',16)
   for(let i=0;i<2;i++){
    let a=s*(i===0?1.08:2.097)
    rod(ring(a,.125,.039),ring(a,.177,.039),.021,umber,'wood',7)
   }
  }
  // Linen liner. The folded gingham border hangs just over the front rim.
  // The napkin bends around the lip. Warp, weft and dyed intersections
  // share vertices at the folds so the checks never float over the cloth.
  const linen=(u,t)=>{
   let x=(u-.5)*.222+.008+.012*sin(4*t+u)-.016*t
   let sag=.014*cos(7*u+1.2)+.006*sin(12*u-2),theta=min(1,t/.4)*pi*.5
   let fold=.009*sin(17*u+1.8*t)+.004*cos(31*u-4*t)+.003*cos(46*u+2*t)
   let y=.192+.0023*sin(u*22)+sag*.26+.006*sin(4*u+t)-.025*(1-cos(theta))-max(0,(t-.4)/.6)*(.087+sag)
   let z=sqrt(1-(x/A)**2)*B-.038+.063*sin(theta)+fold*(.55+t*.51)+.009*sin(t*4.5)
   return [x,y+fold*.45*cos(theta),z]
  }
  grid(42,26,linen,(u,t,i,j)=>{
   let x=i%6,y=j%6,X=x===1||x===2,Y=y===3||y===4
   if(j===25||i===0||i===41)return '#276561'
   if(X&&Y)return '#295f57'
   if(X||Y)return X?'#69a596':'#86bcb2'
   return x===4||y===1?'#dbcfab':'#f4e6ca'
  },'plastic',true)
  wire(arc(36,u=>linen(u,1)),.0035,pale,'plastic',42,5)
  for(let i=0;i<23;i++){
   let p=linen((i+.42)/23,1)
   rod(p,[p[0]+.003*sin(i*5),p[1]-.004-rnd()*.006,p[2]+.001],.0024,i%3?pale:mid,'plastic',5)
  }
  // Raised blistered crust with diagonal grignes. The splits follow
  // the loaf itself, including the taper, rather than floating as labels.
  function bake(c,seed){
   const palette=Array.from({length:12},(_,i)=>'#'+new T.Color(c).multiplyScalar(.628+i*.067).getHexString())
   return (u,t)=>{
    let a=tau*u,grain=sin(a*8+43*t+seed)*.47+sin(t*101-a*4)*.38+sin(a*13+t*23)*.45
    let toast=-3.75*pow(abs(t*2-1),4)+1.49*cos(a+seed*.54)+.38*sin(t*19)
    return palette[max(0,min(11,Math.round(5.86+grain+toast)))]
   }
  }
  // Scoring is part of the surface. Each cut has a lifted caramelised
  // ear, a split into the crumb, and a rounded lower lip.
  function baguette(p,angle,h,r,colors,scored){
   local(p,angle,()=>{
    const S=.67/(scored-1),rot=rnd()*.8
    const stages=[-1,-.69,-.52,-.394,-.31,-.21,-.108,.06,.165,.21,.25,.29,.355,.51,.73]
    const lift=[0,0,.12,.43,.83,.08,-1,-1.75,-1.62,.18,1.58,1.33,.62,.12,0]
    const rows=[[0,0],[.005,0],[.018,0],[.044,0]]
    for(let j=0;j<scored;j++)for(let k=0;k<stages.length;k++){
     rows.push([.165+j*S+stages[k]*S*.5,1,k,j])
    }
    rows.push([.929,0],[.96,0],[.985,0],[.996,0],[1,0])
    const skin=(a,f,raised=0)=>{
     let core=max(0,sin(pi*f)),radius=r*(.026+.974*pow(core,.34))
     let rough=1+.031*cos(7*a+f*19)+.029*sin(5*a-f*23)+.013*sin(f*44-3*a)+.013*sin(f*95-8*a)+.008*sin(11*a+f*59)
     let k=radius*rough+raised
     return [k*sin(a)+.005*sin(7*f),f*h,k*.923*cos(a)+.005*cos(11*f)]
    }
    const angleOf=u=>{let a=tau*(u-.5);return a-.544*sin(a)}
    const cut=(a,j)=>{
     let q=a+.112+.144*cos(j*4+rot)
     let skew=.051*sin(q*1.17)*(.5+.5*cos(.49*a))+.002*sin(12*q+j)+.0012*cos(25*q-3*j)
     let open=pow(max(0,cos(q*1.55)),.61)*(.9+.1*sin(11*q+j)+.08*sin(19*q+j*3)+.05*sin(37*q))
     if(abs(q)>1.1)open=0
     return [skew,open]
    }
    const toast=bake(colors[0],rot)
    grid(34,rows.length-1,(u,t,i,l)=>{
     let [f,inside,k,j]=rows[l],a=angleOf(u)
     if(!inside)return skin(a,f)
     let [dy,open]=cut(a,j),n=stages[k]
     f+=dy+n*S*.5*(1-abs(n))*(open-.8)*1.04
     return skin(a,f,.0048*lift[k]*open)
    },(u,t,i,l)=>{
     const [f,inside,k,j]=rows[l],a=angleOf(u)/tau
     if(inside){
      const [dy,w]=cut(tau*a,j)
      if(w>.18&&k>=3&&k<=11){
       let shade=[colors[0],'#e69e4f','#bb6324','#f2b965','#ffe2a0','#edac56','#c87930','#8b3c12','#ac4f15'][k-3]
       if(k>4&&k<9&&sin(9*i+4*j+2*k)>.62)shade=k===7?'#fad48c':k===8?'#db9642':'#e9ae64'
       return shade
      }
      return toast(a,f+dy)
     }
     return toast(a,f)
    })
    for(const k of [0,1])ball(skin(0,k),[.0032,.002,.0032],colors[0],'plastic',zero,6,3)
    for(let i=0;i<138;i++){
     const a=(rnd()-.5)*3.7,f=.13+.83*rnd()
     let j=Math.round((f-.165)/S)
     if(abs(f-.165-S*j-cut(a,j)[0])<S*.26&&abs(a)<1.22)continue
     const z=.0015+.0034*rnd(),c=rnd()
     put(fleck,skin(a,f,.0004),[z,z*(1+rnd()),z],c<.43?'#ffd58e':c<.63?'#a4541e':'#eab162','plastic',[0,a*deg,rnd()*110-55])
    }
   })
  }
  baguette([-.096,.031,-.042],[-5,9,9],.546,.047,['#c76f29','#9a3c0d','#ffe09b'],5)
  baguette([.002,.019,-.077],[-4,-7,-2],.65,.053,['#dc8838','#a14913','#ffd77d'],6)
  baguette([.101,.038,-.042],[-7,13,-13],.492,.045,['#c46028','#743313','#f3bb5f'],4)
  // A pair of soft rolls tucked between the baguettes and the fabric lip.
  for(const side of sides){
   local([.072*side,.167,.066],[0,side*11,side*3],()=>{
    const crust=side>0?'#cd7029':'#ec9b37'
    const bakeRoll=bake(crust,side)
    // Three lengthwise scores use dedicated rings in a rotated sphere.
    const score=b=>Math.abs(b-.55*Math.round(b/.55))
    function bun(a,b,d=0){
     const cut=abs(b)<.79?max(0,1-score(b)/.14)*max(0,1-((a-.34)/.92)**2):0
     let k=d-.007*cut+.001*cos(12*a)*sin(13*b)*cos(a)
     const q=b+.19*sin(a*2)+.026*sin(19*a+2*b)
     return [(.074+k)*sin(q)*cos(a),(.071+k)*cos(q)*cos(a),(.067+k)*sin(a)]
    }
    const meridians=[]
    for(let j=0;j<10;j++)meridians.push(-pi+(pi-.825)*j/10)
    for(let j=-1;j<=1;j++)for(let k of [-.275,-.159,-.097,-.056,0,.055,.099,.144])meridians.push(j*.55+k)
    for(let j=0;j<=10;j++)meridians.push(.825+(pi-.825)*j/10)
    grid(meridians.length-1,24,(u,t,i)=>bun(pi*(t-.5)*.997,meridians[i]),(u,t,i)=>{
     let b=(meridians[i]+meridians[i+1])*.5,w=score(b)
     const f=abs((pi*(t-.5)-.34)/.92)
     if(abs(b)<.79&&f<.99&&w<.16*Math.sqrt(1-f*f))return w<.05?'#ffe5a3':w<.105?'#eaa451':'#c77c2c'
     return bakeRoll(b/tau,t)
    },'plastic',true)
    for(let j=0;j<44;j++){
     let b=rnd()*3.34-1.67,a=rnd()*1.73-.45
     if(abs(b)<.79&&score(b)<.15)continue
     put(fleck,bun(a,b,.0009),[.0037,.0036,.0064],j%5?'#f6d99a':'#854721','plastic',[a*deg,40*rnd(),-b*deg])
    }
   })
  }
 })


 // A shallow box of mandarins, no wider than two and a half seat battens.
 local([-3.568,seat,.702],zero,()=>{
  const W=.303,D=.334,H=.089
  for(let i=-2;i<=2;i++)box([i*.057,.011,0],[.055,.021,D-.012],ash[i+2],'wood')
  for(let k of sides){
   box([k*(W/2-.007),H*.5,0],[.014,H,D-.026],oak,'wood')
   for(let s of sides){
    box([k*.13,.052,s*.147],[.014,.104,.022],reed,'wood')
    for(let y of [.025,.073]){
     box([k*.133,y,s*.168],[.028,.043,.0034],rim,'metal')
     cyl([k*.133,y,s*.171],.009,.005,iron,'metal',[90,0,0],8)
    }
   }
   for(const y of [.026,.073])box([0,y,k*(D/2-.006)],[W,.041,.012],reed,'wood')
   box([0,.095,k*.161],[W+.003,.005,.014],maple,'wood')
   box([k*.144,.09,0],[.016,.005,D-.023],maple,'wood')
   for(let j=0;j<4;j++)box([k*(.118-j*.019),.07,.168],[.009,.012,.0015],umber,'paint',[0,0,k*23])
  }
  const skin=['#ff9d1a','#e56c07','#f78916','#f88f04','#ed7814']
  function fruit(x,y,z,r,leaf,turn=rnd()*360){
   const orange=skin[Math.floor(rnd()*skin.length)]
   local([x,y,z],[rnd()*35-6,turn,rnd()*38-21],()=>{
    const outline=(u,t)=>{
     let a=u*tau,b=(t-.5)*pi*.996,h=r*cos(b)*(1+.018*cos(a*8)*cos(b)**2+.014*sin(a*7-9*b))
     return [h*sin(a),.916*r*sin(b)-.006*pow(abs(sin(b)),22),h*cos(a)]
    }
    grid(18,13,outline,(u,t)=>t<.28?'#b64b0d':t>.89?'#ed9a27':orange,'fruit')
    cyl([0,.916*r-.004,0],.014,.007,'#6e6b29','plastic',zero,6,.68)
    if(leaf){
     const petiole=[.012,.926*r+.012,0]
     rod([0,.916*r-.004,0],petiole,.004,'#756125','wood',6)
     const f=(t,u)=>{
      let q=pow(max(.0001,sin(pi*t)),.659)
      return [.012+t*.078,.926*r+.012+.021*sin(3.81*t)-.006*q*abs(u*2-1),.021*(u*2-1)*q+.01*sin(4.75*t)]
     }
     grid(9,4,(u,t)=>f(t,u),(u,t)=>u<.5?'#5a922f':'#367345','canopy')
     wire(arc(7,t=>f(t,.5)),.0013,'#99ba49','plastic',7,4)
    }
   })
  }
  for(let row=-1;row<=1;row++)for(let i=-1;i<=1;i++){
   const r=.042+rnd()*.0029
   fruit(i*.089+.003*sin(5*row+i),.021+r*.908,.094*row+.004*cos(3*i),r,i===-1&&row===1,35+rnd()*120)
  }
  fruit(-.069,.116,-.045,.046,true,177)
  fruit(.022,.116,-.053,.045,true,67)
  fruit(-.046,.118,.044,.043,false)
  fruit(.054,.115,.038,.046,true,-29)
  fruit(-.024,.175,-.012,.045,true,192)
  // Blue paper seal on the slatted crate, a printed slice of orange.
  local([-.013,.05,.169],[0,0,-4],()=>{
   box(zero,[.117,.057,.002],pine,'plastic')
   cyl([0,0,.001],.05,.002,pale,'plastic',[90,0,0],16)
   cyl([0,0,.0025],.041,.0018,'#f99627','plastic',[90,0,0],16)
   for(let i=0;i<4;i++)box([0,0,.0037],[.041,.0017,.001],foam,'plastic',[0,0,i*45])
   for(let s of sides)for(let j=-1;j<=1;j++)box([.041*s,.008*j,.0016],[.021-.006*abs(j),.002,.0015],foam)
  })
 })
 // The A-frame is sized for the seat. Draw the morning menu in raised
 // enamel strokes so the card survives without external fonts or a texture.
 const signX=-3.278
 local([signX,seat,.718],[0,-6,0],()=>{
  const height=.322,slope=14.5,width=.225
  for(const k of sides){
   rod([k*.089,.003,.083],[k*.089,height,0],.021,oak,'wood',8)
   rod([k*.089,.003,-.083],[k*.089,height,0],.021,oak,'wood',8)
   rod([k*.09,.073,-.064],[k*.09,.073,.064],.006,brass)
   cyl([k*.089,.005,.083],.029,.01,dark,'plastic',zero,10)
   cyl([k*.089,.005,-.083],.029,.01,dark,'plastic',zero,10)
  }
  cyl([0,height,0],.026,.243,reed,'wood',[0,0,90],12)
  for(const k of sides)cyl([k*.12,height,0],.017,.008,brass,'metal',[0,0,90],6)
  local([0,.184,.047],[-slope,0,0],()=>{
   box(zero,[width,.281,.019],oak,'wood')
   box([0,0,.011],[.207,.264,.009],pine,'plastic')
   box([0,0,.016],[.189,.245,.003],dark,'plastic')
   for(const k of sides){
    box([.103*k,0,.014],[.017,.281,.017],reed,'wood')
    box([0,.133*k,.014],[.212,.014,.017],maple,'wood')
    for(let s of sides)cyl([k*.104,s*.129,.024],.009,.004,brass,'metal',[90,0,0],7)
   }
   const stroke=(points,d,c,z=.019)=>{
    for(let i=1;i<points.length;i++)rod([...points[i-1],z],[...points[i],z],d,c,'plastic',6)
    for(let pt of points)ball([...pt,z],[d,d,d],c,'plastic',zero,5,3)
   }
   // Bread pictogram and dawn rays.
   local([0,.061,0],[0,0,17],()=>{
    ball([0,0,.019],[.118,.047,.005],rim,'plastic',zero,18,10)
    for(let i=-1;i<=1;i++)stroke([[i*.023-.006,-.009],[i*.023+.006,.013]],.0056,'#8f481a',.0227)
   })
   for(let k=0;k<9;k++){
    const a=(k-4)*.33
    stroke([[.066*sin(a),.059+.041*cos(a)],[.078*sin(a),.059+.051*cos(a)]],.0032,rim)
   }
   for(const s of sides)stroke([[s*.037,.01],[s*.076,.01]],.0027,pale)
   for(const x of [-.019,0,.019])box([x,.01,.019],[.006,.006,.002],rim,'plastic',[0,0,45])
   // Hand-lettered BAKE in cream with a smaller morning price underneath.
   const glyph={
    B:[[[0,0],[0,1],[.68,1],[1,.78],[.72,.55],[0,.55]],[[.72,.55],[1,.33],[1,.16],[.72,0],[0,0]]],
    A:[[[0,0],[.4,1],[.6,1],[1,0]],[[.19,.4],[.81,.4]]],
    K:[[[0,0],[0,1]],[[0,.4],[1,1]],[[.33,.6],[1,0]]],
    E:[[[1,0],[0,0],[0,1],[1,1]],[[0,.52],[.85,.52]]],
    Y:[[[0,1],[.5,.53],[1,1]],[[.5,.53],[.5,0]],[[.09,.42],[.91,.42]],[[.09,.23],[.91,.23]]],
    1:[[[.1,.72],[.52,1],[.52,0]],[[.04,0],[.96,0]]],
    2:[[[0,.8],[.24,1],[.76,1],[1,.8],[1,.62],[0,0],[1,0]]]
   }
   function letters(text,y,w,h,space,d,c){
    let x=-.5*(w*text.length+space*(text.length-1))
    for(const ch of text){
     for(const line of glyph[ch])stroke(line.map(([a,b])=>[x+w*a,y+b*h]),d,c)
     x+=w+space
    }
   }
   letters('BAKE',-.049,.026,.039,.013,.0059,pale)
   letters('Y12',-.099,.019,.027,.009,.0048,'#ffb344')
  })
 })


 // A jam jar reused as a vase, gathered string and small orchard daisies.
 // Everything on the right remains inside the existing bench footprint.
 const sage='#608147',cord='#bc8f51',frost='#f5e5c7'
 local([-2.993,seat,.678],[0,-5,0],()=>{
  const profile=[[.058,0],[.068,.007],[.07,.018],[.069,.111],[.066,.126],[.044,.144],[.044,.158],[.048,.161],[.048,.17],[.04,.172],[.039,.145]]
  grid(24,profile.length-1,(u,t,i,j)=>{
   const [r,y]=profile[j],a=u*tau
   return [sin(a)*r,y,cos(a)*r]
  },(u,t,i,j)=>['#854525','#4b8378','#629689','#74a295','#679186','#305d59','#408278','#74a496',foam,'#295351'][j],'paint')
  cyl([0,.146,0],.078,.002,dark,'plastic')
  for(let y of [.021,.027,.106,.119])wire(arc(24,t=>[.069*sin(tau*t),y,.069*cos(tau*t)]),.0025,frost,'plastic',24,5)
  for(let j=0;j<4;j++)wire(arc(22,u=>[.045*sin(u*tau),.143+j*.004+.0017*sin(9*u+j),.045*cos(u*tau)]),.0055,j%2?'#d7b47e':cord,'plastic',22,5)
  for(let k of sides){
   wire([[.007*k,.15,.047],[.05*k,.166+.007*k,.05],[.067*k,.149,.038],[.048*k,.138,.044],[.003*k,.147,.05]],.0039,cord,'plastic',14,5)
   wire([[0,.148,.05],[k*.023,.132,.066],[k*.03,.097,.071],[k*.02,.078+.014*k,.076]],.0045,cord,'plastic',10,5)
  }
  ball([0,.15,.05],[.023,.015,.017],cord)
  for(let j=0;j<12;j++){
   const a=j*2.4,z=.111+.026*rnd(),h=.217+.099*rnd()
   const k=j%2?'#90b53e':'#609553'
   grid(4,6,(u,t)=>{
    let span=.026*(2*u-1)*max(.032,sin(pi*t))
    return [(t*z+.008)*sin(a)+span*cos(a),.157+t*(h-.157)+.028*sin(4*t)-abs(span)*.5,(t*z+.008)*cos(a)-span*sin(a)]
   },k,'canopy',true)
  }
  for(let j=0;j<9;j++){
   const a=j*2.4,r=j===0?.011:j<4?.061:.108
   const p=[r*sin(a),.224+.117*(1-r/.119)+.048*rnd(),r*cos(a)]
   const c=j%3===1?'#f9ac2e':j%4===3?'#fa8b5c':frost
   rod([.024*sin(a),.142,.024*cos(a)],p,.004,sage,'plastic',6)
   local(p,[20+rnd()*35,a*deg,rnd()*20-10],()=>{
    ball(zero,[.04,.023,.04],'#647b32','plastic',zero,7,4)
    for(let i=0;i<10;i++){
     let b=i*tau/10
     local([.024*sin(b),.011,.024*cos(b)],new T.Quaternion().setFromEuler(new T.Euler(-.14,b,0,'YXZ')),()=>{
      ball(zero,[.0178,.007,.036],c,'plastic',[-11+25*rnd(),0,-17+34*rnd()],7,4)
     })
    }
    ball([0,.016,0],[.031,.022,.031],j%3===1?'#954a16':'#e79916','plastic',zero,9,5)
   })
  }
 })
 // Worn corner of the display. Crumbs sit on individual seat slats.
 for(let j=0;j<28;j++){
  const x=-4.17+.46*rnd(),z=.887+.07*(rnd()-.5)
  if(z<.897&&x> -4.10&&x< -3.84)continue
  const d=.003+rnd()*.005
  ball([x,seat+d*.3,z],[d,d*.56,d*1.25],j%3?'#f5c277':'#a14f1e','plastic',[0,360*rnd(),0],4,3)
 }
 // A string of illustrated market cards clipped between the left mullions.
 const line=t=>[-5.72+t*1.59,1.916-.097*sin(pi*t),.137+.008*sin(t*5)]
 wire(arc(12,line),.007,cord,'wood',16,6)
 for(let k of [0,1]){
  const p=line(k)
  rod([p[0],p[1],.094],p,.018,brass,'metal')
  ball(p,[.027,.027,.027],brass,'metal')
 }
 for(let j=0;j<3;j++){
  const p=line(.226+.271*j),c=[pine,'#a94932','#237374'][j],b=['#fcf1d5','#f8e2af','#f5d79c'][j]
  local(p,[-4,3-j*4,-6+6*j],()=>{
   box([0,-.174,0],[.327,.363,.004],b)
   box([0,-.173,.003],[.304,.279,.004],c)
   box([0,-.168,.006],[.281,.237,.004],b)
   for(const x of [-.079,.079]){
    box([x,0,.006],[.019,.079,.025],reed,'wood',[0,0,x*28])
    cyl([x,.003,.019],.011,.009,steel,'metal',[90,0,0],8)
   }
   if(j===0){
    ball([0,-.161,.011],[.231,.091,.009],'#db8536','plastic',[0,0,21],16,7)
    for(let k=-1;k<=1;k++)box([.049*k,-.164+.019*k,.017],[.012,.065,.005],b,'plastic',[0,0,-32])
   }else if(j===1){
    cyl([0,-.185,.011],.149,.006,'#e27829','plastic',[90,0,0],20)
    ball([.039,-.104,.018],[.101,.04,.007],sage,'plastic',[0,0,22])
    ball([-.036,-.156,.017],[.017,.037,.005],foam,'plastic',[0,0,-37])
   }else{
    put(new T.TorusGeometry(.039,.009,5,14),[.068,-.194,.011],unit,c)
    grid(1,1,(u,t)=>[(u-.5)*(.129+t*.021),-.254+t*.094,.016],c)
    box([0,-.259,.013],[.195,.012,.018],c)
    for(let i=-1;i<=1;i++)wire([[.033*i,-.144,.011],[.033*i+.006,-.124,.011],[.033*i-.009,-.101,.011],[.033*i,-.078,.011]],.006,c,'plastic',7,4)
   }
   for(let k of sides)box([.067*k,-.333,.004],[.089,.006,.004],c)
   box([0,-.333,.004],[.011,.011,.004],c,'plastic',[0,0,45])
  })
 }
}
