// The eight garden trees share one opaque material. A batch per island lets
// the bridge, window and reflection cameras cull entire crowns independently.
function makeCanopy(root){
 const {sin,cos,sqrt,abs,min,max}=Math,tau=pi*2,up=vec(0,1,0)
 const canopy=node(root,'花枝与新叶')
 const skin=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
 function breeze(sh){
   sh.uniforms.bTime=uni.clock;sh.uniforms.bRain=uni.rain
   sh.vertexShader='uniform float bTime,bRain; attribute float petiole; varying vec4 branchPos;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     vec3 wp=(modelMatrix*vec4(position,1.)).xyz;
     float gust=dot(wp.xz,vec2(1.12,.55))-1.54*bTime;
     float bend=smoothstep(.21,2.9,position.y);
     float flick=petiole*sin(4.35*bTime+dot(wp,vec3(5.3,7.4,4.1)));
     transformed+=vec3(.036,.006,.018)*bend*(sin(gust)+.37*sin(2.2*gust+wp.y))*(1.+.55*bRain);
     transformed+=vec3(.012,.022,-.009)*flick;
     branchPos=vec4(wp,petiole);
   `)
 }
 depth.onBeforeCompile=breeze
 depth.customProgramCacheKey=()=>'canopy-wind-depth'
 skin.customProgramCacheKey=()=>'canopy-wind'
 skin.onBeforeCompile=sh=>{
   breeze(sh)
   sh.uniforms.bSnow=uni.snow;sh.uniforms.bGold=uni.gold
   sh.fragmentShader='varying vec4 branchPos; uniform float bRain,bSnow,bGold;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 p=branchPos.xyz;
     float top=clamp(dot(normal,viewMatrix[1].xyz),0.,1.);
     float veil=step(.001,branchPos.w);
     float wood=sin(p.y*139.+3.1*sin(27.*p.x+14.*p.z))*sin(p.x*61.+p.z*38.);
     outgoingLight*=1.+.078*wood*(1.-veil)-.14*bRain;
     float rim=pow(clamp(1.-dot(normal,normalize(vViewPosition)),0.,1.),2.);
     outgoingLight+=veil*diffuseColor.rgb*(.105+.14*rim)+bGold*rim*vec3(.22,.088,.01);
     outgoingLight=mix(outgoingLight,vec3(.65,.78,.94),bSnow*smoothstep(.32,.94,top)*.73);
     #include <opaque_fragment>
   `)
 }
 const hues=new Map()
 function tint(c){if(!hues.has(c))hues.set(c,color(c));return hues.get(c)}
 const green=[0x367054,0x4c8750,0x74a64c,0x9fbd55,0xc7d672]
 const cherry=[0xbc5461,0xe77878,0xfb9d91,0xffb9af,0xffd4bf,0xffe9d3]
 const wood=[0x4a302d,0x643a32,0x754333,0x97583e,0xb37451]
 const radial=(a,h,r)=>vec(cos(a)*r,h,sin(a)*r)
 const offset=(p,d,t)=>p.clone().addScaledVector(d,t)
 function plant(x,y,z,size,pink=false){
   let state=6731+Math.abs(Math.round(251*x+543*z))
   const r=()=> (state=state*16807%2147483647)/2147483647
   const side=Math.sign(x),far=z < -9,near=z > -6
   const pts=[],rgb=[],idx=[],sway=[]
   // Shorten inward reaches smoothly instead of clipping tips to a plane.
   const span=(abs(x)-(z< -6?1.51:2.68))/size
   function v(p,c,w=0,b=1){
     let X=p.x,inward=-side*X
     if(inward>span*.68){
       const t=span*.32
       X=-side*(span*.68+t*(1-Math.exp(-(inward-span*.68)/t)))
     }
     pts.push(X,p.y,p.z)
     const k=tint(c);rgb.push(k.r*b,k.g*b,k.b*b)
     return sway.push(w)-1
   }
   function quad(a,b,c,d){idx.push(a,b,c,a,c,d)}
   // Transport cross sections along a bent bough. Longitudinal ridges
   // lead into the root flares and persist through every fork.
   function stem(path,width,n=5,young=false){
     let tangent,across=vec(.69,.1,.72),base=sway.length
     const start=r()*tau
     for(let j=0;j<path.length;j++){
       tangent=path[min(j+1,path.length-1)].clone().sub(path[max(0,j-1)]).normalize()
       across.addScaledVector(tangent,-tangent.dot(across)).normalize()
       const other=vec().crossVectors(tangent,across)
       for(let k=0;k<n;k++){
         let a=start+k*tau/n+.063*j
         let d=width[j]*(1+.074*sin(3*a)+.04*sin(a*5+j))
         let p=offset(offset(path[j],across,d*cos(a)),other,d*sin(a))
         let c=young?wood[2+(k%3===0?1:0)]:wood[(k*7+1)%4]
         let i=v(p,c,0,clamp(.51+p.y*1.4,.37,1.1))
         if(j){let next=base+j*n+(k+1)%n;quad(i-n,next-n,next,i)}
       }
     }
   }
   function blade(p,angle,l,lift,c,fold){
     const d=radial(angle,lift,1).normalize().multiplyScalar(l)
     const a=radial(angle+pi*.5,fold,.25).multiplyScalar(l)
     const m=offset(p,d,.44),e=offset(p,d,.77)
     let k=v(p,c,.015,.54)
     v(m.clone().add(a),c,.39,.88)
     v(offset(e,a,.71),c,.72,1)
     v(p.clone().add(d).add(vec(0,-l*.073,0)),c,1,1.18)
     v(offset(e,a,-.71),c,.76,.92)
     v(m.clone().sub(a),c,.38,.78)
     v(m.clone().add(vec(0,l*.105,0)),c,.4,1.12)
     for(let j=0;j<6;j++)idx.push(k+6,k+(j+1)%6,k+j)
   }
   // Petals open about a tilted calyx. The fork in the outer edge gives
   // each flower a recognisable cherry silhouette, even from below.
   function flower(o,a,R,tilt,c,full){
     const n=radial(a,tilt,1).normalize()
     const u=vec().crossVectors(up,n).normalize(),w=vec().crossVectors(n,u)
     const phase=r()*tau
     function dot(t,d,h,col,b=1){
       let p=offset(offset(offset(o,n,R*h),u,R*d*cos(t)),w,R*d*sin(t))
       return v(p,col,.24+.49*d,b)
     }
     const core=v(o,0xe9576c,.24)
     for(let j=0;j<5;j++){
       const t=phase+tau*j/5,ht=.15+r()*.18
       let k=dot(t-.62,.534,.07,c,.88)
       if(full)dot(t-.455,.831,ht*.68,c,1.03)
       dot(t-(full?.245:.335),.982,ht,c,1.12)
       if(full)dot(t,.882,ht-.037,c,1.07)
       dot(t+(full?.245:.335),.985,ht+.02,c,1.16)
       if(full)dot(t+.455,.837,ht*.72,c,1.01)
       dot(t+.62,.534,.09,c,.86)
       for(let m=0;m<(full?6:3);m++)idx.push(core,k+m,k+m+1)
       if(full){
         let b=dot(t-.11,.19,.16,0xffb43c)
         dot(t,.325,.26,0xffed82);dot(t+.15,.18,.16,0xffd45a)
         idx.push(b,b+1,b+2)
       }
     }
     let h=dot(0,0,.2,0xffef8c)
     for(let i=0;i<5;i++)dot(phase+tau*i/5,.205,.093,0xffa72d)
     for(let i=0;i<5;i++)idx.push(h,h+1+i,h+1+(i+1)%5)
   }
   const az=r()*tau,lean=-side*(.095+r()*.135)
   let trunk=[vec(0,-.165,0),vec(0,.055,0),vec(-lean*.32,.32,-.021),vec(-lean*.64,.63,.015),vec(lean*.25,1,.034),vec(lean,1.29,.064),vec(lean*.74,1.68,.001),vec(-lean*.24,2.015,-.072),vec(-lean*.87,2.29,.024),vec(-lean,2.55,.083)]
   stem(trunk,[.239,.184,.14,.129,.122,.105,.085,.073,.052,.025],12)
   for(let j=0;j<8;j++){
     const a=az+j*tau/8+r()*.11,len=.415+r()*.246
     stem([trunk[2],radial(a,.135,len*.28),radial(a+.126,.058,len*.65),radial(a-.017,-.019,len),radial(a-.31,-.08,len*1.16)],[.053,.087,.068,.039,.004],7)
   }
   // Broken lenticels, honey-coloured on the lit side of the bark.
   for(let j=0;j<75;j++){
     const k=1+Math.floor(r()*6),t=r(),a=r()*tau
     const radius=[0,.184,.14,.129,.122,.105,.085,.073]
     const p=trunk[k].clone().lerp(trunk[k+1],t)
     const d=radius[k]*(1-t)+radius[k+1]*t
     const c=j%3?wood[0]:wood[4],l=r()*.28+.062
     let b=v(p.clone().add(radial(a-l,0,d)),c)
     v(p.clone().add(radial(a,.006,d*1.039)),c)
     v(p.clone().add(radial(a+l,.002,d)),c)
     v(p.clone().add(radial(a,-.004,d*1.039)),c)
     quad(b,b+1,b+2,b+3)
   }
   function spray(p,a,h){
     const count=pink?(far?4:5):(far?7:8)
     for(let m=0;m<count;m++){
       let t=a+m*2.4,reach=.225+r()*.174
       const lift=(m===0?.195:r()*.181-.095)+h
       let end=p.clone().add(radial(t,lift,reach))
       let joint=p.clone().lerp(end,.51).add(vec(0,.049,0))
       stem([p,joint,end],[.011,.009,.003],3,true)
       let n=pink?3:7
       for(let j=0;j<n;j++){
         let d=(j+.59)/n,base=d<.5?p.clone().lerp(joint,d*2):joint.clone().lerp(end,d*2-1)
         let yaw=t+(.6+r()*.92)*(j%2?1:-1)
         let level=clamp(Math.floor(1.1+(base.y-p.y)*7+r()*1.88),0,4)
         if(!pink||j!==1){
           let c=green[level]
           if(pink)c=r()>.54?0xbe6853:0xcc9250
           blade(base,yaw,(pink?.108:.18)+r()*(pink?.067:.127),-.36+r()*.85,c,(r()-.5)*.31)
         }
         if(pink){
           let c=cherry[clamp(level+(r()<.24?1:0),1,5)]
           flower(base,yaw,.098+r()*.059,-.24+r()*1.46,c,!far&&(j===2||m%3===1))
         }
       }
       if(pink&&m%2===0)flower(end,t,.084+r()*.041,.06+r()*.47,cherry[3+Math.floor(r()*3)],near)
     }
   }
   // Three shelves of lateral boughs plus a short upper leader.
   for(let i=0;i<11;i++){
     let a=az+2.4*i+r()*.31
     let j=i===10?8:4+Math.floor(i/2.5)
     const reach=(1.28+.28*r())*(1-.046*i)*(i===10?.42:1)
     let p=trunk[j],q=p.clone().add(radial(a,.29+r()*.107,reach*.39))
     let bend=q.clone().add(radial(a+.35,.098+r()*.118,reach*.31))
     let end=bend.clone().add(radial(a-.128,.15+r()*.16,reach*.3))
     stem([p,q,bend,end],[.073-.0034*i,.053-.0018*i,.035,.012],7)
     for(let f=0;f<4;f++){
       const base=f===0?q:f===1?bend:end,yaw=a+[1.08,-1.16,.668,-.43][f]
       let l=f<2?.46:.33
       let knee=base.clone().add(radial(yaw,.156,l*.42))
       let tip=knee.clone().add(radial(yaw-.28,.075+.191*r(),l*.58))
       stem([base,knee,tip],[.032,.019,.004],5,true)
       spray(tip,yaw,r()*.072-.025)
     }
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
   geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
   geo.setAttribute('petiole',new T.Float32BufferAttribute(sway,1))
   geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere()
   geo.boundingSphere.radius+=.14
   const mesh=new T.Mesh(geo,skin)
   mesh.position.set(x,y,z);mesh.scale.setScalar(size)
   mesh.castShadow=mesh.receiveShadow=true;mesh.customDepthMaterial=depth
   mesh.name=pink?'山樱':'青枫';canopy.add(mesh)
 }
 function finish(){return canopy}
 return {plant,finish}
}


