// Moonrise tearoom. Local origin is the centre of the finished stone deck.
function makeMoonLodge(T,parent,env){
 const {sin,cos,PI:pi,pow,abs,min,max,hypot,sqrt,exp,floor}=Math,tau=2*pi
 const v=(...p)=>new T.Vector3(...p),colour=c=>c?.isColor?c.clone():new T.Color(c)
 const sides=[-1,1],up=v(0,1,0),out=v(0,0,1),group=new T.Group()
 group.name='月照茶寮';group.position.set(.55,2.56,-1);parent.add(group)
 let seed=83891
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const canvas=(w,h,draw)=>{
  const c=document.createElement('canvas');c.width=w;c.height=h
  draw(c.getContext('2d'),w,h)
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
  return tex
 }
 const oak=canvas(512,256,(ctx,w,h)=>{
  ctx.fillStyle='#f8f6f1';ctx.fillRect(0,0,w,h)
  for(let i=0;i<760;i++){
   let y=h*rand()
   ctx.beginPath()
   for(let x=0;x<=w;x+=4){
    let f=tau*x/w
    ctx.lineTo(x,y+2.1*sin(f*2+.019*y)+1.3*cos(.059*y+4*f)+.35*sin(7*f+y)+rand()*.35)
   }
   ctx.lineWidth=.25+rand()**5*2.5;ctx.strokeStyle='rgba(86,34,7,'+(.021+rand()*.14)+')';ctx.stroke()
  }
  // Closed growth rings around a few old knots in the cedar.
  for(const [x,y,k] of [[88,45,1.],[208,182,.88],[377,107,.64],[426,220,.79]]){
   for(let j=0;j<13;j++){
    const width=k*(5+j*4.14),depth=(1+.58*j)*k
    ctx.beginPath()
    for(let h=0;h<=60;h++){
     const a=tau*h/60
     ctx.lineTo(x+cos(a)*width,y+sin(a)*depth*(.9+.18*cos(a))+.33*sin(3*a+j*.71)+.42*cos(2*a))
    }
    ctx.closePath()
    ctx.strokeStyle='rgba(94,42,13,'+(.17-.008*j)+')';ctx.lineWidth=j===0?1.45:.64;ctx.stroke()
   }
  }
 })
 const stoneNoise=canvas(256,256,(ctx,w,h)=>{
  const im=ctx.createImageData(w,h)
  for(let j=0;j<w*h;j++){
   let r=223+32*rand()-38*rand()**8
   im.data.set([r,r,r,255],4*j)
  }
  ctx.putImageData(im,0,0)
 })
 // A second firing gives the slate glints, broad smoke stains, pinholes
 // and mottled mineral blooms. Bake once; all eaves share one mip chain.
 const fired=canvas(512,512,(ctx,w,h)=>{
  const im=ctx.createImageData(w,h)
  let state=36071
  const hash=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const octave=n=>{
   const tile=Float32Array.from({length:n*n},()=>hash()-.5)
   return (x,y)=>{
    const i=floor(x*=n),j=floor(y*=n),e=(i+1)%n,s=(j+1)%n
    x-=i;y-=j;x*=x*(3.-2.*x);y*=y*(3.-2.*y)
    return (tile[i+j*n]*(1-x)+tile[e+j*n]*x)*(1-y)+(tile[i+s*n]*(1-x)+tile[e+s*n]*x)*y
   }
  }
  const base=octave(5),lo=octave(17),hi=octave(54)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const x=i/w,y=j/h,grain=hash()
   const cloud=base(x,y)*.51+.34*lo(x,y)+.15*hi(x,y)
   const bloom=max(0,min(1,(cloud+.08*grain-.236)*6.2))
   const q=210+cloud*89+25*grain-31*hash()**9
   im.data.set([q-7+17*bloom,q+6*bloom,q-18*bloom,255],4*(j*w+i))
  }
  ctx.putImageData(im,0,0)
 })
 const std=(args={})=>new T.MeshStandardMaterial({vertexColors:true,roughness:.74,...args})
 const wood=std({map:oak,roughness:.61}),stone=std({map:stoneNoise,roughness:.86}),metal=std({metalness:.41,roughness:.36})
 const plain=std(),glaze=std({roughness:.38,metalness:.055}),roof=std({roughness:.467,metalness:.062,side:T.DoubleSide,map:fired})
 const paper=std({emissive:0xff7823,roughness:.88}),flame=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const gold=0xe9ac55,bronze=0xb87233,brass=0xffd899,ink=0x27394c,jade=0x3e8278
 const woodDark=0x582f2d,cedar=0x9c5538,chestnut=0x7b4131,pine=0xc78046,verm=0xbb3627
 // Material response is evaluated in lodge space. No extra lights,
 // point-light passes, render targets or per-frame texture uploads.
 const flutter={value:new T.Vector4()}
 const ambience={value:new T.Vector3(0,0,0)}
 function finishSurface(mat,clay){
  mat.customProgramCacheKey=()=>clay?'fired-slate-25':'oiled-cedar-25'
  mat.onBeforeCompile=sh=>{
   sh.uniforms.lodgeAir=ambience;sh.uniforms.flutter=flutter
   const header='varying vec3 timberP; uniform vec3 lodgeAir;uniform vec4 flutter;\n'
   sh.vertexShader=header+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntimberP=position;')
   sh.fragmentShader=header+sh.fragmentShader
   const surface=clay?`
    // Clouds of iron oxide, damp patches and edge-polished ceramic.
    vec3 m=timberP;
    float patina=.47+.31*sin(m.y*10.3+m.z*6.3+.6*sin(12.*m.x))*sin(m.x*6.77+1.7*m.z)+.17*sin(m.z*18.+m.x*9.8-m.y*12.28);
    float speck=smoothstep(.73,.945,patina)*smoothstep(.021,.12,diffuseColor.g);
    diffuseColor.rgb*=mix(vec3(.74,.794,.828),vec3(1.128,1.22,1.16),patina);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.112,.144,.094),speck*.49);
    float wear=smoothstep(.036,.16,diffuseColor.b);
   `:`
    // Bring out the variation of the pores and a worn strip under the rail.
    float grain=mix(.908,1.075,sin(timberP.x*8.+0.32*timberP.z)*.5+.5);
    float longGrain=.5+.5*sin(dot(timberP,vec3(49.733,13.17,71.939))+1.22*sin(2.39*timberP.y));
    diffuseColor.rgb*=grain*(.92+.11*longGrain);
    float apron=smoothstep(.274,.79,timberP.y)* (1.-smoothstep(1.34,1.722,timberP.y));
    diffuseColor.rgb*=mix(vec3(.941,.894,.89),vec3(1.067,1.085,1.041),apron);
   `
   sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+surface)
   if(clay)sh.fragmentShader=sh.fragmentShader.replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=clamp(.638-.165*wear-.094*patina+.148*speck,.295,.776);
   `)
   const bounce=clay?`
    float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
    vec3 nw=inverseTransformDirection(normal,viewMatrix);
    float above=smoothstep(-.25,.54,nw.y);
    vec3 delta=m-vec3(sign(m.x)*1.248,1.546,1.197);
    delta.xz-=(m.x<0.?flutter.xy:flutter.zw);
    float halo=exp(-dot(delta,delta)*3.5);
    outgoingLight+=vec3(.036,.057,.085)*wear*above*(.07+.71*rim)*(.51+.52*lodgeAir.x);
    outgoingLight+=vec3(.19,.059,.011)*halo*(1.-.76*above)*(.13+.78*lodgeAir.x+.24*lodgeAir.y)*lodgeAir.z;
   `:`
    vec3 nearLamp=timberP-vec3(sign(timberP.x)*1.248,1.54,1.197);
    nearLamp.xz-=(timberP.x<0.?flutter.xy:flutter.zw);
    vec3 nLight=inverseTransformDirection(normal,viewMatrix);
    float incidence=clamp(dot(nLight,-normalize(nearLamp)),0.,1.);
    float glow=exp(-3.89*dot(nearLamp,nearLamp))*lodgeAir.z*(.224+.865*incidence);
    float v=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    outgoingLight+=vec3(.29,.096,.021)*glow*(.104+.89*lodgeAir.x+.27*lodgeAir.y);
    outgoingLight+=vec3(.039,.022,.012)*v*v*apron*(.31+.53*lodgeAir.x);
   `
   sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',bounce+'\n#include <opaque_fragment>')
  }
 }
 finishSurface(roof,true);finishSurface(wood,false)
 const batches=new Map(),lib=new Map()
 let dest=group,matrix=new T.Matrix4()
 const rot=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
 const asQ=q=>!q?new T.Quaternion():q.isQuaternion?q:rot(...q)
 const transform=(p,s,q)=>new T.Matrix4().compose(p,asQ(q),s)
 function local(p,q,fn){
  const save=matrix
  matrix=save.clone().multiply(transform(p,v(1,1,1),q));fn();matrix=save
 }
 const get=(k,fn)=>{if(!lib.has(k))lib.set(k,fn());return lib.get(k)}
 const polar=(r,y,a)=>v(r*sin(a),y,r*cos(a))
 const unit=v(1,1,1)
 function add(g,m,c,p=v(),s=unit,q){
  if(!batches.has(dest))batches.set(dest,new Map())
  const map=batches.get(dest)
  if(!map.has(m))map.set(m,{pos:[],normal:[],color:[],uv:[],indices:[]})
  const b=map.get(m),base=b.pos.length/3,attrs=g.attributes
  const tr=matrix.clone().multiply(transform(p,s,q)),nMat=new T.Matrix3().getNormalMatrix(tr)
  const pc=v(),nn=v(),co=colour(c),a=attrs.position,uv=attrs.uv
  for(let i=0;i<a.count;i++){
   pc.fromBufferAttribute(a,i).applyMatrix4(tr);nn.fromBufferAttribute(attrs.normal,i).applyNormalMatrix(nMat)
   b.pos.push(pc.x,pc.y,pc.z);b.normal.push(nn.x,nn.y,nn.z)
   const light=attrs.color?attrs.color.getX(i):1.
   // A soft occlusion gradient at the floor edge and beneath the roof.
   const falloff=m===wood&&dest===group?
    1-.28*exp(-((pc.y-1.875)**2)/.009)-.23*pow(min(1,hypot(pc.x,pc.z)/1.51),2)*exp(-pc.y*pc.y*5):1
   b.color.push(co.r*light*falloff,co.g*light*falloff,co.b*light*falloff)
   if(m===wood){
    const x=a.getX(i)*s.x,y=a.getY(i)*s.y,z=a.getZ(i)*s.z
    if(s.y>s.x&&s.y>s.z)b.uv.push(y*.73,(x+z)*1.8)
    else if(s.z>s.x)b.uv.push(z*.73,(x+y)*1.8)
    else b.uv.push(x*.73,(z+y)*1.8)
   }else if(m===roof)b.uv.push((pc.x+.28*pc.y)*1.05,(pc.z-.56*pc.y)*1.32)
   else if(m===stone)b.uv.push(1.9*(pc.x+.48*pc.y),1.9*(pc.z+.61*pc.y))
   else b.uv.push(uv?uv.getX(i):0,uv?uv.getY(i):0)
  }
  if(g.index){for(const i of g.index.array)b.indices.push(i+base)}
  else for(let i=0;i<a.count;i++)b.indices.push(i+base)
 }
 function flush(){
  for(const [node,materials] of batches)for(const [m,b] of materials){
   const g=new T.BufferGeometry()
   for(const [key,data,k] of [['position',b.pos,3],['normal',b.normal,3],['color',b.color,3],['uv',b.uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(data,k))
   g.setIndex(b.indices)
   const o=new T.Mesh(g,m);node.add(o)
   o.castShadow=node!==moonHang&&!m.transparent&&m!==flame&&m!==paper&&!m.isMeshBasicMaterial
   o.receiveShadow=!m.transparent&&!m.isMeshBasicMaterial
  }
  batches.clear();lib.clear()
 }
 const cube=new T.BoxGeometry()
 const box=(x,y,z,a,b,d,c,m=wood,q)=>add(cube,m,c,v(x,y,z),v(a,b,d),q)
 function ball(p,size,c,m=plain,n=9,h=6,q){
  add(get('s'+n+'_'+h,()=>new T.SphereGeometry(.5,n,h)),m,c,p,size,q)
 }
 function drum(p,r,h,c,m=wood,n=14,top=1,q){
  add(get('d'+n+'_'+top,()=>new T.CylinderGeometry(top,1,1,n)),m,c,p,v(r,h,r),q)
 }
 function line(a,b,r,c,m=wood,n=6,top=1){
  let d=b.clone().sub(a)
  drum(a.clone().lerp(b,.5),r,d.length(),c,m,n,top,new T.Quaternion().setFromUnitVectors(up,d.normalize()))
 }
 function ring(p,r,b,c,m=metal,n=48,q,segments=6){
  add(new T.TorusGeometry(r,b,segments,n),m,c,p,unit,q)
 }
 function curve(pts,r,c,m=metal,n=6,steps=pts.length*2){
  add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),steps,r,n,false),m,c)
 }
 function lathe(p,profile,c,m=glaze,n=20){
  add(new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),n),m,c,p)
 }
 function taper(pts,rs,c,m=glaze,steps=18){
  const path=new T.CatmullRomCurve3(pts),axis=path.computeFrenetFrames(steps,false)
  grid(10,steps,(u,f,i,j)=>{
   const w=f*(rs.length-1),k=min(rs.length-2,floor(w)),r=rs[k]+(rs[k+1]-rs[k])*(w-k)
   const p=path.getPointAt(f).addScaledVector(axis.normals[j],r*cos(tau*u)).addScaledVector(axis.binormals[j],r*sin(tau*u))
   return [p,1]
  },m,c,true)
 }
 function grid(nx,ny,fn,m,c,flip=false){
  const ps=[],cs=[],idx=[],g=new T.BufferGeometry()
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const [p,k]=fn(i/nx,j/ny,i,j)
   ps.push(p.x,p.y,p.z);cs.push(k,k,k)
   if(i&&j){
    const a=j*(nx+1)+i,b=a-1,d=a-1-nx,e=d-1
    if(flip)idx.push(e,d,b,b,d,a)
    else idx.push(e,b,d,b,a,d)
   }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('color',new T.Float32BufferAttribute(cs,3))
  g.setIndex(idx);g.computeVertexNormals()
  add(g,m,c)
 }
 const radial=canvas(128,128,(ctx,w,h)=>{
  const g=ctx.createRadialGradient(64,64,0,64,64,64)
  for(const [pos,a] of [[0,1],[.1,.83],[.24,.53],[.43,.23],[.73,.046],[1,0]])g.addColorStop(pos,'rgba(255,255,255,'+a+')')
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
 })
 const ao=new T.MeshBasicMaterial({map:radial,vertexColors:true,color:0x200f0c,transparent:true,opacity:.82,depthWrite:false})
 const plane=new T.PlaneGeometry(1,1)
 function shadow(x,y,z,w,h){add(plane,ao,0xffffff,v(x,y,z),v(w,h,1),[-pi/2,0,0])}
 // Silk lanterns cast a muted, scalloped pool that moves with their sway.
 const caustic=canvas(256,256,(ctx,w,h)=>{
  const image=ctx.createImageData(w,h)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   let x=(i-128)/128,y=(j-128)/128,r=hypot(x,y),a=Math.atan2(y,x)
   const m=(.5+.5*cos(8*a+.084*sin(12*r)))**5
   const light=max(0,1-r*r)**2*(1-.48*m*r)*(.93+.07*cos(6*pi*r))
   image.data.set([255,202,127,255*light],(w*j+i)*4)
  }
  ctx.putImageData(image,0,0)
 })
 const washes=[]
 function lightPool(x,y,z,w,d,amount,phase){
  const mat=new T.MeshBasicMaterial({map:caustic,color:0xffaa54,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const patch=new T.Mesh(plane,mat)
  group.add(patch);patch.position.set(x,y,z);patch.scale.set(w,d,1)
  patch.rotation.x=-pi/2
  washes.push({patch,x,z,amount,phase})
 }
 lightPool(.788,.003,.647,.74,.592,.155,1)
 lightPool(-.789,.312,-.311,.18,.154,.29,2)
 lightPool(-.96,.003,.87,.69,.89,.166,3)
 lightPool(.985,.003,.873,.62,.872,.14,4)
 const glows=[]
 function halo(node,p,size,c,alpha){
  const mat=new T.SpriteMaterial({color:c,map:radial,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})
  const sp=new T.Sprite(mat);sp.scale.set(size,size,1);sp.position.copy(p);if(node===group)sp.position.applyMatrix4(matrix);node.add(sp);glows.push([sp,alpha])
 }

 // Four separate tiled skirts meet at the swept hips. Each course has a
 // shadowed head lap, a concave pan and a raised roll over the side joint.
 const hip=.349,run=1.472,half=1.664,ridge=.65
 const width=t=>ridge+(half-ridge)*pow(max(0,(t-hip)/(1-hip)),.893)
 const slope=t=>2.022+1.32*pow(1-min(t,1),2.37)+.041*sin(pi*t)
 // A high saddle over a short ridge rolls into four long, swept edges.
 // The main skin and both side panels share exactly the same hip curve.
 const sweep=(x,t)=>.61*pow(abs(x)/half,2.83)*pow(t,1.15)+.121*pow(abs(x)/width(t),3.05)*pow(1-t,2.46)
 const cast=(x,y,z)=>{const f=pow(abs(x*z)/(half*run),3.44);return v(x*(1+.051*f),y+.034*f,z*(1+.068*f))}
 const front=(x,t)=>cast(x,slope(t)+sweep(x,t),t*run)
 const flank=(z,t)=>cast(width(t),slope(t)+sweep(width(t),t)*pow(abs(z)/(t*run),2.88),-z)
 const truss=(t)=>front(width(t),t)
 const points=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
 const lift=(p,y)=>p.clone().add(v(0,y,0))
 const tileColors=[0x4c6066,0x586675,0x41566b,0x465b6b,0x526975,0x465763]
 function tiled(side){
  let count=side?26:30,r=side?run:half,first=side?hip:0,N=side?8:14
  let bound=t=>side?t*run:width(t),surf=side?flank:front
  let getPoint=(u,t)=>surf(min(bound(t),max(-bound(t),u)),t)
  let fascia=points(30,f=>surf((2*f-1)*r,1))
  // Dark board backing and carved eave courses.
  grid(count,12,(a,b)=>{
   const t=first+(1-first)*b
   return [lift(surf((a*2-1)*bound(t),t),-.049),.91-.27*(1-b)]
  },roof,0x593124,true)
  curve(fascia.map(p=>lift(p,-.051)),.051,woodDark,wood,7,26)
  curve(fascia.map(p=>lift(p,-.087)),.011,bronze,metal,5,35)
  curve(fascia.map(p=>lift(p,-.109)),.017,0x323b38,wood,5,35)
  curve(fascia.map(p=>lift(p,-.012)),.03,ink,roof,6,36)
  for(let i=0;i<count;i++){
   let l=(i*2/count-1)*r,w=2*r/count,mid=l+w*.5
   const tint=tileColors[floor(rand()*tileColors.length)]
   let u=[0,.155,.256,.5,.744,.845,1]
   const relief=[.011,.018,.041,.056,.041,.018,.011]
   const shade=[.424,.656,1.077,1.26,1.035,.767,.424]
   for(let j=0;j<N;j++){
    let a=first+(1-first)*(j/N),b=first+(1-first)*((j+1)/N)
    if(abs(mid)-w*.51>bound(b))continue
    const variance=.86+rand()*.319
    grid(6,3,(_,f,h,k)=>{
     const t=a+(b-a)*[0,.19,1,1][k]
     const p=getPoint(l+w*u[h],t)
     p.y+=relief[h]+[.000,.004,.014,-.003][k]+.0023*cos(i*.4+h*.51+j*.773)
     const weather=1.+.056*sin(mid*8.+t*11.)+.054*cos(mid*19.+t*7.6)
     const edge=.874+.16*abs(mid)/r+.08*b
     return [p,variance*shade[h]*[.431,.966,1.158,.236][k]*weather*edge]
    },roof,tint)
   }
   let lip=surf(mid,1),axis=side?v(1,0,0):out
   let c=lift(lip,.027).addScaledVector(axis,.008)
   line(c.clone().addScaledVector(axis,-.039),c,.039,0x2a394c,glaze,8)
   line(c,c.clone().addScaledVector(axis,.0065),.029,0x4c6478,glaze,8)
   const cap=c.clone().addScaledVector(axis,.009)
   line(cap,cap.clone().addScaledVector(axis,.003),.019,0x2a3748,glaze,6)
   if(i%2===1)ball(cap.clone().addScaledVector(axis,.004),v(.018,.018,.018),bronze,metal,5,3)
   // Scalloped drip beneath the concave channel between two barrel tiles.
   if(i!==0){
    const p=lift(surf(l,1),-.004).addScaledVector(axis,.005)
    const q=side?[0,pi/2,pi/4]:[0,0,pi/4]
    box(p.x,p.y,p.z,.041,.041,.03,0x516576,glaze,q)
   }
   if(i%2===0){
    const end=lift(lip,-.094).addScaledVector(axis,-.078)
    const start=lift(getPoint(mid,.726),-.092)
    line(start,end,.033,cedar,wood,6)
    line(end,end.clone().addScaledVector(axis,.016),.036,gold,metal,6)
   }
  }
 }
 for(const yaw of [0,pi])local(v(),[0,yaw,0],()=>{
  tiled(false);tiled(true)
  // Painted gable: recessed planks, fan-shaped rafters, a gilt vent.
  const foot=slope(hip),gx=ridge+.002
  for(let i=-8;i<=8;i++){
   let z=i*.067
   let h=front(gx,(abs(z)+.015)/run).y-foot
   box(gx-.032,foot+h/2,z,.056,max(.014,h),.068,i%3===0?woodDark:chestnut)
  }
  box(gx,foot+.015,0,.095,.078,1.15,woodDark)
  box(gx+.041,foot+.049,0,.042,.021,1.124,gold,metal)
  box(gx,foot+.46,0,.093,.927,.069,woodDark)
  for(let sign of sides){
   const arc=points(14,t=>v(gx,front(gx,t*hip).y,sign*t*hip*run))
   curve(arc,.058,ink,roof,8,16)
   curve(arc.map(p=>p.clone().add(v(.034,-.048,0))),.016,bronze,metal,6,14)
   for(let j=1;j<6;j++){
    const z=.091*j
    let a=v(gx+.026,foot+.05,sign*z*.65),b=v(gx+.026,slope(z/run)-.095,sign*z)
    line(a,b,.016,pine,wood,6)
   }
   const wing=points(15,f=>truss(hip+(1-hip)*f))
   for(const p of wing)p.z*=sign
   const tail=wing.at(-1)
   let spire=wing.map((p,i)=>lift(p,.076+.022*i/15+.096*pow(i/15,7)))
   spire.push(tail.clone().add(v(.048,.323,.047*sign)))
   let border=wing.map((p,i)=>lift(p,.007+.066*pow(i/15,6)))
   curve(border,.074,ink,roof,8,23)
   curve(spire,.044,0x475d6c,glaze,8,28)
   for(let flip of sides){
    const edge=spire.map((p,i)=>p.clone().add(v(.036*flip,-.033,-.036*sign*flip)))
    curve(edge,.009,0x7b9299,glaze,5,27)
   }
   // Folded swallowtail beneath each corner. Raised crest and hanging bell.
   grid(3,15,(f,g,i,j)=>{
    const p=border[j].clone().lerp(spire[j],f)
    return [p,.65+.39*f]
   },roof,ink)
   let tip=spire.at(-1)
   line(tip.clone().add(v(0,-.035,0)),tip.clone().add(v(.028,.102,.024*sign)),.053,0x253649,glaze,9,.08)
   line(tip.clone().add(v(.017,.06,.015*sign)),tip.clone().add(v(.035,.136,.03*sign)),.018,gold,metal,8,.06)
   // A single cast scroll is seated in the ridge, replacing separate ornaments.
   const profile=[[0,0],[.081,.02],[.122,.068],[.126,.112],[.105,.146],[.066,.159],[.034,.14],[.03,.102],[.053,.081],[.079,.083]]
   const curlBase=spire[10]
   const curl=profile.map(([x,y])=>curlBase.clone().add(v(x*.69,y-.02,x*.69*sign)))
   curve(curl,.024,0x415b70,glaze,8,16)
   line(curl[4],spire[12],.036,ink,glaze,7,.75)
   ball(curl.at(-1),v(.049,.049,.049),bronze,metal,7,4)
   ball(spire[0],v(.147,.151,.137),0x34475b,glaze,9,5)
   const rib=wing.map((p,i)=>p.clone().add(v(.041,.043+.086*(i/15)**6,-.036*sign)))
   curve(rib,.008,0x829498,glaze,4,18)
   // The two rafters forming a corner curve upward from the projecting
   // bracket. Both are seated underneath the tiled side panels.
   for(const q of [-1,1]){
    const beam=wing.slice(6).map((p,k)=>p.clone().add(v(q*.042,-.138-.025*sin(.35*k),-sign*q*.04)))
    curve(beam,.042,woodDark,wood,7,14)
    curve(beam.map(p=>lift(p,-.032)),.012,0xb06d36,wood,5,13)
    const finish=beam.at(-1)
    line(finish,finish.clone().add(v(.033,.058,.035*sign)),.046,0xbd8c4e,metal,7,.83)
   }
   let bp=tail.clone().add(v(-.05,-.105,-sign*.05))
   line(bp,lift(bp,-.173),.008,woodDark)
   lathe(lift(bp,-.253),[[.069,0],[.07,.012],[.057,.025],[.048,.079],[.03,.094],[.012,.102]],bronze,metal,12)
   ring(lift(bp,-.247),.07,.005,gold,metal,12,[pi/2,0,0],4)
   ball(lift(bp,-.275),v(.034,.052,.034),gold,metal,7,4)
   line(lift(bp,-.28),lift(bp,-.38),.005,verm)
   ball(lift(bp,-.385),v(.039,.12,.022),verm,plain,6,4)
  }
  const vent=v(gx+.079,foot+.254,0)
  drum(vent,.156,.022,woodDark,wood,24,1,[0,0,-pi/2])
  ring(vent.clone().add(v(.012,0,0)),.133,.015,gold,metal,20,[0,pi/2,0])
  for(let i=0;i<5;i++)ball(vent.clone().add(v(.024,.061*sin(i*tau/5),.061*cos(i*tau/5))),v(.025,.067,.067),gold,metal,7,4)
 })
 // Gently turned main ridge over a pair of sculpted cloud finials.
 const crown=points(26,a=>v((2*a-1)*.708,3.36+.152*pow(abs(2*a-1),3.46),0))
 curve(crown,.108,ink,roof,10,32)
 curve(crown.map(p=>lift(p,.088)),.047,0x47596c,glaze,8,32)
 for(const s of sides){
  curve(crown.map(p=>p.clone().add(v(0,.019,.101*s))),.018,bronze,metal,6,33)
  const bead=(x,y,z=0)=>v(s*x*.72,y+.083*pow(max(0,x-.632)/.611,2),z)
  const crest=[[.48,3.41],[.638,3.441],[.792,3.491],[.97,3.546],[1.098,3.631],[1.179,3.707],[1.239,3.828]]
  taper(crest.map(a=>bead(...a)),[.023,.052,.099,.127,.114,.071,.043,.02,.002],0x34495f)
  ball(bead(1.024,3.575),v(.258,.227,.252),0x34495f,glaze,14,8)
  for(const z of sides){
   ring(bead(1.018,3.575,.115*z),.048,.011,gold,metal,16)
   ball(bead(1.018,3.575,.126*z),v(.034,.034,.017),brass,metal,7,4)
   curve([bead(.571,3.425,.084*z),bead(.79,3.482,.142*z),bead(.937,3.527,.121*z),bead(.993,3.489,.128*z)],.012,bronze,metal,6,13)
   taper([bead(.751,3.452,.029*z),bead(.916,3.54,.08*z),bead(1.058,3.676,.042*z),bead(1.063,3.755,.00)], [.037,.045,.031,.004],0x567288,glaze,12)
  }
  taper([bead(1.06,3.493),bead(1.148,3.526),bead(1.209,3.597),bead(1.222,3.672)], [.044,.06,.036,.001],0x40576d,glaze,12)
  }
 lathe(v(0,3.47,0),[[.124,0],[.124,.038],[.081,.056],[.055,.086],[.092,.132],[.1,.174],[.076,.216],[.029,.26],[.014,.29],[0,.367]],gold,metal,16)
 ring(v(0,3.575,0),.087,.014,ink,glaze,16,[pi/2,0,0],5)
 for(let j=0;j<8;j++)local(v(),[0,j*pi/4,0],()=>{
  ball(v(0,3.568,.091),v(.059,.111,.046),0x4a7d77,glaze,6,5,[-.46,0,0])
 })


 // Cut granite podium. Radial joints on each course are staggered.
 const cloudStone=[0xb7a491,0xc4b39e,0xbdab94,0xd1bea2,0xb1a392,0xc6b59e]
 drum(v(0,-.273,0),1.645,.474,0x726058,stone,36)
 for(const [rad,h,y,tint] of [[1.82,.09,-.464,0x8c7c72],[1.733,.052,-.374,0xb6a391],[1.777,.031,-.213,0xb09f8e],[1.794,.053,-.153,0xa09385]]){
  drum(v(0,y,0),rad,h,tint,stone,36,.994)
 }
 for(let i=0;i<24;i++){
  for(const [offset,inner,outer,y,h] of [[.5,1.615,1.716,-.348,.132],[0,1.457,1.831,-.129,.128]]){
   const d=.008
   const profile=[[inner,y],[outer-d,y],[outer,y+d],[outer,y+h-d],[outer-d,y+h],[inner+.004,y+h],[inner,y+h-d],[inner,y]]
   add(new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),3,(i+offset)*pi/12+.002,pi/12-.0038),stone,cloudStone[floor(rand()*cloudStone.length)])
  }
 }
 drum(v(0,-.032,0),1.469,.048,woodDark,wood,60)
 for(let i=-11;i<=11;i++){
  let z=i*.126
  grid(10,4,(f,g,k,l)=>{
   let b=z+.126*(g-.5)
   let x=(f*2-1)*sqrt(1.464**2-b*b)
   return [v(x,-.001,b),(.76+.24*sin(g*pi))*(1-.35*pow(abs(f*2-1),4))]
  },wood,colour([0xc78c53,0xd09560,0xb57647,0xc7854d,0xc2854e][floor(rand()*5)]))
 }
 for(let r of [1.412,1.436,1.547])ring(v(0,-.002,0),r,.006,r>1.5?bronze:gold,metal,72,[pi/2,0,0],4)
 for(let i=0;i<24;i++){
  const a=(i+.5)*pi/12
  box(sin(a)*1.62,.0003,cos(a)*1.62,.047,.003,.047,bronze,metal,[0,a+pi/4,0])
 }
 // Engraved brass petals in the worn strip just inside the granite.
 for(let i=0;i<20;i++){
  const a=tau*(i+.5)/20
  const radius=1.358
  local(polar(radius,.00012,a),[0,a,0],()=>{
   const petal=[[-.067,-.009],[-.041,.009],[0,.03],[.041,.009],[.067,-.009],[.021,-.005],[0,-.022],[-.021,-.005],[-.067,-.009]]
   curve(petal.map(([x,z])=>v(x,0,z)),.0024,bronze,metal,3,12)
   box(0,0,0,.015,.001,.015,gold,metal,[0,pi/4,0])
  })
 }
 const X=1.071,Z=.904,headroom=.114
 for(const s of sides)for(const q of sides){
  local(v(X*s,0,Z*q),[0,0,0],()=>{
   shadow(0,.002,0,.61,.64)
   lathe(v(),[[.16,0],[.16,.033],[.148,.047],[.124,.047],[.113,.071],[.131,.11],[.128,.134],[.142,.152],[.138,.173],[.088,.174]],0xc8b199,stone,12)
   drum(v(0,.926+headroom*.5,0),.085,1.547+headroom,cedar,wood,20,.9)
   for(let y of [.185,.221,1.47+headroom,1.512+headroom]){
    drum(v(0,y,0),y>1?.091:.097,.019,gold,metal,14)
   }
   drum(v(0,.204,0),.094,.029,woodDark,wood,16)
   lathe(v(),[[.088,.222],[.087,.247],[.098,.255],[.1,.267],[.088,.278],[.088,.303],[.082,.322]],woodDark,wood,16)
   drum(v(0,.262,0),.101,.007,bronze,metal,16)
   drum(v(0,.295,0),.09,.021,0x38706a,glaze,16)
   for(let i=0;i<8;i++)local(v(),[0,tau*i/8,0],()=>{
    box(0,.339,.085,.027,.027,.006,bronze,metal,[0,0,pi/4])
    box(0,.339,.089,.013,.013,.004,brass,metal,[0,0,pi/4])
   })
   local(v(0,headroom,0),null,()=>{
   drum(v(0,1.489,0),.087,.034,0x48897d,glaze,16)
   // Alternating inverted blocks carry the two crossing purlins.
   box(0,1.547,0,.219,.068,.203,woodDark)
   box(0,1.593,0,.193,.056,.186,pine)
   for(let j=0;j<2;j++)local(v(0,j*.079,0),[0,j*pi/2,0],()=>{
    box(0,1.649,0,.436,.074,.127,cedar)
    box(0,1.683,0,.48,.018,.151,gold,metal)
    for(const k of sides){
     box(.181*k,1.693,0,.106,.082,.155,chestnut)
     box(.196*k,1.716,0,.145,.054,.153,jade,glaze)
     box(.188*k,1.601,0,.127,.054,.121,pine,wood,[0,0,k*.42])
    }
   })
   const far=v(s*.375,1.818,q*.349)
   line(v(0,1.565,0),far,.069,chestnut,wood,8)
   line(far,lift(far,.115),.074,pine,wood,8)
   box(far.x,1.894,far.z,.174,.036,.174,woodDark,wood,[0,pi/4,0])
   box(far.x,1.921,far.z,.146,.022,.146,gold,metal,[0,pi/4,0])
   box(far.x,1.988,far.z,.116,.135,.116,cedar,wood,[0,pi/4,0])
   line(v(s*.188,1.754,q*.18),v(s*.507,2.104,q*.461),.041,woodDark,wood,7)
   line(v(s*.299,1.823,q*.238),v(s*.527,2.08,q*.493),.014,gold,metal,5)
   box(.02*s,1.757,.021*q,.212,.144,.212,cedar)
   })
  })
 }
 // Carved friezes and pierced geometric balusters. Front bay stays clear.
 for(let i=0;i<4;i++){
  let l=i%2?Z:X,d=i%2?X:Z
  local(v(),[0,i*pi/2,0],()=>local(v(0,0,d),null,()=>{
   local(v(0,headroom,0),null,()=>{
   box(0,1.805,0,2*l+.602,.136,.18,chestnut)
   box(0,1.755,.093,2*l+.527,.021,.025,gold,metal)
   box(0,1.811,.091,2*l+.543,.064,.018,0x346664,glaze)
   box(0,1.866,.111,2*l+.514,.025,.062,pine)
   for(const sign of sides){
    for(let h=0;h<4;h++){
     let a=.111-h*.016
     box((l-.09-h*.059)*sign,1.505+h*.052,0,a,.064,.104,h%2?cedar:pine)
     box((l-.09-h*.059)*sign,1.514+h*.052,.054,.038,.031,.012,brass,metal,[0,0,pi/4])
    }
    box((l-.152)*sign,1.692,0,.351,.077,.071,chestnut)
    for(let j=1;j<=3;j++)box(sign*(l-.125-j*.103),1.811,.11,.033,.033,.014,gold,metal,[0,0,pi/4])
    // A pair of cut cloud tails in the painted frieze, clear of the aperture.
    const detail=[[.005,.003],[.105,.008],[.165,.012],[.193,.001],[.221,-.012],[.27,-.014],[.289,.003],[.276,.014],[.259,.007],[.267,-.003]]
    curve(detail.map(([x,y])=>v(x*sign,1.81+y,.106)),.0047,0xf2bc69,metal,4,19)
    box(.346*sign,1.811,.107,.033,.033,.012,gold,metal,[0,0,pi/4])
   }
   box(0,1.694,0,2*l-.317,.041,.085,woodDark)
   for(const q of sides)box(0,1.791,.094*q,2*l-.076,.048,.031,cedar)
   box(0,1.669,0,2*l-.385,.019,.066,pine)
   for(let j=-5;j<=5;j++){
    let x=j*(l-.287)/5
    box(x,1.735,0,.024,.072,.063,cedar)
   }
   })
   // Open carved cloud brackets underneath the tie beam.
   for(const side of sides){
    const curl=[[.066,1.375],[.115,1.477],[.163,1.511],[.277,1.53],[.349,1.607],[.496,1.67]]
    const profile=curl.map(([x,y])=>v(side*(l-x),y+headroom,0))
    curve(profile,.032,chestnut,wood,6,12)
    curve(profile.map(p=>p.clone().add(v(0,-.009,.028))),.0066,pine,wood,4,10)
    let p=v(side*(l-.292),1.601+headroom,.024)
    ring(p,.047,.012,cedar,wood,12,null,4)
    box(p.x,p.y,p.z,.041,.041,.017,gold,metal,[0,0,pi/4])
   }
   if(i===0||i===2)return
   box(0,.228,0,2*l-.13,.083,.097,woodDark)
   box(0,.26,0,2*l-.135,.014,.111,pine)
   box(0,.577,0,2*l-.064,.069,.108,cedar)
   box(0,.616,0,2*l-.064,.025,.124,pine)
   box(0,.526,0,2*l-.064,.036,.059,woodDark)
   for(let k=-3;k<=3;k++){
    let x=k*.237
    if(k!==3)box(x+.1185,.394,0,.036,.27,.052,cedar)
    for(const q of sides){
     box(x+.044*q,.441,0,.029,.151,.041,pine,wood,[0,0,-q*.657])
     box(x+.044*q,.342,0,.029,.151,.041,pine,wood,[0,0,q*.657])
    }
    box(x,.393,0,.054,.054,.048,gold,metal,[0,0,pi/4])
   }
  }))
 }
 local(v(0,headroom,0),null,()=>{
 box(0,1.907,0,2.395,.069,2.018,0x743f26)
 for(let i=-3;i<=3;i++)box(i*.304,1.856,0,.043,.064,1.825,pine)
 box(0,1.821,0,1.548,.039,1.268,woodDark)
 for(const r of [.437,.486,.608])ring(v(0,1.798,0),r,.011,gold,metal,24,[pi/2,0,0],4)
 })


 // A true open moon gate: the view through the centre is the lake.
 // Slender double rails with a fillet of brass trace the moon's rim.
 const wy=.933,wr=.716
 local(v(0,wy,-Z),null,()=>{
  for(const [radius,bead,tint,m,z] of [
   [wr,.047,chestnut,wood,0],[wr+.059,.017,woodDark,wood,0],
   [wr-.041,.014,pine,wood,.006],[wr+.017,.009,bronze,metal,.044],
   [wr+.044,.005,gold,metal,.023],[wr-.041,.005,gold,metal,.021]
  ])ring(v(0,0,z),radius,bead,tint,m,72,null,8)
  // Gilt bindings sit at the joints of the curved stave segments.
  for(let i=0;i<12;i++){
   let a=(i+.5)*tau/12
   local(v(wr*sin(a),wr*cos(a),0),[0,0,-a],()=>{
    box(0,0,0,.018,.106,.091,woodDark)
    box(0,0,.048,.015,.104,.008,bronze,metal)
    box(0,.007,.057,.024,.024,.012,gold,metal,[0,0,.7854])
   })
  }
  for(const sign of sides){
   const a=sign
   // Edge screens are openwork; there are no boards behind the fret.
   box(.819*a,-.033,0,.032,1.67,.061,chestnut)
   box(.955*a,-.033,0,.024,1.67,.052,pine)
   for(let j=-3;j<=3;j++){
    let y=j*.207-.011
    box(.887*a,y+.102,0,.144,.019,.045,chestnut)
    for(const k of sides){
     line(v(.884*a,y+.081*k,.008),v(.823*a,y,.008),.01,cedar)
     line(v(.89*a,y+.081*k,.008),v(.957*a,y,.008),.01,cedar)
    }
    box(.887*a,y,0,.028,.028,.027,bronze,metal,[0,0,pi*.25])
   }
   // A fine stepped frame echoes the quarter-circle at either shoulder.
   for(const q of sides){
    for(let j=0;j<3;j++){
     const x=.725-j*.151
     const y=sqrt(.773*.773-x*x)
     box(x*a,q*(.799+y)*.5,0,.016,.799-y,.026,chestnut)
     box((.822+x)*.5*a,q*y,0,.822-x,.019,.031,chestnut)
     box((x+.052)*a,q*(y+.046),0,.057,.059,.037,jade,glaze,[0,0,pi/4])
     box((x+.052)*a,q*(y+.046),.023,.027,.027,.007,gold,metal,[0,0,pi/4])
    }
   }
  }
  for(const y of [-.814,.805]){
   box(0,y,0,2.086,.064,.077,woodDark)
   box(0,y+.016,.032,2.1,.013,.026,pine)
   box(0,y-.025,.034,2.073,.005,.016,gold,metal)
  }
  box(0,-.9,0,2.114,.067,.114,cedar)
  for(let j=-8;j<=8;j++)box(j*.121,-.853,0,.024,.06,.039,woodDark)
 })

 // One cut-out pendant moon and small jade drops against real open sky.
 const moonInk=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const moonHang=new T.Group()
 group.add(moonHang);moonHang.position.set(-.172,wy+.682,-Z+.025)
 dest=moonHang
 line(v(),v(0,-.357,0),.0046,bronze,metal,5)
 ball(v(0,-.251,0),v(.031,.066,.031),jade,glaze,8,4)
 ring(v(0,-.337,0),.019,.004,gold,metal,12,null,5)
 local(v(.035,-.438,.006),[0,0,-.31],()=>{
  const radius=.096
  const crescent=new T.Shape()
  crescent.absarc(0,0,radius,.31*pi,1.69*pi,false)
  const xx=radius*cos(.31*pi),yy=radius*sin(.31*pi)
  crescent.bezierCurveTo(-.075,-yy*.99,-.075,yy*.99,xx,yy)
  const cutout=new T.ExtrudeGeometry(crescent,{depth:.011,bevelThickness:.0036,bevelSize:.0036,curveSegments:21,bevelSegments:2})
  const patina=[]
  for(let i=0;i<cutout.attributes.position.count;i++){
   const k=.79+.41*cutout.attributes.position.getY(i)/radius+.12*abs(cutout.attributes.normal.getZ(i))
   patina.push(k,k,k)
  }
  cutout.setAttribute('color',new T.Float32BufferAttribute(patina,3));add(cutout,moonInk,0xffcb76)
  const edge=points(29,t=>v(.092*cos(pi*(.316+t*1.368)),.092*sin(pi*(.316+t*1.368)),.015))
  curve(edge,.0032,gold,metal,4,29)
  ball(v(-.079,.003,.017),v(.012,.017,.009),jade,glaze,7,4)
 })
 for(let i of [-1,1]){
  let x=i*.121,h=i===1?.271:.409
  line(v(x,i===1?.026:-.05,0),v(x,-h,0),.0023,gold,metal,5)
  ball(v(x,-h,0),v(.025,.044,.025),jade,glaze,8,4)
  box(x,-h-.029,0,.018,.018,.012,brass,moonInk,[0,0,pi/4])
 }
 halo(moonHang,v(-.018,-.434,.031),.45,0xffbb59,.15)
 dest=group

 // The lantern frame and silk tassels pivot independently in the breeze.
 const silkMap=canvas(512,256,(ctx,w,h)=>{
  const sun=ctx.createLinearGradient(0,0,0,h)
  ;[[0,'#af2812'],[.15,'#f35518'],[.47,'#ffac3a'],[.76,'#ff7824'],[1,'#b93017']].forEach(([x,c])=>sun.addColorStop(x,c))
  ctx.fillStyle=sun;ctx.fillRect(0,0,w,h)
  // Hand-painted river ink has moved from the solid screen to the silk.
  // Opposite panels repeat so the brushwork joins around the cylinder.
  const circle=(x,y,r,c)=>{
   ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill()
  }
  for(let j=0;j<4;j++)circle(38+j*128,91,17,'#fff4bc')
  for(let layer=0;layer<3;layer++){
   const base=146+29*layer
   ctx.beginPath();ctx.moveTo(0,h)
   for(let x=0;x<=w;x+=2){
    const a=x*pi/64+2.1*layer
    const y=base-32*cos(a)+11*sin(2*a)+8*cos(3*a)+4*cos(a*11)+1.9*sin(26*a)
    ctx.lineTo(x,y)
   }
   ctx.lineTo(w,h);ctx.closePath()
   const wash=ctx.createLinearGradient(0,base-40,0,base+26)
   wash.addColorStop(0,['#dc341e','#ad2419','#7c141f'][layer])
   wash.addColorStop(1,['#ffce63','#ff9e38','#a42e12'][layer])
   ctx.fillStyle=wash;ctx.fill()
  }
  for(let i=0;i<4;i++){
   const x=79+128*i
   for(let j=0;j<3;j++){
    let a=x+10*j,b=76-8*j+4*(j%2)
    ctx.fillStyle='#852c1d'
    ctx.beginPath();ctx.moveTo(a-8,b-3);ctx.lineTo(a,b);ctx.lineTo(a+7,b-5);ctx.lineTo(a,b+3);ctx.fill()
   }
   for(let j=0;j<5;j++){
    ctx.fillStyle='#ffce6591';ctx.fillRect(x-15+cos(j*5.8)*12,174+j*7,10+j*1.5,1.7)
   }
  }
  for(let i=0;i<8;i++){
   const x=(i+.5)*w/8
   circle(x,45,4,'#ffdd98');circle(x,220,4,'#ffd591')
  }
  for(let y=0;y<256;y+=8){
   ctx.fillStyle='#7a1c1149';ctx.fillRect(0,y,w,1.3)
   ctx.fillStyle='#ffcea742';ctx.fillRect(0,y+2,w,1.1)
  }
 })
 const silk=new T.MeshBasicMaterial({map:silkMap,vertexColors:true,side:T.DoubleSide})
 silk.customProgramCacheKey=()=> 'lamp-paper-25'
 silk.onBeforeCompile=sh=>{
  sh.uniforms.lodgeAir=ambience
  sh.vertexShader='varying vec3 panel;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npanel=position;')
  sh.fragmentShader='varying vec3 panel;uniform vec3 lodgeAir;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float phi=atan(panel.x,panel.z);
   float bamboo=pow(.5+.5*cos(phi*8.),5.);
   float crown=1.-smoothstep(.005,.174,abs(panel.y+.34));
   float fiber=sin(344.*panel.y+2.*sin(phi*4.))*(1.-smoothstep(.002,.013,fwidth(panel.y)));
   float edge=pow(.5+.5*cos(phi-1.27),3.);
   diffuseColor.rgb*=.83+.24*crown-.235*bamboo+.059*fiber+.09*edge;
   diffuseColor.rgb+=vec3(.213,.116,.043)*crown*(.11+.89*lodgeAir.x)*lodgeAir.z*(1.-bamboo*.5);
  `)
 }
 const lamps=[]
 for(const s of sides){
  let x=s*1.248,z=1.197
  line(v(x,1.832+headroom,.94),v(x,1.828+headroom,z+.083),.037,cedar,wood,8)
  drum(v(x,1.798+headroom,z),.045,.054,gold,metal,10)
  const holder=new T.Group(),fringe=new T.Group()
  group.add(holder);holder.position.set(x,1.79+headroom,z)
  holder.add(fringe);fringe.position.y=-.585
  lamps.push({holder,fringe,s})
  dest=holder
  let profile=[[.088,-.508],[.126,-.479],[.143,-.449],[.157,-.356],[.143,-.26],[.116,-.218],[.076,-.192]]
  lathe(v(),profile,0xffffff,silk,28)
  line(v(),v(0,-.154,0),.01,bronze,metal,7)
  ring(v(0,-.099,0),.041,.009,gold,metal,12,null,5)
  for(let i=0;i<8;i++){
   let a=i*tau/8
   for(let j=0;j<profile.length-1;j++){
    const [r,y]=profile[j],[r2,y2]=profile[j+1]
    line(polar(r,y,a),polar(r2,y2,a),.0058,woodDark,wood,5)
   }
   line(polar(.022,-.124,a),polar(.139,-.202,a),.008,gold,metal,5)
   ball(polar(.144,-.20,a),v(.024,.024,.024),brass,metal,5,3)
  }
  drum(v(0,-.162,0),.133,.071,0x2a5c5c,glaze,8,.18)
  drum(v(0,-.201,0),.149,.021,gold,metal,8)
  drum(v(0,-.214,0),.119,.018,woodDark,wood,8)
  for(let y of [-.448,-.269])drum(v(0,y,0),.151,.009,gold,metal,16)
  drum(v(0,-.496,0),.12,.019,bronze,metal,8)
  for(let i=0;i<8;i++){
   const a=(i+.5)*tau/8
   box(.114*sin(a),-.494,.114*cos(a),.033,.033,.012,gold,metal,[0,a,pi/4])
  }
  drum(v(0,-.527,0),.052,.049,jade,glaze,8,2)
  drum(v(0,-.555,0),.072,.016,gold,metal,8)
  ball(v(0,-.574,0),v(.064,.064,.064),verm,glaze,8,5)
  dest=fringe
  line(v(),v(0,-.107,0),.007,verm,plain,6)
  for(let i=0;i<2;i++)ball(v(0,-.027-.035*i,0),v(.039,.043,.039),i?brass:jade,metal,7,4)
  drum(v(0,-.107,0),.039,.044,bronze,metal,9,.71)
  // Twisted cord and fine threads close up rather than a single solid end.
  for(let j=0;j<9;j++){
   const a=j*tau/9
   const d=rand()
   for(let k=0;k<3;k++){
    const t=a+.231*k
    const head=polar(.021,-.12,t),mid=polar(.023+.003*k,-.176,t+.134)
    const end=polar(.033+.007*sin(13.*j+k+1.2),-.273+d*.019-.005*cos(j+3*k),t+.16)
    const red=[0xb9241c,0xd73a1e,0xec6c32,0x9e2715,0xca2d20][(k+2*j)%5]
    line(head,mid,.0039,red,plain,3,.88)
    line(mid,end,.0037,red,plain,3,1.19)
   }
  }
  for(let j=0;j<3;j++)ring(v(0,-.131-.005*j,0),.024,.0023,j===1?verm:gold,metal,12,[pi/2,0,0],3)
  halo(holder,v(0,-.358,.124),1.013,0xff7418,.405)
  halo(holder,v(0,-.359,.142),.449,0xffad35,.25)
  dest=group
 }


 // Lacquered tea table, two celadon cups, a Yixing pot and osmanthus sweets.
 const porcelain=0xe4e2c8,celadon=0x83cbb1
 const blossomWare=std({roughness:.265,metalness:.053,map:canvas(768,384,(ctx,w,h)=>{
  const wash=ctx.createLinearGradient(0,0,0,h)
  ;[[0,'#f4fcea'],[.36,'#d3f8e2'],[.62,'#eefce9'],[1,'#86cfc6']].forEach(([p,c])=>wash.addColorStop(p,c))
  ctx.fillStyle=wash;ctx.fillRect(0,0,w,h)
  const line=(y,k,c)=>{ctx.fillStyle=c;ctx.fillRect(0,y,w,k)}
  for(let n of [23,74,161,305,340]){line(n,3,'#376469');line(n-5,1,'#7da898')}
  for(let j=0;j<4;j++){
   ctx.save();ctx.translate(192*j,0)
   ctx.strokeStyle='#14404e';ctx.lineWidth=4
   ctx.beginPath();ctx.moveTo(-2,267);ctx.quadraticCurveTo(31,301,64,237)
   ctx.quadraticCurveTo(91,204,162,184);ctx.stroke()
   for(let i=0;i<5;i++){
    let x=43+i*27,y=263-16*i
    ctx.strokeStyle='#366e77';ctx.lineWidth=2
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-22,y-34);ctx.stroke()
    for(let k=0;k<5;k++){
     let a=k*tau/5+i
     ctx.fillStyle=i%2?'#e88f73':'#8eb4a3'
     ctx.beginPath();ctx.ellipse(x-22+8*sin(a),y-34+8*cos(a),6,7,a,0,tau);ctx.fill()
    }
    ctx.fillStyle='#ebbd58';ctx.beginPath();ctx.arc(x-22,y-34,4.5,0,tau);ctx.fill()
   }
   ctx.restore()
  }
 })})
 function table(x,z,width,depth,h,yaw,contents){
  local(v(x,0,z),[0,yaw,0],()=>{
   const w=width*.5-.052,d=depth*.5-.052
   shadow(0,.004,0,width*1.87,depth*1.82)
   box(0,h-.039,0,width-.048,.046,depth-.048,woodDark)
   box(0,h-.021,0,width,.011,depth,bronze,metal)
   box(0,h-.009,0,width+.009,.018,depth+.009,chestnut)
   for(const s of sides){
    box(0,h-.068,d*s,w*2,.038,.021,cedar)
    box(w*s,h-.068,0,.021,.038,d*2,cedar)
    box(0,h+.001,(d+.023)*s,w*2+.043,.002,.005,gold,metal)
    box((w+.023)*s,h+.001,0,.005,.002,d*2+.044,gold,metal)
    for(const q of sides){
     shadow(w*q,.005,d*s,.161,.177)
     box(w*q,h*.5,d*s,.041,h-.05,.041,chestnut)
     box(w*q,.028,d*s,.06,.043,.06,woodDark)
     box(w*q,.054,d*s,.05,.009,.05,bronze,metal)
     box(w*q,h-.078,d*s,.066,.045,.064,pine)
    }
   }
   local(v(0,h,0),null,contents)
  })
 }
 const wickClock={value:0},wickAir={value:0}
 flame.onBeforeCompile=shader=>{
  shader.uniforms.wickClock=wickClock
  shader.uniforms.wickAir=wickAir
  shader.vertexShader='uniform float wickClock;uniform float wickAir;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float a=wickClock+position.x*3.2+position.z*8.2;
   float q=uv.y*uv.y;
   transformed.x+=q*(.011*wickAir+.005*cos(a*9.1)+.003*sin(a*13.8));
   transformed.y+=q*(.01*sin(a*6.4)+.006*cos(a*10.7));
  `)
 }
 function candle(x,y,z,height,scale){
  local(v(x,y,z),null,()=>{
   shadow(0,.004,0,.232,.217)
   drum(v(0,.013,0),.048,.023,bronze,metal,12,.83)
   lathe(v(),[[.034,.021],[.023,.028],[.017,.04],[.011,height*.68],[.016,height*.79],[.011,height*.86],[.02,height]],gold,metal,12)
   drum(v(0,height,0),.033,.034,bronze,metal,10,1.61)
   drum(v(0,height+.021,0),.061,.011,gold,metal,14)
   const ch=.109*scale
   lathe(v(0,height+.022,0),[[.03,0],[.03,ch-.01],[.028,ch],[.024,ch+.002],[.01,ch-.006],[0,ch-.006]],0xffcf9e,paper,20)
   for(let i=0;i<4;i++){
    const a=1.46*i-.83
    const len=.013+.008*cos(i*4+scale)
    ball(polar(.029,height+ch+.016-len*.5,a),v(.008,len,.008),0xffd594,paper,6,4)
   }
   ring(v(0,height+.019,0),.061,.004,brass,metal,16,[pi/2,0,0],4)
   drum(v(0,height+.026+ch,0),.003,.019,woodDark,wood,6)
   lathe(v(0,height+ch+.021,0),[[0,0],[.014,.006],[.018,.023],[.016,.039],[.009,.061],[0,.094]],0xffcd59,flame,9)
   halo(group,v(0,height+.068+ch,.027),.469,0xff9c21,.59)
  })
 }
 function cup(x,z){
  shadow(x,.019,z,.164,.163)
  lathe(v(x,.019,z),[[0,0],[.046,0],[.064,.012],[.066,.017],[.051,.014],[0,.009]],porcelain,glaze,16)
  lathe(v(x,.031,z),[[.019,0],[.024,.008],[.032,.014],[.038,.033],[.044,.061],[.039,.059],[.033,.045],[0,.038]],celadon,glaze,14)
  drum(v(x,.079,z),.037,.004,0x6e3114,glaze,14)
  ring(v(x,.092,z),.042,.002,gold,metal,14,[pi/2,0,0],4)
 }
 // Hide the spare tray and its turquoise cushion together for the cat's tea scene.
 const teaSet=new T.Group();teaSet.name='西侧茶具与坐垫';group.add(teaSet)
 table(-.69,-.12,.5,.564,.302,.049,()=>{
  box(0,.004,0,.334,.004,.568,0x1e5a57,plain)
  for(const s of sides)for(let i=0;i<2;i++)box((.144+i*.011)*s,.007,0,.005,.002,.564,brass,plain)
  dest=teaSet
  box(-.015,.013,.044,.347,.011,.267,woodDark)
  for(let i=-6;i<=6;i++)box(-.015+i*.024,.018,.047,.021,.003,.253,cedar)
  cup(.083,.105);cup(-.064,.124)
  local(v(-.046,.02,-.026),[0,-.19,0],()=>{
   shadow(0,.002,0,.244,.223)
   lathe(v(),[[.038,0],[.051,.01],[.078,.03],[.089,.063],[.086,.084],[.069,.111],[.041,.125],[.04,.132],[0,.133]],0x8b3628,glaze,20)
   drum(v(0,.137,0),.054,.014,0x91341d,glaze,16,.68)
   ball(v(0,.156,0),v(.031,.028,.031),bronze,metal,8,5)
   line(v(.059,.066,0),v(.115,.09,0),.03,0x97381f,glaze,10,.59)
   line(v(.113,.089,0),v(.141,.119,0),.018,0x97381f,glaze,10,.78)
   drum(v(.14,.119,0),.009,.002,0x38150e,plain,8,1,[0,0,-.65])
   curve([v(-.053,.101,0),v(-.116,.113,0),v(-.121,.063,0),v(-.078,.044,0)],.011,0x97381f,glaze,7,10)
  })
  drum(v(.114,.012,-.164),.077,.016,celadon,glaze,16,1.17)
  for(let k=0;k<3;k++){
   let a=k*tau/3
   const x=.039*sin(a)+.114,z=.039*cos(a)-.164
   drum(v(x,.043,z),.031,.042,k?0xf7cd7c:0xf0b6aa,plain,10,.94)
   for(let i=0;i<5;i++)ball(v(x+.014*sin(i*tau/5),.066,z+.014*cos(i*tau/5)),v(.019,.008,.019),0xd4803a,plain,5,3)
  }
  dest=group
  candle(-.177,0,-.184,.096,.88)
 })
 // Quilted circular sitting cushion with contrast piping.
 for(const s of sides)local(v(s*.681,0,s<0?.461:.221),[0,.21*s,0],()=>{
  if(s<0)dest=teaSet
  shadow(0,.004,0,.984,.974)
  const seat=s<0?0x2d8881:0x974430
  lathe(v(),[[.157,.001],[.184,.009],[.211,.029],[.221,.056],[.21,.087],[.179,.103],[.102,.116],[.042,.111],[.018,.094],[0,.093]],seat,plain,24)
  ring(v(0,.024,0),.207,.004,0xcd8347,plain,28,[pi/2,0,0],4)
  ring(v(0,.055,0),.22,.006,0xe2b86b,plain,28,[pi/2,0,0],4)
  ring(v(0,.104,0),.168,.004,0xe2b86b,plain,24,[pi/2,0,0],4)
  ball(v(0,.101,0),v(.039,.018,.039),brass,plain,8,5)
  for(let k=0;k<10;k++){
   let a=k*tau/10
   ball(polar(.129,.111,a),v(.022,.006,.051),0xecbf75,plain,6,3,[.091,a,.042])
  }
 })
 dest=group
 // Slender vase, plum sprays and a pair of thread-bound albums.
 table(.719,-.379,.413,.484,.456,-.048,()=>{
  local(v(.018,0,.144),[0,-.13,0],()=>{
   for(let i=0;i<2;i++){
    const h=.017+i*.037
    box(0,h,0,.234,.028,.127,porcelain,plain)
    box(0,h+.016,0,.242,.007,.132,i?ink:verm,plain)
    box(-.073,h+.021,-.023,.062,.003,.052,brass,plain)
    for(let j=0;j<4;j++)box(.098,h+.018,.043-j*.029,.044,.008,.005,brass,plain)
   }
  })
  local(v(.015,0,-.052),null,()=>{
   shadow(0,.003,0,.337,.371)
   lathe(v(),[[.053,0],[.057,.012],[.057,.024],[.09,.071],[.103,.118],[.091,.174],[.045,.221],[.032,.256],[.031,.308],[.046,.334],[.04,.342],[.033,.336],[.024,.302],[.025,.248]],0xe7f8f2,blossomWare,36)
   for(const [r,y] of [[.058,.019],[.044,.337],[.101,.115],[.099,.14]])ring(v(0,y,0),r,.004,bronze,metal,20,[pi/2,0,0],4)
   let buds=0
   function sprig(p,angle,length,k,dir){
    let target=p.clone().add(v(sin(angle)*length,cos(angle)*length,(rand()-.51)*.071))
    const elbow=p.clone().lerp(target,.52).add(v(.019*sin(7*angle+k),.009,.01))
    line(p,elbow,.003+.0023*k,0x482429,wood,6,.88);line(elbow,target,.0028+.0021*k,0x492127,wood,6,.81)
    if(k<3){
     let a=rand()*tau
     ball(target.clone().add(v(cos(a)*.018,.009,sin(a)*.018)),v(.042,.009,.081),rand()<.5?0x36583a:0x64853a,plain,7,4,[.69,a,0])
    }
    if(k<2&&buds++<19){
     const c=rand()>.39?0xe77576:0xffbeaf
     for(let j=0;j<5;j++){
      let a=j*tau/5,r=.014+.004*rand()
      ball(target.clone().add(v(sin(a)*r,cos(a)*r,.009)),v(.029,.039,.013),c,plain,7,4,[.49,0,-a])
     }
     ball(target.clone().add(v(0,0,.019)),v(.019,.017,.018),gold,plain,6,3)
    }
    if(k>0){
     sprig(target,angle+.86*rand()-.4,length*.72,k-1,dir)
     if(k<3)sprig(target,angle-.8*dir,length*.47,k-1,-dir)
    }
   }
   for(let a of [-.18,.842,-.87])sprig(v(0,.318,0),a,a<-.5?.181:.18,3,a>0?1:-1)
  })
 })
 candle(.872,.001,.632,.286,1.36)
 candle(.784,.001,.734,.156,.92)


 flush()
 function update(t,night=0,wind=.4,lit=0){
  wickClock.value=t;wickAir.value=wind
  const pulse=.027*sin(t*5.2)+.018*sin(t*10.37)+.013*sin(t*18.9)
  ambience.value.set(night,lit,1.+pulse)
  for(const {holder,fringe,s} of lamps){
   const a=sin(2.6*t+s*.4)+.39*cos(t*4.1+s)
   holder.rotation.z=(.017+.081*wind)*a;holder.rotation.x=(.011+.038*wind)*cos(t*2.12+s)
   const side=s<0?0:2
   flutter.value.setComponent(side,.358*sin(holder.rotation.z))
   flutter.value.setComponent(side+1,-.358*sin(holder.rotation.x))
   fringe.rotation.z=(.062+.294*wind)*(sin(t*3.42+s*.4)+.35)
   fringe.rotation.x=(.041+.14*wind)*cos(t*2.74+s*.57)
  }
  for(const {patch,x,z,amount,phase} of washes){
   const a=sin(t*2.63+phase)
   patch.material.opacity=amount*(.148+.584*night+.223*lit+.076*sin(t*7.57+phase)+pulse)
   patch.rotation.z=.125*a*wind
   patch.position.x=x+.032*a*wind
   patch.position.z=z+.011*cos(2.11*t+phase)*wind
  }
  for(const [sprite,alpha] of glows)sprite.material.opacity=alpha*(.22+.44*night+.18*lit+pulse)
  moonHang.rotation.z=(.014+.085*wind)*sin(2.71*t)
  moonHang.rotation.y=.15*sin(1.835*t)
  moonInk.color.setScalar(.446+.225*night+.09*lit+pulse)
  silk.color.setRGB(1.02,.816+.124*lit,.778).multiplyScalar(.86+.16*night+lit*.14+pulse)
  paper.emissiveIntensity=.67+.48*night+.37*lit+pulse
  flame.color.setScalar(1.8+pulse*3.9)
  plain.emissive.setRGB(.016+.026*night,.006+.009*night,.003+.005*night)
  metal.emissive.setRGB(.013+.036*night,.005+.014*night,.0017)
  wood.emissive.setRGB(.016+.029*night,.006+.012*night,.003+.005*night)
  glaze.emissive.setRGB(.002+.006*night,.004+.012*night,.007+.021*night)
  roof.emissive.setRGB(.001+.004*night,.002+.006*night,.003+.009*night)
 }
 update(0,0,0,0)
 return {update,teaSet}
}

