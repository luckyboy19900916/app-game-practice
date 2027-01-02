/* A second bank of the lake. The viewer sees it from above on the way in,
   and passes the branches when circling the island. */
function nearWillows(){
 const r=rng(3041),wood=new Shapes(),sprigs=new Shapes(),leaves=new Shapes()
 const knot=V(-10.88,6.9,9.32)
 const fronds=[]
 const green=[0x376f54,0x5e8e55,0x436746,0x849858]
 function leaf(s,a,b,w,angle,color){
  const across=V(cos(angle),.05,sin(angle)),half=a.clone().lerp(b,.38)
  const left=half.clone().addScaledVector(across,w),right=half.clone().addScaledVector(across,-w)
  half.y+=w*.34
  s.tri(a,left,half,color);s.tri(left,b,half,color);s.tri(a,half,right,color);s.tri(half,b,right,color)
 }
 for(let side=0;side<2;side++){
   const base=knot.clone().add(V(-.5*side,side*.23,side*1.86))
   const end=V(-4.12-side*.35,10.48+.48*side,8.66+side*1.99)
   const arc=[base,base.clone().lerp(end,.38).add(V(0,1,-.76)),base.clone().lerp(end,.73).add(V(.1,.84,.62)),end]
   wood.bend(arc,.105,0x322827,14,6)
   for(let i=0;i<22;i++){
    let u=(i+.11)/22
    const head=new T.CatmullRomCurve3(arc).getPointAt(u)
    let len=.44+r()*1.49+(1-u)*2.67
    let q=head.clone(),dx=(r()-.36)*.61,dz=(r()-.5)*1.3
    for(let j=1;j<=14;j++){
     const v=j/14,pt=head.clone().add(V(v*dx+.078*sin(v*5.1+i*5)*v,-len*v,v*dz+.061*sin(i+v*3.9)))
     sprigs.bar(q,pt,.008,0x466434,4);q=pt
     const angle=r()*2.1+j*2.44
     const a=radial(.11+.13*r(),angle,-.13-r()*.32).add(q)
     leaf(leaves,q,a,.034+r()*.034,angle+PI*.5,green[floor(4*r())])
    }
   }
 }
 const top=branch(scene)
 wood.done(top,rough,false);sprigs.done(top,rough,false);leaves.done(top,rough,false)
 const bottom=branch(scene)
 for(let i=0;i<62;i++){
   const base=V(5.53+r()*4.6,-.16,9.07+1.62*r())
   let end=base.clone().add(V(r()-.65,.51+(base.x-4.9)*(.25+.65*r()),r()-.25))
   wood.bar(base,end,.025,0x474528,4)
   for(let j=0;j<13;j++){
    let a=base.clone().lerp(end,.42+.58*j/13),theta=j*2.39+i
    const b=radial(.407+r()*.29,theta,.223+r()*.324).add(a)
    leaf(leaves,a,b,.104,theta+PI*.5,green[floor(4*r())])
   }
 }
 wood.done(bottom,rough,false);leaves.done(bottom,rough,false)
 return {update(t,night,wind){
  top.rotation.y=.014*sin(t*1.51)*wind
  bottom.rotation.z=.004*sin(t*2)
  // The near bank should never obstruct a view of the playable area.
  const near=phase==='roam'||phase==='ferry'?0:soft(16.1,20.3,cam.position.z)*(1-soft(3.63,6.36,abs(cam.position.x)))*soft(1.345,1.49,cam.aspect)
  top.visible=bottom.visible=near>.01
  top.position.set(.72-(1-near)*4.2,1.37-1.43*near,0)
  bottom.position.set((1-near)*3.6-.16,2.47*(near-1),0)
 }}
}
