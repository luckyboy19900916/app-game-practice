// One indexed landscape for the pond, the reflection pass and the travelling
// camera. Angular coordinates start behind the pagoda, increasing towards +X.
function makeHills(root){
 const {sin,cos,pow,abs,exp,max,min,sqrt,floor}=Math, tau=2*pi
 let seed=491381
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 const between=(a,b)=>a+(b-a)*rand(), pick=a=>a[floor(a.length*rand())]
 const position=[],rgb=[],dataUV=[],indices=[]
 function point(v,c,depth,kind=0){
   const i=position.length/3
   position.push(v.x,v.y,v.z);rgb.push(c.r,c.g,c.b);dataUV.push(depth,kind)
   return i
 }
 const tri=(i,j,k)=>indices.push(i,j,k)
 function join(a,b){
   for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length
    tri(a[i],b[i],a[j]);tri(a[j],b[i],b[j])
   }
 }
 const polar=(a,r,y)=>vec(sin(a)*r,y,-cos(a)*r)
 const radial=(a)=>vec(sin(a),0,-cos(a))
 const side=(a)=>vec(cos(a),0,sin(a))
 const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
 const saddle=a=>ease((1.-cos(a)-.004)/.073)
 // Irregular, asymmetrical summits. Each layer has its own erosion scale.
 const peaks=[]
 for(const count of [23,27,31]){
   const range=[]
   for(let j=0;j<count;j++){
    range.push([tau*(j+rand()*.95)/count,between(.041,.145),between(.027,.14),between(.32,1.02),between(.53,1.32)])
   }
   peaks.push(range)
 }
 function top(a,k){
   let sum=.0
   for(const [axis,left,right,h,gamma] of peaks[k]){
    let delta=a-axis
    if(delta< -pi)delta+=tau
    if(delta>pi)delta-=tau
    if(abs(delta)>.57)continue
    const x=delta/(delta>0?right:left)
    const bump=h*exp(-pow(x*x,.65+.49*gamma))
    sum=.5*(sum+bump+sqrt((sum-bump)**2+.00004))
   }
   let region=.79+.18*sin(a*3.0+k*1.8)+.09*sin(a*7.+k)
   const contour=.4*sin(a*39.+k*17)+.25*sin(a*89.+7*k)+.13*sin(a*169.+k)
   return [.68,.26,.08][k]+[9.6,6.8,2.15][k]*(.28+.72*sum)*region*(.41+.59*saddle(a))+contour*(.6-.12*k)
 }
 const radius=[30.6,23.8,17.5], depth=[.93,.6,.19]
 const ridges=[0x718fac,0x49798d,0x385f68].map(color)
 const jade=[0x80aba4,0x569989,0x427e66].map(color)
 function summit(a,k){
   return radius[k]+.55*sin(a*7.+k)+.31*sin(a*19.+.6*k)+.18*sin(a*43.+k)
 }
 const trees=[]
 for(let k=0;k<3;k++){
   const n=496
   let row=[]
   const h=Array.from({length:n},(_,i)=>top(tau*i/n,k))
   for(let j=0;j<=11;j++){
    const u=j/11, strip=[]
    for(let i=0;i<n;i++){
      const a=tau*i/n
      const wall=sin(a*23.+k)+.51*sin(a*61.+1.9*k+u)+.26*sin(a*112.-u*3.4)
      const terrace=.14*sin(18.*u+1.7*wall)+.057*sin(42*u+sin(a*41.))
      const travel=pow(u,.76)
      const r=summit(a,k)-(k===2?3.32:4.52)*travel+
         (.49*wall+terrace+.16*sin(79*a+u*2.))*sin(u*pi)
      const y=h[i]*(1-u)-2.21*u+(.17*wall+.055*sin(a*67.+u*17.))*sin(u*pi)
      const tint=ridges[k].clone().lerp(jade[k],clamp(.51-.68*u+.29*sin(a*23.6+u*2.3),0,1))
      tint.multiplyScalar(.98-.24*u+.082*wall)
      strip.push(point(polar(a,r,y),tint,depth[k]))
      if(j===0&&k>0&&saddle(a)>.26&&i%4===0&&rand()<(k===2?.74:.56))
        trees.push([a,r,y-.089,between(.59,1.59)*(k===1?.66:1.),depth[k]])
    }
    if(j)join(row,strip)
    row=strip
   }
 }
 // Split gneiss spurs. A single slanted spine is shared by ledges at different
 // heights, giving each group a consistent dip and a broken skyline.
 for(let i=0;i<30;i++){
   const a=tau*(i+rand()*.93)/30
   if(saddle(a)<.24)continue
   const lean=between(-.28,.28),size=between(.5,1.18),tilt=between(-.18,.18)
   for(let j=0;j<3;j++){
    const theta=a+.042*(j-1),r=between(16.08,18.66)-.57*j
    const slab=.64+.26*sin(a*5.1+.74)+.23*sin(13.*a+1.3)
    const rise=(1.28+size*3.33)*(.16+.92*slab)*(1-.184*j)*(.4+.6*saddle(theta))
    const rock=color(pick([0x345865,0x415765,0x386472,0x394b60]))
    const moss=color(pick([0x497d68,0x538570,0x6a8d74]))
    const base=polar(theta,r,rise)
    const X=side(theta),Z=radial(theta)
    const ring=Array.from({length:9},(_,t)=>[cos(t*tau/9)*between(.84,1.25),sin(t*tau/9)*between(.84,1.21)])
    let prior
    for(const [t,breadth] of [[0,2.09],[.35,1.57],[.58,1.21],[.78,1.19],[.91,.91],[.986,.72],[1.,.49]]){
      const strip=[]
      for(const [x,z] of ring){
        const v=base.clone().addScaledVector(X,x*breadth*size+lean*(1-t)*rise).addScaledVector(Z,z*breadth*.93)
        v.y=-1.55+(1.55+rise)*t+tilt*x+.096*z+.056*sin(13.*x+5.*t)
        const c=t>.94?moss:rock
        strip.push(point(v,c.clone().multiplyScalar(.77+.22*t+z*.11+.07*x),.29))
      }
      if(prior)join(strip,prior)
      prior=strip
    }
    const hub=point(base,moss,.29)
    for(let p=0;p<9;p++)tri(hub,prior[p],prior[(p+1)%9])
    if(j===0||rand()>.61)trees.push([theta,r,rise-.095,between(.64,1.61),.26])
   }
 }
 // Bent trunks with staggered horizontal boughs, overlapping needle cushions.
 function stroke(a,b,r,s,c,f){
   let prev
   for(let k=0;k<=1;k++){
    const row=[]
    for(let j=0;j<4;j++){
     const u=tau*j/4, w=k?s:r
     const v=(k?b:a).clone().add(vec(cos(u)*w,0,sin(u)*w))
     row.push(point(v,c,f,1))
    }
    if(prev)join(row,prev)
    prev=row
   }
 }
 function fan(c,w,h,f,leaf,n){
   const bottom=point(c.clone().add(vec(0,-h*.38,0)),leaf.clone().multiplyScalar(.61),f,1)
   const top=point(c.clone().add(vec(w*.09,h,0)),leaf.clone().multiplyScalar(1.38),f,1)
   const row=[]
   for(let i=0;i<n;i++){
    const a=tau*i/n,rad=w*between(.72,1.2)
    row.push(point(c.clone().add(vec(cos(a)*rad,between(-.17,.38)*h,sin(a)*rad*.78)),leaf,f,1))
   }
   for(let i=0;i<n;i++){
    tri(top,row[(i+1)%n],row[i]);tri(bottom,row[i],row[(i+1)%n])
   }
 }
 for(const [a,r,y,h,f] of trees){
   const p=polar(a,r,y), X=side(a),Z=radial(a)
   const axis=between(-.48,.44),bend=between(-.19,.18)
   const bark=color(0x493d3c),green=color(pick([0x23534e,0x306558,0x315659,0x1f5357,0x426955]))
   const trunk=t=>p.clone().addScaledVector(X,h*(t*axis+bend*sin(5*t))).add(vec(0,t*h,0))
   const big=f<.4
   let prior=trunk(-.08)
   for(let i=1;i<=4;i++){
    const q=trunk(i*.25)
    stroke(prior,q,h*(.043-.007*i),h*(.035-.006*i),bark,f)
    prior=q
   }
   const n=big?6:4
   for(let j=0;j<n;j++){
    const t=.22+j*.67/n+rand()*.06,sign=j%2?1:-1
    const arm=sign*h*between(.18,.42)*(1-.57*t)
    const end=trunk(t).addScaledVector(X,arm).addScaledVector(Z,h*(rand()-.5)*.26).add(vec(0,h*.095,0))
    stroke(trunk(t),end,.018*h,.009*h,bark,f)
    const w=h*(.33-.118*t)*(.87+.23*sin(a*29.+j*1.97))
    fan(end,w,h*.12,f,green,8)
    if(big)fan(end.clone().addScaledVector(X,arm*.54).add(vec(0,.054*h,0)),w*.76,h*.113,f,green,6)
   }
   fan(prior,.258*h,.126*h,f,green,9)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(position,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(dataUV,2))
 g.setIndex(indices);g.computeVertexNormals()
 const m=new T.ShaderMaterial({
  side:T.DoubleSide,vertexColors:true,
  uniforms:{day:uni.day,gold:uni.gold,rain:uni.rain,snow:uni.snow,clock:uni.clock,solar:uni.solar,paper:uni.noiseMap},
  vertexShader:`
   varying vec3 w,n,tint;
   varying vec2 kind;
   void main(){
    w=position; n=normal; tint=color; kind=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec3 w,n,tint;
   varying vec2 kind;
   uniform float day,gold,rain,snow,clock;
   uniform vec3 solar;
   uniform sampler2D paper;
   float grain(vec2 xy){return texture2D(paper,xy/256.).r;}
   void main(){
    vec3 N=normalize(n);
    if(N.y<0.)N=-N;
    float canopy=kind.y;
    float depth=kind.x;
    vec2 face=vec2(w.x*.71+w.z*.62,w.y);
    vec2 wash=vec2(w.x-.48*w.z,w.y);
    float strokes=grain(face*vec2(5.,1.3))*.64+grain(wash*vec2(13.,3.5))*.36;
    float weather=rain+snow;
    float rim=pow(1.-abs(dot(N,normalize(cameraPosition-w))),2.);
    float light=max(0.,dot(N,normalize(mix(vec3(.48,.87,.24),solar,.41))));
    vec3 base=tint*(.42+.68*light+.55*strokes);
    float facia=grain(wash*vec2(2.7,1.21));
    vec2 bands=vec2(atan(w.x,-w.z)*18.-w.y*.19+strokes*.136,w.y);
    float fissure=grain(bands*vec2(9.,1.4))*.6+grain(bands*vec2(17.,1.32))*.4;
    float groove=1.-smoothstep(.12,.46,fissure);
    float cliffFace=1.-smoothstep(.52,.89,N.y);
    base*=1.0-(.13*facia+.37*groove)*cliffFace*(1.-canopy);
    base+=vec3(.039,.039,.031)*smoothstep(.45,.84,fissure)*cliffFace*(1.-canopy);
    float frost=smoothstep(.35,.87,abs(N.y)+.55*(strokes-.5));
    base=mix(base,vec3(.74,.82,.89),snow*frost);
    base=mix(base,base*vec3(.63,.74,.86),rain);
    vec3 evening=base*vec3(1.16,.52,.53)+vec3(.04,.014,.026);
    evening+=vec3(.34,.124,.024)*rim*(.41+.59*light);
    base=mix(base,evening,gold);
    base=mix(base*vec3(.11,.17,.33)+vec3(.005,.009,.023),base,day);
    vec3 mist=mix(vec3(.46,.696,.826),vec3(1.13,.436,.305),gold);
    mist=mix(mist,vec3(.265,.412,.51),rain);
    mist=mix(mist,vec3(.63,.73,.86),snow);
    mist=mix(vec3(.046,.073,.173),mist,day);
    float veil=grain(vec2(w.x*.46-w.z*.64,w.y*.36)+vec2(-clock*.038,0.));
    float curl=grain(vec2(w.x*.78+w.z*.49,w.y*1.85)+vec2(clock*.05,.0));
    float height=1.-smoothstep(-.2,3.8+depth*2.,w.y+.94*(veil-.5));
    float wave=sin(w.x*.55+w.z*.29+clock*.047)+.57*cos(w.x*.32-w.z*.18);
    float bank=w.y-.87-depth*1.58-wave*.41-(veil-.5)*.96;
    float clouds=exp(-bank*bank*4.1)*smoothstep(.29,.74,veil*.57+.43*curl);
    float fog=depth*.49+height*(.12+.2*depth)+weather*.13;
    fog+=clouds*(.29+.15*depth)-canopy*.083;
    fog*=mix(.81,1.,smoothstep(-.34,1.6,w.y));
    vec3 ink=mix(base,mist,clamp(fog,.026,.95));
    ink*=.66+.34*smoothstep(-.69,.19,w.y);
    vec3 cloudColor=mix(vec3(.125,.174,.259),mix(vec3(.8,.94,.96),vec3(1.12,.658,.37),gold),day);
    ink=mix(ink,cloudColor,clouds*.22);
    gl_FragColor=vec4(ink,1.);
    #include <colorspace_fragment>
   }`
 })
 const landscape=new T.Mesh(g,m)
 landscape.name='云松叠嶂'
 root.add(landscape)
 return landscape
}