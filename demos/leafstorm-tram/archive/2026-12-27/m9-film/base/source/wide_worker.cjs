/* Persistent wide renderer. Every timeline frame calls seek, even while invisible;
   only scene selection determines whether to render. No MP4 or recorded motion is loaded. */
'use strict';
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const path=require('path'),fs=require('fs'),readline=require('readline'),assert=require('node:assert/strict'),crypto=require('crypto');
const base=path.join(__dirname,'engines/wide'),{Film,polygonHit}=require(base+'/film-unclamped.js'),meta=JSON.parse(fs.readFileSync(base+'/assets/meta.json'));
const sha=o=>crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex');
const WATER=-.53;
function mapWet(f,X,Y,Z){
 const u=195+325*X/Z,v=16+325*.573/Z,sy=900+2.1*v,sx=2179+1.34*(sy-1000)+(u-(99+.32*(v-52)))*1.63;
 const p=f.atHeight(sx,sy,WATER);p.h+=Y;return p;
}
function drawMesh(f,mesh){
 const g=f.ctx,s=f.s,im=f.tex['hero-b'][1],srcW=f.assets['hero-b'].width,srcH=f.assets['hero-b'].height;
 // Same wet leaf geometry reconstructed by local engine's UV mesh; approximate cross-camera
 // mapping preserves actual approved local-to-A alignment, not a metrically unified 3D set.
 const p=mesh.position.map(v=>{let q=f.project(mapWet(f,...v)); return [q.x*s,q.y*(f.H/1530)]});
 const u=mesh.uv.map(v=>[v[0]*im.width/srcW,v[1]*im.height/srcH]);
 g.save();g.beginPath();meta.water_poly.forEach((v,i)=>i?g.lineTo(v[0]*s,v[1]*f.H/1530):g.moveTo(v[0]*s,v[1]*f.H/1530));g.closePath();g.clip();
 // At phone size the plate is only a few pixels. Affine triangle UVs after the actual
 // perspective projection; shared triangle edges are minimally overdrawn to suppress seams.
 for(const ids of mesh.tri){
  const [a,b,c]=ids.map(i=>p[i]),[A,B,C]=ids.map(i=>u[i]);
  const bx=B[0]-A[0],by=B[1]-A[1],cx=C[0]-A[0],cy=C[1]-A[1],den=bx*cy-by*cx;
  if(Math.abs(den)<1e-8)continue;const d0=[b[0]-a[0],b[1]-a[1]],d1=[c[0]-a[0],c[1]-a[1]];
  const m00=(d0[0]*cy-d1[0]*by)/den,m01=(-d0[0]*cx+d1[0]*bx)/den,m10=(d0[1]*cy-d1[1]*by)/den,m11=(-d0[1]*cx+d1[1]*bx)/den;
  const tx=a[0]-m00*A[0]-m01*A[1],ty=a[1]-m10*A[0]-m11*A[1];
  if(Math.abs(m00*m11-m01*m10)<1e-10)continue;
  g.save();g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(c[0],c[1]);g.closePath();g.clip();
  g.setTransform(m00,m10,m01,m11,tx,ty);g.drawImage(im,0,0);g.restore();
 }g.restore();
}
function render(f,t,mesh){
 if(!mesh){f.render(t);return null}
 const ct=mapWet(f,...mesh.center);const p=f.project(ct),wet={id:'right-bank-C2-b-M3b',...ct,state:'water',source:'local-near-proxy'};
 const orig=f.drawLeaf,oldCount=f.leaves.length;
 assert(polygonHit(p.x,p.y,meta.water_poly),'mapped wet leaf center outside wide water');
 f.leaves.push(wet);f.drawLeaf=function(l,t){if(l.id===wet.id)drawMesh(this,mesh);else orig.call(this,l,t)};
 // Already seeked to t; render's repeat seek has no elapsed simulation.
 try{f.render(t)}finally{f.drawLeaf=orig;assert.equal(f.leaves.pop().id,wet.id);assert.equal(f.leaves.length,oldCount)}
 return {id:wet.id,x:ct.x,z:ct.z,h:ct.h,widePixel:[p.x*390/2720,p.y*220/1530],insideWater:true};
}
(async()=>{
 const assets={};for(const file of fs.readdirSync(base+'/assets'))if(/\.(png|jpg)$/.test(file))assets[path.parse(file).name]=await loadImage(base+'/assets/'+file);
 const make=(w,h)=>new Film(createCanvas(w,h),assets,meta,(w,h)=>createCanvas(w,h));
 const hi=make(960,540),lo=make(390,219),ids=hi.leaves.map(l=>l.id),initial=sha(ids);
 let latest=-1;console.log(JSON.stringify({ready:true,leaves:ids.length,initialIdSha:initial}));
 const lines=readline.createInterface({input:process.stdin,crlfDelay:Infinity});
 for await(const line of lines){
  const a=JSON.parse(line);if(a.exit){break}
  const {i,t,renderHi,renderLo,hiPath,loPath,mesh}=a;assert.equal(i,latest+1);latest=i;assert.equal(t,i/24);
  hi.seek(t);lo.seek(t);assert.equal(sha(hi.leaves.map(l=>l.id)),initial);assert.equal(sha(lo.leaves.map(l=>l.id)),initial);
  const fullHi=sha({t:hi.t,leaves:hi.leaves,events:hi.events,releases:hi.releases,groundLift:hi.groundLift});
  const fullLo=sha({t:lo.t,leaves:lo.leaves,events:lo.events,releases:lo.releases,groundLift:lo.groundLift});
  assert.equal(fullHi,fullLo);
  let proxy=null;
  if(renderHi){proxy=render(hi,t,mesh);fs.writeFileSync(hiPath,hi.canvas.toBuffer('image/png'))}
  if(renderLo){render(lo,t,null);fs.writeFileSync(loPath,lo.canvas.toBuffer('image/png'))}
  const car=hi.carAt(t),counts=hi.leaves.reduce((m,l)=>(m[l.state]=(m[l.state]||0)+1,m),{});
  assert.equal(hi.leaves.length,922);console.log(JSON.stringify({frame:i,worldTime:hi.t,worldStateSha:fullHi,leafIdSha:initial,leafStates:counts,carWorldZ:car.z,carWorldX:car.x,wideEvents:hi.events.length,nearProxy:proxy,wideDrawn:renderHi,wide390Drawn:renderLo}));
 }
})().catch(e=>{console.error(e);process.exit(1)})
