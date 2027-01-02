'use strict';
const SCENE_SEED=437,COUNT=321*321;
const {get,dialog,ping,show}=Studio;
const model=terra(null,matchMedia('(prefers-reduced-motion: reduce)').matches);
const state=model.state;
function check(ok,msg='场景数据不完整'){if(!ok)throw Error(msg)}
function numeric(v,a,b){check(Number.isFinite(v)&&v>=a&&v<=b,'坐标或数值越界');return v}
function integer(v,a,b){check(Number.isInteger(v));return numeric(v,a,b)}
function bit(b){check(typeof b==='boolean');return b}
function bytes(array){
  const u=new Uint8Array(array.buffer,array.byteOffset,array.byteLength);
  let text='';
  for(let i=0;i<u.length;i+=16384)text+=String.fromCharCode(...u.subarray(i,i+16384));
  return btoa(text);
}
function array(text,Type){
  const length=COUNT*Type.BYTES_PER_ELEMENT;
  check(typeof text==='string'&&text.length===4*Math.ceil(length/3),'栅格尺寸不匹配');
  const b=atob(text);check(b.length===length);
  const a=new Type(COUNT),u=new Uint8Array(a.buffer);
  for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
  return a;
}
function serialize(snapshot){
  const {land:l,light,sun,shadow,grid,camera,visible}=snapshot;
  const file={format:'forest-map/1',seed:SCENE_SEED,light,sun,shadow,grid,camera,visible,
    height:bytes(l.height),relief:l.relief===l.height?null:bytes(l.relief),
    soil:bytes(l.soil),grass:bytes(l.grass),tint:bytes(l.tint),trees:l.trees,
    route:l.route,stroke:l.stroke,nextId:l.nextId};
  return JSON.stringify(file);
}
function parse(text){
  check(text.length<=8e6,'文件超过 8 MB');
  const a=JSON.parse(text);
  check(a?.format==='forest-map/1'&&a.seed===SCENE_SEED,'不支持此版本或随机种子');
  check(Array.isArray(a.visible)&&a.visible.length===5);
  const c=a.camera;
  const camera={x:numeric(c.x,-80,80),z:numeric(c.z,-80,80),y:numeric(c.y,-3,14),
    yaw:numeric(c.yaw,-1e6,1e6),pitch:numeric(c.pitch,.31,1.37),d:numeric(c.d,24,90)};
  const height=array(a.height,Float32Array),relief=a.relief===null?height:array(a.relief,Float32Array);
  const grass=array(a.grass,Uint8Array),soil=array(a.soil,Uint8Array),tint=array(a.tint,Uint8Array);
  const pop=[0,1,1,2,1,2,2,3];
  let grassCount=0,water=0,road=0,maxHeight=-Infinity;
  for(let i=0;i<COUNT;i++){
    numeric(height[i],-5,14);numeric(relief[i],-5,14);
    check(grass[i]<16&&tint[i]<=2);
    grassCount+=pop[grass[i]&7];
    water+=Number(height[i]<0);road+=Number(soil[i]>82);
    maxHeight=Math.max(maxHeight,height[i]);
  }
  const nextId=integer(a.nextId,1,1e9),ids=new Set();
  check(Array.isArray(a.trees)&&a.trees.length<=256);
  const trees=a.trees.map(t=>{
    const x=numeric(t.x,-80,80),z=numeric(t.z,-80,80),id=integer(t.id,1,nextId-1);
    check(!ids.has(id),'树木编号重复');ids.add(id);
    check(model.ground(x,z,height)>.099,'树木不能落在水中');
    return {x,z,type:integer(t.type,0,7),id,yaw:numeric(t.yaw,0,Math.PI*2),scale:numeric(t.scale,.1,5)};
  });
  check(Array.isArray(a.route)&&a.route.length<=65536,'路径过长');
  const route=a.route.map(q=>({x:numeric(q.x,-80,80),z:numeric(q.z,-80,80),
    width:numeric(q.width,1,64),start:bit(q.start)}));
  return {light:integer(a.light,0,2),sun:numeric(a.sun,0,180),shadow:bit(a.shadow),grid:bit(a.grid),
    camera,visible:a.visible.map(bit),land:{height,relief,grass,soil,tint,grassCount,water,road,
      trees,nextId,route,maxHeight,stroke:integer(a.stroke,0,1e9),action:'载入场景'}};
}
function summary({land:l,light,sun}){
  return ['晴昼','斜阳','晨雾'][light]+'　'+sun+'°　／　种子 '+SCENE_SEED+'\n'+
    l.trees.length+' 棵树 · '+l.grassCount+' 簇草 · '+(l.road/4).toFixed(1)+' m² 路面\n'+
    (l.water/4).toFixed(1)+' m² 水面 · 最高 '+l.maxHeight.toFixed(2)+' m';
}
let pending,ticket=0;
function hide(){
  pending=null;ticket++;get('preview').hidden=true;get('message').textContent='';
}
function preview(value){
  pending=value;get('info').textContent=summary(value);get('preview').hidden=false;
}
get('project').onclick=()=>{
  if(model.busy()){show('请先完成当前笔画');return}
  hide();get('summary').textContent=summary(model.snapshot());Studio.open('files');
};
function report(e){
  get('message').textContent=(e.name==='Error'?e.message:'无法识别场景文件')+'，原场景保留';
}
get('save').onclick=()=>{
  try{
    const text=serialize(model.snapshot());parse(text);
    Studio.download(text,'林间一笔');get('message').textContent='已生成场景文件';
  }catch(e){report(e)}
};
get('browse').onclick=()=>get('file').click();
get('file').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  hide();const id=ticket;
  try{check(f.size<=8e6,'文件超过 8 MB');const text=await f.text();if(ticket===id)preview(parse(text))}
  catch(err){if(ticket===id)report(err)}
};
get('reject').onclick=hide;
dialog.addEventListener('close',hide);
get('load').onclick=()=>{
  if(!pending)return;
  model.load(pending);dialog.close();Studio.focus();Studio.redraw();ping(730);
};
get('blank').onclick=()=>{hide();preview(parse(serialize(terra(null,true).snapshot())))};
get('demo').onclick=()=>{
  hide();
  const t=terra(null,true);
  for(let i=0;i<=1032;i++)t.replay(i);
  for(let i=1246;i<=1307;i++)t.replay(i);
  t.key('l');
  preview(parse(serialize(t.snapshot())));
};
get('walk').onclick=()=>{model.key('Enter');Studio.redraw();Studio.focus()};
let lastMode='',lastLand;
Studio.start(model,s=>{
  if(lastMode!==s.mode){
    if(lastMode)ping(440,.14);
    get('walk').textContent=s.walk?'编辑':'试玩';lastMode=s.mode;
  }
  if(!model.busy()&&lastLand!==s.land){
    if(lastLand)ping(s.land.trees.length>lastLand.trees.length?810:520,.085);
    lastLand=s.land;
  }
});
