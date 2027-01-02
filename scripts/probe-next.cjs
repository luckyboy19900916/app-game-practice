// Run in clean Playwright contexts. Only the named local modules and delivery
// pages are served, on an ephemeral loopback port. Never open personal data.
const {chromium,firefox} = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const http = require('node:http')
const assert = require('node:assert/strict')
const read = p => fs.readFileSync(path.join(__dirname,'..',p))
const scripts = ['surface','ink','ledger','agenda','daylight']
const modules = Object.fromEntries(scripts.map(n=>['/'+n+'.js',read('experiments/'+n+'.js')]))
const kit = '<!doctype html><meta charset="utf-8">'+scripts.map(id=>'<script src="/'+id+'.js"></script>').join('')
const pages = [2,3].map(n=>read('releases/looseleaf-r'+n+'/index.html'))
const releases = require('../releases/manifest.json')
const gallery = require('../docs/works.json').filter(w=>w.m===5&&w.entry.startsWith('releases/')&&w.group!=='其他版本')
const types={'.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg'}
const files=new Map()
for(const work of gallery){
  const entry=releases.find(r=>r.id===work.id)
  for(const f of [entry.path,...Object.keys(entry.dependencies||{})]){
    const type=types[path.extname(f)]
    if(type)files.set('/'+f,{type,f})
  }
}
async function screens(browser){
  const failed=[]
  for(const work of gallery){
    const p=await browser.newPage({viewport:{width:1280,height:800}})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message.slice(0,90)))
    p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))errors.push(r.url().slice(-60))})
    const rows=[]
    try{
      await p.goto(origin+'/'+work.entry)
      for(const [width,height] of [[1280,800],[320,568]]){
        await p.setViewportSize({width,height})
        await p.waitForTimeout(width===320?600:1700)
        const stat=await p.evaluate(()=>{
          const shown=el=>el.clientWidth>0&&el.clientHeight>0&&getComputedStyle(el).visibility==='visible'
          const controls=[...document.querySelectorAll('button,input,select,textarea')].filter(shown)
          const surfaces=[...document.querySelectorAll('canvas,svg')].filter(shown)
          const overflow=Math.max(0,document.documentElement.scrollWidth-innerWidth)
          return {width:innerWidth,overflow,controls:controls.length,surfaces:surfaces.length}
        })
        rows.push(stat)
        if(process.env.REVIEW_SHOTS){
          await p.screenshot({path:path.join(process.env.REVIEW_SHOTS,work.id+'-'+width+'.png')})
        }
      }
    }catch(e){errors.push(e.message.slice(0,90))}
    console.log(JSON.stringify({id:work.id,rows,errors}))
    if(errors.length||rows.length!==2||rows.some(r=>r.overflow>0))failed.push(work.id)
    await p.context().close()
  }
  assert.deepEqual(failed,[],'Page errors, HTTP errors or horizontal overflow: '+failed.join(', '))
}
let version=0
const server=http.createServer((req,res)=>{
  const file=files.get(req.url.split('?')[0])
  if(file){
    res.writeHead(200,{'Content-Type':file.type,'Cache-Control':'no-store'})
    res.end(read(file.f))
    return
  }
  const module=Object.hasOwn(modules,req.url)
  const body=module?modules[req.url]:req.url==='/kit'?kit:req.url==='/postcard/'?pages[version]:null
  if(!body){res.writeHead(404);return res.end()}
  res.writeHead(200,{'Content-Type':(module?'text/javascript':'text/html')+';charset=utf-8','Cache-Control':'no-store'})
  res.end(body)
})
let origin
async function concurrent(browser){
  const ctx=await browser.newContext()
  const [a,b]=await Promise.all([ctx.newPage(),ctx.newPage()])
  const writes=[]
  for(const p of [a,b])await p.goto(origin+'/kit')
  // Both readers see the same unchanged snapshot. Use public scene controls
  // and real localStorage. This is a stale write, not simultaneous threading.
  await a.evaluate(()=>{
    const v=ledger(localStorage,true)
    for(const k of '书林')v.key(k)
    v.key('Enter')
    v.down({id:1,x:720,y:330});v.up({id:1,x:720,y:330})
    for(const k of '阿禾')v.key(k)
    v.key('Enter')
  })
  for(const p of [a,b])await p.evaluate(()=>{
    window.book=ledger(localStorage,true)
    book.down({id:1,x:720,y:396});book.up({id:1,x:720,y:396})
    window.plan=agenda(localStorage,true)
    for(const k of ['n','Enter','Enter'])plan.key(k)
    window.office=daylight(localStorage,true)
    office.key('2')
    for(let i=0;i<8;i++)office.key('ArrowRight')
  })
  for(const [p,sum,task] of [[a,'32.41','校样'],[b,'4.23','取件']]){
    const result=await p.evaluate(([amount,title])=>{
      book.down({id:1,x:620,y:291});book.up({id:1,x:620,y:291})
      for(const k of amount)book.key(k)
      book.key('Enter')
      for(const k of title)plan.key(k)
      plan.key('Tab');plan.key('2')
      for(let i=0;i<45;i++)plan.tick(1/60)
      plan.down({id:1,x:137,y:470});plan.up({id:1,x:137,y:470})
      office.key('Enter')
      return {cents:book.state.total,tasks:plan.state.plan.tasks.map(t=>t.name),room:office.state.note}
    },[sum,task])
    console.log(p===a?'A':'B',result)
    writes.push(result)
    if(p===a){
      assert.deepEqual(result.tasks,['校样'])
      assert.equal(result.cents,3241)
      assert.match(result.room,/预约成功.*11:30–12:30/)
    }
  }
  await a.reload()
  const after=await a.evaluate(()=>({
    cents:ledger(localStorage,true).state.total,
    tasks:agenda(localStorage,true).state.plan.tasks.map(t=>t.name),
    room:daylight(localStorage,true).booking(1,690)?.name
  }))
  console.log('reopen',after)
  // Report defects without making their continued presence a pass condition.
  console.log('observed',{
    firstEntryMissing:after.cents===423,
    firstTaskMissing:!after.tasks.includes('校样'),
    doubleSuccess:writes.every(r=>r.room.includes('预约成功'))
  })
  await ctx.close()
}
async function upgrade(browser,width,height){
  const ctx=await browser.newContext({viewport:{width,height}})
  const p=await ctx.newPage()
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(15000)
  const evidence=()=>p.evaluate(()=>{
    const {signature,strokes,shelfCount,activeShelfId}=postcardEvidence()
    return {signature,strokes,shelfCount,activeShelfId,title:document.querySelector('#name').value}
  })
  async function stroke(fraction){
    const {x,y,width:w,height:h}=await p.locator('#paper').boundingBox()
    await p.mouse.move(x+15,y+h*fraction)
    await p.mouse.down()
    await p.mouse.move(x+w*.75,y+h*(fraction+.12),{steps:26})
    await p.mouse.up()
    await p.click('#keep')
    const r=await evidence()
    assert.equal(r.shelfCount,1)
    return r
  }
  async function reopen(v,expected){
    version=v
    const response=await p.reload()
    assert.deepEqual(await response.body(),pages[v])
    await p.click('.shelfOpen')
    assert.deepEqual(await evidence(),expected)
  }
  version=0
  const initial=await p.goto(origin+'/postcard/')
  assert.deepEqual(await initial.body(),pages[0])
  await p.fill('#name','渡口练习')
  await p.press('#name','Tab')
  const old=await stroke(.23)
  assert.equal(old.title,'渡口练习')
  assert.equal(old.strokes,14)
  await reopen(1,old)
  const updated=await stroke(.51)
  assert.equal(updated.strokes,15)
  assert.notEqual(old.signature,updated.signature)
  await reopen(0,updated)
  await reopen(1,updated)
  const result=await p.evaluate(()=>({
    overflow:document.documentElement.scrollWidth-innerWidth,
    drafts:postcardEvidence().drafts
  }))
  console.log(width,'R2 → R3 → R2 → R3',old.signature,updated.signature,result)
  assert.equal(result.overflow,0)
  assert.deepEqual(errors,[])
  await ctx.close()
}
;(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  origin='http://127.0.0.1:'+server.address().port
  const engine=process.argv.includes('--firefox')?firefox:chromium
  const browser=await engine.launch({headless:true,executablePath:engine===chromium?process.env.CHROME_PATH:undefined})
  try{
    console.log(engine.name(),browser.version())
    if(process.argv.includes('--screens'))return await screens(browser)
    await concurrent(browser)
    for(const [w,h] of [[1280,800],[390,844]])await upgrade(browser,w,h)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close())
