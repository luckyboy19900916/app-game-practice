// A flooded garden. The cutaway house shares the scene, cameras and lights.
function makeGarden(){
 const waterY=-.68,root=node(scene,'溪畔'),models={},pool={}
 const {sin,cos,atan2,hypot,abs,max,min}=Math
 let seed=37519
 const r=()=> (seed=seed*16807%2147483647)/2147483647,pick=a=>a[Math.floor(r()*a.length)]
 const a=new T.Object3D(),up=vec(0,1,0)
 const geos={box:new T.BoxGeometry(),cyl:new T.CylinderGeometry(.5,.5,1,10),rock:new T.SphereGeometry(.5,19,13),bush:new T.SphereGeometry(.5,13,9),ridge:new T.SphereGeometry(.5,35,19),cone:new T.ConeGeometry(.5,1,8),light:new T.SphereGeometry(.5,10,8),leaf:new T.SphereGeometry(.5,6,4)}
 // Water-worn stones. Keep continuous normals around the longitude seam.
 const attr=geos.rock.attributes.position
 for(let i=0;i<attr.count;i++){
   const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i)
   const rad=1+.069*sin(7*x+3*y)*cos(8*z)+.039*sin(6*z+5*y)
   attr.setXYZ(i,x*rad,(y*.91+.064*sin(4*x-2*z))*rad,z*rad)
 }
 geos.rock.computeVertexNormals()
 function place(kind,x,y,z,w,h,d,c,rx=0,ry=0,rz=0){
   a.position.set(x,y,z);a.scale.set(w,h,d)
   if(rx?.isQuaternion)a.quaternion.copy(rx)
   else a.rotation.set(rx,ry,rz)
   a.updateMatrix();(pool[kind]??=[]).push([a.matrix.clone(),c])
 }
 const b=(...v)=>place('box',...v),rock=(...v)=>place('rock',...v),puff=(...v)=>place('bush',...v)
 const line=(p,q,w,c)=>{const v=q.clone().sub(p);place('cyl',...q.clone().lerp(p,.5).toArray(),w,v.length()+w*.26,w,c,new T.Quaternion().setFromUnitVectors(up,v.normalize()))}
 const slate=[0x6b8579,0x556966,0x798d82,0x91a18a],green=[0x396b50,0x418768,0x548c54,0x99af53,0x94bf66],bloom=[0xf59d9b,0xffc8b7,0xe68891,0xfbb1aa,0xffd0c1],leaf=[0x326b5b,0x54824c,0x73a549,0x89ab56],wood=0x783e35,red=0xb5482e,trim=0xf4b660
 const lamps=[]
 function lamp(x,y,z,s=1){
  uni.lampsOnBank.value.push(new T.Vector4(x,y+.76*s,z,s))
  b(x,y+.24*s,z,.14*s,.66*s,.14*s,wood)
  b(x,y+.54*s,z,.41*s,.08*s,.41*s,wood)
  place('light',x,y+.76*s,z,.367*s,.517*s,.367*s,0xffba5e)
  b(x,y+1*s,z,.465*s,.047*s,.465*s,0x44453f)
  for(let j=0;j<4;j++)b(x,y+(1.05+j*.035)*s,z,(.488-j*.081)*s,.045*s,(.488-j*.081)*s,j%2?0x557269:0x426462)
  puff(x,y+1.253*s,z,.126*s,.15*s,.126*s,0xb07d41)
  for(const level of [.01,.1,.43,.50])b(x,y+level*s,z,.305*s,.064*s,.305*s,0x617265)
  b(x,y+.256*s,z,.21*s,.326*s,.21*s,0x54615c)
  for(let j of [.61,.91])place('cyl',x,y+j*s,z,.324*s,.019*s,.324*s,0x704929)
  for(let j=0;j<4;j++)b(x+cos(j*pi/2)*.18*s,y+.76*s,z+sin(j*pi/2)*.18*s,.021*s,.437*s,.021*s,wood)
  const halo=sprite(root,[x,y+.76*s,z+.16*s],1.69*s,0xff992b);lamps.push(halo)
 }
 const canopy=makeCanopy(root)
 function tree(x,y,z,size,pink){
  canopy.plant(x,y,z,size,pink)
  // Keep the legacy random sequence for the lotuses, stepping stones and fish.
  if(z>=-6)for(let i=0;i<1782;i++)r()
 }
 function clump(x,y,z,s=1){
  for(let i=0;i<7;i++){
   const theta=i*2.4,ht=.19+r()*.28,off=.08+r()*.18
   place('leaf',x+cos(theta)*off*s,y+ht*.29*s,z+sin(theta)*off*s,.14*s,ht*s,.089*s,pick(green),.89*sin(theta),0,-.89*cos(theta))
  }
  if(r()<.62){
   const hue=pick([0xffd552,0xffeee0,0xff907b,0xf299cb,0x9499f9])
   for(let i=0;i<3;i++){
    const u=vec(x+.147*s*cos(i*2.1),y+(.21+r()*.18)*s,z+.147*s*sin(i*2.1))
    line(vec(x,y,z),u,.017*s,0x396b4c)
    for(let j=0;j<5;j++)place('leaf',u.x+.041*s*cos(j*1.26),u.y,u.z+.041*s*sin(j*1.26),.075*s,.067*s,.074*s,hue)
    place('leaf',u.x,u.y+.028*s,u.z,.058*s,.056*s,.058*s,0xffac21)
   }
  }
 }
 // Stone and cedar foundation, staggered apron boards and banks.
 b(0,-.695,0,7.43,.51,5.98,0x50413b)
 for(let i=0;i<29;i++){
  b(0,-.445,-2.994+i*.212,7.52,.126,.206,i%2?0xb87a49:0xbd8858)
 }
 for(let side of [-1,1]){
  for(let j=0;j<22;j++){
   const x=-3.91+j*.369,z=side*(3.045+r()*.21)
   rock(x,-.62,z,.63+r()*.28,.36+r()*.38,.73,pick(slate),r(),r(),r())
   if(j%3!==0)clump(x,-.43,z,.61+r()*.54)
  }
  for(let j=0;j<18;j++){
   const z=-2.94+j*.34
   rock(side*3.81,-.52,z,.72,.56+r()*.36,.85,pick(slate),r(),r(),r())
   clump(side*3.79,-.29,z,.56+r()*.89)
  }
  for(let z of [-2.79,2.83])lamp(side*3.47,-.38,z,.83)
 }
 // Wetland islands around the open pond. Low front bank keeps the house visible.
 function island(x,z,s,y,tint){
  rock(x,y-.67,z,s*2.5,1.36,s*2.14,pick(slate),0,r(),0)
  puff(x,y-.34,z,s*2.34,.97,s*2.08,tint)
  for(let i=0;i<19;i++){
   const a=i*2.4,xx=x+cos(a)*s,zz=z+sin(a)*.9*s
   rock(xx,y-.28,zz,.47+r()*.55,.55+r()*.39,.61+r()*.5,pick(slate),r(),r(),r())
   if(i%2===0)clump(xx,y-.07,zz,.73+r())
  }
 }
 for(const [x,z,s,scale,pink] of [[-5.33,1.45,1.42,1.026,true],[-5.55,-2.5,2.3,1.27,false],[4.55,-3.85,1.62,1.05,true],[6,-.68,1.91,.73,false],[-3.82,-6.65,1.85,1.16,true],[3.44,-7.3,1.76,1.11,false],[3.21,-10.4,1.64,1.32,true],[-3.54,-10.3,1.63,.99,false]]){
   island(x,z,s,-.19,0x689547);tree(x,-.19,z,scale,pink)
   lamp(x-Math.sign(x)*s*.77,-.16,z+.38,.94)
 }
 canopy.finish()
 for(const [x,z,s] of [[-3.4,5.4,1.1],[4.27,4.67,.95],[6.2,3,1.14],[-6.65,6.53,1.79],[-.99,-14.81,2.86],[6.15,-14.87,3.95],[-8,-12,3.37]])island(x,z,s,-.326,0x6a994e)
 // Maidenhair fronds, little stones and yellow daisies along both shores.
 {
  const old=seed
  for(const side of [-1,1])for(let j=0;j<24;j++){
   const u=(j+.5)/24*2.76-1.38
   const x=side*((side<0?3.82:3.44)-1.92*cos(u)),z=(side<0?-6.65:-7.3)+1.79*sin(u)
   for(let k=0;k<3;k++)rock(x-side*(.18+r()*.38),-.611,z+r()*.35,.21+r()*.35,.11+r()*.31,.23+r()*.34,pick(slate),r(),u,r())
   const p=vec(x,-.29,z)
   for(let k=0;k<4;k++){
    const a=k*1.9+r(),q=p.clone().add(vec(.28*cos(a),.24+r()*.32,.28*sin(a)))
    line(p,q,.014,0x6e8845)
    for(let m=1;m<=5;m++){
     const start=p.clone().lerp(q,m/5)
     for(const sign of [-1,1])place('leaf',start.x-sign*sin(a)*.042,start.y,start.z+sign*cos(a)*.042,.061,.027,.174-.018*m,pick(green),.4,a,.1)
    }
    if(k===1)clump(q.x,q.y-.241,q.z,.56)
   }
  }
  seed=old
 }
 // Vermilion bridge. Treads and railings follow the same arch.
 const arch=x=>.43-.107*x*x
 for(let i=-13;i<=13;i++){
  const x=i*.189,y=arch(x)
  b(x,y,-10.2,.193,.136,1.21,i%2?0xa55337:0x944529,0,0,-.214*x)
  for(const sign of [-1,1]){
   const z=-10.2+sign*.538
   if(i%3===0){
    b(x,y+.26,z,.082,.66,.082,red)
    for(const q of [.073,.221,.468,.565])b(x,y+q,z,.099,.035,.099,q>.46?trim:wood);
   place('light',x,y+.61,z,.108,.108,.108,trim)
   }
   if(i<13&&i%3!==0)b(x,y+.36,z,.032,.31,.031,red)
   if(i<13)for(const yy of [.518,.21,-.09])line(vec(x,y+yy,z),vec(x+.189,arch(x+.189)+yy,z),yy===.518?.094:.065,red)
  }
 }
 for(const i of [-1,1]){
  for(const j of [-1,1])b(i*1.61,-.29,-10.2+j*.453,.136,.995,.136,wood)
  lamp(i*2.45,-.26,-9.36,1.29)
 }
 // Curved-roof lantern house across the pond.
 for(let j=0;j<3;j++){
  const x=-.72,z=-14.4,w=2.7-j*.59,y=.04+j*1.24
  b(x,y+.47,z,w,.94,w,0x782a22)
  for(let k=-2;k<=2;k++)b(x+k*w*.191,y+.49,z+w*.504,w*.121,.58,.035,0xffbf5c)
  for(let k=-2;k<=2;k++){
   b(x+k*w*.191,y+.49,z+w*.524,.027,.61,.025,wood)
   for(let yy of [.36,.62])b(x+k*w*.191,y+yy,z+w*.523,w*.135,.027,.026,wood)
  }
  for(let k=0;k<5;k++)b(x,y+.968+k*.087,z,w+.81-k*.415,.102,w+.81-k*.415,k===0?0xb44822:0x385964)
  for(let axis=0;axis<4;axis++){
   const a=axis*pi*.5,span=(w+1.06)*.5
   const pos=(u,v,h)=>vec(x+cos(a)*u+sin(a)*v,y+h,z-sin(a)*u+cos(a)*v)
   for(let i=-12;i<=12;i++){
    const t=i/12,lift=Math.pow(abs(t),3)*.19
    const p=pos(t*span,span,1.+lift),q=pos(t*(span-.59),span-.59,1.3+lift*.3)
    line(p,q,.135,0x345165)
    if(i!==12){
     const p1=pos((t+1/12)*span,span,1.+.19*Math.pow(abs(t+1/12),3))
     line(p,p1,.092,0x89a69e)
     line(p.clone().add(vec(0,-.085,0)),p1.clone().add(vec(0,-.085,0)),.086,0xd4672d)
    }
    if(abs(i)===12){
     const tip=pos(t*(span+.14),span+.14,1.37)
     line(p,tip,.088,0xeb9246);puff(...tip.toArray(),.109,.114,.109,trim)
    }
   }
  }
  for(let k of [-1,1])for(let m of [-1,1]){
   b(x+k*w*.51,y+.49,z+m*w*.51,.101,1.09,.101,red)
   place('light',x+k*(w+.69)*.5,y+.77,z+m*(w+.69)*.5,.239,.371,.239,0xff7e2a)
  }
 }
 place('cone',-.72,4.5,-14.4,.35,1.1,.35,trim)
 for(let j=0;j<4;j++)puff(-.72,4.16+j*.207,-14.4,.37-j*.075,.184,.37-j*.075,trim)
 makeHills(root)
 // Keep the seed at the original start of the pond decorations.
 for(let i=0;i<95*7;i++)r()
 for(let i=0;i<124;i++){
  const th=i*2.39,x=cos(th)*(13+r()*5),z=sin(th)*(13+r()*5)
  if(abs(x)>=3.1||z>=0){r();r()}
 }

 // Flowering lotus along the shore, leaving an open feeding lane.
 for(let i=0;i<95;i++){
  const x=(r()-.5)*15,z=-8.93+r()*15.51
  if(abs(x)<3.92&&z<3.35&&z>-3.8||abs(x)<1.2&&z<-3.6||x>.69&&x<2.36&&z< -3.55&&z> -6.94)continue
  const s=.23+r()*.41
  place('cyl',x,waterY+.024,z,s,.038,s*.91,pick(green),0,r()*pi,0)
  if(i%3===0){
   for(let j=0;j<9;j++){
    const angle=j*pi*2/9
    place('leaf',x+cos(angle)*.087,waterY+.116,z+sin(angle)*.087,.143,.174,.073,j%2?0xffb1b1:0xffdfcd,0,-angle,-.95)
   }
   place('light',x,waterY+.159,z,.102,.079,.102,0xffc345)
  }
 }
 // The ledges share their top heights with the cat's landing waypoints.
 function platform(x,z,level,width,length,n){
  for(let i=0;i<n;i++){
    const zz=z+(i-(n-1)*.5)*length/n
    b(x,level-.041,zz,width,.082,length/n-.006,[0xd6995c,0xd28c52,0xdca267][i%3])
    for(const side of [-1,1])place('cyl',x+side*(width*.5-.069),level+.001,zz,.022,.005,.022,0x724630)
  }
  for(const side of [-1,1]){
   const px=x+side*(width*.5-.096)
   b(px,level-.115,z,.125,.097,length+.033,0x90432d)
   for(const end of [-1,1]){
    const zz=z+end*(length*.5-.096)
    place('cyl',px,(level-.93)*.5,zz,.122,level+.86,.122,wood)
   }
  }
 }
 platform(.615,-2.761,1.081,1.03,.565,4)
 platform(.963,-3.462,.301,1.058,.747,5)
 platform(1.456,-5.169,-.511,.886,2.56,16)
 for(let j=0;j<3;j++)lamp(1.908,-.51,-4.19-j*1.015,.489)
 // Fronds grow out of the waterline behind each bank. A local seed keeps
 // the clumps independent of fish positions.
 let foliageSeed=3721
 const leafRandom=()=> (foliageSeed=foliageSeed*48271%2147483647)/2147483647
 for(const side of [-1,1]){
  for(let k=0;k<37;k++){
   const angle=k*.29,reach=leafRandom()*.19
   const px=side*(2.19+.5*cos(angle)),pz=-8.5+1.4*sin(angle)
   for(let j=0;j<8;j++){
    const t=2.41*j,ht=.41+leafRandom()*.39
    place('leaf',px+cos(t)*reach,-.691+ht*.49,pz+sin(t)*reach,.043,ht,.063,green[j%5],.47*sin(t),t*.31,.48*cos(t))
   }
  }
  // Bamboo silhouettes line the far shore.
  for(let j=0;j<26;j++){
    const xx=side*(3.7+5.7*leafRandom()),zz=-10.8-leafRandom()*4.1,y=.67+leafRandom()*3.97
    line(vec(xx,-.9,zz),vec(xx,y,zz),.055,0x436955)
    for(let i=0;i<12;i++){
     const a=i*2.41,wt=leafRandom()*.38
     place('leaf',xx+wt*cos(a),y-.9*leafRandom(),zz+wt*sin(a),.093,.64,.13,leaf[i%4],1.19*cos(a),.66,1.16*sin(a))
    }
  }
 }
 const mats={}
 for(const [kind,items] of Object.entries(pool)){
  const mat=mats[kind]=kind==='light'?new T.MeshBasicMaterial():new T.MeshLambertMaterial()
  const mesh=new T.InstancedMesh(geos[kind],mat,items.length)
  items.forEach(([mx,c],i)=>{mesh.setMatrixAt(i,mx);mesh.setColorAt(i,color(c))})
  if(kind!=='light'){
   mesh.castShadow=['box','cyl','rock','leaf','bush'].includes(kind);mesh.receiveShadow=true
   mat.customProgramCacheKey=()=>kind
   mat.onBeforeCompile=sh=>{
    sh.uniforms.drizzle=uni.clock;sh.uniforms.sunlit=uni.gold;sh.uniforms.solar=uni.solar;sh.uniforms.grit=uni.noiseMap;sh.uniforms.snow=uni.snow;sh.uniforms.wet=uni.rain
    sh.vertexShader='varying vec3 gPos;\n'+sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n gPos=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;')
    sh.fragmentShader='varying vec3 gPos;\n'+sh.fragmentShader
    sh.fragmentShader='uniform float sunlit,drizzle;uniform vec3 solar;uniform sampler2D grit;uniform float snow,wet;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
      float top=clamp(dot(normal,viewMatrix[1].xyz),0.,1.);
      float shore=smoothstep(-.695,-.41,gPos.y);
      float mottled=.022*sin(gPos.x*64.)*sin((gPos.z+gPos.y)*76.);
      ${kind==='rock'?`
       vec2 st=gPos.xz+gPos.y*vec2(.59,1.51);
       float fleck=texture2D(grit,st*.48).g;
       float blotch=texture2D(grit,st*.037).r;
       float vein=sin(gPos.y*91.+gPos.x*15.+blotch*6.);
       mottled+=.29*(fleck-.5)+.25*(blotch-.5)+.08*vein;
       float moss=smoothstep(.95,1.29,top*.78+blotch*.64+fleck*.27)*shore;
       outgoingLight*=mix(vec3(1.),vec3(.73,1.45,.37),moss);
       float raincoat=wet*(1.-.72*moss);
       vec3 V=normalize(vViewPosition);
       vec3 H=normalize(V+mat3(viewMatrix)*normalize(vec3(.34,.91,-.57)));
       vec3 wetN=normalize(normal+.094*(texture2D(grit,st*.084).rgb-.5));
       float fresnel=pow(1.-clamp(dot(wetN,V),0.,1.),3.);
       vec3 lake=mix(vec3(.27,.55,.79),vec3(1.,.474,.13),sunlit);
       outgoingLight+=raincoat*lake*(.26*fresnel+.086*top+.87*pow(max(0.,dot(wetN,H)),47.));
       vec2 cell=st*7.;
       float randRain=texture2D(grit,floor(cell)/256.).b;
       float flash=fract(drizzle*2.18+randRain*23.);
       float drip=length(fract(cell)-.5);
       outgoingLight+=raincoat*top*vec3(.38,.71,.95)*smoothstep(.56,.79,randRain)*(1.-smoothstep(.02,.076,abs(drip-.42*flash)))*pow(1.-flash,2.);
       outgoingLight+=vec3(.035,.07,.085)*(1.-smoothstep(.0,.023,abs(gPos.y+.668+.006*sin(gPos.x*13.+drizzle))));
      `:''}
      outgoingLight*=mix(vec3(.46,.67,.78),vec3(1.),shore)*(1.+mottled-.23*wet);
      outgoingLight+=vec3(.043,.085,.094)*(1.-shore)*top;
      outgoingLight=mix(outgoingLight,vec3(.59,.75,.94),smoothstep(.27,.93,top)*snow*.79);
      float farBank=smoothstep(11.4,17.4,length(gPos.xz));
      vec3 mist=fogColor*mix(.49,.81,smoothstep(-1.89,.55,-gPos.y));
      outgoingLight=mix(outgoingLight,mist,farBank*(.48+.26*sunlit));
      ${kind==='leaf'||kind==='bush'?`
        float sunshine=pow(max(0.,1.-dot(normal,normalize(vViewPosition))),2.);
        outgoingLight+=sunlit*sunshine*vec3(.28,.117,.021)*smoothstep(.15,1.9,gPos.y);
      `:''}
      #include <opaque_fragment>
    `)
   }
  }
  root.add(mesh)
 }
 // The lotus basin is anchored in world coordinates and rendered by the
 // same mirror camera as the bridge. Petals pivot at their actual base.
 const basin=[],events=Array.from({length:7},()=>new T.Vector4(0,0,-10,0))
 let eventIndex=0
 function pulse(x,z,t,power=1){events[eventIndex++%events.length].set(x,z,t,power)}
 const surface=(nx,ny,fn)=>{
   const pos=[],rgb=[],indices=[]
   for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const [x,y,z,col]=fn(i/nx,j/ny)
    pos.push(x,y,z);rgb.push(col.r,col.g,col.b)
    const n=j*(nx+1)+i
    if(i*j)indices.push(n-nx-2,n-nx-1,n,n,n-1,n-nx-2)
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
   geo.setIndex(indices);geo.computeVertexNormals();return geo
 }
 const blade=surface(120,16,(u,v)=>{
    const a=.117+u*(2*pi-.234),rad=v*(1+.021*sin(7*a)+.023*cos(11*a))
    const y=.016+.11*v*v+v*v*(.039*sin(4*a)+.029*cos(7*a))+.0017*v*cos(a*20)
    const c=color(0xacc450).lerp(color(0x318767),Math.sqrt(v)).lerp(color(0x85af5a),v**7)
    c.multiplyScalar(1+.15*Math.sin(a*3.))
    return [rad*cos(a),y,rad*sin(a),c]
 })
 const bloomSurface=surface(12,15,(s,t)=>{
    const k=s*2-1,w=Math.pow(Math.max(0,sin(pi*t)),.68)*(.38-.084*t)
    const c=color(0xffb658).lerp(color(0xffede4),Math.min(1,t*2.6)).lerp(color(0xee4775),Math.pow(t,2.18))
    c.lerp(color(0xff90a8),.23*k*k+.084*Math.cos(k*16))
    return [k*w,t,.36*t*t+.10*sin(pi*t)-k*k*.134*sin(pi*t),c]
 })
 const leaves=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.58})
 const petals=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.43,emissive:0xff4e68,emissiveIntensity:.064})
 const amber=new T.MeshStandardMaterial({color:0xffcd42,emissive:0xff9c25,emissiveIntensity:.43})
 const grainGeo=new T.SphereGeometry(1,12,8)
 const beadMat=new T.MeshPhongMaterial({color:0xacf9ff,transparent:true,opacity:.66,shininess:89,specular:0xffffff})
 const beadHot=new T.MeshBasicMaterial({color:0xf7ffff})
 function many(parent,geo,mat,parts){
    const m=new T.InstancedMesh(geo,mat,parts.length)
    parts.forEach(([x,y,z,w,h,d],i)=>{a.position.set(x,y,z);a.rotation.set(0,0,0);a.scale.set(w,h,d);a.updateMatrix();m.setMatrixAt(i,a.matrix)})
    parent.add(m);return m
 }
 function makeBasin(x,z,size,turn,flower,number){
  const base=node(root,'翠盖',x,waterY+.014,z)
  base.scale.setScalar(size);base.rotation.y=turn
  const pad=new T.Mesh(blade,leaves);pad.receiveShadow=true;base.add(pad)
  const stripes=[],veins=new T.LineBasicMaterial({color:0x9bcf7a,transparent:true,opacity:.41})
  for(let j=1;j<20;j++)for(let i=1;i<15;i++){
    for(let k of [i,i+1]){
     const point=vec().fromBufferAttribute(blade.attributes.position,k*121+j*6)
     stripes.push(point.x,point.y+.003,point.z)
    }
  }
  const lines=new T.BufferGeometry();lines.setAttribute('position',new T.Float32BufferAttribute(stripes,3))
  base.add(new T.LineSegments(lines,veins))
  const drops=[],dots=[]
  for(let j=0;j<14;j++){
   const idx=(3+(j*17)%12)*121+5+(j*29+number*7)%106
   const v=vec().fromBufferAttribute(blade.attributes.position,idx),s=j%5===0?.061:.019+.013*sin(j*4)**2
   drops.push([v.x,v.y+s*.45,v.z,s,s*.72,s])
   dots.push([v.x-.27*s,v.y+1.06*s,v.z+.23*s,s*.24,s*.18,s*.22])
  }
  const dew=many(base,grainGeo,beadMat,drops),spark=many(base,grainGeo,beadHot,dots)
  const bloom=node(base,'莲心',0,.073,0)
  bloom.visible=!!flower
  let crown,halo
  if(flower){
    bloom.scale.setScalar(flower)
    const pollen=[[0,.223,0,.129,.11,.129]]
    for(let j=0;j<19;j++)pollen.push([.162*cos(j*2.399),.267+.054*cos(j*3.7),.162*sin(j*2.399),.021,.049,.021])
    many(bloom,grainGeo,amber,pollen)
    crown=new T.InstancedMesh(bloomSurface,petals,27);crown.castShadow=false;crown.frustumCulled=false;bloom.add(crown)
    halo=sprite(bloom,[0,.28,0],1.42,0xffae43)
  }
  basin.push({base,pad,dew,spark,bloom,crown,halo,when:-100,number})
 }
 const basins=[
 [-1.09,-5.32,.405,.32,1.03],[-.56,-5.17,.239,-.91,0],[-1.48,-4.98,.243,1.83,0],
 [-1.27,-5.95,.263,.62,0],[-1.1,-7.32,.34,-1.2,.96],[-1.18,-7.85,.236,.2,0],
 [-.81,-8.22,.275,.86,.79],[.89,-8.54,.23,-1.34,0],[.63,-8.31,.18,2.12,.85],
 [-1.76,-4.37,.37,.43,.83],[-.415,-4.82,.152,1.23,0]]
 basins.forEach((b,i)=>makeBasin(...b,i))
 function touch(raycast,t){
  const q=raycast.intersectObjects(basin.flatMap(g=>g.crown?[g.pad,g.crown]:[g.pad]),false)[0]
  if(!q)return false
  const obj=basin.find(b=>q.object===b.pad||q.object===b.crown)
  obj.when=t
  const {x,z}=obj.base.position
  pulse(x,z,t,1.65);return true
 }
 function lotusStep(t,night){
  const wet=uni.rain.value,gold=uni.gold.value
  leaves.roughness= .56-.231*wet
  petals.emissiveIntensity=.108+.17*night+.064*wet
  beadMat.opacity=.39+.51*wet
  for(const g of basin){
   const {base,bloom,crown,halo,spark,dew,number:i}=g
   const age=t-g.when,wake=Math.min(1,age*4)*Math.exp(-Math.max(0,age-3)*1.75)
   const flex=Math.sin(14*age)*Math.exp(-age*1.9)
   const swing=t*1.48+i*2.41
   base.position.y=waterY+.019+.005*sin(swing)+.033*flex
   base.rotation.z=.031*sin(swing+.84)+.147*flex+.015*wet*sin(swing*9)
   base.rotation.x=.026*cos(swing)
   dew.position.x=spark.position.x=.013*sin(swing*2)+.047*flex
   if(!crown)continue
   halo.material.opacity=.044+night*.35+wake*.71
   const opening=.52+.231*(1-night)-.14*wet+.279*wake+.036*sin(swing)
   for(let k=0;k<27;k++){
    const rank=Math.floor(k/9),th=k*2*pi/9+.41*rank
    const len=.682-.089*rank+.049*cos(k*4)
    a.position.set(.099*sin(th),.011+.027*rank,.099*cos(th))
    a.rotation.set(.41+opening*.66-.347*rank+.047*cos(swing+k),th,0,'YXZ')
    a.scale.set(len*1.05,len,len);a.updateMatrix();crown.setMatrixAt(k,a.matrix)
   }
   a.rotation.order='XYZ';crown.instanceMatrix.needsUpdate=true
  }
 }
 // Ambient and directionals illuminate both passes; mirror skips submerged fish.
 for(const lamp of [ambient,key,back])lamp.layers.enable(2)
 const submerged=new T.WebGLRenderTarget(1280,720,{type:high?T.HalfFloatType:T.UnsignedByteType,samples:2})
 function underwater(){
   const saved=renderer.getRenderTarget(),layers=cam.layers.mask,auto=renderer.shadowMap.autoUpdate
   const alpha=renderer.getClearAlpha()
   renderer.shadowMap.autoUpdate=false
   try{
     cam.layers.set(2);renderer.setClearAlpha(0);renderer.setRenderTarget(submerged)
     renderer.render(scene,cam)
   }finally{
     cam.layers.mask=layers;renderer.setClearAlpha(alpha);renderer.setRenderTarget(saved);renderer.shadowMap.autoUpdate=auto
   }
 }
 const pondMap=new T.WebGLRenderTarget(1024,576,{type:high?T.HalfFloatType:T.UnsignedByteType})
 const reflected=new T.PerspectiveCamera(),viewProjection=new T.Matrix4()
 const pond=new T.Mesh(new T.PlaneGeometry(62,62),new T.ShaderMaterial({
  uniforms:{under:{value:submerged.texture},px:uni.px,pulses:{value:events},solar:uni.solar,gold:uni.gold,surface:{value:pondMap.texture},vp:{value:viewProjection},day:uni.day,wet:uni.rain,clock:uni.clock,grain:uni.noiseMap},
  vertexShader:`uniform mat4 vp;varying vec4 projected;varying vec2 locationXZ;
   void main(){vec4 worldPos=modelMatrix*vec4(position,1.);locationXZ=worldPos.xz;projected=vp*worldPos;
   gl_Position=projectionMatrix*viewMatrix*worldPos;}`,
  fragmentShader:`
   uniform float day,wet,clock,gold;uniform vec3 solar;
   uniform sampler2D surface,grain,under;uniform vec2 px;uniform vec4 pulses[7];
   varying vec4 projected;varying vec2 locationXZ;
   float N(vec2 c){return texture2D(grain,c/256.).g-.5;}
   vec3 ringlet(vec2 p,float pace){
    vec2 cell=floor(p);
    float seed=N(cell+.5);
    vec2 delta=fract(p)-.5-.32*vec2(seed,N(cell+13.5));
    float u=fract(clock*pace+seed*31.);
    float d=length(delta),dist=d-.344*sqrt(u);
    float width=clamp(fwidth(d),.016,.064);
    float rim=1.-smoothstep(.002,width*.64+.009,abs(dist));
    rim+=.42*(1.-smoothstep(.002,width*.55+.006,abs(dist+.042)));
    float fade=smoothstep(-.4,.05,seed)*pow(1.-u,1.25);
    return vec3(delta/max(.016,d)*cos(dist*59.),1.)*rim*fade;
   }
   void main(){
    vec2 p=locationXZ;
    vec2 uv=.5+.5*projected.xy/projected.w;
    float phase=p.x*4.+p.y*21.+clock*1.7+N(p*vec2(1.,4.))*4.;
    float swell=N(p*vec2(.88,1.25)-vec2(.072,.19)*clock);
    float eddy=N(p*vec2(2.3,3.3)+vec2(.28,-.14)*clock+.88*swell);
    vec2 wave=vec2(N(p*vec2(2.,9.)+clock*.65),.62*sin(phase+eddy*2.17)+N(p*vec2(3.,20.)-clock*.67));
    wave.y+=eddy*.93+swell*.51;
    vec3 drop=wet*(ringlet(p*2.91,1.83)+ringlet(mat2(.8,.6,-.6,.8)*p*1.86,1.264));
    float bounce=0.;
    vec2 impulse=vec2(0.);
    for(int j=0;j<7;j++){
      vec4 hit=pulses[j];float age=clock-hit.z;
      if(age<2.17&&age>=0.){
       vec2 v=p-hit.xy;float d=length(v);
       float phase=d-age*.864;
       float strength=hit.w*exp(-phase*phase*28.)*(1.-smoothstep(.03,2.17,age))*smoothstep(.0,.133,age);
       float amp=cos(phase*49.)*strength;
       impulse+=v/max(.03,d)*amp;
       bounce+=pow(max(0.,cos(phase*49.)),6.)*strength;
      }
    }
    float drops=drop.z;
    uv+=.0025*wave+.0094*drop.xy+.013*impulse;
    vec3 ref=texture2D(surface,clamp(uv,.003,.997)).rgb;
    vec3 deep=mix(vec3(.009,.044,.075),vec3(.023,.263,.284),day);
    float glint=smoothstep(.8,.97,sin(phase))*.25*smoothstep(.14,.42,N(p*vec2(4.,16.)+clock));
    vec3 eye=normalize(cameraPosition-vec3(p.x,-.68,p.y));
    float sheen=pow(max(0.,dot(-normalize(eye.xz),normalize(solar.xz))),87.);
    float flecks=smoothstep(.37,.94,wave.y+.3*wave.x);
    vec3 shaft=gold*day*vec3(1.,.43,.084)*sheen*(.034+flecks*.29)*(.52+.48*wave.x)*smoothstep(5.,9.,-p.y);
    deep=mix(deep,vec3(.135,.085,.146),gold);
    deep=mix(deep,vec3(.021,.108,.149)*(.18+.82*day),wet);
    float fr=pow(1.-abs(eye.y),3.);
    float silver=smoothstep(.095,.63,swell+eddy*.7);
    vec3 col=shaft+deep*(.49-.27*fr)+ref*(.65+.31*fr)+(glint*(.21+.85*silver)+.26*drops)*vec3(.62,.88,1.)*(.28+.72*day);
    vec3 lunar=normalize(vec3(.28,.86,-.64));
    vec3 n=normalize(vec3(.132*wave.x,1.,.121*wave.y));
    float stripe=pow(max(.0,dot(reflect(-eye,n),lunar)),48.);
    col+=vec3(.46,.68,.95)*(1.-day)*(.033*silver+stripe*(.095+.26*silver));
    col+=bounce*mix(vec3(.31,.78,.93),vec3(1.,.63,.238),gold)*.48;
    vec2 uvFish=gl_FragCoord.xy*px+.0011*wave+.0026*drop.xy+.005*impulse;
    vec4 fish=texture2D(under,uvFish);
    float opacity=clamp(.88-.38*fr-.08*wet,.28,.91);
    vec3 tint=vec3(1.24,1.17,1.21);
    col=col*(1.-fish.a*opacity)+fish.rgb*opacity*tint;
    gl_FragColor=vec4(col,1.);
   }`
 }))
 pond.rotation.x=-pi/2;pond.position.y=waterY;root.add(pond)
 let prev=-1,oldCam=new T.Matrix4()
 function reflect(t){
   if(t-prev<.031&&oldCam.equals(cam.matrixWorld))return
   prev=t;oldCam.copy(cam.matrixWorld)
   reflected.position.copy(cam.position);reflected.position.y=2*waterY-cam.position.y
   const ray=cam.getWorldDirection(vec());ray.y*=-1
   reflected.up.set(0,-1,0);reflected.lookAt(ray.add(reflected.position));reflected.updateMatrixWorld()
   reflected.projectionMatrix.copy(cam.projectionMatrix)
   const oblique=new T.Plane(up,-waterY).applyMatrix4(reflected.matrixWorldInverse)
   const cp=new T.Vector4(...oblique.normal.toArray(),oblique.constant),m=reflected.projectionMatrix.elements
   const q=new T.Vector4((Math.sign(cp.x)+m[8])/m[0],(Math.sign(cp.y)+m[9])/m[5],-1,(1+m[10])/m[14])
   cp.multiplyScalar(2/cp.dot(q));m[2]=cp.x;m[6]=cp.y;m[10]=cp.z+1-.001;m[14]=cp.w
   viewProjection.multiplyMatrices(reflected.projectionMatrix,reflected.matrixWorldInverse)
   const prior=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate
   pond.visible=false;renderer.shadowMap.autoUpdate=false
   try{renderer.setRenderTarget(pondMap);renderer.render(scene,reflected)}
   finally{pond.visible=true;renderer.shadowMap.autoUpdate=auto;renderer.setRenderTarget(prior)}
 }
 // Fish, edible crumbs and rings.
 function oval(holder,x,y,z,w,h,d,c){
  const m=new T.Mesh(geos.bush,new T.MeshPhongMaterial({color:c,shininess:42,specular:0x58464a}));m.position.set(x,y,z);m.scale.set(w,h,d);holder.add(m);return m
 }
 const school=Array.from({length:9},(_,i)=>{
   const fish=node(root,'鲤'),c=i%3?0xffe8cc:0xff9928
   oval(fish,0,0,0,.174,.162,.476,c)
   oval(fish,0,.021,.071,.165,.136,.172,0xf36022);oval(fish,0,.018,-.109,.147,.127,.142,i%2?0xef6628:0x333e48)
   oval(fish,0,.014,.223,.061,.022,.029,0xff9554)
   for(let j=0;j<3;j++)oval(fish,.041*cos(j*2.4),.068,-.066+j*.077,.053,.017,.067,j%2?0xff7f22:0xffdfab)
   const fins=node(fish,"尾鳍",0,0,-.196);fish.userData.fins=fins
   for(const sign of [-1,1]){
    oval(fins,.054*sign,0,-.06,.087,.041,.211,c).rotation.y=-sign*.54
    oval(fish,.097*sign,0,.016,.121,.042,.081,c)
    oval(fish,.052*sign,.038,.145,.034,.033,.031,0x1d1d25);oval(fish,.053*sign,.05,.15,.013,.012,.013,0xffffff)
   }
   fish.position.set((r()-.5)*3.4,waterY,-5.9-r()*2.78)
   fish.traverse(o=>o.layers.set(2));return fish
 })
 let food=vec(0,waterY,-6),fedAt=-20
 const impact=vec(),splashFX=node(root,'雨花'),mist=[],rings=[],lotus=[]
 let hitAt=-30
 for(let i=0;i<4;i++){
  const m=new T.Mesh(new T.RingGeometry(.968,1,58),new T.MeshBasicMaterial({color:0xcaf8ff,transparent:true,depthWrite:false}))
  m.rotation.x=-pi/2;splashFX.add(m);rings.push(m)
 }
 for(let i=0;i<27;i++)mist.push(oval(splashFX,0,0,0,.03,.062,.03,i%3?0xace4f6:0xffffff))
 for(let j=0;j<3;j++){
  const pad=node(root,'莲灯')
  pad.position.set(-.691-.07*Math.cos(j*3),waterY+.034,-4.58-j*1.017)
  oval(pad,0,0,0,.54,.043,.48,0x52875a)
  for(let k=0;k<12;k++){
   const a=k*pi/6
   const petal=oval(pad,.122*cos(a),.108,.122*sin(a),.124,.227,.099,k%2?0xffaa87:0xffddd2)
   petal.rotation.set(sin(a)*.95,0,-cos(a)*.95)
  }
  const bulb=new T.Mesh(geos.light,new T.MeshBasicMaterial({color:0xffdc72}));bulb.scale.setScalar(.163);bulb.position.y=.198;pad.add(bulb)
  sprite(pad,[0,.287,0],.799,0xff8d26)
  lotus.push(pad)
 }
 function slap(t,p){
  hitAt=t;pulse(p.x,p.z,t,1.72);impact.copy(p);impact.y=waterY+.013;splashFX.position.copy(impact)
  let count=0
  school.forEach((f,i)=>{
    const d=f.position.distanceTo(impact)
    if(d<.79)count++
    if(d<1.65){
     const a=i*2.4
     f.userData.away=vec(clamp(f.position.x-1.4-.57*cos(a),-1.54,.45),waterY,clamp(f.position.z+1.32*sin(a),-8.31,-4.51))
    }else f.userData.away=null
  })
  return count
 }
 function animateSplash(t){
  const age=t-hitAt
  splashFX.visible=age<1.75
  if(splashFX.visible){
   rings.forEach((m,i)=>{
    const u=(age-i*.119)/1.36
    m.visible=u>=0&&u<1;m.scale.setScalar(.043+Math.sqrt(max(u,0))*.997);m.material.opacity=.91*(1-u)
   })
   mist.forEach((bead,i)=>{
    const a=i*2.4,r=(.136+i%4*.117)*age,y=(1.21+.36*(i%7))*age-5.23*age*age
    bead.visible=y>=0
    bead.position.set(r*cos(a),y,r*sin(a));bead.rotation.z=cos(a)*age*4
   })
  }
  lotus.forEach((m,j)=>{
   m.visible=petScore>j;m.position.y=waterY+.038+.009*sin(t*2+j);m.rotation.y=t*.29+j
  })
 }
 const crumbs=Array.from({length:19},()=>oval(root,0,0,0,.045,.04,.045,0xffbe55))
 const ring=new T.Mesh(new T.RingGeometry(.96,1,60),new T.MeshBasicMaterial({transparent:true,color:0xffefb3,depthWrite:false}))
 ring.rotation.x=-pi/2;root.add(ring)
 function feed(t,x=0,z=-5.7){food.set(clamp(x,-.99,.99),waterY+.032,clamp(z,-8.7,-4.36));fedAt=t;pulse(food.x,food.z,t,1.14)}
 const accents=[[0,1.33,-10,0xff7330],[0,1.36,-5.9,0xffc689],[-.65,2.1,-12.42,0xff9834]].map(([x,y,z,col])=>{
  const l=new T.PointLight(col,.4,5.6);l.position.set(x,y,z);scene.add(l);return l
 })
 const bloomLamp=new T.PointLight(0xffc190,.68,2.16)
 bloomLamp.layers.enable(2);bloomLamp.position.set(-.919,.165,-5.081);scene.add(bloomLamp)
 const pawFill=new T.PointLight(0xffd094,1.3,2.81)
 pawFill.position.set(.44,.71,-5.19);scene.add(pawFill)
 // Cupped cherry petals drift off the branches, catch the downdraft
 // beneath flying wings and float briefly on the water.
 const fallGeo=new T.BufferGeometry()
 fallGeo.setAttribute('position',new T.Float32BufferAttribute([0,.02,-1,-.54,.14,-.32,-.69,.24,.4,-.31,.27,.98,0,.1,.75,.33,.22,.98,.69,.24,.4,.49,.14,-.32,0,-.12,.07],3))
 fallGeo.setIndex([0,1,8,1,2,8,2,3,8,3,4,8,4,5,8,5,6,8,6,7,8,7,0,8]);fallGeo.computeVertexNormals()
 const petalCount=82,drift=new T.InstancedMesh(fallGeo,new T.MeshLambertMaterial({side:T.DoubleSide,emissive:0x371a18}),petalCount)
 const gustPoint=vec(0,18,0),flows=Array.from({length:petalCount},(_,i)=>{
  drift.setColorAt(i,color([0xffdcd5,0xffb4b0,0xff849b,0xffe5db][i%4]))
  return [leafRandom(),leafRandom(),leafRandom(),leafRandom(),leafRandom(),false]
 })
 drift.frustumCulled=false;drift.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(drift)
 function carried(t){
  const snow=uni.snow.value,rain=uni.rain.value
  for(let i=0;i<flows.length;i++){
   const f=flows[i],phase=(t/(6.4+f[2]*4.3)+f[0])%1,spin=i*54.41+t*(1.1+f[1]*1.7)
   const fall=min(1,phase/.824),r=sin(spin*.47)*.31+.66*sin(fall*3.4)
   let x=(i%3? -1.76:1.91)+(f[1]-.5)*2.5+(i%3?1:-1)*fall*1.48+r
   const z=-4.97-f[3]*4.92+.31*cos(spin*.78)+.51*fall
   let y=waterY+.014+(1-fall)*(3.1+f[4]*1.68+.28*sin(spin))
   const gust=1-smooth(clamp((hypot(x-gustPoint.x,y-gustPoint.y,z-gustPoint.z)-.21)/1.09,0,1))
   x+=gust*.49*sin(spin+12*phase);y+=gust*(1-fall)*.32
   if(i<5&&fall===1&&!f[5]&&abs(x)<1.08&&snow<.5&&t>1)pulse(x,z,t,.204)
   f[5]=fall===1
   const h=smooth(clamp((1-fall)*14,0,1))
   const sc=(.019+.034*f[4])*(1-.98*snow)*(1-.45*rain)*smooth(min(1,phase*19))*smooth(min(1,(1-phase)*8))
   a.position.set(x,y,z)
   a.rotation.set(h*sin(spin),spin*.75,spin*.56*h)
   a.scale.setScalar(sc);a.updateMatrix();drift.setMatrixAt(i,a.matrix)
  }
  drift.instanceMatrix.needsUpdate=true
 }
 const swarm=Array.from({length:82},()=>sprite(root,[0,0,0],.215,0xffed6f))
 function tick(t,dark){
   carried(t)
   pawFill.intensity=.36+dark*1.71
   const night=dark+.51*uni.gold.value*(1-dark)+.31*uni.rain.value*(1-dark)
   accents.forEach((l,i)=>l.intensity=(i===1?2.5:4.4)*night+.14)
   scene.fog.color.set(0xabcbd2).lerp(color(0xff9c75),uni.gold.value).lerp(color(0x30395f),dark)
   scene.fog.density=.018+.009*uni.gold.value+.006*uni.rain.value+.014*uni.snow.value
   mats.light.color.setScalar(1.4+night*2.8)
   bloomLamp.intensity=.62+.81*night;lotusStep(t,night);animateSplash(t)
   const age=t-fedAt
   school.forEach((f,i)=>{
     const near=age<7,ang=t*(near?.95:.54)+i*2.39
     f.userData.fins.rotation.y=.38*sin(t*(t-hitAt<1.4?25:12)+i*7.3)
     const goal=near?vec(food.x+(.35+.068*i)*cos(ang),waterY,food.z+.66*sin(ang)):vec(1.09*cos(ang),waterY,-6.68+(1+i*.083)*sin(ang))
     const panic=t-hitAt<1.49&&f.userData.away
     if(panic)goal.copy(f.userData.away)
     // Keep room for body and tail where the mossy banks narrow the channel.
     goal.x=clamp(goal.x,-1.12-.19*Math.min(1,Math.abs(goal.z+6.65)),goal.z> -6.75?.746:.81)
     goal.z=clamp(goal.z,-8.93,-4.08)
     if(goal.z> -7.86&&goal.z< -4.81)goal.x=max(-.734,goal.x)
     const dx=goal.x-f.position.x,dz=goal.z-f.position.z
     const rate=Math.min(1,(panic?3.34:1.96)*Math.min(.12,t-(f.userData.t??t))/max(.01,hypot(dx,dz)))
     f.position.lerp(goal,rate);f.position.y=waterY-.045+.022*sin(ang*6);f.userData.t=t
     const turn=atan2(dx,dz)-f.rotation.y;f.rotation.y+=atan2(sin(turn),cos(turn))*.32+.029*sin(t*9+i)
   })
   for(let i=0;i<school.length;i++)for(let j=0;j<i;j++){
     const p=school[i].position,q=school[j].position
     const dx=p.x-q.x,dz=p.z-q.z,d=hypot(dx,dz)
     if(d>.001&&d<.282){
      const push=.45*(.282-d)/d
      p.x=min(.766,p.x+dx*push);p.z+=dz*push
      q.x=min(.766,q.x-dx*push);q.z-=dz*push
     }
   }
   crumbs.forEach((c,i)=>{c.visible=age<1.8+i*.16;c.position.set(food.x+.16*cos(i*7),food.y+max(0,.67-age*1.38),food.z+.18*sin(i*6))})
   ring.visible=false;ring.position.copy(food);ring.scale.setScalar(.13+(age%1.31)*.87);ring.material.opacity=.8-.58*(age%1.31)
   lamps.forEach((p,i)=>p.material.opacity=.21+.78*night+.07*sin(t*3+i))
   swarm.forEach((p,i)=>{
     const a=i*2.41+sin(i*82.3)*.49
     p.position.set(5.43*cos(a)+sin(t*.71+i)*.39,-.15+(1.26+.55*cos(i*3.5))*(.5+.5*cos(a+t*.35+i*6.69)),(5.27+1.1*sin(83*i))*sin(a)-2.73+.4*cos(t*.45+i))
     p.material.opacity=(.08+night*1.7)*(.62+.38*sin(t*2+i*8))
   })
   underwater();reflect(t)
 }
 return {tick,feed,slap,school,touch,pulse,gustPoint}
}



