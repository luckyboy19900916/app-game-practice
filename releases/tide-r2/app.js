'use strict';
const {get,dialog,ping}=Studio;
const model=shards(matchMedia('(prefers-reduced-motion: reduce)').matches);
const s=model.state,original=model.tick;
let fast=false,completion=false,confirmAction,previous={},lastSound=0;
const results=new Map();
const sec=step=>step===null?'—':(step/180).toFixed(2)+' s';
const seed=()=>Number(get('seed').value);
const pressed=(button,on)=>get(button).setAttribute('aria-pressed',String(on));
for(let i=1;i<=10;i++)get('seed').add(new Option('第 '+i+' 组',String(i)));
function compare(){
  const pair=results.get(seed())||[];
  let body='<table><tr><th>第 '+seed()+' 组</th><th>开放</th><th>窄口</th></tr>';
  for(const [name,key] of [['首次分裂','split'],['首次漏球','firstLoss'],['剩余 105 块','finale'],['漏球总数','losses'],['结束','ticks']]){
    body+='<tr><td>'+name+'</td>';
    for(const r of [pair[0],pair[1]]){
      body+='<td>'+(!r?'—':key==='losses'?r.losses:key==='ticks'?(r.mode==='won'?'胜 ':'败 ')+sec(r.ticks):sec(r[key]))+'</td>';
    }
    body+='</tr>';
  }
  get('pair').innerHTML=body+'</table>';
  get('record').disabled=!pair.length;
}
function back(){Studio.focus();get('canvas').scrollIntoView({block:'nearest'})}
function fresh(reef,auto){
  const apply=()=>{
    model.restart(reef);completion=false;
    const id=seed();
    if(auto)model.replay(id);
    Studio.redraw();back();
  };
  if(s.mode==='running'||s.mode==='paused'||s.mode==='serve'&&s.attempt>1){
    confirmAction=apply;Studio.open('confirm');
  }else apply();
}
get('yes').onclick=()=>{dialog.close();confirmAction()};
get('keep').onclick=()=>dialog.close();
get('seed').onchange=compare;
get('options').onclick=()=>get('panel').scrollIntoView({block:'start'});
get('open').onclick=()=>{if(s.narrow)fresh(false,false)};
get('reef').onclick=()=>{if(!s.narrow)fresh(true,false)};
get('pilot').onclick=()=>fresh(s.narrow,true);
get('speed').onclick=()=>{fast=!fast;pressed('speed',fast);Studio.focus()};
get('pause').onclick=()=>{
  if(s.mode==='running'||s.mode==='paused')model.pause();
  else model.key(' ');
  Studio.redraw();back();
};
get('take').onclick=()=>{model.takeOver();Studio.redraw();back()};
get('reset').onclick=()=>fresh(s.narrow,false);
get('back').onclick=back;
get('record').onclick=()=>Studio.download({stepHz:180,seed:seed(),runs:results.get(seed()).filter(Boolean)},'琉璃潮汐-'+seed());
model.tick=dt=>original(s.auto&&fast?dt*3:dt);
function set(id,value){if(get(id).textContent!==value)get(id).textContent=value}
compare();
Studio.start(model,()=>{
  const done=s.mode==='won'||s.mode==='lost';
  if(done&&!completion&&s.auto){
    completion=true;
    const pair=results.get(s.sequence)||[];
    pair[+s.narrow]=model.report();
    results.set(s.sequence,pair);
    get('seed').value=String(s.sequence);compare();
  }
  if(!done)completion=false;
  if(previous.narrow!==s.narrow){
    pressed('open',!s.narrow);pressed('reef',s.narrow);
    set('type',s.narrow?'窄口礁石 · 中间漏球，两侧反弹':'开放海面 · 接住带光圈的落球');
  }
  const hint=s.auto?'第 '+s.sequence+' 组重放':s.sequence?'已接手':'手动';
  set('stats',hint+'　·　'+(s.ticks/180).toFixed(1)+' s　／　反弹 '+s.returns+' 次\n首次分裂 '+sec(s.split)+'　漏球 '+s.losses+' 颗\n首次漏球 '+sec(s.firstLoss)+'　收尾 '+sec(s.finale));
  set('pause',s.mode==='paused'?'继续':s.mode==='serve'?'发球':done?'重开':'暂停');
  get('take').disabled=!(s.auto&&!done);
  const now=performance.now();
  if(previous.mode&&done&&s.mode!==previous.mode)ping(s.mode==='won'?980:210,.24);
  else if(now-lastSound>70){
    if(s.splits>previous.splits){ping(850,.095);lastSound=now}
    else if(s.losses>previous.losses){ping(190,.11);lastSound=now}
    else if(s.hits>previous.hits||s.returns>previous.returns){ping(540,.065);lastSound=now}
    else if(s.broken>previous.broken){ping(710,.05,.022);lastSound=now}
  }
  previous={mode:s.mode,narrow:s.narrow,losses:s.losses,splits:s.splits,hits:s.hits,returns:s.returns,broken:s.broken};
});
