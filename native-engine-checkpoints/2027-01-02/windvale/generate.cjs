// Windfall | a lake-country gliding route. Dimensions in metres, Y up.
'use strict';
const fs=require('node:fs'),path=require('node:path');
let seed=44106;
function random(){ seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; }
const R=(a,b)=>a+(b-a)*random(), pick=a=>a[Math.floor(random()*a.length)], {sin,cos,abs,exp,hypot,max,min,floor,PI}=Math;
const round=x=>Math.round(x*1000)/1000, clamp=(t,a=0,b=1)=>max(a,min(b,t)),rad=PI/180;
function smooth(t){t=clamp(t);return t*t*(3-2*t)}
const objects=[], terrain={x:-92,z:-114,nx:185,nz:165,step:1,h:[],colors:[]};
function add(shape,p,s,color,r,attrs){
 const obj={shape,p:p.map(round),s:s.map(round),color};
 if(r)obj.r=r.map(round);
 objects.push(Object.assign(obj,attrs));return obj;
}
const box=(...args)=>add('box',...args), ball=(...args)=>add('sphere',...args), cyl=(...args)=>add('cyl',...args), cone=(...args)=>add('cone',...args);
const wax='#fff3ce',blue='#244360',wood='#885037',bark='#573730',honey='#d68a46',dark='#352d35',hot='#d4402c',red='#f06135',roof='#a53636',light='#ffc247',foam='#c6fff5',water='#2db4ba';
const greens=['#19535a','#286853','#338264','#6aa444','#9cc442','#c8d94b'];
const gold=['#965127','#d86829','#f39722','#ffbc32','#ffe166'];
const rock=['#4c6272','#72908f','#a7b19a','#dbcc9e'];
const grass=['#579932','#8ab431','#a9cc42','#c8de43','#f1dc57','#e4e279'];
const meadow=['#316432','#538636','#81ad32','#b1c840','#d2d65a'];
const bloom=['#fff7d1','#ffad1d','#ec3d42','#fb7091','#a884ee','#698cff'];
const g=(x,z,cx,cz,sx,sz)=>exp(-(((x-cx)/sx)**2+((z-cz)/sz)**2));
const trail=z=>z>1? 1+2.5*sin((18-z)*.21)+.25*sin(z*.6) :1+2.5*sin(17*.21)-.27*z;
const mill=[11,-3];
const mts=[[-93,-86,34,34],[-68,-101,29,41],[-46,-94,23,34],[-22,-100,23,43],[-7,-92,17,34],[17,-98,30,34],[34,-101,21,46],[53,-92,22,32],[62,-93,22,34],[84,-91,27,43]];
function H(x,z){
 const ripple=.33*sin(x*.37+z*.24)+.75*sin(x*.16-z*.12)+.22*cos(z*.54-x*.3);
 const u=x+2.8+3.7*sin(z*.12),shore=hypot(u*.98,(z+39)*.89)+ripple;
 const start=18+(z-20)*.665+.8*cos(.28*(z-20))+.52*ripple;
 let y=max(-2,start-1.1);
 y=max(y,-2+clamp((shore-23)*.57,-4,11)+1.3*ripple);
 y+=9.35*g(x,z,11,-3,7.3,7.6)+2.1*g(x,z,-10,9,5.4,6.9);
 y+=5.8*g(x,z,-13,-44,5.4,4.5)+4.5*g(x,z,12,-59,7.6,6.3);
 y+=7*g(x,z,-34,-24,12,11)+6.2*g(x,z,30,-27,8,11);
 y+=7*g(x,z,5,-81,18,4)+4*g(x,z,-19,-71,11,6);
 const contour=abs(x)-36+.14*abs(z+30)+4*sin(.15*z);
 y+=max(0,contour)*(.52+.17*cos(z/7+x/9))+.9*ripple*smooth(contour*.22);
 y+=2.3*g(x,z,-12,-57,7,3);
 let ridge=-5;
 for(const [px,pz,w,peak] of mts)ridge=max(ridge,peak-hypot((px-x)*peak/w,(pz-z)*1.25));
 const crags=1.42*sin(x*.73+z*.35)+.87*cos(x*1.32-z*.46)+1.4*sin(x*.4-z*.6)+1.23*cos(x*.91-z*.37);
 return max(y,ridge+crags*smooth((ridge-6)*.2));
}
const T=terrain;
for(let j=0;j<T.nz;j++)for(let i=0;i<T.nx;i++){
 const z=j+T.z,x=i+T.x,y=H(x,z),edge=abs(x-trail(z));
 let clr;
 const tone=sin(x*.33-z*.19)*.38+cos(z*.31+x*.21)*.32+R(-.22,.22);
 if(z<-78&&y>13||abs(x)>55&&y>20)clr=y>28+2.7*tone+1.7*sin(x*.7)? pick(['#eff9ff','#d5eeff','#edf8ff']):y>20?pick(['#7797bd','#84a8c5','#7094ab']):'#608da1';
 else if(y<.04)clr='#4edfc8';
 else if(y<.9)clr='#ecd99a';
 else if(z<-65||abs(x)>33)clr=tone>.1?'#81ad56':'#4a9471';
 else if(z>-16&&z<34&&edge<1.12+R(-.26,.17))clr=pick(['#e8ba6c','#e8ce87']);
 else clr=meadow[clamp(floor(2.4+tone*2),0,4)];
 T.h.push(round(y));T.colors.push(clr);
}
function height(x,z){
 const ix=floor(x-T.x),iz=floor(z-T.z), k=iz*T.nx+ix, a=x-ix-T.x,b=z-iz-T.z,h=T.h;
 // Match the renderer's (00,10,01), (10,11,01) triangles exactly.
 return a+b<=1?h[k]*(1-a-b)+h[k+1]*a+h[k+T.nx]*b:
 h[k+1]*(1-b)+h[k+T.nx]*(1-a)+h[k+T.nx+1]*(a+b-1);
}
box([0,-.215,-39],[80,.43,76],water,null,{rough:.32,metal:.05});
for(let i=0;i<740;i++)random();
// The little mill: hand-laid planking, wraparound timber gallery and four striped canvas sails.
const [mx,mz]=mill, my=height(mx,mz)-.3;
const rotorPivot=[mx,round(my+6.55),mz+2.32];
function millHouse(){
 const p=(x,y,z)=>[mx+x,my+y,mz+z];
 cyl(p(0,2.27,0),[4.15,5.35,4.15],wax);
 cyl(p(0,5.67,0),[3.55,2.54,3.55],'#fff4d9');
 cyl(p(0,.53,0),[4.29,1.55,4.29],rock[1]);
 cyl(p(0,1.36,0),[4.23,.14,4.23],wood);
 cyl(p(0,6.95,0),[3.88,.36,3.88],bark);
 cone(p(0,8.41,0),[4.56,2.82,4.56],hot);
 cone(p(0,8.94,0),[3.14,2.08,3.14],red);
 cyl(p(0,9.87,0),[.09,1.36,.09],dark);
 ball(p(0,10.5,0),[.28,.28,.28],light);
 box(p(.48,10.16,0),[1.02,.43,.055],red,[0,0,8]);
 cyl(p(0,4.74,0),[5.11,.22,5.11],bark);
 for(let i=0;i<20;i++){
   const a=2*PI*i/20,b=a+PI/20;
   cyl(p(2.47*sin(a),5.22,2.47*cos(a)),[.087,.99,.087],wood);
   box(p(2.44*sin(b),5.68,2.44*cos(b)),[.8,.098,.093],honey,[0,b/rad,0]);
   if(i%2==0)box(p(2.26*sin(a),4.18,2.26*cos(a)),[.13,1.08,.13],bark,[0,a/rad,-19]);
 }
 for(let i=0;i<8;i++){
   const a=i*PI/4;
   const pane=(r,t,y)=>p(r*sin(a)+t*cos(a),y,r*cos(a)-t*sin(a));
   const r=[0,a/rad,0];
   box(pane(2.05,0,3.2),[.84,1.21,.17],wood,r);
   box(pane(2.16,0,3.2),[.65,1.025,.065],blue,r);
   box(pane(2.2,0,3.2),[.055,1.05,.055],wax,r);
   box(pane(2.2,0,3.26),[.66,.055,.055],wax,r);
   box(pane(2.2,0,2.56),[1,.12,.28],bark,r);
   box(pane(1.76,0,6.19),[.57,.68,.16],dark,r);
 }
 for(let j=0;j<9;j++){
   const w=(j-4)*.14;
   box(p(-1.52+w*.7,1.28,1.52+w*.7),[.134,2.41,.18],j%2?wood:honey,[0,-45,0]);
 }
 for(let d of [-1,1]){
  box(p(-1.52+d*.51,1.28,1.52+d*.51),[.15,2.66,.32],bark,[0,-45,0]);
  box(p(-1.61,1.28+d*.89,1.61),[1.5,.15,.09],bark,[0,-45,0]);
 }
 box(p(-1.6,2.67,1.6),[1.89,.15,.78],hot,[0,-45,0]);
 ball(p(-1.86,1.18,1.41),[.21,.21,.21],light);
 for(let i=0;i<12;i++){
  const a=i*PI/6;
  box(p(2.1*sin(a),3.1,2.1*cos(a)),[.085,3.4,.12],honey,[0,a/rad,0]);
 }
 cyl(p(0,6.55,2.07),[.78,.8,.78],wood,[90,0,0]);
 for(let j=0;j<4;j++){
   const a=j*90+29,c=cos(a*rad),s=sin(a*rad);
   function sail(x,y,z,w,h,d,col){box([mx+c*x-s*y,rotorPivot[1]+s*x+c*y,rotorPivot[2]+z],[w,h,d],col,[0,0,a],{group:'rotor'})}
   sail(0,2.53,0,.14,5.2,.14,bark);
   sail(.58,3.48,.018,1.06,3.33,.07,'#ffedbb');
   sail(.58,4.94,.06,1.08,.43,.04,hot);
   sail(.58,4.46,.06,1.08,.17,.04,red);
   sail(1.09,3.46,.096,.049,3.45,.053,wood);
   for(let j=0;j<6;j++)sail(.54,1.84+j*.658,.09,1.23,.057,.055,honey);
 }
 cyl(p(0,6.55,2.58),[.95,.33,.95],roof,[90,0,0]);
 cyl(p(0,6.55,2.81),[.55,.17,.55],light,[90,0,0]);
}
millHouse();
// Lake settlement and three sailing boats.
const homes=[],obstacles=[],sails=[];
function obstacle(x,z,rx,rz,bottom,top){obstacles.push([x-rx,bottom,z-rz,rx*2,top-bottom,rz*2].map(round))}

