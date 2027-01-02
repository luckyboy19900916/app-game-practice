'use strict';
const {get,dialog,show,ping}=Studio;
const saveKey='studies:relay:r2',empty=()=>[null,null,null,null];
const encode=slots=>JSON.stringify({v:3,slots});
const readRaw=()=>localStorage.getItem(saveKey);
const readSlots=text=>text===null?empty():decodeBook(text).slots;
function decodeBook(text){
  if(typeof text!=='string'||text.length>65536)throw Error('文件太大');
  let book;
  try{book=JSON.parse(text)}catch{throw Error('文件截断或 JSON 无效')}
  if(book?.v>3)throw Error('来自更高版本，未导入');
  if(book?.v===1&&['arrival','core','gate'].includes(book.step)){
    const gate=book.step==='gate',start=book.step==='arrival';
    book={v:1,slots:[{x:start?445:gate?942:229,face:start||gate?1:-1,elapsed:book.seconds,
      core:!start,power:gate,stamp:0},null,null,null]};
  }else if(![2,3].includes(book?.v))throw Error('未知存档版本');
  if(!Array.isArray(book.slots)||book.slots.length!==4)throw Error('需要四个槽位');
  const slots=book.slots.map((a,i)=>{
    if(a===null)return null;
    const {x,face,core,power,elapsed,stamp}=a;
    if(!Number.isFinite(x)||x<0||x>1400||![1,-1].includes(face)||
      !Number.isFinite(elapsed)||elapsed<0||elapsed>315360000||
      typeof core!=='boolean'||typeof power!=='boolean'||(power&&!core)||
      !Number.isSafeInteger(stamp)||stamp<0||stamp>8640000000000000)
      throw Error('槽位 '+(i+1)+' 的位置、时间或任务状态无效');
    return {x,core,power,elapsed,face,stamp};
  });
  return {version:book.v,slots};
}
function write(previous,slots){
  const next=encode(slots);decodeBook(next);
  if(previous!==readRaw())throw Error('另一页已更新，请重新打开档案箱');
  localStorage.setItem(saveKey,next);
  if(readRaw()!==next)throw Error('无法确认写入');
  return next;
}
// Expose the original station's four slots through an isolated V3 store.
// Never open or implicitly upgrade the prototype's personal data.
let model,lastSeen,expected,conflict=false;
const bridge={
  getItem(){
    const raw=readRaw();
    if(['reading','writing'].includes(model?.state.mode)&&raw!==expected){conflict=true;return 'changed'}
    lastSeen=raw;
    try{return JSON.stringify({v:2,slots:readSlots(raw)})}
    catch{return 'invalid'}
  },
  setItem(key,text){expected=lastSeen=write(expected,decodeBook(text).slots)}
};
model=relay(bridge,matchMedia('(prefers-reduced-motion: reduce)').matches);
const state=model.state;
const exclusive=fn=>navigator.locks?.request
  ? navigator.locks.request(saveKey,fn)
  : Promise.resolve().then(fn);
