// 赤砂守望 · a single canyon, seen from the west or the south.
// Movement, tower ranges, projectiles and the falcon's strike share ground coordinates.
function dune(store,reduced=false){
  const {min,max,sin,cos,hypot,atan2,abs,round,ceil,floor,PI}=Math;
  const tilt=.85,route=[],sites=[[-381,-130],[-249,-9],[-106,-79],[-79,114],[152,60],[320,-97],[380,141]];
  const knots=[[-526,15],[-409,15],[-345,-12],[-265,-153],[-211,-190],[-127,-194],
    [-39,-162],[23,-40],[52,94],[111,173],[194,192],[273,157],[350,20],[410,-27],[502,-27]];
  // A length table keeps the creatures moving at constant speed around both hairpins.
  let length=0;
  for(let i=0;i<knots.length-1;i++){
    const a=knots[max(i-1,0)],b=knots[i],d=knots[i+1],e=knots[min(i+2,knots.length-1)];
    for(let j=0;j<=24;j++){
      if(i&&j===0)continue;
      const t=j/24;
      const [x,y]=b.map((v,k)=>v+.5*t*(d[k]-a[k]+t*(2*a[k]-5*v+4*d[k]-e[k]+t*(3*(v-d[k])+e[k]-a[k]))));
      const prev=route[route.length-1];
      if(prev){
        length+=hypot(x-prev.x,y-prev.y);
        prev.angle=atan2(y-prev.y,x-prev.x);
      }
      route.push({x,y,at:length,angle:0});
    }
  }
  const arms=[
    {name:'连弩',price:[75,85,140],power:[14,25,42],delay:[.46,.4,.34],reach:[192,214,238]},
    {name:'霜塔',price:[100,100,150],power:[17,29,48],delay:[1.28,1.14,1],reach:[170,190,205]}
  ];
  const brood=[
    {name:'砂甲',hp:52,pace:101,gold:12,harm:1,size:1},
    {name:'飞蝗',hp:76,pace:144,gold:14,harm:1,size:.95},
    {name:'重甲',hp:203,pace:84,gold:24,harm:2,size:1.26},
    {name:'蝎王',hp:825,pace:77,gold:120,harm:6,size:1.98}
  ];
  const waves=[
    {name:'砂甲出巢',line:'000000000',gap:.75},
    {name:'飞蝗突袭',line:'20011120001112',gap:.59},
    {name:'蝎王压境',line:'220011103001121',gap:.64}
  ];
  const radius=144,wait=10,lives=6;
  const s={},fx=[],spread=new WeakMap();
  let small,w,h,k,terrain,press,hot,bank,clock,menuAge,lastGold,lastHit,flash;
  let zoom=1,panX=0,panY=0,menuBelow=false,lens='follow',framing=null,tracking=null;
  function reset(restart=false){
    Object.assign(s,{mode:'play',hp:lives,gold:175,wave:1,countdown:8,spawned:0,spawnIn:0,
      speed:1,elapsed:0,selected:-1,aim:null,cooldown:0,dive:null,
      pads:sites.map(([x,y])=>({x,y,type:-1,level:0,angle:PI,fireIn:0,kick:0,grow:0})),
      foes:[],shots:[],killed:0,leaked:0,casts:0,stars:0,resultTime:0,note:'',noteTime:0,
      lastBreach:null,lastStrike:null,strikeTime:0,alarm:0});
    lens=reduced?'wide':'follow';framing=tracking=null;
    zoom=1;panX=panY=0;
    fx.length=0;press=hot=null;bank=clock=menuAge=lastGold=lastHit=flash=0;
    if(restart&&!reduced)pop(route[route.length-1],'build',.72);
  }
  function resize(width){
    if(small===(width<660))return;
    small=width<660;
    w=small?432:1280;h=small?814:720;k=small?.646:1;
    terrain=null;press=hot=null;zoom=1;panX=panY=0;
    lens=reduced?'wide':'follow';framing=tracking=null;
  }
  reset();resize(1280);
  const sx=(x,y)=>w/2+k*(small?-y:x), sy=(x,y)=>h/2+k*tilt*(small?x:y);
  const screen=({x,y})=>({x:sx(x,y),y:sy(x,y)});
  const stage=({x,y})=>({x:panX+zoom*sx(x,y),y:panY+zoom*sy(x,y)});
  function ground({x,y}){
    x=(x-panX)/zoom;y=(y-panY)/zoom;
    const u=(x-w/2)/k,v=(y-h/2)/k/tilt;
    return small?{x:v,y:-u}:{x:u,y:v};
  }
  // Three framing modes. The automatic camera looks just beyond the front
  // group, keeping the next bend and its defending weapons in view.
  function frameMap(z,x,y){
    zoom=z;
    panX=clamp(x,w*(1-z),0);panY=clamp(y,h*(1-z),0);
  }
  function changeLens(mode,p={x:w/2,y:h/2},amount){
    if(small||over()||press||s.aim)return;
    if(mode==='cycle')mode=lens==='follow'?'wide':lens==='wide'?'manual':'follow';
    if(reduced&&mode==='follow')mode='wide';
    const z=mode==='wide'?1:clamp(amount??1.7,1,2.1);
    lens=mode==='manual'&&z===1?'wide':mode;
    if(s.selected>=0)choose(-1);
    tracking=null;
    if(lens!=='follow'){
      const ratio=z/zoom;
      frameMap(z,p.x-(p.x-panX)*ratio,p.y-(p.y-panY)*ratio);
    }
  }
  function follow(dt){
    if(small||reduced||lens!=='follow'||s.aim||press)return;
    let x=w/2,y=h/2,z=1;
    const rate=s.foes.length?3.7:2.9,f=1-Math.exp(-dt*rate);
    const boss=s.foes.find(e=>e.kind===3);
    if(over()){
      tracking=null;
      // Hold the final impact in frame before revealing the results.
      if(s.mode==='lost'){x=1050;y=351;z=1.65;}
      else if(s.resultTime<.72)return;
      else {x=846;y=401;z=1.33;}
    }else if(s.selected>=0){
      if(!framing||framing.z===framing.to)return;
      const t=clamp(menuAge/.64,0,1);
      z=mix(framing.z,framing.to,t*t*(3-2*t));
      const a=screen(s.pads[s.selected]);
      frameMap(z,framing.x-(z-framing.z)*a.x,framing.y-(z-framing.z)*a.y);
      return;
    }else if(s.foes.length){
      const lead=s.foes.reduce((p,e)=>p.at>e.at?p:e);
      const focus=boss||lead,tip=screen(focus);
      const v=clamp(focus.at/274,0,1),t=v*v*(3-2*v);
      if(boss){
        // Keep the rear group, first hairpin and second firing line in
        // frame until the scorpion leaves the entrance, then ease in.
        const u=clamp((boss.at-285)/345,0,1),push=u*u*(3-2*u);
        // Keep tracking the target independently of the wider composition.
        // On leaving the bend, rejoin its path without a catch-up pan.
        if(!tracking)tracking={z:zoom,x:panX,y:panY};
        const close=1.51+.27*t;
        tracking.z=mix(tracking.z,close,f);
        tracking.x=mix(tracking.x,clamp(w/2-close*max(411,tip.x+112),w*(1-close),0),f);
        tracking.y=mix(tracking.y,clamp(h/2-close*mix(350,tip.y,.56),h*(1-close),0),f);
        x=max(514,tip.x+112);
        y=mix(333,mix(350,tip.y,.56),push)-46*sin(PI*u);
        z=1.23+.55*push;
      }else{
        const group=s.foes.reduce((total,e)=>total+sx(e.x,e.y),0)/s.foes.length;
        x=max(396,mix(group,tip.x,.65)+66);y=mix(352,tip.y,.5);
        z=1+(.5+.08*min(1,s.foes.length/8))*t;
      }
    }
    const tx=clamp(w/2-z*x,w*(1-z),0),ty=clamp(h/2-z*y,h*(1-z),0);
    const ease=boss&&!over()?clamp(menuAge/.28,.05,1):1;
    frameMap(mix(zoom,z,f*ease),mix(panX,tx,f*ease),mix(panY,ty,f*ease));
    if(tracking&&boss){
      const blend=clamp(min((boss.at-570)/156,menuAge/.57),0,1);
      const u=blend*blend*(3-2*blend);
      frameMap(mix(zoom,tracking.z,u),mix(panX,tracking.x,u),mix(panY,tracking.y,u));
    }else tracking=null;
    if(z===1&&zoom<1.001)frameMap(1,0,0);
  }
  function attach(canvas,paint){
    function wheel(event){
      if(small||over()||press||s.aim||event.ctrlKey||document.activeElement!==canvas)return;
      event.preventDefault();
      const bounds=canvas.getBoundingClientRect();
      const p={x:(event.clientX-bounds.left)*w/bounds.width,y:(event.clientY-bounds.top)*h/bounds.height};
      const delta=event.deltaY*(event.deltaMode===1?16:1);
      changeLens('manual',p,zoom*Math.exp(-clamp(delta,-200,200)*.0016));paint();
    }
    canvas.addEventListener('wheel',wheel,{passive:false});
    return ()=>canvas.removeEventListener('wheel',wheel);
  }
  const distance=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const range=a=>a.level?arms[a.type].reach[a.level-1]:arms[0].reach[0];
  const refund=a=>floor(arms[a.type].price.slice(0,a.level).reduce((n,v)=>n+v,0)*.7);
  const alive=()=>s.mode==='play';
  const over=()=>s.mode==='won'||s.mode==='lost';
  function note(text,seconds=1.35){
    s.note=text;s.noteTime=seconds;
  }
  function pop(pos,kind,duration,extra={}){
    // There is one damage readout at the spring, even at double speed.
    if(kind==='breach'){
      const old=fx.findIndex(f=>f.kind==='breach');
      if(old>=0)fx.splice(old,1);
    }
    if(kind==='credit'){
      const recent=fx.find(f=>f.kind==='credit'&&f.t<.55&&distance(pos,f)<75);
      if(recent){
        recent.value='+'+(Number(recent.value)+Number(extra.value));
        recent.t=0;
        return;
      }
    }
    const pt=pos.kind===undefined||kind==='ice'?pos:pose(pos);
    if(pos.kind===1&&(kind==='pin'||kind==='burst'))extra.altitude=pt.high*brood[1].size;
    if(kind==='credit'&&Number(extra.value)<100){
      const p=screen(pt);
      const boss=s.foes.find(e=>e.kind===3&&distance(pos,e)<168);
      if(boss){
        const q=screen(boss);
        extra.rise=max(43,(q.y-p.y)/k+79);
        extra.nudge=q.x>p.x?-27:27;
      }
      extra.below=!!boss||s.foes.some(e=>{
        const q=screen(e);
        return e!==pos&&abs(p.x-q.x)<70*k&&abs(p.y-q.y)<78*k;
      });
    }
    fx.push({x:pt.x,y:pt.y,kind,duration,t:0,...extra});
  }
  function choose(index){
    s.aim=null;s.selected=index;menuAge=alive()?0:1;s.noteTime=0;
    if(index>=0){
      // Choose once so a short pan cannot swap the cards across the pointer.
      if(!small){
        const a=s.pads[index],p=stage(a),u=screen(a);
        const r=range(a);
        if(tracking){
          const x=tracking.x+tracking.z*u.x,y=tracking.y+tracking.z*u.y;
          tracking.x=tracking.x+clamp(x,147,w-147)-x;
          tracking.y=tracking.y+clamp(y,146,h-140)-y;
        }
        // Fit the ring by pulling back around the selected tower. Keep
        // both its anchor and the card positions fixed during the move.
        let to=zoom<=1.12?1.08:zoom;
        const fit=min((min(p.x,w-p.x)-16)/r,(min(p.y,h-p.y)-16)/(r*tilt));
        const bound=q=>max(q.x/u.x,q.y/u.y,(w-q.x)/(w-u.x),(h-q.y)/(h-u.y));
        if(!reduced&&lens==='follow'&&fit>=bound(p))to=min(to,fit);
        const radius=lens==='follow'&&!reduced?r*to+16:0;
        const mx=max(147,radius),my=max(146,min(h*.5,radius*tilt));
        frameMap(zoom,panX+clamp(p.x,mx,w-mx)-p.x,panY+clamp(p.y,my,h-my)-p.y);
        if(radius&&!a.level&&fit<bound(p))to=min(to,max(1.28,bound(stage(a))));
        framing={x:panX,y:panY,z:zoom,to};
      }
      const y=small?360+tilt*s.pads[index].y:stage(s.pads[index]).y;
      menuBelow=y<187+58*zoom||((index===1||index===3||index===6)&&y<h-141-36*zoom);
    }
  }
  function buy(side){
    const a=s.pads[s.selected],owned=a.level>0;
    if(owned&&side===1){
      s.gold+=refund(a);
      pop(a,'credit',.88,{value:'+'+refund(a)});
      Object.assign(a,{level:0,type:-1,fireIn:0,kick:0,grow:0});
      lastGold=.3;choose(-1);return;
    }
    const type=owned?a.type:side;
    if(a.level===3){note('已满级');return;}
    const cost=arms[type].price[a.level];
    if(s.gold<cost){flash=.35;note('还差 '+(cost-s.gold)+' 金');return;}
    s.gold-=cost;a.type=type;a.level++;a.grow=.36;
    if(!owned){
      const closest=route.reduce((p,r)=>distance(r,a)<distance(p,a)?r:p);
      a.angle=atan2(closest.y-a.y,closest.x-a.x);
    }
    pop(a,'build',.55);
    if(owned)pop(a,'rank',.86,{value:arms[type].name+' '+a.level+' 级'});
    choose(-1);
  }
  function mark(){
    if(s.aim){choose(-1);return;}
    if(s.cooldown>0){note('光羽冷却中',.8);return;}
    choose(-1);
    const first=s.foes.reduce((p,e)=>!p||e.at>p.at?e:p,null);
    s.aim=first?{x:first.x,y:first.y}:{x:20,y:-45};
    if(!small){
      const p=stage(s.aim);
      frameMap(zoom,panX+clamp(p.x,130,w-130)-p.x,panY+clamp(p.y,155,h-150)-p.y);
    }
  }
  function aimAt(p){
    s.aim=ground({x:clamp(p.x,0,w),y:clamp(p.y,55,h-16)});
  }
  function strike(){
    s.dive={...s.aim,t:0};s.casts++;s.cooldown=wait;
    choose(-1);
  }
  function pause(){
    press=hot=null;
    if(over())return;
    if(alive())s.aim=null;
    menuAge=1;
    s.mode=alive()?'paused':'play';
  }
  function begin(){
    s.countdown=0;
    note('第 '+s.wave+' 波   '+waves[s.wave-1].name,1.7);
  }
  function finish(ok){
    s.mode=ok?'won':'lost';
    s.stars=ok?(s.hp===lives?3:s.hp>=3?2:1):0;
    choose(-1);press=hot=null;s.shots=[];s.dive=null;
    s.foes=s.foes.filter(e=>e.hp);
  }
  function hurt(e,power,freeze=0){
    if(e.hp<=0)return;
    e.hp=max(0,e.hp-power);e.blink=.105;e.chill=max(e.chill,freeze);
    if(e.hp){
      if(!reduced)pop(e,'hit',.14,{unit:e,ice:!!freeze,power});
      return;
    }
    const def=brood[e.kind];
    s.gold+=def.gold;s.killed++;lastGold=.25;
    pop(e,'burst',e.kind===3?1.24:.59,{size:def.size});
    if(!freeze)pop(e,'credit',.84,{value:'+'+def.gold});
  }
  function blast(center,r,power,freeze){
    const before=s.gold;
    let hits=0,bossDamage=0;
    for(const e of s.foes){
      if(e.hp<=0||distance(center,e)>r)continue;
      hits++;
      if(e.kind===3)bossDamage=min(power,e.hp);
      if(center===s.dive)pop(e,'pin',.44,{size:brood[e.kind].size});
      hurt(e,power,freeze);
    }
    if(center===s.dive){
      s.lastStrike={hits,bossDamage};s.strikeTime=1.44;
      pop(center,hits?'nova':'miss',hits?.68:.55);
    }
    if(s.gold>before)pop(center,'credit',.84,{value:'+'+(s.gold-before)});
  }
  function step(dt){
    const wave=waves[s.wave-1];
    if(s.countdown>0){
      s.countdown-=dt;
      if(s.countdown<=0)begin();
    }else s.elapsed+=dt;
    s.cooldown=max(0,s.cooldown-dt);
    if(!s.countdown&&s.spawned<wave.line.length){
      s.spawnIn-=dt;
      if(s.spawnIn<=0){
        const kind=+wave.line[s.spawned++],def=brood[kind],hp=round(def.hp*(kind<3?1+(s.wave-1)*.31:1));
        s.foes.push({x:route[0].x,y:route[0].y,at:0,ix:0,hp,max:hp,kind,chill:0,blink:0,
          lane:kind===3?0:((s.spawned*7)%5-2)*4,angle:0});
        s.spawnIn+=wave.gap+(kind===3?1.05:0);
        if(kind===3){s.alarm=2.15;note('蝎王现身 · 突破扣 6 生命',2.15);}
      }
    }
    for(const e of s.foes){
      e.blink=max(0,e.blink-dt);e.chill=max(0,e.chill-dt);
      e.at+=dt*brood[e.kind].pace*(e.chill>0?(e.kind===3?.79:.54):1);
      if(e.at>=length-48){
        const def=brood[e.kind];
        s.lastBreach={name:def.name,harm:def.harm,before:s.hp,after:max(0,s.hp-def.harm)};
        pop(e,'breach',.85,{value:def.name+'  −'+def.harm,unit:{...e}});
        e.hp=0;s.leaked++;s.hp=s.lastBreach.after;lastHit=.7;
        if(!s.hp){finish(false);return;}
        continue;
      }
      while(route[e.ix+1].at<e.at)e.ix++;
      const a=route[e.ix],b=route[e.ix+1],p=(e.at-a.at)/(b.at-a.at);
      e.x=mix(a.x,b.x,p)-e.lane*sin(a.angle);
      e.y=mix(a.y,b.y,p)+e.lane*cos(a.angle);
      e.angle=mix(a.angle,b.angle,p);
    }
    // Ease back into the lane after a neighbour vanishes. This is purely
    // visual and cannot change range tests, damage, or the camera target.
    const scorpion=s.foes.find(e=>e.kind===3);
    for(const e of s.foes){
      if(e.kind===3)continue;
      let gap=80,lean=0;
      for(const other of s.foes){
        if(other===e)continue;
        const d=abs(e.at-other.at);
        gap=min(gap,d);
        if(e.kind===2&&!other.kind)lean-=clamp(1-d/56,0,1)*((other.lane||6)>0?1:-1);
      }
      const heat=clamp((72-gap)/52,0,1);
      const side=e.lane||(!e.kind?6:0);
      const shift=e.kind===2?clamp(lean,-1,1)*17-e.lane:side*2.4+(side>0?3:side<0?-3:0);
      const crowd=heat*heat*(3-2*heat);
      const p=spread.get(e)||{lift:0,shift:0};
      p.lift=mix(p.lift,crowd,.16);
      const d=scorpion?abs(scorpion.at-e.at):Infinity;
      const t=e.kind===1?clamp((191-d)/133,0,1):clamp((155-d)/85,0,1);
      p.guard=t*t*(3-2*t);
      p.leader=scorpion;
      const track=e.kind===0?mix(shift*crowd,(side>0?48:-48)-e.lane,p.guard):shift*crowd;
      p.shift=mix(p.shift,track,.16);
      spread.set(e,p);
    }
    if(s.dive){
      const d=s.dive;
      d.t+=dt;
      if(d.t>=.36&&!d.hit){
        d.hit=true;
        blast(d,radius,135,1.5);
      }
      if(d.t>=.94)s.dive=null;
    }
    for(const a of s.pads){
      if(!a.level)continue;
      a.kick=max(0,a.kick-dt);a.grow=max(0,a.grow-dt);
      a.fireIn=max(0,a.fireIn-dt);
      const def=arms[a.type],r=range(a);
      let target;
      for(const e of s.foes){
        if(!e.hp||target&&target.at>=e.at||distance(e,a)>r)continue;
        target=e;
      }
      if(!target)continue;
      const diff=atan2(target.y-a.y,target.x-a.x)-a.angle;
      const turn=atan2(sin(diff),cos(diff));
      a.angle+=clamp(turn,-dt*13,dt*13);
      if(a.fireIn>0||abs(turn)>.29||a.grow>.23)continue;
      a.fireIn=def.delay[a.level-1];a.kick=.15;
      const arm=a.type?0:21;
      s.shots.push({x:a.x+arm*cos(a.angle),y:a.y+arm*sin(a.angle),target,
        type:a.type,damage:def.power[a.level-1],splash:70+9*a.level,t:0});
    }
    // A bolt already in flight can finish its pursuit beyond the firing ellipse.
    for(const b of s.shots){
      const e=b.target;
      if(!e.hp){b.done=true;continue;}
      const d=distance(e,b),m=(b.type?535:790)*dt;
      b.t+=dt;
      if(d>m){
        b.x+=(e.x-b.x)*m/d;b.y+=(e.y-b.y)*m/d;continue;
      }
      if(b.type){
        pop(e,'ice',.42,{size:b.splash});
        blast(e,b.splash,b.damage,1.26);
      }else{
        hurt(e,b.damage);
        if(e.hp)pop(e,'spark',.37,{unit:e});
      }
      b.done=true;
    }
    s.shots=s.shots.filter(b=>!b.done&&b.target.hp);
    s.foes=s.foes.filter(e=>e.hp);
    if(s.spawned===wave.line.length&&!s.foes.length){
      if(s.wave===waves.length){finish(true);return;}
      s.gold+=45;lastGold=.38;
      note('守住第 '+s.wave+' 波   +45 金',1.8);
      s.wave++;s.countdown=4;s.spawned=s.spawnIn=0;
    }
  }
  function tick(dt){
    if(s.mode==='paused'||(over()&&s.resultTime>2))return false;
    follow(dt);
    for(let i=fx.length-1;i>=0;i--){
      fx[i].t+=dt;
      if(fx[i].t>=fx[i].duration)fx.splice(i,1);
    }
    if(over()){
      s.resultTime+=dt;
      return true;
    }
    clock+=dt;menuAge+=dt;
    lastGold=max(0,lastGold-dt);lastHit=max(0,lastHit-dt);flash=max(0,flash-dt);
    s.noteTime=max(0,s.noteTime-dt);s.alarm=max(0,s.alarm-dt);s.strikeTime=max(0,s.strikeTime-dt);
    bank+=dt*s.speed;
    while(bank+1e-8>=1/60&&alive()){
      step(1/60);bank-=1/60;
    }
    return true;
  }

  // These rectangles drive drawing, hit testing and the input-only walkthrough.
  function controls(){
    const x=w/2,y=h/2;
    if(over())return [{id:'again',x,y:y+112,w:202,h:48}];
    const dock=small&&s.selected>=0,compact=dock||small&&!alive();
    const boxes=[
      {id:'pause',x:w-(small?35:44),y:38,w:50,h:48},
      {id:'speed',x:w-(small?97:114),y:38,w:62,h:48},
      {id:alive()?'skill':'resume',x:w-(compact?45:small?74:97),y:h-(small?48:53),w:compact?70:small?122:146,h:62},
      {id:'wave',x:small?237:282,y:38,w:small?122:142,h:48}
    ];
    if(!small)boxes.push({id:'lens',x:1059,y:38,w:130,h:48});
    // Never put restart under the finger that just bought an upgrade.
    if(!alive())boxes.push({id:'again',x:small?75:450,y:small?94:38,w:small?126:142,h:small?44:48});
    if(dock){
      boxes.push({id:'buy0',x:90,y:h-48,w:155,h:78},{id:'buy1',x:253,y:h-48,w:155,h:78});
    }else if(s.selected>=0){
      const center=stage(s.pads[s.selected]),bw=112,bh=115;
      const scale=framing?.z??zoom;
      const cy=center.y+(menuBelow?36*scale+bh/2:-58*scale-bh/2);
      const nearSkill=cy+bh/2>h-108;
      const cx=clamp(center.x,bw+16,w-bw-(nearSkill?190:16));
      for(let i=0;i<2;i++)boxes.push({id:'buy'+i,x:cx+(i-.5)*(bw+6),y:cy,w:bw,h:bh});
    }
    return boxes;
  }
  function hit(p){
    for(const a of controls())if(abs(p.x-a.x)<=a.w/2&&abs(p.y-a.y)<=a.h/2)return a.id;
    if(over())return '';
    if(p.x<0||p.y<0||p.x>w||p.y>h)return 'edge';
    if(p.y<65)return 'hud';
    if(s.aim)return 'aim';
    let index=-1,r=small?28:40*zoom;
    s.pads.forEach((a,i)=>{
      const center=stage(a);
      center.y-=a.level?(small?8:11*zoom):0;
      const d=distance(center,p);
      if(d<r){index=i;r=d;}
    });
    return index<0?'empty':'pad'+index;
  }
  function down(p){
    if(press)return false;
    const id=hit(p);
    press={id,p,drag:false,x:panX,y:panY};hot=id;
    if(id==='aim')aimAt(p);
    return true;
  }
  function move(p){
    if(press?.p.id!==p.id)return false;
    if(!small&&press.id==='empty'&&zoom>1.02&&s.selected<0&&(press.pan||distance(press.p,p)>8)){
      press.pan=true;lens='manual';
      frameMap(zoom,press.x+p.x-press.p.x,press.y+p.y-press.p.y);
      return true;
    }
    hot=hit(p);
    if(press.id==='skill'&&!s.aim&&!s.cooldown&&distance(press.p,p)>16){
      mark();press.drag=true;
    }
    if(press.drag||press.id==='aim')aimAt(p);
    return true;
  }
  function up(p,cancelled=false){
    if(press?.p.id!==p.id)return false;
    const {id,drag,pan}=press;
    press=hot=null;
    if(pan)return true;
    if(cancelled||p.x===undefined){if(drag||id==='aim')choose(-1);return true;}
    const end=hit(p);
    if(drag||id==='aim'){
      if(end==='aim'){aimAt(p);strike();}else choose(-1);
      return true;
    }
    if(id!==end)return true;
    if(id==='pause'||id==='resume')pause();
    else if(id==='again')reset(true);
    else if(id==='speed')s.speed=3-s.speed;
    else if(id==='lens')changeLens('cycle');
    else if(id==='wave'&&alive()&&s.countdown>0)begin();
    else if(id==='skill')mark();
    else if(id.startsWith('buy'))buy(+id[3]);
    else if(id.startsWith('pad'))choose(+id[3]===s.selected?-1:+id[3]);
    else if(id==='empty')choose(-1);
    return true;
  }
  function hover(p){
    hot=p?hit(p):null;
    if(s.aim&&hot==='aim')aimAt(p);
  }
  function blur(){
    press=hot=null;
    if(alive()){s.aim=null;pause();}
  }
  function key(k,repeat=false){
    const t=k.toLowerCase();
    if(over()){
      if(!['r','enter'].includes(t))return false;
      if(!repeat)reset(true);
      return true;
    }
    if(t===' '||t==='escape'||t==='p'){
      if(!repeat){
        if(t==='escape'&&alive()&&(s.aim||s.selected>=0))choose(-1);
        else pause();
      }
      return true;
    }
    if(!alive()&&t==='r'){
      if(!repeat)reset(true);
      return true;
    }
    if(s.aim&&t.startsWith('arrow')){
      const p=stage(s.aim),d=small?18:32;
      p.x+=t==='arrowleft'?-d:t==='arrowright'?d:0;
      p.y+=t==='arrowup'?-d:t==='arrowdown'?d:0;aimAt(p);return true;
    }
    if(repeat)return false;
    if(t==='f')s.speed=3-s.speed;
    else if(!small&&t==='z')changeLens('cycle');
    else if(!small&&['+','=','-','0'].includes(t))changeLens(t==='0'?'follow':'manual',undefined,zoom+(t==='-'?-.22:.22));
    else if(t==='e'&&alive())mark();
    else if(t==='enter'&&s.aim)strike();
    else if(t==='enter'&&alive()&&s.countdown>0)begin();
    else if(/^[1-7]$/.test(t))choose(+t-1);
    else if(t==='q'&&s.selected>=0)buy(0);
    else if(t==='w'&&s.selected>=0&&!s.pads[s.selected].level)buy(1);
    else if(t==='s'&&s.pads[s.selected]?.level)buy(1);
    else return false;
    return true;
  }
  function battleMessage(){
    if(s.mode==='paused')return '已暂停';
    if(lastHit>0&&s.lastBreach){
      const b=s.lastBreach;
      return b.name+'突破  ·  生命 '+b.before+' → '+b.after;
    }
    if(s.aim||s.dive&&!s.dive.hit){
      const pt=s.aim||s.dive;
      const count=s.foes.filter(e=>distance(pt,e)<=radius).length;
      return (s.aim?'光羽瞄准':'光羽俯冲')+'  ·  '+(count?'圈内 '+count+' 只':'圈内无敌人');
    }
    if(s.strikeTime>0){
      const {hits,bossDamage}=s.lastStrike;
      return !hits?'光羽落空':bossDamage?'光羽命中蝎王  −'+bossDamage:'光羽命中 '+hits+' 只';
    }
    if(s.alarm>0)return '蝎王现身  ·  突破扣 6 生命';
    if(s.noteTime>0)return s.note;
    return s.selected<0&&s.wave===1&&s.countdown>0&&s.gold===175?'点 ＋ 建塔':'';
  }
  function describe(){
    const a=s.pads[s.selected];
    const action=over()?(s.stars?'守住泉眼，'+s.stars+' 星':'泉眼失守，'+s.lastBreach.name+'突破，扣 '+s.lastBreach.harm+' 生命'):
      s.mode==='paused'?'已暂停':a?(a.level?arms[a.type].name+' '+a.level+' 级，可升级或回收':'选择连弩或霜塔'):battleMessage()||'守卫泉眼';
    return action+'，第 '+s.wave+' 波，共 3 波，余 '+s.hp+' 生命，'+s.gold+' 金，已击退 '+s.killed+' 只。';
  }

  // A low sun from the upper left. Static strata, debris and the sand trail
  // are painted once. The creatures and their shadows stay in world space.
  const ink='#281921',ice='#80fcff',gold='#ffd362',ivory='#ffedd0';
  function radial(c,x,y,rx,ry,inside,outside='#00000000'){
    c.save();c.translate(x,y);c.scale(rx,ry);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,inside);g.addColorStop(1,outside);
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  function polygon(n,x,y,rx,ry,theta=0){
    const p=[];
    for(let i=0;i<n;i++)p.push(x+rx*cos(theta+i*tau/n),y+ry*sin(theta+i*tau/n));
    return p;
  }
  function slab(c,p,depth,top,left,face,right,edge,stroke=1){
    for(let j=0;j<p.length;j+=2){
      const x=p[j],y=p[j+1],u=p[(j+2)%p.length],v=p[(j+3)%p.length];
      if(u>=x)continue;
      const color=v-y>(x-u)*.3?right:y-v>(x-u)*.22?left:face;
      path(c,[x,y,u,v,u,v+depth,x,y+depth],color,.55,color);
    }
    path(c,p,edge,stroke,top);
  }
  function shadow(c,x,y,rx,ry){
    radial(c,x,y,rx*1.35,ry*1.45,'#2d0016b0');
    oval(c,x+3,y+3,rx,ry,'#34051973');
  }
  function landscape(main){
    const q=small?1.9:1.35,W=round(w*q),H=round(h*q);
    terrain=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(W,H):
      typeof document!=='undefined'?document.createElement('canvas'):new main.canvas.constructor(W,H);
    terrain.width=W;terrain.height=H;
    const c=terrain.getContext('2d');
    c.scale(W/w,H/h);c.lineJoin=c.lineCap='round';
    let seed=2178;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    c.fillStyle=ramp(c,0,h,['#9a2c25','#c13c23','#a5241c','#ba3921','#8e211d']);
    c.fillRect(0,0,w,h);
    for(let i=0;i<100;i++){
      const r=(40+rnd()*220)*k;
      radial(c,rnd()*w,rnd()*h,r,r*.75,i%3?'#f671302b':'#5000182a');
    }
    for(let i=0;i<810;i++){
      const x=w*rnd(),y=h*rnd(),r=(6+rnd()*74)*k;
      path(c,polygon(5,x,y,r,r*(.2+.65*rnd()),rnd()*PI),null,0,i%3?'#ff8b4807':'#4a000b0c');
    }
    for(let i=0;i<63;i++){
      let x=rnd()*w,y=rnd()*h,a=tau*rnd();
      const p=[x,y],v=[x+.8,y+.7];
      for(let j=0;j<10;j++){
        a+=rnd()*2-1;
        const r=(3+rnd()*16)*k;
        x+=r*cos(a);y+=r*sin(a);
        p.push(x,y);v.push(x+.6,y+.8);
        if(j===6)path(c,[x,y,x+12*cos(a+1.6),y+9*sin(a+1.6),x+21*cos(a+1.3),y+20*sin(a+1.3)],'#570a1538',1*k);
      }
      path(c,v,'#ffb07518',1.55*k);
      path(c,p,'#62091738',(1+rnd())*k);
    }
    function crater(x,y,r){
      const edge=[],inner=[];
      radial(c,x,y,r*1.52,r*1.22,'#ffb57347');
      for(let j=0;j<20;j++){
        const a=tau*j/20,t=r*(.92+rnd()*.12),u=t*cos(a),v=t*.78*sin(a);
        edge.push(x+u,y+v);
        inner.push(x+u*.85-r*.065,y+v*.78-r*.08);
      }
      path(c,edge,null,0,ramp(c,y-.8*r,r*1.56,['#bb513748','#8512206f','#eb764155']));
      path(c,inner,null,0,ramp(c,y-.74*r,1.3*r,['#4c0718d9','#75121ca2','#a9392261']));
      radial(c,x-r*.23,y-r*.18,r*.82,r*.61,'#5907188c');
      for(let j=0;j<20;j++){
        const i=j*2,n=(i+2)%40;
        const top=edge[i+1]<y;
        path(c,[edge[i],edge[i+1],edge[n],edge[n+1],inner[n],inner[n+1],inner[i],inner[i+1]],null,0,
          top?(j%2?'#50101924':'#60162039'):(j%3?'#ed814025':'#ffb56132'));
        if(j%3)path(c,[edge[i],edge[i+1],edge[n],edge[n+1]],top?'#66132552':'#f6834a74',.74+r*.009);
      }
      for(let i=0;i<34;i++){
        const a=tau*rnd(),b=r*(.78+rnd()*.49),u=x+b*cos(a),v=y+b*.8*sin(a),d=r*(.009+.052*rnd());
        oval(c,u+d*.6,v+d*.6,d*1.1,d*.72,'#54081564');
        path(c,[u-d,v,u-d*.4,v-d,u+.82*d,v-d*.35,u+d,v+d*.5,u-.58*d,v+d*.61],null,0,i%3?'#bf4828':'#ec7138');
      }
    }
    const holes=small?[[73,210,29],[324,441,20],[94,622,45],[166,486,12],[215,218,10]]:
      [[874,154,66],[210,514,36],[955,371,17],[525,576,16],[589,310,13],[565,124,9],[704,579,28]];
    for(const [x,y,r] of holes){
      crater(x,y,r);
      if(r<17)continue;
      // Fractures start at the crater lip and taper into the red clay.
      for(let j=0;j<5;j++){
        const a=x*1.17+j*2.39,b=r*(1.12+.32*sin(j+x));
        let u=x+cos(a)*r,v=y+sin(a)*r*.77;
        for(let l=0;l<5;l++){
          const q=a+sin(7.21*l+2*j)*.72,d=b*.27;
          const nx=u+d*cos(q),ny=v+d*sin(q)*.8;
          path(c,[u,v+1.6,nx,ny+1.6],'#ffaf6243',1.25);
          path(c,[u,v,nx,ny],'#63081677',(.9-l*.14)*r*.041);
          if(l===1||l===3)path(c,[u,v,u+cos(q+1.6)*d,v+sin(q+1.6)*d*.7,
            u+cos(q+1.1)*d*1.42,v+sin(q+1.1)*d],'#710f1a6b',.96);
          u=nx;v=ny;
        }
      }
    }
    function rock(x,y,r){
      const p=polygon(5,x,y,r,r*.72,rnd()*PI);
      oval(c,x+r*.47,y+r*.4,r*1.15,r*.75,'#38001547');
      slab(c,p,r*.42,'#d75630','#ad3019','#8e251d','#771622');
      path(c,[p[0],p[1],x-r*.28,y-r*.3,p[4],p[5],p[2],p[3]],null,0,'#ff934538');
    }
    for(let i=0;i<850;i++){
      const x=w*rnd(),y=h*rnd(),r=k*(.4+3.1*rnd()**3);
      if(r>k*2.7)rock(x,y,r*1.4);
      else oval(c,x,y,r,r*.65,i%4?'#5c071742':'#ffb46146');
    }
    const clusters=small?[[32,209],[357,440],[276,630],[168,192],[83,322]]:
      [[166,250],[427,529],[670,140],[604,553],[1062,450],[831,380],[1179,183]];
    for(const [x,y] of clusters)for(let i=0;i<13;i++){
      const drift=(rnd()-.5)*(45+39*cos(x)),q=(rnd()-.5)*34;
      const lean=sin(y*.19),size=.89+.3*cos(x*.72);
      rock(x+k*(drift+lean*q),y+k*(q-lean*drift*.64),k*size*(1+rnd()**2*12));
    }
    c.save();c.translate(w/2,h/2);c.scale(k,k*tilt);if(small)c.rotate(PI/2);
    const trail=route.flatMap(a=>[a.x,a.y]);
    // The eroded verge is wider on the shadowed side of the cut.
    path(c,trail,'#5b04152a',114);
    path(c,trail,'#65031349',101);
    path(c,trail,'#7f190f9d',94);
    path(c,trail,'#ae4321',88);
    path(c,trail,'#cc632a',84);
    path(c,trail,'#de853b',80);
    path(c,trail,'#e9984c',75);
    const sand=c.createLinearGradient(-500,-120,460,310);
    ['#c97a3b','#e89d52','#d88948','#ecaa5c','#d58040','#eea853'].forEach((col,i)=>sand.addColorStop(i/5,col));
    path(c,trail,sand,69);
    path(c,trail,'#feca6f20',61);
    for(let i=8;i<route.length;i+=9){
      const p=route[i],side=i%2?1:-1;
      c.save();c.translate(p.x,p.y);c.rotate(p.angle);c.scale(1,side);
      path(c,[-31,35,-6,26,10,26,25,30,39,39,-17,38],null,0,'#a3412016');
      path(c,[-21,33,-7,31,9,32,28,34],'#f4bb721f',2.2);
      c.restore();
    }
    for(const n of [-1,1]){
      const shelf=[],line=[];
      for(let i=0;i<route.length;i++){
        const a=route[i],off=n*(37+1.4*sin(i*.27)+.76*sin(i*.74));
        shelf.push(a.x-off*sin(a.angle),a.y+off*cos(a.angle));
        const cut=off*.73+n*1.9*sin(i*.07);
        line.push(a.x-cut*sin(a.angle),a.y+cut*cos(a.angle));
      }
      path(c,shelf,'#a746201f',3.3);
      path(c,line,'#b5633620',1.25);
    }
    for(let i=0;i<490;i++){
      const a=route[floor(rnd()*route.length)],d=(rnd()-.5)*66;
      const x=a.x-sin(a.angle)*d,y=a.y+cos(a.angle)*d;
      c.save();c.translate(x,y);c.rotate(a.angle+(rnd()-.5)*.8);
      const rx=3+17*rnd(),ry=1+3.4*rnd();
      path(c,[-rx,0,-rx*.32,-ry,rx*.36,-ry*.63,rx,ry*.12,rx*.25,ry*.6],null,0,i%3?'#ffd28216':'#9a482519');
      c.restore();
    }
    for(let i=0;i<1200;i++){
      const a=route[floor(rnd()*route.length)],d=(rnd()-.5)*85;
      const x=a.x-sin(a.angle)*d,y=a.y+cos(a.angle)*d,r=.22+rnd()*.95;
      oval(c,x,y,r*1.4,r*.67,i%3?'#90472323':'#ffdc8240');
    }
    for(let i=0;i<1000;i++){
      const a=route[floor(rnd()*route.length)],d=(rnd()<.5?-1:1)*(16+rnd()**.59*43);
      const x=a.x-sin(a.angle)*d,y=a.y+cos(a.angle)*d;
      c.save();c.translate(x,y);c.rotate(a.angle);
      const r=.4+rnd()*2.2;
      if(abs(d)<36)oval(c,0,0,1.3+r*2,r*.46,i%2?'#ffda891e':'#c0772f21');
      else oval(c,0,0,r,r*.72,i%2?'#ffb15265':'#7822224a');
      c.restore();
    }
    for(const a of route.filter((_,i)=>!(i%4))){
      const n=(rnd()-.5)*25;
      path(c,[a.x-8*cos(a.angle)-n*sin(a.angle),a.y-8*sin(a.angle)+n*cos(a.angle),
        a.x+9*cos(a.angle)-n*sin(a.angle),a.y+9*sin(a.angle)+n*cos(a.angle)],'#ffcd772a',1.1);
    }
    c.restore();
    // Distinct, offset layers expose an ochre lip and a deep purple fissure.
    function mesa(x,y,r,layers){
      const n=6+floor(rnd()*3),base=[],a0=rnd(),broad=.8+.36*rnd();
      const direction=(rnd()-.5)*.27,drift=(rnd()-.52)*.3;
      for(let i=0;i<n;i++){
        const a=a0+(i+(rnd()-.5)*.29)*tau/n,t=r*(.79+rnd()*.34);
        base.push(t*cos(a)*broad,t*.73*sin(a));
      }
      // The top overhangs its supporting beds. Project the silhouette onto
      // the ground, then add narrow contact shadows between successive ledges.
      const foot=base.map((v,i)=>v+(i%2?y:x));
      radial(c,x+r*.28,y+r*.25,r*1.62,r*1.29,'#320216c6');
      const cast=foot.map((v,i)=>v+(i%2?.14:.18)*layers*r);
      path(c,cast,'#65091b4d',r*.12,'#4804156b');
      path(c,foot.map((v,i)=>v+(i%2?.07:.09)*r),null,0,'#370318ba');
      let z=0;
      for(let j=0;j<layers;j++){
        const depth=r*(.095+(.07*rnd())),slope=direction*j;
        const scale=1-j*(.1+.095*rnd());
        const anchorX=x+j*drift*r,anchorY=y-z-depth+.02*j*r,p=[];
        z+=depth;
        for(let i=0;i<n;i++){
          const u=base[2*i],v=base[2*i+1],q=scale*(.89+.19*rnd());
          p.push(anchorX+q*(u*cos(slope)-v*sin(slope)),anchorY+q*(v*cos(slope)+u*sin(slope)));
        }
        path(c,p.map((v,i)=>v+(i%2?depth+.04*r:.024*r)),null,0,'#600918cf');
        const sandstone=c.createLinearGradient(anchorX-r*.7,anchorY-r*.86,anchorX+r*.6,anchorY+r*.6);
        sandstone.addColorStop(0,'#f47940');sandstone.addColorStop(.64,j%2?'#d3552e':'#df5f32');sandstone.addColorStop(1,'#b23823');
        slab(c,p,depth,sandstone,'#ae311e','#831915','#5f1016');
        for(let i=0;i<n;i++){
          const a=p[2*i],b=p[2*i+1],u=p[(2*i+2)%p.length],v=p[(2*i+3)%p.length];
          const dx=u-a,dy=v-b;
          const lip=.035+rnd()*.08;
          const ax=mix(a,anchorX,lip),ay=mix(b,anchorY,lip),ux=mix(u,anchorX,lip*.55),uy=mix(v,anchorY,lip*.55);
          path(c,[a,b,u,v,ux,uy,ax,ay],null,0,dx>dy?'#ffb65c51':'#7e221947');
          path(c,[ax,ay,ux,uy,anchorX-r*.1,anchorY-r*.06],null,0,i%3===0?'#ab31201c':i%3===1?'#ffb46710':'#ffc46219');
          if(dx>dy&&i%3)path(c,[a,b,u,v],'#ffb35e78',max(.65,r*.015));
          if(dx<0){
            path(c,[a,b,u,v,u,v+depth*.22,a,b+depth*.56],null,0,'#43091a31');
            if(dx<-r*.3){
              const d=.34+.15*sin(i*7+x),e=.56+.2*cos(u+y);
              path(c,[a,b+depth*d,u,v+depth*e,u,v+depth*(e+.11),a,b+depth*(d+.15)],null,0,'#ff96552c');
              path(c,[a,b+depth*(d+.24),u,v+depth*(e+.19)],'#51102456',max(.68,r*.01));
            }
            if(i%2)path(c,[u,v,u+dx*.02,v+depth,a,b+depth],null,0,'#5d05132f');
          }
          if(i%4===0){
            const sx=mix(a,u,.53),sy=mix(b,v,.53);
            path(c,[sx,sy,mix(sx,anchorX,.11),mix(sy,anchorY,.11),mix(sx,anchorX,.24)-r*.04,mix(sy,anchorY,.25)],'#8d241d7b',r*.016);
          }
        }
        if(j+1<layers){
          path(c,p.map((v,i)=>mix(v,i%2?anchorY:anchorX,.17)+r*.067),null,0,'#630e1885');
        }else if(r>43&&cos(y+x)<.86){
          // A fractured cap and a shadowed fault continuing down the face.
          const slope=.61*sin(x-y),bend=.16*cos(x+y);
          let index=1;
          for(let i=3;i<p.length;i+=2)if(p[i]+slope*p[i-1]>p[index]+slope*p[index-1])index=i;
          const u=p[index-1],v=p[index],nx=mix(u,anchorX,.64)+r*bend,ny=mix(v,anchorY,.62+slope*.28);
          const cut=[u,v+depth*.91,u+r*.024,v,mix(u,nx,.42)-r*.04,mix(v,ny,.35),nx,ny,
            nx+r*bend*.6,ny-r*.075,anchorX-r*slope*.56,anchorY-r*.08];
          path(c,cut.map((x,i)=>x+(i%2?0:r*.024)),'#ffb25b78',max(.75,r*.015));
          path(c,cut,'#731327aa',max(1,r*.022));
          path(c,[u,v+depth*.91,u-r*.074,v-r*.026,u+r*.027,v,u+r*.054,v+depth*.42],null,0,'#5e081881');
          path(c,[nx,ny,nx+r*.155,ny+r*.022,nx+r*.23,ny-r*.036],'#8c1f1b8c',max(.7,r*.014));
        }
      }
    }
    const mesas=small?[
      [-11,86,99,3],[57,112,56,2],[103,91,35,3],[412,164,50,2],[391,129,57,3],
      [19,338,62,3],[-7,403,83,2],[28,434,37,2],[448,605,91,3],[401,657,53,3],
      [385,697,32,2],[30,756,75,3],[82,785,55,2],[126,803,36,2]
    ]:[
      [-2,206,117,3],[84,190,84,3],[153,131,102,3],[224,98,57,3],[275,69,39,2],
      [800,-1,51,2],[982,74,79,2],[1088,122,104,3],[1199,167,84,3],[1256,215,48,3],
      [-18,607,68,2],[103,706,131,3],[231,654,80,3],[292,684,55,2],[373,741,94,3],
      [506,681,41,2],[565,705,48,3],[1007,655,61,2],[1080,601,57,3],[1169,620,92,3],
      [1277,580,105,3],[1255,700,110,2]
    ];
    for(const args of mesas)mesa(...args);
    const vignette=c.createRadialGradient(w/2,h/2,h*.2,w/2,h/2,hypot(w,h)*.54);
    vignette.addColorStop(0,'#5b001000');vignette.addColorStop(.64,'#65061717');vignette.addColorStop(1,'#3f031b6d');
    c.fillStyle=vignette;c.fillRect(0,0,w,h);
    nest(c);well(c);
    for(const a of s.pads)socket(c,a);
  }

  function nest(c){
    const p=screen(route[0]);
    c.save();c.translate(p.x,p.y);c.scale(k,k);
    shadow(c,10,9,66,50);
    path(c,polygon(10,26,21,61,44),null,0,'#42011366');
    slab(c,polygon(9,0,-6,69,55),15,'#703431','#65302a','#411c22','#301521');
    slab(c,polygon(10,0,-13,62,47),9,'#432533','#89472d','#612419','#3a1821');
    oval(c,0,-13,48,37,'#1d1020','#23121b',6);
    radial(c,0,-12,45,34,'#fff37c','#fa2a1000');
    oval(c,0,-14,31,23,'#f3290e','#ff5e195c',7);
    oval(c,0,-15,21,17,'#ffb22f');
    for(let i=0;i<11;i++){
      const a=i*tau/11-.1;
      if(small?sin(a)>.48:cos(a)>.6)continue;
      c.save();c.translate(49*cos(a),-14+38*sin(a));
      const height=(15+20*(.5+.5*sin(i*7.4)))*(sin(a)>.3?.53:1);
      const u=11*cos(a),v=9*sin(a)-height;
      const shape=polygon(5,0,0,18,14,a+.5);
      slab(c,shape,9,'#7c3d32','#603129','#421e26','#3c1722');
      path(c,[-16,-3,u,v,u+4,3,-4,12],null,0,'#58343e');
      path(c,[u,v,16,-1,9,8,-4,12],null,0,'#2d1d2b');
      path(c,[-16,-3,u,v,u*.35-6,v*.38],null,0,'#bd6d48');
      path(c,[u,v,u+5,v+10,u-1,v+12,u-5,v+7],null,0,'#cc6744');
      path(c,[5,3,u*.4,v*.44,u*.61,v*.74],'#ff6331',1.8);
      c.restore();
    }
    c.restore();
  }
  function well(c){
    const p=screen(route[route.length-1]);
    c.save();c.translate(p.x,p.y);c.scale(k,k);
    shadow(c,9,12,83,60);
    path(c,polygon(10,42,37,83,60),null,0,'#43121f83');
    path(c,[55,6,104,27,125,55,106,77,73,71,36,47],null,0,'#38102358');
    path(c,[49,27,70,20,89,29,106,54,93,61,72,54],null,0,'#340b194d');
    slab(c,polygon(12,0,-12,85,68,PI/12),21,'#98875e','#967044','#654446','#422830');
    slab(c,polygon(12,0,-18,81,65,PI/12),16,'#ecd295','#dfb373','#ba7645','#754445','#ffdfa0',1.3);
    slab(c,polygon(12,0,-22,73,58,PI/12),8,'#3e2e33','#cb8c49','#a2603b','#714233');
    oval(c,0,-20,61,47,'#20667b','#291f29',6);
    oval(c,0,-20,57,44,ramp(c,-64,87,['#183455','#167ea1','#42dfdb']),'#52d3e2',1.5);
    for(let i=0;i<6;i++){
      const a=i*tau/6;
      if(small?i===5:i===3)continue;
      const p1=[65*cos(a-.26),-21+52*sin(a-.26)],p2=[65*cos(a+.26),-21+52*sin(a+.26)];
      const left=[85*cos(a-.215),-26+68*sin(a-.215)],right=[85*cos(a+.215),-26+68*sin(a+.215)];
      slab(c,[...left,...right,...p2,...p1],24,'#ffe2a8','#d5864d','#97603e','#6b4442','#fff3c9',1.3);
      path(c,[...left,...p1,...p2],null,0,'#ffffe96b');
      const x=75*cos(a),y=-23+60*sin(a);
      c.save();c.translate(x,y);c.scale(1,tilt);c.rotate(a);
      box(c,-6,-10,11,20,2,'#9b663d');
      box(c,-5,-9,9,17,1,'#482834');
      box(c,-3,-7,4,14,1,'#67faff');
      c.restore();
    }
    c.restore();
  }
  function pulse(c){
    const t=reduced?0:clock,from=screen(route[0]),to=screen(route[route.length-1]);
    c.save();c.translate(from.x,from.y);c.scale(k,k);
    radial(c,0,-14,60,48,'#ffec8dc9','#ff210000');
    oval(c,0,-14,16+sin(t*4)*2,12+sin(t*4),'#ffefa6');
    oval(c,-1,-15,8,7,'#fffedb');
    for(let i=0;i<9;i++){
      const a=i*11,q=(t*.41+i*.23)%1;
      c.globalAlpha=sin(q*PI);
      oval(c,24*cos(a)+q*8,-17+14*sin(a)-q*51,1.8,2.4,'#ffbd50');
    }
    c.globalAlpha=1;
    if(s.countdown>0){
      c.scale(1,tilt);if(small)c.rotate(PI/2);
      for(let i=0;i<3;i++){
        c.globalAlpha=.6+.35*sin(t*5-i*1.35);
        const x=71+i*18;
        path(c,[x,-11,x+10,0,x,11],'#c46527',7);
        path(c,[x,-12,x+10,-1,x,10],'#ffedb9',5);
      }
    }
    c.restore();
    c.save();c.translate(to.x,to.y);c.scale(k,k);
    const hurt=lastHit>0;
    if(hurt){
      const u=clamp((.7-lastHit+(over()?s.resultTime:0))/.7,0,1);
      const r=reduced?83:57+u*52;
      if(u<1)oval(c,0,-13,r,r*.79,'#ee305421','#ff947fb3',4-3*u);
      radial(c,0,-35,118,97,'#ff3141d5','#ff081800');
    }
    for(let i=0;i<2;i++){
      const v=(t*.49+i/2)%1;
      c.globalAlpha=1-v;
      oval(c,0,-19,20+v*34,16+v*26,null,hurt?'#ffd3c5':'#c3fffd',1.7);
    }
    c.globalAlpha=1;
    oval(c,0,-19,20,11,'#09394d93');
    if(hurt)oval(c,0,-20,56,43,'#ff648aae');
    const y=-52+sin(t*2.7)*3;
    radial(c,0,y,64,65,hurt?'#ff3a59f5':'#4ffaffaf');
    c.translate(0,y);
    if(hurt&&!reduced)c.rotate(.13*sin(33*(lastHit-s.resultTime))*clamp(2*(lastHit-s.resultTime),0,1));
    const skin=hurt?['#ffa3a7','#ff396d','#ffc6d1','#cd1950','#fff2c3']:['#7ffbff','#1aa2ec','#91f5fd','#1050a1','#f6ffff'];
    const verts=[[0,-40],[26,-4],[18,10],[0,30],[-18,9],[-26,-4],[-7,-9],[9,-7],[0,6]];
    for(const [a,b,d,f] of [[0,1,7,1],[0,7,6,0],[0,6,5,4],[5,6,4,2],[6,8,4,1],[6,7,8,2],[7,1,8,3],[8,1,2,1],[2,3,8,3],[8,3,4,1]]){
      path(c,[...verts[a],...verts[b],...verts[d]],skin[f],.6,skin[f]);
    }
    path(c,[-26,-4,0,-40,26,-4,18,10,0,30,-18,9,-26,-4],hurt?'#ffccd8':'#c7ffff',1.6);
    path(c,[-16,-15,-5,-19,2,-32,3,-22,14,-20,3,-17,-3,-7,-4,-15],null,0,'#fffce0b5');
    c.restore();
  }
  // Articulated wing plates close on the dive and open on the return.
  function falcon(c){
    const home=screen(route[route.length-1]),d=s.dive,t=reduced?0:clock;
    let x=home.x-(small?-90:94)*k,y=home.y-(small?78:106)*k,angle=small?.13:-.22,fold=0;
    if(s.aim){
      const p=screen(s.aim),warm=.5+.5*sin(t*8);
      angle=atan2(p.y-y,p.x-x)-PI/2;
      fold=-.24*warm;
      radial(c,x,y,72*k,50*k,'#ffec92c2','#ffaa1000');
      if(!reduced)for(let i=0;i<7;i++){
        const a=i*2.85+t*1.6,r=(21+(.4*t+i*.4)%1*21)*k;
        path(c,[x+r*cos(a),y+r*.6*sin(a),x+1.24*r*cos(a+.23),y+.74*r*sin(a+.23)],'#fff0a7',1.8*k);
      }
    }
    if(d&&!reduced){
      const p=screen(d),v=d.hit?max(0,1-(d.t-.36)/.58):min(1,d.t/.36);
      const f=v*v*(3-2*v);
      const heading=atan2(p.y-y,p.x-x)-PI/2;
      angle=d.hit?mix(angle,heading,f):heading;
      const last=max(0,v-.23),u=last*last*(3-2*last);
      const ax=mix(x,p.x,u),ay=mix(y,p.y-17*k,u)-sin(last*PI)*72*k;
      x=mix(x,p.x,f);y=mix(y,p.y-17*k,f)-sin(v*PI)*72*k;
      if(!d.hit){
        c.save();c.lineCap='round';
        const streak=c.createLinearGradient(ax,ay,x,y);
        streak.addColorStop(0,'#ff9b2800');streak.addColorStop(1,'#fff5b4');
        for(const lane of [-1,0,1])path(c,[ax+lane*12,ay+lane*18,x,y+lane*7],streak,(lane?3:12)*k);
        c.restore();
      }
      fold=sin(v*PI)*.84;
    }
    y+=sin(t*3)*3*k;
    c.save();c.translate(x,y);c.scale(k*1.02,k*1.02);c.rotate(angle);
    const spread=.12*sin(t*6)-fold;
    if(d&&!reduced)radial(c,0,0,60,60,'#ffdd6770');
    for(const sign of [-1,1]){
      c.save();c.scale(sign,1);c.rotate(spread);
      path(c,[3,1,13,-10,39,-17,30,-1,20,5,13,9,6,7],ink,2,'#925832');
      path(c,[9,-7,39,-17,32,-8,17,-2],null,0,'#fff2c8');
      path(c,[11,0,32,-7,25,2,13,5],null,0,'#e9ad45');
      path(c,[9,4,21,3,14,10,8,9],null,0,'#58e2ec');
      path(c,[16,-4,31,-12,14,-8],null,0,'#ffbc55');
      c.restore();
    }
    path(c,[-8,-5,-6,-17,0,-11,6,-17,8,-5,7,8,0,15,-7,8],ink,1.5,'#ffcf6d');
    path(c,[-9,-4,0,-8,9,-4,6,4,0,8,-6,4],ink,1.7,'#323347');
    path(c,[-6,0,0,3,6,0],ice,2.3);
    path(c,[-4,7,0,14,4,7,0,5],null,0,'#ffe290');
    c.restore();
  }

  function socket(c,a){
    const p=screen(a);
    c.save();c.translate(p.x,p.y);c.scale(k,k);
    shadow(c,5,4,32,25);
    slab(c,polygon(10,0,-1,33,27,PI/10),8,'#827169','#705954','#493b43','#362331',ink,2.1);
    slab(c,polygon(10,0,-4,30,24,PI/10),4,ramp(c,-25,46,['#d9b795','#87766e']),'#be9884','#75645c','#513d44','#dab599',1.2);
    oval(c,0,-4,21,17,'#5b4b4c','#493b3f',2.4);
    oval(c,0,-3,19,15,'#796565');
    for(let i=0;i<6;i++){
      const b=tau*i/6;
      oval(c,25*cos(b),-4+20*sin(b),2,1.8,'#4e3535');
      oval(c,25*cos(b),-5+20*sin(b),1.5,1.2,'#efd2aa');
    }
    c.restore();
  }
  function bow(c,level,kick){
    const n=level===3?2:1;
    for(const a of [-1,1]){
      c.save();c.scale(1,a);
      if(kick)c.rotate(kick*.19);
      path(c,[4,3,14,7,9,16,-7,22,1,13,-1,6],ink,1.5,'#a86836');
      path(c,[3,5,14,7,9,14,-7,22,4,12],null,0,level===1?'#ffe9b6':'#ffb11b');
      path(c,[-8,21,-16,0],'#fff4cd',1.1);
      path(c,[-12,5,-18,14,-5,13,1,7],ink,1.5,'#ffecce');
      c.restore();
    }
    c.translate(-kick*6,0);
    for(let i=0;i<n;i++){
      const y=(i-(n-1)*.5)*12;
      box(c,-12,y-5,34+level*3,10,3,'#76584a',ink,1.7);
      box(c,-8,y-5,31+level*3,6,2,'#ffdd9b');
      path(c,[-5,y-4,17+level*3,y-4],'#fff4c8',1.35);
      path(c,[5,y,17+level*3,y],'#8c543b',2.4);
      for(let j=0;j<3;j++)path(c,[7+j*3,y-3,7+j*3,y+1],'#75513f',1.15);
      box(c,15+level*3,y-6,9,12,2,'#352930');
      box(c,16+level*3,y-6,6,9,2,'#b99169');
      path(c,[20+level*3,y,30+level*3,y],gold,2.3);
      if(kick>.52){
        const x=27+level*3;
        radial(c,x+3,y,25,18,'#fff78adb','#ff890000');
        path(c,[x,y-4,x+21,y,x,y+4],null,0,'#fffada');
      }
    }
    path(c,[-16,-6,-5,-11,6,-6,9,0,6,6,-5,11,-16,6],ink,2,'#f1bb68');
    path(c,[-12,-5,-4,-7,2,-5,6,0,2,5,-4,7,-12,5],null,0,'#503537');
    path(c,[-9,-4,-1,-3,3,0,-1,3,-9,4],null,0,'#fff08c');
    path(c,[-8,-4,-1,-3,3,0,-7,-1],null,0,'#fffce2');
    for(let j=0;j<2;j++)box(c,-15+j*2,-4,1.3,8,0,'#c48547');
  }
  function spire(c,level,kick){
    const y=-16-level*3+kick*4;
    for(let i=0;i<3;i++){
      const a=i*tau/3-PI/2,x=16*cos(a),v=9*sin(a);
      path(c,[x-7,v,x,y+v*.45-2,x+7,v,x,v+5],ink,1.4,'#db9246');
      path(c,[x-7,v,x,y+v*.45-2,x,v+5],null,0,'#ffedcd');
    }
    oval(c,0,-3,13,10,'#38596b',ink,2);
    radial(c,0,y,22+kick*14,28+kick*9,'#73ffffd6','#29cdff00');
    path(c,[0,y-16,-11,y,0,y+13,11,y],ink,1.7,'#249cd5');
    path(c,[0,y-16,-11,y,0,y+3,11,y],null,0,ice);
    path(c,[0,y-16,-11,y,-4,y-2],null,0,'#fbfff7');
    for(let i=0;i<level;i++){
      const r=15+i*1.1,b=y+3+i*5;
      c.beginPath();c.ellipse(0,b,r,r*.44,0,-.3,PI+.45);
      c.strokeStyle='#214654';c.lineWidth=4;c.stroke();
      c.strokeStyle=ice;c.lineWidth=2;c.stroke();
    }
  }
  function tower(c,a,i){
    const p=screen(a),selected=s.selected===i||(!s.aim&&hot==='pad'+i);
    c.save();c.translate(p.x,p.y);c.scale(k,k);
    if(selected)oval(c,0,-2,36,29,null,'#9bffff',3);
    if(!a.level){
      const on=selected||s.wave===1&&s.countdown>0;
      if(on)radial(c,0,-6,24,20,'#ffc15669');
      const r=on&&!reduced?9+1.15*sin(clock*3-.4*i):9;
      for(const line of [[-r,-4,r,-4],[0,-4-r,0,-4+r]]){
        path(c,line,'#62433d',6);path(c,line,on?'#fff5b6':'#e7d7bb',4);
      }
      c.restore();return;
    }
    if(!reduced&&a.grow>0){
      const size=1-.29*(a.grow/.36)**3+.14*sin(a.grow/.36*PI);
      c.scale(size,size);
    }
    const frost=a.type===1,bright=frost?ice:gold,angle=a.angle+(small?PI/2:0);
    path(c,[1,16,24,-9,45,9,47,19,32,31,15,28],null,0,'#3b051750');
    c.save();c.translate(31,23);
    oval(c,0,0,25,17,'#39051869');
    if(frost){
      path(c,[-8,4,0,-6,16,2,34,19,23,25],null,0,'#42071472');
      path(c,[19,22,25,14,39,19,46,29,32,31],null,0,'#39091b6f');
    }else{
      c.scale(1,tilt);c.rotate(angle);
      path(c,[-8,-7,30,-5,40,0,30,6,-8,7],null,0,'#40051c73');
      path(c,[-5,-21,9,-14,14,-7,14,7,9,14,-5,21],'#48091d65',6);
    }
    c.restore();
    slab(c,polygon(10,0,-10,28,22,PI/10),9,'#492d31','#ffdfa0','#a76c47','#572f35',ink,1.7);
    const rim=c.createLinearGradient(-18,-28,17,7);
    rim.addColorStop(0,'#e1ac70');rim.addColorStop(.45,'#9b7156');rim.addColorStop(1,'#4e2d38');
    oval(c,0,-10,26,20,rim,a.level>1?bright:'#dbc6a0',2);
    oval(c,0,-10,22,17,'#442e32',ink,1);
    for(let j=0;j<12;j++){
      const a=j*PI/6;
      path(c,[22*cos(a),-10+17*sin(a),25*cos(a),-10+19*sin(a)],j%3?'#3e2f32':'#ffe0a2',1.35);
    }
    oval(c,0,-11,17,13,'#6d5051','#352b2e',1);
    path(c,[-16,-12,-12,-18,-5,-22,3,-23],'#f4c985',1.8);
    for(let j=0;j<a.level;j++){
      const x=(j-(a.level-1)*.5)*9;
      path(c,[x-2,12,x+2,12],ink,6);path(c,[x-2,12,x+2,12],bright,3);
    }
    c.translate(0,-14);
    if(frost)spire(c,a.level,a.kick/.15);
    else{
      c.scale(1,tilt);c.rotate(angle);
      bow(c,a.level,a.kick/.15);
    }
    c.restore();
  }

  // Adjacent ranks fan out where fast runners pass heavy armour. Their
  // ground targets remain on the simulation route, including during aim.
  function pose(e){
    const {shift,lift,guard,leader}=spread.get(e)||{shift:0,lift:0};
    const stride=reduced?0:e.at/(e.kind>1?7:5);
    let high=e.kind===1?25+lift*(19-e.lane*.62)+sin(stride*.8)*4:
      e.kind===3?6+sin(stride)*.9:e.kind===2?5+sin(stride)*.64:4+sin(stride*2)*1.25;
    let x=e.x-shift*sin(e.angle),y=e.y+shift*cos(e.angle);
    if(guard&&e.kind===1){
      // Flyers bank to either side of the scorpion. The overpassing wing
      // rises briefly to keep the back plate and its status bar visible.
      const side=e.lane===-4?-1:1,along=e.at-leader.at;
      const dx=small?leader.y-y:x-leader.x;
      const dy=tilt*(small?x-leader.x:y-leader.y);
      const flank=(small?-1:1)*(side*82+along*.18);
      const offset=mix(dx,flank,guard);
      const cross=along*side<0?sin(PI*guard):0;
      const alt=mix(high,(dy+52+4*sin(stride*.65))/.95,guard);
      high=max(18,mix(alt,(dy+118)/.95,min(1,Math.sqrt(cross)*1.6)));
      if(small)y=leader.y-offset;
      else x=leader.x+offset;
    }
    const hit=fx.findLast(f=>f.kind==='hit'&&f.unit===e);
    return {x,y,stride,high,hit};
  }
  function creature(c,e,body=pose(e)){
    const p=screen(body),boss=e.kind===3,fly=e.kind===1,heavy=e.kind>1,unit=brood[e.kind].size;
    const {stride,high,hit}=body,angle=e.angle+(small?PI/2:0);
    const stun=hit?1-hit.t/hit.duration:0,pulse=stun**2;
    c.save();c.translate(p.x,p.y);c.scale(k*unit,k*unit);
    if(e.chill)oval(c,0,0,21,15,'#57fcff31','#bdffff8c',1);
    if(!fly)radial(c,2,3,23,14,'#5e111879');
    const cast=fly?min(48,high):high;
    c.save();c.translate(4+cast*.84,1+cast*.66);c.scale(1,tilt);c.rotate(angle);
    const shade=fly?'#50131f58':'#4a0f2176';
    oval(c,0,0,18,13,shade);
    if(fly){
      for(const q of [-1,1])path(c,[1,5*q,-14,22*q,-22,20*q,-9,4*q],null,0,shade);
    }
    if(boss){
      path(c,[12,-13,28,-17,33,-11],shade,7);
      path(c,[12,10,26,17,33,12],shade,7);
      path(c,[-12,0,-18,9,-14,19,-2,21],shade,6);
    }
    c.restore();
    c.save();c.translate(0,-high-pulse*2.4);c.scale(1,tilt);c.rotate(angle);
    c.translate(-pulse*(heavy?2.3:3.4),0);
    if(stun)c.rotate((heavy?.074:.105)*sin(2*PI*stun)*stun);
    const bright=pulse>.23?'#fffddb':e.chill?ice:boss?'#ff8b16':'#ff6238';
    const glaze=e.blink?'#ffdfaa':e.chill?'#5ea8d5':fly?'#41899d':heavy?'#665579':'#755378';
    if(boss){
      let x=-11,y=0;
      for(let j=1;j<=6;j++){
        const a=.51*j+.33*sin(stride*.36-j*.25)+.12*sin(stride*.81);
        x-=6*cos(a);y+=5.2*sin(a);
        oval(c,x,y,4.7,4.2,'#483049',ink,1.15);
        oval(c,x-.9,y-1.6,3.8,2.1,'#95604e');
        path(c,[x-3,y-2,x+1,y-1],bright,1.3);
      }
      path(c,[x-4,y,x+1,y-6,x+11,y-1,x+15,y+6,x+6,y+3,x,y+4],ink,1.2,'#ac3c2b');
      path(c,[x+1,y-5,x+13,y+4,x+5,y],null,0,bright);
    }
    for(const dir of [-1,1]){
      c.save();c.scale(1,dir);
      if(fly){
        const lift=sin(stride*1.7)*6;
        path(c,[1,3,-3,14+lift,-20,17+lift,-17,8,-9,3],ink,1.1,'#da7854cb');
        path(c,[3,3,-2,19+lift,-22,24+lift,-11,6],ink,1.2,'#ffbf74d9');
        path(c,[1,6,-5,15+lift,-17,21+lift],'#ffe796',1.25);
        path(c,[-1,5,-18,22+lift,-6,16+lift],null,0,'#fff6b8bf');
      }else{
        for(let i=0;i<3;i++){
          const x=9-i*9,phase=stride*(heavy?.73:1.04)+i*PI+dir;
          const offset=sin(phase)*(boss?5:3),v=(boss?21:17)-max(0,cos(phase))*3;
          path(c,[x,6,x+offset-3,13,x+offset+2*i-4,v],ink,boss?3.5:2.4);
          path(c,[x,7,x+offset-3,12],boss?'#b47746':'#826278',1.2);
          if(boss)oval(c,x+offset-3,13,1.8,1.5,'#dfa05e',ink,.65);
        }
      }
      if(boss){
        c.save();c.translate(15,9);c.rotate(-.29*sin(stride*.43+dir)-.16+.2*pulse);
        path(c,[-8,2,2,0,9,-3,20,2,9,3,14,7,21,6,16,11,7,11,1,7,-4,8],ink,1.25,'#4e3241');
        path(c,[0,1,9,-3,19,1,7,0,3,4],null,0,'#eba04b');
        path(c,[6,9,11,10,16,8],bright,1.7);
        if(stun){
          c.save();c.globalAlpha*=pulse;
          path(c,[0,1,8,-3,19,2,9,3,14,7,21,6,16,11,7,11,1,7],null,0,'#fff6bf');
          c.restore();
        }
        oval(c,3,4,3.1,3,'#c1844b',ink,1);
        c.translate(5,2);c.rotate(-.28*(1+sin(stride*.69+dir)));
        path(c,[0,0,5,-4,15,-2,10,0,4,2],ink,1.05,'#b06132');
        path(c,[2,-1,6,-3,14,-2],null,0,'#ffe6a1');
        c.restore();
      }
      c.restore();
    }
    if(!reduced)c.rotate((heavy?.039:fly?.083:.064)*sin(stride));
    if(fly){
      const carapace=e.chill?'#42d0f9':'#21b59d';
      path(c,[-24,0,-13,-6,-2,-7,4,-10,15,-8,19,-2,19,3,14,9,4,10,-2,6,-13,6],ink,1.3,'#102b3e');
      path(c,[-21,0,-11,-4,1,-5,1,6,-10,4],null,0,carapace);
      for(let j=0;j<3;j++){
        const d=-12+j*4;
        path(c,[d+3,-5,d,0,d+3,5],ink,1.3);
      }
      for(const q of [-1,1]){
        path(c,[10,5*q,17,9*q,24,7*q],ink,1.5);
        oval(c,11,5*q,5.4,4.5,'#ffb13a',ink,1.2);
        oval(c,12.5,4.6*q,2.1,2.4,'#fff9b4');
      }
      path(c,[-3,0,4,-8,10,-1,5,8],ink,1.2,carapace);
      path(c,[-2,-1,4,-6,8,-2,2,0],null,0,'#dcfff0');
    }else{
      path(c,[-18,0,-12,-11,1,-13,13,-8,17,0,13,8,2,13,-12,11],ink,1.3,'#2d2138');
      path(c,[1,-11,12,-7,15,0,12,7,1,11,5,0],null,0,glaze);
      for(const d of [-1,1]){
        c.save();c.scale(1,d);
        path(c,[-16,1,-11,10,-2,12,3,1],ink,1,'#482d43');
        path(c,[-15,1,-9,7,-1,8,3,1],null,0,glaze);
        path(c,[-12,2,-7,5,-4,5],bright,1.8);
        path(c,[9,3,15,5,18,3],ink,2.8);
        path(c,[11,3,15,4],bright,1.8);
        c.restore();
      }
      if(heavy){
        path(c,[-10,-2,-5,-9,6,-10,11,0,6,10,-5,9,-10,2],ink,1.2,'#7c523d');
        path(c,[-10,-2,-5,-9,6,-10,11,0,0,-4],null,0,'#d58b46');
        path(c,[-6,0,1,-6,7,0,1,6],ink,1.3,bright);
        if(boss){
          path(c,[11,-2,25,0,11,2],ink,1,'#ffc85e');
          path(c,[-4,0,1,-4,5,0,1,3],null,0,'#fff3af');
          for(let j=0;j<2;j++)path(c,[-13+j*3,-7,-16+j*3,0,-13+j*3,7],'#d49a69',1.05);
        }
      }
    }
    // Light stays fixed in canyon space as the armoured shell turns.
    const ux=cos(-angle-2.37),uy=sin(-angle-2.37);
    const shine=c.createLinearGradient(ux*15,uy*15,-ux*15,-uy*15);
    shine.addColorStop(0,'#ffe6ba86');shine.addColorStop(.38,'#fdb67c14');shine.addColorStop(1,'#28102299');
    path(c,fly?[-21,0,-12,-5,13,-8,18,0,13,8,-12,5]:
      [-17,0,-11,-10,1,-12,12,-7,16,0,12,7,1,12,-11,10],null,0,shine);
    if(stun){
      const tint=hit.ice?'#ceffff':'#fffadf';
      c.save();c.globalAlpha*=pulse*.84;
      path(c,[-18,0,-12,-11,1,-13,13,-8,17,0,13,8,2,13,-12,11],tint,1.1,tint);
      c.restore();
    }
    c.restore();
    const spell=s.aim||s.dive&&!s.dive.hit&&s.dive;
    if(spell&&distance(spell,e)<=radius){
      const r=boss?23:21;
      for(const side of [-1,1])path(c,[side*(r-5),-high-9,side*r,-high,side*(r-5),-high+9],'#fff5a2',2.4);
    }
    c.restore();
  }
  // Draw bars after weapons and wings. Reserve vertical space above the
  // nearest shell instead of letting the following creature cover its bar.
  function health(c,actors){
    const bars=[];
    for(const [e,body] of actors){
      const boss=e.kind===3;
      if(e.hp===e.max&&!boss)continue;
      const p=screen(body),u=brood[e.kind].size*k;
      const width=boss?40*u:max(18,u*28),h=max(small?3.7:4.7,u*4.5);
      const above=boss?35+7*max(0,-sin(e.angle+(small?PI/2:0))):e.kind===1?22:21;
      let y=p.y-u*(body.high+above);
      for(const b of bars)if(abs(b.x-p.x)<(width+b.width)/2+1&&abs(y-b.y)<h+2)y=b.y-h-2;
      bars.push({x:p.x,y,width});
      const hit=body.hit,v=hit?1-hit.t/hit.duration:0;
      const edge=small?.78:1,x=p.x-width/2,r=width-edge*2;
      box(c,x,y,width,h,1.3,'#211926');
      if(hit)box(c,x+edge,y+edge,min(1,(e.hp+hit.power*v)/e.max)*r,h-edge*2,.4,'#fff6d0');
      box(c,x+edge,y+edge,max(1.2,r*e.hp/e.max),h-edge*2,.5,e.hp>e.max*.45?'#9cf581':e.hp>e.max*.2?gold:'#ff6d52');
    }
  }
  function shots(c,actors){
    for(const b of s.shots){
      const body=actors.get(b.target),end=screen(body),p=screen(b),r=b.type?26:14;
      const u=b.t/(b.t+distance(b,b.target)/(b.type?535:790));
      const origin=screen(b.target);
      p.x+=u*(end.x-origin.x);p.y+=u*(end.y-origin.y);
      end.y-=body.high*brood[b.target.kind].size*k;
      const y=p.y-k*mix(b.type?37:16,body.high*brood[b.target.kind].size,u);
      c.save();c.translate(p.x,y);c.scale(k,k);
      c.rotate(atan2(end.y-y,end.x-p.x));
      radial(c,-2,0,r,r*.75,b.type?'#56ffffcb':'#ffed76bc');
      path(c,[-r*1.5,0,2,3.8,7,0,2,-3.8],null,0,b.type?ice:'#ffcd3c');
      path(c,[-r,0,3,2,7,0,2,-2],null,0,'#fffef3');
      c.restore();
    }
  }
  // One broad pulse, then a smaller hot core. Smoke drifts behind the
  // armour pieces while their shadows land on the surface underneath.
  function shatter(c,t){
    const u=clamp(t/.64,0,1),out=1-(1-u)**3,fade=clamp((1.24-t)*2,0,1);
    const r=35+out*133;
    c.globalAlpha=fade;
    radial(c,0,0,94,69,'#48142fdc','#77241200');
    for(let i=0;i<9;i++){
      const a=i*2.4,x=cos(a),y=sin(a)*.75,d=22+18*(i%3);
      path(c,[x*4,y*4,x*24,y*24,x*24-y*8,y*24+x*5,x*d,y*d],'#8220189e',2);
    }
    if(t<.64){
      c.globalAlpha=1-u;
      oval(c,0,0,r,r*.75,null,'#fff4c6',1+4*(1-u));
      oval(c,0,0,r*.91,r*.68,null,'#ffe6a886',1.8);
      for(let j=0;j<20;j++){
        const a=j*2.4,b=a+.16+.16*(j%3),d=r*(.83+.064*(j%4));
        path(c,[cos(a)*d,sin(a)*d*.75,cos(b)*d,sin(b)*d*.75,cos(a+.12)*d*.91,sin(a+.12)*d*.65],null,0,'#ffb34e67');
        if(t<.3){
          const q=(1-t/.3),l=(50+30*(j%5))*(1-q*q)+40;
          path(c,[cos(a-.048)*d*.35,sin(a-.048)*d*.31,cos(a)*l,sin(a)*l*.88,
            cos(a+.045)*d*.35,sin(a+.045)*d*.31],null,0,'#fff7bdcd');
        }
      }
    }
    c.globalAlpha=min(1,t*8)*fade;
    for(let j=0;j<13;j++){
      const a=j*2.4,b=out*(22+7*(j%5)),x=cos(a)*b+t*26;
      const y=sin(a)*b*.61-t*(44+14*(j%5)),d=9+out*12+t*(9+j%4);
      radial(c,x,y,d*1.52,d*1.42,'#501f2fdf','#993f2700');
      oval(c,x,y,d,d*.89,'#541d2e59');
      oval(c,x-3,y+6,d*.78,d*.68,'#d0542448');
    }
    for(let j=0;j<5;j++){
      const age=t-j*.078;
      if(age<0||age>.48)continue;
      const v=age/.48,a=j*2.4,d=j?26+v*16:0,x=d*cos(a),y=d*sin(a)*.68-9-32*v;
      const size=(j?31:65)*(1-v*.67);
      c.globalAlpha=(1-v)**.8;
      radial(c,x,y,size*2.4,size*2,'#ffffcb','#ff681700');
      // Jagged flames curl upward between the broken shell plates.
      c.save();c.translate(x,y);c.scale(size,size);
      c.rotate(.28*sin(3*j+v*5));
      path(c,[-.65,.6,-1,.17,-1.23,-.52,-.65,-.27,-.67,-1.17,-.28,-.85,
        .15,-1.35-v*.5,.34,-.67,.88,-1.1,.72,-.34,1.14,-.6,.89,.42,.3,.85],
        null,0,'#ff9b28da');
      path(c,[-.54,.53,-.82,-.26,-.33,-.1,-.38,-.99,.09,-.42,.39,-1.03,
        .43,-.11,.88,-.43,.57,.53,.15,.78],null,0,'#fff195');
      path(c,[-.5,.17,-.32,-.32,.08,-.14,.28,-.5,.48,.34,-.05,.59],null,0,'#fffdf2');
      c.restore();
    }
    for(let i=0;i<22;i++){
      const a=i*2.4,flight=.38+(i%6)*.07,q=clamp(t/flight,0,1);
      const d=10+q*(2-q)*(43+18*(i%6)),x=cos(a)*d,y=sin(a)*d*.7;
      const high=4*q*(1-q)*(40+(i%4)*19);
      c.globalAlpha=clamp((flight+.34-t)*3,0,1);
      oval(c,x+high*.5,y+high*.35,7,3,'#4510265c');
      c.save();c.translate(x,y-high);c.rotate(a+q*7);
      const size=.6+i%4*.18;
      c.scale(size,size);
      path(c,[-8,-2,0,-6,9,1,1,5,-4,4],ink,1,i%2?'#623548':'#ab4931');
      path(c,[-8,-2,0,-6,9,1,-1,1],null,0,i%3?'#f89d4e':'#ffce64');
      path(c,[-6,-3,0,-6,4,-3],'#ffe69d',1.4);
      c.restore();
    }
    for(let i=0;i<44;i++){
      const a=i*2.4,life=.35+.095*(i%10),v=t/life;
      if(v>=1)continue;
      const d=(1-(1-v)**3)*(41+17*(i%7));
      const x=cos(a)*d+t*23,y=sin(a)*d*.8-v*(61+14*(i%6));
      c.globalAlpha=clamp((1-v)*3,0,1);
      path(c,[x-cos(a)*14*(1-v),y+(3-sin(a)*9)*(1-v),x,y],'#ff8b22',2.8);
      oval(c,x,y,1.35+(i%3)*.52,1.65,'#fffbb0');
    }
    if(t<.34){
      c.globalAlpha=(1-t/.34)**2;
      radial(c,0,-9,270,205,'#ffffed','#ffc02000');
      radial(c,0,-9,305,13,'#fffcdc','#ffda5c00');
    }
  }
  // Brief plumes stay on the ground while the struck unit moves on.
  function dust(c){
    for(const f of fx){
      const broken=f.kind==='burst';
      if((!broken&&f.kind!=='spark')||f.size>1.8)continue;
      const v=f.t/f.duration,u=1-(1-v)**3;
      const p=screen(f),size=k*(broken?f.size:0.72),seed=f.x+f.y;
      c.save();c.translate(p.x,p.y);c.scale(size,size);
      c.globalAlpha=sin(PI*v)*(broken?.73:.45);
      for(let j=0;j<(broken?4:2);j++){
        const a=j*2.39+seed,d=(12+j*4)*u,x=cos(a)*d+v*12,y=sin(a)*d*.65-v*23;
        const r=5+u*(8+j*1.6);
        oval(c,x,y,r,r*.79,'#71364194');
        oval(c,x-2,y-3,r*.88,r*.71,'#ef995574');
      }
      c.globalAlpha=1-v*v;
      for(let j=0;j<(broken?7:4);j++){
        const a=j*2.39+seed,d=(29+8*(j%3))*u;
        const x=cos(a)*d,y=sin(a)*d*.69,height=4*v*(1-v)*(12+8*(j%4));
        oval(c,x+height*.4,y+height*.26,3.8,1.9,'#52112059');
        c.save();c.translate(x,y-height);c.rotate(a+v*7);
        path(c,[-4,1,-1,-3,4,-1,2,2],null,0,'#52253b');
        path(c,[-4,1,-1,-3,4,-1],null,0,broken?'#c06f48':'#ffb551');
        c.restore();
      }
      c.restore();
    }
  }
  function effects(c,labels){
    if(!labels&&!reduced){
      const blast=fx.find(f=>f.kind==='burst'&&f.size>1.8&&f.t<.31);
      if(blast){
        const p=screen(blast);
        c.save();c.globalAlpha=(1-blast.t/.31)**2;
        c.fillStyle='#ffedc965';c.fillRect(0,0,w,h);
        radial(c,p.x,p.y,680*k,535*k,'#fff8cdce','#ffdd8b00');
        c.restore();
      }
    }
    for(const f of fx){
      if(f.kind==='hit'||labels!==(f.kind==='credit'||f.kind==='breach'||f.kind==='rank'))continue;
      if(f.kind==='spark'&&f.t>=.134)continue;
      const p=screen(f),v=f.t/(f.kind==='spark'?.134:f.duration),z=1-(1-v)**3;
      if(f.kind==='breach'&&v<.48){
        c.save();c.globalAlpha=max(0,1-v*2.1);
        creature(c,f.unit);c.restore();
      }
      c.save();c.translate(p.x,p.y);c.scale(k,k);
      c.globalAlpha=clamp((1-v)*3,0,1);
      if(f.altitude)c.translate(0,-f.altitude*(1-v));
      if(f.kind==='pin'){
        const r=f.size*(22+v*15);
        c.globalAlpha=1-v;
        for(let i=0;i<4;i++){
          c.beginPath();c.ellipse(0,-6,r,r*tilt,0,i*PI/2-.38,i*PI/2+.38);
          c.lineWidth=2.8;c.strokeStyle='#fff19a';c.stroke();
        }
      }else if(f.kind==='miss'){
        c.globalAlpha=1-v;
        c.setLineDash([11,10]);oval(c,0,0,radius,radius*tilt,null,'#ffb8a1',3);
        c.setLineDash([]);
        for(const t of [-1,1])path(c,[-8,-8*t,8,8*t],'#ffdfc2',4);
      }else if(labels){
        const rank=f.kind==='rank',leak=f.kind==='breach',color=leak?'#ffb1a3':rank?ice:'#ffe279';
        const bounty=!rank&&!leak&&Number(f.value)>=120;
        const sign=stage(f).y<145||f.below?1:-1;
        const y=sign*((bounty?82:rank?65:leak?60:f.rise||43)+(reduced?0:z*25));
        const size=small?22:bounty?17:rank?17:leak?19:14.5;
        if(bounty){
          const half=small?39:31;
          box(c,-half,y-size*.77,half*2,size*1.54,7,'#381522e8','#ffd873',1.2);
        }else if(!rank&&!leak)c.translate(f.nudge||17*(1-v),0);
        if(leak){
          c.translate(small?0:-51,0);
          box(c,-52,y-16,104,32,5,'#591728ed','#ff9079',1.3);
        }
        c.font='800 '+size+'px '+uiFont;c.textAlign='center';c.textBaseline='middle';
        c.strokeStyle='#35131fd8';c.lineWidth=4;c.strokeText(f.value,0,y);
        label(c,f.value,0,y,size,color,800,'center');
      }else if(['nova','ice','build'].includes(f.kind)){
        const build=f.kind==='build',nova=f.kind==='nova',r=build?48:nova?radius:f.size;
        const tint=build?'#fff5b4':nova?'#ffe9a4':ice,ring=r*(reduced?1:.27+z*.73);
        oval(c,0,0,ring,ring*tilt,nova?'#ffd55426':'#93fdfe0c',tint,nova?1.8+3*(1-v):1.2);
        radial(c,0,-6,ring*.84,ring*.71,nova?'#fff68f75':'#b0ffff49');
        if(!reduced){
          for(let j=0;j<(nova?19:5);j++){
            const a=j*7.541,d=ring*(.55+.45*sin(j*12)**2),x=cos(a)*d,y=sin(a)*d*tilt;
            path(c,[x*.8,y*.8,x,y-sin(v*PI)*(nova?28:15)],tint,(1-v)*3.2);
          }
          if(nova){
            if(v<.35)radial(c,0,0,85,82,'#fffce6ed');
            for(let j=0;j<8;j++){
              const a=j*PI/4+v*.45,b=radius*(.37+.7*z);
              c.save();c.translate(cos(a)*b,sin(a)*b*tilt-32*sin(PI*v));c.rotate(a);
              path(c,[-10,0,-4,-4,8,-2,15,0,3,2,-1,1,-2,3],null,0,'#fff399');
              c.restore();
            }
          }
        }
      }else{
        const burst=f.kind==='burst',sz=f.size||.64;
        if(!burst&&f.unit){
          const body=pose(f.unit),pt=screen(body);
          c.translate((pt.x-p.x)/k,(pt.y-p.y)/k-body.high*brood[f.unit.kind].size+4);
        }
        if(burst&&sz>1.8&&!reduced){
          shatter(c,f.t);
          c.restore();continue;
        }
        c.scale(sz,sz);c.translate(0,-8);
        if(burst&&!reduced){
          c.globalAlpha=.48*(1-v);
          for(let i=0;i<4;i++){
            const size=7+z*10;
            const x=cos(i*3.4)*z*23+v*15,y=sin(i*3.4)*z*16-19*v;
            oval(c,x,y,size,size*.8,'#61262b7a');
          }
          c.globalAlpha=(1-v)**1.5;
        }
        if(!burst)c.globalAlpha=(1-v)**1.45;
        radial(c,0,0,44,41,burst?'#ffec93fa':'#ffb652bc','#ff863100');
        oval(c,0,0,14*(1-v),12*(1-v),'#fffdd5');
        if(!reduced)for(let j=0;j<(burst?12:5);j++){
          const a=j*2.39,d=z*(burst?45:28)+4;
          path(c,[cos(a)*d*.67,sin(a)*d*.64,cos(a)*d,sin(a)*d],j%3?'#ffe497':'#f39440',2.4);
        }
      }
      c.restore();
    }
  }
  function reticle(c){
    const a=s.pads[s.selected],d=s.dive&&!s.dive.hit?s.dive:null;
    const target=s.aim||d||a;
    if(!target)return;
    const aim=target!==a,p=screen(target);
    const r=(aim?radius:a.level?range(a):arms[hot==='buy1'?1:0].reach[0])*k;
    const tint=aim?'#fff1a8':'#85faff',f=aim||reduced?1:min(1,menuAge*7);
    c.save();c.translate(p.x,p.y);c.scale(1,tilt);
    c.globalAlpha=.55+.45*f;
    oval(c,0,0,r,r,aim?'#ffda3932':'#37ddff20','#48113852',5);
    oval(c,0,0,r,r,null,tint,small?2:2.6);
    if(aim){
      for(let j=0;j<4;j++){
        c.rotate(PI/2);
        path(c,[r-11,-8,r-23,0,r-11,8],tint,3);
        path(c,[8,0,19,0],tint,3);
      }
      oval(c,0,0,4,4,tint);
      if(d){
        const q=max(0,1-d.t/.36);
        oval(c,0,0,r*q,r*q,'#fffdae20',ivory,3);
      }else if(!reduced){
        const rad=r+5+3*sin(clock*6);
        for(let i=0;i<4;i++){
          const a=i*PI/2+clock*.9;
          c.beginPath();c.arc(0,0,rad,a-.32,a+.32);
          c.strokeStyle='#ffe16a';c.lineWidth=2;c.stroke();
        }
      }
    }
    c.restore();
  }

  // Dark cut-metal HUD over the uninterrupted playing field.
  function panel(c,x,y,width,height,edge='#ffd78758',fill='#221922ed'){
    const a=x-width/2,b=y-height/2;
    box(c,a,b+3,width,height,7,'#2d061b51');
    box(c,a,b,width,height,7,fill,edge,1.35);
  }
  function coin(c,x,y,size=9){
    c.save();c.translate(x,y);c.scale(size/10,size/10);
    slab(c,polygon(10,0,-1,10,9,PI/10),2.6,'#ffd250','#fdbc45','#c57321','#9e4d24','#ffe699',1);
    path(c,[0,-7,4,-1,0,5,-4,-1],null,0,'#bf641b');
    path(c,[-6,-5,-2,-7,2,-7],'#fff4bf',1.8);
    c.restore();
  }
  function heart(c,x,y){
    c.save();c.translate(x,y);
    path(c,[-12,-2,-10,-8,-4,-10,0,-6,5,-10,10,-8,12,-2,9,3,0,11,-8,4],null,0,'#fc5b63');
    path(c,[-10,-2,-7,-7,-4,-8,0,-5,-4,-4,-7,0],null,0,'#ffb3a5');
    path(c,[0,10,0,1,11,-3,9,2],null,0,'#c63054');
    c.restore();
  }
  function card(c,b,side){
    const a=s.pads[s.selected],owned=a.level>0,sell=owned&&side===1,full=owned&&!sell&&a.level===3;
    const type=owned?a.type:side,arm=arms[type],cost=sell?refund(a):arm.price[a.level];
    const short=!sell&&!full&&s.gold<cost,on=hot===b.id;
    const title=sell?'回收':full?arm.name+' 3 级':owned?'升至 '+(a.level+1)+' 级':arm.name;
    const hint=sell?arm.name+' '+a.level+' 级':full?'已满级':owned?
      '伤害 '+arm.power[a.level-1]+' → '+arm.power[a.level]:type?'范围减速':'单体速射';
    const color=sell?'#a1f2c5':short?'#ffa192':gold;
    const dz=reduced?0:max(0,1-menuAge*7)**2*7;
    c.save();c.translate(b.x,b.y+dz+(press&&on?2:0));
    panel(c,0,0,b.w,b.h,on?ice:short?'#e08a784d':'#fae2a36f',on?'#382933fa':'#221924f5');
    c.save();c.translate(small?-49:0,small?0:-33);
    c.scale(small?.8:.73,small?.8:.73);
    if(short)c.globalAlpha=.6;
    if(sell){
      coin(c,-4,-3,13);coin(c,7,4,12);
    }else if(type){
      c.translate(0,18);spire(c,owned?min(3,a.level+1):1,0);
    }else{
      c.rotate(-.43);bow(c,owned?min(3,a.level+1):1,0);
    }
    c.restore();
    const x=small?20:0;
    label(c,title,x,small?-21:0,small?17:18,short?'#e1c4bd':'#fff5df',750,'center');
    label(c,hint,x,small?1:21,small?13:13.5,'#cdbbb4',520,'center');
    if(!full){
      const y=small?22:42;
      const str=(sell?'+':'')+cost;
      if(short){
        label(c,flash>0?'还差 '+(cost-s.gold)+' 金':'需 '+str+' 金',x,y,small?14:15,color,720,'center');
      }else{
        coin(c,x-str.length*5-5,y,7.3);
        label(c,str,x+10,y,17,color,800,'center');
      }
    }else label(c,arm.power[2]+' 伤害',x,small?22:42,14,ice,650,'center');
    c.restore();
  }
  function skill(c,b,on){
    const name=s.aim?'取消':s.cooldown>0?ceil(s.cooldown)+' 秒':'光羽';
    const ready=s.cooldown===0,tint=s.aim?ice:ready?gold:'#d5b9ab';
    const compact=b.w<90;
    panel(c,0,0,b.w,b.h,on?ice:ready?'#ffc664ce':'#cfa78a83');
    const x=compact?0:small?-31:-40;
    oval(c,x,0,23,23,'#57332c','#a17455',1.8);
    c.beginPath();c.arc(x,0,23,-PI/2,-PI/2+(1-s.cooldown/wait)*tau);
    c.lineWidth=2.8;c.strokeStyle=tint;c.stroke();
    if(!compact||ready){
      c.save();c.translate(x,2);
      if(!ready)c.globalAlpha=.55;
      if(s.aim){
        path(c,[-8,-10,8,6],ice,3);path(c,[-8,6,8,-10],ice,3);
      }else{
        path(c,[-10,9,-7,-4,-1,-10,12,-16,10,-6,5,-1,9,-2,4,3,-4,7],null,0,'#ffe58f');
        path(c,[-11,12,8,-12],gold,2.4);
        path(c,[-8,1,0,-9,12,-16,-4,1],null,0,'#fff6d0');
      }
      c.restore();
    }
    if(!compact||!ready)label(c,name,compact?0:small?23:25,0,compact?15:19,tint,770,'center');
  }
  function hud(c){
    const items=controls(),a=s.pads[s.selected],funds=small?50:64,hp=small?132:162;
    const hurt=lastHit>0;
    panel(c,funds,38,small?80:92,48,flash>0?'#ff8b79':lastGold>0?gold:undefined);
    coin(c,funds-(small?22:25),38,small?9:10.5);
    label(c,s.gold,funds+11,38,small?19:22,flash>0?'#ff8b79':gold,800,'center');
    panel(c,hp,38,small?68:82,48,hurt?'#ff9887':undefined,hurt?'#8a2329fa':undefined);
    heart(c,hp-(small?13:17),38);
    const remaining=over()?max(0,lastHit-s.resultTime):lastHit;
    const fall=!reduced&&hurt?clamp((remaining-.43)/.27,0,1):0;
    label(c,s.hp,hp+13,38,(small?19:22)+fall*5,'#fff1df',800,'center');
    const paused=s.mode==='paused',msg=over()&&!hurt?'':battleMessage();
    const warning=hurt||s.alarm>0&&!s.aim&&!s.strikeTime,cast=s.aim||s.strikeTime>0;
    if(msg&&!(paused&&small)){
      const size=small?(a?14:15):18;
      const hint=small&&a&&warning&&!hurt?'蝎王突破扣 6 生命':msg;
      c.font='730 '+size+'px '+uiFont;
      const wide=small?clamp(c.measureText(hint).width+27,142,a?161:255):msg.length*size+36;
      const x=small?(over()?w-17-wide/2:12+wide/2):w/2,y=small&&!over()?(a?91:h-48):39;
      const color=warning?'#ffccaf':cast?gold:paused?ice:ivory;
      panel(c,x,y,wide,small?38:42,warning?'#ff9479a3':'#ffdc9e36',warning?'#511822ed':'#251727ea');
      label(c,hint,x,y,size,color,730,'center');
    }
    if(over())return;
    if(a){
      const center=stage(a);
      if(small){
        c.save();c.setLineDash([4,6]);
        if(!reduced)c.lineDashOffset=-menuAge*18;
        path(c,[center.x,center.y+22,center.x,h-104], '#9bffffc3',1.65);
        c.restore();
        for(const y of [center.y+23,h-103]){
          oval(c,center.x,y,10.5,10.5,'#152637',ice,1.8);
          label(c,s.selected+1,center.x,y+.55,13.5,ice,800,'center');
        }
      }else{
        const b=items.find(i=>i.id==='buy0'),dir=b.y<center.y?-1:1;
        const y=b.y-dir*b.h/2,tether=clamp(center.x,b.x-b.w/2+12,b.x+1.5*b.w-6);
        if(tether!==center.x)path(c,[tether,y,center.x,center.y+dir*27*zoom],'#ffdea6bc',1.8);
        path(c,[tether-9,y,tether,y-dir*10,tether+9,y],null,0,'#261824f6');
      }
    }
    for(const b of items){
      if(b.id.startsWith('buy')){card(c,b,+b.id[3]);continue;}
      const on=hot===b.id;
      c.save();c.translate(b.x,b.y+(on&&press?2:0));
      if(b.id==='skill')skill(c,b,on);
      else{
        const primary=b.id==='resume'||b.id==='pause'&&paused;
        const accent=primary||b.id==='speed'&&s.speed===2;
        panel(c,0,0,b.w,b.h,on||accent?ice:undefined,accent?'#18333def':undefined);
        if(b.id==='wave'){
          const prep=s.countdown>0;
          const name=paused&&small?'暂停 · '+s.wave+'/3':s.wave+' / 3 波';
          label(c,name,paused||!prep?0:-20,-1,small?16:18,paused?ice:ivory,750,'center');
          if(prep&&!paused){
            const x=small?28:31;
            path(c,[x-4,-6,x+5,0,x-4,6],null,0,gold);
            label(c,ceil(s.countdown),x+14,0,18,gold,800,'center');
          }
          const q=prep?1-s.countdown/(s.wave===1?8:4):s.spawned/waves[s.wave-1].line.length;
          box(c,-b.w/2+6,19,(b.w-12)*q,2,1,prep?gold:ice);
        }else if(b.id==='lens'){
          const tint=lens==='follow'?ice:ivory;
          oval(c,-39,-2,8,8,null,tint,2.4);
          path(c,[-33,4,-27,10],tint,3);
          if(lens==='follow')oval(c,-39,-2,2.5,2.5,tint);
          else path(c,[-42,-2,-36,-2],tint,1.8);
          label(c,lens==='follow'?'跟随':lens==='wide'?'全景':zoom.toFixed(1)+'×',10,0,18,tint,700,'center');
          c.beginPath();c.arc(49,0,6,.25,5.4);c.strokeStyle=ivory;c.lineWidth=1.5;c.stroke();
          path(c,[54,-8,54,-3,49,-3],ivory,1.5);
        }else if(b.id==='pause'){
          if(paused)path(c,[-7,-11,11,0,-7,11],null,0,ice);
          else for(const x of [-7,2])box(c,x,-10,5.5,20,1.5,ivory);
        }else if(b.id==='speed')label(c,s.speed+'×',0,0,22,accent?ice:ivory,800,'center');
        else label(c,b.id==='again'?'重新布防':b.w<90?'继续':'继续战斗',0,0,18,primary?ice:ivory,750,'center');
      }
      c.restore();
    }
  }
  function star(c,x,y,r,on){
    const pts=[];
    for(let i=0;i<10;i++){
      const a=i*PI/5-PI/2,t=i%2?r*.49:r;
      pts.push(x+t*cos(a),y+t*sin(a));
    }
    if(on)radial(c,x,y,r*1.72,r*1.72,'#fdb03366');
    path(c,pts,on?'#fff39c':'#856858',1.3,on?ramp(c,y-r,r*2,['#fff897','#ffc538','#e98f28']):'#513c3b');
  }
  function tally(c){
    const won=s.mode==='won',v=reduced?1:clamp((s.resultTime-.86)/.25,0,1),x=w/2,y=h/2;
    if(v===0)return;
    const width=small?342:394;
    c.save();c.globalAlpha=v;
    c.fillStyle='#160b1c69';c.fillRect(0,0,w,h);
    c.translate(x,y+(1-v)**3*16);
    panel(c,0,0,width,324,'#ffd48d88','#211722f5');
    label(c,won?'守望成功':'泉眼失守',0,-114,32,won?ice:'#ff9470',850,'center');
    if(won){
      for(let j=0;j<3;j++){
        const a=reduced?1:clamp((s.resultTime-1-j*.12)/.21,0,1);
        star(c,(j-1)*47,-65,j===1?23:20,false);
        if(a>0&&s.stars>j)star(c,(j-1)*47,-65,(j===1?23:20)*(a+.48*sin(PI*a)),true);
      }
    }else label(c,'第 '+s.wave+' 波   '+s.lastBreach.name+'突破  ·  −'+s.lastBreach.harm+' 生命',0,-67,17,'#ffbd99',700,'center');
    const elapsed=floor(s.elapsed),time=floor(elapsed/60)+':'+String(elapsed%60).padStart(2,'0');
    for(const [i,[name,value]] of [['剩余生命',s.hp+' / '+lives],['击退',s.killed+' 只'],['余金',s.gold],['战斗用时',time]].entries()){
      label(c,name,-96,-19+i*25,16,'#cdbbb2',520);
      label(c,value,96,-19+i*25,17,ivory,720,'right');
    }
    box(c,-101,90,202,48,6,'#8b3728');
    box(c,-101,88,202,48,6,ramp(c,88,48,hot==='again'?['#ffe798','#ffb54e']:['#ffc078','#fc8745']),'#ffd297',1.3);
    label(c,won?'再守一局':'重新布防',0,112,20,'#401922',800,'center');
    c.restore();
  }
  function draw(c){
    if(!terrain)landscape(c);
    c.save();
    c.save();c.translate(panX,panY);c.scale(zoom,zoom);
    c.drawImage(terrain,0,0,w,h);
    pulse(c);
    reticle(c);
    if(!reduced)dust(c);
    s.pads.forEach((a,i)=>tower(c,a,i));
    const actors=new Map();
    for(const e of s.foes)actors.set(e,pose(e));
    for(const [e,body] of actors)if(e.kind!==1)creature(c,e,body);
    for(const [e,body] of actors)if(e.kind===1)creature(c,e,body);
    falcon(c);shots(c,actors);effects(c,false);
    health(c,actors);effects(c,true);
    c.restore();
    if(over()){
      if(!reduced&&s.resultTime<1.09){
        c.save();c.globalAlpha=clamp((1.09-s.resultTime)/.23,0,1);hud(c);c.restore();
      }
      tally(c);
    }else hud(c);
    c.restore();
  }

  function replay(frame){
    function tap(p){
      const point={id:1,x:p.x,y:p.y};
      down(point);up(point);
    }
    const button=id=>tap(controls().find(b=>b.id===id));
    const pad=i=>tap(stage(s.pads[i]));
    switch(frame){
      case 52: case 1440: case 1650: pad(1);break;
      case 105: case 805: case 1195: case 1475: case 1715: case 1965: case 2135:button('buy0');break;
      case 140: case 741:pad(2);break;
      case 180:button('buy1');break;
      case 210:button('wave');break;
      case 280:button('speed');break;
      case 770:case 840:button('pause');break;
      case 1060:case 2010:button('skill');break;
      case 1130:case 2065:tap(stage(s.aim));break;
      case 1160:case 1910:pad(4);break;
      case 2095:pad(6);break;
      case 2370:button('again');break;
    }
    return frame>=2430;
  }
  return {get w(){return w;},get h(){return h;},state:s,resize,draw,describe,down,move,up,hover,blur,key,tick,replay,
    attach,get camera(){return {zoom,panX,panY,lens};},controls,stage};
}
