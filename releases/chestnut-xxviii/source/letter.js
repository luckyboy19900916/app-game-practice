// A kingfisher ferrying three fallen blossoms to a lamp. All state is local
// to the pond visit and doesn't alter furniture, wish or cat records.
function makeFlowerLetter(){
 const group=node(scene,'翠羽衔花')
 const {sin,cos,atan2,min,max}=Math
 const {boat,pin,petals,slots,shine}=makeFlowerPier(group)
 const {root:bird,pose,tip}=makeKingfisher(group)
 const TAU=pi*2,beak=vec(),q=vec(),WATER=-.68
 const homeYaw=-2.19
 const controls=$('letters'),launch=$('castBud'),line=$('letterText')
 const state={on:false,blend:0,phase:'off',started:0,count:0,wet:0,touches:0,delivered:0,rest:0,age:0,dir:0,spot:vec(),lit:false,visits:0}
 let clicked=false,bounced=false,flown=false,flyTime=0
 group.visible=false
 const event=(key)=>{state.phase=key;state.started=tm;state.age=0}
 function sound(which){
  if(!audioOn||!envSound)return
  const ctx=envSound.ctx
  if(which==='dip'){
   const n=ctx.createBufferSource(),buf=ctx.createBuffer(1,Math.floor(.27*ctx.sampleRate),ctx.sampleRate),v=buf.getChannelData(0),band=ctx.createBiquadFilter()
   for(let i=0;i<v.length;i++)v[i]=(Math.random()-.5)*.55*Math.pow(1-i/v.length,3)
   n.buffer=buf;band.type='bandpass';band.frequency.value=1430;n.connect(band).connect(ctx.destination);n.start()
   return
  }
  // Brief, nonmusical bird chirps. The UI's ambience switch controls them.
  const z=ctx.currentTime
  for(let i=0;i<(which==='hi'?2:1);i++){
   const at=z+i*.137,osc=ctx.createOscillator(),gain=ctx.createGain()
   osc.type='sine';osc.frequency.setValueAtTime(2700+i*370,at)
   osc.frequency.exponentialRampToValueAtTime(4150-i*70,at+.048)
   osc.frequency.exponentialRampToValueAtTime(2210,at+.096)
   gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.023,at+.016)
   gain.gain.exponentialRampToValueAtTime(.0001,at+.104)
   osc.connect(gain).connect(ctx.destination);osc.start(at);osc.stop(at+.111)
  }
 }
 function reset(){
  state.count=0;state.wet=0;state.delivered=0;state.lit=false;state.rest=0
  for(const b of petals)b.visible=false
  boat.position.set(.563,-.686,-6.12);state.visits++
  event('enter')
 }
 function close(){
  if(!state.on)return
  state.on=false;state.phase='off';state.blend=0;group.visible=false
  garden.gustPoint.set(0,18,0)
  $('ui').classList.remove('watchbird');controls.hidden=true
  $('birdView').textContent='翠鸟衔花  N'
  gardenYaw=0;pondZoom=0;skyUI()
 }
 function open(){
  if(outing){
   outing.next=()=>open();returnToRoom();return
  }
  if(state.on){close();return}
  if(!outside)changeGarden()
  clearTimeout(notice);$('toast').hidden=true
  shore=tower=focusWeather=false;gardenYaw=pondZoom=0
  state.on=true;group.visible=true;reset()
  $('birdView').textContent='回到池边  N';$('ui').classList.add('watchbird')
  controls.hidden=false;ui()
 }
 function ui(){
  const ready=state.phase==='ready',done=state.phase==='done'
  const msg={enter:'等翠鸟在枝头停稳',arrive:'翠鸟飞来了',ready:'点水面放一朵花',chase:'翠鸟去衔花了',sail:'花灯亮了，顺流而下',done:'花灯已送过桥'}
  const text=(msg[state.phase]||'')+'　·　'+state.count+' / 3'
  if(line.textContent!==text)line.textContent=text
  const label=done?'再送一盏':ready?'放花　空格':state.phase==='sail'?'送灯中':'请稍等'
  if(launch.textContent!==label)launch.textContent=label
  launch.disabled=!ready&&!done
  controls.dataset.state=state.phase;controls.dataset.flowers=state.count
 }
 function cast(point){
  if(!state.on)return
  if(state.phase==='done'){reset();ui();return}
  if(state.phase!=='ready')return
  const k=state.count
  const p=point||vec([-.19,.285,-.44][k],WATER,-5.59)
  state.spot.set(clamp(p.x,-.58,.55),WATER+.028,clamp(p.z,-5.78,-5.25))
  state.touches++
  state.dir=atan2(pin.x-state.spot.x,pin.z-state.spot.z)
  event('chase');petals[k].visible=true
  bounced=clicked=flown=false;ui()
 }
 function pick(ray){
  const p=ray.ray.intersectPlane(new T.Plane(vec(0,1,0),.68),vec())
  if(p&&p.z< -4.27&&p.z> -7.52)cast(p)
  else if(state.phase==='ready'){state.rest=tm+.75;sound('hi')}
  else if(state.phase==='done')cast()
 }
 function landing(root,air,dip,yaw,bank,gaze=0,tilt=0){
  bird.position.copy(root)
  bird.rotation.set(0,yaw,bank,'YXZ')
  const blink=Math.pow(max(0,cos(tm*2.53+.34)),211)
  pose(tm,air,flyTime,dip,gaze,blink,tilt)
 }
 function headTo(p,h){
  tip.getWorldPosition(beak)
  bird.position.addScaledVector(q.copy(p).sub(beak),h)
 }
 function perch(){
  const curious=max(0,1-Math.abs(state.rest-tm-.38)*2.66)
  landing(pin,0,0,homeYaw,0,.26*sin(tm*2.58)+.087*cos(tm*4.2),max(curious,.19+.18*cos(tm*2.2)))
 }
 function step(dt){
  if(!state.on)return
  if(!outside||mode!=='play'||outing||shore||tower){close();return}
  const t=tm
  if(state.phase==='enter'&&dolly>.93)event('arrive')
  state.blend=damp(state.blend,dolly>.91?1:0,4.2,dt)
  const a=t-state.started;state.age=a
  flyTime+=dt*(state.phase==='chase'?35:29)
  const away=state.phase==='sail'||state.phase==='done'
  const w=away?(state.phase==='done'?1:arc(.28,6.25,a)):0
  state.water=w
  boat.position.set(.563+.023*sin(t*2.21)-w*.91+sin(pi*2*w)*.38,-.684+.015*sin(t*3.7),-6.12+.036*sin(t*1.084)-w*4.974)
  boat.rotation.set(.034*sin(t*2.47),.095+1.33*arc(0,.22,w)+.112*sin(t*.92),.048*sin(t*1.46))
  boat.updateMatrixWorld()
  for(let j=0;j<state.count;j++){
   const f=petals[j];f.visible=true;f.position.copy(slots[j]).applyMatrix4(boat.matrixWorld)
   f.quaternion.copy(boat.quaternion);f.scale.setScalar(.88)
  }
  const lit=away?(state.phase==='done'?1:arc(0,.71,a)):0
  shine(t,lit+.063*state.count,lit)
  if(state.phase==='enter'){bird.visible=false}
  else if(state.phase==='arrive'){
   bird.visible=true
   const u=arc(.23,1.55,a)
   const p=vec(1.58,1.52,-9.45).lerp(pin,u)
   p.y+=.36*sin(pi*u);p.x-=.5*sin(pi*u)
   landing(p,1-arc(.83,1,u),0,-3.74+1.55*arc(.46,.94,u),-.31*sin(pi*u))
   if(u>=1){event('ready');sound('hi')}
  }else if(state.phase==='chase'){
   const k=state.count-(flown?1:0)
   const target=state.spot,f=petals[k]
   const drop=arc(0,.49,a),dive=arc(.68,1.48,a),cross=arc(1.56,2.31,a),back=arc(2.39,3.25,a)
   const yaw=state.dir,turn=-.57
   const depart=arc(.58,.95,a),settle=arc(2.92,3.27,a)
   if(!flown){
    f.position.copy(vec(.42,.1,-4.53)).lerp(target,drop)
    f.position.y+=sin(drop*pi)*.412
    f.scale.setScalar(.37+.63*drop)
    f.rotation.set(.06*sin(t*4)+.55*(1-drop),3.51*drop,.12*cos(4*t)+pi*(1-drop))
    if(drop>=1&&!bounced){garden.pulse(target.x,target.z,t,.47);bounced=true}
   }
   const lock=slots[k].clone().applyMatrix4(boat.matrixWorld)
   const swoop=vec().copy(target).add(vec(.35*sin(yaw),.21,.35*cos(yaw)))
   const pos=pin.clone().lerp(swoop,dive)
   pos.y+=.38*sin(pi*dive)+.042*sin(depart*pi)
   const next=lock.clone().add(vec(-.172,.274,.29))
   pos.lerp(next,cross)
   pos.y+=.326*sin(cross*pi)
   pos.lerp(pin,back);pos.y+=.384*sin(back*pi);pos.z-=.25*sin(back*pi)
   const outbound=lerp(lerp(homeYaw,yaw,depart),turn,arc(1.47,2.01,a))
   const approachYaw=lerp(1.4,homeYaw+TAU,arc(2.92,3.24,a))
   const facing=lerp(outbound,approachYaw,arc(2.38,2.78,a))
   const dip=arc(.9,1.44,a)-arc(1.55,1.85,a)+arc(2.,2.3,a)-arc(2.38,2.72,a)
   landing(pos,depart-settle,dip,facing,-.22*sin(pi*dive)+.18*sin(pi*cross)-.32*sin(pi*back),.09*(1-depart))
   headTo(target,arc(1.14,1.45,a)-arc(1.58,1.89,a))
   headTo(lock,arc(2.04,2.31,a)-arc(2.4,2.64,a))
   if(a>=1.45&&!clicked){
    state.wet++;clicked=true;sound('dip')
    garden.slap(t,target)
   }
   if(clicked&&!flown){
    tip.getWorldPosition(f.position)
    f.rotation.set(-.34*sin(pi*cross),t*1.64,.34*sin(pi*cross))
    f.scale.setScalar(.88)
   }
   if(a>=2.31&&!flown){
    flown=true;f.position.copy(lock);state.count++;state.delivered++;sound('drop')
   }
   if(a>=3.27){
    if(state.count===3){event('sail');state.lit=true}
    else event('ready')
   }
  }else if(away){
   if(state.phase==='sail'){
    const u=arc(.85,4.81,a)
    const p=pin.clone().lerp(vec(.085,2.26,-12.36),u)
    p.x+=.95*sin(TAU*u);p.y+=.423*sin(pi*u)
    landing(p,arc(.77,1.21,a),0,lerp(homeYaw,-.147,arc(.61,1.46,a)),.27*sin(TAU*u))
    bird.visible=u<1
    if(Math.floor(a*3.1)!==Math.floor((a-dt)*3.1))garden.pulse(boat.position.x,boat.position.z+.27,t,.24)
    if(a>=6.35)event('done')
   }else bird.visible=false
  }else perch()
  if(state.phase==='chase')garden.gustPoint.copy(bird.position)
  else garden.gustPoint.set(0,18,0)
  ui()
 }
 function camera(aim){
  const b=smooth(state.blend)
  if(!state.on||!b)return
  const depart=state.phase==='done'?1:state.phase==='sail'?arc(.03,2.41,state.age):0
  const lean=approach*.47*(state.phase==='chase'?1-arc(.1,.8,state.age)+arc(2.6,3.25,state.age):1)
  const p=vec(.164+.53*pan,.48-.067*approach,-3.586-.41*approach)
  const q=vec(-.177-.47*lean,-.138+.49*lean,-6.061)
  if(state.phase==='chase'){
   const k=arc(.72,1.51,state.age)-arc(1.54,1.97,state.age)
   q.y-=.21*k;q.x+=.19*k;p.y+=.19*k
   q.y+=.105*(arc(1.55,1.95,state.age)-arc(1.95,2.27,state.age))
  }
  if(depart>0){
   const z=boat.position.z
   const wide=state.phase==='done'?1:arc(4.01,6.21,state.age)
   p.lerp(vec(.74*sin(state.water*4.51),.21+.21*state.water,z+2.65),depart)
   q.lerp(vec(boat.position.x,-.17+state.water*.45,z-.42),depart)
   p.lerp(vec(.18+.65*pan,.165,-5.91-.62*approach),wide)
   q.lerp(vec(-.09,.59,-10.74),wide)
  }
  cam.position.lerp(p,b);aim.lerp(q,b)
 }
 function fov(f){
  if(!state.on)return f
  let wide=state.phase==='done'?8:state.phase==='sail'?3.3*arc(.18,1.41,state.age)+4.7*arc(4.01,6.21,state.age):0
  if(state.phase==='chase')wide+=(6.1+approach*8.)*(arc(.06,.85,state.age)-arc(2.57,3.26,state.age))
  return lerp(f,45.2-approach*4.1+wide,smooth(state.blend))
 }
 $('birdView').onclick=open
 $('stopLetter').onclick=close
 launch.onclick=()=>cast()
 return {state,step,camera,fov,cast,pick,open,close}
}
