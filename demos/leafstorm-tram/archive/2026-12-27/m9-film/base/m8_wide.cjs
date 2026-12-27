/* M8 wrapper: load immutable M7 wide production source; replace ONLY its
   command-line driver, keeping source initialization, physical update and draw.
   Wide history advances from state zero to the requested global end. */
const fsM=require('fs'),pathM=require('path'),cryptoM=require('crypto');
const original=fsM.readFileSync(pathM.join(__dirname,'wide_production.js'),'utf8');
if(cryptoM.createHash('sha256').update(original).digest('hex')!=='ed3b3bc4145b1d3379953c7258cd48359f4ca36d9c12bff1081a4bc52cec0e03')throw Error('M7 wide source not frozen');
let i=original.lastIndexOf('\n(async()=>{let a=');if(i<0)throw Error('driver not found');
let code=original.slice(0,i)+String.raw`
const crypto=require('crypto'),assert=require('assert/strict'),Q=path.join(__dirname,'qa');
const sha=a=>crypto.createHash('sha256').update(JSON.stringify(a)).digest('hex');
function mapWet(f,X,Y,Z){
 let u=195+325*X/Z,v=16+325*.573/Z,sy=900+2.1*v,sx=2179+1.34*(sy-1000)+(u-(99+.32*(v-52)))*1.63;
 let p=f.atHeight(sx,sy,WATER);p.h+=Y;return p
}
function mapped(f,mesh,draw){
 const g=f.ctx,s=f.s,im=f.tex['hero-b'][1],srcW=f.assets['hero-b'].width,srcH=f.assets['hero-b'].height;
 let center=mapWet(f,...mesh.center),cp=f.project(center),inside=polygonHit(cp.x,cp.y,f.meta.water_poly),visible=cp.x>=0&&cp.x<=2720&&cp.y>=0&&cp.y<=1530&&inside;
 let report={id:mesh.id,localCenter:mesh.center,mappedWorld:center,widePixel:[cp.x*390/2720,cp.y*220/1530],insideVisibleWater:visible,retained:true};
 // Actual mesh triangles map to old right-bank area, not camera-locked sprite.
 // World mesh remains in retained state regardless of visible clipping.
 if(!draw)return report;
 const p=mesh.position.map(v=>{let q=f.project(mapWet(f,...v));return [q.x*s,q.y*f.H/1530]});
 const uv=mesh.uv.map(v=>[v[0]*im.width/srcW,v[1]*im.height/srcH]);
 if(p.every(v=>v[0]<0||v[0]>f.W||v[1]<0||v[1]>f.H))return report;
 g.save();g.beginPath();f.meta.water_poly.forEach((v,i)=>i?g.lineTo(v[0]*s,v[1]*f.H/1530):g.moveTo(v[0]*s,v[1]*f.H/1530));g.closePath();g.clip();
 for(let ids of mesh.tri){
  const [a,b,c]=ids.map(i=>p[i]),[A,B,C]=ids.map(i=>uv[i]);let bx=B[0]-A[0],by=B[1]-A[1],cx=C[0]-A[0],cy=C[1]-A[1],den=bx*cy-by*cx;if(Math.abs(den)<1e-8)continue;
  let d0=[b[0]-a[0],b[1]-a[1]],d1=[c[0]-a[0],c[1]-a[1]],m00=(d0[0]*cy-d1[0]*by)/den,m01=(-d0[0]*cx+d1[0]*bx)/den,m10=(d0[1]*cy-d1[1]*by)/den,m11=(-d0[1]*cx+d1[1]*bx)/den,tx=a[0]-m00*A[0]-m01*A[1],ty=a[1]-m10*A[0]-m11*A[1];
  if(Math.abs(m00*m11-m01*m10)<1e-10)continue;g.save();g.beginPath();g.moveTo(...a);g.lineTo(...b);g.lineTo(...c);g.closePath();g.clip();g.setTransform(m00,m10,m01,m11,tx,ty);g.drawImage(im,0,0);g.restore()
 }g.restore();return report
}
(async()=>{
 let a={};for(let n of fs.readdirSync(DIR))if(/\.(jpg|png)$/.test(n))a[path.parse(n).name]=await loadImage(path.join(DIR,n));
 let meta=JSON.parse(fs.readFileSync(path.join(DIR,'meta.json'))),c=createCanvas(W,H),f=new Film(c,a,meta,(w,h)=>createCanvas(w,h)),p=new PhysicalProduction(f,a,meta);
 const start=process.argv.find(v=>v.startsWith('range='));let [begin,end]=start?start.slice(6).split(':').map(Number):[0,288],stateOnly=process.argv.includes('state'),initial=sha(p.L.map(l=>l.id)),rows=[];
 assert.equal(p.L.length,928);
 let meshMap=fs.existsSync(path.join(Q,'near-proxy-mesh.json'))?JSON.parse(fs.readFileSync(path.join(Q,'near-proxy-mesh.json'))):null;
 if(!stateOnly&&end>240&&!meshMap)throw Error('actual M7b near world mesh required');
 let witness=stateOnly?null:JSON.parse(fs.readFileSync(path.join(Q,'wide-canonical.json')));if(witness)assert.equal(witness.initial,initial);
 for(let j=0;j<end;j++){
  let t=j/24;while(p.t+DT<=t+1e-8)p.step();if(j<begin)continue;assert.equal(sha(p.L.map(l=>l.id)),initial);
  let states=sha({t:p.t,L:p.L,events:p.events,releases:p.releases,land:p.land,collisions:p.collisions});
  let car=f.carAt(t),view=j<96||j>=240?'wide':j<144?'bridge':'near';
  let row={frame:j,time:t,stateTime:p.t,worldStateSha:states,idsSha:initial,ids:p.L.length,carWorldZ:car.z,carWorldX:car.x,view,counts:p.L.reduce((a,l)=>(a[l.state]=(a[l.state]||0)+1,a),{}),waterEvents:p.events.length,landEvents:p.land.length};
  if(witness){assert.equal(witness.rows[j].worldStateSha,states,'wide rendering state mismatch at '+j);assert.equal(witness.rows[j].carWorldZ,car.z)}
  if(!stateOnly&&view!=='near'){
   p.render(t);if(j>=240)row.nearProxy=mapped(f,meshMap[String(j)],true);
   fs.writeFileSync(path.join(Q,'wide-frames',String(j).padStart(3,'0')+'.png'),c.toBuffer('image/png'));
  }
  rows.push(row);if(j%24===0)console.log(j,view,states.slice(0,8),car.z);
 }
 fs.writeFileSync(path.join(Q,stateOnly?'wide-canonical.json':'wide-render-witness-'+begin+'.json'),JSON.stringify({initial,rows},null,2));
})().catch(e=>{console.error(e);process.exit(1)});
`+'\n`);';
new Function('require','__dirname','process',code)(require,__dirname,process);
