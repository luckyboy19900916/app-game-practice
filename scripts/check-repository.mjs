// Node 22+ · 在根目录运行 node scripts/check-repository.mjs [--full]
import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { reviews } from '../practice.mjs';
import { works } from '../catalog.mjs';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const read = file => readFileSync(file, 'utf8');
const json = file => JSON.parse(read(file));
const verify = (file, digest, bytes) => {
  const data = readFileSync(file);
  if (bytes != null) assert.equal(data.length, bytes, file);
  assert.equal(createHash('sha256').update(data).digest('hex'), digest.toLowerCase(), file);
};
function run(args, cwd = '.') {
  try {
    execFileSync(process.execPath, args, { cwd, windowsHide: true, timeout: 120000, maxBuffer: 8e6 });
  } catch (e) {
    console.error(cwd, args, String(e.stdout).slice(-1800));
    throw e;
  }
}
for (const script of ['build-catalog','build-x-index']) run(['scripts/'+script+'.mjs','--check']);
const registered = json('docs/works.json');
const releases = json('releases/manifest.json');
const pages = registered.filter(x => x.entry.startsWith('releases/'));
assert.deepEqual(releases.map(x => x.id).sort(), pages.map(x => x.id).sort());
for (const r of releases) {
  assert.equal(pages.find(x => x.id === r.id).entry, r.path);
  assert(read('releases/index.html').includes('href="./'+r.path.slice(9)+'"'), r.path);
  verify(r.path, r.sha256, r.bytes);
}

