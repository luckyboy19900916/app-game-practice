// 雾杉邮轨。所有距离沿钢轨量取。车厢、镜头、站距和输入重放共用这条线。
function trestle(store,reduced=false){
  const PI=Math.PI, {sin,cos,hypot}=Math, smooth=t=>t*t*(3-2*t);
  const outer=8.15, inner=6.38, east=13, west=r=>r===inner?11.57:13;
  const loop=r=>2*(east+west(r))+tau*r;
  const cruise=2.6, brake=5.1, pole=5.9, reach=1.12, postOffset=5.21, target=pole+postOffset;
  const s={time:0,metres:-50.6,speed:cruise,throttle:cruise,view:0,night:true,frost:1,
    yaw:0,tilt:0,zoom:1,mail:'在车',flight:0,signedAt:0,note:'',remaining:0,suggest:''};
  const shots=['跟车','全桌','站台','近看'], touches=new Map();
  const tableAngle=()=>small?1.494:-.119;
  const trail=new Float64Array(21).fill(s.metres);
  let nextPuff=.08,departureHint=false;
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
  // Integrate the throttle ramp once for both movement and the advance warning.
  function advance(dt){
    const delta=s.throttle-s.speed,a=s.throttle?2.8:brake,span=Math.min(dt,Math.abs(delta)/a);
    const speed=span<dt?s.throttle:s.speed+Math.sign(delta)*a*span;
    return {speed,travel:(s.speed+speed)*span*.5+speed*(dt-span)};
  }
  const stopGap=(speed=s.speed,travel=0)=>distance()-travel-speed*Math.abs(speed)/(2*brake);
  function brakeCue(){
    if(s.mail!=='在车'||!s.speed)return '';
    const dir=Math.sign(s.speed),gap=dir*stopGap();
    if(gap< -reach)return dir<0&&distance()>7?'':'late';
    if(gap<=reach)return 'now';
    if(s.throttle*dir<=0)return '';
    const {speed,travel}=advance(.9);
    return dir*stopGap(speed,travel)<=reach?'prepare':'';
  }
  function pose(){
    const q=rail(s.metres),v=s.view,arc=sin(q.a)**2;
    let x,y,z,d,a,b,fov;
    if(!v){
      const station=smooth(clamp((13-Math.abs(distance()))/9,0,1));
      const offset=small?1+station*1.06:2.13;
      // On the bend, look into the gap between the lines. Near the station the
      // mobile camera eases back to frame the red mail door and the yellow post.
      x=q.x-cos(q.a)*offset-sin(q.a)*arc*.93;
      z=q.z+sin(q.a)*offset-cos(q.a)*arc*.93;
      y=small?1.21:1.14;
      d=small?11.2+station*2.7:17.7+arc*1.25;
      a=q.a+(small?.87:.65)+arc*.041;
      b=(small?.54:.49)+arc*.254-station*(small?.03:.126);
      fov=small?59:29;
      if(s.mail==='签收'&&!small&&!reduced){
        // The departure shot holds the station and its receipt as the train
        // pulls away, then returns to the cab before the next bend.
        const panorama=smooth(clamp((s.time-s.signedAt)/1.44,0,1))*smooth(clamp((13-Math.abs(distance()))/10,0,1));
        x=mix(x,target-distance()-8.74,panorama);y=mix(y,2.92,panorama);z=mix(z,4.49,panorama);
        d=mix(d,22.45,panorama);a-=panorama*.972;b=mix(b,.319,panorama);fov+=panorama*4.3;
      }
    }else if(v===1){
      x=small?3.9:0;y=small?-4.8:-4.62;z=small?-1.6:0;d=small?92:56.2;
      a=tableAngle();b=small?.835:.389;fov=small?45.4:39.5;
    }else if(v===2){
      x=small?5.31:4.7;y=1.3;z=5.3;
      d=small?14.8:12.48;a=small?.53:.23;b=small?.56:.381;fov=small?58:32;
    }else{
      x=small?4.375:4.73;y=small?1.26:1.03;z=5.12;
      d=small?7.88:5.74;a=small?.36:.235;b=small?.54:.345;fov=small?67:44;
    }
    // Zoom through the lens rather than pushing the eye through a car or eave.
    const p={x,y,z,d,a:a+s.yaw,b:clamp(b+s.tilt,v===3?.31:.16,1.35),
      fov:Math.atan(Math.tan(fov*PI/360)/s.zoom)*360/PI};
    if(motion){
      const {from,u}=motion,t=small&&v===1&&!motion.across?1-(1-u)**3*(1+3*u):smooth(u);
      p.a+=tau*Math.round((from.a-p.a)/tau);
      const arc=sin(PI*t);
      const harbour=motion.across&&!small;
      for(const k in p)p[k]=mix(from[k],p[k],t);
      // Keep the locomotive and light together as the eye clears the quayside.
      p.b=Math.min(1.43,p.b+motion.lift*arc*(harbour?.7+.75*t:1));
      if(harbour){
        p.x+=2.79*arc*sin(p.a);p.z+=2.79*arc*cos(p.a);
      }
      if(motion.across&&small){
        p.x+=3.92*arc*cos(p.a);p.z-=3.92*arc*sin(p.a);
      }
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
  function cameraTo(id){
    const from=pose(),far=s.view===1||id===1;
    // Allow room to clear the town on the way back from the far track.
    const across=!s.view&&id===1&&cos(from.a-tableAngle())<0;
    s.view=id;s.yaw=s.tilt=0;s.zoom=1;
    motion=reduced?null:{from,u:0,across,duration:far?1.35:.85,lift:across?(small?.54:.493):far?.25:.12};
  }
  function controls(){
    const top=small?36:43,bottom=h-(small?44:49),start=small?43:w-415,inc=small?70:83;
    return [
      ...shots.map((name,i)=>['shot'+i,start+inc*i,top,inc-2,small?45:44,name]),
      ['weather',w-(small?47:67),top,small?77:96,small?45:44,s.night?'晴昼':'雪夜'],
      ['back',small?49:w-384,bottom,small?78:94,54,'倒车'],
      ['brake',small?134:w-283,bottom,small?87:104,54,'制动'],
      ['go',small?218:w-182,bottom,small?77:94,54,s.throttle===cruise?'加速':s.throttle>cruise?'巡航':'前进'],
      ['throw',w-(small?65:76),bottom,small?111:113,54,s.mail==='签收'?'再寄':s.mail==='投递中'?'飞送':'投袋']
    ];
  }
  function hit(p){
    for(const [id,x,y,a,b] of controls())if(Math.abs(p.x-x)<=a*.5&&Math.abs(p.y-y)<=b*.5)return id;
    const [x,y,k]=project(4,1.7,4.1);
    if(k&&Math.abs(p.x-x)<4.35*k&&Math.abs(p.y-y)<Math.max(28,k*1.65))return s.view===2?'shot3':'shot2';
    for(let i=0;i<14;i++){
      const q=rail(s.metres-i),[x,y,k]=project(q.x,1,q.z);
      if(k&&hypot(x-p.x,y-p.y)<Math.max(22,k*1.2))return 'shot0';
    }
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
      if(!ready()&&(aligned()||brakeCue())){
        note('车还在动，先制动停稳','brake');
      }else if(!aligned()){
        if(distance()<0)note('已过邮杆，倒车补投','back');
        else note('未到邮杆，继续前进','go');
      }else{
        s.mail='投递中';s.flight=0;
        cameraTo(2);
      }
    }else if(id==='brake')s.throttle=0;
    else if(id==='go'){
      s.throttle=s.throttle===cruise?4.6:s.throttle>0?cruise:
        !s.speed&&Math.abs(distance())<7&&s.mail==='在车'?1.16:cruise;
    }else if(id==='back')s.throttle=s.throttle===-1.16?-cruise:-1.16;
    if(s.throttle)departureHint=false;
  }
  function down(p){
    const id=hit(p);
    touches.set(p.id,p);
    if(touches.size===2){
      const [a,b]=[...touches.values()];
      pinch={d:Math.max(1,hypot(a.x-b.x,a.y-b.y)),zoom:s.zoom};press=null;return true;
    }
    press={...p,action:id,pan:!id||id.startsWith('shot')&&p.y>72,drag:false,yaw:s.yaw,tilt:s.tilt};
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
      if(hypot(dx,dy)>6)press.drag=true;
      if(press.pan&&press.drag){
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
    if(!cancel&&!q.drag&&q.action!=='brake'&&hypot((p.x??q.x)-q.x,(p.y??q.y)-q.y)<10)command(q.action);
    return true;
  }
  function blur(){press=pinch=null;hot='';touches.clear();}
  function key(k,repeat){
    const id={'1':'shot0','2':'shot1','3':'shot2','4':'shot3',ArrowLeft:'back',ArrowRight:'go',
      ' ':'brake',s:'weather',Enter:'throw',Escape:'shot0','+':'in','=':'in','-':'out'}[k.length===1?k.toLowerCase():k];
    if(!id)return false;
    if(id==='in'||id==='out')s.zoom=clamp(s.zoom*(id==='in'?1.14:1/1.14),.78,1.65);
    else if(!repeat)command(id);
    return true;
  }
  function tick(dt){
    s.time+=dt;
    if(motion&&(motion.u+=dt/motion.duration)>=1)motion=null;
    s.frost+=clamp(+s.night-s.frost,-dt*.88,dt*.88);
    const start=s.metres,{speed,travel}=advance(dt);
    s.metres+=travel;s.speed=speed;
    if(s.note&&((s.remaining-=dt)<=0||!speed&&s.suggest==='brake'||
      s.suggest!=='brake'&&(aligned()||brakeCue())))s.note=s.suggest='';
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
    if(small!==slim){blur();motion=null;}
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
    sun.position.set(-16,29,14);sun.castShadow=true;
    sun.shadow.mapSize.set(2048,2048);
    Object.assign(sun.shadow.camera,{left:-28,right:28,top:25,bottom:-25,near:1,far:78});
    sun.shadow.bias=-.00015;sun.shadow.normalBias=.018;sun.shadow.radius=1.6;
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
    const glow=bitmap(128,128),g=glow.createRadialGradient(64,64,0,64,64,64);
    for(const [t,col] of [[0,'#fff'],[.11,'#ffffffa7'],[.33,'#ffffff43'],[.68,'#ffffff0d'],[1,'#ffffff00']])g.addColorStop(t,col);
    glow.fillStyle=g;glow.fillRect(0,0,128,128);
    const bloom=texture(glow),phong=opts=>new T.MeshPhongMaterial({vertexColors:true,...opts});
    // Frosted workshop glass. The trees outside are painted once in the glazing.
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
    const glazing=bitmap(64,128),filament=glazing.createRadialGradient(32,94,0,32,89,102);
    for(const [t,col] of [[0,'#fffffc'],[.47,'#fff8e2'],[.89,'#ffb879'],[1,'#d58c59']])filament.addColorStop(t,col);
    glazing.fillStyle=filament;glazing.fillRect(0,0,64,128);
    const mats={
      paint:phong({shininess:13,specular:0x141619}),
      metal:phong({shininess:43,specular:0x797267}),
      wood:phong({map:texture(grain),shininess:22,specular:0x211c1a}),
      stone:phong({map:texture(flecks),shininess:4,specular:0x0b0c0e}),
      ballast:phong({map:texture(gravel),shininess:3,specular:0x090806}),
      glint:new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),
      snow:phong({shininess:12,specular:0x302d2c}),
      needle:phong({side:T.DoubleSide,shininess:7,specular:0x11151c}),
      branch:phong({side:T.DoubleSide,shininess:12,specular:0x28272a}),
      drift:phong({shininess:12,specular:0x252731}),
      glass:new T.MeshBasicMaterial({vertexColors:true,map:texture(glazing)}),
      bulb:new T.MeshBasicMaterial({vertexColors:true}),
      signal:new T.MeshBasicMaterial({vertexColors:true}),
      window:new T.MeshBasicMaterial({vertexColors:true,map:texture(glass)}),
      water:phong({map:texture(flecks),specular:0x52667a,shininess:70})
    };
    for(const id of ['wood','stone','water','ballast'])mats[id].map.wrapS=mats[id].map.wrapT=T.RepeatWrapping;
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
        if(id==='glass'||id==='window')p.tex.push(att.uv.getX(j),att.uv.getY(j));
        else if(id==='ballast'&&n.y>.9)p.tex.push(v.x*.49,v.z*.74);
        else if(textured){
          const u=att.uv.getX(j),q=att.uv.getY(j);
          const sx=Math.abs(att.normal.getX(j))>.7?d:a,sy=Math.abs(att.normal.getY(j))>.7?d:b;
          if(id==='wood'&&sy>sx)p.tex.push(q*sy*.48,off+u*sx*2.7);
          else p.tex.push(u*sx*.52,off+q*sy*(id==='wood'?2.7:.6));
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
    const sparks=[];
    function lamp(x,y,z,r=.044,col=0xffe6aa){
      chip(col,x,y,z,r,r*1.17,r,'bulb');sparks.push(x,y,z);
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
    // On the straight the bed and rails share a section, with no buried end caps.
    const section=cube.clone(),indices=cube.index.array;
    section.setIndex([...indices.slice(12,18),...indices.slice(24)]);
    for(const r of [outer,inner]){
      const len=loop(r),steps=Math.floor(len/.265),spacing=len/steps;
      for(let i=0;i<steps;i++){
        const p=rail(i*spacing,r),{x,z,a}=p,dx=sin(a),dz=cos(a);
        if(i%3===0)shade(x,z,1.2,1.03,a,.8);
        const straight=a===0||a===PI,near=a===0&&x>-9.7&&x<11.9,profile=straight?section:cube;
        shape(profile,0xe6d9cd,x,.025,z,spacing*(straight?1:1.17),.105,1.39,'ballast',0,a);
        block(0x302322,x,.077,z,.182,.013,1.259,'paint',0,a);
        block(pick([0x70462f,0x684431,0x57372e]),x,.096,z,.141,.069,1.22,'wood',0,a);
        for(const side of [-.39,.39]){
          const xx=x+dx*side,zz=z+dz*side;
          block(0x473b35,xx,.145,zz,.132,.034,.186,'paint',0,a);
          shape(profile,0x854c35,xx,.171,zz,spacing*(straight?1:1.11),.083,.05,'paint',0,a);
          shape(profile,0xbcc3ca,xx,.214,zz,spacing*(straight?1:1.1),.032,.066,'metal',0,a);
          if(near){
            for(const sign of [-1,1])block(0xac9273,xx,.171,zz+.062*sign,.072,.036,.059,'metal',.26*sign);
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
    // The same lamps colour the window glass, the polished platform and the rail crowns.
    const panes=[[.031,0xffdb94,.83],[.641,0xffc972,.51],[1.251,0xa35b36,.16],
      [4.165,0xffad5c,.59],[4.92,0xffdf96,.66],[5.675,0xffe6ae,.88]];
    const reflected=[...panes,[-1.013,0xffd69a,.54],[7.76,0xffa041,.65],[9.81,0xffd798,.74]];
    const bands=batch('glint'),incoming=color(0);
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
        for(const side of [-.029,.029]){
          bands.pos.push(x,.233,z+side);bands.normal.push(0,1,0);bands.tex.push(0,0);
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
      const warm=pick([0xffb556,0xf7cb84,0xffefb8,0x985e43,0xc77942]);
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
      const rise=a*.61,back=z-d,peak=h+rise,half=a*.5,angle=Math.atan2(rise,half);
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
        for(const [dy,col,id] of [[-.015,beam,'wood'],[.11,0xf6f7fa,'snow']])
          block(col,x+side*half*.53,h+rise*.47+dy,z-d/2,roofLength,.139,d+.48,id,0,0,-angle*side);
        block(0x30191a,x+side*half*.53,h+rise*.47,z+.235,roofLength,.168,.104,'wood',0,0,-angle*side);
        if(front){
          for(let j=1;j<=9;j++){
            const t=j/9;
            lamp(x+half*side*t,h+rise*(1-t)-.014,z+.306,.031);
          }
          for(let j=0;j<10;j++)
            orb(0xf7f8fb,x+half*side*1.082,h+rise*(-.082)+.117,z+.15-j*(d+.31)/9,.11,.08,.2,'snow');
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
      if(x===-7.09||x===4.92||x===1.057)chimneys.push([cx,peak+.35,z-d*.68]);
      block(0x874737,cx,peak-.27,z-d*.68,.35,1.06,.39,'stone');
      block(beam,cx,peak+.207,z-d*.68,.43,.126,.46,'wood');
      block(ivory,cx,peak+.283,z-d*.68,.406,.077,.447,'snow');
    }
    house(-10.06,3.54,2.52,2.47,2.98,0x9b5440,true);
    house(-7.09,3.89,2.88,2.7,3.53,0xb18355,true);
    street(0);
    house(-4.18,3.51,2.52,2.32,3.03,0x76504a,true);
    house(-1.74,3.7,2.022,2.67,3.37,0x8e5150,true);
    street(.044);
    // The platform and mail office stay open year round.
    // Leave a sightline past the ticket office into the snowy lane.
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
    for(const spec of [[-1.33,-.74,2.11,2.065,3.02,0xa37e59],
      [1.057,-2.324,2.239,2.475,3.4,0x73433d],[4.436,-1,2.21,2.3,2.72,0xbe6d47],
      [10.15,-1.38,2.49,2.54,3.45,0xa4754f],[12.68,-1.77,2.14,2.53,2.37,0x8f4e3d]])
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
    const deck=.393;
    block(0x522d22,4.54,.148,4.345,11.43,.284,2.502,'wood');
    for(let j=0;j<62;j++){
      const x=-1.073+.184*j;
      const tint=pick([0x9f613d,0x582e21,0x84472e,0x713421,0xb0734d]);
      block(tint,x,.338,4.34,.179,.11,2.51,'wood');
      for(const z of [4.1,5.411])chip(0x513328,x,deck+.001,z,.012,.007,.012,'metal');
    }
    // Warm trapezoids line up with the station windows. The plank joints, rivets
    // and long streaks break the highlights into individual board reflections.
    const polish=bitmap(1536,336),plank=1536/62;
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
      [5.124,132,'#ffce87b9'],[6.28,85,'#ffc05681'],[7.779,151,'#ffb04e9b'],[9.8,87,'#fff3c6b5']]){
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
    const postZ=5.278;
    block(0xfabf44,pole+.357,1.462,postZ,.088,2.138,.092,'metal');
    cyl(ink,pole+.357,.552,postZ,.116,.318,'metal');
    block(0xffc248,pole+.156,2.279,postZ,.696,.079,.081,'metal');
    rod(brass,[pole+.359,1.916,postZ],[pole+.008,2.275,postZ],.044,'metal');
    cyl(brass,pole,2.154,postZ,.022,.199,'metal');
    for(const y of [2.518,2.623,2.714])shape(cone,0xffffff,pole+.357,y,postZ,.16-(y-2.518)*.35,.17,.16-(y-2.518)*.35,'signal');
    sign(scene,'邮',pole+.357,1.696,postZ+.078,.348,.383,'#ffb637','#3a2a19');
    for(const i of [-1,1]){
      const x=pole+i*reach;
      block(0xffffff,x,.405,5.379,.094,.021,.368,'signal');
      block(0xffffff,x,.221,8.986,.114,.332,.093,'signal');
      block(0xffffff,x,.382,8.986,.237,.073,.131,'signal');
    }
    const marker=bitmap(256,64);
    marker.fillStyle='#fff9db';marker.fillRect(0,4,256,7);
    for(const x of [0,246])marker.fillRect(x,4,10,54);
    const guide=lightPool(scene,marker,pole,.032,9.276,reach*2,.465);
    const postLight=new T.PointLight(0xffb659,3,4.4,1.55);
    postLight.position.set(4.435,1.735,4.13);scene.add(postLight);
    const treeLight=new T.PointLight(0xffb366,3,4.8,1.6);
    treeLight.position.set(7.352,1.822,4.75);scene.add(treeLight);
    flush();
    // Each figure turns about its feet. Only the walker and the two greeting arms need joints.
    const waiting=[],coatShape=new T.CylinderGeometry(.104,.151,.323,9);
    function traveller(x,z,size,coat,hat,stride,yaw,role){
      const body=group(),legs=[],walking=role==='walker',keeper=role==='keeper';
      body.scale.setScalar(size);body.position.set(x,deck,z);
      footprint(x,z,size*(walking?34:26),size*61);
      const ballAt=(col,u,y,d,r)=>orb(col,u,y,d,r,r,r);
      for(const side of [-1,1]){
        const u=.053*side;
        rod(ink,[u,.32,0],[u,.056,side*stride],.067);
        block(pick([0x482519,0x38211c,0x482d25]),u,.039,.024+side*stride,.082,.081,.138);
        if(walking){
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
      ballAt(0xf3b682,0,.697,0,.119);ballAt(0x673323,0,.711,-.044,.114);
      for(const side of [-1,1])ballAt(ink,.041*side,.701,.11,.013);
      cyl(hat,0,.585,0,.133,.066);
      block(hat,.054,.506,.117,.055,.175,.021);
      cyl(hat,0,.803,0,.136,.086);
      if(keeper)block(ink,0,.764,.125,.198,.033,.11);
      else{ballAt(hat,0,.817,0,.113);ballAt(ivory,0,.927,0,.051);}
      for(const y of [.374,.443,.512])ballAt(brass,-.017,y,.121,.011);
      flush(body);
      let arm;
      if(salute){
        arm=group(body);arm.position.set(.106,.514,.012);
        block(coat,.061,-.075,.008,.072,.227,.072,'paint',0,0,.566);
        orb(keeper?0x623b27:0xf9dfaa,.121,-.177,.008,.053,.057,.053);flush(arm);
      }
      waiting.push({body,x,z,yaw,legs,arm,role});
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
    footprint(7.76,3.737,58);footprint(pole+.357,postZ,23,68);
    lightPool(scene,contact,4.539,.395,4.34,11.408,2.506,false);
    flush();
    function fir(x,z,h,y=0,festive=false){
      const base=h*.206,levels=festive?10:7;
      if(!y)shade(x,z,base*1.47,base*1.34);
      cyl(0x503225,x,y+h*.32,z,h*.029,h*.635,'wood');
      const tilt=random()*tau;
      for(let j=0;j<levels;j++){
        const f=j/levels,r=base*(1-f*.869),b=y+h*(.182+f*.79),count=festive?15:10;
        const top=[x,b+h*(.186-.061*f),z];
        for(let i=0;i<count;i++){
          const a=tilt+(i+j*.46)*tau/count,radius=r*range(.726,1.104),end=b-.047*h*random();
          const point=(angle,d,height)=>[x+cos(angle)*d,height,z+sin(angle)*d];
          const left=point(a-.36,radius*.73,end+.025*h),right=point(a+.36,radius*.73,end+.018*h),tip=point(a,radius,end);
          face(pick([0x183b32,0x1b4e40,0x2d5947]),top,left,tip);
          face(pick([0x2c5e40,0x315644,0x1b463b]),top,tip,right);
          if(!festive){
            const cap=[x,top[1]+h*.013,z],nose=point(a,radius*.961,end+.021*h);
            const tint=pick([0xdee6ef,0xf5f9fb,0xd6e0e9,0xc5d5e0]);
            face(tint,cap,point(a-.36,radius*.647,end+.05*h),nose,'branch');
            face(tint,cap,nose,point(a+.36,radius*.67,end+.046*h),'branch');
            if(h>1.8){
              const u=point(a,radius*.38,end+.109*h),side=i%2?1:-1;
              face(0x1c493e,u,point(a+side*.21,radius*.898,end-.009*h),tip);
              face(0xdbe6ee,u,point(a+side*.22,radius*.879,end+.004*h),nose,'branch');
            }
          }
        }
      }
      shape(cone,festive?0x286042:0xf9fafc,x,y+h*.927,z,base*.18,h*.164,base*.18,festive?'paint':'branch');
      if(!festive)return;
      let previous;
      for(let i=0;i<=152;i++){
        const f=i/152,a=f*tau*6.86,b=y+h*(.175+.736*f),r=base*(1.015-f*.841);
        const point=[x+cos(a)*r,b,z+sin(a)*r];
        if(previous)rod(0x886231,previous,point,.011);
        if(i%2)lamp(...point,.045,i%7?0xffebad:0xff9f70);
        else chip(i%4?red:brass,...point,.068,.084,.068,'metal');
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
    fir(7.76,3.737,4.06,deck,true);flush(festiveTree);
    const trees=[[-13.8,4.682,2.81],[-12.277,3.135,2.095],[-12.312,4.933,1.51],[-15.35,2.653,3.476],
      [-15.157,3.65,2.07],[-15.995,-.984,3.18],[-16.49,.551,1.94],[-14.64,-4.22,1.973],[-15.46,-3.231,2.293],
      [-2.661,-4.481,2.891],[3.3,-4.364,2.12],[13.521,2.59,2.056],[12.649,4.118,2.344],[15.204,4.116,1.268]];
    for(let i=0;i<48;i++){
      const m=-57+i*1.24;
      if(m>-13&&m<12)continue;
      const p=rail(m,outer+range(1.33,3.86));
      trees.push([p.x,p.z,range(1.24,3.267)]);
    }
    for(let i=0;i<35;i++){
      const p=rail(15+i*1.037,outer+range(1.81,3.79));
      trees.push([p.x,p.z,range(1.29,3.74)]);
    }
    for(const [x,z,h] of trees)fir(x,z,x>11&&x<19&&z>8.5?h*.451:h);
    flush();
    // Wind packs a short crest against the verge and feathers the lee into
    // the soil. Reuse one gridded patch in the existing seasonal batch.
    const bank=new T.PlaneGeometry(2,2,8,4).rotateX(-PI/2),crest=bank.attributes.position;
    for(let i=0;i<184;i++){
      const m=range(-51,51),radius=range(9.68,12.148),p=rail(m,radius),r=range(.163,.88);
      const h=range(.114,.351)*r,phase=random()*tau;
      const along=r*(1.83+.73*sin(phase)),across=r*(.73+.25*cos(i)),wind=cos(p.a)<0?-1:1;
      for(let j=0;j<crest.count;j++){
        const u=(j%9-4)*.25,v=(Math.floor(j/9)-2)*.5;
        const bend=.28*sin(3*u+phase)+.132*sin(7*u+i);
        const ridge=(1-u*u)*(1-v*v)*(1-.69*u*wind)*(1+.29*sin(8*u+i+v)+.15*cos(6*v+phase));
        const width=(1-.31*u*wind)*(1-.68*u*u);
        crest.setXYZ(j,u*along,h*ridge-.019,Math.max(8.97-radius,(v*width+bend)*across));
      }
      bank.computeVertexNormals();
      shade(p.x+h,p.z-h*.81,along,across*1.42,p.a,.19);
      shape(bank,i%4?0xf6f7fa:0xdce6ec,p.x,0,p.z,1,1,1,'drift',0,p.a);
      // The shallow apron catches less sky than the crest.
      const shades=batch('drift').color;
      for(let j=0,k=shades.length-crest.count*3;j<crest.count;j++,k+=3){
        const light=.623+.381*clamp(crest.getY(j)/h,0,1);
        shades[k]*=light;shades[k+1]*=light;shades[k+2]*=light;
      }
      if(i%3)for(let j=0;j<3;j++)
        rod(0x756453,[p.x-r,.01,p.z],[p.x-r+range(-.12,.226),range(.132,.319),p.z+range(-.117,.067)],.014);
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
      const count=h>3?12:7,peak=[x,h,z],sides=[];
      for(let j=0;j<count;j++){
        const a=angle+j*tau/count,k=.89+.12*sin(2.42*j+angle);
        const dx=rx*k*cos(a),dz=rz*k*sin(a);
        const point=(r,y)=>{
          const u=x-east+r*dx,v=z+r*dz,t=Math.min(1,5.3/hypot(u,v));
          return [east+u*t,y,Math.abs(u*t-1)<1.17?Math.min(v*t,3.52):v*t];
        };
        const lip=.616+.121*sin(3*a+angle)+.073*cos(5*a);
        const width=.568+.147*cos(a*3.17);
        sides.push([point(1.16,-.09),point(.9+.12*sin(a*4),h*.37),
          point(width,h*lip),point(width+.047,h*lip+Math.min(.068,h*.045)),point(width*.54,h*(.875+.086*cos(a*2)))]);
      }
      for(let j=0;j<count;j++){
        const a=sides[j],b=sides[(j+1)%count];
        for(let i=0;i<4;i++){
          const id=i<2?'stone':'drift',tint=i===0?0x756459:i===1?0x9a8b7b:i===2?0xc2c9cb:0xf0f0f9;
          face(tint,a[i],a[i+1],b[i],id);
          face(tint,b[i],a[i+1],b[i+1],id);
        }
        face(0xf7f9fa,peak,b[4],a[4],'drift');
      }
      shade(x,z,rx*1.52,rz*1.3,0,.72);
    }
    for(let i=0;i<25;i++){
      const a=i/25*tau,x=15.21+cos(a)*range(1.49,2.52),z=sin(a)*range(1.66,3.54),h=range(.4,2.56);
      crag(x,z,h,range(.87,1.41),1.16,random()*tau);
      if(i%2===0)fir(x,z,range(1.651,3.27),h-.066);
    }
    for(const [x,z,h,rx,rz] of [[14.77,-.38,4.79,2.54,2.95],[16.51,1.34,3.39,1.97,1.74]]){
      crag(x,z,h,rx,rz,random()*tau);
      fir(x,z,1.874,h-.066);
    }
    // A recessed, barred mine adit faces the station inside the curve.
    crag(14,2.72,2.32,1.38,1.39,.51);
    block(0x231e21,14,.386,3.61,1.35,.78,.111);
    cyl(0x231e21,14,.766,3.61,.675,.111,'paint',PI/2);
    for(const side of [-1,1])for(let i=0;i<3;i++)
      block(i===1?0x73635b:0x95836f,14+.746*side,.128+.256*i,3.92,.293,.251,1.31);
    for(let i=0;i<11;i++){
      const a=PI*(i+.5)/11;
      block(i%3?0x998776:0xb39f89,14+.746*cos(a),.764+.746*sin(a),3.92,
        .235,i===5?.332:.292,1.305,'paint',0,0,a-PI/2);
      if(i>=3&&i<=7)block(0xecf1ff,14+.908*cos(a),.764+.908*sin(a),3.932,
        .268,.097,1.23,'drift',0,0,a-PI/2);
    }
    for(let i=-2;i<=2;i++){
      const h=1.38-.063*i*i;
      block(0x4e4640,14+i*.232,h*.5,4.12,.038,h,.041);
    }
    shade(14,4.125,1.24,1.57,0,.91);
    flush();
    // Tide pool, breakwater, moored packet boats and a working light.
    const basin=new T.CylinderGeometry(1,1,.08,52);
    shape(basin,0x235c71,-9.288,.012,-2.14,6.586,1,3.132,'water');
    for(let i=0;i<126;i++){
      const a=i*tau/126,r=range(.122,.382);
      const x=-9.288+6.574*cos(a),z=-2.14+3.124*sin(a);
      chip(0x807068,x,0,z,r,.61*r,r,'stone');
      chip(0xf2f2f6,x,.386*r,z,r*.949,r*.467,r*.901,'drift');
    }
    for(let i=0;i<86;i++){
      const a=random()*tau,f=random()*.932;
      block(0x75b4b5,-9.288+6.515*cos(a)*f,.056,-2.14+3.084*sin(a)*f,range(.07,.457),.004,.012);
    }
    for(const [x,z,col] of [[-9.753,-2.841,red],[-5.754,-1.53,0x146378],[-11.853,-1.751,oak]]){
      orb(col,x,.163,z,.58,.178,.248);block(0xecdfbd,x,.33,z,.48,.235,.293);
      block(ink,x,.372,z,.526,.104,.299);block(col,x,.495,z,.551,.061,.356);
      cyl(beam,x-.388,.522,z,.016,.716,'wood');
      for(const side of [-1,1])rod(0xf1dfc1,[x-.389,.864,z],[x+.267*side,.316,z],.01);
    }
    for(let i=0;i<23;i++)block(oak,-7.421,.176,1.017-i*.117,1.156,.136,.112,'wood');
    for(const x of [-7.985,-6.866])for(const z of [-1.527,-.26,1.04])cyl(beam,x,.194,z,.073,.434,'wood');
    for(let i=0;i<23;i++)block(0xa46e43,-2.266-.12*i,.221,-2.415,.116,.148,.87,'wood');
    for(const x of [-2.336,-3.611,-4.867])for(const z of [-2.82,-2.02])cyl(beam,x,.281,z,.06,.577,'wood');
    const lx=-7.045,lz=-3.435;
    chip(0x766153,lx,.054,lz,1.423,.476,1.37,'stone');
    for(let i=0;i<6;i++)shape(new T.CylinderGeometry(.711-i*.051,.764-i*.051,.592,18),i%2?railRed:ivory,lx,.668+i*.583,lz,1,1,1);
    cyl(ink,lx,3.921,lz,.764,.161,'metal');
    cyl(0xffe6a1,lx,4.383,lz,.399,.802,'bulb');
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
    const meadow=group();
    for(const [x,z,r] of [[-10.09,2.35,1.43],[-5.27,1.7,.84],[-1.35,1.45,1.11],
      [1.73,-1.88,1.54],[7.18,-1.49,1.77],[11.18,1.712,1.46]]){
      orb(0x89a051,x,0,z,r*1.2,r*.338,r*.81);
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
    for(let i=0;i<122;i++){
      const {x,z,a}=rail(range(-66,66),range(9.69,13.43)),r=range(.41,1.57);
      shade(x,z,r*1.64,r*.81,a,range(.079,.238));
      const tuft=pick([0x395e35,0x47662d,0x998e3c,0x618133,0x839d44]);
      for(let j=0;j<3+i%9;j++){
        const u=x+range(-r,r)*.82,v=z+range(-r,r)*.58,h=range(.116,.392);
        if(Math.abs(u)>tableWidth*.5-.4||Math.abs(v)>tableDepth*.5-.4||hypot(Math.max(0,Math.abs(u)-east),v)<9.24)continue;
        for(let k=0;k<4;k++){
          const angle=k*2.4+i,dx=cos(angle),dz=sin(angle);
          face(k===1?0xbfaf62:tuft,
            [u-dz*.072,-.017,v+dx*.072],[u+dz*.072,-.017,v-dx*.072],
            [u+dx*h*.75+.087,h*(1-k*.134),v+dz*h*.75-.039]);
        }
        if(j===0)chip(i%4?tuft:0xb59869,u,.006,v,.301,h*.59,.182,'paint',0,a);
      }
    }
    seed=vergeSeed;
    flush(meadow);
    const soil=new T.MeshPhongMaterial({map:texture(ground),shininess:8,specular:0x151925});
    const earth=new T.Mesh(new T.PlaneGeometry(tableWidth,tableDepth).rotateX(-PI/2),soil);
    earth.receiveShadow=true;scene.add(earth);
    // The turf is the only top face. Even a small gap above a second timber
    // lid can quantize to the same depth in the long portrait view.
    const frame=cube.clone();
    frame.setIndex(Array.from(cube.index.array).filter(i=>cube.attributes.normal.getY(i)!==1));
    shape(frame,0x622e21,0,-1.419,0,tableWidth,2.838,tableDepth,'wood');
    for(const z of [-15.004,15.004]){
      for(const y of [-.172,-2.576])block(0x9b5434,0,y,z,52.263,.187,.219,'wood');
      for(const x of [-25.37,25.37]){
        block(0x472316,x,-1.42,z,.625,2.76,.242,'wood');
        for(const y of [-.47,-2.264])cyl(brass,x,y,z+Math.sign(z)*.163,.126,.112,'metal',PI/2);
      }
    }
    for(const x of [-22.3,22.3])for(const z of [-11.395,11.395]){
      block(0x703322,x,-7.263,z,1.56,9.425,1.579,'wood');
      rod(0x643122,[x,-7.533,z],[x*.75,-2.69,z],.579,'wood');
      block(ink,x,-11.557,z,1.63,.842,1.65,'metal');
    }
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
    const shelfLight=lightPool(scene,glow,-17.827,-1.106,16.356,6.214,3.195);
    shelfLight.color.set(0xffc777);shelfLight.opacity=.423;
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
    block(0x907158,0,-12.149,2,126,.333,116,'wood');
    for(let j=-13;j<=13;j++)
      block(0x4c3a32,j*4,-11.969,0,.033,.011,66);
    // The workshop opens above the bench. No joist spans either orbit, even
    // when the portrait camera crosses the room on the way to the overhead shot.
    flush();
    const studio=group();studio.position.z=-5.8;
    block(0xa58c72,0,4.2,-27.261,102,32.4,.429,'stone');
    for(const side of [-1,1]){
      block(0xa59376,side*48,4.1,0,.731,32.4,66,'wood');
      for(let i=0;i<7;i++)block(beam,side*47.588,1.65,-26+i*7,.659,28,.54,'wood');
    }
    for(const x of [-20,0,20]){
      block(beam,x,6.472,-26.501,15.225,15.531,.521,'wood');
      block(0xffffef,x,6.545,-26.128,14.334,14.459,.302,'window');
      for(let i=-1;i<=1;i++){
        block(0x745a42,x+i*3.614,6.46,-25.846,.136,14.964,.136,'wood');
        block(0x745a42,x,6.46+i*3.597,-25.846,14.96,.144,.146,'wood');
      }
      block(0xb29362,x,13.298,-25.643,15.23,1.827,.383,'wood');
      block(0x794229,x,-.78,-25.603,15.52,.567,1.323,'wood');
    }
    for(let j=0;j<5;j++){
      const y=-5.812+4.563*j;
      block(0x643721,36.5,y,-17.5,6.15,.282,14.482,'wood');
      for(let i=0;i<4;i++){
        const z=-22.878+3.546*i,h=range(1.412,3.988);
        block(pick([0xb8814e,0x966d42,0x485857,0x835437]),36.5,y+h*.5+.159,z,5.51,h,3.147,'wood');
        block(ivory,33.73,y+h*.56+.194,z,.062,.664,1.591);
      }
    }
    for(const z of [-24.33,-17.426,-10.52])for(const x of [33.5,39.5])block(ink,x,2.55,z,.38,23.89,.38,'metal');
    for(let i=0;i<7;i++){
      const y=-9.775+3.746*i;
      block(0xe4ddca,-35.31,y,-12.51,.445,3.682,26.143,'metal');
      for(let j=0;j<4;j++){
        const z=-22.59+6.6*j;
        if(i===4)block(0xfffaf0,-34.949,y,z,.32,2.38,5.79,'window');
        else block(0xccc6b5,-35.02,y,z,.194,2.668,5.483,'metal');
        block(0x909387,-34.821,y-1.855,z,.146,.829,.453,'metal');
      }
    }
    for(const z of [-25.52,.411])block(ink,-34.899,.57,z,.743,27.127,.615,'metal');
    block(0x513527,0,17.832,-25.976,87,1.452,1.002,'wood');
    // Hanging scale drawing and shop clock on the end wall.
    cyl(beam,-29.686,8.7,-25.631,1.874,.751,'wood',PI/2);
    cyl(0xffe6ac,-29.686,8.7,-25.187,1.643,.245,'window',PI/2);
    for(let j=0;j<12;j++){
      const a=j*PI/6;
      block(beam,-29.686+sin(a)*1.291,8.7+cos(a)*1.291,-25.041,.097,.252,.058,'wood',0,0,-a);
    }
    for(const a of [-1.03,.368])block(ink,-29.686+sin(a)*.52,8.7+cos(a)*.52,-24.998,.128,1.172,.067,'metal',0,0,-a);
    for(const x of [-10.05,9.96]){
      block(0x593426,x,7.85,-25.561,4.173,7.365,.424,'wood');
      for(let i=0;i<5;i++){
        const xx=x-1.583+.781*i;
        block(0x8e8676,xx,8.373,-25.296,.166,3.653,.181,'metal');
        cyl(0x312c29,xx,6.528,-25.262,.232,1.417);
        cyl(brass,xx,5.853,-25.235,.251,.235,'metal');
      }
    }
    for(let j=0;j<66;j++)lamp(-28+.847*j,14.856-.799*Math.abs(sin(j*.201)),-25.291,.113);
    flush(studio);
    const shopFloor=bitmap(512,512);
    for(let i=0;i<3;i++){
      shopFloor.save();shopFloor.translate(127+i*132,256);shopFloor.scale(.47,1.29);
      const light=shopFloor.createRadialGradient(0,0,4,0,0,139);
      light.addColorStop(0,'#ffecba8a');light.addColorStop(1,'#ffecd300');
      shopFloor.fillStyle=light;shopFloor.fillRect(-142,-142,284,284);shopFloor.restore();
    }
    const reflection=lightPool(scene,shopFloor,-5,-11.944,3.54,72,74);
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
    function wheel(body,x,r,drive=false){
      const axle=group(body);
      axle.position.set(x,.231+r,0);
      cyl(0x3e3a34,0,0,0,.052,.87,'metal',PI/2);
      for(const side of [-1,1]){
        const z=side*.39;
        cyl(coal,0,0,z,r,.092,'metal',PI/2);
        cyl(0xb7b9b7,0,0,z+.049*side,r*.963,.01,'metal',PI/2);
        cyl(drive?0x742628:0x30313a,0,0,z+.064*side,r*.836,.022,'paint',PI/2);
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
    const boiler=new T.CylinderGeometry(1,1,1,24);
    const barrel=(col,x,y,r,len,id='metal')=>shape(boiler,col,x,y,0,r,len,r,id,0,0,PI/2);
    block(0x202732,-.04,.69,0,3.222,.187,.929,'metal');
    for(const side of [-1,1]){
      block(brass,-.1,.798,side*.509,3.112,.048,.077,'metal');
      block(navy,-.057,.833,side*.492,3.157,.092,.146);
      block(0xb33e2c,-.276,.899,side*.564,2.732,.037,.019);
      cyl(brass,.152,1.314,side*.467,.019,1.836,'metal',0,PI/2);
      for(const x of [-.654,-.251,.275,.854])cyl(brass,x,1.267,side*.425,.017,.127,'metal',PI/2);
    }
    barrel(navy,.187,1.229,.432,2.18,'paint');
    barrel(ink,1.063,1.229,.443,.595);
    for(const x of [-.601,-.176,.237,.685,1.063,1.317])barrel(brass,x,1.229,.451,.037);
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
    for(const [x,r,col] of [[-.531,.139,brass],[-.072,.171,navy],[.472,.121,brass]]){
      cyl(col,x,1.748,0,r,.262,'metal');orb(col,x,1.866,0,r,r*.576,r,'metal');
      cyl(brass,x,1.67,0,r+.032,.046,'metal');
    }
    cyl(ink,1.026,1.799,0,.127,.477,'metal');
    shape(new T.CylinderGeometry(.201,.129,.19,16),ink,1.026,2.02,0,1,1,1,'metal');
    cyl(brass,1.026,2.096,0,.212,.048,'metal');cyl(ink,1.026,2.133,0,.21,.062);
    barrel(ink,1.427,1.669,.16,.253);barrel(brass,1.554,1.669,.168,.049);
    barrel(0xfff3ca,1.59,1.669,.127,.039,'bulb');
    // Cabin, brass window reveals, steps and safety rails.
    block(navy,-1.118,1.323,0,.936,1.149,1.059);
    for(const side of [-1,1]){
      const z=.541*side;
      block(brass,-1.12,1.547,z,.704,.484,.033,'metal');
      block(0xffc477,-1.12,1.547,z+.022*side,.637,.417,.027,'glass');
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
    const mailDoor=group();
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
          block(pick([0xffce81,0xffe6af,0xffd692]),x,1.331,side*.56,.278,.373,.017,'glass');
          block(0x825a37,x,1.43,side*.576,.298,.025,.025);
          if(!mail&&random()<.56){
            const crown=1.275+.029*sin(x*12+side*2);
            orb(0x533425,x-.038,1.172,side*.573,.089,.055,.016);
            orb(0xb67841,x-.038,crown-.032,side*.577,.046,.054,.018);
            orb(0x462e27,x-.044,crown-.006,side*.581,.052,.033,.016);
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
        body.add(mailDoor);
        for(const side of [-1,1]){
          block(0xb03727,0,1.161,side*.606,.86,.801,.046,'wood');
          for(let j=-4;j<=4;j++)block(0x872d25,j*.094,1.161,side*.636,.011,.811,.012);
          block(ivory,0,1.224,side*.653,.482,.289,.019);
          for(const u of [-1,1])rod(railRed,[0,1.19,side*.672],[u*.225,1.358,side*.672],.024);
          block(brass,.341,1.12,side*.671,.03,.184,.023,'metal');
        }
        flush(mailDoor);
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
      block(0xffc15c,.948,1.547,side*.529,.436,.234,.023,'glass');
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
    const bag=group();
    orb(0xb9352a,0,-.238,0,.23,.248,.18);
    shape(cone,red,0,-.045,0,.09,.16,.096,'paint',PI);
    cyl(brass,0,-.066,0,.091,.057,'metal');
    block(ivory,0,-.239,.171,.218,.14,.037);
    for(const u of [-1,1])rod(red,[0,-.245,.198],[.099*u,-.177,.198],.014);
    flush(bag);
    const lights=new T.BufferGeometry();
    lights.setAttribute('position',new T.Float32BufferAttribute(sparks,3));
    const lightsMat=new T.PointsMaterial({color:0xffb164,map:bloom,opacity:.6,size:.81,
      blending:T.AdditiveBlending,transparent:true,depthWrite:false});
    scene.add(new T.Points(lights,lightsMat));
    const flakes=new T.BufferGeometry(),dots=new Float32Array(2190*3),origins=new Float32Array(dots.length);
    for(let i=0;i<dots.length;i+=3){origins[i]=range(-26,26);origins[i+1]=range(0,11);origins[i+2]=range(-13,13);}
    flakes.setAttribute('position',new T.BufferAttribute(dots,3));
    const fall=new T.Points(flakes,new T.PointsMaterial({color:0xfffaff,size:.068,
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
      [soil,0x859e53,0xd9e1eb,.28,.257],[mats.snow,0x535e5d,0xf1f6ff,.13,.212],
      [mats.branch,0x367343,0xeef9ff,.2,.277],[mats.drift,0x81904a,0xf0f6ff,.2,.277],
      [mats.window,0xfffbec,0x79899b],[mats.bulb,0xdfc79a,0xffffff],
      [mats.glass,0xb0bec5,0xfff8ec],[sky,0xfff6ea,0xbad3ff],[sun,0xffebce,0xfff3eb],
      [scene.fog,0xddcda7,0x7d8fa8]
    ].map(([m,a,b,start,span])=>[m,color(a),color(b),start,span]);
    function render(){
      const p=pose(),degree=smooth(s.frost),night=smooth(clamp((degree-.25)/.75,0,1));
      // Derive every phase from frost so switching mid-rise reverses cleanly.
      const phase=(start,span)=>smooth(clamp((s.frost-start)/span,0,1));
      meadow.scale.y=1-phase(0,.145);meadow.visible=meadow.scale.y>0;
      townShadow.opacity=phase(.095,.214);
      for(const {row,glass,delay} of streets){
        const rise=phase(delay,.226);
        row.visible=rise>0;
        row.position.y=-2.54*(1-rise);row.scale.y=.288+.712*rise;
        glass.color.set(0x698798).lerp(litPane,phase(.31+delay*2.7,.177));
      }
      const tree=phase(.066,.239);
      festiveTree.visible=tree>0;festiveTree.scale.set(1,tree,1);festiveTree.position.y=deck*(1-tree);
      for(const [m,a,b,start,span] of palette)m.color.lerpColors(a,b,span?phase(start,span):night);
      sky.intensity=mix(2.052,1.37,night);sun.intensity=mix(2.388,1.326,night);
      postLight.intensity=night*5.25;treeLight.intensity=night*3.74;
      head.intensity=night*33+1;beam2.intensity=night*41+1;
      for(const pool of beamPools)pool.opacity=night*.296;
      lightsMat.opacity=night*.683;reflection.opacity=mix(.76,.255,night);
      floorLight.opacity=night*.851;
      mats.glint.opacity=night*.64*smooth(clamp((25-p.d)/8,0,1));
      mats.glint.visible=mats.glint.opacity>0;
      const flash=warning();
      mats.signal.color.set(ready()||s.mail==='签收'?0x7affbb:0xffbb33).multiplyScalar(1+flash*2.7);
      guide.color.copy(mats.signal.color);guide.opacity=ready()?.99:.28+flash*.72;
      scene.fog.near=p.d*.975+1.5;scene.fog.far=scene.fog.near+mix(29,19,night)+p.d*.329;
      const yard=clamp((p.d-20)/22,0,1);scene.fog.far+=yard*71;
      camera.aspect=w/h;camera.fov=p.fov;camera.updateProjectionMatrix();
      camera.position.set(p.x+p.d*cos(p.b)*sin(p.a),p.y+p.d*sin(p.b),p.z+p.d*cos(p.b)*cos(p.a));
      camera.lookAt(p.x,p.y,p.z);
      const freight=-19.12+(10.62-s.time)*2.245;
      for(const c of fleet)couple(c,c.line?freight:s.metres);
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
        cloud.material.opacity=(.175+.32*pressure)*(1-.36*u)*(1-smooth(u));
        cloud.scale.setScalar(.378+(1.65+.21*cos(j*2.4))*u);
      }
      plumes.visible=degree>.29&&!reduced;
      if(plumes.visible){
        for(let i=0;i<smoke.length;i+=3){
          const [x,y,z]=chimneys[Math.floor(i/18)],t=(s.time*.378+i/18)%1;
          smoke[i]=x-.84*t*t+.076*sin(i+s.time)*t;smoke[i+1]=y+1.68*t;smoke[i+2]=z+.145*cos(i)*t;
        }
        vents.attributes.position.needsUpdate=true;plumes.material.opacity=night*.277;
      }
      const u=smooth(clamp((s.flight-.183)/.817,0,1));
      mailDoor.position.x=s.mail==='投递中'?-.819*sin(PI*Math.sqrt(s.flight)):0;
      bag.visible=s.flight>.148;
      bag.position.set(mix(rail(s.metres-postOffset).x,pole,u),mix(1.524,2.067,u)+sin(PI*u)*1.32,
        mix(outer-.618,postZ,u));
      const swing=s.time-s.signedAt;
      bag.rotation.z=s.mail==='签收'&&!reduced?.462*sin(10.3*swing)*Math.exp(-2.01*swing):-sin(PI*u)*.861;
      // Trigger greetings by the engine's actual approach, including a slower second visit.
      const nose=target-distance()+1.31;
      for(const {body,x,z,yaw,legs,arm,role} of waiting){
        const ahead=nose-x,pass=smooth(clamp((16-ahead)/7,0,1));
        const watch=reduced?0:smooth(clamp((ahead+8)/5,0,1))*pass;
        const faceTrain=Math.atan2(ahead,outer-z);
        body.rotation.y=mix(yaw,faceTrain,watch*(role==='keeper'?.53:.91));
        if(legs.length&&!reduced){
          const step=smooth(clamp((nose-.1)/3.95,0,1))*pass;
          const swing=.389*sin(tau*step);
          body.position.x=x+.472*(step-.5);
          body.position.z=z+.124*(step-.5);
          body.position.y=deck-.264*body.scale.y*(1-cos(swing));
          body.rotation.y=mix(yaw,body.rotation.y,smooth(clamp((step-.7)/.3,0,1)));
          legs[0].rotation.x=swing;legs[1].rotation.x=-swing;
        }
        if(role==='child'){
          const wave=watch*smooth(clamp((6-ahead)/3,0,1));
          arm.rotation.z=wave*(1.85+.48*sin(s.time*8.74));
        }else if(role==='keeper'){
          arm.rotation.z=s.mail==='在车'?watch*.89:2.41+.322*sin(s.time*9);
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
    if(d<0)return '已过邮杆，倒车回到黄区';
    if(!s.speed)return '点前进，靠近黄色邮杆';
    if(d<7)return '黄线内制动，停稳再投袋';
    return '到黄杆前制动，停稳再投袋';
  }
  function hud(c){
    const dark='#102329',gold='#ffd07e',paper='#fff6dc',muted='#cfd8ce',mint='#99edd0',selected=press&&!press.drag?press.action:hot;
    const write=(text,x,y,size,color=paper,weight=650,align='center',family=uiFont)=>label(c,text,x,y,size,color,weight,align,family);
    c.save();c.lineJoin='round';c.lineCap='round';
    const fade=c.createLinearGradient(0,0,0,h);
    for(const [t,col] of [[0,'#03151f76'],[.18,'#03152100'],[small?.736:.77,'#03152100'],[.946,'#05151fc5'],[1,'#05141be8']])fade.addColorStop(t,col);
    c.fillStyle=fade;c.fillRect(0,0,w,h);
    if(!small){
      c.save();c.shadowColor='#081018cc';c.shadowBlur=6;c.shadowOffsetY=2;
      for(const side of [-1,1])for(let i=0;i<3;i++)path(c,[46+side*(12-i*2),38+i*5,46+side*(24-i*4),38+i*5],gold,1.9);
      path(c,[46,26,38,38,42,38,35,47,44,47,44,53,48,53,48,47,57,47,50,38,54,38,46,26],gold,1.14,gold);
      write('雾 杉 邮 轨',85,42,25,paper,730,'left',printFont);
      c.restore();
    }
    const arrived=ready()||s.mail==='签收',d=distance(),flash=warning(),cue=brakeCue();
    const brakeNow=s.throttle&&(cue==='now'||cue==='late');
    const brakeColor=cue==='late'?'#ff8b61':gold;
    const status=s.mail==='签收'?'雾杉站  ·  已签收':s.mail==='投递中'?'雾杉站  ·  投递中':ready()?'雾杉站  ·  已停稳':
      (s.note?'未投出  ·  ':'')+(d<0?'过杆  ':'距邮杆  ')+Math.abs(d).toFixed(1)+' 米';
    const row=h-(small?132:63),left=small?19:31;
    c.save();c.shadowColor='#071823';c.shadowBlur=5;c.shadowOffsetY=1;
    write(status,left,row,s.note?(small?17:20):small?19:23,s.note?gold:arrived?mint:paper,750,'left');
    const gauge=(s.speed<0?'倒行  ':s.speed===0?'停车  ':'')+Math.abs(s.speed*3.6).toFixed(1)+' km/h';
    write(gauge,small?370:371,row,small?14:16.5,muted,620,'right');
    if(s.note)box(c,left-6,row+15,small?169:202,28,8,'#773c1eff','#efb359',1.1);
    write(hint(cue),left,row+29,small?14.5:16,s.note?paper:cue?brakeColor:arrived||Math.abs(d)<4?gold:paper,s.note||cue?760:600,'left');
    c.restore();
    if(Math.abs(d)<10.3&&s.mail==='在车'){
      const x=small?281:520,y=small?row+35:row+10,span=small?72:128,unit=span/(small?6.2:7.8);
      path(c,[x-span,y,x+span,y],'#ffffff80',2);
      if(flash){
        c.save();c.globalAlpha=flash;
        box(c,x-reach*unit-4,y-9,reach*unit*2+8,18,6,'#f3a13377',gold,2.1);
        c.restore();
      }
      box(c,x-reach*unit,y-5,reach*unit*2,10,3,arrived?'#65d6ac8a':'#ffb53790',arrived?mint:gold,1);
      const next=x+clamp(-stopGap(),-span/unit,span/unit)*unit;
      path(c,[next-8,y-21,next+8,y-21,next,y-9,next-8,y-21],dark,1.6,brakeColor);
      oval(c,x+clamp(-d,-span/unit,span/unit)*unit,y,6,6,arrived?mint:paper,dark,1.8);
      const base=y+(small?16:21),size=small?11.8:13.2;
      oval(c,x-53,base,3.8,3.8,arrived?mint:paper);
      write('车门',x-31,base,size,arrived?mint:paper,630);
      path(c,[x-5,base-3,x+5,base-3,x,base+4,x-5,base-3],brakeColor,1,brakeColor);
      write('预计停点',x+38,base,size,brakeColor,630);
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
        if(send)base=active?(ready()?mint:gold):hover?'#344343':'#162933e8';
        box(c,x-a*.5+2,y-b*.5+2,a-4,b-4,b*.5-2,base,hover?gold:weather||send&&!active?'#e9e4cb70':null,1.5);
      }
      if(id==='brake'&&cue&&s.throttle){
        box(c,x-a*.5+2,y-b*.5+2,a-4,b-4,b*.5-2,brakeNow?brakeColor:'#ffb43f21',brakeColor,2);
      }else if(s.suggest===id){
        c.save();c.globalAlpha=flash;
        box(c,x-a*.5+1,y-b*.5+1,a-2,b-2,b*.5-1,'#ffac3360',gold,2.5);
        c.restore();
      }
      const col=active||lit||id==='brake'&&brakeNow?dark:send&&!hover?'#bbc5be':paper;
      let tx=x;
      if(weather){
        tx+=11;
        const u=x-(small?19:20);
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
      }else if(!shot){
        const u=x-(small?21:24),side=id==='go'?1:-1;tx+=8;
        if(id==='brake')for(const q of [-1,1])box(c,u+q*3-1.6,y-6,3.2,12,1,col);
        else path(c,[u-side*4,y-6,u+side*5,y,u-side*4,y+6],null,1,col);
      }
      write(id==='brake'&&cue==='late'&&s.throttle?'刹停':title,tx,y+.5,shot||weather?small?14.5:16:small?15.7:17.5,col,lit||send?770:620);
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
