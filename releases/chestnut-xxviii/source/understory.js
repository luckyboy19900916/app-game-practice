// Waterside garden. Rasterise the actual instanced upper surfaces once so
// the planting follows the warped, rotated slate and the overlapping islands.
function makeUnderstory(){
 const creek=scene.getObjectByName('溪畔')
 if(!creek)return
 const {sin,cos,abs,max,min,hypot,floor,ceil}=Math
 let seed=1739949
 const random=()=> (seed=seed*48271%2147483647)/2147483647
 const pick=a=>a[floor(random()*a.length)]
 const width=392,height=480,spacing=.05,offsetX=196,offsetZ=301
 const ground=new Float32Array(width*height).fill(-2)
 const soil=new Uint8Array(width*height)
 const mx=new T.Matrix4(),scale=vec()
 for(const obj of creek.children){
  if(!obj.isInstancedMesh)continue
  const kind=obj.material.customProgramCacheKey?.()
  if(kind!=='rock'&&kind!=='bush')continue
  const geo=obj.geometry,P=geo.attributes.position,index=geo.index.array
  const pts=Array.from({length:P.count},()=>vec())
  for(let instance=0;instance<obj.count;instance++){
   obj.getMatrixAt(instance,mx)
   scale.setFromMatrixScale(mx)
   if(kind==='bush'&&scale.x<1.4||mx.elements[13]>.03)continue
   for(let i=0;i<P.count;i++){
    const p=pts[i].fromBufferAttribute(P,i).applyMatrix4(mx)
    p.x=p.x/spacing+offsetX;p.z=p.z/spacing+offsetZ
   }
   for(let j=0;j<index.length;j+=3){
    const a=pts[index[j]],b=pts[index[j+1]],c=pts[index[j+2]]
    const dx=b.x-a.x,dz=b.z-a.z,ex=c.x-a.x,ez=c.z-a.z,D=dx*ez-dz*ex
    if(D>=-.0001)continue
    const i0=max(1,ceil(min(a.x,b.x,c.x))),i1=min(width-2,floor(max(a.x,b.x,c.x)))
    const j0=max(1,ceil(min(a.z,b.z,c.z))),j1=min(height-2,floor(max(a.z,b.z,c.z)))
    for(let y=j0;y<=j1;y++)for(let x=i0;x<=i1;x++){
     const u=((x-a.x)*ez-(y-a.z)*ex)/D,v=((y-a.z)*dx-(x-a.x)*dz)/D
     if(u<0||v<0||u+v>1)continue
     const k=y*width+x,h=a.y+(b.y-a.y)*u+(c.y-a.y)*v
     if(h>ground[k]){ground[k]=h;soil[k]=+(kind==='bush')}
    }
   }
  }
 }
 // Shared vertex palette, upward-biased normals and flexible tips. A double-sided
 // leaf is lit through its thin back. Grass is dark at its root, sunlit at the rim.
 const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 mat.customProgramCacheKey=()=>'willowbank16'
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{windTime:uni.clock,frost:uni.snow,shower:uni.rain,amber:uni.gold,noon:uni.day})
  s.vertexShader='uniform float windTime,shower; varying float topTint;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    vec3 transformed=position;
    vec3 p=instanceMatrix[3].xyz;
    float wave=sin(p.x*2.14+p.z*1.34+windTime*1.98)+.42*sin(4.08*p.z-5.14*p.x+windTime*3.37);
    float h=max(.0,position.y);
    vec2 bend=vec2(wave,.35*wave)*h*h*(.36+.31*shower);
    transformed.xz+=vec2(dot(instanceMatrix[0].xz,bend),dot(instanceMatrix[2].xz,bend));
    topTint=clamp(color.g*.89+h*.55,.0,1.);
  `)
  s.fragmentShader='uniform float frost,shower,amber,noon; varying float topTint;\n'+s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;').replace('#include <opaque_fragment>',`
    outgoingLight*=1.-.22*shower;
    outgoingLight+=diffuseColor.rgb*vec3(.035,.084,.12)*(1.-noon);
    outgoingLight+=topTint*amber*vec3(.077,.033,.008);
    outgoingLight=mix(outgoingLight,vec3(.68,.79,.92)*(.35+.65*noon),frost*smoothstep(.67,1.,topTint)*.77);
    #include <opaque_fragment>
  `)
 }
 const list=[]
 const polar=(a,r,y)=>vec(cos(a)*r,y,sin(a)*r)
 function form(paint){
  const positions=[],normals=[],colors=[],indices=[]
  function pt(p,c,n){
   const idx=positions.length/3
   positions.push(...p.toArray())
   const norm=n||vec(p.x,.274,p.z).normalize()
   normals.push(...norm.toArray())
   colors.push(...(typeof c==='number'?color(c):c).toArray())
   return idx
  }
  function strip(a,b,w,ca,cb,theta){
   const side=polar(theta+pi/2,w,0),i=pt(a.clone().sub(side),ca)
   pt(a.clone().add(side),ca);pt(b.clone().add(side),cb);pt(b.clone().sub(side),cb)
   indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  function leaf(a,b,w,base,tip,theta,lift=.007,midway=.49){
   const mid=a.clone().lerp(b,midway);mid.y+=lift
   const side=polar(theta+pi*.5,w,0),i=pt(a,base)
   const c=color(base).lerp(color(tip),.57)
   pt(mid.clone().add(side),c);pt(b,tip);pt(mid.clone().sub(side),c.multiplyScalar(.78))
   indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  paint(pt,leaf,strip,indices)
  const g=new T.BufferGeometry()
  for(const [key,arr] of [['position',positions],['normal',normals],['color',colors]])g.setAttribute(key,new T.Float32BufferAttribute(arr,3))
  g.setIndex(indices)
  const items=[]
  list.push([g,items])
  return (x,y,z,size,tint,ht=1)=>items.push([x,y,z,size,tint,ht])
 }
 const turf=form((pt,leaf,strip,ix)=>{
  for(let j=0;j<5;j++){
   const a=j*2.4+.36*random(),d=.049+random()*.096,h=.107+random()*.118
   const p=polar(a,.039,-.034),q=polar(a,d*.72,h*.71),v=polar(a,d,h)
   const lateral=polar(a+pi*.36,.019,0)
   const i=pt(p.clone().add(lateral),0x43716c)
   pt(p.sub(lateral),0x325c5a);pt(q.clone().add(lateral.multiplyScalar(.67)),0xafdd99)
   pt(q.sub(lateral),0x9bc694);pt(v,0xf2ffc5)
   ix.push(i,i+1,i+2,i+1,i+3,i+2,i+2,i+3,i+4)
  }
 })
 const star=form((pt,leaf)=>{
  for(let j=0;j<11;j++){
   const a=j*2.4
   leaf(polar(a,.008,-.045),polar(a,.096+random()*.155,.051+.152*random()),.031+random()*.021,0x174248,0xe1f994,a,.042)
  }
 })
 const fern=form((pt,leaf,strip)=>{
  for(let j=0;j<5;j++){
   const t=j*2.4,k=.75+.44*random(),d=.18+.19*random(),h=.25+.15*random()
   const at=u=>polar(t,d*u*k,(h*(1.54*u-.66*u*u)-.026)*k)
   for(let l=0;l<4;l++)strip(at(l*.25),at((l+1)*.25),.005,0x74a272,0xb6df82,t)
   for(let l=1;l<=5;l++)for(let s of [-1,1]){
    const u=l*.142,dir=t+s*1.02
    leaf(at(u),at(u).add(polar(dir,(.118-.041*u)*k,.033)),.022,0x338360,0xdaf88d,dir,.017)
   }
   leaf(at(.74),at(1.14),.019,0x72a553,0xf7ff93,t,.018)
  }
 })
 const daisy=form((pt,leaf,strip,ix)=>{
  for(let j=0;j<3;j++){
   const a=j*2.4,h=.255+.08*j,p=polar(a,.134,h)
   strip(vec(0,-.04,0),p,.0054,0x39644a,0x89bb59,a)
   leaf(p.clone().multiplyScalar(.47),p.clone().multiplyScalar(.51).add(polar(a+.91,.1,.061)),.025,0x49704c,0xb4d459,a+.91)
   const r=.035+random()*.026
   for(let k=0;k<7;k++){
    const t=k*pi*2/7+j
    leaf(p,p.clone().add(polar(t,r,.017+.016*random())),.016,0xffad70,0xfffdf6,t,.004,.69)
    const i=pt(p.clone().add(polar(t,.017,.009)),0xff9827)
    pt(p.clone().add(polar(t+pi*2/7,.017,.009)),0xffb539)
    pt(p.clone().add(vec(0,.023,0)),0xffdf47);ix.push(i,i+1,i+2)
   }
  }
 })
 const oat=form((pt,leaf,strip)=>{
  for(let j=0;j<4;j++){
   const a=j*2.4,h=.244+random()*.25,tip=polar(a,.147,h)
   strip(vec(0,-.031,0),tip,.005,0x45684e,0xd0e189,a+.6)
   for(let k=0;k<7;k++){
    const p=tip.clone().multiplyScalar(.78+k*.034)
    leaf(p,p.clone().add(polar(a+pi*k,.019,.059)),.01,0xbda861,0xffeda7,a+k*pi*.78)
   }
  }
 })
 const greens=[0x568f69,0x6ca478,0x8db66e,0x738f57,0x69936f]
 const shades=[0x337477,0x48886a,0x498376,0x408874,0x58927d]
 const herbs=[0xf7f3e1,0xffacc6,0xffda5d,0xffc9dd,0xffffe6,0xe7d3ff]
 for(let k=width;k<ground.length-width;k++){
  const y=ground[k]
  if(y<-.627)continue
  const x=(k%width-offsetX)*spacing,z=(floor(k/width)-offsetZ)*spacing
  // Keep the cedar walkway, cat ledges, bridge and main lily pool clear.
  if(abs(x)<3.73&&abs(z)<3.025||z< -3&&z> -9.9&&abs(x)<(x>0?2.24:1.66)||z< -9.6&&z> -10.9&&abs(x)<2.05)continue
  const near=abs(z)<5.95&&abs(x)<7.77
  const field=.47+.19*sin(x*3.9+cos(z*6))+.17*cos(4.7*z+x*2.3)+.12*cos(7*x-8*z)
  const ledge=min(ground[k+width],ground[k-width],ground[k+1],ground[k-1])
  const crack=ground[k+width]+ground[k-width]+ground[k+1]+ground[k-1]-4*y
  if(y-ledge>.125)continue
  const rock=!soil[k]
  const patch=rock?clamp(.09+field*.95+crack*13,.008,.98):1
  if(random()>(near?.244:z< -11?.013:.109)*patch)continue
  const size=(.6+.58*random())*(near?1:1.32)
  const tall=(.42+field*.91)*(rock?.86:1.1)
  const tint=pick(field>.51?greens:shades)
  turf(x,y-.008,z,size,tint,tall)
  const chance=random()
  if(chance<.017)fern(x,y-.026,z,size*1.18,0x89bc8e,tall*1.08)
  else if(chance<.046)daisy(x,y-.012,z,size,pick(herbs),.38+tall*.67)
  else if(chance<.059)oat(x,y-.009,z,size,0xd7dcae,tall)
  else if(chance<.221)star(x,y-.016,z,size,pick(shades),tall)
 }
 // Trace the stone in the direction of steepest descent, then drape
 // alternating heart-shaped leaves over the resulting curved stems.
 const runners=form((pt,leaf,strip,ix)=>{
  const dirs=[1,width+1,width,width-1,-1,-width-1,-width,-width+1]
  const taken=new Uint8Array(soil.length)
  const worldIndex=k=>vec((k%width-offsetX)*spacing,ground[k]+.004,(floor(k/width)-offsetZ)*spacing)
  for(let i=0;i<15200;i++){
   let k=floor(random()*soil.length)
   if(soil[k]||ground[k]<-.333||ground[k]>.06||taken[k])continue
   let p=worldIndex(k)
   if((abs(p.x)<3.8&&abs(p.z)<3.05)||p.z< -10||p.z< -3&&abs(p.x)<2.49)continue
   const path=[p],roots=[k]
   let previous=null
   for(let j=0;j<11;j++){
    let score=.004,next=0,delta=null
    for(const d of dirs){
     const q=k+d
     if(ground[q]<-.659||ground[q]>p.y-.009||taken[q]||soil[q])continue
     const v=worldIndex(q).sub(p)
     if(v.y<-.134)continue
     const gain=-v.y+.018*random()+(previous?.dot(v)||0)*.35
     if(gain>score){score=gain;next=q;delta=v}
    }
    if(!next)break
    previous=delta.normalize();p=worldIndex(next);k=next
    roots.push(next);path.push(p)
   }
   if(path.length<5)continue
   for(const q of roots)for(const d of dirs)taken[q+d]=1
   let last=path[0].clone();last.y-=.012
   for(let j=1;j<path.length;j++){
    const point=path[j],prev=path[j-1],fwd=point.clone().sub(prev).normalize()
    const side=vec(-fwd.z,0,fwd.x).normalize(),n=side.clone().cross(fwd).normalize()
    const end=point.clone().addScaledVector(n,.027)
    const angle=Math.atan2(fwd.z,fwd.x)
    strip(last,end,.007,0x476c38,0x759756,angle)
    const length=.107-.005*j
    const count=max(1,Math.round(last.distanceTo(end)/.063))
    for(let m=0;m<count;m++){
     const q=last.clone().lerp(end,(m+.18)/count)
     const direction=(j+m)%2?-1:1
     const u=fwd.clone().multiplyScalar(.74).addScaledVector(side,.61*direction)
     const v=fwd.clone().multiplyScalar(-.61*direction).addScaledVector(side,.74)
     const local=(x,y,z)=>q.clone().addScaledVector(u,x*length).addScaledVector(v,y*length).addScaledVector(n,z*length)
     const leafNormal=n.clone();leafNormal.y+=.54;leafNormal.normalize()
     const tint=pick([0x73ad62,0x549469,0x639e5d,0x529269])
     const id=pt(q,0x295d46,leafNormal)
     pt(local(.118,.293,.13),tint,leafNormal);pt(local(.48,.383,.17),tint,leafNormal)
     pt(local(1,0,.11),0x93b453,leafNormal);pt(local(.49,-.369,.09),0x436e46,leafNormal)
     pt(local(.118,-.297,.06),tint,leafNormal);pt(local(.4,0,.27),0x89b858,leafNormal)
     for(let e=0;e<6;e++)ix.push(id+6,id+e,id+(e+1)%6)
    }
    last=end
   }
  }
 })
 runners(0,0,0,1,0xffffff)
 const dummy=new T.Object3D()
 for(const [geo,items] of list){
  const mesh=new T.InstancedMesh(geo,mat,items.length)
  items.forEach(([x,y,z,r,tint,h],i)=>{
   dummy.position.set(x,y,z);dummy.scale.set(r,r*h,r);dummy.rotation.y=items.length===1?0:random()*2*pi;dummy.updateMatrix()
   mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,color(tint))
  })
  mesh.receiveShadow=true
  mesh.name='溪边草木'
  creek.add(mesh)
 }
}
