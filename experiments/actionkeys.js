// 榉木琴房 · A working upright action. World units are white key widths.
// The front lip lies at z = 0. Keys pivot behind the ivory, at the row of balance pins.
function actionkeys(store,reduced=false){
  const {min,max,round,ceil,floor,abs,sqrt,sin,cos,hypot,exp,pow,imul,PI}=Math;
  const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
  const names=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
  const keys=[],whites=[],blacks=[];
  for(let i=0;i<88;i++){
    const n=(i+21)%12,name=names[n]+(floor((i+21)/12)-1),black=names[n].length>1;
    const x=whites.length-26+(black?({1:-.091,3:.091,6:-.105,8:0,10:.105})[n]:.5);
    const k={i,name,x,black,axis:(i-43.5)*.588+(.18*floor(i/22)-.27),
      down:false,depth:0,hammer:0,damper:0,vibration:0,age:10,releaseAge:2,strokes:0};
    keys.push(k);(black?blacks:whites).push(k);
  }
  for(let i=0;i<keys.length;i++){
    const k=keys[i];
    k.left=i?(keys[i-1].x+k.x)*.5:-26;
    k.right=i===87?26:(keys[i+1].x+k.x)*.5;
  }
  const s={keys,held:[],last:-1,released:-1,strikes:0,view:0,muted:false,audio:'ready',hands:true,
    mode:'free',step:0,progress:0,clamp:false,error:'',target:[],octave:0};
  const titles=['右侧','俯视','左侧'],notes='awsedftgyhujk',contacts=new Map();
  let small=false,w=1280,h=720,time=0,C,frame,owner=0,painted=false,flash=0,wrong=-1,
    lastPlay=0,replayInput=false,position=-2,handoff=false;
  // Continuous camera projection is shared by the z buffer, fingertip solver and hit test.
  function optics(view){
    const side=1-view;
    const [angle,pitch,f,d,tx,ty,tz,cx,cy]=small?
      (side?[side*.304,.514,1702,49.1,position,0,0,215-side*62,642]:
             [0,1.56,4310,135,position,0,0,215,637]):
      (side?[side*.707,.273,1158,35.8,-side*4.25,3.55,-8.63,640,337]:
             [0,1.568,2520,114.4,0,0,-6.98,640,360]);
    const a=cos(angle),b=sin(angle),u=sin(pitch),v=cos(pitch);
    return {a,b,u,v,f,d,tx,ty,tz,cx,cy,X:tx+b*d*v,Y:ty+d*u,Z:tz+a*d*v,side};
  }
  const views=new Map();
  let workspace,idle;
  function camera(){
    C=optics(s.view);frame=null;
    if(workspace&&(workspace.w!==w||workspace.position!==position)){
      views.clear();
      if(workspace.w!==w)workspace=null;
      else workspace.position=position;
    }
  }
  function project(x,y,z){
    const {a,b,u,v,f,d,tx,ty,tz,cx,cy}=C;
    x-=tx;y-=ty;z-=tz;
    const g=b*x+a*z,scale=f/(d-v*g-u*y);
    return [cx+(a*x-b*z)*scale,cy+(u*g-v*y)*scale,scale];
  }
  function resize(width){
    if((width<660)===small)return;
    small=width<660;w=small?430:1280;h=small?812:720;
    if(!small){position=-2;s.octave=0;}
    if(!s.strikes)for(const rig of rigs)rig.x=rig.idle=small?position+rig.side*2.7:rig.side*5.4-7.9;
    camera();
  }
  camera();
  // Each top, nose and bevel in the picking mesh uses the same dimensions as the solid.
  function point(i,front){
    const k=keys[i],z=front??(k.black?-3.62:-1.07);
    const [x,y]=project(k.x,k.black?.595:0,z);
    return [x,y];
  }
  function hit(p){
    if(s.mode==='test'||s.mode==='miss'){
      const i=goalKey(),[x,y]=point(i,keys[i].black?-2.99:-.67);
      const [u,v]=pinPoint(i);
      if(hypot(p.x-x,p.y-y)<(small?18:16)||hypot(p.x-u,p.y-v)<24)return i;
    }
    const {a,b,u,v,cx,cy,f,X,Y,Z}=C;
    const sx=(p.x-cx)/f,sy=(cy-p.y)/f,t=v+u*sy;
    const dx=(sx*a-t*b)/(u-v*sy),dz=(-sx*b-t*a)/(u-v*sy);
    const x=X+dx*Y,z=Z+dz*Y;
    if(z< -8||z>5||x< -29||x>29)return -1;
    let near=-1,best=Infinity;
    for(const k of blacks){
      // A sloping nose projects beyond the black keytop. Trace all three exposed planes.
      const top=.595;
      const roofX=x-dx*top,roofZ=z-dz*top;
      const r=small?.343:.291;
      if(abs(roofX-k.x)<r&&roofZ>=-6.49&&roofZ<=-2.44){
        const dist=abs(roofX-k.x);
        if(dist<best){best=dist;near=k.i;}
      }else if(z< -2.04&&roofZ> -6.51){
        const side=k.x+Math.sign(C.X-k.x)*.281;
        const hSide=(x-side)/dx,hFront=(z+2.18)/(dz-.438);
        const edge=hSide>=-.04&&hSide<=top&&z-dz*hSide>=-6.45&&z-dz*hSide<=-2.18-hSide*.438;
        const nose=hFront>=-.04&&hFront<=top&&abs(x-dx*hFront-k.x)<=r;
        if((edge||nose)&&abs(x-k.x)<best){best=abs(x-k.x);near=k.i;}
      }
    }
    if(near!==-1)return near;
    if(z>=-6.5&&z<=.06&&x>=-26&&x<26)return whites[floor(x+26)].i;
    if(z>0&&dz<0){
      const y=z/dz,front=x-y*dx;
      if(y>=-1.11&&front>=-26&&front<26)return whites[floor(front+26)].i;
    }
    return -1;
  }
  function view(index){if(s.view!==index){s.view=index;sight=null;lastPlay=time;camera();}}
  function shift(step){
    if(s.mode!=='free')return;
    const next=clamp(s.octave+step,-3,3);
    if(next===s.octave)return;
    s.octave=next;position=-2+next*7;lastPlay=time;camera();
  }

  // Sound starts only on a trusted playing gesture. The action has no song or backing track.
  let ac,output,clickSample,armed=false;
  const voices=new Map();
  function unlock(e){
    if(!e.isTrusted||document.hidden||s.muted||armed)return;
    if(e.type==='keydown'){
      if(e.key.length!==1||!notes.includes(e.key.toLowerCase())||e.metaKey||e.ctrlKey||e.altKey)return;
    }else{
      const rect=e.currentTarget.getBoundingClientRect();
      const p={x:(e.clientX-rect.left)*w/rect.width,y:(e.clientY-rect.top)*h/rect.height};
      if(buttonAt(p)||hit(p)<0)return;
    }
    try{
      if(!ac){
        const Context=window.AudioContext||window.webkitAudioContext;
        ac=new Context({latencyHint:'interactive'});
        const count=ceil(.07*ac.sampleRate);
        clickSample=ac.createBuffer(1,count,ac.sampleRate);
        const data=clickSample.getChannelData(0);
        let seed=501,low=0;
        for(let i=0;i<count;i++){
          seed=imul(1664525,seed)+1013904223>>>0;
          const t=i/ac.sampleRate;
          low=.73*low+.27*(seed/2147483648-1);
          data[i]=(low*1.6+.26*sin(t*1120)) * exp(-93*t);
        }
      }
      output=ac.createGain();output.connect(ac.destination);
      armed=true;s.audio='active';output.gain.value=.65;
      if(ac.state!=='running')ac.resume().catch(()=>{armed=false;s.audio='unavailable';});
    }catch{armed=false;s.audio='unavailable';}
  }
  function silence(){
    if(output){output.gain.value=0;output.disconnect();output=null;}
    for(const voice of voices.values())voice.stop();
    voices.clear();armed=false;
    if(s.audio==='active')s.audio='ready';
    if(ac?.state==='running')ac.suspend().catch(()=>{});
  }
  function sound(k){
    if(!armed||s.muted||replayInput)return;
    try{
      const now=ac.currentTime,hz=27.5*pow(2,k.i/12),nodes=[],env=ac.createGain();
      const voice={stop(end){for(const node of nodes)node.stop(end);},env};
      if(ac.createStereoPanner){
        const pan=ac.createStereoPanner();pan.pan.value=k.x*.022;env.connect(pan);pan.connect(output);
      }else env.connect(output);
      voices.set(k.i,voice);
      const click=ac.createBufferSource(),g=ac.createGain();
      click.buffer=clickSample;click.playbackRate.value=.82+k.i*.006;
      g.gain.value=.15;click.connect(g);g.connect(env);click.start();nodes.push(click);
      // A struck string has stretched partials, with the upper modes damping first.
      const amplitudes=[.19,.079,.045,.023,.013,.008,.005,.003];
      for(let j=1;j<=amplitudes.length;j++){
        const f=hz*j*sqrt(1+.00018*j*j);
        if(f>11500)break;
        const oscillator=ac.createOscillator(),gain=ac.createGain(),t=now+.018;
        const decay=clamp(7.5/(1+.012*k.i+.31*j),.84,5.6);
        oscillator.frequency.value=f;
        gain.gain.setValueAtTime(.00001,t);
        gain.gain.exponentialRampToValueAtTime(amplitudes[j-1],t+.006);
        gain.gain.exponentialRampToValueAtTime(amplitudes[j-1]*.45,t+.104);
        gain.gain.exponentialRampToValueAtTime(.00001,t+decay);
        oscillator.connect(gain);gain.connect(env);
        oscillator.start(t);oscillator.stop(t+decay+.02);nodes.push(oscillator);
        if(j===1)oscillator.onended=()=>{if(voices.get(k.i)===voice)voices.delete(k.i);};
      }
    }catch{silence();s.audio='unavailable';}
  }
  function damp(i){
    const voice=voices.get(i);
    if(voice){
      voice.env.gain.setTargetAtTime(.00001,ac.currentTime+.035,.027);
      voice.stop(ac.currentTime+.19);
      voices.delete(i);
    }
  }
  function attach(canvas){
    canvas.addEventListener('keydown',unlock,true);
    canvas.addEventListener('pointerdown',unlock,true);
    canvas.addEventListener('blur',blur);
    return ()=>{
      canvas.removeEventListener('keydown',unlock,true);
      canvas.removeEventListener('pointerdown',unlock,true);
      canvas.removeEventListener('blur',blur);
      if(idle!==undefined)cancelIdleCallback(idle);
      blur();ac?.close().catch(()=>{});
    };
  }

  // The first two stations check a tap and a full stroke. The third checks release order.
  const stations=[[41],[42],[39,46]];
  const spread=[-2.04,-.91,-.085,.72,1.51];
  const rigs=[-1,1].map(side=>({side,x:side*5.4-7.9,z:.14,open:1,flex:0,
    dx:0,lag:0,note:null,which:1,idle:side*5.4-7.9,travel:0,freeAt:-1}));
  let sight=null,clampCompleted=false;
  const nearer=k=>abs(rigs[0].x-k.x)<abs(rigs[1].x-k.x)?0:1;
  function fingering(rig,k,mid=null){
    // Hover and press use the same pad. A thumb can take a nearby white key,
    // but reaching back to a black key needs one of the longer fingers.
    const {side}=rig,close=mid!==null;
    if(small&&(C.side||close)){
      // Approach from outside the pair to keep both touches visible.
      return {finger:k.black?1:0,dst:k.x+side*(k.black?1.46:2.13)+C.side*.63};
    }
    const dist=(k.x-.26*C.side-rig.x)*side;
    let finger=1,score=Infinity;
    for(let j=k.black?1:0;j<5;j++){
      const effort=abs(dist-spread[j])+(j===0?.28:j===4?.23:0)+(close&&j>1?.73:0);
      if(effort<score){score=effort;finger=j;}
    }
    let dst=k.x-spread[finger]*side-.26*C.side;
    if(close){
      dst=side<0?min(dst,mid-2.21):max(dst,mid+2.21);
      if(abs(dst-k.x)>1.59&&!k.black)finger=0;
    }
    return {finger,dst};
  }
  function hover(p){
    // Reach towards the visible key under the mouse, without claiming a contact.
    if(handoff||!s.hands||s.held.length||s.mode!=='free')return;
    const k=p?keys[hit(p)]:null;
    if(!k){sight=null;return;}
    const rig=rigs[nearer(k)];
    sight={k,rig,at:time,...fingering(rig,k)};
  }
  function aim(){
    const a=keys[s.held[0]],b=keys[s.held[s.held.length-1]];
    const pick=a&&a!==b?[a,b]:[null,null];
    if(a===b&&a){
      const prior=rigs.findIndex(r=>r.note===a);
      pick[prior>=0?prior:nearer(a)]=a;
    }
    const close=a&&a!==b&&b.x-a.x<4.2;
    for(let i=0;i<2;i++){
      const rig=rigs[i],k=pick[i];
      if(rig.note&&!k){
        rig.freeAt=time;rig.returnFrom=rig.x;
        rig.released=rig.note;rig.previous=rig.which;rig.pressure=rig.flex;
      }
      if(k&&rig.note!==k){
        const {finger,dst}=fingering(rig,k,close?(a.x+b.x)*.5:null);
        rig.pose=k;rig.which=finger;
        rig.from=rig.x;rig.idle=dst;rig.elapsed=0;rig.flex=0;
        const span=abs(dst-rig.x);
        rig.duration=min(.154,.072+.012*span);
        rig.height=min(1,span*.21);
      }
      rig.close=close;rig.note=k;
    }
  }
  function strike(k){
    if(k.down)return;
    sight=null;
    k.down=true;k.age=0;k.strokes++;k.start=k.depth;
    s.last=k.i;s.strikes++;lastPlay=time;
    s.held.push(k.i);s.held.sort((a,b)=>a-b);
    sound(k);aim();
  }
  function lift(k){
    if(!k.down)return;
    k.down=false;k.releaseAge=0;s.released=k.i;
    s.held.splice(s.held.indexOf(k.i),1);
    damp(k.i);lastPlay=time;aim();
  }
  function releaseAll(){
    contacts.clear();sight=null;
    for(const i of [...s.held])lift(keys[i]);
    s.clamp=false;s.released=-1;clampCompleted=false;
  }
  function pinPoint(i){
    const [x,y]=project(keys[i].axis*.956,.37,-8.19);
    return [x,y];
  }
  function goalKey(){
    return s.step===2?(s.progress===0||s.progress===1?39:46):s.target[0];
  }
  function start(step=0){
    releaseAll();s.step=step;s.mode='test';s.target=stations[step];
    s.progress=0;s.error='';wrong=-1;flash=0;
    if(small&&s.octave){s.octave=0;position=-2;camera();}
  }
  function free(){
    releaseAll();s.mode='free';s.step=0;s.error='';s.progress=0;wrong=-1;s.target=[];
  }
  function miss(reason,i=-1){
    s.mode='miss';s.progress=0;s.error=reason;wrong=i;flash=.72;
  }
  function advance(){
    s.step++;s.progress=0;flash=.55;wrong=-1;s.error='';
    if(s.step===3){flash=1.18;s.mode='won';s.target=[];s.clamp=false;}
    else s.target=stations[s.step];
  }
  function contact(id,i){
    const c=contacts.get(id);
    if(!c||i===c.i)return;
    const old=c.i;c.i=i;
    if(old>=0&&![...contacts.values()].some(t=>t.i===old))releaseNote(old,false);
    if(i<0)return;
    if(s.mode==='miss'&&!s.held.length){
      s.mode='test';s.progress=0;s.error='';wrong=-1;flash=0;
    }
    strike(keys[i]);
    if(s.mode!=='test')return;
    if(!s.target.includes(i))miss('按错了 '+keys[i].name+'，请试 '+keys[s.target[0]].name,i);
    else if(s.step===2){
      if(!s.held.includes(39))miss('先按住 C4',i);
      else s.progress=s.held.includes(46)?.66:.33;
    }
  }
  function releaseNote(i,cancelled){
    lift(keys[i]);
    if(cancelled)s.released=-1;
    if(s.mode!=='test'||!s.target.includes(i))return;
    if(cancelled){s.progress=s.step===2&&s.held.includes(39)?.33:0;return;}
    if(s.step===0)advance();
    else if(s.step===1){
      if(s.progress>=1)advance();else miss('松早了，等一圈走完',i);
    }else if(i===46&&s.held.includes(39)&&s.progress>=.66){
      s.progress=1;
      if(s.clamp){
        contacts.delete('clamp');s.clamp=false;
        if(![...contacts.values()].some(t=>t.i===39)){clampCompleted=true;lift(keys[39]);advance();}
      }
    }else if(i===39&&s.progress===1)advance();
    else miss('要先松 G4，再松 C4',i);
  }
  function latch(){
    if(s.step!==2||s.mode!=='test')return;
    if(s.clamp){s.clamp=false;up({id:'clamp'},true);}
    else{
      s.clamp=true;contacts.set('clamp',{i:-1});contact('clamp',39);
    }
  }
  function command(id){
    if(id==='test'){
      if(s.mode==='free'||s.mode==='won')start();
      else free();
    }else if(id==='free')free();
    else if(id==='reset')start(s.mode==='won'?0:s.step);
    else if(id==='clamp')latch();
    else if(id==='mute'){s.muted=!s.muted;if(s.muted)silence();}
    else if(id==='hands'){s.hands=!s.hands;lastPlay=time;}
    else if(id==='next'||id==='prev')shift(id==='next'?1:-1);
    else view(+id);
  }
  function takeOver(){
    if(!handoff)return;
    handoff=false;
    if(s.mode==='test')s.progress=s.step===2&&s.held.includes(39)?.33:0;
  }
  function down(p){
    takeOver();
    if(contacts.has(p.id))up(p,true);
    const button=buttonAt(p);
    if(button)contacts.set(p.id,{button,i:-1});
    else{
      const i=hit(p);
      if(i<0)return false;
      contacts.set(p.id,{i:-1,demo:replayInput});contact(p.id,i);
    }
    return true;
  }
  function move(p){
    const c=contacts.get(p.id);
    if(!c||c.button)return false;
    contact(p.id,hit(p));
    return true;
  }
  function up(p,cancelled=false){
    const c=contacts.get(p.id);
    if(!c)return false;
    contacts.delete(p.id);
    if(c.button){
      if(!cancelled&&p.x!==undefined&&buttonAt(p)===c.button)command(c.button);
    }else if(c.i>=0&&![...contacts.values()].some(t=>t.i===c.i)){
      if(c.demo&&p.x===undefined&&!cancelled){
        // A bookmark drops the demo pointers before painting its frozen pose.
        // Leave the travel indicator in that pose until the first live input arrives.
        const shown=s.progress;handoff=true;releaseNote(c.i,true);s.progress=shown;
      }else releaseNote(c.i,cancelled);
    }
    return true;
  }
  function blur(){
    releaseAll();silence();
    if(s.mode==='test')s.progress=0;
  }
  function key(k,repeat=false,e={}){
    if(e.ctrlKey||e.altKey||e.metaKey)return false;
    takeOver();
    k=k.toLowerCase();
    const j=k.length===1?notes.indexOf(k):-1;
    if(j>=0){
      const id='kbd'+k;
      if(!repeat&&!contacts.has(id)){
        contacts.set(id,{i:-1});contact(id,39+j+s.octave*12);
      }
      return true;
    }
    const actions={'1':'0','2':'1','3':'2',m:'mute',b:'hands',enter:'test',
      escape:'free',r:'reset',' ':'clamp','[':'prev',']':'next'};
    const id=actions[k];
    if(!id||!small&&(id==='next'||id==='prev')||id==='clamp'&&s.step!==2)return false;
    if(!repeat)command(id);
    return true;
  }
  const release=k=>up({id:'kbd'+k.toLowerCase()});
  function tick(dt){
    time+=dt;flash=max(0,flash-dt);
    let redraw=flash>0||!painted;
    for(const k of keys){
      if(!k.down&&k.releaseAge>1.3)continue;
      const t=k.age+=dt;
      k.releaseAge+=dt;
      const stroke=mix(k.start,1,smooth(t/.047));
      const releaseT=k.down?0:max(0,t-max(.048,t-k.releaseAge));
      k.depth=stroke*(1-smooth(releaseT/.122));
      k.damper=smooth((t-.012)/.05)*(1-smooth(releaseT/.082));
      k.hammer=(smooth(t/.055)-.752*smooth((t-.059)/.092))*(1-smooth(releaseT/.13));
      k.vibration=t<.045?0:exp(-2.87*(t-.045)-28*releaseT);
      if(s.mode==='test'&&s.step===1&&k.down&&k.i===42)s.progress=min(1,t/.78);
      redraw=redraw||t<1.6||releaseT>0&&releaseT<.21;
    }
    for(const rig of rigs){
      const {side}=rig;
      // Preserve the mechanical contact even if a tap begins and ends between paints.
      const note=rig.note||(!rig.pose?.down&&rig.pose?.age<.071?rig.pose:null);
      // Each hand returns to a playable home independently. The other hand can
      // sustain a key without keeping this one parked at the far end of the piano.
      let home=small?position+side*2.83:C.side?side*5.63-C.side*7.12:side*3.47-.87;
      const other=rigs[side<0?1:0];
      const seeking=sight&&time-sight.at<.46&&sight.rig===rig;
      if(seeking)home=sight.dst;
      // Leave space between the palms, keeping the other thumb in reach of
      // the adjacent key when a drag crosses from one hand to the other.
      if(other.note)home=side<0?min(home,other.idle-4.81):max(home,other.idle+4.81);
      if(s.mode==='test'&&s.step===2&&!note)home=side<0?-3.88:2.6;
      const rest=smooth((time-rig.freeAt-.075)/.276);
      if(!note)rig.height=min(1,abs((rig.returnFrom??home)-home)*.21);
      const x=note?rig.idle:seeking?home:mix(rig.returnFrom??rig.x,home,rest);
      const z=note?note.black?(small?-.46:-1.24):small?1.38:rig.which===0?.51:.83:
        seeking&&sight.k.black?-.77:.11+(small?s.mode==='free'?.82:1.31:0)+(reduced?0:.17*sin(time*1.14+side*.6));
      const goal=s.hands?1:0,d=abs(rig.x-x),previous=rig.x;
      redraw=redraw||rig.open!==goal;
      const step=min(.042,dt);
      const follow=reduced?1:1-exp(-step*(note?38:seeking?61:14));
      if(note){
        rig.elapsed+=step;
        // Land within the 47 ms key stroke. The last part of the reach is
        // taken up by the wrist while the fingertip stays on the moving key.
        const u=reduced?1:smooth(rig.elapsed/.034),v=reduced?1:smooth(rig.elapsed/rig.duration);
        const trail=clamp((x-rig.from)*.46,-.91,.91);
        rig.x=mix(rig.from,x-trail,u)+trail*v;
        rig.travel=(.74*sin(u*PI)+.26*sin(v*PI))*rig.height;
      }else{
        const limit=seeking?step*155:1.85;
        rig.x+=clamp((x-rig.x)*follow,-limit,limit);
        rig.travel*=reduced?0:exp(-step*13);
      }
      rig.dx=mix(rig.dx,clamp((rig.x-previous)*1.44,-1,1),follow);
      rig.lag=reduced?0:clamp((rig.lag+previous-rig.x)*exp(-step*11),-1.42,1.42);
      rig.z=mix(rig.z,z,follow);
      rig.open=reduced?goal:clamp(rig.open+(goal?dt*2.75:-dt*2.08),0,1);
      const reach=abs(rig.x-x);
      const play=note?smooth((note.age+.009)/.043)*(1-smooth((reach-1.26)/1.64)):0;
      rig.flex=note||reduced?play:rig.flex*exp(-dt*20);
      redraw=redraw||d>.008||abs(rig.lag)>.011||rig.open>0&&!reduced&&time-lastPlay<2.32||abs(rig.flex-play)>.005;
    }
    return redraw;
  }

  // Opaque solids share a small software depth buffer. The instrument at rest is baked
  // once per camera. A moving action replaces only the pixels that its resting pose owned.
  let F,animated=false,paintingHands=false,ink;
  const VOID=1,LACQUER=2,BRASS=3,STEEL=4,IVORY=5,EBONY=6,BEECH=7,WALNUT=8,
    FELT=9,RED=10,BAIZE=11,WIRE=12,CASE=13,BONE=14,PAD=15,CLOTH=16,EDGE=17,
    GLOVE=18,PIN=19,RAIL=20,TRIM=21,FLUTE=22,COIL=23,SLAT=24;
  const palette=[0,0x211916,0x1b1716,0xc38946,0xab9d8a,0xddd4c6,0x111113,0xc79c78,0x86512e,
    0xd7cbbc,0x7d2822,0x275144,0x997356,0x251e19,0xc38550,0x302728,0x18202d,0x263345,
    0xa36538,0xd0a868,0x352421,0xeee9dd,0x5e371f,0x85482a,0xcfa780];
  const noise=new Float32Array(65536);
  let seed=135;
  for(let i=0;i<noise.length;i++){
    seed=imul(1664525,seed)+1013904223>>>0;noise[i]=seed/4294967296-.5;
  }
  // Recycle projected vertices once a solid has been submitted to the depth buffer.
  const projected=[],ringA=[],ringB=[];
  let cursor=0;
  function vertex(x,y,z){
    const {a,b,u,v,f,d,tx,ty,tz,cx,cy}=C;
    const dx=x-tx,dy=y-ty,dz=z-tz,g=b*dx+a*dz,k=f/(d-v*g-u*dy);
    const p=projected[cursor]||(projected[cursor]=[0,0,0,0,0,0]);cursor++;
    p[0]=(cx+(a*dx-b*dz)*k)*F.scale;p[1]=(cy+(u*g-v*dy)*k)*F.scale;
    p[2]=k;p[3]=x;p[4]=y;p[5]=z;
    return p;
  }
  function tri(A,B,D){
    const {W,H,depth,mat,group,rear,rearDepth,under,dirty}=F;
    let x0=A[0],x1=B[0],x2=D[0],y0=A[1],y1=B[1],y2=D[1];
    if(min(y0,y1,y2)>H||max(y0,y1,y2)<0||min(x0,x1,x2)>W||max(x0,x1,x2)<0)return;
    let z0=A[2],z1=B[2],z2=D[2],temp;
    if(min(z0,z1,z2)<=0)return;
    if(y0>y1){temp=y0;y0=y1;y1=temp;temp=x0;x0=x1;x1=temp;temp=z0;z0=z1;z1=temp;}
    if(y1>y2){temp=y1;y1=y2;y2=temp;temp=x1;x1=x2;x2=temp;temp=z1;z1=z2;z2=temp;}
    if(y0>y1){temp=y0;y0=y1;y1=temp;temp=x0;x0=x1;x1=temp;temp=z0;z0=z1;z1=temp;}
    const start=max(0,ceil(y0-.5)),end=min(H,ceil(y2-.5));
    if(start>=end)return;
    const k=(x2-x0)/(y2-y0),dx=x1-x0-k*(y1-y0);
    if(abs(dx)<1e-7)return;
    const dz=(z2-z0)/(y2-y0),slope=(z1-z0-dz*(y1-y0))/dx;
    const top=(x1-x0)/(y1-y0),bottom=(x2-x1)/(y2-y1);
    for(let y=start;y<end;y++){
      const delta=y+.5-y0,L=x0+k*delta,R=y+.5<y1?x0+top*delta:x1+bottom*(y+.5-y1);
      const lo=max(0,ceil(min(L,R)-.5)),hi=min(W,ceil(max(L,R)-.5));
      let z=z0+dz*delta+slope*(lo+.5-L);
      const limit=y*W+hi;
      if(animated){
        for(let p=y*W+lo;p<limit;p++,z+=slope){
          if(z>depth[p]){
            if(mat[p]===0)dirty[F.used++]=p;
            depth[p]=z;mat[p]=ink;if(!paintingHands)group[p]=owner;
          }
        }
      }else{
        for(let p=y*W+lo;p<limit;p++,z+=slope){
          if(z>depth[p]){
            if(group[p]!==owner){rear[p]=mat[p];rearDepth[p]=depth[p];under[p]=group[p];}
            depth[p]=z;mat[p]=ink;group[p]=owner;
          }else if(z>rearDepth[p]&&group[p]!==owner){
            rearDepth[p]=z;rear[p]=ink;under[p]=owner;
          }
        }
      }
    }
  }
  function face(m,A,B,D,E,winding=0){
    const x=B[3]-A[3],y=B[4]-A[4],z=B[5]-A[5],a=D[3]-A[3],b=D[4]-A[4],c=D[5]-A[5];
    let nx=y*c-z*b,ny=z*a-x*c,nz=x*b-y*a;
    const d=nx*nx+ny*ny+nz*nz;
    if(d<1e-14)return;
    const dot=nx*(C.X-A[3])+ny*(C.Y-A[4])+nz*(C.Z-A[5]);
    if(winding&&dot*winding<=0)return;
    const s=(dot>0?126.99:-126.99)/sqrt(d);
    if(paintingHands){
      nx*=s/127;ny*=s/127;nz*=s/127;
      const front=nx*(C.side?-.32*C.side:-.29)+ny*.826+nz*.431;
      const rim=1-min(1,abs(nx*C.b*C.v+ny*C.u+nz*C.a*C.v));
      const key=max(0,front),edge=rim*rim;
      let v,g,col=palette[m];
      if(m===CLOTH||m===EDGE){
        v=.366+.736*key;g=1.43+9*edge+4.3*ny;
      }else if(m===BRASS){
        v=.267+.53*key;
        g=96/(1+((front-.811)*13)**2)+37*edge;
      }else{
        v=.31+.618*key;g=3.14*ny+13*edge+37*key**12;
      }
      const tone=color((col>>>16)*v+g,(col>>>8&255)*v+g,(col&255)*v+g);
      ink=(tone&0xffffff)|((128+m)<<24);
    }else ink=(m<<24)|(round(nx*s+127)<<16)|(round(ny*s+127)<<8)|round(nz*s+127);
    tri(A,B,D);if(E)tri(A,D,E);
  }
  // Extrude a cut profile across the width of a key. Each [height, depth] corner can
  // have a different centre line so that the tails fan out to equal hammer spacing.
  function cut(m,left,right,profile){
    cursor=0;const a=ringA,b=ringB;
    for(let i=0;i<profile.length;i++){
      const [y,z,x=0,edge]=profile[i];
      a[i]=vertex(left+x,y,z);b[i]=vertex(right+(edge??x),y,z);
    }
    const n=profile.length;
    for(let i=0,j=n-1;i<n;j=i++)face(m,a[j],a[i],b[i],b[j]);
    for(let j=2;j<n;j++){face(m,a[0],a[j-1],a[j]);face(m,b[0],b[j-1],b[j]);}
  }
  function block(m,x,y,z,w,h,d){
    const t=y+h*.5,b=y-h*.5,n=z+d*.5,f=z-d*.5;
    cut(m,x-w*.5,x+w*.5,[[b,n],[t,n],[t,f],[b,f]]);
  }
  const rings=new Map();
  function axis(m,A,B,profile,n=9,ratio=1){
    const dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2],d=1/sqrt(dx*dx+dy*dy+dz*dz);
    const x=dx*d,y=dy*d,z=dz*d,r=sqrt(x*x+z*z);
    const a=r>.001?z/r:1,b=r>.001?-x/r:0;
    const ex=b*y,ey=a*z-b*x,ez=-a*y;
    if(!rings.has(n))rings.set(n,Array.from({length:n},(_,j)=>[cos(tau*j/n),sin(tau*j/n)]));
    const ring=rings.get(n);
    let prev;
    for(let i=0;i<profile.length;i++){
      const [t,width,thick=width*ratio]=profile[i];
      const px=A[0]+t*dx,py=A[1]+t*dy,pz=A[2]+t*dz;
      const next=i%2?ringA:ringB;cursor=(i%2)*n;
      for(let j=0;j<n;j++){
        const q=ring[j][0]*width,u=ring[j][1]*thick;
        next[j]=vertex(px+a*q+ex*u,py+ey*u,pz+b*q+ez*u);
      }
      if(prev)for(let j=0,k=n-1;j<n;k=j++)face(m,prev[k],prev[j],next[j],next[k],1);
      if(!prev||i===profile.length-1)
        for(let j=2;j<n;j++)face(m,next[0],next[j-1],next[j],null,prev?1:-1);
      prev=next;
    }
  }
  function rod(m,A,B,r,n=7){axis(m,A,B,[[0,r],[1,r]],n);}
  function bolt(x,y,z,r,vertical=false){
    const end=vertical?[x,y+r*.73,z]:[x,y,z+r*.73];
    axis(BRASS,[x,y,z],end,[[0,r],[.64,r],[.9,r*.83],[1,r*.48]],10);
    if(vertical)block(VOID,x,end[1]+.001,z,r*1.08,.007,r*.21);
    else block(VOID,x,y,end[2]+.001,r*.96,r*.19,.007);
  }
  function* cabinet(){
    owner=0;
    block(CASE,0,9,-18.34,56,30,1);
    yield;
    block(VOID,0,-1.23,-7.83,53,.54,16.3);
    yield;
    block(BAIZE,0,-.96,-2.16,52,.16,.47);
    block(RED,0,-.16,-6.54,52,.34,.2);
    block(VOID,0,1.3,-16.77,53,4.7,.74);
    block(FLUTE,0,1.17,-15.79,52,.46,.74);
    block(BAIZE,0,1.43,-15.71,52,.16,.51);
    block(VOID,0,3.8,-15.86,52,1.16,.65);
    block(RED,0,4.41,-15.93,52,.13,.75);
    block(VOID,0,6.01,-16.44,52,.56,.63);
    block(RED,0,6.31,-16.44,52,.092,.68);
    block(VOID,0,10.06,-16.86,52,.65,.53);
    block(FLUTE,0,12.88,-17.26,52,.22,.33);
    block(RED,0,13.07,-17.26,52,.16,.38);
    for(let i=0;i<keys.length;i++){
      if(i%8===0)yield;
      const k=keys[i],x=k.axis;
      const count=i<22?1:i<45?2:3;
      for(let j=0;j<count;j++){
        const X=x+(j-(count-1)*.5)*.136;
        rod(i<23?COIL:WIRE,[X,1,-17.654],[X,16.6,-17.654],i<23?.043:.021,5);
      }
      block(VOID,x,1.05,-14.12,.52,.9,.8);
      rod(PIN,[x,4.41,-15.97],[x,4.67,-15.97],.061,5);
    }
    for(const side of [-1,1]){
      yield;
      const x=side*26.83;
      cut(LACQUER,x-.8,x+.8,[[-5,1.8],[-.11,1.8],[.23,1.32],[.27,-7.34],[7.81,-12.5],[21,-12.5],[21,-19.2],[-5,-19.2]]);
      block(CASE,x+side*1.32,8,-3.9,1,39,30);
      const u=x-side*.82;
      rod(BRASS,[u,.26,1.28],[u,.26,-7.34],.083,10);
      rod(BRASS,[u,.26,-7.34],[u,7.81,-12.5],.083,10);
      rod(BRASS,[u,7.81,-12.5],[u,21,-12.5],.083,10);
      rod(EDGE,[u,.14,1.28],[u,.14,-7.35],.091);
    }
    block(LACQUER,0,-1.76,.79,54.8,1.48,1.32);
    block(VOID,0,-1.02,.92,54.8,.18,.94);
    rod(PIN,[-27.3,-.933,.511],[27.3,-.933,.511],.043,10);
    rod(RAIL,[-27.3,-1.26,1.43],[27.3,-1.26,1.43],.18,13);
    rod(STEEL,[-27.3,-1.341,1.55],[27.3,-1.341,1.55],.024);
    rod(TRIM,[-27.3,-1.192,1.59],[27.3,-1.192,1.59],.032,8);
    block(VOID,0,-4.95,-.31,55,5.51,2.4);
    rod(RAIL,[-27.2,-4.17,1.04],[27.2,-4.17,1.04],.078);
    // Two burnished rails, collars and the screws holding the action to the frame.
    for(const [y,z,r] of [[9.13,-14.17,.451],[13.46,-17.71,.24]]){
      yield;
      block(VOID,0,y,z-.32,53.42,r*2.39,.7);
      rod(RAIL,[-26.65,y,z],[26.65,y,z],r,28);
      for(const dir of [-1,1])rod(BRASS,[-26.62,y+dir*r,z+.14],[26.62,y+dir*r,z+.14],.053,10);
      for(const x of [-26.27,-13.12,0,13.13,26.27]){
        rod(BRASS,[x-.15,y,z],[x+.15,y,z],r+.08,14);
        bolt(x,y,z+r+.043,.197);
        block(FLUTE,x,y-.54,z-.82,.29,1.47,1.46);
      }
    }
    for(const x of [-26,-13.12,0,13.12,26]){
      block(VOID,x,8.1,-15.52,.23,13.29,.49);
      block(BRASS,x,13.87,-15.44,.2,.79,.53);
    }
  }

  function action(k){
    owner=k.i+1;
    const {x,black,axis:a,depth:d,hammer:h,damper:v}=k;
    const top=z=>-.452*d*(1+z/9.3);
    const pin=a*.956,tail=a;
    // Each ebony key has a bevel on its sloping front. The light edge is a physical face.
    if(black){
      const shape=[[-.264,-2.16],[-.021,-2.16],[.475,-2.38],[.557,-2.436],[.595,-2.514],
        [.595,-6.39],[.54,-6.53],[-.21,-6.53]].map(([y,z])=>[y+top(z),z]);
      cut(EBONY,x-.277,x+.277,shape);
      rod(TRIM,[x-.221,top(-2.442)+.565,-2.44],[x+.221,top(-2.442)+.565,-2.44],.022,6);
      cut(EBONY,x-.253,x+.253,[[top(-2.51)+.595,-2.515],[top(-2.52)+.613,-2.53],
        [top(-6.39)+.613,-6.38],[top(-6.39)+.58,-6.4]]);
    }else{
      cut(IVORY,x-.482,x+.482,[[-.832+top(0),0],[-.074+top(0),0],[-.031+top(0),-.023],
        [top(0),-.071],[top(-6.45),-6.45],[-.78+top(-6.45),-6.45]]);
      cut(IVORY,x-.464,x+.464,[[top(0),-.081],[top(0)+.017,-.103],[top(-6.442)+.017,-6.442],[top(-6.442),-6.45]]);
      block(WALNUT,x,-.702+top(-.31),-.711,.951,.49,1.2);
    }
    const y=black?.142:0;
    const {left,right}=k;
    // The seams are shaded on the actual sloping edges. A gap thinner than one
    // pixel would otherwise alternate between fully open and fully closed.
    cut(SLAT,0,0,[[-.84+top(-6.42),-6.42,left,right],[y+top(-6.42),-6.42,left,right],
      [.25+y,-8.84,pin-.281,pin+.281],[-.69,-8.84,pin-.281,pin+.281]]);
    const q=.24+y;
    cut(SLAT,pin-.281,pin+.281,[[-.71,-8.78],[q,-8.78],[q+.108,-8.87],
      [q+.119,-10.07],[-.72,-10.07]]);
    const hole=black?-9.078:-9.798;
    rod(FLUTE,[pin,q+.11,hole],[pin,q+.142,hole],.154,9);
    bolt(pin,q+.139,hole,.108,true);
    const back=top(-13.51);
    cut(SLAT,0,0,[[-.79,-10.06,pin-.281,pin+.281],[q+.008,-10.06,pin-.281,pin+.281],
      [.125+back,-13.52,tail-.294,tail+.294],[-.53+back,-13.52,tail-.294,tail+.294]]);
    cut(BEECH,-.277,.277,[[-.58+back,-13.47,tail],[.97+back,-13.47,tail],
      [1.046+back,-13.57,tail],[1.046+back,-14.53,a],[-.57+back,-14.53,a]]);
    const cap=2.57+back+.146*d;
    rod(BRASS,[a,1.002+back,-13.83],[a,cap,-13.83],.04,7);
    rod(PIN,[a,.943+back,-13.83],[a,1.117+back,-13.83],.112);
    block(BAIZE,a,cap-.32,-13.81,.49,.21,.56);
    block(WALNUT,a,cap-.142,-13.78,.5,.21,.7);
    rod(BEECH,[a-.258,cap,-13.76],[a+.258,cap,-13.76],.336,13);
    const y1=5.52+.35*d,z1=-13.63+.416*d;
    rod(STEEL,[a,cap+.17,-13.81],[a,y1+.32,z1-.23],.043,7);
    rod(WIRE,[a,cap+.1,-14.08],[a,y1+.37,z1-.54],.035);
    const hinge=-13.52+.186*d;
    rod(STEEL,[a,3.98+back,hinge-.37],[a,3.74+back,hinge],.124);
    rod(PIN,[a,3.74+back,hinge+.01],[a,3.67+back,hinge+.085],.089);
    cut(BEECH,a-.245,a+.245,[[y1-.76,z1-.061],[y1-.695,z1],[y1+.55,z1],[y1+.646,z1-.049],[y1+.676,z1-.104],
      [y1+.676,z1-.45],[y1+.63,z1-.51],[y1-.76,z1-.48]]);
    bolt(a,y1-(black?.325:.425),z1,.102);
    block(BAIZE,a,y1+.611,z1-.54,.48,.1,.2);
    block(WALNUT,a,y1+.629,z1-.81,.467,.317,.45);
    // Damper moves away from its own string. The hammer then recoils independently.
    const yd=6.22+.438*v,zd=-16.83+.67*v;
    block(WALNUT,a,yd,zd+.33,.516,1.553,.432);
    block(FELT,a,yd,zd,.511,1.49,.231);
    rod(BRASS,[a,cap,-14.37],[a,yd-.57,zd+.26],.055);
    const ya=11.63-.23*h,za=-16.36-1.229*h,yt=ya+(k.i%22)*.002;
    rod(WALNUT,[a,5.46,-14.79],[a,ya+.25,za+.77],.087,8);
    rod(FLUTE,[a,5.41,-14.91],[a,5.61,-14.55],.15,7);
    cut(BEECH,a-.246,a+.246,[[yt-.436,za+2.01],[yt+.094,za+2.112],[yt+.225,za+1.717],
      [yt+.39,za+.49],[yt-.26,za+.33]]);
    block(RED,a,yt+.171,za+.881,.455,.14,.663);
    cut(FELT,a-.26,a+.26,[[yt-.464,za+.23],[yt+.009,za+1.335],[yt+.31,za+1.183],
      [yt+.484,za+1.024],[yt+.609,za+.779],[yt+.654,za+.528],[yt+.63,za+.286],
      [yt+.561,za+.081],[yt+.404,za-.025],[yt-.233,za-.025]]);
  }

  // An inexpensive soft occlusion field on the keyboard. A pad casts a small contact
  // shadow. An elevated wrist covers a wider area and transmits more of the window light.
  const shade=new Float32Array(896*320);
  function cast(x,z,width,depth,weight){
    const U=(x+28)*16,V=(z+8)*16,rx=width*16,ry=depth*16;
    for(let y=max(0,floor(V-ry));y<min(320,V+ry);y++){
      const v=(y-V)/ry;
      for(let j=max(0,floor(U-rx));j<min(896,U+rx);j++){
        const u=(j-U)/rx,t=1-u*u-v*v;
        if(t>0)shade[y*896+j]+=weight*t*t;
      }
    }
  }
  function hand(rig){
    if(rig.open===0)return;
    const {side,x:mx,flex,open,which,travel}=rig,note=rig.note||(flex>.001?rig.pose:null);
    const prep=!note&&sight?.rig===rig&&time-sight.at<.46?sight:null;
    const breathe=reduced?0:sin(time*2.83+side)*.041+sin(time*1.72-side)*.053;
    const withdraw=1-smooth(open);
    const age=rig.note?rig.elapsed:time-rig.freeAt;
    const span=rig.height||0;
    const shift=reduced?0:span*smooth(age/.107)*(1-smooth((age-.175)/.213));
    const support=rigs[side<0?1:0];
    const brace=reduced?0:min(1,abs(support.lag)*.58+support.travel*.48);
    const y=1.91+breathe+travel*.6+withdraw*2.55-.29*flex+(note?.black?.39*flex:0)+.17*shift-.08*brace;
    const z=rig.z+13.8*withdraw*withdraw-.67*shift;
    const x=mx+side*withdraw*2.7;
    const yaw=side*(.096+.038*(which-2)*flex+.071*brace)+rig.lag*.191+C.side*(small?.212:-.422);
    const roll=side*(.125*rig.dx+.063*(which-2)*flex+.076*shift);
    const pt=(a,b,c)=>[x+a*side+c*yaw,y+b+a*roll,z+c-a*yaw*side];
    const wrist=pt(.097,-.301,4.81),arm=pt(.28,-.601,17.42);
    if(!small)arm[0]-=C.side*5.91;
    cast(x+.4,z+1.6,3.31,4.16,.65*open);
    cast(x+.6,z+3.46,2.4,4.16,.56*open);
    axis(CLOTH,wrist,arm,[[.13,1.72],[.17,1.922],[.249,1.79],[.30,1.918],
      [.355,1.88],[.522,2.09],[.718,2.19],[1,2.34]],32,.702);
    axis(CLOTH,wrist,arm,[[.006,1.143],[.009,1.372],[.017,1.517],[.027,1.558]],36,.75);
    axis(EDGE,wrist,arm,[[.019,1.523],[.028,1.648],[.039,1.675],[.142,1.72],[.165,1.642]],36,.743);
    axis(CLOTH,wrist,arm,[[.039,1.692],[.05,1.709],[.146,1.765],[.154,1.76]],38,.751);
    axis(BRASS,wrist,arm,[[.036,1.686],[.041,1.701]],38,.763);
    axis(EDGE,wrist,arm,[[.111,1.748],[.114,1.751]],38,.764);
    axis(EDGE,wrist,arm,[[.123,1.753],[.125,1.755]],38,.764);
    const button=pt(1.31,.514,5.89),cap=pt(1.464,.66,5.89);
    axis(BRASS,button,cap,[[0,.134],[.28,.19],[.71,.19],[.92,.164],[1,.126]],16);
    axis(VOID,button,cap,[[1,.057],[1.04,.057]],8);
    const coupler=pt(.03,-.31,2.84),socket=pt(.14,-.378,5.52);
    axis(FLUTE,coupler,socket,[[0,.702],[.154,.871],[.21,.965],[.264,1.051],[.49,1.067],[.76,1.026],[1,1.139]],38,.833);
    axis(BRASS,coupler,socket,[[.272,1.052],[.294,1.09],[.322,1.09],[.332,1.071],[.411,1.074],[.429,1.102],[.454,1.083]],38,.858);
    const palmA=pt(.127,-.11,-.078),palmB=pt(.024,-.319,3.641);
    axis(GLOVE,palmA,palmB,[[0,1.412,.344],[.13,1.694,.587],[.41,1.704,.698],
      [.71,1.448,.687],[.92,1.084,.596],[1,.951,.461]],22);
    axis(BONE,pt(.131,.031,.083),pt(.012,-.146,3.39),[[0,1.43,.335],[.09,1.601,.529],
      [.21,1.645,.619],[.34,1.609,.669],[.49,1.544,.683],[.61,1.462,.667],
      [.72,1.351,.633],[.836,1.193,.556],[.927,1.039,.428],[1,.912,.277]],48);
    // Small fasteners are flush with the rounded knuckle plate.
    for(let i=0;i<4;i++){
      const lateral=.612*i-.781;
      const a=pt(lateral,.439-.121*lateral*lateral,.465);
      const b=pt(lateral,.581-.121*lateral*lateral,.465);
      rod(BRASS,a,b,.068,9);
    }
    for(let j=0;j<5;j++){
      const a=[-1.35,-.951,-.189,.612,1.339][j],length=[1.68,2.513,2.79,2.571,2.07][j];
      const playing=j===which?flex:0;
      // The striking pad leads. Its neighbours fold in turn, then open out
      // ahead of the wrist as it settles. A held pad stays pinned throughout.
      const departing=rig.note&&j===rig.previous&&j!==which&&time-rig.freeAt<.17;
      const distance=abs(j-which),beat=age-(departing?0:distance*.023);
      const curl=reduced?0:smooth(beat/.068)*(1-smooth((beat-.07-span*.066)/.129));
      const reach=reduced?0:smooth((beat-.079)/.106)*(1-smooth((beat-.212)/.18));
      const fan=(.29+span*.71)*(.36*reach-.17*curl)+brace*.081;
      const offset=spread[j]+.173*rig.dx*side+fan*(j===0?-2.91:j-2.36)+
        (j===0&&rig.close&&which!==0?.25:0);
      const neighbour=flex*max(0,1-distance*.44)*(j===which?0:1);
      const lift=curl*(.49+.44*span)+neighbour*.47;
      const dz=(j===0?.41+(rig.close&&which!==0?.716:0):0)+.19*neighbour+
        .18*rig.dx*side*(j-2)+lift*(j===0?.48:1.16)-reach*span*(j===4?-.24:.53)+
        (small?.51:0)+brace*(j===0?.41:-.19);
      const press=note&&j===which?(note.black?.612:0)-note.depth*.452*(note.black?.64:.881):0;
      const touch=pt(offset,-1.018+sin(j*3.1+side+(reduced?0:time*.96))*.15+.122*abs(j-2)+lift*.78,-length+dz);
      if(playing>.001&&note){
        touch[0]=mix(touch[0],note.x,playing);
        touch[1]=mix(touch[1],press+.184,playing);
        touch[2]=mix(touch[2],note.black?-3.41:j===0?-.815:-1.107,playing);
      }else{
        if(prep&&j===prep.finger){
          const dx=prep.k.x-touch[0],near=1-smooth((abs(dx)-.87)/1.83);
          const lead=near*(1-smooth((time-prep.at-.32)/.14));
          touch[0]+=clamp(dx,-1.03,1.03)*lead;
          touch[1]=mix(touch[1],prep.k.black?1.09:.55,lead);
          touch[2]=mix(touch[2],prep.k.black?-3.41:j===0?-.815:-1.107,lead);
        }
        if(touch[2]< -2.13)touch[1]=max(touch[1],1.041);
        if(!reduced&&departing){
          const last=rig.released,p=rig.pressure*(1-smooth((time-rig.freeAt)/.065))*
            (1-smooth((abs(touch[0]-last.x)-1.4)/.8));
          touch[0]=mix(touch[0],last.x,p);
          touch[1]=mix(touch[1],(last.black?.796:.184)-last.depth*.452*(last.black?.64:.881),p);
          touch[2]=mix(touch[2],last.black?-3.41:j===0?-.815:-1.107,p);
        }
      }
      const base=pt(a,j===0?-.52:-.046*abs(j-2),j===0?1.491:j===4?.429:0);
      const arc=j===0?.245+.14*lift:.866+sin(j*1.74)*.132-.22*playing+.27*neighbour+
        .176*lift-.169*travel-.117*rig.dx*sin(j*1.45);
      const bend=(r,dy,rz)=>[mix(base[0],touch[0],r)+side*.033,mix(base[1],touch[1],r)+dy,mix(base[2],touch[2],r)+rz];
      const p1=bend(.442,arc,-.097),p2=bend(.812,arc*.913,-.182);
      const width=j===0?.383:j===4?.284:.333;
      const joints=[base,p1,p2,touch];
      for(let l=0;l<3;l++){
        const A=joints[l],B=joints[l+1],r=width*(1-.112*l);
        const outer=[A[0]+r*.866,A[1],A[2]],inner=[A[0]-r*.866,A[1],A[2]];
        axis(FLUTE,inner,outer,[[0,r*.734],[.204,r*.956],[.81,r*.956],[1,r*.734]],13);
        const dir=C.X>A[0]?1:-1;
        rod(BRASS,[A[0]+dir*r*.762,A[1],A[2]],[A[0]+dir*r*.989,A[1],A[2]],r*.5,12);
        rod(VOID,[A[0]+dir*r*.922,A[1],A[2]],[A[0]+dir*r*.997,A[1],A[2]],r*.204,8);
        axis(BONE,A,B,[[.064,r*.685],[.146,r*.956],[.41,r],[.782,r*.933],[.924,r*.713]],14,.885);
        if(l<2)axis(BRASS,A,B,[[.709,r*.968],[.756,r*.962]],14,.879);
        const gap=clamp(B[1]-.18,0,2.4);
        cast(B[0]+.061+.15*gap,B[2]-.084-.058*gap,.36+.46*gap,.48+.4*gap,.43*open/(1+.58*gap));
      }
      const foot=[touch[0],touch[1]-.183,touch[2]-.041];
      axis(PAD,[touch[0],touch[1]+.183,touch[2]],foot,[[0,.146],[.28,.222],[.769,.22],[1,.174]],12);
      if(playing>0){
        // The baked shadow map follows resting keys. Under a moving pad,
        // shade only the depressed surface, using its current depth.
        const [u,v,scale]=project(...foot),radius=scale*F.scale*.46;
        const x0=max(0,floor(u*F.scale-radius)),x1=min(F.W,u*F.scale+radius);
        const y0=max(0,floor(v*F.scale-radius)),y1=min(F.H,v*F.scale+radius);
        for(let iy=y0;iy<y1;iy++){
          const sy=C.cy-(iy+.5)/F.scale,q=C.v*C.f+C.u*sy;
          for(let ix=x0,p=iy*F.W+x0;ix<x1;ix++,p++){
            const d=F.depth[p],dy=C.Y+(C.v*sy-C.u*C.f)/d-foot[1];
            if(abs(dy)>.067)continue;
            const sx=(ix+.5)/F.scale-C.cx;
            const dx=C.X+(C.a*sx-C.b*q)/d-foot[0],dz=C.Z-(C.b*sx+C.a*q)/d-foot[2];
            const f=1-7.85*dx*dx-5.7*dz*dz;
            if(f<=0)continue;
            const t=1/(1+2.89*playing*f*f),rgb=F.pixels[p];
            F.pixels[p]=0xff000000|((rgb&255)*t)|((rgb>>>8&255)*t<<8)|((rgb>>>16&255)*t<<16);
          }
        }
      }
    }
  }

  const nearest=Float32Array.from({length:5400},(_,j)=>{
    const x=j*.01-27;let dist=50;
    for(const k of blacks)dist=min(dist,abs(k.x-x));
    return dist;
  });
  const color=(r,g,b)=>0xff000000|(min(255,max(0,b))<<16)|(min(255,max(0,g))<<8)|min(255,max(0,r));
  function light(p,ix,iy){
    const stamp=F.mat[p],m=stamp>>>24,depth=F.depth[p],n=noise[(p+ix*19)&65535];
    const {cx,cy,a,b,f,u,v,X,Y,Z}=C;
    const sx=(ix+.5)/F.scale-cx,sy=cy-(iy+.5)/F.scale;
    const falloff=1-.261*(sx/w)**2-.382*(sy/h)**2;
    if(!depth||!stamp){
      const t=small?.54:1.04-abs(sx)/771;
      const seam=abs((sy+258)*.012-round((sy+258)*.012));
      const plank=7+22*t+3*n+(C.side?0:1.7*noise[iy&65535]-9/(1+2300*seam*seam));
      return color(plank*1.17,plank,plank*.927);
    }
    const nx=((stamp>>>16&255)-127)/127,ny=((stamp>>>8&255)-127)/127,nz=((stamp&255)-127)/127;
    const q=v*f+u*sy,x=X+(a*sx-b*q)/depth,y=Y+(v*sy-u*f)/depth,z=Z+(-b*sx-a*q)/depth;
    const lightX=-.34*(C.side||1),eye=max(.01,nx*b*v+ny*u+nz*a*v);
    const diffuse=max(0,nx*lightX+ny*.783+nz*.52);
    const softness=.902+.132*max(0,1-abs(x+5)*.064);
    const base=palette[m];let k=.319+.732*diffuse,g=0,shine=0,warm=0;
    const top=ny>.863;
    if(m===IVORY||m===EBONY){
      const front=abs(nz)>.92;
      const reflection=1/(1+((x+4.5)*(C.side?.14:.093))**2);
      if(m===IVORY){
        const edge=abs(x-round(x));
        const di=nearest[clamp(floor(2700+x*100),0,5399)];
        const da=max(0,di-.264),db=max(0,z+2.18);
        k=top?.921+.087*reflection:front?.493+.107*(y+.8):.314+.381*diffuse;
        if(top){
          k-=.48/(1+23*da*da+18*db*db);
          k-=.15/(1+168*da*da+177*db*db);
          k-=.168/max(1,(z+6.46)*3.1+1);
          k-=.17/(1+6397*edge*edge);
          if(edge<.061&&edge>.035)shine+=8;
          if(z>-.112)shine+=13;
          // A broad window reflection recedes along the ivory at oblique angles.
          const angle=(Y-y)*depth/f;
          const stripe=1/(1+((angle-.43-.055*z)*12)**2);
          k-=.045*(1-reflection);
          shine+=13*reflection/(1+9*(z+1.46)**2)+stripe*(11+13*reflection);
        }else if(!front&&ny>0)shine=74*(.31+.64*reflection)*ny;
        g=n*3;warm=-1.52;
      }else{
        const edge=nearest[clamp(floor(2700+x*100),0,5399)];
        const side=1/(1+2100*(edge-.238)**2),bevel=clamp((-z-2.16)/.259,0,1);
        k=top?.65+.21*reflection:.35;
        if(top){
          const window=1/(1+.43*(z+5.51)**2);
          shine=2+reflection*(10*window+side*22)+6*side;
        }else if(nz>.42){
          const band=1/(1+((bevel-.878)*6)**2);
          shine=4+bevel*(8+9*reflection)+band*(15+26*reflection)+side*7;
          if(ny>.54)shine+=18+41*reflection;
          warm=-.62;
        }else if(abs(nx)>.936)shine=2+5.64*max(0,y)+2.71*reflection;
        g=n*2.35;warm-=1.4;
      }
    }else if(m===BEECH||m===WALNUT||m===FLUTE||m===SLAT){
      const grain=x+(z*.024+y*.016)*sin(x*1.56-.551)+.018*sin(z*1.51+x*4.44)+.042*sin(y*1.44+z*.743+x);
      const line=floor(595*grain);
      const broad=noise[floor(grain*23)&65535],fine=noise[line&65535];
      g=5*n+6*broad+9*fine+4.11*sin(grain*86+sin(54*grain)+y*2.24);
      k=.311+.752*diffuse+.087*max(0,nz);
      shine=9*diffuse*diffuse;
      const key=keys[F.group[p]-1];
      if(m===SLAT&&key){
        const pin=key.axis*.956;
        let l=pin-.281,r=pin+.281;
        if(z> -8.84){
          const f=clamp((z+8.84)/2.42,0,1);
          l=mix(l,key.left,f);r=mix(r,key.right,f);
        }else if(z< -10.06){
          const f=clamp((-10.06-z)/3.46,0,1);
          l=mix(l,key.axis-.294,f);r=mix(r,key.axis+.294,f);
        }
        const u=x-l,v=r-x,edge=1/(1+u*u*463),shade=1/(1+v*v*424);
        k*=.99-.418*edge-.552*shade;
        k*=.996-.247*smooth((-z-9.89)/3.30)-.165*smooth((z+7.53)/1.29);
        k*=.95+.087*noise[(key.i*2671)&65535]+(key.black?.044:0);
        k*=1-.15/(1+((z+10.06)*11)**2)-.08/(1+((z+8.78)*17)**2);
        shine+=11/(1+(u-.079)**2*1248);
        if(y<-.06)k*=.64;
      }else if(y<1.38)k*=.793;
      else if(y<7.5){
        k*=.956-.20*smooth((-z-13.25)/1.82);
        if(m===BEECH&&y>4.5&&y<6.57&&key){
          const lift=animated?key.depth:0,dx=x-key.axis,dy=y-5.52-.35*lift;
          const edge=1/(1+528*(abs(dx)-.242)**2);
          k*=.977+.09*dy-.269*edge+.086*lift;
          k+=.079*noise[(key.i*2671)&65535];
          shine+=10/(1+946*(dx+.155)**2);
        }
      }else k*=m===WALNUT?.687:1.048;
      if(abs(nx)>.842)k*=.682;
      k+=.039*noise[floor(44.66+x/.59)&65535];
      if(m===WALNUT||m===FLUTE)k*=.878;
    }else if(m===BRASS||m===STEEL||m===WIRE||m===PIN||m===COIL||m===RAIL){
      const facing=ny*.747+nz*.551+nx*lightX;
      const window=1/(1+((facing-.896)*16)**2);
      const edge=1/(1+((ny-.49)*16)**2);
      const band=1/(1+((ny+.32)*29)**2);
      const reflect=.55+.427/(1+.037*(x+5)**2);
      k=.251+.414*diffuse+.356*window+.225*edge;
      shine=reflect*(131*window+76*edge+49*band)+10*max(0,1-eye);
      if(m===WIRE||m===COIL){k*=.49;shine*=.364;}
      else if(m===STEEL||m===PIN){k*=.817;shine*=.782;}
      else if(m===RAIL){shine*=.579;k*=.75;}
      else if(m===BRASS)warm=shine*.14;
      if(y>1.3&&y<8.9&&z< -12.8){
        const lift=animated&&F.group[p]?keys[F.group[p]-1].depth:0;
        k*=.884+.212*lift;
        shine*=.66+.48*lift;
      }
      g=3.73*n;
    }else if(m===TRIM){
      k=.414+.319*diffuse;shine=52/(1+.049*x*x);
    }else if(m===FELT||m===BAIZE||m===RED){
      k=.397+.65*diffuse;g=n*19;
      if(m===FELT){
        const dx=abs(x-keys[F.group[p]-1].axis);
        k=(k+.056*ny)*(y<9?.52:1.024)*(1-.246/(1+642*(dx-.264)**2));
      }
    }else{
      const lk=.928-.172*abs(x/26);
      k=lk*(.584+.467*diffuse);
      if(y< -1.31&&z>-.5&&m!==LACQUER)k*=.47;
      if(m===CASE){
        shine=(12+33*max(0,y/14))/(1+((z+y*.74+2)*.164)**2);
        if(z< -16.6)shine*=.164;
      }else if(m===LACQUER){
        shine=ny>0?13*ny+1.11:2;
        if(abs(nx)>.7)shine+=18/(1+((z+10-y*.39)*.264)**2);
      }
      g=n*2.35;
    }
    if(y>1.3&&z< -16.56&&m!==FELT)k*=.57;
    let light=falloff*softness;
    if(C.side&&!small)light*=min(1.043,max(.652,1.055-.0145*abs(x+6*C.side)));
    if(z> -7.01&&z<11.63&&y<.741&&x> -27.8&&x<27.8){
      const uv=floor((z+8)*16)*896+floor((x+28)*16);
      if(animated)light/=1+shade[uv];
      else {F.loc[F.shadows]=p;F.uv[F.shadows++]=uv;}
    }
    const t=light*k,high=shine*light+g+1.27;
    return color((base>>>16)*t+high+warm,(base>>>8&255)*t+high,(base&255)*t+high-warm);
  }
  // The three cameras have independent, immutable rest poses. Build the next angle
  // in short idle slices. A direct jump can finish an incomplete pose synchronously.
  function* bake(){
    const {W,H}=workspace,N=W*H;
    Object.assign(F,{W,H,scale:W/w,mat:new Uint32Array(N),group:new Uint8Array(N),
      pixels:new Uint32Array(N),depth:new Float32Array(N),rear:new Uint32Array(N),
      rearDepth:new Float32Array(N),under:new Uint8Array(N),shadows:0,
      loc:new Uint32Array(N),uv:new Uint32Array(N),grain:new Int8Array(N)});
    yield* cabinet();
    for(const k of keys){
      action({...k,depth:0,hammer:0,damper:0});
      if((k.i&3)===3)yield;
    }
    const counts=new Uint32Array(89),wav=Float32Array.from({length:max(W,H)},(_,j)=>sin(j*.063)*1.21);
    for(let i=0,p=0;i<H;i++){
      for(let j=0;j<W;j++,p++){
        F.pixels[p]=light(p,j,i);
        counts[F.group[p]]++;
        const u=C.side?i+C.side*j*.31:j+.06*i;
        const g=floor(u*1.84+wav[C.side?j:i]);
        F.grain[p]=floor(4*noise[p&65535]+8.13*noise[g&65535]+4.7*noise[(g>>2)&65535]);
      }
      if((i&3)===3)yield;
    }
    F.loc=F.loc.slice(0,F.shadows);F.uv=F.uv.slice(0,F.shadows);
    F.coverage=keys.map(k=>new Uint32Array(counts[k.i+1]));
    counts.fill(0);
    for(let p=0;p<N;p++){
      const group=F.group[p];if(group)F.coverage[group-1][counts[group]++]=p;
      if((p&131071)===131071)yield;
    }
    // The nearer cheek and far end of each rail fall outside the focal plane.
    const raw=F.pixels.slice(),depth=F.depth,side=C.side&&!small;
    for(let y=2;y<H-2;y++){
      if((y&31)===0)yield;
      for(let x=2,p=y*W+2;x<W-2;x++,p++){
        const d=depth[p],soft=side&&(d<28||d>48);
        const a=raw[p-1],b=raw[p+1],u=raw[p-W],v=raw[p+W],q=raw[p];
        const rb=((q&0xff00ff)*4+(a&0xff00ff)+(b&0xff00ff)+(u&0xff00ff)+(v&0xff00ff))>>>3;
        const g=((q&0xff00)*4+(a&0xff00)+(b&0xff00)+(u&0xff00)+(v&0xff00))>>>3;
        let rgb=(rb&0xff00ff)|(g&0xff00);
        if(soft){
          const j=raw[p-W-1],k=raw[p+W+1],m=raw[p-W+1],n=raw[p+W-1];
          const r=((rgb&0xff00ff)*4+(j&0xff00ff)+(k&0xff00ff)+(m&0xff00ff)+(n&0xff00ff))>>>3;
          const b=((rgb&0xff00)*4+(j&0xff00)+(k&0xff00)+(m&0xff00)+(n&0xff00))>>>3;
          rgb=(r&0xff00ff)|(b&0xff00);
        }
        F.pixels[p]=0xff000000|rgb;
      }
    }
    F.rest=F.pixels;F.restDepth=F.depth;
    F.depth=workspace.depth;F.pixels=workspace.pixels;F.mat=workspace.mat;
    F.dirty=workspace.dirty;F.ready=true;
  }
  function prepare(view,deadline){
    if(!views.has(view))views.set(view,{lens:optics(view),build:bake(),ready:false});
    const oldF=F,oldC=C;
    F=views.get(view);C=F.lens;animated=false;
    const end=deadline?performance.now()+3.4:0;
    while(!F.ready){
      F.build.next();
      if(deadline&&(performance.now()>=end||!deadline.didTimeout&&deadline.timeRemaining()<1))break;
    }
    F=oldF;C=oldC;
    return views.get(view);
  }
  function prewarm(deadline){
    idle=undefined;
    if(!workspace)return;
    const missing=[1,2,0].find(i=>!views.get(i)?.ready);
    if(missing===undefined)return;
    prepare(missing,deadline);
    idle=requestIdleCallback(prewarm,{timeout:60});
  }
  function renderModel(){
    const {W,restDepth,depth,mat,pixels,rest,coverage,dirty,under,rear,rearDepth,loc,uv,grain}=F;
    const visible=rigs[0].open||rigs[1].open;
    const moving=keys.filter(k=>k.depth||k.hammer||k.damper);
    const settled=moving.every(k=>k.down&&k.age>=.151);
    const pose=settled?moving.map(k=>k.i).join(','):null;
    const stable=settled&&pose===workspace.pose;
    if(workspace.time===time||stable&&!visible&&!workspace.hands)return;
    workspace.time=time;workspace.hands=visible;
    animated=true;F.used=0;shade.fill(0);
    const reuse=stable&&moving.length;
    depth.set(reuse?workspace.heldDepth:restDepth);
    pixels.set(reuse?workspace.held:rest);
    if(!reuse&&moving.length){
      for(const k of moving){
        const cover=coverage[k.i];
        for(let j=0;j<cover.length;j++){
          const p=cover[j],other=keys[under[p]-1];
          if(rear[p]&&(!other||!(other.depth||other.hammer||other.damper))){
            mat[p]=rear[p];F.group[p]=under[p];depth[p]=rearDepth[p];dirty[F.used++]=p;
          }else{
            depth[p]=0;pixels[p]=0xff101419;
          }
        }
      }
      for(const k of moving)action(k);
      for(let j=0;j<F.used;j++){
        const p=dirty[j];
        pixels[p]=light(p,p%W,floor(p/W));mat[p]=0;
      }
      if(settled){
        workspace.heldDepth.set(depth);workspace.held.set(pixels);
      }
    }
    workspace.pose=pose;
    if(visible){
      F.used=0;paintingHands=true;hand(rigs[0]);hand(rigs[1]);paintingHands=false;
      for(let j=0;j<loc.length;j++){
        const shadow=shade[uv[j]];
        if(shadow<=0)continue;
        const p=loc[j],t=1/(1+shadow),rgb=pixels[p];
        pixels[p]=0xff000000|((rgb&255)*t)|((rgb>>>8&255)*t<<8)|((rgb>>>16&255)*t<<16);
      }
      for(let j=0;j<F.used;j++){
        const p=dirty[j],c=mat[p],m=(c>>>24)&127;
        const t=m===BONE||m===GLOVE||m===FLUTE?grain[p]:floor(noise[p&65535]*4);
        pixels[p]=0xff000000|(c+t*65793);mat[p]=0;
      }
    }
    workspace.ctx.putImageData(workspace.image,0,0);
  }
  function model(c){
    if(!workspace){
      const W=small?736:1536,H=round(h*W/w),N=W*H;
      const layer=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(W,H):
        typeof document!=='undefined'?document.createElement('canvas'):new c.canvas.constructor(W,H);
      layer.width=W;layer.height=H;
      const ctx=layer.getContext('2d',{alpha:false,willReadFrequently:true}),image=ctx.createImageData(W,H);
      workspace={W,H,w,position,layer,ctx,image,pixels:new Uint32Array(image.data.buffer),
        mat:new Uint32Array(N),depth:new Float32Array(N),dirty:new Uint32Array(N),
        heldDepth:new Float32Array(N),held:new Uint32Array(N)};
    }
    if(!frame){
      frame=F=prepare(s.view);
      workspace.time=-1;workspace.pose=null;
      if(idle===undefined&&typeof requestIdleCallback==='function')
        idle=requestIdleCallback(prewarm,{timeout:65});
    }
    renderModel();
    c.drawImage(workspace.layer,0,0,w,h);
    if(C.side&&!small){
      if(!F.vignette){
        const x=640-C.side*128;
        F.vignette=c.createRadialGradient(x,272,95,x,272,791);
        F.vignette.addColorStop(0,'rgba(249,194,133,.023)');
        F.vignette.addColorStop(.59,'rgba(48,22,17,.025)');
        F.vignette.addColorStop(1,'rgba(9,8,11,.485)');
      }
      c.fillStyle=F.vignette;c.fillRect(0,0,w,h);
    }
  }

  // The transport stays in the dark cheek of the cabinet. On a phone the action fills
  // the top of the frame and the octave selector sits below the player's thumbs.
  function controls(){
    const left=s.view===2?1011:27,top=s.view===1,all=[];
    function add(id,x,y,w,h){all.push({id,x,y,w,h});}
    for(let i=0;i<3;i++)add(String(i),small?16+60*i:left+74*i,small?12:19,small?60:74,46);
    const x=small?205:top?1008:left,y=small?12:top?19:76;
    add('mute',x,y,51,46);add('hands',x+55,y,53,46);add('test',x+116,y,small?95:110,46);
    if(s.mode==='miss'||s.mode==='won'||s.mode==='test'&&s.step===2){
      const kind=s.mode==='miss'?'reset':s.mode==='won'?'free':'clamp';
      add(kind,small?294:top?1041:left,small?720:top?636:219,small?115:135,47);
    }
    if(small&&s.mode==='free'){
      add('prev',19,710,64,56);add('next',347,710,64,56);
    }
    return all;
  }
  function buttonAt(p){
    return controls().find(b=>p.x>=b.x&&p.x<b.x+b.w&&p.y>=b.y&&p.y<b.y+b.h)?.id;
  }
  function control(id){
    const b=controls().find(b=>b.id===String(id));
    return b?[b.x+b.w*.5,b.y+b.h*.5]:null;
  }
  function goal(){
    if(s.mode==='miss')return s.error;
    if(s.mode==='won')return '三项通过，可以自由试音了';
    if(s.mode==='free')return '按住琴键，左右滑奏';
    if(s.step===0)return '轻按 D4，再松开';
    if(s.step===1)return s.progress===1?'松开 D♯4':'按住 D♯4，等一圈走完';
    if(!s.progress)return '按住 C4 或用夹具固定';
    if(s.progress<.66)return '保持 C4，再按住 G4';
    if(s.progress<1)return '保持 C4，先松 G4';
    return '现在松开 C4';
  }
  function describe(){
    const active=(handoff?keys.filter(k=>k.depth>.62):s.held.map(i=>keys[i])).map(k=>k.name).join('、'),note=keys[s.released];
    return titles[s.view]+'。'+(s.muted?'静音。':s.audio==='unavailable'?'当前设备无声。':'')+
      (s.hands?'':'已收起指架。')+(s.mode==='test'?'校验 '+(s.step+1)+'/3。':'')+
      (active?'按住 '+active+'，制音器已抬起。':note?note.name+' 已松开。':'')+goal()+'。';
  }
  function halo(c,x,y,r,t){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'rgba(255,215,146,'+t+')');g.addColorStop(1,'rgba(243,156,56,0)');
    oval(c,x,y,r,r,g);
  }
  function highlights(c){
    const target=s.mode==='test'||s.mode==='miss'?goalKey():-1;
    for(const k of keys){
      if(!k.down&&k.releaseAge>.63)continue;
      const held=k.down||handoff&&k.depth>.62;
      const t=held?1:1-smooth(k.releaseAge/(small?.24:.63));
      if(!t)continue;
      const [x,y,a]=project(k.axis,11.63-.23*k.hammer,-15.58-1.229*k.hammer);
      if(k.vibration>.006&&!reduced){
        c.save();c.globalCompositeOperation='lighter';
        halo(c,x,y,a*1.07,k.vibration*.43);
        if(s.view!==1){
          const u=project(k.axis,8.52,-15.07);
          const z=project(k.axis,6.54,-15.07);
          const dx=k.vibration*a*.12*sin(k.age*88);
          c.beginPath();c.moveTo(u[0],u[1]);c.quadraticCurveTo((u[0]+z[0])/2+dx,(u[1]+z[1])/2,z[0],z[1]);
          c.lineWidth=.85;c.strokeStyle='rgba(236,187,115,'+(.66*k.vibration)+')';c.stroke();
        }
        c.restore();
      }
      const [pinX,pinY]=project(k.axis*.956,(k.black?.482:.35)+.12,k.black?-9.078:-9.798);
      c.save();c.globalAlpha=t;halo(c,pinX,pinY,13,.44);
      oval(c,pinX,pinY,2.88,2.34,'#ffe2a6');c.restore();
      // On the phone, put the inlay on the unobstructed length of the key
      // behind the pad. The two rows leave room for adjacent black and white labels.
      const rear=!small&&C.side;
      const nose=small?(k.black?-4.84:-2.83):rear?-7.63:k.black?-2.25:.024;
      const rise=small?(k.black?.613:.017)-k.depth*.452*(1+nose/9.3):
        rear?(k.black?.142:0)+.136-k.depth*.067:k.black?.317-k.depth*.339:-.193-k.depth*.452;
      const half=small?.208:rear?.215:k.black?.227:.388;
      const mid=rear?(k.axis*.956+(k.left+k.right)*.5)*.5:k.x;
      const [X,Y]=project(mid,rise,nose);
      if(X<0||Y<0||X>=w||Y>=h)continue;
      const [lx,ly]=project(mid-half,rise,nose),[rx,ry]=project(mid+half,rise,nose);
      const tone=s.mode==='miss'&&wrong===k.i?'#ffa28a':held?'#ffe19a':'#bde5ca';
      c.save();c.globalAlpha=t;
      halo(c,X,Y,held?16:12,held?.51:.23);
      path(c,[lx,ly,rx,ry],'#38210aa6',small?6.6:5);
      path(c,[lx,ly,rx,ry],tone,small?3.9:2.6);
      const pair=rear&&held&&s.mode==='free'&&s.held.length===2;
      if((small||pair)&&k.i!==target&&X>14&&X<w-14&&(held||!s.held.length&&s.released===k.i)){
        const width=k.black?36:30;
        // Label the two exposed pins when the nearer hand hides the keytops.
        const [u,v]=pair?[pinX,pinY-19]:project(mid,rise,nose-(C.side?1.31:.72));
        const dx=pair&&s.held[1]-s.held[0]<5?(k.i===s.held[0]?-19:19):0;
        const cx=clamp(u+dx,width*.5+2,w-width*.5-2);
        path(c,pair?[pinX,pinY,cx,v]:[X,Y,cx,v],tone,1.64);
        box(c,cx-width*.5,v-10.5,width,21,6,'#21160ff7',tone,1.28);
        label(c,k.name,cx,v+.2,13,tone,710,'center');
      }
      c.restore();
    }
    if(s.mode==='won'&&flash>0){
      const [x,y]=pinPoint(43),text=clampCompleted?'G4 已松开  ·  C4 夹具已松开':'先松 G4  ·  后松 C4';
      const span=clampCompleted?228:169;
      c.save();c.globalAlpha=min(1,flash*3);
      box(c,x-span*.5,y-18,span,36,18,'#16251ff5','#bfe6bc',1.45);
      label(c,text,x,y,15,'#daf1c9',620,'center');
      c.restore();
    }
    if(target<0)return;
    const [x,y]=pinPoint(target);
    const [tx,ty]=point(target,keys[target].black?-2.99:-.67);
    const [mx,my]=point(target,-6.06);
    const gold='#ffd991',r=keys[target].black?24:small?22:21;
    c.save();
    path(c,[x,y,mx,my],'#44220aab',4.25);
    path(c,[x,y,mx,my],gold,1.8);
    halo(c,x,y,49,.46);
    const instruction=s.mode==='miss'?'重试':s.step===0?'轻按':s.step===1?s.progress===1?'松开':'按住':
      s.progress===0?'按住':s.progress<.66?'再按':s.progress<1?'先松':'再松';
    const dir=x>w-100||s.step===2&&s.progress===1?-1:1;
    box(c,dir>0?x:x-r-52,y-16.5,r+52,33,16.5,'#2d1f13f6',gold,1.1);
    label(c,instruction,x+dir*(r+25),y+.24,15,gold,610,'center');
    oval(c,x,y,r,r,'#24190efc',gold,1.74);
    if(s.step===1){
      oval(c,x,y,r+5,r+5,null,'#3f2d20ba',4);
      if(s.progress>0){
        c.beginPath();c.arc(x,y,r+5,-PI*.5,-PI*.5+tau*s.progress);
        c.lineWidth=4;c.strokeStyle=gold;c.stroke();
      }
    }
    label(c,keys[target].name,x,y+.5,keys[target].black?14:18,gold,710,'center');
    if(!keys[target].down){
      halo(c,tx,ty,24,.82);
      oval(c,tx,ty,9,9,'#301908cf',gold,2.4);
      oval(c,tx,ty,3.8,3.8,gold);
    }
    if(s.mode==='test'&&s.step===2&&s.progress===1){
      const [a,b]=pinPoint(46);
      box(c,a-30,b-13,60,26,13,'#192b21ee','#bde5ca',1.3);
      label(c,'G4 已松',a,b,13,'#d7f0d7',600,'center');
    }
    if(wrong>=0&&flash>0&&wrong!==target){
      const [a,b]=point(wrong);
      c.globalAlpha=min(1,flash*3);
      oval(c,a,b,13,13,'#6a221a','#ed9c7c',2);
      path(c,[a-4,b-4,a+4,b+4],'#ffe7c0',2);
      path(c,[a-4,b+4,a+4,b-4],'#ffe7c0',2);
    }
    c.restore();
  }
  function panel(c){
    const top=s.view===1,gold='#f4ce90',dim='#c2b9ae',white='#f6ede1';
    const side=s.view===2?1011:27;
    if(small){
      c.fillStyle=ramp(c,0,85,['#100e0dfc','#100e0de8','#100e0d00']);c.fillRect(0,0,w,85);
      c.fillStyle=ramp(c,661,151,['#110f0d00','#110f0df2','#110f0d']);c.fillRect(0,661,w,151);
    }else if(top&&s.mode!=='free'){
      c.fillStyle=ramp(c,568,152,['#100e0d00','#100e0dcc']);c.fillRect(0,568,w,152);
    }
    const l=small?16:side,t=small?12:19;
    box(c,l,t,small?180:222,46,23,'#161412d7','#fcdfad41',1);
    for(const b of controls()){
      const {id,x,y,w:width,h:height}=b;
      const X=x+width/2,Y=y+height/2;
      if(id==='0'||id==='1'||id==='2'){
        const active=+id===s.view;
        if(active)box(c,x+3,y+3,width-6,height-6,21,'#edcd9c');
        label(c,titles[+id],X,Y+.5,small?15:16,active?'#2d1f15':dim,active?650:510,'center');
      }else if(id==='hands'||id==='mute'){
        const on=id==='mute'?(!s.muted&&s.audio!=='unavailable'):s.hands;
        const col=on?white:'#c4a784';
        oval(c,X,Y,21.5,21.5,'#181410ec',on?'#fcdfad54':'#f1bc6c76',1);
        c.save();c.translate(X,Y);
        if(id==='mute'){
          path(c,[-10,-3,-6,-3,-1,-8,-1,8,-6,3,-10,3,-10,-3],col,1.65);
          if(on)for(const d of [5,9.5]){
            c.beginPath();c.arc(-.4,0,d,-.79,.79);c.strokeStyle=col;c.lineWidth=1.65;c.stroke();
          }else{
            path(c,[4,-3,10,3],col,1.8);path(c,[10,-3,4,3],col,1.8);
          }
        }else{
          path(c,[-6,6,-10,-2,-8,-4,-5,-1,-5,-8,-2,-9,-2,-4,-2,-10,1,-10,1,-4,1,-8,4,-8,4,-3,4,-6,7,-6,7,3,4,8,-3,8,-6,6],col,1.52);
          if(!on)path(c,[-11,10,10,-10],col,1.7);
        }
        c.restore();
      }else if(id==='prev'||id==='next'){
        const dir=id==='prev'?-1:1,off=s.octave*dir===3;
        box(c,x+2,y+5,width-4,height-10,23,'#1c1814',off?'#685847':'#f1be7a70');
        path(c,[X-2*dir,Y-6,X+4*dir,Y,X-2*dir,Y+6],off?'#605749':gold,2.1);
      }else{
        const text=id==='test'?s.mode==='free'?'校验琴键':s.mode==='won'?'再试一次':'退出校验':
          id==='clamp'?s.clamp?'松开夹具':'夹住 C4':id==='reset'?'重试本项':'自由试音';
        const chosen=id==='clamp'&&s.clamp||id==='reset';
        box(c,x,y+1,width,height-2,23,chosen?gold:'#201a14ef','#e5b97788',1.25);
        label(c,text,X,Y,small?15:17,chosen?'#311d0c':gold,620,'center');
      }
    }
    const playing=(handoff?keys.filter(k=>k.depth>.62):s.held.map(i=>keys[i])).slice(0,4).map(k=>k.name).join('  ');
    const last=keys[s.released],status=s.muted?'静音':s.audio==='unavailable'?'无声':'';
    const x=small?24:top?37:side+7,y=small?717:top?629:162;
    if(s.mode==='free'){
      if(small){
        const note=playing||last?.name||'榉木琴房';
        label(c,note,215,721,21,white,600,'center');
        const physical=playing?'制音器抬起':last?'制音器回落':'';
        const range='C'+(s.octave+4)+' – C'+(s.octave+5);
        label(c,[status,physical,range].filter(Boolean).join(' · '),215,750,14,dim,500,'center');
      }else if(playing||status||last){
        const text=playing||last?.name||'';
        label(c,text,x,y,25,gold,600,'left',printFont);
        const info=[status,playing?'制音器抬起':last?'制音器回落':''].filter(Boolean).join(' · ');
        label(c,info,x,y+29,15.5,dim);
      }
    }else{
      const title=s.mode==='won'?'完成校验':(s.step+1)+' / 3    '+['轻触','持续按住','独立松键'][s.step];
      label(c,title,x,y,small?16:17,s.mode==='miss'?'#ffac91':gold,650);
      label(c,goal(),x,y+31,small?17:18,white,580);
      if(s.step===1&&s.mode==='test'){
        box(c,x,y+57,small?243:186,3,2,'#766044');
        if(s.progress)box(c,x,y+57,(small?243:186)*s.progress,3,2,gold);
      }
    }
  }
  function draw(c){
    c.save();c.lineJoin=c.lineCap='round';
    model(c);highlights(c);panel(c);c.restore();
    painted=true;
  }
  function replay(f){
    replayInput=true;
    const act=(id,i)=>{
      const [x,y]=point(i);down({id,x,y});
    };
    const off=(id,i)=>{
      const [x,y]=point(i);up({id,x,y});
    };
    const tap=id=>{
      const a=control(id);if(!a)return;
      const p={id:7,x:a[0],y:a[1]};down(p);up(p);
    };
    const a=small?36:24,b=small?44:40;
    if(f===16)act(1,a);
    if(f===41)act(2,b);
    if(f===99)off(1,a);
    if(f===119)off(2,b);
    if(f===143)act(1,39);
    if(f>=144&&f<=182){
      const [x,y]=point(39),[u,v]=point(44),t=smooth((f-143)/39);
      move({id:1,x:mix(x,u,t),y:mix(y,v,t)});
    }
    if(f===193)off(1,44);
    if(f===213)tap('test');
    if(f===234)act(1,39);
    if(f===250)off(1,39);
    if(f===279||f===393)tap('reset');
    if(f===293)act(1,41);
    if(f===309)off(1,41);
    if(f===333||f===442)act(1,42);
    if(f===351||f===521)off(1,42);
    if(f===492)tap('1');
    if(f===546)act(1,39);
    if(f===574)act(2,46);
    if(f===607)off(2,46);
    if(f===633)off(1,39);
    if(f===658)tap('free');
    const lo=small?35:18,hi=small?48:64;
    if(f===665)act(1,lo);
    if(f===669)act(2,hi);
    if(f===730)off(1,lo);
    if(f===738)off(2,hi);
    if(f===749)act(1,38);
    if(f===753)act(2,44);
    if(f===827)off(1,38);
    if(f===840)off(2,44);
    if(f===883)act(1,41);
    if(f===925)tap('2');
    if(f===937)act(2,small?46:62);
    if(f===1003)off(1,41);
    if(f===1019)off(2,small?46:62);
    if(f===1049)tap('hands');
    if(f===1051)act(1,small?37:36);
    if(f===1104)off(1,small?37:36);
    if(f===1119)tap('hands');
    if(f===1152)act(1,small?45:53);
    if(f===1176)tap('mute');
    if(f===1236)off(1,small?45:53);
    if(f===1241)tap('hands');
    replayInput=false;
    return f>=1290;
  }
  return {get w(){return w;},get h(){return h;},state:s,resize,draw,describe,down,move,up,
    key,release,blur,attach,tick,replay,point,hit,control,hover};
}