const tick=model.tick;
let committing=false;
function advance(dt){
  const changed=tick(dt);
  if(conflict){
    conflict=false;
    state.blocked='另一页已更新，请切换读写刷新';
    show(state.blocked);
  }
  return changed;
}
// Only enter the final, synchronous terminal transfer while holding the
// same origin lock as file imports. Keep Escape responsive while queued.
model.tick=dt=>{
  if(state.mode!=='writing'||state.t+dt<.55)return advance(dt);
  if(committing)return false;
  committing=true;
  const token=expected,slot=state.slot;
  exclusive(()=>{
    if(state.mode==='writing'&&state.slot===slot&&expected===token){
      advance(dt);Studio.redraw();
    }
  }).catch(()=>{
    model.key('Escape');state.error='未能锁定本机存档，请重试';Studio.redraw();
  }).finally(()=>committing=false);
  return false;
};
const badge=a=>!a?'空位':a.power?'闸门已开':a.core?'携带晶芯':'未取晶芯';
let raw,local,imported,free,blocked,request=0;
const note=text=>get('message').textContent=text;
function clearPreview(){imported=null;get('preview').hidden=true;note('')}
function renderBook(){
  blocked=false;
  try{raw=readRaw();local=readSlots(raw)}
  catch{blocked=true;local=empty();note('存储受限或数据异常，保留原档，可仅试跑。')}
  get('slots').replaceChildren();
  local.forEach((v,i)=>{
    const box=document.createElement('div');box.className='card';
    box.textContent='0'+(i+1)+'　'+(blocked?'不可用':badge(v));
    if(v){
      const sub=document.createElement('small');
      sub.textContent='X '+Math.round(v.x)+' · '+Math.floor(v.elapsed)+' 秒';
      box.append(sub);
    }
    get('slots').append(box);
  });
  get('backup').disabled=blocked||!local.some(Boolean);
  free=local.indexOf(null);
  get('write').disabled=blocked||free<0;
  get('write').textContent=blocked?'写入不可用':free<0?'四槽已满':'写入 0'+(free+1)+' 并继续';
}
function preview(text){
  clearPreview();
  try{
    const book=decodeBook(text);
    if(!book.slots.some(Boolean))throw Error('没有可用记录');
    imported=book;
    const select=get('source');select.replaceChildren();
    book.slots.forEach((v,i)=>{
      if(v)select.add(new Option('V'+book.version+'　／　0'+(i+1)+'　'+badge(v),String(i)));
    });
    select.onchange();get('preview').hidden=false;
    note('预览不会写入。可直接试跑或取消。');
  }catch(e){note(e.message+'。本机记录未改动。')}
}
get('vault').onclick=()=>{
  if(!['walk','won','slots'].includes(state.mode)){show('请先结束终端操作或等待转场');return}
  model.blur();clearPreview();renderBook();Studio.open('files');
};
dialog.addEventListener('close',()=>{request++;clearPreview()});
get('source').onchange=()=>{
  const a=imported.slots[+get('source').value];
  get('record').textContent=badge(a)+'　·　X '+a.x.toFixed(1)+'　·　朝'+(a.face>0?'东':'西')+'\n已行动 '+Math.floor(a.elapsed)+' 秒　／　下一步'+(!a.core?'取晶芯':a.power?'乘梯':'通电');
};
get('cancel').onclick=()=>dialog.close();
get('browse').onclick=()=>get('file').click();
get('file').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';
  if(!f)return;
  const id=++request;
  clearPreview();
  if(f.size>65536){note('文件太大，最大 64 KB');return}
  try{const text=await f.text();if(id===request)preview(text)}
  catch{if(id===request)note('文件读取失败，本机记录未改动')}
};
get('v1').onclick=()=>{request++;preview('{"v":1,"step":"core","seconds":32}')};
get('v2').onclick=()=>{request++;preview('{"v":2,"slots":[null,{"x":942,"face":1,"core":true,"power":true,"elapsed":68,"stamp":0},null,null]}')};
get('backup').onclick=()=>Studio.download(encode(local),'零点中继-四槽');
function resume(persist){
  if(!imported)return;
  const a=imported.slots[+get('source').value];
  if(persist){
    if(blocked||free<0)return;
    const next=local.slice();next[free]=a;
    try{write(raw,next)}
    catch(e){note(e.message.includes('另一页')?e.message:'无法写入，请检查存储后重试');return}
    state.slots=next;
  }
  model.blur();model.key('r');
  Object.assign(state,{mode:'walk',t:0,x:a.x,face:a.face,elapsed:a.elapsed,core:a.core,power:a.power,
    camera:a.x,gate:+a.power,reach:0,notice:0,run:0,stride:0,settle:0,error:'',note:''});
  dialog.close();ping(670);
  show(persist?'已写入 0'+(free+1)+' · '+badge(a):'仅试跑 · 未写入');
}
get('write').onclick=()=>{
  const file=imported,index=get('source').value;
  exclusive(()=>{
    if(dialog.open&&imported===file&&index===get('source').value)resume(true);
  }).catch(()=>note('无法锁定档案，请关闭其他写入后重试'));
};
get('try').onclick=()=>resume(false);
let last='';
Studio.start(model,s=>{
  const event=[s.mode,s.core,s.power].join('/');
  if(event===last)return;
  if(s.mode==='confirm')expected=lastSeen;
  if(last)ping(s.mode==='won'?910:s.mode==='receipt'?760:s.power?550:345,.115);
  last=event;
});
