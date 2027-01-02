// Room rendering. Coordinates in metres, Y up, +Z toward the viewer.
const $=id=>document.getElementById(id),cv=$('view')
const {Vector3:V,Color,MathUtils:{clamp,damp,lerp}}=T
const renderer=new T.WebGLRenderer({canvas:cv,powerPreference:'high-performance',preserveDrawingBuffer:true})
const scene=new T.Scene(),cam=new T.PerspectiveCamera(31,1,.5,60)
const target=new V(0,.78,0),groups={},boxes={},parts={},pickable=[],palette=[],glass=[]
const color=x=>new Color(x),vec=(...x)=>new V(...x),pi=Math.PI
function node(parent,name,x=0,y=0,z=0){
 const n=new T.Group();n.name=name;n.position.set(x,y,z);parent.add(n);return n
}
const cat=node(scene,'cat',.3,0,.62),body=node(cat,'body'),head=node(body,'head',0,.41,.06)
Object.assign(parts,{body,head,eyes:node(head,'eyes',0,.15,.25),tail:node(body,'tail',.11,.12,-.12),pawL:node(body,'pawL',-.097,.19,.11),pawR:node(body,'pawR',.097,.19,.11)})
const ambient=new T.HemisphereLight(0xfff5e5,0xe9b8a4,1.52),key=new T.DirectionalLight(0xffecd5,1.5)
key.position.set(5,9,4);key.castShadow=true
Object.assign(key.shadow.camera,{left:-10,right:10,bottom:-10,top:10,near:.2,far:46})
key.shadow.camera.updateProjectionMatrix();key.shadow.mapSize.set(3072,3072)
key.shadow.bias=-.00018;key.shadow.normalBias=.008;key.shadow.radius=2.3
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
const back=new T.DirectionalLight(0xfff5dc,.88);back.position.set(-3,6,-7)
key.target.position.set(0,.6,-5.4);scene.add(key,key.target,ambient,back)
const points=data.lights.map(({p,color,power,range})=>{
 const l=new T.PointLight(color,power,range);l.position.set(...p);scene.add(l);return l
})
// Rounded cuboids, compressed interior spans preserve parallel flat faces.
function fillet(s,r){
 const g=new T.BoxGeometry(1,1,1,7,7,7),p=g.attributes.position,n=g.attributes.normal
 const q=vec(),a=vec(),outer=s.map(v=>v*.5),radius=outer.map(v=>Math.min(v*.99,r))
 for(let i=0;i<p.count;i++){
  q.fromBufferAttribute(p,i)
  for(let j=0;j<3;j++){
   let v=q.getComponent(j),d=Math.sign(v),b=outer[j]-radius[j]
   a.setComponent(j,d*b);q.setComponent(j,d*Math.max(0,(Math.abs(v)*7-.5)/3))
  }
  q.normalize()
  p.setXYZ(i,a.x+q.x*radius[0],a.y+q.y*radius[1],a.z+q.z*radius[2])
  n.setXYZ(i,...q.divide(vec(...radius)).normalize().toArray())
 }
 return g
}
const matCache=new Map(),tmp=new T.Object3D(),batches=new Map(),base={
 sphere:new T.SphereGeometry(.5,20,14),cone:new T.ConeGeometry(.5,1,24),cyl:new T.CylinderGeometry(.5,.5,1,32),box:new T.BoxGeometry()
}
const accents={
 '#d55742':['#d55742','#5069aa','#ad4f7a'],'#f17a59':['#f17a59','#788dde','#db7299'],
 '#f98a65':['#f98a65','#879bd5','#ec91ad'],'#ee7856':['#ee7856','#5670aa','#b56589'],
 '#ff9162':['#ff9162','#8eacda','#e898b4'],'#37798e':['#37798e','#5d618f','#884864'],
 '#70bccc':['#70bccc','#929bd5','#d87d95'],'#8cd0cd':['#8cd0cd','#b3cbe7','#f3bda5']
}
Object.assign(parts,{hindL:node(body,'hindL',-.16,.2,-.12),hindR:node(body,'hindR',.16,.2,-.12)})
let tailStart=data.objects.length-16
for(const [i,o] of data.objects.entries()){
 if(o.alpha)continue
 const [x,y,z]=o.p,[w,h,d]=o.s
 let parent=scene,tag=o.group||''
  if(tag==='cat')continue
  if(tag){
  if(!groups[tag])groups[tag]=node(scene,tag)
  parent=groups[tag]
 }
 const accent=accents[o.color]&&tag!=='cat'?(tag==='move_bed'||!tag&&(z< -1.9&&y>1.4||y<.05&&y>0)):''
 const radius=o.radius||(o.shape==='box'&&Math.min(...o.s)>.035?Math.min(...o.s)*.14:0)
 const k=[surface(o),parent.name,o.shape,radius?o.s.join(',')+':'+radius:0,o.glow,accent?o.color:''].join('/')
 if(!batches.has(k))batches.set(k,{parent,tag,radius,accent,items:[]})
 batches.get(k).items.push(o)
}
scene.updateMatrixWorld()
for(const {parent,tag,radius,accent,items} of batches.values()){
 const o=items[0],glow=o.glow||0
 const k=[surface(o),accent?o.color:'',glow].join('/')
 if(!matCache.has(k)){
  const m=new T.MeshStandardMaterial({roughness:.83})
  if(accent)palette.push([m,accents[o.color]])
  if(glow){
    m.emissive.set(o.color);m.emissiveIntensity=glow
    glass.push([m,glow,o.color])
  }
  textile(m,surface(o));matCache.set(k,m)
 }
 const mesh=new T.InstancedMesh(radius?fillet(o.s,radius):base[o.shape],matCache.get(k),items.length)
 const origin=parent.getWorldPosition(vec())
 for(const [i,it] of items.entries()){
  tmp.position.set(...it.p).sub(origin);tmp.scale.set(...(radius?[1,1,1]:it.s))
  tmp.rotation.set(...(it.r||[0,0,0]).map(r=>r*pi/180));tmp.updateMatrix()
  mesh.setMatrixAt(i,tmp.matrix);mesh.setColorAt(i,color(accent?'#ffffff':it.color))
 }
 mesh.castShadow=mesh.receiveShadow=!glow;mesh.userData.tag=tag;parent.add(mesh)
 if(tag)pickable.push(mesh)
 if(surface(o)==='fur')fibres(mesh,items)
}
for(const [tag,g] of Object.entries(groups)){
 boxes[tag]=new T.Box3().setFromObject(g)
 const mid=boxes[tag].getCenter(vec());mid.y=0
 g.position.copy(mid);g.userData.home=mid
 g.children.forEach(m=>m.position.sub(mid))
 boxes[tag].translate(mid.clone().negate())
}
groups.move_nightstand.attach(points[3])
const kitten=makeKitten()
const glowCat=new T.PointLight(0xffd48f,1.1,2.7);scene.add(glowCat)
function changeStyle(n){palette.forEach(([m,c])=>m.color.set(c[n]))}
changeStyle(0)
const lampBounce=new T.PointLight(0xffaa4b,.2,4.4)
lampBounce.position.set(-1.29,1.91,.54);scene.add(lampBounce)
function shade(dark){
 const rise=Math.exp(-(((sunMinute-360)/73)**2)),fall=Math.exp(-(((sunMinute-1076)/74)**2))
 const warm=uni.gold.value=(.66*rise+fall)*(1-.85*uni.rain.value-.68*uni.snow.value)
 const az=(sunMinute-732)*.00455,alt=1.15*Math.cos((sunMinute-723)*.00382)
 const sun=uni.solar.value.set(Math.cos(az)*Math.cos(alt),Math.sin(alt),-Math.sin(az)*Math.cos(alt)).normalize()
 // The moon becomes the key as the sun dips under the ridge.
 key.position.copy(sun).lerp(vec(.068,.271,-1).normalize(),dark).normalize().multiplyScalar(22).add(key.target.position)
 key.color.set(0xffecd5).lerp(color(0xff972f),warm).lerp(color(0xa5c2ff),dark)
 
 lampBounce.intensity=.24+dark*2.18+.76*warm
 const rain=uni.rain.value,snow=uni.snow.value,cloud=rain+snow
 const lamps=Math.max(dark,.52*warm,.92*rain+.64*snow)
 glowCat.position.copy(cat.position).add(vec(.5,1.48,.52));glowCat.intensity=.17+lamps*2.44
 ambient.intensity=1.22-dark*.59-cloud*.14
 ambient.color.set(0xfffbed).lerp(color(0x889bed),dark).lerp(color(0x85b5e4),cloud*.83)
 ambient.groundColor.set(0xf5bdab).lerp(color(0x926184),dark).lerp(color(0x847da2),cloud*.63)
 back.color.set(0xffeed6).lerp(color(0x91b9ff),Math.max(dark,cloud));back.intensity=1.03-.33*dark
 ambient.color.lerp(color(0xf9bbbe),warm*.68);ambient.groundColor.lerp(color(0xc17983),warm*.77)
 back.color.lerp(color(0xffb781),warm);back.intensity*=1-.45*warm
 key.intensity=(1.49-dark*1.28+2.12*warm*(1-dark))*(1.-rain*.81-snow*.48)
 points.forEach((l,i)=>l.intensity=data.lights[i].power*(i===0?.69-.47*dark+.72*cloud:.35+lamps*1.83))
 points[0].color.set(0xffedbd).lerp(color(0xff942f),warm).lerp(color(0x95baff),Math.max(cloud,dark))
 for(const [m,g,c] of glass){
   m.emissiveIntensity=g*(g===1.1?2.5+lamps*3:g===.25?1+lamps*6:1)
   if(g===.37||g===.21){
    m.color.set(0xffffff).lerp(color(g===.37?0x273994:0x514989),dark)
    m.emissive.set(c).lerp(color(g===.37?0x192885:0x6574b7),dark)
   }
 }
}

