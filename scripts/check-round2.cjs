// Node 24 + Playwright. Use --timing for two additional 60 s forest runs.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {chromium,firefox}=require('playwright');
const root = path.resolve(__dirname,'..');
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.png':'image/png','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost').pathname;
  const file=path.resolve(root,'.'+url);
  const type=mime[path.extname(file)];
  if(!type||!/^\/(?:releases\/(?:vector|rain|forest)-r2|demos\/(?:rain-store|wind-pixel-forest)|shared)\//.test(url)
      ||!file.startsWith(root+path.sep)||!fs.existsSync(file)){
    res.writeHead(404).end();return;
  }
  res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});
  fs.createReadStream(file).pipe(res);
});
const errors=[];
async function open(browser,id,width,height,query=''){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true});
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  p.setDefaultTimeout(18000);
  await p.goto('http://127.0.0.1:'+server.address().port+'/releases/'+id+'-r2/index.html'+query);
  return p;
}
async function download(p,button){
  const [d]=await Promise.all([p.waitForEvent('download'),p.click(button)]);
  return fs.readFileSync(await d.path());
}
async function vector(browser){
  const p=await open(browser,'vector',390,844);
  for(const [name,alpha] of [['star',255],['ring',0],['petal',0]]){
    await p.selectOption('#sample',name);
    const raw=await download(p,'#project');
    await p.reload();
    assert.equal(await p.evaluate(()=>pack()),raw.toString());
    await p.selectOption('#sample','blank');
    await p.setInputFiles('#file',{name:'test.json',mimeType:'application/json',buffer:raw});
    await p.waitForFunction(()=>layers.length>0);
    await p.tap('#undo');
    assert.equal(await p.evaluate(()=>layers.length),0);
    await p.tap('#redo');
    assert.equal((await download(p,'#project')).toString(),raw.toString());
    for(const [ext,mime] of [['png','png'],['svg','svg+xml']]){
      const bytes=await download(p,'#'+ext);
      const actual=await p.evaluate(async src=>{
        const img=new Image();img.src=src;await img.decode();
        const c=document.createElement('canvas');c.width=c.height=1024;
        const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
        return [img.width,...[[512,512],[512,214],[1,1]].map(([x,y])=>ctx.getImageData(x,y,1,1).data[3])];
      },'data:image/'+mime+';base64,'+bytes.toString('base64'));
      assert.deepEqual(actual,[1024,alpha,255,0],name+' '+ext);
    }
    await p.setInputFiles('#file',{name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{')});
    await p.waitForFunction(()=>document.querySelector('output').textContent.includes('损坏'));
    assert.equal(await p.evaluate(()=>pack()),raw.toString());
  }
  await p.tap('#all');await p.tap('#split');await p.tap('[data-layer="0"]');
  await p.tap('button[data-tool="node"]');
  const before=await p.evaluate(()=>pack());
  const handle=await p.locator('[data-role="handle"][data-i="4"]').boundingBox();
  const x=handle.x+handle.width/2,y=handle.y+handle.height/2;
  await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+20,y+25,{steps:10});await p.mouse.up();
  const after=await p.evaluate(()=>pack());
  assert.notEqual(before,after);
  await p.tap('#undo');assert.equal(await p.evaluate(()=>pack()),before);
  await p.tap('#redo');assert.equal(await p.evaluate(()=>pack()),after);
  await p.tap('#all');await p.tap('#union');await p.reload();
  assert.equal(await p.evaluate(()=>layers[0].op),'union');
  await p.tap('#all');await p.tap('#split');assert.equal(await p.evaluate(()=>pack()),after);
  await p.close();
  console.log('PASS vector · project, masks, edit, malformed input and undo');
}
async function rain(browser,width,height){
  const p=await open(browser,'rain',width,height);
  await p.waitForFunction(()=>window.__WALK__!==undefined);
  // Move time between interactions. Dispatch the DOM press events on the
  // actual tray, with its final visible layout for hit tests.
  const result=await p.evaluate(()=>{
    const w=window.__WALK__,$=id=>document.getElementById(id);
    function check(value,label){if(!value)throw Error(label+' '+JSON.stringify(w.service))}
    function until(test){
      for(let i=0;i<1500;i++){if(test())return;w.step(.05)}
      check(false,'story stalled');
    }
    const style=document.createElement('style');
    style.textContent='#tray,#tray button{transition:none!important;animation:none!important}';
    document.head.append(style);
    const keys=[...document.querySelectorAll('#tray button')].map(b=>b.dataset.food);
    function press(k,type,id=1){
      const button=document.querySelector('[data-food="'+k+'"]');
      const r=button.getBoundingClientRect();
      button.dispatchEvent(new PointerEvent(type,{pointerId:id,pointerType:'touch',button:0,
        isPrimary:true,bubbles:true,clientX:r.x+r.width/2,clientY:r.y+r.height/2}));
    }
    function tap(k){press(k,'pointerdown');press(k,'pointerup')}
    $('start').click();
    let old=null,served=0;
    for(let round=0;round<10;round++){
      for(let i=0;i<4;i++){
        until(()=>w.service.waiting);
        const right=w.service.waiting,wrong=keys.find(k=>k!==right);
        check(w.service.sent===i&&w.service.accepted===i,'duplicate');
        if(old)press(old,'pointerup',42);
        press(right,'pointerdown');press(right,'pointercancel');press(right,'pointerup');
        check(w.service.waiting===right&&w.service.mistakes===i,'stale/cancel');
        tap(wrong);check(w.service.retry>0,'missing feedback');
        if(round%2)for(let tick=0;tick<20;tick++)w.step(.05);
        press(wrong,'pointerdown',42);old=wrong;
        tap(right);tap(right);tap(wrong);
        check(!w.service.waiting&&w.service.accepted===i+1&&w.service.mistakes===i+1,'input leak');
        until(()=>w.service.sent===i+1);
        served++;
      }
      until(()=>w.calling);
      for(let i=0;i<3;i++)$('shine').click();
      until(()=>!$('again').hidden);
      check(w.guests.length===6&&w.over&&w.guests.every(g=>g.warm),'incomplete ending');
      $('again').click();until(()=>w.service.waiting);
      check(!w.service.sent&&!w.service.mistakes&&!w.service.pressed,'restart');
    }
    return served;
  });
  assert.equal(result,40);
  await p.close();
  console.log('PASS rain',width,height,'10 nights,',result,'served');
}
async function forest(browser,backend){
  const p=await open(browser,'forest',390,844,'?camera=fixed&renderer='+backend);
  await p.waitForFunction(()=>window.__D14_STATE__?.draws>0);
  const state=()=>p.evaluate(()=>__D14_STATE__);
  const result=await p.evaluate(async()=>{
    const {enqueue,mix}=await import('./breeze.js');
    const {sampleMultiGust}=await import('./wind-physics.js');
    const live=[],tails=[],field=[];
    const sample=t=>Array.from({length:481},(_,x)=>sampleMultiGust(mix(live,tails,t,field),t,x).signedWind);
    let diff=0,peak=0;
    for(let i=0;i<=5;i++){
      const t=.53*i,a=sample(t);
      enqueue(live,tails,i%2?'east':'west',t,1);
      const b=sample(t);
      for(let x=0;x<481;x++)diff=Math.max(diff,Math.abs(a[x]-b[x]));
      peak=Math.max(peak,tails.length);
    }
    const maxLive=live.length;
    for(let i=0;i<100;i++){
      const t=3+i*.091;
      enqueue(live,tails,i%2?'west':'east',t,1);mix(live,tails,t,field);
      peak=Math.max(peak,tails.length);
    }
    mix(live,tails,15,field);
    return {diff,peak,maxLive,left:tails.length};
  });
  assert.deepEqual(result,{diff:0,peak:4,maxLive:4,left:0});
  await p.focus('#forest');
  for(let i=0;i<5;i++){
    await p.waitForTimeout(315);
    await p.keyboard.press(i%2?'ArrowLeft':'ArrowRight');
  }
  await p.waitForFunction(()=>__D14_STATE__.gusts.length===4);
  await p.keyboard.press('Space');
  await p.waitForTimeout(250);
  const frozen=await state();
  assert.equal(frozen.playing,false);
  await p.waitForTimeout(2000);
  assert.deepEqual(await state(),frozen);
  await p.keyboard.press('r');
  await p.waitForFunction(()=>__D14_STATE__.leafCount===0&&!__D14_STATE__.time);
  const zero=await state();
  assert.equal(zero.gusts.length+zero.tails.length,0);
  await p.tap('#low');assert.equal((await state()).budget,20);
  await p.tap('[data-control=reduced-motion]');
  await p.touchscreen.tap(305,320);
  const still=await state();
  assert.equal(still.dir,'east');assert.equal(still.playing,false);
  assert.equal(still.budget,12);assert.equal(still.cameraX,240);
  await p.close();
  console.log('PASS forest',frozen.renderer,'5 reversals, 2s pause, reset and reduced motion');
}
async function timing(browser,reduced){
  const p=await open(browser,'forest',844,390,'?camera=fixed&reducedMotion='+Number(reduced));
  await p.waitForFunction(()=>window.__D14_STATE__?.draws>0);
  await p.click('#loop');
  await p.waitForTimeout(950);
  const report=await p.evaluate(async()=>{
    const frames=[],costs=[],gaps=[];
    const start=performance.now();
    let last=start,drawTime=start,draws=__D14_STATE__.draws,max=0;
    do{
      const now=await new Promise(requestAnimationFrame);
      const s=__D14_STATE__;
      if(!s.playing||!s.looping||s.cameraX!==240||s.leafCount>s.budget)throw Error('invalid run');
      max=Math.max(max,s.leafCount);
      frames.push(now-last);last=now;
      if(s.draws!==draws){
        costs.push(s.lastCost);draws=s.draws;
        gaps.push(now-drawTime);drawTime=now;
      }
    }while(last-start<60000);
    const p95=a=>+a.sort((a,b)=>a-b)[Math.ceil(a.length*.95)-1].toFixed(2);
    const s=__D14_STATE__;
    return {renderer:s.renderer,reduced:s.reducedMotion,ms:Math.round(last-start),frames:frames.length,
      draws:costs.length,raf95:p95(frames),drawInterval95:p95(gaps),submit95:p95(costs),maxLeaves:max,budget:s.budget};
  });
  assert.equal(report.reduced,reduced);
  console.log('timing',JSON.stringify(report));
  await p.close();
}
async function run(){
  const browser=process.env.REVIEW_BROWSER==='firefox'
    ? await firefox.launch({headless:true})
    : await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
  try{
    console.log('Browser',browser.version());
    if(!process.argv.includes('--timing-only')){
      await vector(browser);
      await rain(browser,390,844);await rain(browser,844,390);
      await forest(browser,'auto');await forest(browser,'2d');
    }
    if(process.argv.includes('--timing')||process.argv.includes('--timing-only')){
      await timing(browser,false);await timing(browser,true);
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
server.listen(0,'127.0.0.1',()=>run().catch(err=>{
  console.error(err);process.exitCode=1;
}).finally(()=>server.close()));
