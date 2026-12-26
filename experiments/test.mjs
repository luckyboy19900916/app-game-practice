// Run with node --test experiments/test.mjs. These tests issue controls, not writes to scene state.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const lib=vm.createContext({Math,Number,Array,Map,Set,Object,JSON,Date});
for (const name of ['surface','ink','daylight','ticket','shards','trip','vector','beacon','pulse','hearth','sprig','glade','grid','mosaic','loft','leap','reach','album','ledger','bell','dune','relay','coil','rain','postcard','cases','replay']) {
  vm.runInContext(readFileSync(new URL(name+'.js',import.meta.url),'utf8'),lib,{filename:name+'.js'});
}
const {daylight,ticket,shards,trip,vector,beacon,pulse,replay,jumpToMoment}=lib;
function tap(v,x,y) {v.down({id:1,x,y});v.up({id:1,x,y});}
function run(v,frames) {for(let j=0;j<frames;j++)v.tick(1/60);}

test('预约覆盖整个区间，首尾相接可用，撤销后恢复',()=>{
  const data=new Map();
  const store={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  let d=daylight(store);
  assert.deepEqual([0,1,2,3,4].filter(i=>d.booking(i,570)),[0,3,4]);
  assert.deepEqual([0,1,2,3,4].filter(i=>d.booking(i,660)),[1,3]);
  d.key('2');d.key('Enter');
  assert.match(d.state.note,/冲突/);
  assert.equal(data.size,0);
  for(let i=0;i<8;i++)d.key('ArrowRight');
  assert.equal(d.state.minute,690);d.key('Enter');
  assert.match(d.state.note,/成功/);
  d=daylight(store);
  assert.equal(d.booking(1,690).name,'我的预约');
  assert.equal(d.booking(1,750),undefined);
  d.key('2');for(let i=0;i<8;i++)d.key('ArrowRight');
  d.key('Enter');assert.equal(d.booking(1,690),undefined);
  // 12:30 is free but the 60-minute appointment overlaps a meeting at 13:00.
  for(let i=0;i<4;i++)d.key('ArrowRight');
  d.key('Enter');assert.match(d.state.note,/冲突/);
  d.key('d');d.key('Enter');assert.match(d.state.note,/成功/);
  for(let i=0;i<29;i++)d.key('ArrowRight');
  d.key('Enter');assert.match(d.state.note,/20:00/);
});

test('宽窄布局及单层、三层视图的太阳和时间表对应全日 53 个刻度',()=>{
  for(const width of [390,1280])for(const all of [false,true]){
    const d=daylight();d.resize(width);
    if(all)d.key('0');
    const small=width===390;
    for(let n=0;n<=52;n++){
      const [x,y]=d.sun(420+n*15),[sx,sy]=d.sun(d.state.minute);
      d.down({x:sx,y:sy,id:1});d.move({x,y,id:1});d.up({id:1});
      assert.equal(d.state.minute,420+n*15,'太阳 '+width+' '+all+' '+n);
      tap(d,small?69+332*(52-n)/52:170+1056*(52-n)/52,small?501:545);
      assert.equal(d.state.minute,1200-n*15);
      tap(d,small?69+332*10/52:170+1056*10/52,small?501:545);
    }
  }
});

test('从全层放大讲解、预约冲突、改订相邻空房、进入三层和夜景',()=>{
  for(const width of [390,1280]){
    const d=daylight();d.resize(width);
    for(let f=0;f<=1236;f++){
      replay('day',d,f);d.tick(1/60);
      if(f===172)assert.equal(d.state.phase,'detail');
      if(f===375){assert.match(d.state.note,/Grace Shaw/);assert.equal(d.state.jump,1);}
      if(f===602)assert.equal(d.state.selected,1);
      if(f===650){assert.match(d.state.note,/成功/);assert.equal(d.booking(1).by,'Nina');}
      if(f===922){
        assert.equal(d.state.floor,0);assert.equal(d.state.minute,900);
        assert.deepEqual([28,27,26].map(f=>d.count(f)),[3,1,2]);
        assert.equal(d.count(28,930),4);
      }
    }
    assert.equal(d.state.minute,1173);
    assert.deepEqual([28,27,26].map(f=>d.count(f)),[0,1,0]);
  }
});

test('时间表逐行选择三层 14 间房，取消手势不误开，其他日期独立保存',()=>{
  const d=daylight(null,true);
  for(const [n,f] of [28,27,26].entries()){
    d.key('0');tap(d,825,586+n*42.67);
    assert.equal(d.state.floor,f);
    for(let i=0;i<(f===28?4:5);i++){
      const y=577+i*25.6;
      d.down({x:820,y,id:1});d.up({id:1},true);assert.equal(d.state.selected,-1);
      tap(d,820,y);assert.equal(d.state.selected,i);d.key('Escape');
    }
  }
  d.key(']');d.key('1');d.key('Enter');assert.equal(d.booking(0).by,'Nina');
  d.key('Enter');assert.equal(d.booking(0).by,'Nina');
  d.key('[');assert.equal(d.booking(0).by,'Noah Bell');
  d.key(']');assert.equal(d.booking(0).by,'Nina');
  d.key('1');d.key('Enter');assert.equal(d.booking(0),undefined);
  d.key('Escape');d.key(' ');run(d,120);assert.equal(d.state.minute,984);d.blur();
  run(d,60);assert.equal(d.state.minute,984);
});

test('28 楼 15:30 全满，提议 16:30，用户确认前不能写入',()=>{
  for(const width of [390,1280]){
    const d=daylight();d.resize(width);
    d.key('ArrowUp');
    for(let i=0;i<24;i++)d.key('ArrowRight');
    assert.equal(d.count(28),4);
    d.key('1');d.key('Enter');
    assert.equal(d.state.phase,'conflict');
    assert.equal(d.state.jump,-1);
    assert.equal(d.state.later,990);
    assert.equal(d.state.minute,930);
    width<660?tap(d,210,428):tap(d,1120,683);
    assert.equal(d.state.minute,990);assert.equal(d.state.phase,'edit');
    assert.equal(d.booking(0),undefined);
    d.key('Enter');assert.equal(d.booking(0).end,1050);
  }
});

test('非整刻的短会在热力图和单间日程中都能点开，首尾之外不能误选',()=>{
  for(const small of [false,true]){
    const records=new Map(),store={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)};
    let d=daylight(store,true);d.resize(small?390:1280);
    const x=m=>(small?69:170)+(small?332:1056)*(m-420)/780;
    const y=small?501:545,all=small?640:628,room=small?553:577;
    d.key(']');
    d.down({x:x(527),y,id:1});d.move({x:x(574),y,id:1});d.up({id:1});
    d.key('1');
    for(let n=0;n<3;n++)tap(d,small?255:1121,small?478:203);
    d.key('Enter');assert.match(d.state.note,/09:34–09:49/);
    d=daylight(store,true);d.resize(small?390:1280);d.key(']');d.key('0');
    tap(d,x(576.2),all);assert.equal(d.state.floor,27);assert.equal(d.count(27),1);
    tap(d,x(589.2),room);assert.equal(d.booking(0),undefined);d.key('Escape');
    tap(d,x(576.2),room);assert.equal(d.state.selected,0);
    assert.equal(d.booking(0).by,'Nina');d.key('Enter');assert.match(d.state.note,/撤销/);
    assert.equal(d.count(27,576),0);
  }
});

test('运动途中接手不跳动，双指转动后松开一指不跳位',()=>{
  for(const n of [1,4,8,18,40]){
    const t=ticket();tap(t,210,120);run(t,n);
    const before=JSON.stringify(t.state);
    t.down({id:1,x:210,y:t.state.y});run(t,10);
    assert.equal(JSON.stringify(t.state),before);
    t.up({id:1},true);run(t,120);assert.equal(t.state.p,1);
    t.down({id:1,x:145,y:489});t.down({id:2,x:275,y:489});
    t.move({id:1,x:210,y:175});t.move({id:2,x:210,y:305});
    assert(Math.abs(t.state.angle-Math.PI/2)<.001);
    const held=JSON.stringify(t.state);
    t.up({id:1});t.move({id:2,x:210,y:305});
    assert.equal(JSON.stringify(t.state),held);
    t.up({id:2});run(t,120);assert.equal(t.state.p,0);
    assert.equal(t.state.angle,Math.PI/2);
    tap(t,t.state.x,t.state.y);run(t,120);
    assert.equal(t.state.angle,0);assert.equal(t.state.p,1);
  }
});
test('减少动态效果、打断反向和取消操作可收尾',()=>{
  const t=ticket(true);t.key('Enter');assert.equal(t.state.p,1);
  t.key('Escape');assert.equal(t.state.p,0);t.key('m');
  for (let n=0;n<7;n++){t.key('Enter');run(t,4);}
  run(t,120);assert.equal(t.state.p,1);
  t.down({id:2,x:220,y:510});t.move({id:2,x:200,y:175});t.up({id:2},true);
  run(t,120);assert.equal(t.state.p,1);
});

test('倾斜收起后再次接手，取消保留角度，减少动态不遗留慢放状态',()=>{
  const t=ticket();
  for(let f=0;f<=630;f++){
    replay('ticket',t,f);t.tick(1/60);
    if(f===510||f===630)assert.equal(Math.round(t.state.angle*180/Math.PI),83);
  }
  t.key('s');run(t,100);
  const {x,y,angle}=t.state;
  t.down({id:1,x,y});t.move({id:1,x:x+30,y:y+140});
  t.up({id:1},true);run(t,120);
  assert.equal(t.state.angle,angle);assert.equal(t.state.p,0);
  t.key('m');tap(t,x,y);assert.equal(t.state.p,1);
  tap(t,x,t.state.y+125);assert.equal(t.state.p,0);
  assert.doesNotMatch(t.describe(),/慢动作/);
});

test('暂停和切后台冻结，丢球保留当前进度，五次用尽后完整重开',()=>{
  const v=shards(),s=v.state;
  tap(v,220,604);run(v,80);v.blur();
  const paused=JSON.stringify(s);run(v,120);assert.equal(JSON.stringify(s),paused);
  v.key('p');
  let misses=0;
  for(let n=0;n<60*240 && s.mode!=='lost';n++){
    if(s.mode==='serve'){
      const saved=s.broken;assert(saved>0);tap(v,220,604);
      assert.equal(s.broken,saved);misses++;
    }
    v.tick(1/60);
  }
  assert.equal(misses,4);assert.equal(s.mode,'lost');v.key('Enter');
  assert.equal(s.mode,'serve');assert.equal(s.broken,0);assert.equal(s.attempt,1);
});

function game(x,stride,offset) {
  const v=shards(),s=v.state;
  let target=x,id=1,elapsed=0;
  for(let n=0;n<60*180;n++){
    if(s.mode==='won'||s.mode==='lost')break;
    if(s.mode==='serve'){
      // After a miss we still hold the paddle. Move that same pointer before releasing it.
      if(n===0)v.down({x,y:674,id});
      else v.move({x,y:674,id});
      v.up({id});id++;v.down({x,y:674,id});target=x;
      assert.equal(s.x,x);
    }
    if(stride && n%stride===0){
      const b=s.balls.filter(b=>b.vy>0).sort((a,b)=>(672-a.y)/a.vy-(672-b.y)/b.vy)[0];
      if(b)target=b.x+Math.sin(n/60*13)*offset;
      v.move({x:target,y:650,id});
    }
    const before=s.broken;v.tick(1/60);elapsed++;
    assert(s.broken>=before && s.broken<=s.total);
    if (s.time<10)assert(s.balls.length<=1);
    assert(s.balls.length<=48 && s.balls.every(b=>Number.isFinite(b.x+b.y)));
  }
  return [s.mode,Number((elapsed/60).toFixed(1)),s.broken,s.peak,s.attempt];
}
test('15 个发球位置，使用同样的重发规则对照三种输入',()=>{
  const starts=[220,86,158,257,312, 71,104,137,170,203,236,269,302,335,368];
  for(const x of starts){
    const fast=game(x,6,0), slow=game(x,18,22), idle=game(x,0,0);
    console.log(x,'每 100 ms',fast,'每 300 ms 加偏差',slow,'不跟球',idle);
    assert.equal(fast[0],'won');assert(fast[3]>3);
    assert.equal(slow[0],'won');
    assert.equal(idle[0],'lost');assert.equal(idle[4],5);
  }
});
test('从发球到清屏，运行时所有文字均在球场外，密集阶段仍有分裂提示',()=>{
  const v=shards(),s=v.state;
  const noop=()=>{},gradient={addColorStop:noop};
  let seen=false,frames=0,dense=0;
  const pen={
    beginPath:noop,roundRect:noop,ellipse:noop,fill:noop,moveTo:noop,lineTo:noop,closePath:noop,
    fillRect:noop,strokeRect:noop,save:noop,clip:noop,stroke:noop,restore:noop,translate:noop,scale:noop,
    createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,
    fillText(text,x,y){
      const size=parseFloat(this.font.split(' ')[1]);
      assert(y+size/2<89 || y-size/2>712,'球场被提示挡住 '+text+' @ '+x+','+y);
      if(s.balls.length>15 && text.includes('分裂'))seen=true;
    }
  };
  for(let f=0;f<3600;f++){
    if(replay('game',v,f))break;
    v.tick(1/60);
    if(s.mode!=='running')continue;
    v.draw(pen);frames++;
    if(s.balls.length>15)dense++;
  }
  assert.equal(s.mode,'won');assert.equal(s.peak,48);
  assert(seen && dense>500);
  console.log('运行中',frames,'帧，超过 15 球',dense,'帧，文字遮挡 0 帧');
});

test('演示用普通操作从发球走到清屏',()=>{
  const v=shards();
  for(let f=0;f<3600;f++){if(replay('game',v,f))break;v.tick(1/60);}
  assert.equal(v.state.mode,'won');assert.equal(v.state.broken,v.state.total);
  v.key('Enter');assert.equal(v.state.broken,0);
});

test('十六个原片标记映射到可接手的交互状态',()=>{
  for(let i=0;i<6;i++) {
    const d=daylight();
    lib.jumpToMoment('day',d,i);
    assert.equal(d.state.minute,[570,600,840,660,900,1173][i]);
    if(i>=4)assert.equal(d.state.floor,0);
    if(i===1)assert.equal(d.booking(d.state.selected).end,690);
    if(i===2){
      assert.match(d.state.note,/冲突/);
      for(let k=0;k<4;k++)d.key('ArrowRight');
      d.key('Enter');assert.match(d.state.note,/成功/);
    }
    const t=ticket();
    lib.jumpToMoment('ticket',t,i);
    if(i===1)assert(t.state.p>.3 && t.state.p<.95);
    if(i===2)assert(t.state.p>.98);
    if(i===3)assert(t.state.p>.4 && t.state.p<.6);
    if(i===4)assert(t.state.angle>1);
    if(i===5)assert(Math.abs(t.state.angle*180/Math.PI-83)<1);
    const {x,y,angle}=t.state;
    t.down({id:4,x,y});t.move({id:4,x:x+30,y});
    assert(t.state.angle>angle);t.up({id:4,x:x+30,y});
    if(i>=4)continue;
    const g=shards(),s=g.state;
    lib.jumpToMoment('game',g,i);
    assert.deepEqual([s.broken,s.balls.length],[[49,1],[127,13],[1120,48],[1229,37]][i]);
    g.down({id:5,x:212,y:650});g.move({id:5,x:256,y:650});
    assert.equal(s.goal,256);
  }
});

