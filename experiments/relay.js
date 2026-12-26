// 零点中继 · A travelling camera, a maintenance droid and one physical recording station.
function relay(store,reduced=false){
  const {min,max,sin,cos,abs,sign,PI,exp,floor,hypot}=Math;
  const smooth=t=>(t=clamp(t,0,1),t*t*(3-2*t));
  const pad=n=>String(n).padStart(2,'0');
  const progress=()=>reduced?1:smooth((s.t-.24)/.78);
  const duration=t=>pad(floor(t/60))+':'+pad(floor(t%60));
  const stations=[175,690,996,1280],home=445,end=1400;
  const storage='studies:relay:slots',empty=()=>[null,null,null,null];
  const s={
    slots:empty(),slot:0,tab:'save',memory:store===null,blocked:'',error:'',
    get goal(){return !s.core?0:!s.power?2:3;},
    get near(){return stations.findIndex((x,i)=>abs(s.x-x)<(i===3?115:94));}
  };
  let w,h,small,scale,base,c,clock=0,press,hovered='',back,front,dither,hall,close,boiler,manifold;
  const scans=[];
  const reflections=[];
  let skid,spool,puddle;
  let wall,wallX,falloff,grain,screenImage,screenKey,silhouette,loom;
  const held=new Set();
  const names=()=>[s.core?'晶芯已取':'取晶芯','存档终端',s.power?'断开电闸':'接通电闸','乘升降机'];
  const status=a=>a.power?'闸门已开':a.core?'携带晶芯':'未取晶芯';
  const position=a=>a.x<275?'西侧采集台':a.x>894?'东侧配电箱':a.x<595?'观测廊':a.x<690?'终端左侧':'终端右侧';
  // v1 was a single milestone. Its three checkpoints had no continuous coordinates.
  // Read it in place. A subsequent, explicit write retains its converted slot.
  function readBook(){
    if(s.memory)return true;
    s.blocked='';
    let raw;
    try{raw=store.getItem(storage);}
    catch{s.blocked='无法访问本机存储';return false;}
    if(raw==null){s.slots=empty();return true;}
    try{
      const data=JSON.parse(raw);
      if(data?.v===1&&['arrival','core','gate'].includes(data.step)&&Number.isFinite(data.seconds)&&data.seconds>=0){
        const gate=data.step==='gate',first=data.step==='arrival';
        s.slots=[{x:first?home:gate?942:229,face:first||gate?1:-1,elapsed:data.seconds,
          core:!first,power:gate,stamp:0,legacy:true},null,null,null];
        return true;
      }
      if(data?.v!==2||!Array.isArray(data.slots)||data.slots.length!==4||
        !data.slots.every(a=>a===null||(
          Number.isFinite(a?.x)&&a.x>=0&&a.x<=end&&[1,-1].includes(a.face)&&
          Number.isFinite(a.elapsed)&&a.elapsed>=0&&Number.isFinite(a.stamp)&&a.stamp>=0&&a.stamp<=8640000000000000&&
          typeof a.core==='boolean'&&typeof a.power==='boolean'&&(!a.power||a.core)
        )))throw Error();
      s.slots=data.slots;
      return true;
    }catch{s.blocked='存档格式异常，原记录已保留';return false;}
  }
  function stop(){
    held.clear();press=null;hovered='';s.vx=0;s.target=null;s.visit=-1;
  }
  function phase(mode){
    s.from=s.mode;s.mode=mode;s.t=0;s.fast=0;press=null;hovered='';hall=screenImage=null;
  }
  function notify(note,seconds=2,ack=false){
    s.note=note;s.notice=seconds;s.ack=ack;
  }
  function restart(){
    stop();phase('walk');
    Object.assign(s,{x:home,camera:home,face:1,core:false,power:false,gate:0,elapsed:0,
      stride:0,run:0,reach:0,flash:0,notice:0,settle:0,note:'',error:'',tab:'save',slot:0});
    s.camera=focus();clock=0;
  }
  // On a narrow screen keep the red terminal in the initial line of sight.
  const focus=()=>s.x+(small?103*smooth((s.x-236)/209)*(1-smooth((s.x-home)/191))*(1-smooth(-s.vx/200)):0);
  function resize(width){
    const narrow=width<660;
    if(small===narrow)return;
    small=narrow;w=small?430:1280;h=small?800:720;
    scale=small?1.26:1;base=small?502:463;
    s.camera=focus();press=null;hovered='';hall=close=wall=falloff=screenImage=silhouette=null;
  }
  function open(){
    stop();s.tab='save';s.error='';s.notice=0;s.settle=0;readBook();
    phase('link');
  }
  function leave(){
    const reverse=s.mode==='link'?.62*(1-clamp((s.t-.46)/.875,0,1)):0;
    stop();s.reach=0;s.settle=s.near===1?2.45:0;phase('return');
    s.t=reverse;
  }
  function choose(i){
    s.error='';
    if(!readBook())return;
    if(s.tab==='load'&&!s.slots[i]){s.error='空槽位，暂无记录';return;}
    s.slot=i;
    s.accept=s.tab==='save'&&!s.slots[i];
    phase('confirm');
  }
  function transfer(){
    const load=s.tab==='load',i=s.slot;
    if(!readBook()){phase('slots');return;}
    if(load){
      const a=s.slots[i];
      if(!a){s.error='记录不存在，未改变现场';phase('slots');return;}
      const {x,core,power,elapsed,face}=a;
      Object.assign(s,{x,core,power,elapsed,face,camera:x,gate:+power,run:0,stride:0});
    }else{
      const {x,core,power,elapsed,face}=s,slots=s.slots.slice();
      slots[i]={x,core,power,elapsed,face,stamp:s.memory?0:Date.now()};
      if(!s.memory){
        const raw=JSON.stringify({v:2,slots});
        try{store.setItem(storage,raw);}
        catch{s.error='写入失败，请检查存储空间后重试';phase('slots');return;}
        try{if(store.getItem(storage)!==raw)throw Error();}
        catch{s.error='无法核实写入结果，请重新读取';phase('slots');return;}
      }
      s.slots=slots;
    }
    const a=s.slots[i];
    notify((load?'已恢复':s.memory?'已暂存':'已写入本机')+'  '+pad(i+1)+'   ·   '+status(a),3.2,true);
    phase('receipt');
  }
  function use(i){
    stop();s.settle=0;
    if(i<0){notify('靠近设备，或点它走过去');return;}
    s.face=sign(stations[i]-s.x)||s.face;s.reach=.72;
    if(i===1){open();return;}
    if(i===0){
      if(s.core){notify('已取走晶芯');return;}
      s.core=true;s.flash=1;notify('晶芯已接入背包');
    }
    if(i===2){
      if(!s.core){notify('缺少晶芯，去西侧采集台');return;}
      s.power=!s.power;s.flash=1;notify(s.power?'供电恢复，升降机已解锁':'电闸已断开');
    }
    if(i===3){
      if(!s.power){notify('闸门未开，先接通电闸');return;}
      if(abs(s.x-stations[3])>21){walk(stations[3],3);return;}
      phase('rise');
    }
  }
  function walk(x,visit=-1){
    held.clear();s.notice=0;s.reach=0;s.settle=0;
    if(visit>=0&&s.near===visit){use(visit);return;}
    s.target=clamp(x,0,end);s.visit=visit;
  }
  function approach(i){
    const x=stations[i];
    walk(x-sign(x-s.x)*(i===3?0:54),i);
  }
  const screen=x=>w/2+(x-s.camera)*scale*(x===stations[3]?.82:1);
  const panel=()=>small?
    {x:23,y:170,b:384,wide:384,row:248,gap:94,rh:79,foot:675}:
    {x:115,y:103,b:812,wide:1050,row:182,gap:105,rh:82,foot:612};
  function hit(p){
    if(!p||p.x==null)return '';
    const {x,y}=p;
    const inside=(cx,cy,a,b)=>abs(x-cx)<a/2&&abs(y-cy)<b/2;
    if(s.mode==='walk'){
      if(inside(small?101:130,h-47,small?184:227,72))return 'station'+s.goal;
      if(inside(w-(small?98:126),h-47,small?179:224,72))return 'station1';
      const i=stations.findIndex((q,i)=>inside(screen(q),base-(i===3?110:74)*scale,(i===3?186:117)*scale,(i===3?249:219)*scale));
      if(i!==-1)return 'station'+i;
      return 'ground';
    }
    if(s.mode==='won')return inside(w/2,h-102,218,72)?'retry':'';
    if(['link','boot','receipt','return'].includes(s.mode))return 'next';
    if(s.mode==='slots'){
      const d=panel();
      if(x>=d.x&&x<=d.x+d.b){
        if(y>=d.y&&y<=d.y+58)return x<d.x+d.b/2?'save':'load';
        for(let i=0;i<4;i++)if(y>=d.row+i*d.gap&&y<=d.row+i*d.gap+d.rh)return 'slot'+i;
        if(y>=d.foot&&y<=d.foot+59)return 'back';
      }
    }
    if(s.mode==='confirm'){
      const a=small?382:676;
      if(inside(w/2,h/2+99,a,66)&&abs(x-w/2)>6)return x<w/2?'yes':'no';
    }
    return '';
  }
  function preview(id){
    hovered=id;
    if(id.startsWith('slot')&&(s.tab==='save'||s.slots[+id.at(-1)]))s.slot=+id.at(-1);
    if(id==='yes'||id==='no')s.accept=id==='yes';
  }
  function backKey(){
    if(['writing','reading','confirm'].includes(s.mode))phase('slots');
    else if(['link','boot','slots','receipt'].includes(s.mode))leave();
    else if(s.mode==='return')phase('walk');
    else if(s.mode==='walk')stop();
  }
  function activate(id){
    if(id==='back'||id==='no')backKey();
    // Accelerate the remaining contact, scan or withdrawal instead of cutting.
    else if(id==='next')s.fast=max(1,(({link:1.48,boot:1.67,receipt:1.42,return:.68})[s.mode]-s.t)/.18);
    else if(id==='yes')phase(s.tab==='load'?'reading':'writing');
    else if(id==='retry')restart();
    else if(id==='save'||id==='load'){
      s.tab=id;s.error='';readBook();
      if(id==='load'&&!s.slots[s.slot])s.slot=max(0,s.slots.findIndex(Boolean));
    }
    else if(id.startsWith('station'))approach(+id.at(-1));
    else if(id.startsWith('slot'))choose(+id.at(-1));
  }
  function down(p){
    if(press)return false;
    const id=hit(p);
    if(!id)return false;
    press={...p,action:id};preview(id);
    return true;
  }
  function move(p){
    if(press?.id!==p.id)return false;
    const drift=hypot(p.x-press.x,p.y-press.y);
    if(press.action==='ground'&&drift>9){
      press.drag=true;walk(s.camera+(p.x-w/2)/scale);
    }else preview(hit(p));
    return true;
  }
  function up(p,cancelled=false){
    if(press?.id!==p.id)return false;
    const from=press;press=null;hovered='';
    if(cancelled){if(from.drag)stop();return true;}
    const pick=p.x==null?from:p;
    if(from.action==='ground')walk(s.camera+(pick.x-w/2)/scale);
    else if(hit(pick)===from.action)activate(from.action);
    return true;
  }
  function key(k,repeat=false){
    k=k.toLowerCase();
    const left=k==='a'||k==='arrowleft',right=k==='d'||k==='arrowright';
    const ok=k==='e'||k==='enter'||k===' ';
    if(repeat)return left||right||ok||k.startsWith('arrow');
    if(k==='escape'){backKey();return true;}
    if(k==='r'&&['walk','won'].includes(s.mode)){restart();return true;}
    if(s.mode==='walk'){
      if(left||right){press=null;held.add(k);s.target=null;s.visit=-1;s.reach=0;s.notice=s.settle=0;}
      else if(ok)use(s.near);
      else return false;
    }else if(s.mode==='slots'){
      if(left||right)activate(left?'save':'load');
      else if(k==='arrowup'||k==='arrowdown'){
        for(let i=1;i<=4;i++){
          const next=(s.slot+(k==='arrowup'?3:1)*i)%4;
          if(s.tab==='save'||s.slots[next]){s.slot=next;break;}
        }
        s.error='';
      }
      else if(/^[1-4]$/.test(k))choose(+k-1);
      else if(ok)choose(s.slot);
      else return false;
    }else if(s.mode==='confirm'){
      if(left||right)s.accept=left;
      else if(ok)activate(s.accept?'yes':'no');
      else return false;
    }else if(ok&&['link','boot','receipt','return'].includes(s.mode))activate('next');
    else if(ok&&s.mode==='won')restart();
    else return false;
    return true;
  }
  function tick(dt){
    if(!reduced)clock+=dt;
    s.t+=dt*(s.fast||1);
    s.settle=max(0,s.settle-dt*(s.mode==='return'?s.fast||1:1));
    if(s.mode==='walk'){
      s.elapsed+=dt;s.notice=max(0,s.notice-dt);
      const dir=+(held.has('d')||held.has('arrowright'))-+(held.has('a')||held.has('arrowleft'));
      const dist=s.target===null?0:s.target-s.x;
      const speed=dir*323||sign(dist)*min(323,68+abs(dist)*8);
      s.vx=mix(s.vx,speed,1-exp(-(speed?15:24)*dt));
      if(abs(s.vx)<1)s.vx=0;
      const before=s.x;
      if(s.target!==null&&(abs(dist)<=max(1.25,abs(s.vx*dt))&&s.vx*dist>=0)){
        s.x=s.target;s.vx=0;s.target=null;
        if(s.visit>=0)use(s.visit);
      }else{
        s.x=clamp(s.x+s.vx*dt,0,end);
        if(s.x!==before)s.face=sign(s.x-before);
      }
      s.stride+=abs(s.x-before)*tau/103;
      s.run=mix(s.run,min(1,abs(s.x-before)/(max(.001,dt)*230)),1-exp(-20*dt));
    }else if(s.mode==='link'&&s.t>=1.48)phase(s.fast?'slots':'boot');
    else if(s.mode==='boot'&&s.t>=1.67)phase('slots');
    else if((s.mode==='writing'||s.mode==='reading')&&s.t>=.55)transfer();
    else if(s.mode==='receipt'&&s.t>=1.42)leave();
    else if(s.mode==='return'&&s.t>=.68)phase('walk');
    else if(s.mode==='rise'&&s.t>=1.65)phase('won');
    if(s.mode!=='walk')s.run*=exp(-20*dt);
    const aim=focus();
    s.camera=mix(s.camera,aim,1-exp(-8*dt));
    s.gate=clamp(s.gate+(s.power?1:-1)*dt*1.35,0,1);
    s.reach=max(0,s.reach-dt);s.flash=max(0,s.flash-dt);
    return !reduced||s.mode!=='walk'||s.t===0||!!s.vx||s.target!==null||s.notice>0||s.reach>0||s.settle>0||
      s.run>.001||abs(aim-s.camera)>.01||s.gate!==+s.power;
  }


  // Distances are measured on the catwalk. A plane at depth d shifts by d pixels
  // per camera pixel and meets the floor at 108 * (d - 1) below the actor's feet.
  const metal=['#1b2b35','#485c63','#182833','#09141d'];
  const mono='"Menlo","Consolas","PingFang SC",monospace';
  function rect(x,y,a,b,color){
    c.fillStyle=color;c.fillRect(x,y,a,b);
  }
  function grad(x,y,u,v,colors){
    const g=c.createLinearGradient(x,y,u,v);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
    return g;
  }
  function glow(x,y,a,b,color){
    c.save();c.translate(x,y);c.scale(a,b);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    rect(-1,-1,2,2,g);c.restore();
  }
  function disc(x,y,r,color,edge,l=1){oval(c,x,y,r,r,color,edge,l);}
  function tube(x,y,a,b,d){
    const horiz=y===b;
    c.lineCap='butt';
    path(c,[x,y,a,b],'#07121b',d+3);
    path(c,[x,y,a,b],grad(x-(horiz?0:d/2),y-(horiz?d/2:0),x+(horiz?0:d/2),y+(horiz?d/2:0),metal),d);
    c.lineCap='round';
  }
  function cache(a,b,paint){
    const original=c,canvas=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(a,b):
      typeof document==='undefined'?new c.canvas.constructor(a,b):document.createElement('canvas');
    canvas.width=a;canvas.height=b;c=canvas.getContext('2d');c.lineJoin=c.lineCap='round';
    paint();c=original;return canvas;
  }
  function noise(i){const x=sin(i*71.847+33.75)*47157.631;return x-floor(x);}
  function texture(){
    if(dither)return;
    dither=cache(256,256,()=>{
      const img=c.createImageData(256,256);
      for(let i=0;i<img.data.length;i+=4){
        img.data[i]=img.data[i+1]=img.data[i+2]=noise(i)>0.5?255:0;
        img.data[i+3]=floor(noise(i+1)*8);
      }
      c.putImageData(img,0,0);
    });
  }
  function screw(x,y,r=2){
    disc(x,y,r+1,'#0e141b');disc(x-.4,y-.6,r,'#7c8682');
    path(c,[x-r*.6,y-r*.6,x+r*.6,y+r*.6],'#151e23',.95);
  }
  // The concrete service wall and the blurred pipe assembly are static. Only their
  // parallax changes. Keeping them separate lets the operator pass behind the hoses.
  function buildRoom(){
    if(back)return;
    back=cache(2740,254,()=>{
      c.translate(940,238);
      rect(-940,-238,2740,254,ramp(c,-238,245,['#07111d','#142432','#273940','#0a151d']));
      for(let i=-6;i<11;i++){
        const x=i*188;
        rect(x,-215,1,206,'#15222d');rect(x+1,-215,1,206,'#384449');
        rect(x+9,-215,175,206,i%2?'#35455324':'#090e1418');
        for(let j=0;j<14;j++)rect(x+16+11*j,-166,7,10,'#0a111877');
        for(let k=0;k<8;k++)disc(x+5,-192+25*k,1.3,'#0c161b99');
        rect(x,-99,188,12,'#8e977021');
        rect(x,-103,188,1,'#9dac7e42');
      }
      for(let i=0;i<5800;i++){
        const x=noise(i)*2740-940,y=noise(i+897)*192-200;
        rect(x,y,noise(i+668)*3,1+noise(i-79)*9,'#04172814');
      }
      tube(-940,-200,1800,-200,15);tube(-940,-188,1800,-188,5);
      tube(-940,-18,1800,-18,17);tube(-940,-31,1800,-31,7);
      rect(-940,-6,2740,13,'#0c1420');
      for(const x of [-824,-337,44,553,815,1196,1613]){
        rect(x-12,-237,26,235,'#101d27');
        rect(x+9,-192,3,179,'#283840');
        tube(x-13,-238,x-13,-9,12);
        for(let i=0;i<5;i++)rect(x-23,-38-i*42,20,5,'#13232b');
        rect(x-23,-38,37,35,'#0f1820');
        for(let i=0;i<3;i++)path(c,[x-4,-191,x+29+i*12,-162,x+29+i*12,-115],'#081621',1.8);
      }
      for(const x of [-535,207,1044,1430]){
        glow(x,-73,155,121,'#09131bef');
        disc(x,-93,86,'#0b151d','#1b2a31',4);
        disc(x,-93,76,'#060f18','#394952',5);
        disc(x,-93,63,'#07131d','#12232b',11);
        for(let i=0;i<24;i++){
          const a=i/24*tau;
          disc(x+76*sin(a),-93+76*cos(a),1.6,'#081822');
        }
        for(let y=-60;y<=60;y+=5){
          const half=Math.sqrt(62*62-y*y);
          path(c,[x-half,y-93,x+half,y-93],'#263b463b',2);
        }
        path(c,[x-52,-45,x+52,-141,x,-93,x+52,-45,x-52,-141],'#121f2b',7);
        disc(x,-93,21,'#101d27','#23333d',3);
        disc(x,-93,14,'#273842','#070f17',3);
      }
      for(const x of [-714,348,1270]){
        rect(x,-153,134,119,'#0e1e27');rect(x+4,-149,126,113,'#24343b');
        label(c,'0'+(x<0?1:x<900?6:9),x+13,-102,65,'#081720b9',700,'left',mono);
        label(c,'TIDE  /  WING',x+14,-62,11,'#67716c97',600,'left',mono);
        for(let j=0;j<10;j++)rect(x+109,-140+j*10,8+(j%5===0?8:0),1,'#a6a87761');
      }
      for(const x of [-113,702,1510]){
        rect(x,-150,101,130,'#101e29');rect(x+4,-146,93,122,'#1b2a35');
        for(let i=0;i<3;i++)for(let j=0;j<8;j++){
          rect(x+10+28*i,-135+j*5,22,3,'#08121c');
          rect(x+10+28*i,-74+j*5,22,3,'#08121c');
        }
        rect(x+14,-87,27,5,'#a8734755');
        for(let i=0;i<3;i++)rect(x+54+i*13,-87,7,3,i===2?'#815345':'#284249');
      }
      for(let i=0;i<22;i++){
        const x=i*141-882;
        rect(x,-41,3,39,'#0d1d28');
        rect(x-7,-11,17,9,'#0d171f');
      }
      path(c,[-940,-41,1800,-41],'#142530',3);
      path(c,[-940,-40,1800,-40],'#3e4b46',1);
      rect(-940,-238,2740,254,ramp(c,-238,254,['#0d1826db','#24334028','#7697a517','#0c1a2989']));
      for(let i=0;i<5;i++)glow(i*526-666,-85,348,175,'#7096a827');
    });
    const pipes=cache(526,231,()=>{
      c.translate(0,227);
      tube(0,-145,209,-145,54);tube(0,-96,334,-96,25);
      tube(196,-175,196,-4,68);
      for(let i=0;i<4;i++)rect(154,-176+i*47,84,12,'#111f25');
      for(let i=0;i<3;i++){
        const x=i*85;
        tube(0,-11-i*23,477-x,-11-i*23,20);
        rect(267-x,-22-i*23,24,24,'#1a2d32');
      }
      rect(0,-81,184,86,'#101b25');
      path(c,[0,-82,159,-82,199,-56,199,0,0,0],null,0,'#172d33');
      path(c,[0,-81,158,-81,200,-56],'#425258',3);
      for(let i=0;i<5;i++)path(c,[20+i*24,-75,0+i*24,-55],'#726f48',8);
      for(let i=0;i<3;i++)rect(278+i*48,-70,38,43,'#11242b');
      c.globalCompositeOperation='source-atop';
      rect(0,-219,526,230,'#060e1a56');
    });
    front=cache(536,241,()=>{
      c.filter='blur(3px)';c.drawImage(pipes,4,4);
    });
    const riser=cache(570,340,()=>{
      c.translate(35,47);c.rotate(.19);
      // Foreground return line. The sun catches only its upper edge and clamps.
      for(const [x,y,width,size] of [[-80,40,385,68],[-54,106,486,30],[-60,149,565,18]]){
        const top=y-size/2;
        rect(x,top,width,size,grad(0,top,0,y+size/2,
          ['#8ca595','#394b46','#1a2a2e','#0f2026','#08131d','#12202a']));
        for(let i=0;i<5;i++){
          const a=x+50+88*i;
          if(a>=x+width-26)continue;
          rect(a,top-5,17,size+10,'#0b1720');
          rect(a+3,top-5,8,size+8,'#253234');rect(a+3,top-5,8,7,'#688276');
        }
        disc(x+width,y,size*.58,'#121f27','#24353b',6);
      }
      c.translate(262,36);
      tube(0,0,0,223,80);
      rect(-49,31,99,19,'#101e24');rect(-49,34,99,2,'#597066');
      disc(0,0,57,'#203231','#0b151c',7);disc(0,0,42,'#0a161c','#4d594a',6);
      for(let j=0;j<8;j++)screw(49*cos(j*PI/4),49*sin(j*PI/4),4);
      c.rotate(-.53);
      for(const dir of [-1,1])path(c,[0,0,dir*37,0],'#55442d',10);
      disc(0,0,14,'#635334','#182222',4);
      glow(-59,-51,159,57,'#a0b9a32d');
    });
    manifold=cache(570,340,()=>{
      c.filter='blur(5px)';c.drawImage(riser,0,0);
    });
    const trunk=cache(116,441,()=>{
      for(const [x,weight] of [[5,2.1],[-6,5.6],[14,2.8],[-1,1.3]]){
        c.beginPath();c.moveTo(48+x*1.9,-4);
        c.bezierCurveTo(8+2*x,135,80+x,197,58+x*.42,273);
        c.bezierCurveTo(55+x*.33,307,70+x*.16,360,61+x*.35,391);
        c.lineWidth=weight;c.strokeStyle='#050e15';c.stroke();
      }
      box(c,49,266,16,19,3,'#0e1c23');rect(50,269,14,2,'#53605a');
      box(c,55,376,17,28,5,'#081219');
      rect(56,381,15,3,'#9b7955');rect(57,398,13,3,'#33434b');
      for(const i of [-1,0,1])rect(62+i*4,404,2,7,'#53605a');
    });
    loom=cache(116,441,()=>{
      c.filter='blur(1.7px)';c.drawImage(trunk,0,0);
    });
    // A disconnected pump and a low cable drum sit on two nearer floor planes.
    // Paint the hose loops and chipped castings once, out of the walking lane.
    const pump=cache(320,238,()=>{
      glow(139,191,134,29,'#02101bcd');
      for(const i of [0,1]){
        c.beginPath();c.moveTo(183,109+i*13);
        c.bezierCurveTo(231,104,181,212-i*33,257,194+i*11);
        c.bezierCurveTo(311,178+i*18,309,212,214,220);
        c.lineWidth=7;c.strokeStyle='#09141a';c.stroke();
        c.lineWidth=1.6;c.strokeStyle='#405052';c.stroke();
      }
      path(c,[20,154,89,136,208,150,217,180,161,207,18,184],null,0,'#142124');
      path(c,[18,166,156,182,217,160,217,178,160,201,18,184],null,0,'#3b4e3d');
      path(c,[18,166,155,183,216,159],'#94a185',2);
      rect(53,61,82,103,'#18262c');
      tube(64,29,64,159,35);tube(110,40,110,162,28);
      for(const [x,y] of [[62,20],[110,32]]){
        box(c,x-24,y,48,13,3,'#334543','#101b23',3);
        rect(x-19,y+1,36,2,'#9bada3');
        for(let i=0;i<4;i++)rect(x-16+10*i,y+4,3,7,'#10212c');
      }
      path(c,[31,50,118,55,147,98,148,172,26,158],null,0,grad(24,62,151,154,
        ['#88958d','#555e5c','#233237','#14252b']));
      path(c,[119,55,165,48,193,90,197,155,148,172,147,98],null,0,'#223437');
      path(c,[29,50,117,55,145,98],'#b3bfb0',3.3);
      path(c,[163,49,194,88,198,150],'#536864',2.2);
      for(let j=0;j<7;j++)path(c,[43,76+j*9,108,81+j*9],'#101f23',5.5);
      for(const [x,y] of [[35,61],[123,85],[129,156],[41,145]])screw(x,y,3.8);
      for(let j=0;j<2;j++){
        disc(171,108+j*27,12,'#121d24','#536760',3);
        disc(171,108+j*27,6,'#28332e');
      }
      path(c,[14,152,19,80,40,73,53,147],'#142324',9);
      path(c,[13,151,18,78,40,73],'#546254',2);
      for(let i=0;i<34;i++)rect(32+noise(i)*89,64+noise(i+27)*82,2+noise(i+53)*9,1.3,'#d7e1d142');
    });
    skid=cache(320,238,()=>{
      c.filter='blur(2.4px)';c.drawImage(pump,0,0);
    });
    const drum=cache(330,148,()=>{
      glow(173,112,147,33,'#040b19ce');
      c.beginPath();c.moveTo(201,73);c.bezierCurveTo(328,72,329,139,220,122);
      c.bezierCurveTo(95,102,92,140,21,112);c.strokeStyle='#08141e';c.lineWidth=7;c.stroke();
      oval(c,199,62,33,49,'#14262a','#405550',4);
      rect(121,23,80,79,grad(0,23,0,102,['#5e7168','#152a2e','#0f191f','#071019']));
      for(let j=0;j<12;j++)oval(c,122+6*j,62,22,39,null,'#111d20',3);
      oval(c,124,62,35,52,'#30413b','#0e1e24',4);
      oval(c,124,62,28,44,'#141f26','#64746c',2);
      for(let j=0;j<5;j++)path(c,[124,62,124+27*cos(j*tau/5),62+41*sin(j*tau/5)],'#344540',7);
      oval(c,124,62,10,14,'#5d5943','#08151c',3);
      for(let j=0;j<2;j++){
        const x=35+j*26;
        path(c,[x,84,x+7,83,x+17,112,x-1,114],null,0,'#415955');
        rect(x-3,95,19,7,'#947c45');
      }
    });
    spool=cache(330,148,()=>{
      c.filter='blur(2.2px)';c.drawImage(drum,0,0);
    });
    puddle=cache(396,78,()=>{
      for(let j=0;j<82;j++){
        const dx=noise(j+991)*312-156,y=39+sin(dx*.03)*8+(noise(j+44)-.5)*29;
        const a=12+noise(j+175)*27;
        oval(c,198+dx,y,a,2+noise(j+27)*6,'#0411202c');
        if(j%3===0)rect(198+dx-a,y-3,a*.8,.7,'#bcc9c136');
      }
      glow(198,45,165,31,'#798f9232');
    });
    boiler=cache(372,231,()=>{
      // Staggered accumulator tanks and a pressure manifold at the west end.
      c.translate(181,216);
      for(const dir of [-1,1]){
        c.save();c.translate(dir*39,dir>0?0:-17);
        c.scale(dir>0?.77:1,dir>0?.81:1);
        tube(-26,-188,-26,-123,18);tube(-26,-184,89,-184,16);
        box(c,-44,-165,87,159,32,grad(-44,0,45,0,['#0f1f28','#2f464d','#425554','#17242c']),'#091a25',2.4);
        for(const y of [-131,-39]){
          rect(-47,y,94,15,'#14202a');
          rect(-48,y,96,2,'#5b6868');
          rect(-48,y+9,96,3,'#33444b');
          for(let j=0;j<4;j++)disc(-34+j*22,y+6,1.3,'#768582');
        }
        rect(-15,-113,23,70,'#10252d');rect(-12,-110,7,63,'#72847a');
        rect(-11,-75,5,28,'#52695e');
        for(let i=0;i<9;i++)rect(-5,-52-i*6,5+i%2*4,1,'#79867a');
        rect(32,-128,5,75,'#9baba335');
        c.restore();
      }
      tube(-147,-34,131,-34,23);
      tube(-150,-72,-99,-72,9);
      tube(-101,-72,-101,-19,10);
      for(const x of [-111,-85,41,108])rect(x,-49,10,30,'#101e25');
      disc(77,-73,21,'#172632','#445b61',3);
      disc(77,-73,15,'#a8b8b4');
      for(let j=0;j<9;j++){
        const a=PI*.77+j*.55;
        disc(77+11*cos(a),-73+11*sin(a),1.25,'#35505a');
      }
      path(c,[75,-72,84,-80],'#8e3f2a',2);
      tube(77,-58,77,-44,7);
      rect(-127,-20,280,21,'#111f28');
      rect(-125,-20,275,2,'#6e786f');
      for(let j=0;j<6;j++)path(c,[-104+j*18,-16,-111+j*18,-7],'#716544',7);
      glow(54,-49,99,68,'#84a59929');
    });
  }
  const aperture=i=>i%4===0?0:i%4===3?57:i%3===1?77:92;
  function skyAndFloor(){
    const {camera}=s;
    const side=680,shade=smooth((289-abs(camera-690))/254);
    const quad=(x,a,b,d,e,color)=>{
      const high=-108+e*a,low=-108+e*b;
      path(c,[(x-d)*a,high,(x+d)*a,high,(x+d)*b,low,(x-d)*b,low],null,0,color);
    };
    rect(-side,-458,side*2,234,ramp(c,-458,234,['#13212c','#1d303b','#0a1723']));
    rect(-side,-46,side*2,346,ramp(c,-46,347,['#06111a','#091822','#0c1923','#030c13']));
    const ceiling=-241,floor=108;
    // The white shafts strike patches on a damp terrazzo floor. Receding rows
    // share a single vanishing line with the skylight and the slab seams.
    for(let i=-5;i<=10;i++){
      const x=70+i*321-camera;
      if(abs(x)>1410)continue;
      for(const [a,b] of [[.55,.615],[.648,.785],[.836,1.065],[1.129,1.58]]){
        if(abs(x*a)>825)continue;
        const col=i%4===0?'#687c88':i%3===0?'#77828f':'#a0a5ae';
        quad(x,a-.01,b+.015,105,ceiling,'#060e1a');
        quad(x,a,b,98,ceiling,grad(0,-108+a*ceiling,0,-108+b*ceiling,[col+'bc',col+'70']));
        quad(x+75,a,b,2.1,ceiling,'#1a303d93');
        if(i%3===0)quad(x-12,a,b,3.8,ceiling,'#1a2734bb');
        if(i%3===1&&a>.75)quad(x-67,a,b,34,ceiling,'#0e1e28aa');
        if(i%4===3&&a>.8)quad(x,a,b,101,ceiling,'#09132096');
      }
      quad(x+145,.48,1.6,35,ceiling,'#08131dc5');
      quad(x+112,.5,1.6,3,ceiling,'#2439456a');
      if(i%4===0)continue;
      for(const [a,b] of [[.67,.76],[.877,.99],[1.196,1.49],[1.75,2.435],[2.53,3.28]]){
        if(abs(x*a)>930)continue;
        const power=i%3===0?.73:i%4===3?.67:.97;
        const shine=b>1.6?'#d7cebe':'#c4c6bc';
        const blur=b>1.55?6.6:2.85;
        c.save();c.globalAlpha=power;
        const width=aperture(i)-(a>1.3?11*noise(a+i):0);
        for(let j=3;j>=1;j--)quad(x,a-j*blur*.007,b+j*blur*.007,width+j*blur,floor,shine+'20');
        quad(x,a,b,width,floor,grad(0,-108+a*floor,0,-108+b*floor,[shine+'bf',shine+'88']));
        if(i%3===0)quad(x-11,a,b,3.8,floor,'#31465153');
        if(i%3===1&&a>1.2)quad(x-57,a,b,31,floor,'#10213171');
        if(i%4===3&&a>1.6)quad(x+33,a,b,54,floor,'#06132290');
        c.restore();
      }
    }
    for(let i=-7;i<15;i++){
      const x=i*159-94-camera;
      path(c,[x*.58,-45,x*3.55,275],'#0a1a2b3a',1);
    }
    for(const z of [.77,1.059,1.7,2.49,3.39]){
      const y=(z-1)*108;
      rect(-side,y,side*2,.7*z,'#00081455');rect(-side,y+1.6*z,side*2,.42*z,'#a1c9dd15');
    }
    for(let i=0;i<178;i++){
      const d=.65+noise(1123+i)*2.9,x=(noise(i+62)*1880-232-camera)*d;
      if(abs(x)<680)rect(x,(d-1)*108,noise(i+21)*31*d,.58*d,i%3?'#1a293626':'#afcdd81e');
    }
    rect(-side,-58,2*side,350,ramp(c,-58,350,['#10233115','#11283e0b','#0210214b','#01060cdd']));
    for(const [q,d] of [[266,1.35],[536,1.85],[873,1.46],[1092,2.38]]){
      const x=(q-camera)*d;
      if(abs(x)<840)c.drawImage(puddle,x-198,108*(d-1)-39);
    }
    for(const y of [-235,-260,-301,-374]){
      rect(-side,y-7,side*2,9,'#091421d4');rect(-side,y+2,side*2,1.8,'#273340');
    }
    rect(-side,-458,side*2,411,ramp(c,-420,370,['#000916d9','#03091236','#06142683','#08131e5f']));
    glow(-50-camera*.16,-209,825,402,'#95b8ba26');
    glow(90-camera*.54,-122,517,226,'#85aca140');
    glow(820-camera*.65,-113,300,155,'#626e7e36');
    for(let i=-2;i<8;i++){
      if(i%4===0)continue;
      const x=70+i*321-camera;
      if(abs(x)>870)continue;
      const l=x*.806,r=x+63;
      const shaft=grad(l,-288,r,72,['#b2d8d629','#d9e3da17','#e5f2ff02']);
      path(c,[l-82,-305,l+71,-305,r+133,74,r-102,74],null,0,shaft);
      glow(l,-231,191,197,'#b3c9df14');
      glow(x,-9,174,68,'#b1dae11a');
      if(i%3===1){
        for(let j=0;j<8;j++){
          const d=-84+noise(j+44)*102+4*sin(clock*.32+j);
          const width=3+noise(j+29)*13;
          path(c,[l+d,-321,l+d+width,-321,r+d*1.41+width*2+37,40,r+d*1.41+37,40],null,0,
            grad(0,-321,0,40,['#d6fbeb0b','#eaffea08','#ceebf501']));
        }
        path(c,[l-49,-265,l-7,-265,r+83,20,r+17,20],null,0,
          grad(0,-265,0,20,['#c6ebff12','#ebfaff03']));
        path(c,[l-6,-265,l+5,-265,r+106,20,r+94,20],null,0,
          grad(0,-265,0,20,['#c6ebff09','#cae7fb02']));
      }
    }
    const pump=(-87-camera)*.846;
    if(pump>-849){
      glow(pump,-12,182,32,'#02080fb9');
      c.drawImage(boiler,pump-181,-229);
      glow(pump+46,-97,161,123,'#90bdb224');
      glow(pump+45,9,126,37,'#68958d1f');
      c.beginPath();c.moveTo(pump+141,-41);
      c.bezierCurveTo(pump+174,19,175-camera-128,-59,175-camera-17,-14);
      c.strokeStyle='#101922';c.lineWidth=7;c.stroke();
      c.strokeStyle='#405053';c.lineWidth=2;c.stroke();
    }
    // Rust spots, flaked paint and loose stones interrupt the pools of light.
    for(let i=0;i<20;i++){
      const d=1.38+noise(i-79)*1.47,x=(107*i-186-camera)*d,y=(d-1)*108;
      if(abs(x)>733)continue;
      c.save();c.translate(x,y);c.scale(d,d);
      for(let j=0;j<12;j++){
        const u=noise(34*i+j)*63-32,v=noise(88*i+j)*6-3;
        oval(c,u,v,noise(j+62)*12,.3+noise(i+j)*.5,j%3?'#07161a17':'#d6ccc82a');
      }
      if(i%4===1)for(let j=0;j<4;j++){
        const u=noise(67*i+j)*45-22,v=noise(68*i+j)*7-3,a=noise(i+j)*4+2;
        oval(c,u,v+1,a*1.35,a*.34,'#0b111b55');
        path(c,[u-a,v,u-a*.6,v-a*.65,u+a*.7,v-a*.5,u+a,v+.6,u-a*.4,v+1],null,0,'#1c2929');
        path(c,[u-a*.65,v-a*.65,u+a*.7,v-a*.5,u-a*.5,v-a*.12],null,0,'#5d655b');
      }
      c.restore();
    }
    // Narrower panes above the terminal deepen the service wall's shadow.
    // Keep the sunlit floor patches outside this falloff.
    c.save();c.globalAlpha=.68+.32*shade;
    rect(-side,-269,side*2,263,ramp(c,-269,263,['#01081200','#01071270','#02081176','#03101c00']));
    c.restore();
    if(shade)rect(-side,-435,side*2,198,'rgba(0,6,12,'+(.22*shade)+')');
  }


  function emblem(x,y,r,col,a=0){
    c.save();c.translate(x,y);c.rotate(a);
    for(let i=0;i<3;i++){
      path(c,[.11*r,-.22*r,.15*r,-.94*r,.47*r,-.82*r,.75*r,-.53*r,.32*r,-.08*r],null,0,col);
      c.rotate(tau/3);
    }
    disc(0,0,r*.155,col);c.restore();
  }
  function lift(){
    const closed=s.mode==='rise'?smooth((s.t-1.10)/.51):+(s.mode==='won');
    const x=(stations[3]-s.camera)*.82,open=smooth(s.gate)*(1-closed);
    if(x>842)return;
    const tint=s.power?'#7ef6ce':'#ff6957';
    c.save();c.translate(x,-20);
    glow(0,-49,165,155,'#0b1520da');
    path(c,[-95,0,-95,-155,-79,-169,80,-169,95,-154,95,0],null,0,'#14202a');
    box(c,-84,-157,168,162,5,'#0b151e','#586974',3);
    c.save();rect(-73,-145,146,145,ramp(c,-145,145,['#a0efd7','#16524d','#285855']));
    for(let i=0;i<5;i++)rect(-70+i*34,-145,3,145,'#123b44');
    rect(-69,-103,138,26,'#49685d');
    label(c,'↑',0,-93,40,'#bdf9e6',600,'center');
    const door=73*(1-open);
    if(s.mode==='rise'){
      const up=smooth(s.t/1.38);
      c.save();c.beginPath();c.rect(-73,-145,146,180);c.clip();
      c.translate(0,20-up*183);
      rect(-68,-94,136,95,'#0c292c85');
      for(const i of [-1,1]){
        rect(i*60-3,-110,6,110,'#264645');rect(i*60-1,-108,2,107,'#bcd6bb');
      }
      tube(-66,-88,66,-88,4);
      rect(-72,-2,144,13,'#15222d');rect(-72,-3,144,4,'#a2b9ae');
      for(let j=0;j<10;j++)path(c,[-66+14*j,4,-72+14*j,10],'#e8b360',4);
      glow(0,-2,80,7,'#acf8da5a');
      c.restore();
    }
    for(const dir of [-1,1]){
      c.save();c.scale(dir,1);
      const u=73-door;
      c.beginPath();c.rect(u,-145,door,145);c.clip();c.translate(u,0);
      rect(0,-145,73,145,ramp(c,-145,145,['#0d1924','#34434a','#111c24']));
      rect(1,-145,4,145,'#657274');rect(5,-145,2,145,'#08111b');
      rect(7,-73,68,6,'#a3916650');
      for(let j=0;j<5;j++)rect(29,-38+4*j,33,1.9,'#0d1620');
      path(c,[17,-130,53,-130,64,-116,64,-57,16,-57,16,-130],'#0a1a2666',2);
      c.restore();
    }
    c.restore();
    for(const k of [-1,1])rect(78*k-1.6,-135,3.2,112,tint+'79');
    box(c,-27,-188,54,23,3,'#151c23');
    rect(-22,-185,44,16,tint);
    glow(0,-180,63,38,tint+'52');
    path(c,[-7,-174,0,-182,7,-174],'#192732',2.4);
    rect(-98,0,196,7,'#16242b');rect(-98,0,196,1.6,'#879598');
    glow(0,20,45,103,tint+'22');
    if(open>0){
      c.save();c.globalAlpha=open;
      glow(0,-48,153,148,'#7effcb53');glow(0,27,105,73,'#83ecbe43');
      path(c,[-65,3,65,3,169,130,-167,130],null,0,ramp(c,3,127,['#a3ffe389','#73fdda00']));
      c.restore();
    }
    c.restore();
  }
  function cell(x,y,k=1){
    c.save();c.translate(x,y);c.scale(k,k);
    glow(0,0,45,48,'#ffb83b78');
    box(c,-11,-18,22,36,3,'#a97832','#231819',2);
    rect(-7,-22,14,4,'#ecd18a');
    rect(-10,-13,20,26,grad(-10,0,10,0,['#f99017','#fff5a2','#f8c03d','#a8640d']));
    rect(-7,-13,4,26,'#fff4bf');rect(1,-18,2,36,'#733708');
    for(let y=-10;y<12;y+=6)rect(5,y,6,2,'#633912');
    c.restore();
  }
  function equipment(i,mirror=false){
    const x=mirror?0:stations[i]-s.camera;
    if(abs(x)>738)return;
    const color=i===0?'#ffe195':i===1?'#ff3e32':s.power?'#76fbd7':'#ffc665';
    if(!mirror){
      // Reuse a broken, defocused reflection for each physical device state.
      const key=i*2+(i===0?+s.core:i===2?+s.power:0);
      if(!reflections[key]){
        const source=cache(128,148,()=>{
          c.translate(64,3);c.scale(1,-1);equipment(i,true);
        });
        const wet=cache(128,148,()=>{
          c.filter='blur(2.4px)';c.drawImage(source,0,0);
        });
        reflections[key]=cache(144,148,()=>{
          for(let j=0;j<148;j+=3){
            const dx=8+sin(j*.37)*j*.032+(noise(j)-.5)*j*.065;
            c.drawImage(wet,0,j,128,3,dx,j,128,3);
          }
          c.globalCompositeOperation='destination-in';
          rect(0,0,144,148,ramp(c,0,147,['#ffffff82','#ffffff58','#ffffff39','#ffffff00']));
        });
      }
      c.drawImage(reflections[key],x-72,-5,144,131);
    }
    c.save();c.translate(x,-6);
    path(c,[-23,-1,22,-1,79,42,21,42],null,0,grad(0,0,0,42,['#050b175e','#09132300']));
    glow(0,3,73,13,'#040912bf');
    if(!mirror&&(i||!s.core)){
      glow(0,35,43,99,color+'23');
      glow(0,15,21,81,color+'30');
    }
    box(c,-34,-10,68,12,2,'#15212a','#061016',1.8);
    rect(-28,-11,56,4,'#748487');
    if(!i){
      tube(0,-62,0,-12,28);
      box(c,-28,-65,56,13,3,'#1a2835','#526168',2);
      rect(-24,-65,48,4,s.core?'#405665':'#efd180');
      for(const dir of [-1,1]){
        c.save();c.scale(dir,1);
        path(c,[25,-61,13,-86,14,-103,27,-103,23,-90,29,-67],null,0,'#2c3b42');
        path(c,[19,-89,20,-99,25,-99],'#657874',1.8);
        c.restore();
      }
      if(!s.core)cell(0,-88+sin(clock*3)*1.5);
      else rect(-5,-66,10,4,'#18232b');
    }else if(i===1){
      tube(0,-91,0,-11,41);
      path(c,[-24,-12,-29,-99,-21,-117,20,-117,29,-112,31,-12],null,0,'#1a2730');
      path(c,[-21,-113,-13,-120,26,-120,31,-112],null,0,'#bcc2bb');
      rect(-26,-110,7,92,grad(-26,0,-19,0,['#b6bab3','#596873']));
      box(c,-16,-116,38,103,4,grad(-16,0,23,0,['#a23530','#df493f','#7d1d1b']),'#190e15',1.2);
      rect(21,-116,2,97,'#c0c6c4');
      rect(-7,-102,21,76,'#591e26');
      rect(-4,-101,14,39,'#160d1b');
      for(let j=0;j<7;j++)rect(-2,-95+j*4,10,2,noise(floor(clock*5)+j)>.4?'#f04131':'#862126');
      rect(-12,-44,31,9,'#1c1924');
      for(let j=0;j<4;j++)rect(-10+j*7.3,-42,5,4,!mirror&&s.slots[j]?'#ffebc1':'#621e19');
      box(c,-35,-98,21,31,2,'#101722','#7b8b92',1.5);
      rect(-32,-94,15,20,'#fd523a');
      emblem(-25,-84,8,'#28141a');
      rect(-11,-111,27,4,'#ff8879');
      glow(0,-93,52,68,'#ff343343');
      for(const z of [-108,-21])screw(27,z,1.5);
    }else{
      tube(0,-100,0,-11,19);
      box(c,-32,-107,64,69,4,'#3a4850','#121b28',3);
      rect(-28,-104,56,8,color);
      rect(-27,-94,54,50,'#182432');
      disc(0,-67,19,'#192831','#475966',3);
      c.save();c.translate(0,-67);c.rotate(mix(PI*.48,PI*1.52,mirror?+s.power:smooth(s.gate)));
      path(c,[-3,0,-3,24],'#9da59f',7);
      box(c,-10,20,21,10,2,'#df8b33','#322224',1.8);c.restore();
      screw(0,-67,5);
      glow(0,-102,49,26,color+'52');
      for(let j=0;j<5;j++)rect(21,-85+j*8,3,4,j<=s.gate*4?color:'#5a4733');
    }
    c.restore();
  }
  function operator(turn=0,portrait,lightPass=false){
    const x=portrait?0:s.x-s.camera;
    if(!portrait&&s.mode==='won')return;
    const departure=!portrait&&s.mode==='rise'?smooth(s.t/1.38):0;
    const k=1-departure*.24;
    const walk=portrait?0:s.run,step=s.stride;
    // Keep self-lit parts out of the skylight shadow. Their transforms follow
    // the joints so both the floor reflection and the light sources stay aligned.
    const lamps=[];
    function lit(draw){
      if(!lightPass){draw();return;}
      const m=c.getTransform(),alpha=c.globalAlpha;
      lamps.push(()=>{
        c.setTransform(m.a,m.b,m.c,m.d,m.e,m.f);c.globalAlpha=alpha;draw();
      });
    }
    // Let the hand lead the shoulder into the reader. On release the wrist
    // rolls back into view before the camera reaches the wide shot.
    const link=!portrait&&s.mode==='link',u=portrait||!s.settle?3:2.45-s.settle;
    const reach=link?smooth((s.t-.10)/.42):s.settle&&!portrait?1-smooth((u-.17)/.29):
      portrait?0:sin((1-s.reach/.72)*PI);
    const twist=link?smooth((s.t-.37)/.60):1-smooth((u-.14)/.34);
    const check=reduced?0:smooth((u-.15)/.23)*(1-smooth((u-.53)/.39));
    const glance=reduced?0:smooth((u-.56)/.56)*(1-smooth((u-1.53)/.43));
    const inspect=reduced?0:smooth((u-.78)/.49)*(1-smooth((u-1.41)/.42));
    const tuck=reduced?0:smooth((u-1.65)/.36)*(1-smooth((u-2.03)/.41));
    const beacon=reduced?0:smooth((u-.42)/.26)*(1-smooth((u-2.02)/.36));
    const look=(stations[s.goal]-s.x)*s.face<0?glance:0;
    const dip=link?sin(PI*smooth(s.t/.57)):sin(PI*smooth((u-.24)/.42));
    const pivot=sin(PI*look);
    const load=link?5*dip+4*twist:3*twist-6*check-7*glance-2*tuck;
    const bob=portrait?0:-abs(cos(step))*4.3*walk+sin(clock*2.52)*1.55*(1-walk)+5*dip+2*reach+5*pivot+3*tuck;
    const swivel=smooth((turn-.08)/.84);
    c.save();
    if(departure>0){
      c.beginPath();c.rect((stations[3]-s.camera)*.82-72,-165,144,191);c.clip();
    }
    c.translate(mix(x,(stations[3]-s.camera)*.82,departure),-departure*183);c.scale(k*(portrait?1:s.face),k);
    if(!portrait){
      glow(0,0,47,10,'#000612c9');
      oval(c,0,1,25,3.4,'#040d17b6');
    }
    // Alternating support and swing legs. The trailing ankle lifts before the knee
    // passes the hip, while the planted foot tracks the floor.
    for(const side of [-1,1]){
      const phase=step+(side>0?0:PI),lift=max(0,cos(phase));
      const fx=side*(9+6*twist+4*check+4*glance)*(1-walk)+sin(phase)*23*walk-4*glance;
      const fy=-5-16*lift*walk-(side<0?6*dip+6*pivot:0);
      const hip=side*7-3*walk+load,hy=-45+bob;
      const knee=mix(hip,fx,.48)+6+10*lift*walk+6*dip-8*swivel-12*look,ky=mix(hy,fy,.48)-2.5;
      path(c,[hip,hy,knee,ky,fx,fy],'#0a141e',14);
      path(c,[hip-1,hy,knee-2,ky+1],side<0?'#28343f':'#515d60',8.5);
      path(c,[knee-2,ky,fx-3,fy],'#142634',11);
      path(c,[knee+1,ky+4,fx+1,fy-4],side<0?'#425462':'#a2b3b0',6);
      disc(knee,ky,6,'#222c35','#131b1f',2);disc(knee+1,ky,2.4,'#899390');
      box(c,fx-9-5*look,fy-4,23,9,3,'#151b24','#07101a',1.5);
      rect(fx-8-5*look,fy+2,21,2.6,'#10141c');rect(fx+7-19*look,fy-4,5,3,'#879296');
    }
    c.translate(load,-48+bob);
    c.rotate(walk*.16+reach*.22*(1-.84*turn)-.19*check-.14*glance+.06*dip+.18*tuck);
    const shoulder=8+10*turn-16*look;
    function arm(side){
      const near=side>0,sx=near?shoulder:-8-10*turn,sy=-23;
      const swing=walk*(14-19*sin(step)*side);
      let ex=sx+5+swing,ey=5-16*walk;
      if(near){
        ex=mix(ex-12*look,36-2*turn,reach);
        ey=mix(ey-5*look,-20-14*twist,reach);
        ex=mix(ex,34-4*turn,check);ey=mix(ey,-43+15*turn,check);
        ex=mix(ex,(1-2*look)*36,inspect);ey=mix(ey,-31,inspect);
        ex=mix(ex,24,tuck);ey=mix(ey,-27,tuck);
      }else{
        ex+=8*reach-16*turn-10*check+22*look;ey-=8*reach+9*check+12*look;
      }
      // Equal-length links. Use the downward elbow solution, so the wrist can
      // slide up the contacts without stretching either segment of the forearm.
      const dx=ex-sx,dy=ey-sy,d=hypot(dx,dy);
      const bend=(near?1-2*look:1)*Math.sqrt(max(0,18*18-d*d*.25))/d;
      const ax=(ex+sx)*.5-dy*bend,ay=(ey+sy)*.5+dx*bend;
      path(c,[sx,sy,ax,ay,ex,ey],'#0b1722',11.4);
      path(c,[sx,sy,ax,ay],near?grad(sx,sy,ax,ay,['#283844','#7a8382','#344757']):'#222b35',7);
      disc(ax,ay,5.25,'#172431','#6a7c7f',1.2);
      disc(ax,ay,2.4,'#080e16','#949f99',.65);
      c.save();c.translate(ax,ay);c.rotate(Math.atan2(ey-ay,ex-ax));
      if(near&&pivot)c.scale(min(1,hypot(ex-ax,ey-ay)/18),1);
      box(c,2,-4.5,15,9,3,near?grad(0,-4.5,0,4.5,['#bdcdc5','#94a7a5','#6a7b80','#304554']):'#202c37');
      if(near){
        rect(4,-4.5,1.7,9,'#263845');rect(7,-2.35,6,.83,'#e3e1d4');
        rect(7,-1,2.8,.52,'#425364');rect(14,-4,1.4,8,'#2e495b');
      }
      c.restore();
      c.save();c.translate(ex,ey);
      const angle=near?.92*(1-reach)-check*2.36+1.52*look+(1.33*look-.2)*inspect-1.58*tuck-.16*twist:.48;
      c.rotate(angle);
      disc(0,0,5,'#142433','#354654',.7);
      for(const i of [-1,1]){
        const finger=(3.25+3*check+1.2*inspect)*i;
        path(c,[2,2*i,7,finger,10,finger*.68],'#4b5e69',2.4);
        path(c,[7,finger,9.5,finger*.68],'#c1cebf',1.28);
      }
      if(near&&reach+check+beacon+walk>.01)lit(()=>{
        c.globalAlpha*=min(1,(reach+check)*2+beacon+walk*.78);
        const flare=1+check*.76+.22*sin(twist*PI)-.44*walk;
        path(c,[6,-2,86,-18,86,17,6,2],null,0,grad(6,0,86,0,['#ceffff73','#87f7f700']));
        glow(6,0,22*flare,22*flare,'#a6fbffb0');disc(6,0,2.5,'#fff9ed');
        glow(6,0,54*flare,2.3*flare,'#d4fffc7c');
      });
      c.restore();
    }
    arm(-1);
    // Ceramic shell, spare pack, telescoping antenna, ribbed waist and lens.
    box(c,-13,-27,26,31,8,'#0a151d','#0d1722',3);
    for(let i=0;i<3;i++)rect(-11,-9+i*5,22,2,'#434d56');
    box(c,-18,-39,36,28,8,grad(-13,-37,12,-14,['#e2dfca','#798e93','#26394a']),'#11202b',2);
    // At the workstation, the shoulder rolls towards the lens. The far side of the
    // pack comes into view while the front lens disappears around the curved shell.
    const width=12+19*turn;
    c.save();c.translate(-23+7*turn+34*look,-35);c.globalAlpha*=1-pivot;
    box(c,0,0,width,29,3,grad(0,0,width,0,['#f57249','#963126','#491c24']),'#111b27',1.8);
    rect(2,1.5,2.1,17,'#e8814d');rect(width-3,3,2,8,'#ffd3ab77');
    if(turn>0){
      c.save();c.globalAlpha*=smooth(turn*1.6);c.translate(width/2,13.2);c.scale(turn,.98);
      box(c,-14,-13,28,26,4,grad(-13,-12,11,11,['#67767b','#263c47','#0f202d']),'#111b27',.8);
      box(c,-11,-10,22,18,3,'#182937','#6d7f81',.6);
      disc(0,-1,7.7,'#0a1422','#426573',1.3);
      emblem(0,-1,6,'#a3b8b2',.2);
      for(let j=0;j<7;j++)rect(-8+j*2.54,9.7,1.5,1.8,'#060e1a');
      for(const dir of [-1,1])screw(11*dir,-9,.63);
      c.restore();
    }
    if((portrait||s).core)lit(()=>cell(2,13,.55));
    else if(lightPass)lit(()=>{
      rect(3,6,2.4,6,'#ff8368');
      glow(4,9,10,12,'#f4513053');
    });
    c.restore();
    const mast=-23+9*turn-8*dip-4*walk*sin(step)+46*look,tip=-69+sin(clock*2)*2+6*dip-4*pivot;
    path(c,[-14+5*turn+28*look,-36,mast,tip],'#1b2c39',2.5);
    disc(mast,tip,2.5,'#ff7950');
    c.save();c.translate(2-5*look,-46+2*dip);
    c.rotate(sin(clock*.9)*.055-reach*.18*(1-turn)+check*.34+glance*.14-.10*inspect+.29*tuck);
    box(c,-19,-18,40,30,11,grad(-4,-18,4,18,['#efe9ce','#bcc7c2','#425462']),'#172834',1.6);
    path(c,[-14,-13,-9,-18,4,-18,10,-16],'#fff4cc',2.2);
    if(turn>0){
      c.save();c.globalAlpha*=turn;
      box(c,-18,-17,38,27,10,grad(-3,-16,3,10,['#9da8a4','#455c69','#13263b']));
      path(c,[-18,-2,-10,1,12,1,21,-4],'#131f26',1.35);
      path(c,[-17,-1,-10,2,12,2,19,-2],'#bdd1bf6d',.5);
      for(let j=0;j<6;j++)rect(-6+j*2.5,-11,1.25,7,'#233342');
      rect(-3,4,7,1.2,'#ed5c35');glow(0,4.5,7,3,'#f74b2d8e');
      c.restore();
    }
    c.save();
    c.translate(16*turn-17*look,0);c.scale(1-.8*turn,1);c.globalAlpha*=1-smooth((turn-.48)/.42);
    box(c,-6,-12,29,20,7,'#111f2a','#4d616a',1.8);
    rect(-.5,-8,20,3,'#174958');
    lit(()=>{
      rect(5-8*look,-6,13,3.3,'#b5fffc');
      rect(17-8*look,-6,3,3.2,'#fffdf2');
      glow(15-8*look,-5,24,17,'#79ecf7a3');
      if(!portrait){
        c.translate(19-15*look,-5);c.scale(1-2*look,1);
        if(abs(1-2*look)>.03)path(c,[0,-2,129,-21,129,22,0,2],null,0,grad(0,0,129,0,['#b7fff75a','#b7fff700']));
      }
    });
    c.restore();
    const ear=-12+28*turn+27*look;
    c.save();c.globalAlpha*=1-4*look*(1-look);
    disc(ear,-1,6,'#14222b',grad(ear,-7,ear,5,['#d2d3bb','#53656b']),2);
    disc(ear,-1,3,grad(ear,-4,ear,1,['#ea8354','#aa362c']));
    if(turn>.1){
      c.save();c.globalAlpha*=turn;
      path(c,[ear-3,-6,ear,-7,ear+3,-6],'#fbf2cc',.4);
      path(c,[ear-2,-2,ear+2,-2],'#f4af66',.45);c.restore();
    }
    c.restore();c.restore();
    arm(1);
    disc(shoulder,-23,8,grad(shoulder,-31,shoulder,-15,['#b7bfb6','#354952']),'#16232d',2);
    disc(shoulder,-23,6,grad(shoulder,-29,shoulder,-17,['#da6244','#853020']));
    disc(shoulder+1,-24,2.6,'#dfdbac');
    if(turn>.1){
      c.save();c.globalAlpha*=turn;
      for(let i=0;i<6;i++)disc(shoulder+7*sin(i*tau/6),-23+7*cos(i*tau/6),.48,'#18262f');
      glow(shoulder+12,-22,13,16,'#f6604361');c.restore();
    }
    if(!portrait&&s.flash>0)glow(-13,-27,68*s.flash,68*s.flash,'#ffca6866');
    c.restore();
    if(lightPass){
      // The window edges cut across the whole moving body in world space.
      // Hot metal, moving lights and their reflections are added after the mask.
      c.save();c.translate(x,0);
      const shade=c.createLinearGradient(-68,-46,68,-75);
      for(let j=0;j<=8;j++){
        const q=s.x-68+17*j,pane=Math.round((q-70)/321),offset=abs(q-70-pane*321);
        const sun=aperture(pane)?smooth((aperture(pane)+14-offset)/36):0;
        const bounce=max(smooth((119-abs(q-690))/66)*.7,smooth((99-abs(q-175))/57)*.22,
          s.gate*smooth((230-abs(q-1280))/116)*.74);
        shade.addColorStop(j/8,'rgba(5,14,24,'+(.947-.89*max(sun,bounce))+')');
      }
      c.globalCompositeOperation='source-atop';c.globalAlpha=1-smooth(turn/.18);
      rect(-68,-143,136,157,shade);
      c.globalCompositeOperation='source-over';
      for(const draw of lamps)draw();
      c.restore();
    }
  }
  function serviceHall(){
    buildRoom();
    const {camera}=s;
    rect(-712,-482,1424,25,'#091420');
    c.drawImage(back,-940-.58*camera,-283);
    for(const hub of [-535,207,1044,1430]){
      const x=hub-.58*camera;
      if(abs(x)>730)continue;
      c.save();c.translate(x,-138);c.rotate(.19+(s.power?clock*1.52:0));
      for(let j=0;j<3;j++){
        path(c,[5,-11,53,-24,42,-40,28,-42,0,-12],null,0,'#1a2c39da');
        if(s.power)path(c,[53,-24,42,-40,28,-42],'#a2efcb73',2.2);
        c.rotate(tau/3);
      }
      if(s.power)disc(0,0,9,'#73bcaf66');
      c.restore();
    }
    // Cache the perspective plane between the turning fans and the foreground.
    if(!s.vx&&abs(camera-focus())<.05){
      if(!wall||abs(wallX-s.camera)>.1){
        wallX=s.camera;
        wall=cache(w,h,()=>{
          c.translate(w/2,base);c.scale(scale,scale);skyAndFloor();
        });
      }
      c.drawImage(wall,-w/(2*scale),-base/scale,w/scale,h/scale);
    }else skyAndFloor();
    glow(275-s.camera*.77+27*sin(clock*.19),-55,405,118,'#88ac9951');
    glow(376-s.camera*.79,-12,237,33,'#cee5ca30');
    if(s.gate>0){
      c.save();c.globalAlpha=s.gate;
      rect(-680,-436,1360,716,ramp(c,-432,713,['#66e2d209','#5adae229','#27afad12']));
      glow(1104-camera,-145,564,341,'#52e4c535');c.restore();
    }
    lift();equipment(0);equipment(2);
    // Hanging bus lines on a secondary plane. A few have loose tips in the draft.
    for(const [x,z,len] of [[-117,1.31,251],[303,1.13,171],[1213,1.39,189],[1490,1.21,314]]){
      const a=(x-s.camera)*z,top=-386+50*(1.34-z);
      if(abs(a)>700)continue;
      c.beginPath();c.moveTo(a,top);c.bezierCurveTo(a+12,top+69,a-25,top+len*.75,a+sin(clock*.65+x)*6,top+len);
      c.lineWidth=z*3.1;c.strokeStyle='#07131ad9';c.stroke();
      rect(a+sin(clock*.65+x)*6-3,top+len-1,6,8,'#11191d');
    }
  }
  function workbench(turn,shift){
    equipment(1);
    c.save();c.translate(shift,0);
    if(turn<.18&&s.mode!=='rise'&&s.mode!=='won'){
      const output=c,x=s.x-s.camera,density=small?1.3:1;
      if(!silhouette)silhouette=cache(360*density,270*density,()=>{});
      c=silhouette.getContext('2d');c.clearRect(0,0,silhouette.width,silhouette.height);
      c.save();c.scale(density,density);c.translate(180-x,204);
      operator(turn,null,true);
      c.restore();c=output;
      c.save();c.beginPath();c.rect(x-180,0,360,166);c.clip();
      c.scale(1,-.78);c.globalAlpha=.083*(1-smooth(turn/.18));
      c.drawImage(silhouette,x-180,-204,360,270);c.restore();
      c.drawImage(silhouette,x-180,-204,360,270);
    }else operator(turn);
    c.restore();
  }
  function foreground(){
    const west=(122-s.camera)*1.58,east=(844-s.camera)*1.94;
    if(abs(west)<818)c.drawImage(skid,west-143,-168,336,286);
    if(abs(east)<840)c.drawImage(spool,east-166,2);
    // The disconnected pump lead in front of the catwalk can occlude a crossing.
    const cable=(571-s.camera)*1.69;
    if(abs(cable)<730){
      c.save();c.translate(cable,-474);c.rotate(.018*sin(.91*clock+.7));
      c.drawImage(loom,-58,0);c.restore();
    }
    const lead=(787-s.camera)*1.47;
    if(abs(lead)<695){
      c.save();c.translate(lead,0);
      const x=7*sin(clock*.65);
      c.beginPath();c.moveTo(7,-410);
      c.bezierCurveTo(10,-309,-24,-212,-1,-150);
      c.bezierCurveTo(14,-103,-7,-75,x,-26);
      c.strokeStyle='#06101ca8';c.lineWidth=7;c.stroke();
      c.strokeStyle='#101e25de';c.lineWidth=3.5;c.stroke();
      box(c,x-4,-35,9,15,2,'#0c161b');
      rect(x-4,-32,9,2,'#938363aa');
      const drop=clock*.62%1;
      if(drop<.8)oval(c,x,-18+121*drop*drop,1,1+2*drop,'#9ccde2b6');
      else oval(c,x,59,(drop-.8)*115,(drop-.8)*23,null,'#a7def071',.9);
      c.restore();
    }
    for(let i=0;i<78;i++){
      const d=.64+noise(i-253)*1.6,x=(noise(i+90)*1970-235-s.camera)*d+sin(i+clock*.61)*8;
      if(abs(x)>662)continue;
      const y=-266+((noise(i+13)*450+clock*5)%450);
      disc(x,y,.23+noise(i+462)*.97,d>1.91?'#c5dae135':'#e3eff24c');
    }
    for(const [x,z,dir] of [[344,1.98,1],[917,2.81,-1],[1319,2.31,1]]){
      const px=(x-s.camera)*z;
      if(dir*px>1210||dir*px< -726)continue;
      c.save();c.translate(px,108*(z-1)+95);c.scale(dir,1);
      c.drawImage(front,-534,-237);c.restore();
    }
    const near=(301-s.camera)*2.21;
    if(near>-734&&near<1080){
      c.save();c.translate(near-327,small?57:-49);
      c.drawImage(manifold,0,0);
      glow(182,44,260,104,'#799f8540');
      c.restore();
    }
  }
  function room(){
    const engage=s.mode==='link'?smooth((s.t-.46)/.875):s.mode==='return'?1-smooth(s.t/.62):0;
    const push=reduced||s.near!==1?0:engage;
    const fade=push?smooth((push-.83)/.165):smooth((engage-.62)/.37);
    if(fade>=.999){rect(0,0,w,h,'#030316');return;}
    // The camera arcs towards the near shoulder and passes the red casing.
    // The distant wall occupies a separate focal plane and moves much less.
    const actor=s.x-s.camera,station=stations[1]-s.camera;
    const turn=smooth((push-.055)/.63),pass=smooth((push-.692)/.292);
    const gap=52-43*smooth((push-.19)/.62);
    const shift=(station-actor-gap*s.face)*turn;
    const lens=1+(small?8.8:24)*Math.pow(push,2.4);
    const target=actor*push+shift+s.face*(14*push+9*push*push+(small?59:84)*pass+(small?3*turn:0));
    const cy=mix(base-71*scale,h*.52,push);
    if(push>.08){
      if(!hall)hall=cache(Math.ceil(w*.62),Math.ceil(h*.62),()=>{
        c.scale(.62,.62);c.translate(w/2,base);c.scale(scale,scale);serviceHall();
      });
      const far=1/(1-.69*push);
      c.save();
      c.translate(w/2-target*.63,cy+255*push*push);
      c.scale(far,far);
      c.drawImage(hall,-w/2,-base+71*scale,w,h);
      c.restore();
      rect(0,0,w,h,'rgba(2,10,19,'+(.91*push)+')');
    }else{
      c.save();c.translate(w/2,base);c.scale(scale,scale);serviceHall();c.restore();
    }
    // Focus falls away at the contact plate. Blur once on the combined lens image,
    // leaving text, the readback light and the room's noise grain pin-sharp.
    const output=c,blur=smooth((push-.60)/.31);
    if(blur){
      if(!close)close=cache(w,h,()=>{});
      c=close.getContext('2d');c.clearRect(0,0,w,h);
    }
    c.save();c.translate(w/2,cy);c.scale(scale*lens,scale*lens);
    c.translate(-target,71);
    workbench(turn,shift);
    if(push<.49)foreground();
    c.restore();
    if(blur){
      c=output;c.save();
      c.filter='blur('+(blur*(small?5:9)).toFixed(2)+'px)';
      c.drawImage(close,0,0);c.restore();
    }
    if(!falloff)falloff=cache(w,h,()=>{
      const vignette=c.createRadialGradient(w/2,base-78,48,w/2,base-78,w*.44+h*.32);
      vignette.addColorStop(0,'#03081b00');vignette.addColorStop(.63,'#010a1624');vignette.addColorStop(1,'#010510cd');
      rect(0,0,w,h,vignette);
    });
    c.drawImage(falloff,0,0);
    if(fade>0)rect(0,0,w,h,'rgba(3,3,22,'+fade+')');
  }

  function overlay(){
    if(s.mode==='won'||s.mode==='rise'){
      const v=s.mode==='won'?1:smooth((s.t-.55)/1.1);
      rect(0,0,w,h,'rgba(2,10,19,'+v*.63+')');
      if(!v)return;
      c.save();c.globalAlpha=v;
      emblem(w/2,h/2-78,48,'#bbfddf',clock*.18);
      label(c,'中继恢复',w/2,h/2+8,small?34:44,'#efffff',600,'center');
      label(c,'巡检完成   /   '+duration(s.elapsed),w/2,h/2+61,small?17:23,'#9bcec9',400,'center',mono);
      box(c,w/2-104,h-132,208,60,2,hovered==='retry'?'#537066':'#18333aac','#97c8bb',1.2);
      label(c,'重新巡检',w/2,h-102,20,'#d7f0e2',500,'center');
      c.restore();return;
    }
    if(s.mode==='return'&&s.t<.37)return;
    const goal=s.goal,travel=s.visit!==-1;
    if(s.mode==='walk'){
      for(const i of travel?[s.visit]:[goal,1]){
        const x=screen(stations[i]),y=base-(i===3?224:154)*scale;
        if(x<12||x>w-12)continue;
        const hot=hovered==='station'+i;
        c.save();c.translate(x,y+sin(clock*2.7)*2);
        c.shadowBlur=6;c.shadowColor='#020a12';
        const col=i===1?'#ff8b79':i===0?'#ffe9b8':'#b0fbd9';
        path(c,[-8,-5,0,2,8,-5],col,hot?3.6:2);
        if(hot||(!travel&&s.near===i))label(c,names()[i],0,-26,small?17:20,'#f3ffff',600,'center');
        c.restore();
      }
      rect(0,h-125,w,125,ramp(c,h-125,125,['#040a1300','#050c1473','#02060cdb']));
      if(small){
        // The small viewport cannot contain a whole corridor. Keep the two
        // available actions and the white position cursor on one physical scale.
        const x=34,y=h-88,unit=(w-2*x)/end,u=x+s.x*unit;
        rect(x,y,w-2*x,1,'#a8c1c54a');
        for(let i=0;i<stations.length;i++){
          const a=x+stations[i]*unit;
          if(i===goal)path(c,[a,y-5,a-5,y,a,y+5,a+5,y],null,0,s.core?'#b4ffed':'#ffe6a5');
          else if(i===1)rect(a-4,y-4,8,8,'#ff846e');
          else rect(a-1,y-2,2,5,'#81929b');
        }
        path(c,[u-5,y-10,u,y-3,u+5,y-10],null,0,'#fff');
        rect(u-1,y+1,2,5,'#fff');
      }
      for(const i of [goal,1]){
        const right=i===1,near=!travel&&s.near===i;
        const id='station'+i,hot=hovered===id,pushed=hot&&press?.action===id;
        const col=travel&&s.visit!==i?'#a1aeb3':right?'#ff9f93':s.core?'#bef6e5':'#f6dfb0';
        const x=right?w-(small?98:126):small?101:130,y=h-47;
        const dir=near?-1:sign(stations[i]-s.x),a=small?79:94,b=small?23:24;
        c.save();c.translate(x,y+(pushed?2:0));
        path(c,[-a+8,-b,a,-b,a,b-8,a-8,b,-a,b,-a,8-b,-a+8,-b],
          col+(hot?'d0':'67'),1.2,pushed?col+'55':hot?col+'30':'#09141dd1');
        path(c,[-a,5-b,-a+8,-b,-a+21,-b],col,1.6);
        path(c,[a,b-6,a-8,b,a-22,b],col,1.6);
        const u=(a-23)*dir;
        if(near&&!small){
          box(c,u-12,-12,25,24,3,col+'21',col+'bd',1.2);
          label(c,'E',u,1,16,col,600,'center',mono);
        }else if(near){
          disc(u,0,9,null,col,1.3);disc(u,0,4,col);
        }else{
          path(c,[u-4*dir,-6,u+2*dir,0,u-4*dir,6],col,2.4);
          if(travel&&s.visit===i)path(c,[u-12*dir,-6,u-6*dir,0,u-12*dir,6],col+'ac',1.8);
        }
        label(c,names()[i],-dir*10,.5,small?17:20,hot?'#fff':col,550,'center');
        c.restore();
      }
    }
    if(s.notice>0&&!s.ack){
      const x=small?w/2:46,y=small?h-125:h-104;
      c.save();c.shadowBlur=9;c.shadowColor='#03080b';
      c.globalAlpha=smooth(s.notice*4);
      label(c,s.note,x,y,small?17:20,'#effbf9',550,small?'center':'left');
      c.restore();
    }
  }
  const red='#ff1430',soft='#d51b34',ink='#08091a',paper='#f7ecf2';
  const type=(text,x,y,size,color=paper,align='left',weight=500)=>
    label(c,text,x,y,size,color,weight,align,/[一-龥]/.test(text)?uiFont:mono);
  function frame(x,y,a,b,color=red,l=1.27){
    c.strokeStyle=color;c.lineWidth=l;c.strokeRect(x,y,a,b);
  }
  // A dot matrix wordmark shared by the boot screen and the directory.
  function brand(x,y,k){
    const tiles=[
      ['11111','00001','00110','01000','11111'],['11111','10001','10001','10001','11111'],
      ['11110','10001','11110','10100','10011'],['10000','10000','10000','10000','11111'],
      ['10001','10001','01110','00100','00100']
    ];
    emblem(x+2.7*k,y+2.4*k,3.8*k,red);
    c.beginPath();
    for(let i=0;i<5;i++){
      const left=x+k*(8+6*i+(i>1?2:0));
      tiles[i].forEach((row,j)=>[...row].forEach((v,u)=>{
        if(v==='1')c.rect(left+u*k,y+j*k,k+.12,k+.12);
      }));
    }
    c.fillStyle=red;c.fill();
  }
  function scope(x,y,a,b){
    frame(x,y,a,b,soft);
    for(const i of [-1,1])for(const j of [-1,1]){
      const u=x+(i+1)*a/2,v=y+(j+1)*b/2;
      path(c,[u-19*i,v,u,v,u,v-19*j],red,2.4);
      rect(u-12*i-2.7,v-12*j-2.7,5.4,5.4,red);
      path(c,[u-40*i,v-5*j,u-29*i,v-5*j,u-29*i,v-11*j],soft,1);
    }
  }
  function boot(){
    const intro=s.mode==='boot',receipt=s.mode==='receipt';
    const a=small?22:103,b=w-2*a,y=small?143:151,dh=h-y-(small?171:130);
    const mid=y+dh*.473,t=s.t;
    const enter=reduced||receipt?1:smooth((t-(intro?0:.092))/(intro?.34:.14));
    const retreat=reduced?0:intro?smooth((t-1.30)/.37):receipt?smooth((t-.97)/.45):0;
    c.save();c.globalAlpha=enter*(1-smooth(retreat*1.35));
    brand(a,y-(small?56:78),small?7:10.4);
    if(!small){
      type('RLY / 06',w-a-78,y-50,17,red,'right');
      for(let j=0;j<20;j++)rect(w-a-177+j*5,y-37,1+3*noise(j),11,soft);
      frame(w-a-62,y-82,62,64);
      emblem(w-a-31,y-50,24,red);
    }
    const extent=enter*(1-smooth((retreat-.10)/.61));
    c.globalAlpha=extent;
    if(extent>.01)scope(a,y,b,dh*(.9+.10*extent));
    c.globalAlpha=enter*(1-smooth((retreat-.51)/.49));
    if(intro){
      const size=small?8.7:17,p=progress();
      c.save();c.translate(w/2,mid-6);c.beginPath();
      for(let j=0;j<33*p;j++){
        if(j/33<retreat*.87)continue;
        const a=(j-21)*.21,b=(j-9)*.26;
        const wave=.92*Math.exp(-a*a*.38)+.54*Math.exp(-b*b*.47);
        const height=(.31+abs(cos(j*.78+clock*.45))*.83)*wave;
        const n=max(1,Math.round(height*9));
        const bias=Math.round(wave*1.7*sin(j*.36+clock*.5));
        for(let i=-n;i<=n;i++)c.rect((j-16.4)*size,(i+bias)*size*.8,size*.76,size*.66);
      }
      c.fillStyle=red;c.fill();c.restore();
      type('潮汐中继',a+21,y+dh-43,small?22:36,red);
      type(pad(floor(p*100))+'%',w-a-22,y+dh-43,small?20:32,red,'right');
      type(s.memory?'演示暂存  ·  仅本次有效':s.blocked||'本机存储',a,h-(small?112:81),small?16:18,paper);
      const cue=p<1?'跳过':'继续';
      type((small?'点按':'点击或按回车')+cue+'  ›',w-a,h-(small?112:81),small?17:19,paper,'right');
    }else if(receipt){
      const r=small?60:77,reveal=reduced?1:smooth(t/.20);
      c.globalAlpha*=reveal;
      frame(w/2-r,mid-r,2*r,2*r,red,8);
      emblem(w/2,mid,r*.82,red,.21+(reduced?0:smooth(t/.54)*tau/3));
      for(let i=0;i<4;i++){
        c.save();c.translate(w/2,mid);c.rotate(i*PI/2);
        for(let j=0;j<8;j++){
          const p=(j/8+(reduced?0:t*.95))%1;
          if(p>.82)continue;
          c.globalAlpha=reveal*extent*(1-p/.82);
          const size=3+noise(i*8+j)*6;
          rect((r+14+28*p)*(noise(j+i*31)*1.8-.9),-r-12-p*43,size,size,red);
        }
        c.restore();
      }
      const data=s.slots[s.slot];
      type(status(data)+'  ·  '+position(data),w/2,mid+r+51,small?20:26,red,'center');
    }else{
      const k=small?12:19;
      type((s.tab==='save'?s.memory?'正在暂存':'正在写入':'正在读取')+'   '+pad(s.slot+1),w/2,mid-41,small?22:29,red,'center');
      for(let j=0;j<20;j++){
        const x=w/2-10*k+j*k;
        if(j/20<t/.55)rect(x,mid+4,k*.82,26,red);
        else frame(x,mid+4,k*.82,26,soft,1);
      }
    }
    c.restore();
  }
  // Rasterise the actual field droid, then use its edges and light values to drive
  // a dot-matrix return. The two scans differ only by the presence of the cell.
  function botScan(x,y,a,b,item,progress){
    const noRecord=s.tab==='load'&&!item;
    frame(x,y,a,b);rect(x,y,a,58,red);
    type(noRecord?'无记录':item?'槽位  '+pad(s.slot+1):'现场预览',x+a/2,y+29,23,ink,'center',700);
    if(noRecord){
      type('—',x+a/2,y+b*.51,32,soft,'center');
      return;
    }
    item=item||s;
    const key=+item.core;
    if(!scans[key])scans[key]=cache(180,282,()=>{
      const portrait=cache(76,132,()=>{
        c.translate(38,126);operator(0,{core:item.core});
      });
      const src=portrait.getContext('2d').getImageData(0,0,76,132).data;
      c.translate(90,145);
      frame(-83,-143,166,269,soft,1);
      for(let j=0;j<36;j++){
        rect(-82,-135+j*7,j%4?4:10,1,soft);
        rect(78,-135+j*7,4,j%4===0?4:1,j%4?soft:red);
      }
      for(const i of [-1,1])for(const j of [-1,1]){
        const x=i*82,y=j<0?-142:125;
        path(c,[x-14*i,y,x,y,x,y-14*j],red,3);
      }
      for(let j=0;j<16;j++)rect(-73,-119+j*14,145,1,'#9930333a');
      for(let j=0;j<7;j++)rect(-63+21*j,-132,1,245,'#9930333a');
      const luma=i=>src[i]*.32+src[i+1]*.54+src[i+2]*.14;
      c.translate(-74,-138);
      for(let v=1;v<131;v++)for(let u=1;u<75;u++){
        const i=(u+76*v)*4;
        if(src[i+3]<183)continue;
        const light=luma(i);
        const edge=src[i-1]<170||src[i+7]<170||src[i-301]<170||src[i+307]<170||
          abs(luma(i-4)-light)+abs(luma(i-304)-light)>51;
        if(!edge&&noise(i)>.27+light*.003)continue;
        rect(u*1.97,v*1.97,edge?2.16:1.55,edge?1.98:1.15,edge?'#ff6855':red);
      }
    });
    c.save();c.translate(x+a/2,y+228);
    c.globalAlpha*=smooth(progress*2);
    c.shadowBlur=6;c.shadowColor='#fb1b26b0';
    const scan=smooth(progress);
    if(scan>.001)c.drawImage(scans[key],0,0,180,282*scan,-90,-145,180,282*scan);
    if(scan<1)sweep(-140+260*scan);
    c.globalAlpha*=scan;
    type(item.core?'晶芯  接入':'晶芯  缺失',0,153,19,red,'center');
    type(item.power?'电闸  开启':'电闸  断开',0,183,19,red,'center');
    type('X  '+String(Math.round(item.x)).padStart(4,'0'),0,218,16,paper,'center');
    // The marker follows the selected record, even on the opposite side.
    rect(-81,243,162,1.5,soft);
    for(const station of stations)rect(-82+station/end*162,240,2,7,red);
    const marker=-81+item.x/end*162;
    path(c,[marker-5,234,marker,241,marker+5,234],null,0,paper);
    c.restore();
  }
  function sweep(y){
    rect(-81,y,163,1.8,'#ff746097');
    for(const i of [-1,1])rect(i*92-4,y-2,8,4,red);
    glow(0,y,78,10,'#fc2f2646');
  }
  function slots(t=1,exit=0){
    const d=panel(),{x,y,b,row,gap,rh,foot}=d,a=small?12:34;
    const info=s.blocked||s.error;
    const selected=s.slots[s.slot];
    const enter=smooth(t/.118)*(1-smooth((exit-.117)/.079));
    if(!enter)return;
    c.save();c.globalAlpha=enter;
    brand(x,small?37:48,small?6.6:7);
    const scopeNote=s.memory?'演示暂存  ·  仅本次有效':s.blocked?'本机存储受限':'本机存储';
    if(small){
      type(scopeNote,x,102,16,red);
      type('巡检  '+duration(s.elapsed),x,140,17,paper);
      type(status(s),w-x,140,17,paper,'right');
      const rx=w-x-89,ry=53;
      frame(rx,ry-18,89,36,soft,1);
      rect(rx+5,ry,79,1,soft);
      for(const q of stations)rect(rx+4+q/end*79,ry-4,2,9,red);
      const u=rx+5+(selected||s).x/end*79;
      path(c,[u-4,ry-11,u,ry-3,u+4,ry-11],null,0,paper);
    }else type(scopeNote,w-x,67,20,red,'right');
    frame(x,y,b,(foot-y-13)*(.86+.14*enter));
    if(!small){
      c.beginPath();
      for(const dir of [-1,1]){
        const q=dir===1?x+b:x;
        c.rect(q-1.6,y-2,3.2,15);
        c.rect(q-1.6,foot-28,3.2,15);
        for(let i=0;i<4;i++){
          const v=row+i*gap;
          c.rect(q+dir*6,v,-dir*13,1.1);c.rect(q+dir*5,v+rh,-dir*10,1.1);
        }
      }
      c.fillStyle=soft;c.fill();
    }
    for(const j of [0,1]){
      const active=(j?'load':'save')===s.tab;
      if(active)rect(x+j*b/2,y,b/2,58,red);
      else frame(x+j*b/2,y,b/2,58,soft);
      type(j?'读取  LOAD':'写入  SAVE',x+(j+.5)*b/2,y+29,small?19:23,active?ink:paper,'center',500);
    }
    for(let i=0;i<4;i++){
      const v=row+i*gap,data=s.slots[i];
      const disabled=s.blocked||(s.tab==='load'&&!data),active=s.slot===i&&!disabled;
      const l=x+a,r=x+b-a,tag=small?49:78;
      const rise=smooth((t-.045-i*.032)/.103)*(1-smooth((exit-(active?.13:i*.018))/.063));
      if(!rise)continue;
      c.save();c.translate(0,-6*(1-rise));c.globalAlpha=rise*(disabled?.49:1);
      if(active){
        rect(l,v,r-l,rh,red);
        if(!small)path(c,[r+11,v+rh/2-10,r+22,v+rh/2,r+11,v+rh/2+10],red,3);
      }else frame(l,v,r-l,rh,soft,1.25);
      if(disabled)frame(l,v,tag,rh,soft);
      else rect(l,v,tag,rh,red);
      type(pad(i+1),l+tag/2,v+rh/2,small?23:31,disabled?red:ink,'center');
      if(active)rect(l+tag,v+10,1.5,rh-20,'#560f1f88');
      const color=active?ink:paper;
      type(!data?(s.blocked?'无法读取':'空槽位'):status(data),l+tag+(small?13:24),
        v+(data?rh*.34:rh*.5),small?19:25,color);
      if(data){
        type(position(data)+(data.legacy?'  ·  旧版':''),l+tag+(small?13:24),v+rh*.73,small?14:17,active?'#35131f':'#cabac5');
        const date=new Date(data.stamp);
        const time=pad(date.getMonth()+1)+'/'+pad(date.getDate())+' '+pad(date.getHours())+':'+pad(date.getMinutes());
        type(duration(data.elapsed),r-15,v+rh*(data.stamp?.34:.5),small?18:22,color,'right');
        if(data.stamp)type(time,r-15,v+rh*.73,small?13:16,color,'right');
      }
      c.restore();
    }
    if(!small)botScan(x+b+21,y,d.wide-b-21,foot-y-13,selected,min((t-.15)/.21,1-smooth((exit-.03)/.12)));
    else{
      const item=selected||s;
      const summary=s.tab==='load'&&!selected?'暂无存档':(selected?'预览  ':'现场  ')+position(item)+'   /   '+(item.power?'闸门已开':'闸门关闭');
      type(summary,w/2,foot-38,16,red,'center');
    }
    const hot=hovered==='back';
    c.globalAlpha=smooth((t-.12)/.12)*(1-smooth((exit-.024)/.085));
    if(hot)rect(x,foot,b,58,red);
    else frame(x,foot,b,58);
    type('返回现场',x+b/2,foot+29,small?19:22,hot?ink:paper,'center');
    if(info)type(info,w/2,h-32,small?16:19,'#ffaf96','center');
    c.restore();
  }
  function confirmPanel(t=1){
    const a=small?382:676,x=(w-a)/2,y=h/2-130;
    const prev=s.slots[s.slot],load=s.tab==='load';
    const action=load?'读取':prev?'覆盖':s.memory?'暂存':'写入';
    const enter=smooth(t/.106);
    if(!enter)return;
    c.save();c.globalAlpha=enter;
    frame(x,y,a,186*enter);rect(x,y,a*enter,44,red);
    type('RLY / '+(load?'READ':prev?'OVERWRITE':'WRITE'),x+16,y+22,small?17:20,ink,'left',700);
    emblem(x+a-24,y+22,15,ink);
    c.globalAlpha=smooth((t-.058)/.103);
    const point=load?prev:s;
    type(action+'  '+pad(s.slot+1)+'  号槽位？',w/2,y+78,small?23:29,paper,'center',600);
    type(status(point)+'  ·  '+position(point),w/2,y+(prev?119:135),small?19:23,paper,'center');
    if(prev)type(load?'未保存的进度会丢失':'将替换「'+status(prev)+'  ·  '+position(prev)+'」',
      w/2,y+158,small?15:19,'#e1a3a2','center');
    c.globalAlpha=smooth((t-.093)/.12);
    for(let j=0;j<2;j++){
      const dx=x+j*(a/2+7),dy=h/2+69,b=a/2-7,active=s.accept===(j===0);
      if(active)rect(dx,dy,b,60,red);
      else frame(dx,dy,b,60);
      type(j?'取消':'确认'+action,dx+b/2,dy+30,small?19:23,active?ink:paper,'center',500);
    }
    if(s.memory)type('演示暂存  ·  仅本次有效',w/2,h/2+183,small?16:18,red,'center');
    c.restore();
  }
  function drawScreen(t){
    rect(0,0,w,h,'#030316');
    glow(w*.52,h*.5,w*.66,h*.72,'#141325d9');
    c.save();c.shadowColor='#ff132879';c.shadowBlur=small?7:11;
    if(s.mode==='slots'){
      const cancel=s.from==='confirm';
      if(cancel&&t<.12)confirmPanel(.22-1.84*t);
      slots((t-(cancel?.102:0))*(s.from==='link'?1.65:1));
    }else if(s.mode==='confirm'){
      // Let a direct tap register on its row before the other channels go dark.
      if(t<.196)slots(1,t);
      confirmPanel(t-.153);
    }else{
      if((s.mode==='reading'||s.mode==='writing')&&t<.128)confirmPanel(.23-1.8*t);
      boot();
    }
    c.restore();
    for(let y=0;y<h;y+=3)rect(0,y,w,.84,'#05040f14');
  }
  function terminal(){
    const t=reduced?2:s.t;
    // Keep changing text and the short construction animation live. Once settled,
    // the only moving part is the thin line that sweeps across the avatar.
    const settle=s.from==='confirm'?.462:s.from==='link'?.219:.36;
    if((s.mode==='slots'&&t>=settle)||(s.mode==='confirm'&&t>.37)){
      const key=[s.tab,s.slot,s.accept,hovered==='back',s.error].join('|');
      if(!screenImage||screenKey!==key){
        screenImage=cache(w,h,()=>drawScreen(1));screenKey=key;
      }
      c.drawImage(screenImage,0,0);
      if(!small&&s.mode==='slots'&&(s.tab==='save'||s.slots[s.slot])){
        const {x,y,b,wide}=panel();
        c.save();c.translate(x+b+21+(wide-b-21)/2,y+228);
        c.shadowBlur=6;c.shadowColor='#fb1b26b0';
        sweep(-140+clock*98%260);c.restore();
      }
    }else drawScreen(t);
  }
  function activity(){
    const busy=s.mode==='writing'||s.mode==='reading';
    if(!busy&&!(s.ack&&s.notice>0))return;
    c.save();c.translate(small?38:54,small?h-125:h-96);
    c.globalAlpha=busy?1:smooth(s.notice*4);
    c.shadowColor='#010713';c.shadowBlur=7;
    const wait=s.tab==='load'?'读取中':s.memory?'暂存中':'写入中';
    const done=s.memory?'已'+(s.tab==='load'?'恢复':'暂存')+'  '+pad(s.slot+1)+'  ·  仅本次有效':s.note;
    type(busy?wait+'  '+pad(s.slot+1):done,22,0,small?17:20,paper);
    if(busy){
      c.beginPath();c.arc(0,0,10,clock*10,clock*10+4.4);
      c.strokeStyle=paper;c.lineWidth=2.7;c.stroke();
    }else{
      disc(0,0,10,null,'#bbfddf',1.8);
      path(c,[-4,0,-1,3,5,-4],'#bbfddf',2);
    }
    c.restore();
  }
  function draw(ctx){
    c=ctx;c.save();
    if(['walk','link','return','rise','won'].includes(s.mode)){
      room();if(s.mode!=='link')overlay();
      if(s.mode==='return'&&s.from==='slots'&&s.t<.15&&!reduced)slots(.36-2.4*s.t);
    }else terminal();
    activity();
    texture();
    if(!grain)grain=c.createPattern(dither,'repeat');
    rect(0,0,w,h,grain);
    c.restore();
  }
  function describe(){
    const number=pad(s.slot+1),scope=s.memory?'演示暂存，仅本次有效':s.blocked||'本机存储';
    const rec=s.slots[s.slot],point=rec?position(rec)+'，'+status(rec):'空槽位';
    if(s.mode==='walk'||s.mode==='return')return (s.notice>0?s.note+'。':'')+(s.core?'背包有晶芯':'采集台有晶芯')+'，'+(s.power?'门已开':'门已关')+'。'+
      (s.near>=0?'附近设备为'+['采集台','存档终端','电闸','升降机'][s.near]+'。':'')+'目标是'+names()[s.goal]+'。点设备走近操作，或用方向键移动，E 操作。';
    if(s.mode==='won'||s.mode==='rise')return '中继恢复，巡检完成。按 R 重新巡检。';
    if(s.mode==='link'||s.mode==='boot')return '已连接零点终端，'+
      (s.mode==='boot'&&progress()===1?'扫描完成，点按或按回车继续。':'点按或按回车跳过扫描。')+scope;
    if(s.mode==='receipt')return s.note+'。'+scope;
    if(s.mode==='writing'||s.mode==='reading')return (s.mode==='writing'?(s.memory?'正在暂存':'正在写入'):'正在读取')+number;
    return (s.mode==='confirm'?'请确认':'')+(s.tab==='save'?rec?'覆盖':s.memory?'暂存':'写入':'读取')+'槽位 '+number+'，'+point+
      '。'+scope+'。'+(s.error||'')+(s.mode==='confirm'?(s.accept?'已选确认':'已选取消'):'左右切换读写，上下选槽，回车确认。');
  }
  function replay(frame){
    function tap(x,y){
      const p={x,y,id:1};down(p);up(p);
    }
    if(frame===30||frame===940)tap(w-(small?98:126),h-47);
    if(frame===307)key('ArrowUp');
    if([328,361,1040,1122,1187,1230,1330,1380,1450,1543,1630,1670,1750].includes(frame))key('Enter');
    if(frame===630||frame===749||frame===1970)tap(small?101:130,h-47);
    if(frame===1077||frame===1415)key('4');
    if(frame===1151||frame===1711)key('2');
    if(frame===1395||frame===1700)key('ArrowRight');
    if(frame===1445||frame===1745)key('ArrowLeft');
    return frame>=2260;
  }
  restart();resize(1280);readBook();
  return {get w(){return w;},get h(){return h;},state:s,resize,draw,describe,down,move,up,
    hover(p){preview(hit(p));return true;},blur:stop,key,release(k){return held.delete(k.toLowerCase());},tick,replay};
}