function cottage(x,z,k,col=red){
 const idx=homes.length,start=objects.length;
 homes.push([x,z]);
 const h=max(.68,height(x,z)-.12*k), p=(a,b,c)=>[x+a*k,h+b*k,z+c*k];
 box(p(0,1.27,0),[3.6*k,2.6*k,2.65*k],wax);
 box(p(0,-3.24,0),[3.74*k,6.69*k,2.76*k],'#87755f');
 box(p(0,.015,0),[3.92*k,.21*k,2.88*k],'#b39777');
 for(let n=0;n<6;n++)box(p(0,-.31-n*.39,1.39),[3.77*k,.065*k,.06*k],'#6f5f52');
 box(p(0,2.68,0),[3.23*k,1.34*k,1.34*k],wax,[45,0,0]);
 for(const side of [1,-1])box(p(0,3.15,side*.81),[4.1*k,.23*k,2.2*k],col,[side*37,0,0]);
 box(p(0,3.84,0),[4.25*k,.18*k,.21*k],roof);
 for(let i=0;i<4;i++)box(p(0,3.21+(i-1.5)*.32,.82-(i-1.5)*.43),[4.22*k,.09*k,.12*k],roof,[36,0,0]);
 for(let d of [-1,1])box(p(d*1.73,.92,1.31),[.13*k,3.11*k,.17*k],wood);
 box(p(0,.26,1.36),[3.74*k,.15*k,.15*k],wood);
 box(p(.93,3.74,-.31),[.42*k,1.47*k,.45*k],wood);
 for(const dx of [-1,0,1])box(p(dx,dx?1.63:1,1.34),[.57*k,(dx?.8:2)*k,.06*k],dx?(sin(x*2+dx)<.48?'#ffb448':blue):bark,null,dx&&sin(x*2+dx)<.48?{glow:1.46}:undefined);
 for(const d of [-1,1]){
  for(const b of [-1,1])box(p(d+.41*b,1.62,1.375),[.18*k,.95*k,.065*k],col);
  box(p(d,1.2,1.45),[.94*k,.145*k,.225*k],wood);
  box(p(d,1.62,1.4),[.06*k,.95*k,.045*k],wax);
  box(p(d,1.62,1.4),[.63*k,.06*k,.045*k],wax);
 }
 box(p(0,2.47,1.33),[3.94*k,.13*k,.22*k],wood);
 for(let side of [-1,1]){
  box(p(1.81*side,1.7,.1),[.05*k,.9*k,.7*k],'#ffbf54',null,{glow:1.02});
  box(p(1.85*side,1.7,.1),[.034*k,.96*k,.062*k],bark);
  box(p(1.85*side,1.7,.1),[.034*k,.061*k,.79*k],bark);
  for(let i of [-1,1])box(p(1.85*side,1.7,.1+i*.45),[.08*k,1.12*k,.19*k],wood);
  box(p(1.85*side,2.49,0),[.08*k,.11*k,3.16*k],wood);
 }
 box(p(0,2.12,1.47),[1.01*k,.13*k,.45*k],wood);
 box(p(0,1.28,1.392),[.33*k,.54*k,.036*k],'#ffc980',null,{glow:1.1});
 for(let i of [-1,0,1])box(p(0,1.28+i*.24,1.419),[.38*k,.047*k,.041*k],wood);
 box(p(0,1.28,1.419),[.037*k,.54*k,.041*k],wood);
 for(let i of [-1,1])for(let n=0;n<5;n++)ball(p(i+(n-2)*.16,1.31+.044*sin(n),1.52),[.15*k,.15*k,.15*k],n%2?red:'#ffc244');

 const tone=['#2a6571','#bd4d2d','#1f6c66','#984233','#485269'][idx%5];
 const plaster=['#f8c996','#efe2cb','#f6d8a9','#e79f70','#ffecc0'][idx%5];
 const high=idx%4===2||idx===8||idx===11;
 const B=(a,b,c,w,v,d,color,r)=>box(p(a,b,c),[w*k,v*k,d*k],color,r);
 if(high){
  for(const o of objects.slice(start)){
   if(o.p[1]>h+2.49*k)o.p[1]+=1.84*k;
  }
  B(0,3.41,0,3.57,1.87,2.64,plaster);
  B(0,2.53,0,3.92,.2,3.02,bark);
  for(let i of [-1.64,-.57,.57,1.64])B(i,3.47,1.37,.097,1.8,.12,bark);
  for(let i of [-1.08,0,1.08]){
    B(i,3.46,1.37,.74,1.06,.13,bark);
    let win=B(i,3.46,1.46,.6,.92,.03,i?'#ffc35b':'#fbe2a2');win.glow=1.25;
    B(i,3.46,1.48,.035,.96,.058,bark);
    B(i,3.56,1.48,.68,.052,.058,bark);
    B(i,2.93,1.52,.84,.12,.31,tone);
  }
  B(0,2.67,1.84,3.76,.14,1.19,wood);
  B(0,3.26,2.41,3.76,.082,.08,honey);
  for(let i=-8;i<=8;i++)B(i*.22,2.96,2.41,.04,.58,.06,bark);
  for(let j of [-1,1]){
    B(j*1.81,3.48,0,.11,1.83,2.65,wood);
    B(j*1.9,3.48,0,.11,.9,.82,'#ffbb58').glow=.93;
    B(j*1.95,3.48,0,.068,.9,.048,bark);
    B(j*1.95,3.48,0,.068,.05,.88,bark);
  }
 }
 let up=high?1.84:0;
 for(let j of [-1,1]){
  B(j*1.8,1.35,-1.32,.16,2.66,.17,bark);
  for(let n=0;n<6;n++)B(j*1.82,up+2.62+.175*n,0,.09,.18,2.58-.36*n,wood);
  B(j*1.9,up+2.93,0,.067,.4,.4,'#ffd378',[45,0,0]).glow=1.;
 }
 B(.93,up+4.47,-.31,.63,.18,.68,bark);
 for(let i=-8;i<=8;i++)B(i*.246,up+3.28,.89,.025,.066,2.21,tone,[37,0,0]);
 for(let n=0;n<6;n++)B(0,up+3.87-n*.227,.12+n*.301,4.225,.051,.062,tone,[37,0,0]);
 for(let d of [-1,1])for(let i=-4;i<=4;i++)B(i*.4,up+2.34,d*1.52,.125,.17,.5,bark);
 for(let i=0;i<5;i++)B(0,-i*.163,1.55+i*.23,1.26,.17,.31,'#a99375');
 if(!high&&idx%3!==0){
   for(let n=-6;n<=6;n++){
    B(.274*n,2.24,1.97,.278,.073,1.34,n%2?tone:wax,[19,0,0]);
    B(.274*n,1.96,2.56,.277,.18,.067,n%2?tone:wax);
   }
   for(let d of [-1,1])B(d*1.58,.87,2.48,.083,2.32,.083,bark);
 }
 for(const o of objects.slice(start)){
  if(o.color===wax&&o.s[1]>k*1.3)o.color=plaster;
  if(o.color===col&&o.s[1]<k*.25)o.color=tone;
  if(o.color===roof&&o.s[0]>k*4)o.color=tone;
 }
 if(idx===7||idx===10||idx===13){
  for(const o of objects.slice(start)){
   const [a,b,c]=o.p;
   o.p=[x+c-z,b,z-a+x].map(round);
   const r=o.r||[0,0,0];
   o.r=[0,90,-r[0]];
  }
 }
 obstacle(x,z,2.27*k,2.74*k,-2,h+(4.1+up)*k);
}
for(const [x,z,s] of [[17,-2,1.17],[17,-7,.9],[-13,-44,1.02],[-16.95,-44,.74],[-9.37,-45,.78],[-24,-59,1.18],[-15,-66,.86],[-19.4,-68,1.05],[7.8,-69,1.16],[12,-60,1.06],[16.7,-62,.83],[21,-58,1.3],[-28,-29,1.3],[-34,-33,.86],[-28,-51,.83],[30,-34,1.2],[32,-29,.83]])cottage(x,z,s,pick([red,hot,roof]));
for(const [x,z,k] of [[-4,-32,1.16],[7,-49,.85],[1,-60,.64]]){
 const p=(a,b,c)=>[x+a*k,b*k,z+c*k];
 const tri=(a,b,c,color)=>sails.push([a.map(round),b.map(round),c.map(round),color]);
 const quad=(a,b,c,d,color)=>{tri(a,b,c,color);tri(a,c,d,color)};
 const col=x<0?'#b93122':x===1?'#d69126':'#14657c';
 const frame=(t,d,l)=>p(t*1.76,.61+.16*t*t-l*.84,d*.57*(1-t*t)*(1-l*.38));
 for(let side of [-1,1]){
  for(let i=0;i<24;i++){
   const t=i/12-1,t2=t+1/12;
   for(let [lo,hi,c] of [[0,.1,wood],[.1,.2,wax],[.2,.57,col],[.57,1,'#26394d']])quad(frame(t,side,lo),frame(t2,side,lo),frame(t2,side,hi),frame(t,side,hi),c);
   quad(frame(t,side,0),frame(t2,side,0),frame(t2,0,0),frame(t,0,0),i%2?honey:wood);
   beam(frame(t,side,0),frame(t2,side,0),.046*k,wax);
  }
  const sail=(t,f)=>p(-.29+side*f*(side===1?1.83:1.17)*(1-t),1.01+3.39*t,.047+.39*sin(f*PI)*(1-t));
  for(let i=0;i<15;i++)for(let j=0;j<9;j++){
   const a=i/15,b=(i+1)/15,c=j/9,d=(j+1)/9;
   if(side<0&&(i>=12||j<1))continue;
   quad(sail(a,c),sail(a,d),sail(b,d),sail(b,c),i===2||i===3||i===10?col:j===8?'#f9cc7e':wax);
  }
  beam(p(-.29,4.32,0),p(side*1.67,.74,0),.021*k,bark);
  beam(p(-.29,1.01,0),p(side*1.54,1.01,0),.048*k,wood);
  for(let i=0;i<3;i++)cyl(p(-.74+i*.6,.357,side*.545),[.123*k,.061*k,.123*k],blue,[90,0,0]);
 }
 cyl(p(-.29,2.6,0),[.081*k,4.24*k,.081*k],wood);
 tri(p(-.28,4.68,0),p(-.28,4.33,0),p(.57,4.51,.13),red);
 ball(p(-.23,.012,0),[4.33*k,.032,1.31*k],foam);
 obstacle(x,z,1.76*k,.64*k,-.3,4.72*k);
}
function boulder(x,z,r) {
 const y=height(x,z); if(y<-.5)return;
 const dim=R(.56,1.05);
 add('stone',[x,y-.08,z],[r*1.32,r*dim,r*1.17],pick(rock),[R(-26,26),R(0,180),R(-19,19)]);
}
function closeToHouse(x,z){return homes.some(([a,b])=>abs(a-x)<2.44&&abs(b-z)<1.85)}
const stands=[];
function poplar(x,z,h) {
 if(closeToHouse(x,z)){random();random();random();return;}
 const y=height(x,z);if(y<.78||y>12.2&&z<-40)return;
 cyl([x,y+.25*h,z],[.07*h,.76*h,.07*h],bark);
 if(z>-21&&abs(x)<21){
  random();random();random();
  for(let i=0;i<48;i++){
    const t=i/48,a=i*2.39,r=h*(.045+.045*sin(t*PI)),w=h*(.19-.082*t);
    add("spray",[x+cos(a)*r,y+h*(.25+.77*t),z+sin(a)*r],[w,w*1.48,w],greens[1+floor(2*t+.16*sin(a))],[23,a/rad,11],{group:"leaf"});
  }
  return;
 }
 const start=objects.length-1;
 ball([x,y+.59*h,z],[h*.33,h*.85,h*.29],pick(greens.slice(0,3)),[0,0,R(-6,6)]);
 ball([x+.05*h,y+.79*h,z],[h*.22,h*.56,h*.21],pick(greens.slice(2,4)));
 stands.push([x,y,z,h,1,objects.slice(start)]);
}
function pine(x,z,h){
 if(closeToHouse(x,z)){random();random();return;}
 const y=height(x,z);if(y<.9||y>13.8&&z<-40)return;
 const start=objects.length;
 cyl([x,y+.18*h,z],[.105*h,h*.95,.105*h],bark);
 cone([x,y+.48*h,z],[.69*h,.72*h,.69*h],pick(greens.slice(0,3)));
 cone([x,y+.78*h,z],[.51*h,.68*h,.51*h],pick(greens.slice(1,4)));
 stands.push([x,y,z,h,0,objects.slice(start)]);
}
for(let i=0;i<8*105;i++)random();
for(const [x,z] of [[6,-4],[7,-6],[6.5,-7],[16,-12],[11,-13],[-10,-46],[-15,-42],[-10,-43],[14,0],[-9.2,4],[-10,6],[-9,3],[-8,1],[-12,10],[-12,8],[9,4]])poplar(x,z,R(3.3,6.3));
for(let i=0;i<1020;i++){
 const x=R(-66,66),z=R(-91,31);
 if(x*x*.91+(z+41)**2<380||abs(x)<18&&z>-24)continue;
 if(random()<.29)poplar(x,z,R(2.6,5.6));else pine(x,z,R(2.4,5.8));
}
for(let i=0;i<118;i++){
 const a=R(0,PI*2);const x=-2.8+sin(a)*R(24,31),z=-39+cos(a)*R(24,33);
 if(z>-24 && abs(x)<10)continue;pine(x,z,R(2,5.6));
}
for(let i=0;i<160;i++){
 const x=R(-31,31),z=R(-69,15);
 if(x*x*.91+(z+41)**2<380||abs(x)<4&&z>-22)continue;
 boulder(x,z,R(.4,2.5));
}
function beam(from,to,r,col,shape='box'){
 const [x,y,z]=from.map((v,i)=>to[i]-v);
 const length=hypot(x,y,z), mid=from.map((v,i)=>(v+to[i])*.5);
 return add(shape,mid,[r,length,r],col,[Math.atan2(z,y)/rad,0,-Math.asin(x/length)/rad]);
}
for(const side of [-1,1]){
 let last;
 for(let i=0;i<9;i++){
   const z=14.4-1.63*i,x=side*(4.25+sin(z*.36)*.29)+trail(z)*.47;
   const y=height(x,z),ht=R(.77,.99);
   box([x,y+ht*.39,z],[.135,ht*1.45,.16],wood,[0,0,R(-4,4)]);
   box([x,y+ht*1.08,z],[.175,.16,.18],wax);
   if(last)for(const at of [.34,.76])beam([last.x,last.y+at,last.z],[x,y+at,z],.104,honey);
   last={x,y,z};
 }
}
// Edges of a weathered dirt trail.
for(let i=0;i<280;i++){
 const z=R(-12,20),x=trail(z)+R(-1.2,1.2),y=height(x,z),w=R(.037,.3);
 ball([x,y+.01,z],[w,.08,w*.69],pick([rock[3],wax,honey,'#e8ce87']),[R(-35,-17),0,0]);
}
for(const [x,z,k] of [[-4,-5,.95],[-5,-6,.92],[-6,-4,1.02],[5,4,.8],[6,5,.91],[5.3,2,.94]]){
 const y=height(x,z),p=(a,b,c)=>[x+a*k,y+b*k,z+c*k];
 ball(p(0,.57,0),[1.1*k,.78*k,.8*k],wax);
 for(let d of [-1,1]){
  ball(p(-.45+d*.2,.72,.27),[.24*k,.13*k,.16*k],dark);
  ball(p(-.45+d*.09,.62,.445),[.046*k,.055*k,.04*k],wax);
 }
 ball(p(-.45,.75,.27),[.37*k,.25*k,.42*k],wax);
 ball(p(-.45,.58,.27),[.43*k,.47*k,.38*k],dark);
 for(const i of [-1,1])for(const j of [-1,1])cyl(p(.28*i,.24,j*.19),[.105*k,.52*k,.11*k],bark);
}
// Grass clumps, wild lupines and poppies. Discrete colour bands keep draws batched.
for(let i=0;i<24500;i++){
 const z=i<5200?R(9,21):R(-16,19),x=R(-1,1)*(i<5200?8:19);
 if(abs(x-trail(z))<R(.74,1.42))continue;
 const y=height(x,z),s=R(.21,.53);
 const col=pick(grass),angle=R(-34,20);
 for(let j=0;j<2;j++){
   const k=s*R(.78,1.25);
   cone([x+j*.06,y+k*.39,z],[.104,k,.061],j?col:pick(grass),[R(-17,18),0,angle+j*15],{group:'grass'});
 }
}
for(let i=0;i<130;i++){
 const z=i<68?R(11,19):R(-6,15),x=R(-1,1)*(i<68?7:16);
 if(abs(x-trail(z))<1.11)continue;
 let color=pick(bloom);
 for(let j=0;j<8;j++){
 const X=x+R(-1,1),Z=z+R(-.85,.85),y=height(X,Z);
 if(abs(X-trail(Z))<1.06)continue;
 const t=R(.27,.61),k=R(.072,.165);
 cyl([X,y+t*.46,Z],[.026,t,.026],greens[3]);
 ball([X,y+t,Z],[k,k*.79,k],color);
 if(i<42)ball([X+.018,y+t+.026,Z+.034],[k*.48,k*.46,k*.53],light);
 }
}
// Soft banks of cloud and a flock low across the far ridge.
for(const [x,y,z,s] of [[-49,32,-62,1.28],[-30,29,-52,.64],[3,36,-65,1.12],[16,29,-50,.49],[51,30,-55,.97],[-9,27,-39,.41],[-60,32,-12,.95],[45,30,18,1.8],[5,28,49,1.45],[-20,29,44,1.1]]){
 const p=(a,b,c)=>[x+s*a,y+s*b,z+s*c];
 ball(p(0,0,0),[s*12,s*4.1,s*6],'#d5eeff',null,{glow:.24,group:'cloud'});
 for(let j=0;j<24;j++){
   const t=R(-11,11),w=R(3,6.7);
   ball(p(t,R(-.5,1.45)+(11-abs(t))*.28,R(-2,1)),[w*s,w*R(.7,1.14)*s,w*s], '#eff9ff',null,{glow:.17,group:'cloud'});
 }
}
for(let i=0;i<10;i++){
 const x=-14+i*1.7,y=22.4+sin(i*1.07)*1.15,z=R(-28,-22),k=R(.23,.48);
 for(const dir of [-1,1])box([x+dir*k*.48,y,z],[k,.056,k*.27],blue,[0,0,dir*R(14,38)]);
}

