// Use disposable package copies, isolated browser contexts and the actual fixed-port servers.
// Never interact with a listener we did not start.
'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {spawn,spawnSync}=require('node:child_process')
const {once}=require('node:events')
const {chromium,firefox}=require('playwright')
const next=process.argv.includes('--next')
const pack=next?require('./pack-looseleaf-2.cjs'):require('./pack-looseleaf.cjs')
async function save(page,selector){
  await page.click(selector)
  if(next)await settled(page)
}
const settled=p=>p.waitForFunction(()=>!document.body.dataset.saving)
const base=fs.mkdtempSync(path.join(os.tmpdir(),'looseleaf-'))
const root=pack(path.join(base,'candidate'))
const url='http://127.0.0.1:48327/postcard/'
const key='looseleaf.postcard.local-shelf.v2'
const errors=[]
let running
async function start(n){
  const server=path.join(root,'looseleaf-r'+n,'launcher/server.cjs')
  const child=running=spawn(process.execPath,[server],{windowsHide:true,stdio:['ignore','pipe','pipe']})
  child.stderr.on('data',s=>console.error(String(s)))
  await new Promise((resolve,reject)=>{
    child.once('error',reject)
    child.once('exit',()=>reject(Error('Launch failed. Leave any existing server alone.')))
    child.stdout.once('data',resolve)
  })
  const status=await (await fetch(url.replace('postcard/','__looseleaf_r'+n+'_status'))).json()
  const sha=require(path.join(root,'candidate.json')).files['looseleaf-r'+n+'/index.html']
  assert.equal(status.sha256,sha)
}
async function stop(){
  const child=running
  if(child?.exitCode===null&&!child.signalCode){
    const exit=once(child,'exit')
    child.kill()
    await exit
  }
  running=null
}
const snapshot=p=>p.evaluate(()=>{
  const {strokes,signature,activeShelfId,shelfCount}=postcardEvidence()
  return {strokes,signature,activeShelfId,shelfCount,title:document.querySelector('#name').value}
})
async function context(browser){
  const ctx=await browser.newContext({viewport:{width:1280,height:800},serviceWorkers:'block'})
  ctx.setDefaultTimeout(9000)
  ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)))
  await ctx.route('**/*',r=>r.request().url().startsWith(new URL(url).origin+'/')?r.continue():r.abort())
  return ctx
}
async function stroke(p,n=15){
  const box=await p.locator('#paper').boundingBox()
  await p.mouse.move(box.x+24,box.y+75)
  await p.mouse.down()
  for(let i=1;i<=n;i++)await p.mouse.move(box.x+24+i*(box.width-55)/n,box.y+75+28*Math.sin(i/11))
  await p.mouse.up()
}
async function svg(p){
  const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#save')])
  const buffer=fs.readFileSync(await dl.path())
  assert(buffer.includes('looseleaf-postcard-v1'))
  return buffer
}
async function title(p,value){
  await p.fill('#name',value);await p.press('#name','Tab')
}
async function transfer(){
  await start(3)
  const c=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH})
  try{
    const f=await firefox.launch({headless:true})
    try{
      const pages=[]
      for(const browser of [c,f]){
        const ctx=await context(browser),page=await ctx.newPage()
        await page.goto(url)
        pages.push(page)
      }
      for(const [from,to] of [pages,[...pages].reverse()]){
        await stroke(from,45)
        await title(from,from===pages[0]?'海风':'山月')
        const state=await snapshot(from)
        const buffer=await svg(from)
        const drafts=await to.evaluate(()=>postcardEvidence().drafts)
        await to.setInputFiles('#openfile',{name:'transfer.svg',mimeType:'image/svg+xml',buffer})
        await to.waitForFunction(n=>postcardEvidence().drafts===n+1,drafts)
        const opened=await snapshot(to)
        for(const k of ['title','signature','strokes'])assert.equal(opened[k],state[k])
        console.log('PASS transfer',state.title,state.signature,state.strokes)
      }
    }finally{await f.close()}
  }finally{await c.close();await stop()}
}
async function contention(browser){
  const ctx=await context(browser)
  await start(3)
  const gate=await ctx.newPage(), a=await ctx.newPage(), b=await ctx.newPage()
  const pages=[a,b]
  for(const p of [gate,a,b])await p.goto(url)
  const list=()=>gate.evaluate(k=>JSON.parse(localStorage.getItem(k)).items.map(x=>x.title),key)
  async function block(){
    await gate.evaluate(k=>{
      navigator.locks.request(k,()=>new Promise(resolve=>window.release=resolve))
    },key)
    await gate.waitForFunction(()=>!!window.release)
  }
  async function queued(count){
    await gate.waitForFunction(async n=>(await navigator.locks.query()).pending.length===n,count)
  }
  async function release(){
    await gate.evaluate(()=>{window.release();delete window.release})
  }
  async function race(){
    await block()
    await Promise.all(pages.map(p=>p.click('#keep')))
    await queued(2)
    await release()
    await Promise.all(pages.map(settled))
  }
  for(const p of pages)await stroke(p)
  await title(a,'白帆');await title(b,'木舟')
  await race()
  assert.deepEqual((await list()).sort(),['木舟','白帆'])
  for(const p of pages){
    await p.reload()
    await p.getByRole('button',{name:/打开留存.*白帆/}).click()
  }
  await title(a,'白帆甲');await title(b,'白帆乙')
  await race()
  const names=await list()
  assert.equal(names.length,2)
  assert(names.includes('木舟'))
  const winner=names.find(v=>v.startsWith('白帆'))
  assert(['白帆甲','白帆乙'].includes(winner))
  const loser=winner==='白帆甲'?b:a
  const keep=winner==='白帆甲'?a:b
  await loser.waitForFunction(()=>document.querySelector('#keep').textContent.includes('外部'))
  await save(loser,'#fork')
  assert.equal((await list()).length,3)
  assert((await list()).includes((winner==='白帆甲'?'白帆乙':'白帆甲')+' · 副本'))
  // Queue a stale delete behind an update. Confirmation refers to the old revision.
  await block()
  await title(keep,'平安抵达')
  await keep.click('#keep')
  await queued(1)
  loser.once('dialog',d=>d.accept())
  await loser.locator('.shelfCard').filter({hasText:winner}).locator('.shelfRemove').click()
  await queued(2)
  await release()
  await Promise.all(pages.map(settled))
  const before=await list()
  assert(before.includes('平安抵达') && before.length===3)
  await block()
  await title(keep,'等待取消')
  await keep.click('#keep')
  await queued(1)
  await title(keep,'修改未确认')
  await release()
  await settled(keep)
  assert.deepEqual(await list(),before)
  await block()
  await keep.click('#keep')
  await queued(1)
  await keep.close()
  await queued(0)
  await release()
  await stop()
  await start(3)
  await gate.reload()
  assert.deepEqual(await list(),before)
  await gate.getByRole('button',{name:/打开留存.*平安抵达/}).click()
  await title(gate,'恢复写入')
  await save(gate,'#keep')
  await stop()
  await start(3)
  await gate.reload()
  assert((await list()).includes('恢复写入'))
  await gate.getByRole('button',{name:/打开留存.*恢复写入/}).click()
  await gate.evaluate(()=>Object.defineProperty(navigator,'locks',{value:undefined}))
  await title(gate,'缺锁')
  await save(gate,'#keep')
  assert.match(await gate.innerText('#notice'),/Web Locks/)
  assert(!(await list()).includes('缺锁'))
  await svg(gate)
  await ctx.close()
  await stop()
  console.log('PASS queued inserts, conflicting edit + fork, stale delete, changed draft, closed waiter, two server restarts, no Locks + SVG')
}
async function test(browser){
  const ctx=await context(browser),p=await ctx.newPage()
  await start(2)
  await p.goto(url)
  assert.equal((await snapshot(p)).shelfCount,0)
  await title(p,'纸鸢与风')
  await stroke(p)
  await save(p,'#keep')
  const old=await snapshot(p)
  assert.equal(old.strokes,14)
  const backup=await svg(p)
  await stop();await start(3)
  const duplicate=spawnSync(process.execPath,[path.join(root,'launch.cjs'),'r3'],{windowsHide:true,encoding:'utf8',timeout:6000})
  assert.equal(duplicate.status,1)
  assert.match(duplicate.stderr,/occupied/)
  async function verify(state){
    await p.reload()
    await p.click('.shelfOpen')
    assert.deepEqual(await snapshot(p),state)
  }
  await verify(old)
  await stroke(p);await save(p,'#keep')
  const updated=await snapshot(p)
  assert.equal(updated.strokes,15)
  const nextBackup=await svg(p)
  await stop();await start(2);await verify(updated)
  await stop();await start(3);await verify(updated)
  console.log('PASS launch, duplicate refusal, R2 → R3 → R2 → R3',old.signature,updated.signature)
  const b=await ctx.newPage()
  await b.goto(url);await b.click('.shelfOpen')
  await title(p,'保留旧页');await title(b,'另一页');await save(b,'#keep')
  await p.waitForFunction(()=>document.querySelector('#keep').textContent.includes('外部'))
  await save(p,'#fork')
  assert.equal((await snapshot(p)).shelfCount,2)
  await b.close()
  for(let i=3;i<=9;i++){
    await p.click('#new')
    await title(p,'画稿 '+i);await stroke(p)
    await save(p,'#keep')
    assert.equal((await snapshot(p)).shelfCount,Math.min(i,8))
  }
  assert.match(await p.innerText('#notice'),/上限/)
  const nine=await svg(p)
  const full=await p.evaluate(k=>localStorage.getItem(k),key)
  const reloadFull=async()=>{
    await p.reload()
    assert.equal((await snapshot(p)).shelfCount,8)
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),full)
  }
  await stop();await start(2);await reloadFull()
  await stop();await start(3);await reloadFull()
  await p.evaluate(k=>localStorage.setItem(k,'{broken'),key)
  await p.reload()
  await stroke(p)
  await save(p,'#keep')
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),'{broken')
  await svg(p)
  console.log('PASS stale fork, 8/9, full shelf round trip, broken data preserved')
  await ctx.close()
  const clean=await context(browser),q=await clean.newPage()
  await q.goto(url)
  assert.equal((await snapshot(q)).shelfCount,0)
  const load=async buffer=>{
    const before=await q.evaluate(()=>postcardEvidence().drafts)
    await q.setInputFiles('#openfile',{name:'backup.svg',mimeType:'image/svg+xml',buffer})
    await q.waitForFunction(n=>postcardEvidence().drafts===n+1,before)
  }
  await load(nine)
  assert.equal((await snapshot(q)).strokes,1)
  for(const [file,state] of [[backup,old],[nextBackup,updated]]){
    await load(file)
    const restored=await snapshot(q)
    for(const prop of ['signature','title','strokes'])assert.equal(restored[prop],state[prop])
  }
  await q.evaluate(()=>{Storage.prototype.setItem=()=>{throw new DOMException('full','QuotaExceededError')}})
  await save(q,'#keep')
  assert.match(await q.innerText('#notice'),/不足/)
  assert.equal((await snapshot(q)).shelfCount,0)
  await svg(q)
  await q.reload()
  await load(nextBackup)
  await save(q,'#keep')
  assert.equal((await snapshot(q)).shelfCount,1)
  const before=await snapshot(q)
  const frames=[]
  for(let i=0;i<5;i++){
    await q.evaluate(()=>{
      window.trace=[]
      function sample(t){trace.push(t);window.raf=requestAnimationFrame(sample)}
      window.raf=requestAnimationFrame(sample)
    })
    await stroke(q,100)
    const times=await q.evaluate(()=>{cancelAnimationFrame(window.raf);return trace})
    const gaps=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b)
    assert(gaps.length>10)
    frames.push([times.length,+gaps[Math.ceil(gaps.length*.95)-1].toFixed(2),+gaps.at(-1).toFixed(2)])
    assert.equal((await snapshot(q)).strokes,before.strokes+i+1)
  }
  const edited=await snapshot(q)
  await q.click('#undo');assert.equal((await snapshot(q)).strokes,edited.strokes-1)
  await q.click('#redo');assert.equal((await snapshot(q)).signature,edited.signature)
  await save(q,'#keep');await q.reload();await q.click('.shelfOpen')
  assert.deepEqual(await snapshot(q),edited)
  console.log('PASS clean profile, SVG, quota, undo, redo, 5 strokes [frames,P95,max]',JSON.stringify(frames))
  await clean.close()
  await stop()
}
;(async()=>{
  const bad=pack(path.join(base,'corrupt'))
  fs.appendFileSync(path.join(bad,'looseleaf-r3/index.html'),'!')
  const r=spawnSync(process.execPath,[path.join(bad,'launch.cjs'),'check'],{windowsHide:true,encoding:'utf8'})
  assert.equal(r.status,1)
  assert.match(r.stderr,/integrity check failed/)
  console.log('PASS damaged copy rejected')
  if(process.argv.includes('--transfer')){
    await transfer()
    assert.deepEqual(errors,[])
    return
  }
  const browser=process.argv.includes('--firefox')?await firefox.launch({headless:true}):await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH})
  try{console.log(browser.version());if(next)await contention(browser);await test(browser);assert.deepEqual(errors,[])}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{
  await stop()
  if(path.dirname(base)===os.tmpdir()&&path.basename(base).startsWith('looseleaf-'))fs.rmSync(base,{recursive:true,force:true})
})
