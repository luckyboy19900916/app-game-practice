// Local packs add relative MP4 links here. Nothing is uploaded or fetched from a third party.
const localFiles = {};
const localLinks = {};
const options=new URLSearchParams(location.search);
// Only return to this copy of the directory, never to an arbitrary URL.
const back=options.get('back')?.match(/^(\?port=\d{1,5})?(#.*)?$/);
function fromDirectory(href) {
  if(!back)return href;
  const target=new URL(href,location.href);
  target.searchParams.set('back',back[0]);
  return target.href;
}
const el=id=>document.getElementById(id);
const video=document.querySelector('video');
const canvas=el('canvas');
let current, preview, removeCanvas, objectURL;
const scenes={day:daylight,ticket:(_,reduce)=>ticket(reduce),game:(_,reduce)=>shards(reduce),
  trip,vector,beacon,pulse,hearth,sprig,glade,grid,mosaic,loft,leap,reach,album,ledger,bell,dune,relay,coil,rain,postcard,tokens,glance,trace,agenda,actionkeys,satchel,echo,isles,park,terra,brook,ember,bat,skate,trestle,prism,span,lastlight};
const artwork={
  ember:[keeperTexture],
  reach:['art/glen.webp','art/fjord.webp','art/tide.webp'],
  album:['art/covers-a.webp','art/covers-b.webp'],
  tokens:['art/night-studio.webp'],
  postcard:['art/letter-day.webp','art/letter-dusk.webp','art/letter-postwoman.webp']
};
const handoff={
  day:'已定位到示例日程，预约仅本次有效。点「复位」可返回个人日程。',
  ticket:'按住船票可从当前姿态接手拖动，或按空格继续。',
  game:'在当前阶段按住画面接球，或按空格继续。',
  trip:'接手模拟行程，点画面或按空格继续。这里的订单不会写入个人行程。',
  vector:'可以从当前步骤继续编辑、撤销和导出。画板背景仅供预览。',
  beacon:'点镜面数字继续解谜。这里的关卡进度不会覆盖个人存档。',
  pulse:'点地面走位，或按空格继续。数字 1–4 可引爆已就绪的装置。',
  hearth:'继续拖动、点标签或操作当前面板。0 返回院外，Z 撤销设备操作。',
  sprig:'点地面移动，或继续装扮。开车时按住加速，观察收星和回家后的累计。',
  glade:'点网边的亮结继续，或从灯下拖出光束。点桥面可改变行走方向，Z 回退。',
  grid:'红灯时点暂停再继续，熄灯后点发车。比赛中横拖走线，按住刹车或 S 减速。',
  mosaic:'点各格继续操作，＋加水，左右键切换藏品，Z 可撤销。',
  loft:'拖动或按空格继续，点实物调亮度，T 定时，Z 撤销灯光。',
  leap:'点赛道或按空格接手，拖动下道缓冲重跑。Enter 复测，R 重置。',
  reach:'点地面移动，点动作按钮或按 E 操作。点向上箭头或按空格跳跃。',
  album:'点唱片、短拖回弹、长拖退出。只记录选曲，没有播放音频。',
  ledger:'此处为临时账本。按 Enter 确认或 Esc 返回。点「重开账本」读回本机记录。',
  bell:'点发条或铃铛，拖动旋转，M 切换静音。回放不自动播放声音。',
  dune:'点石台、建塔或升级。点光羽再点落点，空格暂停，F 切换倍速，Z 切镜头。',
  relay:'点槽位选中，再点确认。这里使用临时槽位，点「重新进站」回到本机记录。',
  coil:'拖动前爪或用方向键，松开翻越，Z 回到上一层。',
  rain:'点地面或灯移动，靠近后按 E 操作，Z 撤销。',
  postcard:'点回答或物件，L 打开投递簿。当前接手用临时记录，回到封面可继续原先的书签。',
  tokens:'试用六格里的组件，选中一格后按 P 比对明暗两套效果。',
  glance:'点词逐层揭晓，分拣后 Z 可撤回。演练不写入个人进度。',
  trace:'拖动图中游标、点图例筛选，按 M 换指标、L 换列表。',
  agenda:'这里操作的是临时日程，点「重开日程」读回本机记录。',
  actionkeys:'按琴键或用 A 到 K 试音，1–3 换角，Enter 校验，M 静音。',
  satchel:'把悬浮物放进格子。B 开合，按 1–4 用风印驱雾、晶印搭桥。',
  echo:'点浮筒或点船。右上角暂停或继续，拖时间条回看并接手。',
  isles:'点路线，再点下方按钮确认。键盘用 1 / 2 选线，Enter 确认。接手不加入双人局。'
};
const switcher=el('switcher');
switcher.onchange=e=>{
  const jump=new URL(location.pathname+'#'+e.target.value,location.href);
  const sameTopic=prototypes[e.target.value].category===prototypes[current].category;
  const origin=sameTopic?back?.[0]:back?.[1];
  if(origin)jump.searchParams.set('back',origin);
  location.href=jump;
};
function run(auto=false, moment=-1) {
  removeCanvas?.();
  preview=auto;
  el('replay').textContent=auto?'自己试':'看演示';
  const sample=moment>=0;
  const mark=sample?prototypes[current].marks[moment][0]:null;
  if(options.get('mark')!==(sample?String(mark):null)){
    if(sample)options.set('mark',mark);
    else options.delete('mark');
    options.delete('first');
    options.delete('before');
    options.delete('pair');
    const url=new URL(location.href);
    url.search=options;
    history.replaceState(null,'',url);
  }
  el('reset').textContent=({day:'复位',beacon:'读档',ledger:'重开账本',relay:'重新进站',postcard:'回到封面',glance:'读回进度',agenda:'重开日程',isles:auto||sample?'单人重开':'重开本局'})[current]||'重置';
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let store=auto||sample?null:undefined;
  const review=localLinks[prototypes[current].id]?.review;
  if(review){
    const pair=Number(options.get('pair'));
    const version=options.get('before')==='1'?'&before=1':options.get('first')==='1'?'&first=1':'';
    el('local-review').querySelector('a').href=fromDirectory(review+(sample?'#mark='+(pair||mark)+version:''));
  }
  if(!sample){
    for(const btn of el('marks').children)btn.setAttribute('aria-pressed','false');
    el('moment').textContent='';
  }
  el('how').textContent=sample ? (prototypes[current].handoff || handoff[current]) : prototypes[current].how;
  if(!auto&&!sample) {
    try {store=window.localStorage;} catch { /* private browsing, keep in memory */ }
  }
  // An image may decode after the preview has frozen at a handoff.
  const files=artwork[current],art=current+'Art';
  if(files&&!window[art]){
    window[art]=files.map(src=>{
      const image=new Image();
      image.src=src;
      return image;
    });
    const scene=current;
    Promise.allSettled(window[art].map(image=>image.decode())).then(()=>{
      if(current===scene)window.dispatchEvent(new Event('resize'));
    });
  }
  const view=scenes[current](store,reduce&&!(sample&&current==='ticket'));
  el('reset').onclick=()=>{
    if(current==='isles'&&!auto&&!sample&&view.state.link!=='waiting')view.key('r');
    else run();
    canvas.focus({preventScroll:true});
  };
  el('layout').classList.toggle('adaptive',!!view.replay);
  if(sample) {
    view.resize?.(sceneWidth(canvas.parentElement));
    jumpToMoment(current,view,moment);
    if(current==='ticket')view.state.reduced=reduce;
    if(current!=='day') {
      let frozen=true;
      const {tick,down,key,blur}=view;
      // Do not move the saved target when a mouse crosses the stage on the way to a control.
      if(view.hover && (current!=='dune' || view.state.aim)){
        const {hover}=view;
        view.hover=p=>!frozen&&hover(p);
      }
      view.tick=dt=>!frozen && tick(dt);
      view.down=p=>{frozen=false;down(p);};
      view.blur=()=>{if(!frozen)blur();};
      view.key=(k,repeat,e)=>{
        if(frozen && k===' '&&['ticket','game','trip','vector','pulse','hearth','grid','mosaic','loft'].includes(current)&&(current!=='grid'||view.state.mode!=='go')){frozen=false;return true;}
        const handled=key(k,repeat,e);
        if(handled)frozen=false;
        return handled;
      };
    }
  }
  if (auto) {
    let step=0,acc=0,finished=false;
    const tick=view.tick, name=current;
    removeCanvas=mount(canvas,{
      get w(){return view.w;}, get h(){return view.h;},
      maxDpr:view.maxDpr, resize:view.resize, draw:view.draw, describe:view.describe, dispose:view.dispose,
      down(){run();},move(){},up(){},blur(){},
      key(k){if(k==='Escape')run();return true;},
      tick(dt) {
        if(finished)return false;
        acc+=dt;
        while(acc>=1/60 && !finished) {
          finished=replay(name,view,step++);
          tick(1/60);acc-=1/60;
        }
        return true;
      }
    });
  } else removeCanvas=mount(canvas,view);
}
function display() {
  const key=location.hash.slice(1);
  current=Object.hasOwn(prototypes,key)?key:'day';
  const item=prototypes[current];
  const local=localLinks[item.id];
  switcher.value=current;
  const option=switcher.selectedOptions[0];
  const {track}=option.parentElement.dataset,{topic}=option.dataset;
  const section=local?'#trials?track='+track+'&topic='+topic:'#'+track+'/'+topic;
  el('directory').href=(local?'index.html'+(back?.[1]||''):'../index.html')+(back?.[2]||section);
  el('directory').title=back?.[2]?'返回上次筛选':'返回'+item.category;
  document.title=item.heading+' · '+item.category+' · 试验';
  const nav=document.querySelector('nav');
  nav.replaceChildren();
  for(const {value:name,dataset} of switcher.options){
    if(name===current||dataset.topic!==topic)continue;
    const peer=prototypes[name],link=document.createElement('a'),time=document.createElement('small');
    if(!nav.childNodes.length)nav.append('同类接手');
    link.href=fromDirectory('?mark='+peer.moment+'#'+name);
    link.title=peer.use;
    time.textContent=peer.moment+' s';
    link.append(peer.heading,time);
    nav.append(link);
  }
  el('evaluation').hidden=!item.assessment;
  el('evaluation').textContent=item.assessment||'';
  el('layout').classList.toggle('portrait',!!item.portrait);
  el('name').textContent=item.heading;
  canvas.setAttribute('aria-label',item.heading+'交互原型');
  for(const k of ['category','keys','rating','result','gap','method','checkResult','next'])el(k).textContent=item[k];
  el('assessment').open=false;
  el('source').textContent=item.credit;
  el('code').href=local?.code||item.source;
  el('review').href=local?.record||'README.md#'+current;
  el('office').hidden=current!=='day';
  if(current==='day')el('office').href=local?.entry||item.entry;
  el('local-review').hidden=!local?.review;
  el('post').href=item.post;
  el('site').hidden=!item.site;
  if(item.site)el('site').href=item.site;
  if(objectURL){URL.revokeObjectURL(objectURL);objectURL=null;}
  video.pause();video.removeAttribute('src');video.load();
  video.hidden=!localFiles[current];el('picker').hidden=!video.hidden;
  if(localFiles[current])video.src=localFiles[current];
  el('marks').replaceChildren();
  for(const [i,[time,title,caption]] of item.marks.entries()){
    const btn=document.createElement('button');
    btn.textContent=time+'s · '+title;
    const select=()=>{
      for(const other of el('marks').children)other.setAttribute('aria-pressed',String(btn===other));
      el('moment').textContent=caption;
      if(!video.hidden){video.pause();video.currentTime=time;}
    };
    btn.onclick=()=>{
      select();run(false,i);
      if(window.innerWidth>965){
        canvas.focus({preventScroll:true});
        if(canvas.getBoundingClientRect().bottom>window.innerHeight)canvas.scrollIntoView({block:'nearest'});
      }
    };
    el('marks').append(btn);
  }
  // An explicit zero freezes the opening frame. An unmarked visit starts live.
  const selected=item.marks.findIndex(([time])=>String(time)===options.get('mark'));
  if(selected>=0)el('marks').children[selected].click();
  else run();
}
el('file').onchange=()=>{
  const file=el('file').files[0];if(!file)return;
  if(objectURL)URL.revokeObjectURL(objectURL);
  objectURL=URL.createObjectURL(file);
  video.hidden=false;el('picker').hidden=true;video.src=objectURL;
  const selected=el('marks').querySelector('[aria-pressed=true]');
  if(selected)video.currentTime=Number(options.get('mark'));
  else el('marks').firstElementChild.click();
  el('file').value='';
};
video.onerror=()=>{video.hidden=true;el('picker').hidden=false;};
el('pick').onclick=()=>el('file').click();
el('return').onclick=()=>{
  el('layout').scrollIntoView({block:'start'});
  canvas.focus({preventScroll:true});
};
el('replay').onclick=()=>{run(!preview);canvas.focus({preventScroll:true});};
el('solo').onclick=()=>{
  const open=document.body.classList.toggle('solo');
  el('solo').textContent=open?'对照':'单独试';
  el('solo').setAttribute('aria-pressed',String(open));
  if(open) video.pause();
  window.scrollTo(0,0);
  window.dispatchEvent(new Event('resize'));
  canvas.focus({preventScroll:true});
};
window.addEventListener('hashchange',display);
display();
if(options.has('solo'))el('solo').click();
