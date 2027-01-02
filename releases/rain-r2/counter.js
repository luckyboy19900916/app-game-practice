// A press belongs to the request visible when it began. A correct choice
// closes that request synchronously, even if the scene has not ticked yet.
export function counter({tray, cards, foods, receipt, onError, onRight, onRetry}) {
  const presses=new Map();
  let request=null, serial=0, mistakes=0, sent=0, accepted=0, retry=0;
  function close(){
    request=null;
    presses.clear();
    retry=0;
    tray.classList.remove('on');
    for (const b of Object.values(cards)){
      b.disabled=true;
      b.classList.remove('hint','miss','match');
    }
  }
  function reset(){
    close();
    mistakes=sent=accepted=0;
    receipt.hidden=false;
    receipt.replaceChildren();
    for(let i=0;i<4;i++){
      const stamp=document.createElement('span');
      stamp.textContent='✧';
      receipt.append(stamp);
    }
    caption();
  }
  function caption(){
    receipt.dataset.sent=sent;
    receipt.setAttribute('aria-label','已送达 '+sent+' 份，共 4 份');
  }
  function open(key,who){
    close();
    request={key,who,serial:++serial};
    for(const b of Object.values(cards))b.disabled=false;
    tray.classList.add('on');
  }
  function choose(k,ticket=request){
    if(!ticket||ticket!==request||!Object.hasOwn(cards,k))return false;
    if(k!==request.key){
      if(retry>0&&cards[k].classList.contains('miss'))return false;
      for(const b of Object.values(cards))b.classList.remove('miss');
      mistakes++;
      cards[k].classList.add('miss');
      retry=.85;
      onError(k,request);
      return false;
    }
    request=null;
    retry=0;
    presses.clear();
    for(const b of Object.values(cards)){
      b.disabled=true;
      b.classList.remove('miss','hint');
    }
    cards[k].classList.add('match');
    accepted++;
    onRight(k);
    return true;
  }
  function tick(dt){
    if(retry>0 && (retry-=dt)<=0 && request){
      for(const b of Object.values(cards))b.classList.remove('miss');
      onRetry(request);
    }
  }
  function delivered(k){
    if(sent>=accepted)return;
    const stamp=receipt.children[sent++];
    stamp.className='done';
    stamp.textContent='★';
    stamp.title=foods[k].name;
    caption();
  }
  for(const [k,b] of Object.entries(cards)){
    b.disabled=true;
    b.addEventListener('pointerdown',e=>{
      if(request&&e.isPrimary&&e.button===0)presses.set(e.pointerId,{b,request});
    });
    b.addEventListener('pointerup',e=>{
      const start=presses.get(e.pointerId);
      presses.delete(e.pointerId);
      if(start?.b===b&&b.contains(document.elementFromPoint(e.clientX,e.clientY)))choose(k,start.request);
    });
    // Only keyboard and accessibility activation use click. Native pointer
    // clicks are generated after pointerup and can arrive in the next scene.
    b.addEventListener('click',e=>{if(e.detail===0&& !e.pointerType)choose(k)});
    b.addEventListener('keydown',e=>{
      if(e.key===' '||e.key==='Enter'){
        e.preventDefault();
        if(!e.repeat)choose(k);
      }
    });
  }
  const forget=e=>presses.delete(e.pointerId);
  window.addEventListener('pointercancel',forget);
  window.addEventListener('pointerup',forget);
  window.addEventListener('blur',()=>presses.clear());
  document.addEventListener('visibilitychange',()=>presses.clear());
  return {open,close,reset,choose,tick,delivered,
    snapshot:()=>({serial,waiting:request?.key??null,accepted,sent,mistakes,pressed:presses.size,retry:Math.max(0,retry)})};
}
