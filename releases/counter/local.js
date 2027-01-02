'use strict'
// Each edit is a synchronous operation on the last committed value inside one
// IndexedDB transaction. Notifications only invalidate the view, never commit it.
const Desk = (() => {
  const $ = id => document.getElementById(id)
  const escape = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
  const clock = m => String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
  const uid = () => Array.from(crypto.getRandomValues(new Uint32Array(4)),v=>v.toString(16).padStart(8,'0')).join('')
  let db, channel, paint, seed, latest, working=false, muted=true, audio, master, timer
  const sound=$('sound')
  function tap(kind=0){
    if(muted||!audio)return
    const t=audio.currentTime
    const buf=audio.createBuffer(1,Math.ceil(audio.sampleRate*.11),audio.sampleRate)
    const out=buf.getChannelData(0)
    let last=0
    for(let i=0;i<out.length;i++){
      const s=i/audio.sampleRate
      last=last*.57+(Math.random()-.5)*.43
      out[i]=last*.27*(Math.exp(-s*95)+(kind&&s>.044?.85*Math.exp((.044-s)*100):0))
    }
    const src=audio.createBufferSource()
    src.buffer=buf
    src.connect(master)
    src.start(t)
  }
  sound.onclick=async()=>{
    try{
      if(!audio){
        audio=new AudioContext()
        master=audio.createGain()
        master.connect(audio.destination)
      }
      muted=!muted
      master.gain.value=muted?0:1
      sound.textContent=muted?'音效关':'音效开'
      sound.setAttribute('aria-pressed',String(!muted))
      if(!muted){await audio.resume();tap()}
    }catch{sound.textContent='无音效';sound.disabled=true}
  }
  const warn = text => {throw new RangeError(text)}
  function flash(message){
    const box=$('toast')
    box.textContent=message
    box.hidden=false
    clearTimeout(timer)
    timer=setTimeout(()=>box.hidden=true,3200)
  }
  const panel=$('panel')
  const resize=()=>{
    const v=window.visualViewport
    panel.style.maxHeight=(v?v.height:innerHeight)-12+'px'
    panel.style.top=(v?.offsetTop||0)+6+'px'
    panel.style.bottom='auto'
    panel.style.marginTop=Math.max(0,((v?.height||innerHeight)-panel.offsetHeight-12)/2)+'px'
  }
  window.visualViewport?.addEventListener('resize',resize)
  window.visualViewport?.addEventListener('scroll',resize)
  panel.addEventListener('cancel',e=>{if(working)e.preventDefault()})
  function dialog(title,html,submit,label='确认',onOpen){
    if(panel.open)return
    panel.innerHTML='<form id="sheet"><div class="row"><h2>'+escape(title)+'</h2><button type="button" id="close" aria-label="关闭">×</button></div>'+html+
      '<footer><div id="error" role="alert"></div><button class="primary" id="apply">'+label+'</button></footer></form>'
    $('close').onclick=()=>{if(!working)panel.close()}
    $('sheet').onsubmit=e=>{e.preventDefault();if(!working)submit()}
    panel.showModal()
    onOpen?.()
    resize()
    tap()
  }
  function show(value,remote=false){
    if(!latest||value.rev>latest.rev){
      latest=value
      paint(value,remote)
    }
  }
  function transaction(edit){
    return new Promise((resolve,reject)=>{
      if(!db)return reject(Error())
      const t=db.transaction('pages',edit?'readwrite':'readonly')
      const store=t.objectStore('pages')
      const read=store.get(1)
      let value,reason
      read.onsuccess=()=>{
        try{
          value=read.result??seed()
          if(!Number.isSafeInteger(value.rev))throw Error()
          if(edit){
            edit(value)
            value.rev++
            store.put(value,1)
          }
        }catch(e){reason=e;t.abort()}
      }
      t.onabort=()=>reject(reason||t.error)
      t.oncomplete=()=>resolve(value)
    })
  }
  function failure(){
    $('sync').textContent='本机存储不可用'
    $('sync').classList.add('bad')
  }
  async function refresh(){
    try{show(await transaction(),true)}catch{failure()}
  }
  async function save(edit,ok,done){
    if(working)return
    working=true
    const confirm=panel.open?$('apply'):null
    if(confirm)confirm.disabled=true
    let next
    try{next=await transaction(edit)}
    catch(e){
      const text=e instanceof RangeError?e.message:'未保存。请检查本机存储权限和空间，再重试。'
      if(panel.open){$('error').textContent=text;resize()}
      else flash(text)
      if(e instanceof RangeError)await refresh()
      else failure()
      return false
    }finally{
      working=false
      if(confirm)confirm.disabled=false
    }
    panel.close()
    $('sync').classList.remove('bad')
    $('sync').textContent='已存本机'
    done?.(next)
    show(next)
    channel?.postMessage(next.rev)
    tap(1)
    if(ok)flash(ok)
    return true
  }
  async function open(name,initial,render){
    seed=initial
    paint=render
    const id='studies:'+name+':r2'
    try{
      if(!/^https?:$/.test(location.protocol))throw Error()
      const req=indexedDB.open(id,1)
      req.onupgradeneeded=()=>req.result.createObjectStore('pages')
      db=await new Promise((res,rej)=>{
        req.onerror=req.onblocked=()=>rej(Error())
        req.onsuccess=()=>res(req.result)
      })
      db.onversionchange=()=>{db.close();failure()}
      if(window.BroadcastChannel){
        channel=new BroadcastChannel(id)
        channel.onmessage=refresh
      }
      window.addEventListener('focus',refresh)
      window.addEventListener('pageshow',refresh)
      $('sync').textContent='仅存本机'
      show(await transaction())
    }catch{
      db=null
      show(initial())
      failure()
      $('notice').hidden=false
      $('notice').textContent='只读预览。请从本机 HTTP 展厅打开并允许浏览器存储，刷新后重试。'
    }
    document.body.dataset.ready='yes'
  }
  return {$,escape,uid,clock,open,save,dialog,flash,tap,warn,resize,get state(){return latest},get busy(){return working}}
})()
