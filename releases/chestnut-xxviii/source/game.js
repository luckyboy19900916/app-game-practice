// Interaction and save model. Bounding boxes are local, centred on furniture.
const icons={
 rain:'M4 13a4 4 0 0 1 2-8 6 6 0 0 1 11 2 3.8 3.8 0 0 1 2 7H6M7 17l-2 4m8-4-2 4m8-4-2 4',
 snow:'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4-1V5m10 0v4l4 1M3 14l4 1v4m10 0v-4l4-1',
 zoom:'M16 10a6 6 0 1 1-12 0 6 6 0 1 1 12 0M15 15l6 6M7 10h6m-3-3v6',
 volume:'M3 9h4l6-5v16l-6-5H3ZM17 8q4 4 0 8m3-11q6 7 0 14',
 cat:'M3 11V3l6 4a12 12 0 0 1 6 0l6-4v8a9 8 0 1 1-18 0 M8 12v1m8-1v1m-5 2 1 1 1-1',
 moon:'M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2m0-16-2 2M6 18l-2 2',
 home:'M3 10l9-8 9 8v11h-6v-7H9v7H3Z',
 camera:'M3 7h4l2-3h6l2 3h4v13H3Z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2l-2 2v1m0 3v.1',
 paw:'M6 16q6-10 12 0c4 8-4 4-6 4s-10 4-6-4 M6 10a1.8 2.25 0 1 1-3.6 0 1.8 2.25 0 1 1 3.6 0 M11 6a1.8 2.6 0 1 1-3.6 0 1.8 2.6 0 1 1 3.6 0 M17 6a1.8 2.6 0 1 1-3.6 0 1.8 2.6 0 1 1 3.6 0 M22 10a1.8 2.25 0 1 1-3.6 0 1.8 2.25 0 1 1 3.6 0',
 ball:'M20 11a9 9 0 1 1-18 0 9 9 0 1 1 18 0M4 6q11 1 14 10M3 10q8 0 12 9M7 3q10 4 13 10M6 17l4-5M10 20l4-5M11 20q11 3 11-2',
 water:'M12 2Q5 11 5 14a7 7 0 0 0 14 0q0-3-7-12ZM9 14q0 3 3 3',
 sofa:'M5 10V7q0-3 3-3h8q3 0 3 3v3M6 14v-2a2 2 0 1 0-4 0v6h20v-6a2 2 0 1 0-4 0v2ZM5 18v2m14-2v2',
 turn:'M4 10a8 8 0 1 1 1 7M4 4v6h6',undo:'M8 5l-6 6 6 6M3 11h11q7 0 7 8',
 check:'M21 7 9 19l-6-6'}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'
