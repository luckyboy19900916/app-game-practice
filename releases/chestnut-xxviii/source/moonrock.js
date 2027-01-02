// Moon Isle | fractured bedrock, a garden stone, and a worn stair down to the jetty.
// Local coordinates follow the island survey. No textures or other files are needed.
function makeMoonRock(T,parent,env){
 const {sin,cos,atan2,abs,min,max,floor,hypot,pow,sqrt,PI:pi}=Math,tau=2*pi
 const {ground,path,edge}=env,vec=(...a)=>new T.Vector3(...a)
 let seed=14617329
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const rnd=(a,b)=>a+(b-a)*random(),pick=a=>a[floor(random()*a.length)]
 const ease=(a,b,t)=>{t=max(0,min(1,(t-a)/(b-a)));return t*t*(3-2*t)}
 const mix=(a,b,k)=>a+(b-a)*k
 const grain=new Uint8Array(256*256*4)
 for(let i=0;i<grain.length;i++)grain[i]=random()*256
 const atlas=new T.DataTexture(grain,256,256,T.RGBAFormat)
 atlas.wrapS=atlas.wrapT=T.RepeatWrapping
 atlas.generateMipmaps=true;atlas.minFilter=T.LinearMipmapLinearFilter;atlas.magFilter=T.LinearFilter;atlas.needsUpdate=true
 const state=new T.Vector4()
 const stone=new T.MeshStandardMaterial({vertexColors:true,roughness:.79})
 stone.customProgramCacheKey=()=>'MoonRock22B'
 stone.onBeforeCompile=s=>{
   s.uniforms.rainStone=drizzle
   s.uniforms.bedrockGrain={value:atlas}
   s.uniforms.riverClock={value:state}
   const vary='varying vec3 strataP,strataN,strataKey;\n'
   s.vertexShader=vary+'attribute vec3 weather;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     strataP=position;strataN=normal;strataKey=weather;
   `)
   s.fragmentShader=vary+`
    uniform sampler2D bedrockGrain;
    uniform vec4 riverClock;
    uniform float rainStone;
    vec4 cutNoise(vec2 p){return texture2D(bedrockGrain,p/256.0);}
    vec4 rockSample(vec3 p,vec3 w){
      return cutNoise(p.zy)*w.x+cutNoise(p.xz)*w.y+cutNoise(p.xy)*w.z;
    }
   `+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    // World-space folding runs through adjacent ledges. The three independent
    // channels carry local occlusion, lichen propensity and the amount of wear.
    vec3 rp=strataP;
    vec3 rn=normalize(strataN);
    vec3 nW=rn*rn;nW*=nW;nW/=nW.x+nW.y+nW.z;
    float openFace=strataKey.x;
    float spores=strataKey.y;
    float wear=strataKey.z;
    vec4 bank=rockSample(rp*2.65,nW);
    vec4 block=rockSample(rp*7.7+bank.xyz*.87,nW);
    vec4 coarse=rockSample(rp*22.6+block.xyz*.93,nW);
    vec4 sand=rockSample(rp*84.+coarse.zwx*.91,nW);
    vec4 dust=rockSample(rp*292.,nW);
    vec4 fb=.33*bank+.26*block+.21*coarse+.14*sand+.06*dust;
    float lift=rp.y-.201*rp.x+.135*rp.z+.058*sin(2.6*rp.z+rp.x)+.139*bank.w+.05*block.w+.016*coarse.x;
    vec4 lamina=cutNoise(vec2(rp.x*2.51+rp.z*2.41,lift*53.));
    float sheets=lamina.g-.5;
    vec4 mica=cutNoise(vec2(rp.z*47.+rp.x*62.,lift*156.+3.*coarse.y));
    float fleck=smoothstep(.669,.81,sand.x*.6+mica.b*.4);
    float rift=smoothstep(.59,.78,mica.y*.44+lamina.z*.56);
    float recess=smoothstep(.36,.59,fb.w)*rift;
    float vein=abs(fract(2.34*lift+.25*bank.x)-.45);
    float AA=min(.12,fwidth(vein));
    float quartz=(1.-smoothstep(.004,.013+AA,vein))*smoothstep(.36,.52,fb.z);
    float cleft=1.-smoothstep(.011,.038+AA,abs(fract(lift*4.46-.21*bank.z)-.57));
    cleft*=smoothstep(.32,.58,fb.z);
    float glacial=fb.x+.13*(coarse.y-.5)+.11*sheets;
    float grit=.39*(sand.w-.5)+.335*(dust.z-.5)+.376*(coarse.g-.5);
    float hair=1.-smoothstep(.006,.014+min(.043,fwidth(fb.y)),abs(fb.y-.416));
    hair*=smoothstep(.39,.6,fb.z);
    vec3 rc=diffuseColor.rgb;
        float rain=smoothstep(.499,.618,fb.w+.043*sheets+.037*block.r);
    float faceWet=(.08+.61*rain)*(.36+.51*max(.0,rn.y))*(1.-.46*wear);
    rc*=.646+.64*glacial+.397*grit+.142*sheets+.105*fleck-.071*recess;
    rc=mix(rc,vec3(.201,.196,.172),.212*smoothstep(.5,.69,fb.z));
    rc=mix(rc,vec3(.353,.371,.398),.234*quartz);
    rc*=1.-(.29*cleft+.17*hair+.123*rift)*(1.-.56*wear);
    rc*=vec3(.875,.944,1.014)*(1.-.322*faceWet);
    rc*=max(.22,openFace);
    float tide=.087+.015*sin(4.2*rp.x+6.1*rp.z+riverClock.x*.92)+.086*(block.x-.5);
    float wetEdge=1.-smoothstep(.0,.156,rp.y-tide);
    rc=mix(rc,rc*vec3(.29,.408,.397),wetEdge);
    // Drier lichen follows mineral pockets; wet velvet moss follows ledges
    // and north-facing drip cracks. The path's centres stay stone.
    float colony=.69*bank.r+.255*block.g+.055*coarse.a+.062*(sand.x-.5);
    float ring=1.-smoothstep(.011,.029+fwidth(colony),abs(colony-.733));
    float lichen=(smoothstep(.727,.778,colony)+.47*ring)*(.27+.77*max(0.,rn.y))*(1.-.906*wear);
    vec3 bark=mix(vec3(.156,.184,.104),vec3(.312,.309,.182),.72*coarse.r+.28*sand.b);
    rc=mix(rc,bark*(.665+.36*openFace+.28*grit),lichen*.78);
    // Thin colonies of rimmed lichen congregate on the outcrops.
    float lowWall=smoothstep(.12,.61,bank.g+.074*block.y)*(1.-.92*wear);
    float crust=.33*coarse.y+.47*block.r+.14*bank.y+.06*sand.x;
    float growth=smoothstep(.676,.725,crust)*lowWall;
    float rim=1.-smoothstep(.003,.026+min(.085,fwidth(crust)),abs(crust-.73));
    vec3 sage=mix(vec3(.067,.126,.072),vec3(.183,.213,.117),.38*coarse.r+.62*sand.b);
    rc=mix(rc,sage*(.748+.515*rim)*(.75+.29*openFace),growth*.85);
    float fissure=abs(fract(rp.x*.805+rp.z*.712-rp.y*.219+.092*bank.w+.042*block.g+.012*coarse.z)-.46);
    float cut=(1.-smoothstep(.001,.003+min(.024,fwidth(fissure)),fissure))*smoothstep(.348,.672,fb.y);
    rc*=1.-.61*cut;
    float bed=spores+.43*rn.y+.764*(fb.y-.5)+.237*(coarse.z-.5)+.095*(sand.z-.5)+.048*(dust.x-.5);
    float moss=smoothstep(.463,.596,bed)*(1.-wetEdge*.75);
    vec3 plush=mix(vec3(.027,.065,.03),vec3(.129,.181,.057),smoothstep(.36,.713,fb.z+.36*grit));
    plush*=.66+.53*openFace+grit*.56;
    rc=mix(rc,plush,moss);
    diffuseColor.rgb=rc;
    float heightCut=(.090*sheets-.19*cleft-.121*hair+.089*quartz+.224*grit+.59*glacial+.074*fleck-.124*recess)*(.97-.33*wear)+.118*moss+.037*ring*lichen+.061*growth-.129*cut;
   `).replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=mix(.788+.134*moss-.246*wear-.45*faceWet+.081*(block.x-.5),.192+.15*fb.x,wetEdge);
    float wetStone=rainStone*clamp(.53+.69*abs(strataN.y)-.47*moss,.0,1.);
    roughnessFactor=mix(roughnessFactor,.25+.099*fb.y,wetStone);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.649,.709,.794),wetStone);
   `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec2 gradRock=vec2(dFdx(heightCut),dFdy(heightCut));
    normal=normalize(normal+vec3(-gradRock,0.)*.867);
   `).replace('#include <opaque_fragment>',`
    float sheenRock=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        float blueLight=riverClock.y;
    outgoingLight+=vec3(.033,.058,.087)*faceWet*(.18+.81*sheenRock)*(.93-.41*blueLight);
    float flicker=.44+.56*sin(9.7*rp.x+4.4*rp.z+1.6*riverClock.x+.57*riverClock.z);
    outgoingLight+=vec3(.098,.23,.37)*wetEdge*(.12+.88*sheenRock)*(.72+.22*flicker)*(.78-blueLight*.46);
    outgoingLight+=diffuseColor.rgb*vec3(.011,.038,.047)*blueLight;
    #include <opaque_fragment>
   `)
 }
 // Preserve individual facets along faults while allowing eroded faces to
 // soften across the bevels. Repack each family into one draw.
 let v=[],paint=[],meta=[],tris=[],soft=[]
 const put=(p,col,ao,moss,wear=0,smooth=.56)=>{
   v.push(p);paint.push(col);meta.push([ao,moss,wear]);soft.push(smooth);return v.length-1
 }
 const face=(a,b,c)=>tris.push(a,b,c)
 const panel=(a,b,c,d)=>{if(v[a].distanceToSquared(v[c])<v[b].distanceToSquared(v[d])){face(a,b,c);face(c,d,a)}else{face(a,b,d);face(b,c,d)}}
 function finish(label){
   if(!tris.length)return
   const normals=v.map(()=>vec()),hard=[],packed=[],nrm=[],tints=[],keys=[]
   for(let j=0;j<tris.length;j+=3){
     const a=tris[j],b=tris[j+1],c=tris[j+2]
     const n=vec().subVectors(v[b],v[a]).cross(vec().subVectors(v[c],v[a])).normalize()
     hard.push(n)
     normals[a].add(n);normals[b].add(n);normals[c].add(n)
   }
   normals.forEach(n=>n.normalize())
   const q=vec()
   tris.forEach((i,j)=>{
     const p=v[i],col=paint[i]
     q.copy(hard[floor(j/3)]).lerp(normals[i],soft[i]).normalize()
     packed.push(p.x,p.y,p.z);nrm.push(q.x,q.y,q.z);tints.push(col.r,col.g,col.b);keys.push(...meta[i])
   })
   const geo=new T.BufferGeometry()
   for(const [name,list] of Object.entries({position:packed,normal:nrm,color:tints,weather:keys}))geo.setAttribute(name,new T.Float32BufferAttribute(list,3))
   const piece=new T.Mesh(geo,stone)
   piece.name='Shale · '+label
   piece.castShadow=piece.receiveShadow=true;parent.add(piece)
   v=[];paint=[];meta=[];tris=[];soft=[]
 }
 const blues=['#858d91','#7c858c','#889496','#8c9395','#777c81','#878582','#7a8990','#8a9094']
 const slate=()=>new T.Color(pick(blues)).multiplyScalar(rnd(.87,1.11))
 // Ring vertices run counterclockwise in XZ; start at the foot, finish at the crown.
 function stitch(a,b){
   for(let i=0;i<a.length;i++){
     const j=(i+1)%a.length
     panel(a[i],b[i],b[j],a[j])
   }
 }
 function top(loop,center){
   for(let j=0;j<loop.length;j++)face(center,loop[(j+1)%loop.length],loop[j])
 }
 function slab(x,z,lo,hi,w,d,yaw=0,o={}){
   const h=hi-lo,wide=max(w,d),fine=o.detail??(wide>1?3:wide>.46?2:wide>.18?1:0)
   const n=o.n||[7,10,14,21][fine]
   const t=o.tint||slate(),rough=o.rough??.95,flat=o.flat??0,sm=o.soft??.63
   const fold=rnd(0,tau),skew=rnd(-.14,.14),slip=rnd(-.15,.15)
   const pitch=o.pitch??rnd(-.148,.144),tip=o.tip??rnd(-.125,.094)
   const ax=cos(yaw),az=sin(yaw),g=rnd(0,tau),bias=o.moss??rnd(-.158,.147)
   const unit=(u,y,l)=>vec(x+ax*u-az*l,y,z+az*u+ax*l)
   const shape=[],clipPlanes=Array.from({length:5},(_,i)=>[g+tau*i/5+rnd(-.19,.19),rnd(.71,1.06)])
   for(let k=0;k<n;k++){
     const a=tau*(k+rnd(-.19,.19))/n
     const u=cos(a),l=sin(a),b=2.84+sin(fold),mask=1/pow(pow(abs(u),b)+pow(abs(l),b),1/b)
     let radius=mask
     for(const [dir,limit] of clipPlanes)if(cos(a-dir)>.44)radius=min(radius,limit/cos(a-dir))
     radius+=rough*(.074*sin(a*3+g)+.048*cos(a*5.3-fold)+rnd(-.054,.061))
     const notch=rough*(random()>.78?rnd(.045,.23):0)
     shape.push([radius*u,radius*l,notch,rnd(-1,1),rnd(-1,1),a])
   }
   const rings=fine===0?[[.0,.69,.41],[.49,1.,.89],[.87,.75,1.]]:fine===1?
     [[0,.79,.33],[.29,1.,.72],[.77,.967,1.],[.967,.71,1.03]]:
     [[0,.693,.32],[.163,.957,.60],[.52,1.,.88],[.807,.96,.98],[.959,.846,1.03],[.998,.557,1.]]
   let prev=null,crest=null,base
   for(let k=0;k<rings.length;k++){
     const [f,r,ao]=rings[k]
     const loop=shape.map(([u,l,notch,j,b,a])=>{
       let fade=flat?1-flat*ease(.45,.96,f):1
       const q=r+rough*(.050*sin(a*3.+k*1.23)+.041*j+.047*b+rnd(-.03,.03))-notch*ease(.42,.92,f)
       const dx=w*.5*(q*u+skew*(1-f)),dz=d*.5*(q*l+slip*(1-f))
       const run=(pitch*dx+tip*dz)*min(1,h*2.6/wide)
       const y=lo+f*h+fade*(run+rough*h*(.058*b+.029*j+.047*sin(k*.9+a*2.14)+rnd(-.021,.021))-notch*h*.22)
       const green=bias+.135*sin(a*2.6+fold)+.049*b+.083*(1-q)
       const p=unit(dx,y,dz)
       const embed=wide>.3?ease(-.027,.165,y-ground(p.x,p.z)):1
       const buttress=(!o.loose&&lo>-.09?1.-ease(.02,.39,f):0.)
       p.x+=dx*buttress*.29
       p.z+=dz*buttress*.29
       if(flat&&f>.99)p.y=hi
       return put(p,t,(ao*(.64+.36*embed)+.123*buttress)*(1-.30*notch),green+.179*(1-embed),.04,sm)
     })
     if(prev)stitch(prev,loop);else base=loop
     if(k===rings.length-2)crest=loop
     prev=loop
   }
   top(prev,put(unit(0,hi,0),t,1,bias-.09,.06,sm))
   // Close the downslope edge inside the survey. At a steep drop a straight
   // cut would leave a visible air gap beneath the upper layers of shale.
   if(!o.loose&&lo>-.11&&base.some(i=>v[i].y>ground(v[i].x,v[i].z)-.024)){
     const toe=base.map((id,k)=>{
       const q=v[id].clone()
       const spread=1.06+.091*sin(5*k+fold)
       q.x=x+(q.x-x)*spread;q.z=z+(q.z-z)*spread
       q.y=min(q.y-.055,ground(q.x,q.z)-min(.245,.26*wide+.07))
       return put(q,t,.356,bias+.22,.01,.54)
     })
     stitch(toe,base)
   }
   if(o.tuft)tufts(crest,o.tuft)
   return crest
 }


 // Moss cushions grow in the actual bedding plane. The short runners are
 // tapered rather than flat cutouts, so they still read in the reflection.
 const tuftTint=new T.Color('#597433')
 function tufts(loop,count){
   const n=loop.length
   for(let j=0;j<count;j++){
     const k=floor(random()*n),a=v[loop[k]],b=v[loop[(k+1)%n]]
     if(a.y<.093||a.y<ground(a.x,a.z)-.05)continue
     const p=a.clone().lerp(b,rnd(.16,.85)),yaw=atan2(b.z-a.z,b.x-a.x)
     const len=min(.21,max(.068,a.distanceTo(b)*.88))*rnd(.79,1.23)
     const to=vec(cos(yaw),0,sin(yaw)),out=vec(sin(yaw),0,-cos(yaw))
     const spot=u=>p.clone().addScaledVector(to,u*len).addScaledVector(out,.012)
     const mid=spot(0)
     slab(mid.x,mid.z,mid.y-.044,mid.y+.031,len*1.74,.089,yaw,{detail:0,soft:.84,moss:.877,tint:tuftTint,loose:true})
     // Each cord droops from a common cushion, with pointed, irregular ends.
     const bias=random()<.68?.81:1.63
     for(let q=0;q<8;q++){
       const u=(q-3.5)/8,rad=len*rnd(.089,.21)
       const drop=len*bias*rnd(.46,1.65)*(1-.82*abs(u))
       const root=spot(u*1.07)
       root.y+=.023
       const node=(pt,moss,ao)=>put(pt,tuftTint,ao,moss,0,.73)
       let prev
       for(let i=0;i<5;i++){
         const f=i/4,w=rad*(1-.963*pow(f,1.86))
         const c=root.clone().addScaledVector(out,.049*sin(f*pi*.766)).addScaledVector(to,.013*sin(i*1.53+u*16))
         c.y-=drop*f
         const loop=[]
         for(let k=0;k<3;k++){
           const ang=k*tau/3+.14*sin(q+i)
           const j=c.clone().addScaledVector(to,w*cos(ang)).addScaledVector(out,w*sin(ang))
           loop.push(node(j,.922,.96-.37*f))
         }
         if(prev)stitch(prev,loop)
         prev=loop
       }
     }
   }
 }
 function rubble(x,z,span,count,scale=.14){
   for(let j=0;j<count;j++){
     const a=random()*tau,b=rnd(.3,1)*span
     const u=x+b*cos(a),l=z+b*sin(a)
     if(hypot(u-2.16,l-3.62)<1.04)continue
     const r=scale*rnd(.33,1.46),y=ground(u,l)
     if(y<-.08||y>1.19)continue
     slab(u,l,y-r*.68,y+r*rnd(.16,.52),r*1.48,r*.98,a,{soft:.84,detail:0})
   }
 }
 function strand(){
   // Each landing has a long bed, a narrower upper flake and a broken tongue.
   // The irregular intervals deliberately leave open areas for littoral plants.
   const points=[
     [-6.34,.84,1.04,.72,.60,-.37],[-5.29,1.96,1.36,.85,.53,.27],[-4.66,2.83,.89,.98,.36,-.2],
     [-3.20,3.76,1.46,.91,.448,-.53],[-2.37,3.94,.82,.74,.27,.47],[-1.16,4.05,.633,.50,.19,-.25],
     [.34,3.73,1.43,1.04,.71,.129],[.88,4.25,.71,.51,.234,-.33],
     [3.82,3.71,1.11,.86,.352,-.23],[4.99,3.15,1.06,.79,.513,-.41],
     [6.23,2.04,1.28,1.13,.687,-.49],[6.73,1.36,.81,.57,.29,.43],
     [6.22,-.64,1.58,1.23,.703,-.34],[5.44,-2.78,1.61,1.03,.766,.68],
     [3.41,-3.72,1.41,1.15,.584,-.46],[1.33,-4.32,.928,.63,.534,-.24],
     [-1.32,-4.51,1.94,1.46,.614,.13],[-3.42,-3.93,1.41,.92,.54,.21],
     [-4.86,-3.16,1.72,1.22,.81,-.74],[-6.15,-1.67,1.84,1.34,.62,.36]
   ]
   for(let i=0;i<points.length;i++){
     const [x,z,w,d,H,yaw]=points[i],h=max(H,ground(x,z)+.22),pitch=rnd(-.23,.23)
     slab(x,z,-.296,h*.72,w*1.22,d*1.15,yaw,{pitch,detail:2,moss:-.08})
     slab(x+w*.085,z-d*.045,h*.36,h,w,d,yaw+.03,{pitch,moss:rnd(-.143,.148),tuft:i%3===0?2:0})
     if(i%3!==2)slab(x-.15*w,z+.21*d,.014,h*.78,.93*w,d*.84,yaw-.12,{pitch,detail:2})
     for(let j=0;j<(i<12?6:3);j++){
       const a=random()*tau,s=rnd(.22,.59),u=x+w*.61*cos(a),l=z+d*.62*sin(a)
       const g=ground(u,l)
       if(g>.59)continue
       const base=max(-.073,g)
       slab(u,l,min(-.19,base-s*.76),base+s*rnd(.18,.56),s*1.37,s*.887,a,{detail:1,soft:.8,moss:-.152})
     }
     if(i<14)rubble(x,z,w*.91,10)
   }
   // Scattered almost-submerged stepping pebbles.
   for(let j=0;j<99;j++){
     const a=tau*random(),q=env.radius(a)*rnd(1.006,1.135),x=6.82*q*cos(a),z=4.65*q*sin(a)
     if(z>3.05&&x>.96&&x<3.51)continue
     const r=rnd(.071,.342)
     slab(x,z,-.12,r*rnd(.111,.61),r*1.46,r,a,{soft:.88,detail:0,moss:-.3})
   }
 }
 function landing(){
   // Balanced stone for the heron. The centre of the crown is exactly level.
   const x=-3.47,z=2.48
   slab(x-.094,z-.079,.16,.671,2.118,1.516,-.25,{soft:.42,pitch:.06,tuft:3})
   slab(x+.014,z+.077,.514,.756,1.947,1.351,-.22,{soft:.33,pitch:.047,tip:-.021,rough:.76})
   slab(x,z,.606,.92,1.836,1.278,-.18,{flat:1,pitch:.026,tip:-.015,soft:.386,rough:.69,moss:-.194,n:28,tuft:2})
   for(const [dx,dz,w,d,h,a] of [[-.85,.07,.66,.69,.722,1.02],[.69,.381,.787,.57,.595,-.56],[.31,.626,.76,.41,.56,-.32],[-.41,.63,.63,.38,.639,-.24],[-.92,-.382,.72,.63,.593,.35]]){
     slab(x+dx,z+dz,.18,h,w,d,a,{soft:.55,tuft:1})
   }
   rubble(x,z,1.47,44,.155)
 }
 function outcrop(x,z,w,d,h,angle,depth,tier=2,moss=.06){
   const tilt=rnd(-.338,.146),pitch=rnd(-.218,.166)
   for(let i=0;i<tier;i++){
     const morph=t=>t+.109*sin(pi*t)*sin(x*6.2+3.3*z+t*3.6)
     const f=morph(i/tier),q=morph((i+1)/tier),shift=(q-.5)*.32
     slab(x+w*shift,z+d*(.138-.259*f),h-depth*(1.193-f),h-depth*(1-q),w*(1.205-.233*f+.127*cos(2.47*z+x*3.9+7*f)),d*1.086,angle+rnd(-.069,.07),
       {loose:i>0,rough:.967+.164*sin(x+z*2.+i),soft:rnd(.36,.57),tip:tilt,pitch,moss:moss+rnd(-.19,.068),tuft:i===tier-1?2:0,detail:2})
   }
 }
 function ridge(){
   // The seams fan around the pavilion, bedding into the sloping survey.
   const profiles=[
     [-1.43,.322,1.21,1.1,2.37,.4,1.22,2],[-.882,.806,1.27,.91,2.40,.32,1.14,3],
     [.018,.941,1.43,1.04,2.432,.14,1.61,3],[.92,1.012,.866,.832,2.386,-.018,1.68,2],
     [1.453,.77,.847,.91,2.37,-.27,1.62,3],[1.952,.976,.77,.72,2.19,-.29,1.48,3],
     [-1.72,1.146,1.03,.903,1.84,-.42,1.12,2],[-1.02,1.384,1.05,.913,1.652,.1,1.34,2],
     [-.16,1.512,1.21,.93,1.622,.24,1.494,2],[.56,1.494,.95,.817,1.49,-.173,1.21,2],
     [1.213,1.42,.85,.78,1.48,-.269,1.25,2],[1.87,1.48,.735,.815,1.55,.177,1.17,2],
     [-2.21,.84,1.26,1.37,1.79,.304,1.329,2],[-2.74,.12,1.04,1.46,2.073,-.62,1.527,3],
     [-3.31,.77,1.43,.81,1.326,-.29,1.006,2],[-3.58,-.32,1.05,.707,1.275,-.27,1.04,2],
     [2.52,-.492,1.10,.881,2.317,.84,1.43,3],[2.568,-1.445,.933,1.55,2.215,.46,1.13,2],
     [2.07,-2.381,1.293,.89,2.371,.69,1.28,2],[.985,-2.969,1.26,1.028,2.286,.19,1.42,2],
     [-.15,-3.066,1.614,1.177,2.295,-.16,1.53,2],[-1.88,-2.51,1.532,1.371,2.139,-.46,1.69,2],
     [-3.273,-2.439,1.553,1.063,1.53,-.08,1.37,2],
     [3.07,-.081,.93,.94,1.486,-.322,1.09,2],[4.29,1.49,.83,1.093,.968,.52,.79,2],
     [4.833,2.10,.72,.633,.958,.276,.857,2],[5.12,1.52,.774,.693,.732,-.62,.643,2],
     [2.06,2.073,.91,.763,.938,.85,.75,2],[-.574,2.144,1.12,.61,.921,-.41,.72,2],
     [.75,2.26,.784,.952,.926,-.19,.69,2],[1.18,3.08,.842,.89,.759,.056,.64,2]
   ]
   for(const p of profiles)outcrop(...p)
   // A few long blocks tie the shorter, upright beds into the hillside.
   // The fronts step down out of the walls into the talus, not into space.
   for(const [x,z,w,d,hi,yaw,tip] of [
     [-1.28,1.63,1.508,1.068,1.206,-.332,-.165],
     [-1.89,1.433,1.64,.981,1.327,-.56,-.34],
     [-2.422,1.261,1.358,.877,1.072,.606,-.06],
     [-.128,1.673,1.835,.868,1.325,.052,-.29],
     [.742,1.785,1.669,.798,1.187,-.162,-.24],
     [1.872,1.432,1.167,.837,1.203,.13,-.28],
     [-.578,1.094,1.813,.782,2.153,-.14,-.051],
     [1.088,1.093,1.22,.714,2.14,.092,-.093],
     [2.422,1.357,.825,1.151,1.631,-.284,-.38],
     [-2.731,.91,1.12,1.53,1.335,-.351,-.41],
     [-3.545,.928,1.538,.712,.853,-.376,-.067]
   ]){
     slab(x,z,min(ground(x,z)-.21,hi-.604),hi,w,d,yaw,{pitch:-.134,tip,rough:1.204,moss:.017})
   }
   for(const [x,z] of [[-1.1,2.34],[.49,2.63],[1.3,2.43],[4.68,2.26],[5.79,.53],[-5,.77]]){
     rubble(x,z,.9,23,.178)
   }
 }


 function trailPoint(t,l=0){
   const p=path(t),q=path(t+.0001).sub(path(t-.0001))
   return p.addScaledVector(vec(q.z,0,-q.x).normalize(),l)
 }
 let tread
 function staircase(){
   const stations=[0,.078,.143,.204,.259,.314,.364,.414,.466,.516,.568,.624,.684,.753,.833,.92,1]
   // Each tread sits on a recessed bed. Wide stones near the landings can
   // split at a short joint; the nosing follows the narrow side of the bend.
   const rises=stations.map((u,i)=>{
     if(i===0)return 2.564
     if(i===stations.length-1)return .398
     const next=stations[i+1],dy=path(u).y-path(next).y
     return path(u).y-.194*dy+.019
   })
   // Aim for the centre of each tread and clear the front overhang before touchdown.
   const pads=stations.slice(0,-1).map((u,i)=>[(u+stations[i+1])*.5,rises[i]-.004])
   pads.unshift([0,2.564]);pads.push([1,.418])
   tread=(u,still=false)=>{
     let i=1
     while(i<pads.length-1&&pads[i][0]<u)i++
     const [a,h]=pads[i-1],[b,l]=pads[i],v=max(0,min(1,(u-a)/(b-a)))
     if(still)return v>.5?l:h
     return mix(h,l,ease(.26,.9,v))+(.066+min(.068,(h-l)*.47))*sin(v*Math.PI)
   }
   for(let k=0;k<stations.length-1;k++){
     const start=stations[k],end=stations[k+1],last=k===stations.length-2
     const mid=.5*(start+end),span=end-start,hi=rises[k],rise=hi-rises[k+1]
     const low=path(end).y-(mid<.65?.274:.194)
     const half=rnd(.427,.499)+(last?.057:0)+.013*sin(k*1.649)
     const shift=rnd(-.018,.011)
     const dist=hypot(path(end).x-path(start).x,path(end).z-path(start).z)
     const thickness=min(rise+.068,max(.074,[.153,.126,.086,.182,.117,.087,.151,.11,.209,.127,.172,.094,.141,.119,.158,.103][k]))
     const joint=hi-thickness
     const depth=rnd(.005,.019)
     const roll=rnd(-.011,.012)
     const baseTint=new T.Color(pick(['#717b80','#707a80','#757c7e','#737b84']))
     const capTint=new T.Color(pick(['#959d9e','#969c9e','#899699','#a1a5a3','#8f9b9e']))
     const taper=rnd(-.019,.019),cutX=rnd(.044,.138),cutZ=rnd(.065,.165)
     const splitAt=k===1?-.17:k===5?.16:k===10?-.14:k===14?.123:null
     function block(a,b,lid){
       const bevel=lid?rnd(.009,.021):.017
       const hue=lid?capTint.clone().multiplyScalar(rnd(.94,1.042)):baseTint
       const local=(b-a)*.5,centre=(a+b)*.5
       const endHeight=hi+(a>-.39?rnd(-.009,-.003):0)
       const H=lid?endHeight:joint+.007
       const B=lid?joint-.008:low
       const lip=lid?depth:-.006
       const m=lid?rnd(.018,.042):.014
       const corners=lid?[cutX,cutZ,rnd(.04,.163),rnd(.06,.146)]:[.081,.069,.043,.111]
       const erode=lid?pick([-.69,-.52,.31,.71,.59]):0,damage=lid?rnd(.008,.036):.012
       const shape=[[-1+corners[0],0],[-.21,0],[.47,0],[1-corners[2],0],[1,.123],[1,.58],
          [.992,1-corners[1]],[1-corners[3],1],[.746,1],[.55,1],[.39,1],[.227,1],[.02,1],[-.22,1],
          [-.41,1],[-.556,1],[-.743,1],[-1+corners[1],1],[-1,1-corners[0]],[-1,.59],[-1,.15]]
       const rim=shape.map(([u,l])=>{
         const fracture=l>.85?damage*(1-ease(.01,.29,abs(u-erode))):0
         const cut=rnd(-.004,.003)+.004*sin(k*1.76+u*3.5)
         return {u,l,cut,fracture,tip:abs(u)>.815?rnd(-.007,.004):0}
       })
       const sections=lid?
         [[0,-.017,.451],[.127,-.004,.731],[.347,.001,.893],[1-m/thickness,.002,.931],
          [1-.009/thickness,-bevel*.57,1.022],[1,-bevel,1.017],[1,-bevel-.014,1.]]:
         [[0,-.006,.32],[.46,.014,.57],[.77,.012,.764],[.948,.009,.662],[1,.004,.493]]
       let prev
       for(const [f,offset,ao] of sections){
         const row=rim.map(({u,l,cut,fracture,tip})=>{
           const outer=abs(u),xx=centre+(local+offset+tip)*u
           const fatigue=ease(.54,.97,f)
           const tuck=fracture*(.04+1.49*fatigue)
           const back=.024+(k===0?.043:0)
           const near=start-span*back,far=end+span*.082
           const advance=(offset*(2*l-1)+lip*l+cut-tuck+taper*xx*l)/dist
           const t=mix(near,far,l)+span*advance
           const q=trailPoint(t,xx+shift)
           const edge=ease(.17,.465,abs(xx))
           const corner=abs(u)>.92?tip*.72:0
           const crown=roll*xx+.003*cos(xx*9.6+k)-.005*(1-edge)*l
           q.y=mix(B,H,f)+crown+corner-fracture*.8*fatigue-.006*edge+rnd(-.001,.001)
           const weather=lid?-.612+.794*edge+.11*sin(k*4.3+l*2.7):-.181+.272*edge
           const polish=lid?.984-.69*edge:.11
           const shade=ao*(1-.18*edge-.14*fracture/.036)*(.73+.27*ease(0,.461,l))
           return put(q,hue,shade,weather,polish,lid?.388:.424)
         })
         if(prev)stitch(prev,row)
         else if(lid){
           const p=trailPoint(mid,centre+shift);p.y=B+.002
           top(row.slice().reverse(),put(p,hue,.48,-.45,.05,.13))
         }
         prev=row
       }
       const p=trailPoint(mid,centre+shift)
       p.y=H-.004+roll*centre
       top(prev,put(p,hue,.984,lid?-.579:-.136,lid?.99:.03,.55))
     }
     block(-half+.011,half-.013,false)
     if(splitAt!==null){
       block(-half,splitAt-.002,true)
       block(splitAt+.002,half,true)
     }else block(-half,half,true)
   }


   // Stone cheeks are bedded under the clear edge. Fill against the survey
   // rather than extruding steps all the way to the beach.
   for(let k=0;k<14;k++){
     const u=stations[k],end=stations[k+1],mid=(u+end)*.5
     for(const side of [-1,1]){
       const c=trailPoint(mid,side*.514),under=ground(c.x,c.z),rise=path(end).y-under
       if(rise<.075)continue
       const q=trailPoint(end,side*.51).sub(trailPoint(u,side*.51))
       const yaw=atan2(q.z,q.x),height=path(u).y-.084
       const w=hypot(q.x,q.z)+.298,d=rnd(.46,.57)
       slab(c.x,c.z,min(under-.269,height-.48),height,w,d,yaw,{detail:2,soft:.56,moss:.029,tip:.03,pitch:-.15})
       if(rise>.48){
         const f=trailPoint(mid,side*.691)
         slab(f.x,f.z,min(ground(f.x,f.z)-.31,under-.276),height-.279,w*1.23,d*1.3,yaw,{detail:2,soft:.46,moss:.16,tuft:1})
       }
     }
   }
 }
 strand();finish('Waterline')
 ridge();landing();finish('Bedding')
 staircase();finish('Paving')

 // The pierced garden stone is sampled as a single surface rather than
 // overlapping tubes. Wind-carved windows pass through the actual rock.
 function scholar(){
   const width=46,height=56,deep=32,step=.044
   const stride=[1,width,width*height],size=width*height*deep
   const f=new Float32Array(size),index=new Int32Array(size).fill(-1)
   const smoothMin=(a,b,k)=>min(a,b)-max(0,k-abs(a-b))**2/(4*k)
   function field(x,y,z){
     const X=x+.026*cos(8*y+4*x)+.031*sin(10*z+3*y)
     const Y=y+.038*sin(5*x+3*y)+.028*sin(z*8+x*11)
     const Z=z+.048*cos(3*x-6*y)
     const pill=(a,b,c,d,e,g,r,s)=>{
       const u=d-a,v=e-b,w=g-c
       const t=max(0,min(1,((X-a)*u+(Y-b)*v+(Z-c)*w)/(u*u+v*v+w*w)))
       return sqrt((X-a-u*t)**2+(Y-b-v*t)**2+(Z-c-w*t)**2)-mix(r,s,t)
     }
     let k=pill(.22,.27,0,-.31,1.94,-.05,.362,.158)
     const add=(a)=>k=smoothMin(k,a,.131)
     add(pill(-.48,.29,.055,-.23,1.48,.038,.314,.185))
     add(pill(-.46,.704,.01,.56,.52,.07,.281,.25))
     add(pill(.427,.617,.047,.574,1.21,-.13,.21,.131))
     add(pill(.545,1.185,-.11,.119,1.44,-.098,.14,.188))
     add(pill(-.23,1.65,-.071,.25,1.58,-.084,.168,.174))
     add(pill(.11,1.524,-.098,.269,1.839,-.157,.136,.096))
     add(pill(-.392,1.132,.097,-.589,1.71,.01,.153,.121))
     add(pill(-.184,1.23,.18,-.054,.64,.249,.156,.204))
     const cut=(a,w)=>k=-smoothMin(-k,a,w)
     cut(pill(.319,.954,-.52,.301,1.093,.54,.185,.148),.109)
     cut(pill(-.236,.813,-.7,-.291,.925,.62,.139,.119),.084)
     cut(pill(-.046,1.646,-.58,.037,1.737,.58,.109,.104),.076)
     cut(pill(-.607,1.443,-.53,-.26,1.47,.6,.085,.103),.053)
     cut(pill(-.057,1.16,.264,.06,1.218,.38,.147,.135),.065)
     return k+.026*sin(21*y+7*x)*cos(17*x-3*y+5*z)+.016*cos(x*32-z*13)*sin(y*34+x*4)+.006*sin(x*66+z*31+y*83)
   }
   const X=i=>i*step-.994,Y=j=>j*step-.125,Z=k=>k*step-.682
   for(let k=0,n=0;k<deep;k++)for(let j=0;j<height;j++)for(let i=0;i<width;i++,n++)f[n]=field(X(i),Y(j),Z(k))
   const mineral=new T.Color('#677984')
   const offsets=[0,1,width,width+1,stride[2],stride[2]+1,stride[2]+width,stride[2]+width+1]
   for(let k=0;k<deep-1;k++)for(let j=0;j<height-1;j++)for(let i=0;i<width-1;i++){
     const n=i+j*width+k*stride[2]
     let test=0
     for(let a=0;a<8;a++)if(f[n+offsets[a]]<0)test|=1<<a
     if(!test||test===255)continue
     const d=[0,0,0]
     let count=0
     for(let axis=0;axis<3;axis++){
       const bit=1<<axis
       for(let a=0;a<8;a++){
         if(a&bit)continue
         const u=f[n+offsets[a]],b=f[n+offsets[a|bit]]
         if((u<0)===(b<0))continue
         d[0]+=a&1;d[1]+=(a>>1)&1;d[2]+=(a>>2)&1
         d[axis]+=u/(u-b);count++
       }
     }
     const x=X(i+d[0]/count),y=Y(j+d[1]/count),z=Z(k+d[2]/count)
     const occlusion=.562+.478*ease(.069,.281,abs(z))
     const moss=-.143+.173*sin(x*4.8+y*6.47)+.082*cos(z*17.-y*4.)
     const id=put(vec(-5.477+x*.956-.191*z,y,.61+.193*x+z*.962),mineral,occlusion,moss,.01,.756)
     index[n]=id
     for(let axis=0;axis<3;axis++){
       if((f[n]<0)===(f[n+stride[axis]]<0))continue
       const a=stride[(axis+1)%3],b=stride[(axis+2)%3]
       const u=index[n-a],w=index[n-b],z0=index[n-a-b]
       if(min(u,w,z0)<0)continue
       if(f[n]<0)panel(id,u,z0,w)
       else panel(id,w,z0,u)
     }
   }
   slab(-5.473,.65,.031,.586,1.996,1.241,.238,{pitch:.103,tuft:3})
   slab(-5.274,.881,.144,.738,1.618,.882,.016,{pitch:-.069,tuft:2})
   rubble(-5.47,.61,1.11,17,.198)
 }

 scholar();finish('Perforation')

 // A tide-worn skerry and two narrow colluvial fans tie the loose
 // fragments into the slope. Keep the pier and the flat roost clear.
 for(let k=-5;k<=5;k++){
   const x=k*.217+rnd(-.067,.065)
   let z=3.3
   for(let j=0;j<100&&edge(x,z)<.984;j++)z+=.025
   const r=rnd(.21,.45)
   slab(x,z,-.216,ground(x,z)+r*rnd(.34,.61),r*1.64,r*1.15,rnd(-.53,.49),{detail:2,moss:-.15,tip:-.10})
 }
 slab(-1.48,2.03,.15,.917,1.584,.792,-.23,{tip:-.24,pitch:.135,soft:.38,rough:1.13})
 slab(-1.75,2.344,.14,.677,1.248,.653,-.197,{tip:-.166,pitch:.11,soft:.47,rough:1.11,tuft:2})
 rubble(-1.52,2.56,.675,20,.128)
 slab(4.03,1.19,.245,1.279,.757,1.213,-.123,{tip:-.26,pitch:-.21,soft:.39,tuft:2})
 slab(4.144,1.39,.17,.911,.873,1.036,-.206,{tip:-.187,pitch:-.19,soft:.45})
 rubble(4.18,1.55,.56,14,.153)
 // Sloped outside coping. The garden side of the bend has a large
 // cross fall, so follow the high side of the soil, not the tread pitch.
 const coping=[.239,.29,.358,.415,.479,.554,.618,.69,.751,.819]
 for(let k=1;k<coping.length;k++){
   const u=coping[k-1],v=coping[k],c=trailPoint((u+v)*.5,.548)
   const a=trailPoint(u,.55),b=trailPoint(v,.55)
   const base=ground(c.x,c.z)
   const r=base-c.y
   if(r<-.134)continue
   const hi=max(c.y+.061,base+.104),yaw=atan2(b.z-a.z,b.x-a.x)
   const pitch=min(.21,max(-.29,(ground(b.x,b.z)-ground(a.x,a.z))/.41))
   slab(c.x,c.z,base-.314,hi,hypot(b.x-a.x,b.z-a.z)+.132,.277,yaw,{detail:2,soft:.34,rough:.84,pitch,tip:.063,moss:.071,tuft:k%3?0:1})
 }
 finish('Tide pools')
 // Fit the existing undergrowth to the walk once, when the island has
 // finished planting. Only local plant buffers in the stone footprint are
 // touched. A small height raster lets a whole grass blade retire together
 // instead of leaving disconnected points above the rock.
 function settle(){
   const tiles=parent.children.filter(p=>p.material===stone)
   const plants=parent.children.filter(p=>p.material?.isMeshLambertMaterial&&p.material.customProgramCacheKey().startsWith('petal'))
   if(!plants.length)return
   const N=272,M=112,beds=new Float32Array(N*M),scale=24
   const cell=(x,z)=>floor(x*scale+N*.5)+N*floor(z*scale+6)
   for(const tile of tiles){
     const a=tile.geometry.attributes.position.array
     for(let i=0;i<a.length;i+=9){
       const ax=a[i]*scale+N*.5,az=a[i+2]*scale+6
       const bx=a[i+3]*scale+N*.5,bz=a[i+5]*scale+6
       const cx=a[i+6]*scale+N*.5,cz=a[i+8]*scale+6
       const det=(bx-ax)*(cz-az)-(cx-ax)*(bz-az)
       if(det>-.001)continue
       const x0=max(0,floor(min(ax,bx,cx))),x1=min(N-1,floor(max(ax,bx,cx)))
       const z0=max(0,floor(min(az,bz,cz))),z1=min(M-1,floor(max(az,bz,cz)))
       for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
         const l=((x+.5-ax)*(cz-az)-(z+.5-az)*(cx-ax))/det
         const m=((bx-ax)*(z+.5-az)-(bz-az)*(x+.5-ax))/det
         if(l>=0&&m>=0&&l+m<=1){
           const j=z*N+x
           beds[j]=max(beds[j],(1-l-m)*a[i+1]+l*a[i+4]+m*a[i+7])
         }
       }
     }
   }
   const route=Array.from({length:55},(_,i)=>path(i/54))
   for(const plant of plants){
     const key=plant.material.customProgramCacheKey(),pos=plant.geometry.attributes.position,a=pos.array
     if(key==='petal0.39')continue
     if(key==='petal0.86'){
       for(let i=0;i+17<a.length;i+=18){
         const x=a[i],z=a[i+2]
         if(z<-.1||z>4||abs(x)>5.52)continue
         if(beds[cell(x,z)]>a[i+1]+.086){
           for(let j=i+1;j<i+18;j+=3)a[j]-=.805
         }
       }
     }
     for(let i=0;i<a.length;i+=3){
       const x=a[i],z=a[i+2],y=a[i+1]
       if(z<-.17||z>4.04||x<1.18||x>4.17)continue
       const best=floor((z-.32)*54/3.24)
       let at=-1,dist=.585*.585
       for(let k=max(0,best-10);k<=min(54,best+11);k++){
         const p=route[k],d=(x-p.x)**2+(z-p.z)**2
         if(d<dist){at=k;dist=d}
       }
       if(at<0)continue
       const p=route[at],r=sqrt(dist)
       if(y<p.y-.26||y>p.y+.39)continue
       const border=.512+.012*sin(z*14.)
       if(r<border){
         const w=.49*(1-ease(.08,.33,y-p.y))
         // Roll low leaves away from the riser; tall branches overhang it.
         a[i+1]-=(border-r)*1.32*w
         const shift=(border-r)*w/max(r,.078)
         a[i]+=(x-p.x)*shift
         a[i+2]+=(z-p.z)*shift
       }
     }
     pos.needsUpdate=true
   }
 }
 let fitted=false
 return {tread,update(t,night,wind,lit){
   if(!fitted){settle();fitted=true}
   state.set(t,night,wind,lit)
 }}
}
