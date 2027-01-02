'use strict'
const $=id=>document.getElementById(id)
const key='dusk.studio.v2'
const names=['按钮','标签','分段','复选','单选','滑杆']
const parts=['Button','Chip','Segmented','Checkbox','Radio','Slider']
const defaults={primary:'#ea643a',font:16,radius:8,gap:8,motion:150,outline:false,mode:'light',
  compare:false,disable:false,selected:0,likes:0,tag:0,segment:0,checks:[true,false],radio:0,slider:32}
const ranges={font:[12,14,16,18,20,24,28,32],gap:[2,4,8,12,16],radius:[0,4,8,12,999],motion:[0,80,150,300]}
let s=structuredClone(defaults), previous=[],next=[],focusId
function flash(t){$('status').textContent=t}
function persist(){
  try{ localStorage.setItem(key,JSON.stringify({s,focusId})) }
  catch{flash('浏览器无法保存，当前可继续使用和导出。')}
}
try{
  const data=JSON.parse(localStorage.getItem(key))
  const v=data?.s
  if(v && Object.keys(defaults).every(k=>typeof v[k]===typeof defaults[k]) &&
    /^#[a-f0-9]{6}$/i.test(v.primary) && Object.keys(ranges).every(k=>ranges[k].includes(v[k])) &&
    ['dark','light'].includes(v.mode) && Number.isInteger(v.selected) && names[v.selected] && Array.isArray(v.checks)){
    s=v
    focusId=data.focusId
  }
}catch{flash('未能读取上次设置，已使用初始主题。')}
let muted=true,audio,master
const sound=$('sound')
function tap(kind=0){
  if(muted||!audio)return
  const t=audio.currentTime
  const buf=audio.createBuffer(1,Math.ceil(audio.sampleRate*.11),audio.sampleRate)
  const out=buf.getChannelData(0)
  let last=0
  for(let i=0;i<out.length;i++){
    const s=i/audio.sampleRate
    last=last*.57+(Math.random()-.5)*.43
    out[i]=last*.27*(Math.exp(-s*95)+(kind&&s>.044?.85*Math.exp((.044-s)*100):0))
  }
  const src=audio.createBufferSource()
  src.buffer=buf
  src.connect(master)
  src.start(t)
}
sound.onclick=async()=>{
  try{
    if(!audio){
      audio=new AudioContext()
      master=audio.createGain()
      master.connect(audio.destination)
    }
    muted=!muted
    master.gain.value=muted?0:1
    sound.textContent=muted?'音效关':'音效开'
    sound.setAttribute('aria-pressed',String(!muted))
    if(!muted){await audio.resume();tap()}
  }catch{sound.textContent='无音效';sound.disabled=true}
}

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t
const rgb=color=>[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
const blend=(a,b,t)=>{
  if(t<=0||a===b)return a;
  if(t>=1)return b;
  const dest=rgb(b);
  return '#'+rgb(a).map((v,i)=>Math.round(mix(v,dest[i],t)).toString(16).padStart(2,'0')).join('');
};
function light(color){
  const [r,g,b]=rgb(color).map(v=>v<=10?v/3294.6:((v/255+.055)/1.055)**2.4);
  return .2126*r+.7152*g+.0722*b;
}
function palette(dark,primary=s.primary){
  const paper=blend('#FFFFFF','#1B1C21',dark),ink=dark>.62?'#F6F6F8':'#17171B';
  const contrast=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
  const bg=light(paper),lum=light(primary);
  const on=lum>.179?'#000000':'#FFFFFF';
  let readable=primary;
  for(let i=1;i<=20&&contrast(bg,light(readable))<4.5;i++)readable=blend(primary,ink,i/20);
  return {paper,ink,primary,on,readable,muted:blend(paper,ink,.64),rule:blend(paper,ink,.23),outline:blend(paper,ink,.52),
    track:blend(paper,ink,.1),edge:contrast(bg,lum)<1.6?blend(paper,ink,.57):primary};
}


function stylesheet(){
  const vars=mode=>{
    const p=palette(Number(mode==='dark'))
    return `  color-scheme: ${mode};
  --surface: ${p.paper};
  --ink: ${p.ink};
  --accent-ink: ${p.readable};
  --edge: ${p.edge};`
  }
  return `/* Add .dusk to a container. Optional data-dusk="light" or "dark". */
:root {
  --primary: ${s.primary};
  --on-primary: ${palette(0).on};
  --font: ${s.font/16}rem;
  --gap: ${s.gap}px;
  --radius: ${s.radius}px;
  --press: ${s.motion}ms;
${vars(s.mode)}
}
[data-dusk="light"] {
${vars('light')}
}
[data-dusk="dark"] {
${vars('dark')}
}
.dusk {
  font: var(--font)/1.45 system-ui, sans-serif;
  color: var(--ink);
  background: var(--surface);
}
.dusk .group, .dusk label {
  display:flex; align-items:center; justify-content:center;
  gap:var(--gap); flex-wrap:wrap; max-width:100%;
}
.dusk :is(button, input) {
  font:inherit; cursor:pointer; max-width:100%;
  color:var(--ink); background:var(--surface); box-sizing:border-box;
  border:2px solid var(--edge); border-radius:var(--radius);
  transition:transform var(--press);
}
.dusk button {
  min-height:44px; padding:.42em var(--gap); overflow-wrap:anywhere;
}
.dusk :is(.primary, [aria-pressed="true"]) {
  background:var(--primary); color:var(--on-primary);
}
${s.outline?'.dusk .primary { background:transparent; color:var(--accent-ink); }':''}
.dusk button[aria-pressed="true"] {text-decoration:underline; text-underline-offset:.18em; text-decoration-thickness:2px}
.dusk .segments {padding:.25em;background:color-mix(in srgb,var(--ink) 10%,var(--surface));border-radius:var(--radius)}
.dusk .segments button {flex:auto}
.dusk input {
  appearance:none; width:1.45em; height:1.45em; margin:0;
}
.dusk input[type=radio] { border-radius:50%; }
.dusk input:checked {
  background:var(--accent-ink); box-shadow:inset 0 0 0 .18em var(--surface);
}
.dusk .group:has(input[type=range]) {width:100%}
.dusk output {min-width:4.6ch; text-align:center; font-variant-numeric:tabular-nums}
.dusk input[type=range] {
  appearance:auto; accent-color:var(--accent-ink); width:min(12em,100%);
  outline:2px solid var(--edge); outline-offset:2px;
}
.dusk :enabled:active {transform:scale(.96)}
.dusk :disabled {opacity:.53; cursor:default}
.dusk :focus-visible {outline:3px solid var(--ink); outline-offset:3px}
@media(prefers-reduced-motion:reduce) {
  .dusk :enabled:active {transform:none}
}
`
}
const templates=[
  '<button class="primary"></button>',
  ...[['全部','诗歌','随笔','旅行','科幻','摄影'],['推荐','最近','热门']].map(items=>
    items.map(t=>`<button>${t}</button>`).join('')),
  '<label><input type="checkbox">书名</label><label><input type="checkbox">作者</label>',
  '<label><input type="radio">升序</label><label><input type="radio">降序</label>',
  '<input aria-label="进度" type="range"><output></output>'
]
const nav=document.querySelector('nav')
const items=[]
names.forEach((name,i)=>{
  nav.insertAdjacentHTML('beforeend',`<button id="pick${i}">${name}</button>`)
  $('pick'+i).onclick=()=>{
    select(i)
    $('demo-'+i+'-0-title').focus()
    items[i*2].a.scrollIntoView({block:'nearest'})
  }
  for(let j=0;j<2;j++){
    const a=document.createElement('article'), id=`demo-${i}-${j}`
    a.innerHTML=`<div><button id="${id}-title">0${i+1} / ${name}</button><span></span></div>
      <section class="dusk"><div class="group${i===2?' segments':i===1?' chips':''}">${templates[i]}</div></section>
      <footer><i class="swatch"></i><code></code></footer>`
    $('grid').append(a)
    $(id+'-title').onclick=()=>select(i)
    const controls=[...a.querySelectorAll('section :is(button,input)')]
    items.push({a,i,j,controls})
    controls.forEach((el,k)=>{
      el.id=id+'-'+k
      if(i===4)el.name=id
      el.addEventListener('focus',()=>select(i))
      const change=()=>{
        const checks=[...s.checks]
        if(i===3)checks[k]=el.checked
        commit([{likes:s.likes+1},{tag:k},{segment:k},{checks},{radio:k},{slider:+el.value}][i])
      }
      el.addEventListener(i<3?'click':'change',change)
      if(i===5)el.oninput=()=>{a.querySelector('output').textContent=el.value+'%'}
    })
  }
})
for(const [k,values] of Object.entries(ranges)){
  for(const value of values)$(k).add(new Option(value+(k==='motion'?' ms':' px'),value))
  $(k).onchange=()=>commit({[k]:+$(k).value})
}
for(const color of ['#ea643a','#17171b','#fefefe','#8872ef','#a9dfd1','#0976f6','#fa3930']){
  const el=document.createElement('button')
  el.style.background=color
  el.id='use-'+color.slice(1)
  el.setAttribute('aria-label','设为 '+color)
  el.onclick=()=>commit({primary:color})
  $('palette').append(el)
}
function select(i){
  s.selected=i
  inspect()
  persist()
}
function inspect(){
  const i=s.selected
  $('name').textContent=names[i]+' / '+parts[i]
  for(const item of items)item.a.classList.toggle('active',item.i===i)
  names.forEach((_,k)=>pressed($('pick'+k),i===k))
  const lines=['border: 2px solid var(--edge);']
  for(const {a,controls} of items.slice(2*i,2*i+2)){
    if(a.hidden)continue
    const dark=a.dataset.dusk==='dark'
    lines.push((dark?'深色':'浅色')+' · --edge: '+palette(+dark).edge+';',
      getComputedStyle(controls[0]).borderTopColor)
  }
  $('snippet').textContent=lines.concat(s.gap+'px 间距').join('\n')
}
function pressed(el,on){el.setAttribute('aria-pressed',String(on))}
function paint(){
  const focus=document.activeElement
  const css=stylesheet()
  if($('sheet').textContent!==css)$('sheet').textContent=$('css').textContent=css
  document.body.style.colorScheme='dark'
  for(const k of Object.keys(ranges))$(k).value=s[k]
  for(const el of $('palette').children)pressed(el,el.id==='use-'+s.primary.slice(1))
  $('primary').value=s.primary
  $('hex').textContent=s.primary
  $('outline').checked=s.outline
  for(const [k,on,t,f] of [['mode',s.mode==='dark','深色','浅色'],['compare',s.compare,'结束对照','明暗对照'],['disable',s.disable,'启用组件','禁用组件']]){
    $(k).textContent=on?t:f
    pressed($(k),on)
  }
  for(const [id,stack] of [['undo',previous],['redo',next]])$(id).setAttribute('aria-disabled',String(!stack.length))
  for(const {a,i,j,controls} of items){
    a.hidden=!!j&&!s.compare
    a.style.display=a.hidden?'none':''
    const dark=(s.mode==='dark')!==!!j
    a.dataset.dusk=dark?'dark':'light'
    a.querySelector('span').textContent=dark?'深色':'浅色'
    a.querySelector('code').textContent='--edge  '+palette(+dark).edge
    controls.forEach((el,k)=>{
      el.disabled=s.disable
      if(i===0)el.textContent='收藏  '+s.likes
      if(i===1||i===2)pressed(el,k===s[i===1?'tag':'segment'])
      if(i===3)el.checked=s.checks[k]
      if(i===4)el.checked=k===s.radio
      if(i===5){
        el.value=s.slider
        a.querySelector('output').textContent=s.slider+'%'
      }
    })
  }
  inspect()
  if(focus?.closest('article') && (focus.disabled || !focus.offsetWidth))
    $('pick'+s.selected).focus()
}
function commit(diff){
  previous.push(s)
  if(previous.length>80)previous.shift()
  next=[]
  s={...s,...diff}
  paint()
  persist()
  tap()
}
function restore(source,dest,label){
  if(!source.length){flash('没有可'+label+'的调整');return}
  const selected=s.selected
  dest.push(s)
  s={...source.pop(),selected}
  paint()
  persist()
  flash('已'+label+'，仍在查看'+names[selected])
  tap(1)
}
$('mode').onclick=()=>commit({mode:s.mode==='dark'?'light':'dark'})
for(const k of ['disable','compare'])$(k).onclick=()=>commit({[k]:!s[k]})
$('primary').onchange=()=>commit({primary:$('primary').value})
$('outline').onchange=()=>commit({outline:$('outline').checked})
$('reset').onclick=()=>commit(Object.fromEntries(['primary','outline',...Object.keys(ranges)].map(k=>[k,defaults[k]])))
$('undo').onclick=()=>restore(previous,next,'撤销')
$('redo').onclick=()=>restore(next,previous,'重做')
$('export').onclick=()=>{
  const link=document.createElement('a')
  const url=URL.createObjectURL(new Blob([$('sheet').textContent],{type:'text/css;charset=utf-8'}))
  link.href=url
  link.download='dusk.css'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),5000)
  tap(1)
  flash('已请求下载 dusk.css。给容器加上 dusk 类即可预览。')
}
addEventListener('keydown',ev=>{
  if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='z'){
    ev.preventDefault()
    $(ev.shiftKey?'redo':'undo').click()
  }
})
document.addEventListener('focusin',ev=>{
  if(ev.target.id){ focusId=ev.target.id;persist() }
})
paint()
if(focusId){
  const el=$(focusId)
  if(el?.offsetWidth&&!el.disabled)el.focus()
  else $('pick'+s.selected).focus()
}
