// Use disposable package copies, isolated browser contexts and the actual fixed-port servers.
// Never interact with a listener we did not start.
'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {spawn,spawnSync}=require('node:child_process')
const {once}=require('node:events')
const {chromium,firefox}=require('playwright')
const pack=require('./pack-looseleaf.cjs')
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
async function test(browser){
  const ctx=await context(browser),p=await ctx.newPage()
  await start(2)
  await p.goto(url)
  assert.equal((await snapshot(p)).shelfCount,0)
  await title(p,'纸鸢与风')
  await stroke(p)
  await p.click('#keep')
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
  await stroke(p);await p.click('#keep')
  const updated=await snapshot(p)
  assert.equal(updated.strokes,15)
  const nextBackup=await svg(p)
  await stop();await start(2);await verify(updated)
  await stop();await start(3);await verify(updated)
  console.log('PASS launch, duplicate refusal, R2 → R3 → R2 → R3',old.signature,updated.signature)
  const b=await ctx.newPage()
  await b.goto(url);await b.click('.shelfOpen')
  await title(p,'保留旧页');await title(b,'另一页');await b.click('#keep')
  await p.waitForFunction(()=>document.querySelector('#keep').textContent.includes('外部'))
  await p.click('#fork')
  assert.equal((await snapshot(p)).shelfCount,2)
  await b.close()
  for(let i=3;i<=9;i++){
    await p.click('#new')
    await title(p,'画稿 '+i);await stroke(p)
    await p.click('#keep')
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
  await p.click('#keep')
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
  await q.click('#keep')
  assert.match(await q.innerText('#notice'),/不足/)
  assert.equal((await snapshot(q)).shelfCount,0)
  await svg(q)
  await q.reload()
  await load(nextBackup)
  await q.click('#keep')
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
  await q.click('#keep');await q.reload();await q.click('.shelfOpen')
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
  const browser=process.argv.includes('--firefox')?await firefox.launch({headless:true}):await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH})
  try{console.log(browser.version());await test(browser);assert.deepEqual(errors,[])}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{
  await stop()
  if(path.dirname(base)===os.tmpdir()&&path.basename(base).startsWith('looseleaf-'))fs.rmSync(base,{recursive:true,force:true})
})