// Warm points bloom in air, with real depth testing against the cabinet and curtains.
const dustMap=document.createElement('canvas');dustMap.width=dustMap.height=128
{
 const c=dustMap.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64)
 for(const [n,a] of [[0,1],[.08,.82],[.21,.49],[.46,.14],[1,0]])g.addColorStop(n,'rgba(255,255,255,'+a+')')
 c.fillStyle=g;c.fillRect(0,0,128,128)
}
const spriteTex=new T.CanvasTexture(dustMap)
function sprite(parent,position,size,tint){
 const m=new T.SpriteMaterial({map:spriteTex,color:tint,blending:T.AdditiveBlending,depthWrite:false,transparent:true})
 const s=new T.Sprite(m);parent.add(s);s.position.set(...position);s.scale.setScalar(size)
 return s
}
const halos=data.objects.filter(o=>o.glow===1.1).map(o=>{
 const lamp=o.group==='move_nightstand',g=lamp?groups.move_nightstand:scene
 const p=vec(...o.p).sub(g.position);p.z+=lamp?.15:.052
 return sprite(g,p.toArray(),lamp?1.22:.53,0xffac44)
})
let seed=4231
const rnd=()=> (seed=seed*16807%2147483647)/2147483647
const bits=Array.from({length:78},()=>[rnd(),rnd(),rnd(),rnd()])
const dustGeo=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(new Float32Array(bits.length*3),3)
dustGeo.setAttribute('position',pos)
const dust=new T.Points(dustGeo,new T.PointsMaterial({size:.085,map:spriteTex,color:0xffdd88,transparent:true,opacity:.73,blending:T.AdditiveBlending,depthWrite:false}))
dust.frustumCulled=false;scene.add(dust)
const flies=Array.from({length:19},(_,i)=>{
 const f=node(scene,'firefly')
 sprite(f,[0,0,0],.21,0xffbd35)
 const pin=new T.Mesh(new T.SphereGeometry(.012,7,5),new T.MeshBasicMaterial({color:0xfff8ad}))
 f.add(pin);return f
})
function atmosphere(t,dark,prize){
 flies.forEach((f,i)=>{
  f.visible=prize
  if(!prize)return
  const a=t*.32+i*2.4,r=1.1+(i%5)*.23
  f.position.set(Math.sin(a)*r,.53+(i%6)*.32+.16*Math.cos(a*4),Math.cos(a)*r*.92)
  f.scale.setScalar(.78+.31*Math.cos(i+t*2.32))
 })
 halos.forEach((s,i)=>s.material.opacity=(.29+dark*.5)*(.97+.03*Math.sin(t*3+i)))
 const extent=prize?2.3:1
 bits.forEach(([u,v,w,t0],i)=>{
  const cycle=t*.05*(1+.44*t0)
  pos.setXYZ(i,(u-.5)*extent*2+.18*Math.sin(v*7+cycle*4),.38+(v+cycle)%1*2.52,(w-.58)*extent*1.84-.4+.19*Math.cos(cycle*4+u*7))
 })
 pos.needsUpdate=true;dust.material.opacity=prize?.98:.71-dark*.49
 dust.material.size=prize?.124:.067;dust.material.color.set(prize?0xffee73:0xfff6b9)
}
// Resolve scene depth and HDR colour into one full-screen pass. Contact occlusion
// uses depth discontinuity rejection so thin leaves do not darken distant walls.
const high=renderer.extensions.has('EXT_color_buffer_float')
const source=new T.WebGLRenderTarget(1,1,{type:high?T.HalfFloatType:T.UnsignedByteType,samples:4,depthTexture:new T.DepthTexture(1,1)})
const stage=new T.Scene(),screen=new T.OrthographicCamera(-1,1,1,-1,0,1)
const noiseBytes=Uint8Array.from({length:256*256*4},()=>rnd()*256)
const noise=new T.DataTexture(noiseBytes,256,256)
noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearFilter;noise.needsUpdate=true
const uni={solar:vec(0,1,0),gold:0,slide:0,rain:0,snow:0,rgb:source.texture,depth:source.depthTexture,noiseMap:noise,invP:cam.projectionMatrixInverse,
 world:cam.matrixWorld,day:1,px:new T.Vector2(),clock:0,lampsOnBank:[],focalDistance:2.46,portrait:0}
