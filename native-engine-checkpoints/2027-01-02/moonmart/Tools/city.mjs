import fs from 'node:fs';
import {createRequire} from 'node:module';
import * as T from '../vendor/three.module.min.js';
const require=createRequire(import.meta.url);
const morning=process.argv.includes('--morning');
const data=require('../Art/rain.json'),V=T.Vector3,N=new V(),P=new V(),R=new T.Quaternion(),matrix=new T.Matrix4(),normal=new T.Matrix3(),C=new T.Color();
import quay from './quay.mjs';
import transit from './transit.mjs';
import choice from './choice.mjs';
import night from './night.mjs';
import stand from './fruit.mjs';
import shift from './shift.mjs';
import crossing from './crossing.mjs';
import planeTreeXVII from './planeTreeXVII.mjs';
import jettyXVII from './jettyXVII.mjs';
import kerbXVII from './kerbXVII.mjs';
import autumnXVII from './autumnXVII.mjs';
import frontXVII from './frontXVII.mjs';
import skiffXVII from './skiffXVII.mjs';
import flowerXIV from './flowerXIV.mjs';
const art=['Cold','Street','StreetVI','CabX','FerryVIII','RiversideVII','Till','Fridge','Pantry'].filter(f=>fs.existsSync('Art/'+f+'/mesh.json')),prune=art.filter(f=>fs.existsSync('Art/'+f+'/prune.cjs')).map(f=>require('../Art/'+f+'/prune.cjs'));
if(fs.existsSync('Art/CounterIX/mesh.json'))art.push('CounterIX');
art.push('WalkerXI','DogXI');
let seed=77134;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const file=fs.openSync('Build/city.bin','w'),batches=new Map(),cache=new Map(),index=[];
function flush(b){
 if(!b.v.length)return;
 const vo=Float32Array.from(b.v),ix=Uint32Array.from(b.i);
 const item={name:'SM_'+b.name+'_'+b.k++,mat:b.mat,group:b.group,offset:fs.fstatSync(file).size,n:vo.length/12,t:ix.length/3};
 if(!Number.isInteger(item.t)||vo.some(n=>!Number.isFinite(n)))throw Error(item.name);
 fs.writeSync(file,vo);fs.writeSync(file,ix);index.push(item);b.v=[];b.i=[];
}
function batch(mat,group,section,n){
 const name=group+'_'+mat+'_'+section;
 if(!batches.has(name))batches.set(name,{mat,group,name,v:[],i:[],k:0});
 const b=batches.get(name);if(b.v.length/12+n>53000)flush(b);return b;
}
function add(g,o,mat,area,custom=false){
 const group=o.group||'static';
 const pos=g.attributes.position,uv=g.attributes.uv,norm=g.attributes.normal;
 const b=batch(mat,group,area,pos.count),off=b.v.length/12;
 C.set(o.color||'#ffffff');
 const intens=o.intensity??1;
 const glow=mat==='light'?Math.min(1.0,.04+o.glow*.38):['Streetlitprint','StreetVIlitprint','RiversideVIIlitprint'].includes(mat)?Math.min(1,intens/3):1;
 if(!custom){
  R.setFromEuler(new T.Euler(...(o.r||[0,0,0]).map(a=>a*Math.PI/180),'XYZ'));
  matrix.compose(new V(...o.p),R,new V(...o.s));normal.getNormalMatrix(matrix)
 }
 for(let j=0;j<pos.count;j++){
  P.fromBufferAttribute(pos,j);N.fromBufferAttribute(norm,j);
  if(!custom){P.applyMatrix4(matrix);N.applyNormalMatrix(normal)}
  let u=uv?.getX(j)||0,v=uv?.getY(j)||0;
  if(!custom)v=1-v;
  if(o.tile!==undefined){u=(o.tile%4+.006+.988*u)/4;v=(Math.floor(o.tile/4)+.006+.988*v)/4}
  if(['street','paving','tile','brick','wall','clay','roadink'].includes(mat)){
   const m={street:3.8,paving:3.3,roadink:3.8,brick:2.4,clay:2.4,wall:3.2,tile:1.56}[mat];
   u=(Math.abs(N.x)>.65?-P.z:P.x)/m; v=(Math.abs(N.y)>.65?P.z:-P.y)/m;
  }
  b.v.push(-P.z*100,P.x*100,P.y*100,-N.z,N.x,N.y,u,v,C.r*glow,C.g*glow,C.b*glow,o.alpha??1)
 }
 if(g.index)for(const n of g.index.array)b.i.push(off+n);else for(let i=0;i<pos.count;i++)b.i.push(off+i);
}
function part(o,src){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(o.positions,3));g.setIndex(o.indices);
 if(o.normals?.length===o.positions.length)g.setAttribute('normal',new T.Float32BufferAttribute(o.normals,3));else g.computeVertexNormals();
 if(o.uv?.length)g.setAttribute('uv',new T.Float32BufferAttribute(o.uv,2));
 let m=o.material||'metal';if(m.includes('print'))m=src+m;
 if(src==='CounterIX'&&m==='coolglass')m='caseglass';
 if(m==='glow'){m='light';o.glow=o.intensity??1.05}
 add(g,o,m,src,true)
}
const solid=[];
for(let o of data.objects){
 const [x,y,z]=o.p,[w,h,l]=o.s;
 if(o.solid&&o.group!=='door'&&y-h/2<1.85&&Math.abs(x)<15&&z>-9&&z<16)solid.push([o.p,o.s]);
 if(prune.some(fn=>fn(o)))continue;
 if ((z===3.017 && y===-.055 && w===.985 && l===.153) || (z===3.277 && (w===1.03 || w===.041))) continue;
 if(w===3.205&&h===.105||x>-2.54&&x< -1.8&&z> -2.56&&z< -2.17&&y>1.08&&y<1.79)continue;
 let mat=o.alpha<.96?'glass':o.glow>0?'light':o.metal>.22?'metal':'plastic';
 if(mat==='glass'&&z< -5)mat='coolglass';
 if(w===11.78&&y===3.26){mat='wall';o={...o,color:'#b6b2a7'}}
 if(w===100&&z>=7.767)mat='street';
 else if(w===11.76&&l===7.8)mat='tile';
 else if(Math.abs(y+.029)<.001&&h<.1)mat='paving';
 else if(h>3.5&&Math.max(w,l)>2)mat=Math.abs(x)>6.5||z< -9?'brick':'wall';
 else if(o.color==='#a16649'||o.color==='#6d4539')mat='wood';
 if(z>3.2&&y>-.025&&y<.008&&h<.03&&w>.5){
   mat='roadink';
   o={...o,p:[x,-.0174,z],s:[w,.0011,l]}
 }
 if(mat==='light'&&w>10&&l>8)o={...o,glow:.06};
 const n=Math.max(w,h,l)<.09?8:Math.max(w,h,l)>.48?24:14,k=o.shape+n;
 if(!cache.has(k))cache.set(k,o.shape==='box'?new T.BoxGeometry():o.shape==='sphere'?new T.SphereGeometry(.5,n,Math.ceil(n*.6)):o.shape==='cone'?new T.ConeGeometry(.5,1,n):new T.CylinderGeometry(.5,.5,1,n));
 const area=o.group?'m':y>5||Math.abs(x)>7||z< -8?'city':z<=-.3?'store':'front';
 add(cache.get(k),o,mat,area)
}
for(const l of require('../Art/Base/labels.json'))if(!prune.some(fn=>fn.skipLabel?.(l)))add(new T.PlaneGeometry(),{...l,r:[0,l.yaw,0],s:[...l.s,1]},'labels','food');
for(const p of require('../Art/Base/prop.json').parts)part(p,'cycle');
for(const folder of art)for(const p of JSON.parse(fs.readFileSync('Art/'+folder+'/mesh.json')).parts)if(p.group!=='pickup')part(p,folder);
const line=new T.PlaneGeometry();
for(let j=0;j<7600;j++){
 const z=1.7+rand()*15;
 add(line,{p:[rand()*31-15.5,0,z],s:[.003+rand()*.005,.09+rand()*.22,1],r:[0,rand()*110-55,-8],color:new T.Color(rand(),rand(),rand()),alpha:.5},'drops','rain');
}
const box=new T.BoxGeometry();
function district(p,s,color,glow=0){add(box,{p,s,color,glow},glow?'light':'plastic','district')}
for(const sign of [-1,1]){
 for(let x of [17,23,31]){
  district([sign*x,2.54,3.4],[.123,5.1,.123],'#151624');
  district([sign*x,5,4.42],[.13,.13,2.18],'#171922');
  district([sign*x,4.89,5.27],[.38,.08,.8],'#ffcca3',1.1);
 }
}
const glyph={P:'76744',A:'25755',Y:'55222',1:'26227',5:'74717',0:'75557','.':'00002'};
function led(txt,x,y,z,d,c){
 [...txt].forEach((l,i)=>[...glyph[l]].forEach((v,j)=>{
  for(let k=0;k<3;k++)if(v&(4>>k))district([x-((i-(txt.length-1)/2)*4+k-1)*d,y+(2-j)*d,z],[d*.87,d*.87,.004],c,.64);
 }))
}
district([-3.02,2.345,-2.897],[1.52,.033,.034],'#ff862d',.85);
district([-2.93,.941,-2.838],[3.03,.021,.046],'#ffb755',.55);
district([-2.99,1.26,-2.625],[.32,.36,.04],'#122033');
district([-2.99,1.26,-2.649],[.28,.319,.014],'#fff5df');
for(let i=0;i<17;i++)for(let j=0;j<17;j++){
 let a=Math.min(i,16-i),b=Math.min(j,16-j);
 if((i<5||i>11&&j<5)&&b<5?(a===0||b===0||a===4||b===4||a===2&&b===2):rand()>.5)
 district([-2.99+(i-8)*.014,1.27+(j-8)*.014,-2.658],[.014,.014,.002],'#061433')
}
district([-2.99,1.094,-2.625],[.36,.028,.19],'#172733');
district([-1.599,1.088,-2.617],[.321,.019,.277],'#154851');
for(let dy of [-1,1])district([-1.599,1.103,-2.617+dy*.132],[.324,.029,.014],'#138280');
for(let dx of [-1,1])district([-1.599+dx*.156,1.103,-2.617],[.014,.029,.273],'#138280');
night({add,T,box,part,cold:require('../Art/Cold/mesh.json').parts});
choice({add,T,part,cold:require('../Art/Cold/mesh.json').parts});
transit({T,add,box});
if(fs.existsSync('Art/RiversideVII/driver.json'))for(let person of require('../Art/RiversideVII/driver.json').parts)part(person,'RiversideVII');
const station=require('../Art/RiversideVII/integration.json');
solid.push(...station.solid); data.lights.push(...station.lights);
stand({T,add,solid});
shift({T,add,box,solid,bakery:art.includes('CounterIX')});
crossing({T,add,box});
flowerXIV(T,add);
kerbXVII(T,add);
autumnXVII(T,add);
frontXVII(T,add);
skiffXVII(T,add);
jettyXVII(T,add);
if(!morning||!fs.existsSync('Tools/streetTreeXXIII.mjs'))planeTreeXVII(T,add);
if(morning){
 for(const id of ['facadeXX','awningXXIII','streetTreeXXIX','pavementXXVI','dispatchXXIII','storeXXVI','coffeeXXVI','trayXXIX','guestsXXIX']){
   if(!fs.existsSync('Tools/'+id+'.mjs')){
     if(process.argv.includes('--draft'))continue;
     throw Error('Missing '+id)
   }
   const f=await import('./'+id+'.mjs')
   f.default(T,add,solid)
 }
 solid.push([[6.592,1.,2.757],[.34,2.,.34]])
}
solid.push([[-10.92,1,2.77],[.43,2,.37]],[[-.82,.98,12.99],[.48,2,.48]]);
solid.push([[2.56,.42,.55],[1.21,.84,.75]]);
// Tether from the walker's right hand to the back of the harness.
const lead=new T.TubeGeometry(new T.CatmullRomCurve3([
 new V(.30,1.30,.17),new V(.42,.93,.235),new V(.65,.56,.392),new V(.89,.383,.54),new V(1.015,.357,.61)
]),42,.006,7,false);
const cordUV=lead.attributes.uv;
for(let i=0;i<cordUV.count;i++)cordUV.setXY(i,11,1-cordUV.getX(i));
add(lead,{p:[0,0,0],s:[1,1,1],color:'#e9a74f',group:'walker'},'pedestrian','lead');
quay({T,add,box,solid,lights:data.lights});
for(let b of batches.values())flush(b);
fs.closeSync(file);
fs.writeFileSync('Build/city.json',JSON.stringify({index,solid,lights:data.lights,art,morning},null,1));
console.log({art,batches:index.length,verts:index.reduce((a,b)=>a+b.n,0),materials:[...new Set(index.map(o=>o.mat))]});
