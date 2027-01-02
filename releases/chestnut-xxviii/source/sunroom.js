// Additional indoor light transport, in metres. The exterior and the user's
// lamp settings remain independent. Uses the existing depth resolve and tone curve.
function makeSunroom(){
 const beam={value:new T.Vector2()}, gain={value:0},active={value:0}
 const caster=new T.Scene(),eye=new T.OrthographicCamera(-1.39,1.39,1.24,-1.24,.06,7.2)
 const depth=new T.WebGLRenderTarget(640,640,{depthTexture:new T.DepthTexture(640,640)})
 const clip=new T.Matrix4()
 // Only copy draw handles into the aperture pass. Do not draw scenery,
 // ambient particles, lights, window or wall that would occlude the aperture.
 const solid=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide})
 const copies=new Map(), roots=[...Object.values(groups),cat]
 function inventory(root){
  root.traverseVisible(o=>{
   if(!o.isMesh||o.isSprite||o.material?.depthWrite===false||o.material?.transparent||o.isSkinnedMesh||o.material?.wireframe)return
   let proxy=copies.get(o)
   if(!proxy){
    proxy=o.isInstancedMesh?new T.InstancedMesh(o.geometry,solid,0):new T.Mesh(o.geometry,solid)
    if(o.isInstancedMesh){
     proxy.instanceMatrix=o.instanceMatrix
     proxy.instanceColor=null;proxy.morphTexture=null
    }
    proxy.matrixAutoUpdate=false;proxy.frustumCulled=false
    caster.add(proxy);copies.set(o,proxy)
   }
   proxy.matrix.copy(o.matrixWorld)
   proxy.visible=true
   if(proxy.isInstancedMesh){proxy.count=o.count;proxy.instanceMatrix=o.instanceMatrix}
  })
 }
 // Layout data includes both broad footprints and marks at the foot of each leg.
 const marks=data.objects.filter(o=>o.alpha&&groups[o.group]).map(o=>{
  const g=groups[o.group]
  const home=g.userData.home||g.position
  return {g,local:vec(...o.p).sub(home),r:o.s[0]*.5,d:o.s[2]*.5}
 })
 const shadows=marks.map(()=>new T.Vector4())
 const paws=[parts.pawL,parts.pawR,parts.hindL,parts.hindR]
 const feet=paws.map(()=>vec()),basePos=vec(),scratch=vec()
 const u={shaftSlope:beam,sunRoom:active,shaftPower:gain,
  shadeMap:{value:depth.depthTexture},shadeView:{value:clip},floorMarks:{value:shadows},
  catBase:{value:basePos},catFeet:{value:feet}}
 Object.assign(post.uniforms,u)
 const glsl=`
 uniform vec2 shaftSlope;
 uniform float shaftPower,sunRoom;
 uniform sampler2D shadeMap;
 uniform mat4 shadeView;
 uniform vec4 floorMarks[${marks.length}];
 uniform vec3 catBase,catFeet[4];

 // Trace a point back to the wooden sash. Grow the penumbra with distance.
 vec2 aperture(vec3 x){return x.xy-shaftSlope*(x.z+2.097)-vec2(.05,1.965);}
 float lattice(vec2 q,float b){
   vec2 e=vec2(.865,.838)-abs(q-vec2(.085,0.));
   float edge=smoothstep(-b,b,min(e.x,e.y));
   float bar=min(abs(q.x)-.048,abs(q.y-.155)-.052);
   return edge*(.045+.955*smoothstep(-b,b,bar));
 }
 float shade(vec3 w){
   vec3 uv=(shadeView*vec4(w,1.)).xyz*.5+.5;
   float gap=uv.z-texture2D(shadeMap,uv.xy).r;
   float spread=.0037+.011*smoothstep(.001,.19,gap);
   vec2 arm=vec2(spread,0.);
   float a=0.;
   for(int i=0;i<14;i++){
     float r=sqrt((float(i)+.5)/14.);
     float d=texture2D(shadeMap,uv.xy+arm*r).r;
     a+=smoothstep(.001+.003*r,.002+.007*r,uv.z-d);
     arm=mat2(-.737,.675,-.675,-.737)*arm;
   }
   return a/14.;
 }
 float grounding(vec3 w){
   float amount=0.;
   if(w.y<.085){
    for(int i=0;i<${marks.length};i++){
      vec4 mark=floorMarks[i];
      vec2 q=abs(w.xz-mark.xy);
      bool leg=mark.z<.14;
      vec2 d=max(q-mark.zw*(leg?.29:.64),0.)/(mark.zw*.41+(leg?.037:.132));
      float k=max(.0,1.-.56*dot(d,d));
      amount+=k*k*k*(leg?.52:.34);
    }
    amount*=1.-smoothstep(.034,.085,w.y);
   }
   vec3 delta=w-catBase;
   float h=clamp(-delta.y,0.,1.);
   float radius=.273+.28*h;
   float f=dot(delta.xz,delta.xz)/(radius*radius);
   float body=exp2(-1.65*f)*(.83-.61*h)*(1.-smoothstep(.0,.071,delta.y));
   for(int i=0;i<4;i++){
    vec3 p=w-catFeet[i];
    body+=.48*exp2(-178.*dot(p.xz,p.xz)-9.*abs(p.y))*(1.-smoothstep(.0,.041,p.y));
   }
   return clamp(amount+body,0.,.89);
 }
 // Integrate only the part of the view ray inside the luminous air. A
 // narrow halo and a wider low-density volume give the beams a soft core.
 float airLight(vec3 w){
   vec3 ray=world[3].xyz-w;
   float len=min(length(ray),4.65);
   vec3 ds=normalize(ray)*len/11.;
   float a=0.;
   for(int i=0;i<11;i++){
    vec3 x=w+ds*(float(i)+.5);
    vec2 q=aperture(x);
    float b=.055+.042*max(.0,x.z+2.);
    float cone=lattice(q,b);
    if(cone>.001){
     vec3 lightUV=(shadeView*vec4(x,1.)).xyz*.5+.5;
     float z=texture2D(shadeMap,lightUV.xy).r;
     cone*=1.-.68*smoothstep(.001,.08,lightUV.z-z);
     cone*=.67+.21*cos(7.*q.x-.5*q.y)+.12*cos(15.*q.x+.21*clock);
    }
    float gate=smoothstep(-2.18,-1.84,x.z)*(1.-smoothstep(-1.6,2.4,x.z));
    a+=gate*(cone+.13*exp(-dot(q,q)*1.12));
   }
   return a*len/11.;
 }
 vec3 indoor(vec3 col,vec3 w,float occ){
   float contact=grounding(w);
   col*=1.-vec3(.8,.87,.9)*contact;
   if(shaftPower<.002)return col;
   vec2 q=aperture(w);
   float span=max(.0,w.z+2.);
   float apertureLight=lattice(q,.014+.018*span)*smoothstep(-2.09,-1.77,w.z);
   float direct=0.;
   if(apertureLight>.001){
    float occlusion=shade(w);
    float tree=noise2(q*7.+vec2(.1*clock,.1*cos(.6*clock)))+.5*noise2(q*18.+clock*.11);
    float leaves=smoothstep(.012,.57,tree-.21*q.x+.076*q.y);
    direct=apertureLight*(1.-.925*occlusion)*(.985-.53*leaves)*(.45+.55*occ)*(1.-contact*.68);
   }
   vec3 honey=mix(vec3(1.,.72,.34),vec3(1.,.45,.135),gold);
   float a=airLight(w);
   vec3 toSun=normalize(vec3(-shaftSlope,-1.));
   vec3 toward=normalize(world[3].xyz-w);
   float bright=dot(roomNormal,toSun);
   float rim=pow(1.-clamp(dot(roomNormal,toward),.0,1.),2.8);
   float facing=smoothstep(-.52,.23,bright);
   float nearby=1.-smoothstep(.40,.65,length((w-catBase-vec3(0.,.42,0.))*vec3(1.,.73,1.)));
   float roll=facing*rim*(.235+.46*nearby);
   // Prevent the projected patch from running down the front of the plinth.
   direct*=mix(.23,1.,smoothstep(-.045,.01,w.y))*(.49+.51*facing);
   vec3 bounce=col*vec3(.634,.657,.741);
   bounce+=nearby*vec3(.148,.104,.073)*col;
   bounce+=vec3(.89,.55,.19)*roll*(.16+.84*direct);
   bounce+=col*vec3(.07,.045,.015)*facing*exp(-dot(q,q));
   float sheen=pow(max(0.,dot(roomNormal,normalize(toSun+toward))),22.);
   sheen*=smoothstep(-.04,.0,w.y)*(1.-smoothstep(.002,.033,w.y));
   vec3 lit=bounce+direct*honey*(col*1.18+.082+.23*sheen);
   lit+=a*honey*(.149+.067*gold);
   return mix(col,lit,shaftPower);
 }
 `
 const before=post.fragmentShader.replace('float ao(vec3 v){','vec3 roomNormal;float ao(vec3 v){').replace('float ang=rand(gl_FragCoord.xy)','roomNormal=mat3(world)*n;float ang=rand(gl_FragCoord.xy)')
 const start=before.indexOf("float rays(vec3 x)")
 const main=before.indexOf("void main()",start)
 const section=before.indexOf("float light=rays(w)",main)
 const end=before.indexOf("if(day<.97)",section)
 if(start<0||main<0||section<0||end<0)throw Error('Missing studio window pass')
 post.fragmentShader=before.slice(0,start)+glsl+before.slice(main,section)+`
    if(exterior<.5&&sunRoom>.5)col=indoor(col,w,occ);
    if(exterior>.5)col+=precipitation(p*vec2(px.y/px.x,1.),clock)*(.22+.48*snow)*vec3(.68,.87,1.);
   }
 `+before.slice(end)
 post.needsUpdate=true

 // A separate sparse layer for the sunlit specks. The existing sprite glow
 // continues to handle awards and lamps. Particle radius is capped at close range.
 let seed=18441
 const random=()=> (seed=seed*16807%2147483647)/2147483647
 const seeds=Float32Array.from({length:3*215},random)
 const motes=new T.BufferGeometry()
 motes.setAttribute('position',new T.BufferAttribute(seeds,3))
 const grains=new T.Points(motes,new T.ShaderMaterial({
  depthWrite:false,transparent:true,blending:T.AdditiveBlending,
  uniforms:{shaftSlope:beam,shaftPower:gain,clock:uni.clock,screenPx:uni.px},
  vertexShader:`
   uniform vec2 shaftSlope,screenPx;
   uniform float clock,shaftPower;
   varying float intensity;
   void main(){
    vec3 p=position;
    float phase=31.*p.y+42.*p.z;
    float span=.35+p.z*3.65+.086*sin(phase+.433*clock);
    vec2 f=vec2(.12+(p.x-.5)*1.71,(p.y-.5)*1.54);
    f+=vec2(.088*sin(phase+.28*clock),.123*cos(phase+.43*clock));
    vec3 w=vec3(f+shaftSlope*span+vec2(.05,1.965),span-2.097);
    vec4 mv=modelViewMatrix*vec4(w,1.);
    gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp((.006+.011*p.y)*projectionMatrix[1][1]/(-mv.z*screenPx.y),2.3,9.);
    intensity=shaftPower*(.31+.46*pow(.5+.5*cos(clock*1.8+phase),3.))*smoothstep(.03,.46,w.y)*smoothstep(.24,1.,-mv.z);
   }`,
  fragmentShader:`
   varying float intensity;
   void main(){
    vec2 u=gl_PointCoord-.5;
    float d=dot(u,u);
    gl_FragColor=vec4(1.,.83,.43,intensity*(exp(-d*48.)+.18*exp(-d*13.)));
   }`
 }))
 grains.frustumCulled=false;scene.add(grains)
 const center=vec(.05,1.965,-2.26)
 function step(dt,tm,night,weather,sunMinute,inside){
  active.value=+!!inside
  grains.visible=false
  if(!inside)return
  const sun=(sunMinute-732)/374
  beam.value.set(.315-.478*sun,-.693+.315*sun*sun)
  const cloudy=clamp(uni.rain.value+uni.snow.value,0,1)
  gain.value=(1-night)*(1-cloudy)
  for(const root of roots)root.updateWorldMatrix(true,true)
  marks.forEach(({g,local,r,d},i)=>{
   scratch.copy(local).applyMatrix4(g.matrixWorld)
   const swap=Math.abs(Math.sin(g.rotation.y))>.5
   shadows[i].set(scratch.x,scratch.z,swap?d:r,swap?r:d)
  })
  basePos.set(0,.04,0).applyMatrix4(cat.matrixWorld)
  paws.forEach((paw,i)=>feet[i].set(0,i<2?-.151:-.12,i<2?.043:.065).applyMatrix4(paw.matrixWorld))
  if(!cat.visible){basePos.y=-55;for(const p of feet)p.y=-55}
  if(gain.value<.002)return
  grains.visible=true
  eye.position.copy(center)
  eye.lookAt(scratch.set(beam.value.x,beam.value.y,1).add(center))
  eye.updateMatrixWorld()
  clip.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
  copies.forEach(proxy=>proxy.visible=false)
  for(const root of roots)inventory(root)
  const prior=renderer.getRenderTarget()
  renderer.setRenderTarget(depth)
  renderer.render(caster,eye)
  renderer.setRenderTarget(prior)
 }
 return {step}
}
