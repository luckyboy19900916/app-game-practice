// The printed designs have two separations. The gold paper is fixed, the cut-out turns.
function nightCuts(){
 const plates=[
  '<path d="M0 38Q-17 4 0-49Q17 4 0 38ZM-3 38Q-37 29-36-29Q-6-12-3 38ZM3 38Q37 29 36-29Q6-12 3 38ZM-7 41Q-42 45-56 1Q-20 8-7 41ZM7 41Q42 45 56 1Q20 8 7 41Z"/><path class="line" d="M-24 44Q0 51 24 44M0-57v-3M-14-46l-4-9M14-46l4-9M-28-36l-8-6M28-36l8-6"/>',
  ['1','-1'].map(s=>'<g transform="scale('+s+' 1)"><path fill-rule="evenodd" d="M6 0C8-27 31-45 54-44Q51-6 32 1Q11 9 6 0ZM15-6Q19-20 42-31Q37-14 15-6ZM6 7C43-2 52 19 35 33Q16 46 6 7ZM16 12Q34 9 30 21Q23 27 16 12Z"/><path class="line" d="M5-8Q6-27 18-37M22 37Q20 43 28 49M10-27Q16-44 29-46"/><circle cx="18" cy="-38" r="2.5"/></g>').join('')+'<path d="M0 29Q-8-4 0-16Q8-4 0 29Z"/>',
  '<path d="M13 -49 C-23 -57 -52 -32 -50 4 C-48 39 -8 66 27 42 Q46 29 50 4 C40 21 8 21 -5 1 C-18 -16 -10 -38 13 -49Z"/><path d="M23-36Q25-22 38-20Q25-18 23-5Q21-18 8-20Q21-22 23-36ZM7 -5L9 0L14 2L9 3L7 10L5 3L0 2L5 0Z"/><circle cx="0" cy="-18" r="2"/><circle cx="34" cy="-5" r="2.5"/><path class="line" d="M-46-26Q-56-6-48 11M-27 43Q-6 57 15 49"/>'
 ]
 const colors=['#ff9b72','#71eee7','#ffcf64']
 const icon=(i,z)=>'<svg class="seal" viewBox="-73 -73 146 146" aria-hidden="true"><g fill="'+(z||colors[i])+'" stroke="none" style="color:'+(z||colors[i])+'">'+plates[i]+'</g></svg>'
 function dial(i){
  let notches=''
  for(let k=0;k<60;k++){
    const large=k%5===0
    notches+='<path d="M0 -86v'+(large?6.2:2.1)+'" transform="rotate('+k*6+')" stroke="#f1cd86" opacity="'+(large?.94:.49)+'" stroke-width="'+(large?1.7:.8)+'"/>'
  }
  let lines=''
  for(let j=0;j<8;j++)lines+='<g transform="rotate('+(j*45)+')"><path d="M-16-92L-11-92L-8-95L-5-92H5L8-95L11-92H16" stroke="#cd9953" stroke-width=".8"/><circle cx="0" cy="-96" r="1.1" fill="#ffe6a5"/></g>'
  return '<svg class="cutout" viewBox="-104 -104 208 208" aria-hidden="true"><defs><radialGradient id="paint28"><stop stop-color="#194951"/><stop offset=".72" stop-color="#0c2930"/><stop offset="1" stop-color="#061a29"/></radialGradient><clipPath id="inside28"><circle r="38"/></clipPath><mask id="outer28"><circle r="67" fill="white" stroke="none"/><circle r="38" fill="black" stroke="none"/></mask></defs><circle r="100" fill="#25180e" stroke="#f3ca78" stroke-width=".8"/><circle r="97" stroke="#72451d" stroke-width=".7"/><circle r="89" fill="url(#paint28)" stroke="#d7a058"/>'+notches+lines+
  '<circle r="74.5" stroke-width=".7" stroke="#e4ad58"/><circle r="70" stroke-width=".45" stroke="#9d814b"/><path d="M-5-80L0-71L5-80Z" stroke="none" fill="#fff1b6"/>'+
  '<g stroke="none" fill="#ffda88" style="color:#ffda88" mask="url(#outer28)">'+plates[i]+'</g><g stroke="none" fill="none" clip-path="url(#inside28)"><g fill="#ffe5a3" style="color:#ffe5a3;opacity:.2">'+plates[i]+'</g></g>'+
  '<circle r="38" fill="none" stroke="#ffe5ac" opacity=".64" stroke-width=".6" stroke-dasharray="1.2 2.4"/><g id="tl-rotor"><g stroke="none" fill="'+colors[i]+'" style="color:'+colors[i]+'" clip-path="url(#inside28)">'+plates[i]+'</g><path d="M0 -68L-3.5-62L0-56L3.5-62Z" fill="'+colors[i]+'" stroke="#fff5ce" stroke-width="1.1"/></g></svg>'
 }
 return {icon,dial}
}
function trailPanel(go,twist,travel){
 const art=nightCuts(),mount=ui.box,tag=n=>$('tl-'+n)
 const signs=['荷','蝶','月'],labels=['莲开','蝶舞','月满']
 const lantern='<svg viewBox="0 0 32 32"><path d="M10 6h12m-12 16h12M16 2v4m0 17v7m-3-4v3m6-3v3M9 8h14q8 6 0 12H9q-8-6 0-12Zm5 0q-5 6 0 12m4-12q5 6 0 12"/></svg>'
 const create=(id,name,fn)=>{let b=document.createElement('button');b.id='tl-'+id;b.innerHTML=name;b.onclick=()=>{b.blur();sound.enable();fn()};return b}
 const enter=create('enter',lantern+'提灯归阁',()=>go('begin'));enter.title='上岛点灯 · E';$('mi-pair').prepend(enter)
 const land=create('land','靠岸',()=>go('arrive'));land.title='停靠月阁上岛 · E'
 $('rr-row').prepend(land)
 const pane=document.createElement('section')
 pane.id='tl-root';pane.hidden=true;mount.append(pane)
 const arrow=k=>'<svg viewBox="0 0 24 24" style="transform:rotate('+k+'deg)"><path d="M4 14l8-8 8 8M12 6v13"/></svg>'
 pane.innerHTML=`<style>
 #moon-ui #mi-boat,#moon-ui #mi-tea,#moon-ui #mi-play{background:#071c2fc9;box-shadow:none;color:#f9eacd;border:1px solid #f8dda442;font:500 14px/1 "Microsoft YaHei UI",sans-serif;height:40px;padding:0 14px;letter-spacing:.08em;gap:7px}
 #moon-ui #mi-boat:hover,#moon-ui #mi-tea:hover,#moon-ui #mi-play:hover{background:#103743}
 #moon-ui #tl-enter{background:#ffe8ac;color:#46260d;border:1px solid #fff0b8;box-shadow:0 4px 16px #03142b4d;font-weight:650;height:45px;font-size:16px;letter-spacing:.11em;padding:0 20px;text-shadow:none}
 #moon-ui #tl-enter:hover{background:#fff1c7;transform:translateY(-2px)}
 #moon-ui #tl-enter svg,#moon-ui #mi-boat svg{display:block;width:24px;height:24px;stroke-width:1.8}
 #moon-ui #tl-land{background:#ffe1a1;color:#412e1a;text-shadow:none}
 #tl-root{position:absolute;inset:0;font-size:14px;color:#fff3d9;--bg:#081e2cce;--edge:#ffeab348;--sun:#ffcd70;--pad:clamp(14px,2.75vw,42px);--safe:max(15px,env(safe-area-inset-bottom),3.36vh)}
 #tl-root button{border:1px solid var(--edge);background:var(--bg);height:43px;padding:0 16px;gap:8px;letter-spacing:.08em;backdrop-filter:blur(13px);touch-action:none}
 #tl-root button:hover,#tl-root button.hot{background:#59412a;border-color:#fff1bc}
 #tl-root button svg{width:19px;height:19px;stroke-width:1.8}
 #tl-root .main{background:linear-gradient(130deg,#fff3c6,#ffcd7b);color:#3b2c18;font-weight:700;text-shadow:none;box-shadow:0 2px 19px #ee95252e;border-color:#ffefbe}
 #tl-root .main:hover{color:#261802;background:#ffd07c}
 #tl-root .line{stroke:currentColor!important;stroke-width:2.3;fill:none}
 #tl-stamps{position:absolute;top:var(--my);left:var(--mx);display:flex;align-items:center;gap:7px;border-radius:34px;background:#061925bd;box-shadow:inset 0 0 0 1px var(--edge);padding:5px 12px 5px 18px;backdrop-filter:blur(12px)}
 #tl-stamps span{margin-right:4px;font-size:13px;letter-spacing:.1em}
 #tl-stamps i{display:flex;align-items:center;justify-content:center;border:1px solid #fce6b74f;border-radius:50%;width:31px;height:31px;background:#071d2ae6}
 #tl-stamps .seal{width:30px;height:30px;opacity:.46}
 #tl-stamps .next{border-color:#fadc9b}
 #tl-stamps .next svg,#tl-stamps .lit svg{opacity:1}
 #tl-stamps .lit{background:#7f4c22;border-color:#ffe7a4;box-shadow:0 0 12px #ffba4a54}
 #tl-root #tl-stamps b{font:600 14px/1 Georgia,serif;color:#ffe19a;letter-spacing:1px;padding:0 4px 0 7px}
 #tl-overlay{position:absolute;left:var(--pad);right:var(--pad);bottom:var(--safe);display:flex;align-items:flex-end;justify-content:space-between}
 #tl-move,#tl-films,#tl-fold,#tl-arrows{display:flex;gap:7px;align-items:center}
 #tl-move button{border-radius:50%;width:47px;height:47px;padding:0}
 #tl-move button span{font-size:12px}#tl-move #tl-up{border-radius:30px;width:auto;padding:0 19px}
 #tl-root #tl-fold{height:fit-content;align-items:center;flex-direction:column;gap:8px;position:absolute;left:50%;bottom:0;transform:translateX(-50%)}
 #tl-info{font-size:13px;letter-spacing:.065em;padding:6px 15px;max-width:52vw;background:#041727ac;backdrop-filter:blur(8px);border-radius:30px;text-align:center;width:max-content}
 #tl-root #tl-use{padding:0 28px;font-size:15px}
 #tl-root #tl-use small{font:12px "Microsoft YaHei UI";letter-spacing:0;opacity:.75}
 #tl-riddle{position:absolute;top:50%;right:clamp(30px,8.8vw,180px);transform:translateY(-46%);display:flex;gap:10px;flex-direction:column;align-items:center;color:#fff4dc;text-align:center;pointer-events:auto}
 #tl-root.puzzling:before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent 39%,#03132771 68%,#03162aa6);pointer-events:none}
 #tl-riddle h2{font:500 clamp(19px,3.3vh,33px)/1.28 KaiTi,STKaiti,SimSun,serif;letter-spacing:.19em;margin:0}
 #tl-cut{width:min(32vw,44vh,360px);touch-action:none;cursor:grab;filter:drop-shadow(0 10px 21px #07152791)}
 #tl-cut svg.cutout{display:block;width:100%;height:auto;stroke:none;stroke-width:1}
 #tl-cut:active{cursor:grabbing}#tl-root .aligned #tl-cut{filter:drop-shadow(0 0 12px #ffc9508f)}
 #tl-riddle .help{font-size:13px;background:var(--bg);padding:6px 11px;border-radius:25px;line-height:1.4}
 #tl-arrows button{font-size:15px}#tl-arrows .main{padding:0 28px}
 #tl-root #tl-back{font-size:13px;background:#0519289c;padding:0 13px;height:32px}
 #tl-root #tl-souvenir{height:38px}
 #tl-root #tl-finish{position:absolute;top:15%;left:50%;transform:translateX(-50%);text-align:center;white-space:nowrap;filter:drop-shadow(0 2px 8px #051934)}
 #tl-finish strong{font:500 38px/1.3 KaiTi,STKaiti,SimSun,serif;letter-spacing:.3em;color:#ffedb7}
 #tl-finish small{display:block;letter-spacing:.21em;font-size:13px;margin-top:6px}
 #tl-root #tl-skip{position:absolute;right:var(--pad);bottom:var(--safe)}
 #moon-ui.trailMode #mi-ink,#moon-ui.trailMode #mi-zoom,#moon-ui.trailMode #mi-count,#moon-ui.trailMode #mi-tooltip{display:none!important}
 #tl-root button:focus-visible{outline:2px solid #ffd260}
 @media(max-width:868px),(max-height:544px){
  #moon-ui #mi-pair{gap:6px}
  #moon-ui #mi-boat,#moon-ui #mi-tea,#moon-ui #mi-play{height:36px;padding:0 11px;letter-spacing:.03em;font-size:13px}
  #moon-ui #tl-enter{font-size:14px;height:38px;padding:0 14px}
  #tl-stamps{gap:5px;padding:4px 8px 4px 13px}#tl-stamps i{width:26px;height:26px}
  #tl-stamps .seal{width:25px;height:25px}#tl-stamps span{font-size:12px}
  #tl-root button{height:38px;font-size:13px;padding:0 11px;gap:5px}
  #tl-move button{width:38px;height:38px}#tl-move #tl-up{padding:0 10px}
  #tl-info{font-size:12px;max-width:52vw;padding:5px 9px}
  #tl-riddle{gap:6px;right:6vw}#tl-riddle h2{font-size:21px}
  #tl-riddle .help{font-size:12px;padding:5px 9px}
  #tl-riddle #tl-back{height:26px}
  #tl-finish strong{font-size:28px}
 }
 @media(max-width:690px){
  #moon-ui #mi-pair{display:grid;grid-template-columns:1fr 1fr;gap:6px;width:min(94vw,340px)}
  #moon-ui #mi-pair>button{padding:0 7px!important;letter-spacing:.045em!important;height:36px!important;font-size:13px!important}
  #moon-ui #mi-pair>button svg{display:block;width:17px;height:17px}
  #moon-ui #mi-name h1{font-size:31px}#moon-ui #mi-altText{font-size:12px}
  #moon-ui #mi-return{bottom:calc(var(--my) + 116px)}#moon-ui #mi-open{height:31px;font-size:12px}
  #tl-stamps{top:calc(var(--my) + 45px)}
  #tl-root #tl-fold{bottom:52px;width:100%;gap:7px}
  #tl-info{max-width:90vw}
  #tl-root #tl-use{font-size:14px;padding:0 22px}#tl-use small{display:none}
  #moon-ui #rr-row{gap:5px}#moon-ui #rr-row button{padding:0 9px;letter-spacing:0}
  #tl-root #tl-finish{top:22%}
 }
 @media(max-aspect-ratio:9/10){
  #tl-root.puzzling:before{background:linear-gradient(180deg,transparent 27%,#03172a8f 54%,#03172ae0)}
  #tl-riddle{left:50%;right:auto;top:auto;bottom:var(--safe);width:100%;transform:translateX(-50%);gap:6px}
  #tl-cut{width:min(61vw,29vh,285px)}#tl-riddle h2{font-size:20px}
  #tl-riddle #tl-back{height:30px}
 }
 @media(max-height:489px) and (orientation:landscape){
  #moon-ui #mi-pair{display:flex;width:100%;max-width:530px}
  #moon-ui #mi-return{right:var(--mx);bottom:calc(var(--my) + 51px)}
  #moon-ui #mi-pair>button{font-size:12px!important}
  #tl-root #tl-stamps span{display:none}#tl-root #tl-stamps{top:var(--my)}
  #tl-riddle{top:auto;bottom:2vh;transform:none;right:4vw;gap:4px}
  #tl-riddle h2{display:none}#tl-cut{width:min(24vw,47vh)}
  #tl-arrows button{height:33px}#tl-riddle .help{font-size:11px}#tl-root #tl-back{height:23px}
  #tl-root #tl-fold{bottom:0;width:auto}#tl-root #tl-info{font-size:11px;max-width:40vw}
  #tl-root #tl-use{height:34px}#tl-root #tl-move button{height:35px;width:35px}
  #tl-move button span{display:none}#tl-root #tl-use small{display:none}#tl-root #tl-up{width:40px}
 }
 </style>
 <div id="tl-stamps"><span>提灯归阁</span>${signs.map((s,i)=>'<i aria-label="'+s+'">'+art.icon(i,'#ffe7ab')+'</i>').join('')}<b id="tl-progress"></b></div>
 <div id="tl-finish" hidden><strong>万灯归屿</strong><small>三灯齐明　·　月照归途</small></div>
 <div id="tl-overlay">
  <div id="tl-move"><button id="tl-down" title="下山 · S" aria-label="下山">${arrow(180)}</button><button id="tl-up" title="上山 · W" aria-label="上山">${arrow(0)}<span>上山</span></button></div>
  <div id="tl-fold"><div id="tl-info" role="status"></div><button id="tl-use" class="main"></button></div>
  <div id="tl-films"><button id="tl-view" title="机位 · C">换镜头</button><button id="tl-launch" title="登船 · E">登船</button><button id="tl-souvenir" title="保存无界面照片 · P">留影</button></div>
 </div>
 <section id="tl-riddle" hidden>
  <h2></h2><div id="tl-cut" role="img" aria-label="可拖动的灯芯拼图"></div>
  <div id="tl-help" class="help" role="status"></div>
  <div id="tl-arrows"><button id="tl-left" aria-label="向左转动灯芯">${arrow(-90)}</button><button class="main" id="tl-set">合灯</button><button id="tl-right" aria-label="向右转动灯芯">${arrow(90)}</button></div>
  <button id="tl-back">退回石阶</button>
 </section>
 <button id="tl-skip" hidden></button>`
 const cut=tag('cut'),riddle=tag('riddle'),overlay=tag('overlay'),stamp=tag('stamps')
 const text=(n,v)=>{let b=tag(n);if(b.textContent!==v)b.textContent=v}
 const hide=(n,b)=>{if(tag(n).hidden!==b)tag(n).hidden=b}
 let lastUse='',applied=-1,hold=null
 function hook(name,fun){
    const b=tag(name)
    b.onclick=()=>{b.blur();sound.enable();fun()}
 }
 for(const id of ['view','use','set','back','launch','souvenir','skip'])hook(id,()=>go(id))
 for(const i of [-1,1]){
  hook(i===1?'right':'left',()=>twist(i))
  const b=tag(i===1?'up':'down')
  b.onpointerdown=e=>{e.preventDefault();sound.enable();b.setPointerCapture(e.pointerId);travel(i,e.pointerId);b.classList.add('hot')}
  const drop=e=>{b.classList.remove('hot');travel(0,e.pointerId)}
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=drop
  b.onclick=e=>{b.blur();if(e.detail===0&&!e.pointerType)go(i>0?'next':'last')}
 }
 function reset(){
   hold=null
   for(const b of [tag('up'),tag('down')])b.classList.remove('hot')
 }
 function getAngle(e){let r=cut.getBoundingClientRect();return atan2(e.clientY-r.y-r.height*.5,e.clientX-r.x-r.width*.5)}
 cut.onpointerdown=e=>{
   if(hold||!e.isPrimary)return
   e.preventDefault();sound.enable();cut.setPointerCapture(e.pointerId)
   hold={pointer:e.pointerId,a:getAngle(e),t:0,n:0}
 }
 cut.onpointermove=e=>{
   if(hold?.pointer!==e.pointerId)return
   const a=getAngle(e)
   hold.t+=atan2(sin(a-hold.a),cos(a-hold.a));hold.a=a
   const ticks=round(hold.t*12/TAU)
   if(ticks!==hold.n){twist(ticks-hold.n);hold.n=ticks}
 }
 cut.onpointerup=cut.onpointercancel=cut.onlostpointercapture=e=>{if(hold?.pointer===e.pointerId)hold=null}
 const endTouches=e=>{if(!e.touches.length&&!pane.hidden){reset();travel(0,null)}}
 for(let n of ['touchcancel','touchend'])window.addEventListener(n,endTouches,{passive:true,capture:true})
 function clear(){pane.hidden=true;mount.classList.remove('trailMode');reset();applied=-1}
 function render(g){
   land.hidden=phase!=='roam'
   if(!g)return
   const puzzle=g.mode==='puzzle',can=g.near>=0,finish=g.mode==='ending',boat=['landing','board','depart','hop'].includes(g.mode),cutscene=g.mode==='release'
   pane.hidden=false;mount.classList.add('trailMode');pane.classList.toggle('puzzling',puzzle)
   hide('riddle',!puzzle);hide('overlay',puzzle||cutscene||boat);hide('stamps',finish||boat||cutscene);hide('move',finish);hide('finish',!finish)
   hide('skip',!boat&&!cutscene)
   if(boat||cutscene)text('skip',cutscene?'回望全岛　›':(g.mode==='board'||g.mode==='depart'?'驶入湖心　›':'上岛　›'))
   text('progress',g.lit+' / 3')
   for(let i=0;i<3;i++)stamp.children[i+1].className=i<g.lit?'lit':i===g.lit?'next':''
   if(puzzle){
     if(applied!==g.lit){
       applied=g.lit;cut.innerHTML=art.dial(applied);riddle.querySelector('h2').textContent='第'+'一二三'[applied]+'盏'+' · '+labels[applied]
     }
     tag('rotor').setAttribute('transform','rotate('+(g.spin*30).toFixed(2)+')')
     const solved=g.turn%12===0
     riddle.classList.toggle('aligned',solved)
     text('help',solved?'纹样已合　·　点亮石灯':g.msg&&g.until>clock?g.msg:innerWidth<690?'拖动灯芯，让菱形对准上方金标':'转动灯芯，将菱形对准上方金标')
     text('set',solved?'点亮':'合灯')
     return
   }
   if(boat||cutscene)return
   const here=g.top&&g.lit===3&&!g.won,home=g.s<.54,active=g.auto!==null
   hide('launch',!home);hide('souvenir',home);hide('view',finish)
   let info='',use=''
   if(finish){info='拖动环看　·　留住这一刻';use='回到月阁'}
   else if(here){info='三盏灯都亮了';use='放飞天灯'}
   else if(can){info='第'+'一二三'[g.lit]+'盏　·　'+labels[g.lit];use='查看灯芯'}
   else if(g.won){info=g.top?'轻点小猫，重看灯会':home?'登船游湖，或重新提灯':'长按向下，走回渡口';use=active?'停下':home?'再走一趟':'回到渡口'}
   else{info=innerWidth<690?'长按上山　·　拖动环顾':'W / S 上下山　A / D 横移　拖动环顾';use=active?'停下':g.lit===3?'走入月阁':'走到'+signs[g.lit]+'灯'}
   if(g.until>clock&&g.msg)info=g.msg
   text('info',info)
   if(lastUse!==use){
      lastUse=use;tag('use').innerHTML=use+'<small>空格</small>'
   }
   tag('up').classList.toggle('hot',g.speed>.01)
   tag('down').classList.toggle('hot',g.speed<-.01)
 }
 return {render,clear,reset}
}
