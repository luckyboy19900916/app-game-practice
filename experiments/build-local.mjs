// Place the offline prototypes beside the user's existing reference folders.
// Original media, operation recordings and reviewer notes never enter the HTML.
import {readFileSync,writeFileSync,readdirSync,existsSync,realpathSync} from 'node:fs';
import {resolve,join,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {tracks,topics,posts,parseClips} from '../catalog.mjs';
import prototypes from './cases.js';
import recordings from './recordings.mjs';

const root=fileURLToPath(new URL('./',import.meta.url));
const read=name=>readFileSync(join(root,name),'utf8');
const sha=file=>createHash('sha256').update(readFileSync(file)).digest('hex');
const json=value=>JSON.stringify(value).replaceAll('<','\\u003c');
// Keep the selector usable when index.html is opened directly from disk.
function trialIndex(){
  const options=[];
  const trials=Object.entries(prototypes);
  for(const [track,label] of Object.entries(tracks)){
    options.push(`      <optgroup label="${label}" data-track="${track}">`);
    for(const [topic,[parent,name]] of Object.entries(topics)){
      if(parent!==track)continue;
      for(const [key,item] of trials){
        if(posts[item.id][2]!==topic)continue;
        options.push(`        <option value="${key}" data-topic="${topic}">${name} · ${item.heading}</option>`);
      }
    }
    options.push('      </optgroup>');
  }
  return read('index.html').replace(/(<select id="switcher"[^>]*>)[\s\S]*?<\/select>/,
    (_,tag)=>tag+'\n'+options.join('\n')+'\n    </select>');
}
export function buildTrialIndex(write=writeFileSync){
  write(join(root,'index.html'),trialIndex());
}

export function buildLocal(local,write=writeFileSync){
  const clips=parseClips(read('../docs/REFERENCE-VIDEOS.md'));
  const folders=readdirSync(local);
  const sourceRoot=(relative(realpathSync(local),root)||'.').split(sep).map(encodeURIComponent).join('/')+'/';
  const files={},links={};
  for(const [key,item] of Object.entries(prototypes)){
    const row=clips.find(clip=>clip.sources.includes(item.id));
    assert(row,'原帖未登记视频 '+item.id);
    const {file}=row;
    const folder=folders.find(d=>existsSync(join(local,d,file)));
    assert(folder,'缺少本机原片 '+file);
    files[key]=folder+'/'+file;
    assert.equal(sha(join(local,files[key])),row.sha,'原片校验不符 '+file);

    const title=item.heading,capture=recordings[key];
    const clip=title+(capture?.before?'-优化后实操.mp4':'-实操.mp4');
    const entry=key==='day'?'会议室时间轴.html':'交互试验.html?solo#'+key;
    const compare=item.compare.replace('index.html','交互试验.html');
    const link=links[item.id]={key,title,entry,compare,code:sourceRoot+item.source,record:sourceRoot+'README.md#'+key};
    if(!capture || !existsSync(join(local,clip)))continue;
    if(sha(join(local,clip))!==capture.sha){
      console.warn('实操录屏版本不同，跳过同屏复核 '+clip);
      continue;
    }
    const extras=[];
    const touch=capture.before?'优化后触屏':'触屏模拟';
    for(const [suffix,expected] of Object.entries({[touch]:capture.touch,...capture.extras})){
      if(!expected) continue;
      const file=title+'-'+suffix+'.mp4';
      if(!existsSync(join(local,file))) continue;
      if(sha(join(local,file))===expected)extras.push(file);
      else console.warn('补充录屏版本不同，跳过链接 '+file);
    }
    const config={title,entry,compare,key,portrait:!!item.portrait,extras,clip,fps:capture.fps,sourceFps:capture.sourceFps,original:files[key],post:item.post,
      description:item.method,assessment:item.assessment,summary:capture.summary,pairs:capture.pairs,marks:item.marks.map(([time])=>time)};
    for(const [key,suffix] of [['before','实操'],['first','初版实操']]){
      const version=capture[key],file=title+'-'+suffix+'.mp4';
      if(!version||!existsSync(join(local,file)))continue;
      assert.equal(version.shots.length,capture.pairs.length,file+' 时间点不全');
      if(sha(join(local,file))!==version.sha){
        console.warn('过往录屏版本不同，跳过对照 '+file);
        continue;
      }
      config[key]={clip:file,shots:version.shots};
      extras.push(file);
    }
    if(config.before)link.before=true;
    link.footage=[clip,...extras];
    if(key==='day'&&existsSync(join(local,'会议室时间轴-同屏对照.png')))extras.push('会议室时间轴-同屏对照.png');
    link.review=title+'-同屏复核.html';
    write(join(local,link.review),read('review.html').replace('/*REVIEW*/',()=>json(config)));
  }
  for(const [entry,target] of [['index.html','交互试验.html'],['office.html','会议室时间轴.html']]){
    const template=entry==='index.html'?trialIndex():read(entry);
    const page=template.replace(/<script src="([\w-]+\.js)"><\/script>/g,(_,name)=>{
      const src=read(name)
        .replace(/'(art\/[\w-]+\.webp)'/g,(_,file)=>"'data:image/webp;base64,"+readFileSync(join(root,file)).toString('base64')+"'")
        .replace('const localFiles = {};',()=> 'const localFiles = '+json(files)+';')
        .replace('const localLinks = {};',()=> 'const localLinks = '+json(links)+';');
      return '<script>\n'+src+'\n</script>';
    });
    write(join(local,target),page);
  }
  console.log('已核对 '+Object.keys(files).length+' 段原片，匹配 '+Object.values(links).filter(link=>link.review).length+' 份同屏复核。');
  return links;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  assert(process.argv[2],'请指定本机视频根目录');
  buildLocal(resolve(process.argv[2]));
}
