// Run with node --test experiments/test.mjs. These tests issue controls, not writes to scene state.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const lib=vm.createContext({Math,Number,Array,Map,Set,Object,JSON,Date});
for (const name of ['three-global','stage3d','surface','ink','daylight','ticket','shards','trip','vector','beacon','pulse','hearth','sprig','glade','grid','mosaic','loft','leap','reach','album','ledger','bell','dune','relay','coil','rain','postcard','tokens','glance','trace','agenda','actionkeys','satchel','echo','isles','park','terra','brook','ember','bat','skate','trestle','prism','span','lastlight','cases','replay']) {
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

test('暮色样式台两种布局的六个组件可直接操作，浅深对照共用状态',()=>{
  for(const mobile of [false,true]){
    const v=lib.tokens(),s=v.state;
    v.resize(mobile?390:1280);
    for(const [x,y] of mobile?[[105,519],[295,559],[149,660],[315,660],[125,781],[367,781]]:
      [[750,321],[917,361],[1128,341],[770,518],[937,518],[1141,518]])tap(v,x,y);
    assert.deepEqual([s.likes,s.tag,s.segment,...s.checks,s.radio,s.slider],[1,4,2,true,true,1,100]);
    v.key('d');run(v,30);assert.equal(s.mode,'dark');
    v.key('p');assert.equal(s.mode,'pair');
    const [day,night]=v.buttons().filter(b=>b.id==='slider');
    tap(v,night.track[0],night.y);assert.equal(s.slider,0);
    tap(v,day.x,day.y);assert.equal(s.slider,50);
    v.down({id:1,x:night.x,y:night.y});v.move({id:1,x:night.x+500,y:night.y});
    assert.equal(s.slider,100);
    v.blur();assert.equal(s.slider,50);
    v.key('1');v.key('Enter');run(v,40);
    tap(v,mobile?298:1095,mobile?714:498);
    tap(v,mobile?200:1020,mobile?440:224);assert.equal(s.likes,1);
    tap(v,mobile?164:1007,mobile?714:498);
    tap(v,mobile?200:1020,mobile?440:224);assert.equal(s.likes,2);
    v.key('Escape');assert.equal(s.page,'studio');assert.equal(s.slider,50);
  }
});

test('暮色样式台拖色只撤销一次，非法色值保留输入，CSS 与样式共用参数',()=>{
  const v=lib.tokens(null,true),s=v.state;
  const scrub=cancel=>{
    v.down({id:1,x:230,y:318});v.move({id:1,x:347,y:318});
    assert.equal(s.theme.primary,'#FF5B0A');
    v.move({id:1,x:465,y:318});v.up({id:1,x:465,y:318},cancel);
  };
  scrub(true);assert.equal(s.undo,0);assert.equal(s.theme.primary,'#1C1C1E');
  scrub(false);assert.equal(s.undo,1);assert.equal(s.theme.primary,'#0976F6');
  v.key('z');assert.equal(s.theme.primary,'#1C1C1E');
  v.key('y');assert.equal(s.theme.primary,'#0976F6');
  tap(v,494,278);v.key('Delete');for(const k of '12X')v.key(k);v.key('Enter');
  assert.equal(s.draft,'12X');assert.match(s.error,/六位/);assert.match(v.css(),/--primary: #0976F6/);
  v.key('Delete');for(const k of '#fff9ee')v.key(k);v.key('Enter');
  assert.equal(s.editing,false);assert.equal(s.theme.primary,'#FFF9EE');assert.equal(s.error,'');
  tap(v,112,433);tap(v,530,433);tap(v,243,549);tap(v,546,549);
  const css=v.css();
  for(const rule of ['--on-primary: #000000','--font: 18px','--radius: 999px','--gap: 12px','--press: 300ms','[data-dusk="dark"]','[data-dusk="light"]'])assert.ok(css.includes(rule),rule);
  tap(v,770,518);tap(v,425,231);assert.equal(s.theme.font,12);assert.equal(s.checks[1],true);
  tap(v,315,231);assert.equal(v.css(),css);
  v.key('e');v.key('Enter');assert.equal(s.saved,0);assert.match(s.note,/浏览器/);
});

test('暮色样式台的回放逐步试用，拖动中途可接手，结束时只展示待导出的 CSS',()=>{
  for(const width of [390,1280]){
    const v=lib.tokens(null),s=v.state;v.resize(width);
    for(let f=0;f<=1220;f++){
      assert.equal(v.replay(f),f===1220);v.tick(1/60);
      if(f===214)assert.deepEqual([s.page,s.theme.outline,s.likes],['detail',true,1]);
      if(f===245)assert.equal(s.theme.primary,'#FA3930');
      if(f===335)assert.deepEqual([s.theme.primary,s.theme.outline],['#0976F6',false]);
      if(f===440)assert.equal(s.page,'list');
      if(f===572)assert.deepEqual([...s.checks,s.radio,s.slider],[true,true,1,55]);
      if(f===690)assert.deepEqual([s.theme.primary,s.theme.radius,s.slider],['#FF5B0A',999,68]);
      if(f===822)assert.deepEqual([...s.checks,s.radio,s.segment,s.slider],[true,false,0,0,30]);
      if(f===1009)assert.deepEqual([s.mode,s.slider],['pair',74]);
    }
    assert.equal(s.page,'export');assert.equal(s.saved,0);assert.match(v.css(),/--primary: #FF5B0A/);
    const u=lib.tokens(null);u.resize(width);
    for(let f=0;f<=690;f++){u.replay(f);u.tick(1/60);}
    u.up({id:1});const b=u.buttons().find(b=>b.id==='slider');tap(u,b.track[0],b.y);
    assert.equal(u.state.slider,0);assert.equal(u.state.theme.radius,999);
  }
});


test('暮色样式台恢复可用时同步撤掉禁用提示，按钮和滑杆随即响应',()=>{
  for(const width of [390,1280]){
    const v=lib.tokens(),s=v.state;
    const item=id=>v.buttons().find(b=>b.id===id);
    const click=id=>{const b=item(id);tap(v,b.x,b.y);};
    v.resize(width);v.key('Enter');run(v,40);
    click('disabled:1');click('like');run(v,48);
    assert.equal(s.likes,0);assert.match(s.note,/已禁用/);
    click('disabled:0');
    assert.equal(s.note,'');assert.doesNotMatch(v.describe(),/已禁用|切回可用/);
    click('like');assert.equal(s.likes,1);
    v.key('6');click('disabled:1');
    const b=item('slider');tap(v,b.track[1],b.y);v.key('ArrowRight');
    assert.equal(s.slider,32);assert.match(s.note,/已禁用/);
    click('disabled:0');assert.equal(s.note,'');
    tap(v,b.track[1],b.y);assert.equal(s.slider,100);
  }
});

test('暮色样式台在对照中更正或取消无效色值，撤销重做只影响样式',()=>{
  const v=lib.tokens(null,true),s=v.state;
  v.resize(390);
  const orange=v.buttons().find(b=>b.id==='color:4');
  tap(v,orange.x,orange.y);v.key('6');v.key('p');
  const night=v.buttons().filter(b=>b.id==='slider')[1];
  tap(v,night.track[0]+(night.track[1]-night.track[0])*.26,night.y);
  const css=v.css();
  for(const bad of ['GGGGGG','FE0']){
    v.key('h');v.key('Delete');for(const k of bad)v.key(k);v.key('Enter');
    assert.equal(s.editing,true);assert.match(s.error,/六位/);assert.equal(s.draft,bad);
    assert.equal(v.css(),css);assert.equal(s.undo,1);
    if(bad==='GGGGGG'){
      v.key('Escape');assert.equal(s.editing,false);assert.equal(s.error,'');
    }
  }
  v.key('a',false,{ctrlKey:true});assert.equal(s.error,'');
  for(const k of '#77c1ec')v.key(k);v.key('Enter');
  assert.equal(s.editing,false);assert.equal(s.theme.primary,'#77C1EC');assert.equal(s.undo,2);
  v.key('z');assert.equal(v.css(),css);assert.equal(s.theme.custom,'#FF5B0A');
  v.key('y');assert.equal(s.theme.custom,'#77C1EC');assert.equal(s.slider,26);assert.equal(s.mode,'pair');
});

test('暮色样式台取消手势、失焦、退出和切换宽窄布局均能回退预览并继续操作',()=>{
  for(const width of [390,1280]){
    const v=lib.tokens(),s=v.state;
    v.resize(width);
    const track=id=>v.buttons().filter(b=>b.id===id).at(-1);
    const drag=b=>{
      const p={id:8,x:b.track[1],y:b.y};
      assert.equal(v.down({...p,x:b.track[0]}),true);
      assert.equal(v.move(p),true);assert.equal(v.up({...p,id:7}),false);
    };
    drag(track('slider'));assert.equal(s.selected,5);v.blur();
    assert.equal(s.selected,0);assert.equal(s.slider,32);
    v.key('6');v.key('p');run(v,40);
    for(const cancel of [()=>v.up({id:8},true),()=>v.key('Escape'),()=>v.blur(),()=>v.resize(width===390?1280:390)]){
      drag(track('slider'));assert.equal(s.slider,100);cancel();
      assert.equal(s.slider,32);assert.equal(s.selected,5);assert.equal(s.mode,'pair');
    }
    const b=track('slider');tap(v,b.x,b.y);assert.equal(s.slider,50);
    v.key('f');v.key('z');
    drag(track('duration'));assert.equal(s.theme.motion,300);v.blur();
    assert.deepEqual([s.theme.motion,s.undo,s.redo,s.slider],[150,0,1,50]);
    v.key('y');assert.equal(s.theme.font,18);
    const m=track('duration');tap(v,m.track[1],m.y);assert.equal(s.theme.motion,300);
  }
});

test('一瞥识字 · 锁屏同词，两次点按揭晓，提前分拣无效，换页与读档保留进度',()=>{
  for(const mobile of [false,true]){
    const data=new Map(),store={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
    const open=()=>{const v=lib.glance(store);v.resize(mobile?390:1280);return v;};
    let v=open();
    const [x,y,mini,card,rate,undo]=mobile?[195,488,295,360,638,728]:[240,564,383,450,703,803];
    v.down({x,y,id:1});v.move({x:x-108,y,id:1});v.up({x:x-108,y,id:1},true);
    assert.equal(v.state.word,'晨光');
    v.down({x,y,id:1});v.move({x:x-108,y,id:1});v.up({x:x-108,y,id:1});
    assert.equal(v.state.word,'月亮');tap(v,x,y);
    assert.equal(v.state.page,'study');assert.doesNotMatch(v.describe(),/yuèliang|moon/);
    tap(v,x+80,rate);assert.equal(v.state.history.length,0);assert.match(v.state.note,/拼音/);
    tap(v,x,card);assert.match(v.describe(),/yuèliang/);assert.doesNotMatch(v.describe(),/moon/);
    v.key('b');v.blur();v=open();
    assert.equal(v.state.step,1);assert.deepEqual([...v.state.stars],[1]);
    v.key('Escape');v.key('ArrowRight');v.key('ArrowLeft');tap(v,x,mini);
    assert.equal(v.state.page,'study');assert.equal(v.state.word,'月亮');assert.equal(v.state.step,1);
    tap(v,x+80,rate);assert.equal(v.state.history.length,0);assert.match(v.state.note,/释义/);
    tap(v,x,card);assert.match(v.describe(),/moon/);assert.match(v.describe(),/月亮出来了/);
    v.key('ArrowLeft');assert.equal(v.state.step,1);assert.doesNotMatch(v.describe(),/moon|月亮出来了/);
    v.key('ArrowRight');assert.equal(v.state.step,3);assert.match(v.describe(),/月亮出来了/);
    v=open();assert.equal(v.state.step,3);assert.match(v.describe(),/月亮出来了/);
    for(const [i,target] of [[0,1],[1,3],[2,-1]]){
      tap(v,x+(i-1)*80,rate);tap(v,x+(i-1)*80,rate);
      assert.equal(v.state.queue.indexOf(1),target);assert.equal(v.state.history.length,1);
      v=open();tap(v,x+44,undo);
      assert.equal(v.state.word,'月亮');assert.equal(v.state.step,3);
      assert.deepEqual([...v.state.queue],[0,1,2,3,4,5]);
    }
  }
});

test('一瞥识字 · 连点不越过已揭晓的下一词，完成一轮后能恢复末词或重新开始',()=>{
  const v=lib.glance(null,true),keys=sequence=>{for(const k of sequence)v.key(k);};
  keys(['Enter',' ',' ','Escape','ArrowRight','Enter',' ',' ','3','3']);
  assert.equal(v.state.word,'晨光');assert.equal(v.state.step,3);assert.equal(v.state.queue.length,5);
  run(v,22);v.key('3');
  for(let i=0;i<4;i++)keys([' ',' ','3']);
  assert.equal(v.state.page,'done');
  v.key('z');assert.equal(v.state.word,'小雨');assert.equal(v.state.step,3);
  v.key('3');v.key('Enter');assert.equal(v.state.page,'lock');assert.equal(v.state.queue.length,6);
  assert.equal(v.state.history.length,0);
  const a=lib.glance({getItem(){return 'bad json';},setItem(){assert.fail('不能覆盖损坏存档');}});
  assert.equal(a.state.local,false);a.key('Enter');assert.equal(a.state.page,'study');
});

test('一瞥识字 · 两种布局回放的书店、横移与撤销可以从相同输入接手',()=>{
  for(const width of [390,1280]){
    const v=lib.glance(null);v.resize(width);
    for(let i=0;i<=936;i++){
      const end=v.replay(i);v.tick(1/60);
      if(i===315)assert.equal(v.state.word,'书店');
      if(i===387||i===429)assert.equal(v.state.step,i===387?0:1);
      if(i===480||i===510){assert.equal(v.state.step,3);assert.match(v.describe(),/我在书店/);}
      if(i===566){assert.equal(v.state.word,'晨光');assert.equal(v.state.queue.length,5);}
      if(i===688){assert.equal(v.state.word,'书店');assert.equal(v.state.step,3);}
      if(i===936){assert.equal(end,true);assert.equal(v.state.queue[1],4);}
    }
    v.key('z');assert.equal(v.state.word,'书店');assert.deepEqual([...v.state.stars],[4]);
  }
});

test('一瞥识字 · 返回位置固定，收藏和撤销分开，临时练习与本机旧进度隔离',()=>{
  let saved=JSON.stringify({page:'study',id:4,queue:[4,0,1,2,3,5],steps:[0,0,0,0,2,0],stars:[],history:[]});
  const store={getItem:()=>saved,setItem:(_,text)=>{saved=text;}};
  const v=lib.glance(store);
  assert.equal(v.state.step,3);assert.match(v.describe(),/我在书店/);
  tap(v,151,279);assert.match(v.describe(),/已收藏/);
  tap(v,328,279);assert.equal(v.state.page,'lock');
  tap(v,240,564);tap(v,316,703);assert.equal(v.state.queue.length,5);
  tap(v,151,279);tap(v,284,803);
  assert.equal(v.state.word,'书店');assert.equal(v.state.step,3);assert.deepEqual([...v.state.stars],[4,0]);
  tap(v,328,279);assert.equal(v.state.page,'lock');
  const before=saved,trial=lib.glance(null);
  for(let f=0;f<=936;f++){trial.replay(f);trial.tick(1/60);}
  assert.equal(saved,before);
  const resumed=lib.glance(store);
  assert.equal(resumed.state.word,'书店');assert.equal(resumed.state.page,'lock');
  assert.equal(resumed.state.step,3);assert.deepEqual([...resumed.state.stars],[4,0]);
});

test('折线实验室，宽窄图逐点命中，双指标共用记录与并入基线',()=>{
  for(const width of [1280,390])for(const reduced of [true,false]){
    const v=lib.trace(undefined,reduced),s=v.state,m=width<660;
    v.resize(width);
    for(const k of ['rate','ms']){
      if(k==='ms'){v.key('m');run(v,22);}
      assert.equal(s.metric,k);
      for(const r of s.records){
        const x=(m?48:100)+(m?351:966)*(r.minute-72)/1445;
        const y=(m?542:587)-(m?296:388)*r[k]/(k==='rate'?300:2100);
        tap(v,x,y);assert.equal(s.selected,r.id);
        assert.equal(s.against.id,r.id>13?13:r.id>7?7:0);
        v.key('Escape');assert.equal(s.minute,1495);
      }
    }
    assert.equal(s.current.rate,154);assert.equal(s.current.ms,989);
    v.key('Home');
    for(let i=1;i<=14;i++){
      v.key('ArrowRight');assert.equal(s.records.length,i);
      assert.equal(s.current.rate,i<7?115:i<13?138:i<14?148:154);
    }
  }
});

test('折线实验室，筛退回、比较近邻、清空恢复翻页和时间，空集不改基线',()=>{
  for(const width of [1280,390]){
    const v=lib.trace(),s=v.state,m=width<660;
    v.resize(width);tap(v,m?360:1162,m?194:144);
    tap(v,m?390:1175,m?565:601);
    assert.equal(s.offset,m?5:7);
    tap(v,m?215:561,m?650:644);
    assert.equal(s.visible.map(r=>r.id).join(','),'2,5,8,9,10');
    tap(v,m?140:500,m?448:391);
    assert.equal(s.selected,9);assert.equal(s.against.id,7);assert.equal(s.difference.ms,371);
    assert.match(v.describe(),/相比 T07，多用 371 ms/);
    tap(v,m?294:460,m?291:270);assert.equal(s.against.id,8);assert.equal(s.difference.ms,250);
    assert.match(v.describe(),/相比 T08，多用 250 ms/);assert.doesNotMatch(v.describe(),/371 ms/);
    tap(v,m?193:415,m?670:590);assert.equal(s.selected,10);assert.equal(s.against.id,9);
    assert.equal(s.compare,'previous');assert.equal(s.difference.ms,155);assert.equal(s.difference.rate,-13);
    assert.match(v.describe(),/相比 T09，多用 155 ms/);
    v.key('ArrowLeft');assert.equal(s.against.id,8);assert.equal(s.difference.ms,250);
    v.key('ArrowRight');v.key('c');assert.equal(s.against.id,7);assert.equal(s.difference.ms,526);
    tap(v,m?325:981,m?670:590);
    assert.equal(s.view,'list');assert.equal(s.filter,4);assert.equal(s.minute,1495);
    tap(v,m?86:133,m?603:644);assert.equal(s.offset,m?5:7);assert.equal(s.visible.length,14);
    tap(v,m?140:500,m?289:241);assert.equal(s.selected,m?6:8);v.key('Escape');
    v.key('l');v.key('Home');v.key('ArrowRight');v.key('4');
    assert.equal(s.visible.length,0);assert.equal(s.current.rate,115);
    tap(v,v.w/2,m?423:419);assert.equal(s.visible.length,1);assert.equal(s.minute,148);
    v.down({id:1,x:m?210:570,y:m?504:551});v.move({id:1,x:m?399:1066,y:m?504:551});
    assert.equal(s.current.rate,154);v.up({id:1},true);assert.equal(s.minute,148);
    v.key(' ');run(v,410);assert.equal(s.playing,false);assert.equal(s.current.ms,989);
    if(m){
      v.key('m');v.down({id:1,x:66,y:505});v.move({id:1,x:384,y:505});
      assert.equal(s.current.ms,1439);
      v.up({id:1,x:393,y:505});assert.equal(s.minute,1495);assert.equal(s.current.ms,989);
    }
  }
});

test('折线实验室，窄屏密集点可滑选，取消保留圈选，长拖回到点上依然调整时间',()=>{
  for(const reduced of [false,true]){
    const v=lib.trace(null,reduced),s=v.state;
    v.resize(390);
    const p={id:1,x:71,y:435},q={id:1,x:86,y:406},far={id:1,x:230,y:435};
    v.down(p);v.move(q);assert.equal(s.selected,0);assert.equal(s.minute,1495);
    v.up(q);assert.equal(s.selected,4);v.key('Escape');assert.equal(s.focus,4);
    v.down(q);v.move(p);v.up(p,true);assert.equal(s.selected,0);assert.equal(s.focus,4);
    v.down(p);v.move(q);v.move(far);assert.ok(s.minute<1495);v.up(far,true);
    assert.equal(s.minute,1495);assert.equal(s.focus,4);
    v.down(p);v.move(far);v.move(p);v.up(p);assert.equal(s.selected,0);assert.equal(s.minute,167);
  }
});

test('折线实验室，报告横移可打断，演示手势带出三次并入，复查走同一详情',()=>{
  for(const width of [1280,390]){
    const v=lib.trace(null),s=v.state;
    v.resize(width);
    for(let f=0;f<=3720;f++){
      const end=v.replay(f);v.tick(1/60);
      if(f===966)assert.equal(s.card,1);
      if(f===1260)assert.equal(s.expanded,0);
      if(f===1992)assert.equal(s.attempt,3);
      if(f===2430){assert.equal(s.records.length,5);assert.equal(s.current.rate,115);}
      if(f===2637)assert.equal(s.current.rate,138);
      if(f===2850){assert.equal(s.merges.length,3);assert.equal(s.current.rate,154);}
      if(f===3340){assert.equal(s.selected,9);assert.equal(s.against.rate,138);}
      if(f===3720)assert.ok(end);
    }
    assert.equal(s.filter,0);assert.equal(s.view,'chart');assert.equal(s.metric,'rate');
    v.key('r');for(let j=0;j<4;j++)v.key('ArrowRight');
    run(v,12);v.key('ArrowLeft');run(v,30);assert.equal(s.card,0);
    v.key('ArrowRight');v.key('2');assert.equal(s.expanded,1);
    v.key('Escape');assert.equal(s.page,'lab');assert.equal(s.current.rate,154);
  }
});

test('顺延日程 · 延会、缩短、急件换位，宽窄屏可中途折返',()=>{
  for(const mobile of [false,true]){
    const v=lib.agenda(null),s=v.state;
    v.resize(mobile?390:960);
    const press=(desktop,touch)=>tap(v,...(mobile?touch:desktop));
    const first=s=>s.result.tasks[0];
    assert.equal(first(s).start,null);
    v.down({x:mobile?105:256,y:mobile?301:370,id:9});v.up({id:9},true);
    assert.equal(s.step,0);
    press([256,370],[105,301]);assert.equal(first(s).start,690);
    press([270,370],[110,301]);assert.equal(first(s).start,720);
    assert.equal(s.result.busy[0].duration,90);run(v,30);
    press([135,324],[105,301]);assert.equal(first(s).start,600);
    assert.equal(first(s).duration,30);run(v,30);
    press([146,324],[115,301]);run(v,30);
    assert.equal(first(s).id,'rush');assert.equal(s.result.tasks[1].start,720);
    press([451,210],[378,207]);run(v,9);
    assert.equal(first(s).id,'draft');assert.equal(first(s).start,600);
    v.key('Escape');run(v,30);
    assert.equal(first(s).id,'rush');v.key('ArrowUp');run(v,30);
    assert.equal(s.result.tasks[1].id,'rush');assert.equal(s.result.tasks[1].start,720);
    assert.equal(s.plan.tasks.length,0);
  }
});

test('顺延日程 · 工时冲突保留原名，修正后提交一次，复开、编辑和撤销',()=>{
  const data=new Map(),store={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  const v=lib.agenda(store),s=v.state;
  v.key('n');v.key('Enter');v.key('ArrowRight');v.key('ArrowRight');
  for(let i=0;i<14;i++)v.key('ArrowDown');
  v.key('Enter');assert.equal(s.page,'hours');assert.match(s.error,/结束时间/);
  for(let i=0;i<3;i++)v.key('ArrowUp');
  v.key('Enter');v.key(' ');v.key('Enter');assert.match(s.error,/任务名称/);
  v.key('a',false,{metaKey:true});
  for(const k of '核对清单')v.key(k);
  v.key('Tab');v.key('3');run(v,30);v.key('Enter');
  assert.match(s.error,/最长空档 30 分钟/);assert.equal(s.plan.tasks.length,0);assert.equal(data.size,0);
  v.key('2');assert.equal(s.result.tasks[0].start,600);assert.equal(s.name,'核对清单');
  assert.equal(s.preview,true);assert.equal(data.size,0);
  tap(v,137,470);tap(v,137,470);assert.equal(s.plan.tasks.length,1);assert.equal(data.size,1);
  const loaded=lib.agenda(store,true);
  assert.equal(loaded.state.page,'day');assert.equal(loaded.state.result.tasks[0].duration,30);
  tap(loaded,225,222);loaded.key('a',false,{ctrlKey:true});
  for(const k of '清点库存')loaded.key(k);
  loaded.key('Tab');loaded.key('1');loaded.key('Enter');
  assert.equal(lib.agenda(store).state.plan.tasks[0].name,'清点库存');
  loaded.key('z');assert.equal(lib.agenda(store).state.plan.tasks[0].name,'核对清单');
});

test('顺延日程 · 关闭上午会议后改变空档，演练全程不写个人日历',()=>{
  const v=lib.agenda(undefined,true);
  v.key('n');v.key('1');v.key('Enter');v.key('Enter');v.key('草');v.key('稿');v.key('Enter');
  assert.equal(v.state.result.tasks[0].start,600);assert.equal(v.state.plan.tasks.length,0);
  v.key('Enter');assert.equal(v.state.plan.tasks[0].name,'草稿');assert.equal(v.state.mode,'memory');
  for(const width of [390,960]){
    const demo=lib.agenda(null);demo.resize(width);
    for(let i=0;i<1600;i++){
      const end=demo.replay(i);demo.tick(1/60);
      if(i===1198){assert.equal(demo.state.duration,15);assert.equal(demo.state.result.tasks[0].start,600);}
      if(i===1290){assert.equal(demo.state.duration,45);assert.equal(demo.state.result.tasks[0].start,690);assert.equal(demo.state.plan.tasks.length,0);}
      if(i===1599)assert.equal(end,true);
    }
    assert.equal(demo.state.page,'day');assert.equal(demo.state.mode,'sample');assert.equal(demo.state.plan.tasks.length,1);
    assert.equal(demo.state.result.tasks[0].name,'核对租约条款');
  }
});

test('顺延日程 · 名称停顿先看整小时，预排不落库，编辑反馈新旧时段',()=>{
  for(const width of [390,960])for(const reduced of [true,false]){
    const data=new Map(),store={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
    const v=lib.agenda(store,reduced),s=v.state;
    v.resize(width);v.key('n');v.key('Enter');v.key('Enter');
    for(const k of '核对租约条款'){v.key(k);run(v,9);assert.equal(s.preview,false);}
    run(v,43);assert.equal(s.preview,true);assert.equal(s.focus,true);
    assert.match(v.describe(),/60 分钟，紧接会后。核对租约条款 11:30 – 12:30/);
    v.key('Enter');assert.equal(s.focus,false);assert.equal(data.size,0);
    const press=(desktop,touch)=>tap(v,...(width===390?touch:desktop));
    press([103,357],[88,249]);assert.equal(s.result.tasks[0].start,600);run(v,7);
    press([237,357],[342,249]);assert.equal(s.result.tasks[0].start,690);
    assert.equal(s.duration,45);assert.equal(data.size,0);
    run(v,30);press([137,470],[95,410]);assert.match(v.describe(),/已加入当天日程/);
    run(v,30);press([256,376],[102,310]);run(v,30);press([258,228],[136,155]);
    run(v,30);v.key('1');run(v,30);press([137,470],[95,410]);
    assert.match(v.describe(),/已更新这项任务.*原时段 11:30 – 12:15，现时段 10:00 – 10:15/);
    assert.equal(lib.agenda(store).state.plan.tasks.length,1);
    v.key('z');assert.equal(lib.agenda(store).state.plan.tasks[0].duration,45);
  }
});

test('顺延日程 · 工时可直接点选，取消保留原值，短工时能恢复',()=>{
  for(const mobile of [false,true]){
    const v=lib.agenda(null),s=v.state;
    const press=(desktop,touch)=>tap(v,...(mobile?touch:desktop));
    v.resize(mobile?390:960);v.key('n');v.key('Enter');run(v,18);
    press([273,351],[215,283]);assert.equal(s.picker,'start');
    press([692,300],[359,301]);assert.equal(s.draft.start,600);
    press([588,351],[215,399]);v.key('ArrowLeft');v.key('Escape');
    assert.equal(s.draft.end,1020);
    press([588,351],[215,399]);assert.equal(s.picker,'end');
    press([480,354],[215,357]);assert.match(v.describe(),/工时 10:00 – 11:30/);
    press([199,487],[101,555]);run(v,36);
    assert.match(v.describe(),/最长空档 30 分钟/);
    press([199,630],[98,410]);
    assert.equal(s.preview,false);assert.equal(s.error,'');
    press([412,630],[285,410]);
    assert.equal(s.page,'hours');
    press([199,487],[101,555]);for(const k of '报表确认')v.key(k);run(v,50);
    press([237,357],[342,249]);run(v,30);press([137,470],[95,410]);
    assert.match(v.describe(),/待排.*最长空档 30 分钟/);assert.equal(s.plan.tasks.length,0);
    press([174,357],[215,249]);run(v,30);press([137,470],[95,410]);
    assert.match(v.describe(),/报表确认 10:00 – 10:30/);assert.equal(s.plan.tasks.length,1);
  }
});

test('顺延日程 · 预览展开期间点按、回车和跨按钮松开均不提交',()=>{
  for(const mobile of [false,true]){
    const v=lib.agenda(null),s=v.state;
    v.resize(mobile?390:960);v.key('n');v.key('Enter');v.key('Enter');
    for(const k of '起草提案')v.key(k);
    run(v,18);assert.match(v.describe(),/预览日程/);
    tap(v,...(mobile?[95,410]:[188,625]));v.key('Enter');
    assert.equal(s.plan.tasks.length,0);
    run(v,18);
    const p={id:3,x:mobile?95:137,y:mobile?410:470};
    v.down(p);run(v,15);v.up(p);
    assert.equal(s.plan.tasks.length,0);assert.match(v.describe(),/预览，确认后加入日程/);
    tap(v,...(mobile?[88,249]:[103,357]));run(v,8);
    tap(v,p.x,p.y);v.key('Enter');assert.equal(s.plan.tasks.length,0);
    run(v,23);tap(v,p.x,p.y);
    assert.equal(s.plan.tasks.length,1);assert.equal(s.plan.tasks[0].duration,15);
  }
});

test('顺延日程 · 取消团队日历释放 14:00，选回后重新避开预算复核',()=>{
  for(const mobile of [false,true])for(const selected of [false,true]){
    const v=lib.agenda(null),s=v.state;
    const press=(desktop,touch)=>tap(v,...(mobile?touch:desktop));
    v.resize(mobile?390:960);v.key('n');run(v,10);
    const capacity=s.result.capacity;
    press([139,464],[42,376]);
    assert.doesNotMatch(v.describe(),/预算复核/);
    assert.equal(s.result.capacity,capacity+30);assert.equal(s.plan.team,true);
    if(selected){
      run(v,45);press([139,464],[42,376]);
      assert.match(v.describe(),/预算复核/);
      assert.equal(s.result.capacity,capacity);
    }
    press([181,549],[87,486]);run(v,25);
    press([273,351],[215,283]);press([480,408],[215,413]);
    assert.equal(s.draft.start,840);
    v.key('Enter');v.key('访');v.key('谈');run(v,50);
    assert.equal(s.result.tasks[0].start,selected?870:840);
    assert.equal(s.plan.tasks.length,0);
    v.key('Enter');v.key('Enter');
    assert.equal(s.plan.team,selected);
    assert.equal(s.plan.tasks.length,1);
  }
});

test('榉木琴房 · 三机位逐键命中、实按回槌、跨镜独立松键和静音',()=>{
  for(const width of [1280,390]){
    const v=lib.actionkeys(),s=v.state;
    v.resize(width);
    for(const n of ['1','2','3']){
      v.key(n);
      let visible=0;
      for(const k of s.keys){
        const [x,y]=v.point(k.i);
        if(x<0||x>=v.w||y<0||y>=v.h)continue;
        assert.equal(v.hit({x,y}),k.i,k.name+' · '+width+' · '+n);
        visible++;
      }
      if(n==='2'&&width===1280)assert.equal(visible,88);
      else assert.ok(visible>=14);
    }
    const p=(id,i)=>{const [x,y]=v.point(i);return {id,x,y};};
    v.down(p(1,39));v.down(p(2,42));run(v,3);
    assert.ok(s.keys[39].depth>.95&&s.keys[42].hammer>.92);
    v.key('2');v.key('m');run(v,12);
    assert.ok(s.muted&&s.keys[42].hammer<.3&&s.keys[42].damper>.95);
    assert.equal(s.strikes,2);
    v.up({id:1});run(v,11);
    assert.equal(s.keys[39].depth,0);assert.equal(s.keys[39].damper,0);
    assert.equal(s.keys[42].depth,1);assert.equal(s.keys[42].damper,1);
    v.move(p(2,46));v.down(p(3,46));v.up(p(2,46),true);run(v,10);
    assert.equal(s.strikes,3);assert.equal(s.held.join(','),'46');
    v.key('m');v.key('a');v.key('a',true);assert.equal(s.strikes,4);
    v.release('a');v.blur();run(v,18);
    assert.ok(!s.held.length&&s.keys.every(k=>!k.down&&!k.damper&&!k.hammer&&!k.depth));
  }
});

test('榉木琴房 · 失误仅重试本项、夹具单指通关、真双指检查松键顺序',()=>{
  for(const width of [1280,390])for(const clamp of [false,true]){
    const v=lib.actionkeys(undefined,true),s=v.state;v.resize(width);
    tap(v,...v.control('test'));tap(v,...v.point(39));
    assert.equal(s.mode,'miss');assert.match(v.describe(),/按错了 C4，请试 D4/);
    tap(v,...v.control('reset'));
    tap(v,...v.point(41));assert.equal(s.step,1);
    v.key('e');run(v,14);v.release('e');
    assert.equal(s.mode,'miss');v.key('r');assert.equal(s.step,1);
    v.key('e');run(v,52);v.key('2');v.release('e');
    assert.equal(s.step,2);
    v.key('a');v.key('g');v.release('a');v.release('g');
    assert.equal(s.mode,'miss');tap(v,...v.control('reset'));assert.equal(s.step,2);
    if(clamp)tap(v,...v.control('clamp'));
    else v.key('a');
    assert.ok(s.keys[39].down);
    tap(v,...v.point(46));
    if(!clamp){assert.ok(s.keys[39].down);v.release('a');}
    assert.equal(s.mode,'won');assert.equal(s.held.length,0);
    tap(v,...v.control('free'));assert.equal(s.mode,'free');
    if(width===390){tap(v,...v.control('next'));v.key('a');assert.ok(s.keys[51].down);}
  }
});

test('榉木琴房 · 宽窄无声回放仍走同一套输入，结束后能直接接手',()=>{
  for(const width of [1280,390]){
    const v=lib.actionkeys(null),s=v.state;v.resize(width);
    for(let i=0;i<=1290;i++){
      assert.equal(v.replay(i),i===1290);v.tick(1/60);
      if(i===351)assert.equal(s.mode,'miss');
      if(i===492)assert.ok(s.view===1&&s.keys[42].damper===1);
      if(i===633)assert.equal(s.mode,'won');
      if(i===690)assert.equal(s.held.length,2);
      if(i===925)assert.ok(s.view===2&&s.keys[41].down);
    }
    assert.ok(!s.hands&&s.muted&&s.audio==='ready'&&!s.held.length);
    tap(v,...v.control('mute'));v.key('b');v.key('s');run(v,5);
    assert.ok(!s.muted&&s.hands&&s.keys[41].depth===1);
  }
});

test('榉木琴房 · 先后松开报告实际最后一键，失焦、退出和定格接手不虚报释放',()=>{
  const v=lib.actionkeys(),s=v.state;
  v.key('2');v.key('a');v.key('f');run(v,18);v.key('m');
  v.release('f');assert.match(v.describe(),/按住 C4/);
  v.release('a');assert.equal(s.released,39);assert.match(v.describe(),/静音。C4 已松开/);
  v.key('Escape');assert.equal(s.released,-1);assert.doesNotMatch(v.describe(),/已松开/);
  v.key('g');v.blur();assert.doesNotMatch(v.describe(),/已松开/);
  const mark=lib.actionkeys(null);
  for(let f=0;f<=493;f++){mark.replay(f);mark.tick(1/60);}
  mark.up({id:1});mark.up({id:2});
  assert.equal(mark.state.held.length,0);assert.doesNotMatch(mark.describe(),/已松开/);
  mark.key('e');run(mark,55);mark.release('e');
  assert.equal(mark.state.step,2);
});

test('风盐行囊可在悬印时换手，跨过格子不提前改序，松到占用格才交换',()=>{
  for(const mobile of [false,true]){
    const v=lib.satchel(null);v.resize(mobile?390:1280);
    const s=v.state,y=mobile?175:206,first=mobile?83:472,d=mobile?66:84;
    for(let i=0;i<=690;i++){v.replay(i);v.tick(1/60);}
    v.up({id:1});v.up({id:2});
    assert.equal(s.drag.from,0);assert.equal(s.drag.to,1);
    const hand={id:37,x:s.drag.x-d*.14,y:s.drag.y-d*(mobile?.49:.52)};
    v.down(hand);assert.equal(s.drag.to,1);v.move({id:37,x:first+3*d,y});
    assert.equal(s.drag.to,3);assert.equal(s.slots[0],'wind');
    v.up({id:5,x:first+d,y});assert.equal(s.turns,0);
    v.up({id:37,x:first+3*d,y});
    assert.deepEqual([...s.slots.slice(0,4)],[null,'salt',null,'wind']);
    tap(v,first+3*d,y);tap(v,first+d,y);
    assert.deepEqual([...s.slots.slice(0,4)],[null,'wind',null,'salt']);
    assert.equal(s.turns,2);v.key('z');assert.equal(s.slots[3],'wind');
    v.key('b');v.key('1');assert.equal(s.last,'');
    v.key('2');assert.equal(s.last,'salt');assert.equal(s.stage,'fog');assert.match(s.notice,/4 格风印/);
    v.key('4');assert.equal(s.stage,'clear');assert.equal(s.last,'wind');
    v.key('b');tap(v,first+3*d,y);tap(v,first+d,y);v.key('b');
    assert.ok(s.cooldown.salt>0);v.key('4');assert.match(s.notice,/冷却/);
    run(v,168);v.key('4');assert.equal(s.stage,'bridge');
    run(v,145);assert.equal(s.stage,'delivered');
    v.key('r');assert.equal(s.stage,'fog');assert.equal(s.slots[1],'wind');
    v.key('2');assert.equal(s.last,'wind');assert.equal(s.stage,'clear');
  }
});

test('风盐行囊长按后拖出、原位、触控取消、失焦与合包均不提交或穿透',()=>{
  const v=lib.satchel(null,true);v.resize(390);
  const a={x:83,y:175,id:7},b={x:149,y:175,id:7},s=v.state;
  v.key('b');tap(v,55,518);assert.equal(s.slots[0],null);
  v.key('e');v.key('e');
  for(const why of ['outside','same','cancel','blur','bag']){
    v.down(a);run(v,16);assert.equal(s.drag.from,0);v.move(b);
    if(why==='blur')v.blur();
    else if(why==='bag')v.key('b');
    else if(why==='same')v.up(a);
    else if(why==='outside')v.up({...b,x:120,y:739});
    else v.up(b,true);
    assert.equal(s.drag,null);assert.equal(s.last,'');assert.equal(s.turns,0);
    assert.deepEqual([...s.slots.slice(0,2)],['wind','salt']);
  }
  v.key('b');v.key('Enter');v.key('ArrowDown');v.key('Enter');
  assert.equal(s.slots[5],'wind');v.key('b');v.key('1');assert.equal(s.last,'');
});

test('风盐行囊从实景反向拾取，完整演示可在宽窄与减少动态下走到送达',()=>{
  const a=lib.satchel();tap(a,819,440);tap(a,442,420);
  assert.deepEqual([...a.state.slots.slice(0,2)],['salt','wind']);
  for(const reduced of [true,false])for(const width of [390,1280]){
    const v=lib.satchel(null,reduced);v.resize(width);
    for(let i=0;i<=1500;i++){
      const end=v.replay(i);v.tick(1/60);
      if(i===690)assert.equal(v.state.drag.to,1);
      if(i===708)assert.equal(v.state.slots[1],'wind');
      if(i===840||i===950)assert.equal(v.state.slots[3],'wind');
      if(i===1500)assert.ok(end);
    }
    assert.equal(v.state.stage,'delivered');assert.equal(v.state.drag,null);
    assert.deepEqual([...v.state.slots.slice(0,4)],['salt','wind',null,null]);
  }
});

test('风盐行囊跨过横竖格缝按最近格高亮，正中线沿用上格，松手位置决定最终落点',()=>{
  for(const mobile of [false,true]){
    const v=lib.satchel(),s=v.state;
    v.resize(mobile?390:1280);v.key('e');v.key('e');v.key('b');
    const x=mobile?83:472,y=mobile?175:206,d=mobile?66:84;
    const point=(col,row=0)=>({id:9,x:x+col*d,y:y+row*d});
    v.down(point(1));v.move(point(2));
    for(const [col,index] of [[2.48,2],[2.5,2],[2.51,3],[2.5,3],[2.49,2]]){
      v.move(point(col));assert.equal(s.drag.to,index);assert.doesNotMatch(v.describe(),/松手放回/);
      assert.equal(s.slots[1],'salt');
    }
    v.up(point(2.51));assert.equal(s.slots[3],'salt');
    v.down(point(3));v.move(point(3,.51));v.move(point(3,.5));assert.equal(s.drag.to,8);
    v.up(point(3,.5));assert.equal(s.slots[8],'salt');
    v.down(point(3,1));v.move(point(4,1));v.up(point(4.47,1));assert.equal(s.slots[8],'salt');
    v.down(point(3,1));v.move(point(0));v.up(point(.5));assert.equal(s.slots[0],'salt');
    assert.equal(s.slots[8],'wind');
  }
});

test('风盐行囊拾取和驱雾立即生效，完成反馈等图标落格、雾口显露',()=>{
  const v=lib.satchel(null),s=v.state;
  v.key('e');assert.equal(s.slots[0],'wind');assert.doesNotMatch(s.notice,/拾得/);
  run(v,20);assert.doesNotMatch(s.notice,/拾得/);
  run(v,8);assert.match(s.notice,/拾得风印/);
  v.key('1');assert.equal(s.stage,'clear');assert.match(s.notice,/正在驱雾/);
  run(v,13);assert.doesNotMatch(v.describe(),/盐雾已散/);
  run(v,10);assert.match(v.describe(),/盐雾已散/);
});

test('回声渡站 · 同一条折返路线只改停留时间，收桥落水与成功登船',()=>{
  for(const wait of [40,110]){
    const v=lib.echo(),s=v.state;
    tap(v,574,283);run(v,100+wait);assert.equal(s.player.pad,0);
    tap(v,335,386);run(v,105);v.key('r');
    assert.equal(s.echoes.length,1);assert.equal(s.frame,0);assert.equal(s.open,false);
    tap(v,1046,397);run(v,125);assert.ok(s.open);
    run(v,140);
    if(wait===40){
      assert.equal(s.mode,'failed');assert.match(s.reason,/收回/);
      v.key('q');assert.equal(s.mode,'ready');assert.equal(s.echoes.length,1);
      v.key('z');assert.equal(s.echoes.length,0);
    }else{
      assert.equal(s.mode,'won');assert.equal(s.best.length,1);
    }
  }
});

test('回声渡站 · 两轮复位、半秒同步、真实登船、撞艇与回看接手在两种视角一致',()=>{
  for(const width of [390,1280]){
    const v=lib.echo(null,width===390),s=v.state;v.resize(width);
    for(let n=0;n<=3135;n++){
      const end=v.replay(n);v.tick(1/60);
      if(n===403||n===973)assert.equal(s.mode,'won');
      if(n===759){assert.equal(s.player.charge,29);assert.equal(s.player.locked,false);}
      if(n===760){assert.equal(s.player.locked,true);assert.equal(s.open,false);}
      if(n===777)assert.equal(s.open,true);
      if(n===1660){assert.equal(s.echoes.length,1);assert.equal(s.frame,1);}
      if(n===1930){assert.equal(s.player.left,18);assert.equal(s.player.right,0);}
      if(n===2260){assert.equal(s.echoes.length,2);assert.equal(s.frame,1);}
      if(n===2434){assert.equal(s.count,2);assert.equal(s.player.pad,2);assert.equal(s.open,false);}
      if(n===2544){assert.equal(s.count,3);assert.ok(s.open);}
      if(n===2776){assert.equal(s.mode,'failed');assert.match(s.reason,/巡检艇/);}
      if(n===2830)assert.equal(s.mode,'review');
      if(n===2860){assert.equal(s.mode,'paused');assert.equal(s.frame,354);}
      if(n===3019){assert.equal(s.mode,'won');assert.equal(s.frame,474);assert.equal(s.best.length,3);}
      assert.equal(end,n===3135);
    }
  }
});

test('回声渡站 · 提前离开错过同步，锁桥后误船可保留两条回声，只重录最近一次',()=>{
  for(const early of [false,true]){
    const v=lib.echo(),s=v.state;
    for(let f=0;f<=2434;f++){v.replay(f);v.tick(1/60);}
    if(early)tap(v,1039,373);
    run(v,430);
    assert.equal(s.mode,'failed');assert.equal(s.open,!early);
    assert.match(s.reason,early?/同时亮起/:/没赶上/);
    const first=s.echoes[0];
    v.key('q');assert.equal(s.echoes.length,2);assert.equal(s.frame,0);
    v.key('z');assert.equal(s.echoes.length,1);assert.equal(s.echoes[0],first);
  }
});

test('回声渡站 · 失焦冻结脚步，取消留影不生效，通关后才可在本机重进下一站',()=>{
  const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  const v=lib.echo(storage),s=v.state;
  v.key('2');assert.equal(s.level,0);
  v.key('d');run(v,25);v.blur();run(v,85);assert.equal(s.frame,25);
  v.key(' ');const x=s.player.x;run(v,18);assert.equal(s.player.x,x);
  v.key('q');tap(v,574,283);run(v,110);
  v.down({x:1135,y:650,id:2});v.up({x:1135,y:650,id:2},true);
  assert.equal(s.echoes.length,0);assert.equal(data.size,0);
  tap(v,1135,650);tap(v,1046,397);run(v,260);assert.equal(s.mode,'won');
  const again=lib.echo(storage);again.key('2');assert.equal(again.state.level,1);
  assert.equal(lib.echo(null).state.best.length,0);
});

test('回声渡站 · 主按钮能去踩 C，半桥与转动时不催登船，到位后一帧切换',()=>{
  for(const width of [390,1280]){
    const v=lib.echo(null),s=v.state;v.resize(width);
    const primary=()=>v.buttons().find(b=>b.slot===2);
    const press=()=>{const b=primary();tap(v,b.x+b.width/2,b.y+b.height/2);};
    for(let n=0;n<=2260;n++){
      v.replay(n);v.tick(1/60);
      if(n===640)assert.equal(primary().text,'踩亮 B');
      if(n===760||n===776)assert.equal(primary().text,'正在接桥');
      if(n===777)assert.equal(primary().text,'去登船');
      if(n===1318)assert.ok(s.player.rest>0&&s.player.rest<1);
      if(n===1329)assert.equal(s.player.rest,1);
      if(primary().id==='sail')assert.ok(s.open);
    }
    assert.equal(s.count,0);assert.equal(primary().text,'踩亮 C');
    press();run(v,130);
    assert.equal(s.player.pad,2);assert.equal(primary().text,'等回声到位');
    run(v,107);assert.equal(s.player.charge,1);assert.equal(primary().text,'保持半秒');
    run(v,29);assert.ok(s.player.locked);assert.equal(primary().text,'正在接桥');
    run(v,16);assert.equal(s.player.right,17);assert.equal(primary().enabled,false);
    assert.doesNotMatch(v.describe(),/栈桥接通|登船/);
    press();run(v,1);assert.ok(s.open);assert.equal(primary().text,'去登船');
    assert.match(v.describe(),/栈桥接通/);assert.equal(s.player.pad,2);
    press();run(v,150);assert.equal(s.mode,'won');
  }
});

test('回声渡站 · 初潮本人只能预备，回声接替并且桥板到位才可通行',()=>{
  for(const width of [390,1280]){
    const v=lib.echo(null),s=v.state;v.resize(width);
    const primary=()=>v.buttons().find(b=>b.slot===2);
    tap(v,...(width===390?[142,353]:[574,283]));run(v,130);
    assert.equal(s.player.left,18);assert.equal(s.player.right,18);
    assert.equal(s.open,false);assert.equal(primary().text,'留影');
    assert.match(v.describe(),/黄灯待命/);
    v.key('r');run(v,99);
    assert.equal(s.ghosts[0].pad,0);assert.equal(s.open,false);
    run(v,1);assert.equal(s.open,true);assert.equal(primary().text,'去登船');
  }
});

test('回声渡站 · 记录旧撞艇点，绿线起止两侧实际出发可验证，5.9 秒能从主按钮登船',()=>{
  for(const frame of [304,305,337,338,354,418,419,432]){
    const v=lib.echo(null),s=v.state;
    for(let n=0;n<=2776;n++){v.replay(n);v.tick(1/60);}
    assert.equal(s.lastHit.frame,517);assert.equal(s.lastHit.depart,432);
    const safe=s.safeStarts[frame];
    tap(v,130+440*frame/600,646);
    assert.equal(s.frame,frame);assert.equal(s.mode,'paused');
    assert.equal(v.buttons().find(b=>b.slot===2).text==='此刻登船',safe);
    if(frame===354){
      assert.match(v.describe(),/提前 1.3 秒/);tap(v,1135,650);
    }else tap(v,1039,373);
    run(v,165);
    assert.equal(s.mode,safe?'won':'failed','出发帧 '+frame);
    if(safe)assert.equal(s.lastHit.frame,517);
    else assert.match(s.reason,/撞上/);
  }
});

test('回声渡站 · 撞艇后从第 7.3 秒拖回第 5.9 秒，提示与两端显示精度一致',()=>{
  const v=lib.echo(null),s=v.state;
  lib.jumpToMoment('echo',v,9);run(v,3);
  assert.equal(s.frame,435);
  tap(v,1039,373);run(v,120);
  assert.equal(s.mode,'failed');assert.equal(s.lastHit.depart,435);
  tap(v,390,646);
  assert.equal(s.frame,355);assert.match(v.describe(),/提前 1.4 秒/);
  tap(v,1039,373);run(v,150);
  assert.equal(s.mode,'won');assert.equal(s.echoes.length,2);
});

test('双港调度 · 宽窄屏确认修桥只收一次造价，取消与拖图都不付费',()=>{
  for(const width of [1280,390]){
    const v=lib.isles(null,true),s=v.state;
    v.resize(width);
    const select=width===390?[319,663]:[729,657];
    const confirm=width===390?[284,728]:[980,657];
    const cancel=width===390?[77,728]:[858,657];
    const map=width===390?[292,332]:[460,257];
    v.down({x:map[0],y:map[1],id:5});
    v.move({x:map[0]+37,y:map[1]-12,id:5});
    v.up({x:map[0]+37,y:map[1]-12,id:5});
    assert.equal(s.preview,false);
    v.key('0');tap(v,...map);
    assert.match(v.describe(),/确认修桥扣60/);v.key('Escape');
    tap(v,...select);assert.equal(s.preview,true);
    v.down({x:confirm[0],y:confirm[1],id:3});v.up({id:3},true);
    assert.equal(s.game.builtBy,-1);tap(v,...cancel);
    assert.equal(s.preview,false);assert.equal(s.game.trains[0].money,120);
    tap(v,...select);tap(v,...confirm);tap(v,...select);
    assert.equal(s.game.builtBy,0);assert.equal(s.game.trains[0].money,60);
    assert.equal(s.game.trains[0].via,1);assert.equal(s.game.phase,'ready');
    v.key('m');assert.equal(s.link,'solo');
  }
});
test('双港调度 · 抢桥受阻后改道、原地等候和撤回货单得到不同结果',()=>{
  for(const action of ['detour','wait','recall']){
    const v=lib.isles(),s=v.state,[r,b]=s.game.trains;
    tap(v,941,657);run(v,72);
    assert.equal(r.phase,'wait');assert.equal(b.phase,'run');
    v.key('p');const d=b.d;run(v,30);assert.equal(b.d,d);
    v.key('p');
    if(action==='detour'){v.key('2');v.key('Enter');}
    if(action==='recall'){v.key('Enter');assert.equal(r.phase,'hold');v.key('Escape');}
    run(v,90);
    assert.equal(r.phase,action==='detour'?'run':action==='wait'?'wait':'dock');
    assert.equal(r.count,0);
    run(v,325);
    assert.equal(b.count,1);assert.equal(b.money,260);
    assert.equal(r.count,action==='detour'?1:0);
    assert.equal(r.money,action==='detour'?200:120);
    if(action==='wait'){run(v,200);assert.equal(r.count,1);assert.equal(r.money,260);}
    v.key('r');assert.match(v.describe(),/确认重开/);
    v.key('r');assert.equal(s.game.phase,'ready');assert.equal(s.game.builtBy,-1);
  }
});
test('双港调度 · 演示首轮分流、返程排队、三次结算，停发会输且可重开',()=>{
  for(const width of [390,1280]){
    const v=lib.isles(null),s=v.state;v.resize(width);
    for(let f=0;f<=1665;f++){
      const end=v.replay(f);v.tick(1/60);
      const [r,b]=s.game.trains;
      if(f===202){assert.equal(s.preview,true);assert.equal(r.phase,'wait');}
      if(f===311){assert.equal(r.via,1);assert.equal(b.via,0);assert.ok(r.d>300&&b.d>300);}
      if(f===634){assert.equal(r.count,1);assert.equal(r.money,200);}
      if(f===803){assert.equal(b.phase,'wait');assert.equal(r.phase,'run');}
      if(f===1665)assert.equal(end,true);
    }
    assert.equal(s.game.winner,0);assert.equal(s.game.trains[0].money,480);
    v.key('Enter');v.key('Enter');run(v,2400);
    assert.equal(s.game.winner,1);assert.equal(s.game.trains[0].count,1);
    v.key('Enter');assert.equal(s.game.phase,'ready');
  }
});
test('双港调度 · 过岔后让行位置只读，跟车与收货站独立，交还区段后显示入站',()=>{
  for(const width of [1280,390]){
    const v=lib.isles(),s=v.state,[r,b]=s.game.trains;v.resize(width);
    const follow=width===390?[363,602]:[1175,657],primary=width===390?[215,728]:[941,657];
    tap(v,...primary);run(v,170);
    assert.equal(r.phase,'wait');
    v.key('2');v.key('Enter');run(v,180);
    assert.equal(r.phase,'run');assert.ok(r.d>163);
    tap(v,...primary);assert.equal(s.station,-1);
    tap(v,...follow);assert.equal(s.station,0);
    run(v,145);v.key('d');assert.equal(s.station,1);
    run(v,195);
    assert.equal(b.via,1);
    assert.match(v.describe(),/已过灯塔线 · 驶入白沙/);
    assert.equal(r.money,60);assert.equal(b.money,260);
    tap(v,...primary);assert.equal(s.station,1);
    run(v,60);assert.equal(r.money,200);
  }
});
test('双港调度 · 同机重开双方确认，撤回、拒绝及掉线均保留进度',async()=>{
  const game=vm.runInNewContext('('+lib.isles.toString()+')',{
    ...vm.runInContext('({mix,clamp})',lib),window:new EventTarget(),BroadcastChannel,setInterval,clearInterval
  });
  const join=()=>{
    const v=game();
    const detach=v.attach(new EventTarget(),()=>{});
    v.key('m');return {v,detach};
  };
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  let red=join(),blue;
  const both=async text=>{
    for(let n=0;n<150;n++){
      if([red,blue].every(p=>p.v.describe().includes(text)))return;
      await wait(10);
    }
    assert.fail(text+' 同步失败，'+red.v.describe()+' / '+blue.v.describe());
  };
  try{
    await wait(6);blue=join();await both('同机双人');
    assert.equal(red.v.state.me,0);assert.equal(blue.v.state.me,1);
    red.v.key('2');blue.v.key('2');red.v.key('Enter');blue.v.key('Enter');
    await both('红隼已修桥');
    red.v.key('Enter');await wait(105);blue.v.key('p');await both('已暂停');
    const before=JSON.stringify(red.v.state.game.trains);
    assert.ok(red.v.state.game.trains[0].d>0);
    blue.v.key('r');await both('蓝鲸请求重开');
    assert.match(red.v.describe(),/R 同意重开，Esc 拒绝/);
    assert.match(blue.v.describe(),/Esc 撤回申请/);
    blue.v.key('r');blue.v.key('Enter');red.v.key('p');await wait(30);
    await both('蓝鲸请求重开');await both('已暂停');
    red.v.key('Escape');await both('红隼已拒绝重开');
    for(const v of [red.v,blue.v])assert.equal(JSON.stringify(v.state.game.trains),before);
    red.v.key('r');await both('红隼请求重开');
    red.v.key('Escape');await both('红隼已撤回重开申请');
    blue.v.key('r');await both('蓝鲸请求重开');
    blue.detach();
    for(let n=0;n<150&&red.v.state.link==='paired';n++)await wait(10);
    assert.equal(red.v.state.game.restartBy,-1);assert.equal(red.v.state.link,'waiting');
    blue=join();await both('同机双人');await both('已暂停');
    for(const v of [red.v,blue.v]){
      assert.equal(v.state.game.restartBy,-1);
      assert.equal(JSON.stringify(v.state.game.trains),before);
      assert.equal(v.state.game.builtBy,0);
    }
    red.v.key('p');await wait(50);blue.v.key('r');await both('蓝鲸请求重开');
    const frozen=red.v.state.game.time;await wait(120);
    assert.equal(red.v.state.game.time,frozen);
    red.v.key('r');await both('双方已同意重开');
    await both('灯塔线未接通');await both('红隼交付0批，余额120');await both('蓝鲸交付0批，余额120');
    assert.equal(red.v.state.game.round,1);assert.equal(blue.v.state.game.round,1);
    blue.v.resize(390);
    tap(red.v,1229,47);await both('红隼请求重开');
    tap(blue.v,124,403);await both('蓝鲸已拒绝重开');
    assert.equal(red.v.state.game.round,1);
    tap(red.v,1229,47);await both('红隼请求重开');
    tap(blue.v,306,403);await both('双方已同意重开');
    assert.equal(red.v.state.game.round,2);assert.equal(blue.v.state.game.round,2);
  }finally{red.detach();blue?.detach();}
});
test('双港调度 · 从补桥接手，第三趟直桥车尾来不及通过时停在共用岔口',()=>{
  for(const width of [1280,390]){
    const v=lib.isles(null),s=v.state,[r,b]=s.game.trains;v.resize(width);
    lib.jumpToMoment('isles',v,3);
    assert.equal(s.preview,true);run(v,52);v.key('Enter');
    const arrive=count=>{
      for(let f=0;f<650&&r.count<count;f++)run(v,1);
      assert.equal(r.count,count);
    };
    arrive(1);run(v,55);v.key('1');v.key('Enter');
    arrive(2);run(v,25);v.key('Enter');run(v,64);
    assert.equal(b.count,2);assert.equal(r.via,0);assert.equal(b.via,1);
    assert.equal(r.phase,'wait');assert.match(v.describe(),/共用岔口/);
    const stop=r.d;
    v.key('f');run(v,103);
    assert.ok(b.d>770&&b.d<785);
    assert.equal(r.d,stop);assert.equal(r.money,340);
    run(v,90);assert.equal(r.d,stop);
    run(v,15);assert.equal(r.phase,'run');assert.ok(r.d>stop);
    run(v,65);assert.equal(s.game.winner,1);assert.equal(b.money,540);

    const fast=lib.isles(null);fast.resize(width);
    lib.jumpToMoment('isles',fast,3);
    fast.key('Enter');run(fast,90);
    const [red,blue]=fast.state.game.trains;
    assert.equal(red.via,1);assert.equal(blue.via,0);
    assert.ok(red.d>stop&&blue.d>stop);
  }
});

test('双港调度 · 单人局误点重开后可保留原进度，暂停状态、桥和货单均不变',()=>{
  for(const mobile of [false,true]){
    const v=lib.isles(null),s=v.state;
    v.resize(mobile?390:1280);
    lib.jumpToMoment('isles',v,5);
    const clock=s.game.time,train=s.game.trains[0],distance=train.d;
    assert.equal(train.money,200);assert.equal(s.game.builtBy,0);
    const reset=()=>tap(v,...(mobile?[391,35]:[1229,47]));
    reset();run(v,90);assert.equal(s.game.time,clock);
    assert.match(v.describe(),/Esc 保留本局/);
    tap(v,...(mobile?[124,403]:[532,423]));
    assert.equal(s.game.restartBy,-1);assert.equal(train.d,distance);
    assert.equal(s.game.builtBy,0);assert.equal(train.money,200);
    v.key('p');reset();v.key('Escape');assert.equal(s.game.phase,'paused');
    reset();tap(v,...(mobile?[306,403]:[748,423]));
    assert.equal(s.game.phase,'ready');assert.equal(s.game.builtBy,-1);assert.equal(s.game.trains[0].money,120);
  }
});

test('晚霞泊车在空位上选车，点邻车保留原选，拖开或取消不误调头',()=>{
  const v=lib.park(null,false);
  tap(v,239,366);assert.match(v.describe(),/已占用/);assert.equal(v.state.slot,-1);
  tap(v,483,268);run(v,65);assert.match(v.describe(),/预览，A 位，车头朝内/);
  tap(v,289,386);assert.match(v.describe(),/已占用/);assert.equal(v.state.slot,0);
  v.down({id:1,x:637,y:340});v.move({id:1,x:580,y:340});v.up({id:1});
  v.down({id:1,x:637,y:340});v.up({id:1},true);assert.equal(v.state.out,false);
  tap(v,637,340);run(v,52);assert.equal(v.state.out,true);
  tap(v,637,340);run(v,52);assert.equal(v.state.out,false);
});

test('晚霞泊车在两排分别前进、倒入，停稳时车身中心和车头方向均正确',()=>{
  for(const slot of [0,1])for(const out of [false,true]){
    const v=lib.park(null,false);v.key(String(1+slot));if(out)v.key('f');v.key('Enter');
    run(v,278);assert.equal(v.state.gear,out?'R':'D');
    run(v,330);assert.match(v.describe(),/已停稳/);
    const p=v.state.vehicle;
    assert.ok(Math.hypot(p.x-slot*12.4,p.z-slot*3)<1e-6);
    assert.equal(Math.sign(Math.cos(p.yaw)),(slot?-1:1)*(out?1:-1));
    assert.equal(Math.abs(p.steer),0);assert.equal(v.state.playing,false);
    v.key(' ');run(v,615);assert.equal(v.state.phase,'aim');
    assert.ok(Math.hypot(v.state.vehicle.x-6.2,v.state.vehicle.z-13.1)<1e-6);
  }
});

test('晚霞泊车从俯视回拖到跟车，取消恢复原姿态，失焦后明确继续',()=>{
  const v=lib.park(null,false);v.key('1');v.key('F');v.key('Enter');run(v,274);
  const was=v.state.time,pose=v.state.vehicle;
  assert.equal(v.state.camera,'俯视');assert.equal(v.state.gear,'R');
  v.down({id:7,x:578,y:667});v.move({id:7,x:543,y:667});
  assert.equal(v.state.camera,'跟车');assert.equal(v.state.gear,'D');
  v.up({id:7},true);assert.equal(v.state.time,was);assert.deepEqual(v.state.vehicle,pose);
  run(v,32);assert.equal(v.state.time,was);
  v.key(' ');run(v,5);v.blur();const stop=v.state.time;run(v,21);assert.equal(v.state.time,stop);
  v.key(' ');run(v,41);assert.equal(v.state.camera,'入位');
  v.key('r');run(v,41);assert.ok(Math.abs(v.state.time-stop)<1e-6);
});

test('晚霞泊车在窄屏仅用触点暂停、拖动、重新选右侧车位',()=>{
  const v=lib.park(null,false);v.resize(390);
  tap(v,102,295);run(v,66);tap(v,334,338);assert.match(v.describe(),/已占用/);
  tap(v,190,355);run(v,53);tap(v,302,680);run(v,277);
  tap(v,44,680);assert.match(v.describe(),/已暂停/);
  v.down({id:2,x:138,y:680});v.move({id:2,x:119,y:680});v.up({id:2});
  assert.equal(v.state.camera,'跟车');assert.equal(v.state.playing,false);
  tap(v,44,680);run(v,410);assert.match(v.describe(),/已停稳/);
  tap(v,348,680);tap(v,313,325);run(v,74);
  assert.match(v.describe(),/B 位，车头朝内/);
  tap(v,302,680);run(v,555);assert.match(v.describe(),/已停稳/);
});

test('晚霞泊车可在回放第 8.62 秒交接，步退跨换挡点后再倒入',()=>{
  for(const width of [390,1280]){
    const v=lib.park(null,false);v.resize(width);jumpToMoment('park',v,6);
    assert.match(v.describe(),/俯视，A 位，车头朝外，R 挡/);const then=v.state.vehicle;
    v.key('ArrowLeft');v.key('ArrowLeft');assert.equal(v.state.gear,'D');
    v.key('ArrowRight');v.key('ArrowRight');assert.deepEqual(v.state.vehicle,then);
    v.resize(width===390?1280:390);assert.deepEqual(v.state.vehicle,then);
    v.key(' ');run(v,304);assert.match(v.describe(),/已停稳/);
  }
});

test('晚霞泊车在驶出当下切挡，首帧车轮转动，重播则从起点出发',()=>{
  for(const [w,play,again,y] of [[1280,407,814,667],[390,44,290,680]]){
    for(const [key,out] of [['1',true],['2',false]]){
      const v=lib.park(null,false);v.resize(w);
      v.key(key);if(out)v.key('f');v.key('Enter');run(v,605);
      const parked=v.state.vehicle;
      assert.equal(parked.gear,'P');
      tap(v,play,y);
      const gear=out?'D':'R',depart=v.state.vehicle;
      assert.equal(depart.gear,gear);assert.match(v.describe(),/正在驶出/);
      assert.equal(depart.x,parked.x);assert.equal(depart.z,parked.z);assert.equal(depart.roll,parked.roll);
      run(v,1);assert.notEqual(v.state.vehicle.roll,parked.roll);
      run(v,28);
      const rolling=v.state.vehicle;
      assert.equal(rolling.gear,gear);
      assert.ok(Math.hypot(rolling.x-parked.x,rolling.z-parked.z)>.18);
      v.key('r');run(v,105);assert.match(v.describe(),/已停稳/);
      tap(v,again,y);assert.equal(v.state.time,0);assert.equal(v.state.rate,1);
      assert.equal(v.state.gear,'D');assert.equal(v.state.playing,true);
      run(v,605);v.key('r');assert.equal(v.state.gear,gear);assert.match(v.describe(),/正在驶出/);
    }
  }
});

test('晚霞泊车在出发前预告弯道，驶过车位、停下换挡和倒入各自与轮向同步',()=>{
  for(const slot of ['1','2']){
    const v=lib.park(null,false);v.key(slot);run(v,65);v.key('f');
    run(v,24);assert.doesNotMatch(v.describe(),/路线预览/);
    run(v,51);assert.match(v.describe(),/路线预览，先驶过车位再倒入/);
    const before=v.state.vehicle;
    run(v,35);assert.deepEqual(v.state.vehicle,before);
    v.key('Enter');run(v,202);
    assert.match(v.describe(),/跟车，.*D 挡，.*正在驶过/);
    const passing=v.state.vehicle;run(v,17);
    assert.match(v.describe(),/俯视，.*D 挡，.*正在驶过/);
    assert.ok(v.state.vehicle.roll>passing.roll);
    run(v,35);assert.match(v.describe(),/R 挡，.*准备倒入/);
    const shift=v.state.vehicle;run(v,7);assert.equal(v.state.vehicle.roll,shift.roll);
    run(v,21);assert.match(v.describe(),/R 挡，.*正在倒入/);
    assert.ok(v.state.vehicle.roll<shift.roll);
    v.key('Escape');v.key(slot);run(v,112);
    assert.doesNotMatch(v.describe(),/路线预览/);
    v.key('Enter');run(v,212);assert.match(v.describe(),/D 挡，.*正在驶入/);
  }
});

test('晚霞泊车按住窄屏滑块分辨换挡前后，放手停住，取消、失焦和旋转恢复原帧',()=>{
  const v=lib.park(null,false);v.resize(390);
  tap(v,102,295);run(v,66);tap(v,190,355);run(v,78);tap(v,302,680);run(v,277);
  tap(v,44,680);
  const old=v.state.time,pose=v.state.vehicle;
  const p=x=>({x,y:680,id:5});
  v.down(p(138));run(v,7);assert.equal(v.state.time,old);
  v.move(p(125));assert.match(v.describe(),/俯视，.*R 挡，.*精调，换挡后/);
  v.move(p(119));assert.match(v.describe(),/俯视，.*D 挡，.*精调，换挡前/);
  const at=v.state.time;assert.ok(at>4.18&&at<4.21);
  v.move(p(120));assert.equal(v.state.time,at);
  v.down({id:6,x:45,y:680});v.up({id:6});assert.equal(v.state.time,at);
  v.up({id:5},true);assert.deepEqual(v.state.vehicle,pose);
  for(const method of ['blur','resize','release']){
    v.down(p(138));run(v,7);v.move(p(119));
    if(method==='blur')v.blur();
    else if(method==='resize'){v.resize(1280);v.resize(390);}
    else v.up({id:5});
    run(v,24);assert.equal(v.state.playing,false);
    assert.equal(v.state.time,method==='release'?at:old);
    assert.doesNotMatch(v.describe(),/精调/);
  }
  assert.match(v.describe(),/D 挡，4\.19 秒，已暂停，换挡前/);
  v.down(p(133));run(v,8);v.move(p(136));v.up({id:5});
  assert.match(v.describe(),/R 挡，4\.21 秒，已暂停，换挡后/);
  tap(v,44,680);run(v,19);assert.match(v.describe(),/R 挡，.*正在倒入/);
});

test('林间一笔 · 空处不落笔，抬高后在视口外松手仍能整笔撤销',()=>{
  const v=lib.terra(null),s=v.state,initial=s.land.height.slice();
  tap(v,630,85);assert.equal(s.land.stroke,0);
  v.down({x:822,y:218,id:1});v.move({x:915,y:221,id:1});v.up({x:1057,y:230,id:1});
  assert.equal(s.land.stroke,1);assert.ok(s.land.maxHeight>7);
  const ridge=s.land.height.slice();
  v.key('z');assert.deepEqual(s.land.height,initial);
  v.key('y');assert.deepEqual(s.land.height,ridge);
  v.key('2');tap(v,613,350);assert.ok(s.land.road>0);assert.deepEqual(s.land.height,ridge);
});

test('林间一笔 · 竖屏取消未交笔，次指不换工具，原路可重画',()=>{
  const v=lib.terra(null);v.resize(390);
  const s=v.state;
  tap(v,86,545);
  for(const stop of ['cancel','blur','Escape']){
    v.down({id:1,x:143,y:404});v.move({id:1,x:232,y:304});
    v.down({id:2,x:194,y:545});v.up({id:2});
    assert.ok(s.land.road>0);assert.equal(s.tool,1);
    if(stop==='cancel')v.up({id:1},true);else if(stop==='blur')v.blur();else v.key(stop);
    assert.equal(s.land.stroke,0);assert.equal(s.land.road,0);
  }
  v.down({id:1,x:143,y:404});v.move({id:1,x:232,y:304});v.up({id:1,x:194,y:250});
  assert.ok(s.land.road>750);assert.equal(s.land.stroke,1);
  tap(v,112,26);assert.equal(s.land.road,0);tap(v,156,26);assert.ok(s.land.road>750);
});

test('林间一笔 · 双布局从右坡接手，撤销重做核对整张草簇掩码与原路',()=>{
  let original;
  for(const width of [1280,390]){
    const v=lib.terra(null);v.resize(width);jumpToMoment('terra',v,4);
    const s=v.state,l=s.land;
    assert.equal(s.tool,2);assert.equal(l.stroke,3);assert.ok(l.grassCount>3500);
    if(original)assert.deepEqual(l.grass,original);else original=l.grass.slice();
    const [x,y,X,Y]=width===1280?[944,408,520,328]:[363,343,146,302];
    v.down({id:1,x,y});v.move({id:1,x:X,y:Y});v.up({id:1});
    const grown=s.land.grass.slice();
    assert.ok(s.land.grassCount>l.grassCount+1000);assert.equal(s.land.stroke,4);
    assert.deepEqual(s.land.soil,l.soil);assert.deepEqual(s.land.height,l.height);
    v.key('z');assert.deepEqual(s.land.grass,original);assert.equal(s.land.stroke,3);
    v.key('y');assert.deepEqual(s.land.grass,grown);
    v.key('z');v.key('5');tap(v,x,y);v.key('y');assert.match(v.describe(),/没有可重做/);
  }
});

test('林间一笔 · 移栽、树高和移除各记一笔，水面拒绝单株',()=>{
  const v=lib.terra(null),s=v.state;
  tap(v,274,620);tap(v,532,296);assert.equal(s.land.trees.length,1);
  const oak=s.land.trees[0];
  v.down({id:1,x:532,y:296});v.move({id:1,x:713,y:355});v.up({id:1});
  assert.equal(s.land.trees.length,1);assert.notEqual(s.land.trees[0].x,oak.x);
  tap(v,1254,606);assert.ok(s.land.trees[0].scale>1.5);
  tap(v,1113,660);assert.equal(s.land.trees.length,0);
  for(let i=0;i<3;i++)v.key('z');
  assert.deepEqual(s.land.trees[0],oak);
  v.key('5');tap(v,532,296);assert.ok(s.land.water>0);assert.equal(s.land.trees.length,0);
  tap(v,274,620);tap(v,532,296);assert.match(v.describe(),/水面不能种树/);
  v.key('z');assert.equal(s.land.water,0);assert.deepEqual(s.land.trees[0],oak);
});

test('林间一笔 · 批量种植和局部擦除都保留可恢复的树种、方向与位置',()=>{
  const v=lib.terra(null);jumpToMoment('terra',v,8);
  const s=v.state,trees=s.land.trees;
  assert.ok(trees.length>45);assert.ok(trees.slice(3).every(t=>t.type===3));
  // The return stroke continues over the far bank. Its two rows must be editable together.
  const bank=trees.filter(t=>t.type===3&&t.x>18&&t.z>-25);
  assert.ok(bank.some(t=>t.z<-15)&&bank.some(t=>t.z>-10));
  v.key('z');assert.equal(s.land.trees.length,3);v.key('y');
  assert.deepEqual(s.land.trees,trees);
  v.key('6');tap(v,531,296);
  assert.ok(s.land.trees.length<trees.length&&s.land.trees.length>35);
  v.key('z');assert.deepEqual(s.land.trees,trees);
});

test('林间一笔 · 视角与光照不计入笔画，切换尺寸保留编辑',()=>{
  const v=lib.terra(null),s=v.state;
  v.key('3');tap(v,691,335);const count=s.land.grassCount;
  v.key('l');assert.match(v.describe(),/斜阳/);v.key('l');assert.match(v.describe(),/晨雾/);
  v.key('7');const a=s.camera.yaw;
  v.down({id:1,x:610,y:290});v.up({id:1,x:820,y:335});
  assert.notEqual(s.camera.yaw,a);v.key('r');assert.equal(s.camera.yaw,a);
  v.resize(390);tap(v,204,21);assert.equal(s.grid,false);
  assert.equal(s.land.stroke,1);assert.equal(s.land.grassCount,count);
});

test('林间一笔 · 从回放进入林间后可接管行走，返回编辑仍是原地块',()=>{
  const v=lib.terra(null);v.resize(390);
  let frame=0,edited;
  while(frame<2100){
    const done=replay('terra',v,frame++);v.tick(1/60);
    if(!v.state.walk)edited=v.state.land;
    if(done)break;
  }
  assert.ok(frame<2100);
  const s=v.state,l=s.land;
  assert.ok(s.walk.auto&&s.walk.travel>5);assert.ok(l.water>0&&l.trees.length>50);
  assert.equal(l,edited);
  const x=s.walk.x,z=s.walk.z;
  v.down({id:1,x:74,y:674});v.move({id:1,x:74,y:630});run(v,30);v.up({id:1});
  assert.ok(!s.walk.auto);assert.ok(Math.hypot(s.walk.x-x,s.walk.z-z)>1);
  tap(v,64,37);assert.equal(s.mode,'edit');assert.deepEqual(s.land.trees,l.trees);
  v.resize(1280);v.key('Enter');run(v,60);
  assert.ok(s.walk.enter>0&&s.walk.enter<1);assert.equal(s.walk.travel,0);
  run(v,30);const first=s.walk.travel;
  assert.ok(first>0&&first<.24);
  run(v,30);assert.ok(s.walk.travel-first>.65);
  v.key(' ');const stopped=s.walk.travel;run(v,15);assert.equal(s.walk.travel,stopped);
  v.key('Escape');assert.equal(s.land,edited);
  v.key('z');assert.equal(s.land.trees.length,l.trees.length-1);
});

test('林间一笔 · 首按轻抬，拖动累积，取消与重做均恢复对应的完整坡面',()=>{
  const v=lib.terra(null),s=v.state;
  const start={id:1,x:914,y:213},end={id:1,x:709,y:209};
  const original=s.land.height.slice();
  const lift=()=>{
    const maximum=s.land.height.reduce((d,y,k)=>Math.max(d,y-original[k]),0);
    assert.match(v.describe(),/原高 [\d.]+ m，落点 [\d.]+ m/);
    return maximum;
  };
  v.down(start);
  assert.ok(lift()>.5&&lift()<1.1);
  v.move({id:1,x:811,y:207});
  const middle=lift();
  assert.ok(middle>2&&middle<6);
  v.move(end);
  assert.ok(lift()>middle&&lift()>6);
  v.up(end,true);assert.deepEqual(s.land.height,original);assert.equal(s.land.stroke,0);
  v.down(start);v.up(end);
  const ridge=s.land.height.slice();assert.equal(s.land.stroke,1);
  v.key('z');assert.deepEqual(s.land.height,original);
  v.key('y');assert.deepEqual(s.land.height,ridge);
});

test('溪岸四时 · 晴冬积雪不触发降雪，换春季仍可单独下雪',()=>{
  const v=lib.brook(null,false);
  tap(v,435,600);run(v,67);
  assert.match(v.describe(),/冬季.*晴天.*屋顶和桥面积雪/);
  assert.equal(v.state.sky[3],0);
  tap(v,627,600);tap(v,222,600);run(v,70);
  assert.match(v.describe(),/春季.*飘雪.*花树盛开/);
  assert.equal(v.state.leaves[3],0);
  assert.equal(v.state.sky[3],1);
});

test('溪岸四时 · 移镜途中反向拖转，失焦后不回弹，再选同一机位复位',()=>{
  const v=lib.brook(null,false);
  v.key('f');run(v,27);
  const mid=v.state.cam.slice();
  v.down({id:1,x:320,y:179});run(v,21);
  assert.deepEqual(v.state.cam,mid);
  v.move({id:1,x:444,y:216});v.blur();
  const stopped=v.state.cam.slice();
  assert.ok(stopped[3]<mid[3]);
  v.move({id:1,x:224,y:146});run(v,88);
  assert.deepEqual(v.state.cam,stopped);
  tap(v,572,548);run(v,80);
  assert.match(v.describe(),/农舍机位/);
  assert.notDeepEqual(v.state.cam,stopped);
});

test('溪岸四时 · 滑杆打断恢复，拖出按钮不误选，天光与风速单独保留',()=>{
  const v=lib.brook(null,false);
  v.down({id:1,x:811,y:600});assert.notEqual(v.state.minute,1086);
  v.up({id:1},true);assert.equal(v.state.minute,1086);
  v.down({id:1,x:435,y:600});v.move({id:1,x:500,y:500});v.up({id:1});
  assert.equal(v.state.season,2);
  tap(v,799,600);tap(v,1092,600);
  v.key('w');v.key('p');run(v,92);
  assert.match(v.describe(),/夜色 00:00，多云，池塘机位.*风力 100%/);
});

test('溪岸四时 · 双指缩放后抬一指能继续环视，旋转屏幕保留视角',()=>{
  const v=lib.brook(null,false);v.resize(390);
  assert.deepEqual([v.w,v.h],[390,730]);
  v.down({id:1,x:130,y:344});v.down({id:2,x:250,y:344});
  const d=v.state.cam[5];
  v.move({id:2,x:310,y:344});
  assert.ok(v.state.cam[5]<d);
  v.up({id:2});const pose=v.state.cam.slice();
  v.move({id:1,x:130,y:344});assert.deepEqual(v.state.cam,pose);
  v.move({id:1,x:170,y:344});v.up({id:1});
  assert.notEqual(v.state.cam[3],pose[3]);
  const next=v.state.cam.slice();
  v.resize(1280);assert.deepEqual(v.state.cam,next);
});

test('溪岸四时 · 夏日雷雨接手后去春日篝火，晴雨来回不重启水车或行人',()=>{
  for(const width of [390,1280]){
    const v=lib.brook(null,false),small=width<660;
    v.resize(width);jumpToMoment('brook',v,5);
    assert.match(v.describe(),/夏季，暮光 18:06，雷雨，山谷机位/);
    const t=v.state.t;
    tap(v,small?40:222,small?647:600);
    tap(v,small?195:640,small?594:548);run(v,80);
    assert.match(v.describe(),/春季，暮光 18:06，雷雨，篝火机位/);
    const camera=v.state.cam.slice(),wind=v.state.windTime;
    tap(v,small?36:498,small?700:600);run(v,55);
    tap(v,small?236:713,small?700:600);run(v,55);
    assert.equal(v.state.sky[5],1);assert.deepEqual(v.state.cam,camera);
    assert.ok(v.state.windTime>wind&&v.state.t>t+3);
  }
});

test('溪岸四时 · 整段回放通过真输入走到晴冬，木桥段能直接接手',()=>{
  for(const width of [390,1280]){
    const v=lib.brook(null,false);v.resize(width);
    let frame=0,done=false;
    for(;frame<1900&&!done;frame++){
      done=replay('brook',v,frame);v.tick(1/60);
      if(frame===1180)assert.match(v.describe(),/秋季.*晴天，篝火机位/);
      if(frame===1419)assert.match(v.describe(),/冬季.*晴天，池塘机位.*红衣行人在桥上/);
    }
    assert.ok(done);assert.match(v.describe(),/冬季.*池塘手动/);
    const q=lib.brook(null,false);q.resize(width);jumpToMoment('brook',q,9);
    q.key('2');run(q,69);
    assert.match(q.describe(),/夏季.*晴天，池塘机位/);
  }
});

test('溪岸四时 · 连按缩放从当前画面缓起，反向滚轮和环视可立即接管',()=>{
  const v=lib.brook(null,false);
  v.key('p');run(v,80);
  const preset=v.state.cam.slice();
  let wheel,painted=0,prevented=false;
  const canvas={
    addEventListener(type,fn){assert.equal(type,'wheel');wheel=fn;},
    removeEventListener(type,fn){assert.equal(type,'wheel');assert.equal(fn,wheel);wheel=null;}
  };
  const detach=v.attach(canvas,()=>painted++);
  for(let f=0;f<72;f++){
    const d=v.state.cam[5];
    if(f%16===0)tap(v,1100,37);
    assert.equal(v.state.cam[5],d);
    v.tick(1/60);
    assert.ok(v.state.cam[5]>d&&v.state.cam[5]<d*1.03);
  }
  assert.ok(v.state.manual&&v.state.cam[5]>preset[5]*2.7);
  const before=v.state.cam[5];
  wheel({deltaY:-3,deltaMode:1,preventDefault(){prevented=true;}});
  assert.ok(prevented&&painted===1);
  run(v,3);assert.ok(v.state.cam[5]<before);
  v.down({id:1,x:393,y:165});v.move({id:1,x:486,y:197});v.up({id:1});
  const stopped=v.state.cam.slice();
  run(v,50);assert.deepEqual(v.state.cam,stopped);
  tap(v,708,548);run(v,78);
  assert.deepEqual(v.state.cam,preset);assert.equal(v.state.manual,false);
  detach();assert.equal(wheel,null);
});

test('溪岸四时 · 窄屏拖动时刻到夜间，加大风力，雪停后篝火机位和手调值保留',()=>{
  for(const reduced of [false,true]){
    const v=lib.brook(null,reduced);v.resize(390);
    jumpToMoment('brook',v,9);assert.match(v.describe(),/红衣行人在桥上/);
    tap(v,195,594);run(v,78);
    v.down({id:3,x:290,y:647});v.move({id:3,x:336,y:647});
    assert.equal(v.state.minute,21*60+27);
    v.move({id:3,x:336,y:592});v.move({id:3,x:352,y:592});v.up({id:3});
    v.down({id:3,x:316,y:700});v.move({id:3,x:360,y:700});v.up({id:3});
    const camera=v.state.cam.slice();
    tap(v,156,700);run(v,55);
    assert.match(v.describe(),/冬季，夜色 21:31，飘雪，篝火机位.*风力 100%/);
    tap(v,36,700);run(v,55);
    assert.match(v.describe(),/冬季，夜色 21:31，晴天，篝火机位.*风力 100%/);
    assert.deepEqual(v.state.cam,camera);
  }
});

test('溪岸四时 · 窄屏点按跳时，抓住滑块展开全天，上移后四像素调一分钟',()=>{
  const v=lib.brook(null,false);v.resize(390);
  const point=(x,y=647)=>({id:2,x,y});
  const camera=v.state.cam.slice();
  v.down(point(290));
  assert.match(v.describe(),/暮光 18:06.*全天调时/);
  v.move(point(301));assert.equal(v.state.minute,18*60+54);
  v.move(point(301,590));assert.match(v.describe(),/18:54.*分钟微调/);
  for(let i=1;i<=16;i++)v.move(point(301+i/4,590));
  assert.equal(v.state.minute,18*60+55);
  v.move(point(305,647));assert.equal(v.state.minute,18*60+55);
  v.up({id:2},true);assert.equal(v.state.minute,1086);
  v.down(point(290));v.move(point(290,590));v.move(point(286,590));v.up({id:2});
  assert.equal(v.state.minute,1085);
  assert.equal(v.state.place,0);assert.deepEqual(v.state.cam,camera);
  tap(v,293,647);assert.equal(v.state.minute,Math.round(1439*62/78));
  tap(v,301,647);assert.equal(v.state.minute,21*60+31);
  tap(v,309,647);assert.equal(v.state.minute,1439);
  v.down(point(309));v.move(point(364,590));v.move(point(360,590));
  assert.equal(v.state.minute,1438);
  v.blur();assert.equal(v.state.minute,1439);
  tap(v,231,647);assert.equal(v.state.minute,0);
  v.down(point(231));v.move(point(259,590));v.resize(1280);
  assert.equal(v.state.minute,0);assert.doesNotMatch(v.describe(),/微调/);
});

test('溪岸四时 · 从农舍绕岸去篝火，途中接手可停下并回到同一落点',()=>{
  for(const width of [390,1280]){
    const v=lib.brook(null,false);v.resize(width);
    v.key('f');run(v,80);
    const farm=v.state.cam.slice();
    v.key('b');run(v,35);
    const arc=v.state.cam.slice();
    assert.ok(arc[3]>farm[3]);
    v.down({id:1,x:172,y:267});run(v,15);v.up({id:1});
    assert.deepEqual(v.state.cam,arc);
    v.key('b');run(v,80);
    const camp=v.state.cam.slice();
    v.key('f');run(v,80);v.key('b');run(v,80);
    assert.deepEqual(v.state.cam,camp);assert.match(v.describe(),/篝火机位/);
  }
});

test('夜航听灯 · 说完整句才开放追问，字幕在选题状态短暂停留',()=>{
  const v=lib.ember(null,false),s=v.state;
  assert.match(v.describe(),/选一句问他.*本地预设对白，无收音，无模型/);
  assert.doesNotMatch(v.describe(),/正在倾听/);
  tap(v,523,664);run(v,90);
  assert.equal(s.mode,'speak');assert.match(s.caption,/^等一艘/);
  assert.equal(s.turns,0);assert.equal(s.step[0],0);
  run(v,320);
  assert.equal(s.mode,'listen');assert.equal(s.turns,1);
  assert.match(v.describe(),/选一句问他.*无收音/);
  assert.match(s.caption,/喊我三声。$/);assert.match(v.describe(),/她是谁/);
  run(v,100);assert.equal(s.caption,'');
  v.key('1');run(v,80);assert.match(s.caption,/^我女儿/);
});

test('夜航听灯 · 半开口打断，先合唇再回望，保留半句直到续说',()=>{
  const v=lib.ember(null,false),s=v.state;
  jumpToMoment('ember',v,4);
  const word=s.cursor,text=s.caption,air=s.pose.breath;
  assert.ok(s.pose.open>.35&&s.pose.open<.65);
  v.key(' ');run(v,3);
  assert.ok(s.pose.open>0&&s.pose.open<.47);assert.equal(s.caption,text);
  v.key(' ');run(v,7);assert.equal(s.pose.open,0);assert.equal(s.cursor,word);
  run(v,16);
  assert.ok(Math.abs(s.pose.yaw)<.02);assert.notEqual(s.pose.breath,air);
  assert.equal(s.mode,'cut');assert.equal(s.step[1],0);assert.equal(s.caption,text);
  assert.match(v.describe(),/已打断.*我就把.*接着说/);
  v.key('Enter');run(v,17);assert.equal(s.cursor,word);assert.equal(s.caption,text);
  assert.match(v.describe(),/正在续说/);run(v,16);
  assert.equal(s.mode,'speak');assert.ok(s.caption.startsWith(text));assert.ok(s.cursor>word);
});

test('夜航听灯 · 窄屏取消、移出和失焦不选题，换题后字幕互不混入',()=>{
  const v=lib.ember(null,false),s=v.state;
  v.resize(390);assert.deepEqual([v.w,v.h],[390,730]);
  const a={id:3,x:81,y:653},b={id:3,x:207,y:653};
  v.down(a);v.up(a,true);v.down(a);v.move(b);v.up(b);v.down(b);v.blur();v.up(b);
  run(v,52);assert.equal(s.mode,'listen');assert.equal(s.topic,-1);
  tap(v,207,653);run(v,94);assert.match(s.caption,/^会呀/);
  tap(v,207,653);run(v,15);assert.equal(s.mode,'cut');assert.match(s.caption,/^会呀/);
  tap(v,81,653);assert.equal(s.caption,'');run(v,95);assert.match(s.caption,/^等一艘/);assert.doesNotMatch(s.caption,/会呀/);
  assert.equal(s.step[1],0);
  tap(v,207,653);run(v,80);assert.match(s.caption,/^会呀/);assert.doesNotMatch(s.caption,/等一艘/);
  assert.equal(s.turns,0);
});

test('夜航听灯 · 切语速仅改变余下音节，双眼按原时钟眨动，按住画面可引导目光',()=>{
  const a=lib.ember(null,false),b=lib.ember(null,false);
  for(const v of [a,b]){v.key('1');run(v,86);}
  const x=a.state,y=b.state,start=x.cursor,text=x.caption;
  tap(a,1271,39);assert.equal(x.cursor,start);assert.equal(x.caption,text);
  run(a,23);run(b,23);
  assert.ok(Math.abs((x.cursor-start)/(y.cursor-start)-.72)<1e-6);
  assert.equal(x.pose.leftLid,y.pose.leftLid);assert.ok(x.pose.leftLid>.95);
  a.down({id:9,x:125,y:260});run(a,36);assert.ok(x.pose.yaw<-.14);
  assert.ok(x.pose.yaw<-.35&&x.pose.neck<-.21);
  a.move({id:9,x:1264,y:227});run(a,40);assert.ok(x.pose.yaw>.14);
  assert.ok(x.pose.yaw>.35&&x.pose.neck>.21);
  a.up({id:9},true);a.key('g');run(a,49);assert.ok(Math.abs(x.pose.yaw)<.04);
  for(const key of ['g',' ','Escape']){
    a.down({id:9,x:115,y:286});run(a,5);a.key(key);a.up({id:9});run(a,44);
    assert.ok(Object.values(x.pose).every(Number.isFinite));
  }
});

test('夜航听灯 · 结束中不会抢开下一句，重开清零计时与问题',()=>{
  const v=lib.ember(null,false),s=v.state;
  v.key('2');run(v,471);assert.equal(s.turns,1);assert.equal(s.step[1],1);
  tap(v,833,664);const stopped=s.time;
  v.key('1');v.key('Enter');run(v,25);assert.equal(s.mode,'end');
  run(v,60);assert.equal(s.mode,'off');assert.equal(s.time,stopped);assert.equal(s.caption,'');
  v.key('2');run(v,40);assert.equal(s.mode,'off');
  tap(v,669,664);assert.equal(s.time,0);assert.equal(s.turns,0);
  assert.equal(s.step[1],0);assert.match(v.describe(),/灯会灭吗/);
});

test('夜航听灯 · 十个片段可在两种尺寸接手，含闭眼张口和结束后再开',()=>{
  const events=['选一句问他','等一艘蓝色','隔着浪','喊我三声','我就把','张口、闭眼','微笑','合唇、睁眼、右望','左望','已结束'];
  for(const width of [1338,390])for(const [i,fragment] of events.entries()){
    const v=lib.ember(null,false);v.resize(width);jumpToMoment('ember',v,i);
    assert.ok(v.describe().includes(fragment),v.describe());
    if(i===4){
      const q=v.state.pose,opening=q.jaw;
      run(v,2);assert.ok(q.open>.9&&q.jaw>opening+.35&&q.jaw<q.open);
      run(v,5);assert.ok(q.jaw>q.open);
    }
    if(i===5){run(v,13);assert.ok(v.state.pose.leftLid<.03);}
    if(i===9){v.key('Enter');assert.equal(v.state.mode,'listen');}
    v.key('1');run(v,29);assert.ok(['speak','cut'].includes(v.state.mode));
  }
});

test('夜航听灯 · 收笑时颊部稍后放松，目光先移，头颈依次转向同侧，眨眼后仍侧望',()=>{
  const v=lib.ember(null,false),s=v.state,q=s.pose;
  jumpToMoment('ember',v,6);
  assert.ok(q.smile>.8&&q.cheek>.8&&q.roll>.1);
  run(v,44);
  assert.equal(s.mode,'listen');assert.equal(q.open,0);assert.ok(q.eyeX>.16&&q.yaw<.05);
  assert.ok(q.cheek>q.smile+.1&&Math.abs(q.neck)<.05);
  run(v,24);assert.ok(q.yaw>.14&&q.leftLid>.95&&q.rightLid>.95);
  assert.ok(q.neck>.1&&q.neck<q.yaw*.65);
  run(v,22);assert.ok(q.yaw>.22&&q.leftLid<.03&&q.eyeX>.05);
  assert.ok(q.yaw>.35&&q.neck>.22);
  run(v,94);assert.ok(Math.abs(q.yaw)<.04);
  assert.ok(Math.abs(q.neck)<.04);
});

test('夜航听灯 · 完整示范在第三轮停住、续说并解锁追问，第四轮结束后挂断',()=>{
  const v=lib.ember(null,false),s=v.state;
  let previous='',paused='',resumed='',finished=false;
  for(let f=0;f<2000;f++){
    finished=replay('ember',v,f);v.tick(1/60);
    if(s.mode==='cut'){
      if(!paused)paused=previous;
      assert.equal(s.caption,paused);assert.equal(s.turns,2);
    }
    if(paused&&s.mode==='speak'&&s.turns===2)assert.ok(s.caption.startsWith(paused));
    if(s.mode==='listen'&&s.turns===3){
      resumed=s.caption;assert.match(v.describe(),/回来了吗/);
    }
    previous=s.caption;
    if(finished)break;
  }
  assert.ok(finished);assert.equal(paused,'我女儿。我出海');
  assert.equal(resumed,paused+'时，她数着浪花，等我回家。');
  assert.equal(s.turns,4);assert.equal(s.mode,'off');
});

test('巷口六球在 95、205 毫秒两侧按下，擦边、正中甜区和失门有可复核的边界',()=>{
  for(const [ms,call,runs] of [[-206,'太早',0],[-205,'擦边',1],[-96,'擦边',1],[-95,'正中甜区',5],[0,'正中甜区',5],[95,'正中甜区',5],[96,'太晚',0]]){
    const v=lib.bat(null,false);
    v.key(' ');
    const total=1500+ms;
    for(let i=0;i<total;i+=47)v.tick(Math.min(47,total-i)/1000);
    if(Math.abs(ms)<=95)assert.match(v.describe(),/双圈重合/);
    if(ms===96)assert.match(v.describe(),/球已过板/);
    v.key(' ');
    assert.equal(v.state.error,ms);
    assert.equal(v.state.judgement,call);
    if(!ms)assert.match(v.describe(),/正中甜区，偏差 0 毫秒/);
    if(ms===95){
      v.tick(.051);
      assert.match(v.describe(),/正中甜区，晚了 95 毫秒，挥板中/);
    }
    run(v,96);
    assert.equal(v.state.mode,'result');
    assert.equal(v.state.records[0],runs);
  }
});

test('巷口六球的重练只替换本球，得分和失门都能撤回，前一球保留',()=>{
  const v=lib.bat(null,false);
  tap(v,72,654);run(v,90);tap(v,194,487);run(v,80);
  assert.match(v.describe(),/5 分，失门 0 次/);
  tap(v,262,651);run(v,95);tap(v,240,470);run(v,56);
  assert.match(v.describe(),/5 分，失门 1 次，太晚/);
  tap(v,73,650);
  assert.match(v.describe(),/第 2 球.*5 分，失门 0 次/);
  run(v,76);tap(v,242,471);run(v,90);
  assert.match(v.describe(),/6 分，失门 0 次，擦边，提前 150 毫秒/);
  v.key('r');run(v,85);v.key(' ');run(v,90);
  assert.deepEqual([...v.state.records],[5,10]);
  assert.match(v.describe(),/15 分，失门 0 次/);
});

test('巷口六球的暂停冻结来球和按下判定，失焦或触点取消后能接着打',()=>{
  for(const reduced of [false,true]){
    const v=lib.bat(null,reduced);
    v.resize(390);
    assert.deepEqual([v.w,v.h],[390,694]);
    tap(v,89,651);run(v,43);tap(v,356,36);
    const before=JSON.stringify(v.state);
    tap(v,323,503);tap(v,232,535);v.key(' ');v.key('r');run(v,190);
    assert.equal(JSON.stringify(v.state),before);
    tap(v,194,386);run(v,16);
    v.blur();run(v,64);assert.ok(v.state.paused);
    v.key('p');run(v,31);
    v.down({x:280,y:540,id:19});v.up({id:19},true);
    assert.equal(v.state.error,0);assert.ok(v.state.paused);
    run(v,48);assert.equal(v.state.mode,'pitch');
    tap(v,355,35);run(v,84);
    assert.match(v.describe(),/本球 \+5/);
  }
});

test('巷口六球只认一次挥板，长按、第二指和键盘重复都不会补打',()=>{
  const v=lib.bat(null,false);
  v.down({id:1,x:80,y:650});
  v.down({id:2,x:204,y:512});v.up({id:2});
  v.key(' ',true);run(v,68);
  assert.equal(v.state.swing,null);
  v.up({id:1});tap(v,290,481);run(v,22);
  v.key(' ');tap(v,202,524);run(v,80);
  assert.equal(v.state.error,-367);
  assert.deepEqual([...v.state.records],[0]);
  assert.match(v.describe(),/太早/);
  tap(v,74,650);run(v,130);
  assert.match(v.describe(),/漏球，未挥板/);
  assert.equal(v.state.records.length,1);
});

test('巷口六球的十个原片接手点可在宽窄画面从当前动作分岔',()=>{
  const phases=['pitch','pitch','pitch','drive','drive','result','result','pitch','drive','result'];
  for(const width of [1280,390])for(const [i,mode] of phases.entries()){
    const v=lib.bat(null,false);v.resize(width);jumpToMoment('bat',v,i);
    assert.equal(v.state.mode,mode);
    if(i===2||i===7){
      tap(v,275,543);run(v,120);
      assert.equal(v.state.error,0);
      assert.equal(v.state.records.at(-1),i===2?5:6);
    }else if(i===0){
      tap(v,64,39);run(v,49);v.key(' ');run(v,80);
      assert.equal(v.state.records[0],5);
    }else if(i===1){
      v.key(' ');run(v,110);
      assert.equal(v.state.judgement,'太早');
    }else if(mode==='drive'){
      tap(v,222,462);run(v,100);
      assert.equal(v.state.mode,'result');
    }else{
      tap(v,272,647);assert.equal(v.state.mode,'pitch');
    }
  }
});

test('巷口六球的完整演示包含重练和失门，打满后主动重开才归零',()=>{
  const v=lib.bat(null,false);
  let frame=0,done=false;
  for(;frame<1800&&!done;frame++){
    done=replay('bat',v,frame);v.tick(1/60);
  }
  assert.ok(done);run(v,360);
  assert.deepEqual([...v.state.records],[5,10,6,1,0,6]);
  assert.match(v.describe(),/28 分，失门 1 次.*六球结束/);
  tap(v,269,649);
  assert.match(v.describe(),/第 1 球.*0 分，失门 0 次/);
  for(const wait of [90,85,82,92,76,81]){
    run(v,wait);v.key(' ');run(v,110);
    if(v.state.round<5)v.key('Enter');
  }
  assert.match(v.describe(),/42 分，失门 0 次.*六球结束/);
});

test('巷口六球在来球时提示可点圈外，计分牌放行，圈外点按仍按同一时钟判定',()=>{
  for(const [x,y] of [[173,495],[25,135],[370,655]]){
    const v=lib.bat(null,false);
    v.resize(390);
    tap(v,92,654);run(v,56);
    assert.match(v.describe(),/来球，合圈时点场内，圈外也行/);
    tap(v,46,49);run(v,34);
    assert.equal(v.state.swing,null);
    assert.match(v.describe(),/双圈重合/);
    assert.doesNotMatch(v.describe(),/圈外也行/);
    tap(v,x,y);run(v,60);
    assert.equal(v.state.error,0);
    assert.match(v.describe(),/本球 \+5.*叶片带动窗扇/);
  }
});

test('巷口六球在两处风车命中和长打后可分别暂停、恢复、重练，失门时不再提示命中',()=>{
  for(const reduced of [false,true])for(const [i,feedback,prior] of [
    [5,/叶片带动窗扇/,[]],[6,/支杆弯下回弹/,[5]],[9,/球飞过屋脊/,[5,10]]
  ]){
    const v=lib.bat(null,reduced);
    jumpToMoment('bat',v,i);
    assert.match(v.describe(),feedback);
    v.key('p');const before=JSON.stringify(v.state);
    run(v,45);tap(v,74,650);
    assert.equal(JSON.stringify(v.state),before);
    v.key('p');tap(v,74,650);
    assert.deepEqual([...v.state.records],prior);
    run(v,130);
    assert.match(v.describe(),/漏球/);
    assert.doesNotMatch(v.describe(),feedback);
    assert.deepEqual([...v.state.records],[...prior,0]);
  }
});

test('风轮快递 · 翻板时分数待定，收脚后接地只给一次特技分',()=>{
  const v=lib.skate(null,false);
  v.key(' ');v.release(' ');v.key('f');v.release('f');
  run(v,19);
  assert.equal(v.state.flip,'踢翻板');
  assert.equal(v.state.tricks,0);
  assert.match(v.describe(),/等待落地/);
  run(v,33);
  assert.match(v.describe(),/收板/);
  assert.ok(v.state.y>0);
  const score=v.state.score;
  run(v,1);
  assert.equal(v.state.y,0);
  assert.equal(v.state.score-score,380);
  assert.equal(v.state.tricks,1);
  run(v,13);
  assert.equal(v.state.tricks,1);
  assert.equal(v.state.combo,2);
});

test('风轮快递 · 同一坡口早翻能侧空翻，晚翻只提示余高，落地后仍可继续',()=>{
  for(const early of [false,true]){
    const v=lib.skate(null,false);
    jumpToMoment('skate',v,5);
    const before=v.state.score;
    if(!early)run(v,29);
    v.key('f');v.release('f');
    if(early)assert.equal(v.state.flip,'侧空翻');
    else{
      assert.match(v.describe(),/太迟了.*余高/);
      assert.equal(v.state.combo,1);
      assert.equal(v.state.flip,'');
    }
    run(v,early?56:27);
    assert.equal(v.state.mode,'run');
    assert.equal(v.state.air,false);
    assert.equal(v.state.tricks,early?1:0);
    assert.equal(v.state.score-before,early?2800:0);
  }
});

test('风轮快递 · 窄屏双指分开释放，取消蓄力不误跳，取消磨轨会落回路面',()=>{
  const v=lib.skate(null,false);
  v.resize(390);
  assert.deepEqual([v.w,v.h],[390,730]);
  tap(v,131,569);
  v.down({id:7,x:235,y:650});
  v.down({id:8,x:334,y:656});run(v,3);
  assert.ok(v.state.prep>0);
  v.up({id:8},true);
  assert.equal(v.state.prep,0);
  run(v,104);
  assert.equal(v.state.rail,0);
  assert.ok(v.state.combo>1);
  v.up({id:7},true);run(v,1);
  assert.equal(v.state.rail,-1);
  assert.ok(v.state.air);
  run(v,28);
  assert.equal(v.state.air,false);
  assert.equal(v.state.y,0);
  v.down({id:9,x:162,y:480});v.move({id:9,x:92,y:481});v.up({id:9});
  run(v,25);assert.ok(v.state.x< -1.8);
});

test('风轮快递 · 失焦冻结半空动作，恢复后一次落地，变步长结果相同',()=>{
  for(const fps of [30,60,120]){
    const v=lib.skate(null,true);
    jumpToMoment('skate',v,6);
    v.blur();
    const before=v.describe(),y=v.state.y,t=v.state.t;
    run(v,90);
    assert.match(before,/已暂停/);
    assert.equal(v.describe(),before);
    assert.equal(v.state.y,y);
    assert.equal(v.state.t,t);
    v.key('p');
    for(let i=0;i<fps*.6;i++)v.tick(1/fps);
    assert.equal(v.state.tricks,1);
    assert.equal(v.state.score,5755);
  }
});

test('风轮快递 · 撞墩后从上一邮驿改道，刚刚落稳的特技和分数不丢',()=>{
  const v=lib.skate(null,false);
  v.key('Enter');run(v,202);v.key('f');run(v,60);
  const bank=v.state.score;
  assert.equal(v.state.tricks,1);
  run(v,98);
  assert.equal(v.state.mode,'fall');
  assert.match(v.describe(),/86 米重试/);
  tap(v,640,646);
  assert.equal(v.state.d,86);
  assert.equal(v.state.score,bank);
  assert.equal(v.state.tricks,1);
  v.key('ArrowLeft');v.release('ArrowLeft');v.key('e');run(v,96);
  assert.ok(v.state.d>111);
  assert.equal(v.state.rail,1);
  assert.equal(v.state.mode,'run');
});

test('风轮快递 · 轮影接手时可以救回八倍，也能主动错过',()=>{
  for(const width of [390,1280]){
    const v=lib.skate(null,false);v.resize(width);
    jumpToMoment('skate',v,8);
    assert.equal(v.state.combo,8);
    const before=v.state.score;
    tap(v,width===390?330:1094,width===390?563:649);
    run(v,5);
    assert.equal(v.state.combo,1);
    assert.equal(v.state.score,before);
    const clean=lib.skate(null,false);clean.resize(width);
    jumpToMoment('skate',clean,8);
    tap(clean,clean.w/2,360);run(clean,5);
    assert.equal(clean.state.score-before,600);
    assert.equal(clean.state.combo,8);
    run(clean,24);
    assert.match(clean.describe(),/保持右道/);
    run(clean,40);
    assert.ok(clean.state.d>234);
    assert.equal(clean.state.crashes,0);
    const left=lib.skate(null,false);left.resize(width);
    jumpToMoment('skate',left,9);
    tap(left,width===390?45:75,650);
    left.down({id:3,x:width===390?235:997,y:650});run(left,64);
    assert.ok(left.state.d>234);
    assert.equal(left.state.rail,3);
    assert.equal(left.state.crashes,0);
  }
});

test('风轮快递 · 桌面与触屏从出发到重试、投递走相同输入路径',()=>{
  for(const width of [1280,390]){
    const v=lib.skate(null,false);v.resize(width);
    let ended=false;
    for(let f=0;f<=1200&&!ended;f++){
      ended=replay('skate',v,f);v.tick(1/60);
      if(f===127)assert.equal(v.state.rail,0);
      if(f===185)assert.match(v.describe(),/磨轨.*起跳再翻.*等金坡/);
      if(f===210)assert.match(v.describe(),/离轨太低.*等金坡/);
      if(f===226)assert.match(v.describe(),/腾空太短.*等金坡亮圈再翻/);
      if(f===228)assert.match(v.describe(),/上坡.*腾空太短.*余高/);
      if(f>=228&&f<=239){
        assert.match(v.describe(),/上一跳腾空太短.*金坡自动起跳.*等黄圈/);
        assert.doesNotMatch(v.describe(),/现在翻板|立即翻板/);
      }
      if(f>=241&&f<=259){
        assert.match(v.describe(),/腾空.*现在翻板/);
        assert.doesNotMatch(v.describe(),/腾空太短|太迟了|余高/);
        assert.equal(v.state.combo,1);
      }
      if(f===351)assert.equal(v.state.rail,1);
      if(f===517)assert.equal(v.state.rail,2);
      if(f===602)assert.equal(v.state.rail,2);
      if(f>=602&&f<=634)assert.match(v.describe(),/中道有墩.*两侧可过/);
      if(f===740)assert.equal(v.state.mode,'fall');
      if(f===800)assert.ok(v.state.prep>0);
      if(f===831)assert.equal(v.state.flip,'踢翻板');
    }
    assert.ok(ended);
    assert.equal(v.state.mode,'done');
    assert.equal(v.state.crashes,1);
    assert.equal(v.state.tricks,3);
    assert.equal(v.state.score,13790);
    assert.equal(v.state.collected.size,27);
    assert.ok(![...v.state.collected].some(g=>g.d>209&&g.d<226));
    tap(v,v.w/2,610);
    assert.equal(v.state.mode,'run');
    assert.equal(v.state.score,0);
    const retry=lib.skate(null,false);retry.resize(width);
    jumpToMoment('skate',retry,3);
    run(retry,15);
    tap(retry,width===390?330:1094,width===390?563:649);
    assert.equal(retry.state.flip,'踢翻板');
    assert.doesNotMatch(retry.describe(),/太迟了|现在翻板/);
    run(retry,60);
    assert.equal(retry.state.tricks,1);
  }
});

test('风轮快递 · 接手右轨直接起跳，松开演示手势不吞掉主动跳跃',()=>{
  for(const width of [390,1280]){
    const v=lib.skate(null,false);v.resize(width);
    jumpToMoment('skate',v,7);
    assert.equal(v.state.rail,2);
    tap(v,width===390?334:1203,width===390?656:643);
    run(v,7);
    assert.equal(v.state.rail,-1);
    assert.ok(v.state.y>1.3);
    tap(v,width===390?330:1094,width===390?563:649);
    assert.equal(v.state.flip,'踢翻板');
  }
});

test('风轮快递 · 取消磨轨后右前轮擦到墩脚，再向左挪一像素可贴边通过',()=>{
  for(const shift of [0,10,11]){
    const v=lib.skate(null,false);v.resize(390);
    tap(v,127,562);run(v,27);
    v.down({id:1,x:235,y:650});run(v,93);
    v.up({id:1},true);run(v,83);
    tap(v,330,563);run(v,78);
    assert.equal(v.state.tricks,1);
    if(shift){
      v.down({id:2,x:160,y:420});v.move({id:2,x:160-shift,y:420});v.up({id:2});
    }
    run(v,32);
    assert.equal(v.state.mode,'run');
    if(shift===11){
      run(v,11);
      assert.equal(v.state.mode,'run');
      assert.ok(v.state.d>113);
      assert.equal(v.state.crashes,0);
    }else{
      assert.match(v.describe(),shift===10?/条纹墩.*立刻左移/:/条纹墩.*横移太晚/);
      assert.doesNotMatch(v.describe(),/跳起/);
      run(v,1);
      assert.match(v.describe(),/摔倒.*右前轮擦到墩左端.*86 米重试/);
      run(v,30);tap(v,198,604);
      assert.equal(v.state.d,86);
      assert.doesNotMatch(v.describe(),/擦到/);
    }
  }
});

test('风轮快递 · 右轨尾一枚菱晶，左轨口两枚，停中道不再吃到换道奖励',()=>{
  for(const width of [390,1280]){
    const v=lib.skate(null,false);v.resize(width);
    const left=width===390?45:75;
    jumpToMoment('skate',v,8);
    const afterFirst=v.state.collected.size,entryScore=v.state.score;
    const crossing=()=>[...v.state.collected].filter(g=>g.d>204&&g.d<226);
    assert.equal(crossing().length,1);
    tap(v,left,650);
    run(v,12);
    assert.equal(crossing().length,1);
    assert.equal(v.state.score-entryScore,600);
    tap(v,left,650);
    v.down({id:3,x:width===390?235:997,y:650});
    run(v,15);
    assert.equal(crossing().length,2);
    assert.equal(v.state.score-entryScore,600+50);
    run(v,10);
    const [a,b,c]=crossing();
    assert.equal(v.state.collected.size,afterFirst+2);
    assert.ok(a.x>1.91&&b.x< -1.47&&c.x<b.x&&b.d>219&&c.d<226);
    assert.equal(v.state.score-entryScore,600+50*2);
    run(v,29);
    assert.ok(v.state.d>234&&v.state.rail===3);
    assert.equal(v.state.crashes,0);
    assert.ok([...v.state.collected].some(g=>g.d>=226&&g.d<233&&g.x<c.x));

    const middle=lib.skate(null,false);middle.resize(width);
    jumpToMoment('skate',middle,9);run(middle,54);
    assert.equal(middle.state.mode,'fall');
    assert.equal(middle.state.collected.size,afterFirst);
  }
});

test('风轮快递 · 右轨落地后选择中道提示再左移，第二次点按或起跳立即收起',()=>{
  for(const width of [390,1280]){
    const v=lib.skate(null,false);v.resize(width);
    const left=()=>width===390?tap(v,45,652):(v.key('ArrowLeft'),v.release('ArrowLeft'));
    jumpToMoment('skate',v,8);
    run(v,15);
    assert.doesNotMatch(v.describe(),/再左移/);
    left();run(v,12);
    assert.match(v.describe(),/中道.*再左移一次/);
    left();assert.doesNotMatch(v.describe(),/再左移/);
    if(width===390)v.down({id:3,x:235,y:650});else v.key('e');
    run(v,54);
    assert.equal(v.state.rail,3);
    assert.equal(v.state.crashes,0);

    const other=lib.skate(null,false);other.resize(width);
    jumpToMoment('skate',other,9);run(other,10);
    assert.match(other.describe(),/再左移/);
    if(width===390)other.down({id:7,x:334,y:656});else other.key(' ');
    assert.match(other.describe(),/蓄力/);
    assert.doesNotMatch(other.describe(),/再左移/);
  }
});
test('风轮快递 · 第二次离坡立即收起上一跳分数，时机过后不再提示翻板',()=>{
  const v=lib.skate(null,false);
  jumpToMoment('skate',v,5);
  assert.match(v.describe(),/现在翻板/);
  assert.doesNotMatch(v.describe(),/稳稳接地/);
  run(v,29);
  assert.doesNotMatch(v.describe(),/现在翻板/);
  v.key('f');assert.match(v.describe(),/太迟了.*余高/);
});

test('风轮快递 · 同一根轨尾，直接滑出和提前起跳的翻板机会不同',()=>{
  for(const width of [390,1280]){
    const v=lib.skate(null,false);v.resize(width);
    jumpToMoment('skate',v,2);
    assert.match(v.describe(),/离轨太低/);
    tap(v,width===390?330:1094,width===390?563:649);
    assert.match(v.describe(),/腾空太短.*等金坡/);
    assert.doesNotMatch(v.describe(),/太迟了/);

    const hop=lib.skate(null,false);hop.resize(width);
    jumpToMoment('skate',hop,1);
    hop.down({id:9,x:width===390?235:997,y:650});
    run(hop,53);
    assert.match(hop.describe(),/起跳再翻/);
    tap(hop,width===390?334:1203,width===390?656:643);
    run(hop,8);assert.match(hop.describe(),/现在翻板/);
    tap(hop,width===390?330:1094,width===390?563:649);
    run(hop,58);assert.equal(hop.state.tricks,1);
  }
});

test('雾杉邮轨 · 车门入黄线制动，停稳前不得投袋，换季保留签收',()=>{
  const v=lib.trestle(null,false);
  v.key('Enter');assert.match(v.describe(),/未到邮杆/);
  run(v,1407);v.key(' ');v.key('Enter');
  assert.match(v.describe(),/先制动停稳/);
  run(v,36);assert.match(v.describe(),/已停车/);
  v.key('Enter');v.key('ArrowRight');run(v,30);
  assert.equal(v.state.speed,0);assert.equal(v.state.mail,'投递中');
  run(v,42);assert.equal(v.state.mail,'签收');
  v.key('s');v.key('ArrowRight');run(v,87);
  assert.match(v.describe(),/晴昼，前进.*邮袋签收/);
  v.key('Enter');assert.equal(v.state.mail,'在车');assert.equal(v.state.view,0);
});
test('雾杉邮轨 · 越过邮杆保留邮袋，窄屏倒车回位，拖出和取消不误投',()=>{
  const v=lib.trestle(null,false);v.resize(390);
  run(v,1452);tap(v,134,686);run(v,40);tap(v,325,686);
  assert.match(v.describe(),/已过邮杆，倒车/);assert.equal(v.state.mail,'在车');
  tap(v,49,686);run(v,115);tap(v,134,686);run(v,25);
  assert.match(v.describe(),/车门已对齐/);
  v.down({x:325,y:686,id:1});v.move({x:289,y:535,id:1});v.up({id:1});
  v.down({x:325,y:686,id:1});v.up({id:1},true);
  v.down({x:325,y:686,id:1});v.blur();v.up({id:1});
  assert.equal(v.state.mail,'在车');
  tap(v,325,686);run(v,72);assert.match(v.describe(),/邮袋签收/);
});
test('雾杉邮轨 · 镜头和季节可中断，拖动、双指缩放、改宽不挪动车辆',()=>{
  const v=lib.trestle(null,false),ref=lib.trestle(null,false);
  tap(v,948,43);tap(v,1213,43);run(v,24);assert.ok(v.state.frost>0&&v.state.frost<1);
  tap(v,1213,43);tap(v,1031,43);
  v.down({x:360,y:319,id:1});v.move({x:514,y:270,id:1});v.up({id:1});
  assert.notEqual(v.state.yaw,0);
  v.down({x:440,y:275,id:1});v.down({x:620,y:275,id:2});v.move({x:690,y:275,id:2});
  v.blur();assert.ok(v.state.zoom>1);
  v.resize(390);run(v,87);run(ref,111);assert.equal(v.state.metres,ref.state.metres);
  assert.equal(v.state.frost,1);tap(v,43,36);assert.equal(v.state.yaw,0);assert.equal(v.state.view,0);
});
test('雾杉邮轨 · 接手两个屏宽同一刹车点，过站恢复的重放仍可继续',()=>{
  for(const width of [390,1280]){
    const v=lib.trestle(null,false);v.resize(width);
    jumpToMoment('trestle',v,8);
    assert.match(v.describe(),/现在制动/);v.key(' ');run(v,44);v.key('Enter');run(v,72);
    assert.equal(v.state.mail,'签收');
    const full=lib.trestle(null,false);full.resize(width);
    for(let i=0;i<1950;i++){
      const end=replay('trestle',full,i);full.tick(1/60);
      if(i===1544)assert.match(full.describe(),/已过邮杆，倒车/);
      if(end)break;
    }
    assert.match(full.describe(),/跟车，雪夜，前进.*邮袋签收/);
    full.key('Enter');assert.equal(full.state.mail,'在车');
  }
});
test('雾杉邮轨 · 不同帧长下加速与停车的里程相符',()=>{
  const a=lib.trestle(null,false),b=lib.trestle(null,true);
  for(const v of [a,b])v.key('ArrowRight');
  run(a,420);for(let i=0;i<100;i++)b.tick(.07);
  a.key(' ');b.key(' ');run(a,180);for(let i=0;i<40;i++)b.tick(.075);
  assert.equal(a.state.speed,0);assert.equal(b.state.speed,0);
  assert.ok(Math.abs(a.state.metres-b.state.metres)<1e-8);
});
test('雾杉邮轨 · 误投提示对应纠偏动作，回黄区后不会残留倒车提示',()=>{
  const v=lib.trestle(null,false);v.resize(390);
  tap(v,325,686);assert.equal(v.state.suggest,'go');
  run(v,1406);tap(v,325,686);assert.equal(v.state.suggest,'brake');
  run(v,46);tap(v,134,686);run(v,40);tap(v,325,686);
  assert.equal(v.state.suggest,'back');assert.equal(v.state.mail,'在车');
  tap(v,49,686);assert.equal(v.state.suggest,'');run(v,114);
  tap(v,134,686);run(v,31);
  assert.match(v.describe(),/车门已对齐/);
  tap(v,325,686);run(v,72);
  assert.equal(v.state.mail,'签收');assert.equal(v.state.suggest,'');
});
test('雾杉邮轨 · 高速进站提前预告，看到制动再反应四分之一秒可以停准',()=>{
  for(const fps of [30,60,120]){
    const v=lib.trestle(null,false);v.resize(390);
    for(let i=0;i<.6*fps;i++)v.tick(1/fps);
    tap(v,218,686);
    let first,now;
    for(let i=0;i<15*fps;i++){
      v.tick(1/fps);
      const msg=v.describe();
      if(msg.includes('准备制动'))first??=i;
      if(msg.includes('现在制动')){now=i;break;}
    }
    assert.ok(Math.abs((now-first)/fps-1.5)<=1/fps);
    for(let i=0;i<Math.round(fps/4);i++)v.tick(1/fps);
    assert.match(v.describe(),/现在制动，对齐/);
    tap(v,134,686);assert.match(v.describe(),/制动中/);
    run(v,60);assert.match(v.describe(),/车门已对齐/);
    tap(v,325,686);run(v,72);assert.match(v.describe(),/邮袋签收/);
  }
});
test('雾杉邮轨 · 高速错过制动落点仍提示停车，停稳再提示倒车',()=>{
  const v=lib.trestle(null,false);v.resize(390);
  run(v,36);tap(v,218,686);run(v,837);
  for(let frame=873;frame<939;frame++){
    if(frame<925)assert.match(v.describe(),/现在制动，对齐黄杆/);
    else assert.match(v.describe(),/先刹停，再倒车/);
    v.tick(1/60);
  }
  assert.match(v.describe(),/先刹停，再倒车/);
  tap(v,134,686);run(v,25);
  assert.match(v.describe(),/制动中，停稳再倒车/);
  run(v,38);assert.match(v.describe(),/已停车.*已过邮杆，倒车/);
  tap(v,49,686);run(v,109);assert.match(v.describe(),/倒车.*现在制动，对齐/);
  tap(v,134,686);run(v,25);assert.match(v.describe(),/车门已对齐/);
});

test('雾杉邮轨 · 签收后首次起步撤下离站提示，短停和换季不使它重现',()=>{
  for(const [width,direction] of [[1280,'ArrowRight'],[390,'ArrowLeft']]){
    const v=lib.trestle(null,false);v.resize(width);
    run(v,1407);v.key(' ');run(v,40);v.key('Enter');run(v,72);
    assert.match(v.describe(),/邮袋签收.*可开车离站/);
    if(width===390)tap(v,49,686);else v.key(direction);
    assert.doesNotMatch(v.describe(),/可开车离站/);
    run(v,4);v.key(' ');run(v,40);v.key('s');
    assert.match(v.describe(),/已停车.*邮袋签收.*邮袋已挂上黄杆/);
    assert.doesNotMatch(v.describe(),/可开车离站/);
    v.key(direction);run(v,96);assert.doesNotMatch(v.describe(),/可开车离站/);
    v.key('Enter');assert.equal(v.state.mail,'在车');
  }
});

test('潮埠灯谱 · 同一镜位的十幕可以正反切换，雾量和湿度分别记住每幕改动',()=>{
  const v=lib.prism(null,false),seen=new Set();
  for(let i=0;i<10;i++){
    seen.add(v.describe().split('，')[0]);
    assert.match(v.describe(),new RegExp('第'+(i+1)+'幕'));
    v.key('ArrowRight');run(v,30);
  }
  assert.equal(seen.size,10);
  assert.match(v.describe(),/潮汐初照/);
  v.key('ArrowLeft');run(v,30);
  v.key('ArrowUp');v.key('[');
  assert.match(v.describe(),/月照石阶.*雾量31，湿度77/);
  v.key('1');run(v,30);
  assert.match(v.describe(),/雾量24，湿度64/);
  v.key('0');run(v,30);
  assert.match(v.describe(),/雾量31，湿度77/);
});
test('潮埠灯谱 · 日间回信、误点倒影和浓雾均不升旗，调低雾后可重试',()=>{
  const v=lib.prism(null,false);
  tap(v,277,220);
  assert.match(v.describe(),/尚未回信.*天还亮/);
  assert.match(v.state.cue,/入夜后回信/);
  tap(v,216,610);run(v,30);
  tap(v,92,370);
  assert.match(v.describe(),/雨夜霓光.*尚未回信.*看岸链外/);
  assert.equal(v.state.ripples.length,1);
  assert.match(v.state.cue,/点船回信/);
  tap(v,225,566);tap(v,277,220);
  assert.match(v.describe(),/雾量100.*尚未回信.*雾太浓/);
  assert.match(v.state.cue,/65%/);
  run(v,185);assert.equal(v.state.cue,'');
  tap(v,157,566);tap(v,277,220);
  assert.match(v.describe(),/雾量66.*尚未回信.*雾太浓/);
  tap(v,155,566);tap(v,277,220);run(v,60);
  assert.match(v.describe(),/雾量65.*橙旗已升/);
  assert.equal(v.state.cue,'');
  assert.equal(v.state.raised,1);
  assert.equal(v.state.ripples.length,0);
  assert.match(v.describe(),/橙旗已升/);
  tap(v,451,610);run(v,30);
  assert.match(v.describe(),/月照石阶.*橙旗已升/);
  tap(v,277,220);run(v,45);
  assert.equal(v.state.raised,0);
});
test('潮埠灯谱 · 窄屏拖动中失焦、取消和异指释放都保留可恢复的原状态',()=>{
  const v=lib.prism(null,false);
  v.resize(390);
  assert.deepEqual([v.w,v.h],[480,640]);
  v.down({id:3,x:28,y:609});v.move({id:3,x:217,y:607});v.up({id:1});
  assert.match(v.describe(),/雨夜霓光/);
  v.blur();run(v,40);
  assert.match(v.describe(),/潮汐初照.*操作取消/);
  v.down({id:5,x:109,y:568});v.move({id:5,x:225,y:568});
  assert.match(v.describe(),/雾量100/);
  v.up({id:5},true);
  assert.match(v.describe(),/雾量24/);
  v.down({id:1,x:28,y:609});v.move({id:1,x:192,y:610});
  assert.ok(v.state.time>3&&v.state.time<4);
  v.up({id:1});run(v,30);
  assert.equal(v.state.time,3);
  tap(v,307,167);
  assert.match(v.describe(),/岸灯照向海面/);
});
test('潮埠灯谱 · 降低动态效果仍能换景、转灯、回信和清除改动',()=>{
  const v=lib.prism(null,true);
  v.key('5');v.key('l');v.key('Enter');v.tick(.01);
  assert.match(v.describe(),/雨夜霓光.*岸灯照向海面.*橙旗已升/);
  assert.equal(v.state.raised,1);
  tap(v,255,566);
  assert.match(v.describe(),/湿度0.*橙旗已升/);
  v.key('r');
  assert.match(v.describe(),/潮汐初照.*岸灯照向石阶.*尚未回信/);
  v.key('5');assert.match(v.describe(),/湿度98/);
});
test('潮埠灯谱 · 十个定位点逐个接手，巡游能暂停、恢复、覆盖到最终的月夜',()=>{
  for(const width of [1280,390])for(let i=0;i<10;i++){
    const v=lib.prism(null,false);v.resize(width);jumpToMoment('prism',v,i);
    assert.match(v.describe(),new RegExp('第'+(i+1)+'幕'));
    tap(v,307,166);run(v,90);
    assert.match(v.describe(),new RegExp('第'+(i+1)+'幕.*岸灯照向海面.*手动'));
  }
  const v=lib.prism(null,false);
  for(let f=0;f<=1104;f++){
    const done=replay('prism',v,f);v.tick(1/60);
    assert.equal(done,f===1104);
  }
  assert.match(v.describe(),/月照石阶.*岸灯照向海面.*橙旗已升/);
  v.key(' ');run(v,75);v.key(' ');run(v,95);
  assert.match(v.describe(),/潮汐初照.*手动/);
});
test('潮埠灯谱 · 点雨夜到月夜只过渡这两幕，按键折返无跳变，连续拖动才预览白昼',()=>{
  const v=lib.prism(null,false);
  const gauges=()=>v.describe().match(/雾量(\d+)，湿度(\d+)/).slice(1).map(Number);
  v.key('5');run(v,32);
  tap(v,452,610);
  assert.match(v.describe(),/月照石阶，第10幕/);
  let [fog,wet]=gauges();
  for(let i=0;i<32;i++){
    v.tick(1/60);
    assert.equal(v.state.time,9);
    const [f,w]=gauges();
    assert.ok(f>=26&&f<=fog&&w>=82&&w<=wet);
    fog=f;wet=w;
  }
  assert.deepEqual([fog,wet],[26,82]);
  v.key('5');run(v,12);
  const mid=gauges();
  assert.ok(mid[0]>26&&mid[0]<55);
  v.key('0');
  assert.match(v.describe(),/月照石阶/);
  assert.deepEqual(gauges(),mid);
  run(v,30);
  v.down({id:1,x:452,y:609});
  v.move({id:1,x:311,y:609});
  assert.match(v.describe(),/金风过境，第7幕/);
  v.move({id:1,x:264,y:609});
  assert.match(v.describe(),/冬雪无声，第6幕/);
  v.up({id:1,x:216,y:609});run(v,30);
  assert.match(v.describe(),/雨夜霓光，第5幕/);
});
test('潮埠灯谱 · 误点水影或拨开浓雾都会重启桅灯信号，升旗后停闪',()=>{
  const v=lib.prism(null,false);
  v.key('5');run(v,15);
  assert.match(v.state.cue,/点船回信/);
  v.key('6');run(v,1);
  assert.match(v.describe(),/冬雪无声/);
  assert.equal(v.state.cue,'');
  v.key('5');run(v,15);
  assert.equal(v.state.cue,'');
  run(v,55);
  assert.ok(v.state.signal>1);
  tap(v,110,362);
  assert.equal(v.state.signal,0);
  run(v,15);assert.ok(v.state.signal>.23&&v.state.signal<.27);
  run(v,30);assert.ok(v.state.signal>.73&&v.state.signal<.77);
  tap(v,225,566);run(v,70);
  assert.equal(v.state.signal,0);
  tap(v,70,566);run(v,15);
  assert.ok(v.state.signal>.23&&v.state.signal<.27);
  tap(v,273,217);run(v,60);
  assert.equal(v.state.signal,0);
  assert.equal(v.state.raised,1);
});
test('潮埠灯谱 · 暮色已引导，雨夜和月夜不重复遮住天空，误触后仍能重新找船',()=>{
  const v=lib.prism(null,false);
  v.key('4');run(v,18);
  assert.match(v.state.cue,/点船回信/);
  run(v,54);
  for(const key of ['5','9','0','5']){
    v.key(key);
    for(let i=0;i<60;i++){
      v.tick(1/60);
      assert.equal(v.state.cue,'');
    }
  }
  tap(v,92,370);
  assert.match(v.state.cue,/点船回信/);
  tap(v,277,220);run(v,60);
  assert.equal(v.state.raised,1);
  assert.match(v.describe(),/点岸灯转向/);
  tap(v,307,166);
  assert.match(v.describe(),/岸灯照向海面/);
  assert.doesNotMatch(v.describe(),/点岸灯转向/);
  v.key('r');v.key('5');run(v,18);
  assert.match(v.state.cue,/点船回信/);
});

test('星桥放鸢，走到木台仍能停步，车到拱前才可以起跳',()=>{
  const v=lib.span(null,false),s=v.state;
  v.key('ArrowUp');run(v,126);v.release('ArrowUp');run(v,70);
  assert.equal(s.phase,'walk');assert.ok(s.x<1&&s.z<5.8&&s.z>0);
  v.key('ArrowUp');run(v,80);v.release('ArrowUp');
  assert.equal(s.phase,'car');
  v.key(' ');v.release(' ');run(v,135);
  assert.equal(s.attempts,0);assert.equal(s.phase,'car');
  run(v,61);assert.match(v.describe(),/拱前就绪/);
  const x=s.x,y=s.y;
  v.key(' ');run(v,12);
  assert.equal(s.wing,0);assert.ok(s.x>x+1);assert.equal(s.y,y);
  run(v,40);assert.equal(s.wing,1);assert.ok(s.q>13);
});

test('星桥放鸢，同处离舱，向右修正能落桥，持续直飞错过花廊',()=>{
  for(const steer of [false,true]){
    const v=lib.span(null,false),s=v.state;
    v.key('ArrowUp');run(v,360);v.release('ArrowUp');
    v.key(' ');run(v,168);
    if(steer)v.key('ArrowRight');
    run(v,82);v.release('ArrowRight');run(v,280);v.release(' ');
    assert.equal(s.phase,steer?'land':'miss');
    if(steer){
      assert.ok(Math.abs(s.landing.offset)<1);assert.equal(s.wing,0);assert.equal(s.y,0);
    }else{
      assert.match(v.describe(),/偏到花廊左侧/);assert.equal(s.landing,null);
    }
  }
});

test('星桥放鸢，提前收翼坠落，回车上重试，第二次可用单指划转落地',()=>{
  const v=lib.span(null,false),s=v.state,p={id:1,x:328,y:655};
  v.resize(390);assert.deepEqual([v.w,v.h],[390,730]);
  v.down(p);run(v,196);v.up(p);run(v,165);
  v.down(p);run(v,62);v.up(p);run(v,48);
  assert.equal(s.wing,0);assert.ok(s.vy < -8);
  run(v,116);assert.equal(s.phase,'miss');assert.match(s.reason,/还差/);
  tap(v,328,655);run(v,30);assert.equal(s.phase,'car');assert.equal(s.q,13);
  v.down(p);run(v,169);v.move({...p,x:377});run(v,83);v.move(p);run(v,225);v.up({id:1});
  assert.equal(s.phase,'land');assert.equal(s.attempts,2);
  assert.match(v.describe(),/已落到花廊/);
});

test('星桥放鸢，撤销触点或失焦会冻结航迹，重新按住能续飞，无残留方向',()=>{
  for(const cancel of [true,false]){
    const v=lib.span(null,false),s=v.state,p={id:1,x:328,y:655};
    v.resize(390);jumpToMoment('span',v,5);
    v.down(p);v.down({id:2,x:132,y:655});run(v,30);
    assert.ok(s.bank>.3);
    if(cancel)v.up({id:2},true);else v.blur();
    const before=[s.x,s.y,s.z,s.wing];run(v,150);assert.ok(s.paused);
    assert.deepEqual([s.x,s.y,s.z,s.wing],before);
    v.down({...p,id:7});run(v,70);
    assert.equal(s.paused,false);assert.ok(s.y<before[1]);assert.ok(Math.abs(s.bank)<.01);
    v.up({id:7});run(v,35);assert.equal(s.wing,0);
  }
});

test('星桥放鸢，从张翼时点接手可左右反向，环视不改变人物和落脚点',()=>{
  for(const width of [390,1280]){
    const v=lib.span(null,false),s=v.state;
    v.resize(width);jumpToMoment('span',v,5);
    assert.equal(s.phase,'air');assert.equal(s.wing,1);
    v.key(' ');v.key('ArrowLeft');run(v,22);
    assert.ok(s.vx<0&&s.bank<0);v.release('ArrowLeft');
    v.key('ArrowRight');run(v,109);v.release('ArrowRight');
    assert.ok(s.vx>0&&s.bank>0);run(v,290);v.release(' ');
    assert.equal(s.phase,'land');
    const before=[s.x,s.y,s.z,s.landing.x,s.landing.z];
    v.down({x:v.w*.21,y:340,id:1});v.move({x:v.w*.72,y:355,id:1});run(v,86);
    assert.match(v.describe(),/环视街侧/);
    v.up({id:1});run(v,110);assert.match(v.describe(),/身后视角/);
    assert.ok(Math.abs(s.z-before[2])<.001);
    assert.equal(s.landing.x,before[3]);assert.equal(s.landing.z,before[4]);
  }
});

test('星桥放鸢，宽窄屏重放都能接手，在同一块花廊地砖停下',()=>{
  let end;
  for(const width of [390,1280]){
    const v=lib.span(null,false);v.resize(width);
    for(let i=0;i<1300;i++){
      const done=replay('span',v,i);v.tick(1/60);
      if(i===1093)assert.match(v.describe(),/环视街侧/);
      if(done){assert.equal(i,1220);break;}
    }
    assert.equal(v.state.phase,'land');assert.equal(v.state.attempts,1);
    if(end)assert.deepEqual(v.state.landing,end);
    else end=v.state.landing;
    const z=v.state.z;
    v.key('ArrowUp');run(v,62);v.release('ArrowUp');
    assert.ok(v.state.z<z-3);v.key('r');assert.equal(v.state.phase,'car');
  }
});

test('星桥放鸢，中途失速会错过横索，回到缆车后短暂收翼能拉起',()=>{
  const v=lib.span(null,false),s=v.state;
  v.key('ArrowUp');run(v,360);v.release('ArrowUp');
  for(const duration of [50,7]){
    v.key(' ');run(v,74);v.release(' ');run(v,duration);
    assert.ok(s.wing<1);
    v.key(' ');run(v,94-duration);
    assert.equal(s.wing,1);
    v.key('ArrowRight');run(v,83);v.release('ArrowRight');run(v,228);v.release(' ');
    if(duration===50){
      assert.equal(s.phase,'miss');assert.match(v.describe(),/没能越过缆绳/);
      assert.equal(s.landing,null);v.key('r');v.release('r');assert.equal(s.phase,'car');
    }else{
      assert.equal(s.phase,'land');assert.equal(s.attempts,2);
      assert.ok(Math.abs(s.landing.offset)<.2);
    }
  }
});

test('星桥放鸢，从掠过车顶的时点接手可对准金盘，环视后能沿曲桥走回',()=>{
  const v=lib.span(null,false),s=v.state;
  v.resize(390);jumpToMoment('span',v,7);
  const p={id:1,x:328,y:655};
  v.down(p);v.move({...p,x:377});run(v,80);v.move(p);run(v,214);v.up(p);
  assert.equal(s.phase,'land');
  assert.ok(Math.abs(s.landing.offset)<.5&&Math.abs(s.landing.z+72.3)<.5);
  const x=s.x,z=s.z;
  v.down({id:1,x:154,y:355});v.move({id:1,x:370,y:321});run(v,100);v.up({id:1});
  assert.match(v.describe(),/环视街侧/);
  v.key('ArrowUp');run(v,240);v.release('ArrowUp');
  assert.ok(s.x>x+2&&s.z<z-12);
  v.key('ArrowDown');run(v,249);v.release('ArrowDown');run(v,100);
  assert.ok(Math.abs(s.x-x)<.4&&Math.abs(s.z-z)<1);
});

test('星桥放鸢，方向和距离预报包含回中后仍在滑行的余量',()=>{
  for(const width of [1280,390])for(const frames of [55,82,105]){
    const v=lib.span(null,false),s=v.state;
    v.resize(width);
    const p=width===390?{id:1,x:328,y:655}:{id:1,x:1187,y:637};
    v.down(p);run(v,360);v.up(p);v.down(p);run(v,width===390?168:169);
    v.move({...p,x:p.x+(width===390?49:75)});run(v,frames);
    const note=v.describe(),x=s.x;
    v.move(p);run(v,265);v.up(p);
    assert.equal(s.phase,'land');assert.ok(s.landing.x>x+1.8);
    const offset=s.landing.offset;
    if(frames===82){
      assert.match(note,/对准花廊/);assert.ok(Math.abs(offset)<.1);
    }else{
      const hint=note.match(/向([左右]) ([\d.]+) 米/);
      assert.ok(hint,note);assert.equal(hint[1],offset<0?'右':'左');
      assert.ok(Math.abs(+hint[2]-Math.abs(offset))<=.05,note);
    }
  }
});

test('星桥放鸢，过量右转可按预报反打，环视结束稍停后回到身后',()=>{
  const v=lib.span(null,false),s=v.state;
  v.key('ArrowUp');run(v,360);v.release('ArrowUp');
  v.key(' ');run(v,168);v.key('ArrowRight');run(v,105);v.release('ArrowRight');
  assert.match(v.describe(),/向左/);
  v.key('ArrowLeft');run(v,23);v.release('ArrowLeft');
  assert.match(v.describe(),/对准花廊/);
  run(v,182);v.release(' ');
  assert.equal(s.phase,'land');assert.ok(Math.abs(s.landing.offset)<.12);
  v.down({id:1,x:375,y:359});v.move({id:1,x:736,y:393});run(v,42);
  v.up({id:1});const turn=s.turn;
  assert.ok(Math.abs(turn)>1);run(v,11);assert.equal(s.turn,turn);
  run(v,30);assert.ok(Math.abs(s.turn)<Math.abs(turn));
  run(v,34);assert.match(v.describe(),/身后视角/);
});

test('星落观测站：从日晷取针，B 看手札，刷新续读同一页；打开目录不移动书签',()=>{
  let raw='',writes=0;
  const store={getItem:()=>raw,setItem:(key,value)=>{raw=value;writes++;}};
  for(const width of [1280,390]){
    raw='';writes=0;
    let v=lib.lastlight(store,false);v.resize(width);
    run(v,1080);
    assert.equal(v.state.mode,'cover');
    assert.equal(writes,0);
    tap(v,284,667);tap(v,184,238);
    assert.match(v.describe(),/第二章 旧日晷 第1页/);
    tap(v,159,264);v.key('B');
    assert.match(v.describe(),/守夜人手札，已拾铜针/);
    v.key('ArrowRight');assert.equal(v.state.page,0);
    v.key('b');v.key('ArrowRight');
    const before=raw,count=writes;
    v.key('m');v.key('Escape');v.key('r');run(v,105);v.key('m');
    assert.equal(before,raw);assert.equal(count,writes);
    v=lib.lastlight(store,false);v.resize(width);
    assert.match(v.describe(),/续读第二章 旧日晷 第2页/);
    tap(v,205,559);
    assert.equal(v.state.mode,'read');assert.equal(v.state.page,1);
    assert.ok(v.state.needle);assert.equal(v.state.visited,2);
    v.key('ArrowLeft');assert.match(v.describe(),/旧日晷 第1页，已拾铜针/);
  }
});

test('星落观测站：直达第五章，空槽不能越过；取针后从第二章返回，读完星图回信',()=>{
  for(const width of [1280,390]){
    const v=lib.lastlight(null,false);v.resize(width);
    v.key('5');tap(v,204,341);
    assert.match(v.describe(),/针槽空着/);
    v.key('a');assert.equal(v.state.endings,0);assert.equal(v.state.page,0);
    tap(v,283,676);assert.equal(v.state.returning,true);
    tap(v,166,268);tap(v,292,675);tap(v,292,675);
    assert.equal(v.state.chapter,4);assert.ok(v.state.needle);
    v.key('Enter');assert.equal(v.state.endings,0);
    tap(v,307,581);run(v,184);
    assert.match(v.describe(),/已收纸鸢回信/);
    assert.equal(v.state.page,1);assert.equal(v.state.visited,18);
  }
});

test('星落观测站：触屏小幅拖动、取消、失焦和第二指都不能翻页或误记取针',()=>{
  let writes=0;
  const v=lib.lastlight({getItem:()=>null,setItem:()=>writes++},false);
  v.resize(390);v.key('2');
  v.down({x:290,y:316,id:1});v.move({x:247,y:311,id:1});v.up({id:1});
  v.down({x:290,y:316,id:1});v.move({x:64,y:329,id:1});v.up({id:1},true);
  v.down({x:159,y:264,id:1});v.blur();v.up({x:159,y:264,id:1});
  v.down({x:159,y:264,id:1});v.down({x:165,y:278,id:2});v.up({id:2});v.resize(1024);v.up({id:1});
  assert.equal(writes,1);assert.equal(v.state.visited,2);
  assert.equal(v.state.needle,false);assert.equal(v.state.page,0);
  tap(v,159,264);
  v.down({x:308,y:377,id:1});v.move({x:97,y:380,id:1});v.up({id:1});
  assert.equal(writes,3);assert.equal(v.state.page,1);
  tap(v,365,38);assert.equal(v.state.hide,true);
  tap(v,290,675);assert.equal(v.state.hide,false);assert.equal(v.state.chapter,1);
});

test('星落观测站：留灯、改选纸鸢、刷新后分别回看，两封回信不覆盖新书签',()=>{
  let raw;
  const store={getItem:()=>raw,setItem:(_,v)=>{raw=v;}};
  let v=lib.lastlight(store,false);v.resize(390);
  v.key('2');v.key('Enter');v.key('3');v.key('a');
  v.key('5');v.key('Enter');
  const first=raw;
  assert.match(v.describe(),/选择留灯，铜针落向针槽/);
  assert.equal(v.state.endings,0);assert.equal(v.state.page,0);
  run(v,10);v.key('Enter');tap(v,292,674);v.key('d');run(v,11);
  assert.match(v.describe(),/选择留灯，铜针已嵌入，星盘亮起/);
  assert.equal(raw,first);assert.equal(v.state.endings,0);
  run(v,13);
  assert.match(v.describe(),/已收留灯回信/);
  v.key('m');tap(v,281,585);assert.equal(v.state.panel,'index');
  assert.equal(v.state.endings,1);
  v.key('Escape');tap(v,202,580);tap(v,289,585);
  assert.equal(v.state.route,2);
  for(let i=0;i<4;i++)v.key('ArrowRight');
  assert.match(v.describe(),/选择纸鸢，铜针落向针槽/);
  const second=raw;
  run(v,8);v.key('b');run(v,72);v.key('b');
  v.key('m');v.key('a');run(v,77);
  assert.match(v.describe(),/回看留灯回信/);
  v.key('Escape');v.key('Escape');
  assert.match(v.describe(),/选择纸鸢，铜针落向针槽/);
  run(v,16);assert.equal(v.state.endings,1);assert.equal(raw,second);
  assert.match(v.describe(),/选择纸鸢，铜针已嵌入，星盘亮起/);
  run(v,10);
  assert.equal(v.state.endings,3);
  assert.match(v.describe(),/观星台 第2页.*已收留灯与纸鸢回信/);
  v.key('1');v.key('ArrowRight');
  const before=raw;
  v=lib.lastlight(store,false);v.resize(1280);v.key('m');
  tap(v,128,584);assert.match(v.describe(),/回看留灯回信/);
  tap(v,196,630);tap(v,297,584);assert.match(v.describe(),/回看纸鸢回信/);
  tap(v,196,630);tap(v,237,669);
  assert.equal(raw,before);assert.match(v.describe(),/第一章 测风廊 第2页/);
});

test('星落观测站：序幕横拖可取消，暂停和目录停留都不写入书签',()=>{
  const v=lib.lastlight(null,false);v.resize(390);run(v,108);
  const t=v.state.film;
  v.down({id:1,x:73,y:320});v.move({id:1,x:279,y:335});
  assert.ok(v.state.film>10);v.up({id:1},true);
  assert.equal(v.state.film,t);assert.equal(v.state.playing,true);
  v.down({id:1,x:73,y:320});v.move({id:1,x:279,y:335});v.up({id:1});
  const stop=v.state.film;run(v,120);assert.equal(v.state.film,stop);
  v.key('m');run(v,120);v.key('m');assert.equal(v.state.visited,0);
  v.key(' ');run(v,12);assert.ok(v.state.film>stop);
  tap(v,353,676);assert.equal(v.state.chapter,2);
});

test('星落观测站：十个时间点在宽窄屏能进入所在章节，重放经补针到回看',()=>{
  const seconds=[.4,2.77,3.8,5.87,6.97,8.07,10.8,11.67,14.57,16.63];
  for(const width of [390,1280]){
    for(let i=0;i<seconds.length;i++){
      const v=lib.lastlight(null,false);v.resize(width);
      jumpToMoment('lastlight',v,i);
      assert.ok(Math.abs(v.state.film-seconds[i])<.009);
      tap(v,342,673);
      assert.equal(v.state.chapter,[0,0,1,1,1,2,2,3,3,4][i]);
      assert.equal(v.state.mode,'read');
    }
    const v=lib.lastlight(null,width===390);v.resize(width);
    for(let f=0;f<=2010;f++){assert.equal(replay('lastlight',v,f),f===2010);v.tick(1/60);}
    assert.match(v.describe(),/回看纸鸢回信/);
    v.key('Escape');v.key('Enter');assert.match(v.describe(),/观星台 第2页/);
  }
});

test('星落观测站：坏书签与禁用存储仍可读，本次临时书签可续读',()=>{
  for(const raw of ['{','{"page":99}']){
    const v=lib.lastlight({getItem:()=>raw,setItem:()=>{throw Error('disabled');}},true);
    v.resize(390);v.key('2');tap(v,288,672);v.key('ArrowRight');
    assert.match(v.describe(),/本次阅读/);
    v.key('m');v.key('Enter');assert.match(v.describe(),/旧日晷 第2页，已拾铜针/);
  }
});

test('星落观测站：补针入槽后才提示选信号，翻手札暂停落针，恢复和减弱动画均可接手',()=>{
  for(const width of [390,1280]){
    let raw='',writes=0;
    const store={getItem:()=>raw,setItem:(_,value)=>{raw=value;writes++;}};
    const v=lib.lastlight(store,false);v.resize(width);
    v.key('5');v.key('Enter');v.key('Enter');tap(v,159,264);
    v.key('ArrowRight');v.key('Enter');
    assert.match(v.describe(),/观星台 第1页，已拾铜针，铜针落向针槽/);
    assert.doesNotMatch(v.describe(),/选择留灯或放纸鸢/);
    const before=writes;
    run(v,7);tap(v,289,585);
    assert.equal(v.state.endings,0);assert.equal(v.state.page,0);
    v.key('b');run(v,75);v.key('b');
    assert.match(v.describe(),/铜针落向针槽/);
    run(v,24);
    assert.match(v.describe(),/铜针已嵌入，星盘亮起，选择留灯或放纸鸢/);
    assert.equal(writes,before);assert.equal(v.state.endings,0);
    const back=lib.lastlight(store,false);back.resize(width);back.key('Enter');
    assert.match(back.describe(),/铜针已嵌入/);
    back.key('a');assert.equal(back.state.endings,1);
    const reduced=lib.lastlight(null,true);reduced.resize(width);
    reduced.key('2');reduced.key('Enter');reduced.key('5');
    assert.match(reduced.describe(),/铜针已嵌入，星盘亮起，选择留灯或放纸鸢/);
    reduced.key('d');assert.equal(reduced.state.endings,2);
    reduced.key('3');reduced.key('a');reduced.key('5');reduced.key('Enter');
    assert.equal(reduced.state.endings,3);assert.equal(reduced.state.page,1);
    back.key('3');back.key('d');back.key('5');
    const saved=raw;
    tap(back,204,341);run(back,9);assert.equal(raw,saved);
    const mid=lib.lastlight(store,false);mid.resize(width);mid.key('Enter');
    assert.match(mid.describe(),/观星台 第1页.*选择纸鸢.*已收留灯回信/);
    assert.equal(mid.state.endings,1);assert.equal(raw,saved);
    mid.key('Enter');run(mid,8);mid.key('r');run(mid,64);
    assert.equal(mid.state.mode,'film');assert.equal(mid.state.endings,1);assert.equal(raw,saved);
    mid.key('m');mid.key('Enter');tap(mid,292,674);run(mid,35);
    const done=lib.lastlight(store,false);done.resize(width);done.key('Enter');
    assert.match(done.describe(),/观星台 第2页.*已收留灯与纸鸢回信/);
  }
});

test('雾杉邮轨 · 快车平滑限速，制动按下即刻接管，拖出取消不回油',()=>{
  let reference;
  for(const fps of [20,30,60,120]){
    const v=lib.trestle(null,false);v.resize(390);
    const step=n=>{for(let i=0;i<Math.round(fps*n);i++)v.tick(1/fps);};
    step(.6);tap(v,218,686);step(11);
    assert.equal(v.state.speed,4.6);
    step(.4);
    assert.match(v.describe(),/进站限速/);
    const {speed,metres}=v.state;
    assert.ok(speed>2.6&&speed<4.6);
    reference??=metres;
    assert.ok(Math.abs(metres-reference)<1e-8);
    v.down({x:134,y:686,id:1});assert.equal(v.state.throttle,0);
    v.move({x:89,y:525,id:1});v.up({id:1},true);step(1);
    assert.equal(v.state.speed,0);
    assert.ok(Math.abs(v.state.metres-metres-speed*speed/10.2)<1e-8);
  }
});
test('雾杉邮轨 · 首次进站亮黄后等三分之二秒仍可投袋，放任滑行不会自动停靠',()=>{
  for(const fps of [24,30,60,120]){
    const v=lib.trestle(null,false),pass=lib.trestle(null,true);
    for(const g of [v,pass]){
      g.resize(390);
      for(let j=0;j<Math.round(.6*fps);j++)g.tick(1/fps);
      tap(g,218,686);
    }
    let start,end;
    for(let i=0;i<fps*16;i++){
      v.tick(1/fps);pass.tick(1/fps);
      if(pass.describe().includes('现在制动'))start??=i;
      if(i-start===Math.round(2*fps/3)){
        assert.equal(v.state.speed,2.6);
        assert.match(v.describe(),/现在制动/);
        tap(v,134,686);
      }
      if(pass.describe().includes('先刹停'))end??=i;
    }
    assert.ok(Math.abs((end-start)/fps-2.24/2.6)<1/fps);
    assert.equal(pass.state.speed,2.6);
    assert.match(pass.describe(),/已过邮杆.*先刹停/);
    assert.match(v.describe(),/车门已对齐/);
    tap(v,325,686);run(v,72);assert.equal(v.state.mail,'签收');
    tap(v,218,686);run(v,60);tap(v,218,686);run(v,66);
    assert.equal(v.state.speed,4.6);
  }
});
test('雾杉邮轨 · 提前停车后小步前进，投袋边缘移出、双指和失焦不误投',()=>{
  const v=lib.trestle(null,false);v.resize(390);
  run(v,36);tap(v,218,686);run(v,792);tap(v,134,686);
  run(v,36);tap(v,325,686);
  assert.match(v.describe(),/未到邮杆，小步前进/);
  tap(v,218,686);assert.equal(v.state.throttle,1.16);
  run(v,145);assert.match(v.describe(),/现在制动/);
  tap(v,134,686);run(v,24);assert.match(v.describe(),/车门已对齐/);
  v.down({x:379,y:686,id:1});v.up({x:383,y:686,id:1});
  assert.equal(v.state.mail,'在车');
  for(const x of [49,218,325]){
    v.down({x:143,y:251,id:1});v.down({x,y:686,id:2});
    v.move({x:90,y:207,id:1});v.up({x,y:686,id:2});v.up({id:1});
    assert.equal(v.state.throttle,0);assert.equal(v.state.mail,'在车');
  }
  assert.ok(v.state.zoom>1);
  v.down({x:325,y:686,id:1});v.blur();v.up({x:325,y:686,id:1});
  v.key('Escape');assert.equal(v.state.zoom,1);
  tap(v,325,686);run(v,27);tap(v,325,686);run(v,41);
  assert.equal(v.state.mail,'签收');
});
test('雾杉邮轨 · 飞送时按下跨签收松手保留回执，重新点再寄才开始下一趟',()=>{
  const v=lib.trestle(null,false);v.resize(390);
  let frame=0;
  const until=t=>{const next=Math.round(t*60);run(v,next-frame);frame=next;};
  for(const [t,x] of [[.6,218],[15.65,134],[16.36,325],[16.84,49],[18.30,134],[19.46,325]]){
    until(t);tap(v,x,686);
  }
  until(20.50);assert.equal(v.state.mail,'投递中');
  v.down({x:325,y:686,id:1});
  until(20.63);assert.equal(v.state.mail,'签收');
  v.up({x:325,y:686,id:1});
  assert.equal(v.state.mail,'签收');assert.equal(v.state.throttle,0);
  tap(v,325,686);assert.equal(v.state.mail,'在车');assert.equal(v.state.throttle,2.6);
});
test('雾杉邮轨 · 投递中换季保留进度，天气键拖出不触发',()=>{
  for(const [width,x,y] of [[1280,1213,43],[390,343,36]]){
    const v=lib.trestle(null,false);v.resize(width);
    run(v,1407);v.key(' ');run(v,36);v.key('Enter');run(v,18);
    const {flight,metres}=v.state;
    assert.equal(v.state.mail,'投递中');
    v.down({x,y,id:1});v.move({x,y:y+52,id:1});v.up({x,y:y+52,id:1});
    assert.equal(v.state.night,true);
    tap(v,x,y);assert.equal(v.state.night,false);
    assert.equal(v.state.flight,flight);assert.equal(v.state.view,2);
    run(v,23);assert.ok(v.state.frost>0&&v.state.frost<1);
    tap(v,x,y);run(v,31);
    assert.equal(v.state.frost,1);assert.equal(v.state.metres,metres);
    assert.match(v.describe(),/站台，雪夜，已停车.*邮袋签收/);
  }
});
test('雾杉邮轨 · 转动镜头时另一指按下即制动，双指缩放经过按键不误触',()=>{
  for(const width of [375,659,660,1366])for(const fps of [30,60,90,120,144]){
    const v=lib.trestle(null,false);v.resize(width);
    const small=width<660,p={id:10,x:small?120:360,y:110};
    const brake={id:2,x:small?134:997,y:small?686:571};
    const step=t=>{for(let i=0;i<Math.round(fps*t);i++)v.tick(1/fps);};
    const until=cue=>{
      while(v.state.time<16&&!v.describe().includes(cue))v.tick(1/fps);
      assert.ok(v.describe().includes(cue),v.describe());
    };
    v.down(p);v.down({...brake,y:510});v.move(brake);v.up(brake);v.up(p);
    assert.ok(v.state.zoom>1);assert.equal(v.state.throttle,2.6);
    v.down(p);v.move({...p,x:p.x+30});
    const back={...brake,x:small?49:896};
    v.down(back);v.up(back);v.up(p);assert.equal(v.state.throttle,2.6);
    v.key('Escape');tap(v,small?218:1098,brake.y);
    until('准备制动');v.down(p);step(.18);v.move({...p,x:p.x+30});
    until('现在制动');step(.18);assert.match(v.describe(),/现在制动/);
    const {metres,speed,yaw}=v.state;
    assert.notEqual(yaw,0);
    v.down(brake);assert.equal(v.state.throttle,0);
    v.move({...p,x:p.x+40});assert.ok(v.state.yaw<yaw);
    step(.07);v.up(brake);step(.10);
    v.down({...brake,id:3});step(.07);v.up({...brake,id:3});v.up({...p,x:p.x+40});
    step(.80);assert.equal(v.state.zoom,1);assert.equal(v.state.speed,0);
    assert.ok(Math.abs(v.state.metres-metres-speed*speed/10.2)<1e-8);
    assert.match(v.describe(),/车门已对齐/);
  }
});

test('星桥放鸢，新旧触点均能滑回按下处，落地可点顶部或侧键停住视角，前进或再点回正',()=>{
  let end;
  for(const x of [292,328,276]){
    const v=lib.span(null,false),s=v.state,p={id:1,x,y:655};
    v.resize(390);v.down(p);run(v,196);v.up(p);run(v,175);
    v.down(p);run(v,168);assert.match(v.describe(),/向右滑/);
    v.move({...p,x:x+48});run(v,7);
    assert.ok(s.bank>.18&&s.trailing>0&&s.trailing<s.bank);
    run(v,60);assert.match(v.describe(),/准备回中/);
    run(v,15);assert.match(v.describe(),/对准花廊，滑回中位/);
    v.move({...p,x:x+3});run(v,8);
    assert.ok(s.bank>0&&s.bank<s.trailing&&s.wing===1);
    assert.match(v.describe(),/对准花廊，按住展翼/);
    run(v,200);v.up(p);assert.equal(s.phase,'land');
    if(end)assert.deepEqual(s.landing,end);
    else end=s.landing;
    const finger={id:3,x:101,y:289};
    v.down(finger);v.move({...finger,x:278,y:363});v.up(finger);
    const turn=s.turn,tilt=s.tilt;
    tap(v,195,41);run(v,135);
    assert.ok(turn< -1&&tilt>.1);
    assert.equal(s.turn,turn);assert.equal(s.tilt,tilt);
    assert.match(v.describe(),/环视街侧，已停住视角/);
    const old=s.z;
    if(x===292)v.down(p);
    else if(x===328)tap(v,195,41);
    else v.key('r');
    run(v,5);
    assert.equal(s.pinned,false);
    if(x!==276)assert.match(v.describe(),/视角回正中/);
    run(v,87);
    if(x===276)assert.equal(s.phase,'car');
    else{
      assert.match(v.describe(),/身后视角/);
      if(x===292)assert.ok(s.z<old-5);
      else{
        assert.ok(Math.abs(s.z-old)<.001);
        v.down(finger);v.move({...finger,x:12,y:239});v.up(finger);
        const angle=s.turn;
        tap(v,292,562);run(v,103);
        assert.ok(s.pinned&&angle>.46&&s.turn===angle);
        tap(v,292,562);run(v,7);assert.match(v.describe(),/视角回正中/);
        run(v,86);
        assert.ok(!s.pinned&&Math.abs(s.turn)<.01&&Math.abs(s.z-old)<.001);
        assert.match(v.describe(),/身后视角/);
      }
    }
  }
});

test('星桥放鸢，拱前最后一拍新按下可接起跳，松开或取消不会自行起跳',()=>{
  for(const op of ['hold','release','cancel','carry']){
    const v=lib.span(null,false),s=v.state,p={id:1,x:292,y:655};
    v.resize(390);v.down(p);run(v,196);
    if(op!=='carry')v.up(p);
    run(v,134);assert.equal(s.phase,'car');assert.ok(s.ride>2.67&&s.ride<2.9);
    if(op!=='carry')v.down(p);
    if(op==='release'||op==='cancel')v.up(p,op==='cancel');
    if(op==='cancel'){assert.ok(s.paused);tap(v,159,240);}
    run(v,22);
    assert.equal(s.attempts,op==='hold'?1:0);
    if(op==='hold')assert.equal(s.phase,'air');
    else{
      assert.equal(s.phase,'car');
      if(op==='carry'){assert.match(v.describe(),/松开再按/);v.up(p);}
      v.down(p);run(v,44);assert.equal(s.phase,'air');assert.equal(s.wing,1);
    }
  }
});

test('星桥放鸢，收翼后再撑开的预报能分清缆绳、横车和月台，等待后重飞仍有效',()=>{
  const v=lib.span(null,false),s=v.state;
  v.key('ArrowUp');run(v,360);v.release('ArrowUp');
  for(const [first,coast,warning,reason] of [[180,32,/越索高度不足/,'缆绳'],[194,39,/会碰到车顶/,'车顶'],[208,42,/会碰到下层月台/,'下层月台']]){
    run(v,163);v.key(' ');run(v,first);v.release(' ');run(v,coast);
    v.key(' ');assert.equal(s.phase,'air');assert.match(v.describe(),warning);
    run(v,74);v.release(' ');
    assert.equal(s.phase,'miss');assert.ok(s.y>0&&s.reason.endsWith(reason));
    assert.equal(s.landing,null);v.key('r');v.release('r');
  }
  run(v,126);v.key(' ');run(v,168);v.key('ArrowRight');run(v,82);
  assert.match(v.describe(),/对准花廊，松开方向键/);
  v.release('ArrowRight');run(v,210);v.release(' ');
  assert.equal(s.phase,'land');assert.equal(s.attempts,4);
});

test('星桥放鸢，窄屏打过量仍会偏航，反向滑回可以自行修正',()=>{
  for(const correct of [false,true]){
    const v=lib.span(null,true),s=v.state,p={id:1,x:292,y:655};
    v.resize(390);v.down(p);run(v,196);v.up(p);run(v,173);
    v.down(p);run(v,168);v.move({...p,x:340});run(v,105);
    assert.match(v.describe(),/向左滑/);assert.ok(s.bank>.3);
    if(correct){
      v.move({...p,x:244});run(v,23);assert.ok(s.bank<0);
      assert.match(v.describe(),/对准花廊，滑回中位/);
      v.move(p);assert.match(v.describe(),/按住展翼/);
    }
    run(v,179);v.up(p);
    if(correct){assert.equal(s.phase,'land');assert.ok(Math.abs(s.landing.offset)<.2);}
    else{assert.equal(s.phase,'miss');assert.match(v.describe(),/偏到花廊右侧/);}
  }
});

test('星桥放鸢，半程滑动一见回中箭头即可照做，反打时箭头反向',()=>{
  const v=lib.span(null,false),s=v.state,p={id:1,x:292,y:655};
  v.resize(390);v.down(p);run(v,193);v.up(p);run(v,181);
  v.down(p);run(v,46);v.up(p);run(v,196);
  assert.equal(s.phase,'miss');tap(v,p.x,p.y);run(v,49);v.down(p);
  assert.match(v.describe(),/预计落点需向右 .*向右滑/);
  run(v,60);v.move({...p,x:320});run(v,185);
  assert.match(v.describe(),/准备回中/);
  run(v,1);assert.match(v.describe(),/滑回中位（向左）/);
  v.move(p);assert.match(v.describe(),/对准花廊，按住展翼/);
  run(v,200);v.up(p);assert.equal(s.phase,'land');assert.ok(Math.abs(s.landing.offset)<.65);
  v.key('r');v.release('r');v.down(p);run(v,168);
  v.move({...p,x:340});run(v,105);v.move({...p,x:264});run(v,34);
  assert.match(v.describe(),/滑回中位（向右）/);
  v.move(p);run(v,175);v.up(p);assert.equal(s.phase,'land');
});

test('星桥放鸢，翼梢迎风弯曲与吊带悬摆不改航迹，减少动态时停用，重试清空',()=>{
  const landings=[];
  for(const reduced of [false,true]){
    const v=lib.span(null,reduced),s=v.state;
    v.key('ArrowUp');run(v,360);v.release('ArrowUp');v.key(' ');run(v,52);
    const bend=[];
    for(let i=52;i<168;i++){run(v,1);bend.push(s.flex);}
    if(reduced)assert.ok(bend.every(value=>value===0));
    else assert.ok(Math.max(...bend)>.12&&Math.min(...bend)<-.12);
    v.key('ArrowRight');run(v,19);
    if(reduced){
      assert.equal(s.swing,0);assert.equal(s.tip,0);
    }else assert.ok(s.swing<-.1&&s.tip>.09);
    run(v,63);v.release('ArrowRight');run(v,19);
    if(reduced)assert.equal(s.tip,0);
    else assert.ok(s.tip<-.09&&s.bank>0);
    run(v,161);
    assert.equal(s.phase,'land');landings.push(s.landing);
    v.release(' ');v.key('r');v.release('r');
    assert.equal(s.flex,0);assert.equal(s.swing,0);assert.equal(s.tip,0);assert.equal(s.tipRate,0);
  }
  assert.deepEqual(...landings);
});

test('风轮快递 · 在右轨预选出口，第一按先转肩，第二按接左轨或撤回走右路',()=>{
  for(const width of [390,1280])for(const second of ['a','d','']){
    const v=lib.skate(null,false);v.resize(width);
    const s=v.state;
    jumpToMoment('skate',v,7);v.key('e');run(v,70);
    assert.ok(s.d>=195&&s.d<196&&s.rail===2);
    assert.match(v.describe(),/留右直行.*按左两次靠轨/);
    v.key('a');v.release('a');
    assert.match(v.describe(),/右道，磨轨.*已选中道.*再左移一次/);
    assert.doesNotMatch(v.describe(),/按左两次/);
    run(v,6);
    assert.ok(s.x>2&&s.dx===0&&s.xGoal===0);
    assert.ok(s.bank>.3&&s.bank>s.hips&&s.hips>s.swing);
    if(second){
      v.key(second);v.release(second);
      assert.equal(s.xGoal,second==='a'?-2.1:2.1);
      assert.doesNotMatch(v.describe(),/再左移一次/);
    }
    run(v,16);
    assert.ok(s.rail===2&&s.d<204&&s.x>2);
    run(v,9);
    assert.ok(s.air&&s.d>204);
    if(!second)assert.match(v.describe(),/已选中道.*再左移一次/);
    if(second==='a'){
      const speed=s.dx;
      assert.ok(s.x>0&&speed<0&&Math.abs(speed)<s.speed*.6);
      run(v,15);
      assert.ok(!s.air&&s.x> -1.5&&s.x< -.8&&s.dx< -4&&s.dx>speed&&s.bank>.5);
      run(v,71);
    }else run(v,86);
    if(second){
      assert.ok(s.d>234&&s.crashes===0);
      if(second==='a')assert.equal(s.rail,3);
      else assert.ok(s.rail===-1&&s.x>1.91);
    }else{
      assert.equal(s.mode,'fall');assert.equal(s.checkpoint,209);
      v.key('r');assert.equal(s.mode,'fall');run(v,10);
      v.key('r');assert.match(v.describe(),/209 米.*左移一次/);
      v.key('a');v.release('a');assert.match(v.describe(),/已选左道/);
      run(v,95);
      assert.ok(s.d>234&&s.x< -1.47&&s.crashes===1&&s.rail===-1);
    }
  }
});

test('风轮快递 · 方向键微滑保留整格，拖出后连续转向，另一指可独立松轨',()=>{
  const v=lib.skate(null,false);v.resize(390);
  const s=v.state;
  jumpToMoment('skate',v,7);
  v.down({id:3,x:235,y:650});run(v,70);
  v.down({id:5,x:45,y:652});v.move({id:5,x:53,y:654});
  assert.equal(s.xGoal,0);assert.match(v.describe(),/已选中道/);
  v.move({id:5,x:19,y:656});
  assert.ok(s.xGoal< -.4&&s.xGoal> -.5);
  v.up({id:5});run(v,9);
  tap(v,45,652);assert.equal(s.xGoal,-2.1);
  run(v,12);assert.equal(s.rail,2);
  v.up({id:3},true);run(v,1);
  assert.ok(s.air&&s.rail===-1);
  run(v,97);
  assert.ok(s.d>234&&s.x< -1.47&&s.rail===-1&&s.crashes===0);

  const keys=lib.skate(null,false);keys.resize(390);
  jumpToMoment('skate',keys,8);
  keys.down({id:5,x:45,y:652});keys.move({id:5,x:19,y:652});
  assert.ok(keys.state.xGoal< -.4);
  keys.move({id:5,x:45,y:652});assert.equal(keys.state.xGoal,0);
  tap(keys,45,652);keys.move({id:5,x:47,y:652});keys.up({id:5});
  assert.equal(keys.state.xGoal,-2.1);
  run(keys,75);assert.ok(keys.state.d>234&&keys.state.crashes===0);
});

test('风轮快递 · 离轨空中拖到中道会预警，继续拖向左轨能脱险',()=>{
  const v=lib.skate(null,false);v.resize(390);
  jumpToMoment('skate',v,8);
  v.down({id:4,x:220,y:417});v.move({id:4,x:158,y:425});
  assert.ok(v.state.air&&v.state.xGoal>0&&v.state.xGoal<.3);
  assert.match(v.describe(),/中道有墩.*再左移一次/);
  v.move({id:4,x:84,y:425});v.up({id:4});
  assert.match(v.describe(),/已选左道/);
  v.down({id:8,x:235,y:650});run(v,73);
  assert.ok(v.state.d>234&&v.state.rail===3&&v.state.crashes===0);

  for(const end of [214,220,226]){
    const back=lib.skate(null,false);back.resize(390);
    jumpToMoment('skate',back,8);
    const p=x=>({id:9,x,y:420});
    back.down(p(220));
    for(let x=216;x>=152;x-=4){back.move(p(x));back.tick(1/120);}
    assert.match(back.describe(),/已选中道/);
    for(let x=156;x<=212;x+=4){back.move(p(x));back.tick(1/120);}
    if(end!==220)back.move(p(end));
    back.up(p(end));
    assert.equal(back.state.xGoal,2.1);assert.match(back.describe(),/已选右道/);
    run(back,72);
    assert.ok(back.state.d>234&&back.state.x>1.91&&back.state.crashes===0);
  }
  const handoff=lib.skate(null,false);handoff.resize(390);
  jumpToMoment('skate',handoff,8);
  handoff.down({id:4,x:220,y:420});handoff.move({id:4,x:84,y:420});
  handoff.key('a');handoff.release('a');
  handoff.move({id:4,x:172,y:420});handoff.up({id:4,x:220,y:420});
  assert.equal(handoff.state.xGoal,-2.1);
  run(handoff,72);assert.ok(handoff.state.d>234&&handoff.state.crashes===0);

  const rail=lib.skate(null,false);rail.resize(390);
  jumpToMoment('skate',rail,6);
  rail.down({id:9,x:220,y:420});rail.move({id:9,x:227,y:420});
  rail.down({id:3,x:235,y:650});run(rail,120);
  assert.equal(rail.state.rail,2);
  rail.move({id:9,x:152,y:420});assert.match(rail.describe(),/已选中道/);
  rail.move({id:9,x:220,y:420});assert.equal(rail.state.xGoal,2.1);
});

test('风轮快递 · 预警取决于轮子能否及时过墩，晚按不会误报安全',()=>{
  // 60 Hz 下单次轻触 4 帧，两次按下相隔 9 帧。半格拖动后分别验证两个方向和起跳。
  for(const width of [390,1280])for(const [at,key] of [
    [103,'left'],[106,'left'],[220,'grind'],[223,'right'],[223,'jump'],[227,'jump'],
    [229,'left'],[229,'right'],[229,'jump']
  ]){
    const v=lib.skate(null,false),s=v.state;v.resize(width);
    const x=width===390?{left:45,right:120,grind:235,jump:334}:{left:75,right:155,grind:997,jump:1203};
    const press=action=>{
      v.down({x:x[action],y:650,id:1});run(v,4);v.up({id:1});
    };
    const reach=d=>{while(s.mode==='run'&&s.d<d)v.tick(1/60)};
    tap(v,v.w/2,v.h*.8);
    if(at<111){
      reach(76);press('right');reach(at);
      assert.match(v.describe(),at===103?/左移两次或跳起/:/横移太晚/);
      press('left');run(v,5);press('left');reach(114);
    }else{
      reach(90);press('left');reach(130);press('right');reach(140);press('right');
      reach(156);v.down({x:x.grind,y:650,id:2});reach(205);
      const drag=key==='grind'?(width===390?108:246):(width===390?30:68);
      const p=i=>({x:v.w/2-drag*i/5,y:420,id:3});
      v.down(p(0));
      for(let i=1;i<=5;i++){v.move(p(i));run(v,2);}
      v.up(p(5));reach(at);
      if(key==='grind'){
        assert.match(v.describe(),/保持按住.*即将上轨/);
        assert.doesNotMatch(v.describe(),/横移或跳起/);
        reach(235);assert.ok(s.rail===3&&s.crashes===0);continue;
      }
      assert.ok(s.xGoal>1.17&&s.xGoal<1.19&&!s.air);
      if(at===223)assert.match(v.describe(),/右移或跳起/);
      if(at===227)assert.match(v.describe(),/立刻跳起/);
      if(at===229){
        assert.match(v.describe(),/横移太晚/);
        assert.doesNotMatch(v.describe(),/两侧可过|再左移|或跳起/);
      }
      press(key);reach(235);
    }
    if(at===106||at===229){
      assert.equal(s.mode,'fall');assert.equal(s.hit.d,at===106?111:233);
    }else assert.ok(s.mode==='run'&&s.d>=(at===103?114:235));
  }
  // 同一帧左移可过，轻点起跳可能因为蓄力来不及而擦到墩脚。
  for(const [hz,lastLeft,lastJump] of [[30,175,170],[60,349,340]]){
    for(const [frame,x,tip,mode,hold] of [
      [5*hz,334,/条纹墩.*向左横移/,'run',true],
      [5*hz,334,/条纹墩.*向左横移/,'fall'],
      [lastJump,334,/横移或跳起/,'run'],
      [lastJump+1,334,/立刻左移/,'fall'],
      [lastLeft,45,/立刻左移/,'run'],
      [lastLeft+1,45,/横移太晚/,'fall']
    ]){
      const v=lib.skate(null,false);v.resize(390);
      for(let i=0;i<frame;i++){
        if(i===Math.ceil(.65*hz))tap(v,127,562);
        if(i===Math.ceil(1.1*hz))v.down({id:1,x:235,y:650});
        if(i===Math.ceil(2.65*hz))v.up({id:1},true);
        if(i===Math.ceil(4.033*hz))tap(v,330,563);
        if(i)v.tick(1/hz);
      }
      assert.match(v.describe(),tip);
      if(frame!==lastJump)assert.doesNotMatch(v.describe(),/或跳起/);
      v.down({x,y:652,id:2});
      if(frame===5*hz)assert.match(v.describe(),/继续蓄力/);
      if(frame===lastJump)assert.match(v.describe(),/松开起跳/);
      if(!hold)v.up({id:2});
      run(v,72);
      assert.equal(v.state.mode,mode);
      if(mode==='run')assert.ok(v.state.d>113);
    }
  }
  for(const fps of [30,60,120])for(const branch of ['left','late','jump','lateJump']){
    const v=lib.skate(null,true),s=v.state;
    jumpToMoment('skate',v,9);v.key('e');
    run(v,branch==='late'?42:branch==='lateJump'?39:26);
    if(branch==='jump'||branch==='lateJump'){
      v.key(' ');v.release(' ');run(v,8);
      if(branch==='lateJump'){
        assert.ok(s.air);assert.match(v.describe(),/墩脚.*余高不足/);
        run(v,4);assert.equal(s.mode,'fall');continue;
      }
      assert.ok(s.air);assert.match(v.describe(),/现在翻板/);
      assert.doesNotMatch(v.describe(),/中道有墩|再左移/);
      v.key('f');assert.equal(s.flip,'踢翻板');
    }else{
      v.key('a');v.release('a');
      assert.match(v.describe(),branch==='late'?/横移太晚/:/已选左道/);
    }
    for(let i=0;i<fps;i++)v.tick(1/fps);
    if(branch==='late')assert.match(v.describe(),/摔倒.*右前轮擦到墩左端/);
    else{
      assert.ok(s.d>234&&s.crashes===0);
      if(branch==='left')assert.equal(s.rail,3);
      else assert.equal(s.tricks,2);
    }
  }
});

test('风轮快递 · 接板承重早于锁轨分，计分时不再下压，轨尾自然滑出时板高连续',()=>{
  const v=lib.skate(null,false),s=v.state;
  jumpToMoment('skate',v,6);v.key('e');run(v,17);
  assert.ok(s.d<159&&s.lead>0&&s.lead<.5&&s.air);
  for(let i=0;i<24;i++){
    const {boardY,lead}=s;
    v.tick(1/120);
    assert.ok(s.boardY<boardY&&boardY-s.boardY<.074);
    assert.ok(s.lead>=lead&&s.lead-lead<.09);
  }
  assert.ok(s.d>=162&&s.d<165&&s.contact===2&&s.rail===-1);
  assert.match(v.describe(),/右道，磨轨.*侧空翻锁轨.*松开离轨/);
  assert.doesNotMatch(v.describe(),/即将上轨/);
  assert.equal(s.score,5755);
  const seated=s.touchRail,y=s.boardY;
  run(v,7);
  assert.ok(s.rail===2&&s.contact===2&&s.touchRail===seated);
  assert.match(v.describe(),/侧空翻锁轨/);
  assert.equal(s.score,6835);assert.equal(s.boardY,y);
  run(v,103);
  assert.ok(s.d<204&&s.rail===2&&s.boardY===y);
  run(v,1);
  assert.ok(s.d>204&&s.contact===-1&&s.air&&s.lowPop);
  assert.ok(s.boardY>y&&s.boardY-y<.025);
});

test('风轮快递 · 接板前取消可落回地面，接板后取消从轨顶滑出，先按起跳则能主动翻板',()=>{
  const approach=lib.skate(null,false);approach.resize(390);
  jumpToMoment('skate',approach,6);
  const entry=approach.state;
  approach.down({id:3,x:235,y:650});run(approach,22);
  assert.ok(entry.air&&entry.lead>.8&&entry.contact===-1);
  const aligned=entry.lead;
  approach.up({id:3},true);run(approach,1);
  assert.ok(entry.lead<aligned&&entry.lead>aligned-.18);
  run(approach,13);
  assert.ok(entry.d>165&&!entry.air&&entry.lead===0&&entry.contact===-1&&entry.rail===-1);
  assert.equal(entry.score,5755);
  for(const jump of [false,true]){
    const v=lib.skate(null,false);v.resize(390);
    const s=v.state;
    jumpToMoment('skate',v,6);
    v.down({id:3,x:235,y:650});run(v,29);
    const y=s.boardY;
    if(jump)v.down({id:4,x:334,y:656});
    v.up({id:3},true);run(v,1);
    assert.ok(s.air&&s.contact===-1&&s.y>.74&&s.boardY>y);
    assert.doesNotMatch(v.describe(),/锁轨/);
    assert.equal(s.lowPop,!jump);
    run(v,8);
    assert.ok(s.d>165&&s.rail===-1);
    assert.equal(s.score,5755);
    if(jump)tap(v,330,563);
    run(v,66);assert.equal(s.tricks,jump?2:1);
  }
});

test('晚霞泊车点邻车保留选择，连点改向立即开始，车头对正后再切跟车',()=>{
  for(const [x,y,slot] of [[588,289,0],[875,330,1]]){
    const v=lib.park(null,false);v.resize(1280);
    tap(v,x,y);assert.equal(v.state.slot,slot);assert.equal(v.state.note,'');
  }
  for(const [w,parked,lot,edge,centre,wheel,neighbour,start] of [
    [390,[327,452],[102,295],[78,350],[190,355],[264,382],[323,376],[302,680]],
    [1280,[1062,510],[483,268],[495,341],[637,341],[785,392],[870,380],[772,667]]
  ]){
    const v=lib.park(null,false);v.resize(w);
    tap(v,...parked);assert.match(v.describe(),/已占用/);assert.equal(v.state.slot,-1);
    tap(v,...lot);run(v,113);
    tap(v,w/2,36);assert.equal(v.state.note,'');assert.equal(v.state.out,false);
    tap(v,...edge);assert.match(v.describe(),/A 位，车头朝内，.*已占用/);
    tap(v,...centre);run(v,27);
    tap(v,...neighbour);assert.match(v.describe(),/A 位，车头朝外，.*已占用/);
    tap(v,...wheel);assert.match(v.describe(),/A 位，车头朝内/);
    run(v,9);tap(v,...centre);tap(v,...start);
    assert.equal(v.state.playing,true);assert.equal(v.state.gear,'D');
    assert.equal(v.state.camera,'预览');
    run(v,10);
    const pose=v.state.vehicle;
    v.key(' ');run(v,30);
    assert.equal(v.state.camera,'预览');assert.deepEqual(v.state.vehicle,pose);
    v.key(' ');run(v,11);
    assert.equal(v.state.camera,'预览');
    run(v,6);
    assert.equal(v.state.camera,'跟车');assert.ok(Math.abs(v.state.time-.45)<1e-8);
    run(v,243);
    assert.match(v.describe(),/俯视，A 位，车头朝外，R 挡/);
  }
  for(const reduced of [false,true]){
    const v=lib.park(null,reduced);v.resize(390);
    tap(v,313,325);run(v,67);
    for(const n of [25,17,18]){tap(v,190,355);run(v,n);}
    tap(v,302,680);run(v,20);
    assert.match(v.describe(),/B 位，车头朝外，D 挡/);
    assert.equal(v.state.camera,reduced?'跟车':'预览');
    run(v,12);
    assert.equal(v.state.camera,'跟车');
    assert.ok(Math.abs(v.state.time-32/60)<1e-8);
    v.key('r');run(v,37);assert.equal(v.state.phase,'aim');
    tap(v,302,680);assert.equal(v.state.camera,'跟车');
  }
});

test('晚霞泊车拖向切镜线先提示下一镜，来回拖动只在实切时换镜，取消还原',()=>{
  for(const w of [390,1280])for(const out of [false,true]){
    const v=lib.park(null,false),small=w===390;
    v.resize(w);v.key(out?'1':'2');if(out)v.key('f');v.key('Enter');run(v,180);v.key(' ');
    const old=v.state.vehicle,anchor=v.state.time,total=out?9.5:8.6,last=out?4.97:4.58;
    const start=(small?77:464)+(small?126:232)*anchor/total;
    const point=t=>({id:9,x:start+(t-anchor)*(small?336:232)/total,y:small?680:667});
    v.down(point(anchor));run(v,7);
    for(const [t,now,next] of [
      [3.25,'跟车'],[3.37,'跟车','俯视'],[3.31,'跟车'],[3.47,'跟车','俯视'],
      [3.49,'俯视'],[3.67,'俯视'],[3.61,'俯视','跟车'],[3.47,'跟车'],
      [last-.01,'俯视','入位'],[last+.01,'入位'],[last+.18,'入位'],
      [last+.12,'入位','俯视'],[last-.01,'俯视']
    ]){
      v.move(point(t));
      assert.ok(Math.abs(v.state.time-t)<1e-8);
      assert.equal(v.state.camera,now);
      assert.equal(v.describe().split('即将切至')[1],next);
    }
    v.up(point(last-.01),true);
    assert.deepEqual(v.state.vehicle,old);assert.equal(v.state.time,anchor);
    assert.doesNotMatch(v.describe(),/精调，|定位，|即将切至/);
    v.down(point(anchor));run(v,7);
    for(const [t,name] of [[3.65,'俯视'],[3.34,'跟车'],[3.85,'俯视'],[last-.07,'俯视'],[last+.2,'入位']]){
      v.move(point(t));const pose=v.state.vehicle;
      assert.equal(v.state.camera,name);assert.ok(Math.abs(v.state.time-t)<1e-8);
      run(v,6);assert.deepEqual(v.state.vehicle,pose);assert.equal(v.state.camera,name);
    }
    v.move(point(last-.06));v.up(point(last-.06));run(v,9);
    assert.equal(v.state.camera,'俯视');assert.equal(v.state.playing,false);
    assert.ok(Math.abs(v.state.time-last+.06)<1e-8);
    tap(v,small?44:407,small?680:667);run(v,5);
    assert.equal(v.state.camera,'入位');assert.equal(v.state.playing,true);
  }
});

test('晚霞泊车驶出时精调按手指方向提示，反向换挡和取消保留原行车方向',()=>{
  const v=lib.park(null,false);v.resize(390);
  v.key('2');v.key('f');v.key('Enter');run(v,324);v.key('r');v.key(' ');
  const was=v.state.time,car=v.state.vehicle;
  const point=t=>({id:3,x:77+(126*was+336*(t-was))/9.5,y:680});
  v.down(point(was));run(v,7);
  v.move(point(5.08));assert.match(v.describe(),/入位，B 位，.*D 挡，.*即将切至俯视/);
  v.move(point(4.72));v.move(point(4.88));
  assert.match(v.describe(),/俯视，B 位，.*D 挡，.*即将切至入位/);
  v.move(point(4.24));assert.match(v.describe(),/D 挡，4\.21 秒，已暂停，精调，换挡前/);
  v.move(point(4.16));assert.match(v.describe(),/R 挡，4\.19 秒，已暂停，精调，换挡后/);
  v.up(point(4.16),true);assert.deepEqual(v.state.vehicle,car);
  v.key(' ');run(v,6);assert.ok(v.state.time<was);assert.equal(v.state.rate,-1);
});

test('晚霞泊车的十个原片时点在宽窄画幅均可接手，减弱动效仍能切位和驶出',()=>{
  const moments=[/全景，A 位与 B 位可选/,/全景，A 位，车头朝内/,/A 位，车头朝内/,
    /A 位，车头朝外/,/跟车，.*D 挡/,/跟车，.*D 挡/,/俯视，.*R 挡/,
    /入位，.*R 挡/,/入位，.*R 挡/,/入位，.*P 挡，.*已停稳/];
  for(const w of [390,1280])for(const reduced of [false,true]){
    for(const [i,mark] of moments.entries()){
      const v=lib.park(null,reduced);v.resize(w);jumpToMoment('park',v,i);
      assert.match(v.describe(),mark);
      if(i===3){
        tap(v,...(w===390?[190,355]:[637,341]));
        assert.equal(v.state.out,false);v.key('2');assert.equal(v.state.slot,1);
      }
      if(i===9){
        tap(v,...(w===390?[44,680]:[407,667]));
        assert.equal(v.state.gear,'D');assert.equal(v.state.rate,-1);
      }
    }
  }
});

test('晚霞泊车在滑块附近短点可直接定位，原处长按从当前帧展开',()=>{
  const v=lib.park(null,false);v.resize(390);
  v.key('1');v.key('f');v.key('Enter');run(v,180);v.key(' ');
  const p={id:1,x:128,y:680};
  v.down(p);run(v,4);v.up(p);
  assert.ok(Math.abs(v.state.time-(128-77)*9.5/126)<1e-8);
  assert.equal(v.state.camera,'俯视');
  const old=v.state.time;
  v.down({id:1,x:118,y:680});run(v,7);
  assert.match(v.describe(),/精调/);assert.equal(v.state.time,old);
  v.up({id:1});assert.equal(v.state.time,old);
  for(const [x,y,camera,gear] of [[99,696,'跟车','D'],[133,696,'俯视','R'],[174,696,'入位','R'],
    [116,665,'跟车','D'],[150,665,'入位','R']]){
    tap(v,x,y);
    assert.equal(v.state.playing,false);assert.equal(v.state.rate,1);
    assert.equal(v.state.camera,camera);assert.equal(v.state.gear,gear);
    assert.ok(Math.abs(v.state.time-(x-77)*9.5/126)<1e-8);
  }
});

test('晚霞泊车按住暂停或倒放跨过停稳点不会驶出，回到起点松手也不会重新发车',()=>{
  for(const [w,y,play,reverse] of [[390,680,44,290],[1280,667,407,814]]){
    for(const out of [true,false])for(const [x,py] of [[play,y],[reverse,y],[w/2,360]]){
      const v=lib.park(null,false),p={id:1,x,y:py},frames=out?499:445;
      v.resize(w);v.key(out?'1':'2');if(out)v.key('f');v.key('Enter');run(v,frames);
      assert.equal(v.state.gear,out?'R':'D');
      v.down(p);run(v,8);const parked=v.state.vehicle;
      assert.equal(parked.gear,'P');v.up(p);run(v,6);
      assert.deepEqual(v.state.vehicle,parked);assert.equal(v.state.rate,1);
      assert.match(v.describe(),/已停稳/);
      const readTime=()=>Number(/([0-9.]+) 秒/.exec(v.describe())[1]);
      const resting=readTime();
      tap(v,play,y);assert.equal(v.state.gear,out?'D':'R');assert.equal(readTime(),resting);
      run(v,1);assert.notEqual(v.state.vehicle.roll,parked.roll);
      run(v,17);assert.equal(readTime(),Number(v.state.time.toFixed(1)));
      run(v,frames-18);
      assert.equal(v.state.phase,'drive');v.down(p);run(v,8);v.up(p);run(v,6);
      assert.equal(v.state.phase,'aim');assert.equal(v.state.time,0);
      tap(v,...(w===390?[302,680]:[772,667]));run(v,2);
      assert.equal(v.state.phase,'drive');assert.ok(v.state.time>0);
    }
  }
});

test('林间一笔 · 林木编号翻页、展开预览、改高、移栽与撤销移除都指向原编号',()=>{
  const v=lib.terra(null);jumpToMoment('terra',v,8);
  const s=v.state,original=s.land.trees;
  tap(v,189,384);tap(v,108,383);
  assert.equal(s.selected,8);assert.equal(s.option[3],0);
  assert.match(v.describe(),/蓝杉 #8\s+·\s+10\.0 m/);
  tap(v,189,259);assert.equal(s.visible[3],false);assert.equal(s.selected,8);
  tap(v,189,259);tap(v,1248,606);assert.equal(s.land.trees[7].scale,1.56);
  assert.match(v.describe(),/蓝杉 #8\s+·\s+11\.9 m/);
  v.down({x:921,y:145,id:1});v.up({x:564,y:422,id:1});
  const moved=s.land.trees;
  assert.equal(s.selected,8);assert.notEqual(moved[7].x,original[7].x);
  assert.deepEqual(moved.filter(t=>t.id!==8),original.filter(t=>t.id!==8));
  tap(v,1133,665);assert.ok(!s.land.trees.some(t=>t.id===8));
  v.key('z');assert.equal(s.selected,8);assert.deepEqual(s.land.trees,moved);
  v.key('y');assert.equal(s.selected,0);assert.equal(s.land.trees.length,moved.length-1);
  v.key('z');v.key('z');v.key('z');assert.deepEqual(s.land.trees,original);
  tap(v,108,343);tap(v,188,628);
  v.hover({x:83,y:422,id:1});
  assert.match(v.describe(),/预览蓝杉 #33/);assert.equal(s.selected,8);
  tap(v,83,422);assert.equal(s.selected,33);
  assert.match(v.describe(),/已选蓝杉 #33/);assert.deepEqual(s.land.trees,original);
  tap(v,108,343);v.hover({x:66,y:383,id:1});
  assert.match(v.describe(),/预览蓝杉 #31/);assert.equal(s.selected,33);
});

test('林间一笔 · 窄屏横滑与取消不换树，滑到两端仍能点中完整卡片',()=>{
  const v=lib.terra(null);v.resize(390);const s=v.state;
  const swipe=(x,X,cancel=false)=>{
    v.down({x,y:681,id:1});v.move({x:186,y:684,id:1});v.move({x:X,y:682,id:1});v.up({x:X,y:682,id:1},cancel);
  };
  tap(v,194,545);tap(v,106,682);assert.equal(s.type,1);
  swipe(334,52);assert.equal(s.type,1);
  swipe(38,346,true);assert.equal(s.type,1);
  tap(v,351,671);assert.equal(s.type,7);
  tap(v,158,330);assert.equal(s.land.trees[0].type,7);
  assert.match(v.describe(),/按住拖动移栽/);
  run(v,140);assert.doesNotMatch(v.describe(),/按住拖动移栽/);
  swipe(38,325);assert.equal(s.type,7);assert.equal(s.selected,1);
  tap(v,39,680);assert.equal(s.type,0);assert.equal(s.land.stroke,1);
});

test('林间一笔 · 竖屏移栽留在有效落点，短暂掠过不弹树距警告，拖离移除按钮不删除',()=>{
  for(const reduced of [false,true]){
    const v=lib.terra(null,reduced),s=v.state;v.resize(390);
    tap(v,194,545);tap(v,25,693);tap(v,177,335);tap(v,235,340);
    assert.match(v.describe(),/已选夏栎 #2.*按住拖动移栽/);
    const trees=s.land.trees,overlap={id:1,x:186,y:335};
    // Grab the edge of the root handle and drag the second tree over the first.
    v.down({id:1,x:244,y:340});v.move(overlap);run(v,4);
    assert.equal(s.selected,2);assert.equal(s.note,'');assert.deepEqual(s.land.trees,trees);
    assert.doesNotMatch(v.describe(),/按住拖动移栽/);
    v.move({id:1,x:135,y:405});run(v,12);
    assert.equal(s.note,'');assert.notEqual(s.land.trees[1].x,trees[1].x);
    const last={...s.land.trees[1]};
    v.move(overlap);run(v,6);v.move(overlap);run(v,6);
    assert.match(v.describe(),/请留出树距/);assert.deepEqual({...s.land.trees[1]},last);
    v.move({id:1,x:135,y:405});assert.equal(s.note,'');
    v.up(overlap);
    assert.match(v.describe(),/请留出树距/);assert.deepEqual({...s.land.trees[1]},last);
    assert.deepEqual(s.land.trees[0],trees[0]);
    v.key('z');assert.deepEqual(s.land.trees,trees);
  }
  const v=lib.terra(null);v.resize(390);const s=v.state;
  tap(v,247,543);tap(v,262,336);tap(v,194,545);tap(v,25,693);tap(v,149,334);
  const original=s.land.trees[0];
  v.down({x:149,y:334,id:1});v.move({x:262,y:359,id:1});
  assert.match(v.describe(),/请移到岸上/);assert.deepEqual(s.land.trees[0],original);
  v.move({x:108,y:389,id:1});assert.equal(s.note,'');
  const shore={...s.land.trees[0]};
  v.up({x:262,y:359,id:1});
  assert.equal(s.land.stroke,3);assert.deepEqual({...s.land.trees[0]},shore);
  assert.notEqual(shore.x,original.x);
  v.down({x:341,y:607,id:1});v.move({x:250,y:607,id:1});v.up({x:341,y:607,id:1});
  assert.equal(s.land.trees.length,1);tap(v,341,607);
  assert.equal(s.land.trees.length,0);assert.match(v.describe(),/已移除夏栎/);
  tap(v,112,26);assert.equal(s.selected,1);assert.deepEqual({...s.land.trees[0]},shore);
});

test('林间一笔 · 成林取消与撤回不重复种植，挖湖预报到单株，撤销恢复树草和原高',()=>{
  const v=lib.terra(null),s=v.state;
  v.key('4');
  for(const cancel of [true,false]){
    v.down({id:1,x:920,y:206});v.move({id:1,x:676,y:212});run(v,3);
    const count=s.land.trees.length;
    assert.ok(count>25);assert.ok(v.describe().includes('本笔 +'+count+' 株'));
    v.up({id:1},cancel);
    if(cancel){run(v,22);assert.equal(s.land.trees.length,0);assert.equal(s.land.stroke,0);}
    else{
      const grove=s.land.trees;
      v.key('z');run(v,2);assert.equal(s.land.trees.length,0);
      v.key('y');run(v,20);assert.deepEqual(s.land.trees,grove);assert.equal(s.land.stroke,1);
    }
  }
  const lake=lib.terra(null);jumpToMoment('terra',lake,8);lake.key('5');
  const start={x:829,y:351,id:1},end={x:898,y:401,id:1},before=lake.state.land;
  for(const cancel of [true,false]){
    lake.hover(start);
    assert.match(lake.describe(),/将移除 1 株树，#94/);assert.equal(lake.state.land,before);
    lake.down(start);
    assert.deepEqual(lake.state.land.trees,before.trees.filter(t=>t.id!==94));
    lake.move(end);
    const after=lake.state.land,grass=(before.grassCount-after.grassCount).toLocaleString('en-US');
    assert.deepEqual(after.trees,before.trees.filter(t=>t.id!==94&&t.id!==95));
    assert.ok(lake.describe().includes('+'+after.water/4+' m² 水面 · −2 株树 · −'+grass+' 簇草'));
    lake.up(end,cancel);
    if(!cancel){
      assert.ok(lake.describe().includes('挖湖已移除 2 株树 · '+grass+' 簇草  ·  点撤销恢复'));
      tap(lake,268,29);assert.equal(lake.state.land,before);
      tap(lake,350,29);assert.equal(lake.state.land,after);
      lake.key('z');
    }
    assert.equal(lake.state.land,before);assert.doesNotMatch(lake.describe(),/将移除|点撤销恢复/);
  }
});

test('林间一笔 · 松杆停步与转头不漂移，沿路走从当前位置平顺接回，按住暂停越过终点不折返',()=>{
  for(const reduced of [false,true]){
    const v=lib.terra(null,reduced),s=v.state;
    v.resize(390);v.key('2');
    v.down({x:143,y:404,id:1});v.up({x:225,y:264,id:1});
    const camera={...s.camera},land=s.land;
    v.key('Enter');run(v,65);
    if(!reduced){
      assert.ok(s.walk.enter<1&&s.walk.travel>0&&s.walk.travel<.02);
    }
    run(v,45);
    const a=s.walk;
    assert.equal(a.auto,!reduced);
    const prev=a.distance;
    v.down({x:74,y:675,id:1});v.move({x:79,y:675,id:1});run(v,15);
    assert.equal(a.auto,false);assert.equal(a.distance,prev);
    v.move({x:117,y:675,id:1});run(v,18);v.up({id:1});
    const x=a.x,z=a.z,angle=a.yaw;
    assert.ok(a.distance>prev+1);
    run(v,15);v.down({x:214,y:412,id:1});run(v,8);v.up({x:322,y:407,id:1});
    assert.notEqual(a.yaw,angle);assert.equal(x,a.x);assert.equal(z,a.z);
    tap(v,193,35);assert.ok(a.auto);
    for(let i=0;i<165;i++){
      const before=[a.x,a.z];run(v,1);
      assert.ok(Math.hypot(a.x-before[0],a.z-before[1])<.03);
    }
    assert.ok(a.travel>1);
    tap(v,61,37);run(v,33);
    assert.deepEqual({...s.camera},camera);assert.equal(s.land,land);
  }
  const v=lib.terra(null);v.resize(390);tap(v,86,545);
  const road=i=>({id:1,x:190,y:386-2*i}),button={id:1,x:193,y:35};
  v.down(road(0));
  for(let i=1;i<=16;i++){run(v,1);v.move(road(i));}
  v.up(road(16));tap(v,339,25);run(v,310);
  const a=v.state.walk;
  assert.ok(a.auto&&a.length-a.travel<.15);
  v.down(button);run(v,8);
  assert.equal(a.travel,a.length);assert.equal(a.auto,false);
  const end=a.distance;
  v.up(button);run(v,60);
  assert.equal(a.auto,false);assert.equal(a.distance,end);
  tap(v,193,35);run(v,60);assert.ok(a.auto&&a.distance>end+1);
  // A movement key takes over even when the previous touch is still held.
  v.down(button);v.key('w');v.up(button);assert.equal(a.auto,false);
  tap(v,193,35);assert.equal(a.auto,false);v.release('w');
  v.down(button);v.key('w');run(v,2);v.release('w');v.up(button);
  assert.equal(a.auto,false);
  tap(v,193,35);assert.equal(a.auto,true);
});

test('林间一笔 · 两笔接路按实际路面走通，挖湖或擦除后只沿剩余路段折返',()=>{
  for(const restart of [310,305,303]){
    const v=lib.terra(null);v.resize(390);tap(v,86,545);
    let seam;
    // The last variant joins a narrow brush to a broad one with only a faint fringe in between.
    if(restart===303)tap(v,18,668);
    for(const [from,to] of [[425,315],[restart,275]]){
      v.down({x:190,y:from,id:1});
      for(let y=from-5;y>to;y-=5){v.move({x:190,y,id:1});run(v,1);}
      v.up({x:190,y:to,id:1});
      if(to===315)seam=v.state.land.route.length;
      if(restart===303&&to===315){v.key(']');v.key(']');}
    }
    const l=v.state.land,end=l.route.at(-1);
    assert.equal(l.stroke,2);assert.ok(l.route.length>seam);
    const a=l.route[seam-1],b=l.route[seam];
    if(restart===305)assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>2.7);
    tap(v,339,25);run(v,1605);
    const walk=v.state.walk;
    if(restart===303){assert.ok(walk.distance>20&&walk.distance<21);continue;}
    assert.ok(walk.distance>35&&Math.hypot(walk.x-end.x,walk.z-end.z)<.01);
    if(restart===305)for(const tool of ['5','6']){
      // Both pen samples survive this 2 m cut. The path between them no longer does.
      v.key('Escape');v.key(tool);tap(v,18,668);tap(v,190,310);
      for(const p of [a,b])assert.ok(v.state.land.soil[Math.round((p.z+80)*2)*321+Math.round((p.x+80)*2)]>82);
      tap(v,339,25);run(v,1605);
      assert.ok(Math.hypot(v.state.walk.x-a.x,v.state.walk.z-a.z)<.01);
      v.key('Escape');v.key('z');tap(v,339,25);run(v,1605);
      assert.ok(Math.hypot(v.state.walk.x-end.x,v.state.walk.z-end.z)<.01);
    }
  }
  const v=lib.terra(null),s=v.state;
  for(const tool of ['5','6']){
    v.key('2');v.down({x:580,y:481,id:1});v.up({x:580,y:208,id:1});
    v.key(tool);tap(v,580,301);v.key('Enter');
    const a=s.walk,x=a.x,z=a.z;
    assert.ok(a.auto&&a.length>20&&a.length<30);
    let frame=0;
    while(frame<1360&&a.length-a.travel>.1){run(v,1);frame++;}
    assert.ok(a.auto&&a.length-a.travel<=.1);
    const pause={x:640,y:35,id:1};
    v.down(pause);run(v,8);v.up(pause);run(v,1392-frame);
    assert.equal(a.auto,false);assert.equal(a.travel,a.length);
    assert.ok(Math.hypot(a.x-x,a.z-z)>20);
    v.key(' ');run(v,1400);
    assert.ok(Math.hypot(a.x-x,a.z-z)<.001);assert.equal(a.auto,false);
    v.key('Escape');v.key('z');v.key('z');
  }
  v.key('5');tap(v,616,438);v.key('Enter');
  assert.equal(s.walk.auto,false);
  run(v,78);v.key('w');run(v,10);v.release('w');
  assert.ok(s.walk.distance>.6);
});

test('夜航听灯 · 触屏慢速换题，灯和船分别接上「把」和「的」',()=>{
  const v=lib.ember(null,false),s=v.state;
  v.resize(390);tap(v,207,653);run(v,97);tap(v,333,31);run(v,115);
  const lamp=s.caption,a=s.cursor,lampSpan=s.span;
  assert.equal(lamp,'会呀。等太阳出来，我就');
  tap(v,207,653);run(v,48);tap(v,81,653);run(v,102);
  const boat=s.caption,b=s.cursor,boatSpan=s.span;
  assert.equal(boat,'等一艘蓝色');assert.match(v.describe(),/可续说「灯会灭吗？」.*续说·灯火/);
  tap(v,207,653);assert.equal(s.caption,lamp);assert.equal(s.cursor,a);
  assert.equal(s.span,lampSpan);
  assert.match(v.describe(),/正在续说.*续说·小船/);
  run(v,21);assert.equal(s.cursor,a);assert.equal(s.caption,lamp);
  for(let i=0;i<13;i++){
    const was=s.caption;run(v,1);
    if(s.caption!==was)assert.equal(s.span,lampSpan);
  }
  assert.equal(s.caption,lamp+'把');
  tap(v,81,653);assert.equal(s.caption,boat);assert.equal(s.cursor,b);
  run(v,21);assert.equal(s.cursor,b);assert.equal(s.caption,boat);
  assert.equal(s.span,boatSpan);assert.ok(boatSpan>=5&&boatSpan<6);
  run(v,13);assert.equal(s.caption,boat+'的');assert.equal(s.turns,0);
  v.key('s');
  for(const char of '小船。她一靠岸'){
    const text=s.caption,span=s.span;
    v.key(' ');run(v,12);assert.equal(s.span,span);
    v.key('Enter');assert.equal(s.span,span);
    for(let i=0;i<56&&s.caption===text;i++)run(v,1);
    assert.equal(s.caption,text+char);
    assert.ok(s.span>=text.length);
  }
});

test('夜航听灯 · 完成另一题再回女儿，续说准备中连按、移出、失焦不丢断点',()=>{
  const v=lib.ember(null,false),s=v.state;
  v.key('1');run(v,408);v.key('1');run(v,119);v.key(' ');
  const prefix=s.caption,where=s.cursor;
  assert.equal(prefix,'我女儿。我出海');
  v.key('2');run(v,444);
  assert.equal(s.turns,2);assert.deepEqual([...s.step],[1,1]);
  assert.match(v.describe(),/可选续说·女儿、雾太大呢/);
  const button={id:3,x:523,y:664},away={id:3,x:810,y:664};
  v.down(button);v.move(away);v.up(away);assert.equal(s.mode,'listen');
  v.key('s');v.key('s');v.key('Enter');run(v,11);v.key(' ');
  v.down({id:9,x:1210,y:211});run(v,28);assert.ok(s.pose.yaw>.3);
  v.blur();run(v,26);v.key('Enter');v.key('Enter',true);run(v,9);
  assert.equal(s.pose.open,0);assert.ok(s.pose.eyeX<-.15);
  run(v,11);assert.equal(s.cursor,where);assert.equal(s.caption,prefix);
  run(v,10);assert.equal(s.caption,prefix+'时');
  run(v,170);assert.equal(s.turns,3);assert.deepEqual([...s.step],[2,1]);
  assert.match(v.describe(),/回来了吗/);assert.doesNotMatch(v.describe(),/续说·女儿/);
});

test('夜航听灯 · 首字前切走能重新提问，两题暂停时回车续最近一题，重开清空两列',()=>{
  const v=lib.ember(null,false),s=v.state;
  v.key('1');run(v,8);v.key('2');run(v,76);
  assert.match(v.describe(),/可选在等谁？、打断/);
  v.key('1');run(v,102);v.key(' ');
  const where=s.cursor;
  assert.match(v.describe(),/已打断.*可选接着说、续说·灯火/);
  v.key('Enter');run(v,17);assert.equal(s.cursor,where);assert.equal(s.topic,0);
  v.key(' ');v.key('2');run(v,4);v.key(' ');v.key('Escape');
  run(v,50);assert.doesNotMatch(v.describe(),/可续说|续说·/);
  v.key('Enter');assert.equal(s.turns,0);assert.match(v.describe(),/可选在等谁？、灯会灭吗？/);
  v.key('2');run(v,23);assert.equal(s.caption,'会');
  assert.ok(s.span>=1&&s.span<1.4);
  run(v,224);assert.equal(s.caption,'会呀。等太阳出来，我就把灯熄了。');
  const locked=s.span;assert.equal(locked,s.caption.length);
  run(v,26);assert.match(s.caption,/熄了。可/);assert.equal(s.span,locked);
  run(v,106);assert.equal(s.span,locked);
});

test('夜航听灯 · 侧望先落眼再收下巴，衣领晚于头回正，减少动态和对视保留口型',()=>{
  const full=lib.ember(null,false),quiet=lib.ember(null,true),direct=lib.ember(null,false);
  const q=full.state.pose;
  direct.key('g');
  for(const v of [full,quiet,direct]){
    jumpToMoment('ember',v,5);
    assert.ok(v.state.pose.open>.64&&v.state.pose.leftLid>.85);
    run(v,126);
  }
  assert.ok(q.eyeY>.086&&q.pitch<.06&&q.drop<2);
  assert.ok(q.yaw>.35&&q.root>.09&&q.shoulder>.025&&q.drape<q.shoulder);
  for(const v of [full,quiet,direct])run(v,24);
  assert.ok(q.pitch>.09&&q.drop>5.5&&q.shoulder>.05);
  for(const v of [quiet,direct]){
    const p=v.state.pose;
    assert.ok(p.yaw<.13&&p.shoulder<.022&&p.drop<2);assert.equal(p.open,0);
  }
  run(full,48);assert.ok(q.yaw<.05&&q.shoulder>.035&&q.drape>q.shoulder);
  run(full,36);assert.ok(Math.abs(q.drape)<.006&&q.drop<.03);
  const story=lib.ember(null,false),p=story.state.pose;
  for(let f=0;f<=1823;f++){
    const yaw=p.yaw;
    replay('ember',story,f);story.tick(1/60);
    if(f===351)assert.ok(p.jaw>.8&&p.emphasis>.9&&p.smile<.25);
    if(f===414)assert.ok(p.smile>.6&&p.smile>p.cheek&&p.cheek>p.lidSmile);
    if(f===432)assert.ok(Math.abs(p.yaw)<.04&&p.pitch<-.05&&p.smile>.4&&p.smile<.6);
    if(f===432)assert.ok(p.smile<p.cheek&&p.cheek<p.lidSmile);
    // “陪着你” keeps the lower jaw moving as the brow gives way to the smile.
    if(f===956)assert.ok(p.brow>.52&&p.roll<.08&&p.jaw>.47);
    if(f===962)assert.ok(p.jaw<.35);
    if(f===970)assert.ok(p.jaw>.61&&p.roll>.085);
    if(f===978)assert.ok(p.jaw<.25&&p.brow<.31);
    if(f===981)assert.ok(p.roll>.1&&p.smile>.8);
    if(f===984)assert.ok(p.jaw>.41&&p.cheek>.81);
    if(f===1044)assert.ok(p.roll>.055&&p.yaw>.24&&p.cheek>p.smile);
    if(f===1070)assert.ok(p.shoulder>.07&&p.neck>p.root&&p.root>p.shoulder);
    // Accept another question during the side glance without a snap or counter-glance.
    if(f>=1092&&f<=1112)assert.ok(Math.abs(yaw-p.yaw)<.031&&p.eyeX>-.053);
    if(f===1098)assert.ok(p.yaw>.29&&p.eyeX<.01);
    if(f===1104)assert.ok(p.yaw>.1&&p.yaw<.19&&p.neck>p.yaw);
    if(f===1112)assert.ok(Math.abs(p.yaw)<.014&&p.shoulder>.04&&p.round>.54&&p.open===0);
    if(f===1152)assert.ok(Math.abs(p.roll)<.02&&Math.abs(p.eyeX)<.04&&p.pitch>.07&&p.smile<.34);
    if(f===1434)assert.ok(p.pitch>.09&&p.eyeY>.19&&p.smile<.35);
    if(f===1460)assert.ok(p.pitch>.09&&p.eyeY<0);
    if(f===1479)assert.ok(p.pitch<.065);
    if(f>=1520&&f<=1764)assert.ok(p.yaw<-.17&&p.eyeX<-.1);
    // “雾” gathers ahead of the vowel. The cheeks release after the lips.
    if(f===1530)assert.ok(p.round>.17&&p.round<.38&&p.pucker>.09);
    if(f===1534)assert.ok(p.round>.72&&p.round<.96&&p.pucker>.48&&p.pucker<p.round);
    if(f===1548)assert.ok(p.round<.05&&p.pucker>.35);
    if(f===1581)assert.ok(p.beam>.93&&p.sweep>.3&&p.sweep<.7);
    if(f===1638)assert.ok(p.beam<.01);
    if(f===1764)assert.ok(p.yaw<-.24&&p.eyeX<-.12&&p.smile<.25);
    if(f===1795)assert.ok(p.yaw<-.23&&p.eyeX>.12);
    if(f===1823)assert.ok(p.yaw<-.23&&p.eyeX>.12);
  }
});

test('夜航听灯 · 触屏左右横拖后眼先归位，头部减速，回中途中不会反向瞥视',()=>{
  for(const hz of [30,60])for(const side of [-1,1]){
    const v=lib.ember(null,false),p=v.state.pose;
    v.resize(390);
    v.down({id:3,x:195-123*side,y:265});
    for(let i=1;i<=1.3*hz;i++){
      const u=i/(1.3*hz);
      v.move({id:3,x:195+side*(249*u-123),y:265-23*u});v.tick(1/hz);
    }
    v.up({id:3});const before=p.yaw*side;
    assert.ok(before>.27&&p.eyeX*side>.15);
    for(let i=1;i<=1.2*hz;i++){
      const last=p.yaw;
      v.tick(1/hz);
      assert.ok(Math.abs(p.yaw-last)*hz<1.12);
      assert.ok(p.eyeX*side>-.022);
      if(i===.2*hz)assert.ok(p.yaw*side>before&&p.eyeX*side<.185);
      if(i===.2*hz)assert.match(v.describe(),/视线回正/);
      if(i===.5*hz)assert.ok(p.yaw*side>.17&&Math.abs(p.eyeX)<.046);
      if(i===.7*hz)assert.match(v.describe(),/自然视线/);
    }
    assert.ok(Math.abs(p.yaw)<.025&&Math.abs(p.shoulder)<.015);
    assert.match(v.describe(),/自然视线/);
  }
});

test('夜航听灯 · 语速只展开，换档键一步切速，三档直达保留断字',()=>{
  for(const [w,x,y,menu,middle,step] of [[390,333,31,266,300,55],[1338,1271,39,1199,1228,64]]){
    const v=lib.ember(null,false),s=v.state;
    v.resize(w);v.key('1');run(v,79);v.key(' ');
    const where=s.cursor,caption=s.caption;
    assert.match(v.describe(),/语速 1×，点语速查看，点换档或按 S 循环切换，下一档 0.72×/);
    tap(v,menu,y);run(v,138);
    assert.equal(s.rate,0);assert.match(v.describe(),/语速 1×.*可点选 0.72×、1×、1.3×/);
    tap(v,menu,y);assert.equal(s.rate,0);assert.doesNotMatch(v.describe(),/可点选/);
    tap(v,x,y);assert.equal(s.rate,1);assert.doesNotMatch(v.describe(),/可点选/);
    tap(v,menu,y);assert.match(v.describe(),/语速 0.72×.*可点选 0.72×、1×、1.3×/);
    assert.match(v.describe(),/下一档 1.3×/);
    const fast={id:4,x:middle+step,y:y+50},slow={id:4,x:middle-step,y:y+50};
    v.down(fast);v.move(slow);v.up(slow);assert.equal(s.rate,1);
    tap(v,middle,y+50);assert.equal(s.rate,0);
    v.down(fast);run(v,54);v.up(fast);assert.equal(s.rate,2);
    assert.equal(s.cursor,where);assert.equal(s.caption,caption);
    run(v,42);assert.doesNotMatch(v.describe(),/可点选/);
    assert.match(v.describe(),/语速 1.3×，点语速查看，点换档或按 S 循环切换，下一档 1×/);
    tap(v,menu,y);v.down(slow);v.blur();v.up(slow);
    assert.equal(s.rate,2);assert.doesNotMatch(v.describe(),/可点选/);
    v.key('S');assert.equal(s.rate,0);
    v.key('s');v.key('s',true);assert.equal(s.rate,1);
    v.key('s');assert.equal(s.rate,2);assert.equal(s.cursor,where);
    v.key('Enter');run(v,21);assert.equal(s.cursor,where);
    run(v,10);assert.ok(Math.abs(s.cursor-where-(31/60-.36)*1.3)<1e-6);
    const active=s.cursor;
    tap(v,menu,y);run(v,12);
    assert.ok(Math.abs(s.cursor-active-.2*1.3)<1e-6);
    tap(v,middle-step,y+50);assert.equal(s.rate,1);
    run(v,12);assert.ok(Math.abs(s.cursor-active-.2*(1.3+.72))<1e-6);
  }
});

test('巷口六球每档球速都以弹地预告合圈，键盘和圈外点按共享边界',()=>{
  const runs=[5,10,6,5,10,6];
  for(const pointer of [true,false]){
    const v=lib.bat(null,false);
    assert.match(v.describe(),/空格发球/);
    for(const [ball,frames] of [90,85,82,92,76,81].entries()){
      for(const [ms,call] of [[-206,'太早'],[-205,'擦边'],[-96,'擦边'],[96,'太晚'],[-95,'正中甜区'],[95,'正中甜区']]){
        if(ms===-206)v.key(' ');
        else v.key('r');
        assert.deepEqual([...v.state.records],runs.slice(0,ball));
        run(v,frames-23);
        assert.match(v.describe(),/来球/);
        v.tick(.01);
        assert.match(v.describe(),/弹地，合圈时点场内/);
        for(let left=23/60-.01+ms/1000;left>0;left-=.043)v.tick(Math.min(left,.043));
        if(ms===96)assert.match(v.describe(),/球已过板/);
        if(Math.abs(ms)===95)assert.match(v.describe(),/双圈重合，现在挥板/);
        if(pointer)tap(v,365,605);
        else v.key(' ');
        assert.equal(v.state.judgement,call);
        assert.equal(v.state.error,ms);
        run(v,127);
        const points=call==='正中甜区'?runs[ball]:call==='擦边'?1:0;
        assert.deepEqual([...v.state.records],[...runs.slice(0,ball),points]);
        if(ball===5){
          const when=(ms<0?'提前 ':'晚了 ')+Math.abs(ms)+' 毫秒';
          assert.ok(v.describe().includes('六球共 '+(36+points)+' 分，失门 '+(points?0:1)+' 次，末球'+call+'，'+when));
        }
      }
    }
  }
});

test('巷口六球按下即撤合圈提示，触球前暂停不吞掉或重复挥板',()=>{
  for(const reduced of [true,false]){
    const v=lib.bat(null,reduced);
    jumpToMoment('bat',v,2);
    v.key('p');run(v,31);
    assert.doesNotMatch(v.describe(),/现在挥板/);
    v.key('p');
    tap(v,342,520);
    assert.doesNotMatch(v.describe(),/双圈重合|现在挥板|圈外也行/);
    v.tick(.032);v.key('p');
    tap(v,227,486);run(v,85);v.key('p');v.tick(.032);
    assert.match(v.describe(),/偏差 0 毫秒，挥板中/);
    v.tick(.002);
    assert.equal(v.state.mode,'drive');
    v.key('r');run(v,66);v.key(' ');run(v,24);
    assert.match(v.describe(),/太早，提前 400 毫秒，已挥板/);
    assert.doesNotMatch(v.describe(),/双圈重合|现在挥板|圈外也行/);
    tap(v,285,560);run(v,64);
    assert.deepEqual([...v.state.records],[0]);
  }
});

test('巷口六球越顶即计分，跟拍中可直接挑战下一球或撤回这一球',()=>{
  for(const retry of [true,false]){
    const v=lib.bat(null,false);
    jumpToMoment('bat',v,9);run(v,15);
    assert.match(v.describe(),/21 分.*球飞过屋脊/);
    tap(v,retry?84:275,651);
    assert.equal(v.state.mode,'pitch');
    assert.equal(v.state.round,retry?2:3);
    assert.deepEqual([...v.state.records],retry?[5,10]:[5,10,6]);
    run(v,retry?82:92);v.key(' ');run(v,130);
    assert.deepEqual([...v.state.records],retry?[5,10,6]:[5,10,6,5]);
  }
});

test('巷口六球正中比擦边多停一拍，触球暂停不提前计分',()=>{
  for(const [frames,points] of [[90,5],[81,1]]){
    const v=lib.bat(null,false);
    v.key(' ');run(v,frames);
    tap(v,365,605);
    v.tick(.07);
    assert.match(v.describe(),/球板触球/);
    v.tick(.054);
    assert.match(v.describe(),points===5?/球板触球/:/贴地滚出/);
    v.key('p');run(v,54);v.key('p');
    assert.match(v.describe(),points===5?/球板触球/:/贴地滚出/);
    v.tick(.066);
    assert.match(v.describe(),points===5?/追球/:/贴地滚出/);
    assert.equal(v.state.records.length,0);
    run(v,90);
    assert.deepEqual([...v.state.records],[points]);
  }
});

test('巷口六球越过六分标记才加分，重练擦边不会误报越线',()=>{
  for(const reduced of [true,false]){
    const v=lib.bat(null,reduced);
    jumpToMoment('bat',v,7);
    v.key(' ');run(v,99);
    assert.match(v.describe(),/追球/);
    assert.doesNotMatch(v.describe(),/六分标记亮起/);
    v.key('p');run(v,61);
    assert.deepEqual([...v.state.records],[5,10]);
    v.key('p');v.tick(.011);
    assert.deepEqual([...v.state.records],[5,10,6]);
    assert.match(v.describe(),/球飞过屋脊，六分标记亮起/);
    v.key('r');run(v,73);tap(v,321,508);run(v,100);
    assert.deepEqual([...v.state.records],[5,10,1]);
    assert.doesNotMatch(v.describe(),/六分标记亮起/);
  }
});

test('巷口六球投手出手前原按钮连点不消耗挥板，出手后原位照常判定',()=>{
  for(const [x,frames,scores] of [[76,90,[5]],[271,85,[5,10]]]){
    const v=lib.bat(null,false);
    jumpToMoment('bat',v,5);
    tap(v,x,651);run(v,12);tap(v,x,651);
    assert.equal(v.state.swing,null);
    assert.match(v.describe(),/投手起势/);
    run(v,frames-12);
    assert.match(v.describe(),/双圈重合，现在挥板/);
    if(x===76)v.key(' ');
    else tap(v,x,651);
    assert.equal(v.state.error,0);
    run(v,90);
    assert.deepEqual([...v.state.records],scores);
  }
  for(const [x,y,delay] of [[76,651,.23],[271,651,.2],[76,540,.2]]){
    const v=lib.bat(null,false);
    jumpToMoment('bat',v,5);
    tap(v,76,651);v.tick(delay);tap(v,x,y);
    assert.equal(v.state.judgement,'太早');
    assert.equal(v.state.error,delay*1000-1500);
  }
  const v=lib.bat(null,false);
  tap(v,99,650);run(v,12);tap(v,99,650);
  assert.equal(v.state.swing,null);
  v.key(' ');
  assert.match(v.describe(),/太早，提前 1300 毫秒/);
  v.key('r');run(v,12);tap(v,99,650);
  assert.equal(v.state.error,-1300);
});

test('星落观测站 · 拾针即存档，离座后提示返回校星，鲸尾连好再提示回信',()=>{
  for(const width of [320,390,1280]){
    let raw;
    const store={getItem:()=>raw,setItem:(_,value)=>{raw=value;}};
    let v=lib.lastlight(store,false);v.resize(width);
    v.key('5');tap(v,201,340);tap(v,289,675);tap(v,159,264);
    const picked=raw;
    assert.equal(JSON.parse(picked).needle,true);
    assert.match(v.describe(),/旧日晷 第1页，正在拾起铜针，按 5 快进/);
    run(v,15);v.key('m');run(v,38);v.key('Escape');
    assert.doesNotMatch(v.describe(),/已拾铜针|返回校星|收好铜针/);
    run(v,14);
    assert.match(v.describe(),/旧日晷 第1页，已拾铜针.*下一页读回忆，按 5 返回校星.*收好铜针/);
    v.down({x:354,y:678,id:1});v.move({x:244,y:680,id:1});v.up({id:1});
    tap(v,137,674);run(v,34);tap(v,206,618);v.key('m');v.key('Escape');
    assert.equal(raw,picked);
    v=lib.lastlight(store,false);v.resize(width);tap(v,194,552);
    assert.match(v.describe(),/旧日晷 第1页.*按 5 返回校星/);
    tap(v,349,674);
    assert.match(v.describe(),/观星台 第1页，已拾铜针，铜针落向针槽/);
    run(v,7);v.key('a');tap(v,283,579);
    assert.equal(v.state.endings,0);assert.equal(v.state.route,0);
    run(v,21);assert.match(v.describe(),/星盘亮起，选择留灯或放纸鸢/);
    tap(v,287,578);assert.match(v.describe(),/已收纸鸢回信/);
    const reply=raw;
    run(v,106);v.key('b');run(v,49);v.key('b');
    assert.match(v.describe(),/星光正在连成鲸鱼/);
    assert.doesNotMatch(v.describe(),/鲸尾亮起|回信已收入目录/);
    run(v,19);assert.match(v.describe(),/鲸尾亮起.*回信已收入目录/);
    tap(v,291,673);assert.equal(v.state.panel,'index');
    assert.doesNotMatch(v.describe(),/回信已收入目录/);
    assert.equal(raw,reply);
  }
});

test('星落观测站 · 折返时仍能翻到回忆再去校星，顺读不插入快捷入口',()=>{
  for(const mode of ['键盘','翻页键','触屏','左滑']){
    const v=lib.lastlight(null,false);v.resize(mode==='键盘'?1280:390);
    v.key('5');v.key('Enter');v.key('Enter');v.key('Enter');
    if(mode==='左滑'){
      v.down({id:8,x:301,y:281});v.move({id:8,x:129,y:289});v.up({id:8});
    }else if(mode==='触屏')tap(v,238,669);
    else v.key(mode==='键盘'?'Enter':'ArrowRight');
    assert.match(v.describe(),/旧日晷 第2页，已拾铜针/);
    v.key('ArrowLeft');assert.match(v.describe(),/按 5 返回校星/);
    v.key('ArrowRight');v.key('Enter');
    assert.match(v.describe(),/观星台 第1页.*铜针落向针槽/);
    v.key('2');assert.doesNotMatch(v.describe(),/返回校星/);
    tap(v,348,674);assert.match(v.describe(),/旧日晷 第2页/);
  }
});

test('星落观测站 · 手札和回看暂停举灯，放鸢完成后才提示下一章，收镜中可以翻回',()=>{
  let raw;
  const store={getItem:()=>raw,setItem:(_,value)=>{raw=value;}};
  let v=lib.lastlight(store,false);v.resize(390);
  v.key('2');v.key('Enter');v.key('5');run(v,31);v.key('d');
  assert.match(v.describe(),/已收纸鸢回信/);
  tap(v,202,580);run(v,27);tap(v,97,583);run(v,21);
  const chosen=raw;
  assert.match(v.describe(),/选择留灯.*守夜人举起提灯/);
  assert.match(v.describe(),/可快进至花庭/);
  v.key('b');run(v,141);v.key('b');v.key('m');v.key('d');run(v,187);
  assert.match(v.describe(),/回看纸鸢回信/);
  v.key('Escape');v.key('Escape');run(v,11);
  assert.match(v.describe(),/守夜人举起提灯/);
  assert.doesNotMatch(v.describe(),/下一章 花庭/);
  run(v,46);assert.match(v.describe(),/第三扇窗亮了/);
  assert.match(v.describe(),/下一章 花庭/);
  assert.equal(raw,chosen);
  v.key('ArrowLeft');v.key('h');v.key('d');run(v,8);
  assert.match(v.describe(),/纯景.*选择纸鸢.*阿澄托起纸鸢/);
  v=lib.lastlight(store,false);v.resize(1280);v.key('Enter');
  assert.match(v.describe(),/候星馆 第2页.*纸鸢升空了/);
  v.key('ArrowRight');v.key('ArrowLeft');assert.match(v.describe(),/纸鸢升空了/);
  v.key('3');assert.match(v.describe(),/选择纸鸢，选择留灯或放纸鸢/);
  assert.doesNotMatch(v.describe(),/纸鸢升空了|阿澄托起纸鸢/);
  v.key('d');run(v,50);
  assert.match(v.describe(),/纸鸢升空了，可快进至花庭/);
  assert.doesNotMatch(v.describe(),/下一章 花庭/);
  const p={id:1,x:292,y:674};
  v.down(p);run(v,27);assert.match(v.describe(),/下一章 花庭/);
  v.up(p);run(v,11);assert.match(v.describe(),/花庭 第1页.*选择纸鸢/);
  tap(v,292,674);run(v,9);assert.match(v.describe(),/花庭 第2页.*选择纸鸢/);
  v.key('ArrowLeft');run(v,4);v.key('ArrowLeft');
  assert.match(v.describe(),/候星馆 第2页.*纸鸢升空了，下一章 花庭/);
  assert.deepEqual([JSON.parse(raw).chapter,JSON.parse(raw).route],[2,2]);
});

test('星落观测站 · 连点信号不会误重选，快进和减弱动态均可直接看回信',()=>{
  for(const reduced of [false,true]){
    const v=lib.lastlight(null,reduced);v.resize(390);
    v.key('3');tap(v,289,579);
    assert.match(v.describe(),reduced?/纸鸢升空了/:/阿澄托起纸鸢/);
    assert.match(v.describe(),reduced?/下一章 花庭/:/可快进至花庭/);
    tap(v,302,674);assert.match(v.describe(),/花庭 第1页.*选择纸鸢/);
    v.key('3');v.key('a');
    assert.match(v.describe(),reduced?/第三扇窗亮了/:/守夜人举起提灯/);
    v.key('5');v.key('Enter');v.key('Enter');v.key('Enter');
    assert.match(v.describe(),reduced?/已拾铜针.*收好铜针/:/正在拾起铜针/);
    tap(v,348,675);
    assert.match(v.describe(),/观星台 第1页.*选择留灯/);
    v.key('Enter');run(v,37);assert.match(v.describe(),/已收留灯回信/);
    assert.equal(v.state.endings,1);
    assert.match(v.describe(),reduced?/鲸尾亮起.*回信已收入目录/:/星光正在连成鲸鱼/);
    tap(v,288,675);assert.equal(v.state.panel,'index');
    run(v,95);tap(v,246,670);assert.match(v.describe(),/观星台 第2页.*鲸尾亮起/);
    assert.doesNotMatch(v.describe(),/收好铜针|回信已收入目录/);
    for(const [x,route] of [[103,1],[289,2]]){
      const writes=[];
      const u=lib.lastlight({getItem:()=>null,setItem:(_,data)=>writes.push(JSON.parse(data))},reduced);
      u.resize(390);u.key('2');u.key('Enter');u.key('5');run(u,34);
      tap(u,202,580);assert.equal(u.state.route,0);
      const p={id:1,x,y:579};
      u.down(p);run(u,5);u.up(p);run(u,7);
      const count=writes.length;
      u.down(p);run(u,5);u.up(p);
      assert.equal(writes.length,count);
      assert.deepEqual([u.state.chapter,u.state.page,u.state.route,u.state.endings],[4,1,route,route]);
      assert.equal(u.state.panel,'');
      tap(u,202,580);
      assert.equal(writes.length,count+1);
      assert.match(u.describe(),/第三章 候星馆 第1页.*选择留灯或放纸鸢/);
    }
  }
});

test('星落观测站 · 进度线按实际位置定位，读此章跨章界或片尾只写按下时的章节',()=>{
  for(const width of [320,390,1280]){
    const writes=[];
    const v=lib.lastlight({getItem:()=>null,setItem:(_,data)=>writes.push(data)},false);
    v.resize(width);v.key('4');v.key('Enter');v.key('r');
    const before=writes.length;
    run(v,360);tap(v,204,330);assert.ok(!v.state.playing);
    v.down({id:1,x:144,y:702});v.move({id:1,x:290,y:702});
    assert.ok(Math.abs(v.state.film-(290-27)*18/351)<1e-8);
    v.up({id:1,x:290,y:702});run(v,30);
    assert.match(v.describe(),/序幕 花庭 已暂停，13.49 秒/);
    tap(v,320,702);assert.match(v.describe(),/序幕 花庭 已暂停，15.03 秒/);
    tap(v,23,686);assert.equal(v.state.film,0);
    tap(v,385,718);run(v,45);assert.equal(v.state.film,18);assert.equal(v.state.mode,'film');
    for(const [t,name] of [[3.6,'旧日晷'],[8.05,'候星馆'],[11.55,'花庭'],[15.15,'观星台']]){
      const x=Math.round((27+t*351/18)*width/405)*405/width;
      tap(v,x,702);
      assert.equal(v.state.film,t);
      assert.ok(v.describe().includes('序幕 '+name+' 已暂停'));
    }
    assert.equal(writes.length,before);
    tap(v,353,673);assert.equal(writes.length,before+1);
    assert.match(v.describe(),/第五章 观星台 第1页/);
    for(const [chapter,frames] of [212,479,689,905,1076].entries()){
      v.key('r');run(v,frames);
      const p={id:1,x:342,y:665},count=writes.length,start=v.state.film;
      v.down(p);run(v,8);
      assert.equal(writes.length,count);assert.equal(v.state.film,start);
      v.up(p);assert.equal(writes.length,count+1);
      assert.equal(v.state.mode,'read');assert.equal(v.state.chapter,chapter);
      assert.equal(JSON.parse(writes.at(-1)).chapter,chapter);
    }
  }
});

test('星落观测站 · 进度线取消、失焦或第二指不抢进度，画面横拖仍相对移动',()=>{
  let writes=0;
  const v=lib.lastlight({getItem:()=>null,setItem:()=>writes++},false);
  v.resize(390);run(v,360);
  for(const playing of [true,false]){
    if(!playing)tap(v,205,331);
    const start=v.state.film;
    v.down({id:1,x:319,y:702});v.move({id:1,x:-29,y:670});
    assert.equal(v.state.film,0);
    v.down({id:2,x:350,y:674});v.up({id:2,x:350,y:674});
    run(v,15);assert.equal(v.state.film,0);
    v.up({id:1},true);
    assert.equal(v.state.film,start);assert.equal(v.state.playing,playing);
    v.down({id:3,x:31,y:708});v.move({id:3,x:439,y:648});
    assert.equal(v.state.film,18);v.blur();v.up({id:3});
    assert.equal(v.state.film,start);assert.equal(v.state.playing,playing);
  }
  v.down({id:1,x:144,y:330});v.move({id:1,x:290,y:330});v.up({id:1});
  assert.ok(Math.abs(v.state.film-(6+146*18/405))<1e-8);
  assert.ok(!v.state.playing);assert.equal(writes,0);
  v.key('r');run(v,212);
  const p={id:1,x:342,y:665},rail={...p,y:702};
  v.down(p);run(v,8);v.up(p,true);
  v.down(p);v.move(rail);v.up(p);
  v.down(p);v.up(rail);
  v.down(p);run(v,8);v.blur();v.up(p);
  assert.equal(writes,0);assert.ok(v.state.playing);
  run(v,9);assert.match(v.describe(),/序幕 旧日晷 放映中/);
  v.down(rail);v.up(p);
  assert.equal(writes,0);assert.equal(v.state.mode,'film');assert.ok(!v.state.playing);
});