// Gradient-tinted balloon gores, basket, rigging.
function balloon(x,y,z,k,stripe){
 const attrs={group:'balloons'};
 const pt=(a,b,c)=>[x+k*a,y+k*b,z+k*c];
 for(let i=0;i<14;i++){
  const a=PI*i/7;
  ball(pt(1.29*cos(a),0,1.29*sin(a)),[k*1.65,k*4.8,k*1.19],i%2?stripe:wax,[0,-a/rad,0],attrs);
 }
 ball(pt(0,0,0),[3.6*k,5.05*k,3.6*k],stripe,null,attrs);
 cone(pt(0,-2.18,0),[2.9*k,2.38*k,2.9*k],stripe,[180,0,0],attrs);
 cyl(pt(0,-3.16,0),[.72*k,.18*k,.72*k],light,null,attrs);
 for(const dir of [-1,1])box(pt(dir*.27,-3.62,0),[.053*k,k,.053*k],bark,null,attrs);
 box(pt(0,-4.1,0),[.98*k,.67*k,.86*k],wood,null,attrs);
 box(pt(0,-3.84,0),[1.05*k,.18*k,.92*k],honey,null,attrs);
}
balloon(-12,24,-19,1.13,'#e04025');
balloon(-33,31,-49,.84,'#ffc92c');
balloon(14.3,20.2,-61,.86,'#fb6b35');
balloon(45,24,-8,.9,'#fec038');
balloon(2,28,44,1.15,'#e04025');

