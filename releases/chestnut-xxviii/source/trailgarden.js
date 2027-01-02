// Three wayside lanterns. The bases are surveyed against the fitted stair
// cheeks, higher than the soil beneath the steps. Nothing edits the old island.
function makeTrailGarden(){
 const garden=branch(root),rand=rng(281942),range=(a,b)=>a+(b-a)*rand()
 garden.name='荷影 · 蝶信 · 望月'
 garden.visible=false
 const spots=[V(1.776,1.075,2.795),V(4.094,1.755,1.843),V(2.184,2.746,1.650)]
 const gain=new T.Vector3(),uniforms={hearths:{value:spots},strength:{value:gain}}
 const cut=new Shapes(),bronze=new Shapes(),green=new Shapes(),flowers=new Shapes()
 const lamps=[],chimes=[],gates=[]
 const black=0x352c2a,cord=0xb43523,brass=0xcf9146,edge=0xe7b264,gilt=0xf6ce75
 const dark=0x223639,oxide=0x356864,jade=0x58857a,iron=0x604738
 const petalTones=[0xff7f74,0x70e3ce,0xffce5c],rimTones=[0xb34343,0x147b78,0x515599]
 const darkInk=['#773044','#114644','#393151']
 function sill(k){
   // Ink on mulberry paper. The paper and the inks share the same
   // backlighting, including a darker stain at each rebate.
   const canvas=document.createElement('canvas'),w=384,h=576
   canvas.width=w;canvas.height=h
   const ctx=canvas.getContext('2d'),ink=darkInk[k]
   ctx.translate(w/2,h/2)
   const sheet=ctx.createRadialGradient(0,18,24,0,0,347)
   sheet.addColorStop(0,'#fff7ce');sheet.addColorStop(.46,'#ffe09a')
   sheet.addColorStop(.78,'#e49342');sheet.addColorStop(1,'#8c3d1e')
   ctx.fillStyle=sheet;ctx.fillRect(-w/2,-h/2,w,h)
   ctx.lineJoin='round';ctx.lineCap='round'
   function line(d,color,width=4){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke(new Path2D(d))
   }
   function shape(d,c,stroke=ink,width=4){
    const p=new Path2D(d);ctx.fillStyle=c;ctx.fill(p)
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(p)}
   }
   function dot(x,y,r,c){
    ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()
   }
   for(let i=0;i<5100;i++){
    const x=range(-192,192),y=range(-288,288)
    ctx.fillStyle=rand()<.52?'#943b1514':'#fff8d61f'
    ctx.fillRect(x,y,range(.36,2.1),range(.54,7.6))
   }
   for(let r of [143,151]){
    ctx.strokeStyle=r===143?'#cb8037':ink;ctx.lineWidth=r===143?2.3:6.1
    ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.stroke()
   }
   for(const s of [-1,1]){
    ctx.save();ctx.scale(1,s)
    line('M-160 187 L-118 187 L-96 209 H96 L118 187 H160',ink,5)
    line('M-150 204 H-126 L-104 226 H104 L126 204 H150','#b66324',3)
    shape('M0 160 L17 177 L0 194 L-17 177Z',ink)
    dot(0,177,6,'#ffe49b')
    for(let i=1;i<=4;i++)for(let d of [-1,1])dot(d*(i*19+14),177,3.45,ink)
    ctx.restore()
   }
   if(k===0){
    for(let s of [1,-1]){
     ctx.save();ctx.scale(s,1)
     shape('M0 78 Q43 20 130 18 Q108 85 0 78Z','#b32e48')
     shape('M0 77 Q1 -32 89 -77 Q112 27 0 77Z','#ee7260')
     line('M0 68 Q48 36 71 -33','#ffd38a',4)
     line('M5 93 Q22 85 43 93 T80 93',ink,6);ctx.restore()
    }
    shape('M0 70 Q-78 9 0 -123 Q78 9 0 70Z','#dd3847')
    shape('M0 46 Q-31 -3 0 -64 Q31 -3 0 46Z','#ffdb86',null)
    line('M-36 114 Q-14 108 0 114 T36 114',ink,5)
   }else if(k===1){
    for(let s of [1,-1]){
     ctx.save();ctx.scale(s,1)
     shape('M8 14 C12 -41 76 -90 109 -86 C122 -65 114 10 62 12 C104 43 78 88 31 89 L24 118 L18 79 Q4 54 8 14Z',ink)
     shape('M23 -1 Q44 -59 95 -68 Q91 -6 23 -1Z','#239088',null)
     shape('M19 23 Q88 12 47 64 Q31 70 19 23Z','#8ec3a1',null)
     line('M25 0 Q47 -11 92 -62','#fff7b5',3)
     line('M4 -25 Q17 -71 38 -69',ink,5)
     dot(39,-69,5,ink);dot(49,44,8,'#f1be4f')
     dot(103,-15,4,'#ffd57a');dot(91,-1,4,'#ffd57a')
     ctx.restore()
    }
    shape('M0 -29 C19 -17 8 51 0 72 C-8 51 -19 -17 0 -29',ink)
    dot(0,-35,10,ink)
   }else{
    shape('M46 -89 A98 98 0 1 0 94 37 A89 89 0 0 1 46 -89Z',ink)
    for(let [x,y,r] of [[34,-17,44],[89,-51,16],[-8,26,14],[-66,-56,10],[42,79,9]]){
     ctx.save();ctx.translate(x,y);ctx.scale(r/40,r/40)
     shape('M0 -43 Q4 -4 36 0 Q4 4 0 43 Q-4 4 -36 0 Q-4 -4 0 -43Z','#bb7630',ink,3);ctx.restore()
    }
    line('M-86 66 H-49 C-45 43 -22 44 -20 63 H36 M-67 79 H53','#f0b963',5)
   }
   const t=new T.CanvasTexture(canvas)
   t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
   return t
 }
 // Carved stone and hammered metal take a little reflected colour from
 // the paper. The lights share materials and uniforms.
 function finishMaterial(metal){
   const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:metal?.447:.848,metalness:metal?.413:.019})
   mat.customProgramCacheKey=()=>metal?'hearth-bronze-28':'hearth-schist-28'
   mat.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,uniforms,{flecks:{value:motes}})
    sh.vertexShader='varying vec3 pubP, pubN;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npubP=position; pubN=normal;')
    sh.fragmentShader='varying vec3 pubP, pubN;\nuniform vec3 hearths[3], strength; uniform sampler2D flecks;\n'+sh.fragmentShader
     .replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 st=vec2(pubP.x+.481*pubP.z,pubP.y+.367*pubP.x-.694*pubP.z);
      vec4 roughnessSeed=texture2D(flecks,st*.076);
      vec3 grain=texture2D(flecks,st*.682+roughnessSeed.zw*.006).rgb;
      vec3 dust=texture2D(flecks,st*2.181).rgb;
      float noise=dot(grain,vec3(.26,.36,.38))-.5;
      float speck=.47*roughnessSeed.z+.30*grain.x+.23*dust.y;
      ${metal?`
      diffuseColor.rgb*=.89+.188*roughnessSeed.x+.41*noise;
      float tarnish=smoothstep(.684,.796,speck);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.049,.146,.138),tarnish*.48);
      `:`
      diffuseColor.rgb*=.746+.42*roughnessSeed.r+.646*noise+.182*dust.y;
      float lichen=smoothstep(.658,.769,speck)*smoothstep(-.34,.78,pubN.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.112,.167,.041),lichen*.696);
      diffuseColor.rgb+=vec3(.08,.092,.075)*smoothstep(.809,.955,grain.b);
      `}`)
     .replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float localHeat=0.;
      for(int j=0;j<3;j++){
        vec3 v=hearths[j]-pubP;
        float d=dot(v,v);
        localHeat+=strength[j]*exp(-9.6*d)*(.125+.756*max(.0,dot(normalize(pubN),normalize(v))));
      }
      totalEmissiveRadiance+=vec3(1.,.354,.063)*localHeat*(.28+diffuseColor.rgb*1.4);
      `)
   }
   return mat
 }


 function makeLantern(k,O){
   const flare=petalTones[k],rim=rimTones[k],n=6,face=[1.21,.87,.78][k]
   const world=(x,y,z)=>V(O.x+x,O.y+y,O.z+z)
   const axial=(a,r,h)=>world(cos(a)*r,h,sin(a)*r)
   const center=h=>world(0,h,0)
   const A=j=>face+TAU*j/n
   const f=(j,x,h,r)=>world(cos(A(j))*r+sin(A(j))*x,h,sin(A(j))*r-cos(A(j))*x)
   const corner=(j,u,h,r,g=0)=>f(j,u*r*.5,h+u*u*g,r*.8660254)
   const plate=(shape,sides,profile)=>{
    for(let j=0;j<sides;j++){
     let a=face+PI/6+j*TAU/sides,b=a+TAU/sides
     for(let i=1;i<profile.length;i++){
      const [y,r,c]=profile[i-1],[z,s]=profile[i]
      const p=axial(a,r,y),q=axial(b,r,y),u=axial(a,s,z),v=axial(b,s,z)
      shape.quad(q,p,u,v,c)
     }
    }
   }
   const slate=0x667576,dove=0xa1a994,shadow=0x3d4b50
   const sink=[-.822,-1.035,-1.223][k],steps=[-.55,-.48,-.566][k]
   plate(cut,12,[
    [sink,.206,0x768282],[steps-.106,.199,slate],[steps-.1,.217,dove],
    [steps-.073,.223,slate],[steps-.046,.198,shadow],[steps-.039,.177,dove],
    [steps-.023,.182,slate],[steps,.153,dove],[steps,.119,shadow],[steps+.018,.119,slate],
    [steps+.033,.101,0x9aa69a],[-.348,.096,shadow],[-.337,.123,slate],
    [-.316,.13,0x64716d],[-.285,.176,slate],[-.259,.204,dove],[-.247,.208,shadow],
    [-.235,.198,slate],[-.231,.224,dove],[-.201,.225,0xb2b2a1],[-.185,.214,slate],[-.185,0]
   ])
   plate(bronze,12,[[steps+.029,.107,iron],[steps+.034,.108,brass],[steps+.045,.107,black],[steps+.048,.096]])
   plate(bronze,6,[[-.2,.181,iron],[-.18,.215,black],[-.17,.221,edge],[-.161,.212,rim],[-.152,.212,brass],[-.146,.197,iron],[-.143,.155]])
   // Crisp notches around the round base, chased petal ornament under
   // the tray and a band of gilt setting off the dark centre moulding.
   for(let j=0;j<12;j++){
    const a=face+j*TAU/12
    const b=axial(a,.131,-.31),p=axial(a-.204,.185,-.269),q=axial(a+.204,.185,-.269)
    const tip=axial(a,.205,-.26),ridge=axial(a,.174,-.284)
    bronze.tri(b,p,ridge,j%2?oxide:iron);bronze.tri(q,b,ridge,j%2?jade:brass)
    bronze.tri(ridge,p,tip,brass);bronze.tri(ridge,tip,q,gilt)
    const c=above=>axial(a,.194,steps+above)
    cut.egg(c(-.057),V(.01,.012,.014),shadow,[0,-a,0],6)
   }
   const panes=[],indices=[],tex=[]
   const cir=P=>P.toArray()
   for(let j=0;j<6;j++){
    const p=(x,h,d=.171)=>f(j,x,h,d)
    const i=panes.length/3
    panes.push(...cir(p(-.099,-.152)),...cir(p(.099,-.152)),...cir(p(.099,.155)),...cir(p(-.099,.155)))
    indices.push(i,i+1,i+2,i,i+2,i+3);tex.push(0,0,1,0,1,1,0,1)
    const post=h=>corner(j,1,h,.2)
    bronze.bar(post(-.161),post(.166),.0139,black,8)
    for(let side of [-1,1]){
     const y=.131*side
     bronze.bar(post(y-.012),post(y+.012),.0152,brass,8)
     bronze.bar(p(-.102,side*.14,.174),p(.102,side*.14,.174),.006,iron)
     bronze.bar(p(-.1,side*.134,.175),p(.1,side*.134,.175),.0021,edge,5)
     const l=side*.081
     bronze.bar(p(l,-.138,.173),p(l,.138,.173),.0031,brass,5)
     for(let h of [-.134,.134]){
       bronze.bar(p(l,h*.72,.175),p(l*.59,h,.175),.0038,black,5)
       bronze.egg(p(l*.89,h*.92,.178),V(.0045,.0056,.0045),gilt,null,6)
     }
     // The gilded pin in each corner catches stray light off the panel.
     bronze.bar(p(.093*side,-.148,.174),p(.093*side,.146,.174),.0026,brass,5)
    }
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(panes,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));g.setIndex(indices)
   const paperMat=new T.MeshBasicMaterial({side:T.DoubleSide,map:sill(k),color:0xffe7aa})
   mesh(garden,g,paperMat,false)
   plate(bronze,6,[[.149,.15,0x271c17],[.149,.211,iron],[.161,.215,brass],[.169,.231,black],[.179,.239,edge],[.187,.239,dark],[.192,.215]])
   // Upturned tiled roof. The swept cheeks are ruled through the
   // curved section; the six crest ridges are capped with brass drops.
   const course=[
    [.18,.206,.0,black],[.174,.29,.041,iron],[.183,.3,.052,gilt],[.19,.299,.052,oxide],
    [.199,.296,.052,jade],[.21,.294,.05,dark],[.213,.269,.045,oxide],[.222,.225,.029,oxide],
    [.24,.182,.022,oxide],[.273,.136,.011,dark],[.311,.092,.004,oxide],[.337,.061,0,dark],[.337,.001,0]
   ]
   let bells
   for(let j=0;j<n;j++){
     const e=(u,i,lift=0)=>corner(j,u,course[i][0]+lift,course[i][1],course[i][2])
     for(let i=1;i<course.length;i++){
       for(let z=0;z<10;z++){
        const a=z*.2-1,b=a+.2,c=C(course[i-1][3]).multiplyScalar(range(.89,1.062))
        bronze.quad(e(a,i-1),e(b,i-1),e(b,i),e(a,i),c)
       }
     }
     for(const v of [-.5,0,.5,1]){
      const row=Array.from({length:7},(_,i)=>e(v,5+i,.002))
      bronze.bend(row,v===1?.0087:.0041,v===1?0x916238:0x50847a,9,5)
     }
     const top=e(1,5)
     const end=corner(j,1,.287,.32)
     bronze.bend([e(1,8),e(1,6,.007),top,end],.0092,brass,11,6)
     bronze.egg(end,V(.015,.021,.015),gilt,null,8)
     if(j===0||j===1||j===3||j===4){
      // Swing the bell, bead and hanging silk about a single eye.
      if(!bells){
       const chime=new Shapes(),P=h=>V(0,h,0)
       chime.bar(P(.008),P(-.069),.0024,iron,5)
       chime.egg(P(-.033),V(.008,.016,.008),gilt,null,7)
       const cone=new T.CylinderGeometry(.014,.026,.038,9)
       chime.add(cone,P(-.078),unit,brass);cone.dispose()
       chime.bar(P(-.096),P(-.101),.027,edge,9)
       chime.bar(P(-.097),P(-.158),.0023,black,5)
       chime.egg(P(-.113),V(.009,.009,.009),rim,null,7)
       chime.egg(P(-.138),V(.006,.007,.006),edge,null,7)
       for(let h=-1;h<=1;h++){
        const a=V(h*.008,-.206+.008*abs(h),h*.002)
        chime.bar(P(-.149),a,.0043,h===1?rim:cord,4)
       }
       const bell=chime.done(garden,lacquer,false)
       bell.removeFromParent()
       bells=new T.InstancedMesh(bell.geometry,lacquer,4)
       bells.instanceMatrix.setUsage(T.DynamicDrawUsage)
       bells.receiveShadow=true
       garden.add(bells)
      }
      chimes.push({bells,at:e(1,1),index:j>1?j-1:j,angle:A(j)-PI/6,seed:rand()*TAU})
     }
   }
   plate(bronze,12,[[.315,.067,black],[.331,.083,brass],[.341,.083,iron],[.351,.064,dark],[.358,.069,gilt],[.365,.069,iron],[.384,.039,brass],[.39,.002]])
   // A different crest above each finial, readable against the sky.
   const m=(x,h,d=0)=>f(0,x,h,d)
   if(k===0){
    bronze.egg(center(.432),V(.031,.063,.031),gilt,null,15)
    for(let i=0;i<8;i++){
     const a=i*TAU/8,b=axial(a,.05,.43),v=axial(a,.03,.369)
     bronze.egg(v.clone().lerp(b,.55),V(.016,.044,.022),i%2?0xe78266:0xc45244,[0,-a,-.37,'YXZ'],10)
     bronze.bar(axial(a,.057,.423),axial(a,.062,.463),.0026,brass)
     bronze.egg(axial(a,.062,.463),V(.005,.005,.005),gilt,null,6)
    }
   }else if(k===1){
    bronze.bar(center(.379),center(.44),.006,brass)
    bronze.egg(center(.425),V(.011,.038,.01),black)
    for(let s of [-1,1]){
     for(const [r,h,v] of [[.054,.455,1],[.037,.407,-1]]){
      const a=m(s*r,h,.013),axis=m(s*r*1.5,h+v*.03,.017).sub(center(.426)).normalize()
      const rot=new T.Quaternion().setFromUnitVectors(up,axis)
      bronze.egg(a,V(.029,.053,.016),brass,rot,14)
      bronze.egg(m(s*r,h,.026),V(.021,.039,.012),0x3bb8a6,rot,12)
      bronze.egg(m(s*r*1.19,h+v*.012,.037),V(.009,.009,.009),gilt,null,8)
     }
     bronze.bend([center(.441),m(.008*s,.462),m(.026*s,.482)],.0025,brass,8,5)
     bronze.egg(m(.026*s,.482),V(.0047,.0047,.0047),gilt,null,6)
    }
   }else{
    const cres=new T.Shape()
    cres.moveTo(.049,.021);cres.bezierCurveTo(-.086,-.032,-.078,.147,.044,.113)
    cres.bezierCurveTo(-.008,.106,-.032,.017,.049,.021)
    const cresGeo=new T.ExtrudeGeometry(cres,{curveSegments:14,depth:.017,bevelSegments:2,bevelSize:.0025,bevelThickness:.003})
    bronze.add(cresGeo,m(.002,.371,-.009),unit,gilt,[0,PI/2-face,0]);cresGeo.dispose()
    bronze.bar(center(.377),center(.408),.01,brass,8)
    bronze.egg(m(.027,.434),V(.014,.014,.014),0xffbd45,null,10)
    bronze.bar(m(.027,.425),m(.013,.398),.0025,brass)
   }
   const halo=aura(garden,f(0,0,0,.222),1.64,0xff932e,0)
   const hint=aura(garden,center(.546),.539,flare,0)
   lamps.push({paperMat,halo,hint})
 }
 spots.forEach((o,k)=>makeLantern(k,o))

 // Register each little bronze inlay against the bevels, not the nominal
 // walking height. Reuse this tiny subset of stone faces for the light wash.
 const tiles=[]
 for(const tile of root.children){
  if(!tile.name?.startsWith('Shale · ')||tile.geometry.index)continue
  tiles.push(tile.geometry.attributes.position.array)
 }
 function heightAt(x,z){
  let h=env.ground(x,z)-.045
  for(const raw of tiles)for(let i=0;i<raw.length;i+=9){
   const ax=raw[i],az=raw[i+2],bx=raw[i+3],bz=raw[i+5],cx=raw[i+6],cz=raw[i+8]
   if(x<min(ax,bx,cx)||x>max(ax,bx,cx)||z<min(az,bz,cz)||z>max(az,bz,cz))continue
   const d=(bx-ax)*(cz-az)-(cx-ax)*(bz-az)
   if(d>=-.0000001)continue
   const u=((x-ax)*(cz-az)-(z-az)*(cx-ax))/d,v=((bx-ax)*(z-az)-(bz-az)*(x-ax))/d
   if(u>=0&&v>=0&&u+v<=1)h=max(h,raw[i+1]*(1-u-v)+raw[i+4]*u+raw[i+7]*v)
  }
  return h
 }
 function pathSide(u,w){
  const p=env.path(u),q=env.path(u-.0005).sub(env.path(u+.0005))
  q.y=0;q.normalize()
  p.addScaledVector(V(-q.z,0,q.x),w)
  p.y=heightAt(p.x,p.z)
  return [p,q]
 }
 // A paired gilt trail sign on selected treads. A tiny jewel in each
 // leaf responds to the flame directly below it.
 for(const [u,side,k] of [[.786,-1,0],[.654,-1,0],[.492,1,1],[.389,1,1],[.174,-1,2],[.111,-1,2]]){
  const [p,tangent]=pathSide(u,side*.304),sideways=tangent.clone().cross(up)
  const at=(x,y,z)=>p.clone().addScaledVector(sideways,x).addScaledVector(tangent,z).addScaledVector(up,y)
  bronze.bar(at(0,-.006,0),at(0,.004,0),.048,iron,16)
  bronze.bar(at(0,.003,0),at(0,.006,0),.044,brass,16)
  bronze.bar(at(0,.006,0),at(0,.007,0),.038,dark,16)
  const glint=at(0,.012,-.008)
  for(let side of [-1,1]){
   bronze.tri(at(0,.008,.034),at(.031*side,.008,-.018),at(0,.008,.002),edge,up)
   bronze.tri(at(.031*side,.008,-.018),at(0,.008,.002),at(0,.008,-.004),brass,up)
  }
  bronze.egg(glint,V(.007,.004,.007),rimTones[k],null,7)
  gates.push({k,glint})
 }
 function leafTip(a,tangent,width,rise,col){
  const b=tangent.clone().cross(up).normalize(),mid=a.clone().addScaledVector(tangent,.47)
  const tip=a.clone().add(tangent)
  mid.y+=rise
  const p=mid.clone().addScaledVector(b,width),q=mid.clone().addScaledVector(b,-width)
  const m=mid.clone().addScaledVector(up,width*.52)
  const dark=C(col).multiplyScalar(.73),bright=C(col).multiplyScalar(1.18)
  green.tri(a,p,m,dark);green.tri(a,m,q,col)
  green.tri(m,p,tip,col);green.tri(q,m,tip,bright)
 }
 function fleuron(p,r,k){
  const c=[0xffb39a,0xffde84,0xc1c2ff][k]
  const top=p.clone().addScaledVector(up,.006)
  for(let j=0;j<5;j++){
   const a=j*TAU/5+.21
   const arm=radial(r,a,r*.195)
   const side=radial(r*.308,a+PI*.5)
   const q=p.clone().addScaledVector(arm,.593)
   const v=q.clone().add(side),w=q.clone().sub(side)
   const end=p.clone().add(arm)
   flowers.tri(p,v,end,c,up);flowers.tri(p,end,w,C(c).lerp(C(0xfff5d8),.396),up)
  }
  flowers.egg(top,V(r*.21,r*.17,r*.21),gilt,null,6)
 }
 function sprayAt(p,k,L=.19,stalks=7){
  for(let j=0;j<stalks;j++){
   const angle=j*2.4+k*.37
   const d=radial(L*range(.45,.84),angle,L*range(.42,1.17))
   const h=p.clone().addScaledVector(d,.56).addScaledVector(up,L*.14)
   const t=p.clone().add(d)
   green.bar(p,h,.0028,0x456033,4)
   green.bar(h,t,.0021,0x7f8e3c,4)
   for(let s of [-1,1]){
    const a=h.clone().lerp(p,s===1?.33:.04)
    leafTip(a,radial(.051+rand()*.057,angle+1.29*s,.026),range(.016,.03),.036,s===1?0x7c913a:0x3d693c)
   }
   if(j%5!==0)fleuron(t,.031+rand()*.017,k)
  }
 }
 // Ivy tucked below the moon finial, so that the front of the plinth
 // reads as a part of the bank even from the next landing down.
 for(let k=0;k<3;k++){
  const foot=spots[k].clone().addScaledVector(up,[-.611,-.546,-.634][k])
  for(let j=0;j<6;j++){
   let a=range(-.18,2.7),rootCell=foot.clone().add(radial(.207,a))
   let prev=rootCell
   for(let h=1;h<=(k===2?7:3);h++){
    const p=foot.clone().add(radial(.208+.011*sin(h*1.21),a+.114*sin(j+h*.86),-.061*h))
    green.bar(prev,p,.0037,0x526229,4)
    const t=a+(h%2?1.038:-1.038)
    leafTip(p,radial(range(.054,.098),t,-range(.025,.078)),range(.019,.035),.022,h%2?0x548439:0x719448)
    if(h===2||h===5)fleuron(p.clone().add(radial(.019,a)),.028,k)
    prev=p
   }
  }
 }
 for(let [x,z,k,L,count] of [[1.59,2.978,0,.174,6],[1.985,2.59,0,.198,5],[3.895,2.313,1,.223,6],[4.18,1.586,1,.179,6],[2.303,1.81,2,.211,8],[1.958,1.575,2,.155,4]]){
  sprayAt(V(x,heightAt(x,z)-.026,z),k,L,count)
 }
 green.done(garden,rough,false);flowers.done(garden,rough,false)
 cut.done(garden,finishMaterial(false))
 bronze.done(garden,finishMaterial(true))


 // Reproject a soft stain onto the actual nearby stair triangles. Geometry
 // is sampled once. This keeps the glow on the risers, off the cat and
 // off the steep bridge below, without touching the original materials.
 function stairWash(){
  const verts=[],norms=[]
  for(const tile of root.children){
   if(!tile.name?.startsWith('Shale · '))continue
   const raw=tile.geometry.attributes.position.array,n=tile.geometry.attributes.normal.array
   if(tile.geometry.index)continue
   for(let i=0;i<raw.length;i+=9){
    let close=false
    for(let j=0;j<3&&!close;j++){
     const p=spots[j]
     const x=raw[i]-p.x,y=raw[i+1]-p.y,z=raw[i+2]-p.z
     close=x*x+y*y+z*z<1.74
    }
    if(close)for(let a=i;a<i+9;a++){verts.push(raw[a]);norms.push(n[a])}
   }
  }
  if(!verts.length)return
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(norms,3))
  const stain=new T.ShaderMaterial({
   uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   polygonOffset:true,polygonOffsetFactor:-.94,polygonOffsetUnits:-1,
   vertexShader:'varying vec3 p,n; void main(){p=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
   fragmentShader:`
   varying vec3 p,n;uniform vec3 strength,hearths[3];
   void main(){
    float amber=0.;
    for(int j=0;j<3;j++){
     vec3 v=hearths[j]-p;
     float d=dot(v,v);
     float side=max(0.,dot(normalize(n),normalize(v)));
     amber+=strength[j]*exp(-2.34*d)*(.106+.824*side)*(1.-smoothstep(1.01,1.408,d));
    }
    gl_FragColor=vec4(vec3(.88,.329,.068)*amber,1.);
   }`
  })
  const coat=mesh(garden,g,stain,false)
  coat.receiveShadow=false
 }
 stairWash()

 // One depth-tested draw for the moving fireflies, the little inlays
 // and the ignition trail. The high-energy core stays inside its halo.
 const swarm=new T.BufferGeometry()
 const xyz=new T.BufferAttribute(new Float32Array(180*3),3).setUsage(T.DynamicDrawUsage)
 const rgb=new T.BufferAttribute(new Float32Array(180*3),3).setUsage(T.DynamicDrawUsage)
 const size=new T.BufferAttribute(new Float32Array(180),1).setUsage(T.DynamicDrawUsage)
 swarm.setAttribute('position',xyz);swarm.setAttribute('hue',rgb);swarm.setAttribute('diameter',size)
 const height={value:cv.height}
 const motesMat=new T.ShaderMaterial({
  uniforms:{screenHeight:height},depthWrite:false,transparent:true,blending:T.AdditiveBlending,
  vertexShader:`
  varying vec3 tint;attribute float diameter;attribute vec3 hue;uniform float screenHeight;
  void main(){
   tint=hue;
   vec4 q=modelViewMatrix*vec4(position,1.);
   gl_Position=projectionMatrix*q;
   gl_PointSize=clamp(.5*screenHeight*diameter*projectionMatrix[1][1]/max(.08,-q.z),1.,85.);
  }`,fragmentShader:`
  varying vec3 tint;
  void main(){
   vec2 uv=2.*gl_PointCoord-1.;
   float d=dot(uv,uv);
   float bulb=.24*exp(-5.6*d)+.88*exp(-68.*d)+1.55*exp(-256.*d);
   gl_FragColor=vec4(tint*bulb,1.);
  }`
 })
 const winks=new T.Points(swarm,motesMat)
 winks.frustumCulled=false;winks.renderOrder=4;garden.add(winks)
 const floret=new T.BufferGeometry()
 floret.setAttribute('position',new T.Float32BufferAttribute([0,0,0,-.39,.44,.07,-.24,.83,.21,0,1.03,.27,.31,.86,.17,.39,.48,.03,.008,.48,-.124],3))
 floret.setAttribute('color',new T.Float32BufferAttribute([.72,.31,.08,.99,.79,.51,1,.93,.76,1,1,.83,1,.97,.71,.84,.67,.34,1.25,1,.72],3))
 floret.setIndex([0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6])
 const petals=new T.InstancedMesh(floret,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}),28)
 petals.instanceMatrix.setUsage(T.DynamicDrawUsage)
 petals.frustumCulled=false;petals.count=0;garden.add(petals)
 const shape=new T.Object3D(),golden=C(0xffbb58),pearl=C(0xffecac),tones=petalTones.map(C)
 for(let i=0;i<28;i++)petals.setColorAt(i,pearl)
 const temp=V(),way=V(),top=V(1.722,3.621,.292),color=new T.Color()
 let cursor=0
 function ember(p,col,level,w){
  if(level<.004||cursor>=xyz.count)return
  xyz.setXYZ(cursor,p.x,p.y,p.z)
  rgb.setXYZ(cursor,col.r*level,col.g*level,col.b*level)
  size.setX(cursor++,w)
 }
 function ignition(k,age){
  const origin=spots[k],destination=spots[k+1]||top
  for(let j=0;j<28;j++){
   const u=(age-.007*(j%7))/(1.14+(j%9)*.096)
   if(u<=0||u>=1)continue
   const angle=2.401*j+u*(1.61+.124*(j%5))
   const r=(.264+.481*sin(2.693*j)**2)*sqrt(u)+.192
   const a=sin(PI*u)
   const h=.116+u*(1.14+.68*cos(j)**2)-.831*u*u+.16*sin(angle)*a
   shape.position.copy(origin)
   shape.position.x+=r*cos(angle)
   shape.position.z+=r*sin(angle)
   shape.position.y+=h
   shape.rotation.set(3.219*j+7.16*u,angle+.74*u,u*5.457-j)
   shape.scale.setScalar((.023+.006*(j%4))*soft(0,.13,u)*(1-soft(.592,1,u)))
   shape.updateMatrix()
   petals.setMatrixAt(petals.count,shape.matrix)
   color.copy(j%3?tones[k]:pearl).lerp(pearl,.26).multiplyScalar(1.54)
   petals.setColorAt(petals.count++,color)
   ember(shape.position,color,.41*a,.089)
  }
  // A handful of sparks leave the bloom and lead the eye up the stairs.
  for(let j=0;j<26;j++){
   const u=(age-.19-j*.019)/1.285
   if(u<0||u>1)continue
   const v=soft(0,1,u),p=sin(PI*u)
   way.copy(origin).lerp(destination,v)
   way.y+=.497+.63*p-.191*v
   way.x+=.119*p*cos(j*.381+u*6.28);way.z+=.086*p*sin(j*.381+u*6.28)
   ember(way,j%4?golden:tones[k],(1.-j/28)*p*1.88,.168-j*.0031)
  }
  petals.instanceMatrix.needsUpdate=true
  petals.instanceColor.needsUpdate=true
 }
 function flight(state){
  const {t,lit,near,power,burst,age,final,catPos}=state
  height.value=cv.height
  petals.count=0;cursor=0
  for(const {glint,k} of gates){
   const pulse=lit>k?.72+.32*sin(t*3.87+k):0
   ember(glint,golden,pulse,.059)
  }
  for(let k=0;k<3;k++){
   const live=lit>k,request=near===k&&!live
   if(!live&&!request)continue
   const o=spots[k],q=request?clamp(power):0
   for(let j=0;j<(request?19:8);j++){
    const f=j*.6180339+t*.168,v=f-floor(f)
    const a=j*2.39+t*(request?1.79+1.61*q:.73)
    const d=(request?.252:.317)+.078*cos(6.28*v)-q*.101
    temp.set(o.x+d*sin(a),o.y-.056+.68*v,o.z+d*cos(a))
    const gain=sin(PI*v)**2*(request?.79+.793*q:.468+.647*final)
    ember(temp,j%3?golden:tones[k],gain,.053+.042*v)
   }
   if(!request)continue
   temp.set(o.x,o.y+.55+.019*(.5+.5*sin(3.97*t+k*1.48)),o.z)
   ember(temp,pearl,1.02+.57*q,.139)
   // A narrow spool of sparks leads from the hand towards the wick.
   if(catPos&&q>.022){
    const l=catPos.distanceTo(o)
    for(let j=0;j<14;j++){
     const a=t*.794+.0347*j,u=a-floor(a)
     way.copy(catPos).lerp(o,u)
     way.y+=.337*(1.-u)+.039*sin(PI*u)
     way.z+=.091*sin(PI*u)*sin(8.84*u+t)
     ember(way,pearl,q*sin(PI*u)*soft(.23,.56,l)*.93,.053)
    }
   }
  }
  if(burst>=0&&burst<3&&age<2.116&&age>=0)ignition(burst,age)
  petals.visible=petals.count>0
  swarm.setDrawRange(0,cursor);winks.visible=cursor>0
  if(cursor>0)xyz.needsUpdate=rgb.needsUpdate=size.needsUpdate=true
 }
 function update(dt,state){
  flight(state)
  garden.visible=true
  const {t,night,lit,near,power,burst,age,final,catPos}=state
  for(let i=0;i<3;i++){
   const {paperMat,halo,hint}=lamps[i],active=lit>i,target=near===i&&!active
   const q=target?clamp(power):0
   const pulse=burst===i&&age>=0?exp(-4.27*age):0
   const beat=.5+.5*sin(3.97*t+i*1.48)
   const burn=active?.931+.046*sin(t*5.871+i)+.023*sin(t*12.764-i*.31):target?.099+.061*beat+.465*q:0
   const flame=burn+1.07*pulse
   gain.setComponent(i,flame*(.61+night*.39))
   const blank=.56-.451*night
   paperMat.color.setRGB(blank*.84+1.69*flame,blank*.963+.916*flame,blank*1.319+.412*flame)
   halo.material.opacity=(.108+.139*night)*flame
   hint.material.opacity=(target?.53+.39*beat+.49*q:0)+pulse*.51
   hint.visible=hint.material.opacity>.002
   halo.visible=halo.material.opacity>.002
   hint.position.y=spots[i].y+.55+.019*beat
  }
  for(const {bells,at,index,angle,seed} of chimes){
   const sway=.069*sin(t*3.046+seed)+.036*sin(t*5.27+angle)
   shape.position.copy(at);shape.scale.setScalar(1)
   shape.rotation.set(sway*sin(angle),0,sway*cos(angle))
   shape.updateMatrix();bells.setMatrixAt(index,shape.matrix)
   if(index===3)bells.instanceMatrix.needsUpdate=true
  }
 }
 return {spots,update,hide(){garden.visible=false}}
}
