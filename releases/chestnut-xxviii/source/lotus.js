function floatingFlowers(){
 const buds=[],rnd=rng(7481)
 const positions=[V(-.27,.049,6.26),V(-4.37,.049,4.88),V(4.47,.049,5.22)]
 const goals=[.683,.872,1.046],pads=new Shapes()
 function leaf(center,size,a){
   for(let i=0;i<36;i++){
     let p=i/36*5.71+a,q=(i+1)/36*5.71+a
     function tip(t,f=1){
       const k=size*f*(.9+.072*sin(7*t)+.017*cos(17*t))
       return radial(k,t,f*f*.038+.018*sin(3*t)*f).add(center)
     }
     let c=C(0x277562).lerp(C(0x7cb038),.27+.15*sin(p)+rnd()*.1)
     pads.tri(center,tip(q),tip(p),c,up)
     if(i%4===0)pads.bar(center,tip(p,.91),.0045,0x99bb59,4)
   }
 }
 for(const [i,p] of positions.entries()){
   const o=branch(scene,p),bloom=branch(o),lan=branch(o),s=new Shapes()
   leaf(p.clone().add(V(.094,0,-.12)),.58,i*3+.7)
   leaf(p.clone().add(V(-.53,-.012,-.29)),.351,.35)
   leaf(p.clone().add(V(.52,-.019,-.34)),.296,1.48)
   for(let j=0;j<3;j++){
    const m=10-j*2
    for(let k=0;k<m;k++){
     let a=k*TAU/m+j*.355
     function curl(t,u){
      const w=pow(max(0,sin(PI*t)),.66)*(.131-.011*j)
      const l=(.44-.107*j)*t
      const y=.034+.044*j+t*t*(.18+.078*j)+u*u*w*.44
      return V(l,y,w*u).applyAxisAngle(up,a)
     }
     for(let f=0;f<11;f++)for(let h=0;h<6;h++){
      const v=f/11,w=(f+1)/11,u=h/3-1,z=(h+1)/3-1
      let c=C(0xf98746).lerp(C(0xfff9da),soft(.0,.55,w)).lerp(C(0xf15986),soft(.59,1,w)*(.74+.22*cos(k)))
      s.quad(curl(v,u),curl(v,z),curl(w,z),curl(w,u),c)
     }
    }
   }
   s.egg(V(0,.18,0),V(.092,.115,.092),0xffc33c)
   const petals=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.59,vertexColors:true,emissive:0xff5e19})
   s.done(bloom,petals,false)
   s.egg(V(0,.377,0),V(.059,.121,.059),C(0xffba28).multiplyScalar(3.1))
   s.egg(V(.009,.455,0),V(.034,.113,.037),C(0xffffae).multiplyScalar(3),[0,0,-.23])
   s.done(lan,luminous,false)
   const halo=aura(o,V(0,.34,.08),2.15,0xff7417,.52)
   const light=new T.PointLight(0xff9c41,0,2.22,1.7);o.add(light);light.position.set(0,.57,0)
   buds.push({o,bloom,lan,halo,light,petals})
 }
 for(const [x,z,r] of [[-5.9,4.36,.34],[-5.76,3.87,.41],[-6.3,4,.29],[5.55,3.58,.42],[5.17,3.97,.23],[-2.81,4.53,.35],[-3.05,4.88,.16],[6.86,2.31,.27]])leaf(V(x,.038,z),r,rnd()*TAU)
 pads.done(scene,rough,false)
 const marker=branch(scene),sym=branch(marker)
 const rings=[.75,.81].map((r,i)=>{
   const n=mesh(marker,new T.RingGeometry(r,r+(i?.008:.018),84),new T.MeshBasicMaterial({color:0xffdb81,side:T.DoubleSide,transparent:true,opacity:.82,depthWrite:false}),false)
   n.rotation.x=-PI/2;return n
 })
 const spark=new Shapes()
 for(let i=0;i<4;i++){
  let a=TAU*i/4,b=TAU*(i+.5)/4
  spark.quad(V(),V(.117*cos(a),.185*sin(a),0),V(.049*cos(b),.06*sin(b),0),V(.117*cos(a+PI/2),.185*sin(a+PI/2),0),C(0xffd659).multiplyScalar(2.45))
 }
 spark.done(sym,luminous,false)
 const mist=aura(sym,V(),1.16,0xffbf31,.62)
 const motes=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial(),250)
 motes.frustumCulled=false;scene.add(motes)
 const bits=[],step=new T.Object3D()
 function burst(p,t,lit=false,power=1){
  for(let i=0;i<(lit?78:40);i++){
   const a=rnd()*TAU,r=(.37+rnd()*1.37)*power
   bits.push({p:p.clone(),v:radial(r,a,(1.2+rnd()*2.07)*power),t:t+rnd()*.075,life:.5+rnd()*.57,spin:rnd()*6,diam:.01+rnd()*.021,lit,
     c:(lit?C(rnd()<.68?0xffb434:0xff7b42):C(rnd()<.5?0xb5e4fc:0x81cddc)).multiplyScalar(lit?1.95:.83)})
  }
  if(bits.length>250)bits.splice(0,bits.length-250)
 }
 function update(t,night,n,playing,gap,held,charge){
  for(const [i,b] of buds.entries()){
   let hot=Number(i<n),next=playing&&i===n
   b.bloom.rotation.y=.16*sin(.74*t+i)
   b.bloom.rotation.z=.042*sin(1.23*t+2*i)
   b.o.position.y=positions[i].y+.009*sin(t*2.1+i)
   b.lan.visible=!!hot;b.lan.scale.y=1+.062*sin(15*t+i)
   b.light.intensity=hot*(1.+night*.67)*(.92+.08*cos(8.7*t+i))+(next?.45:0)
   b.halo.material.opacity=hot?.81+.042*sin(8.76*t):next?.34:0
   b.petals.emissiveIntensity=hot?.72:next?.13+.087*night:.061*night
   b.bloom.scale.setScalar(1+.13*hot+.07*Number(next)*sin(2.67*t))
  }
  marker.visible=playing&&n<3
  if(marker.visible){
   marker.position.copy(positions[n])
   sym.position.set(0,goals[n]+.042*sin(4.64*t),0);sym.quaternion.copy(cam.quaternion)
   sym.scale.setScalar(1+.132*sin(3*t))
   for(let i=0;i<2;i++){
    const ring=rings[i];ring.material.color.set(gap<1.04?0xffd15f:0xfffbd9)
    ring.scale.setScalar(i?1+.24*((t*.86)%1):1)
    ring.material.opacity=i?(1-((t*.86)%1))*.84:.9
   }
   mist.material.opacity=(held?.65+charge*.26:.51)
  }
  let j=0
  for(let i=bits.length-1;i>=0;i--){
    const q=bits[i],u=t-q.t
    if(u<0)continue
    step.position.copy(q.p).addScaledVector(q.v,u)
    const v=q.lit?6.72:9.81
    step.position.y-=v*.5*u*u
    if(step.position.y<.001||u>=q.life){bits.splice(i,1);continue}
    step.rotation.set(q.spin+u*5.,u*13.71,q.spin)
    const s=q.diam*(1-soft(q.life*.5,q.life,u))
    step.scale.set(s,s*(q.lit?1.47:2.09),s*.67);step.updateMatrix();motes.setMatrixAt(j,step.matrix);motes.setColorAt(j++,q.c)
  }
  motes.count=j;motes.instanceMatrix.needsUpdate=true;if(motes.instanceColor)motes.instanceColor.needsUpdate=true
 }
 return {positions,goals,burst,update,clear(){bits.length=0}}
}
