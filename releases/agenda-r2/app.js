'use strict'
const {$,save,warn,uid,dialog,clock,escape:esc}=Desk
const initial=()=>({rev:0,hours:{start:540,end:1020,project:60,team:30,id:'v0'},tasks:[]})
const times=t=>clock(t.start)+'–'+clock(t.start+t.duration)
const mins=n=>(n>=60?Math.floor(n/60)+' 小时 ':'')+(n%60||!n?n%60+' 分钟':'')
function layout(s){
  const h=s.hours
  const busy=[{name:'客户启动会',start:630,duration:h.project},{name:'预算复核',start:840,duration:h.team}].filter(t=>t.duration)
  const gaps=[]
  let cursor=Math.max(600,h.start)
  for(const b of busy){
    if(cursor<b.start)gaps.push([cursor,Math.min(h.end,b.start)])
    cursor=Math.max(cursor,b.start+b.duration)
    if(cursor>=h.end)break
  }
  if(cursor<h.end)gaps.push([cursor,h.end])
  const tasks=[]
  for(const t of s.tasks.slice().sort((a,b)=>b.priority-a.priority)){
    const gap=gaps.find(([a,b])=>b-a>=t.duration)
    if(!gap)return null
    tasks.push({...t,start:gap[0]})
    gap[0]+=t.duration
  }
  const free=gaps.filter(g=>g[1]>g[0]).map(([a,b])=>({start:a,duration:b-a,gap:true}))
  return {tasks,free,events:[...busy,...tasks,...free].sort((a,b)=>a.start-b.start)}
}
let editing=null,last=null,serial=uid()
const applyTask=(s,t)=>{
  const index=s.tasks.findIndex(x=>x.id===t.id)
  if(editing){
    if(index<0||s.tasks[index].version!==editing.version)warn('这项任务已在另一页修改或删除。草稿保留，请重新核对。')
    s.tasks[index]=t
  }else{
    if(index>=0)warn('这项任务已经保存')
    s.tasks.push(t)
  }
  if(!layout(s))warn('没有连续空档。原有安排未变，请缩短任务或调整工作时段。')
}
const candidate=()=>({name:$('name').value.trim(),duration:+$('duration').value,priority:+$('priority').value,id:editing?.id||serial,version:uid()})
function preview(){
  if(!Desk.state)return
  const slot=$('slot'),btn=$('schedule')
  if(!candidate().name){
    slot.textContent='填写任务后预览时间，不会覆盖已有安排。'
    btn.disabled=true
    return
  }
  try{
    const s=structuredClone(Desk.state),t=candidate()
    applyTask(s,t)
    const result=layout(s)
    const changes=layout(Desk.state).tasks.filter(old=>old.id!==t.id&&result.tasks.find(x=>x.id===old.id)?.start!==old.start)
    slot.textContent='待确认　'+times(result.tasks.find(x=>x.id===t.id))+(changes.length?' · 将调整 '+changes.length+' 项':'')
    btn.disabled=false
  }catch(e){slot.textContent=e.message;btn.disabled=true}
}
function paint(s){
  const r=layout(s)
  $('free').textContent=mins(r.free.reduce((v,t)=>v+t.duration,0))
  $('longest').textContent='最长连续 '+mins(Math.max(0,...r.free.map(t=>t.duration)))
  $('period').textContent=clock(s.hours.start)+'–'+clock(s.hours.end)+' · '+s.tasks.length+' 项任务'
  $('track').innerHTML=r.events.map(t=>{
    const kind=t.gap?'gap':!t.id?'fixed':t.priority?'rush':'task'
    const title=t.gap?'可用 '+mins(t.duration):(t.priority?'优先 · ':'')+esc(t.name)
    const content='<b>'+title+'</b><small>'+times(t)+'</small>'
    return '<div class="block '+kind+(t.start===600?' now':'')+'"><time>'+clock(t.start)+'</time><i></i>'+
      (t.id?'<button class="event" data-task="'+t.id+'">'+content+'</button>':'<div class="event">'+content+'</div>')+'</div>'
  }).join('')
  $('undo').disabled=!last
  preview()
}
function clearEditor(){
  editing=null
  serial=uid()
  $('draft').reset()
  $('schedule').textContent='确认排程'
  $('clear').hidden=true
  $('remove').hidden=true
  preview()
}
$('duration').innerHTML=[15,30,45,60,90,120].map(n=>'<option value="'+n+'" '+(n===30?'selected':'')+'>'+n+' 分钟</option>').join('')
const remove=document.createElement('button')
remove.type='button';remove.id='remove';remove.textContent='删除任务';remove.hidden=true
$('draft').append(remove)
$('clear').onclick=clearEditor
$('track').onclick=e=>{
  const id=e.target.closest('[data-task]')?.dataset.task
  if(!id||Desk.busy)return
  if(editing||$('name').value.trim()){
    Desk.flash('已保留草稿，请提交或取消后再选择')
    $('clear').hidden=false
    return
  }
  editing=Desk.state.tasks.find(x=>x.id===id)
  $('name').value=editing.name
  $('duration').value=editing.duration
  $('priority').value=editing.priority
  $('clear').hidden=remove.hidden=false
  $('schedule').textContent='保存修改'
  $('name').focus()
  $('draft').scrollIntoView({block:'center'})
  Desk.tap()
  preview()
}
// Keep the preview and submit control in the visible strip above a small keyboard.
function fitDraft(){
  if(!document.activeElement?.closest('#draft'))return
  const v=window.visualViewport
  if((v?.height||innerHeight)>510)return
  const start=$('draft').getBoundingClientRect().top+scrollY
  window.scrollTo(0,Math.max(0,start-(v?.offsetTop||0)-6))
}
window.visualViewport?.addEventListener('resize',fitDraft)
$('draft').addEventListener('focusin',()=>requestAnimationFrame(fitDraft))
$('draft').oninput=()=>{
  preview()
  $('clear').hidden=!editing&&!$('name').value
}
$('draft').onsubmit=async e=>{
  e.preventDefault()
  if(Desk.busy||$('schedule').disabled)return
  const t=candidate(),before=editing
  if(!t.name)return
  const rect=$('slot').getBoundingClientRect()
  $('slot').textContent='正在排程…'
  $('schedule').disabled=true
  const ok=await save(s=>applyTask(s,t),'已安排 · '+t.name,()=>{
    last={type:'put',t,before}
    clearEditor()
  })
  if(!ok){
    preview()
    // On short screens report storage failures next to the draft, leaving
    // the retry button reachable even when the virtual keyboard is open.
    if($('sync').classList.contains('bad')){
      $('slot').textContent='未保存，请检查本机存储后重试'
    }
    $('toast').hidden=true
    return
  }
  const dest=document.querySelector('[data-task="'+t.id+'"]')
  if(!dest)return
  if(innerWidth<=820)dest.scrollIntoView({block:'nearest'})
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const end=dest.getBoundingClientRect()
    dest.animate([{transform:'translate('+Math.max(-end.left,rect.left-end.left)+'px,'+(rect.top-end.top)+'px) scale(.83)',opacity:.5},{transform:'none',opacity:1}],{duration:340,easing:'ease-out'})
  }
}
remove.onclick=()=>{
  const t=editing
  dialog('删除任务？','<p>'+esc(t.name)+'</p>',()=>{
    let index
    save(s=>{
      index=s.tasks.findIndex(x=>x.id===t.id&&x.version===t.version)
      if(index<0)warn('这项任务已更新，请刷新后再试')
      s.tasks.splice(index,1)
      if(!layout(s))warn('删除后其他任务无法排入，请先调整时段')
    },'已删除，可撤销',()=>{last={type:'remove',t,index};clearEditor()})
  },'确认删除')
}
$('undo').onclick=()=>{
  const a=last
  if(!a)return
  save(s=>{
    if(a.type==='hours'){
      if(s.hours.id!==a.id)warn('时段已另行修改，无法撤销')
      s.hours={...a.before,id:uid()}
    }else{
      const i=s.tasks.findIndex(x=>x.id===a.t.id)
      if(a.type==='remove'){
        if(i>=0)warn('这项任务已恢复')
        s.tasks.splice(a.index,0,{...a.t,version:uid()})
      }else{
        if(i<0||s.tasks[i].version!==a.t.version)warn('任务已变化，未撤销其他人的修改')
        if(a.before)s.tasks[i]={...a.before,version:uid()}
        else s.tasks.splice(i,1)
      }
    }
    if(!layout(s))warn('撤销后没有足够空档，日程未变')
  },'已撤销上次操作',()=>{last=null})
}
$('hours').onclick=()=>{
  const h=Desk.state.hours
  const range=Array.from({length:25},(_,i)=>480+i*30)
  const choose=(id,label,values,fmt)=>'<label>'+label+'<select id="'+id+'">'+values.map(v=>'<option value="'+v+'" '+(v===h[id]?'selected':'')+'>'+fmt(v)+'</option>').join('')+'</select></label>'
  const len=v=>v?mins(v):'不占用'
  dialog('工作时段','<p class="sub">从 10:00 起排程，优先任务先选时间。</p><div class="row">'+
    choose('start','开始',range,clock)+choose('end','结束',range,clock)+'</div>'+
    choose('project','10:30 客户启动会',[0,30,60,90,120],len)+choose('team','14:00 预算复核',[0,30,60],len),()=>{
      const id=uid(),hours={id}
      for(const key of ['start','end','project','team'])hours[key]=Number($(key).value)
      save(s=>{
        if(s.hours.id!==h.id)warn('排程时段已更新，请重新打开')
        if(hours.end<=Math.max(hours.start,600))warn('结束时间须晚于开始时间和 10:00')
        s.hours=hours
        if(!layout(s))warn('调整后原有任务排不下，请延长时段或缩短任务')
      },'已重新排程',()=>{last={type:'hours',id,before:h}})
    },'应用并重排')
}
Desk.open('agenda',initial,paint)
