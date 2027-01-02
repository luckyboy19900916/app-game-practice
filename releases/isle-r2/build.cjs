// Build the offline island from the preserved XXVIII survey, assets and renderer.
const fs=require('node:fs'),path=require('node:path')
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8').replaceAll('\r','')
const base=file=>read('../chestnut-xxviii/source/'+file)
const vendor=base('vendor/three.module.min.js'),end=vendor.lastIndexOf('export{')
const names=vendor.slice(end+7,vendor.lastIndexOf('}')).split(',').map(item=>item.replace(/(\S+) as (\S+)/,'$2:$1')).join(',')
const three='const T=(()=>{'+vendor.slice(0,end)+';return {'+names+'}})();\n'
const list=base('island-build.cjs').match(/const modules=(\[.*?\])/)[1]
const modules=JSON.parse(list.replaceAll("'",'"'))
function change(code,a,b){
  if(!code.includes(a)||code.indexOf(a)!==code.lastIndexOf(a))throw Error('XXVIII source changed '+a)
  return code.replace(a,()=>b)
}
function integrate(key){
  let s=base(key+'.js')
  const edit=(a,b)=>{s=change(s,a,b)}
  if(key==='islekit')edit('sun.shadow.mapSize.set(2048,2048)','sun.shadow.mapSize.setScalar(economy?1024:2048)')
  if(key==='lacquerwater'){
    edit('scale=min(1.88,devicePixelRatio,sqrt(2460000/(w*h)))','scale=min(economy?1:1.88,devicePixelRatio,sqrt((economy?520000:2460000)/(w*h)))')
    edit('samples:2','samples:economy?0:2')
    edit('function paint(t,night,wind,target){','let reflectedAt=-1\n function paint(t,night,wind,target){')
    edit('reflected.copy(cam)','sky.position.copy(cam.position)\n   if(economy&&t-reflectedAt<.063)return\n   reflectedAt=t;reflected.copy(cam)')
    edit('mirror.setSize(max(400,round(w*.69)),max(288,round(h*.69)))','reflectedAt=-1;mirror.setSize(max(256,round(w*(economy?.4:.69))),max(180,round(h*(economy?.4:.69))))')
    edit('vec3(.724,.816,.918)','vec3(.865,.916,.984)')
    edit('haze*showers*.722','haze*showers*.48')
  }
  if(key==='trailwalk'){
    // Update dial actions before the next input, even when WebGL is busy.
    edit('function register(type){', "function register(type){\n   if(['open','twist','wrong','light'].includes(type)){show();drawRoute()}")
    edit("if(g.s<.54&&dist(g.boat.at.clone().addScaledVector(up,.6))<76){board();return}","if(g.s<.54&&dist(g.boat.at.clone().addScaledVector(up,.6))<76){if(!chapter)board();return}")
    edit('return {prepare,start,clear,show,tick,relume,camera,transfer,key,down,drop,look,release,zoomBy,',
      'return {command,rotate,map,openDial,prepare,start,clear,show,tick,relume,camera,transfer,key,down,drop,look,release,zoomBy,')
  }
  if(key==='isle'){
    s=s.replaceAll("'isle.best.1'","'isle.r2.best'")
    edit('let muted=false','let muted=true')
    edit('function step(now){','function step(now){\n if(resting||document.hidden){last=null;requestAnimationFrame(step);return}')
    edit('show();$(\'status\').hidden=true','show();drawRoute();$(\'status\').hidden=true')
    // Expose only the full journey's navigation keys. Other activities stay in XXVIII.
    const start=s.indexOf("window.addEventListener('keydown'"),stop=s.indexOf('cat.position.copy(home);cat.rotation.y=-.51;',start)
    if(start<0||stop<start)throw Error('Missing input section')
    s=s.slice(0,start)+read('route.js')+'\n'+s.slice(stop)
    edit('trail.prepare();lens.prepare();sound.prepare()','trail.prepare();lens.prepare();sound.prepare();startRoute()')
    edit('if(e.button!==0||!e.isPrimary)return','if(resting||e.button!==0||!e.isPrimary)return')
    edit('if(!e.isPrimary)return\n if(phase===\'trail\'){trail.look(e);return}',"if(resting||!e.isPrimary||jumpPointer!==null)return\n if(phase==='trail'){trail.look(e);return}")
    edit("if(phase==='trail'){trail.down(e);return}","if(phase==='trail'){if(chapter===2)trail.down(e);return}")
  }
  return s
}
const scene=three+read('settings.js')+'\n'+modules.map(integrate).join('\n;\n')
const html=change(read('shell.html'),'/*scene*/',scene)+'\n<!-- '+base('vendor/LICENSE')+' -->'
const output=html.replace(/^[ \t]+/gm,prefix=>prefix.replaceAll('\t','  ')).replace(/[ \t]+$/gm,'').trimEnd()+'\n'
const entry=path.join(__dirname,'index.html')
if(process.argv.includes('--check')){
  if(fs.readFileSync(entry,'utf8')!==output)throw Error('Rebuild isle-r2/index.html')
}else fs.writeFileSync(entry,output)