document.querySelectorAll('[data-i]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.i)))
const tools=[...document.querySelectorAll('[data-tool]')],styles=[...document.querySelectorAll('[data-tone]')],goals=[...document.querySelectorAll('#quests button')]
const prefs='chestnut-room.v2',tags=Object.keys(groups),undo=[]
let outing=null,petScore=0,leap=null,keepsakes=null,sunroom=null
let weather=0,asleep=false,covered=false
let minute=840,sunMinute=840
let mode='play',selected='',tone=0,dusk=false,night=0,wishes=0,drag=null,tm=0,last=0,notice=0
let azimuth,elevation,dist,petUntil=-2,waterUntil=-3,trip=null,pointer=vec(),hasAim=false
const hint={play:'点击栗子，或点一块空地呼唤它',yarn:'在地毯或空地上点一下，抛出毛线球',water:'点击落地大盆栽，等花朵盛开',design:'拖动家具布置，选中后按 R 旋转'}
const toast=(s,ms=2300)=>{clearTimeout(notice);$('toast').textContent=s;$('toast').hidden=false;notice=setTimeout(()=>$('toast').hidden=true,ms)}
const poses=()=>tags.map(k=>{const g=groups[k];return [g.position.x,g.position.z,g.rotation.y]})
const layout=()=>({tone,poses:poses()})
function applyLayout(state){
 state.poses.forEach(([x,z,r],i)=>{const g=groups[tags[i]];g.position.set(x,0,z);g.rotation.y=r})
 tone=state.tone;changeStyle(tone)
}
function save(){
 try{
   const snap=leap?.state.on?leap.state.saved:null
   const c=snap?.p||outing?.home||cat.position
   localStorage.setItem(prefs,JSON.stringify({...(snap?.layout||layout()),wishes,dusk,minute,weather,asleep:snap?snap.asleep:asleep,covered:snap?snap.covered:covered,petScore,cat:[c.x,c.z]}))
   $('saved').textContent='已自动保存'
 }catch{$('notice').textContent=$('saved').textContent='浏览器禁止本地存储，进度仅本次有效'}
}
try{
 const loaded=JSON.parse(localStorage.getItem(prefs))
 if(loaded&&loaded.poses?.length===tags.length&&[0,1,2].includes(loaded.tone)&&loaded.poses.every(a=>a.length===3&&a.every(Number.isFinite))&&loaded.cat?.every(Number.isFinite)){
   applyLayout(loaded);petScore=clamp(loaded.petScore|0,0,3);wishes=loaded.wishes&31;dusk=!!loaded.dusk;minute=Number.isFinite(loaded.minute)?clamp(loaded.minute,360,1320):dusk?1260:840;dusk=minute>=1155;weather=[0,1,2].includes(loaded.weather)?loaded.weather:0;asleep=!!loaded.asleep;covered=asleep&&!!loaded.covered
   cat.position.set(loaded.cat[0],0,loaded.cat[1])
 }
}catch{}
function refresh(){
 skyUI()
 $('hour').textContent='窗边日记 · '+(dusk?'晚安':minute<600?'晨光':minute<780?'晌午':minute<1000?'午后':'暮色')
 $('hourSlider').value=minute
 $('clockFace').textContent=[Math.floor(minute/60),minute%60].map(x=>('0'+x).slice(-2)).join(':')
 $('sun').innerHTML=icon(dusk?'sun':'moon')+(dusk?'天亮':'入夜')
 $('count').textContent=goals.filter((_,i)=>wishes&(1<<i)).length+' / 5'
 goals.forEach((g,i)=>{const done=!!(wishes&1<<i);g.classList.toggle('done',done);g.firstChild.textContent=done?'✓':''})
 $('reward').textContent=wishes===31?'✦ 已解锁萤火虫 ✦':'全部完成，解锁萤火虫'
 $('design').hidden=mode!=='design';$('undo').disabled=!undo.length;$('turn').disabled=!selected
 styles.forEach((b,i)=>b.classList.toggle('on',tone===i))
 tools.forEach(b=>{const active=b.dataset.tool===mode;b.classList.toggle('on',active);b.setAttribute('aria-pressed',active)})
}
function complete(i,text){
 const prize=wishes!==31;wishes|=1<<i
 refresh();save()
 if(prize&&wishes===31)toast('心愿达成，萤火虫来做客了！',3400)
 else if(text)toast(text)
}
function setMode(m,tell=true){
 if(outing){outing.next=()=>setMode(m,tell);returnToRoom();return}
 if(m!=='play'){wake();save();focusWeather=false;outside=false}
 mode=m;selected='';refresh()
 if(tell)toast(hint[m])
 if(m==='design'){trip=null;yarn.visible=false}
}
tools.forEach(b=>b.onclick=()=>setMode(b.dataset.tool))
goals.forEach((b,i)=>b.onclick=()=>{
 if(i===4){toggle();return}
 setMode(['play','water','yarn','design'][i])
 if(innerWidth<820)$('quests').hidden=true
})
$('expand').onclick=()=>$('quests').hidden=!$('quests').hidden
$('quests').hidden=innerWidth<850||innerHeight<520
function setHour(v){
 const was=dusk
 minute=clamp(v,360,1320);dusk=minute>=1155
 if(!was&&dusk)complete(4,'小夜灯亮了')
 else {refresh();save()}
}
$('hourSlider').oninput=e=>setHour(+e.target.value)
$('golden').onclick=()=>setHour(1065)
function toggle(){setHour(dusk?840:1260)}
$('sun').onclick=toggle
$('help').onclick=()=>$('modal').showModal()
$('close').onclick=()=>$('modal').close()
$('restart').onclick=()=>{
 if(confirm('清空本机心愿进度和家具布局，重新开始？')){
  try{localStorage.removeItem(prefs);localStorage.removeItem("chestnut-paw.v1")}catch{}location.reload()
 }
}
function home(){const d=vec(...data.camera).sub(target);azimuth=Math.atan2(d.x,d.z);elevation=Math.atan2(d.y,Math.hypot(d.x,d.z));dist=d.length()*1.113}
$('home').onclick=()=>{if(leap?.state.on)leap.close();if(outing){outing.next=home;returnToRoom();return}tower=false;home();outside=false;focusWeather=false;skyUI()};home()
function setCamera(){
 cam.position.setFromSphericalCoords(dist,pi/2-elevation,azimuth).add(target)
 cam.position.lerp(vec(.04,1.82,.82),focusBlend)
 const aim=target.clone().lerp(vec(.05,1.94,-2.16),focusBlend)
 const curve=u=>u*u*(3-2*u), through=curve(dolly)
 const destination=vec(.02,1.92-approach*.21,-2.91-approach*.1)
 if(through>0){
   const path=new T.CatmullRomCurve3([cam.position.clone(),cam.position.clone().lerp(vec(.42,1.89,.27),.76),vec(.51,1.78,.38),vec(.55,1.66,-1.52),vec(.43,1.68,-2.33),destination])
   cam.position.copy(path.getPoint(through))
   aim.lerp(vec(.32,1.67,-3.61),curve(Math.min(through*2,1)))
   aim.lerp(vec(3.4*pan,.82-approach*2.08,-9.21+approach*3.16),curve(Math.max(0,through*2-1)))
 }
 travelCamera(aim);letter.camera(aim);cam.near=.076
 const field=lerp(lerp(lerp(31.8,60-approach*17,through),58,smooth(lens)),61,lookout)
 const portrait=leap.camera(aim,letter.fov(field))
 cam.lookAt(aim)
 cam.fov=2*Math.atan(Math.tan(portrait*pi/360)*Math.max(1,lerp(1.25,1.31,smooth(leap.state.blend))/cam.aspect))*180/pi
 cam.updateProjectionMatrix()
 cam.updateMatrixWorld()
 if(innerWidth>=880){cam.setViewOffset(innerWidth,innerHeight,0,Math.round(innerHeight*.045*(1-through)*(1-lens)*(1-smooth(leap.state.blend))),innerWidth,innerHeight)}else cam.clearViewOffset()
}
function photo(){
 const highlight=outline.visible;outline.visible=false
 const prev=cam.view?.enabled,old=cam.position.clone();cam.clearViewOffset();cam.position.sub(target).multiplyScalar(outside||outing||leap.state.on?1:.935+.065*focusBlend).add(target);paint(tm,night,wishes===31)
 const a=document.createElement('a');a.href=cv.toDataURL();a.download='栗子的小屋-'+Date.now()+'.png';a.click()
 outline.visible=highlight;cam.position.copy(old);if(prev)setCamera();toast('已生成无界面照片')
}
$('photo').onclick=photo
function bound(k){
 const g=groups[k],m=boxes[k].max,swap=Math.abs(Math.sin(g.rotation.y))>.5
 const x=swap?m.z:m.x,z=swap?m.x:m.z
 return {x,z,l:g.position.x-x,r:g.position.x+x,b:g.position.z-z,f:g.position.z+z}
}
const inside=(p,a,r)=>p.x>a.l-r&&p.x<a.r+r&&p.z>a.b-r&&p.z<a.f+r
function blocked(k){
 const a=bound(k)
 if(a.l< -2.97||a.r>2.99||a.b< -2.32||a.f>2.33||inside(cat.position,a,.335))return true
 return tags.some(h=>{
  if(h===k)return false
  const b=bound(h)
  return Math.min(a.r,b.r)-Math.max(a.l,b.l)>.006&&Math.min(a.f,b.f)-Math.max(a.b,b.b)>.006
 })
}
function commit(prev){
 if(JSON.stringify(prev)===JSON.stringify(layout()))return
 undo.push(prev);if(undo.length>36)undo.shift();complete(3,'布置已保存')
}
function move(k,p){
 const g=groups[k],a=bound(k),prev=g.position.clone()
 g.position.set(clamp(p.x,-2.97+a.x,2.99-a.x),0,clamp(p.z,-2.32+a.z,2.33-a.z))
 if(blocked(k)){g.position.copy(prev);return false}
 return true
}
function turn(){
 if(!selected)return
 const g=groups[selected],prev=layout()
 g.rotation.y=(g.rotation.y+pi/2)%(pi*2)
 if(!move(selected,g.position)){applyLayout(prev);toast('四周空间不足，先把家具移开一点');return}
 commit(prev)
}
function revert(){
 if(!undo.length)return
 const after=layout(),prev=undo.at(-1);applyLayout(prev)
 if(tags.some(k=>inside(cat.position,bound(k),.315))){applyLayout(after);toast('栗子挡住了位置，先呼唤它走开吧');return}
 undo.pop();refresh();save();toast('已撤销上一次布置')
}
$('turn').onclick=turn;$('undo').onclick=revert
styles.forEach((b,i)=>b.onclick=()=>{const prev=layout();tone=i;changeStyle(tone);commit(prev)})
// Eight-way grid path finding. Inflating footprints by the cat's radius leaves
// clearance for the head and prevents diagonal shortcuts through furniture.
function route(destination){
 const walls=tags.map(bound)
 const ok=p=>Math.abs(p.x)<2.665&&Math.abs(p.z)<1.99&&!walls.some(a=>inside(p,a,.326))
 if(!ok(destination))return null
 const start=cat.position.clone();start.y=0
 const open=[{p:start,g:0,f:0}],closed=new Set(),step=.11
 const id=p=>Math.round(p.x/step)+','+Math.round(p.z/step)
 const directions=[[-1,0],[1,0],[0,-1],[0,1],[1,1],[1,-1],[-1,1],[-1,-1]]
 while(open.length){
  open.sort((a,b)=>b.f-a.f)
  const cur=open.pop(),k=id(cur.p)
  if(closed.has(k))continue;closed.add(k)
  if(cur.p.distanceTo(destination)<.145){
    const path=[destination]
    for(let a=cur;a?.prev;a=a.prev)path.unshift(a.p)
    return path
  }
  for(const [x,z] of directions){
   const p=cur.p.clone().add(vec(x*step,0,z*step))
   if(closed.has(id(p))||!ok(p))continue
   if(x*z&&(!ok(vec(cur.p.x,0,p.z))||!ok(vec(p.x,0,cur.p.z))))continue
   const g=cur.g+step*Math.hypot(x,z)
   open.push({p,g,f:g+p.distanceTo(destination),prev:cur})
  }
 }
 return null
}
function runTo(dest,ball){
 if(trip?.ball)return toast('栗子正在追球呢')
 const path=route(dest)
 if(!path)return toast('这里走不过去，换块空地试试')
 const start=cat.position.clone();start.y=0
 if(ball&&start.distanceTo(dest)<.55)return toast('再扔远一点吧')
 wake();trip={ball,path,start,dest,when:tm};yarn.visible=ball
}

// Living details: opening flowers and droplets on the plant, wool and a floating heart.
function bead(parent,position,size,c){
 const m=new T.Mesh(new T.SphereGeometry(.5,14,10),new T.MeshStandardMaterial({color:c}))
 m.position.set(...position);m.scale.set(...size);m.castShadow=true;parent.add(m);return m
}
const yarn=node(scene,'yarn');yarn.visible=false
bead(yarn,[0,0,0],[.242,.242,.242],0xd54c48)
for(let j=0;j<9;j++){
 const ring=new T.Mesh(new T.TorusGeometry(.119,.006,6,32),new T.MeshStandardMaterial({color:j%2?0xef7351:0xffbea2}))
 ring.rotation.set(j*.53,j*.31,j*.16);yarn.add(ring)
}
const plant=groups.move_plant,flowers=[],drops=[]
for(let i=0;i<6;i++){
 const a=i*pi/3,b=node(plant,'bloom',Math.sin(a)*.252,1.27+.145*Math.cos(2*a),Math.cos(a)*.252)
 b.rotation.set(-.55,a*.19,.12)
 for(let j=0;j<6;j++){
  const t=j*pi/3
  bead(b,[.07*Math.sin(t),.07*Math.cos(t),0],[.106,.114,.067],i%2?0xff9a72:0xffedc7)
 }
 bead(b,[0,0,.034],[.093,.093,.069],0xffb837);flowers.push(b)
}
for(let i=0;i<23;i++)drops.push(bead(plant,[0,0,0],[.031,.09,.031],0x77d0fc))
const heart=node(scene,'heart')
for(const x of [-1,1])bead(heart,[x*.055,0,0],[.167,.262,.073],0xff5855).rotation.z=-x*.72
const outline=new T.Box3Helper(new T.Box3(),0xffd063)
outline.visible=false;scene.add(outline)
const plane=new T.Plane(vec(0,1,0),0),ray=new T.Raycaster()
function hit(e){
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam)
 const pt=ray.ray.intersectPlane(plane,vec()),k=ray.intersectObjects(pickable,false)[0]?.object.userData.tag
 return {pt,k}
}
function act(k,pt){
 if(mode==='design')return
 if(mode==='water'||(mode==='play'&&k==='move_plant')){
  if(k!=='move_plant')return toast(hint.water)
  waterUntil=tm+1.7;complete(1,'新开的花，也有你的功劳');return
 }
 if(k==='cat'&&mode==='play'){
  wake();petUntil=tm+1.21;complete(0,'咕噜，咕噜……');return
 }
 if(pt&&(!k||mode==='yarn'))runTo(pt,mode==='yarn')
 else toast(hint[mode])
}
cv.onpointerdown=e=>{
 if(leap.state.on){leap.pointerDown(e);return}
 if(drag||e.button!==0)return
 cv.setPointerCapture(e.pointerId)
 const {pt,k}=hit(e);drag={id:e.pointerId,x:e.clientX,y:e.clientY,pt,k,azimuth,elevation}
 if(mode==='design'){
   selected=groups[k]?k:'';refresh()
   if(selected&&pt){
    drag.offset=groups[k].position.clone().sub(pt);drag.orig=layout()
   }
 }
}
cv.onpointermove=e=>{
 if(leap.state.on){leap.indicate(e);return}
 if(drag&&drag.id!==e.pointerId)return
 if(drag){
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y
   if(!drag.moved&&Math.hypot(dx,dy)<4)return
   drag.moved=true
   if(outing||outside){gardenYaw=clamp((drag.gardenYaw??=gardenYaw)-dx*.004,-1,1);pondZoom=clamp((drag.pondZoom??=pondZoom)+dy*.003,0,1);return}
   if(drag.offset){
    const {pt}=hit(e)
    if(pt)drag.stuck=!move(drag.k,pt.add(drag.offset))
   }else{
    azimuth=clamp(drag.azimuth-dx*.005,-.095,1.62)
    elevation=clamp(drag.elevation+dy*.004,.21,1.29)
   }
 }else{
  const {pt,k}=hit(e)
  if(pt){pointer.copy(pt);hasAim=true}
   cv.style.cursor=letter.state.on?'pointer':k?(mode==='design'&&groups[k]?'grab':'pointer'):mode==='yarn'?'crosshair':'default'
 }
}
cv.onpointerleave=()=>hasAim=false
cv.onpointerup=e=>{
 if(leap.state.on){leap.pointerUp(e);return}
 if(!drag||e.pointerId!==drag.id)return
 if(outing||outside){
  if(!drag.moved){
   if(outing&&outing.phase!=='watch'){drag=null;return}
   if(outing&&drag.k==='cat'){playSplash();drag=null;return}
   if(tower){switchTower();drag=null;return}
   ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam)
   if(letter.state.on){letter.pick(ray);drag=null;return}
   if(outside&&garden.touch(ray,tm)){toast('水珠滚落，荷叶轻轻摇晃',1150);drag=null;return}
   const board=ray.ray.intersectPlane(new T.Plane(vec(0,1,0),-pierLevel),vec())
   if(outing&&board&&board.x>=1.013&&board.x<=1.899&&board.z>=-6.449&&board.z<=-3.889){
    callButterfly(board.z);drag=null;return
   }
   const p=ray.ray.intersectPlane(new T.Plane(vec(0,1,0),.68),vec())
   if(p&&Math.abs(p.x)<1.86&&p.z< -3.78&&p.z> -9.32)offerFood(p.x,p.z)
   else $('koi').click()
  }
  drag=null;return
 }
 if(drag.orig){commit(drag.orig);if(drag.stuck)toast('目标位置被占用，已保留最近的可用位置')}
 else if(!drag.moved)act(drag.k,drag.pt)
 drag=null
}
function cancel(){leap?.abort();if(drag?.orig)applyLayout(drag.orig);drag=null;hasAim=false}
cv.onlostpointercapture=cancel;window.onblur=cancel
cv.onwheel=e=>{e.preventDefault();if(leap.state.on){leap.wheel(e.deltaY);return}if(outing){cameraTune=clamp(cameraTune-e.deltaY*.002,-.5,1);return}if(outside){pondZoom=clamp(pondZoom-e.deltaY*.002,0,1);return}dist=clamp(dist+e.deltaY*.008,6.15,20)}
window.onkeydown=e=>{
 if($('modal').open||drag)return
 if(leap?.state.on&&!e.ctrlKey&&!e.metaKey&&(!e.repeat||e.code.startsWith('Arrow'))&&leap.keys(e))return
 if(e.repeat)return
 if(e.code==='KeyJ'&&!e.ctrlKey&&!e.metaKey){leap.open();return}
 if(e.ctrlKey||e.metaKey){
  if(e.code==='KeyZ'&&mode==='design'){e.preventDefault();revert()}return
 }
 if(e.code==='KeyV')$('ui').hidden=!$('ui').hidden
 if(e.code==='KeyN'){letter.open();return}
 if(letter.state.on&&e.code==='Space'){e.preventDefault();letter.cast();return}
 if(letter.state.on&&['KeyC','KeyB','KeyG','KeyL','KeyH','Escape'].includes(e.code))letter.close()
 if(e.code==='KeyL')switchShore()
 if(e.code==='KeyG')$('gardenView').click()
 if(e.code==='KeyF'&&(outside||outing))feedNow()
 if(e.code==='KeyC')returnToRoom()
 if(e.code==='KeyB')switchTower()
 if(e.code==='Space'&&outing){e.preventDefault();playSplash()}
 if(e.code==='Escape'){$('ui').hidden=false;outside=false;focusWeather=false;setMode('play',false)}
 if(e.code==='KeyH')$('home').click()
 if(/^Digit[123]$/.test(e.code))weatherTo(Number(e.code.at(-1))-1)
 if(e.code==='KeyP')photo()
 if(e.code==='KeyD')setHour(1065)
 if(e.code==='BracketLeft'||e.code==='BracketRight')setHour(minute+(e.code==='BracketLeft'?-30:30))
 if(e.code==='KeyT')toggle()
 if(e.code==='KeyR'&&mode==='design')turn()
}
let stride=0,blendWalk=0
function catStep(dt){
 const before=cat.position.clone()
 body.rotation.x=0;parts.pawL.scale.set(1,1,1)
 const excursion=journeyStep(dt)
 const a=trip,toss=a?.ball,age=tm-(a?.when||0)
 let direction=azimuth,walking=false
 if(a){
   if(toss){
    const f=Math.min(1,age/.52)
    yarn.position.lerpVectors(a.start,a.dest,f)
    yarn.position.y=.172+(.48+.78*Math.sin(pi*f))*(1-f)+.092*Math.abs(Math.sin(pi*3*f))
    yarn.rotation.x=tm*6;yarn.rotation.z=-tm*3
   }
   if(!toss||age>.39){
    const p=cat.position;p.y=0
    let step=dt*(toss?1.54:.94)
    while(step>0&&a.path.length){
     const to=a.path[0],delta=to.clone().sub(p),gap=delta.length()
     walking=true;direction=Math.atan2(delta.x,delta.z)
     if(step>=gap){step-=gap;p.copy(a.path.shift())}
     else{p.addScaledVector(delta,step/gap);break}
    }
    if(!a.path.length){
     trip=null;yarn.visible=false
     if(a.seek){asleep=true;skyUI();save()}
     else if(toss){petUntil=tm+.95;complete(2,'抓到啦！再来一次？')}
     else save()
    }
   }
 }
 const x=cat.position.x,z=cat.position.z,pet=Math.max(0,petUntil-tm)
 cat.position.y=((x-.124)**2/1.29**2+(z-.643)**2/1.19**2<1)?.009:-.031
 if(excursion){direction=excursion.angle;walking=excursion.moving;cat.position.y=excursion.y}
 const delta=direction-cat.rotation.y
 cat.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*(outing?14:walking?12:6)))
 const bounce=pet?Math.sin(pi*pet/1.21):0
 stride+=Math.hypot(x-before.x,z-before.z)*2*pi/.6
 blendWalk=damp(blendWalk,walking?1:0,15,dt)
 const walk=blendWalk,rock=Math.sin(stride)
 body.position.y=.004*Math.sin(tm*3)+.021*walk*(1-Math.cos(2*stride))+bounce*.215
 body.rotation.z=.047*walk*rock
 body.position.x=walk*.025*rock
 head.position.z=.06+walk*.072
 head.position.y=.41-walk*.056-.013*walk*Math.cos(stride*2)
 parts.tail.position.z=-.12-.14*walk
 body.scale.z=1+.1*walk
 body.scale.y=1+.014*Math.sin(tm*3)+bounce*.08
 const gaze=hasAim?Math.atan2(pointer.x-x,pointer.z-z)-cat.rotation.y:Math.sin(tm*.91)*.18
 head.rotation.y=damp(head.rotation.y,walking?0:clamp(Math.atan2(Math.sin(gaze),Math.cos(gaze)),-.45,.45),5,dt)
 head.rotation.x=(walking?-.06:-.26)+.035*Math.sin(tm*2)-bounce*.15
 head.rotation.z=.05*Math.sin(tm*1.7)+bounce*.18
 parts.eyes.position.y=.15;parts.eyes.scale.y=pet||tm%4.71>4.55?.1:1
 parts.tail.rotation.y=.45*Math.sin(tm*(walking?6:2.47))-.36
 parts.tail.rotation.z=.083*Math.sin(tm*3.5)
 for(const [i,limb] of [parts.pawL,parts.pawR,parts.hindL,parts.hindR].entries()){
   const hind=i>=2,phase=stride+(i%2)*pi+(hind?pi*.86:0)
   const lift=Math.max(0,Math.sin(phase))*walk
   limb.position.z=(hind?-.12-.112*walk:.11+.054*walk)-.112*walk*Math.cos(phase)
   limb.position.y=(hind?.20:.19)+.084*lift-.025*walk
   limb.rotation.x=.23*walk*Math.cos(phase)-.26*lift-(i===1?bounce*1.48:0)
 }
 if(restBlend>.002){
   const k=restBlend
   head.position.y-=k*.118;head.position.z+=k*.069
   head.rotation.z+=.23*k;head.rotation.x+=.075*k;head.rotation.y*=1-k
   body.scale.y-=.195*k;body.scale.z+=.084*k
   body.rotation.z-=.08*k
   parts.eyes.scale.y=lerp(parts.eyes.scale.y,.095,k)
   parts.tail.rotation.y=lerp(parts.tail.rotation.y,.68+.06*Math.cos(tm*2),k)
   parts.tail.rotation.z=lerp(parts.tail.rotation.z,-.48,k)
   parts.pawL.position.z+=.137*k;parts.pawR.position.z+=.137*k
 }
 poseOuting(dt,excursion)
 heart.visible=pet>0;heart.position.copy(cat.position).add(vec(.05,1.44-.18*pet,0));heart.rotation.y=azimuth;heart.scale.setScalar(.05+bounce)
}
function frame(now){
 const dt=clamp((now-last)/1000,0,.085);last=now;tm+=dt
 sunMinute=damp(sunMinute,leap.state.phase==='card'?1260:minute,leap.state.phase==='card'?2.23:5.5,dt);night=smooth((sunMinute-1065)/110)
 stepSky(dt);leap.step(dt)
 if(!leap.state.on)catStep(dt)
 kitten.step(dt,tm)
 keepsakes?.step?.(dt,tm)
 flyToCat(dt);letter.step(dt);setCamera()
 for(const [i,f] of flowers.entries())f.scale.setScalar(wishes&2?clamp((tm-waterUntil+1.31-.083*i)*2,0,1):0)
 drops.forEach((m,i)=>{
  m.visible=tm<waterUntil
  if(m.visible)m.position.set(.267*Math.sin(i*2.4),1.91-((tm*1.49+i*.072)%1)*1.48,.23*Math.cos(i*2.4))
 })
 outline.visible=!!selected
 if(selected){
  const a=bound(selected)
  outline.box.min.set(a.l,.03,a.b);outline.box.max.set(a.r,.045,a.f)
  outline.material.color.set(drag?.stuck?0xe64f35:0xffdc57)
 }
 paint(tm,night,wishes===31);$('status').hidden=true
 requestAnimationFrame(frame)
}
// Weather reacts to player intent without stealing the ball, interrupting
// an active drag or starting a new route while furniture is being arranged.
const weatherButtons=[...document.querySelectorAll('[data-w]')]
const skyName=['暖阳','阵雨','飘雪']
const call=['邀请栗子晒太阳','带栗子去避雨','陪栗子找暖处']
let dolly=0,approach=0,pan=0
let outside=false,gardenYaw=0,pondZoom=0
let seekAt=Infinity,restBlend=0,wrapBlend=0,focusWeather=false,focusBlend=0,audioOn=false
let envSound
function skyUI(){
 const dark=weather===1||dusk
 $('ui').classList.toggle('storm',weather===1)
 $('ui').classList.toggle('dim',dark)
 $('climateLabel').textContent='窗外 · '+(weather===0&&dusk?'月色':skyName[weather])
 weatherButtons.forEach((b,i)=>{b.classList.toggle('on',weather===i);b.setAttribute('aria-pressed',weather===i)})
 const searching=trip?.seek||seekAt!==Infinity
 $('weatherNote').textContent=asleep?(covered?'盖着小毯，睡得正香':(weather===0&&dusk?'栗子在月光下休息':['栗子正晒着太阳','栗子听着雨声睡着了','栗子在暖光里打盹'][weather])):searching?'栗子在找舒服的位置…':'栗子醒着，想和你玩'
 $('petCare').textContent=asleep?(covered?'轻轻叫醒栗子':'给栗子盖毯子'):searching?'呼唤栗子':weather===0&&dusk?'陪栗子看月亮':call[weather]
 $('gardenView').textContent=outside?'回小屋':'去庭院'
 $('koi').hidden=!outside
 $('gardenView').classList.toggle('on',outside)
 $('zoomWeather').classList.toggle('on',focusWeather)
 $('zoomWeather').lastChild.textContent=focusWeather?'看全屋':'看窗景'
 $('ambience').classList.toggle('on',audioOn)
 $('ambience').lastChild.textContent=audioOn?'静音':'听风雨';pierUI()
}
function wake(){
 seekAt=Infinity
 if(trip?.seek)trip=null
 asleep=covered=false;skyUI()
}
function planRest(){
 if(mode!=='play')setMode('play',false)
 wake();seekAt=tm+.55;skyUI()
}
function weatherTo(n){
 weather=n;if(outing){outing.rest=true;skyUI()}else planRest();save()
 toast((n===0&&dusk?'月光落在地毯上':['阳光穿过窗格','雨落下来了，暖灯自动亮起','雪花飘下来了，屋里暖洋洋'][n]),1750)
}
weatherButtons.forEach((b,i)=>b.onclick=()=>weatherTo(i))
$('weatherCollapse').onclick=()=>{
 $('weatherDetails').hidden=!$('weatherDetails').hidden
 $('weatherCollapse').textContent=$('weatherDetails').hidden?'+':'−'
}
if(innerWidth<840||innerHeight<540)$('weatherCollapse').click()
$('petCare').onclick=()=>{
 if(covered||trip?.seek||seekAt!==Infinity){wake();petUntil=tm+.9}
 else if(asleep){covered=true;toast('盖好啦，晚安栗子')}
 else planRest()
 skyUI();save()
}
$('zoomWeather').onclick=()=>{tower=false;outside=false;focusWeather=!focusWeather;skyUI()}
$('gardenView').onclick=changeGarden
$('koi').onclick=feedNow
// A filtered noise bed and sparse, random impacts. Generated locally, no sample assets.
function makeAmbience(){
 const ctx=new AudioContext(),bed=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate)
 const a=bed.getChannelData(0)
 for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
 const n=ctx.createBufferSource(),air=ctx.createBiquadFilter(),out=ctx.createGain()
 n.buffer=bed;n.loop=true;air.type='lowpass';out.gain.value=0;n.connect(air).connect(out).connect(ctx.destination);n.start()
 let next=0
 return {ctx,step(t,r,s){
  const now=ctx.currentTime
  air.frequency.setTargetAtTime(390+3200*r+95*Math.sin(t*.62),now,.2)
  out.gain.setTargetAtTime(audioOn?.044+.039*r+.012*Math.sin(.71*t):0,now,.16)
  if(t<next||!audioOn||r<.24)return
  next=t+.052+Math.random()*.22
  const tap=ctx.createBufferSource(),band=ctx.createBiquadFilter(),v=ctx.createGain()
  tap.buffer=bed;band.type='bandpass';band.frequency.value=620+Math.random()*2270;band.Q.value=5
  tap.connect(band).connect(v).connect(out)
  v.gain.setValueAtTime(2.5+Math.random()*2,now);v.gain.exponentialRampToValueAtTime(.001,now+.088)
  tap.start(now,Math.random());tap.stop(now+.091)
 }}
}
$('ambience').onclick=async()=>{
 try{envSound??=makeAmbience();await envSound.ctx.resume();audioOn=!audioOn;skyUI()}
 catch{toast('当前浏览器无法开启环境声')}
}
function findRest(){
 // Candidate zones follow the projected sun patch or the bedside light,
 // then fall back to unoccupied rug locations after furniture changes.
 const lamp=groups.move_nightstand.position
 const sunny=weather===0&&!dusk
 const homes=sunny?[[.88,.50],[.88,.91],[.55,1.13],[.24,.59]]:weather===1?
 [[lamp.x+.53,lamp.z+1.26],[-.72,.61],[-.53,.9],[-.6,1.25]]:
 [[-.48,-.16],[-.65,.44],[.04,.19],[.13,.86]]
 const backup=Array.from({length:8},(_,i)=>[.12+.85*Math.cos(i*pi/4),.62+.78*Math.sin(i*pi/4)])
 for(const [x,z] of [...homes,...backup]){
  const dest=vec(x,0,z)
  if(tags.some(k=>inside(dest,bound(k),.425)))continue
  const path=route(dest)
  if(!path)continue
  trip={path,dest,seek:true,when:tm};skyUI();return
 }
 asleep=true;skyUI();save()
}
const duvet=node(body,'duvet')
const cloth=new T.SphereGeometry(1,44,30)
const clothPos=cloth.attributes.position
for(let i=0;i<clothPos.count;i++){
 const x=clothPos.getX(i),y=clothPos.getY(i),z=clothPos.getZ(i)
 const soften=v=>Math.sign(v)*Math.pow(Math.abs(v),.65)
 clothPos.setXYZ(i,soften(x)*.419,.218+soften(y)*.163+.019*Math.sin(x*14)+.009*Math.cos(z*11),soften(z)*.352-.076)
}
cloth.computeVertexNormals()
const quilt=document.createElement('canvas');quilt.width=quilt.height=512
const pen=quilt.getContext('2d');pen.fillStyle='#2c758b';pen.fillRect(0,0,512,512)
for(let i=0;i<24;i++)for(let j=0;j<12;j++){
 pen.fillStyle=(i+j)%2?'#408e9a':'#487581';pen.fillRect(i*512/24,j*512/12,21,42)
 if((i+j)%4===0){pen.fillStyle='#ffe8be';pen.beginPath();pen.arc(i*512/24+10,j*512/12+21,4,0,pi*2);pen.fill()}
}
for(let y of [171,177,270,277]){pen.fillStyle='#ffdd9a';pen.fillRect(0,y,512,3)}
const quiltMap=new T.CanvasTexture(quilt);quiltMap.colorSpace=T.SRGBColorSpace
const bedcover=new T.Mesh(cloth,new T.MeshStandardMaterial({map:quiltMap,roughness:.94}))
duvet.add(bedcover);bedcover.castShadow=bedcover.receiveShadow=true;bedcover.userData.tag='cat';pickable.push(bedcover)
for(let i=0;i<13;i++){
 const theta=2*pi*i/13
 bead(duvet,[.404*Math.cos(theta),.13,.33*Math.sin(theta)-.078],[.071,.031,.072],0xffe6b8)
}
const dream=document.createElement('canvas');dream.width=dream.height=128
const ink=dream.getContext('2d');ink.font='bold 84px Georgia';ink.fillStyle='#fff9d0';ink.shadowColor='#896245';ink.shadowBlur=6;ink.fillText('z',36,78)
const zz=Array.from({length:3},()=>{
 const spr=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(dream),transparent:true,depthWrite:false}))
 scene.add(spr);return spr
})
function stepSky(dt){
 if(!outside||outing||tower)shore=false
 shoreBlend=damp(shoreBlend,shore&&dolly>.915?1:0,3.72,dt)
 lookout=damp(lookout,+(tower&&(outside||outing?.phase==='watch')),4.72,dt)
 uni.slide.value=damp(uni.slide.value,outing?1:0,5,dt)
 sash.position.set(.608-1.114*uni.slide.value,2.12,-2.174)
 dolly=clamp(dolly+(outside?1:-1)*dt/2.06,0,1)
 approach=damp(approach,pondZoom,5.7,dt)
 pan=damp(pan,gardenYaw,6.4,dt)
 if(tm>=seekAt&&mode==='play'&&!trip&&!drag&&tm>petUntil){seekAt=Infinity;findRest()}
 uni.rain.value=damp(uni.rain.value,+(weather===1&&leap.state.phase!=='card'),2.71,dt)
 uni.snow.value=damp(uni.snow.value,+(weather===2&&leap.state.phase!=='card'),2.71,dt)
 restBlend=damp(restBlend,+(asleep&&!trip),4,dt);wrapBlend=damp(wrapBlend,+covered,6,dt)
 duvet.visible=wrapBlend>.018;duvet.scale.setScalar(Math.max(.001,wrapBlend))
 focusBlend=damp(focusBlend,+focusWeather,7,dt)
 zz.forEach((spr,i)=>{
  const u=(tm*.38+i/3)%1
  spr.visible=restBlend>.1;spr.material.opacity=restBlend*Math.sin(pi*u)
  spr.position.copy(cat.position).add(vec(.21+.21*u,.67+.43*u,.08))
  spr.scale.setScalar(.21+.18*u)
 })
 envSound?.step(tm,uni.rain.value,uni.snow.value)
}

