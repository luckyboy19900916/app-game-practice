// 双港调度 · Two coastal railways share a pair of single-track crossings.
// The timetable, block signals, articulated trains and map all use the same path distances.
function isles(store,reduced=false){
  const red='#ce3340',blue='#215cb4',ink='#17354a',ivory='#fff9df',colors=[red,blue],
    light=['#ff704c','#4bb4f3'],shade=['#812336','#183b7c'],companies=['红隼','蓝鲸'],
    ports=['松岬','白沙'],routes=['直桥','灯塔线'];
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const lerp=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
  const gauge=Math.sqrt(1.6);
  function track(nodes,round,railway=false){
    const pts=[nodes[0]],lengths=[0],meters=[0];
    function put(p){
      const last=pts.length-1,d=dist(p,pts[last]);
      if(d>.001){
        if(railway)meters.push(meters[last]+Math.hypot(p[0]-pts[last][0],2*(p[1]-pts[last][1]))/gauge);
        pts.push(p);lengths.push(lengths[last]+d);
      }
    }
    for(let i=1;i<nodes.length-1;i++){
      const a=nodes[i-1],b=nodes[i],c=nodes[i+1];
      // One long tangent through a turnout avoids two sudden changes of direction on the frog.
      if(railway&&dist(b,c)<48){
        const d=nodes[i+2];
        const u=lerp(b,a,Math.min(.5,43/dist(a,b))),v=lerp(c,d,Math.min(.5,43/dist(c,d)));
        put(u);
        for(let j=1;j<=24;j++){
          const t=j/24,p=lerp(b,c,t);
          put(lerp(lerp(lerp(u,b,t),p,t),lerp(p,lerp(c,v,t),t),t));
        }
        i++;continue;
      }
      const r=Math.min(railway&&b[0]===640?59:round,.49*dist(a,b),.49*dist(b,c));
      const u=lerp(b,a,r/dist(a,b)),v=lerp(b,c,r/dist(b,c));
      put(u);
      for(let j=1;j<=10;j++){
        const t=j/10;
        put(lerp(lerp(u,b,t),lerp(b,v,t),t));
      }
    }
    put(nodes[nodes.length-1]);
    function segment(steps,d){
      let lo=0,hi=pts.length-1;
      while(hi-lo>1){
        const m=(lo+hi)>>1;
        if(steps[m]<d)lo=m;else hi=m;
      }
      return lo;
    }
    return {pts,length:lengths[lengths.length-1],at(d,offset=0){
      const a=segment(lengths,d),u=(d-lengths[a])/(lengths[a+1]-lengths[a]);
      if(!offset)return lerp(pts[a],pts[a+1],u);
      // The scheduler uses map distance. Wheelsets use physical rail length before projection.
      const m=mix(meters[a],meters[a+1],u)-offset,b=segment(meters,m);
      return lerp(pts[b],pts[b+1],(m-meters[b])/(meters[b+1]-meters[b]));
    }};
  }
  const spans=[[[448,352],[832,352]],[[448,352],[520,316],[520,246],[640,186],[760,246],[760,316],[832,352]]];
  const lines=[0,1].map(i=>spans.map(span=>track([[194,244+i*216],[410,352],...span,[870,352],[1086,244+i*216]],34,true)));
  const spacing=43,tail=2*spacing,stop=163;
  // The straight span clears the shared turnout beyond x=540. The north curve
  // clears it above y=310. Both ends are mirrored. Measure the front and rear
  // separately because a full consist occupies more map distance on the straight.
  const turnout=lines.map(pair=>pair.map((line,via)=>{
    const inside=([x,y])=>via?y>310:x<540;
    let front=stop;
    while(inside(line.at(front)))front++;
    let rear=front;
    while(inside(line.at(rear,tail)))rear++;
    return {front,rear};
  }));
  let small=false,w=1280,h=720,viewX,viewY,base,zoom,land,scenery,t=0,press,hot=null,focus=-1;
  // Rotate the survey about its vertical axis on phones. Roofs, signals and text stay upright.
  function project([x,y]){return small?[640-2*(y-352),352+(x-640)*.5]:[x,y];}
  const camera={x:640,y:352};
  function resize(width){
    const narrow=width<660;
    if(narrow!==small||!zoom){
      small=narrow;w=small?430:1280;h=small?774:720;
      viewX=w/2;viewY=small?332:352;base=small?.55:1;
      land=null;press=null;resetView();
    }
  }
  function resetView(){
    zoom=base;camera.x=small?650:640;camera.y=352;focus=-1;arrival=-1;motion=null;
  }
  function boundCamera(){
    const dx=Math.max(0,840-w*.5/zoom),dy=Math.max(0,(small?840:474)-(small?442:368)/zoom);
    camera.x=clamp(camera.x,640-dx,640+dx);camera.y=clamp(camera.y,352-dy,352+dy);
  }
  function screen(p){
    const [x,y]=project(p);
    return [viewX+(x-camera.x)*zoom,viewY+(y-camera.y)*zoom];
  }

  // Survey heights are measured above the sea. One square projects to a 2:1 diamond.
  function coast(x,y){
    const l=480-x+48*Math.cos(y*.018+.5)+24*Math.sin(y*.038)
      -86*Math.exp(-((y-130)**2)/4700)+65*Math.exp(-((y-550)**2)/8100);
    const r=x-782-60*Math.sin(y*.024+1)+30*Math.cos(.045*y)-88*Math.exp(-((y-600)**2)/5600);
    return Math.max(l,r,93-Math.abs(x-634)-Math.abs(y-179)*1.61,
      47-Math.abs(x-634)*.85-Math.abs(y-1)*2,66-Math.abs(x-693)-Math.abs(y-601)*1.66,
      102-Math.abs(x-525)-Math.abs(y-786)*1.9);
  }
  function block(c,x,y,u,v,z,[top,a,b],d=1){
    const m=(u+v)*.5,n=(u-v)*.5,p=x-d*m,q=x+d*m,k=x+d*n;
    path(c,[p,y-n/2,k,y+m/2,k,y+m/2-z,p,y-n/2-z],null,1,a);
    path(c,[k,y+m/2,q,y+n/2,q,y+n/2-z,k,y+m/2-z],null,1,b);
    path(c,[p,y-n/2-z,x-d*n,y-m/2-z,q,y+n/2-z,k,y+m/2-z],null,1,top);
    path(c,[p,y-n/2-z,k,y+m/2-z,q,y+n/2-z],'#fff7',.65);
  }
  function cylinder(c,x,y,r,z,tint,top){
    oval(c,x,y,r,r*.49,tint);
    const g=c.createLinearGradient(x-r,y,x+r,y);
    g.addColorStop(0,'#fffa');g.addColorStop(.31,'#fff2');g.addColorStop(.67,'#23334822');g.addColorStop(1,'#0e243e7f');
    c.save();c.beginPath();c.rect(x-r,y-z,r*2,z);c.ellipse(x,y,r,r*.49,0,0,tau);
    c.clip();c.fillStyle=tint;c.fillRect(x-r,y-z,r*2,z+r);c.fillStyle=g;c.fillRect(x-r,y-z,r*2,z+r);c.restore();
    oval(c,x,y-z,r,r*.49,top);
  }
  function cast(c,x,y,u,v,z){
    const r=(u+v)/2,n=(u-v)/4,k=z*.66,h=z*.23;
    path(c,[x-r,y-n,x+n*2,y+r*.5,x+k+n*2,y+r*.5+h,x+r+k,y+h+n,x+k-2*n,y+h-r*.5,x-2*n,y-r*.5],null,1,'#1b443e49');
    oval(c,x,y+1,r*.97,r*.45,'#2c34342b');
  }
  function house(c,x,y,u,v,z,d,roof,floors){
    const tile=[
      ['#f08349','#d95230','#9f382a'],['#ed5f4b','#c83f39','#873338'],['#629ba4','#3e7586','#305363'],
      ['#7a8ea1','#50657e','#35455c'],['#c8935d','#ac6246','#824435'],['#e3cfaf','#c09c77','#816956']
    ][roof];
    const m=(u+v)*.5,n=(u-v)*.5,k=x+n*d,p=x-m*d,q=x+m*d;
    cast(c,x,y,u,v,z+10);
    block(c,x,y,u,v,z,['#ead4ad',d>0?'#fff5cd':'#ceb695',d>0?'#c5b194':'#fff4db'],d);
    path(c,[p,y-n/2-2,k,y+m/2-2,q,y+n/2-2],'#92735a',2.2);
    for(let j=0;j<floors;j++){
      const high=z/floors;
      for(const side of [-1,1]){
        const len=side<0?u:v,qty=Math.max(1,Math.floor(len/7)),wd=len/qty*.57;
        for(let i=0;i<qty;i++){
          const a=(i+.5)*len/qty,dx=k+side*d*a,dy=y+m/2-a*.5-high*j;
          const door=i===0&&j===0&&side===-1&&u>16;
          const ty=dy-high*.78,by=dy-(door?0:high*.36),ox=wd*.5*side*d,oy=wd*.25;
          path(c,[dx-ox,ty+oy,dx+ox,ty-oy,dx+ox,by-oy,dx-ox,by+oy],null,1,door?'#76442e':side*d<0?'#526e7c':'#3e5366');
          if(!door)path(c,[dx-ox,by+oy,dx+ox,by-oy],'#fff4d8',1.25);
          if(!door&&wd>3)path(c,[dx,ty+.4,dx,by-1],'#9fbcc1',.7);
        }
      }
      if(j)path(c,[p,y-n/2-j*high,k,y+m/2-j*high,q,y+n/2-j*high],'#a99781',1.25);
    }
    block(c,x,y-z,u+2,v+2,1.9,[tile[0],tile[2],tile[2]],d);
    if(floors>(roof===2?3:2)){
      block(c,x,y-z-2,u-2,v-2,1.3,['#e2dac6','#a5968a','#948677'],d);
      if(roof===3){
        cylinder(c,x+2,y-z-3,4.7,6.2,'#9b7360','#e6ceaa');
        oval(c,x+2,y-z-4,4.9,2.4,null,'#4e4e53',1.2);
      }else{
        block(c,x+u*.16,y-z-4,9,7,3.8,['#eee8d8','#a6a6a2','#858a8d'],d);
        if(roof===5)path(c,[x-5,y-z-4,x-5,y-z-13,x-8,y-z-11,x-2,y-z-11],'#68655f',1);
      }
    }else{
      const a=u/2+2,b=v/2+1.5,h=v*.44,ry=y-z-2;
      const front=[x+a*d,ry+a*.5-h],back=[x-a*d,ry-a*.5-h];
      path(c,[x+(a-b)*d,ry+(a+b)*.5,...front,x+(a+b)*d,ry+(a-b)*.5],null,1,d>0?'#d7c6a9':'#f9dfbc');
      path(c,[x-(a+b)*d,ry-(a-b)*.5,...back,...front,x+(a-b)*d,ry+(a+b)*.5],null,1,d>0?tile[0]:tile[1]);
      for(let j=-a+3;j<a;j+=3.5)path(c,[x+j*d,ry+j*.5-h,x+(j-b)*d,ry+(j+b)*.5],tile[2]+'66',.68);
      path(c,[...back,...front],'#fff0c8',1.2);
      if(u>21)block(c,x-a*.51*d,ry-a*.25-h+2,3.4,4,5.6,['#8d5743','#ddad81','#b77b64']);
    }
  }
  function tree(c,x,y,s,type,tone){
    c.save();c.translate(x,y);c.scale(s,s);
    path(c,[-2,1,12,7,18,6,20,3,8,-2,0,-1],null,1,'#1652333b');
    oval(c,0,0,5.4,2.4,'#22443144');
    path(c,[0,0,0,-12],'#735539',2.3);
    if(type===0){
      for(let j=0;j<3;j++){
        const w=7.6-j*1.35,h=-4-j*5;
        path(c,[-w,h,0,h-14,w,h,0,h+2],null,1,['#186047','#21764d','#268651'][j]);
        path(c,[-w,h,0,h-14,-1,h+1.2],null,1,['#3b9852','#52a94d','#83bd52'][j]);
      }
    }else{
      const leaf=[['#2b8541','#50a643','#89c94f'],['#51933c','#86bb40','#b5dd58'],['#237c50','#439d57','#71bd5c'],['#bd642e','#e89136','#ffbd42']][tone];
      c.translate(0,-12);if(type===2)c.scale(.65,1.44);
      oval(c,1,-1,8.5,8.2,leaf[0]);oval(c,-3,-1,6.3,5.5,leaf[1]);oval(c,0,-5,7.8,6.5,leaf[1]);
      oval(c,-3,-6,5.3,4.6,leaf[2]);oval(c,1,-9,3.1,2.6,leaf[2]);
    }
    c.restore();
  }
  const target=3,price=60,reward=140,speed=153;
  const fresh=()=>({
    phase:'ready',builtBy:-1,time:0,winner:-1,round:0,restartBy:-1,decision:0,reply:'',
    trains:[0,1].map(i=>({side:i,via:0,d:0,phase:'dock',released:false,count:0,money:120,arrived:-10,waitFor:0}))
  });
  const s={game:fresh(),link:'solo',rejoining:false,me:0,preview:false,station:-1,note:'',aim:null,other:null};
  const own=()=>s.game.trains[s.me],solo=()=>s.link==='solo';
  const voting=()=>s.game.restartBy>=0;
  const rails=i=>lines[i][s.game.trains[i].via];
  const committed=q=>q.d>stop;
  const remaining=i=>rails(i).length+tail-s.game.trains[i].d;
  const occupies=i=>committed(s.game.trains[i])&&remaining(i)>stop;
  const holder=via=>s.game.trains.findIndex((car,i)=>car.via===via&&occupies(i));
  function trainPos(i,back=0){
    const q=s.game.trains[i],line=rails(i);
    let d=q.d;
    // Smooth only the guest's pose between two snapshots. Signals and payment remain authoritative.
    if(peer&&s.me&&!voting()&&q.phase==='run'&&s.game.phase==='running'){
      const limit=d<=stop&&busy(i,q.via)?stop:line.length+tail;
      d=Math.min(limit,d+speed*clamp((Date.now()-lastSeen)/1000,0,.066));
    }
    // Ease within each platform. The signal distances and the scheduled arrival stay exact.
    const end=line.length+tail,ramp=90;
    if(d<ramp)d*=1-(1-d/ramp)**2;
    else if(q.released&&d>stop&&d<stop+50)d-=(d-stop)*(1-(d-stop)/50)**2;
    else if(end-d<ramp)d=end-(end-d)*(1-(1-(end-d)/ramp)**2);
    return line.at(q.side?line.length-d:d,q.side?-back:back);
  }
  let noteTime=0,assemblyStart=-1;
  function announceBridge(i){
    assemblyStart=t;
    say(companies[i]+'架通灯塔线  −'+price);
  }
  function say(message){s.note=message;noteTime=2;}
  function busy(i,via){
    const a=s.game.trains[i],b=s.game.trains[1-i];
    if(!occupies(1-i))return false;
    if(b.via===via||a.side===b.side)return true;
    // At equal timetable speeds, compare the distance to clear our rear car
    // with the distance before the opposing engine reaches this same turnout.
    const clear=turnout[i][via].rear-stop;
    const inbound=remaining(1-i)-tail-turnout[1-i][b.via].front;
    return inbound<=clear;
  }
  function apply(i,action){
    const g=s.game,q=g.trains[i],local=i===s.me;
    // A request never doubles as consent. Keep the prior play/pause state intact
    // and scope replies to the decision that the other dispatcher actually saw.
    if(action==='request'){
      if(!voting()){
        g.restartBy=i;g.decision++;g.reply='';s.note='';
      }
      return;
    }
    if(voting()){
      if(action==='keep'){
        g.reply=solo()?'本局已保留':companies[i]+(i===g.restartBy?'已撤回重开申请':'已拒绝重开')+' · 本局已保留';
        g.restartBy=-1;g.decision++;say(g.reply);return;
      }
      if(action!=='accept'||!solo()&&i===g.restartBy)return;
    }else if(action==='accept'||action==='keep')return;
    if(action==='reset'&&solo()||action==='accept'){
      s.game=fresh();s.game.round=g.round+1;s.preview=false;s.station=-1;noteTime=0;s.note='';resetView();
      if(peer)say('双方已同意重开');
      return;
    }
    if(action==='pause'){
      if(g.phase==='paused')g.phase='running';
      else if(g.phase==='running')g.phase='paused';
      return;
    }
    if(g.phase==='over'||g.phase==='paused')return;
    if(action==='build'){
      if(g.builtBy<0){
        g.builtBy=i;q.money-=price;
        announceBridge(i);
      }else if(local)say('已接通，无需重复付费');
      if(!committed(q))q.via=1;
      return;
    }
    if(committed(q))return;
    if(action==='direct')q.via=0;
    if(action==='detour'&&g.builtBy>=0)q.via=1;
    if(action==='depart'&&(q.phase==='dock'||q.phase==='hold')){
      q.phase='run';g.phase='running';
    }
    if(action==='hold'&&(q.phase==='run'||q.phase==='wait'))q.phase='hold';
    if(action==='recall'&&q.phase!=='dock')q.phase=q.d>0?'back':'dock';
  }
  function advance(dt){
    const g=s.game;
    if(g.phase!=='running'||voting())return;
    g.time+=dt;
    const npc=g.trains[1];
    if(solo()&&npc.phase==='dock'&&g.time>=npc.waitFor){
      npc.via=g.builtBy!==-1&&busy(1,0)?1:0;
      npc.phase='run';
    }
    // When both reach the same signal on one tick, alternate the right of way by delivery.
    const first=(g.trains[0].count+1)%2;
    for(const i of [first,1-first]){
      const q=g.trains[i];
      if(q.phase==='back'){
        q.d=Math.max(0,q.d-speed*dt);
        if(!q.d){q.phase='dock';q.released=false;}
        continue;
      }
      if(q.phase!=='run'&&q.phase!=='wait')continue;
      if(!committed(q)&&q.d+speed*dt>=stop&&busy(i,q.via)){
        q.d=stop;q.released=true;q.phase='wait';continue;
      }
      q.phase='run';q.d+=speed*dt;
      if(q.d>=rails(i).length+tail){
        q.d=0;q.released=false;q.side=1-q.side;q.phase='dock';q.count++;q.money+=reward;q.arrived=g.time;
        q.waitFor=g.time+2.7;
        if(i===s.me){s.station=-1;s.preview=false;focus=-1;}
        if(q.count===target){
          g.winner=i;g.phase='over';break;
        }
      }
    }
  }

  // One live tab owns the clock and the ledger. The other only sends player intents.
  // Requesting a snapshot from the visible guest also advances a background host.
  let channel,uid,peer,joined,lastSeen,clock,sequence=0,accepted=0,interval,redraw,lastSend=0;
  function post(type,extra={}){
    channel?.postMessage({type,from:uid,to:peer,...extra});
  }
  function syncClock(){
    const now=Date.now();
    let delta=Math.min(.5,(now-clock)/1000);
    clock=now;
    while(delta>0){
      const step=Math.min(delta,1/60);
      advance(step);delta-=step;
    }
  }
  function snapshot(){post('state',{game:s.game,aim:s.aim});}
  function cancelRequest(){
    if(voting()){
      s.game.restartBy=-1;s.game.decision++;s.game.reply='';
    }
  }
  function leave(){
    cancelRequest();
    if(channel){
      post('bye');channel.close();clearInterval(interval);
      channel=null;
    }
    peer=null;s.other=null;s.rejoining=false;s.link='solo';s.me=0;s.preview=false;s.station=-1;
  }
  function seek(){
    post('seek',{joined,role:s.me,rejoin:s.rejoining,game:s.rejoining?s.game:null});
  }
  function waitForPeer(rejoin=false){
    cancelRequest();peer=null;s.other=null;s.link='waiting';s.rejoining=rejoin;s.preview=false;accepted=0;sequence=0;
    s.note='';seek();
  }
  function connect(){
    if(!solo()){
      leave();
      if(s.game.trains[1].phase==='hold')s.game.trains[1].phase='run';
      say('已回到单人练习');return;
    }
    if(store===null||!redraw||typeof BroadcastChannel==='undefined'){
      say(store===null?'退出演示或重置后可双人':'当前环境不支持同机双人');return;
    }
    joined=Date.now();uid=joined+'-'+Math.random().toString(36).slice(2);
    channel=new BroadcastChannel('practice:isles:coast-v1');
    channel.onmessage=({data:m})=>{
      if(m.to&&m.to!==uid)return;
      if((m.type==='seek'||m.type==='seated')&&s.link==='waiting'){
        peer=m.from;
        const earlier=joined<m.joined||joined===m.joined&&uid<peer;
        const resume=s.rejoining||m.rejoin;
        if(!earlier&&m.game)s.game=m.game;
        if(m.type==='seek'){
          if(!earlier)s.me=1-m.role;
          post('seated',{role:1-s.me,game:s.game,joined,rejoin:resume});
        }else s.me=m.role;
        s.rejoining=false;s.link='paired';lastSeen=clock=Date.now();
        if(!s.me)snapshot();else post('poll',{aim:s.aim});
        say((resume?'已重连':'双人已连接')+' · 我方'+companies[s.me]);
      }else if(peer===m.from){
        lastSeen=Date.now();
        if(m.type==='bye')waitForPeer(true);
        else if(!s.me){
          syncClock();
          if(m.type==='poll')s.other=m.aim;
          if(m.type==='intent'&&m.round===s.game.round&&m.decision===s.game.decision&&m.n>accepted){
            accepted=m.n;apply(1,m.action);
          }
          snapshot();
        }else if(m.type==='state'){
          const g=s.game;
          if(m.game.round!==g.round){resetView();say('双方已同意重开');}
          else if(m.game.decision!==g.decision){
            s.note='';
            if(m.game.reply)say(m.game.reply);
          }
          if(m.game.round!==g.round||m.game.trains[1].count>g.trains[1].count){
            s.preview=false;s.station=-1;focus=-1;
          }
          if(m.game.builtBy!==g.builtBy&&m.game.builtBy>=0){
            announceBridge(m.game.builtBy);
          }
          s.game=m.game;s.other=m.aim;
        }
      }
    };
    interval=setInterval(()=>{
      if(peer&&Date.now()-lastSeen>5500)waitForPeer(true);
      else if(!peer)seek();
      else if(s.me===1)post('poll',{aim:s.aim});
      else if(Date.now()-lastSend>=400){syncClock();snapshot();lastSend=Date.now();}
    },66);
    waitForPeer();
  }
  function attach(canvas,paint){
    redraw=paint;
    function wheel(e){
      if(document.activeElement!==canvas||voting())return;
      e.preventDefault();
      const bounds=canvas.getBoundingClientRect();
      scaleAt(zoom*Math.exp(-e.deltaY*.002),(e.clientX-bounds.left)*w/bounds.width,(e.clientY-bounds.top)*h/bounds.height);
      paint();
    }
    canvas.addEventListener('wheel',wheel,{passive:false});
    const detach=()=>{
      leave();redraw=null;canvas.removeEventListener('wheel',wheel);
      window.removeEventListener('pagehide',detach);
    };
    window.addEventListener('pagehide',detach);return detach;
  }
  function issue(action){
    if(s.link==='waiting')return;
    if(s.me===1)post('intent',{n:++sequence,action,round:s.game.round,decision:s.game.decision});
    else{
      if(peer)syncClock();
      apply(0,action);
      if(peer)snapshot();
    }
  }
  // Steel deck, pier caps, asphalt and rail ties are sampled at true travel distances.
  function rail(c,line,start,end,bridge=false,progress=1){
    c.save();c.lineCap='butt';
    // During construction two spans advance from the shores and meet in the middle.
    function sections(fraction){
      if(fraction<=0)return [];
      const reach=(end-start)*fraction/2;
      return (fraction>=1?[[start,end]]:[[start,start+reach],[end-reach,end]]).map(([a,b])=>{
        const pts=[];
        for(let d=a;d<b;d+=4)pts.push(...project(line.at(d)));
        pts.push(...project(line.at(b)));
        return pts;
      });
    }
    const deck=sections((progress-.2)/.44);
    if(bridge){
      c.save();c.translate(11,23);
      for(const points of deck)path(c,points,'#1633545a',23);
      c.restore();
      for(const d of [start+15,end-15]){
        const [x,y]=project(line.at(d)),rise=clamp(progress/.24,0,1);
        block(c,x,y+14,16,16,9*rise,['#d3c5a6','#a59980','#72604c']);
        block(c,x,y+14-8*rise,17,17,4*rise,['#ece1c7','#c7bca0','#937d61']);
      }
      for(let d=start+15;d<end-6;d+=46){
        const [x,y]=project(line.at(d));
        const rise=clamp((progress-.08*(d-start)/(end-start))/.26,0,1);
        oval(c,x,y+23,15,5,'#c4f6db88');
        block(c,x,y+23,13,13,5*rise,['#c2b9a2','#917564','#644a4d']);
        block(c,x,y+23-4*rise,10,10,17*rise,['#a49687','#ccb994','#857565']);
        block(c,x,y+23-17*rise,15,15,5*rise,['#b08868','#dcc79b','#846253']);
      }
      for(const points of deck){
        c.save();c.translate(0,7);path(c,points,'#3b434f',23);
        c.translate(0,-2);path(c,points,'#936446',23);
        c.setLineDash([2,8]);path(c,points,'#5b4641',23);c.restore();
        if(line===lines[0][0]&&!small){
          const [x,y]=project(line.at(start));
          for(let j=0;j<end-start-14;j+=14){
            path(c,[x+j,y+11,x+j+7,y+17,x+j+14,y+11],'#473e39',2.4);
            path(c,[x+j,y+11,x+j+7,y+16,x+j+14,y+11],'#dda05e',1);
          }
        }
        path(c,points,'#ffe0a6',23);
        if(progress<1){
          path(c,points,'#ad7749',19);
          c.save();c.setLineDash([1,4]);path(c,points,'#e6bb80',19);c.restore();
        }
      }
    }
    const fit=(progress-.47)/.41;
    for(const points of fit>=1?deck:sections(fit)){
      path(c,points,'#57463d',bridge?19:17);
      path(c,points,'#b1a28b',15);
      c.save();c.setLineDash([1.8,4]);path(c,points,'#614a36',12.6);c.restore();
      for(const [color,width] of [['#352e2a',10.3],['#e1ddc2',8],['#6d5641',5.3]])path(c,points,color,width);
      c.save();c.setLineDash([1.8,4]);path(c,points,'#463829',5);c.restore();
    }
    if(fit>0&&progress<1){
      const offset=(end-start)*Math.max(0,1-fit)/2;
      const shine=clamp((1-progress)/.12,0,1);
      for(const n of offset>0?[-1,1]:[0]){
        const [x,y]=project(line.at((start+end)/2+n*offset));
        oval(c,x,y,10*shine,10*shine,'#ffe76473');
        oval(c,x,y,4.2*shine,4.2*shine,'#fffada');
        path(c,[x-9*shine,y,x+9*shine,y,x,y,x,y-8*shine,x,y+8*shine],'#fffcc9',1.8);
      }
    }
    c.restore();
  }
  // Lay a common timber bed before adding running rails, blades and V crossings.
  // Both diagonals follow the same sampled curves as the bogies.
  function crossover(c,side){
    const paths=lines.map(pair=>pair.map(line=>{
      const at=d=>project(line.at(side?line.length-d:d));
      function edge(d,offset){
        const [x,y]=at(d),[a,b]=at(d+1),[u,v]=at(d-1);
        const scale=(side?-offset:offset)/Math.hypot(a-u,b-v);
        return [x-(b-v)*scale,y+(a-u)*scale];
      }
      function strip(offset){
        const points=[];
        for(let d=206;d<=302;d+=2)points.push(...edge(d,offset));
        return points;
      }
      return {edge,bed:strip(0),rails:[strip(-3.32),strip(3.32)]};
    }));
    const [[direct,north],[south,diagonal]]=paths;
    c.save();c.lineCap='butt';
    for(const [color,width] of [['#b1a28b',14.8],['#6d5641',10.3]])
      for(const row of [north,south,direct,diagonal])path(c,row.bed,color,width);
    c.setLineDash([1.8,4]);
    for(const row of [north,south])path(c,row.bed,'#493528',12.6);
    c.setLineDash([]);
    for(const [color,width] of [['#302a25',2.45],['#dfdcc8',1.12]]){
      for(const rail of [north.rails[0],south.rails[1],...direct.rails,...diagonal.rails])path(c,rail,color,width);
    }
    for(const [arc,n] of [[north,-1],[south,1]]){
      for(const [tip,heel] of [[225,247],[298,280]]){
        const p=arc.edge(tip,3.32*n),q=arc.edge(heel,1.3*n);
        path(c,[...p,...arc.edge(heel,3.32*n),...q],'#37332d',.8,'#928573');
        path(c,[...p,...q],'#f4e3b4',.9);
      }
    }
    for(const dir of [-1,1]){
      const d=dir<0?(small?258:249):(small?275:286);
      const a=direct.edge(d+dir*11,-3.32*dir),b=diagonal.edge(d+dir*11,3.32*dir);
      const tip=lerp(direct.edge(d,-3.32*dir),diagonal.edge(d,3.32*dir),.5);
      path(c,[...a,...tip,...b],'#312b24',2.35,'#9b7955');
      path(c,[...a,...tip,...b],'#ffe0a2',1.2);
    }
    c.restore();
    return paths;
  }
  function platform(c,i,side){
    const line=lines[i][0],pt=d=>project(line.at(side?line.length-d:d));
    const a=pt(-105),b=pt(39),dx=(b[0]-a[0])/(b[1]-a[1])*.5;
    const [x,y]=pt(-31);
    const u=128;
    for(const dir of [-1,1]){
      const px=x-dir*dx*15,py=y+dir*7.5;
      block(c,px,py+4,u,11,4,['#ece3c4','#9d8b72','#847465'],dx);
      for(let j=-54;j<60;j+=12){
        path(c,[px+dx*(j+5),py+j*.5-2.5,px+dx*(j-5),py+j*.5+2.5],'#92795e77',.6);
      }
      const ends=[pt(-98),pt(33)].flatMap(([a,b])=>[a-dir*dx*12,b+dir*6]);
      path(c,ends,'#fac84e',1.8);
    }
    const px=x+dx*18,py=y-9;
    for(let j=-1;j<=1;j++){
      const n=j*u*.34;
      path(c,[px+dx*n,py+n/2,px+dx*n,py+n/2-13],'#4f4a44',2.4);
    }
    block(c,px,py-10,u*.97,13,5,[light[i],colors[i],shade[i]],dx);
    for(let n=-59;n<=59;n+=9.9){
      path(c,[px+dx*(n-6),py-12+n*.5,px+dx*(n+6),py-18+n*.5],shade[i]+'aa',.85);
      path(c,[px+dx*(n-5),py-11.5+n*.5,px+dx*(n+7),py-17.5+n*.5],'#ffffff75',.7);
    }
    path(c,[px-dx*u*.47,py-15-u*.24,px+dx*u*.47,py-15+u*.24],ivory,1.5);
    const [ex,ey]=pt(-111);
    block(c,ex,ey+1,4,16,5,['#fac64a','#9d4432','#59473a'],dx);
    const [fx,fy]=pt(28);
    flag(c,fx+dx*20,fy-12,i);
  }
  function flag(c,x,y,i){
    path(c,[x,y,x,y-25],'#393939',2.6);
    path(c,[x-.35,y,x-.35,y-26],'#fff4d6',1.05);
    path(c,i?[x,y-24,x+18,y-25,x+14,y-20,x+18,y-15,x,y-14]:[x,y-24,x+19,y-20,x,y-14],shade[i],1,colors[i]);
    oval(c,x,y-26,1.8,1.8,'#ffc450');
  }
  function beacon(c,x,y){
    cast(c,x,y,22,22,66);
    cylinder(c,x,y,16,6,'#8e775d','#f2d5a5');
    for(let j=0;j<5;j++)cylinder(c,x,y-6-j*9,11.8-j*.8,10,j%2?'#e0482f':'#fff5ce','#e8dcb9');
    cylinder(c,x,y-50,13,4,'#314052','#657078');
    cylinder(c,x,y-54,8.5,10,'#ffc848','#92714c');
    for(let i=-1;i<=1;i++)path(c,[x+i*6,y-54,x+i*6,y-64],'#423839',2);
    oval(c,x,y-64,11,4,'#a3312c');
    path(c,[x-11,y-64,x,y-75,x+11,y-64],null,1,'#e74b2c');
    path(c,[x-9,y-64,x,y-74,x-3,y-65],null,1,'#ffb96a');
    path(c,[x,y-74,x,y-80],'#713a30',1.4);
    for(const k of [14,34])box(c,x-4,y-k-7,3,6,1,'#244353');
  }
  function dock(c,x,y,d,i){
    const pt=(u,v)=>[x+d*(u-v),y+(u+v)/2];
    path(c,[...pt(3,-23),...pt(110,-23),...pt(110,14),...pt(3,14)],null,1,'#0e577f65');
    for(let a=0;a<92;a+=18){
      const [x,y]=pt(a,0);
      block(c,x,y+9,16,35,10,['#ffd58d','#755344','#593c39'],d);
    }
    for(let j=0;j<23;j++){
      const [x,y]=pt(j*4,0);
      block(c,x,y+1,3.8,35,2,[j%2?'#cf965c':'#dbab72','#9f6949','#6e4a3a'],d);
    }
    for(const sign of [-1,1])for(let a=0;a<=90;a+=30){
      cylinder(c,...pt(a,sign*16),2.6,6,'#795844','#f6dfa1');
    }
    for(const [u,v,j] of [[15,5,0],[32,5,1],[23,-7,1]]){
      const [x,y]=pt(u,v);
      block(c,x,y,14,9,10,j?['#ffb446','#e9862f','#a84a26']:[light[i],colors[i],shade[i]],d);
    }
    for(const n of [24,62]){
      path(c,[...pt(n,-16),...pt(n+17,-16)],'#ffe1a8',1.2);
      path(c,[...pt(n,-16),...pt(n+17,-5)],'#6a502d',.9);
    }
    const [cx,cy]=pt(58,0);
    block(c,cx,cy,12,12,6,['#607687','#384658','#303d4a']);
    for(let j=-1;j<=1;j+=2){
      path(c,[cx+j*6,cy-6,cx+j*2,cy-35],'#655245',4);
      path(c,[cx+j*6,cy-6,cx+j*2,cy-35],'#ffa840',2.5);
    }
    path(c,[cx-13*d,cy-30,cx,cy-45,cx+d*37,cy-41,cx+d*37,cy-21],'#363e42',1.45);
    path(c,[cx-12*d,cy-30,cx+d*38,cy-41],'#8c4e25',5);
    path(c,[cx-12*d,cy-31,cx+d*38,cy-42],'#ffbd40',3.3);
    block(c,cx-7*d,cy-22,8,7,9,['#ffd675','#d68328','#9b4e24']);
  }
  function background(ctx){
    const scale=small?1.32:1.55,width=1680,height=small?1696:960;
    const W=Math.round(width*scale),H=Math.round(height*scale);
    function layer(a,b){
      if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(a,b);
      if(typeof document==='undefined')return new ctx.canvas.constructor(a,b);
      const canvas=document.createElement('canvas');canvas.width=a;canvas.height=b;return canvas;
    }
    const canvas=layer(W,H);
    const c=canvas.getContext('2d'),left=640-width/2,top=352-height/2;
    c.scale(W/width,H/height);c.translate(-left,-top);c.lineJoin=c.lineCap='round';
    let seed=34145;
    const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    scenery={glints:[],roads:[],mills:[]};
    // Depth is continuous below the stepped beaches. Sample once at low resolution, then
    // filter it at map scale so that a single current can flow across several shore tiles.
    const sea=layer(Math.ceil(width/6),Math.ceil(height/6)),sc=sea.getContext('2d');
    const lightMap=sc.createImageData(sea.width,sea.height);
    for(let j=0,k=0;j<sea.height;j++)for(let i=0;i<sea.width;i++,k+=4){
      const x=left+(i+.5)*width/sea.width,y=top+(j+.5)*height/sea.height;
      const a=small?640+(y-352)*2:x,b=small?352-(x-640)/2:y;
      const drift=Math.sin(x*.021-y*.019)+.55*Math.cos(y*.14+x*.015)+.4*Math.sin(y*.08+x*.074);
      const deep=clamp((-coast(a,b)+drift*4+10)/146,0,1);
      const shelf=1-(1-deep)**4;
      lightMap.data[k]=133-87*shelf-18*deep+drift*3;
      lightMap.data[k+1]=225-46*shelf-56*deep+drift*4;
      lightMap.data[k+2]=203-5*shelf-23*deep+drift*4;
      lightMap.data[k+3]=255;
    }
    sc.putImageData(lightMap,0,0);
    c.drawImage(sea,left,top,width,height);
    for(let row=-Math.ceil(height/24)-1;row<=Math.ceil(height/24)+1;row++){
      for(let col=-20;col<=20;col++){
        const x=640+col*48+24*(row&1),y=352+row*12;
        const world=small?[640+2*(y-352),352-(x-640)/2]:[x,y];
        const e=coast(...world),d=e+roll()*13;
        const lush=Math.sin(.014*x+.023*y)+Math.sin(.034*y-.019*x);
        const tile=(dy,fill)=>path(c,[x-24.8,y+dy,x,y-12.65+dy,x+24.8,y+dy,x,y+12.65+dy],null,1,fill);
        if(d>0){
          tile(0,d<37?'#f7cd83':lush>.95?'#84c953':lush<-.9?'#9bdd5a':'#8bd350');
          if(d>36){
            tile(-3,'#6fae41');tile(-6,lush>.95?'#80c84e':lush<-.9?'#9ddb5c':'#8bd651');
            for(let j=0;j<7;j++){
              const a=roll()*20-10,b=roll()*20-10;
              oval(c,x+a-b,y-6+(a+b)*.5,.7+roll()*1.7,.5+roll()*.5,j%3===0?'#d9ef7559':'#5f983835');
            }
          }else{
            if(d<20){
              for(const i of [-1,1])for(const j of [-1,1]){
                const adjacent=coast(world[0]+24*(small?j:i),world[1]+12*(small?-i:j));
                if(adjacent>-7)continue;
                const edge=[x+24*i,y-1,x,y+12*j-1];
                path(c,edge,'#b5efde',6);path(c,edge,'#fff7d4',2.5);
              }
            }
            tile(-2,d<10?'#fcebb4':'#f4e299');
            if(roll()<.8)oval(c,x+roll()*10,y-2,roll()*3,.9,'#cc9f5d96');
          }
        }else{
          if(roll()<.23)scenery.glints.push([x,y,roll()*tau,1+roll()*6]);
          for(let k=0;k<4;k++){
            const a=roll()*17-8,b=roll()*17-8;
            const px=x+a-b,py=y+(a+b)/2;
            path(c,[px,py,px+3+roll()*4,py-.6,px+5+roll()*8,py-.1],k%2?'#e7ffe63b':'#1c5f9827',.65+roll()*.6);
          }
          if(d>-18&&roll()<.6)path(c,[x-11,y+2,x+1,y+1,x+6,y-2],'#fff6e3af',1.6);
        }
        if(d>0)tile(d>36?-6:0,roll()>.5?'#ffffa90a':'#185f5e07');
      }
    }
    seed=34145;
    const occupied=[],props=[];
    const reserve=(p,r)=>occupied.push([p[0],p[1],r]);
    const clear=([x,y],r)=>{
      for(let j=0;j<occupied.length;j++){
        const a=occupied[j],dx=x-a[0],dy=2*(y-a[1]),d=r+a[2];
        if(dx*dx+dy*dy<d*d)return false;
      }
      return true;
    };
    function prop(pos,draw){
      const [x,y]=project(pos);props.push([y,()=>draw(x,y)]);
    }
    function road(nodes,traffic=true){
      const line=track(nodes,16);
      scenery.roads.push({line,traffic});
      for(let d=0;d<=line.length;d+=11)reserve(line.at(d),12);
    }
    for(const i of [0,1])for(const line of lines[i])for(let d=-113;d<line.length+112;d+=13)
      reserve(line.at(d),d<55||d>line.length-55?29:17);
    for(const [x,y,r] of [[345,186,62],[884,500,49],[636,164,45],[686,600,42],[338,507,64],
      [880,190,39],[1072,340,43],[1145,304,42],[1150,375,43],[1223,341,43],[357,453,50],[949,502,41],[268,211,27],[371,517,32]])reserve([x,y],r);
    const sidings=[track([[273,421],[307,404],[341,404],[409,438]],20),
      track([[934,384],[963,399],[963,431],[903,461]],16)];
    for(const line of sidings)for(let d=0;d<line.length;d+=11)reserve(line.at(d),12);
    // 松岬 has timber yards along a single coast road. Across the strait the
    // denser White Sands street grid faces its salt works and clock tower.
    road([[-214,240],[5,350],[123,409],[264,338],[151,282],[27,344],[-192,454]]);
    road([[-98,230],[124,341],[223,291]],false);
    road([[51,359],[126,322],[126,207],[225,158],[326,209],[377,183]],false);
    road([[-96,94],[128,206]],false);
    road([[123,409],[127,512],[268,583],[366,534]],false);
    road([[-155,653],[127,512],[239,568],[398,647]]);
    road([[1430,276],[1296,343],[1152,415],[998,338],[1142,266],[1296,343],[1420,405]]);
    road([[1070,302],[1224,379]],false);
    road([[1075,376],[1219,305]],false);
    road([[1152,414],[1154,511],[1002,587],[900,536]],false);
    road([[1366,598],[1182,506],[1016,589],[856,669]]);
    road([[1122,276],[1122,192],[1016,139],[895,199]],false);
    road([[1447,29],[1122,192]],false);
    for(const [width,col] of [[19,'#9b955f'],[17,'#e1d9bf'],[13.8,'#80868a'],[1.05,'#fff6d8']]){
      c.save();if(width<2)c.setLineDash([6,7]);
      for(const {line} of scenery.roads)path(c,line.pts.flatMap(project),col,width);
      c.restore();
    }
    for(const [a,b] of [[64,589],[112,612],[985,75],[1054,108],[918,108],[1224,571],[1296,536],[1214,95],[1284,60]]){
      const [x,y]=project([a,b]);
      if(coast(a,b)<68)continue;
      reserve([a,b],55);
      block(c,x,y,70,53,2,['#7daa3b','#729338','#709546']);
      const leafy=a===985||a===1214||a===1296;
      for(let j=0;j<10;j++){
        const d=small?-1:1;
        const u=(j-4.5)*6.5;
        block(c,x+d*u,y+.5*u,4.7,51,2,leafy?[j%2?'#87c447':'#aad758','#68a53a','#658038']:[j%2?'#efc44b':'#dfda5a','#a3ac3a','#9d8b36'],d);
        for(let n=0;n<12;n++){
          const v=n*4-22;
          path(c,[x+d*(u-v)-1,y+.5*(u+v)-3,x+d*(u-v),y+.5*(u+v)-5],'#fff4ad77',.85);
        }
      }
      for(const [u,v] of [[-33,-25],[-33,25],[33,-25],[33,25]]){
        cylinder(c,x+u-v,y+(u+v)*.5,1.5,5,'#8e653b','#f2ca86');
      }
      if(a>750&&!leafy)for(const j of [0,1]){
        const a=x-17+10*j,b=y+5*j;
        block(c,a,b,7,10,5,['#ffdc77','#e1a14a','#9f6b2e']);
        path(c,[a-5,b-3,a+5,b-8],'#b48339',1.2);
      }
    }
    for(const {line} of scenery.roads){
      for(let d=12;d<line.length;d+=26+roll()*13){
        const [x,y]=line.at(d),[a,b]=line.at(d+3);
        if(Math.abs(x-a)<1||Math.abs(y-b)<1||x<-150||x>1430)continue;
        const axis=(x-a)*(y-b)>0?1:-1;
        for(const j of [1,-1]){
          const p=[x+j*26*axis,y-j*13],town=Math.abs(y-345)<69;
          const west=p[0]<640;
          if(coast(...p)<42||!clear(p,15)||roll()>(town?(west?.76:.98):(west?.43:.69)))continue;
          const floors=town&&!west&&roll()>.23?2+Math.floor(roll()*3):roll()<.84?1:2;
          if(!clear([p[0],p[1]-floors*7],12))continue;
          reserve(p,16);
          const roof=west?[0,1,4,4,5][Math.floor(roll()*5)]:[0,2,2,3,5][Math.floor(roll()*5)];
          const u=17+roll()*9,v=12+roll()*6;
          prop(p,(x,y)=>house(c,x,y-2,u,v,floors*10+4,small?-axis:axis,roof,floors));
        }
      }
    }
    // Salt exchange, arcades and clock tower around the east market square.
    for(const [u,v,floors,roof] of [[1125,302,2,2],[1147,291,3,2],[1164,309,4,2],[1141,319,2,3],
      [1202,340,3,2],[1221,329,4,2],[1241,340,3,5],[1221,353,2,3],
      [1131,375,2,2],[1150,361,3,3],[1171,374,3,2],[1151,387,1,1]]){
      prop([u,v],(x,y)=>house(c,x,y,18,16,10*floors+1,small?1:-1,roof,floors));
    }
    prop([1072,341],(x,y)=>{
      cast(c,x,y,29,25,61);
      block(c,x,y+1,36,36,3,['#e7d5ac','#b48d62','#967150']);
      house(c,x,y-2,27,19,21,1,2,2);
      block(c,x,y-19,13,13,28,['#ffe7be','#fff0bc','#d19b61']);
      block(c,x,y-43,16,16,4,['#47b3be','#468189','#284965']);
      path(c,[x-16,y-46,x,y-65,x+16,y-46,x,y-39],null,1,'#297484');
      path(c,[x-16,y-46,x,y-65,x,y-39],null,1,'#51b5b7');
      for(const j of [-1,1]){
        const a=x+j*6.5,b=y-34;
        oval(c,a,b,4.6,5.6,'#fffbdd','#754c38',1.3);
        path(c,[a-2,b-2,a,b,a+1,b-3],ink,1.2);
      }
      for(const j of [-1,1]){
        for(let l=0;l<3;l++)path(c,[x+j*(4+l*3),y-23-l*1.5,x+j*(4+l*3),y-18-l*1.5],'#6b4c37',1.5);
      }
      path(c,[x,y-64,x,y-72],'#b5872f',1.7);oval(c,x,y-73,2,2,'#ffb634');
      tree(c,x-24,y+4,.85,2,0);tree(c,x+25,y+3,.77,2,1);
    });
    prop([268,211],(x,y)=>{
      cast(c,x,y,22,22,54);
      for(const j of [-1,1]){
        path(c,[x+j*10,y,x+j*7,y-32],'#614935',3.3);
        path(c,[x+j*9,y-4,x-j*8,y-26],'#876644',2.1);
      }
      cylinder(c,x,y-25,13,16,'#a15e3b','#f1b372');
      for(const h of [26,35,41])cylinder(c,x,y-h,13.4,1.3,'#314450','#69574a');
      path(c,[x-15,y-42,x,y-54,x+15,y-42,x,y-36],null,1,'#894533');
      path(c,[x-15,y-42,x,y-54,x-3,y-37],null,1,'#d9693a');
    });
    // The west coast runs timber. Lumber stacks, drying sheds and a boiler identify the yards.
    for(const [a,b,factory] of [[321,170,false],[332,504,true]]){
      prop([a,b],(x,y)=>{
        const d=small?-1:1;
        block(c,x,y,60,44,2,['#bf995f','#967241','#876742'],d);
        house(c,x,y-2,38,22,18,d,factory?4:1,1);
        if(factory){
          const u=x+17*d,v=y-5;
          cast(c,u,v,13,13,43);
          cylinder(c,u,v,5,45,'#9b5038','#4c322d');
          for(const j of [24,36,43])cylinder(c,u,v-j,5.5,2,'#eed5b0','#ffe3bd');
          oval(c,u,v-46,3.8,1.8,'#3f3844');
          scenery.boiler=[u,v-45];
        }
        for(const [u,v] of [[-33,2],[-16,14],[6,22],[27,14]]){
          const px=x+d*u,py=y+v;
          for(let j=0;j<4;j++)block(c,px-2*j*d,py+j,15,2.4,6,[j%2?'#ffcd79':'#d99d57','#bc7630','#e3b067'],d);
          for(const j of [-4,4])path(c,[px+d*j,py+j*.5-6,px+d*(j-7),py+j*.5-2.5],'#734631',1.35);
        }
      });
    }
    prop([375,515],(x,y)=>{
      const d=small?-1:1;
      for(let j=0;j<6;j++){
        const a=x+(j%3)*d*4,b=y+(j%3)*2-Math.floor(j/3)*4;
        path(c,[a,b,a-d*22,b+11],j%2?'#985736':'#a5693a',5.8);
        oval(c,a-d*22,b+11,2.4,2.9,'#fed89b','#79502e',.8);
      }
    });
    prop([880,193],(x,y)=>{
        cast(c,x,y,19,19,44);cylinder(c,x,y,10,18,'#fffae4','#d06537');
        cylinder(c,x,y-18,8,11,'#ebdfbf','#de5138');
        path(c,[x-12,y-27,x,y-41,x+12,y-27],null,1,'#bf4531');
        scenery.mills.push([x,y-28]);
    });
    for(const [a,b] of [[934,492],[899,513]]){
      for(let j=0;j<3;j++){
        const pos=[a+(j-1)*21,b+(j%2)*12];
        reserve(pos,16);
        prop(pos,(x,y)=>{
          cast(c,x,y,22,22,22);
          cylinder(c,x,y,12,23,'#f9f1d8','#fffbe1');
          cylinder(c,x,y-13,12.4,4,blue,light[1]);
          oval(c,x,y-23,8,3.8,'#d7e0d1','#c4c6bf');
          cylinder(c,x,y-23,2,2,'#777876','#bfc1b6');
        });
      }
    }
    for(let i=0;i<272;i++){
      const origin=[roll()*1620-170,roll()*995-140];
      for(let j=0;j<14;j++){
        const p=[origin[0]+roll()*152-76,origin[1]+roll()*88-44];
        if(coast(...p)<39||!clear(p,7))continue;
        if(p[0]>302&&p[0]<565&&p[1]>211&&p[1]<444&&roll()<.91)continue;
        if(p[0]>705&&p[1]>11&&p[1]<591&&roll()<(p[1]<244?.77:.51))continue;
        reserve(p,7.5);
        const size=.49+roll()*.65,k=p[0]<640&&roll()<.62?0:Math.floor(roll()*3),tone=roll()>.95?3:Math.floor(roll()*3);
        prop(p,(x,y)=>tree(c,x,y-2,size,k,tone));
      }
    }
    for(const [p,i] of [[[455,141],0],[[856,496],1]]){
      prop(p,(x,y)=>dock(c,x,y,small?1:-1,i));
    }
    prop([635,169],(x,y)=>beacon(c,x,y));
    prop([676,605],(x,y)=>{
      house(c,x,y,26,17,13,1,1,1);
      tree(c,x+18,y+4,.91,0,1);
    });
    props.sort((a,b)=>a[0]-b[0]);for(const [,draw] of props)draw();
    const [main,alt]=lines[0],lower=lines[1][0];
    for(const [i,line] of sidings.entries()){
      const pts=line.pts.flatMap(project);
      path(c,pts,'#918262',11);path(c,pts,'#463c31',7.4);path(c,pts,'#b6a387',4.5);
      c.save();c.lineCap='butt';c.setLineDash([1.5,4.5]);path(c,pts,'#674b31',9);c.restore();
      const [x,y]=project(line.at(line.length)),d=(small?-1:1)*(i?-1:1);
      block(c,x,y,4,15,4,['#f8cb70','#c44431','#6d463b'],d);
      for(const j of [22,43]){
        const [u,v]=project(line.at(line.length-j));
        block(c,u,v,16,11,4,['#88725b','#362b27','#483f39'],d);
        block(c,u,v-4,15,10,7,i?['#ecf8fa','#90c5dd','#5b88af']:['#ffc06d','#b46d32','#98441e'],d);
        for(const n of [-4,4])path(c,[u+(n+5)*d,v+n*.5-13.5,u+(n-5)*d,v+n*.5-8.5,u+(n-5)*d,v+n*.5-2.5],i?'#4175ad':'#886045',1.5);
      }
    }
    // The local roads dip beneath the four raised platforms. Each pair of abutments
    // flanks the road opening, with the deck shadow continuing across the asphalt.
    for(const [x,y,slope] of [[126,210,.5],[126,494,-.5],[1122,226,-.5],[1154,494,.5]]){
      const road=(u,v)=>project([x+u,y+u*slope+v]);
      path(c,[...road(-10,-19),...road(10,-19),...road(10,27),...road(-10,27)],null,1,'#17243a7d');
      for(const n of [-1,1]){
        const edge=n*(small?21:24);
        path(c,[...road(-10,edge),...road(10,edge)],'#2d302c',9);
        path(c,[...road(-10,edge-2),...road(10,edge-2)],'#a59074',3);
        for(const j of [-1,1]){
          const [a,b]=road(j*11,edge);
          block(c,a,b+7,6,6,9,['#d2c39f','#ac997d','#7c7368']);
          block(c,a,b,7,7,3,['#f5e4bd','#c7b9a2','#908677']);
        }
      }
    }
    rail(c,main,-116,main.length+116);
    rail(c,main,320,main.length-320,true);
    rail(c,lower,-116,292);rail(c,lower,lower.length-292,lower.length+116);
    rail(c,alt,222,318);rail(c,alt,453,alt.length-222);
    rail(c,alt,454,508,true);
    rail(c,alt,alt.length-474,alt.length-304,true);
    scenery.switches=[0,1].map(side=>crossover(c,side));
    for(const i of [0,1])for(const side of [0,1])platform(c,i,side);
    return {canvas,left,top,width,height};
  }
  function engine(c,i){
    const q=s.game.trains[i],parts=[],push=q.count%2;
    // The train works push-pull. A turn at the station does not swap the locomotive and cargo.
    // Use two bogies for each carriage, and couple the actual buffer positions through the bend.
    const facing=push?-1:1;
    const drivingEnd=(q.phase==='back'?!push:push)?2:0;
    let previous;
    for(const k of [0,1,2]){
      const offset=(push?2-k:k)*spacing;
      const front=offset-11*facing,rear=offset+11*facing;
      const a=project(trainPos(i,front)),b=project(trainPos(i,rear));
      const [x,y]=lerp(a,b,.5),ux=(a[0]-b[0])/22,uy=(a[1]-b[1])/22,vx=-2*uy,vy=.5*ux;
      const at=(u,v,z)=>[x+ux*u+vx*v,y+uy*u+vy*v-z];
      if(previous){
        const p=at(15.7,0,3.8);
        path(c,[...previous,...p],'#13212c',6.2);
        path(c,[...previous,...p],'#8b8b80',3.3);
        oval(c,...lerp(previous,p,.5),2.6,2.1,'#c6af7c','#2d333b',1.1);
      }
      previous=at(-15.7,0,3.8);
      parts.push([y,()=>{
        function part(u,v,z,w,l,h,top,front,side){
          const a=u-w/2,b=u+w/2,p=v-l/2,r=v+l/2;
          const face=uy>0?b:a,edge=vy>0?r:p;
          path(c,[...at(face,p,z),...at(face,r,z),...at(face,r,z+h),...at(face,p,z+h)],null,1,front);
          path(c,[...at(a,edge,z),...at(b,edge,z),...at(b,edge,z+h),...at(a,edge,z+h)],null,1,side);
          path(c,[...at(a,p,z+h),...at(a,r,z+h),...at(b,r,z+h),...at(b,p,z+h)],null,1,top);
        }
        for(const n of [-1,1])part(17*n,0,2,4.2,9,3.8,'#5e6570','#1d2634','#263343');
        part(0,0,.7,34,14,4,'#34414a','#162434','#142634');
        for(const axle of [front,rear]){
          const [px,py]=project(trainPos(i,axle)),[ax,ay]=project(trainPos(i,axle-2*facing));
          const wheelSide=ax>px?1:-1;
          const cx=px-wheelSide*(ay-py)*6.8,cy=py+wheelSide*(ax-px)*1.7-2;
          oval(c,cx,cy,3.1,2.5,'#202832','#adb7af',.85);
          oval(c,cx,cy,1.2,1.2,'#acb8b2');
        }
        part(0,0,4,32.5,16,5,light[i],colors[i],shade[i]);
        part(0,0,7,32.5,16.3,1.8,ivory,'#ffecb3',ivory);
        if(k===0){
          part(-6,0,8,19,15,7,light[i],colors[i],colors[i]);
          part(-6,0,15,12,9,1,shade[i],shade[i],shade[i]);
          for(const j of [0,1,2])path(c,[...at(-10+j*3,-3,16),...at(-10+j*3,3,16)],'#ffffff80',1.2);
          part(9,0,8,13,16,6.6,'#1b3853','#15344b','#1d3d53');
          part(9,0,14.6,14.5,17,3.8,light[i],colors[i],shade[i]);
          part(9,0,18,14,15,1.1,'#fff2cb',ivory,ivory);
          for(const n of [-1,1])path(c,[...at(9,n*8.15,8.5),...at(9,n*8.15,14.8)],colors[i],1.7);
        }else if(!i){
          for(let j=k===2?0:-1;j<=1;j++){
            part(j*10,0,9,9,14,6,'#ffcd79','#9d562c','#bd7436');
            part(j*10,0,9.3,1.9,14.4,6.1,'#95603a','#603c2b','#764537');
          }
        }else{
          for(const j of k===2?[7]:[-7,7]){
            cylinder(c,...at(j,0,10),6.8,7.8,'#ebe6d3','#fffae5');
            oval(c,...at(j,0,18),3.6,1.8,'#7192a6');
          }
        }
        if(k===2){
          // A driving trailer keeps its cab on the outer end of the last wagon.
          part(-11,0,9,10.5,15,7,'#204259','#193549','#284963');
          part(-11,0,15,11.4,16.3,2.4,light[i],colors[i],shade[i]);
          part(-11,0,17,10.5,15.2,1.4,ivory,'#ffecb3',ivory);
          for(const n of [-1,1])path(c,[...at(-10,n*7.7,9),...at(-10,n*7.7,15)],colors[i],1.6);
        }
        if(k!==1){
          const sign=k===0?1:-1,leading=k===drivingEnd;
          if(leading&&q.phase!=='dock'){
            const from=at(17*sign,0,8),to=at(50*sign,0,0);
            const glow=c.createLinearGradient(...from,...to);
            glow.addColorStop(0,'#fffadaec');glow.addColorStop(.58,'#ffdb6a8c');glow.addColorStop(1,'#ffe47300');
            path(c,[...at(17*sign,-5,8),...at(50*sign,-12,0),...at(50*sign,12,0),...at(17*sign,5,8)],null,1,glow);
            const arrow=[...at(7*sign,-4.5,18.9),...at(13*sign,0,18.9),...at(7*sign,4.5,18.9)];
            path(c,arrow,shade[i],3.4);path(c,arrow,'#ffcc39',1.8);
          }
          for(const n of [-1,1]){
            const p=at(16.7*sign,n*4.6,8);
            if(leading)oval(c,...p,5.6,4.2,'#ffd34466');
            oval(c,...p,leading?2.45:1.75,leading?2.05:1.5,leading?'#fffdda':'#ff563e',leading?'#e59b30':ink,.85);
          }
        }
      }]);
      path(c,[...at(-16,9,-2),...at(16,9,-2),...at(16,-9,-2),...at(-16,-9,-2)],null,1,'#1c263f78');
    }
    parts.sort((a,b)=>a[0]-b[0]);for(const [,draw] of parts)draw();
    if(q.phase==='run'&&!reduced)for(let k=0;k<4;k++){
      const p=(t*1.35+.25*k)%1;
      const [x,y]=project(trainPos(i,(push?tail:0)+8*facing+47*p));
      oval(c,x+p*13,y-17-23*p,2.8+5*p,2.5+3*p,'rgba(249,249,230,'+(.66-.66*p)+')');
    }
  }
  function life(c){
    for(const [x,y,k,r] of scenery.glints){
      const f=Math.max(.08,Math.sin(t*2+k));
      path(c,[x-r*f,y,x+r*f,y],'rgba(208,251,255,'+(.15+f*.79)+')',1.1);
      if(f>.91)path(c,[x,y-2,x,y+2],'#fff9',1.1);
    }
    const [u,v]=scenery.boiler;
    if(!reduced)for(let i=0;i<5;i++){
      const n=(t*.37+.2*i)%1;
      oval(c,u+n*24,v-30*n+Math.sin(7*n)*2,3+6*n,2+6*n,'rgba(250,248,211,'+.51*(1-n)+')');
    }
    for(const [x,y] of scenery.mills){
      for(let j=0;j<4;j++){
        c.save();c.translate(x,y);c.rotate(t*.85+j*tau/4);
        path(c,[0,0,0,-24],'#9c5e36',1.8);
        path(c,[0,-6,4,-7,7,-24,0,-24],'#b48e66',.8,'#fff8df');
        c.restore();
      }
      oval(c,x,y,3.3,3.3,'#764633');
    }
    for(const [i,{line,traffic}] of scenery.roads.entries()){
      if(!traffic)continue;
      const d=(t*27+i*157)%(line.length+150);
      if(d>line.length)continue;
      const [x,y]=project(line.at(d)),[a,b]=project(line.at(d+5));
      const angle=Math.atan2(b-y,a-x);
      c.save();c.translate(x,y-1.6);c.rotate(angle);
      box(c,-8,-3.3,17,8,2,'#234055');
      box(c,-8,-4,16,6.5,2,[ivory,'#f66047','#ffbf32','#50bdec'][i%4]);
      box(c,-4,-4.5,10,6.6,1.4,'#344861');
      box(c,-3.5,-4.9,7,6.8,1.3,ivory);
      c.restore();
    }
    for(const [i,[a,b,d]] of [[616,473,1],[507,125,-1],[688,512,-1],[680,70,1]].entries()){
      const tide=Math.sin(t*.27+i);
      const [x,y]=project([a+tide*18,b+tide*d*6]);
      const dir=small?-d:d;
      c.save();c.translate(x,y+Math.sin(t*1.6+i)*.85);c.scale(dir,1);
      oval(c,0,4,20,6,'#134c697a');
      path(c,[-12,0,-32,4,-39,2],'#c9efeb99',2.4);
      path(c,[-13,4,-20,9,-35,12],'#ffffda9e',1.8);
      path(c,[-16,-3,3,-7,18,-2,10,4,-5,6,-14,3],ink,1.1,i%2?red:blue);
      path(c,[-14,-3,2,-7,17,-2,4,2,-8,2],null,1,ivory);
      if(i%2===0){
        path(c,[-3,-2,-3,-30],ink,1.4);
        path(c,[-3,-29,-3,-5,12,-7],null,1,'#fffce7');
        path(c,[-5,-21,-5,-5,-13,-6],null,1,'#ffce5a');
      }else{
        box(c,-8,-11,13,9,2,ivory);box(c,-7,-9,10,4,1,'#315269');
        box(c,-7,-13,13,4,1,red);
      }
      c.restore();
    }
    for(const [i,p] of [[585,274],[675,421],[472,101],[795,527]].entries()){
      const [x,y]=project(p);
      oval(c,x,y,6,2.5,null,'#e1fff5c9',1);
      cylinder(c,x,y-1,3.2,5,i%2?'#ff4332':'#ffb300','#fff6c4');
    }
  }
  function overlay(c){
    const line=lines[0][1],q=own(),g=s.game;
    if(g.builtBy<0){
      const points=[];
      for(let d=317;d<=456;d+=3)points.push(...project(line.at(d)));
      c.save();c.setLineDash([6,7]);c.lineDashOffset=reduced?0:-t*19;
      path(c,points,'#344648b0',s.preview?14:7);
      path(c,points,s.preview?'#ffdf56':'#fff8c6',s.preview?7:3);c.restore();
      for(const d of [318,454]){
        const [x,y]=project(line.at(d));
        oval(c,x,y,7,7,'#ffc844',ink,2);
        path(c,[x-4,y,x+4,y],ink,2);path(c,[x,y-4,x,y+4],ink,2);
      }
    }else rail(c,line,317,455,true,reduced?1:clamp((t-assemblyStart)/.56,0,1));
    if(!committed(q)&&g.phase!=='over'){
      const chosen=s.preview?lines[s.me][1]:rails(s.me),points=[];
      for(let d=q.d;d<chosen.length;d+=7)points.push(...project(chosen.at(q.side?chosen.length-d:d)));
      c.save();c.setLineDash([6,12]);c.lineDashOffset=-t*33;
      path(c,points,s.preview?'#ffe956':light[s.me],3.7);
      c.restore();
    }
    // Trace an occupied switch only while the consist passes it. The tint follows
    // the actual wheel path and fades with distance, independent of the clock.
    for(const [i,car] of g.trains.entries()){
      if(!committed(car))continue;
      for(const side of [0,1]){
        const d=side===car.side?car.d:remaining(i);
        let fade=clamp((turnout[i][car.via].rear-d)/55,0,1);
        if(side!==car.side)fade*=clamp((d-stop)/44,0,1);
        if(!fade)continue;
        const row=scenery.switches[side][i][car.via];
        c.save();c.globalAlpha=fade;
        for(const rail of row.rails){
          path(c,rail,'#2d2925',2.6);
          path(c,rail,'#fff2c8',1.25);
        }
        path(c,row.bed,shade[i],3.25);
        path(c,row.bed,light[i],2.1);
        c.restore();
      }
    }
    for(const i of [0,1]){
      const car=g.trains[i],p=project(rails(i).at(car.side?rails(i).length-stop-15:stop+15));
      const x=p[0]+(small?14:(car.side?-7:7)),y=p[1]+(small?0:-10);
      const full=!committed(car)&&busy(i,car.via)||car.phase==='hold';
      path(c,[x,y,x,y-15],'#27383b',3);
      box(c,x-4.9,y-27,9.8,17,4.6,'#21323a','#ffe8ae',1.05);
      oval(c,x,y-22,3,3,full?'#ff5531':'#552f28');
      oval(c,x,y-15,3,3,full?'#274737':'#60ff98');
    }
    engine(c,0);engine(c,1);
    if(!reduced)for(let i=0;i<5;i++){
      const x=90+(t*22+54*i)%1220,y=76+Math.sin(i*12.3)*42+Math.sin(t*1.2+i)*6,b=4*Math.sin(t*4.8+i*12);
      path(c,[x-7,y+b+1,x,y+3,x+7,y+b-1],'#31566e92',2.4);
      path(c,[x-7,y+b,x,y+2,x+7,y+b-2],'#ffffed',1.75);
    }
  }
  let motion=null,arrival=-1;
  const paused=()=>s.game.phase==='paused',over=()=>s.game.phase==='over';
  const inspect=()=>s.station>=0&&Math.floor(s.station/2)!==s.me;
  const stationPos=id=>lines[Math.floor(id/2)][0].at(id%2?lines[0][0].length+31:-31);
  function stationFrame(id){
    const i=id>>1,line=rails(i),end=id%2;
    const platform=[-45,112].map(d=>project(line.at(end?line.length+d:-d)));
    const region=[...platform,...[-21,spacing,tail+21].map(d=>project(trainPos(i,d)))];
    const loX=Math.min(...region.map(p=>p[0])),hiX=Math.max(...region.map(p=>p[0]));
    const loY=Math.min(...region.map(p=>p[1])),hiY=Math.max(...region.map(p=>p[1]));
    const z=clamp(Math.min((small?351:1064)/(hiX-loX),(small?281:359)/(hiY-loY)),base,small?1.19:1.53);
    return {x:(loX+hiX)/2,y:(loY+hiY)/2-(small?0:24),z};
  }
  function aimAt(p,z,station=-1){
    focus=-1;arrival=station;
    const [x,y]=project(p);
    const target=arrival>=0?stationFrame(arrival):{x,y,z};
    motion={...target,from:[camera.x,camera.y,zoom],u:0};
    if(reduced){
      camera.x=target.x;camera.y=target.y;zoom=target.z;motion=null;boundCamera();
    }
  }
  function home(){aimAt(small?[640,347]:[640,352],base);s.station=-1;}
  function scaleAt(z,x,y){
    motion=null;focus=-1;arrival=-1;
    const next=clamp(z,base,small?2.45:2.2);
    camera.x+=(x-viewX)*(1/zoom-1/next);
    camera.y+=(y-viewY)*(1/zoom-1/next);
    zoom=next;boundCamera();
  }
  function header(){
    return small?[['score0',80,35,147,55],['score1',230,35,147,55],['pause',334,35,48,49],['reset',391,35,48,49],
      ['pair',92,90,166,43]]:[['score0',106,50,174,62],['score1',290,50,174,62],
      ['pair',1042,47,168,53],['pause',1161,47,52,53],['reset',1229,47,52,53]];
  }
  function controls(){
    const boxes=header();
    if(s.link==='waiting')return boxes.filter(b=>b[0]==='pair').concat([['cancel',w/2,viewY+51,185,48]]);
    if(voting()){
      const mine=!solo()&&s.game.restartBy===s.me,x=w/2,y=viewY+71,dx=small?91:108;
      const choices=[['keep',mine?x:x-dx,y,mine?218:dx*2-12,49]];
      if(!mine)choices.push(['accept',x+dx,y,dx*2-12,49]);
      return boxes.slice(0,2).concat(choices);
    }
    const q=own();
    if(over()||paused())return boxes.concat([['continue',w/2,viewY+59,183,48]]);
    const d=small?44:54;
    for(const [j,id] of ['plus','minus','home'].entries())boxes.push([id,small?277+j*57:w-51,small?90:451+j*(d+6),d,d]);
    boxes.push(['follow',small?363:1175,small?602:657,small?108:146,small?44:54]);
    if(!inspect()){
      for(const [i,id] of ['direct','detour'].entries())boxes.push([id,small?112+i*207:565+i*164,small?663:657,small?197:154,small?52:62]);
    }
    const canCancel=!inspect()&&(s.preview||q.phase==='hold'||q.phase==='wait');
    if(canCancel)boxes.push(['back',small?77:858,small?728:657,small?131:73,small?56:62]);
    boxes.push([!inspect()&&!s.preview&&committed(q)?'transit':'primary',small?(canCancel?284:215):inspect()?933:canCancel?980:941,small?728:657,
      small?(canCancel?271:407):inspect()?242:canCancel?151:228,small?56:62]);
    return boxes;
  }
  function tag(id){
    if(id===4){
      // On phones, the empty water between both spans stays clear of the full train.
      if(small)return screen([640,277]);
      const p=screen(lines[0][1].at(393));
      return [p[0]-63-(zoom-1)*34,p[1]-19];
    }
    if(id===5){
      const [x,y]=screen([641,352]);return [x-(small?72:0),y+(small?0:43)];
    }
    const [x,y]=screen(stationPos(id));
    return [x<-20||x>w+20?-120:clamp(x,small?48:55,w-(small?48:55)),y-((small?(zoom>.75?59:43):58)*Math.max(1,zoom))];
  }
  // Suppress tags where the fixed controls would cover their labels or touch targets.
  const visible=(x,y)=>x>(small?39:45)&&x<w-(small?39:45)&&y>(small?134:99)&&y<(small?550:591)
    &&(small||x<w-139||y<398);
  function hit(p){
    for(const [id,x,y,a,b] of controls())if(Math.abs(p.x-x)<=a/2&&Math.abs(p.y-y)<=b/2)return id;
    if(voting()||over()||paused()||s.link==='waiting'||p.y>(small?568:612)&&p.x>(small?0:185)&&p.x<(small?w:1085))return '';
    for(const id of [4,5,0,1,2,3]){
      const [x,y]=tag(id);
      if(visible(x,y)&&Math.abs(p.x-x)<(small?44:52)&&Math.abs(p.y-y)<22)return 'tag'+id;
    }
    for(const i of [0,1]){
      const [x,y]=screen(trainPos(i,spacing));
      if(Math.hypot(p.x-x,p.y-y+8)<Math.max(29,zoom*43))return 'train'+i;
    }
    for(const i of [0,1,2,3]){
      const [x,y]=screen(stationPos(i));
      if(Math.hypot(p.x-x,p.y-y)<Math.max(26,zoom*43))return 'tag'+i;
    }
    for(const i of [1,0]){
      const l=lines[0][i];
      for(let d=311;d<l.length-308;d+=14){
        const [x,y]=screen(l.at(d));
        if(Math.hypot(x-p.x,y-p.y)<(small?17:20))return i?'detour':'direct';
      }
    }
    return '';
  }
  function choose(action){
    if(action==='pair'||action==='cancel'){connect();return;}
    if(s.link==='waiting')return;
    if(voting()){
      if(action==='keep'||action==='back')issue('keep');
      else if(action==='accept')issue('accept');
      return;
    }
    if(action==='reset'||action==='continue'&&over()){
      const empty=s.game.phase==='ready'&&s.game.builtBy<0;
      issue(solo()&&(empty||over())?'reset':'request');return;
    }
    if(action==='pause'||action==='continue'){
      if(s.game.phase==='ready')say('发车后可暂停');
      else issue('pause');
      return;
    }
    if(over()||paused())return;
    const q=own();
    if(action==='plus'||action==='minus'){
      scaleAt(zoom*(action==='plus'?1.36:1/1.36),viewX,viewY);return;
    }
    if(action==='home'){home();return;}
    if(action==='follow'){choose('train'+s.me);return;}
    if(action==='transit')return;
    if(action.startsWith('score')||action.startsWith('train')){
      const i=+action.slice(-1);
      if(focus===i){home();return;}
      s.station=i*2+s.game.trains[i].side;s.preview=false;
      aimAt(trainPos(i,spacing),small?1.26:1.55);focus=i;return;
    }
    if(action.startsWith('tag')){
      const id=+action.slice(-1);
      if(id<4){
        s.station=id;s.preview=false;
        const train=s.game.trains[id>>1];
        const inbound=train.side!==id%2&&train.phase!=='dock';
        aimAt(stationPos(id),small?1.19:1.53,inbound?id:-1);return;
      }
      action=id===4?'detour':'direct';
    }
    if(action==='back'){
      if(s.preview)s.preview=false;
      else if(!committed(q)&&q.phase!=='dock')issue('recall');
      else home();
      return;
    }
    if(action==='direct'||action==='detour'){
      if(committed(q)){say('车已过岔，下一批再换线');return;}
      s.station=-1;
      s.preview=action==='detour'&&s.game.builtBy<0;
      if(s.preview){
        if(zoom>base*1.1)aimAt([531,268],small?1.23:1.47);
      }else issue(action);
      return;
    }
    if(action==='primary'){
      if(inspect()){home();return;}
      if(s.preview){
        issue('build');s.preview=false;
        if(zoom>base)home();
      }else if(committed(q))return;
      else if(q.phase==='run'||q.phase==='wait')issue('hold');
      else if(q.phase==='back')say('正退回站台');
      else{
        issue('depart');s.station=-1;
        if(zoom>base&&focus<0)home();
      }
      return;
    }
    if(s.preview)s.preview=false;
    else if(s.station>=0)home();
  }
  const contacts=new Map();
  let pinch;
  function locate(p){
    const x=(p.x-viewX)/zoom+camera.x,y=(p.y-viewY)/zoom+camera.y;
    s.aim=small?[640+(y-352)*2,352-(x-640)*.5]:[x,y];
  }
  function down(p){
    contacts.set(p.id,p);
    if(contacts.size===2){
      const [a,b]=[...contacts.values()];
      pinch={d:Math.hypot(a.x-b.x,a.y-b.y),z:zoom};press=null;return true;
    }
    if(contacts.size>1)return false;
    const id=hit(p);
    press={...p,action:id,cx:camera.x,cy:camera.y,drag:false,pan:!id||id.startsWith('tag')||id.startsWith('train')||p.y<(small?565:602)&&['detour','direct'].includes(id)};
    if(press.pan)locate(p);
    return true;
  }
  function move(p){
    if(!contacts.has(p.id))return false;
    if(voting()){
      if(press&&Math.hypot(p.x-press.x,p.y-press.y)>8)press.drag=true;
      return true;
    }
    contacts.set(p.id,p);
    if(contacts.size===2&&pinch){
      const [a,b]=[...contacts.values()];
      scaleAt(pinch.z*Math.hypot(a.x-b.x,a.y-b.y)/Math.max(10,pinch.d),(a.x+b.x)/2,(a.y+b.y)/2);
    }else if(press?.id===p.id){
      const dx=p.x-press.x,dy=p.y-press.y;
      if(Math.hypot(dx,dy)>6)press.drag=true;
      if(press.drag&&press.pan){
        focus=-1;arrival=-1;motion=null;camera.x=press.cx-dx/zoom;camera.y=press.cy-dy/zoom;boundCamera();locate(p);
      }
    }
    return true;
  }
  function up(p,cancelled){
    contacts.delete(p.id);pinch=null;
    if(press?.id!==p.id)return false;
    const start=press;press=null;
    if(!cancelled&&!start.drag&&Math.hypot((p.x??start.x)-start.x,(p.y??start.y)-start.y)<9)choose(start.action);
    return true;
  }
  function blur(){press=null;pinch=null;contacts.clear();hot=null;}
  function key(k,repeat){
    const action={'1':'direct','2':'detour',Enter:'primary',' ':'primary',Escape:'back',Backspace:'back',
      '+':'plus','=':'plus','-':'minus','0':'home',f:'train'+s.me,p:'pause',r:'reset',m:'pair',a:'tag'+(s.me*2),d:'tag'+(s.me*2+1)}[k.length===1?k.toLowerCase():k];
    if(voting()){
      if(!repeat&&k==='Escape')choose('keep');
      if(!repeat&&action==='reset'&&(solo()||s.game.restartBy!==s.me))choose('accept');
      if(!repeat&&action==='pair'&&!solo())choose('pair');
      return !!action||k.startsWith('Arrow');
    }
    if(k.startsWith('Arrow')){
      const val=54/zoom;motion=null;focus=-1;arrival=-1;
      if(k==='ArrowLeft')camera.x-=val;if(k==='ArrowRight')camera.x+=val;
      if(k==='ArrowUp')camera.y-=val;if(k==='ArrowDown')camera.y+=val;
      boundCamera();return true;
    }
    if(!action)return false;
    if(!repeat)choose((paused()||over())&&action==='primary'?'continue':action);
    return true;
  }
  function status(i){
    const q=s.game.trains[i],g=s.game;
    if(g.phase==='over')return companies[g.winner]+'率先交付三批';
    if(g.phase==='paused')return '调度已暂停';
    if(q.phase==='wait')return q.via===g.trains[1-i].via?companies[1-i]+'占线 · 空闲后自动放行':'共用岔口 · 车尾过后自动放行';
    if(q.phase==='hold')return '自动放行已暂停 · 可撤回发车';
    if(q.phase==='back')return '撤回中 · 退回货栈';
    if(q.phase==='dock')return q.count?'+140 已收款 · 可返程':'先送达 3 批货物获胜';
    if(!committed(q))return '进岔前可改线或让行';
    return remaining(i)<=stop?'已过'+routes[q.via]+' · 驶入'+ports[1-q.side]:
      '本趟经'+routes[q.via]+' · 开往'+ports[1-q.side];
  }
  function primaryText(){
    if(inspect())return '回到'+companies[s.me];
    if(s.preview)return s.game.builtBy<0?'确认修桥':'选灯塔线';
    const q=own();
    return {dock:q.count?'返程发车':'发车',hold:'恢复自动放行',wait:'改为手动放行',run:'让行',back:'回站中'}[q.phase];
  }
  function hud(c){
    const q=own(),g=s.game,compact=small;
    const write=(text,x,y,size,color=ivory,weight=700,align='center')=>label(c,text,x,y,size,color,weight,align);
    function plate(x,y,a,b,r,fill,edge=ink,depth=3){
      box(c,x-a/2+1,y-b/2+depth+2,a,b,r,'#0e334733');
      box(c,x-a/2,y-b/2+depth,a,b,r,ink);
      box(c,x-a/2,y-b/2,a,b,r,fill,edge,1.8);
    }
    const hotId=press&&!press.drag?press.action:hot;
    if(s.link==='paired'&&s.other){
      const [x,y]=screen(s.other),color=colors[1-s.me];
      path(c,[x-19,y,x,y-10,x+19,y,x,y+10,x-19,y],color,2.4,color+'35');
      path(c,[x+7,y,x+12,y+16,x+16,y+11,x+23,y+10],'#fff',1.25,color);
      box(c,x+18,y+13,49,22,6,color,'#fff9');write(companies[1-s.me],x+42,y+24,13.4);
    }
    for(const id of [0,1,2,3,4,5]){
      const [x,y]=tag(id),i=id>>1;
      if(!visible(x,y))continue;
      if(id<4){
        const car=g.trains[i],here=car.side===id%2,
          selected=s.station===id||hotId==='tag'+id;
        const W=compact?85:98;
        const pos=screen(stationPos(id));
        if(pos[0]<-23||pos[0]>w+23)continue;
        path(c,[x-6,y+11,x,y+18,x+6,y+11],shade[i],1,colors[i]);
        plate(x,y,W,compact?25:28,6,selected?'#ffde72':colors[i],selected?ink:'#fff5da',1);
        write(ports[id%2]+(i?'盐仓':'林场'),x,y+.6,compact?14:16,selected?ink:'#fffefa',750);
        const age=g.time-car.arrived;
        if(here&&age<1.6){
          // On the top row an upward receipt would disappear under the controls.
          const side=small&&y<188,drift=reduced?0:age;
          const rx=side?x+(x<w/2?1:-1)*(86+drift*4):x;
          const ry=side?Math.max(136,y-drift*3):small?y-30-drift*11:y-25-drift*13;
          plate(rx,ry,side?72:77,26,9,'#167653','#e9ffd5',1);
          write('+'+reward,rx,ry,17,'#ebffb7',830);
        }
      }else{
        const open=g.builtBy>=0,bridge=id===4;
        const selected=bridge?s.preview||q.via===1&&(!committed(q)||occupies(s.me)):!s.preview&&q.via===0&&(!committed(q)||occupies(s.me));
        const occupied=holder(+bridge);
        const title=bridge&&!open?(s.preview?'造价 60':'＋ 修桥'):bridge?'灯塔线':'直桥';
        if(small&&bridge&&!open){
          const p=screen(lines[0][1].at(393));
          path(c,[x,y-11,...lerp(p,[x,y],.22)],'#fff9cd',2);
        }
        plate(x,y,compact?77:91,compact?27:30,13,bridge&&!open?'#ffda65':selected?ink:'#fef6dc',ink,2);
        if(occupied>=0)oval(c,x-(compact?28:34),y,5,5,colors[occupied],ivory,1);
        write(title,x+(occupied>=0?5:0),y+.5,compact?13.5:15.5,selected&&(!bridge||open)?ivory:ink,780);
      }
    }
    const info=inspect()?Math.floor(s.station/2):s.me,car=g.trains[info],
      inspection=s.station>=0&&focus<0,dockName=inspection?ports[s.station%2]:ports[car.side],
      title=s.preview?'灯塔线 · 跨海缺口':inspection?dockName+(info?'盐仓':'林场')+'  ·  '+(s.station%2===car.side?'发货站':'收货站'):
        (info?'盐罐':'木料')+'   '+ports[car.side]+' → '+ports[1-car.side];
    const hint=s.preview?(g.builtBy>=0?'线路已通，无需扣费':'造价 60 · 两席均可通行'):status(info);
    if(!voting()&&!paused()&&!over()&&s.link!=='waiting'){
      if(small){
        box(c,0,569,w,209,0,'#142d40eb');
        path(c,[0,568,w,568],ivory,2);
        write(title,18,593,18.3,ivory,810,'left');
        write(hint,18,618,15.2,car.phase==='wait'?'#ffdd65':'#cfe8e5',680,'left');
      }else{
        plate(640,657,876,92,19,'#153346f7','#fffae7',4);
        write(title,228,641,21.5,ivory,760,'left');
        write(hint,228,673,16.5,car.phase==='wait'?'#ffe174':'#c4e3e5',610,'left');
        if(inspect())write('已送 '+car.count+' 批     余额 '+car.money,626,657,20.5,ivory,720);
      }
      if(inspect()&&small)write('已送 '+car.count+' 批     余额 '+car.money,215,662,20.5);
    }
    if(voting()){
      const mine=g.restartBy===s.me;
      box(c,0,0,w,h,0,'#0e293b6e');
      plate(w/2,viewY,small?399:530,240,20,'#fff9e8');
      write(solo()?'要重新开局吗？':companies[g.restartBy]+'请求重开',w/2,viewY-84,small?22:26,colors[g.restartBy],860);
      write('重开后双方交付归零，余额各恢复 120',w/2,viewY-42,small?15.7:18,ink,740);
      write('在途货单取消'+(g.builtBy<0?'':'，灯塔线拆除'),w/2,viewY-16,small?15:17,ink,650);
      const vote=solo()?'保留本局可继续当前货单':mine?'等待'+companies[1-s.me]+'确认':'拒绝可保留本局';
      write(vote+(paused()?' · 当前已暂停':''),w/2,viewY+17,small?15.2:17,'#546d70',680);
    }else if(over()||paused()||s.link==='waiting'){
      const waiting=s.link==='waiting';
      box(c,0,0,w,h,0,'#1031464a');
      plate(w/2,viewY,small?402:510,191,21,'#fffae9');
      write(waiting?(s.rejoining?'本局已保留，等待'+companies[1-s.me]+'重连':'等待另一位调度员'):paused()?'已暂停':companies[g.winner]+'先抵达',w/2,viewY-55,small?24:28,over()?colors[g.winner]:ink,830);
      write(waiting?(s.rejoining?'另一标签按 M 重新入席，进度将从此处继续':'同一浏览器另开本页，也点「同机双人」'):paused()?'恢复后继续当前货单':g.trains.map((car,i)=>companies[i]+' '+car.count+' 批 · '+car.money).join('     '),w/2,viewY-9,small?16:18,ink);
    }
    for(const [id,x,y,a,b] of controls()){
      const hover=hotId===id,pressed=press?.action===id;
      if(id.startsWith('score')){
        const i=+id.slice(-1),car=g.trains[i],me=s.me===i;
        const tx=x-a/2+9,ty=y-b/2+7;
        plate(x,y,a,b,13,hover?'#ffe4a3':ivory);
        box(c,tx,ty,compact?34:39,b-14,7,colors[i]);
        const cx=tx+(compact?17:19.5);
        box(c,cx-10,y-12,20,20,5,ivory);
        box(c,cx-7,y-9,14,7,2,shade[i]);oval(c,cx-5,y+3,2,2,colors[i]);oval(c,cx+5,y+3,2,2,colors[i]);
        path(c,[cx-5,y+7,cx-9,y+12,cx+9,y+12,cx+5,y+7],ivory,1.6);
        const xx=tx+(compact?42:50);
        write(solo()&&!me?'电脑':me?companies[i]+' · 我':companies[i],xx,y-10,compact?13:15.2,colors[i],850,'left');
        oval(c,xx+5,y+10,5.6,5.6,'#ffc844','#b06c20',1);
        write(car.money,xx+17,y+11,compact?14:16,ink,770,'left');
        write(car.count,x+a/2-(compact?30:37),y,compact?24:29,ink,820);
        write('/3',x+a/2-(compact?13:17),y+5,compact?13:16,'#57707b',720);
      }else if(id==='keep'||id==='accept'){
        const accept=id==='accept';
        plate(x,y+(pressed?2:0),a,b,11,accept?'#ffd24e':hover?'#ffe397':ivory);
        const label=solo()?(accept?'确认重开  R':'保留本局  Esc'):(accept?'同意重开  R':g.restartBy===s.me?'撤回申请  Esc':'拒绝  Esc');
        write(label,x,y+1,small?16.5:18,ink,790);
      }else if(id==='follow'){
        const active=focus===s.me;
        plate(x,y,a,b,12,active?'#ffde72':hover?'#ffe397':ivory);
        const mid=x-a/2+(small?21:28);
        oval(c,mid,y,8.5,8.5,null,ink,1.9);oval(c,mid,y,3.8,3.8,colors[s.me]);
        path(c,[mid-12,y,mid-6,y],ink,2);path(c,[mid+6,y,mid+12,y],ink,2);
        write(active?'回全图':'跟车',x+12,y+.4,small?15.6:18.5,ink,790);
      }else if(id==='transit'){
        const eta=remaining(s.me)/speed;
        write(eta<1?'正在靠站':'约 '+Math.ceil(eta)+' 秒抵达'+ports[1-q.side],x,y-9,small?16:16.5,ivory,730);
        const span=small?327:192;
        box(c,x-span/2,y+9,span,7,3.5,'#476677');
        box(c,x-span/2,y+9,span*q.d/(rails(s.me).length+tail),7,3.5,light[s.me]);
      }else if(id==='direct'||id==='detour'){
        const detour=id==='detour',chosen=s.preview?detour:!committed(q)&&q.via===+detour,newBridge=detour&&g.builtBy<0;
        const owner=holder(+detour),blocked=owner===1-s.me,locked=committed(q);
        const desc=newBridge?'待修 · 60':owner>=0?companies[owner]+(blocked?'占线':'在途'):
          locked?'空闲':busy(s.me,+detour)?'岔口会车':detour?'绕行 · 8 秒':'直达 · 7 秒';
        box(c,x-a/2,y-b/2,a,b,11,chosen?'#fdf6de':hover?'#3f6573':'#28495b',chosen?'#ffdc62':'#6d8793',chosen?2:1.2);
        const tx=x-a/2+19;
        oval(c,tx,y,7.3,7.3,owner>=0?colors[owner]:chosen?colors[s.me]:'#193748',chosen?shade[s.me]:'#a8c1c6',1.4);
        if(chosen)oval(c,tx,y,3.2,3.2,ivory);
        write(routes[+detour],tx+16,y-10,small?16.8:17.2,chosen?ink:ivory,810,'left');
        write(desc,tx+16,y+11,small?14:14.5,chosen?'#4b6267':blocked?'#ffcc7b':'#c9e6e5',660,'left');
      }else{
        const standby=id==='primary'&&!s.preview&&!inspect()&&q.phase==='wait';
        const primary=id==='primary'&&!standby||id==='continue'||id==='cancel',dark=id==='pair'&&!solo();
        plate(x,y+(pressed?2:0),a,b,primary?12:11,dark?ink:hover?'#ffe397':primary?'#ffd24e':ivory,dark?ivory:ink,pressed?0:3);
        if(id==='pair'){
          const txt=solo()?'同机双人':s.link==='waiting'?'退出等待':'已连 · 退出';
          const col=dark?ivory:ink;
          for(const j of [0,1]){
            oval(c,x-58+j*11,y-5,4.2,4.2,dark?'#9ae595':colors[j]);
            box(c,x-64+j*11,y+1,12,8,4,dark?'#9ae595':colors[j]);
          }
          write(txt,x+13,y+.6,small?15.6:17.4,col,790);
        }else if(id==='pause'){
          if(paused())path(c,[x-6,y-9,x+9,y,x-6,y+9],null,1,ink);
          else for(const i of [-1,1])box(c,x+i*5-2.7,y-9,5.4,18,1.4,ink);
        }else if(id==='reset'){
          c.beginPath();c.arc(x,y+1,10,-Math.PI*.78,Math.PI*.86);c.strokeStyle=ink;c.lineWidth=2.8;c.stroke();
          path(c,[x-10,y-10,x-10,y-2,x-2,y-2],ink,2.7);
        }else if(id==='home'){
          for(let j=0;j<4;j++){
            c.save();c.translate(x,y);c.rotate(j*tau/4);path(c,[-3,-10,-10,-10,-10,-3],ink,2.6);c.restore();
          }
          oval(c,x,y,2.8,2.8,ink);
        }else if(id==='plus'||id==='minus'){
          path(c,[x-9,y,x+9,y],ink,3);
          if(id==='plus')path(c,[x,y-9,x,y+9],ink,3);
        }else{
          const text=id==='back'?s.preview?'取消':'撤回发车':id==='cancel'?'继续单人练习':id==='continue'?over()?(solo()?'再来一局':'申请重开'):'继续调度':primaryText();
          write(text,x,y+.5,primary?(small?19:21):standby?17:small?16.4:14.5,ink,820);
        }
      }
    }
    if(s.note&&s.link!=='waiting'&&!voting()){
      const x=w/2,y=small?536:43;
      plate(x,y,small?261:283,38,19,ink,'#fff9d6',1);
      write(s.note,x,y+.5,small?14:16.5);
    }
  }
  function tick(dt){
    if(!reduced&&!voting())t+=dt;
    if(noteTime>0&&(noteTime-=dt)<=0)s.note='';
    if(solo()){
      let left=dt;
      while(left>0&&s.game.phase==='running'){
        const step=Math.min(left,1/60);
        advance(step);left-=step;
      }
    }else if(peer&&!s.me)syncClock();
    if(voting())return true;
    // Keep both ends of a moving consist in view throughout the station pan, including on phones.
    if(arrival>=0&&s.game.trains[arrival>>1].phase==='dock')arrival=-1;
    let target=arrival>=0?stationFrame(arrival):motion;
    if(focus>=0){
      const [x,y]=project(trainPos(focus,spacing));
      target={x,y,z:small?1.26:1.55};
    }
    if(target){
      const [x,y,z]=motion?motion.from:[camera.x,camera.y,zoom];
      if(motion)motion.u=Math.min(1,motion.u+dt/.44);
      const u=motion?motion.u*motion.u*(3-2*motion.u):1;
      zoom=mix(z,target.z,u);camera.x=mix(x,target.x,u);camera.y=mix(y,target.y,u);
      if(motion?.u===1)motion=null;
      boundCamera();
    }
    return true;
  }
  function draw(c){
    if(!land)land=background(c);
    c.fillStyle='#428ca0';c.fillRect(0,0,w,h);
    c.save();c.translate(viewX,viewY);c.scale(zoom,zoom);c.translate(-camera.x,-camera.y);
    c.drawImage(land.canvas,land.left,land.top,land.width,land.height);
    life(c);overlay(c);c.restore();
    hud(c);
  }
  function replay(frame){
    const keys={39:'a',101:'Enter',187:'2',226:'Enter',279:'f',451:'0',537:'d',645:'1',650:'Enter',730:'f',950:'0',1090:'Enter',1262:'f',1440:'0'};
    if(keys[frame])key(keys[frame],false);
    return frame>=1665;
  }
  function describe(){
    const a=s.game.trains;
    return (s.link==='waiting'?'等待同机另一标签':s.link==='paired'?'同机双人':'单人练习')+
      '，我方'+companies[s.me]+'，'+a.map((q,i)=>companies[i]+'交付'+q.count+'批，余额'+q.money+'，'+routes[q.via]).join('，')+
      '，'+(s.game.builtBy<0?'灯塔线未接通':companies[s.game.builtBy]+'已修桥')+'，'+status(s.me)+
      (voting()?(solo()?'，确认重开':'，'+companies[s.game.restartBy]+'请求重开')+'，双方交付归零、余额各恢复120、在途货单取消'+(s.game.builtBy<0?'，':'、灯塔线拆除，')+
        (solo()?'R 确认重开，Esc 保留本局':s.game.restartBy===s.me?'等待对方确认，Esc 撤回申请':'R 同意重开，Esc 拒绝'):s.preview&&s.game.builtBy<0?'，确认修桥扣60':'')+
      (s.rejoining?'，本局已保留，等待重连':'')+(s.note&&!voting()?'，'+s.note:'');
  }
  resize(1280);
  return {get w(){return w;},get h(){return h;},state:s,resize,draw,down,move,up,key,blur,tick,replay,attach,describe,
    hover(p){hot=p?hit(p):null;if(p&&!hot)locate(p);}};
}