// A lantern-lined promenade and gently arched timber footbridge.
function pier(x,z,dx,dz,n,rise=0){
 const p=(t,v,u)=>[x+t*dx-u*dz,.68+v+rise*sin(PI*t/n),z+t*dz+u*dx];
 for(let j=0;j<n;j++){
  box(p(j+.5,0,0),dx?[.39,.15,1.84]:[1.84,.15,.39],j%4?'#aa7753':'#ba855e');
  if(j%3)continue;
  obstacle(...[p(j+1.5,0,0)[0],p(j+1.5,0,0)[2]],dx?.62:.97,dx?.97:.62,-.25,p(j,1,0)[1]);
  for(let s of [-1,1]){
   let at=(t,h)=>p(t,h,2.06*s);
   const cap=at(j,.83),last=at(j,-2.5);
   beam(last,cap,.127,wood);
   beam(at(j,.69),at(min(j+3,n),.69),.078,honey);
   beam(at(j,.34),at(min(j+3,n),.34),.052,wood);
   beam(at(j,-.18),at(min(j+3,n),-.18),.16,bark);
   box(cap,[.19,.083,.19],wax);
   if(!(j%12)){
    box(at(j,1.08),[.19,.41,.19],'#ffc04f',null,{glow:2});
    cone(at(j,1.37),[.44,.22,.44],blue);
    for(let d of [-1,1])box(p(j+d*.218,1.06,s*2.06),[.035,.45,.035],wood);
   }
  }
 }
}
pier(-33.1,-43,.4,0,36,1.35);
pier(-13,-40,0,.4,15);
pier(7.8,-68,0,.4,14);
pier(12,-57,0,.4,15);
pier(-15,-66,0,.4,13);

