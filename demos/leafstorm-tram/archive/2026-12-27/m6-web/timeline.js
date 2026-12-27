/* M6: one live wide Film state and one live M5C Shot, shared real clock.
 * View changes never reset either state. No video, no recorded frame arrays.
 */
(function(root){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=t=>{t=clamp(t,0,1);return t*t*t*(10+t*(-15+6*t))};
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const nearRigPromise=()=>fetch('near/assets/rig.json').then(x=>{if(!x.ok)throw Error('near rig');return x.json()});
const image=url=>new Promise((yes,no)=>{const a=new Image();a.onload=()=>yes(a);a.onerror=()=>no(Error('asset '+url));a.src=url});
function bridge(t){let r=smooth((t-4.28)/1.52),width=390*Math.exp(-r*Math.log(390/135)),left=390-width,top=96*left/255;return [left,top,width,width*9/16]}
function viewAt(t){return t<4?'wide':t<6?'bridge':t<10?'near':'return'}
function mapWet(f,X,Y,Z){let u=195+325*X/Z,v=16+325*.573/Z,sy=900+2.1*v,sx=2179+1.34*(sy-1000)+(u-(99+.32*(v-52)))*1.63;let p=f.atHeight(sx,sy,-.53);p.h+=Y;return p}
function drawMesh(f,rig,coords){
 const g=f.ctx,s=f.s,im=f.tex['hero-b'][1],srcW=f.assets['hero-b'].width,srcH=f.assets['hero-b'].height;
 const p=coords.map(v=>{let q=f.project(mapWet(f,...v));return[q.x*s,q.y*f.H/1530]});
 const u=rig.uv.map(v=>[v[0]*im.width/srcW,v[1]*im.height/srcH]);
 g.save();g.beginPath();f.meta.water_poly.forEach((v,i)=>i?g.lineTo(v[0]*s,v[1]*f.H/1530):g.moveTo(v[0]*s,v[1]*f.H/1530));g.closePath();g.clip();
 for(const ids of rig.tri){let[a,b,c]=ids.map(i=>p[i]),[A,B,C]=ids.map(i=>u[i]),bx=B[0]-A[0],by=B[1]-A[1],cx=C[0]-A[0],cy=C[1]-A[1],den=bx*cy-by*cx;if(Math.abs(den)<1e-8)continue;
  let dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],m00=(dx*cy-ex*by)/den,m01=(-dx*cx+ex*bx)/den,m10=(dy*cy-ey*by)/den,m11=(-dy*cx+ey*bx)/den;
  if(Math.abs(m00*m11-m01*m10)<1e-10)continue;let tx=a[0]-m00*A[0]-m01*A[1],ty=a[1]-m10*A[0]-m11*A[1];
  g.save();g.beginPath();g.moveTo(...a);g.lineTo(...b);g.lineTo(...c);g.closePath();g.clip();g.setTransform(m00,m10,m01,m11,tx,ty);g.drawImage(im,0,0);g.restore();
 }g.restore();
}
class Timeline{
 static async create(wideDisplay,nearCanvas,{desktop=false}={}){
  const meta=await fetch('wide/assets/meta.json').then(x=>{if(!x.ok)throw Error('wide meta');return x.json()}),rig=await nearRigPromise(),assets={};
  const names=['plate','tram',...meta.leafs.map(l=>'leaf-'+String(l.id).padStart(2,'0')),...meta.branch.parts.map(p=>p.name),...meta.occluders.map(o=>o.name)];
  const shaders=['screen.vert','water.frag','mesh.vert','mesh.frag'];
  const imgs=['dry-background.png','water-mask.png','reflection-above-water.png','branch-combined.png','leaf-rig.png'];
  await Promise.all(names.map(async n=>assets[n]=await image('wide/assets/'+n+(n==='plate'?'.jpg':'.png'))));
  const [src,img]=await Promise.all([Promise.all(shaders.map(n=>fetch('near/'+n).then(x=>x.text()))),Promise.all(imgs.map(n=>image('near/assets/'+n)))]);
  return new Timeline(wideDisplay,nearCanvas,desktop,meta,rig,assets,src,img);
 }
 constructor(wideDisplay,nearCanvas,desktop,meta,rig,assets,src,img){
  this.wideDisplay=wideDisplay;this.nearCanvas=nearCanvas;this.desktop=desktop;this.meta=meta;this.rig=rig;this.displayCtx=wideDisplay.getContext('2d');this.renderer=new M5Renderer(nearCanvas,rig,src,img);
  this.film=new FilmProof.Film(canvas(390,219),assets,meta,canvas);
  this.targets={low:this.captureTarget()};
  // Prepare both raster targets before playback; world state and leaf objects are one
  // permanent Film; this only swaps raster cache and canvas, never recreates actors.
  this.film.canvas=canvas(960,540);this.film.ctx=this.film.canvas.getContext('2d');this.film.W=960;this.film.H=540;this.film.s=960/2720;this.film.calibratePixels();this.targets.high=this.captureTarget();this.target='high';
  this.useTarget('low');this.originalIds=this.film.leaves.map(l=>l.id);
  this.reset();
 }
 captureTarget(){let f=this.film;const o={};for(let k of ['canvas','ctx','W','H','s','base','pixelImage','road','water','roadMask','waterMask'])o[k]=f[k];o.roadByZ=[...f.road].sort((a,b)=>a.z-b.z);o.waterByX=[...f.water].sort((a,b)=>a.px-b.px);o.roadScratch=[];o.waterScratch=[];o.activeScratch=[];return o}
 useTarget(name){if(this.target===name)return;Object.assign(this.film,this.targets[name]);this.target=name}
 reset(){this.film.windStrength=1;this.film.reset();this.shot=new M5Physics.Shot(this.rig);this.t=0;this.lastNear=null;this.contact=null;this.wideInput=0;this.nearInput=0;this.lifted=new Map();this.lastWideGesture=-99;this.windBoost=0;this.proxy=null;this.view='wide';this.totalSteps=0}
 seek(t){t=clamp(t,0,12);if(t<this.t-1e-6)this.reset();
  // Advance exactly once per real time, even in the inactive view. User wind tails decay
  // and no new actors are invented. Original dormant state hashes remain reproducible.
  let dt=Math.max(0,t-this.t);this.windBoost*=Math.exp(-2.5*dt);this.film.windStrength=1+this.windBoost;this.film.pointerGusts=this.film.pointerGusts.filter(q=>t-q.t<=1.6).slice(-8);
  this.film.seek(t);this.totalSteps++;
  if(t>=6){this.lastNear=this.shot.advance(t-6);if(this.shot.event&&!this.contact)this.contact={id:'right-bank-C2-b-M3b',globalTime:6+this.shot.event.t,local:this.shot.event}}
  this.t=t;this.view=viewAt(t);return this;
 }
 // Input in the actual visible view and source viewport, never a global invisible replay.
 wind(u,v,dx=0,dy=0,amount=.55){
  u=clamp(u,0,1);v=clamp(v,0,1);let t=this.t;
  if(this.view==='near'){this.shot.addWind(u*390,v*220,dx,dy,amount);this.nearInput++;return}
  let f=this.film,src=this.view==='bridge'?bridge(t):[0,0,390,220],x=(src[0]+u*src[2])*f.W/390,y=(src[1]+v*src[3])*f.H/220;
  let prev=f.pointerGusts.length;f.gust(x,y);
  if(f.pointerGusts.length>prev){
   f.pointerGusts=f.pointerGusts.filter(q=>t-q.t<=1.6).slice(-8);
   this.wideInput++;this.windBoost=Math.min(.16,this.windBoost+.06*amount);
   // A deliberate drag may stir a few nearby, genuinely existing settled leaves in late
   // wide view. All preserve their original identifiers; never replay the main storm.
   if((Math.abs(dx)+Math.abs(dy)>.35)&&t-this.lastWideGesture>.24){
    const p=f.pointerGusts.at(-1),eligible=f.leaves.filter(l=>l.state==='rest'&&Math.hypot(l.x-p.x,l.z-p.z)<1.15&&t-(this.lifted.get(l.id)||-99)>1.8).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z)).slice(0,4);
    for(let l of eligible){l.state='air';l.guideActive=false;l.vx=.22+.35*dx;l.vz=.15;l.vh=.77+.25*amount;l.h=.035;l.deposited=false;this.lifted.set(l.id,t)}
    this.lastWideGesture=t;
   }
  }
 }
 drawWide(t){
  let f=this.film,high=this.desktop||t>=4;this.useTarget(high?'high':'low');let nearProxy=null;
  // Exact work exclusion only: renderSurface resets pixels from its unchanged base.
  // Its original road formula is an identity outside these actual car-light support
  // ranges; its ripples already skip expired events. At bridge, only the visible
  // digital crop (+ interpolation guard) is sampled. Full state arrays are restored
  // immediately after drawing. No simulation, image, optical or frame-time shortcut.
  const originalSurface=f.renderSurface;const view=this.view==='bridge'?bridge(t):null,fac=f.W/390;
  let roi=view?[Math.max(0,view[0]*fac-6),Math.max(0,view[1]*fac-6),Math.min(f.W,(view[0]+view[2])*fac+6),Math.min(f.H,(view[1]+view[3])*fac+6)]:null;
  f.renderSurface=function(tm,car){
   if(tm<4&&this.W<960)return originalSurface.call(this,tm,car);
   const road=this.road,water=this.water,events=this.events,W=this.W,ctx=this.ctx,put=ctx.putImageData;
   const lower=(a,value,key)=>{let l=0,r=a.length;while(l<r){let m=(l+r)>>1;if(a[m][key]<value)l=m+1;else r=m}return l};
   let active=this.activeScratch,rr=this.roadScratch,ww=this.waterScratch,an=0,rn=0,wn=0;
   for(let e of events)if(tm-e.t>=0&&tm-e.t<=1.8)active[an++]=e;active.length=an;this.events=active;
   // Original independent per-pixel road equations have bounded support in Z; sorted
   // static indexes locate their candidate range directly instead of allocating+scanning
   // the entire 85k pixel table every frame. Pixel writes commute (each address distinct).
   const sorted=this.roadByZ;let lo=lower(sorted,car.z-7.5,'z');
   for(let i=lo;i<sorted.length;++i){let p=sorted[i],rel=p.z-car.z,dx=p.x-car.x;if(rel>=7.3)break;
    if(!((rel>-.25&&rel<7.3&&Math.abs(dx)<1.3)||(rel<-.4&&rel>-7.5)))continue;
    if(roi){let x=p.i%W,y=Math.floor(p.i/W);if(x<roi[0]||x>=roi[2]||y<roi[1]||y>=roi[3])continue;}rr[rn++]=p;
   }rr.length=rn;this.road=rr;
   if(roi){
    let w=this.waterByX,i=lower(w,roi[0],'px');for(;i<w.length&&w[i].px<roi[2];i++){let p=w[i];if(p.py>=roi[1]&&p.py<roi[3])ww[wn++]=p;}ww.length=wn;this.water=ww;
    // Dirty-rectangle upload includes the exact crop and interpolation guard.
    // Future visible pixels are always refreshed; outside pixels are never sampled.
    let x=Math.floor(roi[0]),y=Math.floor(roi[1]),rw=Math.ceil(roi[2])-x,rh=Math.ceil(roi[3])-y;
    ctx.putImageData=function(im,dx,dy){return put.call(this,im,dx,dy,x,y,rw,rh)};
   }
   try{return originalSurface.call(this,tm,car)}finally{this.road=road;this.water=water;this.events=events;ctx.putImageData=put}
  };
  try{
  if(t>=10&&this.lastNear&&this.shot.status==='wet'){
   let[P,pose]=this.lastNear,q=mapWet(f,...P),coord=M5Physics.geometry(this.rig,this.rig.uv,P,pose);
   const p=f.project(q),inside=FilmProof.polygonHit(p.x,p.y,this.meta.water_poly);nearProxy={id:'right-bank-C2-b-M3b',x:q.x,z:q.z,h:q.h,pixel:[p.x*390/2720,p.y*220/1530],visible:inside,insideOriginalWater:inside,reason:inside?'visible-water':'continues in actual near state; outside original visible water polygon'};if(inside){
     const proxy={id:'right-bank-C2-b-M3b',...q,state:'water',source:'local-near-proxy'};
     const orig=f.drawLeaf,n=f.leaves.length;f.leaves.push(proxy);
     // Rig is captured without any actor duplication; the proxy exists only for draw sorting.
     const rig=this.rig;f.drawLeaf=function(l,t){if(l.id===proxy.id)drawMesh(this,rig,coord);else orig.call(this,l,t)};
     try{f.render(t)}finally{f.drawLeaf=orig;if(f.leaves.pop().id!==proxy.id||f.leaves.length!==n)throw Error('wide actor count changed')}
     
   }else f.render(t);
  }else f.render(t);
  }finally{f.renderSurface=originalSurface}
  this.proxy=nearProxy;
  const g=this.displayCtx,W=this.wideDisplay.width,H=this.wideDisplay.height;g.setTransform(1,0,0,1,0,0);g.fillStyle='#000';g.fillRect(0,0,W,H);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  if(this.view==='bridge'){let b=bridge(t),s=f.W/390;g.drawImage(f.canvas,b[0]*s,b[1]*s,b[2]*s,b[3]*s,0,0,W,H)}
  else if(this.target==='low')g.drawImage(f.canvas,0,0,W,H*(219/220));
  else g.drawImage(f.canvas,0,0,W,H);
 }
 draw(t){this.seek(t);if(this.view==='near'){this.wideDisplay.hidden=true;this.nearCanvas.hidden=false;this.renderer.draw(this.shot,t-6)}else{this.nearCanvas.hidden=true;this.wideDisplay.hidden=false;this.drawWide(t)}return this}
 activeCanvas(){return this.view==='near'?this.nearCanvas:this.wideDisplay}
 diagnostics(){
  let f=this.film,counts={};for(let l of f.leaves)counts[l.state]=(counts[l.state]||0)+1;
  let ids=f.leaves.map(x=>x.id);const c=f.carAt(this.t);
  let samples=f.leaves.filter((l,i)=>i%31===0||l.hero).map(l=>({id:l.id,state:l.state,x:l.x,z:l.z,h:l.h}));
  return{t:this.t,view:this.view,wideTime:f.t,wideIdCount:ids.length,wideIDsSame:ids.length===this.originalIds.length&&ids.every((id,i)=>id===this.originalIds[i]),wideLeafStates:counts,wideSample:samples,carWorldZ:c.z,wideInput:this.wideInput,nearInput:this.nearInput,liftedCount:this.lifted.size,wideGusts:f.pointerGusts.length,near:this.t>=6?this.shot.diagnostics(this.t-6):null,nearGlobalContact:this.contact,proxy:this.proxy,framesWithClock:this.totalSteps,desktop:this.desktop,renderTarget:this.target};
 }
}
root.M6Timeline=Timeline;root.M6Bridge=bridge;
})(window);
