// 星落观测站 · 山顶中学闭校前，沿父亲的巡夜路线走最后一回。
function lastlight(store,reduced=false){
  const w=405,h=720,cx=w/2,deg=Math.PI/180,{sin,cos,abs,pow,sqrt,PI}=Math;
  const smooth=u=>(u=clamp(u,0,1),u*u*(3-2*u)),ease=(a,b,t)=>smooth((t-a)/(b-a));
  function random(seed){
    return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  }

  // Seconds, eye in metres, heading, elevation, vertical FOV, roll.
  // The lens passes BELOW the walkway and retreats ABOVE the jacaranda.
  const pathKeys=[
    [0,34,1.48,20.7,-56,13,64,-1.3],
    [.54,33.3,1.58,20.55,-56,13,64,-1],
    [1.4,30.5,1.71,19.92,-61,14,64,-.6],
    [2.2,27.28,1.69,19.05,-70,11.8,64,.1],
    [2.75,24.93,1.66,18.45,-77,8.35,64,.7],
    [3.18,21.55,1.43,17.92,-79,8.8,64,.8],
    [3.72,17.23,.94,17.4,-77,6.6,64,.3],
    [4.4,13.3,1.21,17,-79,10.5,64,-.6],
    [5.45,8.4,1.56,16.05,-77,12.4,64,-.8],
    [6.9,2.5,1.65,14.4,-73,11.5,64,.1],
    // Swing around the same courtyard lamp before turning towards the dome.
    [7.15,1.84,1.65,14.64,-69.8,10.7,64,-.8],
    [7.5,.25,1.73,16,-54,9.6,65,-1.9],
    [7.96,-1.19,2.1,17.94,-26.45,7.3,69,-2],
    [8.27,-1.76,2.34,18.55,-10.65,6.1,72,-.63],
    [8.52,-1.87,2.47,18.65,-8.8,5.6,72,-.22],
    [8.89,-1.03,2.58,17.1,-3.1,6.5,69,.15],
    // Hold outside both wayfinders, then back up over the near blossoms.
    [9.53,-.29,2.44,14.23,1.26,7.9,65,.2],
    [9.97,-.38,3.39,15.19,1.46,2.08,65,0],
    [10.8,-.8,6.93,19.7,1.8,-16.2,66,0],
    [11.6,.24,7.93,22.48,1.65,-20.4,66,-.43],
    [12.7,.43,11.57,26.7,2.09,-26.4,63,-.69],
    // Keep the near crown below the dial until the tilt, without zooming out.
    [14.04,-.17,18.55,31.76,3.4,-36.83,62.5,-.41],
    [14.57,-.4,19.86,32.85,4,-38,63,-.25],
    [14.94,-.53,20.28,33.12,4.2,-34.76,63.5,-.07],
    // Let the first kite enter over the east roof before following it up.
    [15.33,-.74,20.51,33.45,4.05,-23.95,64,.22],
    [15.78,-.9,20.68,33.82,3.5,-6.1,64,.29],
    [16.15,-.94,20.72,33.92,2.77,11.94,59,.14],
    [16.65,-.98,20.78,34,2.54,19,58,0],
    [18,-1.04,20.87,34.41,2.9,20.7,58,0]
  ];
  function shotAt(t,keys=pathKeys){
    const i=Math.max(1,keys.findIndex(row=>row[0]>=t));
    const a=keys[i-1],b=keys[i],left=keys[i-2]||a,right=keys[i+1]||b;
    const d=b[0]-a[0],u=clamp((t-a[0])/d,0,1);
    return a.map((v,j)=>{
      const start=(b[j]-v)*(v-left[j])>0?(b[j]-left[j])/(b[0]-left[0]):0;
      const end=(b[j]-v)*(right[j]-b[j])>0?(right[j]-v)/(right[0]-a[0]):0;
      return mix(v,b[j],smooth(u))+d*u*(1-u)*((1-u)*start-u*end);
    });
  }
  const names=['测风廊','旧日晷','候星馆','花庭','观星台'],nums=['一','二','三','四','五'];
  const times=[[.65,2.57],[5.91,6.93],[9.56,10.83],[12.15,14.42],[14.5,16.53]];
  const routes=['','留灯','纸鸢'],hours=['16:20','17:50','18:24','19:08','20:46'];
  const storageKey='lastlight.book.1';
  let saved=null,storageError=false;
  try{
    const b=JSON.parse(store?.getItem(storageKey)||'null');
    if(b&&Number.isInteger(b.chapter)&&b.chapter>=0&&b.chapter<5&&[0,1].includes(b.page)&&
       [0,1,2].includes(b.route)&&[0,1,2,3].includes(b.endings)&&Number.isInteger(b.visited)&&
       b.visited>=0&&b.visited<=31&&[b.needle,b.missing,b.returning].every(v=>typeof v==='boolean')&&
       (b.chapter!==4||!b.page||b.needle&&b.route))saved=b;
  }catch{storageError=true;}
  const s={
    mode:saved||reduced?'cover':'film',film:saved||reduced?18:0,playing:!saved&&!reduced,
    chapter:0,page:0,route:0,endings:0,visited:0,needle:false,missing:false,returning:false,
    ...saved,panel:'',review:0,hide:false,notice:'',elapsed:0
  };
  let press=null,hovering='',turn=0,fade=0,flash=0,arrival=0,toast=0,travel,shortcuts=false;
  let reviewAge=0,pickup=1,sending=false,readyAtChoice=0;
  // Save on the gesture so that fast turns and reloads can use it. The
  // captions follow the hand leaving the dial and the last stroke of the tail.
  const lifting=()=>pickup<.79;
  const unfolding=()=>sending&&arrival<1.23;
  const tailAt=2.03;
  const tracing=()=>!reduced&&s.mode==='read'&&s.chapter===4&&s.page===1&&arrival<tailAt;
  const pinSaved='收好铜针 · 手札有新字',replySaved='回信已收入目录';
  const shortcutHome=()=>s.chapter===1&&!s.page&&s.returning&&s.needle;
  const cuts=[3.6,8.05,11.55,15.15],railX=27,railY=702,pixelsPerSecond=(w-2*railX)/18;
  const railAt=t=>railX+t*pixelsPerSecond;
  function current(){
    let i=0;
    while(i<cuts.length&&s.film>=cuts[i])i++;
    return i;
  }
  const filmSeconds=()=>s.film.toFixed(2);
  // Both reading orders use the same insertion clock. Browsing an older
  // reply can animate its sky without advancing the pin or the bookmark.
  let pinTime=null;
  const fitting=()=>s.mode==='read'&&pinTime!==null;
  const deciding=()=>s.mode==='read'&&!s.page&&(s.chapter===2||fitting()&&!s.route);
  const seated=()=>!fitting()||reduced||pinTime>=.26;
  const choicesVisible=()=>!fitting()||reduced||pinTime>=.349;
  // The fifth chapter changes this row in place. Reserve the middle for
  // retelling so a second tap on either signal cannot rewrite the bookmark.
  const signals=[['light',23,132,'留一盏灯','lamp'],['kite',250,132,'放纸鸢','kite']];
  const again=[['retell',160,85,'重选信号']];
  function resetDial(time){
    pinTime=s.chapter===4&&!s.page&&s.needle&&!s.route?time:null;
  }
  const showingFilm=()=>s.mode==='film'&&!s.panel;
  function notify(message){
    s.notice=message;toast=2.3;
  }
  function savePage(){
    const {chapter,page,route,endings,visited,needle,missing,returning}=s;
    saved={chapter,page,route,endings,visited,needle,missing,returning};
    if(store){
      try{
        store.setItem(storageKey,JSON.stringify(saved));
        storageError=false;
      }catch{storageError=true;}
    }
    if(storageError)notify('存储不可用 · 仅在本次阅读中保留');
  }
  // Use the same camera and signal clock on both sides of a page turn. In
  // particular a second turn can start part-way through the first pull-back.
  const garden=[
    [12.15,-.89,7.69,25.9,8.4,-14.2,62,-.27],
    [14.42,-.33,17.5,32.52,4.2,-31.6,61,0]
  ];
  const doorway=[9.56,1.12,1.58,8.76,.04,-4.53,60,0];
  const sentShots=[null,[10.83,1.68,2.1,14.4,5,-1.2,60,0],[10.83,-.65,3.8,16.9,5,2.2,66,0]];
  const signalTime=()=>sending?arrival:travel?.poses?Math.min(2.25,travel.age+arrival*travel.speed):2.25;
  function readingShot(){
    if(travel?.poses&&arrival<travel.duration)return shotAt(arrival,travel.poses).slice(1);
    if(s.chapter===3)return garden[s.page];
    if(!s.page||!s.route)return doorway;
    const lamp=s.route===1,age=signalTime(),pan=ease(lamp?.277:.34,lamp?1.13:1.415,age);
    const end=sentShots[s.route];
    if(age>=1.81)return end;
    const shot=doorway.map((v,i)=>mix(v,end[i],pan));
    shot[0]=mix(9.56,10.83,ease(.204,1.81,age));
    if(!lamp)shot[5]+=sin(pan*PI)*3.31;
    return shot;
  }
  // The bookmark changes only after a committed action. Film scrubbing, the
  // chapter list and the two archived replies never advance a reader's page.
  function openPage(chapter,page=0,returning=false){
    const from=times[s.chapter][s.page],to=times[chapter][page];
    const onTrack=(n,p)=>n===0||n===1&&p;
    const moving=!reduced&&!s.panel&&s.mode==='read';
    const byTree=(n,p)=>n===3||n===2&&p&&s.route;
    if(moving&&byTree(s.chapter,s.page)&&byTree(chapter,page)){
      const start=readingShot(),end=chapter===3?garden[page]:sentShots[s.route];
      const age=Math.min(2.25,signalTime()),duration=chapter===3&&page?.81:.84;
      const poses=[[0,...start]];
      // Rise clear of the low bough before flying over it in either direction.
      if((start[3]-17.92)*(end[3]-17.92)<0){
        poses.push([duration*(start[3]<17.92?.355:.645),11.33,-.59,6.65,17.92,4.92,-8.55,65,.05]);
      }
      poses.push([duration,...end]);
      travel={poses,duration,age,speed:Math.max(1,(1.81-age)/duration)};
    }else travel=moving&&onTrack(s.chapter,s.page)&&onTrack(chapter,page)&&abs(to-from)<3.15?
      {from,to,duration:Math.min(1.13,.53+.33*abs(to-from))}:null;
    s.mode='read';s.playing=false;s.chapter=chapter;s.page=page;
    s.missing=false;s.returning=returning;s.visited|=1<<chapter;
    s.panel='';s.hide=false;s.notice='';s.review=0;
    turn=0;arrival=0;fade=reduced||travel||chapter===4&&page?0:1;flash=0;
    pickup=1;sending=false;
    resetDial(0);savePage();
  }
  function resume(){
    if(!saved)return openPage(0);
    Object.assign(s,saved);
    s.mode='read';s.playing=false;s.panel='';s.hide=false;s.review=0;
    travel=null;sending=false;pickup=1;turn=flash=0;
    arrival=3;s.notice='';fade=reduced?0:1;resetDial(1);
    notify('接着读 · 第'+nums[s.chapter]+'章  第'+(s.page+1)+'页');
  }
  function receive(){
    s.endings|=s.route;
    openPage(4,1);
    if(reduced&&!storageError)notify(replySaved);
  }
  function choose(route){
    if(!deciding()||!choicesVisible())return;
    s.route=route;
    if(s.chapter===4)return receive();
    readyAtChoice=arrival;
    const hidden=s.hide;
    openPage(s.chapter,1);
    s.hide=hidden;sending=!reduced;fade=0;
  }
  function nextPage(){
    if(s.mode==='film')return openPage(current());
    if(s.mode==='cover')return resume();
    const n=s.chapter;
    if(deciding()){
      if(!choicesVisible())pinTime=.473;
      notify('选一封要寄出的信号');return;
    }
    if(!s.page){
      if(n===1&&!s.needle){
        s.notice='';s.needle=true;flash=reduced?0:1;pickup=reduced?1:0;savePage();
        if(reduced&&!storageError)notify(pinSaved);
        return;
      }
      if(n===4){
        if(!s.needle){
          if(s.missing)return openPage(1,0,true);
          s.missing=true;arrival=0;flash=1;savePage();return;
        }
        if(reduced)return receive();
        if(!fitting())pinTime=0;
        return;
      }
      openPage(n,1,s.returning);return;
    }
    if(n===1&&s.returning)return openPage(4);
    if(n===4)return activate('index');
    openPage(n+1);
  }
  function previousPage(){
    if(s.page)return openPage(s.chapter,0,s.returning);
    if(s.chapter===0){s.panel='index';return;}
    openPage(s.chapter-1,s.chapter===3&&!s.route||s.chapter===2&&!s.needle?0:1);
  }
  function primary(){
    if(s.mode==='film')return '读此章';
    if(s.mode==='cover')return saved?'续读':'开始阅读';
    if(s.chapter===1){
      if(!s.page&&!s.needle)return '拾起铜针';
      if(s.page&&s.returning)return '返回校星';
    }
    if(s.chapter===4)return s.page?'回信册':s.missing?'去日晷':'嵌针校星';
    return s.page?'下一章':'下一页';
  }
  function activate(action){
    if(!action)return;
    hovering='';
    if(action.startsWith('chap'))return openPage(+action[4]);
    if(action==='close'){
      s.panel=s.panel==='review'?'index':'';s.review=0;return;
    }
    if(action==='index'){
      s.panel=s.panel==='index'?'':'index';s.hide=false;
      if(!storageError)s.notice='';
      return;
    }
    if(action==='book'){
      if(pickup<1){pickup=1;flash=0;}
      s.panel=s.panel==='book'?'':'book';s.hide=false;return;
    }
    if(action==='play'){
      pickup=1;s.mode='film';s.film=0;s.playing=true;s.hide=false;s.panel='';s.notice='';return;
    }
    if(action==='pause'){s.playing=!s.playing;return;}
    if(action==='text'){s.hide=!s.hide;return;}
    if(action==='resume')return resume();
    if(action==='retell')return openPage(2);
    if(action==='review1'||action==='review2'){
      const id=+action[6];
      if(!(s.endings&id)){
        notify((id===1?'留灯':'纸鸢')+' · 读完校星后的回信再来');
        return;
      }
      s.panel='review';s.review=id;s.notice='';reviewAge=0;return;
    }
    if(action==='light'||action==='kite')return choose(action==='light'?1:2);
    if(action==='prev')return previousPage();
    if(action==='next')return nextPage();
  }
  function hit(p){
    const {x,y}=p;
    if(x<0||x>w||y<0||y>h)return '';
    if(s.panel==='index'){
      if(y<78&&x>331)return 'close';
      if(y>=115&&y<525)return 'chap'+Math.floor((y-115)/82);
      if(y>=560&&y<623)return x<cx?'review1':'review2';
      if(y>632)return x<142?'play':saved?'resume':'chap0';
      return '';
    }
    if(s.panel)return y>550||y<100&&x>316?'close':'';
    if(s.mode==='film'){
      if(y>=railY-18)return 'rail';
      if(y>636)return x<112?'index':x>273?'next':'pause';
      return 'pause';
    }
    if(s.mode==='cover'){
      if(y>628)return x<cx?'play':'index';
      return y>514&&y<607&&x>62&&x<343?'resume':'';
    }
    if(s.hide||x>(shortcuts?315:340)&&y<80)return 'text';
    if(y<80&&x<154)return 'index';
    if(y>636){
      if(x<94)return 'index';
      if(x<189)return 'book';
      if(shortcutHome()&&x>=297)return 'chap4';
      if(deciding())return 'prev';
      if(fitting())return '';
      return 'next';
    }
    if(fitting()&&s.route)return '';
    if(y>=550&&y<=636&&(deciding()||s.chapter===4&&s.page)){
      if(!choicesVisible()||y<558||y>613)return '';
      for(const [id,left,width] of deciding()?signals:again)if(x>=left&&x<=left+width)return id;
      return '';
    }
    if(((s.chapter===1&&!s.needle)||s.chapter===4)&&!s.page&&!deciding()&&
      x>92&&x<313&&y>224&&y<465)return 'next';
    if(y>453&&!deciding())return x<81?'prev':'next';
    return 'text';
  }
  function down(p){
    if(press)return;
    const action=hit(p);
    press={id:p.id,x:p.x,y:p.y,px:p.x,py:p.y,action,film:s.film,playing:s.playing,
      seek:action==='rail'||showingFilm()&&p.y<636,leaf:s.mode==='read'&&!s.panel&&!s.hide&&p.y<545,dragged:false};
    if(press.seek)s.playing=false;
    if(action==='rail')move(p);
  }
  function move(p){
    if(!press||press.id!==p.id)return;
    press.px=p.x;press.py=p.y;
    if(press.action==='rail'){
      // Use the painted endpoints, including taps. A chapter dot can
      // round to the previous frame on a narrow device.
      const marker=cuts.find(t=>abs(p.x-railAt(t))<=.75);
      s.film=marker??clamp((p.x-railX)/pixelsPerSecond,0,18);
      return;
    }
    const dx=p.x-press.x,dy=p.y-press.y;
    if(abs(dx)>9&&abs(dx)>abs(dy)||showingFilm()&&!press.seek&&abs(dy)>=20)press.dragged=true;
    if(!press.dragged)return;
    if(press.seek)s.film=clamp(press.film+dx*18/w,0,18);
    if(press.leaf)turn=clamp(dx/110,-1,1);
  }
  function up(p,cancel=false){
    if(!press||press.id!==p.id)return;
    if(p.x!=null&&p.y!=null)move(p);
    const q=press;press=null;
    const dx=q.px-q.x,dy=q.py-q.y;
    if(q.seek&&(cancel||q.action!=='rail'&&!q.dragged)){
      s.playing=q.playing;
      s.film=q.film;
    }
    if(q.action==='rail')return;
    if(cancel){turn=0;return;}
    if(q.dragged){
      if(q.leaf&&abs(dx)>58&&abs(dx)>1.35*abs(dy))activate(dx<0?'next':'prev');
      return;
    }
    if(Math.hypot(dx,dy)<20&&q.action===hit({x:q.px,y:q.py}))activate(q.action);
  }
  function blur(){
    if(press)up({id:press.id},true);
    hovering='';
  }
  function resize(width){
    blur();
    shortcuts=typeof matchMedia==='function'?matchMedia('(pointer: fine)').matches:width>=660;
  }
  function key(k,repeat=false,event){
    if(event?.metaKey||event?.ctrlKey||event?.altKey)return false;
    const ch=k.toLowerCase();
    if(!['1','2','3','4','5','enter','escape','arrowright','arrowleft',' ','a','d','m','b','r','h'].includes(ch))return false;
    if(repeat)return true;
    blur();
    if(/^[1-5]$/.test(ch))openPage(+ch-1);
    else if(ch==='m')activate('index');
    else if(ch==='r')activate('play');
    else if(ch==='b'&&s.mode==='read'&&(!s.panel||s.panel==='book'))activate('book');
    else if(ch==='escape')activate(s.panel?'close':s.hide?'text':'index');
    else if(s.panel){
      if(s.panel==='index'){
        if(ch==='enter')activate('resume');
        if(ch==='a'||ch==='d')activate(ch==='a'?'review1':'review2');
      }else if(ch==='enter'||ch===' ')activate('close');
    }else if(s.mode==='film'&&ch!=='enter'){
      if(ch===' ')activate('pause');
      if(ch==='arrowleft'||ch==='arrowright'){
        s.film=clamp(s.film+(ch==='arrowleft'?-1:1),0,18);s.playing=false;
      }
    }else if(s.mode==='read'&&s.chapter===2&&deciding()&&(ch==='a'||ch==='d'))choose(ch==='a'?1:2);
    else if(s.mode==='read'&&(s.hide||ch==='h'||ch===' '))activate('text');
    else if(ch==='enter'||ch==='arrowright'||ch===' ')activate('next');
    else if(s.mode==='read'&&ch==='arrowleft')activate('prev');
    else if(ch==='a'||ch==='d')activate(ch==='a'?'light':'kite');
    return true;
  }
  function tick(dt){
    const moving=toast>0||fade>0||flash>0||abs(turn)>.001;
    if(!press)turn*=Math.exp(-dt*17);
    if((toast-=dt)<=0)s.notice='';
    flash=Math.max(0,flash-dt*1.35);
    fade=Math.max(0,fade-dt*3.85);
    if(s.panel==='review')reviewAge+=dt;
    if(!s.panel){
      if(s.mode!=='film'||s.playing)s.elapsed+=dt;
      const reach=lifting(),link=tracing();
      arrival+=dt;
      if(pickup<1)pickup=Math.min(1,pickup+dt/.56);
      if(reach&&!lifting()&&!storageError)notify(pinSaved);
      if(link&&!tracing()&&!storageError)notify(replySaved);
    }
    // Hold the frame under a pressed control through chapter cuts and the
    // handoff to the cover. The rail and the picture still scrub in move().
    if(showingFilm()&&s.playing&&!press){
      s.film=Math.min(18,s.film+dt);
      if(s.film>17.99999){
        // After a seek or replay, let the kites coast from this exact pose.
        s.film=s.elapsed=18;s.mode='cover';s.playing=false;
      }
    }
    if(!s.panel&&fitting()&&!reduced){
      pinTime+=dt;
      if(s.route&&pinTime>=.54){
        const overshoot=pinTime-.54;
        receive();arrival=overshoot;
      }
    }
    return moving||showingFilm()&&s.playing||!reduced&&s.mode!=='film'&&(!s.panel||s.panel==='review');
  }
  function describe(){
    const page=(c,p)=>'第'+nums[c]+'章 '+names[c]+' 第'+(p+1)+'页';
    const where=s.mode==='film'?'序幕 '+names[current()]+' '+(s.playing?'放映中':'已暂停，'+filmSeconds()+' 秒'):
      s.mode==='cover'?'星落观测站'+(saved?' · 续读'+page(saved.chapter,saved.page):' · 开始阅读'):page(s.chapter,s.page);
    const log=['','留灯','纸鸢','留灯与纸鸢'][s.endings];
    return where+(s.hide?'，纯景':'')+(s.panel==='index'?'，五章目录':s.panel==='book'?'，守夜人手札':s.panel==='review'?'，回看'+routes[s.review]+'回信':'')+
      (s.missing?'，针槽空着，去日晷':lifting()?'，正在拾起铜针':s.needle?'，已拾铜针':'，未拾铜针')+(s.route?'，选择'+routes[s.route]:'')+
      (fitting()?(seated()?'，铜针已嵌入，星盘亮起':'，铜针落向针槽'):'')+
      (deciding()&&choicesVisible()?'，选择留灯或放纸鸢':'')+(log?'，已收'+log+'回信':'')+
      (s.mode==='read'&&!s.panel&&s.chapter===4&&s.page?(tracing()?'，星光正在连成鲸鱼':'，鲸尾亮起')+'，按 3 回第三章重选':'')+
      (s.mode==='read'&&shortcutHome()?(lifting()?'，按 5 快进':'，下一页读回忆，按 5 返回校星'):'')+
      (s.mode==='read'&&s.chapter===2&&s.page?(s.route===1?
        sending&&arrival<1.17?'，守夜人举起提灯':'，第三扇窗亮了':
        sending&&arrival<.4?'，阿澄托起纸鸢':'，纸鸢升空了')+(unfolding()?'，可快进至花庭':'，下一章 花庭'):'')+
      '，已读'+names.filter((_,i)=>s.visited&(1<<i)).length+'章'+(storageError?'，本次阅读':'')+(s.notice?'，'+s.notice:'');
  }
  function replay(frame){
    if(!frame&&reduced)key('r');
    const actions={1130:'m',1192:'5',1254:'Enter',1316:'Enter',1378:'Enter',1440:'b',1550:'b',
      1598:'ArrowRight',1658:'Enter',1730:'d',1840:'Enter',1910:'d'};
    if(actions[frame])key(actions[frame]);
    return frame>=2010;
  }

  // Rooms and the walk share one world. Mesh attributes carry pigment, surface
  // type, baked crevice shade, and a phase for each window or group of leaves.
  function campus(){
    const T=THREE,scene=new T.Scene(),lens=new T.PerspectiveCamera(64,w/h,.045,410),rand=random(50731);
    const noiseBytes=new Uint8Array(256*256*4);
    const grid=Float32Array.from({length:65536},()=>rand()),detail=random(3054);
    function grain(x,y,n){
      const i=Math.floor(x*n),j=Math.floor(y*n),u=smooth(x*n-i),v=smooth(y*n-j);
      const sample=(a,b)=>grid[(b%n)*256+a%n];
      return mix(mix(sample(i,j),sample(i+1,j),u),mix(sample(i,j+1),sample(i+1,j+1),u),v);
    }
    for(let i=0;i<65536;i++){
      const x=(i%256)/256,y=(i>>8)/256;
      let a=0;
      for(let j=0;j<6;j++)a+=grain(x,y,4<<j)*pow(.57,j);
      noiseBytes[i*4]=a*112;
      noiseBytes[i*4+1]=(grain(x,y,32)*.65+grain(x,y,64)*.35)*255;
      noiseBytes[i*4+2]=rand()*255;
      noiseBytes[i*4+3]=255;
    }
    const noise=new T.DataTexture(noiseBytes,256,256);
    noise.wrapS=noise.wrapT=T.RepeatWrapping;
    noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipmapLinearFilter;noise.generateMipmaps=true;noise.needsUpdate=true;

    // Draw the campus' lettering and the watchman's dial once, in local UVs.
    const sheet=document.createElement('canvas');
    sheet.width=sheet.height=1024;
    const pen=sheet.getContext('2d');
    pen.lineCap=pen.lineJoin='round';
    const ivory='#ffedb9',copper='#c8965c',ink='#153948';
    function inscription(text,x,y,size,color=ivory,font=printFont,weight=600){
      label(pen,text,x,y,size,color,weight,'center',font);
    }
    inscription('候   星   馆',512,82,117);
    inscription('M  O  U  N  T     H  O  K  U     ·     1  9  6  8',512,176,35,copper,uiFont);
    inscription('北 岬 中 学',228,287,70);
    inscription('山 顶 观 测 站',228,373,40,copper,uiFont);
    inscription('N° 07',740,300,108);
    inscription('A S T R O N O M Y',742,395,32,ivory,uiFont);
    inscription('测  风  廊   →',260,480,54,ink,uiFont,700);
    inscription('飞 行 记 录',749,482,46);
    pen.save();pen.translate(255,768);
    for(let i=0;i<120;i++){
      pen.rotate(tau/120);
      path(pen,[0,-235,0,i%5?-219:-193],ivory,i%5?2.1:5);
      if(!(i%10))inscription(String(i/10+1),0,-166,36);
    }
    for(const r of [241,206,125,81,37])oval(pen,0,0,r,r,null,copper,4);
    for(let i=0;i<12;i++){
      pen.rotate(tau/12);
      path(pen,[0,-127,22,-27,0,-38,-22,-27,0,-127],ivory,3);
      path(pen,[0,-126,22,-27,0,-38],null,0,ivory);
    }
    pen.restore();
    for(let i=0;i<500;i++){
      const x=525+rand()*483,y=544+rand()*450;
      oval(pen,x,y,.5+rand()*2,.5+rand()*2,ivory);
    }
    path(pen,[543,839,664,722,735,794,915,657,952,698,904,752],copper,4);
    for(const [x,y] of [[543,839],[664,722],[735,794],[915,657],[952,698],[904,752]]){
      oval(pen,x,y,10,10,ivory);
      oval(pen,x,y,19,19,null,ivory,1.8);
    }
    pen.clearRect(519,885,505,139);
    inscription('等  我',768,952,93,'#872b30');
    const atlas=new T.CanvasTexture(sheet);
    atlas.flipY=false;atlas.anisotropy=4;

    const shadowSize=1536,depth=new T.DepthTexture(shadowSize,shadowSize);
    const sunTarget=new T.WebGLRenderTarget(shadowSize,shadowSize,{depthTexture:depth,magFilter:T.NearestFilter,minFilter:T.NearestFilter});
    const sunView=new T.OrthographicCamera(-32,32,28,-28,.1,145);
    sunView.layers.set(1);
    const depthOnly=new T.MeshDepthMaterial({side:T.DoubleSide});
    const u={
      uSun:{value:new T.Vector3()},uTime:{value:0},uGold:{value:0},uDusk:{value:0},uNight:{value:0},
      uLamp:{value:0},uLit:{value:0},uSize:{value:1},uMap:{value:noise},uDecor:{value:atlas},
      uDepth:{value:depth},uSunMatrix:{value:new T.Matrix4()},uNeedle:{value:0},uSignal:{value:0},
      uHand:{value:new T.Vector4()}
    };
    const common=`
      uniform vec3 uSun;
      uniform vec4 uHand;
      uniform float uTime,uGold,uDusk,uNight,uLamp,uLit,uSize,uSignal;
      uniform sampler2D uMap;
      vec3 horizon(){
        return mix(mix(vec3(1.,.888,.718),vec3(1.,.611,.448),uDusk),vec3(.69,.343,.285),uNight);
      }
    `;
    const sky=new T.Mesh(new T.SphereGeometry(290,48,32),new T.ShaderMaterial({
      uniforms:u,depthWrite:false,side:T.BackSide,
      vertexShader:`
        varying vec3 ray;
        void main(){
          ray=position;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }
      `,
      fragmentShader:common+`
        varying vec3 ray;
        void main(){
          vec3 d=normalize(ray);
          float angle=atan(d.x,-d.z),alt=asin(d.y),s=length(d-uSun);
          vec3 high=mix(mix(vec3(.215,.566,.758),vec3(.253,.383,.587),uDusk),vec3(.028,.086,.19),uNight);
          vec3 c=mix(horizon(),high,pow(smoothstep(-.072,.79,alt),.61));
          c+=vec3(.032,.026,.004)*(1.-uNight)*sin(alt*3.);
          vec2 uv=vec2(angle*.314-uTime*.003,alt*1.52);
          float a=texture2D(uMap,uv).r;
          float b=texture2D(uMap,uv*2.35).r;
          float cloud=smoothstep(.525,.688,a*.77+b*.23);
          vec3 cirrus=mix(vec3(1.,.962,.893),vec3(1.,.754,.574),uDusk);
          c=mix(c,cirrus,cloud*(1.-uNight)*(.27+.20*smoothstep(.54,.65,b)));
          c+=vec3(1.,.85,.56)*smoothstep(.565,.679,b)*.037*(1.-uNight);
          vec2 starUV=vec2(angle,alt);
          float lane=abs(angle*.76-alt*.51+.122+.098*(a-.5));
          float milky=texture2D(uMap,starUV*.68).r*.52+texture2D(uMap,starUV*1.761).g*.29+
                      texture2D(uMap,starUV*3.23).r*.19;
          float band=(exp(-lane*6.)*.78+exp(-lane*27.)*.22)*uNight;
          c+=vec3(.19,.328,.405)*band*smoothstep(.245,.73,milky);
          c+=vec3(.065,.092,.17)*a*uNight;
          c+=vec3(.024,.022,.005)*b;
          c+=vec3(.111,.027,.005)*max(0.,-uSignal)*exp(-abs(alt-.21)*2.11);
          c+=vec3(.008,.099,.094)*max(0.,uSignal)*exp(-abs(alt-.48)*2.7);
          float sun=(1.-uNight);
          vec3 halo=mix(vec3(.995,.82,.579),vec3(1.,.692,.342),uGold*(1.-smoothstep(.08,.47,alt)));
          c=mix(c,halo,(.72*exp(-s*2.85)+uGold*.147)*sun);
          c+=vec3(1.,.75,.572)*exp(-s*9.)*.254*sun;
          c=mix(c,vec3(1.,1.,.944),(1.-smoothstep(.052,.062,s))*sun);
          gl_FragColor=vec4(c,1.);
        }
      `
    }));
    sky.renderOrder=-50;scene.add(sky);

    const mainMaterial=new T.ShaderMaterial({
      uniforms:u,side:T.DoubleSide,
      vertexShader:common+`
        attribute vec3 pigment;
        attribute vec4 finish;
        varying vec4 props;
        varying vec3 tone,norm,p;
        varying vec2 tex;
        void main(){
          p=(modelMatrix*vec4(position,1.)).xyz;
          norm=mat3(modelMatrix)*normal;
          props=finish;
          tex=uv;
          tone=pigment;
          if(finish.x==2.||finish.x==7.){
            float breeze=sin(1.7*uTime+p.z*.91+p.x*.72)+.42*sin(uTime*3.1+p.y*1.82+p.x);
            p.x+=breeze*(finish.x==2.? .028:.056)*finish.w;
            p.z+=breeze*.014*finish.w;
          }
          if(finish.x==14.){
            float fall=fract(finish.z+.129*uTime);
            p.x+=.43*sin(finish.z*172.+uTime*1.41)-fall*.74;
            p.y+=1.96-3.92*fall+.091*cos(p.z+uTime*2.7);
            p.z+=.48*cos(finish.z*137.+uTime*1.18);
            float pulse=sin(fall*3.14159)*smoothstep(.48,1.67,length(cameraPosition-p));
            float spin=uTime*3.3+finish.z*74.;
            vec2 petal=vec2(uv.x-uv.y,uv.x+uv.y-1.);
            p.xz+=pulse*(vec2(.057,.029)*petal.x+vec2(-.017,.026)*petal.y);
            p.y+=pulse*(.051*petal.x*cos(spin)+.025*petal.y*sin(spin));
          }
          gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        }
      `,
      fragmentShader:common+`
        uniform mat4 uSunMatrix;
        uniform sampler2D uDepth,uDecor;
        uniform float uNeedle;
        varying vec4 props;
        varying vec3 tone,norm,p;
        varying vec2 tex;
        float visibility(float diffuse){
          vec3 q=(uSunMatrix*vec4(p,1.)).xyz*.5+.5;
          float reach=1.-smoothstep(.46,.5,max(abs(q.x-.5),abs(q.y-.5)));
          float bias=.00044+.00067*(1.-abs(diffuse));
          float v=0.;
          vec2 d=vec2(.00051,.00018);
          v+=step(q.z-bias,texture2D(uDepth,q.xy+d).r);
          v+=step(q.z-bias,texture2D(uDepth,q.xy-d).r);
          v+=step(q.z-bias,texture2D(uDepth,q.xy+vec2(-d.y,d.x)).r);
          v+=step(q.z-bias,texture2D(uDepth,q.xy+vec2(d.y,-d.x)).r);
          return mix(1.,.25*v,reach);
        }
        float stripe(float d,float width){
          float aa=max(.008,fwidth(d)*.8);
          return 1.-smoothstep(width-aa,width+aa,abs(d));
        }
        void main(){
          vec3 n=normalize(norm)*(gl_FrontFacing?1.:-1.);
          vec3 eye=cameraPosition-p;
          float dist=length(eye);
          eye/=dist;
          float nl=dot(n,uSun),facing=clamp(dot(n,eye),0.,1.);
          float kind=floor(props.x+.5),ao=props.y,phase=props.z;
          vec3 pigment=tone;
          vec2 grainUV=vec2(p.x+.715*p.z,p.y-.632*p.z+.215*p.x);
          vec3 paper=texture2D(uMap,grainUV*.182).rgb;
          float speckle=texture2D(uMap,grainUV*.631).b-.5;
          float grit=(paper.r-.5)*.177+(paper.g-.5)*.101+(paper.b-.5)*.073+speckle*.099;
          float glow=0.,pool=0.;
          if(kind==5.){
            // Brick seams are continuous through the arch and the central inlay.
            vec2 tile=p.xz*vec2(.91,1.11);
            tile.x+=mod(floor(tile.y),2.)*.5;
            vec2 cut=abs(fract(tile)-.5);
            vec2 aa=fwidth(tile)*.56;
            vec2 joint=smoothstep(vec2(.489)-aa,vec2(.489)+aa,cut);
            float seam=max(joint.x,joint.y)*(1.-smoothstep(.18,.63,aa.x+aa.y));
            float tint=texture2D(uMap,(floor(tile)+.5)/256.).b;
            pigment*=.915+.133*tint+.132*(paper.r-.5);
            vec2 delta=p.xz-vec2(0.,7.65);
            float r=length(delta),a=atan(delta.x,delta.y);
            float rim=stripe(r-4.34,.235)+stripe(r-3.77,.055)+stripe(r-2.94,.127)+stripe(r-.93,.12);
            float compass=step(.73,r)*(1.-step(3.2,r))*smoothstep(.864,.918,cos(a*8.)-r*.086+.18);
            float spoke=(1.-step(3.75,r))*stripe(sin(4.*a)*r,.042);
            float side=stripe(abs(delta.x)-5.49,.117)+stripe(abs(delta.x)-5.91,.039);
            side*=smoothstep(-2.,1.,p.z)*(1.-smoothstep(17.,21.,p.z));
            // The brass inlay turns east at the sundial and ends under the bridge.
            vec2 path=p.xz-vec2(-7.74,16.18);
            float run=smoothstep(-.26,.2,path.x)*(1.-smoothstep(24.,28.,path.x));
            float border=(stripe(abs(path.y)-1.44,.106)+stripe(abs(path.y)-1.72,.037))*run;
            float dark=max(max(rim,compass),max(max(side,spoke),border));
            pigment=mix(pigment,vec3(.256,.291,.345),clamp(dark,0.,1.));
            float hand=stripe(r-4.015,.042)+stripe(r-1.11,.04)+stripe(r-.46,.36);
            hand+=stripe(abs(path.y)-1.594,.029)*run;
            pigment=mix(pigment,vec3(.945,.692,.342),min(hand,1.));
            ao*=1.-seam*.37;
            ao*=.78+.22*smoothstep(-.2,.92,p.z);
            // Two oblique cuts in the moonlight. The hard one follows the
            // eaves, the broken one falls through the jacaranda's branches.
            vec2 under=p.xz-vec2(1.81,20.4);
            float eave=smoothstep(5.2,5.68,p.x+.51*p.z)*(1.-smoothstep(8.7,9.,p.z-.41*p.x));
            vec2 branch=vec2(under.x*.84+under.y*.54,under.y*.84-under.x*.54);
            float crown=1.-smoothstep(2.69,3.54,length((branch+vec2(5.,.22))*vec2(.676,1.))+.97*(paper.g-.47));
            float twig=(1.-smoothstep(.067,.18,abs(branch.y)))*step(-5.,branch.x)*step(branch.x,0.);
            float shade=max(eave,max(crown*(.51+.49*smoothstep(.33,.56,paper.g)),twig));
            float edge=smoothstep(4.62,13.7,length(delta*vec2(.98,.77)));
            ao*=1.-(.49*shade+.376*edge)*smoothstep(.63,1.,uDusk);
            pool=(1.-smoothstep(.2,4.87,p.z))*(1.-smoothstep(.96,2.43,abs(p.x+.32*p.z)))*uLamp;
            glow+=hand*.14*min(1.,uLit);
          }else if(kind==3.||kind==17.){
            vec3 reflection=reflect(-eye,n);
            float cloud=texture2D(uMap,reflection.xy*.74).r;
            float skyward=smoothstep(-.19,.43,reflection.y+.18*(cloud-.5));
            pigment=mix(pigment,vec3(.614,.806,.858),skyward*.76);
            pigment+=vec3(1.,.653,.323)*uGold*pow(max(0.,dot(reflection,uSun)),13.);
            float porch=(1.-step(2.84,abs(p.x)))*(1.-step(.4,abs(p.z)));
            float blind=.67+.33*smoothstep(.924,2.4,mod(p.y,3.));
            if(kind==17.){
              float on=.55+.211*phase;
              float dim=1.-.52*smoothstep(on+.18,on+.44,uLit)*(1.-step(1.5,phase));
              glow=smoothstep(on,on+.177,uLit)*dim*blind;
              phase=.43+.229*phase;
            }else{
              float lit=smoothstep(phase*.84+.035,phase*.84+.153,uLamp*(.411+.58*porch));
              glow=lit*(.49+.182*phase+.146*porch)*blind;
            }
          }else if(kind==4.){
            glow=max(uLamp,.045);
          }else if(kind==6.||kind==12.){
            vec4 mark=texture2D(uDecor,tex);
            if(mark.a<.42)discard;
            pigment=mark.rgb;
            if(kind==12.)glow=.116+uLamp*.619;
          }else if(kind==9.)glow=1.;
          else if(kind==13.)glow=abs(uNeedle);
          else if(kind==15.){
            float flare=clamp(1.45*uNeedle-.48*phase,0.,1.);
            glow=flare*(.53+.47*abs(dot(n,vec3(-.633,.674,.37))));
          }
          pigment*=1.+grit;
          float cover=(uDusk<1.&&kind!=8.&&kind!=16.)?visibility(nl):1.;
          float altitude=.62+.38*max(n.y,0.);
          vec3 ambient=mix(vec3(.538,.586,.711),vec3(.531,.353,.506),uDusk);
          ambient=mix(ambient,vec3(.206,.305,.538),uNight);
          ambient*=.77+.23*altitude+.085*n.y;
          ambient+=vec3(.038,.013,.046)*(1.-max(n.y,0.));
          vec3 sunTint=mix(vec3(.526,.478,.318),vec3(.75,.422,.206),uGold);
          float illum=pow(max(0.,nl),.66);
          if(kind==2.||kind==7.)illum=.42+.58*abs(nl);
          float sunPower=(1.-uDusk)*cover;
          // Indirect light fades inside the corridor. Its footprint stays
          // on the paving as the camera passes the two rows of piers.
          float shade=smoothstep(16.1,17.66,p.x+.357*(p.z-17.43))*(1.-smoothstep(22.5,24.3,p.x));
          shade*=(1.-smoothstep(5.15,6.57,abs(p.z-17.43)))*(1.-smoothstep(.35,1.3,p.y));
          ambient*=1.-shade*vec3(.66,.57,.45);
          sunPower*=1.-.91*shade;
          if(kind==5.){
            ambient*=1.-uGold*vec3(.47,.37,.31);
            sunPower*=1.+.91*uGold;
            // Low amber skylight filters through the western grove, including
            // the pavement in the roof shadow. Keep the gaps in world space.
            vec2 nearLamp=p.xz-vec2(-5.,12.15);
            float grove=uGold*(1.-smoothstep(3.,7.,length(nearLamp*vec2(.73,1.02))));
            vec2 projected=vec2(dot(nearLamp,vec2(.52,-.854)),dot(nearLamp,vec2(.854,.52))*.44);
            vec2 leaves=texture2D(uMap,projected*.103+uSun.xz*.052+vec2(.245,.351)).rg;
            float holes=smoothstep(.43,.64,.65*leaves.g+.35*leaves.r);
            float gap=holes*(.33+.67*smoothstep(.38,.57,leaves.r));
            ambient*=1.-grove*.17*(1.-holes);
            ambient+=vec3(.41,.236,.103)*gap*grove;
            sunPower*=1.-.52*grove*(1.-holes);
            ambient+=vec3(.61,.285,.079)*pool+vec3(.028,.073,.095)*uNight;
          }
          vec3 direct=sunTint*sunPower*(illum*.92+.08);
          vec3 light=ambient+direct;
          if(kind==1.&&pigment.r>.56&&pigment.r>2.*pigment.g)light.r+=.21*(1.-uNight);
          if(kind==2.||kind==7.)light+=vec3(.12,.06,.13)*(.65+.35*n.y);
          if(kind==2.&&pigment.r>pigment.g*1.35)light+=vec3(.28,.071,.32)*uNight*(.67+.33*n.y);
          if(kind==14.)light+=vec3(.59,.29,.45);
          if(kind==18.)light+=vec3(.294,.253,.207)+vec3(.251,.171,.112)*uNight;
          light+=vec3(.032,.065,.132)*uNight*max(0.,dot(n,vec3(-.72,.55,.44)));
          float lamp=uLamp/(1.+.242*dot(p-vec3(0.,2.8,.65),p-vec3(0.,2.8,.65)));
          lamp+=uLamp/(1.+.37*dot(p-vec3(-5.,2.55,12.15),p-vec3(-5.,2.55,12.15)));
          lamp+=uHand.w/(1.+10.7*dot(p-uHand.xyz,p-uHand.xyz));
          vec3 fromDesk=p-vec3(5.99,4.71,-3.18);
          lamp+=smoothstep(.98,1.26,uLit)/(1.+1.72*dot(fromDesk,fromDesk));
          light+=vec3(.948,.479,.106)*lamp;
          vec3 fromDoor=p-vec3(1.,1.4,4.);
          light+=vec3(.4,.303,.24)*(1.-uNight)*uDusk/(1.+.281*dot(fromDoor,fromDoor));
          vec3 c=pigment*light*ao;
          float metal=(kind==1.?1.:kind==3.?.45:kind==15.?.64:0.);
          vec3 halfVector=normalize(eye+uSun);
          float shine=pow(max(0.,dot(halfVector,n)),mix(9.,42.,metal));
          c+=vec3(1.,.82,.474)*sunPower*shine*(.04+metal*.69);
          c+=vec3(.25,.411,.50)*metal*pow(1.-facing,3.)*(.54+.46*altitude);
          if(kind==8.||kind==16.)c=pigment*ao*vec3(.78,.93,.91);
          if(glow>0.){
            vec3 bulb=kind==9.?pigment:mix(vec3(1.,.535,.218),vec3(1.,.921,.613),phase);
            c=mix(c,bulb,glow);
          }
          float farFog=1.-exp(-dist*mix(.0092,.005,uNight));
          float air=max(dot(-eye,uSun),0.);
          // Keep the rim on sunlit leaves. The shaded school and nearer
          // foliage should fall into silhouette ahead of the hazy ridge.
          float clearAir=0.;
          if(kind==8.||kind==16.)farFog=mix(farFog,1.,.36*(1.-uNight)*smoothstep(15.,56.,dist));
          else if(kind!=5.){
            clearAir=uGold*smoothstep(.48,.92,air)*(1.-smoothstep(25.,44.,dist));
            farFog*=1.-.65*clearAir;
            c*=1.-clearAir*(.16+.174*(1.-cover)+.085*(1.-max(0.,n.y)))*(1.-glow);
          }
          vec3 haze=mix(horizon(),vec3(.176,.212,.382),uNight*.81);
          haze=mix(haze,vec3(.781,.861,.884),.37*(1.-uDusk));
          // Warm light in the pass stays behind the school. On this side
          // only the backs of blades and the thin leaf edges transmit it.
          float amber=uGold*smoothstep(.72,.982,air);
          if(kind==8.||kind==16.){
            haze=mix(haze,vec3(1.,.624,.264),.87*amber);
            c*=mix(vec3(1.),vec3(1.,.8,.56),amber);
          }else if(kind==2.||kind==7.){
            float fringe=kind==7. ? .66 : .43*max(n.y,0.)+.66*(1.-facing)*(1.-facing);
            c+=vec3(.398,.195,.026)*amber*fringe*ao*(.61+.39*cover);
          }
          c=mix(c,haze,farFog*.79);
          if(kind==8.){
            float farTree=smoothstep(34.,52.,length(p.xz))*(1.-step(0.,p.z));
            vec3 tree=mix(vec3(.021,.055,.114),vec3(.103,.166,.273),farTree);
            c=mix(c,tree*ao*(.8+pigment.g),uNight);
          }else if(kind==16.){
            vec3 ridge=mix(vec3(.313,.37,.545),vec3(.116,.203,.337),phase*.5);
            ridge*=.735+.51*pigment.g;
            ridge+=vec3(.171,.052,.022)*smoothstep(34.,48.,p.y);
            c=mix(c,ridge*ao,uNight);
          }
          c+=vec3(1.,.57,.196)*pow(air,12.)*(.036+.22*uGold)*(.3+.70*farFog)*(1.-.56*clearAir);
          gl_FragColor=vec4(c,1.);
        }
      `
    });


    let matrix=new T.Matrix4(),positions=[],normals=[],tints=[],finishes=[],uvs=[],indices=[];
    const dark=0x20303a,iron=0x32444b,gold=0xd79c50,bright=0xffd689,green=0x36726d;
    const red=0xea3023,redDark=0x902123,pale=0xe6d6be,stucco=0xe6c6a9,glass=0x244458;
    const scaleColor=(c,a)=>Math.min(255,(c>>16)*a)<<16|Math.min(255,(c>>8&255)*a)<<8|Math.min(255,(c&255)*a);
    const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
    const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
    const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
    const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
    const unit=a=>mul(a,1/(Math.hypot(...a)||1));
    const point=([x,y,z])=>{
      const m=matrix.elements;
      return [m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];
    };
    function at(x,y,z,yaw,draw,rx=0,rz=0,scale=1){
      const last=matrix;
      const frame=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,yaw,rz,'YXZ'));
      if(scale!==1)frame.scale(new T.Vector3(scale,scale,scale));
      frame.setPosition(x,y,z);
      matrix=last.clone().multiply(frame);draw();matrix=last;
    }
    const coords=[[0,1],[1,1],[1,0],[0,0]];
    function face(vertices,color,kind=0,ao=1,phase=.5,uv=coords){
      const pts=vertices.map(point),index=positions.length/3;
      const n=unit(cross(sub(pts[1],pts[0]),sub(pts[2],pts[0])));
      const r=color>>16,g=color>>8&255,b=color&255;
      for(let j=0;j<pts.length;j++){
        positions.push(...pts[j]);normals.push(...n);tints.push(r,g,b);
        finishes.push(kind,Array.isArray(ao)?ao[j]:ao,phase,kind===7?+(j>=2):1);
        uvs.push(...(uv[j]||coords[0]));
        if(j>=2)indices.push(index,index+j-1,index+j);
      }
    }
    function batch(name,cast=true,parent=scene){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
      geo.setAttribute('pigment',new T.Uint8BufferAttribute(tints,3,true));
      geo.setAttribute('finish',new T.Float32BufferAttribute(finishes,4));
      geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.setIndex(indices);
      positions=[];normals=[];tints=[];finishes=[];uvs=[];indices=[];
      const mesh=new T.Mesh(geo,mainMaterial);mesh.name=name;
      if(cast)mesh.layers.enable(1);
      parent.add(mesh);return mesh;
    }
    function slab(x,y,z,width,height,depth,color,kind=0,ao=1,phase=.5){
      const a=x-width/2,b=x+width/2,c=y-height/2,d=y+height/2,e=z-depth/2,f=z+depth/2;
      const p=[a,c,e],q=[b,c,e],r=[b,d,e],s=[a,d,e],t=[a,c,f],u=[b,c,f],v=[b,d,f],l=[a,d,f];
      const side=[ao*.91,ao*.91,ao,ao];
      face([t,u,v,l],color,kind,side,phase);
      face([q,p,s,r],color,kind,side,phase);
      face([p,t,l,s],color,kind,side,phase);
      face([u,q,r,v],color,kind,side,phase);
      face([l,v,r,s],color,kind,ao,phase);
      face([p,q,u,t],color,kind,ao*.78,phase);
    }
    function rod(a,b,r,color,r2=r,sides=7,kind=1,cap=true){
      const axis=unit(sub(b,a)),u=unit(cross(axis,abs(axis[1])<.9?[0,1,0]:[1,0,0])),v=cross(axis,u);
      const start=[],end=[];
      for(let j=0;j<sides;j++){
        const d=add(mul(u,cos(tau*j/sides)),mul(v,sin(tau*j/sides)));
        start.push(add(a,mul(d,r)));
        end.push(add(b,mul(d,r2)));
      }
      for(let j=0;j<sides;j++){
        const k=(j+1)%sides;
        face(r2?[start[j],start[k],end[k],end[j]]:[start[j],start[k],b],color,kind);
      }
      if(cap){
        face(start.reverse(),color,kind);
        if(r2)face(end,color,kind);
      }
    }
    function arc(o,a,b,r,color,start=0,end=tau,n=28,kind=1){
      const pos=t=>add(o,add(mul(a,cos(t)),mul(b,sin(t))));
      let prev=pos(start);
      for(let i=1;i<=n;i++){
        const p=pos(mix(start,end,i/n));
        rod(prev,p,r,color,r,5,kind,false);prev=p;
      }
    }
    function ell(x,y,z,rx,ry,rz,color,kind=0,n=9,m=5,broken=0){
      const rings=[];
      for(let i=0;i<=m;i++){
        const points=[],e=PI*i/m-PI/2;
        for(let j=0;j<n;j++){
          const a=tau*(j+.19*(i%2))/n,k=1+(rand()-.5)*broken;
          points.push([x+rx*k*cos(e)*cos(a),y+ry*sin(e)*(i===0||i===m?1:k),z+rz*k*cos(e)*sin(a)]);
        }
        rings.push(points);
      }
      for(let i=0;i<m;i++)for(let j=0;j<n;j++){
        const l=(j+1)%n,a=rings[i][j],b=rings[i][l],c=rings[i+1][l],d=rings[i+1][j];
        const shade=color===0?0:scaleColor(color,(.845+.2*(i+1)/m)*(1+broken*.33*(rand()-.5)));
        face(!i?[a,d,c]:i===m-1?[a,d,b]:[a,d,c,b],shade,kind);
      }
    }
    function decal(x,y,z,width,height,region,lit=false){
      const [a,b,c,d]=region.map(v=>v/1024);
      face([[x-width/2,y-height/2,z],[x+width/2,y-height/2,z],[x+width/2,y+height/2,z],[x-width/2,y+height/2,z]],
        pale,lit?12:6,1,.95,[[a,d],[c,d],[c,b],[a,b]]);
    }
    const corner=[],opacity=[],blobs=[];
    function shade(x,y,z,dx,dz,weight=.5){
      for(const [a,b] of coords){
        blobs.push(...point([x+(2*a-1)*dx,y,z+(2*b-1)*dz]));
        corner.push(a,b);opacity.push(weight);
      }
    }
    const lights=[],particles=[];
    function halo(x,y,z,r,amount=1){lights.push(...point([x,y,z]));particles.push(r,amount,rand());}

    // Three bands of mountain ridges and irregular layered fir branches. Keep
    // this skyline in world space so the trees pass below the rising camera.
    for(let k=0;k<3;k++){
      const n=174,radius=[157,110,73][k],ridge=[];
      for(let j=0;j<n;j++){
        const a=tau*j/n;
        const peak=sin(a*8+1.03*k)+.77*sin(a*13.8-2*k)+.33*sin(a*24)+.27*sin(a*58);
        const height=[38,27,17][k]+peak*[5.4,3.8,2.4][k]+rand()*2.8;
        ridge.push([sin(a)*radius,height,-cos(a)*radius]);
      }
      for(let j=0;j<n;j++){
        const a=ridge[j],b=ridge[(j+1)%n],c=[a[0],-8,a[2]],d=[b[0],-8,b[2]];
        const col=scaleColor([0x8397b3,0x697b96,0x4c647a][k],.93+rand()*.1);
        const spur=[(a[0]+b[0])*.464,(a[1]+b[1])*.257,(a[2]+b[2])*.464];
        face([a,b,spur],col,16,[1,1,.892],k);
        face([a,spur,c],col,16,[1,.907,.74],k);
        face([b,d,spur],col,16,[1,.74,.79],k);
        face([c,spur,d],col,16,[.74,.81,.74],k);
        if(k===0&&a[1]>40){
          face([a,b,[b[0]*.968,b[1]-1-rand()*4,b[2]*.968],[a[0]*.964,a[1]-3-rand()*3,a[2]*.964]],0xe3ccbe,16,1,k);
        }
      }
    }
    // A grassy slope takes over from the paving behind the north block.
    // It hides the flat horizon at the feet of the first row of pines.
    for(let i=-16;i<16;i++){
      const bank=j=>[3.32*j,3.54+.71*cos(1.705*j)+.87*sin(2.31*j),-21+1.6*sin(j*2.18)];
      const a=bank(i),b=bank(i+1);
      face([[i*3.32,.004,-10],[(i+1)*3.32,.004,-10],b,a],0x52636c,16,[.56,.58,.67,.67],2);
      face([a,b,[b[0],8,-46],[a[0],8,-46]],0x586783,16,[.69,.67,.84,.83],2);
    }
    function fir(x,z,floor,height,size,base,close=false){
      const a=rand()-.5,tx=a*height*.123;
      const fullness=.5+.5*sin(x*1.72-z*.831),skirt=.118+.223*(1-fullness);
      const stem=t=>[x+t*t*tx,floor+t*height,z+t*height*.008];
      rod(stem(0),stem(1),size*.084,0x452c38,close?.035:.047,5,8,false);
      const rounds=close?9:6,arms=close?9:6;
      const tier=height*(.951-skirt)/(rounds-1);
      for(let i=0;i<rounds;i++){
        // The newest shoots meet at the tip. Lower boughs droop into the
        // next tier, leaving gaps where a shorter branch catches less light.
        const k=i/(rounds-1),taper=1-.78*k;
        const len=size*taper*(rand()*.36+.772)*(.823+.49*fullness+.13*sin(i*2.7+14*a));
        const t=skirt+(.951-skirt)*pow(k,.85+.4*fullness)+.022*sin(12*a+3.4*i);
        const root=stem(t),top=stem(i===rounds-1?1:t+.029+.014*(1-k));
        const tips=[];
        for(let j=0;j<arms;j++){
          const b=tau*(j+.412*i+a)/arms,r=len*(.67+rand()*.57);
          const dip=tier*(.28+.34*fullness)+r*(.38+.51*rand());
          const tip=add(root,[sin(b)*r,-dip,cos(b)*r]);
          const spread=[cos(b)*r*.39,0,-sin(b)*r*.39];
          tips.push([tip,spread]);
        }
        for(let j=0;j<arms;j++){
          const [tip,spread]=tips[j],axis=sub(tip,top);
          const mid=add(top,mul(axis,.61));
          mid[1]-=.18*len;
          const color=scaleColor(base,.83+.09*k+.21*rand());
          face([top,tip,sub(mid,spread)],color,8,[.99,1.14,.69]);
          face([top,add(mid,spread),tip],color,8,[.99,.8,1.08]);
          if(fullness>.37&&i>0){
            const other=tips[(j+1)%arms][0];
            face([top,mid,add(top,mul(sub(other,top),.62))],color,8,[.93,.74,.66]);
          }
          if(close||j%2===0){
            for(let u=0;u<2;u++){
              const fraction=.22+.319*u+.107*detail(),from=add(top,mul(axis,fraction));
              const end=add(add(from,mul(axis,.252)),mul(spread,u?1.11:-1.41));
              end[1]-=len*(.162+.32*detail());
              face([from,end,add(from,mul(axis,.38))],color,8,[.94,.74,1.04]);
            }
          }
        }
      }
    }
    batch('雪线',false);
    for(let j=0;j<106;j++){
      const a=mix(-2.51,1.56,j/106)+.024*sin(j*.92)+.014*sin(j*.359),r=43+rand()*21;
      const ridge=5.9*Math.exp(-pow((abs(a)-.245)/.039,2));
      const hollow=1-.34*ease(.24,1,sin(a*18.6+.77));
      fir(sin(a)*r,-cos(a)*r,0,(10.6+ridge+rand()*17.4)*hollow,1.86+rand()*1.97,0x42596e);
    }
    batch('远杉',false);
    for(let j=0;j<29;j++){
      const x=-43+j*2.7+1.26*sin(j*1.73)+.71*sin(j*.71);
      const rise=1+.273*Math.exp(-pow((x-10)/3.2,2))+.204*Math.exp(-pow((x+14)/3,2))-.38*Math.exp(-pow(x/3.2,2));
      fir(x,-19-rand()*14,0,(12+pow(rand(),1.7)*14)*rise,1.42+rand()*1.29,0x29374a,true);
    }
    for(let j=0;j<15;j++)fir(-30-rand()*5,11+rand()*36,0,11+rand()*14,1.4+rand()*1.15,0x2d4556);
    batch('后山',false);

    face([[-59,0,57],[56,0,57],[56,0,-41],[-59,0,-41]],0xe6d1b3,5);
    batch('星盘地砖',false);

    // Recessed windows with a transom and projecting sill. Alternating
    // curtains, slats, warm panes and creepers break up the repetitious bays.
    function bay(x,y,z,width,height,posts=3,classroom=false){
      slab(x,y,z,width+.18,height+.2,.083,dark,0,.81);
      for(let j=0;j<posts;j++){
        const a=x+width*((j+.5)/posts-.5),span=width/posts;
        const tint=rand()>.42?glass:0x355064;
        const lum=rand();
        const signal=classroom&&j<3;
        face([[a-span/2+.033,y-height/2,z+.045],[a+span/2-.033,y-height/2,z+.045],
          [a+span/2-.033,y+height/2,z+.045],[a-span/2+.033,y+height/2,z+.045]],
          tint,signal?17:3,[.77,.77,.95,.95],signal?j:lum);
        if(j)slab(a-span/2,y,z+.065,.034,height,.04,0x836953,1);
        if(signal&&j===2){
          const c=[a,y+.09,z+.061];
          for(let k=0;k<8;k++){
            const point=i=>add(c,[sin(PI*i/4)*(i%2?.052:.184),cos(PI*i/4)*(i%2?.08:.275),0]);
            face([c,point(k),point(k+1)],0x8e452b,1);
          }
          rod([a,y+.363,z+.06],[a,y+.84,z+.06],.009,iron,.009,4);
        }else if(!signal&&lum<.24){
          const l=a-span*.456,r=l+span*.43;
          face([[l,y-height*.42,z+.06],[r,y-height*.46,z+.06],[r+.04,y+height*.48,z+.06],[l,y+height*.48,z+.06]],0xd7b592,0,.67);
        }
      }
      slab(x,y+height*.22,z+.081,width,.061,.055,iron,1);
      slab(x,y-height/2-.11,z+.11,width+.19,.14,.36,stucco);
      slab(x,y+height/2+.126,z+.074,width+.28,.17,.442,green,1);
    }
    function wing(count,floors,width,bone,roof,north=false){
      const length=count*width;
      slab(0,1.5*floors,-3.15,length,3*floors,6.3,bone);
      slab(0,.27,.12,length+.25,.54,.42,0x766050);
      for(let k=0;k<floors;k++){
        for(let j=0;j<count;j++){
          const x=(j-(count-1)*.5)*width;
          bay(x,1.71+3*k,.05,width-.43,1.74,4,north&&k===1&&j===6);
          if(!(j%3)){
            const end=x-width*.5;
            slab(end,1.5+3*k,.16,.154,3.01,.36,pale);
          }
        }
        slab(0,3*k+3,.11,length+.38,.19,.56,roof,1);
        slab(0,3*k+2.86,.11,length+.33,.09,.38,0x6d4a3b);
      }
      const top=floors*3;
      slab(0,top+.15,-3.11,length+.62,.33,7.3,roof,1);
      slab(0,top+.385,-2.86,length+.67,.115,7,0x75837d);
      // Standing-seam copper roof. These planes are also the silhouette
      // against the sun on the walk back from the bridge.
      const ridge=top+(north?1.19:1.75),span=length/2+.52;
      for(const d of [-1,1]){
        const ridgeAt=x=>[x,ridge,-3.11],edgeAt=x=>[x,top+.56,-3.11+3.83*d];
        face([ridgeAt(-span),ridgeAt(span),edgeAt(span),edgeAt(-span)],d>0?0x779ca4:0x9eb7ba,1,[.84,.84,1,1]);
        rod(edgeAt(-span),edgeAt(span),.074,0xb68756,.074,6);
        for(let i=0;i<=count*2;i++){
          const x=mix(-span,span,i/(count*2));
          rod(ridgeAt(x),edgeAt(x),.041,roof,.041,4,1,false);
        }
        face([edgeAt(span*d),ridgeAt(span*d),[span*d,top+.56,-3.11-3.83*d]],bone);
        for(const x of north?[span*.67,-span*.71]:[-span*.37,-span*.74]){
          slab(x,ridge-.13,-3.11+1.462*d,1.52,.46,1.04,roof);
          slab(x,ridge+.14,-3.11+1.462*d,1.73,.11,1.22,0xacc5be,1);
          slab(x,ridge-.016,-3.11+1.986*d,1.31,.134,.027,dark);
        }
      }
      rod([-span,ridge,-3.11],[span,ridge,-3.11],.099,gold,.099,7);
      for(const side of [-1,1]){
        const end=(length/2+.085)*side;
        slab(end,(top+.57)/2,-2.79,.16,top+.57,6.76,roof);
        slab(end,top*.5,.34,.36,top,.49,0xa65e42);
        rod([end,0,.683],[end,top,.683],.064,iron,.064,6);
      }
    }
    at(-.1,0,-3.4,0,()=>wing(10,2,3.78,stucco,0x526266,true));
    batch('北楼');
    at(-22.8,0,10.48,PI/2,()=>{
      wing(6,3,3.39,0xe8cda3,0x506969);
      slab(8.42,4.76,.46,.58,9.52,1.14,0x674663);
      for(let j=0;j<7;j++){
        slab(7.46-j*.27,5.13,.37,.09,7.62,.35,0x957362);
      }
      rod([3.2,9.48,-2.3],[3.2,12.8,-2.3],.043,iron,.017);
      for(let i=0;i<4;i++)rod([2.31,11.44+i*.38,-2.3],[4,11.44+i*.38,-2.3],.026,iron);
    });
    batch('西楼');
    at(10.73,0,2.8,-PI/2,()=>{
      wing(4,3,3.58,0xd4c0ac,0x6c4838);
      for(let j=0;j<=8;j++)slab(-7.12+1.78*j,4.69,.55,.084,9.38,.11,pale);
      slab(0,3.12,.8,14.57,.14,1.75,green,1);
    });
    at(23.58,0,10.62,0,()=>wing(6,3,3.14,pale,0x494447));
    batch('天文系');

    // The tall glazed stairwell projects in front of the north block.
    // Its landings are offset from the floors seen through the arcade.
    at(8.76,0,-.96,0,()=>{
      slab(0,5.19,0,4.12,10.38,4.76,0x405862);
      for(let j=0;j<4;j++){
        const y=1.36+2.55*j;
        for(let i=0;i<4;i++){
          const x=(i-1.5)*.98;
          slab(x,y,2.4,.899,2.15,.04,glass,3,.96,.28+((i*5+j*3)%11)/13);
          slab(-2.082,y,x*1.14,.043,2.15,1.05,0x345869,3,.9,.26+((i*3+j*5)%9)/11);
          slab(x,y,2.439,.042,2.12,.052,iron,1);
          slab(-2.119,y,x*1.14,.051,2.12,.045,iron,1);
        }
        slab(0,y+.49,2.43,4.017,.064,.073,iron,1);
        slab(-2.129,y+.49,0,.079,.064,4.62,iron,1);
        slab(0,y-1.21,.04,4.52,.184,5.08,j===1?gold:stucco);
        slab(0,y-1.34,.04,4.41,.096,5.01,iron);
      }
      for(const x of [-2.08,2.08])slab(x,5.23,2.449,.178,10.46,.24,0xa84a36);
      slab(0,10.47,.07,4.68,.22,5.39,green,1);
      slab(0,10.62,.07,4.74,.083,5.44,gold,1);
      slab(-.27,3.44,3.14,4.85,.137,2.89,green,1);
      for(const x of [-2.43,-.15,1.76]){
        rod([x,0,4.29],[x,3.4,4.29],.076,iron);
        rod([x,2.37,4.29],[x+.56,3.39,4.29],.042,gold);
      }
    });
    batch('东侧楼梯间');


    // Brass meridian, copper hemisphere and the opening for the refractor.
    slab(0,3.54,-2.61,6.74,7.08,5.22,0x43656a);
    for(const dir of [-1,1]){
      slab(3.21*dir,3.73,-1.38,.49,7.46,3.51,0xa84a36);
      slab(3.24*dir,3.64,.42,.09,7.28,.13,gold,1);
      slab(2.84*dir,3.63,.19,.23,7.26,.51,stucco);
      for(let j=0;j<20;j++)slab(2.66*dir,3.65+.154*j,.14,.12,.081,.23,gold,1);
      slab(2.79*dir,1.67,.26,.23,3.32,.56,green,1);
      slab(2.29*dir,1.68,.22,.11,3.36,.37,gold,1);
      for(const size of [.24,.46])slab(2.63*dir,.31,.29,size,.62,size,iron,1);
      slab(1.69*dir,1.54,.064,.96,2.95,.086,glass,3,.78,.62);
      slab(1.69*dir,1.09,.154,1,.056,.11,gold,1);
    }
    slab(0,.085,.89,6.45,.17,1.85,0x867160);
    slab(0,.193,.65,6.08,.146,1.41,0xc0ad95);
    slab(0,.272,.39,5.72,.092,.97,0xd3c2a8);
    shade(0,.008,1.29,5.17,1.84,.64);
    slab(0,1.63,.065,2.41,2.87,.092,0x2d3e42);
    for(const dir of [-1,1]){
      slab(.57*dir,1.7,.15,1.04,2.51,.05,0x365466,3,.94,.46);
      slab(.57*dir,.68,.19,1.06,.53,.043,green,1);
      for(let i=0;i<5;i++)slab((.18+i*.19)*dir,.68,.215,.021,.41,.035,gold,1);
      slab(.57*dir,2.78,.18,1.08,.056,.024,gold,1);
      rod([.158*dir,1.25,.25],[.158*dir,1.89,.25],.035,bright);
      slab(.154*dir,1.48,.221,.1,.11,.14,gold,1);
    }
    slab(0,3.08,.17,5.21,.145,.45,gold,1);
    slab(0,3.38,.68,6.16,.11,1.63,green,1);
    slab(0,3.43,1.485,6.29,.138,.09,gold,1);
    for(let i=-6;i<=6;i++){
      slab(i*.49,3.33,.79,.052,.11,1.45,iron,1);
      if(!(i%2)){
        slab(i*.49,3.254,1.32,.21,.03,.095,0xffdfa4,4,1,.72);
        halo(i*.49,3.214,1.32,.89,.28);
      }
    }
    for(const d of [-1,1]){
      rod([2.68*d,2.44,.45],[2.68*d,3.29,1.4],.042,gold);
      rod([2.7*d,2.44,.45],[2.7*d,3.29,1.39],.022,bright);
    }
    slab(0,5.24,.058,5.39,3.37,.11,0x183648,1);
    for(const d of [-1,1]){
      for(let i=0;i<3;i++){
        const span=2.28+.106*i;
        slab(d*span,5.14,.161,.025,2.64,.022,gold,1);
        rod([d*span,6.45,.162],[d*(span-.27),6.75,.162],.018,gold);
        rod([d*span,3.82,.162],[d*(span-.21),3.61,.162],.018,gold);
      }
      for(let i=0;i<5;i++){
        const span=1.63-i*.125;
        rod([d*.95,5.68+.187*(i-2),.147],[d*(.52+span),5.68+.187*(i-2),.147],.014,gold);
        ell(d*(.52+span),5.68+.187*(i-2),.147,.036,.036,.036,bright,1,6,3);
      }
    }
    decal(0,4.173,.14,3.73,.834,[0,0,1024,215],true);
    rod([0,5.775,.11],[0,5.775,.259],.998,gold,.96,40);
    rod([0,5.775,.26],[0,5.775,.29],.886,0x12374a,.887,40);
    decal(0,5.775,.30,1.827,1.813,[0,528,508,1013],true);
    rod([0,5.775,.324],[-.62,6.13,.324],.039,bright,.014);
    rod([0,5.775,.335],[.184,6.278,.335],.046,bright,.023);
    ell(0,5.775,.36,.078,.078,.055,bright,1);
    slab(0,6.97,-2.22,6.92,.17,5.52,gold,1);
    slab(0,7.085,-2.22,7.14,.123,5.65,green,1);
    at(0,7.11,-3.11,.398,()=>{
      rod([0,0,0],[0,.27,0],3.24,0x274343,3.24,48);
      rod([0,.27,0],[0,.47,0],3.254,gold,3.23,48);
      rod([0,.482,0],[0,.513,0],3.28,bright,3.28,48);
      const shell=(a,b,r=3.2)=>[sin(a)*cos(b)*r,.485+r*.913*sin(b),cos(a)*cos(b)*r];
      for(let i=0;i<36;i++){
        const start=i*tau/36,end=(i+1)*tau/36,opening=i===0||i===35;
        const tint=opening?dark:scaleColor(0x5a9083,.88+.19*rand());
        for(let j=0;j<9;j++){
          const a=j*PI/18,b=(j+1)*PI/18;
          const p=shell(start,a),q=shell(end,a),r=shell(end,b),s=shell(start,b);
          face([p,q,r,s],tint,1);
          if(!(i%2)||i===35||i===1){
            rod(p,s,i===35||i===1?.069:.021,i===35||i===1?gold:0x264f4d,.021,5,1,false);
          }
          if(!(j%3))rod(p,q,.025,0x356764,.025,5,1,false);
        }
      }
      rod([0,1.25,.86],[0,2.55,3.57],.31,dark,.31,12);
      rod([0,2.258,2.971],[0,2.575,3.63],.342,gold,.342,12);
      rod([0,2.584,3.644],[0,2.62,3.704],.282,glass,.282,12);
      rod([0,2.625,3.705],[0,2.647,3.751],.349,bright,.349,16);
      rod([0,2.648,3.753],[0,2.673,3.802],.284,0x103554,.282,16);
      rod([0,2.676,3.806],[0,2.687,3.83],.209,0x488b9e,.209,16);
      rod([.081,2.794,3.788],[.081,2.806,3.815],.048,0xffefd5,.048,8,9);
      rod([-.237,2.323,3.27],[-.493,2.488,3.21],.032,iron);
      rod([-.493,2.297,2.812],[-.493,2.657,3.555],.078,gold,.079,10);
      rod([-.493,2.604,3.452],[-.493,2.657,3.555],.092,dark,.092,10);
      rod([0,3.36,0],[0,4.2,0],.065,gold,.036);
      ell(0,4.2,0,.138,.138,.138,bright,1);
    });
    batch('候星馆');

    // The seams run along the sightline. Narrow slots of skylight pass
    // behind the dark cross-braces instead of moving with the camera.
    at(19.18,0,17.43,PI/2,()=>{
      for(let i=-19;i<=19;i++){
        const x=i*.354;
        slab(x,3.749,0,.321,.091,5.34,i%3?0x542a24:0x492125,0,.57);
        slab(x+.144,3.696,0,.028,.021,5.29,0x75392a,0,.68);
      }
      for(const z of [-1.76,.46,1.81]){
        slab(0,3.671,z,13.64,.071,.085,0x46272a,0,.63);
      }
      for(let i=-3;i<=3;i++){
        const x=i*2.15;
        slab(x,3.51,0,.134,.372,5.55,0x872423,0,.76);
        slab(x,3.28,0,.304,.094,5.53,0x641422,0,.64);
        slab(x+.151,3.29,0,.019,.04,5.53,0xbd4134,0,.9);
        if(i<3){
          const d=i%2?1:-1;
          rod([x,3.422,2.63*d],[x+2.15,3.422,-2.63*d],.046,0x8e3023,.046,6,0);
        }
        for(const z of [-2.49,2.49]){
          slab(x,3.227,z,.389,.036,.47,0x582122,0,.82);
          for(const d of [-1,1])rod([x+d*.108,3.206,z],[x+d*.108,3.167,z],.043,0xba6745,.036,6,0);
        }
      }
      for(const d of [-1,1]){
        const edge=d*2.704;
        slab(0,3.58,edge,13.96,.445,.215,red,1);
        slab(0,3.349,edge,14.04,.105,.35,redDark,1);
        slab(0,3.845,edge,14.02,.16,.322,red,1);
        slab(0,5.15,edge,14.04,.14,.183,red,1);
        slab(0,5.238,edge,14.14,.051,.23,0xee7950,1);
        for(let i=-3;i<=3;i++){
          const x=i*2.15;
          slab(x,4.53,edge,.161,1.45,.204,red,1);
          slab(x,3.57,edge+.133*d,.369,.41,.073,redDark,1);
          for(const j of [-1,1])for(const k of [-1,1]){
            rod([x+j*.112,3.58+k*.113,edge+.17*d],[x+j*.112,3.58+k*.113,edge+.195*d],.027,0xe98451,.027,6);
          }
          if(i!==3){
            rod([x,3.932,edge],[x+2.15,5.11,edge],.056,red,.056,6);
            rod([x,5.11,edge],[x+2.15,3.932,edge],.036,redDark,.036,5);
          }
        }
        for(let j=0;j<4;j++)rod([-6.45,4.08+.245*j,edge],[6.45,4.08+.245*j,edge],.011,iron,.011,4);
        for(let j=0;j<36;j++)rod([-6.45+j*.368,3.9,edge],[-6.45+j*.368,5.17,edge],.008,iron,.008,4);
        for(const x of [-5.64,5.64]){
          slab(x,.184,edge,.77,.368,.77,0x746e64);
          slab(x,1.94,edge,.34,3.36,.34,red,1);
          slab(x,3.11,edge,.58,.23,.57,redDark,1);
          rod([x,2.224,edge],[x-Math.sign(x)*1.28,3.29,edge],.115,red,.115,7);
          rod([x,.392,edge],[x,3.262,-edge],.073,redDark,.073,6);
          for(let j=0;j<5;j++)rod([x,.51+.57*j,edge],[x,.51+.57*j,-edge],.047,redDark,.047,6);
        }
      }
      slab(.437,4.408,2.849,2.93,.56,.117,0xf6c25e,1);
      decal(.437,4.41,2.917,2.61,.45,[0,431,518,532]);
      slab(5.96,4.616,.64,1.06,9.23,5.07,0xc24732);
      slab(5.96,9.28,.64,1.23,.126,5.21,redDark);
      slab(5.399,2.1,.64,.06,3.74,2.55,iron);
      for(let k=0;k<8;k++)slab(5.31,1.27+.3*k,.64,.078,.057,2.23,gold);
      for(let j=0;j<19;j++){
        const z=-(j*.349+2.73),y=3.714-.188*j;
        slab(-5.45,y,z,1.875,.144,.373,0xaca497);
        slab(-5.45,y-.118,z,1.875,.18,.092,0x735145);
        if(j%3===0)for(const d of [-1,1])rod([-5.45+d*.89,y,z],[-5.45+d*.89,y+.96,z],.05,red);
      }
      for(const x of [-4.56,-6.34]){
        rod([x,4.725,-2.7],[x,1.19,-9.244],.078,red);
        rod([x,4.234,-2.7],[x,.714,-9.244],.029,redDark);
      }
    });
    // At the exit the covered stair continues toward the science wing.
    // Its last upright frames a sliver of light beside the sundial.
    at(10.15,0,14.01,0,()=>{
      slab(0,.176,0,.68,.352,.77,0x826957);
      slab(0,2.24,0,.291,4.27,.295,0xb52523,1);
      slab(0,.411,0,.431,.135,.412,redDark,1);
      slab(0,4.19,-1.91,.307,.25,4.36,redDark,1);
      slab(0,4.34,-1.91,.76,.109,4.51,green,1);
      rod([0,2.57,0],[0,4.11,-1.78],.108,red,.106,6);
      rod([0,.43,0],[0,4.11,-2.48],.046,redDark,.046,5);
      for(let i=0;i<5;i++)rod([0,.58+i*.615,0],[0,.58+i*.615,-3.89],.027,redDark,.027,4);
      rod([0,2.76,.06],[6.45,3.5,-1.87],.117,red,.107,6);
      rod([0,3.94,0],[6.45,3.62,-1.87],.128,red,.13,6);
    });
    at(-21.42,0,-1.16,.85,()=>{
      for(const d of [-1,1]){
        slab(2.61*d,1.98,0,.24,3.96,.29,red,1);
        rod([2.62*d,2.16,0],[1.13*d,3.47,0],.081,red, .081,6);
      }
      slab(0,3.727,0,6.35,.49,.42,red,1);
      slab(0,4.035,0,6.68,.161,.87,green,1);
      slab(0,3.629,.257,2.815,.815,.18,dark,1);
      decal(0,3.67,.351,2.24,.634,[0,218,453,362],true);
    });
    batch('测风廊');


    // The school's wind vane is an open brass whale. Its ribs, the two
    // flukes and the constellation at the end share the same swept curve.
    const vine=(x,y,z,drop,reach)=>{
      let a=[x,y,z];
      for(let j=1;j<=12;j++){
        const b=[x+reach*sin(j*.64),y-drop*j/12,z+.047*sin(j*.873)];
        rod(a,b,.012,0x354738,.009,4,0,false);
        for(const dir of [-1,1]){
          const end=add(b,[dir*(.08+rand()*.096),-.12-rand()*.092,.052+rand()*.039]);
          const tip=add(end,[dir*.028,-.081,.032]);
          face([b,add(end,[-dir*.082,.026,0]),tip,add(end,[dir*.018,.113,.028])],rand()>.5?0x719440:0x507039,2);
        }
        a=b;
      }
    };
    at(26.76,0,14.91,.431,()=>{
      shade(0,.01,0,4.3,1.93,.62);
      slab(0,.102,0,5.08,.204,2.4,0x797064);
      slab(0,.286,0,4.855,.17,2.19,0xd3c5a9);
      slab(0,.84,0,4.612,1.064,1.96,0xa79784);
      slab(0,1.334,0,4.87,.143,2.16,pale);
      slab(0,1.46,0,5.09,.112,2.256,0xd6c6a9);
      slab(-.62,.893,1.015,2.48,.614,.071,green,1);
      decal(-.62,.913,1.056,2.16,.41,[522,436,993,532]);
      for(let i=0;i<5;i++)vine(.39*rand()+1.32,1.63,1.163,.71+rand()*.761,.094+rand()*.1);
      for(const x of [-1.76,1.76]){
        rod([x,1.51,0],[x,1.59,0],.254,0x7e543c,.216);
        rod([x,1.59,0],[x,3.98,0],.082,green,.05,8);
      }
      rod([0,1.51,0],[0,1.766,0],.44,iron,.294,12);
      rod([0,1.766,0],[0,4.15,0],.147,gold,.06,8);
      for(const y of [2.28,3.11])rod([0,y,0],[0,y+.045,0],.206,bright,.186,9);
      const back=t=>[-2.8+5.68*t,4.71-.525*sin(t*PI)+.81*pow(t,5),.136*sin(t*PI)];
      const size=t=>.89*pow(Math.max(0,sin(t*PI)),.56)*(1.56-1.42*t);
      const ribbon=(t,a)=>{
        const h=size(t);
        return add(back(t),[.14*h*sin(a),h*cos(a),h*.848*sin(a)]);
      };
      for(let i=0;i<18;i++){
        const t=i/18,u=t+1/18;
        const radius=size(t);
        const color=i%3===0?bright:0xc79552;
        rod(back(t),back(u),.078,green,.079,6);
        for(const angle of [0,PI/2,PI,PI*1.5]){
          rod(ribbon(t,angle),ribbon(u,angle),.035,color,.035,6);
        }
        for(let j=0;j<14;j++){
          const a=tau*j/14,b=tau*(j+1)/14;
          if(i)rod(ribbon(t,a),ribbon(t,b),i%4?.032:.063,color,i%4?.032:.063,5,1,false);
          if(i<5||i>15||j===0||j===13){
            face([ribbon(t,a),ribbon(u,a),ribbon(u,b),ribbon(t,b)],
              j>3&&j<10?0xe8c790:scaleColor(0x418c7d,.84+rand()*.25),1);
          }
        }
        if(i%2&&i>4&&i<14){
          const a=ribbon(t,PI),b=add(a,[.07,-.32-rand()*.53,0]);
          rod(a,b,.007,bright,.007,4);
          ell(...b,radius*.107,radius*.107,radius*.107,i%3?bright:red,1,7,3);
        }
      }
      for(const d of [-1,1]){
        const eye=add(back(.177),[0,.162,.688*d]);
        ell(...eye,.143,.143,.066,gold,1);
        ell(...add(eye,[0,0,.056*d]),.089,.091,.031,dark,1);
        ell(...add(eye,[-.021,.038,.086*d]),.033,.033,.021,0xffedb5,9,6,3);
        const fin=[ribbon(.255,d*2.08),[.32,3.54,d*2.26],[1.04,3.288,d*2.59],[.86,3.75,d*1.42],ribbon(.51,d*1.62)];
        for(let j=1;j<fin.length-1;j++){
          face([fin[0],fin[j],fin[j+1]],j===1?green:0x5ca295,1);
          rod(fin[0],fin[j+1],.035,bright,.023,5);
        }
        const tail=[back(.948),[2.62,5.911,d*.691],[2.12,6.11,d*1.77],[3.04,5.93,d*1.27],[3.328,5.73,d*.42],back(1)];
        for(let j=1;j<tail.length-1;j++){
          face([tail[0],tail[j],tail[j+1]],j%2?green:0x709d84,1);
          rod(tail[j],tail[j+1],.045,gold,.045,5);
          rod(tail[0],tail[j],.031,bright,.021,5);
        }
      }
      for(const x of [-.26,.28]){
        const y=5.17+rand()*.1;
        rod([x-.76,y-.31,0],[x+.017,y+.49,0],.019,bright,.013,6);
        ell(x,y+.49,0,.162,.162,.162,x<0?red:gold,1);
      }
      arc([0,4.24,0],[1.34,.241,0],[0,.69,1.19],.037,bright);
      arc([0,4.24,0],[.917,0,.714],[0,1.54,0],.029,gold);
    });
    batch('鲸骨风标');

    function lamp(x,z,height){
      shade(x,.014,z,.68,.46);
      rod([x,0,z],[x,.147,z],.324,iron,.283,12);
      rod([x,.147,z],[x,.81,z],.176,dark,.124,9);
      rod([x,.8,z],[x,height-.37,z],.063,dark,.042,8);
      for(const y of [.205,.674,.752,1.57,1.974,height-.72,height-.533]){
        const r=y<1?.169:.1;
        rod([x,y,z],[x,y+.045,z],r,gold,r,9);
      }
      rod([x,height-.41,z],[x,height-.26,z],.076,iron,.218,12);
      rod([x,height-.25,z],[x,height-.103,z],.257,0xffedb6,.374,16,4);
      rod([x,height-.127,z],[x,height-.04,z],.429,dark,.421,18);
      rod([x,height-.042,z],[x,height+.082,z],.428,green,.14,18);
      rod([x,height+.08,z],[x,height+.14,z],.128,gold,.121,9);
      halo(x,height-.24,z,2.52,.98);
      halo(x,height-.211,z,.78,1);
    }
    lamp(-5,12.15,3.69);lamp(4.23,6.56,3.14);lamp(-8.67,1.56,3.21);
    lamp(14.86,13.01,3.638);lamp(-6.34,25.39,3.54);lamp(9.468,20.56,3.762);
    function board(x,z,a,region,base){
      at(x,0,z,a,()=>{
        shade(0,.015,0,1.05,.75);
        slab(0,.119,0,1.39,.222,.791,0x908679);
        for(const d of [-1,1])slab(d*.56,.953,0,.087,1.89,.102,iron,1);
        slab(0,1.131,0,1.281,1.542,.147,base);
        slab(0,1.929,0,1.374,.093,.224,gold,1);
        slab(0,.323,0,1.285,.053,.169,gold,1);
        decal(0,1.46,.079,1.021,.482,region,true);
        decal(0,.846,.09,.802,.734,[524,549,1011,881]);
      });
    }
    board(-3.44,1.91,.22,[0,220,455,428],green);
    at(3.19,0,3.37,-.24,()=>{
      shade(0,.012,0,.49,.33);
      rod([0,0,0],[0,1.84,0],.042,iron);
      slab(0,.107,0,.421,.214,.319,0x907861);
      at(0,1.62,0,0,()=>slab(0,0,0,.684,.684,.088,0xfdbc50),0,PI/4);
      rod([-.195,1.62,.056],[.177,1.62,.056],.034,dark);
      for(const d of [-1,1])rod([.177,1.62,.056],[.041,1.62+.137*d,.056],.033,dark);
      slab(0,.957,0,1.056,.271,.098,pale);
      decal(0,.957,.054,1.02,.198,[0,439,512,518]);
    });
    board(16.74,13.263,PI/2,[503,223,1006,430],redDark);
    board(-17.8,16.91,1.44,[0,220,455,428],dark);
    at(7.43,0,11.31,-.42,()=>{
      rod([0,0,0],[0,2.39,0],.048,dark);
      at(0,2.18,0,0,()=>slab(0,0,0,.81,.81,.105,0xffb33e,1),0,PI/4);
      rod([0,2.44,.069],[.037,2.099,.069],.051,iron,.035);
      ell(.046,1.957,.079,.053,.05,.033,iron);
    });

    // The gnomon has a separate transform. It leaves the plinth when
    // collected and reappears in the empty socket on the roof.
    const sx=-2.45,sz=16.18;
    at(sx,0,sz,0,()=>{
      shade(0,.017,0,1.42,1.25,.64);
      rod([0,.01,0],[0,.14,0],.823,0x8c7c70,.769,16,0);
      rod([0,.143,0],[0,.236,0],.644,iron,.609,16);
      rod([0,.235,0],[0,.948,0],.48,0xb49269,.34,12,0);
      for(let i=0;i<12;i++){
        const a=tau*i/12;
        rod([.445*sin(a),.267,.445*cos(a)],[.347*sin(a),.965,.347*cos(a)],.047,gold,.029,6);
      }
      rod([0,.929,0],[0,1.076,0],.377,green,.767,16);
      rod([0,1.059,0],[0,1.116,0],.815,gold,.823,24);
      rod([0,1.12,0],[0,1.141,0],.768,0x244853,.767,24);
      at(0,1.146,0,PI/2,()=>decal(0,0,0,1.53,1.53,[0,520,510,1019],true),-PI/2);
      arc([0,1.151,0],[.726,0,0],[0,0,.726],.018,bright);
      rod([0,1.147,0],[0,1.173,0],.103,dark,.103,12);
    });
    batch('街灯与日晷');
    function pin(kind=1){
      rod([0,0,0],[.078,.779,.117],.064,gold,.016,8,kind);
      face([[.079,.774,.115],[0,0,0],[-.026,.028,-.403]],bright,kind);
      arc([.08,.701,.11],[0,.089,0],[-.022,0,.091],.016,bright,0,tau,13,kind);
      ell(.08,.804,.112,.049,.049,.049,0xffcf6d,9);
    }
    pin();const gnomon=batch('铜针');gnomon.position.set(sx,1.176,sz);


    const leafColors=[0x81a84d,0xacc058,0xb7bd67,0x67864d,0x91a956];
    function bed(x,z,width,depth,count,sprays=false){
      shade(x,.014,z,width*.74,depth*.84,.44);
      slab(x,.073,z,width,.146,depth,0xa39581);
      slab(x,.162,z,width-.17,.073,depth-.171,0x777542);
      for(let j=0;j<count;j++){
        const a=x+(rand()-.5)*(width-.26),b=z+(rand()-.5)*(depth-.24);
        const ht=.136+pow(rand(),1.72)*(sprays?.78:.51);
        const color=leafColors[Math.floor(rand()*leafColors.length)];
        for(let i=0;i<3;i++){
          const ang=rand()*tau,dx=sin(ang)*.042,dz=cos(ang)*.042;
          const h=ht*(.63+rand()*.55);
          face([[a-dx,.192,b-dz],[a+dx,.192,b+dz],[a+dz*h*6+.089,h+.22,b-dx*7*h]],color,7,[.33,.42,1.27]);
        }
        if(sprays&&j%13===1){
          const tip=[a+.068,ht+.35,b];
          rod([a,.17,b],tip,.008,0x769541,.007,3,7,false);
          ell(...tip,.054,.042,.054,j%4?0xffbc41:0xffe6dc,2,5,2,.29);
        }
      }
    }
    bed(19.31,20.868,12.95,3.83,710,true);
    bed(17.68,13.23,11.87,2.38,543,true);
    bed(30.446,13.47,2.07,5.04,166);
    bed(-14.86,13.46,6.12,23.1,984,true);
    bed(8.42,5.41,2.735,8.87,210);
    bed(-7.71,1.19,5.15,2.74,207);
    bed(4.41,21.18,7.77,3.85,372,true);
    for(const z of [18.64,14.68]){
      slab(13.073,.017,z,4.94,.035,1.486,0x928865);
      slab(13.073,.04,z,4.685,.044,1.32,0x7d7548);
    }
    for(let i=0;i<320;i++){
      const x=10.76+detail()*4.62,z=i%2?17.991+detail()*1.25:14.019+1.323*detail();
      const color=leafColors[i%leafColors.length];
      for(let j=0;j<5;j++){
        const height=.15+detail()*.541,dx=detail()*.427-.199;
        face([[x-.029,.009,z-.022],[x+.037,.009,z+.024],[x+dx,height,z+detail()*.199]],color,7,[.33,.43,1.36]);
      }
    }
    for(let i=0;i<940;i++){
      const x=-19+rand()*53,z=rand()*24,size=.034+.086*rand();
      const p=[x,.013,z],q=add(p,[size,.001,size*.41]);
      face([p,q,add(p,[size*1.52,.022,size*1.24]),add(p,[.029,.006,size*.714])],i%4?0xb38041:0xcc6355,2);
      if(i%5===0){
        const height=.059+rand()*.157;
        face([[x,.01,z],[x+.036,.01,z],[x+.057,height,z+.087]],0x81923d,7);
      }
    }
    batch('野草',false);

    function grove(x,z,height,radius,palette){
      shade(x,.212,z,radius*1.2,radius*1.1,.42);
      const root=[x,0,z],trunk=[x+.14,height*.49,z-.174],bark=0x59402d;
      rod(root,trunk,.235,bark,.131,9,0);
      for(let i=0;i<8;i++){
        const a=tau*i/7,b=i===7?.13:radius*(.54+.225*rand());
        const tip=[x+b*cos(a),height*(i===7?.93:.67+.189*rand()),z+b*sin(a)];
        const knuckle=[mix(x,tip[0],.78),mix(trunk[1],tip[1],.46),mix(z,tip[2],.54)];
        rod(trunk,knuckle,.135,bark,.086,6,0);
        rod(knuckle,tip,.091,bark,.036,6,0);
        for(let j=0;j<3;j++){
          const c=add(tip,[radius*(rand()-.5)*.51,.44*(rand()-.5),radius*(rand()-.5)*.57]);
          const r=radius*(.224+rand()*.219);
          const tint=palette[Math.floor(rand()*palette.length)];
          ell(...c,r,.435*r+.163,r*.873,tint,2,7,3,.44);
          for(let k=0;k<26;k++){
            const a=tau*detail(),b=(detail()-.44)*2.113;
            const dx=sin(a)*cos(b),dz=cos(a)*cos(b);
            const p=add(c,[r*.918*dx,(.435*r+.131)*sin(b),r*.883*dz]);
            const tip=add(p,[dx*.223,-.103+.294*detail(),dz*.233]);
            const delta=[dz*.127,.069,-dx*.127];
            const paint=scaleColor(tint,.79+detail()*.459);
            face([p,add(tip,delta),add(tip,[.109*dx,.017,.103*dz]),sub(tip,delta)],paint,2,[.81,1,1.13,.91]);
          }
        }
      }
    }
    const leaves=[0x476d49,0x678c56,0x829c5e,0x376b5a],honey=[0xbba750,0xe29b37,0xfcc259,0xcb763c];
    grove(-14.787,2.86,5.47,3.29,leaves);
    grove(-13.83,10.06,5.29,3.17,leaves);
    grove(-14.496,16.79,4.61,2.813,leaves);
    grove(-5.92,22.39,5.1,2.77,honey);
    grove(-7.245,1.37,5.01,2.58,honey);
    grove(8.532,8.911,4.356,2.31,leaves);
    grove(9.75,19.5,4.01,2.28,honey);
    grove(30.82,13.24,5.33,2.45,leaves);
    for(let j=0;j<13;j++)vine(29.13+rand()*2.38,6.044,11.17,1.28+rand()*3.487,.237);
    batch('庭树');

    // The west planter catches the final look back across the sundial.
    for(const d of [-1,1]){
      at(-5.91+d*9.39,0,29.3,0,()=>{
        slab(0,.248,0,14.54,.496,1.08,0x69717d);
        slab(0,.55,0,14.71,.133,1.2,pale);
        rod([-7.24,1.23,0],[7.24,1.23,0],.083,red,.083,7);
        for(let i=0;i<9;i++){
          const x=i*1.8-7.2;
          rod([x,.53,0],[x,1.25,0],.072,green,.072,6);
          if(i%4===0){
            slab(x,.812,0,.47,1.62,.47,0x725652);
            slab(x,1.708,0,.338,.284,.338,0xffd485,4);
            slab(x,1.891,0,.584,.1,.584,green,1);
            halo(x,1.7,0,1.74,.81);
          }
        }
      });
      if(d<0)bed(-5.92,22.39,3.87,3.85,181);
      else bed(2.55,26.99,10.81,2.1,181);
      for(let j=0;j<4;j++)fir(-5.91+d*(8.56+j*2.15),32.54+2.17*cos(j*2.49),0,
        7.25+3.46*detail(),1.86+detail()*.671,0x243b51);
    }
    for(let i=0;i<12;i++){
      const z=29.3+.38*i;
      slab(-5.91,.094+i*.163,z,4.52,.194,.39,i%3?0x927c6a:0xb89976);
    }
    for(const x of [-7.87,-3.95])rod([x,.98,29],[x,2.83,33.47],.071,red);
    slab(-5.91,1.036,38.08,24,2.072,8.85,0x596171);
    slab(-5.91,2.127,33.75,24,.149,.38,gold,1);
    batch('南阶',false);

    // Individual fronds and bells catch the light as the crane grazes
    // the crown. The flowers are 3-D clusters, not a camera-facing image.
    const tree=[1.824,.14,20.49],crown=[1.659,2.532,20.35];
    shade(tree[0],.219,tree[2],3.71,2.64,.58);
    rod(tree,crown,.307,0x593a30,.231,10,0);
    function blossom(tip,r){
      const size=r*(.82+.24*rand());
      ell(...tip,r*.698,size*.53,r*.61,rand()>.51?0x345f4c:0x527a52,2,8,4,.41);
      for(let j=0;j<42;j++){
        const a=tau*detail(),b=(detail()-.211)*1.83;
        const u=[cos(a)*cos(b),.684*sin(b),.821*sin(a)*cos(b)];
        const p=add(tip,mul(u,.57*r)),end=add(p,mul(u,.314));
        const transverse=[-.122*sin(a),.035,.13*cos(a)];
        const color=detail()>.58?0x8cad4c:0x4f9448;
        face([p,add(end,transverse),add(end,mul(u,.109)),sub(end,transverse)],color,2,[.64,.95,1.22,1]);
      }
      for(let j=0;j<15;j++){
        const a=rand()*tau,y=rand()*1.51-.289,dx=sin(a)*cos(y),dz=cos(a)*cos(y);
        const base=add(tip,[dx*r*.83,sin(y)*r*.671,dz*r*.806]);
        const shade=rand();
        const col=shade>.72?0xff94b7:shade>.31?0xdf528d:0x953467;
        const rad=size*(.268+.213*rand());
        const normal=unit([dx,.57+sin(y),dz]);
        const side=unit(cross(normal,[0,1,0])),up=cross(normal,side);
        const petal=(angle,dist,fold)=>add(base,add(mul(normal,rad*fold),
          add(mul(side,rad*dist*cos(angle)),mul(up,rad*dist*sin(angle)))));
        for(let k=0;k<6;k++){
          const b=k*tau/6,tip=petal(b,1.035,.13+.27*rand());
          const l=petal(b-.46,.838,.392),r=petal(b+.46,.834,.392);
          const mid=petal(b,.629,.114);
          face([base,l,tip,mid],col,2,[.68,1.19,1.26,.996]);
          face([base,mid,tip,r],col,2,[.67,.88,1.19,1.25]);
        }
        face([petal(0,.153,.083),petal(2.1,.145,.084),petal(4.2,.157,.088)],0xffce8d,2);
      }
    }
    // Leave open sky between the two low branches. The lantern strings
    // are tied to the same elbows that carry the blossom clusters.
    const boughs=[
      [-.5,4.45,18.16,.693],[1.37,5.61,18.79,.746],[2.62,4.95,18.37,.74],
      [4.1,4.17,18.79,.771],[4.43,5.08,20.44,.911],[3.56,4.56,22.24,.829],
      [2.4,4.91,23.28,.88],[.94,4.42,22.64,.867],[-.272,4.09,21.04,.712],
      [.13,4.92,19.21,.751],[2.26,5.53,20.39,.944],[1.49,5.4,21.49,.829]
    ];
    for(const [x,y,z,r] of boughs){
      const tip=[x,y,z];
      const stub=[mix(crown[0],x,.64),mix(crown[1],y,.37),mix(crown[2],z,.57)];
      rod(crown,stub,.177,0x624436,.098,7,0);
      rod(stub,tip,.109,0x604239,.038,6,0);
      blossom(tip,r);
      const side=add(tip,[(z-crown[2])*.23,-.46-rand()*.19,(crown[0]-x)*.279]);
      rod(stub,side,.072,0x624434,.021,5,0);
      blossom(side,r*.647);
      for(const elbow of [tip,side]){
        const from=add(stub,mul(sub(elbow,stub),.79));
        const end=add(from,[0,-.52-rand()*.447,0]);
        rod(from,end,.007,dark,.007,4);
        ell(...end,.064,.083,.064,bright,4,6,3);
        halo(...end,.776,.71);
      }
    }
    batch('花庭');
    for(let i=0;i<142;i++){
      const p=[-2.27+detail()*7.32,2.14+detail()*1.75,16.31+detail()*6.68];
      face([p,add(p,[.001,0,0]),add(p,[.001,.001,0]),add(p,[0,.001,0])],
        i%2?0xff96c2:0xffbfd1,14,1,detail());
    }
    batch('落花',false);
    function profile(levels,color,sides=12,folds=0){
      const row=([y,rx,rz,x=0,z=0])=>Array.from({length:sides},(_,i)=>{
        const angle=i*tau/sides;
        return [x+sin(angle)*(rx+(i%2)*folds),y,z+cos(angle)*(rz+(i%2)*folds)];
      });
      const rings=levels.map(row);
      for(let j=1;j<rings.length;j++){
        const a=rings[j-1],b=rings[j];
        for(let i=0;i<sides;i++){
          const k=(i+1)%sides;
          face([a[i],a[k],b[k],b[i]],Array.isArray(color)?color[j-1]:color,0,[.914,.914,1,1]);
        }
      }
      face(rings[0].slice().reverse(),Array.isArray(color)?color[0]:color);
      face(rings[rings.length-1],Array.isArray(color)?color[color.length-1]:color);
    }
    function lantern(){
      arc([0,-.08,0],[.105,0,0],[0,.099,0],.009,iron,0,PI,8);
      rod([0,-.306,0],[0,-.103,0],.095,0xffdb94,.094,8,9);
      for(const d of [-.336,-.133])rod([0,d,0],[0,d+.049,0],.127,gold,.113,9);
      for(let i=0;i<4;i++)rod([.092*sin(i*PI/2),-.31,.092*cos(i*PI/2)],
        [.092*sin(i*PI/2),-.116,.092*cos(i*PI/2)],.009,iron,.009,4);
    }
    lantern();
    const replyLamp=batch('留灯回信',false);
    replyLamp.scale.setScalar(5.78);
    const actors=[],axis=new T.Vector3(),bend=new T.Vector3(),downAxis=new T.Vector3(0,-1,0);
    // Both sleeves have a fixed span. Place the elbow on the circle shared
    // by shoulder and wrist, bending away from the torso.
    function reach(arm,x,y,z,tilt=0){
      const {upper,lower,hand,side}=arm;
      hand.position.set(x,y,z);hand.rotation.x=tilt;
      axis.subVectors(hand.position,upper.position);
      const span=axis.length();axis.normalize();
      bend.set(side*.51,-1,-.38);
      bend.addScaledVector(axis,-bend.dot(axis)).normalize();
      lower.position.copy(upper.position).addScaledVector(axis,span*.5)
        .addScaledVector(bend,sqrt(Math.max(0,.31*.31-span*span*.25)));
      upper.quaternion.setFromUnitVectors(downAxis,axis.subVectors(lower.position,upper.position).normalize());
      lower.quaternion.setFromUnitVectors(downAxis,axis.subVectors(hand.position,lower.position).normalize());
    }
    function reader(x,z,yaw,keeper){
      const group=new T.Group();
      group.position.set(x,0,z);group.rotation.y=yaw;
      group.scale.setScalar(keeper?1.12:1.04);scene.add(group);
      const cloth=keeper?0x337885:0xf9aa33,hem=keeper?0x234454:0x984427;
      const skin=0xf5bd90,hair=keeper?0xbab5a6:0x332732,leather=0x7f4426;
      for(const d of [-1,1]){
        const a=[.122*d,.112,.089*d],k=[.11*d,.478,.094*d],hip=[d*.109,.841,0];
        rod(a,k,.067,0x25394a,.083,8,0);
        rod(k,hip,.084,0x2d3f4b,.118,8,0);
        rod(a,add(a,[0,.21,0]),.071,leather,.082,9,0);
        rod(add(a,[0,.176,0]),add(a,[0,.219,0]),.091,hem,.091,10,0);
        ell(a[0],.084,a[2]+.051,.095,.082,.157,leather,0,10,4);
        ell(a[0],.045,a[2]+.059,.104,.04,.16,dark,0,10,3);
      }
      if(!keeper)profile([[.596,.293,.218],[.81,.19,.153]],0x344354,18,.022);
      profile([[.675,.269,.211],[.713,.278,.219],[.964,.193,.162],[1.176,.224,.165],
        [1.272,.183,.137],[1.326,.105,.094]],[hem,cloth,cloth,cloth,hem],16,.009);
      for(let i=0;i<3;i++)ell(0,.964+i*.102,.172,.022,.021,.011,bright,1,6,3);
      // A leather satchel and rolled chart peek out below the coat.
      rod([-.15,1.271,-.074],[.23,.846,-.201],.029,leather,.028,5);
      rod([-.16,1.269,.104],[.248,.859,.16],.029,leather,.028,5);
      slab(.217,.852,-.171,.249,.218,.14,leather);
      slab(.217,.881,-.247,.257,.122,.021,0xb75732);
      slab(.217,.858,-.267,.046,.048,.015,bright,1);
      rod([.347,.76,-.247],[.346,1.044,-.23],.038,pale,.038,8,0);
      rod([.346,.917,-.234],[.346,.957,-.232],.042,red);
      rod([0,1.252,0],[0,1.456,0],.083,skin,.088,9,0);
      ell(0,1.316,-.016,.226,.083,.183,keeper?0xa9442a:0xd24928);
      batch(keeper?'守夜人':'回校的学生',true,group);
      const arms=[];
      for(const side of [-1,1]){
        ell(0,0,0,.095,.091,.092,cloth,0,8,4);
        rod([0,0,0],[0,-.31,0],.094,cloth,.081,9,0);
        const upper=batch('肩',true,group);
        upper.position.set(.192*side,1.215,.021);
        ell(0,0,0,.086,.093,.083,cloth,0,8,4);
        rod([0,0,0],[0,-.284,0],.082,cloth,.063,9,0);
        rod([0,-.217,0],[0,-.281,0],.077,hem,.073,9,0);
        rod([0,-.228,0],[0,-.243,0],.078,bright,.077,9,0);
        const lower=batch('袖口',true,group);
        ell(0,0,0,.061,.061,.079,skin,0,8,5);
        ell(-.038*side,.051,.035,.025,.023,.048,skin,0,7,3);
        rod([.014*side,.031,.025],[.014*side,.035,.107],.024,skin,.019,6,0);
        const hand=batch('手',true,group);
        arms.push({upper,lower,hand,side});
      }
      let prop,leaf;
      if(keeper){
        lantern();prop=batch('守夜灯',false,group);
      }else{
        slab(0,-.008,-.02,.37,.264,.04,0xa44626);
        slab(0,0,.003,.349,.251,.022,pale);
        rod([0,-.125,.018],[0,.124,.018],.006,gold,.007,5);
        for(let i=0;i<5;i++)slab(-.087,.077-i*.033,.016,.138,.007,.004,0x89593c);
        prop=batch('手札',true,group);
        slab(.083,0,.021,.167,.246,.007,0xffe6af);
        decal(.083,0,.026,.148,.166,[522,536,1015,881]);
        leaf=batch('纸页',false,prop);
      }
      ell(0,.021,0,.183,.219,.172,skin,0,14,9);
      ell(0,.069,-.051,.197,.224,.183,hair,0,14,7);
      for(const d of [-1,1]){
        ell(.071*d,.017,.155,.014,.026,.008,0x39242a,0,6,3);
        ell(.069*d,.029,.163,.005,.006,.003,0xffdfbd,0,5,2);
        ell(.113*d,-.026,.127,.034,.016,.009,0xe48a71,0,7,3);
        ell(.171*d,0,.01,.031,.064,.045,skin,0,8,4);
        rod([.051*d,.067,.157],[.112*d,.061,.126],.009,hair,.004,5,0);
        ell(.157*d,.024,-.017,.044,.124,.091,hair);
      }
      ell(0,-.012,.17,.026,.021,.029,skin);
      rod([-.021,-.078,.151],[.023,-.076,.151],.005,0xb75741,.006,5);
      if(keeper){
        profile([[-.049,.168,.168],[-.16,.124,.13,0,.051],[-.235,.064,.071,0,.04]],0xd3c5a9,10);
        profile([[.132,.207,.19],[.269,.177,.16],[.317,.147,.122]],green,12);
        ell(0,.117,.037,.239,.045,.243,0x21414d);
        for(const x of [-.079,.079])arc([x,.024,.171],[.064,0,0],[0,.053,0],.006,gold,0,tau,10);
        rod([-.022,.033,.171],[.022,.033,.171],.005,gold);
      }else{
        ell(0,-.078,-.14,.185,.193,.103,hair,0,12,6);
        for(let i=-3;i<=3;i++){
          const x=i*.042;
          rod([x,.157,.093],[x-.027,.053+.015*(i%3),.171-.03*abs(i)/3],.056,hair,.018,7,0);
        }
        profile([[.126,.218,.188],[.172,.233,.21],[.239,.202,.176],[.29,.109,.115]],[0xb15b27,cloth,cloth],14);
        ell(0,.29,-.03,.057,.048,.054,red);
        ell(0,.13,.106,.251,.023,.234,0xe59a33);
      }
      const head=batch('回望',true,group);head.position.y=1.486;
      for(let j=0;j<11;j++){
        const a=j/11,b=(j+1)/11;
        const s=(t,d)=>[t*.411+.08,-.099*t+.065*sin(t*7)+d*.052,-t*.54];
        face([s(a,-1),s(b,-1),s(b,1),s(a,1)],j===8?bright:0xe54c27,2);
      }
      const scarf=batch('围巾',false,group);scarf.position.set(0,1.327,-.119);
      actors.push({group,head,scarf,keeper,arms,prop,leaf,shadow:blobs.length/3,x,z,yaw});
      shade(x,.021,z,.72,.473,.79);
    }
    reader(27.796,17.089,-1.05,false);
    reader(1.857,3.614,-.647,true);
    // First-person view of the same yellow cuff pinching the brass shaft.
    const palm=0xf5bd90;
    rod([.067,-.059,-.111],[.539,-.343,-.55],.095,0xf9aa33,.136,10,0);
    ell(.539,-.343,-.55,.137,.143,.138,0xeb962b,0,9,5);
    rod([.539,-.343,-.55],[.813,-.712,-1.21],.142,0xf9aa33,.172,10,0);
    rod([.066,-.056,-.109],[.125,-.099,-.164],.103,0x984427,.111,10,0);
    rod([.085,-.067,-.127],[.095,-.074,-.137],.109,bright,.109,10);
    ell(.064,-.021,-.077,.094,.1,.092,palm,0,10,6);
    for(let i=0;i<3;i++){
      const y=.047-.045*i;
      rod([-.006,y,-.083],[-.043,y,.016],.028,palm,.023,7,0);
      ell(-.044,y,.017,.024,.024,.032,palm,0,7,3);
    }
    rod([.107,.046,-.036],[.025,.069,.056],.031,palm,.029,7,0);
    ell(.025,.069,.056,.031,.029,.03,palm,0,8,4);
    const pinch=batch('拾针',false);


    const pigeons=[];
    for(const [i,[x,y,z]] of [[28.81,0,18.42],[27.428,0,18.76],[27.94,0,18.43],[24.38,0,17.844],
      [25.886,0,17.84],[28.01,1.521,15.356]].entries()){
      const bird=new T.Group();scene.add(bird);
      const white=i%2?0xa9bbc0:0xe9e9d8;
      ell(0,.162,0,.112,.129,.19,white,0,8,4);
      ell(0,.251,.106,.08,.102,.094,0x538488,0,7,3);
      ell(0,.325,.141,.073,.073,.073,white,0,7,4);
      rod([0,.319,.199],[0,.307,.267],.025,0xd99054,0,5);
      for(const d of [-1,1]){
        ell(d*.057,.338,.173,.013,.012,.014,dark,0,6,3);
        rod([d*.046,.094,.015],[d*.035,.017,0],.011,red,.009,4);
      }
      face([[-.055,.16,-.089],[.055,.16,-.089],[.095,.197,-.32],[-.103,.211,-.33]],white);
      batch('白鸽',false,bird);
      const wings=[];
      for(const d of [-1,1]){
        face([[0,0,.101],[.234*d,.028,.074],[d*.41,-.016,-.124],[d*.098,-.021,-.245],[0,-.045,-.141]],white);
        face([[.186*d,-.006,-.19],[d*.227,.025,.077],[d*.26,.02,.051],[d*.211,-.011,-.18]],iron);
        const wing=batch('翅',false,bird);wing.position.set(.079*d,.208,0);wings.push(wing);
      }
      pigeons.push({bird,wings,x,y,z,yaw:rand()*tau});
      shade(x,y+.017,z,.284,.293,.51);
    }
    const kites=[];
    // Distinct corridors of wind above the ridge, [x, y, z, scale].
    const flights=[[-7.71,33.8,-7.2,1.09],[-3.86,29.55,-12.3,1.07],[2.12,27.42,8.95,1.36],[11.03,34.57,-10,1.16]];
    for(let i=0;i<5;i++){
      const paper=[0xd86646,0x58a99e,0xffac41,0x3c7c97,0xe86942][i];
      const top=[0,.786,0],bottom=[0,-.751,0];
      for(const d of [-1,1]){
        const tip=[d*.88,.109,.042],spine=[d*.293,.09,.121];
        const fabric=i===4||i===2&&d>0?18:0;
        face([top,tip,spine],d===1?paper:pale,fabric);
        face([bottom,spine,tip],d===1?pale:paper,fabric);
        face([bottom,top,spine],paper,fabric);
        rod(top,tip,.02,bright,.014,5);
        rod(bottom,tip,.023,bright,.014,5);
      }
      rod(bottom,top,.033,iron,.033,6);
      ell(0,.116,.14,.116,.117,.075,0xffc46f,9,7,3);
      if(i===4){
        at(0,-.153,.137,0,()=>{
          slab(0,0,0,.771,.226,.018,0xffdfa1);
          decal(0,0,.011,.724,.201,[521,888,1013,1018]);
        },0,.091);
      }
      const kite=batch('纸鸢',false);
      let prev=[[0,0,0],[.12,0,0]];
      for(let j=1;j<=16;j++){
        const a=j/16,p=[sin(j*.456)*.271+.762*a,-1.983*a,.084*cos(j*.63)];
        const next=[p,add(p,[.078+.026*sin(j),.048,0])];
        face([prev[0],prev[1],next[1],next[0]],j%4?paper:bright,2);prev=next;
      }
      const tail=batch('纸带',false,kite);
      tail.position.y=-.738;
      kites.push({kite,tail});
    }

    // The roof instrument is one storey above the cinematographic path.
    const desk=new T.Group();
    desk.position.set(0,19.51,29);scene.add(desk);
    slab(0,-.147,0,12,.276,10,iron);
    slab(0,1.069,-.143,4.87,.135,2.38,0x794b39);
    for(let j=-6;j<=6;j++)slab(j*.373,1.14,-.143,.36,.025,2.378,j%2?0xaa6946:0x9e5e3b);
    for(let j=-6;j<=6;j++)rod([j*.72,0,-2.16],[j*.72,1.284,-2.16],.042,green,.031);
    rod([-4.4,1.28,-2.16],[4.4,1.28,-2.16],.073,gold);
    rod([0,1.156,0],[0,1.226,0],.805,green,.791,28);
    rod([0,1.224,0],[0,1.322,0],.754,gold,.723,28);
    rod([0,1.325,0],[0,1.345,0],.685,0x143e4c,.685,32);
    at(0,1.353,0,0,()=>decal(0,0,0,1.379,1.379,[0,520,510,1019],true),-PI/2);
    for(let j=0;j<60;j++){
      const a=j*tau/60,w=j%5?.011:.021,r=j%5?.597:.538;
      const mark=(radius,angle)=>[radius*sin(angle),1.361,-radius*cos(angle)];
      face([mark(r,a-w),mark(r,a+w),mark(.657,a+w),mark(.657,a-w)],gold,15,1,j/60);
    }
    for(const r of [.117,.723])arc([0,1.357,0],[r,0,0],[0,0,r],.021,bright);
    rod([0,1.355,0],[0,1.368,0],.086,0x513533,.091,14,13);
    for(const [a,b] of [[.948,.039],[.881,.013]]){
      arc([0,1.391,0],[a,0,0],[0,a*.97,-a*.23],b,gold,0,PI,36);
    }
    for(let j=0;j<=36;j++){
      const a=j*PI/36,r=j%3?.969:1.027;
      rod([.882*cos(a),1.391+.86*sin(a),-.21*sin(a)],[r*cos(a),1.391+r*.97*sin(a),-.23*r*sin(a)],.009,bright,.009,5,15);
    }
    ell(0,2.381,-.237,.061,.061,.061,0xffca67,9);
    slab(-.917,1.191,.25,.522,.062,.61,pale);
    at(-.922,1.231,.251,-.16,()=>decal(0,0,0,.53,.57,[524,549,1011,881]),-PI/2);
    batch('铜针座',false,desk);
    pin(15);const inserted=batch('嵌针',false,desk);

    const blobGeo=new T.BufferGeometry();
    blobGeo.setAttribute('position',new T.Float32BufferAttribute(blobs,3));
    blobGeo.setAttribute('uv',new T.Float32BufferAttribute(corner,2));
    blobGeo.setAttribute('density',new T.Float32BufferAttribute(opacity,1));
    const blobFaces=[];
    for(let i=0;i<opacity.length;i+=4)blobFaces.push(i,i+1,i+2,i,i+2,i+3);
    blobGeo.setIndex(blobFaces);
    scene.add(new T.Mesh(blobGeo,new T.ShaderMaterial({
      depthWrite:false,transparent:true,side:T.DoubleSide,
      vertexShader:`
        varying vec3 v;
        attribute float density;
        void main(){v=vec3(uv*2.-1.,density);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
      `,
      fragmentShader:`
        varying vec3 v;
        void main(){gl_FragColor=vec4(.028,.018,.062,v.z*pow(max(0.,1.-dot(v.xy,v.xy)),1.9));}
      `
    })));
    function motes(coords,params,type){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
      geo.setAttribute('param',new T.Float32BufferAttribute(params,3));
      const field=new T.Points(geo,new T.ShaderMaterial({
        uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,defines:{FIELD:type},
        vertexShader:common+`
          attribute vec3 param;
          varying vec3 spark;
          void main(){
            vec3 p=position;
            #if FIELD==2
              p.x+=sin(uTime*.72+p.z*.89+param.z)*.62;
              p.y+=sin(uTime*1.41+param.z*23.)*.318;
              p.z+=cos(uTime*.64+position.y*1.64)*.818;
            #endif
            vec4 mv=modelViewMatrix*vec4(p,1.);
            gl_Position=projectionMatrix*mv;
            #if FIELD==0
              gl_PointSize=3.75*param.x*uSize;
              spark=vec3(.75+.25*sin(param.z*74.+uTime*2.7),param.y,param.x)*vec3(uNight,1.,1.);
            #elif FIELD==1 || FIELD==3
              gl_PointSize=min(192.,589.*uSize*param.x/max(.1,-mv.z));
              spark=vec3(param.y*(FIELD==1?uLamp:uHand.w),1.,2.);
            #else
              gl_PointSize=min(11.*uSize,73.*uSize*param.x/max(.1,-mv.z));
              spark=vec3(.45+.44*sin(1.8*uTime+param.z*481.),param.y,1.);
              spark.x*=smoothstep(.72,2.,-mv.z);
            #endif
          }
        `,
        fragmentShader:`
          varying vec3 spark;
          void main(){
            vec2 d=gl_PointCoord*2.-1.;
            float r=length(d);
            #if FIELD==0
              vec3 light=mix(vec3(.475,.744,1.),vec3(1.,.876,.63),spark.y);
              float amount=exp(-r*r*14.)+.17*exp(-r*r*4.);
              amount+=.42*exp(-36.*min(abs(d.x),abs(d.y)))*(1.-r);
            #elif FIELD==1 || FIELD==3
              vec3 light=vec3(1.,.463,.142);
              float amount=.68*exp(-r*6.)+.391*exp(-r*2.31)*(1.-min(r,1.));
            #else
              vec3 light=mix(vec3(1.,.592,.238),vec3(1.,.88,.536),spark.y);
              float amount=exp(-r*r*9.)+.078*exp(-r*2.);
            #endif
            gl_FragColor=vec4(light,spark.x*max(0.,amount));
          }
        `
      }));
      field.frustumCulled=false;scene.add(field);return field;
    }
    const stars=[],specs=[],dust=[],flicker=[];
    for(let j=0;j<2440;j++){
      const a=rand()*1.67-.734,e=rand()*1.261-.161;
      stars.push(240*sin(a)*cos(e),240*sin(e),-240*cos(a)*cos(e));
      specs.push(.377+pow(rand(),4)*1.877,rand(),rand());
    }
    for(let j=0;j<620;j++){
      dust.push(-19+rand()*53,.118+rand()*6.85,-1+rand()*27);
      flicker.push(.235+.72*rand(),rand(),rand());
    }
    const starfield=motes(stars,specs,0);
    motes(lights,particles,1);
    motes(dust,flicker,2);
    const handGlow=motes([0,0,0],[1.57,.79,0],3);
    const handPoint=new T.Vector3(),release=new T.Vector3(),keel=new T.Vector3();
    const [student,keeper]=actors;

    let lastAltitude,lastPin,atDoor=false;
    function render(renderer,shot,clock,reading,ending,rooftop,choice,signalAge,reveal){
      const [t,x,y,z,yaw,pitch,fov,roll]=shot;
      lens.position.set(x,y,z);lens.rotation.set(pitch*deg,-yaw*deg,roll*deg,'YXZ');
      lens.fov=fov;lens.updateProjectionMatrix();lens.updateMatrixWorld();
      sky.position.copy(lens.position);starfield.position.copy(lens.position);
      let altitude=t<4.2?58-3.34*t:t<7.4?43.972-9.18*(t-4.2):14.596-(t-7.4)*5.56;
      altitude-=3.8*ease(7.12,7.77,t)*(1-ease(7.77,9.42,t));
      altitude=Math.max(-20,altitude);
      const azimuth=(-68+15*ease(6.96,7.77,t)+4*ease(7.77,9.42,t))*deg;
      u.uSun.value.set(sin(azimuth)*cos(altitude*deg),sin(altitude*deg),-cos(azimuth)*cos(altitude*deg));
      u.uDusk.value=ease(6.23,10.69,t);
      u.uNight.value=ease(10.88,13.49,t);
      u.uGold.value=ease(4.24,7.18,t)*(1-ease(8.09,10.33,t));
      u.uLamp.value=ease(10.24,12.67,t);
      const meeting=reading&&!ending&&(s.chapter===2||s.chapter===3);
      u.uLit.value=meeting&&choice===1?signalAge:0;
      u.uSize.value=renderer.domElement.height/h;
      u.uTime.value=clock;
      // Contact lights the scale before the reply or signal buttons appear.
      // Negative light pulses only in the empty socket.
      const fittingHere=rooftop&&fitting()&&!reduced;
      const drop=fittingHere?1-ease(0,.26,pinTime):0;
      const shine=fittingHere?ease(.26,.395,pinTime)*(1-.27*ease(.4,.54,pinTime)):.73;
      u.uNeedle.value=s.missing?-.51-.36*sin(clock*4):ending||fitting()?shine:0;
      u.uSignal.value=ending?(choice===1?-reveal:reveal):0;
      pinch.visible=reading&&!ending&&s.chapter===1&&!s.page&&pickup<1;
      gnomon.visible=!reading||!s.needle||pinch.visible;
      const take=pinch.visible?pickup:0;
      const grasp=ease(0,.36,take),pull=ease(.4,.759,take),pocket=ease(.555,1,take);
      gnomon.position.set(sx+1.01*pocket,1.176+.32*pull-.323*pocket,sz-1.42*pocket);
      gnomon.rotation.set(.365*pocket,.09*pull,-.16*pull-.48*pocket);
      pinch.position.set(.051,.506,.076).applyQuaternion(gnomon.quaternion).add(gnomon.position);
      pinch.position.x+=.73*(1-grasp);pinch.position.y-=.53*(1-grasp);pinch.position.z-=1.07*(1-grasp);
      pinch.quaternion.copy(gnomon.quaternion);
      desk.visible=rooftop;inserted.visible=ending||fitting();
      inserted.position.set(-.18*drop,1.372+.3*drop,.11*drop);
      inserted.rotation.z=.36*drop;
      // Move only the student's contact patch when the reading cut brings
      // her to the threshold. No extra shadow pass for a character close-up.
      if(meeting!==atDoor){
        atDoor=meeting;
        const x=meeting?.47:student.x,z=meeting?4.35:student.z;
        student.group.position.set(x,0,z);
        const attr=blobGeo.attributes.position;
        for(let i=0;i<4;i++){
          const [a,b]=coords[i];
          attr.setXYZ(student.shadow+i,x+(2*a-1)*.72,.021,z+(2*b-1)*.473);
        }
        attr.needsUpdate=true;
      }
      const talk=meeting?(reduced?2:choice?readyAtChoice+signalAge:arrival):0;
      const raise=meeting&&choice===1?ease(0,.286,signalAge):0;
      const toss=meeting&&choice===2?ease(0,.386,signalAge):0;
      const releaseArm=choice?ease(.467,1.21,signalAge):0;
      const point=raise*(1-.79*releaseArm),throwing=toss*(1-releaseArm);
      const follow=choice?ease(choice===1?.065:.296,.76,signalAge):0;
      const glance=ease(0,.283,talk),offer=ease(.257,.607,talk);
      const wind=ease(.05,.337,t)*(1-ease(.429,.681,t)),lookUp=ease(.298,.912,t);
      const tilt=sin(clock*1.89)*.037;
      student.group.rotation.set(0,meeting?1.113+.173*follow:student.yaw,meeting?.025*throwing:-.029*wind,'YXZ');
      student.head.rotation.set(meeting?.211*glance-.676*follow+tilt:.157-.66*lookUp+tilt,
        meeting?.069+.481*follow:.095-.66*lookUp,.06*wind);
      if(meeting){
        reach(student.arms[0],-.214+.063*throwing,1.003+.443*point+.454*throwing,
          .283+.156*point+.259*throwing,-1.05*point-.23*throwing);
        reach(student.arms[1],.168,1.085-.133*follow,.312,-.11);
        student.prop.position.set(.151,1.132-.133*follow,.373);
        student.prop.rotation.set(-1.027-.14*glance,-.41,.148);
        student.leaf.rotation.y=-.28-.106*sin(clock*2.3);
      }else{
        const press=ease(.227,.543,t)*(1-ease(.86,1.33,t));
        reach(student.arms[0],-.217+.243*press,1.052+.231*press,.194+.163*press);
        reach(student.arms[1],.263,1.216+.094*wind,.363,-.247);
        student.prop.position.set(.173,1.28+.086*wind,.383);
        student.prop.rotation.set(-.743,-.317,-.137+.123*wind);
        student.leaf.rotation.y=-.182-.748*wind;
      }
      keeper.group.rotation.set(0,meeting?-.845-.109*follow:keeper.yaw,-.02*raise,'YXZ');
      keeper.head.rotation.set((meeting?.054-.538*follow:-.121)+tilt,
        meeting?-.976+.751*glance-.672*follow:.429+.17*sin(clock*.938),-.048*offer);
      reach(keeper.arms[0],-.279,.718,.119);
      const lifted=raise*(1-.337*releaseArm);
      reach(keeper.arms[1],.293-.157*offer-.037*lifted,.908+.152*offer+.352*lifted,.273+.143*offer+.137*lifted);
      keeper.prop.position.copy(keeper.arms[1].hand.position);
      keeper.prop.rotation.set(.127*offer*(1-raise),.539,
        .038*sin(clock*2.7)+.341*raise*(1-ease(.361,.756,signalAge))-.087*raise*ease(.344,.588,signalAge)*(1-ease(.65,1.06,signalAge)));
      keeper.prop.updateWorldMatrix(true,false);
      handPoint.set(0,-.196,0).applyMatrix4(keeper.prop.matrixWorld);
      handGlow.position.copy(handPoint);
      u.uHand.value.set(handPoint.x,handPoint.y,handPoint.z,.51+.224*offer+.952*lifted);
      for(const {scarf} of actors){
        scarf.rotation.x=.215*sin(clock*3.89);
        scarf.rotation.z=-.071+.162*sin(clock*2.4)+.211*(point+throwing+wind);
      }
      for(const [i,{bird,wings,x,y,z,yaw}] of pigeons.entries()){
        const flight=i===5?0:clamp((t-.615-i*.256)/2.74,0,1);
        bird.visible=flight<1;
        const lift=i<3?flight*(3.74+.61*i)+3.22*ease(.26,.61,flight):
          2.42*(1-pow(1-flight,3))+2.6*ease(.814,1,flight);
        bird.position.set(x-flight*(7.164+i),y+lift+.013*sin(clock*8+i),z+sin(i+1)*flight*4.211);
        bird.rotation.y=mix(yaw,-1.41+.48*sin(i+1),ease(0,.11,flight));
        bird.rotation.x=flight>0?-.218:.11*sin(clock*6.11+i*3.21);
        const tilt=flight>0?1.38*sin(clock*21+i):-.892;
        wings[0].rotation.z=-tilt;wings[1].rotation.z=tilt;
      }
      for(const [i,{kite,tail}] of kites.entries()){
        const front=i===4;
        kite.visible=front?choice===2&&(meeting||ending):!reading&&t>12;
        if(!kite.visible)continue;
        tail.rotation.z=.237*sin(1.741*clock+i);
        if(front){
          tail.scale.setScalar(1);
          if(ending)continue;
          const open=ease(0,.248,signalAge),free=ease(.386,1.523,signalAge);
          const lift=.75*free+.25*clamp((signalAge-.386)/1.137,0,1);
          const stream=ease(.487,1.162,signalAge);
          // The bottom corner sits in the palm until the fingers let go.
          // After release the elbow can fold without pulling the kite back.
          student.group.updateWorldMatrix(true,false);
          if(signalAge<.386)release.copy(student.arms[0].hand.position);
          else release.set(-.151,1.457,.542);
          release.y+=.046;release.applyMatrix4(student.group.matrixWorld);
          kite.rotation.set(-.19-.102*sin(clock)*free,-.216+.519*free*sin(clock*.973),
            -.15-.475*sin(lift*PI)+free*(.15+.286*sin(clock*1.31)));
          kite.scale.setScalar(.021+.271*open+.579*lift);
          keel.set(0,.751*kite.scale.y,0).applyQuaternion(kite.quaternion);
          kite.position.copy(release).add(keel);
          const breeze=ease(10.83,14.42,t)*free;
          kite.position.x+=1.363*lift+.748*sin(lift*PI)+.37*sin(clock)*free+(2.99-1.6*breeze)*breeze;
          kite.position.y+=8.41*lift+.195*sin(clock*1.13)*free+(.68+1.98*breeze)*breeze;
          kite.position.z+=2.04*breeze-1.051*lift;
          tail.scale.set(.29+.71*stream,.229+.771*stream,1);
          tail.rotation.z=.152*(1-stream)+stream*(.157+.216*sin(clock*2.15));
        }else{
          const [kx,ky,kz]=flights[i];
          const drift=i===2?-1.35*sin((clock-16.85)*.53):1.09*sin((clock-16)*(.23+.125*i)+5+i*2.8);
          kite.rotation.set(-.28+.132*sin(clock+i),.14+.24*sin(i+.347*clock),-.317+.19*sin(clock*.633+i*3.03));
          const climb=i===1?4.03*ease(16.51,18,t):i===2?3.13*ease(16.08,18,t):0;
          const height=ky+climb+(i===2?.7:.81)*sin(clock*.9+i);
          kite.position.set(kx+drift,height,kz+cos(clock*.74+i)*1.17);
          kite.scale.setScalar(flights[i][3]);
        }
      }
      const signal=choice===1?replyLamp:kites[4].kite;
      replyLamp.visible=ending&&choice===1;
      if(ending){
        if(choice===1){
          signal.visible=reveal>0;
          signal.position.set(4.43+.195*sin(clock*1.45),mix(16.5,31.87,reveal)+.14*sin(clock*1.29),13.45);
          signal.rotation.z=.14*sin(2.44*clock);
        }else{
          // Fly around the printed lines, then follow the four final strokes
          // of the chart out into the sky. Both views use the same star map.
          const stroke=reveal*(whale.length-1),join=14;
          const i=clamp(Math.floor(stroke),join,whale.length-2);
          const a=whale[i],b=whale[i+1],f=Math.max(0,stroke-i);
          const rise=ease(0,join,stroke),fold=ease(join,whale.length-1,stroke);
          const px=mix(400,cx+skyScale*mix(a[0],b[0],f),rise)-13*sin(PI*rise);
          const py=mix(546,skyY+skyScale*mix(a[1],b[1],f),rise);
          const focal=h*.5*lens.projectionMatrix.elements[5],depth=17+9*rise+21*fold;
          signal.position.set(px-cx,h*.5-py,-focal).multiplyScalar(depth/focal)
            .applyQuaternion(lens.quaternion).add(lens.position);
          signal.visible=reveal>0&&reveal<1;
          signal.scale.setScalar(1.12*ease(0,.15,reveal)*(1-.96*fold));
          signal.rotation.set(-.307+.113*sin(clock),.118+.323*sin(1.1*clock),-.321+.146*sin(.83*clock)+1.07*fold);
          kites[4].tail.scale.y=1-fold;
          kites[4].tail.rotation.z=.248+.128*sin(clock*1.28);
        }
      }
      if(lastAltitude==null||(altitude!==lastAltitude||lastPin!==gnomon.visible||pinch.visible)&&u.uDusk.value<1){
        lastAltitude=altitude;lastPin=gnomon.visible;
        const center=new T.Vector3(5,3.54,10.92);
        sunView.position.copy(center).addScaledVector(u.uSun.value,73);
        sunView.lookAt(center);sunView.updateMatrixWorld();
        u.uSunMatrix.value.multiplyMatrices(sunView.projectionMatrix,sunView.matrixWorldInverse);
        scene.overrideMaterial=depthOnly;
        renderer.setRenderTarget(sunTarget);renderer.render(scene,sunView);
        renderer.setRenderTarget(null);scene.overrideMaterial=null;
      }
      renderer.render(scene,lens);
      const sun=u.uSun.value.clone().multiplyScalar(128).add(lens.position).project(lens);
      const marker=signal.position.clone();
      if(choice===1)marker.y-=1.12;
      marker.project(lens);
      return [(1+sun.x)*cx,(1-sun.y)*h*.5,(1+marker.x)*cx,(1-marker.y)*h*.5];
    }
    function dispose(){
      scene.traverse(obj=>{
        obj.geometry?.dispose();if(obj.material&&obj.material!==mainMaterial)obj.material.dispose();
      });
      mainMaterial.dispose();sunTarget.dispose();depthOnly.dispose();noise.dispose();atlas.dispose();
    }
    return {render,dispose};
  }


  const cream='#fff1d2',leaf='#ffce85',muted='#c5d0d5',blue='#16384d',nightInk='#071622';
  const roman=['Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ'];
  const replies=[[],['「阿澄，我看见你留的灯了。」','灯火接上星光，鲸鱼游回了家。'],['「阿澄，风把你的字送到了。」','纸鸢成了鲸尾，游过整片夜空。']];
  function words(){
    const {chapter:n,page:p,route}=s;
    if(n===0)return p?['山顶的鲸鱼风标忽然转身。','红廊尽头，有什么在阳光里一闪。']:
      ['闭校前夜，守夜人递给我一本空册子。','「你父亲还欠你一堂观星课。」'];
    if(n===1){
      if(p)return ['小时候，父亲用星星画过一头鲸。','那年没画完的尾巴，今晚我来补。'];
      return s.needle&&!lifting()?['铜针揣进兜，手札上慢慢显出字来。','「阿澄，抬头。找回咱们那头鲸。」']:
        ['旧日晷上，一根铜针还在指着北。','针脚上刻着我的小名，阿澄。'];
    }
    if(n===2){
      if(!p)return ['校舍快断电了。守夜人问我，','「想给天上留个什么记号？」'];
      return route===1?['教室里的灯一盏盏亮了。','第三扇窗，是父亲从前坐的位置。']:
        ['纸鸢挣开我的手，飞过圆顶。','它拖着一小段我写歪的「等我」。'];
    }
    if(n===3){
      if(!p)return ['花瓣落进册子里，纸上多了一行字。','「有时候，认得一颗星就够了。」'];
      return [route===1?'我回头认出了那扇窗。':route===2?'回头看，纸鸢还在风里。':'整座学校都在我脚下了。','屋顶的星盘还缺最后一颗星。'];
    }
    if(p)return replies[route];
    if(s.missing)return ['针槽空着，星盘纹丝不动。','得回第二章，取下日晷上的铜针。'];
    if(!s.needle)return ['星盘中央，凹下去一小块。','父亲把最后一颗星藏在哪里了？'];
    return route?['铜针在我手里微微发热。','把它嵌进星盘，补上最后一颗星。']:
      ['铜针落进凹槽，刻度一格格亮了。','替他守一盏灯，还是让纸鸢带路？'];
  }
  function star(c,x,y,r,color){
    path(c,[x,y-r,x+.19*r,y-.198*r,x+r*.761,y,x+.19*r,y+.216*r,x,y+r,x-.19*r,y+.216*r,x-.761*r,y,x-.19*r,y-.198*r],null,1,color);
  }
  function glint(c,x,y,r,tint,edge='rgba(255,176,53,0)'){
    const glow=c.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,tint);glow.addColorStop(1,edge);oval(c,x,y,r,r,glow);
  }
  const skyY=234,skyScale=1.14;
  const whale=[[97,-4],[58,4],[-14,-26],[-69,-39],[-111,-33],[-135,-14],[-119,11],[-65,32],[-48,28],
      [-17,56],[4,43],[65,24],[97,-4],[111,11],[140,6],[123,-19],[126,-54],[95,-39],[97,-4]];
  function constellation(c,x,y,scale,reveal=1,color=cream){
    c.save();c.translate(x,y);c.scale(scale,scale);
    const pts=whale;
    const count=reveal*(pts.length-1);
    c.lineWidth=1.2;
    for(let i=0;i<Math.ceil(count);i++){
      const a=pts[i],b=pts[i+1],u=Math.min(1,count-i);
      c.globalAlpha=.7;
      path(c,[...a,mix(a[0],b[0],u),mix(a[1],b[1],u)],color,1.15);
      c.globalAlpha=1;
      const r=i%3===0?6.9:3.37;
      star(c,...a,r,color);oval(c,...a,1.7,1.7,color);
    }
    if(reveal>.9){
      c.globalAlpha=ease(.9,1,reveal);
      path(c,[-118,11,-89,4,-68,12,-48,28],color,.89);
      star(c,-104,-11,6.1,color);
      path(c,[-14,-26,-25,-51,-47,-30],color,1);
    }
    c.restore();
  }
  function icon(c,type,x,y,tint=cream){
    c.save();c.translate(x,y);
    const line=(points,a=1.47)=>path(c,points,tint,a);
    if(type==='index'){
      for(const dy of [-6,0,6]){
        line([-4,dy,9,dy]);oval(c,-9,dy,1.4,1.4,tint);
      }
    }else if(type==='book'){
      line([-9,-7,-3,-7,0,-5,3,-7,9,-7,9,6,3,6,0,8,-3,6,-9,6,-9,-7]);
      line([0,-5,0,8]);line([3,-6,3,1],1);
    }else if(type==='eye'){
      c.beginPath();c.moveTo(-12,0);c.bezierCurveTo(-5,-9,5,-9,12,0);
      c.bezierCurveTo(5,9,-5,9,-12,0);c.strokeStyle=tint;c.lineWidth=1.6;c.stroke();
      oval(c,0,0,3.8,3.8,tint);
    }else if(type==='lamp'){
      line([-5,-5,-3,-10,3,-10,5,-5]);line([-7,-5,7,-5,5,7,-5,7,-7,-5]);
      line([-7,9,7,9]);star(c,0,1,5.8,tint);
    }else if(type==='kite'){
      line([2,-11,9,-1,-1,8,-8,-4,2,-11,-1,8,-5,11]);
      line([-8,-4,9,-1],1);
    }else if(type==='play'){
      path(c,[-5,-8,8,0,-5,8],null,1,tint);
    }else if(type==='pause'){
      line([-3.8,-6,-3.8,6],3.1);line([3.8,-6,3.8,6],3.1);
    }else if(type==='close'){
      line([-6,-6,6,6]);line([6,-6,-6,6]);
    }else if(type==='prev')line([3,-6,-3,0,3,6],1.9);
    else line([-3,-6,3,0,-3,6],1.9);
    c.restore();
  }
  const active=a=>press?!press.dragged&&press.action===a&&(a!=='next'||press.y>636):hovering===a;
  function keycap(c,key,x,y,tint){
    box(c,x-9,y-9,18,18,4,null,tint,.9);
    label(c,key,x,y+.7,12.6,tint,600,'center');
  }
  const shortcut={index:'M',play:'R',light:'A',kite:'D',review1:'A',review2:'D',resume:'↵',chap0:'↵',chap4:'5',next:'↵',retell:'3'};
  function button(c,id,x,y,width,height,text,kind='gold',symbol=''){
    const solid=kind==='gold',selected=active(id);
    const fg=solid?nightInk:kind==='muted'?'#8697a1':cream;
    const fill=solid?selected?'#fff2c4':'#f1cb8d':selected?'#31556d':'#0d213691';
    const edge=solid?'#ffe9b6':kind==='muted'?'#617080':selected?leaf:'#c7b995b0';
    c.save();c.translate(0,press&&selected?1.5:0);
    box(c,x,y,width,height,6,fill,edge,solid?1.3:1.04);
    if(solid){
      path(c,[x+9,y+3,x+width-9,y+3],'#fff4cd9d',.87);
      path(c,[x+8,y+height-2.5,x+width-8,y+height-2.5],'#a46e4257',1);
    }
    const key=shortcuts&&(id==='close'&&s.panel==='book'?'B':shortcut[id]);
    const mid=x+width/2-(key?12:0),cy=y+height/2;
    if(symbol)icon(c,symbol,mid-text.length*7.9-4,cy,fg);
    label(c,text,mid+(symbol?13:0),cy+1,width<=132&&key?15:text.length>7?15.6:16.5,fg,600,'center');
    if(key)keycap(c,key,x+width-(width<120?16:21),cy,solid?blue:kind==='muted'?fg:leaf);
    c.restore();
  }
  function title(c,t){
    const show=ease(16.25,16.61,t);
    if(!show)return;
    c.save();c.globalAlpha=show;c.translate(0,11*(1-show));
    c.shadowColor='#081728';c.shadowBlur=13;c.shadowOffsetY=3;
    for(let i=0;i<5;i++)label(c,'星落观测站'[i],cx+(i-2)*56,235,49,cream,600,'center',printFont);
    c.shadowBlur=6;c.shadowOffsetY=1;
    c.globalAlpha=ease(16.38,16.63,t);
    label(c,'北  岬  中  学     ·     最  后  一  夜',cx,290,13.8,'#ecddc4',500,'center');
    c.globalAlpha=show;
    path(c,[123,170,184,170],leaf,.86);path(c,[221,170,282,170],leaf,.86);
    star(c,cx,170,10.5,leaf);oval(c,cx,170,15,15,null,'#efd29b96',.83);
    c.restore();
  }
  function filmControls(c){
    c.save();
    if(s.playing&&!press&&(!hovering||hovering==='pause'))c.globalAlpha=1-.43*ease(16.05,16.62,s.film);
    box(c,0,615,w,106,0,ramp(c,615,105,['#02081300','#03101c48','#030d1ab0']));
    c.shadowColor='#000d18';c.shadowBlur=5;c.shadowOffsetY=1;
    const fg=id=>active(id)?leaf:'#fff9e8';
    icon(c,'index',33,664,fg('index'));
    label(c,'目录',53,665,15,fg('index'),600);
    if(shortcuts)keycap(c,'M',100,664,fg('index'));
    icon(c,s.playing?'pause':'play',cx,664,fg('pause'));
    label(c,'读此章',356,665,15,fg('next'),600,'right');icon(c,'next',374,664,fg('next'));
    const y=railY,r=active('rail')?7:4.5;
    c.shadowBlur=0;path(c,[railX,y,w-railX,y],'#ffffff79',active('rail')?3.5:1.75);
    path(c,[railX,y,railAt(s.film),y],leaf,active('rail')?3.5:2.1);
    for(const t of cuts)oval(c,railAt(t),y,2.7,2.7,cream);
    oval(c,railAt(s.film),y,r,r,leaf,'#101c30ad',1.2);
    if(!s.playing||press?.dragged){
      const seconds=filmSeconds().padStart(5,'0');
      box(c,93,583,219,39,19.5,'#081726ad','#ffedc574');
      label(c,'0:'+seconds+'    '+names[current()]+'   ·   横拖回看',cx,603,14.25,cream,500,'center');
    }
    c.restore();
  }
  function cover(c){
    box(c,0,397,w,325,0,ramp(c,397,325,['#08111b00','#07141a30','#05111ddc']));
    if(saved){
      label(c,'第 '+nums[saved.chapter]+' 章    '+names[saved.chapter]+'    ·    第 '+(saved.page+1)+' 页',cx,492,16.5,cream,600,'center',printFont);
    }
    button(c,'resume',78,530,249,56,saved?'续读':'开始阅读','gold','book');
    button(c,'play',43,645,147,46,'重看序幕','shade','play');
    button(c,'index',215,645,147,46,'五章目录','shade','index');
  }
  function toolbar(c){
    for(const [id,title,x,key] of [['index','目录',45,'M'],['book','手札',137,'B']]){
      const fg=active(id)?leaf:cream;
      const left=x-(shortcuts?10:0);
      icon(c,id,left-15,674,fg);
      label(c,title,left+14,675,15.8,fg,600,'center');
      if(shortcuts)keycap(c,key,x+36,674,leaf);
      if(id==='book'&&s.chapter===1&&s.needle&&!lifting())oval(c,left-5,665,3.23,3.23,leaf);
    }
    if(deciding()){
      icon(c,'prev',291,674,cream);label(c,'上一页',311,675,15.8,cream,500);
    }else if(fitting()){
      label(c,seated()?'星盘亮起':'铜针入槽',288,675,16.5,leaf,600,'center');
    }else if(tracing()){
      button(c,'next',193,649,189,51,'跳至回信册  ›','shade');
    }else if(unfolding()){
      button(c,'next',193,649,189,51,'快进至花庭  ›','shade');
    }else if(shortcutHome()){
      button(c,'next',193,649,100,51,'下一页','shade');
      if(lifting())button(c,'chap4',300,649,98,51,'快进','shade');
      else button(c,'chap4',300,649,98,51,'返回校星');
    }else button(c,'next',193,649,189,51,primary()+'   ›',lifting()||travel?.poses&&arrival<.58?'shade':'gold');
  }
  function readingHUD(c){
    if(s.hide)return;
    const {chapter:n,page:p}=s;
    const two=deciding(),ending=n===4&&p,high=two||ending;
    const base=high?493:552;
    box(c,0,0,w,124,0,ramp(c,0,124,n===2?['#011123d8','#01112366','#01112300']:['#0111239e','#01112339','#01112300']));
    box(c,0,base-163,w,h-base+164,0,ramp(c,base-163,h-base+164,['#06152600','#0310206e','#031020cf','#061424ed','#071322']));
    c.save();c.shadowColor='#000f1c';c.shadowBlur=8;c.shadowOffsetY=2;
    label(c,roman[n],25,38,19.7,leaf,700);
    label(c,names[n],61,37.5,19,cream,600,'left',printFont);
    label(c,hours[n],143,39,12.9,'#fff6df',500);
    icon(c,'eye',365,38,active('text')?leaf:cream);
    if(shortcuts)keycap(c,'H',334,38,leaf);
    if(!p&&(n===1&&!s.needle||n===4&&!fitting())){
      const tx=n===1?159:cx,ty=n===1?264:344;
      const color=n===4&&s.missing?'#ffc089':leaf;
      const aimed=press?.action==='next'&&!press.dragged&&press.y<545;
      const radius=aimed?19:15+(reduced?0:3*sin(s.elapsed*3.1));
      oval(c,tx,ty,radius,radius,null,color,1.58);
      oval(c,tx,ty,3.4,3.4,cream);
      path(c,[tx+radius,ty,tx+43,ty-31,tx+53,ty-31],color,1.1);
      const text=n===1?'铜针':s.missing?'空针槽':'星盘';
      box(c,tx+51,ty-49,73,36,17,'#112538df','#f3d9a782');
      label(c,text,tx+87,ty-30,15,cream,600,'center');
    }
    if(flash>0){
      const x=n===1?159:cx,y=n===1?264:344;
      c.globalAlpha=flash;
      oval(c,x,y,17+(1-flash)*41,17+(1-flash)*41,null,leaf,1.9);
      for(let j=0;j<7;j++){
        const a=tau*j/7;
        star(c,x+cos(a)*(54-19*flash),y+sin(a)*(54-19*flash),6.2,cream);
      }
      c.globalAlpha=1;
    }
    c.translate(36*turn,0);
    c.globalAlpha=1-.26*abs(turn);
    if(fitting()&&!reduced)c.globalAlpha*=s.route?0:ease(.26,.363,pinTime);
    if(pickup<1)c.globalAlpha*=lifting()?1-ease(.39,.73,pickup):ease(.79,.98,pickup);
    if(ending&&!reduced)c.globalAlpha*=ease(1.32,1.76,arrival);
    if(sending)c.globalAlpha*=ease(s.route===1?.7:.45,1.13,arrival);
    if(travel?.poses)c.globalAlpha*=ease(.13,.5,arrival);
    const text=words();
    const meta=ending?routes[s.route]+'   ·   回信':s.missing?'空缺的星位':n===1&&s.returning?'回到日晷':'第 '+nums[n]+' 章   /   0'+(p+1);
    label(c,meta,29,base-37,14.6,leaf,600);
    if(p||n){
      const edge=high?33:22;
      path(c,[w-edge-94,base-37,w-edge-58,base-37],'#ecdbbb8d',.8);
      for(const i of [0,1])oval(c,w-edge-33+i*15,base-37,3.29,3.29,p===i?leaf:'#d3d9da78');
    }
    for(let i=0;i<2;i++){
      if(i&&ending&&!reduced)c.globalAlpha*=ease(1.72,tailAt,arrival);
      label(c,text[i],28,base+34*i,18.75,cream,600,'left',printFont);
    }
    c.restore();
    if(two&&choicesVisible()||ending){
      c.save();
      if(fitting()&&!reduced)c.globalAlpha=ease(.349,.473,pinTime);
      if(ending&&!reduced)c.globalAlpha=.58+.42*ease(1.52,tailAt,arrival);
      if(two)label(c,'或',cx,586,15.2,muted,500,'center');
      for(const [id,x,width,title,symbol] of two?signals:again){
        const selected=id==='light'&&s.route===1||id==='kite'&&s.route===2;
        button(c,id,x,558,width,55,ending&&shortcuts?'重选':title,selected?'gold':'shade',symbol);
      }
      c.restore();
    }
    path(c,[23,632,382,632],'#dfc99e6d',.91);
    toolbar(c);
  }


  // The five miniature landscapes double as the chapter lamps. They use the
  // same palette and silhouettes as their corresponding camera positions.
  function miniature(c,x,y,n,read){
    c.save();c.translate(x,y);
    const skies=[['#589fb9','#fde9c8'],['#ce9990','#ffd47d'],['#827796','#fe9875'],['#304782','#da8092'],['#071832','#5c608c']];
    box(c,0,0,115,66,4,ramp(c,0,66,skies[n]));c.clip();
    const p=(coords,fill)=>path(c,coords,null,.5,fill);
    const stroke=(coords,color=blue,size=1.1)=>path(c,coords,color,size);
    if(n===1){glint(c,79,22,25,'#fffada');oval(c,79,22,7,7,'#fff7cb');}
    if(n>2){
      for(let j=0;j<15;j++)star(c,3+((j*23+19)%108),3+((j*17+2)%39),j%3?1.2:2.73,cream);
    }
    p([0,31,9,25,15,28,39,12,54,23,63,21,79,35,102,19,115,26,115,66,0,66],'#39495f6e');
    for(let i=0;i<15;i++){
      const tx=(11*i+5)%115,base=i*7%10+39;
      p([tx-5,58,tx-1,base-3,tx-4,base+1,tx,base-14,tx+4,base+1,tx+1,base-3,tx+5,58],'#23495b');
    }
    box(c,0,53,115,16,0,'#1b3146');
    if(n===0){
      box(c,0,39,115,6,0,'#8e2e2a');box(c,0,24,115,3,0,'#aa442d');
      for(let j=0;j<7;j++){
        const a=j*18;
        stroke([a,39,a,25,a+18,39],'#b03a2d',2);
        if(j===1||j===5)box(c,a-3,43,6,26,0,'#692d2e');
      }
    }else if(n===1){
      p([43,61,51,43,65,43,74,61],blue);
      oval(c,58,41,31,7,'#193043','#ffe5ae',1.8);
      oval(c,58,40,22,4.6,null,'#c08c57',1);
      stroke([58,41,63,17],'#fff4c9',2);
      p([60,32,63,17,68,39],'#b27648');
    }else if(n===2){
      oval(c,56,35,21,22,'#1d535c',leaf,.8);
      stroke([56,12,56,32],leaf);stroke([56,14,66,21,69,34],leaf);
      box(c,26,33,61,29,0,blue);
      box(c,29,33,4,29,0,'#a35237');box(c,81,33,4,29,0,'#a35237');
      box(c,44,47,24,16,0,read?leaf:'#142133');
      star(c,56,38,5.6,leaf);
    }else if(n===3){
      stroke([52,61,55,35,33,27],'#1b2138',5);
      stroke([55,45,79,23],'#1b2138',3);
      for(let j=0;j<33;j++){
        const a=j*1.393,b=31*(j%4)/3;
        oval(c,55+cos(a)*b,26+sin(a)*b*.48,11,8,['#852766','#b64f87','#e584a4'][j%3]);
      }
    }else{
      oval(c,59,48,29,26,null,'#f9d695',1.5);
      oval(c,59,48,26,23,null,'#bad0c6',.81);
      oval(c,59,50,24,6,blue,'#f9d695',1.59);
      stroke([59,50,63,31],leaf,1.8);
      star(c,63,29,6,cream);
    }
    box(c,6,49,15,13,1,blue);
    p([3,50,13,42,24,50],blue);
    if(read)glint(c,13.5,55,15,'#ffb341cd');
    box(c,11,53,5,6,0,read?'#fff5b4':'#0a1c2a');
    c.restore();
  }
  function directory(c){
    box(c,0,0,w,h,0,ramp(c,0,h,['#102842fb','#0a1c31fa','#061424fe']));
    glint(c,26,50,234,'#a9805031','#c28a5400');
    label(c,'巡夜目录',24,44,30,cream,600,'left',printFont);
    label(c,'已读 '+names.filter((_,i)=>s.visited&(1<<i)).length+' / 5',168,48,14,leaf);
    icon(c,'close',363,42,cream);
    if(shortcuts)keycap(c,'M',333,42,leaf);
    label(c,'读过的地方，屋里会留一盏灯。',25,88,15.2,muted);
    for(let i=0;i<5;i++){
      const y=115+82*i,id='chap'+i,read=s.visited&(1<<i),mark=saved?.chapter===i;
      if(active(id)||mark)box(c,14,y+3,377,76,6,active(id)?'#34526c':'#f7cf8920',mark?'#edc68d78':null);
      miniature(c,21,y+8,i,read);
      label(c,roman[i],151,y+28,17,leaf,600);
      label(c,names[i],188,y+28,19.5,cream,600,'left',printFont);
      label(c,hours[i]+'   ·   '+(mark?'书签在第 '+(saved.page+1)+' 页':read?'已读':'未读'),152,y+56,13.9,mark?leaf:muted);
      if(mark)path(c,[305,y+3,325,y+3,325,y+25,315,y+19,305,y+25],null,1,leaf);
      if(shortcuts)keycap(c,String(i+1),336,y+40,read?leaf:muted);
      icon(c,'next',365,y+40,read?leaf:muted);
    }
    label(c,'校星后的回信',23,543,15.5,cream,600);
    label(c,((s.endings&1)+(s.endings>>1))+' / 2',379,543,15,leaf,600,'right');
    for(let i=0;i<2;i++){
      const received=s.endings&(i+1);
      button(c,'review'+(i+1),23+i*186,564,173,49,routes[i+1]+(received?' · 回看':' · 待收'),received?'shade':'muted',i?'kite':'lamp');
    }
    button(c,'play',23,645,109,51,'重看序幕','shade');
    button(c,saved?'resume':'chap0',143,645,239,51,saved?'续读 · '+names[saved.chapter]+' '+(saved.page+1):'从测风廊出发','gold','book');
  }
  function journal(c){
    const journalText=[
      ['阿澄，红廊起风的时候，','抬头看看那头铜鲸。','你父亲把西边的日晷','当作它的罗盘。'],
      s.needle?['这根针是你父亲磨的。','他把你的名字刻在了背面。','带它去屋顶的观星台，','替他画完最后几颗星。']:
        ['日晷上有一根可以取下的铜针。','针脚朝北，影子朝东。','看见影子最短的那一刻，','就把它放进兜里吧。'],
      ['父亲当年教我认路的时候说，','只要看得见山顶的一点光，','再浓的雾都可以穿过去。','今晚，由你来给他带路。'],
      ['旧校舍明天就要断电了。','我给你留了屋顶的钥匙。','花开花落都只是一眨眼，','到高处去，好好看看吧。'],
      s.needle?['让铜针落进星盘的凹槽。','第一颗星会找到下一颗。','把鲸鱼的尾巴接上，','你会收到他的回信。']:
        ['星盘空了一格。','把日晷上的铜针带回来。','要是忘了路，翻开目录，','第二章就是日晷。']
    ];
    box(c,0,0,w,h,0,'#071728ad');
    c.save();c.translate(cx,323);c.rotate(-.021);c.translate(-cx,-323);
    box(c,26,80,357,469,4,'#05122176');
    box(c,22,74,357,469,4,ramp(c,74,469,['#ead5aa','#fff3d4','#f2dcb2']));
    box(c,31,84,338,449,2,null,'#ad84599c');
    for(let j=0;j<8;j++)path(c,[46,204+j*35,354,204+j*35],'#8d775249',.78);
    path(c,[55,85,55,532],'#aa615958',.72);
    label(c,'守夜人手札',63,126,25,blue,700,'left',printFont);
    label(c,'N° 0'+(s.chapter+1),340,127,15,'#856344',600,'right');
    for(let j=0;j<4;j++)label(c,journalText[s.chapter][j],64,188+j*35,17.4,blue,600,'left',printFont);
    constellation(c,147,379,.56,1,'#47677a');
    oval(c,302,385,36,36,null,'#9b472bba',1.72);
    oval(c,302,385,31.7,31.7,null,'#9b472bba',.87);
    label(c,'北岬',302,377,18,'#98442f',700,'center',printFont);
    label(c,'观测站',302,399,13,'#98442f',600,'center',printFont);
    label(c,s.chapter===4&&s.needle&&(s.page||fitting()&&seated())?'铜针已嵌入':s.needle?'铜针已收好':'尚未取针',64,492,15.6,blue,600);
    label(c,s.route?'寄出  ·  '+routes[s.route]:'未寄出信号',338,492,15.6,blue,600,'right');
    c.restore();
    button(c,'close',84,589,237,53,'收起手札','gold','book');
  }
  function review(c){
    box(c,0,397,w,325,0,ramp(c,397,325,['#08111b00','#07141a83','#05111dfa']));
    label(c,'回 信     /     '+routes[s.review],cx,433,16,leaf,600,'center');
    for(let j=0;j<2;j++)label(c,replies[s.review][j],cx,491+j*34,19,cream,600,'center',printFont);
    button(c,'close',86,605,233,54,'返回目录','gold','index');
  }

  let stage,world,texture;
  function draw(c){
    stage??=makeStage3D();
    const renderer=stage.renderer(c,w,h);
    world??=campus();
    const archived=s.panel==='review',reading=archived||s.mode==='read';
    const ending=archived||reading&&s.chapter===4&&s.page===1;
    const rooftop=reading&&s.chapter===4&&!archived;
    const signalAge=archived?2.25:signalTime();
    const lesson=reading&&!archived&&(s.chapter===2||s.chapter===3);
    let shot=lesson?readingShot():null;
    const t=archived?17.1:shot?shot[0]:reading?
      (travel?mix(travel.from,travel.to,ease(0,travel.duration,arrival)):times[s.chapter][s.page]):s.film;
    const clock=s.mode==='film'&&!archived?t:reduced?t:s.elapsed+(archived?reviewAge:0);
    const choice=archived?s.review:reading&&(s.chapter>2||s.chapter===2&&s.page)?s.route:0;
    if(!archived&&reading&&s.chapter===1&&!s.page)shot=[t,.45,2.25,16.68,-78,-15.4,59,0];
    if(rooftop){
      const pan=ending?(reduced?1:ease(.08,1.58,arrival)):0;
      const focus=s.missing?(reduced?1:ease(0,.64,arrival)):0;
      shot=[t,mix(.427,-.24,pan),mix(21.41,21.82,pan),31.95,-8.22+pan*11.47,-12.1+pan*32.94,57-8*focus,0];
    }
    if(archived)shot=[t,-.24,21.82,31.95,3.25,20.84,57,0];
    shot??=shotAt(t);
    const show=!ending?0:reduced?1:archived?ease(0,.94,reviewAge):ease(.82,tailAt,arrival);
    const [sunX,sunY,markerX,markerY]=world.render(renderer,shot,clock,reading,ending,rooftop,choice,signalAge,show);
    c.save();c.drawImage(renderer.domElement,0,0,w,h);
    if(t>3.7&&t<8.23&&!rooftop){
      const energy=ease(3.7,5.34,t)*(1-ease(6.96,7.68,t));
      c.save();c.globalCompositeOperation='screen';c.globalAlpha=energy;
      glint(c,sunX,sunY,264,'#ffb76831');
      glint(c,sunX,sunY,83,'#ffeec044');
      for(const [k,r,alpha] of [[.66,11,.055],[1.28,19,.063],[1.42,7,.082],[2.013,23,.046]]){
        c.globalAlpha=alpha*energy*(1-ease(6.64,7.28,t));
        const x=mix(sunX,cx,k),y=mix(sunY,341,k);
        oval(c,x,y,r,r,k>1.3?'#7fcdb7':'#ffc056');
      }
      c.restore();
    }
    if(!texture){
      texture=document.createElement('canvas');texture.width=405;texture.height=720;
      const v=texture.getContext('2d'),rng=random(88893);
      const vignette=v.createRadialGradient(cx,319,105,cx,325,444);
      vignette.addColorStop(0,'#08132a00');vignette.addColorStop(.71,'#08122612');vignette.addColorStop(1,'#060b1e54');
      const data=v.createImageData(w,h);
      for(let j=0;j<data.data.length;j+=4){
        if(rng()<.62)continue;
        const r=rng();
        data.data[j]=data.data[j+1]=data.data[j+2]=r>.5?255:0;
        data.data[j+3]+=abs(.5-r)*14;
      }
      v.putImageData(data,0,0);
      v.fillStyle=vignette;v.fillRect(0,0,w,h);
    }
    c.drawImage(texture,0,0,w,h);
    if(fade>0){c.save();c.globalAlpha=.46*fade;box(c,0,0,w,h,0,'#09162d');c.restore();}
    if(ending){
      c.save();
      if(choice===1&&show>.3)glint(c,markerX,markerY,72,'#ffb039ad');
      c.shadowColor=choice===1?'#ffc162':'#9ce1ff';c.shadowBlur=11;
      const tint=choice===1?cream:'#b7f4ff';
      constellation(c,cx,skyY,skyScale,show,tint);
      if(choice===2&&show>.77){
        const link=ease(.77,1,show);
        glint(c,markerX,markerY,11+14*link,'#9de9ff82','#b6edff00');
        star(c,markerX,markerY,4.3+6.7*link,tint);
      }else if(choice===1&&show>.61){
        const send=ease(.61,1,show);
        c.globalAlpha=send;
        for(let i=0;i<6;i++){
          const f=(i+1)/7;
          star(c,mix(markerX,313,f)-sin(f*PI)*8,mix(markerY-13,229,f),i===2?4.7:2.23,tint);
        }
        star(c,313,229,8.4,tint);
      }
      c.restore();
    }
    if(s.panel==='index')directory(c);
    else if(s.panel==='book')journal(c);
    else if(archived)review(c);
    else if(s.mode==='read')readingHUD(c);
    else{
      title(c,s.film);
      if(s.mode==='film')filmControls(c);else cover(c);
    }
    if(s.notice&&!s.hide&&s.panel!=='book'){
      const y=s.panel==='index'?88:95,width=Math.min(357,Math.max(122,16*s.notice.length+35));
      c.globalAlpha=Math.min(1,toast*4);
      box(c,cx-width/2,y-19,width,38,18,'#081726ed','#ffdfab8c');
      label(c,s.notice,cx,y+1,14.5,cream,600,'center');
    }
    c.restore();
  }
  return {
    get w(){return w;},get h(){return h;},state:s,resize,draw,tick,down,move,up,blur,key,describe,replay,
    hover(p){hovering=p?hit(p):'';},
    dispose(){world?.dispose();stage?.dispose();}
  };
}
