// Optional browser suite. Run with Playwright installed, CHROME_PATH optional.
// Serve only the five release pages on loopback in fresh, ephemeral contexts.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {chromium,firefox}=require('playwright');
const pages = ['pond-r3','looseleaf-r3','affect-r2','ticket-r4','coil-r3'];
const root = path.join(__dirname,'../releases');
const server = http.createServer((req,res)=>{
  const name = req.url.slice(1);
  if (!pages.includes(name)) { res.writeHead(404); res.end(); return; }
  res.setHeader('Content-Type','text/html;charset=utf-8');
  res.end(fs.readFileSync(path.join(root,name,'index.html')));
});
async function download(page,selector) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.click(selector)]);
  return fs.readFileSync(await file.path());
}
const tests = {
  async 'pond-r3'(p) {
    const { x,y,width,height } = await p.locator('#cv').boundingBox();
    await p.touchscreen.tap(x+width*.46,y+height*.67);
    await p.waitForFunction(()=>pondEvidence().bond>=0);
    for (const id of [0,2,1]) {
      await p.click('[data-bud="'+id+'"]');
      await p.waitForFunction(i=>pondEvidence().buds[i].open,id,{timeout:12000});
    }
    assert.equal(await p.locator('#lights .on').count(),3);
    await p.click('#pause');
    const tick=await p.evaluate(()=>pondEvidence().tick);
    await p.waitForTimeout(180);
    assert.equal(await p.evaluate(()=>pondEvidence().tick),tick);
    await p.click('#restart');
    assert.deepEqual(await p.evaluate(()=>[pondEvidence().opened,pondEvidence().guided]),[0,false]);
  },
  async 'looseleaf-r3'(p) {
    const {x,y,width,height}=await p.locator('#paper').boundingBox();
    await p.mouse.move(x+12,y+height*.3);
    await p.mouse.down();
    for(let i=1;i<=96;i++)
      await p.mouse.move(x+12+(width-24)*i/96,y+height*(.3+.14*Math.sin(i/6)));
    await p.mouse.up();
    const before=await p.evaluate(()=>postcardEvidence());
    assert.equal(before.strokes,14);
    await p.click('#keep');
    const svg=await download(p,'#save');
    await p.reload();
    await p.click('.shelfOpen');
    assert.equal(await p.evaluate(()=>postcardEvidence().signature),before.signature);
    await p.click('#compare');
    assert(await p.locator('#reference').count());
    await p.click('#compare');
    await p.setInputFiles('#openfile',{name:'card.svg',mimeType:'image/svg+xml',buffer:svg});
    await p.waitForFunction(()=>postcardEvidence().drafts===3);
    assert.equal(await p.evaluate(()=>postcardEvidence().signature),before.signature);
    const second=await p.context().newPage();
    second.setDefaultTimeout(5500);
    await second.goto(p.url());
    await second.click('.shelfOpen');
    await p.locator('#tabs button').nth(1).click();
    await p.fill('#name','正在修改');
    await second.fill('#name','另一页');
    await second.press('#name','Tab');
    await second.click('#keep');
    await p.waitForFunction(()=>document.getElementById('keep').textContent.includes('外部'));
    assert.equal(await p.inputValue('#name'),'正在修改');
    await p.click('#fork');
    assert.equal(await p.locator('.shelfOpen').count(),2);
  },
  async 'affect-r2'(p) {
    await p.click('[data-primary="poster"]');
    await p.click('#extend');
    for(let i=0;i<8;i++) await p.locator('[data-primary]:visible').first().click();
    await p.click('#historyToggle');
    const before=await p.evaluate(()=>decisionDeskEvidence().effective);
    assert.equal(Object.keys(before).length,9);
    await p.click('[data-review="poster"]');
    await p.click('[data-correct="poster"]');
    const after=await p.evaluate(()=>decisionDeskEvidence().effective);
    assert.equal(after.poster.answer,'secondary');
    delete before.poster; delete after.poster;
    assert.deepEqual(before,after);
    const text=(await download(p,'#export')).toString();
    assert.match(text,/暖黄窗灯/);
    assert.doesNotMatch(text,/蓝色夜空/);
    await p.click('[data-recall="poster"]');
    assert(await p.isDisabled('#export'));
  },
  async 'ticket-r4'(p) {
    const {x,y,width,height}=await p.locator('canvas').boundingBox();
    const at=f=>[x+width*(73+274*f)/420,y+height*222/736];
    await p.mouse.move(...at(0));await p.mouse.down();
    await p.mouse.move(...at(.72),{steps:5});
    await p.mouse.move(...at(.34),{steps:4});await p.mouse.up();
    const state=await p.evaluate(()=>ticketEvidence());
    assert.equal(state.backtracks,1);
    assert(Math.abs(state.progress-.34)<.02);
    await p.mouse.down();await p.mouse.move(...at(1));await p.keyboard.press('Escape');await p.mouse.up();
    assert.equal(await p.evaluate(()=>ticketEvidence().progress),state.progress);
    await p.mouse.move(...at(state.progress));await p.mouse.down();await p.mouse.move(...at(1));await p.mouse.up();
    await p.click('#replay');await p.click('#replay');
    assert.equal(await p.evaluate(()=>ticketEvidence().completed),1);
    const png=await download(p,'#print');
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1260,1536]);
  },
  async 'coil-r3'(p) {
    for(const route of ['nest','repair']){
      await p.click('#'+route);
      for(let i=0;i<9;i++) {
        if(await p.evaluate(()=>coilEvidence().level===3))break;
        await p.click('#assist');
        await p.waitForFunction(()=>['repair','won','idle'].includes(coilEvidence().mode));
      }
      assert.equal(await p.evaluate(()=>coilEvidence().spools),2);
      if(route==='repair'){
        for(const key of ['ArrowRight','ArrowLeft']){
          for(let i=0;i<8;i++)await p.keyboard.press(key);
          await p.keyboard.press('Space');
        }
        assert.equal(await p.evaluate(()=>coilEvidence().stitches),2);
      }
      assert.equal(await p.evaluate(()=>coilEvidence().mode),'won');
    }
    await p.click('#nest');
    assert.equal(await p.evaluate(()=>coilEvidence().mode),'won');
  }
};
async function run() {
  const browser=process.env.REVIEW_BROWSER==='firefox'
    ? await firefox.launch({headless:true})
    : await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined});
  try {
    for (const name of pages) {
      const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true});
      const p=await ctx.newPage();
      p.setDefaultTimeout(5500);
      const errors=[];
      ctx.on('page',page=>page.on('pageerror',e=>errors.push(e.message)));
      p.on('pageerror',e=>errors.push(e.message));
      await p.goto('http://127.0.0.1:'+server.address().port+'/'+name);
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await p.click('#fxSwitch');
      await p.waitForFunction(()=>document.getElementById('fxSwitch').getAttribute('aria-pressed')==='true');
      await tests[name](p);
      if (await p.getAttribute('#fxSwitch','aria-pressed')==='true') await p.click('#fxSwitch');
      assert.equal(await p.getAttribute('#fxSwitch','aria-pressed'),'false');
      assert.deepEqual(errors,[]);
      console.log('PASS',name);
      await ctx.close();
    }
  } finally {await browser.close()}
}
server.listen(0,'127.0.0.1',()=>{
  run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
});
