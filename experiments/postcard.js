// 风把信送到。存档只记页码与投递去向，回看和自动演示都不提交阅读进度。
function postcard(store,reduced=false){
  const {min,max,sin,cos,floor,round,abs,PI}=Math;
  const ink='#192846',blue='#145486',red='#bd3939',paper='#fff7e2',cream='#fffdf0',
        gold='#ffda65',pen='"HanziPen SC", "Kaiti SC", "STKaiti", "KaiTi", serif';
  const choices=['留下来，和你一起守灯。','我想去看看海的那边。'];
  const routes=['灯塔值班簿','归岛船票'];
  const words=[
    '', '八月十七日。我回岛取行李，等傍晚的末班船。',
    '拆开吧。十年前，咱俩在信封上写的就是今天。',
    '「长大以后，我们还会一起守灯塔吗？」',
    ['真的？那……说好了，可别反悔。','果然。你小时候折纸飞机，都要等一个顺风天。'],
    ['我值上半夜。你呀，记得带夜宵！','好啦，回信就交给风吧。'],
    ['傍晚，阿岚在海边等我给她打个暗号。','傍晚，风正往灯塔吹。我把回信折成一架纸飞机。'],
    ['一下，两下。那是我们小时候的暗号。','小飞机越过海湾，落在阿岚的窗台上。'],
    ['我知道，两下是「我回来了」。','这封信，我可等不了十年再拆！'],
    ['你看，值班簿还在。翻到八月十七日。','喏，给你的回程票。翻过来看看。'],
    ['每年八月十七日，她都给我留了一个空格。今天，我填上了。','票上没写年份。原来每年八月十七日，我都能回家。'],
    ''
  ];
  const by=['','','阿岚','九岁的我们','阿岚','阿岚','','','阿岚','阿岚','',''];
  const cues=['','继续','拆开信封','','盖上邮戳','到黄昏去','','继续','继续','','读完这封信',''];
  const s={step:0,branch:-1,visible:0,choice:0,book:false,preview:-1,back:false,records:[0,0],bookmarks:[0,0],
    resume:0,last:-1,local:!!store,turn:0,reviewTurn:0};
  const keyName='studies:postcard:v1';
  try{
    const data=JSON.parse(store?.getItem(keyName)||'null');
    if(data&&Array.isArray(data.records)&&data.records.length===2&&
      data.records.every(x=>Number.isInteger(x)&&(x===0||x>=4&&x<=11))&&
      Array.isArray(data.bookmarks)&&data.bookmarks.length===2&&
      data.bookmarks.every((x,i)=>Number.isInteger(x)&&(data.records[i]?x>=4&&x<=data.records[i]:x===0))&&
      Number.isInteger(data.resume)&&data.resume>=1&&data.resume<=11&&
      (data.resume<4?data.last===-1:(data.last===0||data.last===1)&&data.records[data.last]>=data.resume)){
      s.records=data.records;s.bookmarks=data.bookmarks;s.resume=data.resume;s.last=data.last;
    }
  }catch{s.local=false;}
  let small,w,h,top,fromPage,clock=0,age=0,priorAge=0,press,focus,notice=0;
  const cover=()=>s.step===0||s.step===11;
  const line=()=>s.step>=4&&s.step<=10?words[s.step][s.branch]:words[s.step];
  const ease=(a,b,t)=>{const q=clamp((t-a)/(b-a),0,1);return q*q*(3-2*q);};
  const delay=()=>[0,.34,.39,.29,.37,.28,.59,.56,.34,.26,.18,0][s.step];
  const length=()=>max([0,0,0,1.43,.57,1.62,1.67,1.45,.7,.89,.73,0][s.step],delay()+line().length*.054);
  const ready=()=>age>=length();
  const cue=()=>s.step===6?(s.branch?'放飞回信':'点亮塔灯'):s.step===9?(s.branch?'翻过船票':'翻开值班簿'):cues[s.step];
  function finish(){age=length();s.visible=line().length;if(s.step===10)s.turn=1;}
  function go(step,branch=s.branch,immediate=false){
    fromPage=s.step;priorAge=age;
    const turning=s.step===10&&step===9||s.step===9&&step===10;
    if(!turning||reduced)s.turn=step>=10?1:0;
    s.step=step;s.branch=step<4?-1:branch;s.choice=0;
    s.preview=-1;s.book=false;s.visible=step===6?3:0;press=null;focus='';notice=0;age=0;
    if(reduced||immediate)finish();
    if(!step)return;
    if(s.branch>=0){
      s.records[s.branch]=max(step,s.records[s.branch]);
      s.bookmarks[s.branch]=step;
    }
    s.resume=step;s.last=s.branch;
    if(s.local){
      const {resume,last,records,bookmarks}=s;
      try{store.setItem(keyName,JSON.stringify({resume,last,records,bookmarks}));}
      catch{s.local=false;}
    }
  }
  function resize(width){
    if(small===(width<660))return;
    small=width<660;w=small?430:1280;h=small?800:720;top=small?598:524;
    press=null;focus='';
  }
  resize(1280);
  const menu=()=>[
    ...(s.resume&&s.resume<11?[['resume','继续阅读']]:s.resume===11?[['again','换个回答']]:[]),
    ['start',s.resume?'从头开始':'开始阅读'],['book','投递簿']
  ];
  const button=(id,x,y,b,a,caption)=>({id,x,y,w:b,h:a,caption});
  // The beacon, plane and hotspots all use the same terrace coordinates.
  const scene=(u,v)=>[small?430+(u-.96)*1422:1280*u,v*h];
  const light=()=>scene(.875,.315);
  const plane=()=>small?[145,382]:[525,342];
  const card=()=>small?[215,468,.78]:[905,286,1.07];
  const approach=()=>s.step===8?(reduced?1:ease(.02,.53,age)):
    s.step===9&&fromPage===8&&!reduced?1-ease(0,.35,age):0;
  const release=()=>s.step===9&&fromPage===8&&!reduced?ease(.31,.87,age):1;
  const aside=()=>s.step===4?ease(.04,.51,age):s.step===5?1:s.step===6?1-ease(.34,1.43,age):0;
  const clasp=()=>s.step===4?ease(.32,.78,age):s.step===5?1-ease(.39,.93,age):0;
  const impact=()=>s.step===5&&!reduced?ease(.07,.24,age)*(1-ease(.24,1.33,age)):0;
  function controls(showBook=s.book){
    const out=[];
    if(showBook){
      if(s.preview>=0){
        if(s.records[s.preview]>=10)out.push(button('flip',w/2,small?323:285,small?352:504,small?253:350,'翻面'));
        out.push(button('close',w/2,small?653:598,small?198:230,54,'返回投递簿'));
        return out;
      }
      for(let i=0;i<2;i++){
        const y=small?291+i*138:280+i*122;
        if(s.records[i]>=9)out.push(button('peek'+i,small?183:733,y,small?79:96,48,'回看'));
        if(s.records[i])out.push(button('read'+i,small?302:853,y,small?124:110,48,s.bookmarks[i]===11?'重读':'续读'));
      }
      if(!cover())out.push(button('home',small?116:519,small?567:526,small?154:203,54,'返回封面'));
      out.push(button('close',cover()?w/2:small?314:761,small?567:526,small?154:203,54,cover()?'关闭':'继续阅读'));
      return out;
    }
    if(cover()){
      const items=menu();
      items.forEach(([id,t],i)=>out.push(button(id,w/2,(small?479:407)+(i-(items.length-2)*.5)*(small?72:68),small?231:272,56,t)));
      return out;
    }
    out.push(button('book',small?88:139,small?39:45,small?153:242,small?48:57,'投递簿'));
    out.push(button('prev',small?75:147,small?748:650,small?105:145,48,s.step===1?'封面':'上一句'));
    if(s.step>=4)out.push(button('again',small?186:308,small?748:650,small?108:159,48,'改选'));
    if(s.step===3){
      if(ready())for(let i=0;i<2;i++)out.push(button('pick'+i,w/2,(small?385:332)+i*(small?79:73),small?374:742,small?61:56,choices[i]));
    }else{
      out.push(button('next',small?327:1103,small?748:650,small?150:198,50,ready()?cue():'显示全文'));
    }
    if(s.step===2)out.push(button('object',small?95:493,small?297:281,small?124:167,109,'拆开信封'));
    if(s.step===4&&ready())out.push(button('object',small?361:947,(small?385:332)+s.branch*(small?79:73),small?67:124,64,'盖上邮戳'));
    if(small&&s.step===4&&ready()&&!s.branch)out.push(button('object',361,464,67,61,'盖上邮戳'));
    if(s.step===6)out.push(button('object',...(s.branch?plane():light()),s.branch?162:111,134,cue()));
    if(s.step===9||s.step===10){
      const [x,y,k]=card();
      out.push(button('object',x,y,k*403,k*272,s.step===9?cue():'翻回正面'));
    }
    return out;
  }
  const inButton=(p,b)=>abs(p.x-b.x)<=b.w/2&&abs(p.y-b.y)<=b.h/2;
  const item=id=>controls(false).find(b=>b.id===id);
  function hit(p){
    if(!p||p.x<0||p.y<0||p.x>w||p.y>h)return '';
    const button=controls().find(b=>inButton(p,b));
    if(button)return button.id;
    if(cover()||s.book)return '';
    if(!ready())return 'skip';
    // The old answer slips are just paper now. A double tap on one cannot advance the story.
    if((s.step===4||s.step===5)&&abs(p.x-w/2)<=(small?207:419)&&p.y>(small?332:278)&&p.y<(small?571:466))return '';
    if(s.step===3||((s.step===6||s.step===9)&&p.y<top))return 'hint';
    return 'next';
  }
  function openBook(){
    s.book=true;s.preview=-1;focus='close';press=null;
  }
  function act(id){
    if(!id)return;
    if(id==='book'){openBook();return;}
    if(s.book){
      if(id==='close'){
        if(s.preview>=0){focus='peek'+s.preview;s.preview=-1;}
        else {s.book=false;focus='';}
      }else if(id==='flip'){s.back=!s.back;if(reduced)s.reviewTurn=Number(s.back);}
      else if(id==='home')go(0);
      else if(id.startsWith('peek')){
        s.preview=+id.at(-1);s.back=s.records[s.preview]>=10;s.reviewTurn=Number(s.back);focus='close';
      }else if(id.startsWith('read')){
        const b=+id.at(-1),v=s.bookmarks[b];
        go(v===11?4:v,b,v!==11);
      }
      return;
    }
    if(id==='start')go(1);
    else if(id==='resume')go(s.resume,s.last,true);
    else if(id==='prev')go(s.step-1,s.branch,true);
    else if(id==='again')go(3,-1,true);
    else if(id==='skip'||!ready())finish();
    else if(id.startsWith('pick'))go(4,+id.at(-1));
    else if(id==='hint')notice=1;
    else if(id==='object'&&s.step===10)go(9,s.branch,true);
    else if(id==='next'||id==='object')go(s.step+1);
  }
  function hover(p){
    const id=hit(p);
    if(!id||id==='hint'||id==='skip')return false;
    focus=id;
    if(id.startsWith('pick'))s.choice=+id.at(-1);
    return true;
  }
  function down(p){
    if(press)return false;
    const id=hit(p);if(!id)return false;
    hover(p);
    press={...p,action:!cover()&&!s.book&&!ready()&&!['prev','again','book'].includes(id)?'skip':id};
    return true;
  }
  function move(p){
    if(!press||press.id!==p.id)return false;
    if(Math.hypot(p.x-press.x,p.y-press.y)>16)press.cancel=true;
    return hover(p);
  }
  function up(p,cancelled=false){
    if(!press||press.id!==p.id)return false;
    const old=press;press=null;
    if(!old.cancel&&!cancelled&&Math.hypot(p.x-old.x,p.y-old.y)<=16&&(old.action==='skip'||hit(p)===old.action))act(old.action);
    return true;
  }
  function blur(){press=null;return true;}
  function key(k,repeat=false){
    const confirm=k===' '||k==='Enter',prev=k==='ArrowUp'||k==='ArrowLeft',
          next=k==='ArrowDown'||k==='ArrowRight',log=k==='l'||k==='L'||k==='Escape';
    if(!(confirm||prev||next||log||k==='1'||k==='2'||k==='r'||k==='R'||k==='Backspace'))return false;
    if(repeat)return true;
    press=null;
    if(log){act(s.book?'close':'book');return true;}
    if(s.book||cover()){
      const ids=controls().map(b=>b.id);
      if(next||prev)focus=ids[(max(0,ids.indexOf(focus))+(prev?-1:1)+ids.length)%ids.length];
      else if(confirm)act(ids.includes(focus)?focus:ids[0]);
      else if(s.book&&k==='Backspace')act('close');
      else if(k==='1'||k==='2'){
        const id=s.book?'read'+(+k-1):ids[+k-1];
        if(ids.includes(id))act(id);
      }else if(!s.book&&s.resume>=4&&(k==='r'||k==='R'))act('again');
      return true;
    }
    if(k==='Backspace'||(k==='ArrowLeft'&&s.step!==3))act('prev');
    else if((k==='r'||k==='R')&&s.step>=4)act('again');
    else if(s.step===3){
      if(!ready())finish();
      else if(next||prev){s.choice=1-s.choice;focus='pick'+s.choice;}
      else if(confirm||k==='1'||k==='2')act('pick'+(confirm?s.choice:+k-1));
    }else if(confirm||next)act('next');
    return true;
  }
  function tick(dt){
    if(reduced)return false;
    // Keep a separate sheet in the archive. Reversing a turn starts at the existing fold.
    if(s.book){
      if(s.preview<0||s.reviewTurn===Number(s.back))return false;
      s.reviewTurn=clamp(s.reviewTurn+(s.back?dt:-dt)/.66,0,1);
      return true;
    }
    if(s.step===9||s.step===10)s.turn=clamp(s.turn+(s.step===10?dt:-dt)/.66,0,1);
    clock+=dt;age+=dt;notice=max(0,notice-dt);
    s.visible=ready()?line().length:clamp(floor((age-delay())/.054),s.step===6?3:0,line().length);
    return true;
  }
  function describe(){
    if(s.book){
      if(s.preview>=0)return '回看'+routes[s.preview]+'，'+(s.back?words[10][s.preview]:'八月十七日。')+'返回投递簿';
      return '投递簿。'+s.records.map((n,i)=>routes[i]+(n===11?' · 已读完':n?' · 可续读':' · 尚未寄出')).join('，');
    }
    if(cover())return '风把信送到。'+(s.resume===11?'已收到'+routes[s.last]+'。':'')+menu().map(x=>x[1]).join('，');
    return (by[s.step]?by[s.step]+'　':'')+line()+
      (s.step===3?'　选择 '+choices[s.choice]:s.step===4||s.step===5?'　'+choices[s.branch]:'')+
      (s.step===3?'':'　'+cue());
  }

  // Stepped edges, postal marks and small ornaments share a two-tone ink outline.
  function frame(c,x,y,b,a,fill,edge=ink,cast=0,d=4){
    x=round(x);y=round(y);b=round(b);a=round(a);
    function face(x,y,b,a,col){
      c.fillStyle=col;
      c.fillRect(x+d,y,b-2*d,a);c.fillRect(x,y+d,b,a-2*d);
    }
    if(cast)face(x+cast,y+cast,b,a,'#15193196');
    face(x,y,b,a,edge);
    face(x+2,y+2,b-4,a-4,fill);
  }
  function star(c,x,y,r,col){
    x=round(x);y=round(y);r=round(r);
    c.fillStyle=col;
    c.fillRect(x-1,y-r,2,2*r);c.fillRect(x-r,y-1,2*r,2);
    if(r>5)c.fillRect(x-2,y-2,4,4);
  }
  function mail(c,x,y,r){
    c.save();c.translate(x,y);c.scale(r,r);
    c.fillStyle=ink;c.fillRect(-18,-12,36,24);
    c.fillStyle='#ffefc8';c.fillRect(-16,-10,32,20);
    path(c,[-16,9,0,-3,16,9],'#be8555',1.8);
    path(c,[-16,-9,0,3,16,-9],'#6c4841',2,'#fff9e0');
    oval(c,0,3,4,4,'#e24835','#802e2e',1);
    c.restore();
  }
  function airplane(c,x,y,k,angle){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(k,k);
    path(c,[-51,-24,57,-19,-22,35,-22,8,-51,-24],ink,3,'#fef5d6');
    path(c,[-22,8,57,-19,-8,14,-22,35,-22,8],ink,2,'#df7950');
    path(c,[-12,8,57,-19,8,33,-12,8],ink,2,'#fff8dd');
    path(c,[4,24,41,-7,8,31],null,0,'#e94f3e');
    path(c,[-39,-13,15,-18,-34,-10],null,0,'#f86349');
    c.restore();
  }
  function tower(c,x,y,k){
    c.save();c.translate(x,y);c.scale(k,k);
    path(c,[-23,39,-15,-18,15,-18,23,39,-23,39],ink,3,'#fff4d8');
    path(c,[7,-15,14,-15,21,37,8,37],null,0,'#dda881');
    path(c,[-19,9,17,-4,19,10,-21,23],null,0,'#dd4938');
    c.fillStyle=ink;c.fillRect(-22,-22,44,6);c.fillRect(-15,-40,30,19);c.fillRect(-4,24,8,15);
    c.fillStyle=gold;c.fillRect(-12,-37,24,13);
    c.fillStyle='#ce4737';c.fillRect(0,-37,3,13);
    path(c,[-19,-40,-1,-53,18,-40,-19,-40],ink,3,'#ef5f39');
    c.restore();
  }
  function seal(c,x,y,r,word){
    c.save();c.translate(x,y);c.rotate(-.16);
    oval(c,0,0,r,r,null,red,2.4);oval(c,0,0,r-4,r-4,null,red,1.3);
    const d=r*.32;
    for(const a of [-d,d])path(c,[-r*.87,a,r*.87,a],red,1.4);
    label(c,word,0,1,r*.48,red,800,'center');
    label(c,'08.17',0,-r*.54,r*.32,red,800,'center','monospace');
    star(c,0,r*.56,r*.15,red);c.restore();
  }
  function dusk(){
    if(cover())return s.resume>=6?1:0;
    return s.step<6?0:s.step===6?ease(.02,.94,age):1;
  }
  const digits=['f999999f','26222227','f11f888f','f11f111f','999f1111','f88f111f','f88f999f','f1112222','f99f999f','f99f111f'];
  function number(c,text,cx,cy,unit,color){
    let x=round(cx-(text.length*5-1)*unit/2);
    c.fillStyle=color;
    for(const ch of text){
      const shape=digits[+ch]||'00600600';
      for(let row=0;row<8;row++){
        const bits=parseInt(shape[row],16);
        for(let b=0;b<4;b++)if(bits&(8>>b))c.fillRect(x+b*unit,cy+(row-4)*unit,unit+.3,unit+.3);
      }
      x+=5*unit;
    }
  }
  // The departure board sits beside the mailbox, in the foreground of the landing shot.
  function pier(c,t){
    const x=small?253:862,y=small?372:269,k=small?.63:1;
    c.save();c.translate(x,y);c.scale(k,k);
    for(const sx of [-164,164]){
      c.fillStyle=ink;c.fillRect(sx-20,-121,40,551);
      c.fillStyle='#885242';c.fillRect(sx-17,-118,34,545);
      c.fillStyle='#e99c60';c.fillRect(sx-17,-118,9,545);
      c.fillStyle='#502e38';c.fillRect(sx-17,96,34,27);
      for(let i=0;i<8;i++){
        c.fillStyle=i%2?'#673535':'#eba267';c.fillRect(sx-10+i%4*6,130+i*19,3,14+i);
      }
      frame(c,sx-23,-128,46,19,'#29617a',ink,2);
    }
    frame(c,-223,-106,446,214,'#0e3653',ink,7,9);
    frame(c,-217,-101,431,198,'#fcf1cf','#dda15c',0,7);
    frame(c,-206,-90,410,178,'#176480','#114967',0,7);
    c.fillStyle='#1b7390';c.fillRect(-201,-82,401,87);
    for(const sx of [-190,188])for(const sy of [-72,71]){
      c.fillStyle='#11344c';c.fillRect(sx-5,sy-5,11,11);
      c.fillStyle='#e3c696';c.fillRect(sx-5,sy-6,9,9);
      c.fillStyle=cream;c.fillRect(sx-5,sy-6,6,5);
    }
    c.fillStyle=cream;
    c.fillRect(-147,-46,50,24);c.fillRect(-131,-61,14,15);c.fillRect(-122,-72,4,13);
    c.fillRect(-163,-20,81,6);c.fillRect(-157,-14,68,6);c.fillRect(-151,-8,55,6);
    c.fillStyle='#155c7c';for(let j=0;j<3;j++)c.fillRect(-140+j*14,-40,8,11);
    for(let i=0;i<6;i++)path(c,[-163+i*14,7,-156+i*14,11,-149+i*14,7],cream,4);
    label(c,'海岬渡口',19,-34,38,cream,750,'center');
    path(c,[124,-38,144,-38,144,-50,167,-33,144,-15,144,-28,124,-28],null,0,gold);
    c.fillStyle='#b9e3d6';c.fillRect(-65,4,235,2);
    label(c,'末班船',-102,45,24,'#fee6ab',700,'center');
    number(c,'18:50',54,43,5,gold);
    // A life buoy hangs from the right bollard.
    c.translate(138,178);c.rotate(sin(t*1.7)*.055);
    path(c,[-19,-45,-6,-64,21,-45],ink,6);
    path(c,[-19,-45,-6,-64,21,-45],'#eec576',3);
    oval(c,0,2,45,45,null,ink,24);
    oval(c,0,0,45,45,null,'#d6482d',19);
    for(let i=0;i<4;i++){
      c.rotate(PI/2);path(c,[-12,-53,7,-54,8,-35,-6,-35],null,0,cream);
      path(c,[13,-50,21,-47,30,-41],'#ff8b38',4);
    }
    c.restore();
  }
  const blossom=[
    '......211.......','....211112.21...','...11101111112..','..2110012101122.',
    '.11121112211222.','2111112222223112','2111223344322112','.211233443322122',
    '.22113344322222.','..2212233222112.','..1122112122212.','..221211211122..',
    '....221112122...','.....2222.......'
  ].flatMap((row,y)=>{
    const runs=[];
    for(let j=0;j<row.length;j++){
      if(row[j]==='.')continue;
      const left=j;while(row[j]===row[j+1])j++;
      runs.push([left-8,y-7,j-left+1,+row[j]]);
    }
    return runs;
  });
  let garden;
  function layer(c,width,height){
    const surface=globalThis.OffscreenCanvas?new OffscreenCanvas(width,height):
      c.canvas.ownerDocument?.createElement('canvas')||new c.canvas.constructor(width,height);
    surface.width=width;surface.height=height;
    return surface.getContext('2d');
  }
  function flowers(c,t,evening){
    const palettes=evening?
      [['#ffe984','#ffb038','#df5625','#8c323a','#52203a'],['#ffbc74','#f66946','#b42b3b','#7b2640','#3d1839'],['#ffdfa2','#ffc985','#ed814c','#ad4531','#702540']]:
      [['#fff5b0','#ffe444','#f4ac19','#c75918','#903027'],['#ffec92','#ff9042','#f45e29','#c33220','#86252b'],['#fffdeb','#fff3b7','#ffe577','#e8a526','#a55a19']];
    const green=evening?['#191939','#2e2345','#482843','#763a41','#c76429','#ffb744']:['#04353c','#035044','#037448','#388e20','#87b91b','#eddf26'];
    const height=x=>h*((small?.828:.802)-(small?.142:.178)*(2*x/w-1)**2)+10*sin(x*.023);
    // The full bed is painted once per palette and layout. Only the nearest stems move.
    function plant(target,n){
      const c=target;
      const count=(small?22:56)-n*(small?5:12);
      const points=[0,h];
      for(let x=0;x<w+10;x+=9)points.push(x,height(x)+n*52+12*cos(x*9.3));
      points.push(w,h);path(c,points,null,0,green[2-n]);
      for(let i=0;i<=count;i++){
        const seed=i*163+n*93,x=round((i+sin(seed*2.7)*.37)*w/count);
        const y=round(height(x)+n*52+21*sin(seed+1.9)-19);
        const k=n+2,wind=round(sin(i*.49)*k);
        const top=y-round(8*sin(seed*2.62)+15);
        for(let j=0;j<7;j++){
          const a=seed+j*571,side=cos(a)>0?1:-1,z=k*(.7+sin(a*25)*.37);
          const px=x+round(17*cos(a*14.8)),py=y+round(25+23*sin(a*82));
          const ex=px+side*round(z*(6+4*sin(a*3.1))),ey=py-round(z*(7.5+5*cos(a*79)));
          const dx=ex-px,dy=ey-py;
          const shade=j%3;
          path(c,[px,py,px+dx*.13,py+dy*.6,px+dx*.7,py+dy*.94,ex,ey,
            px+dx*.86,py+dy*.38,px+dx*.4,py+dy*.14],null,0,green[shade+1]);
          path(c,[px,py,px+dx*.13,py+dy*.6,px+dx*.7,py+dy*.94,ex,ey],null,0,green[shade+(j%2?3:2)]);
        }
        if(i%5===3||top>h+20)continue;
        path(c,[x-wind,h+15,x+wind*.7,top+9,x+wind,top],green[i%2+3],k);
        const colors=palettes[(i+n)%6===1?1:(i+2*n)%9===4?2:0];
        const sy=k*(.87+.16*cos(seed*5));
        for(const [dx,dy,l,col] of blossom){
          c.fillStyle=colors[col];c.fillRect(x+wind+k*dx,top+round(sy*dy),k*l,Math.ceil(sy));
        }
      }
    }
    if(!garden||garden.width!==w||garden.evening!==evening){
      const paint=layer(c,w,h/2),surface=paint.canvas;
      paint.translate(0,-h/2);
      for(let n=0;n<3;n++)plant(paint,n);
      for(let i=0;i<w/3;i++){
        const x=round(w*(i*.618%1)),y=h-round((1+sin(i*18.7))*33);
        const dir=i%2?1:-1,dx=dir*(8+17*sin(i*25)),dy=15+11*cos(i*13);
        path(paint,[x,y+27,x+dx*.33,y+3,x+dx,y-dy,x+dx*1.2,y+2,x+dx*.44,y+19],null,0,green[i%4]);
        path(paint,[x+dx*.12,y+17,x+dx*.33,y+3,x+dx,y-dy],null,0,green[i%3+2]);
      }
      // Pixel petals and seeds are painted once at the native 31-pixel scale.
      const bloom=layer(c,31,31);
      const hues=evening?['#ffda83','#ffab36','#f16a23','#c43d2e','#5d1941','#91313b','#ee903d']:
        ['#fff8bd','#ffde48','#ffad0c','#eb6710','#622437','#9c3723','#ffbc39'];
      for(let y=-15;y<=15;y++)for(let x=-15;x<=15;x++){
        const r=Math.hypot(x,y*1.08),a=Math.atan2(y,x);
        const petal=Math.cos(a*13+.2*Math.sin(3*a));
        const edge=11.2+petal*2.4+.98*Math.sin(a*7);
        if(r>edge)continue;
        const color=r<5.3?(r<3.2?4:(x+3*y)%4===0?6:5):
          r<7.1||petal<-.58?3:r>edge-1.6&&y<6?0:petal<-.08||r<9.5?2:1;
        bloom.fillStyle=hues[color];bloom.fillRect(x+15,y+15,1,1);
      }
      garden={surface,head:bloom.canvas,width:w,evening};
    }
    c.drawImage(garden.surface,0,h/2);
    // Tall stems in front move with the same gust but bend according to their length.
    const heads=small?[[.083,.615,2], [.918,.668,2], [.22,.854,2], [.68,.954,3], [.94,.91,2]]:
      [[.078,.536,4],[.158,.623,2],[.958,.639,3],[.795,.781,2],[.043,.832,3],[.232,.936,4],
        [.534,.981,3],[.817,.958,3],[.953,.881,4]];
    for(const [u,v,k] of heads){
      const x=round(w*u),y=round(h*v);
      const gust=round(k*(1.8*sin(t*1.65+u*3)+.8*sin(t*2.9+u*16)));
      const lean=u<.5?1:-1;
      const root=x-lean*10*k,tip=x+gust;
      const mid=round((root+tip)*.5+lean*k*3),elbow=round(y+(h-y)*.34);
      path(c,[root,h+9,mid,elbow,tip,y],green[1],3*k);
      path(c,[root+k,h+8,mid+k,elbow,tip+k,y],green[4],k);
      for(let j=0;j<3;j++){
        const d=lean*(j%2?-1:1),dx=d*k*(19-2*j),dy=-k*(6+j*2);
        const ax=round(mix(mid,root,j*.49)),ay=elbow+j*8*k;
        const leaf=[ax,ay,ax+.2*dx,ay+dy,ax+.7*dx,ay+dy-k*3,ax+dx,ay+dy,
          ax+.71*dx,ay+.27*dy,ax+.4*dx,ay+k];
        path(c,leaf,green[1],k,green[2+j%2]);
        path(c,leaf.slice(0,8),green[4],k);
        path(c,[ax,ay,ax+dx*.5,ay+dy*.57],green[3+j%2],k);
      }
      if(v<.62){
        const bx=round(mid-lean*k*11),by=round(elbow-k*6+gust*.56);
        path(c,[mid,elbow+8*k,mid-lean*4*k,elbow,bx,by],green[2],2*k);
        c.drawImage(garden.head,bx-k*8,by-k*8,k*16,k*16);
      }
      c.drawImage(garden.head,tip-k*15,y-k*15,k*31,k*31);
    }
  }
  function shore(c,t,evening,shot){
    const art=globalThis.postcardArt,day=art?.[0],sunset=art?.[1];
    // The distant shore and the postwoman sit at different depths along the lens axis.
    const q=approach(),bank=small?.96-430/1422:0,turn=small?0:aside();
    const [left,up,span]=shot==='meadow'?(small?[.698,.08,.72]:[.332,.05,.668]):
      shot==='landing'?(small?[.07,.26,.49]:[.025,.235,.54]):
      [mix(bank,small?.717:.405,q)+.041*turn,(small?.165:.132)*q+.014*turn,1-q*(small?.39:.43)-.043*turn];
    const bh=h/span,bw=(small?1422:w)/span;
    const project=(u,v)=>[round((u-left)*bw),round((v-up)*bh)];
    const [x,y]=project(0,0);
    c.imageSmoothingEnabled=false;
    if(day?.width&&(evening<1||!sunset?.width))c.drawImage(day,x,y,bw,bh);
    else if(!sunset?.width||evening<1){
      c.fillStyle=ramp(c,0,h,['#1664bf','#7acaf9','#2194be','#ffeece']);c.fillRect(0,0,w,h);
      tower(c,...project(.875,.315),1);
    }
    if(sunset?.width&&(evening>0||!day?.width)){
      c.globalAlpha=day?.width?evening:1;c.drawImage(sunset,x,y,bw,bh);c.globalAlpha=1;
    }
    // Moving broken reflections live entirely inside the bay, below the distant sail.
    for(let i=0;i<61;i++){
      const glow=sin(i*7.7+t*(2+i%4)*1.25);
      if(glow<.18)continue;
      const [x,y]=project(.303+((i*37)%57)*.0085+.004*sin(t+i),.534+(i*19%41)*.0019);
      if(x<0||x>w)continue;
      c.globalAlpha=glow*.78;
      const tone=evening>.55?i%2?'#ffcd6c':'#ffb05b':'#f9ffff';
      c.fillStyle=tone;c.fillRect(round(x),round(y),i%7+3,2);
      if(i%3===0&&glow>.86)star(c,x,y,4+glow*2,tone);
    }
    c.globalAlpha=1;
    // The wings hinge independently of the glide. Pixel-sized drawing steps match the plate.
    if(shot!=='landing')for(let i=0;i<3;i++){
      const x=round(((t*(small?21:40)+w*.67+39*i)%(w+170))-80),y=round((small?121:130)+sin(t*.72+i)*11-i*17);
      const flap=round(sin(t*3.1+i*.7)*3-2),k=i===1?2:1.55;
      c.save();c.translate(x,y);c.scale(k,k);
      for(const wing of [-1,1]){
        c.fillStyle=evening>.6?'#462d5d':'#fff8dc';
        for(let j=0;j<7;j++)c.fillRect(wing*j,round(flap*sin(j*.36)),1.6,1.5);
      }
      c.fillStyle=evening>.6?'#27194a':'#164678';c.fillRect(0,1,3,1.2);
      c.restore();
    }
    if(shot==='landing'){pier(c,t);return;}
    if(shot==='meadow')flowers(c,t,evening);
    if(evening>.15){
      const [lx,ly]=project(.875,.315);
      const blinking=s.step===7&&!s.branch,beacon=blinking?max(0,sin(min(4*PI,age*10))):0;
      const strength=beacon||(!s.branch&&s.step>=8&&!cover()?.36:0);
      if(strength){
        const beam=c.createLinearGradient(lx,ly,0,ly);
        beam.addColorStop(0,'#fffaafce');beam.addColorStop(1,'#ffef9400');
        c.globalAlpha=strength;
        path(c,[lx,ly-3,0,ly-48,0,ly+72,lx,ly+4],null,0,beam);
        c.globalAlpha=1;
      }
      const radius=43+95*strength+5*sin(t*2.7),g=c.createRadialGradient(lx,ly,1,lx,ly,radius);
      g.addColorStop(0,'#fffdce');g.addColorStop(.24,'#ffd44a86');g.addColorStop(1,'#ffb72c00');
      c.globalAlpha=evening;c.fillStyle=g;c.fillRect(lx-radius,ly-radius,2*radius,2*radius);c.globalAlpha=1;
    }
  }
  function replySky(c,t){
    const away=s.branch===1,commit=s.step===5;
    const rise=reduced?1:commit?1:ease(.06,.63,age);
    const pulse=impact();
    const strength=rise*(commit?.25:.43)+pulse*.55;
    c.save();
    // A passing cloud cools the far bank on the ferry route. The home route
    // opens a strip of afternoon sun from the lighthouse down to the desk.
    const x=(away?.22:.78)*w,y=top*.18,span=small?510:1020;
    const sky=c.createRadialGradient(x,y,0,x,y,span);
    sky.addColorStop(0,away?'#9cfaff':'#ffe6a1');
    sky.addColorStop(.58,away?'#1f88ba':'#ffce7460');
    sky.addColorStop(1,away?'#151d6e':'#ff853900');
    c.globalAlpha=strength*(away?.48:.69);c.fillStyle=sky;c.fillRect(0,0,w,h);
    if(!away){
      const beam=c.createLinearGradient(x,0,x,top);
      beam.addColorStop(0,'#fffada');beam.addColorStop(.69,'#ffe899a0');beam.addColorStop(1,'#ffb23b00');
      for(const [at,size] of [[-.15,.035],[-.086,.1],[.045,.019],[.091,.074]]){
        const sx=round(x+at*w+sin(t*.72)*12);
        const dx=-w*(.36-at*.72);
        c.globalAlpha=.34*strength;
        path(c,[sx,0,sx+w*size,0,sx+dx+w*size*1.72,top,sx+dx,top],null,0,beam);
      }
    }else{
      const cover=ramp(c,0,top,['#171762b0','#15306a38','#3f719200']);
      c.globalAlpha=rise*.54;c.fillStyle=cover;c.fillRect(0,0,w,top);
      if(!reduced){
        // A gust curls above the far shore before the reply is folded into a plane.
        const q=commit?ease(.04,1.52,age):ease(.17,1.36,age);
        c.globalAlpha=.74*sin(q*PI);
        for(let i=0;i<3;i++){
          const points=[];
          for(let j=0;j<=32;j++){
            const u=q*1.48-.48+j*.015;
            points.push(round(w*u),round(top*(.55-.31*u+.078*sin(8*u+i*.18)))+i*7);
          }
          path(c,points,i===1?'#e4fffe':'#b8f3f5',i===1?2.8:1.55);
        }
      }
    }
    c.restore();
  }
  function breeze(c,t){
    if(reduced)return;
    if((s.step===4||s.step===5)&&age<1.84){
      const away=s.branch===1,commit=s.step===5;
      const count=commit?25:12;
      for(let i=0;i<count;i++){
        const u=(age-.04-(i*47%59)*.009)/1.21;
        if(u<=0||u>=1)continue;
        const a=i*4.29,swirl=sin(a+u*5);
        const x=round(w*(away?-.16+u*1.38:.82-.49*u)+cos(a)*(away?w*.18:w*.38)+swirl*23);
        const y=round((.16+u*(away?.04:.63)+.4*sin(a))*top+swirl*42);
        if(y<16||y>top-14||abs(x-(small?215:398))<(small?137:160)&&y<283)continue;
        const dx=round((small?7:13)*cos(u*7+a));
        c.globalAlpha=.95*sin(PI*u);
        if(i%4===0)star(c,x,y,4+u*6,away?'#dafeff':'#fff893');
        else{
          c.fillStyle=away?'#e7fcff':'#fff094';c.fillRect(x,y,dx,5);
          c.fillStyle=away?'#76dfe8':'#ffaf3c';c.fillRect(x+dx,y-3,dx*.65,5);
        }
      }
      c.globalAlpha=1;
    }
    if(s.step===8&&age<1.62){
      // Foreground motes at the sides accelerate past the lens as it approaches her.
      const strength=1-ease(.48,1.62,age);
      c.save();
      for(let j=0;j<25;j++){
        const a=j*2.39,u=(.89*age+.618*j)%1;
        const radius=.32+.39*u*u,dx=cos(a)*w,dy=sin(a)*top;
        const x=round(w*.5+dx*radius),y=round(top*.455+dy*radius);
        if(small&&abs(x-w*.5)<137&&y>147&&y<455)continue;
        const size=.03+(.08+.024*(j%3))*sin(PI*u);
        c.globalAlpha=strength*.87*sin(PI*u);
        if(j%3)path(c,[x,y,x+dx*size,y+dy*size],j%4?'#fff5cf':'#ffce87',small?1.6:2.1);
        else star(c,x,y,round(3+u*(small?6:9)),j%2?'#ffec8a':'#fff7dd');
      }
      c.restore();
    }
    for(let i=0;i<16;i++){
      const q=(t*(.087+(i%6)*.02)+.3571*i)%1;
      const x=round(-52+(w+100)*q),y=round((i*101)%(top-4)+57*sin(i+q*5)-12*q);
      if(y<5||y>top-3||(!cover()&&abs(x-w*.5)<128&&y<292))continue;
      c.globalAlpha=.83*sin(q*PI);
      if(i%4===0){
        c.fillStyle='#fff9d8';
        for(let j=0;j<4;j++)c.fillRect(x+j*9,y-round(j*1.1),9,1.55);
      }else{
        const side=sin(t*4+i);
        c.fillStyle=i%3?'#fff5b4':'#ff915d';
        c.fillRect(x,y,round(4+3*side),3);
        c.fillStyle=i%3?'#ffcd66':'#ffcf84';c.fillRect(x+4,y-2,round(5+3*side),2);
      }
    }
    c.globalAlpha=1;
  }
  // Everything that can leave her hand is a drawn prop. The stills provide the figure
  // and fingers, which mask the edge of the note as it comes out of the envelope.
  function note(c,x,y,scale){
    c.save();c.translate(x,y);c.scale(scale,scale);
    frame(c,0,0,112,74,'#fff9df','#6f4135',0,2);
    c.fillStyle='#ffb562';c.fillRect(85,7,10,10);
    for(const dy of [27,32,37])path(c,[7,dy,13,dy+1,19,dy-1,26,dy+1,42,dy-2],'#3987a4',1.8);
    tower(c,30,20,.26);
    for(let i=0;i<2;i++){
      const tx=56+15*i;
      oval(c,tx,20,4,4,null,red,1.8);
      path(c,[tx,25,tx,33,tx-4,38,tx,33,tx+4,38],red,1.8);
      path(c,[tx-7,29,tx,27,tx+7,29],red,1.8);
    }
    for(const dy of [46,53,60])path(c,[10,dy,36,dy-1,55,dy+1,92,dy-1],'#6c7693',1.5);
    c.restore();
  }
  function letter(c,pose,texture){
    const held=clasp(),passing=held>0&&held<1;
    const stamp=s.step===5&&age>.18||s.step===6;
    if(pose===0){
      const seconds=s.step===3&&!reduced?age:2;
      const q=ease(.03,.54,seconds),lift=ease(.28,.91,seconds);
      c.save();c.transform(.975,-.228,.263,.98,24,275);
      frame(c,-1,-1,128,76,'#ce9270','#201627',0,3);
      const flap=41*cos(q*PI);
      if(flap<0)path(c,[0,0,63,flap,125,0],'#45262a',2,'#f8deb4');
      if(!passing)note(c,7,4-66*lift,1);
      path(c,[0,0,64,39,125,0,125,73,0,73,0,0],'#30162a',2.4,'#ffe6b7');
      path(c,[0,73,56,35,63,40,70,35,125,73],'#875040',1.8,'#f2cd9e');
      if(flap>=0)path(c,[0,0,63,flap,125,0],'#795142',2.4,'#fff0c7');
      for(let j=0;j<6;j++){
        const dx=2+20*j;
        path(c,[dx,72,dx+5,67,dx+14,67,dx+10,72],null,0,'#e84b37');
        if(flap>11)path(c,[dx,1,dx+5,6,dx+14,6,dx+10,1],null,0,'#ed5a44');
      }
      if(q<.73){
        const r=1-ease(.06,.73,q);
        oval(c,64+q*54,39-64*sin(q*PI),14*r,13*r,'#ac2728','#571931',2);
        oval(c,64+q*54,39-64*sin(q*PI),9*r,9*r,'#da4135','#7c202a',1.8);
      }
      if(seconds<.78)for(let i=0;i<10;i++){
        const r=19+seconds*115,a=i*2.7;
        star(c,63+r*sin(a),33+r*cos(a),max(0,6-7.5*seconds),i%3?cream:'#e63d32');
      }
      if(stamp&&!passing)seal(c,96,-28,20,'已寄');
      c.restore();
    }
    // The paper is a separate prop. Its trajectory continues through the pose change.
    if(pose!==0||passing){
      const [x,y,z]=s.branch?[146,336,1.39]:[181,330,1.19];
      const q=passing?held:1;
      if(passing&&pose!==0)frame(c,x,y,112*z,74*z,'#f1bc8a','#6f4135',0,2);
      c.save();
      c.translate(mix(15,x,q),mix(213,y,q)+sin(q*PI)*28);
      c.rotate(-.227*(1-q)+.11*sin(q*PI));c.scale(mix(1,z,q),mix(1,z,q));
      note(c,0,0,1);
      if(stamp)seal(c,89,34,20,'已寄');
      c.restore();
    }
    const hand=[
      [28,323,45,321,66,321,86,327,87,334,79,340,65,338,53,339,52,346,26,350],
      [126,405,145,402,165,405,185,412,188,425,183,432,187,438,191,443,186,452,181,454,181,465,273,465,271,452,265,448,270,430,262,428,264,418,296,404,309,401,321,407,323,476,126,476],
      [167,404,181,405,202,408,211,404,220,401,239,409,249,418,265,405,279,401,284,408,306,405,320,409,325,465,169,468]
    ][pose];
    c.save();c.beginPath();c.moveTo(hand[0],hand[1]);
    for(let j=2;j<hand.length;j+=2)c.lineTo(hand[j],hand[j+1]);
    c.closePath();c.clip();c.drawImage(texture,(pose%2)*512,pose===2?768:0,512,760,0,0,512,760);
    c.restore();
  }
  function expression(c,pose,t,prior){
    const at=prior?priorAge:age;
    const speaking=!prior&&by[s.step]==='阿岚'&&!reduced&&age>delay()&&s.visible<line().length;
    const phoneme=speaking&&!/[？！。，…]/.test(line()[s.visible])?[.75,.33,.94,.18,.6,.04][floor((age-delay())/.082)%6]:0;
    const [x,y,a,mouth]=[[249,247,-.19,20],[228,276,-.06,12],[245,249,-.22,21],[192,244,.28,19]][pose];
    c.save();c.translate(x,y);c.rotate(a);
    const pensive=pose===1;
    const opening=pensive?phoneme*.5:phoneme;
    if(speaking||pose===2){
      oval(c,0,pose===2?3:2,mouth+7,pensive?11:pose===2?21:16,'#fdb08c');
      const lip='#411d24',v=round(opening*16),width=round(mouth*(.95-.17*opening));
      if(v>2){
        const edge=pensive?2:-4;
        path(c,[-width,edge,-width*.4,-3,width*.44,-4,width,edge,width*.8,v*.53,width*.42,v,0,v+1,-width*.5,v,-width*.86,v*.42,-width,edge],lip,2.2,'#9b3933');
        if(v>6)path(c,[-width*.68,v*.7,-width*.35,v*.47,width*.3,v*.46,width*.65,v*.73,width*.35,v,0,v+1,-width*.43,v],null,0,'#ff7461');
        if(!pensive)path(c,[-width*.87,-3,width*.81,-3,width*.65,0,-width*.7,1],null,0,cream);
      }else{
        const k=pensive?-1:1;
        path(c,[-width,-3*k,-width*.76,0,-width*.22,k*2,width*.46,k*1.5,width*.9,-2*k,width,-4*k],lip,2.7);
        path(c,[-5,5,4,6,9,4],'#de6a50',2.2);
      }
    }
    c.restore();
    // In the close-up she looks straight at the reader, then smiles through the last words.
    if(pose===2&&s.step>=7&&!reduced&&(at<.71||at>1.68||s.step===7)&&t%4.5>.13){
      // A second static cel uses the same character's open eyes, at the same scale.
      for(const [x,y,dx,shape] of [
        [162,177,-1,[166,208,177,190,204,182,214,188,216,205,212,218,180,224,165,220]],
        [248,156,3,[247,183,250,169,268,163,286,166,299,177,298,194,286,203,251,204]]
      ]){
        c.save();c.beginPath();c.moveTo(shape[0],shape[1]);
        for(let i=2;i<shape.length;i+=2)c.lineTo(shape[i],shape[i+1]);
        c.closePath();c.clip();c.drawImage(globalThis.postcardArt[2],x+dx,y-1,57,51,x,y,57,51);
        c.restore();
      }
    }
    if(!reduced&&pose===3&&((prior||s.step===8)?at>.71&&at<.84:(t+.56)%3.71<.125)){
      for(const [outline,crease,lash] of [
        [[141,166,151,164,168,163,180,167,191,174,189,190,179,201,161,200,148,185],
          [145,168,156,165,169,167,181,173],[139,174,148,179,156,186,169,190,180,191,188,188,183,193,173,195,160,192,149,186,145,182]],
        [[219,194,225,188,242,189,246,194,245,206,237,219,222,217,217,207],
          [219,195,224,190,232,189,241,192],[217,204,224,209,234,210,239,207,246,202,243,210,238,214,228,215,221,211]]
      ]){
        const y=crease[1];
        path(c,outline,null,0,ramp(c,y-5,28,['#df805f','#ee9a78','#fbae8c']));
        path(c,crease,'#ac654d',1.8);
        path(c,lash,null,0,'#1c1020');
      }
    }
  }
  function placement(){
    const q=approach(),hand=s.step>=9,shift=s.step===6?1:aside();
    const distance=hand?(small?.54:.89):s.step>=7?(small?.715:.79):small?mix(.754,.715,shift):mix(.86,.9,shift);
    const near=small?(s.branch?1.12:1.28):1.55;
    const z=1/mix(1/distance,1/near,q);
    const middle=hand?(small?198:390):s.step>=7?(small?180:517):small?227:mix(652,405,shift);
    const x=mix(middle,w/2+(s.branch?12:small?66:96),q)
      +(hand&&s.branch&&q<=.63?52*z*ease(0,.63,q):0);
    const y=mix(small?73:34,small?73:-49,q);
    return [round(x-z*256),round(y),z];
  }
  let figure,shade;
  function portrait(stage,t,prior=false){
    const texture=globalThis.postcardArt?.[2];
    if(!texture?.width||cover()||s.step===1)return;
    const page=prior?8:s.step,away=s.branch===1;
    const pose=page>=9?3:page>=7?(away?2:3):clasp()>.62?(away?1:2):0;
    const [ox,oy,k]=placement(),glow=dusk()+impact()*(s.branch?.22:.31);
    if(glow&&!figure){
      figure=layer(stage,568,768);shade=layer(stage,568,768);
      figure.imageSmoothingEnabled=false;figure.lineJoin=figure.lineCap='round';
    }
    const c=glow?figure:stage;
    c.save();
    if(glow){c.clearRect(0,0,568,768);c.translate(56,0);}
    else{c.translate(ox,oy);c.scale(k,k);}
    c.save();c.imageSmoothingEnabled=false;
    const right=pose%2,lower=pose>=2;
    if(lower){
      c.beginPath();c.moveTo(500-512*right,0);c.lineTo(500-512*right,396);
      c.lineTo(464-512*right,414);c.lineTo(464-512*right,767);
      c.lineTo(512*right,767);c.lineTo(512*right,0);c.closePath();c.clip();
    }
    const offset=lower&&right?56:0;
    if(pose===3){
      // Keep her wrist. The palm below is free to release the ticket or ledger.
      c.beginPath();c.moveTo(-60,0);c.lineTo(530,0);c.lineTo(530,401);c.lineTo(313,403);
      c.lineTo(301,421);c.lineTo(271,481);c.lineTo(303,568);c.lineTo(522,575);
      c.lineTo(522,767);c.lineTo(-60,767);c.closePath();c.clip();
    }
    c.drawImage(texture,512*right-offset,lower?768:0,512+offset,765,-offset,0,512+offset,765);
    if(pose!==3&&page!==2)letter(c,pose,texture);
    expression(c,pose,t,prior);
    const shine=cos(t*2.4);
    if(shine>.76){
      const [px,py]=[[319,134],[329,157],[302,138],[266,151]][pose];
      star(c,px,py,round((shine-.76)*47),'#fffbc8');
    }
    c.restore();
    if(pose===3){
      const q=page>=9?release():1;
      palm(c,q);
      if(page<9||small&&q>.035)thumb(c,q,false);
    }
    c.restore();
    if(!glow)return;
    // The amber key and the cool shadow meet on the cap. A second silhouette,
    // offset away from the tower, leaves a thin light along the windward edge.
    const m=shade;
    m.save();m.clearRect(0,0,568,768);m.drawImage(c.canvas,0,0);
    const light=m.createLinearGradient(46,540,530,85);
    const hues=s.step===5&&s.branch?
      [[0,'#5988c6'],[.46,'#88b2d8'],[.78,'#acf1f4'],[1,'#d7ffff']]:
      [[0,'#a883bd'],[.46,'#e1a09f'],[.78,'#ffd299'],[1,'#ffecb8']];
    for(const [at,color] of hues)
      light.addColorStop(at,color);
    m.globalCompositeOperation='multiply';m.fillStyle=light;m.fillRect(0,0,568,768);
    m.globalCompositeOperation='destination-in';m.drawImage(c.canvas,0,0);
    c.save();c.globalAlpha=.86*glow;c.globalCompositeOperation='source-atop';c.drawImage(m.canvas,0,0);
    m.globalCompositeOperation='destination-out';m.drawImage(c.canvas,-4,2);
    m.globalCompositeOperation='source-in';m.fillStyle=s.step===5&&s.branch?'#cbffff':'#ffcb70';m.fillRect(0,0,568,768);
    c.globalAlpha=glow*(.71+.1*sin(t*2.7));c.drawImage(m.canvas,0,0);c.restore();m.restore();
    stage.save();stage.translate(ox,oy);stage.scale(k,k);stage.imageSmoothingEnabled=false;
    if(small&&page>=9){
      // In portrait orientation her pleated skirt continues below the lifted paper.
      path(stage,[-12,733,308,733,329,790,365,924,376,1024,-55,1024],ink,3,'#143248');
      path(stage,[17,743,-21,892,-29,1024,-57,1024,-53,913,-18,778,-11,743],'#190e1c',3,'#3e222a');
      path(stage,[23,740,43,742,-1,1018,-44,1018],null,0,'#142238');
      path(stage,[89,740,123,740,111,881,124,1024,27,1024],null,0,'#101d31');
      path(stage,[188,744,204,851,210,1024],'#10172c',5);
      path(stage,[253,743,285,842,317,1024],'#0c182d',4);
      path(stage,[303,736,314,738,339,811,368,923,382,1024,366,1024,346,886],null,0,'#ab673a');
      stage.drawImage(c.canvas,0,0,568,748,-56,0,568,748);
    }else stage.drawImage(c.canvas,-56,0);
    stage.restore();
  }
  function target(c,x,y,t,size=43){
    const r=round(size+sin(4*t)*3+notice*6);
    c.save();c.translate(round(x),round(y));
    for(let i=0;i<4;i++){
      c.rotate(PI/2);path(c,[-r,-r+15,-r,-r,r*-1+15,-r],ink,6);
      path(c,[-r,-r+15,-r,-r,r*-1+15,-r],gold,3);
    }
    c.restore();
  }
  function actionArt(c,t){
    if(s.step===2&&ready()){
      const [x,y]=small?[102,296]:[512,285];
      for(let i=0;i<3;i++)star(c,x+(i===2?52:-47)+8*i,y-48+61*(i%2),6+sin(t*5+i)*3,'#fff9ad');
    }
    if(s.step!==6&&s.step!==7)return;
    if(s.step===6&&age<1.66)c.globalAlpha=ease(1.32,1.66,age);
    const [ex,ey]=light();
    if(s.branch===0){if(s.step===6&&ready())target(c,ex,ey,t);c.globalAlpha=1;return;}
    const [x,y]=plane(),u=s.step===6?0:ease(0,1.43,age);
    function position(q){
      return [mix(x,ex,q),mix(y,ey+63,q)-sin(q*PI)*(small?130:169)+sin(q*PI*2)*22];
    }
    if(s.step===7){
      for(let j=1;j<=24;j++){
        const q=u-j*.019;
        if(q<0)break;
        c.globalAlpha=(1-j/25)*max(0,1-(age-1.42)*2.1);
        path(c,[...position(q),...position(q+.01)],'#fff4b8',2);
      }
      c.globalAlpha=1;
    }
    if(u<1){
      const [a,b]=position(u),scale=(small?.98:1.2)*(1-.9*u);
      airplane(c,a,b,scale,-.25-.52*cos(PI*u)+.18*sin(u*PI*2));c.globalAlpha=1;
      if(!u&&ready()){
        target(c,a,b,t,small?48:55);
        star(c,a+24,b+30,5+2*sin(t*5),gold);star(c,a-39,b-18,4,'#fffbea');
      }
    }else if(age<1.86){
      for(let i=0;i<9;i++){
        const r=(age-1.42)*121;
        star(c,ex+cos(i*.7)*r,ey+63+sin(i*.7)*r,6-r*.1,'#fffba8');
      }
    }
  }

  // Hand-lettered logo. Consecutive pairs are the end points of a two-pixel brush.
  const strokes=[
    [[0,19,2,14,2,1,16,1,16,14,17,18,18,19,19,18,19,15],[5,5,13,16],[13,5,11,10,8,14,5,16]],
    [[0,5,7,5],[3,0,3,18,2,19,1,19],[0,13,7,10],[9,2,19,2,19,10,9,10],[14,2,14,10],[9,2,9,17,11,19,17,19,19,17,19,15]],
    [[5,0,3,5,0,8],[3,5,3,19],[12,0,13,1],[7,4,19,4],[8,7,18,7],[8,10,18,10],[8,13,18,13,18,19,8,19,8,13]],
    [[0,1,3,4],[0,8,3,8,3,16,0,19],[3,16,8,19,19,19],[8,0,10,2],[16,0,14,2],[6,5,18,5],[6,10,19,10],[12,5,12,10,10,14,6,16],[13,11,18,16]],
    [[0,1,11,1],[6,2,1,8,11,8],[9,5,11,9],[6,9,6,17],[1,13,11,13],[0,19,11,17],[14,4,14,14],[19,0,19,18,18,19,16,19]]
  ];
  const logo=[];
  for(const [letter,lines] of strokes.entries()){
    const rows=Array.from({length:21},()=>[]);
    for(const points of lines)for(let i=2;i<points.length;i+=2){
      const x=points[i-2],y=points[i-1],a=points[i],b=points[i+1],n=max(abs(a-x),abs(b-y));
      for(let j=0;j<=n;j++){
        const px=round(mix(x,a,j/n)),py=round(mix(y,b,j/n));
        rows[py][px]=rows[py][px+1]=rows[py+1][px]=rows[py+1][px+1]=1;
      }
    }
    rows.forEach((row,y)=>{
      for(let x=0;x<row.length;x++){
        if(!row[x])continue;
        const left=x;while(row[x+1])x++;
        logo.push([left+letter*25,y,x-left+1]);
      }
    });
  }
  function title(c,t,reveal=1){
    c.save();c.globalAlpha*=ease(0,.63,reveal);
    const d=small?2.85:5,baseX=round((w-121*d)/2),baseY=small?143:124;
    const banner=s.resume===11?'收到'+routes[s.last]:'八 月 十 七 日';
    c.save();c.translate(baseX,baseY);
    for(const [dx,dy,pad,col] of [
      [d*.6,d*1.58,d*.78,'#17183fa8'],[0,d*.85,d*.67,ink],[0,0,d*.66,ink],[0,d*.44,0,'#ffba74'],[0,0,0,'#fffce5']
    ]){
      c.fillStyle=col;
      for(const [x,y,a] of logo)c.fillRect(round(dx+x*d-pad),round(dy+y*d-pad),Math.ceil(a*d+pad*2),Math.ceil(d+pad*2));
    }
    c.restore();
    for(let i=0;i<4;i++){
      const sign=i%2?-1:1;
      star(c,w/2+sign*d*(i>1?52:67),baseY+d*(i>1?-2:10),d*(1.55+.45*cos(t*3+i)),i%2?gold:cream);
    }
    const y=baseY+d*21+(small?49:57);
    const b=s.resume===11?(small?224:276):(small?170:206);
    frame(c,w/2-b/2,y-20,b,40,ink,'#fff3ce',3);
    label(c,banner,w/2,y+1,small?18:22,cream,700,'center');
    const crown=baseY-(small?49:55);
    if(s.resume!==11)mail(c,w/2,crown,small?1.17:1.55);
    else if(s.last)airplane(c,w/2,crown,small?.46:.61,-.27);
    else{
      oval(c,w/2,crown-12,small?17:21,small?17:21,'#ffb44180');
      tower(c,w/2,crown+3,small?.43:.56);
    }
    for(const sign of [-1,1])for(let i=0;i<3;i++){
      const a=w/2+sign*(small?27:35),b=a+sign*(3-i)*(small?10:15);
      path(c,[a,baseY-(small?55:64)+i*8,b,baseY-(small?55:64)+i*8],cream,4);
    }
    c.restore();
    const buttons=controls(false);
    for(const b of buttons){
      c.save();c.globalAlpha*=ease(.4+.08*buttons.indexOf(b),.85+.07*buttons.indexOf(b),reveal);
      const selected=(buttons.some(a=>a.id===focus)?focus:buttons[0].id)===b.id;
      const active=press?.action===b.id;
      const x=b.x-b.w*.5,y=b.y+(active?3:0);
      frame(c,x,y-b.h/2,b.w,b.h,selected?'#dc4937':paper,ink,active?1:5);
      if(selected){
        c.fillStyle='#ff8362';c.fillRect(x+5,y-25,b.w-10,3);
        path(c,[x+22,y-8,x+33,y,x+22,y+8],null,0,cream);
      }
      label(c,b.caption,b.x,y+1,small?23:26,selected?cream:ink,700,'center');
      if(b.id==='book'){
        for(let i=0;i<2;i++)oval(c,x+b.w-35+i*14,y,4.7,4.7,s.records[i]===11?gold:'transparent',selected?cream:blue,1.8);
      }
      c.restore();
    }
  }
  function header(c){
    const b=item('book'),x=b.x-b.w/2,y=b.y-b.h/2;
    frame(c,x,y,b.w,b.h,cream,ink,3);
    const hot=focus==='book';
    mail(c,x+(small?25:32),b.y,small?.82:1);
    label(c,'投递簿',x+(small?43:58),b.y+1,small?19:24,hot?red:ink,700);
    for(let i=0;i<5;i++){
      c.fillStyle=s.step/2>i?'#ee6344':'#dbc6a0';
      c.fillRect(round(x+b.w-(small?46:99)+i*(small?7.4:17)),round(b.y-(small?6:8)),small?5:13,small?12:16);
    }
    const cx=w-x-(small?138:188);
    frame(c,cx,y,small?138:188,b.h,cream,ink,3);
    const q=dusk(),light=round(mix(12*60+10+min(s.step,5),18*60+35+max(s.step-6,0),q));
    const time=floor(light/60)+':'+String(light%60).padStart(2,'0');
    const tx=cx+(small?26:37);
    oval(c,tx,b.y,small?12:15,small?12:15,null,q>.5?red:blue,2.4);
    const angle=(light%60)/60*2*PI;
    path(c,[tx-3,b.y-7,tx,b.y,tx+9*sin(angle),b.y-9*cos(angle)],q>.5?red:blue,2.5);
    number(c,time,cx+(small?86:111),b.y,small?3:4,ink);
  }
  function arrow(c,x,y,d,color){
    path(c,[x,y-6,x+6*d,y,x,y+6],color,3);
  }
  function dialogue(c,t){
    const x=small?14:44,b=w-2*x,a=(small?779:689)-top;
    const talking=by[s.step],answer=s.step===3;
    c.save();
    const replying=s.step===4||s.step===5;
    if(replying&&!reduced){
      const tilt=s.step===4?ease(.07,.41,age):1;
      const lift=impact();
      c.translate(w*.5,top-6*lift);c.rotate((s.branch?-.016:.012)*(small?.49:1)*(tilt+lift*.62));c.translate(-w*.5,-top);
    }
    const tone=replying?ramp(c,top,a,['#fffaf0',s.branch?'#d8f1f8':'#ffeab1']):'#fffaf0';
    frame(c,x,top,b,a,tone,ink,5);
    c.fillStyle=replying?(s.branch?'#44afc1':'#ecaa37'):'#f0dbc2';
    c.fillRect(x+4,top+a-6,b-8,4);
    if(s.step===5&&age>.37){
      // A route stamp appears in the margin after its matching mark hits the letter.
      const q=ease(.37,.68,age),away=s.branch===1;
      const fit=(small?.61:.89)*(1+.34*(1-q));
      c.save();c.translate(w-x-(small?44:77),top+(small?-6:46)-15*(1-q));
      c.globalAlpha*=q;c.rotate((away?.10:-.086)+(1-q)*.22);c.scale(fit,fit);
      for(const [n,color] of [[4,ink],[0,cream]]){
        c.fillStyle=color;
        c.fillRect(-42-n/2,-44-n/2,84+n,88+n);
        for(let i=0;i<8;i++){
          for(const d of [-1,1]){
            c.fillRect(-39+10*i-n/2,44*d-3-n/2,7+n,6+n);
            c.fillRect(42*d-3-n/2,-41+11*i-n/2,6+n,7+n);
          }
        }
      }
      const color=away?'#b64538':'#216e81';
      c.fillStyle=color;c.fillRect(-37,-39,74,78);
      c.fillStyle=away?'#ffcd81':'#a0e9df';c.fillRect(-34,-36,68,72);
      oval(c,13,-16,11,11,'#fffad3');
      c.fillStyle=color;c.fillRect(-34,13,68,23);
      if(away)airplane(c,0,-1,.53,-.42);else tower(c,-4,-1,.61);
      for(let i=0;i<3;i++)path(c,[-32+i*21,27,-26+i*21,24,-19+i*21,27],cream,2);
      const inked=ease(.68,1.07,age);
      if(inked){
        c.globalAlpha*=.78*inked;
        oval(c,-39,7,23,23,null,'#40244b',2.4);
        oval(c,-39,7,18,18,null,'#40244b',1.8);
        star(c,-39,7,9,'#40244b');
        for(const y of [-5,5,15]){
          const line=[-62,y];
          for(let j=1;j<=16;j++)line.push(-62-4*j*inked,y-5*sin(j*.64));
          path(c,line,'#40244b',2.4);
        }
      }
      c.restore();
    }
    const other=small?19:29,letter=small?21:29;
    if(talking){
      const width=(small?20:25)*talking.length+(small?32:49);
      frame(c,x+(small?13:24),top-(small?28:31),width,small?39:45,s.step===3?blue:'#c83f33',ink,3);
      label(c,talking,x+(small?13:24)+width/2,top-(small?7:8),small?19:23,cream,700,'center');
    }
    // Lay out complete phrases before revealing any of the characters.
    const rows=[''];
    for(const phrase of line().match(/[^。，？！]+[。，？！]?」?/g)){
      const row=rows.at(-1);
      if(small&&(row.length+phrase.length>16||s.step===10&&row.endsWith('。')))rows.push(phrase);
      else rows[rows.length-1]+=phrase;
    }
    let remaining=s.visible;
    for(let i=0;i<rows.length&&remaining>0;i++){
      label(c,rows[i].slice(0,remaining),x+other,top+(small?42:52)+i*31,letter,ink,550);
      remaining-=rows[i].length;
    }
    const baseline=small?748:650;
    c.fillStyle='#e2d5bf';c.fillRect(x+other,baseline-(small?28:31),b-other*2,1.5);
    for(const id of s.step>=4?['prev','again']:['prev']){
      const el=item(id);
      const color=focus===id?red:'#475a71';
      if(id==='prev')arrow(c,el.x-(small?34:49),baseline,-1,color);
      label(c,el.caption,el.x+(id==='prev'?8:0),baseline+1,small?18:24,color,600,'center');
      if(id==='again'){
        c.fillStyle='#d5c6ac';c.fillRect(el.x-el.w/2,baseline-9,1.5,18);
      }
    }
    if(answer){
      label(c,ready()?'选择你的回答':'点一下显示全文',w-x-other,baseline+1,small?18:24,notice?red:blue,600,'right');
    }else{
      const next=item('next'),color=ready()?red:blue;
      const rx=w-x-other-17;
      label(c,next.caption,rx-8,baseline+1,small?19:26,color,700,'right');
      const p=rx+4+round(2*sin(t*4.5));
      path(c,[p,baseline-6,p+10,baseline,p,baseline+6],null,0,color);
      if(notice>0||focus==='object'){
        c.fillStyle=color;c.fillRect(rx-next.caption.length*(small?19:26)-8,baseline+17,next.caption.length*(small?19:26),2);
      }
    }
    c.restore();
  }
  // The pen follows the stroke order, including lifts. No dependency on system handwriting fonts.
  const penStrokes={
    一:[[1,10,7,9,16,8]],
    言:[[7,0,9,2],[0,5,8,4,16,3],[3,8,13,6.6],[3,10.5,13,9.5],[3,13,4,17],[3,13,13,12,12,16],[4,17,12,16]],
    为:[[3,2,5,4],[10,0,8,7,5,13,0,17],[1,8,15,5,14,12,12,17,9,15],[8,10,10,12]],
    定:[[8,0,8,2],[1,3,0,6],[1,4,16,2,14,5],[3,8,13,6],[8,7,8,14],[8,11,13,10],[4,10,3,14,0,17],[3,13,8,15,17,16]],
    路:[[0,2,1,7],[1,2,6,1,5,6],[1,7,5,6],[3,6,3,14],[3,10,6,9],[0,11,0,15,7,13],[11,0,7,6],[10,3,16,2,13,6,7,11],[9,5,12,8,17,9],[8,11,9,17],[9,11,15,10,14,16],[9,17,14,16]],
    顺:[[1,3,2,9,0,15],[4,2,4,13],[7,1,7,16],[9,2,16,1],[13,2,11,5],[9,5,9,12],[9,5,15,4,15,12],[12,7,12,12,10,15,7,17],[13,13,16,16]],
    风:[[3,1,3,9,2,14,0,17],[3,2,13,0,13,10,14,15,16,17,17,13],[11,4,9,9,4,15],[6,5,11,13]],
    '！':[[4,1,2,11],[1,15,1,16]]
  };
  const inkLines={};
  for(const [id,note] of [['away','一路顺风！'],['home','一言为定！']]){
    const lines=[];
    [...note].forEach((ch,j)=>{
      for(const line of penStrokes[ch])lines.push(line.map((v,k)=>v+(k%2?j%2:21*j)));
    });
    lines.push([1,22,25,21,49,21.5,63,22,84,21,76,23]);
    inkLines[id]=lines;
  }
  function replies(c){
    const signed=s.step>=5,locked=s.step!==3,selected=locked?s.branch:s.choice;
    const since=s.step===6?2:age;
    const move=!locked?0:signed||reduced?1:ease(.06,.41,age);
    const b=small?374:742-280*move,a=small?61:56,cx=w/2+(small?0:140*move);
    for(let i=0;i<2;i++){
      const active=i===selected,chosen=active&&locked;
      const base=(small?385:332)+i*(small?79:73);
      const y=small&&locked?mix(base,chosen?464:543,move):base;
      const progress=s.step===3?ease(.92+i*.21,1.19+i*.21,age):1;
      if(progress===0)continue;
      c.save();c.translate(cx,y+round((1-progress)*8));
      if(!active&&locked){
        const q=signed?ease(.03,.51,since):ease(.04,.44,since);
        c.globalAlpha*=signed?.54*(1-q):1-.46*q;
        if(!reduced){c.rotate((i?1:-1)*q*(signed?.038:.017));c.translate(signed?-24*q:8*q,0);}
      }else if(chosen&&!reduced&&s.step===4)c.translate(round(7*sin(age*30)*max(0,1-age*3)),0);
      else c.globalAlpha*=progress;
      const fill=!active&&locked?'#d8d1c5':chosen?'#fff5cf':active?'#e7f8ff':'#fffaf1';
      const tint=chosen?red:active?blue:ink;
      frame(c,-b/2,-a/2,b,a,fill,tint,4);
      if(active){
        c.fillStyle=tint;c.fillRect(-b/2+2,-a/2+3,6,a-6);
        if(locked){
          const q=signed||reduced?1:ease(0,.19,since);
          frame(c,-b/2+16,-11,22,22,tint,tint,0,2);
          path(c,[-b/2+20,0,-b/2+25,q*5,-b/2+25+10*q,5*q-11*q],cream,3);
        }else path(c,[-b/2+22,-8,-b/2+34,0,-b/2+22,8],null,0,tint);
      }
      label(c,choices[i],-b/2+(small?48:57),1,small?20:26,active?tint:locked?'#495565':ink,active?700:550);
      if(chosen&&signed){
        const q=ease(.03,.18,since);
        if(q>0){
          c.save();
          c.translate(b/2-(small?41:64),-2-(small&&!s.branch?79*(1-q):0));
          c.globalAlpha*=q;c.scale(1.43-q*.43,1.43-q*.43);
          seal(c,0,0,small?29:38,'已寄');c.restore();
        }
      }else if(chosen&&ready()){
        const x=b/2-(small?41:64);
        const pending=press?.action==='object',z=(pending?2:0)-(small&&!s.branch?79:0),bw=small?66:109;
        if(small&&!s.branch){
          oval(c,x,0,22,22,null,'#ca9770',1.8);
          frame(c,x-10,z-34,20,19,red,'#8a2929',0,2);
          frame(c,x-18,z-44,36,16,'#f8784e','#8a2929',1,3);
          path(c,[x-7,-46,x,-41,x+7,-46],ink,5);
          path(c,[x-7,-46,x,-41,x+7,-46],cream,2.6);
        }
        frame(c,x-bw/2,-20+z,bw,40,focus==='object'?'#9b2b32':red,'#8a2929',pending?0:3);
        label(c,small?'盖戳':'点此盖戳',x,z+1,small?18:21,cream,700,'center');
      }else if(!locked&&!small){
        number(c,'0'+(i+1),b/2-36,0,2,active?blue:ink);
      }
      c.restore();
    }
    if(!signed)return;
    const y=small?543:332+(1-s.branch)*73;
    const strokes=s.branch?inkLines.away:inkLines.home;
    const distance=ease(.31,1.58,since)*strokes.length;
    c.save();c.translate(cx,y);c.rotate(-.061);
    c.scale(small?1.77:2.33,small?1.77:2.33);c.transform(1,0,-.12,1,-43,-8);
    c.lineCap=c.lineJoin='round';
    for(const [color,width] of [['#fff5dc',4.2],['#b82731',1.68]]){
      for(let j=0;j<distance;j++){
        const points=strokes[j];
        const q=min(1,distance-j)*(points.length/2-1),k=floor(q)*2;
        const trace=points.slice(0,k+2);
        if(k<points.length-2)trace.push(mix(points[k],points[k+2],q%1),mix(points[k+1],points[k+3],q%1));
        path(c,trace,color,width*(j===strokes.length-1?.69:1));
      }
    }
    c.restore();
  }

  // A ticket turns about its vertical axis. The duty roster pivots at the binder rings.
  function receipt(c,x,y,k,branch,turn,angle=0){
    const color=branch?'#b34034':'#175c72';
    c.save();c.translate(x,y);c.scale(k,k);c.rotate(angle+(branch?.028:-.024));
    function sheet(reverse){
      frame(c,-200,-145,400,270,cream,ink);
      c.fillStyle=color;c.fillRect(-198,-143,396,58);
      c.fillStyle=branch?'#ee8651':'#5cabb1';c.fillRect(-198,-90,396,5);
      label(c,routes[branch],-165,-114,27,cream,750);
      label(c,reverse?'08 / 17':branch?'单 程':'八 月',170,-113,21,cream,650,'right');
      if(!reverse){
        // A two-color miniature printed on the paper, visible even at phone scale.
        c.save();c.translate(-101,4);c.beginPath();c.arc(0,0,66,0,tau);c.clip();
        c.fillStyle=branch?'#f39755':'#8fcfdb';c.fillRect(-68,-69,136,138);
        oval(c,17,-16,24,24,'#ffec93');
        path(c,[-68,21,-24,-2,21,11,45,2,68,8,68,68,-68,68],null,0,branch?'#bb513c':'#267887');
        c.fillStyle=branch?'#713655':'#21567b';c.fillRect(-67,22,134,48);
        for(let i=0;i<15;i++){
          c.fillStyle=i%4?'#ffe887':'#ffdacf';c.fillRect((i*33%81)-42,26+i%7*5,9+i%8,2);
        }
        if(branch)airplane(c,-5,-3,.82,-.38);
        else tower(c,-10,-14,.85);
        c.restore();
        oval(c,-101,4,66,66,null,color,3);
        number(c,'17',75,-6,11,color);
        label(c,branch?'八 月   ·   往 海 岬':'值  班  日',75,64,19,color,700,'center');
        path(c,[-170,87,170,87],color,1.1);
        label(c,branch?'NO.  0817 — 01':'海 岬 灯 塔',-168,104,15,color,700);
        for(let i=0;i<27;i++){
          c.fillStyle=color;c.fillRect(64+4*i,95,i%3+1,17);
        }
      }else if(!branch){
        label(c,'年 份',-159,-56,18,blue,700);
        label(c,'上 半 夜',-4,-56,18,blue,700,'center');
        label(c,'下 半 夜',123,-56,18,blue,700,'center');
        path(c,[-68,-77,-68,103],blue,1);path(c,[63,-77,63,103],blue,1);
        for(let i=0;i<3;i++){
          const y=-15+46*i;
          path(c,[-169,y-24,169,y-24],blue,1);
          label(c,['第八年','第九年','第十年'][i],-160,y,21,ink,600);
          label(c,'阿岚',-3,y,27,blue,700,'center',pen);
          if(i===2){
            label(c,'我',123,y,32,red,700,'center',pen);
            oval(c,122,y,28,21,null,red,2);
          }else path(c,[92,y+9,149,y+9],'#97754d',1.8);
        }
        path(c,[-169,100,169,100],blue,1.5);
      }else{
        c.fillStyle='#ffecd1';c.fillRect(-181,-65,362,169);
        label(c,'乘船日期',-161,-35,19,color,700);
        label(c,'____ 年   08 月   17 日',-46,-35,21,ink,700);
        path(c,[-161,-11,161,-11],'#c89471',1.5);
        label(c,'每年今天，凭票回家。',-160,27,24,ink,700,'left',pen);
        label(c,'—— 阿岚',-41,74,20,ink,700,'left',pen);
        seal(c,127,59,39,'有效');
      }
    }
    const q=ease(0,1,turn),theta=PI*q,edge=cos(theta),lift=sin(theta);
    if(branch){
      const size=max(.009,abs(edge)),dx=7*lift;
      c.save();c.translate(-18*lift,-18*lift);
      c.transform(size,.077*lift,0,1+.07*lift,0,0);
      frame(c,-201+dx/size,-141,402,272,'#e1ba86',ink,5);
      sheet(edge<0);
      if(lift>.01){
        c.fillStyle='#653339';c.globalAlpha*=.25*lift;
        c.fillRect(-198,-143,396,266);
      }
      c.restore();
    }else{
      frame(c,-202,-136,404,272,'#e1ba86',ink,8);
      frame(c,-201,-141,402,272,'#f9dba7',ink);
      sheet(true);
      if(q<1){
        c.save();c.translate(0,-143);
        if(edge>0){
          c.fillStyle='rgba(33,21,55,'+lift*.28+')';
          c.fillRect(-197,0,394,270*edge+lift*48);
          c.transform(1+lift*.04,0,0,edge,0,0);c.translate(0,143);
          sheet(false);
          c.fillStyle='rgba(255,244,179,'+lift*.46+')';c.fillRect(-198,-142,396,266);
        }else{
          // The lifted leaf folds behind the top of the book, leaving the ruled page in place.
          const pageHeight=lift*(-edge)*(small&&!s.book?233:420);
          frame(c,-199,-pageHeight,398,pageHeight+4,'#eddbbd','#473040',0,2);
          c.save();c.beginPath();c.rect(-195,-pageHeight+3,390,pageHeight);c.clip();
          c.globalAlpha*=.48;c.fillStyle='#b18664';
          for(let j=0;j<5;j++)c.fillRect(-174,-38-j*29,348,2);
          c.restore();
        }
        c.restore();
      }
    }
    if(!branch)for(const x of [-145,-126,126,145]){
      oval(c,x,-133,5,5,ink);
      frame(c,x-4,-157,9,27,'#ffc156',ink,0,2);
    }
    c.restore();
  }
  function palm(c,q){
    const skin='#ffad86',shade='#ba5942',edge='#210f21';
    // Four fingers support the ticket from below. The thumb overlaps its near edge
    // and uncurls before the reader takes it.
    const tip=12*q;
    path(c,[280,438,303,420,317,424,333,442,353,450,379,446-tip,390,449-tip,392,454-tip,
      389,458-tip,399,457-tip,405,460-tip,403,467-tip,390,475-tip,394,480-tip,387,488-tip,
      361,499-tip,335,500-tip,321,498-tip,296,481,276,477,266,468],edge,3.8,shade);
    path(c,[268,467,285,426,301,419,316,422,328,436,342,446,352,450,383,446-tip,
      390,450-tip,389,456-tip,355,470-tip,382,460-tip,400,459-tip,402,464-tip,382,476-tip,
      344,484-tip,384,475-tip,391,478-tip,380,486-tip,355,492-tip,332,492-tip,
      312,483,303,473,286,469],null,0,skin);
    path(c,[249,448,270,427,286,422,301,427,302,466,280,477,267,476,258,466],
      null,0,ramp(c,428,49,['#ffb18b','#ffad86','#f49d79','#ba5942']));
    path(c,[282,427,297,420,310,420,319,425],null,0,'#ffecaa');
    path(c,[276,476,298,480,306,482],edge,3);
    path(c,[313,470,337,475-tip,351,472-tip],shade,2.7);
    path(c,[367,448-tip,383,446-tip,389,449-tip],'#ffde99',3.3);
  }
  function thumb(c,q,lit){
    const skin=lit?'#efa16b':'#ffad86',shade=lit?'#9f473b':'#ba5942';
    const v=ease(0,.66,q);
    path(c,[278,433,288,426,302,420,313,422,324,423-9*v,339-7*v,423-15*v,347-8*v,426-19*v,
      351-9*v,430-20*v,350-10*v,437-20*v,342-11*v,442-17*v,328,445-12*v,
      319,451-9*v,310,457-5*v],null,0,skin);
    path(c,[292,424,302,420,313,422,324,423-9*v,339-7*v,423-15*v,347-8*v,426-19*v,
      351-9*v,430-20*v,350-10*v,437-20*v,342-11*v,442-17*v,328,445-12*v,
      319,451-9*v],'#28131d',3);
    path(c,[296,424,307,423,318,426-6*v,335-7*v,426-15*v,343-9*v,428-17*v],lit?'#ffcd76':'#ffe39e',3.6);
    path(c,[339-8*v,439-16*v,326,442-12*v,315,449-7*v],shade,2.4);
  }
  function give(c){
    const q=release(),[ox,oy,k]=placement(),[x,y,size]=card();
    const a=sin(PI*q);
    receipt(c,mix(ox+381*k,x,q),mix(oy+427*k,y,small?q*(2-q):q)+a*(small?9:-87),
      mix(k*.416,size,q)+a*.055,s.branch,s.turn,-.194*(1-q)+a*.082);
    if(!small||q<=.035){
      c.save();c.translate(ox,oy);c.scale(k,k);thumb(c,q,true);c.restore();
    }
  }
  function book(c){
    c.fillStyle='#101735ab';c.fillRect(0,0,w,h);
    const buttons=controls();
    if(s.preview>=0){
      const i=s.preview;
      label(c,'投递簿  ·  回看',w/2,small?125:56,small?23:28,cream,700,'center');
      receipt(c,w/2,small?323:285,small?.86:1.26,i,s.reviewTurn);
      const text=(s.reviewTurn>.5?words[10]:words[9])[i];
      const cut=small&&text.length>17?text.indexOf('。')+1:text.length;
      label(c,text.slice(0,cut),w/2,small?499:484,small?19:23,cream,600,'center');
      if(cut<text.length)label(c,text.slice(cut),w/2,530,19,cream,600,'center');
      label(c,s.records[i]>=10?'点信物翻面':'尚未翻面',w/2,small?575:531,small?17:19,gold,600,'center');
    }else{
      const px=small?15:312,py=small?119:108,pw=w-2*px;
      frame(c,px,py,pw,small?543:500,cream,ink,5);
      label(c,'投递簿',px+(small?27:52),py+51,small?30:36,ink,800);
      label(c,s.records.filter(n=>n===11).length+' / 2  封读完',w-px-(small?29:51),py+53,small?17:20,blue,700,'right');
      path(c,[px+24,py+91,w-px-24,py+91],'#c6af8a',1.6);
      for(let i=0;i<2;i++){
        const y=small?291+i*138:280+i*122;
        const entry=s.records[i];
        if(!small){
          if(i)airplane(c,px+84,y,.62,-.25);
          else tower(c,px+84,y,.66);
        }
        const x=px+(small?30:145);
        label(c,entry?routes[i]:i?'去远方':'留在岛上',x,y-(small?37:16),small?21:24,entry?ink:'#5f6977',700);
        label(c,entry===11?'已读完':entry>=9?'收到信物':entry?'已寄出':'尚未寄出',x,y+(small?6:20),small?16:18,entry===11?red:blue,600);
        c.fillStyle='#d5c6a9';c.fillRect(px+24,y+60,pw-48,1);
      }
      label(c,s.local?'自动保存在这台设备上':'进度只在本次阅读中保留',w/2,small?627:578,small?16:17,'#605744',500,'center');
    }
    for(const b of buttons){
      if(b.id==='flip')continue;
      const selected=focus===b.id;
      frame(c,b.x-b.w*.5,b.y-b.h*.5,b.w,b.h,selected?'#ca4334':paper,ink,3);
      label(c,b.caption,b.x,b.y+1,small?18:20,selected?cream:ink,700,'center');
    }
  }
  // A wind-driven, stepped paper edge reveals each new setup. The painted plates
  // are locked to their own cameras throughout the wipe.
  function enterTerrace(c,t){
    if(reduced||age>=.47)return;
    const q=ease(.01,.47,age),edge=mix(-100,w+100,q);
    c.save();
    c.beginPath();
    for(let i=0;i<top;i+=9){
      const offset=round((edge+64*sin(i*.007)+12*sin(i*5.7))/5)*5;
      c.rect(offset,i,w-offset,9);
    }
    c.clip();shore(c,t,dusk(),'landing');
    c.restore();
    for(let i=0;i<top;i+=9){
      const x=round((edge+64*sin(i*.007)+12*sin(i*5.7))/5)*5;
      c.fillStyle=i%4?'#ffedb2':'#fff9e9';c.fillRect(x,i,5,9);
      if(i%3===0)c.fillRect(x-12,i,4,4);
    }
  }
  function draw(c){
    c.save();const t=reduced?.8:clock;
    const shot=cover()?'meadow':s.step===1?'landing':'terrace';
    shore(c,t,dusk(),shot);
    if(s.book)book(c);
    else if(cover()){
      breeze(c,t);
      if(s.step===11&&!reduced&&age<.55){
        // The last page flies into the book before the cover lettering returns.
        const q=ease(0,.52,age),[x,y,k]=card(),cx=small?88:139,cy=small?39:45;
        c.fillStyle='rgba(25,18,61,'+.26*(1-q)+')';c.fillRect(0,0,w,h);
        receipt(c,mix(x,cx,q),mix(y,cy,q)-sin(q*PI)*64,k*(1-.96*q),s.last,1,-q*.35);
        mail(c,cx,cy,1+sin(q*PI)*.39);
      }
      title(c,t,s.step===11&&!reduced?ease(.38,1.05,age):1);
    }else{
      if(s.step===4||s.step===5)replySky(c,t);
      const hold=s.step===6&&!reduced&&age<1.56;
      if(s.step!==6||hold){
        c.save();
        // Keep the bottom of the painted figure behind the dialogue window.
        if(approach()<.53){c.beginPath();c.rect(0,0,w,top+96);c.clip();}
        if(hold)c.globalAlpha=1-ease(1.12,1.56,age);
        if(!reduced&&(s.step===7||s.step===8&&fromPage===7)){
          const appeared=s.step===7?age:priorAge+age;
          c.globalAlpha=ease(1.43,1.89,appeared);
        }
        portrait(c,t,s.step===9&&approach()>.63);
        if(hold&&age<.34){c.globalAlpha=1-ease(0,.34,age);replies(c);}
        c.restore();
      }
      breeze(c,t);actionArt(c,t);
      if(s.step>=3&&s.step<=5)replies(c);
      if(s.step===9&&approach()<=.63||s.step===10)give(c);
      if(s.step===2)enterTerrace(c,t);
      header(c);dialogue(c,t);
      if(s.step===1&&!reduced&&age<.41){
        c.globalAlpha=.72*(1-ease(.01,.41,age));c.fillStyle='#fff4c4';c.fillRect(0,0,w,h);c.globalAlpha=1;
      }
    }
    c.restore();
  }
  function replay(frame){
    const actions={223:'start',428:'next',590:'object',778:'pick1',1035:'object',1340:'next',
      1487:'object',1608:'next',1762:'next',1944:'object',2114:'next'};
    const id=actions[frame];
    if(frame===717)key('ArrowDown');
    if(id){
      const b=item(id);
      if(b){const p={id:1,x:b.x,y:b.y};down(p);up(p);}
    }
    return frame>=2220;
  }
  return {get w(){return w;},get h(){return h;},state:s,resize,draw,describe,down,move,hover,up,blur,key,tick,replay};
}
