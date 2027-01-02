// A feather shuttle on a loose cord. All control points are in world metres.
// The small bells, silk braids and cut vanes share the same spring centre.
function makeShuttle(){
 const root=node(scene,'羽铃'),hub=node(root,'bell'),fan=node(hub,'silk',0,-.062)
 const add=(parent,geometry,m,x=0,y=0,z=0)=>{
  const mesh=new T.Mesh(geometry,m);mesh.position.set(x,y,z);parent.add(mesh);mesh.castShadow=true;return mesh
 }
 const brass=new T.MeshStandardMaterial({color:0xffad29,roughness:.28,metalness:.24,emissive:0x703508,emissiveIntensity:.38})
 const red=new T.MeshStandardMaterial({color:0xc73227,roughness:.65})
 const mint=new T.MeshStandardMaterial({color:0x119b91,roughness:.51})
 const ivory=new T.MeshStandardMaterial({color:0xffefbc})
 const dark=new T.MeshStandardMaterial({color:0x632e24})
 const orb=(p,m,x,y,z,r)=>add(p,new T.SphereGeometry(r,24,16),m,x,y,z)
 orb(hub,brass,0,0,0,.055)
 const rim=add(hub,new T.TorusGeometry(.054,.0065,9,32),brass);rim.rotation.x=pi/2
 for(const sign of [-1,1])orb(hub,dark,.015*sign,-.023,.047,.008)
 add(hub,new T.TorusGeometry(.016,.004,8,24),brass,0,.063)
 orb(hub,red,0,.09,0,.018)
 orb(hub,ivory,0,.118,0,.011)
 for(const side of [-1,1]){
  const bow=add(hub,new T.TorusGeometry(.038,.008,8,25),red,side*.045,.104,0)
  bow.scale.y=.49;bow.rotation.z=side*.48
  add(hub,new T.CapsuleGeometry(.007,.058,5,8),red,side*.05,.074,-.009).rotation.z=side*.7
 }
 orb(fan,mint,0,.003,0,.016)
 function feather(g,length,width,palette,idx){
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,side:T.DoubleSide})
  const vertices=[],colors=[],faces=[],tone=palette.map(color)
  for(let k=0;k<31;k++){
   const t=k/30,a=pi*t
   const siz=width*Math.pow(Math.max(0,Math.sin(a)),.66)*(.64+t*.54)
   for(let j=0;j<=4;j++){
    const u=(j-2)*.5,edge=k%8===3&&Math.abs(u)===1&&t>.18
    const x=siz*u*(edge?.55:1)+.017*Math.sin(2.2*t)
    vertices.push(x,-t*length-.021*Math.sin(a)*Math.abs(u),.039*Math.sin(a)*t-.011*u*u)
    const sel=t>.90?1:(t>.64&&t<.78||k===8)?2:u>.01?0:3
    colors.push(...tone[sel].toArray())
    if(k>0&&j>0){
     const n=k*5+j;faces.push(n-6,n-5,n,n-6,n,n-1)
    }
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(faces);geo.computeVertexNormals()
  add(g,geo,material)
  const line=new T.CatmullRomCurve3(Array.from({length:9},(_,j)=>{const f=j*.108;return vec(.017*Math.sin(2.2*f),-f*length,.0025+.039*Math.sin(f*pi)*f)}))
  add(g,new T.TubeGeometry(line,12,.0018,5,false),ivory)
 }
 const wings=[]
 for(let i=0;i<3;i++){
  const f=node(fan,'feather',0,-.008,(i-1)*.013)
  feather(f,[.203,.177,.251][i],[.052,.044,.059][i],[
   [0xff5a31,0xffdd5c,0xffb631,0xd62718],[0xffc14c,0xffeee0,0xd43e38,0xdf7714],[0x11b6ba,0xffd576,0xffefc4,0x046788]
  ][i],i)
  wings.push(f)
 }
 const stem=new T.CatmullRomCurve3(Array.from({length:11},(_,i)=>vec(.52+.002*i,.22*i,.89)))
 const tether=add(root,new T.TubeGeometry(stem,30,.0041,5,false),red)
 tether.frustumCulled=false
 // The attachment follows the held end. Impulses travel outward with a delay.
 const flow=Array.from({length:11},()=>vec()),pt=vec(),pv=vec()
 function follow(p,v,dt,t,a,scale){
  hub.position.copy(p);hub.scale.setScalar(scale)
  hub.rotation.z=damp(hub.rotation.z,clamp(-v.x*.118,-.97,.97)+.15*Math.sin(t*3),10,dt)
  hub.rotation.x=.15*Math.sin(t*4.5)
  hub.rotation.y=.35*Math.sin(t*2.9)
  fan.rotation.z=damp(fan.rotation.z,.25*Math.sin(t*5.9)+.21*v.x,5,dt)
  wings.forEach((w,j)=>{
   w.rotation.z=[-.66,.76,-.04][j]+.12*Math.sin(6.3*t+j)+.071*v.y
   w.rotation.x=.23*Math.cos(t*4.6+j)+Math.min(.59,v.length()*.21)
   w.rotation.y=.42*Math.sin(3.2*t+.58*j)
  })
  const from=vec(0,.115*scale,0).applyQuaternion(hub.quaternion).add(p)
  const to=vec(.74+a*.76+.08*Math.cos(t*2),2.15+.23*p.y+Math.max(0,1/cam.aspect-1)*1.8,1.79)
  for(let j=0;j<11;j++){
   const u=j*.1
   const dest=from.clone().lerp(to,u)
   dest.x+=Math.sin(u*pi)*(.093*Math.cos(t*3+u)-.037*v.x)
   dest.y-=.093*Math.sin(u*pi)
   dest.z+=.081*Math.sin(u*pi)
   const k=stem.points[j]
   if(!j||j===10||dt===0)k.copy(dest)
   else{
    flow[j].addScaledVector(dest.sub(k),dt*219).multiplyScalar(Math.exp(-15*dt))
    k.addScaledVector(flow[j],dt)
   }
  }
  stem.updateArcLengths()
  const geo=tether.geometry,positions=geo.attributes.position
  for(let i=0;i<=30;i++){
   stem.getPoint(i/30,pt)
   const dir=stem.getTangent(i/30,pv),u=vec(0,0,1).cross(dir).normalize(),w=vec().crossVectors(dir,u)
   for(let j=0;j<=5;j++){
    const angle=2*pi*j/5
    const s=pt.clone().addScaledVector(u,.0045*Math.cos(angle)).addScaledVector(w,.0045*Math.sin(angle))
    positions.setXYZ(i*6+j,s.x,s.y,s.z)
   }
  }
  positions.needsUpdate=true;geo.computeVertexNormals()
  root.visible=scale>.025
 }
 const motes=[],pool=node(scene,'petals')
 const g=new T.Shape()
 for(let i=0;i<10;i++){
  const a=pi*2*i/10,r=i%2?.48:1
  g[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)
 }
 const glint=new T.ExtrudeGeometry(g,{depth:.2,bevelEnabled:false})
 const candy=[0xffed84,0xe05c3f,0x51cbb8,0xffc476,0xfffaf0].map(c=>new T.MeshBasicMaterial({color:c,side:T.DoubleSide}))
 for(let i=0;i<35;i++){
  const f=add(pool,i%3===0?glint:new T.SphereGeometry(.8,8,6),candy[i%5]);f.castShadow=false;f.visible=false
  motes.push({f,v:vec(),age:8})
 }
 const burst=(at,final=false)=>{
  for(let i=0;i<(final?35:17);i++){
   const q=motes[i],s=final?1.35:.78
   q.age=0;q.f.visible=true;q.f.position.copy(at);q.f.scale.setScalar(.006)
   const a=i*2.3999;q.v.set(Math.sin(a)*(.32+.076*(i%9))*s,Math.cos(a)*.64*s+.49,.53*Math.cos(a*3))
  }
 }
 function confetti(dt){
  for(const [i,q] of motes.entries()){
   if(!q.f.visible)continue
   q.age+=dt
   if(q.age>.97){q.f.visible=false;continue}
   q.v.y-=1.98*dt
   q.f.position.addScaledVector(q.v,dt)
   q.f.rotation.set(.6*Math.sin(i+q.age*4),.5+i%2-q.age,5*q.age+i)
   const s=(i%3===0?.037:.015)*Math.pow(1-q.age,.48)
   q.f.scale.set(s,s*(i%3===0?1:1.64),s)
  }
 }
 root.visible=false
 return {root,pool,follow,confetti,burst}
}