// The house and the pier share one cat, its skeleton and the camera. Positions
// below are support surfaces. The animated root is offset by the sole height.
const sole=.0395, pierLevel=-.511
const smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u)}
const arc=(a,b,t)=>smooth((t-a)/(b-a))
const floorLevel=p=>.041*smooth((1.07-((p.x-.124)**2/1.29**2+(p.z-.643)**2/1.19**2))/.14)
const sash=new T.Mesh(new T.BoxGeometry(1.111,.074,.065),new T.MeshStandardMaterial({color:0xfff1ca}))
sash.castShadow=true;scene.add(sash)
const trailView=new T.CatmullRomCurve3([
 vec(1.79,2.18,2.47),vec(1.24,2.22,1.04),vec(.64,2.09,-.24),vec(.43,2.43,-1.49),
 vec(.19,2.41,-2.671),vec(-.95,1.51,-3.08),vec(-.90,.881,-3.37)
])
let shore=false,shoreBlend=0,lens=0,tower=false,lookout=0,cameraTune=0
function pierUI(){
 const o=outing,ready=o?.phase==='watch'
 $('ui').classList.toggle('excursion',!!o)
 $('catOut').textContent=o?(o.back?'正在回屋':'一起回屋'):'带栗子去池边'
 $('pondBar').hidden=!ready&&!outside
 $('shore').hidden=!outside||!!o
 $('shore').textContent=shore?'看全景 L':'赏荷 L'
 $('pondNote').hidden=!o
 $('lilyCount').hidden=$('splash').hidden=!ready
 $('lilyCount').textContent='荷灯 '+petScore+' / 3'
 $('scenic').textContent=tower?(ready?'看栗子':'看池面'):'望塔桥'
 $('catOut').disabled=!!o?.back
 if(o)$('weatherNote').textContent=o.back?'栗子在回家的路上':ready?'栗子在观察水里的鱼':'栗子要去看鱼'
}
function closestFish(p){
 let best=Infinity,point
 for(const f of garden.school){
   const q=f.position.distanceToSquared(p)
   if(q<best){best=q;point=f.position}
 }
 return {point,distance:Math.sqrt(best)}
}
// Test a swept foot envelope against features in their current furniture pose.
// The first arc is solved for minimum extra height, then reused exactly in reverse.
function windowRoute(){
 const desk=groups.move_desk,chair=groups.move_chair,obstacles=[]
 for(const k of tags){
   const g=groups[k]
   if(g!==desk&&g!==chair){
    obstacles.push({...bound(k),h:boxes[k].max.y,k});continue
   }
   for(const o of data.objects){
    if(o.group!==k||o.p[1]<.01)continue
    const p=vec(...o.p).sub(g.userData.home).applyQuaternion(g.quaternion).add(g.position)
    const swap=Math.abs(Math.sin(g.rotation.y))>.5
    const [w,h,d]=o.s,a=(swap?d:w)/2,b=(swap?w:d)/2
    obstacles.push({k,l:p.x-a,r:p.x+a,b:p.z-b,f:p.z+b,h:p.y+h/2})
   }
 }
 obstacles.push({k:'sill',l:-1.24,r:1.34,b:-2.58,f:-1.90,h:1.081})
 const fit=(p,q,minLift,maxLift)=>{
   let lift=minLift
   for(let n=0;n<=48;n++){
     const t=n/48,v=p.clone().lerp(q,t)
     const ratio=t*(1-t)*4
     for(const a of obstacles){
      if(a.h<=v.y+ratio*lift+.0001||!inside(v,a,a.k==='sill'?.138:.203))continue
      if(!ratio)return null
      lift=Math.max(lift,(a.h-v.y+.028)/ratio)
      if(lift>maxLift)return null
     }
   }
   return lift
 }
 const sill=vec(.607,1.081,-2.257),options=[]
 // Keep the route on the right of the sliding pane. A shifted desktop is
 // usable only if the complete paw footprint fits and the laptop stays clear.
 const top=bound('move_desk')
 const ledges=[]
 for(const x of [.644,.565,.717,.494,.799]){
  for(const z of [-1.639,-1.61,-1.54,-1.447]){
   if(x<top.l+.266||x>top.r-.266||z<top.b+.274||z>top.f-.209)continue
   const p=vec(x,.8125,z)
   if(obstacles.some(a=>a.h>.813&&inside(p,a,a.k==='sill'?.178:.255)))continue
   const lift=fit(p,sill,.232,.49)
   if(lift)ledges.push({p,lift})
  }
 }
 ledges.push({p:sill,lift:0})
 const walls=tags.map(bound)
 for(const {p,lift} of ledges){
  for(const x of [.755,.61,.89,.44,.26,.08,-.12,1.07,1.26,-.34,1.43,-.52]){
   for(const z of [-.788,-.93,-1.1,-1.25,-.56,-.39,-.24,-.07,.11,.34]){
    const start=vec(x,0,z)
    if(walls.some(a=>inside(start,a,.326)))continue
    const gap=start.distanceTo(vec(p.x,0,p.z))
    if(gap<(lift?.619:.85)||gap>(lift?1.99:2.22))continue
    const arc=fit(start,p,lift?.448:.504,lift?1.03:.976)
    if(!arc)continue
    const length=cat.position.distanceTo(start)
    const score=length*.24+Math.abs(x-.685)*.29+Math.abs(z+.788)*.27+
      (lift?0:.793)+arc+Math.abs(p.x-.644)*.22+Math.abs(p.z+1.639)*.34
    options.push({score,start,p,lift,arc,gap,sill})
   }
  }
 }
 options.sort((a,b)=>a.score-b.score)
 const paths=new Map()
 for(const option of options){
   const {start}=option,id=start.x+','+start.z
   if(!paths.has(id))paths.set(id,route(start))
   const path=paths.get(id)
   if(path)return {...option,path}
 }
 return null
}
function planJourney(){
 if(trip?.ball)return toast('等栗子追到球，再一起出发吧')
 const plan=windowRoute()
 if(!plan)return toast('栗子找不到安全落点，请挪开窗前的高物件或留出通往窗边的空地',3900)
 const {start,path,p,lift,arc,gap,sill}=plan
 const homePos=cat.position.clone()
 wake();trip=null;yarn.visible=false;setMode('play',false)
 const way=[start.clone(),p,sill,vec(.618,1.081,-2.776),vec(.973,.301,-3.448),vec(1.35,pierLevel,-4.263),vec(1.285,pierLevel,-5.58)]
 way[0].y=floorLevel(start)
 const legs=path.map(point=>{const p=point.clone();p.y=floorLevel(p);return {p,type:'floor'}})
 const routeOut=[
  {p:way[0],type:'turn',duration:.37,yaw:Math.atan2(p.x-start.x,p.z-start.z)},
  {p:way[1],type:'jump',duration:.66+.22*Math.max(0,gap-.85)+.18*(arc-.448),lift:arc},
  {p:way[2],type:'jump',duration:.53,lift},
  {p:way[3],type:'walk',duration:.62},
  {p:way[4],type:'jump',duration:.757,lift:.481},
  {p:way[5],type:'jump',duration:.754,lift:.515},
  {p:way[6],type:'walk',duration:1.04}
 ]
 if(!lift)routeOut.splice(2,1)
 let u=0
 for(const leg of routeOut){leg.fromU=u;u=way.indexOf(leg.p);leg.u=u}
 const steps=[...legs,...routeOut]
 let prev=homePos.clone();prev.y=floorLevel(prev)
 for(const leg of steps){
  leg.from=prev;prev=leg.p
  if(!leg.duration)leg.duration=Math.max(.01,leg.from.distanceTo(leg.p)/1.21)
 }
 const reverse=steps.slice().reverse().filter(s=>s.type!=='turn').map(s=>({...s,from:s.p,p:s.from,u:s.fromU,fromU:s.u}))
 outing={launch:gap>1.28?'越过家具':lift?'借书桌起跳':'直接跳上窗台',home:homePos,phase:'start',when:tm,steps,reverse,index:0,age:0,u:0,back:false,exit:false,tap:-20,feed:-20,followZ:-5.58}
 outside=false;focusWeather=false;tower=false;gardenYaw=pondZoom=0;hasAim=false
 pierUI();save()
}
function returnToRoom(){
 if(!outing){planJourney();return}
 if(outing.back)return
 outing.exit=true
 if(outing.phase!=='watch')toast('栗子站稳就会往回走')
}
function goBack(o){
 const start=cat.position.clone();start.y=pierLevel
 const end=o.reverse[0].from
 const d=start.distanceTo(end)
 o.butterfly=null;o.phase='return';o.back=true;o.index=0;o.age=0
 o.steps=[{type:'turn',duration:.38,p:start,from:start,yaw:0,u:6,fromU:6},...(d>.025?[{type:'walk',p:end,from:start,duration:d/1.2,u:6,fromU:6}]:[]),...o.reverse]
 tower=false;gardenYaw=0;pondZoom=0;cameraTune=0;skyUI();pierUI()
}
function journeyStep(dt){
 const o=outing
 if(!o){if(lens>0)lens=Math.max(0,lens-dt*.93);return null}
 const note=$('pondNote')
 let angle=cat.rotation.y,air=0,compress=0,moving=false,pitch=0,rebound=0
 const place=p=>{cat.position.copy(p);cat.position.y-=sole}
 if(o.phase==='start'){
  note.textContent='正在推窗，等栗子起身'
  if(dolly<=.001&&focusBlend<.015&&tm-o.when>.58)o.phase='go'
 }else if(o.phase==='finish'){
  lens=Math.max(0,lens-dt*.86)
  angle=azimuth;note.textContent='已经到家啦'
  if(!lens){
   outing=null;skyUI();pierUI();save()
   if(o.next)queueMicrotask(o.next)
   if(o.rest)seekAt=tm+.7
  }
 }else if(o.phase==='watch'){
  const z=cat.position.z,x=cat.position.x
  const nearest=closestFish(vec(x-.404,-.68,z))
  const idle=tm-o.tap>1.09
  if(o.exit&&idle){goBack(o);return {angle,air,compress,moving,pitch,rebound,y:cat.position.y}}
  if(idle){
   const b=o.butterfly
   const fishZ=b?b.target:tm-o.feed<3.7?o.followZ:nearest.point.z
   const dz=clamp(fishZ,-6.087,-4.593)-z
   if(b&&!b.met&&Math.abs(dz)<.055)b.met=tm
   if(Math.abs(dz)>(b?.met?9:b?.055:tm-o.feed<3.7?.16:.388)){
    angle=dz<0?-pi:0
    if(Math.cos(angle-cat.rotation.y)>.61){
     cat.position.z+=clamp(dz,-dt*.886,dt*.886);moving=true
    }
   }else angle=b?-1.056:-pi/2
  }else angle=-pi/2
  const inReach=nearest.distance<.78
  note.textContent=o.butterfly?(o.butterfly.met?'嘘，看看栗子的鼻尖…':'栗子看见了蓝蝶') :!idle?'栗子在拍水':inReach?'按空格拍水 · 点栈桥引蝶':'点栈桥引蝶 · 按 F 喂鱼'
  $('splash').classList.toggle('hit',inReach)
  $('splash').classList.toggle('wait',!inReach)
  $('splash').disabled=!idle
 }else{
  lens=Math.min(1,lens+dt*.88)
  o.age+=dt
  while(o.index<o.steps.length-1&&o.age>o.steps[o.index].duration){o.age-=o.steps[o.index++].duration}
  const leg=o.steps[o.index],f=clamp(o.age/leg.duration,0,1),d=leg.p.clone().sub(leg.from)
  angle=leg.yaw??Math.atan2(d.x,d.z)
  let t=f
  if(leg.type==='turn')compress=.62*Math.sin(f*pi)
  if(leg.type==='jump'){
   t=clamp((f-.139)/.695,0,1)
   rebound=Math.sin(pi*clamp((f-.834)/.166,0,1));compress=Math.sin(pi*clamp(f/.139,0,1))+.86*rebound
   pitch=4*t*(1-t)*(.276*(2*t-1)-d.y*.228)+.09*rebound
   air=4*t*(1-t)
  }else if(leg.type!=='turn')moving=true
  const p=leg.from.clone().lerp(leg.p,t)
  p.y+=air*(leg.lift||0)
  if(leg.type==='floor')p.y=floorLevel(p)
  place(p)
  o.u=lerp(leg.fromU||0,leg.u||0,t)
  if(!o.back&&leg.type==='turn')o.u=.137*smooth(f)
  if(!o.back&&leg.type==='jump'&&leg.fromU===0)o.u=.137+(leg.u-.137)*t
  note.textContent=o.back?'一起回屋':o.u<1?o.launch:o.u<3.5?'越过窗台':'跳上栈桥，去看锦鲤'
  if(f>=1&&o.index===o.steps.length-1){
   o.phase=o.back?'finish':'watch';skyUI();pierUI()
  }
 }
 return {angle,air,compress,moving,pitch,rebound,y:cat.position.y}
}
// The visitor is a real articulated model; the forewings and hindwings
// share a hinge on each side of its body. World target follows the cat's gaze.
const visitor=node(scene,'窗外的蓝蝶'),wings=[]
visitor.visible=false
const shell=(parent,pos,size,c,em=0)=>{
 const m=bead(parent,pos,size,c)
 m.material.emissive.set(c);m.material.emissiveIntensity=em
 return m
}
shell(visitor,[0,0,0],[.024,.026,.127],0x493425)
shell(visitor,[0,.002,.057],[.038,.032,.039],0xffac32,.32)
for(const side of [-1,1]){
 const wing=node(visitor,'wing');wings.push(wing)
 for(const fore of [false,true]){
   const v=node(wing,'fan',side*(fore?.091:.071),0,fore?.049:-.047)
   v.rotation.y=side*(fore?-.42:.31)
   const width=fore?.198:.151,depth=fore?.117:.109
   shell(v,[0,0,0],[width,.014,depth],0x243361)
   for(const dy of [-1,1]){
    shell(v,[-side*.017,dy*.005,0],[width*.753,.011,depth*.83],fore?0x38cdf5:0x586efd,.53)
    shell(v,[-side*.035,dy*.009,0],[width*.48,.009,depth*.62],fore?0xafefec:0x49cce5,.46)
    for(let j=-1;j<2;j++)shell(v,[side*(width*.374-.018*j*j),dy*.006,j*.031],[.015,.008,.012],0xffe7ae,.91)
   }
 }
 const feeler=shell(visitor,[side*.018,.022,.086],[.004,.068,.005],0x564039)
 feeler.rotation.set(.91,0,-side*.58)
 shell(visitor,[side*.037,.045,.109],[.012,.012,.012],0xffb841,.5)
}
const wingTrail=Array.from({length:11},()=>sprite(scene,[0,0,0],.111,0x60edf9))
let encounter=0
function callButterfly(z){
 const o=outing
 if(!o||o.phase!=='watch'||tower||tm-o.tap<1.09)return
 const target=clamp(z,-5.845,-4.92)
 o.butterfly={target,start:tm,met:0};o.feed=-20
 cameraTune=0;gardenYaw=0
}
function flyToCat(dt){
 const o=outing,b=o?.butterfly
 const age=b?.met?tm-b.met:0
 const active=b&&o.phase==='watch'&&!tower
 encounter=damp(encounter,active&&b.met&&age<3.23?1:0,3.88,dt)
 visitor.visible=!!active
 wingTrail.forEach(s=>s.visible=!!active)
 if(!active)return
 const t=tm-b.start,near=arc(0,1.55,age)*(1-arc(2.06,3.09,age))
 const fly=arc(2.07,3.96,age)
 const p=visitor.position
 p.set(.823+.16*Math.cos(5*t)*(1-near),.341+.109*Math.sin(t*4.3)*(1-near),b.target+.274+.109*Math.cos(t*3.2)*(1-near))
 p.x-=1.15*(1-arc(0,1.26,t))+.7*fly
 p.y+=.41*(1-arc(0,.86,t))+.93*fly
 p.lerp(head.localToWorld(vec(-.011,.133,.355)),near)
 visitor.rotation.set(.44+.27*Math.sin(t*5),-.96+.48*Math.sin(t*2.67),.24*Math.cos(t*3.1))
 visitor.scale.setScalar((.93-.23*near)*arc(0,.28,t)*(1-arc(3.23,3.87,age)))
 wings.forEach((w,i)=>w.rotation.z=(i?1:-1)*(.55+(.64-.33*near)*Math.sin(31*t)))
 wingTrail.forEach((s,i)=>{
   const phase=(i/11+tm*1.59)%1
   s.position.copy(p).add(vec(Math.cos(2.4*i)*phase*.18,-phase*.32,Math.sin(i*2.4)*phase*.18))
   s.material.opacity=(1-phase)*.48*visitor.scale.x
 })
 if(age>=3.94)o.butterfly=null
}
function offerFood(x=.42,z=-5.64){
 if(!outing){garden.feed(tm,x,z);return}
 if(outing.phase!=='watch')return
 outing.butterfly=null;tower=false;cameraTune=0
 z=clamp(z,-6.03,-4.65)
 garden.feed(tm,clamp(x,.18,.57),z);outing.feed=tm;outing.followZ=z
}
function playSplash(){
 if(outing?.phase!=='watch'||tm-outing.tap<1.09)return
 outing.butterfly=null;tower=false;outing.tap=tm;outing.splashed=false
}

