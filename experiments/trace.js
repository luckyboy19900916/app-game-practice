// 折线实验室 · One local, fictional experiment log backs both the report and the explorer.
function trace(store,reduced=false){
  const paper='#f6f6f1',ink='#1b1c1d',text='#5d5e60',muted='#777a79',edge='#e4e5df',mint='#e1f1ee',
        green='#008b7b',teal='#00695e',gold='#c28a24',red='#cb506a',rose='#f9e9ed';
  const face='"Helvetica Neue",Arial,"PingFang SC","Microsoft YaHei",sans-serif';
  const mono='Menlo,Consolas,"PingFang SC",monospace';
  const kind=['全部','已并入','待并入','暂缓','退回','无变化'];
  const colors=[ink,green,teal,gold,red,'#999d9e'];
  const start=72,end=1495,axisEnd=end+22;
  const rows=[
    // Minute since Dec 8, tokens/s, long prompt ms, outcome, change, reason.
    [start,115,1439,0,'初始版本','保留原始配置，作为所有实验的起点。'],
    [148,113,1447,3,'扩大前缀窗口','命中率提高，但每批额外占用 2 GB 显存。'],
    [167,108,1553,4,'合并短请求','连续两轮超过首字等待上限，恢复分批。'],
    [203,114,1418,5,'按块计算相关性','与初始版本的耗时差在测量误差内。'],
    [229,138,1439,3,'复用草稿缓存','空批次丢失输出，暂缓并入，先补边界测试。'],
    [249,126,1602,4,'跳过低分块','首字耗时超过允许的 10% 增幅。'],
    [995,111,1378,2,'按长度分桶','长输入更快，短请求吞吐下降，待混合复测。'],
    [1078,138,1439,1,'保留草稿状态','命中前缀时沿用草稿，空批次仍返回完整结果。'],
    [1166,131,1560,4,'提前释放缓存','后续轮次重复加载前缀，吞吐低于已并入版本。'],
    [1178,95,1810,4,'融合计算图','图捕获失败，回退到逐块执行。'],
    [1190,82,1965,4,'串行重放','所有批次共用一条队列，长任务阻塞短任务。'],
    [1211,126,1371,3,'压缩索引','节省显存，但还需核验长上下文的检索精度。'],
    [1243,141,1376,2,'分级预取','首轮通过，等待多轮会话压力测试。'],
    [1307,148,1439,1,'分队列调度','分开处理长短请求，减少排队，保持输出一致。'],
    [1495,154,989,1,'稀疏读取','单独捕获可变长输入，按索引读取高分缓存块。']
  ].map(([minute,rate,ms,status,name,reason],id)=>({id,minute,rate,ms,status,name,reason}));
  const attempts=[3,5,9,14],merged=rows.filter(r=>r.status===1);
  const metrics={
    rate:{name:'吞吐',label:'每人吞吐量',unit:'tokens/s',step:50,target:252,better:1},
    ms:{name:'耗时',label:'长输入耗时',unit:'ms',step:350,target:215,better:-1}
  };
  const observations=[
    ['86%','GPU 时间用于处理长输入。','每次要读完 36,864 个词元。','逐次看耗时'],
    ['94%','缓存占用接近上限。','长短请求在同一队列等待。','查看调度实验'],
    ['90%','输入词元命中缓存。','命中后却无法继续草稿预测。','排查缓存命中']
  ];
  const decisions=[
    ['检查前缀命中后的路径','01:28','命中缓存后，草稿预测就停了。','多数请求错过了预测收益。','把草稿状态也放进前缀缓存。'],
    ['定位长输入的瓶颈','01:17','每轮都要读取整个上下文。','低相关片段占用了读取时间。','只读取相关性高的缓存块。'],
    ['记录起始版本','01:12','单人吞吐为 115 tokens/s。','短请求要排在长输入后面。','拆开两个队列，再测吞吐量。']
  ];
  const changes=[
    ['按块评分','把长输入拆成小块，一次计算多块的相关性。'],
    ['按需读取','通过索引只取高分块，跳过无关上下文。'],
    ['合并投影','同一次矩阵运算生成需要的两组输入。'],
    ['按长度捕获','分开处理可变长度，避免回退到逐块执行。']
  ];
  const pad=n=>String(n).padStart(2,'0');
  const stamp=t=>pad(Math.floor(t/60)%24)+':'+pad(t%60);
  const time=t=>(t>=1440?'12/09':'12/08')+' · '+stamp(t);
  const tag=id=>'T'+pad(id);
  const num=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',');
  const pct=(n,b)=>{const v=Math.round((n/b-1)*100);return (v>0?'+':v<0?'−':'')+Math.abs(v)+'%';};
  const baseline=id=>merged.filter(r=>r.id<id).at(-1)||rows[0];
  const s={
    page:'lab',view:'chart',metric:'rate',minute:end,filter:0,offset:0,focus:0,playing:false,
    selected:0,compare:'merged',card:0,expanded:-1,attempt:0,
    get records(){return rows.filter(r=>r.id&&r.minute<=s.minute);},
    get visible(){return s.records.filter(r=>!s.filter||r.status===s.filter);},
    get merges(){return merged.filter(r=>r.minute<=s.minute);},
    get current(){return s.merges.at(-1)||rows[0];},
    get against(){return s.selected&&(s.compare==='previous'?rows[s.selected-1]:baseline(s.selected));},
    get difference(){
      if(!s.selected)return null;
      const b=s.against,r=rows[s.selected],ms=r.ms-b.ms;
      const label=ms?(ms>0?'多用 ':'少用 ')+num(Math.abs(ms))+' ms':'耗时持平';
      return {rate:r.rate-b.rate,ms,summary:'相比 '+tag(b.id)+'，'+label+'。'};
    }
  };
  let small,w,h,left,right,top,bottom,count,press,hot='',surface,directTrials=false,previous,paintAge;
  let age=5,slide=0,fromSlide=0,slideAge=5,rowAge=5,attemptAge=5,fromMs=1439,decisionAge=0,resultAge=0,
      metricAge=5,detailAge=5,expanded=[0,0,0],fromRows=expanded;
  const ease=t=>1-(1-clamp(t,0,1))**3;
  const progress=(t,d)=>reduced?1:ease(t/d);
  const intro=(delay,duration=.32)=>progress(paintAge-delay,duration);
  const xTime=t=>mix(left,right,(t-start)/(axisEnd-start));
  const yRow=r=>bottom-(bottom-top)*r[s.metric]/(metrics[s.metric].step*6);
  const badge=(r,i=merged.indexOf(r))=>{
    const gap=small?[45,73,45][i]:52;
    return [xTime(r.minute),yRow(r)+(i===2&&s.metric==='ms'?gap:-gap)];
  };
  const listStart=()=>s.filter?0:Math.min(s.offset,Math.max(0,Math.floor((s.visible.length-1)/count)*count));
  const listY=i=>(small?289:241)+i*(small?53:50);
  const cardWidth=()=>small?390:906;
  const cardX=i=>(w-cardWidth())/2+(i-slide)*(small?414:1030);
  const rowY=i=>(small?277:241)+i*(small?72:65)+expanded.slice(0,i).reduce((a,b)=>a+b,0)*(small?185:174);
  const diagnosis=i=>small?[23,147+154*i,384,139]:[80+380*i,221,360,239];
  const trialY=i=>(small?338:213)+i*(small?85:95);
  const shownMs=()=>mix(fromMs,s.attempt===3?rows[14].ms:rows[0].ms,progress(attemptAge-.14,.78));
  function resize(width){
    const mobile=width<660;
    if(mobile!==small){
      blur();small=mobile;w=small?430:1280;h=small?800:720;
      left=small?48:100;right=small?399:1066;top=small?246:199;bottom=small?542:587;
      count=small?5:7;
      s.offset=Math.floor((!s.filter&&s.focus?s.focus-1:s.offset)/count)*count;
    }
    return true;
  }
  function detailRows(){
    if(s.page==='lab')return s.visible;
    if(s.page==='trials')return attempts.slice(0,s.attempt+1).map(i=>rows[i]);
    return [rows[s.selected]];
  }
  function show(id){
    if(s.page==='lab')s.focus=id;
    s.selected=id;s.playing=false;detailAge=0;
  }
  function close(){
    if(s.page==='lab'&&!s.filter&&s.focus)s.offset=Math.floor((s.focus-1)/count)*count;
    s.selected=0;
  }
  function card(n){
    fromSlide=slide;s.card=clamp(n,0,2);slideAge=0;
    if(reduced)slide=s.card;
  }
  function expand(i){
    s.expanded=i===s.expanded?-1:i;rowAge=0;fromRows=expanded;
    if(reduced)expanded=expanded.map((_,j)=>+(j===s.expanded));
  }
  function trial(n){
    fromMs=shownMs();attemptAge=0;
    s.attempt=clamp(n,0,3);
  }
  function page(name){
    previous=reduced||name==='cover'?null:{page:s.page,age};
    s.page=name;age=0;s.playing=false;
    if(name==='cards'){
      slide=fromSlide=s.card;slideAge=5;
    }
  }
  function report(){
    directTrials=false;s.card=0;s.expanded=-1;slide=0;expanded=fromRows=[0,0,0];s.attempt=0;fromMs=rows[0].ms;
    decisionAge=resultAge=0;
    page('cover');
  }
  function advance(dir){
    if(s.page==='cards'&&s.card+dir>=0&&s.card+dir<3){card(s.card+dir);return;}
    if(s.page==='trials'&&s.attempt+dir>=0&&s.attempt+dir<4){trial(s.attempt+dir);return;}
    if(s.page==='trials'&&dir<0&&directTrials){directTrials=false;page('findings');return;}
    const pages=['cover','findings','chapter','cards','trials','fixes','lab'];
    if(s.page==='summary'){page('lab');return;}
    const next=pages[pages.indexOf(s.page)+dir]||'lab';
    if(next==='trials')trial(dir>0?0:3);
    if(next==='cards')s.card=dir>0?0:2;
    page(next);
  }
  function seek(t){
    s.minute=clamp(Math.round(t),start,end);
    if(s.minute===end)s.playing=false;
    if(s.focus&&rows[s.focus].minute>s.minute)s.focus=0;
  }
  function moveFocus(dir){
    const items=s.selected?detailRows():s.visible;
    if(!items.length)return;
    const i=items.findIndex(r=>r.id===(s.selected||s.focus));
    const first=s.view==='list'?listStart():0;
    const last=s.view==='list'?Math.min(first+count,items.length)-1:items.length-1;
    const r=items[clamp(i<0?(dir<0?last:first):i+dir,0,items.length-1)];
    if(s.selected)show(r.id);
    else{
      s.focus=r.id;
      if(!s.filter)s.offset=Math.floor((r.id-1)/count)*count;
    }
  }
  function act(id){
    hot='';s.playing=false;
    const [action,value]=id.split(':'),n=Number(value);
    switch(action){
      case 'report':report();break;
      case 'home':page('lab');break;
      case 'summary':page('summary');break;
      case 'next':advance(1);break;
      case 'prev':advance(-1);break;
      case 'finding':
        if(n===0){directTrials=true;trial(0);page('trials');}
        if(n===1)show(13);
        if(n===2)page('chapter');
        break;
      case 'card':if(n!==s.card)card(n);break;
      case 'expand':expand(n);break;
      case 'open':show(n);break;
      case 'compare':s.compare=value;break;
      case 'dismiss':
      case 'close':close();break;
      case 'adjacent':moveFocus(n);break;
      case 'view':
        s.view=value;
        if(s.focus&&!s.filter&&s.view==='list')s.offset=Math.floor((s.focus-1)/count)*count;
        break;
      case 'metric':
        if(s.metric!==value){metricAge=0;s.metric=value;}
        break;
      case 'filter':
        s.filter=s.filter===n?0:n;
        if(!s.visible.some(r=>r.id===s.focus)||
           (!s.filter&&s.view==='list'&&s.focus&&(s.focus<=listStart()||s.focus>listStart()+count)))s.focus=0;
        break;
      case 'paging':
        if(!s.filter){s.offset=clamp(listStart()+n*count,0,Math.max(0,Math.floor((s.visible.length-1)/count)*count));s.focus=0;}
        break;
      case 'end':seek(end);break;
      case 'play':if(s.minute===end)seek(start);s.playing=true;break;
      case 'pause':s.playing=false;break;
    }
  }

  // The drawing, pointer targets, and demonstration all use this same layout.
  function controls(){
    const a=[];
    const add=(id,title,x,y,b,d=44,style='text',selected=false)=>a.push({id,title,x,y,b,d,style,selected});
    const area=(id,x,y,b,d)=>add(id,'',x+b/2,y+d/2,b,d);
    if(s.selected){
      const ids=detailRows().map(r=>r.id),j=ids.indexOf(s.selected);
      add('dismiss','×',small?375:1053,small?112:129,48,48,'close');
      if(j>0)add('adjacent:-1','← 上一条',small?89:289,small?670:590,106);
      if(j<ids.length-1)add('adjacent:1','下一条 →',small?193:415,small?670:590,102);
      add('close','返回'+(s.page==='lab'?(s.view==='chart'?'图表':'列表'):'报告'),small?325:981,small?670:590,small?106:124,46,'solid');
      for(const [i,id] of ['merged','previous'].entries())
        add('compare:'+id,['并入基线','前次实验'][i],(small?124:318)+i*(small?170:142),small?291:270,
          small?164:136,44,'tab',s.compare===id);
      return a;
    }
    if(s.page==='lab'){
      for(const [i,id] of ['rate','ms','chart','list'].entries()){
        const part=i<2?'metric':'view';
        add(part+':'+id,['吞吐','耗时','图表','列表'][i],small?[66,151,275,360][i]:[889,970,1081,1162][i],
          small?194:144,small?84:78,44,'tab',s[part]===id);
      }
      for(let i=0;i<6;i++)add('filter:'+i,i?kind[i]:s.filter?'清空':'全部',
        small?86+(i%3)*129:133+i*107,small?603+Math.floor(i/3)*47:663,small?125:104,44,'legend',s.filter===i);
      add('report','实验报告 ↗',small?195:1032,small?755:663,small?124:117,46,'link');
      add('summary','结论 →',small?343:1150,small?755:663,small?124:101,46,'link');
      add(s.playing?'pause':'play',s.playing?'暂停':s.minute===end?'回放':'继续',small?68:889,small?755:663,small?92:98,46,'play');
      if(!s.visible.length){
        if(!s.filter&&s.view==='chart')add('end','移到末尾 →',small?349:1150,small?703:606,115,41,'link');
        else add(s.filter?'filter:0':'end',s.filter?'显示全部':'移到末尾',w/2,small?423:419,127,46,'solid');
      }
      if(s.view==='chart'){
        for(const r of s.visible)if(r.status===1){
          const [x,y]=badge(r);
          add('open:'+r.id,'',x+(small?0:r.id===7&&s.metric==='ms'?-44:44),y,small?40:126,small?40:35);
        }
      }else{
        const base=listStart();
        s.visible.slice(base,base+count).forEach((r,i)=>add('open:'+r.id,'',w/2,listY(i),small?391:1120,small?52:49));
        if(base>0)add('paging:-1','‹',small?294:1013,small?565:601,54,42,'arrow');
        if(base+count<s.visible.length)add('paging:1','›',small?390:1175,small?565:601,54,42,'arrow');
      }
      return a;
    }
    if(s.page==='cards'){
      add('prev','‹',small?27:34,small?42:52,44,48,'arrow');
      add('home','返回实验图',small?352:809,small?42:52,121,44,'link');
      for(let i=0;i<3;i++)add('card:'+i,(i+1)+' · '+['诊断','决策','结果'][i],small?79+i*136:965+i*110,
        small?101:52,small?116:94,44,'step',s.card===i);
      for(let i=0;i<3;i++){
        const x=cardX(i),b=cardWidth();
        if(x+b<=0||x>=w)continue;
        if(!small&&i<2)area('card:'+(i<s.card?i:i+1),x+b,370,124,60);
        if(i!==s.card){area('card:'+i,x,125,b,550);continue;}
        add('next',['看决策 →','看结果 →','看耗时 →'][s.card],x+b-(small?76:99),small?699:641,123,46,'link');
        if(i===1)for(let j=0;j<3;j++)
          area('expand:'+j,x+(small?12:26),rowY(j),b-(small?24:52),
            (small?72:65)+(small?185:174)*expanded[j]);
        if(i===2)area('open:7',x+30,small?364:281,b-60,small?160:153);
      }
      return a;
    }
    const next={cover:'查看诊断',findings:'排查缓存',chapter:'打开记录',trials:s.attempt===3?'查看改动':'下一次',fixes:'查看轨迹',summary:'返回实验图'};
    const y=small?752:641;
    if(s.page!=='cover'&&s.page!=='summary')add('prev','← 上一步',small?75:136,y,111,46,'link');
    if(s.page!=='summary')add('home','返回实验图',small?203:940,y,120,46,'text');
    add('next',next[s.page]+' →',small?342:1126,y,small?131:148,48,'solid');
    if(s.page==='findings')observations.forEach((_,i)=>area('finding:'+i,...diagnosis(i)));
    if(s.page==='trials')for(let i=0;i<=s.attempt;i++)area('open:'+attempts[i],small?23:80,trialY(i),small?384:704,small?84:94);
    return a;
  }
  function hit(p){
    if(s.page==='lab'&&!s.selected&&s.view==='chart'){
      let closest=small?22:14,result='';
      for(const r of s.visible){
        const d=Math.hypot(p.x-xTime(r.minute),p.y-yRow(r));
        if(d<closest){closest=d;result='open:'+r.id;}
      }
      if(result)return result;
    }
    for(const a of controls())if(Math.abs(p.x-a.x)<=a.b/2&&Math.abs(p.y-a.y)<=a.d/2)return a.id;
    if(s.selected)return '';
    if(s.page==='cards'&&p.y>125)return 'slide';
    if(s.page!=='lab')return '';
    if(s.view==='list'){
      if(Math.abs(p.y-(small?565:601))<22&&p.x<(small?262:942))return 'scrub';
      return '';
    }
    if(p.x<left-25||p.x>right+26||p.y<top-12||p.y>bottom+(small?31:34))return '';
    return 'scrub';
  }
  function scrub(x){
    const from=s.view==='list'?(small?27:80):left;
    const to=s.view==='list'?(small?239:913):right;
    // At phone scale one pixel spans four minutes. A finger over the last
    // square should include that run even if the pointer rounds to its left.
    if(small&&s.view==='chart'&&x>=xTime(end)-3)seek(end);
    else seek(start+((s.view==='list'?end:axisEnd)-start)*(x-from)/(to-from));
  }
  function down(p){
    if(press)return false;
    const id=hit(p);
    if(!id)return false;
    press={...p,action:id,minute:s.minute,focus:s.focus,slide,dragging:false};
    hot='';s.playing=false;
    if(id==='scrub')scrub(p.x);
    return true;
  }
  function move(p){
    if(p.id!==press?.id)return false;
    const dx=p.x-press.x,distance=Math.hypot(dx,p.y-press.y);
    const onPoint=s.page==='lab'&&!s.selected&&s.view==='chart'&&press.action.startsWith('open:');
    // Fine aiming between adjacent marks keeps the timeline still. Once a
    // scrub starts, crossing another point must not steal the gesture.
    if(small&&onPoint&&!press.dragging&&distance<=40){
      const target=hit(p);
      if(target.startsWith('open:')){
        press.action=target;
        return true;
      }
    }
    if(distance>6)press.dragging=true;
    if(!press.dragging)return false;
    if(press.action==='scrub'||onPoint){
      scrub(p.x);
    }else if(!reduced&&!s.selected&&s.page==='cards'&&press.y>=125){
      slide=clamp(press.slide-dx/(small?414:1030),0,2);
    }
    return true;
  }
  function up(p,cancelled=false){
    if(!press||p.id!==press.id)return false;
    const held=press;
    if(p.x!==undefined&&!cancelled)move(p);
    press=null;
    if(cancelled){
      seek(held.minute);s.focus=held.focus;
      if(s.page==='cards')card(s.card);
    }else if(held.dragging&&s.page==='cards'&&!s.selected&&held.y>=125){
      const dx=(p.x??held.x)-held.x;
      card(s.card+(Math.abs(dx)>(small?42:90)?-Math.sign(dx):0));
    }else if(!held.dragging&&held.action!=='scrub'&&held.action!=='slide'&&p.x!==undefined){
      if(held.action==='pause'||held.action===hit(p))act(held.action);
    }
    return true;
  }
  function hover(p){
    hot=p&&!press?hit(p):'';
    if(surface)surface.style.cursor=hot==='scrub'?'crosshair':hot==='slide'?'grab':hot?'pointer':'default';
    return true;
  }
  function blur(){
    if(press)up(press,true);
    hover(null);s.playing=false;
    return true;
  }
  function key(k,repeat=false,e){
    if(e?.metaKey||e?.ctrlKey||e?.altKey)return false;
    k=k.length===1?k.toLowerCase():k;
    if(repeat&&!k.startsWith('Arrow'))return false;
    const dir={ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1}[k];
    if(press)up(press,true);
    if(s.selected){
      if(k==='Escape'||k==='Enter')act('close');
      else if(dir)moveFocus(dir);
      else if(k==='c')s.compare=s.compare==='previous'?'merged':'previous';
      else return false;
    }else if(s.page!=='lab'){
      if(k==='Escape'||k==='g')act('home');
      else if(s.page==='cards'&&s.card===1&&/^[1-3]$/.test(k))expand(+k-1);
      else if(s.page==='trials'&&/^[1-4]$/.test(k)&&+k<=s.attempt+1)show(attempts[+k-1]);
      else if(s.page==='findings'&&/^[1-3]$/.test(k))act('finding:'+(+k-1));
      else if(k==='Enter'||k===' '||dir)advance(dir||1);
      else return false;
    }else if(k===' '){act(s.playing?'pause':'play');}
    else if(k==='l'||k==='v')act('view:'+(s.view==='list'?'chart':'list'));
    else if(k==='m')act('metric:'+(s.metric==='rate'?'ms':'rate'));
    else if(k==='r')act('report');
    else if(k==='s')act('summary');
    else if(/^[0-5]$/.test(k)||k==='Escape')act('filter:'+(k==='Escape'?0:k));
    else if(k==='PageDown'||k==='PageUp')act('paging:'+(k==='PageDown'?1:-1));
    else if(k==='Enter'){
      const id=s.focus||s.visible[listStart()]?.id;
      if(id)show(id);else act(s.filter?'filter:0':'end');
    }else if(k==='ArrowDown'||k==='ArrowUp'){
      s.playing=false;moveFocus(dir);
    }else if(k==='Home'||k==='End'||dir){
      s.playing=false;s.focus=0;
      if(k==='Home'||k==='End')seek(k==='Home'?start:end);
      else if(dir>0)seek(rows.find(r=>r.minute>s.minute)?.minute??end);
      else seek(rows.filter(r=>r.minute<s.minute).at(-1)?.minute??start);
    }else return false;
    hot='';
    return true;
  }
  let rest=0;
  function tick(dt){
    const moving=s.playing||(!reduced&&(age<3||slideAge<3||rowAge<1.7||metricAge<.18||attemptAge<1||detailAge<.35));
    if(!moving)return false;
    age+=dt;rowAge+=dt;metricAge+=dt;attemptAge+=dt;detailAge+=dt;
    if(s.page==='cards'&&s.card===1)decisionAge+=dt;
    if(s.page==='cards'&&s.card===2)resultAge+=dt;
    if(!(press?.dragging&&s.page==='cards')){
      slideAge+=dt;
      const t=clamp(slideAge*60/28,0,1);
      slide=mix(fromSlide,s.card,reduced?1:t*t*(3-2*t));
    }
    expanded=fromRows.map((n,i)=>mix(n,+(s.expanded===i),progress(rowAge,.34)));
    if(s.playing){
      rest+=dt*(end-start)/6.5;
      seek(s.minute+Math.floor(rest));rest%=1;
    }
    return true;
  }

  let c;
  const txt=(value,x,y,size,color=ink,weight=400,align='left',font=face)=>label(c,value,x,y,size,color,weight,align,font);
  const mid=(value,x,y,size,color=ink,weight=400)=>txt(value,x,y,size,color,weight,'center');
  const endText=(value,x,y,size,color=ink,weight=400)=>txt(value,x,y,size,color,weight,'right');
  const note=(value,x,y,size=13,color=teal)=>txt(value,x,y,size,color,400,'left',mono);
  const line=(x,y,a,b,color=edge,width=1)=>path(c,[x,y,a,b],color,width);
  const active=id=>hot===id||press?.action===id;
  function fade(t,fn,dy=12){
    if(t<=0)return;
    c.save();c.globalAlpha*=t;c.translate(0,(1-t)*dy);fn();c.restore();
  }
  function sheet(x,y,b,d,r=18,lit=false,lift=9){
    c.save();
    c.shadowColor=lit?'#145e4f25':'#353b2a1d';c.shadowBlur=lit?31:17+lift;c.shadowOffsetY=lit?12:lift;
    box(c,x,y,b,d,r,'#fff');c.restore();
    box(c,x+.5,y+.5,b-1,d-1,r,null,lit?'#72bbaf':'#2b36210a');
  }
  function mark(status,x,y,r,border=0){
    const fill=colors[status];
    if(status===1)box(c,x-r,y-r,r*2,r*2,r*.24,fill,border?'#fff':null,border);
    else if(status===4){
      line(x-r,y-r,x+r,y+r,red,r*.36);
      line(x-r,y+r,x+r,y-r,red,r*.36);
    }else if(status===3)oval(c,x,y,r,r,'#fff',fill,r*.4);
    else oval(c,x,y,r,r,fill,border?'#fff':null,border);
  }
  function paintButton(a){
    const {id,title,x,y,b,d,style,selected}=a;
    if(!title)return;
    const on=active(id),held=press?.action===id;
    let color=on?teal:muted,fill=on?mint:null,size=small?15:16,weight=600;
    let width=b-4,height=d-6;
    if(style==='tab'){
      color=selected?teal:on?green:text;fill=selected?'#d8ece8':on?mint:'#ffffffaa';
      height=small?37:33;size=small?15:14;
    }else if(style==='step'){
      const done=Number(id.slice(-1))<s.card;
      color=selected?'#fff':done||on?teal:muted;fill=selected?ink:done||on?mint:'#ffffffae';
      height=small?36:28;size=small?15:13;
    }else if(style==='solid'){
      color='#fff';fill=on?teal:ink;
    }else if(style==='link'||style==='play'){
      color=on?green:teal;fill=on?mint:null;size=15;
      if(s.page==='lab'&&!small&&!on){size=14;weight=400;}
    }else if(style==='arrow'||style==='close'){size=28;weight=400;color=ink;}
    else if(style==='legend'){
      fill=selected&&(small||s.filter)?mint:on?'#fff':null;
      color=selected?teal:on?ink:text;
      const i=+id.split(':')[1];
      if(fill)box(c,x-(b-5)/2,y-(small?17:14),b-5,small?34:28,16,fill);
      if(i){
        mark(i,x-((kind[i].length===2?24:31)),y,5);
        mid(title,x+10,y,small?15:14,color,selected?600:400);
      }else mid(title,x,y,small?15:14,color,selected?600:400);
      return;
    }
    if(fill)box(c,x-width/2,y-height/2,width,height,height/2,fill);
    if(style==='arrow'){
      const direction=title==='‹'?-1:1;
      path(c,[x-4*direction,y-7,x+3*direction,y,x-4*direction,y+7],on?teal:ink,2);
      return;
    }
    if(style==='play'){
      if(s.playing){line(x-26,y-6,x-26,y+6,color,3);line(x-21,y-6,x-21,y+6,color,3);}
      else path(c,[x-27,y-6,x-17,y,x-27,y+6],color,1,color);
    }
    mid(title,x+(style==='play'?10:0),y+(held?1:0),size,color,weight);
  }
  function header(){
    const m=metrics[s.metric];
    note(small?'TRACE   /   12.08 – 09    本地模拟':'TRACE  ·  12.08 → 12.09    /    折线实验室  ·  本地模拟',small?24:80,small?28:51,13);
    txt(small?'每次实验，如何改变性能？':'每次实验，如何改变多轮推理性能？',small?23:79,small?62:93,small?28:36,ink,700);
    txt(small?'8 人并发  ·  每轮 300 秒  ·  P90':'8 人并发  ·  每轮 300 秒  ·  P90  ·  36,864 个输入词元  ·  仅并入版本改变基线',
      small?24:80,small?95:136,small?14:16,text);
    const stats=[['记录时间',time(s.minute)],['实验',s.records.length],['并入',s.merges.length],['当前'+m.name,num(s.current[s.metric])]];
    stats.forEach(([name,n],i)=>{
      const x=small?[23,224,297,405][i]:[914,1014,1087,1200][i],align=small&&!i?'left':'right';
      txt(name,x,small?122:58,small?12:13,muted,500,align);
      txt(n,x,small?146:86,small?20:26,i===3?teal:ink,700,align);
    });
  }
  function chart(){
    const m=metrics[s.metric],cursor=s.minute===end?right:xTime(s.minute),bottomLabel=bottom+20;
    const pointer=press?.dragging?'':press?.action||hot;
    const hoverId=pointer.startsWith('open:')?+pointer.slice(5):0;
    const showPoint=small&&!s.selected&&!press?.dragging&&!s.playing&&(hoverId||s.focus);
    if(!showPoint)txt(m.label+'  /  '+m.unit+(m.better>0?'   ↑ 越高越好':'   ↓ 越低越好'),small?23:61,small?229:174,small?12:13,muted);
    for(let i=0;i<6;i++){
      const y=bottom-i*(bottom-top)/6;
      line(left,y,right,y,i?'#e9e9e4':'#c3c6c0',i?1:1.3);
      endText(i*m.step,left-(small?7:13),y,small?11:13,muted);
    }
    const target=yRow({rate:metrics.rate.target,ms:metrics.ms.target});
    c.setLineDash([5,6]);line(left,target,right,target,'#9b9d99',1.45);c.setLineDash([]);
    const ref='目标 '+m.target;
    if(small){
      const x=right-32;
      box(c,x-32,target-10,67,20,3,paper);
      mid(ref,x,target,12,text,600);
    }else txt(ref,right+12,target,14,text,600);
    for(const [t,name] of [[start,'01:12'],[720,'12:00'],[1440,'12/09']]){
      const x=xTime(t);line(x,bottom,x,bottom+4,'#c7c9c4');
      mid(name,x,bottomLabel,small?12:13,t===1440?text:muted,t===1440?600:400);
    }
    if(s.minute<end){
      line(cursor,top,cursor,bottom,'#bfc4bd',1.1);
      oval(c,cursor,bottom,3,3,green);
    }
    if(!s.filter&&s.minute<rows[1].minute){
      const x=xTime(rows[1].minute);
      line(x,bottom-12,x,bottom,teal,1.3);
      txt(stamp(rows[1].minute)+'  首条实验',x+6,bottom-16,13,teal,500);
    }
    const initial=rows[0];let prev=initial;
    const points=[left,yRow(initial)];
    for(const r of s.merges){
      points.push(xTime(r.minute),yRow(prev),xTime(r.minute),yRow(r));prev=r;
    }
    points.push(cursor,yRow(prev));
    path(c,points,s.filter&&s.filter!==1?'#96c1b9':green,small?2.8:3.5);
    mark(1,left,yRow(initial),small?5:6.5,1.5);
    for(const r of s.visible){
      const x=xTime(r.minute),y=yRow(r);
      if(r.id===(hoverId||s.focus))oval(c,x,y,12,12,colors[r.status]+'19',colors[r.status],1.3);
      if(r.status===1){
        const i=merged.indexOf(r),[bx,by]=badge(r,i);
        line(bx,by,bx,y+Math.sign(by-y)*11,ink,1.3);
        oval(c,bx,by,small?12:13,small?12:13,active('open:'+r.id)?teal:ink);
        mid(i+1,bx,by,13,'#fff',700);
        if(!small){
          if(!i&&s.metric==='ms')endText(r.name,bx-19,by,13,ink,600);
          else txt(r.name,bx+19,by,13,ink,600);
        }
      }
      mark(r.status,x,y,(r.status===5?4.7:6.45)*(small?.78:1),1.6);
    }
    if(!small&&s.minute===end)txt('已并入 '+num(s.current[s.metric]),right+12,yRow(s.current)+17,14,teal,700);
    if(showPoint){
      const r=rows[hoverId||s.focus],tx=xTime(r.minute),ty=yRow(r),held=press&&hoverId;
      const x=18,y=230;
      line(tx,ty,tx,y,teal,1.3);
      box(c,x,y-15,w-2*x,31,8,ink);
      note(tag(r.id),x+27,y,13,'#b2d8d1');
      txt(r.name,x+62,y,14,'#fff',500);
      endText(num(r[s.metric])+' '+m.unit,w-123,y,13,'#b2d8d1',600);
      endText(held?'松手看详情':'点节点看详情',w-29,y,12,'#fff');
      mark(r.status,x+14,y,5.5,1.2);
      if(held){
        // Repeat the exact mark above the finger and lift it over its neighbours.
        oval(c,tx,ty,12,12,paper,colors[r.status],1.5);
        mark(r.status,tx,ty,6);
      }
    }
    if(hoverId&&!small&&!s.selected){
      const r=rows[hoverId],x=clamp(xTime(r.minute)-107,70,w-300),y=s.metric==='rate'?226:476;
      box(c,x,y,237,80,12,ink);
      note(tag(r.id)+'  /  '+time(r.minute),x+14,y+16,12,'#b2d8d1');
      txt(r.name+' · '+kind[r.status],x+14,y+38,15,'#fff',600);
      txt(r.rate+' tokens/s     '+num(r.ms)+' ms',x+14,y+61,14,'#eff0eb');
    }
  }
  function list(){
    const base=listStart(),x=small?21:80,y=small?238:197;
    const cols=small?[22,104,224,287,389]:[83,263,500,819,951,1128];
    const headings=small?['时间','实验','吞吐','毫秒','结果']:['记录时间','实验版本','变更内容','吞吐 · tokens/s','耗时 · ms','结果'];
    const names=small?['time','name','rate','ms','status']:['time','id','name','rate','ms','status'];
    headings.forEach((v,i)=>txt(v,cols[i],y,small?13:14,names[i]===s.metric?teal:muted,600,
      names[i]==='status'?'center':['rate','ms'].includes(names[i])?'right':'left'));
    line(x,y+20,w-x,y+20,'#c5c6c2');
    s.visible.slice(base,base+count).forEach((r,i)=>{
      const yy=listY(i),lit=active('open:'+r.id)||s.focus===r.id;
      if(lit)box(c,x-9,yy-23,w-2*x+18,46,8,mint);
      if(small){
        txt(stamp(r.minute),cols[0],yy-8,14,ink,600);note(r.minute<1440?'12/08':'12/09',cols[0],yy+11,11,muted);
        txt(r.name,cols[1]-19,yy-8,14,ink,600);note(tag(r.id),cols[1]-19,yy+11,12,muted);
      }else{
        txt(time(r.minute),cols[0],yy,15,text);
        note(tag(r.id),cols[1],yy,15,teal);txt(r.name,cols[2],yy,16,ink,600);
      }
      for(const field of ['rate','ms'])endText(num(r[field]),cols[names.indexOf(field)],yy,
        small?15:17,field===s.metric?teal:ink,600);
      mark(r.status,cols.at(-1)-(small?44:36),yy,5.4);
      mid(kind[r.status],cols.at(-1)-(small?8:0),yy,small?14:15,r.status===4?red:r.status===1?teal:text,500);
      line(x,yy+(small?26:25),w-x,yy+(small?26:25));
    });
    const ly=small?565:601,b=small?239:913,a=small?27:80,progress=mix(a,b,(s.minute-start)/(end-start));
    line(a,ly,b,ly,'#d7dad4',3);line(a,ly,progress,ly,teal,3);oval(c,progress,ly,6,6,green,'#fff',1.5);
    const total=Math.ceil(s.visible.length/count);
    mid((total?1+base/count:0)+' / '+total,small?342:1094,ly,small?14:15,text,600);
  }
  function lab(){
    header();
    // A unit switch changes the scale and all readings in the same frame.
    if(s.view==='chart')fade(.55+.45*progress(metricAge,.18),chart,0);else list();
    if(!s.visible.length&&(s.filter||s.view==='list')){
      const y=small?376:372;
      box(c,w/2-145,y-28,290,104,15,paper);
      mid(s.filter?'此时还没有「'+kind[s.filter]+'」记录':'还没有实验记录',w/2,y,17,ink,600);
    }
    const k=s.metric,m=metrics[k],n=s.current[k],b=rows[0][k];
    const hint=s.view==='chart'?'横拖时间轴，点节点看详情':'横拖时间轴，点记录看详情';
    const x=small?24:100,y=small?703:632,size=small?14:20;
    if(!small){
      if(s.view==='list')endText(hint,914,581,13,muted);
      else if(s.minute<end)mid(hint,785,607,13,muted);
    }
    if(s.filter)txt('筛出 '+s.visible.length+' 条「'+kind[s.filter]+'」记录  ·  基线保留全部并入',x,y,size,ink,600);
    else if(s.minute===end){
      let a=x;
      for(const value of [num(b)+' → ',num(n),' '+m.unit+'  ('+pct(n,b)+')   ·   目标 '+m.target]){
        txt(value,a,y,size,value===num(n)?teal:ink,600);a+=c.measureText(value).width;
      }
    }else if(!s.records.length&&s.view==='chart')txt('起点  '+num(b)+' '+m.unit,x,y,size,ink,600);
    else txt('已显示 '+s.records.length+' / '+(rows.length-1)+' 次实验'+(small?'  ·  '+hint:''),x,y,size,ink,600);
  }

  function detail(){
    const r=rows[s.selected],b=s.against,diff=s.difference;
    const x=small?17:184,y=small?74:88,width=w-2*x,height=small?636:548;
    const a=small?41:246,z=w-a;
    box(c,0,0,w,h,0,'#1c241f45');
    fade(.35+.65*progress(detailAge,.2),()=>{
      sheet(x,y,width,height,22);
      mark(r.status,a+7,small?112:129,7);
      note(tag(r.id)+'  /  '+time(r.minute)+'  /  '+kind[r.status],a+26,small?112:129,small?13:14,r.status===4?red:teal);
      txt(r.name,a,small?159:176,small?26:32,ink,700);
      txt(r.reason,a,small?201:217,small?15:18,text);
      const after=small?a:a+c.measureText(r.reason).width+8;
      txt(diff.summary,after,small?230:217,small?15:17,diff.ms>0?red:teal,600);
      const old=tag(b.id)+'  '+b.name,now=tag(r.id)+'  '+r.name;
      if(small){
        txt(old,a,339,13,muted,600);endText(now,z,339,13,ink,600);
      }else{
        endText(old,z,256,14,text);endText(now,z,281,14,ink,600);
      }
      for(const [i,k] of ['rate','ms'].entries()){
        const m=metrics[k],delta=diff[k],good=delta*m.better>=0,col=!delta?muted:good?teal:red;
        const yy=(small?383:331)+i*(small?127:111),barX=small?a:529;
        txt(m.label+(m.better===1?' ↑':' ↓'),a,yy,small?15:16,text,600);
        txt(num(b[k])+'  →  '+num(r[k])+' '+m.unit,a,yy+(small?30:37),small?19:21,ink,700);
        endText((delta>0?'+':'')+delta+'  ('+pct(r[k],b[k])+')',z,yy,small?15:17,col,700);
        const width=z-barX,t=yy+(small?58:25),scale=width/Math.max(r[k],b[k]);
        box(c,barX,t,b[k]*scale,8,4,'#d7d9d4');
        box(c,barX,t+14,r[k]*scale,8,4,good?green:red);
      }
      line(a,small?623:545,z,small?623:545);
    },24);
  }
  function signature(x,y){
    path(c,[x,y+11,x+10,y-5,x+20,y+4,x+33,y-12],green,5.5);
    oval(c,x+33,y-12,4,4,green);
  }
  function cover(){
    const x=small?26:108;
    fade(intro(0),()=>{
      signature(x+4,small?111:172);
      note('TRACE  /  折线实验室  ·  本地模拟',x+60,small?108:168,small?12:14,muted);
    });
    fade(intro(.25),()=>{
      if(small){
        txt('同一套模型，',x,212,43,ink,700);
        txt('不同的请求。',x,273,43,ink,700);
      }else txt('同一套模型，不同的请求。',x,253,64,ink,700);
    });
    fade(intro(.56),()=>{
      const lines=small?['从一次问答到多轮编程，输入越来越长。','缓存命中后，请求却没能更快。','我们改了三处，逐次记录速度和代价。']:
        ['从一次问答到多轮编程，输入越来越长。缓存命中后，请求却没能更快。','我们在同一套推理引擎上改了三处，逐次记录速度和代价。'];
      lines.forEach((value,i)=>txt(value,x,(small?348:325)+i*(small?31:35),small?17:25,text));
    });
    fade(intro(1.02),()=>{
      let xx=x;
      for(const [i,title] of ['FP8','单卡','131K 上下文','多轮编程'].entries()){
        const b=[58,64,117,91][i],y=small?489:421;
        box(c,xx,y-16,b,32,16,'#ffffffcd',edge);mid(title,xx+b/2,y,14,text);xx+=b+8;
      }
      txt('12 月 8 日 — 12 月 9 日',small?x:xx+12,small?546:421,14,muted);
    });
    fade(intro(1.48),()=>txt('8 人并发  ·  每轮 300 秒  ·  P90',x,small?585:501,17,muted));
  }
  function findings(){
    const x=small?24:80;
    note('01   /   负载变化    ·    12.08    ·    本地模拟',x,small?48:83,13);
    txt('多轮请求，把时间花在哪？',x,small?92:128,small?28:39,ink,700);
    observations.forEach(([n,l1,l2],i)=>fade(intro(.18+i*.32,.35),()=>{
      const [x,y,b,d]=diagnosis(i),on=active('finding:'+i);
      sheet(x,y-(on?3:0),b,d,small?16:18,on);
      txt(n,x+(small?17:26),y+(small?66:78),small?42:70,'#8e600e',700);
      txt(l1,x+(small?126:26),y+(small?54:152),small?15:19,ink);
      txt(l2,x+(small?126:26),y+(small?79:179),small?15:19,ink);
      endText('↗',x+b-20,y+24,18,on?teal:'#adafa8');
      if(on&&!small)endText(observations[i][3],x+b-45,y+25,14,teal);
    },19));
    fade(intro(.98,.25),()=>txt('点一项，查看这组实验的记录。',x,small?649:520,small?15:17,text));
  }
  function chapter(){
    const x=small?23:171;
    fade(intro(0),()=>{
      note('01   /   前缀复用   ·   12.08   ·   本地模拟',x,small?241:275,14);
      const lines=small?['一旦命中缓存，','草稿预测就停了。']:['一旦命中缓存，草稿预测就停了。','问题出在哪个条件？'];
      lines.forEach((t,i)=>txt(t,x,(small?301:323)+i*54,small?36:43,ink,700));
    });
  }
  function profile(x){
    const y=small?302:245,b=small?350:832;
    note('SOURCE  +  PROFILE   ·   DEC 08',x,small?189:162,12,muted);
    txt('草稿预测为什么停了？',x,small?239:204,small?25:32,ink,700);
    fade(intro(.32),()=>{
      box(c,x,y,b,small?129:94,15,'#1b1e1f');
      note('engine / prefix.js   ·   L77',x+20,y+27,13,'#9b9f9e');
      note('canDraft = ',x+20,y+62,small?15:19,'#fff');
      note('!prefixHit',x+(small?119:146),y+62,small?15:19,'#f3c477');
      note(' || draft.has(id)',x+(small?20:260),y+(small?93:62),small?15:19,'#fff');
    });
    for(const [i,t] of ['命中前缀的请求，没有进入草稿预测。','但草稿依赖的状态，已经存在缓存里。'].entries()){
      fade(intro(.92+i*.49),()=>{
        const yy=(small?474:369)+i*43;
        oval(c,x+4,yy,4,4,gold);
        txt(t,x+20,yy,small?16:19,ink);
      });
    }
  }
  function decision(x){
    txt('先看证据，再确定改法',x,small?194:172,small?23:24,ink,700);
    txt('按时间倒序  ·  点开一条检查推断',x,small?230:203,15,text);
    decisions.forEach(([name,at,...lines],i)=>{
      const xx=x-(small?8:11),yy=rowY(i),b=small?366:854,open=expanded[i],on=active('expand:'+i);
      const reveal=progress(decisionAge-.44-i*.13,.23);
      const dim=s.expanded>=0&&i!==s.expanded&&!on;
      fade(reveal*(dim?.65:1),()=>{
        if(open>.01||on)box(c,xx,yy,b,(small?69:62)+open*(small?185:174),13,open>.01?mint:'#f5f7f5',open>.01?'#68b5a8':null);
        const cy=yy+(small?34:35),cx=xx+27;
        box(c,cx-15,cy-15,30,30,9,i===2?'#f4f4f0':'#f1f0fc');
        const col=i===2?muted:'#745bc0';
        if(i===2)[3,8,5].forEach((n,j)=>line(cx-5+j*5,cy+4,cx-5+j*5,cy-n+3,col,2));
        else{oval(c,cx-2,cy-2,4,4,null,col,1.8);line(cx+1,cy+1,cx+5,cy+5,col,1.8);}
        mid(open>.5?'⌄':'›',xx+58,cy,17,muted);
        txt(name,xx+77,yy+24,small?16:17,dim?muted:ink,600);
        txt('12/08, '+at,xx+77,yy+48,13,muted);
        if(open<.01)return;
        c.save();c.beginPath();c.rect(xx,yy+55,b,(small?185:174)*open);c.clip();
        lines.forEach((t,j)=>{
          const a=s.expanded===i?progress(rowAge-.08-j*.31,.18):open;
          fade(a,()=>{
            const ly=yy+(small?97:87)+j*(small?50:37);
            note(['观察','推断','选择'][j],xx+(small?15:65),ly,small?12:13,j===2?teal:muted);
            txt(t,xx+(small?57:195),ly,(small?15:18)+(j===2?1:0),j===2?ink:'#333c3b',j===2?700:400);
          });
        });
        c.restore();
      });
    });
  }
  function result(x){
    const a=rows[0].rate,b=rows[7].rate;
    const lines=[['已并入','T07 保留草稿状态，复测通过。'],
      ['复查','T04 在空批次时漏掉了输出。'],['修复','补齐边界测试，空批次也能正确返回。']];
    lines.forEach(([badge,copy],i)=>{
      const y=(small?210:170)+i*(small?52:42),b=small?65:76;
      fade(i ? progress(resultAge-.31-(i-1)*.21,.17) : 1,()=>{
        box(c,x,y-14,b,28,14,i===1?rose:mint);
        mid(badge,x+b/2,y,14,i===1?red:teal,600);
        txt(copy,x+b+(small?9:14),y,small?15:19,ink,i?400:600);
      },6);
    });
    const y=small?390:304,span=Math.min(small?312:582,w-x-14);
    txt('每人吞吐量  ·  8 人并发  ·  P90',x,y,small?15:16,text);
    // Reveal the baseline first. The number, percentage and green bar share
    // the same rounded reading, including during an interrupted transition.
    const t=reduced?1:clamp((resultAge-.67)/.5,0,1);
    const rate=Math.round(mix(a,b,t*t*(3-2*t)));
    const shift=progress(resultAge-.55,.16),xRate=x+shift*(small?75:78);
    if(rate>a)txt(a+'  →',x,y+55,small?20:22,muted);
    txt(rate,xRate,y+52,small?39:44,ink,700);
    txt('tokens/s',xRate+(small?83:91),y+58,16,text);
    if(rate>a){
      box(c,x+(small?246:258),y+44,59,27,14,mint);
      mid(pct(rate,a),x+(small?275:288),y+58,14,teal,700);
    }
    if(span>64){
      box(c,x,y+91,span*a/b,8,4,'#d8d9d2');
      if(rate>a)box(c,x,y+104,span*rate/b,8,4,green);
    }
    if(active('open:7'))txt('对照 T07 ↗',x,y+143,15,teal,600);
  }
  function cards(){
    txt('1',small?54:60,small?41:52,20,teal,700);
    txt('命中前缀后的草稿预测',small?76:82,small?41:52,small?17:20,ink,700);
    if(!small){
      txt('12/08  ·  本地模拟',310,52,14,muted);
      for(const a of [1020,1130])mid('→',a,52,13,muted);
    }
    const width=cardWidth(),y=small?143:125,bottom=small?738:676;
    for(let i=0;i<3;i++){
      const left=cardX(i),x=left+(small?20:37),right=left+width;
      if(right<0||left>w)continue;
      sheet(left,y,width,bottom-y,small?19:22);
      c.save();c.beginPath();c.rect(left,y,width,bottom-y);c.clip();
      [profile,decision,result][i](x);
      if(i!==1)note(small?'TRACE  /  12.08  ·  模拟':'ledger   /   12.08    ·    prefix.js   /   '+(i===0?'L77  —  L113':'T04  →  T07    ·    checks passed'),x,small?700:647,small?12:11,muted);
      c.restore();
      if(i<2&&!small){
        line(right+18,400,right+104,400,green,4.7);
        path(c,[right+87,386,right+104,400,right+87,414],green,4.7);
      }
    }
  }

  function trials(fixes=false){
    const x=small?23:80;
    note('02   /   长输入逐次复测    ·    本地模拟',x,small?34:55,13);
    txt('长输入能缩短多少时间？',x,small?74:99,small?29:36,ink,700);
    txt('36,864 个输入词元  ·  初始 1,439 ms  ·  目标 215 ms',x,small?115:144,small?14:17,text);
    if(fixes){
      txt('最终保留的四处改动',x,small?172:235,small?18:21,ink,700);
      txt('1,439 → 989 ms',small?257:307,small?172:235,small?15:16,text);
      changes.forEach(([name,desc],i)=>fade(intro(.11+i*.29,.29),()=>{
        const a=small?23:80+(i%2)*568,b=small?384:552,y=small?212+i*119:269+Math.floor(i/2)*138,d=small?108:121;
        sheet(a,y,b,d,15,false,16);
        box(c,a,y,b,31,15,green);
        box(c,a,y+5,b,d-5,14,'#fff');
        note('CHANGE  ·  0'+(i+1),a+19,y+24,11);
        txt(name,a+19,y+(small?51:60),20,ink,700);
        txt(desc,a+19,y+(small?82:94),small?14:16,text);
      }));
      return;
    }
    const a=small?24:860,b=small?382:346,y=small?154:211,v=Math.round(shownMs());
    txt('已并入版本  ·  长输入耗时',a,y,15,text);
    txt(num(v),a,y+(small?43:57),small?49:58,ink,700);
    txt('ms',a+(v>=1000?(small?131:154):(small?87:104)),y+(small?53:68),19,text);
    if(v<rows[0].ms)endText('比初始少 '+(rows[0].ms-v)+' ms',a+b,y+(small?49:62),small?16:18,teal,600);
    const yy=y+(small?82:112),t=a+b*metrics.ms.target/rows[0].ms;
    box(c,a,yy,b,26,7,'#efefe9');box(c,a,yy,b*v/rows[0].ms,26,7,green);
    line(t,yy-6,t,yy+32,ink,2.4);
    txt('目标 215 ms    ·    当前耗时的 '+Math.round(metrics.ms.target/v*100)+'%',a,yy+47,14,text);
    for(let i=0;i<=s.attempt;i++){
      const r=rows[attempts[i]],yy=trialY(i),col=r.status===4?red:r.status===1?teal:text;
      const title=['无显著变化，仍在测量误差内。','退回，首字耗时增加 11.3%。','捕获失败，回退到逐块执行。','复测通过并入，1,439 → 989 ms。'][i];
      fade(i===s.attempt?progress(attemptAge,.32):1,()=>{
        if(i)line(x,yy,w-(small?23:496),yy);
        if(active('open:'+r.id))box(c,x-7,yy+2,small?398:707,small?81:90,9,'#ffffffaa');
        const cx=x+10,cy=yy+(small?23:26);
        if(i===2){
          path(c,[cx-9,cy+8,cx,cy-10,cx+9,cy+8,cx-9,cy+8],red,1.5);
          mid('!',cx,cy+1,12,red,600);
        }else mark(r.status,cx,cy,i===0?8:8.7);
        const xx=x+(small?35:41);
        note(time(r.minute)+'   /   '+tag(r.id),xx,yy+(small?17:21),12,muted);
        txt(r.name,xx,yy+(small?39:45),17,ink,600);
        txt(title,xx,yy+(small?63:71),small?15:16,col);
      });
    }
  }
  function summary(){
    const x=small?25:107;
    fade(intro(0),()=>{
      signature(x+4,small?98:194);
      txt('折线实验室',x+55,small?95:190,small?25:28,ink,700);
      txt('本地模拟报告',x+(small?207:220),small?95:190,16,muted);
    });
    const final=merged.at(-1),first=rows[0];
    const numbers=[[merged.length,'次并入，逐级更新基线'],[pct(final.rate,first.rate),'每人吞吐量  ·  8 人并发'],[pct(final.ms,first.ms),'长输入耗时  ·  36,864 词元']];
    numbers.forEach(([n,t],i)=>fade(intro(.12+i*.22,.35),()=>{
      const a=small?x:x+i*364,yy=small?196+132*i:297;
      txt(n,a,yy,small?48:53,ink,700);
      txt(t,a,yy+48,small?16:17,text);
    }));
    fade(intro(.14,.28),()=>{
      const conditions='8 人并发  ·  每轮 300 秒  ·  P90',sample='131K 上下文  ·  '+(rows.length-1)+' 次本地模拟实验';
      if(small){
        txt(conditions,x,584,15,text);
        txt(sample,x,612,15,text);
      }else txt(conditions+'  ·  '+sample,x,442,16,text);
    });
  }
  function draw(ctx){
    c=ctx;c.save();c.fillStyle=paper;c.fillRect(0,0,w,h);
    const pages={lab,cover,findings,chapter,cards,trials,fixes:()=>trials(true),summary};
    const t=previous&&!s.selected?clamp(age/.25,0,1):1;
    const drift=previous&&[previous.page,s.page].every(p=>p==='trials'||p==='fixes')?0:12;
    if(t<1){
      paintAge=previous.age;
      fade(1-t, pages[previous.page],-drift);
    }
    paintAge=age;
    fade(t,()=>{
      pages[s.page]();
      if(s.selected)detail();
      for(const a of controls())paintButton(a);
    },drift);
    c.restore();
  }
  function describe(){
    if(s.selected){
      const r=rows[s.selected],b=s.against;
      return tag(r.id)+' '+r.name+'，'+kind[r.status]+'。'+r.reason+s.difference.summary+' 吞吐 '+b.rate+' → '+r.rate+'，耗时 '+b.ms+' → '+r.ms+' ms。';
    }
    if(s.page==='lab')return '本地模拟 · '+time(s.minute)+'，'+s.records.length+' 次实验，'+s.merges.length+' 次并入。'+
      metrics[s.metric].name+' '+s.current[s.metric]+' '+metrics[s.metric].unit+'。'+(s.view==='chart'?'图表':'列表')+' · '+kind[s.filter]+' '+s.visible.length+' 条'+(s.focus?'，选中 '+tag(s.focus):'')+'。';
    if(s.page==='cards')return ['诊断 · 命中前缀后停用草稿','决策 · '+(s.expanded<0?'三条记录':decisions[s.expanded].join(' ')),'结果 · T07 已并入，吞吐 115 → 138，提升 20%'][s.card];
    if(s.page==='trials')return '长输入第 '+(s.attempt+1)+' 次复测，'+rows[attempts[s.attempt]].name+'。已并入版本耗时 '+(s.attempt===3?989:1439)+' ms。';
    return {cover:'折线实验室 · 本地模拟报告',findings:'负载变化 · 长输入、调度与缓存命中',chapter:'命中前缀后，草稿预测就停了。',fixes:'四处改动将长输入耗时降到 989 ms',summary:'三次并入，吞吐提升 34%，长输入耗时减少 31%。'}[s.page];
  }
  // All stops are real presses. The time sweep is a single uninterrupted scrub.
  const steps={
      0:'report',253:'next',601:'finding:2',697:'next',953:'card:1',1093:'expand:0',1314:'card:2',
      1577:'next',1716:'next',1803:'next',1916:'next',2016:'next',2290:'next',2907:'summary',
      3150:'next',3192:'filter:4',3240:'view:list',3300:'open:9',3350:'compare:previous',3380:'adjacent:1',3460:'close',
      3504:'metric:ms',3550:'view:chart',3600:'filter:0',3660:'metric:rate'
  };
  function replay(frame){
    if(steps[frame]){
      const target=controls().find(a=>a.id===steps[frame]);
      if(target){
        const p={id:1,x:target.x,y:target.y};down(p);up(p);
      }
    }
    if(frame===2290)key('Home');
    if(frame>=2322&&frame<=2712){
      const p={id:1,x:mix(left,right,(frame-2322)/390),y:bottom-36};
      if(frame===2322)down(p);
      else move(p);
      if(frame===2712)up(p);
    }
    return frame>=3720;
  }
  resize(1280);
  return {get w(){return w;},get h(){return h;},state:s,resize,draw,describe,down,move,up,hover,blur,key,tick,replay,
    attach(canvas){surface=canvas;return ()=>{surface.style.cursor='';surface=null;};}};
}
