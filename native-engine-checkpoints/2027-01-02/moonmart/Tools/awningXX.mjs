// Dawn only. A crank-operated folding sunshade under the original fascia.
// Local metres, Y up, +Z towards the street. No new collision or light actors.
export default function awningXX(T,add){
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
   const shade=c((i+.5)/nx,(j+.5)/ny),base=6*(i+j*nx)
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
  let wave=.0084*cos(tau*u*17+.17*sin(a*3))+.0036*sin(tau*u*6.2+t*1.53)
  return [x,3.044-.571*t-.063*sin(a)+sin(a)*wave+h,.358+1.92*t]
 }
 function hem(i,u,t,d=0){
  let scallop=.094*pow(max(0,sin(pi*u)),.71)
  const x=left+w*(i+u),y=2.43-(.143+scallop)*t+.009*sin(x*4.3)*t
  return [x+.004*t*t*sin(x*11),y,2.322+t*(.013*sin(x*21)+.012*cos(x*5)+.008*sin(pi*u*2))+d]
 }
 const under=['#19706b','#ddc79d']
 for(let i=0;i<stripes;i++){
  const x0=left+w*i,top=i%2?foam:sea,c=i%2?'#fff1cd':'#48aa96'
  for(const inside of [false,true]){
   const tint=inside?under[i%2]:top,k=inside?.0017:0
   grid(5,10,(u,t)=>cloth(x0+w*u,t,-k),tint,'plastic',!inside)
   grid(5,5,(u,t)=>[x0+w*u,2.43+(.043-k)*cos(t*pi/2),2.278+(.044-k)*sin(t*pi/2)],tint,'plastic',!inside)
   grid(12,5,(u,t)=>hem(i,u,t,-k),tint,'plastic',!inside)
  }
  // Narrow binding and a contrasting double needle seam.
  for(const a of [.052,.948]){
   let band=i%2?'#c69556':'#78baa1'
   grid(1,10,(u,t)=>cloth(x0+w*a+u*.005,t,.0016),band,'plastic',true)
   grid(1,5,(u,t)=>hem(i,a+u*.021,t,.001),band,'plastic',true)
  }
  wire(arc(11,u=>hem(i,u,1)),.009,i%2?brass:pine,'plastic',13,5)
  grid(12,1,(u,t)=>hem(i,u,.92+.026*t,.0016),i%2?'#d79754':pale,'plastic',true)
  grid(12,1,(u,t)=>hem(i,u,.034+.022*t,.0017),c,'plastic',true)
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
  const linen=(u,t,off=0)=>{
   const x=(u-.5)*.211+.009
   const yy=.18+.003*sin(u*15)-max(0,(t-.46)/.54)*(.094+.008*sin(pi*u))
   const z=sqrt(1-(x/A)**2)*B+.0019*sin(19*u)+min(.017,(t-.24)*.153)+.005*sin(pi*t)
   return [x,yy+off*(t<.4),z+off*(t>=.4)]
  }
  grid(16,11,(u,t)=>linen(u,t),pale,'plastic',true)
  for(let j=0;j<6;j++){
   grid(2,11,(u,t)=>linen(.049+j*.17+.038*u,t,.0011),sea,'plastic',true)
  }
  for(let j=0;j<3;j++)grid(16,2,(u,t)=>linen(u,.501+.202*j+.051*t,.0015),mid,'plastic',true)
  for(let i=0;i<9;i++){
   let p=linen((i+.42)/9,1)
   rod(p,[p[0]+.0017,p[1]-.009-rnd()*.006,p[2]+.001],.0032,pale,'plastic',5)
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
  function baguette(p,angle,h,r,colors,scored=5){
   local(p,angle,()=>{
    function skin(a,f,extrude=0){
     const core=max(0,sin(pi*f)),radius=r*(.024+.976*pow(core,.279))
     const rough=1+.026*cos(7*a+f*19)+.019*sin(5*a-f*23)+.015*sin(f*41-3*a)
     const k=radius*rough+extrude
     return [k*sin(a)+.0032*sin(7*f),f*h,k*.923*cos(a)+.004*cos(11*f)]
    }
    grid(30,57,(u,t)=>skin(tau*u,.5-.5*cos(pi*t)),bake(colors[0],h*4))
    // Capped heels.
    for(const k of [0,1])ball(skin(0,k),[.003,.002,.003],colors[0],'plastic',zero,6,3)
    for(let i=0;i<scored;i++){
     let f=.157+i*(.688/(scored-1)),slant=.047+rnd()*.013
     function crack(u,t,scale,offset){
      const a=(u-.5)*1.99-.115
      const g=f+slant*(u*2-1)+.0318*scale*(2*t-1)*pow(max(.009,sin(pi*u)),.758)*(.939+.14*sin(u*31+i*2)+.086*cos(21*u))
      const h=offset+.00081*sin(pi*t)*sin(pi*u)+.00038*cos(22*u+7*t)
      return skin(a,g,h)
     }
     grid(11,4,(u,t)=>crack(u,t,1.06,.0017),colors[1])
     grid(13,4,(u,t)=>crack(u,t,.729,.0031),bake(colors[2],i))
     wire(arc(13,u=>crack(u,1,1.03,.0026)),.002,'#f3b35e','plastic',15,5)
    }
    for(let j=0;j<74;j++){
     let a=(rnd()-.5)*3.5,f=.084+.855*rnd()
     let k=(f-.157-.05*(a+.115))/(.688/(scored-1))
     if(abs(k-Math.round(k))<.321&&abs(a)<1.01)continue
     const z=.0015+.0028*rnd()
     ball(skin(a,f,.0007),[z,.0027+rnd()*.004,z],rnd()<.72?'#ffd083':'#8e3e16','plastic',[0,a*deg,rnd()*70-35],5,3)
    }
   })
  }
  baguette([-.096,.031,-.042],[-5,3,7],.546,.047,['#ca6720','#9a3c0d','#ffe09b'],5)
  baguette([.002,.019,-.077],[-3,7,-1],.65,.053,['#db802c','#a14913','#ffd77d'],6)
  baguette([.101,.038,-.042],[-4,-14,-10],.492,.045,['#c56123','#743313','#f3bb5f'],4)
  // A pair of soft rolls tucked between the baguettes and the fabric lip.
  for(const side of sides){
   local([.072*side,.167,.066],[0,side*11,side*3],()=>{
    const crust=side>0?'#bd581a':'#ec952c'
    const bun=(a,b,d=0)=>[(.072+d)*cos(a)*sin(b),(.067+d)*sin(a),(.068+d)*cos(a)*cos(b)]
    grid(26,17,(u,t)=>bun((t-.5)*pi*.994,u*tau),bake(crust,side))
    for(let k=-1;k<=1;k++){
     grid(11,4,(u,t)=>{
      const a=.873+(u-.5)*1.19
      return bun(a,k*.65+(2*t-1)*.142*max(.009,sin(pi*u))+.18*(u-.5),.0017)
     },'#f9cc72','plastic',true)
    }
    for(let j=0;j<23;j++){
     let a=.27+rnd()*1.035,b=rnd()*4.1-2.05
     ball(bun(a,b,.0012),[.0037,.0074,.0026],j%3?'#f4d08f':'#83411c','plastic',[-deg*a,deg*b,55*rnd()],5,3)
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
  function fruit(x,y,z,r,leaf){
   const orange=skin[Math.floor(rnd()*skin.length)]
   local([x,y,z],[rnd()*23-8,rnd()*360,rnd()*28-14],()=>{
    const outline=(u,t)=>{
     let a=u*tau,b=(t-.5)*pi*.996,h=r*cos(b)*(1+.016*cos(a*9)*cos(b)**2)
     return [h*sin(a),.926*r*sin(b)-.0035*pow(abs(sin(b)),26),h*cos(a)]
    }
    grid(19,14,outline,orange,'fruit')
    cyl([0,.926*r-.003,0],.013,.005,'#6e6b29','plastic',zero,6,.68)
    if(leaf){
     const petiole=[.012,.926*r+.012,0]
     rod([0,.926*r-.003,0],petiole,.004,'#756125','wood',6)
     const f=(t,u)=>{
      let q=pow(max(.0001,sin(pi*t)),.659)
      return [.012+t*.06,.926*r+.012+.019*sin(3.72*t)-.006*q*abs(u*2-1),.017*(u*2-1)*q+.01*sin(4.75*t)]
     }
     grid(7,4,f,'#478237','canopy',true)
     wire(arc(7,t=>f(t,.5)),.0013,'#99ba49','plastic',7,4)
    }
   })
  }
  for(let row=-1;row<=1;row++)for(let i=-1;i<=1;i++){
   const r=.042+rnd()*.0029
   fruit(i*.089,.018+r*.909,.094*row,r,false)
  }
  for(const a of sides)for(const b of sides)fruit(a*.045,.116,b*.049,.044+.002*rnd(),a>0||b<0)
  fruit(.002,.173,0,.045,true)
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
    for(let i=1;i<points.length;i++)rod([...points[i-1],z],[...points[i],z],d,c,'plastic',8)
    for(let pt of points)ball([...pt,z],[d,d,d],c,'plastic',zero,7,5)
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

}
