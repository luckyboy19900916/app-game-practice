/* M3b physical port. Fixed 240Hz time, true alpha-based 3D collision, finite-difference field.
   Texture rig includes sparse analytic cubic coefficients, not sampled frame motion. */
(function(root){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),sat=x=>clamp(x,0,1),smooth=(a,b,t)=>{let q=sat((t-a)/(b-a));return q*q*(3-2*q)},mix=(a,b,t)=>a*(1-t)+b*t;
function spline(s,t,der=0){
 let i=0;while(i<s.x.length-2&&t>s.x[i+1])i++;let v=t-s.x[i],C=s.c;
 return C[0][i].map((a,j)=>der===0?((a*v+C[1][i][j])*v+C[2][i][j])*v+C[3][i][j]:der===1?(3*a*v+2*C[1][i][j])*v+C[2][i][j]:6*a*v+2*C[1][i][j]);
}
function branchPose(t,delta=[0,0,0],release=.55){
 let f=.7*Math.sin(t*5-.45)+.3*Math.sin(t*8.5+.25),p=Math.max(0,t-release),recoil=Math.exp(-6*p)*Math.sin(13.5*p);
 return [-.36+.010*f+delta[0],[91+.8*f-.85*recoil+delta[1],53+1.4*f-2.25*recoil+delta[2]]];
}
function project(p){return [195+325*p[0]/p[2],16+325*(.573-p[1])/p[2]]}
function unproject(x,y,z){return [(x-195)*z/325,.573-(y-16)*z/325,z]}
function geometry(rig,coords,P,q){
 const[pitch,roll,yaw,bend]=q,sp=Math.sin(pitch),cp=Math.cos(pitch),sr=Math.sin(roll),cr=Math.cos(roll),sy=Math.sin(yaw),cy=Math.cos(yaw),unit=rig.world.unit,u0=rig.uvc[0],v0=rig.uvc[1],stem=rig.stem[0];
 return coords.map(([U,V])=>{let x=(U-u0)*unit,y=(v0-V)*unit,r=(U-stem)*unit/.25,z=bend*(.42*r*r+1.4*(y/.12)**2-.25*r*y/.10);
  let y1=cp*y-sp*z,z1=sp*y+cp*z,x2=cr*x-sr*y1,y2=sr*x+cr*y1;return [cy*x2+sy*z1+P[0],y2+P[1],-sy*x2+cy*z1+P[2]]});
}
function wind(rig,x,z,t){
 let u=x+.058*Math.sin(5*z+2*x+t*.8),v=z+.047*Math.sin(4.1*x-1.4*z+t*.6),h=0;
 for(let [kx,kz,om,a,p] of rig.waves)h=Math.fround(h+a*Math.sin(kx*u+kz*v-om*t+p));return h;
}
class Water {
 constructor(){Object.assign(this,{ds:.0075,nx:232,nz:192,x0:-.64,z0:.51,c:.52});let n=this.nx*this.nz;this.h=new Float32Array(n);this.v=new Float32Array(n);this.damp=new Float64Array(n);this.active=false;this.eventCount=0;for(let j=0;j<this.nz;j++)for(let i=0;i<this.nx;i++){let e=Math.min(i,this.nx-i-1,j,this.nz-j-1);this.damp[j*this.nx+i]=1.12+19*Math.max(0,1-e/14)**2;}}
 impulse(x,z,speed,r=.017,amp=1.5){this.active=true;this.eventCount++;for(let j=0;j<this.nz;j++)for(let i=0;i<this.nx;i++){let q=((this.x0+i*this.ds-x)**2+(this.z0+j*this.ds-z)**2)/(2*r*r);this.v[j*this.nx+i]+=amp*speed*(1-q)*Math.exp(-q)*1.5}}
 step(dt){if(!this.active)return;let {h,v,nx,nz,ds,c,damp}=this,A=c*c/(ds*ds);for(let j=1;j<nz-1;j++)for(let i=j*nx+1;i<(j+1)*nx-1;i++){let lap=Math.fround(Math.fround(Math.fround(Math.fround(h[i-1]+h[i+1])+h[i-nx])+h[i+nx])-Math.fround(4*h[i]));v[i]+=(A*lap-damp[i]*v[i])*dt}for(let i=0;i<h.length;i++)h[i]+=v[i]*dt}
 sample(x,z){let X=(x-this.x0)/this.ds,Z=(z-this.z0)/this.ds,{nx,nz,h}=this;if(X<0||Z<0||X>nx-1||Z>nz-1)return 0;let i=Math.min(nx-2,Math.floor(X)),j=Math.min(nz-2,Math.floor(Z)),a=X-i,b=Z-j,k=j*nx+i;return Math.fround((h[k]*(1-a)+h[k+1]*a)*(1-b)+(h[k+nx]*(1-a)+h[k+nx+1]*a)*b)}
 peak(){let m=0;for(let v of this.h)m=Math.max(m,Math.abs(v));return m;}
}
class Shot{
 constructor(rig,{pressure=true}={}){this.rig=rig;this.pressure=pressure;this.windBound=rig.waves.reduce((sum,w)=>sum+Math.abs(w[3]),0)+1e-6;this.reset()}
 reset(){this.w=new Water();this.t=0;this.dt=1/240;this.release=.55;this.offset=0;this.P=unproject(...branchPose(.55)[1],1.39);this.vel=[0,0,0];this.status='branch';this.event=null;this.gusts=[];this.q=[0,0,0];this.wet=null;this.interactionCount=0;this.airlast=null;this.deflection=[0,0,0]}
 addWind(x,y,dx=0,dy=0,strength=.45){ // local screen gesture, translated to the same world camera coordinate.
  const p=unproject(x,y,1.37),t=this.t;this.interactionCount++;this.gusts=this.gusts.filter(g=>t-g.t<1.4).slice(-5);this.gusts.push({t,p,dx:clamp(dx,-1,1),dy:clamp(dy,-1,1),strength:clamp(strength,0,1)});
 }
 localFlow(P,t){let out=[0,0,0];for(let g of this.gusts){let age=t-g.t;if(age<0||age>1.4)continue;let d2=(P[0]-g.p[0])**2+(P[1]-g.p[1])**2+(.35*(P[2]-g.p[2]))**2,k=Math.exp(-d2/.12)*smooth(0,.10,age)*Math.exp(-2.5*age)*g.strength;
  out[0]+=k*(.30+.40*g.dx);out[1]+=k*(.18-.29*g.dy);out[2]+=k*.11;}return out.map(v=>clamp(v,-.45,.45))}
 branch(t){let q=unproject(...branchPose(t,[0,0,0],this.release)[1],1.39),g=this.localFlow(q,t);return branchPose(t,[.075*g[0],5*g[0],-6*g[1]],this.release)}
 airpose(t){let[p,r,y]=spline(this.rig.rotation,t+this.offset);return [p,r,y,.015*smooth(.55,.79,t+this.offset)]}
 onset(P,t,pose){let q=geometry(this.rig,this.rig.opaqueSamples,P,pose),minY=Infinity,d=Infinity,p=null;for(let v of q)minY=Math.min(minY,v[1]);const bound=this.windBound;for(let v of q){if(v[1]>minY+2*bound)continue;let y=v[1]-wind(this.rig,v[0],v[2],t)-this.w.sample(v[0],v[2]);if(y<d){d=y;p=v}}return[d,p]}
 step(){
  let dt=this.dt,t=this.t+dt;
  if(this.status==='branch'){
   let flow=this.localFlow(unproject(...branchPose(this.t)[1],1.39),t);if(t>.26&&flow[0]>.07)this.release=Math.min(this.release,.43);
   if(t>=this.release){this.offset=.55-this.release;this.P=unproject(...this.branch(this.release)[1],1.39);this.vel=spline(this.rig.goal,.55,1);this.status='air'}
  }
  if(this.status==='air'){
   let p=this.airpose(t),[before,prev]=this.airlast||this.onset(this.P,this.t,this.airpose(Math.max(this.release,this.t))),u=t+this.offset,G=[0,-9.81,0],drag=9.2,v=spline(this.rig.goal,u,1),a=spline(this.rig.goal,u,2),goal=spline(this.rig.goal,u),flow=this.localFlow(this.P,t);
   for(let j=0;j<3;j++){this.deflection[j]=clamp(this.deflection[j]+dt*(.84*flow[j]-.50*this.deflection[j]),-.075,.075);let desired=v[j]+(a[j]-G[j])/drag+4*(goal[j]+this.deflection[j]-this.P[j])+1.1*(v[j]-this.vel[j])+flow[j];this.vel[j]+=(G[j]+drag*(desired-this.vel[j]))*dt;this.P[j]+=this.vel[j]*dt;}
   let [d,tip]=this.onset(this.P,t,p);this.airlast=[d,tip];
   if(d<=0&&t>1.5-this.offset&&this.P[0]>-.07){this.P[1]-=d;let tipSpeed=Math.min(-.11,(tip[1]-prev[1])/dt);this.event={t,tip,center:[...this.P],vy:this.vel[1],pixel:project(tip),minimum_signed_separation_before:before,minimum_signed_separation_after:d,air_orientation:[...p],tip_vy:tipSpeed};if(this.pressure)this.w.impulse(tip[0],tip[2],Math.max(-.72,tipSpeed),.025,1.35);this.status='wet';this.wet=p;this.q=[...this.vel];this.q[0]=clamp(this.q[0]*.53,.09,.19);this.q[2]*=.22;}
  }
  if(this.status==='wet'){
   let d=t-this.event.t,flow=this.localFlow(this.P,t);this.P[0]+=dt*this.q[0]*Math.exp(-d*2.1)+dt*.013+dt*.045*flow[0];this.P[2]+=dt*this.q[2]*Math.exp(-d*2.6)+dt*.004+dt*.035*flow[2];
   let pose=this.wetpose(t),g=geometry(this.rig,this.rig.opaqueSamples,this.P,pose),rr=g.map(p=>p[1]-wind(this.rig,p[0],p[2],t)).sort((a,b)=>a-b),s=.14*(rr.length-1),i=Math.floor(s);this.P[1]-=mix(rr[i],rr[Math.min(i+1,rr.length-1)],s-i)+.0009;
  }
  this.w.step(dt);this.t=t;
 }
 wetpose(t){let d=Math.max(0,t-this.event.t),u=1-Math.exp(-5.2*d),[p0,r0,y0,b0]=this.wet;return [mix(p0,Math.PI*2+Math.PI/2-.10,u)+.12*Math.exp(-4*d)*Math.sin(15*d),mix(r0,-.04,u)+.03*Math.sin(d*2.5),mix(y0,.24,u),mix(b0,.007,u)]}
 advance(t){while(this.t+this.dt<=t+1e-7)this.step();if(this.status==='branch'){let [a,c]=this.branch(t);return [unproject(...c,1.39),[0,-a,0,0]]}if(this.status==='air')return [[...this.P],this.airpose(t)];return [[...this.P],this.wetpose(t)]}
 diagnostics(t){let [p,q]=this.advance(t??this.t);return {time:this.t,status:this.status,center:p,pixel:project(p),orientation:q,contact:this.event,pressurePeak:this.w.peak(),pressureEvents:this.w.eventCount,interactionCount:this.interactionCount}}
}
const api={Shot,Water,wind,geometry,project,unproject,branchPose,spline};if(typeof module!=='undefined')module.exports=api;else root.M5Physics=api;
})(typeof window!=='undefined'?window:globalThis);