const contact=new T.Mesh(new T.PlaneGeometry(.74,.69),new T.MeshBasicMaterial({map:spriteTex,color:0x2b1515,transparent:true,depthWrite:false,opacity:.64}))
contact.rotation.x=-pi/2;scene.add(contact)
function poseOuting(dt,state){
 contact.visible=!!outing
 contact.position.copy(cat.position);contact.position.y+=sole+.005
 contact.material.opacity=(1-(state?.air||0))*.72
 const o=outing
 if(!o||!state)return
 const {air,compress,moving,pitch,rebound}=state
 body.rotation.x=pitch
 body.scale.z+=air*.157
 parts.tail.rotation.z-=air*.44
 parts.tail.rotation.y+=air*.38
 head.position.y-=rebound*.038
 const age=tm-o.tap,windup=arc(.14,.40,age),strike=arc(.40,.56,age)*(1-arc(.62,.78,age))
 const reach=windup*(1-arc(.67,1.04,age)),standing=o.phase==='watch'
 body.scale.y=1-.162*compress+.046*air-.085*reach
 body.position.y=.005*Math.sin(tm*4)+.012*Number(moving)
 head.rotation.x=.06+.12*air+.29*reach-.27*compress
 if(standing){
  const to=closestFish(vec(cat.position.x-.44,-.68,cat.position.z)).point.clone().sub(cat.position).applyAxisAngle(vec(0,1,0),-cat.rotation.y)
  head.rotation.y=damp(o.gaze||0,clamp(Math.atan2(to.x,to.z),-.69,.69)*(1-reach),6,dt);o.gaze=head.rotation.y
  head.rotation.x+=.18
  const b=o.butterfly
  if(b?.met){
    const age=tm-b.met,lean=arc(0,.67,age)*(1-arc(3.12,3.88,age)),flinch=arc(1.46,1.68,age)*(1-arc(1.86,2.18,age))
    head.rotation.x=lerp(head.rotation.x,-.257-.18*flinch-.26*arc(2.29,3.01,age),lean)
    head.rotation.y=lerp(head.rotation.y,.19*Math.sin(3.5*age)+.44*arc(2.31,3.38,age),lean)
    head.rotation.z+=lean*(.17*Math.sin(4.3*age)-.16)
    head.position.y+=.037*lean-.045*flinch
    parts.eyes.scale.y=1-.92*flinch
    parts.eyes.position.y+=.017*lean
    parts.tail.rotation.y+=lean*.43*Math.cos(6*age)
    body.scale.y+=lean*.038
  }
 }
 for(const [i,paw] of [parts.pawL,parts.pawR,parts.hindL,parts.hindR].entries()){
  const hind=i>=2,phase=(stride/(2*pi)+[0,.5,.5,0][i]+4)%1
  const walk=blendWalk,plant=phase<.54
  const progress=plant?(1-phase/.54):smooth((phase-.54)/.46)
  const swing=(plant?0:Math.sin((phase-.54)/.46*pi))*walk
  paw.position.z=(hind?-.12-.056*walk:.11+.037*walk)+(.298*progress-.149)*walk
  paw.position.y=hind?.20:.19
  paw.rotation.x=.24*swing+(hind?-.57:.44)*air
  paw.position.z+=air*(hind?-.084:.091)
  const center=hind?vec((i===2?-1:1)*.024,-.031,.069):vec((i===0?-1:1)*.002,-.092,.043)
  const radii=hind?[.1065,.1215,.149]:[.0785,.0585,.097]
  paw.updateWorldMatrix(true,false)
  const e=paw.matrixWorld.elements
  const dist=Math.hypot(radii[0]*e[1],radii[1]*e[5],radii[2]*e[9])
  const bottom=center.clone().applyMatrix4(paw.matrixWorld).y-dist
  paw.position.y+=(cat.position.y+sole+.086*swing+(.117+(hind?1:-1)*pitch*.241)*air+(hind?.041*rebound:0)-bottom)/body.scale.y
 }
 if(reach>0){
  const paw=parts.pawL
  const drift=vec(-.147,.205,.377)
  drift.y=lerp(.205,(-.68-cat.position.y+.018)/body.scale.y,strike)
  drift.z+=.065*strike;drift.x-=.045*strike
  const shoulder=vec(-.123,.247,.127),aim=drift.clone().sub(shoulder)
  const axis=vec(-.002,-.092,.043)
  const rot=new T.Quaternion().setFromUnitVectors(axis.clone().normalize(),aim.clone().normalize())
  paw.quaternion.slerp(rot,reach)
  const scale=aim.length()/.226
  paw.scale.y=lerp(1,scale,reach)
  paw.position.lerp(drift.clone().sub(axis.multiply(paw.scale).applyQuaternion(rot)),reach)
  if(age>=.555&&!o.splashed){
    const hit=paw.localToWorld(vec(-.002,-.092,.043))
    const count=garden.slap(tm,hit);o.splashed=true
    if(count){
      const prev=petScore;petScore=Math.min(3,petScore+1)
      toast(prev<3&&petScore===3?'三盏荷灯都亮了！':prev<3?'锦鲤散开了，点亮一盏荷灯':'锦鲤躲开了栗子的小爪子')
      save();pierUI()
    }else toast('水花飞起来了！等鱼游近再试试')
  }
 }
}
function travelCamera(aim){
 const o=outing
 const q=smooth(lens),p=o?o.u:0
 if(q>0){
  const g=trailView.getPoint(clamp(p/6,0,1))
  const t=cat.position.clone().add(vec(0,.343,0))
  const atPier=smooth((p-4.57)/1.43)
  g.lerp(vec(-.97+.53*pan,1.03-.39*cameraTune,-3.371+pan*.55),atPier)
  t.lerp(vec(.71,-.254,lerp(-5.423,t.z,.6)),atPier)
  if(encounter>.001){
   const close=cat.position.clone().add(vec(-1.64,1.035,.871))
   g.lerp(close,encounter);t.lerp(cat.position.clone().add(vec(-.113,.535,.126)),encounter)
  }
  cam.position.lerp(g,q)
  aim.lerp(t,q)
 }
 if(shoreBlend>.001){
   const k=smooth(shoreBlend)
   cam.position.lerp(vec(.104+pan*.31,.19-.32*approach,-3.947-.26*approach),k)
   aim.lerp(vec(-.71+pan*.97,-.462-.074*approach,-6.32+.77*approach),k)
 }
 if(lookout>.001){
  cam.position.lerp(vec(.36,1.18,-5.34),lookout)
  aim.lerp(vec(-.38,.976,-11.4),lookout)
 }
}
function changeGarden(){
 if(outing){returnToRoom();return}
 shore=false;const goOutside=!outside;setMode('play',false);outside=goOutside;focusWeather=false;gardenYaw=pondZoom=0;tower=false;skyUI()
 if(outside)toast('L 赏荷 · C 带栗子来 · B 望塔桥')
}
function feedNow(){
 if(letter.state.on){letter.cast();return}
 if(outing){offerFood(.49,outing.followZ< -5.58?-4.97:-5.97);return}
 tower=false;gardenYaw=0;pondZoom=shore?.28:.92;garden.feed(tm,shore?-.21:0,shore?-5.63:-5.7);toast('锦鲤游过来了！')
}
function switchShore(){
 if(outing)return
 if(!outside)changeGarden()
 shore=!shore;tower=false;gardenYaw=pondZoom=0;pierUI()
 if(shore)toast('轻点荷叶或莲花 · 滚轮靠近 · 拖动赏景',2200)
}
$('shore').onclick=switchShore
function switchTower(){
 if(!outside&&outing?.phase!=='watch')return
 if(outing)outing.butterfly=null
 shore=false;tower=!tower;pondZoom=0;gardenYaw=0;pierUI()
}
$('pierFeed').onclick=feedNow
$('splash').onclick=playSplash
$('scenic').onclick=switchTower
$('catOut').onclick=returnToRoom

const letter=makeFlowerLetter()
leap=makeLeapGame()
keepsakes=makeKeepsakes()
makeUnderstory()
sunroom=makeSunroom()
uni.rain.value=+(weather===1);uni.snow.value=+(weather===2)
restBlend=+asleep;wrapBlend=+covered
sunMinute=minute;night=smooth((minute-1065)/110);cat.rotation.y=.6;refresh();save();requestAnimationFrame(frame)
if(location.hash==='#bird')letter.open()
if(location.hash==='#bell')leap.open()






