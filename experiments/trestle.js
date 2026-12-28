// 雾杉邮轨。所有距离沿钢轨量取。车厢、镜头、站距和输入重放共用这条线。
function trestle(store,reduced=false){
  const PI=Math.PI, {sin,cos,hypot}=Math, smooth=t=>t*t*(3-2*t);
  const outer=8.15, inner=6.38, east=13, west=r=>r===inner?11.57:13;
  const loop=r=>2*(east+west(r))+tau*r;
  const cruise=2.6, brake=5.1, pole=5.9, reach=1.12, postOffset=5.21, target=pole+postOffset;
  const s={time:0,metres:-50.6,speed:cruise,throttle:cruise,view:0,night:true,frost:1,
    yaw:0,tilt:0,zoom:1,mail:'在车',flight:0,signedAt:0,note:'',remaining:0,suggest:''};
  const shots=['跟车','全桌','站台','近看'], touches=new Map();
  let sweep=0,sliding=false;
  const trail=new Float64Array(21).fill(s.metres);
  let nextPuff=.08,departureHint=false,receiving=false;
  let w,h,small,stage,world,press,pinch,hot='',motion;
  function rail(m,r=outer){
    // The harbour line turns sooner, leaving a strip of snow for the two beams.
    const len=loop(r),left=west(r),straight=east+left,u=(m+left)%len;
    let x,z,a,d=(u+len)%len;
    if(d<straight){x=d-left;z=r;a=0;}
    else if((d-=straight)<PI*r){a=d/r;x=east+r*sin(a);z=r*cos(a);}
    else if((d-=PI*r)<straight){x=east-d;z=-r;a=PI;}
    else{a=PI+(d-straight)/r;x=-left+r*sin(a);z=r*cos(a);}
    return {x,z,a};
  }
  function distance(){
    const n=target-s.metres;
    return n-loop(outer)*Math.floor(n/loop(outer)+.26);
  }
  const aligned=()=>Math.abs(distance())<=reach;
  const ready=()=>s.mail==='在车'&&aligned()&&!s.speed&&!s.throttle;
  const warning=()=>s.note?(reduced?1:.6+.4*cos((2.1-s.remaining)*11)):0;
  const limited=()=>s.mail==='在车'&&distance()<=10&&distance()>=-reach;
  // Split a fast run exactly at the station speed board, including when a
  // forecast spans it. Braking bypasses the governor at every point.
  function advance(dt){
    let {speed,throttle}=s,travel=0;
    if(throttle>cruise&&s.mail==='在车'){
      const gap=distance()-10;
      if(gap>0&&gap<=dt*throttle){
        const atBoard=Math.min(throttle,Math.sqrt(speed*speed+5.6*gap));
        const ramp=(atBoard-speed)/2.8;
        const t=ramp+(gap-(speed+atBoard)*ramp*.5)/throttle;
        if(t<=dt){
          dt-=t;travel=gap;speed=atBoard;throttle=cruise;
        }
      }else if(limited())throttle=cruise;
    }
    const delta=throttle-speed,a=throttle?2.8:brake,span=Math.min(dt,Math.abs(delta)/a);
    const end=span<dt?throttle:speed+Math.sign(delta)*a*span;
    return {speed:end,throttle,travel:travel+(speed+end)*span*.5+end*(dt-span)};
  }
  const stopGap=(speed=s.speed,travel=0)=>distance()-travel-speed*Math.abs(speed)/(2*brake);
  function brakeCue(){
    if(s.mail!=='在车'||!s.speed||s.throttle*s.speed<0)return '';
    const dir=Math.sign(s.speed),gap=dir*stopGap();
    if(gap< -reach)return dir<0&&distance()>7?'':'late';
    if(gap<=reach)return 'now';
    if(!s.throttle)return '';
    const {speed,travel}=advance(1.5);
    return dir*stopGap(speed,travel)<=reach?'prepare':'';
  }
  function pose(){
    const q=rail(s.metres),v=s.view,arc=sin(q.a)**2;
    let x,y,z,d,a,b,fov;
    if(!v){
      const gap=distance(),offset=small?1:2.13;
      // Ease back along the straight. A bounded lens move keeps the controls
      // on the bench below the sight line without losing the two stakes.
      const station=smooth(clamp(((small?24:19)-gap)/(small?13:8),0,1))*smooth(clamp((gap+10)/8,0,1))*
        (s.mail==='签收'?1-smooth(clamp((s.time-s.signedAt)/1.44,0,1)):1);
      const far=smooth(clamp((gap-4)/7,0,1));
      const lead=small?1.63+3.68*smooth(clamp((gap-2.35)/8.65,0,1)):2.49+.32*Math.max(0,gap-2.7);
      const radius=small?20.75+5.16*far:18.93+.26*Math.max(0,gap-6);
      x=mix(q.x-cos(q.a)*offset-sin(q.a)*arc*.93,pole-gap+lead,station);
      z=mix(q.z+sin(q.a)*offset-cos(q.a)*arc*.93,small?6.78-.57*far:7.3,station);
      y=small?1.2+(.67+.34*far)*station:1.14+.327*station;
      d=mix(small?11.2:17.7+arc*1.25,radius,station);
      if(!small){
        const straight=smooth(clamp((25-gap)/7.6,0,1))*smooth(clamp((gap-7.5)/7.4,0,1));
        y+=straight*.708;d-=straight*1.39;
      }
      a=mix(q.a+(small?.87:.65)+arc*.041,small?.43:.52,station);
      b=mix((small?.54:.49)+arc*.254,small?.55+.042*far:.324,station);
      fov=small?59-station*2:29;
      // Look across the western curve toward the harbour. The swing opens
      // the side of the mail van before the red engine comes alongside.
      if(!small){
        const bend=smooth(clamp((-sin(q.a)-.036)/.893,0,1));
        x-=sin(q.a)*bend*1.09;z-=cos(q.a)*bend*1.09;
        a-=bend*.241;b+=bend*.012;d+=bend*.238;y-=bend*.879;
        const harbour=smooth(clamp((-q.z-6.1)/2.05,0,1))*smooth(clamp((14.75-Math.abs(q.x+2.4))/6.48,0,1));
        y-=harbour*.157;b+=harbour*.195;fov+=harbour*5.26;
      }
      if(s.mail==='签收'&&!small&&!reduced){
        // The departure shot holds the station and its receipt as the train
        // pulls away, then returns to the cab before the next bend.
        const panorama=smooth(clamp((s.time-s.signedAt)/1.44,0,1))*smooth(clamp((13-Math.abs(distance()))/10,0,1));
        x=mix(x,target-distance()-8.74,panorama);y=mix(y,2.92,panorama);z=mix(z,4.49,panorama);
        d=mix(d,22.45,panorama);a-=panorama*.972;b=mix(b,.319,panorama);fov+=panorama*4.3;
      }
    }else if(v===1){
      // A single short arc along the workbench. Panning takes over at
      // the current angle, including when a second finger starts to zoom.
      const orbit=reduced?.687:smooth(sweep*sweep*.397+sweep*.603);
      x=small?3.9:0;y=small?-4.8:-4.62;z=small?-1.6:0;d=small?92:56.4;
      a=small?1.494:mix(.199,-.214,orbit);b=small?.835:mix(.346,.405,orbit);
      fov=small?45.4:39.5;
    }else if(receiving){
      // Look along the tracks so the door, flying bag and hook stay apart.
      x=5.8;y=small?1.65:1.494;z=6.14;
      d=small?8.72:9.205;a=1.817;b=small?.438:.586;fov=small?52:28.7;
    }else if(v===2){
      x=small?5.31:4.7;y=1.3;z=5.3;
      d=small?14.8:12.48;a=small?.53:.23;b=small?.56:.381;fov=small?58:32;
    }else{
      x=small?4.375:4.514;y=small?1.26:.923;z=5.12;
      d=small?7.88:5.96;a=small?.36:.371;b=small?.54:.31;fov=small?67:42;
    }
    // Zoom through the lens rather than pushing the eye through a car or eave.
    const p={x,y,z,d,a:a+s.yaw,b:clamp(b+s.tilt,v===3?.31:.16,1.35),
      fov:Math.atan(Math.tan(fov*PI/360)/s.zoom)*360/PI};
    if(motion){
      const {from,u}=motion;
      if(from){
        p.a+=tau*Math.round((from.a-p.a)/tau);
        for(const k in p)p[k]=mix(from[k],p[k],smooth(u));
      }else p.d*=1-.04*(1-u)**3;
    }
    return p;
  }
  function project(x,y,z){
    const p=pose(),rx=x-p.x,ry=y-p.y,rz=z-p.z;
    const side=rx*cos(p.a)-rz*sin(p.a),front=rx*sin(p.a)+rz*cos(p.a);
    const depth=p.d-front*cos(p.b)-ry*sin(p.b);
    if(depth<.12)return [-1000,-1000,0];
    const scale=h*.5/Math.tan(p.fov*PI/360)/depth;
    return [w/2+side*scale,h/2+(front*sin(p.b)-ry*cos(p.b))*scale,scale];
  }
  function cameraTo(id,transfer=false){
    const from=pose(),table=s.view===1||id===1;
    s.view=id;receiving=transfer;s.yaw=s.tilt=0;s.zoom=1;motion=null;
    sweep=0;sliding=id===1&&!small&&!reduced;
    if(reduced||transfer)return;
    const to=pose(),cut=table||cos(from.a-to.a)<.24||hypot(from.x-to.x,from.z-to.z)>8;
    // Cut across the village. Never interpolate a long orbit through the roofs.
    if(!cut)motion={from,u:0,duration:s.mail==='投递中'?.28:.4};
    else if(s.mail!=='投递中')motion={u:0,duration:.24};
  }
  function controls(){
    const top=small?36:43,bottom=h-(small?44:49),start=small?43:w-415,inc=small?70:83;
    return [
      ...shots.map((name,i)=>['shot'+i,start+inc*i,top,inc-2,small?45:44,name]),
      ['weather',w-(small?47:67),top,small?77:96,small?45:44,s.night?'切至晴昼':'切至雪夜'],
      ['back',small?49:w-384,bottom,small?78:94,54,'倒车'],
      ['brake',small?134:w-283,bottom,small?87:104,54,'制动'],
      ['go',small?218:w-182,bottom,small?77:94,54,s.throttle===cruise?(limited()?'限速':'加速'):s.throttle>cruise?'巡航':'前进'],
      ['throw',w-(small?65:76),bottom,small?111:113,54,s.mail==='签收'?'再寄':s.mail==='投递中'?'飞送':'投袋']
    ];
  }
  function buttonAt(p){
    for(const [id,x,y,a,b] of controls())if(Math.abs(p.x-x)<=a*.5&&Math.abs(p.y-y)<=b*.5)return id;
    return '';
  }
  function hit(p){
    const button=buttonAt(p);
    if(button)return button;
    for(let i=0;i<14;i++){
      const q=rail(s.metres-i),[x,y,k]=project(q.x,1,q.z);
      if(k&&hypot(x-p.x,y-p.y)<Math.max(22,k*1.2))return 'shot0';
    }
    const [x,y,k]=project(4,1.7,4.1);
    if(k&&Math.abs(p.x-x)<4.35*k&&Math.abs(p.y-y)<Math.max(28,k*1.65))return s.view===2?'shot3':'shot2';
    return '';
  }
  function note(text,suggest){s.note=text;s.remaining=2.1;s.suggest=suggest;}
  function command(id){
    if(id.startsWith('shot')){cameraTo(+id.slice(-1));return;}
    if(id==='weather'){s.night=!s.night;if(reduced)s.frost=+s.night;return;}
    if(!id||s.mail==='投递中')return;
    s.note=s.suggest='';
    if(id==='throw'){
      if(s.mail==='签收'){
        s.flight=0;s.mail='在车';s.metres=-7;s.speed=s.throttle=cruise;
        trail.fill(s.metres);cameraTo(0);return;
      }
      if(!ready()&&(aligned()||brakeCue()||s.speed&&Math.abs(distance())<=10)){
        note('先制动停稳，再投袋','brake');
      }else if(!aligned()){
        if(distance()<0)note('已过邮杆，倒车回黄区','back');
        else if(!s.speed&&distance()<7)note('未到邮杆，小步前进','go');
        else note('未到邮杆，继续前进','go');
      }else{
        s.mail='投递中';s.flight=0;
        cameraTo(2,true);
      }
    }else if(id==='brake')s.throttle=0;
    else if(id==='go'){
      s.throttle=s.throttle===cruise&&!limited()?4.6:s.throttle>0?cruise:
        !s.speed&&Math.abs(distance())<7&&s.mail==='在车'?1.16:cruise;
    }else if(id==='back')s.throttle=s.throttle===-1.16?-cruise:-1.16;
    if(s.throttle)departureHint=false;
  }
  function down(p){
    touches.set(p.id,p);
    if(touches.size>2){press=pinch=null;return true;}
    if(touches.size===2){
      // During a pan the other hand can brake without taking over the camera.
      // Only a new press on the button counts, never a pinch crossing it.
      if(press?.pan&&press.drag&&buttonAt(p)==='brake'){
        command('brake');return true;
      }
      sliding=false;
      const [a,b]=[...touches.values()];
      pinch={d:Math.max(1,hypot(a.x-b.x,a.y-b.y)),zoom:s.zoom};press=null;return true;
    }
    const id=hit(p);
    press={...p,action:id,mail:s.mail,pan:!id||id.startsWith('shot')&&p.y>72,drag:false,yaw:s.yaw,tilt:s.tilt};
    if(id==='brake')command(id);
    return true;
  }
  function move(p){
    if(!touches.has(p.id))return false;
    touches.set(p.id,p);
    if(pinch&&touches.size===2){
      const [a,b]=[...touches.values()];
      s.zoom=clamp(pinch.zoom*hypot(a.x-b.x,a.y-b.y)/pinch.d,.78,1.65);
    }else if(press?.id===p.id){
      const dx=p.x-press.x,dy=p.y-press.y;
      if(hypot(dx,dy)>6||!press.pan&&buttonAt(p)!==press.action)press.drag=true;
      if(press.pan&&press.drag){
        sliding=false;
        const bound=s.view===1&&!small?.61:1.38;
        s.yaw=clamp(press.yaw-dx/(small?197:350),s.view===3?-.63:-bound,s.view===3?.5:bound);
        s.tilt=clamp(press.tilt+dy/430,-.24,.65);
      }
    }
    return true;
  }
  function up(p,cancel=false){
    touches.delete(p.id);pinch=null;
    if(press?.id!==p.id)return false;
    const q=press;press=null;
    const x=p.x??q.x,y=p.y??q.y;
    // A held press cannot claim a different action under the same finger.
    if(q.action==='throw'&&q.mail!==s.mail)return true;
    if(!cancel&&!q.drag&&q.action!=='brake'&&hypot(x-q.x,y-q.y)<10&&
      (q.pan||buttonAt({x,y})===q.action))command(q.action);
    return true;
  }
  function blur(){press=pinch=null;hot='';touches.clear();}
  function key(k,repeat){
    const id={'1':'shot0','2':'shot1','3':'shot2','4':'shot3',ArrowLeft:'back',ArrowRight:'go',
      ' ':'brake',s:'weather',Enter:'throw',Escape:'shot0','+':'in','=':'in','-':'out'}[k.length===1?k.toLowerCase():k];
    if(!id)return false;
    if(id==='in'||id==='out'){
      sliding=false;s.zoom=clamp(s.zoom*(id==='in'?1.14:1/1.14),.78,1.65);
    }
    else if(!repeat)command(id);
    return true;
  }
  function tick(dt){
    s.time+=dt;
    if(sliding){sweep=Math.min(1,sweep+dt/5.38);sliding=sweep<1;}
    if(motion&&(motion.u+=dt/motion.duration)>=1)motion=null;
    s.frost+=clamp(+s.night-s.frost,-dt/1.35,dt/1.35);
    const start=s.metres,{speed,travel,throttle}=advance(dt);
    s.metres+=travel;s.speed=speed;s.throttle=throttle;
    if(s.note&&((s.remaining-=dt)<=0||!speed&&s.suggest==='brake'||
      s.suggest!=='brake'&&aligned()||s.throttle&&brakeCue()))s.note=s.suggest='';
    // Keep old puffs in the positions where they were emitted, even in reverse.
    while(nextPuff<=s.time){
      trail.copyWithin(1,0,-1);
      trail[0]=mix(s.metres,start,(s.time-nextPuff)/dt);
      nextPuff+=.08;
    }
    if(s.mail==='投递中'&&(s.flight+=dt/1.1)>=1){
      s.mail='签收';s.flight=1;s.signedAt=s.time;departureHint=true;
    }
    return true;
  }
  function resize(width){
    const slim=width<660;
    if(small!==slim){blur();motion=null;sliding=false;}
    small=slim;w=small?390:1280;h=small?730:620;
  }
  function model(c,renderer){
    const T=THREE,scene=new T.Scene(),camera=new T.PerspectiveCamera(29,w/h,.05,190);
    const color=n=>new T.Color(n),vec=(...args)=>new T.Vector3(...args);
    let seed=76293;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const range=(a,b)=>mix(a,b,random()),pick=items=>items[Math.floor(random()*items.length)];
    const ink=0x1d2631,coal=0x1c1c24,brass=0xe0aa59,ivory=0xffefd0,railRed=0xb33132,
      spruce=0x215349,red=0xc83935,beam=0x49271e,oak=0x925332,navy=0x203b5e;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFShadowMap;
    scene.background=color(0xbdd1e0);scene.fog=new T.Fog(0x9eb1cd,20,62);
    const sky=new T.HemisphereLight(0xc5d7ff,0xd3987c,1.66),sun=new T.DirectionalLight(0xffefd6,1.78);
    sun.position.set(-20.2,24.4,-12.7);sun.castShadow=true;
    sun.shadow.mapSize.set(2048,2048);
    Object.assign(sun.shadow.camera,{left:-28,right:28,top:25,bottom:-25,near:1,far:78});
    sun.shadow.bias=-.00015;sun.shadow.normalBias=.018;sun.shadow.radius=2.2;
    scene.add(sky,sun);
    function bitmap(a,b){
      const el=c.canvas.ownerDocument?.createElement('canvas')||new c.canvas.constructor(a,b);
      el.width=a;el.height=b;return el.getContext('2d');
    }
    function texture(ctx){
      const map=new T.CanvasTexture(ctx.canvas);map.colorSpace=T.SRGBColorSpace;
      map.anisotropy=4;return map;
    }
    // Translucent light falling across a horizontal surface. Rails, posts, boots
    // and the mail bag occlude it with their actual geometry.
    function lightPool(parent,paint,x,y,z,width,depth,add=true){
      const pool=new T.Mesh(new T.PlaneGeometry(width,depth).rotateX(-PI/2),
        new T.MeshBasicMaterial({map:texture(paint),transparent:true,depthWrite:false,
          blending:add?T.AdditiveBlending:T.NormalBlending}));
      pool.position.set(x,y,z);parent.add(pool);return pool.material;
    }
    const grain=bitmap(512,128),flecks=bitmap(256,256);
    grain.fillStyle='#f9f6f2';grain.fillRect(0,0,512,128);
    for(let i=0;i<1400;i++){
      const x=random()*512,y=random()*128,a=range(3,104),b=range(.3,1.8);
      grain.fillStyle=pick(['#3f190821','#fff8e964','#aa611e21','#27141217']);
      grain.beginPath();grain.ellipse(x,y,a,b,.012*sin(y/7),0,tau);grain.fill();
    }
    flecks.fillStyle='#ededed';flecks.fillRect(0,0,256,256);
    for(let i=0;i<6600;i++){
      const size=range(.4,4);
      flecks.fillStyle=pick(['#391f1554','#ffffff9c','#26282e60','#100e193d']);
      flecks.fillRect(256*random(),256*random(),size,size*.7);
    }
    // Keep scenery placement independent of the number of grains in the ballast.
    const gravel=bitmap(384,256),afterFlecks=seed;
    gravel.fillStyle='#413635';gravel.fillRect(0,0,384,256);
    for(let i=0;i<2100;i++){
      const x=range(-6,390),z=range(-6,262),r=range(2,7);
      gravel.fillStyle=pick(['#735d50','#9f8671','#584a41','#655856','#b1a08a','#514744']);
      gravel.strokeStyle='#342c29';gravel.lineWidth=.85;gravel.beginPath();
      for(let j=0;j<5;j++){
        const a=tau*(j+.21*sin(i))/5;
        gravel.lineTo(x+range(.56,1.21)*r*cos(a),z+range(.6,1.19)*r*sin(a));
      }
      gravel.closePath();gravel.fill();gravel.stroke();
      gravel.fillStyle='#fff0de55';gravel.fillRect(x-.54*r,z-.43*r,r*.83,1.18);
    }
    seed=afterFlecks;
    // Broken reflections from the beacon and the floats on the quay.
    const ripples=bitmap(512,256),waterDepth=ripples.createRadialGradient(204,107,6,204,107,241);
    waterDepth.addColorStop(0,'#1c4961');waterDepth.addColorStop(.648,'#256273');
    waterDepth.addColorStop(1,'#558784');
    ripples.fillStyle=waterDepth;ripples.fillRect(0,0,512,256);
    for(let i=0;i<3790;i++){
      const x=512*random(),z=256*random(),w=range(.22,13.43);
      const streak=Math.abs(x-276.45+.369*(z-159))<range(3,19);
      ripples.fillStyle=streak?pick(['#ffe4a2d0','#f19d4293','#9ed8f195']):
        pick(['#132c4180','#78bdb558','#e7f2ff58','#75c8e232']);
      ripples.beginPath();ripples.ellipse(x,z,w,range(.211,.921),.085*cos(x*.028+z),0,tau);ripples.fill();
    }
    seed=afterFlecks;
    const glow=bitmap(128,128),g=glow.createRadialGradient(64,64,0,64,64,64);
    for(const [t,col] of [[0,'#fff'],[.11,'#ffffffa7'],[.33,'#ffffff43'],[.68,'#ffffff0d'],[1,'#ffffff00']])g.addColorStop(t,col);
    glow.fillStyle=g;glow.fillRect(0,0,128,128);
    const bloom=texture(glow),phong=opts=>new T.MeshPhongMaterial({vertexColors:true,...opts});
    // Fine texture on the translucent rear panes and the frosted side door.
    const glass=bitmap(512,512),backLight=glass.createLinearGradient(0,0,0,512);
    backLight.addColorStop(0,'#a3bcc9');backLight.addColorStop(.33,'#f8f2d9');backLight.addColorStop(1,'#e1ddc2');
    glass.fillStyle=backLight;glass.fillRect(0,0,512,512);
    for(let i=0;i<34;i++){
      const x=random()*512,top=range(22,378),length=range(250,620);
      glass.fillStyle=pick(['#34504b22','#62807727','#7e858021','#51605833']);
      for(let j=0;j<7;j++){
        const w=(.05+j*.015)*length,y=top+j*.1*length;
        glass.beginPath();glass.moveTo(x,y);glass.lineTo(x-w,y+.23*length);
        glass.lineTo(x+w,y+.23*length);glass.fill();
      }
    }
    for(let j=0;j<1600;j++){
      glass.fillStyle=pick(['#fff9e50f','#f8f8f819','#4143460a']);
      glass.fillRect(random()*512,random()*512,range(1,9),range(12,104));
    }
    // Diffuse the foreground of the glazing. A cool top edge and a lower
    // sunlit pane separate the daylight from the gold station windows.
    const frostGlass=glass.createLinearGradient(46,27,178,469);
    frostGlass.addColorStop(0,'#e3eff58a');frostGlass.addColorStop(.58,'#fff6d860');
    frostGlass.addColorStop(1,'#fff7ec29');
    glass.fillStyle=frostGlass;glass.fillRect(0,0,512,512);
    const glazing=bitmap(64,128),filament=glazing.createRadialGradient(32,94,0,32,89,102);
    for(const [t,col] of [[0,'#fffffc'],[.47,'#fff8e2'],[.89,'#ffb879'],[1,'#d58c59']])filament.addColorStop(t,col);
    glazing.fillStyle=filament;glazing.fillRect(0,0,64,128);
    const mats={
      paint:phong({shininess:13,specular:0x141619}),
      metal:phong({shininess:43,specular:0x797267}),
      wood:phong({map:texture(grain),shininess:22,specular:0x211c1a}),
      stone:phong({map:texture(flecks),shininess:4,specular:0x0b0c0e}),
      ballast:phong({map:texture(gravel),shininess:3,specular:0x090806}),
      polish:new T.MeshBasicMaterial({vertexColors:true}),
      glint:new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),
      snow:phong({shininess:12,specular:0x302d2c}),
      needle:phong({side:T.DoubleSide,shininess:7,specular:0x11151c}),
      branch:phong({side:T.DoubleSide,shininess:12,specular:0x28272a}),
      drift:phong({shininess:12,specular:0x252731}),
      glass:new T.MeshBasicMaterial({vertexColors:true,map:texture(glazing)}),
      bulb:new T.MeshBasicMaterial({vertexColors:true}),
      signal:new T.MeshBasicMaterial({vertexColors:true}),
      window:new T.MeshBasicMaterial({vertexColors:true,map:texture(glass)}),
      water:phong({map:texture(ripples),specular:0x52667a,shininess:70})
    };
    for(const id of ['wood','stone','water','ballast'])mats[id].map.wrapS=mats[id].map.wrapT=T.RepeatWrapping;
    // A small fixed reflection of the workshop. The barrel, domes and rims
    // see a cool high window and a lower warm band as their normals turn.
    const panels=[];
    for(let i=0;i<6;i++){
      const pane=bitmap(96,96),sample=pane.createImageData(96,96),rgba=sample.data;
      for(let j=0,k=0;j<96;j++)for(let m=0;m<96;m++,k+=4){
        const u=(m-47.5)/48,v=(j-47.5)/48,lot=1/hypot(1,u,v);
        const y=(i===2?1:i===3?-1:-v)*lot;
        const x=(i===0?1:i===1?-1:i===5?-u:u)*lot;
        const z=(i===0?-u:i===1?u:i===2?v:i===3?-v:i===4?1:-1)*lot;
        const strip=smooth(clamp(1.37-Math.abs(y-.59)*6.21,0,1));
        const lintel=smooth(clamp(1.7-Math.abs(y-.048)*16.2,0,1));
        const frame=smooth(clamp(Math.abs(sin(x*8.15+z*2.7))/.224,0,1));
        const cold=strip*(.48+.52*frame)+.111*Math.max(0,y);
        const warm=lintel*(.47+.53*cos(z*12.44+x*3.1)**2);
        rgba[k]=171*cold+179*warm;rgba[k+1]=204*cold+114*warm;rgba[k+2]=239*cold+56*warm;rgba[k+3]=255;
      }
      pane.putImageData(sample,0,0);panels.push(pane.canvas);
    }
    const workshop=new T.CubeTexture(panels);
    workshop.colorSpace=T.SRGBColorSpace;workshop.needsUpdate=true;
    mats.lacquer=phong({envMap:workshop,combine:T.AddOperation,reflectivity:.194,specular:0x303a45,shininess:62});
    mats.copper=phong({envMap:workshop,combine:T.AddOperation,reflectivity:.57,specular:0xbd8b55,shininess:82});
    // Merge each rigid assembly once, including the movable streets.
    const pieces=new Map(),normal=new T.Matrix3(),temp=new T.Matrix4(),euler=new T.Euler(),
      v=vec(),n=vec(),tone=color(0),cube=new T.BoxGeometry(1,1,1),ball=new T.IcosahedronGeometry(1,1),
      pebble=new T.IcosahedronGeometry(1,0),tube=new T.CylinderGeometry(1,1,1,12),cone=new T.CylinderGeometry(.13,1,1,10);
    function group(parent=scene){
      const obj=new T.Group();parent.add(obj);return obj;
    }
    function batch(id){
      let part=pieces.get(id);
      if(!part){part={pos:[],normal:[],color:[],tex:[],index:[]};pieces.set(id,part);}
      return part;
    }
    function flush(parent=scene){
      for(const [id,p] of pieces){
        const geo=new T.BufferGeometry();
        for(const [key,data,size] of [['position',p.pos,3],['normal',p.normal,3],['color',p.color,3],['uv',p.tex,2]])
          geo.setAttribute(key,new T.Float32BufferAttribute(data,size));
        geo.setIndex(p.index);
        const mesh=new T.Mesh(geo,mats[id]);
        mesh.castShadow=!mats[id].isMeshBasicMaterial&&id!=='water';
        mesh.receiveShadow=!mats[id].isMeshBasicMaterial;
        parent.add(mesh);
      }
      pieces.clear();
    }
    function shape(geo,col,x,y,z,a,b,d,id='paint',rx=0,ry=0,rz=0){
      const p=batch(id),base=p.pos.length/3,att=geo.attributes,idx=geo.index;
      temp.makeRotationFromEuler(euler.set(rx,ry,rz,'YXZ')).scale(v.set(a,b,d)).setPosition(x,y,z);
      normal.getNormalMatrix(temp);tone.set(col);
      const textured=mats[id].map,off=textured&&id!=='glass'&&id!=='window'?random():0;
      for(let j=0;j<att.position.count;j++){
        v.fromBufferAttribute(att.position,j).applyMatrix4(temp);
        n.fromBufferAttribute(att.normal,j).applyNormalMatrix(normal);
        p.pos.push(v.x,v.y,v.z);p.normal.push(n.x,n.y,n.z);p.color.push(tone.r,tone.g,tone.b);
        if(id==='decking')p.tex.push(clamp((v.x+1.165)/11.408,0,1),clamp(.5+(4.34-v.z)/2.51,0,1));
        else if(id==='glass'||id==='window')p.tex.push(att.uv.getX(j),att.uv.getY(j));
        else if(id==='water'&&n.y>.9)p.tex.push((v.x+15.874)/13.172,(.992-v.z)/6.264);
        else if(id==='ballast'&&n.y>.9)p.tex.push(v.x*.49,v.z*.74);
        else if(textured){
          const u=att.uv.getX(j),q=att.uv.getY(j);
          const sx=Math.abs(att.normal.getX(j))>.7?d:a,sy=Math.abs(att.normal.getY(j))>.7?d:b;
          if(id==='wood'||id==='hatch'){
            const coarse=Math.max(a,b,d)>4.47;
            const along=coarse?.123:.517,across=coarse?.924:2.7;
            if(sy>sx)p.tex.push(q*sy*along,off+u*sx*across);
            else p.tex.push(u*sx*along,off+q*sy*across);
          }else p.tex.push(u*sx*.52,off+q*sy*.6);
        }else p.tex.push(0,0);
      }
      if(idx)for(let j=0;j<idx.count;j++)p.index.push(base+idx.array[j]);
      else for(let j=0;j<att.position.count;j++)p.index.push(base+j);
    }
    const block=(...args)=>shape(cube,...args),orb=(...args)=>shape(ball,...args),chip=(...args)=>shape(pebble,...args);
    const cyl=(col,x,y,z,r,h,id='paint',rx=0,rz=0)=>shape(tube,col,x,y,z,r,h,r,id,rx,0,rz);
    function face(col,a,b,d,id='needle'){
      const p=batch(id),base=p.pos.length/3;
      v.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);n.set(d[0]-a[0],d[1]-a[1],d[2]-a[2]);
      v.cross(n).normalize();tone.set(col);
      for(const pt of [a,b,d]){
        p.pos.push(...pt);p.normal.push(v.x,v.y,v.z);p.color.push(tone.r,tone.g,tone.b);
        if(id==='stone')p.tex.push(.43*pt[0]+.31*pt[2],.54*pt[1]-.23*pt[2]);
        else p.tex.push(0,0);
      }
      p.index.push(base,base+1,base+2);
    }
    function rod(col,a,b,size,id='paint'){
      const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=hypot(dx,dy,dz);
      block(col,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,size,size,len,id,-Math.asin(dy/len),Math.atan2(dx,dz));
    }
    function sign(parent,text,x,y,z,width,height,base='#123639',fg='#ffd78c',yaw=0){
      const q=bitmap(512,Math.round(512*height/width)),a=q.canvas.width,b=q.canvas.height;
      q.fillStyle=base;q.fillRect(0,0,a,b);q.strokeStyle=fg;q.lineWidth=4;q.strokeRect(7,7,a-14,b-14);
      q.fillStyle=fg;q.font='bold '+Math.min(b*.67,a*.81/text.length)+'px '+printFont;
      q.textAlign='center';q.textBaseline='middle';q.fillText(text,a/2,b*.55);
      const obj=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:texture(q)}));
      obj.position.set(x,y,z);obj.rotation.y=yaw;parent.add(obj);return obj;
    }
    const sparks=[],sparkColors=[];
    function lamp(x,y,z,r=.044,col=0xffe6aa){
      const warm=.5+.5*sin(x*15.54+z*31.23+y*7.7);
      const power=r>.06?.84:.417+.52*warm+.215*cos(x*7.8+y*2.89+z*3.9);
      const size=r*(.862+.194*power);
      chip(tone.set(col).multiplyScalar(power),x,y,z,size,size*1.16,size,'bulb');
      sparks.push(x,y,z);
      tone.set(warm>.55?0xffbb60:0xff8c3f).multiplyScalar(power*power);
      sparkColors.push(tone.r,tone.g,tone.b);
    }
    const ground=bitmap(2048,1024),foundations=bitmap(512,256),tableWidth=52.14,tableDepth=29.903;
    ground.fillStyle='#f1f0ee';ground.fillRect(0,0,2048,1024);
    for(let i=0;i<31000;i++){
      const x=2048*random(),y=1024*random(),size=i<2000?range(8,67):range(.2,5);
      ground.fillStyle=pick(['#394d6910','#ffffff5e','#f6f4fb4a','#5d4b6010']);
      ground.beginPath();ground.ellipse(x,y,size,size*range(.15,.55),sin(x*.004)*.8,0,tau);ground.fill();
    }
    for(let i=0;i<24621;i++){
      ground.fillStyle=pick(['#32273421','#fffaff72','#50496035']);
      ground.fillRect(random()*2048,random()*1024,range(.59,2.1),range(.47,1.51));
    }
    function shade(x,z,rx,rz,a=0,dark=.6,ctx=ground){
      const {width,height}=ctx.canvas;
      ctx.save();ctx.translate(width*.5,height*.5);
      ctx.scale(width/(ctx===ground?tableWidth:30),height/(ctx===ground?tableDepth:12));
      ctx.translate(x,z);ctx.rotate(-a);ctx.scale(rx,rz);
      const gradient=ctx.createRadialGradient(0,0,0,0,0,1);
      gradient.addColorStop(0,'rgba(24,22,32,'+dark+')');gradient.addColorStop(1,'#30324500');
      ctx.fillStyle=gradient;ctx.fillRect(-1,-1,2,2);ctx.restore();
    }
    // The same lamps colour the window glass, the polished platform and the rail crowns.
    const panes=[[.031,0xffdb94,.83],[.641,0xffc972,.51],[1.251,0xa35b36,.16],
      [4.165,0xffad5c,.59],[4.92,0xffdf96,.66],[5.675,0xffe6ae,.88]];
    const reflected=[...panes,[-1.013,0xffd69a,.54],[8.155,0xffa041,.65],[9.81,0xffd798,.74]];
    // Adjacent lengths overlap on bends. Omit the buried caps and underside
    // of each section on both lines, including where a straight meets a bend.
    const section=cube.clone(),indices=cube.index.array;
    section.setIndex([...indices.slice(12,18),...indices.slice(24)]);
    for(const r of [outer,inner]){
      const len=loop(r),steps=Math.floor(len/.265),spacing=len/steps;
      for(let i=0;i<steps;i++){
        const p=rail(i*spacing,r),{x,z,a}=p,dx=sin(a),dz=cos(a);
        if(i%3===0)shade(x,z,1.2,1.03,a,.8);
        const straight=a===0||a===PI,near=a===0&&x>-3.6&&x<10.75;
        shape(section,0xe6d9cd,x,.025,z,spacing*(straight?1:1.17),.105,1.39,'ballast',0,a);
        block(0x302322,x,.077,z,.182,.013,1.259,'paint',0,a);
        block(pick([0x70462f,0x684431,0x57372e]),x,.096,z,.141,.069,1.22,'wood',0,a);
        for(const side of [-.39,.39]){
          const xx=x+dx*side,zz=z+dz*side;
          block(0x3e322f,xx,.145,zz,.132,.034,near?.263:.186,'paint',0,a);
          shape(section,0x6a4837,xx,.171,zz,spacing*(straight?1:1.11),.083,.05,'paint',0,a);
          shape(section,0x92979d,xx,.214,zz,spacing*(straight?1:1.1),.032,.066,'metal',0,a);
          if(near){
            // A keeper plate is almost black under the rail head. Only the
            // bolt and the crimp at its outer end pick up the window light.
            for(const sign of [-1,1]){
              const u=xx+.009*sin(i*1.78),v=zz+.087*sign;
              const warm=cos(x*2.48+zz*.58+sign*.17)>.18;
              block(warm?0x94714e:0x787777,u,.167,v,.089,.021,.082,'metal',.12*sign);
              block(0x443630,u,.181,v,.042,.024,.044,'metal',0,sign*.339);
              const hue=warm?0xffdc91:0xc2c9da,edge=v+.032*sign;
              face(hue,[u-.041,.182,edge-.009],[u-.041,.182,edge+.009],[u+.044,.182,edge],'polish');
              face(hue,[u-.013,.194,v-.025],[u-.021,.194,v+.011],[u+.011,.194,v-.009],'polish');
            }
          }else block(0x352f31,xx+dx*side*.19,.178,zz+dz*side*.19,.039,.037,.036,'metal',0,a);
        }
        if(near){
          const nextSeed=seed;
          // Angular stones between the ties and on the shoulders end below the clips.
          for(let j=0;j<13;j++){
            const edge=j<6,u=x+(edge?range(-.121,.121):spacing*.5+range(-.014,.014));
            const v=z+(edge?(j%2?1:-1)*range(.628,.679):range(-.58,.58));
            const h=range(.022,.048),b=range(.024,.058),y=.074;
            const top=[u+h*range(-.46,.46),range(.098,.134),v+b*range(-.4,.4)];
            const corners=[[u-h,y,v-b*.35],[u-h*.38,y,v+b],[u+h,y,v+b*.27],[u+h*.31,y,v-b]];
            const tint=pick([0x6a5a55,0x9a8b7b,0x493e3a,0x756963,0xb19c85]);
            for(let k=0;k<4;k++)face(tint,corners[k],corners[(k+1)%4],top,'paint');
          }
          seed=nextSeed;
        }
      }
    }
    // A continuous narrow line on the rolled shoulder of each rail
    // distinguishes polished steel from the darker web and rusted clips.
    const rim=batch('polish'),incoming=color(0);
    for(const r of [inner,outer])for(const side of [-.39,.39]){
      const len=loop(r),steps=Math.floor(len/.265);
      for(let j=0;j<=steps;j++){
        const {x,z,a}=rail((j+.5)*len/steps,r),k=rim.pos.length/3,dx=sin(a),dz=cos(a);
        const grain=.643+.156*cos(x*2.4+z*.69)+.079*sin(x*22.87+z*15.51);
        tone.set(0xdbe6ee).multiplyScalar(grain);
        if(z>5.6&&x>-4&&x<12)for(const [source,hue,power] of reflected){
          const light=power/(1+((x-source-.16*(z-5))*3.24)**2);
          tone.lerp(incoming.setHex(hue).multiplyScalar(1.81),light);
        }
        for(const [w,y] of [[.013,.233],[.034,.231]]){
          rim.pos.push(x+dx*(side+w),y,z+dz*(side+w));
          rim.normal.push(0,1,0);rim.tex.push(0,0);
          rim.color.push(tone.r,tone.g,tone.b);
        }
        if(j)rim.index.push(k-2,k-1,k,k,k-1,k+1);
      }
    }
    const bands=batch('glint');
    for(const z of [inner-.39,inner+.39,outer-.39,outer+.39]){
      for(let j=0;j<=146;j++){
        const x=-2.7+j*.095,k=bands.pos.length/3;
        tone.setRGB(0,0,0);
        for(const [source,hue,power] of reflected){
          const light=power/(1+((x-source-.16*(z-5))*5.7)**2);
          tone.add(incoming.setHex(hue).multiplyScalar(light));
        }
        tone.g*=.53;tone.b*=.23;
        tone.multiplyScalar((z<7?.81:.39)*(.85+.11*sin(26*x)+.04*cos(33*x)));
        for(const side of [-.025,.014]){
          bands.pos.push(x,.234,z+side);bands.normal.push(0,1,0);bands.tex.push(0,0);
          bands.color.push(tone.r,tone.g,tone.b);
        }
        if(j)bands.index.push(k-2,k-1,k,k,k-1,k+1);
      }
    }
    flush();
    function windowFrame(x,y,z,a,b,side=0,rear=false,light){
      const offset=side||1;
      function panel(col,u,v,q,w,h,d,id='wood'){
        if(side)block(col,x+q*offset,y+v,z+u,d,h,w,id);
        else block(col,x+u,y+v,z+(rear?-q:q),w,h,d,id);
      }
      panel(0x301c19,0,0,.022,a+.14,b+.16,.094);
      const warm=pick([0xffb556,0xf7cb84,0xffedb5,0x985e43,0xc77942,0x586673,0x725148,0xd18d56]);
      panel(light??warm,0,0,.078,a,b,.018,'glass');
      panel(beam,0,0,.106,.034,b,.03);panel(beam,0,b*.095,.106,a,.036,.03);
      if(light===panes[2][1]){
        panel(0x935438,0,b*.327,.137,a,b*.346,.021,'paint');
        panel(brass,0,b*.149,.137,a,.022,.029,'metal');
      }
      panel(0xb67740,0,-b/2-.048,.092,a+.21,.066,.19);
      panel(0xfaf8f6,0,-b/2-.003,.148,a+.19,.045,.089,'snow');
    }
    const garlandLeaf=0x235038;
    function bough(x,y,z,length,drop,count,thickness=.055){
      for(let j=0;j<=count;j++){
        const f=j/count,u=x+length*f,v=y-drop*sin(f*PI);
        chip(garlandLeaf,u,v,z,length/count*.72,thickness*1.4,thickness,'paint');
        if(j%3===0)lamp(u,v-.03,z+thickness,thickness*.63);
        else if(j%4===0)chip(red,u,v-thickness,z+thickness*.86,thickness*.6,thickness*.8,thickness*.6,'metal');
      }
    }
    function wreath(x,y,z,r){
      for(let i=0;i<16;i++){
        const a=tau*i/16;
        chip(i%4===2?railRed:garlandLeaf,x+r*cos(a),y+r*sin(a),z,r*.33,r*.32,r*.31);
      }
      for(const side of [-1,1]){
        chip(red,x+side*r*.28,y+r,z+.03,r*.38,r*.23,r*.14,'paint',0,0,.34*side);
        block(red,x+side*r*.17,y+r*.59,z+.05,r*.21,r*.56,r*.07,'paint',0,0,side*.36);
      }
    }
    const chimneys=[],streets=[];
    function street(delay){
      const row=group();flush(row);
      const panes=row.children.find(m=>m.material===mats.glass);
      panes.material=mats.glass.clone();
      streets.push({row,glass:panes.material,delay});
    }
    function house(x,z,a,d,h,col,front=false){
      const rise=a*(.562+.064*sin(x*.93)),back=z-d,peak=h+rise,half=a*.5,angle=Math.atan2(rise,half);
      const left=x-half,right=x+half,pass=front&&x>0&&x<6;
      shade(x,z-d/2,a,d*.98,0,1,pass?ground:foundations);
      block(0x655045,x,.17,z-d/2,a+.13,.34,d+.16,'stone');
      block(col,x,(h+.28)/2,z-d/2,a,h-.28,d,'wood');
      for(const zz of [z,back])face(col,[left,h-.05,zz],[right,h-.05,zz],[x,peak,zz]);
      const roofLength=hypot(half,rise)+.32;
      for(const side of [-1,1]){
        const xx=x+half*side;
        block(beam,xx,h/2,z+.025,.11,h,.12,'wood');
        block(beam,xx,h/2,back,.11,h,.11,'wood');
        block(beam,xx,h-.06,z-d/2,.095,.115,d+.18,'wood');
        const roofSnow=side===1?0xc0cddd:front?0xe4e9ec:0xbbcada;
        for(const [dy,col,id] of [[-.015,beam,'wood'],[.11,roofSnow,'snow']])
          block(col,x+side*half*.53,h+rise*.47+dy,z-d/2,roofLength,.139,d+.48,id,0,0,-angle*side);
        block(0x30191a,x+side*half*.53,h+rise*.47,z+.235,roofLength,.168,.104,'wood',0,0,-angle*side);
        if(front){
          for(let j=1;j<=9;j++){
            const t=j/9;
            lamp(x+half*side*t,h+rise*(1-t)-.014,z+.306,.024);
          }
          for(let j=0;j<10;j++){
            const drift=.5+.5*sin(j*.971+x+side)*cos(j*.692+z);
            orb(0xf7f8fb,x+half*side*1.082,h-rise*.082+.112,z+.15-j*(d+.31)/9,
              .078+.043*drift,.036+.076*drift,.141+.121*drift,'snow');
          }
          // The snow lip varies independently of the unbroken wood fascia.
          for(let j=0;j<6;j++){
            const t=(j+.45)/6;
            if(sin(x*53+j*1.32+side)<-.46)continue;
            orb(0xf6f7fa,x+(half*t+.119)*side,h+rise*(1-t)+.058,z+.231,
              .135+.077*cos(z+j)**2,.048+.039*sin(x+j)**2,.066,'snow',0,0,-angle*side);
          }
        }
        rod(beam,[xx,h+.01,z+.05],[x,peak,z+.05],.096,'wood');
        rod(beam,[x+.63*half*side,h+.08,z+.04],[x+half*.27*side,h+rise*.47,z+.04],.075,'wood');
        if(!pass)windowFrame(xx,1.08,z-d*.47,.56,.67,side);
        if(h>2.9)windowFrame(xx,h-.64,z-d*.47,.53,.61,side);
      }
      for(const level of [.29,h*.52,h])block(beam,x,level,z+.05,a+.04,.099,.108,'wood');
      block(beam,x,h+rise*.44,z+.045,.106,rise*.89,.11,'wood');
      windowFrame(x,h+rise*.31,z+.1,.44,.53);
      if(!front||x< -4){
        for(const y of [.328,h*.518,h])block(beam,x,y,back-.045,a+.074,.098,.118,'wood');
        block(beam,x,h*.5,back-.042,.093,h,.085,'wood');
        for(const side of [-1,1]){
          rod(beam,[x+side*half,h,back-.076],[x,peak,back-.076],.107,'wood');
          windowFrame(x+side*half*.52,.925,back,.56,.681,0,true);
          if(h>2.65)windowFrame(x+side*half*.52,h*.76,back,.497,.621,0,true);
        }
        windowFrame(x,h+rise*.307,back,.419,.53,0,true);
        bough(left+.057,h-.076,back-.31,a-.114,.167,20);
      }
      if(h>=2.96){
        for(const side of [-1,1])windowFrame(x+side*half*.51,h*.76,z,a*.205,.72);
        block(beam,x,h*.75,z+.054,.092,h*.49,.092,'wood');
      }
      for(const side of [-1,1]){
        const xx=x+side*a*.299;
        const pane=pass?panes[(x>3?3:0)+(side>0?2:0)]:null;
        windowFrame(xx,pass?1.39:1.04,z,a*.197,pass?.81:.72,0,false,pane?.[1]);
        for(const u of [-1,1])block(0x513020,xx+u*a*.141,1.04,z+.057,.062,1.62,.083,'wood');
      }
      const floor=pass?.38:.18;
      block(0x2d1f1b,x,floor+.636,z+.048,.71,1.4,.15,'wood');
      block(pick([spruce,railRed,0x275460]),x,floor+.608,z+.14,.572,1.236,.075);
      block(pass?panes[x>3?4:1][1]:0xffdc90,x,floor+.902,z+.184,.363,.408,.013,'glass');
      block(beam,x,floor+.902,z+.201,.022,.408,.025,'wood');
      orb(brass,x+.198,floor+.535,z+.2,.047,.047,.059,'metal');
      if(!pass)block(0x9b8064,x,.117,z+.21,.82,.22,.46,'stone');
      if(front){
        wreath(x,floor+1.01,z+.235,.133);
        bough(left+.08,h-.06,z+.173,a-.16,.13,25);
      }
      const cx=x+.28*a;
      if(x===4.92)chimneys.push([cx,peak+.35,z-d*.68]);
      block(0x874737,cx,peak-.27,z-d*.68,.35,1.06,.39,'stone');
      block(beam,cx,peak+.207,z-d*.68,.43,.126,.46,'wood');
      block(ivory,cx,peak+.283,z-d*.68,.406,.077,.447,'snow');
    }
    // A lower roof running along the quay leaves a strip of snow between
    // town and railway. The loading doors face the siding, windows the bay.
    for(const [x,z,width,wall] of [[-9.994,2.067,3.057,0x865039],[.814,-3.124,2.626,0x6d483d]]){
      const left=x-width*.5,right=x+width*.5,front=z+.747;
      shade(x,z,width,1.955,0,.974,foundations);
      block(0x706356,x,.155,z,width+.149,.302,1.682,'stone');
      block(wall,x,.942,z,width,1.374,1.494,'wood');
      for(const side of [-1,1]){
        const end=x+side*width*.5,u=x+side*.336;
        face(wall,[end,1.58,z-.738],[end,1.58,z+.738],[end,2.083,z]);
        block(beam,x+side*width*.482,.979,front+.024,.092,1.428,.141,'wood');
        block(beam,x+side*width*.482,.951,z-.757,.111,1.432,.141,'wood');
        block(0x39211d,x,1.827,z+.449*side,width+.321,.112,1.106,'wood',side*.563);
        block(0xced8e2,x,1.917,z+.452*side,width+.356,.121,1.094,'snow',side*.563);
        block(0x245349,u,.824,front+.041,.656,1.158,.048,'wood');
        for(const y of [.354,1.296])block(0x9b805b,u,y,front+.085,.652,.073,.049,'wood');
        rod(0xbe9865,[x+side*.063,.341,front+.089],[x+side*.584,1.301,front+.089],.057,'wood');
        windowFrame(x+side*width*.247,1.044,z-.747,.716,.531,0,true);
        windowFrame(end,.977,z,.617,.518,side);
        if(width>3)windowFrame(x+side*width*.347,1.021,front,.425,.506);
      }
      block(beam,x,1.414,front+.079,1.482,.127,.104,'wood');
      block(0x814231,left+.569,2.03,z-.184,.336,.869,.331,'stone');
      block(0x4c3021,left+.569,2.426,z-.184,.442,.128,.462,'wood');
      block(0xf1f1f3,left+.569,2.512,z-.184,.458,.063,.479,'snow');
      chimneys.push([left+.569,2.551,z-.184]);
      for(let j=0;j<4;j++)block(0x805133,x,.209-.046*j,front+.101+j*.127,1.338,.121,.121,'wood');
      for(let j=0;j<3;j++){
        const u=right+.323+j*.142,r=.421-j*.071;
        block(0x835634,u,r*.5,z+.351*j,r,r,r,'wood');
        block(0xf4f5f8,u,r,z+.351*j,r*.976,.039,r*.948,'snow');
      }
    }
    street(0);
    house(-4.329,2.978,2.314,1.988,2.328,0x764239,true);
    house(-1.74,3.695,2.022,2.428,3.358,0x8e5150,true);
    street(.044);
    // The platform and mail office stay open year round.
    // Leave a sightline past the ticket office into the snowy lane.
    seed=1336869876;
    house(.641,3.18,2.04,1.52,3.07,0xb97444,true);
    house(4.92,3.18,2.525,2.2,3.21,0xad5739,true);
    const officeSeed=seed;
    windowFrame(1.661,1.188,2.445,.59,.731,1,false,0xffcc88);
    seed=officeSeed;
    for(let i=0;i<3;i++){
      const h=.319-i*.101;
      block(0x93786d,2.73,h*.5,2.977-i*.218,1.262,h,.22);
      block(0xedebdf,2.73,h,2.891-i*.218,1.268,.021,.047,'snow');
    }
    flush();
    house(10.08,2.54,2.22,2.36,2.68,0x86543d,true);
    for(const spec of [[-1.33,-.448,2.068,1.45,2.066,0xa37e59],
      [4.271,-.915,1.968,1.818,2.983,0x8f6047],[10.207,-1.54,2.27,2.123,3.48,0xa4754f]])
      house(...spec);
    // The shallow stairs meet a path that turns towards the rear cottages.
    const laneSeed=seed;
    for(let i=0;i<13;i++){
      const z=2.274-i*.316,x=2.654-i*.031;
      block(i%3?0x807d80:0x929292,x,.023,z,.987,.052,.311,'stone',0,.098);
      for(const side of [-1,1]){
        if(i>9&&side<0)continue;
        block(0xc8b7ac,x+.531*side,.043,z-.052*side,.102,.093,.316,'stone',0,.098);
        chip(0xfafaff,x+.633*side,.059,z-.062*side,.181,.094+.034*sin(i),.241,'snow',0,.098);
      }
    }
    block(0x9c9895,1.377,.023,-1.34,.898,.05,.878,'stone');
    cyl(ink,1.68,.514,.523,.036,1.031,'metal');
    for(const y of [.099,.975,1.209])cyl(ink,1.68,y,.523,.14,.04,'metal');
    cyl(0xffedb5,1.68,1.093,.523,.107,.223,'bulb');
    shape(cone,ink,1.68,1.292,.523,.174,.146,.174,'metal');
    lamp(1.68,1.093,.634,.062);
    seed=laneSeed;
    street(.086);
    // Raised four-faced clock overlooking the post office.
    const tx=7.21,tz=-1.42;
    block(0xa2623c,tx,2.65,tz,1.83,5.3,1.79,'wood');
    for(let i=0;i<4;i++){
      const a=i*PI/2,x=tx+sin(a)*.924,z=tz+cos(a)*.924;
      for(const side of [-1,1]){
        block(beam,x+.821*cos(a)*side,2.53,z-.821*sin(a)*side,.11,5.06,.11,'wood');
        block(0xffde90,x+.39*cos(a)*side,2.38,z-.39*sin(a)*side,.18,2.89,.038,'glass',0,a);
      }
      for(const [offset,r,col,id] of [[0,.643,beam,'wood'],[.066,.563,brass,'metal'],[.086,.508,0xffdd95,'glass']])
        shape(tube,col,x+sin(a)*offset,4.526,z+cos(a)*offset,r,.105,r,id,PI/2,a);
      for(let j=0;j<12;j++){
        const q=j*PI/6;
        block(beam,x+.15*sin(a)+cos(a)*sin(q)*.417,4.526+.417*cos(q),z+.15*cos(a)-sin(a)*sin(q)*.417,.035,.086,.021,'paint',0,a,-q);
      }
      for(const q of [-1.12,.98])block(ink,x+.172*sin(a)+cos(a)*sin(q)*.14,4.526+.14*cos(q),
        z+.172*cos(a)-sin(a)*sin(q)*.14,.043,.346,.023,'paint',0,a,-q);
    }
    for(const y of [.15,3.71,5.3]){
      block(beam,tx,y,tz,2.09,.19,2.09,'wood');block(0xf5f6f8,tx,y+.115,tz,2.08,.068,2.08,'snow');
    }
    cyl(spruce,tx,5.84,tz,.82,.995);
    for(let i=0;i<12;i++){
      const a=i*PI/6;block(0xffdf8d,tx+.827*sin(a),5.87,tz+.827*cos(a),.19,.47,.035,'glass',0,a);
    }
    for(const [y,r,d,id] of [[6.55,1.18,.81,'snow'],[7.06,.93,1.72,'paint'],[7.68,.37,.67,'snow']])
      shape(cone,id==='paint'?spruce:0xfffefa,tx,y,tz,r,d,r,id);
    cyl(brass,tx,8.13,tz,.04,.62,'metal');orb(brass,tx,8.372,tz,.123,.123,.123,'metal');
    street(.117);
    shade(tx,tz,2.11,2.02,0,.94,foundations);
    const townShadow=lightPool(scene,foundations,0,.024,0,30,12,false);
    // Window glow reflected by the shallow shelf of snow in front of town.
    const spill=bitmap(768,96);
    for(const [x,power] of [[-12.839,.645],[-10.06,.546],[-7.09,.713],[-6.377,.641],[-4.18,.486],
      [-1.879,.492],[10.025,.541],[11.3,.695]]){
      const cx=384+27.428*x;
      spill.save();spill.translate(cx,34);spill.scale(49,62);
      const pool=spill.createRadialGradient(0,0,0,0,0,1);
      pool.addColorStop(0,'#ffb652');pool.addColorStop(.51,'#ff993f90');pool.addColorStop(1,'#ff8b3800');
      spill.fillStyle=pool;spill.globalAlpha=power;spill.fillRect(-1,-1,2,2);spill.restore();
    }
    const streetLight=lightPool(scene,spill,0,.033,4.448,28,2.97);
    seed=3677973040;
    const deck=.393;
    const polish=bitmap(1536,336),boards=bitmap(1536,336),plank=1536/62;
    mats.decking=phong({map:texture(boards),shininess:27,specular:0x3c2a22});
    block(0x522d22,4.54,.148,4.345,11.43,.284,2.502,'wood');
    for(let j=0;j<62;j++){
      const x=-1.073+.184*j;
      const tint=pick([0xc37d55,0x8c4d34,0xaa6245,0xa0593b,0xca865a]);
      block(tint,x,.338,4.34,.179,.11,2.51,'decking');
      for(const z of [4.1,5.411])chip(0x513328,x,deck+.001,z,.012,.007,.012,'metal');
    }
    // Warm trapezoids line up with the station windows. The plank joints, rivets
    // and long streaks break the highlights into individual board reflections.
    boards.fillStyle='#dbcab6';boards.fillRect(0,0,1536,336);
    const onDeck=x=>(x+1.165)*1536/11.408;
    for(const [x,hue,power] of panes){
      const a=onDeck(x),radiance=polish.createLinearGradient(0,0,0,335);
      const tint='#'+hue.toString(16);
      radiance.addColorStop(0,tint+'fa');radiance.addColorStop(.52,tint+'af');radiance.addColorStop(1,tint+'1b');
      polish.globalAlpha=.83*power;
      for(const side of [-1,1]){
        polish.fillStyle=radiance;polish.beginPath();polish.moveTo(a+3*side,22);
        polish.lineTo(a+37*side,22);polish.lineTo(a+63*side+27,332);polish.lineTo(a+5*side+27,332);polish.fill();
      }
    }
    polish.globalAlpha=1;
    for(const [x,r,col] of [[.031,123,'#ffbb6c81'],[.941,122,'#ffcb8f80'],[1.859,108,'#ffb36662'],
      [5.124,132,'#ffce87b9'],[6.28,85,'#ffc05681'],[8.155,151,'#ffb04e9b'],[9.8,87,'#fff3c6b5']]){
      const a=onDeck(x),door=x===5.124,y=x>6?194:157;
      polish.save();polish.translate(a,y);polish.scale(door?.729:.819,door?2.737:1.524);
      const reflection=polish.createRadialGradient(0,0,1,0,0,r);
      reflection.addColorStop(0,col);reflection.addColorStop(.35,col.slice(0,7)+(door?'92':'59'));
      reflection.addColorStop(1,col.slice(0,7)+'00');
      polish.fillStyle=reflection;polish.fillRect(-r,-r,r*2,r*2);polish.restore();
    }
    // Skylight from the lane streaks along the boards between the door lamps.
    polish.save();polish.translate(onDeck(2.934),148);polish.transform(1,0,.256,1.82,0,0);
    const skylight=polish.createRadialGradient(0,0,0,0,0,143);
    for(const [at,col] of [[0,'#e5f5ffff'],[.26,'#9ccfffef'],[.6,'#6799eb8c'],[1,'#789cef00']])
      skylight.addColorStop(at,col);
    polish.fillStyle=skylight;polish.fillRect(-143,-143,286,286);polish.restore();
    for(let i=0;i<62;i++){
      const x=plank*i;
      polish.globalCompositeOperation='destination-out';
      polish.fillStyle='rgba(0,0,0,'+(.18+.159*sin(i*8.367))+')';
      polish.fillRect(x,0,plank,336);
      polish.globalCompositeOperation='source-over';
      for(let j=0;j<23;j++){
        polish.fillStyle=j%3?'#78432128':'#fff6d637';
        polish.fillRect(x+range(1,plank-2),range(0,319),range(.35,1.75),range(6,121));
      }
      polish.clearRect(x-1.09,0,2.18,336);
      polish.fillStyle='#ffdd9559';polish.fillRect(x+1.38,10,1.12,301);
    }
    // One UV per physical plank. Dark seams, knots and pale scuffs in the
    // worn walking strip also break up the long reflected streaks.
    const deckSeed=seed;
    for(let i=0;i<62;i++){
      const left=plank*i,foot=range(176,264);
      boards.fillStyle='#523623';boards.fillRect(left,0,1.67,336);
      boards.fillStyle='#fff7e2';boards.fillRect(left+plank-2.29,0,1.14,336);
      for(let j=0;j<79;j++){
        const x=left+range(1.46,plank-2.37),y=range(-61,319),l=range(7,122);
        boards.fillStyle=pick(['#3f210f4f','#fff9da99','#f7edd758','#583a253c']);
        boards.beginPath();boards.ellipse(x,y,range(.26,1.26),l*.54,range(-.022,.022),0,tau);boards.fill();
      }
      if(i%3===0){
        const x=left+range(6.6,plank-6.1),y=range(26,307);
        for(let j=0;j<3;j++){
          boards.beginPath();boards.ellipse(x,y,1.44+1.54*j,4.3+4.57*j,.096,0,tau);
          boards.lineWidth=.627;boards.strokeStyle='#4e2416b9';boards.stroke();
        }
      }
      for(let j=0;j<61;j++){
        const x=left+range(2,plank-3),y=foot+range(-106,52),w=range(.69,2.134),h=range(.79,6.51);
        boards.fillStyle=pick(['#4d2819a6','#7c492e92','#fff6cfdb','#fffbece3']);
        boards.fillRect(x,y,w,h);
        polish.globalCompositeOperation=j%3?'destination-out':'source-over';
        polish.fillStyle=j%3?'#0000006b':'#f9b76058';polish.fillRect(x,y,w,h);
      }
    }
    seed=deckSeed;
    const floorLight=lightPool(scene,polish,4.539,.394,4.34,11.408,2.506);
    const contact=bitmap(1024,224);
    function footprint(x,z,r,cast=0){
      contact.save();
      contact.translate((x+1.165)*1024/11.408,(z-3.085)*224/2.51);
      if(cast){
        const shadow=contact.createLinearGradient(0,0,cast*.41,cast);
        shadow.addColorStop(0,'#1b0c0bd9');shadow.addColorStop(1,'#1b0c0b00');
        contact.fillStyle=shadow;contact.beginPath();
        contact.moveTo(-.38*r,0);contact.lineTo(.38*r,0);
        contact.lineTo(cast*.41+.59*r,cast);contact.lineTo(cast*.41-.59*r,cast);contact.fill();
      }
      contact.scale(1.34,.765);const shade=contact.createRadialGradient(0,0,0,0,0,r);
      shade.addColorStop(0,'#1b0e0af5');shade.addColorStop(.4,'#1a0f0bab');shade.addColorStop(1,'#240f0a00');
      contact.fillStyle=shade;contact.fillRect(-r,-r,r*2,r*2);contact.restore();
    }
    block(0xe4b871,4.54,.397,5.448,11.36,.017,.043);
    block(beam,4.54,.286,5.622,11.49,.142,.094,'wood');
    for(let i=0;i<26;i++){
      const x=-1.03+.438*i;
      block(0x7d4a2d,x,.171,5.643,.125,.307,.106,'wood');chip(brass,x,.198,5.704,.022,.022,.014,'metal');
    }
    for(const x of [-.708,.882,2.472,4.062,5.652]){
      footprint(x,4.948,23,72);
      block(beam,x,1.389,4.948,.092,2.07,.117,'wood');
      block(0x383338,x,.527,4.948,.151,.277,.161,'metal');
      for(const side of [-1,1])rod(0x713e2e,[x,1.95,4.95],[x+side*.41,2.39,4.95],.077,'wood');
      block(beam,x,2.375,4.195,.128,.139,2.12,'wood',.066);
      if(x<5.3)bough(x,2.275,5.164,1.59,.119,23,.063);
    }
    block(beam,2.47,2.39,4.23,6.99,.158,2.12,'wood',.063);
    block(0xfafafa,2.47,2.51,4.23,7.04,.12,2.17,'snow',.063);
    // Mould the roof cap to the slope. Its overhanging ridges cast a thin
    // shadow onto the boards without covering the name of the station.
    const cap=new T.PlaneGeometry(7.044,2.173,42,12).rotateX(-PI/2);
    const crust=cap.attributes.position;
    for(let i=0;i<crust.count;i++){
      const x=crust.getX(i),z=crust.getZ(i),lip=sin(x*2.85+.9*z)+.58*cos(z*5.47+x*1.792);
      const edge=clamp(Math.min((3.52-Math.abs(x))*4,(1.085-Math.abs(z))*4),0,1);
      crust.setY(i,edge*(.071+.032*lip+.016*cos(x*8.15+sin(z*3.514))));
    }
    cap.computeVertexNormals();
    shape(cap,0xfbfafa,2.47,2.57,4.23,1,1,1,'snow',.063);
    for(let j=0;j<39;j++){
      const x=-.951+j*.181,weight=.5+.5*cos(j*.741)*sin(x*4.141+.14);
      if(weight<.23)continue;
      orb(0xf8f8fc,x,2.459+.023*sin(j),5.306,.118+.109*weight,.038+.059*weight,.064+.071*weight,'snow');
      if(j%8===3&&Math.abs(x-2.47)>1)
        shape(cone,0xeaf0ff,x,2.372,5.344,.029,.209,.029,'snow',PI);
    }
    block(0x3e241e,2.47,2.309,5.26,7.029,.13,.102,'wood');
    for(const x of [.03,1.67,3.271,4.86]){
      cyl(0xdec594,x,2.277,4.017,.148,.055,'metal');
      orb(0xffe5a1,x,2.234,4.017,.112,.062,.112,'bulb');
    }
    sign(scene,'雾  杉  站',2.475,2.275,5.349,1.493,.394);
    function bench(x,z){
      for(const side of [-1,1]){
        footprint(x+side*.443,z,19,28);
        block(ink,x+side*.443,.511,z,.061,.231,.262,'metal');
        block(ink,x+side*.443,.744,z-.124,.031,.435,.047,'metal',-.115);
      }
      for(let i=0;i<3;i++){
        block(oak,x,.639,z-.101+i*.098,1.144,.049,.089,'wood');
        block(0x935335,x,.751+i*.074,z-.121-.007*i,1.149,.066,.042,'wood');
      }
    }
    bench(-.207,3.828);bench(9.066,4.187);
    for(const x of [2.083,3.377]){
      block(beam,x,.636,3.314,.066,.562,.066,'wood');
      block(beam,x,.366,2.529,.066,.631,.066,'wood');
      rod(oak,[x,.917,3.371],[x,.663,2.479],.079,'wood');
      orb(brass,x,.981,3.314,.061,.061,.061,'metal');
    }
    function lamppost(x,z,y=0){
      cyl(ink,x,y+.964,z,.034,1.934,'metal');
      for(const [h,r] of [[.139,.091],[.282,.067],[1.93,.128],[2.248,.19]])cyl(ink,x,y+h,z,r,.062,'metal');
      shape(cone,ink,x,y+2.344,z,.211,.146,.211,'metal');
      cyl(0xffedb5,x,y+2.091,z,.105,.307,'bulb');
      for(const side of [-1,1])block(ink,x+side*.084,y+2.094,z+.071,.018,.304,.024);
      lamp(x,y+2.085,z+.126,.062);
    }
    for(const x of [-1.013,9.811])lamppost(x,5.212,deck);
    for(const [x,z] of [[-6.377,4.887],[-12.839,4.4],[11.3,4.47],[12.9,.252],[14.93,-4.65],[-13.27,-5.015]])lamppost(x,z);
    // Yellow exchange arm. Its pennant is visible from both sides of the line.
    const postZ=5.089,hookZ=5.534;
    block(0xfabf44,pole+.357,1.462,postZ,.088,2.138,.092,'metal');
    cyl(ink,pole+.357,.552,postZ,.116,.318,'metal');
    block(0xffc248,pole+.156,2.279,postZ,.696,.079,.081,'metal');
    rod(brass,[pole+.359,1.916,postZ],[pole+.008,2.275,postZ],.044,'metal');
    block(0xffc248,pole,2.279,(postZ+hookZ)*.5,.075,.078,hookZ-postZ+.08,'metal');
    rod(brass,[pole,2.246,postZ],[pole,2.101,hookZ],.036,'metal');
    cyl(brass,pole,2.154,hookZ,.022,.199,'metal');
    for(const y of [2.518,2.623,2.714])shape(cone,0xffffff,pole+.357,y,postZ,.16-(y-2.518)*.35,.17,.16-(y-2.518)*.35,'signal');
    sign(scene,'邮',pole+.357,1.696,postZ+.078,.348,.383,'#ffb637','#3a2a19');
    for(const i of [-1,1]){
      const x=pole+i*reach;
      block(0xffffff,x,.405,5.379,.094,.021,.368,'signal');
      block(ink,x,.216,8.986,.157,.415,.141);
      block(ink,x,.414,8.986,.338,.145,.151);
      block(0xffffff,x,.246,8.986,.105,.339,.157,'signal');
      block(0xffffff,x,.416,8.986,.292,.096,.166,'signal');
    }
    const marker=bitmap(256,64);
    const inlay=marker.createLinearGradient(0,20,0,61);
    inlay.addColorStop(0,'#ffffff6b');inlay.addColorStop(1,'#ffffff00');
    marker.fillStyle=inlay;marker.fillRect(0,20,256,42);
    marker.fillStyle='#fff';marker.fillRect(0,4,256,16);
    for(const x of [0,244])marker.fillRect(x,4,12,56);
    const guide=lightPool(scene,marker,pole,.035,9.276,reach*2,.465,false);
    const postLight=new T.PointLight(0xffb659,3,4.4,1.55);
    postLight.position.set(4.435,1.735,4.13);scene.add(postLight);
    const treeLight=new T.PointLight(0xffb366,3,4.8,1.6);
    treeLight.position.set(7.588,1.822,4.659);scene.add(treeLight);
    flush();
    // The station keeper steps toward the hook and follows the parcel with his gaze.
    const waiting=[],coatShape=new T.CylinderGeometry(.104,.151,.323,9);
    function traveller(x,z,size,coat,hat,stride,yaw,role){
      const body=group(),legs=[],walking=role==='walker',keeper=role==='keeper';
      body.scale.setScalar(size);body.position.set(x,deck,z);
      if(!keeper)footprint(x,z,size*(walking?34:26),size*61);
      const ballAt=(col,u,y,d,r)=>orb(col,u,y,d,r,r,r);
      for(const side of [-1,1]){
        const u=.053*side;
        rod(ink,[u,.32,0],[u,.056,side*stride],.067);
        block(pick([0x482519,0x38211c,0x482d25]),u,.039,.024+side*stride,.082,.081,.138);
        if(walking||keeper){
          const leg=group(body);
          flush(leg);leg.position.y=.32;leg.children[0].position.y=-.32;legs.push(leg);
        }
      }
      const salute=keeper||role==='child';
      for(const side of [-1,1]){
        if(salute&&side>0)continue;
        const swing=side*(stride+.034);
        rod(coat,[.101*side,.514,0],[.151*side,.316,-swing],.067);
        ballAt(0x733125,side*.149,.306,-swing,.043);
      }
      if(walking){
        block(0x7f3b1b,.185,.193,-.016,.126,.159,.248);
        for(const z of [-.091,.055])block(brass,.185,.193,z,.131,.163,.019);
        block(0x502718,.17,.284,-.019,.044,.058,.094);
      }
      shape(coatShape,coat,0,.411,0,1,1,1);
      for(const y of [.374,.443,.512])ballAt(brass,-.017,y,.121,.011);
      let head;
      if(keeper){
        flush(body);head=group(body);head.position.y=.6;
        lightPool(body,glow,0,.004,.018,.578,.736,false).color.set(0x291822);
      }
      ballAt(0xf3b682,0,.697,0,.119);ballAt(0x673323,0,.711,-.044,.114);
      for(const side of [-1,1])ballAt(ink,.041*side,.701,.11,.013);
      cyl(hat,0,.585,0,.133,.066);
      block(hat,.054,.506,.117,.055,.175,.021);
      cyl(hat,0,.803,0,.136,.086);
      if(keeper){
        block(ink,0,.764,.125,.198,.033,.11);
        cyl(brass,0,.789,0,.139,.014);
        ballAt(brass,0,.823,.133,.026);
      }
      else{ballAt(hat,0,.817,0,.113);ballAt(ivory,0,.927,0,.051);}
      flush(head||body);
      if(head)head.children[0].position.y=-.6;
      let arm;
      if(salute){
        arm=group(body);arm.position.set(.106,.514,.012);
        block(coat,.061,-.075,.008,.072,.227,.072,'paint',0,0,.566);
        if(keeper)block(brass,.107,-.147,.008,.083,.026,.076,'paint',0,0,.566);
        orb(keeper?ivory:0xf9dfaa,.121,-.177,.008,.053,.057,.053);flush(arm);
      }
      waiting.push({body,x,z,yaw,legs,arm,head,role});
    }
    traveller(-.342,4.259,.79,0xc97927,0x861e21,-.087,.86);
    traveller(1.33,4.535,.859,0x356566,0xe29b49,0,1.19,'walker');
    traveller(2.997,4.324,.678,0xc65d4b,0xedd7b8,-.028,-.73,'child');
    traveller(4.761,4.527,.962,0x183e54,0xb02f2e,.055,-.35,'keeper');
    traveller(6.953,4.878,.688,0xe8a73c,0x922025,.085,1.68);
    traveller(8.843,4.824,.827,0x52445c,0xc6dde3,.072,-1.49);
    for(const [x,z,r] of [[6.83,4.07,.42],[7.214,4.51,.312],[7.599,4.763,.393],[8.013,4.512,.467],[8.409,4.65,.257]]){
      footprint(x,z,24);
      const col=pick([spruce,railRed,0xd78f32,navy]),tape=pick([brass,ivory,red]);
      block(col,x,deck+r*.45,z,r,r*.9,r);
      block(tape,x,deck+r*.45,z,r*.152,r*.923,r*1.013);
      block(tape,x,deck+r*.45,z,r*1.015,r*.923,r*.153);
      for(const side of [-1,1])orb(tape,x+.084*side,deck+r*.964,z,.095,.044,.042,'paint',0,0,.29*side);
    }
    for(const x of [4.274,6.51]){
      footprint(x,4.191,25,38);
      block(0x855634,x,.597,4.191,.32,.412,.267,'wood');
      block(0x583729,x,.764,4.191,.317,.043,.272,'wood');
      for(const u of [-.11,.11])block(brass,x+u,.596,4.191,.027,.426,.282,'metal');
    }
    footprint(8.155,3.446,58);footprint(pole+.357,postZ,23,68);
    lightPool(scene,contact,4.539,.395,4.34,11.408,2.506,false);
    flush();
    // Shape the felt itself. The harbour, both rail beds and the platform stay
    // level. The same triangles locate the roots, the drifts and the rocks.
    const cols=182,rows=106;
    const terrain=new T.PlaneGeometry(tableWidth,tableDepth,cols,rows).rotateX(-PI/2);
    const points=terrain.attributes.position;
    const ridges=[
      [-14.45,2.38,2.62,1.44,1.43,-.23],[-15.98,1.18,1.51,1.34,.81,-.82],
      [-21.72,7.88,3.98,2.06,1.34,.32],[-22.95,5.21,2.03,2.69,.84,-.29],
      [-24.34,2.17,1.94,3.12,.93,.352],[-24.37,-3.56,1.82,4.31,1.19,-.31],
      [-23.14,-8.29,2.79,1.84,.77,.21],[24.273,-2.61,1.849,4.816,1.006,.186],
      [20.68,10.06,4.11,2.27,1.46,-.49],[22.87,6.83,1.81,2.36,.74,-.21],
      [-8.65,-11.6,6.41,2.42,.79,.07],[9.83,-11.31,7.45,2.45,1.07,-.12],
      [-19.45,-8.56,3.47,2.11,.8,.41],[20.73,-9.6,3.82,2.37,1.23,.51],
      [-13.63,12.14,4.34,1.76,1.304,.24],[-4.67,13.07,3.27,1.27,.66,.16],
      [10.26,12.87,4.47,1.57,.78,-.19],[16.73,11.44,2.52,1.75,1.473,.23]
    ].map(([x,z,a,b,h,t])=>({x,z,a,b,h,c:cos(t),s:sin(t)}));
    const turf=new Float32Array(points.count*3),winter=new Float32Array(turf.length);
    const settle=new Float32Array(points.count);
    const surface=new T.BufferAttribute(turf.slice(),3);
    terrain.setAttribute('color',surface);
    const moss=color(0x43583a),straw=color(0x9e9a5c),clay=color(0x785437);
    const shadeSnow=color(0x8e9eb6),brightSnow=color(0xeff3f6);
    for(let i=0;i<points.count;i++){
      const x=points.getX(i),z=points.getZ(i);
      const verge=hypot(Math.max(0,Math.abs(x)-east),z)-outer;
      const bank=verge>0?smooth(clamp((verge-1.42)*1.61,0,1)):
        x< -11.42&&z>.25?smooth(clamp(4.97-hypot(x+11.57,z),0,1)):0;
      const edge=clamp(Math.min(tableWidth*.5-Math.abs(x),tableDepth*.5-Math.abs(z))*.79,0,1);
      const grain=sin(x*2.39+cos(z*2.31))*cos(z*1.41+x*.47);
      const stain=sin(x*1.03+cos(z*1.31))+cos(z*2.13-x*.41)+.69*grain+.39*sin(x*11+z*13);
      let h=0;
      if(bank){
        for(const ridge of ridges){
          const dx=x-ridge.x,dz=z-ridge.z,u=(dx*ridge.c+dz*ridge.s)/ridge.a;
          const v=(dz*ridge.c-dx*ridge.s)/ridge.b+.16*sin(4*u);
          h+=ridge.h*Math.max(0,1-u*u-v*v)**1.53*(1-.42*u+.09*grain);
        }
        h=bank*edge*(h+Math.max(0,.067+.057*stain));
        if(x> -14&&x<15&&z>8)h*=smooth(clamp(z-10.6,0,1));
      }
      points.setY(i,h);
      settle[i]=clamp(.24-.089*stain-.18*h+.04*sin(z*.671+x),0,.46);
      const blot=clamp(.405+.154*stain+.199*h+.071*cos(z*.62),0,1);
      tone.lerpColors(moss,straw,blot).lerp(clay,clamp(.19*(stain-1.1),0,.46));
      // Three swathes of indirect light enter through the windows. The
      // workshop roof, door and clock leave darker channels between them.
      const pane=x-.477*z;
      const light=Math.max(smooth(clamp(1.22-Math.abs(pane+6.6)*.131,0,1)),
        .84*smooth(clamp(1.09-Math.abs(pane-12.47)*.143,0,1)),
        .93*smooth(clamp(1.3-Math.abs(x+22.6+.44*z)*.163,0,1)));
      tone.multiplyScalar(.702+.486*light).toArray(turf,i*3);
      tone.lerpColors(shadeSnow,brightSnow,clamp(.47+.057*stain+.16*h,0,1));
      tone.multiplyScalar(.631+.381*light);
      tone.r*=.893+.124*light;tone.g*=.967+.034*light;
      tone.toArray(winter,i*3);
    }
    function groundAt(x,z){
      const u=clamp((x/tableWidth+.5)*cols,0,cols-.001),v=clamp((z/tableDepth+.5)*rows,0,rows-.001);
      const a=Math.floor(u),b=Math.floor(v),i=b*(cols+1)+a,f=u-a,g=v-b;
      return points.getY(i+1)*Math.min(f,1-g)+points.getY(i+cols+1)*Math.min(g,1-f)+
        (f+g<=1?points.getY(i)*(1-f-g):points.getY(i+cols+2)*(f+g-1));
    }
    // A soft ridge and rolled edges on wind-packed snow. Share a small
    // indexed surface across branches instead of layering flat snow cards.
    const capSpray=new T.BufferGeometry(),capFaces=[];
    capSpray.setAttribute('position',new T.Float32BufferAttribute([
       0,0,0, .267,-.326,-1, .283,.619,-.796, .347,1,-.068, .39,.73,.697, .373,-.354,1.04,
       .678,-.47,-.716, .699,.591,-.527, .704,.894,.069, .77,.479,.467, .75,-.382,.744, 1,-.55,.069
    ],3));
    for(let i=1;i<=4;i++)capFaces.push(0,i+1,i,i,i+1,i+5,i+5,i+1,i+6,i+5,i+6,11);
    capSpray.setIndex(capFaces);capSpray.computeVertexNormals();
    function fir(x,z,h,y=0,festive=false,type=0){
      const fine=!festive&&h>1.47&&(x< -12.1||z>10||z< -8.7&&x<8.5||x>11&&z>2.7&&z<4.8);
      const base=h*(festive?.206:type===1?.262:type===2?(fine?.219:.176):.197);
      const levels=festive?10:(type===1?5:7)+(h>3.1?1:0);
      if(!festive)shade(x,z,base*1.89,base*1.63,0,.664);
      cyl(0x503225,x,y+h*.32,z,h*.029,h*.635,'wood');
      const tilt=random()*tau;
      for(let j=0;j<levels;j++){
        const f=j/levels,r=base*(1-f*.832)*(festive?1:1+.156*sin(j*4+tilt));
        const b=y+h*((type===2?.183:.168)+f*.791),count=festive?15:fine?(type===1?9:7):9;
        const top=[x,b+h*(.186-.061*f),z];
        for(let i=0;i<count;i++){
          const a=tilt+(i+j*.46)*tau/count,radius=r*range(.726,1.104),end=b-.047*h*random();
          const l=pick(type===1?[0x274946,0x365957,0x31584e]:[0x183731,0x1c493d,0x2d5641]);
          const rcol=pick(type===1?[0x42645c,0x3e6353,0x275248]:[0x2b593c,0x315644,0x1b463b]);
          if(fine){
            const wind=.5-.5*cos(a-.374);
            const lean=a+range(-.157,.159),dx=cos(lean),dz=sin(lean);
            const drift=h*.024*f*sin(tilt),height=b+h*range(-.032,.041);
            const fall=h*(.166-.072*f)*range(.766,1.213);
            const point=(u,w,t)=>[x+drift+radius*(u*dx-w*dz),height+t*fall,z+radius*(u*dz+w*dx)];
            const base=point(-.035,0,1.043),spine=point(.492,.009,.61);
            const tip=point(1.047,.042,.026),knot=point(.702,.019,.286);
            for(const sign of [-1,1]){
              const edge=point(.507,sign*range(.278,.436),range(.043,.301));
              const col=sign>0?rcol:l;
              face(col,base,edge,spine);face(col,spine,edge,tip);
              const tiplet=point(range(.835,1.08),sign*range(.235,.399),range(-.361,-.11));
              face(col,spine,tiplet,tip);
              face(col,edge,spine,point(.814,sign*.455,-.152));
              if(h>2.3)face(col,knot,point(1.027,sign*.166,-.163),point(.896,sign*.082,.096));
            }
            if(random()<.474+.359*wind+.114*f){
              const thickness=fall*range(.161,.316),width=radius*range(.247,.392);
              const span=radius*range(.762,1.013),drop=fall*range(.684,.886);
              const hue=pick([0xdde8f3,0xeaf0f4,0xc0d3de,0xd1dde5]);
              shape(capSpray,hue,x+drift,height+fall*1.09,z,hypot(span,drop),thickness,width,
                'branch',range(-.251,.248),-lean,-Math.atan2(drop,span));
            }
            continue;
          }
          const point=(angle,d,height)=>[x+cos(angle)*d,height,z+sin(angle)*d];
          const left=point(a-.36,radius*.73,end+.025*h),right=point(a+.36,radius*.73,end+.018*h),tip=point(a,radius,end);
          face(l,top,left,tip);face(rcol,top,tip,right);
          if(festive){
            for(const side of [-1,1]){
              const start=point(a,.248*radius,end+h*.098);
              face(side<0?0x244431:0x315946,start,
                point(a+side*.251,radius*.852,end-.018*h),point(a+side*.106,radius*.991,end+.016*h));
            }
          }else{
            // Wind leaves the tips on the sheltered side dark. Interrupt the
            // snow instead of placing a continuous white cone on every bough.
            const sunward=.5-.5*cos(a-.54),load=.675+.19*sunward+range(-.16,.116);
            if(random()<.365-.208*sunward-.096*f)continue;
            const cap=[x,top[1]+h*.012,z],nose=point(a,radius*load,end+h*(.014+.168*(1-load)));
            const tint=pick([0xdce6ef,0xf5f9fb,0xd7e2ea,0xc5d5e0]);
            face(tint,cap,point(a-.36,radius*.622,end+.052*h),nose,'branch');
            face(tint,cap,nose,point(a+.36,radius*.63,end+.049*h),'branch');
            if(h>1.8){
              const u=point(a,radius*.38,end+.109*h),side=i%2?1:-1;
              face(l,u,point(a+side*.21,radius*.898,end-.009*h),tip);
              if(load>.75)face(0xdbe6ee,u,point(a+side*.22,radius*.841,end+.008*h),nose,'branch');
            }
          }
        }
      }
      if(fine){
        const spire=[x+h*.017*sin(tilt),y+h,z];
        for(let j=0;j<5;j++){
          const a=j*tau/5+tilt;
          face(j%2?0xd4e5f1:0xf2f9fd,spire,[x+base*.117*cos(a),y+h*.906,z+base*.117*sin(a)],
            [x+base*.191*cos(a+1.23),y+h*(.862+.022*sin(j*4)),z+base*.189*sin(a+1.23)],'branch');
        }
      }else shape(cone,festive?0x286042:0xf9fafc,x,y+h*.927,z,base*.18,h*.164,base*.18,festive?'paint':'branch');
      if(!festive)return;
      let previous;
      for(let i=0;i<=152;i++){
        const f=i/152,a=f*tau*6.86,b=y+h*(.175+.736*f+.012*sin(i*.578)),r=base*(1.015-f*.841);
        const point=[x+cos(a)*r,b,z+sin(a)*r];
        if(previous)rod(0x886231,previous,point,.011);
        if(i%2)lamp(...point,.036,i%7?0xffebad:0xff9f70);
        else{
          const r=.056+.014*cos(i*2.16);
          chip(i%4?red:brass,...point,r,r*1.224,r,'metal');
        }
        previous=point;
      }
      for(let i=0;i<10;i++){
        const arm=j=>{
          const a=PI*.5+j*PI/5,r=j%2?.129:.293;
          return [x+cos(a)*r,y+h+.143+sin(a)*r,z];
        };
        face(0xffeb98,[x,y+h+.143,z],arm(i),arm(i+1),'bulb');
      }
    }
    const festiveTree=group();
    fir(8.155,3.446,4.06,deck,true);flush(festiveTree);
    // Islands of growth leave the timber edge and both headlights exposed.
    seed=2645858492;
    const trees=[
      [-7.128,3.147,2.913,2],[-7.938,3.674,1.43,1],[-6.377,2.336,1.975,1],
      [-5.851,1.043,1.658,2],[-.377,-4.24,1.581,2],[2.591,-3.458,2.973,2],
      [11.77,-2.618,2.844,1],[9.219,-4.692,2.141,2],
      [-6.19,13.55,2.117,2],[-5.19,13.23,1.263,1],
      [-1.766,13.869,3.187,2],[-.186,13.467,2.336,1],
      [1.035,13.885,2.233,2],[2.378,14.028,2.556,2],[2.999,13.029,1.86,1],
      [4.354,13.916,1.506,2],[5.139,13.491,1.332,1],
      [-13.8,4.54,2.81,2],[-12.277,3.135,2.29,1],[-12.312,4.933,1.51,1],
      [-15.35,2.653,3.476,2],[-15.157,3.65,2.07,1],[-15.995,-.984,3.18,2],
      [-16.49,.551,1.94,1],[-14.64,-4.22,1.973,1],[-15.46,-3.231,2.293,2],
      [-2.661,-4.481,2.891,2],[3.3,-4.364,2.12,1],[13.521,2.59,2.056,2],
      [12.467,4.118,2.174,1],[15.539,4.068,1.463,1],
      [-22.956,-2.797,2.769,1],[-24.689,-4.748,2.184,2],[-24.956,-.324,2.218,1],
      [-23.891,2.697,3.485,2],[-24.917,3.568,2.447,1],[-23.466,4.356,1.946,1],
      [-24.314,5.849,4.479,2],[-20.035,-9.376,2.416,1],
      [-5.87,-11.63,3.137,2],[-4.41,-12.57,2.927,1],[-5.66,-13.379,1.97,1],
      [-16.03,11.74,2.04,1],[-14.99,12.26,1.22,2],[-16.82,11.06,1.26,1],
      [16.59,12.06,1.17,1],[17.31,11.91,1.66,2]];
    const birches=[[-14.21,2.68,2.56],[-18.31,9.37,2.281],[-23.69,1.49,1.872],
      [-22.893,-5.47,2.274],[-10.42,-11.912,2.303],[3.73,-11.29,2.07],
      [19.42,-10.65,2.87],[22.42,6.27,2.16],[17.74,10.12,2.51]];
    for(const [x,z,h,count] of [[-21.42,8.72,3.344,5],[-23.54,4.7,2.33,3],[-23.75,-1.59,3.82,4],
      [-20.94,-8.52,3.37,5],[-15.81,-10.78,2.76,3],[-9.26,-12.22,3.01,4],
      [-.04,-11.26,2.68,3],[6.76,-12.1,3.44,5],[13.26,-10.43,2.53,3],
      [20.63,-9.61,3.71,5],[23.58,-4.51,2.41,3],[23.96,2.36,3.72,5],
      [21.72,9.63,3.68,5],[19.28,11.31,2.63,3]]){
      for(let j=0;j<count;j++){
        const angle=j*2.4+x*.6,radius=j?range(.88,1.93):0;
        const u=x+cos(angle)*radius,v=z+sin(angle)*radius;
        const margin=hypot(Math.max(0,Math.abs(u)-east),v)-outer;
        if(margin<1.38||Math.abs(u)>25.27)continue;
        trees.push([u,v,margin<2.1?range(1.03,1.73):j?h*range(.44,.81):h,j%3===0?2:j%3]);
      }
    }
    // Shape the snow directly around the trunks so its edge inherits both
    // the colour and the contact shadow of the slope. Leave the ballast flat.
    for(const [x,z,h] of trees){
      const edge=hypot(Math.max(0,Math.abs(x)-east),z)-outer;
      if(edge<1.6)continue;
      const r=Math.min(h*.465,edge-1.11,26.01-Math.abs(x),14.9-Math.abs(z));
      const i=Math.round((x/tableWidth+.5)*cols),j=Math.round((z/tableDepth+.5)*rows);
      const n=Math.ceil(r*3.6);
      for(let b=Math.max(0,j-n);b<=Math.min(rows,j+n);b++)for(let a=Math.max(0,i-n);a<=Math.min(cols,i+n);a++){
        const k=b*(cols+1)+a,u=(points.getX(k)-x)/r,v=(points.getZ(k)-z)/r;
        const mound=Math.max(0,1-u*u-v*v*1.41);
        const rise=mound*mound*(.076*h)*(1+.37*u+.25*sin(5.42*v+x));
        points.setY(k,points.getY(k)+rise);
      }
    }
    terrain.computeVertexNormals();
    for(const [x,z,h,type] of trees){
      const y=groundAt(x,z)-.028;
      const margin=hypot(Math.max(0,Math.abs(x)-east),z)-outer;
      const clearance=x< -17.5&&z<8?1.717+.579*margin+.561*smooth(clamp((z-3)/2.8,0,1))-y:h;
      fir(x,z,Math.min(h,clearance),y,false,type);
    }
    seed=1256074398;
    for(const [x,z,h] of birches){
      const y=groundAt(x,z),lean=.095*sin(x);
      shade(x,z,.63,.54,0,.57);
      for(let i=0;i<8;i++){
        const u=i/9;
        rod(i===1||i===5?0x8f8683:0xdbd6c6,[x+u*lean,y+u*h,z],
          [x+(u+1/9)*lean,y+(u+1/9)*h,z],.081-.039*u);
        block(0x63554a,x+u*lean,y+u*h+.06,z+.029,.062,.025,.014);
      }
      for(let i=0;i<8;i++){
        const a=i*2.398+x,r=(.24+.068*sin(i))*h;
        const stem=[x+.58*lean,y+h*(.362+i*.061),z];
        const fork=[x+cos(a)*r*.58,stem[1]+h*.094,z+sin(a)*r*.58];
        rod(0x97857a,stem,fork,.038);
        for(const side of [-1,1]){
          const tip=[x+cos(a+side*.33)*r,fork[1]+h*range(.08,.174),z+sin(a+side*.33)*r];
          rod(0x61514d,fork,tip,.023);
          rod(0x554843,tip,[tip[0]+cos(a)*.06,tip[1]+h*.08,tip[2]],.012);
        }
      }
    }
    // A few exposed screes break the outline of each bank.
    for(const [x,z] of [[-22.66,9.86],[-19.47,8.09],[-14.01,3.57],[20.1,10.6],[22.76,8.34],
      [22.69,-8.53],[-10.54,-11.47],[-23.32,-3.75],[17.66,11.83]]){
      for(let j=0;j<7;j++){
        const u=x+range(-1.07,1.07),v=z+range(-.56,.56),r=range(.237,.716),y=groundAt(u,v);
        chip(pick([0x76665b,0x978670,0x82766c]),u,y,v,r,.73*r,.83*r,'stone',.08,j,.26);
        chip(0xfafaff,u,y+.376*r,v,r*.931,.463*r,.78*r,'drift',.08,j,.26);
        shade(u,v,r*1.62,r*1.48,0,.64);
      }
    }
    flush();
    const crowns=[];
    for(const [x,z,h] of birches){
      const crown=group();crown.position.set(x,groundAt(x,z)+.813*h,z);
      for(let j=0;j<9;j++){
        const a=j*2.399,r=.17*h;
        chip(pick([0x7d8c3a,0x9fa441,0x627a3c]),cos(a)*r,.47*r*sin(4*a),sin(a)*r,r*.83,r*1.34,r);
      }
      flush(crown);crowns.push(crown);
    }
    seed=387219498; // Keep wind, rock and rolling stock placement independent.
    // Wind packs a short crest against the verge and feathers the lee into
    // the soil. Reuse one gridded patch in the existing seasonal batch.
    const bank=new T.PlaneGeometry(2,2,8,4).rotateX(-PI/2),crest=bank.attributes.position;
    const deposits=[[-22.39,8.12],[-18.83,9.11],[-20.87,5.45],[-19.43,7.26],[-16.11,9.5],
      [-23.88,-1.37],[-24.31,2.687],[-22.987,-3.03],[-21.74,-8.646],[-14.19,9.78],[-6.76,10.58],[-2.84,10.47],[1.13,10.14],[13.02,10.32],
      [15.59,9.34],[18.54,11.33],[20.39,9.11],[22.3,6.99],[-8.23,-10.9],[-2.6,-10.5]];
    const apron=new Float32Array(crest.count);
    for(let i=0;i<161+deposits.length;i++){
      const cluster=i>=161,[x,z]=cluster?deposits[i-161]:[0,0],m=range(-51,51);
      const radius=cluster?hypot(Math.max(0,Math.abs(x)-east),z):range(9.68,12.148);
      const p=cluster?{x,z,a:Math.atan2(x-clamp(x,-east,east),z)}:rail(m,radius);
      const r=cluster?range(.44,.81):range(.161,.782);
      const h=(cluster?(Math.abs(x)<16?range(.286,.421):range(.436,.69)):range(.121,.34))*r,phase=random()*tau;
      const along=r*(1.83+.73*sin(phase)),across=r*(.73+.25*cos(i)),wind=cos(p.a)<0?-1:1;
      for(let j=0;j<crest.count;j++){
        const u=(j%9-4)*.25,v=(Math.floor(j/9)-2)*.5;
        const bend=.28*sin(3*u+phase)+.132*sin(7*u+i);
        const ridge=(1-u*u)*(1-v*v)*(1-.69*u*wind)*(1+.29*sin(8*u+i+v)+.15*cos(6*v+phase));
        const width=(1-.31*u*wind)*(1-.68*u*u);
        const a=u*along,b=Math.max(9.16-radius,(v*width+bend)*across);
        apron[j]=groundAt(p.x+a*cos(p.a)+b*sin(p.a),p.z-a*sin(p.a)+b*cos(p.a));
        crest.setXYZ(j,a,apron[j]+h*ridge-.024,b);
      }
      bank.computeVertexNormals();
      shade(p.x+h,p.z-h*.81,along,across*1.42,p.a,.19);
      shape(bank,i%4?0xf6f7fa:0xdce6ec,p.x,0,p.z,1,1,1,'drift',0,p.a);
      // The shallow apron catches less sky than the crest.
      const shades=batch('drift').color;
      for(let j=0,k=shades.length-crest.count*3;j<crest.count;j++,k+=3){
        const light=.61+.406*clamp((crest.getY(j)-apron[j])/h,0,1);
        shades[k]*=light;shades[k+1]*=light;shades[k+2]*=light;
      }
      if(i%3)for(let j=0;j<3;j++){
        const g=groundAt(p.x-r,p.z);
        rod(0x756453,[p.x-r,g,p.z],[p.x-r+range(-.12,.226),g+range(.132,.319),p.z+range(-.117,.067)],.014);
      }
    }
    for(const [x,z,start,count] of [[-13.896,9.713,.033,9],[-6.641,10.48,-.016,6],[1.217,10.034,.073,7],[12.68,10.179,-.22,5]]){
      for(let j=0;j<count;j++){
        const q=x+j*.698,t=z+start*j;
        block(0x815338,q,.238,t,.071,.491,.072,'wood');
        orb(ivory,q,.482,t,.063,.054,.062,'snow');
        if(j)for(const y of [.164,.346])rod(0x784c35,[q,y,t],[q-.698,y,t-start],.039,'wood');
      }
    }
    // Break the eastern bluff into rock faces and overhanging snowy ledges.
    // Leave the full inner track bed free through the bend.
    function crag(x,z,h,rx,rz,angle){
      const count=h>3?32:8,peak=[x,h,z],sides=[];
      const tints=[0x554f53,0x766f6d,0x665d62,0x97a6bc,0xc0cfe2,0xdfebf5,0xf2f2fa,0xe4e9f4];
      for(let j=0;j<count;j++){
        const a=angle+j*tau/count,k=.89+.12*sin(2.42*j+angle);
        const dx=rx*k*cos(a),dz=rz*k*sin(a);
        const point=(r,y)=>{
          const u=x-east+r*dx,v=z+r*dz,t=Math.min(1,5.3/hypot(u,v));
          return [east+u*t,y,Math.abs(u*t-1)<1.17?Math.min(v*t,3.52):v*t];
        };
        // A continuous overhang joins the rock rim and the white shoulder.
        const lip=.604+.098*sin(3*a+angle)+.069*cos(5*a)+.019*sin(2.42*j);
        const width=.568+.147*cos(a*3+angle),level=h*lip,cap=Math.min(.181,h*.092);
        sides.push([
          point(1.16,-.09),point(.91+.139*sin(a*4),h*.326),
          point(width+.074,level-cap*.796),point(width+.136,level-cap*.528),
          point(width+.168,level-cap*.352),point(width+.164,level+cap*.257),
          point(width+.099,level+cap*.692),
          point(width*.899,h*(.867+.042*cos(a*2)-.023*cos(4*a))),
          point(.242+.069*cos(a*2),h*(.984+.025*cos(2*a+angle)))
        ]);
      }
      for(let j=0;j<count;j++){
        const a=sides[j],b=sides[(j+1)%count];
        for(let i=0;i<tints.length;i++){
          const id=i<3?'stone':'drift';
          face(tints[i],a[i],a[i+1],b[i],id);
          face(tints[i],b[i],a[i+1],b[i+1],id);
        }
        face(0xdce6f1,peak,b[8],a[8],'drift');
      }
      shade(x,z,rx*1.52,rz*1.3,0,.72);
    }
    seed=987741315;
    for(let i=0;i<25;i++){
      const a=i/25*tau,x=15.21+cos(a)*range(1.49,2.52),z=sin(a)*range(1.66,3.54),h=range(.4,2.56);
      crag(x,z,h,range(.87,1.41),1.16,random()*tau);
      if(i%2===0)fir(x,z,range(1.651,3.27),h-.066);
    }
    for(const [x,z,h,rx,rz] of [[14.436,-.937,5.371,2.398,2.782],[16.756,.47,4.134,1.812,1.527],
      [15.43,1.346,4.011,1.314,1.366],[16.54,2.141,2.862,.787,1.244]]){
      crag(x,z,h,rx,rz,random()*tau);
      if(h>5)fir(x-.489,z-.024,1.279,h-.162);
      else if(h<4.08)fir(x+.153,z+.197,h<3?2.176:1.699,h-.147);
    }
    // Parcel store tucked into the hillside. A short loading apron ends
    // before the curve, clear of the freight cars and the ballast.
    crag(14.04,2.662,2.153,1.262,1.293,.51);
    block(0x73645c,14,.094,3.945,2.176,.181,1.751,'stone');
    block(0x735145,14,.899,3.789,2.036,1.526,1.283,'wood');
    face(0x875539,[12.976,1.598,4.434],[15.024,1.598,4.434],[14,2.166,4.434]);
    for(const side of [-1,1]){
      const x=14+side*.382;
      block(beam,14+side*.918,.91,4.457,.19,1.499,.176,'wood');
      block(0x401e17,x,.799,4.448,.762,1.248,.053,'wood');
      for(let j=0;j<5;j++)
        block(j%2?0xa0392e:0x9b2d26,x+(j-2)*.14,.783,4.496,.136,1.16,.057,'wood');
      for(const y of [.274,1.289])block(0xcc9b65,x,y,4.541,.725,.076,.084,'wood');
      rod(0xe0b278,[x+side*.317,.305,4.55],[x-side*.317,1.254,4.55],.066,'wood');
      for(const y of [.369,1.164])block(ink,x+side*.31,y,4.591,.228,.041,.046,'metal');
      block(brass,14+side*.063,.774,4.578,.037,.164,.043,'metal');
      block(0xffcb76,14+side*.581,1.505,4.496,.313,.165,.045,'glass');
      block(beam,14+side*.581,1.505,4.535,.023,.169,.043,'wood');
      block(0x455753,14+side*.577,1.928,3.797,1.342,.112,1.843,'metal',0,0,-.483*side);
      block(0xfbfbfc,14+side*.588,2.017,3.797,1.328,.109,1.827,'snow',0,0,-.483*side);
      rod(beam,[14,2.183,4.728],[14+side*1.173,1.586,4.728],.086,'wood');
      block(oak,14+side*.916,.446,4.68,.167,.526,.154,'wood');
      block(ivory,14+side*.916,.721,4.68,.161,.047,.142,'snow');
    }
    block(beam,14,1.418,4.521,1.943,.078,.073,'wood');
    block(ink,14,1.906,4.58,.116,.11,.342,'metal');
    lamp(14,1.812,4.672,.067);
    sign(scene,'邮  仓',14,1.572,4.569,.839,.333,'#153e3d','#ffe0a2');
    for(let i=0;i<5;i++)
      block(i%2?oak:0x894732,14,.163-.029*i,4.752+i*.122,.987,.063,.118,'wood');
    for(const [x,z,r] of [[13.185,4.956,.368],[13.491,4.917,.271],[14.738,4.881,.26]]){
      block(0xa37042,x,r*.5,z,r,r,r,'wood');
      for(const side of [-1,1])block(0x5c4026,x+r*side*.339,r*.5,z,.031,r+.009,r+.008);
      block(ivory,x,r*.596,z+r*.505,.102,.069,.011);
    }
    shade(14,4.125,1.375,1.445,0,.936);
    flush();
    // Tide pool, breakwater, moored packet boats and a working light.
    seed=3786263567;
    const basin=new T.CylinderGeometry(1,1,.08,52);
    shape(basin,0xffffff,-9.288,.012,-2.14,6.586,1,3.132,'water');
    for(let i=0;i<126;i++){
      const a=i*tau/126,r=range(.122,.382);
      const x=-9.288+6.574*cos(a),z=-2.14+3.124*sin(a);
      chip(0x807068,x,0,z,r,.61*r,r,'stone');
      chip(0xf2f2f6,x,.386*r,z,r*.949,r*.467,r*.901,'drift');
    }
    for(let i=0;i<42;i++){
      const a=random()*tau,f=random()*.932;
      block(0x75b4b5,-9.288+6.515*cos(a)*f,.056,-2.14+3.084*sin(a)*f,range(.07,.457),.004,.012);
    }
    for(const [x,z,col] of [[-11.26,-3.589,red],[-5.744,-1.971,0x31818e],[-11.853,-1.751,oak]]){
      orb(col,x,.163,z,.58,.178,.248);block(0xecdfbd,x,.33,z,.48,.235,.293);
      block(0xd59756,x,.372,z,.526,.104,.299,'glass');block(col,x,.495,z,.551,.061,.356);
      cyl(beam,x-.388,.522,z,.016,.716,'wood');
      for(const side of [-1,1]){
        rod(0xf1dfc1,[x-.389,.864,z],[x+.267*side,.316,z],.01);
        block(0x65412f,x+.174*side,.371,z,.032,.144,.315,'wood');
      }
      face(0xd34832,[x-.394,.864,z],[x-.394,.741,z],[x-.644,.785,z-.081]);
    }
    for(let i=0;i<23;i++)block(oak,-7.421,.176,1.017-i*.117,1.156,.136,.112,'wood');
    for(const x of [-7.985,-6.866])for(const z of [-1.527,-.26,1.04])cyl(beam,x,.194,z,.073,.434,'wood');
    for(let i=0;i<23;i++)block(0xa46e43,-2.266-.12*i,.221,-2.415,.116,.148,.87,'wood');
    for(const x of [-2.336,-3.611,-4.867])for(const z of [-2.82,-2.02])cyl(beam,x,.281,z,.06,.577,'wood');
    const lx=-8.761,lz=-2.914;
    chip(0x766153,lx,.054,lz,1.423,.476,1.37,'stone');
    for(let i=0;i<6;i++)shape(new T.CylinderGeometry(.711-i*.051,.764-i*.051,.592,18),i%2?railRed:ivory,lx,.668+i*.583,lz,1,1,1);
    cyl(ink,lx,3.921,lz,.764,.161,'metal');
    cyl(0xe4c087,lx,4.383,lz,.399,.802,'bulb');
    for(let i=0;i<10;i++){
      const a=i*PI/5;
      cyl(ink,lx+.472*cos(a),4.377,lz+.472*sin(a),.019,.854,'metal');
    }
    shape(cone,railRed,lx,4.974,lz,.738,.597,.738);cyl(brass,lx,5.36,lz,.031,.453,'metal');
    lamp(lx,4.364,lz-.441,.108);
    flush();
    // A semaphore beside the quay remains in place when the houses rise.
    for(const [x,z,arm] of [[-3.673,4.745,1],[10.98,-4.42,-1]]){
      cyl(ink,x,.233,z,.121,.466,'metal');
      cyl(ivory,x,1.439,z,.059,2.294);
      for(let i=0;i<5;i++)cyl(railRed,x,.705+i*.408,z,.062,.176);
      block(ink,x,2.221,z,.291,.676,.181);
      for(const [y,col] of [[2.357,0x773132],[2.089,0x60eccc]])cyl(col,x,y,z+.114,.098,.069,'bulb',PI/2);
      rod(red,[x,2.32,z],[x+arm*.99,2.86,z],.151);
      rod(ivory,[x+arm*.698,2.7,z],[x+arm*.879,2.8,z],.162);
      cyl(brass,x,2.63,z,.095,.097,'metal');
    }
    flush();
    // The summer meadow fills the space between the jetty and the post office.
    seed=1258204750;
    const meadow=group();
    for(const [x,z,r] of [[-10.09,2.35,1.43],[-5.27,1.7,.84],[-1.35,1.45,1.11],
      [1.73,-1.88,1.54],[7.18,-1.49,1.77],[11.18,1.712,1.46]]){
      const lean=.4*sin(x-z);
      chip(0x6d7f44,x,0,z,r*1.38,r*.426,r*.74,'paint',0,lean,.09);
      orb(0x87924d,x+.41*r,0,z-.21*r,r*.83,r*.322,r*.51,'paint',0,lean);
      for(let i=0;i<8;i++){
        const q=2.4*i,b=r*(.152+.071*cos(i*3.65));
        chip(i%2?0x4a7536:0x739336,x+cos(q)*r*.76,.289*r,z+sin(q)*r*.51,b,b*1.24,b);
      }
    }
    for(let j=0;j<23;j++){
      const u=j/22,x=-7.43+u*6.18,z=1.12+u*2.72+.24*sin(u*tau);
      chip(j%2?0xc8aa72:0xb69a63,x,.007,z,.252,.035,.311,'paint',0,j*.83);
      if(j%3===1)for(let k=0;k<3;k++)chip([0x627b38,0x86a13e,0x526a2e][k],x+.14*k,.112,z+.64,.184,.188,.163);
    }
    // Low grass grows in pockets beyond the outer sleepers. Keep the
    // seasonal geometry in the meadow and bake its broad tones into the soil.
    const vergeSeed=seed;
    for(let i=0;i<196;i++){
      const {x,z,a}=rail(range(-66,66),range(9.69,13.43)),r=range(.41,1.57);
      shade(x,z,r*1.64,r*.81,a,range(.079,.238));
      const tuft=pick([0x385432,0x495c32,0x998e3c,0x556b30,0x879549]);
      for(let j=0;j<3+i%9;j++){
        const u=x+range(-r,r)*.82,v=z+range(-r,r)*.58,h=range(.116,.392);
        if(Math.abs(u)>tableWidth*.5-.4||Math.abs(v)>tableDepth*.5-.4||hypot(Math.max(0,Math.abs(u)-east),v)<9.24)continue;
        const y=groundAt(u,v);
        for(let k=0;k<4;k++){
          const angle=k*2.4+i,dx=cos(angle),dz=sin(angle);
          face(k===1?0xbfaf62:tuft,
            [u-dz*.072,y-.017,v+dx*.072],[u+dz*.072,y-.017,v-dx*.072],
            [u+dx*h*.75+.087,y+h*(1-k*.134),v+dz*h*.75-.039]);
        }
        if(j===0)chip(i%4?tuft:0xb59869,u,y+.006,v,.301,h*.59,.182,'paint',0,a);
      }
    }
    for(const [x,z,r] of [[-13.652,12.191,.482],[-9.481,12.875,.296],[-5.37,13.497,.317],
      [5.652,12.33,.286],[14.464,11.773,.294],[17.013,11.718,.524],[21.411,-8.781,.457]]){
      for(let j=0;j<7;j++){
        const a=j*2.39,d=j*r*.392,u=x+d*cos(a),v=z+.581*d*sin(a),h=r*range(.532,1.073);
        const y=groundAt(u,v);
        chip(pick([0x4f622a,0x687439,0x546a34]),u,y+h*.268,v,h*1.13,h*.821,h,'paint');
        chip(pick([0x8c973d,0x87a249,0xc1b855]),u-.071,y+h*.577,v-.063,h*.814,h*.678,h*.883);
      }
    }
    seed=vergeSeed;
    flush(meadow);
    const soil=phong({map:texture(ground),shininess:8,specular:0x151925});
    const earth=new T.Mesh(terrain,soil);
    let coverage=-1;
    earth.receiveShadow=true;scene.add(earth);
    // The turf is the only top face. Even a small gap above a second timber
    // lid can quantize to the same depth in the long portrait view.
    const frame=cube.clone();
    frame.setIndex(Array.from(cube.index.array).filter(i=>cube.attributes.normal.getY(i)!==1));
    shape(frame,0x622e21,0,-1.419,0,tableWidth,2.838,tableDepth,'wood');
    const workshopSeed=seed;
    for(const z of [-15.004,15.004]){
      const side=Math.sign(z);
      block(0xce8a50,0,-.071,z+side*.079,52.27,.052,.098,'wood');
      block(0x301c19,0,-2.433,z+side*.045,52.27,.073,.047,'wood');
      for(const x of [-25.37,25.37]){
        block(0xbe7f49,x,-1.413,z,.88,2.82,.198,'wood');
        block(0xe4aa67,x,-.21,z+side*.116,.924,.174,.059,'metal');
        block(0xe4aa67,x,-2.59,z+side*.116,.924,.174,.059,'metal');
      }
      for(const y of [-.172,-2.576])block(0x9b5434,0,y,z,52.263,.187,.219,'wood');
      for(const x of [-25.37,25.37]){
        block(0x472316,x,-1.42,z,.625,2.76,.242,'wood');
        for(const y of [-.47,-2.264])cyl(brass,x,y,z+Math.sign(z)*.163,.126,.112,'metal',PI/2);
      }
    }
    for(const x of [-22.3,22.3])for(const z of [-11.395,11.395]){
      block(0x703322,x,-6.894,z,1.56,8.687,1.579,'wood');
      rod(0x643122,[x,-7.533,z],[x*.75,-2.69,z],.579,'wood');
      for(const side of [-1,1]){
        block(side<0?0xc27a49:0x552c1d,x+.709*side,-6.894,z+.792,.077,8.676,.023,'wood');
        block(0x482623,x+.332*side,-3.222,z+.794,.506,.883,.123,'wood');
        for(const y of [-3.016,-3.481])cyl(0xa87843,x+.332*side,y,z+.874,.089,.125,'metal',PI/2);
      }
      block(ink,x,-11.218,z,1.63,.512,1.65,'metal');
      for(const side of [-1,1]){
        cyl(coal,x+side*.46,-11.585,z,.397,.328,'paint',0,PI/2);
        cyl(brass,x+side*.46,-11.585,z,.156,.354,'metal',0,PI/2);
      }
    }
    for(const x of [-26.104,26.104]){
      block(0xb76c3d,x,-.164,0,.146,.196,30.117,'wood');
      block(0xd79555,x,-.068,0,.121,.046,30.117,'metal');
      block(0x713924,x,-2.591,0,.164,.191,30.117,'wood');
    }
    seed=workshopSeed;
    // Swing-arm desk lamp, sorting shelf, envelopes and a sealing stamp.
    block(0x784025,-16.82,-1.233,16.35,8.588,.234,3.291,'wood');
    for(const x of [-20.25,-13.4])rod(beam,[x,-2.62,14.971],[x,-1.343,17.598],.166,'wood');
    cyl(spruce,-20.061,-.956,16.45,.722,.282,'metal');
    for(const [a,b] of [[[-20.061,-.927,16.45],[-20.427,1.735,16.45]],
      [[-20.427,1.735,16.45],[-18.353,2.369,16.45]]]){
      for(const z of [-.176,.176])rod(brass,[a[0],a[1],a[2]+z],[b[0],b[1],b[2]+z],.101,'metal');
      orb(spruce,...b,.207,.207,.288,'metal');
    }
    shape(new T.CylinderGeometry(.339,.872,.831,18,1,true),spruce,-18.231,1.921,16.446,1,1,1,'metal',0,0,.209);
    orb(0xffefb7,-18.111,1.497,16.46,.394,.364,.396,'bulb');
    for(let i=0;i<4;i++)block(i===3?ivory:0xddc69c,-17.505,-1.068+i*.063,16.407,2.74,.058,1.615,'paint',0,i*.065);
    for(const side of [-1,1])rod(0x9a6f42,[-17.42,-.836,16.454],[-17.505+side*1.336,-.836,15.684-.241*side],.047);
    cyl(red,-17.451,-.784,16.381,.235,.085);
    cyl(brass,-14.964,-.972,16.168,.435,.249,'metal');
    cyl(railRed,-14.964,-.615,16.168,.179,.618);
    orb(railRed,-14.964,-.243,16.168,.326,.248,.322);
    const shelfLight=lightPool(scene,glow,-17.827,-.812,16.356,5.984,3.153);
    shelfLight.color.set(0xffca7c);
    sign(scene,'雾  杉  邮  轨',-6.16,-1.431,15.085,8.094,1.72,'#b68645','#351d1b');
    for(const x of [1.266,8.473]){
      block(0x203631,x,-1.415,15.089,6.497,1.723,.164);
      for(const side of [-1,1])for(const v of [-1,1])cyl(brass,x+side*2.948,-1.418+v*.597,15.246,.059,.174,'metal',PI/2);
      for(let j=0;j<4;j++){
        const xx=x-2.23+j*1.452;
        cyl(brass,xx,-1.431,15.318,.347,.372,'metal',PI/2);
        cyl(ink,xx,-1.431,15.561,.289,.206,'metal',PI/2);
        block(ivory,xx+.083,-1.349,15.681,.052,.252,.023,'paint',0,0,-.496);
      }
    }
    for(let i=0;i<3;i++){
      const wire=new T.CatmullRomCurve3([
        vec(14+i,-1.4,15.145),vec(14+i,-1.769,15.539),
        vec(13.45+i,-5.24-i*.463,13.78),vec(10+i,-6.49-i*.67,9),vec(6,-2.45,7.63)
      ]);
      cyl(brass,14+i,-1.397,15.159,.228,.273,'metal',PI/2);
      shape(new T.TubeGeometry(wire,18,.068,6),[railRed,ink,coal][i],0,0,0,1,1,1);
    }
    flush();
    // Stagger the board joints. The subtle bevel gives each board its own
    // reflection when the workshop is seen from the overhead camera.
    const floorSeed=seed;
    for(let i=0;i<6;i++)block(0x452f22,-50+i*20,-12.219,13,20.01,.38,134,'wood');
    for(let i=-14;i<=14;i++)for(let j=-3;j<=5;j++){
      const z=16.171*j+(i%2?.54:-.787)*4.28+3.625*sin(i*1.516);
      block(pick([0x826957,0x806854,0x846d58,0x786355]),i*3.667,-12.149,z,
        3.642,.333,16.137,'wood');
    }
    // The railway shadow map stops at the bench. Keep the floor out of it
    // and use the broad contact shadows and window penumbra below.
    const workshopFloor=group();flush(workshopFloor);
    mats.floor=mats.wood.clone();
    for(const board of workshopFloor.children){
      board.material=mats.floor;board.castShadow=board.receiveShadow=false;
    }
    seed=floorSeed;
    const studio=group();studio.position.z=-5.8;
    block(0x9e8d77,0,-6.27,-27.261,102,11.46,.429,'stone');
    block(0x9e8d77,0,16.9,-27.261,102,7,.429,'stone');
    for(const side of [-1,1]){
      block(0x9e8d77,side*39,6.46,-27.261,24,14.61,.429,'stone');
      block(0x9e8d77,side*10,6.46,-27.261,5.95,14.61,.429,'stone');
    }
    const film=new T.MeshBasicMaterial({map:mats.window.map,transparent:true,opacity:.279,depthWrite:false});
    const sheet=new T.PlaneGeometry(14.573,14.682);
    for(const side of [-1,1]){
      block(0x8c8170,side*48,4.1,0,.731,32.4,66,'wood');
      block(0x8c8170,side*48,4.1,57,.731,32.4,48,'wood');
      for(let i=0;i<7;i++)block(beam,side*47.588,1.65,-26+i*7,.659,28,.54,'wood');
    }
    for(const x of [-20,0,20]){
      const pane=new T.Mesh(sheet,film);
      pane.position.set(x,6.476,-26.128);studio.add(pane);
      for(let i=-1;i<=1;i++){
        block(0x795b43,x+i*3.614,6.46,-25.846,.166,14.964,.187,'wood');
        block(0x795b43,x,6.46+i*3.597,-25.846,14.96,.194,.217,'wood');
        block(0xcab08c,x,6.565+i*3.597,-25.718,14.96,.043,.039);
      }
      block(0xb29362,x,13.298,-25.643,15.23,1.827,.383,'wood');
      for(let j=0;j<4;j++)block(0x705038,x,12.41+j*.443,-25.442,15.24,.037,.023,'wood');
      for(const i of [-1,1]){
        block(0x643b28,x+7.385*i,6.477,-25.731,.472,15.383,.812,'wood');
        block(0xe2bc8e,x+7.137*i,6.477,-25.599,.083,15.123,.192,'wood');
        block(0xa98056,x+7.385*i,6.477,-25.286,.328,14.84,.086,'wood');
      }
      cyl(brass,x,6.431,-25.627,.131,.443,'metal',PI/2);
      block(brass,x+.262,6.431,-25.406,.57,.113,.113,'metal');
      block(0x794229,x,-.78,-25.603,15.52,.567,1.323,'wood');
    }
    for(let j=0;j<5;j++){
      const y=-5.812+4.563*j;
      block(0x643721,36.5,y,-17.5,6.15,.282,14.482,'wood');
      for(let i=0;i<4;i++){
        const z=-22.878+3.546*i,h=range(1.412,3.988);
        const tint=pick([0xb8814e,0x966d42,0x485857,0x835437]);
        if(j===3&&i>=2){
          for(let k=0;k<4;k++){
            const h=2.49+.49*sin(k+3*i),q=z-1.11+k*.68;
            block([0x51412e,0x36544c,0x873727,0x927c51][(k+i)%4],35.38,y+h*.5+.166,q,3.08,h,.61,'wood');
            block(ivory,33.821,y+h*.58,q,.066,.712,.397);
          }
          continue;
        }
        block(tint,36.5,y+h*.5+.159,z,5.51,h,3.147,'wood');
        block(0xd7b788,36.5,y+h+.178,z,5.61,.111,3.194,'wood');
        block(0x7d563b,33.732,y+h*.58,z-.985,.079,h-.237,.171,'wood');
        block(ivory,33.73,y+h*.56+.194,z,.062,.664,1.591);
      }
    }
    for(const z of [-24.33,-17.426,-10.52])for(const x of [33.5,39.5])block(ink,x,2.55,z,.38,23.89,.38,'metal');
    // A low wheeled parts chest brings the scale of the workshop into
    // view as the lens passes the right edge of the bench.
    const chestSeed=seed;
    block(0x5f3029,39.17,-7.505,4.818,5.206,6.874,9.626,'wood');
    block(0x704126,39.17,-3.912,4.818,5.462,.404,9.886,'wood');
    block(0xab7347,39.17,-3.63,4.818,5.547,.174,9.994,'wood');
    for(let i=0;i<5;i++){
      const y=-10.067+i*1.336,x=i===3?35.99:36.461;
      block(i===1?0x923c32:0x80362c,x,y,4.818,.481,1.235,9.122);
      block(ink,x-.261,y+.191,4.818,.182,.332,4.238,'metal');
      block(0xc9a879,x-.365,y+.271,4.818,.113,.091,4.016,'metal');
    }
    for(const z of [.713,8.912]){
      for(const x of [37.199,41.146])cyl(ink,x,-11.373,z,.613,.359,'metal',0,PI/2);
      block(0x4a2d24,36.131,-7.52,z,.194,6.61,.213,'wood');
    }
    for(let j=0;j<3;j++)block(j===2?0xdec590:0xb99163,38.145,-3.396+j*.208,5.207,2.323,.198,3.346,'paint',0,.12*j);
    for(const y of [-3.429,-1.774])cyl(0xbe965e,38.071,y,2.214,.931,.184,'wood');
    cyl(0x255955,38.071,-2.61,2.214,.69,1.638);
    seed=chestSeed;
    // Side door faces the brightest window. Its translucent strip does not
    // rely on sunlight from the model's much smaller shadow volume.
    mats.enamel=phong({shininess:24,specular:0x585649,emissive:0xd9e6ef,emissiveIntensity:.39});
    for(let i=0;i<7;i++){
      const y=-9.775+3.746*i;
      block(0xe6e1d3,-35.31,y,-12.51,.445,3.682,26.143,'enamel');
      for(let j=0;j<4;j++){
        const z=-22.59+6.6*j;
        if(i===4){
          block(0xb7bbb4,-34.953,y,z,.295,2.69,5.997,'enamel');
          block(0xfffaf0,-34.925,y,z,.321,2.429,5.723,'window');
          block(0x6a726d,-34.751,y,z,.127,2.474,.096,'metal');
          block(0x78817b,-34.749,y-.146,z,.149,.095,5.784,'metal');
          block(0xfcfce8,-34.641,y-1.304,z,.257,.117,6.074,'enamel');
        }
        else{
          block(0xd2d4d0,-35.02,y,z,.194,2.668,5.483,'enamel');
          block(0x757b80,-34.907,y-1.304,z,.092,.088,5.437,'metal');
          for(const side of [-1,1]){
            block(0xbdc1c1,-34.879,y,z+side*2.705,.127,2.704,.135,'metal');
            block(0xeff1df,-34.843,y+1.287*side,z,.166,.133,5.51,'enamel');
          }
        }
        block(0x909387,-34.821,y-1.855,z,.146,.829,.453,'metal');
      }
    }
    for(const z of [-25.52,.411]){
      block(ink,-34.899,.57,z,.743,27.127,.615,'metal');
      block(0xa69b85,-34.489,.57,z,.14,27.127,.263,'metal');
      for(let i=0;i<7;i++){
        const y=-9.775+3.746*i;
        block(0x657878,-34.094,y,z,.783,.267,.683,'metal');
        cyl(0xc8bc9c,-33.79,y,z,.296,.127,'metal',0,PI/2);
      }
    }
    for(const y of [-1.712,-2.16])block(0x826347,0,y,-26.511,87,.208,.804,'wood');
    block(0x513527,0,17.832,-25.976,87,1.452,1.002,'wood');
    // Hanging scale drawing and shop clock on the end wall.
    cyl(beam,-29.686,8.7,-25.631,1.874,.751,'wood',PI/2);
    cyl(0xffe6ac,-29.686,8.7,-25.187,1.643,.245,'window',PI/2);
    for(let j=0;j<12;j++){
      const a=j*PI/6;
      block(beam,-29.686+sin(a)*1.291,8.7+cos(a)*1.291,-25.041,.097,.252,.058,'wood',0,0,-a);
    }
    for(const a of [-1.03,.368])block(ink,-29.686+sin(a)*.52,8.7+cos(a)*.52,-24.998,.128,1.172,.067,'metal',0,0,-a);
    // Tools have different silhouettes at the size of the rear wall.
    for(const x of [-10.05,9.96]){
      block(0x4f3125,x,6.37,-25.561,4.316,7.408,.424,'wood');
      for(let j=0;j<9;j++)for(let i=0;i<5;i++)
        block(0x281e1a,x-1.643+.812*i,3.22+.793*j,-25.323,.115,.115,.064);
      block(0x7e452c,x,2.766,-25.016,4.447,.269,.986,'wood');
    }
    block(0xc49c60,-11.54,6.44,-25.217,.62,6.439,.169,'wood');
    for(let i=0;i<24;i++)block(ink,-11.731,3.518+i*.24,-25.111,i%4?.16:.33,.046,.054);
    for(const [x,h] of [[-10.287,3.54],[-9.252,2.609]]){
      block(0xbdb7a1,x,8.691-h*.5,-25.148,.32,h,.211,'metal');
      block(0x797265,x-.126,8.691-h*.5,-25.027,.058,h,.046);
      cyl(x< -10?railRed:spruce,x,7.92-h,-25.086,.266,1.53);
      cyl(brass,x,8.65-h,-25.058,.257,.244,'metal');
    }
    // A brass-backed bow saw and the mailroom's spool of red twine.
    const saw=[[8.657,8.947],[8.387,8.316],[8.357,6.237],[9.036,5.814],[11.52,5.814],[11.52,8.907]];
    for(let i=1;i<saw.length;i++)rod(0xaca696,[...saw[i-1],-25.037],[...saw[i],-25.037],.172,'metal');
    block(0xf8d79a,10.06,8.906,-25.026,3.019,.091,.121,'metal');
    rod(0xa34b2c,[11.52,6.237,-25.037],[11.181,8.672,-25.037],.319,'wood');
    for(const x of [9.165,10.729])cyl(0xcf965d,x,4.195,-24.858,.913,.237,'wood',0,PI/2);
    cyl(railRed,9.947,4.195,-24.858,.734,1.527,'paint',0,PI/2);
    for(let j=0;j<6;j++)cyl(0xd95540,9.297+j*.227,4.195,-24.858,.758,.072,'paint',0,PI/2);
    for(let j=0;j<3;j++){
      shape(new T.TorusGeometry(1.86-j*.162,.087,6,36),0x973b27,30.029,4.276,-25.512+j*.19,1,1,1);
    }
    block(ink,30.029,6.023,-25.04,.531,.269,1.014,'metal');
    for(let j=0;j<52;j++)chip(0xffdf9a,-28+1.079*j,12.025-.816*Math.abs(sin(j*.231)),-25.291,.088,.104,.088,'bulb');
    // Suspended green enamel bench light, away from the head of the clock.
    for(const x of [-12.29,-3.71]){
      cyl(0x303738,x,14.849,-16.62,.067,9.312,'metal');
      cyl(brass,x,10.498,-16.62,.223,.431,'metal');
    }
    block(0x173b34,-8,10.144,-16.62,11.377,.398,.753,'metal');
    for(const side of [-1,1]){
      block(0x1d483f,-8,9.923,-16.62+.519*side,11.89,.113,.672,'metal',side*.473);
      block(0x946c3e,-8,9.767,-16.62+.809*side,11.96,.07,.092,'metal');
      block(0x173b34,-8+5.864*side,9.921,-16.62,.216,.433,1.483,'metal');
    }
    block(0xffefd0,-8,9.797,-16.62,11.136,.174,1.12,'bulb');
    for(const z of [-16.882,-16.293])cyl(0xfffce9,-8,9.497,z,.176,10.601,'bulb',0,PI/2);
    // The west bay is visible along the track through the open van door.
    // Carry the wall around the corner, past the end of the floorboards.
    for(let i=0;i<8;i++)block(0x776b5e,-42+12*i,4,79,12.02,32,.552,'wood');
    for(const z of [22.5,42.5,62.5]){
      block(beam,-47.277,3.8,z,.827,16.319,15.46,'wood');
      block(0xfffcf4,-46.813,3.8,z,.158,15.348,14.641,'window');
      for(const j of [-1,0,1]){
        block(0x684d36,-46.603,3.8,z+3.717*j,.245,15.59,.195,'wood');
        block(0x684d36,-46.581,3.8+3.897*j,z,.248,.199,14.882,'wood');
      }
      block(0x643721,-46.318,-4.193,z,2.797,.629,16.547,'wood');
      for(let j=0;j<4;j++){
        const d=z+5.681-j*3.822;
        block(j%2?0x775132:0x9e7954,-44.681,-7.732,d,5.17,7.067,3.79,'wood');
        for(let k=0;k<4;k++){
          const y=-10.301+1.732*k;
          block(0x63442e,-42.055,y,d,.132,1.601,3.607,'wood');
          block(ivory,-41.967,y+.141,d,.091,.55,1.021);
        }
      }
    }
    // Low silhouettes interrupt the clear bottom row of panes.
    for(const [x,a] of [[-16.172,.38],[4.756,.29],[15.47,.35]]){
      const z=-25.834;
      cyl(0x3e5852,x,.044,z,.474,.994,'metal');
      cyl(brass,x,.501,z,.493,.076,'metal');
      for(let j=0;j<5;j++){
        const d=(j-2)*a,h=1.48+.65*sin(17*x+j*1.94);
        rod(j%2?oak:railRed,[x+d*.16,.414,z],[x+d,h,z+.095*j],.095);
        rod(0xe4cfb1,[x+d,h,z+.095*j],[x+d*1.124,h+.327,z+.095*j],.132);
      }
    }
    for(let i=0;i<4;i++){
      const x=-5.815+i*.627,h=[2.318,1.682,2.095,2.708][i];
      block([railRed,0x446557,0xb88c53,0x44576a][i],x,h*.5-.48,-25.587,.603,h,1.288,'wood');
      block(ivory,x,h*.67-.48,-24.934,.414,.328,.017);
    }
    flush(studio);
    mats.studio=mats.wood.clone();mats.plaster=mats.stone.clone();
    for(const mesh of studio.children){
      if(mesh.material===mats.wood)mesh.material=mats.studio;
      if(mesh.material===mats.stone)mesh.material=mats.plaster;
      mesh.castShadow=mesh.receiveShadow=false;
    }
    // Behind the open wall, sunlit haze, hills and little groups of firs
    // form one distant skyline. Closer trees sit on their own depth planes.
    const hills=bitmap(1536,512),dawn=hills.createLinearGradient(0,0,0,512);
    for(const [at,col] of [[0,'#91b3c6'],[.28,'#edf6ff'],[.55,'#fff6d8'],[1,'#b4caca']])
      dawn.addColorStop(at,col);
    hills.fillStyle=dawn;hills.fillRect(0,0,1536,512);
    for(let k=0;k<3;k++){
      hills.globalAlpha=.73;
      hills.fillStyle=['#b5cbcb','#8cacaf','#688e93'][k];
      hills.beginPath();hills.moveTo(0,512);
      for(let i=0;i<=1536;i+=6)
        hills.lineTo(i,243+58*k+34*sin(i*.011-k)+28*cos(i*.036+k*2.7)+range(-7,7));
      hills.lineTo(1536,512);hills.fill();hills.globalAlpha=1;
      for(let i=0;i<94;i++){
        const x=range(0,1536),foot=281+53*k+34*sin(x*.011-k)+28*cos(x*.036+k*2.7);
        const h=range(26,104)+k*13,w=h*range(.12,.214);
        hills.globalAlpha=range(.28,.64);
        hills.fillStyle=['#a2bbbe','#698e93','#466d77'][k];
        for(let j=0;j<8;j++){
          const y=foot-h*(1-.107*j),r=w*(.28+.113*j);
          hills.beginPath();hills.moveTo(x,y);
          hills.lineTo(x-r,y+.214*h);hills.lineTo(x,y+.172*h);hills.lineTo(x+r,y+.22*h);hills.fill();
        }
      }
    }
    hills.globalAlpha=1;
    const skyLine=new T.MeshBasicMaterial({map:texture(hills)});
    const distanceView=new T.Mesh(new T.PlaneGeometry(123,41),skyLine);
    distanceView.position.set(0,4.3,-43);studio.add(distanceView);
    mats.limbs=new T.MeshBasicMaterial({vertexColors:true});
    for(const [x,z,r,lean] of [[-31,-34,.44,-.91],[-26,-37,.26,.61],[-21.08,-30,.49,-1.7],
      [-17.79,-33,.24,.89],[-14.72,-36,.34,1.68],[-4.53,-35,.22,.337],
      [4.17,-32,.47,-.28],[7.65,-35,.21,.911],[13.68,-38,.25,.66],
      [16.78,-34,.39,-.91],[24.346,-31,.58,.762],[27.581,-37,.211,1.34],[30.328,-33,.43,-1.12]]){
      const bark=pick([0x586365,0x456367,0x616d6a,0x526761]);
      rod(bark,[x,-8,z],[x+lean,17,z],r,'limbs');
      for(let j=0;j<7;j++){
        const b=j*1.59+range(-1.23,1.786),a=x+lean*(b+8)/25,side=j%2?1:-1;
        const u=a+side*range(1.02,3.54),v=b+range(.56,2.12),d=z+range(-.94,.76);
        rod(bark,[a,b,z],[u,v,d],r*.365,'limbs');
        rod(bark,[u,v,d],[u+side*.704,v+1.273,d+.478],r*.235,'limbs');
        rod(bark,[mix(a,u,.65),mix(b,v,.65),mix(z,d,.65)],[u+side*1.659,v+.477,d-.432],r*.172,'limbs');
        if(j>2||r<.3&&j>0){
          for(let k=0;k<3;k++)
            chip(pick([0x415e59,0x53756b,0x628071,0x6a8a78]),u+range(-.83,.83),v+range(-.11,1.27),
              d+range(-.43,.41),range(.88,1.87),range(.38,.93),.8,'limbs',0,0,range(-.42,.42));
        }
      }
    }
    flush(studio);
    // Light from the western glazing falls diagonally through the legs.
    // Paint in floor metres. Feather the panes on both sides of each mullion.
    const shopFloor=bitmap(1024,768),underBench=bitmap(512,384);
    shopFloor.setTransform(12,0,0,12,512,252);
    for(const [x,power] of [[-19.32,1],[-1.42,.51],[15.72,.27]]){
      shopFloor.save();shopFloor.translate(x,9);shopFloor.transform(1,0,.463,1,0,0);
      shopFloor.scale(14.38,29.3);
      const shaft=shopFloor.createRadialGradient(0,0,0,0,0,1);
      shaft.addColorStop(0,'#ffffecc8');shaft.addColorStop(.51,'#ffecb891');shaft.addColorStop(1,'#fcf5dd00');
      shopFloor.globalAlpha=power*.693;shopFloor.fillStyle=shaft;shopFloor.fillRect(-1,-1,2,2);
      shopFloor.restore();
      const light=shopFloor.createLinearGradient(0,-13,0,27);
      for(const [t,col] of [[0,'#e3eeff00'],[.16,'#fffae8a4'],[.64,'#ffebc9db'],[1,'#f1e2c100']])
        light.addColorStop(t,col);
      shopFloor.fillStyle=light;
      for(let j=0;j<4;j++)for(let i=0;i<4;i++){
        const a=-13+i*10,b=a+10,l=(j-2)*3.625,r=l+3.625;
        for(let k=0;k<8;k++){
          const inset=.889-k*.185;
          shopFloor.globalAlpha=power*.085;
          shopFloor.beginPath();
          for(const [u,z] of [[l+inset,a+inset],[r-inset,a+inset],[r-inset,b-inset],[l+inset,b-inset]])
            shopFloor.lineTo(x+(z-9)*.463+u*(1+.008*z),z);
          shopFloor.closePath();shopFloor.fill();
        }
      }
    }
    shopFloor.globalAlpha=1;
    underBench.setTransform(6,0,0,6,256,126);
    for(const [x,z,r,d,power] of [[38.33,-.751,4.27,8.52,.823],
      [37.199,3.126,1.622,.867,.94],[41.146,3.126,1.129,.931,.92],
      [37.199,-5.087,1.622,.867,.94],[41.146,-5.087,1.129,.931,.92],
      [1.87,6.87,33,24.7,.896],[-22.3,11.395,3.8,1.98,.97],
      [22.3,11.395,3.8,1.98,.97],[-22.3,-11.395,3.8,1.98,.96],[22.3,-11.395,3.8,1.98,.96]]){
      underBench.save();underBench.translate(x,z);underBench.scale(r,d);
      const pool=underBench.createRadialGradient(0,0,0,0,0,1);
      pool.addColorStop(0,'#161417');pool.addColorStop(.45,'#181619b6');pool.addColorStop(1,'#211d2100');
      underBench.fillStyle=pool;underBench.globalAlpha=power;underBench.fillRect(-1,-1,2,2);
      underBench.restore();
    }
    for(const x of [-22.3,22.3])for(const z of [-11.395,11.395]){
      shopFloor.globalCompositeOperation='destination-out';
      for(const layer of [shopFloor,underBench]){
        layer.save();layer.translate(x,z);layer.transform(1,0,.61,1,0,0);
        const cast=layer.createLinearGradient(0,-.8,0,9.7);
        cast.addColorStop(0,'#14131efa');cast.addColorStop(.66,'#1c1c24a1');cast.addColorStop(1,'#11112700');
        layer.fillStyle=cast;layer.globalAlpha=layer===shopFloor?.289:.167;
        for(let j=0;j<6;j++){
          const r=.61+.199*j;
          layer.fillRect(-r,-.73,2*r,10.5);
        }
        layer.restore();
      }
    }
    lightPool(scene,underBench,0,-11.956,11,1024/12,64,false);
    const reflection=lightPool(scene,shopFloor,0,-11.934,11,1024/12,64);
    seed=1563178368;
    // Absolute axle positions on the two rails define each car's chord. The links
    // are measured between the moving buffer faces, including at a curve exit.
    const fleet=[],drivers=[],links=[];
    function car(line,offset,length,base){
      const body=group();
      const last=fleet[fleet.length-1];
      if(last&&last.line===line){
        const link=group();
        block(0x443f3c,0,.602,0,1,.083,.086,'metal');flush(link);
        links.push({link,front:last,rear:body,length});
      }
      fleet.push({body,line,offset,length,base});
      return body;
    }
    const flange=new T.TorusGeometry(1,.051,5,21);
    function wheel(body,x,r,drive=false){
      const axle=group(body);
      axle.position.set(x,.231+r,0);
      cyl(0x3e3a34,0,0,0,.052,.87,'metal',PI/2);
      for(const side of [-1,1]){
        const z=side*.39;
        cyl(coal,0,0,z,r,.092,'metal',PI/2);
        cyl(0xa8acae,0,0,z+.049*side,r*.963,.01,'metal',PI/2);
        cyl(drive?0x742628:0x30313a,0,0,z+.064*side,r*.836,.022,'paint',PI/2);
        if(drive)shape(flange,0xb7b9b7,0,0,z+.061*side,r*.929,r*.929,r*.929,'lacquer');
        if(drive)for(let j=0;j<7;j++)
          block(railRed,0,0,z+.081*side,.026,r*1.6,.019,'metal',0,0,j*PI/7);
        cyl(drive?brass:0x969088,0,0,z+.091*side,r*.228,.044,'metal',PI/2);
        if(drive)cyl(ivory,r*.487,0,z+.132*side,.033,.055,'metal',PI/2);
      }
      flush(axle);drivers.push({axle,r,line:fleet[fleet.length-1].line});
    }
    function underframe(length,base){
      block(ink,0,.642,0,length,.154,1.003,'metal');
      for(const side of [-1,1]){
        block(0x452a24,0,.66,side*.505,length,.096,.031,'wood');
        const x=base*side;
        block(ink,x,.475,0,.724,.191,.767,'metal');
        for(const u of [-1,1])block(0x7d7772,x,.536,u*.448,.73,.067,.067,'metal');
      }
    }
    const beamPrint=bitmap(512,256);
    for(let i=0;i<512;i++){
      const t=i/512,r=29+95*t,glint=beamPrint.createLinearGradient(0,128-r,0,128+r);
      for(const [u,col] of [[0,'#ffd87600'],[.16,'#ffd87615'],[.33,'#ffe29d78'],[.5,'#ffeaafc8'],
        [.67,'#ffe29d78'],[.84,'#ffd87615'],[1,'#ffd87600']])
        glint.addColorStop(u,col);
      beamPrint.globalAlpha=sin(PI*t)**1.37;beamPrint.fillStyle=glint;beamPrint.fillRect(i,0,1,256);
    }
    const beamPools=[];
    function lampBeam(body,x,y){
      const headlight=new T.SpotLight(0xffdb96,30,8.35,.395,.982,1.36);
      headlight.position.set(x,y,0);headlight.target.position.set(x+3.66,.08,0);
      body.add(headlight,headlight.target);
      beamPools.push(lightPool(body,beamPrint,x+3.67,.019,0,6.53,3.826));
      const sprite=new T.Sprite(new T.SpriteMaterial({map:bloom,color:0xffcf79,transparent:true,
        blending:T.AdditiveBlending,opacity:.8,depthWrite:false}));
      sprite.position.set(x+.037,y,0);sprite.scale.set(1.24,1.24,1);body.add(sprite);
      return headlight;
    }
    const engine=car(0,0,3.34,1.143);
    const boiler=new T.CylinderGeometry(1,1,1,36),bronze=0xa46938;
    const barrel=(col,x,y,r,len,id='metal')=>shape(boiler,col,x,y,0,r,len,r,id,0,0,PI/2);
    block(0x202732,-.04,.69,0,3.222,.187,.929,'metal');
    for(const side of [-1,1]){
      block(brass,-.1,.798,side*.509,3.112,.048,.077,'metal');
      block(navy,-.057,.833,side*.492,3.157,.092,.146);
      block(0xb33e2c,-.276,.899,side*.564,2.732,.037,.019);
      cyl(bronze,.152,1.314,side*.467,.017,1.836,'copper',0,PI/2);
      for(const x of [-.654,-.251,.275,.854])cyl(brass,x,1.267,side*.425,.017,.127,'metal',PI/2);
    }
    barrel(0x1b3550,.187,1.229,.432,2.18,'lacquer');
    barrel(0x1e2026,1.063,1.229,.443,.595,'lacquer');
    for(const x of [-.601,-.176,.237,.685,1.063,1.317]){
      barrel(0x2b221f,x,1.229,.447,.052,'lacquer');
      barrel(bronze,x,1.229,.451,.034,'copper');
    }
    barrel(ink,1.401,1.229,.407,.132);barrel(0xbeb9a3,1.476,1.229,.353,.036);
    barrel(0x222a37,1.52,1.229,.303,.066);barrel(railRed,1.563,1.229,.124,.046);
    for(let i=0;i<12;i++){
      const a=i*PI/6;
      orb(brass,1.555,1.229+.284*sin(a),.284*cos(a),.025,.023,.023,'metal');
    }
    block(railRed,1.572,.736,0,.166,.182,1.11,'paint');
    for(const z of [-.436,.436])shape(tube,ink,1.704,.752,z,.077,.136,.077,'metal',0,0,PI/2);
    for(let i=-5;i<=5;i++){
      const z=i*.091;
      rod(0x202633,[1.559,.68,z],[1.864-Math.abs(z)*.361,.359,z*1.114],.046,'metal');
    }
    for(const side of [-1,1])rod(railRed,[1.866,.366,0],[1.675,.366,side*.516],.051);
    for(const [x,r,col] of [[-.531,.139,bronze],[-.072,.171,navy],[.472,.121,bronze]]){
      const finish=col===navy?'lacquer':'copper';
      cyl(col,x,1.748,0,r,.262,finish);orb(col,x,1.866,0,r,r*.576,r,finish);
      cyl(bronze,x,1.67,0,r+.032,.046,'copper');
    }
    cyl(ink,1.026,1.799,0,.127,.477,'lacquer');
    shape(new T.CylinderGeometry(.201,.129,.19,16),ink,1.026,2.02,0,1,1,1,'metal');
    cyl(bronze,1.026,2.096,0,.212,.048,'copper');cyl(ink,1.026,2.133,0,.21,.062);
    barrel(ink,1.427,1.669,.16,.253);barrel(bronze,1.554,1.669,.168,.049,'copper');
    barrel(0xfff3ca,1.59,1.669,.127,.039,'bulb');
    // Cabin, brass window reveals, steps and safety rails.
    block(navy,-1.118,1.323,0,.936,1.149,1.059);
    for(const side of [-1,1]){
      const z=.541*side;
      block(brass,-1.12,1.547,z,.704,.484,.033,'metal');
      block(0xba8d56,-1.12,1.547,z+.022*side,.637,.417,.027,'glass');
      block(navy,-1.078,1.552,z+.051*side,.063,.451,.028);
      block(navy,-1.128,1.22,z+.061*side,.924,.054,.072);
      for(const x of [-1.564,-.675])block(brass,x,1.415,z+.055*side,.02,.906,.02,'metal');
      for(let j=0;j<3;j++)block(0x95969a,-1.434,.396+j*.128,side*.557,.322,.032,.106,'metal');
      sign(engine,'07',-1.104,1.03,side*.55,.316,.174,'#a12928','#ffde84',side===1?0:PI);
    }
    block(brass,-1.145,1.927,0,1.129,.046,1.193,'metal');
    block(0x202637,-1.145,1.985,0,1.182,.096,1.238,'metal');
    block(0x424652,-1.152,2.069,0,.761,.077,.784,'metal');
    flush(engine);
    for(const x of [-.927,-.296,.335])wheel(engine,x,.308,true);
    for(const x of [.876,1.284])wheel(engine,x,.194);
    const piston=group(engine);
    for(const side of [-1,1]){
      block(0xdacdb0,-.166,0,side*.554,1.641,.065,.044,'metal');
      for(const x of [-.927,-.296,.335])cyl(0xa6a7a5,x,0,side*.566,.063,.048,'metal',PI/2);
      block(railRed,.233,.021,side*.589,1.083,.062,.041);
    }
    flush(piston);
    const head=lampBeam(engine,1.632,1.669);
    const tender=car(0,-2.646,1.648,.526);
    underframe(1.648,.526);
    block(navy,0,1.029,0,1.568,.671,1.021);
    for(const side of [-1,1]){
      for(const y of [.805,1.292])block(brass,0,y,.522*side,1.569,.031,.029,'metal');
      for(let i=-4;i<=4;i++)block(0x344961,i*.174,1.019,side*.531,.018,.425,.016);
      sign(tender,'雾 杉 邮 路',0,1.039,side*.551,1.023,.238,'#18273c','#ebbe79',side===1?0:PI);
    }
    for(let i=0;i<63;i++)chip(pick([0x1e1a1b,0x30323c,0x29272b]),range(-.694,.654),range(1.359,1.466),range(-.419,.419),
      range(.066,.142),range(.051,.122),range(.052,.126),'metal');
    flush(tender);
    for(const x of [-.54,.54])wheel(tender,x,.197);
    const mailDoor=group(),sender=group();
    mats.hatch=mats.wood.clone();mats.hatch.emissive.set(0xff6a23);mats.hatch.emissiveIntensity=0;
    mats.envelope=new T.MeshBasicMaterial({vertexColors:true});
    // Light spills from the upper jamb as the door slides clear. It sits
    // inside the moving carriage so the door and passing cars occlude it.
    const litDoor=bitmap(128,128),inside=litDoor.createRadialGradient(49,16,2,49,16,109);
    inside.addColorStop(0,'#fff6bbc7');inside.addColorStop(.414,'#ffb44c91');inside.addColorStop(1,'#ff773200');
    litDoor.fillStyle=inside;litDoor.fillRect(0,0,128,128);
    litDoor.fillStyle='#ffeca7';litDoor.fillRect(0,0,128,5);litDoor.fillRect(0,0,4,126);
    const jamb=new T.Mesh(new T.PlaneGeometry(.804,.763),new T.MeshBasicMaterial({
      map:texture(litDoor),transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    jamb.position.set(0,1.172,-.603);jamb.rotation.y=PI;
    const doorFlare=new T.Sprite(new T.SpriteMaterial({map:bloom,color:0xffae56,transparent:true,
      blending:T.AdditiveBlending,depthWrite:false}));
    doorFlare.position.set(.387,1.51,-.668);doorFlare.scale.set(1.52,1.364,1);
    function coach(offset,id){
      const mail=!id,length=mail?3.081:3.413,base=length*.328,a=length-.181;
      const body=car(0,-offset,length,base),bodyColor=mail?0xa5352c:id===1?0x195348:0x2d594d;
      underframe(length,base);
      block(bodyColor,0,1.176,0,a,.962,1.058);
      for(const side of [-1,1]){
        for(const y of [.812,1.061,1.57])block(brass,0,y,.541*side,a,.022,.021,'metal');
        for(let i=0;i<Math.floor(a/.131);i++)block(bodyColor,-a*.5+.068+i*.131,.94,side*.541,.015,.183,.017);
        const panes=mail?[-1.162,-.764,.764,1.162]:[-1.271,-.91,-.548,-.182,.182,.548,.91,1.271];
        for(const x of panes){
          block(0x44332b,x,1.329,side*.539,.337,.428,.035,'wood');
          const shade=.65+.22*sin(id*3.84+x*5.7+side*.8)+.113*cos(id*2.7+x*3.6-side*.27);
          const light=pick([0xffce81,0xffe6af,0xffd692]);
          block(tone.set(light).multiplyScalar(mail?.76:shade),x,1.331,side*.56,.278,.373,.017,'glass');
          block(0x825a37,x,1.43,side*.576,.298,.025,.025);
          if(!mail){
            const seated=side>0?(id===1?'01101001':'10010100'):(id===1?'10011101':'00100110');
            if(seated[panes.indexOf(x)]==='0'){
              if(shade<.61)block(0x875032,x,1.491,side*.579,.274,.097,.022);
              continue;
            }
            const crown=1.268+.039*sin(x*12+side*2+id);
            const lean=.054*cos(x*5.4+id*3.77);
            orb(id===1?0x4c483b:0x5b3931,x+lean,crown-.102,side*.573,.092,.063,.016);
            orb(0xb67841,x+lean,crown-.032,side*.577,.046,.054,.018);
            orb(id===1?0x462e27:0x623b2a,x+lean*1.13,crown-.006,side*.581,.052,.033,.016);
          }
        }
        if(mail){
          block(0x432a27,0,1.169,side*.542,.981,.862,.037,'wood');
          block(0x674035,0,1.17,side*.57,.796,.757,.034);
          block(0xffcf84,0,1.391,side*.59,.618,.132,.007,'glass');
          for(let i=0;i<3;i++){
            const u=(i-1)*.233;
            block([red,0x366259,0xbe893d][i],u,1.024,side*.591,.186,.344,.014);
            block(ivory,u,1.129,side*.596,.108,.053,.007);
          }
          block(ink,0,.68,side*.585,.186,.288,.062);
          block(0xfff9d9,0,.686,side*.62,.097,.261,.033,'bulb');
          for(const x of [-.47,.47])block(brass,x,1.17,side*.596,.023,.898,.021,'metal');
        }
        for(const x of [-a*.5,a*.5])block(brass,x,1.178,side*.551,.034,.911,.021,'metal');
        for(const x of [-length*.45,length*.45])block(ink,x,.543,side*.51,.194,.069,.156,'metal');
      }
      for(let j=-3;j<=3;j++){
        const a=j*.215;
        block(0x212732,0,1.009+.789*cos(a),.789*sin(a),length-.032,.124,.188,'metal',-a);
      }
      for(let i=-2;i<=2;i++)block(0x313947,i*.554,1.867,0,.202,.078,.147,'metal');
      if(id===2)for(const z of [-.423,.423])chip(0xff3d24,-length*.48,1.021,z,.046,.048,.045,'bulb');
      flush(body);
      for(const side of [-1,1])for(const x of [-.175,.175])wheel(body,side*base+x,.173);
      if(mail){
        body.add(mailDoor,jamb,doorFlare);
        for(const side of [-1,1]){
          block(0xb03727,0,1.161,side*.606,.86,.801,.046,'hatch');
          for(let j=-4;j<=4;j++)block(0x872d25,j*.094,1.161,side*.636,.011,.811,.012);
          block(ivory,0,1.224,side*.653,.482,.289,.019,'envelope');
          for(const u of [-1,1])rod(railRed,[0,1.19,side*.672],[u*.225,1.358,side*.672],.024);
          block(brass,.341,1.12,side*.671,.03,.184,.023,'metal');
        }
        flush(mailDoor);
        // The gloved hand reaches through the sliding door and lifts the
        // loop. Its forearm pivots about the elbow just inside the van.
        body.add(sender);
        rod(navy,[0,0,.127],[.173,0,-.387],.124);
        rod(brass,[.152,0,-.329],[.163,0,-.364],.133);
        orb(0xffe6bb,.205,.007,-.435,.092,.064,.071);
        orb(ivory,.257,.027,-.448,.046,.039,.037);
        flush(sender);
      }
    }
    coach(postOffset,0);coach(postOffset+3.46,1);coach(postOffset+7.08,2);
    const diesel=car(1,0,3.126,1.02);
    underframe(3.128,1.02);
    block(railRed,-.29,1.096,0,2.411,.781,.841);
    block(0xbd352c,1.037,1.239,0,.862,1.085,1.022);
    block(ink,1.037,1.559,0,.882,.343,1.039);
    block(ink,1.037,1.802,0,1.043,.089,1.122,'metal');
    for(const side of [-1,1]){
      const z=side*.431;
      block(ivory,-.238,.973,z,2.347,.113,.044);
      for(let j=0;j<10;j++)block(0x532c24,-1.37+.116*j,1.286,z,.056,.234,.038);
      block(0xe1ae5c,.948,1.547,side*.529,.436,.234,.023,'glass');
      block(brass,-.391,.925,side*.516,2.01,.026,.027,'metal');
      for(const x of [-1.374,-.514,.578])block(ivory,x,.84,side*.516,.022,.36,.025);
    }
    for(const x of [-1.057,-.357])cyl(ink,x,1.497,0,.24,.062,'metal');
    barrel(0xffedb5,1.476,1.239,.109,.114,'bulb');
    flush(diesel);
    for(const x of [-1.18,-.812,.812,1.18])wheel(diesel,x,.171);
    const beam2=lampBeam(diesel,1.584,1.247);
    for(let i=0;i<3;i++){
      const body=car(1,-(3.143+i*2.997),2.786,.92);
      underframe(2.785,.92);
      if(i===1){
        barrel(ink,0,1.213,.475,2.318);
        for(const side of [-1,1]){
          orb(ink,1.11*side,1.213,0,.195,.46,.463,'metal');
          barrel(0x92836d,side*.818,1.213,.483,.056);
        }
        cyl(brass,0,1.709,0,.188,.14,'metal');
      }else if(!i){
        block(0x91352a,0,1.162,0,2.622,.981,1.051,'wood');
        for(const side of [-1,1]){
          for(let j=-4;j<=4;j++)block(0x723426,j*.299,1.172,side*.541,.052,.928,.041,'metal');
          for(const u of [-1,1])rod(0x8e5032,[0,1.561,side*.577],[1.174*u,.777,side*.577],.058,'wood');
        }
        block(ink,0,1.691,0,2.687,.111,1.134,'metal');
      }else{
        for(let j=0;j<3;j++)for(let i=0;i<3-j;i++)shape(tube,oak,0,.89+j*.247,(i-(2-j)*.5)*.298,.15,2.59,.15,'wood',0,0,PI/2);
        for(const side of [-1,1])for(const x of [-.99,.99])block(ink,x,1.101,side*.463,.044,.849,.049,'metal');
      }
      flush(body);
      for(const x of [-.92,.92])wheel(body,x,.186);
    }
    // One moving contact layer for all cars. The coupled axle chord also
    // orients its footprint over sleepers on the curves.
    const soot=bitmap(256,96);
    for(const [x,w,h,opacity] of [[128,128,48,.85],[128,121,26,.76],[59,36,29,.92],[197,36,29,.92]]){
      soot.save();soot.translate(x,48);soot.scale(w,h);
      const shadow=soot.createRadialGradient(0,0,0,0,0,1);
      shadow.addColorStop(0,'#090d14');shadow.addColorStop(.51,'#0d0e18ca');shadow.addColorStop(1,'#0d0e1800');
      soot.fillStyle=shadow;soot.globalAlpha=opacity;soot.fillRect(-1,-1,2,2);soot.restore();
    }
    const wheelShadows=new T.BufferGeometry(),strip=new T.BufferAttribute(new Float32Array(fleet.length*12),3);
    const uv=[],indicesAO=[];
    for(let i=0;i<fleet.length;i++){
      const k=i*4;
      uv.push(0,0,1,0,1,1,0,1);indicesAO.push(k,k+1,k+3,k+3,k+1,k+2);
    }
    wheelShadows.setIndex(indicesAO);
    wheelShadows.setAttribute('position',strip.setUsage(T.DynamicDrawUsage));
    wheelShadows.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    const contactRails=new T.Mesh(wheelShadows,new T.MeshBasicMaterial({map:texture(soot),
      transparent:true,depthWrite:false,opacity:.883}));
    contactRails.frustumCulled=false;scene.add(contactRails);
    const bag=group();
    // Suspend the bag from the top of its loop, the same pivot that swings
    // on the post. The light label reads against both the mail van and eaves.
    shape(new T.TorusGeometry(.081,.019,6,14),ivory,0,-.076,0,1,1,1,'paint');
    orb(0xca3125,0,-.423,0,.259,.26,.196);
    shape(cone,red,0,-.198,0,.096,.156,.101,'paint',PI);
    cyl(brass,0,-.214,0,.112,.069,'metal');
    block(0xffefd7,0,-.427,.189,.249,.169,.034,'bulb');
    for(const u of [-1,1]){
      rod(railRed,[0,-.433,.213],[.117*u,-.351,.213],.021);
      rod(0x80201b,[u*.124,-.237,.043],[u*.225,-.461,.104],.025);
    }
    flush(bag);
    const lights=new T.BufferGeometry();
    lights.setAttribute('position',new T.Float32BufferAttribute(sparks,3));
    lights.setAttribute('color',new T.Float32BufferAttribute(sparkColors,3));
    const lightsMat=new T.PointsMaterial({vertexColors:true,map:bloom,opacity:.6,size:.837,
      blending:T.AdditiveBlending,transparent:true,depthWrite:false});
    scene.add(new T.Points(lights,lightsMat));
    const flakes=new T.BufferGeometry(),dots=new Float32Array(2190*3),origins=new Float32Array(dots.length);
    for(let i=0;i<dots.length;i+=3){origins[i]=range(-26,26);origins[i+1]=range(0,11);origins[i+2]=range(-13,13);}
    flakes.setAttribute('position',new T.BufferAttribute(dots,3));
    const snowDot=bitmap(32,32),blur=snowDot.createRadialGradient(16,16,0,16,16,16);
    blur.addColorStop(0,'#ffffff');blur.addColorStop(.46,'#ffffffda');blur.addColorStop(1,'#ffffff00');
    snowDot.fillStyle=blur;snowDot.fillRect(0,0,32,32);
    const fall=new T.Points(flakes,new T.PointsMaterial({color:0xfffaff,size:.073,map:texture(snowDot),
      transparent:true,opacity:.814,depthWrite:false}));
    fall.frustumCulled=false;scene.add(fall);
    // Diffuse lobes hold their shape against a lit window. Share one alpha
    // mask across the existing sprites and rotate each cloud independently.
    const steam=bitmap(96,96),vapour=[];
    for(let i=0;i<8;i++){
      const a=i*2.4,x=48+cos(a)*(5+2*i),y=48+sin(a)*(4+2*i),r=40-2.2*i;
      const puff=steam.createRadialGradient(x,y,0,x,y,r);
      puff.addColorStop(0,'#fffefa82');puff.addColorStop(.51,'#f1f5ff53');puff.addColorStop(1,'#c6d6ee00');
      steam.fillStyle=puff;steam.fillRect(0,0,96,96);
    }
    const mist=texture(steam);
    for(let i=0;i<14;i++){
      const cloud=new T.Sprite(new T.SpriteMaterial({map:mist,color:0xe4ebf6,rotation:i*2.4,transparent:true,depthWrite:false}));
      vapour.push(cloud);scene.add(cloud);
    }
    const vents=new T.BufferGeometry(),smoke=new Float32Array(chimneys.length*18);
    vents.setAttribute('position',new T.BufferAttribute(smoke,3));
    const plumes=new T.Points(vents,new T.PointsMaterial({map:bloom,color:0xfff0de,size:1.04,
      transparent:true,depthWrite:false,opacity:.31}));
    plumes.frustumCulled=false;scene.add(plumes);
    function couple(c,distance){
      const r=c.line?inner:outer,dir=c.line?-1:1;
      const front=rail(distance+dir*(c.offset+c.base),r),rear=rail(distance+dir*(c.offset-c.base),r);
      c.body.position.set((front.x+rear.x)*.5,0,(front.z+rear.z)*.5);
      c.body.rotation.y=Math.atan2(rear.z-front.z,front.x-rear.x);
    }
    const litPane=color(0xfff8ec),palette=[
      [mats.snow,0x535e5d,0xebeff6,.13,.212],
      [mats.branch,0x346443,0xeef9ff,.17,.27],[mats.drift,0x75814b,0xdce5ec,.204,.31],
      [mats.window,0xfffcf4,0xabbecb],[film,0xfffcf4,0xacb9ce],
      [skyLine,0xfffdf5,0xd3dbdf],[mats.limbs,0xfff6de,0xa0b2bd],
      [mats.floor,0xfaf8ed,0xa9bbc6],[mats.studio,0xfffcf6,0xb6c4df],[mats.plaster,0xfff8ec,0xb8c3d7],
      [mats.bulb,0xefdcb8,0xffffff],
      [sky,0xfff6ea,0xbad8ff],[sun,0xffedd3,0xf7f8ff],
      [scene.fog,0xdacdbb,0x7d8fa8]
    ].map(([m,a,b,start,span])=>[m,color(a),color(b),start,span]);
    function render(){
      const p=pose(),degree=smooth(s.frost);
      // Derive every phase from frost so switching mid-rise reverses cleanly.
      const phase=(start,span)=>smooth(clamp((s.frost-start)/span,0,1));
      const cover=clamp((s.frost-.20)/.435,0,1),night=phase(.472,.528);
      if(coverage!==cover){
        // Snow catches first on raised banks, then fills in between them.
        for(let i=0,k=0;i<points.count;i++){
          const snow=smooth(clamp((cover-settle[i])/.54,0,1));
          for(let j=0;j<3;j++,k++)surface.array[k]=mix(turf[k],winter[k],snow);
        }
        surface.needsUpdate=true;coverage=cover;
        for(const crown of crowns){
          crown.visible=cover<1;crown.scale.setScalar(1-cover);
        }
      }
      meadow.scale.y=1-phase(0,.145);meadow.visible=meadow.scale.y>0;
      townShadow.opacity=phase(.095,.214);streetLight.opacity=night*.407;
      for(const {row,glass,delay} of streets){
        const rise=phase(delay,.196);
        row.visible=rise>0;
        row.position.y=-2.54*(1-rise);row.scale.y=.288+.712*rise;
        glass.color.set(0x698798).lerp(litPane,phase(.481+delay*2.55,.184));
        if(delay<.117)glass.color.multiplyScalar(delay===.086?.205:.472);
      }
      const tree=phase(.066,.239);
      festiveTree.visible=tree>0;festiveTree.scale.set(1,tree,1);festiveTree.position.y=deck*(1-tree);
      for(const [m,a,b,start,span] of palette)m.color.lerpColors(a,b,span?phase(start,span):night);
      const yard=smooth(clamp((p.d-32)/19,0,1));
      sky.intensity=mix(1.84+.205*yard,.961+.062*yard,night);
      skyLine.color.multiplyScalar(mix(2.89,1.269,night));
      mats.limbs.color.multiplyScalar(mix(3.21,1.047,night));
      film.opacity=mix(.416,.242,night);
      sky.groundColor.set(0xd0a47d).lerp(tone.set(0xb5b0af),night);
      sun.intensity=mix(3.025+.473*yard,1.812-.186*yard,night);
      sun.color.lerp(tone.set(0xfff7ea),yard*(1-night)*.871);
      mats.lacquer.reflectivity=mix(.232,.165,night);
      mats.copper.reflectivity=mix(.74,.477,night);
      mats.enamel.emissiveIntensity=mix(.375,.061,night);
      mats.glass.color.set(0xa6b3bd).lerp(litPane,phase(.391,.244));
      postLight.intensity=night*3.468;treeLight.intensity=night*2.595;
      head.intensity=night*33+1;beam2.intensity=night*41+1;
      for(const pool of beamPools)pool.opacity=night*.296;
      lightsMat.opacity=night*.683;reflection.opacity=mix(.929,.549,night);
      reflection.color.set(0xffedcd).lerp(tone.set(0xb3d3fb),night);
      shelfLight.opacity=.135+.32*night;floorLight.opacity=night*.515;
      mats.polish.color.setScalar(mix(.312,1.083,smooth(clamp((32-p.d)/18,0,1)))*(.938+.113*cos(p.a*3.1)));
      mats.glint.opacity=night*.753*smooth(clamp((25-p.d)/8,0,1));
      mats.glint.visible=mats.glint.opacity>0;
      const flash=warning();
      mats.signal.color.set(ready()||s.mail!=='在车'?0x79f6bf:0xffbd3d).multiplyScalar(1+flash*1.1);
      guide.color.copy(mats.signal.color);guide.opacity=ready()||s.mail!=='在车'?1:.86+flash*.14;
      scene.fog.near=p.d*.975+1.5;scene.fog.far=scene.fog.near+mix(29,19,night)+p.d*.329;
      // Keep the windows behind the station legible. Retain the short
      // mist over the opposite bend and the cutting beside the lighthouse.
      const through=smooth(clamp((cos(p.a)-.374)/.466,0,1))*smooth(clamp((p.z+.4)/4.7,0,1))*
        smooth(clamp((p.d-6)/9,0,1));
      const bay=smooth(clamp((sin(p.a)-.864)/.102,0,1))*smooth(clamp((p.z-3.8)*.518,0,1));
      const room=Math.max(through,yard,.821*bay);
      scene.fog.far+=room*68;
      scene.fog.color.lerp(tone.set(0x607790),room*night*.879);
      scene.background.copy(scene.fog.color);
      camera.aspect=w/h;camera.fov=p.fov;camera.updateProjectionMatrix();
      camera.position.set(p.x+p.d*cos(p.b)*sin(p.a),p.y+p.d*sin(p.b),p.z+p.d*cos(p.b)*cos(p.a));
      camera.lookAt(p.x,p.y,p.z);
      const freight=-19.12+(10.62-s.time)*2.245;
      let corner=0;
      for(const c of fleet){
        couple(c,c.line?freight:s.metres);
        const {x,z}=c.body.position,dx=cos(c.body.rotation.y),dz=sin(c.body.rotation.y);
        for(let i=0;i<4;i++){
          const u=c.length*(i===0||i===3?-.63:.63),v=i<2?1.077:-1.077;
          strip.setXYZ(corner++,x+dx*u+dz*v,.236,z-dz*u+dx*v);
        }
      }
      strip.needsUpdate=true;
      for(const {link,front,rear,length} of links){
        const a=front.body.rotation.y,b=rear.rotation.y;
        const x=front.body.position.x-cos(a)*front.length*.474,z=front.body.position.z+sin(a)*front.length*.474;
        const u=rear.position.x+cos(b)*length*.474,t=rear.position.z-sin(b)*length*.474;
        link.position.set((x+u)*.5,0,(z+t)*.5);link.rotation.y=Math.atan2(z-t,u-x);link.scale.x=hypot(u-x,z-t);
      }
      for(const {axle,r,line} of drivers)axle.rotation.z=(line?freight:-s.metres)/r;
      const crank=-s.metres/.308;
      piston.position.set(.15*cos(crank),.539+.15*sin(crank),0);
      fall.visible=degree>.045&&!reduced;
      if(fall.visible){
        fall.material.opacity=degree*.742;
        for(let i=0;i<dots.length;i+=3){
          dots[i]=origins[i]+.391*sin(i+s.time*.71);
          dots[i+1]=(origins[i+1]+11-s.time*(.438+.041*(i%11))%11)%11;
          dots[i+2]=origins[i+2]+.223*cos(i+s.time*.53);
        }
        flakes.attributes.position.needsUpdate=true;
      }
      const pressure=clamp(Math.abs(s.speed)/cruise,0,1);
      for(let j=0;j<vapour.length;j++){
        const cloud=vapour[j],u=(s.time*.678+j/vapour.length)%1;
        const age=Math.max(0,u*18.5-(s.time-nextPuff+.08)/.08),i=Math.floor(age);
        const q=rail(mix(trail[i],trail[i+1],age-i)+1.026);
        cloud.visible=!reduced;
        cloud.position.set(q.x-.78*u*u+.184*sin(j)*u,2.179+u*(2.5-.56*pressure),q.z+.265*cos(j)*u);
        cloud.material.opacity=(.154+.29*pressure)*(1-.484*u)*(1-smooth(u));
        cloud.scale.setScalar(.349+(1.634+.345*cos(j*2.4))*u);
      }
      plumes.visible=degree>.29&&!reduced;
      if(plumes.visible){
        for(let i=0;i<smoke.length;i+=3){
          const [x,y,z]=chimneys[Math.floor(i/18)],t=(s.time*.378+i/18)%1;
          smoke[i]=x-.84*t*t+.076*sin(i+s.time)*t;smoke[i+1]=y+1.68*t;smoke[i+2]=z+.145*cos(i)*t;
        }
        vents.attributes.position.needsUpdate=true;plumes.material.opacity=night*.277;
      }
      const flight=s.flight*1.1,u=clamp((flight-.36)/.68,0,1);
      // Highlight the same envelope on approach and just after the cut.
      const hatch=ready()?1:s.mail==='投递中'?1-smooth(clamp((flight-.187)/.262,0,1)):0;
      mats.hatch.emissiveIntensity=.196*hatch;
      mats.envelope.color.setScalar(.468+.532*hatch);
      const opening=smooth(clamp((flight-.177)/.183,0,1)),closing=smooth(clamp((flight-.56)/.38,0,1));
      mailDoor.position.x=-.838*(opening-closing);
      const lantern=reduced?0:smooth(clamp((flight-.017)/.079,0,1))*(1-smooth(clamp((flight-.324)/.511,0,1)));
      jamb.visible=doorFlare.visible=lantern>0;
      jamb.material.opacity=lantern;doorFlare.material.opacity=lantern*.695;
      // Cock the arm, follow through at release, then withdraw it before
      // the door shuts. The sling and bag share one point until release.
      const reachDoor=smooth(clamp((flight-.194)/.122,0,1));
      const release=smooth(clamp((flight-.267)/.093,0,1));
      const follow=smooth(clamp((flight-.36)/.109,0,1));
      const withdraw=smooth(clamp((flight-.444)/.252,0,1));
      const angle=.536+.287*release+.244*follow-.622*withdraw;
      sender.position.set(-.21,1.143,-.115-.501*reachDoor+.716*withdraw);
      sender.rotation.x=angle;
      sender.visible=flight>.194&&flight<.696;
      const age=flight+(s.mail==='签收'?s.time-s.signedAt:0);
      bag.visible=flight>.194;
      if(bag.visible){
        const lift=.82+.18*reachDoor;
        bag.scale.setScalar(lift);
        const grip=.536+.287*release;
        const startY=1.209+.445*sin(grip);
        const startZ=outer-.115-.501*reachDoor-.445*cos(grip);
        bag.position.set(mix(rail(s.metres-postOffset).x,pole,u),mix(startY,2.067,u)+5.42*u*(1-u),
          mix(startZ,hookZ,u));
        const swing=age-1.04,recoil=Math.max(0,swing);
        bag.rotation.z=reduced?0:swing>=0?.489*sin(10.3*recoil)*Math.exp(-2.01*recoil):-sin(PI*u)*.43;
        bag.rotation.x=reduced?0:-sin(PI*u)*.294;
        const unwind=reduced?0:smooth(clamp((recoil-.396)/.842,0,1));
        bag.rotation.y=1.89-.219*u-.898*unwind+(reduced?0:.28*sin(PI*u)-.179*sin(7*recoil)*Math.exp(-2.01*recoil));
      }
      // Trigger greetings by the engine's actual approach, including a slower second visit.
      const nose=target-distance()+1.31;
      const greet=reduced?0:smooth(clamp((age-.104)/.704,0,1))*(1-smooth(clamp((age-1.85)/1.07,0,1)));
      for(const {body,x,z,yaw,legs,arm,head,role} of waiting){
        const ahead=nose-x,pass=smooth(clamp((16-ahead)/7,0,1));
        const watch=reduced?0:smooth(clamp((ahead+8)/5,0,1))*pass;
        const faceTrain=Math.atan2(ahead,outer-z);
        body.rotation.y=mix(yaw,faceTrain,watch*(role==='keeper'?.53:.91));
        if(role==='walker'&&!reduced){
          const step=smooth(clamp((nose-.1)/3.95,0,1))*pass;
          const swing=.389*sin(tau*step);
          body.position.x=x+.472*(step-.5);
          body.position.z=z+.124*(step-.5);
          body.position.y=deck-.264*body.scale.y*(1-cos(swing));
          body.rotation.y=mix(yaw,body.rotation.y,smooth(clamp((step-.7)/.3,0,1)));
          legs[0].rotation.x=swing;legs[1].rotation.x=-swing;
        }
        if(role==='child'){
          const wave=Math.max(greet,watch*smooth(clamp((6-ahead)/3,0,1)));
          arm.rotation.z=wave*(1.85+.48*sin(s.time*8.74));
        }else if(role==='keeper'){
          const stride=.368*sin(tau*greet),nod=sin(PI*u);
          body.position.set(x+.241*greet,deck-.236*(1-cos(stride)),z+.188*greet);
          legs[0].rotation.x=stride;legs[1].rotation.x=-stride;
          body.rotation.y=mix(body.rotation.y,.728,greet);
          head.rotation.x=-greet*(.229+.321*nod);
          head.rotation.y=greet*(u*.492-.248);
          arm.rotation.x=-greet*.74;
          arm.rotation.z=mix(watch*.62,2.368+.437*sin(age*9.78),greet);
        }
      }
      renderer.render(scene,camera);
    }
    return {render};
  }
  function hint(cue=brakeCue()){
    const d=distance();
    if(s.note&&(!cue||!s.throttle))return s.note;
    if(s.mail==='投递中')return '邮袋飞往雾杉站';
    if(s.mail==='签收')return '邮袋已挂上黄杆'+(departureHint?'，可开车离站':'');
    if(ready())return '车门已对齐，投袋';
    if(cue==='prepare')return '准备制动，看三角进黄区';
    if(cue==='now')return s.throttle?'现在制动，对齐黄杆':'制动中';
    if(cue==='late')return (s.throttle?'先刹停，再':'制动中，停稳再')+(s.speed>0?'倒车':'前进');
    if(!s.throttle&&s.speed)return '制动中';
    if(d<0)return s.throttle<0?'倒车回黄区':'已过邮杆，倒车回到黄区';
    if(!s.speed)return d<7?'小步前进，靠近黄区':'点前进，靠近黄色邮杆';
    if(limited()&&s.throttle===cruise)return '进站限速，等三角进黄区';
    if(d<7)return '黄线内制动，停稳再投袋';
    return '到黄杆前制动，停稳再投袋';
  }
  function hud(c){
    const dark='#102329',gold='#ffd07e',paper='#fff6dc',muted='#cfd8ce',mint='#99edd0',selected=press&&!press.drag?press.action:hot;
    const write=(text,x,y,size,color=paper,weight=650,align='center',family=uiFont)=>label(c,text,x,y,size,color,weight,align,family);
    c.save();c.lineJoin='round';c.lineCap='round';
    const alignedNow=ready(),arrived=alignedNow||s.mail!=='在车',d=distance(),flash=warning(),cue=brakeCue();
    const gaugeVisible=Math.abs(d)<10.3&&s.mail==='在车';
    const fade=c.createLinearGradient(0,0,0,h);
    for(const [t,col] of [[0,'#03151f76'],[.18,'#03152100'],[small?(gaugeVisible?.69:.736):.744,'#03152100'],
      [small&&!gaugeVisible?.946:.863,small?'#05151fc5':'#05151f27'],[1,small?'#05141be8':'#05141b48']])fade.addColorStop(t,col);
    c.fillStyle=fade;c.fillRect(0,0,w,h);
    if(!small){
      c.save();c.translate(998,663);c.scale(1,.408);
      const veil=c.createRadialGradient(0,0,302,0,0,575);
      veil.addColorStop(0,'#05141bd6');veil.addColorStop(.52,'#05141b96');veil.addColorStop(1,'#05141b00');
      c.fillStyle=veil;c.fillRect(-575,-575,882,575);c.restore();
      c.save();c.shadowColor='#081018cc';c.shadowBlur=6;c.shadowOffsetY=2;
      for(const side of [-1,1])for(let i=0;i<3;i++)path(c,[46+side*(12-i*2),38+i*5,46+side*(24-i*4),38+i*5],gold,1.9);
      path(c,[46,26,38,38,42,38,35,47,44,47,44,53,48,53,48,47,57,47,50,38,54,38,46,26],gold,1.14,gold);
      write('雾 杉 邮 轨',85,42,25,paper,730,'left',printFont);
      c.restore();
    }
    const brakeNow=s.throttle&&(cue==='now'||cue==='late');
    const brakeColor=arrived?mint:cue==='late'?'#ff8b61':gold;
    const status=s.mail==='签收'?'雾杉站  ·  已签收':s.mail==='投递中'?'雾杉站  ·  投递中':ready()?'雾杉站  ·  已停稳':
      (s.note?'未投出  ·  ':'')+(d<0?'过杆  ':'距邮杆  ')+Math.abs(d).toFixed(1)+' 米';
    // Keep the distance, action and speed in one place. The scale expands
    // above the brake without changing where the operator reads them.
    const align=small?'left':'right';
    const row=small?(gaugeVisible?573:598):522,left=small?19:841;
    c.save();c.shadowColor='#071823';c.shadowBlur=5;c.shadowOffsetY=1;
    write(status,left,row,s.note?(small?17:19):small?19:21,s.note?gold:arrived?mint:paper,750,align);
    const gauge=(s.speed<0?'倒行  ':s.speed===0?'停车  ':'')+Math.abs(s.speed*3.6).toFixed(1)+' km/h';
    write(gauge,small?370:838,small?row:581,small?14:15,muted,620,'right');
    write(hint(cue),left,row+(small?25:29),small?15.6:16,s.note?paper:cue?brakeColor:arrived?mint:Math.abs(d)<4?gold:paper,s.note||cue?760:600,align);
    c.restore();
    if(gaugeVisible){
      // The forecast and door share the near edge of the track. Perspective
      // follows the model, so the edge of the zone is also the braking limit.
      const predicted=stopGap();
      if(s.view===0&&!motion&&Math.abs(s.yaw)<.65&&s.tilt>-.15&&Math.min(d,predicted)>=pole-east){
        const [u,v]=project(pole-d,.06,9.098),[x,y]=project(pole-predicted,.06,9.098);
        if(u>12&&u<w-12&&v>93&&v<(small?535:473)&&x>12&&x<w-12){
          const [a,b]=project(pole-d,.599,8.802);
          path(c,[a,b,u,v],dark,4.7);
          path(c,[a,b,u,v],arrived?mint:paper,1.88);
          oval(c,u,v,5.48,5.48,arrived?mint:paper,dark,2);
          c.save();
          const radius=cue==='now'&&s.throttle?11.8:9.6,top=y-8-radius*1.34;
          if(cue==='now'&&s.throttle){c.shadowColor='#ffb43f';c.shadowBlur=6;}
          path(c,[x-radius,top,x+radius,top,x,y-8,x-radius,top],dark,2,brakeColor);
          c.restore();
        }
      }
      // A fixed scale keeps the target the same size while reversing. The
      // forecast and door converge as the wheels come to rest.
      const x=small?134:w-283,y=small?634:516,span=small?112:129,unit=span/5.62;
      const left=x-reach*unit,right=x+reach*unit,zone=arrived?mint:gold;
      path(c,[x-span,y,x+span,y],'#081f28cc',5);
      path(c,[x-span,y,x+span,y],'#d3dddcb0',2);
      for(let j=-5;j<=5;j++){
        const tick=x+j*unit;
        path(c,[tick,y-3,tick,y+3],'#e9eee496',1.4);
      }
      if(flash){
        c.save();c.globalAlpha=flash;
        box(c,left-4,y-10,right-left+8,20,6,'#f3a13377',gold,2.1);
        c.restore();
      }
      box(c,left,y-7,right-left,14,4,arrived?'#2a8869dd':'#b27520e6',zone,1.8);
      path(c,[left,y-6,left,y+6],zone,2);path(c,[right,y-6,right,y+6],zone,2);
      const next=x+clamp(-predicted*unit,-span,span);
      path(c,[next-10,y-24,next+10,y-24,next,y-11,next-10,y-24],dark,1.8,brakeColor);
      oval(c,x+clamp(-d*unit,-span,span),y,6.6,6.6,arrived?mint:paper,dark,2);
      const key=x+span+(small?27:23),size=small?13.5:14;
      oval(c,key,y-23,4.4,4.4,arrived?mint:paper,dark,1);
      write('车门',key+15,y-23,size,arrived?mint:paper,630,'left');
      path(c,[key-6,y-5,key+6,y-5,key,y+3,key-6,y-5],brakeColor,1,brakeColor);
      write('预计停点',key+15,y-1,size,brakeColor,630,'left');
    }
    const top=small?36:43,bottom=h-(small?44:49);
    box(c,small?9:w-456,top-22,small?278:332,44,22,'#0b232cdd','#e9e4cb4d',1);
    box(c,small?9:w-431,bottom-26,small?249:296,52,26,'#0b232cea','#e9e4cb61',1);
    for(const [id,x,y,a,b,title] of controls()){
      const shot=id.startsWith('shot'),weather=id==='weather',send=id==='throw';
      const driving=id==='go'&&s.throttle>0||id==='back'&&s.throttle<0;
      const lit=shot?s.view===+id.slice(-1):id==='brake'?!s.throttle:driving&&!brakeNow;
      const active=send&&(arrived||s.mail==='投递中'),hover=selected===id;
      if(send||weather||lit||hover){
        let base=lit?paper:weather?'#0c2931dd':'#ffffff21';
        if(send)base=active?(s.mail==='签收'?gold:mint):hover?'#344343':'#162933e8';
        box(c,x-a*.5+2,y-b*.5+2,a-4,b-4,b*.5-2,base,hover?gold:weather||send&&!active?'#e9e4cb70':null,1.5);
      }
      if(id==='brake'&&cue&&s.throttle){
        c.save();
        if(cue==='prepare'&&!reduced){
          const remaining=Math.abs(stopGap())-reach;
          const progress=1-clamp(remaining/(1.5*Math.abs(s.speed)),0,1);
          const half=a-b+PI*(b-4)*.5;
          c.setLineDash([half*(.12+.88*progress),half*.88*(1-progress)]);
        }
        box(c,x-a*.5+2,y-b*.5+2,a-4,b-4,b*.5-2,brakeNow?brakeColor:'#ffb43f30',brakeColor,2.6);
        c.restore();
      }else if(!s.throttle&&!s.speed&&!arrived&&id===(d>0?'go':'back')){
        box(c,x-a*.5+2,y-b*.5+2,a-4,b-4,b*.5-2,'#ffb43f21',gold,1.8);
      }else if(s.suggest===id){
        c.save();c.globalAlpha=flash;
        box(c,x-a*.5+1,y-b*.5+1,a-2,b-2,b*.5-1,'#ffac3360',gold,2.5);
        c.restore();
      }
      const col=active||lit||id==='brake'&&brakeNow?dark:send&&!hover?'#bbc5be':paper;
      let tx=x;
      if(weather&&!small){
        tx+=11;
        const u=x-29;
        if(s.night){
          oval(c,u,y,4.8,4.8,gold);
          for(let j=0;j<8;j++){
            const t=j*PI/4;
            path(c,[u+cos(t)*7,y+sin(t)*7,u+cos(t)*9.4,y+sin(t)*9.4],gold,1.25);
          }
        }else for(let j=0;j<6;j++){
          c.save();c.translate(u,y);c.rotate(j*PI/3);
          path(c,[0,0,0,-9,0,-6,3,-8,0,-6,-3,-8],paper,1.24);c.restore();
        }
      }else if(send){
        tx+=13;
        box(c,x-31,y-6,17,13,2,null,col,1.7);
        path(c,[x-30,y-5,x-22.5,y+.5,x-15,y-5],col,1.7);
      }else if(!shot&&!weather){
        const u=x-(small?21:24),side=id==='go'?1:-1;tx+=8;
        if(id==='brake')for(const q of [-1,1])box(c,u+q*3-1.6,y-6,3.2,12,1,col);
        else path(c,[u-side*4,y-6,u+side*5,y,u-side*4,y+6],null,1,col);
      }
      write(id==='brake'&&cue==='late'&&s.throttle?'刹停':title,tx,y+.5,weather?small?14:14.5:shot?small?14.5:16:small?15.7:17.5,col,lit||send?770:620);
    }
    c.restore();
  }
  function draw(c){
    stage??=makeStage3D();
    const renderer=stage.renderer(c,w,h);
    world??=model(c,renderer);
    world.render();c.drawImage(renderer.domElement,0,0,w,h);hud(c);
  }
  function replay(frame){
    const events={110:'2',126:'s',313:'s',438:'1',680:'3',826:'4',936:'1',
      1127:'4',1232:'1',1452:' ',1512:'Enter',1572:'ArrowLeft',1687:' ',1734:'Enter',1830:'ArrowRight',1854:'1'};
    if(events[frame])key(events[frame]);
    return frame>=1938;
  }
  function describe(){
    return '雾杉邮轨，'+shots[s.view]+'，'+(s.night?'雪夜':'晴昼')+'，'+
      (s.speed===0?'已停车':s.speed<0?'倒车':'前进')+'，'+Math.abs(s.speed*3.6).toFixed(1)+' 千米每小时，'+
      (distance()<0?'已过邮杆':'距邮杆')+Math.abs(distance()).toFixed(1)+' 米，邮袋'+s.mail+'，'+hint();
  }
  resize(1280);
  return {state:s,get w(){return w;},get h(){return h;},draw,tick,resize,down,move,up,key,blur,replay,describe,
    hover(p){hot=p?hit(p):'';},dispose(){stage?.dispose();stage=world=null;}};
}