// Connect the island landing to its inn and pier.
for(let i=0;i<11;i++){
 const z=-43+i*.324;
 box([-18.28,.68,z],[1.29,.16,.311],i%3?wood:honey);
 if(i>1)box([-18.87,1.06,z],[.064,.76,.062],bark);
}
beam([-18.87,1.43,-42.4],[-18.87,1.43,-39.7],.09,honey);
for(let i=0;i<31;i++){
 const x=-18.87+.33*i;
 box([x,.68,-39.25],[.32,.17,1.23],i%3?wood:honey);
 if(abs(x+13)>.94){
  box([x,1.04,-38.69],[.064,.76,.064],bark);
  box([x,1.43,-38.69],[.34,.084,.088],honey);
  if(i%3===0)box([x,-.79,-38.75],[.123,3.07,.125],wood);
 }
}
obstacle(-18.3,-41.31,.64,1.68,-.8,1.43);
obstacle(-13.9,-39.25,5.15,.63,-.6,1.45);
for(let d of [-1,1])beam([-9.34+d*.55,1.17,-39.87],[-9.34+d*.55,1.75,-42.765],.062,honey);
for(let i=0;i<12;i++){
 const z=-39.87-i*.263;
 box([-9.34,.73+i*.053,z],[1.18,.18,.26],wood);
 for(let d of [-1,1])box([-9.34+d*.55,.9+i*.053,z],[.068,.51,.068],honey);
}
obstacle(-9.34,-41.31,.62,1.62,-.32,1.63);
for(let n=0;n<6;n++)for(let i=0;i<6;i++){
 let x=-15.03+i*.78+(n%2)*.21;
 box([x,3.33-n*.29,-42.36+n*.12],[.764,.28,.53],['#ae9178','#ab8670','#bb9b7e'][(n+i)%3]);
}
for(let d of [-1,1]){
 for(let n=0;n<6;n++)box([-13+d*2.12,3.46-n*.34,-43.41],[.22,.32,2.5],'#967362');
 box([-13+d*1.68,3.69,-42.19],[1.55,.23,.82],'#d4bf9d');
}
for(let d of [-1,1]){
 box([-13+1.63*d,3.89,-42.19],[1.16,.23,.42],wood);
 for(let i=0;i<13;i++){
  const x=-13+1.63*d+.074*(i-6),y=4.08+.061*cos(i);
  ball([x,y,-42.15+.09*sin(i)],[.17,.24,.22],greens[2]);
  ball([x,y+.13,-42.16+.09*sin(i)],[.119,.11,.124],i%3?red:wax);
 }
}
for(let j=0;j<12;j++){
 let y=.71+j*.262,z=-39.8-j*.232;
 box([-13,y-.16,z],[1.74,.56,.29],'#b39e7d');
 for(let s of [-1,1]){
  box([-13+s*.84,y+.36,z],[.095,.98,.105],wood);
  if(j)beam([-13+s*.84,y+.8,z],[-13+s*.84,y+.538,z+.232],.083,honey);
 }
}

for(let i=0;i<84;i++){
 const x=R(-28,28),z=R(-68,-9),y=height(x,z);
 if(y<-.1||y>1.24)continue;
 for(let j=0;j<7;j++){
  const h=R(.32,1.12),a=R(-.32,.32),b=R(-.24,.24);
  cyl([x+a,y+h*.39,z+b],[.041,h,.041],greens[2]);
  cyl([x+a,y+h*.84,z+b],[.087,h*.34,.087],wood);
 }
}
for(let i=0;i<400;i++){
 const z=R(-30,17),x=R(-27,27),y=height(x,z);
 if(y<.4||abs(x-trail(z))<1.6||abs(x)<4&&z>9)continue;
 for(let j=0;j<5;j++){
  const k=R(.38,.94);
  add("spray",[x+R(-.46,.46),y+.13*k,z+R(-.46,.46)],[k,.72*k,.85*k],pick(['#498e3a','#80b432','#8fbc39','#58a33c']),[0,0,R(-17,17)],{group:"leaf"});
 }
}
// Clustered wildflowers near the launch point.
for(let i=0;i<80;i++){
 const x=R(-7,7),z=R(10,19),c=pick(bloom);
 if(abs(x-trail(z))<1.32)continue;
 for(let j=0;j<8;j++){
  const X=x+R(-.55,.55),Z=z+R(-.49,.49),t=R(.29,.71),y=height(X,Z),k=R(.073,.147);
  cyl([X,y+t*.44,Z],[.025,t,.025],greens[2]);
  for(let a=0;a<7;a++)ball([X+k*.44*cos(a*.898),y+t+.038,Z+k*.44*sin(a*.898)],[k*.93,.035,k*.53],c,[0,-a*.898/rad,18],{group:"flower"});
  ball([X,y+t+.046,Z],[k*.51,.067,k*.49],light);
 }
}


