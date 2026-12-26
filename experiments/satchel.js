// Wind-salt courier. The first four cells ARE the belt. Cooldowns belong to seals.
function satchel(store,reduced=false){
  const names={wind:'风印',salt:'晶印'}, colors={wind:'#ca97ff',salt:'#9af4ff'};
  const s={open:false,slots:Array(10).fill(null),cooldown:{wind:0,salt:0},focus:0,drag:null,
    stage:'fog',progress:0,last:'',notice:'',turns:0};
  const items={wind:[442,456],salt:[819,477]};
  const collected=()=>s.slots.filter(Boolean).length;
  const next=()=>s.slots.includes('wind')?'salt':'wind';
  const ease=t=>t*t*(3-2*t);
  let w,h,small,pitch,first,top,bar,buttons,offX,offY,scale;
  let clock=0,openTime=0,press,hovered,flight,flash,noticeTime=0,undo=[],art,cache={};
  let fog=1,rise=0,spell,step=0,stance=639,walk,facing=0;
  const fogOpening=()=>s.stage==='clear'&&fog>.5;
  const packed=()=>collected()-(flight?.pickup?1:0);
  const pan=()=>s.progress*(small?101:75);
  const world=(x,y)=>[x*scale+offX,y*scale+offY+pan()];
  function resize(width){
    const narrow=width<660;
    if(narrow===small)return;
    if(press)blur();
    cache={};small=narrow;w=small?430:1280;h=small?800:720;
    pitch=small?66:84;first=w/2-2*pitch;top=small?175:206;bar=h-(small?61:62);
    scale=small?.81:1;offX=w/2-640*scale;offY=small?166:0;
    buttons={bag:[w/2-(small?166:213),bar],action:[w/2+(small?166:213),bar],
      close:[w/2+(small?162:225),top-(small?60:77)],
      undo:[w/2+(small?107:151),top-(small?60:77)],hint:[w/2,top+(small?145:185)]};
    if(s.drag){
      const [x,y]=cell(s.drag.to<0?s.drag.from:s.drag.to);
      Object.assign(s.drag,{x,y});
    }
    hovered=null;
  }
  const cell=i=>[first+i%5*pitch,top+Math.floor(i/5)*pitch];
  // Keep the drop hitbox under the actual pointer. Rendering and handoff share this raised pose.
  const heldPose=d=>{
    const amount=reduced?1:ease(clamp(d.age*11,0,1));
    const inset=small?38:47;
    return {x:clamp(d.x-pitch*.14*amount,inset,w-inset),
      y:clamp(d.y-pitch*(small?.49:.52)*amount,inset,h-inset),size:1+.27*amount};
  };
  const hot=i=>[w/2+(i-1.5)*(small?63:78),bar];
  function slotAt(p,previous=-1){
    const col=(p.x-first)/pitch,row=(p.y-top)/pitch;
    if(col<-.46||col>4.46||row<-.46||row>1.46)return -1;
    // The seams belong to the closest cell. On the exact divider keep the highlighted side.
    const u=previous%5,v=Math.floor(previous/5);
    return (Math.abs(col-u)<=.5?u:Math.round(col))+5*(Math.abs(row-v)<=.5?v:Math.round(row));
  }
  function hit(p){
    const near=([x,y],r)=>Math.hypot(p.x-x,p.y-y)<=r;
    if(near(buttons.bag,small?34:43))return 'bag';
    if(near(buttons.action,small?34:43))return 'action';
    for(let i=0;i<4;i++)if(near(hot(i),small?31:38))return 'use'+i;
    if(s.open){
      if(near(buttons.close,25))return 'bag';
      if(undo.length&&near(buttons.undo,26))return 'undo';
      if(collected()<2&&Math.abs(p.x-w/2)<133&&Math.abs(p.y-buttons.hint[1])<25)return 'action';
      return '';
    }
    for(const id in items)if(!s.slots.includes(id)){
      const [x,y]=world(...items[id]);
      if(Math.abs(p.x-x)<(small?47:62)&&p.y>=y-80&&p.y<=y+38)return id;
    }
    return '';
  }
  function notify(message){
    s.notice=message;
    noticeTime=message?1.55:0;
  }
  function lift(from,x,y){
    s.drag={from,x,y,to:slotAt({x,y},from),age:0};hovered=null;
    s.focus=from;
    flight=null;notify('');
  }
  function put(to,record=true){
    const {from}=s.drag,id=s.slots[from];
    const moved=to>=0&&from!==to;
    if(!moved)to=from;
    const displaced=moved?s.slots[to]:null;
    if(moved){
      if(record)undo.push([from,to]);
      [s.slots[to],s.slots[from]]=[id,displaced];
      s.turns=undo.length;
      notify(!record?'已撤回':displaced?'已交换  ·  '+names[id]+'移至第 '+(to+1)+' 格':names[id]+(to>3?'已收进备用格':'已移至快捷栏 '+(to+1)));
    }else notify('已放回原格');
    flight=reduced?null:{id,from,to,...heldPose(s.drag),age:0,duration:displaced?.27:moved?.18:.265,displaced};
    flash={i:to,age:0};
    s.focus=to;s.drag=null;press=null;
  }
  function toggle(){
    s.drag=null;press=null;flight=null;
    s.open=!s.open;openTime=0;s.focus=Math.max(0,s.slots.findIndex(Boolean));
    notify('');
  }
  function walkTo(x){
    if(reduced||stance===x){stance=x;walk=null;facing=0;return;}
    walk={from:stance,to:x,age:0,duration:.2+Math.abs(x-stance)*.0014};
  }
  const bob=id=>reduced?0:Math.sin(clock*2.7+(id==='wind'?0:2))*4;
  function take(id){
    if(s.slots.includes(id))return;
    const to=s.slots.indexOf(null);
    const [x,y]=world(...items[id]);
    s.slots[to]=id;s.focus=to;
    walkTo(id==='wind'?572:706);undo=[];s.turns=0;
    flash=reduced?{i:to,age:0}:null;
    const receipt='拾得'+names[id]+'  ·  '+(to<4?'快捷栏 '+(to+1):'备用格');
    flight=reduced?null:{id,to,x,y:y+(s.open?-13:bob(id)-38),duration:.46,age:0,pickup:receipt};
    notify(reduced?receipt:'正在收取'+names[id]);
  }
  function cast(i){
    const id=s.slots[i];
    if(flight?.pickup)flight=null;
    flash={i,age:0};
    if(!id){notify('第 '+(i+1)+' 格为空  ·  打开行囊装入盐印');return;}
    if(s.cooldown[id]>0){
      const slot=flight?.id===id&&flight.to===i?'已移至第 '+(i+1)+' 格  ·  ':'';
      notify(slot+names[id]+'冷却中');return;
    }
    if(s.open)toggle();
    if(s.stage==='bridge'||s.stage==='delivered'){notify('晶桥已通');return;}
    s.cooldown[id]=2.8;walkTo(639);
    const blocked=id==='salt'&&s.stage==='fog';
    s.last=id;spell={id,age:0,blocked};
    if(blocked){
      const wind=s.slots.indexOf('wind');
      notify('盐雾阻挡  ·  '+(wind<0?'先拾取风印':wind>=4?'将风印移到前四格':'先用 '+(wind+1)+' 格风印'));
    }
    else if(id==='wind'){
      s.stage='clear';
      notify(!reduced&&fogOpening()?'正在驱雾':'盐雾散开  ·  用晶印架桥');
    }else{
      s.stage='bridge';notify('晶桥升起');
    }
    if(reduced){fog=+(s.stage==='fog');rise=+(s.stage==='bridge');}
  }
  function activate(action){
    if(action==='bag')toggle();
    else if(action==='undo'&&undo.length){
      const [to,from]=undo.pop();
      lift(from,...cell(from));put(to,false);
    }else if(action==='action'){
      if(collected()<2)take(next());
      else {
        spell=flight=flash=press=s.drag=walk=null;fog=1;rise=0;step=0;stance=639;facing=0;
        s.last='';s.cooldown.wind=s.cooldown.salt=s.progress=0;s.stage='fog';
        notify('重返盐岸  ·  保留当前排列');
      }
    }else if(action==='wind'||action==='salt')take(action);
    else if(action.startsWith('use'))cast(+action[3]);
  }
  function down(p){
    if(press)return false;
    const action=hit(p);
    press={id:p.id,start:p,x:p.x,y:p.y,held:0,dx:0,dy:0};
    if(s.drag){
      // A detached demonstration or a tap selection has no physical pointer.
      const d=s.drag,pose=heldPose(d);
      if(Math.hypot(pose.x-p.x,pose.y-p.y)<pitch*.47){
        press.dx=d.x-p.x;press.dy=d.y-p.y;
      }else if(action==='bag'){toggle();return true;}
      move(p);
    }else {
      press.action=action;
      press.from=s.open?slotAt(p):-1;
      if(press.from>=0){s.focus=press.from;notify('');}
    }
    return true;
  }
  function move(p){
    if(!press||press.id!==p.id)return false;
    press.x=p.x;press.y=p.y;
    if(!s.drag&&s.slots[press.from]&&Math.hypot(p.x-press.start.x,p.y-press.start.y)>5)lift(press.from,p.x,p.y);
    if(s.drag){
      const d=s.drag;
      const remaining=1-clamp(Math.hypot(p.x-press.start.x,p.y-press.start.y)/28,0,1);
      d.x=p.x+press.dx*remaining;d.y=p.y+press.dy*remaining;
      d.to=slotAt(d,d.to);
      if(d.to>=0)s.focus=d.to;
    }
    return true;
  }
  function up(p,cancelled=false){
    if(!press||press.id!==p.id)return false;
    if(cancelled)return blur();
    // jumpToMoment releases only the replay pointer. Leave the actual lifted seal in place.
    if(p.x===undefined){
      if(!s.drag&&s.slots[press.from])lift(press.from,press.x,press.y);
      press=null;return true;
    }
    move(p);
    const {from,action}=press;press=null;
    if(s.drag)put(s.drag.to);
    else if(from>=0&&slotAt(p)===from){
      if(s.slots[from])lift(from,...cell(from));
      else notify(from<4?'快捷格为空':'备用格为空');
    }else if(action&&hit(p)===action)activate(action);
    return true;
  }
  function blur(){
    if(s.drag)put(-1);
    press=hovered=null;return true;
  }
  function key(k,repeat){
    if(repeat&&!k.startsWith('Arrow'))return false;
    k=k.toLowerCase();
    if(k==='b')toggle();
    else if(k==='escape'){
      if(s.drag||press)blur();
      else if(s.open)toggle();
      else return false;
    }else if(press)return false;
    else if(s.open&&k==='z'){
      if(s.drag)put(-1);
      else activate('undo');
    }else if(s.open&&(k==='enter'||k===' ')){
      if(s.drag)put(s.drag.to);
      else if(s.slots[s.focus])lift(s.focus,...cell(s.focus));
      else notify('此格为空');
    }else if(s.open&&(k.startsWith('arrow')||s.drag&&/^[1-4]$/.test(k))){
      const i=s.focus;
      s.focus=+k?k-1:k==='arrowup'?i%5:k==='arrowdown'?i%5+5:(i+(k==='arrowright'?1:9))%10;
      if(s.drag){const [x,y]=cell(s.focus);Object.assign(s.drag,{x,y,to:s.focus});}
    }else if(s.drag)return false;
    else if(/^[1-4]$/.test(k))cast(+k-1);
    else if((k==='e'&&collected()<2)||(k==='r'&&collected()===2))activate('action');
    else return false;
    return true;
  }
  function tick(dt){
    const changing=!!(press||s.drag||flash||spell||noticeTime>0||s.cooldown.wind||s.cooldown.salt||s.stage==='bridge');
    if(!reduced)clock+=dt;
    if(walk){
      // Shorten the last stride and settle before the seal reaches the belt.
      const t=Math.min(1,(walk.age+=dt)/walk.duration);
      stance=mix(walk.from,walk.to,t+t*t*(1-t));
      facing=Math.sign(walk.to-walk.from)*ease(Math.min(t*5,(1-t)*3,1));
      if(t===1)walk=null;
    }
    openTime+=dt;
    if(press&&!s.drag&&s.slots[press.from]&&(press.held+=dt)>=.23)lift(press.from,press.x,press.y);
    if(s.drag)s.drag.age+=dt;
    if(noticeTime>0&&(noticeTime-=dt)<=0)s.notice='';
    if(flight&&(flight.age+=dt)>=flight.duration){
      if(flight.pickup){notify(flight.pickup);flash={i:flight.to,age:0};}
      flight=null;
    }
    if(flash&&(flash.age+=dt)>=.54)flash=null;
    if(spell&&(spell.age+=dt)>1.3)spell=null;
    for(const id in names)s.cooldown[id]=s.cooldown[id]>dt+1e-8?s.cooldown[id]-dt:0;
    if(s.stage!=='fog'&&fog>0){
      const opening=fogOpening();
      fog=Math.max(0,fog-dt*1.52);
      if(opening&&!fogOpening()&&s.notice==='正在驱雾')notify('盐雾散开  ·  用晶印架桥');
    }
    if(s.stage==='bridge'){
      step+=dt;
      rise=Math.min(1,rise+dt*1.2);
      if(step>.47)s.progress=reduced?1:Math.min(1,s.progress+dt*.56);
      if(s.progress>=1){s.stage='delivered';notify('风信送达  ·  盐路已通');}
    }
    return !reduced||changing;
  }
  function replay(f){
    const tap=([x,y])=>{const p={id:1,x,y};down(p);up(p);};
    if([19,201,420,983,1170,1300].includes(f))tap(buttons.bag);
    if(f===129)tap(buttons.hint);
    if(f===302)tap(world(...items.salt));
    if(f===1002)tap(hot(1));
    if(f===1064||f===1320)tap(hot(0));
    if(f===1133)tap(hot(3));
    for(const [a,b,from,to] of [[665,695,0,1],[761,805,1,3],[876,930,0,-1],[1194,1247,3,1]]){
      if(f<a||f>b)continue;
      const t=clamp((f-a)/(b-a-4),0,1);
      const [x,y]=cell(from),[u,v]=to>=0?cell(to):[first-pitch*.9,top+pitch*1.86];
      const p={id:1,x:mix(x,u,ease(t)),y:mix(y,v,t)+pitch*.39*Math.sin(t*Math.PI)};
      if(f===a)down(p);
      else if(f===b)up(p);
      else move(p);
    }
    return f>=1500;
  }

  // Projected coast. Rock strata, vegetation, evaporation pans and cast shadows are baked once.
  const shores=[
    [-60,-35,335,-30,243,40,120,72,-30,119],
    [395,-55,920,-55,940,-34,745,14,522,39,471,20],
    [1037,-50,1347,-40,1370,60,1220,49,1166,28,1025,4],
    [21,219,86,174,157,152,180,118,267,122,374,73,468,94,434,144,382,157,329,218,191,254,144,278,67,255],
    [525,97,636,59,750,51,865,82,835,118,873,156,793,196,760,190,692,230,563,196,526,168,564,136],
    [893,117,995,77,1070,98,1148,83,1202,136,1351,138,1360,460,1241,394,1188,345,1029,312,990,258,916,232,939,182],
    [33,495,134,402,246,375,339,317,490,332,524,362,611,338,675,330,729,361,820,359,885,390,938,384,1077,502,1020,557,935,580,907,639,774,688,769,795,250,810,214,670,108,611,151,550],
    [1060,766,1099,665,1170,635,1191,598,1352,513,1352,830]
  ];
  const fill=(c,pts,color)=>path(c,pts,null,0,color);
  function light(c,x,y,rx,ry,inner,outer='#ffffff00'){
    c.save();c.translate(x,y);c.scale(rx,ry);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,inner);g.addColorStop(1,outer);
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  function star(c,x,y,r,color){
    fill(c,[x,y-r,x+.19*r,y-.16*r,x+.76*r,y,x+.17*r,y+.13*r,x,y+r,x-.17*r,y+.14*r,x-.76*r,y,x-.19*r,y-.17*r],color);
  }
  function quartz(c,x,y,size,variant=0){
    c.save();c.translate(x,y);c.scale(size,size);
    light(c,6,0,25,11,'#181e32a6','#14152300');
    fill(c,[-8,2,9,6,36,0,8,-2],'#2628386b');
    for(const [u,v,a,k] of [[7,-1,.46,.74],[-6,-1,-.38,.58],[0,2,.03,1],[9,3,.54,.42],[-6,4,-.23,.4]]){
      c.save();c.translate(u,v);c.rotate(a);c.scale(k,k);
      fill(c,[-7,-1,-8,-24,0,-36,8,-25,7,0,0,3],variant?'#896655':'#447883');
      fill(c,[-7,-1,-8,-24,-2,-21,0,3],variant?'#f4c679':'#d9fff4');
      fill(c,[-2,-21,4,-24,4,0,0,3],variant?'#cb7e59':'#78c0c5');
      fill(c,[-8,-24,0,-36,4,-24,-2,-20],'#fffdee');
      fill(c,[0,-36,8,-25,4,-24],variant?'#ffcd9d':'#b8edef');
      path(c,[4,-7,4,-24,0,-36],'#ffffe4bb',.86);
      c.restore();
    }
    c.restore();
  }
  function canvasLike(c,w,h){
    if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(w,h);
    if(typeof document==='undefined')return new c.canvas.constructor(w,h);
    return Object.assign(document.createElement('canvas'),{width:w,height:h});
  }
  // Only painted layers are reusable: input, inventory, feedback and timers remain per scene.
  function layer(c,name,x,y,width,height,paint,density=c.canvas.width>w*1.25?2:1){
    let image=cache[name];
    if(!image||image.width!==width*density){
      image=cache[name]=canvasLike(c,width*density,height*density);
      const q=image.getContext('2d');
      q.lineCap=q.lineJoin='round';
      q.setTransform(density,0,0,density,-x*density,-y*density);
      paint(q);
    }
    c.drawImage(image,x,y,width,height);
  }
  function bake(main){
    let seed=173405;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const pick=list=>list[Math.floor(rnd()*list.length)];
    const base=canvasLike(main,1370,1220),c=base.getContext('2d');
    c.lineJoin=c.lineCap='round';c.translate(45,340);
    const field=Float32Array.from({length:65536},rnd);
    function noise(x,y){
      const i=Math.floor(x),j=Math.floor(y),a=ease(x-i),b=ease(y-j),k=i+j*251;
      return mix(mix(field[k&65535],field[k+1&65535],a),mix(field[k+251&65535],field[k+252&65535],a),b);
    }
    const sky=canvasLike(main,685,610),skyContext=sky.getContext('2d');
    const sea=skyContext.createImageData(685,610);
    for(let n=0;n<sea.data.length;n+=4){
      const x=n/4%685,y=n/2740,u=x/85,v=y/46;
      const shadow=18*Math.cos(u*.84)+10*Math.sin(v*.7);
      const clouds=noise(u,v)*.55+noise(u*2.7,v*2.7)*.23+noise(u*5.8,v*5.8)*.16+noise(u*13,v*13)*.06;
      const haze=Math.pow(clouds,2)*111+shadow;
      sea.data[n]=29+haze;sea.data[n+1]=47+haze;sea.data[n+2]=58+haze*1.1;sea.data[n+3]=255;
    }
    skyContext.putImageData(sea,0,0);c.drawImage(sky,-45,-340,1370,1220);
    // Warm shafts of late light over the cloud sea.
    for(let i=0;i<80;i++){
      const x=rnd()*1590-100,y=rnd()*900-130;
      light(c,x,y,200,53,'#dcfff70f','#d3e2ea00');
    }
    function tuft(x,y,r,kind=0){
      const tones=kind?['#a33d1f','#cb5423','#ffad45','#ffc44c']:['#605631','#736832','#928634','#c9a13b','#f4e486'];
      light(c,x+3,y+1,r*2,r,'#4131208c','#383d2300');
      for(let j=0;j<12;j++){
        const a=(rnd()-.55)*1.6,u=x+(rnd()-.5)*r*1.5,l=r*(.4+rnd()*1.08);
        fill(c,[u-r*.12,y,u+a*l,y-l*(.85-Math.abs(a)*.5),u+r*.13,y+1],pick(tones));
      }
    }
    function rubble(x,y,r){
      light(c,x+r*.55,y+1,r*1.7,r*.82,'#30241aaa','#18131400');
      fill(c,[x-r,y,x-.72*r,y-r*.6,x+.44*r,y-r*.88,x+r,y-r*.33,x+r*.74,y+r*.25,x,y+r*.43],pick(['#906b39','#958052','#645431','#96723e']));
      fill(c,[x-r,y,x-.72*r,y-r*.6,x+.44*r,y-r*.88,x+r,y-r*.33,x-r*.3,y-r*.05],pick(['#fff1c1','#e9c780','#f7dc9f','#cbc28c']));
      fill(c,[x+r,y-r*.33,x+r*.74,y+r*.25,x+.2*r,y+r*.31],'#402e1e70');
    }
    function bluff(shape,index){
      const points=[];
      let cx=0,cy=0;
      for(let j=0;j<shape.length;j+=2){
        const x=shape[j],y=shape[j+1],u=shape[(j+2)%shape.length],v=shape[(j+3)%shape.length];
        cx+=x;cy+=y;
        const width=(index<3?23:16)*(1+.44*Math.sin(j*1.72+index));
        const count=Math.ceil(Math.hypot(u-x,v-y)/width);
        for(let i=0;i<count;i++){
          const a=(i+.26*Math.sin(i*2.39))/count;
          points.push([mix(x,u,a)+(rnd()-.5)*9,mix(y,v,a)+(rnd()-.5)*8,145+Math.sin(x*.061)*16+rnd()*17]);
        }
      }
      cx/=shape.length*.5;cy/=shape.length*.5;
      const floor=points.flatMap(([x,y])=>[x,y]);
      const near=index>=6;
      light(c,cx+20,cy+112,235,134,'#112739b8','#0c233800');
      // Columnar basalt. Project several irregular, differently lit rock courses toward the waterline.
      const back=points.map(([x,y,d])=>[mix(x,cx,.27+.06*Math.sin(x*.071)),mix(y,cy,.33)+d+Math.sin(x*.044)*14]);
      fill(c,back.flat(),'#21212a');
      const rings=[points];
      for(const depth of [.065,.24,.55,.88,1]){
        rings.push(points.map(([x,y],j)=>{
          const seam=Math.sin(x*.021+index+depth*4)*depth*(1-depth);
          return [mix(x,back[j][0],depth*depth)+seam*32+rnd()*5-2.5,
            y+Math.max(4,(back[j][1]-y)*(depth+seam*.31)+(rnd()-.5)*depth*16)];
        }));
      }
      for(let n=rings.length-2;n>=0;n--){
        for(let i=0;i<points.length;i++){
          const j=(i+1)%points.length;
          const [a,b]=rings[n][i],[d,e]=rings[n][j],[u,v]=rings[n+1][i],[f,g]=rings[n+1][j];
          if(a<d-6)continue;
          const slope=(e-b)/Math.max(1,Math.hypot(a-d,e-b));
          const sun=.87+.23*Math.cos(a*.023+index)+.13*Math.sin(a*.058+n*.47);
          const lum=Math.floor((79+52*slope)*sun*[1,.72,.84,.48,.29][n]*(.83+rnd()*.3));
          c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.lineTo(f,g);c.lineTo(u,v);c.closePath();
          c.strokeStyle=c.fillStyle='rgb('+(28+lum)+','+(25+lum*.71)+','+(26+lum*.42)+')';c.lineWidth=1.5;c.stroke();c.fill();
          fill(c,[a,b,d,e,u,v],rnd()>.5?'#120f1c44':'#ffce821a');
          if(n<3&&rnd()>.24)path(c,[a,b,d,e],'#0f12187a',1+rnd()*2.5);
          if(n===0&&slope>.1)path(c,[a,b,u,v],'#ffbc6352',1.6);
        }
      }
      path(c,floor,'#674021',3,near?'#c5ad5c':'#b0a15e');
      c.save();c.clip();
      const wheat=c.createLinearGradient(cx-300,cy-245,cx+300,cy+225);
      for(const [stop,color] of [[0,'#a49752'],[.38,'#d5bf7d'],[.57,'#c5b567'],[.84,'#b49d4d'],[1,'#9b8947']])wheat.addColorStop(stop,color);
      c.fillStyle=wheat;c.fillRect(-80,-250,1500,1250);
      path(c,floor,'#75512088',22);
      path(c,floor,'#ffe1968f',3);
      for(let i=0;i<(near?350:95);i++){
        const x=cx+(rnd()-.5)*(near?1160:520),y=cy+(rnd()-.5)*(near?550:280),r=8+rnd()*85;
        light(c,x,y,r,r*.49,pick(['#fae4a77a','#ffde7044','#63642b39','#bd833e42']),'#faeac700');
      }
      for(let i=0;i<(near?7500:1300);i++){
        const x=cx+(rnd()-.5)*(near?1200:540),y=cy+(rnd()-.5)*(near?580:290);
        c.fillStyle=pick(['#fff9c830','#64452821','#fff6ae46','#9a631932']);
        c.fillRect(x,y,rnd()*4+.45,rnd()*1.7+.3);
      }
      c.restore();
      for(const [x,y] of points){
        if(y<cy+5&&rnd()<.3)continue;
        if(index===6&&x>600&&x<683&&y<400)continue;
        if(index===4&&x>653&&x<732&&y>191)continue;
        if(rnd()<.48)rubble(x,y,2+rnd()*6);
        if(rnd()<.34)tuft(x,y,3+rnd()*6,rnd()<.18);
        for(let j=0;j<4;j++)path(c,[x+rnd()*8,y+rnd()*5,x-6+rnd()*9,y-1],pick(['#f8dc918f','#8c622ea3','#fff4b6a3']),.7+rnd()*1.65);
      }
    }
    // A chain of salt pans, each with a compressed rim and opaque mineral deposits.
    function pans(x,y,sx,sy){
      c.save();c.translate(x,y);c.transform(sx,-.21*sx,.64*sy,.39*sy,0,0);
      for(let v=0;v<3;v++)for(let u=0;u<(v===2?2:3);u++){
        const a=u*57,b=v*49;
        box(c,a+6,b+8,56,48,8,'#35281d35');
        box(c,a,b+4,56,48,7,'#a1824a','#947643',1.5);
        box(c,a,b,56,48,7,'#c5a669','#dfc388',1.4);
        box(c,a+4,b+4,48,40,6,pick(['#a4aa87','#c5b889','#ceb67e','#90a082']),'#967643',1.5);
        path(c,[a+6,b+37,a+6,b+8,a+10,b+6,a+48,b+6],'#47321f4a',2.4);
        for(let j=0;j<24;j++){
          c.fillStyle='#fff5cd45';c.fillRect(a+6+rnd()*38,b+9+rnd()*28,2+rnd()*4,1+rnd());
        }
        path(c,[a+6,b+39,a+48,b+39,a+51,b+33],'#e8cf93',1.3);
      }
      c.restore();
    }
    function mast(x,y,h){
      const r=h/11;
      fill(c,[x-r-2,y,x+1,y+5,x+h*1.13,y+h*.38,x+h*1.23,y+h*.34],'#38301e4a');
      light(c,x,y,r*3,r,'#2116169e','#34210d00');
      path(c,[x,y,x,y-h],'#312126',r);
      path(c,[x-1.6,y-2,x-1.6,y-h],'#965133',r*.56);
      path(c,[x-r*.28,y-4,x-r*.28,y-h],'#ffde87',1.35);
      for(const k of [.06,.12,.17,.8,.86,.92])path(c,[x-r*.64,y-h*k,x+r*.62,y-h*k-1],'#f4c16d',2.3);
      oval(c,x,y-h,r*.6,r*.35,'#ffd77c','#65472c');
    }
    function ropes(x,y,u,v,sag,flags){
      for(const offset of [2,0]){
        c.beginPath();c.moveTo(x,y+offset);c.quadraticCurveTo((x+u)*.5,(y+v)*.5+sag*2+offset,u,v+offset);
        c.strokeStyle=offset?'#261318':'#b88e56';c.lineWidth=offset?2:1.2;c.stroke();
      }
      if(flags)for(let j=1;j<=11;j++){
        const t=j/12,xx=mix(x,u,t),yy=mix(y,v,t)+sag*4*t*(1-t),r=3+rnd()*3;
        fill(c,[xx-r,yy,xx+r,yy,xx+r*2,yy+r*3],pick(['#eab445','#e15a2e','#fff2c3','#398691']));
      }
    }
    function racks(x,y){
      for(let i=0;i<3;i++){
        const a=x+i*28,b=y+i*17;
        mast(a,b,37);mast(a+60,b-12,38);
        path(c,[a-5,b-34,a+66,b-48],'#3e2b1d',4);
        path(c,[a-5,b-36,a+66,b-50],'#ffe19a',1.3);
        for(let j=0;j<9;j++){
          const x=a+5+j*6,y=b-35-j*1.23;
          path(c,[x,y,x+4,y+12,x+1,y+23],pick(['#ecb460','#a4572c','#a3482e','#e7c477']),4.3);
        }
      }
    }
    function tower(x,y,k){
      c.save();c.translate(x,y);c.scale(k,k);
      fill(c,[-30,3,14,14,129,39,160,29,133,26,38,-2],'#2a181844');
      oval(c,0,1,39,15,'#654729');oval(c,0,-1,38,12,'#d5a25e');
      fill(c,[-30,0,-16,-67,16,-67,30,0,10,9,-14,8],'#f1c37a');
      fill(c,[7,-62,17,-66,30,0,10,9],'#5b3e31');
      fill(c,[-8,-65,7,-66,10,9,-10,8],'#a96838');
      fill(c,[-22,-49,17,-50,20,-42,-23,-43],'#65392476');
      path(c,[-29,-3,-9,4,10,5,29,-5],'#6c2f22',6);
      box(c,-8,-19,11,23,4,'#352423','#d39950',2);
      for(let j=0;j<4;j++)path(c,[-24+j*16,-2,-14+j*9,-59],'#6a402b',2);
      fill(c,[-33,-60,-6,-99,32,-62,11,-52,-12,-53],'#a7432a');
      fill(c,[-33,-60,-5,-99,-11,-53],'#ed8041');
      fill(c,[-6,-99,32,-62,11,-52],'#622b29');
      path(c,[-33,-60,-10,-52,10,-51,32,-62],'#ffcb71',2.3);
      path(c,[-6,-98,-5,-116],'#4c2b19',3);
      fill(c,[-6,-116,-38,-110,-25,-108,-31,-101,-5,-106],'#ed5725');
      c.restore();
    }
    for(let i=0;i<shores.length;i++){
      bluff(shores[i],i);
      if(i===2){
        c.fillStyle=ramp(c,-160,410,['#777e8a77','#87969c47','#c3c8c900']);
        c.fillRect(-45,-340,1370,590);
      }
      if(i===3){
        pans(167,196,.61,.65);tower(310,169,1.04);quartz(c,122,224,.58);
        mast(361,160,49);mast(574,154,53);ropes(360,118,574,107,55,true);
      }
      if(i===4){
        tower(610,141,.6);
        pans(720,110,.43,.38);quartz(c,791,169,.61,1);
        mast(698,152,63);mast(813,145,44);mast(1015,213,50);ropes(813,105,1015,169,61,false);
      }
      if(i===5){
        pans(1019,190,1.06,1.09);quartz(c,1141,267,.83);quartz(c,1161,273,.44,1);
        mast(1034,277,49);mast(970,432,47);ropes(1034,235,970,391,33,true);
        c.fillStyle=ramp(c,-70,500,['#7283912d','#7f89872a','#794c2e0d']);
        c.fillRect(-45,-340,1370,880);
      }
    }
    // Worn footpath and drifted deposits.
    for(let j=0;j<370;j++){
      const z=rnd(),x=637+Math.sin(z*8)*11+(rnd()+rnd()-1)*62,y=349+z*403;
      c.fillStyle=pick(['#fff5b34a','#ffeccc5c','#6a52321e']);c.fillRect(x,y,rnd()*9+2,rnd()*2+.4);
    }
    for(let j=0;j<17;j++){
      const y=347+j*18,x=642+Math.sin(j*.47)*16;
      for(let b=0;b<3;b++){
        const a=x+(b-1)*15+rnd()*7,u=y+rnd()*12;
        path(c,[a-7,u,a-10,u-4,a+1,u-8,a+9,u-6,a+6,u-1],'#8768364d',1.1,'#ffe8b24f');
      }
    }
    pans(190,447,.74,.7);pans(235,505,.69,.52);pans(810,561,.64,.59);
    racks(332,579);racks(1099,696);
    mast(206,393,47);mast(372,355,52);ropes(206,350,372,310,31,true);
    mast(438,460,52);mast(968,432,47);
    mast(591,367,32);mast(697,365,31);
    for(const [x,y,r] of [[468,340,.8],[836,475,1.27],[295,566,1.13],[383,378,.54],[580,597,.9],[960,496,.91],[741,618,1.12],[173,554,.78],[1166,697,1.18],[894,416,.66]]){
      for(let i=0;i<9;i++)rubble(x+(rnd()-.5)*r*64,y-rnd()*12,3+rnd()*6);
      const hue=x===836||x===580||x===894||x===741?1:0;
      quartz(c,x,y,x===836?.76:r,hue);quartz(c,x-17*r,y+2,r*.46,hue);
    }
    for(const [x,y] of [[82,489],[554,365],[188,481],[466,487],[869,545],[919,478],[528,572],[750,405],[315,369],[1014,518],[382,508],[1030,286],[1110,286],[367,133],[749,181],[337,192],[505,656],[746,664],[579,401],[699,527]]){
      for(let j=0;j<(x>450&&x<800?5:12);j++){
        const a=x+(rnd()+rnd()-1)*61,b=y+rnd()*16;
        if(rnd()<.72)tuft(a,b,3+rnd()*9,rnd()>.72);else rubble(a,b,3+rnd()*8);
      }
    }
    for(let j=0;j<135;j++){
      const x=rnd()*656+305,y=386+rnd()*172;
      if(x>412&&x<844&&y>408&&y<525)continue;
      if(rnd()<.34)rubble(x,y,.8+rnd()*3);else tuft(x,y,rnd()*3.5);
    }
    // Coherent colour variation across individual basalt faces and the mineral surface.
    const picture=c.getImageData(0,0,1370,1220),p=picture.data;
    for(let i=0;i<p.length;i+=4){
      const x=(i/4%1370),y=i/5480;
      const land=p[i]-p[i+2]>5;
      const val=(noise(x*.032,y*.054)-.5)*.24+(noise(x*.18,y*.24)-.5)*.18+(rnd()-.5)*.21;
      const factor=1+val*(land?.49:.13);
      p[i]*=factor;p[i+1]*=factor;p[i+2]*=factor;
    }
    c.putImageData(picture,0,0);
    const cloud=canvasLike(main,272,168),q=cloud.getContext('2d');
    const data=q.createImageData(272,168);
    for(let n=0;n<data.data.length;n+=4){
      const x=n/4%272,y=n/1088,u=x/54,v=y/45;
      const billow=noise(u+43,v)+noise(u*2.56,v*2.56)*.44+noise(u*6.66,v*6.66)*.21+noise(u*12,v*12)*.08;
      const dist=Math.hypot((x-136)/137,(y-84)/84);
      const alpha=clamp((1-dist)*.95+billow*.52-.55,0,.92)*ease(clamp((1-dist)*4,0,1));
      const tone=Math.floor(205+billow*47-y*.27);
      data.data[n]=tone;data.data[n+1]=tone+10;data.data[n+2]=tone+29;data.data[n+3]=alpha*255;
    }
    q.putImageData(data,0,0);
    return {base,cloud};
  }
  function spinner(c,x,y,k){
    c.save();c.translate(x,y);c.scale(k,k*.91);c.rotate(clock*.84);
    for(let i=0;i<5;i++){
      c.rotate(tau/5);
      path(c,[0,0,0,-52],'#583424',3.1);
      fill(c,[1,-10,12,-26,15,-52,1,-50],ramp(c,-52,42,['#fffadd','#e9c582','#bd743c']));
      fill(c,[1,-43,14,-45,15,-51,1,-50],'#d3582d');
      path(c,[12,-28,3,-23,14,-41,2,-35],'#80503380',.8);
      path(c,[-1,-5,-1,-52],'#ffe7a4',.9);
    }
    oval(c,0,0,7,7,'#cd7538','#4b2c1f',2);oval(c,-1,-1,3.8,3.8,'#ffe99f');
    c.restore();
  }
  function flag(c,x,y,k,col){
    c.save();c.translate(x,y);c.scale(k,k);
    const dy=(f)=>Math.sin(clock*4.85+f*7+x)*4*f+4*f*f;
    for(let i=0;i<18;i++){
      const a=i/18,b=(i+1)/18,u=-a*45,v=-b*45;
      fill(c,[u,dy(a),v-.6,dy(b),v-.6,dy(b)+18,u,dy(a)+18],col);
      if(i===14||i===15)fill(c,[u,dy(a),v-.6,dy(b),v-.6,dy(b)+18,u,dy(a)+18],'#fff4c2');
    }
    star(c,-14,9+dy(.3),6,'#ffe185');
    c.restore();
  }
  function courier(c,x,y){
    const t=clock*2.7;
    const walking=s.progress>0&&s.progress<1,phase=s.progress*18,foot=phase%1;
    const stride=walking?Math.sin(phase*Math.PI):walk?Math.sin(Math.abs(stance-walk.from)*Math.PI/32)*Math.abs(facing):0;
    const depth=1-s.progress*.23,onDeck=phase>=7.8&&phase<=15.6;
    c.save();c.translate(x,y);c.scale(depth,depth);x=0;y=0;
    const cast=spell&&!reduced?Math.sin(Math.PI*Math.min(1,spell.age/.72)):0;
    light(c,x+2,y,44,23,'#fff6b8bf','#fff6b800');
    for(let j=0;j<2;j++)oval(c,x,y,32+j*5,16+j*2,null,j?'#fffbd49f':'#fffde7',1.45);
    for(let j=0;j<8;j++){
      const a=t*.22+j*tau/8;
      star(c,x+35*Math.cos(a),y+17*Math.sin(a),j%2?2.3:4.7,'#ffffe4');
    }
    light(c,x+8,y,27,10,'#483227c7','#331d1800');
    if(onDeck)fill(c,[-8,2,12,5,24,7,30,1,16,-4,8,-6],'#07394d73');
    else fill(c,[-9,0,12,5,45,10,62,4,43,-4,8,-6],'#43311c4d');
    const turn=Math.abs(facing),side=1+2*Math.min(0,facing);
    c.save();c.translate(x,y-2);
    for(const dir of [-1,1]){
      // A planted foot stays on the stone while the other one clears its outer lip.
      const support=dir===(Math.floor(phase)%2?-1:1);
      const strideY=walking?(support?foot-.5:.5-ease(foot))*18/depth:dir*stride*4;
      const lift=walking&&!support?Math.sin(foot*Math.PI)*4:0;
      const u=dir*(6-3*turn),v=u-(onDeck?strideY*.38:0)+facing*stride*dir*10;
      if(walking&&support)light(c,v,strideY+1,8,4,'#08283dc7','#09283300');
      path(c,[u,-18,u+stride*dir*2,-10-lift,v,strideY-2-lift],'#322128',6.6);
      oval(c,v,strideY-1-lift,4.2,3.2,'#63351f','#2b1d1b',1.4);
    }
    c.translate(stride*1.6,-Math.abs(stride)*3+Math.sin(t)*.85-cast*3);
    c.rotate((onDeck?.1:0)+stride*.041+facing*.12);
    const sway=Math.sin(t*1.6)*2+stride*3;
    // A leather staff, folded sea kite, travelling coat and streaming neckerchief.
    c.save();c.translate(16*side,-19);c.rotate((.14+cast*.98)*side);
    path(c,[0,15,0,-26],'#472825',3.8);path(c,[-.6,13,-.6,-25],'#dc9140',1.4);
    oval(c,0,-28,5,6,'#154b53','#815730',2);
    star(c,-1,-29,5,'#fff8c8');c.restore();
    for(const dir of [-1,1]){
      c.save();c.scale(dir,1);
      path(c,[7,-31,11,-20,16,-18-cast*6],'#352432',8);
      path(c,[6,-31,10,-21,14,-20-cast*6],'#336d72',5.5);
      oval(c,15,-18-cast*6,3,3,'#ecab69','#4f2c19',1.1);c.restore();
    }
    path(c,[-10,-33,-8,-24,-14+sway,-9,3,-5,13,-10,9,-26,10,-31],'#1b2b30',2,'#174655');
    fill(c,[-10,-28,1,-26,2,-7,-13+sway,-10],'#298995');
    path(c,[-13+sway,-11,0,-8,12,-11],'#f9b455',2.2);
    c.save();c.translate(-facing*10,0);c.scale(1-turn*.33,1);
    box(c,-8,-26,17,14,4,'#a74d27','#472620',1.8);
    box(c,-7,-25,15,7,2,'#f3a043','#80421f',1.4);star(c,0,-19,3,'#fff3b1');c.restore();
    c.save();c.scale(side,1);
    fill(c,[8,-31,-13,-29,-24,-26+sway,-42,-23+sway,-34,-29+sway,-43,-32+sway,-21,-32+sway,-8,-39],'#bd3520');
    path(c,[-36,-30+sway,-21,-29+sway,-5,-33],'#ff7429',2);c.restore();
    oval(c,0,-34,13,6,'#d64822','#852725',1.6);
    oval(c,-1,-43,12,11,'#3f2a28','#261e20',2);
    if(turn){
      c.save();c.globalAlpha=turn;if(facing<0)c.scale(-1,1);
      path(c,[1,-44,11,-46,14,-38,15,-36,11,-35,9,-31,3,-32,-1,-37],'#513021',1.4,'#edb974');
      oval(c,9,-37,1.5,2.2,'#192831');
      oval(c,1,-37,2.6,3,'#cb7648','#623a2a',.9);
      c.restore();
    }
    c.translate(2*facing,0);c.rotate(-.08*facing);
    path(c,[-19,-44,-10,-54,0,-63,10,-55,19,-43,9,-38,0,-36,-13,-39],'#633721',1.6,'#e1a953');
    fill(c,[-18,-44,0,-62,-6,-41],'#fffbd7');
    fill(c,[0,-62,-6,-41,5,-40],'#ffdd8e');
    fill(c,[0,-62,5,-40,15,-44],'#dc7738');
    path(c,[-17,-43,-7,-40,1,-39,16,-43],'#ffefab',1.9);
    path(c,[0,-61,-6,-69,-10,-67,-12,-56],'#412c20',1.6,'#c74324');
    c.restore();c.restore();
  }
  function mist(c){
    if(fog<=0)return;
    const t=clock,drift=1-fog*fog,recoil=spell?.blocked&&!reduced?18*Math.sin(Math.min(1,spell.age*2)*Math.PI):0;
    c.save();
    for(let i=0;i<13;i++){
      const x=661+Math.cos(i*17+t*.35)*(66+recoil)+(i%2?-1:1)*drift*182;
      const y=275+Math.sin(i*28+t*.48)*32-drift*17-recoil*.48;
      c.globalAlpha=fog*(.51+i*.03);
      c.drawImage(art.cloud,x-137,y-66,265,131);
    }
    c.globalAlpha=fog;
    for(let j=0;j<7;j++){
      const x=562+j*31+Math.sin(t+j)*8,y=258+Math.sin(t*1.2+j*9)*33;
      star(c,x,y,Math.sin(j+t*3)*2+3,'#fffcea');
    }
    c.restore();
  }
  function causeway(c){
    if(!rise)return;
    const far=clamp((rise-.47)*3.1,0,1),near=clamp(rise*5,0,1);
    // Granite abutments sit on the two banks, with reflected light on the salt and a deep side shadow.
    for(const [x,y,t,k] of [[644,351,near,1],[694,215,far,.85]]){
      if(!t)continue;
      c.save();c.translate(x,y);c.scale(k,k);c.globalAlpha=t;
      light(c,9,5,77,32,'#443424bd','#41251900');
      fill(c,[-37,9,-19,20,50,18,66,8,32,-4],'#46331770');
      light(c,-9,4,70,37,'#a9fff384','#39cdcc00');
      fill(c,[-41,0,39,-4,35,12,23,17,-31,17,-41,10],'#534738');
      path(c,[-41,0,-30,-12,28,-14,40,-5,37,7,20,12,-30,12],'#584531',1.5,
        ramp(c,-14,28,['#ffe0a2','#9a8765','#d6ae6e']));
      path(c,[-32,4,-21,9,24,7,36,0],'#fff5b9',1.5);
      for(const dir of [-1,1]){
        const a=dir*35;
        fill(c,[a-7,1,a+6,-1,a+7,9,a,12,a-6,9],'#5d4331');
        oval(c,a,1,7,4,'#edd195','#665643');
        quartz(c,a,0,.47);star(c,a,-12,3.5,'#fbfff7');
      }
      c.restore();
    }
    for(let j=7;j>=0;j--){
      const t=clamp(rise*1.64-j*.093,0,1);
      if(!t)continue;
      const x=644+7*j,y=345-j*18,k=1-.017*j;
      const foot=clamp(1-Math.abs(s.progress*18-8-j),0,1);
      c.save();c.translate(x,y+21*(1-t));c.scale(k,1);c.globalAlpha=t;
      if(j>0&&j<7){
        const depth=j===1?20:29+j%3*7;
        fill(c,[-34,0,31,-2,31,9,20,depth,1,depth+5,-30,15],ramp(c,0,depth,['#235969','#0c4459','#1e394a']));
        fill(c,[31,0,31,10,20,depth,17,7],'#4c9dae');
        fill(c,[-28,7,0,10,20,depth,1,depth+5],'#6cbbbe7b');
      }
      // The crystal faces differ in cut and become briefly translucent under a planted boot.
      fill(c,[-32,2,30,-5,29,8,18,16,-25,15,-32,10],'#145362');
      path(c,[-33,0,-16,-11,27,-11,32,-4,27,6,16,11,-24,10],'#c9fff5',1.5,
        ramp(c,-12,24,['#33888d','#6dd9ce','#b3f4e3']));
      fill(c,[-32,0,-16,-11,3+j*2,-11,-11+j,9,-23,10],'#dafcf69a');
      fill(c,[28,-9,30,-2,19,10,-10,9],'#1f917d66');
      path(c,[-23,9,16,10,28,5],'#e1fff3',2);
      path(c,[5,-8,0,0,8,2,5,7],'#fbffec7d',1.2);
      if(j%2===0&&j>0)quartz(c,-29,3,.31);
      if(foot){
        light(c,0,0,45,18,'rgba(250,255,201,'+(.78*foot)+')','#ffffde00');
        star(c,24,1,foot*7,'#fff9c8');
      }else if(j%3===0)star(c,24,-3,3+Math.sin(clock*3+j),'#edfff8');
      c.restore();
    }
  }
  function magic(c){
    if(!spell)return;
    const {id,age,blocked}=spell;
    const t=Math.min(age/1.26,1);
    if(blocked){
      // Wrong order: the fog rejects a single shard. The seal it needs lights up on the belt.
      c.save();c.translate(661,280);
      c.globalAlpha=clamp((1-t)*4,0,1);
      light(c,0,0,113,55,'#422a38b9','#47253200');
      const pulse=reduced?0:Math.sin(Math.min(1,age*3)*Math.PI)*6;
      for(const dir of [-1,1]){
        c.save();c.scale(dir,1);
        path(c,[10,-19,35+pulse,-16,50+pulse,-8,94+pulse,-4,80,3,44,0,26,4,5,3],null,0,'#812f2baa');
        path(c,[4,-7,31+pulse,-8,54+pulse,1,83+pulse,2],'#ffbc74',2.6);
        c.restore();
      }
      oval(c,0,-4,23+pulse,23+pulse,'#692831','#ffd19a',2.3);
      path(c,[-11,-4,11,-4],'#fff2cd',5.1);
      if(!reduced){
        const travel=Math.min(1,age/.21),bounce=clamp((age-.21)/.62,0,1);
        const u=(stance-641)*(1-travel)+bounce*46,v=149*(1-travel)+bounce*bounce*88+20;
        if(!bounce)quartz(c,u,v+14,.53);
        else if(bounce<1)for(let j=0;j<7;j++){
          c.save();c.translate(u+(j-3)*bounce*24,v-23*Math.sin(bounce*Math.PI+j*.26));
          c.rotate(j+4*bounce);fill(c,[-5,1,1,-9,5,3,0,6],j%2?'#4a91a1':'#c3eee8');c.restore();
        }
      }
      c.restore();return;
    }
    if(reduced)return;
    const wind=id==='wind',p=Math.min(t*2.7,1),x=mix(stance+23,666,p),y=433-157*p;
    c.save();c.globalAlpha=1-t*t;
    light(c,x,y,53+p*51,28+p*44,wind?'#a77cff98':'#57ead6a1','#9999ff00');
    if(wind){
      for(let i=0;i<7;i++){
        const a=t*7+i*.95,r=10+t*134+i*2;
        c.beginPath();c.ellipse(x,y-16*Math.cos(i),r,r*.38,-.1,a,a+3.1);
        c.strokeStyle=i%3?'#ae85ff':'#fff4ff';c.lineWidth=(i%3+1)*1.5;c.stroke();
        star(c,x+Math.cos(a)*r,y+Math.sin(a)*r*.38,6,'#f5e1fc');
      }
    }else{
      for(let i=0;i<34;i++){
        const a=i*tau/34,r=t*(48+Math.sin(17*i)*27)*1.55;
        const u=x+r*Math.cos(a),v=y+r*Math.sin(a)*.56-34*t;
        star(c,u,v,t*7+3,i%2?'#affbff':'#dcfff7');
      }
    }
    c.restore();
  }
  function actorPos(){
    if(!s.progress)return [stance,498];
    const phase=s.progress*18;
    if(phase<8)return [mix(639,644,phase/8),mix(498,345,phase/8)];
    if(phase<=15)return [644+(phase-8)*7,345-(phase-8)*18];
    const t=(phase-15)/3;
    return [mix(693,707,t),mix(219,156,t)];
  }
  function coast(c){
    if(!art)art=satchel.coastArt??=bake(c);
    c.save();c.translate(offX,offY+pan());c.scale(scale,scale);
    c.fillStyle='#414957';c.fillRect(-20,-380,1340,1260);
    c.drawImage(art.base,-45,-340);
    c.save();c.globalAlpha=.27;
    for(let i=0;i<6;i++)c.drawImage(art.cloud,-250+(i*311+clock*17)%1730,Math.sin(i*7)*170+159,450,157);
    c.restore();
    spinner(c,309,102,1.04);spinner(c,610,103,.6);
    flag(c,698,93,1,s.stage==='delivered'?'#18a79b':'#c34527');
    flag(c,438,412,.98,'#7546a4');flag(c,968,394,.72,'#b84428');
    mist(c);causeway(c);
    for(let i=0;i<28;i++){
      const x=95+(clock*(8+i%6)+i*431)%990,y=128+i*18+Math.sin(x*.04)*16;
      path(c,[x-6,y+1,x,y],'#fff7c17d',1.2);
    }
    magic(c);courier(c,...actorPos());
    if(s.stage==='delivered'){
      light(c,698,91,60,55,'#fff59d70','#ffd65800');
      for(let i=0;i<21;i++){
        const a=i*11+clock*.33;
        star(c,699+Math.cos(a)*58,145-(clock*44+i*28)%122,3+Math.sin(i+clock)*2,'#fff4cc');
      }
    }
    c.restore();
    layer(c,'shade',0,0,w,h,c=>{
      const shade=c.createRadialGradient(w/2,h*.46,w*.17,w/2,h*.46,small?500:760);
      shade.addColorStop(0,'#1c152100');shade.addColorStop(.63,'#18182a0b');shade.addColorStop(1,'#0e071b91');
      c.fillStyle=shade;c.fillRect(0,0,w,h);
    },1);
  }

  // Hand-cut brass, enamel and glass. Shared motifs keep world items, bag cells and shortcuts legible.
  const cream='#fff2bc',gold='#e2bc71';
  const brass=(c,y,h)=>ramp(c,y,h,['#fff3ba','#be863d','#795025','#f5d894','#ac7030','#69411f','#c49b58']);
  function ring(c,x,y,r,depth=3){
    oval(c,x,y+2,r+1,r+1,'#362014','#170f0b',1.7);
    oval(c,x,y,r,r,brass(c,y-r,r*2),'#f2ca7d',.8);
    oval(c,x,y,r-depth,r-depth,ramp(c,y-r,r*2,['#091016','#142022','#212d2b']),'#433421',1.3);
    oval(c,x,y,r-depth-2,r-depth-2,null,'#f9d59789',1);
  }
  function stud(c,x,y,r){
    oval(c,x,y+.8,r+.5,r+.5,'#3a251b');
    oval(c,x,y,r,r,ramp(c,y-r,r*2,['#fff0ae','#dcad52','#67401d']),'#5f3d1a',.58);
    oval(c,x-r*.28,y-r*.34,r*.34,r*.22,'#fff8cd');
  }
  function rose(c,x,y,r){
    c.save();c.translate(x,y);c.scale(r/20,r/20);
    ring(c,0,0,20,3);
    for(let i=0;i<8;i++){
      const len=i%2?9:15;
      fill(c,[0,0,-3,-4,0,-len,3,-4],i%2?'#b47733':'#ffdf95');
      fill(c,[0,0,0,-len,3,-4],'#a46d33');c.rotate(tau/8);
    }
    oval(c,0,0,4,4,'#16b4b1','#66442e',1.5);oval(c,-1,-1,1.3,1.3,'#dafff4');
    c.restore();
  }
  function panel(c,x,y,a,b,r){
    box(c,x-2,y+2,a+4,b+3,r+2,'#241918','#15131a',2);
    box(c,x,y,a,b,r,ramp(c,y,b,['#24312f','#111b1c','#0a1216','#1b2425']),brass(c,y,b),3.7);
    box(c,x+4,y+4,a-8,b-8,Math.max(3,r-4),null,'#b48444',.95);
    box(c,x+6,y+6,a-12,b-12,Math.max(2,r-5),null,'#01070b',1);
  }
  function gem(c,id,x,y,r,glow=false,carried=0){
    c.save();c.translate(x,y);c.scale(r/28,r/28);
    const wind=id==='wind',tint=colors[id];
    if(glow&&!s.cooldown[id])light(c,0,0,51,51,wind?'#aa5bfaad':'#67e2fbad',tint+'00');
    layer(c,id,-33,-33,66,66,c=>{
      ring(c,0,0,28,2.4);
      const glass=c.createRadialGradient(-7,-10,1,1,1,26);
      const tones=wind?['#e3acff','#a772f1','#5830ad','#281453','#bb77dd']:['#fffffb','#cef7ff','#7fc3d9','#3a6496','#b0e8ff'];
      for(let i=0;i<5;i++)glass.addColorStop([0,.26,.63,.88,1][i],tones[i]);
      oval(c,0,0,24,24,glass,'#fff3d4',.7);
      for(let j=0;j<12;j++){
        fill(c,[0,-23,10,-20,6,-14,-2,-18],j%3===0?'#fffffd60':'#40396b24');
        c.rotate(tau/12);
      }
      if(wind){
        for(let j=0;j<3;j++){
          c.beginPath();c.moveTo(.5,-1);c.bezierCurveTo(-3,-8,3,-15,14,-13);
          c.bezierCurveTo(6,-14,2,-10,4,-3);c.bezierCurveTo(7,4,0,7,-4,3);
          c.quadraticCurveTo(2,5,.5,-1);c.closePath();
          c.strokeStyle='#49346b';c.lineWidth=1.6;c.stroke();c.fillStyle='#fff4c9';c.fill();
          c.rotate(tau/3);
        }
        star(c,0,0,5,'#fffdfc');
      }else{
        path(c,[0,-19,12,-2,0,18,-12,-2],'#35556b',1.35,'#f3ffff');
        fill(c,[0,-18,0,0,11,-2],'#78b1c0');
        fill(c,[0,0,10,-2,0,16],'#417b99');
        fill(c,[-11,-2,0,0,0,16],'#abd4e1');
        path(c,[-17,2,0,12,17,2],'#faf3d1',1.7);
      }
      c.beginPath();c.ellipse(-1,-1,19.5,20,0,-2.77,-1.23);c.strokeStyle='#ffffffae';c.lineWidth=2.2;c.stroke();
      star(c,-12,-14,4.7,'#fffcec');star(c,15,12,2.9,'#ffffe4');
      for(let j=0;j<4;j++){
        path(c,[-3,-27,0,-23,3,-27],'#73562d',.85,'#f8db93');c.rotate(tau/4);
      }
    },3);
    const cd=s.cooldown[id];
    if(cd>0){
      // A perimeter arc and a separate time badge leave both the engraving and key visible.
      oval(c,0,0,27,27,'#0a112476','#142538',3.3);
      c.beginPath();c.arc(0,0,23,-Math.PI/2,tau*cd/2.8-Math.PI/2);
      c.lineWidth=2.7;c.strokeStyle='#a1c4d2';c.stroke();
      // On a raised seal the clock travels on its left flank, clear of the undo control.
      const clearance=(buttons.undo[1]+19-y)*28/r+9.5;
      const badge=mix(-17.5,-21,carried),cy=Math.max(mix(-20,2,carried),Math.min(28,clearance));
      box(c,badge-13,cy-9.5,26,19,6,'#101e31','#a5d6e0',1.25);
      label(c,Math.ceil(cd)+'s',badge,cy+.6,14,'#eefcff',700,'center');
    }
    c.restore();
  }
  function emblem(c,name,x,y,r){
    c.save();c.translate(x,y);c.scale(r/17,r/17);
    if(name==='bag'){
      path(c,[-6,-8,-6,-14,4,-14,6,-9],'#dba753',2.2);
      box(c,-13,-10,26,23,5,'#8e4d27','#ffd37b',1.5);
      box(c,-11,-4,22,14,3,'#683b28','#d78c47',1.2);
      path(c,[-14,-9,14,-9,11,-1,0,4,-11,-1],'#ffda88',1.1,'#c27c35');
      for(const d of [-1,1])path(c,[7*d,-9,7*d,10],'#ffcb71',2.3);
      star(c,0,0,5.1,'#fff8d5');
    }else if(name==='take'){
      path(c,[0,-15,0,4,-7,-3,0,4,7,-3],cream,2.6);
      path(c,[-14,4,-11,11,11,11,14,4],'#efb957',3);
      star(c,-11,-8,4,cream);star(c,11,-11,2.8,cream);
    }else if(name==='retry'){
      c.beginPath();c.arc(0,0,11,-2.38,2.7);c.strokeStyle=cream;c.lineWidth=2.7;c.stroke();
      fill(c,[-8,-15,-10,-4,1,-6],cream);star(c,0,0,6,'#60d5be');
    }else if(name==='close'){
      path(c,[-8,-8,8,8],cream,2.6);path(c,[-8,8,8,-8],cream,2.6);
    }
    c.restore();
  }
  function pickup(c,id){
    const [x,y]=world(...items[id]),r=small?22:25;
    const dy=bob(id)-38;
    light(c,x,y+2,49,12,'#4e322994','#36262000');
    light(c,x,y-29,52,61,id==='wind'?'#d89cffb3':'#baffffd9',colors[id]+'00');
    for(let i=0;i<7;i++){
      const a=i*18+clock*.79;
      star(c,x+Math.sin(a)*31,y-36-Math.cos(a)*25,3+Math.sin(a),cream);
    }
    gem(c,id,x,y+dy,hovered===id?r+4:r,true);
    const text='拾取'+names[id];
    panel(c,x-43,y+6,86,28,12);
    label(c,text,x,y+21,small?14:15,'#fff2cb',650,'center');
  }
  function band(c){
    const width=small?350:436,dy=small?30:34,x=w/2;
    layer(c,'belt',0,bar-76,w,h-bar+76,c=>{
      light(c,x,bar+13,width*.78,87,'#0e061cd4','#18112700');
      panel(c,x-width*.5,bar-dy,width,2*dy,21);
      for(const dir of [-1,1]){
        const u=x+dir*width*.5;
        for(let i=0;i<3;i++)path(c,[u-dir*12,bar-26+i*7,u+dir*23,bar-41+i*7,u+dir*13,bar-20+i*6],'#472a1c',1.6,'#d7a043');
      }
    });
    for(let i=0;i<4;i++){
      const [a,b]=hot(i),r=small?28:34,id=flight?.pickup&&flight.to===i?null:s.slots[i];
      ring(c,a,b,r,3);
      if(id)gem(c,id,a,b,r-4.3);
      else {
        oval(c,a,b,r-6,r-6,null,'#705a3a',1);
        star(c,a,b-3,r*.25,'#4d4938');
      }
      if(spell?.blocked&&id==='wind'){
        const pulse=reduced?0:Math.sin(spell.age*9);
        oval(c,a,b,r+3,r+3,null,'#fff2a1',3);
        const y=b-r-13+pulse*3;
        path(c,[a-11,y-7,a,y-1,a+11,y-7,a,y+6],'#5c3229',1.8,'#ffe473');
        for(const d of [-1,1])star(c,a+d*(r+3),b,5+pulse*2,'#fff2a4');
      }
      if(s.cooldown[id]>0)oval(c,a,b,r,r,null,'#273b48c7',4);
      else if(hovered==='use'+i||flash?.i===i){
        oval(c,a,b,r+1,r+1,null,cream,1.8);
        if(flash?.i===i&&!reduced){
          c.save();c.globalAlpha=clamp(1-flash.age*2,0,1);
          oval(c,a,b,r+14*flash.age,r+14*flash.age,null,'#fff1c0',2);c.restore();
        }
      }
      oval(c,a,b+r-1,10.6,10.6,'#0d161a','#d7ad64',1.35);
      label(c,i+1,a,b+r,14.4,cream,680,'center',printFont);
    }
    for(const action of ['bag','action']){
      const [a,b]=buttons[action],r=small?31:39,isBag=action==='bag',again=collected()===2;
      if(hovered===action||isBag&&s.open)light(c,a,b,r+22,r+22,'#fac85bd4','#ffcb6800');
      ring(c,a,b,r,3);
      oval(c,a,b,r-7,r-7,ramp(c,b-r,r*2,isBag&&s.open?['#a66b2b','#875822','#421d12']:['#456265','#13272e','#122021']),'#b99558');
      emblem(c,isBag?'bag':again?'retry':'take',a,b-4,small?16:21);
      const text=small?(isBag?s.open?'合包':'行囊':again?'重试':'拾取'):(isBag?s.open?'合包 B':'行囊 B':again?'重试 R':'拾取 E');
      box(c,a-(small?22:31),b+r-15,small?44:62,21,6,'#101c20',gold,1.15);
      label(c,text,a,b+r-4,small?13:14,cream,650,'center');
    }
  }
  function bag(c){
    const x=w/2,a=small?181:242,y=top-(small?94:133),bottom=top+(small?113:142);
    const d=s.drag,r=small?25.5:32;
    c.save();
    if(!reduced){
      const t=clamp(openTime/.18,0,1);
      c.translate(0,-(small?6:12)*(1-t)*(1-t));
      c.globalAlpha=.66+t*.34;
    }
    const hy=buttons.hint[1],half=small?147:174;
    for(const dir of [-1,1]){
      const u=x+dir*half*.74;
      path(c,[u,bottom-4,u,hy-8],'#543418',5);
      path(c,[u-1,bottom-4,u-1,hy-8],gold,2);
    }
    panel(c,x-half,hy-19,half*2,38,19);
    for(const dir of [-1,1])stud(c,x+dir*(half-12),hy,4.2);
    const target=d&&d.to>=0?s.slots[d.to]:null;
    const hint=d?(d.to<0?'松手放回  ·  '+names[s.slots[d.from]]:
      d.to===d.from?names[s.slots[d.from]]+'  ·  保留原格 '+(d.from+1):target?names[s.slots[d.from]]+'  ⇄  '+names[target]+'  ·  松手交换':'移至'+(d.to>3?'备用格':'快捷栏')+' '+(d.to+1)):
      s.notice|| (collected()<2?'拾取'+names[next()]+(small?'':'  ·  E'):(small?'拖动换位  ·  前四格可施放':'拖动换位   ·   前四格对应快捷栏'));
    label(c,hint,x,hy+1,small?14:16,d?'#fffccd':cream,600,'center');
    const ty=buttons.close[1],left=first-pitch*.39+(small?13:7),titleY=small?ty-15:ty-29;
    layer(c,'bag',x-a-36,y-36,2*a+72,bottom-y+84,c=>{
      c.save();c.shadowColor='#080a15aa';c.shadowBlur=23;c.shadowOffsetY=11;
      box(c,x-a,y,a*2,bottom-y,19,'#171315');c.restore();
      panel(c,x-a,y,a*2,bottom-y,19);
      // Beaten rim with interrupted bands, nail heads and scalloped corners.
      for(const dir of [-1,1]){
        c.save();c.translate(x,y);c.scale(dir,1);
        for(const row of [0,1]){
          c.save();c.translate(0,row?bottom-y:0);c.scale(1,row?-1:1);
          for(let i=0;i<2;i++){
            path(c,[0,3-i*4,a-38,3-i*4,a-27,12-i*4,a-7,12-i*4,a-7,43-i*6,a-2,49-i*6,a-2,113],'#241612',4.1);
            path(c,[0,2-i*4,a-38,2-i*4,a-27,11-i*4,a-7,11-i*4,a-7,42-i*6,a-2,49-i*6,a-2,113],i?'#dca95e':'#f6d692',1.45);
          }
          for(let j=25;j<a-40;j+=16){
            path(c,[j-6,1,j,6,j+7,1],'#795029',1.25,'#281911');
            stud(c,j,1,2.4);
          }
          for(let j=0;j<4;j++){
            c.save();c.translate(a-27-j*9,8);c.rotate(-.64);
            path(c,[0,1,-1,12,-8,15,-5,6],'#603b20',1,brass(c,0,15));c.restore();
          }
          c.restore();
        }
        for(let j=52;j<bottom-y-43;j+=16){
          stud(c,a-3,j,2.8);
          c.save();c.translate(a-8,j);c.scale(small?.55:1,1);
          path(c,[4,-7,-5,-9,-10,-3,-12,1,-7,7,-4,9,3,7],'#9c672e',2.4);
          path(c,[4,-8,-5,-10,-10,-4,-12,0,-7,6,-4,8,3,6],'#ffdc86',1.1);
          path(c,[-3,-7,-6,-2,-2,2,1,-1],'#aa8140',1.4);
          star(c,-14,0,3.8,'#e7b958');c.restore();
        }
        c.restore();
      }
      for(const dir of [-1,1]){
        rose(c,x+dir*(a-11),bottom-8,small?16:21);
        path(c,[x+dir*16,bottom-5,x+dir*28,bottom+1,x+dir*58,bottom-1,x+dir*44,bottom+6,x+dir*24,bottom+7],'#4c3219',1.1,'#da9a46');
      }
      rose(c,x-a+13,small?ty-6:ty-13,small?18:23);
      rose(c,x,bottom-1,small?12:15);
      ring(c,buttons.close[0],ty,small?21:24,3);emblem(c,'close',buttons.close[0],ty,small?12:15);
      label(c,'风盐行囊',left,titleY,small?16:21,cream,750,'left',printFont);
      if(!small){
        path(c,[left,ty+3,x-70,ty+3,x-56,ty-1,x+89,ty-1],'#886c3c',1);
        for(const dx of [-52,-41,-30])star(c,x+dx,ty-1,4.2,gold);
      }
    });
    label(c,packed()+' / 10',left+(small?96:117),titleY,small?15:17,gold,600,'left',printFont);
    if(undo.length){
      const ux=buttons.undo[0];
      box(c,ux-25,ty-13,50,27,6,'#293331','#b9995a');
      label(c,'撤回',ux,ty+1,14,cream,600,'center');
    }
    function rim(c,u,v,i,active,isTarget,cooling){
      const q=pitch*.459;
      const selected=cooling&&!isTarget?'#96b8c5':'#ffe9a2';
      box(c,u-q-1,v-q-1,2*q+2,2*q+2,10,'#1b140d','#564227',1.5);
      box(c,u-q,v-q,q*2,q*2,9,ramp(c,v-q,q*2,isTarget?['#57351b','#986a2e']:i<4?['#090e11','#1d2829']:['#070e10','#161c1d']),active?selected:'#a58046',active?2:1);
      box(c,u-q+3,v-q+3,q*2-6,q*2-6,7,null,'#7c5e376e',1);
      for(let j=0;j<4;j++){
        c.save();c.translate(u,v);c.rotate(j*Math.PI/2);
        path(c,[q-15,q,q-6,q-4,q,q-15],active?selected:'#c4924a',active?2.45:1.55);
        stud(c,q-4,q-4,2.1);c.restore();
      }
    }
    for(let i=0;i<10;i++){
      const [u,v]=cell(i),q=pitch*.459;
      const isTarget=d&&d.to===i&&d.from!==i,hover=hovered==='slot'+i,active=d?d.to===i:hover||flash?.i===i||s.focus===i;
      const id=s.slots[i];
      if(isTarget)light(c,u,v,q*1.72,q*1.72,'#e1ba5de0','#e1ba5d00');
      if(active)rim(c,u,v,i,true,isTarget,s.cooldown[id]>0);
      else {
        c.save();c.translate(u,v);
        layer(c,i<4?'quick':'storage',-pitch/2,-pitch/2,pitch,pitch,
          q=>rim(q,0,0,i,false,false));
        c.restore();
      }
      if(!id){
        star(c,u,v,q*.2,'#443e2a');
        oval(c,u,v,q*.66,q*.66,null,'#ab9b5b23',.95);
      }
      if(d?.from===i){
        c.save();c.globalAlpha=.22;gem(c,id,u,v,r);c.restore();
      }else if(id&&flight?.to!==i&&!(flight?.displaced&&flight.from===i)){
        gem(c,id,isTarget?u+r*.31:u,isTarget?v+r*.24:v,isTarget?r*.82:r,hover);
      }
      if(i<4&&d?.to!==i){
        const xx=u-q+10,yy=v+q-9;
        oval(c,xx,yy,9,9,'#171f20','#b99753');
        label(c,i+1,xx,yy+.7,13,cream,650,'center',printFont);
      }
    }
    if(d){
      const {x,y,size}=heldPose(d);
      light(c,x+7,y+16,r*1.75,r*1.45,'#040615cc','#04061500');
      gem(c,s.slots[d.from],x,y,r*size,true,(size-1)/.27);
      if(d.to>=0){
        // Keep the drop number and exchange mark in front of the seal and below the fingertip.
        const [center,v]=cell(d.to),left=center-pitch*.459,z=v+pitch*.459-5;
        const swap=d.to!==d.from&&target;
        box(c,left,z-11,swap?54:25,22,7,'#342010','#ffdf85',1.7);
        label(c,d.to+1,left+12.5,z+.7,16,cream,750,'center',printFont);
        if(swap){
          path(c,[left+25,z-3,left+46,z-3,left+42,z-6],cream,1.8);
          path(c,[left+46,z+3,left+25,z+3,left+29,z+6],cream,1.8);
        }
      }
    }
    c.restore();
  }
  function map(c){
    const x=small?374:96,y=small?36:618,a=small?29:77;
    c.save();c.translate(x,y);c.scale(a/77,a/77);
    layer(c,'chart',-84,-84,168,168,c=>{
      panel(c,-77,-77,154,154,13);
      c.save();box(c,-68,-68,136,136,5,'#132428');c.clip();
      for(let j=0;j<4;j++)oval(c,0,0,21+j*16,21+j*16,null,'#967a424f',1.1);
      for(const shape of shores){
        const points=shape.map((v,i)=>i%2?(v-345)*.161:(v-640)*.114);
        path(c,points,'#dac281',1.3,'#937641');
        for(let j=2;j<points.length;j+=2){
          const [u,v]=[points[j],points[j+1]];
          path(c,[u,v,u+2,v+2,u+1,v+4],'#c4ab70',.9);
          if(j%4===0)star(c,u+2,v-2,1.9,'#ffecb3');
        }
      }
      c.restore();
      for(const a of [-1,1])for(const b of [-1,1]){
        c.save();c.scale(a,b);
        path(c,[45,73,71,47,72,72],'#e1b870',1.5,'#42351f');
        stud(c,66,66,3.8);c.restore();
      }
    });
    const gps=([x,y])=>[(x-640)*.114,(y-345)*.161];
    for(let j=0;j<14;j++){
      const t=j/13;
      oval(c,mix(0,7,t),mix(24,-32,t),1.3,1.3,j>5&&j<11&&rise<1?'#8fdefd':'#ffeea0');
    }
    for(const id in items)if(!s.slots.includes(id))oval(c,...gps(items[id]),5,5,colors[id],'#1b1616');
    star(c,7,-32,7,'#ffb156');
    const [u,v]=gps(actorPos());
    path(c,[u-7,v+5,u,v-9,u+7,v+5,u,v+2],'#194152',1.2,'#d7fffc');
    c.restore();
  }
  function stage(c){
    const n=packed(),need=s.stage==='fog'?'wind':'salt',i=s.slots.indexOf(need);
    const goal=n<2?'拾取盐印   '+n+' / 2':fogOpening()?'正在驱雾':s.stage==='bridge'?'穿越晶桥':s.stage==='delivered'?'风信送达':
      i>=4?'将'+names[need]+'移到前四格':(s.stage==='fog'?'风印驱雾':'晶印架桥')+'   '+(i+1);
    layer(c,'compass',0,0,268,108,c=>{
      panel(c,small?17:28,small?9:27,small?208:226,small?54:68,17);
      rose(c,small?44:57,small?36:61,small?20:27);
    });
    const x=small?74:94;
    label(c,'风信渡',x,small?26:48,small?16:19,cream,700,'left',printFont);
    label(c,goal,x,small?46:74,small?14:16,'#f8e4ae',520);
    if(s.open){
      // Retain the two landmarks, without live field controls behind the bag.
      for(const id in items)if(!s.slots.includes(id)){
        const [a,b]=world(...items[id]);
        gem(c,id,a,b-13,small?14:16,true);
      }
    }else{
      if(s.stage==='fog'||s.stage==='clear'){
        const [u,v]=world(...actorPos()),y=v-(small?76:90),a=small?56:64;
        const clear=s.stage==='clear'&&!fogOpening();
        box(c,u-a,y-11,2*a,22,10,'#142124f2','#e1b369',1.5);
        for(let j=0;j<2;j++){
          const x=u+(j-.5)*a,active=Number(clear)===j;
          const tint=active?'#ffe797':j?'#aaa58a':'#83f0d7';
          if(clear&&!j)path(c,[x-19,y,x-16,y+3,x-11,y-4],tint,2.2);
          else star(c,x-15,y,active?5.8:3.2,tint);
          label(c,j?'架桥':'驱雾',x+6,y+.5,small?12:13,tint,640,'center');
        }
        path(c,[u-2,y-3,u+1,y,u-2,y+3],gold,1.3);
      }
      for(const id in items)if(!s.slots.includes(id))pickup(c,id);
      const note=s.notice||(s.stage==='delivered'?'信已送达  ·  重试保留排列':n===2&&!s.turns?'打开行囊，拖动盐印换位':'');
      if(note&&!flight?.pickup){
        const y=small?651:565,length=note.length*(small?15:17)+48;
        panel(c,w/2-length/2,y-19,length,38,18);
        label(c,note,w/2,y+1,small?15:17,cream,600,'center');
      }
    }
  }
  function draw(c){
    c.save();c.lineJoin=c.lineCap='round';
    coast(c);map(c);stage(c);band(c);
    if(s.open)bag(c);
    if(flight){
      const {id,x,y,size=1.27,to,from,age,duration,displaced,pickup}=flight;
      const t=age/duration,[u,v]=s.open?cell(to):hot(to),r=small?25.5:32;
      if(pickup){
        // The hand is moving. Blend into its path first, then peel off toward the open bag or belt.
        const dir=id==='wind'?-1:1,[handX,handY]=world(stance+dir*40,472);
        const reach=ease(Math.min(1,age/.22)),send=ease(clamp((age-.19)/(duration-.19),0,1));
        const a=mix(x,handX,reach),b=mix(y,handY,reach)-Math.sin(reach*Math.PI)*12;
        const start=s.open?(small?14:16):(small?22:25);
        const radius=mix(mix(start,r*.74,reach),s.open?r:r-1.9,send);
        gem(c,id,mix(a,u,send)+dir*22*Math.sin(send*Math.PI),mix(b,v,send),radius,true);
      }else if(displaced){
        // The carried seal stays up while the other one takes the lower or outer arc.
        const [f,g]=cell(from),vertical=u===f;
        const lead=ease(t),follow=ease(clamp((t-.06)/.94,0,1));
        const arc=Math.sin(lead*Math.PI)*pitch*.38;
        const a=mix(u+r*.31,f,lead)+(vertical?arc:0),b=mix(v+r*.24,g,lead)+(vertical?0:arc);
        const drift=Math.sin(follow*Math.PI)*pitch*.14;
        light(c,a,b+8,r*1.4,r,'#040615ac','#04061500');
        gem(c,displaced,a,b,r*mix(.82,1,lead));
        gem(c,id,mix(x,u,follow)-(vertical?drift:0),mix(y,v,follow)-(vertical?0:drift),r*mix(size,1,follow),true,(size-1)/.27*(1-follow));
      }else{
        const q=ease(t);
        gem(c,id,mix(x,u,q),mix(y,v,q)-6*Math.sin(Math.PI*q),r*mix(size,1,q),true,(size-1)/.27*(1-q));
      }
    }
    c.restore();
  }
  function describe(){
    const d=s.drag;
    const route={fog:'盐雾未散',clear:fogOpening()?'风印已施放':'盐雾已散',bridge:'正在过桥',delivered:'风信送达'};
    return [s.open?'行囊已打开':'行囊已合上',s.slots.map((id,i)=>id?(i+1)+' 格'+names[id]:'').filter(Boolean).join('，')||'尚未拾取盐印',
      d?names[s.slots[d.from]]+'悬起，'+(d.to<0?'松手放回':d.to===d.from?'保留原格':s.slots[d.to]?'松手交换':'移至第 '+(d.to+1)+' 格'):'',
      route[s.stage],s.notice].filter(Boolean).join('。');
  }
  resize(1280);
  return {get w(){return w;},get h(){return h;},state:s,resize,draw,describe,down,move,up,key,blur,tick,replay,
    hover(p){hovered=p?(s.open&&slotAt(p)>=0?'slot'+slotAt(p):hit(p)):null;return true;}};
}
