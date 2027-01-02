function islandInterface(){
 const box=document.createElement('div');box.id='moon-ui'
 const shape={
  ink:'M5 15 17 3q2-2 4 0t0 4L9 19H5ZM5 15l4 4m-4 0-2 2M3 4h5M5.5 1.5v5M17 16v6m-3-3h6',
  film:'M3 6h12v12H3ZM15 10l6-4v12l-6-4',
  rain:'M6 14a4 4 0 1 1 .9-7.88 5.5 5.5 0 0 1 10.56 1.45A3.28 3.28 0 1 1 18 14H6m2 3-1 2m6-2-1.8 4m6.8-4-1 2',
  sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4L19 5M17 12a5 5 0 1 0-10 0 5 5 0 0 0 10 0Z',
  moon:'M21 13.3a9 9 0 1 1-10.4-10 7.4 7.4 0 0 0 10.4 10Z',
  zoom:'M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5M8 12h8m-4-4v8',
  sound:'M3 9v6h4l5 4V5L7 9H3ZM16 8q4 4 0 8m3-11q6 7 0 14',
  silent:'M3 9v6h4l5 4V5L7 9H3Zm13 1 5 5m0-5-5 5',
  pic:'M2 7h5l2-3h6l2 3h5v13H2ZM16 13a4 4 0 1 0-8 0 4 4 0 0 0 8 0',
  hide:'M2 12Q12-4 22 12 12 28 2 12Zm14 0a4 4 0 1 0-8 0 4 4 0 0 0 8 0M4 21 20 3',
  reset:'M3 4v6h6M4 10a8.5 8.5 0 1 1 2 8',
  arrow:'M3 12h17m-6-6 6 6-6 6',
  lotus:'M12 21Q3 20 2 10q9 0 10 11Zm0 0q9-1 10-11-9 0-10 11ZM7 11q0-4 5-9 5 5 5 9',
  home:'M2 11 12 3l10 8m-17-2v12h5v-7h4v7h5V9'
 }
 const svg=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+shape[k]+'"></path></svg>'
 const btn=(id,icon,tip)=>'<button type="button" id="mi-'+id+'" title="'+tip+'" aria-label="'+tip+'">'+svg(icon)+'</button>'
 box.innerHTML=`<style>
 #moon-ui{position:fixed;inset:0;pointer-events:none;color:#fff8e7;--glass:#081d34a6;--g:#ffdf9e;text-shadow:0 2px 7px #052446a3;letter-spacing:1px;--mx:clamp(15px,3vw,47px);--my:clamp(17px,4vh,43px)}
 #moon-ui button{font:inherit;color:inherit;border-radius:99px;cursor:pointer;padding:0;background:none;flex:none;touch-action:manipulation;text-shadow:inherit;letter-spacing:inherit;pointer-events:auto}
 #moon-ui button:hover{color:var(--g);background:#fff5da1c}
 #moon-ui svg{width:18px;height:18px;stroke-width:1.58}
 #mi-dock,#mi-north,#mi-count,#mi-caption,#mi-tooltip{display:flex;align-items:center;gap:7px}
 #mi-north{position:absolute;right:var(--mx);top:var(--my);gap:12px}
 #mi-dock,#mi-count,#mi-caption,#mi-tooltip,#mi-return{background:var(--glass);border-radius:32px;box-shadow:0 5px 23px #061b2d1e,inset 0 0 0 1px #fbf6eb23;backdrop-filter:blur(12px)}
 #mi-dock{gap:0;padding:3px}
 #mi-dock button{height:37px;width:39px}
 #mi-dock button.active{color:var(--g);background:#fff1ca1f}
 #mi-name{position:absolute;bottom:var(--my);left:var(--mx);display:flex;flex-direction:column;align-items:flex-start;gap:11px;filter:drop-shadow(1px 2px 8px #03162c44)}
 #mi-name h1{font:500 clamp(30px,3.5vw,55px)/1.3 'STKaiti','KaiTi','Songti SC','SimSun',serif;margin:0;letter-spacing:.14em;display:flex;align-items:center;gap:.12em}
 #mi-name h1 span{font:13px/1.2 'STKaiti','KaiTi',serif;letter-spacing:1px;writing-mode:vertical-rl;padding:5px 3px;background:#ae4232;border-radius:3px;box-shadow:inset 0 0 0 1px #ffdca090}
 #mi-name small{font-size:13px;letter-spacing:.21em}
 #moon-ui #mi-play{background:#fff3d5;color:#633415;padding:0 18px;height:41px;gap:15px;font-weight:600;text-shadow:none;letter-spacing:2px;box-shadow:0 3px 14px #13253a42}
 #moon-ui #mi-play:hover{background:#ffdb91}
 #moon-ui #mi-open{height:36px;font-size:13px;letter-spacing:.08em;color:#fff4df;padding:0 3px}
 #mi-open svg{width:15px;height:15px}
 #mi-return{position:absolute;right:var(--mx);bottom:var(--my);display:flex;align-items:center;padding:2px 13px}
 #mi-count{position:absolute;left:var(--mx);top:var(--my);height:43px;padding:0 15px;gap:9px;font-size:13px}
 #mi-count svg{color:#ffedd5ab}
 #mi-count svg.lit{color:#ffce70;fill:#f8a53b;filter:drop-shadow(0 0 5px #ff9141)}
 #mi-count b{font:600 15px/1 Georgia;color:#ffdfa2;padding-left:12px;border-left:1px solid #fff5}
 #mi-count em{font-style:normal;opacity:.85;padding-left:5px}
 #mi-caption,#mi-tooltip{position:absolute;left:50%;transform:translateX(-50%);max-width:96%;text-align:center;justify-content:center;line-height:1.6;white-space:nowrap}
 #mi-caption{bottom:var(--my);padding:9px 20px;flex-direction:column;font-size:14px}
 #mi-tooltip{bottom:calc(var(--my) + 72px);padding:5px 16px;color:#ffdf9e;font-weight:600;font-size:15px}
 #mi-bar{height:8px;width:min(306px,66vw);background:#fff5d632;position:relative;border-radius:9px;margin:2px}
 #mi-zone{position:absolute;top:0;height:100%;background:linear-gradient(90deg,#ffad41,#ffe39a 49%,#ffb43a);border-radius:9px}
 #mi-dot{position:absolute;height:18px;width:5px;background:white;box-shadow:0 0 10px #ffd776;top:-5px;border-radius:7px}
 #mi-caption.ready{color:#ffdfa2}
 #mi-alt{font-size:12px;opacity:.86}
 #moon-ui.off>*:not(style){display:none!important}
 #moon-ui #mi-back{position:absolute;right:13px;bottom:13px;display:none!important}
 #moon-ui.off #mi-back{display:flex!important;opacity:.2;width:36px;height:36px}
 #moon-ui.off #mi-back:hover{opacity:1}
 @media (max-width:740px),(max-height:500px){
 #mi-dock button{width:33px;height:33px}#mi-count{padding:0 10px;gap:5px;height:39px}#mi-count b{padding-left:8px}
 #mi-caption{font-size:12px;white-space:normal;letter-spacing:0;padding:8px 13px;width:max-content}#mi-name small{font-size:12px;letter-spacing:.12em}#mi-alt{display:none}
 }
 @media (max-width:555px){#mi-name{bottom:8vh}#mi-return{bottom:calc(8vh + 2px)}#mi-count em{display:none}#mi-caption{bottom:7vh}#mi-tooltip{bottom:calc(7vh + 70px)}
 #mi-count{top:calc(var(--my) + 52px);margin-left:auto;left:auto;right:var(--mx);height:32px;background:#0f1c30aa}#mi-name h1{font-size:33px}#mi-tooltip{top:calc(var(--my) + 108px);bottom:auto;font-size:13px}
 #moon-ui #mi-open{font-size:12px}#moon-ui #mi-play{font-size:13px;padding:0 13px;gap:7px}
 }
 @media (max-height:430px){#mi-name small,#mi-alt{display:none}#mi-name h1{font-size:26px}#moon-ui #mi-play{height:35px}}
 </style>
 <div id="mi-north"><div id="mi-dock">${btn('home','home','回到小岛 · Esc')}${btn('reset','reset','重新挑战 · R')}${btn('time','sun','切换昼夜 · T')}${btn('shower','rain','听雨 · L')}${btn('zoom','zoom','茶寮近景 · Z')}${btn('mute','sound','声音开关 · M')}${btn('photo','pic','保存无界面照片 · P')}${btn('ink','ink','画萤火星图 · G')}${btn('film','film','动态风景 · K')}${btn('hide','hide','隐藏界面 · V')}</div></div>
 <div id="mi-name"><h1>栖月屿<span>山居</span></h1><small id="mi-altText">拖动环岛　滚轮调远近</small><div id="mi-pair"><button id="mi-tea" title="引萤，斟茶 · F"><svg viewBox="0 0 24 24"><path d="M3 9h15v4a7 7 0 0 1-7 7h-1a7 7 0 0 1-7-7ZM18 10c6-3 6 6 0 5M3 22h15M7 2q-2 2 0 3l1 1M12 1q-2 2 0 3l1 2"/></svg>萤火茶会</button><button id="mi-play" title="锦鲤越水 · Enter">鲤跃莲灯 ${svg('arrow')}</button></div></div>
 <div id="mi-return"><button id="mi-open" title="回到窗边小屋 · J 寻铃">${svg('home')} 栗子的小屋</button></div>
 <div id="mi-count" hidden>${svg('lotus').repeat(3)}<b>000</b><em></em></div>
 <div id="mi-caption" hidden><span id="mi-advice"></span><div id="mi-bar" hidden><i id="mi-zone"></i><div id="mi-dot"></div></div></div>
 <div id="mi-tooltip" hidden role="status"></div>
 ${btn('back','hide','显示界面 · V')}`
 document.body.appendChild(box)
 const el=id=>$('mi-'+id)
 const write=(id,text)=>{if(el(id).textContent!==text)el(id).textContent=text}
 const taps=['home','reset','time','shower','zoom','mute','photo','ink','film','hide','play','tea','open','back']
 if(matchMedia('(pointer:coarse)').matches)write('altText','左右滑动环顾小岛')
 function bind(cb){
  for(const id of taps)el(id).onclick=e=>{e.currentTarget.blur();cb(id)}
 }
 function view({phase,lit,score,best,tip,ready,charging,power,low,advice,zoom,day,muted,hidden}){
  let intro=phase==='island',game=phase==='play',won=phase==='wish',show=phase==='flight'
  box.classList.toggle('off',hidden)
  for(let id of ['name','return'])el(id).hidden=!intro&&!won
  el('count').hidden=intro||show||phase==='tea'||phase==='ferry'||phase==='roam'
  el('caption').hidden=!game;el('bar').hidden=!charging
  el('caption').classList.toggle('ready',ready)
  el('tooltip').hidden=!tip;write('tooltip',tip||'')
  el('play').firstChild.nodeValue=won?'再跃一次 ':'鲤跃莲灯 '
  if(won)write('altText','三灯齐明　点水放灯')
  if(intro)write('altText',matchMedia('(pointer:coarse)').matches?'左右滑动环顾小岛':'拖动环岛　滚轮调远近')
  el('zoom').hidden=phase==='ferry'||phase==='roam'||game||show||(phase==='tea'&&!tea.end);el('zoom').classList.toggle('active',zoom)
  el('reset').hidden=intro||won;el('home').hidden=intro
  el('time').querySelector('path').setAttribute('d',shape[day?'moon':'sun'])
  el('mute').querySelector('path').setAttribute('d',shape[muted?'silent':'sound'])
  for(let [i,v] of el('count').querySelectorAll('svg').entries())v.classList.toggle('lit',i<lit)
  el('count').querySelector('b').textContent=String(score).padStart(3,'0')
  el('count').querySelector('em').textContent=best?'最佳 '+best:'莲灯'
  write('advice',advice)
  if(charging){
    el('zone').style.left=(low*100)+'%';el('zone').style.width=((.87-low)*100)+'%'
    el('dot').style.left='calc('+power*100+'% - 2px)'
  }
 }
 return {view,box,bind}
}
