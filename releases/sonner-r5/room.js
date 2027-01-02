'use strict'
const $=id=>document.getElementById(id)
const {toast,ToastState}=__core
const {items,crops,protocol}=__fixture.fixture
const rows=items.map((item,i)=>({...item,i,caption:item.defaultCaption,crop:item.defaultCrop,
  caret:[0,0,'none'],dry:false,printed:false,job:null}))
const slots=[null,null], field=$('caption'), storageKey='studies:darkroom:r5'
let current=rows[0], serial=0, epoch=0, dirty=false, sound=null, bus=null, enabled=false
const dual=$('dual')
dual.checked=new URLSearchParams(location.search).get('mode')!=='desk'
ToastState.subscribe(event=>{
  if(!event.dismiss && event.id==='bench') $('message').textContent=event.title
})
function note(text){toast(text,{id:'bench'})}
function clickSound(pitch=720){
  if(!enabled)return
  const osc=sound.createOscillator(), gain=sound.createGain(), t=sound.currentTime
  osc.frequency.setValueAtTime(pitch,t)
  osc.frequency.exponentialRampToValueAtTime(pitch*.2,t+.085)
  gain.gain.setValueAtTime(.055,t)
  gain.gain.exponentialRampToValueAtTime(.0001,t+.13)
  osc.connect(gain).connect(bus)
  osc.start(t);osc.stop(t+.14)
}
$('sound').onclick=()=>{
  if(!sound){sound=new AudioContext();bus=sound.createGain();bus.connect(sound.destination)}
  sound.resume();enabled=!enabled;bus.gain.value=enabled?1:0
  $('sound').textContent=enabled?'音效开':'音效关'
  $('sound').setAttribute('aria-pressed',enabled);clickSound()
}
const picture=r=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+crops.find(c=>c.id===r.crop).viewBox+'" aria-hidden="true">'+__art.ART[r.art]+'</svg>'
function element(parent,tag,text=''){
  const el=document.createElement(tag)
  el.textContent=text;parent.append(el);return el
}
function remember(){
  current.caret=[field.selectionStart,field.selectionEnd,field.selectionDirection]
  current.scroll=field.scrollTop
}
function resume(){
  field.focus({preventScroll:true})
  field.setSelectionRange(...current.caret);field.scrollTop=current.scroll||0
}
function select(r){
  remember();current=r;field.value=r.caption;$('crop').value=r.crop
  render();resume()
}
for(const r of rows){
  const b=element($('films'),'button')
  b.id=r.id;b.onclick=()=>select(r)
  r.thumb=element(b,'div')
  const text=element(b,'div')
  element(text,'b','0'+(r.i+1)+'　'+r.title)
  r.tag=element(text,'span')
}
const cells=slots.map((_,i)=>{
  const el=element($('queue'),'article')
  el.id='slot'+i
  const info=element(el,'div')
  return {el,title:element(info,'b'),state:element(info,'span')}
})
function countdown(j){
  return Math.max(0,j.phase==='hold'?j.left:j.until-performance.now())
}
const nameOf=j=>j.phase==='ready'?'待印样':j.phase==='hold'?'已取消 · 留位':'显影 '+Math.ceil(countdown(j)/1000)+' 秒'
function status(){
  for(const r of rows){
    r.tag.textContent=r.job?nameOf(r.job):r.printed?'已印样':'草稿'
    if(r===current)$('state').textContent=r.tag.textContent+(r.dry?' · 晾片中':'')
  }
  slots.forEach((j,i)=>cells[i].state.textContent=j?nameOf(j):'可接片')
}
function showSlot(j,i){
  const {el,title}=cells[i]
  for(const b of el.querySelectorAll('button'))b.remove()
  el.dataset.phase=j?.phase||'empty'
  title.textContent=(i?'B':'A')+'　'+(j?j.row.title:'空槽')
  if(!j)return
  const phase=j.phase, version=j.version, session=epoch
  function button(text,act){
    const b=element(el,'button',text)
    b.setAttribute('aria-label',text+' · '+j.row.title)
    b.onpointerdown=e=>{if(document.activeElement===field)e.preventDefault()}
    b.onclick=e=>{
      if(slots[i]!==j||phase!==j.phase||version!==j.version||session!==epoch)return
      if(!dual.checked&&current!==j.row){select(j.row);return}
      // Chrome can count "switch → cancel" as a double tap. Protect only
      // a second hit on the same spot after a destructive change of controls.
      if(e.detail>1 && j.guard && performance.now()-j.guard.at<500 &&
        Math.hypot(e.clientX-j.guard.x,e.clientY-j.guard.y)<22)return
      if(text==='取消'||text==='恢复'){
        j.guard={at:performance.now(),x:e.clientX,y:e.clientY}
      }
      remember();act();render();resume()
    }
  }
  if(!dual.checked&&j.row!==current){button('切回底片',()=>{});return}
  if(phase==='hold'){
    button('恢复',()=>{
      j.phase=j.left>0?'working':'ready';j.until=performance.now()+j.left;j.version++
      note(j.row.title+'已回到原槽，顺序不变。');clickSound()
    })
    button('移出',()=>{if(!confirm('从接片台移出「'+j.row.title+'」？下次需要重新显影。'))return;release(j);note(j.row.title+'已移出，底片草稿保留。')})
  }else{
    if(phase==='ready')button('印样',()=>{
      j.row.printed=true;dirty=true;release(j)
      note(j.row.title+'已印好。选取该片可保存 SVG。');clickSound(1200)
    })
    button('取消',()=>{
      j.left=countdown(j);j.phase='hold';j.version++
      note(j.row.title+'已取消。恢复可继续，移出可释放本槽。');clickSound(340)
    })
  }
}
function release(j){slots[j.i]=null;j.row.job=null}
function render(){
  for(const r of rows){
    $(r.id).setAttribute('aria-pressed',r===current)
    if(r.thumb.dataset.crop!==r.crop){r.thumb.innerHTML=picture(r);r.thumb.dataset.crop=r.crop}
  }
  $('title').textContent='0'+(current.i+1)+'　'+current.title
  $('image').innerHTML=picture(current)
  $('mark').textContent='35 MM　/　0'+(current.i+1)+'　'+(current.printed?'成品':'校样')
  $('dry').textContent=current.dry?'取回晾片':'挂上晾片架'
  $('export').disabled=!current.printed
  $('develop').disabled=!!current.job||!slots.includes(null)||current.printed
  $('develop').textContent=current.job?'已在接片台':current.printed?'已印样':slots.includes(null)?'送去显影':'双槽已满'
  slots.forEach(showSlot);status();caption()
}
function caption(){
  $('legend').textContent=current.caption||'（无题签）'
  $('count').textContent=current.caption.length+' / 90'
}
function edit(){
  remember()
  if(current.caption===field.value&&current.crop===$('crop').value)return
  const changed=current.job||current.printed||current.crop!==$('crop').value
  if(current.job)release(current.job)
  current.printed=false;dirty=true;current.caption=field.value;current.crop=$('crop').value
  if(changed){render();note(current.title+'已改动，请重新显影。')}else caption()
}
field.oninput=edit;$('crop').onchange=edit
dual.onchange=()=>{render();note(dual.checked?'可在另一张底片上直接操作。':'单片操作，先切回对应底片。')}
$('develop').onclick=()=>{
  const i=slots.indexOf(null)
  if(i===-1||current.job||current.printed)return
  current.job=slots[i]={i,row:current,version:++serial,phase:'working',until:performance.now()+protocol.developMs}
  render();note(current.title+'已入槽，显影时可继续编辑另一张。');clickSound(460)
}
setInterval(()=>{
  const done=slots.filter(j=>j?.phase==='working'&&!countdown(j))
  for(const j of done){j.phase='ready';j.version++;showSlot(j,j.i)}
  if(done.length){note(done.map(j=>j.row.title).join('、')+'显影完成，可印样。');clickSound(950)}
  if(slots.some(j=>j?.phase==='working')||done.length)status()
},200)
$('dry').onclick=()=>{current.dry=!current.dry;dirty=true;render();note(current.title+(current.dry?'已挂上晾片架。':'已取回。'))}
$('inspect').onclick=()=>{
  const row=current,run=epoch
  note(row.title+'正在检查整张底片…')
  setTimeout(()=>{if(run===epoch)note(row.title+'曝光检查完成，模拟底片可用。')},protocol.inspectionMs)
}

