// 顺延日程 · minutes from midnight on a fixed example Tuesday.
function agenda(store,reduced=false){
  const storage='studies:agenda:v1',durations=[15,30,45,60,90,120],now=600;
  const ink='#28252e',purple='#7541a5',quick='#584aab',muted='#625c6c',faint='#777180',edge='#ddd8e3',danger='#a23848';
  const face='"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif',digits='"Menlo","Consolas",monospace';
  const time=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
  const range=a=>time(a.start)+' – '+time(a.start+a.duration);
  const blank=()=>({start:540,end:1020,project:true,team:true,tasks:[]});
  const s={page:'sample',step:0,mode:store?'local':store===null?'sample':'memory',plan:blank(),previous:null,
    draft:blank(),name:'',duration:60,editing:0,preview:false,focus:false,error:'',offset:0,before:null,
    picker:'',choice:0};
  const sourceMeetings=[
    {id:'project',name:'客户启动会',start:630,duration:60},
    {id:'team',name:'预算复核',start:840,duration:30}
  ];
  const sourceColors={project:'#b47a8c',team:'#657e8c'};
  // The gaps stay in chronological order. Priority controls who gets first choice, not
  // who appears first on the clock. A later short task can still use an earlier gap.
  function schedule(plan,busy=sourceMeetings.filter(b=>plan[b.id])){
    let cursor=Math.max(now,plan.start);
    const gaps=[];
    for(const b of busy){
      if(cursor>=plan.end)break;
      if(cursor<b.start)gaps.push([cursor,Math.min(plan.end,b.start)]);
      cursor=Math.max(cursor,b.start+b.duration);
    }
    if(cursor<plan.end)gaps.push([cursor,plan.end]);
    const capacity=gaps.reduce((sum,[a,b])=>sum+b-a,0);
    const tasks=plan.tasks.map((t,index)=>{
      const gap=gaps.find(([a,b])=>b-a>=t.duration);
      const start=gap?gap[0]:null;
      if(gap)gap[0]+=t.duration;
      return {...t,index,start};
    });
    return {busy,tasks,capacity,longest:Math.max(0,...gaps.map(([a,b])=>b-a)),failed:tasks.find(t=>t.start===null)};
  }
  try{
    const raw=store?.getItem(storage);
    if(raw!=null){
      const p=JSON.parse(raw);
      const hour=n=>Number.isInteger(n)&&n>=480&&n<=1200&&n%30===0;
      if(!hour(p.start)||!hour(p.end)||p.end<=Math.max(now,p.start)||
        typeof p.project!=='boolean'||typeof p.team!=='boolean'||!Array.isArray(p.tasks)||
        p.tasks.some((t,i)=>t.id!=='task'+i||typeof t.name!=='string'||!t.name.trim()||t.name.length>48||
        !durations.includes(t.duration))||schedule(p).failed)throw Error();
      s.plan=p;s.page='day';
    }
  }catch{s.mode='memory';}
  function persist(){
    if(s.mode!=='local')return;
    try{store.setItem(storage,JSON.stringify(s.plan));}catch{s.mode='memory';}
  }
  const sample=()=>s.page==='sample',entry=()=>s.page==='entry';
  const day=()=>s.page==='day',saved=()=>s.page==='saved';
  const editing=()=>s.editing<s.plan.tasks.length;
  const full=()=>sample()||day()||saved();
  const candidate=()=>s.result.tasks[s.editing];
  const where=()=>s.mode==='sample'?'临时演练':s.mode==='memory'?'仅本次有效':'本机日历';
  const indexStep=()=>[0,0,1,1,2,3][s.step];
  const taskName=()=>s.name.trim()||'新任务';
  function workingPlan(){
    const tasks=s.plan.tasks.slice();
    tasks[s.editing]={id:'task'+s.editing,name:taskName(),duration:s.duration};
    return {...s.draft,tasks};
  }
  function compute(){
    if(sample()){
      const draft={id:'draft',name:'撰写提案初稿',duration:s.step<3?60:30};
      const rush={id:'rush',name:'发送报价单',duration:15};
      const tasks=s.step===4?[rush,draft]:s.step===5?[draft,rush]:[draft];
      const result=schedule({...blank(),tasks},[
        {id:'review',name:'设计评审',start:630,duration:s.step>=2?90:60},
        {id:'call',name:'与林遥通话',start:810,duration:30}
      ]);
      if(!s.step)result.tasks[0].start=null;
      return result;
    }
    return schedule(entry()?workingPlan():full()?s.plan:s.draft);
  }
  let w,h,small,pressed,hot='',surface,input,all=false,clock=0,age=1,headingAge=1;
  let pose={},from={},to={},motion=1,elapsed=2,swap=false,extension=0,previewAfter=0,overview=false;
  let crossing=new Map();
  const ease=t=>t*t*(3-2*t);
  function sideLane(key){
    if(swap||!crossing.has(key))return 0;
    const edge=.07,end=.38;
    const opening=mix(crossing.get(key),1,ease(clamp(elapsed/edge,0,1)));
    return Math.min(opening,ease(clamp((end-elapsed)/edge,0,1)));
  }
  const atRest=t=>pose[t.id+'At']===t.start&&pose[t.id+'Length']===t.duration;
  const previewReady=()=>s.preview&&pose.zoom===1&&pose.shift===to.shift&&(!crossing.size||motion===1)&&
    s.result.tasks.every(t=>t.start===null||atRest(t));
  function refresh(instant=false){
    const hadConflict=entry()&&s.result?.failed;
    s.result=compute();
    const close=sample()?s.step>=2&&s.step<=4:entry()&&s.preview;
    // Keep a candidate visible if the working hours start late in the day.
    const shown=day()?s.result.tasks.slice(s.offset,s.offset+(small?3:5)):[candidate()];
    const end=Math.max(0,...shown.filter(t=>t?.start!=null).map(t=>t.start+t.duration));
    const shift=sample()?0:Math.max(0,end-(small?(close?810:885):close?915:930));
    const next={zoom:+close,shift,form:+entry(),ten:close?(entry()?202:266):306};
    const sources=s.page==='sources';
    for(const t of [...(sources?sourceMeetings:s.result.busy),...s.result.tasks]){
      next[t.id+'At']=t.start??600;
      next[t.id+'Length']=t.duration;
      next[t.id+'On']=sources&&s.draft[t.id]===false ? .22 : +(t.start!==null);
    }
    // Reversing the same exchange retraces both paths, even at their crossing.
    const reverse=sample()&&s.step>=4&&swap&&elapsed<.54&&to.rushAt!==next.rushAt;
    from={...next,...pose};
    if(reverse){from.rushAt=to.rushAt;from.draftAt=to.draftAt;}
    to=next;
    if(entry())from.form=1;
    const paths=new Map();
    for(const t of s.result.tasks){
      if(!(t.id+'On' in pose))from[t.id+'On']=0;
      if(!from[t.id+'On'])from[t.id+'At']=next[t.id+'At'];
      const key=t.id+'At',low=Math.min(from[key],to[key]),high=Math.max(from[key],to[key]);
      const lane=reverse?0:sideLane(key);
      if(t.start!==null&&(lane||s.result.busy.some(b=>low<b.start&&high>=b.start+b.duration)))paths.set(key,lane);
    }
    crossing=paths;
    // A formerly impossible task has no prior time block to move from.
    if(hadConflict&&pose.zoom===1&&!s.result.failed)instant=true;
    motion=reduced||instant?1:0;
    elapsed=motion?2:reverse ? .54-elapsed : 0;
    swap=sample()&&s.step>=4&&crossing.has('rushAt')&&crossing.has('draftAt');
    extension=!small&&sample()&&s.step===2&&from.reviewLength===60 ? .32 : 0;
    pose=motion?{...to}:{...from};
  }
  function resize(width){
    const was=small;small=width<660;w=small?430:960;h=small?800:720;
    if(was!==small){pressed=null;hot='';s.offset=0;refresh(true);}
    return true;
  }
  function nameChanged(name){
    s.name=name.slice(0,48).replace(/[\uD800-\uDBFF]$/,'');s.error='';all=false;clock=0;
    candidate().name=taskName();
    previewAfter=!s.preview&&s.name.trim() ? .28 : 0;
  }
  function focus(select=false){
    s.focus=true;all=select;clock=0;
    if(input){
      syncInput();
      input.focus();
      if(select)input.select();
    }
  }
  function show(page){
    if(input&&document.activeElement===input)surface.focus({preventScroll:true});
    s.focus=false;all=false;hot='';s.error='';s.preview=false;previewAfter=0;
    overview=sample()&&page==='sources'&&!reduced&&!small;
    age=headingAge=0;s.page=page;
    refresh();
  }
  function sampleStep(step){
    s.step=step;headingAge=0;s.error='';
    refresh();
  }
  function setup(){
    s.draft={...s.plan};s.editing=s.plan.tasks.length;s.name='';s.duration=60;
    show('sources');
  }
  function edit(index){
    s.draft={...s.plan};s.editing=index;
    s.name=s.plan.tasks[index]?.name||'';s.duration=s.plan.tasks[index]?.duration||60;
    show('entry');
    if(editing()){s.preview=true;refresh();}
  }
  function back(){
    if(sample()){
      if(s.step)sampleStep(s.step-1);
      else if(s.plan.tasks.length)show('day');
    }else if(entry()&&s.preview){
      if(input&&document.activeElement===input)surface.focus({preventScroll:true});
      s.preview=false;previewAfter=0;s.error='';headingAge=0;refresh();
    }else if(entry())show('hours');
    else if(s.page==='hours')show('sources');
    else if(s.page==='sources')show(s.plan.tasks.length?'day':'sample');
    else if(saved())show('day');
  }
  function hoursError(){
    if(s.draft.end<=s.draft.start)return '结束时间须晚于开始时间';
    if(s.draft.end<=now)return '现在是 10:00，请把结束时间往后调';
    return '';
  }
  function conflict(){
    if(!s.result.failed)return '';
    if(s.result.failed.index!==s.editing)return '第 '+(s.result.failed.index+1)+' 项排不下，请调整工时';
    if(!s.result.longest)return '工时内没有空档，请调整工时';
    return '最长空档 '+s.result.longest+' 分钟，请缩短任务或调整工时';
  }
  function next(){
    if(sample()){
      if(s.step<5)sampleStep(s.step+1);
      else setup();
    }else if(s.page==='sources')show('hours');
    else if(s.page==='hours'){
      s.error=hoursError();
      if(!s.error)show('entry');
    }else if(entry()){
      if(!s.name.trim()){s.error='请先填写任务名称';focus();return;}
      if(s.result.failed){s.error=conflict();return;}
      if(!s.preview){
        if(input&&document.activeElement===input)surface.focus({preventScroll:true});
        s.focus=false;s.preview=true;headingAge=0;refresh();
      }else if(!previewReady())return;
      else{
        s.before=schedule(s.plan).tasks[s.editing]||null;
        s.previous=s.plan;s.plan=workingPlan();persist();
        s.offset=Math.floor(s.editing/(small?3:5))*(small?3:5);
        show('saved');
      }
    }else if(saved())show('day');
    else edit(s.plan.tasks.length);
  }
  function act(id){
    if(!id)return;
    const [kind,value]=id.split(':');
    if(kind!=='field'){s.focus=false;all=false;}
    if(kind==='next'||kind==='preview'&&!s.preview)next();
    else if(kind==='back')back();
    else if(kind==='setup')setup();
    else if(kind==='step')sampleStep(+value);
    else if(kind==='cancel')show('day');
    else if(kind==='field')focus();
    else if(kind==='edit')edit(+value);
    else if(kind==='undo'&&s.previous){
      s.plan=s.previous;s.previous=null;s.offset=0;persist();show('day');
    }else if(kind==='source'){
      s.draft[value]=!s.draft[value];refresh();
    }else if(kind==='choose'){
      s.picker=value;s.choice=s.draft[value];
    }else if(kind==='time'){
      s.draft[s.picker]=Number(value);s.picker='';s.error=hoursError();refresh();
    }else if(kind==='dismiss'){
      s.picker='';
    }else if(kind==='start'||kind==='end'){
      s.draft[kind]=clamp(s.draft[kind]+Number(value),480,1200);
      s.error=hoursError();refresh();
    }else if(kind==='duration'){
      if(input&&document.activeElement===input)surface.focus({preventScroll:true});
      s.duration=+value;s.preview=true;s.error='';headingAge=0;refresh();
    }else if(kind==='page'){
      s.offset=Math.max(0,s.offset+(small?3:5)*Number(value));refresh();
    }else if(kind==='hours')show('hours');
  }
  // Geometry is shared by drawing, hit-testing, the browser editor and replay.
  function layout(){
    const source=s.page==='sources',focus=overview&&!small?ease(clamp((age-.34)/.44,0,1)):1;
    const z=small||source?0:pose.zoom;
    const a=small?30:mix(198,73,z),b=small?370:mix(347,401,z);
    const top=small?132:mix(207,133,z),row=small?50:mix(46,52,z);
    const rule=top+row*(sample()?s.result.tasks.length:1)+(small?7:13);
    const ask=rule+(small?24:mix(24,30,z));
    const u=small?30:mix(127,73,z),d=small?370:source?mix(418,607,focus):mix(607,403,z);
    const px=small?16:source?mix(16,19,focus):mix(19,14.5,z),fy=small?104:mix(195,174,z);
    const slots=small?3:5;
    const rects=[];
    function control(id,x,y,w,h,title='',style='quiet'){
      const r={id,x,y,w,h,title,style};rects.push(r);return r;
    }
    function buttons(x,y,title,primaryWidth,height,goBack=true){
      const waiting=entry()&&!previewReady();
      const button=control(waiting?'preview':'next',x,y,primaryWidth,height,title,'primary');
      button.disabled=entry()?(!!s.result.failed||s.preview&&waiting):s.page==='hours'&&!!hoursError();
      if(goBack)control('back',x+primaryWidth+8,y,small?64:74,height,'返回');
    }
    const grid={
      left:small?23:mix(575,604,z),right:small?407:mix(923,934,z),
      top:small?mix(396,448,pose.form):mix(244,180,z),bottom:small?770:mix(670,683,z),
      hour:small?mix(72,mix(62,82,pose.zoom),pose.form):mix(62,86,z),inset:small?60:mix(46,57,z),
      ten:small?mix(418,470,pose.form):pose.ten
    };
    grid.ten-=pose.shift*grid.hour/60;
    if(source&&small)Object.assign(grid,{top:582,bottom:762,hour:35,ten:595});
    const yAt=m=>grid.ten+(m-now)*grid.hour/60;
    if(sample()){
      if(s.step===0||s.step===1||s.step===5&&z<.1||small){
        control('setup',small?266:800,small?76:116,small?138:120,small?46:34,'开始我的日程');
      }
      if(!small&&z<.1)for(let i=0;i<4;i++)control('step:'+[0,2,4,5][i],39,205+i*32,137,32,'','hit');
      if(s.step>=4)control('step:'+(s.step===4?5:4),a+b-44,top+row+3,44,44,'↑','up');
      const labels=['试排 60 分钟','会议延长 30 分钟','缩至 30 分钟','先排 15 分钟急件','把初稿提到首位','排我的日程'];
      const buttonWidth=[131,157,127,162,150,129][s.step];
      buttons(a,ask+(small?68:mix(64,78,z)),labels[s.step],buttonWidth+(small?18:z*17),small?46:mix(35,40,z),!!s.step);
    }else if(s.page==='sources'){
      for(const [i,t] of sourceMeetings.entries())
        control('source:'+t.id,u,(small?292:379)+i*57,d,55,i?'团队日历':'项目日历','source');
      buttons(u,small?461:524,'继续',small?115:119,49);
    }else if(s.page==='hours'){
      for(const [i,id] of ['start','end'].entries()){
        const x=small?u:u+i*315,y=small?256+i*116:324,wide=small?d:292;
        control(id+':-30',x,y,54,54,'−','stepper');
        control('choose:'+id,x+54,y,wide-108,54,time(s.draft[id]),'timeField');
        control(id+':30',x+wide-54,y,54,54,'+','stepper');
      }
      buttons(u,small?530:461,editing()?'修改任务':'添加任务',small?149:160,49);
    }else if(entry()){
      control('field',u,small?149:mix(323,257,z),d,small?47:mix(60,43,z),'','field');
      const gap=small?8:mix(9,6,z),cols=small?3:6,bw=(d-(cols-1)*gap)/cols;
      for(const [i,n] of durations.entries())control('duration:'+n,u+(i%cols)*(bw+gap),
        small?228+Math.floor(i/cols)*51:mix(449,340,z),bw,small?44:mix(44,34,z),n+' 分','duration');
      const visible=s.preview&&pose.zoom===1;
      const title=visible?(editing()?'保存修改':'加入日程'):'预览日程';
      const y=small?387:mix(606,451,z),bw2=small?134:mix(157,129,z),bh=small?46:mix(49,39,z);
      buttons(u,y,title,bw2,bh);
      if(visible||s.result.failed)control('hours',u+bw2+(small?76:85),y,small?84:92,bh,'调整工时');
    }else if(saved()){
      buttons(a,ask+(small?72:69),'打开日程',small?143:129,small?46:38,false);
      control('undo',a+(small?155:139),ask+(small?72:69),93,small?46:38,'撤销');
      control('edit:'+s.editing,a,top,b,row,'','hit');
    }else{
      if(s.previous)control('undo',small?303:812,small?78:116,small?96:108,small?44:34,'撤销上次');
      const page=s.result.tasks.slice(s.offset,s.offset+slots);
      for(const [i,t] of page.entries())control('edit:'+t.index,a,top+row*i,b,row,'','hit');
      const y=top+row*Math.max(1,page.length)+(small?18:27);
      control('next',a,y,small?134:116,small?46:36,'添加任务','primary');
      if(s.offset>0)control('page:-1',a+154,y,68,small?46:36,'上一页');
      if(s.offset+slots<s.plan.tasks.length)control('page:1',a+230,y,68,small?46:36,'下一页');
      for(const t of s.result.tasks){
        const y=yAt(pose[t.id+'At']),bottom=y+pose[t.id+'Length']*grid.hour/60;
        if(bottom>grid.top&&y<grid.bottom)control('edit:'+t.index,grid.left+grid.inset,Math.max(y,grid.top),
          grid.right-grid.left-grid.inset-5,Math.min(bottom,grid.bottom)-Math.max(y,grid.top),'','hit');
      }
    }
    if(!full()&&s.plan.tasks.length)control('cancel',small?307:mix(799,406,z),small?75:124,small?98:109,small?43:38,'放弃修改');
    const get=id=>rects.find(r=>r.id===id),choices=[];
    if(s.picker){
      const width=small?68:96,height=small?48:44;
      for(let i=0;i<25;i++){
        const x=w/2+(i%5-2)*(small?72:106)-width/2,y=small?277+Math.floor(i/5)*56:278+Math.floor(i/5)*54;
        choices.push({id:'time:'+(480+i*30),x,y,w:width,h:height});
      }
      choices.push({id:'dismiss',x:0,y:0,w,h});
    }
    return {z,a,b,top,row,rule,ask,u,d,px,fy,slots,grid,yAt,rects,get,choices,focus};
  }
  function hit(p){
    const g=layout();
    return (s.picker?g.choices:g.rects).find(r=>!r.disabled&&p.x>=r.x&&p.x<r.x+r.w&&p.y>=r.y&&p.y<r.y+r.h)?.id||'';
  }
  function down(p){
    if(pressed)return false;
    const id=hit(p);
    pressed={...p,action:id};hot='';
    if(id!=='field'){s.focus=false;all=false;}
    return true;
  }
  function move(p){
    if(pressed?.id!==p.id)return false;
    if(Math.hypot(p.x-pressed.x,p.y-pressed.y)>10)pressed.drag=true;
    return true;
  }
  function up(p,cancelled=false){
    if(pressed?.id!==p.id)return false;
    if(p.x!=null)move(p);
    const tap=pressed;pressed=null;
    if(!cancelled&&!tap.drag&&p.x!=null&&hit(p)===tap.action)act(tap.action);
    return true;
  }
  function hover(p){
    hot=p?hit(p):'';
    if(surface)surface.style.cursor=hot==='field'?'text':hot?'pointer':'default';
    return true;
  }
  function blur(){pressed=null;hot='';all=false;s.focus=false;return true;}
  function key(k,repeat=false,e={}){
    if(e.isComposing)return false;
    if(s.picker){
      if(k==='Escape')act('dismiss');
      else if(k==='Enter'){if(!repeat)act('time:'+s.choice);}
      else{
        const dt={ArrowLeft:-30,ArrowRight:30,ArrowUp:-150,ArrowDown:150}[k];
        if(!dt)return false;
        s.choice=clamp(s.choice+dt,480,1200);
      }
      return true;
    }
    if(entry()&&input&&e.target===input&&(e.type==='input'||e.type==='compositionend')){
      nameChanged(input.value);return true;
    }
    if(k==='Enter'&&entry()&&s.focus&&s.preview){
      if(!repeat){
        s.focus=false;surface?.focus({preventScroll:true});
        if(!s.name.trim()){s.error='请先填写任务名称';focus();}
      }
      return true;
    }
    if(k==='Escape'||k==='Enter'){
      if(!repeat)act(k==='Enter'?'next':'back');
      return true;
    }
    if((day()||saved())&&k.toLowerCase()==='z'&&s.previous){
      if(!repeat)act('undo');return true;
    }
    if(sample()){
      if(k==='ArrowLeft')back();
      else if(k==='ArrowRight')next();
      else if(k==='ArrowUp'&&s.step>=4)sampleStep(s.step===4?5:4);
      else if(k.toLowerCase()==='n')setup();
      else return false;
      return true;
    }
    if(s.page==='sources'&&['1','2'].includes(k)){if(!repeat)act('source:'+(k==='1'?'project':'team'));return true;}
    if(s.page==='hours'){
      if(k==='1'||k==='2'){act(k==='1'?'choose:start':'choose:end');return true;}
      const id={ArrowLeft:'start:-30',ArrowRight:'start:30',ArrowDown:'end:-30',ArrowUp:'end:30'}[k];
      if(!id)return false;
      act(id);return true;
    }
    if(day()){
      if(/^[1-5]$/.test(k)&&+k<=(small?3:5)&&s.offset+Number(k)<=s.plan.tasks.length)edit(s.offset+Number(k)-1);
      else if(k==='ArrowLeft'&&s.offset)act('page:-1');
      else if(k==='ArrowRight'&&s.offset+(small?3:5)<s.plan.tasks.length)act('page:1');
      else return false;
      return true;
    }
    if(!entry())return false;
    if(k==='Tab'){
      if(s.focus){s.focus=false;surface?.focus({preventScroll:true});}else focus();
      return true;
    }
    if(e.ctrlKey||e.metaKey){
      if(k.toLowerCase()!=='a')return false;
      focus(true);return true;
    }
    if(!s.focus&&/^[1-6]$/.test(k)){act('duration:'+durations[Number(k)-1]);return true;}
    if(k==='ArrowLeft'||k==='ArrowRight'){
      act('duration:'+durations[clamp(durations.indexOf(s.duration)+(k==='ArrowLeft'?-1:1),0,5)]);
      return true;
    }
    const text=all?'':s.name;
    if(k==='Backspace'||k==='Delete')nameChanged(k==='Delete'?text:[...text].slice(0,-1).join(''));
    else if([...k].length===1)nameChanged(text+k);
    else return false;
    focus();return true;
  }
  function tick(dt){
    const was=clock;clock+=dt;
    let opened=false;
    if(previewAfter&&!input?.composing){
      previewAfter=Math.max(0,previewAfter-dt);
      if(!previewAfter&&!s.preview){
        s.preview=true;headingAge=0;refresh();opened=true;
      }
    }
    const active=age<(overview ? .78 : .34)||headingAge<.22||motion<1||sample()&&s.step===2&&elapsed<extension+1.24;
    age+=dt;headingAge+=dt;
    elapsed+=dt;
    if(motion<1){
      // Separate camera travel from schedule changes. The list is the stable key.
      // Let the dashed preview settle into a confirmed slot before pulling back.
      const delay=small?0:swap&&s.step===5 ? .55 : saved() ? .18 : 0;
      const camera=clamp((elapsed-delay)/(extension ? .28 : saved() ? .32 : .39),0,1);
      motion=clamp((elapsed-extension)/(swap ? .54 : .38),0,1);
      for(const key of Object.keys(to)){
        let t=motion;
        if(key==='zoom'||key==='ten')t=camera;
        else if(crossing.has(key))t=swap?clamp((elapsed-.06)/.42,0,1):clamp((elapsed-.07)/.24,0,1);
        pose[key]=t===1?to[key]:mix(from[key],to[key],ease(t));
      }
      motion=Math.min(motion,camera);
    }
    return opened||!reduced&&(active||s.focus&&!input&&Math.floor(clock*2)!==Math.floor(was*2));
  }
  // The actual text field stays at the same coordinates as the canvas outline.
  function syncInput(g=layout()){
    if(!input)return;
    const r=g.get('field');
    input.hidden=!r;
    if(!r)return;
    if(!input.composing&&input.value!==s.name)input.value=s.name;
    const scale=surface.clientWidth/w,px=n=>n*scale+'px';
    const style='position:absolute;box-sizing:border-box;outline:none;border:none;background:transparent;'+
      'left:'+px(r.x)+';top:'+px(r.y)+';width:'+px(r.w)+';height:'+px(r.h)+';padding:0 '+px(small?12:15)+
      ';color:'+ink+';caret-color:'+purple+';font:400 '+Math.max(small?16:12,g.px*scale)+'px '+face+';';
    if(input.getAttribute('style')!==style)input.setAttribute('style',style);
  }
  function attach(canvas,paint){
    surface=canvas;input=document.createElement('input');
    input.hidden=true;input.autocomplete='off';input.maxLength=48;input.spellcheck=false;
    input.setAttribute('aria-label','任务名称');input.placeholder='例如，核对租约条款';
    input.addEventListener('focus',()=>{s.focus=true;paint();});
    input.addEventListener('blur',()=>{s.focus=false;paint();});
    input.addEventListener('compositionstart',()=>{input.composing=true;previewAfter=0;});
    // Let typing and pasting, including IME commits, resume a frozen handoff.
    function entered(e){
      if(e.type==='compositionend')input.composing=false;
      if(!input.composing&&view.key(e.type,false,e))paint();
    }
    input.addEventListener('compositionend',entered);
    input.addEventListener('input',entered);
    input.addEventListener('keydown',e=>{
      if(!e.isComposing&&e.keyCode!==229&&['Tab','Escape','Enter'].includes(e.key)){
        e.preventDefault();view.key(e.key,e.repeat,e);paint();
      }
    });
    canvas.parentElement.append(input);
    return ()=>{input.remove();surface.style.cursor='';input=surface=null;};
  }
  function title(){
    if(sample())return [
      ['先试排','一天的工作'],['这一小时，','排在会后'],['会议延长，','初稿顺延'],['缩到 30 分钟，','会前刚好'],
      ['急件优先，','初稿排到中午'],['现在，','排自己的日程']
    ][s.step];
    if(s.page==='sources')return ['选择','本机日历'];
    if(s.page==='hours')return ['设置','工作时间'];
    if(entry()){
      if(!s.preview)return [editing()?'修改':'添加',editing()?'这项任务':'一项任务'];
      const t=candidate(),busy=s.result.busy;
      const place=s.result.failed?'排不下':busy.some(b=>t.start+t.duration<=b.start)&&t.start<630?'排在会前':
        busy.some(b=>b.start+b.duration===t.start)?'紧接会后':time(t.start)+' 开始';
      return [s.duration+' 分钟，',place];
    }
    if(saved())return s.before?['已更新','这项任务']:['已加入','当天日程'];
    return s.plan.tasks.length?['今天已排好',' '+s.plan.tasks.length+' 项任务']:['开始','新的一天'];
  }
  function text(c,value,x,y,size,color=ink,weight=400,align='left',font=face){
    label(c,value,x,y,size,color,weight,align,font);
  }
  function fit(c,value,x,y,size,width,color=ink,weight=500){
    c.font=weight+' '+size+'px '+face;
    if(c.measureText(value).width>width){
      const parts=[...value];
      do{parts.pop();}while(parts.length&&c.measureText(parts.join('')+'…').width>width);
      value=parts.join('')+'…';
    }
    text(c,value,x,y,size,color,weight);
  }
  function check(c,x,y,k,color){
    path(c,[x-k,y,x-k*.28,y+k*.66,x+k*1.12,y-k*.84],color,Math.max(1.5,k*.32));
  }
  function arrow(c,x,y,k,color){
    path(c,[x-k,y,x+k,y],color,1.55);
    path(c,[x+k*.21,y-k*.79,x+k,y,x+k*.21,y+k*.79],color,1.55);
  }
  function calendarIcon(c,x,y,k,color){
    box(c,x-k,y-k*.83,2*k,1.83*k,k*.25,null,color,1.6);
    path(c,[x-k,y-k*.28,x+k,y-k*.28],color,1.5);
    for(const dx of [-.5,.5])path(c,[x+dx*k,y-k*1.09,x+dx*k,y-k*.61],color,1.7);
    box(c,x-.52*k,y+.08*k,k*.44,k*.42,1,color);
  }
  function shell(c){
    const bg=c.createLinearGradient(80,0,w*.78,h);
    bg.addColorStop(0,'#fdfcfe');bg.addColorStop(.52,'#f7f4fb');bg.addColorStop(1,'#ede7f6');
    box(c,0,0,w,h,0,bg);
    const [main,mark]=title(),size=small?26:38;
    c.font='700 '+size+'px '+face;
    const left=c.measureText(main).width,right=c.measureText(mark).width;
    const cut=(w+left-right)/2;
    const t=reduced?1:ease(clamp(headingAge/.21,0,1));
    const y=(small?38:57)+(1-t)*5;
    c.save();c.globalAlpha=.6+.4*t;
    text(c,main,cut,y,size,'#25222a',700,'right');
    text(c,mark,cut,y,size,purple,700);
    c.restore();
    const rect=small?[11,74,408,711,16]:[27,115,906,567,14];
    c.save();c.shadowColor='#432b712b';c.shadowBlur=23;c.shadowOffsetY=11;
    box(c,...rect,'#f8f6fb');c.restore();
    const light=c.createLinearGradient(150,90,340,h);
    light.addColorStop(0,'#fefcfd');light.addColorStop(.58,'#f8f5fb');light.addColorStop(1,'#f1ecf5');
    box(c,...rect,light,'#dcd5e3',1);c.clip();
  }
  function chrome(c,g){
    const {z,a,b}=g,isSample=sample();
    if(small){
      text(c,isSample?'示例日   第 '+(indexStep()+1)+' / 4 步':'12 月 15 日 · 周二',a,99,15,ink,600);
      if(saved())text(c,where(),a+b,99,14,muted,500,'right');
      path(c,[a,121,a+b,121],edge,.9);return;
    }
    if(z>=1)return;
    c.save();c.globalAlpha*=Math.pow(1-z,2.1);
    c.translate(-145*z,-55*z);
    calendarIcon(c,50,133,8,purple);
    text(c,'顺延',66,133,15,purple,600);
    oval(c,203,133,3,3,purple);
    text(c,isSample?'示例日':where(),214,133,12.5,muted,500);
    path(c,[27,150.5,933,150.5],'#e9e5ec',1);
    text(c,'12 月 15 日   周二',198,168,15,ink,600);
    const planned=s.result.tasks.reduce((n,t)=>n+(t.start===null?0:t.duration),0);
    const ratio=planned/Math.max(15,s.result.capacity);
    text(c,'已排 '+planned+' / '+s.result.capacity+' 分钟',545,169,11.4,muted,400,'right');
    box(c,198,184,347,5,3,'#e1e6e5');
    if(ratio>0)box(c,198,184,347*clamp(ratio,0,1),5,3,'#cb92e5');
    if(isSample||saved()){
      const steps=isSample?['试排任务','调整时长','设置优先级','我的日程']:['选择日历','设置工时','添加任务','我的日程'];
      const current=isSample?indexStep():3;
      text(c,isSample?'试排日程':'安排进度',43,187,13,ink,600);
      path(c,[52,221,52,317],'#e1dbe8',1);
      steps.forEach((v,i)=>{
        const y=221+i*32,active=i===current;
        oval(c,52,y,9.5,9.5,active?purple:'#fff',active?purple:'#e5e0eb',.8);
        if(i<current)check(c,52,y,4.1,purple);
        else text(c,String(i+1),52,y,10.5,active?'#fff':muted,600,'center');
        text(c,v,71,y,12.4,active||hot==='step:'+[0,2,4,5][i]?purple:muted,active?600:400);
      });
    }else{
      text(c,'任务 '+s.result.tasks.length+' 项',397,133,12.4,muted);
      text(c,'会议 '+s.result.busy.length+' 场',486,133,12.4,muted);
      text(c,'最长空档 '+s.result.longest+' 分钟',577,133,12.4,muted);
      text(c,'我的日历',43,168,14,ink,600);
      const groups=['当天任务','项目日历','团队日历'];
      groups.forEach((v,i)=>{
        const y=219+i*37;
        if(!i)box(c,37,y-15,133,30,6,'#eee6f5');
        oval(c,51,y,4.2,4.2,[purple,s.plan.project?'#b47a8c':'#d5d0d8',s.plan.team?'#657e8c':'#d5d0d8'][i]);
        text(c,v,64,y,12.5,i?muted:purple,i?400:600);
        text(c,String([s.plan.tasks.length,+s.plan.project,+s.plan.team][i]),158,y,12,muted,400,'right');
      });
      text(c,'工作时间',43,354,12,muted,500);
      text(c,time(s.plan.start)+' – '+time(s.plan.end),43,377,12,ink,500,'left',digits);
    }
    for(let i=0;i<7;i++){
      const x=599+i*50.1;
      if(!i){
        c.save();c.shadowColor='#51366316';c.shadowBlur=5;c.shadowOffsetY=2;
        box(c,x-23,154,46,41,5,'#fff');c.restore();
      }
      text(c,'周'+'二三四五六日一'[i],x,165,10.5,i?muted:purple,500,'center');
      text(c,String(15+i),x,182,14,ink,i?400:600,'center');
    }
    c.restore();
  }
  function calendar(c,g){
    const {grid:r,z,yAt}=g;
    const x=r.left,right=r.right,wide=right-x,axis=x+r.inset,y=r.top,low=r.bottom;
    const hours=entry()?s.draft:day()||saved()?s.plan:null;
    c.save();
    if(!small){
      const band=mix(210,132,z),height=mix(24,33,z);
      box(c,x,band,wide,height,4,'#e8e3ee');
      text(c,'全天',x+9,band+height/2,11+z,muted,500);
      text(c,'无全天安排',axis+4,band+height/2,10.8+z,faint);
    }
    box(c,x,y,wide,low-y,6,'#e7e2ee');c.clip();
    if(hours){
      const start=clamp(yAt(hours.start),y,low),end=clamp(yAt(hours.end),y,low);
      box(c,x,y,wide,start-y,0,'#dcd6e680');
      box(c,x,end,wide,low-end,0,'#dcd6e680');
      for(const m of [hours.start,hours.end])if(yAt(m)>y&&yAt(m)<low){
        const yy=yAt(m);c.setLineDash([3,5]);
        path(c,[axis,yy,right,yy],'#9990a5',1);c.setLineDash([]);
      }
    }
    for(let m=480;m<=1230;m+=30){
      const yy=yAt(m);
      if(yy<y-.1||yy>low+.1)continue;
      const half=m%60,n=m===now;
      path(c,[axis-3,yy,right,yy],n?'#ab8bc2':half?'#dad5e1':'#cfc9d8',n?1.15:.8);
      if((!half||m===hours?.end||m===hours?.start)&&yy>=y+6&&yy<=low-6){
        text(c,time(m),axis-10,yy,small?12:10.2+z*1.45,n?purple:muted,n?600:400,'right',digits);
        if(n)oval(c,axis-3,yy,2.8,2.8,purple);
      }
    }
    function block(t,task){
      const {id}=t;
      if(t.start===null||pose[id+'On']<=0)return;
      const partner=swap&&id==='rush';
      // Only the promoted draft travels. The quote reappears in the vacated slot.
      const start=partner?(elapsed<.27?from.rushAt:t.start):pose[id+'At'],minutes=pose[id+'Length'];
      const pad=minutes===15 ? .65 : 1;
      const top=yAt(start)+pad,height=minutes*r.hour/60-2*pad;
      if(top>=low||top+height<=y)return;
      const proposal=task&&entry()&&t.index===s.editing;
      const ghost=task&&sample()||proposal;
      const travel=to[id+'At']-from[id+'At'];
      const lift=task&&travel?Math.sin(clamp((start-from[id+'At'])/travel,0,1)*Math.PI):0;
      // A moving block names its destination. Never format interpolated minutes as a clock.
      const held=extension&&elapsed<extension&&start%15===0&&minutes%15===0;
      const moving=task&&!held&&start!==t.start;
      const shown=held?{start,duration:minutes}:atRest(t)||partner?t:null;
      const wide=right-axis-1-(small?7:mix(8,3,z));
      const lane=sideLane(id+'At'),inset=lane*108;
      const a=axis+1+inset,b=wide-inset;
      const compact=t.duration<=30||height<42||moving,short=height<20;
      const size=short?11.3:mix(small?12.5:11.5+z*1.6,11.8,lane);
      const brief=task&&t.duration===15;
      const tint=brief?'#ece8fc':proposal?'#f3eafb':ghost?'#e9ddf3':task?'#fcf9ff':'#fff7fd';
      c.save();c.globalAlpha*=pose[id+'On'];
      if(hours&&(t.start>=hours.end||t.start+t.duration<=hours.start))c.globalAlpha*=.45;
      if(partner)c.globalAlpha*=ease(clamp(Math.abs(elapsed-.27)/.125,0,1));
      if(!swap&&sample()&&s.step===4&&id==='rush')c.globalAlpha*=ease(clamp((elapsed-.17)/.17,0,1));
      if(lift>.001||hot==='edit:'+t.index){
        c.shadowColor='#4a2d7026';c.shadowBlur=3+lift*6;c.shadowOffsetY=1+lift*3;
      }
      if(proposal)c.setLineDash([4.3,3.2]);
      box(c,a,top,b,height,3.5,tint,brief?'#9589c9':proposal?'#9767b5':task?'#b9a2ce':'#cfc4d2',proposal?1.15:.9);
      c.setLineDash([]);c.shadowColor='transparent';
      box(c,a,top,b,height,3.5);c.clip();
      if(sample()&&s.step===2&&elapsed<extension+1.24){
        const added=id==='review',transient=elapsed-extension-(added?0:.32);
        if((added||id==='draft')&&transient>0){
          const reveal=ease(clamp(transient/.19,0,1))*(1-ease(clamp((transient-.42)/.5,0,1)));
          c.save();c.globalAlpha*=reveal;
          box(c,a,top,b,height,3.5,'#b678e01c','#9552b4',2.6);
          if(added){
            const boundary=yAt(690);
            box(c,a,boundary,b,Math.max(0,top+height-boundary),0,'#bf84df26');
            path(c,[a,boundary,a+b,boundary],'#ad85be',.8);
            if(top+height-boundary>=r.hour*.24+10)
              text(c,'延长 30 分钟',a+12,boundary+r.hour*.24,12.3,purple,600);
          }
          c.restore();
        }
      }
      const mark=sourceColors[id]||(brief?quick:task?purple:'#544d59');
      box(c,a,top,task?2.75:2.4,height,0,mark);
      const cy=top+Math.min(compact?20:16,height*.5),rad=clamp(height*.25,3.6,5);
      if(task)oval(c,a+14,cy,rad,rad,null,mark,1.25);
      const left=a+(task?26:10),labelWidth=a+b-left-8;
      const color=brief?'#383066':ghost?'#4c3b59':'#3e3946';
      if(compact){
        const stamp=moving?'→ '+time(t.start):shown?time(shown.start):task?time(t.start):'';
        const cap=labelWidth-(stamp?moving?55:43:0);
        fit(c,t.name,left,cy,size,cap,color,brief?500:400);
        if(stamp){
          const at=left+Math.min(cap,c.measureText(t.name).width)+7;
          text(c,stamp,at,cy,short?10.7:11,brief?quick:ghost?'#634873':muted,400,'left',digits);
        }
      }else{
        const gap=small?17:15+z*2;
        // Keep the review legible when the draft passes over its header.
        // The label follows the trailing edge back to its normal baseline.
        let line=cy;
        if(swap&&id==='review'){
          const room=yAt(pose.draftAt)+1-top;
          if(room<gap+23)line+=clamp(room+r.hour/2,0,height-gap-24);
        }
        fit(c,t.name,left,line,size,labelWidth,color,400);
        text(c,shown?range(shown):time(t.start),left,line+gap,small?11.2:10.6+z,muted,400,'left',digits);
      }
      c.restore();
    }
    for(const b of s.page==='sources'?sourceMeetings:s.result.busy)block(b,false);
    for(const t of s.result.tasks)block(t,true);
    c.restore();
  }
  function morning(c,g){
    const {a,b,z,top,row,rule,ask,slots}=g;
    const items=sample()?s.result.tasks:saved()?[candidate()]:s.result.tasks.slice(s.offset,s.offset+slots);
    for(const [i,t] of items.entries()){
      const y=top+row*i,modify=hot==='edit:'+t.index;
      c.save();
      if(swap)c.globalAlpha*=.68+.32*ease(clamp(elapsed/.11,0,1));
      if(modify)box(c,a-5,y,b+9,row,6,'#eee8f5');
      const brief=t.duration===15;
      oval(c,a+9,y+15,6.1+z*.8,6.1+z*.8,brief?'#ece8fc':null,brief?quick:modify?purple:'#726b7b',brief?1.8:1.25);
      fit(c,t.name,a+28,y+15,small?16:14.5+z*2,b-90,modify?purple:ink,400);
      text(c,(t.start===null?'待安排':brief?range(t):time(t.start))+'   ·   '+t.duration+' 分钟',a+28,y+35,small?13:12.3+z,brief?quick:muted,brief?500:400);
      if(!sample())text(c,'编辑',a+b-7,y+22,small?14:13,purple,500,'right');
      if(day())path(c,[a,y+row-.5,a+b,y+row-.5],'#ebe6ee',1);
      c.restore();
    }
    if(day()){
      const y=g.get('next').y;
      if(!items.length)text(c,'还没有任务，添加一项试试。',a,top+14,14,muted);
      if(small){
        text(c,where()+'   ·   工时 '+time(s.plan.start)+' – '+time(s.plan.end),a,y+69,13,muted);
        if(items.length<3){
          for(const [i,t] of sourceMeetings.entries()){
            const x=a+i*164;
            oval(c,x+5,y+102,4,4,s.plan[t.id]?(i?'#657e8c':'#b47a8c'):'#d5d0d8');
            text(c,(i?'团队日历':'项目日历')+'  '+(s.plan[t.id]?time(t.start):'未选'),x+18,y+102,13,muted);
          }
        }
      }
      return;
    }
    path(c,[a,rule,a+b,rule],'#e1dce7',.9);
    const phrases=[
      ['一小时能排在哪儿？','现在是 10:00，评审前只剩半小时。','找一段完整的时间，写完提案初稿。'],
      ['会后正好有空','11:30 评审结束，初稿可以写到 12:30。','如果会议晚半小时结束呢？'],
      ['初稿跟着会议往后移','评审延长到 12:00，初稿也从 12:00 开始。','如果只写 30 分钟呢？'],
      ['会前的半小时刚好够用','初稿提前到 10:00。临时收到一件急事，','需要先花 15 分钟发出报价单。'],
      ['报价单占了第一个空档','会前只剩 15 分钟，初稿顺延到 12:00。','再把初稿移回首位，看看两项怎样换位。'],
      ['优先级决定谁先选时间','初稿从 10:00 开始，报价单改到 12:00。','接下来，用自己的任务试一次。']
    ];
    const words=sample()?phrases[s.step]:s.before?['任务已更新','原时段 '+range(s.before),'现时段 '+range(candidate())]:
      ['任务已排好',range(candidate())+'，共 '+candidate().duration+' 分钟。',
      s.mode==='local'?'已保存在本机，可随时打开日程调整。':'本次安排仅在当前页面有效。'];
    const body=small?14.5:13.6+z*1.6;
    text(c,words[0],a,ask,small?18:16.5+z*2,ink,600);
    text(c,words[1],a,ask+(small?26:24+z*5),body,muted);
    text(c,words[2],a,ask+(small?47:44+z*8),body,muted);
    if(sample()&&!s.step)text(c,'示例不会写入你的日程',a,g.get('next').y+(small?68:52),small?13:12,faint);
  }
  function forms(c,g){
    const {z,u,d,px,fy,get}=g,source=s.page==='sources',hours=s.page==='hours';
    const title=source?'哪些日历要留出时间？':hours?'你几点开始工作？':editing()?'调整这项任务':'今天想完成什么？';
    const sub=source?s.result.busy.length?'任务会避开 '+s.result.busy.length+' 场会议，共 '+
      s.result.busy.reduce((sum,t)=>sum+t.duration,0)+' 分钟。':'未勾选会议，两个时段都可排任务。':
      hours?'自动排程会避开会议，任务只放在工作时间内。':'写下任务名称，估一估需要多久。';
    const ty=entry()?fy:small?160:195;
    text(c,title,u,ty,small?21:source?mix(22,27,g.focus):mix(27,20,z),ink,600);
    if(!entry()||!small)text(c,sub,u,ty+(small?35:mix(48,33,z)),px,muted);
    if(source){
      const y=small?258:335;
      path(c,[u,y-45,u+d,y-45],edge,.9);
      oval(c,u+20,y,20,20,'#ede6f5');
      calendarIcon(c,u+20,y,9.5,purple);
      text(c,'本机日历',u+53,y,px,ink,600);
      text(c,'12 月 15 日 · 周二',u+d,y,small?13:16,muted,400,'right');
      text(c,'使用本地示例会议，不连接外部账号。',u,small?551:615,small?13:14,faint);
    }else if(hours){
      for(const [i,id] of ['start','end'].entries()){
        const l=get(id+':-30'),r=get(id+':30'),wide=r.x+r.w-l.x;
        text(c,i?'结束':'开始',l.x,l.y-23,px,muted);
        box(c,l.x,l.y,wide,l.h,7,'#ffffffaa','#aaa2b1',1.25);
      }
      const err=hoursError();
      text(c,err||'现在是 10:00，已过去的时间不再排入任务。',u,small?475:416,small?15:17,err?danger:muted);
    }else{
      const field=get('field'),top=get('duration:15').y;
      if(!small)text(c,'任务名称',u,field.y-mix(24,18,z),px,muted);
      text(c,'预计用时',u,top-(small?16:mix(23,18,z)),small?14:px,muted);
      const y=small?331:mix(519,389,z),hei=small?44:mix(60,43,z);
      const err=conflict()||s.error,t=candidate();
      box(c,u,y,d,hei,5,err?'#f8e6e9':'#f0eaf6');
      if(err)text(c,err,u+12,y+hei/2,small?14:px, danger,500);
      else{
        const cy=y+hei/2,size=small?14:px;
        oval(c,u+21,cy,7.3,7.3,null,purple,1.35);
        path(c,[u+21,cy-4,u+21,cy,u+24,cy+2],purple,1.4);
        text(c,'预计 '+range(t)+'   ·   '+t.duration+' 分钟',u+38,cy,size,'#6a438b',500);
      }
    }
  }
  function drawControl(c,r,g){
    if(r.style==='hit')return;
    const {x,y,w:b,h:d,id,style,title}=r,xm=x+b/2,ym=y+d/2;
    const active=pressed?.action===id&&!pressed.drag,over=hot===id;
    const size=small?15:clamp(d*.39,13,18);
    if(style==='primary'){
      if(r.disabled){
        box(c,x,y,b,d,5,'#e6dfeb');
        text(c,title,xm,ym,size,'#817487',500,'center');
        return;
      }
      c.save();c.shadowColor='#43206619';c.shadowBlur=3;c.shadowOffsetY=1.2;
      box(c,x,y+(active?1:0),b,d,5,active?'#5c3087':over?'#8651b8':ramp(c,y,d,['#8951b8','#8050ad']),'#6b39943a',.9);
      c.restore();text(c,title,xm-10,ym+(active?1:0),size,'#fff',400,'center');
      arrow(c,x+b-19,ym+(active?1:0),5,'#fff');
    }else if(style==='field'){
      const invalid=s.error==='请先填写任务名称';
      const border=invalid?danger:s.focus?purple:'#b6adbd';
      if(s.focus)box(c,x-3,y-3,b+6,d+6,10,'#7c45aa22');
      box(c,x,y,b,d,6,'#fffcff',border,s.focus?2.45:1.15);
      if(!input){
        c.save();box(c,x+10,y,b-20,d,1);c.clip();
        const value=s.name||'例如，核对租约条款',left=x+(small?12:15);
        c.font='400 '+g.px+'px '+face;
        const tw=c.measureText(s.name).width,at=s.focus?Math.min(left,x+b-13-tw):left;
        if(all&&s.focus)box(c,at,ym-g.px*.67,tw,g.px*1.4,1,'#e1d4ef');
        text(c,value,at,ym,g.px,s.name?ink:faint);
        if(s.focus&&!all&&(reduced||clock%1<.5))path(c,[at+tw,ym-g.px*.59,at+tw,ym+g.px*.59],purple,1.5);
        c.restore();
      }
    }else if(style==='duration'){
      const on=id==='duration:'+s.duration;
      box(c,x,y,b,d,5,on?'#eee3f6':over||active?'#f7f0fc':'#ffffffc9',on?'#8660a4':over?'#af90c5':'#e5e0e9',on?1.35:.85);
      text(c,title,xm,ym,small?15:g.px-1,on?purple:muted,on?600:400,'center');
    }else if(style==='source'){
      const key=id.split(':')[1],on=s.draft[key];
      const mt=sourceMeetings.find(t=>t.id===key);
      if(over||active)box(c,x-9,y,b+18,d,7,'#ece5f48f');
      box(c,x,ym-10,20,20,4,on?purple:'#fff',on?purple:'#b1a6bb',1.25);
      if(on)check(c,x+10,ym,5.25,'white');
      const end=x+b,accent=sourceColors[key],size=small?13:16;
      const left=end-(small?116:144);
      text(c,title,x+33,ym,g.px,on?ink:faint,500);
      text(c,mt.name,x+(small?121:mix(145,188,g.focus)),ym,size,on?muted:faint);
      if(on){
        box(c,left,ym-15,end-left+8,30,4,accent+'16');
        box(c,left,ym-13,2.7,26,1,accent);
      }
      text(c,range(mt),end,ym,size,on?ink:faint,400,'right',digits);
      if(!on)path(c,[left+12,ym,end+1,ym],'#958ca0',1.25);
    }else if(style==='timeField'){
      if(over||active)box(c,x,y+1,b,d-2,4,'#f1e9f8');
      text(c,title,xm-10,ym,small?20:21,ink,400,'center',digits);
      path(c,[xm+36,ym-2,xm+41,ym+3,xm+46,ym-2],purple,1.65);
      for(const line of [x,x+b])path(c,[line,y+9,line,y+d-9],edge,1);
    }else if(style==='stepper'){
      const [prop,amount]=id.split(':');
      const limit=s.draft[prop]+Number(amount);
      if(over||active)box(c,x+1,y+1,b-2,d-2,6,'#f1e9f8');
      text(c,title,xm,ym,23,limit<480||limit>1200?'#cbc4d1':purple,500,'center');
    }else if(style==='up'){
      box(c,x+5,y+5,34,34,6,over?'#efe4f7':'#ffffffd1','#e1d8e9',1);
      path(c,[xm,ym+6,xm,ym-6],purple,1.7);
      path(c,[xm-5,ym-1,xm,ym-6,xm+5,ym-1],purple,1.7);
    }else{
      const fix=id==='hours'&&s.result.failed;
      if(over||active)box(c,x,y+3,b,d-6,5,'#ede3f5');
      text(c,title,xm,ym,small?14:clamp(size-1,12.5,16),fix||over||active?purple:muted,fix?600:500,'center');
    }
  }
  function draw(c){
    const g=layout();
    syncInput(g);
    c.save();shell(c);
    const enter=reduced?1:ease(clamp(age/.25,0,1));
    c.globalAlpha=.72+.28*enter;
    if(full())chrome(c,g);
    if(full()||entry()&&(small||s.preview||g.z>0)||s.page==='sources'&&(small||g.focus<1)){
      c.save();
      if(s.page==='sources'&&!small){
        // Keep the day column on the same axis before focusing the choices.
        c.translate(g.focus*360,0);
        box(c,g.grid.left-1,151,360,531,0);c.clip();
        chrome(c,g);
      }
      if(entry()&&!small){
        c.translate((1-g.z)*334,0);
        c.globalAlpha*=Math.min(1,g.z*2);
      }
      calendar(c,g);c.restore();
    }
    c.save();
    if(!entry())c.translate(0,(1-enter)*6);
    if(full())morning(c,g);else forms(c,g);
    for(const r of g.rects)drawControl(c,r,g);
    if(s.picker){
      box(c,0,0,w,h,0,'#2c193838');
      const left=small?20:195,top=small?206:204,width=w-left*2;
      c.save();c.shadowColor='#2c193831';c.shadowBlur=19;c.shadowOffsetY=8;
      box(c,left,top,width,small?362:354,13,'#fcfaff');c.restore();
      text(c,s.picker==='end'?'选择结束时间':'选择开始时间',left+(small?18:24),top+34,small?19:21,ink,600);
      text(c,'取消',left+width-24,top+34,16,purple,500,'right');
      for(const {id,x,y,w:b,h:d} of g.choices){
        if(id==='dismiss')continue;
        const n=Number(id.slice(5)),selected=n===s.draft[s.picker],current=hot===id||s.choice===n;
        const pad=small?2:0;
        box(c,x+pad,y,b-pad*2,d,6,selected?purple:current?'#eee4fa':'#fff',current?purple:'#e5dfea',1);
        text(c,time(n),x+b/2,y+d/2,small?15:16,selected?'#fff':current?purple:ink,500,'center',small?face:digits);
      }
    }
    c.restore();c.restore();
  }
  function describe(){
    const detail=s.result.tasks.map(t=>t.name+' '+(t.start===null?'待排':range(t))+'，'+t.duration+' 分钟').join('。');
    const status=s.picker?(s.picker==='end'?'选择结束时间 ':'选择开始时间 ')+time(s.choice):
      s.page==='hours'?hoursError()||'工时 '+time(s.draft.start)+' – '+time(s.draft.end):
      s.page==='sources'?s.result.busy.map(t=>t.name).join('、')||'不避开会议':
      entry()?conflict()||s.error||(previewReady()?(editing()?'预览，确认后保存修改':'预览，确认后加入日程'):s.preview?'预览日程':'填写名称，选择时长'):
      saved()&&s.before?'原时段 '+range(s.before)+'，现时段 '+range(candidate()):'';
    return [title().join(''),detail,status,sample()?'试排示例':where()].filter(Boolean).join('。');
  }
  function replay(frame){
    const action={60:'next',153:'next',276:'next',369:'next',498:'next',608:'next',
      725:'source:team',767:'source:team',847:'next',957:'next',997:'field',
      1138:'duration:15',1237:'duration:45',1347:'next',1455:'next'}[frame];
    if(action){
      const r=layout().get(action);
      if(r){const p={x:r.x+r.w/2,y:r.y+r.h/2,id:1};down(p);up(p);}
    }
    const name='核对租约条款',i=(frame-1012)/14;
    if(Number.isInteger(i)&&i>=0&&i<name.length)key(name[i]);
    return frame>=1599;
  }
  resize(960);
  const view={get w(){return w;},get h(){return h;},state:s,resize,draw,describe,attach,down,move,up,hover,blur,key,tick,replay};
  return view;
}
