// Node 24 + Playwright. No existing browser profile or external web server.
const {chromium,firefox}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs'), path=require('node:path'), {pathToFileURL}=require('node:url')
const pageURL=folder=>pathToFileURL(path.resolve(__dirname,'..','releases',folder,'index.html')).href
const errors=[]
async function page(browser,width,height,touch=false){
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(16000)
  return p
}
async function darkroom(browser){
  const sizes=new Map()
  for(const dual of [false,true]){
    for(const mobile of [false,true]){
      const p=await page(browser,...(mobile?[390,844]:[1280,800]),mobile)
      const hit=sel=>p.locator(sel)[mobile?'tap':'click']()
      const clickButton=(id,label)=>hit('#slot'+id+' button:has-text("'+label+'")')
      await p.clock.install()
      for(let n=0;n<5;n++){
        await p.goto(pageURL('sonner-r5')+(dual?'':'?mode=desk'))
        const proof=await p.locator('#image svg').evaluate(el=>[el.clientWidth,el.clientHeight])
        if(sizes.has(mobile))assert.deepEqual(proof,sizes.get(mobile))
        sizes.set(mobile,proof)
        const films=['#window','#umbrella','#platform']
        films.push(...films.splice(0,n%3))
        for(const f of films.slice(0,2)){
          await hit(f);await hit('#develop')
        }
        await hit(films[2])
        const field=p.locator('#caption')
        const text='雨 <&> ☁ '+n+'\n'+'小路 · '.repeat(9)
        await field.fill(text)
        const selection=()=>field.evaluate(el=>[el.value,el.selectionStart,el.selectionEnd,el.selectionDirection,document.activeElement===el])
        await field.evaluate(el=>el.setSelectionRange(2,6,'backward'))
        const original=await selection()
        const target=n%2, other=1-target
        const order=()=>p.locator('#queue article b').allTextContents()
        const slots=await order()
        async function task(i,label){
          if(!dual)await clickButton(i,'切回')
          await clickButton(i,label)
          if(!dual)await hit(films[2])
          assert.deepEqual(await selection(),original)
        }
        if(target)await p.clock.fastForward(9500)
        await task(target,'取消')
        assert.equal(await p.locator('#slot'+target).getAttribute('data-phase'),'hold')
        await p.clock.fastForward(9900)
        assert.equal(await p.locator('#slot'+other).getAttribute('data-phase'),'ready')
        await task(target,'恢复')
        assert.deepEqual(await order(),slots)
        await task(other,'印样')
        await p.clock.fastForward(9500)
        await task(target,'印样')
        await p.keyboard.insertText('过')
        const updated=text.slice(0,2)+'过'+text.slice(6)
        assert.equal(await field.inputValue(),updated)
        await hit('#save');await p.reload();await hit('#load')
        await hit(films[2]);assert.equal(await field.inputValue(),updated)
        await hit(films[0]);assert.equal(await p.locator('#export').isEnabled(),true)
        await p.evaluate(()=>localStorage.setItem('studies:darkroom:r5','[{'))
        await hit('#load');assert.equal(await p.locator('#export').isEnabled(),true)
      }
      await p.context().close()
    }
    console.log('PASS darkroom',dual?'dual':'single',10,[...sizes.values()])
  }
}
async function island(browser,tier){
  const p=await page(browser,1280,800)
  const url=pageURL('isle-r2')+'?quality='+tier
  const data=()=>p.locator('#moon-ui').evaluate(el=>({...el.dataset}))
  const kept=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('studies:isle:r2')))
  const click=id=>p.click('#'+id)
  const wait=fn=>p.waitForFunction('('+fn+')(document.getElementById("moon-ui")?.dataset)',null,{timeout:35000})
  await p.addInitScript(()=>{
    window.framesSeen=[]
    requestAnimationFrame(function tick(t){
      if(document.getElementById('status')?.hidden)window.framesSeen.push(t)
      requestAnimationFrame(tick)
    })
  })
  await p.goto(url)
  await wait(d=>d?.trailMode==='walk')
  assert.equal(await p.locator('#route').getAttribute('data-quality'),tier)
  const initial=await p.evaluate(()=>window.framesSeen[0]||performance.now())
  await click('weather')
  if(process.argv.includes('--profile')){
    await wait(d=>Number(d.rain)>.95)
    await p.evaluate(()=>{window.framesSeen.length=0})
    await p.waitForFunction(()=>window.framesSeen.at(-1)-window.framesSeen[0]>=60000,null,{timeout:75000})
    const intervals=await p.evaluate(()=>framesSeen.slice(1).map((t,i)=>t-framesSeen[i]))
    intervals.sort((a,b)=>a-b)
    console.log(tier,'rain at dock',intervals.length,'P95',intervals[Math.ceil(intervals.length*.95)-1].toFixed(2),
      'max',intervals.at(-1).toFixed(2),'ms')
  }
  await click('forward')
  await wait(d=>d.phase==='roam');await click('forward')
  await wait(d=>d.phase==='play')
  async function recover(){
    const before=await kept()
    assert(before.rain)
    await p.reload()
    await wait(d=>Number(d?.rain)>.9)
    assert.deepEqual(await kept(),before)
    assert.equal(await p.evaluate(()=>document.body.scrollWidth<=innerWidth),true)
  }
  for(let i=0;i<3;i++){
    await p.keyboard.down('Space')
    await wait(d=>Number(d.charge)>Math.max(.54,Number(d.low)))
    await p.keyboard.up('Space')
    await wait(d=>d.air==='true');await wait(d=>d.air==='false')
    assert.equal((await kept()).water,i+1)
    if(!i)await recover()
  }
  await wait(d=>d.phase==='wish')
  await click('forward');await wait(d=>d.trailMode==='walk')
  for(let i=0;i<3;i++){
    await click('forward');await wait(d=>Number(d.nearLamp)>=0)
    assert.equal(Number((await data()).nearLamp),i)
    await click('forward');await wait(d=>d.trailMode==='puzzle')
    if(!i){
      await click('tl-set')
      await wait(d=>d.trailMode==='puzzle'&&JSON.parse(localStorage.getItem('studies:isle:r2')).wrong===1)
    }
    for(let k=0;k<[2,3,4][i];k++){
      await click(i===1?'tl-left':'tl-right')
      if(i===1&&!k){
        await wait(d=>d.rotation==='2');await recover();assert.equal((await data()).rotation,'2')
      }
    }
    await click('tl-set');await wait(d=>d.trailMode==='walk')
    assert.equal((await kept()).stone,i+1)
    await p.waitForTimeout(730)
  }
  await click('forward')
  await p.waitForFunction(()=>document.getElementById('forward').textContent==='放飞天灯')
  await click('forward');await wait(d=>d.trailMode==='ending')
  assert.equal((await kept()).at,'end')
  await click('pause')
  const t=(await data()).time
  await p.waitForTimeout(350)
  assert.equal((await data()).time,t)
  await click('recover');await wait(d=>d.trailMode==='ending')
  const shot=p.waitForEvent('download')
  await click('forward')
  const output=await shot
  assert(fs.statSync(await output.path()).size>50000)
  await output.delete()
  console.log('PASS island',tier,Math.round(initial)+' ms first rendered frame',await kept())
  await p.context().close()
}
;(async()=>{
  const browser=process.env.REVIEW_BROWSER==='firefox'
    ? await firefox.launch({headless:true})
    : await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH})
  try{
    const tests=process.argv.slice(2).filter(s=>s!=='--profile')
    assert(tests.every(s=>['darkroom','low','high'].includes(s)),'Expected darkroom, low or high')
    if(!tests.length||tests.includes('darkroom'))await darkroom(browser)
    for(const tier of ['low','high'])if(!tests.length||tests.includes(tier))await island(browser,tier)
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
