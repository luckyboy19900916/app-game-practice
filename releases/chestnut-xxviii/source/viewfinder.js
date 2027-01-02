// The recorder consumes only this WebGL canvas. No screen, microphone or network access.
function hillsideCamera(){
 const views=['随心环岛','湖上望月','松间听风','白鹭栖石','栈桥灯影','花窗留影']
 let sceneNo=0,open=false,current=null
 const panel=document.createElement('section')
 panel.id='finder'
 panel.innerHTML=`<style>
 #finder{position:absolute;top:calc(var(--my) + 55px);right:var(--mx);display:flex;align-items:center;gap:8px;max-width:calc(100vw - 2*var(--mx));text-align:center;border-radius:23px;background:linear-gradient(120deg,#061e37e6,#12223dca);box-shadow:inset 0 0 0 1px #fff5d42d;backdrop-filter:blur(12px);padding:5px 8px;pointer-events:auto;font-size:13px}
 #finder div{display:flex;align-items:center;gap:4px}
 #finder button{min-width:30px;min-height:34px}
 #finder svg{width:16px;height:16px}
 #finder #take{border-radius:18px;background:#ffedc8;color:#4d2d14;text-shadow:none;padding:0 10px;gap:6px;font-size:13px}
 #finder #take:hover{background:#ffe2a3}
 #take b{height:8px;width:8px;border-radius:50%;background:#c34b37}
 #take.active b{border-radius:1px}
 #takeStatus{position:absolute;top:var(--my);left:var(--mx);display:flex;align-items:center;gap:8px;font:600 14px/1 Georgia;font-variant-numeric:tabular-nums;padding:9px 14px;background:#071b34ac;border-radius:30px;color:#fff1cb}
 #takeStatus b{background:#ed6832;width:9px;height:9px;border-radius:50%}
 @media(max-width:620px){#finder{font-size:12px;top:calc(var(--my) + 47px);gap:3px;padding:4px 6px}#finder #take{font-size:12px;padding:0 9px}#takeStatus{top:calc(var(--my) + 97px);left:auto;right:var(--mx)}}
 @media(max-width:365px){#moon-ui #mi-dock button{width:30px}#finder div{gap:0}#finder button{min-width:27px}}
 </style>
 <div id="sceneSelect"><button id="finderPrev" aria-label="上个机位"><svg viewBox="0 0 24 24"><path d="M15 4 7 12l8 8"/></svg></button>
 <span id="viewLabel">随心环岛</span>
 <button id="finderNext" aria-label="下个机位 · C"><svg viewBox="0 0 24 24"><path d="m9 4 8 8-8 8"/></svg></button></div>
 <button id="take" title="录制 10 秒纯画面，无声 · B"><b></b><span>录制 10 秒</span></button>
 <button id="finderClose" title="收起取景器 · K"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>`
 const clockText=document.createElement('div');clockText.id='takeStatus';clockText.innerHTML='<b></b><span></span>'
 panel.hidden=clockText.hidden=true
 ui.box.append(panel,clockText)
 const available=()=>phase==='island'||phase==='wish'||phase==='tea'&&tea.end
 function show(){
   const ok=available()
   $('mi-film').hidden=!ok
   panel.hidden=!ok||!open
   $('mi-film').classList.toggle('active',open||!!current)
   $('take').classList.toggle('active',!!current)
   clockText.hidden=!current||!ok
   if(current){
      const label=(max(0,10000-performance.now()+current.at)/1000).toFixed(1)+' s'
      clockText.lastChild.textContent=label
   }
   ui.box.dataset.scene=sceneNo
   ui.box.dataset.recording=!!current
 }
 function pick(step){
   if(!available())return
   sceneNo=(sceneNo+step+views.length)%views.length
   if(phase!=='island'&&sceneNo===4)sceneNo=(sceneNo+step+views.length)%views.length
   orbitTo=focal=tilt=0
   zoom=false;open=true
   $('viewLabel').textContent=views[sceneNo]
   sound.cue('tap')
 }
 function reset(){
    open=false;sceneNo=0;$('viewLabel').textContent=views[0]
 }
 function camera(def,middle,fov,aperture,fit){
   if(!sceneNo||!available())return [fov,aperture,fit]
   const t=clock*.19
   const drift=sin(t+.61)*.073,breath=.072*cos(1.181*t)
   switch(sceneNo){
    case 1:
      def.set(-6.788+drift,1.462+breath,17.43);middle.set(.121,2.783,.404);fov=31.58;fit=1.46;aperture=.47;break
    case 2:
      def.set(7.56,5.417+breath,10.114);middle.set(-.71,3.887,-.875);fov=26.3;fit=1.39;aperture=.64;break
    case 3:
      def.set(-4.77+drift,1.815+breath,7.416);middle.set(-3.332,1.335,2.501);fov=28.47;fit=.949;aperture=.98;break
    case 4:
      def.set(1.589+drift,1.36+breath,7.981);middle.set(2.221,.908,4.26);fov=24.31;fit=1.19;aperture=1.13;break
    case 5:
      def.set(2.615+drift,3.92+breath,5.7);middle.set(.478,3.457,-.658);fov=25.84;fit=1.238;aperture=.86;break
   }
   def.sub(middle).applyAxisAngle(east,clamp(tilt,-.18,.144)).applyAxisAngle(up,clamp(orbit,-.585,.585)+.016*cos(t*.89)).add(middle)
   return [fov-focal*6.8,aperture,fit]
 }
 function stop(){
    if(current&&current.media.state!=='inactive')current.media.stop()
 }
 function record(){
    if(current){stop();return}
    if(!available())return
    const type=window.MediaRecorder&&['video/mp4;codecs=avc1.420028','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(s=>MediaRecorder.isTypeSupported(s))
    if(!cv.captureStream||!type){say('这里不能录制，可以按 P 保存照片',3);return}
    let feed=null
    const dispose=()=>{if(feed)for(const tr of feed.getTracks())tr.stop()}
    try{
       feed=cv.captureStream(30)
       const media=new MediaRecorder(feed,{mimeType:type,videoBitsPerSecond:13000000})
       const pieces=[],attempt={media,at:performance.now(),ok:true}
       current=attempt
       $('take').lastElementChild.textContent='结束录制'
       media.ondataavailable=e=>{if(e.data&&e.data.size>0)pieces.push(e.data)}
       const finish=()=>{
          clearTimeout(attempt.timeout);dispose()
          if(attempt===current){current=null;$('take').lastElementChild.textContent='录制 10 秒'}
       }
       media.onerror=()=>{attempt.ok=false;finish();say('录制失败，仍可用 P 存图',3)}
       media.onstop=()=>{
          finish()
          if(!attempt.ok)return
          if(!pieces.length){say('本次录制太短，请再试一次');return}
          const movie=new Blob(pieces,{type})
          const a=document.createElement('a')
          a.download='栖月屿-'+views[sceneNo]+'-'+Date.now()+(type.includes('mp4')?'.mp4':'.webm')
          a.href=URL.createObjectURL(movie);a.click()
          setTimeout(()=>URL.revokeObjectURL(a.href),60000)
          say('已导出无界面动态风景',2.3)
       }
       media.start(500)
       attempt.timeout=setTimeout(()=>{if(current===attempt)stop()},10000)
    }catch{
       current=null;dispose();$('take').lastElementChild.textContent='录制 10 秒';say('录制未能开启，可按 P 存图',3)
    }
 }
 const hooks={finderPrev:()=>pick(-1),finderNext:()=>pick(1),finderClose:()=>{open=false},take:record}
 for(const [id,fn] of Object.entries(hooks))$(id).onclick=e=>{e.currentTarget.blur();sound.enable();fn()}
 return {show,camera,reset,pick,record,stop,toggle(){if(available())open=!open}}
}