// Dappled forest floor. Colour the four surrounding vertices per trunk.
function pool(x,z,r,shade){
 for(let j=Math.floor(z-r);j<=z+r;j++)for(let i=Math.floor(x-r);i<=x+r;i++){
  const k=(j-T.z)*T.nx+i-T.x;
  if(T.h[k]<.17)continue;
  const d=clamp(1-hypot(x-i,z-j)/r);
  if(d<=0)continue;
  const c=T.colors[k].slice(1).match(/../g).map(s=>parseInt(s,16));
  T.colors[k]='#'+c.map((v,q)=>Math.round(v*(1-shade*d*[1.,.82,.44][q])).toString(16).padStart(2,'0')).join('');
 }
}
const houses=objects.filter(o=>o.shape==='box'&&o.s[0]>2&&o.s[1]>2&&o.color===wax);
for(let i=0;i<520;i++){
 const cx=R(-52,52),cz=R(-87,-22),ar=R(1.4,5.6);
 if(Math.sin(cx*.19+cz*.33)<-.33)continue;
 if(height(cx,cz)<1||height(cx,cz)>14.7)continue;
 for(let j=0;j<14;j++){
  const x=cx+R(-ar,ar),z=cz+R(-ar,ar),y=height(x,z);
  if(y<.72||y>15||houses.some(o=>hypot(o.p[0]-x,o.p[2]-z)<3.7))continue;
  const h=R(1.45,4.9), start=objects.length;
  if(j>9&&random()<.49){
   const harvest=random()<.42;
   cyl([x,y+h*.13,z],[.12*h,h*.68,.12*h],wood);
   const col=harvest?gold:greens.slice(1);
   for(let k=0;k<6;k++){
    const a=k*PI/3;
    ball([x+.21*h*cos(a),y+(k%2?.56:.43)*h,z+.21*h*sin(a)],[.43*h,.47*h,.48*h],col[k%2+1]);
   }
   ball([x,y+.69*h,z],[.57*h,.52*h,.55*h],col[3]);
   stands.push([x,y,z,h,harvest?3:2,objects.slice(start)]);
  }else{
   const p=pick(['#135357','#17554a','#33764d','#234e4a','#337466']);
   cyl([x,y+h*.11,z],[h*.131,h*.74,h*.131],bark);
   cone([x,y+h*.43,z],[h*.72,h*.78,h*.72],p);
   cone([x,y+h*.71,z],[h*.52,h*.66,h*.52],pick([p,p,'#53884a']));
   stands.push([x,y,z,h,0,objects.slice(start)]);
  }
 }
}
// A copper-roofed clock tower above the north shore.
{
 const x=-12.7,z=-78.2,y=28.25;
 const pt=(a,b,c)=>[x+a,y+b,z+c];
 box(pt(0,2,0),[2.48,8.,2.48],wax);
 box(pt(0,5.45,0),[2.84,.34,2.84],honey);
 box(pt(0,6.86,0),[2.37,2.56,2.37],wax);
 cyl(pt(0,6.65,1.22),[1.63,.18,1.63],bark,[90,0,0]);
 cyl(pt(0,6.65,1.32),[1.43,.09,1.43],wax,[90,0,0]);
 box(pt(.21,6.78,1.38),[.51,.082,.04],bark,[0,0,30]);
 box(pt(-.16,6.9,1.38),[.08,.65,.04],bark,[0,0,35]);
 box(pt(0,8.13,0),[2.95,.26,2.95],wood);
 cone(pt(0,10.12,0),[4.1,4.4,4.1],'#157782');
 ball(pt(0,12.28,0),[.52,.52,.52],light);
 cyl(pt(0,12.78,0),[.087,1.24,.087],bark);
 box(pt(.66,13.16,0),[1.34,.58,.05],hot);
 for(let dx of [-.52,.52])box(pt(dx,3.84,1.245),[.61,1.45,.08],blue);
}
for (const o of objects){
 if(o.shape==='cyl'&&o.s[1]>.73&&(o.color===bark||o.color===wood)){
  const [tx,ty,tz]=o.p;
  if(abs(tx)<90&&tz<42&&tz>-100&&o.s[0]>.102){
   const base=height(tx,tz);
   const top=ty+o.s[1]/2;
   if(ty-o.s[1]/2<base+.24){
    pool(tx+.22,tz-.23,clamp(o.s[1]*1.16,1.05,3.45),.32);
    o.p[1]=round((top+base-1.5)*.5);
    o.s[1]=round(top-base+1.5);
   }
  }
 }
}
for (const o of houses)pool(o.p[0],o.p[2],2.76,.24);

for(let i=objects.length-1;i>=0;i--){
 const o=objects[i];
 if(o.shape==='stone'&&o.p[2]>-8&&o.p[0]>5)objects.splice(i,1);
}

// Forked valley maples, recursively tapered limbs and leaf sprays.
function maple(x,z,h,autumn){
 const y=height(x,z),base=[x,y,z], f=autumn?['#983e20','#dc5619','#f58a18','#ffb51e','#ffcd38','#ffe665']:['#164d43','#237342','#489427','#78ae23','#a9ca28','#dbe63e'];
 const offset=(p,a,e,l)=>[p[0]+l*cos(a)*cos(e),p[1]+l*sin(e),p[2]+l*sin(a)*cos(e)];
 function limb(p,q,w,ratio=.73){
  const [u,v,t]=q.map((j,i)=>j-p[i]),len=hypot(u,v,t);
  add('limb',p.map((j,i)=>(q[i]+j)*.5),[w,len*1.14,w],pick(['#54332a','#583529','#614034']),[Math.atan2(t,v)/rad,0,-Math.asin(u/len)/rad],{group:'bark'});
 }
 const sprays=(p,a,k)=>{
  for(let j=0;j<7;j++){
   let b=a+j*2.39,alt=R(-.35,.72),q=offset(p,b,alt,k*R(.19,.79));
   let tone=clamp(Math.floor(1.7+alt*2+(q[1]-y)/h*1.5+R(-1.1,.55)),0,5);
   let w=k*R(.82,1.45);
   add('spray',q,[w,w*.78,w],f[tone],[R(-26,26),b/rad,R(-18,18)],{group:'leaf'});
  }
 };
 function split(p,a,e,l,w,depth){
  const q=offset(p,a,e,l);
  limb(p,q,w);
  if(depth<=0){sprays(q,a,h*.104);return}
  for(let i=-1;i<=1;i++){
   split(q,a+i*R(.55,1.32)+R(-.28,.28),clamp(e+R(-.61,.63),-.24,1.57),l*R(.53,.82),w*(i?.5:.71),depth-1);
  }
 }
 pool(x,z,4,.53);
 const corner=offset(base,R(0,6.28),1.44,h*.245);
 limb([x,y-1.18,z],corner,h*.082);
 let fork=corner;
 for(let j=0;j<6;j++){
  const a=j*2.4+.51;
  const next=offset(fork,a,1.28,h*.083);
  limb(fork,next,h*(.064-j*.0075));
  split(next,a,R(.26,.78),h*(.205-.007*j),h*.031,2);
  fork=next;
 }
 split(fork,2.48,1.42,h*.143,h*.021,2);
}
maple(-8.45,9.9,8.42,true);maple(-12,3,6.5);maple(11.15,8,8.6);maple(15,3,5.4,true);
maple(-18,-8,6.8,true);maple(-17,-13,5.1);maple(15,-17,6.1);maple(-18,-48,5,true);


// Extend the snow line into the distance using a separate ridge.
const far=[],colors=[];
for(let j=-154;j<-114;j++)for(let i=-92;i<=92;i++){
 const t=clamp((-114-j)/19),outline=36+6.4*sin(.09*i+.34)+5.52*cos(i*.18)+2.1*sin(i*.61)+1.35*sin(i+.31*j)+3.5*sin(i*.36+j*.11);
 const h=outline-.59*abs(j+135-4*sin(i*.1));
 far.push(round(T.h[i+92]*(1-t)+t*h));
 colors.push(h>33+3*sin(i)?'#f2fbff':h>26?'#7190ad':'#50768e');
}
T.z=-154;T.nz+=40;T.h=far.concat(T.h);T.colors=colors.concat(T.colors);
// Keep steep branches and tree crowns away from eaves.
for(let i=objects.length-1;i>=0;i--){
 const o=objects[i], [x,y,z]=o.p;
 if(z<-23&&(homes.some(([a,b])=>abs(x-a)<3.05&&abs(z-b)<3.64)||abs(x+13)<6&&abs(z+44)<5||abs(z+43)<2&&x<-15)){
   if((o.shape==='sphere'&&o.s[0]>.24&&(gold.includes(o.color)||greens.includes(o.color)))||(o.shape==='cyl'&&o.s[1]>1.1&&(o.color===wood||o.color===bark))){
    objects.splice(i,1);continue;
   }
  if((o.shape==='cone'&&o.color!=='#157782')||(o.shape==='cyl'&&o.color===bark&&o.s[1]>.8)||(o.shape==='sphere'&&greens.includes(o.color)))objects.splice(i,1);
 }
}
for(const o of objects){
 if(o.shape==='cone'&&!o.group&&o.color!==hot&&o.color!==red&&o.color!=='#157782')o.group='pine';
}
for(let i=objects.length-1;i>=0;i--){
 const o=objects[i];
 if(o.group==='cloud'||o.shape==='box'&&o.s[1]===.056&&o.color===blue)objects.splice(i,1);
}