for(const k in uni)uni[k]={value:uni[k]}
const post=new T.ShaderMaterial({uniforms:uni,
 vertexShader:`varying vec2 p;
 void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 uniform sampler2D rgb,depth,noiseMap;
 uniform mat4 invP,world;
 uniform vec2 px;
 uniform float day,clock,gold,focalDistance,portrait;uniform vec3 solar;
 uniform vec4 lampsOnBank[17];
 ${skyFx}
 varying vec2 p;
 vec3 posAt(vec2 q){
  float d=texture2D(depth,q).r;
  vec4 v=invP*vec4(q*2.-1.,d*2.-1.,1.);
  return v.xyz/v.w;
 }
 float rand(vec2 q){return fract(52.982*fract(dot(q,vec2(.06711056,.00583715))));}
 float ao(vec3 v){
  vec3 u=posAt(p+vec2(px.x,0.))-v;
  vec3 w=v-posAt(p-vec2(px.x,0.));
  vec3 r=posAt(p+vec2(0.,px.y))-v;
  vec3 s=v-posAt(p-vec2(0.,px.y));
  vec3 n=normalize(cross(abs(u.z)<abs(w.z)?u:w,abs(r.z)<abs(s.z)?r:s)+vec3(0.,0.,.0000001));
  float ang=rand(gl_FragCoord.xy)*6.283;
  vec2 dir=vec2(cos(ang),sin(ang));
  vec2 range=vec2(px.x/px.y,1.)*.22/(-v.z*invP[1][1]);
  float acc=0.;
  for(int i=0;i<18;i++){
    float scale=(float(i)+1.)/18.;
    vec3 diff=posAt(p+dir*range*scale*scale+dir*px*1.21)-v;
    float dist=length(diff);
    acc+=max(.0,dot(n,diff)/max(.0001,dist)-.11)*(1.-smoothstep(.055,.56,dist));
    dir=mat2(-.737,.675,-.675,-.737)*dir;
  }
  return max(.31,1.-acc*.143);
 }
 float noise2(vec2 q){return texture2D(noiseMap,q/256.).x-.5;}
 // Warm bounce from stone lanterns. Integrate the shallow mist only over
 // the part of the sightline between the camera and visible geometry.
 vec3 wetlands(vec3 c,vec3 p,vec3 n){
   vec3 ray=p-world[3].xyz;
   float span=length(ray);
   float local=0.;
   for(int i=0;i<17;i++){
    vec4 bulb=lampsOnBank[i];
    vec3 delta=bulb.xyz-p;
    float q=dot(delta,delta)/max(.18,bulb.w*bulb.w);
    float facing=max(0.,dot(normalize(delta),n));
    local+=smoothstep(0.,1.,1.-q*.247)*(.28+.72*facing)/(.26+q*2.15);
   }
   vec3 lit=c*vec3(.83,.98,1.16);
   lit+=min(2.8,local)*(.091+max(c,vec3(0.)))*vec3(1.65,.63,.108);
   if(p.y<3.&&span>1.5){
    vec3 at=normalize(ray);
    float run=min(span,4.4);
    float haze=0.;
    for(int j=0;j<7;j++){
     float a=(float(j)+.45)/7.;
     vec3 air=p-at*(run*a);
     float f=noise2(air.xz*vec2(.47,.58)+clock*vec2(.034,-.065));
     f+=.52*noise2(air.xz*vec2(1.59,1.79)-clock*.054);
     f+=.205*noise2(air.xz*vec2(3.9,3.07)+clock*.145);
     float layer=1.-smoothstep(.0,1.31+.51*f,air.y+.37+f*.36);
     haze+=layer*smoothstep(-.043,.48,f+.066);
    }
    float veil=min(.43,haze*(.038+.008*run))*(.58+.42*smoothstep(3.,9.,span));
    lit=mix(lit,vec3(.176,.304,.449)+vec3(.081,.054,.018)*local,veil);
   }
   lit=mix(lit,vec3(.042,.086,.161),.36*smoothstep(13.,26.,span));
   return mix(c,lit,1.-day);
 }
 float rays(vec3 x){
   vec2 q=x.xy+vec2(.42*solar.x-.11,mix(.67,.31,gold))*(x.z+2.09)-vec2(.05,1.97);
   float soft=.035+.018*max(x.z+2.,0.);
   vec2 a=vec2(.844,.847)-abs(q);
   float windowMask=smoothstep(-soft,soft,min(a.x,a.y));
   float crossbar=smoothstep(-soft,soft,min(abs(q.x)-.039,abs(q.y-.15)-.045));
   return windowMask*(.25+.75*crossbar);
 }
 void main(){
  vec3 v=posAt(p),w=(world*vec4(v,1.)).xyz;
  vec3 col=texture2D(rgb,p).rgb;
  // Reconstruct the circle of confusion from the current view projection.
  // Reject foreground samples in the background gather to keep fur sharp.
  float farFocus=portrait*smoothstep(.37,2.52,-v.z-focalDistance);
  if(farFocus>.006){
    float r=farFocus*6.95;
    vec3 weighted=col;float total=1.;
    for(int i=0;i<23;i++){
     float k=float(i),a=k*2.39996;
     vec2 u=p+vec2(cos(a),sin(a))*px*r*sqrt((k+.33)/23.);
     float w=smoothstep(.27,.62,-posAt(u).z-focalDistance);
     vec3 c=texture2D(rgb,u).rgb;
     w*=1.+.93*smoothstep(.78,2.,c.r);
     weighted+=w*c;total+=w;
    }
    col=weighted/total;
  }
  float occ=1.;
  if(v.z > -57.){
    occ=mix(ao(v),1.,farFocus*.84);
    col*=1.+.022*noise2(w.xz*160.);
    col*=mix(vec3(.81,.65,.61),vec3(1.),occ)*occ;
    float exterior=step(3.27,abs(w.x))+step(2.61,abs(w.z))+step(w.y,-.21);
    float light=rays(w)*smoothstep(-2.08,-1.5,w.z);
    if(exterior<.5)col+=day*(1.-rain-snow)*light*(1.+gold*.62)*(vec3(.52,.32,.11)*col+.055*vec3(1.,.7,.31));
    if(exterior>.5)col+=precipitation(p*vec2(px.y/px.x,1.),clock)*(.22+.48*snow)*vec3(.68,.87,1.);
    float haze=0.;
    for(int i=0;i<7;i++){
      vec3 spot=w+normalize(world[3].xyz-w)*float(i)*.31;
      haze+=rays(spot)*(1.-smoothstep(.4,2.4,spot.z));
    }
    if(exterior<.5)col+=day*(1.-rain-snow)*haze*(.011+.009*gold)*vec3(1.,.73,.32);
  }
  if(day<.97){
   if(v.z> -57. && (abs(w.x)>3.18 || abs(w.z)>2.55 || w.y<-.27)){
     vec3 n=normalize(cross(dFdx(w),dFdy(w))+vec3(1e-6));
     col=wetlands(col,w,n);
   }
   float glimmer=0.;
   for(int i=0;i<8;i++){
    float a=float(i)*2.39996;
    vec2 point=p+vec2(cos(a),sin(a))*(3.+float(i)*1.19)*px;
    glimmer+=max(0.,min(3.,texture2D(rgb,point).r)-1.17);
   }
   col+=glimmer*vec3(.021,.009,.003)*(1.-day);
  }
  col=col*(1.13+col*.165)/(1.+col*.46);
  col=mix(col,vec3(.84)+.16*(1.-exp(-max(vec3(.0),col-.84)*6.25)),step(.84,col));
  col*=1.-.23*dot(p-.5,p-.5);
  col+=.003*(rand(p/px)-.5);
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }`})
// Draw the background before geometry so MSAA also softens the outer silhouette.
const card=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 uniforms:uni,depthTest:false,depthWrite:false,vertexShader:post.vertexShader,
 fragmentShader:`varying vec2 p;uniform vec2 px;uniform mat4 projectionMatrix;uniform sampler2D noiseMap;
 float veil(vec2 p){
  float a=0.,w=.53;
  for(int k=0;k<5;k++){a+=texture2D(noiseMap,p/256.).r*w;p=p*2.08+4.57;w*=.5;}
  return a;
 }uniform float day,clock,gold;uniform vec3 solar;
 ${skyFx}
 void main(){
    vec3 col=vec3(0.);
    vec2 q=(p-vec2(.5,.5))*vec2(px.y/px.x,1.);
    float glow=exp(-dot(q,q)*3.5);
    vec3 rd=normalize(transpose(mat3(viewMatrix))*vec3(q*(2./projectionMatrix[1][1]),-1.));
    float altitude=rd.y;
    vec2 polar=vec2(atan(rd.x,-rd.z),asin(rd.y));
    float elevation=smoothstep(-.035,.39,altitude);
    vec3 morning=mix(vec3(1.35,1.07,.706),vec3(.11,.435,.78),elevation);
    vec3 midnight=mix(vec3(.174,.127,.294),vec3(.006,.013,.068),elevation);
    float dust=0.;
    for(int k=0;k<2;k++){
      vec2 stars=polar*(74.+68.*float(k));
      vec2 cell=floor(stars);
      float seed=rand2(cell);
      float radius=length(fract(stars)-.23-.54*vec2(rand2(cell+1.),rand2(cell+2.)));
      float sparkle=(.63+.36*sin(clock*(1.05+seed)+seed*8933.));
      dust+=step(.951+.029*float(k),seed)*sparkle*(exp(-radius*radius*69.)+.16*exp(-radius*radius*11.));
    }
    midnight+=dust*vec3(1.,.84,.68);
    float moon=distance(rd,normalize(vec3(.068,.271,-1.)));
    float sunD=distance(rd,solar);
    vec3 sunset=mix(vec3(1.92,.63,.16),vec3(.88,.295,.32),smoothstep(.04,.22,altitude));
    sunset=mix(sunset,vec3(.076,.073,.245),smoothstep(.17,.54,altitude));
    morning=mix(morning,sunset,gold);
    vec2 cp=vec2(rd.x*4.,altitude*17.)/(.82+max(0.,altitude));cp.x+=clock*.025;
    float cloud=smoothstep(.37,.69,veil(cp+vec2(2.,24.83)))*smoothstep(.033,.155,altitude);
    morning=mix(morning,mix(vec3(1.24,1.06,.89),mix(vec3(2.,.9,.34),vec3(.7,.24,.27),smoothstep(.14,.45,altitude)),gold),cloud*.93);
    midnight-=dust*vec3(1.,.84,.68)*(1.-smoothstep(.045,.05,moon));
    col=mix(midnight,morning,day);
    col+=day*vec3(1.,.72,.24)*(exp(-sunD*7.)*.89+exp(-sunD*21.)*2.1+4.*(1.-smoothstep(.042,.044,sunD)))*(1.-cloud*.58);
    col+=(1.-day)*vec3(1.,.77,.35)*(.36*exp(-moon*18.)+.103*exp(-moon*6.)+1.32*(1.-smoothstep(.046,.048,moon)));
    float n=polar.x*8.+clock*.033;
    float fog=exp(-abs(altitude-.108-.012*sin(n*1.8)-.006*sin(n*4.2))*42.);
    col+=mix(vec3(.07,.068,.158),vec3(.4,.38,.26),day)*fog*(.57+.43*cos(n*1.14));
    float skyMix=rain+snow;
    vec3 storm=mix(vec3(.021,.045,.092),vec3(.164,.283,.39),glow)*(day*.65+.35);
    vec3 winter=mix(vec3(.184,.277,.401),vec3(.53,.61,.79),glow)*(day*.78+.22);
    col=mix(col,storm,rain);
    col=mix(col,winter,snow);
    col+=vec3(.69,.82,.99)*precipitation(q,clock)*(.25+.54*snow);
    gl_FragColor=vec4(col,1.);
 }`
}))
card.renderOrder=-100;card.frustumCulled=false;scene.add(card)
valleyWindow()
scene.traverse(obj=>{if(obj.material)obj.material.fog=false})
scene.fog=new T.FogExp2(0xb7dadb,.021)
const garden=makeGarden()
stage.add(new T.Mesh(new T.PlaneGeometry(2,2),post))
function resize(){
 const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio,1.75,Math.sqrt(2600000/(w*h)))
 renderer.setPixelRatio(dpr);renderer.setSize(w,h,false)
 const {width,height}=cv;source.setSize(width,height);uni.px.value.set(1/width,1/height)
 cam.aspect=w/h;cam.fov=2*Math.atan(Math.tan(31.8*pi/360)*Math.max(1,1.25/cam.aspect))*180/pi
 cam.updateProjectionMatrix()
}
window.onresize=resize;resize()
function paint(t,dark,prize){
 shade(dark);atmosphere(t,Math.max(dark,uni.rain.value+uni.snow.value),prize);uni.day.value=1-dark;uni.clock.value=t
 sunroom?.step(t-(paint.lastT??t),t,dark,weather,sunMinute,!outside&&!outing&&dolly<.07)
 paint.lastT=t
 garden.tick(t,dark)
 renderer.setRenderTarget(source);renderer.render(scene,cam)
 renderer.setRenderTarget(null);renderer.render(stage,screen)
}






