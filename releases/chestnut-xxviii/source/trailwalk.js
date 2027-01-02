// Lantern walk. All positions, animation, picking and lamp controls are shared
// by desktop and touch. The boat and pier coexist in a single WebGL scene.
function lanternTrail(){
 const map=stairSurvey(),vessel=voyage.ship
 const panel=trailPanel(command,rotate,travel)
 const wrap=a=>atan2(sin(a),cos(a))
 const homePort=V(2.14,0,6.696),berth=V(sin(.062)*11.21,0,cos(.062)*11.21)
 const makeBoat=()=>({at:homePort.clone(),head:PI,speed:0,vx:0,travel:false,pop:0})
 const walkKey=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowRight','ArrowLeft','ShiftLeft','ShiftRight']
 const names=['荷','蝶','月'],contacts=new Map(),fields=['trailMode','lights','walkM','walkU','stepX','stepY','stepZ','side','walkSpeed','walkLen','trailView','nearLamp','rotation','matched','tries','pilgrim','lampLaunch','lanternEnd','onBoat','boatX','boatZ','heroX','heroY','lampX','lampY','trailPause','trailEvents']
 let g=null,character=null,garden=null,festival=null,drag=null,returning=false,remember=null,shipTrack=null
 const hint=(s,d=1.31)=>{g.msg=s;g.until=clock+d}
 function release(){
    contacts.clear();panel.reset();drag=null
    if(g){if(g.auto!==null)g.auto=null;g.speed=0;g.roll=0}
 }
 function clear(){
    returning=false
    if(g){character.hide();garden.hide();festival.hide();cat.rotation.set(0,0,0,'XYZ');parts.pawR.rotation.z=0;g=null}
    shipTrack=null;drag=null;contacts.clear();panel.clear()
    for(const n of fields)delete ui.box.dataset[n]
 }
 function prepare(){
   if(garden)return
   garden=makeTrailGarden();character=makeTrailCat();festival=lakeFestival();festival.hide()
 }
 function start(incoming=null){
   sound.enable()
   const memo=incoming?remember:null
   if(!incoming)remember=null
   reset('trail');hidden=false
   prepare()
   g={mode:incoming?'landing':'walk',s:0,lane:0,stride:0,speed:0,roll:0,facing:1,theta:-.32,lit:memo?.lit||0,near:-1,top:false,auto:null,
     started:clock,mark:clock,pause:false,view:0,xorbit:0,height:0,camPull:1,forward:0,
     spin:0,turn:0,bad:0,solved:0,won:memo?.won||false,rounds:memo?.rounds||0,
     burst:-1,success:-20,landed:-20,steps:0,nextFoot:.18,voice:-5,miss:memo?.miss||0,action:-10,zoom:0,choice:-1,slip:0,
     boat:makeBoat(),yawSpeed:0,at:map.sample(0).p,msg:'',until:0,lastT:0,pathAngle:0,
     history:memo?.history.slice()||[],fired:0,leaving:false}
   cat.rotation.order='YXZ'
   if(incoming){
     shipTrack=incoming
     g.boat.at.copy(incoming.at);g.boat.head=incoming.head
     g.theta=incoming.head;g.mark=clock
     sound.cue('oar')
   }
 }
 function register(type){
   g.history.push([type,round((clock-g.started)*1000)/1000,round(g.s*1000)/1000,g.lit,g.turn,g.miss])
 }
 function goDock(){
   if(phase!=='roam'||voyage.free.bookOpen)return
   if(returning){returning=false;voyage.free.flag();return}
   returning=true;voyage.free.choose(0)
 }
 function board(){
   if(g.mode!=='walk')return
   if(g.s>.016){
     g.leaving=true;g.auto=0;hint('沿原路返回渡口')
     return
   }
   release();keys.clear()
   g.mode='board';g.mark=clock;g.leaving=false;g.xorbit=g.height=0;g.camPull=1;g.view=0
   register('board');sound.cue('leap')
 }
 function openWater(){
   const at=berth.clone(),head=atan2(berth.x-homePort.x,berth.z-homePort.z)+PI
   remember={lit:g.lit,won:g.won,rounds:g.rounds,miss:g.miss,history:g.history}
   voyage.free.start({at,head})
 }
 function onLand(){
   g.mode='walk';g.mark=clock;g.landed=clock;g.boat=makeBoat();g.s=0;g.theta=PI;g.xorbit=g.height=0;g.facing=1
   g.at.copy(map.sample(0).p);shipTrack=null
   keys.clear();sound.cue('step');register('land')
 }
 function transfer(dt){
   let boat=g.boat,age=clock-g.mark
   if(g.mode==='landing'){
      let h=shipTrack,m=soft(.64,3.71,age),dx=h.at.x-homePort.x,dz=h.at.z-homePort.z
      let heading=atan2(dx,dz),head=h.head+wrap(heading-h.head)*soft(0,.888,age)
      boat.head=head+wrap(PI-head)*soft(2.75,3.77,age)
      boat.at.copy(h.at).lerp(homePort,m)
      boat.travel=m>0&&m<1;boat.speed=hypot(dx,dz)*6*clamp((age-.64)/3.07)*clamp((3.71-age)/3.07)/3.07
      if(age>3.92){g.mode='hop';g.mark=clock;age=0;sound.cue('leap')}
   }
   if(g.mode==='depart'){
      let m=soft(.12,3.33,age),dx=berth.x-homePort.x,dz=berth.z-homePort.z
      boat.head=PI+atan2(dx,dz)*soft(0,.89,age)
      boat.at.copy(homePort).lerp(berth,m);boat.travel=m>0&&m<1;boat.speed=hypot(dx,dz)*6*clamp((age-.12)/3.21)*clamp((3.33-age)/3.21)/3.21
      if(age>3.39){openWater();return true}
   }
   let keep=g.mode==='walk'||g.mode==='puzzle'||g.mode==='ending'||g.mode==='release'
   if(keep){
      vessel.pose(clock,dt,boat)
      return false
   }
   vessel.pose(clock,dt,boat)
   if(g.mode==='landing'||g.mode==='depart'){
     character.hide()
     g.at.copy(cat.position);g.theta=cat.rotation.y
     return true
   }
   const on=g.mode==='board',u=clamp(age/.825),step=on?u:1-u
   const from=map.sample(0).p,to=cat.position.clone()
   g.at.copy(from).lerp(to,step)
   g.at.y+=.571*4*u*(1-u)
   g.theta+=wrap((on?0:PI)-g.theta)*(1-exp(-13*dt))
   pose(dt,0,4*u*(1-u))
   if(u>=1){
     if(on){g.mode='depart';g.mark=clock;sound.cue('oar')}
     else onLand()
   }
   return true
 }
 function travel(sign,id){
    if(!g)return
    if(id===null)contacts.clear()
    else if(!sign)contacts.delete(id)
    else if(g.mode==='walk'){g.auto=null;g.leaving=false;contacts.set(id,sign)}
 }
 function setAuto(s){
    if(g.mode!=='walk')return
    g.auto=clamp(s,0,map.lamps[g.lit]??map.length)
    g.leaving=false;g.until=0;keys.clear();contacts.clear()
 }
 function next(){setAuto(map.lamps[g.lit]??map.length)}
 function rotate(delta){
    if(!g||g.mode!=='puzzle')return
    g.turn+=delta;g.until=0;g.solved=g.turn%12===0?clock:0
    sound.cue(g.solved?'glow':'ratchet',delta>0?.34:-.34)
    register('twist')
 }
 function openDial(){
    if(g.near<0||g.lit>=3||g.mode!=='walk')return
    g.mode='puzzle';g.turn=g.spin=[-2,3,-4][g.lit];g.xorbit=g.height=0;g.camPull=1;g.pause=false
    g.mark=clock;g.auto=null;g.leaving=false;g.until=0;g.bad=0;g.solved=0;g.zoom=0
    g.speed=0;g.roll=0;keys.clear();contacts.clear();drag=null
    register('open')
    sound.cue('china')
 }
 function light(){
   if(g.turn%12!==0){
     g.bad++;g.miss++;register('wrong')
     let turns=((g.turn%12)+12)%12
     hint((turns>6?'向右 ':'向左 ')+min(turns,12-turns)+' 格，菱形对准上方金标',2.4)
     sound.cue('tap');return
   }
   let i=g.lit
   g.burst=i;g.success=g.action=clock
   g.lit++;g.mode='walk';g.mark=clock;g.speed=0;g.spin=g.turn;g.near=-1;g.facing=1;g.nextFoot=g.stride+.11
   keys.clear();contacts.clear();panel.reset()
   hint(['荷灯亮了　·　去找蝶灯','蝶灯亮了　·　向上找月灯','三灯齐明　·　走进月阁'][i],1.58)
   sound.cue('light',.33*(i-1));register('light')
 }
 function launch(){
   if(!g.top||g.lit!==3)return
   g.mode='release';g.mark=clock;g.fired=0;g.won=true;g.rounds++
   g.xorbit=0;g.height=0;g.camPull=1;g.view=0;g.action=clock;g.speed=0;keys.clear();contacts.clear();g.auto=null;g.until=0
   sound.cue('release');register('wish')
 }
 function toEnding(){
    g.mode='ending';g.mark=clock;g.xorbit=0;g.height=0;g.camPull=1;g.until=0
    register('finish');sound.cue('purr')
 }
 function command(id){
   if(id==='begin'){start();return}
   if(id==='arrive'){goDock();return}
   if(!g)return
   if(id==='skip'){
      if(g.mode==='release'){while(g.fired<18)sendLight();toEnding()}
      else if(g.mode==='depart'||g.mode==='board')openWater()
      else if(g.mode==='hop'||g.mode==='landing')onLand()
      return
   }
   if(id==='souvenir'){save();return}
   if(id==='back'){
      if(g.mode==='puzzle'||g.mode==='ending'){
         g.mode='walk';g.until=0;g.mark=clock;g.xorbit=g.height=0;g.camPull=1;keys.clear();panel.reset()
      }else reset('island')
      return
   }
   if(id==='view'){
     g.view=(g.view+1)%3;g.xorbit=g.height=0;g.camPull=1;sound.cue('tap')
     return
   }
   if(id==='launch'){board();return}
   if(id==='next'){next();return}
   if(id==='last'){setAuto(0);return}
   if(id!=='set'&&id!=='use')return
   if(g.mode==='puzzle')light()
   else if(g.mode==='ending')command('back')
   else if(g.mode==='walk'){
      if(g.near>=0)openDial()
      else if(g.auto!==null){g.auto=null;g.leaving=false;g.speed=0}
      else if(g.top&&g.won)setAuto(0)
      else if(g.top&&g.lit===3)launch()
      else if(g.won&&g.s<.54)start()
      else if(g.won)setAuto(0)
      else next()
   }
 }
 function key(e){
    let c=e.code
    if(phase==='roam'&&c==='KeyE'){goDock();e.preventDefault();return true}
    if(phase==='island'&&c==='KeyE'){command('begin');e.preventDefault();return true}
    if(!g)return false
    if(['KeyP','KeyT','KeyM','KeyV','KeyF','KeyN','KeyH','KeyJ'].includes(c))return false
    e.preventDefault()
    if(c==='Escape'){command('back');return true}
    if(c==='KeyR'){start();return true}
    if(c==='Space'||c==='Enter'){command('use');return true}
    if(g.mode==='puzzle'){
       if(c==='ArrowRight'||c==='KeyD')rotate(1)
       if(c==='ArrowLeft'||c==='KeyA')rotate(-1)
       return true
    }
    if(g.mode==='walk'){
      if(c==='KeyC')command('view')
      else if(c==='KeyE'||c==='KeyY')board()
      else if(walkKey.includes(c)){
         g.auto=null;g.leaving=false;keys.add(c)
      }
    }
    return true
 }
 function down(e){if(g&&(g.mode==='walk'||g.mode==='ending'))drag={x:e.clientX,y:e.clientY,angle:g.xorbit,d:g.height,id:e.pointerId}}
 function look(e){
    if(!g||!drag||e.pointerId!==drag.id)return
    let end=g.mode==='ending'
    g.xorbit=clamp(drag.angle-(e.clientX-drag.x)*.008,end?-TAU:-1.06,end?TAU:1.06)
    g.height=clamp(drag.d+(e.clientY-drag.y)*.006,-.56,1.39)
 }
 function drop(e){
    if(!g||!drag||drag.id!==e.pointerId)return
    let d=drag;drag=null
    if(hypot(e.clientX-d.x,e.clientY-d.y)>9||g.mode!=='walk')return
    g.xorbit=d.angle;g.height=d.d
    const dist=p=>{let [x,y]=screen(p);return hypot(x-e.clientX,y-e.clientY)}
    if(g.near>=0&&dist(garden.spots[g.near])<max(45,min(innerWidth,innerHeight)*.126)){openDial();return}
    if(g.top&&dist(g.at.clone().addScaledVector(up,.41))<96){launch();return}
    if(g.s<.54&&dist(g.boat.at.clone().addScaledVector(up,.6))<76){board();return}
    let closest=Infinity,at=0
    for(let n=0;n<=80;n++){
       const s=map.length*n/80,p=map.sample(s).p
       const dx=dist(p)
       if(dx<closest){closest=dx;at=s}
    }
    if(g.lit<3&&dist(garden.spots[g.lit])<89)next()
    else if(closest<max(59,innerHeight*.14))setAuto(at)
    else if(g.lit<3||!g.won)next()
 }
 function zoomBy(e){if(g){g.camPull=clamp(g.camPull+e.deltaY*.00095,.76,1.55);e.preventDefault()}}
 function pose(dt,climb,air=0){
    cat.position.copy(g.at);cat.rotation.set(0,g.theta,0,'YXZ')
    const since=clock-g.success,flower=g.mode==='release'?clock-g.mark:-2
    let act=g.mode==='puzzle'?.44+.12*sin(clock*3):clamp(sin(PI*clamp(since/1.01)))+.83*sin(PI*clamp(flower/1.38))
    if(g.mode==='ending')act=0
    character.pose(dt,{t:clock,night,act,celebrate:clamp(sin(PI*clamp((flower-.6)/1.4))+.61*sin(PI*clamp((since-.34)/.91))),air,
       turn:g.yawSpeed,speed:abs(g.speed),climb,stride:g.stride,floor:map.floorY})
 }
 function walk(dt){
   const puzzle=g.mode==='puzzle',walk=g.mode==='walk'&&clock-g.success>.56,held=(a,b)=>keys.has(a)||keys.has(b)
   const intent=clamp(Number(held('KeyW','ArrowUp'))-Number(held('KeyS','ArrowDown'))+[...contacts.values()].reduce((a,b)=>a+b,0),-1,1)
   const hor=Number(held('KeyD','ArrowRight'))-Number(held('KeyA','ArrowLeft'))
   let cap=map.lamps[g.lit]??map.length,prior=g.s,dx=walk?intent:0
   if(walk&&g.auto!==null)dx=clamp((g.auto-g.s)*6.34,-1,1)
   if(walk&&dx!==0)g.facing=dx<0?-1:1
   const rate=held('ShiftLeft','ShiftRight')?1.65:1.048
   let remain=dt
   while(remain>.00001){
     const tick=min(remain,1/125);remain-=tick
     g.speed=damp(g.speed,dx*rate,13.23,tick)
     let step=g.s+g.speed*tick
     if(g.auto!==null&&abs(g.auto-step)<.015){
       step=g.auto;g.auto=null;g.speed=0;dx=0
     }
     if(step>=cap||step<=0){g.speed=0;g.auto=null}
     g.s=clamp(step,0,cap)
     let width=.158-.102*soft(map.top-.07,map.length-.43,g.s)
     g.roll=damp(g.roll,walk?hor*.41:0,14,tick)
     g.lane=clamp(g.lane+g.roll*tick,-width,width)
     if(!hor&&(abs(g.speed)>.2||puzzle))g.lane=damp(g.lane,0,1.2,tick)
   }
   if(g.leaving&&g.s<.014&&walk){g.s=0;g.speed=0;board();return}
   g.stride+=abs(prior-g.s)
   let q=map.sample(g.s,g.lane)
   g.at.copy(q.p);g.u=q.u
   g.top=g.s>map.length-.224;g.near=g.lit<3&&abs(g.s-cap)<.234?g.lit:-1
   if(g.near>=0&&g.near!==g.choice){
     g.choice=g.near;sound.cue('glow',.26);register('near')
   }
   if(g.s<cap-.71)g.choice=-1
   let heading=q.yaw+(g.facing<0?PI:0)
   if(abs(g.speed)<.09){
     if(g.top)heading=.264
     else if(g.near>=0){
       const pt=garden.spots[g.near]
       const angle=atan2(pt.x-g.at.x,pt.z-g.at.z)
       const steer=[.07,.98,.48][g.near]
       heading=steer+.089*wrap(angle-steer)
     }else if(g.s<.43)heading=-.408
     else if(clock-g.success<1.27)heading=[-.064,.974,.31][g.burst]
   }
   const d=wrap(heading-g.theta)
   g.yawSpeed=damp(g.yawSpeed,clamp(d*9,-5,5),12,dt)
   g.theta+=d*(1-exp(-dt*(abs(g.speed)<.09?6.21:13.91)))
   if(g.stride>g.nextFoot&&abs(g.speed)>.042){
      g.nextFoot=g.stride+.253;g.steps++
      sound.cue(g.s<map.bottom||g.s>map.top?'step':'stone',sin(q.yaw)*.36)
   }
   g.spin=damp(g.spin,g.turn,17.3,dt)
   g.zoom=damp(g.zoom,puzzle?1:0,7.25,dt)
   const stair=g.s>map.bottom&&g.s<map.top
   const climb=stair?g.facing*soft(.025,.3,abs(g.speed)):0
   pose(dt,climb)
 }
 function sendLight(){
    const i=g.fired++,angle=i*2.39996+.19
    const r=i<5?3.05:i%3?7.98:6.36
    const p=V(sin(angle)*r,i<5?1.891:.05,cos(angle)*r*.855-1.01)
    pier.lantern(p,clock)
    if(i%4===1)sound.cue('flap',sin(angle)*.6)
 }
 function tick(dt){
    if(returning&&phase==='roam'){
       const at=voyage.free.state
       if(!at||voyage.free.intention!==0){returning=false;return}
       if(at.at.distanceTo(berth)<.42&&at.speed<.16){
          const data={at:at.at.clone(),head:at.head}
          start(data);returning=false
       }
    }
    if(!g)return
    if(!transfer(dt))walk(dt)
    if(!g)return
    let age=clock-g.mark
    if(g.mode==='release'){
       g.lastT=age
       while(g.fired<32&&age>.49+g.fired*.218)sendLight()
       if(age>8.27)toEnding()
    }
    const lit=g.lit,show=g.mode==='release'||g.mode==='ending'
    if(g.mode==='ending')g.lastT=8.27+clock-g.mark
    garden.update(dt,{t:clock,night,lit,near:g.near,power:g.mode==='puzzle'?1-abs(sin(g.spin*PI/12)):0,burst:g.burst,age:clock-g.success,final:show?soft(0,1.81,g.lastT):0,catPos:g.at})
    festival.update(dt,g,garden.spots[g.burst],g.lastT)
 }
 function relume(){
   if(!g)return
   role.color.set(0xffb55f)
   role.intensity=.15+.396*night+.14*sin(PI*clamp((clock-g.success)/.84))
   const inside=soft(map.top+.29,map.length-.29,g.s)
   stove.intensity*=1-.925*inside
   door.intensity*=1-.64*inside
   if(g.mode==='release')stove.intensity+=.091+.077*sin(clock*2.3)
 }
 function camera(eye,center){
    if(!g)return [37,.38,1.27]
    const portrait=cam.aspect<.9
    let h=g.s,high=soft(map.top-.63,map.length-.32,h),puzzle=g.zoom,age=clock-g.mark
    let angle=lerp(-.307,.121,soft(.16,map.bottom+.83,h))+.759*soft(map.lamps[0]+.098,map.lamps[1]+.04,h)
    angle=lerp(angle,.093,high)
    let elevation=lerp(.379,.616,soft(.23,map.bottom,h))+.037*sin(h*1.369)
    let distance=lerp(3.39,3.474,soft(0,map.bottom,h)),fov=38.73,focus=.44
    let fit=1.065
    if(g.view===1){
       distance=3.018;angle+=.156;elevation-=.112;fov=35.21
    }else if(g.view===2){distance=6.84;angle-=.113;elevation=.776;fov=41.24;focus=.318;fit=1.29}
    elevation=lerp(elevation,.231,high)
    distance=lerp(distance,g.view===2?4.93:3.17,high)
    center.copy(g.at);center.y+=.477
    let ahead=map.sample(min(map.length,h+.467)).p
    center.x=lerp(center.x,ahead.x,.18);center.z=lerp(center.z,ahead.z,.18)
    center.y+=.122*soft(.26,1.54,h)*(1-high)
    let idx=g.near>=0?g.near:(clock-g.success<1.21?g.burst:-1)
    if(idx>=0){
       let weight=g.near>=0?.295:lerp(.295,0,soft(.57,1.21,clock-g.success))
       center.lerp(garden.spots[idx],weight+puzzle*.114)
    }
    let close=soft(map.length-1.25,map.length-.1,g.s)
    center.y+=.121*close
    distance=lerp(distance,portrait?3.9:3.528,puzzle)
    let compact=lerp(1,.71,high)
    angle+=g.xorbit*compact*(1-puzzle)
    if(h<2.46&&g.view!==2)angle=min(angle,lerp(.138,.61,soft(1.44,2.46,h)))
    elevation=clamp(elevation+g.height*.458*(1-puzzle),high>.7?.033:.222,high>.6?.269:1.16)
    if(high>.61)angle=clamp(angle,-.31,.35)
    distance*=lerp(g.camPull,1,puzzle)
    const rel=(a,l,d)=>V(d*sin(a)*cos(l),d*sin(l),d*cos(a)*cos(l))
    // Offset both ends of the boom to reserve space for the paper puzzle.
    const puzzlePan=portrait?V(0,-.817,.05):V(cos(angle),0,-sin(angle)).multiplyScalar(clamp(cam.aspect*.465,.59,1.451))
    center.addScaledVector(puzzlePan,puzzle)
    eye.copy(center).add(rel(angle,elevation,distance))
    if(['boarding','board','landing','hop','depart'].includes(g.mode)){
       const p=g.boat.at
       let shift=soft(7.03,11.22,p.z)
       let jump=g.mode==='hop'?soft(.03,.825,age):g.mode==='board'?1-soft(.0,.825,age):0
       let sw=1-jump
       center.copy(p).lerp(V(2.14,0,4.58),.372)
       center.z=lerp(5.531,p.z-.82,shift);center.x=lerp(2.14,p.x,shift)
       if(portrait){center.x=lerp(center.x,p.x,.74);center.z=lerp(center.z,p.z-.265,.702)}
       center.y=lerp(.73,1.22,shift)
       center.lerp(V(2.14,.925,4.63),jump)
       eye.copy(center).add(rel(lerp(1.019,.089,shift),lerp(.321,.255,shift),lerp(4.438,7.61,shift)))
       return [lerp(39,49,shift),.3,1.12]
    }
    if(g.mode==='release'||g.mode==='ending'){
       let u=g.lastT,ease=soft(1.27,5.21,u),drift=soft(4.,11.,u)
       let view=V(.42,2.392,-.41),far=V(.29,2.252,.183)
       center.lerp(view,soft(.585,3.24,u)).lerp(far,drift)
       let az=.208+.4*sin(u*.345-1.31)+g.xorbit
       let swing=rel(az,clamp(.321+drift*.069+.232*g.height,.158,1.03),lerp(17.26,22.05,drift)*g.camPull)
       const beyond=far.clone().add(swing)
       // First move into the open bay. Only then rise above the tiled eaves.
       eye.lerp(V(.92,3.72,5.41),soft(.37,1.69,u)).lerp(beyond,ease)
       fov=lerp(38.73,35.3,ease);fit=lerp(1.16,1.51,ease);focus=.361
    }
    return [fov,focus,fit]
 }
 function show(){
   panel.render(g)
   const title=returning?'取消靠岸':'靠岸'
   if($('tl-land').textContent!==title)$('tl-land').textContent=title
   if(!g)return
   const p=screen(cat.position.clone().addScaledVector(up,.42))
   const spot=g.near>=0?screen(garden.spots[g.near]):[-1,-1]
   const values=[g.mode,g.lit,g.s,g.u??1.3,g.at.x,g.at.y,g.at.z,g.lane,g.speed,map.length,g.view,g.near,g.turn,Number(g.turn%12===0),g.miss,g.steps,g.fired,Number(g.won),Number(['landing','depart'].includes(g.mode)),g.boat.at.x,g.boat.at.z,...p,...spot,Number(g.auto!==null),JSON.stringify(g.history)]
   fields.forEach((name,i)=>{let v=values[i],s=String(typeof v==='number'?round(v*1000)/1000:v);if(ui.box.dataset[name]!==s)ui.box.dataset[name]=s})
 }
 return {prepare,start,clear,show,tick,relume,camera,transfer,key,down,drop,look,release,zoomBy,get state(){return g},get progress(){return g?.lit/3||0}}
}
