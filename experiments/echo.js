// A ferry crossing for one courier and their own recorded footsteps.
function echo(store,reduced=false){
  const {sin,cos,hypot,atan2,abs,PI}=Math;
  const levels=[
    {name:'初潮',start:[-4.15,1.03],pier:.55,pads:[[-1.28,-1.69]],
      shape:[[-6.05,-.65],[-5.28,-1.43],[-3.75,-1.67],[-3.15,-3.04],[-1.9,-3.48],[-.64,-3.39],[.57,-2.62],[.77,-1.27],[1.98,-.49],[1.98,1.59],[.83,2.54],[-1.02,2.78],[-2.25,2.45],[-3.61,3.04],[-5.01,2.62],[-6.05,1.17]]},
    {name:'双灯湾',start:[-4.07,-.63],pier:-.64,pads:[[-3.22,1.97],[-.15,-2.03]],
      shape:[[-5.89,-1.82],[-4.34,-2.54],[-2.55,-2.31],[-1.04,-3.58],[.72,-3.45],[1.78,-2.47],[1.98,-1.68],[1.98,.4],[.63,1.3],[-1.04,1.42],[-1.54,2.92],[-3.04,3.53],[-4.53,3.04],[-5.53,2.04],[-5.89,.57]]},
    {name:'巡夜峡',start:[-4.26,-.27],pier:.13,pads:[[-1.56,-2.11],[-3.66,1.99],[.45,1.55]],
      shape:[[-6.12,-1.09],[-5.11,-2.12],[-3.64,-2.26],[-2.96,-3.34],[-1.58,-3.78],[-.12,-3.47],[.77,-2.25],[.92,-1.4],[1.98,-.91],[1.98,1.17],[1.77,2.18],[.79,3.05],[-.46,3.01],[-1.65,2.22],[-2.71,3.38],[-4.32,3.48],[-5.71,2.47],[-6.12,.87]]}
  ];
  const limit=600,edge=1.98,landing=4.46,boatX=5.48,radius=.56,pace=.041;
  const mint='#98fff1',pearl='#f5fbff',lilac='#c2b9ff',amber='#ffce80',rose='#ff7093';
  const saveKey='studies:echo:ferries:v1';
  const s={level:0,best:[],echoes:[],mode:'ready'};
  try{
    const times=JSON.parse(store?.getItem(saveKey)||'[]');
    if(Array.isArray(times)&&times.every(t=>Number.isInteger(t)&&t>0&&t<=limit))s.best=times.slice(0,levels.length);
  }catch{}
  let w,h,small,stage,c,background,ghostCanvas,angle,tilt,vertical,zoom,originX,originY,sign,focus;
  let clock=0,acc=0,after=0,wash=0,notice='',ttl=0,hovered='',route=[],drag,press;
  const held=new Set(),art=new Map();
  const maxEcho=()=>Math.max(1,s.level);
  const target=()=>[5.18,stage.pier+.15];
  const sample=(line,n=s.frame)=>line[Math.min(line.length-1,n)];
  const padAt=(x,y)=>stage.pads.findIndex(([a,b])=>hypot(a-x,b-y)<.59);
  const smooth=u=>u*u*(3-2*u);
  const point=(x,y,z=0)=>{
    const a=sign*x*cos(angle)-y*sin(angle),b=sign*x*sin(angle)+y*cos(angle);
    const k=zoom/(1-(b*vertical+z*tilt)/focus);
    return [originX+a*k,originY+(b*tilt-z*vertical)*k,k];
  };
  function ground(x,y){
    const b=(y-originY)/(zoom*tilt+(y-originY)*vertical/focus);
    const a=(x-originX)*(1-b*vertical/focus)/zoom;
    return [sign*(a*cos(angle)+b*sin(angle)),b*cos(angle)-a*sin(angle)];
  }
  function resize(width){
    small=width<660;w=small?430:1280;h=small?810:720;
    sign=s.level===1?-1:1;
    focus=small?25:17.7;
    angle=small?-1.195*sign:[.062,-.074,.042][s.level];
    tilt=small?.709:.576;vertical=Math.sqrt(1-tilt*tilt);zoom=small?42:73;
    originX=w*.5+13*sign;originY=small?333:352;
    background=null;drag=press=null;
  }
  function clearMotion(){
    held.clear();drag=press=null;route=[];
  }
  function inform(msg,n=1.6){notice=msg;ttl=n;}
  function rewind(text='',start=false){
    clearMotion();
    const [x,y]=stage.start,dir=atan2(cos(angle),sin(angle)*sign);
    s.trace=[{x,y,dir,facing:dir,rest:1,pace:0,walk:0,pad:-1,left:0,right:0,charge:0,locked:false}];
    s.lastHit=null;s.safeStarts=null;s.departure=null;
    s.mode=start?'run':'ready';s.frame=0;s.reason='';after=acc=0;
    wash=reduced||!text?0:1;inform(text,text?1.35:0);
    sync();
  }
  function load(n){
    s.level=n;stage=levels[n];s.echoes=[];resize(w||1280);rewind();
  }
  function patrol(n){
    const t=(n/60-8.74)*tau/4.5;
    return [3.07+.44*cos(t),stage.pier+2.71*sin(t),atan2(2.71*cos(t),-.44*sin(t))];
  }
  // The trace is indexed by a fixed simulation clock. Short takes hold their last pose.
  function sync(){
    const a=s.player=sample(s.trace);
    s.ghosts=s.echoes.map(line=>sample(line));
    s.active=stage.pads.map((_,i)=>a.pad===i||s.ghosts.some(g=>g.pad===i));
    s.count=s.active.filter(Boolean).length;
    s.open=connected(a);
    s.patrol=patrol(s.frame);
  }
  // A solo press lowers the first bridge for testing. Passage needs the courier's echo.
  function connected(p){
    return p.left===18&&p.right===18&&(s.level>0||s.ghosts[0]?.pad===0);
  }
  function record(){
    if(s.echoes.length>=maxEcho()){inform('回声已满，重录可替换最后一条');return;}
    if(!s.trace.some(q=>q.pad!==-1)){inform('先踩亮一只浮筒，再留影');return;}
    s.echoes.push(s.trace);
    rewind(s.player.pad<0?'已留影，回声也会离开浮筒':'已留影，回声会守在终点',true);
  }
  function inside(x,y){
    let inside=false;
    const poly=stage.shape;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const [a,b]=poly[i],[u,v]=poly[j];
      if((b>y)!==(v>y)&&x<(u-a)*(y-b)/(v-b)+a)inside=!inside;
    }
    return inside;
  }
  function begin(){
    if(s.mode==='paused'){
      if(s.frame<s.trace.length-1){
        s.trace.length=s.frame+1;s.reason='';s.safeStarts=null;s.departure=null;
      }else if(s.reason){s.mode='failed';return false;}
    }
    if(!['run','ready','paused'].includes(s.mode))return false;
    s.mode='run';return true;
  }
  function headTo(x,y){
    const dock=x>=edge, a=s.player;
    if(!dock&&!inside(x,y))return;
    if(!begin())return;
    route=[];
    // Approach the hinge along solid ground. A closed span stops a crossing at the lip.
    let [u,v]=[a.x,a.y];
    if(u>=edge&&!dock){route.push([edge-.17,stage.pier]);u=edge-.17;v=stage.pier;}
    if(dock){
      if(x>=landing)s.departure=s.frame;
      route=approach(a,x,y);
    }else{
      for(let j=1;j<16;j++){
        if(!inside(mix(u,x,j/16),mix(v,y,j/16))){route.push([-1.9,0]);break;}
      }
      route.push([x,y]);
    }
  }
  function approach(p,x,y){
    const steps=[];
    if(p.x<edge-.12||abs(p.y-stage.pier)>.48)steps.push([edge-.15,stage.pier]);
    steps.push([x,stage.pier]);if(y!==stage.pier)steps.push([x,y]);
    return steps;
  }
  function aim(p){
    let [x,y]=ground(p.x,p.y);
    for(const [a,b] of stage.pads){
      const [u,v,k]=point(a,b);
      if(hypot(p.x-u,(p.y-v)/tilt)<Math.max(.82*k,small?27:0)){headTo(a,b);return;}
    }
    const [bx,by]=point(...target());
    if((x>=landing-.32&&x<6.95&&abs(y-stage.pier)<2.78)||hypot(p.x-bx,p.y-by)<(small?51:83)){
      headTo(...target());return;
    }
    if(x>=edge&&x<landing&&abs(y-stage.pier)<.79){headTo(x,stage.pier);return;}
    if(inside(x,y))headTo(x,y);
    else if(!drag)inform('点浮台行走，点渡船登船');
  }
  function lose(reason){
    clearMotion();s.reason=reason;s.mode='failed';after=ttl=0;
  }
  function win(){
    clearMotion();s.mode='won';after=ttl=0;
    const best=s.best[s.level];
    s.best[s.level]=Math.min(best||limit,s.frame);
    try{store?.setItem(saveKey,JSON.stringify(s.best));}catch{}
  }
  function advance(a,path,d,dx=0,dy=0){
    if(dx||dy){
      const [px,py]=point(a.x,a.y),[x,y]=ground(px+dx,py+dy);
      dx=x-a.x;dy=y-a.y;
    }else if(path.length){
      const [x,y]=path[0];dx=x-a.x;dy=y-a.y;
      if(hypot(dx,dy)<=d){d=hypot(dx,dy);path.shift();}
    }
    const len=hypot(dx,dy)||1;
    let x=a.x+dx*d/len,y=a.y+dy*d/len;
    if(x>=edge){
      if(!s.open||abs(y-stage.pier)>.55){
        if(a.x<edge)x=Math.min(edge-.001,x);
        else y=clamp(y,stage.pier-.55,stage.pier+.55);
      }
    }
    if(x<edge&&!inside(x,y)){
      if(inside(x,a.y))y=a.y;
      else if(inside(a.x,y))x=a.x;
      else{x=a.x;y=a.y;}
    }
    return [x,y];
  }
  const collision=(x,y,[u,v])=>hypot(x-u,y-v)<radius;
  // Test departures from the recorded poses with exactly the same walk and patrol clock.
  // Only the failed trace's open-bridge interval is eligible for a takeover.
  function missedBoat(){
    s.lastHit={frame:s.frame,depart:s.departure};
    s.safeStarts=[];
    const traffic=Array.from({length:limit+1},(_,n)=>patrol(n));
    for(let i=0;i<s.trace.length;i++){
      let p=s.trace[i];
      if(!p.locked||!connected(p)||collision(p.x,p.y,traffic[i]))continue;
      const path=approach(p,...target());
      s.safeStarts[i]=false;
      for(let n=i+1;n<=limit;n++){
        const [x,y]=advance(p,path,pace);
        if(collision(x,y,traffic[n]))break;
        if(x>landing+.27){s.safeStarts[i]=true;break;}
        p={x,y};
      }
    }
    if(!s.safeStarts.some(Boolean))s.safeStarts=null;
    lose('撞上了巡检艇');
  }
  function step(){
    if(s.mode==='review'){
      s.frame++;sync();
      if(s.frame>=s.trace.length-1)s.mode=s.reason?'failed':'paused';
      return;
    }
    const a=s.player;
    const ax=Number(held.has('d'))-Number(held.has('a')),ay=Number(held.has('s'))-Number(held.has('w'));
    const [x,y]=advance(a,route,held.has('shift')?.06:pace,ax,ay);
    const travel=hypot(x-a.x,y-a.y),moving=travel>.0001;
    const dir=moving?atan2(y-a.y,x-a.x):a.dir;
    const facing=a.facing+atan2(sin(dir-a.facing),cos(dir-a.facing))*.31;
    const b={x,y,dir,facing,rest:moving?0:Math.min(1,a.rest+1/16),
      pace:a.pace+travel,walk:mix(a.walk,Number(moving),.25),pad:padAt(x,y)};
    s.trace.push(b);s.frame++;sync();
    const all=s.count===stage.pads.length;
    b.charge=all?Math.min(30,a.charge+1):0;
    b.locked=s.level>0&&(a.locked||b.charge===30);
    const connect=b.locked||(!s.level&&all);
    const half=connect||(s.level===2&&s.count>=2);
    b.left=clamp(a.left+(half?1:-1),0,18);
    b.right=clamp(a.right+(connect?1:-1),0,18);
    s.open=connected(b);
    if(x>=edge&&!s.open){lose('浮筒松开，栈桥收回');return;}
    if(s.level===2&&collision(x,y,s.patrol)){missedBoat();return;}
    if(x>landing+.27){win();return;}
    if(s.frame>=limit){
      if(s.echoes.length<maxEcho()&&s.trace.some(q=>q.pad!==-1))record();
      else lose((s.open||b.locked)?'没赶上这班船':s.level?'浮筒没能同时亮起':'错过了渡船');
    }
  }
  function tick(dt){
    if(s.mode==='paused')return false;
    const anim=!reduced||ttl>0||s.mode==='run'||s.mode==='review';
    if(!reduced){clock+=dt;after+=dt;wash=Math.max(0,wash-dt*4.15);}
    ttl=Math.max(0,ttl-dt);
    if(s.mode==='run'||s.mode==='review'){
      acc+=dt*60;
      while(acc>=1-1e-8&&(s.mode==='run'||s.mode==='review')){
        acc-=1;step();
      }
    }
    return anim;
  }
  function pause(){
    if(s.mode==='paused'||s.mode==='ready'){begin();return;}
    if(s.mode==='failed'){s.frame=0;sync();s.mode='review';return;}
    if(s.mode==='run'||s.mode==='review'){
      held.clear();drag=press=null;s.mode='paused';ttl=0;
    }
  }
  function action(id){
    if(id==='pause')pause();
    if(id==='retry')rewind('保留回声，本轮重新开始');
    if(id==='undo'&&s.mode!=='won'&&s.echoes.length){
      s.echoes.pop();rewind('已撤回最后一条回声');
    }
    if(id==='record'&&s.mode==='run')record();
    else if(id==='record'&&s.mode==='ready')inform('先踩亮一只浮筒，再留影');
    if(id==='sail'&&s.open)headTo(...target());
    if(id==='step')headTo(...stage.pads[cue().pad]);
    if(id==='next'&&s.mode==='won')load((s.level+1)%levels.length);
    if(typeof id==='number'&&id<=s.best.length&&id!==s.level)load(id);
  }
  const motion={arrowleft:'a',arrowright:'d',arrowup:'w',arrowdown:'s',a:'a',d:'d',s:'s',w:'w',shift:'shift'};
  function key(k,repeat,e){
    if(e?.metaKey||e?.ctrlKey||e?.altKey)return false;
    k=k.toLowerCase();
    if(k in motion){
      if(s.mode==='paused'&&k.startsWith('arrow')){
        seek(s.frame+({arrowleft:-6,arrowright:6,arrowup:60,arrowdown:-60})[k]);return true;
      }
      if(k==='shift')held.add('shift');
      else if(begin()){route=[];held.add(motion[k]);}
      return true;
    }
    const id=({' ':'pause',escape:'pause',p:'pause',r:'record',q:'retry',z:'undo',enter:s.mode==='won'?'next':cue().id,'1':0,'2':1,'3':2})[k];
    if(id===undefined)return false;
    if(!repeat)action(id);return true;
  }
  function release(k){return held.delete(motion[k.toLowerCase()]);}
  function blur(){
    if(s.mode==='run'||s.mode==='review')pause();
    held.clear();drag=press=null;hovered='';
  }
  function timeBar(){
    return small?[76,599,331,62]:[130,616,440,64];
  }
  function seek(frame){
    held.clear();route=[];s.mode='paused';ttl=acc=0;
    s.frame=clamp(frame,0,s.trace.length-1);sync();
  }
  function scrub(p){
    const [x,,width]=timeBar();seek(Math.round((p.x-x)*limit/width));
  }
  function buttons(){
    const out=[];
    const actionButton=(id,slot,text,key='',enabled=true)=>{
      const x=small?[20,129,263][slot]:[654,834,1036][slot];
      const width=small?[100,125,147][slot]:[166,188,198][slot];
      out.push({id,x,y:small?710:621,width,height:small?61:58,text,key,enabled,slot});
    };
    if(s.mode!=='won')out.push({id:'pause',x:w-(small?64:98),y:small?27:32,width:48,height:48,enabled:true});
    for(let i=0;i<levels.length;i++){
      out.push({id:i,x:(small?16:42)+i*(small?44:50),y:small?67:82,width:44,height:44,enabled:i<=s.best.length});
    }
    actionButton('retry',0,s.mode==='won'?'再跑本轮':'重试本轮','Q');
    actionButton('undo',1,'重录上一条','Z',s.echoes.length>0&&s.mode!=='won');
    if(s.mode==='won')actionButton('next',2,s.level===2?'再走全程':'下一站','↵');
    else if(s.mode==='failed')actionButton('pause',2,'回看脚步','␣');
    else if(s.mode==='review')actionButton('resume',2,'在此接手','');
    else if(s.mode==='paused'&&s.safeStarts?.[s.frame])actionButton('sail',2,'此刻登船','↵');
    else if(s.mode==='paused')actionButton('pause',2,s.frame<s.trace.length-1?'在此接手':'继续','␣');
    else{
      const primary=cue();
      actionButton(primary.id,2,primary.text,primary.id==='record'?'R':primary.id==='wait'?'':'↵',primary.id!=='wait');
    }
    return out;
  }
  function hit(p){
    return buttons().find(b=>p.x>=b.x&&p.x<=b.x+b.width&&p.y>=b.y&&p.y<=b.y+b.height);
  }
  function down(p){
    const b=hit(p);
    if(b){press={pointer:p.id,id:b.id,slot:b.slot};return true;}
    const [x,y,width,height]=timeBar();
    if(s.mode!=='won'&&s.trace.length>1&&p.y>=y-12&&p.y<=y+height+14&&p.x>=x-6&&p.x<=x+width+6){
      drag={id:p.id,bar:true};scrub(p);return true;
    }
    if(!drag&&['ready','run','paused'].includes(s.mode)){
      aim(p);drag={id:p.id};
    }
    return true;
  }
  function move(p){
    if(drag?.id!==p.id)return false;
    if(drag.bar)scrub(p);else aim(p);return true;
  }
  function up(p,cancelled){
    if(press?.pointer===p.id){
      const b=hit(p);const touched=press;press=null;
      if(!cancelled&&b&&b.id===touched.id&&b.slot===touched.slot){
        if(!b.enabled){if(b.id!=='wait')inform(typeof b.id==='number'?'先完成前一站':'还没有可以重录的回声');}
        else if(b.id==='resume'){pause();begin();}
        else action(b.id);
      }
    }
    if(drag?.id===p.id){if(cancelled&&!drag.bar)route=[];drag=null;}
    return true;
  }
  function hover(p){hovered=p&&hit(p)?.id;return true;}
  // The prompt and the control share the same interlock as the gangway and ferry light.
  function cue(){
    const wait=(text,hint)=>({id:'wait',text,hint});
    const held=s.player.pad;
    if(s.echoes.length<maxEcho()){
      let hint;
      if(held!==-1)hint=s.ghosts.some(g=>g.pad===held)?'这只浮筒已有回声，换一只留影':'现在留影，让回声守在这里';
      else if(s.trace.some(q=>q.pad!==-1))hint='离开也会被录下，回到浮筒再留影';
      else if(!s.level)hint='走到紫色浮筒上，留下一条回声';
      else hint=s.echoes.length?'换一只浮筒，再留一次影':'任选一只浮筒，踩亮后留影';
      if(s.level===0&&held===0)hint='黄灯待命 · 留影让回声接替你';
      return {id:'record',text:'留影',hint:ttl>0?notice:hint};
    }
    const ready=!s.level&&s.ghosts[0].pad===0;
    if(s.open){
      let hint='栈桥接通，点渡船登船';
      if(s.level===2){
        if(s.player.x>4.07)hint='已避开红圈，继续登船';
        else if(s.player.x>edge-.45)hint='脚下白点要留在红圈外';
        else hint='栈桥接通，避开红圈登船';
      }
      return {id:'sail',text:'去登船',hint};
    }
    if(s.player.locked||ready)return wait('正在接桥','等两段桥对齐，亮绿灯再出发');
    if(!s.level){
      if(s.mode==='ready')return {id:'pause',text:'启动回声',hint:'让回声踩住浮筒，等桥接通'};
      if(!s.echoes[0].some((p,i)=>i>=s.frame&&p.pad===0))return wait('错过回声','回声已离开 A，重录时站久一些');
      if(held!==-1)return wait('等回声到位','先让回声接替你守住浮筒');
      return wait('等回声到位','等回声踩亮 A，接通栈桥');
    }
    if(s.count===stage.pads.length)return wait('保持半秒',(s.level===2?'三':'两')+'盏灯同时亮起，保持半秒');
    const reserved=s.echoes.map(line=>sample(line,limit).pad);
    if(held!==-1&&!reserved.includes(held)&&!s.ghosts.some(g=>g.pad===held)){
      return wait('等回声到位','留在 '+ 'ABC'[held]+'，等回声到位');
    }
    const pad=stage.pads.findIndex((_,i)=>!reserved.includes(i)&&!s.active[i]);
    if(pad<0)return wait('等回声到位','留在浮筒上，等其他灯亮起');
    const text='踩亮 '+ 'ABC'[pad];
    return {id:'step',pad,text,hint:text+'，让所有浮筒同时亮起半秒'};
  }
  // Match the departure and playhead labels even on a half-tenth boundary.
  const tenths=frame=>Math.round(frame/6);
  const elapsed=frame=>(tenths(frame)/10).toFixed(1);
  function task(){
    if(s.mode==='won')return s.level===2?'三站已通航 · 回声把末班船留给了你':'已登船 · 下一站「'+levels[s.level+1].name+'」';
    if(s.safeStarts){
      if(s.mode==='failed')return '撞上了巡检艇 · 拖回绿色时段再出发';
      if(s.mode==='review')return '回看脚步 · 绿色时段点船可避开红艇';
      if(s.mode==='paused'){
        if(!s.open)return '往右拖到绿色时段，等桥接通';
        if(!s.safeStarts[s.frame])return '此时出发会遇上红艇，拖到绿色时段';
        const delta=s.lastHit.depart===null?0:tenths(s.lastHit.depart)-tenths(s.frame);
        return (delta>0?'提前 '+(delta/10).toFixed(1)+' 秒':'这个时刻出发')+'，现在点船能错开红艇';
      }
    }
    if(s.mode==='failed')return s.reason+' · 拖动时间条回看';
    if(s.mode==='paused')return s.frame<s.trace.length-1?'已回到这一步 · 继续会改写后面的脚步':'已暂停 · 拖动时间条回看脚步';
    if(s.mode==='review')return '正在回看 · 拖动时间条可从中途接手';
    return cue().hint;
  }
  function describe(){
    return '回声渡站，第 '+(s.level+1)+' 站「'+stage.name+'」。'+task()+'。剩余 '+Math.ceil((limit-s.frame)/60)+' 秒，回声 '+s.echoes.length+'/'+maxEcho()+'，浮筒 '+s.count+'/'+stage.pads.length+'，'+(s.open?'栈桥接通':'栈桥未接通')+'。';
  }
  function replay(frame){
    function tap(x,y){const p={x,y,id:1};down(p);up(p);}
    if([23,500,1232].includes(frame))tap(...point(...stage.pads[0]));
    if(frame===156||frame===608)key('r');
    if([186,843,2692,2900].includes(frame))tap(...point(...target()));
    if(frame===470||frame===1030)key('Enter');
    if(frame===644||frame===1676)tap(...point(...stage.pads[1]));
    if(frame===1060||frame===2830)key(' ');
    if(frame===2278)tap(...point(...stage.pads[2]));
    if(frame===2860){const [x,y,width]=timeBar();tap(x+width*.59,y+28);}
    return frame>=3135;
  }
  // Projection is shared by the hit test, the walkable polygon and every layer of the pontoon.
  function projected(poly,z=0){return poly.flatMap(([x,y])=>point(x,y,z).slice(0,2));}
  function panel(poly,z,fill,line,width){path(c,projected(poly,z),line,width,fill);}
  function wire(poly,z,col,width=1){path(c,projected(poly,z),col,width);}
  function line(x,y,u,v,col,width=1){path(c,[x,y,u,v],col,width);}
  function glow(x,y,rx,ry,col){
    c.save();c.translate(x,y);c.scale(rx,ry);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  function shine(x,y,r,colors){
    const g=c.createRadialGradient(x-.26*r,y-.45*r,.02*r,x,y,1.08*r);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
  }
  function rail(poly,from,to,fill,sheen){
    const cx=sign*sin(angle)*focus*vertical,cy=cos(angle)*focus*vertical;
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length],dx=b[0]-a[0],dy=b[1]-a[1];
      if(dy*(cx-a[0])-dx*(cy-a[1])<0)continue;
      const pts=[...projected([a,b],from),...projected([b,a],to)];
      const color=Array.isArray(fill)?ramp(c,(pts[5]+pts[7])/2,(pts[1]+pts[3]-pts[5]-pts[7])/2,fill):fill;
      path(c,pts,color,.65,color);
      if(sheen){
        const light=.5+.5*sign*(dx*.87+dy*.53)/hypot(dx,dy);
        path(c,pts,null,0,'rgba(9,8,42,'+light*sheen+')');
      }
    }
  }
  function solid(poly,z,depth,top,side,border,weight=1){
    rail(poly,z-depth,z,side,.37);panel(poly,z,top,border,weight);
  }
  function soften(shape,r){
    const poly=[];
    shape.forEach(([x,y],i)=>{
      const ends=[shape[(i+shape.length-1)%shape.length],shape[(i+1)%shape.length]].map(([u,v])=>{
        const k=Math.min(.46,r/hypot(u-x,v-y));return [mix(x,u,k),mix(y,v,k)];
      });
      const [[a,b],[d,e]]=ends;
      for(let j=0;j<=5;j++){
        const t=j/5;poly.push([mix(mix(a,x,t),mix(x,d,t),t),mix(mix(b,y,t),mix(y,e,t),t)]);
      }
    });
    return poly;
  }
  function plate(x,y,sx,sy,r){
    return soften([[x-sx,y-sy],[x+sx,y-sy],[x+sx,y+sy],[x-sx,y+sy]],r);
  }
  function disc(x,y,z,r,fill,line,width=1){
    const [u,v,k]=point(x,y,z),skew=clamp(tilt+(v-originY)*vertical/(17.7*zoom),.2,1);
    oval(c,u,v,r*k,r*k*skew,fill,line,width);
  }
  function lamp(x,y,z,glint,lit=true,high=.38){
    const [u,v,k]=point(x,y,z),[a,b]=point(x,y,z+high);
    const d=k*.052;
    disc(x,y,z,.114,'#10112e');
    line(u,v,a,b,'#1f2847',d*2.7);line(u-d*.38,v,a-d*.38,b,'#9097c5',d*1.25);
    oval(c,a,b+d*.7,d*1.24,d*.85,'#515a87');
    if(lit)glow(a,b,d*5.2,d*5.2,glint+'62');
    oval(c,a,b,d*1.18,d*1.18,shine(a,b,d,['#ffffff',glint,lit?glint:'#505980']));
    oval(c,a-.35*d,b-.4*d,.34*d,.28*d,'#fff');
  }
  function night(){
    let seed=8736;
    const random=()=>{seed=seed*16807%2147483647;return seed/2147483647;};
    c.fillStyle=ramp(c,0,h,['#0d1127','#191d41','#090c22','#090c1d']);c.fillRect(0,0,w,h);
    glow(w*.53,h*.42,w*.59,h*.6,['#5a58aa57','#304f825a','#64488957'][s.level]);
    glow(w*.15,h*.55,w*.32,h*.47,'#28698b22');
    for(let i=0;i<(small?490:1050);i++){
      const u=random()*w,v=random()*h,l=(.4+random()**3*16)*(v/h+.25);
      const alpha=random()*.10*sin(PI*v/h)**2;
      line(u,v,u+l,v-.25,'rgba(147,179,248,'+alpha+')',random()*1.7+.3);
    }
    // Dim harbour lights on the outer breakwater. Their broken reflections lie on the water.
    const buoys=small?[[.09,.24],[.91,.37],[.11,.63]]:[[.068,.39],[.132,.304],[.207,.266],[.797,.235],[.957,.39],[.919,.677],[.076,.705]];
    buoys.forEach(([a,b],j)=>{
      const x=w*a,y=h*b,k=.4+b*.88,l=j%3===0?'#fdad87':'#85ccff';
      c.save();c.globalAlpha=.58;
      glow(x,y+21*k,27*k,54*k,l+'20');
      for(let i=0;i<24;i++){
        const px=x+(random()-.6)*12*k,py=y+(random()**2*64+4)*k;
        line(px,py,px+random()*11*k,py,l+'38',k*.9);
      }
      oval(c,x,y,16*k,4*k,'#0e1632','#849ce133');
      box(c,x-4*k,y-k*9,8*k,k*9,1,'#111831');
      line(x,y,x,y-24*k,'#0e142b',3*k);
      glow(x,y-24*k,18*k,18*k,l+'60');oval(c,x,y-24*k,k*2.4,k*2.4,l);c.restore();
    });
    const deck=soften(stage.shape,.37);
    const offset=(scale,y=0)=>deck.map(([a,b])=>[(a+2)*scale-2,b*scale+y]);
    const [cx,cy]=point(-2,0,-.8);
    glow(cx,cy,zoom*6.66,zoom*3.25,'#040418e6');
    panel(offset(1.069),-.81,'#05071c4a','#5a63ab33');
    panel(offset(1.035),-.82,'#05071c9c','#8497eb3e');
    for(const [x,y] of stage.shape){
      const [u,v,k]=point(x,y,-.68);
      glow(u,v,k*1.3,k*.64,'#817bf034');
      for(let j=0;j<20;j++){
        const a=u+(random()-.55)*k*1.2,b=v+random()**1.8*k*.64;
        line(a,b,a+k*random()*.27,b,'#8eafff21',random()*1.6+.5);
      }
    }
    solid(offset(.968),-.49,.22,'#363e6c',['#838dc0','#323556','#141a37'],'#6a79b0',1.8);
    solid(offset(.989),-.38,.12,'#626598',['#556195','#9599d7','#474668'],'#7e82bf',1.4);
    solid(deck,-.071,.32,'#696b96',['#666796','#41446d','#303763','#5e699a'],'#9b9cd6',2);
    wire([...deck,deck[0]],-.32,'#6c73b09d',1.2);
    wire([...deck,deck[0]],-.218,'#989aff86',1.8);
    wire([...deck,deck[0]],-.199,'#d7e3ffa3',.9);
    const lip=offset(.991);
    solid(lip,-.012,.11,'#8990b8',['#aaa8da','#595884'],'#c1c3fb',1.3);
    const top=offset(.97);
    panel(top,0,ramp(c,cy-zoom*2.4,zoom*4.5,['#333b5d','#292e4b','#252944']),'#474d75',2);
    c.save();c.clip();
    glow(cx-zoom*.7,cy-zoom*1.75,zoom*6,zoom*3.4,'#6874ae66');
    glow(cx+zoom*1.34,cy+zoom*.59,zoom*3.88,zoom*1.29,'#44296242');
    // Laid deck panels, sunken seams and screw heads, clipped to the actual pier.
    for(let y=-4;y<4;y+=.77){
      wire([[-6.3,y],[2.5,y]],.001,'#191d38',1.35);
      wire([[-6.3,y+.03],[2.5,y+.03]],.001,'#6874a347',1.15);
      for(let x=-7.65+Math.round(y/.77)%2*.87;x<2.1;x+=2.42){
        if(random()>.57)panel([[x,y],[x+2.42,y],[x+2.42,y+.77],[x,y+.77]],.003,'#a4bae409');
        wire([[x,y],[x,y+.77]],.003,'#171a325c',1);
        for(const a of [-.08,.08])disc(x+a,y+.1,.004,.018,'#7986a969');
      }
    }
    for(let j=0;j<290;j++){
      const x=-6.1+random()*8.15,y=-3.6+random()*7.2;
      wire([[x,y],[x+random()*.6,y]],.006,'#b1ceeb0b',random()+.25);
    }
    const inner=offset(.922);
    wire([...inner,inner[0]],.01,'#8f96c271',1.32);
    c.setLineDash([3.5,9]);wire([...inner,inner[0]],.01,'#b3c2ffb0',1.4);c.setLineDash([]);
    for(let i=0;i<stage.shape.length;i++){
      const [x,y]=stage.shape[i];
      disc((x+2)*.945-2,y*.945,.01,.054,'#10152c','#69709d');
      disc((x+2)*.945-2,y*.945,.018,.021,'#a1a7d2');
    }
    const [a,b]=stage.start;
    const [u,v,k]=point(a,b);
    glow(u,v,k*1.42,k*.89,'#7acaff39');
    disc(a,b,.01,.93,'#1d334a','#7fe3ec4d',1.8);
    disc(a,b,.016,.78,'#32839549','#7be8f9',2.3);
    disc(a,b,.02,.66,'#2c5771','#9df6ff87');
    for(let i=0;i<8;i++){
      const r=i*PI/4;
      wire([[a+.77*cos(r),b+.77*sin(r)],[a+.9*cos(r),b+.9*sin(r)]],.02,'#c7ffff',2.8);
    }
    const lane=stage.pier;
    const begin=s.level===2?-2.47:-2.18;
    for(let i=0;i<7;i++){
      const d=begin+(edge-begin)*i/7,u=begin+(edge-begin)*(i+1)/7-.047;
      panel([[d,lane-.58],[u,lane-.58],[u,lane+.58],[d,lane+.58]],.013,ramp(c,point(d,lane-.58)[1],zoom*.72,['#60678d86','#48517396','#3d44658d']),'#969ed138',1);
      wire([[d,lane-.55],[d,lane+.55]],.016,'#848ac25d',1.21);
    }
    for(const y of [-.55,.55]){
      wire([[begin,stage.pier+y],[2.12,stage.pier+y]],.02,'#a0b2db70',2.3);
    }
    c.restore();
    const [p,q]=point(edge-.02,stage.pier);
    glow(p,q,zoom*.86,zoom*.52,'#acaeff2d');
    for(let i=0;i<stage.shape.length;i++){
      const [x,y]=stage.shape[i],[x2,y2]=stage.shape[(i+1)%stage.shape.length];
      if(x===edge&&x2===edge)continue;
      const len=hypot(x2-x,y2-y);
      const n=Math.max(1,Math.round(len/1.58));
      for(let j=0;j<n;j++){
        const a=mix(x,x2,(j+.36)/n),b=mix(y,y2,(j+.36)/n);
        if(a>1.3&&abs(b-stage.pier)<1.17)continue;
        const lit=(i+j)%3!==1;
        lamp((a+2)*.964-2,b*.964,.02,lit?'#dcfaff':'#929dcc',lit,lit?.31:.18);
      }
    }
  }
  function cached(key,x,y,width,height,paint){
    if(!art.has(key)){
      const ratio=background.width/w;
      const ctx=c,layer=surface(Math.ceil(width*ratio),Math.ceil(height*ratio));
      c=layer.getContext('2d');c.scale(layer.width/width,layer.height/height);c.translate(-x,-y);
      c.lineJoin=c.lineCap='round';paint();c=ctx;
      art.set(key,layer);
    }
    c.drawImage(art.get(key),x,y,width,height);
  }
  function ferry(leave){
    const x=boatX+leave,y=stage.pier+.43*leave;
    const z=0;
    c.save();if(!reduced)c.translate(0,sin(clock*2.7)*(small?.58:1.28));
    const [u,v,k]=point(x,y,z),steel=['#f8f2de','#becadc','#939aba'];
    const hull=soften([[-1,-1.69],[-.61,-2.14],[.52,-2.14],[1.06,-1.7],[1.19,-.36],[1.12,1.08],[.76,1.9],[.16,2.38],[-.18,2.38],[-.75,1.89],[-1.02,1.01]].map(([a,b])=>[a+x,b+y]),.34);
    const scale=r=>hull.map(([a,b])=>[x+(a-x)*r,y+(b-y)*r]);
    glow(u,v+.84*k,2.22*k,1.84*k,'#050920e8');
    for(let i=0;i<4;i++){
      const n=(clock*.44+i*.25)%1,poly=scale(1.05+n*.38);
      c.save();c.globalAlpha=.35*(1-n);c.setLineDash([17,11,22,6]);wire([...poly,poly[0]],-.59,'#85bdff',1.8);c.restore();
    }
    const [bu,bv]=point(x,y+2.18,-.56);
    glow(bu,bv+k*.33,k*.94,k*.97,'#68eacb3c');
    for(let i=0;i<25;i++){
      const a=bu+cos(i*8)*k*.5+sin(clock+i)*k*.04,b=bv+i*k*.04;
      line(a,b,a+k*(.04+sin(i*7)*.14),b,i%2?'#aaf4ff46':'#eec98740',1.5);
    }
    const [fx,fy]=point(x+.24,y-1.32,z+(small?1.56:1.8));
    const [mx,my]=point(x-.46,y-1.39,z+1.07);
    const shell=()=>{
      solid(scale(.93),z-.43,.22,'#1d5770',['#438696','#135376','#193158'],'#57cbce',2);
      solid(hull,z-.12,.33,'#527883',['#5de0dc','#3ba7ad','#287188','#224562'],'#63dde0');
      solid(scale(1.018),z,.14,'#efe5cf',steel,'#fffae9',1.5);
      wire([...hull,hull[0]],z-.225,'#d3fbfa94',1.5);
      const wood=scale(.903);
      panel(wood,z+.01,ramp(c,v-k,k*2,['#7b6173','#bb886e','#e6b486']),'#92756f',1.8);
      c.save();c.clip();
      for(let i=-6;i<=6;i++){
        wire([[x+i*.168,y-2.22],[x+i*.168,y+2.3]],z+.016,'#613a5075',1.45);
        wire([[x+i*.168+.022,y-2.22],[x+i*.168+.022,y+2.3]],z+.017,'#f8d2a452',1.05);
      }
      c.restore();
      for(const a of [-1,1]){
        const b=x+a*.96;
        const posts=[[b,y+.92],[x+a*.69,y+1.79],[x+a*.15,y+2.18]];
        for(const pin of posts)lamp(...pin,z+.06,'#d2ffff',false,.23);
        wire(posts,z+.285,'#454e6c',3);wire(posts,z+.307,'#b3cdda',1.2);
      }
      for(const [a,b] of [[-.95,-1],[1.1,-.28],[.82,1.73],[-.73,1.77]]){
        const [j,l]=point(x+a,y+b,z-.07);
        line(j,l,j,l+k*.19,'#222d50',k*.19);line(j-k*.03,l,j-k*.03,l+k*.12,'#58607e',k*.045);
      }
      const room=plate(x+.07,y-1.12,.84,.69,.23);
      solid(room,z+.9,.89,'#ffedcd',steel,'#fbedd5',1.2);
      const windows=plate(x+.07,y-1.12,.858,.71,.18);
      solid(windows,z+.822,.43,'#253351',['#18304c','#295367','#457e8c'],'#698592');
      for(const a of [-.724,-.194,.34,.86]){
        const A=point(x+a,y-.412,z+.33),B=point(x+a,y-.412,z+.878);
        line(A[0],A[1],B[0],B[1],'#ede4ca',k*.065);
      }
      for(const side of [-.78,.926]){
        for(const h of [-1.69,-1.12,-.56]){
          const A=point(x+side,y+h,z+.34),B=point(x+side,y+h,z+.884);
          line(A[0],A[1],B[0],B[1],'#ead8be',k*.06);
        }
      }
      for(const a of [-.64,-.1,.42]){
        const [j,l]=point(x+a,y-.405,z+.484),[J,L]=point(x+a+.22,y-.405,z+.768);
        line(j,l,J,L,'#b2f6ec4c',k*.054);
      }
      const roof=plate(x+.06,y-1.11,1.014,.833,.26);
      solid(roof,z+1.046,.164,ramp(c,v-1.8*k,k,['#f5b995','#e17d60','#b35462']),['#ef825e','#a43952'],'#ffcc9a',1.45);
      panel(plate(x+.058,y-1.1,.87,.7,.21),z+1.052,null,'#ffb695',1.25);
      for(const side of [-1,1])lamp(x+side*.78,y-.62,z+1.053,side>0?'#84fff5':'#ffd78b',true,.16);
      const [sx,sy]=point(x+.24,y-1.32,z+1.12);
      const tube=c.createLinearGradient(fx-k*.19,fy,fx+k*.19,fy);
      ['#283752','#52688b','#344465','#162346'].forEach((a,i)=>tube.addColorStop(i/3,a));
      disc(x+.24,y-1.32,z+1.1,.33,'#9b4b59');
      line(sx,sy,fx,fy,tube,k*.376);
      line(mix(sx,fx,.48),mix(sy,fy,.48),mix(sx,fx,.69),mix(sy,fy,.69),'#ffc994',k*.38);
      disc(x+.24,y-1.32,z+(small?1.54:1.78),.236,'#293955','#7685a1',1.25);
      disc(x+.24,y-1.32,z+(small?1.57:1.81),.159,'#101932');
      line(mx,my,mx,my-k*.95,'#ffdbab',k*.034);
    };
    if(leave>0&&after<1.32)shell();
    else cached(leave?'departed':'hull',u-2.95*k,v-3.1*k,k*5.9,k*5.96,shell);
    const flap=sin(clock*4)*k*.04,my0=my-.916*k;
    path(c,[mx,my0,mx-k*.51,my0+k*.056+flap,mx-k*.39,my0+k*.146+flap,mx-k*.52,my0+k*.226+flap,mx,my0+k*.221],null,0,'#ffcf6e');
    for(let i=0;i<5;i++){
      const a=(i*.2+clock*.33)%1;
      c.save();c.globalAlpha=.23*(1-a);
      oval(c,fx+a*a*k*.93,fy-(a+.09)*k*.86,k*(.045+a*.17),k*(.07+a*.15),'#bac6e9');c.restore();
    }
    disc(x-.29,y+.15,z+.04,.49,'#494c60','#ffedc8',1.9);
    disc(x-.29,y+.15,z+.067,.407,s.open?'#5ae7ce':'#74758f',s.open?mint:'#c8cedb',2.4);
    const [aa,bb]=point(x-.29,y+.15,z+.079);
    if(s.open)glow(aa,bb,k*.95,k*.64,'#7effde70');
    wire([[x-.51,y+.09],[x-.29,y+.29],[x-.07,y+.09]],z+.09,'#f3ffff',k*.054);
    const [lx,ly]=point(x+.55,y+.49,z+.118);
    disc(x+.55,y+.49,z+.049,.316,'#5b3e50');
    disc(x+.55,y+.49,z+.089,.241,null,'#f85e48',k*.125);
    for(let i=0;i<4;i++){
      const a=i*tau/4+.5;
      wire([[x+.55+cos(a)*.177,y+.49+sin(a)*.177],[x+.55+cos(a)*.298,y+.49+sin(a)*.298]],z+.11,'#ffedce',k*.081);
    }
    glow(lx,ly,k*.34,k*.2,'#ffd9cf33');c.restore();
  }
  function bridge(){
    const y=stage.pier;
    const preview=s.level===0&&!s.open;
    const cheek=(x,direction,t)=>{
      const aligned=t===1&&s.open;
      const close=smooth(t),rot=(1-close)*(small?.3:1.29),fan=(1-close)*(small?1.47:.16);
      const along=cos(fan)*cos(rot),cross=sin(fan)*cos(rot),lift=sin(rot);
      // Each leaf pivots around a real pin. Its ribs, deck and running lights move together.
      function vertex(d,e,height){
        const [u,v]=point(x+direction*(d*along-e*sin(fan)),y+direction*(d*cross+e*cos(fan)),d*lift+height);
        return [u,v];
      }
      const [,v,k]=point(x,y);
      const n=k/73;
      const top=(a,b,f,l,r,z)=>path(c,[...vertex(a,-.632,z),...vertex(b,-.632,z),...vertex(b,.632,z),...vertex(a,.632,z)],l,r,f);
      const length=1.255,color=aligned?mint:close>0?amber:'#aeabda';
      const [au,av]=vertex(length,.632,.02),[bu,bv]=vertex(length,-.632,.02);
      const front=direction>0?.632:-.632;
      const middle=x+direction*.58;
      const [mx,my]=point(middle,y,-.55);
      glow(mx,my,k*1.35,k*.99,aligned?'#69fff029':'#767de631');
      // Give the joint an exposed girder and a striped crosspiece while the leaves are apart.
      const girder=(a,h)=>vertex(a,front,h);
      path(c,[...girder(0,-.31),...girder(length,-.31),...girder(length,.02),...girder(0,.02)],'#333757',1.5,'#272940');
      for(let j=0;j<4;j++){
        const d=j*.31;
        path(c,[...girder(d,-.043),...girder(d+.155,-.257),...girder(d+.31,-.043)],'#8584a7',k*.054);
      }
      line(...girder(0,-.26),...girder(length,-.26),'#aaaae4',k*.042);
      if(!aligned){
        path(c,[au,av,bu,bv,...vertex(length,-.632,-.31),...vertex(length,.632,-.31)],'#abaac2',1.25,'#363048');
        for(let j=0;j<5;j++){
          const e=j*.24-.57;
          line(...vertex(length,e,-.05),...vertex(length,e+.115,-.25),amber,k*.086);
        }
      }
      top(-.045,length,ramp(c,(av+bv)*.5,v-(av+bv)*.5+18,['#878cbd','#596185','#484e73']),'#a5afd2',1.35,.028);
      for(let j=0;j<5;j++){
        const d=j*.247;
        top(d,d+.228,j%2?'#60688b':'#525978','#8588ad',.8,.042);
        for(const e of [-.405,.405]){
          const [a,b]=vertex(d+.05,e,.054);
          oval(c,a,b,1.52*n,1.3*n,'#303452','#a4accb',.65);
        }
      }
      if(!aligned){
        top(1.034,1.255,'#30304c','#e7c888',k*.024,.061);
        for(let j=0;j<5;j++){
          const e=j*.215-.48;
          line(...vertex(1.085,e,.068),...vertex(1.203,e+.103,.068),amber,k*.076);
        }
      }
      const glowColor=aligned?'#8cffdd59':'#ffb25548';
      for(const e of [-.598,.598]){
        const a=vertex(-.015,e,.072),b=vertex(1.235,e,.072);
        line(...a,...b,'#2d3456',9.5*n);
        line(...a,...b,'#858bb2',6.2*n);
        line(...a,...b,color,3.8*n);
        if(aligned)line(...a,...b,'#dcfff6',1.4*n);
        for(let j=0;j<=4;j++){
          const [u,v]=vertex(.08+j*.27,e,.099);
          const lit=j/5<t;
          if(lit)glow(u,v,k*.28,k*.27,glowColor);
          oval(c,u,v,n*2.35,n*2.25,lit?aligned?'#e7fffb':amber:'#666594');
        }
        const [fu,fv]=vertex(1.224,e,.065);
        const [lu,lv]=vertex(1.224,e,.185);
        line(fu,fv,lu,lv,'#4f537e',k*.079);
        glow(lu,lv,k*.277,k*.264,color+'84');
        oval(c,lu,lv,k*.05,k*.05,shine(lu,lv,k*.05,['#ffffff',color,'#747aa3']));
        const [hx,hy]=vertex(0,e,.07);
        oval(c,hx,hy,.117*k,.083*k,'#1c2544','#a7aed7',1.2);
        oval(c,hx,hy,.077*k,.05*k,aligned?mint:'#8187a3');
      }
      const [u0,v0]=vertex(.61,0,.059);
      if(aligned)glow(u0,v0,k*.8,k*.42,'#66ffeb3d');
      for(const d of [.49,.78]){
        const end=d+direction*.12;
        path(c,[...vertex(d,-.155,.069),...vertex(end,0,.069),...vertex(d,.155,.069)],aligned?'#dafff4':preview?'#888ea8':'#c3c4e3',n*2.65);
      }
    };
    const {left,right}=s.player;
    const [u,v,k]=point((edge+landing)*.5,y);
    const deck=()=>{
      cheek(edge,1,left/18);cheek(landing,-1,right/18);
      for(let j=0;j<3;j++){
        const d=.65+j*.34;
        wire([[d-.1,y-.16],[d+.04,y],[d-.1,y+.16]],.043,s.open?mint:'#909cbe',small?2:3);
      }
      for(const d of [edge,landing]){
        const on=(d===edge?left:right)===18&&s.open;
        // The tall far beacon remains readable when a boat passes over the centre seam.
        const side=small?1:-1,y0=y+side*.77;
        const [x0,b0]=point(d,y0,.03),[x1,b1]=point(d,y0,on?.77:.43);
        const accent=on?mint:amber;
        line(x0,b0,x1,b1,'#222942',k*.124);
        line(x0-k*.016,b0,x1-k*.016,b1,'#b1b5d5',k*.062);
        line(x0,b0,x1,b1,accent,k*.033);
        glow(x1,b1,.32*k,.32*k,accent+'78');
        oval(c,x1,b1,k*.081,k*.081,shine(x1,b1,k*.08,['#ffffff',accent,'#9b93c1']),'#ecfcff',1.1);
        if(on){
          const [ax,ay]=point(d,y0,.54);
          glow(ax,ay,.11*k,.72*k,'#6cfcef6a');
        }
      }
      if(!s.open){
        const z=preview?.38:.38*(1-.82*right/18);
        const [u,v,k]=point(edge,y,z);
        glow(u,v,k*.75,k*.28,'#ffb19438');
        wire([[edge,y-.51],[edge,y+.51]],z,'#4b4568',k*.095);
        for(let j=0;j<4;j++)wire([[edge,y-.49+j*.269],[edge,y-.353+j*.269]],z,amber,k*.073);
      }
    };
    if(left%18||right%18)deck();
    else cached('bridge'+left+'-'+right+'-'+s.open,u-k*3.1,v-k*2.24,6.12*k,k*4.5,deck);
    if(s.open&&s.mode!=='won'){
      for(const d of [-.54,.54]){
        wire([[-2.2,y+d],[edge,y+d]],.028,'#87efe784',1.65);
        for(let j=0;j<3;j++){
          const a=(clock*.54+j/3)%1;
          const x=mix(-2.2,landing-.31,a);
          const z=x<edge?.031:.1;
          const [sx,sy]=point(x,y+d,z);
          glow(sx,sy,k*.42,k*.18,'#8effec40');
          wire([[x,y+d],[x+.28,y+d]],z,'#d2fff9cc',1.8);
        }
      }
    }
  }
  function padLabels(){
    stage.pads.forEach(([x,y],i)=>{
      if(!s.active[i])return;
      const [u,v,k]=point(x,y,.04);
      const r=small?10.3:12.4,cy=v+k*tilt*.696;
      glow(u,cy,r*1.95,r*1.77,'#46ffe96a');
      oval(c,u,cy+1,r+.85,r+.85,'#0e2032','#648fa4',1.3);
      oval(c,u,cy,r,r,'#193d4a',mint,1.4);
      label(c,'ABC'[i],u,cy+.6,small?12.5:15,mint,760,'center');
    });
  }
  function float(x,y,i){
    const on=s.active[i];
    let held=0;
    for(let n=s.frame;n>=Math.max(0,s.frame-5);n--){
      if(sample(s.trace,n).pad===i||s.echoes.some(line=>sample(line,n).pad===i))held++;
    }
    const z=.173-.109*held/6;
    const [u,v,k]=point(x,y,z),t=(clock*.64+i*.29)%1;
    const base=on?mint:lilac;
    if(!on&&!reduced){
      c.save();c.globalAlpha=.5*(1-t);disc(x,y,.028,.76+t*.26,null,base,k*.022);c.restore();
    }
    const drum=()=>{
      glow(u,v,k*1.35,k*.91,on?'#54ffda95':'#9382f572');
      disc(x,y-.025,.009,.826,'#191933','#575c87',1.8);
      disc(x,y,.023,.76,'#262842','#adafd3',1.4);
      disc(x,y,.052,.681,on?'#1e9882':'#6859a5');
      disc(x,y,z,.712,shine(u,v,k*.73,on?['#ffffff','#c3fff4','#71f6d5']:['#e1ddff','#b0a1f4','#8373bb']),on?'#c3fffd':'#e0dbff',k*.027);
      for(let j=0;j<12;j++){
        const a=j*PI/6;
        wire([[x+cos(a)*.56,y+sin(a)*.56],[x+cos(a)*.64,y+sin(a)*.64]],z+.007,on?'#f1ffff':'#eaeaff',k*.029);
      }
      disc(x,y,z+.004,.504,on?'#f1ffff':'#453e74',on?'#9dfef3':'#a79bd7',1.4);
    };
    if(held!==0&&held!==6)drum();
    else cached('pad'+i+held,u-k*1.4,v-k,k*2.8,k*2,drum);
    if(!on)label(c,'ABC'[i],u,v+1,k*.392,'#ebe7ff',800,'center');
    else{
      glow(u,v-k*.14,k*.66,k*.57,'#ccfffbc2');
      for(let j=0;j<6;j++){
        const w=(clock*.91+j*.531)%1;
        const a=u+cos(j*5.2)*k*.52,b=v-k*w*.74+sin(j*3.1)*k*.239;
        c.save();c.globalAlpha=sin(w*PI)*.83;
        line(a,b,a,b-k*.07,'#e1fffd',k*.026);c.restore();
      }
    }
    if(s.level&&s.player.charge>0&&!s.player.locked){
      const arc=[];
      for(let j=0;j<=s.player.charge;j++){
        const a=tau*j/30-PI/2;arc.push([x+.835*cos(a),y+.835*sin(a)]);
      }
      wire(arc,.055,'#fcfff3',k*.045);
    }
  }
  function crossing(){
    const y=stage.pier,k=point(3.07,y)[2];
    // Two passes of the same launch cross the walkway at different depths.
    if(s.open){
      const inLane=abs(s.patrol[1]-y)<1.07;
      panel([[2.49,y-.51],[3.65,y-.51],[3.65,y+.51],[2.49,y+.51]],.072,inLane?'#8f213961':'#4c214138');
      for(const x of [2.63,3.51]){
        for(const a of [-1,1]){
          const [u,v]=point(x,y+.463*a,.081);
          oval(c,u,v,k*.065,k*.055,'#3b1a35');
          if(inLane)glow(u,v,k*.32,k*.31,'#ff497284');
          oval(c,u,v,k*.043,k*.039,inLane?'#ffe4d5':'#ff819a');
        }
      }
    }
    const route=[];
    for(let i=0;i<=90;i++){
      const [x,y]=patrol(s.frame+3*i);route.push([x,y]);
    }
    c.save();c.setLineDash([.059*k,.117*k]);
    wire(route,.08,'#331a3d',small?2.8:3.75);
    wire(route,.08,'#ff8daa',small?1.38:2);c.restore();
    // This is the boundary tested by collision(), projected on the courier's foot plane.
    const [x0,y0]=s.patrol;
    const ring=[];
    for(let i=0;i<=48;i++)ring.push([x0+radius*cos(i*tau/48),y0+radius*sin(i*tau/48)]);
    const hit=collision(s.player.x,s.player.y,s.patrol);
    panel(ring,.065,hit?'#ff3e6ba3':'#e21a5270','#4a163e',small?4:5);
    wire(ring,.065,hit?'#fff5b9':'#ff6f94',small?2.3:3.5);
    return ring;
  }
  function footMark(ring,behind){
    const p=s.player;
    if(!s.open||p.x<edge-1.6||p.x>landing+.27||s.mode==='won')return;
    const [u,v,k]=point(p.x,p.y,.065),[x,y]=s.patrol;
    const dx=p.x-x,dy=p.y-y,d=hypot(dx,dy),hit=collision(p.x,p.y,s.patrol);
    const [boatU,boatV]=point(x,y,.065);
    const under=!hit&&boatV<v&&abs(boatU-u)<k*.74;
    if(d<1.67&&behind===under){
      // A height difference can make two silhouettes overlap. Show the real floor gap.
      wire(ring,.065,'#471332',small?5:7);
      wire(ring,.065,hit?'#ff466e':'#ff6e92',small?3.5:5);
      wire(ring,.065,hit?'#ffe9b2':'#ffe6e6',small?1.18:1.7);
      if(!hit){
        const [a,b]=point(x+radius*dx/d,y+radius*dy/d,.065);
        line(u,v,a,b,'#162439',small?3.5:5.2);
        line(u,v,a,b,'#bbffeb',small?1.65:2.5);
        oval(c,a,b,k*.046,k*.046,'#ffc4c5','#6a1534',1.1);
      }
    }
    if(behind)return;
    const close=d<1.67;
    const r=(small?6.6:8.7)*(close?1.32:1);
    glow(u,v,r*3.1,r*2.7,hit?'#ff3056d9':'#8cfff8a6');
    oval(c,u,v,r+1.4,r+1.4,hit?'#b30834':'#10334b','#0a112b',4);
    oval(c,u,v,r+1.4,r+1.4,null,hit?'#fff2dc':close?'#5cffe7':'#efffff',close?3:1.65);
    if(hit){
      const d=r*.56;
      for(const a of [-1,1])line(u-d,v+a*d,u+d,v-a*d,'#fff2dc',r*.32);
      const n=reduced?1:clamp(after*4,0,1);
      oval(c,u,v,r*(1.9+1.19*n),r*(1.9+1.19*n),null,'#ff6284',2.3);
    }else{
      oval(c,u,v,r*.63,r*.63,'#ffffff');
      if(close){
        const span=r*1.6;
        path(c,[u-span*.48,v+span*.85, u,v+span*1.18,u+span*.48,v+span*.85],'#102742',5.5);
        path(c,[u-span*.48,v+span*.85, u,v+span*1.18,u+span*.48,v+span*.85],mint,2.7);
      }
    }
  }
  function inspectionBoat(){
    const [x,y,a]=s.patrol,[u,v,k]=point(x,y,.27);
    const local=(d,e)=>[x+cos(a)*d-sin(a)*e,y+sin(a)*d+cos(a)*e];
    for(let i=0;i<8;i++){
      const [a,b]=patrol(s.frame-i*2);
      c.save();c.globalAlpha=.45*(1-i/8);disc(a,b,.038,.27+i*.04,null,rose,1.8);c.restore();
    }
    glow(u,v,k*1.09,k*.88,'#ff316a70');
    const hull=soften([[.55,0],[.22,.355],[-.39,.38],[-.45,-.38],[.22,-.355]].map(p=>local(...p)),.23);
    solid(hull,.245,.18,'#ff4a73',['#ed2259','#802653','#392040'],'#ff93ad',k*.024);
    const visor=soften([[.31,0],[.13,.25],[-.255,.239],[-.255,-.239],[.13,-.25]].map(p=>local(...p)),.12);
    solid(visor,.31,.06,'#5d243e',['#ff809f','#d5345a'],'#fa8b9b',1.5);
    wire([local(.39,-.123),local(.52,0),local(.39,.123)],.264,'#fff0c4',k*.037);
    const [a0,b0]=point(...local(-.06,0),.424);
    oval(c,a0,b0,k*.207,k*.18,shine(a0,b0,k*.182,['#ffe3ff','#ff587e','#cb1142']),'#ffdbe8',1.2);
    glow(a0,b0,k*.39,k*.39,'#ff205854');
    if(s.mode==='failed'&&s.reason.includes('撞')){
      const p=reduced?.7:Math.min(1,after*3);
      c.save();c.globalAlpha=1-p;
      oval(c,a0,b0,k*(.43+p),k*(.43+p),null,rose,k*.063);c.restore();
    }
  }
  function prints(line,n,col){
    const review=s.mode==='paused'||s.mode==='failed'||s.mode==='review';
    const start=review?1:Math.max(1,n-125);
    for(let i=start;i<=Math.min(n,line.length-1);i++){
      const p=line[i],j=Math.floor(p.pace/.315);
      if(Math.floor(line[i-1].pace/.315)===j)continue;
      c.save();c.globalAlpha=review?.77:.79*(1-(n-i)/126);
      const side=j%2?.103:-.103;
      const x=p.x-sin(p.dir)*side,y=p.y+cos(p.dir)*side;
      const [u,v,k]=point(x,y,.041),[a,b]=point(x+cos(p.dir)*.117,y+sin(p.dir)*.117,.041);
      lineMark(u,v,a,b,col,k*.061);c.restore();
    }
  }
  function lineMark(x,y,a,b,col,r){
    line(x,y,a,b,col,r);oval(c,a,b,r*.64,r*.54,col);
  }
  function courier(p,ghost,leave){
    const z=p.pad<0?.035:.105;
    const board=s.mode==='won'&&ghost<0?smooth(clamp(after*3,0,1)):0;
    const [u,v,k]=point(p.x+leave+.46*board,p.y+.43*leave+.15*board,z);
    // Keep heading and heel strike on the recorded clock, including the last turn at a stop.
    const facing=atan2(sign*cos(p.facing)*sin(angle)+sin(p.facing)*cos(angle),sign*cos(p.facing)*cos(angle)-sin(p.facing)*sin(angle));
    const dx=cos(facing),dy=sin(facing),turn=dx<0?-1:1,g=ghost>=0;
    const heldFrames=g?Math.max(0,s.frame-s.echoes[ghost].length+1):0;
    const rest=smooth(clamp(p.rest+heldFrames/16+board,0,1));
    const yaw=mix(atan2(abs(dx),dy<0?dy*.62:dy),abs(dx)*.24,rest);
    const side=sin(yaw),front=cos(yaw),back=Math.max(0,-front),toward=Math.max(0,front);
    const walking=reduced?0:p.walk*(1-rest),cycle=p.pace/.63*tau;
    const sway=sin(cycle)*walking,lift=cos(cycle)*walking;
    const hop=abs(sway)*3.1,breath=reduced?0:sin(clock*3.2+p.pace)*.82;
    const ink=g?mint:'#3e2833',k0=k/(small?60:72);
    if(!g){
      const on=p.pad!==-1;
      glow(u+k*.14,v+k*.071,k*.63,k*.245,'#04072299');
      c.save();c.translate(u,v);c.rotate(.32+turn*side*.17+walking*.075);
      oval(c,k*(.17+.035*lift),0,k*(.38+.10*side+.055*abs(sway)),k*(.125-.038*side-.012*hop),on?'#2a626655':'#0a0c2288');c.restore();
      for(const foot of [-1,1]){
        const fx=foot*turn*(6.65*front+side*sway*8.7)*k0;
        const fy=foot*(-side*1.9+front*sway*4.2)*k0;
        oval(c,u+fx,v+fy,k0*(6.5-2*Math.max(0,lift*foot)),k0*2.9,'#17132699');
      }
      if(on)glow(u,v-k*.29,k*.55,k*.58,'#87ffe256');
    }
    glow(u,v,k*.53,k*.169,g?'#8bfcff69':'#050717d6');
    oval(c,u,v+.028*k,k*.282,k*.096,g?'#24506457':'#090b1f89');
    const scene=c;
    if(g){
      const canvas=ghostCanvas||(ghostCanvas=surface(224,226));
      c=canvas.getContext('2d');c.setTransform(2,0,0,2,112,194);
      c.clearRect(-56,-97,112,113);c.lineJoin=c.lineCap='round';
    }
    c.save();
    if(!g){c.translate(u,v);c.scale(k0,k0);}
    c.scale(turn,1);
    const rim=p.pad!==-1?'#96fbea':'#b298a4';
    const shadow=g?'#133e5b':'#472c36';
    // The foreshortened tail swings behind the hips, opposite the planted boot.
    c.save();c.translate(-8*side,-16);c.rotate(-.05+sway*.17-toward*.19);
    c.scale(.34+.57*side+.53*rest,.75+.33*side);
    c.beginPath();c.moveTo(6,1);c.bezierCurveTo(-16,-1,-20,13,-30,3);
    c.bezierCurveTo(-37,-6,-39,14,-23,14);c.bezierCurveTo(-8,14,4,8,6,1);
    c.fillStyle=ramp(c,0,14,['#d08145','#945339','#462634']);c.fill();
    c.strokeStyle=ink;c.lineWidth=1.35;c.stroke();
    c.beginPath();c.moveTo(-32,8);c.quadraticCurveTo(-26,18,-9,10);
    c.lineWidth=.85;c.strokeStyle=rim;c.stroke();c.restore();
    for(const a of [-1,1]){
      const x=a*(6.65*front+side*sway*8.7),y=-4-a*side*1.9+a*front*sway*4.2-Math.max(0,lift*a)*6.9;
      line(a*5*front,-15,x,y,'#2d273b',7.9);
      line(a*5*front,-14,x,y,'#6c4243',5.4);
      oval(c,x+2*side,y,5.7+side,4.13,shine(x,y,6,['#bf754a','#704030','#3e2431']),ink,1.08);
      line(x+side*2-3.1,y+2.8,x+side*2+3.1,y+2.8,rim,1);
    }
    c.translate(.68+walking*side*2.15,-hop+breath);
    c.rotate(walking*side*.101+sway*.018);
    function bag(){
      const w=10.6+10.5*abs(front),x=-14.4*side-w*.5,y=-32.7;
      box(c,x,y,w,21,5,ramp(c,y,21,['#f2b370','#ab5f41','#653137']),shadow,1.2);
      box(c,x+.55,y+.3,w-1.1,10.3,4,ramp(c,y,11,['#f0a864','#ac5d38']),'#ffd98b',.9);
      box(c,x+w*.52-1.94,y+7.82,3.88,6,1.7,'#ffd075',shadow,.7);
      line(x+1.5,y+18.2,x+w-2,y+18.2,'#ffb87277',1.25);
    }
    function arm(a){
      const x=a*(12*front+1.5-side*sway*9.4),y=-19-a*side*.4-a*front*sway*4.52-abs(sway)*1.3;
      const ax=a*11*front,ay=-29.6;
      line(ax,ay,x,y,ink,10.1);
      line(ax,ay,x,y,ramp(c,ay-3,15,['#ffe3a2','#f59d2b','#bf5e2c']),8.3);
      oval(c,x,y,4.52,5.15,shine(x,y,5.1,['#ea9a52','#a55a32','#69383a']),ink,1.02);
      line(x-1.4,y-2,x+.62,y-2.6,'#ffe9b564',1.3);
    }
    arm(1);
    if(front>=0)bag();
    oval(c,0,-23,14.2-side,16.3,shine(-1.6,-23,16,['#ffedab','#ffb235','#bd552c']),ink,1.28);
    if(toward>.04){
      oval(c,side*7,-26,9*toward,12,'#ffdc7f');
      line(-7*front,-32,9*front,-14,'#754035',3.3);
      oval(c,5*front,-20,2.2,2.2,'#ffea9b');
    }
    if(front<0)bag();
    arm(-1);
    path(c,[-8,-34,-23,-35+sway*3,-18,-31,-24,-27+sway*3,-9,-28],ink,1,'#d94c43');
    oval(c,0,-34,16,6.7,ramp(c,-39,12,['#ffad78','#ed6544','#b9363f']),ink,1.24);
    c.translate(1+side,-breath*.6-hop*.16);
    oval(c,0,-48,19.65,16.7,shine(-2,-50,21,['#ffc781','#bd7346','#673338']),ink,1.22);
    c.beginPath();c.ellipse(0,-48,18.86,16,0,.24,2.38);c.strokeStyle=rim;c.lineWidth=.97;c.stroke();
    for(const a of [-1,1]){
      const ear=yaw+a*1.44,x=sin(ear)*17.85,y=-51.4+cos(ear)*1.8;
      if(cos(ear)<-.43)continue;
      oval(c,x,y,5.7,6.12,shine(x,y,6,['#efa66f','#ab5a39','#713039']),ink,1.1);
      oval(c,x+.32,y,2.86,3.35,'#62302f');
      oval(c,x,y-1.07,2.05,1.45,'#e69373');
    }
    // Project the eyes around the round head. The far eye disappears before the near cheek.
    const show=smooth(clamp((front+.79)/.63,0,1));
    if(show>0){
      const fx=side*16.1,fy=-42.1-back*4.3;
      c.save();c.globalAlpha=show;
      oval(c,fx,fy,(7.7+6.6*toward)*show,8.35-back*3.8,shine(fx-1,fy,12,['#fff3c9','#ffd89d','#ce925f']));
      for(const a of [-1,1]){
        const theta=yaw+a*.55,visible=clamp((cos(theta)+.075)*2.1,0,1);
        if(!visible)continue;
        const x=sin(theta)*16.2,y=-48.84-back*2.6;
        c.save();c.globalAlpha*=visible;
        const blink=!reduced&&rest>.94&&sin(clock*1.93+p.pace*2)>.996;
        oval(c,x,y,2.75*visible,blink?.65:3.72,'#2b1c2a');
        if(!blink)oval(c,x-.55,y-1.21,.97,1.15,'#fff8df');
        oval(c,x+a*1.25,y+5.52,2.5,1.5,'#eb996e');
        const whisker=sin(yaw+a*.79)*16.6;
        line(whisker,fy,whisker+a*8,fy-1.2,'#ffe0b4',.9);
        line(whisker,fy+2,whisker+a*7.8,fy+3.4,'#ffe0b4',.9);
        c.restore();
      }
      const nx=fx+side*5.96;
      oval(c,nx,fy-.92,4.02-side*.67,2.87,'#44262c');
      oval(c,nx-.56,fy-1.89,1.5,.7,'#e4ad85');
      path(c,[nx-3,fy+2.8,nx-1.2,fy+3.13,nx+1,fy+2.47],'#6e3a32',1.13);
      c.restore();
    }
    // The brim casts a shadow over the face. The enamel pin follows the hat's rotation.
    c.translate(0,-58);c.rotate(-.036+sway*.052+side*walking*.077);
    oval(c,0,2.44,22.9,6.66,'#562d3375');
    oval(c,0,0,24,7.85,ramp(c,-6,15,['#ffe498','#ffbc47','#e16f29']),ink,1.32);
    c.beginPath();c.ellipse(0,0,23.1,7.4,0,.1,3.05);c.strokeStyle='#ffdf86';c.lineWidth=1.21;c.stroke();
    oval(c,0,-5,16.7,11.44,shine(-2,-6,15.2,['#fff7c0','#ffc554','#df6721']),'#974329',1);
    oval(c,-.8,-16.2,3.87,2.36,'#ffe69c','#b96a31',.85);
    path(c,[-15,-4,-7,-2.14,2,-2.02,10,-3,15,-5],'#ad4c33',3.6);
    if(front>-.52){
      const px=sin(yaw+.17)*13.2,sz=clamp(front+1,.12,1);
      oval(c,px,-4.8,4.35*sz,4.15,'#fff3c5','#cf722e',1.2);
      line(px-1.7*sz,-4.4,px+1.7*sz,-5.7,'#4e8d92',1.62);
    }
    line(-12,-9,-6,-13,'#fff0b49a',2.4);
    c.restore();
    if(g){
      c.save();c.globalCompositeOperation='source-atop';c.fillStyle=(ghost?'#aabaff':'#74f6ec')+'b6';c.fillRect(-56,-97,112,113);c.restore();
      c=scene;c.save();c.globalAlpha=.61;c.drawImage(ghostCanvas,u-56*k0,v-97*k0,112*k0,113*k0);c.restore();
    }
  }
  function echoTags(){
    s.ghosts.forEach((p,i)=>{
      const [x,y,k]=point(p.x,p.y,p.pad<0?.035:.105),unit=k/(small?60:72);
      const gap=Math.min(hypot(p.x-s.player.x,p.y-s.player.y),
        ...s.ghosts.map((q,j)=>i===j?Infinity:hypot(p.x-q.x,p.y-q.y)));
      const side=i===0?-1:1,offset=22+13*smooth(clamp((1.1-gap)/.7,0,1));
      const u=x+side*offset*unit,v=y-75*unit,r=small?8.7:10.4,col=i?lilac:mint;
      if(offset>23){
        line(x+side*13*unit,y-59*unit,u,v,'#182742',3);
        line(x+side*13*unit,y-59*unit,u,v,col,1.25);
      }
      glow(u,v,r*2,r*2,col+'38');
      oval(c,u,v,r,r,'#172a43',col,1.5);
      label(c,''+(i+1),u,v+.4,small?11:13,col,800,'center');
    });
  }
  function surface(width,height){
    if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(width,height);
    if(typeof document==='undefined')return new c.canvas.constructor(width,height);
    const el=document.createElement('canvas');el.width=width;el.height=height;return el;
  }
  function draw(ctx){
    c=ctx;c.save();c.lineJoin=c.lineCap='round';
    const scale=clamp(c.canvas.width/w,1,2.5);
    if(!background||background.width!==Math.round(w*scale)){
      art.clear();
      background=surface(Math.round(w*scale),Math.round(h*scale));
      c=background.getContext('2d');c.scale(scale,scale);c.lineJoin=c.lineCap='round';
      night();c=ctx;
    }
    c.drawImage(background,0,0,w,h);
    const leave=s.mode==='won'?smooth(clamp(after*.76,0,1))*(small?.29:.82):0;
    // Broken reflections run down the channel. Shallow movement stays behind the deck.
    for(let i=0;i<32;i++){
      const d=(i/31-.5)*5.8;
      const x=3.12+cos(i*13.7)*.67+sin(clock*1.6+i)*.047;
      const [u,v,k]=point(x,stage.pier+d,-.76);
      const bright=s.open&&d<1.6;
      line(u,v,u+(.03+.14*abs(sin(i+clock)))*k,v,bright?'#8af5ee5a':'#aeafff35',1.13);
      if(i%4===0)line(u+k*.14,v+4,u+k*.31,v+4,bright?'#9dfce839':'#c6daff25',1.05);
    }
    ferry(leave);bridge();
    stage.pads.forEach(([x,y],i)=>float(x,y,i));
    s.echoes.forEach((take,i)=>prints(take,s.frame,i?lilac:mint));prints(s.trace,s.frame,amber);
    if(route.length){
      const [x,y]=route[route.length-1];
      if(x<edge)disc(x,y,.032,.159+.039*sin(clock*8),null,amber,2.6);
    }
    const ring=s.level===2?crossing():null;
    const actors=s.ghosts.map((p,i)=>({depth:point(p.x,p.y)[1],paint:()=>courier(p,i,0)}));
    actors.push({depth:point(s.player.x,s.player.y)[1]+.01,paint:()=>{if(ring)footMark(ring,true);courier(s.player,-1,leave);}});
    if(s.level===2)actors.push({depth:point(...s.patrol.slice(0,2))[1],paint:inspectionBoat});
    actors.sort((a,b)=>a.depth-b.depth).forEach(item=>item.paint());
    if(ring)footMark(ring,false);
    padLabels();
    if(wash>0){
      const [x,y,k]=point(...stage.start);c.save();c.globalAlpha=wash*.65;
      c.fillStyle='#87fff63b';c.fillRect(0,0,w,h);
      glow(x,y,w*.72,h*.75,'#7cf4fa7a');oval(c,x,y,k*(1+4*(1-wash)),k*tilt*(1+4*(1-wash)),null,mint,k*.019);c.restore();
    }
    echoTags();hud();c.restore();
  }
  function timeStrip(){
    const [x,y,width,height]=timeBar();
    const options=s.safeStarts;
    const row=height/(1+maxEcho()+(options?1:0)),unit=width/limit;
    const axis=y-(small?12:13),u=x+s.frame*unit;
    const cursor=s.lastHit||s.mode==='paused'||s.mode==='review'||s.mode==='failed';
    const old=s.lastHit?x+s.lastHit.frame*unit:-500;
    const half=small?36:43;
    const oldTag=clamp(old,x+half,x+width-half);
    let at=clamp(u,x+half,x+width-half);
    if(s.lastHit&&abs(oldTag-at)<2*half+6){
      const offset=2*half+6;
      at=oldTag+offset<x+width-half&&u>old?oldTag+offset:oldTag-offset;
      if(at<x+half)at=oldTag+offset;
    }
    label(c,'踩住时段',small?17:44,axis,small?12:15,'#a5acc8',600);
    for(let i=0;i<=10;i++){
      const tick=x+i*width/10;
      line(tick,y+4,tick,y+height-2,'#7983b12b',1.25);
      if(i%2||cursor&&abs(tick-at)<half+14||s.lastHit&&abs(tick-oldTag)<half+14)continue;
      label(c,i+(i===10?' s':''),tick,axis,small?12:14,'#939bbe',600,'center');
    }
    for(let i=0;i<=maxEcho();i++){
      const live=i===maxEcho(),line0=live?s.trace:s.echoes[i];
      const v=y+row*(i+.5),color=live?amber:i?lilac:mint;
      label(c,live?'本人':'回声 '+(i+1),small?17:44,v+.5,small?13:15,line0?color:'#626887',650);
      box(c,x,v-3.5,width,7,3.5,'#2c3352');
      if(!line0)continue;
      const end=live?line0.length-1:limit;
      if(end>0)box(c,x,v-3.5,end*unit,7,3.5,color+'45');
      // Highlight occupied intervals, including a held final pose for a short recording.
      let first=0;
      for(let j=1;j<=end+1;j++){
        const pad=sample(line0,first).pad;
        if(j<=end&&sample(line0,j).pad===pad)continue;
        if(pad!==-1){
          const a=x+first*unit,span=(j-first)*unit,h=options?12.6:16;
          box(c,a,v-h/2,span,h,4,color);
          if(span>17)label(c,'ABC'[pad],a+9,v+.6,options?10.6:11.8,'#202740',850,'center');
        }
        first=j;
      }
    }
    const green='#78ffab';
    if(options){
      const cy=y+height-row*.5;
      label(c,'可出发',small?17:44,cy,small?13:15,green,690);
      box(c,x,cy-4,width,8,4,'#293249');
      for(let n=0;n<options.length;n++){
        if(!options[n])continue;
        const start=n;
        while(options[n])n++;
        const a=x+start*unit,d=(n-start)*unit;
        box(c,a,cy-5.3,d,10.6,4,green);
        if(d>22)path(c,[a+5,cy,a+8,cy+2.6,a+13,cy-2.6],'#174d3d',1.55);
      }
    }
    if(s.lastHit){
      line(old,y,old,y+height-1,'#481432',4);
      line(old,y,old,y+height-1,rose,2.2);
      path(c,[old-5,y+height,old+5,y+height,old,y+height-6],null,0,rose);
      box(c,oldTag-half,axis-9.8,half*2,19.6,6,'#521e39',rose);
      label(c,(s.mode==='failed'?'撞艇 ':'上次 ')+elapsed(s.lastHit.frame)+'s',oldTag,axis+.5,small?12:13,'#ffe9ee',700,'center');
    }
    if(cursor){
      const active=options?.[s.frame]?green:pearl;
      if(abs(at-u)>5)line(at,axis+8,u,y+1,active,1.3);
      box(c,at-half,axis-9.8,half*2,19.6,6,active);
      label(c,'已走 '+elapsed(s.frame)+'s',at,axis+.5,small?12:13,'#172234',720,'center');
    }
    line(u,y+1,u,y+height-1,'#11183196',3.3);
    line(u,y+1,u,y+height-1,'#ffffff',1.6);
    path(c,[u-4.5,y,u+4.5,y,u,y+5.5],null,0,pearl);
    oval(c,u,y+height-2,3.3,3.3,pearl);
  }
  function hud(){
    const left=small?20:44,top=small?39:52;
    const m=small?.78:1;
    let accent=s.mode==='failed'?rose:s.mode==='won'||s.open?mint:s.mode==='paused'?amber:pearl;
    if(s.mode==='paused'&&s.safeStarts)accent=s.safeStarts[s.frame]?'#78ffab':amber;
    const playing=s.mode==='run'||s.mode==='review';
    const onTime=s.frame<=420||s.mode==='won',ring=onTime?mint:rose;
    c.save();c.translate(left+17*m,top);c.scale(m,m);
    glow(0,0,45,43,'#64f4d831');
    path(c,[-19,-1,-1,-15,2,-1,-3,6],null,0,mint);
    path(c,[3,-17,17,-2,5,-2],null,0,lilac);
    path(c,[-18,4,0,10,19,1,13,12,1,17,-11,13],null,0,'#e1fffc');
    c.restore();
    label(c,'回声渡站',left+47*m,top+1,small?21:30,pearl,780);
    if(!small){
      label(c,stage.name,204,104,19,pearl,700);
      if(s.best[s.level])label(c,'最快 '+(s.best[s.level]/60).toFixed(2)+' s',282,104,14,amber,600);
    }
    const cx=small?211:582,cy=small?47:60,r=small?28:36;
    glow(cx,cy,r*1.98,r*1.98,ring+(onTime?'19':'37'));
    oval(c,cx,cy,r,r,'#101528','#343959',small?4:5);
    c.beginPath();c.arc(cx,cy,r,-PI/2,-PI/2+tau*(1-s.frame/limit));
    c.strokeStyle=ring;c.lineWidth=small?4:5;c.stroke();
    label(c,(Math.ceil((limit-s.frame)/6)/10).toFixed(1),cx,cy+1,small?18.4:23.5,onTime?pearl:ring,800,'center');
    const status=({ready:'迈步计时',paused:'已暂停',failed:'未登船',review:'回看中',won:'已登船',run:s.echoes.length?'回声同行':'记录脚步'})[s.mode];
    if(!small){
      label(c,'第 '+(s.echoes.length+1)+' 轮',636,46,16,'#a5acc7',600);
      label(c,status,636,73,21,accent,730);
    }else{
      label(c,stage.name+'   ·   '+status,161,88,14,accent,650);
    }
    const ex=small?267:w-287,ey=small?30:42;
    label(c,'回声  '+s.echoes.length+' / '+maxEcho(),ex,ey,small?15:18,pearl,700);
    for(let i=0;i<maxEcho();i++){
      const x=ex+(small?10:112)+i*26,y=ey+(small?26:0),lit=!!s.echoes[i],col=i?lilac:mint;
      if(lit)glow(x,y,21,21,col+'52');
      oval(c,x,y,9.3,9.3,lit?col:'#252a49',lit?col:'#555e85',1.35);
      label(c,''+(i+1),x,y+.4,12,lit?'#20283e':'#8a92b1',750,'center');
    }
    const fx=small?335:ex,fy=small?88:ey+37;
    label(c,'浮筒  '+s.count+' / '+stage.pads.length,fx,fy,small?14:16,s.count?mint:'#a8afca',620);
    if(!small){
      stage.pads.forEach((v,i)=>{
        const x=ex+104+i*23;box(c,x,fy-3.1,18,6.2,3,s.active[i]?mint:'#444c74');
      });
    }
    const msg=task(),size=small?15.6:20;
    c.font='650 '+size+'px '+uiFont;
    const width=Math.min(w-30,c.measureText(msg).width+(small?26:43)),ty=small?118:142;
    if(!small||s.mode==='failed'||s.mode==='won')box(c,(w-width)/2,ty-(small?12:21),width,small?24:42,small?14:20,'#0e1229b8',accent+'23',1.35);
    label(c,msg,w*.5,ty+.5,size,accent,650,'center');
    if(small){c.fillStyle=ramp(c,568,42,['#0b0f2400','#0b0f24ab','#0b0f24']);c.fillRect(0,568,w,42);}
    timeStrip();
    for(const b of buttons()){
      const {x,y,width,height,id,slot,enabled}=b;
      const hover=hovered===id&&enabled,active=press?.id===id&&press.slot===slot,center=x+width/2;
      if(typeof id==='number'){
        const cy=y+height/2,here=id===s.level;
        if(id!==levels.length-1)line(center+16,cy,center+(small?29:34),cy,enabled?'#7688b3':'#3e4263',1.4);
        oval(c,center,cy,small?15.5:17,small?15.5:17,here?mint:hover?'#384062':'#1c203c',here?mint:s.best[id]?'#72c9bf':'#434967',1.2);
        label(c,'0'+(id+1),center,cy+.6,small?13:14,here?'#182239':enabled?pearl:'#737c9f',700,'center');
      }else if(slot===undefined){
        const by=y+height/2;
        oval(c,center,by,21,21,hover?'#394261':'#1b213b','#404968',1.3);
        if(playing){
          for(let d of [-1,1])box(c,center+d*4.5-2,by-7,4,14,1.3,pearl);
        }else path(c,[center-5,by-8,center+8,by,center-5,by+8],null,0,pearl);
      }else{
        const primary=slot===2&&enabled,cy=y+height*.5+(active?1:0);
        if(id==='wait'){
          const charge=s.player.locked||!s.level?s.player.right/18:s.player.charge/30;
          box(c,x,y,width,height,small?16:15,'#1c2744','#546987',1.4);
          if(charge>0)box(c,x+9,y+height-8,(width-18)*charge,3,1.5,mint);
          label(c,b.text,center,cy,small?16:18,'#c4d5e7',640,'center');
          continue;
        }
        const col=primary?'#12293a':enabled?'#e1e6f4':'#757d9f';
        const fill=primary?hover?'#c2fffa':ramp(c,y,height,['#abf9ee','#7be3d7']):hover?'#2c3457':enabled?'#1a203a':'#13182e';
        if(primary)glow(center,cy,width*.9,height,'#5ee9e521');
        box(c,x,y+(active?2:0),width,height-(active?2:0),small?16:15,fill,primary?'#c2fff5':enabled?'#3d4768':'#272f50',1.3);
        label(c,b.text,center-(small||!b.key?0:20),cy+.5,small?(primary?17:15):18.5,col,primary?760:640,'center');
        if(!small&&b.key){
          box(c,x+width-49,cy-13,29,26,6,primary?'#4bafab4d':'#7b84a120',primary?'#318f8f57':'#7c85a63f',1.05);
          label(c,b.key,x+width-34.5,cy+1,15,col,740,'center');
        }
      }
    }
    let tip=s.mode==='failed'||s.mode==='review'||s.mode==='paused'?'拖动时间条选择接手时刻':s.mode==='won'?'本轮用时 '+(s.frame/60).toFixed(2)+' 秒':s.echoes.length<maxEcho()?'提前留影，回声会停在最后一步':'重录只撤掉最近一条回声';
    if(s.safeStarts){
      tip=(s.lastHit.depart===null?'上次':'上次 '+elapsed(s.lastHit.depart)+' 秒出发，')+elapsed(s.lastHit.frame)+' 秒撞艇';
    }
    if(small){
      label(c,tip,w/2,679,14,'#b4bdd7',550,'center');
      label(c,'点地面或拖动行走  ·  绿灯亮后登船',w/2,793,13,'#919bbb',520,'center');
    }else{
      label(c,'点地面或 WASD 行走    ·    Shift 加速    ·    空格暂停',44,695,14,'#a5aecb',550);
      label(c,tip,w-46,697,14,'#a9b5d2',550,'right');
    }
  }
  load(0);
  return {get w(){return w;},get h(){return h;},state:s,resize,draw,describe,down,move,up,blur,key,release,hover,tick,replay,point,buttons};
}
