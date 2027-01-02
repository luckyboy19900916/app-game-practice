// Run from the repository root with Playwright. No personal data or network services.
const assert=require('node:assert/strict')
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const {chromium,firefox}=require('playwright')
const root=path.resolve(__dirname,'..')
const types={css:'text/css',js:'text/javascript',html:'text/html'}
const server=http.createServer((req,res)=>{
  if(!/^\/(?:releases\/(?:(?:ledger|agenda|day)-r2\/(?:index.html|app.js)|counter\/(?:local.js|desk.css))|experiments\/(?:surface|ink)\.js)$/.test(req.url)){
    res.writeHead(404).end();return
  }
  res.writeHead(200,{'Content-Type':types[req.url.split('.').pop()]+';charset=utf-8','Cache-Control':'no-store'})
  res.end(fs.readFileSync(path.join(root,req.url)))
})
const errors=[]
let browser
const widthSet=[[1280,800],[390,844],[844,390],[320,568]]
// Activate DOM buttons directly in the repeated transaction matrix. Keep
// actual pointer/tap coverage for selection, hit tests and the final checks.
const click=(p,id)=>p.evaluate(key=>document.getElementById(key).click(),id)
const field=(p,id,value)=>p.evaluate(([id,v])=>{
  const el=document.getElementById(id)
  el.value=String(v)
  el.dispatchEvent(new Event('input',{bubbles:true}))
},[id,value])
const commit=async p=>{await click(p,'apply');await p.waitForFunction(()=>!document.querySelector('#panel').open,null,{polling:15})}
const view=p=>p.evaluate(()=>Desk.state)
async function openPair(name,width=1280,height=800,deny=false){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:width<900,reducedMotion:"reduce"})
  ctx.setDefaultTimeout(5200)
  if(deny)await ctx.addInitScript(()=>Object.defineProperty(window,'indexedDB',{value:undefined}))
  const pages=await Promise.all([ctx.newPage(),ctx.newPage()])
  for(const p of pages){
    p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
    await p.goto('http://127.0.0.1:'+server.address().port+'/releases/'+name+'-r2/index.html')
    await p.waitForSelector('[data-ready=yes]')
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  return pages
}
async function close(p){await p.context().close()}
async function reset(p){
  await p.reload()
  await p.waitForSelector('[data-ready=yes]')
  return view(p)
}
async function ledger(){
  for(const [w,h] of widthSet.slice(0,2)){
    const [a,b]=await openPair('ledger',w,h)
    const target=p=>p.evaluate(()=>document.querySelector('[data-person=p4]').click())
    const account=s=>s.people.find(p=>p.id==='p4').entries
    const amount=async(p,n)=>{
      await target(p)
      await click(p,'charge');await field(p,'amount',n)
    }
    for(let i=0;i<10;i++){
      await Promise.all([amount(a,'32.41'),amount(b,'4.23')])
      for(const p of w===1280?[a,b]:[b,a])await commit(p)
      await a.waitForFunction(()=>Desk.state.people.find(p=>p.id==='p4').entries.length===2)
      const entries=account(i===9?await reset(a):await view(a))
      assert.equal(entries.length,2)
      assert.equal(entries.reduce((v,e)=>v+e.delta,0),3664)
      await target(a)
      const remove=async e=>{await a.evaluate(id=>document.querySelector('[data-undo="'+id+'"]').click(),e.id);await commit(a)}
      await remove(entries.find(e=>e.delta===423))
      assert.deepEqual(account(await view(a)).map(e=>e.delta),[3241])
      await remove(entries.find(e=>e.delta===3241))
    }
    await Promise.all([amount(a,'32.41'),amount(b,'4.23')])
    await Promise.all([commit(a),commit(b)])
    await a.waitForFunction(()=>Desk.state.people.find(p=>p.id==='p4').entries.length===2)
    await click(a,'payment')
    if(w===390)await a.setViewportSize({width:390,height:340})
    await field(a,'amount','900');await click(a,'apply')
    await a.waitForSelector('#error:not(:empty)')
    assert.match(await a.innerText('#error'),/超/)
    await field(a,'amount','36.64')
    await a.evaluate(()=>{document.querySelector('#apply').click();document.querySelector('#apply').click()})
    await a.waitForSelector('#panel',{state:'hidden'})
    const final=account(await reset(a))
    assert.equal(final.length,3)
    assert.equal(final.reduce((v,e)=>v+e.delta,0),0)
    await close(a)
    console.log('ledger',w,'10 stale pairs, concurrent save, correction and duplicate click')
  }
  const [a]=await openPair('ledger',390,844,true)
  await click(a,'charge');await field(a,'amount','4.23');await click(a,'apply')
  await a.waitForSelector('#error:not(:empty)')
  assert.equal(await a.inputValue('#amount'),'4.23')
  assert.equal((await view(a)).rev,0)
  await close(a)
}
async function agenda(){
  for(const reverse of [false,true]){
    const [a,b]=await openPair('agenda',reverse?390:1280,reverse?844:800)
    for(let i=0;i<10;i++){
      await field(a,'name','校样')
      await field(b,'name','取件')
      for(const p of reverse?[b,a]:[a,b]){
        await click(p,'schedule')
        await p.waitForFunction(()=>!document.querySelector('#name').value)
      }
      const tasks=(await view(reverse?a:b)).tasks
      assert.deepEqual(tasks.map(t=>t.name),reverse?['取件','校样']:['校样','取件'])
      assert.deepEqual(await (reverse?a:b).locator('[data-task] small').allTextContents(),['10:00–10:30','11:30–12:00'])
      await click(b,'undo')
      await b.waitForFunction(()=>Desk.state.tasks.length===1)
      assert.equal((await view(b)).tasks[0].name,'校样')
      await click(a,'undo')
      await a.waitForFunction(()=>!Desk.state.tasks.length)
    }
    await close(a)
  }
  const [a,b]=await openPair('agenda',390,844)
  await click(a,'hours');await a.selectOption('#end','630');await commit(a)
  await b.waitForFunction(()=>Desk.state.rev===1)
  await field(a,'name','校样');await field(b,'name','取件')
  const go=p=>p.evaluate(()=>document.getElementById('schedule').click())
  await Promise.all([go(a),go(b)])
  for(const p of [a,b])await p.waitForFunction(()=>Desk.state.tasks.length===1&&!Desk.busy)
  const other=await a.inputValue('#name')?a:b
  const first=other===a?b:a
  assert.match(await other.innerText('#slot'),/没有连续空档/)
  assert(await other.inputValue('#name'))
  await first.click('[data-task]');await first.selectOption('#duration','15')
  await click(first,'schedule')
  await other.waitForFunction(()=>Desk.state.rev===3)
  await other.selectOption('#duration','15')
  await other.setViewportSize({width:390,height:320})
  await click(other,'schedule')
  await other.waitForFunction(()=>Desk.state.rev===4)
  assert.equal((await reset(other)).tasks.length,2)
  await other.click('[data-task]')
  await field(other,'name','保留编辑草稿')
  await other.click('[data-task]')
  assert.equal(await other.inputValue('#name'),'保留编辑草稿')
  await close(a)
  console.log('agenda 20 ordered pairs and undo, competing for one gap, shorten and retry, reload and draft protection')
}
async function day(){
  const [a,b]=await openPair('day')
  const room=async(p,n)=>p.click('[data-room="'+n+'"]')
  for(const p of [a,b])await click(p,'next')
  for(const [offset,other,count] of [[0,false,1],[30,false,1],[60,false,2],[0,true,2]]){
    for(let n=0;n<10;n++){
      const date=1+n+10*([0,30,60,90].indexOf(other?90:offset))
      for(const [p,time,id] of [[a,'11:30',2702],[b,['11:30','12:00','12:30'][offset/30],other?2701:2702]]){
        await p.evaluate(([d,r])=>{day=d;choose(r)},[date,id])
        await field(p,'start',time)
      }
      const reserve=p=>p.evaluate(()=>document.getElementById('editor').requestSubmit())
      await Promise.all([reserve(a),reserve(b)])
      for(const p of [a,b])await p.waitForFunction(([d,n])=>!Desk.busy&&Desk.state.mine.filter(b=>b.day===d).length>=n,[date,count])
      const records=(await view(a)).mine.filter(x=>x.day===date)
      assert.equal(records.length,count)
      if(count===1){
        const messages=await Promise.all([a,b].map(p=>p.innerText('#toast')))
        assert.equal(messages.filter(s=>s.includes('成功')).length,1)
        assert.equal(messages.filter(s=>s.includes('冲突')).length,1)
      }
    }
    console.log('day',offset,other?'other room':'same room',10*count)
  }
  assert.equal((await reset(a)).mine.length,60)
  await close(a)
  const [p,q]=await openPair('day',390,844)
  let total=0
  for(const floor of [26,28,27]){
    await p.click('[data-floor="'+floor+'"]')
    for(const el of await p.locator('[data-room]').all()){
      await el.tap()
      assert((await p.innerText('#picked')).includes(await el.getAttribute('data-room')))
      total++
    }
  }
  assert.equal(total,14)
  await room(p,2702)
  await field(p,'start','09:34');await field(p,'duration',15);await click(p,'reserve')
  await p.waitForFunction(()=>Desk.state.rev===1)
  await reset(p);await click(p,'heat')
  await p.locator('[data-lane="27"] span.own').first().click()
  assert.match(await p.innerText('#panel'),/09:34–09:49/)
  await q.click('#mine [data-id]');await commit(q)
  await field(q,'start','09:34');await field(q,'duration',15);await click(q,'reserve')
  await q.waitForFunction(()=>Desk.state.rev===3)
  await click(p,'apply');await p.waitForSelector('#error:not(:empty)')
  assert.match(await p.innerText('#error'),/已撤销/)
  assert.equal((await reset(p)).mine.length,1)
  await close(p)
  console.log('day 14 rooms, minute-precision heat map and stale cancellation')
}
;(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  browser=process.env.REVIEW_BROWSER==='firefox'?await firefox.launch({headless:true}):await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH})
  console.log('Browser',browser.version())
  try{
    const tests=[ledger,agenda,day]
    assert(!process.argv[2]||tests.some(t=>t.name===process.argv[2]),'Choose ledger, agenda or day')
    for(const test of tests){
      if(!process.argv[2]||process.argv[2]===test.name)await test()
    }
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close())
