// A shallow-draft rowing skiff. Local +X is starboard, -Z is the bow.
// Each strake is made from the same interpolated keel and shoulder sections.
function moonFerry(){
 const ship=branch(scene), hull=new Shapes(), varnish=new Shapes(),gild=new Shapes(),deck=new Shapes()
 const oars=[],lanterns=[],rnd=rng(890514)
 const ruby=0x952e21,paint=0x106765,deep=0x093e46,gold=0xf0b353,sand=0xe7b16e,wood=0x77381e
 const point=(s,h,u)=>{
   const f=abs(u),beam=(.478-.292*pow(f,2.42)-.134*pow(f,7.4))*(.794+.206*min(h*2,1))
   return V(s*beam,-.135+h*.392+(.227+.078*(-u))*pow(f,3.21),u*(1.184+.144*h))
 }
 for(const side of [-1,1]){
   const at=(h,u)=>point(side,h,u)
   const planks=[wood,0x82391d,0xc56b37,0xffdda0,0x157772,0x0e6363,0xf2bf65,0xac4220]
   for(let j=0;j<8;j++)for(let i=0;i<32;i++){
     const a=i/16-1,b=a+1/16
     let t=C(planks[j]).multiplyScalar(.84+rnd()*.26)
     hull.quad(at(j/8,a),at(j/8,b),at((j+1)/8,b),at((j+1)/8,a),t)
   }
   for(let h of [.51,.72,1]){
     const rib=Array.from({length:19},(_,k)=>at(h,k/9-1))
     varnish.bend(rib,h===1?.033:.011,h===1?0x793b1d:gold,36,7)
     if(h===1)gild.bend(rib.map(v=>v.clone().add(V(0,.032,0))),.011,sand,36,5)
   }
   for(let k=-6;k<=6;k++){
     const p=at(.65,k/7.8);p.x+=side*.006
     varnish.egg(p,V(.013,.023,.023),gold,null,6)
   }
   // The painted crest at each stem curves back in over the deck.
   for(const d of [-1,1]){
     const a=at(1,d),b=a.clone().add(V(0,.09,.07*d)),c=b.clone().add(V(0,.07,-.025*d))
     varnish.bend([a,b,c],.04,paint,9);gild.egg(c,V(.046,.05,.046),gold)
     varnish.bar(a,point(-side,1,d),.032,wood)
   }
   for(let z of [-.8,.49,1.08]){
      const c=at(1,z/1.32)
      hull.bar(c.clone().add(V(0,-.075,0)),c.clone().add(V(0,.085,0)),.027,ruby)
      varnish.egg(c.clone().add(V(0,.089,0)),V(.036,.017,.036),gold)
   }
   // Short ribs of a rolled fabric awning over a woven bamboo barrel.
   for(let k=0;k<27;k++){
      const z=-.81+k*.044
      const cap=(a,b=0)=>V(side*(.425+b)*cos(a),.371+(.535+b)*sin(a),z)
      const clr=C(k%5===0?0x286155:0x235051).lerp(C(0x598376),rnd()*.31)
      for(let i=0;i<14;i++){
       let a=PI*.5*i/14,b=PI*.5*(i+1)/14
       hull.quad(cap(a),cap(b),cap(b).add(V(0,0,.045)),cap(a).add(V(0,0,.045)),clr)
      }
      let rib=Array.from({length:12},(_,i)=>cap(PI*.5*i/11,.013))
      if(!(k%13)){
       varnish.bend(rib,.029,0xb36032,18,6)
       gild.bend(rib.map(v=>v.clone().add(V(0,0,.028))),.009,gold,18,5)
       hull.bar(cap(0),cap(0).add(V(0,-.207,0)),.039,wood)
      }else if(k%2===0)hull.bend(rib,.007,0x678572,12,4)
   }
   for(let z of [-.82,.373]){
    hull.bar(V(-.412,.395,z),V(.412,.395,z),.019,ruby)
    const c=V(.421*side,.41,z)
    varnish.bar(c,c.clone().add(V(0,.109,0)),.022,gold)
    // Apricot silk scallops, spaced so a small window stays open.
    for(let i=0;i<14;i++){
     let a=.08+i*.069,b=a+.071
     const p=(t,l)=>V(cos(t)*.414*side,.369+sin(t)*.514-l*(.063+sin((t-.08)*6.5)**2*.075),z)
     hull.quad(p(a,0),p(a,1),p(b,1),p(b,0),i%2?0xb14226:0x93291b)
     gild.bar(p(a,1),p(b,1),.007,0xffce6d,4)
    }
   }
   for(let y of [.38,.43])varnish.bar(V(.43*side,y,-.84),V(.43*side,y,.41),.02,y>.4?gold:wood)
   // Louvered sides and silk ropes.
   for(let j=0;j<13;j++)hull.box(V(side*.398,.324,-.78+j*.09),V(.019,.16,.064),j%3===0?0x99532f:0xb9723c)
   for(let i=0;i<8;i++){
     let a=i*.156
     const pt=v=>V(side*.44,.43-.054*sin(PI*v),-.795+a+v*.155)
     gild.bend([pt(0),pt(.5),pt(1)],.006,0xf3bf6f,5,4)
   }
 }
 for(let z of [-.836,.392]){
   const top=V(0,.884,z)
   varnish.egg(top,V(.074,.076,.018),0xe3ab4d)
   hull.egg(top.clone().add(V(0,0,.018)),V(.057,.057,.014),0x97401e)
   for(let i=0;i<5;i++)gild.egg(V(.026*cos(i*TAU/5),.884+.026*sin(i*TAU/5),z+.033),V(.011,.016,.005),0xffdf81,[0,0,i*TAU/5-PI/2],6)
   hull.bar(V(0,.913,z),V(0,.997,z),.024,0x78311d);gild.egg(V(0,1.009,z),V(.032,.043,.032),gold)
 }
 for(let i=0;i<30;i++){
   const z=i/15-1, h=z+1/15-.002
   let x=point(-1,.88,z),y=point(1,.88,z),u=point(1,.88,h),v=point(-1,.88,h)
   deck.quad(x,y,u,v,C(0xab6337).lerp(C(0xe6a361),rnd()*.66))
   if(i>1&&i<27)deck.bar(x,y,.0046,0x673416,4)
 }
 deck.box(V(0,.256,.615),V(.57,.043,.281),0xcf9253)
 deck.egg(V(0,.286,.644),V(.245,.041,.162),0x963224)
 for(let i=-3;i<=3;i++)deck.bar(V(.031*i,.35,.9),V(.031*i,.35,1.1),.015,0xad7b39)
 const glowMat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const lightV=C(0xffce62).multiplyScalar(2.83)
 for(const side of [-1,1]){
   let p=V(.407*side,.788,side===1?.443:-.904)
   varnish.bend([p.clone().add(V(-.20*side,-.097,-.043*side)),p.clone().add(V(-.075*side,.012,0)),p.clone().add(V(.045*side,0,0))],.012,gold,8)
   let d=branch(ship,p),s=new Shapes(),l=new Shapes()
   s.bar(V(),V(0,-.081,0),.007,0x811710)
   for(let k=0;k<7;k++)l.egg(V(0,-.116-k*.021,0),V(.09-.0027*(3-k)**2,.026,.09-.0027*(3-k)**2),lightV.clone().lerp(C(0xff6515),.23*abs(k-3)))
   for(let j=0;j<10;j++){
     let a=j*TAU/10
     s.bend([radial(.046,a,-.082),radial(.092,a,-.179),radial(.046,a,-.271)],.0035,0xb54212,7,4)
   }
   for(let y of [-.081,-.27])s.egg(V(0,y,0),V(.058,.022,.058),wood)
   s.bar(V(0,-.274,0),V(0,-.355,0),.012,ruby)
   s.egg(V(0,-.356,0),V(.026,.054,.026),ruby)
   s.done(d,rough,false);l.done(d,glowMat,false)
   const glow=aura(d,V(0,-.18,0),.829,0xff8c28,.52)
   lanterns.push({d,glow,side})
   const pin=V(side*.465,.306,.606)
   const o=branch(ship,pin)
   const h=new Shapes()
   h.bar(V(-side*.43,.11,0),V(side*.815,-.276,0),.019,0x97582e)
   h.bar(V(.67*side,-.232,0),V(.983*side,-.331,0),.025,0xb98956)
   h.egg(V(.966*side,-.32,0),V(.205,.023,.081),0x8f431b,[0,0,-side*.342])
   h.bar(V(-side*.43,.112,0),V(-side*.32,.074,0),.026,0x793718)
   h.done(o,rough,false)
   oars.push({o,side,wet:false})
 }
 varnish.bar(V(0,.896,-.932),V(0,.896,.476),.027,0x85401e)
 for(let side of [-1,1])for(let k=0;k<3;k++){
   const arc=Array.from({length:9},(_,i)=>V(side*(.031+.019*k)*sin(PI*i/8),.922,-.79+i*.141))
   gild.bend(arc,.005,0xc49438,12,4)
 }
 hull.done(ship);varnish.done(ship,lacquer);deck.done(ship);gild.done(ship,lacquer,false)
 const contact=fadeShadow(ship,V(0,.032,0),1.89,3.57,.68)
 const position=V(),targetLamp=V(),kittenPlace=V(),blade=V(),line=V()
 let angle=1.03, next=0,wetAt=0
 function pose(t,dt,ferry){
   const running=!!ferry
   ship.visible=running||phase==='island'||phase==='wish'
   if(!ship.visible)return
   const active=running&&ferry.travel
   let speed=active?ferry.speed:0, side=active?ferry.vx:0
   let wag=.038*sin(t*1.436)+.012*cos(t*2.9),roll=.021*sin(t*2.57)+.015*cos(t*3.4)
   if(running)position.copy(ferry.at)
   else position.set(-2.33,.008,5.46+.04*sin(t*.76))
   ship.position.copy(position);ship.position.y+=.008+.016*sin(t*2.23)
   ship.rotation.set(.014*sin(t*2.38)-.009*speed,(running?ferry.head:1.153)+wag*.59,roll-.044*side,'YXZ')
   contact.rotation.y=-ship.rotation.z
   for(const l of lanterns){
      l.d.rotation.z=.13*sin(t*2.17+l.side*.78)-.085*side
      l.d.rotation.x=.11*sin(t*1.89)+.06*cos(2.41*t)
      l.glow.material.opacity=.24+.28*night+.057*sin(t*6.1)
   }
   if(!running)return
   angle+=dt*(1.23+speed*2.99)
   ship.updateMatrixWorld(true)
   for(const k of oars){
     const f=k.side
     k.o.rotation.y=f*(.03+.51*sin(angle))-.124*side
     k.o.rotation.z=f*(.066+.118*cos(angle))-.019*side
     k.o.updateMatrixWorld()
     k.o.localToWorld(blade.set(f*1.05,-.376,0))
     if(blade.y<.002&&!k.wet&&active){
       lens.lake.wake(blade,t,.44)
       if(t>wetAt&&speed>.42){sound.cue('oar',f*.39);wetAt=t+.433}
     }
     k.wet=blade.y<.002
   }
   if(t>next&&active&&speed>.1){
     for(let s of [-1,1])lens.lake.wake(ship.localToWorld(line.set(.36*s,.03,.08)),t,.3+speed*.119)
     next=t+.254
   }
   ship.localToWorld(kittenPlace.set(0,.302,.664))
   cat.position.copy(kittenPlace)
   cat.rotation.order='YXZ'
   cat.rotation.y=ship.rotation.y+.344*sin(t*.79)+.173-.119*side
   cat.rotation.x=ship.rotation.x+.039*cos(angle)
   cat.rotation.z=ship.rotation.z
   body.position.y=.014*cos(angle)+.032*ferry.pop
   head.rotation.x=.043*cos(angle)-.203*ferry.pop
   head.rotation.y=.22*sin(1.23*t)-.126*side
   parts.pawL.rotation.x=.47+.45*sin(angle)+.64*ferry.pop
   parts.pawR.rotation.x=.47+.45*sin(angle)+.64*ferry.pop
   parts.pawL.rotation.z=-.66-.33*ferry.pop
   parts.pawR.rotation.z=.66+.33*ferry.pop
   parts.tail.rotation.y=1.22+.393*sin(t*2.08)
   ship.localToWorld(targetLamp.set(.295,.673,1.086))
   role.position.copy(targetLamp)
 }
 return {ship,pose}
}
