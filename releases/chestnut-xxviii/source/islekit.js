// Everything in this branch is local to the island scene.
const {sin,cos,abs,sqrt,pow,exp,atan2,hypot,min,max,floor,round,PI}=Math,TAU=2*PI
const $=id=>document.getElementById(id),cv=$('view'),V=(...q)=>new T.Vector3(...q),C=n=>new T.Color(n)
const up=V(0,1,0),east=V(1,0,0),south=V(0,0,1)
const lerp=(a,b,w)=>a+(b-a)*w,clamp=(t,l=0,h=1)=>max(l,min(t,h))
const soft=(a,b,t)=>{t=clamp((t-a)/(b-a));return t*t*(3-2*t)}
const damp=(a,b,k,dt)=>lerp(a,b,1-exp(-dt*k))
const radial=(r,a,y=0)=>V(cos(a)*r,y,sin(a)*r)
const rng=s=>()=>((s=s*48271%2147483647)/2147483647)
const gfx=new T.WebGLRenderer({canvas:cv,powerPreference:'high-performance',preserveDrawingBuffer:true,alpha:false})
gfx.toneMapping=T.ACESFilmicToneMapping;gfx.toneMappingExposure=1.05;gfx.shadowMap.enabled=true;gfx.shadowMap.type=T.PCFShadowMap
const scene=new T.Scene(),cam=new T.PerspectiveCamera(28.8,1,.16,136),env=moonSurvey(T)
const light=new T.HemisphereLight(),sun=new T.DirectionalLight(),rim=new T.DirectionalLight()
const stove=new T.PointLight(0xff9341,8,6,1.6),door=new T.PointLight(0xffb764,1.4,4,1.65)
const role=new T.PointLight(0xffcd93,1,3.2,1.7)
sun.position.set(-6,10,4);sun.castShadow=true
sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{near:.28,far:29,left:-8.9,right:8.9,top:9,bottom:-8})
sun.shadow.bias=-.000155;sun.shadow.normalBias=.009;sun.shadow.radius=1.55
sun.target.position.set(0,1,0);rim.position.set(4,7,-6);stove.position.set(.55,3.46,-.34);door.position.set(.72,2.96,1.17)
scene.add(sun,sun.target,light,rim,stove,door,role)
const fog=new T.FogExp2(0x4a8295,.011);scene.fog=fog
const branch=(parent,p=V())=>{const n=new T.Group();parent.add(n);n.position.copy(p);return n}
const root=branch(scene),cat=branch(scene),body=branch(cat),head=branch(body,V(0,.41,.06)),pickable=[]
const parts={body,head,eyes:branch(head,V(0,.15,.25)),tail:branch(body,V(.11,.12,-.12)),pawL:branch(body,V(-.097,.19,.11)),pawR:branch(body,V(.097,.19,.11)),hindL:branch(body,V(-.16,.2,-.12)),hindR:branch(body,V(.16,.2,-.12))}
const kitten=makeKitten()
const rough=new T.MeshStandardMaterial({roughness:.88,vertexColors:true,side:T.DoubleSide})
const lacquer=new T.MeshStandardMaterial({roughness:.41,metalness:.13,vertexColors:true,side:T.DoubleSide})
const luminous=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
const unitBox=new T.BoxGeometry(),spheres=[],tubes=[],unit=V(1,1,1)
function mesh(parent,g,m=rough,cast=true){
 const n=new T.Mesh(g,m)
 n.castShadow=cast&&m!==luminous;n.receiveShadow=m!==luminous;parent.add(n)
 return n
}
class Shapes{
 constructor(){this.p=[];this.c=[];this.n=[];this.ix=[]}
 pt(p,c,n=up){
  this.p.push(p.x,p.y,p.z);this.c.push(c.r,c.g,c.b);this.n.push(n.x,n.y,n.z)
  return this.p.length/3-1
 }
 tri(a,b,c,t,normal){
  const n=normal||b.clone().sub(a).cross(c.clone().sub(a)).normalize()
  const tint=t.isColor?t:C(t)
  this.ix.push(this.pt(a,tint,n),this.pt(b,tint,n),this.pt(c,tint,n))
 }
 quad(a,b,c,d,t,n){this.tri(a,b,c,t,n);this.tri(a,c,d,t,n)}
 add(g,o,s,c,rot){
  const tr=new T.Matrix4().compose(o,rot?.isQuaternion?rot:new T.Quaternion().setFromEuler(new T.Euler(...(rot||[0,0,0]))),s)
  const norm=new T.Matrix3().getNormalMatrix(tr),p=g.attributes.position,n=g.attributes.normal,off=this.p.length/3,k=V(),dir=V(),t=typeof c==='number'?C(c):c
  for(let i=0;i<p.count;i++){
   k.fromBufferAttribute(p,i);dir.fromBufferAttribute(n,i)
   const col=typeof t==='function'?t(k,dir):t
   this.pt(k.applyMatrix4(tr),col,dir.applyMatrix3(norm).normalize())
  }
  if(g.index){for(const i of g.index.array)this.ix.push(off+i)}else for(let i=0;i<p.count;i++)this.ix.push(off+i)
  return this
 }
 box(o,s,c,rot){return this.add(unitBox,o,s,c,rot)}
 egg(o,s,c,rot,N=12){return this.add(spheres[N]??=new T.SphereGeometry(1,N,max(4,floor(N*.64))),o,s,c,rot)}
 bar(a,b,r,c,M=8){
  const axis=b.clone().sub(a),h=axis.length()
  if(h<.00001)return this
  return this.add(tubes[M]??=new T.CylinderGeometry(1,1,1,M,1),a.clone().lerp(b,.5),V(r,h,r),c,new T.Quaternion().setFromUnitVectors(up,axis.normalize()))
 }
 bend(points,r,c,N=16,M=6){
  const g=new T.TubeGeometry(new T.CatmullRomCurve3(points),N,r,M,false)
  this.add(g,V(),unit,c);g.dispose();return this
 }
 done(parent,m=rough,cast=true){
  if(!this.p.length)return null
  const g=new T.BufferGeometry()
  for(const [name,data] of [['position',this.p],['color',this.c],['normal',this.n]])g.setAttribute(name,new T.Float32BufferAttribute(data,3))
  g.setIndex(this.ix)
  const out=mesh(parent,g,m,cast)
  this.p=[];this.n=[];this.c=[];this.ix=[]
  return out
 }
}
const dots=(()=>{
 const n=128,b=new Uint8Array(n*n*4)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  let at=4*(j*n+i),d=hypot(i-63.5,j-63.5)/64
  b[at]=b[at+1]=b[at+2]=255;b[at+3]=round(255*clamp(.46*exp(-5.8*d*d)+.54*exp(-44*d*d))*(1-soft(.77,1,d)))
 }
 const t=new T.DataTexture(b,n,n);t.needsUpdate=true;t.magFilter=t.minFilter=T.LinearFilter;return t
})()
function aura(parent,p,size,color,amount=1){
 const m=new T.SpriteMaterial({map:dots,color,depthWrite:false,transparent:true,blending:T.AdditiveBlending,opacity:amount,toneMapped:false})
 const n=new T.Sprite(m);n.position.copy(p);n.scale.setScalar(size);parent.add(n);return n
}
function fadeShadow(parent,p,w,d,strength=.64){
 const n=mesh(parent,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({transparent:true,map:dots,depthWrite:false,color:0x0d0b17,opacity:strength}),false)
 n.rotation.x=-PI*.5;n.position.copy(p);return n
}
const motes=(()=>{
 let r=rng(291),b=new Uint8Array(256*256*4)
 for(let i=0;i<b.length;i++)b[i]=r()*256
 let tex=new T.DataTexture(b,256,256)
 tex.needsUpdate=true;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter;tex.generateMipmaps=true;return tex
})()
function relight(t,night,wind,lit){
 const day=1-night
 light.color.set(0xc3e7ff).lerp(C(0x96c4ff),night);light.groundColor.set(0xffdfbd).lerp(C(0x493e5d),night)
 light.intensity=lerp(1.35,.73,night);sun.color.set(0xffebc6).lerp(C(0x9fcaff),night)
 sun.intensity=lerp(2.05,1.15,night);rim.color.set(0xd0e2ff).lerp(C(0x6299fe),night)
 rim.intensity=lerp(1.14,1.11,night)
 stove.intensity=(1.+7.2*night+2.3*lit)*(.943+.044*sin(8.51*t)+.013*sin(22.06*t))
 door.intensity=(.14+1.93*night+lit*.8)*(.98+.024*sin(t*5.4))
 fog.color.set(0x74a9b5).lerp(C(0x172c54),night);fog.density=.0081
 role.color.set(0xd2f6ff).lerp(C(0xffb866),night)
}
