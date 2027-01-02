'use strict';
const $ = id => document.getElementById(id);
const paper=$('paper'), palette=['#202841','#f05768','#ffae37','#16bca1','#8060df','#fff8e7'];
const cacheKey='starprint.draft.v2';
const clamp=(v,a=0,b=512)=>Math.max(a,Math.min(b,v));
const line=(x,y)=>[x,y,x,y,x,y];
const path=(name,color,p)=>({name,color,p});
const group=(op,parts,color=parts[op==='cut'?0:parts.length-1].color)=>
  ({name:op==='cut'?'镂空图形':'联合路径',op,color,parts});
function circle(x,y,r,color){
  const k=r*.55228474983;
  return path('圆形',color,[[x,y-r,x-k,y-r,x+k,y-r],[x+r,y,x+r,y-k,x+r,y+k],
    [x,y+r,x+k,y+r,x-k,y+r],[x-r,y,x-r,y+k,x-r,y-k]]);
}
function star(x,y,r,color,n=5){
  return path('星形',color,Array.from({length:n*2},(_,i)=>{
    const a=Math.PI*i/n,d=i%2?r*.45:r;
    return line(x+Math.sin(a)*d,y-Math.cos(a)*d);
  }));
}
function sample(id){
  const [ink,rose,gold,jade,violet]=palette;
  switch(id){
    case 'star':return [star(256,256,205,rose)];
    case 'ring':return [group('cut',[circle(256,256,182,violet),circle(256,256,107,ink)])];
    case 'petal':return [group('cut',[circle(210,256,158,jade),circle(337,248,135,violet)])];
    case 'blank':return [];
    default:return [
      path('星尾',gold,[[58,410,24,360,162,412],[379,92,278,338,402,204],[132,433,246,410,99,440]]),
      group('cut',[circle(237,252,157,rose),star(237,252,103,ink)]),
      path('轨道',ink,[[56,372,75,493,51,322],[113,305,75,334,70,372],
        [169,377,61,443,314,327],[420,124,460,192,515,165],[348,317,433,266,228,399]]),
      star(377,90,51,gold,4),star(435,344,24,jade,4),circle(88,101,12,violet)
    ];
  }
}
// Canonicalise input. Only our own bounded numeric tree reaches SVG markup.
function validate(layers){
  let nodes=0,items=0;
  const fail=()=>{throw Error('工程无效或过大（最多 128 个形状、2048 个节点、12 层组合）')};
  function check(l,depth){
    if(++items>128||depth>12||!l||!palette.includes(l.color))fail();
    if(['union','cut'].includes(l.op)){
      if(!Array.isArray(l.parts)||l.parts.length<2)fail();
      return group(l.op,l.parts.map(v=>check(v,depth+1)),l.color);
    }
    if(!Array.isArray(l.p)||l.p.length<3||(nodes+=l.p.length)>2048)fail();
    for(const n of l.p){
      if(!Array.isArray(n)||n.length!==6||n.some(v=>!Number.isFinite(v)||Math.abs(v)>8192))fail();
    }
    const b=box([l]);
    if(Math.min(b.w,b.h)<.01||b.x<-.001||b.y<-.001||b.r>512.001||b.b>512.001)fail();
    return path(['星形','圆形','轨道','星尾'].includes(l.name)?l.name:'钢笔路径',l.color,l.p);
  }
  if(!Array.isArray(layers))fail();
  return layers.map(l=>check(l,0));
}
function decode(str){
  if(str.length>512000)throw Error('工程不能超过 500 KB');
  const data=JSON.parse(str);
  if(data?.format!=='starprint/2')throw Error('请选择星印工坊 R2 的 JSON 工程');
  return validate(data.layers);
}
function points(l){return l.p||l.parts.flatMap(points)}
function box(stack){
  const a=stack.flatMap(points),xs=a.map(n=>n[0]),ys=a.map(n=>n[1]);
  const x=Math.min(...xs),y=Math.min(...ys),r=Math.max(...xs),b=Math.max(...ys);
  return {x,y,r,b,w:r-x,h:b-y};
}
function d(p,closed=true){
  let s='M'+p[0][0]+' '+p[0][1];
  for(let i=1;i<p.length+(closed?1:0);i++){
    const a=p[i-1],b=p[i%p.length];
    s+='C'+[a[4],a[5],b[2],b[3],b[0],b[1]].join(' ');
  }
  return s+(closed?'Z':'');
}
function art(stack){
  let defs='',uid=0;
  function render(l,c){
    if(l.p)return `<path d="${d(l.p)}" fill="${c}" fill-rule="evenodd"/>`;
    const body=l.parts.slice(0,l.op==='cut'?-1:undefined).map(v=>render(v,c)).join('');
    if(l.op!=='cut')return body;
    const mask='hole'+(++uid);
    const cut=render(l.parts.at(-1),'black');
    defs+=`<mask id="${mask}" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512"><rect width="512" height="512" fill="white"/>${cut}</mask>`;
    return `<g mask="url(#${mask})">${body}</g>`;
  }
  const body=stack.map(l=>render(l,l.color)).join('');
  return '<defs>'+defs+'</defs>'+body;
}
function inside(l,x,y){
  if(l.p)return hitCtx.isPointInPath(new Path2D(d(l.p)),x,y,'evenodd');
  if(l.op==='cut'&&inside(l.parts.at(-1),x,y))return false;
  return l.parts.some(v=>inside(v,x,y));
}
const hitCtx=document.createElement('canvas').getContext('2d');
let layers=sample('orbit'),sel=[],tool='select',node=0,ink=palette[1],multi=false;
let pen=[],drag=null,past=[],future=[],timeout,ctx,enabled=false,cache=null;
const current=()=>layers[sel.at(-1)];
const selected=()=>layers.filter((_,i)=>sel.includes(i));
const pack=()=>JSON.stringify({format:'starprint/2',layers});
function tone(hz=575){
  if(!enabled||!ctx)return;
  const g=ctx.createGain(),o=ctx.createOscillator(),t=ctx.currentTime;
  o.frequency.value=hz;o.frequency.exponentialRampToValueAtTime(hz*.68,t+.075);
  g.gain.setValueAtTime(.048,t);g.gain.exponentialRampToValueAtTime(.0001,t+.09);
  o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.1);
}
function tips(){
  return {select:'拖动画面上的图形，拖右下角缩放。',node:'点选锚点，拖动圆柄调节曲线。双击锚点切换直角。',pen:'点按加节点，按住拖出双柄。点回首点或按闭合。',star:'从星心向外拖动。',circle:'从圆心向外拖动。'}[tool];
}
function notify(s){
  clearTimeout(timeout);$('notice').textContent=s;
  timeout=setTimeout(()=>$('notice').textContent=tips(),3000);
}
function storeDraft(){
  try{
    if(localStorage.getItem(cacheKey)!==cache){
      $('draft').textContent='另一页已修改 · 请存工程备份';return;
    }
    const next=pack();localStorage.setItem(cacheKey,next);cache=next;
    $('draft').textContent='本机草稿已更新';
  }catch{$('draft').textContent='草稿不可用 · 请存工程备份'}
}
try{
  cache=localStorage.getItem(cacheKey);
  if(cache!==null){layers=decode(cache);$('draft').textContent='已恢复本机草稿'}
}catch{$('draft').textContent='未恢复 · 可从工程文件打开'}
function commit(next,ids=[],mode='select'){
  try{next=validate(next)}catch(e){notify(e.message);draw();return false}
  past.push({layers,sel});if(past.length>48)past.shift();
  future=[];layers=next;sel=ids;tool=mode;pen=[];multi=false;
  if(current())ink=current().color;
  storeDraft();tone();sync();return true;
}
function history(from,to){
  if(pen.length){pen.pop();sync();return}
  if(!from.length)return;
  to.push({layers,sel});({layers,sel}=from.pop());tool='select';multi=false;
  ink=current()?.color||ink;storeDraft();tone(420);sync();
}
function draw(scene=layers){
  let s=art(scene);
  if(drag?.shape)s+=art([drag.shape]);
  const size=512/Math.max(220,paper.clientWidth);
  function dot(a,i,kind,r,c){
    s+=`<circle cx="${a[0]}" cy="${a[1]}" r="${r*size}" fill="${c}" stroke="#253c58" stroke-width="${1.5*size}" data-role="${kind}" data-i="${i}"/>`;
  }
  if(sel.length&&tool==='select'){
    const b=box(sel.map(i=>scene[i]));
    s+=`<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="none" stroke="#0a7ada" stroke-dasharray="5 4" stroke-width="${size*1.5}"/>`;
    dot([b.r,b.b],0,'scale',7,'white');
  }
  const p=pen.length?pen:tool==='node'?scene[sel[0]]?.p:null;
  if(p){
    s+=`<path d="${d(p,!pen.length)}" stroke="#1674bc" stroke-width="${1.7*size}" fill="none"/>`;
    const idx=pen.length?p.length-1:node,a=p[idx];
    if(a){
      for(const k of [2,4]){
        const h=a.slice(k,k+2);
        s+=`<path d="M${a[0]} ${a[1]}L${h.join(' ')}" fill="none" stroke="#244e71" stroke-width="${size*1.5}"/>`;
        dot(h,k,'handle',6,'#8ff2cf');
      }
    }
    p.forEach((v,i)=>dot(v,i,'anchor',idx===i?7:5,i===0&&pen.length?'#ffc253':idx===i?'#49b6ff':'white'));
  }
  paper.innerHTML=s;paper.dataset.tool=tool;
}
function sync(){
  document.querySelectorAll('[data-tool]:not(svg)').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tool===tool));
  $('multi').setAttribute('aria-pressed',multi);
  $('count').textContent='图层　'+layers.length+'　/　已选 '+sel.length;
  $('layers').innerHTML=layers.map((l,i)=>`<button data-layer="${i}" aria-pressed="${sel.includes(i)}"><i style="background:${l.color}"></i>${i+1}　${l.name}</button>`).reverse().join('');
  $('colors').innerHTML=palette.map((c,i)=>`<button aria-label="${['墨蓝','珊瑚','琥珀','青碧','紫罗兰','象牙白'][i]}" data-color="${c}" style="background:${c}" aria-pressed="${c===ink}"></button>`).join('');
  $('undo').disabled=!past.length&&!pen.length;$('redo').disabled=!future.length||!!pen.length;
  $('close').hidden=$('stop').hidden=tool!=='pen';$('close').disabled=pen.length<3;
  $('union').disabled=$('cut').disabled=sel.length<2;
  $('split').disabled=sel.length!==1||!current()?.parts;
  $('center').disabled=!sel.length;$('erase').disabled=!sel.length&&!pen.length;
  $('raise').disabled=sel.length!==1||sel[0]===layers.length-1;
  $('svg').disabled=$('png').disabled=!layers.length||!!pen.length;
  $('project').disabled=!!pen.length;
  $('tip').textContent=pen.length?'已放置 '+pen.length+' 个节点。闭合后可保存。':current()?.parts?'组合保留原图层和曲线。先拆分，再编辑节点。':'选中两层，可用上层形状在下层打孔。范例和打开工程均可撤销。';
  $('notice').textContent=tips();draw();
}
function select(i,more){
  sel=more?(sel.includes(i)?sel.filter(v=>v!==i):[...sel,i]):[i];
  ink=current()?.color||ink;tool='select';sync();
}
function treeMap(l,fn){
  if(!l.p)return {...l,parts:l.parts.map(v=>treeMap(v,fn))};
  return {...l,p:l.p.map(n=>[...fn(n[0],n[1]),...fn(n[2],n[3]),...fn(n[4],n[5])])};
}
function transform(fn){return layers.map((l,i)=>sel.includes(i)?treeMap(l,fn):l)}
function shift(dx,dy){
  const b=box(selected());
  dx=clamp(dx,-b.x,512-b.r);dy=clamp(dy,-b.y,512-b.b);
  return transform((x,y)=>[x+dx,y+dy]);
}
function append(l){commit([...layers,l],[layers.length])}
function finish(){if(pen.length>=3)append(path('钢笔路径',ink,pen))}
function command(id){
  if(drag)return;
  if(pen.length&&!['erase','close','undo','stop','audio'].includes(id)){
    notify('请先闭合或取消当前路径');return;
  }
  if(id==='undo')history(past,future);
  if(id==='redo')history(future,past);
  if(id==='stop'){pen=[];tool='select';sync()}
  if(id==='close')finish();
  if(id==='multi'){multi=!multi;sync()}
  if(id==='all'){sel=layers.map((_,i)=>i);tool='select';sync()}
  if(id==='erase'){
    if(pen.length){pen.pop();sync()}
    else if(sel.length)commit(layers.filter((_,i)=>!sel.includes(i)));
  }
  if(id==='center'&&sel.length){
    const b=box(selected());commit(shift(256-b.x-b.w/2,256-b.y-b.h/2),sel);
  }
  if(id==='raise')commit([...layers.filter((_,i)=>!sel.includes(i)),current()],[layers.length-1]);
  if(id==='union'||id==='cut'){
    const i=Math.max(...sel);
    const next=layers.flatMap((l,j)=>j===i?[group(id,selected())]:sel.includes(j)?[]:[l]);
    commit(next,[i-sel.length+1]);
  }
  if(id==='split'){
    const next=layers.slice();next.splice(sel[0],1,...current().parts);
    commit(next,current().parts.map((_,j)=>sel[0]+j));
  }
  if(id==='open')$('file').click();
  if(id==='project')save(new Blob([pack()],{type:'application/json'}),'star.json');
  if(id==='png'||id==='svg')exportArt(id).catch(()=>notify('导出失败，请重试'));
  if(id==='audio'){
    try{
      ctx??=new AudioContext();ctx.resume();enabled=!enabled;
      $('audio').setAttribute('aria-pressed',enabled);$('audio').textContent=enabled?'音效开':'音效关';
      if(enabled)tone();else ctx.suspend();
    }catch{notify('此设备无法启用音效')}
  }
}
// Rapid touch after a canvas drag can lose the compatibility click.
// Commit the toolbar action on release, then ignore that touch's native click.
let toolbarPress=null;
document.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'&&e.isPrimary){
    const b=e.target.closest('nav button,aside button,figcaption button');
    toolbarPress=b&&!b.disabled?{b,id:e.pointerId,x:e.clientX,y:e.clientY}:null;
  }
});
document.addEventListener('pointercancel',()=>{toolbarPress=null});
document.addEventListener('pointerup',e=>{
  const g=toolbarPress;
  if(!g||g.id!==e.pointerId)return;
  toolbarPress=null;
  if(Math.hypot(g.x-e.clientX,g.y-e.clientY)<12&&g.b.contains(document.elementFromPoint(e.clientX,e.clientY)))g.b.click();
});
document.addEventListener('click',e=>{
  if(e.pointerType==='touch'&&e.target.closest('nav,aside,figcaption'))return;
  const b=e.target.closest('button');if(!b||drag)return;
  const {tool:mode,layer,color}=b.dataset;
  if(b.id){command(b.id);return}
  if(color){
    ink=color;
    if(sel.length)commit(layers.map((l,i)=>sel.includes(i)?{...l,color}:l),sel,tool);
    else sync();
    return;
  }
  if(pen.length){notify('请先闭合或取消当前路径');return}
  if(layer!==undefined)select(+layer,e.shiftKey||multi);
  if(mode){
    if(mode==='node'){
      if(sel.length!==1||!current()?.p){notify('请先选择一个独立图形，组合可先拆分');return}
      node=0;
    }else if(mode!=='select')sel=[];
    tool=mode;multi=false;sync();
  }
});
$('sample').onchange=e=>{
  const id=e.target.value;e.target.value='';
  if(drag||!id)return;
  if(pen.length){notify('请先闭合或取消当前路径');return}
  commit(sample(id));notify('已载入，可撤销返回');
};
$('file').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{
    if(f.size>512000)throw Error('工程不能超过 500 KB');
    const next=decode(await f.text());
    if(drag||pen.length){notify('请完成当前操作后再打开');return}
    commit(next);notify('工程已打开，可撤销返回');
  }catch(err){notify(err instanceof SyntaxError?'JSON 损坏，原稿保持不变':err.message)}
};
function save(blob,ext){
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download='星印.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  tone(810);notify('已生成 '+a.download);
}
async function exportArt(ext){
  const xml=`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 512 512">${art(layers)}</svg>`;
  const blob=new Blob([xml],{type:'image/svg+xml'});
  if(ext==='svg'){save(blob,ext);return}
  const img=new Image();img.src=URL.createObjectURL(blob);
  try{
    await img.decode();
    const c=document.createElement('canvas');c.width=c.height=1024;
    c.getContext('2d').drawImage(img,0,0);
    c.toBlob(b=>b?save(b,ext):notify('生成失败，请重试'));
  }finally{URL.revokeObjectURL(img.src)}
}
function point(e){
  const b=paper.getBoundingClientRect();
  return [clamp((e.clientX-b.x)*512/b.width),clamp((e.clientY-b.y)*512/b.height)];
}
function modify(fn){
  const next=layers.slice(),p=current().p.slice();
  p[node]=fn(p[node].slice());next[sel[0]]={...current(),p};return next;
}
paper.onpointerdown=e=>{
  if(drag||e.button!==0||!e.isPrimary)return;
  e.preventDefault();
  const [x,y]=point(e),{role,i}=e.target.dataset;
  const g={x,y,id:e.pointerId,op:tool};
  if(tool==='pen'){
    if(pen.length>=3&&Math.hypot(x-pen[0][0],y-pen[0][1])*paper.clientWidth/512<15){finish();return}
    if(pen.length>=2048){notify('达到节点上限');return}
    pen.push(line(x,y));sync();
  }else if(tool==='select'){
    if(role==='scale')g.b=box(selected());
    else{
      const idx=layers.findLastIndex(l=>inside(l,x,y));
      if(idx<0){sel=[];sync();return}
      if(e.shiftKey||multi){select(idx,true);return}
      if(!sel.includes(idx))select(idx,false);
    }
  }else if(tool==='node'){
    if(!role)return;
    if(role==='anchor'){node=+i;draw()}else g.handle=+i;
  }
  drag=g;paper.setPointerCapture(e.pointerId);
};
paper.onpointermove=e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const [x,y]=point(e),g=drag,dx=x-g.x,dy=y-g.y;
  if(!g.moved&&Math.hypot(dx,dy)<(tool==='pen'?4:1))return;
  g.moved=true;
  if(tool==='pen')pen[pen.length-1]=[g.x,g.y,g.x-dx,g.y-dy,x,y];
  if(tool==='star'||tool==='circle'){
    const r=Math.min(g.x,g.y,512-g.x,512-g.y,Math.hypot(dx,dy));
    g.shape=r>3?(tool==='star'?star:circle)(g.x,g.y,r,ink):null;
  }
  if(tool==='node')g.next=modify(n=>{
    if(g.handle){n[g.handle]=x;n[g.handle+1]=y}
    else{
      const a=clamp(n[0]+dx)-n[0],b=clamp(n[1]+dy)-n[1];
      for(let j=0;j<6;j+=2){n[j]+=a;n[j+1]+=b}
    }
    return n;
  });
  if(tool==='select'){
    if(!g.b)g.next=shift(dx,dy);
    else{
      const b=g.b,k=clamp(((x-b.x)*b.w+(y-b.y)*b.h)/(b.w*b.w+b.h*b.h),.04,Math.min((512-b.x)/b.w,(512-b.y)/b.h));
      g.next=transform((u,v)=>[b.x+(u-b.x)*k,b.y+(v-b.y)*k]);
    }
  }
  draw(g.next);
};
paper.onpointerup=e=>{
  if(!drag||e.pointerId!==drag.id)return;
  paper.onpointermove(e);
  const g=drag;drag=null;
  if(g.shape)append(g.shape);
  else if(g.next)commit(g.next,sel,tool);
  else if(tool==='star'||tool==='circle')notify('从圆心向外拖动，给轮廓留一点空间');
  else draw();
};
function cancel(){
  if(drag?.op==='pen')pen.pop();
  drag=null;sync();
}
paper.onpointercancel=paper.onlostpointercapture=e=>{if(drag?.id===e.pointerId)cancel()};
window.addEventListener('blur',()=>{if(drag)cancel()});
paper.ondblclick=e=>{
  if(tool!=='node'||e.target.dataset.role!=='anchor')return;
  const p=current().p,a=p[(node+p.length-1)%p.length],b=p[(node+1)%p.length];
  commit(modify(n=>{
    const [x,y,u,v]=n;
    if(x!==u||y!==v||n[4]!==x||n[5]!==y)return line(x,y);
    const dx=(b[0]-a[0])*.18,dy=(b[1]-a[1])*.18;return [x,y,x-dx,y-dy,x+dx,y+dy];
  }),sel,'node');
};
window.addEventListener('keydown',e=>{
  if(e.target.tagName==='SELECT')return;
  if(e.key==='Escape'){if(drag)cancel();else{pen=[];tool='select';sync()}return}
  if(drag)return;
  const k=e.key.toLowerCase(),ctrl=e.ctrlKey||e.metaKey;
  if(ctrl&&['z','y','s','a'].includes(k)){
    e.preventDefault();command(k==='a'?'all':k==='s'?'project':k==='y'||e.shiftKey?'redo':'undo');return;
  }
  if(k==='delete'||k==='backspace'){e.preventDefault();command('erase')}
  if(k==='enter'&&pen.length&&e.target.tagName!=='BUTTON')finish();
  if(sel.length&&k.startsWith('arrow')){
    e.preventDefault();const step=e.shiftKey?10:1;
    commit(shift(k==='arrowright'?step:k==='arrowleft'?-step:0,k==='arrowdown'?step:k==='arrowup'?-step:0),sel);
  }
});
window.addEventListener('resize',()=>draw());
sync();
