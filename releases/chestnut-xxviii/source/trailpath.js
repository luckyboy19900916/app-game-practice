// Arc length in the horizontal plane, in world units. The curved cross-sections
// and stone heights follow the sculpted mesh in moonrock.js.
function stairSurvey(){
 const edge=[0,.078,.143,.204,.259,.314,.364,.414,.466,.516,.568,.624,.684,.753,.833,.92,1]
 const steps=edge.slice(0,-1).map((u,i)=>({u,v:edge[i+1],h:rock.tread((u+edge[i+1])/2,true)+.004}))
 const samples=[],from=V(2.14,.433,4.75),base=env.path(1)
 let length=0
 const append=(p,u)=>{
   const prev=samples.at(-1)
   if(prev)length+=hypot(p.x-prev.x,p.z-prev.z)
   samples.push({x:p.x,z:p.z,u,y:p.y,s:length})
 }
 for(let j=0;j<32;j++){
   let r=j/32
   append(V(lerp(from.x,base.x,r*r),.435,lerp(from.z,base.z,r)),1+(1-r)*.31)
 }
 const off=32
 for(let i=0;i<=300;i++)append(env.path(1-i/300),1-i/300)
 const bottom=samples[off].s,top=length
 // Approach the OPEN southern bay, keeping outside the two front columns.
 const threshold=new T.CatmullRomCurve3([env.path(0),V(1.55,2.564,.405),V(1.04,2.564,.43),V(.65,2.564,.315),V(.53,2.564,-.15),V(.54,2.564,-.682)])
 for(let i=1;i<=80;i++)append(threshold.getPoint(i/80),-i/320)
 const lamps=[.88,.56,.24].map(u=>samples[off+round((1-u)*300)].s)
 function at(s){
    s=clamp(s,0,length)
    let lo=0,hi=samples.length-1
    while(hi-lo>1){const j=(lo+hi)>>1;if(samples[j].s<s)lo=j;else hi=j}
    let a=samples[lo],b=samples[hi],v=(s-a.s)/(b.s-a.s)
    return {x:lerp(a.x,b.x,v),z:lerp(a.z,b.z,v),u:lerp(a.u,b.u,v)}
 }
 function level(u,blend){
    if(u<=0)return 2.564
    if(u>=1)return .435
    let j=0
    while(j<steps.length-1&&steps[j].v<=u)j++
    const {h,u:a,v:b}=steps[j],r=(b-a)*.33
    if(!blend)return h
    const pre=j?steps[j-1].h:2.564,next=j<15?steps[j+1].h:.435
    // Smooth the torso through the riser, the individual paws are solved on the actual stones.
    return h+(pre-h)*.5*(1-soft(a,a+r,u))+(next-h)*.5*soft(b-r,b,u)
 }
 function floorY(x,z){
    if(z<.49&&x<1.965)return 2.564
    if(z>3.87)return .435
    let u=clamp((z-.32)/3.24,-.08,1.1)
    for(let i=0;i<5;i++){
       let t=2.939*u,tx=1.88+1.45*sin(t)+u*.064-x,tz=.32+3.24*u-z
       let dx=.064+4.26155*cos(t)
       u=clamp(u-(tx*dx+tz*3.24)/(dx*dx+10.4976),-.08,1.1)
    }
    return level(u,false)
 }
 function sample(s,lane=0){
   const q=at(s),a=at(s-.104),b=at(s+.104),dx=b.x-a.x,dz=b.z-a.z,span=hypot(dx,dz)
   const p=V(q.x-lane*dz/span,level(q.u,true),q.z+lane*dx/span)
   return {p,u:q.u,yaw:atan2(dx,dz)}
 }
 return {floorY,at,sample,length,lamps,bottom,top,steps}
}
