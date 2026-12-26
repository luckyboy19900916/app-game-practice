// 巡音唱片。网格和详情共用一张封面，底栏独立于页面变换。选曲只更改记录，不播放音频。
function album(store,reduced=false){
  const {min,max,abs,round,floor,ceil,exp}=Math;
  const credits=[
    {5:'Miles Venn · Nora Elan'},{3:'Eli Fern · Jo Salina'},{1:'HALO PARK · Kite Garden'},
    {2:'Jo Salina · Eli Fern'},null,{3:'Kite Garden · Ren Ito'}
  ];
  const records=[
    ['Every Window Stays Awake','Miles Venn',2019,'#171a22','#a68f78',
      ['Lobby After Midnight','Staircase Echo','Eleven Floors','Frost on the Glass','Behind the Blinds','Every Window Stays Awake','Last One Home']],
    ['A Letter in Ochre','Eli Fern',2025,'#e7cc95','#924b2e',
      ['A Letter in Ochre','In the Margins','Dry Ink','August Will Wait','Rosin','My Only Stamp','Turn the Paper Over','Postmarked June']],
    ['Kinetic • Flash Index','HALO PARK',2025,'#1222ed','#25dbfc',
      ['One Half of the Sky','Blue Kilometres','Plasma Lines','Inverse Sun','Signal to Shore','Kinetic','Pocket Lightning']],
    ['The Long Way Through June','Jo Salina',2024,'#598396','#b37338',
      ['Westbound Echo','Clay on My Shoes','Blue Wash','The Long Way Through June','An Inch of Daylight','Six Strings at Sundown']],
    ['A Borrowed Halo - Single','Nora Elan',2025,'#242427','#eaeaec',['A Borrowed Halo']],
    ['Golden Iris','Kite Garden',2024,'#631b1a','#efab12',
      ['Under Velvet','Golden Iris','In a Different Vase','Pollens','Paper Bees','September Rain','In Bloom Again']],
    ['Rowing Between Pines','Ren Ito',2022,'#042d2a','#70e2ae',
      ['From the Landing','A Soft Current','A Pair of Oars','One Small Wake','Through the Pines','Cold Water at Dawn']],
    ['The Last Descent','Red Cadence',2023,'#d82d19','#ebc086',
      ['Freewheel','Cadence 88','The Last Descent','Tailwind','Hot Asphalt','Keep to the Line']],
    ['Folded Sky','Nora Elan',2021,'#eee0c7','#234990',
      ['Four Folds','Little Blue Wings','Air Mail','Cut in Two','White Thread','A Smaller Sky']],
    ['Rain at the Crossing','HALO PARK',2024,'#2f1e4e','#fa8aa4',
      ['After the Downpour','Neon on My Coat','Rain at the Crossing','North Exit','Night Transfer','Borrow an Umbrella']],
    ['Peel Slowly','Eli Fern',2022,'#cc4915','#ffbd5a',
      ['Sun in Sections','On the Kitchen Table','A Bitter Peel','Loose Ends','Orange Still Life','The Last Slice']],
    ['A Light Below the Pass','Miles Venn',2026,'#0f2335','#adc7de',
      ['Distant Snow','Timberline','A Light Below the Pass','Winter Flora','In the Blue Hours','North Window','Over the Ridge']]
  ].map(([title,artist,year,low,high,names],id)=>{
    let length=0;
    const songs=names.map((name,i)=>{
      const seconds=141+((id*83+i*67+i*i*11+45)%131),credit=credits[id]?.[i];
      const y=length,height=credit?54:46;
      length+=height+10;
      return {name,credit,y,height,time:floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')};
    });
    return {title,artist,year,low,high,id,songs,length};
  });
  const tabs=['推荐','收藏','队列','最近','搜索'],sorts=['推荐顺序','最新发行','按名称'];
  const s={mode:'grid',tab:0,order:0,menu:false,query:'',items:[],focus:0,album:-1,source:null,
    open:0,dx:0,dy:0,scale:1,scroll:0,offsets:records.map(()=>0),
    current:2,track:0,favorites:[],bookmarks:records.map(()=>[]),matches:[],queue:[],recent:[]};
  const pageOffsets=tabs.map(()=>0),focusByTab=tabs.map(()=>0);
  let w,h,pad,gap,cell,row,top,hero,heroTop,actionY,listY,dock,nav,miniH,navH,
    clock=0,pressed,anim,pending,pressure=0,velocity=0,scrollHint=0,tabX=0,showFocus=false,input,canvas;
  const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a),0,1);return u*u*(3-2*u);};
  const startY=()=>top+(s.tab===4?51:0);
  const card=i=>({x:pad+(i%2)*(cell+gap),y:startY()+floor(i/2)*row-s.scroll,size:cell});
  const thumb=()=>({x:26,y:dock+miniH/2-16,size:32});
  const origin=()=>s.source.mini?thumb():card(s.source.slot);
  const maxScroll=()=>max(0,startY()+ceil(s.items.length/2)*row+8-dock);
  const maxDetail=id=>max(0,listY+records[id].length+8-dock);
  function resize(width){
    const small=width<660;
    if(w===(small?390:393))return;
    if(pressed)blur();
    const oldRow=row;
    w=small?390:393;h=small?820:853;pad=14;gap=11;
    cell=(w-2*pad-gap)/2;row=cell+(small?45:48);top=small?88:110;
    hero=round(w*.625);heroTop=small?76:95;
    actionY=heroTop+hero+(small?19:22);listY=actionY+(small?74:80);
    dock=h-(small?126:123);miniH=small?46:43;nav=dock+miniH+7;navH=small?57:55;
    // 以网格里的行和行内偏移为锚，不把窄屏展开重放到第一页。
    if(oldRow){
      for(let i=0;i<tabs.length;i++)pageOffsets[i]*=row/oldRow;
      s.scroll=clamp(s.scroll*row/oldRow,0,maxScroll());
      for(const r of records)s.offsets[r.id]=min(maxDetail(r.id),s.offsets[r.id]);
    }
  }
  function refresh(){
    let ids;
    s.matches=[];
    if(s.tab===1){
      ids=s.favorites.concat(records.filter(r=>s.bookmarks[r.id].length&&!s.favorites.includes(r.id)).map(r=>r.id));
    }
    else if(s.tab===2)ids=s.queue;
    else if(s.tab===3)ids=s.recent;
    else{
      const q=s.query.trim().toLowerCase();
      ids=records.filter(r=>{
        if(s.tab!==4||!q||[r.title,r.artist,r.year].some(value=>String(value).toLowerCase().includes(q)))return true;
        const index=r.songs.findIndex(song=>song.name.toLowerCase().includes(q));
        if(index<0)return false;
        s.matches[r.id]=index;
        return true;
      }).map(r=>r.id);
      if(s.order===1)ids.sort((a,b)=>records[b].year-records[a].year);
      if(s.order===2)ids.sort((a,b)=>records[a].title.localeCompare(records[b].title));
    }
    // 打开期间来源列表保持不变，取消收藏也要先落回原槽位。
    s.items=ids.slice();
    if(!s.items.includes(s.focus))s.focus=s.items[0]??-1;
    s.scroll=clamp(s.scroll,0,maxScroll());
  }
  function search(query){
    s.query=query.slice(0,40);s.scroll=0;
    if(input)input.value=s.query;
    refresh();
  }
  function selectTab(tab){
    pageOffsets[s.tab]=s.scroll;focusByTab[s.tab]=s.focus;
    const same=s.tab===tab;
    s.tab=tab;s.scroll=same?0:pageOffsets[tab];s.focus=focusByTab[tab];
    s.menu=false;velocity=0;showFocus=false;
    if(reduced)tabX=tab;
    refresh();
  }
  function selectTrack(id,i){
    s.current=id;s.track=i;
  }
  function stepTrack(delta){
    const id=s.current,count=records[id].songs.length,n=s.track+delta;
    const q=s.queue.indexOf(id);
    if(q>=0&&(n<0||n>=count)){
      const next=s.queue[(q+delta+s.queue.length)%s.queue.length];
      selectTrack(next,n<0?records[next].songs.length-1:0);
    }else selectTrack(id,(n+count)%count);
  }
  function finish(target){
    anim=null;
    s.open=target;s.dx=s.dy=pressure=0;s.scale=1;
    if(target){
      s.mode='detail';
      if(s.tab!==3)s.recent=[s.album,...s.recent.filter(id=>id!==s.album)];
    }else{
      s.mode='grid';s.album=-1;s.source=null;refresh();
      const next=pending;
      pending=null;
      if(next)activate(next);
    }
  }
  function settle(target,side=false,speed=0){
    velocity=0;
    if(target)pending=null;
    s.mode=target?'opening':'closing';scrollHint=0;
    if(reduced||(s.open===target&&!s.dx&&!s.dy)){finish(target);return;}
    const travel=abs(side?s.dx:s.dy);
    const duration=target?(s.open===1 ? .265 : .36):.325+min(.064,travel/3200)-min(.026,max(0,speed)/44000);
    anim={to:target,time:0,duration,open:s.open,dx:s.dx,dy:s.dy,scale:s.scale,face:faceRect()};
  }
  function open(id,mini){
    if(s.album!==-1){
      if(s.album===id)settle(1);
      else{pending=mini?'current':'card:'+id;settle(0);}
      return;
    }
    const slot=s.items.indexOf(id);
    if(slot<0&&!mini)return;
    if(!mini)s.focus=id;
    s.album=id;s.source={slot,mini};s.menu=false;
    pressure=!mini&&!reduced&&!showFocus?1:0;
    const match=records[id].songs[s.matches[id]];
    if(match){
      const y=listY+match.y-s.offsets[id];
      if(y<heroTop||y+match.height>dock-6)s.offsets[id]=clamp(listY+match.y+match.height+15-dock,0,maxDetail(id));
    }
    input?.blur();
    settle(1);
  }
  function activate(action){
    if(!action)return;
    const [kind,value]=action.split(':'),id=Number(value);
    if(kind==='tab'){
      if(s.album!==-1){
        pending=id===s.tab?null:action;
        settle(0);
      }else selectTab(id);
    }else if(kind==='card')open(id,false);
    else if(kind==='current'){
      if(s.album===s.current&&s.mode!=='closing')settle(0);
      else open(s.current,true);
    }else if(kind==='back'){pending=null;settle(0);}
    else if(kind==='reopen')settle(1);
    else if(kind==='menu')s.menu=!s.menu;
    else if(kind==='order'){s.menu=false;s.order=id;s.scroll=0;refresh();}
    else if(kind==='search'){input?.focus({preventScroll:true});}
    else if(kind==='clear')search('');
    else if(kind==='prev'||kind==='next')stepTrack(kind==='next'?1:-1);
    else if(kind==='track')selectTrack(s.album,id);
    else if(kind==='bookmark'){
      const list=s.bookmarks[s.current],index=list.indexOf(s.track);
      if(index<0)list.push(s.track);else list.splice(index,1);
      if(s.album===-1)refresh();
    }else if(kind==='heart'||kind==='queue'){
      const list=kind==='heart'?s.favorites:s.queue,index=list.indexOf(id);
      if(index<0)list.push(id);else list.splice(index,1);
      if(s.album===-1)refresh();
    }
  }
  function gridHit(x,y){
    if(s.menu){
      const i=floor((y-top+3)/47);
      return x>=pad&&x<=pad+190&&i>=0&&i<sorts.length?'order:'+i:'menu';
    }
    if(s.tab===0&&y>=top-61&&y<top-4&&x<185)return 'menu';
    if(s.tab===4&&y>=top-8&&y<top+44)return x>w-58&&s.query?'clear':'search';
    if(y<startY()-4)return '';
    const col=x<w/2?0:1,slot=floor((y-startY()+4+s.scroll)/row)*2+col;
    const r=card(slot);
    return slot>=0&&slot<s.items.length&&x>=r.x-4&&x<=r.x+cell+4&&y<r.y+row-5?'card:'+s.items[slot]:'';
  }
  const navWidth=()=>w-112;
  function hit({x,y}){
    if(y>=nav-3&&y<=nav+navH+3){
      if(x>=w-78&&x<=w-13)return 'tab:4';
      if(x>=14&&x<=24+navWidth())return 'tab:'+clamp(floor((x-19)*4/navWidth()),0,3);
      return '';
    }
    if(y>=dock-3&&y<nav-3&&x>=14&&x<=w-14)
      return x<w-182?'current':x<w-128?'prev':x<w-76?'bookmark':'next';
    if(y>=dock-3)return '';
    if(s.album===-1)return gridHit(x,y);
    if(s.mode==='closing'||s.open<.72){
      const b=panel(),under=gridHit(x,y);
      const outside=x<b.x||x>b.x+b.w||y<b.y||y>b.y+b.h;
      if(under.startsWith('card:')&&(outside||s.mode==='closing'&&s.open<.46))return under;
      if(s.mode==='closing')return 'reopen';
    }
    if(y<heroTop&&x<73)return 'back';
    const local=y+s.offsets[s.album];
    if(y>=heroTop-5&&local>=actionY&&local<=actionY+47){
      if(x>=43&&x<=w/2-7)return 'heart:'+s.album;
      if(x>=w/2+7&&x<=w-43)return 'queue:'+s.album;
    }
    const i=records[s.album].songs.findIndex(song=>local>=listY+song.y&&local<=listY+song.y+song.height);
    if(y>=heroTop-5&&x>=16&&x<=w-16&&i>=0)return 'track:'+i;
    return '';
  }

  function down(p){
    if(pressed)return false;
    const action=hit(p),onPage=p.y<dock-3;
    showFocus=false;velocity=0;
    pressed={id:p.id,action,onPage,x:p.x,y:p.y,lastX:p.x,lastY:p.y,at:clock,vx:0,vy:0,
      dx:s.dx,dy:s.dy,scale:s.scale,offset:s.album<0?s.scroll:s.offsets[s.album],axis:''};
    return true;
  }
  // 先原速跟手，临近边缘再压缩余量。提交阈值仍用手指实际行程。
  function resist(value,lo,hi){
    const limit=value<0?-lo:hi;
    if(limit<=0)return clamp(value,lo,hi);
    const soft=limit*.38,extra=abs(value)-(limit-soft);
    return extra<=0?value:Math.sign(value)*(limit-soft/(1+extra/soft));
  }
  function move(p){
    const a=pressed;
    if(!a||p.id!==a.id)return false;
    const x=p.x-a.x,y=p.y-a.y;
    if(!a.axis&&max(abs(x),abs(y))<5)return false;
    if(!a.axis)a.axis=abs(x)>abs(y)*1.12?'x':'y';
    a.sampleX=p.x;a.sampleY=p.y;
    if(!a.onPage||s.menu)return true;
    const dt=clock-a.at;
    if(dt>0){
      if(dt>.085)a.vx=a.vy=0;
      a.vx=mix(a.vx,(p.x-a.lastX)/dt,.62);
      a.vy=mix(a.vy,(p.y-a.lastY)/dt,.62);
      a.at=clock;a.lastX=p.x;a.lastY=p.y;
    }
    if(s.album<0){
      if(a.axis==='y')scrollHint=.64;
      if(a.axis==='y')s.scroll=clamp(a.offset-y,0,maxScroll());
      return true;
    }
    // 同一次下拉先消耗曲目列表的滚动量。超出的部分才交给页面，以触点为缩放中心。
    const side=a.axis==='x';
    if(!side)s.offsets[s.album]=clamp(a.offset-y,0,maxDetail(s.album));
    const pull=side?x:max(0,y-a.offset);
    scrollHint=!side&&!pull ? .64 : 0;
    if(pull||s.mode==='drag'){
      anim=null;pending=null;s.mode='drag';
      const scale=reduced?1:clamp(a.scale-abs(pull)*(side ? .001 : .00072),.75,1);
      const k=1-scale/a.scale;
      s.scale=scale;
      const face=rawFace();
      const left=face.x*scale,right=(face.x+face.size)*scale,bottom=(face.y+face.size)*scale;
      // 外框最多越出一个圆角，曲目时长和封面都留在视口内。
      const safe=max(8,(w-hero)*s.open*scale/2-22);
      s.dx=resist(a.dx+(side||pull?x:0)+(a.x-a.dx)*k,safe-left,w-safe-right);
      s.dy=resist(a.dy+(side?y:pull)+(a.y+(side?0:a.offset)-a.dy)*k,
        -max(0,face.y*scale-8),clamp(dock-8-bottom,0,h*.205));
      a.travel=side?x+a.dx:pull+a.dy;
    }
    return true;
  }
  function up(p,cancelled=false){
    const a=pressed;
    if(!a||a.id!==p.id)return false;
    if(!cancelled&&p.x!=null&&p.y!=null&&(p.x!==a.sampleX||p.y!==a.sampleY))move(p);
    pressed=null;
    const recent=clock-a.at<.085;
    if(s.mode==='drag'){
      const side=a.axis==='x',speed=side?a.vx*Math.sign(a.travel):a.vy;
      const distance=abs(a.travel);
      const commit=distance>(side?w*.34:h*.19)||recent&&speed>640&&distance>34;
      settle(cancelled||!commit||recent&&speed< -340?1:0,side,recent?speed:0);
    }else if(!cancelled&&!a.axis)activate(a.action);
    else if(!cancelled&&recent&&a.axis==='y'&&a.onPage&&!reduced&&!anim){
      velocity=clamp(-a.vy,-2200,2200);
    }
    return true;
  }
  function blur(){
    if(pressed)up({id:pressed.id},true);
    velocity=0;
  }
  function scrollBy(delta){
    const id=s.album;
    if(id===-1)s.scroll=clamp(s.scroll+delta,0,maxScroll());
    else s.offsets[id]=clamp(s.offsets[id]+delta,0,maxDetail(id));
    scrollHint=.62;
  }
  function key(k,repeat=false,e){
    if(e?.metaKey||e?.ctrlKey||e?.altKey)return false;
    if(pressed&&k!=='Escape')return false;
    if(repeat&&!k.startsWith('Arrow')&&k!=='Backspace')return false;
    velocity=0;
    if(k==='Escape'){
      if(pressed){blur();return true;}
      if(s.album!==-1)activate('back');
      else if(s.menu)s.menu=false;
      else if(s.tab!==0)selectTab(0);
      else return false;
    }else if(k.toLowerCase()==='m'&&(s.album!==-1||s.tab!==4))activate('bookmark');
    else if(s.album!==-1){
      if(k==='Backspace')activate('back');
      else if(k==='Enter'&&s.mode==='closing')settle(1);
      else if(k==='ArrowDown'||k==='ArrowUp')scrollBy(k==='ArrowDown'?56:-56);
      else if(k==='ArrowLeft'||k==='ArrowRight')stepTrack(k==='ArrowRight'?1:-1);
      else if(k.toLowerCase()==='f')activate('heart:'+s.album);
      else if(k.toLowerCase()==='q')activate('queue:'+s.album);
      else if(/^[1-9]$/.test(k)&&+k<=records[s.album].songs.length)activate('track:'+(+k-1));
      else return false;
    }else if(s.tab===4&&(k==='Backspace'||k.length===1)){
      search(k==='Backspace'?s.query.slice(0,-1):s.query+k);
    }else if(k==='/')selectTab(4);
    else if(/^[1-9]$/.test(k)&&+k<=s.items.length){
      s.focus=s.items[+k-1];reveal();open(s.focus,false);
    }else if(k==='Enter'&&s.focus>=0)open(s.focus,false);
    else if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(k)&&s.items.length){
      const step={ArrowLeft:-1,ArrowRight:1,ArrowDown:2,ArrowUp:-2}[k];
      s.focus=s.items[clamp(s.items.indexOf(s.focus)+step,0,s.items.length-1)];
      showFocus=true;reveal();
    }else return false;
    return true;
  }
  function reveal(){
    const at=card(s.items.indexOf(s.focus));
    if(at.y<startY())scrollBy(at.y-startY());
    else if(at.y+row>dock)scrollBy(at.y+row-dock);
  }
  function attach(el,paint){
    canvas=el;
    input=document.createElement('input');input.hidden=true;
    input.setAttribute('aria-label','查找专辑、艺人或曲目');
    input.type='text';input.autocomplete='off';input.autocapitalize='none';input.maxLength=40;
    input.style.cssText='position:absolute;left:14%;width:70%;padding:0;border:0;outline:none;background:transparent;color:#fff;font:500 16px system-ui;';
    input.placeholder='专辑、艺人或曲目';
    input.addEventListener('input',()=>{search(input.value);paint();});
    input.addEventListener('keydown',e=>{
      if(!e.isComposing&&(e.key==='Escape'||e.key==='Enter')){
        e.preventDefault();canvas.focus({preventScroll:true});key(e.key);paint();
      }
    });
    const wheel=e=>{
      if(pressed||anim||s.menu)return;
      if(s.album<0&&!maxScroll()||s.album>=0&&!maxDetail(s.album))return;
      e.preventDefault();
      velocity=0;scrollBy(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?h:1)*h/el.clientHeight);
      paint();
    };
    el.addEventListener('wheel',wheel,{passive:false});
    el.parentElement.append(input);
    return ()=>{el.removeEventListener('wheel',wheel);input.remove();input=canvas=null;};
  }
  function tick(dt){
    clock+=dt;
    let dirty=false;
    if(anim&&!pressed?.onPage){
      const a=anim,t=min(1,(a.time+=dt)/a.duration);
      pressure=max(0,pressure-dt/.115);
      const left=a.to?(1-t)**4*(1+2.35*t):(1-t)**2.45*(1+1.84*t);
      s.open=mix(a.to,a.open,left);
      if(a.to){
        s.dx=a.dx*left;s.dy=a.dy*left;s.scale=mix(1,a.scale,left);
      }else{
        // 自实际放手框直接回到来源框。单独解算面板变换，不在手势位移上叠加展开弧线。
        const from=a.face,to=origin(),base=rawFace();
        s.scale=mix(to.size,from.size,left)/base.size;
        s.dx=mix(to.x,from.x,left)-base.x*s.scale;
        s.dy=mix(to.y,from.y,left)-base.y*s.scale;
      }
      if(t>=1)finish(a.to);
      dirty=true;
    }
    if(abs(velocity)>8){
      const decay=exp(-7.3*dt),y=s.album<0?s.scroll:s.offsets[s.album];
      scrollBy(velocity*(1-decay)/7.3);velocity*=decay;
      if(y===(s.album<0?s.scroll:s.offsets[s.album]))velocity=0;
      dirty=true;
    }
    if(scrollHint>0){scrollHint=max(0,scrollHint-dt);dirty=true;}
    if(tabX!==s.tab){
      tabX=mix(s.tab,tabX,exp(-19*dt));
      if(abs(tabX-s.tab)<.002)tabX=s.tab;
      dirty=true;
    }
    return dirty;
  }
  function describe(){
    const current=records[s.current];
    const page=s.album<0?tabs[s.tab]+'，'+s.items.length+' 张唱片':
      records[s.album].title+'，'+records[s.album].songs.length+' 首，'+
      ({opening:'展开',detail:'详情',closing:'收起',drag:'拖动中'})[s.mode];
    return page+'。已选 '+current.songs[s.track].name+'，'+current.artist+
      '。收藏 '+s.favorites.length+' 张，队列 '+s.queue.length+' 张。'+(s.bookmarks[s.current].includes(s.track)?'当前曲目已标记。':'');
  }

  // 时间按本地参考的可见变化对齐，点击、拖拽与接手共用上面的事件。
  function replay(frame){
    const starts=[34,160,333,469,589,703],ends=[98,219,399,528,647,755];
    const i=starts.findIndex(f=>f===frame||f===frame+4);
    if(i!==-1){
      const r=card(i),p={id:1,x:r.x+cell/2,y:r.y+cell*.52};
      if(frame===starts[i])up(p);else down(p);
    }
    for(const end of ends){
      const t=(frame-end+8)/8;
      if(t<0||t>1)continue;
      const p={id:1,x:w*.5,y:heroTop+hero*.48+146*t*t};
      if(!t)down(p);
      else{move(p);if(t===1)up(p);}
    }
    return frame>=799;
  }


  const paper='#f8f9fd',blue='#a2c2ff',type='"Helvetica Neue", "PingFang SC", Arial, sans-serif';
  function text(c,value,x,y,size,color=paper,weight=500,align='left',width=Infinity,family=type){
    c.fillStyle=color;c.font=weight+' '+size+'px '+family;
    c.textAlign=align;c.textBaseline='middle';
    if(width!==Infinity&&c.measureText(value).width>width){
      let end=value.length;
      while(end>1&&c.measureText(value.slice(0,end)+'…').width>width)end--;
      value=value.slice(0,end)+'…';
    }
    c.fillText(value,x,y);
  }
  function layer(c,width,height){
    if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(width,height);
    if(typeof document!=='undefined')return Object.assign(document.createElement('canvas'),{width,height});
    return new c.canvas.constructor(width,height);
  }
  const jackets=[];
  function jacket(c,id){
    const sheet=globalThis.albumArt?.[floor(id/6)];
    const sw=sheet?.naturalWidth??sheet?.width,sh=sheet?.naturalHeight??sheet?.height;
    // Chrome 读到图片头部时已有 naturalWidth，此时 drawImage 仍可能没有像素。
    // 直到完整载入才按图像对象缓存，decode 后的重绘会替换临时用的纸套。
    const source=sw&&sh&&sheet.complete!==false?sheet:null;
    if(jackets[id]?.source===source)return jackets[id];
    const face=layer(c,480,480),b=face.getContext('2d'),r=records[id];
    if(source){
      const size=min(sw/3,sh/2)*.96;
      b.drawImage(source,(id%3+.5)*sw/3-size/2,(floor(id/3)%2+.5)*sh/2-size/2,size,size,0,0,480,480);
    }else{
      // 解码前用同一组主色和纸套字样，图片到达后按来源重建缓存。
      b.fillStyle=ramp(b,0,480,[r.low,r.high,r.low]);b.fillRect(0,0,480,480);
      b.save();b.translate(240,240);b.rotate(-.8+id*.43);
      for(let j=0;j<20;j++)oval(b,0,0,46+j*9,155-j*4,null,j%2?'#ffffff66':'#00000066',4);
      b.restore();
    }
    b.lineCap='round';b.lineJoin='round';
    const imprint=(v,x,y,sz,color='#fff',weight=700,align='center',family=type)=>{
      text(b,v,x,y,sz,color,weight,align,Infinity,family);
    };
    if(id===0){
      b.fillStyle='#0a0a0966';b.fillRect(0,0,480,480);
      // 投影到楼面上的横向百叶窗，左右两翼在同一条棱上相接。
      for(let j=0;j<39;j++)for(let k=0;k<37;k++){
        const right=k>=25;
        const x=right?295+(k-25)*10.7+j*.45:75+k*8.8-j*.65;
        const y=right?104+(k-25)*6.7+j*(9.25-(k-25)*.21):
          192-k*3.55+j*(6.55+k*.109);
        const light=.34+.41*(.5+.5*Math.sin(k*43+j*13.6))+.13*Math.sin(.28*j+.21*k);
        b.fillStyle='rgba(232,222,204,'+light*(right ? .33 : .92)+')';
        b.fillRect(x,y,right?7.5:6.7,right?3:2.9);
      }
      b.save();b.translate(240,43);b.scale(1.14,.79);
      imprint('MILES VENN',0,0,25,'#f1f0eb',900);b.restore();
      box(b,18,439,52,24,1,'#e1e1dc');
      imprint('MV  019',44,451,11,'#18191b',900);
    }else if(id===1){
      b.globalCompositeOperation='screen';
      b.fillStyle='#f8dfab54';b.fillRect(0,0,480,480);b.globalCompositeOperation='source-over';
      b.fillStyle='#fff0c490';b.fillRect(0,0,35,480);
      b.save();b.translate(17,240);b.rotate(-Math.PI/2);
      imprint('ELI FERN     /     A  L E T T E R  I N  O C H R E',0,0,17,'#24190f',800);
      b.restore();
      box(b,405,432,58,31,2,'#171611');
      imprint('SIDE  A',434,441,11);imprint('E • F   2 5',434,455,9);
    }else if(id===2){
      b.globalCompositeOperation='screen';
      b.fillStyle=ramp(b,0,480,['#2200ffbe','#1b31f358','#70fdffff']);b.fillRect(0,0,480,480);
      const flash=b.createRadialGradient(307,151,12,307,151,210);
      flash.addColorStop(0,'#fffffffb');flash.addColorStop(.33,'#87d8ff75');flash.addColorStop(1,'#5589ff00');
      b.fillStyle=flash;b.fillRect(0,0,480,480);
      // 在原有光源上延长两条光迹，留出上方唱片字标。
      b.shadowColor='#eefaff';b.shadowBlur=15;
      path(b,[27,99,311,145,472,246,308,169],null,0,'#dcfcffe9');
      path(b,[436,16,312,166,19,404,279,147],null,0,'#ffffffde');
      b.shadowBlur=0;
      b.globalCompositeOperation='source-over';
      b.save();b.translate(240,48);b.scale(1.29,.94);
      imprint('KINETIC',0,0,67,'#fff',900,'center','"Arial Black", Arial, sans-serif');b.restore();
      imprint('HALO  PARK   /   03',449,446,15,'#fcffff',800,'right');
      path(b,[24,441,24,456,78,456],'#ffffffbe',3);
    }else if(id===3){
      b.globalCompositeOperation='screen';b.fillStyle=ramp(b,0,480,['#4a91d1a0','#9fc5ff2e','#0f260c14']);
      b.fillRect(0,0,480,480);b.globalCompositeOperation='source-over';
      imprint('THE LONG WAY',23,86,10,'#fffceba0',600,'left');
      imprint('THROUGH JUNE',397,140,10,'#fffceba0',600);
      imprint('J O   S A L I N A',449,450,12,'#fffcebbe',500,'right');
    }else if(id===4){
      imprint('N O R A  /  E L A N',451,450,11,'#f2f2f2bc',500,'right');
    }else if(id===5){
      b.globalCompositeOperation='screen';b.fillStyle='#832c194a';b.fillRect(0,0,480,480);b.globalCompositeOperation='source-over';
      imprint('GOLDEN',218,49,42,'#eed0a6dd',400,'center',printFont);
      b.save();b.translate(208,93);b.transform(1,0,-.18,1,0,0);
      imprint('I R I S',0,0,39,'#edd5b3e8',400,'center',printFont);b.restore();
      imprint('K I T E   G A R D E N',243,452,11,'#f7e4cbb6',500);
    }else{
      const ink=id===8?'#183969':'#fffcf0';
      imprint(r.artist.toUpperCase(),30,42,14,ink,800,'left');
      imprint(r.title,452,439,24,ink,500,'right',printFont);
    }
    // 缩到低频色块后再扩散，整张背板只需在封面变化时生成一次。
    const stamp=layer(c,108,108),out=stamp.getContext('2d');
    out.imageSmoothingQuality='high';
    out.drawImage(face,0,0,108,108);
    const wash=layer(c,160,160),ctx=wash.getContext('2d');
    ctx.filter='blur(1.08px)';
    ctx.drawImage(stamp,-1,-1,162,162);
    return jackets[id]={source,face,wash};
  }
  function cover(c,id,x,y,size,radius=11){
    c.save();box(c,x,y,size,size,radius);c.clip();
    c.drawImage(jacket(c,id).face,x,y,size,size);
    c.restore();
  }
  function icon(c,id,x,y,color,size=1,filled=false){
    c.save();c.translate(x,y);c.scale(size,size);
    c.strokeStyle=c.fillStyle=color;c.lineWidth=2;
    if(id==='home'){
      path(c,[-11,-2,0,-11,11,-2],color,2.4);
      path(c,[-8,-2,0,-8,8,-2,8,9,-8,9],null,1,color);
      path(c,[2,-3,2,4],'#171927a8',1.8);
      oval(c,.4,4,2.7,2.1,'#171927a8');
    }else if(id==='bookmark'){
      path(c,[-6.5,9,-6.5,-9,6.5,-9,6.5,9,0,4,-6.5,9],color,2,filled?color:null);
    }else if(id==='heart'){
      c.beginPath();c.moveTo(0,9);
      c.bezierCurveTo(-3,6,-10,2,-10,-3.5);
      c.bezierCurveTo(-10,-9,-3,-11,0,-6);
      c.bezierCurveTo(3,-11,10,-9,10,-3.5);
      c.bezierCurveTo(10,2,3,6,0,9);c.closePath();
      if(filled)c.fill();else c.stroke();
    }else if(id==='queue'||id==='add'){
      for(const y of [-7,-1,5])path(c,[-10,y,y===5?-4:1,y],color,2.2);
      if(id==='queue'){
        path(c,[6,6,6,-7,11,-8],color,2);
        oval(c,3.8,6,3.9,3.1,color);
      }else{
        path(c,[4,4,12,4],color,2.2);path(c,[8,0,8,8],color,2.2);
      }
    }else if(id==='check')path(c,[-8,0,-2,6,8,-6],color,2.6);
    else if(id==='recent'){
      c.beginPath();c.arc(0,0,9.3,-2.62,2.95);c.stroke();
      path(c,[-10,-9,-10,-4,-5,-4],color,2.1);
      path(c,[0,-5,0,.2,4,3],color,2.1);
    }else if(id==='search'){
      oval(c,-1.7,-1.7,7.6,7.6,null,color,2.1);
      path(c,[4,4,10,10],color,2.4);
    }else if(id==='prev'||id==='next'){
      if(id==='prev')c.scale(-1,1);
      for(const tx of [-11,0]){
        path(c,[tx,-7.2,tx+10.3,0,tx,7.2],color,1.8,color);
      }
    }else if(id==='down'||id==='up'){
      if(id==='up')c.scale(1,-1);
      path(c,[-9,-4,0,4.7,9,-4],color,2.2);
    }else if(id==='cross'){
      path(c,[-5,-5,5,5],color,1.8);path(c,[-5,5,5,-5],color,1.8);
    }
    c.restore();
  }


  const isDown=name=>pressed&&!pressed.axis&&pressed.action===name;
  function scrollbar(c,y,height,offset,limit){
    if(!limit||!scrollHint)return;
    const size=max(32,height*height/(height+limit));
    box(c,w-5,y+(height-size)*offset/limit,2.5,size,2,'rgba(249,250,255,'+.45*min(1,scrollHint*5)+')');
  }
  function grid(c,depth){
    c.fillStyle=ramp(c,0,h,['#121821','#0b0e17','#070910','#030409','#010205']);
    c.fillRect(0,0,w,h);
    const start=startY();
    c.save();box(c,0,start-5,w,h,0);c.clip();
    for(let i=0;i<s.items.length;i++){
      const id=s.items[i],r=records[id],{x,y}=card(i);
      if(y>h||y+row<start-5)continue;
      const favor=s.favorites.includes(id),mark=s.bookmarks[id][0],match=s.matches[id];
      if(s.album===id&&!s.source.mini){
        // 拖远后用原封面的柔焦底色标出回程位置。
        const face=faceRect(),distance=Math.hypot(face.x-x,face.y-y);
        c.save();box(c,x,y,cell,cell,11);c.clip();
        c.globalAlpha=.58*smooth(cell*.38,cell,distance);
        c.drawImage(jacket(c,id).wash,x,y,cell,cell);c.restore();
      }else{
        const inset=isDown('card:'+id)&&!reduced?3:0;
        cover(c,id,x+inset,y+inset,cell-2*inset);
        if(s.tab===1){
          const count=s.bookmarks[id].length,badge=favor?(count?'专辑与 '+count+' 首歌':'整张专辑'):count+' 首歌';
          const tint=favor?'#ffd3df':'#ffe1a0';
          box(c,x+8,y+cell-34,32+badge.length*11,25,12.5,'#080d19dd','#ffffff2d',.8);
          icon(c,favor?'heart':'bookmark',x+21,y+cell-21.5,tint,.58,true);
          text(c,badge,x+32,y+cell-21.5,11,tint,600,'left');
        }
        if(isDown('card:'+id))box(c,x+inset,y+inset,cell-2*inset,cell-2*inset,11,'#04081647');
        if(showFocus&&s.focus===id)box(c,x-2.5,y-2.5,cell+5,cell+5,13,null,blue,2);
      }
      const captionY=(y+cell+14.5)*(1-depth)+h*depth/2;
      if(captionY>=dock-7)continue;
      // 下拉距离不同，回程末段的封面底边也不同。让出字高后再显示原位标题。
      let reveal=1;
      if(s.mode==='closing'&&s.album===id&&!s.source.mini){
        const face=faceRect();
        reveal=smooth(7,14,captionY-face.y-face.size);
      }
      c.save();c.globalAlpha=reveal*(1-smooth(dock-34,dock-7,captionY));
      text(c,r.title,x,y+cell+14.5,12.1,paper,650,'left',cell-(favor?19:0));
      if(favor)icon(c,'heart',x+cell-8,y+cell+14,'#ff95aa',.58,true);
      c.globalAlpha=reveal*(1-smooth(dock-34,dock-7,captionY+16));
      if(match!==undefined){
        text(c,'曲目 · '+r.songs[match].name,x,y+cell+30,11,'#a8c9ff',500,'left',cell);
      }else if(s.tab===1&&mark!==undefined){
        icon(c,'bookmark',x+5,y+cell+30,'#ffda90',.54,true);
        const count=s.bookmarks[id].length,caption=count>1?count+' 首已标记':r.songs[mark].name;
        text(c,caption,x+15,y+cell+30,11,'#ffdfaa',500,'left',cell-15);
      }else text(c,r.artist+'  ('+r.year+')',x,y+cell+30,10.6,'#989aa8',400,'left',cell);
      c.restore();
    }
    if(!s.items.length){
      const empty=['','还没有收藏','队列为空','还没打开过唱片','没有匹配的唱片'][s.tab];
      const hint=['','收藏专辑，或用书签标记曲目','从专辑详情加入队列','从「推荐」打开一张唱片','换个名字或年份试试'][s.tab];
      icon(c,['','heart','queue','recent','search'][s.tab],w/2,h*.368,'#91a7df',1.8);
      text(c,empty,w/2,h*.436,19,paper,650,'center');
      text(c,hint,w/2,h*.475,13,'#989eac',450,'center');
    }
    c.restore();
    const title=['为你推荐','我的收藏','选曲队列','最近浏览','搜索'][s.tab];
    text(c,title,pad,top-35,28.5,paper,760);
    if(!s.tab)icon(c,s.menu?'up':'down',pad+139,top-35,'#9a9da8',1.13);
    if(s.tab===4){
      box(c,pad,top-4,w-2*pad,42,19,'#ffffff14','#ffffff17');
      icon(c,'search',pad+20,top+17,'#abaeb8',.8);
      if(!input||s.album!==-1)text(c,s.query||'专辑、艺人或曲目',55,top+17,15,s.query?paper:'#9296a2',400,'left',w-117);
      if(s.query)icon(c,'cross',w-36,top+17,paper);
    }
    if(s.scroll>0){
      c.fillStyle=ramp(c,start-6,16,['#10151fff','#10151f00']);
      c.fillRect(0,start-6,w,16);
    }
    if(s.album<0)scrollbar(c,start,dock-start-8,s.scroll,maxScroll());
    if(s.menu){
      c.save();c.shadowColor='#000a';c.shadowBlur=23;c.shadowOffsetY=6;
      box(c,pad,top-3,190,141,19,'#232832fb','#ffffff20');c.restore();
      for(const [i,name] of sorts.entries()){
        const y=top+20+i*47;
        if(i)path(c,[pad+14,y-23,pad+176,y-23],'#ffffff1a');
        text(c,name,pad+17,y,15);
        if(s.order===i)icon(c,'check',pad+166,y,blue,.78);
      }
    }
  }
  function rawFace(){
    const a=origin(),p=s.open,arc=s.source.mini?0:100*p*(1-p);
    return {x:mix(a.x,(w-hero)/2,p),y:mix(a.y,heroTop-s.offsets[s.album],p)+arc,size:mix(a.size,hero,p)};
  }
  function faceRect(){
    const a=rawFace();
    return {x:a.x*s.scale+s.dx,y:a.y*s.scale+s.dy,size:a.size*s.scale};
  }
  function panel(){
    const a=origin(),p=s.open,k=s.scale,face=faceRect();
    const width=mix(a.size,w,p)*k;
    return {x:face.x-(width-face.size)/2,y:face.y-(heroTop-s.offsets[s.album])*p*k,
      w:width,h:max(face.size+heroTop*p*k,mix(a.size,h,smooth(0,.965,p))*k)};
  }
  function detail(c){
    const id=s.album,r=records[id],p=s.open,a=origin(),b=panel(),wide=b.w/s.scale,high=b.h/s.scale;
    const fade=smooth(.11,.76,p),motion=max(1-p,min(1,(1-s.scale)*32));
    const radius=mix(a.mini?16:11,47,p)*smooth(0,.08,motion);
    const side=mix(a.size,hero,p),offset=s.offsets[id]*p;
    const topY=heroTop*p,artY=topY-offset,ratio=wide/w;
    c.save();
    // 从半张可见的封面进入时，收口沿用网格标题下方的裁切线。
    if(!s.source.mini&&a.y<startY()-5){
      const edge=(startY()-5)*(1-smooth(0,.82,p));
      box(c,0,edge,w,h-edge,0);c.clip();
    }
    c.translate(b.x,b.y);c.scale(s.scale,s.scale);
    box(c,0,0,wide,high,radius);c.clip();
    if(p>.04){
      c.save();c.globalAlpha=smooth(.14,.55,p);
      const wash=jacket(c,id).wash,span=max(wide,high);
      c.fillStyle=r.low;c.fillRect(0,0,wide,high);
      c.drawImage(wash,(wide-span)/2,-offset*.03,span,span+offset*.03);
      const tones=[
        ['#11171978','#2a2824b5','#272520ce'],['#211802aa','#241409a6','#201806a3'],
        ['#040a4aaf','#0b1528b5','#00343caf'],['#1324328c','#0c1618a5','#120e08b5'],
        ['#0d0e11a6','#141618a5','#28292bbb'],['#2d151891','#32180197','#36110ca0']
      ];
      c.fillStyle=ramp(c,0,high,tones[id]||['#04051489','#0d0e1da1','#090a16b8']);
      c.fillRect(0,0,wide,high);c.restore();
    }
    if(p===0||offset<side+7){
      c.save();box(c,0,max(0,topY-p*5),wide,high,0);c.clip();
      const inset=3*pressure;
      cover(c,id,(wide-side)/2+inset,artY+inset,side-2*inset,mix(a.mini?16:11,13,p));
      if(pressure)box(c,(wide-side)/2+inset,artY+inset,side-2*inset,side-2*inset,11,'rgba(4,8,22,'+.28*pressure+')');
      c.restore();
    }
    if(fade>0){
      c.save();c.globalAlpha=fade;
      // 收回时先淡出曲目，余下的封面再归位，避免小字挤在封面下方。
      const listScale=ratio*(.88+.12*smooth(.24,.91,p));
      const controlsY=artY+side+listScale*(actionY-heroTop-hero);
      const contentHeight=max(0,(dock-b.y)/s.scale-heroTop*p);
      c.save();box(c,0,heroTop*p-4,wide,contentHeight,0);c.clip();
      c.translate(0,controlsY);c.scale(ratio,listScale);
      c.globalAlpha=fade;
      const favorite=s.favorites.includes(id),queued=s.queue.includes(id);
      for(const [key,x,width,glyph,caption,active] of [
        ['heart',46,w/2-58,'heart',favorite?'已收藏':'收藏专辑',favorite],
        ['queue',w/2+12,w/2-58,queued?'check':'add',queued?'已在队列':'加入队列',queued]
      ]){
        const down=isDown(key+':'+id);
        box(c,x,0,width,47,24,down?'#ffffff30':active?'#e1e9ff35':'#090b1254',
          ramp(c,0,47,['#ffffff30','#ffffff06','#ffffff0c']),.75);
        const mid=x+width/2,sz=15;
        icon(c,glyph,mid-(caption.length*sz/2+5),23.5,favorite&&key==='heart'?'#ff92ab':paper,.84,active);
        text(c,caption,mid+13,24,sz,paper,600,'center');
      }
      c.translate(0,listY-actionY);
      // 用变换后的实际行底做渐隐。下拉、侧拖和展开中都不能从两道底栏的空隙漏字。
      for(let j=0;j<r.songs.length;j++){
        const song=r.songs[j],{y,height,credit}=song,mid=y+height/2;
        // 过渡中不让最终被底栏挡住的曲目短暂露出。
        const bottom=listY+y+height;
        const screenBottom=max(bottom-s.offsets[id],b.y+s.scale*(controlsY+listScale*(bottom-actionY)));
        if(screenBottom>=dock+18)break;
        const lag=min(j,6)*.018;
        c.globalAlpha=smooth(.14+lag,.77+lag,p)*(1-smooth(dock-8,dock+18,screenBottom));
        const selected=s.current===id&&s.track===j,pushed=isDown('track:'+j);
        const marked=s.bookmarks[id].includes(j),match=s.matches[id]===j;
        box(c,19,y,w-38,height,23,pushed?'#fffffe38':selected?'#859ee436':'#03060a4d',
          selected?'#c8dbff97':ramp(c,y,height,['#ffffff1e','#ffffff03','#ffffff10']),.8);
        if(selected)icon(c,'check',37,mid,'#bbd4ff',.7);
        else text(c,String(j+1),37,mid,15,'#a8bfff',500,'center');
        text(c,song.name,66,mid-(credit?8:0),15,match?'#bcdcff':paper,selected?500:400,'left',w-(marked?175:155));
        if(credit)text(c,credit,66,mid+10,11.3,'#ffffffba',400,'left',w-155);
        if(marked)icon(c,'bookmark',w-74,mid,'#ffda90',.63,true);
        text(c,song.time,w-33,mid,11.5,selected?'#ffffff':'#ffffffb9',400,'right');
      }
      c.restore();
      const headY=topY-ratio*30;
      c.globalAlpha=smooth(.28,.69,p);
      c.fillStyle=ramp(c,0,topY,['#04091534','#04091562','#04091500']);
      c.fillRect(0,0,wide,topY);
      if(offset>0){
        c.fillStyle=ramp(c,topY-6,25,['#070a1266','#070a1200']);
        c.fillRect(0,topY-6,wide,25);
      }
      text(c,r.title,wide/2,headY,15.5*ratio,paper,600,'center',wide-92*ratio);
      icon(c,'down',30*ratio,headY,isDown('back')?blue:'#ffffffd9',ratio*.89);
      if(p===1&&s.mode==='detail')scrollbar(c,topY,dock-topY-8,s.offsets[id],maxDetail(id));
      c.restore();
    }
    c.restore();
  }

  let frost;
  function dockBar(c){
    // 在页面绘制完毕后才取底部色样。两层胶囊从同一张缩小的底图裁取，滚动时透色随内容变化。
    if(!frost)frost=layer(c,74,26);
    const f=frost.getContext('2d'),start=dock-10,height=h-start;
    f.imageSmoothingQuality='high';
    f.drawImage(c.canvas,0,c.canvas.height*start/h,c.canvas.width,c.canvas.height*height/h,0,0,frost.width,frost.height);
    function glass(x,y,width,heightBar,shade){
      const radius=heightBar/2;
      c.save();c.shadowColor='#03040a4f';c.shadowBlur=9;c.shadowOffsetY=3;
      box(c,x,y,width,heightBar,radius,'#070d152e');c.restore();
      c.save();box(c,x,y,width,heightBar,radius);c.clip();
      c.drawImage(frost,0,start,w,height);
      c.fillStyle=shade;c.fillRect(x,y,width,heightBar);
      c.fillStyle=ramp(c,y,heightBar,['#ffffff12','#ffffff04','#03030b12','#ffffff07']);
      c.fillRect(x,y,width,heightBar);c.restore();
      const rim=c.createLinearGradient(x,y,x+width*.28,y+heightBar*1.6);
      rim.addColorStop(0,'#ffffff6e');rim.addColorStop(.33,'#f1f3ff12');
      rim.addColorStop(.66,'#ffffff18');rim.addColorStop(1,'#ffffff29');
      box(c,x+.4,y+.4,width-.8,heightBar-.8,radius-.4,null,rim,.85);
    }
    const miniY=dock+miniH/2,r=records[s.current],current=r.songs[s.track];
    const underText=c.createLinearGradient(19,0,w-19,0);
    underText.addColorStop(0,'#080d1a96');underText.addColorStop(.52,'#070c198f');underText.addColorStop(.76,'#0c101c4b');
    glass(19,dock,w-38,miniH,underText);
    if(isDown('current'))box(c,22,dock+3,w-207,miniH-6,19,'#ffffff22');
    const t=thumb();
    cover(c,s.current,t.x,t.y,t.size,16);
    oval(c,t.x+16,t.y+16,16,16,null,'#ffffff45',.7);
    text(c,current.name,73,miniY-6.7,11.4,paper,500,'left',w-259);
    const saved=s.bookmarks[s.current].includes(s.track);
    text(c,(saved?'已标记 · ':'')+r.artist,73,miniY+7.3,10.5,saved?'#ffdfaa':'#ffffffe0',400,'left',w-259);
    for(const [i,name] of ['prev','bookmark','next'].entries()){
      const x=w-154+i*51.5,marked=name==='bookmark'&&saved;
      const active=isDown(name);
      box(c,x-23,miniY-16,46,32,16,active?'#ffffff3f':marked?'#ffcd81':'#ffffff14',
        ramp(c,miniY-16,32,['#ffffff3b','#ffffff14','#ffffff1a']),.8);
      if(name==='bookmark'){
        const color=marked?'#432608':paper;
        if(!marked)icon(c,name,x-13,miniY,color,.67);
        text(c,marked?'已标记':'标记',marked?x:x+6,miniY,11.3,color,600,'center');
      }else icon(c,name,x,miniY,paper,1);
    }
    const width=navWidth(),unit=width/4,barY=nav+navH/2;
    glass(19,nav,width,navH,s.album<0?'#09122571':'#0b101c5a');
    glass(w-19-navH,nav,navH,navH,s.album<0?'#091221ad':'#0b101c73');
    if(tabX<4){
      const x=19+unit*min(tabX,3)+3;
      c.save();c.globalAlpha=min(1,4-tabX);
      box(c,x,nav+3,unit-6,navH-6,(navH-6)/2,ramp(c,nav,navH,['#506ca58e','#253e6e9a']),'#acc8ff39',.75);
      c.restore();
    }
    for(let i=0;i<4;i++){
      const x=19+unit*(i+.5),active=s.tab===i,color=active?blue:paper;
      if(isDown('tab:'+i))oval(c,x,barY,unit/2-3,navH/2-3,'#ffffff19');
      icon(c,['home','heart','queue','recent'][i],x,barY-6.5,color,.95,i===1);
      text(c,tabs[i],x,barY+12.5,10.3,color,active?600:400,'center');
    }
    const searchX=w-19-navH/2;
    if(s.tab===4||isDown('tab:4'))oval(c,searchX,barY,navH/2-4,navH/2-4,'#82a3ff23');
    icon(c,'search',searchX,barY,s.tab===4?blue:paper);
  }
  function draw(c){
    c.save();c.lineJoin=c.lineCap='round';
    if(input){
      input.hidden=s.tab!==4||s.album!==-1;
      input.style.top=(top-4)*100/h+'%';input.style.height=4200/h+'%';
    }
    if(s.album<0||s.open<1||s.dx||s.dy){
      const depth=reduced?0:s.open*(1-s.open)*.235;
      c.fillStyle='#020308';c.fillRect(0,0,w,h);
      c.save();c.translate(w*depth/2,h*depth/2);c.scale(1-depth,1-depth);
      grid(c,depth);c.restore();
    }
    if(s.album>=0)detail(c);
    // 底栏后方可见封面色，压低从背后滚过的字，避免两层文字互相干扰。
    c.fillStyle=ramp(c,dock-21,h-dock+21,s.album<0?['#00000000','#01051365','#0106128e']:['#00000000','#01051313','#0106123a']);
    c.fillRect(0,dock-21,w,h-dock+21);
    dockBar(c);c.restore();
  }
  resize(1280);refresh();
  return {get w(){return w;},get h(){return h;},get cover(){return s.album<0?null:faceRect();},state:s,resize,draw,down,move,up,blur,key,tick,replay,describe,attach};
}
