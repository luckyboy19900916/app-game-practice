// A procession of light: paper lotus buoys, a floating crescent and silk fish lanterns.
// Ring and fish positions come from the same current as the input checks.
function lightsOnWater(parent,course){
 const hot=C(0xffcd6a).multiplyScalar(2.35),warm=C(0xff972c).multiplyScalar(1.68)
 const blue=C(0x6ee8ec).multiplyScalar(1.39),rose=C(0xff8757).multiplyScalar(1.63)
 const pearl=C(0xfffadc).multiplyScalar(2.35),indigo=C(0x378e9c)
 const pattern=new Shapes(),metal=new Shapes(),flower=new Shapes(),lamp=new Shapes(),heart=new Shapes(),fin=new Shapes()
 const ring=(a,r=1.292,z=0)=>V(sin(a)*r,.534+cos(a)*r,z)
 const cord=(a,b,r,size,color)=>{
   const pts=Array.from({length:23},(_,j)=>ring(lerp(a,b,j/22),r))
   pattern.bend(pts,size,color,54,6)
 }
 cord(-2.012,2.012,1.292,.019,hot)
 cord(-1.884,1.884,1.352,.007,rose)
 for(let s of [-1,1]){
   const p=V(s*1.202,.048,0)
   metal.egg(p,V(.308,.058,.28),0x2c7168)
   for(let j=0;j<12;j++){
     let a=j*TAU/12
     const q=radial(.132,a,.114).add(p)
     flower.egg(q,V(.069,.161,.042),j%2?rose:warm,[0,PI/2-a,-.781,'YXZ'],7)
   }
   flower.egg(p.clone().add(V(0,.136,0)),V(.13,.201,.126),pearl)
   for(let j=0;j<12;j++){
      const a=(.216+j*.133)*s
      let o=ring(a,1.406)
      pattern.egg(o,V(.029,.047,.022),j%3?warm:pearl,[0,0,-a],7)
      if(j%3===0){
        const pts=[ring(a-.115,1.349),ring(a,1.502),ring(a+.115,1.349)]
        pattern.bend(pts,.008,hot,9,4)
      }
   }
   for(let j=0;j<3;j++){
     const a=s*(.61+.143*j)
     let top=ring(a),p=top.clone().add(V(0,-.226-.093*(j%2),0))
     pattern.bar(top,p,.005,hot,4)
     pattern.egg(p,V(.032,.061,.032),blue)
     pattern.bar(p,p.clone().add(V(0,-.077,0)),.007,warm,4)
   }
 }
 for(let k=0;k<8;k++){
   const a=TAU*k/8
   pattern.egg(V(.09*sin(a),1.881+.09*cos(a),0),V(.045,.085,.039),k%2?warm:hot,[0,0,-a],8)
 }
 pattern.egg(V(0,1.881,.052),V(.07,.07,.042),pearl)
 // Fish are lit from inside, with dark paper ribs and hand-shaped twin tails.
 const bodyColor=C(0xf62f13).multiplyScalar(1.38)
 lamp.egg(V(0,0,0),V(.297,.192,.145),p=>p.y<-.28?hot:p.x<-.68?rose:warm,null,24)
 for(let i=-4;i<=4;i++){
   let x=.059*i,f=sqrt(1-(x/.298)**2)
   let curve=Array.from({length:17},(_,k)=>V(x,.194*f*sin(k*PI/8),.149*f*cos(k*PI/8)))
   lamp.bend(curve,.005,i%2?bodyColor:0xb94616,22,4)
 }
 for(let s of [-1,1]){
   let q=V(.148,.039,.131*s)
   lamp.egg(q,V(.045,.046,.015),pearl)
   lamp.egg(q.clone().add(V(.008,0,.013*s)),V(.029,.028,.014),0x302733)
   lamp.egg(q.clone().add(V(.017,.01,.023*s)),V(.01,.01,.009),hot,null,6)
   lamp.egg(V(-.07,-.06,s*.136),V(.147,.054,.05),rose,[0,s*.49,.22])
   const start=V(.009,0,0),tip=V(-.221,.173*s,0)
   for(let j=0;j<11;j++){
      const edge=u=>V(-.061-.151*sin(PI*u*.58),s*(.056+.036*sin(PI*u)+.12*u),.044*sin(PI*u))
      fin.tri(start,edge(j/11),edge((j+1)/11),j%3?rose:warm)
   }
   fin.egg(V(-.122,.073*s,0),V(.163,.052,.037),bodyColor,[0,0,-.73*s],10)
   fin.bar(start,tip,.009,hot,5)
 }
 lamp.egg(V(-.074,.17,0),V(.173,.043,.02),bodyColor,[0,0,.18])
 lamp.bar(V(0,-.168,0),V(0,-.278,0),.009,bodyColor)
 lamp.egg(V(0,-.299,0),V(.022,.061,.019),hot)
 heart.egg(V(),V(.028,.028,.028),hot,null,6)
 const stock=branch(parent);stock.visible=false
 const model=(sh,mat=luminous)=>sh.done(stock,mat,false)
 const archProto=model(pattern),fishProto=model(lamp),tailProto=model(fin),padProto=model(metal,rough),starProto=model(heart),blossom=model(flower)
 const clone=(g,m)=>{let x=m.clone();g.add(x);return x}
 let slots=course.stations.map((s,i)=>{
   const arch=branch(parent),rim=branch(arch)
   const ribbon=clone(rim,archProto)
   ribbon.material=luminous.clone()
   const lily=clone(arch,blossom);lily.material=ribbon.material
   clone(arch,padProto)
   const koi=branch(parent),body=clone(koi,fishProto),tail=clone(koi,tailProto)
   body.material=tail.material=luminous.clone()
   tail.position.x=-.243
   const halo=aura(koi,V(),1.757,0xff9625,.53)
   let sparks=branch(parent)
   const lights=[-1,1].map(n=>aura(arch,V(1.202*n,.218,.018),1.24,0xffa234,.56))
   return {arch,rim,ribbon,koi,body,tail,halo,sparks,lights}
 })
 const wheel=branch(parent),lightRing=new Shapes()
 for(let j=0;j<112;j++){
   let t=TAU*j/112
   const rear=j%14===0
   let a=radial(1.478,t,.046),b=radial(1.478,t+.035,.046)
   lightRing.bar(a,b,.012,blue,4)
   if(rear)lightRing.egg(a,V(.033,.024,.033),pearl,null,6)
 }
 let guide=lightRing.done(wheel,luminous.clone(),false)
 const glow=aura(wheel,V(0,.03,0),3.26,0x6ad6ef,.16)
 let haloAt=-1,spray=branch(parent),jets=[]
 for(let j=0;j<49;j++){
   const n=clone(spray,starProto)
   n.scale.setScalar(.41+.69*(j%8)/7)
   jets.push(n)
 }
 function fire(x,z){
   haloAt=clock
   spray.position.set(x,.441,z)
 }
 // Small lanterns lead the eye through the pass, including after a miss.
 const path=branch(parent),beads=[]
 const beadProto=new Shapes()
 for(let s of [-1,1])beadProto.bar(V(.066*s,.063,.055),V(0,.063,-.037),.012,blue,4)
 const bead=model(beadProto)
 for(let j=0;j<13;j++){
   let b=clone(path,bead)
   b.material=luminous.clone()
   beads.push(b)
 }
 function update(t,state){
   const {marks,n,at,elapsed,lane,s,vx,finish}=state,dt=t-haloAt
   spray.visible=haloAt>=0&&dt<1.52
   if(spray.visible)for(let j=0;j<jets.length;j++){
     const v=jets[j],a=j*2.4,r=(.36+(j*173%29)*.044)*dt
     v.position.set(r*sin(a),dt*(1.31+(j*57%11)*.311-2.77*dt),r*cos(a))
     v.visible=v.position.y>-.39
     v.scale.setScalar((1-soft(.58,1.49,dt))*(.72+.41*cos(11*t+j)))
   }
   wheel.visible=n<8&&!finish&&!state.ready&&!state.paused
   wheel.position.copy(at)
   const near=state.can
   guide.material.color.copy(near?C(0xffe098):C(0x87cfff)).multiplyScalar(near?2.26:.37)
   glow.material.opacity=near?.39:.085;glow.material.color.set(near?0xffb341:0xa4c9ff)
   wheel.rotation.y=t*.57
   let trailing=0
   for(let i=0;i<8;i++){
     const q=slots[i],station=course.stations[i],error=station-s,mark=marks[i]
     const target=course.gate(i,elapsed)
     const a=target.a
     q.arch.position.copy(target.pos);q.arch.rotation.y=a-PI/2
     q.arch.visible=error>-1.42&&error<26.7&&!finish
     let color=i===n?(near?C(0xfff9de):C(0xffe0ab)):C(0x66bada)
     let weight=mark>0?.45:i===n?1.23:.51
     q.ribbon.material.color.copy(color).multiplyScalar(weight*(.96+.071*cos(4*t)))
     q.arch.scale.y=1+.013*sin(t*3.6+i)
     q.rim.position.y=.015*sin(2.6*t+i)
     for(let s of q.lights)s.material.opacity=.41*weight
     q.koi.visible=q.arch.visible||mark>0
     if(!q.koi.visible)continue
     let rot=a+.17*sin(i+t*2.21)
     let sc=i===n?1.15:.93
     q.koi.position.copy(target.pos);q.koi.position.y=.622+.078*cos(t*2.78+i)
     q.tail.rotation.y=.59*sin(t*6.42+i)
     q.koi.rotation.z=.083*cos(t*2.41+i)
     if(mark>0){
       const prev=state.events[i],ago=elapsed-prev.t
       const k=soft(0,1.23,ago)
       const seat=trailing++
       const follow=course.place(s-(2.22+.372*seat),lane+(-1)**seat*(1.32+.19*seat+.13*cos(t+seat)))
       follow.y=.74+.193*seat+.13*sin(3*t+i*1.4)
       if(finish){
         let alpha=seat*TAU/state.count+.7*t
         follow.copy(at).add(radial(2.19,alpha,1.34+.51*cos(t+seat)))
       }
       q.koi.position.lerp(follow,k)
       q.koi.position.y+=1.89*sin(PI*k)
       rot=course.angle(s)+.12*sin(3*t+seat)+k*PI*2
       sc=lerp(1.17,.65,k)
     }
     q.koi.rotation.y=rot
     q.koi.scale.setScalar(sc)
     q.body.material.color.setScalar(i===n?1.21:mark>0?.93:.64)
     q.halo.material.opacity=mark>0?.38:i===n?.73:.29
   }
   path.visible=n<8
   if(path.visible){
     let target=course.gate(n,elapsed)
     for(let j=0;j<beads.length;j++){
       let b=beads[j],u=(j+(t*1.82)%1)/beads.length
       const ds=course.stations[n]-s
       b.visible=ds>1.67&&u*ds<ds-.7&&u*ds>1.37
       if(!b.visible)continue
       b.position.copy(course.place(s+ds*u,lerp(lane,target.lane,u)))
       b.rotation.y=course.angle(s+ds*u)-PI/2-atan2(target.lane-lane,max(.6,ds))
       b.material.color.setScalar(.36+.58*u)
     }
   }
 }
 return {update,fire}
}
