'use strict'
const {$,uid,dialog,warn,save,escape:esc}=Desk
const money=n=>'¥'+(Math.abs(n)/100).toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2})
const sum=p=>p.entries.reduce((a,e)=>a+e.delta,0)
const when=t=>new Date(t).toLocaleDateString('zh-CN')
const sign=e=>(e.delta>0?'+ ':'− ')+money(e.delta)
const find=(s,id)=>s.people.find(p=>p.id===id)
const sample=()=>({
  rev:0,shop:'桥边文具店',people:[
    ['林小满',50000,'素描本',12000,'彩铅和画纸'],['周禾',35000,'书法课用纸'],
    ['许阿姨',33000,'水彩套装'],['陈冬',30000,'班级画册',-8000,'先付一部分'],['阿禾',0]
  ].map(([name,a,n,b,m],i)=>({id:'p'+i,name,entries:[a,b].map((delta,k)=>({
    id:'sample'+i+k,delta,note:k?m:n,at:Date.UTC(2026,11,9+k*9)
  })).filter(e=>e.delta)}))
})
let selected='p0'
function names(){
  const q=$('search').value.trim().toLowerCase()
  $('people').innerHTML=Desk.state.people.filter(p=>p.name.toLowerCase().includes(q)).sort((a,b)=>sum(b)-sum(a)).map(p=>
    '<button data-person="'+p.id+'" aria-pressed="'+(selected===p.id)+'"><b>'+esc([...p.name][0])+'</b>'+esc(p.name)+'<span>'+money(sum(p))+'</span></button>'
  ).join('')||'没有匹配的顾客'
}
function paint(s){
  const p=find(s,selected)
  $('shop').textContent=s.shop
  $('total').textContent=money(s.people.reduce((a,p)=>a+sum(p),0))
  $('count').textContent=s.people.length+' 位顾客　·　'+s.people.filter(p=>sum(p)>0).length+' 户待收'
  names()
  $('customer').textContent=p.name
  $('balance').textContent=money(sum(p))
  $('history').innerHTML=p.entries.slice().reverse().map(e=>'<div class="row"><div><b>'+esc(e.note||(e.delta>0?'记账':'收到款项'))+'</b><br><small>'+when(e.at)+'</small></div><div><strong class="'+(e.delta<0?'paid':'')+'">'+sign(e)+'</strong><br><button class="flat" data-undo="'+e.id+'">撤销此笔</button></div></div>').join('')||'<p class="sub">还没有流水，记下第一笔吧。</p>'
  if($('amount'))estimate()
}
function reveal(){if(innerWidth<=820)$('detail').scrollIntoView({block:'start'})}
$('people').onclick=e=>{
  const b=e.target.closest('[data-person]')
  if(!b)return
  selected=b.dataset.person
  paint(Desk.state)
  reveal()
  Desk.tap()
}
$('search').oninput=names
function nameDialog(kind){
  const shop=kind==='shop',adding=kind==='add',id=adding?uid():selected
  const before=shop?Desk.state.shop:adding?'':find(Desk.state,id).name
  dialog(shop?'编辑店名':adding?'新增顾客':'顾客改名',
    '<label>'+(shop?'店名':'顾客姓名')+'<input id="name" required maxlength="18" autofocus value="'+esc(before)+'"></label>',()=>{
      const name=$('name').value.trim()
      save(s=>{
        if(!name)warn('请填写名称')
        if(shop){
          if(s.shop!==before)warn('店名已更新，请关闭后重试')
          s.shop=name
          return
        }
        if(s.people.some(p=>p.name===name&&p.id!==id))warn('已有同名顾客，请补充称呼')
        if(adding)s.people.push({id,name,entries:[]})
        else{
          const p=find(s,id)
          if(p.name!==before)warn('顾客已改名，请重新确认')
          p.name=name
        }
      },'名称已保存',()=>{if(!shop){selected=id;$('search').value='';requestAnimationFrame(reveal)}})
    },'保存')
}
$('rename').onclick=()=>nameDialog('shop')
$('person').onclick=()=>nameDialog('add')
$('edit').onclick=()=>nameDialog('edit')
function cents(){
  const raw=$('amount').value.trim()
  if(!/^\d{1,7}(\.\d{0,2})?$/.test(raw))return 0
  const [n,d='']=raw.split('.')
  return Number(n)*100+Number(d.padEnd(2,'0'))
}
let direction=1
function estimate(){
  const p=find(Desk.state,selected),n=sum(p)+direction*cents()
  $('estimate').textContent='待收 '+money(sum(p))+'　→　'+(n<0?'收款超额':money(n))
}
function post(dir){
  direction=dir
  const id=uid(),p=find(Desk.state,selected),label=dir>0?'记账':'收款'
  let checkedName=p.name
  dialog(p.name+' · '+label,
    '<label>金额（元）<input id="amount" inputmode="decimal" placeholder="0.00" maxlength="10" autocomplete="off" required autofocus></label>'+
    '<label>备注（选填）<input id="memo" maxlength="32" placeholder="用途或商品"></label><div id="estimate"></div><button type="button" id="verifyName" hidden></button>',async()=>{
      const delta=cents()*dir,note=$('memo').value.trim()
      const saved=await save(s=>{
        const live=find(s,p.id)
        if(live.name!==checkedName)warn('顾客已改名，请核对同一账页的新姓名')
        if(!delta)warn('请输入正金额，整数最多 7 位，最多两位小数')
        if(live.entries.some(e=>e.id===id))warn('这笔已经入账')
        if(sum(live)+delta<0)warn('收款不能超过当前待收 '+money(sum(live)))
        live.entries.push({id,delta,note,at:Date.now()})
      },label+'成功 · '+money(delta))
      if(!saved&&$('panel').open){
        const current=find(Desk.state,p.id)
        if(current.name===checkedName)return
        const btn=$('verifyName')
        btn.hidden=false
        btn.textContent='确认仍为同一人 · '+current.name
        $('apply').disabled=true
        btn.onclick=()=>{
          checkedName=current.name
          $('panel').querySelector('h2').textContent=checkedName+' · '+label
          $('error').textContent=''
          btn.hidden=true
          $('apply').disabled=false
          Desk.resize()
        }
        Desk.resize()
      }
    },'确认'+label,()=>{
      $('amount').oninput=()=>{$('error').textContent='';estimate()}
      estimate()
    })
}
$('charge').onclick=()=>post(1)
$('payment').onclick=()=>post(-1)
$('history').onclick=e=>{
  const b=e.target.closest('[data-undo]')
  if(!b)return
  const id=b.dataset.undo,p=find(Desk.state,selected),item=p.entries.find(e=>e.id===id)
  dialog('撤销这笔流水？','<p>'+esc(p.name)+'　'+sign(item)+'</p><p>'+esc(item.note)+'</p><small>仅移除选中的这一笔，其他流水保留。</small>',()=>{
    save(s=>{
      const live=find(s,p.id),index=live.entries.findIndex(e=>e.id===id)
      if(index<0)warn('这笔已撤销，未改动其他流水')
      live.entries.splice(index,1)
      let due=0
      if(live.entries.some(e=>(due+=e.delta)<0))warn('撤销会造成收款超额，请先核对后续收款')
    },'已撤销所选流水')
  },'确认撤销')
}
$('slip').onclick=()=>{
  const s=Desk.state,p=find(s,selected)
  dialog(s.shop+' · 对账条','<b>'+esc(p.name)+'</b><div class="receipt">'+p.entries.map(e=>'<div class="row"><span>'+esc(e.note||when(e.at))+'</span><b>'+sign(e)+'</b></div>').join('')+'</div><h3>待收 '+money(sum(p))+'</h3><small>本机练习 · 打开时的快照</small>',()=>$('panel').close(),'收好')
}
Desk.open('ledger',sample,paint)