// This is a fixed review cohort. Keep evidence tied to the tested bytes
// even after a later iteration becomes the recommended entry.
const report = read('docs/M5-REVIEW.md');
const gallery = read('releases/index.html');
// Multi-file releases also depend on shared assets checked out with
// platform-specific EOLs. Preserve exact release bytes and binary hashes.
const reviewed = new Map([
  ['docs/M5-BATCH-1.md',['vector','rain','forest']],
  ['docs/M5-BATCH-2.md',['relay','terra','leap','tide']],
  ['docs/M5-BATCH-3.md',['sonner','isle']],
  ['docs/M5-BATCH-4.md',['ledger','agenda','day']],
  ['docs/M5-BATCH-5.md',['autumn','fox','tokens']],
]);
const digest12 = data => createHash('sha256').update(data).digest('hex').slice(0,12);
for (const [evidence,names] of reviewed) for (const name of names) {
  const batch=read(evidence);
  const folder=name+(name==='sonner'?'-r5':'-r2');
  const dir = 'releases/'+folder+'/';
  const release = releases.find(r=>r.path===dir+'index.html');
  const deps = release.dependencies;
  assert.deepEqual(Object.keys(deps),Object.keys(deps).sort());
  const stamp = '`'+release.sha256.slice(0,12)+'` / `'+digest12(JSON.stringify(deps))+'`';
  assert(batch.includes(stamp),dir);
  const preview = 'previews/'+folder+'.png';
  assert(gallery.includes('src="'+preview+'"') && existsSync('releases/'+preview),preview);
  for (const file of readdirSync(dir).filter(f=>f.endsWith('.js'))) {
    assert(Object.hasOwn(deps,dir+file),dir+file);
  }
  for (const [,url] of read(release.path).matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)) {
    const file=relative('.',resolve(dir,url)).replaceAll('\\','/');
    assert(Object.hasOwn(deps,file),file);
  }
  for (const [file,hash] of Object.entries(deps)) {
    assert(!relative('.',file).startsWith('..'),file);
    if (file.endsWith('.js') && !file.startsWith('releases/')) {
      const data=read(file).replaceAll('\r\n','\n');
      assert.equal(createHash('sha256').update(data).digest('hex'),hash,file);
    } else verify(file,hash);
  }
}
const audited = [...report.matchAll(/\[新版 [^\]]+\]\(\.\.\/(releases\/[^)]+)\) · \[基线 [^\]]+\]\(\.\.\/(releases\/[^)]+)\) · SHA-256 前缀 `([a-f0-9]{12})`/g)];
assert.equal(new Set(audited.map(m=>m[1])).size, 5);
for (const [,entry,baseline,prefix] of audited) {
  const fixed = releases.find(r => r.path === entry);
  assert(fixed?.sha256.startsWith(prefix),entry);
  assert(releases.some(r => r.path === baseline),baseline);
  const preview = 'previews/'+entry.split('/')[1]+'.png';
  assert(gallery.includes('src="'+preview+'"') && existsSync('releases/'+preview),preview);
}
for (const folder of ['looseleaf-r2','looseleaf-r3']) {
  const digest = releases.find(r=>r.path==='releases/'+folder+'/index.html').sha256;
  assert(read('releases/'+folder+'/launcher/server.cjs').includes(digest),folder);
}
run(['releases/looseleaf-pilot/launch.cjs','check']);
run(['scripts/pack-looseleaf-2.cjs','--check']);
assert(read('docs/M6-PILOT.md').includes(json('releases/looseleaf-pilot/pilot2.json').version));
const pilot = json('releases/looseleaf-pilot/candidate.json');
assert.equal(Object.keys(pilot.files).length,6);
assert(read('docs/M6-PILOT.md').includes(pilot.version));
for (const name of ['ledger','agenda','day','tokens','fox','autumn']) {
  const id=({fox:'demo-fox-face',autumn:'demo-autumn-walk'})[name]||'proto-'+name;
  const w = registered.find(x=>x.id===id);
  const original = registered.find(x=>x.id==='m3-'+name);
  assert(w.m>=5 && original.m===3 && original.group==='其他版本',name);
  assert.deepEqual(w.refs,original.refs);
}
const plan = read('docs/M3-NEXT.md');
const table = plan.split('\n').filter(line=>/^\| \d+ \|/.test(line)).map(line=>line.split(' | '));
const selected = [...plan.matchAll(/^#### \d+\. \[.+?\]\(WORKS\.md#([\w-]+)\)/gm)].map(m=>m[1]);
assert.equal(table.length,77);
assert.equal(selected.length,10);
const ids = table.map((row,i)=>{
  assert.equal(row[0],'| '+(i+1));
  const scores = row.slice(2,6).map(Number);
  assert(scores.every(n=>Number.isInteger(n)&&n>=1&&n<=5));
  assert.equal(scores.reduce((a,b)=>a+b), Number(row[6]));
  if(i) assert(Number(table[i-1][6])>=Number(row[6]));
  const id = row[1].match(/WORKS\.md#([\w-]+)/)[1];
  assert(registered.some(w=>w.id===id),id);
  return id;
});
assert.equal(new Set(ids).size,77);
assert.deepEqual(ids.slice(0,10),selected);
// The second plan is a historical cohort. Keep the two tables auditable
// when later releases replace entries or raise a maturity level.
{
  const next = read('docs/M3-ROUND-2.md');
  const quality = read('docs/M5-QUALITY.md');
  const rows = (doc,pattern)=>doc.split(/\r?\n/).filter(line=>pattern.test(line))
    .map(line=>line.slice(2,-2).split(' | '));
  function work(cell) {
    const id = cell.match(/\(WORKS\.md#([\w-]+)\)/)?.[1];
    assert(registered.some(w=>w.id===id),cell);
    return id;
  }
  function score(row,start,max) {
    const marks = row.slice(start,start+4).map(Number);
    assert(marks.every(n=>Number.isInteger(n)&&n>=(max===5?1:0)&&n<=max),row.join(' '));
    assert.equal(marks.reduce((a,b)=>a+b),Number(row[start+4]),row[0]);
  }
  const reranked = rows(next,/^\| \d+ \|/);
  const remaining = reranked.map((r,i)=>{
    assert.equal(r.length,10);
    assert.equal(+r[0],i+1);
    const id = work(r[1]);
    assert.equal(+r[2],ids.indexOf(id)+1,id);
    assert.equal(+r[3],+table[r[2]-1][6],id);
    score(r,4,5);
    return id;
  });
  assert.deepEqual([...remaining].sort(),ids.slice(10).sort());
  assert.deepEqual(reranked,[...reranked].sort((a,b)=>b[8]-a[8]||b[4]-a[4]||b[6]-a[6]||b[7]-a[7]||a[2]-b[2]));
  const cards = [...next.matchAll(/^#### (\d+)\. (\[.+?\]\(WORKS\.md#[\w-]+\)) · (\d+) 日/gm)];
  assert.deepEqual(cards.map(([,n,link],i)=>{assert.equal(+n,i+1);return work(link)}),remaining.slice(0,10));
  assert(next.includes('**'+cards.reduce((sum,m)=>sum+Number(m[3]),0)+' 个开发日**'));
  const cohort = [...selected,'release-pond','release-looseleaf','release-affect','release-ticket','release-coil'];
  const matrix = rows(quality,/^\| \[/);
  const readiness = rows(quality,/^\| \d+ \|/);
  const order = readiness.map((r,i)=>{
    assert.equal(r.length,9);
    assert.equal(+r[0],i+1);
    score(r,2,3);
    if(i)assert(+readiness[i-1][6]>=+r[6]);
    return work(r[1]);
  });
  assert.deepEqual([...order].sort(),cohort.sort());
  assert.deepEqual(matrix.map(r=>{assert.equal(r.length,6);return work(r[0])}),order);
  assert.equal(order[0],'release-looseleaf');
  assert(+readiness[0][6]>+readiness[1][6]);
}

const tides = json('docs/tide-r2.json');
assert.equal(tides.stepHz,180);
assert.equal(tides.rows.length,20);
for (const [i,row] of tides.rows.entries()) {
  assert.equal(row.length,8);
  assert.deepEqual(row.slice(0,2),[1+Math.floor(i/2),i%2]);
  assert(row.every(n=>Number.isSafeInteger(n)&&n>=0));
  assert(row[2]>0&&row[3]>0&&row[4]<row[5]&&row[2]<row[4]);
}
const root = 'native-engine-checkpoints/';
const old = root+'2026-12-28/';
const fresh = root+'2027-01-02/';
run(['releases/isle-r2/build.cjs','--check']);
// Match only the Sonner observer and toast API, excluding our ESM adapter.
// v2.0.8 normalization and upstream file hash are recorded in the review.
const stateSource=read('releases/sonner-r5/core.js').replaceAll('\r','');
const stateBody=stateSource.slice(stateSource.indexOf('let toastsCounter'),stateSource.indexOf('return Object.freeze({ToastState,toast});'))
  .replace(/[ \t]+$/gm,'').trim();
assert.equal(createHash('sha256').update(stateBody).digest('hex'),
  '01da3948a9f548c8eb69dce9a8487c4ea11a27981b2a050bd7331b4e1cc8ae65');
const warm = root+'cat-u2/';
const cats = json(warm+'manifest.json');
const catEntry = fresh+'cat-u/sunmat.tscn';
assert.equal(registered.find(w=>w.id==='native-cat-u').entry,warm+'index.html');
assert(gallery.includes('../'+warm+'index.html') && existsSync('releases/previews/sunmat.png'));
assert.equal(Object.keys(cats).filter(n=>n.endsWith('.glb')).length,5);
assert(Object.hasOwn(cats,catEntry) && Object.hasOwn(cats,fresh+'cat-u/sunmat.gd'));
for(const [file,hash] of Object.entries(cats)){
  assert(file.startsWith(fresh+'cat-u/')&&!file.includes('..'));
  verify(file,hash);
}
const catStamp='`'+cats[catEntry].slice(0,12)+'` / `'+digest12(JSON.stringify(cats))+'`';
assert(read('docs/M5-BATCH-3.md').includes(catStamp));
for(const id of selected)assert(registered.find(w=>w.id===id).m>=5,id);
const snapshot = json(old+'SOURCE-MANIFEST.json').selected;
assert.equal(new Set(snapshot.map(x => x.public_path)).size, 694);
for (const r of snapshot) verify(r.public_path, r.public_sha256 ?? r.source_sha256, r.public_bytes ?? r.bytes);
const internal = new Map(json(fresh+'cat-r45b/LOCAL-ASSETS.json').map(x => [x.file,x]));
for (const file of internal.keys()) assert(!existsSync(fresh+'cat-r45b/'+file), '仅供本机使用 '+file);
for (const line of read(fresh+'cat-r52b/fingerprints.tsv').trim().split(/\r?\n/).slice(1)) {
  const [version, path, sha, bytes] = line.split('\t');
  const key = path.replaceAll('\\','/');
  if (internal.has(key)) assert.equal(internal.get(key).sha256,sha.toLowerCase());
  else verify(fresh+(version.startsWith('R45b')?'cat-r45b/':'cat-r52b/')+key, sha, +bytes);
}
const art = fresh+'cat-unity/Assets/CatNapRigLab/';
for (const clip of Object.values(json(art+'Art/unity_clip_fbx_receipt.json').clips)) {
  verify(art+'Art/'+clip.file, clip.sha256);
  assert(read(art+'Editor/RigLabR13bImport.cs').includes(clip.sha256));
}
const candidate = root+'sea-giant-v5/';
for(const file of ['story.gd','guide.gd','observer.gd']){
  assert(read('docs/M5-BATCH-5.md').includes(digest12(read(candidate+file).replaceAll('\r\n','\n'))),file);
}
run(['--check',candidate+'build.cjs']);
// Keep checking the V4 project even though the V5 overlay is now the entry point.
const engines = new Set([old+'sea-giant-godot',...registered.map(w=>w.entry)
  .filter(d=>d.startsWith(root)&&existsSync(d+'/project.godot'))]);
for (const dir of engines) {
  const scene = read(dir+'/project.godot').match(/run\/main_scene="res:\/\/([^"]+)"/)?.[1];
  assert(scene && existsSync(dir+'/'+scene), dir);
  for (const file of readdirSync(dir, {recursive:true}).filter(f => /\.(gd|tscn)$/.test(f))) {
    for (const [,dep] of read(dir+'/'+file).matchAll(/res:\/\/([\w./-]+\.(?:gdshader|gd|tscn|glb|png))\b/g)) {
      if (dir.endsWith('cat-r45b') && internal.has(dep)) continue;
      assert(existsSync(dir+'/'+dep),file+' → '+dep);
    }
  }
}
assert(existsSync(fresh+'windvale/valley.json'));
const tram = 'demos/leafstorm-tram/';
for (const line of read(tram+'SHA256SUMS.txt').trim().split(/\r?\n/)) {
  const [sha, name] = line.split('  ');
  verify(tram+name, sha);
}
for (const file of ['docs/WORKS.md','docs/M5-REVIEW.md',...reviewed.keys(),'docs/M3-NEXT.md','docs/M3-ROUND-2.md','docs/M5-QUALITY.md','docs/M6-PILOT.md','releases/looseleaf-pilot/README.md','docs/TRIO.md','docs/MAINTENANCE.md','docs/X-PRIORITY.md',
  'releases/README.md',root+'README.md',candidate+'README.md',fresh+'moonmart/README.md']) {
  for (const [,url] of read(file).matchAll(/\]\(([^)]+)\)/g)) {
    if (/^https?:/.test(url)) continue;
    const [path,anchor] = url.split('#');
    const target = path ? resolve(dirname(file),path) : resolve(file);
    assert(!relative('.',target).startsWith('..') && existsSync(target),file+' → '+url);
    if (anchor && /^(demo-|proto-|native-|lab-|release-|glance-|cat-|[xrp]-\d)/.test(anchor))
      assert(read(target).includes('id="'+anchor+'"'),url);
  }
}
if (existsSync('.git')) {
  const list = execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean);
  for (const file of list) {
    assert(!/(^|\/)(\.local-archive|\.godot|node_modules|__pycache__|trio)\/|\.(exe|dll|pyc|zip)$/i.test(file), file);
    assert(statSync(file).size < 100*1024*1024, file);
    if (/^(native-engine-checkpoints|releases)\/.*\.(gd|cs|py|ini|md|json|html|js|cjs|mjs)$/i.test(file))
      assert(!/(?:[a-z]:[\\/]+(?:users|gamedev|github)[\\/]|^\s*SecurityToken=\S)/im.test(read(file)),file);
  }
}
console.log('目录、版本、链接、交付与指纹通过', registered.length, releases.length, snapshot.length);
if (process.argv.includes('--full')) {
  for (const slug of Object.keys(works)) {
    const commands = reviews[slug].checks;
    assert(commands.length,slug);
    for (const command of commands) {
      if (command === 'shasum -a 256 -c SHA256SUMS.txt' && slug === 'leafstorm-tram') continue;
      assert(/^node (?:(?:--experimental-vm-modules|--check) )?(?:[\w-]+\/)*[\w-]+(?:\.test)?\.m?js$/.test(command),command);
      run(command.split(' ').slice(1),'demos/'+slug);
    }
  }
  run(['shared/verify-shared.mjs']);
  run(['--test','experiments/test.mjs']);
  for (const folder of readdirSync('experiments/nest-wild',{withFileTypes:true}).filter(d=>d.isDirectory()))
    run(['experiments/nest-wild/'+folder.name+'/verify.mjs']);
  console.log('Demo、共享、原型与独立实验通过',Object.keys(works).length);
}