$('save').onclick=()=>{
  const data=JSON.stringify(rows.map(({id,caption,crop,dry,printed})=>({id,caption,crop,dry,printed})))
  try{
    localStorage.setItem(storageKey,data)
    if(data!==localStorage.getItem(storageKey))throw Error()
    dirty=false;note('已在本机留档。未印的底片读档后需重新显影。')
  }catch{note('留档失败，当前草稿仍在。')}
}
$('load').onclick=()=>{
  let data
  try{
    const raw=localStorage.getItem(storageKey)
    if(!raw)return note('尚无本机留档。')
    if(raw.length>8000)throw Error()
    data=JSON.parse(raw)
    if(!Array.isArray(data)||data.length!==rows.length||!data.every((r,i)=>
      r?.id===rows[i].id&&Object.keys(r).length===5&&typeof r.caption==='string'&&r.caption.length<=90&&
      crops.some(c=>c.id===r.crop)&&typeof r.dry==='boolean'&&typeof r.printed==='boolean'))throw Error()
  }catch{return note('无法读取这份留档，当前草稿未更改。')}
  if((dirty||slots.some(Boolean))&&!confirm('要替换三张草稿并清空接片台吗？'))return
  epoch++;slots.fill(null);dirty=false
  rows.forEach((r,i)=>Object.assign(r,data[i],{job:null,caret:[0,0,'none'],scroll:0}))
  field.value=current.caption;$('crop').value=current.crop;render();note('三张底片已读回。')
}
$('export').onclick=()=>{
  if(!current.printed)return
  const ns='http://www.w3.org/2000/svg', el=document.createElementNS(ns,'svg')
  const add=(tag,attrs,text)=>{
    const n=document.createElementNS(ns,tag)
    for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v)
    if(text)n.textContent=text.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,'�')
    el.append(n);return n
  }
  const lines=current.caption.split('\n').flatMap(p=>p.match(/.{1,18}/gu)||[' '])
  const h=320+24*lines.length
  el.setAttribute('width',360);el.setAttribute('height',h)
  add('title',{},current.title);add('desc',{},current.caption)
  add('rect',{width:360,height:h,fill:'#f2e8d0'})
  const pic=$('image').firstElementChild.cloneNode(true)
  for(const [k,v] of Object.entries({x:20,y:20,width:320,height:240}))pic.setAttribute(k,v)
  el.append(pic)
  lines.forEach((line,i)=>add('text',{x:20,y:288+i*24,'font-size':16,'xml:space':'preserve'},line))
  add('text',{x:20,y:h-16,'font-size':12,fill:'#70502f'},current.title+' · 雨后暗房')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(el)],{type:'image/svg+xml'}))
  a.download=current.id+'-print.svg';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
field.value=current.caption;$('crop').value=current.crop
render();note('先选一张底片送去显影，再为下一张写题签。')
