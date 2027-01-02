// Playwright, an ephemeral loopback origin and a fresh profile per sample.
const {chromium,firefox}=require('playwright')
const fs=require('node:fs'),http=require('node:http'),path=require('node:path')
const assert=require('node:assert/strict')
const root=path.resolve(__dirname,'..')
const types={js:'text/javascript',html:'text/html',css:'text/css',woff2:'font/woff2',png:'image/png',jpg:'image/jpeg'}
const server=http.createServer((req,res)=>{
  const url=req.url.split('?')[0], type=types[path.extname(url).slice(1)]
  if(!type||!/^\/(?:releases\/(?:autumn-r2|fox-r2|tokens-r2|counter)|demos\/(?:autumn-walk|fox-face))\/[\w./-]+$/.test(url)||url.includes('..')||!fs.existsSync(path.join(root,url))){
    res.writeHead(404).end();return
  }
  res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'})
  res.end(fs.readFileSync(path.join(root,url)))
})
const errors=[]
let browser
async function open(name,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true})
  page.setDefaultTimeout(20000)
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  await page.goto('http://127.0.0.1:'+server.address().port+'/'+name+'/index.html')
  if(!name.includes('tokens'))await page.waitForFunction(()=>!!window.__WALK__)
  return page
}
const size=(p,width,height)=>p.setViewportSize({width,height})
const shot=async(p,name)=>{if(process.env.REVIEW_SHOTS)await p.screenshot({path:path.join(process.env.REVIEW_SHOTS,name+'.png')})}
async function autumn(){
  for(const start of [390,844])for(const gesture of ['press','up','turn']){
    const [w,h]=start===390?[844,390]:[390,780]
    const p=await open('releases/autumn-r2',start,start===390?780:390)
    const tick=n=>p.evaluate(n=>{
      const s=__WALK__
      for(let i=0;i<n;i++)s.step(.04)
      return [s.hold.on,s.steer,s.me.speed]
    },n)
    await p.mouse.move(start*.56,200)
    await p.mouse.down()
    assert.equal((await tick(8))[1],0)
    if(gesture==='turn'){
      await p.mouse.move(start*.69,200)
      assert((await tick(5))[1]>0)
      await p.mouse.move(start*.31,200)
      assert((await tick(5))[1]<0)
    }
    if(gesture==='up')await p.mouse.up()
    await size(p,w,h)
    await p.waitForFunction(()=>!__WALK__.hold.on && document.querySelector('#guide.visible'))
    await p.mouse.move(w*.83,200)
    assert.equal((await tick(8))[0],false)
    if(gesture!=='up')await p.mouse.up()
    await p.mouse.move(w/2,h/2)
    await p.mouse.down()
    const states=await p.evaluate(()=>{
      const s=__WALK__
      for(let n=0;n<1900 && s.turn<3;n++)s.step(.04)
      return s.pets.map(x=>x.state)
    })
    assert.deepEqual(states,['follow','follow','follow'])
    await p.mouse.up()
    assert((await tick(65))[2]<.001)
    await p.close()
  }
  console.log('PASS autumn: 2 rotations x 3 gestures, 3 companions, release')
}
async function fox(){
  for(const [w,h] of [[390,780],[844,390],[568,320]]){
    const p=await open('releases/fox-r2',w,h)
    await p.touchscreen.tap(w/2,h/2)
    for(let i=0;i<6;i++){
      const [x,y,dx,dy]=await p.evaluate(()=>{
        const s=__WALK__
        for(let n=0;n<500&&!s.goal&&!s.over;n++)s.step(.05)
        s.draw()
        const r=document.getElementById('ring').getBoundingClientRect()
        return [...s.goal,r.x,r.y]
      })
      assert(x>=22 && x<=w-22 && y>=22 && y<=h-22)
      assert(Math.abs(x-dx)<1&&Math.abs(y-dy)<1)
      if(i===1){
        await p.mouse.move(x,y)
        await p.mouse.down()
        await p.mouse.move(x-80,y+90)
        await p.mouse.move(x,y)
        await p.mouse.up()
        const c=p.locator('#c')
        for(const type of ['pointercancel','pointerdown']){
          await p.evaluate(()=>addEventListener('pointerdown',e=>window.activeId=e.pointerId,{once:true}))
          await p.mouse.down()
          const primary={clientX:x,clientY:y,pointerId:await p.evaluate(()=>window.activeId),isPrimary:true}
          await c.dispatchEvent(type,type==='pointercancel'?primary:{...primary,pointerId:9,isPrimary:false})
          await p.mouse.up()
        }
        await p.mouse.down()
        await size(p,h,w);await p.waitForTimeout(220)
        await size(p,w,h);await p.waitForTimeout(220)
        await p.mouse.up()
        if(w===844)await p.touchscreen.tap(654,12)
        assert.equal(await p.evaluate(()=>__WALK__.count===1&&!!__WALK__.goal),true)
      }
      await p.touchscreen.tap(x,y)
    }
    assert.deepEqual(await p.evaluate(()=>{
      for(let i=0;i<400;i++)__WALK__.step(.05)
      return [__WALK__.over,__WALK__.count]
    }),[true,6])
    await p.click('#again')
    await p.waitForFunction(()=>!__WALK__.over && !__WALK__.count)
    await p.close()
  }
  console.log('PASS fox: 18 taps, aligned halos, drag/cancel/second touch/resize, replay')
}
async function tokens(){
  const p=await open('releases/tokens-r2',320,568)
  const scratch=await browser.newPage()
  await p.click('#use-fefefe')
  for(const k of [100,200]){
    await p.evaluate(k=>document.documentElement.style.fontSize=k+'%',k)
    for(const dark of [false,true]){
      if((await p.getAttribute('#mode','aria-pressed'))!==String(dark))await p.press('#mode','Enter')
      const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#export')])
      const css=fs.readFileSync(await dl.path(),'utf8')
      assert.equal(css,await p.textContent('#sheet'))
      const samples=await p.evaluate(()=>Array.from(document.querySelectorAll('article:not([hidden])'),a=>({
        html:a.querySelector('section').outerHTML,
        edge:a.querySelector('code').textContent.split(' ').at(-1),
        colors:[...a.querySelectorAll('section :is(button,input)')].map(t=>getComputedStyle(t).borderTopColor)
      })))
      assert.equal(samples.length,6)
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=320))
      await scratch.setContent('<style>html{font-size:'+k+'%}'+css+'</style>'+samples.map(x=>x.html).join(''))
      const edges=await scratch.evaluate(()=>Array.from(document.querySelectorAll('button,input'),t=>getComputedStyle(t).borderTopColor))
      assert.deepEqual(edges,samples.flatMap(x=>x.colors))
      for(const {edge,colors} of samples){
        const expected='rgb('+edge.slice(1).match(/../g).map(c=>parseInt(c,16)).join(', ')+')'
        assert(colors.every(c=>c===expected))
      }
    }
  }
  await p.press('#pick5','Enter')
  await p.press('#demo-5-0-0','ArrowRight')
  await p.click('#disable')
  assert(await p.isDisabled('#demo-5-0-0'))
  await p.click('#undo')
  await p.focus('#demo-5-0-0')
  await p.reload()
  assert.equal(await p.evaluate(()=>document.activeElement.id),'demo-5-0-0')
  assert.equal(await p.inputValue('#demo-5-0-0'),'33')
  await scratch.close()
  await p.close()
  console.log('PASS tokens: 24 cases, 60 borders, four CSS downloads, keyboard, reload')
}
;(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  browser=process.env.REVIEW_BROWSER==='firefox'?await firefox.launch({headless:true}):await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
  console.log(browser.version())
  try{
    for(const test of [autumn,fox,tokens]){
      if(process.argv[2]&&test.name!==process.argv[2])continue
      await test()
    }
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close())