// Clusters of shore stones, dwarf willows and sand.
for(let i=0;i<3000;i++){
 const x=R(-32,27),z=R(-69,-9),h=height(x,z);
 if(h<-.38||h>1.3||homes.some(([a,b])=>hypot(a-x,b-z)<2.45))continue;
 if((abs(x+13)<1.8||abs(x+9.34)<.84)&&z<-37||abs(z+43)<1.1&&x<-16)continue;
 for(let j=0;j<5;j++){
  const a=x+R(-.78,.78),b=z+R(-.66,.66),y=height(a,b),w=R(.16,.87);
  add('stone',[a,y+.025,b],[w,w*.68,w*.86],pick(['#707273','#857e70','#bba789','#7d8a7c']),[0,R(0,180),R(-27,27)]);
  if(y>.14&&j%2===0)add('spray',[a,y+w*.24,b],[w*1.32,w,w],pick(['#527637','#769c34','#97b731']),[0,R(0,90),0],{group:'leaf'});
 }
}
for(let j=0;j<12;j++){
 const y=.71+j*.262,z=-39.8-j*.232;
 obstacle(-13,z,.88,.13,-.2,y+.16);
}
for(let i=0;i<580;i++){
 const x=R(-17.7,-8),z=R(-46.7,-38.4),y=height(x,z);
 if(y<.1||abs(x+13)<1.19||abs(x+9.34)<.84||z<-42.23)continue;
 const k=R(.13,.55);
 add('spray',[x,y+.22*k,z],[k*1.5,k,k],pick(['#75983a','#76a543','#7d9834']),[0,R(-90,90),0],{group:'leaf'});
 if(i%2===0)ball([x,y+.49*k,z],[.105,.093,.1],pick([wax,hot,'#ffbc45']));
}
obstacle(11,-3,2.54,2.54,my-1,my+10.5);
obstacle(11,-.68,5.34,.35,my+1.05,my+11.96);
obstacle(-12.7,-78.2,1.7,1.7,26.,42.);
for(const o of objects){
 const [x,y,z]=o.p,[w,h,d]=o.s;
 if(o.group==='pine')obstacle(x,z,w*.36,d*.36,y-h*.5,y+h*.33);
 if(o.shape==='cyl'&&o.color===bark&&w>.11&&h>.7)obstacle(x,z,w*.52,d*.52,y-h*.5,y+h*.5);
 if(o.group==='bark'||o.group==='leaf'&&w>.68||o.shape==='sphere'&&w>1.12&&greens.includes(o.color))
   obstacle(x,z,max(.16,w*.45),max(.16,d*.45),y-h*.44,y+h*.44);
}

// Replace the low-detail crown primitives only after the collision data is finalized.
const trees=[],originals=new Set(objects),remove=new Set(),reedbeds=[];
for(const [x,y,z,h,kind,parts] of stands){
 for(const o of parts)remove.add(o);
 if(!originals.has(parts[0])||homes.some(([a,b])=>abs(a-x)<2.34&&abs(b-z)<2.01))continue;
 let species=kind;
 if(kind===0&&sin(x*.2+z*.14)+cos(z*.32+x*.45)>.62&&random()<.49)species=1;
 const angle=R(-PI,PI);
 trees.push([x,y,z,h,species,angle,R(.86,1.21),R(.82,1.14)].map(round));
 if(kind===2||kind===3)obstacle(x,z,h*.098,h*.098,y-.1,y+h*.49);
 pool(x+.08*h,z+.061*h,h*.34,.32);
 if(abs(x)>44||z<-84||z>14)continue;
 if(random()<.64)reedbeds.push([x,y,z,h*.29,5,angle,1,1].map(round));
}
for(let j=objects.length-1;j>=0;j--)if(remove.has(objects[j]))objects.splice(j,1);
for(let i=0;i<14600;i++){
 const x=R(-47,36),z=R(-81,-16),y=height(x,z);
 if(homes.some(([a,b])=>abs(x-a)<2.52&&abs(z-b)<2.04))continue;
 if(z<-38&&z>-46&&x<-8&&x>-20||abs(z+43)<1&&x<-19)continue;
 const wet=y<.53&&y>-.17, wave=sin(x*1.76+z*.47)+cos(z*.79+x*.38);
 if(wet&&wave>-.26)reedbeds.push([x,y,z,R(.48,1.21),4,R(0,6.28),1.,1.].map(round));
 else if(y>.21&&y<8.7&&wave>.35&&random()<.63)reedbeds.push([x,y,z,R(.46,1.05),6,R(0,6.28),1.,1.].map(round));
}
for(const o of objects){
 if(o.shape!=='stone'||o.s[0]<.45||o.p[1]<.08||o.p[2]>16)continue;
 let [x,y,z]=o.p;
 if(random()<.59)reedbeds.push([x,y+o.s[1]*.41,z,o.s[0]*.55,7,R(0,6.28),1.,1.].map(round));
}
for (let i=0;i<1800;i++){
 const x=R(-46,-23),z=R(-63,-19),y=height(x,z);
 if(y<.41||y>15||homes.some(([a,b])=>abs(x-a)<2.26&&abs(z-b)<2.46)||abs(z+43)<1.1)continue;
 if(sin(x*.73+z*.49)*.6+cos(z*.55-x*.39)>.04){
  reedbeds.push([x,y,z,R(.53,1.16),6,R(0,6.28),1,1].map(round));
  if(random()>.64){
   const w=R(.36,.77);
   add('spray',[x,y+w*.22,z],[w*1.32,w,w],pick(['#547925','#5f943a','#658f33']),[0,R(0,180),0],{group:'leaf'});
  }
 }
}
for(const [x,z,h,kind] of [[-34,-39,5.52,3],[-35,-41,4.13,1],[-36,-44,5.96,0],[-38,-45,6.21,2],[-38,-41,5.4,0]]){
 const y=height(x,z);
 if(kind===3)maple(x,z,h,true);
 else trees.push([x,y,z,h,kind,.41,.96,.95]);
 obstacle(x,z,.28,.28,y-.09,y+h*.86);
 obstacle(x,z,h*.2,h*.2,y+.34*h,y+h);
}
for(let i=0;i<190;i++){
 const x=R(-37,-32),z=R(-44,-37),y=height(x,z);
 if(y<.19||abs(z+43)<1.04)continue;
 const w=R(.26,.94);
 if(i%4===0)add('stone',[x,y,z],[w,w*.66,w],pick(rock),[12,37,9]);
 else add('spray',[x,y+.21*w,z],[w,.75*w,w],pick(['#467028','#6a9a36','#98b423']),[0,R(0,360),0],{group:'leaf'});
}
trees.push(...reedbeds);
console.log('trees and clumps',trees.length);


