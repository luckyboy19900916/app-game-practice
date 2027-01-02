// The pavilion and its reflected school of lantern fish. The articulated fins
// and tail are child meshes. The lights pass through the same lake reflection as the island.
function lakeFestival(){
 const things=branch(scene),guard=branch(things),shoal=branch(things),seeds=rng(4277)
 const gold=0xffbd4a,tint=0xf26c22
 const bronze=new Shapes(),fine=new Shapes(),gems=[]
 const c=V(.553,2.567,-.704)
 // Fine inlaid brass beneath the last arch.
 for(const [rad,wire] of [[.487,.004],[.506,.007],[.523,.003]]){
   for(let j=0;j<72;j++)bronze.bar(radial(rad,j*TAU/72).add(c),radial(rad,(j+1)*TAU/72).add(c),wire,0xb98846,5)
 }
 for(let j=0;j<12;j++){
    const a=j*PI/6,d=radial(.505,a).add(c)
    bronze.egg(d,V(.022,.007,.022),0xe8b565,null,10)
    const ray=new Shapes()
    for(let s of [-1,1]){
      let pts=[]
      for(let h=0;h<=14;h++){
        let t=h/14
        pts.push(radial(.481-.334*t,a+s*.214*sin(PI*t),.004).add(c))
      }
      ray.bend(pts,.0035,C(gold).multiplyScalar(1.69),14,5)
    }
    gems.push(ray.done(guard,luminous,false))
 }
 bronze.done(guard,lacquer,false)
 const gleam=aura(guard,c,.874,0xffac3c,.24)
 const haze=new T.MeshBasicMaterial({color:0xfff3b9,vertexColors:true,depthWrite:true,side:T.DoubleSide})
 const red=new T.MeshBasicMaterial({color:0xffd296,vertexColors:true,side:T.DoubleSide})
 // The nose faces local +X. Cross-sections narrow gradually into the stem.
 const mer=branch(shoal),bodyS=new Shapes(),cage=new Shapes(),cheek=new Shapes()
 const point=(t,a)=>{
   const girth=Math.pow(max(.0001,sin(t*PI)),.618)*(1.19-.54*t)
   return V(.46-.963*t,.314*girth*cos(a)+.048*sin(t*4.22),.268*girth*sin(a))
 }
 for(let i=0;i<20;i++)for(let j=0;j<24;j++){
   const a=j*PI/12,b=(j+1)*PI/12
   let q=point((i+.5)/20,a)
   let tone=C(0xff5b16).lerp(C(0xffe584),soft(.273,-.154,q.y)).multiplyScalar(1.44+.82*sin(i*.157))
   if(i<3)tone=C(0xff9d32).multiplyScalar(1.91)
   bodyS.quad(point(i/20,a),point((i+1)/20,a),point((i+1)/20,b),point(i/20,b),tone)
 }
 for(let j of [4,7,10,13,16,18]){
   const t=j/20
   for(let k=0;k<24;k++){
     let a=k*PI/12,b=(k+1)*PI/12
     cage.bar(point(t,a),point(t,b),.008,j===4?0xa5380d:0xf28928,4)
     if(j<17&&k%3===0){
        const mid=point(t+.069,a+.19),end=point(t,a+.382)
        mid.y*=1.032;mid.z*=1.031
        cheek.bend([point(t,a),mid,end],.0044,0xffdb56,5,4)
     }
   }
 }
 for(const side of [-1,1]){
    const eye=V(.248,.123,side*.215)
    for(const [depth,rad,hue] of [[0,.103,0xb43116],[.021,.088,0xffde64],[.044,.061,0x2e1312],[.068,.018,0xfffaaf]]){
      cheek.egg(eye.clone().add(V(depth*.32,depth*.51,depth*side)),V(rad,rad,rad*.479),hue,null,13)
    }
    const stem=V(.411,.003,.041*side)
    cheek.bend([stem,stem.clone().add(V(.09,-.023,.03*side)),stem.clone().add(V(.185,.109,.142*side)),stem.clone().add(V(.271,.094,.218*side))],.0084,0xffac30,14,5)
 }
 bodyS.done(mer,haze,false);cage.done(mer,red,false);cheek.done(mer,luminous,false)
 function satin(parent,o,flip,length,w,aspect,down=false){
   const n=branch(parent,o),silk=new Shapes(),wire=new Shapes()
   const at=(u,v)=>V(-length*u,(flip*w*(.27+v)*sin(1.965*u)+.047*sin(4.04*u+v*2))*aspect,flip*w*(.12+v)*u*(1.04-aspect)+.093*u*u*sin(2.5*v))
   for(let j=0;j<6;j++){
      const row=[]
      for(let i=0;i<9;i++){
        let u=i/9,a=j/6,b=a+1/6
        let p=at(u,a),q=at(u+1/9,a)
        silk.quad(p,q,at(u+1/9,b),at(u,b),C(down?0xffab30:0xfa420e).lerp(C(0xffcc58),.52*sin(a*PI)+.39*u))
        row.push(p);if(i===8)row.push(q)
      }
      wire.bend(row,.0047,0xffdd76,9,4)
   }
   silk.done(n,red,false);wire.done(n,luminous,false)
   return n
 }
 for(let sign of [-1,1])satin(mer,V(-.486,-.033,0),sign,.521,.304,.97)
 for(let sign of [-1,1])satin(mer,V(.088,.007,.24*sign),sign,.231,.282,.03,true)
 satin(mer,V(.156,.292,0),1,.469,.119,.99)
 let pod=[]
 // Merged procedural meshes are shared across the school.
 for(let k=0;k<7;k++){
   const n=k===0?mer:mer.clone()
   if(k)shoal.add(n)
   const glow=aura(n,V(-.042,.048,.16),2.27,0xff9e25,.53)
   pod.push({n,glow,next:0})
 }
 const layer=branch(things)
 const particles=168,coords=new Float32Array(particles*3),colors=new Float32Array(particles*3)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(coords,3))
 geo.setAttribute('color',new T.BufferAttribute(colors,3))
 const swarm=new T.Points(geo,new T.PointsMaterial({map:dots,size:.103,vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 swarm.frustumCulled=false;layer.add(swarm)
 const motes=Array.from({length:particles},()=>[seeds(),seeds()*TAU,seeds()])
 function update(dt,s,spot,time){
   const t=clock,finish=s.mode==='ending'||s.mode==='release'
   things.visible=true
   for(let j=0;j<12;j++)gems[j].visible=j<4*s.lit
   gleam.material.opacity=.167*s.lit+.05*sin(t*2.39)
   const a=s.burst<0?10:clock-s.success
   let sparkle=finish||a<2.25
   layer.visible=sparkle
   if(sparkle){
      for(let j=0;j<particles;j++){
        const [r,h,b]=motes[j]
        let here=s.burst>=0?spot:c
        let life=finish?(time*.274+r)%1:clamp((a-r*.48)/1.57),u=sin(PI*life)
        const weight=(finish?1.66:1.27)*u**.8*(.59+.41*cos(21*life+h))
        const radius=(finish?.57:.41)*(.26+b)*u
        const p=finish?c:here,k=j*3,dir=h+life*3.7
        coords[k]=p.x+radius*cos(dir);coords[k+1]=p.y+life*(finish?2.31:1.22);coords[k+2]=p.z+radius*sin(dir)
        colors[k]=weight*1.9;colors[k+1]=weight*(.49+.45*r);colors[k+2]=weight*.246
      }
      geo.attributes.position.needsUpdate=geo.attributes.color.needsUpdate=true
   }
   shoal.visible=finish&&time>1.64
   if(!shoal.visible)return
   // Elliptic course around the reef, staggered leaps use a ballistic arc.
   for(let i=0;i<pod.length;i++){
     const q=pod[i],n=q.n,h=time-1.74-i*.343
     n.visible=h>0
     if(h<=0)continue
     const u=h*(i===0?.265:.249)-1.39-i*.189
     const k=i===0?1:.616+.086*sin(4*i)
     const cycle=(h+(i%3)*.28)%3.13,fly=clamp(cycle/2.14),height=i===0?1.91:1.19+.41*sin(7.4*i)
     const z=6.788+.684*cos(i*4.67)
     n.position.set(8.49*sin(u),.192+4*height*fly*(1-fly)+.052*sin(t*7+i),z*cos(u))
     n.rotation.order='YXZ';n.rotation.y=atan2(z*sin(u),8.49*cos(u))
     n.rotation.z=clamp(.52*(1-2*fly)*soft(2.56,2.02,cycle)+.36*soft(2.6,3.13,cycle),-.53,.44)
     n.rotation.x=.095*sin(3.77*t+i)
     n.scale.setScalar(k*soft(0,.34,h))
     for(let f of [3,4])n.children[f].rotation.y=.456*sin(h*8.6+.4*f)
     for(let f of [5,6])n.children[f].rotation.x=(f===5?-1:1)*(.31+.41*sin(h*9.81-f))
     q.glow.material.opacity=.4+.099*sin(h*5.6)
     if(cycle>2.04&&clock>q.next){
       lens.lake.wake(n.position,clock,k*.82);q.next=clock+.37
       if(i===0)sound.cue('splash',clamp(n.position.x/7,-1,1))
     }
   }
 }
 return {update,hide(){things.visible=false}}
}
