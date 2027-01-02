'use strict';
const {get,show,ping}=Studio;
const model=leap(null,matchMedia('(prefers-reduced-motion: reduce)').matches),state=model.state;
const tick=model.tick,down=model.down,key=model.key;
const stamp=()=>performance.now();
const ms=n=>n==null?'—':Number(n.toFixed(2))+' ms';
const describeLead=n=>n<0?'落地后 '+(-n):'提前 '+n;
let clock=stamp(),run,lastSample=null,exported=null,stall=false,activeTrack,lastCue=0;
function replay(engine,lead,buffer,hz,skip){
  const s=engine.state;
  s.lead=lead;s.buffer=buffer;s.slow=false;engine.start(true);
  const t={lead,buffer,hz,skip,frames:[],input:null,shown:null,landed:null,jump:null,fires:0,star:null};
  let frame=0;
  function advance(limit){
    while(s.mode==='run'&&1000*(frame+1)/hz<=limit+1e-7){
      const at=1000*++frame/hz;
      if(skip&&at>=150&&at<335)continue;
      // All frames including a missed paint traverse the same 1 ms steps.
      (engine===model?tick:engine.tick)(at/1000-(t.frames.at(-1)||0)/1000);
      t.frames.push(at);
      if(s.pressedAt!==null&&t.input===null){t.input=s.pressedAt;t.shown=at}
      if(s.landed&&t.landed===null)t.landed=at;
      const lane=s.lanes[1];
      t.jump=lane.jumpAt;t.fires=lane.fires;t.star=lane.starAt;
    }
    return t;
  }
  return {advance,t};
}
function matrix(skip){
  const rows=[];
  for(const lead of [70,140])for(const buffer of [100,160])for(const hz of [30,60,120]){
    rows.push(replay(leap(null,true),lead,buffer,hz,skip).advance(1300));
  }
  return rows;
}
function ruler(lead,buffer){
  const pct=n=>Math.min(96,Math.max(4,100*n/560));
  const input=300-lead;
  get('ruler').innerHTML=`<span style="left:${pct(300-buffer)}%;width:${pct(300)-pct(300-buffer)}%"></span>
    <i style="left:${pct(input)}%"><em>${input} ms</em></i>
    <i class="land" style="left:${pct(300)}%"><em>落地 300</em></i>`;
}
function print(t){
  const lane=state.lanes[1];
  const verdict=t.fires?(t.star===null?'起跳':'摘星'):state.landed?'未接住':'等待落地';
  get('result').textContent=`${t.hz} Hz　·　${describeLead(t.lead)} ms　／　${t.buffer} ms
输入 ${ms(t.input)}　首个可见帧 ${ms(t.shown)}
起跳 ${ms(t.jump)}　触发 ${lane.fires} 次　${verdict}`;
}
function choice(){
  return get('lead').value==='last'?lastSample:+get('lead').value;
}
function controls(){
  ruler(choice(),+get('buffer').value);
  get('matrix').hidden=true;
  get('result').textContent='按“重放一次”应用参数\n落点前的绿色区域为有效窗口';
}
for(const id of ['lead','buffer','hz'])get(id).onchange=controls;
get('stall').onclick=()=>{
  stall=!stall;get('stall').setAttribute('aria-pressed',stall);controls();
};
get('compare').onclick=()=>{
  exported=matrix(stall);
  const table=get('matrix');
  let text='<table><tr><th>提前 / 窗口</th><th>30 Hz</th><th>60 Hz</th><th>120 Hz</th></tr>';
  for(let i=0;i<12;i+=3){
    const a=exported[i];
    text+='<tr><th>'+a.lead+' / '+a.buffer+'</th>'+exported.slice(i,i+3).map(t=>'<td>'+(t.fires?'摘星':'过期')+'</td>').join('')+'</tr>';
  }
  table.innerHTML=text+'</table><small>单位 ms　·　'+(stall?'跳过卡顿区间':'正常绘制')+'</small>';
  table.hidden=false;get('log').disabled=false;
  if(innerWidth<=700)table.scrollIntoView({block:'nearest'});ping(735);
};
get('log').onclick=()=>Studio.download(exported,'落地前一刻-回放');
get('scroll').onclick=()=>get('panel').scrollIntoView({block:'start'});
function back(){Studio.focus();get('canvas').scrollIntoView({block:'nearest'})}
get('back').onclick=back;
get('run').onclick=()=>{
  back();controls();
  const plan=replay(model,choice(),+get('buffer').value,+get('hz').value,stall);
  run={...plan,elapsed:0};clock=stamp();get('log').disabled=true;
  print(plan.t);Studio.redraw();
};
// Sample input at event dispatch, separately from the next canvas paint.
// A held pointer, an inactive tab or time in a modal never earns a new press.
function update(){
  const now=stamp(),dt=Math.min(120,Math.max(0,now-clock));clock=now;
  if(state.paused||Studio.dialog.open)return false;
  if(!run)return tick(dt/1000);
  const before=run.t.frames.length;
  run.elapsed+=dt;
  const t=run.advance(run.elapsed);
  if(t.frames.length!==before)print(t);
  if(state.mode==='done'){
    if(get('matrix').hidden){exported=t;get('log').disabled=false}
    run=null;
  }
  return t.frames.length!==before;
}
function dispatch(fn,args){
  update();
  const lanes=state.lanes,prior=state.pressedAt;
  const ok=fn(...args);
  if(lanes!==state.lanes||state.source!=='auto'||state.slow||model.draft)run=null;
  if(state.source==='manual'&&state.pressedAt!==null&&prior===null){
    lastSample=state.measured;
    get('last').disabled=false;get('last').textContent='手按 · '+describeLead(lastSample)+' ms';
    get('lead').value='last';ruler(lastSample,state.buffer);
    get('matrix').hidden=true;
    if([100,160].includes(state.buffer))get('buffer').value=String(state.buffer);
    exported={manual:true,dispatch:stamp(),simulation:state.pressedAt,lead:lastSample,buffer:state.buffer};
    get('result').textContent='手按 '+ms(state.pressedAt)+'　·　'+describeLead(lastSample)+' ms';
    get('log').disabled=false;
  }
  return ok;
}
model.tick=update;
model.down=(...args)=>dispatch(down,args);
model.key=(...args)=>dispatch(key,args);
const up=model.up;
model.up=(...args)=>{const before=state.lanes;up(...args);if(state.lanes!==before)run=null};
Studio.dialog.addEventListener('close',()=>{clock=stamp()});
document.addEventListener('visibilitychange',()=>{clock=stamp()});
controls();
Studio.start(model,s=>{
  if(exported?.manual&&exported.inputLane===undefined){
    exported.paint=stamp();
    exported.inputLane=s.lanes[1];
  }
  if(activeTrack!==s.lanes){activeTrack=s.lanes;lastCue=0}
  const lane=s.lanes[1];
  const cue=lane.starAt!=null?3:lane.fires?2:s.pressedAt!==null?1:0;
  if(cue>lastCue){ping([0,360,610,910][cue]);lastCue=cue}
});
