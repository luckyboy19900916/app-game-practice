// Node 24, Playwright and a temporary browser profile. No user saves are read.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const root=path.resolve(__dirname,'..');
const {chromium,firefox}=require('playwright');
const title=['relay','terra','leap','tide'];
const files=new Set();
for(const folder of title){
  const entry='releases/'+folder+'-r2/index.html';
  const meta=require('../releases/manifest.json').find(r=>r.path===entry);
  for(const file of [entry,...Object.keys(meta.dependencies)])files.add('/'+file);
}
const server=http.createServer((req,res)=>{
  if(!files.has(req.url)){res.writeHead(404).end();return}
  const type={'.css':'text/css','.js':'text/javascript','.html':'text/html'}[path.extname(req.url)];
  res.writeHead(200,{'Content-Type':type+'; charset=utf-8'});
  fs.createReadStream(path.join(root,req.url)).pipe(res);
});
const errors=[];
async function open(browser,folder,width=1280,height=800,context){
  const page=context?await context.newPage():await browser.newPage({viewport:{width,height},hasTouch:true});
  page.setDefaultTimeout(30000);
  page.on('pageerror',err=>errors.push(err.message));
  page.on('response',r=>{if(!r.ok())errors.push(r.url())});
  await page.goto('http://127.0.0.1:'+server.address().port+'/releases/'+folder+'-r2/index.html');
  await page.waitForFunction(()=>!!Studio.scene);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.click('#audio');
  assert.equal(await page.getAttribute('#audio','aria-pressed'),'true');
  await page.click('#audio');
  assert.equal(await page.getAttribute('#audio','aria-pressed'),'false');
  return page;
}
async function download(p,selector){
  const [d]=await Promise.all([p.waitForEvent('download'),p.click(selector)]);
  return fs.readFileSync(await d.path());
}
async function upload(p,value){
  const buffer=Buffer.isBuffer(value)?value:Buffer.from(typeof value==='string'?value:JSON.stringify(value));
  await p.setInputFiles('#file',{name:'sample.json',mimeType:'application/json',buffer});
  await p.waitForFunction(()=>!document.querySelector('#preview').hidden||!!document.querySelector('#message').textContent);
}
async function point(p,x,y){
  const b=await p.locator('#canvas').boundingBox();
  const [w,h]=await p.evaluate(()=>[Studio.scene.w,Studio.scene.h]);
  await p.touchscreen.tap(b.x+x*b.width/w,b.y+y*b.height/h);
}
async function relay(browser){
  const p=await open(browser,'relay',390,844);
  const gate={x:942,face:1,elapsed:87,core:true,power:true,stamp:0};
  const v2={v:2,slots:[null,gate,null,null]};
  const start=JSON.stringify({v:3,slots:[gate,null,null,{...gate,power:false}]});
  const read=()=>p.evaluate(()=>localStorage.getItem(saveKey));
  await p.evaluate(raw=>localStorage.setItem(saveKey,raw),start);
  await p.reload();
  for(const sample of ['{"v":1,',{...v2,v:7},{v:2,slots:[{...gate,core:false},null,null,null]}]){
    await p.tap('#vault');await upload(p,sample);
    assert(await p.locator('#preview').isHidden());
    await p.click('#cancel');assert.equal(await read(),start);
  }
  await p.click('#vault');await p.click('#v1');await p.click('#cancel');
  assert.equal(await read(),start);
  for(const [index,sample] of [[1,{v:1,seconds:32,step:'core'}],[2,v2]]){
    await p.click('#vault');await upload(p,sample);await p.click('#write');
    await p.waitForFunction(()=>!document.querySelector('dialog').open);
    await p.reload();
    await point(p,332,753);
    await p.waitForFunction(()=>Studio.scene.state.mode==='slots');
    for(const key of ['ArrowRight',String(index+1),'ArrowLeft','Enter'])await p.keyboard.press(key);
    await p.waitForFunction(()=>Studio.scene.state.mode==='walk'&&Studio.scene.state.core);
    if(index===1){await point(p,101,753);await p.waitForFunction(()=>Studio.scene.state.power)}
    await point(p,101,753);
    await p.waitForFunction(()=>Studio.scene.state.mode==='won');
  }
  await p.click('#vault');await p.click('#v1');assert(await p.isDisabled('#write'));
  const b=JSON.parse(await download(p,'#backup'));
  assert.deepEqual(b,JSON.parse(await read()));
  assert.deepEqual(b.slots[0],gate);assert.deepEqual(b.slots[3],{...gate,power:false});
  await p.close();
  const shared=await browser.newContext({viewport:{width:1280,height:800}});
  const first=await open(browser,'relay',1280,800,shared),second=await open(browser,'relay',1280,800,shared);
  await first.click('#vault');await first.click('#v1');await second.click('#vault');await second.click('#v2');
  await Promise.all([first.click('#write'),second.click('#write')]);
  for(const tab of [first,second])await tab.waitForFunction(()=>!document.querySelector('dialog').open||document.querySelector('#message').textContent.includes('另一页'));
  assert.notEqual(await first.isVisible('#files'),await second.isVisible('#files'));
  await first.context().close();
  console.log('PASS relay · two migrations, damaged files, storage race, full slots and two endings');
}
async function terra(browser){
  const a=await open(browser,'terra');
  await a.click('#project');await a.click('#demo');await a.click('#load');
  await a.click('#project');const scene=await download(a,'#save');await a.close();
  const p=await open(browser,'terra',390,844);
  await p.click('#project');await upload(p,scene);await p.click('#load');
  const snapshot=()=>p.evaluate(()=>[state.land.trees.length,state.land.route.length,state.land.grassCount,state.land.water/4,state.light,state.sun]);
  const ready=[3,120,9870,156,1,53];assert.deepEqual(await snapshot(),ready);
  await p.keyboard.press('z');assert.equal((await snapshot())[0],0);
  await p.keyboard.press('y');assert.deepEqual(await snapshot(),ready);
  await p.click('#walk');await p.waitForFunction(()=>state.walk?.length>3);
  await p.click('#walk');await p.click('#project');assert(scene.equals(await download(p,'#save')));
  const bad=JSON.parse(scene);bad.trees[1].id=bad.trees[0].id;
  await upload(p,bad);await p.waitForFunction(()=>document.querySelector('#message').textContent.includes('重复'));
  assert(await p.locator('#preview').isHidden());assert.deepEqual(await snapshot(),ready);
  await p.close();
  console.log('PASS terra · import undo/redo, walk and duplicate id');
}
async function leap(browser){
  const p=await open(browser,'leap');
  for(const skip of [false,true]){
    if(skip)await p.click('#stall');
    await p.click('#compare');
    const rows=JSON.parse(await download(p,'#log'));
    const samples=new Set();
    for(const r of rows){
      samples.add([r.hz,r.lead,r.buffer].join('/'));
      const caught=r.lead<=r.buffer;
      assert.equal(r.input,300-r.lead);assert.equal(r.skip,skip);
      assert.equal(r.fires,Number(caught));
      assert.equal(r.jump,caught?300:null);assert.equal(r.star,caught?439:null);
      assert.equal(r.shown,r.frames.find(f=>f>=r.input));
      if(skip)assert(!r.frames.some(f=>f>=150&&f<335));
    }
    assert.equal(samples.size,12);
  }
  await p.selectOption('#lead','140');await p.selectOption('#buffer','160');
  await p.click('#run');await p.waitForFunction(()=>Studio.scene.state.mode==='done');
  const single=JSON.parse(await download(p,'#log'));assert.equal(single.fires,1);
  await p.close();
  console.log('PASS leap · 24 frame schedules and input replay');
}
async function tide(browser){
  const p=await open(browser,'tide');
  const result=await p.evaluate(()=>{
    const rows=[];
    for(let seed=1;seed<=10;seed++)for(const narrow of [false,true]){
      const m=shards(true,narrow);
      m.replay(seed);
      for(let i=0;i<1500&&m.state.mode==='running';i++){
        if(i===130){
          m.pause();const before=JSON.stringify(m.state);m.tick(2);
          if(JSON.stringify(m.state)!==before)throw Error('pause drift');
          m.pause();
        }
        m.tick(.05);
      }
      rows.push(m.report());
      m.key('r');
      if(m.state.mode!=='serve'||m.state.broken||m.state.ticks||m.state.losses||m.state.split!==null)throw Error('win reset');
    }
    for(const narrow of [false,true]){
      const m=shards(true,narrow),s=m.state;
      for(let i=0;i<3000;i++){
        if(s.mode==='serve'){m.key(' ');s.goal=66}
        m.tick(.1);
        if(s.mode==='lost')break;
      }
      if(s.mode!=='lost'||s.attempt!==5)throw Error('loss');
      m.key(' ');
      if(s.attempt!==1||s.broken||s.losses||s.ticks||s.mode!=='serve')throw Error('loss reset');
    }
    return rows;
  });
  for(let i=0;i<result.length;i+=2){
    const [a,b]=result.slice(i,i+2);
    assert.deepEqual(a.tape,b.tape);
    for(const r of [a,b]){
      assert.deepEqual(r.fired,r.tape.slice(0,r.fired.length));
      assert(r.split>0&&r.firstLoss>0&&r.finale>r.split&&r.ticks>=r.finale);
      assert.equal(r.broken,r.total);assert.equal(r.mode,'won');
      assert.equal(r.returns>0,r.narrow);
    }
  }
  const report=result.map(r=>[r.sequence,Number(r.narrow),r.split,r.firstLoss,r.finale,r.ticks,r.losses,r.returns]);
  const fixed=require('../docs/tide-r2.json');
  assert.deepEqual(report,fixed.rows);
  await p.click('#speed');await p.click('#pilot');
  await p.waitForFunction(()=>Studio.scene.state.mode==='won');
  await p.click('#reef');await p.click('#pilot');
  await p.waitForFunction(()=>Studio.scene.state.mode==='won');
  const pair=JSON.parse(await download(p,'#record'));
  assert.deepEqual(pair.runs,result.slice(0,2));
  await p.close();
  console.log('PASS tide · 20 replays, pause, failed rounds, cleared rounds, UI download');
}
async function run(){
  const browser=process.env.REVIEW_BROWSER==='firefox'
    ? await firefox.launch({headless:true})
    : await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
  try{
    console.log('Browser',browser.version());
    for(const test of [relay,terra,leap,tide]){
      if(process.argv[2]&&process.argv[2]!==test.name)continue;
      await test(browser);
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
server.listen(0,'127.0.0.1',()=>run().catch(e=>{
  console.error(e);process.exitCode=1;
}).finally(()=>server.close()));
