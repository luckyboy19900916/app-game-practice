/* One fixed-camera film proof. Browser and Node CPU use this exact engine.
   No audio. Photos are original licensed layers. The tram is bounded depth relief, not a claim of full 3D. */
(function(root){
"use strict";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t, smooth=(a,b,t)=>{let q=clamp((t-a)/(b-a),0,1);return q*q*(3-2*q)}, dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,b)=>a.map(v=>v*b);
function rng(seed){let a=seed|0;return ()=>{a^=a<<13;a^=a>>>17;a^=a<<5;return(a>>>0)/4294967296}}
function gauss(x,m,s){return Math.exp(-.5*((x-m)/s)**2)}
function polygonHit(x,y,p){let inside=false;for(let i=0,j=p.length-1;i<p.length;j=i++){let a=p[i],b=p[j];if((a[1]>y)!=(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside}return inside}
const DT=1/120,W0=2720,H0=1530,BANK=2.76,WATER=-.53,PARAPET=.79;
class Film{
 constructor(canvas,assets,meta,factory){
  this.canvas=canvas;this.ctx=canvas.getContext('2d');this.assets=assets;this.meta=meta;this.factory=factory;
  this.cam=meta.camera;this.W=canvas.width;this.H=canvas.height;this.s=this.W/W0;
  this.f=this.cam.f;this.cx=this.cam.cx;this.cy=this.cam.cy;this.R=this.cam.R;this.D=this.cam.D;this.U=this.cam.U;this.eye=this.cam.eye;
  this.cameraRight=[this.R[0],this.D[0],this.U[0]];this.cameraUp=[this.R[1],this.D[1],this.U[1]];this.cameraFront=[this.R[2],this.D[2],this.U[2]];
  this.windStrength=1;this.pointerGusts=[];this.art=meta.art;this.buildTextures();this.calibratePixels();this.reset();
 }
 project(p){
  let v=[this.R[0]*p.x+this.D[0]*p.z+this.U[0]*(p.h-this.eye),this.R[1]*p.x+this.D[1]*p.z+this.U[1]*(p.h-this.eye),this.R[2]*p.x+this.D[2]*p.z+this.U[2]*(p.h-this.eye)];
  return {x:this.cx+this.f*v[0]/v[2],y:this.cy-this.f*v[1]/v[2],d:v[2]};
 }
 atHeight(x,y,h){
  let ray=[(x-this.cx)/this.f,(this.cy-y)/this.f,1], a=(h-this.eye)/dot(ray,this.U),v=mul(ray,a);return {x:dot(v,this.R),z:dot(v,this.D),h};
 }
 atDepth(x,y,z){
  let ray=[(x-this.cx)/this.f,(this.cy-y)/this.f,1],a=z/dot(ray,this.D),v=mul(ray,a);return{x:dot(v,this.R),z,h:dot(v,this.U)+this.eye};
 }
 carAt(t){let a=this.cam.movement,z=a.world_start_z+a.speed_mps*t,x=this.cam.reference_world[0],p=this.project({x,z,h:0});return{x,z,p,scale:this.cam.reference_depth/p.d,back:z+7.2}}
 branchMap(t,x,y){
  // One rooted photographic twig, smoothly bent by same initial gust; rest of crown remains locked original environment.
  const root=this.meta.branch.root,pose=this.meta.branch.pose,s=pose.scale,rx=pose.root_screen[0],ry=pose.root_screen[1];
  const env=gauss(t,.64,.38)+.38*gauss(t,2.08,.55);
  const theta=pose.angle+.018*env*Math.sin(4.0*t+.4)+.006*Math.sin(2.9*t+.7);
  let qx=(x-root[0])*s,qy=(y-root[1])*s,v=clamp((x-root[0])/1380,0,1);
  return [rx+Math.cos(theta)*qx-Math.sin(theta)*qy+9*env*v*v,ry+Math.sin(theta)*qx+Math.cos(theta)*qy+6*env*v*v];
 }
 buildTextures(){
  // Same original pigment, local bounded cool/warm tint variants; no glowing particle dots.
  this.tex={};
  for(let key of [...this.meta.leafs.map(v=>'leaf-'+String(v.id).padStart(2,'0')),'hero-a','hero-b']){
   let im=this.assets[key];const max=150,scale=Math.min(1,max/Math.max(im.width,im.height)),w=Math.max(3,Math.round(im.width*scale)),h=Math.max(3,Math.round(im.height*scale));
   this.tex[key]=[];
   for(let tone=0;tone<5;tone++){
    let c=this.factory(w,h),g=c.getContext('2d');g.drawImage(im,0,0,w,h);let d=g.getImageData(0,0,w,h),p=d.data;
    const f=[.49,.66,.85,1,1.10][tone],cold=[.90,.95,.98,1.0,1.04][tone],warm=[1.03,1.0,.99,.98,.92][tone];
    for(let k=0;k<p.length;k+=4){let lum=.25*p[k]+.65*p[k+1]+.10*p[k+2],mix=tone<3?.16:.09;p[k]=clamp(lerp(p[k],lum,mix)*f*warm,0,255);p[k+1]=clamp(lerp(p[k+1],lum,mix)*f*(.98+.02*tone/4),0,255);p[k+2]=clamp(lerp(p[k+2],lum,mix)*f*cold,0,255)}
    g.putImageData(d,0,0);this.tex[key].push(c);
   }
  }
 }
 calibratePixels(){
  const c=this.factory(this.W,this.H),g=c.getContext('2d');g.drawImage(this.assets.plate,0,0,this.W,this.H);this.base=g.getImageData(0,0,this.W,this.H);this.pixelImage=this.ctx.createImageData(this.W,this.H);
  this.road=[];this.water=[];this.roadMask=new Uint8Array(this.W*this.H);this.waterMask=new Uint8Array(this.W*this.H);
  for(let y=Math.floor(this.H*.62);y<this.H;y++){
   for(let x=0;x<this.W;x++){let ox=(x+.5)/this.s,oy=(y+.5)/this.s,i=y*this.W+x;
    if(polygonHit(ox,oy,this.meta.road_poly)){
     let p=this.atHeight(ox,oy,0);
     if(p.z>1.1&&p.z<45){this.road.push({i,x:p.x,z:p.z});this.roadMask[i]=1}
    }
    if(polygonHit(ox,oy,this.meta.water_poly)){
     let p=this.atHeight(ox,oy,WATER);
     if(p.z>1.0&&p.z<180){this.water.push({i,px:x,py:y,x:p.x,z:p.z});this.waterMask[i]=1}
    }
   }
  }
 }
 vpoint(x,y,z){return this.atDepth(x*W0/960,y*H0/540,z)}
 vground(x,y,h=0){return this.atHeight(x*W0/960,y*H0/540,h)}
 pathPoint(l,t){
  const g=l.guide,arr=g.p, u=clamp((t-l.release)/g.duration,0,1),progress=u<.08?u*smooth(0,.08,u):u;
  let q=progress*(arr.length-1),i=Math.min(arr.length-2,Math.floor(q)),f=q-i;
  let a=arr[Math.max(0,i-1)],b=arr[i],c=arr[i+1],d=arr[Math.min(arr.length-1,i+2)];
  const cr=(key)=>.5*((2*b[key])+(-a[key]+c[key])*f+(2*a[key]-5*b[key]+4*c[key]-d[key])*f*f+(-a[key]+3*b[key]-3*c[key]+d[key])*f*f*f);
  return{x:cr('x'),z:cr('z'),h:cr('h')};
 }
 artCurve(path,u){
  const arr=this.art.paths[path],q=clamp(u,0,1)*(arr.length-1),i=Math.min(arr.length-2,Math.floor(q)),t=q-i;
  let a=arr[Math.max(0,i-1)],b=arr[i],c=arr[i+1],d=arr[Math.min(arr.length-1,i+2)];
  return [0,1].map(k=>.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(-a[k]+3*b[k]-3*c[k]+d[k])*t*t*t))
 }
 artPoint(pt,u){
  let c=this.artCurve(pt.path,u),a=this.artCurve(pt.path,Math.max(0,u-.008)),b=this.artCurve(pt.path,Math.min(1,u+.008));
  let tx=b[0]-a[0],ty=b[1]-a[1],len=Math.hypot(tx,ty)||1;tx/=len;ty/=len;
  let env=Math.sin(Math.PI*clamp(u,0,1))**.62;
  let amp=(pt.group==='H'?(22+26*gauss(u,.5,.17)):(18+24*gauss(u,.47,.18)))*env;
  amp*=pt.lobe===0?1.08:pt.lobe===1?.94:.73;
  const bend=pt.side*amp+Math.sin(9*u+pt.phase)*(6+5*env)*pt.flutter,
  lon=pt.long*(.26+.74*env)+4*Math.cos(8*u+pt.phase)*env;
  let localBend=bend,localLon=lon;
  if(pt.group==='L'){
   localBend+=env*(Math.abs(pt.side)<.48?(.54-Math.abs(pt.side))*19*Math.sin(pt.phase*3.7):3.8*Math.sin(pt.phase*2.2));
   localLon+=env*(pt.lobe===0?-7.5:pt.lobe===1?7.5:1.0);
  }
  return [c[0]-ty*localBend+tx*localLon,c[1]+tx*localBend+ty*localLon]
 }
 lateFlowGoal(l,p,t){
  if(l.hero||t<2.30)return p;
  let q={...p},a=smooth(2.31,2.93,t),downstream=(l.id%11===0||l.id%11===3);
  // Keep most late gust leaves on the authentic pavement/shore. Those already across the real wall
  // follow a downstream branch outward, rather than being pushed back through a solid wall.
  if(l.x<BANK+.035&&!downstream){
   let margin=smooth(BANK-.9,BANK+.8,q.x);
   q.x=lerp(q.x,Math.min(q.x,BANK-.48-.14*Math.sin(l.phase*2)),a*margin);
   q.h=lerp(q.h,Math.max(.035,Math.min(.26,q.h*.22)),a*margin*.82);
  }else if(l.x>BANK-.12||downstream&&q.x>BANK-.15){
   let b=smooth(BANK-.65,BANK+1.25,q.x);
   q.z+=a*b*4.6;q.x+=a*b*.30;
  }
  return q
 }
 guideLeaf(l,points,dur,px){
  l.guide={p:points,duration:dur};l.guideActive=true;
  // Allocate real physical size once, according to minimum camera depth of its world-space route.
  let depths=points.map(q=>this.project(q).d),d=Math.min(...depths),mid=depths[Math.floor(depths.length*.45)],sf=this.f*960/W0; l.size=Math.min(px*mid/sf,27*d/sf,.36);return l;
 }
 makeLeaf(i,p,rt,source,extra={}){
  const r=this.r;let size=.105+.13*r();if(source==='near')size=.17+.105*r();if(source==='far')size=.085+.065*r();
  return Object.assign({id:i,x:p.x,z:p.z,h:p.h,origin:{...p},source,release:rt,state:'attached',size,
   vx:0,vz:0,vh:0,phase:r()*6.283,spin:(r()-.5)*3.9,roll:r()*6.283,pitch:(r()-.5)*2.5,yaw:(r()-.5)*2.5,
   tile:r()<.16?8+Math.floor(r()*4):Math.floor(r()*4),drag:1.9+r()*1.7,g:3.6+r()*1.6,flow:.67+r()*.67,
   pulse:(r()-.5)*.6,waterAge:0,deposited:false},extra)
 }
 reset(){
  this.t=-1.35;this.r=rng(381984);this.leaves=[];this.events=[];this.releases=[];this.groundLift=[];this.pointerGusts=[];let r=this.r,id=0;
  const anchors=this.meta.source_canopy_samples;
  // Main storm: three irregular volume cohorts from actual colored crown samples.
  // Their paths are calibrated to real world coordinates, not screen-space particle tracks.
  const crown=anchors.filter(a=>a[0]>=690&&a[0]<=1050&&a[1]>=245&&a[1]<=510);
  if(crown.length<12)throw new Error('No actual near crown points: '+crown.length);
  const jitter=()=>r()+r()+r()-1.5;
  // The artist's three macro curves are spatial control volumes, not images or sampled per-frame sprite positions.
  // Every individual actual C1 leaf has a distinct starting point, path depth, physical extent, spin and release.
  for(let pt of this.art.particles){
   const high=pt.group==='H', near=pt.depth, phase=pt.phase, closeDepth=high?6.1+11.8*(1-near)**1.25:5.3+6.5*(1-near)**1.15;
   let source;
   if(high){
    const a=crown[Math.floor(r()*crown.length)],z0=6.2+8.4*(1-near);
    source=this.atDepth(a[0]+jitter()*4,a[1]+jitter()*4,z0);
   }else{
    // Previous art maquette omitted all ground sources. Production shows actual damp leaf bedding on naturally clear brick.
    const first=this.art.paths[pt.path][0],x=first[0]+jitter()*102,y=first[1]+jitter()*46;
    source=this.vground(clamp(x,132,425),clamp(y,422,528),.018);
   }
   let rt=pt.born + jitter()*.105+(!high?(pt.lobe===0?-.035:pt.lobe===1?.085:.02):0);
   if(high&&parseInt(pt.id.split('-')[1],10)<18)rt-=.46+r()*.29;
   const landRoad=r()<(high?.60:.75);
   const finish=landRoad?(high?.70+r()*.12:.64+r()*.11):(r()<.33?.84+r()*.12:.96+r()*.04);
   let points=[source], N=9;
   for(let j=1;j<=N;j++){
    let u=j/N*finish,xy=this.artPoint(pt,u);
    // Lower path actually leaves the road; broad near/middle/far thickness follows the art macro shape.
    let z=lerp(source.z,closeDepth+1.1*Math.sin(u*Math.PI)+u*(high?6.2:7.8),smooth(0,.62,u));
    z+=Math.sin(u*7+phase)*.42;
    let q=this.vpoint(xy[0],xy[1],Math.max(3.0,z));
    if(high)q.h=Math.max(.34,q.h);
    else {
     q.h=Math.max(.12,q.h);
     if(j<=2)q.h=Math.max(.19,q.h);
     // Last lower segment enters the existing road atmosphere, then gravity deposits the leaf.
     if(j===N&&finish<.86&&q.x<BANK-.25)q.h=Math.min(q.h,.44+r()*.55);
    }
    points.push(q)
   }
   if(landRoad){let last=points[points.length-1];let x=Math.min(BANK-.30,Math.max(-5.4,last.x-.06-r()*.95)),z=last.z+.35+r()*2.45;
    points.push({x:Math.min(BANK-.38,lerp(last.x,x,.58)),z:last.z+.34+r()*.7,h:Math.max(.12,Math.min(last.h*.48,.68))});points.push({x,z,h:.022});}
   let q=this.makeLeaf(id++,source,rt,high?'art-high':'ground',{artBand:pt.group,depth:near,artLobe:pt.lobe,landRoad,
    g:3.5+r()*1.8,drag:2.3+r()*1.1,flow:.28+r()*.37,spin:pt.spin,phase:pt.phase,roll:pt.angle,
    pitch:(r()-.5)*2.25,yaw:(r()-.5)*2.1,tile:pt.skin,brightness:pt.brightness,
    state:high?'attached':'ground'});
   let px=clamp(pt.width*(.90+.12*r()),9.0,23.0);
   if(!high)px=clamp(px,9,20.3);
   let dt=pt.duration*finish*(.96+.08*r())*(landRoad?(points.length-1)/9:1);if(!high)dt*=pt.lobe===0?.94:pt.lobe===1?1.035:1;this.guideLeaf(q,points,dt,px);
   this.leaves.push(q);
  }
  // REAL same-original C2 leaves detached from their own stem locations. Their guide is 3D;
  // source depth allows natural near-plane growth then waterward perspective receding without synthetic enlargement.
  this.heroes=this.meta.branch.parts.filter(x=>x.name.startsWith('hero')).map((part,j)=>{
   let spec=this.art.hero_specs[j],rt=spec.detach,pose=this.meta.branch.pose,base=this.branchMap(rt,...part.center),w=this.atDepth(base[0],base[1],17),p0=this.project(w),screenNext=this.branchMap(rt,part.center[0]+1,part.center[1]);
   let angle=Math.atan2(screenNext[1]-base[1],screenNext[0]-base[0]);
   const depths=[17,14,10.3,9.8,12.2,16.8,20.4];let points=[w];
   for(let k=1;k<spec.path.length-1;k++)points.push(this.vpoint(spec.path[k][0],spec.path[k][1],depths[k]));
   // Physically closer neighbors of authored water points, still inside the actual visible open-water mask.
   let end=this.vground(901+j*16,404+j*12,WATER-.11);points.push(end);
   let q=this.makeLeaf(id++,w,rt,'hero',{hero:part.name,part,state:'attached',size:part.size[0]*pose.scale*p0.d/this.f,
    textureHeight:part.size[1]*pose.scale*p0.d/this.f,roll:angle,yaw:0,pitch:0,drag:3.1,g:5,spin:j===0?.91:-.83,phase:spec.phase,heroIndex:j,witness:true,artBand:'hero'});
   q.guide={p:points,duration:spec.touch-spec.detach+.055};q.guideActive=true;
   this.leaves.push(q);return q
  });
  while(this.t<-.00001)this.step(DT);
  this.t=0;
  this.initial=this.leaves.map(l=>({id:l.id,state:l.state,x:l.x,z:l.z,h:l.h,source:l.source}));
 }
 wind(l,t){
  let peak=gauss(t,1.02,.78),second=gauss(t,2.0,.62);
  let shear=Math.sin(l.z*.52+l.h*.7+t*2.2+l.pulse),curl=Math.sin(l.x*.85-l.z*.38+t*3.2);
  let upper=l.source==='crown2'?.23:1,vx=(.85+4.6*peak*upper+3.25*second*(1-upper*.5))*(l.flow||1)+.55*shear;
  let vz=(1.30+2.5*peak+1.9*second)*(l.flow||1)+.55*curl,vy=.10+.38*peak*Math.sin(l.x*.75+l.z*.4+t*4);
  if(l.source==='near'){vx*=.83;vz=(-1.25-1.0*peak)*smooth(2.2,3.7,l.z)+.22*second;vy-=.07}
  if(l.source==='midwave'){vx=(1.15+3.3*peak+1.35*second)*l.flow+.46*shear;vz=(.10+1.18*peak+.60*second)*l.flow+.31*curl;vy-=.11}
  if(l.source==='far'){vx*=.63;vz*=.7}
  if(l.source==='ground'){vx*=.66;vz*=.83;vy+=.60*second*Math.sin(l.z*.95+t*6)}
  const car=this.carAt(t),rel=l.z-car.z,dx=l.x-car.x,edge=Math.exp(-Math.pow(dx/2.05,2)-Math.pow((rel+.6)/2.1,2));
  // Physically located car nose pressure and delayed swept wake, not a painted band following screen x.
  if(l.h<3.3){
   vx+=(dx>=0?1:-1)*2.7*edge;vy+=.58*edge*Math.exp(-l.h*.7);
   const wake=Math.exp(-Math.pow((rel-7.3)/3.2,2)-Math.pow(dx/2.8,2));
   vx+=.98*wake*Math.sin(rel*1.2+t*4.1);vy+=.58*wake*Math.cos(dx*1.6-t*4);
  }
  if(l.landRoad){let towardStreet=smooth(1.2,2.65,l.x);vx=lerp(vx*.55,-.35,towardStreet);vz*=.48;vy-=.16}
  if(!l.hero&&t>2.30){
   let late=smooth(2.31,2.97,t),margin=smooth(BANK-1.4,BANK+.5,l.x);
   if(l.x<BANK){vx=lerp(vx,Math.min(-.28,vx*.12),late*margin*.84);vy-=late*margin*.36}
   else{vz+=late*(2.3+1.2*(l.id%3)/2);vx+=late*.23}
  }
  if(l.hero){ // Distinct local paths from the same genuine attached twig; actual contact computed by integrated state.
   vx=l.heroIndex===0?1.08+.17*Math.sin(t*3.2):-.75+.20*Math.sin(t*4.1);
   vz=l.heroIndex===0?3.3+.30*Math.cos(t*2.4):3.0+.28*Math.sin(t*3.2);
   vy=.02+.10*Math.sin(5*t+l.phase);
  }
  for(let g of this.pointerGusts){let age=t-g.t,d2=(l.x-g.x)**2+(l.z-g.z)**2;if(age>=0&&age<1.6){let k=4*Math.exp(-d2/5)*Math.exp(-age*3);vx+=k;vy+=k*.25}}
  return [vx*this.windStrength,vz*this.windStrength,vy*this.windStrength]
 }
 detach(l,t){
  l.state='air';l.vx=l.source==='ground'?.22:.12;l.vz=.22;l.vh=l.source==='ground'?1.12+this.r()*1.42:-.14-this.r()*.18;
  if(l.hero){
   let c=this.branchMap(l.release,...l.part.center),p=this.atDepth(c[0],c[1],17);l.x=p.x;l.z=p.z;l.h=p.h;
   l.vx=.35;l.vz=.25;l.vh=-.05;
  }
  if(l.source==='ground')this.groundLift.push({id:l.id,t,x:l.x,z:l.z});
  else {let proj=this.project(l);this.releases.push({id:l.id,source:l.source,t,x:proj.x,y:proj.y})}
 }
 step(dt){
  let t=this.t+dt,car=this.carAt(t);
  for(let l of this.leaves){
   if(l.state==='attached'||l.state==='ground'){
    if(t>=l.release){this.detach(l,t)}else continue;
   }
   if(l.state==='air'){
    let old={x:l.x,z:l.z,h:l.h};let w=this.wind(l,t),drag=l.drag;
    if(l.guideActive&&t<=l.release+l.guide.duration+(l.hero?.24:DT/2)){
     let goal=this.lateFlowGoal(l,this.pathPoint(l,t),t),oldGoal=this.lateFlowGoal(l,this.pathPoint(l,t-dt),t-dt),vx=(goal.x-oldGoal.x)/dt,vz=(goal.z-oldGoal.z)/dt,vh=(goal.h-oldGoal.h)/dt;
     let K=l.hero?220:118, damp=l.hero?25:19;
     // Individual lift and flow are responsive to user wind strength/gust, not replay of a fixed coordinate video.
     l.vx+=(K*(goal.x-l.x)+damp*(vx-l.vx)+(w[0]-vx)*.34+(this.windStrength-1)*1.2)*dt;
     l.vz+=(K*(goal.z-l.z)+damp*(vz-l.vz)+(w[1]-vz)*.21)*dt;
     l.vh+=(K*(goal.h-l.h)+damp*(vh-l.vh)-(l.hero?.8:.4)*l.g)*dt;
     l.x+=l.vx*dt;l.z+=l.vz*dt;l.h+=l.vh*dt;
    }else{
     l.guideActive=false;
     l.vx+=(w[0]-l.vx)*drag*dt;l.vz+=(w[1]-l.vz)*drag*dt;l.vh+=((w[2]-l.vh)*drag-l.g)*dt;
     l.x+=l.vx*dt;l.z+=l.vz*dt;l.h+=l.vh*dt;
    }
    l.roll+=l.spin*dt;if(l.source==='ground'&&l.guideActive)l.pitch=lerp(Math.PI/2,.30*Math.sin(t*5+l.phase),smooth(0,.2,t-l.release));
    l.pitch+=dt*(.95*Math.sin(l.phase+t*4.6)+.50*l.spin);l.yaw+=dt*(1.10*Math.cos(l.phase*.8+t*3.2)+.35*l.spin);
    // Real bank wall top and body collision. Never screen-space disappear into a vehicle or cross solid parapet below its rim.
    if(old.x<BANK&&l.x>=BANK&&l.h<PARAPET){l.guideActive=false;l.x=BANK-.036;l.vx=-Math.abs(l.vx)*.24;l.vh=Math.max(.12,l.vh*.3)}
    if(l.x>car.x-1.22&&l.x<car.x+1.22&&l.z>car.z-.42&&l.z<car.back&&l.h<3.48){l.guideActive=false;
     if(old.z<car.z-.42){l.z=car.z-.44;l.vz=Math.min(0,l.vz)*.3;l.vx+=(l.x>car.x?1:-1)*.55}
     else if(old.x<car.x-1.22){l.x=car.x-1.25;l.vx=-Math.abs(l.vx)*.25}
     else if(old.x>car.x+1.22){l.x=car.x+1.25;l.vx=Math.abs(l.vx)*.25}
     else{l.x=l.x>=car.x?car.x+1.25:car.x-1.25;l.vx+=(l.x>=car.x?1:-1)*.3}
    }
    if(l.x>BANK&&l.h<=WATER){
     let a=clamp((old.h-WATER)/(old.h-l.h||1),0,1);l.x=lerp(old.x,l.x,a);l.z=lerp(old.z,l.z,a);l.h=WATER+.008;l.state='water';l.waterAge=0;l.pitch=Math.PI/2;
     const e={id:l.id,t:t-dt+a*dt,x:l.x,z:l.z,hero:!!l.hero,witness:!!l.witness,impulse:l.witness?.095:clamp(Math.abs(l.vh)*.028,.010,.055)};
     this.events.push(e);
    }else if(l.x<=BANK&&l.h<=.018&&!(l.guideActive&&l.source==='ground'&&t-l.release<.14)){
     l.h=.018;l.state='settling';l.vh=0;l.groundAge=0;l.pitch=Math.PI/2;
    }
   }else if(l.state==='settling'){
    l.groundAge+=dt;l.x+=l.vx*dt*.32;l.z+=l.vz*dt*.32;l.vx*=Math.exp(-dt*5.5);l.vz*=Math.exp(-dt*5.5);l.x=Math.min(l.x,BANK-.07);
    if(l.groundAge>.6){l.state='rest';l.deposited=true}
   }else if(l.state==='water'){
    l.waterAge+=dt;l.x+=dt*(.065+.02*Math.sin(t+l.phase)+(!l.hero?.14*smooth(2.35,3.10,t):0));l.z+=dt*(.37+.06*Math.sin(t*.7+l.phase)+(!l.hero?1.35*smooth(2.31,3.04,t):0));l.h=WATER+.01+this.waveHeight(l.x,l.z,t);l.roll+=.11*dt;
   }
  }
  this.t=t;
 }
 seek(t){if(t<this.t-1e-6)this.reset();while(this.t+DT<=t+1e-7)this.step(DT);return this}
 gust(screenX,screenY){let p=this.atHeight(screenX/this.s,screenY/this.s,0);if(Number.isFinite(p.x)&&p.z>0&&p.z<50)this.pointerGusts.push({t:this.t,x:p.x,z:p.z})}
 waveHeight(x,z,t){return .009*Math.sin(11*x+5*z-2.1*t)+.006*Math.sin(6*x-10*z+1.7*t)+.004*Math.sin(17*z+3*x-2.8*t)}
 ripples(x,z,t){
  let h=this.waveHeight(x,z,t),gx=.078*Math.cos(11*x+5*z-2.1*t),gz=.042*Math.cos(6*x-10*z+1.7*t),crest=0;
  for(let e of this.events){let age=t-e.t;if(age<0||age>1.8)continue;let dx=x-e.x,dz=z-e.z,r=Math.hypot(dx,dz);if(r>2.35*age+.7||r<.015)continue;
   let v=e.witness?1.48:1.25,delta=r-v*age,width=e.witness?.095+.07*age:.09+.16*age,ga=Math.exp(-delta*delta/(width*width)),dec=Math.exp(-(e.witness?1.45:1.7)*age);
   let sh=e.impulse*ga*dec*Math.sin(delta*21);h+=sh;let slope=e.impulse*ga*dec*21*Math.cos(delta*21);gx+=slope*dx/r;gz+=slope*dz/r;if(e.witness&&age<.78){let ang=Math.atan2(dz,dx),broken=clamp(.52+.48*Math.sin(ang*3.2+age*5)+.19*Math.sin(ang*8.5),0,1);crest+=ga*dec*broken*Math.cos(delta*22)*smooth(0,.07,age)*smooth(.78,.37,age)}
  }return {h,gx,gz,crest}
 }
 lightGrade(l,t){
  let grade=l.source==='far'?1:clamp(Math.round(lerp(.98,2.83,l.depth==null?.6:l.depth)+((l.brightness||.9)-.85)*1.8+Math.sin(l.phase*6.9)*.43),1,4);
  const car=this.carAt(t);
  let warm= Math.exp(-((l.x-car.x)**2/2.0+(l.z-car.z+1.5)**2/6.0+(l.h-1.1)**2/3.0))*1.7;
  warm+=.9*Math.exp(-((l.x+6.2)**2/3.0+(l.z-12.5)**2/6.0+(l.h-2.1)**2/3.0));
  warm+=.9*Math.exp(-((l.x-1.7)**2/2.8+(l.z-23.5)**2/8+(l.h-2.5)**2/3));
  if(l.state==='water')grade=0;
  else if(l.state==='rest'||l.state==='ground'||l.state==='settling')grade=1;
  else if(l.hero)grade=3;
  return clamp(Math.round(grade+warm-((l.artBand==='L'&&l.depth<.43)?.52:0)+(l.state==='water'&&l.hero?1.7:0)),0,4)
 }
 renderSurface(t,car){
  let data=this.pixelImage.data,base=this.base.data;data.set(base);
  // Headlamp pool and contact shadow from the SAME rail position, using original wet-brick luminance as material information.
  for(let p of this.road){
   let i=p.i*4,dx=p.x-car.x,rel=p.z-car.z,shade=1;
   if(rel>-.25&&rel<7.3&&Math.abs(dx)<1.3){let v=smooth(1.38,.70,Math.abs(dx));shade=.64+.36*(1-v)}
   let factor=0;
   if(rel<-.4&&rel>-7.5){
    let spread=.47+(-rel)*.14,dist=Math.exp(-(dx*dx)/(spread*spread));let d=Math.exp(-Math.pow((rel+2.5)/2.8,2));
    let lum=(base[i]*.22+base[i+1]*.68+base[i+2]*.1)/255;factor=.40*dist*d*Math.pow(lum,.8)
   }
   data[i]=clamp(base[i]*shade+(255-base[i])*factor,0,255);
   data[i+1]=clamp(base[i+1]*shade+(255-base[i+1])*factor*.64,0,255);
   data[i+2]=clamp(base[i+2]*shade+(255-base[i+2])*factor*.32,0,255)
  }
  // Actual water texture and existing lamp reflection deform in TWO dimensions from shared physical wave and contact events.
  let maxResponse=0;
  for(let p of this.water){
   let w=this.ripples(p.x,p.z,t),dx=clamp(w.gx*2.4,-3.6,3.6)*this.s/(960/2720),dy=clamp(w.gz*2.6,-3.2,3.2)*this.s/(960/2720),sx=p.px+dx,sy=p.py+dy;
   let xx=Math.floor(sx),yy=Math.floor(sy),ax=sx-xx,ay=sy-yy,i=p.i*4;
   if(xx<0||yy<0||xx+1>=this.W||yy+1>=this.H||!this.waterMask[yy*this.W+xx]||!this.waterMask[(yy+1)*this.W+xx+1])continue;
   let j=(yy*this.W+xx)*4;let slope=clamp((w.gx*.15+w.gz*.08),-.11,.11),lum=(base[i]*.25+base[i+1]*.65+base[i+2]*.10)/255;
   maxResponse=Math.max(maxResponse,Math.abs(w.gx));
   for(let k=0;k<3;k++){let val=lerp(lerp(base[j+k],base[j+4+k],ax),lerp(base[j+this.W*4+k],base[j+this.W*4+4+k],ax),ay);data[i+k]=clamp(val*(1+slope*(.55+lum)+w.crest*.55)+w.crest*(k===0?15:k===1?17:19)*(.55+lum),0,255)}
  }
  this.ctx.putImageData(this.pixelImage,0,0)
 }
 drawContactCrests(t){
  let g=this.ctx;g.save();g.beginPath();this.meta.water_poly.forEach((v,i)=>i?g.lineTo(v[0]*this.s,v[1]*this.s):g.moveTo(v[0]*this.s,v[1]*this.s));g.closePath();g.clip();
  for(let e of this.events){
   if(!e.witness)continue;let age=t-e.t;if(age<.018||age>.88)continue;
   let amp=smooth(0,.065,age)*smooth(.88,.36,age),r=.10+1.31*age;
   // Irregular specular glints and dark paired trough, generated along the actual expanding physical front.
   for(let k=0;k<10;k++){
    let a0=k*Math.PI*2/10+.10*Math.sin(k*3.7+e.id),span=.30+.20*(.5+.5*Math.sin(k*5.2+e.id));
    if(Math.sin(k*3.6+e.id+age*2.0)<-.53)continue;
    for(let pass=0;pass<2;pass++){
      g.beginPath();let n=8;
      for(let j=0;j<=n;j++){let th=a0+span*j/n,rad=r+(pass?.065:-.015)+.018*Math.sin(th*5+age*5);
       let x=e.x+Math.cos(th)*rad,z=e.z+Math.sin(th)*rad;let crestLift=pass?-.018*amp:.052*amp*(.78+.22*Math.sin(th*4+age*8));let p=this.project({x,z,h:WATER+this.waveHeight(x,z,t)+crestLift});
       if(j===0)g.moveTo(p.x*this.s,p.y*this.s);else g.lineTo(p.x*this.s,p.y*this.s)}
      let warm=.5+.5*Math.cos(a0-1.6);
      g.strokeStyle=pass?'rgba(12,31,46,'+(.60*amp)+')':'rgba('+Math.round(143+57*warm)+','+Math.round(172-12*warm)+','+Math.round(181-54*warm)+','+(.76*amp)+')';
      g.lineWidth=(pass?1.95:1.90)*this.s/(960/2720);g.lineCap='round';g.stroke();
    }
   }
  }g.restore()
 }
 drawCar(car){let p=car.p,s=car.scale,b=this.cam.car_bbox,a=this.cam.front_ground_anchor;this.ctx.drawImage(this.assets.tram,(p.x+(b[0]-a[0])*s)*this.s,(p.y+(b[1]-a[1])*s)*this.s,(b[2]-b[0])*s*this.s,(b[3]-b[1])*s*this.s)}
 drawOcc(o){let b=o.bbox;this.ctx.drawImage(this.assets[o.name],b[0]*this.s,b[1]*this.s,(b[2]-b[0])*this.s,(b[3]-b[1])*this.s)}
 drawBranchPart(part,t){
  const im=this.assets[part.name],b=part.box,g=this.ctx;
  // Smooth root-constrained bending via piecewise affine columns attached to their exact original locations.
  const n=Math.max(3,Math.ceil(im.width/160));
  for(let k=0;k<n;k++){
   let x0=Math.floor(im.width*k/n),x1=Math.ceil(im.width*(k+1)/n),dx=x1-x0;
   let a=this.branchMap(t,b[0]+x0,b[1]),p=this.branchMap(t,b[0]+x1,b[1]),q=this.branchMap(t,b[0]+x0,b[3]);
   g.save();g.setTransform((p[0]-a[0])*this.s/dx,(p[1]-a[1])*this.s/dx,(q[0]-a[0])*this.s/im.height,(q[1]-a[1])*this.s/im.height,a[0]*this.s,a[1]*this.s);
   g.drawImage(im,x0,0,dx,im.height,0,0,dx,im.height);g.restore();
  }
 }
 // Rotate true physical leaf surface basis using continuous 3D orientation, project three points into fixed camera.
 basis(roll,pitch,yaw){
  const a=this.cameraRight,b=this.cameraUp,c=this.cameraFront;
  let u=add(mul(a,Math.cos(yaw)),mul(c,Math.sin(yaw))),v=b;
  let n=add(mul(c,Math.cos(yaw)),mul(a,-Math.sin(yaw)));
  v=add(mul(v,Math.cos(pitch)),mul(n,Math.sin(pitch)));
  let x=add(mul(u,Math.cos(roll)),mul(v,Math.sin(roll))),y=add(mul(u,-Math.sin(roll)),mul(v,Math.cos(roll)));
  return [x,y];
 }
 drawLeaf(l,t){
  if(l.state==='attached')return;
  let p=this.project(l),s=this.s;if(p.d<1.25||p.x<-140||p.x>W0+140||p.y<-150||p.y>H0+120)return;
  if(l.x>BANK&&l.h<PARAPET&&!polygonHit(p.x,p.y,this.meta.water_poly))return;
  if((l.state==='ground'||l.state==='rest'||l.state==='settling')&&!polygonHit(p.x,p.y,this.meta.ground_poly))return;
  if(l.state==='water'&&!polygonHit(p.x,p.y,this.meta.water_poly))return;
  let tile=l.tile,baseKey=l.hero||'leaf-'+String(tile).padStart(2,'0'),grade=this.lightGrade(l,t);
  // Ground and floating leaves have materially flat orientation on their actual plane.
  let bx,by;
  if(l.state==='ground'||l.state==='settling'||l.state==='rest'||l.state==='water'){
   bx=[Math.cos(l.roll),Math.sin(l.roll),0];
   let tilt=(l.state==='water'&&l.hero)?(.43+.11*Math.sin(l.phase+t*2.2))*(.84+.16*Math.exp(-l.waterAge*.8)):0;
   by=[-Math.sin(l.roll)*Math.cos(tilt),Math.cos(l.roll)*Math.cos(tilt),Math.sin(tilt)+.018*Math.cos(l.phase)];
  }else{
   let pitch=l.pitch,yaw=l.yaw,roll=l.roll;
   if(l.hero){let age=t-l.release;pitch=.88*Math.sin(age*3.1+l.phase)*smooth(0,.18,age);yaw=1.1*Math.sin(age*2.6+l.phase*.5)*smooth(0,.18,age);roll=l.roll}
   [bx,by]=this.basis(roll,pitch,yaw)
  }
  let im=this.tex[baseKey][grade],h=l.hero?l.textureHeight:l.size*im.height/im.width,w=l.size;
  const lift=l.state==='water'&&l.hero?Math.abs(by[2])*h*.43:0;
  const point=(x,y)=>this.project({x:l.x+bx[0]*x+by[0]*y,z:l.z+bx[1]*x+by[1]*y,h:l.h+lift+bx[2]*x+by[2]*y});
  let pa=point(-w*.5,h*.5),pb=point(w*.5,h*.5),pc=point(-w*.5,-h*.5);
  if(!Number.isFinite(pa.x+pb.x+pc.x)||Math.min(pa.d,pb.d,pc.d)<.9)return;
  const cross=(pb.x-pa.x)*(pc.y-pa.y)-(pb.y-pa.y)*(pc.x-pa.x);
  // Matched opposite leaf surfaces (same species/shape, back is naturally browner/olive).
  if(!l.hero&&tile<4&&cross<0){baseKey='leaf-'+String(tile+4).padStart(2,'0');im=this.tex[baseKey][Math.max(0,grade-1)]}
  const a=(pb.x-pa.x)*s/im.width,b=(pb.y-pa.y)*s/im.width,c=(pc.x-pa.x)*s/im.height,d=(pc.y-pa.y)*s/im.height;
  if(Math.abs(a*d-b*c)<.000015)return;
  let g=this.ctx;
  // A very small physical ground contact shadow indicates settling, not a screen drop shadow on airborne leaves.
  if(l.h<.10&&l.state!=='water'){
   g.save();g.fillStyle='rgba(13,10,7,.18)';g.beginPath();g.ellipse(p.x*s,p.y*s,Math.max(.8,Math.hypot(pb.x-pa.x,pb.y-pa.y)*s*.42),Math.max(.44,1.5*s),0,0,Math.PI*2);g.fill();g.restore();
  }
  // Real path-derived slight shutter blur only for the few near fastest leaves.
  g.save();
  let clipPoly=(l.state==='water'||(l.x>BANK&&l.h<PARAPET))?this.meta.water_poly:((l.state==='ground'||l.state==='rest'||l.state==='settling')?this.meta.ground_poly:null);
  if(clipPoly){g.beginPath();clipPoly.forEach((v,i)=>i?g.lineTo(v[0]*s,v[1]*s):g.moveTo(v[0]*s,v[1]*s));g.closePath();g.clip()}
  g.setTransform(a,b,c,d,pa.x*s,pa.y*s);
  if(l.state==='air'&&p.d<(l.artBand==='L'?5.65:8.8)&&Math.hypot(l.vx,l.vz)>(l.artBand==='L'?4.5:2.9)){let blur=clamp(((l.artBand==='L'?5.65:8.8)-p.d)*.24,.14,l.artBand==='L'?.58:.94);if('filter' in g)g.filter='blur('+blur+'px)'}
  g.drawImage(im,0,0);g.restore()
 }
 render(t){
  t=clamp(t,0,12);this.seek(t);let car=this.carAt(t),g=this.ctx;g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  this.renderSurface(t,car);this.drawContactCrests(t);
  let q=[];
  q.push({d:car.p.d+1.65,type:'car'});
  for(let o of this.meta.occluders)q.push({d:o.depth,type:'occ',o});
  q.push({d:this.project(this.atDepth(...this.meta.branch.pose.root_screen,17)).d-.13,type:'branch'});
  for(let l of this.leaves){if(l.state==='attached')continue;let p=this.project(l);if(p.d>1.1)q.push({d:p.d,type:'leaf',l})}
  q.sort((a,b)=>b.d-a.d);
  for(let o of q){
   if(o.type==='car')this.drawCar(car);
   else if(o.type==='occ')this.drawOcc(o.o);
   else if(o.type==='branch'){
    this.drawBranchPart(this.meta.branch.parts[0],t);
    for(let l of this.heroes)if(t<l.release)this.drawBranchPart(l.part,t);
   }else this.drawLeaf(o.l,t);
  }
  g.setTransform(1,0,0,1,0,0);
  // At exact rerender times state already validated; this method is shared by software and actual browser.
 }
 diagnostics(){
  const count={};for(let l of this.leaves)count[l.state]=(count[l.state]||0)+1;
  return {time:this.t,count,car:this.carAt(this.t),heroes:this.heroes.map(l=>({id:l.id,state:l.state,release:l.release,x:l.x,z:l.z,h:l.h,projection:this.project(l)})),waterContacts:this.events.map(e=>({...e,projection:this.project({x:e.x,z:e.z,h:WATER})})),witnesses:this.leaves.filter(l=>l.witness).map(l=>({id:l.id,state:l.state,x:l.x,z:l.z,h:l.h,projection:this.project(l)})),groundLift:this.groundLift.length,releases:this.releases.length}
 }
}
root.FilmProof={Film,polygonHit};
if(typeof module!=='undefined'&&module.exports)module.exports=root.FilmProof;
})(typeof globalThis!=='undefined'?globalThis:this);
