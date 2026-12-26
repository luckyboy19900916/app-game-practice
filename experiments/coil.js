// 绒尾攀架 · An elastic pine marten in a bookbinder's workshop.
// Stage units are art pixels. The camera, all four paws and the two ends of
// the spine use the same coordinates, including when a touch gesture starts.
function coil(store,reduced=false){
  const decks=[
    {l:70,r:267,y:186,name:'装帧桌'},
    {l:267,r:331,y:141,name:'书堆'},
    {l:374,r:454,y:87,name:'线柜'},
    {l:285,r:350,y:34,name:'绒窝'}
  ];
  const reach=96, half=6, rearHeight=8, frontHeight=9, maxSpeed=70, dt=1/120, settle=.62;
  const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
  const dist=(x,y)=>Math.hypot(x,y);
  const approach=(x,y,n)=>x+clamp(y-x,-n,n);
  const here=()=>decks[s.level], next=()=>decks[s.level+1], way=()=>s.level===2?-1:1;
  const edge=()=>way()>0?next().l:next().r;
  const s={},cam={x:0,y:0,k:3},hip={},chest={};
  const spine=Array.from({length:17},()=>({})),tail=Array.from({length:11},()=>({}));
  const paw=Array.from({length:4},()=>({})),history=[],flecks=[];
  let w=1280,h=720,small=false,time,acc,press,goal,step,grip,turn,gate,catchTime,clock,cache;
  let startDir,waiting,pan;
  const bed={drop:0,speed:0,tilt:0,spin:0};
  const keys=new Set();
  const world=p=>({x:cam.x+p.x/cam.k,y:cam.y+p.y/cam.k});
  const screen=(x,y)=>({id:1,x:(x-cam.x)*cam.k,y:(y-cam.y)*cam.k});
  function follow(instant=false){
    // Leave room ahead. While a paw is being aimed the target must not scroll
    // out from under a stationary finger.
    if(!instant&&['reach','grip','recoil','vault'].includes(s.mode))return;
    if(pan&&!instant){
      pan.t=Math.min(1,pan.t+dt/pan.duration);
      const p=ease(pan.t);
      for(const k of ['x','y','k'])cam[k]=mix(pan.from[k],pan.to[k],p);
      if(pan.t===1)pan=null;
      return;
    }
    pan=null;
    const x=s.x,y=here().y;
    // Push in with the first stride. The book fills 14% of the opening
    // and just over 17% at contact. Let the lens relax after the transfer.
    const entry=!reduced&&s.level===0,runIn=ease((x-136)/86);
    const preview=small&&!reduced&&s.level===1?1-ease((x-288)/32):0;
    const zoom=small?1.91+(reduced?0:.51*ease((x-136)/119)-.27*preview):
      reduced?3:entry?2.8+.65*runIn:3.32;
    const rate=entry&&s.mode==='idle'?9:4.7;
    const k=instant?zoom:mix(cam.k,zoom,dt*rate);
    const flip=s.level>=2;
    let ox;
    if(small){
      // A landing on the books should reveal the next ball of thread,
      // including its right edge, before the player walks any farther.
      const centre=clamp(x-w/k*(flip?.64:.36),Math.min(96,x-38),282);
      ox=mix(centre,Math.max(centre,432-w/k),preview);
    }else{
      ox=Math.max(entry?-16:0,x-w/k*(flip?.56:entry?.455:.463));
    }
    const oy=y-h/k*(small?.696:entry?.775+.0115*runIn:.775);
    const speed=instant?1:dt*(reduced?10:rate);
    cam.x=mix(cam.x,ox,speed);cam.y=mix(cam.y,oy,speed);cam.k=k;
    if(Math.abs(cam.x-ox)+Math.abs(cam.y-oy)+Math.abs(k-zoom)<.025)Object.assign(cam,{x:ox,y:oy,k:zoom});
  }
  function resize(width){
    if(small===(width<660))return;
    small=width<660;w=small?430:1280;h=small?800:720;
    follow(true);
  }
  function rest(level,x,dir,instant=true){
    Object.assign(bed,{drop:0,speed:0,tilt:0,spin:0});
    Object.assign(s,{level,x,dir,face:dir,v:0,phase:0,mode:level===3?'won':'idle',aim:null,
      hold:null,load:0,spools:Math.min(2,level),slip:null,notice:'',noteTime:0});
    goal=null;press=null;grip=null;gate=null;turn=step=catchTime=waiting=0;startDir=dir;
    keys.clear();flecks.length=0;
    Object.assign(hip,{x:x-half*dir,y:here().y-rearHeight});
    Object.assign(chest,{x:x+half*dir,y:here().y-frontHeight,vx:0,vy:0,angle:0});
    for(let i=0;i<4;i++)Object.assign(paw[i],{x:(i<2?chest:hip).x+(i%2?-2:2),y:here().y,t:1});
    for(let i=0;i<spine.length;i++){
      const u=i/(spine.length-1);
      Object.assign(spine[i],{x:mix(hip.x,chest.x,u),y:mix(hip.y,chest.y,u),vx:0,vy:0});
    }
    for(const n of tail)Object.assign(n,{x:hip.x,y:hip.y,px:hip.x,py:hip.y});
    animateTail(true);
    if(instant)follow(true);
  }
  function returnTo(level,x,dir,duration){
    // Match the old foot position in the new view. The whole room then
    // settles as one layer, so a standing animal never slides through air.
    const from={x:Math.max(-36,cam.x+x-s.x),
      y:Math.min(319-h/cam.k,cam.y+decks[level].y-here().y),k:cam.k};
    rest(level,x,dir);
    if(!reduced){
      pan={from,to:{...cam},t:0,duration};
      Object.assign(cam,from);
    }
  }
  function restart(initial=false){
    history.length=0;acc=time=clock=0;
    Object.assign(s,{misses:0,undos:0,landing:null,hip,chest,paw,tail,spine,cam,bed});
    if(initial)rest(0,136,1);
    else{returnTo(0,136,1,.32);flash('已重开，金线归位',.98);}
  }
  function flash(note,duration=1.35){s.notice=note;s.noteTime=duration;}
  function undo(){
    if(s.mode==='reach'||s.mode==='grip'||s.mode==='vault'){cancel();return;}
    const last=history.pop();
    if(!last){flash('已在装帧桌');return;}
    returnTo(last.level,last.x,last.dir,.285);
    s.landing=last.landing;s.undos++;flash('退一步，回到'+here().name,1.08);
  }
  function spark(x,y,count,colour){
    if(reduced)return;
    for(let i=0;i<count;i++){
      const a=i*2.4+time, v=14+((i*37)%28);
      flecks.push({x,y,vx:Math.cos(a)*v,vy:-12-Math.abs(Math.sin(a))*v,t:0,life:.27+(i%5)*.064,colour});
    }
  }
  function walk(x){
    if(!['idle','walk'].includes(s.mode))return;
    const margin=s.level?11:16;
    goal=clamp(x,here().l+margin,here().r-margin);
    if(Math.abs(goal-s.x)>.7){s.mode='walk';turn=0;}
    else{goal=null;s.v=0;s.mode='idle';}
  }
  function walkStep(){
    const dx=goal===null?0:goal-s.x, d=Math.sign(dx);
    if(Math.abs(dx)>.7)s.dir=d;
    const dv=d*Math.min(maxSpeed,Math.sqrt(Math.abs(dx)*950));
    s.v=approach(s.v,dv,dt*490);
    s.face=approach(s.face,s.dir,dt*12.5);
    const moving=Math.abs(s.v)/maxSpeed;
    if(Math.abs(dx)<=Math.abs(s.v)*dt+.06){
      if(goal!==null)s.x=goal;
      goal=null;s.v=0;
      if(s.mode==='walk')s.mode='idle';
    }else{
      const margin=s.level?11:16;
      s.x=clamp(s.x+s.v*dt,here().l+margin,here().r-margin);
    }
    step+=Math.abs(s.v)*dt/19;
    const breath=reduced?0:.35*Math.sin(time*3.7), bounce=moving*Math.cos(step*2*tau);
    hip.x=s.x-half*s.face;hip.y=here().y-rearHeight+breath+bounce*.88;
    chest.x=s.x+half*s.face;chest.y=here().y-frontHeight+breath-bounce*.58;
    chest.angle=-.075*moving*Math.cos(step*tau);
    // Diagonal pairs alternate. A sole stays put in world space until lift-off.
    for(let i=0;i<4;i++){
      const f=paw[i],nom=(i<2?chest:hip).x+(i%2?-2:2);
      const lag=(nom-f.x)*s.dir,first=i===0||i===3;
      if(f.t>=1&&(moving<.12?Math.abs(lag)>.55&&paw[i^1].t===1:
          (lag>(first?1.6:4.5)||Math.abs(lag)>7)&&paw[i^1].t===1)){
        f.x0=f.x;f.y0=f.y;f.t=0;
        f.end=clamp(nom+s.v*.163,here().l+2,here().r-2);
      }
      if(f.t<1){
        f.t=Math.min(1,f.t+dt*(moving>.35?8.3:10));
        if(moving<.12)f.end=nom;
        f.x=mix(f.x0,f.end,ease(f.t));
        f.y=mix(f.y0,here().y,f.t)-Math.sin(Math.PI*f.t)*(1.7+moving*1.35);
      }
    }
  }
  function aimAt(p){
    if(s.mode!=='reach'&&s.mode!=='grip'){
      if(!['idle','walk','recoil'].includes(s.mode))return;
      goal=null;keys.clear();s.v=0;s.phase=0;s.notice='';s.noteTime=0;turn=0;
      // Keep the planted rear sole exactly where it is. If a gesture starts
      // mid-stride, tuck the other hind foot alongside it for support.
      startDir=Math.sign(s.face)||s.dir;
      const a=paw[2],b=paw[3];
      if(a.t<1||b.t<1||Math.abs(a.x-b.x)<3){
        if(a.t<b.t)a.x=b.x+4;
        else b.x=a.x-4;
      }
      for(const f of [a,b]){f.t=1;f.y=here().y;}
      hip.x=(a.x+b.x)/2;hip.y=here().y-rearHeight;
      grip=null;waiting=0;
    }
    const deck=next(),d=way(),lip=edge(),margin=small?7:4;
    const over=p.x>=(s.level===2?322:deck.l)&&p.x<=deck.r,near=p.y>=deck.y-(small?13:9)&&p.y<=deck.y+margin;
    // Leave physical room for the rear pair on the landing side of the pivot.
    const px=clamp(p.x,deck.l+(d>0?5:18),deck.r-(d>0?18:5));
    const length=dist(px-hip.x,deck.y-frontHeight-hip.y);
    const far=length>reach||dist(p.x-hip.x,deck.y-here().y)>reach+1;
    const hit=over&&near&&!far;
    const side=over&&p.y>deck.y+margin;
    const gap=(lip-p.x)*d;
    const short=!far&&near&&gap>0&&gap<17?Math.ceil(gap):0;
    s.aim={x:p.x,y:p.y,hit,far,side,px,short};
    if(s.mode==='grip'&&hit&&Math.abs(grip.x-px)<3)return;
    s.mode='reach';s.hold=null;
    if(!hit)grip=null;
    // A direct tap still has to clear the lip. Crossing the side wall from
    // below cannot create a grip. The paw approaches the surface from above.
    if(hit){
      s.dir=d;
      grip={x:px,y:deck.y,d};
      if((chest.x-lip)*d<0&&chest.y>deck.y-10)gate={x:lip-6*d,y:deck.y-14};
    }else{
      gate=null;
      if(Math.abs(p.x-hip.x)>5)s.dir=Math.sign(p.x-hip.x);
    }
  }
  function vault(){
    s.mode='vault';s.phase=0;
    const x=(hip.x-grip.x)*grip.d,y=hip.y-grip.y;
    Object.assign(grip,{angle:Math.atan2(y,x),radius:dist(x,y),feet:paw.slice(2).map(f=>f.x)});
    press=null;keys.clear();
  }
  function cancel(missed=false){
    press=null;keys.clear();goal=null;gate=null;
    if(s.mode==='vault'){
      s.slip={x:hip.x,y:hip.y,cx:chest.x,cy:chest.y,phase:s.phase};
      s.mode='fall';s.phase=0;s.hold=null;s.dir=grip.d;s.face=s.dir;
      flash('松爪了，正在回落');return;
    }
    if(s.mode==='reach'||s.mode==='grip'){
      if(missed){
        s.misses++;
        const tip=s.aim.short?'再往'+(way()>0?'右':'左')+' '+s.aim.short+' 格':
          s.level===2&&s.aim.x<322?'搭在窝旁的空板上':s.aim.far?'先走近一点':
          s.aim.side?'先越过侧边':'把前爪搭在金线旁';
        flash('抓空了，'+tip);
        spark(chest.x,chest.y,4,'#fff2c5');
      }
      s.mode='recoil';s.phase=0;s.hold=null;s.aim=null;
      s.dir=startDir;grip=null;waiting=0;
    }else if(s.mode==='walk'){s.mode='idle';s.v=0;}
  }
  function reachStep(){
    const a=s.aim,d=s.dir,back=s.mode==='recoil';
    const y=here().y,deck=next(),lip=edge(),to=way();
    s.face=approach(s.face,d,dt*16);
    let tx=back?s.x+half*d:a.x-3*d,ty=back?y-frontHeight:Math.min(a.y-3,y-rearHeight);
    if(grip){
      if(gate&&chest.y<deck.y-10)gate=null;
      tx=gate?gate.x:grip.x;ty=gate?gate.y:deck.y-frontHeight;
    }else if(!back&&ty>deck.y-frontHeight&&(tx-lip)*to>-9)tx=lip-9*to;
    const len=dist(tx-hip.x,ty-hip.y)||1;
    if(len>reach){tx=hip.x+(tx-hip.x)*reach/len;ty=hip.y+(ty-hip.y)*reach/len;}
    if(back&&chest.y<deck.y-rearHeight&&(chest.x-lip)*to>-6){ty=deck.y-12;tx=lip-10*to;}
    const k=back?30:42;
    for(const [axis,target] of [['x',tx],['y',ty]]){
      const v='v'+axis;
      chest[v]=clamp(chest[v]+((target-chest[axis])*k*k-1.74*k*chest[v])*dt,-470,470);
      chest[axis]+=chest[v]*dt;
    }
    if(chest.y>deck.y-rearHeight&&(chest.x-lip)*to>-9){chest.x=lip-9*to;chest.vx=0;}
    const ext=dist(chest.x-hip.x,chest.y-hip.y);
    s.load=clamp((ext-12)/(reach-12),0,1);
    const angle=Math.atan2(chest.y-hip.y,Math.abs(chest.x-hip.x));
    chest.angle=mix(chest.angle,(grip&&!gate?-.12:clamp(angle*.8,-1.02,.16)),dt*25);
    const err=dist(chest.x-tx,chest.y-ty);
    const lift=grip&&!gate?clamp(err/12,0,1):1;
    for(let i=0;i<2;i++){
      const f=paw[i],off=(i?-2:2)*d,roll=chest.angle*lift;
      f.x=chest.x+d*(off*Math.cos(roll)-7*Math.sin(roll));
      f.y=Math.min(y,chest.y+off*Math.sin(roll)+frontHeight*Math.cos(roll));
      if((f.x-lip)*to>=0)f.y=Math.min(f.y,deck.y);
    }
    if(grip&&!gate&&err<.51&&chest.y<=deck.y-frontHeight+.25){
      s.mode='grip';s.hold={x:grip.x,y:grip.y,since:time};
      Object.assign(chest,{x:grip.x,y:grip.y-frontHeight,vx:0,vy:0,angle:-.13});
      for(let i=0;i<2;i++)Object.assign(paw[i],{x:grip.x+(i?-2:2),y:grip.y,t:1});
      if(!press)vault();
    }else if(back&&err<.58){
      s.mode='idle';s.load=0;s.face=d;chest.vx=chest.vy=0;
      hip.x=s.x-half*d;hip.y=here().y-rearHeight;
      for(let i=0;i<2;i++)Object.assign(paw[i],{x:s.x+d*half+(i?-2:2),y:here().y,t:1});
    }
  }
  function swingStep(){
    const d=grip.d;
    s.phase=Math.min(1,s.phase+dt/.46);
    const t=s.phase,rollIn=t*t*(2-t)+.54*(1-t)*ease((t-.64)/.36);
    const ang=mix(grip.angle,tau-Math.atan2(rearHeight,2*half),rollIn);
    // The taut spine shortens first. As the moment of inertia drops the
    // hip swings over the planted wrist. The heel opens just before landing.
    const r=mix(grip.radius,23,1-Math.max(0,1-t/.675)**2)
      -(23-dist(2*half,rearHeight))*ease((t-.665)/.335)
      +4.6*Math.sin(Math.PI*clamp((t-.36)/.56,0,1))**2;
    hip.x=grip.x+d*Math.cos(ang)*r;hip.y=grip.y+Math.sin(ang)*r;
    const flip=ease((t-.535)/.218);
    s.face=d*(1-2*flip);s.dir=flip<.5?d:-d;
    chest.x=grip.x-1.7*d*Math.sin(t*tau);
    chest.y=grip.y-frontHeight+1.5*Math.sin(t*tau);
    chest.angle=-.13-.19*Math.sin(Math.PI*t);
    s.load=clamp((r-12)/(reach-12),0,1);
    // The rear toes trail the pelvis below the waist, then sweep around
    // it. Keep the two ankle lengths through inversion rather than pulling
    // both soles into the same point at the centre of the rump.
    const roll=tau*ease((t-.35)/.65)+.57*Math.sin(Math.PI*clamp(t/.54,0,1));
    const scissor=Math.sin(Math.PI*clamp((t-.48)/.37,0,1)),u=ease(t/.12);
    for(let i=2;i<4;i++){
      const f=paw[i],off=i===2?2:-2,r=rearHeight-(i===2?.35:1.55)*Math.sin(t*Math.PI);
      const angle=roll-d*off*.315*scissor;
      f.x=mix(grip.feet[i-2],hip.x+off*Math.cos(angle)-d*r*Math.sin(angle),u);
      f.y=Math.min(here().y,hip.y+r*Math.cos(angle)+off*d*Math.sin(angle));
      if((f.x-edge())*d>=0)f.y=Math.min(f.y,grip.y);
    }
    if(t<1)return;
    history.push({x:s.x,level:s.level,dir:startDir,landing:s.landing});
    s.landing={x:grip.x,y:grip.y,inset:Math.abs(grip.x-edge())};
    s.x=grip.x+d*half;s.dir=s.face=-d;s.level++;s.spools=Math.min(s.level,2);
    s.aim=s.hold=null;s.phase=s.load=0;s.mode=s.level===3?'won':'idle';
    s.notice='';s.noteTime=0;catchTime=.82;turn=reduced?0:settle;
    chest.vx=chest.vy=0;step=0;
    if(s.mode==='won'&&!reduced){
      // Off-centre touchdown excites both the vertical and rotational springs.
      bed.speed=47;bed.spin=(s.x-317)*.19;
    }
    spark(hip.x,here().y,4,'#fff1c8');
    for(let i=0;i<4;i++){
      const f=paw[i];f.y=here().y;f.t=1;
      if(i<2)f.x=grip.x+(i?-2:2);
    }
    grip=null;
    // Keep the ledge still through the heel strike and the first rebound.
    // Reframe only after the load has transferred, before the next gesture.
    const from={...cam};
    follow(true);
    if(!reduced){
      const duration=small?.36:.48;
      pan={from,to:{...cam},t:-.18/duration,duration};
      Object.assign(cam,from);
    }
  }
  function fallStep(){
    s.phase=Math.min(1,s.phase+dt/.41);
    const a=s.slip,t=s.phase,u=ease(t*1.35),v=t*t;
    hip.x=mix(a.x,s.x-half*s.dir,u);hip.y=mix(a.y,here().y-rearHeight,v)-5*Math.sin(t*Math.PI);
    chest.x=mix(a.cx,s.x+half*s.dir,u);chest.y=mix(a.cy,here().y-frontHeight,v);
    for(let i=0;i<4;i++){
      const root=i<2?chest:hip;
      paw[i].x=root.x+(i%2?-2:2);paw[i].y=root.y+(i<2?frontHeight:rearHeight);
    }
    if(t===1){rest(s.level,s.x,startDir,false);turn=reduced?0:settle;flash('松爪后自动回到'+here().name);}
  }

  function bendSpine(){
    const dx=chest.x-hip.x,dy=chest.y-hip.y, n=spine.length-1;
    const vaulting=s.mode==='vault',rock=vaulting?Math.sin(s.phase*Math.PI):0;
    const bow=1.1*(1-s.load)+rock*3, wave=rock*3.5;
    // When the belly would cut through the book corner, route the chain
    // around it. Split by arc length so the vertebrae keep even spacing.
    const d=way(), deck=next(),cx=deck&&edge()-d*4,cy=deck&&deck.y-5;
    const part=deck?(cx-hip.x)/dx:0;
    const around=part>0&&part<1&&dy*part+hip.y>cy&&dx*d>0;
    const leg=around?dist(cx-hip.x,cy-hip.y):0;
    const length=around?leg+dist(chest.x-cx,chest.y-cy):dist(dx,dy);
    const max=(length*1.03+bow*1.2+wave*1.4)/n;
    for(let i=0;i<=n;i++){
      const b=spine[i],u=i/n;
      let tx=hip.x+dx*u,ty=hip.y+dy*u;
      if(around){
        const t=u*length;
        if(t<leg){tx=mix(hip.x,cx,t/leg);ty=mix(hip.y,cy,t/leg);}
        else{tx=mix(cx,chest.x,(t-leg)/(length-leg));ty=mix(cy,chest.y,(t-leg)/(length-leg));}
      }
      ty-=Math.sin(u*Math.PI)*bow+Math.sin(u*tau)*wave;
      if(i===0||i===n){b.x=tx;b.y=ty;continue;}
      b.vx=b.vx*.48+(tx-b.x)*.36;b.vy=b.vy*.48+(ty-b.y)*.36;
      b.x+=b.vx;b.y+=b.vy;
    }
    for(let k=0;k<4;k++)for(let j=1;j<=n;j++){
      const i=k%2?n-j+1:j,a=spine[i-1],b=spine[i];
      const x=b.x-a.x,y=b.y-a.y,len=dist(x,y);
      if(len<=max)continue;
      const excess=(len-max)/len*(i===1||i===n?1:.5);
      if(i!==1){a.x+=x*excess;a.y+=y*excess;}
      if(i!==n){b.x-=x*excess;b.y-=y*excess;}
    }
  }
  function animateTail(reset=false){
    // Verlet chain with angular springs. The tip reacts several ticks after
    // a reversal. Preserve segment lengths even during a fast vault.
    const wave=reduced?0:Math.sin(time*4.4);
    const speed=Math.abs(s.v)/maxSpeed, moving=s.mode==='vault';
    const d=s.face,t=moving?s.phase:0;
    const flip=Math.sin(t*Math.PI),age=settle-turn;
    const flick=turn?-1.24*Math.sin(age*19)*Math.exp(-4.3*age):0;
    const curl=Math.min(1,1-speed*.68+wave*.09);
    const arc=speed*(.47+.28*Math.sin(step*tau));
    let px=hip.x-3*d,py=hip.y-1-2.25*flip;
    const floor=here().y;
    for(let i=0;i<tail.length;i++){
      const b=tail[i],u=i/(tail.length-1);
      const angle=.13+curl*(.43+2.67*u*u)-arc+(.17*wave+.2*Math.sin(time*6-i*.42))*u*(reduced?0:1);
      let dx=-Math.cos(angle+flick*u*.64)*d,dy=-Math.sin(angle+flick*u*.64)-.15;
      if(moving){
        dx-=grip.d*.52*Math.sin(2*t*Math.PI);
        dy-=flip*(1.42-.58*u);
      }
      const length=1.81,inv=length/(Math.hypot(dx,dy)||1);
      const gx=px+dx*inv,gy=py+dy*inv;
      const fx=b.x,fy=b.y,k=.21-.133*u+flip*.26*(1-u);
      b.x=reset?gx:fx+(fx-b.px)*.65+(gx-fx)*k;
      b.y=reset?gy:fy+(fy-b.py)*.65+(gy-fy)*k+.015;
      b.px=reset?gx:fx;b.py=reset?gy:fy;
      const len=dist(b.x-px,b.y-py)||1;
      b.x=px+(b.x-px)*length/len;
      b.y=Math.min(floor-3,py+(b.y-py)*length/len);
      if(moving&&(b.x-edge())*grip.d>0)b.y=Math.min(b.y,grip.y-3);
      px=b.x;py=b.y;
    }
  }
  function tick(delta){
    const wasMoving=s.mode!=='idle'&&s.mode!=='won'||catchTime>0||turn>0||s.noteTime>0||paw.some(f=>f.t<1);
    const oldX=cam.x,oldY=cam.y;
    acc+=Math.min(.1,delta);
    while(acc+1e-8>=dt){
      acc-=dt;time+=dt;
      if(!reduced)clock+=dt;
      s.noteTime=Math.max(0,s.noteTime-dt);if(!s.noteTime)s.notice='';
      turn=Math.max(0,turn-dt);catchTime=Math.max(0,catchTime-dt);
      if(s.mode==='idle'||s.mode==='walk'){
        walkStep();
        if(turn){
          // Absorb the heel strike through the knees with both pairs locked.
          // The shoulders settle later and the head tips to look back down.
          const age=settle-turn,dip=Math.sin(22*age)*Math.exp(-6*age);
          hip.y+=3.8*dip;hip.x-=s.dir*1.6*dip;
          chest.y+=2.35*Math.sin(16*age)*Math.exp(-5.4*age);
          chest.x+=s.dir*(1.3*dip+.8*Math.sin(age*7)*turn/settle);
          chest.angle+=mix(-.13,.225,ease(age/.135))*(1-ease((age-.34)/.28));
        }
      }else if(s.mode==='reach'||s.mode==='recoil'){
        reachStep();
        if(s.mode==='reach'&&!press&&!s.aim.hit&&(waiting+=dt)>.16)cancel(true);
      }
      else if(s.mode==='grip'&&!press)vault();
      else if(s.mode==='vault')swingStep();
      else if(s.mode==='fall')fallStep();
      else if(s.mode==='won'){
        bed.speed-=(460*bed.drop+12*bed.speed)*dt;
        bed.spin-=(345*bed.tilt+11*bed.spin)*dt;
        bed.drop+=bed.speed*dt;bed.tilt+=bed.spin*dt;
        // Once the first skein is down, turn on the board to face the nest.
        if(!reduced&&catchTime<.35){
          if(s.x<333){goal=333;s.dir=1;}
          else s.dir=-1;
          walkStep();
        }
      }
      bendSpine();animateTail();follow();
      for(let i=flecks.length-1;i>=0;i--){
        const a=flecks[i];a.t+=dt;
        a.x+=a.vx*dt;a.y+=a.vy*dt;a.vy+=90*dt;
        if(a.t>a.life)flecks.splice(i,1);
      }
    }
    return !reduced||wasMoving||oldX!==cam.x||oldY!==cam.y;
  }
  function buttons(){
    const b=small?50:58,p=small?12:19;
    return [
      {id:'undo',x:w-p-b*1.5-8,y:p+b/2,r:b/2},
      {id:'restart',x:w-p-b/2,y:p+b/2,r:b/2},
      {id:'again',x:w/2,y:h-(small?86:66),r:small?75:100}
    ];
  }
  function buttonAt(p){
    return buttons().find(b=>((b.id==='again'&&s.mode==='won')||(b.id!=='again'&&s.level>0))&&
      Math.abs(p.x-b.x)<=b.r&&Math.abs(p.y-b.y)<=(b.id==='again'?27:b.r))?.id;
  }
  function steer(p){
    const pos=world(p);
    if(s.mode==='reach'||s.mode==='grip'||pos.y<here().y-(small?20:18))
      aimAt(pos);
    else walk(pos.x);
  }
  function down(p){
    if(press)return false;
    pan=null;
    const button=buttonAt(p);
    if(!button&&(s.mode==='won'||s.mode==='fall'))return false;
    if(!button&&s.mode==='vault'){cancel();return true;}
    press={id:p.id,x:p.x,y:p.y,button};
    if(!button){
      keys.clear();
      if(s.mode==='recoil'){s.mode='reach';s.aim={};}
      const q=world(p);
      if((s.mode==='idle'||s.mode==='walk')&&dist(q.x-chest.x,q.y-chest.y+4)<10){
        goal=null;s.mode='idle';s.v=0;
      }else steer(p);
    }
    return true;
  }
  function move(p){
    if(!press||press.id!==p.id)return false;
    if(press.button)return true;
    press.x=p.x;press.y=p.y;steer(p);return true;
  }
  function up(p,cancelled=false){
    if(!press||press.id!==p.id)return false;
    const b=press.button;
    // The comparison shell releases demonstration pointers with only an id.
    // Drop ownership while retaining the exact pose for a fresh finger.
    if(!cancelled&&p.x===undefined){press=null;return true;}
    if(!b&&!cancelled&&(p.x!==press.x||p.y!==press.y))move(p);
    press=null;
    if(b){
      if(!cancelled&&buttonAt(p)===b){if(b==='undo')undo();else restart();}
    }else if(cancelled)cancel();
    else if(s.mode==='grip')vault();
    else if(s.mode==='reach'&&!s.aim.hit&&s.load>.14)cancel(true);
    return true;
  }
  function key(k,repeat=false){
    k=k.toLowerCase();
    pan=null;
    if(k==='r'){if(!repeat)restart();return true;}
    if(k==='z'){if(!repeat)undo();return true;}
    if(k==='escape'||k==='arrowdown'){if(!repeat)cancel();return true;}
    if(k==='arrowleft'||k==='arrowright'){
      if(s.mode==='won'||s.mode==='fall'||s.mode==='vault')return false;
      if(s.mode==='reach'||s.mode==='grip')cancel();
      if(s.mode!=='recoil'){
        keys.add(k);walk(k==='arrowleft'?here().l:here().r);
      }
      return true;
    }
    if(!['arrowup',' ','enter'].includes(k))return false;
    if(repeat)return true;
    if(s.mode==='won'){restart();return true;}
    if(s.mode==='vault'||s.mode==='fall')return true;
    if(s.mode==='grip'){vault();return true;}
    if(s.mode==='reach'&&k===' '&&!press){if(!s.aim.hit)cancel();return true;}
    const p=screen(edge()+way()*10,next().y);
    if(press){move({...p,id:press.id});up({...p,id:press.id});}
    else if(s.mode==='reach'){aimAt(world(p));if(!s.aim.hit)cancel(true);}
    else{down(p);up(p);}
    return true;
  }
  function release(k){
    k=k.toLowerCase();
    if(!keys.delete(k))return;
    if(keys.size)walk(keys.has('arrowleft')?here().l:here().r);
    else if(s.mode==='walk')walk(s.x+Math.sign(s.v)*Math.max(4,s.v*s.v/960));
  }
  function blur(){
    if(press?.button){press=null;return;}
    if(press||keys.size||s.mode==='grip'||s.mode==='reach')cancel();
  }
  function describe(){
    const action={idle:'站稳',walk:'行走',reach:'后脚撑住，前爪伸出',grip:'前爪搭稳，松开翻身',
      recoil:'收回前爪',vault:'前爪承重，后脚翻越',fall:'松爪回落',won:'带回两卷金线，回到绒窝'}[s.mode];
    return here().name+'，'+action+'，朝'+(s.dir>0?'右':'左')+'，金线 '+s.spools+'/2'+
      (s.landing&&s.mode==='idle'?'，上次落爪距台沿 '+Math.round(s.landing.inset)+' 格':'')+
      (s.mode==='reach'&&s.aim.short?'，再往'+(way()>0?'右':'左')+' '+s.aim.short+' 格':'')+
      (s.notice?'，'+s.notice:'');
  }
  function replay(f){
    // One continuous drag, then a short miss, a run across the books, and
    // the return to the left. All targets pass through the real hit tests.
    const drag=(start,points)=>{
      const t=f-start,last=points.at(-1);
      if(t<0||t>last[0])return;
      if(!t){down(screen(points[0][1],points[0][2]));return;}
      let i=1;while(points[i][0]<t)i++;
      const a=points[i-1],b=points[i],u=(t-a[0])/(b[0]-a[0]);
      const p=screen(mix(a[1],b[1],u),mix(a[2],b[2],u));
      move(p);if(t===last[0])up(p);
    };
    drag(17,[[0,146,180],[14,170,184],[62,218,182],[79,225,185],[94,225,185],[99,225,170],
      [109,249,133],[118,270,96],[123,270,94],[132,275,116],[137,280,140],[146,280,141]]);
    drag(223,[[0,287,136],[15,337,82],[26,346,75],[29,346,75]]);
    drag(291,[[0,294,138],[26,321,139],[41,323,140],[54,361,61],
      [60,376,65],[68,384,87],[78,384,87]]);
    drag(442,[[0,389,83],[13,363,20],[21,341,16],[30,338,34],[42,338,34]]);
    return f>=601;
  }


  // Pixel brush. All scenery below is painted once into a small indexed-size
  // surface; the foreground is re-composed from the live skeleton each frame.
  let ink,seed;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(rnd()*a.length)];
  const rect=(x,y,b,h,col)=>{
    ink.fillStyle=col;
    ink.fillRect(Math.round(x),Math.round(y),Math.round(b),Math.round(h));
  };
  function disc(x,y,rx,ry,col){
    x=Math.round(x);y=Math.round(y);
    for(let i=-Math.floor(ry);i<=ry;i++){
      const dx=Math.round(rx*Math.sqrt(1-(i/(ry+.24))**2));
      rect(x-dx,y+i,2*dx+1,1,col);
    }
  }
  function line(x,y,a,b,col,n=1){
    const steps=Math.max(1,Math.ceil(Math.max(Math.abs(a-x),Math.abs(b-y))));
    for(let i=0;i<=steps;i++)rect(mix(x,a,i/steps)-n/2+.5,mix(y,b,i/steps)-n/2+.5,n,n,col);
  }
  function art(rows,palette,x,y,flip=1){
    for(let j=0;j<rows.length;j++)for(let i=0;i<rows[j].length;i++){
      const col=palette[rows[j][i]];
      if(col)rect(x+flip*i,y+j,1,1,col);
    }
  }
  function glow(x,y,r,colour){
    const g=ink.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,colour);g.addColorStop(1,'#ffecab00');
    rect(x-r,y-r,r*2,r*2,g);
  }
  const dark='#482b30',wood='#925339',light='#e7a458',shine='#ffd990';
  const leaves=['#5f6b49','#79834f','#98a055','#bec06a'];
  function vine(x,y,h,palette=leaves){
    let u=x;
    for(let i=0;i<h;i+=3){
      const a=u+Math.round(rnd()*4)-2;
      line(u,y+i,a,y+i+3,palette[0]);
      const d=(i/3)%2?1:-1,l=Math.round(3+rnd()*3);
      if(rnd()>.13){
        line(a,y+i,a+l*d,y+i+3,palette[0],2);
        line(a+d,y+i,a+l*d,y+i+2,palette[1],2);
        line(a+d,y+i-1,a+(l-1)*d,y+i+1,pick(palette.slice(2)));
        if(rnd()<.42)rect(a+3*d,y+i,1,1,palette[3]);
      }
      u=a;
    }
  }
  function timber(x,y,b,h,darkFace=false){
    rect(x,y,b,h,ramp(ink,y,h,darkFace?['#a26042','#7c4133','#754035']:
      ['#cb8552','#ae6244','#9d543a']));
    for(let i=0;i<b*h/20;i++){
      const xx=Math.floor(x+rnd()*b),yy=y+Math.floor(rnd()*h);
      rect(xx,yy,Math.min(x+b-xx,2+rnd()*22),1,pick(['#fdd6912b','#68273828','#43223223','#ffe6ab24']));
    }
    rect(x,y,b,1,darkFace?'#cc874a':light);
    rect(x,y+h-1,b,1,darkFace?'#592f2f':'#783d32');
    rect(x,y,1,h,'#ffc57166');rect(x+b-1,y,1,h,'#42273755');
  }
  function nail(x,y){
    rect(x-1,y-1,3,3,'#562e2e');rect(x-1,y-1,2,2,'#b67339');
    rect(x-1,y-1,1,1,'#ffda82');
  }
  function windowLight(){
    // Apricot roofs and a stand of aspens beyond the frosted sash.
    rect(-24,-75,94,199,'#9b6950');
    rect(-24,-75,90,195,ramp(ink,-10,132,['#9ec2b8','#f7e0ab','#ffe2a6']));
    disc(38,51,18,18,'#fff5b4');
    for(let i=0;i<20;i++){
      const x=rnd()*52,y=3+rnd()*65;
      rect(x-12,y,18+rnd()*7,1,'#fff9d697');rect(x-3,y-1,9,1,'#fff9d68b');
    }
    for(let i=0;i<7;i++){
      const x=i*15-24,y=82+Math.floor(rnd()*20);
      rect(x-8,y,17,38,pick(['#edc586','#f3d09a','#e9b888']));
      for(let j=0;j<10;j++)rect(x-j,y-10+j,j*2+1,1,i%2?'#d18b66':'#cf9366');
      rect(x-6,y-9,3,6,'#cf8e68');rect(x-6,y+5,3,5,'#c4937b');
      rect(x+1,y+5,3,5,'#c4937b');rect(x-3,y-5,3,4,'#a27e69');
    }
    for(let i=0;i<950;i++){
      const x=Math.floor(rnd()*69-4),y=Math.floor(rnd()*155-30);
      if(x>18+13*Math.cos(y*.14)&&y<105-x*.24)continue;
      rect(x,y,1+rnd()*5,1+rnd()*4,pick(['#a6ab69','#a8b577','#d2c773','#dfd87d','#dedb88','#f4e589']));
    }
    glow(45,53,56,'#fff9c6af');
    for(const x of [15,43,64]){
      rect(x-2,-72,5,193,'#a26a43');rect(x-2,-72,2,193,'#df9f59');rect(x+2,-72,1,193,'#ffe49b');
    }
    for(const y of [5,55,96]){
      rect(-22,y,91,5,'#956648');rect(-22,y,91,2,'#dd9b55');rect(-22,y+4,91,1,'#ffe294');
    }
    timber(66,-72,8,194);timber(-25,119,107,7);timber(0,126,77,4,true);
    rect(66,-72,1,192,'#ffe79d');rect(70,-72,1,192,'#673c32');
    rect(-22,118,104,1,'#ffe699');rect(0,130,79,3,'#70362e46');
    // Stoneware jug and cuttings.
    for(let i=0;i<15;i++){
      const a=rnd()*40-9,b=72+rnd()*26;
      line(21,113,a,b,'#67774c');
      disc(a,b,3,4,pick(leaves));rect(a-1,b-2,1,3,'#dfd97699');
    }
    disc(18,108,11,10,'#766044');disc(18,108,10,9,'#b06a42');
    disc(15,107,6,9,'#cf8249');rect(11,97,15,4,'#8e543a');rect(10,96,17,2,light);
    rect(10,106,17,2,'#eabd76');rect(11,103,2,2,shine);rect(12,117,13,2,'#894535');
    for(let i=0;i<4;i++)vine(i*8+2,117,20+rnd()*34);
    // Flat-woven curtain, a lit edge and a row of embroidered stitches.
    for(let j=-80;j<75;j++){
      const x=22-Math.floor((j+80)*.14)+Math.round(Math.sin(j*.1)*2);
      rect(-18,j,x+18,1,'#ba6951');rect(x-5,j,4,1,'#d7895e');
      rect(x-10,j,3,1,'#99574a');rect(x,j,1,1,'#f3bb79');
      if(j%4===0)rect(x-3,j,1,2,'#fada94');
    }
  }
  function directions(x,y,up){
    // Thumbtacked sketch on handmade paper, with tongue-and-groove corners.
    rect(x+2,y+3,53,36,'#673a3236');rect(x-1,y,54,36,'#b27b51');
    rect(x,y,52,35,ramp(ink,y,35,['#f5d399','#ebc695','#e2b483']));
    rect(x+1,y+1,50,1,'#ffecb289');
    for(let i=0;i<92;i++)rect(x+rnd()*50,y+2+rnd()*31,1+rnd()*2,1,pick(['#98523912','#fff5cd38']));
    for(let j=0;j<6;j++)rect(x+46+j,y+29-j,6-j,1,'#b5794e');
    line(x+46,y+29,x+51,y+24,'#ffe5ab',2);
    for(let i=0;i<6;i++)rect(x+4+i*6,y+31,3,1,'#a8765654');
    const inked='#775044',sx=x+(up?8:11),sy=y+24;
    rect(x+4,sy+3,41,1,'#af7954');
    if(up){
      rect(x+28,y+15,17,3,'#9f7753');rect(x+30,y+18,13,4,'#c09362');
      rect(x+28,y+22,17,3,'#b78353');rect(x+29,y+14,15,1,'#775845');
      rect(x+32,y+13,4,1,'#ffde72');
    }
    const tx=up?x+28:sx+8,ty=up?y+10:sy-3;
    line(sx,sy,tx,ty,inked,3);
    rect(sx-1,sy,1,3,inked);rect(sx+2,sy,1,3,inked);
    line(sx-1,sy,sx-4,sy-2,inked,2);rect(sx-5,sy-5,2,3,inked);rect(sx-4,sy-6,2,2,'#bb754d');
    rect(tx-2,ty-4,7,5,inked);rect(tx-2,ty-5,2,2,inked);rect(tx+2,ty-5,2,2,inked);
    rect(tx+2,ty-3,1,1,'#fff5c3');rect(tx+4,ty-1,2,1,'#f6d794');
    line(tx+1,ty+1,tx+2,ty+4,inked);line(tx-2,ty+1,tx-1,ty+4,inked);
    const sy2=up?y+7:y+19,px=x+40;
    const red='#b35740';
    if(up){
      for(let i=0;i<4;i++)line(x+8+i*3,y+17-i*3,x+9+i*3,y+16-i*3,red);
      line(x+15,y+7,x+19,y+7,red);line(x+19,y+7,x+19,y+11,red);
    }else{
      for(let i=0;i<4;i++)rect(x+26+i*3,sy2,2,1,red);
      line(px-5,sy2-2,px-3,sy2,red);line(px-5,sy2+2,px-3,sy2,red);
    }
    art(['d...','dd..','ddd.','dddd','dd..','..d.'],{d:red},px,sy2-2);
    disc(x+25,y+2,2,2,'#ad593b');rect(x+24,y+1,2,2,'#e88d46');rect(x+24,y+1,1,1,'#ffe794');
  }
  function spool(x,y,col,lum){
    rect(x-5,y-12,11,11,'#84472e');rect(x-6,y-12,13,2,wood);
    rect(x-6,y-13,13,1,shine);rect(x-6,y-11,13,1,'#65332c');
    rect(x-5,y-10,11,8,col);
    for(let j=0;j<4;j++)rect(x-4,y-10+j*2,8,1,lum);
    rect(x-3,y-9,2,7,'#ffefb253');rect(x+4,y-10,1,8,'#41253765');
    rect(x-6,y-2,13,2,'#743b32');rect(x-6,y-2,12,1,light);
  }
  function props(){
    // Workbench at the left of the walkable strip.
    rect(-40,151,108,36,'#5936373f');timber(-40,148,106,38,true);
    timber(-32,145,101,5);timber(-8,154,56,28);
    rect(1,158,43,18,'#834336');timber(2,159,41,16);
    disc(22,169,4,3,'#583033');disc(22,167,4,3,'#b6793f');disc(21,166,2,1,shine);
    spool(36,145,'#b35b42','#d6784f');spool(52,145,'#32645d','#6d9883');
    spool(8,145,'#b47140','#e6ac64');
    vine(5,132,34);vine(14,132,23);
    // Shelves near the rafters come into frame on the second ascent.
    for(const y of [-187,-98]){
      for(let i=0;i<3;i++){
        const x=86+i*180;
        rect(x+4,y+3,146,11,'#56323439');rect(x+8,y+7,4,8,'#a25839');
        rect(x+128,y+7,4,8,'#a25839');timber(x,y,142,7);
        let x1=x+5;
        for(let j=0;j<8;j++){
          const h=14+Math.floor(rnd()*17),b=4+Math.floor(rnd()*7);
          rect(x1,y-h,b,h,'#703e35');
          rect(x1+1,y-h+1,b-1,h-2,pick(['#905343','#687661','#af784b','#895045','#607367']));
          rect(x1+2,y-h+3,b-3,1,'#e4b575');
          rect(x1+2,y-5,b-3,1,'#e4b575');rect(x1+1,y-h+2,1,h-3,'#f5cf842c');
          x1+=b;
        }
        if((y===-98)!==(i%2===0)){
          spool(x+85,y,'#b86746','#ca8054');spool(x+100,y,'#53786a','#759984');
        }else{
          rect(x+80,y-21,24,21,'#754239');timber(x+81,y-20,22,19);
          rect(x+82,y-16,20,3,'#a05a3f');nail(x+92,y-13);
          rect(x+83,y-8,16,5,'#e2af6f');rect(x+85,y-6,10,1,'#975143');
        }
        if((y===-187?2:0)===i){
          spool(x+122,y,'#92664f','#ca8f5d');continue;
        }
        rect(x+113,y-15,17,15,'#a45a39');rect(x+111,y-15,21,4,'#c5794b');
        for(let j=0;j<4;j++)vine(x+117+j*4,y-22,27+rnd()*23);
      }
    }
    // A winding frame and copper guide wheels at the ends of the hanging bed.
    for(const x of [290,345]){
      timber(x-3,-94,6,9,true);
      disc(x,-84,5,5,'#774235');disc(x,-84,4,4,'#d7984f');
      disc(x,-84,3,3,'#9b5535');nail(x,-84);
    }
    // A tall rack of book cloth to the right, with a folded length draped over the rail.
    timber(504,-133,89,321,true);
    for(let i=0;i<4;i++){
      const y=-95+i*75;
      rect(511,y-29,74,63,'#562e30');
      for(let j=0;j<4;j++){
        const x=515+j*17,h=39+Math.floor(rnd()*19);
        rect(x,y+30-h,15,h,pick(['#884639','#8f683f','#6c5a51','#4a605b']));
        rect(x+2,y+31-h,4,h-1,'#ffd77c2c');rect(x+1,y+29-h,12,2,'#bc935e');
        rect(x+1,y+19,13,6,'#c79d62');rect(x+3,y+21,9,1,'#724636');
      }
      timber(502,y+30,94,6);
    }
    for(let i=0;i<6;i++)vine(509+i*7,-70,18+rnd()*55);
    timber(601,-203,15,391,true);
    for(const x of [128,468]){
      const y=x===468?32:-49;
      rect(x-13,y,31,3,'#a46748');nail(x-11,y+1);nail(x+15,y+1);
      if(x===468){
        // Three skeins of dyed thread hanging from the rack.
        for(const [offset,len,tint,lit] of [[-8,20,'#994535','#ee9a53'],[1,29,'#447468','#85af83'],[10,24,'#935634','#d8914b']]){
          const u=x+offset;
          line(u,y+2,u,y+8,'#875437');disc(u,y+8,3,4,tint);
          disc(u,y+8,1,2,'#d59d75');
          for(let j=-2;j<=2;j++)line(u+j,y+10,u+j*1.6,y+len-Math.abs(j),j===-1?lit:tint);
          rect(u-3,y+11,7,2,'#735340');rect(u-3,y+11,6,1,'#e1af65');
          nail(u,y+2);
        }
        continue;
      }
      // A pair of brass shears and a small set square.
      for(const d of [-1,1]){
        disc(x+d*4,y+7,4,5,'#88523f');disc(x+d*4,y+7,3,4,'#cb8e4d');
        disc(x+d*4,y+7,2,3,'#dfa879');
        line(x+d*3,y+11,x-d*6,y+28,'#856254',2);
        line(x+d*2,y+14,x-d*6,y+28,'#ead198');
      }
      nail(x,y+15);rect(x+12,y+2,5,31,'#af774a');rect(x+13,y+3,3,29,'#e0ab69');
      for(let i=0;i<9;i++)rect(x+12,y+5+i*3,i%3?2:3,1,'#976443');
    }
  }


  function worktop(){
    // End grain and a bevel on the front edge of the binding table.
    rect(-40,186,720,154,'#774030');
    let x=-40;
    while(x<672){
      const b=17+Math.floor(rnd()*22);
      const base=pick(['#ad6041','#a45a3d','#ab6341','#b66c45','#ac6541','#b16b43']);
      rect(x,190,b,151,base);rect(x,190,1,151,'#6c372e66');rect(x+1,190,1,151,'#e5945566');
      const u=x+Math.floor(rnd()*(b-10))+6,v=206+Math.floor(rnd()*78);
      for(let j=2;j<b-1;j++){
        const a=x+j,col=pick(['#74362e33','#ffc67825','#853c3325','#e7a76432','#62313212']);
        for(let i=190;i<322;i+=2){
          const ax=Math.abs(a-u),ay=Math.abs(i-v);
          const warp=Math.sign(a-u)*Math.min(5,Math.max(0,6-ax*.38-ay*.21));
          if(rnd()<.8)rect(a+warp+Math.sin(j*.7+i*.07)*.8,i,1,2,col);
        }
      }
      if(rnd()<.62){
        disc(u,v,3,7,'#6e362f40');disc(u,v-1,2,6,'#e8915455');
        disc(u,v,1,4,'#602e3177');
      }
      if(rnd()<.8){
        const y=215+Math.floor(rnd()*63);rect(x+1,y,b-1,1,'#6a342e52');
        rect(x+1,y+1,b-1,1,'#ffc47149');
      }
      x+=b;
    }
    rect(-40,188,720,136,ramp(ink,188,136,['#70323144','#742e2c00','#5e2a2aab']));
    timber(-40,186,720,8);rect(-40,186,720,2,'#fac17a');rect(-40,188,720,1,'#c37943');
    rect(-40,194,720,2,'#7c3d33');rect(-40,196,720,1,'#da8854');rect(-40,197,720,3,'#562e3030');
    for(let i=0;i<32;i++)nail(-18+i*24,191);
    for(const x of [49,427,570]){
      rect(x+2,193,10,135,'#48263048');
      rect(x,188,10,135,'#6b4334');rect(x+1,188,8,135,'#9b6441');rect(x+1,188,2,135,'#d39251');
      for(const y of [192,208,227,252,268,292])nail(x+5,y);
    }
    // A coil of unfinished braid and a velvet pin cushion.
    for(let i=0;i<3;i++){
      const x=42+i*5,y=186-i;
      disc(x,y-7,8,7,'#664034');disc(x,y-8,7,6,'#b57644');disc(x,y-8,4,3,'#91543b');
    }
    for(const [a,b] of [[6,-14],[17,-22],[33,-15]]){
      line(21,179,a,177+b,'#e9dcb2');disc(a,177+b,2,2,a===17?'#b74a3d':'#5c9385');
      rect(a-1,176+b,1,1,'#fff0c1');
    }
    disc(19,181,17,7,'#603136');disc(19,180,16,6,'#ab5240');
    for(const x of [8,17,26])rect(x,176,2,9,'#7b3739');
    rect(1,184,39,3,'#8e4a36');rect(3,184,32,1,light);
  }
  function flower(x,y,col,centre){
    rect(x-1,y-3,3,7,col);rect(x-3,y-1,7,3,col);rect(x-2,y-2,5,5,col);
    rect(x-1,y-1,3,3,centre);rect(x,y,1,1,col);
  }
  function books(){
    disc(305,187,39,2,'#4e283a55');
    for(const [x,y,b,h,col,mid,lum] of [
      [268,168,62,18,'#623742','#8c4949','#bd6652'],
      [272,155,62,14,'#5b3739','#c68c58','#efd496'],
      [267,141,64,15,'#343c39','#365855','#4e7e6c']
    ]){
      rect(x+4,y+2,b,h,'#73373152');
      rect(x+1,y,b-2,h,dark);rect(x,y+1,b,h-2,dark);
      rect(x+1,y+1,b-2,h-2,col);rect(x+2,y+2,b-4,h-4,mid);
      rect(x+2,y+2,b-4,2,lum);rect(x+2,y+3,1,h-6,lum);
      rect(x+1,y+1,b-2,1,'#f8bc6f71');
      rect(x+2,y+h-3,b-4,1,'#2d21343d');rect(x+3,y+h-2,b-7,1,'#f8bc6f36');
      if(y===155){
        rect(x+3,y+3,b-5,h-6,'#deb67c');
        for(let i=0;i<45;i++){
          const u=Math.floor(rnd()*45);
          rect(x+3+u,y+3+Math.floor(rnd()*8),2+rnd()*12,1,pick(['#96624464','#ffe0a6c5']));
        }
        rect(x+3,y+3,3,8,'#97613e');rect(x+6,y+3,1,8,'#c09052');
        rect(x+4,y+2,b-6,1,'#763b30');
      }else{
        for(let i=0;i<34;i++)rect(x+3+rnd()*(b-13),y+3+rnd()*(h-7),rnd()*6,1,'#eed69718');
        for(const z of [6,9,b-11,b-8]){
          rect(x+z,y+1,2,h-3,col);rect(x+z,y+2,1,h-5,'#ca9050');
          rect(x+z,y+3,1,2,'#f8ce81');
        }
        const u=x+Math.floor(b/2),v=y+Math.floor(h/2);
        for(const i of [-1,1]){
          rect(u+(i<0?-16:6),v,10,1,'#d9a25d');
          rect(u+i*14,v-1,1,3,'#edc274');
          rect(u+i*11,v-2,1,5,'#bb844c');
        }
        flower(u,v,'#e4b96c',col);rect(u,v-3,1,1,'#ffe395');
        if(y===168){
          rect(u-17,y+3,35,1,'#c88a59');rect(u-17,y+h-4,35,1,'#a16a49');
        }
      }
    }
    // Cloth binding, a woven bookmark and two brass corners.
    rect(313,160,6,19,'#673137');rect(314,160,4,20,'#b54334');
    rect(314,160,1,18,'#f29a4c');rect(317,160,1,20,'#8e302e');
    rect(315,178,2,2,'#81403c');rect(315,164,1,8,shine);
    rect(268,141,62,1,'#303a3e');rect(269,142,60,1,'#a0c29a');
    for(let i=279;i<319;i+=3)rect(i,143,1,1,'#79a68a');
    for(const x of [268,325]){
      rect(x,141,5,1,'#e0ad5d');rect(x+1,141,3,1,'#ffec9e');
    }
  }
  function cabinet(){
    disc(419,187,48,3,'#56273248');
    timber(379,93,72,93,true);
    for(let i=0;i<4;i++){
      const y=96+i*21;
      for(let j=0;j<2;j++){
        const x=384+j*32;
        rect(x-1,y-1,32,21,'#4e2c2d');
        timber(x,y,30,19,i%2===1);
        rect(x+2,y+2,26,15,'#74342d77');
        timber(x+3,y+3,24,13,true);
        rect(x+7,y+6,16,8,'#532c2d');
        rect(x+7,y+5,16,8,'#b98146');
        rect(x+8,y+5,14,1,'#efbd69');rect(x+8,y+7,14,5,'#6e4030');
        rect(x+9,y+7,12,4,'#e5bf7d');
        for(let n=0;n<3;n++)rect(x+10+n*4,y+8,rnd()*3,1,'#9b7246');
        // Drop handles cast a small shadow beneath the label holders.
        art(['doooooood','odddddddo','o.dddd.do','.oooooo..'],
          {d:'#492634',o:'#60312b'},x+11,y+12);
        art(['bb.....bb','hl.....hl','.hb...bl.','..hhbbb..'],
          {h:'#ffe599',b:'#d69545',l:'#915030'},x+11,y+11);
      }
    }
    timber(377,179,76,5,true);timber(374,87,80,6);
    rect(375,87,78,1,'#edb573');rect(375,88,78,1,'#b76737');
    rect(377,88,11,1,'#e18a43');rect(389,88,5,1,'#e18a43');
    rect(375,90,78,1,'#6e362d');rect(377,91,74,1,'#b46c3b');
    rect(377,92,74,1,'#4e2529');rect(379,93,72,2,'#47223390');
    for(const x of [375,449]){
      rect(x,87,4,4,'#b97837');rect(x,87,4,1,'#ffdd8d');rect(x+1,88,1,2,'#f3bf62');
      rect(x+2,89,1,1,'#754132');
    }
    for(const x of [381,445]){
      timber(x,183,6,3,true);rect(x,185,6,1,'#4d2930');
    }
    spool(439,87,'#33766e','#4da68b');spool(451,87,'#a34f35','#c65841');spool(444,74,'#b57b3d','#d89649');
    for(const x of [378,449])nail(x,90);
  }
  function nest(){
    // The rope shelf is lifted clear of the route until both spools are home.
    timber(285,34,65,6);rect(286,34,63,1,shine);
    for(const x of [290,345]){
      disc(x,38,2,2,'#6b382e');rect(x-2,37,5,1,light);
    }
    ink.save();ink.translate(-13,0);
    disc(311,27,15,8,'#723732');disc(311,26,14,7,'#cc7740');
    for(let i=0;i<4;i++){
      const a=i%2;
      for(let j=0;j<5;j++)rect(300+j*5+a,26+i*2,4,1,'#934b31');
    }
    rect(295,23,32,4,'#82432f');rect(295,23,32,2,light);
    rect(298,22,25,1,'#ffde84');
    disc(310,21,12,3,'#8c4140');
    disc(311,20,11,3,'#d76345');
    // White companion, sleeping until the last landing.
    art(['...dd....dd....','..dbbddddbbd...','..dbppbbbpbd...','..dbbbbbbbbd...','.dbbwwbbbwwbd..',
      '.dbwddwbwddwd..','.dwwwwwdwwwwd..','..doowwwwwooood','...ddddddddddd.'],
      {d:'#583435',p:'#d48064',b:'#d69a58',w:'#ffedbd',o:'#d27542'},306,13);
    rect(306,21,15,2,'#ffe1a0');
    for(let i=0;i<6;i++)rect(297+i*5,25,1,2,'#f7be69');
    ink.restore();
  }
  function build(c){
    const sheet=(a,b)=>{
      if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(a,b);
      if(typeof document!=='undefined')return Object.assign(document.createElement('canvas'),{width:a,height:b});
      return new c.canvas.constructor(a,b);
    };
    cache={sheet,room:sheet(720,584),frame:sheet(720,584),bed:sheet(72,38),
      home:sheet(118,92),paper:sheet(60,40),token:sheet(11,11)};
    ink=cache.room.getContext('2d');ink.translate(40,264);seed=87249;
    rect(-40,-264,720,584,ramp(ink,-170,364,['#966449','#bc8561','#d5a77b','#e2b586','#be8967']));
    glow(145,77,244,'#ffe4a8a7');
    rect(-40,165,720,22,ramp(ink,165,22,['#91503900','#a260404c']));
    for(let i=0;i<9400;i++){
      const x=rnd()*720-40,y=rnd()*480-264;
      rect(x,y,rnd()*3,1,pick(['#8c543513','#ffefb91c','#d3936017']));
    }
    for(let i=0;i<110;i++){
      const x=rnd()*690-36,y=166-rnd()*402;
      for(let a=0;a<8;a++)rect(x+rnd()*9,y+rnd()*3,rnd()*4,1,'#814d3413');
    }
    windowLight();
    // Discrete shafts of sunlight fade toward the worktop.
    for(let i=-10;i<186;i++){
      const x=66+Math.round(i*1.16);
      rect(x-97,i,41,1,'#fff0aa22');rect(x-51,i,13,1,'#fff4b91a');
      rect(x-35,i,35,1,'#fff6b730');
    }
    // Recessed rail behind the foreground objects.
    rect(0,168,670,1,'#af735048');rect(0,169,670,1,'#f4cb8759');
    props();directions(108,56,false);
    const room=ink;ink=cache.paper.getContext('2d');directions(2,0,true);ink=room;
    worktop();books();cabinet();
    ink=cache.bed.getContext('2d');ink.translate(-282,-6);nest();
    ink=cache.home.getContext('2d');ink.translate(-267,35);ink.imageSmoothingEnabled=false;
    ink=cache.token.getContext('2d');
    art(['...bbbb....','..bwygybb..','.bwybyyggb.','bwwgbygbygb','byygbbgyygb','bgygygygggb',
      'bgogyygbgob','bogyygbgogb','.boooogbob.','..boggobb..','...bbbbb...'],
      {b:'#743f25',o:'#bb5823',g:'#ec942b',y:'#ffdb53',w:'#fff4a8'},0,0);
    ink=cache.frame.getContext('2d');ink.translate(40,264);ink.imageSmoothingEnabled=false;
  }


  const fur={o:'#201b2b',d:'#372436',b:'#67333a',c:'#aa5032',a:'#db7239',g:'#f29e4b',
    p:'#f6a072',m:'#f6c681',w:'#ffebbe',e:'#201e2a',s:'#faffdf',t:'#3daf90',h:'#78edbb'};
  const muzzle=[
    '..ooo.....ooo....',
    '.oaaao...oaago...',
    'oagpcaocoaccggo..',
    'oapbcaggggaacbo..',
    'occbaagmmmggaaao.',
    '.obbagmwwwmggaao.',
    '.obccmbbwmmbbcco.',
    '.odbbbeewwbeeebo.',
    '.odbbooswwoosboo.',
    '.odbboetwwoetbwoo',
    '..obboowmwwoowwee',
    '..obmwwwwwmwwwwo.',
    '...odmwwwwwwmmo..',
    '....oodmmmmmoo...',
    '......oooooo.....'
  ];
  function head(open){
    if(cache[open])return cache[open];
    const old=ink;
    const sheet=cache.sheet(17,15);ink=sheet.getContext('2d');
    art(muzzle,fur,0,0);
    if(open==='blink'){
      for(const x of [6,11]){
        rect(x-1,7,3,4,fur.b);rect(x-1,9,3,1,fur.o);
        rect(x-1,10,3,1,fur.w);
      }
    }
    if(open==='turn'){
      rect(15,9,2,4,'#0000');ink.clearRect(15,9,2,4);
      rect(8,10,3,1,fur.o);rect(9,11,1,1,fur.d);
    }
    ink=old;cache[open]=sheet;return sheet;
  }
  function shadow(x,y,len,a){
    ink.globalAlpha=a;disc(x,y+1,len,1,'#48223372');rect(x-len*.72,y,len*1.4,1,'#3b1e2d6d');ink.globalAlpha=1;
  }
  function limb(i){
    const front=i<2,d=s.dir,near=i%2===0;
    const pivot=front?chest:hip,toe=paw[i],x=pivot.x+(near?1.35:-1.35),y=pivot.y;
    const dx=toe.x-x,dy=toe.y-y-1,len=dist(dx,dy)||1;
    // Two-link inverse kinematics. The knee and elbow bend in opposite directions.
    const bend=(front?-1:1)*d*Math.sqrt(Math.max(.12,16-len*len/4))*.58;
    const a=x+dx*.5+dy/len*bend,b=y+dy*.5-dx/len*bend;
    const lifted=!front&&s.mode==='vault',tint=near?fur.b:fur.d;
    const tx=toe.x-(lifted?dx/len:0),ty=toe.y-(lifted?dy/len:2);
    line(x,y,a,b,fur.o,3);line(a,b,tx,ty,fur.o,3);
    line(x,y,a,b,tint,2);line(a,b,tx,ty,lifted&&near?fur.c:tint);
    if(lifted){
      disc(tx,ty,1.52,1.52,fur.o);
      rect(tx-1,ty-1,2,2,near?fur.g:fur.b);
      if(near)rect(tx,ty,1,1,fur.w);
      return;
    }
    rect(toe.x-1,toe.y-2,3,2,fur.o);
    if(near){
      rect(toe.x+(d<0?-1:0),toe.y-2,2,1,front?'#ffcd8d':'#ce7440');
      rect(a,b,1,1,fur.c);
    }
  }
  function animal(){
    const x=hip.x,y=hip.y,d=s.dir;
    const lean=s.mode==='vault',high=s.mode==='reach'||s.mode==='grip'||s.mode==='recoil';
    const floor=here().y;
    if(s.mode!=='fall'){
      shadow(lean?s.x:x,floor,lean?10:8,lean?1-s.phase:1);
      if(!lean&&(!high||chest.y>floor-30))shadow(chest.x,floor,9,high?.4:.9);
      if(s.hold)shadow(s.hold.x,s.hold.y,9,1);
    }
    limb(3);limb(1);
    const sizes=[2,2,2,3,3,3,3,3,2,2,1];
    // Warm bands around the plume. Light is from the window at upper left.
    for(let i=0;i<tail.length;i++){
      const n=tail[i],r=sizes[i];
      disc(n.x,n.y,r+.35,r+.35,fur.o);
    }
    for(let i=0;i<tail.length;i++){
      const n=tail[i],r=sizes[i];
      const col=[fur.d,fur.c,fur.a,fur.c,fur.d,fur.b,fur.a,fur.g,fur.d,fur.m,fur.w][i];
      disc(n.x,n.y,r-.65,r-.65,col);
      if(i===2||i===6||i===9)rect(n.x-1,n.y-r+1,2,1,i===9?fur.w:fur.g);
    }
    // Sweep each cross-section along the animated spine instead of stretching
    // a sprite. An outside stroke, belly and a narrow rim keep the curve legible.
    const narrow=s.load*.47;
    for(let layer=0;layer<3;layer++){
      for(let i=0;i<spine.length;i++){
        const n=spine[i],u=i/(spine.length-1);
        const bulk=(u<.2?1-u*5:u>.74?(u-.74)*3.85:0);
        const radius=3.44-narrow+bulk*.75;
        const before=spine[Math.max(0,i-1)],after=spine[Math.min(spine.length-1,i+1)];
        const steps=Math.max(1,Math.ceil(dist(before.x-n.x,before.y-n.y)/1.4));
        const forward=lean?grip.d:d,off=layer===2?1.67:layer===1?.4:0;
        const a=Math.atan2(after.y-before.y,(after.x-before.x)*forward);
        const nx=Math.sin(a)*forward,ny=-Math.cos(a);
        for(let j=1;j<=steps;j++){
          const bx=mix(before.x,n.x,j/steps)+nx*off,by=mix(before.y,n.y,j/steps)+ny*off;
          const r=radius-(layer===0?0:layer===1?.98:2.33);
          disc(bx,by,r,r,layer===0?fur.o:layer===1?fur.d:bulk>.58?fur.c:fur.b);
        }
      }
    }
    disc(x,y-.6,3,3,fur.d);line(x-2*d,y-3,x+1*d,y-3,fur.c);
    rect(x-1,y-4,2,1,fur.a);rect(x-2*d,y-2,1,2,fur.b);
    // A solid shoulder girdle carries the head while the neck rotates.
    const nx=chest.x+d*(1.9+Math.sin(chest.angle)*4);
    line(chest.x,chest.y,nx,chest.y-5,fur.o,8);
    line(chest.x,chest.y,nx,chest.y-5,fur.d,6);
    disc(chest.x,chest.y,4,4,fur.d);disc(chest.x+d,chest.y,3,3,fur.m);
    limb(2);limb(0);
    // Turquoise collar and a tiny brass tag counter-rotate under the jaw.
    const neck=chest.x+d,cy=chest.y-2;
    rect(neck-4,cy-1,9,3,'#173b42');rect(neck-4,cy-1,9,2,'#299483');
    rect(neck-3,cy-1,6,1,'#62dfae');
    const bx=neck+3*d,by=cy+2;
    rect(bx-1,by,3,3,'#9b4e29');rect(bx-1,by,3,2,'#faba46');rect(bx-1,by,1,1,'#fff5b4');
    const turning=Math.abs(s.face)<.45;
    const blink=!reduced&&!s.hold&&s.load<.25&&(clock%3.8>3.64||clock%6.4>6.3);
    ink.save();
    ink.translate(Math.round(chest.x),Math.round(chest.y));ink.scale(d,1);
    ink.rotate(chest.angle);
    ink.drawImage(head(turning?'turn':blink?'blink':'awake'),turning?-8:-5,-16);
    ink.restore();
  }
  function sparkle(x,y,col,size=1){
    rect(x-size,y,size*2+1,1,col);rect(x,y-size,1,size*2+1,col);
  }
  function ball(x,y,bright){
    if(bright)glow(x,y,18,'#ffec8473');
    disc(x,y,7,7,'#824129');disc(x,y-1,6,6,'#d98128');disc(x-1,y-2,5,4,'#ffbd38');
    for(let i=0;i<3;i++){
      line(x-4+i*3,y-4,x-2+i*3,y+4,'#a94e23');
      line(x-5+i*3,y-4,x-3+i*3,y+4,'#ffd44e');
    }
    line(x-5,y+2,x+4,y-4,'#a5501f',2);line(x-5,y+1,x+4,y-5,'#ffeb79',2);
    line(x-5,y+4,x+5,y-2,'#ffb32f',2);line(x-4,y+4,x+5,y-1,'#ffe05b');
    rect(x-4,y-5,3,1,'#fff8a4');rect(x-5,y-4,1,2,'#fff8a4');
    if(bright)sparkle(x-4,y-5,'#fff9c9',Math.sin(clock*6)>0?2:1);
  }
  function threads(){
    for(let i=1;i<=2;i++){
      const x0=i===1?313:419,y0=decks[i].y-7;
      if(s.spools>=i)continue;
      if(s.level===0&&i===2){spool(x0,y0+7,'#98674a','#bb8052');continue;}
      // Draw the skein along the shelf into the winding tail. On a
      // broken grip it rolls back. The counter and its removal share a tick.
      const t=s.mode==='vault'?s.phase:s.mode==='fall'?s.slip.phase*(1-ease(s.phase/.5)):0;
      const wind=reduced?0:ease((t-.42)/.55);
      if(wind){
        const x=mix(x0,grip.x+2*half,wind),y=y0-3*Math.sin(wind*Math.PI);
        const r=Math.round(7-6*ease((wind-.55)/.45));
        if(r===7)ball(x,y,false);
        else ink.drawImage(cache.token,Math.round(x)-r,Math.round(y)-r,2*r+1,2*r+1);
        continue;
      }
      if(!s.hold&&s.mode!=='reach'){
        const e=decks[i].l+5;
        for(let j=e;j<x0;j++)rect(j,y0+6+Math.sin(j*.33)*.58,1,1,'#ffdb68');
        line(e,y0+6,e,y0+16,'#d47933',2);line(e,y0+6,e,y0+15,'#ffce51');
        rect(e-1,y0+15,3,3,'#f6ae33');rect(e-1,y0+16,2,1,'#ffef87');
      }
      ball(x0,y0,!s.hold&&s.mode!=='reach');
    }
    if(!next()||s.hold)return;
    const d=way(),lip=edge(),y=next().y;
    if(s.mode==='reach'){
      // The highlighted edge starts on the first valid contact pixel.
      rect(lip+(d===1?0:-21),y,22,1,s.aim.far?'#f68a4c':'#fff5aa');
      return;
    }
    if(s.level===2){rect(331,34,18,1,'#ffec9e');rect(347,34,1,7,'#ffcb59');rect(346,40,3,2,'#ee9235');}
    if(!reduced&&Math.sin(clock*4.4)>.12)sparkle(lip+d*10,y-2,'#fffad4',1+(Math.sin(clock*4.4)>.8));
  }
  function cursor(){
    if(s.hold&&(s.mode==='grip'||s.phase<.27)){
      // The centre can be completely under a finger. Each side of the
      // physical contact closes independently, only after both paws land.
      const close=reduced?1:ease((time-s.hold.since)/.084);
      const gap=(small?15:11)+3*(1-close),y=s.hold.y;
      for(const d of [-1,1]){
        const x=s.hold.x+d*gap;
        art(['....ooo','...owwo','...owmo','oooowmo','owwwwmo','ommmmmo','ooooooo'],
          {o:'#173938',m:'#39db9d',w:'#d4ffe2'},x-d*2,y-4,d);
      }
      return;
    }
    if(!press||press.button)return;
    const p=world(press),x=p.x,y=p.y;
    if(s.mode==='reach'&&Math.abs(y-next().y)<16)return;
    // Pearl-headed binding pin, offset so the claw itself remains visible.
    line(x,y,x+4,y+7,'#604339',2);line(x,y,x+4,y+7,'#fff4c6');
    disc(x+5,y+8,3,3,'#4c3232');disc(x+5,y+8,2,2,'#c34732');rect(x+4,y+6,2,2,'#ffde8c');
  }
  function suspendedShelf(){
    const rise=s.level>=2?0:-172*(1-ease(s.phase));
    const a=bed.tilt,x0=317-a*9,y0=34+bed.drop+rise;
    if(y0<-87)return;
    for(const x of [290,345]){
      const x1=x0+(x-317)*Math.cos(a)-3*Math.sin(a);
      const y1=y0+(x-317)*Math.sin(a)+3*Math.cos(a);
      line(x,-83,x1,y1,'#865039',2);line(x,-83,x1,y1,'#cc8b48');
      for(let y=-82;y<y1;y+=4)rect(mix(x,x1,(y+83)/(y1+83)),y,1,1,'#f5c977');
    }
    if(s.mode!=='won'){ink.drawImage(cache.bed,282,6+Math.round(rise));return;}
    // Keep soles, wicker, and the two little skeins on the same tilting board.
    const scene=ink;
    ink=cache.home.getContext('2d');ink.clearRect(267,-35,118,92);
    ink.drawImage(cache.bed,282,6);
    for(const x of [297,301]){
      rect(x,17,2,2,'#3c2531');rect(x,17,1,1,'#fff6ce');
    }
    animal();
    const elapsed=reduced?1:.82-catchTime;
    for(const i of [0,1]){
      const p=clamp((elapsed-i*.175)/.465,0,1);
      if(!p)continue;
      const x=mix(chest.x+2,288+21*i,ease(p));
      const y=mix(chest.y-3,18,p)-Math.sin(p*Math.PI)*(33-8*i);
      ink.drawImage(cache.token,Math.round(x)-5,Math.round(y)-5);
    }
    if(elapsed>.63)art(['.rr.rr.','rrrrrrr','rwwrrrr','rrrrrrr','.rrrrr.','..rrr..','...r...'],
      {r:'#d84a37',w:'#ffe7a9'},296,1+Math.sin(clock*3));
    ink=scene;
    ink.save();ink.translate(x0,y0);ink.rotate(a);
    ink.drawImage(cache.home,267-317,-35-34);
    ink.restore();
  }
  function draw(c){
    if(!cache)build(c);
    ink=cache.frame.getContext('2d');
    ink.drawImage(cache.room,-40,-264);
    if(s.level<2||s.level===2&&catchTime>0&&!reduced){
      ink.globalAlpha=s.level<2?1:ease(catchTime/.82);
      ink.drawImage(cache.paper,256,43);ink.globalAlpha=1;
    }
    if(s.level>=2||s.level===1&&s.mode==='vault')suspendedShelf();
    if(!reduced)for(let i=0;i<44;i++){
      const x=11+i*37%505+Math.sin(clock*.44+i*3)*6,y=((i*43+clock*3)%264)-92;
      rect(x,y,1,1,i%3?'#fffbd17f':'#ffeba488');
    }
    threads();
    if(s.mode!=='won')animal();
    for(const a of flecks){
      const size=1-a.t/a.life;
      if(size>.6)sparkle(a.x,a.y,a.colour);
      else rect(a.x,a.y,1,1,a.colour);
    }
    cursor();
    c.save();c.imageSmoothingEnabled=false;
    c.drawImage(cache.frame,(-40-cam.x)*cam.k,(-264-cam.y)*cam.k,720*cam.k,584*cam.k);
    if(s.mode==='reach'&&s.aim.short){
      // A single distance cue stays beyond the fingertip and disappears
      // as soon as the gesture reaches the top face.
      const d=way(),q=screen(edge()+d*(small?23:19),next().y-14);
      const x=Math.round(q.x),y=Math.round(q.y),r=small?29:34;
      box(c,x-r,y-14,2*r,28,6,'#653029','#ffda7b',1.5);
      label(c,s.aim.short+'格',x-d*9,y,small?15:18,'#fff1c8',700,'center');
      c.beginPath();c.moveTo(x+d*(r-21),y);c.lineTo(x+d*(r-8),y);
      c.moveTo(x+d*(r-14),y-5);c.lineTo(x+d*(r-8),y);c.lineTo(x+d*(r-14),y+5);
      c.lineWidth=3;c.strokeStyle='#ffce55';c.stroke();
    }
    if(s.level>0){
      const controls=buttons().slice(0,2);
      if(s.mode!=='won'){
        const x=controls[0].x-(small?76:94),y=controls[0].y,r=small?38:46;
        box(c,x-r,y-19,r*2,38,7,'#5d352bee','#d89c61',1.5);
        c.drawImage(cache.token,x-r+7,y-12,24,24);
        label(c,s.spools+' / 2',x+13,y,small?15:19,'#ffecbc',700,'center');
      }
      for(const b of controls){
        const x=b.x,y=b.y,r=b.r,h=small?20:22;
        box(c,x-r,y-h+3,2*r,2*h,6,'#6a342980');
        box(c,x-r,y-h,2*r,2*h,6,press?.button===b.id?'#ffd998':'#ffdfaa','#834831',2);
        label(c,b.id==='undo'?'退一步':'重开',x,y,small?14:16,'#60352b',700,'center');
      }
    }
    if(s.notice){
      const size=small?17:23,len=s.notice.length*size+38,base=h-(small?76:57);
      box(c,(w-len)/2,base-23,len,46,9,'#432337e0');
      label(c,s.notice,w/2,base,size,'#ffe7ae',650,'center');
    }else if(s.mode==='won'){
      const b=buttons()[2],a=small?17:22;
      box(c,w/2-b.r,b.y-21,2*b.r,48,7,'#76452f');
      box(c,w/2-b.r,b.y-24,2*b.r,48,7,press?.button==='again'?'#ffb950':'#ffdf9a','#7f4831',2);
      label(c,'再爬一次',w/2,b.y,a,'#603031',750,'center');
    }
    c.restore();
  }
  restart(true);
  return {get w(){return w;},get h(){return h;},state:s,resize,buttons,key,release,describe,down,move,up,blur,replay,tick,draw};
}
