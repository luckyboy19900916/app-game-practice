// Curled groundcover, azaleas, ferns, lilies and reed islands are laid in
// soil coordinates. All blades share the same coarse gust and local curl.
function understory(){
 const {edge,ground,path}=env,r=rng(412713),grab=x=>x[floor(x.length*r())]
 const tuft=new Shapes(),bush=new Shapes(),reed=new Shapes(),flowers=new Shapes(),water=new Shapes()
 const reedBase=[0x507743,0x46581e,0x60854c,0x44754c,0x96a151],leafBase=[0x466924,0x255744,0x467537,0x405e1c,0x235341,0x4b7945]
 const untouch=(x,z)=>{
  if(edge(x,z)>1.03)return true
  if(hypot(x-.55,z+1)<1.92||hypot(x+3.47,(z-2.48)*1.29)<.964)return true
  const ref=path(clamp((z-.32)/3.24))
  if(z>-.15&&hypot(x-ref.x,z-ref.z)<.535)return true
  if(z>3.35&&abs(x-2.14)<.94)return true
  return false
 }
 const hue=c=>C(c).multiplyScalar(.78+.45*r())
 const n1=V(),n2=V()
 function blade(batch,base,d,w,h,size,c){
  if(abs(base.x-2.14)<1.033&&base.z>3.21&&base.z<5.627)return
  const axis=d.clone().cross(up).normalize()
  const tip=base.clone().addScaledVector(d,size).addScaledVector(up,h),mid=base.clone().lerp(tip,.54).addScaledVector(up,size*.52)
  const a=mid.clone().addScaledVector(axis,w),b=mid.clone().addScaledVector(axis,-w)
  const normal=up.clone().addScaledVector(d,-.47).normalize()
  batch.tri(base,a,b,c.clone().multiplyScalar(.728),normal)
  batch.tri(b,a,tip,c,normal)
 }
 function foliage(b,p,d,n,w,l,tint,leafUp=.6){
  const tip=p.clone().addScaledVector(d,l),mid=p.clone().lerp(tip,.43).addScaledVector(up,.081*l)
  const u=mid.clone().addScaledVector(n,w),v=mid.clone().addScaledVector(n,-w)
  const nn=up.clone().multiplyScalar(leafUp).addScaledVector(d,.57).normalize()
  mid.y+=w*.64
  b.tri(p,u,mid,tint.clone().multiplyScalar(.68),nn);b.tri(p,mid,v,tint.clone().multiplyScalar(.86),nn)
  b.tri(u,tip,mid,tint.clone().multiplyScalar(.927),nn)
  b.tri(mid,tip,v,tint.clone().multiplyScalar(1.06),nn)
 }
 function flower(center,c,radius,count,az){
  const axis=V(.51*sin(az),.75,.45+.26*cos(az)).normalize()
  let x=axis.clone().cross(east).normalize(),z=axis.clone().cross(x)
  for(let i=0;i<count;i++){
   let a=TAU*i/count+az
   const v=x.clone().multiplyScalar(cos(a)).addScaledVector(z,sin(a))
   const tangent=v.clone().cross(axis).multiplyScalar(radius*.301)
   const tip=center.clone().addScaledVector(v,radius).addScaledVector(axis,radius*(.25+r()*.31))
   const mid=center.clone().lerp(tip,.685)
   const left=mid.clone().add(tangent),right=mid.clone().sub(tangent)
   const tint=c.clone().lerp(C(0xffedde),r()*.37)
   flowers.tri(center,left,right,tint.clone().multiplyScalar(.77),axis)
   flowers.tri(left,tip,right,tint,axis)
  }
  const o=center.clone().addScaledVector(axis,radius*.125)
  flowers.tri(o.clone().addScaledVector(x,radius*.3),o.clone().addScaledVector(x,-radius*.26).addScaledVector(z,radius*.24),o.clone().addScaledVector(z,-radius*.27),C(0xffbb46),axis)
 }
 for(let j=0;j<7250;j++){
   const x=r()*14.25-7.125,z=r()*9.5-4.75
   if(untouch(x,z)||z< -2.62&&r()<.83)continue
   const h=ground(x,z)-.056,p=V(x,h,z)
   const k=.58+.27*sin(3*x+z*.7)+.35*sin(3.78*z-2*x)+.131*sin(9*x-z*4.3)
   if(h<-.03||k<.12&&r()>.32)continue
   const l=(.1+r()*.23)*(.52+.71*k)*(.79+.5*soft(-1.,2.3,z))
   let c=hue(grab(reedBase))
   for(let a=0;a<7;a++){
    let d=radial(1,TAU*r())
    blade(tuft,p.clone().addScaledVector(d,r()*.093),d,.006+.019*r(),(.49+.8*r())*l,.021+r()*.41,c)
   }
 }
 const thickets=[[-4.45,1.52,.72],[-2.32,.22,1.1],[-3.61,-.68,.92],[-1.38,2.21,1.02],[-.23,1.76,.85],[.73,1.72,.64],[1.49,1.35,.76],[4.32,.43,1.06],[4.14,2.15,.62],[5.22,1.43,.43],[-5.26,2.44,.46],[2.86,-1.87,1.05],[.06,3.49,.48],[-2.58,3.41,.51],[-4.99,-1.85,.81]]
 for(let [xo,zo,s] of thickets){
   const h=ground(xo,zo),rootP=V(xo,h-.131,zo)
   for(let a=0;a<13;a++){
    const angle=a*2.39
    let hue=C(grab(leafBase)),l=s*(.37+.37*r())
    const tip=rootP.clone().add(radial(l,angle,.255+s*(.37+.48*r())))
    if(untouch(tip.x,tip.z)&&r()>.48)continue
    const elbow=rootP.clone().lerp(tip,.53);elbow.x+=.115*cos(angle+1.)
    bush.bar(rootP,elbow,.017*s+.005,0x584128,4)
    bush.bar(elbow,tip,.012*s+.002,0x534829,4)
    const pop=sin(xo*2+zo*.44)>.65
    for(let j=0;j<16;j++){
      const az=j*2.4+angle
      const d=radial(1,az,.055+r()*.55).normalize(),right=d.clone().cross(up).normalize()
      let base=tip.clone().lerp(elbow,r()*.916)
      let L=(.095+.234*r())*(.54+.52*s)
      let end=base.clone().addScaledVector(d,L*.78)
      bush.tri(base,end,end.clone().addScaledVector(up,.019),0x47633e)
      for(let k=-1;k<2;k++){
        const v=d.clone().applyAxisAngle(up,k*.76)
        let green=hue.clone().lerp(C(0xadc542),r()*.139).multiplyScalar(.385+.59*clamp((end.y-h)/s)+.184*r())
        foliage(bush,end.clone().addScaledVector(d,-.045),v,v.clone().cross(up),L*.21,L*.652,green)
      }
      if(pop&&j%9===0&&r()>.3)flower(end.clone().addScaledVector(up,.092),C(grab([0xcd5380,0xf2819a,0xffb1a2])),.069,5,angle)
    }
   }
 }
 for(let j=0;j<133;j++){
   const x=r()*12.-6,z=r()*5.9-1.56;if(untouch(x,z))continue
   const accent=sin(x*2.32+1.816*z),hue=C(grab(accent>0?[0xffc042,0xeee9b7,0xfaffef,0xfef5f6]:[0xf390b1,0xb68ad2,0x9695ed]))
   for(let k=0;k<9;k++){
    const p=V(x+r()*.65-.325,0,z+r()*.34-.17)
    if(untouch(p.x,p.z))continue
    p.y=ground(p.x,p.z)-.017
    if(p.y<-.05)continue
    let d=radial(1,r()*TAU),len=.14+r()*.416
    let head=p.clone().addScaledVector(d,len*.35).addScaledVector(up,len)
    for(let side of [-1.,1.]){
      let sideV=d.clone().applyAxisAngle(up,1.58*side)
      let base=p.clone().lerp(head,.36)
      blade(tuft,base,sideV,.022,len*.17,len*.28,C(grab(leafBase)))
    }
    reed.tri(p.clone().addScaledVector(d,.0087),p.clone().addScaledVector(d,-.0087),head,0x285532)
    reed.tri(p.clone().addScaledVector(east,.007),p.clone().addScaledVector(east,-.007),head,0x3d6338)
    flower(head,hue,.032+r()*.061,accent<0?5:7,r()*6.28)
   }
 }
 // Horizontal branches of maidenhair fern hug the vertical faces.
 for(let j=0;j<117;j++){
   const x=r()*8.7-4.87,z=r()*3.91+.04
   if(untouch(x,z))continue
   const p=V(x,ground(x,z)-.018,z)
   for(let j=0;j<5;j++){
    const angle=r()*TAU,d=radial(1,angle),right=d.clone().cross(up)
    const h=.17+r()*.35,c=hue(grab(leafBase))
    let prev=p
    for(let i=1;i<9;i++){
      let u=i/8,pt=p.clone().addScaledVector(d,u*h).addScaledVector(up,h*(.87*u+.47*sin(u*PI)))
      bush.tri(prev.clone().addScaledVector(right,.009),prev.clone().addScaledVector(right,-.009),pt,c)
      for(let b of [-1,1]){
        const l=sin(.21+2.85*u)*h*.309
        const tip=pt.clone().addScaledVector(right,l*b).addScaledVector(d,l*.64)
        bush.tri(prev,pt,tip,c,up)
      }
      prev=pt
    }
   }
 }
 for(let i=0;i<97;i++){
  const angle=r()*TAU
  if(abs(angle-1.17)<.125)continue
  const rad=env.radius(angle)*(1.016+r()*.124)
  const p=V(6.82*rad*cos(angle),.013+r()*.009,4.65*rad*sin(angle))
  if(i%3!==1){
   for(let j=0;j<6;j++){
    const base=p.clone().add(radial(r()*.23,TAU*r(),.004*r()))
    const a=.061+.154*r(),c=hue(grab([0x40783e,0x559345,0x7a9b44,0x36623d]))
    const scale=TAU*r()
    for(let k=0;k<15;k++){
     let next=k+1,alpha=.37
     let pt=base.clone().add(radial(a,scale+k*(TAU-alpha)/15.,.01*sin(k*5)))
     let q=base.clone().add(radial(a,scale+next*(TAU-alpha)/15.,.01*sin(next*5)))
     water.tri(base,q,pt,c,up)
    }
    if(j===0&&i%4===0)flower(base.clone().addScaledVector(up,.068),C(0xffbcd3),.128,8,i*.97)
   }
  }else{
   for(let j=0;j<24;j++){
    const d=radial(1,TAU*r()),base=p.clone().addScaledVector(d,.19*r())
    blade(water,base,d,.025,.18+r()*.461,.061+r()*.17,hue(0x6d873e))
   }
  }
 }
 const vtime={value:0},gust={value:.2}
 function leafMat(n){
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{when:vtime,w:gust})
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normal*faceDirection;')
    s.vertexShader='uniform float when,w;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     float psi=sin(position.x*2.71+position.z*2.17-when*2.43);
     float eta=sin(position.z*5.73-position.x*2.79-when*3.912);
     transformed+=vec3(psi+.29*eta,.17*eta,.38*psi)*(.0064+w*.021)*${n.toFixed(2)};`)
  }
  mat.customProgramCacheKey=()=>'petal'+n
  return mat
 }
 tuft.done(root,leafMat(.86),false)
 bush.done(root,leafMat(.43))
 reed.done(root,leafMat(1.121),false)
 flowers.done(root,leafMat(1.121),false)
 water.done(root,leafMat(.39),false)
 return {update(t,n,wind){vtime.value=t;gust.value=wind}}
}
