const drizzle={value:0}
const lens=islandLens(),sound=makeIsleAudio(),ui=islandInterface()
const pine=makeMoonPine(T,root,env),rock=makeMoonRock(T,root,env),lodge=makeMoonLodge(T,root,env),soil=wildIsland(),leaves=understory(),pier=islandPier(),bird=whiteHeron(),koi=brocade(),lotus=floatingFlowers(),bank=nearWillows()
const target=V(),water=V(),pos=V(2.2,.034,6.79),velocity=V(),pointer=new T.Vector2(),ray=new T.Raycaster(),surface=new T.Plane(up,0)
let clock=0,last=null,night=1,dusk=1,wind=.3,phase='island',lit=0,score=0,miss=0,perfect=0,best=0
let muted=false,hidden=false,zoom=false,orbit=0,focal=0,orbitTo=0,tilt=0,drag=null
let yaw=-PI/2,stroke=0,held=false,arm=-1,leap=null,post=-1,stepWake=0,lastLight=-1,releaseAt=-1
let newPhase=0,boat=0,flap=0,tip='',until=0,pat=-10
const aim=V(0,2.1,0),keys=new Set(),random=rng(3171),home=V(2.14,.433,4.384)
const tea=summerParty(),finder=hillsideCamera(),ink=fireflyInk(),voyage=moonVoyage(),trail=lanternTrail(),shower=passingShower()
const goal=()=>lotus.positions[min(lit,2)],gap=()=>hypot(pos.x-goal().x,pos.z-goal().z)
// Slow the oscillation near the useful part of each pass.
function charge(){
 if(arm<0)return 0
 const a=(clock-arm)%2.04,v=min(a,2.04-a)
 const z=v<.43?v:v<.786?.43+(v-.43)*.59:.64004+(v-.786)*.94
 return .5-.5*cos(min(.86,z)*PI/.86)
}
const minPower=()=>clamp((sqrt(19.62*(lotus.goals[min(lit,2)]-.037))-2.25)/3.24+.008)
const canJump=()=>phase==='play'&&!leap&&gap()<=1.07
const litValue=()=>clamp(lit/3)
function say(s,duration=1.38){tip=s;until=clock+duration}
function defer(){trail.release();ink.release();tea.cancel();voyage.release();held=false;arm=-1;keys.clear();drag=null}
try{best=Number(localStorage.getItem('isle.best.1'))||0}catch{}
function reset(to='play'){
 trail.clear();ink.leave(false);finder.reset();tea.clear();voyage.clear();phase=to;lit=miss=score=perfect=0;arm=post=releaseAt=-1;held=zoom=false;leap=null
 newPhase=clock;boat=flap=0;tip='';pier.clear();lotus.clear();cat.position.copy(home)
 pos.set(2.51,.04,6.64);velocity.setScalar(0);target.copy(pos);yaw=-1.65;stroke=0
 lastLight=pat=-15;tilt=focal=orbitTo=0;defer();sound.cue('tap')
}
function screen(p){
 const q=p.clone().project(cam)
 return [round((1+q.x)*innerWidth*.5),round((1-q.y)*innerHeight*.5)]
}
function bound(q){
 q.x=clamp(q.x,-5.56,5.58)
 q.z=clamp(q.z,max(4.04,5.365-.06*q.x*q.x,5.56-.87*(q.x-2.15)**2),7.77)
 q.y=0;return q
}
function pointLake(x,y){
 pointer.set(2*x/innerWidth-1,1-2*y/innerHeight)
 ray.setFromCamera(pointer,cam)
 ray.ray.intersectPlane(surface,water)
}
function steer(x,y){
 pointLake(x,y)
 const [ax,ay]=screen(goal()),[_,sy]=screen(goal().clone().addScaledVector(up,lotus.goals[min(lit,2)]))
 const r=clamp(innerWidth*.061,25,87)
 if(abs(x-ax)<r&&y>=sy-r*.66&&y<=ay+r*.77){
   // A tap on the light or its reflection aims for the edge of the lily pad.
   const dir=pos.clone().sub(goal());dir.y=0;if(dir.lengthSq()<.0001)dir.z=1
   target.copy(goal()).addScaledVector(dir.normalize(),.73)
 }else target.copy(water)
 bound(target)
}
function chargeStart(){
 if(phase!=='play'||leap)return
 held=true
 if(canJump()&&arm<0){arm=clock;sound.cue('tap',pos.x/6)}
}
function go(){
 if(!held)return
 const power=charge(),need=minPower(),near=canJump(),g=goal().clone()
 held=false;arm=-1
 if(phase!=='play'||leap)return
 const speed=2.25+power*3.24,duration=2*speed/9.81
 let offset=g.clone().sub(pos);offset.y=0
 const launch=pos.clone();launch.y=.037
 const d=offset.length(),direction=d>.16?offset.normalize():V(sin(yaw),0,cos(yaw))
 let finish=near?g.clone().addScaledVector(direction,clamp(d,.64,.96)):pos.clone().addScaledVector(V(sin(yaw),0,cos(yaw)),.34)
 bound(finish);finish.y=launch.y
 if(!near)direction.copy(finish).sub(launch).normalize()
 leap={start:clock,a:launch,b:finish,power,need,speed,duration,near,yaw:atan2(direction.x,direction.z),atTop:false,index:lit}
 velocity.setScalar(0);sound.cue('leap',pos.x/6);lens.lake.wake(pos,clock,1)
 lotus.burst(pos,clock,false,.59+.36*power)
}
function lightAtApex(){
 const p=goal(),v=leap.power
 const dist=hypot(pos.x-p.x,pos.z-p.z)
 const high=pos.y+.012>=lotus.goals[lit]&&v>=leap.need-.01
 if(leap.near&&dist<.63&&high&&v<=.87){
   const clean=abs(v-(leap.need+.87)*.5)<=.109
   let pts=clean?150:100
   if(clean)perfect++
   score+=pts;lastLight=clock
   sound.cue('light',p.x/6);lotus.burst(p.clone().addScaledVector(up,lotus.goals[lit]),clock,true)
   lens.lake.wake(p,clock,1.4);lit++
   say(lit===3?'三灯齐明 · 白鹭归山':(clean?'恰到好处':'莲灯点亮')+'　+'+pts,1.27)
   if(lit===3){
     best=max(best,score)
     try{localStorage.setItem('isle.best.1',String(best))}catch{}
   }
 }else{
   miss++
   say(!leap.near||dist>=.63?'再游近些，等光圈变金':!high?'稍早了，等白线进金区再松开':'跃得太高，下次早点松开')
 }
}
function tickFish(dt){
 let pitch=0,bank=0,effort=.15,dir=yaw
 if(leap){
  const u=clamp((clock-leap.start)/leap.duration),s=u*leap.duration
  pos.copy(leap.a).lerp(leap.b,u)
  pos.y+=s*(leap.speed-.5*9.81*s)
  pitch=Math.atan((leap.speed-9.81*s)/max(2.12,leap.a.distanceTo(leap.b)/leap.duration))*(.3+.7*soft(0,.16,u))
  bank=-.24*sin(PI*u);dir=leap.yaw;effort=.78
  if(u>=.5&&!leap.atTop){leap.atTop=true;lightAtApex()}
  if(u>=1){
   lens.lake.wake(pos,clock,1.3);sound.cue('splash',pos.x/6);lotus.burst(pos,clock,false)
   target.copy(pos);leap=null;post=clock
   if(lit===3){phase='flight';releaseAt=newPhase=clock;defer();sound.cue('release')}
  }
 }else{
  let dx=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))
  let dz=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'))
  let active=phase==='play',keyboard=dx||dz
  if(!active){
    const a=clock-newPhase
    target.set(4.92*cos(.526*a+1.12),0,6.01+.85*sin(.97*a+.76));bound(target)
    if(phase==='island'||phase==='wish')target.z=max(target.z,6.84-0.40*(target.x+2.24)**2)
  }else if(keyboard){
    target.copy(pos).addScaledVector(V(dx,0,dz).normalize(),1.36);bound(target)
  }
  const delta=target.clone().sub(pos);delta.y=0
  let dist=delta.length(),pace=min(active?4.66:2.7,dist*(active?6:2.34))
  if(active&&arm>=0)pace=min(pace,2.35)
  velocity.lerp(delta.normalize().multiplyScalar(pace),1-exp(-dt*(active?13:6.22)))
  pos.addScaledVector(velocity,dt);bound(pos)
  if(keyboard)target.copy(pos)
  if(held&&arm<0&&canJump()){arm=clock;sound.cue('tap',pos.x/6)}
  if(arm>=0&&!canJump())arm=-1
  let v=velocity.length()
  effort=arm>=0?.73+.5*charge():clamp(v/4.)
  if(v>.17)dir=atan2(velocity.x,velocity.z)
  if(canJump()&&v<.65&&gap()>.15)dir=atan2(goal().x-pos.x,goal().z-pos.z)
  let dip=post>=0?-.12*exp(-5.72*(clock-post))*sin((clock-post)*10.3):0
  pitch=dip*6+.074*sin(2*clock)
  pos.y=.035+.017*sin(4.1*clock)+dip-.047*charge()
  if(clock>=stepWake&&v>.11){
    lens.lake.wake(pos.clone().add(V(-.32*sin(yaw),0,-.32*cos(yaw))),clock,.16+.31*effort)
    stepWake=clock+.221
  }
 }
 const turn=atan2(sin(dir-yaw),cos(dir-yaw))
 yaw+=turn*(1-exp(-dt*(leap?21:10)));bank+=clamp(turn*.29,-.34,.34)
 stroke+=dt*(4.3+9.3*effort)
 koi.pose(pos,yaw,pitch,bank,stroke,effort,night,phase==='play'?1:.82)
}
function journey(t){
 if(t<=0)return home.clone()
 if(t<.55)return home.clone().lerp(env.path(1),soft(0,.55,t))
 if(t<=4.05){
   const u=1-(t-.55)/3.5,q=env.path(u)
   q.y=rock.tread(u)+.004
   return q
 }
 return env.path(0).lerp(V(.43,2.563,.09),soft(4.05,5.19,t))
}
function friends(dt){
 const since=releaseAt<0?-1:clock-releaseAt
 const fly=max(0,since-.32)
 const loc=bird.update(clock,fly,pos.x)
 if(since>=0){
  if(fly>flap&&fly<9.29){
    flap=fly+((fly>2.5&&fly<6.9)?1.13:.49);sound.cue('flap',loc.at.x/7)
  }
  if(since>=boat&&since<11.2){
    boat+=.47
    let i=floor(boat/.47)
    pier.lantern(i<4?lotus.positions[(i+2)%3]:V((i%2?1:-1)*(3.1+random()*3.33),.08,random()*7.-2),clock)
  }
  if(phase==='flight'&&since>10.29){phase='wish';sound.cue('purr');say('莲灯三盏　'+score+' 分　完美 '+perfect+' 次',2.56)}
 }
 const ctime=phase==='tea'?tea.walk:since<0?-1:since-.79
 const walking=ctime>0&&ctime<5.19&&(phase!=='tea'||tea.mode==='hike')
 let destination=journey(ctime),heading=journey(ctime+.084).sub(destination)
 let angle=walking?atan2(heading.x,heading.z):phase==='tea'&&ctime>0?.58:since<0?clamp(atan2(pos.x-home.x,pos.z-home.z)*.46,-.76,.51):-.14
 const trot=Number(walking),hop=abs(sin(ctime*12.93))*trot
 if(walking)destination.y+=.021*hop
 if(phase==='tea'&&!walking&&ctime===2.153)destination.y=rock.tread(.542,true)+.004
 let tap=clock-max(lastLight,pat)
 const jump=tap<.53?4.9*tap*(.53-tap):0
 const wave=(1-soft(.0,1.72,tap))+soft(4.94,5.51,ctime)*(1-soft(7.45,8.21,ctime))
 cat.position.copy(destination);cat.position.y+=jump
 cat.rotation.y+=atan2(sin(angle-cat.rotation.y),cos(angle-cat.rotation.y))*(1-exp(-dt*10))
 body.position.y=.005*sin(2.67*clock)+.016*hop
 body.rotation.z=.062*trot*sin(13.3*ctime)+.014*sin(clock*2.7)
 head.rotation.y=.23*sin(1.16*clock)+.134*wave
 head.rotation.z=.083*sin(.94*clock)-.127*wave
 head.rotation.x=walking?-.18:.07+.091*sin(1.81*clock)-.29*wave
 parts.eyes.scale.y=1-.969*exp(-1*(((clock%3.83)-1.74)/.092)**2)
 parts.tail.rotation.y=-.41+.442*sin(2.62*clock)+.34*trot
 parts.pawL.rotation.x=.65*trot*sin(12.93*ctime)+.94*wave
 parts.pawR.rotation.x=-.65*trot*sin(12.93*ctime)
 parts.pawL.rotation.z=wave*(-1.13+.32*sin(14.21*clock))
 parts.hindL.rotation.x=parts.pawR.rotation.x*.6;parts.hindR.rotation.x=trot*.5*sin(12.93*ctime)
 role.position.copy(cat.position).add(V(.52,.622,.722))
 if(phase==='tea')tea.pose()
 kitten.step(dt,clock)
 return loc
}

