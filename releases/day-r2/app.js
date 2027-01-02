'use strict'
const {$,uid,dialog,save,escape:esc,warn,clock}=Desk
// Same room inventory and demonstration date as the original daylight scene.
const fixed=[];
function add(room,...items){
  for(let j=0;j<items.length;j+=3)fixed.push({room,start:items[j]*60,end:items[j+1]*60,by:items[j+2],name:items[j+2]});
}
add(2701,9,10,'Chloe Ye',12.5,13.5,'Felix Ford',15.5,17,'Tara Quinn');
add(2702,10,11.5,'Grace Shaw',13,14,'Tara Quinn',16,17.5,'Henry Hale');
add(2703,8,9.5,'Emma Clarke',12,13,'Tara Quinn',14,15,'Grace Shaw',16.5,17.5,'Nora Song');
add(2706,9.5,10.5,'Henry Hale',11,12,'Lucas Meyer',15,16.5,'Emma Clarke',18,20,'June Lin');
add(2707,9,10.5,'Daniel Chen',13.5,15,'Lucas Meyer',17,18,'Chloe Ye');
add(2601,9,12,'Lucy Li',14,15.5,'Noah Bell',17,18.5,'Henry Hale');
add(2602,9.5,11,'June Lin',13,15.5,'Nora Song',16,17.5,'Emma Clarke');
add(2603,8.5,10.5,'Nora Song',11,12.5,'Grace Shaw',13,14.5,'June Lin',16,17,'Tara Quinn');
add(2604,9.5,11.5,'Chloe Ye',14,15,'Felix Ford',17,18,'Noah Bell');
add(2605,10,12,'Henry Hale',13.5,14.5,'Chloe Ye',16.5,17.5,'Daniel Chen');
add(2801,9,10.5,'Chloe Ye',11.5,12.5,'Henry Hale',14.5,16.5,'Felix Ford');
add(2802,9.5,11.5,'Emma Clarke',13.5,14,'Chloe Ye',15.5,17,'Daniel Chen');
add(2803,10,12.5,'Lucas Meyer',14,16,'Ria Shah',18,19,'Tara Quinn');
add(2804,9,10,'Grace Shaw',11,12.5,'Nora Song',15,17.5,'Henry Hale');
const perFloor=f=>offices[f].rooms.map(r=>f*100+r[0])
const levels=[28,27,26]
let receipt=null
let floor=27,room=2702,day=0,minute=690,heat=false,playing
const span=()=>Number($('duration').value)
const ranges=(s=Desk.state,d=day)=>[...(d===0?fixed:[]),...s.mine.filter(b=>b.day===d)]
const overlaps=(set,r,a,b)=>set.find(t=>t.room===r&&t.start<b&&t.end>a)
const when=b=>clock(b.start)+'–'+clock(b.end)
const rooms=()=>perFloor(floor)
const selected=()=>offices[floor].rooms[rooms().indexOf(room)]
const calendar=()=>new Date(Date.UTC(2026,11,24+day)).toISOString().slice(0,10).replaceAll('-','/')
function stop(){clearInterval(playing);playing=null;$('play').textContent='播放'}
function choose(r,m=minute){
  stop()
  room=r;floor=Math.floor(r/100)
  minute=Math.max(420,Math.min(1185,m))
  $('start').value=clock(minute)
  paint()
  Desk.tap()
}
function detail(b){
  if(!b)return
  stop()
  const info='<h3>'+esc(b.title||'已占用')+'</h3><p>'+esc(b.by)+'　·　'+when(b)+'</p><small>'+calendar()+'　'+b.room+' 室</small>'
  if(!b.owner)return dialog('会议详情',info,()=>$('panel').close(),'返回')
  dialog('我的预约',info,()=>{
    save(s=>{
      const i=s.mine.findIndex(t=>t.id===b.id)
      if(i<0)warn('原预约已撤销，其他预约未变')
      s.mine.splice(i,1)
    },'已撤销原预约')
  },'撤销这次预约')
}
function hint(set){
  const d=span(),end=minute+d,box=$('hint')
  const hit=overlaps(set,room,minute,end)
  const invalid=!Number.isInteger(d)||d<15||d>360||end>1200||!$('start').validity.valid
  box.className=hit||invalid?'conflict':''
  $('reserve').disabled=invalid
  $('reserve').textContent=hit?'检查冲突':'确认预约'
  if(invalid){box.textContent='请选择有效时段，15–360 分钟，20:00 前结束。';return}
  if(!hit){box.textContent='可预约　'+clock(minute)+'–'+clock(end);return}
  if(hit.owner&&hit.start===minute&&hit.end===end&&hit.id===receipt){
    box.className=''
    box.textContent='已预约 · '+hit.room+' 室　'+when(hit)
    $('reserve').textContent='查看已订会议'
    return
  }
  const alt=rooms().find(r=>!overlaps(set,r,minute,end))
  let later=hit.end,t
  while((t=overlaps(set,room,later,later+d)))later=t.end
  box.innerHTML='时段冲突 · '+esc(hit.by)+' '+when(hit)+'<br>'+
    (alt?'<button type="button" id="switch">换到 '+alt+'</button>':'')+
    (later+d<=1200?'<button type="button" id="later">改到 '+clock(later)+'</button>':'')+
    '<button type="button" id="inspect">查看会议</button>'
  if(alt)$('switch').onclick=()=>choose(alt)
  if($('later'))$('later').onclick=()=>choose(room,later)
  $('inspect').onclick=()=>detail(hit)
}
const at=m=>100*(m-420)/780+'%'
function timeline(set){
  const rows=heat?levels:rooms()
  // Keep proportional time marks, with full-size buttons for short events.
  $('shortcuts').innerHTML=set.filter(b=>b.owner&&(heat||rooms().includes(b.room))).map(b=>
    '<button data-id="'+b.id+'">'+b.room+'　'+when(b)+' ›</button>').join('')
  const line=(r)=>{
    const blocks=set.filter(b=>heat?Math.floor(b.room/100)===r:b.room===r)
    const color=b=>b.owner?'own':''
    const strip=(b,style='')=>'<span class="'+color(b)+'" title="'+esc(b.by||'楼层占用')+'" style="left:'+at(b.start)+';width:'+at(b.end-b.start+420)+';'+style+'"></span>'
    if(!heat)return blocks.map(b=>strip(b)).join('')
    const cuts=[...new Set(blocks.flatMap(b=>[b.start,b.end]))].sort((a,b)=>a-b)
    return cuts.slice(0,-1).map((start,i)=>{
      const end=cuts[i+1],used=blocks.filter(b=>b.start<end&&b.end>start)
      if(!used.length)return ''
      const owner=used.some(b=>b.owner)
      return strip({start,end,owner},owner?'':'background:rgba(30,59,56,'+(.12+.8*used.length/perFloor(r).length)+')')
    }).join('')
  }
  $('lanes').innerHTML=rows.map(r=>'<div class="line"><button data-row="'+r+'">'+r+(heat?'F':'')+'</button><div class="lane" data-lane="'+r+'">'+line(r)+'<i style="left:'+at(minute)+'"></i></div></div>').join('')
}
function paint(){
  if(!Desk.state)return
  const set=ranges(),current=rooms(),list=set.filter(b=>b.owner).sort((a,b)=>a.start-b.start)
  const busy=r=>overlaps(set,r,minute,minute+span())
  $('floorName').textContent=floor+'F · '+({26:'会客层',27:'开放办公层',28:'行政层'})[floor]
  $('date').textContent=calendar()
  $('floors').innerHTML=levels.map(f=>'<button data-floor="'+f+'" aria-pressed="'+(floor===f)+'">'+f+'F</button>').join('')
  $('available').textContent=current.filter(r=>!busy(r)).length+' / '+current.length+' 间可约'
  $('rooms').innerHTML=current.map(r=>'<button data-room="'+r+'" aria-pressed="'+(r===room)+'" class="'+(busy(r)?'busy':'')+'">'+r+'<small>'+(busy(r)?'冲突':'可约')+'</small></button>').join('')
  $('picked').textContent=room+' 会议室'
  $('capacity').textContent=selected()[5]+' 席'
  $('time').textContent=clock(minute)
  $('slider').value=minute
  $('mine').innerHTML=list.map(b=>'<button data-id="'+b.id+'">'+esc(b.title)+'<small>'+b.room+'　'+when(b)+'　查看 ›</small></button>').join('')||'<span class="sub">暂无预约</span>'
  const c=$('plan').getContext('2d')
  c.setTransform(2,0,0,2,-580,-250);c.clearRect(290,125,700,385)
  c.lineJoin=c.lineCap='round'
  const pen=inkTools(c)
  pen.shell(floor)
  for(const r of offices[floor].rooms){
    const id=floor*100+r[0]
    pen.suite(r,id,busy(id),minute/60,false,1)
    if(id===room){
      c.lineWidth=3;c.strokeStyle='#127453';c.fillStyle='#66dd961f'
      c.beginPath();c.roundRect(r[1],r[2]-10,r[3],r[4]+10,6);c.fill();c.stroke()
    }
  }
  hint(set)
  timeline(set)
}
$('lanes').onclick=e=>{
  const header=e.target.closest('[data-row]')
  if(header){const r=Number(header.dataset.row);choose(heat?perFloor(r)[0]:r);return}
  const lane=e.target.closest('.lane')
  if(!lane)return
  const rect=lane.getBoundingClientRect(),r=Number(lane.dataset.lane)
  const m=Math.floor(420+780*(e.clientX-rect.left)/rect.width)
  const b=ranges().filter(b=>(heat?Math.floor(b.room/100):b.room)===r&&b.start<=m&&b.end>m).sort((a,b)=>Number(!!b.owner)-Number(!!a.owner))[0]
  if(b){
    $('duration').value=b.end-b.start
    choose(b.room,b.start);detail(b)
  }else choose(heat?perFloor(r)[0]:r,m)
}
$('plan').onclick=e=>{
  const b=$('plan').getBoundingClientRect(),x=290+700*(e.clientX-b.left)/b.width,y=125+385*(e.clientY-b.top)/b.height
  const hit=offices[floor].rooms.find(([,a,t,w,h])=>x>=a&&x<a+w&&y>=t-8&&y<t+h)
  if(hit)choose(floor*100+hit[0])
}
$('shortcuts').onclick=$('mine').onclick=e=>{
  const id=e.target.closest('[data-id]')?.dataset.id
  if(id)detail(Desk.state.mine.find(b=>b.id===id))
}
$('heat').onclick=()=>{
  heat=!heat
  $('heat').setAttribute('aria-pressed',String(heat))
  $('caption').textContent=heat?'楼层占用':'房间时间轴'
  $('heat').textContent=heat?'分房查看':'楼层热力图'
  timeline(ranges())
}
$('slider').oninput=()=>{stop();minute=+$('slider').value;$('start').value=clock(minute);paint()}
$('duration').oninput=()=>{stop();paint()}
$('start').oninput=()=>{
  stop()
  const [h,m]=$('start').value.split(':').map(Number)
  if($('start').validity.valid)minute=h*60+m
  paint()
}
$('play').onclick=()=>{
  if(playing)return stop()
  $('play').textContent='暂停'
  playing=setInterval(()=>{minute=minute>=1185?420:Math.min(1185,minute+5);$('start').value=clock(minute);paint()},300)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
$('prev').onclick=()=>{day--;choose(room)}
$('next').onclick=()=>{day++;choose(room)}
$('date').onclick=()=>{day=0;choose(room)}
$('rooms').onclick=e=>{const b=e.target.closest('button');if(b)choose(+b.dataset.room)}
$('floors').onclick=e=>{const b=e.target.closest('button');if(b)choose(perFloor(+b.dataset.floor)[0])}
$('axes').innerHTML=[7,10,13,16,20].map(n=>'<span>'+clock(n*60)+'</span>').join('')
$('editor').onsubmit=e=>{
  e.preventDefault()
  stop()
  const existing=ranges().find(t=>t.id===receipt&&t.room===room&&t.start===minute&&t.end===minute+span())
  if(existing)return detail(existing)
  const item={id:uid(),day,room,start:minute,end:minute+span(),owner:true,title:$('title').value.trim(),by:$('by').value.trim()}
  save(s=>{
    if(!item.title||!item.by)warn('请填写主题和预约人')
    if(item.end>1200)warn('请在 20:00 前结束')
    if(overlaps(ranges(s,item.day),item.room,item.start,item.end))warn('时段冲突 · 未预约。请换房或改时')
    s.mine.push(item)
  },'预约成功 · '+room+'　'+when(item),()=>{receipt=item.id})
}
window.addEventListener('keydown',e=>{
  if($('panel').open||e.target.closest('input,button')||e.altKey||e.ctrlKey||e.metaKey)return
  if(/^[1-5]$/.test(e.key)&&rooms()[e.key-1])choose(rooms()[e.key-1])
  else if(['ArrowLeft','ArrowRight'].includes(e.key))choose(room,minute+(e.key==='ArrowRight'?15:-15))
  else if(e.key===' ')$('play').click()
  else if(e.key==='Enter'&&!e.repeat)$('editor').requestSubmit()
  else return
  e.preventDefault()
})
Desk.open('day',()=>({rev:0,mine:[]}),paint)
