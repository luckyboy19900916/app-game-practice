/* Nishikigoi. Each horizontal station has its own lateral phase. The
   travelling bend continues through the two lobes of the caudal fin. */
function brocade(family=0){
 const pivot=branch(scene),rig=branch(pivot),base=new Shapes()
 const red=C([0xf24510,0xd47c15,0x243f52][family]),milk=C(0xffefcf),gold=C(0xffab24)
 function suit(p,q,phi){
   let saddle=sin(19*p.z+.68*sin(7*phi)+4*p.x)+.59*cos(10*p.z+phi*3+.4)+p.y*2.3
   let band=soft(.22,.28,saddle)
   if(p.z>.32)band=soft(.146,.065,hypot(p.x,(p.z-.45)*.88))
   let col=milk.clone().lerp(red,band)
   if(p.z<-.475)col.lerp(gold,.42)
   const row=round(phi*3.82),x=(((p.z+.93)*18+.5*(row%2))%1)-.5
   if(q>.24&&q<.8&&p.y>-.071){
     const a=phi*3.82-row
     col.multiplyScalar(.92+.145*(.5+.5*cos(6.28*(x-.7*a*a))))
     if(abs(x-.57*a*a+.42)<.075)col.lerp(gold,.29)
   }
   return col
 }
 const N=116,M=64
 for(let j=0;j<=N;j++){
   const u=j/N,z=.56-u*1.21
   const w=.187*pow(sin(PI*pow(u,.71)),.57)+.049*soft(.75,1,u)
   const dz=min(.9999,u+.004),w2=.187*pow(max(0,sin(PI*pow(dz,.71))),.57)+.049*soft(.75,1,dz)
   for(let i=0;i<=M;i++){
    const a=TAU*i/M,p=V(w*cos(a),w*sin(a)*1.021+.018*sin(u*PI),z)
    const k=base.pt(p,suit(p,u,a),V(cos(a),sin(a),u>.99?-.29:(w2-w)/.00484).normalize())
    if(i&&j)base.ix.push(k-M-2,k,k-M-1,k-M-2,k-1,k)
   }
 }
 for(const s of [-1,1]){
   base.egg(V(s*.132,.078,.373),V(.051,.05,.055),0xe28c23)
   base.egg(V(s*.149,.087,.389),V(.038,.041,.043),0x251815)
   base.egg(V(s*.16,.112,.411),V(.012,.012,.012),0xfffbea)
   base.bend([V(s*.045,-.015,.526),V(s*.116,-.007,.554),V(s*.166,-.036,.513),V(s*.193,-.081,.458)],.006,0xffd087,10,4)
   base.bend([V(s*.165,.044,.249),V(s*.178,.019,.222),V(s*.171,-.047,.247),V(s*.109,-.097,.268)],.008,0xd16841,10,4)
 }
 base.bend([V(-.056,-.002,.541),V(0,-.014,.557),V(.056,-.002,.541)],.011,0xe38e73,7,5)
 // Curved membranes sampled along fin rays, pale margins, a rib every fourth strip.
 function silk(area,shade){
  for(let i=0;i<=24;i++){
   const x=i/24
   for(let j=0;j<=14;j++){
    const y=j/14,p=area(x,y),n=area(x+.001,y).sub(p).cross(area(x,y+.001).sub(p)).normalize()
    const tint=shade.clone().lerp(milk,soft(.59,1,y)*.87).multiplyScalar((i%4?1:.73)+.33*y)
    const k=base.pt(p,tint,n)
    if(i&&j)base.ix.push(k-16,k-1,k,k-16,k,k-15)
   }
  }
 }
 for(const s of [-1,1]){
   silk((x,y)=>V((.147+y*(.207+.087*sin(PI*x)-.163*x*x))*s,-.013+.104*y+.039*sin(x*3.14)*y,.283-x*.201-y*(.094+.211*x)),red)
   silk((x,y)=>V(s*(.118+.149*y*(1-x*.66)),.007+y*.061,-.148-.11*x-y*(.137+.103*x)),gold)
   silk((x,y)=>V(.056*y*y*sin(PI*x),s*(x*.041+y*(.008+x*.247)), -.578-x*.023-y*(.255+.13*x+.026*sin(PI*x))),red)
 }
 silk((x,y)=>V(.016*y*sin(TAU*x),.14+.035*cos(PI*x)+(.087+.046*cos(PI*x))*sin(PI*x)*y,.17-.615*x-.056*y),gold)
 const coat=new T.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.11,side:T.DoubleSide,emissive:0x7c2903,emissiveIntensity:.14})
 let fish=base.done(rig,coat,false),geo=fish.geometry,vert=geo.attributes.position
 const raw=vert.array.slice(),norm=geo.attributes.normal,nn=norm.array.slice(),weights=[]
 // Cache midline stations rather than rebuilding the mesh each frame.
 for(let i=0;i<raw.length;i+=3){
  let z=raw[i+2],v=clamp((.32-z)/1.38)
  weights.push([v*v*.329,cos(z*5.9),sin(z*5.9),z])
 }
 const halo=aura(pivot,V(0,.026,0),1.66,0xff740d,.12)
 const shadow=fadeShadow(scene,V(),1.1,2.19,.54)
 function pose(position,yaw,pitch,bank,phase,speed,night,scale){
  pivot.position.copy(position);pivot.rotation.set(-pitch,yaw,bank,'YXZ');pivot.scale.setScalar(scale)
  const c=cos(phase),s=sin(phase)
  for(let i=0;i<weights.length;i++){
   const [am,a,b,z]=weights[i],swing=(a*s+b*c),j=i*3
   const v=(.5+.55*speed)*am
   vert.array[j]=raw[j]+swing*v
   vert.array[j+2]=z+v*(.48*swing*swing+.24*(a*c-b*s))*soft(.08,.45,-z)
   norm.array[j+2]=nn[j+2]-nn[j]*v*(5.9*(a*c-b*s)-2*swing)
  }
  vert.needsUpdate=norm.needsUpdate=true
  halo.material.opacity=night*.235;coat.emissiveIntensity=.184+.46*night
  shadow.position.set(position.x,.012,position.z);shadow.rotation.set(-PI*.5,yaw,0,'YXZ');shadow.scale.setScalar(scale)
  shadow.material.opacity=.66/(1+position.y)
 }
 return {pose,pivot,shadow}
}
