/* Art-only candidate: old wide environment/car/water preserved; use independent spatial wind field
   and original C1 true fronts/backs, C2 authentic retained branch partition. No protected old file edits.
   Not production. All falling leaves below are fresh art maquette; pressure on distant water remains lock witness. */
const {createCanvas,loadImage}=require('@napi-rs/canvas'), fs=require('fs'), path=require('path');
const {Film}=require('./source/engines/wide/film.js');
const DIR=path.resolve(__dirname,'source/engines/wide/assets');
const W=390,H=220, DT=1/120, FPS=24;
const PI=Math.PI,cl=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,u)=>a+(b-a)*u,
ss=(a,b,x)=>{let u=cl((x-a)/(b-a),0,1);return u*u*(3-2*u)},G=(x,m,s)=>Math.exp(-.5*((x-m)/s)**2);
let seed=2469393;function R(){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296}function J(){return R()+R()+R()+R()-2}
const add=(a,b)=>a.map((n,i)=>n+b[i]),mul=(a,v)=>a.map(n=>n*v),dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
unit=a=>mul(a,1/(Math.hypot(...a)||1));
const rX=a=>[[1,0,0],[0,Math.cos(a),-Math.sin(a)],[0,Math.sin(a),Math.cos(a)]],rY=a=>[[Math.cos(a),0,Math.sin(a)],[0,1,0],[-Math.sin(a),0,Math.cos(a)]],rZ=a=>[[Math.cos(a),-Math.sin(a),0],[Math.sin(a),Math.cos(a),0],[0,0,1]],mv=(A,v)=>A.map(a=>dot(a,v));
class Art{
 constructor(f,a,meta){this.f=f;this.g=f.ctx;this.a=a;this.m=meta;this.t=-1.2;this.L=[];this.tones={};this.setup();}
 leaf(p,t,kind,id,cluster){
  let velScale=.78+R()*.55,near=kind==='near';
  let type=R()<.25?8+Math.floor(R()*4):Math.floor(R()*4);
  let phi=R()*6.283,phi2=R()*6.283,phi3=R()*6.283;
  const width=(near?.155:kind==='low'?.115:.115)+(near?.135:.12)*(R()**.80);
  let color=R(), brown=R(), damp=R();
  this.L.push({kind,id,p:[p.x,p.z,p.h],src:[p.x,p.z,p.h],t0:t,v:[0,0,0],state:'seed',w:width,
   len:width*(type>=8?.86:1.10),type,phi,phi2,phi3,rate:(1.35+R()*3.9)*(R()<.45?-1:1),yawrate:(.7+R()*2.5)*(R()<.55?-1:1),
   amp:.30+R()*.8,curl:(.08+R()*.45),kdrag:1.6+R()*2.9,fall:.65+R()*.78,velScale,
   base:(color<.16?.70:color<.55?.87:1.08)+.08*J(),wet:damp,ochre:brown,phase:R()*Math.PI*2,rest:0,cluster
  });
 }
 setup(){
  const f=this.f, s=f.s, m=this.m, v=(px,py,z)=>f.atDepth(px,py,z), ground=(px,py)=>f.atHeight(px,py,.026);
  // Existing lower crown silhouette: clustered release within actual colored canopy mask;
  // no screen goal path. Attached seed renders only where a real branch/canopy supports it.
  const taps=[
   [568,234,6.0,.22,38],[745,304,8.0,.34,45],[915,388,10.0,.61,57],
   [1017,278,9.2,.49,57],[1220,290,12.1,.69,65],[1389,314,14.0,.86,57],
   [1478,402,16.4,1.06,51],[1250,482,11.9,.95,43],[855,508,8.8,1.17,39],
   [420,320,5.8,.43,23]
  ];
  let id=0;for(let ci=0;ci<taps.length;ci++){let [cx,cy,z,t,n]=taps[ci];
   const anchors=m.source_canopy_samples.filter(a=>Math.hypot((a[0]-cx)/1.12,a[1]-cy)<140);
   for(let k=0;k<n;k++){let a=anchors[Math.floor(R()*anchors.length)]||m.source_canopy_samples.reduce((o,b)=>Math.hypot(b[0]-cx,b[1]-cy)<Math.hypot(o[0]-cx,o[1]-cy)?b:o);
    let p=v(a[0]+J()*10,a[1]+J()*13,cl(z*.77+J()*2.65,3.4,13.8));let q=Math.max(.07,t-.12+.27*J()+(.15*R()**3));
    this.leaf(p,q,'crown',id++,ci);}
  }
  // One cluster of prominent curl leaves from particularly low, close existing bough.
  const front=m.source_canopy_samples.filter(a=>a[0]>350&&a[0]<1000&&a[1]>300&&a[1]<570);
  for(let i=0;i<19;i++){let a=front[Math.floor(R()*front.length)];let p=v(a[0],a[1],3.05+2.3*R());this.leaf(p,.42+1.14*R(),'near',id++,21);}
  // Low wave gathers real fallen leaf bed on old cobbles (new leaves emerge only from those ground coordinates);
  // wet leaves pull upward at different release times rather than arc in a marching formation.
  let low=[[360,1420,1.17,54],[610,1320,1.28,80],[855,1250,1.48,78],[1020,1150,1.64,63],[1255,1120,1.88,55],[1430,1205,2.12,52],[1820,1275,2.20,50]];
  for(let ci=0;ci<low.length;ci++){let [x,y,t,n]=low[ci];for(let i=0;i<n;i++){let p=ground(x+170*J(),cl(y+85*J(),1045,1510));if(p.z<0||p.x>2.69){i--;continue;}this.leaf(p,t+.35*J()+.18*R(),'low',id++,ci+40);}}
  console.log('ART independent geometry count',this.L.length,'tree',this.L.filter(q=>q.kind!=='low').length,'ground',this.L.filter(q=>q.kind==='low').length);
 }
 wind(l,t){
  const [x,z,h]=l.p; let a=l.kind==='low' ? 0.80*G(t,1.92,.43)+.57*G(t,2.63,.52):1.25*G(t,1.03,.55)+.34*G(t,1.82,.52);
  const a1=Math.sin(1.25*x+.36*z-2.1*t),a2=Math.sin(.72*z-.62*x+2.22*t),a3=Math.cos(z*.39+x*.85-2.9*t);
  const micro=Math.sin(l.phi+3.4*t)+.70*Math.sin(l.phi2+6.3*t);
  let shear=1+.11*Math.sin(h*1.4+x*.53);
  const lift=l.kind==='low' ? 2.5*G(t,l.t0+.20,.215)+.94*G(t,l.t0+.46,.26):-.22+.33*a1+.20*a2;
  return [(1.16+3.25*a+.73*a1+.67*micro)*l.velScale*shear,
          (l.kind==='low'?(1.25+1.40*a):(.12-.75*a))*(l.kind==='near'?1.03:1.0)*l.velScale+1.22*a2+.60*Math.cos(l.phi3+t*2.4),
          lift+.30*a3+.13*micro];
 }
 step(){
  let t=this.t+DT;
  for(let l of this.L){
   if(l.state==='seed'){if(t<l.t0)continue;l.state='air';l.v=[.14+.26*R(),.08+.22*R(),l.kind==='low'?.42+.72*R():-.05-.15*R()];}
   if(l.state==='air'){
    let w=this.wind(l,t);
    let flutter=.46+.54*Math.abs(Math.cos(l.rate*(t-l.t0)+l.phi)); let terminal=l.fall*(.68+.63*(1-flutter));w[2]-=terminal*(l.kind==='low'?1.21:1.85+.78*ss(1.95,3.05,t));
    for(let j=0;j<3;j++){l.v[j]+=(w[j]-l.v[j])*l.kdrag*DT;l.p[j]+=l.v[j]*DT}
    if(l.p[2] < .029 && l.v[2]<=0 && t-l.t0>.22 && l.p[0]<2.72){l.p[2]=.027;l.state='rest';l.rest=t;l.v[2]=0;}
    else if(l.p[2]<-.49&&l.p[0]>2.72){l.p[2]=-.52;l.state='water';l.v=[.08,.48,0];}
   }else if(l.state==='rest'){
    let q=Math.exp(-5.8*DT);l.v[0]*=q;l.v[1]*=q;l.p[0]+=l.v[0]*DT;l.p[1]+=l.v[1]*DT;
   }else if(l.state==='water'){l.p[0]+=.07*DT;l.p[1]+=.48*DT;}
  } this.t=t;
 }
 tex(l,light,back){
  const type=l.type<4? l.type+(back?4:0):l.type;
  const n=Math.round(cl(light,.30,1.36)*13),pig=Math.round(l.base*9),och=Math.round(l.ochre*3),key=[type,n,pig,och,back?1:0].join('/');
  if(this.tones[key])return this.tones[key];const im=this.a['leaf-'+('0'+type).slice(-2)],s=Math.min(1,100/im.width),w=Math.round(im.width*s),h=Math.round(im.height*s);
  let c=createCanvas(w,h),cx=c.getContext('2d');cx.drawImage(im,0,0,w,h);let d=cx.getImageData(0,0,w,h),p=d.data;
  let factor=n/13*pig/9, sat=.77+och*.035;
  if(back&&type>=8)factor*=.78;
  for(let i=0;i<p.length;i+=4){let y=p[i]*.25+p[i+1]*.59+p[i+2]*.16;let rgb=[p[i],p[i+1],p[i+2]];
   let col=[1.02,.985,.96]; if(back)col=[.93,.98,1.025];for(let j=0;j<3;j++)p[i+j]=cl(mix(y,rgb[j],sat)*factor*col[j],0,255)}
  cx.putImageData(d,0,0);this.tones[key]=c;return c;
 }
 orientation(l,t){
  let age=Math.max(0,t-l.t0),rest=(l.state==='rest'||l.state==='water');
  let roll=l.rate*age+.65*Math.sin(age*3.3+l.phi2)+l.phi;
  let yaw=l.yawrate*age+.40*Math.sin(age*5.2+l.phi3)+l.phi2;
  let pitch=.78*Math.sin(age*3.0+l.phi3)+.44*Math.sin(age*5.0+l.phi2)+.50*l.amp;
  if(rest){pitch=PI*.5;roll=l.phi+.12*Math.sin(age*1.3);yaw=l.phi2;}
  return [roll,pitch,yaw, .035+l.curl*(.16+.56*Math.sin(age*4.+l.phi2)**2)];
 }
 draw(l,t){
  if(l.state==='seed')return;
  const f=this.f,g=this.g,P=l.p,world={x:P[0],z:P[1],h:P[2]},proj=f.project(world),sx=proj.x*f.s,sy=proj.y*f.s;
  if(proj.d<1.0||sx<-25||sx>W+25||sy<-35||sy>H+25)return;
  if(l.p[0]>2.76&&l.p[2]<.79&&!require('./source/engines/wide/film.js').polygonHit(proj.x,proj.y,f.meta.water_poly))return;
  if(l.state==='rest'&&!require('./source/engines/wide/film.js').polygonHit(proj.x,proj.y,f.meta.ground_poly))return;
  if(l.state==='water')return; // distant water remains the previously locked visual proof
  let age=t-l.t0;if(age<.04&&l.kind!=='low')return;
  let [roll,pitch,yaw,curl]=this.orientation(l,t);
  // Body basis at true projected depth: independent pitch, yaw, and roll plus a soft asymmetric fold along midrib.
  const a=rZ(roll),b=rX(pitch),c=rY(yaw);
  const transform=v=>{let q=mv(c,mv(b,mv(a,v)));return [q[0]+P[0],q[2]+P[1],q[1]+P[2]];};
  const point=(u,v)=>{let xx=(u-.5)*l.w,yy=(.5-v)*l.len,curv=l.w*(curl*(Math.abs(u-.48)**1.6)+.055*Math.sin(v*6.28+l.phi2)*Math.abs(u-.5)+.025*(v-.40)**2);return transform([xx,yy,curv])}
  const project=q=>{let p=f.project({x:q[0],z:q[1],h:q[2]});return [p.x*f.s,p.y*f.s,p.d]}
  let pa=project(point(0,0)),pb=project(point(1,0)),pc=project(point(0,1));let width=Math.hypot(pb[0]-pa[0],pb[1]-pa[1]);
  const n=unit(cross(add(point(1,.5),mul(point(0,.5),-1)),add(point(.5,0),mul(point(.5,1),-1))));
  const eye=[-P[0],-P[1],1.65-P[2]];const back=dot(n,eye)<0;
  const facing=back?mul(n,-1):n;
  // Directional sky, weak warm shop/rail sources. Back/underside and roll change actual reflected brightness, not depth grade.
  let sky=Math.max(0,dot(facing,unit([-.40,-.22,.88])));
  let lampPos=[-6,13,2.4],ll=add(lampPos,mul(P,-1)),lamp=Math.max(0,dot(facing,unit(ll)))*G(P[0],-5,3)*G(P[1],14,5);
  const car=f.carAt(t),head=G(P[0],car.x,2.2)*G(P[1],car.z-1.1,3.5)*.18;
  let light=.67+.56*sky+.42*lamp+head;
  if(l.state==='rest')light*=.75;
  let ctex=this.tex(l,light,back);
  function triPaint(src,from,to){
   const [p0,p1,p2]=from,[q0,q1,q2]=to;
   let ax=p1[0]-p0[0],ay=p1[1]-p0[1],bx=p2[0]-p0[0],by=p2[1]-p0[1],den=ax*by-ay*bx;if(Math.abs(den)<1e-8)return;
   let cx=q1[0]-q0[0],cy=q1[1]-q0[1],dx=q2[0]-q0[0],dy=q2[1]-q0[1];let m0=(cx*by-dx*ay)/den,m1=(cy*by-dy*ay)/den,m2=(dx*ax-cx*bx)/den,m3=(dy*ax-cy*bx)/den;
   g.save();g.beginPath();g.moveTo(q0[0],q0[1]);g.lineTo(q1[0],q1[1]);g.lineTo(q2[0],q2[1]);g.closePath();g.clip();g.setTransform(m0,m1,m2,m3,q0[0]-m0*p0[0]-m2*p0[1],q0[1]-m1*p0[0]-m3*p0[1]);g.drawImage(src,0,0);g.restore();
  }
  g.save();g.globalAlpha=cl((1-.10*Math.max(0,proj.d-14)/12),.72,1);
  if(width<2.1){g.globalAlpha*=.82;}
  if(width>9&&proj.d<4.6&&l.state==='air')g.filter='blur(0.56px)';
  if(width<4.8||l.state==='rest'){
   let C=ctex.width,D=ctex.height;g.setTransform((pb[0]-pa[0])/C,(pb[1]-pa[1])/C,(pc[0]-pa[0])/D,(pc[1]-pa[1])/D,pa[0],pa[1]);g.drawImage(ctex,0,0);
  }else{
   // Curved UV mesh: triangulated 5x2 strip; layer local changing normals into the real original texture.
   const NU=4,NV=2;for(let j=0;j<NV;j++)for(let k=0;k<NU;k++){
    let u0=k/NU,u1=(k+1)/NU,v0=j/NV,v1=(j+1)/NV,qs=[[u0,v0],[u1,v0],[u0,v1],[u1,v1]],pw=qs.map(q=>point(...q)),ps=pw.map(project);
    let nn=unit(cross(add(pw[1],mul(pw[0],-1)),add(pw[2],mul(pw[0],-1))));if(dot(nn,facing)<0)nn=mul(nn,-1);
    let shade=.69+.35*Math.max(0,dot(nn,unit([-.4,-.22,.88])))+.13*lamp;
    let im=this.tex(l,light*shade,back),pts=qs.map(q=>[q[0]*im.width,q[1]*im.height]);
    triPaint(im,[pts[0],pts[1],pts[3]],[ps[0],ps[1],ps[3]]);triPaint(im,[pts[0],pts[3],pts[2]],[ps[0],ps[3],ps[2]]);
   }
  }g.restore();
 }
 render(t){
  const f=this.f,g=this.g;while(this.t+DT<=t+1e-8)this.step();
  // Freeze prior environment optical/water story; only artwork leaves are replaced by this independent proof.
  f.seek(t);let car=f.carAt(t);g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=true;
  g.imageSmoothingQuality='high';f.renderSurface(t,car);f.drawContactCrests(t);
  let q=[{d:car.p.d+1.65,typ:'car'}];for(let o of f.meta.occluders)q.push({d:o.depth,typ:'occ',o});
  // The real cut C2 branch and the same two original leaves in awarded M4 are the literal detachable witnesses:
  // true existing separated geometry, not a new synthetic branch. Retain them to benchmark visible source while field changes.
  q.push({d:f.project(f.atDepth(...f.meta.branch.pose.root_screen,17)).d-.13,typ:'branch'});
  for(let l of f.heroes)if(l.state!=='attached'){let p=f.project(l);if(p.d>1.1)q.push({d:p.d,typ:'hero',l});}
  for(let l of this.L)if(l.state!=='seed'&&l.state!=='water'){let p=f.project({x:l.p[0],z:l.p[1],h:l.p[2]});if(p.d>1.05)q.push({d:p.d,typ:'art',l});}
  q.sort((a,b)=>b.d-a.d);
  for(let o of q){
   if(o.typ==='car')f.drawCar(car);else if(o.typ==='occ')f.drawOcc(o.o);
   else if(o.typ==='branch'){f.drawBranchPart(f.meta.branch.parts[0],t);for(let l of f.heroes)if(t<l.release)f.drawBranchPart(l.part,t);}
   else if(o.typ==='hero')f.drawLeaf(o.l,t);else this.draw(o.l,t);
  }
  g.setTransform(1,0,0,1,0,0);
 }
}
(async()=>{let a={};for(let n of fs.readdirSync(DIR))if(/\.(jpg|png)$/.test(n))a[path.parse(n).name]=await loadImage(path.join(DIR,n));let meta=JSON.parse(fs.readFileSync(path.join(DIR,'meta.json')));
 const c=createCanvas(W,H),f=new Film(c,a,meta,(w,h)=>createCanvas(w,h)),art=new Art(f,a,meta),d=path.join(__dirname,'wide-art-frames');fs.mkdirSync(d,{recursive:true});
 let times=process.argv.includes('keys')?[0,16,32,40,52,60,72,84,95]:[...Array(96)].map((_,i)=>i);
 for(let i of times){art.render(i/FPS);fs.writeFileSync(path.join(d,('000'+i).slice(-3)+'.png'),c.toBuffer('image/png'));if(i%8===0)console.log('frame',i,art.L.filter(x=>x.state==='air').length,art.L.filter(x=>x.state==='rest').length);}
})().catch(e=>{console.error(e);process.exit(1)});