function frame(dt,loc){
 const aspect=cam.aspect
 const def=V(2.08,10.02,20.84),middle=V(.042,2.04,0)
 const again=phase==='island'||phase==='wish'
 const k=again?1-exp(-3.23*dt):1-exp(-5.66*dt)
 orbit=damp(orbit,orbitTo,6.12,dt)
 let fov=33.74-focal*9.35,aperture=.52,fit=1.46
 if(phase==='trail'){
  ;[fov,aperture,fit]=trail.camera(def,middle)
 }else if(phase==='roam'){
  ;[fov,aperture,fit]=voyage.free.camera(def,middle)
 }else if(phase==='ferry'){
  ;[fov,aperture,fit]=voyage.camera(def,middle)
 }else if(phase==='tea'){
  ;[fov,aperture,fit]=tea.shot(def,middle)
 }else if(phase==='play'){
  def.set(.38,7.31,14.84);middle.set(.04,.59,4.68)
  fov=37.6;aperture=.64;fit=1.48
 }else if(phase==='flight'){
  const t=clock-releaseAt
  let swoop=1-soft(2.67,4.31,t),visit=soft(5.72,7.68,t)*(1-soft(8.21,10.41,t))
  const sweep=V(4.08*sin(t*.69),10.08,20.86)
  const near=V(loc.at.x*.84+1.63,5.12+.77*loc.at.y,loc.at.z*.84+10.6)
  def.copy(sweep).lerp(near,swoop).lerp(V(2.38,4.83,9.37),visit)
  middle.y=2.83
  middle.lerp(loc.at,swoop*.83).lerp(V(.55,3.24,-.19),visit)
  fov=34.6-8.12*swoop-8.43*visit;fit=1.24
  aperture=.44+.62*swoop
 }else{
  if(ink.drawn&&!zoom){def.set(1.86,8.97,21.1);middle.set(.554,2.568,-.21)}
  if(zoom){def.set(2.78,5.77,10.95);middle.set(.33,3.743,-.52);fov=26.4-6.5*focal;fit=1.22;aperture=.83}
  def.sub(middle).applyAxisAngle(east,tilt).applyAxisAngle(up,orbit).add(middle)
 }
 ;[fov,aperture,fit]=ink.active?ink.camera(def,middle):finder.camera(def,middle,fov,aperture,fit)
 const adapted=2*Math.atan(Math.tan(fov*PI/360)*max(1,fit/aspect))*180/PI
 const ease=last===null||clock===0?1:k
 cam.position.lerp(def,ease);aim.lerp(middle,ease)
 cam.fov=lerp(cam.fov,adapted,ease)
 cam.lookAt(aim);cam.updateProjectionMatrix();cam.updateMatrixWorld()
 return aperture
}
function show(){
 const [tx,ty]=screen(goal()),[fx,fy]=screen(pos)
 const ready=canJump(),charging=arm>=0,power=charge(),low=minPower()
 let advice=leap?'锦鲤跃水':charging?(power>=low&&power<=.87?'现在松开！':power>.87?'等白线回到金区':'进入金区时松开'):ready?'按住左键或空格，金区松开':held?'保持按住，游向星光':'移向星光，靠近后按住　·　也可用 WASD 与空格'
 if(innerWidth<590&&!ready&&!leap)advice='按住星光游近，白线进金区时松开'
 if(matchMedia('(pointer:coarse)').matches&&ready&&!charging)advice='按住星光，金区松开'
 ui.view({phase,lit,score,best,tip:clock<until?tip:'',ready,charging,power,low,advice,zoom,day:dusk===0,muted,hidden})
 const state={phase,rain:drizzle.value,lit,miss,perfect,score,best,tx,ty,fx,fy,x:pos.x,z:pos.z,height:pos.y,gap:gap(),time:clock,low,charge:power,armed:charging,air:!!leap,lamps:pier.lanterns.length,night,zoom,muted,hidden,cat:cat.position.y,flight:releaseAt>=0?clock-releaseAt:-1}
 tea.view();finder.show();voyage.show();trail.show()
 for(const [k,v] of Object.entries(state))ui.box.dataset[k]=typeof v==='number'?String(round(v*1000)/1000):v
}
function step(now){
 const dt=last===null?0:clamp((now-last)/1000,0,.091)
 clock+=dt;last=now;wind=.349+.144*cos(.82*clock)+.094*sin(1.172*clock)
 night=damp(night,dusk,2.47,dt)
 tickFish(dt);tea.tick(dt)
 const loc=friends(dt)
 voyage.update(dt);trail.tick(dt)
 const aperture=frame(dt,loc),achieved=phase==='trail'?trail.progress:phase==='tea'?tea.count:phase==='ferry'?voyage.state.count/8:litValue()
 ink.tick();moths.tick(clock,night,tea.mode,tea.walk,tea.final)
 for(const obj of [pine,rock,lodge,leaves,pier,bank])obj.update?.(clock,night,wind,achieved)
 relight(clock,night,wind,achieved)
 role.intensity=1;tea.lightScene();trail.relume()
 if(phase==='roam')role.intensity=.265+.379*night
 if(phase==='ferry')role.intensity=.279+.346*night+.48*voyage.state.pop
 if(phase!=='tea')rim.intensity+=.278*night
 lotus.update(clock,night,lit,phase==='play'&&!leap,gap(),arm>=0,charge())
 shower.update(dt);sound.step(clock,night,wind)
 lens.paint(clock,night,wind,aim,phase==='roam'?cam.position.distanceTo(voyage.free.state.at)+1.09:phase==='ferry'?cam.position.distanceTo(voyage.state.at):cam.position.distanceTo(aim),aperture)
 show();$('status').hidden=true;requestAnimationFrame(step)
}
function save(){
 cv.toBlob(b=>{
  if(!b)return
  const a=document.createElement('a');a.download='栖月屿-'+Date.now()+'.png'
  a.href=URL.createObjectURL(b);a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),4500)
  say('已拍下此刻',1.28)
 })
}
function act(a){
 sound.enable()
 if(a==='reset'&&phase==='trail'){trail.start();return}
 if(a==='roam'||(a==='reset'&&phase==='roam')){voyage.free.start();return}
 if(a==='sail'||(a==='reset'&&phase==='ferry')){voyage.start();return}
 if(a==='mute'){muted=sound.mute(!muted);if(!muted)sound.cue('tap')}
 if(a==='again')tea.replay()
 if(a==='tea'||(a==='reset'&&phase==='tea'))tea.start()
 else if(a==='play'||a==='reset')reset()
 if(a==='home')reset('island')
 if(a==='shower')shower.toggle()
 if(a==='time'){dusk=1-dusk;sound.cue('tap')}
 if(a==='zoom'&&phase!=='roam'&&phase!=='ferry'&&phase!=='play'&&phase!=='flight'&&(phase!=='tea'||tea.end)){
  finder.reset();zoom=!zoom;orbitTo=zoom?0:.031;tilt=focal=0;sound.cue('tap')
 }
 if(a==='ink')ink.enter()
 if(a==='film')finder.toggle()
 if(a==='scene')finder.pick(1)
 if(a==='record')finder.record()
 if(a==='photo')save()
 if(a==='hide'||a==='back')hidden=!hidden
 if(a==='open')crossTo('#home')
 if(a==='bell')crossTo('#bell')
}
ui.bind(act)
cv.oncontextmenu=e=>e.preventDefault()
cv.onpointerdown=e=>{
 if(e.button!==0||!e.isPrimary)return
 sound.enable()
 cv.setPointerCapture(e.pointerId)
 if(phase==='trail'){trail.down(e);return}
 if(ink.active){ink.down(e);return}
 if(phase==='roam'){voyage.free.downAt(e);return}
 if(phase==='ferry'){voyage.dragStart(e);return}
 if(phase==='tea'&&!tea.end)tea.press(e.pointerId,e.clientX,e.clientY)
 else if(phase==='play'){
  if(!leap){steer(e.clientX,e.clientY);chargeStart()}
 }else drag={x:e.clientX,y:e.clientY,a:orbitTo,h:tilt}
}
cv.onpointermove=e=>{
 if(!e.isPrimary)return
 if(phase==='trail'){trail.look(e);return}
 if(ink.active){ink.drag(e);return}
 if(phase==='roam'){voyage.free.look(e);return}
 if(phase==='ferry'){voyage.dragMove(e);return}
 if(phase==='play'){
   if(!leap&&(e.pointerType==='mouse'||held))steer(e.clientX,e.clientY)
 }else if(drag){
   orbitTo=drag.a-(e.clientX-drag.x)*.0061
   tilt=clamp(drag.h+(e.clientY-drag.y)*.0023,-.7,.176)
 }
}
cv.onpointerup=e=>{
 if(!e.isPrimary)return
 if(phase==='trail'){trail.drop(e);return}
 if(ink.active){ink.release();return}
 if(phase==='roam'){voyage.free.letGo(e);return}
 if(phase==='ferry'){voyage.drop();voyage.command('up',e.pointerId);return}
 if(phase==='tea'&&!tea.end)tea.drop(e.pointerId)
 else if(phase==='play')go()
 else if(drag&&hypot(e.clientX-drag.x,e.clientY-drag.y)<9){
   const [cx,cy]=screen(cat.position.clone().add(V(0,.31,0)))
   if(hypot(e.clientX-cx,e.clientY-cy)<45){
     pat=clock;sound.cue('purr')
     if(phase==='island')say('点萤火茶会，陪栗子上山')
   }else{
     pointLake(e.clientX,e.clientY);water.x=clamp(water.x,-8,8);water.z=clamp(water.z,-6,9)
     if(env.edge(water.x,water.z)<1.02){water.z=5.64}
     lens.lake.wake(water,clock,.92)
     if(phase==='wish'||phase==='flight'||phase==='tea'){pier.lantern(water,clock);sound.cue('release',water.x/8)}
     else sound.cue('splash',water.x/8)
   }
 }
 drag=null
}
cv.onpointercancel=defer
cv.onwheel=e=>{
 if(ink.active)return
 if(phase==='trail'){trail.zoomBy(e);return}
 if(phase!=='island'&&phase!=='wish'&&!tea.end)return
 e.preventDefault();focal=clamp(focal-e.deltaY*.00172,-.93,1.71)
}
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return
 if(e.target.matches('button')&&['Space','Enter'].includes(e.code))return
 if(e.repeat)return
 if(ink.active){e.preventDefault();ink.key(e.code);return}
 if(e.code==='KeyL'){act('shower');return}
 if(trail.key(e)||voyage.free.key(e)||voyage.key(e))return
 if(phase==='tea'&&!tea.end){
    if(['Digit1','Digit2','Digit3','Numpad1','Numpad2','Numpad3'].includes(e.code)){sound.enable();tea.hit(Number(e.code.slice(-1))-1);return}
    if(e.code==='KeyQ'){tea.replay();return}
    if(e.code==='Space'){e.preventDefault();tea.press('key');return}
    if(e.code==='KeyA'||e.code==='KeyD')return
 }
 const action={KeyY:'roam',KeyN:'sail',KeyG:'ink',KeyK:'film',KeyC:'scene',KeyB:'record',KeyF:'tea',KeyM:'mute',KeyR:'reset',KeyJ:'bell',KeyP:'photo',KeyT:'time',KeyV:'hide',KeyZ:'zoom',KeyH:'open',Escape:'home'}[e.code]
 if(action){act(action);return}
 if(e.code==='Enter'&&(phase==='island'||phase==='wish')){act('play');return}
 if(e.code==='Space'){
   e.preventDefault();sound.enable()
   if(phase==='play')chargeStart()
   else if(phase==='island')reset()
   else if(phase==='wish'){pier.lantern(V(random()*10-5,.081,5.6),clock);sound.cue('release')}
 }
 if(phase==='play')keys.add(e.code)
 else if(e.code==='KeyA'||e.code==='KeyD')orbitTo+=e.code==='KeyA'?-.39:.39
})
window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Space'){if(phase==='tea')tea.drop('key');else go()}})
window.addEventListener('blur',()=>{defer();voyage.blur()})
document.addEventListener('visibilitychange',()=>{sound.fade(document.hidden?1:0);last=null;defer();if(document.hidden)voyage.blur()})
cat.position.copy(home);cat.rotation.y=-.51;target.copy(pos)
trail.prepare();lens.prepare();sound.prepare()
requestAnimationFrame(step)
