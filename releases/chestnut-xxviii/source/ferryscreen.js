function ferryPanel(command){
 const uiRoot=ui.box,by=n=>$('vf-'+n)
 const crest='<svg viewBox="0 0 32 32"><path d="M2 17q14 5 28-2l-5 7H7Zm5 0Q10 1 22 8l4 8M11 16q.1-7 4-9m6 9q0-6-3-9M4 26q2-1 4 0t5 0t5 0t5 0t5 0"/></svg>'
 const create=(id,txt)=>{let b=document.createElement('button');b.type='button';b.id=id;b.innerHTML=txt;return b}
 const start=create('mi-boat',crest+'湖心引航')
 start.title='登上乌篷船 · N';$('mi-pair').prepend(start)
 const pane=document.createElement('div')
 pane.id='voyage';pane.hidden=true
 pane.innerHTML=`<style>
 #moon-ui #mi-boat{padding:0 18px 0 14px;height:44px;text-shadow:none;letter-spacing:.13em;background:#ffebbd;box-shadow:0 3px 16px #061b3644;color:#49281f;font-weight:700;gap:9px}
 #moon-ui #mi-boat svg,#voyage #vf-flag svg{height:25px;width:25px;stroke-width:1.59}
 #moon-ui #mi-boat:hover{background:#ffda8b;transform:translateY(-2px)}
 #moon-ui #mi-tea,#moon-ui #mi-play{background:#091f35bd;color:#faeccc;border:1px solid #fff2ca4a;box-shadow:none;font-size:14px;height:38px;padding:0 15px;letter-spacing:.09em;font-weight:500;gap:9px}
 #moon-ui #mi-tea:hover,#moon-ui #mi-play:hover{background:#203e58}
 #moon-ui #mi-name{gap:9px}
 #moon-ui #mi-pair{gap:9px}
 #moon-ui #mi-name h1{font-size:clamp(34px,3.42vw,60px);letter-spacing:.17em}
 #moon-ui #mi-name h1 span{letter-spacing:.13em;background:#9d3523}
 #voyage{position:absolute;inset:0;--ink:#fff6dc;--gold:#ffdf9e;--reed:#6cf8eb;--navy:#061b30cc;--rim:#ffecbe43;--pad:clamp(12px,2.9vw,48px);--low:clamp(14px,4vh,42px);font-size:14px;color:var(--ink);font-variant-numeric:tabular-nums}
 #voyage button{font-weight:600;cursor:pointer;touch-action:none;gap:9px;border:1px solid var(--rim);height:42px;background:var(--navy);color:#fff4d5;padding:0 15px;font-size:14px;box-shadow:0 4px 19px #02162d2a}
 #voyage button:hover,#voyage button.down{border-color:#ffe6ac;background:#164158e6}
 #voyage button:active{transform:scale(.95)}
 #voyage button.main,#voyage button.gold{background:#ffe5ad;color:#442717;text-shadow:none;border-color:#fff2c5;box-shadow:0 3px 16px #ffbe512b;letter-spacing:.16em}
 #voyage button.gold{box-shadow:0 0 0 5px #ffdd7940,0 0 24px #ffaf2a70;animation:heartbeat .56s ease-in-out alternate infinite}
 @keyframes heartbeat{from{background:#ffca76}to{background:#fff3c6}}
 #vf-flag,#vf-marks,#vf-info,#vf-ledger,#vf-cue,#vf-toast,#vf-bar,#vf-buttons,#vf-arrows,#vf-lower{display:flex;align-items:center}
 #vf-flag{position:absolute;left:var(--pad);top:var(--low);gap:13px;padding:10px 18px;background:linear-gradient(120deg,#061b30db,#091e32ab);border:1px solid var(--rim);border-radius:27px;backdrop-filter:blur(11px);height:51px}
 #vf-flag strong{font-size:16px;font-weight:600;letter-spacing:.17em}
 #vf-flag svg{color:var(--gold)}
 #vf-flag time{font:italic 18px/1.5 Georgia;color:var(--gold);letter-spacing:.08em;padding-left:11px;border-left:1px solid var(--rim)}
 #vf-marks{position:absolute;top:calc(var(--low) + 64px);left:calc(var(--pad) + 11px);gap:9px;font-weight:600;filter:drop-shadow(0 1px 5px #04182e)}
 #vf-marks i{width:11px;height:11px;background:#102a3d99;border:1.5px solid #ffecc3a4;transform:rotate(45deg);border-radius:3px}
 #vf-marks i:nth-child(2n){margin-right:6px}
 #vf-marks i.miss{border-color:#ffab91;background:#963a29}
 #vf-marks i.hit{border-color:#fff1b0;background:#ffb948;box-shadow:0 0 10px #ff922c}
 #vf-marks i.now{background:#a9fff9;border-color:#c9fff9;box-shadow:0 0 11px #46e3ff}
 #vf-marks strong{font:600 17px Georgia;color:#ffe39a}
 #vf-lower{position:absolute;bottom:var(--low);left:var(--pad);right:var(--pad);justify-content:space-between;align-items:flex-end;gap:16px}
 #vf-arrows,#vf-buttons{gap:9px}
 #vf-arrows button{width:48px;height:48px;padding:0}
 #vf-arrows button svg{height:24px;width:24px}
 #vf-arrows #vf-slow{font-size:12px}
 #vf-info{flex-direction:column;gap:8px;position:absolute;bottom:0;left:50%;transform:translateX(-50%);white-space:nowrap;font-size:13px}
 #vf-run{font-size:12px;letter-spacing:.09em;padding:2px 7px;color:#fff6dc;text-shadow:1px 1px 6px #03182c,0 0 3px #03182c}
 #vf-cue{color:white;min-width:255px;justify-content:center;gap:13px;background:var(--navy);padding:10px 19px;border:1px solid var(--rim);border-radius:30px;font-size:14px}
 #vf-cue em{font-style:normal;color:var(--gold);font-weight:600}
 #vf-cue.can{background:#ffdda0;color:#492610;text-shadow:none;box-shadow:0 0 16px #ef9e3738}#vf-cue.can em{color:#7a3e0a}
 #vf-ruler{position:relative;height:4px;width:77px;background:#fff3db4d;border-radius:4px}
 #vf-ruler i,#vf-ruler b{position:absolute;top:50%;transform:translate(-50%,-50%);border-radius:3px}
 #vf-ruler i{width:32%;height:8px;background:#63cabc}
 #vf-ruler b{height:14px;width:4px;background:#fff4d2;box-shadow:0 0 5px #1424377d}
 #vf-cue.can #vf-ruler i{background:#b67124}#vf-cue.can #vf-ruler{background:#4a381646}
 #vf-toast{position:absolute;top:21%;left:50%;transform:translateX(-50%);padding:7px 16px;background:#0b2237c4;color:#ffdf9d;border-radius:30px;text-shadow:0 1px 3px #061b2e;letter-spacing:.095em;font-size:14px;white-space:nowrap}
 #vf-compass{position:absolute;right:var(--pad);bottom:calc(var(--low) + 73px);height:107px;width:107px;opacity:.96;filter:drop-shadow(0 3px 11px #07101f33)}
 #vf-ledger{position:absolute;left:var(--pad);bottom:calc(var(--low) + 8px);padding:20px 25px 21px;align-items:flex-start;flex-direction:column;gap:8px;background:linear-gradient(114deg,#061a2ede,#0a273bc9);border-radius:6px 24px 6px 24px;box-shadow:0 7px 39px #020d1c3d;backdrop-filter:blur(12px);border:1px solid #f3e2bf45}
 #vf-ledger h2{font:500 clamp(28px,2.72vw,41px)/1.28 'STKaiti','KaiTi','SimSun',serif;letter-spacing:.136em;margin:0}
 #vf-ledger small{font-size:11px;letter-spacing:.23em;color:#ffdf9e}
 #vf-ledger p{font-size:14px;line-height:1.81;letter-spacing:.061em;white-space:pre-line;margin:0 0 .46em;color:#fff0cf}
 #vf-bar{gap:11px}
 #vf-bar button{height:40px}
 #vf-line{position:absolute;left:0;bottom:0;height:3px;background:#ffda82;box-shadow:0 0 11px #e8833a}
 @media(max-width:920px){#vf-run{display:none}#vf-info{bottom:56px}#vf-cue{font-size:13px}#vf-compass{width:90px;height:90px}#vf-flag{font-size:13px;gap:7px;padding:7px 12px;height:44px}#vf-flag strong{font-size:14px}#vf-marks{top:calc(var(--low) + 53px)}}
 @media(max-width:740px),(max-height:490px){
 #moon-ui #mi-pair{display:flex;gap:6px;flex-flow:row wrap;align-items:center;padding:0;width:auto}
 #moon-ui #mi-boat{height:38px;padding:0 13px;gap:8px;font-size:14px}
 #moon-ui #mi-tea,#moon-ui #mi-play{height:34px;font-size:12px;padding:0 10px;gap:6px}
 #moon-ui #mi-name h1{font-size:30px}#moon-ui #mi-name{bottom:var(--my);gap:5px}
 #moon-ui #mi-open{height:33px;font-size:12px}
 #vf-ledger{padding:15px 19px;gap:5px}#vf-ledger h2{font-size:25px}#vf-ledger p{font-size:12px}
 #vf-buttons button{height:41px;padding:0 12px;font-size:13px}
 #vf-arrows{gap:6px}#vf-arrows button{height:44px;width:44px}
 #vf-compass{width:70px;height:70px;bottom:calc(var(--low) + 59px)}#vf-toast{font-size:12px}
 }
 @media(max-width:580px){
 #moon-ui #mi-name{bottom:calc(var(--my) + 5px);gap:8px;right:var(--mx)}
 #moon-ui #mi-return{bottom:calc(var(--my) + 58px);right:var(--mx)}
 #moon-ui #mi-pair{gap:7px;width:100%;flex-wrap:nowrap;justify-content:space-between}
 #moon-ui #mi-pair svg{display:none}#moon-ui #mi-boat{padding:0 11px}#moon-ui #mi-tea,#moon-ui #mi-play{padding:0 9px;letter-spacing:0;font-size:13px}
 #vf-flag{height:34px;padding:3px 11px;top:calc(var(--low) + 44px);gap:7px}
 #voyage #vf-flag svg{width:19px;height:19px}#vf-flag time{font-size:15px}
 #vf-marks{top:calc(var(--low) + 88px);gap:7px;left:calc(var(--pad) + 6px)}
 #vf-toast{top:25%;letter-spacing:.02em}
 #vf-ledger{left:50%;transform:translateX(-50%);min-width:270px;bottom:var(--low);gap:4px}
 #vf-ledger p{font-size:13px;margin-bottom:.28em}
 #vf-compass{top:calc(var(--low) + 48px);right:var(--pad)}
 #vf-cue{font-size:13px;gap:8px;min-width:220px;padding:9px 12px}
 #vf-slow{display:none!important}#vf-buttons{gap:6px}
 #vf-buttons button{padding:0 9px;letter-spacing:.02em;font-size:12px}
 #vf-buttons #vf-pull{min-width:68px}
 #vf-bar{white-space:nowrap}#vf-bar button{height:37px;font-size:13px;padding:0 12px}
 }
 @media(max-height:450px){#vf-toast{top:28%}#vf-compass{display:none}#vf-run{display:none}#vf-info{bottom:46px}#vf-cue{font-size:12px;padding:6px 10px}
 #vf-ledger{padding:10px 14px 13px;bottom:12px;gap:2px}#vf-ledger p{font-size:12px;line-height:1.53;margin-bottom:.12em}#vf-ledger h2{font-size:23px}#vf-bar button{height:35px}
 #vf-flag{height:36px}#vf-marks{top:calc(var(--low) + 43px)}
 }
 </style>
 <div id="vf-flag">${crest}<strong id="vf-site">松亭埠</strong><time id="vf-time">00.00</time></div>
 <div id="vf-marks">${'<i></i>'.repeat(8)}<strong>0</strong></div>
 <canvas id="vf-compass" width="228" height="228" aria-label="绕岛航线"></canvas>
 <div id="vf-lower">
  <div id="vf-arrows"><button id="vf-left" aria-label="向左划 · A"><svg viewBox="0 0 24 24"><path d="M15 5 8 12l7 7"/></svg></button><button id="vf-right" aria-label="向右划 · D"><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></button><button id="vf-slow" title="按住减速 · S">慢行</button></div>
  <div id="vf-info"><div id="vf-cue"><span id="vf-way"></span><div id="vf-ruler"><i></i><b></b></div><em id="vf-when"></em></div><div id="vf-run"></div></div>
  <div id="vf-buttons"><button id="vf-view" title="换镜头 · C">换景</button><button id="vf-rest" title="暂停 · Q">暂停</button><button id="vf-pull" title="空格收灯">收灯</button></div>
 </div>
 <div id="vf-toast" role="status"></div>
 <section id="vf-ledger"><small id="vf-title">栖月屿　／　灯船夜渡</small><h2>湖心引航</h2><p></p>
 <div id="vf-bar"><button id="vf-start" class="main">空格出发</button><button id="vf-home">回到小岛</button></div>
 </section><div id="vf-line"></div>`
 uiRoot.appendChild(pane)
 const marks=[...by('marks').querySelectorAll('i')],nav=by('compass').getContext('2d')
 const key='ferryStep sailS sailX sailV drift gateX gateD delta inReach sailScore caught paired streak flawless sailed shipView collected ferryBest stamp bearing shipRadius'.split(' ')
 const set=(el,v)=>{if(el.textContent!==v)el.textContent=v}
 let lastSlot='',prev=''
 function clear(){
   pane.hidden=true
   for(let k of key)delete uiRoot.dataset[k]
   for(let id of ['left','right','slow'])by(id).classList.remove('down')
   lastSlot=''
 }
 function chart(g,course){
    nav.clearRect(0,0,228,228);nav.save();nav.translate(114,114)
    const orb=(x,y,r,c)=>{nav.beginPath();nav.arc(x,y,r,0,TAU);nav.fillStyle=c;nav.fill()}
    orb(0,0,110,'#061f32c4')
    const outline=(r,c,w)=>{nav.beginPath();nav.arc(0,0,r,0,TAU);nav.strokeStyle=c;nav.lineWidth=w;nav.stroke()}
    outline(108,'#e2c17d',2);outline(82,'#78979b',2)
    const line=(p,c,w)=>{nav.beginPath();p.forEach(([x,y],i)=>i?nav.lineTo(x,y):nav.moveTo(x,y));nav.strokeStyle=c;nav.lineWidth=w;nav.stroke()}
    const point=(s,x)=>{let p=course.place(s,x);return [p.x*6.84,p.z*6.84]}
    nav.rotate(course.angle(g.s)-PI/2)
    let base=Array.from({length:80},(_,i)=>{let a=i*TAU/79;return [46*sin(a)*(1+.121*sin(5*a)),31*cos(a)*(1+.14*sin(7*a))]})
    line(base,'#5c907a',3);nav.fillStyle='#427462';nav.fill()
    line(Array.from({length:68},(_,i)=>point(i*course.length/67,0)),'#bececa75',2)
    for(let i=0;i<8;i++){
      const [x,y]=point(course.stations[i],course.offsets[i])
      orb(x,y,i===g.n?8:5,g.marks[i]>0?'#ffb849':i===g.n?'#76faf4':g.marks[i]<0?'#fb7861':'#fff3caab')
    }
    let [x,y]=point(g.s,g.lane)
    nav.translate(x,y);nav.rotate(PI/2-course.angle(g.s))
    line([[0,-13],[9,11],[0,7],[-9,11],[0,-13]],'#461911',3)
    nav.fillStyle='#fff6d5';nav.fill();nav.restore()
    nav.save();nav.translate(114,114)
    line([[-20,-4],[-10,-7],[0,-14],[10,-7],[20,-4],[6,-4],[6,12],[-6,12],[-6,-4],[-20,-4]],'#ffda8a',3)
    nav.restore()
 }
 function action(v){pane.hidden=!v}
 function render(g,c,tip,best){
   if(!g)return
   const slot=g.finish?'home':g.ready?'ready':g.paused?'pause':'sail',sailing=slot==='sail'
   $('rd-roam').hidden=g.paused
   if(lastSlot!==slot){
     lastSlot=slot
     by('ledger').hidden=sailing
     by('flag').hidden=by('marks').hidden=by('compass').hidden=by('lower').hidden=by('line').hidden=!sailing
     if(!sailing){
      const time=g.elapsed.toFixed(2),phone=innerWidth<580||matchMedia('(pointer:coarse)').matches
      const head=g.ready?'湖心引航':g.finish?(g.count===8?'八灯同归':g.count?'花灯归岸':'空舟归来'):'停舟观景'
      const tap=phone?'长按左右调整航线\n灯圈亮金时点「收灯」':'A / D 控制左右　W 加速　S 慢行\n驶入灯门，亮金时按空格收灯'
      set(by('title'),g.ready?'栖月屿　／　环岛八盏灯':g.finish?(g.record?'栖月屿　／　新纪录':'栖月屿　／　抵达松亭埠'):'栖月屿　／　暂停中')
      set(by('ledger').querySelector('h2'),head)
      const last=best.time?'\n最佳　'+best.score+' 分　'+best.time.toFixed(2)+' 秒':''
      set(by('ledger').querySelector('p'),g.ready?tap+last:g.finish?'收灯 '+g.count+' / 8　正中 '+g.perfect+'　双灯 '+g.pair+' 对\n'+g.score+' 分　'+time+' 秒'+last:'拖动环看　P 拍照　T 切换昼夜\n'+g.score+' 分　'+time+' 秒')
      set(by('start'),g.ready?(phone?'开船':'空格出发'):g.finish?'再航一次':'继续航行')
     }
   }
   if(sailing){
     let slot=min(7,g.n)
     set(by('site'),g.n===8?'松亭埠':c.district[slot])
     set(by('time'),g.elapsed.toFixed(2))
     for(let i=0;i<8;i++)marks[i].className=g.marks[i]<0?'miss':g.marks[i]>0?'hit':g.n===i?'now':''
     set(by('marks').querySelector('strong'),String(g.score))
     const close=g.n<8&&g.dz<=1.08
     set(by('way'),g.n===8?'沿水路回家':g.can?'灯心亮了':abs(g.dx)<.35?'保持方向':g.dx>0?'向右 ›':'‹ 向左')
     by('cue').classList.toggle('can',g.can);by('pull').classList.toggle('gold',g.can)
     set(by('when'),g.n===8?max(0,c.length-g.s).toFixed(1)+' 米':g.can?(innerWidth<580?'点收灯':'空格收灯'):close?'靠近灯心':g.dz.toFixed(1)+' 米')
     set(by('run'),'A / D 掌舵　W / S 快慢　·　'+g.count+' / 8 盏　'+g.speed.toFixed(1)+' m/s')
     by('ruler').hidden=g.n===8
     by('ruler').firstElementChild.style.left=(50+g.ax*18)+'%'
     by('ruler').lastElementChild.style.left=(50+g.lane*18)+'%'
     by('line').style.width=(100*g.s/c.length)+'%';chart(g,c)
   }
   by('toast').hidden=!tip||!sailing;set(by('toast'),tip)
   let values=[slot,g.s,g.lane,g.speed,g.vx,g.ax,g.dz,g.dx,Number(g.can),g.score,g.count,g.pair,g.combo,g.perfect,g.elapsed,g.view,g.n,best.score,JSON.stringify(g.events),g.head,hypot(g.at.x,g.at.z)]
   key.forEach((k,j)=>{const v=String(typeof values[j]==='number'?round(values[j]*10000)/10000:values[j]);if(uiRoot.dataset[k]!==v)uiRoot.dataset[k]=v})
 }
 function hook(n,cmd){
   let el=by(n)
   el.onclick=e=>{el.blur();command(cmd)}
 }
 for(const id of ['left','right','slow']){
    const b=by(id)
    b.onpointerdown=e=>{e.preventDefault();if(id!=='slow')by(id==='left'?'right':'left').classList.remove('down');b.setPointerCapture(e.pointerId);b.classList.add('down');command(id,e.pointerId)}
    const lift=e=>{b.classList.remove('down');command('up',e.pointerId)}
    b.onlostpointercapture=b.onpointerup=b.onpointercancel=lift
 }
 const clearTouches=()=>{for(let q of ['left','right','slow'])by(q).classList.remove('down');command('rest')}
 // Some touch drivers end a whole gesture without a final pointer-up for
 // every finger. Reconcile all controls as the last contact leaves.
 for(let type of ['touchcancel','touchend'])window.addEventListener(type,e=>{
    if(!e.touches.length&&!pane.hidden)clearTouches()
 },{capture:true,passive:true})
 window.addEventListener('pointerup',ev=>{if(!pane.hidden)command('up',ev.pointerId)},true)
 window.addEventListener('pointercancel',ev=>{if(!pane.hidden)command('up',ev.pointerId)},true)
 const pull=by('pull')
 pull.onpointerdown=e=>{e.preventDefault();command('sail')}
 pull.onclick=e=>{if(!e.detail&&!e.pointerType)command('sail');pull.blur()}
 hook('view','view');hook('rest','pause');hook('start','sail');hook('home','home')
 start.onclick=()=>{start.blur();command('start')}
 return {clear,action,render}
}
