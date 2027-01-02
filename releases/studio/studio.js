'use strict';
const Studio=(()=>{
  const get=id=>document.getElementById(id);
  const dialog=get('sheet'),canvas=get('canvas');
  let audio,master,enabled=false,timer,refresh,frame,scene;
  function show(message){
    get('toast').hidden=false;get('toast').textContent=message;
    clearTimeout(timer);timer=setTimeout(()=>get('toast').hidden=true,2700);
  }
  function ping(hz=540,length=.08,volume=.045){
    if(!enabled||document.hidden)return;
    const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
    o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(hz*.65,t+length);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(volume,t+.006);
    g.gain.exponentialRampToValueAtTime(.0001,t+length);
    o.connect(g).connect(master);o.start();o.stop(t+length+.01);
  }
  get('audio').onclick=()=>{
    try{
      if(!audio){
        audio=new AudioContext();master=audio.createGain();master.connect(audio.destination);
      }
      audio.resume();enabled=!enabled;
      master.gain.value=+enabled;
      get('audio').setAttribute('aria-pressed',String(enabled));
      get('audio').textContent=enabled?'音效开':'音效关';
      ping();
    }catch{show('音效不可用，仍可使用画面提示')}
    focus();
  };
  function focus(){canvas.focus({preventScroll:true})}
  function open(id){
    if(dialog.open)return;
    for(const page of dialog.querySelectorAll('article'))page.hidden=page.id!==id;
    dialog.showModal();
  }
  get('close').onclick=()=>{dialog.close();focus()};
  get('help').onclick=()=>open('instructions');
  dialog.addEventListener('close',()=>{focus();refresh?.()});
  function download(value,name){
    const a=document.createElement('a');
    const text=typeof value==='string'?value:JSON.stringify(value);
    a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));
    a.download=name+'.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    ping(775);
  }
  function start(model,observe=()=>{}){
    scene=model;
    const baseTick=model.tick,draw=model.draw,attach=model.attach;
    model.attach=(c,paint)=>{
      refresh=paint;
      return attach?.(c,paint);
    };
    model.tick=dt=>{
      if(dialog.open)return false;
      return baseTick(dt);
    };
    model.draw=c=>{draw(c);observe(model.state)};
    frame=mount(canvas,model);
    focus();
  }
  addEventListener('pagehide',e=>{
    if(!e.persisted){frame?.();audio?.close()}
  });
  return {get,focus,show,open,dialog,download,start,ping,redraw:()=>refresh(),get scene(){return scene}};
})();