// Physical foley: separate short contacts, an inharmonic jingle and a low
// breath pulse. Synthesis starts only after a gesture.
function makeKittenSounds(){
 let ctx,out,enabled=true
 function start(){
  if(!enabled)return
  try{
   if(!ctx){
    ctx=new AudioContext();out=ctx.createGain();out.gain.value=.58;out.connect(ctx.destination)
   }
   ctx.resume()
  }catch{}
 }
 function emit(which){
  if(!enabled||!ctx)return
  const dur={chime:.48,brush:.21,land:.18,purr:2.85}[which]
  const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*dur),ctx.sampleRate)
  const d=b.getChannelData(0)
  let roll=0,soft=0,seed=123,u=0
  for(let j=0;j<d.length;j++){
   seed=(seed*16807)%2147483647
   const t=j/ctx.sampleRate,k=(seed/1073741824)-1
   soft+=(k-soft)*.14;roll+=(soft-roll)*.054
   let w=0
   if(which==='chime'){
    const a=t*2*pi
    w=(.16*Math.sin(a*1621)+.078*Math.sin(a*3879)+.09*Math.sin(a*1612))*Math.exp(-t*10)+.082*k*Math.exp(-t*151)
    if(t>.054)w+=.072*Math.sin(a*2764)*Math.exp(-(t-.054)*19)
   }else if(which==='land'){
    w=.39*(roll+Math.sin(t*(716-940*t))*.52)*Math.exp(-22*t)
   }else if(which==='brush'){
    w=(soft-roll)*.195*Math.sin(t/dur*pi)
   }else{
    u+=(25.6+2.15*Math.sin(t*5.5))/ctx.sampleRate
    w=.52*(.09*Math.sin(2*pi*4*u)+.07*Math.sin(2*pi*3*u)+roll*.76+soft*.16)*(.53+.45*Math.cos(t*4.8))*(.3+.7*Math.pow(.5+.5*Math.sin(u*pi*2),2))
    w*=Math.min(1,t*6,(dur-t)*2.4)
   }
   d[j]=w*Math.min(1,t*410,(dur-t)*152)
  }
  const n=ctx.createBufferSource();n.buffer=b;n.connect(out);n.start()
 }
 function toggle(){
  enabled=!enabled
  if(enabled)start()
  if(out)out.gain.value=enabled?.58:0
  return enabled
 }
 return {emit,start,toggle}
}
