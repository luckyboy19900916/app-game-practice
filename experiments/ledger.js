// 方格小账. Entries are chronological, signed integer cents. All balances are derived.
function ledger(store,reduced=false){
  const storage='studies:ledger:v1';
  const blue='#223989',red='#c01c2b',green='#117e3d',ink='#1d295b',gray='#515866',paper='#fdfbf8',edge='#e2e4e9';
  const face='"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';
  const pen='"HanziPen SC","Hannotate SC","Kaiti SC","STKaiti","KaiTi","Songti SC",serif';
  const sum=p=>p.entries.reduce((n,e)=>n+e.delta,0);
  const s={
    shop:'',people:[],page:'setup',modal:'',selected:-1,entry:-1,
    name:'',amount:'',note:'',query:'',focus:'',error:'',slip:false,
    listScroll:0,historyScroll:0,mode:store?'local':store===null?'sample':'memory',
    get balance(){return s.selected<0?0:sum(s.people[s.selected]);},
    get total(){return s.people.reduce((n,p)=>n+sum(p),0);}
  };
  // Leave unreadable data alone. If a browser denies storage the session can still be used.
  try{
    const raw=store?.getItem(storage);
    if(raw!=null){
      const {shop,people}=JSON.parse(raw);
      const validName=n=>typeof n==='string'&&n.trim()&&n.length<=18;
      if(!validName(shop)||!Array.isArray(people))throw Error();
      for(const p of people){
        if(!validName(p.name)||!Array.isArray(p.entries))throw Error();
        let due=0;
        for(const e of p.entries){
          if(!Number.isSafeInteger(e.delta)||!e.delta||Math.abs(e.delta)>999999999||
             (due+=e.delta)<0||typeof e.note!=='string'||e.note.length>32||
             !Number.isFinite(e.at)||!Number.isFinite(new Date(e.at).getTime()))throw Error();
        }
      }
      s.shop=shop;s.people=people;s.page='list';
    }
  }catch{s.mode='memory';}
  function save(){
    if(s.mode!=='local')return;
    try{store.setItem(storage,JSON.stringify({shop:s.shop,people:s.people}));}
    catch{s.mode='memory';}
  }
  function examples(){
    const today=Date.now();
    // Four fictional customers fit on the first page at both widths.
    s.people=[
      ['林小满',[[50000,'一箱素描本',20],[12000,'彩铅和画纸',2]]],
      ['周禾',[[35000,'书法课用纸',1]]],
      ['许阿姨',[[33000,'水彩套装',7]]],
      ['陈冬',[[30000,'班级画册',9],[-8000,'先付一部分',5]]]
    ].map(([name,items])=>({name,entries:items.map(([delta,note,days])=>({delta,note,at:today-days*86400000}))}));
    save();
  }
  const customer=()=>s.people[s.selected];
  const grouped=v=>String(v).replace(/\B(?=(\d{3})+(?!\d))/g,',');
  const money=n=>'¥'+grouped(Math.floor(Math.abs(n)/100))+'.'+String(Math.abs(n)%100).padStart(2,'0');
  const signed=n=>(n<0?'− ':'+ ')+money(n);
  const date=at=>{const d=new Date(at);return d.getFullYear()+' 年 '+(d.getMonth()+1)+' 月 '+d.getDate()+' 日';};
  const visible=()=>s.people.map((p,id)=>({p,id,due:sum(p)}))
    .filter(({p})=>p.name.toLowerCase().includes(s.query.trim().toLowerCase()))
    .sort((a,b)=>b.due-a.due);
  function amountError(){
    if(!/^\d{1,7}(\.\d{0,2})?$/.test(s.amount))return '请填 7 位以内的金额，最多两位小数';
    if(cents()===0)return '金额要大于 0 元';
    if(s.modal==='payment'&&cents()>s.balance)return '收款不能超过未收余额 '+money(s.balance);
    return '';
  }
  function cents(){
    const [yuan,fen='']=s.amount.split('.');
    return Number(yuan)*100+Number(fen.padEnd(2,'0'));
  }

  let w,h,x,b,small,compact,press,hovered='',all=false,clock=0,age=1,flash=0;
  let shown='',previous,turn=false,fade=false,editorText=[],receipt;
  let native={},surface,paint;
  const transacting=()=>s.modal==='debt'||s.modal==='payment';
  const showingNames=()=>s.modal==='add'||s.modal==='edit';
  const setup=()=>s.page==='setup'||s.modal==='shop';
  const listTop=()=>small?357:346, listBottom=()=>h-(small?92:84);
  const historyTop=()=>small?496:481;
  const row=()=>(listBottom()-listTop())/4, line=()=>small?80:73;
  const searchRect=()=>[x,276,b,51,18,18,'搜索顾客','搜索顾客'];
  function resize(width){
    const wasSmall=small;
    small=width<660;compact=!small&&width<1040;
    w=small?430:compact?1024:1442;h=small?800:720;
    x=small?32:compact?304:504;b=small?376:476;
    if(wasSmall!==small)press=null;
    shown='';fade=false;previous=null;
    scroll(0);
    return true;
  }
  function scroll(delta){
    const listing=s.page==='list';
    if(!listing&&s.page!=='detail')return false;
    const max=listing?visible().length*row()-listBottom()+listTop():
      customer().entries.length*line()+18-h+historyTop();
    const prop=listing?'listScroll':'historyScroll',old=s[prop];
    s[prop]=clamp(old+delta,0,Math.max(0,max));
    return old!==s[prop];
  }
  function sheet(){
    // Reserve room for validation before typing so neither the close button nor the pen moves.
    const d={payment:420,debt:420,add:318,edit:318,entry:408,undo:270}[s.modal]||316;
    const width=small?400:554,left=(w-width)/2,top=(h-d)/2,pad=small?19:23;
    return {left,top,width,d,a:left+pad,b:width-2*pad,end:top+d-79};
  }
  // The same layout drives input hit-testing, the native editor and the canvas replay.
  function fields(){
    if(setup())return {name:[x,301,b,66,19,25,'店名','例如，桥边文具店']};
    if(showingNames()||transacting()){
      const {a,b,top}=sheet();
      if(showingNames())return {name:[a,top+121,b,56,18,21,'顾客姓名','例如，林小满']};
      return {
        amount:[a,top+121,b,56,47,27,'金额','0.00'],
        note:[a,top+256,b,56,18,18,'备注',s.modal==='debt'?'例如，一盒水彩颜料':'例如，先付一部分']
      };
    }
    if(!s.modal&&s.page==='list'&&s.people.length)return {query:searchRect()};
    return {};
  }
  function setField(id,value){
    if(id==='amount'){
      value=value.normalize('NFKC').replace('。','.').trim();
      if(value[0]==='.')value='0'+value;
      if(/^\d{1,3}(,\d{3})+(\.\d*)?$/.test(value))value=value.replaceAll(',','');
    }
    if(id==='query')s.listScroll=0;
    if(id==='name')s.error='';
    s[id]=value.slice(0,id==='amount'?20:id==='note'?32:18);
    // A leading zero may be the start of a fractional amount.
    if(id==='amount')s.error=!s.amount||/^0(\.0?)?$/.test(s.amount)?'':amountError();
    all=false;
  }
  const displayed=id=>id==='amount'&&/^\d+(\.\d*)?$/.test(s.amount)?s.amount.replace(/^\d+/,grouped):s[id];
  function focus(id,select=false){
    s.focus=id;all=select;
    if(!surface)return;
    if(!id){surface.focus({preventScroll:true});return;}
    syncEditors();
    native[id].focus();
    if(select)native[id].select();
  }
  function open(modal){
    s.modal=modal;s.slip=false;s.error='';s.amount=s.note='';
    s.name=modal==='shop'?s.shop:modal==='edit'?customer().name:'';
    age=0;hovered='';
    focus(Object.keys(fields())[0]||'',!!s.name);
  }
  function close(){
    // On a recorded payment or its reversal the old numbers must leave with the form.
    receipt=transacting()||s.modal==='undo'?sheet():null;
    s.modal='';s.slip=false;s.error='';s.name=s.amount=s.note='';
    age=0;hovered='';focus('');
  }
  function back(){
    if(s.modal||s.slip){close();return;}
    focus('');
    if(s.page==='detail'){
      s.page='list';s.selected=-1;s.entry=-1;s.historyScroll=0;flash=age=0;scroll(0);
    }else if(s.page==='list')setField('query','');
  }
  function visit(id){
    s.page='detail';s.selected=id;s.historyScroll=0;
    s.entry=-1;s.slip=false;flash=age=0;hovered='';focus('');
  }
  function submit(){
    if(setup()||showingNames()){
      const name=s.name.trim();
      if(!name){
        s.error=setup()?'先写一个店名':'先写一个顾客姓名';
        focus('name');return;
      }
      if(setup()){
        s.shop=name;s.page='list';
      }else{
        const id=s.modal==='edit'?s.selected:-1;
        if(s.people.some((p,i)=>i!==id&&p.name.toLowerCase()===name.toLowerCase())){
          s.error='已有同名顾客，请加个称呼区分';focus('name');return;
        }
        if(id===-1){
          s.people.push({name,entries:[]});setField('query','');visit(s.people.length-1);
        }else customer().name=name;
      }
    }else if(transacting()){
      s.error=amountError();
      if(s.error){focus('amount',true);return;}
      const delta=cents()*(s.modal==='payment'?-1:1);
      customer().entries.push({delta,note:s.note.trim(),at:Date.now()});
      s.historyScroll=0;flash=reduced?0:.8;
    }else if(s.modal==='undo'){
      customer().entries.pop();s.entry=-1;scroll(0);
    }else return;
    save();close();
  }
  function act(id){
    if(!id){focus('');return;}
    if(id.startsWith('field:')){focus(id.slice(6));return;}
    if(id.startsWith('visit:')){visit(Number(id.slice(6)));return;}
    if(id.startsWith('entry:')){s.entry=Number(id.slice(6));open('entry');return;}
    if(id==='submit')submit();
    else if(id==='back'){s.slip=false;back();}
    else if(id==='examples'){examples();age=0;focus('');}
    else if(id==='clear'){setField('query','');focus('query');}
    else if(id==='slip'){s.slip=!s.slip;age=0;focus('');}
    else open(id);
  }
  // Rows are only tappable inside the scroll aperture. A cancelled drag never confirms a form.
  function controls(){
    const a=[];
    if(setup()){
      a.push(['submit',x,381,b,56]);
      if(s.modal)a.push(['back',x,470,b,56]);
    }else if(s.modal){
      const m=sheet();
      a.push(['back',m.left+m.width-75,m.top+20,55,58]);
      if(transacting()||showingNames())a.push(['submit',m.a,m.end,m.b,56]);
      if(s.modal==='entry')a.push([s.entry===customer().entries.length-1?'undo':'back',m.a,m.end,m.b,56]);
      if(s.modal==='undo')a.push(['back',m.a,m.end,m.b/2-7,56],['submit',m.a+m.b/2+7,m.end,m.b/2-7,56]);
    }else if(s.page==='list'){
      a.push(['shop',x,19,b,124]);
      if(!s.people.length)a.push(['add',x,301,b,56],['examples',x,371,b,56]);
      else{
        if(s.query)a.push(['clear',x+b-51,276,51,51]);
        a.push(['add',x-(small?8:42),listBottom()+14,b+(small?8:42),small?62:56]);
        visible().forEach(({id},i)=>{
          const y=listTop()+row()*i-s.listScroll,top=Math.max(y,listTop()),bottom=Math.min(y+row(),listBottom());
          if(bottom>top)a.push(['visit:'+id,x,top,b,bottom-top]);
        });
      }
    }else if(s.slip&&small){
      const m=sheet();
      a.push(['slip',m.left+m.width-75,m.top+20,55,58],['slip',m.a,m.end,m.b,56]);
    }else{
      a.push(['back',x-8,8,105,61],['edit',x,92,b,61],['debt',x,265,b/2-7,56],['slip',x,349,b,58]);
      if(s.balance)a.push(['payment',x+b/2+7,265,b/2-7,56]);
      if(s.slip)a.push(['slip',w-(compact?55:82),257,52,55]);
      const n=customer().entries.length;
      for(let i=0;i<n;i++){
        const y=historyTop()+i*line()-s.historyScroll,top=Math.max(y,historyTop()),end=Math.min(y+line(),h);
        if(end>top)a.push(['entry:'+(n-1-i),x,top,b,end-top]);
      }
    }
    for(const [id,rect] of Object.entries(fields()))a.push(['field:'+id,...rect.slice(0,4)]);
    return a;
  }
  const hit=p=>controls().find(([,x,y,b,d])=>p.x>=x&&p.x<x+b&&p.y>=y&&p.y<y+d)?.[0]||'';
  function down(p){
    if(press)return false;
    const canScroll=!s.modal&&p.x>=x-24&&p.x<=x+b+24&&
      (s.page==='list'&&p.y>=listTop()&&p.y<listBottom()||s.page==='detail'&&p.y>=historyTop()&&!(s.slip&&small));
    press={...p,action:hit(p),last:p.y,canScroll};
    return true;
  }
  function move(p){
    if(press?.id!==p.id)return false;
    if(Math.hypot(p.x-press.x,p.y-press.y)>7)press.drag=true;
    if(press.drag&&press.canScroll){scroll(press.last-p.y);press.last=p.y;}
    return true;
  }
  function up(p,cancelled=false){
    if(!press||press.id!==p.id)return false;
    if(p.x!=null)move(p);
    const tap=press;press=null;
    if(!cancelled&&!tap.drag&&p.x!=null&&hit(p)===tap.action)act(tap.action);
    return true;
  }
  function hover(p){
    hovered=p?hit(p):'';
    if(surface)surface.style.cursor=hovered.startsWith('field:')?'text':hovered?'pointer':'default';
    return true;
  }
  function blur(){press=null;hovered='';all=false;return true;}
  function key(k,repeat=false,e={}){
    if(e.isComposing)return false;
    if(k==='Escape'){if(!repeat)back();return true;}
    if(!s.modal&&['ArrowUp','ArrowDown','PageUp','PageDown','Home','End'].includes(k)){
      const step=k.startsWith('Arrow')?50:k.startsWith('Page')?200:Infinity;
      scroll(/Up|Home/.test(k)?-step:step);return true;
    }
    if(k==='Enter'){
      if(!repeat){
        if(s.modal==='entry'||s.slip)close();
        else if(setup()||s.modal)submit();
        else if(s.page==='list'){
          if(!s.people.length)open('add');
          else if(visible().length)visit(visible()[0].id);
        }
      }
      return true;
    }
    if(s.page==='detail'&&!s.modal){
      if(!repeat&&(k==='d'||k==='D'))open('debt');
      else if(!repeat&&(k==='p'||k==='P')&&s.balance)open('payment');
      else if(!repeat&&(k==='m'||k==='M'))act('slip');
      else return false;
      return true;
    }
    const names=Object.keys(fields()),id=s.focus||names[0];
    if(!id||!names.includes(id))return false;
    if(k==='Tab'&&names.length>1){
      focus(names[(names.indexOf(id)+1)%names.length]);return true;
    }
    if(e.ctrlKey||e.metaKey){
      if(k.toLowerCase()!=='a')return false;
      focus(id,true);return true;
    }
    const value=all?'':s[id];
    if(k==='Backspace'||k==='Delete')setField(id,k==='Backspace'?[...value].slice(0,-1).join(''):value);
    else if([...k].length===1)setField(id,value+k);
    else return false;
    focus(id);return true;
  }
  function tick(dt){
    const dirty=flash>0||age<.18;
    clock+=dt;flash=Math.max(0,flash-dt);age+=dt;
    return !reduced&&(dirty||!surface&&!!s.focus);
  }

  // Transparent input backgrounds leave the paper and focus rings on the canvas.
  // Native selection, IME, paste, decimal keyboards and scrolling stay available.
  function syncEditors(opacity=1){
    if(!surface)return;
    const rects=fields(),scale=surface.clientWidth/w;
    for(const [id,el] of Object.entries(native)){
      el.hidden=!rects[id];if(el.hidden)continue;
      const [left,top,width,height,pad,size,title]=rects[id],value=displayed(id);
      if(el.value!==value&&!el.composing)el.value=value;
      if(el.getAttribute('aria-label')!==title)el.setAttribute('aria-label',title);
      const px=n=>n*scale+'px';
      const style='position:absolute;box-sizing:border-box;outline:none;border:none;background:transparent;'+
        'border-radius:6px;color:'+blue+';left:'+px(left)+';top:'+px(top)+';height:'+px(height)+
        ';width:'+px(width-(id==='query'&&s.query?51:0))+';padding:0 '+px(12)+' 0 '+px(pad)+
        ';opacity:'+opacity+';font:'+(id==='amount'?'700 ':'400 ')+Math.max(small?16:12,size*scale)+'px '+(id==='amount'?'Menlo,monospace':face)+';';
      if(el.getAttribute('style')!==style)el.setAttribute('style',style);
    }
  }
  function attach(canvas,redraw){
    surface=canvas;paint=redraw;
    const root=canvas.parentElement;
    for(const id of ['name','query','amount','note']){
      const el=native[id]=document.createElement('input');
      el.hidden=true;el.autocomplete='off';el.spellcheck=false;el.maxLength=id==='note'?32:id==='amount'?20:18;
      if(id==='amount')el.inputMode='decimal';
      el.addEventListener('focus',()=>{s.focus=id;all=false;paint();});
      el.addEventListener('blur',()=>{if(s.focus===id)s.focus='';all=false;paint();});
      el.addEventListener('compositionstart',()=>{el.composing=true;paint();});
      el.addEventListener('compositionend',()=>{el.composing=false;setField(id,el.value);paint();});
      if(id==='amount'){
        // Backspace at a thousands separator should remove a digit on the same keystroke.
        el.addEventListener('beforeinput',e=>{
          const i=el.selectionStart;
          if(i!==el.selectionEnd||displayed(id)===s.amount)return;
          if(e.inputType==='deleteContentBackward'&&el.value[i-1]===',')el.setSelectionRange(i-2,i);
          if(e.inputType==='deleteContentForward'&&el.value[i]===',')el.setSelectionRange(i,i+2);
        });
      }
      el.addEventListener('input',e=>{
        if(e.isComposing||el.composing)return;
        if(id==='amount'){
          const raw=el.value,tail=raw.slice(el.selectionStart).replaceAll(',','').length;
          const decorated=displayed(id)!==s.amount&&
            (e.inputType?.startsWith('delete')||e.inputType==='insertText'&&!e.data?.includes(','));
          setField(id,decorated?raw.replaceAll(',',''):raw);
          const value=displayed(id);
          if(raw!==value){
            el.value=value;
            let caret=value.length;
            for(let n=0;n<tail&&caret>0;)if(value[--caret]!==',')n++;
            el.setSelectionRange(caret,caret);
          }
        }else setField(id,el.value);
        paint();
      });
      el.addEventListener('keydown',e=>{
        if(e.isComposing||e.keyCode===229)return;
        if(e.key==='Escape'||e.key==='Enter'||e.key==='Tab'&&transacting()){
          // Use the host's wrapped key handler so an Enter on a frozen sample resumes its clock.
          e.preventDefault();view.key(e.key,e.repeat,e);paint();
        }
      });
      root.append(el);
    }
    function wheel(e){
      if(s.modal||s.slip&&small||s.page==='setup')return;
      const r=canvas.getBoundingClientRect(),at=(e.clientX-r.left)*w/r.width;
      if(at<x-36||at>x+b+36)return;
      if(scroll(e.deltaY*(e.deltaMode===1?20:h/r.height))){
        e.preventDefault();hovered='';paint();
      }
    }
    canvas.addEventListener('wheel',wheel,{passive:false});
    return ()=>{
      canvas.removeEventListener('wheel',wheel);canvas.style.cursor='';
      for(const el of Object.values(native))el.remove();
      native={};surface=paint=null;
    };
  }

  // Rounded pen strokes keep monetary figures legible even without a handwriting font.
  // Each number is a sequence of line and cubic strokes in a 24 x 36 writing box.
  const strokes={
    '¥':[[1,0,[4,5,8,11,12,16],[16,10,19,4,23,0]],[12,16,12.4,36],[2,16,22,15.7],[2,23,22,22.7]],
    '0':[[12,1,[0,-1,-2,34,11,35],[24,38,25,-1,12,1]]],
    '1':[[2,11,[6,8,9,3,13,1],13,35]],
    '2':[[2,10,[5,-4,23,-2,21,11],[19,19,7,27,2,34],[8,35,16,34,22,34]]],
    '3':[[3,5,[18,-4,30,8,11,16],[28,14,24,40,4,34]]],
    '4':[[12,1,[9,8,5,14,1,23],23,23],[17,9,17,36]],
    '5':[[21,2,[15,3,10,1,5,2],3,16,[15,9,25,18,21,28],[18,37,8,37,3,31]]],
    '6':[[16,1,[-1,13,-2,36,13,35],[27,35,22,6,3,19]]],
    '7':[[2,3,[4,1,13,1,22,2],[15,11,8,24,7,35]]],
    '8':[[11,16,[26,11,22,-1,12,1],[1,1,-1,12,11,16],[29,24,21,35,12,35],[0,35,-3,23,11,16]]],
    '9':[[21,13,[19,-9,-3,3,4,16],[10,25,20,18,21,9],[22,19,19,28,12,35]]],
    '.':[[4,33,4.1,34]],',':[[5,32,2,40]],'−':[[2,18,20,18]],'+':[[2,18,20,18],[11,9,11,27]]
  };
  function figure(c,text,left,y,height,color,align='left',max=Infinity){
    const step=k=>k===' '?9:k==='.'||k===','?12:k==='¥'?35:27;
    const count=[...text].reduce((n,k)=>n+step(k),0)-3,scale=Math.min(height/36,max/count);
    const width=count*scale;
    c.save();c.translate(left-(align==='right'?width:align==='center'?width/2:0),y-18*scale);
    c.scale(scale,scale);c.strokeStyle=color;
    for(let i=0;i<text.length;i++){
      const k=text[i],lean=Math.sin(i*3.94+1);
      c.save();c.translate(12,18+lean*.42);c.rotate(lean*.028);c.translate(-12,-18);
      c.beginPath();
      for(const segment of strokes[k]||[]){
        c.moveTo(...segment.slice(0,2));
        for(let i=2;i<segment.length;){
          if(Array.isArray(segment[i]))c.bezierCurveTo(...segment[i++]);
          else c.lineTo(segment[i++],segment[i++]);
        }
      }
      c.lineWidth=k==='.'?5.8:4.38+lean*.17;c.stroke();
      c.restore();
      c.translate(step(k),0);
    }
    c.restore();return width;
  }
  function print(c,text,x,y,size,color=ink,weight=400,align='left',max=Infinity,family=face){
    c.font=weight+' '+size+'px '+family;
    if(max<Infinity){
      const measure=t=>c.measureText(t).width;
      const length=measure(text);
      if(length>max){
        size=Math.max(Math.min(16,size),size*max/length);
        c.font=weight+' '+size+'px '+family;
        if(measure(text)>max+1){
          let value='';
          for(const k of text){if(measure(value+k+'…')>max)break;value+=k;}
          text=value+'…';
        }
      }
    }
    c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(text,x,y);
  }
  function wrap(c,text,left,y,width,fontSize,spacing,color=ink,bubble=false){
    c.font='400 '+fontSize+'px '+face;
    const lines=[''];
    for(const sentence of text.split('\n')){
      if(lines.at(-1))lines.push('');
      for(const word of sentence.match(/[「（“]*(?:¥[\d,.]+|[a-zA-Z0-9]{1,12}|.)[，。？！、」）”]*/gu)||[]){
        if(lines.at(-1)&&c.measureText(lines.at(-1)+word).width>width)lines.push('');
        lines[lines.length-1]+=word;
      }
    }
    if(bubble)box(c,left-15,y-28,width+30,lines.length*spacing+31,[13,13,1,13],'#ddf7c7');
    lines.forEach((value,i)=>print(c,value,left,y+i*spacing,fontSize,color));
  }
  function cross(c,x,y){
    path(c,[x-5,y-5,x+5,y+5],gray,2.4);path(c,[x-5,y+5,x+5,y-5],gray,2.4);
  }
  function pencil(c,x,y){
    c.save();c.translate(x,y);c.rotate(-.8);
    path(c,[-11,0,-6,-2.5,8,-2.5,9,-1.5,9,1.5,8,2.5,-6,2.5,-11,0],gray,1.65);
    path(c,[5,-2.5,5,2.5],gray,1.2);c.restore();
  }
  const pressed=id=>press&&!press.drag&&press.action===id;
  function button(c,id,title,x,y,b,d,color,outline=false,enabled=true){
    c.save();
    const down=pressed(id)&&!reduced?1.5:0;
    c.translate(0,down);
    box(c,x,y,b,d,6,outline?null:enabled?color:'#e4e6eb',outline?color:null,1.6);
    if(enabled&&(pressed(id)||hovered===id||id==='slip'&&s.slip))
      box(c,x,y,b,d,6,outline?'#13824512':pressed(id)?'#111e4033':'#1018341a');
    if(id==='slip'&&outline){
      const u=x+b/2-76,v=y+d/2;
      box(c,u-9,v-8,19,14,5,null,green,1.8);
      path(c,[u-5,v+6,u-6,v+10,u,v+6],green,1.6);
      path(c,[u-4,v-1,u+4,v-1],green,1.5);
    }
    print(c,title,x+b/2+(id==='slip'&&outline?13:0),y+d/2,small?19:18,!enabled?'#656e7d':outline?blue:'#fff',400,'center',b-12);
    c.restore();
  }
  function field(c,id){
    const [left,top,width,height,pad,size,,placeholder]=id==='query'?searchRect():fields()[id];
    const focused=s.focus===id;
    const text=displayed(id),amount=id==='amount';
    if(focused)box(c,left-3,top-3,width+6,height+6,10,null,blue,1.9);
    box(c,left,top,width,height,6,paper,edge,1);
    if(amount)print(c,'¥',left+18,top+height/2,26,gray,700);
    const px=left+pad,py=top+height/2,usable=width-pad-(id==='query'?57:14);
    const textArgs=[text||placeholder,px,py,size,text?blue:'#8993a9',amount?700:400,'left',usable,amount?'Menlo,monospace':face];
    if(surface&&!native[id].hidden&&text)editorText.push(textArgs);
    else if(!native[id]?.composing){
      print(c,...textArgs);
      if(!surface&&focused&&(reduced||clock%.96<.56)){
        const end=px+Math.min(c.measureText(text).width+1,usable);
        path(c,[end,py-size*.56,end,py+size*.56],blue,1.2);
      }
    }
    if(id==='query'&&s.query)cross(c,left+width-26,py);
  }

  function paperPage(c){
    c.fillStyle=paper;c.fillRect(0,0,w,h);
    const spacing=small?20:18;
    for(const major of [false,true]){
      c.beginPath();
      for(let i=1;i*spacing<w;i++)if((i%5===0)===major){
        const left=i*spacing-.5;c.moveTo(left,0);c.lineTo(left,h);
      }
      for(let i=1;i*spacing<h;i++)if((i%5===0)===major){
        const top=i*spacing-.5;c.moveTo(0,top);c.lineTo(w,top);
      }
      c.lineWidth=1;c.strokeStyle=major?'#344d9026':'#344d901d';c.stroke();
    }
    path(c,[x-14,0,x-14,setup()||s.page==='list'&&!s.people.length?h-56:h],'#ce344260',1.65);
    if(small)return;
    const left=compact?25:44,max=x-left-(compact?34:87),sz=compact?24:29;
    let cap,head,tail,body;
    if(setup()||!s.people.length){
      cap='离 线 练 习';head='一本小账，';tail='记下小店的往来。';
      body='给小店起个名字，再添上第一位顾客。';
    }else if(s.page==='list'){
      const unpaid=s.people.filter(p=>sum(p)>0).length;
      cap='顾 客 往 来';head='共 '+s.people.length+' 位顾客，';tail=unpaid?unpaid+' 位尚未结清。':'账款已全部结清。';
      body='按未收金额从高到低排列。搜索只筛选名单，总额保持不变。';
    }else if(s.slip){
      cap='核 对 余 额';head='给'+customer().name+'的';tail='对账提醒';body='草稿只在本机预览，不会发送给任何人。';
    }else if(transacting()){
      cap=s.modal==='payment'?'记 收 款':'记 欠 款';
      head='未收 '+money(s.balance);
      const invalid=amountError();
      tail=invalid?s.modal==='payment'?'最多收回这笔余额。':'写下金额和用途。':
        '记后 '+money(s.balance+(s.modal==='payment'?-1:1)*cents());
      body=s.modal==='payment'?'可以分次记录，收清后余额为零。':'金额会计入未收款。备注可留空。';
    }else{
      const latest=customer().entries.at(-1);
      cap='顾 客 账 页';
      if(latest){
        head='上笔'+(latest.delta>0?'记欠款':'记收款')+' '+money(latest.delta);
        tail='还差 '+money(s.balance);
        if(!s.balance)tail='已全部结清。';
        body='点开一笔查看前后余额。最近一笔记错了，可以撤销。';
      }else{
        head='还没有流水。';tail='先记一笔欠款。';body='确认后，顾客余额和账本总额都会更新。';
      }
    }
    print(c,cap,left,285,14,'#b6443a',600);
    print(c,head,left,326,sz,ink,700,'left',max);
    print(c,tail,left,364,sz,ink,700,'left',max);
    wrap(c,body,left,407,max,compact?16:18,26,'#363e60');
  }
  function tag(c){
    box(c,x+1,19,b-2,124,10,'#fff',blue,2);
    print(c,'方格小账',x+20,46,16,gray);
    print(c,s.mode==='sample'?'临时演示':s.mode==='memory'?'本机未保存 · 仅本次有效':'本机练习',x+b-20,46,14,s.mode==='memory'?red:gray,500,'right');
    const text=setup()?s.name.trim():s.shop;
    print(c,'店名',x+20,95,16,gray);
    path(c,[x+20,127,x+b-20,127],'#e1e3e7',1);
    print(c,text,x+76,96,small?39:45,blue,600,'left',b-145,pen);
    if(!setup())pencil(c,x+b-44,96);
  }
  function front(c){
    tag(c);
    const writing=setup();
    print(c,writing?s.modal?'修改店名':'你的小店叫什么？':'账本还是空的',x,218,small?25:27,blue,700);
    print(c,writing?'写下店名，看看上面的标签。':'从一位顾客开始，记下欠款和收款。',x,265,18,gray);
    if(writing){
      field(c,'name');
      button(c,'submit',s.modal?'保存店名':'创建账本',x,381,b,56,blue);
      if(s.error)print(c,s.error,x,459,16,red);
      if(s.modal)button(c,'back','取消',x,470,b,56,edge,true);
    }else{
      button(c,'add','添加首位顾客',x,301,b,56,blue);
      button(c,'examples','用 4 位示例顾客练习',x,371,b,56,edge,true);
    }
    print(c,'请使用虚构资料  ·  不涉及真实收付款',w/2,h-27,small?15:14,gray,500,'center');
  }
  function track(c,top,bottom,count,dy,pos){
    const d=bottom-top,len=count*dy+(s.page==='list'?0:18);
    if(len<=d)return;
    const height=Math.max(24,d*d/len);
    box(c,x+b+10,top+(d-height)*pos/(len-d),3,height,1.5,'#22398950');
  }
  function listing(c){
    tag(c);
    print(c,'未收合计',x,202,16,gray);
    const width=figure(c,money(s.total),x+b-2,201,small?34:36,blue,'right',b-105);
    path(c,[x+b-width-4,229,x+b,229],blue,1.5);
    path(c,[x+b-width-4,232,x+b,232],blue,.8);
    path(c,[x,247,x+b,247],blue,1.8);
    field(c,'query');
    const people=visible(),top=listTop(),bottom=listBottom();
    c.save();c.beginPath();c.rect(x-8,top,b+16,bottom-top);c.clip();
    if(!people.length)print(c,'没有找到这位顾客',x+b/2,top+55,18,gray,500,'center');
    people.forEach(({p,id,due},i)=>{
      const y=top+row()*i-s.listScroll;
      if(y+row()<top||y>bottom)return;
      if(pressed('visit:'+id)||hovered==='visit:'+id)box(c,x-6,y+2,b+12,row()-4,4,'#2239890d');
      const last=p.entries.at(-1);
      const desc=last?(last.delta<0?'最近收款  ':'最近记账  ')+date(last.at):'还没有流水';
      const nameY=y+row()/2-13;
      const dw=figure(c,money(due),x+b-1,nameY+1,19,due?red:green,'right',b*.49);
      print(c,p.name,x,nameY,small?24:23,blue,600,'left',b-dw-20,pen);
      if(nameY>=top+8)print(c,desc,x,nameY+24,15,'#636977');
    });
    c.restore();track(c,top,bottom,people.length,row(),s.listScroll);
    box(c,0,bottom,w,h-bottom,0,paper);
    path(c,[0,bottom,w,bottom],edge);
    button(c,'add','添加新顾客',x-(small?8:42),bottom+14,b+(small?8:42),small?62:56,blue);
  }
  function history(c){
    const p=customer(),n=p.entries.length,top=historyTop();
    print(c,'返回',x,40,17,gray);
    if(s.mode==='memory')print(c,'仅本次有效',x+70,40,15,red);
    print(c,s.shop,x+b,41,21,blue,600,'right',b-(s.mode==='memory'?180:100),pen);
    path(c,[x,79,x+b,79],edge);
    print(c,p.name,x,129,33,blue,600,'left',b-59,pen);
    pencil(c,x+b-23,128);
    print(c,s.balance?'未收余额':n?'已结清':'未收余额',x,169,16,gray);
    figure(c,money(s.balance),x+2,211,36,s.balance?red:green,'left',b-4);
    button(c,'debt','记欠款',x,265,b/2-7,56,red);
    button(c,'payment','记收款',x+b/2+7,265,b/2-7,56,green,false,s.balance>0);
    button(c,'slip',s.slip?'收起对账条':'预览对账条',x,349,b,58,'#17b762',true);
    print(c,'往来记录',x,451,21,blue,700);
    print(c,n+' 笔',x+b,451,15,gray,500,'right');
    if(small&&n)print(c,'点开可看明细，最近一笔可以撤销',x,478,15,gray,400,'left',b);
    c.save();c.beginPath();c.rect(x-7,top,b+14,h-top);c.clip();
    if(!n)print(c,'点「记欠款」写下第一笔',x+b/2,top+65,18,gray,500,'center');
    for(let i=0;i<n;i++){
      const index=n-1-i,e=p.entries[index],y=top+i*line()-s.historyScroll;
      if(y>h)break;
      if(y+line()<top)continue;
      if(i===0&&flash>0)box(c,x-6,y+2,b+12,line()-4,4,'rgba(249,218,122,'+flash*.42+')');
      if(pressed('entry:'+index)||hovered==='entry:'+index)box(c,x-6,y+2,b+12,line()-4,4,'#2239890d');
      const mid=y+line()/2;
      path(c,[x+b-10,mid-5,x+b-5,mid,x+b-10,mid+5],'#858fa9',1.8);
      const dw=figure(c,signed(e.delta),x+b-26,mid,18.5,e.delta>0?red:green,'right',b*.47)+24;
      print(c,date(e.at),x,y+23,small?15:14,'#686e7b',400,'left',b-dw-16);
      print(c,e.note||(e.delta>0?'记欠款':'记收款'),x,y+49,16,'#424b5a',400,'left',b-dw-16);
      path(c,[x,y+line(),x+b,y+line()],edge);
    }
    c.restore();track(c,top,h,n,line(),s.historyScroll);
  }
  function slip(c){
    const tail=s.balance?'未结金额 '+money(s.balance)+'。':'的账款已结清。';
    const note=customer().name+'，你好！\n「'+s.shop+'」'+tail+'\n方便时请核对一下，谢谢！';
    const m=sheet();
    const left=small?m.a:compact?806:1071,width=small?m.b:compact?202:327,y=small?m.top+49:294;
    if(small){
      box(c,m.left,m.top,m.width,m.d,7,'#fff');
      button(c,'slip','收起',m.a,m.end,m.b,56,green);
    }
    print(c,'本机预览 · 不会发送',left,y,small?16:14,'#237151',600);
    cross(c,small?m.left+m.width-49:w-(compact?29:56),small?m.top+49:284);
    wrap(c,note,left+15,y+46,width-30,small?17:compact?15:18,small?23:27,'#1d362c',true);
  }
  function overlay(c){
    const {left,top,width,d,a,b,end}=sheet();
    const titles={add:'添加顾客',edit:'修改顾客姓名',debt:'记欠款',payment:'记收款',entry:'流水详情',undo:'撤销最近一笔？'};
    c.save();
    box(c,left,top,width,d,7,'#fff');
    print(c,titles[s.modal],a,top+49,23,blue,700);
    cross(c,left+width-49,top+50);
    if(showingNames()||transacting()){
      const hasName=showingNames(),isPay=s.modal==='payment';
      print(c,hasName?'顾客姓名':'金额',a,top+104,16,gray);
      if(!hasName)print(c,'未收 '+money(s.balance),a+b,top+104,15,gray,500,'right',b-65);
      field(c,hasName?'name':'amount');
      if(s.error)print(c,s.error,a,top+198,16,red,400,'left',b);
      else if(!hasName&&s.amount&&cents()>0){
        const next=s.balance+(isPay?-1:1)*cents();
        print(c,'记后未收 '+money(next),a,top+198,16,isPay?green:blue,400,'left',b);
      }
      if(!hasName){
        print(c,'备注（选填）',a,top+239,16,gray);
        field(c,'note');
      }
      if(!hasName&&s.error)button(c,'submit','修改金额',a,end,b,56,blue,true);
      else button(c,'submit',hasName?s.modal==='add'?'添加顾客':'保存姓名':isPay?'记收款':'记欠款',a,end,b,56,hasName?blue:isPay?green:red);
    }else{
      const rows=customer().entries,e=rows[s.entry],after=sum({entries:rows.slice(0,s.entry+1)});
      if(s.modal==='entry'){
        figure(c,signed(e.delta),a,top+103,28,e.delta>0?red:green,'left',b);
        print(c,date(e.at),a,top+149,16,gray);
        wrap(c,e.note||(e.delta>0?'记欠款':'记收款'),a,top+183,b,17,24);
        path(c,[a,top+235,a+b,top+235],edge);
        for(const [i,n] of [after-e.delta,after].entries()){
          print(c,i?'记后余额':'记前余额',a,top+259+i*36,16,gray);
          print(c,money(n),a+b,top+259+i*36,18,blue,600,'right',b-95);
        }
        const latest=s.entry===rows.length-1;
        button(c,latest?'undo':'back',latest?'撤销这笔':'关闭',a,end,b,56,latest?edge:blue,latest);
      }else{
        print(c,'将撤销这笔 '+signed(e.delta),a,top+102,19,ink,500,'left',b);
        print(c,'未收余额将恢复为 '+money(after-e.delta),a,top+142,18,gray,500,'left',b);
        button(c,'back','取消',a,end,b/2-7,56,edge,true);
        button(c,'submit','确认撤销',a+b/2+7,end,b/2-7,56,red);
      }
    }
    c.restore();
  }
  function draw(c){
    // Blend only on page and sheet changes. The previous frame includes the native
    // editors' ink. New input, balance and history already belong to the new page.
    const leaf=s.page+'/'+!!s.people.length+'/',page=leaf+s.modal+'/'+s.slip;
    if(shown!==page){
      fade=!!shown&&!reduced&&age<.18;
      turn=fade&&!shown.startsWith(leaf);
      if(s.modal||s.slip||s.page!=='detail')receipt=null;
      if(fade&&!turn&&s.modal!=='undo'){
        const source=c.canvas;
        if(!previous){
          previous=source.ownerDocument?.createElement('canvas')||new source.constructor(source.width,source.height);
          previous.width=source.width;previous.height=source.height;
        }
        const q=previous.getContext('2d');
        q.drawImage(source,0,0);
        q.save();q.scale(source.width/w,source.height/h);
        for(const args of editorText)print(q,...args);
        q.restore();
      }
      shown=page;
    }
    if(age>=.18)fade=false;
    const t=fade?age/.18:1,opacity=.08+.92*t*t*(3-2*t);
    editorText.length=0;
    // 换页时旧字先消失，新字沿方格浮起。表单仍保留原页作为背景。
    const inkOpacity=fade&&turn ? .55+.45*opacity : opacity;
    syncEditors(inkOpacity);
    c.save();c.lineJoin=c.lineCap='round';
    paperPage(c);
    if(fade&&turn){c.globalAlpha=inkOpacity;c.translate(0,7*(1-opacity));}
    if(setup()||s.page==='list'&&!s.people.length)front(c);
    else if(s.page==='list')listing(c);
    else history(c);
    if(s.modal&&!setup()||s.slip&&small)box(c,0,0,w,h,0,'rgba(28,54,133,.45)');
    if(s.slip)slip(c);
    if(s.modal&&!setup()){
      if(fade&&s.modal==='undo')c.translate(0,(1-opacity)*12);
      overlay(c);
    }
    if(fade&&receipt){
      // 单独收起刚才的单据。账页已经写入新余额，侧栏不再混入旧金额。
      const {left,top,width,d}=receipt;
      c.globalAlpha=1-opacity;
      box(c,0,0,w,h,0,'rgba(28,54,133,.45)');
      c.globalAlpha=1;c.translate(0,(h-top+6)*t*t);
      box(c,left,top,width,d,7);c.clip();c.drawImage(previous,0,0,w,h);
    }else if(fade&&!turn&&s.modal!=='undo'){c.globalAlpha=1-opacity;c.drawImage(previous,0,0,w,h);}
    c.restore();
  }
  function describe(){
    const mode=s.mode==='memory'?'，本机未保存，仅本次有效':s.mode==='sample'?'，临时演示':'，仅保存在本机';
    const detail=s.page==='detail'?customer().name+'，未收 '+money(s.balance)+'，'+customer().entries.length+' 笔往来':'';
    const head=setup()?'填写店名 '+s.name:s.shop+'，'+s.people.length+' 位顾客，未收合计 '+money(s.total)+(detail?'。'+detail:'');
    const status={add:'添加顾客',edit:'修改顾客姓名',debt:'记欠款',payment:'记收款',entry:'查看流水',undo:'确认撤销'}[s.modal];
    return head+(status?'，'+status:'')+(s.slip?'，对账条仅本机预览':'')+(s.error?'，'+s.error:'')+mode;
  }
  function replay(frame){
    const tap=id=>{
      const rect=controls().find(r=>r[0]===id);
      if(!rect)return;
      const [,a,y,b,d]=rect,p={x:a+b/2,y:y+d/2,id:1};
      down(p);up(p);
    };
    const type=(first,text,step=7)=>{
      if(frame>=first&&(frame-first)%step===0&&frame<first+text.length*step)key(text[(frame-first)/step]);
    };
    if(frame===23)tap('field:name');
    type(36,'桥边文具店');
    if(frame===119)tap('submit');
    if(frame===203)tap('examples');
    if(frame===306)tap('visit:0');
    if(frame===382)tap('debt');
    type(403,'85');
    if(frame===429)tap('field:note');
    type(438,'水彩颜料');
    if(frame===501)tap('submit');
    if(frame===607)tap('payment');
    type(629,'900');
    if(frame===664)tap('submit');
    if(frame===748)key('a',false,{ctrlKey:true});
    type(751,'200');
    if(frame===806)tap('submit');
    if(frame===917)tap('slip');
    if(frame===1046)tap('slip');
    if(frame===1058)tap('back');
    return frame>=1170;
  }
  resize(1280);
  const view={get w(){return w;},get h(){return h;},state:s,resize,draw,describe,attach,down,move,up,hover,blur,key,tick,replay};
  return view;
}
