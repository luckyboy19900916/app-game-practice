// 固定镜位。石面在世界坐标下起伏，倒影从当下受光的立面取样。
function prism(store,reduced=false){
  const W=480,H=427,scale=2,X=W*scale,Y=H*scale;
  const {sin,cos,abs,min,max,exp,pow,floor,sqrt,round}=Math;
  const sat=u=>min(1,max(0,u)), smooth=u=>sat(u)**2*(3-2*sat(u));
  const wrap=u=>u-10*floor(u/10);
  // 主光、天光、海雾三色。后续参数为日轮、窗灯、霓虹、雾、湿度和路面镜面反射。
  const weather=[
    ['潮汐初照','Morning Tide','ffce8b 9cbed4 bcc4c5','7e97b0 ffe6cc f9dfc5',275,109,1,.28,0,24,64,1],
    ['晴空午后','High Summer','ffedba 9ecefc c9e8ff','1462a0 81bfea d8ecf1',410,-110,0,.06,0,16,56,0],
    ['晚霞入港','Afterglow','ff7642 b88cb9 f69682','6d467d f9978b ffaf6b',257,161,1,.62,.18,29,76,1],
    ['蓝调暮色','Violet Hour','ffa878 818ff1 808aca','242563 8653a3 f47780',257,209,0,.87,.8,41,73,0],
    ['雨夜霓光','Rainlight','61edff 3179bd 225e97','020e22 032249 003660',260,225,0,.82,1,55,98,0],
    ['冬雪无声','Snowfall','fff4db d6e1ef c4cdd5','a1aabc c9cfd9 e1e4eb',270,6,0,.46,0,51,29,0],
    ['金风过境','Amber Wind','ffe392 ffc885 f6bb69','32638d 88bad3 ffdfa3',471,-50,0,.1,0,33,48,0],
    ['潮生雾起','Sea Veil','d6fff5 c1dcd6 b8d2ce','72938f b8cdcb d3e1da',300,76,0,.38,.08,93,69,0],
    ['老街灯火','Lamplight','ffb653 508673 839070','07161a 253531 7a602f',290,196,0,1,.61,39,65,0],
    ['月照石阶','Silver Tide','b8d7ff 5277c6 43659d','091224 2b4872 5378b0',276,54,.88,.34,.08,26,82,.89]
  ].map(([name,en,lights,sky,x,y,sun,inside,neon,fog,wet,spec],i)=>{
    const rgb=hex=>[0,2,4].map(n=>parseInt(hex.slice(n,n+2),16));
    const [main,ambient,haze,top,mid,low]=(lights+' '+sky).split(' ').map(rgb);
    return {name,en,x,y,sun,inside,neon,fog,wet,spec,main,ambient,haze,top,mid,low,
      night:+[3,4,8,9].includes(i),rain:+(i===4),snow:+(i===5),moon:+(i===9)};
  });
  const hue=(a,b,t)=>a.map((v,i)=>round(mix(v,b[i],t)));
  const hex=a=>'#'+a.map(n=>n.toString(16).padStart(2,'0')).join('');
  const rgba=(a,v)=>'rgba('+a+','+sat(v)+')';
  const faceNames=['照向石阶','照向海面','照向店铺'],directions=[0,1,-1];
  const bulbs=[[15,197,17],[43,199,16],[123,207,14],[79,191,28],[169,207,22],[190,208,19],[200,208,15],[223,207,11],[235,206,8]];
  const s={time:0,auto:false,edits:weather.map(()=>({})),look:0,flag:false,raised:0,signal:0,note:'',cue:'',ripples:[]};
  const fogCue='降雾至 65%',shipCue='点船回信',lampCue='橙旗升起，点岸灯转向';
  let drag,slide,clock=0,face=0,hint=0,hintSpan=0,sequence=0,cache,introduced=false;
  const value=(i,k)=>s.edits[i][k]??weather[i][k];
  // 点选立即选中目标幕，光照从屏幕上的当前配比过渡。只有拖动和巡游沿色谱取相邻两幕。
  function blend(){
    if(slide){
      const t=smooth(slide.u);
      return slide.from.map((weight,i)=>mix(weight,+(i===s.time),t));
    }
    const a=floor(s.time),t=s.time-a,w=weather.map(()=>0);
    w[a]=1-t;w[wrap(a+1)]=t;
    return w;
  }
  function lighting(){
    const weights=blend();
    const l={weights,id:wrap(round(s.time))};
    const avg=fn=>weights.reduce((sum,w,i)=>sum+(w?fn(weather[i],i)*w:0),0);
    for(const k of ['main','ambient','haze','top','mid','low']){
      l[k]=[0,1,2].map(j=>round(avg(p=>p[k][j])));
    }
    for(const k of ['sun','inside','neon','spec','rain','snow','moon','night','x','y'])l[k]=avg(p=>p[k]);
    // 月升时从树冠右侧移到枝叶的缺口。与路面的入射角共用同一个方位。
    if(l.moon){
      const share=l.moon*weather[9].sun/l.sun;
      const arc=1-l.moon-l.weights[0]-l.weights[2];
      l.x=mix(l.x,weather[9].x+147*arc,share);
      l.y=mix(l.y,weather[9].y+22*arc,share);
    }
    for(const k of ['fog','wet'])l[k]=avg((p,i)=>value(i,k));
    return l;
  }
  function note(text,seconds=3,cue=''){s.note=text;s.cue=cue;hint=hintSpan=seconds;}
  function stop(keepGuide=false){
    s.auto=false;slide=null;
    if(!keepGuide)note('');
  }
  function aim(i){
    const from=blend();
    stop(i===4&&round(s.time)===4&&s.cue===shipCue&&!s.note);
    s.time=wrap(i);
    if(!reduced&&from[s.time]<.999)slide={from,u:0};
  }
  function autoplay(){
    if(s.auto){aim(round(s.time));return;}
    stop();
    sequence=round(s.time)*1.2;
    s.auto=true;
  }
  function turn(){
    s.look=(s.look+1)%3;
    if(reduced)face=directions[s.look];
    note('岸灯已转向'+faceNames[s.look].slice(2));
  }
  function reply(){
    const l=lighting();
    if(s.flag){s.flag=false;note('橙旗收起，可再回信');return;}
    if(l.fog>65){note('雾太浓，调到 65 以下',3,fogCue);return;}
    if(l.night<.5){note('天还亮，试试第 4 幕',3,'入夜后回信');return;}
    s.flag=true;
    note(s.look?'收到回信，橙旗升起':lampCue);
  }
  const trackX=i=>28+i*424/9;
  const railX=k=>k==='fog'?24:255;
  function edit(k,v){s.edits[wrap(round(s.time))][k]=round(100*sat(v));}
  function scrub(p){
    if(drag.k==='time')s.time=clamp((p.x-28)*9/424,0,9);
    else edit(drag.k,(p.x-railX(drag.k))/201);
  }
  function target(p){
    if(p.y>584)return 'time';
    if(p.y>525)return p.x<240?'fog':'wet';
    if(p.x>381&&p.y<53)return 'auto';
    if(p.y>=H)return '';
    if(abs(p.x-277)<26&&abs(p.y-216)<31)return 'ship';
    if(abs(p.x-315)<28&&abs(p.y-162)<32||abs(p.x-335)<17&&p.y>=191&&p.y<269)return 'lamp';
    return 'water';
  }
  function down(p){
    if(drag)return;
    const k=target(p);
    if(!k)return;
    const id=wrap(round(s.time));
    drag={k,x:p.x,y:p.y,id:p.id,from:s.time,auto:s.auto,slide,slot:id,was:s.edits[id][k]};
    if(k==='auto')return;
    if(k==='time')aim(round(clamp((p.x-28)*9/424,0,9)));
    else{
      stop();s.time=id;
      if(k==='fog'||k==='wet')scrub(p);
    }
  }
  function move(p){
    if(!drag||drag.id!==p.id)return;
    if(drag.k==='time'){
      if(abs(p.x-drag.x)>3||drag.tracking){
        drag.tracking=true;slide=null;scrub(p);
      }
    }else if(drag.k==='fog'||drag.k==='wet')scrub(p);
    else drag.away=Math.hypot(p.x-drag.x,p.y-drag.y)>18;
  }
  function up(p,cancel=false){
    if(!drag||drag.id!==p.id)return;
    if(!cancel&&p.x!=null)move(p);
    const {k,x,y,away,slot,from,was,auto,slide:before,tracking}=drag;
    drag=null;
    if(cancel||away){
      if(k==='fog'||k==='wet')s.edits[slot][k]=was;
      s.time=from;s.auto=auto;slide=before;
      note('操作取消，保留原光景',1.8);
      return;
    }
    if(k==='time'&&tracking)aim(round(s.time));
    if(k==='auto')autoplay();
    if(k==='lamp')turn();
    if(k==='ship')reply();
    if(k==='water'){
      if(y>258){
        s.ripples.push({x,y,t:0});
        if(s.ripples.length>5)s.ripples.shift();
        s.signal=0;
        const l=lighting();
        note('这是倒影，看岸链外',2.4,s.flag?'点船收旗':l.fog>65?fogCue:l.night>.5?shipCue:'入夜后回信');
      }else note('点岸灯转向，点远帆回信');
    }
  }
  function blur(){if(drag)up({id:drag.id},true);}
  function key(k,repeat=false){
    if(k==='Escape'){if(drag)blur();else aim(round(s.time));return true;}
    if(drag)return false;
    if(k===' '){if(!repeat)autoplay();return true;}
    if(k==='ArrowRight'||k==='ArrowLeft'){
      aim(round(s.time)+(k==='ArrowRight'?1:-1));return true;
    }
    if(/^[0-9]$/.test(k)){aim(wrap(Number(k)-1));return true;}
    if(k==='ArrowUp'||k==='ArrowDown'||k==='['||k===']'){
      const id=wrap(round(s.time)),p=k.length===1?'wet':'fog';
      stop();s.time=id;edit(p,value(id,p)/100+(['ArrowUp',']'].includes(k)?.05:-.05));
      return true;
    }
    if(k==='Enter'||k==='l'||k==='L'){
      if(!repeat){stop();s.time=wrap(round(s.time));if(k==='Enter')reply();else turn();}
      return true;
    }
    if(k==='r'||k==='R'){
      stop();s.time=0;s.edits=weather.map(()=>({}));s.flag=false;s.look=0;s.ripples=[];s.raised=face=0;
      introduced=false;s.signal=0;note('回到初照');return true;
    }
    return false;
  }
  function tick(dt){
    if(!reduced)clock+=dt;
    if(hint>0&&(hint-=dt)<=0)note('');
    if(slide&&(slide.u+=dt/.47)>=1)slide=null;
    if(s.auto){
      sequence+=dt;
      const i=floor(sequence/1.2);
      s.time=wrap(i+(reduced?0:smooth((sequence-i*1.2-.66)/.54)));
    }
    const id=wrap(round(s.time));
    const ready=!s.flag&&weather[id].night&&value(id,'fog')<=65;
    s.signal=ready?(s.signal+dt)%2.42:0;
    // 首次可回信时指向桅灯。此后只在误点倒影时重画引线。
    if(!introduced&&ready&&!s.note&&(!slide||slide.u>=.16)&&(!drag?.tracking||weather[id].rain)){
      s.signal=0;note('',weather[id].rain?1.16:.91,shipCue);introduced=true;
    }
    if(!ready&&s.cue===shipCue)note('');
    face=mix(face,directions[s.look],1-exp(-dt*7));
    s.raised=reduced?+s.flag:clamp(s.raised+(s.flag?dt:-dt)*1.6,0,1);
    for(const r of s.ripples)r.t+=dt;
    while(s.ripples[0]?.t>.96)s.ripples.shift();
    return true;
  }
  function describe(){
    const l=lighting();
    return [weather[l.id].name,'第'+(l.id+1)+'幕','雾量'+round(l.fog),'湿度'+round(l.wet),'岸灯'+faceNames[s.look],
      s.flag?'橙旗已升':'尚未回信',s.auto?'巡游中':'手动',s.note].filter(Boolean).join('，');
  }

  function generator(seed){
    let n=seed;
    return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
  }
  function noiseField(){
    const rng=generator(78679),v=Float32Array.from({length:65536},rng);
    return (x,y)=>{
      const a=floor(x),b=floor(y),p=a&255,q=(a+1)&255,r=(b&255)<<8,d=((b+1)&255)<<8;
      return mix(mix(v[p+r],v[q+r],x-a),mix(v[p+d],v[q+d],x-a),y-b);
    };
  }
  let noise;
  function line(c,col,w,...pts){path(c,pts,col,w);}
  function poly(c,col,...pts){path(c,pts,null,1,col);}
  function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h);}
  function grad(c,x,y,xx,yy,...stops){
    const g=c.createLinearGradient(x,y,xx,yy);
    stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v));
    return g;
  }
  function halo(c,x,y,r,color,intensity,aspect=1){
    if(intensity<=.002)return;
    const g=c.createRadialGradient(0,0,0,0,0,r);
    for(const [u,a] of [[0,1],[.14,.65],[.42,.24],[.72,.065],[1,0]])g.addColorStop(u,rgba(color,intensity*a));
    c.save();c.translate(x,y);c.scale(1,aspect);
    rect(c,-r,-r,r*2,r*2,g);c.restore();
  }
  function curve(c,col,w,x,y,cx,cy,xx,yy){
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(cx,cy,xx,yy);
    c.strokeStyle=col;c.lineWidth=w;c.stroke();
  }
  function paper(parent,w=X,h=Y){
    let board;
    if(typeof OffscreenCanvas!=='undefined')board=new OffscreenCanvas(w,h);
    else if(typeof document==='undefined')board=new parent.canvas.constructor(w,h);
    else {board=document.createElement('canvas');board.width=w;board.height=h;}
    const c=board.getContext('2d');
    c.scale(scale,scale);c.lineJoin=c.lineCap='round';
    return c;
  }

  // 海图铺。把材料本色、透光的玻璃和积雪分开画，同一套窗框在每一幕都遮住柜里的灯。
  function chartHouse(c,lit,snow,spill){
    const rng=generator(607),
      brass='#c69855',ink='#30282a',iron='#25282a',cedar='#784c30',shadow='#121e23',
      jade='#215452',verditer='#377870',gilt='#ebc779',wood='#462d24',wall='#d9b786',snowCap='#edf4f7';
    const Y=(x,y)=>234+(y-234)*(1-x*.00235);
    function band(y,h,col,a=-8,b=155){
      poly(c,col,a,Y(a,y),b,Y(b,y),b,Y(b,y+h),a,Y(a,y+h));
    }
    function edge(y,col,w,a=-7,b=155){
      line(c,col,w,a,Y(a,y),b,Y(b,y));
    }
    function luminous(x,y,w,h,col){
      rect(c,x,y,w,h,col);
      rect(lit,x,y,w,h,col);
    }
    function lantern(x,y,k){
      for(const brush of [c,lit,snow]){
        brush.save();brush.translate(x,y);brush.scale(k,k);
      }
      line(c,iron,1,0,-12,0,-6);
      oval(c,0,0,7.6,9.3,grad(c,-7,0,7,0,'#742018','#f74422','#ff7632','#a42a16'));
      oval(lit,0,0,7.2,9.1,grad(lit,-7,0,7,0,'#e66c25','#ffe3a3','#fe8f3a'));
      for(let j=-4;j<=4;j++){
        const w=sqrt(1-(j/5)**2)*7.5;
        line(c,'#5e251d',.56,-w,j*1.82,w,j*1.82);
        line(lit,'#bd5828',.45,-w,j*1.82,w,j*1.82);
      }
      for(const a of [-1,1]){
        rect(c,-4,9*a-1,8,2,ink);rect(c,-3,9*a,6,.6,gilt);
      }
      line(c,'#a52716',1.8,0,10,0,15);
      for(const brush of [c,lit,snow])brush.restore();
    }

    // 顺着堤岸退远的屋檐、雨棚和住家。
    for(const [i,x,y,b,a] of [[0,210,171,234,258],[1,177,128,222,264],[2,143,91,200,270]]){
      const w=b-x;
      poly(c,['#b1aa8d','#ae8563','#b37552'][i],x,y,b,y+w*.65,b,a,x,a+6);
      for(let j=0;j<4;j++){
        const xx=x+w*(j+.16)/4,yy=y+w*.65*(j+.16)/4+6;
        rect(c,xx,yy,w/5,max(8,184-yy),shadow);
        rect(c,xx+1,yy+1,w/5-2,max(5,180-yy),'#43544a');
        for(let l=yy+1;l<180;l+=2)rect(c,xx,l,w/5,.7,'#162d2c');
        rect(c,xx,203,w/4-1,a-204,j%2?'#373e36':'#241c1c');
        rect(c,xx,205,1,a-205,cedar);
        for(let n=0;n<3;n++)luminous(xx+1+n*w/14,209,w/15,27,'#856147');
        rect(c,xx,221,w/5,1.3,wood);rect(lit,xx,221,w/5,1.3,'#150d08');
      }
      poly(c,'#34302b',x-3,y-9,b+5,y+w*.65-5,b+5,y+w*.65,x-3,y+1);
      line(c,'#664c3d',1.2,x,y-10,b+4,y+w*.65-6);
      line(snow,snowCap,2,x,y-10,b+4,y+w*.65-6);
      poly(c,wood,x,181,b+3,192,b+3,199,x,195);
      for(let xx=x;xx<b;xx+=3){
        const f=(xx-x)/w;
        line(c,'#59332a',3,xx,191+f*7,xx+1,198+f*4);
        line(c,'#c38f5b',.8,xx,191+f*7,xx,198+f*4);
      }
      line(snow,snowCap,2.4,x,189,b+3,197);
      lantern(b+1,206+i*.9,.4+i*.12);
    }
    // 小巷口的灯箱。
    for(const brush of [c,lit]){
      brush.save();brush.transform(1,-.05,0,1,199,138);
      rect(brush,-8,0,16,52,brush===c?'#922927':'#f2326d');
      box(brush,-7,1,14,50,0,null,brush===c?'#d1a16d':'#ffb1b1',.8);
      [...'潮汐书屋'].forEach((ch,i)=>label(brush,ch,0,9+i*11,10,brush===c?'#f3d9b4':'#ffdfbf',660,'center',printFont));
      brush.restore();
    }
    // 主铺墙面及瓦当。
    band(-10,308,grad(c,30,38,86,149,'#917051',wall,'#bc926a'));
    for(let i=0;i<1400;i++){
      const x=rng()*155,y=Y(x,16+rng()*264);
      rect(c,x,y,rng()*3+.24,rng()*4+.2,i%2?'#43251119':'#f7d79312');
    }
    band(-15,65,ramp(c,15,66,['#0d191b','#2d271eb8','#251e1300']));
    band(-25,37,'#32332b');band(5,16,'#30241e');
    for(let x=-4;x<154;x+=5){
      const y=Y(x,18);
      line(c,'#342c25',5,x-3,y-8,x,y);
      line(c,'#766044',.8,x-3,y-9,x,y);
      oval(c,x,y,2,1.6,'#5c4531');
      oval(c,x,y,1,1,ink);
    }
    edge(12,'#765537',1.5);edge(11,snowCap,.5);
    line(snow,snowCap,3,-4,Y(-4,14),156,Y(156,14));
    edge(23,wood,3);edge(25,'#996348',1);
    // 二层内窗、百叶和阳台栏杆。
    // 两窗之间保留一道石灰墙。窗楣、百叶和凸起的罗盘纹在墙上各投一层短影。
    band(26,104,grad(c,44,55,72,131,'#c7af86','#ede0bb','#d8c6a9'),41,78);
    band(27,103,'#6141257d',43,47.5);
    band(27,103,'#63442a55',72,77);
    edge(29,brass,.7,42,76);
    oval(c,59.5,65,4.2,5.3,null,'#8a693b',.65);
    for(let i=0;i<8;i++){
      const a=i*tau/8+.15,b=a+tau/24,k=i%2?5:7;
      poly(c,i%2?'#846540':'#885321',59.5,65,59.5+cos(a)*k,65+sin(a)*k,59.5+cos(b)*3,65+sin(b)*3);
    }
    for(const [x,w] of [[-16,44],[91,41]]){
      band(30,99,shadow,x-3,x+w+3);
      band(32,94,grad(c,x,40,x+w,114,'#30272b','#71422e','#a1643f'),x,x+w);
      for(let j=0;j<4;j++){
        for(let k=0;k<4;k++){
          const a=x+w*j/4+1,b=x+w*(j+1)/4-1,y=35+k*22;
          const amber=rng();
          band(y,20,grad(c,a,Y(a,y),b,Y(b,y+20),amber>.36?'#394142':'#77503a','#463936'),a,b);
          poly(lit,amber>.36?'#834226':'#fb9c44',a,Y(a,y),b,Y(b,y),b,Y(b,y+20),a,Y(a,y+20));
          line(c,'#ce9e6377',.65,a,Y(a,y),a,Y(a,y+20));
        }
      }
      for(const xx of [x-17,x+w+2]){
        band(29,101,jade,xx,xx+15);
        for(let j=32;j<127;j+=4){
          edge(j,shadow,2,xx+.5,xx+14);
          edge(j+1.6,verditer,1.3,xx+1,xx+14);
          edge(j+2.35,'#9cc393',.45,xx+1,xx+14);
        }
        line(c,'#91ae84',1.2,xx+15,Y(xx,31),xx+15,Y(xx,129));
      }
      band(125,4,'#352820',x-4,x+w+5);
      edge(125,brass,1,x-5,x+w+5);
    }
    for(let x=-1;x<62;x+=7){
      const a=Y(x,93),b=Y(x,132);
      line(c,iron,1.65,x,a,x,b);
      line(c,brass,.55,x-.5,a,x-.5,b);
      for(let j=0;j<3;j++)
        oval(c,x+3.45,a+(j+.87)*10,3.2,4,null,iron,.9);
    }
    for(const j of [93,100,132,136]){
      edge(j,iron,2.2,-4,63);
      edge(j-.8,brass,.5,-4,63);
      line(snow,snowCap,1.6,-4,Y(-4,j),62,Y(62,j));
    }
    // 檐下木梁、手写店招及褪色漆面。
    band(133,15,ramp(c,135,35,['#1a1111','#66412c24']));
    for(const [y,h,col] of [[129,4,'#6f3c23'],[132,2,'#ac6d47'],[137,4,'#392318'],[144,31,'#1c3736'],[174,7,wood],[179,4,iron],[182,110,'#18312f']])band(y,h,col);
    band(144,31,'#d7c399',128,155);
    band(144,31,'#825234',127,129);
    band(144,6,'#7650338e',129,155);
    edge(144,gilt,1.2);edge(174,brass,1.4);edge(177,'#5c3122',1);
    for(const brush of [c,lit]){
      brush.save();brush.transform(1,.17,0,.92,3,157);
      [...'潮汐海图局'].forEach((ch,i)=>label(brush,ch,11+i*18,1,17,brush===c?'#ebbf79':'#ffc578',680,'center',printFont));
      label(brush,'MARINE',112,-1,6,'#bc9657',700,'center',printFont);
      label(brush,'CHARTS',112,6,5,'#bc9657',600,'center',printFont);
      brush.restore();
    }
    for(let j=0;j<320;j++){
      const x=rng()*151,y=Y(x,184+rng()*106);
      rect(c,x,y,.3,rng()*10,j%2?'#9aeac32a':'#14050352');
    }
    function display(x,w,door){
      const yy=Y(x,185),bottom=Y(x,door?285:254);
      band(184,door?104:74,wood,x,x+w);
      band(186,door?99:67,shadow,x+1,x+w-1);
      for(let i=0;i<4;i++){
        const a=x+2+i*(w-3)/4,b=a+(w-8)/4;
        const col=grad(c,a,yy,b,bottom,'#a88155','#69412c','#47322a');
        band(189,door?92:62,col,a,b);
        poly(lit,'#c97038',a,Y(a,189),b,Y(b,189),b,Y(b,door?281:251),a,Y(a,door?281:251));
      }
      if(!door){
        for(let row=0;row<3;row++){
          const j=209+row*20;
          for(let a=x+5;a<x+w-5;){
            const r=rng(),b=2+rng()*5,h=5+rng()*9,y=Y(a,j)-h;
            const col=['#7b3526','#dac293','#77633d','#b98d55','#aaaca0','#885547'][floor(r*6)];
            luminous(a,y,b,h,col);
            rect(c,a+.4,y+.7,b-.8,.6,'#d7c6a9');rect(c,a,y,.75,h,'#332621');
            if(r>.74){rect(c,a,y+h*.54,b,h*.16,wood);rect(lit,a,y+h*.54,b,h*.16,'#4c2824');}
            a+=b+1;
          }
          band(j-1,4,wood,x+1,x+w-1);
          edge(j-1,'#da9a56',.85,x+1,x+w-1);
          line(lit,'#36170d',2,x+1,Y(x,j),x+w-1,Y(x+w,j));
        }
      }
      for(let a=x;a<=x+w+.01;a+=w/4){
        line(c,iron,1.95,a,Y(a,185),a,Y(a,door?285:254));
        line(c,brass,.45,a+.8,Y(a,185),a+.8,Y(a,door?285:254));
        line(lit,'#0e0704',1.8,a,Y(a,185),a,Y(a,door?285:254));
        // 岸灯从右上方掠过玻璃，铜包边和窗台迎光，背面的木框仍然暗着。
        if(a>62){
          const right=a+.83,end=Y(a,door?281:254);
          line(spill,grad(spill,0,192,0,265,'#418c9b12','#66edffbb','#398cb96b'),1.4,right,Y(a,185),right,end);
          poly(spill,'#53d4ff31',a-1,Y(a,198),a-1,end,a-w*.13,end,a-w*.06,Y(a,212));
        }
      }
      edge(187,brass,1,x,x+w);
      if(door){
        for(const y of [212,243,279]){
          edge(y,wood,2.5,x,x+w);
          line(lit,'#140b04',2,x,Y(x,y),x+w,Y(x+w,y));
          line(spill,'#64ceea6c',1,x,Y(x,y)-1,x+w,Y(x+w,y)-1);
        }
        line(c,gilt,1.6,x+w-6,227,x+w-6,241);
        line(spill,'#9bffffc7',1.2,x+w-5.7,227,x+w-5.7,239);
      }
      for(let j=0;j<5;j++){
        const a=x+1+rng()*(w-7),y=Y(a,189);
        poly(c,'#96bbc41a',a,y,a+4,y,a+1,y+38,a-2,y+50);
      }
      if(!door){
        band(255,29,jade,x,x+w);
        for(let a=x+2;a<x+w-2;a+=4)
          line(c,'#10212388',.8,a,Y(a,255),a,Y(a,284));
        edge(254,brass,1.2,x,x+w);
        if(x>0)line(spill,'#70fffeda',1.6,x,Y(x,254),x+w,Y(x+w,254));
      }
    }
    display(-9,69,false);display(66,36,true);display(107,47,false);
    edge(287,wood,3);edge(291,ink,4);
    for(const x of [3,62,104,155]){
      const y=Y(x,178);
      rect(c,x-2.8,y,5.6,Y(x,291)-y,grad(c,x-3,0,x+3,0,'#1a1b19','#34605a','#1a2929','#121817'));
      rect(c,x-2.8,y,.8,Y(x,289)-y,brass);
      if(x>60)rect(spill,x-.4,y,2,Y(x,284)-y,grad(spill,0,192,0,274,'#1d677900','#3cdbf294','#2b749d5a'));
    }
    for(const x of [15,43,123]){
      const y=Y(x,196);
      rect(c,x-4,y-8,8,6,wood);
      oval(c,x,y,3.5,4.2,'#dcb675');oval(lit,x,y,4.1,4.5,'#fffada');
    }
    for(const [x,y,k] of [[79,191,1.05],[169,207,.82],[190,208,.72]])lantern(x,y,k);

    // 店铺的铜制星盘，用切线刻度而非图片。
    line(c,iron,1.3,41,131,49,121,60,123);
    line(c,iron,.9,45,128,45,134);
    oval(c,45,124,9.5,9.5,'#183633',brass,1.2);
    for(let i=0;i<16;i++){
      const a=i*tau/16,q=i%4?5:8;
      line(c,brass,.7,45+q*cos(a),124+q*sin(a),45+8.5*cos(a),124+8.5*sin(a));
    }
    poly(c,gilt,40,130,43,123,50,118,47,126);
    oval(c,45,124,1.1,1.1,wood);

    // 侧挑灯箱向街道偏转，铜包边在日间仍然看得见。
    line(c,iron,3,141,70,181,59);line(c,iron,2,143,148,174,145);
    poly(c,wood,149,62,158,66,158,171,149,163);
    for(const brush of [c,lit]){
      const day=brush===c;
      brush.save();brush.transform(1,-.15,0,1,156,62);
      rect(brush,0,0,27,105,day?'#3e2d29':'#8a3547');
      rect(brush,1.3,1.3,24.4,102.4,day?brass:'#ff6979');
      rect(brush,2.4,2.5,22,100,day?'#173f40':'#052e34');
      rect(brush,3.5,4,20,97,day?'#1f534f':'#042224');
      [...'海图工房'].forEach((ch,i)=>label(brush,ch,13.4,17.1+i*23.4,19,day?'#f8deb4':'#aeffed',680,'center',printFont));
      for(const x of [4,23])for(const y of [4,100])oval(brush,x,y,.75,.75,gilt);
      brush.restore();
    }
    line(snow,snowCap,1.7,155,62,183,58);
    // 门前一只红铁桶和两卷海图。
    for(const [x,y,k] of [[88,278,1],[135,271,.85]]){
      lit.save();lit.translate(x,y);lit.scale(k,k);
      poly(lit,'#030201',-8,-15,8,-15,6,0,-6,0);
      for(const q of [-3,2])line(lit,'#100700',3.3,q,-14,2*q,-24-q);
      lit.restore();
      c.save();c.translate(x,y);c.scale(k,k);
      oval(c,0,1,11,2.5,'#231b1c88');
      poly(c,grad(c,-7,0,8,0,'#5b2221','#d84525','#ae321a','#681a15'),-8,-15,8,-15,6,0,-6,0);
      oval(c,0,-14,8,2,wood,brass,1);
      for(const q of [-3,2]){
        line(c,'#c5a573',3.3,q,-14,2*q,-24-q);
        line(c,'#f3d497',.7,q-1,-14,2*q-1,-24-q);
        line(c,'#a34525',2.1,1.5*q-1,-18,1.5*q+1,-18);
      }
      curve(c,iron,.8,-7,-13,1,6,7,-13);
      c.restore();
    }
    // 花盆的叶冠遮住玻璃发光层。
    for(const [x,y,k] of [[58,286,.86],[154,272,1.1],[167,271,.76],[181,270,1.17],[195,268,.86],[205,266,.66]]){
      for(const brush of [c,lit,snow,spill]){
        brush.save();brush.translate(x,y);brush.scale(k,k);
      }
      oval(c,0,0,13,2.3,'#100e0ea0');
      poly(c,grad(c,-8,0,7,0,'#52382c','#b66840','#7a3924'),-8,-12,8,-12,5,0,-5,0);
      poly(lit,'#090501',-8,-12,8,-12,5,0,-5,0);
      rect(c,-9,-14,18,3,'#af643b');rect(c,-8,-11,16,1.3,'#452813');
      spill.globalAlpha=x<80?.32:1;
      poly(spill,grad(spill,-8,0,8,0,'#135b7616','#246f868a','#5ae7f599'),-8,-10,8,-10,5,0,-5,0);
      rect(spill,-9,-14,18,2.4,'#67faffc4');
      line(spill,'#a4ffffa8',.8,7.8,-11,5,0);
      for(let i=0;i<86;i++){
        const a=rng()*tau,r=sqrt(rng()),xx=cos(a)*r*14,yy=sin(a)*r*11-21;
        if(i%4===0)line(c,'#37432a',.75,0,-13,xx,yy);
        const col=i%13===0?'#ce3c2a':['#193720','#57702d','#658f3f','#2f5932','#223c28'][i%5];
        for(const brush of [c,lit]){
          brush.save();brush.translate(xx,yy);brush.rotate(a+.4);
          oval(brush,0,0,2.8,1.32,brush===c?col:'#070603');
          brush.restore();
        }
        if(xx-yy>18){
          const dx=1.6*cos(a+.4),dy=1.6*sin(a+.4);
          line(spill,i%3?'#3ad3be6c':'#95fff496',1.25,xx+.7-dx,yy-.6-dy,xx+.7+dx,yy-.6+dy);
        }
        if(i%13===0)oval(c,xx+.2,yy-.6,1.1,.7,'#ffb65c');
        if(yy< -23&&i%3===0)oval(snow,xx,yy-1,2.4,1.2,snowCap);
      }
      for(const brush of [c,lit,snow,spill])brush.restore();
    }
    // 送图的旧车。轮辐从轴心延伸，纸卷挡住身后的窗光。
    for(const ink of [c,lit,snow]){
      ink.save();ink.transform(1,-.086,0,1,118,276);
    }
    oval(c,0,1,28,2.1,'#0e111680');
    for(const x of [-16,17]){
      for(let j=0;j<12;j++){
        const a=tau*j/12;
        line(c,'#a2977b',.36,x,-11,x+9*cos(a),-11+10*sin(a));
      }
      oval(c,x,-11,9.3,10.64,null,'#151e1c',1.64);
      oval(c,x,-11,8.52,9.79,null,'#997750',.54);
      oval(c,x,-11,1.3,1.3,iron,brass,.5);
      oval(lit,x,-11,9.3,10.64,null,'#0d0703',1.46);
      curve(snow,snowCap,1.2,x-6,-20,x,-23,x+6,-20);
    }
    for(const brush of [c,lit]){
      const col=brush===c?'#21524b':'#110903';
      line(brush,col,1.75,-16,-11,-6,-25,-1,-10,-16,-11);
      line(brush,col,1.77,-6,-25,11,-24,-1,-10,11,-24,17,-11);
      line(brush,iron,1.14,11,-24,9,-30,14,-32);
      line(brush,iron,1.26,-6,-24,-7,-29);
      oval(brush,-8,-29,4.55,1.4,brush===c?'#4d2e25':'#100604');
      line(brush,iron,1,-17,-11,-19,-24,-9,-24);
      line(brush,iron,.92,-1,-10,1,-6,4,-6);
      oval(brush,-1,-10,3.8,3.8,null,'#554831',.84);
      for(let j=0;j<3;j++){
        const x=-21+j*3;
        line(brush,brush===c?'#ddc997':'#170b06',2.45,x,-24,x-3,-33-j);
      }
      box(brush,-23,-29,12,6,1,brush===c?'#95663e':'#180b06',wood,.74);
    }
    line(c,brass,.53,-6,-25,10,-24,15,-14);
    line(c,brass,.5,9,-31,14,-32);
    spill.save();spill.transform(1,-.086,0,1,118,276);
    line(spill,'#3ebdbf97',1.15,-6,-25,10,-24,15,-14);
    line(spill,'#7affe5ab',.87,9,-31,14,-32);
    curve(spill,'#59c9ce8a',1,12,-20,24,-24,26,-12);
    spill.restore();
    line(snow,snowCap,1.47,-23,-29,-12,-29);
    for(const ink of [c,lit,snow])ink.restore();
  }

  // 石板的两轴都在地面坐标内分缝；越靠近镜头，凹凸、缺口和缝隙都随透视放大。
  function pave(c,snow){
    const y0=248*scale,N=X*(Y-y0),rng=generator(50611);
    const surface=c.createImageData(X,Y-y0),base=surface.data;
    const pools=new Uint8ClampedArray(N),gloss=new Uint8ClampedArray(N),frost=new Uint8ClampedArray(N);
    const reflect=new Int32Array(N),rainGlass=new Uint8ClampedArray(N),thaw=new Uint8ClampedArray(N);
    const waterline=new Uint8ClampedArray(N).fill(127);
    const silver=paper(c,X,Y-y0),moon=silver.createImageData(X,Y-y0),shine=moon.data;
    const copper=paper(c,X,Y-y0),dusk=copper.createImageData(X,Y-y0),fire=dusk.data;
    const aperture=paper(c,X,Y-y0),stone=paper(c,X,Y-y0),beam=paper(c,X,Y-y0);
    const cone=aperture.createImageData(X,Y-y0),grit=stone.createImageData(X,Y-y0);
    const puddles=[
      [11,372,98,27],[126,354,72,16],[91,346,104,10],[163,334,55,7],[30,392,83,10],
      [215,331,34,8],[241,369,48,11],[268,302,55,9],[248,274,19,5],[183,361,43,6],
      [284,376,25,4],[307,377,14,7],[327,323,18,3],[457,351,22,4],[294,292,30,6],[239,313,10,14]
    ];
    const bands=Array.from({length:H},(_,i)=>puddles.filter(([,b,,h])=>abs(i-b)<=h+1));
    for(let i=0;i<N;i++){
      const x=(i%X)/scale,y=(floor(i/X)+y0)/scale,dx=x-248,d=y-235;
      const left=dx<0,dist=abs(dx);
      if(y<249+dist*(left?.163:.205))continue;
      const curb=dist/(left?3.3:3.05)+254-y;
      const side=curb>0,kerb=curb>-.032*d-.8&&curb<=0;
      const u=dx*1.65/d,v=1100/d;
      const n=noise(u*4,v*4),n2=noise(x*.31,y*.67),n3=rng(),n4=noise(x*.089,y*.15);
      const q=n*.33+n2*.32+n3*.15+n4*.20;
      const scaleV=side?1.9:1;
      const rise=noise(u*1.63+42,v*1.73+37)-.5;
      // 同一排的两条长边共用沉降起伏，短边按排错缝。
      const depth=v*scaleV;
      const t=depth+.76*(noise(37,depth)-.5)+(q-.5)*.053+rise*.132+(noise(u*.78,v*.55)-.5)*.163;
      const row=floor(t),across=u*(side?1.46:1);
      const r=across+noise(row,30)*1.43+(noise(across+.3,row+74)-.5)*.76+(q-.5)*.074+rise*.093;
      const col=floor(r);
      const gu=abs(r-col-.5),gv=abs(t-row-.5);
      // 在投影后的像素尺度量缝宽。横缝不再随纵深被压成一行里偶然漏出的黑点。
      const acrossGap=(.5-gu)*d/1.65,downGap=(.5-gv)*d*d/(1100*scaleV);
      const worn=(n3-.5)*.5+(n2-.5)*.79+(n4-.5)*.59;
      const gap=min(acrossGap,downGap)+worn-d*(.0011+.0032*n4);
      const edge=smooth((gap-.04)*1.32);
      const seam=1-(1-edge)*smooth((d-34)/100)*(side?.36:1);
      const bevel=smooth((gap-.76)*1.62);
      const slab=noise(col,row),polish=noise(col+18,row+51);
      const level=(slab-.5)*.57+rise*.8+(n4-.5)*.66+(q-.5)*.74;
      let h=126+57*slab+(q-.5)*(77-polish*43)+(n3-.5)*17+rise*22;
      h*=.27+.73*seam;
      h+=seam*(1-bevel)*(t-row>.5?23:-18)*sat((d-42)/35);
      if(kerb)h*=.31;
      else if(side){
        const step=dist/4.27+253-y;
        h+=curb<.9?45:12;
        if(left&&step>0)h*=step<.046*d?.45:step<.046*d+1.3?1.27:1.04;
      }
      else h*=1-.22*sat(1+curb/7);
      const occ=left?sat((y-251-dist*.17)/10):sat(Math.hypot(x-420,(y-287)*3)/29);
      h*=.6+.4*occ;
      const off=4*i;
      base[off]=h*1.04;base[off+1]=h*.994;base[off+2]=h*.92;base[off+3]=255;
      const rough=pow(max(.01,q*.8+n3*.19+polish*.09),2);
      gloss[i]=side?0:seam*min(250,16+rough*348);
      frost[i]=255*(.26+.74*seam)*sat(.92+(q-.5)*.65+rise*.21)*(kerb?.15:1);
      if(side)continue;
      const xx=x+(n-.5)*d*.08+(n2-.5)*d*.07+(n4-.5)*d*.1,
        yy=y+(n-.5)*d*.021+(n2-.5)*d*.014+(n4-.5)*d*.054;
      let wet=0;
      for(const [a,b,w,h] of bands[min(H-1,round(yy))]){
        wet=max(wet,1-((yy-b)/h)**2-((xx-a)/w)**2);
      }
      // 石面倾斜及翘起的角部露出水面，低洼处留下破碎的融雪边。
      const island=smooth((wet-.08-level*.54+n3*.09)*4.9)*sat(wet*20);
      const basin=smooth((.55+.18*wet-level)*2.1);
      const depthMask=island*basin*sat(.79+.47*wet-.33*polish-.34*rise+.4*(n4-.5));
      pools[i]=depthMask*(.92-.31*sat((q-.49)*7))*(seam+(1-seam)*depthMask*.75)*255;
      // 只移动高光的入射范围，迎光棱、局部磨损和水深都固定在每块石板上。
      const z=y-250,front=smooth((z-44)/122),angle=(x-250)/(11+.41*z);
      cone.data[off+3]=255*(.56*exp(-angle*angle*1.44)+.44*exp(-angle*angle*.48));
      const micro=smooth((n3*.53+n2*.29+n*.18-.5)/.24);
      const ridge=(1-bevel)*(t-row>.5?.29:-.16)*sat((d-36)/34);
      const slope=(polish-.5)*.37-(slab-.5)*.35-rise*.55;
      const stain=smooth((level+.17)*2.47);
      const strength=.57+micro*(.28+front*.64)-front*.23+slope+ridge+(q-.5)*.61-stain*.24;
      const reflection=mix(sat(strength)*(.04+.96*seam),.8+.16*micro-.24*level,depthMask*.77);
      shine[off]=163+micro*47;shine[off+1]=194+micro*34;
      shine[off+2]=219+micro*28;shine[off+3]=255*reflection;
      const ripple=(n2-.5)*.44+(n3-.5)*.42+(n4-.5)*.15;
      fire[off]=255;fire[off+1]=139+micro*54+depthMask*24;fire[off+2]=81+micro*49+depthMask*32;
      // 夕阳低掠时，浅水上的长光带连起相邻石板，砖缝仍能透出来。
      fire[off+3]=255*sat(.42+.62*reflection+.16*front+.13*basin+ripple)*(.54+.46*seam);
      grit.data[off]=255;grit.data[off+1]=211+micro*25;grit.data[off+2]=148+micro*69;
      grit.data[off+3]=255*reflection*(1-.18*depthMask);
      const low=max(
        1-((xx-61)/99)**2-((yy-374+xx*.035)/17)**2,
        1-((xx-158)/66)**2-((yy-342)/14)**2,
        1-((xx-324)/31)**2-((yy-396-(xx-324)*.42)/29)**2,
        1-((xx-446)/32)**2-((yy-361)/9)**2,
        1-((xx-149)/43)**2-((yy-415)/10)**2);
      const melt=smooth((low-(level*.94+.12))*2.7)*smooth((.47-level)*2.65);
      thaw[i]=255*melt*seam;
      frost[i]*=1-.97*melt;
      // 檐边洼地先蓄水。雨夜继续加湿，越过起伏的石棱，最后才漫向右岸高处。
      const alongX=xx+(n4-.5)*18,along=yy+alongX*.163+(n2-.5)*2.5;
      const awning=sat((222-alongX)/22)*sat((along-338)/11)*
        sat((411-along+(n4-.5)*13-5*sin(alongX*.052))/6);
      const verge=sat(1-((x-299)/66)**2-((y-316)/13)**2);
      rainGlass[i]=max(awning,verge)*seam*sat(.89+(q-.5)*1.32)*(.25+.75*basin)*255;
      const shore=smooth((x-248)/177);
      const gutter=smooth((243-alongX)/70)*smooth((along-311)/32)*smooth((453-along)/29);
      const nose=smooth((yy-392)/29)*smooth((xx-83)/76);
      const fill=85+15*shore-38*gutter-23*wet-7*awning-10*verge+27*level-6*(1-seam)+nose*(19+rise*12);
      waterline[i]=kerb?127:max(11,fill);
      // 墙面、灯柱和树在透视中的落脚点不同。扰动法线让同一个灯箱沿石缝断开。
      const baseY=x<233?299-x*.193:270+(x-330)*.172;
      const mirrorX=clamp(round((x+(n2-.5)*d*.065+(n4-.5)*d*.046+(n3-.5)*1.12)*scale),0,X-1);
      const mirrorY=clamp(round((baseY*2-y+(q-.5)*d*.18+(n3-.5)*d*.03)*scale),0,Y-1);
      reflect[i]=mirrorY*X+mirrorX;
    }
    c.putImageData(surface,0,y0);
    for(let j=0;j<68;j++){
      const x=rng()*W,y=rng()*147+274,r=.8+rng()*1.7;
      if(rng()<.72&&x>90&&x<370)continue;
      oval(c,x,y+.77,r,.51,'#271d138a');
      poly(c,j%2?'#8f5729':'#c3a53f',x-r,y,x+r*.6,y-r*.5,x+r,y,x-r*.4,y+r*.45);
    }
    line(snow,'#f1f5fa',1.8,-1,326,240,254);
    line(snow,'#eff2f8',1.8,253,254,481,328);
    silver.putImageData(moon,0,0);copper.putImageData(dusk,0,0);
    aperture.putImageData(cone,0,0);stone.putImageData(grit,0,0);
    // 每种反光按材质、幕号、展宽、倾角、远端落点缓存。
    const rays=[[stone.canvas,0,1,.195,262],[copper.canvas,2,.82,.059,251],[silver.canvas,9,1.21,.19,250]];
    return {y0,gloss,pools,rainGlass,reflect,frost,thaw,waterline,beam,aperture:aperture.canvas,rays};
  }

  function seawall(c,snow){
    const iron='#26302e',light='#9f9e84',cap='#ebf3f6';
    let prev=null;
    for(const x of [255,266,280,296,315,339,375,418,467,526]){
      const y=250+(x-248)*.206,k=(y-232)/53;
      if(prev){
        const [px,py]=prev;
        const cy=(py+y)/2+(x-px)*.21;
        curve(c,'#222622',1.4*k+.35,px,py,(px+x)/2,cy,x,y-20*k);
        curve(c,'#665740',.33,px,py-.8,(px+x)/2,cy-.8,x,y-20*k-.8);
        for(let i=1;i<7;i++){
          const t=i/7;
          oval(c,mix(px,x,t),mix(mix(py,cy,t),mix(cy,y-20*k,t),t),1.6*k,.87*k,null,iron,.45);
        }
      }
      prev=[x,y-20*k];
      c.save();c.translate(x,y);c.scale(k,k);
      poly(c,'#4e4a43',-6,0,-6,-26,5,-26,5,0);
      poly(c,'#797367',-6,0,-8,-2,-8,-25,-6,-26);
      rect(c,-7,-27,14,2,'#262522');rect(c,-7,-29,14,2,light);
      rect(c,-8,-3,16,3,'#363431');
      oval(c,-4,-20,2.1,2,null,'#181917',1.15);
      line(c,'#d7c78c66',.8,-5,-25,-5,-11);
      c.restore();
      line(snow,cap,2*k,x-6*k,y-29*k,x+6*k,y-29*k);
    }
    // 弯臂岸灯。
    const stem=grad(c,327,0,336,0,'#1b2725','#866d45','#32413d','#142428');
    poly(c,stem,327,270,328,262,330,254,330.8,148,333.4,148,334,250,336,262,337,270);
    for(const [y,w] of [[269,11],[266,8],[256,6],[248,7],[242,6],[177,5],[151,5],[148,4]]){
      rect(c,332-w/2,y-1,w,2,iron);
      rect(c,332-w/2,y-1,w-.5,.48,light);
    }
    oval(c,332,146,1.8,2.4,iron);
    curve(c,iron,1.9,332,157,312,141,307,160);
    curve(c,iron,1.2,331.5,174,327,152,311,153);
    curve(c,'#907542',.57,332,155,313,139,307,159);
    curve(snow,cap,1.4,332,155,313,139,307,159);
    poly(c,'#b5b39a',300,163,314,163,311.5,171,303,171);
    for(const x of [300,304,310,314])line(c,iron,.6,x,163,mix(x,307,.48),171);
    poly(c,iron,297,163,302,160,304,158,310,158,313,161,317,163);
    line(c,iron,1.75,303,171,311,171);oval(c,307,173,1,1,iron);
    line(snow,cap,1.3,298,162,307,158,316,162);
  }

  function banyan(c,snow){
    const rng=generator(81041),bark='#433728',tips=[];
    // 焦点树的根向石缝伸，最粗的两枝在路灯上方分叉。
    c.beginPath();c.moveTo(376,289);
    c.bezierCurveTo(409,283,390,248,405,205);
    c.bezierCurveTo(397,182,368,149,352,126);
    c.lineTo(357,122);c.quadraticCurveTo(382,152,399,157);
    c.bezierCurveTo(376,97,372,70,315,38);
    c.lineTo(318,31);c.quadraticCurveTo(365,57,388,89);
    c.quadraticCurveTo(389,92,375,12);c.lineTo(387,6);
    c.bezierCurveTo(411,75,393,107,418,137);
    c.quadraticCurveTo(430,90,456,62);c.lineTo(463,68);
    c.quadraticCurveTo(445,101,439,134);
    c.quadraticCurveTo(457,126,500,77);
    c.lineTo(503,98);c.bezierCurveTo(436,152,450,157,438,208);
    c.bezierCurveTo(420,285,447,283,465,294);
    c.lineTo(437,292);c.lineTo(431,294);c.lineTo(412,292);
    c.lineTo(395,293);c.lineTo(400,288);c.closePath();
    c.fillStyle=grad(c,391,232,444,242,'#8e6940','#594633','#362f24','#251f1b','#594734');
    c.fill();
    c.save();c.clip();
    for(let i=0;i<420;i++){
      const x=370+rng()*73,y=81+rng()*218,d=rng()*31+1;
      const col=i%3?'#1e140d50':'#a386563b';
      curve(c,col,.3+rng()*1.7,x,y,x-5*rng(),y-d*.53,x+sin(y/32)*d*.32,y-d);
    }
    for(let i=0;i<50;i++){
      const x=rng()*61+382,y=135+rng()*113;
      oval(c,x,y,1+rng()*2,rng()*8,'#2523163d');
    }
    c.restore();
    for(let j=0;j<12;j++){
      const x=410+rng()*20,xx=380+rng()*83,y=255+rng()*26;
      const yy=287+rng()*8;
      curve(c,'#393027',1+rng()*3,x,y,x,285,xx,yy);
      curve(c,'#967952',.6,x-1,y,x-2,284,xx,yy-1);
      const root=xx<x?-1:1;
      curve(snow,'#ced4d9',2.4,x+root*1.1,y+12,x+root*4,285,xx+root,yy-1);
      oval(snow,xx,yy-1,4.6,1.4,'#e1e6e9');
    }
    function limb(x,y,xx,yy,w,n){
      if(xx<335&&yy>121)yy=121-(335-xx)*.19;
      const vx=xx-x,vy=yy-y,L=Math.hypot(vx,vy),a=Math.atan2(vy,vx);
      const h=(rng()-.5)*L*.29,mx=(x+xx)/2-sin(a)*h,my=(y+yy)/2+cos(a)*h;
      const u=sin(a)*w*.5,v=cos(a)*w*.5;
      poly(c,bark,x-u,y+v,mx-u*.72,my+v*.72,xx-u*.43,yy+v*.43,xx+u*.43,yy-v*.43,mx+u*.69,my-v*.69,x+u,y-v);
      line(c,'#a7884d8c',w*.1,x-u,y+v,mx-u*.72,my+v*.72,xx-u*.45,yy+v*.45);
      if(w>3&&abs(vx)>abs(vy))line(snow,'#d7e3ed',.9,x,y-w*.5,mx,my-w*.35,xx,yy-w*.22);
      if(n===0){tips.push([xx,yy]);return;}
      for(let j=0;j<3;j++){
        const angle=a+(j-1)*(.36+rng()*.69);
        const l=L*(.34+.3*rng());
        const bx=j===0?mx:xx,by=j===0?my:yy;
        limb(bx,by,bx+l*cos(angle),by+l*sin(angle),w*(.4+rng()*.27),n-1);
      }
    }
    for(const args of [
      [395,159,338,111,12,3],[392,113,313,78,11,3],[364,82,296,15,12,3],
      [328,44,232,39,5,3],[375,81,352,11,13,3],[382,59,381,-10,11,3],
      [427,143,466,56,16,3],[430,156,502,119,15,3],[448,167,490,139,5,3],
      [449,81,423,13,10,3],[456,56,494,-6,9,3],[441,188,482,183,6,3]
    ])limb(...args);
    for(const args of [[444,148,408,80,6,3],[438,112,479,81,8,3],[466,96,472,12,9,3],[389,85,330,63,7,3]])limb(...args);
    const colors=['#15311c','#223b21','#465327','#53652c','#698037','#263925','#8c8f34','#24331e','#334821','#3f502d','#162f23'];
    // 在俯视的冠幅中保留同一批叶片。枝梢的纵深决定碎影落在门槛、台阶还是石板上。
    const wind=[],canopy=paper(c,W+140,132);
    canopy.setTransform(1,0,0,1,0,0);
    canopy.beginPath();
    for(const [x,y] of tips){
      if(x<151||x>515||y>210||y< -24||x>251&&x<293&&y>68&&y<117||x<346&&y>112)continue;
      const r=9+rng()*16;
      const depth=(noise(x*.072,y*.112)-.5)*56;
      const castX=(x-167)*1.44+67+depth*.62;
      const castY=61+(264-x)*.095+(y-56)*.15+depth;
      for(let j=0;j<65;j++){
        const a=rng()*tau,d=sqrt(rng())*r;
        const xx=x+d*cos(a)*1.25,yy=y+d*sin(a);
        if((xx-310)**2+(yy-163)**2<1240)continue;
        const f=rng()*1.75+1.35,o=a+(rng()-.5)*2.1,dx=cos(o)*f,dy=sin(o)*f;
        const i=floor(rng()*(xx>358&&yy>7?6:11));
        const col=colors[i];
        poly(c,col,xx-dx,yy-dy,xx+dy*.57,yy-dx*.52,xx+dx,yy+dy,xx-dy*.27,yy+dx*.6);
        if(i===2||i===4)line(c,'#bbbc574d',.5,xx,yy,xx+dx,yy+dy);
        if(yy<y-r*.4&&j%9===1)oval(snow,xx,yy-.6,1.9,.86,'#e1ebee');
        if(d>r*.84&&j%7===0)wind.push([xx,yy,f,o]);
        if(j%3===0){
          const u=castX+(xx-x)*1.62,v=castY+(yy-y)*.57;
          canopy.moveTo(u-1.9*dx,v-.66*dy);canopy.lineTo(u+dy,v-.44*dx);
          canopy.lineTo(u+1.9*dx,v+.66*dy);canopy.lineTo(u-dy,v+.44*dx);
          canopy.closePath();
        }
      }
    }
    canopy.fillStyle='#122235';canopy.fill();
    return {wind,canopy:canopy.canvas};
  }

  // 山脊用多级噪声切出近远轮廓。云、鸟和海面留在实时层。
  function atmosphere(parent){
    const cloud=paper(parent,576,286),image=cloud.createImageData(576,286),rng=generator(146);
    for(let y=0;y<286;y++)for(let x=0;x<576;x++){
      const i=(x+y*576)*4;
      const a=noise(x*.014,y*.017)*.43+noise(x*.027,y*.044)*.27+
        noise(x*.047,y*.1)*.18+noise(x*.12,y*.21)*.09+rng()*.03;
      image.data[i]=250;image.data[i+1]=225;image.data[i+2]=208;image.data[i+3]=255*smooth((a-.34)/.45);
    }
    cloud.putImageData(image,0,0);
    const hills=[];
    for(let j=0;j<3;j++){
      const points=[126,243];
      for(let x=126;x<=483;x+=.8){
        const ridge=noise(x*.021,j*12.3)*23+noise(x*.055,j*3.4)*10+noise(x*.17,j*.7)*4+rng()*2;
        const shoulder=pow(abs(x-275)/210,1.32)*(j===2?9:64);
        const headland=j===0?8*exp(-((x-349)**2)/731):j===1?10*exp(-((x-238)**2)/478):0;
        const y=199+j*16-ridge-shoulder-headland;
        points.push(x,y);
      }
      points.push(485,250);
      hills.push(points);
    }
    // 相近粗细的雨丝、雪花和海面亮点同批绘制，落点、速度仍取各自的固定种子。
    const drops=Array.from({length:8},()=>[]),weatherSeed=generator(74172);
    for(let i=0;i<275;i++){
      const size=.13+weatherSeed()**2;
      drops[floor((size-.13)*8)].push([size,weatherSeed()*500,weatherSeed()*470,i]);
    }
    const seaSeed=generator(493),waves=Array.from({length:18},()=>[]);
    for(let i=0;i<270;i++)waves[i%18].push([218+seaSeed()*262,226+seaSeed()*70,1+14*seaSeed(),.3+seaSeed()*.75,i]);
    const coast=paper(parent,(W-126)*scale,232*scale);
    coast.translate(-126,-80);
    const glow=paper(parent,248*scale,328*scale);
    glow.globalCompositeOperation='lighter';
    return {cloud:cloud.canvas,hills,drops,waves,coast,glow};
  }

  function build(c){
    noise??=noiseField();
    const paint=paper(c),lit=paper(c),snow=paper(c),tree=paper(c);
    const road=pave(paint,snow);
    const spill=paper(c,225*scale,121*scale);
    spill.translate(0,-174);
    chartHouse(paint,lit,snow,spill);
    seawall(paint,snow);
    const {wind,canopy}=banyan(tree,snow);
    paint.drawImage(tree.canvas,0,0,W,H);
    const pixels=ctx=>ctx.getImageData(0,0,X,Y).data;
    const albedo=pixels(paint),emission=pixels(lit),caps=pixels(snow),leaves=pixels(tree);
    // 轮廓和叶簇共用一张投影蒙版，随光向分别投到竖直店墙和水平石路。
    tree.globalCompositeOperation='source-in';rect(tree,0,0,W,H,'#031d31');
    // 画外的枝叶在蒙版边缘渐隐，旋转时避免把画幅边线投到街面。
    tree.globalCompositeOperation='destination-in';
    rect(tree,0,0,W,H,grad(tree,0,0,0,36,'#0000','#000'));
    rect(tree,0,0,W,H,grad(tree,455,0,480,0,'#000','#0000'));
    const rng=generator(11435),bright=new Uint8ClampedArray(X*Y),late=new Uint8ClampedArray(X*Y);
    // 树冠沿太阳方向投在石阶及墙上。晨昏改用逆光和两侧的建筑遮蔽。
    for(let i=0;i<X*Y;i++){
      const n=i*4;
      if(!albedo[n+3])continue;
      const x=(i%X)/scale,y=floor(i/X)/scale;
      const grain=(rng()-.5)*8+6*(noise(x*.37,y*.27)-.5);
      albedo[n]+=grain;albedo[n+1]+=grain;albedo[n+2]+=grain;
      if(leaves[n+3]){
        const side=leaves[n-8+3]||0;
        bright[i]=leaves[n+1]*(2.2-side/240);
        late[i]=255-side*.95+max(0,leaves[n+1]-60);
      }else if(y>248&&y>250+abs(x-248)*.177){
        bright[i]=255*smooth((x-123+(y-255)*3.36)/17);
        late[i]=255*sat((x-243+(y-255)*1.69)/10)*sat((267+(y-255)*2.28-x)/6);
      }else{
        const tx=round(274+x),ty=clamp(round(62+y*.32),0,219);
        bright[i]=sat((y-53-x*.32)/8)*(255-.76*leaves[(ty*X+tx)*8+3]);
        late[i]=x>202?150:0;
      }
    }
    return {albedo,emission,caps,bright,late,road,wind,canopy,shadow:tree.canvas,spill:spill.canvas,...atmosphere(c),
      plates:[],frame:paper(c),rain:paper(c,X,Y-road.y0)};
  }

  // 材料对天光和直射光的响应。玻璃发光另外合成，不让夜里的橱窗跟树影一起变黑。
  function expose(c,id){
    const p=cache.plates[id]||shade(c,id,Infinity);
    if(p.flood&&p.level!==value(id,'wet')){
      // 只在雨夜水位变化时更新覆盖范围。颜色与倒影折射仍在原来的光照层上取样。
      p.level=value(id,'wet');
      const field=cache.road.waterline,a=p.flood.data;
      for(let i=0;i<field.length;i++)a[i*4+3]=128+(p.level-field[i])*18;
      p.water.getContext('2d').putImageData(p.flood,0,0);
    }
    return p;
  }
  function shade(c,id,rows){
    const {albedo,emission,caps,bright,late,road,plates}=cache;
    // 每张光照图只着色一次。稳定显示时分批准备下一幕，临时跳选则只补齐目标幕。
    if(cache.bake?.id!==id){
      const plate=paper(c),water=paper(c,X,Y-road.y0);
      cache.bake={id,plate,water,cursor:0,image:plate.createImageData(X,Y),pool:water.createImageData(X,Y-road.y0)};
    }
    const {plate,water,cursor,image,pool}=cache.bake;
    const stop=min(X*Y+road.pools.length,cursor+rows*X);
    const l=weather[id],rgb=image.data;
    const [ar,ag,ab,dr,dg,db,br,bg,bb]=[
      [.43,.43,.42,.55,.44,.28,5,8,14],
      [.49,.59,.63,.61,.49,.33,4,8,11],
      [.34,.15,.18,.47,.16,.074,17,5,12],
      [.29,.26,.49,.11,.08,.08,4,9,25],
      [.092,.16,.31,.04,.05,.07,0,3,13],
      [.66,.72,.81,.04,.04,.04,19,17,18],
      [.76,.54,.25,.63,.58,.43,12,10,5],
      [.46,.56,.55,.09,.08,.08,4,6,7],
      [.23,.23,.14,.12,.08,.01,0,6,3],
      [.116,.16,.265,.085,.13,.22,1,3,11]
    ][id];
    const noon=id===1||id===6,still=id===1||id===8;
    const start=road.y0*X;
    for(let i=cursor,end=min(X*Y,stop);i<end;i++){
      const n=i*4;
      if(!albedo[n+3])continue;
      const x=(i%X)/scale,y=floor(i/X)/scale;
      const ground=i>=start&&y>=250+abs(x-248)*.177;
      let q=(noon?bright[i]:late[i])/255*(noon&&!ground&&id!==6?.54:1);
      if(noon&&x<155&&y<178+x*.13){
        const eave=id===1?73+x*.32:48+x*.28;
        const beam=smooth((y-eave)/3.2);
        q=.14+.90*beam;
      }
      const muted=ground&&l.night?.67:1;
      const snow=id===5;
      const neutral=snow?(albedo[n]+albedo[n+1]+albedo[n+2])*.165:0;
      const m=snow?.5:1;
      let r=((albedo[n]*m+neutral)*(ar+q*dr))*muted+br;
      let g=((albedo[n+1]*m+neutral)*(ag+q*dg))*muted+bg;
      let b=((albedo[n+2]*m+neutral)*(ab+q*db))*muted+bb;
      if(snow){
        const cover=max(caps[n+3],ground?road.frost[i-start]*.95:0)/255;
        const h=neutral*.60+7;
        r=mix(r,154+h,cover);g=mix(g,161+h,cover);b=mix(b,173+h,cover);
      }
      if(emission[n+3]){
        const panel=x>=154&&x<=185&&y<=171||x>=189&&x<210&&y<195;
        const shade=id===4?.24+.72*sat((emission[n]-190)/52):id===3?.64:id===5?.46:id===8?.72:1;
        const power=panel?l.neon*(id===8?1.54:1.21):l.inside*(y<146?.48:.73)*shade;
        const f=power*emission[n+3]/255;
        r+=emission[n]*f;g+=emission[n+1]*f;b+=emission[n+2]*f;
      }
      if(id===2&&x>153&&y<196){
        const rim=late[i]/255*sat((285-abs(x-255)-abs(y-162))/198);
        r+=rim*69;g+=rim*27;b+=rim*4;
      }
      if(id===8||id===3||id===4){
        // 室内光从门槛洒出来，侧招只照到它背后的那段墙。
        const w=sat(1-abs(x-91)/135)*sat(1-abs(y-227)/101)*l.inside*(id===4?.31:.81);
        const sign=sat(1-abs(x-162)/56)*sat(1-abs(y-149)/69)*l.neon;
        r+=w*61+sign*69;g+=w*19+sign*13;b+=w*8+sign*42;
        if(x<222&&y>246){
          // 窗下石沿与门阶朝上，侧壁背光。门边花盆、立柱和木框把暖光分成几段。
          const sill=y-292+x*.136,step=y-253-(248-x)/4.27;
          const door=smooth((x-55+sill*.45)/27)*smooth((107-x-sill*.27)/17);
          const panes=sat(1-abs(x-28)/34)+sat(1-abs(x-125)/23)+.53*sat(1-abs(x-173)/33);
          const cast=(.14+door+.84*panes)*smooth((sill+6)/7)*sat(1-sill/33);
          const lip=sat(1-abs(step-1.6)/2.2)*sat(1-abs(x-72)/160);
          const f=(cast+lip*.48)*(id===8?1:id===4?.31:.74)*albedo[n]/164;
          r+=f*156;g+=f*71;b+=f*24;
        }
      }
      if(id===4||id===3){
        const intensity=id===4?1:.40;
        if(x<222&&y>65&&y<265){
          // 灯箱沿横梁染红，檐下细灯带的青光落在金属和玻璃上。
          const dy=y-(176+.137*x);
          const led=sat((165-x)/14)*(1/(1+dy*dy*.69)+.4/(1+dy*dy*.027));
          const sign=exp(-((x-139)**2/1150+(y-167)**2/1425));
          const strip=exp(-((x-132)**2/4500+(dy+4)**2/192));
          const edge=exp(-((x-168)**2/368+(y-110)**2/2100));
          const beam=exp(-((x-194)**2/620+(y-176)**2/968));
          r+=intensity*(sign*95+strip*45+beam*70+led*22+edge*14);
          g+=intensity*(sign*33+strip*17+beam*8+led*109+edge*61);
          b+=intensity*(sign*33+strip*44+beam*29+led*122+edge*44);
        }
        if(x>216&&y<196){
          // 岸灯从树冠底部打亮叶缘，树干保留背光的轮廓。
          const leaf=sat((albedo[n+1]-albedo[n]*.89)/28);
          const rim=late[i]/255;
          const strength=exp(-((x-288)**2/7060+(y-119)**2/3418));
          const f=strength*(.22+.73*leaf+.42*rim)*intensity;
          r+=f*7;g+=f*80;b+=f*74;
        }
        if(ground&&x>248){
          const curb=sat((x-248)/3.05+254-y);
          const f=exp(-((x-322)**2/6630+(y-270)**2/522))*albedo[n+1]/177*intensity*curb;
          r+=f*7;g+=f*75;b+=f*69;
        }
      }
      rgb[n]=r;rgb[n+1]=g;rgb[n+2]=b;rgb[n+3]=albedo[n+3];
    }
    // 法线造成粗糙亮带。水洼可单独干涸，反射既要取到店牌的字，也要过石缝遮挡。
    const p=pool.data;
    const [sr,sg,sb]=[
      [252,226,183],[145,181,216],[251,135,97],[178,80,136],[3,25,48],
      [171,187,209],[133,191,228],[153,185,194],[73,69,41],[78,112,162]
    ][id];
    for(let i=max(0,cursor-X*Y);i<stop-X*Y;i++){
      const n=i*4,x=(i%X)/scale,y=floor(i/X)/scale+road.y0/scale;
      if(id===4){
        if(road.waterline[i]>108)continue;
        // 淹过砖缝后，光沿水面延伸。檐灯沿街面斜落，竖招、窗棂、灯笼和青色岸灯各自投影。
        const source=road.reflect[i]*4;
        const wave=noise(x*.095,y*1.27),swell=noise(x*.039,y*.42);
        const chop=noise(x*.47,y*1.47);
        const delta=(wave-.5)*6.2+(swell-.5)*4.1+(chop-.5)*4.2;
        const u=x-delta,v=y+delta*.52;
        const edge=.31+.96*smooth((wave+.56*swell-.46)*2);
        const glass=rgb[source+3]/255*sat((226-x)/13+max(0,(x-299)/6));
        const tilt=1-.60*smooth((y-374)/37);
        let r=3+rgb[source]*glass*.28,g=10+rgb[source+1]*glass*.34*tilt,b=25+rgb[source+2]*glass*.43*tilt;
        if(x<245){
          const bay=smooth((x+14)/44)*smooth((236-x)/54)*smooth((v+x*.17-322)/31);
          const flare=smooth((u-107)/22);
          const glow=exp(-((v+u*.217-416+2.7*sin(u*.072)+(chop-.5)*6)**2/(9+46*flare)));
          const strip=glow*smooth((u-71)/16)*smooth((162-u)/13);
          const pane=exp(-((u-144)**2/1640+(v-378)**2/326));
          const cyan=exp(-((u-171)**2/336+(v-362)**2/1010));
          const led=exp(-((u-199)**2/41+(v-357)**2/521));
          const side=exp(-((u-200)**2/156+(v-358)**2/654));
          const core=exp(-((u-74)**2/119+(v-400)**2/29));
          const post=exp(-((u-67)**2/23+(v-378)**2/728));
          const lamp=exp(-((u-14)**2/28+(v-395)**2/18))+
            exp(-((u-201)**2/31+(v-326)**2/12))+
            exp(-((u-171)**2/44+(v-342)**2/43))+
            exp(-((u-219)**2/17+(v-310)**2/12));
          // 横匾、竖灯与灯笼分别在水中断开；斜向波面只有迎光的一边会显出青色。
          const water=(.36+.34*swell+.63*chop)*(.21+.77*edge);
          const glint=water*smooth((wave+chop*.71-.72)*3.6);
          const cyanEdge=exp(-((v+u*.38-433)**2/18+(u-105)**2/2150));
          const amber=exp(-((u-65)**2/36+(v-381)**2/485));
          r+=glint*(amber*143+lamp*175+core*150+cyanEdge*27);
          g+=glint*(amber*82+lamp*96+core*48+cyanEdge*135+cyan*42);
          b+=glint*(amber*48+lamp*29+cyanEdge*151+cyan*47);
          r+=water*(14*bay+28*pane+4*cyan+71*post+263*strip+272*led+266*core+301*lamp);
          g+=water*(5*bay+23*pane+53*cyan+28*post+68*strip+95*side-68*led+79*core+117*lamp);
          b+=water*(7*bay+27*pane+53*cyan+17*post+76*strip+105*side-79*led+21*core+53*lamp);
          if(x<70){
            const rim=glow*edge*smooth((wave-.36)*2.9)*smooth((70-x)/11);
            r+=31*rim;g+=119*rim;b+=139*rim;
          }
        }else{
          const shore=exp(-((u-303)**2/438+(v-316)**2/28));
          const lantern=exp(-((u-306)**2/18+(v-375)**2/75))*smooth((wave-.53)*3.2);
          const haze=(1-smooth((y-262)/62))*(1-smooth((x-312)/102));
          g+=84*shore*edge+163*lantern+14*haze;b+=96*shore*edge+188*lantern+18*haze;
        }
        p[n]=r;p[n+1]=g;p[n+2]=b;
        p[n+3]=128+(l.wet-road.waterline[i])*18;
        continue;
      }
      if(still?road.waterline[i]===127:!road.pools[i]&&!road.gloss[i])continue;
      let wet=(id===5?road.thaw[i]:max(road.pools[i],road.rainGlass[i]*(id===3?.74:id===8?.64:.23)))/255;
      // 低洼处水面跨过石缝，远端映天光，檐下连成沿街渐窄的一带。
      if(still){
        const rim=noise(x*.067,y*.28)-.5;
        const hollow=id===1?
          1-((x-264)/61)**2-((y-304+rim*7)/18)**2:
          1-((x-48)/195)**2-((y+x*.34-388+rim*15)/31)**2;
        wet=max(smooth(wet*1.31),smooth((hollow+rim*.27)*3.2));
      }
      if(!wet)continue;
      let source=road.reflect[i]*4;
      if(id===8&&x<235){
        const u=max(0,round((x+3.4*(noise(x*.13,y*1.4)-.5))*scale));
        const v=round((598-.386*x-y+3.3*(noise(x*.096,y*.8)-.5))*scale);
        source=(v*X+u)*4;
      }
      const mirror=still?wet*(id===1&&x<211?.68:1):wet*(x<222||x>343?.91:id===9?.32:noon?.95:.85)*(.9+.1*sat((y-251)/100));
      const actual=rgb[source+3]/255*sat(((id===8?235:218)-x)/12+max(0,(x-299)/6));
      if(mirror<=.01)continue;
      const sky=sat((y-270)/124+(road.gloss[i]-91)/1280)*(id===1?.36:1);
      const cloud=id===1?1.05+.048*noise(x*.031,y*.113):.91+.12*noise(x*.031,y*.113)+.095*noise(x*.034,y*.74);
      let r=mix(mix(sr,l.mid[0],sky*.59)*cloud,rgb[source],actual);
      let g=mix(mix(sg,l.mid[1],sky*.59)*cloud,rgb[source+1],actual);
      let b=mix(mix(sb,l.mid[2],sky*.59)*cloud,rgb[source+2],actual);
      // 反射高亮在水里拉长，低于液面的石头还保留自己的纹理。
      if(id===5){
        const light=exp(-((x-169)**2/34+(y-342)**2/18))*l.inside;
        const ice=smooth((noise(x*.16,y*1.32)-.46)*3.1)*61;
        r+=ice+light*548;g+=ice+light*177;b+=ice+light*54;
      }
      if(id===3||id===8||id===9){
        const intensity=id===3?.48:id===8?.36:.07;
        const rough=road.gloss[i]/200,wave=noise(x*.11,y*1.15);
        const breaks=smooth((wave+rough*.52-.47)*2.1);
        const face=x<161?sat((x-51)/37)*sat((161-x)/13):0;
        const ripple=(wave-.5)*4.8;
        const reflectedY=y+ripple;
        // 横向的檐灯是一条细亮线，侧招纵向展开，窗内与灯笼各留独立的发光点。
        if(x<222){
          const dim=id===8?.53+.27*breaks:(.58+.47*breaks)*(1-face*.34);
          r*=dim;g*=dim;b*=dim;
          const pink=face*exp(-((reflectedY-410+x*.20)**2/23));
          const edge=exp(-((x-164-ripple)**2/169+(reflectedY-379)**2/350));
          const post=exp(-((x-199-ripple)**2/76+(y-355)**2/601));
          const lamp=exp(-((x-14-ripple)**2/21+(reflectedY-395)**2/19))+
            exp(-((x-202-ripple)**2/27+(reflectedY-325)**2/6))+
            exp(-((x-170-ripple)**2/51+(reflectedY-342)**2/33))+
            exp(-((x-78-ripple)**2/56+(reflectedY-387)**2/126));
          const f=(.23+1.07*breaks)*intensity;
          const light=(.85+.9*breaks)*lamp*(id===8?.3:l.inside+l.moon*.67);
          r+=f*(post*174+pink*250)+light*317;
          g+=f*(edge*122+post*7+pink*44)+light*125;
          b+=f*(edge*119+post*23+pink*88)+light*49;
        }else if(x>255&&x<351){
          const shore=exp(-((x-304)**2/410+(reflectedY-318)**2/31));
          g+=shore*breaks*intensity*130;b+=shore*breaks*intensity*145;
        }
      }
      const glare=actual*(l.neon+l.inside)*.105;
      r+=glare*r;g+=glare*g;b+=glare*b;
      p[n]=r;p[n+1]=g;p[n+2]=b;
      p[n+3]=255*mirror;
    }
    cache.bake.cursor=stop;
    if(stop<X*Y+road.pools.length)return;
    plate.putImageData(image,0,0);water.putImageData(pool,0,0);
    if(id===8){
      // 沿每盏檐灯自己的落脚点映到水里；远灯在透视中缩短。
      water.globalCompositeOperation='lighter';
      for(const [x,y,r] of bulbs){
        const foot=299-x*.193,reflectedY=2*foot-y-road.y0/scale;
        halo(water,x,reflectedY,r*.55,[255,121,34],.68,1.22);
        halo(water,x,reflectedY,r*.24,[255,208,111],.94,1.83);
      }
    }
    cache.bake=null;
    plates[id]={plate:plate.canvas,water:water.canvas};
    if(id===4){plates[id].flood=pool;plates[id].level=l.wet;}
    return plates[id];
  }

  function schooner(c,l){
    const fog=sat(l.fog/105),night=l.night,t=clock;
    const dark=hex(hue([76,49,33],[10,23,37],night));
    const col=hue([149,66,41],[30,40,59],night);
    const hem=hex(hue(col,[12,12,24],.33));
    const boatY=243+sin(t*1.52)*.85;
    c.save();c.translate(277+sin(t*.72)*1.5,boatY);c.rotate(sin(t*1.46)*.021);
    c.globalAlpha=(1-fog*.73)*(1-l.snow*.78);
    line(c,dark,.8,-26,-5,24,-3,27,-7);
    poly(c,dark,-24,-6,25,-5,18,0,-15,1);
    line(c,'#b38959',.8,-19,-4,20,-3);
    rect(c,-10,-10,17,5,dark);
    for(let i=0;i<4;i++)rect(c,-9+3.7*i,-9,2,1.8,'#da9a45');
    for(const [x,h,w] of [[-4,-48,19],[10,-38,12]]){
      line(c,dark,1,x,-5,x,h);
      line(c,hem,.5,x,h+3,-26,-6,x,-5,x+15,-7,x,h+2);
      for(let j=0;j<5;j++){
        const a=mix(h+4,-10,j/5),b=mix(h+4,-10,(j+1)/5);
        const edge=n=>x-w*(.55+sin(n*.53)*.39)+sin(t*2+n*.4)*.52;
        const tone=hex(hue(col,[237,171,79],(.14+.07*sin(j*.8))*(1-night)));
        const g=grad(c,x-w,a,x,a,hem,tone,hex(col));
        poly(c,g,x-1,a-1.6,edge(j),a+1,edge(j+1),b+1,x-1,b);
        line(c,hem,.54,x-1,b,edge(j+1),b+1);
      }
    }
    poly(c,hex(col),11,-33,24,-9,13,-8);
    line(c,hem,.65,9,-38,26,-6);
    if(s.raised>0){
      const y=-13-smooth(s.raised)*35;
      const flick=sin(t*5)*1.28;
      line(c,dark,.7,-4,y,-4,y-8);
      c.globalAlpha=1-fog*.45;
      poly(c,'#ff5e06',-4,y-10,4,y-9,15,y-10+flick,12,y-5+flick,15,y+flick,3,y-1,-4,y);
      line(c,'#ffb429',1.2,-3,y-9,4,y-8,13,y-9+flick);
      oval(c,1.4,y-5,1.8,1.72,'#ffdd84');
    }
    c.restore();
  }

  // 船灯位于远雾和近处雨丝之间。误触倒影或拨开浓雾后，从第一闪重新提示。
  function signal(c,l){
    const visible=l.night*(1-smooth((l.fog-65)/24));
    if(visible<.005)return;
    const x=273+sin(clock*.72)*1.5,y=217+sin(clock*1.52)*.85;
    const blink=s.flag?0:reduced?.68:smooth(1-min(abs(s.signal-.24),abs(s.signal-.75))/.21);
    const pulse=(.17+blink*(s.cue&&s.note ? .83 : s.cue===shipCue ? .43+.27*l.rain : .43-.19*l.weights[8]))*visible;
    c.save();c.globalCompositeOperation='lighter';
    halo(c,x,y,27,[255,128,26],pulse*.92);
    halo(c,x,y,10,[255,211,129],pulse);
    halo(c,x,y,19,[255,221,154],pulse*.86,.092);
    oval(c,x,y,1.35+blink*1.32,1.52+blink,rgba([255,246,198],.86*pulse+.18*visible));
    halo(c,x,244,10,[255,167,71],pulse*.56,.23);
    c.restore();
  }

  function harbour(c,l){
    const fog=l.fog/100,t=clock,rng=generator(493);
    rect(c,0,0,W,H,ramp(c,0,184,[hex(l.top),hex(l.mid),hex(l.low)]));
    c.save();
    c.globalAlpha=.135+.13*l.snow;
    c.drawImage(cache.cloud,-46+sin(t*.043)*32,-28,576,286);
    c.restore();
    for(let i=0;i<77;i++){
      const x=136+rng()*340,y=rng()*183;
      const a=l.night*(1-l.rain)*(.31+sin(t*2+i)*.15);
      const w=.3+rng()*.52,h=.31+rng()*.38;
      if(a>.04)oval(c,x,y,w,h,rgba([245,241,222],a));
    }
    const sunlight=hue(l.main,[255,245,219],.32);
    halo(c,l.x,l.y,145,sunlight,l.sun*.84);
    if(l.sun>.001){
      c.save();c.globalCompositeOperation='lighter';
      halo(c,l.x,l.y,44,sunlight,l.sun*.59);
      oval(c,l.x,l.y,11,11,rgba([255,247,205],l.sun*.97));
      c.restore();
    }
    const distant=hue(l.ambient,[7,22,44],.71);
    // 雾量不变时复用远山和海面底色。浪花、帆船、云和鸟始终独立运动。
    const coast=l.weights[l.id]===1&&drag?.k!=='fog'?cache.coast:c;
    if(coast===c||cache.coastId!==l.id||cache.coastFog!==fog){
      if(coast!==c){
        coast.clearRect(126,80,W-126,232);
        cache.coastId=l.id;cache.coastFog=fog;
      }
      for(let i=0;i<3;i++){
        const color=hue(distant,l.haze,sat(.64-.21*i+fog*.32));
        poly(coast,hex(color),...cache.hills[i]);
      }
      const sea=hue(distant,l.haze,.24+fog*.44);
      rect(coast,0,222,W,120,ramp(coast,222,68,[hex(hue(sea,l.haze,.78)),hex(sea),hex(distant)]));
    }
    if(coast!==c)c.drawImage(coast.canvas,126,80,W-126,232);
    cache.waves.forEach((waves,i)=>{
      const a=(.08+.08*sin(t*(1.1+i*.054)+i*4.34))*(1-fog*.53);
      c.fillStyle=rgba(i%3?l.haze:l.main,a);
      for(const [x,y,w,h,j] of waves)c.fillRect(x+sin(t*.48+j)*5,y,w,h);
    });
    halo(c,350,225,230,l.haze,.25+fog*.69,.21);
    halo(c,294,221,172,hue(l.haze,l.low,.28),.53,.21);
    halo(c,252,174,128,hue(l.low,[255,224,190],.52),l.sun*.34*(1-l.moon));
    for(let i=0;i<2;i++){
      const x=245+i*49+sin(t*.18+i)*48,y=142+i*9+cos(t*.32+i)*8;
      const a=sin(t*4.4+i*2)*2.1;
      const col=rgba(distant,.54*(1-l.rain-l.snow));
      curve(c,col,.82,x-5,y+a,x-2,y-2,x,y+1);
      curve(c,col,.82,x,y+1,x+1,y-2,x+4,y+a*.57);
    }
    // 远堤、靠泊线和帆影。
    line(c,rgba(distant,.65),1.2,186,244,252,242);
    for(let x=208;x<258;x+=12)line(c,rgba(distant,.77),1.4,x,243,x,251);
    schooner(c,l);
    halo(c,290,223,174,l.haze,fog*.73,.58);
  }

  function street(c,l){
    const {road,rain:wet}=cache;
    const y=road.y0/scale,h=H-y;
    // 单幕直接画到目标画布。只有过渡时才需要一张透明中间层来混合两种光照。
    const frame=l.weights[l.id]===1?c:cache.frame;
    let water;
    if(frame===c){
      const p=expose(c,l.id);
      frame.drawImage(p.plate,0,0,W,H);
      water=p.water;
    }else{
      frame.clearRect(0,0,W,H);
      wet.clearRect(0,0,W,h);
      frame.globalCompositeOperation=wet.globalCompositeOperation='lighter';
      l.weights.forEach((weight,i)=>{
        if(!weight)return;
        const p=expose(c,i);
        frame.globalAlpha=wet.globalAlpha=weight;
        frame.drawImage(p.plate,0,0,W,H);
        wet.drawImage(p.water,0,0,W,h);
      });
      frame.globalCompositeOperation=wet.globalCompositeOperation='source-over';
      wet.globalAlpha=frame.globalAlpha=1;
      water=wet.canvas;
    }
    const dawn=l.weights[0],dusk=l.weights[2],gold=l.weights[6],sun=l.weights[1]+gold,wind=sin(clock*1.25)*1.6;
    if(sun){
      frame.save();
      frame.beginPath();frame.moveTo(0,293);frame.lineTo(244,257);
      frame.lineTo(W,300);frame.lineTo(W,H);frame.lineTo(0,H);frame.closePath();frame.clip();
      frame.globalAlpha=.73*sun-.14*gold;
      frame.translate(-67+wind-68*gold+94*(1-sun),232+11*gold+35*(1-sun));
      frame.transform(1,wind*.002,.05*wind,1+.12*gold,0,0);
      frame.drawImage(cache.canopy,0,0);
      frame.restore();
      frame.save();
      frame.beginPath();frame.moveTo(0,23);frame.lineTo(154,89);
      frame.lineTo(154,240);frame.lineTo(0,254);frame.closePath();frame.clip();
      frame.globalAlpha=sun*.17;
      frame.transform(.89,.088,.12,.98,-183-32*(1-sun)+wind,21*sun);
      frame.drawImage(cache.shadow,0,0,W,H);
      frame.restore();
    }
    // 水面起伏只错开反射像，不扭曲台阶或窗框。
    const wetness=pow(l.wet/100,.58);
    frame.globalAlpha=wetness+wetness*(1-wetness)*(l.weights[1]+l.weights[8])*.93;
    if(reduced||l.rain<.01)frame.drawImage(water,sin(clock*1.7)*.23,y,W,h);
    else{
      const k=.27+l.rain*1.41;
      for(let j=y;j<H;){
        const step=j<307||j>=416?3:1;
        const d=(j-y)/h,v=clock*2-j*.85;
        const shift=(sin(v)+.83*sin(j*1.4+clock*3)+.79*sin(v*.43-j*.19))*k*d;
        const dy=l.rain*d*(sin(v*.78+j*1.5)+sin(j*3.47+clock*4))*.96;
        frame.drawImage(water,0,(j-y+dy)*scale,X,step*scale,shift,j,W,step);
        j+=step;
      }
    }
    if(!reduced&&(l.rain>.01||s.ripples.length)){
      // 折射只作用于每圈波峰，改变取样方向而保留下面的石纹。
      function ripple(px,py,r,u,k){
        if(r<1||py<y||py>H)return;
        frame.save();
        frame.beginPath();
        frame.ellipse(px,py,r+1.6,r*.25+.8,0,0,tau);
        frame.ellipse(px,py,max(0,r-1.6),max(0,r*.25-.75),0,0,tau);
        frame.clip('evenodd');
        frame.globalAlpha*=k*(1-u);
        const rx=r+2,ry=r*.25+1.5,dx=sin(u*8+px)*4,dy=2.2+1.3*cos(u*12);
        frame.drawImage(water,(px-rx+dx)*scale,(py-y-ry+dy)*scale,rx*4,ry*4,px-rx,py-ry,rx*2,ry*2);
        frame.restore();
      }
      if(l.rain>.01){
        const drops=generator(5731);
        for(let i=0;i<16;i++){
          const x=drops()*227,py=349+drops()*68-.15*x,u=(clock*(1+drops()*.86)+drops())%1;
          ripple(x,py,u*(11+drops()*18),u,l.rain);
        }
      }
      for(const r of s.ripples){
        ripple(r.x,r.y,r.t*55,r.t,1);
        ripple(r.x,r.y,(r.t-.11)*55,r.t,.72);
      }
    }
    if(l.spec&&l.wet>0){
      // 远处的反光靠近消失点，近处扫过更长的距离。树影按光源的相反方向横过石阶。
      const {beam,aperture,rays}=road;
      frame.globalCompositeOperation='lighter';
      for(const [material,id,spread,drift,origin] of rays){
        const strength=l.weights[id];
        if(!strength)continue;
        const angle=(l.x-weather[id].x)/145;
        if(road.angle!==angle||road.material!==material){
          beam.clearRect(0,0,W,h);
          beam.save();beam.transform(spread,0,drift+angle*.97,1,origin-250*spread+55*angle,0);
          beam.drawImage(aperture,0,0,W,h);beam.restore();
          beam.globalCompositeOperation='source-in';
          beam.drawImage(material,0,0,W,h);
          beam.globalCompositeOperation='source-over';
          road.angle=angle;road.material=material;
        }
        frame.globalAlpha=wetness*strength*(1+.86*(1-dawn-dusk-l.moon));
        frame.drawImage(beam.canvas,0,y,W,h);
      }
      frame.globalAlpha=wetness;
      frame.globalCompositeOperation='source-over';
    }
    if(dawn||sun||dusk){
      frame.save();
      const tilt=.40*sun+.28*gold-.25*(1-sun)-.21*dawn+dusk*(2.15*sun-.51);
      const reach=.33-.245*sun+.04*gold+.49*dawn+.46*dusk;
      frame.beginPath();frame.rect(0,269,W,H-269);frame.clip();
      if(dawn){
        frame.globalAlpha=.48*dawn;
        line(frame,'#071b31',3.3,332,269,471-147*sun,427);
        for(const x of [278,296,315,339,375]){
          const sy=250+(x-248)*.206;
          line(frame,'#132234',(x-248)*.055,x,sy,x+(x-231)*(.18-.38*sun),sy+(x-235)*(.21-.14*sun));
        }
      }
      frame.globalAlpha=sun*.52+dawn*.76+dusk*.59;
      frame.translate(421,290);frame.transform(.78+.46*dawn,.019,tilt,-reach,0,0);
      frame.drawImage(cache.shadow,-420+wind,-290,W,H);
      frame.restore();
    }
    if(l.moon>0){
      // 月升时从树根和灯座投出两条斜影，灯帽的影子停在靠岸的石板上。
      const sweep=smooth((l.moon-.24)/.7);
      frame.save();frame.beginPath();frame.rect(0,272,W,155);frame.clip();
      frame.globalCompositeOperation='multiply';
      frame.globalAlpha=.68*smooth(l.moon/.57);
      frame.translate(421,290);frame.transform(1.38,.03,1.53-2.67*sweep,-.79,0,0);
      frame.drawImage(cache.shadow,-420,-290,W,H);
      frame.restore();
      const direction=-1.24+2.10*sweep;
      frame.save();frame.translate(332,270);frame.transform(2,0,direction,1,0,0);
      frame.globalAlpha=.8*smooth(l.moon/.62);
      const shadow='#030a19';
      poly(frame,shadow,-.9,0,1.1,0,1.9,166,-1.85,166);
      curve(frame,shadow,2.1,0,128,-25,141,-25,103);
      poly(frame,shadow,-34,107,-31,101,-28,96,-22,96,-16,107,-21,112,-30,112);
      frame.restore();
    }
    frame.globalAlpha=1;
    if(frame!==c)c.drawImage(frame.canvas,0,0,W,H);
    // 让海风只晃动树梢外缘的叶子。
    const tips=cache.wind;
    const col=rgba(hue([86,104,41],[8,23,37],l.night*.92+l.snow*.37),.68);
    c.beginPath();
    for(let i=0;i<tips.length;i+=3){
      const [x,y,r,a]=tips[i],wind=sin(clock*1.76+x*.087)+sin(clock*2.7+y*.066);
      const dx=cos(a+wind*.32)*r,dy=sin(a+wind*.32)*r;
      const xx=x+wind*1.36;
      c.moveTo(xx-dx,y-dy);c.lineTo(xx+dy*.57,y-dx*.52);
      c.lineTo(xx+dx,y+dy);c.lineTo(xx-dy*.48,y+dx*.5);c.closePath();
    }
    c.fillStyle=col;c.fill();
  }

  function walker(c,l){
    const t=clock,d=sin(t*.19),x=219-16*d,y=266+d*6+sin(t*.9);
    const k=(y-231)/37,step=sin(t*5.3),turn=cos(t*.19)>0?-1:1;
    const dark=hex(hue([38,38,33],[8,14,27],l.night));
    const coat=hex(hue([67,69,55],[26,31,53],l.night));
    function body(){
      c.translate(x,y);c.scale(turn*k,k);
      const hip=-14-abs(step)*1.3;
      for(const j of [1,-1]){
        const fx=step*5*j,fy=-max(0,cos(t*5.3)*j)*2;
        line(c,dark,2.4,0,hip,fx*.47+1.6,-7.3,fx,fy,fx+1.7,fy);
      }
      const top=hip-12;
      poly(c,coat,-3.3,top,2.4,top-1,4,hip+3,-5,hip+4);
      line(c,rgba(l.main,.39),.72,2.4,top-1,4,hip+3);
      line(c,dark,1.9,-1,top+2,-1-step*2,top+7,2-step*4,top+11);
      line(c,dark,2,0,top,0,top-5);
      oval(c,.4,top-3.85,2.66,3.55,dark);
      oval(c,.7,top-5.22,4.25,.78,dark);
      line(c,'#aa7440',.7,2,top,-3.3,hip-1);
      box(c,-5,hip-4,5,5,.9,'#744626',dark,.6);
      if(l.rain>.01){
        c.save();c.globalAlpha*=l.rain;
        line(c,dark,.72,3,top+7,3,top-13);
        c.beginPath();c.moveTo(-9,top-8);
        c.quadraticCurveTo(2,top-21,15,top-8);c.closePath();c.fillStyle='#752b31';c.fill();
        curve(c,'#d85239',.68,-1,top-8,2,top-20,8,top-8);
        curve(c,'#f16963',.63,-9,top-8,2,top-21,15,top-8);c.restore();
      }
    }
    c.save();c.translate(0,y*2);c.scale(1,-1);
    c.globalAlpha=.22*l.wet/100;body();c.restore();
    oval(c,x,y,8*k,1.14*k,'#1b152080');
    c.save();body();c.restore();
  }

  function effects(c,l){
    const fog=l.fog/100,t=clock,blue=l.rain;
    c.save();c.globalCompositeOperation='lighter';
    const glow=l.weights[l.id]===1?cache.glow:c;
    if(glow===c||cache.glowId!==l.id){
      if(glow!==c){
        glow.clearRect(0,0,248,328);
        cache.glowId=l.id;
      }
      for(const [x,y,r] of bulbs)halo(glow,x,y,r,[255,109,47],l.inside*.72);
      halo(glow,168,113,44,[63,235,222],l.neon*.21+l.weights[8]*.35,2.32);
      halo(glow,144,167,84,[255,40,81],blue*.25,.57);
      halo(glow,124,186,71,[235,55,91],l.neon*.18,.28);
      halo(glow,24,179,73,[25,209,255],blue*.32,.24);
      halo(glow,167,102,36,[93,250,184],blue*.28,2.51);
      halo(glow,197,163,25,[255,19,91],l.neon*.28,1.93);
      halo(glow,81,224,97,[255,93,26],l.inside*.18);
      halo(glow,80,164,92,[251,130,50],l.inside*.3+l.weights[8]*.31,.29);
      halo(glow,82,290,92,[255,122,56],l.inside*.2,.2);
      halo(glow,63,283,117,[254,127,45],l.weights[8]*.32,.19);
    }
    if(glow!==c)c.drawImage(glow.canvas,0,0,248,328);
    for(const [x,y,r] of bulbs){
      const power=l.inside*(.96+.04*sin(t*4.2+x));
      halo(c,x,y,r*.33,[255,193,101],power*.79);
    }
    halo(c,l.x,l.y,92,hue([255,177,73],[139,182,251],l.moon),l.sun*.42);
    halo(c,l.x,l.y,28,[255,229,169],l.sun*.44);
    c.restore();

    const shop=smooth(-face),color=hue([255,202,128],[93,255,255],max(shop,blue));
    const lamps=l.night*(1-l.moon*.67);
    const lit=.08+lamps*.87+abs(face)*.57;
    const tx=300+92*max(0,face)+165*min(0,face),ty=278-34*abs(face);
    c.save();c.globalCompositeOperation='lighter';
    const sweep=abs(directions[s.look]-face);
    const cone=grad(c,307,167,tx,ty,rgba(color,.031*lit+.062*sweep),rgba(color,.015*lit+.037*sweep),rgba(color,.005*lit));
    for(const span of [23,34,47,63,79])poly(c,cone,302,165,312,166,tx+span,ty+3,tx-span,ty+5);
    halo(c,tx,ty,78,color,(.36-.21*shop)*lit,.29+.3*shop);
    halo(c,tx,ty,37,color,.15*lit*(1-shop),.21);
    if(shop>0){
      c.globalAlpha=shop*.68;
      c.drawImage(cache.spill,0,174,225,121);
      c.globalAlpha=shop;
      halo(c,175,264,75,[41,217,248],.23,.29);
      halo(c,132,226,91,[48,169,229],.26,.72);
      halo(c,153,279,63,[26,161,188],.26,.13);
      if(l.wet>1)halo(c,149,337,62,[29,172,209],l.wet*.0012,.22);
      c.globalAlpha=1;
    }
    halo(c,307,166,47,color,lit*.57);
    halo(c,307,166,16,color,lit*.92);
    halo(c,307,166,20,[255,246,199],lit*.47,.091);
    c.save();c.translate(307,165);c.rotate(-face*.68);
    poly(c,rgba([255,254,232],lit),-6,-1,6,-1,3,5,-3,5);
    if(sweep>.015)halo(c,0,10,18,color,min(.75,sweep*.9),2);
    c.restore();
    if(l.wet>1){
      // 只在湿石的灯源投影范围内闪动。细波越过灯笼、窗缘和两块招牌时分别拾取它们的色彩。
      const flicker=generator(49963),wet=l.wet*.01;
      for(const [x,y,w,h,tint,amp] of [
        [14,394,5,4,[255,210,139],l.inside],[77,389+blue*9,8,7,[255,104,39],l.inside],
        [115,387+blue*4,40,4,[255,53,92],l.neon],[163,376,12,10,[44,228,237],l.neon],
        [199,352,6,16,[255,47,83],l.neon],[171,342,6,7,[255,118,45],l.inside],
        [202,325,4,3,[255,143,67],l.inside],[222,310,4,2,[255,117,43],l.inside]
      ]){
        for(let i=0;i<14;i++){
          const phase=flicker()*tau,dx=(flicker()*2-1)*w,dy=(flicker()*2-1)*h;
          const u=t*(1.9+flicker()*5.2)+phase;
          const a=amp*wet*(.21+blue*.31)*smooth((sin(u)+.2)*.85);
          const stroke=.4+flicker()*.62,length=1+flicker()*4.6;
          if(a<.018)continue;
          const xx=x+dx+blue*sin(u*.51),yy=y+dy+(x===115?-dx*.19:0);
          const b=cache.road.waterline[(round(yy*scale)-cache.road.y0)*X+round(xx*scale)];
          const visible=1-blue*smooth((b-l.wet+6)/12);
          line(c,rgba(tint,a*visible),stroke,xx,yy,xx+length,yy+.27*sin(u));
        }
      }
      for(let j=0;j<21;j++){
        const a=sin(j*4+t*3),b=sin(j*1.83-t*4);
        const u=(1-abs(j-11)/13)*lit*l.wet*.008;
        line(c,rgba(color,u*.72),.63,304+a*4,362+j,307+5*b,362+j+.3);
      }
      halo(c,306,373,9,color,lit*l.wet*.002,2.87);
    }
    c.restore();
    // 体积散射随距离衰减，雾深时才盖到近景。
    const haze=hue(l.haze,l.low,l.sun*.58);
    halo(c,264,224,196,haze,.14+fog*.72,.88);
    halo(c,261,223,201,[220,225,230],l.snow*.78,.65);
    halo(c,212,204,194,[255,116,69],l.weights[2]*.34,.83);
    halo(c,238,193,179,[255,219,174],l.weights[0]*.37,.89);
    halo(c,248,203,159,[246,191,113],l.weights[6]*.25,.78);
    halo(c,254,252,131,haze,fog*.56,.27);
    if(l.weights[7]){
      const bank=l.weights[7]*fog;
      halo(c,69+sin(t*.61)*28,272,242,haze,bank*.54,.31);
      halo(c,402+sin(t*.48)*33,271,206,haze,bank*.53,.33);
    }
    if(fog>.52)rect(c,0,0,W,H,ramp(c,0,H,[rgba(haze,(fog-.52)*.85),rgba(haze,(fog-.52)*1.18),rgba(haze,(fog-.52)*.36)]));
    if(l.sun>.2){
      c.save();c.globalCompositeOperation='lighter';
      const sun=hue([253,173,85],[148,176,242],l.moon);
      for(const [x,y,spread] of [[97,313,23],[188,297,11],[223,318,7],[314,260,8],[332,278,15]]){
        const g=grad(c,l.x,l.y,x,y,rgba(sun,l.sun*.055),rgba(sun,l.sun*.023),rgba(sun,0));
        poly(c,g,l.x-2,l.y,l.x+2,l.y,x+spread,y,x-spread,y);
      }
      c.restore();
    }
    signal(c,l);
    const rng=generator(72923);
    if(l.snow||blue)cache.drops.forEach((drops,j)=>{
      const size=.13+(j+.5)/8;
      if(l.snow){
        c.beginPath();
        for(const [r,x,base,i] of drops){
          const xx=x+sin(t*(.37+r)+i)*13-8,y=(base+t*(18+r*41))%470-22;
          const radius=r*r*2+.38;
          c.moveTo(xx+radius,y);c.arc(xx,y,radius,0,tau);
          if(r>.89)halo(c,xx,y,radius*2.7,[250,252,255],l.snow*.58);
        }
        c.fillStyle=rgba([255,254,247],l.snow*(.68-size*.29));c.fill();
      }
      if(blue){
        c.beginPath();
        for(const [r,x,base] of drops){
          const y=(base+t*(285+r*187))%470-14,xx=x+18-y*.112;
          c.moveTo(xx,y);c.lineTo(xx-r*3.5,y+r*17.9);
        }
        c.lineWidth=.38+size*.43;c.strokeStyle=rgba([120,202,237],blue*(.12+size*.28));c.stroke();
      }
    });
    if(l.snow>.005){
      // 近景的雪花越过焦平面，保留低对比的光斑与更快的下落。
      for(let j=0;j<24;j++){
        const depth=rng(),phase=rng()*tau,drift=sin(t*(.52+depth*.39)+phase);
        const lane=j%3===0?84:j%3===1?418:240;
        const x=lane+(rng()-.5)*(j%3===2?315:j%3===1?46:116)+drift*(14+12*depth);
        const y=(j*20.55+rng()*37+t*(62+depth*38)+10*cos(t*.62+phase)+493)%493-33;
        const r=5+15*depth;
        const g=c.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,rgba([255,254,249],l.snow*(.84-.26*depth)));
        g.addColorStop(.28,rgba([252,252,255],l.snow*(.57-.14*depth)));
        g.addColorStop(.62,rgba([250,253,255],l.snow*.11));
        g.addColorStop(1,'#f8feff00');
        rect(c,x-r,y-r,2*r,2*r,g);
      }
    }
    for(let i=0;i<24&&blue>.02;i++){
      const u=(t*1.72+rng())%1,x=rng()*465,y=274+rng()*151,r=(y-238)*u*.118;
      oval(c,x,y,r+.3,r*.22+.1,null,rgba([107,173,212],(1-u)*.58*blue),.44);
      if(u<.19)line(c,rgba([200,220,230],blue*.34),.6,x,y,x+1,y-2.8);
    }
    for(const {x,y,t} of s.ripples){
      for(let i=0;i<3;i++){
        const r=max(0,(t-i*.11))*55;
        if(r>0)oval(c,x,y,r,r*.29,null,rgba([227,244,251],(.84-t)*.88),1.2-t);
      }
    }
    const vignette=c.createRadialGradient(251,218,122,236,211,329);
    vignette.addColorStop(0,'#00000000');vignette.addColorStop(1,'#080e1b4a');
    rect(c,0,0,W,H,vignette);
    if(s.cue&&s.cue!==fogCue){
      c.save();
      const f=reduced?1:smooth(hint/.25)*smooth((hintSpan-hint)/.12);
      c.globalAlpha=f*(s.cue===shipCue?l.night:1);
      const x=355,y=217,span=s.cue.length>4?43:35;
      const mast=273+sin(clock*.72)*1.5;
      line(c,'#f3d9a8',1.25,x-span+4,y,mast,192);
      oval(c,mast,192,2.1,2.1,'#ffde99');
      box(c,x-span,y-13,span*2,26,6,'#0c2131ee','#e8d1a2c2',.9);
      label(c,s.cue,x,y+.5,13.4,'#fff5d8',660,'center');
      c.restore();
    }
    // 升旗完成后，灯头两侧的弧箭头短暂提示下一步。点灯或换幕便收起。
    if(s.note===lampCue&&s.raised>.7){
      c.save();
      c.globalAlpha=reduced?1:smooth((s.raised-.7)/.3)*smooth(hint/.35);
      const dx=reduced?0:sin(t*5)*1.7;
      c.translate(307,166);
      for(const sign of [-1,1]){
        c.save();c.scale(sign,1);
        curve(c,'#eeffff',1.8,7,10,26+dx,8,21+dx,-3);
        poly(c,'#eeffff',17+dx,-7,26+dx,-5,19+dx,1);
        c.restore();
      }
      c.restore();
    }
  }

  function controls(c,l){
    const fg='#2a2821',muted='#706e61',rule='#bcb8a7',cream='#f5f2e8';
    // 色谱按下即选中，标题跟随画面中占比最大的那一幕。
    const visible=slide?l.weights.indexOf(max(...l.weights)):l.id;
    const preset=weather[visible],sm=13.1;
    rect(c,0,0,W,53,ramp(c,0,53,['#0d16259e','#1016244d','#0b152200']));
    c.save();c.translate(26,22);
    oval(c,0,0,7.2,7.2,null,'#fff8e4',.82);
    poly(c,'#fff8e4',-3,4,0,-10,3,-4,0,10);
    line(c,'#fff8e4',.8,-10,0,10,0);c.restore();
    label(c,'潮 埠 灯 谱',43,22,12.6,'#fffbee',670);
    label(c,String(visible+1).padStart(2,'0')+' / 10',128,22,12.4,'#fffbee',460);
    box(c,391,9,72,28,14,'#10203168','#fffff07a',.9);
    if(s.auto){
      rect(c,406,19,2.4,8,'#fff8dd');rect(c,411,19,2.4,8,'#fff8dd');
    }else poly(c,'#fff9ec',406,18,413,23,406,28);
    label(c,s.auto?'暂停':'巡游',422,23,13.4,'#fffbee',600);

    rect(c,0,H,W,640-H,cream);
    line(c,rule,.85,239,445,239,516);
    label(c,preset.en,23,458,24.6,fg,500,'left',printFont);
    label(c,preset.name,23,486,19.5,fg,760,'left',printFont);
    if(s.cue===fogCue){
      c.save();
      c.globalAlpha=reduced?1:smooth(hint/.25)*smooth((hintSpan-hint)/.11);
      box(c,23,500,164,24,6,'#943c22');
      label(c,'雾太浓，向左拖至 65%',105,512,13.6,'#fff7e2',640,'center');
      line(c,'#a6441d',1.8,154.65,524,154.65,534);
      poly(c,'#a6441d',151,532,158.3,532,154.65,538);
      c.restore();
    }else{
      const msg=visible!==l.id?'正在切换到'+weather[l.id].name:s.note||(s.flag?'已升橙旗，点船可收旗':value(l.id,'fog')>65?'雾遮远帆，向左拖低雾量':
        preset.night?'远帆闪两次，点船回信':preset.snow?'拖动湿度，对比雪地积水':'拖色谱换景，点岸灯转向');
      label(c,msg,24,513,13.8,s.note?'#974321':muted,530);
    }
    ['主光','天光','海雾'].forEach((word,i)=>{
      const y=455+i*26.6,col=hex([l.main,l.ambient,l.haze][i]);
      box(c,260,y-8.8,25.5,17.6,1.1,col,'#514c4330',.7);
      label(c,word,295,y,sm,muted,540);
      label(c,col.toUpperCase(),455,y,12.65,fg,530,'right','Menlo, monospace');
    });
    line(c,rule,.68,24,530,456,530);
    for(const k of ['fog','wet']){
      const x=railX(k),v=l[k],y=568;
      label(c,k==='fog'?'雾量':'湿度',x,547,13.1,fg,570);
      label(c,round(v)+'%',x+201,547,13,fg,550,'right','Menlo, monospace');
      line(c,'#ccc9bc',2.4,x,y,x+201,y);
      const xx=x+v*2.01;
      line(c,'#494c40',2.4,x,y,xx,y);
      if(k==='fog'&&v>65&&!s.flag){
        const cut=x+201*.65;
        line(c,'#b55228',2.6,cut,y,xx,y);
        label(c,'65%',cut,y-20,12,'#963917',620,'center','Menlo, monospace');
        poly(c,'#a6441d',cut-3.5,y-11,cut+3.5,y-11,cut,y-5);
        line(c,'#a6441d',1.6,cut,y-4,cut,y+4);
      }
      oval(c,xx,y,drag?.k===k?7.4:5.7,drag?.k===k?7.4:5.7,cream,fg,1.52);
      oval(c,xx,y,2.2,2.2,fg);
    }
    for(let i=0;i<10;i++){
      const x=trackX(i),y=609,w=weather[i],active=i===l.id;
      const col=ramp(c,y-13,26,[hex(w.top),hex(w.mid),hex(w.low)]);
      oval(c,x,y,active?13:10.8,active?13:10.8,col,'#61502645',.85);
      if(active)oval(c,x,y,16.75,16.75,null,fg,1.28);
      label(c,String(i+1).padStart(2,'0'),x,632,10.3,active?fg:muted,active?670:400,'center','Menlo, monospace');
    }
    if(s.time%1>.001&&s.time<9){
      const x=trackX(s.time);
      poly(c,fg,x-3.4,583,x+3.4,583,x,588);
    }
  }

  function draw(c){
    cache??=build(c);
    const l=lighting();
    c.save();
    c.lineJoin=c.lineCap='round';
    harbour(c,l);street(c,l);walker(c,l);effects(c,l);controls(c,l);
    c.restore();
    if(drag?.tracking){
      const next=s.time>drag.from?Math.ceil(s.time)+1:floor(s.time)-1;
      if(next>=0&&next<10&&!cache.plates[next])shade(c,next,78);
    }else if(!drag&&l.weights[l.id]===1){
      for(let j=1;j<10;j++){
        const next=wrap(l.id+j);
        if(!cache.plates[next]){shade(c,next,j===1?78:39);break;}
      }
    }
  }
  function replay(frame){
    function tap(x,y){
      down({id:1,x,y});up({id:1,x,y});
    }
    if(frame===0)tap(426,22);
    if(frame===702)tap(426,22);
    if(frame===759)tap(trackX(4),610);
    if(frame===819)tap(113,370);
    if(frame===879)tap(306,166);
    if(frame===943)tap(277,222);
    if(frame===1013)tap(trackX(9),610);
    return frame>=1104;
  }
  // 720 像素宽已能分辨湿石上的水纹，避免高密度屏幕在每次拖动时混合两张全分辨率光照图。
  return {maxDpr:1.5,get w(){return W;},get h(){return 640;},state:s,resize(){},draw,tick,down,move,up,blur,key,describe,replay,
    dispose(){cache=null;}};
}
