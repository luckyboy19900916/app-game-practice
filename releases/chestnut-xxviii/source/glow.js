// A long-exposure postcard. Seeds live in world space with perspective,
// parallax, depth testing and rippled reflections, including during a pullback.
function makeGlowCard(){
 const N=608,x=new Float32Array(N*3),attr=new Float32Array(N*2)
 const geom=new T.BufferGeometry(),state={on:false,mix:0,strokes:0}
 const points=Array.from({length:N},(_,i)=>({p:vec(),to:vec(),s:i*2.39996,stamp:-30,duration:0}))
 geom.setAttribute('position',new T.BufferAttribute(x,3))
 geom.setAttribute('shine',new T.BufferAttribute(attr,2))
 const halo=new T.Points(geom,new T.ShaderMaterial({
  vertexShader:`attribute vec2 shine; varying float strength; varying float tint;
  void main(){
   vec4 q=modelViewMatrix*vec4(position,1.);
   strength=shine.x;tint=shine.y;
   gl_Position=projectionMatrix*q;
   gl_PointSize=clamp(720./max(-q.z,1.5),8.,41.)*(.49+.45*strength);
  }`,
  fragmentShader:`varying float strength; varying float tint;
  void main(){
   float d=length(gl_PointCoord-.5)*2.;
   vec3 gold=mix(vec3(1.,.41,.032),vec3(.74,.98,.31),tint);
   float brightness=exp(-94.*d*d)*1.26+.30*exp(-12.*d*d)+.048*exp(-3.*d*d);
   gl_FragColor=vec4(gold*brightness*strength,1.);
  }`,transparent:true,depthWrite:false,blending:T.AdditiveBlending
 }))
 halo.frustumCulled=false;halo.renderOrder=3;halo.visible=false;scene.add(halo)
 let cursor=0,opened=0,wrote=false,down=null,mouse=null,move=0,old=0,frame=0
 const bar=$('bellBar')
 const eye=vec(),at=vec(),worldPlane=new T.Plane()
 function add(p,age,strength=1){
  const q=points[cursor++%N]
  const k=q.s
  q.p.set(p.x+.085*Math.cos(k),p.y+.044*Math.sin(k*6),p.z+.052*Math.cos(3*k))
  q.to.copy(p);q.stamp=age;q.duration=5.29+.66*Math.sin(k*22);q.brightness=strength
 }
 function project(u,v){
  const forward=cam.getWorldDirection(vec())
  const dist=clamp(cam.position.distanceTo(vec(0,.6,0))*.642,1.2,15.7)
  const plane=cam.position.clone().addScaledVector(forward,dist)
  worldPlane.setFromNormalAndCoplanarPoint(forward,plane)
  ray.setFromCamera({x:u,y:v},cam)
  return ray.ray.intersectPlane(worldPlane,vec())
 }
 function stamp(u=-.46,v=.08,sz=1){
  const m=Math.min(1,cam.aspect)
  const dot=(a,b,t,k)=>add(project(u+sz*a*m/cam.aspect,v+sz*b*m),tm+t,k)
  // Outline the pads of Chestnut's raised paw in tiny luminous strokes.
  for(let i=0;i<53;i++){
   const a=2*pi*i/53
   dot(.177*Math.cos(a)*(1-.33*Math.sin(a)),.125*Math.sin(a)-.028*Math.cos(4*a)*.38,.3*i/53,.69)
  }
  for(let j=0;j<4;j++){
   const angle=(j-1.5)*.635
   for(let i=0;i<13;i++){
    const a=i*2*pi/13
    dot(.244*Math.sin(angle)+.051*Math.cos(a),.121+.173*Math.cos(angle)+.071*Math.sin(a),.31+.11*j+.09*i/13,.84)
   }
  }
  state.strokes++;bar.dataset.drawn=state.strokes
 }
 function reset(){
  for(const q of points)q.stamp=-30
  cursor=0;wrote=false;opened=tm;down=null;mouse=null;state.strokes=0
  state.on=true;bar.dataset.drawn=0
  halo.visible=true;frame=0
 }
 function stop(){
  state.on=false;state.mix=0;down=null;halo.visible=false;mouse=null
 }
 function click(e){
  if(state.mix<.94)return
  down=e.pointerId;cv.setPointerCapture(e.pointerId)
  mouse=null;move=0
  dragLight(e)
 }
 function dragLight(e){
  if(down!==e.pointerId)return
  const u=2*e.clientX/innerWidth-1,v=1-2*e.clientY/innerHeight
  const p=project(u,v)
  if(!mouse){mouse=p.clone();add(p,tm);return}
  const d=mouse.distanceTo(p)
  if(d<.039)return
  move+=d
  const n=Math.min(48,Math.ceil(d/.081))
  for(let i=1;i<=n;i++)add(mouse.clone().lerp(p,i/n),tm,.8+.29*Math.cos(i))
  mouse.copy(p)
 }
 function lift(e){
  if(down!==e.pointerId)return
  dragLight(e);down=null
  if(move<.081){
   const edge=Math.min(1,cam.aspect),u=clamp(2*e.clientX/innerWidth-1,-.94+.201*edge/cam.aspect,.94-.201*edge/cam.aspect)
   stamp(u,clamp(1-2*e.clientY/innerHeight,-.72,.63),.67)
  }else{state.strokes++;bar.dataset.drawn=state.strokes}
  mouse=null
 }
 function step(dt){
  if(!state.on)return
  const elapsed=tm-opened
  const k=state.mix=arc(.17,3.34,elapsed)
  if(k>.999&&!wrote){stamp(cam.aspect<.8?-.38:-.576,.005,.91);wrote=true}
  if(!down)frame+=dt
  const phi=.431+.351*Math.sin(.173*frame-1.06),beta=.573+.097*Math.sin(frame*.215)
  const dist=22.78-1.52*Math.cos(.28*frame)
  at.set(.04,.36,-1.15)
  eye.setFromSphericalCoords(dist,pi*.5-beta,phi).add(at)
  for(let i=0;i<N;i++){
   const q=points[i],a=q.s,age=tm-q.stamp
   let power=0
   const j=i*51.229
   if(age>=0&&age<q.duration){
    const f=arc(2.6,q.duration,age),radius=.013+f*.829
    power=(1-f)*q.brightness*(.89+.21*Math.sin(j+tm*4.71))
    q.p.lerp(q.to,1-Math.exp(-dt*13))
    x[i*3]=q.p.x+radius*Math.sin(a+tm*2.46)
    x[i*3+1]=q.p.y+f*.793+radius*Math.cos(1.74*tm+j)
    x[i*3+2]=q.p.z+.039*Math.sin(tm*2.09+a)+f*.29
   }else if(i<156){
    const r=(3.39+4.74*(.5+.5*Math.sin(j*.82)))
    const t0=tm*.097+a,u=arc(.0,3.23,elapsed-i*.004)
    x[i*3]=lerp(.24,Math.cos(t0)*r,u)
    x[i*3+1]=lerp(.54,.37+.81*Math.sin(3.32*a+tm*.85)+1.81*(.5+.5*Math.cos(j*.48)),u)+Math.sin(u*pi)*1.04
    x[i*3+2]=lerp(.83,Math.sin(t0)*r-1,u)
    power=arc(.2,1.85,elapsed)*(.36+.34*Math.cos(j+tm*2))
   }
   attr[i*2]=power;attr[i*2+1]=.47+.38*Math.sin(i*5)
  }
  geom.attributes.position.needsUpdate=geom.attributes.shine.needsUpdate=true
 }
 function camera(target,field){
  if(!state.on)return field
  const k=state.mix
  cam.position.lerp(eye,k);target.lerp(at,k)
  uni.portrait.value*=1-arc(.03,.48,k)
  return lerp(field,33.7,k)
 }
 return {state,step,click,dragLight,lift,reset,stop,camera,stamp,cancel(){down=null;mouse=null}}
}
