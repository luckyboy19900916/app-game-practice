// The ridge profile is shared by the sky and its reflection. Baking the three
// channels once keeps the shore soft when the camera swings around the island.
function mirrorLake(){
 const reflected=new T.PerspectiveCamera(),mirror=new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType})
 const count=14,set=Array.from({length:count},()=>new T.Vector4(0,0,-15,0))
 let next=0
 function wake(p,t,k=1){set[next++%count].set(p.x,p.z,t,k)}
 function tex(size,height,bytes){
   const map=new T.DataTexture(bytes,size,height)
   map.needsUpdate=true
   map.magFilter=map.minFilter=T.LinearFilter
   return map
 }
 const span=4096,range=new Uint8Array(span*4),r=rng(324861)
 // Periodic value noise, with narrower spurs on the nearest ridge.
 function band(n){
  const v=Array.from({length:n},()=>r()-.5)
  return x=>lerp(v[floor(x*n)%n],v[(floor(x*n)+1)%n],soft(0,1,x*n%1))
 }
 for(let j=0;j<3;j++){
   const bands=[9,19,47,93,215,413,851,1981].map((n,i)=>band(n+j*(i+1)*3))
   for(let k=0;k<span;k++){
     const t=k/span,d=(t-.25337)*TAU
     let y=.68
     for(let i=0;i<bands.length;i++)y+=bands[i](t)*pow(.62,i)*.55
     const saddle=exp(-d*d*22.)
     const h=(.296-.084*j)*clamp(y,.24,1.27)*(1.-.66*saddle)
     range[k*4+j]=round(255*clamp(h/.39))
     range[k*4+3]=255
   }
 }
 // Near ridge: the fourth channel stores a shaded face, common to
 // direct and reflected views and soft enough not to sparkle on orbit.
 for(let k=0;k<span;k++){
   let x=0
   for(let step=3;step<=48;step*=4){
     x+=(range[((k+step)%span)*4+2]-range[((k+span-step)%span)*4+2])*.138/sqrt(step)
   }
   range[k*4+3]=round(127.5*(1+Math.tanh(x)))
 }
 const ridges=tex(span,1,range);ridges.wrapS=T.RepeatWrapping
 // Submerged stones are baked into the unused shoreline channel. Each
 // pebble shares the wet shelf's coordinates, even when the view rotates.
 const pebbleRand=rng(6195)
 const stones=Array.from({length:108*108},()=>[pebbleRand()*.91,pebbleRand()*.91,.24+pebbleRand()*.76,.59+.78*pebbleRand()])
 function bottom(x,y){
   const i=floor(x),j=floor(y)
   let d=2,next=2,lit=.26
   for(let k=j-1;k<=j+1;k++)for(let l=i-1;l<=i+1;l++){
     const a=stones[k*108+l]
     const u=x-l-a[0],v=y-k-a[1]
     const f=u*u*a[3]+v*v/a[3]
     if(f<d){next=d;d=f;lit=a[2]+.36*(v-u)}
     else next=min(next,f)
   }
   return .19+(.81*lit-.19)*soft(.005,.15,next-d)*(1.-soft(.14,.54,d))
 }
 const n=384,coast=new Uint8Array(n*n*4)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=((i+.5)/n-.5)*18,z=((j+.5)/n-.5)*18,at=(j*n+i)*4
   const edge=env.edge(x,z)
   // Approximate horizontal metres from land, including the irregular bays.
   const delta=(edge-.995)*hypot(x,z)/max(edge,.1)
   coast[at]=round(255*clamp(.1+delta*.41))
   coast[at+1]=round(255*soft(-.08,.48,delta))
   coast[at+2]=round(255*soft(-.25,1.68,delta))
   coast[at+3]=delta>-.46&&delta<2.21?round(255*clamp(bottom(i*.266+2,j*.266+2))):128
 }
 const mask=tex(n,n,coast)
 // A periodic wave spectrum. Integer frequencies avoid discontinuities at
 // the tile edge. Its two partial derivatives, height and crest sharpness
 // share a mip chain, sampled at different scales and speeds on the lake.
 function makeSurface(){
   const side=256,amount=side*side,buf=new Float32Array(amount*4),random=rng(72651)
   const phase=Float32Array.from({length:side},(_,i)=>cos(TAU*i/side))
   const weights=[0,0,0,0]
   for(let j=0;j<96;j++){
     const k=4+pow(random(),1.42)*38
     const a=(random()+random()-1)*1.07
     const x=round(k*sin(a)),z=round(k*cos(a)),o=floor(random()*side)
     const w=.76+.35*random()
     const g=x*w/k,h=z*w/k,l=3.96*w/k,m=w*k/32
     weights[0]+=g*g;weights[1]+=h*h;weights[2]+=l*l;weights[3]+=m*m
     for(let row=0;row<side;row++){
       let f=row*z+o,at=row*side*4
       for(let col=0;col<side;col++,at+=4,f+=x){
         const d=phase[f&255],t=phase[(f-64)&255]
         buf[at]+=d*g;buf[at+1]+=d*h;buf[at+2]+=t*l;buf[at+3]+=t*m
       }
     }
   }
   const bytes=new Uint8Array(amount*4),scale=weights.map(q=>65/sqrt(q))
   for(let i=0;i<bytes.length;i++)bytes[i]=round(clamp(127.5+buf[i]*scale[i&3],0,255))
   const map=tex(side,side,bytes)
   map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter
   map.wrapS=map.wrapT=T.RepeatWrapping
   return map
 }
 const uni={noiseTex:{value:motes},surface:{value:makeSurface()},shallows:{value:mask},ridges:{value:ridges},image:{value:mirror.texture},
   time:{value:0},ink:{value:1},gust:{value:0},pulse:{value:set},grain:{value:1}}
 const mount=`
 uniform sampler2D noiseTex,ridges;
 uniform float ink,time;
 const vec3 lunar=vec3(.021,.145,-.98921);
 vec3 mist(){return mix(vec3(.214,.398,.493),vec3(.031,.061,.138),ink);}
 // Shared high mist drifts over the low ridges and the mirrored skyline.
 vec3 bankMist(vec3 d,vec3 c){
   float y=d.y+cameraPosition.y*.00896;
   vec2 angle=d.xz*vec2(9.2,7.4)+vec2(-.065,.021)*time;
   vec2 warp=texture2D(noiseTex,(angle+vec2(.3,-3.2)*y)/256.).rg-.5;
   float h=y+.031*warp.x;
   vec2 a=angle+vec2(3.14,77.)*h;
   float v=texture2D(noiseTex,a/256.).r;
   float wisps=texture2D(noiseTex,(a*2.39+warp*1.02)/256.).g;
   float k=smoothstep(.33,.91,v*.7+wisps*.3)*exp(-19.*abs(h));
   return c+mix(vec3(.109,.128,.152),vec3(.031,.046,.068),ink)*(k-.11);
 }
 // Sample the same horizon at the reflected elevation looking up from the lake.
 vec3 mountains(vec3 c,vec2 dir,float h,float blur,float glow,float cloud){
   vec4 silhouette=texture2D(ridges,vec2(.5+atan(dir.y,dir.x)*.159154943,.5));
   vec3 lines=.39*silhouette.rgb;
   float ridgeShade=(silhouette.a-.5)*smoothstep(0.,.029,h-lines.b+.029);
   vec3 haze=mist()+glow*mix(vec3(.113,.123,.075),vec3(.091,.096,.148),ink);
   vec3 trees=mix(vec3(.052,.182,.206),vec3(.012,.024,.073),ink);
   float veil=cloud*.052-.026;
   for(int j=0;j<3;j++){
     float k=float(j);
     float line=lines[j];
     float top=1.-smoothstep(line-blur,line+blur,h);
     float slope=smoothstep(-.018,line*.86+.026,h+veil*.594);
     vec3 forest=mix(haze,trees,(.29+.304*k)*slope);
     forest*=1.+.164*ridgeShade*slope*step(1.5,k);
     forest+=mix(vec3(.053,.046,.037),vec3(.02,.014,.031),ink)*smoothstep(.76,1.,h/max(.001,line))*glow;
     c=mix(c,forest,top);
   }
   return mix(haze,c,smoothstep(.0,.042,h+veil*.22*smoothstep(.0,.012,h)));
 }
 float drift(vec2 p){
   float k=0.,a=.514;
   for(int j=0;j<5;j++){
     k+=texture2D(noiseTex,p/256.).g*a;
     p=mat2(1.62,-1.31,1.31,1.62)*p+11.67;
     a*=.516;
   }
   return k;
 }
 `
 const m=new T.ShaderMaterial({uniforms:{...uni, rain28:drizzle},side:T.FrontSide,vertexShader:`
 varying vec4 clip;
 varying vec3 world;
 void main(){
   vec4 q=modelMatrix*vec4(position,1.);
   world=q.xyz;
   clip=projectionMatrix*viewMatrix*q;
   gl_Position=clip;
 }`,fragmentShader:`
 varying vec4 clip;
 varying vec3 world;
 uniform sampler2D image,shallows,surface;
 uniform float gust,grain,rain28;
 uniform vec4 pulse[14];
 ${mount}
 float shoalNoise(vec2 p){
   vec2 q=mat2(1.62,-1.31,1.31,1.62)*p+11.67;
   vec2 r=mat2(1.62,-1.31,1.31,1.62)*q+11.67;
   return .538*texture2D(noiseTex,p/256.).g+.282*texture2D(noiseTex,q/256.).g+.18*texture2D(noiseTex,r/256.).g;
 }
 vec4 tap(vec2 uv){return texture2D(image,clamp(uv,.001,.999));}
 void main(){
   vec2 p=world.xz;
   vec3 view=cameraPosition-world;
   float dist=length(view);
   vec3 eye=view/dist;
   vec2 look=-eye.xz;
   float steep=clamp(eye.y,.0,1.);
   float sheen=(1.-steep)*(1.-steep);
   float reach=length(p);
   float nearField=1.-smoothstep(13.,46.,reach);
   vec3 tide=texture2D(shallows,p/18.+.5).rgb;
   vec2 wake=vec2(0.);
   float rings=0.;
   vec2 diffuse=texture2D(noiseTex,(p*vec2(2.1,3.56)+vec2(.167,.248)*time)/256.).rg-.5;
   for(int j=0;j<14;j++){
     vec4 splash=pulse[j];
     float age=time-splash.z;
     if(age<0.||age>3.55)continue;
     vec2 d=p-splash.xy;
     float r=length(d);
     float phase=r-1.396*age;
     if(abs(phase)>.9)continue;
     float fade=splash.w*(1.-smoothstep(.08,3.54,age))*smoothstep(.01,.15,age);
     float strong=smoothstep(.44,.91,splash.w);
     // Sculls shed short, fine ripples that break up as they cross.
     // The broader waves from a leap carry farther before dying away.
     phase+=dot(diffuse,vec2(.061,.031))*smoothstep(.0,.43,age);
     float peak=exp(-abs(phase)*mix(12.85,5.79,strong))*fade;
     peak*=1.-smoothstep(.51+1.23*strong,1.47+2.08*strong,age);
     float spiral=phase*mix(34.,30.,strong)-1.7*age;
     float rim=max(0.,sin(spiral));
     float trough=cos(spiral);
     vec2 outward=d/max(.01,r);
     float facet=.5+.5*abs(dot(outward,look));
     wake+=peak*mix(.035,.052,strong)*trough*outward;
     rings+=peak*(.059+.941*rim*rim)*(.4+.51*strong+.66*diffuse.y)*facet;
   }
   // Each impact finishes before the next drop reaches its cell.
   if(rain28>.001&&dist<35.){
     float scaleRain=rain28*(1.-smoothstep(15.,35.,dist));
     for(int k=0;k<2;k++){
        vec2 area=p*(1.46+float(k)*.34)+float(k)*vec2(.42,.55);
        vec2 rSeed=texture2D(noiseTex,(floor(area)+.5)/256.).rg;
        float cycle=fract(time*(.892+.87*rSeed.x)+rSeed.y);
        vec2 d=fract(area)-(.36+.28*rSeed);
        float radius=length(d),front=radius-.368*cycle;
        float amplitude=scaleRain*smoothstep(.0,.054,cycle)*(1.-smoothstep(.14,.992,cycle));
        float mainRim=exp(-1820.*front*front);
        float afterWave=exp(-998.*(front+.062)*(front+.062));
        wake+=.015*(mainRim-afterWave*.54)*amplitude*d/max(.01,radius);
        rings+=(mainRim+.34*afterWave)*amplitude*.38;
     }
   }
   // Crossing trains of capillary waves. High frequencies dissolve with
   // distance; wind-driven patches travel independently of wave phase.
   vec2 driftDir=vec2(.17,-.078)*time;
   vec2 swell=texture2D(noiseTex,(p*vec2(.51,1.47)+driftDir)/256.).ab-.5;
   vec2 bank=mat2(.958,.285,-.285,.958)*p;
   vec2 bend=swell*.485+diffuse*.119;
   vec4 longwave=texture2D(surface,(bank+vec2(-.092,.564)*time+bend*.44)/13.37)-.5;
   vec2 acrossWind=mat2(.845,-.535,.535,.845)*p;
   vec4 shortwave=texture2D(surface,(acrossWind-vec2(.16,.343)*time+bend*.311+longwave.xy*.053)/5.27)-.5;
   vec4 capillary=texture2D(surface,(p+vec2(.089,.253)*time+bend*.102+shortwave.xy*.028)/1.97)-.5;
   vec2 chop=longwave.xy;
   vec2 rip=shortwave.xy;
   vec2 fine=capillary.xy;
   float wave=longwave.b*1.56+shortwave.b*.742;
   float windCloud=shoalNoise(p*vec2(.38,.86)-driftDir*.68+chop*.067);
   float breezy=.231+.769*smoothstep(.31,.69,windCloud);
   vec2 slope=swell*.38+mat2(.958,-.285,.285,.958)*chop*.92+mat2(.845,.535,-.535,.845)*rip*.845;
   slope+=fine*(.128+.52*nearField);
   slope*=breezy*(.69+.77*gust)*(.48+.52*tide.y);
   // Screen basis from the real camera keeps crests horizontal on orbit.
   vec2 across=vec2(viewMatrix[0][0],viewMatrix[2][0]);
   vec2 retreat=vec2(-across.y,across.x);
   vec2 axes=vec2(dot(slope,across),dot(slope,retreat));
   vec2 trail=vec2(dot(wake,across),dot(wake,retreat));
   vec2 disturbed=axes*vec2(.0124,.0291)+trail*vec2(.49,.69);
   vec2 uv=clip.xy/clip.w*.5+.5;
   uv.y=1.-uv.y;
   vec2 ray=uv+disturbed*(.19+.81*nearField);
   float spread=(.00073+.00339*breezy+.00253*gust)*(.62+.38*tide.y);
   vec2 streak=vec2((rip.x+.45*chop.y)*.46,1.)*spread;
   vec4 echo=tap(ray)*.46+(tap(ray+streak)+tap(ray-streak))*.27;
   // Preserve deep blues and foliage. A thin scattering layer absorbs part
   // of the warm light, especially where several lanterns overlap.
   vec3 bounce=echo.rgb;
   float gold=max(0.,bounce.r-bounce.g);
   bounce+=gold*vec3(-.146,.089,.048);
   bounce/=1.+bounce*.147;
   // Bright lamps lose contrast before their gold turns white.
   float glare=smoothstep(.38,2.26,max(bounce.r,bounce.g));
   bounce*=1.-glare*(.218+.12*breezy);
   vec3 tin=mix(vec3(.754,.914,.949),vec3(.782,.89,1.009),ink);
   float cover=clamp(.716+.187*sheen-.064*breezy+.047*(1.-tide.z)+axes.y*.083,.524,.957);
   float cirrus=shoalNoise(p*vec2(.102,.134)+driftDir*.43+swell*.302+chop*.071);
   float veil=smoothstep(.227,.824,cirrus+.118*(windCloud-.5));
   float glimmer=dot(look,lunar.xz);
   float column=exp(-33.*(1.-glimmer+(.5*steep*steep)));
   vec3 noon=mix(vec3(.02,.09,.138),vec3(.078,.218,.303),veil);
   vec3 midnight=mix(vec3(.0085,.018,.057),vec3(.029,.055,.138),veil);
   vec3 c=mix(noon,midnight,ink);
   float silver=.39+steep*.23+sheen*.71;
   c+=vec3(.115,.197,.29)*silver*(.16+.52*veil)*(.261+.62*sheen)*(1.-ink*.83);
   c*=.76+.24*smoothstep(5.2,13.,reach);
   float crest=longwave.a*.61+shortwave.a*.74+capillary.a*.536;
   float facing=axes.y+.28*chop.y+.31*capillary.y;
   float cut=smoothstep(.114,.416,facing+.23*crest);
   c*=1.+(.221*wave+.094*crest+.16*axes.y)*breezy;
   c+=mix(vec3(.063,.128,.149),vec3(.019,.031,.066),ink)*cut*(.18+.692*veil);
   float layer=steep-cameraPosition.y*.00911+axes.y*.04;
   if(dist>16.&&layer<.39){
     vec3 hills=mountains(c,look,layer,.008+gust*.007,column,windCloud);
     c=mix(c,hills,.584*smoothstep(16.,69.,dist));
   }
   // A broken path of silver across the lake. The source tracks the moon
   // direction, so orbiting the camera never drags the reflection sideways.
   float beam=exp(-8.1*abs(steep-.145))*exp(-18.*abs(look.x-lunar.x+.082*axes.x))*smoothstep(.731,.968,glimmer);
   float facet=crest*.81+facing*.49;
   float glitter=smoothstep(.459,.69,facet);
   float catchLight=exp(-25.*abs(steep-.145+facing*.189))*exp(-31.*abs(look.x-lunar.x+axes.x*.088));
   catchLight*=smoothstep(.77,.975,glimmer);
   vec3 pathLight=mix(vec3(1.14,1.02,.76),vec3(.596,.744,1.13),ink);
   c+=pathLight*(beam*(.079+.336*cut+glitter*.75)+catchLight*(.112+1.47*cut));
   c+=vec3(.197,.392,.535)*glitter*(.14+.69*cut)*(1.-.67*ink)*(.21+.79*nearField);
   // Submerged shelf and thin, interrupted wash around the actual contour.
   if(tide.z<.999){
     vec3 shoal=mix(vec3(.051,.198,.174),vec3(.012,.036,.065),ink);
     float glade=1.-smoothstep(.035,.221,abs(shortwave.a+.61*longwave.b+.14*chop.y));
     float moss=texture2D(shallows,(p+slope*.132+wake*.71)/18.+.5).a;
     shoal*=.52+.893*moss+.201*longwave.b+glade*(.117+.47*moss);
     c=mix(c,shoal*(.796+.426*windCloud),(1.-tide.z)*.93);
     cover*=1.-.176*steep*(1.-tide.z);
   }
   c=c*(1.-echo.a*cover)+bounce*cover*tin;
   float seam=tide.x-.104+.008*wave+.038*chop.y+.014*rip.y;
   float wash=(1.-smoothstep(.004,.028,abs(seam)))*smoothstep(.28,.68,windCloud+.2*chop.x);
   c+=mix(vec3(.257,.395,.375),vec3(.048,.123,.146),ink)*wash;
   c*=.88+.12*tide.y;
   c*=1.-.19*min(1.,length(wake)*22.);
   c+=mix(vec3(.193,.363,.462),vec3(.117,.22,.36),ink)*rings*(.74+.284*cut+.4*capillary.a);
   // Low ribbons of drifting fog scatter the light just above the surface.
   vec2 vapour=p+eye.xz*(.536+.139*cirrus)/max(.035,steep);
   float smoke=shoalNoise((vapour+vec2(.116,-.053)*time)*vec2(.227,.415)+.146*swell+.073*rip);
   float fog=smoothstep(.421,.841,.85*smoke+.15*windCloud)*smoothstep(7.86,14.8,reach)*(1.-smoothstep(49.,86.,dist));
   c=mix(c,mix(vec3(.239,.441,.486),vec3(.069,.105,.209),ink),(.14+.216*ink)*fog);
   // Tiny flecks of light on wind-polished wavelets, kept a pixel wide as
   // the water recedes. Each gleam rises and fades with its own phase.
   vec2 uvGlow=(p+driftDir*.081)*vec2(1.52,1.283);
   vec4 seed=texture2D(noiseTex,(floor(uvGlow)+.5)/256.,-10.);
   vec2 cell=fract(uvGlow)-.184-.632*seed.xy;
   // Invert the local screen derivatives to keep glints short even where
   // perspective stretches detail at a shallow angle to the surface.
   vec2 dx=dFdx(uvGlow),dy=dFdy(uvGlow);
   float det=dx.x*dy.y-dx.y*dy.x;
   vec2 px=vec2(cell.x*dy.y-cell.y*dy.x,cell.y*dx.x-cell.x*dx.y);
   px/=max(.0000005,abs(det));
   float sparkle=.5+.5*cos(6.283*seed.z+time*(1.172+seed.x*.89));
   vec2 width=vec2(1.265,.739)*grain*(.75+.6*seed.x)*(.91+.48*nearField);
   vec2 d=px/width;
   float point=.131*exp(-dot(d,d)*.114)+.869*exp(-dot(d,d));
   float fleck=point*sparkle*sparkle*smoothstep(.822,.995,seed.w)*(1.-smoothstep(21.,51.,dist));
   c+=mix(vec3(.448,.651,1.14),vec3(1.12,.817,.461),smoothstep(.32,.78,seed.z))*fleck*(.52+.54*ink);
   // Blend in angular space: a low camera sees the entire thickness
   // of the shore mist instead of only the last few metres of water.
   float horizon=max(.0,steep-cameraPosition.y*.00914);
   float haze=1.-smoothstep(.0,.041,horizon*(.976+.27*(cirrus-.5)));
   vec3 air=mist()+exp(-6.46*distance(-eye,lunar))*mix(vec3(.113,.123,.075),vec3(.091,.096,.148),ink);
   c=mix(c,air,haze);
   if(dist>35.)c=mix(c,bankMist(-eye,c),smoothstep(35.,76.,dist));
   gl_FragColor=vec4(c,1.);
 }`})
 const plane=mesh(scene,new T.PlaneGeometry(296,296),m,false)
 plane.rotation.x=-PI*.5;plane.renderOrder=2

 const sky=new T.Mesh(new T.SphereGeometry(110,32,20),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:uni,vertexShader:`
  varying vec3 ray;
  void main(){
    ray=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
  fragmentShader:`
   varying vec3 ray;
   ${mount}
   void main(){
     vec3 d=normalize(ray);
     float dist=distance(d,lunar);
     float aura=exp(-6.46*dist);
     vec2 wind=vec2(.017,-.009)*time;
     vec2 uv=d.xz/(.15+max(0.,d.y));
     float haze=drift(uv*2.1+wind);
     vec2 gusts=vec2(d.x+d.z,d.y*2.73)+wind*.76;
     float wisps=texture2D(noiseTex,(gusts*vec2(17.1,22.3)+haze*1.75)/256.).r;
     vec3 day=mix(vec3(.448,.726,.937),vec3(.047,.248,.549),smoothstep(.022,.564,d.y));
     vec3 night=mix(vec3(.074,.088,.197),vec3(.005,.011,.052),smoothstep(-.027,.527,d.y));
     vec3 c=mix(day,night,ink);
     // Stereographic cells stay circular across the wide portrait field.
     vec2 globe=164.*d.xz/(1.+max(d.y,0.));
     vec4 star=texture2D(noiseTex,(floor(globe)+.5)/256.,-10.);
     vec2 starOffset=fract(globe)-.16-.68*star.xy;
     float starDisc=exp(-dot(starOffset,starOffset)*124.)*smoothstep(.972,.999,star.w);
     c+=vec3(.49,.62,.94)*starDisc*ink*smoothstep(.05,.39,d.y)*(.76+.24*sin(star.z*37.+time));
     c+=mix(vec3(.738,.527,.28),vec3(.214,.249,.409),ink)*(.58*aura+.9*exp(-22.*dist));
     float veil=smoothstep(.488,.819,haze+.133*(wisps-.5));
     float disc=1.-smoothstep(.034,.0358,dist);
     if(disc>0.){
       float relief=drift(78.1*d.xy+34.);
       c=mix(c,mix(vec3(3.84,3.05,1.51),vec3(1.89,1.84,1.64),ink)*(.122+1.43*relief),disc);
     }
     vec3 silver=mix(vec3(.889,1.006,1.09),vec3(.082,.113,.253),ink);
     c=mix(c,silver+vec3(.25,.25,.32)*aura,veil*.588*(1.-.69*disc));
     float h=d.y+cameraPosition.y*.00892;
     c=mountains(c,d.xz,h,.0015,aura,haze);
     c=bankMist(d,c);
     gl_FragColor=vec4(c,1.);
   }`
 }))
 // Draw the sky last among opaque surfaces, skipping occluded fragments.
 sky.renderOrder=3;sky.frustumCulled=false;scene.add(sky)
 const clip=[new T.Plane(up,.012)]
 function paint(t,night,wind,target){
   uni.time.value=t;uni.ink.value=night;uni.gust.value=wind
   reflected.copy(cam)
   reflected.position.y*=-1
   reflected.lookAt(target.x,-target.y,target.z)
   sky.position.copy(cam.position)
   plane.visible=sky.visible=false
   const oldPlanes=gfx.clippingPlanes
   gfx.shadowMap.autoUpdate=false;gfx.shadowMap.needsUpdate=true
   gfx.setRenderTarget(mirror);gfx.setClearColor(0,0)
   gfx.clippingPlanes=clip;gfx.render(scene,reflected);gfx.clippingPlanes=oldPlanes
   gfx.shadowMap.needsUpdate=false
   plane.visible=sky.visible=true
 }
 return {wake,paint,clip,mirror,resize(w,h){uni.grain.value=clamp(h/850,.72,1.44);mirror.setSize(max(400,round(w*.69)),max(288,round(h*.69)))}}
}

function islandLens(){
 const lake=mirrorLake(),source=new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,samples:2})
 source.depthTexture=new T.DepthTexture(2,2,T.UnsignedIntType)
 const pass=new T.Scene(),orth=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const shared={
   depthWrite:false,depthTest:false,
   vertexShader:`varying vec2 tc;
   void main(){gl_Position=vec4(position.xy,0.,1.);tc=uv;}`
 }
 // The wide halo is computed in linear light on quarter-resolution buffers.
 // The first pass uses a soft threshold so dark foliage retains its contrast.
 const flareTarget=()=>new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,depthBuffer:false})
 const seed=flareTarget(),across=flareTarget(),bloom=flareTarget()
 const unit=new T.Vector2()
 const cut=new T.ShaderMaterial({...shared,uniforms:{pic:{value:source.texture},unit:{value:unit}},fragmentShader:`
   varying vec2 tc;
   uniform sampler2D pic;
   uniform vec2 unit;
   vec3 luminous(vec2 p){
     vec3 v=texture2D(pic,p).rgb;
     float h=max(v.r,max(v.g,v.b));
     return v*(smoothstep(.28,1.35,h)*.84*min(1.,3.81/max(.001,h)));
   }
   void main(){
     vec2 d=unit*vec2(1.,-1.);
     vec3 y=luminous(tc-unit)+luminous(tc+unit)+luminous(tc-d)+luminous(tc+d);
     gl_FragColor=vec4(y*.25,1.);
   }`})
 const blur=new T.ShaderMaterial({...shared,uniforms:{src:{value:seed.texture},dir:{value:new T.Vector2()}},fragmentShader:`
   varying vec2 tc;
   uniform sampler2D src;
   uniform vec2 dir;
   vec3 pair(float k){return texture2D(src,tc+k*dir).rgb+texture2D(src,tc-k*dir).rgb;}
   void main(){
     vec3 c=.155*texture2D(src,tc).rgb+.242*pair(1.427)+.126*pair(3.39)+.045*pair(5.32)+.0095*pair(7.25);
     gl_FragColor=vec4(c,1.);
   }`})
 const un={showers:drizzle,pic:{value:source.texture},texDepth:{value:source.depthTexture},unit:{value:unit},ink:{value:1},
   focus:{value:20},aperture:{value:.09},halo:{value:bloom.texture},small:{value:seed.texture},
   range:{value:new T.Vector2(cam.near,cam.far)},density:{value:1}}
 const shader=new T.ShaderMaterial({...shared,uniforms:un,fragmentShader:`
 varying vec2 tc;
 uniform vec2 unit,range;
 uniform float ink,focus,aperture,density,showers;
 uniform sampler2D pic,texDepth,halo,small;
 float distAt(vec2 p){float z=texture2D(texDepth,p).x;return range.x*range.y/mix(range.y,range.x,z);}
 void main(){
   float z=distAt(tc);
   float falloff=abs(z-focus)/max(.25,focus);
   float nearLens=1.-smoothstep(.523,.733,z/focus);
   float radius=density*(aperture*4.35*smoothstep(.128,.686,falloff)+nearLens*5.94);
   vec3 center=texture2D(pic,tc).rgb;
   vec3 c=center;
   float div=1.,dark=0.;
   vec2 offset=vec2(.894427,.447214);
   // Preserve sharp silhouettes when a blurred background touches the
   // subject. The same depth samples gently deepen the creases of the rocks.
   for(int i=0;i<12;i++){
     float t=(float(i)+1.)/12.;
     offset=mat2(-.73737,.67549,-.67549,-.73737)*offset;
     vec2 p=unit*offset*sqrt(t);
     float hit=distAt(tc+p*max(radius,density*6.4));
     float delta=z-hit;
     dark+=smoothstep(.019,.121,delta)*(1.-smoothstep(.183,1.15,delta));
     vec3 sampleCol=texture2D(pic,tc+p*radius).rgb;
     float w=1.-.945*smoothstep(.09,.31,(abs(z-focus)-abs(hit-focus))/focus);
     w=mix(w,1.,nearLens*.94);
     c+=sampleCol*w;
     div+=w;
   }
   c=mix(center,c/div,smoothstep(.16,1.07,radius))*(1.-dark*.026);
   vec3 broad=texture2D(halo,tc).rgb;
   vec3 needle=texture2D(small,tc).rgb;
   c+=(broad*(.091+.134*ink)+needle*(.043+.049*ink))*vec3(.988,1.,1.027);
   vec2 p=tc-.5;
   c*=1.048-.46*dot(p,p);
   float l=dot(c,vec3(.2126,.7152,.0722));
   c=mix(vec3(l),c,1.029-.124*showers);
   // A small veil near the shore builds into heavier haze towards the ridges.
   vec3 veil=mix(vec3(.376,.479,.525),vec3(.048,.079,.151),ink);
   float span=max(z-.672*min(10.,focus),.0);
   float haze=1.-exp(-min(span,36.)*.034);
   c*=mix(vec3(1.),vec3(.724,.816,.918),showers);
   c=mix(c,veil,haze*showers*.722);
   gl_FragColor=vec4(max(c,vec3(.0)),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   gl_FragColor.rgb+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))))-.5)*.0045;
 }`})
 const plane=mesh(pass,new T.PlaneGeometry(2,2),shader,false);plane.frustumCulled=false
 function screenPass(material,destination){
   plane.material=material;gfx.setRenderTarget(destination);gfx.render(pass,orth)
 }
 function resize(){
   const w=innerWidth,h=innerHeight,scale=min(1.88,devicePixelRatio,sqrt(2460000/(w*h)))
   gfx.setPixelRatio(scale);gfx.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()
   source.setSize(cv.width,cv.height);unit.set(1/cv.width,1/cv.height)
   for(const rt of [seed,across,bloom])rt.setSize(max(2,round(cv.width/4)),max(2,round(cv.height/4)))
   un.density.value=clamp(min(cv.width/950,cv.height/812),.65,1.34)
   lake.resize(cv.width,cv.height)
 }
 resize();window.onresize=resize
 // Submit the two lighting variants back to back. This lets the GPU
 // compile in parallel while the CPU prepares the ambience and camera.
 function prepare(){
   const planes=gfx.clippingPlanes,dest=gfx.getRenderTarget()
   try{
     gfx.clippingPlanes=lake.clip;gfx.setRenderTarget(lake.mirror)
     gfx.compile(scene,cam)
     gfx.clippingPlanes=planes;gfx.setRenderTarget(source)
     gfx.compile(scene,cam)
   }finally{gfx.clippingPlanes=planes;gfx.setRenderTarget(dest)}
 }
 return {lake,prepare,paint(t,night,wind,aim,focus,aperture){
   un.ink.value=night;un.focus.value=max(.1,focus);un.aperture.value=aperture
   un.range.value.set(cam.near,cam.far)
   lake.paint(t,night,wind,aim)
   gfx.setRenderTarget(source);gfx.render(scene,cam)
   screenPass(cut,seed)
   blur.uniforms.src.value=seed.texture;blur.uniforms.dir.value.set(1/seed.width,0)
   screenPass(blur,across)
   blur.uniforms.src.value=across.texture;blur.uniforms.dir.value.set(0,1/seed.height)
   blur.uniformsNeedUpdate=true
   screenPass(blur,bloom)
   screenPass(shader,null)
 }}
}

