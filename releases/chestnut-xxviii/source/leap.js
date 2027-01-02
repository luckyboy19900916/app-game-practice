// Feather bell. The leap is committed at take-off. Once airborne the paws can
// adjust a little, but the cat cannot teleport to a feint or change its arc.
function makeLeapGame(){
 const motes=makeGlowCard()
 const toy=makeShuttle(),sound=makeKittenSounds()
 const bar=$('bellBar'),hint=$('bellHint'),control=$('ringBell')
 const game={on:false,phase:'off',age:0,count:0,miss:0,streak:0,attempts:0,blend:0,saved:null}
 const pos=vec(),v=vec(),aim=vec(),lock=vec(),goal=vec(),start=vec(),hand=vec()
 const normals=[parts.pawL,parts.pawR,parts.hindL,parts.hindR]
 const facing=vec(0,1,0),soleAt=p=>floorLevel(p)-sole
 const sleeves=[0xffead1,0xe29143].map(c=>{
  const m=bead(body,[0,.22,0],[.14,.23,.14],c)
  m.material.roughness=.95;textile(m,'fur')
  m.visible=false;m.receiveShadow=true;return m
 })
 const pad=[vec(-.002,-.092,.043),vec(.002,-.092,.043),vec(-.024,-.031,.069),vec(.024,-.031,.069)]
 let side=1,yaw=.24,tipAngle=0,bodyTurn=0,swing=0,walking=0
 let cool=0,h=.27,flight=.5,atPeak=false,touch=false
 let startTime=0,camX=0,camY=0,camZ=0,zoom=0,focus=0,az=.31
 let returnView=null
 let pending=false,down=null,high=false,clap=false
 let countAll=0
 try{countAll=Number(localStorage.getItem('chestnut-paw.v1')||0)||0}catch{}
 function gui(){
  const k=game.phase
  bar.dataset.phase=k;bar.dataset.caught=game.count;bar.dataset.missed=game.miss
  bar.dataset.attempts=game.attempts;bar.dataset.badges=countAll
  $('bellScore').textContent=k==='card'?'爪印 × '+countAll:game.count+' / 3'
  $('ui').classList.toggle('nightCard',k==='card')
  document.querySelectorAll('#traces i').forEach((e,i)=>e.classList.toggle('got',i<game.count))
  const copy={arrive:'栗子跑过来了',watch:game.count?'左右挥动羽铃，停一下再轻点':'移动羽铃，轻点让栗子扑上去',
   chase:'栗子正在追铃铛',crouch:'保持羽铃不动',jump:'就差一点点',grip:['接住啦','抓住啦！','两次了！','三次全中'][game.count],
   miss:'扑空啦，等它靠近再试一次',pose:'碰一下栗子的爪垫，跟它击掌',cheer:'击掌成功　·　收下一枚爪印'}
  hint.textContent=k==='card'?'按住拖动画流萤，轻点留下爪印':copy[k]||''
  $('drawGlow').hidden=!(k==='cheer'||k==='card'||(countAll&&k==='watch'))
  $('drawGlow').textContent=k==='card'?'画爪印':'放飞流萤'
  $('bellMute').hidden=k==='card'
  if(k==='grip'&&game.count===3)hint.textContent='三只羽铃，全部抓到了'
  $('bellName').textContent=k==='card'?'月下流萤':k==='cheer'?'爪印纪念　× '+countAll:'陪栗子扑羽铃'
  control.textContent=k==='pose'?'击掌':(k==='cheer'||k==='card')?'再玩一次':'扑一下'
  control.disabled=!['watch','pose','cheer','card'].includes(k)
 }
 const phase=k=>{game.phase=k;game.age=0;gui()}
 function fly(){
  if(game.phase==='card'){if(motes.state.mix>.94)motes.stamp();return}
  if(countAll<1||!['watch','cheer'].includes(game.phase))return
  high=clap=true;pending=false;down=null
  motes.reset();phase('card')
 }
 function startRound(){
  motes.stop()
  game.count=game.miss=game.streak=game.attempts=0
  game.meets=[];game.jumpMax=0
  startTime=tm;high=clap=pending=touch=atPeak=false;side=1
  cool=0;down=null;az=.32;returnView=null
  shiftTo(.69,.81)
  pos.copy(aim);v.set(0,0,0);toy.follow(pos,v,0,tm,aim.x,1)
  phase('arrive')
 }
 function open(){
  if(game.on){close();return}
  if(outing){outing.next=()=>open();returnToRoom();return}
  if(letter.state.on)letter.close()
  if(drag)cancel()
  game.saved={layout:layout(),p:cat.position.clone(),a:cat.rotation.y,asleep,covered,score:wishes}
  trip=null;yarn.visible=false;hasAim=false;petUntil=-3;selected=''
  wake();setMode('play',false)
  outside=focusWeather=tower=shore=false;dolly=focusBlend=shoreBlend=lookout=0
  restBlend=wrapBlend=0
  game.on=true;bar.hidden=false;$('bellGauges').hidden=false
  $('ui').classList.add('playingBell')
  $('toast').hidden=true
  // Temporarily move obstructing custom furniture to its original site. Both
  // the original character location and the user's layout survive a reload.
  if(tags.some(k=>{const a=bound(k);return a.r>-.96&&a.l<1.14&&a.b<1.97&&a.f>-.12})){
   for(const k of tags){groups[k].position.copy(groups[k].userData.home);groups[k].rotation.y=0}
  }
  if(Math.abs(cat.position.x)>.67||cat.position.z<.18||cat.position.z>1.32)cat.position.set(.13,.005,.48)
  yaw=cat.rotation.y=.26;camX=.14;camY=.66;camZ=0;zoom=0;walking=0;bodyTurn=0;swing=0
  cv.style.cursor='crosshair';toy.pool.visible=true;heart.visible=false
  startRound()
 }
 function close(){
  if(!game.on)return
  const rec=game.saved
  if(motes.state.on){
   const position=cam.position.clone()
   const target=position.clone().addScaledVector(cam.getWorldDirection(vec()),position.distanceTo(vec(0,.5,0)))
   returnView={position,target}
  }
  game.on=false;down=null;pending=false
  motes.stop()
  sleeves.forEach(m=>m.visible=false)
  bar.hidden=true;$('bellGauges').hidden=true
  $('ui').classList.remove('playingBell','nightCard');cv.style.cursor='default'
  applyLayout(rec.layout)
  cat.position.copy(rec.p);cat.rotation.y=rec.a
  asleep=rec.asleep;covered=rec.covered
  for(const [j,p] of normals.entries()){
   p.rotation.set(0,0,0);p.scale.setScalar(1);p.position.x=(j%2?1:-1)*(j<2?.097:.16)
  }
  body.position.set(0,0,0);body.rotation.set(0,0,0);body.scale.set(1,1,1)
  head.position.set(0,.41,.06);head.rotation.set(0,0,0);blendWalk=0
  parts.tail.rotation.set(0,0,0)
  toy.root.visible=toy.pool.visible=false
  game.phase='off';game.saved=null
  $('ui').hidden=false;refresh();save()
 }
 function shiftTo(x,y){
  aim.set(clamp(x,-.846,.995),clamp(y,.292,1.167),.95+.053*Math.sin(x*3.1))
 }
 function indicate(e){
  if(motes.state.on){motes.dragLight(e);return}
  if(!game.on||high||game.phase==='grip'||game.phase==='miss')return
  const px=e.clientX/innerWidth*2-1,py=1-e.clientY/innerHeight*2
  ray.setFromCamera({x:px,y:py},cam)
  const p=ray.ray.intersectPlane(new T.Plane(vec(0,0,1),-.96),vec())
  if(p&&game.blend>.8)shiftTo(p.x,p.y)
  else shiftTo(.1+px,.76+py*.59)
 }
 function pointerDown(e){
  if(motes.state.on){motes.click(e);return}
  if(down!==null||e.button!==0)return
  down=e.pointerId;cv.setPointerCapture(e.pointerId)
  sound.start();indicate(e)
 }
 function pointerUp(e){
  if(motes.state.on){motes.lift(e);return}
  if(down!==e.pointerId)return
  down=null
  if(game.phase==='pose'){
   const p=hand.clone().project(cam)
   const gap=Math.hypot((p.x+1)*innerWidth*.5-e.clientX,(1-p.y)*innerHeight*.5-e.clientY)
   if(gap>Math.max(56,Math.min(innerWidth,innerHeight)*.195)){
    hint.textContent='点一下伸出来的小爪子，也可以按空格';return
   }
  }
  if(game.phase==='cheer')return
  indicate(e);press()
 }
 function press(){
  if(!game.on)return
  sound.start()
  if(game.phase==='card'||game.phase==='cheer'){startRound();return}
  if(game.phase==='pose'){
   clap=true;countAll++;game.streak=0
   try{localStorage.setItem('chestnut-paw.v1',String(countAll))}catch{}
   phase('cheer');toy.burst(hand,true);sound.emit('purr')
   return
  }
  if(!['watch','arrive'].includes(game.phase))return
  pending=true;cool=.075
 }
 function keys(e){
  if(!game.on)return false
  const c=e.code
  if(c==='KeyY'){fly();return true}
  if(game.phase==='card'&&['Digit1','Digit2','Digit3','KeyT','KeyD','BracketLeft','BracketRight'].includes(c))return true
  if(game.phase==='card'&&['Space','Enter'].includes(c)){e.preventDefault();fly();return true}
  if(c==='Space'||c==='Enter'){e.preventDefault();press();return true}
  if(c==='Escape'||c==='KeyH'||c==='KeyJ'){e.preventDefault();close();return true}
  if(['KeyN','KeyG','KeyB','KeyC','KeyL'].includes(c)){close();return false}
  if(c==='KeyM'){$('bellMute').click();return true}
  if(c==='KeyR'){startRound();return true}
  if(/^Digit[123]$/.test(c)){weather=+c.slice(-1)-1;refresh();save();return true}
  if(c.startsWith('Arrow')){
   e.preventDefault()
   if(!high)shiftTo(aim.x+((c==='ArrowRight')-(c==='ArrowLeft'))*.31,aim.y+((c==='ArrowUp')-(c==='ArrowDown'))*.18)
   return true
  }
  return false
 }
 function chase(dt,x,z,pace){
  const dx=x-cat.position.x,dz=z-cat.position.z,d=Math.hypot(dx,dz)
  const len=Math.min(dt*pace,d*(1-Math.exp(-dt*10)))
  if(d>.003){cat.position.x+=dx*len/d;cat.position.z+=dz*len/d}
  walking=damp(walking,clamp(len/Math.max(.000001,dt*1.31),0,1),18,dt)
  swing+=len*2*pi/.58
  return d
 }
 function landFeet(air,coil,rear,reach,clutch){
  const liftY=air,travel=walking*(1-liftY)
  for(let i=0;i<4;i++){
   const p=normals[i],s=i%2?1:-1,hind=i>1
   p.rotation.set(0,0,0);p.scale.setScalar(1)
   const cycle=swing+(i%2)*pi+(hind?pi*.94:0)
   const up=Math.max(0,Math.sin(cycle))*travel
   p.position.set(s*(hind?.16:.097),hind?.20:.19,(hind?-.12:.11)-Math.cos(cycle)*travel*.105)
   p.rotation.x=.27*up+.14*Math.cos(cycle)*travel+(hind?-.6:.22)*air
   p.position.z+=(hind?-.09:.08)*air
   // Solve each paw's contact height from its transformed ellipsoid.
   p.updateWorldMatrix(true,false)
   const m=p.matrixWorld.elements,rad=hind?[.1065,.1215,.149]:[.0785,.0585,.097]
   const extent=Math.hypot(rad[0]*m[1],rad[1]*m[5],rad[2]*m[9])
   const bottom=pad[i].clone().applyMatrix4(p.matrixWorld).y-extent
   p.position.y+=(cat.position.y+sole+.076*up+(hind?.057:.124)*liftY-bottom)/body.scale.y
   if(hind)continue
   const active=side===s,f=active?reach:clutch
   if(f<.001)continue
   const shoulder=vec(s*.113,.235,.119)
   const local=high?vec(.255*s,.448+.015*Math.sin(tm*4.1),.365):vec(.144*s,.244,.335)
   if(!high&&active){
    body.updateWorldMatrix(true,false)
    const p0=lock.clone().applyMatrix4(body.matrixWorld.clone().invert())
    const off=p0.sub(shoulder).clampLength(.14,.322)
    local.copy(shoulder).add(off)
   }else if(high&&!active)local.set(s*.138,.22,.22)
   if(high&&active&&clap)local.z+=.091*(1-arc(.06,.26,game.age))
   const reachDir=local.clone().sub(shoulder)
   const rot=new T.Quaternion().setFromUnitVectors(pad[i].clone().normalize(),reachDir.clone().normalize())
   p.quaternion.slerp(rot,f)
   p.scale.y=lerp(1,clamp(reachDir.length()/.217,.88,1.62),f)
   const root=local.clone().sub(pad[i].clone().multiply(p.scale).applyQuaternion(rot))
   p.position.lerp(root,f)
  }
  const idx=side>0?1:0
  if(high&&reach>0){
   const paw=normals[idx],r=new T.Quaternion().setFromEuler(new T.Euler(-1.59,.0,-.18*side))
   paw.quaternion.slerp(r,reach*.94)
   const palm=vec(.002*side,-.151,.030)
   const raised=vec(.317*side,.408+.016*Math.sin(tm*4.1),.377+(clap?.082*(1-arc(.06,.32,game.age)):0))
   paw.position.lerp(raised.sub(palm.clone().multiply(paw.scale).applyQuaternion(paw.quaternion)),reach)
   hand.copy(palm)
  }else hand.copy(pad[idx])
  normals[idx].localToWorld(hand)
  sleeves.forEach((m,i)=>{
   const p=normals[i],s=i===0?-1:1
   const shoulder=vec(s*.135,.216,.104)
   const elbow=vec(0,.032,.026).multiply(p.scale).applyQuaternion(p.quaternion).add(p.position)
   const axis=elbow.clone().sub(shoulder)
   m.visible=axis.length()>.127
   if(!m.visible)return
   m.position.lerpVectors(shoulder,elbow,.51)
   m.scale.set(.154,.135+axis.length(),.151)
   m.quaternion.setFromUnitVectors(facing,axis.normalize())
  })
  bar.dataset.paw=hand.toArray().map(a=>a.toFixed(3)).join(',')
 }
 function prep(){
  pending=false
  lock.copy(aim)
  side=lock.x<cat.position.x?-1:1
  if(Math.abs(lock.x-cat.position.x)<.113)side=lock.x<.08?-1:1
  tipAngle=.47*side
  const local=vec(.143*side,0,.385).applyAxisAngle(facing,tipAngle)
  goal.copy(lock).sub(local)
  goal.x=clamp(goal.x,-.562,.731);goal.y=0
  h=clamp(lock.y-.325,.045,.848);flight=2*Math.sqrt(2*h/9.81)
  atPeak=touch=false;game.attempts++;phase('chase')
 }
 function notice(){
  const gap=hand.distanceTo(pos)
  touch=gap<.163
  game.meets.push({gap:+gap.toFixed(4),catch:touch,peak:+h.toFixed(3),x:+lock.x.toFixed(3)})
  bar.dataset.gap=gap.toFixed(4)
  if(touch){
   game.count++;game.streak++
   toy.burst(hand);sound.emit('chime')
  }else{game.streak=0;game.miss++}
  atPeak=true;gui()
 }
 function step(dt){
  game.blend=clamp(game.blend+dt*(game.on?1.26:-1.9),0,1)
  if(!game.on)return
  const q=game
  q.age+=dt
  motes.step(dt)
  const t=q.age
  const fixed=q.phase
  let rear=0,coil=0,fly=0,air=0,reach=0,clutch=0,turn=.2,lift=0
  toy.confetti(dt);heart.visible=false;cool-=dt
  if(fixed==='arrive'){
   chase(dt,.115,.51,1.68)
   if(t>.84)phase('watch')
  }else if(fixed==='watch'){
   const dir=aim.x>.077?1:-1
   const dist=chase(dt,clamp(aim.x-dir*.46,-.45,.687),.487+.056*Math.cos(tm*2.6),1.24)
   turn=clamp(Math.atan2(aim.x-cat.position.x,.53),-.9,.9)
   if(dist>.284)turn=lerp(turn,Math.sign(aim.x-cat.position.x)*1.37,.55)
   coil=.106+.055*Math.sin(tm*5)
   if(pending&&cool<=0)prep()
  }else if(fixed==='chase'){
   const d=chase(dt,goal.x-side*.135,goal.z-.147,2.46)
   turn=tipAngle
   if(d<.105){phase('crouch');sound.emit('brush')}
  }else if(fixed==='crouch'){
   turn=tipAngle
   coil=arc(0,.21,t);walking=damp(walking,0,18,dt)
   if(t>.257){start.copy(cat.position);phase('jump')}
  }else if(fixed==='jump'){
   turn=tipAngle
   const k=clamp(t/flight,0,1)
   // Newton's trajectory y = v0*t - g*t²/2; the apex stays deterministic
   // at low refresh rates because contacts are tested at the crossed peak.
   const r=(!atPeak&&k>=.5)?.5:k
   fly=h*4*r*(1-r);air=Math.sin(r*pi)
   game.jumpMax=Math.max(game.jumpMax,fly)
   cat.position.lerpVectors(start,goal,2*r)
   cat.position.x=clamp(cat.position.x,-.684,.866)
   coil=1-arc(0,.108,r)
   reach=arc(.03,.39,r)*(1-.48*arc(.64,1,r))
   clutch=.69*arc(.11,.48,r)*(1-arc(.77,1,r))
   if(r===.5)q.contactFrame=true
   if(k===1){sound.emit('land');phase(touch?'grip':'miss')}
  }else if(fixed==='grip'||fixed==='miss'){
   turn=tipAngle
   coil=.76*(1-arc(.034,.327,t))
   reach=.52*(1-arc(0,.33,t))
   if(t>.76){
    if(q.count===3){phase('pose');side=1;high=true;sound.emit('brush')}
    else{
     shiftTo(lock.x<.1?.8:-.607,[.74,.452,1.118][q.count])
     phase('watch')
    }
   }
  }else if(high){
   const f=fixed==='cheer'?1:arc(.18,.93,t)
   chase(dt,.09,.715,1.46)
   turn=.198;rear=f
   reach=f*(clap?1-arc(.16,.77,t):1);clutch=0
   lift=.07*f
   if(clap&&fixed==='cheer'){heart.visible=t<1.71;heart.scale.setScalar(.75*(1-arc(1.18,1.71,t)));heart.rotation.y=.16;heart.position.copy(cat.position).add(vec(-.32,1.034+.094*t,0))}
  }
  if(!['watch','arrive','chase','pose','cheer'].includes(fixed))walking=damp(walking,0,26,dt)
  cat.position.y=soleAt(cat.position)+fly
  yaw+=Math.atan2(Math.sin(turn-yaw),Math.cos(turn-yaw))*(1-Math.exp(-dt*14))
  cat.rotation.y=yaw
  body.position.set(.015*Math.sin(swing)*walking,.004*Math.sin(tm*3.6)+.017*walking*(1-Math.cos(2*swing))+lift,0)
  body.rotation.set(.18*coil-air*.137-.067*rear,0,.038*Math.sin(swing)*walking-.075*air*side-.039*rear)
  body.scale.set(1+coil*.068,1-coil*.225+air*.044+.009*Math.sin(tm*4.1),1+.09*walking+.09*coil)
  const looks=high?cam.position:pos
  const angle=Math.atan2(looks.x-cat.position.x,looks.z-cat.position.z)-yaw
  bodyTurn=damp(bodyTurn,clamp(Math.atan2(Math.sin(angle),Math.cos(angle)),-.66,.66),11,dt)
  head.position.set(0,.41-.037*walking-.04*coil+.035*rear,.06+.036*walking+.057*coil-.023*rear)
  const tilt=clamp(Math.atan2(looks.y-(cat.position.y+.53),.56)*-.67,-.47,.27)
  head.rotation.set(high?-.134:tilt-.17*coil,bodyTurn,.037*Math.sin(tm*2.16)-.08*side*air+rear*(clap?.19:.078))
  parts.eyes.scale.y=clap&&t<1.3&&fixed==='cheer'||tm%4.72>4.58||fixed==='grip'&&t<.18?.064:1
  parts.eyes.position.y=.15
  parts.tail.position.z=-.12-.127*walking
  parts.tail.rotation.y=-.47+.53*Math.sin(tm*(walking>.12?6:3))+.29*air
  parts.tail.rotation.z=.089*Math.sin(tm*4.7)-.24*coil
  landFeet(air,coil,rear,reach,clutch)
  // The spring keeps moving after the pointer stops. A sudden reversal while
  // the animal is airborne allows a miss without changing the jump itself.
  if(!high){
   const aimNow=aim.clone().add(vec(.016*Math.cos(tm*3.8),.022*Math.sin(tm*4.01),.018*Math.sin(tm*2.69)))
   if(touch&&q.phase==='jump'&&atPeak)aimNow.lerp(hand,.85)
   if(fixed==='grip')aimNow.lerp(hand,1-arc(.027,.347,t))
   const n=Math.max(1,Math.ceil(dt*120))
   for(let i=0;i<n;i++){
    const ds=dt/n
    v.addScaledVector(aimNow.clone().sub(pos),ds*254).multiplyScalar(Math.exp(-ds*20.1)).clampLength(0,5.8)
    pos.addScaledVector(v,ds)
   }
   if(q.contactFrame){notice();q.contactFrame=false}
   toy.follow(pos,v,dt,tm,aim.x,arc(.23,.78,tm-startTime))
  }else{
   pos.y+=dt*2.18
   toy.follow(pos,v,dt,tm,.1,clap?0:1-arc(0,.46,t))
  }
  const far=clamp(aim.y-.6,0,.61)
  const taking=['chase','crouch','jump'].includes(q.phase)
  const framing=taking?clamp(lock.y-.422,0,.80):far*.15
  const mid=high?.565:.565+framing*.41+.224*fly
  camX=damp(camX,high?.127:cat.position.x*.42+aim.x*.127,3.94,dt)
  camY=damp(camY,mid,6.43,dt)
  az=damp(az,high?.193:.314+Math.sin(tm*.39)*.096-.11*cat.position.x,4.2,dt)
  focus=damp(focus,high?1:0,4.25,dt)
  camZ=damp(camZ,Math.max(zoom,taking?.02:-.43)+far*.18+framing*.52+.145*fly,6.7,dt)
 }
 function camera(at,field){
  const k=smooth(game.blend)
  if(k<.0001){uni.portrait.value=0;returnView=null;return field}
  if(returnView&&!game.on){
   cam.position.lerp(returnView.position,k);at.lerp(returnView.target,k)
   uni.portrait.value=0
   return lerp(field,33.7,k)
  }
  const q=vec(camX,camY,.632+focus*.118)
  const arm=2.68-.74*focus+camZ
  const dir=vec(Math.sin(az)*arm,.48-.25*focus+.066*Math.cos(tm*.9),Math.cos(az)*arm)
  const eye=q.clone().add(dir)
  cam.position.lerp(eye,k)
  at.lerp(q,k)
  uni.portrait.value=k
  const angle=motes.camera(at,lerp(field,34.2+focus*3.74,k))
  uni.focalDistance.value=cam.position.distanceTo(cat.position.clone().add(vec(0,.514,.17)))
  return angle
 }
 $('drawGlow').onclick=fly
 $('bellView').onclick=open
 $('leaveBell').onclick=close
 $('bellMute').onclick=()=>{$('bellMute').textContent=sound.toggle()?'静音':'打开音效'}
 $('ringBell').onclick=press
 return {state:game,open,close,step,camera,keys,indicate,pointerDown,pointerUp,abort(){down=null;motes.cancel()},wheel(d){zoom=clamp(zoom+d*.001,-.42,.56)}}
}
