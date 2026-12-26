// An editable theme and six live examples. The inspector, comparison and CSS share one model.
function tokens(store, reduced=false){
  const orange='#FF681E', white='#FCFCFE', gray='#B2B4BE', fine='#FFFFFF1E';
  const face='"Helvetica Neue", "PingFang SC", "Microsoft YaHei", sans-serif';
  const mono='Menlo, Consolas, "PingFang SC", monospace';
  const names=['按钮','标签','分段','复选','单选','滑杆'];
  const parts=['Button','Chip','Segmented','Checkbox','Radio','Slider'];
  const tags=['全部','诗歌','随笔','旅行','科幻','摄影'],segments=['推荐','最近','热门'];
  const columns=['书名','作者'],orders=['升序','降序'];
  const disabledNotice='已禁用，切回可用后再试';
  const sizes=[18,16,14,13,12],radii=[0,4,8,12,999],gaps=[2,4,8,12,16];
  const initial={primary:'#1C1C1E',custom:'#FF5B0A',font:12,radius:8,gap:8,motion:150,outline:false};
  const s={page:'studio',mode:'light',selected:0,theme:{...initial},disabled:false,
    likes:0,tag:0,segment:0,checks:[true,false],radio:0,slider:32,
    editing:false,draft:'',error:'',note:'',undo:0,redo:0,saved:0};
  const swatches=()=>['#FFFFFF','#ECEBF5','#1C1C1E','#BFC1CF',s.theme.custom,'#A9DFD1','#0976F6','#FA3930'];
  const history=[],future=[];
  let small=false,w=1280,h=720,surface,input,paint,scene,previous,previousAge,returnPage='studio';
  let press,hovered='',focused='',noteTime=0,busy=0,age=1,feedback=0,feedbackId='',clock=0;
  let changed=[],highlight=0,previewTime=0;
  let tween,accent=s.theme.primary,radius=s.theme.radius,shade=0,slide=0,compare=0,pairSide=0;
  const smooth=u=>{const t=clamp(u,0,1);return t*t*(3-2*t);};
  const rgb=color=>[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
  const blend=(a,b,t)=>{
    if(t<=0||a===b)return a;
    if(t>=1)return b;
    const dest=rgb(b);
    return '#'+rgb(a).map((v,i)=>Math.round(mix(v,dest[i],t)).toString(16).padStart(2,'0')).join('');
  };
  function light(color){
    const [r,g,b]=rgb(color).map(v=>v<=10?v/3294.6:((v/255+.055)/1.055)**2.4);
    return .2126*r+.7152*g+.0722*b;
  }
  function palette(dark,primary=s.theme.primary){
    const paper=blend('#FFFFFF','#1B1C21',dark),ink=dark>.62?'#F6F6F8':'#17171B';
    const contrast=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    const bg=light(paper),lum=light(primary);
    const on=lum>.179?'#000000':'#FFFFFF';
    let readable=primary;
    for(let i=1;i<=20&&contrast(bg,light(readable))<4.5;i++)readable=blend(primary,ink,i/20);
    return {paper,ink,primary,on,readable,muted:blend(paper,ink,.64),rule:blend(paper,ink,.23),outline:blend(paper,ink,.52),
      track:blend(paper,ink,.1),edge:contrast(bg,lum)<1.6?blend(paper,ink,.57):primary};
  }

  // Every displayed line is taken from the actual downloadable stylesheet.
  function stylesheet(){
    const t=s.theme,mode=s.mode==='dark';
    function colors(dark){
      const p=palette(Number(dark));
      return ['  color-scheme: '+(dark?'dark':'light')+';',
        '  --surface: '+p.paper+';','  --ink: '+p.ink+';','  --track: '+p.track+';',
        '  --accent-ink: '+p.readable+';','  --edge: '+p.edge+';'];
    }
    const root=[':root {','  --primary: '+t.primary+';','  --on-primary: '+palette(0).on+';',
      '  --font: '+t.font+'px;','  --radius: '+t.radius+'px;','  --gap: '+t.gap+'px;',
      '  --press: '+t.motion+'ms;',...colors(mode),'}'];
    const examples=[
      ['.dusk :where(button) {','  background: '+(t.outline?'transparent':'var(--primary)')+';',
        '  color: var(--'+(t.outline?'accent-ink':'on-primary')+');','  border: 1px solid var(--edge);',
        '  border-radius: var(--radius);','  padding: .5em var(--gap);','}'],
      ['.dusk .chip {','  border-radius: var(--radius);','  padding: .35em var(--gap);','}',
        '.dusk .chip[aria-pressed="true"] {','  background: var(--ink);','  color: var(--surface);','}'],
      ['.dusk .segments {','  display: flex;','  border-radius: var(--radius);','  background: var(--track);','}',
        '.dusk .segments [aria-selected="true"] {','  background: var(--surface);','}'],
      ...['checkbox','radio','range'].map(type=>['.dusk input[type="'+type+'"] {','  accent-color: var(--primary);',
        '  font-size: var(--font);','  margin: 0;','  cursor: pointer;','}'])
    ];
    const lines=['/* Apply .dusk to a container. Set data-dusk="dark" or "light" to override the default. */',
      '/* Chips use .chip and aria-pressed. In .segments, mark one button with aria-selected. */',
      ...root,'','[data-dusk="light"] {',...colors(false),'}','','[data-dusk="dark"] {',...colors(true),'}','',
      '.dusk {','  color: var(--ink);','  background: var(--surface);','  font: var(--font) system-ui, sans-serif;','}',
      '.dusk .group { display: flex; flex-wrap: wrap; gap: var(--gap); }',
      '.dusk :is(button,input,.chip) { font: inherit; transition: transform var(--press); }',
      '.dusk .chip, .dusk .segments button { background: transparent; color: var(--ink); }',
      '.dusk .chip { border-color: color-mix(in srgb, var(--ink) 23%, var(--surface)); }',
      '.dusk .segments button { flex: 1; border: 0; }',
      '.dusk input:is([type="checkbox"],[type="radio"]) { width: 1.4em; height: 1.4em; }',
      '.dusk :enabled:active { transform: scale(.95); }',
      '.dusk :disabled { opacity: .43; }',
      '@media (prefers-reduced-motion: reduce) { .dusk { --press: 0ms; } .dusk :enabled:active { transform: none; } }','',
      ...examples.flatMap(lines=>[...lines,''])];
    return {root,examples,text:lines.join('\n')};
  }
  function notify(message){
    s.note=message;noteTime=message?2.3:0;
  }
  function output(which){
    if(!surface){notify('请在浏览器中导出');return;}
    const css=stylesheet().text;
    if(which==='copy'){
      const failed=()=>notify('剪贴板不可用，请下载 CSS');
      if(!globalThis.navigator?.clipboard?.writeText){failed();return;}
      navigator.clipboard.writeText(css).then(()=>notify('已复制 theme.css'),failed);
      return;
    }
    try{
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([css],{type:'text/css;charset=utf-8'}));
      a.download='theme.css';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
      s.saved++;notify('已生成 theme.css');
    }catch{notify('未能下载，请试试复制');}
  }
  function apply(next){
    const colorChange=accent!==next.primary;
    changed=Object.keys(next).filter(key=>s.theme[key]!==next[key]);
    highlight=changed.length&&s.page==='detail'?1.5:0;
    if(!reduced&&next.motion)previewTime=1.6;
    s.theme=next;s.undo=history.length;s.redo=future.length;
    const duration=reduced||!next.motion?0:(colorChange?.38:.23);
    tween=duration?{accent,radius,dt:0,duration}:null;
    if(!duration){accent=next.primary;radius=Math.min(32,next.radius);}
    notify('');
  }
  function edit(changes){
    const next={...s.theme,...changes};
    if(Object.keys(changes).every(k=>next[k]===s.theme[k]))return;
    history.push(s.theme);
    if(history.length>80)history.shift();
    future.length=0;apply(next);
  }
  function redrawMode(mode){
    if(mode===s.mode)return;
    pairSide=Number((mode==='pair'?s.mode:mode)==='dark');
    s.mode=mode;
    if(reduced||!s.theme.motion){shade=Number(mode==='dark');compare=Number(mode==='pair');}
  }
  function visit(page){
    if(s.page===page)return;
    // The negative interval belongs exclusively to the outgoing page, even on a quick reversal.
    if(age>=0){previous=s.page;previousAge=age;age=reduced?1.5:-.12;}
    s.page=page;focused=hovered='';highlight=0;
    if(page==='studio'&&!reduced&&s.theme.motion)previewTime=2.4;
    s.disabled=false;notify('');
  }
  function fillHex(){
    const value=s.draft.trim().replace(/^#/,'').toUpperCase();
    if(!/^[A-F0-9]{6}$/.test(value)){
      s.error='请输入六位色值，例如 FF5B0A';
      input?.focus({preventScroll:true});return;
    }
    s.editing=false;s.error='';
    if(input){input.hidden=true;surface.focus({preventScroll:true});}
    edit({primary:'#'+value,custom:'#'+value});
  }
  function activate(id){
    const [kind,param]=id.split(':'),i=+param;
    const sample=['like','clear','minus','tag','segment','check','radio','slider'].indexOf(kind);
    if(sample!==-1){
      s.selected=[0,0,0,1,2,3,4,5][sample];
      if(s.disabled){notify(disabledNotice);return;}
      feedbackId=id;feedback=reduced?0:s.theme.motion/1000;
      if(feedback)previewTime=1.6;
    }
    switch(kind){
      case 'like':s.likes=Math.min(999,s.likes+1);busy=reduced||!s.theme.motion?0:.46;break;
      case 'minus':s.likes=Math.max(0,s.likes-1);busy=0;break;
      case 'clear':s.likes=0;busy=0;break;
      case 'tag':s.tag=i;break;
      case 'segment':s.segment=i;if(reduced||!s.theme.motion)slide=i;break;
      case 'check':s.checks[i]=!s.checks[i];break;
      case 'radio':s.radio=i;break;
      case 'select':s.selected=i;if(s.mode==='pair')compare=1;break;
      case 'inspect':if(param!==undefined)s.selected=i;visit('detail');break;
      case 'list':visit('list');break;
      case 'home':visit('studio');break;
      case 'export':returnPage=s.page;visit('export');break;
      case 'back':visit(s.page==='export'?returnPage:'studio');break;
      case 'download':case 'copy':output(kind);break;
      case 'mode':redrawMode(param);break;
      case 'variant':edit({outline:!!i});break;
      case 'disabled':s.disabled=!!i;notify('');break;
      case 'color':edit({primary:swatches()[i]});break;
      case 'font':case 'radius':case 'gap':case 'motion':edit({[kind]:i});break;
      case 'undo':if(history.length){future.push(s.theme);apply(history.pop());}break;
      case 'redo':if(future.length){history.push(s.theme);apply(future.pop());}break;
      case 'reset':edit(initial);notify('已还原样式，保留试用记录');break;
      case 'hex':
        s.editing=true;s.draft=s.theme.primary.slice(1);s.error='';
        if(input){syncInput();input.focus({preventScroll:true});input.select();}
        break;
      case 'cancel':
        s.editing=false;s.error='';
        if(input){input.hidden=true;surface.focus({preventScroll:true});}
        break;
      case 'apply':fillHex();break;
    }
  }

  // Cache the still room and a downsampled blur. Rebuild once after the WebP decodes.
  function room(c){
    const photo=globalThis.tokensArt?.[0],ready=photo?.width>0&&photo?.height>0&&photo.complete!==false;
    if(!scene||scene.ready!==ready){
      const layer=(width,height)=>{
        const el=globalThis.OffscreenCanvas?new OffscreenCanvas(width,height):
          c.canvas.ownerDocument?.createElement('canvas')||new c.canvas.constructor(width,height);
        el.width=width;el.height=height;return el.getContext('2d');
      };
      const d=layer(w,h),blur=layer(w/4,h/4);
      if(ready){
        const scale=Math.max(w/photo.width,h/photo.height);
        d.drawImage(photo,small?-scale*photo.width*.128:0,(h-photo.height*scale)/2,photo.width*scale,photo.height*scale);
        d.fillStyle=ramp(d,0,h,['#00010AE0','#070510AF','#000009A5','#050308B8']);d.fillRect(0,0,w,h);
      }else{
        d.fillStyle=ramp(d,0,h,['#030611','#121C33','#191114']);d.fillRect(0,0,w,h);
        for(let i=0;i<62;i++){
          const y=h*(.41+.12*Math.sin(i*12.11)),x=i*w/62;
          d.fillStyle='#080C18';d.fillRect(x,y,w/62+1,h-y);
          for(let j=0;j<20;j++)if(Math.sin(i*17+j*26.35)>.68){
            d.fillStyle='#EAAA5840';d.fillRect(x+3,y+j*9+5,3,2);
          }
        }
        d.fillStyle='#07080D';for(const x of [.1,.28,.49,.73,.91])d.fillRect(w*x,0,16,h);
        d.fillStyle='#181216';d.fillRect(0,h*.84,w,h*.16);
      }
      blur.filter='blur(3px)';blur.drawImage(d.canvas,0,0,w/4,h/4);
      // Scatter the room's lamps and skylight through the frosted pane, once per background.
      if(ready&&!small){
        blur.filter='none';
        for(const [x,y,rx,ry,rgb,opacity] of [[85,344,245,129,'255,161,67',.22],[1166,244,231,173,'246,152,82',.16],
          [270,244,148,182,'94,152,217',.064],[584,366,125,167,'83,131,199',.066],[120,614,209,111,'221,138,55',.15]]){
          blur.save();blur.translate(x/4,y/4);blur.scale(rx/4,ry/4);
          const glow=blur.createRadialGradient(0,0,0,0,0,1);
          glow.addColorStop(0,'rgba('+rgb+','+opacity+')');glow.addColorStop(1,'rgba('+rgb+',0)');
          blur.fillStyle=glow;blur.fillRect(-1,-1,2,2);blur.restore();
        }
      }
      scene={ready,base:d.canvas,blur:blur.canvas};
    }
    c.drawImage(scene.base,0,0,w,h);
  }
  function glass(c,x,y,width,height,r=15){
    c.save();box(c,x,y,width,height,r);c.clip();c.drawImage(scene.blur,0,0,w,h);
    c.fillStyle=ramp(c,y,height,['#34333E37','#35343B39','#3936384F']);c.fillRect(x,y,width,height);
    c.restore();box(c,x+.5,y+.5,width-1,height-1,r,null,'#FFFFFF20');
  }
  const txt=(c,str,x,y,size,color=white,weight=500,align='left',type=face)=>label(c,str,x,y,size,color,weight,align,type);
  const mid=(c,str,x,y,size,color=white,weight=500,type=face)=>txt(c,str,x,y,size,color,weight,'center',type);
  function symbol(c,id,x,y,color,size=16){
    c.save();c.translate(x,y);c.scale(size/16,size/16);
    const line=(...p)=>path(c,p,color,1.45);
    if(id==='heart'){
      c.beginPath();c.moveTo(0,6);c.bezierCurveTo(-15,-4,-3,-9,0,-4);c.bezierCurveTo(3,-9,15,-4,0,6);
      c.strokeStyle=color;c.lineWidth=1.5;c.stroke();
    }else if(id==='tick')line(-4.8,0,-1.2,3.8,5.3,-4.1);
    else if(id==='go'){line(-5,5,5,-5);line(-3.4,-5,5,-5,5,3.4);}
    else if(id==='back')line(3,-5,-2,0,3,5);
    else if(id==='grid')for(const v of [-4,4])for(const u of [-4,4])box(c,u-2.6,v-2.6,5.2,5.2,1.3,null,color,1.25);
    else if(id==='undo'||id==='redo'){
      if(id==='redo')c.scale(-1,1);
      line(-2.5,-6,-6,-2.5,-2.5,1);
      c.beginPath();c.moveTo(-6,-2.5);c.lineTo(1,-2.5);c.bezierCurveTo(8,-2.5,8,5.5,1,5.5);c.lineTo(-2,5.5);
      c.strokeStyle=color;c.lineWidth=1.45;c.stroke();
    }else if(id==='pen'){line(-6,6,-5,2,3,-6,6,-3,-2,5,-6,6);line(1,-4,4,-1);}
    c.restore();
  }

  // Pass no context to collect the same targets for touch, keyboard and replay.
  function layout(c,page=s.page,time=1){
    const hits=[],t=s.theme;
    function zone(id,x,y,width,height,track){
      const b={id,x,y,w:width,h:height,track};
      hits.push(b);
      if(c&&focused===id)box(c,x-width/2+1,y-height/2+1,width-2,height-2,7,null,orange,2);
      return b;
    }
    function stage(delay,draw){
      if(!c){draw();return;}
      const u=smooth((time-delay)/.22);
      if(!u)return;
      c.save();c.globalAlpha*=u;c.translate(0,(1-u)*7);draw();c.restore();
    }
    const hot=id=>hovered===id||press?.target.id===id||focused===id;
    function action(id,text,x,y,width,height=36,style='text',icon='',size=14){
      zone(id,x,y,width,height);
      if(!c)return;
      const active=hot(id),fill=style==='solid',off=style==='off';
      const ink=off?'#FFFFFF55':fill?'#19191E':active||style==='strong'?white:gray;
      if(fill||active&&!off||style==='border')
        box(c,x-width/2+2,y-height/2+2,width-4,height-4,9,fill?active?'#FFDFCA':white:active?'#FFFFFF1B':'#FFFFFF0A',style==='border'?fine:null);
      if(icon)symbol(c,icon,x-(text?text.length*size/2+5:0),y,ink,16);
      if(text)mid(c,text,x+(icon?11:0),y,size,ink,fill?650:500);
    }
    function tabs(keys,values,x,y,width,height,selected,p){
      const step=width/keys.length;
      if(c)box(c,x,y-height/2,width,height,9,p?.track||'#FFFFFF10',p?null:fine);
      keys.forEach((id,i)=>{
        const cx=x+step*(i+.5),active=i===selected;
        zone(id,cx,y,step,Math.max(height,small?42:36));
        if(!c)return;
        if(active||hot(id))box(c,cx-step/2+3,y-height/2+3,step-6,height-6,7,
          active?p?.paper||'#FFFFFF29':p?.paper||'#FFFFFF12');
        mid(c,values[i],cx,y,small?14:13,active||hot(id)?p?.ink||white:p?.muted||gray,active?650:500);
      });
    }
    function heading(step,title,end,caption,x=67){
      if(!c)return;
      x=small?18:x;
      txt(c,step,x,small?22:55,small?12:13.5,orange,550,'left',mono);
      txt(c,title,x,small?54:92,small?24:35,white,650);
      const next=x+c.measureText(title).width;
      txt(c,end,next,small?54:92,small?24:35,orange,650);
      if(!small)txt(c,caption,x,131,18,gray,400);
    }
    function frame(x,y,width,height,title){
      if(!c)return;
      glass(c,x,y,width,height);
      const bar=small?46:38;
      for(let i=0;i<3;i++)oval(c,x+20+i*15,y+bar/2,4.4,4.4,'#FFFFFF34');
      txt(c,title,x+70,y+bar/2,13,gray,450,'left',mono);
      path(c,[x+1,y+bar-.5,x+width-1,y+bar-.5],fine);
    }
    function headingRow(title,tail,x,y,right){
      if(!c)return;
      txt(c,title,x,y,small?13:14,gray,500);
      if(tail)txt(c,tail,right,y,small?12:13,'#D6D6DC',450,'right',mono);
    }
    function editor(){
      const x=small?14:67,y=small?84:212,width=small?372:513,cy=y+(small?23:19);
      const a=small?28:90,b=small?211:334,column=small?161:218;
      const colorY=small?152:278,swatchY=small?194:318;
      stage(0,()=>{
        frame(x,y,width,small?337:427,'theme.css');
        action('undo','',small?192:315,cy,small?44:42,small?43:36,s.undo?'text':'off','undo');
        action('redo','',small?235:357,cy,42,small?43:36,s.redo?'text':'off','redo');
        action('reset','重置',small?284:425,cy,small?56:72,36);
        action('export','导出 CSS',small?346:521,cy,small?70:96,36,'strong','',small?13:14);
        headingRow('主题色',null,a,colorY);
        if(c)txt(c,'前景和描边随主色调整',a+53,colorY,small?11.5:12.5,'#C6C7CF',400);
        const hx=small?313:494,colors=swatches();
        const colorNames=['雪白','雾紫','墨黑','岩灰',t.custom===initial.custom?'橙红':'自定','薄荷','海蓝','朱红'];
        zone('hex',hx,colorY,116,small?40:32);
        if(c){
          if(hot('hex'))box(c,hx-58,colorY-15,116,30,7,'#FFFFFF15');
          txt(c,colorNames[colors.indexOf(t.primary)],hx-55,colorY,13,white,500,'right');
          txt(c,t.primary,hx-45,colorY,14,white,500,'left',mono);
          symbol(c,'pen',hx+36,colorY,gray,14);
        }
        colors.forEach((color,i)=>{
          const size=small?34:44,px=small?49.5+43*i:112+58.75*i;
          const id='color:'+i;
          zone(id,px,swatchY+(small?7:0),small?43:58,small?56:59);
          if(!c)return;
          const selected=t.primary===color&&colors.indexOf(color)===i;
          const d=size/2-(press?.target.id===id?1.5:0);
          box(c,px-d,swatchY-d,d*2,d*2,small?8:11,color,'#FFFFFF25');
          if(selected||hot(id))box(c,px-size/2-3.5,swatchY-size/2-3.5,size+7,size+7,small?11:14,null,selected?white:'#FFFFFF77',selected?1.6:1);
          if(selected)symbol(c,'tick',px,swatchY,light(color)>.179?'#18181B':white,small?16:18);
          mid(c,colorNames[i],px,small?223:357,small?11:12,selected?white:gray,selected?550:450);
        });
      });
      const row1=small?241:396,row2=small?332:512,offset=small?42:37;
      stage(.065,()=>{
        headingRow('字号',t.font+' px',a,row1,a+column);
        headingRow('圆角',t.radius===999?'胶囊':t.radius+' px',b,row1,b+column);
      });
      stage(.13,()=>{
        headingRow('间距',t.gap+' px',a,row2,a+column);
        headingRow('按压时长',t.motion+' ms',b,row2,b+column);
      });
      for(const [prop,choices,left,py] of [['font',sizes,a,row1+offset],['radius',radii,b,row1+offset],['gap',gaps,a,row2+offset]]){
        stage(prop==='gap'?.13:.065,()=>{
          const count=choices.length,step=column/count;
          choices.forEach((value,i)=>{
            const cx=left+(i+.5)*step,id=prop+':'+value,on=t[prop]===value;
            zone(id,cx,py,step,small?53:68);
            if(!c)return;
            const color=on?'#FF793D':hot(id)?white:'#E5E5EC';
            if(hot(id))box(c,cx-step/2+.5,py-22,step-1,44,8,'#FFFFFF10');
            if(prop==='font'){
              mid(c,'Aa',cx,py,(small?[22,19,17,15,13]:[29,23,19,16,13])[i],color,620);
            }else if(prop==='radius'){
              const d=small?10:13;
              if(value===999)box(c,cx-d-3,py-d*.8,d*2+6,d*1.6,20,null,color,1.7);
              else{
                c.beginPath();c.moveTo(cx-d,py+d);c.arcTo(cx-d,py-d,cx+d,py-d,value);
                c.lineTo(cx+d,py-d);c.strokeStyle=color;c.lineWidth=on?2.45:1.7;c.stroke();
              }
            }else{
              const width=value*(small?1.5:2.1);
              box(c,cx-width/2,py-13,width,26,Math.min(width/2,2.4),color);
            }
            if(!small)mid(c,value===999?'pill':String(value),cx,py+34,12,on?'#FF9561':gray,450,mono);
            else if(on)box(c,cx-7,py+21,14,2.5,2,orange);
          });
        });
      }
      stage(.13,()=>{
        const y=row2+offset,start=b+(small?50:76),end=b+column-6;
        zone('duration',(start+end)/2,y,end-start+26,48,[start,end]);
        zone('pulse',b+(small?16:26),y,small?38:60,48);
        if(!c)return;
        const f=t.motion/300,knobX=mix(start,end,f);
        const k=feedback&&t.motion?Math.sin(Math.PI*clamp(feedback*1000/t.motion,0,1)):0;
        const pulse=previewTime&&t.motion?Math.sin(previewTime*Math.PI/.8)**2:0;
        const bw=(small?32:55)*(1-.14*k-.04*pulse);
        box(c,b+(small?16:27)-bw/2,y-14+2*k,bw,28-4*k,8,blend(blend('#E7E7EF','#85848B',pulse),orange,k));
        path(c,[start,y,end,y],'#FFFFFF45',7);
        if(f)path(c,[start,y,knobX,y],'#D5D5DC',7);
        oval(c,knobX,y,hot('duration')?9:7.5,hot('duration')?9:7.5,white,'#00000023');
        if(!small)txt(c,'0',start-4,y+34,12,gray,450,'left',mono);
        if(!small)txt(c,'300',end+4,y+34,12,gray,450,'right',mono);
      });
    }

    // Only the affordance scales on press. Its hit area stays fixed throughout the gesture.
    function sample(index,cx,cy,width,height,p,detail=false){
      const f=t.font,space=t.gap,color=p?.primary;
      const ch=clamp(f+9+space*.6,22,36);
      const gap=Math.min(space,10);
      let active=false;
      function control(id,x,y,ww,hh,draw,track){
        zone(id,x,y,ww,hh,track);
        if(!c)return;
        const highlight=hot(id)&&!s.disabled;
        active||=highlight;
        const down=press?.target.id===id&&!s.disabled;
        const recoil=feedbackId===id&&feedback&&t.motion?feedback*1000/t.motion:0;
        c.save();
        if(!reduced&&t.motion&&(down||recoil)){
          const depth=index===1||index===3||index===4 ? .105 : .05;
          const scale=1-depth*(down?smooth((press.elapsed+.04)*1000/t.motion):clamp(recoil,0,1));
          c.translate(x,y);c.scale(scale,scale);c.translate(-x,-y);
        }
        draw(highlight);c.restore();
      }
      if(c){c.save();if(s.disabled)c.globalAlpha*=.43;}
      if(index===0){
        const bw=Math.min(width-16,3*f+2*space+26+(s.likes>=10?8:0)+(s.likes>=100?8:0));
        const hi=cy-(ch+gap)/2,lo=cy+(ch+gap)/2;
        const hitH=Math.min(height/2,ch+gap),hitY=Math.max(40,hitH);
        control('like',cx,cy-hitY/2,bw+10,hitY,over=>{
          const ink=t.outline?p.readable:p.on;
          const bg=t.outline?(over?p.track:p.paper):color;
          if(busy)c.globalAlpha*=.56+.15*smooth(busy/.46);
          box(c,cx-bw/2,hi-ch/2,bw,ch,radius,bg,p.edge,over?1.9:1);
          const text=busy?'记录中':'喜欢 '+s.likes;
          c.font='550 '+f+'px '+face;
          const a=cx-c.measureText(text).width/2+f*.67;
          if(busy>0){
            c.beginPath();c.arc(a-f*.9,hi,f*.41,clock*10,clock*10+4.8);c.strokeStyle=ink;c.lineWidth=1.65;c.stroke();
          }else symbol(c,'heart',a-f*.9,hi,ink,f);
          txt(c,text,a,hi,f,ink,550);
        });
        const step=Math.min((width-10)/2,2*f+space+15);
        for(let i=0;i<2;i++){
          const x=cx+(i-.5)*step;
          control(i?'minus':'clear',x,cy+hitY/2,step,hitY,over=>{
            if(!s.likes)c.globalAlpha*=.56;
            if(i||over)box(c,x-step/2+2,lo-ch/2,step-4,ch,radius,over?p.track:p.paper,i?p.rule:null);
            mid(c,i?'− 1':'清空',x,lo,f,p.readable,520);
          });
        }
      }else if(index===1){
        const cols=width<160&&f>=16?2:3,rows=6/cols;
        const slot=Math.min((width-8)/cols,Math.max(42,2*f+space+11)),step=Math.min(height/rows-3,ch+gap);
        tags.forEach((name,i)=>{
          const x=cx+(i%cols-(cols-1)/2)*slot,dy=Math.floor(i/cols)-(rows-1)/2,y=cy+dy*step;
          const zoneH=Math.max(40,step);
          control('tag:'+i,x,cy+dy*zoneH,slot,zoneH,over=>{
            const selected=s.tag===i,bw=slot-Math.min(space*.56,6),hh=Math.min(ch,step-3);
            box(c,x-bw/2,y-hh/2,bw,hh,radius,selected?p.ink:over?p.track:p.paper,selected?null:p.rule,.85);
            mid(c,name,x,y,f,selected?p.paper:p.ink,selected?600:450);
          });
        });
      }else if(index===2){
        const widthAll=Math.min(width-14,6*f+space*3+38),slot=widthAll/3;
        if(c){
          box(c,cx-widthAll/2,cy-ch/2-2,widthAll,ch+4,radius,p.track);
          const x=cx+(slide-1)*slot;
          c.save();c.shadowColor='#08081920';c.shadowBlur=3;c.shadowOffsetY=1;
          box(c,x-slot/2+2,cy-ch/2,slot-4,ch,radius,p.paper);c.restore();
        }
        segments.forEach((name,i)=>{
          const x=cx+(i-1)*slot;
          control('segment:'+i,x,cy,slot,Math.max(46,ch),over=>{
            mid(c,name,x,cy,f,over?p.readable:p.ink,s.segment===i?600:450);
          });
        });
      }else if(index===3||index===4){
        const step=clamp(f+space+21,44,62),d=f*.48+2.7;
        for(let i=0;i<2;i++){
          const x=cx+(i-.5)*step;
          const id=(index===3?'check:':'radio:')+i;
          control(id,x,cy+7,step,62,over=>{
            const ripple=feedbackId===id&&t.motion?clamp(feedback*1000/t.motion,0,1):0;
            if(over)oval(c,x,cy,d+6,d+6,p.track);
            if(ripple){
              c.save();c.globalAlpha*=ripple*.25;
              const r=d+4+7*(1-ripple);
              oval(c,x,cy,r,r,p.edge);c.restore();
            }
            const on=index===3?s.checks[i]:s.radio===i;
            mid(c,(index===3?columns:orders)[i],x,cy+d+14,Math.max(12,f*.8),on?p.ink:p.muted,on?600:450);
            if(index===3){
              // Keep a square silhouette even when buttons and chips become pills.
              box(c,x-d,cy-d,2*d,2*d,Math.min(radius*.4,d*.28),on?color:p.paper,on?p.edge:p.outline,1.45);
              if(on)symbol(c,'tick',x,cy,p.on,d*1.55*(1-.22*ripple));
            }else{
              oval(c,x,cy,d,d,p.paper,on?p.edge:p.outline,1.7);
              const dot=d*(.55-.24*ripple);
              if(on)oval(c,x,cy,dot,dot,p.edge);
            }
          });
        }
      }else{
        const len=width-Math.max(38,space*2+20),a=cx-len/2,b=cx+len/2,x=mix(a,b,s.slider/100);
        control('slider',cx,cy,len+36,54,over=>{
          path(c,[a,cy,b,cy],p.rule,2.7);
          if(s.slider)path(c,[a,cy,x,cy],p.edge,2.7);
          if(over)oval(c,x,cy,14,14,p.track);
          oval(c,x,cy,6.6,6.6,p.paper,p.edge,2);
          if(over||detail)mid(c,s.slider+'%',cx,cy+29,12,p.muted,500,mono);
        },[a,b]);
      }
      if(c)c.restore();
      return active;
    }
    function preview(){
      const x=small?14:673,y=small?483:259,width=small?372:487,height=small?354:341;
      const row=small?453:229,mode=s.mode;
      stage(.02,()=>{
        action('list','目录',x+(small?33:39),row,small?70:80,40,'text','grid');
        action('inspect',names[s.selected]+'详情',x+(small?119:155),row,small?100:122,40,'strong','go',small?13:14);
        const tw=small?186:209;
        tabs(['mode:light','mode:dark','mode:pair'],['浅色','深色','对照'],x+width-tw,row,tw,34,['light','dark','pair'].indexOf(mode));
      });
      const cols=small?2:3,gap=small?9:13,bw=(width-(cols-1)*gap)/cols,bh=small?112:164;
      const pairW=small?width:(width-13)/2,pairH=small?143:278;
      const open=c?compare:Number(mode==='pair');
      const current=s.selected;
      // The selected card travels to its own light or dark pane. Keep its title pinned to the corner.
      function card(i,side,progress,alpha=1){
        const px=mix(x+i%cols*(bw+gap),x+(small?0:side*(pairW+13)),progress);
        const py=mix(y+Math.floor(i/cols)*(bh+gap),y+(small?side*152:0),progress);
        const cw=mix(bw,pairW,progress),ch=mix(bh,pairH,progress),id='select:'+i;
        const p=palette(open?side:shade,accent);
        const offset=mix(small?6:i===1&&t.font>=16?7:0,9,progress);
        if(!progress)zone(id,px+cw/2,py+ch/2,cw,ch);
        if(c){
          c.save();c.globalAlpha*=alpha;
          const lift=Math.sin(progress*Math.PI);
          c.save();
          if(lift>.01){
            c.shadowColor='#00000070';c.shadowBlur=15*lift;c.shadowOffsetY=6*lift;
          }
          box(c,px,py-7*lift,cw,ch,10,p.paper,lift>.01?'rgba(255,131,75,'+(.78*lift)+')':'#FFFFFF33',1+lift);
          c.restore();c.translate(0,-7*lift);
        }
        const over=sample(i,px+cw/2,py+ch/2+offset,cw,ch-33*progress,p,progress>.6);
        if(!c)return;
        const selected=i===current,focus=over||!progress&&hot(id);
        if(!progress&&focus)box(c,px+1,py+1,cw-2,ch-2,10,null,'#FF763880',2);
        if(selected||small||focus){
          const cy=py+(small?13:16)+progress*4,left=px+(small?10:13);
          if(selected)oval(c,left+3,cy,3,3,orange);
          txt(c,names[i],left+(selected?12:0),cy,12,selected?p.ink:p.muted,selected?600:450);
          if(progress>.32){
            c.globalAlpha*=smooth((progress-.32)/.68);
            txt(c,side?'深色':'浅色',px+cw-15,cy,13,p.muted,500,'right');
          }
        }
        c.restore();
      }
      if(open<1){
        for(let i=0;i<6;i++)if(!open||i!==current)stage(.05+.065*i,()=>{
          if(open<.53)card(i,pairSide,0,1-smooth(open/.53));
        });
      }
      if(open>0)stage(.06,()=>{
        if(open===1){card(current,0,1);card(current,1,1);}
        else{
          // Both versions leave the selected tile. The opposite theme separates behind it.
          if(open>.15)card(current,1-pairSide,smooth((open-.15)/.85),smooth((open-.15)/.4));
          card(current,pairSide,smooth(open/.83));
        }
        if(c){c.save();c.globalAlpha*=smooth((open-.25)/.35);}
        tabs(names.map((_,i)=>'select:'+i),names,x,y+height-21,width,40,current);
        if(c)c.restore();
      });
    }

    function code(lines,x,y,width,height,step){
      frame(x,y,width,height,'theme.css');
      if(!c)return;
      const fs=small?12.4:17,exporting=page==='export';
      const properties={primary:'primary',font:'font',radius:'radius',gap:'gap',press:'motion'};
      const changes=Object.values(properties).filter(key=>t[key]!==initial[key]).length+Number(t.outline!==initial.outline);
      const reveal={primary:.12,font:.225,radius:.31,gap:.395,press:.48,'on-primary':.55,'accent-ink':.67,edge:.79};
      if(!exporting){
        const bx=x+(small?154:184),by=y+(small?23:19);
        box(c,bx,by-6,12,12,3,t.primary,'#FFFFFF55');
        txt(c,t.primary,bx+19,by,small?12:14,white,500,'left',mono);
        if(s.selected===0)txt(c,t.outline?'描边':'实心',bx+(small?78:94),by,small?12:14,gray);
      }else{
        txt(c,'手动修改 '+changes+' 项',x+width-21,y+(small?23:19),13,changes?'#FFAE7F':gray,500,'right');
      }
      lines.forEach((line,i)=>{
        let left=x+(small?17:25);
        const midY=y+(small?60:61)+i*step;
        const variable=line.match(/--([a-z-]+):/)?.[1],prop=properties[variable];
        const linked=exporting&&['on-primary','accent-ink','edge'].includes(variable);
        const variant=s.selected===0&&/^  (?:background|color):/.test(line);
        const mark=exporting?linked||prop&&t[prop]!==initial[prop]:
          highlight&&(changed.includes(prop)||variant&&changed.includes('outline')||small&&i===0&&changed.includes('font'));
        c.save();
        if(exporting)c.globalAlpha*=smooth((time-.06-i*(changes?.024:.012))/.15);
        if(mark){
          c.save();
          const elapsed=exporting&&changes?time-reveal[variable]:1;
          const pulse=Math.sin(Math.PI*clamp(elapsed/.34,0,1))**2;
          c.globalAlpha*=smooth(elapsed/.125);
          if(!exporting&&!reduced)c.globalAlpha*=smooth(highlight/.42);
          if(linked&&t.primary===initial.primary)c.globalAlpha*=.68;
          box(c,x+9,midY-step*.47,width-18,step*.94,4,linked?'#5DB6BD1B':exporting?'#FF965916':'#FF96592B');
          if(pulse>.001){
            c.save();c.globalAlpha*=pulse;
            box(c,x+9,midY-step*.47,width-18,step*.94,4,linked?'#51C7CE47':'#FE86334D');c.restore();
          }
          box(c,x+9,midY-step*.42,2.7+2*pulse,step*.84,2,linked?'#7AD1D4':orange);
          if(exporting)txt(c,linked?'随主色':'原 '+initial[prop]+(prop==='primary'?'':prop==='motion'?'ms':'px'),
            x+width-19,midY,small?11.5:13,linked?'#97DFE1':'#FFD2B4',450,'right',mono);
          c.restore();
        }
        for(const word of line.split(/(#[\dA-Fa-f]{6}|--[\w-]+|\d+(?:px|ms)|[{};():]|^\.[\w.-]+|var\b)/g)){
          if(!word)continue;
          const color=word.startsWith('--')?'#ADBEFC':/^(var|:|\.|root)/.test(word)?'#FFAC79':
            /^[#\d]/.test(word)?'#ADE4C2':word.trim()&&/^[\s\w-]+$/.test(word)?'#D3BFFA':'#EBE9F2';
          txt(c,word,left,midY,fs,color,450,'left',mono);left+=c.measureText(word).width;
        }
        c.restore();
      });
    }
    function detail(){
      const i=s.selected,p=palette(shade,accent),pageCSS=stylesheet();
      stage(0,()=>{
        heading('02  ·  组件试用',names[i]+'  ',parts[i],'试按右侧大样，查看当前组件的样式。',80);
        if(small)action('back','返回',346,29,78,43,'strong','back');
      });
      stage(.04,()=>{
        const rules=pageCSS.examples[i];
        const lines=small?[':root {'+pageCSS.root[1]+pageCSS.root[3]+' }',...rules]:
          [':root {',pageCSS.root[1],pageCSS.root[3],'}',...rules];
        const left=small?14:80,top=small?84:254;
        code(lines,left,top,small?372:694,small?221:319,small?18.4:Math.min(23.4,235/(lines.length-1)));
        action('export','导出 CSS',small?328:702,top+(small?23:19),small?104:126,36,'strong','go',13);
        if(!small){
          action('back','返回样式台',154,629,158,42,'strong','back');
          action('list','组件目录',716,629,124,42,'text','grid');
        }
      });
      stage(.08,()=>{
        const x=small?14:907,y=small?319:103,bw=small?372:232,bh=small?518:466,
          top=y+(small?0:25),cx=x+bw/2,pad=small?21:12,inner=bw-2*pad,nav=small?y+52:top+43;
        if(c){
          c.save();c.shadowColor='#08081277';c.shadowBlur=22;c.shadowOffsetY=6;
          box(c,x-4,top-4,bw+8,bh+8,small?22:39,'#232326','#ffffff5e',1.5);c.restore();
          box(c,x,top,bw,bh,small?19:35,p.paper,'#121215');
          box(c,cx-37,top+5,74,20,12,'#030304');
          txt(c,'20:42',x+28,top+16,11,p.ink,650);
          for(let j=0;j<4;j++)box(c,x+bw-65+j*3.5,top+18-j*1.6,2.4,2.6+j*1.6,1,p.ink);
          box(c,x+bw-46,top+13,18,8,2,null,p.ink,.75);box(c,x+bw-44.5,top+14.5,12,5,1.3,p.ink);
          txt(c,names[i]+'  /  '+parts[i],x+pad,nav,small?15:13.6,p.ink,650);
          box(c,x+pad,y+(small?78:90),inner,small?126:108,11,p.paper,p.rule);
          txt(c,'主题色',x+pad,y+230,13,p.muted);
          txt(c,t.primary,x+bw-pad,y+230,13,p.ink,500,'right',mono);
          box(c,cx-43,top+bh-11,86,3.8,3,p.ink);
        }
        for(const side of [-1,1]){
          const id='select:'+((i+side+6)%6),cx=x+bw-pad+(side<0?-57:-13);
          zone(id,cx,nav,42,42);
          if(c){
            c.save();c.translate(cx,nav);c.scale(-side,1);
            if(hot(id))box(c,-15,-15,30,30,8,p.track);
            symbol(c,'back',0,0,p.ink,17);c.restore();
          }
        }
        sample(i,cx,y+141,inner-12,small?122:102,p,true);
        if(c&&s.disabled&&s.note===disabledNotice){
          const cy=y+(small?217:213);
          box(c,cx-90,cy-10,180,20,6,shade>.62?'#583820':'#FFF0E1');
          mid(c,disabledNotice,cx,cy,12,shade>.62?'#FFD9B2':'#94380B',550);
        }
        const colors=swatches(),indexes=[2,4,5,6,7];
        indexes.forEach((idx,j)=>{
          const left=x+pad+inner*(j+.5)/indexes.length,color=colors[idx],id='color:'+idx;
          zone(id,left,y+266,inner/indexes.length,48);
          if(c){
            box(c,left-15,y+251,30,30,8,color,p.rule);
            if(t.primary===color||hot(id))box(c,left-18.5,y+247.5,37,37,10,null,p.ink,1.45);
            if(t.primary===color)symbol(c,'tick',left,y+266,light(color)>.179?'#070709':white,16);
          }
        });
        if(c)txt(c,i===0?'按钮样式':'字号',x+pad,y+306,13,p.muted);
        if(i===0)tabs(['variant:0','variant:1'],['实心','描边'],x+pad,y+338,inner,37,Number(t.outline),p);
        else tabs(sizes.map(v=>'font:'+v),sizes,x+pad,y+338,inner,37,sizes.indexOf(t.font),p);
        if(c){
          txt(c,'状态',x+pad,y+395,14,p.ink);
          txt(c,'外观',x+pad,y+452,14,p.ink);
        }
        tabs(['disabled:0','disabled:1'],['可用','禁用'],x+pad+62,y+395,inner-62,37,Number(s.disabled),p);
        tabs(['mode:light','mode:dark'],['浅色','深色'],x+pad+62,y+452,inner-62,37,Number(s.mode==='dark'),p);
      });
    }
    function directory(){
      stage(0,()=>{
        heading('03  ·  组件目录','试用 ', '6 个组件','直接试用下方控件，点组件名查看 CSS。');
        action('home',small?'返回':'返回样式台',small?340:1090,small?28:94,small?88:144,42,'border','back');
      });
      const cols=small?2:3,bw=small?171:337,p=palette(1,accent);
      p.outline='#CACBD5';p.rule='#737784';p.muted='#D7D8E0';
      if(p.edge!==accent)p.edge=white;
      if(p.readable!==accent)p.readable=white;
      const values=['喜欢 '+s.likes,tags[s.tag],segments[s.segment],s.checks.filter(Boolean).length+' / 2',
        orders[s.radio],s.slider+'%'];
      parts.forEach((name,i)=>{
        const col=i%cols,row=Math.floor(i/cols);
        const x=small?18+col*191:67+col*392,y=small?95+row*242:179+row*223;
        const id='inspect:'+i,delay=.04+.067*col+.055*row;
        stage(delay,()=>{
          zone(id,x+bw/2,y+39,bw,78);
          if(!c)return;
          if(hot(id))box(c,x-4,y,bw+8,78,10,'#FFFFFF10');
          path(c,[x,y,x+bw,y],hot(id)?'#FF925E99':'#FFFFFF38');
          txt(c,'0'+(i+1)+'  /  '+names[i],x,y+21,13,orange,550,'left',mono);
          txt(c,values[i],x+bw-4,y+21,small?13:15,white,550,'right');
          txt(c,name,x,y+55,small?21:29,white,620);
          symbol(c,'go',x+bw-12,y+54,hot(id)?orange:white,17);
        });
        stage(delay+.085,()=>{
          const cy=y+(small?150:143);
          if(c){
            glass(c,x,cy-57,bw,114,12);
            if(i===s.selected)box(c,x+.5,cy-56.5,bw-1,113,12,null,'#FFFFFF30');
          }
          sample(i,x+bw/2,cy,Math.min(bw,249),108,p);
        });
      });
    }
    function exportView(){
      const {root}=stylesheet();
      stage(0,()=>{
        heading('01  ·  主题导出','导出 ', 'theme.css','包含深浅两套颜色和六个组件的样式。',80);
        action('back','返回',small?345:1112,small?29:92,92,42,'border','back');
      });
      stage(.03,()=>code(root,small?14:80,small?84:205,small?372:708,small?386:428,small?23:25.5));
      stage(.16,()=>{
        const x=small?14:826,y=small?483:213,width=372,height=small?353:420;
        frame(x,y,width,height,'data-dusk');
        if(c){
          const a=x+20,b=x+width-20,headerY=y+(small?72:79),modes=[palette(0),palette(1)];
          txt(c,'颜色变量',a,headerY,14,white,550);
          txt(c,t.outline?'按钮 · 描边':'按钮 · 实心',b,y+(small?23:19),13,t.outline?'#FFAE7F':gray,500,'right');
          modes.forEach((p,i)=>{
            const cx=x+173+115*i;
            box(c,cx-47,headerY-15,94,30,7,p.paper,'#FFFFFF33');
            mid(c,i?'深色':'浅色',cx,headerY,14,p.ink,600);
          });
          const props=['paper','ink','track','readable','edge'];
          ['--surface','--ink','--track','--accent-ink','--edge'].forEach((name,i)=>{
            const cy=y+(small?110:124)+i*(small?28:32);
            c.save();
            const linked=i>=3,follow=t.primary!==initial.primary;
            const delay=follow?(linked?.76+(i-3)*.12:.305+i*.085):.2+i*.032;
            c.globalAlpha*=smooth((time-delay)/.15);
            if(linked){
              box(c,x+10,cy-12,width-20,24,5,'#5DB6BD18');
              const pulse=follow?Math.sin(Math.PI*clamp((time-delay)/.39,0,1))**2:0;
              if(pulse>.001){
                c.save();c.globalAlpha*=pulse;
                box(c,x+10,cy-12,width-20,24,5,'#51C7CE47');c.restore();
              }
              box(c,x+10,cy-10,2.5+2*pulse,20,2,'#7AD1D4');
            }
            txt(c,name,a,cy,12.5,linked?'#97DFE1':gray,450,'left',mono);
            modes.forEach((p,j)=>{
              const cx=x+173+115*j,value=p[props[i]];
              box(c,cx-44,cy-7,14,14,4,value,'#FFFFFF44');
              txt(c,value,cx-23,cy,13.2,white,450,'left',mono);
            });
            c.restore();
          });
          path(c,[a,y+height-(small?89:102),b,y+height-(small?89:102)],fine);
          if(!small)txt(c,'在容器上添加 .dusk 即可使用。',a,y+289,14,gray);
        }
        action('copy','复制 CSS',x+99,y+height-53,148,48,'border');
        action('download','下载 CSS',x+268,y+height-53,152,48,'solid');
      });
    }
    if(page==='studio'){
      stage(0,()=>heading('04  ·  暮色样式台','六个组件，一份 ','theme.css','点选色样，调整字形与间距，再试试右侧的组件。'));
      editor();preview();
    }else if(page==='detail')detail();
    else if(page==='list')directory();
    else exportView();
    if(s.editing&&page===s.page){
      hits.length=0;
      const x=small?20:143,y=small?148:264,width=360;
      if(c){
        c.fillStyle='#02020877';c.fillRect(0,0,w,h);
        box(c,x,y,width,208,16,'#22232D','#FFFFFF37');
        txt(c,'自定主题色',x+22,y+29,17,white,600);
        box(c,x+22,y+52,width-44,49,9,'#171821',s.error?'#FF8667':'#F7F7FAC0');
        txt(c,'#',x+34,y+76,19,gray,450,'left',mono);
        if(!input)txt(c,s.draft,x+55,y+76,18,white,500,'left',mono);
        txt(c,s.error||'填入六位十六进制颜色',x+23,y+124,14,s.error?'#FFA18D':gray);
      }
      zone('input',x+180,y+76,316,49);
      action('cancel','取消',x+95,y+171,146,44,'border');
      action('apply','应用',x+264,y+171,146,44,'solid');
    }
    return hits;
  }
  function draw(c){
    c.save();room(c);
    if(age<0){
      c.save();c.globalAlpha=smooth(-age/.12);layout(c,previous,previousAge);c.restore();
    }else layout(c,s.page,age);
    if(s.note&&s.note!==disabledNotice){
      c.font='500 14px '+face;
      const width=c.measureText(s.note).width+44,y=small?81:668;
      box(c,(w-width)/2,y-19,width,38,19,'#22212AF5','#FFFFFF36');
      mid(c,s.note,w/2,y,14,white);
    }
    c.restore();
  }

  function hit(p){
    return layout(null).reverse().find(b=>Math.abs(p.x-b.x)<=b.w/2&&Math.abs(p.y-b.y)<=b.h/2);
  }
  function hover(p){
    hovered=p?hit(p)?.id||'':'';
    if(surface)surface.style.cursor=['slider','duration'].includes(hovered)?'ew-resize':hovered?'pointer':'default';
    return true;
  }
  function down(p){
    if(press)return false;
    focused=hovered='';
    const target=hit(p);
    if(!target){
      if(s.editing)activate('cancel');
      return true;
    }
    press={id:p.id,target,origin:s.theme,slider:s.slider,selected:s.selected,elapsed:0};
    if(target.track)move(p);
    return true;
  }
  function move(p){
    if(!press||p.id!==press.id)return false;
    const {target:b}=press;
    if(b.track){
      const [a,z]=b.track,f=clamp((p.x-a)/(z-a),0,1);
      if(b.id==='slider'){
        s.selected=5;
        if(!s.disabled)s.slider=Math.round(100*f);
      }else s.theme={...s.theme,motion:Math.round(f*30)*10};
    }else{
      const k=b.id.split(':')[0];
      if(['color','font','radius','gap'].includes(k)){
        const candidate=hit(p);
        if(candidate?.id.startsWith(k+':')){
          const value=+candidate.id.split(':')[1];
          const next=k==='color'?{primary:swatches()[value]}:{[k]:value};
          if(Object.keys(next).some(key=>next[key]!==s.theme[key]))apply({...s.theme,...next});
          press.preview=true;
        }
      }
    }
    return true;
  }
  function up(p,cancelled=false){
    if(!press||p.id!==press.id)return false;
    const {target:b,origin,slider,selected}=press;
    if(!cancelled&&p.x!==undefined&&b.track)move(p);
    const preview=press.preview;press=null;
    if(cancelled){
      if(origin!==s.theme)apply(origin);
      s.slider=slider;s.selected=selected;return true;
    }
    if(b.id==='slider'){
      if(s.disabled)notify(disabledNotice);
    }else if(preview||b.id==='duration'){
      const value=s.theme;
      s.theme=origin;edit(value);
      if(b.id==='duration'){feedbackId='pulse';feedback=reduced?0:s.theme.motion/1000;}
    }else if(p.x!==undefined&&hit(p)?.id===b.id){
      if(b.id==='pulse'){feedbackId='pulse';feedback=reduced?0:s.theme.motion/1000;}
      else if(b.id==='input')input?.focus({preventScroll:true});
      else activate(b.id);
    }
    return true;
  }
  function blur(){
    if(press)up({id:press.id},true);
    hovered='';return true;
  }
  function resize(width){
    if(small!==(width<660)){
      blur();small=width<660;w=small?400:1280;h=small?852:720;scene=null;
    }
    syncInput();
  }
  function key(k,repeat=false,e={}){
    const lower=k.toLowerCase(),mod=e.ctrlKey||e.metaKey;
    if(s.editing){
      if(k==='Escape')activate('cancel');
      else if(k==='Enter')activate('apply');
      else{
        if(k==='Backspace')s.draft=s.draft.slice(0,-1);
        else if(k==='Delete'||mod&&lower==='a')s.draft='';
        else if(k.length===1&&!mod&&s.draft.length<7)s.draft+=k;
        else return false;
        s.error='';
      }
      syncInput();return true;
    }
    if(press){
      if(k==='Escape'){blur();return true;}
      return false;
    }
    if(mod&&lower!=='z'||e.altKey)return false;
    if(k==='Tab'){
      const ids=Array.from(new Set(layout(null).map(b=>b.id)));
      const index=focused?ids.indexOf(focused)+(e.shiftKey?-1:1):e.shiftKey?ids.length-1:0;
      focused=ids[index]||'';return !!focused;
    }
    if(focused&&(k==='Enter'||k===' ')){
      if(focused==='duration')activate('motion:'+(s.theme.motion+50)%350);
      else if(focused==='pulse')feedback=reduced?0:s.theme.motion/1000;
      else if(focused==='slider')s.selected=5;
      else activate(focused);
      return true;
    }
    const direction=k==='ArrowRight'?1:k==='ArrowLeft'?-1:0;
    if(direction&&focused==='duration'){
      activate('motion:'+clamp(s.theme.motion+direction*10,0,300));return true;
    }
    if(focused==='slider'&&direction)s.selected=5;
    focused='';
    if(k==='Escape'||k==='Backspace')activate('back');
    else if(lower==='e'&&s.page!=='export')activate('export');
    else if(s.page==='export'){
      if(k==='Enter')activate('download');
      else if(lower==='c')activate('copy');
      else return false;
    }else if(/^[1-6]$/.test(k)){
      s.selected=+k-1;
      if(s.page==='list')visit('detail');
    }else if(k==='Enter')activate(s.page==='detail'?'back':'inspect');
    else if(lower==='l')activate(s.page==='list'?'home':'list');
    else if(s.page==='list')return false;
    else if(lower==='z'||lower==='y')activate(lower==='y'||e.shiftKey?'redo':'undo');
    else if(lower==='r')activate('reset');
    else if(lower==='d')activate('mode:'+(s.mode==='dark'?'light':'dark'));
    else if(lower==='p'&&s.page==='studio')activate('mode:'+(s.mode==='pair'?'light':'pair'));
    else if(lower==='h'&&s.page==='studio')activate('hex');
    else if(lower==='a')activate('color:'+((swatches().indexOf(s.theme.primary)+1)%8));
    else if(lower==='f')activate('font:'+sizes[(sizes.indexOf(s.theme.font)+1)%5]);
    else if(lower==='g')activate('gap:'+gaps[(gaps.indexOf(s.theme.gap)+1)%5]);
    else if(lower==='b')activate('radius:'+radii[(radii.indexOf(s.theme.radius)+1)%5]);
    else if(k==='ArrowDown'||k==='ArrowUp')s.selected=(s.selected+(k==='ArrowDown'?1:5))%6;
    else if(direction||k===' '){
      const delta=direction||1;
      if(s.selected===5){
        if(!s.disabled)s.slider=clamp(s.slider+5*delta,0,100);
        else notify(disabledNotice);
      }else activate([delta>0?'like':'minus','tag:'+(s.tag+delta+6)%6,'segment:'+(s.segment+delta+3)%3,
        'check:'+Number(direction>0),'radio:'+(1-s.radio)][s.selected]);
    }else return false;
    return true;
  }
  function syncInput(){
    if(!input)return;
    input.hidden=!s.editing;
    if(input.hidden)return;
    if(input.value!==s.draft)input.value=s.draft;
    const scale=surface.clientWidth/w,px=n=>n*scale+'px';
    input.style.cssText='position:absolute;box-sizing:border-box;outline:none;border:none;background:transparent;'+
      'left:'+px((small?20:143)+55)+';top:'+px((small?148:264)+53)+';height:'+px(47)+';width:'+px(260)+';'+
      'color:white;padding:0;font:500 '+Math.max(16,18*scale)+'px Menlo,monospace;';
  }
  function attach(canvas,redraw){
    surface=canvas;paint=redraw;
    input=document.createElement('input');input.autocomplete='off';input.hidden=true;
    input.maxLength=7;input.spellcheck=false;input.setAttribute('aria-label','六位十六进制主题色');
    input.addEventListener('input',()=>{s.draft=input.value;s.error='';paint();});
    input.addEventListener('keydown',e=>{
      if(!e.isComposing&&(e.key==='Enter'||e.key==='Escape')){
        e.preventDefault();key(e.key);paint();
      }
    });
    canvas.parentElement.append(input);syncInput();
    return ()=>{input.remove();canvas.style.cursor='';input=surface=paint=null;};
  }
  function tick(dt){
    clock+=dt;
    let dirty=age<(s.page==='export'?1.5:.67)||busy>0||feedback>0||noteTime>0;
    if(press&&!reduced&&press.elapsed<s.theme.motion/1000){press.elapsed+=dt;dirty=true;}
    age=Math.min(1.5,age+dt);
    if(highlight>0){highlight=Math.max(0,highlight-dt);dirty=true;}
    if(previewTime>0&&s.page==='studio'){previewTime=Math.max(0,previewTime-dt);dirty=true;}
    busy=Math.max(0,busy-dt);feedback=Math.max(0,feedback-dt);
    if(noteTime>0&&(noteTime-=dt)<=0)s.note='';
    if(tween){
      const k=smooth((tween.dt+=dt)/tween.duration);
      accent=blend(tween.accent,s.theme.primary,k);
      radius=mix(tween.radius,Math.min(32,s.theme.radius),k);
      if(k>=1)tween=null;
      dirty=true;
    }
    const paired=Number(s.mode==='pair');
    if(paired!==compare){
      compare=reduced||!s.theme.motion?paired:clamp(compare+(paired?1:-1)*dt/.52,0,1);dirty=true;
    }
    const target=Number(s.mode==='dark');
    if(shade!==target||slide!==s.segment){
      const ease=(a,b)=>Math.abs(a-b)<.002||reduced||!s.theme.motion?b:mix(b,a,Math.exp(-20*dt));
      shade=ease(shade,target);slide=ease(slide,s.segment);dirty=true;
    }
    return dirty;
  }
  function describe(){
    const t=s.theme,values=['喜欢 '+s.likes+' 次'+(busy?'，记录中':''),tags[s.tag],segments[s.segment],s.checks.map((v,i)=>columns[i]+(v?'已勾':'未勾')).join('、'),orders[s.radio],s.slider+'%'];
    return [({studio:'暮色样式台',detail:'组件试用',list:'组件目录',export:'导出 theme.css'})[s.page],
      ({light:'浅色',dark:'深色',pair:'明暗对照'})[s.mode],names[s.selected]+' · '+values[s.selected],s.disabled?'已禁用':'',
      t.primary+'，字号 '+t.font+'，圆角 '+(t.radius===999?'胶囊':t.radius)+'，间距 '+t.gap+'，按压 '+t.motion+' 毫秒',
      s.editing?s.error||'输入六位颜色':'',s.note].filter(Boolean).join('。');
  }
  function replay(frame){
    const events={
      26:'export',86:'back',122:'inspect',166:'variant:1',184:'like',222:'color:7',247:'like',274:'color:6',
      290:'variant:0',305:'like',341:'color:2',368:'back',401:'list',452:'home',
      510:'check:1',519:'segment:2',528:'radio:1',566:'like',595:'color:4',639:'radius:999',
      660:'tag:4',712:'segment:1',732:'tag:1',747:'check:1',765:'radio:0',803:'segment:0',
      841:'font:16',870:'gap:12',900:'mode:dark',945:'mode:pair',962:'select:5',1019:'select:0',1056:'like',
      1090:'mode:light',1126:'export'
    };
    const get=id=>layout(null).find(b=>b.id===id);
    if(events[frame]){
      const b=get(events[frame]),p={x:b.x,y:b.y,id:1};
      down(p);up(p);
    }
    for(const [start,end,from,to] of [[532,558,32,55],[675,706,55,83],[773,801,83,30],[976,1007,30,74]]){
      if(frame<start||frame>end)continue;
      const b=get('slider'),px=mix(from,to,smooth((frame-start)/(end-start)))/100;
      const p={id:1,x:mix(...b.track,px),y:b.y};
      if(frame===start)down(p);
      else move(p);
      if(frame===end)up(p);
    }
    return frame>=1220;
  }
  return {get w(){return w;},get h(){return h;},state:s,resize,draw,describe,down,move,up,blur,key,tick,hover,replay,attach,
    css:()=>stylesheet().text,buttons:()=>layout(null)};
}
