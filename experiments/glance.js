// A simulated lock screen and a real, local review queue. The two lock-screen
// renderings, the flip card and the undo history all point at the same word ID.
function glance(store,reduced=false){
  const words=[
    ['晨光','chénguāng','morning light','晨光照进来。','Chénguāng zhào jìnlái.','Morning light shines in.'],
    ['月亮','yuèliang','moon','月亮出来了。','Yuèliang chūlái le.','The moon is out.'],
    ['散步','sànbù','to take a walk','我们去散步吧。','Wǒmen qù sànbù ba.','Let’s take a walk.'],
    ['晚风','wǎnfēng','evening breeze','晚风很轻。','Wǎnfēng hěn qīng.','The evening breeze is soft.'],
    ['书店','shūdiàn','bookstore','我在书店。','Wǒ zài shūdiàn.','I’m at the bookstore.'],
    ['小雨','xiǎoyǔ','light rain','外面下着小雨。','Wàimiàn xiàzhe xiǎoyǔ.','It’s drizzling outside.']
  ];
  const all=words.map((_,i)=>i),storage='studies:glance:v1';
  // 0, 1 and 3 are the stored faces. The gloss and example now share
  // one tap, including when restoring an older gloss-only (2) session.
  const levels={0:'点一下看拼音',1:'再点一下看释义',3:'按熟悉程度分拣'};
  const grades=['再练','有印象','记住了'];
  const s={page:'lock',id:0,queue:[...all],steps:all.map(()=>0),stars:[],history:[],
    get step(){return s.steps[s.id]||0;},get word(){return words[s.id]?.[0]||'';},
    note:'',time:'9:41',date:'12 月 19 日  星期六',local:false};
  let w,h,small,x,top,pw,ph,cw,ch,cardY,plateW,plateY,miniY,rateY,bottom,foot;
  let press,animation,ring,age=reduced?1:0,notice=0,blocked=-1,starNote=false,slide=0,clock=0,live=false,gradeGuard=0;
  const smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u);};
  const out=u=>1-(1-clamp(u,0,1))**3;
  const current=()=>({page:s.page,id:s.id,step:s.step,star:s.stars.includes(s.id),left:s.queue.length});
  const position=()=>s.queue.indexOf(s.id);
  const neighbor=direction=>s.queue[(position()+direction+s.queue.length)%s.queue.length];

  function resize(width){
    const narrow=width<660;
    if(small===narrow)return;
    small=narrow;press=null;slide=0;ring=null;
    w=small?390:480;h=small?764:852;x=w/2;
    top=small?114:209;pw=small?276:260;ph=small?578:550;
    bottom=top+ph;foot=bottom+(small?40:44);
    cw=pw-36;cardY=top+46;ch=ph-(small?138:131);
    plateW=small?358:418;plateY=top+ph*.645;miniY=top+ph*.316;
    rateY=bottom-(small?58:56);
  }
  function notify(message,button=-1){
    s.note=message;notice=message?2.1:0;blocked=button;starNote=false;
  }
  function persist(){
    if(!s.local)return;
    const {page,id,queue,steps,stars,history}=s;
    try{store.setItem(storage,JSON.stringify({page,id,queue,steps,stars,history}));}
    catch{s.local=false;notify('保存失败，进度暂留本页');}
  }
  // Reject inconsistent records once, at the storage boundary. Never overwrite
  // an unreadable saved session with the empty practice deck.
  if(store){
    try{
      const data=store.getItem(storage);
      if(data!=null){
        const saved=JSON.parse(data);
        const ids=list=>Array.isArray(list)&&list.every(n=>all.includes(n))&&new Set(list).size===list.length;
        const {page,id,queue,steps,stars,history}=saved;
        if(!ids(queue)||!ids(stars)||!Array.isArray(steps)||steps.length!==all.length||
          !steps.every(i=>[0,1,2,3].includes(i))||
          !(page==='done'?id===-1&&!queue.length:['lock','study'].includes(page)&&queue.includes(id))||
          !Array.isArray(history)||history.length>24||!history.every(entry=>ids(entry.queue)&&
            entry.queue.includes(entry.id)&&[0,1,2].includes(entry.grade)))throw Error();
        Object.assign(s,{page,id,queue,steps:steps.map(i=>i===2?3:i),stars,history});
        age=1;
      }
      s.local=true;
    }catch{notify('未能读取进度，本次暂存');}
  }
  function updateClock(){
    const d=new Date(),date=(d.getMonth()+1)+' 月 '+d.getDate()+' 日  星期'+'日一二三四五六'[d.getDay()];
    const time=d.getHours()+':'+String(d.getMinutes()).padStart(2,'0');
    if(date===s.date&&time===s.time)return false;
    s.date=date;s.time=time;
    return s.page==='lock';
  }
  function attach(canvas,paint){
    if(store===null)return;
    live=true;updateClock();
    const doc=canvas.ownerDocument;
    // A real visibility change refreshes only the clock. Reading progress
    // stays where the learner left it, even on an already-open card.
    const resume=()=>{if(!doc.hidden&&updateClock())paint();};
    doc.addEventListener('visibilitychange',resume);
    return ()=>{live=false;doc.removeEventListener('visibilitychange',resume);};
  }
  function animate(kind,duration,dir=1){
    animation=reduced?null:{kind,from:current(),duration,dir,t:0,start:slide};
  }
  function command(name){
    const hadHint=blocked>=0;
    notify('');
    const lock=s.page==='lock',study=s.page==='study';
    if(name==='prev'||name==='next'){
      if(!lock)return false;
      if(s.queue.length===1){notify('本轮只剩这一个词');return true;}
      const dir=name==='prev'?-1:1;
      animate('cycle',slide ? .18 : .23,dir);
      s.id=neighbor(dir);
    }else if(name==='open'&&lock){
      animate('open',.60);
      s.page='study';age=1;
    }else if(name==='back'&&study){
      animate('back',.32);
      s.page='lock';age=1;if(live)updateClock();
    }else if((name==='reveal'||name==='hide')&&study){
      if(name==='hide'&&!s.step)return command('back');
      if(name==='reveal'&&s.step===3){notify('请选择下方的熟悉程度');return true;}
      animate('reveal',.23);
      if(animation)animation.suppress=hadHint;
      s.steps[s.id]=name==='reveal'?(s.step?3:1):(s.step===3?1:0);
    }else if(name==='star'&&study){
      const index=s.stars.indexOf(s.id);
      if(index===-1)s.stars.push(s.id);
      else s.stars.splice(index,1);
      notify(index===-1?'已收藏「'+s.word+'」':'已取消收藏');
      starNote=true;
    }else if(name.startsWith('grade')&&study){
      const grade=Number(name.slice(-1));
      if(s.step!==3){ring=null;notify(s.step?'请先查看释义':'请先查看拼音',grade);return true;}
      // Returning to a previously revealed word must not let a second tap
      // on the same rating button mark it as learned by accident.
      if(gradeGuard>0){notify('已切换到「'+s.word+'」');return true;}
      animate('rate',.3);
      s.history.push({queue:[...s.queue],id:s.id,grade});
      if(s.history.length>24)s.history.shift();
      s.queue.splice(position(),1);
      if(grade<2)s.queue.splice(grade===0?1:3,0,s.id);
      s.steps[s.id]=0;
      s.id=s.queue[0]??-1;
      if(s.id===-1)s.page='done';
      gradeGuard=s.step===3 ? .32 : 0;
    }else if(name==='undo'){
      const prior=s.history.pop();
      if(!prior){notify('还没有可以撤销的评价');return true;}
      animate(lock?'open':'rate',lock ? .38 : .3,-1);
      gradeGuard=0;
      s.queue=prior.queue;s.id=prior.id;s.page='study';s.steps[s.id]=3;
      notify('已恢复「'+s.word+'」');
    }else if(name==='restart'&&s.page==='done'){
      animate('back',.32);
      s.queue=[...all];s.steps.fill(0);s.id=0;s.history=[];s.page='lock';age=1;
      if(live)updateClock();
    }else return false;
    persist();
    return true;
  }
  function hit({x:px,y:py}){
    const dx=px-x,a=Math.abs(dx);
    if(s.page!=='lock'&&s.history.length&&Math.abs(py-foot)<26&&dx>=0&&dx<=96)return 'undo';
    if(s.page==='lock'){
      if(a<=plateW/2&&Math.abs(py-plateY)<=66)return 'open';
      if(a>pw/2||py<top||py>bottom)return '';
      if(Math.abs(py-(bottom-54))<29&&a>pw/2-70)return dx<0?'prev':'next';
      return Math.abs(py-miniY)<53?'open':'swipe';
    }
    if(a>pw/2-4)return '';
    if(s.page==='done')return Math.abs(py-(cardY+ch-40))<32?'restart':'';
    if(Math.abs(py-rateY)<=27)return 'grade'+clamp(Math.floor(dx/(cw/3)+1.5),0,2);
    if(py<cardY-6||py>cardY+ch+2)return '';
    if(py<cardY+54&&a>cw/2-68)return dx<0?'star':'back';
    return 'reveal';
  }
  function down(p){
    if(press)return false;
    const name=hit(p);
    if(!name)return false;
    press={...p,name,dx:0,dy:0};
    return true;
  }
  function move(p){
    if(!press||p.id!==press.id)return false;
    press.dx=p.x-press.x;press.dy=p.y-press.y;
    if(s.page==='lock'&&['open','swipe'].includes(press.name)&&Math.abs(press.dx)>Math.abs(press.dy)){
      slide=clamp(press.dx/(plateW*.55),-.95,.95);
    }else slide=0;
    return true;
  }
  function up(p,cancelled=false){
    if(!press||p.id!==press.id)return false;
    if(p.x!=null)move(p);
    const {name,dx,dy}=press;
    press=null;
    if(slide&&(cancelled||Math.abs(slide)<=.24)&&Math.abs(dx)>=15&&s.queue.length>1){
      animate('settle',.17);
    }else if(!cancelled&&p.x!=null){
      if(Math.abs(slide)>.24)command(slide>0?'prev':'next');
      else if(Math.hypot(dx,dy)<15&&hit(p)===name&&name!=='swipe'){
        if(!reduced){
          const open=name==='open';
          ring={x:open?x-24:p.x,y:open?miniY:p.y,t:0};
        }
        command(name);
      }
    }
    slide=0;
    return true;
  }
  function blur(){
    press=animation=ring=null;slide=0;age=1;
  }
  function key(k,repeat=false,e){
    if(e?.metaKey||e?.ctrlKey||e?.altKey)return false;
    const lock=s.page==='lock',study=s.page==='study';
    let name;
    if(k===' '||k==='Enter')name=lock?'open':study?'reveal':'restart';
    else if(k==='ArrowRight')name=lock?'next':'reveal';
    else if(k==='ArrowLeft'||k==='Backspace')name=lock?'prev':'hide';
    else if(k==='Escape')name='back';
    else if(k.toLowerCase()==='z')name='undo';
    else if(k.toLowerCase()==='b')name='star';
    else if(['1','2','3'].includes(k))name='grade'+(Number(k)-1);
    else return false;
    if(repeat)return true;
    press=null;slide=0;ring=null;
    return command(name);
  }
  function tick(dt){
    gradeGuard=Math.max(0,gradeGuard-dt);
    let paint=false;
    if(live&&(clock+=dt)>1){clock=0;paint=updateClock();}
    if(age<1){age=Math.min(age+dt,1);paint=true;}
    if(animation){animation.t+=dt;if(animation.t>=animation.duration)animation=null;paint=true;}
    if(ring){ring.t+=dt;if(ring.t>.39)ring=null;paint=true;}
    if(notice>0){notice-=dt;if(notice<=0)notify('');paint=true;}
    return paint;
  }
  function describe(){
    const hint=s.page==='lock'?'浏览器锁屏预览，不改变系统锁屏。'+s.time+'。'+words[s.id].slice(0,3).join('，')+'。左右换词，点开练习':
      s.page==='done'?'本轮已完成，收藏 '+s.stars.length+' 词。可再练一轮':
      words[s.id].slice(0,Math.min(3,s.step+1)).join('，')+'。'+(s.step===3?words[s.id].slice(3).join(' ')+' ':'')+levels[s.step]+(s.stars.includes(s.id)?'。已收藏':'');
    return [hint,'本轮剩 '+s.queue.length+' 词',s.history.length?'Z 撤销上次评价':'',s.note].filter(Boolean).join('。');
  }
  const ink='#201a18',muted='#625957',gold='#856011',accent='#ffd544';
  const face='"Avenir Next","PingFang SC","Microsoft YaHei",sans-serif';
  const heading='"PingFang SC","Heiti SC","Microsoft YaHei",sans-serif';
  const heavy='"Arial Rounded MT Bold","Avenir Next","PingFang SC","Microsoft YaHei",sans-serif';
  function type(c,value,cx,cy,size,color,weight=500,align='center',family=face,thicken=0){
    c.fillStyle=color;c.font=weight+' '+size+'px '+family;
    c.textAlign=align;c.textBaseline='middle';
    // Centre actual ink, including the CJK fallback used for the big word.
    if(size>=20){
      const metric=c.measureText(value);
      cy+=(metric.actualBoundingBoxAscent-metric.actualBoundingBoxDescent)*.5;
    }
    c.fillText(value,cx,cy);
    if(thicken){c.lineWidth=thicken;c.strokeStyle=color;c.strokeText(value,cx,cy);}
  }
  function shade(c,amount,dy,color){
    // Canvas shadows use device pixels even after scaling the enclosing stage.
    const scale=c.getTransform().a;
    c.shadowColor=color;c.shadowBlur=amount*scale;c.shadowOffsetY=dy*scale;
  }
  function symbol(c,kind,cx,cy,color,scale=1,fill=''){
    c.save();c.translate(cx,cy);c.scale(scale,scale);
    c.strokeStyle=color;c.lineWidth=1.65;
    if(kind==='star'){
      path(c,[-6,-8,6,-8,6,9,0,5,-6,9,-6,-8],color,1.65,fill);
    }else if(kind==='undo'){
      path(c,[-3,-7,-8,-2,-3,3],color,1.8);
      c.beginPath();c.moveTo(-8,-2);c.lineTo(2,-2);c.bezierCurveTo(10,-2,10,8,2,8);c.lineTo(-2,8);c.stroke();
    }else{
      const d=kind==='prev'?-1:1;
      path(c,[-d*2.7,-6,d*3.3,0,-d*2.7,6],color,2);
    }
    c.restore();
  }
  function background(c){
    c.fillStyle='#fffbf2';c.fillRect(0,0,w,h);
    for(const [cx,cy,r,start,mid] of [[w*.14,h*.08,w*.78,'#ffe491','#fff0c4'],[w*.91,h*.91,w*.85,'#ffeaa7','#fff2c9']]){
      const g=c.createRadialGradient(cx,cy,1,cx,cy,r);
      g.addColorStop(0,start);g.addColorStop(.51,mid);g.addColorStop(1,'#fffaef00');
      c.fillStyle=g;c.fillRect(0,0,w,h);
    }
  }
  function headline(v){
    if(v.page==='lock')return v.step?['上次读到这里','点开接着练','接着练']:
      ['点开锁屏上的生词','试着读一读','锁屏上的生词'];
    if(v.page==='done')return ['这一轮的词','全记住了','全记住了'];
    if(!v.step)return ['这个词','你会读吗？','会读'];
    if(v.step===1)return ['读出声调','想想它的意思','意思'];
    return ['记住了吗？','选一项，继续','选一项'];
  }
  function title(c,v,alpha,offset){
    if(alpha<=0)return;
    const [a,b,mark]=headline(v),size=small?29:35;
    c.save();c.globalAlpha*=alpha;c.font='600 '+size+'px '+heading;
    for(const [i,text] of [a,b].entries()){
      const y=(small?34:108)+i*(small?40:46)+offset,j=text.indexOf(mark);
      const cx=x+(text.endsWith('？')?size*.16:0);
      if(j>=0){
        const left=cx-c.measureText(text).width/2+c.measureText(text.slice(0,j)).width-3;
        const right=left+c.measureText(mark).width+6,base=y+size*.12;
        path(c,[left,base+1,right-1,base-1,right,base+size*.44,left+1,base+size*.48],null,0,accent);
      }
      type(c,text,cx,y,size,ink,600,'center',heading,1.1);
    }
    c.restore();
  }
  // Keep the whole word under the finger. Only a committed swipe swaps
  // the text, bookmark and position dot, together at the dimmest frame.
  function preview(v){
    const a=animation;
    if(reduced||s.queue.length===1)return v;
    if(slide)return {...v,shift:slide};
    if(a?.kind==='settle')return {...v,shift:a.start*(1-out(a.t/a.duration))};
    if(a?.kind!=='cycle')return v;
    const t=a.t/a.duration,leaving=t<.44;
    const fade=leaving?smooth(t/.44):1-smooth((t-.44)/.56);
    const shift=a.start?(leaving?mix(a.start,-a.dir,fade):a.dir*.65*fade):0;
    return {...(leaving?a.from:v),alpha:1-fade*(a.start ? .9 : .76),shift};
  }
  function widget(c,v,cy,large){
    const [term,pinyin,meaning]=words[v.id];
    const fs=large?(small?56:49):(small?27:23),space=large?13:6;
    const py=large?18:(small?11:9),en=large?16:(small?10:8);
    c.save();c.globalAlpha*=v.alpha??1;
    c.font='600 '+py+'px '+face;
    const ruby=c.measureText(pinyin).width;
    c.font='400 '+en+'px '+face;
    const width=fs*2+space+Math.max(c.measureText(meaning).width,ruby);
    const left=x-width/2+(v.shift||0)*(large?36:14),tx=left+fs*2+space;
    type(c,term,left,cy+1,fs,'#fffdff',700,'left',face,large ? .5 : .2);
    type(c,pinyin,tx,cy-py*.59+(large?3:1),py,'#fffcff',600,'left');
    type(c,meaning,tx,cy+en*.73+(large?2:1),en,'#e6ddeb',400,'left');
    c.restore();
  }
  function lockScreen(c,v,miniAlpha){
    const sky=c.createLinearGradient(0,top,0,bottom);
    for(const [stop,color] of [[0,'#1f233c'],[.38,'#49395e'],[.57,'#82546c'],[.74,'#b66d6e'],[1,'#f4ab6c']])sky.addColorStop(stop,color);
    c.fillStyle=sky;c.fillRect(x-pw/2,top,pw,ph);
    type(c,s.date,x,miniY-(small?106:102),small?15:13,'#fffaff',600);
    type(c,s.time,x,miniY-64,small?66:62,'#fffaff',700,'center',heavy);
    if(miniAlpha>0){
      c.save();c.globalAlpha*=miniAlpha;
      widget(c,v,miniY,false);
      if(v.star)symbol(c,'star',x+pw/2-25,miniY,accent,.75,accent);
      c.restore();
    }
    for(const d of [-1,1]){
      const name=d<0?'prev':'next',cx=x+d*(pw/2-41),cy=bottom-54;
      const active=press?.name===name;
      oval(c,cx,cy,active?18:20,active?18:20,active?'#ffffffab':'#ffffff41','#fff6e55c',1);
      symbol(c,name,cx,cy,'#5d352f',active ? .9 : 1);
    }
    const n=s.queue.length;
    for(let i=0;i<n;i++){
      const on=s.queue[i]===v.id;
      oval(c,x+(i-(n-1)/2)*13,bottom-54,on?3.5:2.4,on?3.5:2.4,on?'#56312b':'#6a362d55');
    }
  }
  function plate(c,v,alpha){
    if(alpha<=0)return;
    const hei=small?124:132,left=x-plateW/2,y=plateY-hei/2;
    const lift=age<1?Math.max(0,1-Math.abs(age-.71)/.2):0;
    const scale=1-.12*(1-alpha)+.023*smooth(lift)-(press?.name==='open'&&!slide ? .018 : 0);
    c.save();c.globalAlpha*=alpha;c.translate(x,plateY);c.scale(scale,scale);c.translate(-x,-plateY);
    c.save();shade(c,24,13,'#311e2952');
    box(c,left+2,y+2,plateW-4,hei-4,22,'#433357');c.restore();
    const seam=c.createLinearGradient(left,y,left+plateW,y+hei);
    seam.addColorStop(0,'#ffdf55');seam.addColorStop(.43,'#ffd12c');seam.addColorStop(1,'#ffda57');
    box(c,left+2,y+2,plateW-4,hei-4,22,ramp(c,y,hei,['#3d3155','#49385d','#583f64']),seam,4);
    box(c,left+4.5,y+4.5,plateW-9,hei-9,20,null,'#ffffff27',1);
    widget(c,v,plateY,true);
    c.restore();
  }
  function gradeHint(i,n){
    if(i===2)return '本轮移出';
    const wait=Math.min(n-1,i?3:1);
    return wait?'隔 '+wait+' 张':'再来一遍';
  }
  function reviewCard(c,v,level,offset){
    const y=cardY,left=x-cw/2;
    c.save();c.translate(offset,0);
    c.save();shade(c,13,5,'#50331a18');
    box(c,left+8,y+5,cw-16,ch,17,'#efebe4');c.restore();
    box(c,left+4,y+2.6,cw-8,ch,17,'#faf9f7','#e7e1d9',.6);
    box(c,left,y,cw,ch,18,'#fff','#f8f6f1',.8);
    if(v.page==='done'){
      type(c,'本轮完成',x,y+53,25,ink,800);
      for(const [i,[term,pinyin]] of words.entries()){
        const cy=y+102+i*40;
        type(c,term,left+20,cy,19,ink,650,'left');
        type(c,pinyin,left+74,cy+1,15,gold,500,'left');
        if(s.stars.includes(i))symbol(c,'star',x+cw/2-21,cy,'#996715',.78,accent);
        path(c,[left+20,cy+20,x+cw/2-20,cy+20],'#f4efe6');
      }
      box(c,left+13,y+ch-65,cw-26,48,24,press?.name==='restart'?'#f0bc39':accent);
      type(c,'再练一轮',x,y+ch-40,16,ink,700);
      c.restore();return;
    }
    const [word,pinyin,meaning,example,reading,english]=words[v.id];
    const py=clamp(level,0,1),gloss=clamp((level-1)/1.45,0,1),sentence=clamp((level-1.44)/1.56,0,1);
    const cy=y+ch*.486-py*12-43*smooth((level-1)/1.25);
    const touch=press?.name==='reveal'&&!offset;
    type(c,word,x,cy,touch?68:71,ink,700,'center',face,.8);
    // During both advance and rewind a hint vacates its line before an
    // answer enters. Word movement is continuous across the handover.
    if(py>.26){
      c.save();c.globalAlpha*=smooth((py-.26)/.74);
      type(c,pinyin,x,cy+55+(1-py)*7,small?21:18,gold,500);
      c.restore();
    }
    if(gloss>.26){
      c.save();c.globalAlpha*=smooth((gloss-.26)/.74);
      type(c,meaning,x,cy+83+(1-gloss)*6,small?18:16,ink,400);
      c.restore();
    }
    if(sentence<1&&blocked<0){
      for(let i=0;i<2;i++){
        if(animation?.suppress&&i===animation.from.step)continue;
        const amount=1-smooth(Math.abs(level-i)/.24);
        if(amount<=0)continue;
        c.save();c.globalAlpha*=amount;
        type(c,levels[i],x,cy+(i?86:60),small?15:13,muted,500);
        c.restore();
      }
    }
    if(sentence>.26){
      c.save();c.globalAlpha*=smooth((sentence-.26)/.74);
      const ex=left+14,eh=small?109:100,ey=y+ch-eh-19+9*(1-sentence);
      box(c,ex,ey,cw-28,eh,11,ramp(c,ey,eh,['#fff4cc','#fff7e2']));
      type(c,'例句',ex+12,ey+15,10.5,gold,650,'left');
      const fs=small?18:16;
      const high=ex+12+example.indexOf(word)*fs;
      box(c,high,ey+(small?43:40),fs*2,6,1,'#ffde66');
      type(c,example,ex+12,ey+(small?40:37),fs,ink,500,'left');
      type(c,reading,ex+12,ey+eh-37,small?14:12.5,'#6a5031',400,'left');
      type(c,english,ex+12,ey+eh-16,small?14:13,ink,400,'left');
      c.restore();
    }
    c.restore();
  }
  function studyScreen(c,v,anim,t){
    c.fillStyle='#fffbf3';c.fillRect(x-pw/2,top,pw,ph);
    const shifting=anim?.kind==='rate';
    const slideBy=shifting?(pw+15)*anim.dir:0;
    const shift=out(t);
    const level=anim?.kind==='reveal'?mix(anim.from.step,v.step,smooth(t)):v.step;
    if(shifting)reviewCard(c,anim.from,anim.from.step,-slideBy*shift);
    reviewCard(c,v,level,slideBy*(1-shift));
    if(v.page==='done')return;
    const left=x-cw/2,iy=cardY+24;
    c.save();
    if(anim?.kind==='open'||anim?.kind==='back')c.globalAlpha*=smooth((c.globalAlpha-.66)/.34);
    // Keep navigation and the bookmark in fixed, separate touch targets.
    if(v.star||press?.name==='star')oval(c,left+23,iy,15,15,'#fff4c4');
    symbol(c,'star',left+23,iy,v.star?'#885812':muted,.86,v.star?accent:null);
    if(starNote)type(c,v.star?'已收藏':'已取消',left+42,iy+1,small?12:11,gold,600,'left');
    type(c,'余 '+v.left+' 词',x,iy+1,small?14:12,'#786d64',500);
    const right=x+cw/2;
    if(press?.name==='back')box(c,right-63,iy-16,56,32,16,'#f8f3e8');
    symbol(c,'prev',right-49,iy,muted,.8);
    type(c,'锁屏',right-26,iy+1,small?14:13,ink,550);
    c.restore();
    const width=(cw+5)/3,ready=smooth((level-1.6)/1.15);
    c.save();
    if(anim?.kind==='open'||anim?.kind==='back')c.globalAlpha*=smooth((c.globalAlpha-.67)/.33);
    c.globalAlpha*=.52+ready*.48;
    for(let i=0;i<3;i++){
      const cx=x+(i-1)*width,active=press?.name==='grade'+i;
      box(c,cx-width/2+2,rateY-22,width-4,44,21,'#eeeae3');
      if(ready){
        c.save();c.globalAlpha*=ready;
        const fill=active?'#ffcd49':i===2?ramp(c,rateY-23,46,['#ffeb96','#ffdb62']):'#fff6de';
        box(c,cx-width/2+2,rateY-22,width-4,44,21,fill);
        c.restore();
      }
      type(c,grades[i],cx,rateY-7,small?15:13,ink,700);
      type(c,gradeHint(i,v.left),cx,rateY+10,small?11:10,'#69502b',400);
    }
    c.restore();
    if(blocked>=0){
      const bx=x+(blocked-1)*width,bw=small?158:138;
      const cx=clamp(bx,x-(cw-bw)/2+12,x+(cw-bw)/2-12);
      const a=reduced?1:(.40+.60*out((2.1-notice)/.15))*smooth(notice/.14);
      const cy=cardY+ch-33+4*(1-a);
      c.save();c.globalAlpha*=a;
      const plum='#453358';
      box(c,cx-bw/2,cy-18,bw,36,13,plum);
      path(c,[bx-7,cy+17,bx,cy+24,bx+7,cy+17],null,0,plum);
      type(c,s.note,cx,cy,small?16:14,'#fffdf9',600);
      c.restore();
    }
  }
  function footer(c,v){
    const color='#715c43',size=small?14:15;
    const message=blocked>=0||starNote?'':s.note;
    if(message&&(v.page==='lock'||!s.history.length)){
      type(c,message,x,foot,size,'#654516',650);return;
    }
    if(v.page==='lock'){
      const location=s.local?'本机保存':store===null?'临时练习':'本页暂存';
      const swipe=small&&v.left>1?'左右滑动换词 · ':'';
      type(c,'锁屏预览 · '+swipe+location,x,foot,size,color,550);
    }else if(s.history.length){
      const last=s.history.at(-1),term=words[last.id][0];
      const result=last.id===v.id?'上次选择'+grades[last.grade]:
        last.grade===2?'已记住「'+term+'」':'「'+term+'」'+(last.queue.length>1?gradeHint(last.grade,last.queue.length)+'再练':'再来一遍');
      type(c,message||result,x-1,foot,size,color,550,'right');
      symbol(c,'undo',x+27,foot-1,ink,.94);
      type(c,'撤销',x+44,foot,size,ink,650,'left');
    }
  }
  function draw(c){
    c.save();c.lineJoin=c.lineCap='round';
    background(c);
    const anim=animation,v=current(),t=anim?anim.t/anim.duration:1;
    const opening=anim?.kind==='open',closing=anim?.kind==='back';
    // On return the white card clears first, then the small word and
    // finally its magnification appear. The phone itself stays in place.
    const white=opening?smooth((t-.47)/.53):closing?1-smooth(t/.5):Number(v.page!=='lock');
    const lock=opening?anim.from:v.page==='lock'?preview(v):v,study=closing?anim.from:v;
    if(anim&&anim.kind!=='cycle'&&anim.kind!=='settle'){
      const f=smooth(t*(opening?3.5:anim.kind==='rate'?2.4:1.8));
      title(c,anim.from,Math.max(0,1-f*2),-9*f);
      title(c,v,Math.max(0,2*f-1),9*(1-f));
    }else title(c,v.page==='lock'?lock:v,1,0);
    const left=x-pw/2,r=small?47:44;
    c.save();c.translate(0,38*(1-smooth(age/.56)));
    c.save();shade(c,30,18,'#3b2b233d');
    box(c,left,top,pw,ph,r,'#181619');c.restore();
    const rim=c.createLinearGradient(left,top,left+pw,bottom);
    for(const [stop,color] of [[0,'#2d292a'],[.11,'#101014'],[.54,'#221f24'],[1,'#171419']])rim.addColorStop(stop,color);
    box(c,left,top,pw,ph,r,rim,'#0b090b',.9);
    box(c,left+1.6,top+1.6,pw-3.2,ph-3.2,r-1.6,null,'#ffffff14',.75);
    c.save();
    box(c,left+5.5,top+5.5,pw-11,ph-11,r-5.5);c.clip();
    if(white<1){
      const miniAlpha=closing?smooth((t-.5)/.23):opening&&study.step>=2?1-smooth((t-.35)/.12):1;
      lockScreen(c,lock,miniAlpha);
    }
    if(white>0){
      c.save();c.globalAlpha*=white;
      studyScreen(c,study,anim,t);
      c.restore();
    }
    if(age<.55){
      c.save();c.globalAlpha*=.70*(1-smooth((age-.12)/.43));
      c.fillStyle='#100e19';c.fillRect(left,top,pw,ph);c.restore();
    }
    box(c,x-40,top+13,80,23,11.5,'#010103');
    oval(c,x+28,top+24.5,4,4,'#0f1018');
    oval(c,x+27.3,top+23.8,1.3,1.3,'#222332');
    box(c,x-42,bottom-13,84,3.2,1.6,white>.55?'#211a18':'#fffdf9');
    c.restore();
    if(white<1){
      const alpha=opening?1-smooth(t/.29):closing?smooth((t-.57)/.43):smooth((age-.39)/.33);
      plate(c,lock,alpha);
    }
    c.restore();
    if(ring&&ring.t<.39){
      const u=ring.t/.39,radius=10+16*out(u);
      c.save();c.globalAlpha*=1-smooth(u);
      oval(c,ring.x,ring.y,radius,radius,'#fff0ab3a','#ffda50',1.8);
      c.restore();
    }
    c.globalAlpha*=smooth((age-.32)/.26);
    footer(c,v);c.restore();
  }

  function replay(frame){
    // Use real taps, including the magnified and mini versions of a widget.
    const action={
      178:[x+pw/2-41,bottom-54],211:[x+pw/2-41,bottom-54],
      244:[x+pw/2-41,bottom-54],273:[x+pw/2-41,bottom-54],
      333:[x-24,miniY],408:[x,cardY+ch*.49],461:[x,cardY+ch*.46],
      560:[x+(cw+5)/3,rateY],
      660:[x+44,foot],716:[x-cw/2+23,cardY+24],770:[x+cw/2-24,cardY+24],
      829:[x,plateY],890:[x-(cw+5)/3,rateY]
    }[frame];
    if(action){const p={x:action[0],y:action[1],id:1};down(p);up(p);}
    return frame>=936;
  }
  resize(1280);
  return {get w(){return w;},get h(){return h;},state:s,resize,draw,describe,attach,down,move,up,blur,key,tick,replay};
}
