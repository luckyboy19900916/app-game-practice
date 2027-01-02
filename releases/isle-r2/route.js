// The dock, three water lights and three stone lanterns share a single trip.
// Save only milestones. No input, in-flight body, animation time or GPU state
// survives a reload.
const routeUI=$('route'),panelStop=$('stop'),actionButton=$('forward'),jumpButton=$('jump')
const shrine=['荷灯','蝶灯','月灯','月阁']
let rainOn=false,landed=false,kept=null,written='',persisted=false
let waterScore=0,waterPerfect=0,waterMiss=0,afterLanding=false
const showText=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s}
function readRoute(){
  try{
    const raw=localStorage.getItem(routeKey)
    if(!raw||raw.length>700)return null
    const r=JSON.parse(raw)
    const integer=(n,b)=>Number.isInteger(n)&&n>=0&&n<=b
    if(r?.v!==2||!['dock','lotus','stairs','summit','end'].includes(r.at)||
       !integer(r.water,3)||!integer(r.stone,3)||!integer(r.perfect,r.water)||
       !integer(r.miss,999999)||!integer(r.wrong,999999)||typeof r.rain!=='boolean'||
       !(r.dial===null||Number.isInteger(r.dial)&&Math.abs(r.dial)<12))return null
    if(['dock','lotus'].includes(r.at)){
      if(r.stone||r.dial!==null||r.wrong||(r.at==='dock'&&(r.water||r.miss)))return null
    }else if(r.water!==3||(r.at!=='stairs'&&r.stone!==3)||(r.stone===3&&r.dial!==null))return null
    return r
  }catch{return null}
}
function pointName(r){
  if(r.at==='dock')return '听潮渡'
  if(r.at==='lotus')return r.water===3?'三莲已亮 · 待靠岸':'湖心 · 莲灯 '+r.water+'/3'
  if(r.at==='end')return '万灯归屿'
  if(r.at==='summit')return '月阁 · 待放灯'
  return '山阶 · 石灯 '+r.stone+'/3'+(r.dial===null?'':' · '+shrine[r.stone]+'灯芯')
}
function checkpoint(){
  const g=trail.state
  let at='dock',stone=0,dial=null,wrong=0
  if(chapter===1||chapter===2&&!landed)at='lotus'
  if(chapter===2&&landed&&g){
    at=g.won?'end':g.top&&g.lit===3?'summit':'stairs'
    stone=g.lit;wrong=g.miss
    if(g.mode==='puzzle')dial=g.turn%12
  }
  if(chapter===1&&phase==='play'){
    waterScore=score;waterPerfect=perfect;waterMiss=miss
  }
  const record={v:2,at,water:(waterScore-waterPerfect*50)/100,perfect:waterPerfect,
    miss:waterMiss,stone,wrong,dial,rain:rainOn}
  const data=JSON.stringify(record)
  if(data===written)return
  kept=record;written=data
  try{
    localStorage.setItem(routeKey,data)
    persisted=localStorage.getItem(routeKey)===data
  }catch{persisted=false}
}
function weather(on){
  if(rainOn!==on){shower.toggle();rainOn=on}
  $('weather').setAttribute('aria-pressed',on)
  showText('weather',on?'停雨':'听雨')
}
function restore(r){
  defer();hidden=false;landed=false;afterLanding=false;jumpPointer=null
  waterScore=r.water*100+r.perfect*50;waterPerfect=r.perfect;waterMiss=r.miss
  weather(r.rain);drizzle.value=Number(r.rain)
  if(r.at==='dock'){
    chapter=0;trail.start()
  }else if(r.at==='lotus'){
    chapter=1;reset(r.water===3?'wish':'play')
    lit=r.water;score=waterScore;perfect=r.perfect;miss=r.miss
    if(lit<3){pos.set(1.1,.04,6.88);target.copy(pos)}
  }else{
    chapter=2;landed=true;trail.start()
    const g=trail.state,map=trail.map
    g.lit=r.stone;g.miss=r.wrong
    g.s=r.at!=='stairs'?map.length:r.dial!==null?map.lamps[g.lit]:g.lit?map.lamps[g.lit-1]:0
    g.at.copy(map.sample(g.s).p)
    g.top=g.s===map.length
    if(r.dial!==null){
      g.near=g.lit;trail.openDial();g.turn=g.spin=r.dial;g.zoom=1
    }
    if(r.at==='end'){g.won=true;g.mode='ending';g.lastT=8.27}
  }
  last=null;checkpoint()
}
function boardTrip(){
  sound.enable();chapter=0;landed=false
  waterScore=waterPerfect=waterMiss=0
  trail.start();trail.command('launch');checkpoint()
}
function arrive(){
  chapter=2;landed=false;afterLanding=true
  trail.start({at:V(sin(.062)*11.21,0,cos(.062)*11.21),head:PI})
}
function proceed(){
  if(resting)return
  sound.enable()
  if(!chapter&&trail.state?.mode==='walk'){boardTrip();return}
  if(phase==='roam'){chapter=1;reset('play');checkpoint();return}
  if(phase==='wish'){arrive();return}
  const g=trail.state
  if(!g||chapter!==2)return
  if(g.mode==='ending'){save();return}
  if(g.mode==='walk'||g.mode==='puzzle')trail.command('use')
}
function moveFish(){
  if(held||leap||resting||phase!=='play')return
  sound.enable()
  const dir=pos.clone().sub(goal());dir.y=0
  if(dir.lengthSq()<.0001)dir.z=1
  target.copy(goal()).addScaledVector(dir.normalize(),.73);bound(target)
  chargeStart()
}
function freeze(){
  if(resting)return
  checkpoint();resting=true;defer();voyage.blur();jumpPointer=null;sound.fade(1)
  $('record').textContent=pointName(kept)+(persisted?'　已记在此浏览器。':'　仅本页可恢复。')
  showText('quality',economy?'轻量画质 · 换至精细':'精细画质 · 换至轻量')
  panelStop.showModal()
}
function unfreeze(){
  resting=false;last=null;panelStop.close();sound.fade(0);cv.focus()
}
function startRoute(){
  muted=sound.mute(true)
  const saved=readRoute()
  restore(saved||{at:'dock',rain:false,perfect:0,miss:0,water:0})
  routeUI.hidden=false
  cv.tabIndex=0
  $('weather').onclick=()=>{sound.enable();weather(!rainOn);checkpoint();cv.focus()}
  $('voice').onclick=()=>{
    act('mute');showText('voice',muted?'音效关':'音效开')
    $('voice').setAttribute('aria-pressed',!muted);cv.focus()
  }
  $('pause').onclick=freeze
  $('continue').onclick=unfreeze
  $('recover').onclick=()=>{restore(kept);unfreeze()}
  $('again').onclick=()=>{
    if(!confirm('将从渡口重新出发，替换本次行程。继续吗？'))return
    restore({at:'dock',rain:rainOn,perfect:0,miss:0,water:0});unfreeze()
  }
  $('quality').onclick=()=>{
    if(!persisted){showText('record','本机无法留档，请先走完本趟再换画质。');return}
    const dest=new URL(location.href)
    dest.searchParams.set('quality',economy?'high':'low')
    location.replace(dest)
  }
  panelStop.oncancel=e=>{e.preventDefault();unfreeze()}
  actionButton.onclick=()=>{proceed();cv.focus()}
  $('side').onclick=()=>{
    if(trail.state?.mode==='ending')freeze()
    else trail.command('view')
    cv.focus()
  }
  jumpButton.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||jumpPointer!==null)return
    jumpPointer=e.pointerId;jumpButton.setPointerCapture(e.pointerId);moveFish()
  }
  jumpButton.onpointerup=e=>{if(e.pointerId===jumpPointer){jumpPointer=null;go()}}
  jumpButton.onpointercancel=()=>{jumpPointer=null;defer()}
}
function drawRoute(){
  const g=trail.state,mode=g?.mode
  if(phase==='roam'&&!chapter){chapter=1}
  if(chapter===2&&afterLanding&&mode==='walk'){landed=true;afterLanding=false}
  const names=['听潮渡','莲灯湖','月影山阶'],puzzle=mode==='puzzle',play=phase==='play'
  routeUI.dataset.puzzle=puzzle
  routeUI.dataset.quality=economy?'low':'high'
  showText('place',g?.won?'万灯归屿':g?.top?'月阁':names[chapter])
  $('compass').hidden=puzzle
  $('side').hidden=!(chapter===2&&(mode==='walk'||mode==='ending'))
  showText('side',mode==='ending'?'行囊':'换镜头')
  jumpButton.hidden=!play
  $('gauge').hidden=!play
  let verb='',heading='',label='',mark=null,message=''
  if(!chapter){
    heading='壹　/　离岸'
    if(mode==='walk'){
      verb='登船';message='与栗子同舟，去湖心点亮三盏莲灯'
      mark=V(2.14,.72,5.45);label='听潮渡'
    }else message='船过水门，往莲灯湖'
  }else if(chapter===1){
    heading='贰　/　莲灯　'+(play?lit:phase==='roam'?0:3)+' · 3'
    if(phase==='roam'){verb='开始跳莲';message='船到湖心，跟随锦鲤跃过三盏莲灯'}
    if(play){
      const power=charge(),low=minPower()
      const gauge=$('gauge')
      gauge.firstChild.style.left=100*low+'%'
      gauge.firstChild.style.width=100*(.87-low)+'%'
      gauge.lastChild.style.left=power*99+'%'
      showText('jump',leap?'跃水中':held?'松开跃水':'按住游近')
      message=leap?'锦鲤跃水':held?(arm<0?'保持按住，游向莲灯':power> .87?'稍等白针回落':power>=low?'现在松开！':'白针进入金区时松开'):
       clock<until?tip:'按住下方按钮，白针进金区时松开'
      if(!leap){mark=goal().clone().addScaledVector(up,lotus.goals[lit]);label='莲灯 '+(lit+1)}
    }else if(phase==='flight')message='三灯齐明，白鹭引路'
    else if(phase==='wish'){message='三盏莲灯已亮　·　'+waterScore+' 分';verb='靠岸提灯'}
  }else{
    heading='叁　/　石灯　'+g.lit+' · 3'
    if(mode==='walk'){
      message=g.until>clock?g.msg:g.top?'三盏已明，放一湖天灯':g.near>=0?'石灯就在身旁':g.auto!==null?'沿石阶前行':'随栗子沿阶上山'
      verb=g.near>=0?'查看灯芯':g.auto!==null?'停下':g.top?'放飞天灯':'走到'+shrine[g.lit]
    }else if(mode==='release')message='月阁灯明，山水相逢'
    else if(mode==='ending'){
      heading='归阁　/　六灯齐明'
      message='莲灯 '+waterScore+' 分　·　完美 '+waterPerfect+'　·　合灯失误 '+g.miss
      verb='保存留影'
    }else message='听潮渡在前方'
  }
  const flag=$('beacon')
  flag.hidden=!mark
  if(mark){
    const [x,y]=screen(mark)
    flag.style.transform='translate('+clamp(x,55,innerWidth-55)+'px,'+clamp(y,106,innerHeight-135)+'px)'
    flag.firstChild.textContent=label
  }
  showText('chapter',heading);showText('guide',message);showText('forward',verb)
  actionButton.hidden=!verb
  checkpoint()
}
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||resting)return
  if(e.code==='Escape'){freeze();return}
  if(e.target.matches('button')&&['Enter','Space'].includes(e.code)&&e.target!==jumpButton)return
  if(e.code==='KeyM'){$('voice').click();return}
  if(e.code==='KeyL'){$('weather').click();return}
  if(['Space','Enter'].includes(e.code)){
    e.preventDefault()
    if(phase==='play')moveFish()
    else proceed()
    return
  }
  if(chapter===2&&['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyC'].includes(e.code))trail.key(e)
  if(phase==='play'&&jumpPointer===null)keys.add(e.code)
})
window.addEventListener('keyup',e=>{
  keys.delete(e.code)
  if(!resting&&['Space','Enter'].includes(e.code)&&phase==='play'&&jumpPointer===null)go()
})
window.addEventListener('blur',()=>{jumpPointer=null;defer();voyage.blur()})
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)freeze()
  last=null
})
window.addEventListener('pagehide',()=>checkpoint())