// North waterworks. Keep the finish corridor open and set the plunge pool into the terrain.
const cuts=(x,z)=>z<=-66&&z>-86&&x>-16&&x<8;
for(let i=trees.length-1;i>=0;i--){
 const [x,y,z]=trees[i];
 if(cuts(x,z)||z<-64&&z>-73&&abs(x+4)<6.1)trees.splice(i,1);
}
for(let i=obstacles.length-1;i>=0;i--){
 const [x,y,z,w,h,d]=obstacles[i];
 if(cuts(x+w*.5,z+d*.5)&&w<4.1&&h<10)obstacles.splice(i,1);
}
for(let n=objects.length-1;n>=0;n--){
 const o=objects[n],[x,y,z]=o.p;
 if(z<-64&&z>-82&&abs(x+4)<5.91&&y<12)objects.splice(n,1);
}
for(let z=-83;z<=-62;z++)for(let x=-13;x<=5;x++){
 const k=(z-T.z)*T.nx+x-T.x,blend=smooth((7-abs(x+4))/2.6)*smooth((-62-z)*.48);
 const slope=max(-1.56,(-z-67.5)*1.14-1.18);
 T.h[k]=round(T.h[k]*(1-blend)+min(slope,T.h[k])*blend);
}
let ledgeHeight=-1;
const cliffPlants=[];
const fallTriangle=(a,b,c,col)=>sails.push([a.map(round),b.map(round),c.map(round),col,round(ledgeHeight)]);
const face=(a,b,c,d,col)=>{fallTriangle(a,b,c,col);fallTriangle(a,c,d,col)};
const shale=['#354452','#34434d','#41595a','#445567','#657278','#585968','#807268'];
const moss=['#68813e','#668043','#778f44','#8d9f45'];
// Split basalt columns cut back from successive lips. The damp bands are darker.
function crag(x,z,y,w,d,green=true){
 ledgeHeight=y;
 const n=7,rot=R(-.32,.32);
 const ring=Array.from({length:n},(_,i)=>{let a=2*PI*i/n+rot;return [cos(a)*R(.84,1.13),sin(a)*R(.85,1.12)]});
 const base=height(x,z)-1.54;
 if(y<base+.26)return;
 const layers=[[base,1.24],[(base+y)*.5,1.13],[y-.54,1.03],[y-.16,.89],[y,.84]];
 const tone=pick(shale);
 let prior;
 for(const [j,[h,l]] of layers.entries()){
  const row=ring.map(([u,v])=>[x+w*l*u,h+R(-.078,.08),z+d*l*v]);
  for(let i=0;i<n;i++){
   const m=(i+1)%n;
   if(prior)face(prior[i],row[i],row[m],prior[m],j===4&&green?pick(moss):j===1?'#394754':random()<.53?tone:pick(shale));
   if(j===4)fallTriangle([x,y,z],row[i],row[m],green?pick(moss):'#7d8080');
  }
  prior=row;
 }
 if(green&&z>-78&&y>1.4&&abs(x+4)>4.44&&cos(x*15+y)>.08){
    for(let l=-1;l<=1;l++){
     const variation=sin(l*3.7+x*1.78);
     cliffPlants.push([x+l*w*.219,y-.167,z+d*(.47+.14*variation),.88+.49*variation,variation>.98&&l==1?3:2,l*1.3,1.49,1.4])
    }
 }
 ledgeHeight=-1;
 obstacle(x,z,.81*w,.81*d,base,y);
 if(green&&w>1.2&&y>6&&random()<.55)trees.push([x,y,z,R(1.6,4.3),0,R(-PI,PI),.85,.85]);
}
for(const [edge,top,wide,x0] of [[-78,28.1,11.7,-5.5],[-73.45,15.12,10.6,-4.9],[-68.92,6.57,8.7,-4.25]]){
 for(let x=-wide;x<=wide;x+=1.5){
  const side=abs(x)>4.1;
  crag(x+x0,edge-1.55,side?top+R(-3.65,1.7):top-.29,1.57,side?R(1.65,2.33):1.52,side);
 }
}
for(let d of [-1,1]){
 for(let i=0;i<34;i++){
  const z=R(-78,-66.2),x=-4.8+d*R(6.1,11.16);
  const h=height(x,z)+R(1.5,6.)+max(0,(-z-69)*.45);
  crag(x,z,h,R(.86,2.46),R(.82,1.78));
 }
}
crag(-12.7,-78.2,28.3,3.56,3.82,false);
crag(28.3,-80,29.1,5.65,4.35);
crag(23.5,-80.45,24.1,2.72,3.8);
// Four dressed stone arches lead from the water gate to the eastern ridge.
const Z=-80.4;
for(let j=0;j<=4;j++){
 const x=-6.5+8.5*j;
 box([x,19.3,Z],[1.21,14.56,2.15],'#b98c68');
 box([x,23.53,Z],[1.56,.55,2.44],'#e6c192');
 box([x,28.61,Z],[1.21,1.03,2.07],'#91745f');
 box([x,29.22,Z],[1.46,.24,2.21],'#e7c09a');
 obstacle(x,Z,.67,1.19,12.,29.34);
 if(j===4)break;
 const C=x+4.25;
 const point=(a,r,off)=>[C+cos(a)*r,23.42+sin(a)*r,Z+off];
 for(let k=0;k<17;k++){
  const a=PI*k/17,b=PI*(k+1)/17,fill=k%2?'#e7be93':'#d8a977';
  for(let s of [-1,1]){
   face(point(a,3.64,s*1.045),point(b,3.64,s*1.045),point(b,4.23,s*1.045),point(a,4.23,s*1.045),fill);
   face(point(a,4.18,s*.944),point(b,4.18,s*.944),[C+cos(b)*4.18,27.84,Z+s*.944],[C+cos(a)*4.18,27.84,Z+s*.944],'#b08468');
  }
  face(point(a,3.64,1.04),point(b,3.64,1.04),point(b,3.64,-1.04),point(a,3.64,-1.04),'#6f5650');
 }
 box([C,27.89,Z],[8.56,.55,2.48],'#f4d5a3');
 for(let s of [-1,1])box([C,28.41,Z+s*.9],[8.5,.62,.41],'#bc7852');
 box([C,28.46,Z],[8.5,.16,1.46],'#52c7c9');
 obstacle(C,Z,4.25,1.19,26.32,28.8);
}
// Reservoir and parapet.
for(let side of [-1,1]){
 box([-5.55+side*2.51,28.45,-78.98],[.83,1.31,3.48],'#a4856d');
 box([-5.55+side*2.51,29.22,-78.98],[1.07,.26,3.62],'#f4d49c');
}
for(let i=0;i<62;i++){
 const a=R(0,PI),x=-4+cos(a)*R(4.64,6.86),z=-68.36+sin(a)*R(2.35,3.26);
 if(abs(x+4)<3.42)continue;
 crag(x,z,R(.08,1.33),R(.52,1.23),R(.56,1.24),false);
}

// Ledges and wind-twisted spruce break the silhouette of the upper bench.
for(let i=0;i<54;i++){
 const sign=i%2?1:-1,x=-5.5+sign*R(4.66,11.83),z=R(-78.7,-75.64);
 const y=R(16.9,25.62)-1.31*(z+76);
 crag(x,z,y,R(.5,1.62),R(.8,1.35));
}
for(let i=0;i<18;i++){
 const x=R(20.,32.);
 crag(x,R(-79,-77.8),R(17.,28.)+.15*(x-20),R(1.,3.),R(1.,2.4));
}
for(let [x,z,y,n] of [[-14,-77.3,28.34,3],[-9,-78.1,27.7,2],[.56,-79.9,28.39,3],[28,-79,29.1,4]]){
 for(let i=0;i<n;i++)trees.push([x+R(-1.3,1.3),y-.66,z+R(-.61,.61),R(2.9,5.45),0,R(-PI,PI),.85,.85])
}
trees.push(...cliffPlants);
const camera=[0,round(height(0,20)+1.6),20];
const scene={camera,target:[0,camera[1]-6.85,-18],fov:66,sky:'#62c8f6',fog:'#ddad92',fogFar:199,ambient:1.5,sun:3.3,sunPos:[-3,7,-14],rotorPivot,lakeY:0,objects,lights:[],terrain,obstacles,sails,trees};
if(objects.some(o=>o.p.concat(o.s).some(v=>!Number.isFinite(v))))throw Error('Invalid object coordinates');
fs.writeFileSync(path.join(__dirname,'valley.json'),JSON.stringify(scene));
console.log({objects:objects.length,palette:new Set([...objects.map(o=>o.color),...T.colors]).size,camera,rotorPivot});

