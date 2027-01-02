// Pilot.2 is a derived package. Both reviewed pages and pilot.1 remain immutable.
'use strict'
const path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto')
const {execFileSync}=require('node:child_process')
const original=require('./pack-looseleaf.cjs')
const sha=body=>crypto.createHash('sha256').update(body).digest('hex')
function change(s,find,value){
  if(s.split(find).length!==2)throw Error('Unexpected source at '+find)
  return s.replace(find,()=>value)
}
function derive(page){
  // Retain a ticket for the visible drawing. Don't capture a different page
  // or silently include edits made while the write was waiting its turn.
  page=change(page,'  $("fork").onclick=()=>{',`  let pending = false;
  function serialize(write, tiedToPage=true){
    if (!navigator.locks?.request) {
      say("本机留存需要浏览器支持 Web Locks，请先保存可续画 SVG。");
      return;
    }
    if (pending) {say("上一笔留存正在处理，请稍后重试。");return}
    const p=d(), ticket=()=>JSON.stringify([p.shelfId,p.shelfBaseline,shelfSnapshot(p)]);
    const before=ticket();
    pending=true;
    document.body.dataset.saving='yes';
    navigator.locks.request(SHELF_KEY, async ()=>{
      if(tiedToPage && (p!==d() || before!==ticket())){
        say("等待期间画页已变化，未写入。请检查后重新留存。");
        return;
      }
      write();
      // End the storage task before another tab acquires the lock.
      await new Promise(resolve=>setTimeout(resolve,0));
    }).catch(()=>say("未确认本机写入，请核对作品架并保存可续画 SVG。"))
      .finally(()=>{pending=false;delete document.body.dataset.saving});
  }
  function keepCopy(){`)
  page=change(page,'  function openKept(id){','  $("fork").onclick=()=>serialize(keepCopy);\n  function openKept(id){')
  page=change(page,'$("keep").onclick=()=>{','function keepHere(){')
  page=change(page,'window.addEventListener("storage",(e)=>{if(e.key!==SHELF_KEY',
    '$("keep").onclick=()=>serialize(keepHere);\n\twindow.addEventListener("storage",(e)=>{if(e.key!==SHELF_KEY')
  page=change(page,'try{shelf.remove(id);',`serialize(()=>{
    if(!shelf.refresh() || !shelf.items.some(it=>it.id===id && it.savedAt===record.savedAt && shelfBody(it)===shelfBody(record))){
      renderShelf();sync();say("该留存已经变化，未移除。请重新核对。");return;
    }
    try{shelf.remove(id);`)
  page=change(page,'catch(e){renderShelf();sync();say(e.message)}\n\t}\n\tfunction renderShelf',
    'catch(e){renderShelf();sync();say(e.message)}\n    },false);\n\t}\n\tfunction renderShelf')
  return page
}
function deriveFiles(target){
  const read=f=>fs.readFileSync(path.join(target,f),'utf8')
  const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../releases/looseleaf-pilot/candidate.json'),'utf8'))
  const entry='looseleaf-r3/index.html', server='looseleaf-r3/launcher/server.cjs'
  const page=derive(read(entry)), updated=change(read(server),manifest.files[entry],sha(page))
  manifest.files[entry]=sha(page)
  manifest.files[server]=sha(updated)
  manifest.version='R3-pilot.2'
  require('node:assert/strict').deepEqual(manifest,require('../releases/looseleaf-pilot/pilot2.json'))
  return {page,updated,entry,server,manifest}
}
function pack(target){
  original(target)
  const {page,updated,entry,server,manifest}=deriveFiles(target)
  const read=f=>fs.readFileSync(path.join(target,f),'utf8')
  const write=(f,s)=>fs.writeFileSync(path.join(target,f),s)
  write(entry,page)
  write(server,updated)
  write('candidate.json',JSON.stringify(manifest,null,2)+'\n')
  write('README.md',change(read('README.md').replaceAll('R3-pilot.1','R3-pilot.2'),'# 本机写生簿 · R3-pilot.2',
    '# 本机写生簿 · R3-pilot.2\n\n仅新版 R3 的同源标签页协作排队写入。必须先关掉其他版本的旧页。旧版 R2 用于单页回退。浏览器不支持 Web Locks 时请保存 SVG。关闭页面前等到留存确认，并另存备份。'))
  execFileSync(process.execPath,[path.join(target,'launch.cjs'),'check'],{windowsHide:true})
  return target
}
module.exports=pack
if(require.main===module){
  if(process.argv.length!==3)throw Error('Supply a new external folder')
  if(process.argv[2]==='--check'){
    const {manifest}=deriveFiles(path.resolve(__dirname,'../releases'))
    console.log(manifest.version,'verified')
  }else console.log(pack(path.resolve(process.argv[2])))
}
