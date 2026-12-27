/* M9｜汀岸：风先在树上，叶才离枝。A CPU renderer, no copied movie frames.
   Local source plate, C2's own stems/blades, registered C1 wet-bed leaves and a single world. */
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const {Film,polygonHit}=require('./base/source/engines/wide/film.js');
const DIR=__dirname,A=path.join(DIR,'base/source/engines/wide/assets'),Q=path.join(DIR,'output-b'),
W=780,H=440,S=W/390,K=2720/390,SY=1530/220,dt=1/120,bank=2.76,water=-.53;
const clip=(x,a,b)=>Math.max(a,Math.min(b,x)), mix=(a,b,n)=>a+(b-a)*n, sm=(a,b,x)=>{let u=clip((x-a)/(b-a),0,1);return u*u*(3-2*u)},ga=(v,c,w)=>Math.exp(-.5*((v-c)/w)**2),sum=(a,b)=>a.map((x,i)=>x+b[i]), sub=(a,b)=>a.map((x,i)=>x-b[i]),scale=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),norm=a=>Math.hypot(...a),unit=a=>scale(a,1/(norm(a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function turn(a,n,t){return sum(sum(scale(a,Math.cos(t)),scale(cross(n,a),Math.sin(t))),scale(n,dot(n,a)*(1-Math.cos(t))))}
let rs=328071;function R(){rs^=rs<<13;rs^=rs>>>17;rs^=rs<<5;return (rs>>>0)/4294967296}
const arr=p=>[p.x,p.z,p.h],world=a=>({x:a[0],z:a[1],h:a[2]}),sha=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
let T=JSON.parse(fs.readFileSync(path.join(DIR,'assets/leaf-index.json'))),lobes=JSON.parse(fs.readFileSync(path.join(DIR,'lobes/ledger.json'))),meta=JSON.parse(fs.readFileSync(path.join(A,'meta.json'))),a={},raw={},tinted=new Map(),can=createCanvas(W,H),ctx=can.getContext('2d'),f,trees=[],L=[],events=[],log=[],lightCache=new Map(),occ;
const wp=(sx,sy,z)=>arr(f.atDepth(sx*K,sy*SY,z)),project=p=>{let q=f.project(world(p));return [q.x/K,q.y/SY,q.d]};
const shutter=1/68;
// 4 independently delayed nested crown envelopes. The offsets apply to the actual background samples.
const lob=[ [208,40,48,30,0.43, 1.90,1.10],[172,41,52,28,.14,1.62,.96],[116,47,48,31,0,1.23,.56],[82,28,40,22,-.13,.75,.42],[307,103,15,19,1.40,.76,.32] ];
function terms(x,y){return lob.map(([cx,cy,rx,ry])=>ga(x,cx,rx)*ga(y,cy,ry)*sm(13,90,x)* (cx>290?1:(1-sm(64+x*.035,95+x*.03,y)))* (cx>290?1:(1-sm(242,253,x))))}
function breeze(i,t){let [cx,cy,rx,ry,lag,amp,dy]=lob[i],v=t-lag,g=ga(v,.99,.51),g2=ga(v,2.43,.62),lim=sm(0,.26,t);
 return [lim*amp*(.77*g+.27*g2+.57*g*Math.sin(v*5+.2)+.22*g2*Math.sin(v*5.2-1.3)+.095*Math.sin(v*1.9)),lim*dy*(.52*g+.45*g*Math.sin(v*5.9-.9)-.24*g2*Math.cos(v*3.1)+.08*Math.sin(v*2.1))]};
function move(x,y,t){let p=terms(x,y),dx=0,dy=0;for(let i=0;i<lob.length;i++){let b=breeze(i,t);dx+=p[i]*b[0];dy+=p[i]*b[1]}return [dx,dy]}
// Instances root at existing photographed junctions. Each twig is a scaled/oriented C2 image with a real petiole.
const settings=[
 [122,24, .027, .38, 7.0, .63,.84],[163,31,.023,.23,7.7,.79,.86],[198,32,.027,-.12,5.7,.66,1.02],
 [108,47,.018,.07,8.8,1.23,.77],[153,46,.022,.54,6.8,.97,.88],[207,33,.015,-.22,12.1,1.43,.72],
 [178,44,.014,.87,11.5,1.11,.81],[88,38,.016,.21,10.5,.57,.77],[224,38,.011,.85,13.4,1.64,.65],
 [142,29,.013,-.02,11.2,.84,.73],[184,31,.012,-.45,12.3,2.01,.67],[148,38,.018,.78,7.4,.86,.8]];
function pose(b,t){let m=move(b.x,b.y,t),u=t-b.lag*.45,load=ga(u,.97,.43)+.58*ga(u,2.31,.46),osc=(.50+.54*Math.sin(4.9*u))*.053*load+Math.sin(3.2*u+b.id)*.012*sm(0,.32,t);
 let branchSpring=b.id===2?(.075*ga(u,.78,.34)-.073*ga(u,1.46,.23)+.025*ga(u,1.93,.25)):0;let bend=osc+branchSpring;return {x:b.x+m[0],y:b.y+m[1],ang:b.ang+bend,load,osc:bend}}
function xy(b,q,x,y){let X=(x-T.root[0])*b.sc,Y=(y-T.root[1])*b.sc,taper=clip((x-T.root[0])/1380,0,1),bend=q.osc*taper*.77,th=q.ang+bend;return [q.x+Math.cos(th)*X-Math.sin(th)*Y,q.y+Math.sin(th)*X+Math.cos(th)*Y]}
function blank(w,h){return createCanvas(w,h)}
function tint(name,light,sat,back=false){let lv=clip(Math.round(light*25),4,37),ss=Math.round(sat*10),key=[name,lv,ss,back].join('/');if(tinted.has(key))return tinted.get(key);
 let im=raw[name],k=Math.min(1,(name==='twigs'?690:149)/Math.max(im.width,im.height)),w=Math.max(3,Math.round(im.width*k)),h=Math.max(3,Math.round(im.height*k)),c=blank(w,h),g=c.getContext('2d');g.drawImage(im,0,0,w,h);let v=g.getImageData(0,0,w,h),p=v.data;for(let i=0;i<p.length;i+=4){if(!p[i+3])continue;let y=.27*p[i]+.59*p[i+1]+.14*p[i+2],l=lv/25,st=ss/10*(back?.73:1);p[i]=clip(mix(y,p[i],st)*l*(back?.91:.99)+2,0,255);p[i+1]=clip(mix(y,p[i+1],st)*l*(back?.96:1)+2,0,255);p[i+2]=clip(mix(y,p[i+2],st)*l*(back?1.06:1.03)+3,0,255)}g.putImageData(v,0,0);tinted.set(key,c);return c}
function affine(g,im,bx,by,dx,dy,ex,ey,alpha=1){g.save();g.globalAlpha=alpha;g.setTransform(S*dx/im.width,S*dy/im.width,S*ex/im.height,S*ey/im.height,bx*S,by*S);g.drawImage(im,0,0);g.restore()}
function drawTwig(b,t){let q=pose(b,t),tex=tint('twigs',b.bright*.77,.68),n=9;ctx.save();ctx.imageSmoothingEnabled=true;
 for(let k=0;k<n;k++){let u0=k*1760/n,u1=(k+1)*1760/n,p=xy(b,q,u0,0),v=xy(b,q,u1,0),u=xy(b,q,u0,1250),cw=(u1-u0)*tex.width/1760;ctx.setTransform(S*(v[0]-p[0])/cw,S*(v[1]-p[1])/cw,S*(u[0]-p[0])/tex.height,S*(u[1]-p[1])/tex.height,p[0]*S,p[1]*S);ctx.drawImage(tex,tex.width*k/n,0,cw,tex.height,0,0,cw+.12,tex.height)}ctx.restore()}
function attachedPose(l,t){let b=l.tree,q=pose(b,t),c=l.cut.center,pp=xy(b,q,c[0],c[1]),u=xy(b,q,c[0]+1,c[1]),v=xy(b,q,c[0],c[1]+1),p=wp(...pp,b.depth);let U=unit(sub(wp(...u,b.depth),p)),V=unit(sub(wp(...v,b.depth),p));if(l.id!==24)return {p,U,V};let bxc=l.cut.bbox,middle=l.cut.center,ku=(l.cut.stem[0]-middle[0])/(bxc[2]-bxc[0])*l.ww,kv=(l.cut.stem[1]-middle[1])/(bxc[3]-bxc[1])*l.hh;let axis=unit(sum(scale(U,.80),scale(V,.60))),hinge=-.49*sm(.48,1.08,t)*(.80+.20*pose(b,t).load),U1=turn(U,axis,hinge),V1=turn(V,axis,hinge);let locked=sum(p,sum(scale(sub(U,U1),ku),scale(sub(V,V1),kv)));return {p:locked,U:U1,V:V1,hinge,axis}}
function initLeaf(properties){return Object.assign({id:L.length,seed:R(),rng:R(),phase:R()*6.28,dry:R(),migr:R(),mobile:true,stress:0,rel:null,wetAge:0,airTime:0,stage:'held',v:[0,0,0],omega:[0,0,0],flex:0,phi:R()*6.28,life:0},properties)}
function setup(){settings.forEach((v,i)=>{let [x,y,sc,ang,depth,lag,bright]=v,b={id:i,x,y,sc,ang,depth,lag,bright};trees.push(b);T.leaves.forEach((c,j)=>{let center=xy(b,pose(b,0),...c.center),p=wp(...center,depth),dx=norm(sub(wp(center[0]+1,center[1],depth),p)),dy=norm(sub(wp(center[0],center[1]+1,depth),p)),br=c.bbox;let l=initLeaf({type:'twig',name:c.name,cut:c,tree:b,p,ww:dx*(br[2]-br[0])*sc,hh:dy*(br[3]-br[1])*sc,base:bright*.84,
 mobile:j<2?(i<6||R()<.4):R()<.18,strength:(i===2&&j===1?.65:1.05+3.1*R()+.30*i),lag:lag,pig:.67+.12*R()});L.push(l)})});
 for(let q of lobes){let [x,y,w,h]=q.box,sx=(x+w/2)/K,sy=(y+h/2)/SY,depth=7+(sx-122)*.038+R()*1.0,p=wp(sx,sy,depth),uw=sub(wp(sx+w/K,sy,depth),p),vh=sub(wp(sx,sy+h/SY,depth),p);L.push(initLeaf({type:'source',name:'lobe-'+q.id,q,sx,sy,z:depth,p,ww:norm(uw),hh:norm(vh),U:unit(uw),V:unit(vh),base:.94,pig:1,mobile:q.id%5!==1,strength:1.3+4.35*R(),lag:.54+.55*R()}))}
 // Sparse mobile surface leaves. Millions of fixed, already photographed wet leaves need no mobile proxy.
 const plots=[[88,185,4],[151,195,6],[185,179,5],[219,166,6],[244,174,5],[273,167,4],[123,204,3],[292,198,3],[51,208,3]];
 plots.forEach(([x,y,n],ci)=>{for(let j=0;j<n;j++){let sx=x+(R()-.5)*29,sy=y+(R()-.5)*13;if(!polygonHit(sx*K,sy*SY,meta.ground_poly))continue;let pp=f.atHeight(sx*K,sy*SY,.009);if(pp.z<1.65||pp.x>bank-.09)continue;let seed=R(),wid=.046+R()*.066,spin=R()*6.28,P=arr(pp),jj=Math.floor(R()*4);
 L.push(initLeaf({type:'road',name:'leaf-'+String(jj).padStart(2,'0'),q:null,p:P,stage:'bed',U:[Math.cos(spin),Math.sin(spin),0],V:[-Math.sin(spin),Math.cos(spin),0],ww:wid,hh:wid*1.13,base:.46+.14*R(),pig:.74,theta:spin,angle:0,va:0,streak:0,mobile:seed<.53,strength:1.1+R()*2.0,lag:1.04+ci*.087+R()*.55,stick:.38+.55*R()}))}})
}
function airAt(l,t){let [x,z,h]=l.p,g=ga(t,.90+clip((x+9)*.073,-.26,.8)+.014*(z-10),.50),tail=ga(t,2.65+.083*(x+3)+.026*(z-7),.66),v=Math.sin(.53*x-.19*z+1.9*t),u=Math.cos(.55*z+.28*x-1.65*t),near=1-Math.exp(-Math.max(0,h)*1.4);return [(.28+2.6*g+1.15*tail+.26*v)*(.44+.56*near),.09-.70*g+.18*u-.10*tail,.035+.22*u+.43*g*(.3+.7*Math.sin(.48*x+1.8*t))-.11*tail]}
function drop(l,t){let old; if(l.type==='twig'){let pp=attachedPose(l,t),pv=attachedPose(l,t-dt);l.p=pp.p;l.U=pp.U;l.V=pp.V;l.v=scale(sub(l.p,pv.p),1/dt)}else{let m=move(l.sx,l.sy,t),m0=move(l.sx,l.sy,t-dt);l.p=wp(l.sx+m[0],l.sy+m[1],l.z);l.v=scale(sub(l.p,wp(l.sx+m0[0],l.sy+m0[1],l.z)),1/dt)}
 l.stage='air';l.rel=t;l.omega=sum(scale(l.U,(.28+.5*l.seed)*(l.rng<.5?-1:1)),scale(l.V,(.32+.35*l.rng)*(l.seed<.45?-1:1)));
 if(l.id===24){let poseAtBreak=attachedPose(l,t);l.omega=sum(l.omega,scale(poseAtBreak.axis,-poseAtBreak.hinge*13.9));l.stemRecoil=poseAtBreak.hinge;l.pig=.91;}log.push({id:l.id,source:l.type,release:t,p:[...l.p],screen:project(l.p),name:l.name,branch:l.tree?.id,attachedPrevious:true})}
function finish(l,t,p,kind){l.stage=kind;l.landed=t;l.landp=[...l.p];l.landUV=[...l.U];l.landVV=[...l.V];l.theta=Math.atan2(l.U[1],l.U[0]);l.angle=.6+.5*l.rng;let sgn=l.rng<.5?-1:1;l.bounces=0;l.p[2]=p+.014;l.v[2]=0;l.omega=[0,0,0];if(kind==='wet')events.push({id:l.id,t,x:l.p[0],z:l.p[1],impulse:.014+.01*l.dry,witness:false});log.push({id:l.id,t,contact:kind,p:[...l.p]})}
function step(t){for(let l of L){
 if(l.type==='road'&&l.stage==='bed'){if(!l.mobile)continue;let x=l.p[0],z=l.p[1],tm=t-l.lag;let gust=ga(tm,.54,.36)*(1+.22*Math.sin(.76*x-.42*z+tm));if(tm>-.15&&t<l.lag+1.7)l.stress+=dt*Math.max(0,gust-.44)*(2.70+1.1*l.dry);if(l.stress>l.strength*.31){l.stage='scrape';l.start=t;l.va=0}continue}
 if(l.stage==='scrape'){let a=t-l.start,wind=ga(a,.23,.20),k=(.34+l.rng*.65),m=Math.max(0,wind-.38*l.stick);l.v[0]+=dt*(k*m-3.7*l.v[0]);l.v[1]+=dt*((-.08+.21*l.dry)*m-4.4*l.v[1]);l.p[0]+=l.v[0]*dt;l.p[1]+=l.v[1]*dt;
 let want=m*(.19+.64*l.seed),acc=(want-l.angle)*51.-l.va*7.1;l.va+=acc*dt;l.angle+=l.va*dt;l.theta+=dt*(.15+l.seed*2.1)*m*Math.sin(1.25+.22*l.phi);l.p[2]=.008+Math.abs(Math.sin(l.angle))*l.ww*.34;
 let u=[Math.cos(l.theta),Math.sin(l.theta),0],v=[-u[1],u[0],0];l.U=turn(u,v,l.angle);l.V=v;
 if(a>1.60){l.stage='rest';l.v=[0,0,0];l.angle=0;l.U=u;l.V=v;l.p[2]=.007;log.push({id:l.id,t,contact:'road-rest',screen:project(l.p)})}continue}
 if(l.stage==='held'){if(!l.mobile)continue;let w=airAt(l,t),lag=l.lag;let branchload=Math.max(0,(l.type==='twig'?pose(l.tree,t).load:ga(t,1.0+lag*.40,.43))-.26),pressure=(w[0]**2+.3)*(0.30+.87*branchload);l.stress+=dt*(pressure*Math.max(.13,.5+.5*Math.tanh((t-lag*.54)*2)));if(t>.43+lag*.18&&l.stress>(l.id===24?l.strength*1.86:l.strength))drop(l,t);else continue}
 if(l.stage==='air'){let w=airAt(l,t),v=l.v,U=l.U,V=l.V,n=unit(cross(U,V)),rel=sub(w,v),speed=norm(rel),vn=dot(rel,n),ku=dot(rel,U),kv=dot(rel,V),inc=clip(Math.abs(vn)/(speed+.0001),0,1),age=t-l.rel;
 // Normal pressure and weak tangential drag differ: edge-on descent accelerates; broadside loads bend the blade, slow the descent and turn its slip.
 let windF=sum(scale(rel,2.25+l.dry*.75),scale(n,(3.4+2.8*l.seed)*vn*(.65+speed*.47)));
 if(l.id===24){windF=sum(scale(rel,1.70),scale(n,11.6*vn*(.75+speed*.59)));let fcen=dot(rel,unit(sum(scale(n,.87),scale(V,.25))));windF=sum(windF,scale(V,.52*fcen*Math.abs(fcen)));}let lateral=scale(U,.48*kv*vn*(.45+l.dry));windF=sum(windF,lateral);windF[2]-=9.81;let dryAxis=l.seed<.5?-1:1;
 let wake=.72*Math.sin(1.4*t+.6*l.p[1]+l.phi)+.42*Math.sin(.8*l.p[0]-1.3*t);
 let torque=sum(sum(scale(U,(1.25+1.9*l.rng)*vn*kv+.88*dryAxis*speed+.92*wake),scale(V,-(1.15+1.4*l.seed)*vn*ku+.97*wake)),scale(n,.39*kv*ku+.2*dryAxis));
 for(let j=0;j<3;j++){l.omega[j]=clip(l.omega[j]+dt*(torque[j]-(.80+.19*inc)*l.omega[j]),-9,9);v[j]+=dt*windF[j];l.p[j]+=dt*v[j]}
 let m=norm(l.omega),axis=m>1e-7?scale(l.omega,1/m):[0,1,0];l.U=unit(turn(U,axis,m*dt));l.V=unit(turn(V,axis,m*dt));l.V=unit(sub(l.V,scale(l.U,dot(l.U,l.V))));l.flex+=(.035+.10*inc+.018*Math.min(speed,3)-l.flex)*dt*5;
 let fell=l.p[0]>bank?water:0;if(l.p[0]>bank-.11&&l.p[0]<bank+.04&&l.p[2]<.77&&v[0]>0){l.p[0]=bank-.115;v[0]*=-.23}
 let car=f.carAt(t);if(l.p[0]>car.x-1.18&&l.p[0]<car.x+1.18&&l.p[1]>car.z-.25&&l.p[1]<car.back&&l.p[2]<3.45){let sg=l.p[0]>=car.x?1:-1;l.p[0]=car.x+1.2*sg;v[0]=sg*Math.max(.10,Math.abs(v[0])*.35)}
 let tip=l.p[2]-.5*(Math.abs(l.U[2])*l.ww+Math.abs(l.V[2])*l.hh);if(tip<=fell+.008&&v[2]<0)finish(l,t,fell,l.p[0]>bank?'wet':'settle')
 }else if(l.stage==='settle'||l.stage==='wet'){let wet=l.stage==='wet',age=t-l.landed,q=Math.exp(-dt*(wet?7:9));l.v[0]*=q;l.v[1]*=q;l.p[0]+=dt*(l.v[0]+(wet?.019:0));l.p[1]+=dt*(l.v[1]+(wet?.042:0));let u=[Math.cos(l.theta),Math.sin(l.theta),0],v=[-u[1],u[0],0],k=1-Math.exp(-dt*(wet?8:10));l.U=unit(sum(scale(l.U,1-k),scale(u,k)));l.V=unit(sum(scale(l.V,1-k),scale(v,k)));l.p[2]=(wet?water:0)+.007+.45*(Math.abs(l.U[2])*l.ww+Math.abs(l.V[2])*l.hh);if(!wet&&age>.74){l.stage='rest';l.p[2]=.006;l.U=u;l.V=v}}
 }}
// Actual foliage warp with source and exposed background resampled together; no ghost base under moving outline.
function newWarp(crownOcc){
 let rW=Math.floor(252*S),rH=Math.floor(96*S),im=ctx.createImageData(rW,rH),oi=ctx.createImageData(rW,rH),ocCanvas=blank(rW,rH),og=ocCanvas.getContext('2d');
 let weights=new Float32Array(rW*rH*4),base=f.base.data,oc=crownOcc.getContext('2d').getImageData(0,0,W,H).data;for(let y=0;y<rH;y++)for(let x=0;x<rW;x++){let a=terms(x/S,y/S);weights.set(a.slice(0,4),4*(y*rW+x))}
 const right={x:Math.floor(283*S),y:Math.floor(81*S),w:Math.floor(48*S),h:Math.floor(49*S)};let rightImg=ctx.createImageData(right.w,right.h),rw=new Float32Array(right.w*right.h);for(let y=0;y<right.h;y++)for(let x=0;x<right.w;x++)rw[y*right.w+x]=terms((x+right.x)/S,(y+right.y)/S)[4];
 function frame(t){let b=lob.map((_,i)=>breeze(i,t)),d=im.data,o=oi.data;
 for(let y=0;y<rH;y++)for(let x=0;x<rW;x++){let k=4*(y*rW+x),dx=0,dy=0;for(let j=0;j<4;j++){dx+=weights[k+j]*b[j][0];dy+=weights[k+j]*b[j][1]}let sx=clip(x-dx*S,0,W-2),sy=clip(y-dy*S,0,H-2),xi=sx|0,yi=sy|0,ax=sx-xi,ay=sy-yi,v=(yi*W+xi)*4,a00=(1-ax)*(1-ay),a10=ax*(1-ay),a01=(1-ax)*ay,a11=ax*ay;
 for(let ch=0;ch<4;ch++){let u=v+ch;d[k+ch]=a00*base[u]+a10*base[u+4]+a01*base[u+4*W]+a11*base[u+4*W+4];o[k+ch]=a00*oc[u]+a10*oc[u+4]+a01*oc[u+4*W]+a11*oc[u+4*W+4]}}
 ctx.putImageData(im,0,0);og.putImageData(oi,0,0);
 for(let y=0;y<right.h;y++)for(let x=0;x<right.w;x++){let k=y*right.w+x,g=rw[k],sx=clip(right.x+x-b[4][0]*g*S,0,W-2),sy=clip(right.y+y-b[4][1]*g*S,0,H-2),xi=sx|0,yi=sy|0,ax=sx-xi,ay=sy-yi,v=(yi*W+xi)*4;for(let ch=0;ch<4;ch++){let u=v+ch;rightImg.data[k*4+ch]=mix(mix(base[u],base[u+4],ax),mix(base[u+W*4],base[u+W*4+4],ax),ay)}}ctx.putImageData(rightImg,right.x,right.y);
 }return {frame,ocCanvas,rH,rW}}
function paintLeaf(l,t){
 let held=l.stage==='held',p=l.p,U=l.U,V=l.V;if(l.type==='twig'&&held){let a=attachedPose(l,t);p=a.p;U=a.U;V=a.V}
 else if(l.type==='source'&&held){let m=move(l.sx,l.sy,t);p=wp(l.sx+m[0],l.sy+m[1],l.z)}
 let cp=project(p);if(cp[2]<1||cp[0]<-10||cp[0]>400||cp[1]<-8||cp[1]>228)return;
 if(!held&&p[0]>bank&&p[2]<.78&&!polygonHit(cp[0]*K,cp[1]*SY,meta.water_poly))return;
 if((l.stage==='rest'||l.type==='road'||l.stage==='settle')&&!polygonHit(cp[0]*K,cp[1]*SY,meta.ground_poly))return;
 const n=unit(cross(U,V)),eye=unit([-p[0],-p[1],1.65-p[2]]),fac=dot(n,eye),back=fac<0,fn=back?scale(n,-1):n;
 const lamps=[[-6,13,2.5],[1.8,23,2.8]],warm=lamps.reduce((v,a)=>{let d=sub(a,p),reach=ga(norm(d),0,2.5);return v+reach*Math.max(0,dot(fn,unit(d)))*.47},0);
 let sky=.78+.24*Math.max(0,dot(fn,unit([-.35,-.16,.91]))),e=l.stage==='wet'?.75:1;let lum=held?l.base:l.base*sky*e+warm*(1+.24*l.dry);let name=l.name,saturation=l.pig;if(l.type==='source'&&held){lum=1;saturation=1}
 if(l.type==='road'&&!held){let tr=.02*Math.sin(t*3+l.phi)*Math.abs(l.angle||0);lum=l.base*(.89+tr)+warm}
 if(l.stage==='air')lum=mix(l.base,lum,sm(0,.22,t-l.rel));if(l.id===24){let lamp=wp(133,105,9.0),lightVec=unit(sub(lamp,p)),viewFactor=Math.max(0,dot(fn,lightVec)),distance=ga(norm(sub(lamp,p)),0,8);let amber=distance*viewFactor**2*.32;lum=held?l.base:lum+amber;saturation=held?l.pig:.96;}const tex=(l.type==='source'&&held)?raw[name]:tint(name,lum,saturation,(!held&&(l.id===24?!back:back)));let nrm=unit(cross(U,V)),bend=l.stage==='air'?l.flex:0;
 let surf=(u,v)=>project(sum(p,sum(sum(scale(U,(u-.5)*l.ww),scale(V,(v-.5)*l.hh)),scale(nrm,l.ww*bend*(Math.abs(u-.40)**1.5+Math.pow(v-.41,2)*.30)))));
 let pa=surf(0,0),pb=surf(1,0),pc=surf(0,1),D=Math.max(Math.hypot(pb[0]-pa[0],pb[1]-pa[1]),Math.hypot(pc[0]-pa[0],pc[1]-pa[1]));let shade=l.stage==='air'&&p[2]>.015&&p[2]<.42&&p[0]<bank,ground=l.type==='road'||l.stage==='rest'||l.stage==='settle';
 if((shade||ground)&&!held){let s=project([p[0]+p[2]*.17,p[1]+p[2]*.08,.004]);if(polygonHit(s[0]*K,s[1]*SY,meta.ground_poly)){let alpha=ground?.23:.16*(1-sm(.02,.42,p[2]));ctx.save();ctx.fillStyle='rgba(21,19,22,'+alpha.toFixed(3)+')';ctx.beginPath();ctx.ellipse(s[0]*S,s[1]*S,Math.max(.4,D*(.35+.4*p[2]))*S,Math.max(.24,D*(.08+.11*p[2]))*S,l.theta?l.theta*.08:0,0,Math.PI*2);ctx.fill();ctx.restore()}}
 if(Math.abs((pb[0]-pa[0])*(pc[1]-pa[1])-(pb[1]-pa[1])*(pc[0]-pa[0]))<.04)return;
 // Expose a short shutter interval for legible nearest tumblers, at > ~1 px travel per shutter only.
 const draw=(ox,oy,alpha)=>affine(ctx,tex,pa[0]+ox,pa[1]+oy,pb[0]-pa[0],pb[1]-pa[1],pc[0]-pa[0],pc[1]-pa[1],alpha);
 let prev=l.stage==='air'?project(sub(p,scale(l.v,shutter))):cp,dx=prev[0]-cp[0],dy=prev[1]-cp[1],dv=Math.hypot(dx,dy);if(dv>1.1&&D>3.0){let q=Math.min(2.1,dv)/dv;draw(dx*q*.50,dy*q*.50,.17);draw(0,0,.89)}else draw(0,0,1);
}
let warp,mask;
function worldRender(t){let car=f.carAt(t);f.events=events;ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;f.renderSurface(t,car);warp.frame(t);
 const q=[{d:car.p.d+1.65,fn:()=>f.drawCar(car)}];for(let o of meta.occluders){q.push({d:o.depth,fn:()=>{if(o.name!=='near-crown'){f.drawOcc(o);return}
  // Already warped true foreground for all moving branches and rear leaves, lower portion rest original.
  ctx.drawImage(warp.ocCanvas,0,0);ctx.save();ctx.beginPath();ctx.rect(0,warp.rH,W,H-warp.rH);ctx.clip();f.drawOcc(o);ctx.restore()}})}
 for(let b of trees)q.push({d:project(wp(b.x,b.y,b.depth))[2]+.002,fn:()=>drawTwig(b,t)});
 for(let l of L){let p=l.type==='twig'&&l.stage==='held'?attachedPose(l,t).p:l.p,d=project(p)[2];if(l.type==='source'&&l.stage==='held')d=Math.min(d,5.84);
 q.push({d:d-.002,fn:()=>paintLeaf(l,t)})}q.sort((a,b)=>b.d-a.d);for(let v of q)v.fn();ctx.setTransform(1,0,0,1,0,0)}
async function main(){fs.mkdirSync(Q,{recursive:true});fs.mkdirSync(path.join(Q,'wide'),{recursive:true});for(let file of fs.readdirSync(A))if(/\.(jpg|png)$/.test(file))a[path.parse(file).name]=await loadImage(path.join(A,file));for(let file of fs.readdirSync(path.join(DIR,'assets')))if(file.endsWith('.png'))raw[path.parse(file).name]=await loadImage(path.join(DIR,'assets',file));for(let k of ['leaf-00','leaf-01','leaf-02','leaf-03'])raw[k]=a[k];
 let unc=a.plate,c=blank(unc.width,unc.height),cg=c.getContext('2d');cg.drawImage(unc,0,0);let old=a['near-crown'],o=blank(old.width,old.height),og=o.getContext('2d');og.drawImage(old,0,0);
 for(let q of lobes){let [x,y,w,h]=q.box,key='lobe-'+q.id;raw[key]=await loadImage(path.join(DIR,'lobes',key+'.png'));let reveal=await loadImage(path.join(DIR,'lobes','reveal-'+q.id+'.png'));cg.drawImage(reveal,x,y);og.globalCompositeOperation='destination-out';og.drawImage(raw[key],x,y);og.globalCompositeOperation='source-over'}
 a.plate=c;a['near-crown']=o;f=new Film(can,a,meta,blank);setup();let occ=blank(W,H);occ.getContext('2d').drawImage(o,0,0,o.width/K*S,o.height/SY*S);warp=newWarp(occ);
 let args=process.argv.slice(2),[lo,hi]=(args.find(x=>x.startsWith('range='))?.slice(6)||'0:96').split(':').map(Number),keys=args.includes('keys'),state=args.includes('state'),tn=0,rows=[],ids=sha(L.map(l=>l.id));
 for(let i=0;i<hi;i++){let t=i/24;while(tn+dt<=t+.00001){tn+=dt;step(tn)}if(i<lo)continue;
 let times=[0,8,15,22,30,34,42,51,59,68,78,90,95];let vis=i<144||i>=240;if(!state&&vis&&(!keys||times.includes(i))){worldRender(t);fs.writeFileSync(path.join(Q,'wide',String(i).padStart(3,'0')+'.png'),can.toBuffer('image/png'))}
 let groups={};for(let l of L)groups[l.type+'_'+l.stage]=(groups[l.type+'_'+l.stage]||0)+1;
 let car=f.carAt(t);rows.push({i,t,carZ:car.z,carX:car.x,ids,c:groups,world:sha(L.map(l=>[l.id,l.stage,l.p,l.v,l.U,l.V,l.rel])),leaves:L.length,events:events.length});if(i%24===0)console.log(i,groups,Math.round(tn*100)/100)}
 fs.writeFileSync(path.join(Q,'wide-'+lo+'-'+hi+(keys?'-keys':'')+(state?'-state':'')+'.json'),JSON.stringify({ids,rows,events,log},null,1));console.log('OK-M9b',lo,hi,L.length,log.length,events.length)}
main().catch(e=>{console.error(e);process.exit(1)});