test('叫车 · 四档车型报价、停车、计时、上车与重选行程',()=>{
  const data=new Map(),store={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  for(const i of [0,1,2,3]){
    const v=trip(store),s=v.state;
    tap(v,110,790);assert.equal(s.phase,'home');
    tap(v,170,692);v.key('海');assert.match(v.describe(),/1 个结果/);
    tap(v,110,245);v.key('Escape');assert.equal(s.query,'海');
    tap(v,110,245);tap(v,130,458+i*69);
    const fare=v.describe().split('¥')[1];
    assert.equal(fare,['15.4','11.4','19.0','16.6'][i]);
    tap(v,210,842);assert.equal(s.phase,'choose');
    tap(v,205,790);run(v,150);assert.equal(s.phase,'pickup');
    tap(v,211,795);tap(v,158,673);assert.equal(s.note,'带有行李');
    let last=400;
    for(let f=0;f<1300&&s.phase==='pickup';f++){
      v.tick(1/60);assert(s.meter<=last);last=s.meter;
    }
    assert.equal(s.phase,'arrived');assert.equal(s.meter,0);
    run(v,724);assert.match(v.describe(),/1:48/);
    tap(v,215,790);assert.equal(s.phase,'waiting');assert.match(v.describe(),/1:48/);
    tap(v,215,790);assert.equal(s.phase,'riding');assert.equal(s.note,'');
    tap(v,211,795);tap(v,158,602);assert.equal(s.note,'请停在目的地入口');run(v,720);
    assert.equal(s.phase,'receipt');assert.equal(s.history[0].fare,Number(fare));
    const again=trip(store);
    tap(again,305,791);assert.equal(again.state.history.length,i+1);
    tap(again,163,196);assert.equal(again.state.car,i);assert.equal(again.state.phase,'choose');
    tap(again,42,51);assert.equal(again.state.phase,'history');
  }
});
test('叫车 · 预约、改期、取消、超时都不能写入已完成行程',()=>{
  const v=trip({setItem(){assert.fail('unexpected storage write');}}),s=v.state;
  const schedule=()=>{tap(v,303,581);tap(v,120,244);tap(v,205,790);assert.equal(s.phase,'scheduled');};
  schedule();tap(v,300,714);assert.equal(s.phase,'home');
  schedule();tap(v,117,714);assert.equal(s.phase,'choose');assert.equal(s.late,false);
  tap(v,205,790);tap(v,175,774);assert.equal(s.phase,'choose');
  tap(v,205,790);run(v,157);tap(v,44,52);assert.equal(s.sheet,'cancel');
  tap(v,170,790);assert.equal(s.phase,'pickup');v.key('Escape');tap(v,176,715);
  assert.equal(s.phase,'home');
  for(const advance of [true,false]){
    schedule();if(advance)tap(v,204,791);else run(v,908);
    assert.equal(s.phase,'finding');run(v,1570);
    assert.equal(s.phase,'arrived');
    if(advance)tap(v,212,790);
    run(v,7200);assert.equal(s.phase,'home');assert.equal(s.history.length,0);
  }
});
test('图标 · 相交、相切、重合、孤岛与嵌套孔的轮廓和原图层逐点一致',()=>{
  const rect=(x,y,w,h)=>({rings:[[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]]});
  const a=rect(10,10,85,85),b=rect(95,10,60,85),c=rect(33,33,28,25);
  for(const layers of [[a,b],[a,c],[a,a],[a,rect(82,82,26,24)],[a,rect(95,95,15,15)],[a,b,c],
    [{rings:[...a.rings,...c.rings]},rect(35,35,18,14)]]){
    for(const cut of [true,false]){
      const result=lib.combineContours(layers,cut);assert(result);
      for(let x=3.45;x<165;x+=3)for(let y=2.25;y<123;y+=3){
        const fills=layers.map(l=>lib.inContours(l.rings,x,y));
        const expected=cut?!fills.pop()&&fills.some(Boolean):fills.some(Boolean);
        assert.equal(lib.inContours(result,x,y),expected);
      }
    }
  }
});
test('图标 · 移动缩放、布尔、撤销、重做及导出路径，无参考线或实底',()=>{
  for(const width of [390,1280]){
    const v=vector(),s=v.state;v.resize(width);
    jumpToMoment('vector',v,5);
    assert.equal(s.layers.length,2);assert.equal(s.selected.length,2);
    v.key('x');assert.equal(s.layers.length,1);
    const [l]=s.layers;assert.equal(l.color,'#ff1689');
    assert.equal(l.rings.length,2);
    assert(!lib.inContours(l.rings,287,219));
    assert(lib.inContours(l.rings,128,376));
    assert(lib.inContours(l.rings,170,224));
    const data=v.svg();assert.equal(data.match(/<path/g).length,1);
    assert.match(data,/fill-rule="evenodd"/);assert(!data.includes('<rect'));
    v.key('z',false,{metaKey:true});assert.equal(s.layers.length,2);
    v.key('z',false,{ctrlKey:true,shiftKey:true});assert.equal(v.svg(),data);
    const [x,y]=v.toStage([170,224]);
    v.down({x,y,id:1});v.move({x:x+27,y:y-15,id:1});assert.notEqual(v.svg(),data);
    v.up({x:x+27,y:y-15,id:1},true);assert.equal(v.svg(),data);
    v.key('Delete');assert.equal(s.layers.length,0);
  }
});
test('灯港 · 航图锁定、撤销纠错、八关全通、读档与重玩',()=>{
  for(const width of [390,1280]){
    const data=new Map(),store={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
    const v=beacon(store);v.resize(width);
    const s=v.state;v.key('m');v.key('8');
    assert.equal(s.mode,'map');assert.equal(s.level,0);v.key('m');
    const initial=s.bits;v.key('1');assert.notEqual(s.bits,initial);
    v.key('z');assert.equal(s.bits,initial);assert.equal(s.turns,0);
    for(let level=0;level<8;level++){
      assert.equal(s.level,level);assert.equal(s.par,[2,3,4,3,4,5,4,6][level]);
      for(let n=0;n<s.par;n++){
        v.key('h');tap(v,...v.mirrorPoint(s.hint));run(v,25);
        if(level===3&&n===0){
          assert(s.open);v.key('z');run(v,35);assert(!s.open);
          v.key('2');run(v,32);assert(s.open);
        }
      }
      run(v,60);assert.equal(s.lit,s.total);assert.equal(s.stars,3);assert.equal(s.mode,'won');
      const fresh=beacon(store);
      assert.equal(fresh.state.level,Math.min(level+1,7));assert.equal(fresh.state.best[level],s.par);
      v.key('Enter');
    }
    assert.equal(s.mode,'map');v.key('1');assert.equal(s.level,0);
    v.key('1');v.key('1');v.key('2');v.key('1');run(v,60);
    assert.equal(s.stars,2);assert.equal(s.best[0],2);
  }
});
test('灯港 · 打乱镜面后，提示仍能从每个可达局面按最少步数通关',()=>{
  const v=beacon(undefined,true),s=v.state;
  for(const count of [2,3,4,3,5,5,4,6]){
    // Explore all turns independently of the ray-guided hint search. Stop on a win.
    const positions=new Map([[s.bits,'']]),goals=new Set();
    for(const [bits,keys] of positions){
      for(let i=0;i<count;i++){
        const next=bits^(1<<i);
        if(positions.has(next)||goals.has(next))continue;
        v.key('r');
        for(const k of keys)v.key(k);
        v.key(String(i+1));
        assert.equal(s.bits,next);
        if(s.lit===s.total)goals.add(next);
        else positions.set(next,keys+(i+1));
      }
    }
    assert(goals.size>0);
    assert.equal(positions.size+goals.size,1<<count);
    for(const [bits,keys] of positions){
      v.key('r');
      for(const k of keys)v.key(k);
      // Each turn flips one mirror. The fewest differing mirrors gives the exact distance.
      const steps=Math.min(...Array.from(goals,goal=>(bits^goal).toString(2).replaceAll('0','').length));
      for(let i=0;i<steps;i++){
        v.key('h');
        assert(s.hint>=0&&s.hint<count);
        tap(v,...v.mirrorPoint(s.hint));
      }
      run(v,60);
      assert.equal(s.mode,'won');
      assert.equal(s.turns,keys.length+steps);
    }
    v.key('Enter');
  }
});

test('街区 · 四类命中后分别有中毒、冻结、击退、余燃，移动清场或原地失败',()=>{
  for(const w of [390,1280]){
    const v=pulse(),s=v.state;v.resize(w);
    for(let f=0;f<1300;f++){
      if(replay('pulse',v,f))break;
      v.tick(1/60);
      if(f===76)assert(s.stations[0].delay>0&&s.stations[0].hits===0);
      if(f===113)assert(s.enemies.some(e=>e.poison>0));
      if(f===247)assert(s.enemies.some(e=>e.frost>0));
      if(f===367)assert(s.enemies.some(e=>Math.hypot(e.vx,e.vy)>500));
      if(f===573)assert(s.enemies.some(e=>e.burn>0));
    }
    assert.equal(s.mode,'won');assert.equal(s.kills,20);assert(s.hero.hp>0);
    assert(s.stations.every(a=>a.hits>0));
    v.key('r');assert.equal(s.mode,'ready');
    v.key('1');run(v,52);v.key('1');assert.equal(s.stations[0].uses,1);
    v.key('p');const now=s.time;run(v,61);assert.equal(s.time,now);
    v.key('p');run(v,1100);assert.equal(s.mode,'lost');assert.equal(s.hero.hp,0);
    v.key('r');assert.equal(s.kills,0);assert.equal(s.hero.hp,4);
  }
});

test('叫车、矢量、折光与街区的 28 处原片时间均可通过同一套输入在宽窄屏抵达并接手',()=>{
  const cases=vm.runInContext('prototypes',lib);
  const checks={
    trip:['选择出发','1 个结果','出租车','匹配司机','250 米','130 米','司机已到达','1:48'],
    vector:['锚点 3','圆形','圆形','联合路径','五角星','选中 2','镂空图形','导出 SVG'],
    beacon:['第 3 关','第 5 关','第 1 关','第 4 关','第 7 关','第 8 关'],
    pulse:['准备引爆','毒雾命中','冰封命中','震爆命中','燃池命中','战斗中']
  };
  for(const [kind,make] of Object.entries({trip,vector,beacon,pulse})){
    const marks=cases[kind].marks;
    assert.equal(marks.length,checks[kind].length);
    for(const width of [390,1280]){
      for(const [i,[time,,,frame]] of marks.entries()){
        assert(Number.isInteger(frame)&&frame>0);
        const v=make(undefined,width===390);v.resize?.(width);jumpToMoment(kind,v,i);
        assert(v.describe().includes(checks[kind][i]),kind+' '+time+' '+v.describe());
        if(kind==='beacon'&&i===5){
          v.key('4');v.key('1');run(v,66);
          assert.equal(v.state.mode,'won');assert.equal(v.state.level,7);
        }
      }
      const auto=make();auto.resize?.(width);
      let step=0;
      while(!replay(kind,auto,step++)&&step<3600)auto.tick(1/60);
      assert(step<3600);
      assert(auto.describe().includes(({trip:'行程已完成',vector:'导出 SVG',beacon:'过关 3 星',pulse:'街区安全'})[kind]));
    }
  }
});

test('住宅在宽窄屏都可转动剖面、选房、调灯调速、跨楼切换和撤销全屋关闭',()=>{
  for(const width of [1000,390]){
    const v=lib.hearth(),s=v.state;
    v.resize(width);
    const click=id=>{
      const b=v.controls().find(b=>b.id===id);
      assert.ok(b,id);
      tap(v,b.x+b.w/2,b.y+b.h/2);
    };
    const room=id=>{
      const b=v.tags().find(t=>t.room.id===id);
      tap(v,b.x,b.y);assert.equal(s.selected,id);
    };
    const start=s.yaw;
    v.down({id:4,x:120,y:280});v.move({id:4,x:226,y:235});v.up({id:4});
    assert.ok(s.yaw<start);
    click('level1');run(v,60);room(0);run(v,65);
    const [living,kitchen]=s.rooms;
    click('light0');click('dim2');click('speed3');run(v,12);
    assert.ok(living.glow[0]>0&&living.glow[0]<1);
    assert.ok(living.rpm>0&&living.rpm<84);
    assert.equal(kitchen.lights[0],false);
    const angle=living.angle;
    room(2);run(v,78);
    assert.notEqual(living.angle,angle);assert.equal(living.rpm,84);
    click('level2');run(v,60);room(6);run(v,60);
    click('scene1');run(v,35);assert.equal(s.rooms[6].speed,1);
    click('scene3');run(v,110);
    assert.ok(s.rooms.every(r=>!r.lights.some(Boolean)&&!r.rpm));
    click('undo2');run(v,60);
    assert.equal(living.speed,3);assert.ok(living.lights[0]);
    assert.equal(s.rooms[6].speed,1);assert.equal(kitchen.lights[2],true);
    click('level1');run(v,60);room(0);run(v,60);click('fan');run(v,15);
    assert.ok(living.rpm>0&&living.rpm<84);
    run(v,80);assert.equal(living.rpm,0);
  }
});

test('住宅演示可接管，双指缩放后抬一指仍能转动，取消不会误切设备',()=>{
  for(const width of [1000,390]){
    const v=lib.hearth(),s=v.state;v.resize(width);
    for(let f=0;f<=1470;f++){v.replay(f);v.tick(1/60);}
    v.up({id:1});v.up({id:2});
    assert.equal(s.level,1);assert.equal(s.selected,0);assert.equal(s.focus,1);
    const b=v.controls().find(b=>b.id==='light0'),p={id:1,x:b.x+12,y:b.y+15};
    v.down(p);v.up(p,true);assert.equal(s.rooms[0].lights[0],false);
    v.down({id:1,x:118,y:240});v.down({id:2,x:238,y:240});
    v.move({id:2,x:295,y:240});assert.ok(s.zoom>1.3);v.up({id:1});
    const yaw=s.yaw;
    v.move({id:2,x:267,y:240});v.blur();
    assert.notEqual(s.yaw,yaw);assert.equal(s.selected,0);
    v.key('l');v.key('f');run(v,45);
    assert.ok(s.rooms[0].lights[0]);assert.ok(s.rooms[0].rpm>0);
    v.key('Escape');run(v,55);assert.equal(s.selected,-1);
    v.key('0');run(v,50);assert.equal(s.level,0);
  }
});

test('住宅减少动态时直接到达剖面和灯光状态，扇叶保持静止',()=>{
  const v=lib.hearth(undefined,true),s=v.state;
  v.key('1');v.key('r');v.key('f');v.key('l');
  const r=s.rooms[0],angle=r.angle;
  assert.equal(s.focus,1);assert.equal(r.glow[0],1);assert.ok(r.speed);
  run(v,60);assert.equal(r.angle,angle);
  v.key('z');assert.equal(r.glow[0],0);
});

test('住宅窄屏工具条随镜头和底栏升降，按住移动中的按钮时保持原触控目标',()=>{
  const v=lib.hearth(),s=v.state;
  v.resize(390);v.key('1');run(v,60);
  const control=id=>v.controls().find(b=>b.id===id);
  const pos=id=>{
    const b=control(id);
    return {id:5,x:b.x+b.w/2,y:b.y+b.h/2};
  };
  const top=control('home').y;
  const tag=v.tags().find(t=>t.room.id===0);
  tap(v,tag.x,tag.y);
  assert.equal(control('home').y,top);
  assert.ok(control('panel').y>=v.h);
  run(v,28);
  const {focus}=s,home=control('home'),panel=control('panel');
  assert.ok(focus>.4&&focus<.8);
  assert.ok(Math.abs((top-home.y)/(top-398)-focus)<1e-6);
  assert.ok(Math.abs((v.h-panel.y)/(v.h-456)-focus)<1e-6);
  assert.ok(home.y+home.h<panel.y);
  const p=pos('light0');
  assert.ok(p.y<v.h);
  v.down(p);run(v,6);
  assert.ok(control('light0').y+control('light0').h<p.y);
  v.up(p);
  assert.ok(s.rooms[0].lights[0]);
  assert.equal(s.rooms[0].speed,0);
  const plus=pos('plus');
  v.down(plus);run(v,5);v.up(plus,true);run(v,30);
  assert.equal(s.zoom,1);
  v.key('Escape');run(v,14);
  assert.ok(control('home').y>398&&control('home').y<top);
  assert.ok(control('home').y+home.h<control('panel').y);
  assert.ok(!control('light0'));
  run(v,20);
  assert.equal(control('home').y,top);
  assert.ok(!control('panel'));
});

test('芽芽远足 · 取消抓取与换装，喂食、接球和小睡分别改变当前伙伴',()=>{
  for(const width of [1280,390]){
    const v=lib.sprig(),s=v.state,p=s.pets[0];v.resize(width);
    const x=s.home.x,y=s.home.y;
    v.down({id:3,x,y:y-110});v.move({id:3,x:x+95,y:y-225});
    assert.ok(s.home.z>100);v.up({id:3},true);
    assert.deepEqual([s.home.x,s.home.y,s.home.z],[x,y,0]);
    tap(v,width===390?82:485,v.h-53);run(v,32);assert.equal(p.food,92);
    tap(v,v.w/2,v.h-53);run(v,120);assert.equal(p.joy,80);assert.equal(p.energy,74);
    v.key('n');run(v,170);assert.equal(p.energy,100);
    v.key('b');v.key('ArrowRight');v.key('3');v.key('Escape');
    assert.equal(s.active,0);assert.equal(s.pets[1].hat,1);
    v.key('b');v.key('ArrowRight');v.key('4');assert.match(s.note,/星星/);
    v.key('3');v.key('Enter');v.key('Enter');v.key('1');v.key('Escape');
    assert.equal(s.active,1);assert.equal(s.pets[1].hat,2);assert.equal(s.pets[1].food,74);
  }
});

test('芽芽远足 · 草地受碰与拾心、两次返家及夜路腾空，全程使用真实触点',()=>{
  for(const width of [1280,390]){
    const v=lib.sprig(null,width===390),s=v.state;v.resize(width);
    for(let i=0;i<=2360;i++){
      const done=v.replay(i);v.tick(1/60);
      if(i===470)assert.equal(s.draft.active,1);
      if(i===690)assert.equal(s.menu,'out');
      if(i===790)assert.equal(s.pets[0].energy,81);
      if(i===810){assert.equal(s.pets[0].energy,73);assert.ok(s.field.shield>0);}
      if(i===839)assert.deepEqual([s.field.rivals[0].hp,s.field.rivals[1].hp,s.stars],[6,12,1]);
      if(i===882){assert.equal(s.field.rivals[0].hp,0);assert.equal(s.stars,1);}
      if(i===906){assert.ok(s.field.rivals[0].banked);assert.equal(s.stars,4);}
      if(i===945)assert.ok(s.field.friend);
      if(i===968)assert.equal(s.field.rivals[1].hp,6);
      if(i===994)assert.ok(s.field.rivals[1].hp===0&&s.field.rivals[1].pal);
      if(i===1060)assert.ok(s.field.rewards.some(a=>a.pal&&a.count===1));
      if(i===1169)assert.deepEqual([s.scene,s.stars,s.lastTrip],['home',9,9]);
      if(i===1606){
        assert.ok(s.car.wheels.every(a=>!a.touch));assert.equal(s.car.stars.size,13);
        assert.equal(s.car.cans.size,1);
      }
      if(i===2100)assert.equal(s.car.end,'arrived');
      if(i===2360)assert.ok(done);
    }
    assert.deepEqual([s.scene,s.stars,s.lastTrip,s.earned,s.pets[0].hat],['home',46,37,0,1]);
    v.key('b');v.key('4');v.key('Enter');assert.equal(s.pets[0].hat,3);
  }
});

test('芽芽远足 · 松开演示油门、刹停倒车、耗尽燃油和重试不重复收星',()=>{
  const v=lib.sprig(),s=v.state;v.key('Enter');v.key('2');
  v.down({id:1,x:1175,y:667});run(v,45);v.up({id:1});
  const speed=s.car.v;run(v,8);assert.ok(s.car.v<speed);
  v.key('ArrowRight');let right=true;
  for(let i=0;i<2200&&!s.car.end;i++){
    if(right&&s.car.x>750){right=false;v.release('ArrowRight');v.key('ArrowLeft');}
    if(!right&&s.car.x<350){right=true;v.release('ArrowLeft');v.key('ArrowRight');}
    v.tick(1/60);
  }
  assert.equal(s.car.end,'empty');assert.equal(s.stars,4);
  v.key('r');v.key('ArrowRight');run(v,110);v.blur();
  assert.equal(s.stars,4);assert.ok(s.car.fuel>80);
  v.key('Escape');assert.equal(s.lastTrip,4);
});

test('芽芽远足 · 半条体力时接手再摇铃，刺栗退场时直接回家只记一次奖励',()=>{
  for(const takeOver of [false,true]){
    const v=lib.sprig(),s=v.state;
    for(let i=0;i<=839;i++){v.replay(i);v.tick(1/60);}
    v.up({id:1});v.up({id:2});
    if(takeOver)tap(v,485,667);
    run(v,39);
    assert.equal(s.field.rivals[0].hp,takeOver?0:6);
    assert.equal(s.stars,1);
    tap(v,1200,47);run(v,90);
    assert.equal(s.scene,'home');assert.equal(s.stars,takeOver?4:1);assert.equal(s.lastTrip,s.stars);
    v.key('Escape');assert.equal(s.stars,s.lastTrip);
  }
});

test('芽芽远足 · 手动按里程跳跃，后轮先接地，前悬挂压缩和回弹，减动保留轨迹',()=>{
  for(const reduced of [false,true]){
    const v=lib.sprig(null,reduced),s=v.state;
    v.resize(reduced?390:1280);v.key('Enter');v.key('2');v.key('ArrowRight');
    const c=s.car,[rear,front]=c.wheels;
    const range=[38,104,202];let solo=0,high=0,compressed=0,rebound=0;
    for(let i=0;i<850&&!c.end;i++){
      if(range.length&&c.x/20>=range[0]){range.shift();v.key(' ');v.release(' ');}
      v.tick(1/60);
      assert.ok(Math.abs(Math.hypot(front.x-rear.x,front.y-rear.y)-132)<.01);
      if(c.x<4100||c.x>4750)continue;
      if(!c.grounded)high=Math.max(high,-c.a);
      if(rear.touch&&!front.touch)solo++;
      compressed=Math.max(compressed,front.dip);
      rebound=Math.min(rebound,front.dip);
    }
    assert.ok(high>.53&&solo>=5);
    assert.ok(reduced?compressed===0&&rebound===0:compressed>7&&rebound<-1);
    assert.equal(c.end,'arrived');assert.equal(c.stars.size,37);
  }
});

test('引灯深林 · 只松一枚仍被拦住，点错、取消、撤回与反向解网',()=>{
  for(const small of [false,true]){
    const v=lib.glade(),s=v.state;v.resize(small?390:1280);
    const from=small?[146,503]:[345,647],left=small?[184,225]:[402,232],right=small?[333,269]:[625,298];
    const drag=([x,y],cancelled)=>{
      v.down({x:from[0],y:from[1],id:1});v.move({x,y,id:1});v.up({x,y,id:1},cancelled);
    };
    drag(left,true);run(v,40);
    assert.equal(s.aim,null);assert.equal(s.knots,3);
    drag(small?[243,284]:[491,320]);run(v,16);
    assert.equal(s.wisps,1);assert.equal(s.knots,3);
    run(v,19);assert.equal(s.wisps,2);
    assert.equal(s.misses,1);assert.equal(s.knots,3);assert.ok(s.impact>0);
    tap(v,...right);run(v,10);assert.equal(s.knots,3);assert.equal(s.wisps,2);
    run(v,8);assert.equal(s.inFlight,1);assert.equal(s.wisps,1);assert.equal(s.knots,3);
    run(v,50);assert.equal(s.knots,1);assert.equal(s.slack[1],1);
    tap(v,...right);run(v,40);assert.equal(s.knots,1);
    tap(v,...(small?[367,147]:[676,116]));run(v,102);
    assert.equal(s.open,false);assert.equal(s.y,424);assert.ok(s.impact>0);
    tap(v,...(small?[399,35]:[862,42]));assert.equal(s.y,674);
    drag(left);run(v,41);assert.equal(s.knots,0);assert.ok(s.collapse>0&&!s.open);
    run(v,33);assert.equal(s.open,true);
    v.key('z');assert.equal(s.knots,1);assert.equal(s.open,false);assert.equal(s.collapse,0);
    v.key('1');run(v,75);assert.equal(s.open,true);
    tap(v,...(small?[367,147]:[676,116]));run(v,240);
    assert.equal(s.zone,'树梢灯台');assert.equal(s.mode,'won');assert.equal(s.light,1);
    tap(v,v.w/2,v.h-62);assert.equal(s.mode,'play');assert.equal(s.y,674);assert.equal(s.knots,3);
  }
});

test('引灯深林 · 接手坡道，移动可中止，回放与减少动态均可点灯',()=>{
  for(const width of [390,1280])for(const reduced of [false,true]){
    const v=lib.glade(null,reduced),s=v.state;v.resize(width);
    for(let f=0;f<=654;f++){
      assert.equal(v.replay(f),f===654);v.tick(1/60);
      if(f===173)assert.equal(s.knots,2);
      if(f===300)assert.ok(s.open&&s.y===674);
      if(f===445)assert.ok(s.y<424&&s.zone==='引灯深林');
      if(f===523)assert.ok(s.zone==='树梢灯台'&&!s.light);
    }
    assert.equal(s.mode,'won');
    v.key('z');assert.equal(s.y,186);assert.equal(s.light,0);
    v.key('ArrowDown');run(v,30);v.release('ArrowDown');
    const stopped=s.y;run(v,15);assert.ok(stopped>186&&s.y===stopped);
    v.key('ArrowDown');run(v,20);v.blur();run(v,60);assert.equal(s.zone,'引灯深林');assert.equal(s.y,s.target);
    v.key('r');v.key('1');v.key('2');run(v,106);assert.ok(s.open);
    v.key(' ');run(v,237);assert.equal(s.mode,'won');
    if(reduced)assert.equal(v.tick(1/60),false);
  }
});

test('引灯深林 · 登阶时支撑脚在原地，抬脚越阶并切换树灯提示',()=>{
  for(const width of [390,1280]){
    const v=lib.glade(),s=v.state;v.resize(width);
    let support,y;
    for(let f=0;f<=508;f++){
      v.replay(f);v.tick(1/60);
      if(f===111){assert.equal(s.solved,0);assert.equal(s.inFlight,0);}
      if(f===143)assert.equal(s.solved,1);
      if(f===312)assert.equal(s.solved,2);
      if(f===492){support=s.feet[0];y=s.y;}
      if(f>=492&&f<=498){
        const foot=s.feet[0];assert.ok(foot.planted);
        assert.ok(Math.hypot(foot.x-support.x,foot.y-support.y)<.01);
      }
      if(f===496){
        assert.ok(s.feet[1].lift>10);assert.match(v.describe(),/树梢灯台，点亮上方的树灯/);
      }
      if(f===498)assert.ok(y-s.y>15);
    }
    assert.ok(s.feet[1].planted&&s.feet[1].y<support.y);
  }
});

test('熄灯入弯 · 红灯抢跑、重试、错过起跑与失焦暂停',()=>{
  for(const width of [390,1280]){
    const v=lib.grid(undefined,true),s=v.state;
    v.resize(width);
    const start=()=>tap(v,v.w/2,v.h-80);
    start();run(v,128);
    assert.equal(s.mode,'lights');assert.equal(s.lights,5);
    v.blur();const frozen=v.describe();run(v,128);
    assert.equal(v.describe(),frozen);assert.equal(s.paused,true);
    v.key('p');start();assert.equal(s.mode,'false');assert.equal(s.player.d,0);
    start();assert.equal(s.mode,'lights');assert.equal(s.lights,1);
    run(v,225);assert.equal(s.mode,'go');assert.equal(s.lights,0);
    run(v,160);assert.equal(s.mode,'dnf');assert.equal(s.reason,'错过起跑');
    v.key('r');assert.equal(s.mode,'ready');assert.equal(s.rank,14);
  }
});

test('熄灯入弯 · 宽窄屏在同一车阵换镜、入弯制动并按位置结算',()=>{
  for(const width of [390,1280]){
    const v=lib.grid(),s=v.state;v.resize(width);
    let ended=false,highestRank=20;
    for(let i=0;i<=1300&&!ended;i++){
      ended=v.replay(i);v.tick(1/60);
      if(i===204)assert.equal(s.mode,'go');
      if(i===530){assert.equal(s.mode,'race');assert.ok(s.rank<14);assert.ok(s.speed>210);}
      if(i===590)assert.equal(s.camera,1);
      if(i===671)assert.equal(s.braking,true);
      if(i===746){assert.ok(s.player.d>370&&s.player.d<400);assert.ok(s.speed>100&&s.speed<135);}
      if(i===800)assert.equal(s.camera,2);
      if(i===986)assert.equal(s.camera,0);
      assert.equal(s.rank,1+s.cars.filter(a=>a.d>s.player.d).length);
      highestRank=Math.min(highestRank,s.rank);
    }
    assert.equal(ended,true);assert.equal(s.mode,'finished');
    assert.equal(s.cars.length,20);assert.ok(s.top>266);assert.ok(s.reaction<220);
    assert.ok(s.rank<10);assert.ok(s.rank>highestRank);assert.equal(s.hits,0);
    const result=v.describe();run(v,180);assert.equal(v.describe(),result);
    v.key('Enter');assert.equal(s.mode,'lights');assert.equal(s.rank,14);assert.equal(s.top,0);
  }
});

test('熄灯入弯 · 同一高速点接手，松刹不减速会冲出赛道',()=>{
  const v=lib.grid(),s=v.state;
  for(let i=0;i<=590;i++){v.replay(i);v.tick(1/60);}
  v.up({id:1});v.up({id:2});
  const d=s.player.d;
  v.key('c');assert.equal(s.camera,2);assert.equal(s.player.d,d);
  v.key('1');assert.equal(s.camera,0);assert.equal(s.player.d,d);
  v.down({id:2,x:1175,y:648});run(v,2);assert.equal(s.braking,true);
  v.up({id:2},true);run(v,1);assert.equal(s.braking,false);
  v.blur();const position=s.player.d;run(v,90);assert.equal(s.player.d,position);
  v.key('p');run(v,260);assert.equal(s.mode,'dnf');assert.equal(s.reason,'冲出赛道');
});

test('熄灯入弯 · 弯中留出车距，冲线后环拍保留整列车的位置与名次',()=>{
  const v=lib.grid(),s=v.state;
  let lastPass=-100,passes=0,smokeBrake=false,smokeExit=false;
  for(let i=0;i<1150&&s.mode!=='finished';i++){
    const old=s.rank;
    v.replay(i);v.tick(1/60);
    if(s.player.d>=370&&s.player.d<477&&s.rank<old){
      assert.equal(old-s.rank,1);assert.ok(i-lastPass>=15);lastPass=i;passes++;
    }
    if(s.smoke.some(f=>f.player&&f.lock))smokeBrake=true;
    if(s.smoke.some(f=>f.player&&!f.lock))smokeExit=true;
    if(i<670)continue;
    for(const a of s.cars)for(const b of s.cars){
      if(a.id<b.id&&Math.abs(a.d-b.d)<4.88)assert.ok(Math.abs(a.x-b.x)>2.25);
    }
  }
  assert.equal(s.mode,'finished');assert.ok(passes>=3);
  assert.ok(smokeBrake&&smokeExit);
  const order=()=>JSON.stringify([s.rank,s.time,s.cars.map(a=>[a.id,a.x,a.d,a.v])]);
  const finish=order();assert.ok(v.tick(1/60));run(v,96);assert.equal(order(),finish);
});

test('熄灯入弯 · 同一车阵下制动距离改变冲线名次，超速侧撞会退赛',()=>{
  function drive(mark){
    const v=lib.grid(undefined,true),s=v.state;
    for(let i=0;i<=590;i++){v.replay(i);v.tick(1/60);}
    v.up({id:1});v.up({id:2});v.key('1');
    let pressed=false;
    for(let i=0;i<700&&s.mode==='race';i++){
      if(!pressed&&s.player.d>=mark){v.key('s');pressed=true;}
      if(pressed&&s.speed<=128)v.release('s');
      v.tick(1/60);assert.equal(s.smoke.length,0);
    }
    return s;
  }
  const early=drive(265),timely=drive(295),late=drive(320);
  assert.equal(early.mode,'finished');assert.equal(timely.mode,'finished');
  assert.ok(early.rank>timely.rank);assert.ok(early.time>timely.time);
  assert.equal(timely.hits,0);assert.equal(late.mode,'dnf');assert.equal(late.reason,'侧撞退赛');
});

test('熄灯入弯 · 八个标记在宽窄屏都能用同一套起跑与左右操控接手',()=>{
  const marks=vm.runInContext('prototypes.grid.marks',lib);
  const modes=['lights','go','race','race','race','race','race','finished'];
  assert.equal(marks.length,modes.length);
  for(const width of [390,1280]){
    const small=width<660;
    for(const [i,[time]] of marks.entries()){
      const v=lib.grid(undefined,small),s=v.state;
      v.resize(width);lib.jumpToMoment('grid',v,i);
      assert.equal(s.mode,modes[i],time+' '+v.describe());
      if(i===0)assert.equal(s.lights,5);
      if(i===3)assert.equal(s.camera,1);
      if(i===5)assert.equal(s.camera,2);
      if(s.mode==='finished')tap(v,small?215:965,small?706:450);
      for(let j=0;j<225&&s.mode==='lights';j++)v.tick(1/60);
      if(s.mode==='go'){tap(v,v.w/2,v.h-65);run(v,30);}
      assert.equal(s.mode,'race');assert.equal(s.braking,false);
      const origin=s.player.x;
      tap(v,small?55:73,v.h-(small?77:64));run(v,4);
      const left=s.player.x;assert.ok(left<origin,time+' 左移');
      tap(v,small?133:169,v.h-(small?77:64));run(v,4);
      assert.ok(s.player.x>left,time+' 右移');
      assert.equal(s.mode,'race');
    }
  }
});

test('熄灯入弯 · 切线擦碰后两车分离，松刹时仍可见失速',()=>{
  const v=lib.grid(),s=v.state;
  lib.jumpToMoment('grid',v,3);v.key('1');
  for(let i=0;i<80&&s.player.d<295;i++)v.tick(1/60);
  v.key('s');
  for(let i=0;i<90&&s.player.d<350;i++)v.tick(1/60);
  v.key('ArrowLeft');run(v,2);v.release('ArrowLeft');
  let before;
  for(let i=0;i<20&&!s.hits;i++){before=s.speed;v.tick(1/60);}
  assert.equal(s.hits,1);assert.ok(before-s.speed>15);
  const x=s.player.x,other=s.cars[7],adjacent=other.x,after=s.speed;
  v.release('s');run(v,16);
  assert.equal(s.mode,'race');assert.ok(s.speed<=after);
  assert.ok(s.player.x>x+.3);assert.ok(other.x<adjacent-.08);
});

test('熄灯入弯 · 三种事故停表后展示碰撞位置，抢跑和错过起跑即时重来',()=>{
  for(const [reaction,mark,reason] of [[.14,500,'冲出赛道'],[.2,500,'侧撞退赛'],[.45,350,'追尾退赛']]){
    const v=lib.grid(),s=v.state;
    tap(v,640,656);
    for(let i=0;i<200&&s.mode==='lights';i++)v.tick(1/60);
    v.tick(reaction);tap(v,640,656);
    v.down({id:1,x:640,y:456});
    for(let i=0;i<=68;i++){
      const t=i/68;
      v.move({id:1,x:640+164.3*t*t*(3-2*t),y:456});v.tick(1/60);
    }
    v.up({id:1});
    for(let i=0;i<610&&s.mode==='race';i++){
      if(s.player.d>=mark&&!s.braking)v.key('s');
      v.tick(1/60);
    }
    assert.equal(s.reason,reason);
    const frozen=JSON.stringify(s);
    run(v,28);assert.equal(v.tick(1/60),true);
    run(v,32);assert.equal(v.tick(1/60),false);
    assert.equal(JSON.stringify(s),frozen);
    tap(v,965,450);assert.equal(s.mode,'lights');
    tap(v,640,656);assert.equal(s.mode,'false');assert.equal(v.tick(1/60),false);
    tap(v,965,450);run(v,390);assert.equal(s.reason,'错过起跑');assert.equal(v.tick(1/60),false);
  }
});

test('四隅日常 · 两种布局可在入水中接管、撤回、触顶和取消拖动',()=>{
  for(const mobile of [false,true]){
    const v=lib.mosaic(),s=v.state;
    v.resize(mobile?390:1100);
    const add=mobile?[144,512]:[986,305],back=mobile?[105,512]:[930,305];
    tap(v,...add);run(v,31);
    assert.equal(s.glasses,4);assert.ok(s.level>3&&s.level<4);
    tap(v,...back);run(v,100);
    assert.equal(s.glasses,3);assert.equal(s.level,3);
    const x=mobile?77:889,start=mobile?464:235,end=mobile?373:102;
    v.down({id:1,x,y:start});v.move({id:1,x,y:end});assert.equal(s.level,8);
    v.up({id:1},true);assert.equal(s.level,3);assert.equal(s.glasses,3);
    v.down({id:1,x,y:start});v.up({id:1,x,y:end});run(v,100);
    tap(v,...add);assert.equal(s.glasses,8);assert.match(s.message,/满/);
    v.key('z');run(v,100);assert.equal(s.level,3);
    for(let i=0;i<4;i++)tap(v,...back);
    run(v,100);assert.equal(s.level,0);assert.equal(s.glasses,0);
    assert.equal(s.egg,0);assert.equal(s.open,-1);
  }
});

test('四隅日常 · 文件夹换封面、容量和锁定，放大返回保留各格状态',()=>{
  for(const mobile of [false,true]){
    const v=lib.mosaic(),s=v.state;v.resize(mobile?390:1200);
    const first=mobile?[71,719]:[120,596],add=mobile?[111,728]:[170,607];
    const second=mobile?[214,718]:[299,595],lock=mobile?[256,728]:[351,607];
    tap(v,...first);run(v,36);tap(v,...(mobile?[13,660]:[47,523]));
    assert.equal(s.files[0].at(-1),0);
    for(let n=0;n<3;n++)tap(v,...add);
    assert.equal(s.files[0].length,5);assert.match(s.message,/满/);
    v.key('z');assert.equal(s.files[0].length,4);
    tap(v,...second);run(v,36);tap(v,...(mobile?[184,642]:[261,500]));
    assert.equal(s.files[1].at(-1),7);
    tap(v,...lock);tap(v,...second);
    assert.ok(s.locked);assert.equal(s.open,-1);assert.match(s.message,/锁/);
    tap(v,...lock);tap(v,...second);assert.equal(s.open,1);
    v.key('3');assert.equal(s.focus,2);v.key('t');v.key('a');
    assert.ok(s.dark&&s.large);v.key('Escape');
    assert.equal(s.focus,-1);assert.equal(s.open,1);assert.equal(s.files[1].at(-1),7);
    assert.equal(s.glasses,3);assert.equal(s.egg,0);
  }
});

test('四隅日常 · 点阵控制、双指分区、失焦取消和翻页边界',()=>{
  const v=lib.mosaic(),s=v.state;
  tap(v,168,252);const t=s.proof;run(v,30);assert.equal(s.proof,t);
  tap(v,339,201);assert.equal(s.speed,1);tap(v,168,252);
  tap(v,144,99);tap(v,430,108);tap(v,430,260);run(v,90);
  assert.equal(s.loaves,132);assert.ok(s.temp<229&&s.steam<55);assert.ok(Math.abs(s.proof-t+1.5)<.01);
  tap(v,833,683);assert.equal(s.egg,0);
  v.down({id:1,x:912,y:519});v.move({id:1,x:771,y:515});
  v.down({id:2,x:986,y:305});v.up({id:2,x:986,y:305});
  assert.ok(s.page>1);assert.equal(s.glasses,4);v.blur();run(v,60);
  assert.equal(s.egg,0);assert.ok(Math.abs(s.page)<.001);
  v.down({id:3,x:912,y:519});v.up({id:3,x:771,y:515});
  assert.equal(s.egg,1);
  for(let n=0;n<7;n++)v.key('ArrowRight');
  run(v,60);assert.equal(s.egg,6);assert.ok(Math.abs(s.page-6)<.001);
});

test('四隅日常 · 桌面、窄屏和减少动态都走同一条手势回放',()=>{
  for(const reduced of [false,true])for(const width of [390,1210]){
    const v=lib.mosaic(null,reduced),s=v.state;v.resize(width);
    for(let f=0;f<=1454;f++){
      const end=v.replay(f);v.tick(1/60);
      assert.equal(end,f===1454);
      if(f===300)assert.deepEqual([s.loaves,Math.ceil(s.proof),s.glasses,s.open,s.egg],[134,777,6,0,5]);
      if(f===480)assert.deepEqual([s.glasses,s.files[0].length],[8,4]);
      if(f===820)assert.deepEqual([s.open,s.files[1].at(-1)],[1,7]);
      if(f===1182)assert.deepEqual([s.open,s.locked,s.files[2].at(-1)],[2,true,10]);
      if(reduced)assert.equal(s.flow,0);
    }
    assert.deepEqual([s.focus,s.glasses,s.egg,s.open,s.locked],[-1,7,1,-1,true]);
  }
});

test('四隅日常 · 锁定阻断纸张输入，叶脉和清单两种封面分别解锁还原',()=>{
  const v=lib.mosaic(),s=v.state;
  for(const id of [8,7]){
    tap(v,299,595);run(v,40);
    if(id===7){tap(v,261,500);run(v,35);}
    assert.equal(s.files[1].at(-1),id);
    tap(v,351,607);assert.ok(s.locked);assert.equal(s.open,-1);
    v.down({id:1,x:299,y:595});v.move({id:1,x:250,y:490});v.up({id:1,x:240,y:460});
    run(v,45);
    assert.ok(s.locked);assert.equal(s.open,-1);assert.match(v.describe(),/校样已锁/);
    assert.doesNotMatch(v.describe(),/印前清单|叶脉/);
    tap(v,351,607);assert.equal(s.locked,false);assert.equal(s.files[1].at(-1),id);
  }
  for(let n=0;n<4;n++)tap(v,986,305);
  run(v,100);assert.equal(s.level,7);
  tap(v,986,305);run(v,20);assert.equal(s.glasses,8);
  tap(v,986,305);assert.equal(s.glasses,8);assert.match(v.describe(),/已满/);
  tap(v,930,305);run(v,100);assert.equal(s.level,7);
  v.key('z');run(v,100);assert.equal(s.level,8);
});

test('四隅日常 · 从水线下方缓慢上拖，单指与双指翻卡都不回退杯数',()=>{
  for(const parallel of [false,true])for(const reduced of [false,true]){
    const v=lib.mosaic(null,reduced),s=v.state;v.resize(390);
    tap(v,144,512);run(v,67);
    const cup=t=>({id:1,x:77,y:464-91*t}),card=t=>({id:2,x:308-102*t,y:407});
    v.down(cup(0));if(parallel)v.down(card(0));
    let before=4;
    for(let i=1;i<=91;i++){
      v.move(cup(i/91));if(parallel)v.move(card(i/91));
      run(v,1);
      const visible=Math.round(s.level);
      assert.ok(visible>=before,'向上拖动 '+i+' 像素时从 '+before+' 回跳到 '+visible);
      assert.match(v.describe(),new RegExp('饮水 '+visible+' / 8'));
      before=visible;
    }
    v.up(cup(1));if(parallel)v.up(card(1));run(v,91);
    assert.equal(s.glasses,8);assert.equal(s.egg,parallel?1:0);
  }
});

test('四隅日常 · 点按等水柱落下再更新，双指拖满松手不再注水',()=>{
  for(const mobile of [false,true]){
    const v=lib.mosaic(),s=v.state;v.resize(mobile?390:1210);
    const add=mobile?[144,512]:[986,305],remove=mobile?[105,512]:[930,305];
    tap(v,...add);run(v,18);
    assert.equal(s.flow,1);assert.match(v.describe(),/饮水 3 \/ 8/);
    run(v,5);assert.match(v.describe(),/饮水 4 \/ 8/);
    const water=t=>({id:1,x:mobile?77:889,y:mobile?464-91*t:235-133*t});
    const card=t=>({id:2,x:mobile?308-102*t:912-140*t,y:mobile?407:519});
    v.down(water(0));v.down(card(0));
    for(let i=1;i<=30;i++){
      v.move(water(i/30));v.move(card(i/30));run(v,1);
    }
    assert.equal(s.level,8);assert.match(v.describe(),/饮水 8 \/ 8/);
    v.up(water(1));v.up(card(1));
    for(let f=0;f<=90;f++){
      assert.equal(s.glasses,8);assert.equal(s.level,8);assert.equal(s.flow,0);
      assert.match(v.describe(),/饮水 8 \/ 8/);run(v,1);
    }
    assert.equal(s.egg,1);
    tap(v,...remove);assert.equal(s.flow,-1);assert.match(v.describe(),/饮水 7 \/ 8/);
    run(v,100);assert.equal(s.level,7);
    v.key('z');run(v,100);assert.equal(s.level,8);
  }
});

test('炉边夜读 · 五个机位的实物点选、光源联动与撤销',()=>{
  for(const mobile of [false,true]){
    const v=lib.loft(null,true),s=v.state;
    v.resize(mobile?390:1280);
    const at=i=>tap(v,mobile?59+78*i:229+83*i,677);
    tap(v,...(mobile?[72,372]:[330,430]));
    assert.equal(s.lights[1],1);
    at(1);tap(v,...(mobile?[160,321]:[560,360]));
    assert.equal(s.lights[1],0);v.key('m');assert.equal(s.sound,false);
    assert.match(v.describe(),/炉火已熄/);
    tap(v,...(mobile?[327,304]:[994,338]));assert.equal(s.lights[5],1);
    at(0);assert.equal(s.lights[1],0);assert.equal(s.lights[5],1);
    v.key('z');assert.equal(s.lights[5],2);v.key('f');assert.equal(s.lights[1],2);
    at(2);tap(v,...(mobile?[222,230]:[650,210]));assert.equal(s.lights[2],1);
    at(3);tap(v,...(mobile?[268,310]:[750,300]));assert.equal(s.lights[3],1);
    tap(v,...(mobile?[373,233]:[1097,239]));assert.equal(s.lights[6],2);
    at(4);tap(v,...(mobile?[282,360]:[780,399]));assert.equal(s.lights[4],1);
    at(0);assert.deepEqual([...s.lights],[1,2,1,1,1,2,2]);
  }
});

test('炉边夜读 · 书页开定时，失焦暂停、取消、到时熄灯和重新点亮',()=>{
  for(const mobile of [false,true]){
    const v=lib.loft(),s=v.state;
    v.resize(mobile?390:1280);v.key('4');
    const page=()=>tap(v,...(mobile?[270,391]:[752,453]));
    const option=i=>tap(v,(mobile?59:745)+i*78,600);
    page();assert.equal(s.panel,true);option(3);assert.equal(s.timer,1500);
    run(v,60);v.blur();assert.equal(s.paused,true);const left=s.timer;
    run(v,60);assert.equal(s.timer,left);
    page();tap(v,mobile?116:803,600);assert.equal(s.paused,false);
    run(v,60);assert.ok(s.timer<left);
    v.key('t');tap(v,mobile?312:998,600);assert.equal(s.timer,0);
    page();option(0);assert.equal(s.timer,10);
    v.key('1');v.key('l');const lights=[...s.lights];
    run(v,598);assert.equal(s.asleep,false);
    run(v,2);assert.equal(s.asleep,true);
    assert.ok(s.lights.every(n=>n===0));assert.equal(s.sound,false);
    tap(v,v.w/2,v.h/2+38);assert.equal(s.asleep,false);
    assert.deepEqual([...s.lights],lights);assert.equal(s.sound,false);
  }
});

test('炉边夜读 · 取消拖动、越界与中途接手均不误改灯，演示只用真实操作',()=>{
  for(const mobile of [false,true]){
    const v=lib.loft(),s=v.state;v.resize(mobile?390:1280);
    const start={x:mobile?72:330,y:mobile?372:430,id:1};
    v.down(start);v.move({x:0,y:0,id:2});assert.equal(s.turn,0);
    v.move({x:-1300,y:-800,id:1});assert.ok(s.turn>0&&s.approach>0);
    v.up({id:1},true);assert.equal(s.turn,0);assert.equal(s.approach,0);
    assert.equal(s.lights[1],2);assert.equal(s.hidden,false);
    for(let i=0;i<=1524;i++){
      const end=v.replay(i);v.tick(1/60);
      assert.equal(s.sound,false);assert.equal(end,i===1524);
      if(i===360)assert.equal(s.view,1);
      if(i===600)assert.equal(s.view,2);
      if(i===827)assert.equal(s.view,3);
      if(i===1104)assert.ok(s.view===4&&s.timer>0);
      if(i===1338)assert.ok(s.view===0&&s.lights[0]===2&&s.lights[6]===2);
    }
    assert.equal(s.asleep,true);
    const u=lib.loft();u.resize(mobile?390:1280);
    for(let i=0;i<=360;i++){u.replay(i);u.tick(1/60);}
    u.up({id:1});const angle=u.state.turn;assert.ok(angle>0);
    u.down(start);u.move({...start,x:start.x+30});u.up({...start,x:start.x+30});
    assert.ok(u.state.turn<angle);assert.equal(u.state.lights[1],2);
  }
});

test('炉边夜读 · 机位回访保留距离，归位后书页和定时入口仍可用',()=>{
  for(const mobile of [false,true]){
    const v=lib.loft(null,true),s=v.state;v.resize(mobile?390:1280);
    v.key('4');
    const start={x:v.w/2,y:v.h/2,id:1};
    const end={x:start.x+69,y:start.y-126,id:1};
    v.down(start);v.move(end);v.up(end);
    const turn=s.turn,approach=s.approach;
    assert.ok(turn<0&&approach>0);
    v.key('1');v.key('4');
    assert.equal(s.turn,turn);assert.equal(s.approach,approach);
    v.key('4');assert.equal(s.turn,0);assert.equal(s.approach,0);
    tap(v,...(mobile?[270,391]:[752,453]));assert.equal(s.panel,true);
    v.key('Escape');assert.equal(s.panel,false);
    const page=v.controls().find(b=>b.id==='page');
    tap(v,page.x+page.w/2,page.y+page.h/2);assert.equal(s.panel,true);
    v.key('Enter');assert.equal(s.timer,1500);
  }
});

test('炉边夜读 · 从冻结的计时片段接手，不扣除等待时间',()=>{
  let now=73000;
  const previous=lib.performance;
  lib.performance={now:()=>now};
  try{
    for(const frame of [1104,1338]){
      const v=lib.loft(),s=v.state;
      for(let f=0;f<=frame;f++){v.replay(f);v.tick(1/60);}
      v.up({id:1});
      const left=s.timer,detach=v.attach();
      assert.ok(left>2);
      now+=3764;
      if(frame===1104)v.key('n');
      v.tick(.016);
      assert.ok(!s.asleep&&Math.abs(s.timer-(left-.016))<1e-6);
      now+=550;v.tick(.08);assert.ok(Math.abs(s.timer-(left-.566))<1e-6);
      v.key(' ');const paused=s.timer;
      now+=10000;v.tick(.08);assert.equal(s.timer,paused);
      v.key(' ');now+=80;v.tick(.08);assert.ok(Math.abs(s.timer-(paused-.08))<1e-6);
      now+=8500;v.tick(.08);assert.ok(s.asleep);detach();
    }
  }finally{
    if(previous===undefined)delete lib.performance;
    else lib.performance=previous;
  }
});

test('炉边夜读 · 稀疏拖动连续跟手，反向、松手与取消都不误触炉火',()=>{
  for(const mobile of [false,true]){
    const v=lib.loft(),s=v.state;
    const detach=v.attach();
    v.resize(mobile?390:1280);
    const start={x:mobile?72:330,y:mobile?372:430,id:1};
    const far={...start,y:start.y-130};
    v.down(start);run(v,9);v.move(far);v.tick(1/60);
    const first=s.approach;
    assert.ok(first>0&&first<.42);
    v.tick(1/60);assert.ok(s.approach>first);
    const before=s.approach;
    v.move(start);v.tick(1/60);assert.ok(s.approach<before);
    v.up(start);run(v,15);assert.equal(s.approach,0);
    assert.equal(s.lights[1],2);assert.equal(s.hidden,false);
    v.down(start);v.move(far);v.tick(1/60);v.up(far,true);
    run(v,15);assert.equal(s.approach,0);
    v.down(far);v.up(start);run(v,15);assert.ok(s.approach<0);
    assert.equal(s.lights[1],2);detach();
  }
});

test('炉边夜读 · 首次环视、归位提示只显示一次且不覆盖当前操作反馈',()=>{
  for(const mobile of [false,true]){
    const v=lib.loft(null,true),detach=v.attach();
    v.resize(mobile?390:1280);
    assert.match(v.describe(),/拖动环视.*点灯调光/);
    const drag=()=>{
      const a={x:v.w/2,y:v.h*.62,id:1},b={...a,y:a.y-91};
      v.down(a);v.move(b);v.up(b);
    };
    drag();assert.match(v.describe(),/再点「客厅」归位/);
    v.key('l');assert.match(v.describe(),/吊灯 · 亮/);
    v.key('1');assert.equal(v.state.approach,0);
    drag();assert.doesNotMatch(v.describe(),/再点|归位/);
    v.key('4');assert.ok(v.controls().find(b=>b.id==='page'));
    detach();
  }
});

test('落地前一刻，同一按键先缓存再起跳，过早会在触地前失效',()=>{
  const v=lib.leap(),s=v.state;
  v.key('1');run(v,43);
  assert.equal(s.pressedAt,null);
  run(v,1);
  assert.equal(s.pressedAt,220);
  assert.equal(s.lanes[0].status,'miss');
  assert.equal(s.lanes[1].status,'queued');
  assert.equal(s.lanes[0].height,s.lanes[1].height);
  run(v,27);assert.equal(s.lanes[1].jumpAt,null);
  run(v,1);assert.equal(s.lanes[1].jumpAt,300);
  assert.equal(s.lanes[1].starAt,null);
  run(v,150);assert.equal(s.mode,'done');
  assert.equal(s.lanes[0].starAt,null);
  assert.ok(s.lanes[1].starAt>300);
  assert.equal(s.lanes[1].height,0);
  v.key('2');run(v,29);
  assert.equal(s.lanes[1].status,'queued');
  run(v,29);assert.equal(s.landed,false);
  assert.equal(s.lanes[1].status,'expired');
  run(v,160);assert.ok(s.lanes.every(l=>l.jumpAt===null&&l.starAt===null));
  v.key('0');run(v,72);
  assert.ok(s.lanes.every(l=>l.jumpAt===300));
  run(v,60);assert.ok(s.lanes.every(l=>l.starAt!==null));
});

test('落地前一刻，实测 100 ms 含端点，101 ms 已过期，慢放和原速判定一致',()=>{
  for(const slow of [true,false]){
    const v=lib.leap(),s=v.state;
    if(!slow)v.key('s');
    v.key(' ');v.tick(slow?.6:.2);v.key(' ');
    assert.equal(s.measured,100);assert.equal(s.error,20);
    v.tick(slow?.6:.1);
    assert.equal(s.time,300);assert.equal(s.lanes[1].jumpAt,300);
    v.key('ArrowRight',false,{shiftKey:true});v.tick(slow?1.2:.3);
    assert.equal(s.measured,101);
    assert.equal(s.lanes[1].status,'expired');assert.equal(s.lanes[1].jumpAt,null);
    v.key('ArrowUp',false,{shiftKey:true});v.tick(slow?1.2:.3);
    assert.equal(s.lanes[1].jumpAt,300);
    assert.equal(s.lastInput.lead,100);
  }
});

test('落地前一刻，宽窄触控下拖动不篡改上轮，松开复用实测值，取消退回',()=>{
  for(const width of [1280,390]){
    const v=lib.leap(),s=v.state;v.resize(width);
    const y=width<660?675:691;
    const point=n=>({id:1,x:104+(v.w-212)*n/200,y});
    tap(v,100,750);run(v,36);tap(v,100,750);run(v,180);
    const input=s.lastInput;
    assert.equal(input.lead,100);assert.equal(input.target,80);
    assert.ok(input.lanes[1].starAt!==null);
    v.down(point(100));v.move(point(60));run(v,60);
    assert.equal(v.draft.value,60);
    assert.equal(s.buffer,100);assert.equal(s.lanes[1].buffer,100);
    assert.equal(s.lanes[1].status,'jump');
    v.up(point(60),true);
    assert.equal(s.buffer,100);assert.equal(s.mode,'done');
    v.down(point(100));v.move(point(60));v.up(point(60));run(v,220);
    assert.equal(s.measured,100);assert.equal(s.lanes[1].status,'expired');
    assert.equal(s.lastInput,input);assert.equal(input.lanes[1].status,'jump');
    tap(v,point(100).x,y);run(v,220);
    assert.equal(s.measured,100);assert.equal(s.lanes[1].jumpAt,300);
  }
});

test('落地前一刻，连续按住不会新增跳跃，失焦可恢复，晚跳可错过星',()=>{
  const v=lib.leap(),s=v.state;
  v.down({id:1,x:100,y:300});run(v,36);
  v.down({id:2,x:100,y:300});v.key(' ',true);
  assert.equal(s.pressedAt,null);
  v.up({id:1});v.blur();run(v,90);
  assert.equal(s.paused,true);assert.equal(s.time,200);
  v.key(' ');v.key(' ');run(v,60);v.key(' ',true);
  assert.equal(s.pressedAt,200);assert.equal(s.lanes[1].jumpAt,300);
  v.key('r');v.key(' ');run(v,180);
  assert.ok(s.lanes.every(l=>l.status==='skipped'));
  v.key(' ');v.tick(2.06);v.key(' ');run(v,120);
  assert.ok(s.measured<-150);
  assert.ok(s.lanes.every(l=>l.jumpAt>300&&l.starAt===null));
});

test('回潮引路 · 闸门阻挡、取消、点轮、失焦停步和撤回',()=>{
  for(const width of [1280,390]){
    const v=lib.reach(),s=v.state;v.resize(width);
    const [x,y]=v.project(414,-84),p={x,y,id:8};
    v.down(p);v.up(p,true);run(v,90);
    assert.equal(s.x,200);assert.equal(s.stage,0);
    v.key('d');run(v,300);v.release('d');
    assert.equal(s.x,1104);assert.match(s.cue,/水闸/);
    v.key('z');tap(v,x,y);run(v,176);
    assert.equal(s.stage,1);assert.equal(s.lift,1);
    v.key('ArrowRight');run(v,60);v.blur();
    const before=s.x;run(v,42);assert.equal(s.x,before);
    v.key('z');v.key('z');run(v,5);
    assert.equal(s.stage,0);assert.equal(s.lift,0);
  }
});
test('回潮引路 · 真实输入折返、放桥、跳跃、点灯和重新出发',()=>{
  for(const width of [1280,390])for(const reduced of [false,true]){
    const v=lib.reach(undefined,reduced),s=v.state;v.resize(width);
    for(let i=0;i<=1725;i++){
      const end=v.replay(i);v.tick(1/60);
      if(i===560){assert.equal(s.stage,1);assert.ok(s.near);}
      if(i===654){assert.equal(s.stage,2);assert.equal(s.face,-1);assert.equal(s.bridge,0);}
      if(i===735)assert.ok(s.near);
      if(i===1080){assert.equal(s.stage,3);assert.equal(s.bridge,1);}
      if(i===1235){assert.equal(s.checkpoint,3170);assert.ok(!s.grounded&&s.y< -70);}
      if(i===1280)assert.ok(s.grounded&&s.x>3620);
      assert.equal(end,i===1725);
    }
    assert.equal(s.mode,'won');assert.equal(s.falls,0);
    tap(v,...v.controls().find(b=>b[0]==='use').slice(1));
    assert.equal(s.mode,'play');assert.equal(s.x,200);assert.equal(s.stage,0);
  }
});
test('回潮引路 · 中断演示后独立接手，错过起跳会落水并回到桥头',()=>{
  const v=lib.reach(),s=v.state;
  for(let i=0;i<=1215;i++){v.replay(i);v.tick(1/60);}
  v.up({id:1});v.up({id:2});run(v,34);
  assert.ok(Number.isFinite(s.x)&&s.x<3510&&s.grounded);
  v.key('ArrowRight');run(v,48);v.release('ArrowRight');
  assert.equal(s.mode,'splash');run(v,60);
  assert.equal(s.stage,3);assert.equal(s.falls,1);assert.equal(s.x,3170);
  v.key('ArrowRight');run(v,75);v.release('ArrowRight');run(v,20);
  v.key(' ');run(v,70);
  assert.ok(s.x>3620&&s.grounded);v.key('r');assert.equal(s.x,3170);
});
test('回潮引路 · 放桥首帧松开方向，两端都可见，拉远后点桥面准确停步',()=>{
  for(const width of [1280,390])for(const reduced of [false,true]){
    const v=lib.reach(undefined,reduced),s=v.state;v.resize(width);
    for(let i=0;i<1100&&!s.bridge;i++){v.replay(i);v.tick(1/60);}
    assert.ok(s.bridge>0&&s.bridge<.1);
    v.up({id:1});
    for(let i=0;i<55;i++){
      for(const x of [s.x,2650,2930]){
        const [u,y]=v.project(x);
        assert.ok(u>10&&u<v.w-10&&y>20&&y<v.h-100);
      }
      v.tick(1/60);
    }
    assert.equal(s.bridge,1);assert.equal(s.vx,0);
    tap(v,...v.project(2800));run(v,155);assert.equal(s.x,2800);
  }
});
test('回潮引路 · 越过对岸边沿仍在空中，踩实后换目标，漏跳时渐进入水',()=>{
  for(const width of [390,1280]){
    const v=lib.reach(),s=v.state;v.resize(width);
    for(let i=0;i<=1215;i++){v.replay(i);v.tick(1/60);}
    v.up({id:1});run(v,30);v.key('ArrowRight');
    for(let i=0;i<90&&s.mode==='play';i++)v.tick(1/60);
    assert.equal(s.mode,'splash');
    const water=s.y;
    run(v,6);assert.ok(s.y>water+25&&s.y<water+75);
    run(v,12);assert.ok(s.y>water+85);run(v,40);
    assert.equal(s.x,3170);assert.equal(s.falls,1);
    v.key('ArrowRight');run(v,75);v.key(' ');
    let aboveShore=0;
    for(let i=0;i<65;i++){
      v.tick(1/60);
      if(s.x<3620)continue;
      if(s.grounded){assert.match(s.cue,/点亮岸边潮灯/);break;}
      assert.match(s.cue,/跃过断口/);aboveShore++;
    }
    assert.ok(aboveShore>0&&s.grounded);
  }
});

test('回潮引路 · 双拱接手后点树下，窄屏起跳前提前看清两岸',()=>{
  for(const width of [1280,390])for(const reduced of [false,true]){
    const v=lib.reach(undefined,reduced),s=v.state;v.resize(width);
    for(let i=0;i<=1110;i++){v.replay(i);v.tick(1/60);}
    v.up({id:1});v.up({id:2});
    const span=()=>v.project(3620)[0]-v.project(3510)[0];
    const wide=span();
    if(width===1280){
      assert.ok(v.project(3050)[0]>0&&v.project(3920)[0]<v.w);
    }
    tap(v,...v.project(3170));run(v,90);
    assert.equal(s.x,3170);assert.equal(s.checkpoint,3170);
    assert.ok(v.project(s.x)[0]>25&&v.project(3620)[0]<v.w-20);
    v.key('d');run(v,75);v.release('d');run(v,16);
    assert.ok(s.x>3444&&s.x<3510&&s.grounded);
    if(reduced)assert.ok(Math.abs(span()-wide)<.01);
    else assert.ok(span()>wide*1.2);
  }
});
test('回潮引路 · 踏空不能报成跳跃，桥头复位后可点地靠边再跳',()=>{
  for(const width of [1280,390])for(const reduced of [false,true]){
    const v=lib.reach(undefined,reduced),s=v.state;v.resize(width);
    for(let i=0;i<=1215;i++){v.replay(i);v.tick(1/60);}
    v.up({id:1});v.key('ArrowRight');
    let misses=0;
    for(let i=0;i<80&&s.mode==='play';i++){
      v.tick(1/60);
      assert.doesNotMatch(s.cue,/跃过断口/);
      if(!s.grounded&&s.mode==='play'){assert.match(s.cue,/踏空/);misses++;}
    }
    assert.ok(misses>0);assert.equal(s.falls,1);
    v.release('ArrowRight');run(v,99);assert.equal(s.x,3170);
    if(width===1280)tap(v,607,388);else tap(v,290,425);
    run(v,140);assert.ok(s.x>3444&&s.x<3510);
    v.key(' ');run(v,14);assert.match(s.cue,/跃过断口/);
    run(v,70);assert.ok(s.grounded&&s.x>3620);assert.equal(s.falls,1);
  }
});

test('回潮引路 · 先存档，约一秒前预警，走到安全起跳区才亮跳键',()=>{
  for(const width of [1280,390]){
    const v=lib.reach(),s=v.state;v.resize(width);
    let saved,warning,launch,miss;
    for(let i=0;i<1300;i++){
      v.replay(i);v.tick(1/60);
      if(i<1110)continue;
      if(s.cue==='桥头已存')saved??=i;
      if(s.cue.includes('前方断口')){
        warning??=i;assert.equal(s.canLeap,false);
      }
      if(s.cue==='现在起跳'){
        launch??=i;assert.ok(s.canLeap&&s.x>=3444&&s.x<=3516);
      }
      if(i===1215){
        v.up({id:1});v.key('ArrowRight');
        for(let j=1;j<=45;j++){
          v.tick(1/60);
          if(!s.grounded){miss=i+j;break;}
        }
        break;
      }
    }
    assert.ok(saved<warning&&warning<launch&&launch<miss);
    assert.ok((miss-warning)/60>=.95&&(miss-warning)/60<1.2);
    assert.equal(s.cue,'脚下踏空');
  }
});
test('回潮引路 · 触屏按住右，等起跳提示后再按第二指可过断口',()=>{
  for(const reduced of [false,true])for(const dt of [1/60,1/30,.08]){
    const v=lib.reach(undefined,reduced),s=v.state;v.resize(390);
    for(let i=0;i<=1110;i++){v.replay(i);v.tick(1/60);}
    v.up({id:1});v.down({x:138,y:718,id:1});
    for(let i=0;i<3/dt&&s.cue!=='现在起跳';i++)v.tick(dt);
    assert.equal(s.cue,'现在起跳');
    // Include up to one UI poll plus the second finger's 50 ms delay.
    for(let elapsed=0;elapsed<.095;elapsed+=dt)v.tick(dt);
    assert.ok(s.canLeap);
    v.down({x:365,y:715,id:2});
    for(let elapsed=0;elapsed<.92;elapsed+=dt)v.tick(dt);
    v.up({id:1});v.up({id:2});
    assert.ok(s.grounded&&s.x>3620);assert.equal(s.falls,0);
    assert.match(s.cue,/点亮岸边潮灯/);
  }
});


test('唱片从半张可见的来源展开，取消下拉、选曲和返回均保持原滚动位置',()=>{
  for(const width of [1280,390]){
    const v=lib.album(),s=v.state;
    v.resize(width);
    const p=(x,y)=>({id:1,x,y});
    v.down(p(120,414));v.move(p(120,324));v.up(p(120,324));
    assert.equal(s.scroll,90);
    tap(v,289,150);run(v,30);
    assert.equal(s.album,1);assert.equal(s.mode,'detail');
    v.down(p(180,240));v.move(p(180,325));
    assert.equal(s.mode,'drag');assert.ok(s.dy>80);
    v.up(p(180,325));run(v,25);
    assert.equal(s.mode,'detail');assert.equal(s.dy,0);
    const compact=width<660;
    tap(v,109,compact?363:386);tap(v,264,compact?363:386);
    tap(v,145,compact?492:522);
    assert.deepEqual([...s.favorites],[1]);assert.deepEqual([...s.queue],[1]);
    assert.equal(s.current,1);assert.equal(s.track,1);
    v.down(p(185,221));v.move(p(185,432));v.up(p(185,432));run(v,25);
    assert.equal(s.mode,'grid');assert.equal(s.focus,1);assert.equal(s.scroll,90);
    assert.equal(s.current,1);assert.equal(s.track,1);
  }
});
test('唱片先滚详情再返回，中断开合能反向接手，切换尺寸和底栏不改变来源',()=>{
  const v=lib.album(),s=v.state,p=y=>({x:150,y,id:1});
  tap(v,100,190);run(v,4);
  assert.ok(s.open>0&&s.open<1);
  v.key('Escape');run(v,3);
  const position=s.open;
  tap(v,105,192);
  assert.equal(s.open,position);run(v,25);assert.equal(s.mode,'detail');
  v.down(p(550));v.move(p(461));v.up(p(461));
  assert.equal(s.offsets[0],89);
  v.down(p(225));v.move(p(287));assert.equal(s.offsets[0],27);
  assert.equal(s.mode,'detail');v.move(p(315));assert.equal(s.mode,'drag');
  v.up(p(315),true);run(v,26);
  assert.equal(s.mode,'detail');assert.equal(s.dy,0);
  v.down(p(220));v.move(p(452));v.move(p(235));v.up(p(235));run(v,26);
  assert.equal(s.mode,'detail');
  v.down(p(200));v.move(p(446));v.blur();run(v,26);
  assert.equal(s.mode,'detail');
  tap(v,341,751);assert.equal(s.track,1);assert.equal(s.current,2);
  v.resize(390);tap(v,29,46);run(v,30);
  assert.equal(s.mode,'grid');assert.equal(s.focus,0);
  tap(v,286,180);run(v,26);
  assert.equal(s.album,1);assert.equal(s.offsets[1],0);
  assert.deepEqual([...s.recent],[1,0]);
});
test('唱片搜索、收藏与队列各自可回退，减少动态时无需等待过渡',()=>{
  const v=lib.album(undefined,true),s=v.state;
  v.key('/');for(const ch of 'iris')v.key(ch);
  assert.deepEqual([...s.items],[5]);v.key('Enter');
  assert.equal(s.album,5);assert.equal(s.mode,'detail');
  v.key('f');v.key('q');v.key('7');
  assert.equal(s.track,6);assert.equal(s.current,5);
  tap(v,125,806);assert.equal(s.tab,1);
  assert.deepEqual([...s.items],[5]);
  tap(v,100,180);v.key('f');v.key('Escape');
  assert.equal(s.items.length,0);
  tap(v,195,806);assert.deepEqual([...s.items],[5]);
  tap(v,53,806);v.key('1');v.key('q');v.key('ArrowRight');
  assert.equal(s.current,0);assert.equal(s.track,0);
  v.key('Escape');assert.equal(s.mode,'grid');
  tap(v,348,806);assert.equal(s.query,'iris');
  assert.deepEqual([...s.items],[5]);
});
test('唱片演示依次经过六个不同槽位，返回原网格，双端结果一致',()=>{
  for(const width of [1280,390]){
    const v=lib.album(),s=v.state,seen=[];
    v.resize(width);
    for(let i=0;i<800;i++){
      const end=v.replay(i);v.tick(1/60);
      if([64,187,361,500,620,740].includes(i)){
        assert.equal(s.mode,'detail');seen.push(s.album);
      }
      if(i===799)assert.equal(end,true);
    }
    assert.deepEqual(seen,[0,1,2,3,4,5]);
    assert.equal(s.mode,'grid');assert.equal(s.scroll,0);
    assert.deepEqual([...s.recent],[5,4,3,2,1,0]);
  }
});

test('唱片长拖后每帧向原位靠近，横向拖动不裁掉封面，松手不跳帧',()=>{
  const v=lib.album(),p=(x,y)=>({id:1,x,y});
  for(const [x,y,from,to,goal] of [
    [102,185,p(201,170),p(183,404),[14,110]],
    [290,199,p(201,170),p(183,404),[202,110]],
    [267,317,p(56,300),p(270,321),[202,200]]
  ]){
    if(y===317){
      v.down(p(254,625));v.move(p(254,265));v.up(p(254,265));
    }
    tap(v,x,y);run(v,30);
    v.down(from);
    for(let i=1;i<=30;i++){
      v.move(p(from.x+(to.x-from.x)*i/30,from.y+(to.y-from.y)*i/30));
      run(v,1);assert.ok(v.cover.x>=0&&v.cover.x+v.cover.size<=v.w);
    }
    run(v,6);let prior=v.cover;v.up(to);
    assert.deepEqual(v.cover,prior);
    for(let i=0;i<24&&v.cover;i++){
      run(v,1);const next=v.cover;
      if(!next)break;
      assert.ok(Math.abs(next.x-goal[0])<=Math.abs(prior.x-goal[0])+1e-6);
      assert.ok(Math.abs(next.y-goal[1])<=Math.abs(prior.y-goal[1])+1e-6);
      assert.ok(next.x>=0&&next.x+next.size<=v.w);
      prior=next;
    }
    assert.ok(Math.hypot(prior.x-goal[0],prior.y-goal[1])<.2);
    assert.equal(v.state.mode,'grid');
  }
});
test('唱片曲目标记与整张收藏独立，搜索结果指出命中的曲目，署名副行可选',()=>{
  const v=lib.album(),s=v.state;
  tap(v,290,198);run(v,25);tap(v,109,386);tap(v,290,752);
  assert.deepEqual([...s.favorites],[1]);assert.deepEqual([...s.bookmarks[2]],[0]);
  tap(v,150,654);assert.equal(s.current,1);assert.equal(s.track,3);
  tap(v,125,805);run(v,25);assert.deepEqual([...s.items],[1,2]);
  v.key('/');for(const ch of 'blue')v.key(ch);
  assert.deepEqual([...s.items],[2,3,8,11]);
  assert.deepEqual(Array.from(s.items,id=>s.matches[id]),[1,2,1,4]);
  tap(v,283,425);run(v,25);
  assert.equal(s.album,11);
  v.key('Escape');run(v,25);assert.equal(s.query,'blue');
  tap(v,360,127);for(const ch of 'north window')v.key(ch);
  v.key('Enter');run(v,25);assert.equal(s.album,11);assert.ok(s.offsets[11]>0);
});

test('方格小账从空本手建顾客，按分记账，超收和取消不入账，最近一笔可确认撤销，重开恢复',()=>{
  const data=new Map(),store={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  const v=lib.ledger(store),s=v.state,type=t=>{for(const k of t)v.key(k);};
  v.key('Enter');assert.ok(s.error);assert.equal(data.size,0);
  type('书林');v.key('Enter');assert.equal(s.page,'list');
  tap(v,720,330);type('阿禾');v.key('Enter');
  assert.equal(s.page,'detail');assert.equal(s.balance,0);
  tap(v,848,294);assert.equal(s.modal,'');
  tap(v,620,291);type('32.41');v.key('Tab');type('开学文具');
  const press={id:1,x:730,y:501};
  v.down(press);v.up(press,true);assert.equal(s.total,0);
  tap(v,730,501);v.key('Enter',true);assert.equal(s.total,3241);
  tap(v,848,294);type('32.42');assert.match(s.error,/32\.41/);
  v.key('Tab');type('留作练习');v.key('Enter');
  assert.match(s.error,/32\.41/);assert.equal(s.amount,'32.42');assert.equal(s.note,'留作练习');
  assert.equal(s.people[0].entries.length,1);assert.equal(lib.ledger(store).state.total,3241);
  v.key('Escape');assert.equal(s.modal,'');assert.equal(s.balance,3241);
  v.key('p');type('4.239');v.key('Enter');assert.ok(s.error);
  v.key('a',false,{ctrlKey:true});type('4.23');v.key('Enter');
  assert.equal(s.total,2818);assert.equal(s.people[0].entries.length,2);
  const reopened=lib.ledger(store);tap(reopened,720,396);
  assert.equal(reopened.state.balance,2818);
  assert.equal(reopened.state.people[0].entries[0].note,'开学文具');
  tap(reopened,660,513);assert.equal(reopened.state.entry,1);
  tap(reopened,720,513);assert.equal(reopened.state.modal,'undo');
  tap(reopened,856,446);assert.equal(reopened.state.total,3241);
  reopened.key('p');for(const k of '32.41')reopened.key(k);
  reopened.key('Enter');assert.equal(lib.ledger(store).state.total,0);
});

test('方格小账宽窄三种布局均可从演示接手，名单能滚动、筛选并保留阅读位置',()=>{
  for(const width of [390,760,1280]){
    const v=lib.ledger(null,width===390),s=v.state;v.resize(width);
    for(let f=0;f<=1170;f++){
      v.replay(f);v.tick(1/60);
      if(f===247)assert.equal(s.total,152000);
      if(f===476){assert.equal(s.amount,'85');assert.equal(s.note,'水彩颜料');assert.equal(s.balance,62000);}
      if(f===643||f===707){assert.match(s.error,/705\.00/);assert.equal(s.total,160500);}
      if(f===765){assert.equal(s.error,'');assert.equal(s.amount,'200');assert.equal(s.total,160500);}
      if(f===850){assert.equal(s.balance,50500);assert.equal(s.people[0].entries.at(-1).delta,-20000);}
      if(f===971)assert.equal(s.slip,true);
    }
    assert.equal(s.page,'list');assert.equal(s.mode,'sample');assert.equal(s.total,140500);
    const x=v.w/2;
    v.key('End');assert.equal(s.listScroll,0);
    tap(v,x,v.h-151);assert.equal(s.selected,3);assert.equal(s.balance,22000);
    v.key('Escape');tap(v,x,v.h-44);v.key('晓');v.key('青');v.key('Enter');v.key('Escape');
    assert.equal(s.people.length,5);
    v.down({x,y:600,id:1});v.move({x,y:450,id:1});v.up({x,y:450,id:1});
    const pos=s.listScroll;assert.ok(pos>0);assert.equal(s.page,'list');
    tap(v,x,v.h-151);assert.equal(s.selected,4);assert.equal(s.balance,0);
    v.key('Escape');assert.equal(s.listScroll,pos);
    tap(v,x,302);v.key('周');v.key('Enter');
    assert.equal(s.balance,35000);assert.equal(s.total,140500);
    v.key('Escape');assert.equal(s.query,'周');v.key('Escape');assert.equal(s.query,'');
  }
});

test('方格小账隔离临时演示、坏存档和存储失败，练习仍可继续',()=>{
  let writes=0;
  for(const store of [
    {getItem(){throw Error();},setItem(){writes++;}},
    {getItem:()=>JSON.stringify({shop:'旧账',people:[{name:'甲',entries:[{delta:-1,note:'',at:10}]}]}),setItem(){writes++;}},
    {getItem:()=>null,setItem(){throw Error();}}
  ]){
    const v=lib.ledger(store);v.key('家');v.key('Enter');
    assert.equal(v.state.mode,'memory');assert.match(v.describe(),/未保存/);
    tap(v,730,400);assert.equal(v.state.total,152000);
    const temp=lib.ledger(null);assert.equal(temp.state.total,0);assert.equal(temp.state.mode,'sample');
  }
  assert.equal(writes,0);
});

test('雪夜铃屋 · 双尺寸转动发条，敲铃只点亮一次，背面不能盲点，静音可通关',()=>{
  for(const width of [1280,390]){
    const v=lib.bell();v.resize(width);
    const s=v.state,narrow=width<660;
    const slide=(x,X,y)=>{
      v.down({x,y,id:6});
      v.move({x:X,y,id:6});run(v,7);v.up({x:X,y,id:6});
    };
    const [x,y]=v.control().key;
    v.down({x,y,id:1});v.up({x,y,id:1},true);
    assert.equal(s.teeth,0);
    slide(x,x+(narrow?103:153),y);run(v,110);
    assert.equal(s.mode,'seek');assert.equal(s.view,1);
    tap(v,...v.control().bells[0]);run(v,20);tap(v,...v.control().bells[0]);
    assert.equal(s.rung,1);assert.equal(s.strikes,2);
    tap(v,...v.control().sound);
    assert.equal(s.muted,true);
    slide(narrow?307:870,narrow?115:404,302);
    tap(v,...v.control().bells[0]);assert.equal(s.strikes,2);
    tap(v,...v.control().bells[1]);assert.equal(s.rung,3);
    slide(narrow?50:240,narrow?369:1014,302);
    tap(v,...v.control().bells[2]);assert.equal(s.rung,7);
    assert.equal(s.mode,'won');run(v,175);assert.equal(s.view,2);
    run(v,460);assert.equal(s.view,0);assert.equal(s.power,0);
    tap(v,...v.control().reset);run(v,60);
    assert.equal(s.mode,'wind');assert.equal(s.rung,0);assert.equal(s.muted,true);
  }
});

test('雪夜铃屋 · 短上弦自然停下，长上弦耗尽后保留已点亮的铃，可从原方向续弦',()=>{
  const v=lib.bell(null,true),s=v.state;
  const phase=s.flight;
  v.key('Enter');v.key('Enter',true);assert.equal(s.teeth,1);
  run(v,901);assert.equal(s.teeth,0);assert.ok(s.flight<phase);
  const rest=s.flight;run(v,100);assert.equal(s.flight,rest);
  for(let n=0;n<3;n++)v.key('Enter');
  run(v,44);v.key('Enter');assert.equal(s.rung,1);
  for(let j=0;j<5;j++)v.key('ArrowRight');
  const angle=s.turn;
  v.blur();run(v,2701);assert.equal(s.mode,'wind');
  assert.equal(s.rung,1);assert.equal(s.power,0);assert.equal(s.turn,angle);
  for(let n=0;n<3;n++)v.key('Enter');
  run(v,60);v.key('Enter');assert.equal(s.rung,3);
  assert.equal(s.audio,'ready');v.key('r');assert.equal(s.rung,0);
});

test('雪夜铃屋 · 回放使用相同输入，关键机位可接手，未挂接音频也能完成',()=>{
  for(const width of [390,1280])for(const reduced of [false,true]){
    const v=lib.bell(null,reduced);v.resize(width);
    for(let i=0;i<=3330;i++){
      const end=v.replay(i);v.tick(1/60);
      if(i===744)assert.equal(v.state.rung,1);
      if(i===1272)assert.equal(v.state.rung,3);
      if(i===1680)assert.equal(v.state.view,3);
      if(i===2328)assert.equal(v.state.view,1);
      if(i===2748)assert.equal(v.state.view,2);
      if(i===3228){assert.equal(v.state.view,0);assert.equal(v.state.mode,'won');}
      if(i===3330)assert.equal(end,true);
    }
    assert.equal(v.state.audio,'ready');assert.equal(v.state.strikes,3);
    v.key('Enter');assert.equal(v.state.mode,'wind');
  }
});

test('雪夜铃屋 · 单指拖满三格，第二指不接管，取消和失焦均退回原弦位',()=>{
  for(const width of [390,1280]){
    const v=lib.bell();v.resize(width);
    const s=v.state;
    for(const cancel of [true,false]){
      const [x,y]=v.control().key,from={x,y,id:7},end={x:x+(width<660?103:153),y,id:7};
      const {teeth,power}=s;
      assert.equal(v.down(from),true);
      assert.equal(v.down({...from,id:8}),false);
      assert.equal(v.move({...end,id:8}),false);
      assert.equal(v.up({...end,id:8}),false);
      assert.equal(s.teeth,teeth);
      v.move(end);assert.equal(s.teeth,3);assert.equal(s.mode,'wind');
      if(cancel)v.up(end,true);else v.blur();
      assert.equal(s.teeth,teeth);assert.equal(s.power,power);assert.equal(s.mode,'wind');
      tap(v,...v.control().key);assert.equal(s.teeth,teeth+1);
    }
  }
});

test('雪夜铃屋 · 提示两条找铃路径，保留最后一枚的名字，仰看树顶时能直接重玩',()=>{
  for(const width of [390,1280]){
    const v=lib.bell();v.resize(width);
    tap(v,...v.control().sound);
    for(let i=0;i<=2748;i++){
      v.replay(i);v.tick(1/60);
      if(i===850)assert.match(v.describe(),/左滑找木屋.*右滑找雪人/);
      if(i===2396){
        assert.equal(v.state.rung,7);
        assert.match(v.describe(),/雪人的铃响了.*三铃点亮/);
      }
    }
    assert.equal(v.state.view,2);assert.match(v.describe(),/再玩一次/);
    const [x,y]=v.control().reset;
    assert.equal(x,134);assert.equal(y,width<660?43:677);
    tap(v,x,y);run(v,120);
    assert.equal(v.state.mode,'wind');assert.equal(v.state.view,0);
    assert.equal(v.state.muted,true);assert.equal(v.state.rung,0);
  }
});

test('赤砂守望的双卡独立命中，空地、取消、余额不足都不扣款，回收按已投入结算',()=>{
  const v=lib.dune(),s=v.state;
  tap(v,391,352);tap(v,90,630);
  assert.equal(s.selected,-1);assert.equal(s.gold,175);
  tap(v,391,352);
  v.down({x:332,y:447,id:1});v.up({x:332,y:447,id:1},true);
  assert.equal(s.gold,175);
  tap(v,332,447);tap(v,391,352);tap(v,332,447);
  assert.equal(s.pads[1].level,2);assert.equal(s.gold,15);
  tap(v,391,352);tap(v,332,447);
  assert.equal(s.gold,15);assert.equal(s.pads[1].level,2);assert.match(s.note,/还差/);
  tap(v,450,447);assert.equal(s.gold,127);assert.equal(s.pads[1].level,0);
  tap(v,534,293);tap(v,593,175);assert.equal(s.gold,27);assert.equal(s.pads[2].type,1);
});

test('赤砂守望空防先逐只漏怪，失守重开会清空战场，孤塔也会败',()=>{
  const v=lib.dune(),s=v.state;
  run(v,1329);assert.equal(s.hp,6);
  run(v,1);assert.equal(s.hp,5);assert.equal(s.leaked,1);
  run(v,230);assert.equal(s.mode,'lost');assert.equal(s.leaked,6);assert.equal(s.stars,0);
  tap(v,640,472);
  assert.equal(s.hp,6);assert.equal(s.gold,175);assert.equal(s.foes.length+s.shots.length,0);
  tap(v,391,352);tap(v,332,447);run(v,1800);
  assert.equal(s.mode,'lost');assert.ok(s.killed>0);
});

test('赤砂守望拖出光羽可取消，释放后实际命中，暂停和失焦冻结战场与冷却',()=>{
  const v=lib.dune(),s=v.state;v.resize(390);
  tap(v,237,38);run(v,100);
  const a={id:1,x:358,y:766},b={id:1,x:230,y:211};
  v.down(a);v.move(b);v.up(b,true);
  assert.equal(s.aim,null);assert.equal(s.cooldown,0);
  v.down(a);v.move(b);v.up(b);run(v,24);
  assert.ok(s.killed>=1);assert.equal(s.casts,1);assert.ok(s.cooldown>9);
  tap(v,358,766);assert.equal(s.aim,null);
  tap(v,397,38);const snap=JSON.stringify(s);
  run(v,80);assert.equal(JSON.stringify(s),snap);
  tap(v,397,38);run(v,10);v.blur();
  assert.equal(s.mode,'paused');assert.notEqual(JSON.stringify(s),snap);
  v.key(' ');run(v,600);assert.equal(s.cooldown,0);
});

test('赤砂守望不依赖演示，窄屏仅按战场与底部菜单也能守住三波',()=>{
  const v=lib.dune(),s=v.state;v.resize(390);
  const build=(x,y,right=false)=>{tap(v,x,y);tap(v,right?253:90,766);};
  build(222,270);build(267,349,true);tap(v,237,38);
  run(v,838);assert.equal(s.wave,2);build(267,349);
  run(v,604);build(177,490);
  run(v,891);assert.equal(s.wave,3);build(222,270);build(222,270);
  run(v,639);build(177,490);
  run(v,1100);assert.equal(s.mode,'won');assert.equal(s.stars,3);assert.equal(s.killed,38);
  tap(v,216,519);assert.equal(s.mode,'play');assert.ok(s.pads.every(a=>a.level===0));
});

test('赤砂守望的演示可在宽窄布局和减少动态下命中同一波次、升级、瞄准、终局与重试',()=>{
  for(const [width,reduced] of [[1280,false],[390,true]]){
    const v=lib.dune(null,reduced),s=v.state;v.resize(width);
    for(let i=0;i<=2430;i++){
      const end=v.replay(i);v.tick(1/60);
      if(i===785){assert.equal(s.mode,'paused');assert.equal(s.selected,2);}
      if(i===1090)assert.ok(s.aim);
      if(i===1148){assert.equal(s.casts,1);assert.equal(s.killed,21);}
      if(i===1698){assert.equal(s.selected,1);assert.ok(s.foes.some(e=>e.kind===3));}
      if(i===2330){assert.equal(s.mode,'won');assert.equal(s.stars,3);assert.equal(s.casts,2);}
      if(i===2430){assert.ok(end);assert.equal(s.mode,'play');assert.equal(s.gold,175);assert.equal(s.casts,0);}
    }
  }
});

test('赤砂守望七个塔位的两种一级武器都够得到路线，五号塔菜单不遮六号台',()=>{
  for(let n=1;n<=7;n++)for(const type of ['q','w']){
    const v=lib.dune(),s=v.state;
    v.key(String(n));
    if(n===5){
      const p=v.stage(s.pads[5]);
      for(const b of v.controls())assert.ok(Math.abs(b.x-p.x)>b.w/2+30||Math.abs(b.y-p.y)>b.h/2+30);
    }
    v.key(type);v.key('Enter');
    for(let i=0;i<900&&!s.shots.length;i++)v.tick(1/60);
    assert.ok(s.shots.length,'塔位 '+n+' 的 '+type+' 已经射击');
    const station=s.pads[n-1],target=s.shots[0].target;
    assert.ok(Math.hypot(target.x-station.x,target.y-station.y)<=(type==='q'?192:170));
  }
});

test('赤砂守望只改第二次光羽的落点，保持末塔触点、时刻与开销相同，胜负翻转',()=>{
  for(const width of [1280,390]){
    const mobile=width<660,v=lib.dune(),s=v.state;
    v.resize(width);
    let initial;
    for(const miss of [false,true]){
      for(let f=0;f<=2064;f++){v.replay(f);v.tick(1/60);}
      v.up({id:1});
      const snapshot=JSON.stringify([s,v.camera]);
      if(miss)assert.equal(snapshot,initial);
      else initial=snapshot;
      assert.equal(s.casts,1);assert.ok(s.aim);
      const target=v.stage(s.aim);
      const [x,y]=miss?(mobile?[373,224]:[64,478]):[target.x,target.y];
      tap(v,x,y); // 2065. The impact point is the only input that changes.
      run(v,30);
      assert.equal(s.lastStrike.hits,miss?0:1);assert.equal(s.lastStrike.bossDamage,miss?0:135);
      assert.match(v.describe(),miss?/光羽落空/:/光羽命中蝎王/);
      tap(v,...(mobile?[125,616]:[885,444])); // 2095
      run(v,40);assert.equal(s.selected,6);
      tap(v,...(mobile?[90,766]:[826,566])); // 2135
      assert.equal(s.gold,70);assert.equal(s.casts,2);
      assert.equal(s.pads.map(a=>a.level).join(''),'0320201');
      run(v,202);
      assert.equal(s.stars,miss?0:3);assert.equal(s.killed,miss?37:38);
      if(miss){
        assert.equal(s.mode,'lost');assert.match(v.describe(),/蝎王突破，扣 6 生命/);
        assert.equal(s.lastBreach.before,6);assert.equal(s.lastBreach.after,0);
      }else{
        assert.equal(s.mode,'won');assert.equal(s.hp,6);
        tap(v,v.w/2,v.h/2+112);assert.equal(s.mode,'play');
      }
    }
  }
});

test('赤砂守望 2064 帧接手，Enter 使用现有准星，7 和 Q 可补建末塔',()=>{
  const v=lib.dune(),s=v.state;
  for(let f=0;f<=2064;f++){v.replay(f);v.tick(1/60);}
  v.up({id:1});
  const aim={...s.aim};
  assert.ok(v.key('Enter'));assert.equal(s.dive.x,aim.x);assert.equal(s.dive.y,aim.y);
  run(v,30);v.key('7');run(v,40);v.key('q');run(v,202);
  assert.equal(s.mode,'won');assert.equal(s.stars,3);
});

test('零点中继的双端实操覆盖现场写入、取消覆盖、重建后读回、通关与重试',()=>{
  for(const narrow of [false,true]){
    const data=new Map([['unrelated','stay']]);
    const store={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
    const open=()=>{const v=lib.relay(store,narrow);v.resize(narrow?390:1280);return v;};
    let v=open();
    const station=()=>{tap(v,narrow?332:1154,v.h-47);run(v,340);assert.equal(v.state.mode,'slots');};
    const goal=()=>{tap(v,narrow?101:130,v.h-47);run(v,240);};
    const slot=i=>tap(v,narrow?174:411,narrow?287+i*94:223+i*105);
    const yes=()=>tap(v,narrow?112:470,v.h/2+99);
    const load=i=>{
      station();tap(v,narrow?309:730,narrow?199:133);slot(i);yes();run(v,180);
      assert.equal(v.state.mode,'walk');
    };
    const storage='studies:relay:slots';
    station();slot(3);assert.equal(data.size,1);
    yes();assert.equal(v.state.mode,'writing');run(v,180);
    const old=data.get(storage);
    assert.ok(old);assert.equal(data.size,2);
    assert.match(v.state.note,/已写入本机/);
    goal();assert.equal(v.state.core,true);
    goal();assert.equal(v.state.gate,1);
    station();slot(3);assert.equal(v.state.accept,false);
    tap(v,narrow?312:812,v.h/2+99);
    assert.equal(v.state.mode,'slots');assert.equal(data.get(storage),old);
    slot(1);yes();run(v,180);
    v=open();load(1);
    assert.deepEqual([v.state.x,v.state.face,v.state.core,v.state.power,v.state.gate],[744,-1,true,true,1]);
    load(3);
    assert.deepEqual([v.state.x,v.state.face,v.state.core,v.state.power,v.state.gate],[636,1,false,false,0]);
    load(1);goal();assert.equal(v.state.mode,'won');
    tap(v,v.w/2,v.h-102);
    assert.deepEqual([v.state.x,v.state.core,v.state.gate],[445,false,0]);
    assert.ok(v.state.slots[1]?.power);assert.equal(data.get('unrelated'),'stay');
  }
});

test('零点中继只读迁移旧版进度，写入失败、读回损坏和无存储均不冒充成功',()=>{
  const legacy=JSON.stringify({v:1,step:'gate',seconds:95});
  let raw=legacy,full=true;
  const store={getItem:()=>raw,setItem:(k,b)=>{if(full)throw Error('quota');raw=b;}};
  const v=lib.relay(store);
  const station=()=>{tap(v,1154,673);run(v,315);assert.equal(v.state.mode,'slots');};
  station();v.key('ArrowRight');v.key('2');
  assert.match(v.state.error,/空槽位/);
  v.key('1');v.key('ArrowLeft');v.key('Enter');run(v,180);
  assert.deepEqual([v.state.x,v.state.core,v.state.power],[942,true,true]);
  assert.ok(v.state.elapsed>=95);assert.equal(raw,legacy);
  station();v.key('2');v.key('Enter');run(v,55);
  assert.equal(v.state.mode,'slots');assert.match(v.state.error,/写入失败/);assert.equal(raw,legacy);
  full=false;v.key('2');v.key('Enter');run(v,180);
  const updated=JSON.parse(raw);
  assert.equal(updated.v,2);assert.equal(updated.slots[0].x,942);assert.equal(updated.slots[1].x,744);
  station();v.key('ArrowRight');v.key('1');v.key('ArrowLeft');v.key('Enter');
  raw='{bad';run(v,55);
  assert.equal(v.state.mode,'slots');assert.match(v.state.blocked,/存档格式异常/);
  assert.equal(v.state.x,744);assert.equal(raw,'{bad');
  const denied=lib.relay(undefined);
  tap(denied,1154,673);run(denied,250);denied.key('1');
  assert.equal(denied.state.mode,'slots');assert.match(denied.state.blocked,/无法访问/);
  tap(denied,514,642);run(denied,50);assert.equal(denied.state.mode,'walk');
});

test('零点中继的演示存档隔离，失焦停步，提前取消写入可重选',()=>{
  for(const width of [390,1280]){
    const v=lib.relay(null);v.resize(width);
    for(let f=0;f<=2260;f++){
      v.replay(f);v.tick(1/60);
      if(f===317)assert.deepEqual([v.state.mode,v.state.slot],['slots',3]);
      if(f===413)assert.match(v.describe(),/演示暂存/);
      if(f===1100)assert.equal(v.state.accept,false);
      if(f===1600)assert.equal(v.state.core,false);
      if(f===1940)assert.equal(v.state.power,true);
    }
    assert.equal(v.state.mode,'won');
    v.key('r');v.key('ArrowRight');run(v,11);v.blur();
    const x=v.state.x;run(v,90);assert.equal(v.state.x,x);
    tap(v,v.w-100,v.h-47);run(v,270);
    v.key('1');v.key('Enter');v.key('Escape');run(v,50);
    assert.equal(v.state.mode,'slots');assert.equal(v.state.slots[0],null);
    assert.equal(lib.relay(null).state.slots[3],null);
  }
});

test('零点中继快捷进站保留短转场，读档焦点避开空槽，取消保留已选摘要',()=>{
  const data=new Map(),store={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  const v=lib.relay(store);
  tap(v,1154,673);run(v,270);v.key('4');v.key('Enter');run(v,180);
  const loaded=lib.relay(store);
  tap(loaded,1154,673);run(loaded,61);
  loaded.key('Enter');run(loaded,6);assert.equal(loaded.state.mode,'link');
  run(loaded,16);assert.equal(loaded.state.mode,'slots');
  loaded.key('ArrowRight');assert.equal(loaded.state.slot,3);
  loaded.hover({x:471,y:223});loaded.key('ArrowDown');assert.equal(loaded.state.slot,3);
  tap(loaded,471,223);assert.match(loaded.state.error,/空槽位/);
  assert.equal(loaded.state.slot,3);loaded.key('Enter');assert.match(loaded.describe(),/终端左侧，未取晶芯/);
  assert.equal(loaded.state.accept,false);
  loaded.key('Enter');assert.equal(loaded.state.mode,'slots');assert.equal(loaded.state.slot,3);
});

test('绒尾攀架 · 同一起点，书沿外、侧面和抓稳后的取消都能重新伸爪',()=>{
  const v=lib.coil(),s=v.state;
  const point=(x,y)=>({id:1,x,y});
  tap(v,841,422);run(v,70);
  assert.equal(s.level,0);assert.equal(s.misses,1);
  tap(v,675,555);run(v,200);
  const x=s.x,heel=s.paw[2].x;
  for(const p of [point(721,411),point(772,465)]){
    v.down(p);run(v,36);
    assert.equal(s.aim.hit,false);assert.equal(s.paw[2].x,heel);
    v.up(p);run(v,65);assert.equal(s.mode,'idle');assert.equal(s.level,0);
    assert.equal(s.x,x);
  }
  assert.equal(s.misses,3);
  const inside=point(772,411);
  v.down(inside);run(v,36);assert.equal(s.mode,'grip');
  v.up(inside,true);run(v,70);assert.equal(s.mode,'idle');
  v.down(inside);run(v,30);v.blur();run(v,70);assert.equal(s.level,0);
  v.down(inside);run(v,30);v.up(inside);run(v,11);
  assert.equal(s.mode,'vault');v.key('Escape');run(v,40);
  assert.equal(s.level,0);assert.equal(s.x,x);assert.equal(s.mode,'idle');
  tap(v,772,411);run(v,80);assert.equal(s.level,1);
});

test('绒尾攀架 · 先锁住后脚，再交给前爪承重，翻身落稳后才收到线团',()=>{
  for(const width of [1280,390])for(const reduced of [false,true]){
    const v=lib.coil(null,reduced),s=v.state;
    v.resize(width);
    const step=f=>{v.replay(f);v.tick(1/60);};
    for(let i=0;i<120;i++)step(i);
    const rear=s.paw.slice(2).map(p=>p.x);
    assert.equal(s.mode,'reach');
    for(let i=120;i<=162;i++){
      step(i);
      assert.equal(s.paw[2].x,rear[0]);assert.equal(s.paw[3].x,rear[1]);
      assert.equal(s.paw[2].y,186);assert.equal(s.paw[3].y,186);
    }
    assert.equal(s.mode,'grip');assert.equal(s.spools,0);
    const front=s.paw.slice(0,2).map(p=>p.x);
    for(let i=163;i<190;i++){
      step(i);
      assert.equal(s.paw[0].x,front[0]);assert.equal(s.paw[1].x,front[1]);
      assert.equal(s.paw[0].y,141);assert.equal(s.paw[1].y,141);
      assert.equal(s.level,0);
      if(i===182)assert.ok(s.hip.y<s.chest.y);
    }
    step(190);assert.equal(s.level,1);assert.equal(s.spools,1);assert.equal(s.dir,-1);
    for(let i=191;i<=601;i++)step(i);
    assert.equal(s.mode,'won');assert.equal(s.spools,2);assert.equal(s.misses,1);
  }
});

test('绒尾攀架 · 宽窄屏坐标拖动、中途换指保护、撤回再通关和重新开局',()=>{
  for(const small of [false,true]){
    const v=lib.coil(),s=v.state;
    v.resize(small?390:1280);
    const runTo=(x,y)=>{tap(v,x,y);run(v,200);};
    const drag=(x,y,a,b)=>{
      v.down({id:7,x,y});
      for(let t=1;t<=25;t++){
        v.move({id:7,x:x+(a-x)*t/25,y:y+(b-y)*t/25-54*Math.sin(t/25*Math.PI)});
        run(v,1);
      }
      run(v,20);assert.equal(s.mode,'grip');
      v.down({id:4,x:1,y:1});v.up({id:4,x:1,y:1});
      assert.equal(s.mode,'grip');
      v.up({id:7,x:a,y:b});run(v,115);
    };
    runTo(...(small?[246,555]:[675,555]));
    drag(...(small?[169,525,284,452]:[612,513,772,411]));
    assert.equal(s.level,1);
    runTo(...(small?[239,554]:[709,555]));
    drag(...(small?[169,522,308,426]:[613,510,802,379]));
    assert.equal(s.level,2);
    drag(...(small?[261,523,149,429]:[697,512,544,382]));
    assert.equal(s.mode,'won');
    v.key('z');assert.equal(s.level,2);assert.equal(s.undos,1);
    v.key('ArrowUp');run(v,100);assert.equal(s.mode,'won');
    tap(v,v.w/2,v.h-(small?86:78));assert.equal(s.level,0);assert.equal(s.spools,0);
  }
});

test('绒尾攀架 · 同一书沿两个有效落点分别承重，翻身不吸回固定格',()=>{
  const land=x=>{
    const v=lib.coil(),s=v.state;
    tap(v,675,555);run(v,120);
    const p={id:1,x,y:411};
    v.down({id:1,x:612,y:513});run(v,3);
    v.move({id:1,x:738,y:254});run(v,20);
    v.move(p);run(v,20);assert.equal(s.mode,'grip');
    const pivot=s.hold.x;
    v.up(p);run(v,11);
    assert.ok(s.paw[2].y-s.hip.y>4);
    run(v,50);
    assert.equal(s.level,1);assert.equal(s.landing.x,pivot);
    assert.equal(s.x,pivot+6);
    return s.x;
  };
  assert.ok(land(812)-land(752)>17);
});

test('绒尾攀架 · 吊板承重后回正，退一步、打断松爪回落和重开有不同结果',()=>{
  const v=lib.coil(),s=v.state;
  for(let f=0;f<=515;f++){v.replay(f);v.tick(1/60);}
  assert.equal(s.mode,'won');assert.ok(s.bed.tilt>.04);
  run(v,90);assert.ok(Math.abs(s.bed.tilt)<.001);
  tap(v,1174,48);run(v,47);
  assert.match(v.describe(),/退一步，回到线柜/);
  v.key('ArrowUp');run(v,22);
  assert.equal(s.mode,'vault');tap(v,545,382);run(v,6);
  assert.equal(s.mode,'fall');assert.match(v.describe(),/松爪/);
  run(v,37);assert.equal(s.level,2);assert.equal(s.spools,2);
  assert.match(v.describe(),/松爪后自动回到线柜/);
  assert.equal(s.undos,1);assert.equal(s.misses,1);
  tap(v,1232,48);run(v,25);assert.match(v.describe(),/已重开/);
  assert.equal(s.level,0);assert.equal(s.spools,0);
});

test('雨巷灯市 · 宽窄屏靠近再点灯，提前放灯保留已有灯火，放灯后可逐步收回',()=>{
  for(const width of [1280,390]){
    const v=lib.rain(null),s=v.state;
    v.resize(width);
    const action=()=>tap(v,...v.controls().action);
    const fixture=i=>tap(v,...v.controls().lamps[i]);
    assert.equal(s.near,0);
    fixture(0);assert.deepEqual([...s.lit],[true,false,false]);
    fixture(3);assert.ok(s.walk.length);run(v,105);assert.equal(s.near,3);
    action();assert.match(s.note,/伞铺、后巷/);assert.equal(s.launched,false);
    assert.deepEqual([...s.lit],[true,false,false]);
    for(const [i,n] of [[1,90],[2,120],[3,174]]){
      action();run(v,n);
      assert.equal(s.near,i);assert.equal(s.walk.length,0);
      if(i<3)assert.equal(s.lit[i],false);
      action();
      if(i<3)assert.equal(s.lit[i],true);
    }
    assert.ok(s.launched);
    tap(v,...v.controls().undo);
    assert.equal(s.launched,false);assert.ok(s.lit.every(Boolean));
    v.key('z');assert.deepEqual([...s.lit],[true,true,false]);
    v.key('e');assert.match(s.note,/后巷/);
    v.key('r');assert.ok(s.lit.every(x=>!x));assert.equal(s.near,0);
  }
});

test('雨巷灯市 · 隔果箱虽近也不能点，绕到可见面再点，走到棚后遮挡反转',()=>{
  for(const width of [1280,390]){
    const v=lib.rain(null),s=v.state;v.resize(width);
    tap(v,...v.stage(117,-17));run(v,90);
    assert.ok(Math.hypot(s.u-33,s.v+63)<106);
    assert.equal(s.near,-1);v.key('e');assert.equal(s.lit[0],false);
    tap(v,...v.stage(45,-25));run(v,65);
    assert.equal(s.near,0);v.key(' ');assert.equal(s.lit[0],true);
    v.key('r');
    let cover=0;
    for(const [u,q] of [[-72,-143],[-30,-334],[155,-345],[371,-279],[367,-20],[204,41],[15,32]]){
      const [x,y]=v.stage(u,q);assert.ok(x>0&&x<v.w&&y>0&&y<v.h);
      tap(v,x,y);
      for(let f=0;f<120;f++){
        v.tick(1/60);
        assert.ok(s.u<=-17||s.u>=265||s.v<=-306||s.v>=-82);
        cover=Math.max(cover,s.cover);
      }
      assert.ok(Math.hypot(s.u-u,s.v-q)<.01);
    }
    assert.equal(cover,1);assert.equal(s.cover,0);assert.equal(s.near,0);
  }
});

test('雨巷灯市 · 寻路能切换方向，失焦、取消拖动或按 Esc 不会补走或误点',()=>{
  const v=lib.rain(null),s=v.state;
  v.resize(390);
  v.key('e');v.key('Enter');run(v,12);
  assert.ok(s.walk.length);const u=s.u;
  v.key('ArrowRight');run(v,8);v.release('ArrowRight');
  assert.ok(s.u>u);assert.equal(s.walk.length,0);
  v.down({id:9,x:210,y:610});v.move({id:9,x:94,y:610});run(v,14);
  assert.ok(s.u<u);v.blur();
  const stopped=[s.u,s.v];
  v.up({id:9,x:94,y:610});run(v,45);assert.deepEqual([s.u,s.v],stopped);
  v.key('Enter');run(v,5);v.key('Escape');assert.equal(s.walk.length,0);
  v.key('r');v.down({x:215,y:746,id:4});v.up({x:215,y:746,id:4},true);
  assert.equal(s.lit[0],false);assert.equal(s.walk.length,0);
});

test('雨巷灯市 · 演示由同一组输入完成，雷光不改变点灯结果，减少动态时保持无闪',()=>{
  for(const reduce of [false,true]){
    const v=lib.rain(null,reduce),s=v.state;
    v.resize(reduce?390:1280);
    let frame=0,finished=false;
    for(;frame<=1060&&!finished;frame++){
      finished=v.replay(frame);v.tick(1/60);
      if(frame===345)assert.equal(s.flash,0);
      if(frame===362)assert.equal(s.flash,reduce?0:1);
      if(frame===396)assert.ok(s.flash<.05);
      if(frame===450)assert.equal(s.near,1);
      if(frame===650)assert.equal(s.near,2);
      if(frame===755)assert.ok(s.cover>.95);
      if(frame===920){assert.equal(s.near,3);assert.equal(s.launched,false);}
    }
    assert.ok(finished&&s.launched&&s.lit.every(Boolean));
    v.key('Enter');assert.equal(s.launched,false);assert.equal(s.near,0);
  }
});

test('雨巷灯市 · 未齐灯时池边先报数量再查地点，灯齐后才可放荷灯',()=>{
  for(const width of [1280,390]){
    const v=lib.rain(null);v.resize(width);
    for(let n=0;n<3;n++){
      v.key('r');
      if(n>0)v.key('e');
      if(n===2){
        v.key('enter');run(v,140);v.key('e');run(v,90);
      }
      tap(v,...v.controls().lamps[3]);run(v,15);
      assert.match(v.describe(),/走向石池/);
      tap(v,...v.controls().action);run(v,150);
      assert.equal(v.state.near,3);
      assert.ok(v.describe().includes('还缺 '+(3-n)+' 盏灯'));
      assert.match(v.describe(),/查看灯位/);
      assert.doesNotMatch(v.describe(),/放荷灯/);
      v.key('e');
      assert.ok(v.describe().includes('还差'+['茶棚、伞铺、后巷','伞铺、后巷','后巷'][n]+'灯'));
      assert.equal(v.state.lit.filter(Boolean).length,n);
      assert.equal(v.state.launched,false);
    }
    v.key('enter');run(v,210);
    assert.equal(v.state.near,2);assert.equal(v.state.cover,0);
    v.key('e');v.key('enter');run(v,210);
    assert.match(v.describe(),/放荷灯/);
    v.key('e');assert.ok(v.state.launched);
  }
});

test('风把信送到：逐字时只补全文，悬停、划过另一行、失焦和取消都不代选',()=>{
  for(const mobile of [false,true]){
    const v=lib.postcard(),s=v.state,x=mobile?215:640,y=mobile?385:332,z=mobile?464:405;
    if(mobile)v.resize(390);
    tap(v,x,mobile?479:407);run(v,36);
    assert.equal(s.step,1);const partial=s.visible;assert.ok(partial>0);
    tap(v,x,mobile?658:590);assert.equal(s.step,1);assert.ok(s.visible>partial);
    tap(v,x,mobile?658:590);run(v,120);assert.equal(s.step,2);
    tap(v,mobile?95:493,mobile?297:281);assert.equal(s.step,3);
    tap(v,x,z);assert.equal(s.step,3);assert.equal(s.branch,-1);
    v.hover({x,y:z});assert.equal(s.choice,1);
    v.key('ArrowUp');assert.equal(s.choice,0);assert.equal(s.branch,-1);
    const p={id:1,x,y},q={id:1,x,y:z};
    v.down(p);v.move(q);v.up(q);v.down(p);v.up(p,true);v.down(p);v.blur();v.up(p);
    v.key('Enter',true);assert.equal(s.step,3);assert.equal(s.branch,-1);
    tap(v,x,z);run(v,125);assert.equal(s.step,4);assert.equal(s.branch,1);
    tap(v,x,y);tap(v,x,z);assert.equal(s.step,4);
    tap(v,mobile?361:947,z);run(v,123);assert.equal(s.step,5);
    v.key('Enter');run(v,130);assert.equal(s.step,6);
    tap(v,50,154);assert.equal(s.step,6);
    tap(v,mobile?145:525,mobile?382:342);run(v,10);
    v.key('Enter');assert.equal(s.step,7);assert.match(v.describe(),/小飞机/);
    v.key('r');assert.equal(s.step,3);assert.equal(s.branch,-1);
  }
});

test('风把信送到：刷新分别续读值班簿与船票，回看信物正反面不改变存档',()=>{
  for(const mobile of [true,false]){
    const data=new Map(),store={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
    const open=()=>{const v=lib.postcard(store,true);if(mobile)v.resize(390);return v;};
    let v=open();
    const next=()=>v.key('Enter'),card=()=>tap(v,mobile?215:905,mobile?436:286);
    next();next();next();v.key('1');next();next();
    tap(v,mobile?309:1120,mobile?252:227);assert.equal(v.state.step,7);assert.match(v.describe(),/暗号/);
    next();next();assert.equal(v.state.step,9);assert.equal(v.state.branch,0);
    v=open();next();assert.equal(v.state.step,9);assert.match(v.describe(),/值班簿/);
    tap(v,mobile?186:308,mobile?748:650);assert.equal(v.state.step,3);
    v.key('2');next();next();next();next();next();
    v=open();next();assert.equal(v.state.step,9);assert.equal(v.state.branch,1);
    card();assert.match(v.describe(),/每年八月十七日/);next();
    assert.deepEqual([...v.state.records],[9,11]);
    v=open();v.key('l');v.key('1');assert.equal(v.state.step,9);assert.equal(v.state.branch,0);
    card();assert.match(v.describe(),/空格/);
    const snapshot=JSON.stringify([...data]);v.key('l');
    tap(v,mobile?183:733,mobile?429:402);assert.equal(v.state.preview,1);
    assert.match(v.describe(),/归岛船票/);assert.equal(v.state.back,true);
    tap(v,mobile?215:640,mobile?323:285);assert.equal(v.state.back,false);
    v.key('Escape');v.key('Escape');assert.equal(v.state.book,false);
    assert.equal(JSON.stringify([...data]),snapshot);assert.equal(v.state.step,10);assert.equal(v.state.branch,0);
    next();assert.deepEqual([...v.state.records],[11,11]);
    v.key('l');v.key('2');assert.equal(v.state.step,4);
    assert.deepEqual([...v.state.bookmarks],[11,4]);assert.deepEqual([...v.state.records],[11,11]);
  }
});

test('风把信送到：宽窄、减少动态和无图环境都能从演示任一段接手',()=>{
  for(const width of [390,1280])for(const reduced of [true,false]){
    const v=lib.postcard(null,reduced);v.resize(width);
    for(let i=0;i<=2220;i++){
      const end=v.replay(i);v.tick(1/60);
      if(i===760){assert.equal(v.state.choice,1);assert.equal(v.state.branch,-1);}
      if(i===1190)assert.equal(v.state.step,5);
      if(i===1453)assert.equal(v.state.step,6);
      if(i===2069)assert.equal(v.state.step,10);
      if(i===2220)assert.ok(end);
    }
    assert.equal(v.state.step,11);assert.deepEqual([...v.state.records],[0,11]);
    v.key('Enter');v.key('1');assert.equal(v.state.branch,0);
  }
});

test('风把信送到：信物翻面可折返，投递簿保留同样的翻动且不写书签',()=>{
  for(const mobile of [false,true])for(const route of [0,1]){
    const data=new Map(),store={getItem:k=>data.get(k),setItem:(k,x)=>data.set(k,x)};
    const v=lib.postcard(store),s=v.state;if(mobile)v.resize(390);
    const card=()=>tap(v,mobile?215:905,mobile?436:286);
    const flip=()=>tap(v,mobile?215:640,mobile?323:285);
    for(let i=0;i<9;i++){v.key(i===3?String(route+1):'Enter');run(v,130);}
    assert.equal(s.step,9);assert.equal(s.branch,route);assert.equal(s.turn,0);
    card();run(v,18);assert.ok(s.turn>0&&s.turn<1);
    run(v,112);assert.equal(s.turn,1);card();run(v,14);
    const fold=s.turn;assert.ok(fold>0&&fold<1);
    card();run(v,8);assert.ok(s.turn>fold&&s.turn<1);run(v,118);
    const before=JSON.stringify([...data]);v.key('l');
    tap(v,mobile?183:733,(mobile?291:280)+route*(mobile?138:122));
    assert.equal(s.preview,route);assert.equal(s.reviewTurn,1);
    flip();run(v,16);assert.ok(s.reviewTurn>0&&s.reviewTurn<1);
    run(v,48);assert.equal(s.reviewTurn,0);assert.equal(s.turn,1);
    flip();run(v,12);assert.ok(s.reviewTurn>0&&s.reviewTurn<1);
    v.key('Escape');v.key('Escape');assert.equal(s.step,10);
    assert.equal(s.turn,1);assert.equal(JSON.stringify([...data]),before);
  }
});
