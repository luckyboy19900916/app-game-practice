/* The art source supplies only camera/asset composition helpers and triangle
   rasterization. It is NOT run as an animation. PhysicalProduction replaces
   setup, wind, state update, leaf geometry, and world-event drawing. */
const fs0=require('fs'),path0=require('path');
let base=fs0.readFileSync(path0.join(__dirname,'art/wide_leaf_study.js'),'utf8');
base=base.slice(0,base.indexOf('\n(async()=>'));
const replace=(a,b)=>{if(!base.includes(a))throw Error('art source changed: '+a.slice(0,80));base=base.replace(a,b)};
replace("const {Film}=require('./source/engines/wide/film.js');","const {Film,polygonHit}=require('./source/engines/wide/film.js');");
replace("const W=390,H=220, DT=1/120, FPS=24;","const W=process.argv.includes('780')?780:390,H=W===780?440:220, DT=1/120, FPS=24, S=W/390,BANK=2.76,WATER=-.53,PARAPET=.79;");
replace("cl(z*.77+J()*2.65,3.4,13.8)","cl(z*.79+J()*1.8,3.6,13.7)");
replace("3.05+2.3*R()","3.5+2.0*R()");
replace(".42+1.14*R()",".30+.72*R()");
replace("if(p.z<0||p.x>2.69){i--;continue;}this.leaf(p,t+.35*J()+.18*R(),'low',id++,ci+40);","let pp=f.project(p);if(p.z<1.2||p.x>2.64||!polygonHit(pp.x,pp.y,m.ground_poly)){i--;continue;}this.leaf(p,t-.20+.25*J()+.12*R(),'low',id++,ci+40);");
replace("if(l.state==='seed')return;","if(l.state==='attached'&&(!l.drawAttached||l.hero))return;");
replace("sx<-25||sx>W+25||sy<-35||sy>H+25","sx<-25*S||sx>W+25*S||sy<-35*S||sy>H+25*S");
replace("if(l.state==='rest'&&!require('./source/engines/wide/film.js').polygonHit(proj.x,proj.y,f.meta.ground_poly))return;","if(['rest','ground'].includes(l.state)&&!polygonHit(proj.x,proj.y,f.meta.ground_poly))return;");
replace("if(l.state==='water')return; // distant water remains the previously locked visual proof\n  let age=t-l.t0;if(age<.04&&l.kind!=='low')return;","if(l.state==='water'&&!polygonHit(proj.x,proj.y,f.meta.water_poly))return;");
let start=base.indexOf("  let [roll,pitch,yaw,curl]=this.orientation(l,t);"),end=base.indexOf("  const project=q=>",start);
if(start<0||end<0)throw Error('missing art mesh');
base=base.slice(0,start)+"  let rest=['rest','ground','water'].includes(l.state),point=(u,v)=>this.point(l,u,v,rest);\n"+base.slice(end);
replace("let width=Math.hypot(pb[0]-pa[0],pb[1]-pa[1]);","let width=Math.max(Math.hypot(pb[0]-pa[0],pb[1]-pa[1]),Math.hypot(pc[0]-pa[0],pc[1]-pa[1]))/S;if(Math.min(pa[2],pb[2],pc[2])<.92)return;");
replace("const eye=[-P[0],-P[1],1.65-P[2]];","const eye=[-P[0],-P[1],f.eye-P[2]];");
replace("let light=.67+.56*sky+.42*lamp+head;\n  if(l.state==='rest')light*=.75;","let light=.81+.38*sky+.40*lamp+head;if(l.kind==='low'&&!rest)light*=1.035;if(l.state==='rest'||l.state==='ground')light*=.80;");
replace("if(width>9&&proj.d<4.6&&l.state==='air')g.filter='blur(0.56px)';","if(width>9&&proj.d<4.6&&l.state==='air')g.filter='blur('+(.48*S)+'px)';");
replace("if(width<4.8||l.state==='rest'){","if(width<4.8||rest){");
replace("let shade=.69+.35*Math.max(0,dot(nn,unit([-.4,-.22,.88])))+.13*lamp;","let shade=.81+.23*Math.max(0,dot(nn,unit([-.4,-.22,.88])))+.12*lamp;");
eval(base+String.raw`
function rotate(v,w,dt){let mag=Math.hypot(...w),th=mag*dt;if(mag<1e-8)return v;let a=mul(w,1/mag);return add(add(mul(v,Math.cos(th)),mul(cross(a,v),Math.sin(th))),mul(a,dot(a,v)*(1-Math.cos(th))))}
function initialBasis(phi,pitch,yaw){let a=rZ(phi),b=rX(pitch),c=rY(yaw),transform=v=>{let q=mv(c,mv(b,mv(a,v)));return [q[0],q[2],q[1]]};return [transform([1,0,0]),transform([0,1,0])]}
class PhysicalProduction extends Art{
 constructor(f,a,m){super(f,a,m);this.t=0;this.events=[];this.releases=[];this.collisions=[];this.land=[];this.f.events=this.events}
 leaf(p,t,kind,id,cluster){
  let near=kind==='near',type=Math.floor(R()*4),phi=R()*6.283,phi2=R()*6.283;
  let width=(near?.132:kind==='low'?.125:.107)+(near?.105:.125)*(R()**.84),[U,V]=initialBasis(phi,.75+R()*1.1,phi2);
  this.L.push({kind,id,p:[p.x,p.z,p.h],src:[p.x,p.z,p.h],t0:t,release:null,v:[0,0,0],state:kind==='low'?'ground':'attached',w:width,len:width*(1.02+.20*R()),type,phi,phi2,amp:.3+R()*.8,curl:.10+R()*.29,flex:.018,U,V,omega:[(2.1+R()*2.6)*(R()<.5?-1:1),(1.1+R()*2.3)*(R()<.5?-1:1),(1+R()*3.4)*(R()<.5?-1:1)],restRoll:phi,velScale:.83+R()*.33,kdrag:4.9+R()*2.1,base:.83+.26*R(),wet:R(),ochre:R(),phase:R()*6.28,rest:0,cluster,stress:0,resistance:2+8.9*cl(t,.02,1.2)+.7*J(),adhesion:.05+.75*R(),drawAttached:near&&R()<.6});
 }
 setup(){
  super.setup();let m=this.m,f=this.f;
  for(let part of m.branch.parts.filter(p=>p.name.startsWith('hero'))){let c=f.branchMap(0,...part.center),p=f.atDepth(...c,17),i=this.L.length;this.leaf(p,.38+i%2*.18,'hero',i,90+i%2);let l=this.L.at(-1),scale=m.branch.pose.scale*f.project(p).d/f.f;Object.assign(l,{hero:part.name,part,w:part.size[0]*scale,len:part.size[1]*scale,drawAttached:false,resistance:2.2+i%2*1.8,flex:0,base:1})}
  this.support={};
  for(let k of ['leaf-00','leaf-01','leaf-02','leaf-03','hero-a','hero-b']){let im=this.a[k],c=createCanvas(im.width,im.height),g=c.getContext('2d');g.drawImage(im,0,0);let a=g.getImageData(0,0,im.width,im.height).data,pts=[];for(let y=0;y<im.height;y+=Math.max(6,Math.floor(im.height/20)))for(let x=0;x<im.width;x+=Math.max(6,Math.floor(im.width/20)))if(a[4*(y*im.width+x)+3]>118)pts.push([x/(im.width-1),y/(im.height-1)]);this.support[k]=pts}
 }
 wind(l,t){
  const [x,z,h]=l.p,nearGround=Math.exp(-(Math.max(0,h)**2)/1.35),a=1.15*G(t,.86,.53)+.26*G(t,1.52,.49),b=G(t,1.57+.040*cl(x,-6,3)+.012*(z-7),.48);
  const v1=Math.sin(1.15*x+.35*z-2.7*t),v2=Math.sin(.63*z-.51*x+2.3*t),v3=Math.cos(z*.39+x*.85-2.9*t);
  let gx=(1+4.4*a+.8*v1)*(1-nearGround)+(1.05+4.1*b+.52*v1)*nearGround,gz=(.5-.94*a+.90*v2)*(1-nearGround)+(1.12+1.09*b+.60*v2)*nearGround,gy=(-.07+.24*v1+.19*v3-1.30*ss(1.56,2.41,t))*(1-nearGround)+(4.15*b+.53*G(t,2.13,.47)+.37*v3)*nearGround;
  let car=this.f.carAt(t),dx=x-car.x,rel=z-car.z,edge=Math.exp(-((dx/2)**2)-(((rel+.6)/2.1)**2)),force=nearGround*edge;
  return [gx*l.velScale+Math.sign(dx||1)*1.4*force,gz*l.velScale,gy+.34*force]
 }
 point(l,u,v,rest=false){
  let P=l.p,U=l.U,V=l.V,n=unit(cross(U,V));if(rest){U=[Math.cos(l.restRoll),Math.sin(l.restRoll),0];V=[-Math.sin(l.restRoll),Math.cos(l.restRoll),0];n=[0,0,1]}
  return add(P,add(add(mul(U,(u-.5)*l.w),mul(V,(.5-v)*l.len)),mul(n,l.w*l.flex*(1.4*Math.abs(u-.47)**1.65+.43*(v-.39)**2+.27*Math.sin(v*6.28+l.phi2)*(u-.5)))))
 }
 tip(l){let k=l.hero||'leaf-'+('0'+l.type).slice(-2),best=null;for(let [u,v] of this.support[k]){let p=this.point(l,u,v);if(!best||p[2]<best[2])best=p}return best||[...l.p]}
 detach(l,t){let f=this.f;if(l.hero){let a=l.part.center,c=f.branchMap(t,...a),p=f.atDepth(...c,17),u=f.atDepth(...f.branchMap(t,a[0]+1,a[1]),17),v=f.atDepth(...f.branchMap(t,a[0],a[1]-1),17);l.p=[p.x,p.z,p.h];l.U=unit([u.x-p.x,u.z-p.z,u.h-p.h]);l.V=unit([v.x-p.x,v.z-p.z,v.h-p.h]);let prev=f.atDepth(...f.branchMap(Math.max(0,t-DT),...a),17);l.v=[(p.x-prev.x)/DT,(p.z-prev.z)/DT,(p.h-prev.h)/DT];l.stemPixel=f.branchMap(t,...l.part.stem).map(v=>v*390/2720)}
  else if(l.kind==='low'){l.v=[.1+.28*R(),.08+.18*R(),.36+.45*R()];l.U=[Math.cos(l.restRoll),Math.sin(l.restRoll),0];l.V=[-Math.sin(l.restRoll),Math.cos(l.restRoll),0]}
  else l.v=[.07+.15*R(),.03+.12*R(),-.06-.12*R()];l.state='air';l.release=t;let p=f.project({x:l.p[0],z:l.p[1],h:l.p[2]});this.releases.push({id:l.id,kind:l.kind,cluster:l.cluster,t,source:[...l.p],pixel:[p.x*390/2720,p.y*390/2720],stemPixel:l.stemPixel,hero:l.hero||null})
 }
 step(){let t=this.t+DT,car=this.f.carAt(t);
 for(let l of this.L){let w=this.wind(l,t);
  if(l.state==='attached'){l.stress+=Math.max(0,w[0]**2+w[1]**2-.75)*DT;if(l.stress<l.resistance)continue;this.detach(l,t)}
  else if(l.state==='ground'){if(w[2]*l.kdrag<9.81+2.4+l.adhesion||t<Math.max(.65,l.t0-.44))continue;this.detach(l,t)}
  if(l.state==='air'){
   let old=[...l.p],rel=add(w,mul(l.v,-1)),n=unit(cross(l.U,l.V)),speed=Math.hypot(...rel),inc=cl(Math.abs(dot(rel,n))/(speed+1e-9),0,1),force=mul(rel,l.kdrag*(.68+.32*inc));force[2]-=9.81;
   let lu=dot(rel,l.U),lv=dot(rel,l.V),ln=dot(rel,n),curl=[Math.sin(l.p[1]*.78+t*2.9),Math.sin(l.p[0]*1.13-t*3.3),Math.cos(l.p[0]*.88+l.p[1]*.47-t*2.4)];
   let torque=add(add(mul(l.U,1.3*lv*ln+1.25*curl[0]),mul(l.V,-1.35*lu*ln+1.15*curl[1])),mul(n,.44*lu*lv+.95*curl[2]+.85*Math.sin(l.phase)));
   for(let j=0;j<3;j++){l.omega[j]+=DT*(torque[j]-.66*l.omega[j]);l.v[j]+=DT*force[j];l.p[j]+=DT*l.v[j]}l.U=unit(rotate(l.U,l.omega,DT));l.V=unit(rotate(l.V,l.omega,DT));l.V=unit(add(l.V,mul(l.U,-dot(l.U,l.V))));l.flex+=(.075+.55*l.curl*inc+Math.min(.15,speed*.035)-l.flex)*DT*5;
   if(old[0]<BANK&&l.p[0]>=BANK&&l.p[2]<PARAPET){l.p[0]=BANK-.037;l.v[0]=-Math.abs(l.v[0])*.26;l.v[2]=Math.max(l.v[2],.14);this.collisions.push({id:l.id,t,kind:'parapet'})}
   if(l.p[0]>car.x-1.22&&l.p[0]<car.x+1.22&&l.p[1]>car.z-.42&&l.p[1]<car.back&&l.p[2]<3.48){if(old[1]<car.z-.42){l.p[1]=car.z-.44;l.v[1]=Math.min(0,l.v[1])*.25}else{let side=l.p[0]>=car.x?1:-1;l.p[0]=car.x+side*1.25;l.v[0]=side*Math.max(.13,Math.abs(l.v[0])*.28)}this.collisions.push({id:l.id,t,kind:'car'})}
   let surface=l.p[0]>BANK?WATER:0;
   if(l.p[2]<surface+Math.max(l.w,l.len)&&l.v[2]<0){let tip=this.tip(l);if(tip[2]<=surface+.012&&!(l.kind==='low'&&t-l.release<.13)){l.p[2]+=surface+.012-tip[2];l.rest=t;l.restRoll=Math.atan2(l.U[1],l.U[0]);if(l.p[0]>BANK){l.state='water';this.events.push({id:l.id,t,x:tip[0],z:tip[1],hero:!!l.hero,witness:!!l.hero,impulse:cl(Math.abs(l.v[2])*.027,.008,l.hero?.095:.049)})}else{l.state='rest';this.land.push({id:l.id,t,tip})}l.v[2]=0}}
  }else if(l.state==='rest'){let q=Math.exp(-6*DT);l.v[0]*=q;l.v[1]*=q;l.p[0]=Math.min(l.p[0]+l.v[0]*DT,BANK-.04);l.p[1]+=l.v[1]*DT}
  else if(l.state==='water'){l.p[0]+=DT*(.06+.02*Math.sin(t+l.phase));l.p[1]+=DT*(.42+.06*Math.sin(t+l.phase));l.p[2]=WATER+.011+this.f.waveHeight(l.p[0],l.p[1],t);l.restRoll+=.07*DT}
 }this.t=t}
 tex(l,light,back){
  let type=l.hero||'leaf-'+('0'+(l.type+(back?4:0))).slice(-2),n=Math.round(cl(light,.43,1.4)*16),pig=Math.round(l.base*10),och=Math.round(l.ochre*3),wet=l.state==='water'?1:0,key=[type,n,pig,och,back?1:0,wet].join('/');
  if(this.tones[key])return this.tones[key];let im=this.a[type],s=Math.min(1,140/im.width),w=Math.round(im.width*s),h=Math.round(im.height*s),c=createCanvas(w,h),g=c.getContext('2d');
  if(back&&!l.hero){g.translate(w,0);g.scale(-1,1)}g.drawImage(im,0,0,w,h);let d=g.getImageData(0,0,w,h),p=d.data,factor=n/16*pig/10,sat=.83+och*.035;
  if(back&&l.hero)factor*=.88;for(let i=0;i<p.length;i+=4){let y=p[i]*.25+p[i+1]*.59+p[i+2]*.16,rgb=[p[i],p[i+1],p[i+2]],col=back?[.96,.99,1.03]:[1.018,.99,.97];for(let j=0;j<3;j++)p[i+j]=cl(mix(y,rgb[j],sat*(back&&l.hero?.78:1))*factor*col[j]*(wet?.81:1),0,255)}g.putImageData(d,0,0);this.tones[key]=c;return c
 }
 render(t){let f=this.f,g=this.g;while(this.t+DT<=t+1e-8)this.step();let car=f.carAt(t);g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';f.events=this.events;f.renderSurface(t,car);f.drawContactCrests(t);
  let q=[{d:car.p.d+1.65,typ:'car'}];for(let o of f.meta.occluders)q.push({d:o.depth,typ:'occ',o});q.push({d:f.project(f.atDepth(...f.meta.branch.pose.root_screen,17)).d-.13,typ:'branch'});
  for(let l of this.L){if(l.state==='attached'&&(!l.drawAttached||l.hero))continue;let p=f.project({x:l.p[0],z:l.p[1],h:l.p[2]});if(p.d>1.05)q.push({d:p.d,typ:'leaf',l})}q.sort((a,b)=>b.d-a.d);
  for(let o of q){if(o.typ==='car')f.drawCar(car);else if(o.typ==='occ')f.drawOcc(o.o);else if(o.typ==='branch'){f.drawBranchPart(f.meta.branch.parts[0],t);for(let l of this.L.filter(a=>a.hero&&a.state==='attached'))f.drawBranchPart(l.part,t)}else this.draw(o.l,t)}g.setTransform(1,0,0,1,0,0)
 }
 witness(t){let groups={};for(let kind of ['crown','near','low','hero']){let ls=this.L.filter(l=>l.kind===kind),air=ls.filter(l=>l.state==='air'),vis=air.filter(l=>{let p=this.f.project({x:l.p[0],z:l.p[1],h:l.p[2]});return p.x>0&&p.x<2720&&p.y>0&&p.y<1530&&p.d>1.25});groups[kind]={n:ls.length,states:ls.reduce((s,l)=>(s[l.state]=(s[l.state]||0)+1,s),{}),frameEligible:vis.length,visibleUpper:vis.filter(l=>this.f.project({x:l.p[0],z:l.p[1],h:l.p[2]}).y<720).length}}return {t,groups,waterContacts:this.events.length,landContacts:this.land.length,collisions:this.collisions.length,ids:new Set(this.L.map(l=>l.id)).size,heroes:this.L.filter(l=>l.hero).map(l=>({name:l.hero,state:l.state,p:[...l.p],release:l.release,stemPixel:l.stemPixel,U:[...l.U],V:[...l.V],flex:l.flex}))}}
}
(async()=>{let a={};for(let n of fs.readdirSync(DIR))if(/\.(jpg|png)$/.test(n))a[path.parse(n).name]=await loadImage(path.join(DIR,n));let meta=JSON.parse(fs.readFileSync(path.join(DIR,'meta.json')));let c=createCanvas(W,H),f=new Film(c,a,meta,(w,h)=>createCanvas(w,h)),p=new PhysicalProduction(f,a,meta),d=path.join(__dirname,'wide-production-'+W);fs.mkdirSync(d,{recursive:true});let key=process.argv.includes('keys'),state=process.argv.includes('state'),range=process.argv.find(x=>x.startsWith('range=')),start=range?Number(range.slice(6).split(':')[0]):0,end=range?Number(range.slice(6).split(':')[1]):96,times=key||state?[0,12,20,32,40,46,52,60,72,84,95]:[...Array(end-start)].map((_,i)=>start+i),rows=[];
for(let i of times){if(state){while(p.t+DT<=i/FPS+1e-8)p.step()}else{p.render(i/FPS);fs.writeFileSync(path.join(d,('000'+i).slice(-3)+'.png'),c.toBuffer('image/png'))}let row=p.witness(i/FPS);rows.push(row);if(i%8===0||key||state)console.log('frame',i,JSON.stringify(row.groups),'contacts',row.waterContacts)}
if(!key&&!state)fs.writeFileSync(path.join(__dirname,'wide-production-'+W+'-witness'+(range?'-'+start:'')+'.json'),JSON.stringify({rows,releases:p.releases,waterContacts:p.events,landContacts:p.land,collisions:p.collisions,originalOpticalSource:require('crypto').createHash('sha256').update(fs.readFileSync(path.join(__dirname,'source/engines/wide/film.js'))).digest('hex')},null,2));})().catch(e=>{console.error(e);process.exit(1)});
`);
