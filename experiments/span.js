// 星桥放鸢。世界坐标以米计，Y 向上。先走向 -X，在月台右转，顺 -Z 滑翔。
function span(store,reduced=false){
  const PI=Math.PI,{sin,cos,abs,min,max,sqrt,exp,atan2}=Math;
  const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a),0,1);return u*u*(3-2*u);};
  const follow=(a,b,k,dt)=>mix(a,b,1-exp(-k*dt));
  const pier=8.2+1.1*PI,board=pier+5.45,ready=2.9;
  const carY=q=>21-.64*sin(q*.088),carX=q=>-.125*q-.77*max(0,q-13);
  const touchdown=-72.3;
  const wireZ=x=>-41.02-.58*x;
  const wireY=x=>10.58-.19*x+.55*smooth(1,8.2,x)-.76*smooth(8.2,14,x)-2.12*smooth(14,32,x);
  const tramX=air=>6.35+12.18*cos(.57*max(0,air-1.26));
  const road=z=>11.5+.7*sin((-z-67)*.085)+.014*max(0,-z-76)**2;
  const s={phase:'walk',time:0,walk:0,v:0,ride:0,q:0,air:0,land:0,wing:0,step:0,
    x:10.4,y:21,z:5.8,yaw:-PI/2,vx:0,vy:0,bank:0,turn:0,tilt:0,paused:false,reason:'',
    attempts:0,landing:null,lookHold:0,pinned:false,trailing:0,flex:0,flexRate:0,swing:0,swingRate:0,tip:0,tipRate:0};
  const cam={yaw:-PI/2,pitch:.332,arm:6.25,lead:0,anchor:.666,roll:0,x:10.4,y:21.9,z:5.8};
  const fingers=new Map(),held=new Set();
  let w,h,small,hot='',stage,world,queued=false;
  function resize(width){
    small=width<660;
    w=small?390:1280;h=small?730:720;
  }
  function controls(){
    const x=w-(small?98:93),y=h-(small?75:83);
    return {action:[x,y,small?48:53],left:[small?52:80,y,small?34:38],right:[small?132:174,y,small?34:38],
      retry:[w-(small?40:56),small?40:49,small?25:26],look:[x,y-93,29]};
  }
  function hit({x,y}){
    for(const [name,[a,b,r]] of Object.entries(controls())){
      if((name==='left'||name==='right')&&s.phase!=='air'&&s.phase!=='land')continue;
      if(name==='retry'&&(s.phase==='walk'||s.phase==='miss'))continue;
      if(name==='look'&&(!small||!canPin()))continue;
      if(Math.hypot(x-a,y-b)<r+7)return name;
    }
    return '';
  }
  function returning(){
    return !s.pinned&&(s.lookHold>=.32||s.lookHold>0&&abs(s.v)>.4&&s.land>.6)&&(abs(cam.yaw-s.yaw)>.055||abs(s.tilt)>.034);
  }
  function canPin(){
    return s.phase==='land'&&s.land>.24&&!returning()&&(s.pinned||abs(s.turn)>.18||abs(s.tilt)>.08);
  }
  function pressing(name){
    if(held.has(name))return true;
    for(const p of fingers.values())if(p.name===name)return true;
    return false;
  }
  function steering(){
    let turn=+pressing('right')-pressing('left');
    for(const p of fingers.values())if(p.name==='action'||p.name==='view'){
      const d=(p.x-p.startX)/(small?48:74);
      // 中位附近留出细调行程，滑到按钮外缘仍是满舵。
      const u=clamp((abs(d)-.13)/.87,0,1);
      turn+=Math.sign(d)*u*(.59+.41*u);
    }
    return clamp(turn,-1,1);
  }
  function clear(){fingers.clear();held.clear();hot='';queued=false;}
  function blur(){
    clear();
    if(s.phase==='air'||s.phase==='car')s.paused=true;
    s.v=0;
  }
  function retry(){
    clear();
    if(s.phase==='walk'){s.walk=s.v=0;s.x=10.4;s.z=5.8;s.yaw=-PI/2;}
    else{
      Object.assign(s,{phase:'car',ride:ready,q:13,air:0,land:0,v:0,vx:0,vy:0,wing:0,turn:0,tilt:0,
        bank:0,trailing:0,flex:0,flexRate:0,swing:0,swingRate:0,tip:0,tipRate:0,x:-1.625,y:carY(13),z:-14.85,yaw:.77,paused:false,reason:'',landing:null,lookHold:0,pinned:false});
    }
    followCamera(0,true);
  }
  function activate(){
    if(s.phase==='miss'){retry();return;}
    if(s.phase==='car'){
      // 只记下拱前最后一拍的新按压，登车时一直按着不会自行起跳。
      if(s.ride<ready){queued=s.ride>=ready-.23;return;}
      queued=false;s.phase='air';s.air=0;s.vx=6.6;s.vy=3.6;s.attempts++;
    }
  }
  function down(p){
    s.paused=false;
    const name=hit(p)||'view';
    if(name==='look'||canPin()&&abs(p.x-w/2)<92&&abs(p.y-(small?41:49))<22){
      s.pinned=!s.pinned;s.lookHold=s.pinned?0:.32;
      return;
    }
    if(name==='retry'){retry();return;}
    if(name==='action'&&s.phase==='miss'){retry();return;}
    fingers.set(p.id,{name,startX:p.x,x:p.x,y:p.y});
    if(name==='action')activate();
  }
  function move(p){
    const t=fingers.get(p.id);if(!t)return;
    if(s.phase==='land'&&t.name==='view'){
      s.lookHold=0;
      s.turn=clamp(s.turn-(p.x-t.x)*(small?.0075:.0038),-2.85,1.31);
      s.tilt=clamp(s.tilt+(p.y-t.y)*.002,-.2,.46);
    }
    t.x=p.x;t.y=p.y;
  }
  function up(p,cancel=false){
    if(!fingers.has(p.id))return;
    if(cancel){blur();return;}
    fingers.delete(p.id);
  }
  const bindings={arrowup:'forward',w:'forward',arrowdown:'back',s:'back',arrowleft:'left',
    a:'left',arrowright:'right',d:'right',' ':'action',enter:'action'};
  function key(k,repeat){
    k=k.toLowerCase();
    if(k==='r'){if(!repeat)retry();return true;}
    if(k==='p'||k==='escape'){
      if(!repeat){clear();s.paused=!s.paused;}
      return true;
    }
    const name=bindings[k];
    if(!name)return false;
    if(!repeat){
      s.paused=false;
      held.add(name);
      if(name==='action')activate();
    }
    return true;
  }
  function release(k){held.delete(bindings[k.toLowerCase()]);}

  function walk(dt){
    const forward=pressing('forward')||pressing('action');
    s.v=follow(s.v,forward?6.32:pressing('back')?-4:0,15,dt);
    s.walk=clamp(s.walk+s.v*dt,0,board);
    if(!s.walk)s.v=max(0,s.v);
    s.step+=s.v*dt*2.67;
    const a=clamp((s.walk-8.2)/2.2,0,PI/2);
    s.x=2.2-2.2*sin(a)+max(0,8.2-s.walk);
    s.z=3.6+2.2*cos(a)-max(0,s.walk-pier);
    s.yaw=a-PI/2;
    if(s.walk===board){s.phase='car';s.v=0;}
  }
  function travel(dt){
    s.ride=min(ready,s.ride+dt);
    const u=s.ride/ready;
    s.q=13*u*u*(3-2*u);
    s.x=carX(s.q);s.y=carY(s.q);s.z=-1.85-s.q;
    s.yaw=.77*smooth(1.7,2.9,s.ride);
    if(queued&&s.ride===ready){
      queued=false;
      if(pressing('action'))activate();
    }
  }
  // 实飞和落点预报共用升力、侧向惯性、航道边界和越索判定。
  function flightStep(p,dt,lift,turn){
    p.air+=dt;
    if(p.air<.22){
      p.x+=6.6*dt;p.z-=3.4*dt;
      return false;
    }
    p.wing=clamp(p.wing+dt*(lift&&p.air>.39?3.7:-3.35),0,1);
    const u=smooth(0,1,p.wing);
    p.vy=follow(max(-16,p.vy-13.2*(1-u)*dt),-3.27,8*u,dt);
    p.vx=follow(p.vx,.43+4.4*turn*(.33+.67*u),p.air<1.4?1.86:5.1,dt);
    p.x+=p.vx*dt;p.y+=p.vy*dt;p.z-=(6.3+2.14*u)*dt;
    p.x=clamp(p.x,mix(-3,4.4,smooth(-48,-65,p.z)),mix(8,17,smooth(-30,-45,p.z)));
    const gap=p.z-wireZ(p.x);
    if(gap>0&&gap<3.6&&p.y<=wireY(p.x)+.29)return '缆绳';
    // 脚刚过索就收翼也可能撞进移动的车顶或月台，用同一条斜索的局部坐标检查。
    if(gap<=0&&gap> -6.58){
      const car=tramX(p.air),along=(p.x-car-.58*(p.z-wireZ(car)))/1.156;
      if(gap> -2.37&&abs(along)<2.28&&p.y<wireY(car)-.85)return '车顶';
      const deck=(p.x+1.9-.58*(p.z+44.2))/1.156;
      const top=deck< -1.66?8.51:gap< -6.03||deck>7.94?6.35:5.48;
      if(gap< -1.99&&abs(deck)<8.43&&p.y<top)return '下层月台';
    }
    return false;
  }
  function forecast(){
    // 预报此刻滑回中位、继续按住展翼的结果。横风和当前侧速仍然生效。
    if(!pressing('action'))return {guide:'按住展翼'};
    if(s.y<=0)return {guide:'偏离花廊'};
    const p={x:s.x,y:s.y,z:s.z,air:s.air,wing:s.wing,vx:s.vx,vy:s.vy};
    while(p.y>0){
      const obstacle=flightStep(p,1/120,true,0);
      if(obstacle)return {guide:obstacle==='缆绳'?'越索高度不足':'会碰到'+obstacle,cue:'高度不足'};
    }
    if(p.z>=-53)return {guide:'够不到花廊'};
    const dx=road(p.z)-p.x,aligned=abs(dx)<.65;
    const guide=aligned?'对准花廊':'落点需'+(dx>0?'向右':'向左')+' '+abs(dx).toFixed(1)+' 米';
    // 只在手还往正确方向压时提醒，玩家自行回中。
    const turn=steering(),arrows=pressing('left')||pressing('right');
    const steady=aligned&&abs(turn)<=.1;
    const preparing=!aligned&&turn*dx>0&&abs(turn)>.1&&abs(dx)<1.8;
    const moving=!aligned&&!preparing&&turn*dx>0&&abs(turn)>.1;
    let cue;
    if(aligned)cue=steady?'按住展翼':arrows?'松开方向键':'滑回中位';
    else if(preparing)cue=arrows?'准备松方向键':'准备回中';
    else if(moving)cue=dx>0?'右转中':'左转中';
    else if(arrows||held.has('action'))cue=dx>0?'向右转':'向左转';
    else cue=dx>0?'向右滑':'向左滑';
    // 回中方向和文字同帧给出。小幅侧压也要看得到箭头。
    const back=aligned&&!arrows&&abs(turn)>.1?-Math.sign(turn):0;
    return {x:p.x,z:p.z,dx,aligned,guide,cue,back,steady,preparing,moving};
  }
  function glide(dt){
    const lastY=s.y,turn=steering();
    const blocked=flightStep(s,dt,pressing('action'),turn);
    const a=s.air;
    s.q=13+min(28,max(0,a-.21)*5.45*smooth(.21,.98,a));
    if(a<.22){s.step+=dt*16;return;}
    s.bank=follow(s.bank,turn*.38,6,dt);
    s.trailing=follow(s.trailing,s.bank,6.8,dt);
    s.yaw=follow(s.yaw,atan2(s.vx,8),8,dt);
    // 失速后若已经低于横过的缆绳，收在交会处前方，避免人物穿进下层车厢。
    if(blocked){
      s.phase='miss';s.reason='高度不足，没能越过'+blocked;clear();
      return;
    }
    const inside=s.z<-53&&s.z>-116&&abs(s.x-road(s.z))<3.42;
    if(lastY>0&&s.y<=0&&inside){
      clear();
      s.y=0;s.phase='land';s.v=3.8;s.land=0;
      s.landing={x:s.x,z:s.z,offset:s.x-road(s.z)};
      s.vx=s.vy=0;
    }else if(s.y< -.25){
      s.phase='miss';s.reason=s.z>=-53?'离花廊还差 '+Math.ceil(53+s.z)+' 米':s.x<road(s.z)?'偏到花廊左侧':'偏到花廊右侧';
      clear();
    }
  }
  function stroll(dt){
    s.land+=dt;
    s.wing=max(0,s.wing-dt*3.16);
    s.bank=follow(s.bank,0,10,dt);
    s.trailing=follow(s.trailing,s.bank,7,dt);
    const dir=+(pressing('forward')||pressing('action'))-pressing('back');
    s.v=follow(s.v,4.7*dir,7,dt);
    const z=clamp(s.z-s.v*dt,-100,-55);
    if(z===s.z)s.v=0;
    s.step+=s.v*dt*3.1;
    // 从桥边着陆后，迈步才逐渐走回街心。原地转动相机不会更改落脚点。
    const offset=(s.x-road(s.z))*exp(-.173*abs(z-s.z));
    s.x=road(z)+offset;s.z=z;
    const heading=road(z-.5)-road(z+.5)-.173*offset*dir;
    s.yaw=follow(s.yaw,atan2(heading,1),7,dt);
    const turning=pressing('left')||pressing('right');
    if(turning)s.turn=clamp(s.turn+1.36*dt*(pressing('left')?1:-1),-2.85,1.31);
    if(dir)s.pinned=false;
    if(turning||pressing('view')||s.pinned)s.lookHold=0;
    else if(s.turn||s.tilt){
      s.lookHold+=dt;
      const rate=dir||reduced?3.6:4.65*smooth(.32,.54,s.lookHold);
      s.turn=follow(s.turn,0,rate,dt);s.tilt=follow(s.tilt,0,rate,dt);
    }
  }
  function followCamera(dt,snap=false){
    let yaw,pitch,arm,lead=0,anchor=.666,head=.9,roll=0;
    if(s.phase==='walk'){
      const u=smooth(5.1,board-1.42,s.walk);
      yaw=mix(-PI/2,-.43,u);
      pitch=.332-.055*u;arm=6.25+.43*u;
    }else if(s.phase==='car'){
      // 踏上车厢后才向外绕，木台从左下退出，驶近拱门再靠向敞口。
      const u=smooth(0,1.48,s.ride),door=smooth(1.47,ready,s.ride),step=smooth(0,.51,s.ride);
      yaw=-.43-1.068*u+.908*door;pitch=.277+.064*u-.04*door;
      arm=6.68+2.88*u-1.45*door;head=.9+.22*step;anchor=.666-.073*step;
    }else if(s.phase==='air'||s.phase==='miss'){
      const u=smooth(.14,1.64,s.air),arch=smooth(.56,1.86,s.air),pass=smooth(-23,-38,s.z);
      const cross=smooth(-34.5,-43.1,s.z),sweep=smooth(-45.7,-57,s.z),dive=smooth(-45.9,-58.4,s.z),level=smooth(-59,-68,s.z);
      const flare=smooth(3.9,.18,s.y);
      // 在翼根后方穿拱。等蓝车到脚下再越索抬升，向外望见灯车，落桥前回到背后。
      // 提前向右打满时，后臂留在右拱脚和悬街内侧。
      const clearPier=.22*smooth(11,15,s.x)*(1-smooth(-42,-53,s.z));
      const clearCanopy=.53*smooth(1.84,-2.68,s.x)*smooth(-22,-34,s.z)*(1-sweep);
      // 横屏沿桥肋斜穿，窄屏先正对航道，给指边和首次右移预报让位。
      yaw=small?mix(-.59,.036,u)+.028*pass+.322*cross:mix(-.59,.338,u)+.25*pass-.202*smooth(-39.6,-46.8,s.z);
      yaw+=.377*sweep+clearPier-clearCanopy;
      yaw=mix(mix(yaw,-.067,sweep*smooth(7,3,s.x)),.024,flare);
      pitch=mix(.301-.028*arch+.052*pass+.129*cross+.183*dive-.193*level,.423,flare);
      arm=mix(8.11+1.75*u+1.26*cross+2.24*dive,9.58,flare);
      head=mix(1.12-.41*u,.9,flare);anchor=mix(.593-.008*arch-.012*cross-.035*dive,.637,flare);
      lead=(small?.007:.058)*sweep*(1-flare);
      // 提前坠到花廊前时，错开眼前弯桥，露出横行车下方的远端金环。
      if(s.y<2.8&&s.z>=-53&&(s.phase==='miss'||s.z>-45&&s.wing<.1)){
        const toRing=atan2(road(touchdown)-s.x,s.z-touchdown)+.246;
        yaw=mix(toRing,min(.35,toRing),smooth(-36,-46,s.z));pitch=.378;arm=7.6+3.4*s.wing;anchor=.59;
      }
      // 紧贴西端月台下坠时从棚边侧看，避免横梁落到头顶。
      yaw=mix(yaw,-.66,smooth(0,-2.62,s.x)*smooth(12,9.3,s.y)*smooth(-39,-42,s.z));
      roll=reduced?0:s.bank*.081;
    }else{
      const u=smooth(.175,.57,s.land),orbit=smooth(.06,1.4,abs(s.turn));
      yaw=s.yaw+s.turn;pitch=mix(.423,.272,u)+s.tilt+.092*orbit;
      arm=mix(9.58,6.28,u)+3.18*orbit;
      anchor=.648+.018*u-.055*orbit;
    }
    const aim=(k,to,rate=7)=>cam[k]=snap?to:follow(cam[k],to,rate,dt);
    aim('yaw',yaw,8.5);aim('pitch',pitch);aim('arm',arm);aim('roll',roll);
    aim('lead',lead);aim('anchor',anchor);aim('x',s.x,24);aim('y',s.y+head,23);aim('z',s.z,24);
  }
  function tick(dt){
    if(s.paused)return false;
    let rest=dt;
    while(rest>1e-8){
      const step=min(rest,1/120);rest-=step;
      s.time+=step;
      if(s.phase==='walk')walk(step);
      else if(s.phase==='car')travel(step);
      else if(s.phase==='air')glide(step);
      else if(s.phase==='land')stroll(step);
      if(!reduced&&(s.phase==='air'||s.phase==='land'&&s.land<1.6)){
        // 迎风时翼梢承压，出拱与越索各有一股上升气流。转向后吊带下的重心稍晚才摆回。
        const gap=s.z-wireZ(s.x),turn=s.bank-s.trailing;
        const gust=.136*sin(.73*s.z+.33*s.x)+.051*sin(1.38*s.z-.32*s.x);
        const wake=.17*smooth(-29,-32,s.z)*smooth(-37,-34,s.z)+.21*smooth(4,.25,gap)*smooth(-3,.25,gap);
        const pressure=s.phase==='land'?.32*s.wing:
          s.wing*(gust+wake-.39*abs(turn)+.51*(1-s.wing));
        s.flexRate+=(146*(pressure-s.flex)-13*s.flexRate)*step;
        s.flex+=s.flexRate*step;
        // 横向变舵时外页受力比翼根慢一拍，回舵后继续向前弹，再随翼根一起回平。
        s.tipRate+=(94*(s.wing*turn*.83-s.tip)-8.9*s.tipRate)*step;
        s.tip+=s.tipRate*step;
        const weight=s.phase==='land'?0:s.wing*(-1.78*turn-.19*s.bank+.041*sin(s.z*.42));
        s.swingRate+=(52*(weight-s.swing)-6.68*s.swingRate)*step;
        s.swing+=s.swingRate*step;
      }
      followCamera(step);
    }
    return true;
  }

  function build(){
    const T=THREE,scene=new T.Scene(),camera=new T.PerspectiveCamera(51,16/9,.066,230);
    let seed=762207;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const pick=list=>list[Math.floor(random()*list.length)];
    const ink=0x100e28,iron=0x221940,copper=0xc9774b,gold=0xf4bf63,ivory=0xffefb5,
      lit=0xffd26e,teal=0x178496;
    // 由粗到细叠出金箔斑驳、笔触和极小的亮屑，随路面透视缩小。
    const texels=new Uint8Array(256*256*4);
    let texSeed=88102;
    const speckle=()=>((texSeed=Math.imul(texSeed,1664525)+1013904223>>>0)/4294967296);
    const layers=[8,16,32,64,128].map(n=>Float32Array.from({length:n*n},speckle));
    function grain(o,x,y){
      const size=8<<o,u=x*size/256,v=y*size/256,i=u|0,j=v|0;
      const p=layers[o],a=j*size+i,b=j*size+(i+1)%size,c=((j+1)%size)*size+i,d=((j+1)%size)*size+(i+1)%size;
      return mix(mix(p[a],p[b],u-i),mix(p[c],p[d],u-i),v-j);
    }
    for(let i=0;i<65536;i++){
      const x=i%256,y=i>>8;
      const wash=grain(0,x,y)*.53+grain(1,x,y)*.29+grain(2,x,y)*.18;
      const dust=grain(3,x,y)*.27+grain(4,x,y)*.38+speckle()*.35;
      texels.set([wash*255,dust*255,speckle()>.927?255:0,255],i*4);
    }
    const canvasGrain=new T.DataTexture(texels,256,256);
    canvasGrain.wrapS=canvasGrain.wrapT=T.RepeatWrapping;
    canvasGrain.magFilter=T.LinearFilter;
    canvasGrain.minFilter=T.LinearMipmapLinearFilter;canvasGrain.generateMipmaps=true;
    canvasGrain.needsUpdate=true;
    const brush={value:canvasGrain};
    const paint=new T.ShaderMaterial({
      side:T.DoubleSide,uniforms:{brush,opacity:{value:1}},
      vertexShader:`
        attribute vec4 pigment;
        varying vec4 tint;
        varying vec3 worldPos;
        void main(){
          tint=pigment;
          vec4 p=modelMatrix*vec4(position,1.);
          worldPos=p.xyz;
          gl_Position=projectionMatrix*viewMatrix*p;
        }`,
      fragmentShader:`
        varying vec4 tint;
        varying vec3 worldPos;
        uniform sampler2D brush;
        uniform float opacity;
        void main(){
          vec3 toEye=cameraPosition-worldPos;
          float d=length(toEye);
          vec3 E=normalize(toEye);
          vec3 N=normalize(cross(dFdx(worldPos),dFdy(worldPos)));
          vec3 L=normalize(vec3(-.6,.89,.34));
          float diffuse=max(0.,dot(N,L));
          float edge=pow(clamp(1.-dot(N,E),0.,1.),3.);
          float spec=pow(max(0.,dot(N,normalize(E+L))),12.);
          vec3 rgb=tint.rgb*(vec3(.633,.604,.785)+diffuse*vec3(.417,.392,.315));
          rgb+=edge*vec3(.077,.059,.139)+spec*vec3(.064,.046,.069);
          float code=tint.a*255.;
          vec2 coords=worldPos.xz+worldPos.y*vec2(.55,.79);
          vec3 paper=texture2D(brush,coords*.176).rgb;
          if(code>249.5&&code<250.5){
            // 弧窗玻璃下部更暖，映出一层在行进中滑过的天光。
            float glint=pow(.5+.5*cos(dot(E,vec3(7.,-4.,11.))+worldPos.y),6.);
            float side=dot(worldPos.xz,vec2(.73,.67));
            float curtain=.63+.29*paper.r+.089*paper.g+.091*cos(side*11.4+paper.r);
            float lamp=.5+.5*cos(worldPos.y*1.98+side*.31);
            rgb=tint.rgb*(curtain+.31*lamp)+vec3(.063,.026,.008)+vec3(.123,.193,.283)*glint;
            rgb+=vec3(.172,.084,.031)*lamp*lamp;
          }else if(code>90.5&&code<91.5){
            float reflection=pow(.5+.5*cos(dot(E,vec3(-12.,5.,8.))+worldPos.y*.78),4.);
            rgb=tint.rgb+vec3(.026,.054,.107)*reflection;
          }else if(code>230.){
            rgb=tint.rgb;
          }else if(code>102.){
            rgb+=vec3(.107,.053,.019)+.22*spec+.117*edge;
          }else if(code>52.&&code<61.){
            float foil=(paper.r-.5)*.49+(paper.g-.5)*.67;
            float patina=texture2D(brush,worldPos.xz*.052).r;
            rgb=vec3(.961,.654,.072)+vec3(.57,.74,.27)*foil;
            rgb+=vec3(.22,.32,.201)*(paper.b*.97+patina-.44)+vec3(.045,.076,.02)*spec;
            // 金箔映着灯座的边光，高桥下层依次经过阴影和暖光。
            if(code<55.){
              float skylight=.5+.5*sin(dot(worldPos.xz,vec2(.61,.35))+.78*patina);
              rgb*=mix(vec3(.64,.49,.79),vec3(.97,.91,1.),skylight);
            }else{
              // 浅金铺面有错开的箔片，边缘随底纸的纹理磨损，远处收成连续的光带。
              vec2 stones=worldPos.xz*vec2(1.92,2.71)+.079*(paper.rg-.5);
              stones.x+=.471*floor(stones.y);
              vec2 cell=fract(stones),bevel=min(cell,1.-cell);
              float closeUp=1.-smoothstep(8.,26.,d);
              float gutter=1.-smoothstep(.006,.044,min(bevel.x,bevel.y));
              float rim=1.-smoothstep(.016,.095,min(cell.x,cell.y));
              float dye=sin(dot(floor(stones),vec2(2.07,1.31)));
              rgb+=closeUp*(dye*vec3(.032,.046,.017)+rim*vec3(.071,.067,.033)-gutter*vec3(.12,.153,.045));
              float verge=smoothstep(1.7,3.2,abs(worldPos.z-5.8));
              float glow=.5+.5*cos((worldPos.x-9.19)*.739);
              rgb=mix(rgb,rgb*vec3(.88,.7,.84)+vec3(.15,.16,.031)*glow,verge);
            }
          }else if(code>80.5&&code<89.5){
            // 弧形翼膜被铜肋撑开，根部背光透出赭红，最高处反射行进中滑过的天光。
            float bulge=clamp((code-81.)*.125,0.,1.);
            float sun=clamp(.17+.85*dot(N,L),0.,1.);
            float pool=.5+.5*sin(dot(worldPos,vec3(.39,.11,.73)));
            vec3 silk=mix(vec3(.64,.36,.48),vec3(1.,.96,.97),bulge);
            rgb=tint.rgb*silk*mix(vec3(.88,.66,.79),vec3(1.09,1.04,1.02),sun);
            rgb+=vec3(.132,.043,.027)+vec3(.04,.081,.139)*edge;
            rgb+=vec3(.103,.061,.034)*pool*bulge+vec3(.19,.233,.22)*spec;
          }else if(code>93.5&&code<94.5){
            // 紫色外套保留冷色轮廓，桥下仍能看清肩背与下摆。
            float rim=1.-clamp(dot(N,E),0.,1.);
            rgb+=vec3(.058,.046,.128)+vec3(.156,.326,.44)*rim*rim;
          }else if(code>66.&&code<71.){
            rgb+=vec3(.138,.097,.124)*(paper.r+paper.g-1.);
            float spill=pow(.5+.5*cos(worldPos.z*.838+1.06),2.);
            rgb*=.83+.08*cos(worldPos.z*.82)+spec*.084;
            rgb+=vec3(.137,.048,.025)*spill+vec3(.008,.028,.083)*(1.-spill);
            rgb+=vec3(.055,.058,.134)*edge;
            // 屋檐和廊灯在弯街两侧留下深浅不同的影子，近地可见擦亮的砖边。
            float lane=worldPos.x-11.5-.7*sin((-worldPos.z-67.)*.085)-.014*pow(max(0.,-worldPos.z-76.),2.);
            float fronts=smoothstep(59.,75.,-worldPos.z);
            float radius=.84*cos(.861*worldPos.z+.56*lane)+paper.r*.47;
            float pool=fronts*smoothstep(-.8,1.25,radius)*smoothstep(.2,3.9,abs(lane));
            rgb=mix(rgb,rgb*vec3(.47,.48,.68),fronts*smoothstep(1.7,3.95,abs(lane)));
            rgb+=vec3(.48,.195,.062)*pool+vec3(.173,.121,.133)*spec;
          }else if(code>35.&&code<42.){
            float wood=texture2D(brush,worldPos.xz*vec2(.387,.034)).r;
            rgb+=(wood-.5)*vec3(.26,.143,.075)+vec3(.114,.042,.024)*spec;
          }else if(code>25.&&code<33.){
            vec3 R=reflect(-E,N);
            // 漆面由檐下冷影过渡到顶端天光，沿车顶划过一窄一宽两道反射。
            float sky=clamp(.17+.85*R.y,0.,1.);
            float ridge=dot(R,vec3(1.76,.81,.31))+.14*paper.r;
            float light=1.-smoothstep(.07,.58,abs(ridge-.58));
            float glint=1.-smoothstep(.04,.18,abs(ridge+.64));
            rgb=mix(rgb*vec3(.62,.67,.91),rgb*1.11,sky);
            rgb+=vec3(.039,.084,.173)*(paper.r+.43*sky)+vec3(.224,.273,.197)*light;
            rgb+=vec3(.281,.182,.056)*glint+.22*spec;
            if(code>30.5)rgb+=vec3(.15,.077,.023)*(.5+.5*sin(worldPos.y*7.9+R.z));
          }else if(code>16.&&code<23.){
            float course=fract(worldPos.y*2.85);
            rgb*=.79+paper.r*.24+smoothstep(.77,1.,course)*.16;
            rgb+=vec3(.036,.054,.134)*spec;
          }else if(code>8.&&code<15.){
            float wash=texture2D(brush,coords*vec2(.038,.066)).r;
            rgb*=.688+.349*wash+.147*paper.g;
            float stipple=texture2D(brush,coords*vec2(.159,.523)).g-.5;
            rgb+=vec3(.081,.033,.074)*paper.r+.04*spec+.102*stipple;
            float row=sin(worldPos.y*1.988);
            float lamplight=pow(max(0.,row),3.)*(.44+.56*paper.r);
            rgb+=vec3(.118,.05,.009)*lamplight+vec3(.029,.039,.096)*max(0.,-row);
            rgb+=vec3(.074,.042,.009)*smoothstep(.59,.82,wash);
            float bay=sin(dot(worldPos.xz,vec2(.367,.253))+1.64*wash);
            float shadow=.5+.5*sin(worldPos.y*1.987+.52*bay);
            rgb*=.71+.28*shadow+.124*bay;
            rgb+=vec3(.089,.043,.007)*max(0.,-bay)*shadow+vec3(.018,.035,.092)*(1.-shadow);
          }
          // 低处的冷紫雾藏住塔脚，离地越高，蓝紫雾色越深。
          float low=smoothstep(-43.,11.,worldPos.y);
          float drift=sin(.095*worldPos.x+.072*worldPos.z+.15*worldPos.y);
          vec3 haze=mix(vec3(.338,.176,.756),vec3(.092,.123,.414),low);
          haze+=drift*vec3(.071,.032,.075)+vec3(.071,.077,.139)*smoothstep(50.,155.,d);
          float mist=max(0.,d-7.)*.0107+max(0.,-worldPos.y-4.)*.019;
          float f=1.-exp(-mist*mist*.8-.37*mist);
          if(code>249.5&&code<250.5)f+=.094*smoothstep(24.,78.,d)*(1.-f);
          else if(tint.a>.9)f*=.52+.48*smoothstep(36.,117.,d);
          rgb*=1.-.17*smoothstep(31.,79.,d);
          float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
          gl_FragColor=vec4(mix(rgb,haze,f)+(grain-.5)*.022,opacity);
        }`
    });
    const luminous=new T.ShaderMaterial({
      transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
      vertexShader:`
        attribute vec4 pigment;
        attribute vec4 flare;
        varying vec2 uv0;
        varying vec4 radiance;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          uv0=flare.xy;
          p.xy+=uv0*flare.z*vec2(1.,flare.z>6. ? .62 : 1.);
          p.z+=flare.w;
          radiance=pigment*vec4(1.,1.,1.,smoothstep(0.,1.,-p.z)*exp(-abs(p.z)*(flare.z>6. ? .006 : .0115)));
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`
        varying vec2 uv0;
        varying vec4 radiance;
        void main(){
          float r=dot(uv0,uv0);
          float soft=max(0.,1.-r);
          gl_FragColor=vec4(radiance.rgb,radiance.a*soft*soft/(1.+r*5.));
        }`
    });
    const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      depthWrite:false,depthTest:false,
      uniforms:{unproject:{value:new T.Matrix4()},brush},
      vertexShader:`
        uniform mat4 unproject;
        varying vec3 direction;
        void main(){
          direction=(unproject*vec4(position.xy,1.,1.)).xyz;
          gl_Position=vec4(position.xy,1.,1.);
        }`,
      fragmentShader:`
        uniform sampler2D brush;
        varying vec3 direction;
        void main(){
          vec3 D=normalize(direction);
          vec2 p=vec2(atan(D.x,D.z)*.31831,D.y*.93);
          float clouds=texture2D(brush,p*.516).r*.63+texture2D(brush,p*vec2(1.,2.)).r*.37;
          vec3 air=mix(vec3(.523,.251,.864),vec3(.29,.191,.685),smoothstep(-.86,-.18,D.y));
          air=mix(air,vec3(.019,.046,.202),smoothstep(-.12,.62,D.y));
          air+=vec3(.237,.216,.354)*(clouds-.5);
          float d=distance(D,normalize(vec3(-1.,.167,-.305)));
          air+=vec3(.41,.437,.461)*exp(-d*d*63.);
          air+=vec3(.82,.786,.605)*(1.-smoothstep(.059,.062,d));
          vec2 cell=floor(p*291.);
          float seed=fract(sin(dot(cell,vec2(42.89,73.75)))*8515.);
          float stars=smoothstep(.88,.996,seed)*(1.-smoothstep(.007,.187,length(fract(p*291.)-.5)));
          gl_FragColor=vec4(air+stars*vec3(.843,.735,.586),1.);
        }`
    }));
    sky.frustumCulled=false;sky.renderOrder=-100;scene.add(sky);

    // 一个街区只提交一份彩色三角网和一份灯晕。铰接的部件沿用相同材质。
    let batch,frame=[0,0,0,1,0];
    const point=([x,y,z])=>[frame[0]+x*frame[3]+z*frame[4],frame[1]+y,frame[2]-x*frame[4]+z*frame[3]];
    function local(x,y,z,a,fn){
      const f=frame,C=cos(a),S=sin(a);
      frame=[...point([x,y,z]),f[3]*C-f[4]*S,f[3]*S+f[4]*C];
      fn();frame=f;
    }
    function model(parent,draw){
      const old=batch;
      batch={xyz:[],col:[],tri:[],lights:[],rgba:[],flare:[],idx:[]};
      draw();
      const mesh=new T.Mesh(new T.BufferGeometry(),paint);
      mesh.name=draw.name;
      const geo=mesh.geometry;
      geo.setAttribute('position',new T.Float32BufferAttribute(batch.xyz,3));
      geo.setAttribute('pigment',new T.Uint8BufferAttribute(batch.col,4,true));
      geo.setIndex(batch.tri);
      if(batch.lights.length){
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(batch.lights,3));
        g.setAttribute('pigment',new T.Uint8BufferAttribute(batch.rgba,4,true));
        g.setAttribute('flare',new T.Float32BufferAttribute(batch.flare,4));
        g.setIndex(batch.idx);
        const m=new T.Mesh(g,luminous);m.frustumCulled=false;mesh.add(m);
      }
      parent.add(mesh);
      batch=old;return mesh;
    }
    function glow(x,y,z,r,col,k=.6,push=.1){
      const b=batch,j=b.lights.length/3,center=point([x,y,z]);
      for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        b.lights.push(...center);b.rgba.push(col>>16,col>>8&255,col&255,255*k);
        b.flare.push(u,v,r,push);
      }
      b.idx.push(j,j+1,j+2,j,j+2,j+3);
    }
    function face(a,b,c,d,col,shine=0){
      const B=batch,i=B.xyz.length/3;
      for(const p of d?[a,b,c,d]:[a,b,c]){
        const [x,y,z]=p;
        B.xyz.push(frame[0]+x*frame[3]+z*frame[4],frame[1]+y,frame[2]-x*frame[4]+z*frame[3]);
        B.col.push(col>>16,col>>8&255,col&255,shine);
      }
      B.tri.push(i,i+1,i+2);
      if(d)B.tri.push(i,i+2,i+3);
    }
    function block(x,y,z,w,h,d,col,shine=0){
      const X=x+w/2,Y=y+h/2,Z=z+d/2;
      x-=w/2;y-=h/2;z-=d/2;
      face([x,y,z],[X,y,z],[X,Y,z],[x,Y,z],col,shine);
      face([x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z],col,shine);
      face([x,y,z],[x,y,Z],[x,Y,Z],[x,Y,z],col,shine);
      face([X,y,z],[X,y,Z],[X,Y,Z],[X,Y,z],col,shine);
      face([x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z],col,shine);
      face([x,y,z],[X,y,z],[X,y,Z],[x,y,Z],col,shine);
    }
    function pipe(a,b,r,col,n=6,shine=0,R=r){
      const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],d=Math.hypot(dx,dy,dz),l=Math.hypot(dx,dz);
      if(!d)return;
      const ux=l?dz/l:1,uz=l?-dx/l:0,vx=dy*uz/d,vy=l/d,vz=-dy*ux/d;
      let p,q;
      for(let j=0;j<=n;j++){
        const c=cos(j*tau/n),s=sin(j*tau/n),x=ux*c+vx*s,y=vy*s,z=uz*c+vz*s;
        const u=[a[0]+x*r,a[1]+y*r,a[2]+z*r],v=[b[0]+x*R,b[1]+y*R,b[2]+z*R];
        if(j)face(p,q,v,u,col,shine);
        p=u;q=v;
      }
    }
    function turned(x,y,z,profile,col,n=12,d=1,shine=0){
      for(let j=1;j<profile.length;j++){
        const [h,r]=profile[j-1],[H,R,c=col]=profile[j];
        const at=(a,v,s)=>[x+cos(a)*s,y+v,z+sin(a)*s*d];
        for(let i=0;i<n;i++){
          const a=tau*i/n,b=tau*(i+1)/n;
          face(at(a,h,r),at(b,h,r),at(b,H,R),at(a,H,R),c,shine);
        }
      }
    }
    function orb(x,y,z,w,h,d,col,n=9,shine=0){
      const contour=[];
      for(let i=0;i<=6;i++)contour.push([-h*cos(PI*i/6),w*sin(PI*i/6)]);
      turned(x,y,z,contour,col,n,d/w,shine);
    }
    function jewel(x,y,z,r,col,shine=255){
      turned(x,y,z,[[-r*1.35,0],[0,r],[r*1.35,0]],col,5,1,shine);
    }
    function strip(x,y,z,w,h,col,shine=0){
      const a=x-w/2,b=x+w/2,c=y-h/2,d=y+h/2;
      face([a,c,z],[b,c,z],[b,d,z],[a,d,z],col,shine);
    }

    function lantern(x,y,z,full=true){
      if(full){
        turned(x,y,z,[[0,.21],[.1,.21],[.15,.135,gold],[.38,.11],[.55,.058],[2.46,.049],
          [2.54,.135,copper],[2.62,.12,gold],[2.71,.19]],ink,8);
        y+=2.71;
      }else{
        pipe([x,y,z],[x,y+2.55,z],.05,ink,4);y+=2.55;
      }
      turned(x,y,z,[[0,.15],[.44,.245],[.45,0]],0xffebaa,6,1,255);
      turned(x,y,z,[[.42,.325],[.49,.31],[.67,.065],[.81,0]],ink,6);
      if(full){
        for(let i=0;i<6;i++){
          const a=tau*i/6;
          pipe([x+.155*cos(a),y,z+.155*sin(a)],[x+.25*cos(a),y+.45,z+.25*sin(a)],.016,copper,4);
        }
        glow(x,y+.22,z,.74,0xffe6a1,.63,.29);
        glow(x,y-2.59,z,2.1,0xff7722,.33,.13);
      }
      glow(x,y+.22,z,full?1.64:2.56,0xff924e,full?.49:.59,.24);
      glow(x,y+.19,z,full?3.19:4.46,0xff6441,full?.134:.163,.114);
    }
    // 圆弧的里外缘共用切线和桥墩位置。坡度按中心线上的里程计算。
    const arc=(x,y,z,bearing,radius,grade)=>(t,l,h)=>{
      const a=bearing+t/radius;
      return [x+radius*(cos(bearing)-cos(a))+l*cos(a),y+h+grade*t,
        z+radius*(sin(bearing)-sin(a))+l*sin(a)];
    };
    function bridge(P,count,len,width,style,junction=false){
      const half=width/2,street=style==='street',sun=style==='sun',detail=street||sun||style==='rib';
      const gallery=style==='gallery',drop=min(12,len*.54),N=detail||gallery?24:12;
      function lane(t,u,l,r,y,H,col,shine){
        face(P(t,l,y),P(t,r,H),P(u,r,H),P(u,l,y),col,shine);
      }
      for(let j=0;j<count;j++){
        const at=j*len;
        // 转弯处将桥面和拱腹一同细分，防止直线栏边切入弯桥。
        const parts=detail||style==='approach'?12:5;
        for(let i=0;i<parts;i++){
          const t=at+i*len/parts,u=t+len/parts;
          const amber=sun||style==='gold';
          lane(t,u,-half,half,0,0,amber?0xf9ae25:0x5c476c,amber?(sun?56:54):0);
          if(style==='approach'){
            for(let m=-4;m<4;m++){
              const shade=sin(i*3.1+m*8.6+j*2.7);
              lane(t+.016,u-.016,m*.87+.014,(m+1)*.87-.014,.019,.019,
                shade<-.47?0x764d77:shade<.54?0x89618a:0x986c90,69);
            }
          }
          for(const k of [-1,1]){
            const l=k*half;
            lane(t,u,l,l,-.69,0,0x231736);
            lane(t,u,l+.022*k,l+.022*k,-.236,-.149,detail?gold:0xe79558,detail?121:163);
            lane(t,u,l-k*.34,l-k*.29,.034,.034,sun?ivory:gold,255);
            lane(t,u,l-k*.28,l,.031,.031,street?0xaf8d9d:0x472441);
            if(!detail){
              // 小灯沿桥边勾出弧线，在远处缩成暖线。
              for(const f of [.18,.52,.86]){
                const a=mix(t,u,f);
                lane(a-.095,a+.095,l+.031*k,l+.031*k,-.236,-.116,ivory,255);
                if(f===.52)glow(...P(a,l+.116*k,-.146),.99,0xff9247,.39,.2);
              }
            }
            if(street||sun)lane(t,u,l-k*.821,l-k*.351,.027,.027,street?0x483046:0x5a1921);
            if((street&&j===0)||style==='approach'){
              // 沿桥沿埋入短铜条和琥珀灯，飞近时才分出每块砖的节奏。
              const m=(t+u)*.5,v=l-k*.165;
              lane(m-.065,m+.065,l-k*.28,l,.036,.036,0xe68c47,125);
              if(i%3===0){
                face(P(m-.23,v,.043),P(m,l-k*.26,.043),P(m+.23,v,.043),P(m,l-k*.068,.043),lit,255);
                glow(...P(m,l-k*.06,.089),.98,0xff8029,.63,.029);
              }
            }
          }
        }
        for(let i=0;i<N;i++){
          const a=PI*i/N,b=PI*(i+1)/N;
          const t=at+(1-cos(a))*len/2,u=at+(1-cos(b))*len/2;
          const y=-1.05-drop*(1-sin(a)),Y=-1.05-drop*(1-sin(b));
          face(P(t,-half,y),P(u,-half,Y),P(u,half,Y),P(t,half,y),0x302048);
          for(const k of [-1,1]){
            const l=k*half,R=l+.027*k;
            if(style==='rib'){
              // 透空腹板由短桁架连接铜色拱肋，掠过时能看见背后的塔灯。
              face(P(t,l,y+.26),P(u,l,Y+.26),P(u,l,Y),P(t,l,y),0x6a3359,13);
              if(y< -1.31){
                pipe(P(t,l,y+.17),P(t,l,-.59),.095,iron,5);
                if(i%2)pipe(P(t,l,y+.17),P(u,l,-.59),.054,copper,4,120);
                else pipe(P(u,l,Y+.17),P(t,l,-.59),.054,copper,4,120);
              }
            }else if(gallery&&max(y,Y)<-1.94){
              // 高桥腹板透空。由远处的暖窗和近处的冷色石柱交替勾出拱脚。
              face(P(t,l,-.65),P(u,l,-.65),P(u,l,-.96),P(t,l,-.96),0x523051,12);
              face(P(t,l,y+.93),P(u,l,Y+.93),P(u,l,Y),P(t,l,y),0x372446,13);
              pipe(P(t,l,y+.47),P(t,l,-.72),.213,0x231e41,6);
              pipe(P(t,l+.22*k,y+.73),P(t,l+.22*k,-.92),.044,copper,4,125);
              pipe(P(t,l+.036*k,y+.73),P(u,l+.036*k,Y+.73),.051,gold,5,129);
              if(i%3===1){
                const p=P(t,l+.23*k,-1.23);
                jewel(...p,.163,ivory);glow(...p,1.34,0xff8844,.77,.24);
              }
            }else face(P(t,l,-.67),P(u,l,-.67),P(u,l,Y),P(t,l,y),0x41244b,13);
            face(P(t,R,y),P(u,R,Y),P(u,R,Y+.24),P(t,R,y+.24),i%2?0xb5624d:0xd98657);
            if(detail){
              face(P(t,R,y+.24),P(u,R,Y+.24),P(u,R,Y+.29),P(t,R,y+.29),gold,130);
              if(style==='rib'){
                const out=R+.074*k;
                face(P(t,out,y-.047),P(u,out,Y-.047),P(u,out,Y+.013),P(t,out,y+.013),0xffb665,211);
                pipe(P(t,out,y+.041),P(u,out,Y+.041),.073,copper,4,144);
                if(i%3===0)jewel(...P(t,out,y+.463),.101,lit);
              }
            }
          }
        }
        if(street||sun){
          if(street){
            const ww=(width-1.6)/11,d=len/19;
            for(let row=0;row<11;row++){
              const x=-half+.8+ww*row;
              const joint=i=>at+d*(i-(row%2)*.5+((i===0||i===19)?0:.23*sin(i*2.23+row*1.44+j*2.63)));
              for(let col=0;col<=19;col++){
                const low=max(at,joint(col))+.008,high=min(at+len,joint(col+1))-.008;
                if(high>low)lane(low,high,x+.008,x+ww-.008,.021,.021,
                  pick([0xa780a5,0x8e628d,0x805784,0xc095b2,0xa273a2,0xa07191]),69);
              }
            }
            // 桥段接口两侧有短铜箍，脚下留整块砖地。
            if(j<4)for(const k of [-1,1]){
              const x=k*(half-.559);
              for(let col=0;col<13;col++){
                const t=at+(col+.5)*len/13;
                const H=col%3===0?.37:.16;
                face(P(t-H,x,.044),P(t,x+.169,.044),P(t+H,x,.044),P(t,x-.169,.044),
                  col%3===0?0xc58154:0x9c5e65,116);
                if(col%3===0){
                  jewel(...P(t,x,.048),.043,0xffcf78,237);
                  glow(...P(t,x,.062),.65,0xff9023,.409,.046);
                }
              }
              for(const t of [at+.21,at+len*.49]){
                lane(t-.06,t+.06,x-k*1.32,x-k*.239,.033,.033,0x51304d);
                lane(t-.026,t+.026,x-k*1.32,x-k*.239,.038,.038,copper,144);
              }
            }
          }else{
            for(let i=0;i<19;i++)for(const side of [-1,1]){
              const t=at+(i+.5)*len/19,l=side*(half-.585);
              if(side===1&&abs(P(t,l,0)[0])<1.78)continue;
              for(const [a,b,col,h] of [[.285,.168,lit,.041],[.199,.099,0x681b32,.046],[.071,.048,ivory,.052]])
                face(P(t-a,l,h),P(t,l+b,h),P(t+a,l,h),P(t,l-b,h),col,243);
              if(j<2){
                for(const k of [-1,1])pipe(P(t+k*.286,l,.047),P(t+k*.443,l,.047),.017,lit,4,214);
                const [x,y,z]=P(t,side*(half-.115),.052);
                turned(x,y,z,[[0,.127],[.12,.161],[.163,.098,gold],[.19,0]],0x883326,7,1,127);
                for(let j=0;j<5;j++){
                  const a=tau*j/5;
                  jewel(x+.117*cos(a),y+.161,z+.117*sin(a),.068,0xffb318,212);
                }
                jewel(x,y+.2,z,.088,lit);
                if(i%3===0)glow(x,y+.223,z,.71,0xffb520,.51,.23);
              }
            }
          }
          for(let i=0;i<2;i++)for(const side of [-1,1]){
            const t=at+(i+.801)*len*.5;
            const [x,y,z]=P(t,side*(half-.17),0);
            if((sun&&side===1&&abs(x)<5.9)||(street&&side===-1)||(street&&z> -81))continue;
            if(street&&z> -106){
              // 可回望的弯道用矮桩灯，允许镜头从桥外扫过。
              turned(x,y,z,[[0,.159],[.104,.176],[.14,.135,gold],[.38,.094],[.436,.161,copper],
                [.477,.176],[.673,.129,ivory],[.69,.195,gold],[.814,0]],iron,8);
              glow(x,y+.568,z,1.28,0xff7c51,.89,.26);
              glow(x,y+.35,z,2.4,0xff5d35,.32,.11);
            }else lantern(x,y,z);
          }
        }else{
          for(let i=0;i<2;i++){
            const t=at+i*len*.5;
            if(t||!junction)lantern(...P(t,(i?1:-1)*(half-.18),0),false);
            if(style==='gold')glow(...P(t,0,.32),3.05,0xff9137,.49,.33);
          }
        }
      }
      for(let j=0;j<=count;j++)for(const k of [-1,1]){
        const t=j*len,l=k*(half-.27),[x,y,z]=P(t,l,-drop);
        const base=min(-34,-63-y);
        turned(x,y,z,[[base,.53],[-4,.36],[-3.76,.52],[-3.4,.48,copper],[-2.8,.4],[-1.42,.4],
          [-1.24,.63,copper],[-.56,.65],[.07,.75,gold],[.25,.78],[drop-.66,.24]],ink,detail?8:5);
        if(detail||style==='gold'){
          for(const direction of [-1,1]){
            if(j+direction<0||j+direction>count)continue;
            const span=style==='rib'?1:2.5;
            pipe([x,y-6,z],P(t+direction*span,l,-drop*.54),.115,iron);
            if(detail)pipe([x,y-11,z],P(t+direction*span*1.76,l,-drop*.39),.093,iron,5);
          }
          jewel(...P(t,k*(half+.08),-2.68),.34,gold,148);
        }
        if(!detail&&(j===0&&!junction||j===count&&style!=='approach')){
          const [a,b,c]=P(t,l,0);
          turned(a,b,c,[[0,.211],[.75,.074],[.83,.121,copper],[1.04,0]],iron,5);
          jewel(a,b+1.16,c,.106,ivory);
          pipe([a,b-3.72,c],P(t,-l,-.62),.095,copper,4);
        }
      }
    }
    function rail(x,y,z,width){
      block(x,y+.84,z,width,.056,.055,gold,148);
      block(x,y+.31,z,width,.045,.045,iron);
      for(let j=0;j<=Math.ceil(width/.47);j++){
        const X=x+width*(j/Math.ceil(width/.47)-.5);
        block(X,y+.422,z,.04,.84,.042,ink);
        if(j%2===0)jewel(X,y+.875,z,.053,gold,140);
      }
    }
    model(scene,function 金铃站(){
      bridge((t,l,y)=>[16-t,21+y-.54*smooth(30,55,t),5.8-l+3.16*smooth(18,30,t)-28*smooth(25,65,t)],4,17,6.6,'sun');
      // 柚木月台，末端与待发缆车的地板齐平。
      block(0,20.78,1.66,3.8,.4,3.48,iron);
      for(let i=0;i<12;i++)block(0,20.985,.068+i*.278,3.78,.125,.263,i%2?0x9d3e2a:0x763041,37);
      for(const k of [-1,1]){
        local(k*1.78,21.04,1.35,PI/2,()=>rail(0,0,0,2.62));
        block(k*1.65,21.055,1.49,.047,.03,2.96,0x99ffff,255);
        const x=k*1.89;
        if(k<0){
          turned(x,21,1.38,[[0,.22],[.1,.23],[.21,.17,copper],[.65,.116],[4.3,.105],[4.4,.15,gold],[4.65,.15]],ink,8);
          jewel(x,25.89,1.38,.18,0x8dffee);glow(x,25.89,1.38,1.36,0x33dffd,.8);
          pipe([x,24.06,1.38],[.22,25.57,1.38],.099,copper);
          pipe([x,23.98,1.38],[-.81,25.57,1.38],.081,iron);
        }
        for(let j=0;j<3;j++){
          const z=1.56+j*.5;
          face([0,21.058,z],[k*.55,21.058,z+.27],[k*.55,21.058,z+.4],[0,21.058,z+.13],0xadffff,255);
        }
      }
      block(-.62,25.61,1.38,3.01,.15,.23,ink);
      block(-.62,25.68,1.38,3.01,.036,.25,gold,145);
      jewel(.86,25.72,1.38,.115,0x8cffff);glow(.86,25.72,1.38,.98,0x5bcfff,.76);
      glow(0,21.16,2,1.65,0x52ffff,.45);
    });
    model(scene,function 花廊(){
      bridge((t,l,y)=>[road(-53-t)+l,y,-53-t],5,15,7.8,'street');
      // 主拱与航向斜交，两侧立柱让出整个可操控飞行区。
      const overpass=(x,y,l)=>{
        x-=15.1*smooth(0,-9.1,x);
        return [x,y,-36.1+.185*(x-3)+l];
      };
      bridge((t,l,y)=>overpass(t-36.4,25.48+y-.036*(t-39.4),l),4,27.3,2.94,'rib');
      // 东侧复合拱肋。内弧斜跨向飞行方向，双层桁架的下弦和铜包边依次扫过右翼外侧。
      const buttress=(u,l,d=0)=>{
        const a=u*PI/2;
        return [7.21+(10.36+d)*cos(a),12.28+(11.77+d)*sin(a),-37.56+2.66*u+l];
      };
      for(let j=0;j<24;j++){
        const a=j/24,b=(j+1)/24,t=2.19-1.14*a,T=2.19-1.14*b;
        face(buttress(a,-.88),buttress(a,1.68),buttress(b,1.68),buttress(b,-.88),0x241c48,12);
        face(buttress(a,-.88,t),buttress(a,1.68,t),buttress(b,1.68,T),buttress(b,-.88,T),0x573357);
        for(const k of [-.88,1.68]){
          face(buttress(a,k),buttress(a,k,t),buttress(b,k,T),buttress(b,k),j%3?0x48254c:0x643351,12);
          pipe(buttress(a,k),buttress(b,k),.114,0xe68c47,6,145);
          pipe(buttress(a,k,t),buttress(b,k,T),.061,copper,4,126);
          if(j%2===0)pipe(buttress(a,k),buttress(a,k,t),.044,gold,4,125);
        }
        if(j%3===0){
          pipe(buttress(a,-.91),buttress(a,1.71),.097,copper,5,132);
          jewel(...buttress(a,.27,-.147),.189,lit);
          glow(...buttress(a,.27,-.23),1.82,0xff8842,.71,.21);
          pipe(buttress(a,.74,t),overpass(buttress(a,0)[0],24.54,1.27),.094,iron,5);
        }
      }
      turned(18.61,12.28,-37.16,[[-56,.31],[-6,.58],[-5.71,.79,copper],[-4.5,.84,iron],
        [-2.26,1.06],[-2.13,1.17,copper],[-1.85,1.18,gold],[0,1.27,iron],[.54,1.32]],ink,8,1.12);
      for(const y of [5.4,10.38,12.41]){
        pipe([18.61,y,-37.16],[18.2,y,-32.62],.109,copper,6,125);
        pipe([18.61,y-3.1,-37.16],[18.2,y,-33.16],.105,iron,5);
      }
      // 从店面底层引出的金桥，掠下时透过花廊拱洞露出来。
      const lower=arc(3.8,-7.2,-77.5,1.88,-30.5,.065);
      bridge(lower,3,34/3,4.35,'gold');
      for(let j=0;j<34;j++)for(const k of [-1,1]){
        const p=lower(j+.5,k*1.98,.14);
        jewel(...p,.095,lit);
        if(j%3===0)glow(...p,1.29,0xff963b,.52,.13);
      }
      // 下潜的金桥从花廊下层探出。让出上方的灯车支线，透过桥弧能再看见一条弯街。
      const east=arc(10.27,-9.6,-62.4,.861,29,-.092),deep=arc(16.1,-19.8,-86.34,2.24,23,-.047);
      bridge(east,3,16.9,3.56,'gold',true);
      bridge(deep,3,15.2,3.88,'pale');
      for(const path of [east,deep]){
        const warm=path===east;
        for(let i=0;i<36;i++)for(const k of [-1,1]){
          const p=path(i*1.26,k*(warm?1.672:1.786),.127);
          jewel(...p,.136,warm?0xffec93:0x9dffff,252);
          if(i%2===1)glow(...p,1.71,warm?0xff9d19:0x42c8fa,.71,.12);
        }
      }
      const turn=17*PI/2;
      bridge((t,l,y)=>{
        const arcLeft=min(turn,54-t),a=arcLeft/17;
        return [road(-53)-17+(17+l)*cos(a)-max(0,54-t-turn),y-.088*(54-t),-53+(17+l)*sin(a)];
      },3,18,7.8,'approach');
    });
    // 斜跨深井的次级桥梁，留出空隙让低处的灯带一路透上来。
    const viaducts=[
      // 起点的金桥背后，较细的廊桥从高空绕到谷底。
      [-63,23,14,1.94,-42,4,13,-.048],[-36,17,50,.34,57,4,14,.034],
      [-62,30,-32,1.8,-42,3,14,.075],[-72,8,-51,1.2,44,5,15,.096],
      [-58,12,-88,2.1,-74,4,15,.035],[25,6,-23,1.12,-61,4,15,.05],
      [41,16,-49,1.22,-47,4,18,-.086],[41,4,-86,1.66,42,4,16,.05],
      [-44,8,-5,1.62,126,5,16,-.022],[-60,-7,-57,2,-102,6,17,.01],
      [48,-15,-121,-2.1,-84,5,20,-.03],[-35,-15,13,-.37,105,6,17,.07],
      [65,-23,-95,-1.09,-116,6,20,-.041],[-64,-33,-101,.81,97,5,20,.02],
      [35,-6,-81,-.19,110,4,19,.035],[-27,34,41,-.16,-46,4,20,-.1],
      [-89,17,-50,-.13,86,5,18,.021],[-28,33,-12,-1.68,130,4,19,-.026],
      [-48,27,-71,-.64,85,5,18,.06],[47,-14,-87,2.24,74,5,19,.092],
      [-60,-25,0,1.98,-75,5,17,-.03],[-72,-16,11,-.06,72,5,18,.12],
      [-58,-8,-123,1.34,97,6,19,.04],[-53,9,-143,1.8,-135,6,20,.084]
    ];
    for(let i=0;i<viaducts.length;i+=4)model(scene,function 远桥(){
      viaducts.slice(i,i+4).forEach(([x,y,z,a,r,n,d,k],j)=>{
        bridge(arc(x,y,z,a,r,k),n,d,j%2?3.29:2.27,j%3?'pale':'gold');
      });
    });

    const walls=[0xc3234c,0x114899,0xcc6c34,0x9b2154,0x027c9a,0x921630,0x523675,0xde4a49],
      roofs=[0x24316c,0x622758,0x963653,0x3e2855,0x255785],
      windows=[0xffbe55,0xffdf8f,0xff7384,0xffc28f,0x82e8ff,0xffd477,0x120e2e,0x18163b];
    function arch(x,y,z,width,height,col,shine=0){
      const r=width*.5,h=height-r;
      strip(x,y+h/2,z,width,h,col,shine);
      for(let j=0;j<6;j++){
        const a=PI*j/6,b=PI*(j+1)/6;
        face([x,y+h,z],[x+r*cos(a),y+h+r*sin(a),z],[x+r*cos(b),y+h+r*sin(b),z],null,col,shine);
      }
    }
    function pot(x,y,z,r){
      turned(x,y,z,[[0,r*.68],[r,r],[r*1.1,r*1.1,gold],[r*1.25,0]],0xa74742,7);
      for(let i=0;i<5;i++){
        const a=i*tau/5,t=[x+cos(a)*r,y+(1.96+random()*1.08)*r,z+sin(a)*r];
        pipe([x,y+r,z],t,r*.12,0x30794a,4);
        const mid=[x+.5*cos(a)*r,y+1.67*r,z+.5*sin(a)*r];
        face([x,y+r,z],mid,[x+1.53*cos(a)*r,y+2.62*r,z+1.47*sin(a)*r],
          [mid[0]+sin(a)*r*.77,mid[1]-.26*r,mid[2]-cos(a)*r*.77],0x389367);
        turned(...t,[[-r*.49,0],[-r*.2,r*.46],[r*.37,r*.52],[r*.54,r*.21],[r*.41,0]],
          pick([0xed1c59,0xffaf1a,0xe2243e,0xe94572]),5,1,135);
      }
    }
    function canopy(x,y,z,width,tint){
      for(let i=0;i<10;i++){
        const a=x-width*.5+i*width/10,b=a+width/10,col=i%2?tint:0xffe6be;
        face([a,y,z],[b,y,z],[b,y-.14,z+.78],[a,y-.14,z+.78],col);
        face([a,y-.14,z+.78],[b,y-.14,z+.78],[b,y-.39,z+1.29],[a,y-.39,z+1.29],col);
        strip((a+b)*.5,y-.46,z+1.29,b-a,.143,col);
        face([a,y-.529,z+1.29],[b,y-.529,z+1.29],[(a+b)/2,y-.621,z+1.29],null,col);
      }
      pipe([x-width*.5,y-.39,z+1.306],[x+width*.5,y-.39,z+1.306],.021,gold,4,125);
    }
    function facade(width,floors,style){
      const n=max(2,Math.round(width/2.65)),dx=width/n,h=3.16,near=style===2;
      const trim=pick([0x71354d,0x3e2145,0x251936]),fabric=pick([0x812370,0x156995,0xaf223a]);
      const paneWidth=near?1.061:.791+random()*.249;
      const streetSide=abs(frame[0])<34&&frame[2]>-104&&frame[2]<33&&frame[1]>-28;
      const laneSide=style!==0&&abs(frame[0])<32&&frame[2]< -34&&frame[2]> -108&&
        ((12-frame[0])*frame[4]+(-55-frame[2])*frame[3])>0;
      // 远楼完全背向整段镜头活动范围的那一面无需铺窗，保留取色顺序。
      const back=style===0&&((frame[4]>0?46:-17)-frame[0])*frame[4]+((frame[3]>0?24:-121)-frame[2])*frame[3]<0;
      for(let row=0;row<floors;row++){
        const y=row*h,balcony=near&&(row===1||row===3&&random()<.53);
        const door=near&&row===0?Math.floor(random()*n):-1;
        const arched=near||row===floors-1||random()<.71;
        for(let i=0;i<n;i++){
          const x=(i+.5)*dx-width/2,glass=pick(windows),b=near&&row===0?.65:.79;
          if(back)continue;
          const shade=sin(frame[0]*.87+frame[2]*.56+i*3.87+row*1.13);
          const dim=shade+.46*cos(frame[2]*.49+row*2.22)+.27*sin((i>>1)*1.79+frame[0]);
          // 同室的两扇窗大多同色，整层偶有一排熄灯，街边仍有几处冷色橱窗。
          const bay=Math.floor((i+(row%2))*.5);
          const room=sin(frame[0]*2.07+frame[2]*1.14+row*.43+bay*2.03);
          const dark=near?dim>1.18:dim*.54+room*.44+.48*cos(frame[2]*.54+row*2.4)>(style===0?.274:.424);
          const pane=near||i%3===1?glass:room<-.64?0x74c9fb:room<-.19?0xff9b58:room<.2?0xffcf84:0xec799c;
          const color=dark?(room>0?0x141232:0x24183b):pane;
          const litWindow=color>0x290000;
          if(i===door){
            const sign=abs(Math.round(frame[2]/7.42))%3;
            arch(x,y,.035,1.56,2.77,[0x9f653d,0x3e97a2,0xdf7958][sign]);
            arch(x,y,.058,1.36,2.66,ink);
            block(x,y+1.02,.079,1.2,2.08,.063,[0x503047,0x164460,0x7d2939][sign]);
            for(const k of [-1,1]){
              block(x+k*.72,y+1.02,.106,.12,2.045,.166,0xe29d6f);
              block(x+k*.267,y+1.53,.125,.432,.72,.041,sign?sign===1?0x65b3da:lit:0x301c3a,sign?250:0);
              if(sign){
                strip(x+k*.267,y+1.594,.151,.426,.051,trim);
                strip(x+k*.267,y+1.519,.151,.043,.718,trim);
              }
              block(x+k*.267,y+.59,.125,.432,.84,.041,0x301c3a);
            }
            jewel(x+.42,y+1.06,.227,.072,gold,183);
            block(x,y+2.69,.294,1.83,.093,.65,gold,135);
            orb(x,y+2.49,.427,.141,.184,.141,ivory,7,255);
            glow(x,y+2.5,.51,1.91,0xff9239,.86,.19);
            if(laneSide){
              // 花廊三家相邻的小铺分别挂着风筝、月牙和金桂招。
              const pin=x+.891;
              pipe([pin,y+2.49,.082],[pin,y+2.49,1.35],.041,copper,4,125);
              pipe([pin,y+2.149,.082],[pin,y+2.49,.604],.034,trim,4);
              for(const z of [.713,1.201])pipe([pin,y+2.462,z],[pin,y+2.241,z],.021,gold,4,120);
              if(sign===1){
                pipe([pin-.076,y+1.966,.957],[pin+.076,y+1.966,.957],.386,0x1e4676,12);
              }else block(pin,y+1.958,.967,.135,.572,.778,sign?0xa02239:fabric);
              for(const k of [-1,1]){
                const a=pin+k*.081;
                if(sign===1){
                  for(let j=0;j<12;j++){
                    const curve=(u,v)=>[a,y+1.964+.272*sin(u),.943+.272*cos(u)*(v?-.35:1)];
                    const t=(j/12-.5)*PI,u=t+PI/12;
                    face(curve(t,0),curve(t,1),curve(u,1),curve(u,0),0xc9f8ff,246);
                  }
                  jewel(a,y+1.974,.755,.072,ivory);
                }else if(sign===2){
                  for(let j=0;j<5;j++){
                    const t=tau*j/5;
                    const petal=(u,r)=>[a,y+1.967+r*cos(u),.96+r*sin(u)];
                    face(petal(t,0),petal(t+.56,.148),petal(t,.251),petal(t-.56,.148),lit,247);
                  }
                  jewel(a,y+1.966,.951,.081,ivory);
                }else{
                  face([a,y+2.198,.952],[a,y+1.96,1.303],[a,y+1.722,.952],[a,y+1.96,.625],lit,222);
                  jewel(a,y+1.966,.951,.118,teal,184);
                  pipe([a,y+1.681,.588],[a,y+1.681,1.342],.021,copper,4);
                }
              }
            }
            pot(x-.98,y+.026,.36,.25);
            continue;
          }
          if(style===0){
            if(litWindow||streetSide){
              if(streetSide){
                strip(x,y+1.42,.021,paneWidth+.162,1.48,trim);
                strip(x,y+.67,.073,paneWidth+.243,.087,0xc9794f);
                strip(x,y+1.42,.054,.071,1.36,trim);
              }
              const height=streetSide?1.36:1.04+.39*cos(frame[2]*1.17+row*.86);
              strip(x,y+1.42,.035,paneWidth,height,color,litWindow?250:91);
              if(litWindow&&!streetSide&&abs(frame[0])<65&&shade>.25){
                strip(x,y+1.31-height*.5,.076,paneWidth+.27,.146,trim);
                glow(x,y+1.32,.24,1.55,color,.267,.24);
              }
              if(row%3===0||streetSide)strip(x,y+1.64,.053,paneWidth,.081,trim);
            }
            continue;
          }
          if(near){
            arch(x,y+b-.11,.023,1.391,2.08,0xb96949);
            arch(x,y+b-.08,.041,1.291,1.969,trim);
            arch(x,y+b,.067,paneWidth,1.783,color,litWindow?250:91);
            block(x,y+b-.055,.065,1.35,.116,.32,0xc17a56);
            strip(x,y+b+.894,.091,.062,1.806,ink);
            strip(x,y+b+1.21,.092,paneWidth,.059,ink);
            strip(x,y+b+.46,.093,paneWidth,.05,ink);
            for(const k of [-1,1]){
              block(x+k*.61,y+b+.59,.089,.092,1.287,.142,trim);
              pipe([x,y+b+1.21,.094],[x+k*.356,y+b+1.61,.094],.02,copper,4);
            }
            if(row===0&&i!==door&&random()>.39){
              for(const k of [-1,1]){
                const p=x+k*.821;
                block(p,y+b+.577,.125,.279,1.34,.067,trim);
                for(let l=0;l<=7;l++)strip(p,y+b+.09+l*.136,.164,.257,.064,0x9f5452);
              }
            }
          }else{
            if(streetSide){
              strip(x+.054,y+b-.225,.017,paneWidth+.263,.28,0x382040);
              if(arched)arch(x,y+b-.08,.018,paneWidth+.174,1.877,trim);
              else strip(x,y+b+.766,.018,paneWidth+.165,1.712,trim);
              const X=paneWidth*.5;
              strip(x,y+b-.105,.066,paneWidth+.243,.054,0xd58455);
              if((i+row)%3===1){
                for(const k of [-1,1]){
                  const p=x+k*(X+.24);
                  strip(p,y+b+.536,.056,.269,1.14,trim);
                  for(let j=0;j<4;j++)strip(p,y+b+.126+j*.247,.062,.165,.077,0xb56054);
                }
              }
              if(arched)strip(x,y+b+1.736,.066,.288,.128,copper);
              if(shade<-.54){
                block(x,y+b-.09,.095,paneWidth+.34,.115,.34,0xc9865b);
                for(const k of [-1,1])block(x+k*.38,y+b-.23,.068,.126,.226,.205,trim);
              }
            }
            if(arched)arch(x,y+b,.035,paneWidth,1.68,color,litWindow?250:91);
            else strip(x,y+b+.766,.035,paneWidth,1.53,color,litWindow?250:91);
            strip(x,y+b+.761,.057,.061,1.53,trim);
            strip(x,y+b+1.089,.058,paneWidth,.067,trim);
            strip(x,y+b-.039,.061,paneWidth+.144,.092,trim);
          }
          // 道旁几间暖房向外凸出，折角玻璃和下方投影都有真实进深。
          if(laneSide&&frame[1]+y> -5&&!balcony&&room< -.247&&(i+row)%2===0){
            const low=y+b-.073,tall=low+1.697;
            const side=(k,t,h)=>[x+k*(.74-.312*t),h,.127+.434*t];
            for(const k of [-1,1]){
              face(side(k,0,low),side(k,1,low),side(k,1,tall),side(k,0,tall),color,litWindow?250:91);
              face(side(k,0,tall),side(k,1,tall),[x,tall+.285,.151],null,trim);
              face(side(k,0,low),side(k,1,low),[x,low-.406,.074],null,0x522545);
              for(const a of [0,1])pipe(side(k,a,low),side(k,a,tall),.036,trim,4);
              pipe(side(k,0,low),side(k,1,low),.052,copper,4);
              pipe(side(k,0,tall),side(k,1,tall),.052,copper,4);
            }
            strip(x,low+.847,.568,.849,1.693,color,litWindow?250:91);
            strip(x,low+1.15,.571,.869,.074,trim);
            strip(x,low+.847,.572,.061,1.69,trim);
            face(side(-1,1,tall),side(1,1,tall),[x,tall+.285,.151],null,0x803859);
            face(side(-1,1,low),side(1,1,low),[x,low-.406,.074],null,trim);
            for(const h of [low,tall])pipe(side(-1,1,h),side(1,1,h),.055,copper,4,120);
            if(litWindow)glow(x,low+.439,.67,1.63,color,.34,.09);
          }else if(laneSide&&litWindow&&shade>.28){
            face([x-.494,y+b+.041,.113],[x+.494,y+b+.041,.113],
              [x+.352,y+b+.189,.113],[x-.191,y+b+.277,.113],trim);
            strip(x,y+b-.119,.168,paneWidth+.27,.061,copper);
          }
          if(glass>0x290000&&(near||random()<.49)&&litWindow)
            glow(x,y+b+1,.18,near?2.13:2.63,color,near?.36:.239,.3);
        }
        if(laneSide&&row>0&&!balcony&&(near||row%2===0)){
          const d=width/2;
          face([-d,y-.064,.016],[d,y-.064,.016],[d,y-.343,.016],[-d,y-.258,.016],trim);
          block(0,y+.021,.107,width+.043,.164,.302,trim);
          strip(0,y+.087,.269,width+.061,.059,copper);
        }
        if(balcony){
          const d=width-.61;
          block(0,y+.031,.61,d,.179,1.24,0xdc9975);
          rail(0,y+.108,1.217,d);
          for(const k of [-1,1])pipe([k*(d/2-.16),y-.71,.022],[k*(d/2-.16),y,.99],.069,copper);
          if(row===1&&random()<.72)canopy(0,y+2.956,0,d,fabric);
          for(let j=0;j<4;j++){
            const phase=frame[2]*1.41+row*2.7+j*3.79;
            pot((j-1.5+.231*sin(phase))*d/4,y+.153,.923+.138*cos(phase),.24+.054*cos(phase*.84));
          }
        }else if(style===1&&row===1&&random()<.38){
          const q=dx*(random()>.5?.41:-.41);
          canopy(q,y+2.82,0,dx*1.5,fabric);
          block(q,y+.24,.44,dx*1.57,.14,.95,0xac7156);
          block(q,y+.94,.91,dx*1.57,.057,.052,iron);
          for(let j=0;j<=6;j++)block(q+(j-3)*dx*.26,y+.59,.91,.032,.695,.046,ink);
        }
      }
    }
    function dome(x,y,z,r,col,n=10){
      turned(x,y,z,[[0,r*.88],[.12*r,r],[.23*r,r,gold],[.66*r,.89*r],[r,.58*r],[1.28*r,.27*r],
        [1.46*r,.11*r],[1.49*r,.125*r,copper],[2.12*r,0,gold]],col,n);
      jewel(x,y+r*2.08,z,.103*r,ivory);glow(x,y+r*2.08,z,.66*r,0xffad5d,.43);
    }
    function house(x,y,z,a,w,d,floors,col,style=1,terrace=false){
      const roof=pick(roofs),H=3.16*floors;
      local(x,y,z,a,()=>{
        block(0,H/2,0,w,H,d,col,12);
        block(0,H-.037,0,w+.39,.26,d+.39,0x5c324f);
        block(0,H+.071,0,w+.42,.088,d+.42,copper);
        block(0,-.28,0,w+.43,.56,d+.43,iron);
        if(style>0){
          block(0,.092,0,w+.167,.19,d+.167,0x994d50);
          for(let j=2;j<floors;j+=2)block(0,j*3.16,0,w+.15,.133,d+.15,0x93515a);
        }
        for(const k of [1,-1]){
          local(0,0,k*d/2,k===1?0:PI,()=>facade(w,floors,k===1?style:0));
          local(k*w/2,0,0,k*PI/2,()=>facade(d,floors,min(1,style)));
        }
        const u=(w+.47)*.5,v=(d+.47)*.5;
        if(terrace){
          if(y< -11&&y> -49&&abs(x)<59){
            for(const i of [-1,1])for(const k of [-1,1]){
              const px=i*u*.79,pz=k*v*.82;
              pipe([px,-32,pz],[px,-.41,pz],.101,iron,5,0,.252);
              pipe([px,-6.14,pz],[px*.23,-.47,pz],.104,iron,4);
              pipe([px,-6.14,pz],[px,-.47,pz*.23],.104,iron,4);
            }
          }
          block(0,H+.14,0,w+1.39,.151,d+1.31,iron);
          block(0,H+.212,0,w+1.42,.075,d+1.36,0xcb7654,166);
          for(const k of [-1,1]){
            pipe([k*u*.87,H-1.46,v-.37],[k*u*.87,H+.173,v+.383],.112,copper,4);
            jewel(k*(u+.241),H+.227,v+.271,.086,lit);
          }
          return;
        }
        const peak=H+.129+1.11+random()*2;
        for(const k of [-1,1]){
          face([-u,H+.12,k*v],[u,H+.12,k*v],[u*.43,peak,k*v*.22],[-u*.43,peak,k*v*.22],roof,19);
          face([k*u,H+.12,-v],[k*u,H+.12,v],[k*u*.43,peak,v*.22],[k*u*.43,peak,-v*.22],roof,19);
        }
        block(0,peak+.036,0,u*.86,.11,v*.46,roof);
        if(style>0){
          for(const k of [-1,1]){
            pipe([k*u,H+.119,v],[k*u*.43,peak,v*.22],.041,0xc28068,4);
            if(random()<.55){
              const X=k*u*.42;
              block(X,H+.609,v*.686,1.16,1.21,.997,col,12);
              arch(X,H+.214,v*.686+.513,.54,.79,lit,250);
              for(const j of [-1,1]){
                face([X+j*.69,H+1.17,v*.686+.631],[X+j*.69,H+1.17,v*.686-.66],
                  [X,H+1.74,v*.686-.66],[X,H+1.74,v*.686+.631],roof);
                face([X+j*.69,H+1.17,v*.686+.631],[X,H+1.17,v*.686+.631],[X,H+1.74,v*.686+.631],null,col);
              }
            }
          }
        }
        if(style>0){
          block(u*.6,peak-.23,-v*.34,.57,1.99,.53,0x813752);
          block(u*.6,peak+.76,-v*.34,.73,.219,.69,copper);
        }
        if(random()<.36)dome(-u*.26,peak-.69,0,u*.49,roof);
      });
    }
    function bellTower(x,y,z,r,h){
      const col=pick([0x724281,0xad4956,0x3780ab,0x594e87]);
      turned(x,y,z,[[0,.96*r],[h-2.9,r],[h-2.6,1.2*r,copper],[h-2.3,.96*r],
        [h,.96*r],[h+.25,1.21*r,gold],[h+.5,1.19*r]],col,12);
      for(let j=0;j<12;j++)local(x,y,z,j*PI/6,()=>{
        for(let v=h-1.92;v>0;v-=3.7)
          arch(0,v,r*.983,min(1,r*.27),1.52,pick(windows.slice(0,6)),250);
      });
      dome(x,y+h+.42,z,r*1.24,pick(roofs),12);
    }
    // 到站花廊的门、橱窗和阳台离镜头最近，侧视时能逐层辨认。
    model(scene,function 店面(){
      for(let j=0;j<6;j++){
        const z=-79.49-j*7.42,x=road(z)-8.12,a=PI/2-min(.43,max(0,(-z-76)*.024));
        house(x,0,z,a,7.32,7.3,[4,5,4,6,3,5][j],[0x217c9d,0xe27b49,0xc84a65,0x336889,0xb96874,0x526388][j],2);
        house(x,-16.3,z,a,7.68,7.48,5,pick(walls),1,true);
      }
      // 低矮的花台留出落地视线，在转入街侧视角时给近景一层遮合。
      local(road(-72)-3.768,0,-72,PI/2-.052,()=>{
        rail(0,0,0,6.91);
        for(let i=0;i<5;i++)pot((i-2)*1.32,.049,.18,.184+.033*(i%2));
      });
      bellTower(-1,-18,-89,3.8,46);
    });
    const blocks=[
      [-39,18,35,1.9],[-58,12,17,1.8],[-44,16,-24,1.05],[-61,19,-48,.84],
      [-38,4,-66,.3],[-13,-1,-64,.96],[-32,-8,-98,-.3],[-37,18,-124,.1],
      [36,1,-34,-1.48],[47,11,-8,-1.75],[62,8,-58,-1.46],[46,-8,-102,-.9],
      [14,-13,-141,-.08],[61,12,-28,-1.6],[69,18,-81,-1.23],[-87,19,-18,1.57],
      [-71,24,41,2.4],[-37,-10,17,1.79],[-40,-18,-41,.67],[-17,-15,-19,1.07],
      [-12,-15,28,2.48],[12,-24,9,2.34],[12,-38,-27,.37],[41,-21,-28,-.85]
    ];
    for(const [x,y,z,a] of blocks)model(scene,function 楼群(){
      const count=2+Math.floor(random()*2);
      for(let j=0;j<count;j++){
        const q=(j-(count-1)*.5)*7.65,t=y+(j%2?3.7:-1.6)*random(),
          X=x+cos(a)*q,Z=z-sin(a)*q;
        const width=6.9+random()*1.26,D=6.9+random()*1.96;
        house(X,t,Z,a,width,D,2+Math.floor(random()*4),pick(walls),1);
        house(X,t-19.5,Z,a,width+.65,D+.79,6,pick(walls),0,true);
        house(X,t-39.1,Z,a,width+.19,D+.29,6,pick(walls),0,true);
      }
      if(random()<.74&&y> -14)bellTower(x-6.7*sin(a),y-13,z-6.7*cos(a),2.6+random()*1.64,29+random()*22);
    });
    // 远处的屋群和两道下层街道。错开塔顶高度，雾中仍可分辨天际线。
    for(let i=0;i<6;i++)model(scene,()=>{
      for(let j=0;j<11;j++){
        const a=tau*(11*i+j)/66,r=113+random()*46,
          x=cos(a)*r,z=-47+sin(a)*r,h=14+random()*40;
        house(x,-4,z,-a-PI/2,10+random()*5,10,Math.round(h/3.16),pick(walls),0);
        house(x,-53,z,-a-PI/2,14,12,15,pick(walls),0);
      }
      for(let j=0;j<11;j++){
        const x=random()*117-65,z=-random()*126+8,y=-69-random()*16;
        house(x,y,z,random()*2,8+random()*5,9,6+Math.floor(random()*6),pick(walls),0);
      }
    });

    function tram(interior,col,crossing=false){
      const car=model(scene,()=>{
        const side=interior?1.77:1.55,top=crossing?3.19:interior?2.54:2.16;
        block(0,-.213,0,2.96,.406,side*2,col,31);
        block(0,-.41,0,3.03,.095,side*2+.05,copper,139);
        block(0,-.49,0,2.65,.094,side*2-.25,iron);
        block(0,-.01,0,3.08,.088,side*2+.06,gold,148);
        if(interior||crossing)for(let i=-5;i<=5;i++)block(i*.256,.05,0,.248,.06,side*2,i%2?0x934536:0x713439,37);
        else block(0,top*.49,0,2.69,top,side*2-.16,lit,255);
        for(const k of [-1,1]){
          local(0,0,k*side,k>0?0:PI,()=>{
            if(k===1&&interior){
              for(const i of [-1,1]){
                block(i*1.17,.366,0,.654,.614,.126,col,31);
                block(i*1.17,.661,0,.682,.08,.173,gold,142);
                jewel(i*1.21,.36,.078,.073,lit);
              }
            }else{
              block(0,.35,0,2.85,.665,.125,col,31);
              block(0,.675,0,2.97,.092,.166,gold,137);
              jewel(0,.22,.21,.272,ivory);
              glow(0,.22,.313,1.314,0xff9833,.69,.173);
            }
          });
          local(k*1.428,0,0,k*PI/2,()=>{
            if(!interior||k<0){
              block(0,.376,0,side*2,.68,.138,col,31);
              block(0,.719,0,side*2,.088,.177,gold,153);
              if(interior){
                for(let j=-2;j<=2;j++)for(const g of [-1,1]){
                  jewel(j*.577,.333,.067*g,.186,ink,0);
                  jewel(j*.577,.333,.153*g,.091,0x92f3ff);
                }
              }
            }else{
              for(const i of [-1,1]){
                block(i*1.39,.33,0,.75,.622,.152,col,31);
                block(i*1.39,.65,0,.83,.088,.162,gold,159);
                jewel(i*1.39,.337,.08,.157,ivory);
              }
            }
            if(!interior&&!crossing)for(let i=-1;i<=1;i++)block(i*.74,1.33,-.073,.081,1.33,.115,ink);
          });
          for(const j of [-1,1]){
            const x=1.417*k,z=(side-.023)*j;
            if(interior&&k===1&&j===1){
              // 登车口用悬挑梁，车尾没有穿过乘客头部的立柱。
              pipe([x,top,z],[x,top-.152,z],.073,copper,8);
              jewel(x,top-.165,z,.064,ivory);
              continue;
            }
            pipe([x,0,z],[x,top,z],.071,copper,8,121);
            if(interior){
              turned(x,top-.46,z,[[0,.079],[.066,.15],[.311,.194,ivory],[.37,.19],[.454,.174]],gold,7,1,255);
              glow(x,top-.29,z,.96,0xff9a34,.64,.19);
              pipe([x,top-.67,z],[x*.69,top,z],.053,copper);
            }
          }
        }
        // 弧面铜顶及屋脊。舱门一侧特意空出踏步。
        const roofAt=(a,k,h=0)=>[1.66*cos(a),top+.46*sin(a)+h,(side+.166)*k];
        for(let i=0;i<16;i++){
          const a=i*PI/16,b=(i+1)*PI/16;
          const panel=crossing?(i%4<2?0x0585a9:0x105783):interior&&i%4<2?0x126476:col;
          face(roofAt(a,1),roofAt(b,1),roofAt(b,-1),roofAt(a,-1),panel,28);
          if((crossing||interior)&&i%2===0){
            pipe(roofAt(a,-1,.012),roofAt(a,1,.012),.019,0x53bfc0,4,104);
            if(crossing)for(const k of [-1,1]){
              const cap=(u,v,h=.024)=>roofAt(u,k*v,h);
              face(cap(a,.97),cap(b,.97),cap(b,.89),cap(a,.77),0x0d355a,28);
              face(cap(a,.91,.041),cap(b,.91,.041),cap(b,.88,.041),cap(a,.784,.041),0xffbd60,156);
              jewel(...cap(a,.659),.052,0xb7ffff);
            }
            for(const k of [-.57,.57])jewel(...roofAt(a,k,.047),.041,lit,155);
          }
          for(const k of [-1,1]){
            face(roofAt(a,k),roofAt(b,k),[0,top-.026,(side+.165)*k],null,col);
            pipe(roofAt(a,k),roofAt(b,k),.047,gold,5,146);
          }
          if(interior||crossing)for(const k of [-.56,0,.56])
            pipe(roofAt(a,k,.024),roofAt(b,k,.024),crossing?.042:.018,copper,5,146);
        }
        for(const k of [-1,1]){
          block(0,top,(side+.164)*k,3.435,.121,.113,copper,128);
          pipe([0,top+.386,k*1.27],[0,4.14,0],.086,copper,6,137);
          pipe([k*.89,top+.353,0],[0,4.14,0],.061,gold,6,129);
        }
        block(0,4.151,0,.36,.19,.61,iron);
        for(const k of [-1,1]){
          pipe([-.347,4.434,k*.32],[.347,4.434,k*.32],.199,ink,10);
          for(const u of [-1,1]){
            orb(u*.35,4.434,k*.32,.043,.168,.168,copper,6,134);
            if(interior||crossing){
              orb(u*.39,4.434,k*.32,.029,.127,.127,ink,8);
              orb(u*.42,4.434,k*.32,.034,.064,.064,gold,7,156);
            }
          }
        }
        if(crossing)for(const k of [-1,1]){
          pipe([k*.242,4.234,-.74],[k*.242,4.234,.74],.039,copper,6,157);
          pipe([k*.292,4.474,-.581],[k*.292,4.474,.581],.029,gold,5,198);
          pipe([k*.221,4.233,-.718],[k*.221,4.233,.718],.021,lit,4,233);
          for(const j of [-1,1]){
            pipe([k*.223,4.42,j*.32],[k*.313,4.42,j*.32],.21,copper,8,157);
            jewel(k*.31,4.215,j*.786,.061,0x88faff,253);
          }
          local(0,0,k*side,k>0?0:PI,()=>{
            block(0,.412,-.335,2.57,.607,.487,0x236e83);
            block(0,.756,-.335,2.57,.087,.494,0x492542);
            block(0,top-.135,0,2.86,.266,.105,0x034963);
            block(0,top-.274,0,2.87,.045,.125,lit,231);
            for(const i of [-1,1]){
              const x=i*1.26;
              turned(x,top-.72,0,[[0,.079],[.055,.129,gold],[.381,.15,ivory],[.49,.114]],copper,7,1,255);
              glow(x,top-.49,.03,1.14,0xff9842,.72,.24);
            }
            for(const i of [-1,1]){
              pipe([i*1.41,top-.61,0],[i*.84,top,0],.06,copper,4);
              jewel(i*1.33,.81,0,.087,lit);
            }
            block(0,.41,.075,2.76,.051,.056,copper,149);
          });
          local(k*1.428,0,0,k*PI/2,()=>{
            block(0,top-.135,0,side*2,.266,.105,0x034963);
            for(const i of [-1,1])pipe([i*1.51,top-.61,0],[i*.94,top,0],.06,copper,4);
            for(const i of [-1,0,1])jewel(i*.88,.33,.083,.131,lit);
          });
        }
        if(!interior&&!crossing)glow(0,1.51,0,3.46,0xffad48,.43,1.78);
      });
      return car;
    }
    const coach=tram(true,0x0d788a),shuttles=[];
    coach.name='缆车';
    const gate=model(coach,()=>{
      block(0,.335,1.77,1.67,.624,.153,0x075667);
      block(0,.661,1.77,1.73,.08,.173,gold,143);
      for(const y of [.133,.355,.532])block(0,y,1.859,1.63,.036,.027,copper,139);
      jewel(0,.37,1.921,.22,ivory);
      glow(0,.37,2.01,.92,0xff963a,.62);
    });
    const rope=(a,b,r=.052)=>{
      pipe(a,b,r,0x16112c,6);
      pipe([a[0],a[1]+.397,a[2]],[b[0],b[1]+.397,b[2]],r*.5,0xb96b4a,4);
    };
    model(scene,function 金铃站缆绳(){
      const pt=q=>[carX(q),carY(q)+4.595,-1.85-q];
      for(let j=-1;j<16;j++)rope(pt(j*3.23),pt((j+1)*3.23),.089);
      for(let j=1;j<=7;j++){
        const [x,y,z]=pt(j*6.46);
        jewel(x,y+.45,z,.089,0x81edff);glow(x,y+.44,z,.96,0x5bddff,.77);
      }
    });
    const under=tram(false,0x1279a0,true);under.name='横行缆车';
    // 灯车从桥东悬街驶来。车厢外缘留在满舵下最远的翼尖以东，末端低于蓝车横索。
    const lampSlope=-.2,lampX=z=>24.44+lampSlope*(z+62),lampY=4.42;
    const redCar=model(scene,function 暖灯车(){
      const shell=0x9c1231,lip=0xf13e39,ruby=0xb91832,rail=0x4c193c;
      block(0,.29,0,2.61,.564,3.56,ruby,18);
      block(0,.082,0,2.72,.092,3.65,copper,157);
      block(0,.594,0,2.84,.137,3.712,gold,146);
      block(0,1.41,0,2.519,1.61,3.581,0xffac41,250);
      for(const k of [-1,1]){
        local(0,0,k*1.846,k===1?0:PI,()=>{
          strip(0,1.435,0,2.708,1.58,rail);
          for(const j of [-1,1]){
            arch(j*.64,.722,.019,1.105,1.452,0xffde80,250);
            strip(j*.64,1.746,.038,1.077,.052,shell);
            strip(j*.64,1.33,.038,.047,1.18,shell);
            glow(j*.64,1.26,.126,1.98,0xff9432,.64,.04);
            pipe([j*1.319,.2,0],[j*1.319,2.34,0],.061,gold,6,137);
            jewel(j*.88,.318,.04,.109,ivory);
          }
          block(0,2.228,.035,2.8,.169,.17,ruby,19);
          for(const y of [.634,2.33])pipe([-1.412,y,.132],[1.412,y,.132],.052,gold,5,148);
          jewel(0,.368,.086,.223,gold);
          jewel(0,.368,.183,.092,ivory);
          glow(0,.36,.19,1.96,0xff651f,.62);
        });
        local(k*1.33,0,0,k*PI/2,()=>{
          for(let j=0;j<4;j++)block((j-1.5)*1.153,1.48,.012,.097,1.718,.122,rail);
          for(let j=-1;j<=1;j++){
            strip(j*1.153,1.391,.009,1.066,1.52,0xffc15e,250);
            strip(j*1.153,1.68,.027,1.071,.058,rail);
            strip(j*1.153,1.427,.053,.041,1.481,shell);
            strip(j*1.153,.883,.046,1.101,.283,shell,31);
            jewel(j*1.153,.887,.082,.11,gold,183);
            for(const k of [-1,1])face([j*1.153+k*.527,2.12,.032],[j*1.153+k*.257,2.12,.032],
              [j*1.153+k*.527,1.74,.032],null,shell);
            glow(j*1.153,1.215,.13,1.417,0xffab36,.42,.29);
          }
          block(0,2.24,0,3.69,.176,.144,shell,31);
          for(const y of [.365,1.017,2.285])pipe([-1.864,y,.083],[1.864,y,.083],.029,gold,5,144);
        });
        pipe([k*.125,3.422,-.834],[k*.898,2.61,-1.7],.052,copper,6,127);
        pipe([k*.125,3.422,.834],[k*.898,2.61,1.7],.052,copper,6,127);
        pipe([-.217,3.575,k*.63],[.217,3.575,k*.63],.206,rail,9);
        for(const j of [-1,1])orb(j*.227,3.575,k*.63,.036,.122,.122,copper,8,157);
      }
      pipe([0,3.345,-.956],[0,3.345,.956],.085,gold,6,133);
      const roof=(i,z)=>[1.547*cos(i*PI/16),2.332+.635*sin(i*PI/16),z];
      for(let i=0;i<16;i++){
        face(roof(i,-2.06),roof(i+1,-2.06),roof(i+1,2.06),roof(i,2.06),i%4<2?lip:ruby,30);
        for(const k of [-1,1]){
          face(roof(i,k*2.06),roof(i+1,k*2.06),[0,2.25,k*2.06],null,shell);
          pipe(roof(i,k*2.06),roof(i+1,k*2.06),.033,gold,5,146);
          pipe(roof(i,k*1.14),roof(i+1,k*1.14),.023,copper,5,128);
        }
        if(i%4===0)pipe(roof(i,-2.082),roof(i,2.082),.024,copper,4,162);
      }
      for(const k of [-1,1])for(const j of [-1,1]){
        const x=1.472*k,z=2.017*j;
        turned(x,1.61,z,[[0,0],[.151,.106,gold],[.214,.197,ruby],[.512,.197,lit],[.628,.094],[.736,.07,copper]],ruby,7,.94,236);
        glow(x,1.974,z,1.67,0xff8434,.72,.24);
      }
    });
    redCar.rotation.y=Math.atan(lampSlope);
    redCar.scale.set(1.24,1.105,1.29);
    model(scene,function 城中缆绳(){
      rope([lampX(-86),lampY,-86],[lampX(-51),lampY,-51],.059);
      for(const z of [-86,-51]){
        const x=lampX(z);
        for(const k of [-1,1]){
          pipe([x+k*2.35,-42,z],[x+k*2.35,lampY+.45,z],.203,iron,7,0,.131);
          pipe([x+k*2.35,lampY-1.77,z],[x+k*.47,lampY+.26,z],.092,copper,5);
          jewel(x+k*2.35,lampY+.46,z,.12,lit);
        }
        pipe([x-2.45,lampY+.31,z],[x+2.45,lampY+.31,z],.136,ink);
      }
      const cross=x=>[x,wireY(x),wireZ(x)];
      rope(cross(-41),cross(1),.054);
      for(let x=1;x<14;x++)rope(cross(x),cross(x+1),.054);
      for(let x=14;x<32;x+=2)rope(cross(x),cross(x+2),.054);
      rope(cross(32),cross(43),.054);
      const lines=[[-63,36,-21,26,36,-12],[-59,19,32,-27,19,-58],[-34,11,17,22,11,-7],
        [12,35,16,34,35,-53],[-31,24,-82,23,24,-58],[-49,29,-48,32,29,-85],
        [29,6,-83,39,6,-3],[-38,-9,-75,36,-9,-18],[-13,-7,-45,53,-7,-83],
        [-57,32,-52,-18,32,16],[-64,25,26,-32,25,-35],[-78,33,1,-17,33,18],
        [-16,36,-77,51,36,-26],[-15,13,-95,42,13,-97],[-31,9,-66,-30,9,25],
        // 深处三条错层支线从起点可见，都在主航线以西。
        [-39,30,-32,-32,30,46],[-54,27,42,-47,27,-38],[-27,23,26,-16,23,-25,.434]];
      for(const [x,y,z,X,Y,Z,start] of lines){
        rope([x,y,z],[X,Y,Z],.05);
        const length=Math.hypot(X-x,Z-z);
        const car=tram(false,pick([0xa32642,teal,0x3c477f]));
        car.rotation.y=atan2(X-x,Z-z);
        const offset=start??random()*.81;
        shuttles.push({car,x,y,z,X,Z,offset,speed:(3.1+random()*1.75)/length});
      }
    });
    under.rotation.y=atan2(1,-.58);
    under.scale.set(1.21,1,1.31);

    // 花廊地砖上的着陆纹，镶嵌图案与接地判定共用同一条桥中线。
    const rosette=model(scene,()=>{
      for(let i=0;i<16;i++){
        const at=(d,r)=>[cos(tau*(i+d)/16)*r,0,sin(tau*(i+d)/16)*r];
        for(const [r,R,col] of [[2.61,2.7,lit],[2.5,2.534,ivory],[1.68,1.755,gold]])
          face(at(0,r),at(0,R),at(1,R),at(1,r),col,255);
        face(at(.5,2.37),at(.91,2.04),at(.5,1.75),at(.09,2.04),ivory,255);
        face(at(0,.48),at(.5,1.57),at(1,.48),null,gold,255);
      }
      glow(0,.18,0,4.13,0xff7822,.31,.03);
    });
    rosette.material=new T.ShaderMaterial({
      side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{brush,opacity:{value:1}},
      vertexShader:paint.vertexShader,fragmentShader:paint.fragmentShader
    });
    rosette.name='花廊金盘';
    rosette.position.set(road(touchdown),.054,touchdown);
    const pulse=new T.Mesh(new T.CircleGeometry(1,52),new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{age:{value:0}},
      vertexShader:`
        varying vec2 coord;
        void main(){coord=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
      `,
      fragmentShader:`
        varying vec2 coord;
        uniform float age;
        void main(){
          float r=length(coord);
          float rim=1.-smoothstep(.004,.069,abs(r-.91));
          float pool=exp(-r*r*5.)*(1.-smoothstep(.02,.68,age));
          gl_FragColor=vec4(vec3(1.,.72,.29),(.87*rim+.77*pool)*(1.-age));
        }`
    }));
    pulse.rotation.x=-PI/2;scene.add(pulse);
    const sparks=model(scene,()=>{
      for(let i=0;i<880;i++){
        const x=random()*87-45,y=random()*59-11,z=16-random()*123,r=.024+random()*.052;
        jewel(x,y,z,r,pick([ivory,0x89ecff,0xffadc3]));
        if(i%3===0)glow(x,y,z,r*6,0xffb452,.6);
      }
    });

    sparks.name='流萤';
    model(scene,function 暮霭(){
      // 暖浮光贴近窗区，蓝雾退在铁桥之后。透过桥洞可见不同高度的层次。
      for(const [x,y,z,shade] of [
        [-31,11,12,0xcf4384],[-28,8,-14,0x904cfb],[-21,-5,-31,0xc357be],
        [-13,6,-57,0xff8069],[-30,21,-24,0xff7270],[35,14,-28,0x6679ff],
        [27,-7,-45,0xa463ff],[33,4,-83,0x626fff],[34,0,-103,0x318cff],
        [28,11,-112,0xa24bff],[17,-27,-97,0xfe45ae],[6,-13,-86,0xee4cc2],
        [12,14,-64,0x5151fa],[23,21,-69,0x9357f5],[38,16,-59,0x475afd],
        [35,-16,-68,0x446aff],[39,-6,-73,0xec399b],[29,-24,-61,0x4ab3ff],[31,-9,-88,0xac41ef]
      ]){
        glow(x,y,z,18,shade,.52);
        glow(x+4,y-2,z,12,shade,.21);
      }
      for(let j=0;j<68;j++){
        const a=random()*tau,r=33+random()*54;
        glow(cos(a)*r,-39+random()*60,-47+sin(a)*r,11+random()*17,
          pick([0xd52ca1,0x406dff,0x5d52ff,0x306aff,0x8636ee]),.265+random()*.23);
      }
    });
    // 下站退到斜索的远侧，树脂顶棚、黄铜挑梁和横向木板依次从翼下经过。
    model(scene,function 下层月台(){
      local(-1.9,5.38,-44.2,atan2(.58,1),()=>{
        block(0,-.38,0,16.8,.66,3.96,iron);
        for(let i=0;i<42;i++)block((i-20.5)*.4,-.035,0,.384,.11,3.87,i%3?0x97374a:0xca7155,37);
        for(const k of [-1,1]){
          block(0,-.146,k*1.99,16.9,.15,.143,copper,139);
          block(0,.042,k*1.78,16.8,.043,.115,gold,255);
          for(let j=-3;j<=3;j++){
            const x=2.61*j;
            jewel(x,-.417,k*2.04,.115,ivory);
            glow(x,-.417,k*2.141,.802,0xf9a542,.78,.17);
          }
        }
        for(const x of [-7.5,-2.5,2.5,7.5]){
          pipe([x,-37,0],[x,-.59,0],.191,iron,8,0,.34);
          for(const k of [-1,1])pipe([x,-3.46,0],[x,-.61,1.72*k],.097,copper,5);
        }
        rail(0,.021,-1.83,16.67);
        for(const x of [-8.16,8.16])local(x,.021,0,PI/2,()=>rail(0,0,0,3.65));
        for(const x of [-7.8,-2.1]){
          pipe([x,0,-1.286],[x,3.05,-1.286],.106,ink);
          pipe([x,1.62,-1.286],[x,2.94,.68],.055,gold,6,130);
          lantern(x,0,1.41,false);
        }
        for(let j=0;j<9;j++){
          const x=-8.26+j*.737;
          block(x+.342,2.981,-.203,.716,.126,3.231,j%2?0x176678:0x288d9d,28);
          block(x+.368,2.798,1.389,.733,.286,.116,j%2?0x98273b:0xf0c265);
        }
        block(-4.94,3.069,-.203,6.94,.117,.166,gold,143);
        for(let i=0;i<3;i++){
          const x=1.36+1.53*i;
          block(x,.23,-1.31,1.32,.418,.623,0x81423a,37);
          block(x,.491,-1.31,1.462,.113,.741,copper,152);
          pot(x,.561,-1.31,.241);
        }
      });
      // 右侧拱脚接一条悬街，背后的窗列和近处灯杆反向错动。
      bridge(arc(19.4,9.45,-36.36,1.23,35,-.082),2,16,3.01,'gold');
      house(24.24,6.21,-35.36,-1.23,7.64,6.91,4,0xc75040,2);
      house(24.24,-13.17,-35.36,-1.23,7.96,7.44,6,0x573163,1,true);
      house(26.6,3.64,-44.88,-1.74,8.47,6.79,5,0x225c80,2);
      house(26.6,-15.75,-44.88,-1.74,8.76,7.52,6,0x6e2442,1,true);
      // 西楼退至索道另一侧，离舱时让远处的冷雾衬住蹬离车板的轮廓。
      house(-19.1,2.38,-43.87,1.09,7.1,6.44,4,0x188194,2);
      house(-19.1,-16.99,-43.87,1.09,7.43,6.84,6,0xc8773d,1,true);
      glow(-11.32,12.41,-48.3,13.8,0x4f79ff,.56,.27);
      const a=arc(-28.5,6.04,-43.14,2,-37,-.034);
      bridge(a,2,9.81,3.4,'pale');
      for(let i=0;i<3;i++)lantern(...a(3+6*i,-1.47,0));
    });
    model(scene,function 钟楼街(){
      // 钟楼两侧的屋檐逐层后退，从街角的缝隙可以看到远桥。
      for(const [x,y,z,a,n,col] of [
        [36.5,-8,-95,-.82,5,0xa9344a],[37,3,-98,-1.13,4,0x307997],
        [42.7,7,-105,-1.05,6,0xc55842],[24,3,-126,-.47,6,0x954661],
        [15,9,-123,.25,4,0x186c96],[-21,4,-86,.77,4,0xbc4b59],
        [-6,-12,-74,.36,3,0x1d6898]
      ]){
        house(x,y,z,a,7.5,7.7,n,col,1);
        house(x,y-22.66,z,a,7.72,7.98,7,0x742f55,0,true);
      }
      bridge(arc(20.3,17.4,-124,1.21,-33,-.1),2,11.3,2.52,'pale');
    });
    model(scene,function 斜街灯廊(){
      // 起步和离站时从金桥的空隙看见下一层小屋、廊桥与灯带。
      const lane=arc(-37.6,14.23,7.57,1.98,-48,.084);
      bridge(lane,2,11.38,2.18,'pale');
      for(const [x,y,z,a,col,floors] of [
        [-33.7,6.91,2.67,1.28,0x297a99,3],[-25.9,8.64,4.35,1.78,0xc45a45,3],
        [-23.8,4.03,-4.59,1.06,0x69478c,4],[-44.2,15.31,-6.61,1.71,0xab284e,5],
        [-16.7,8.35,-29.54,1.37,0x0b698c,4]
      ]){
        house(x,y,z,a,5.92,5.14,floors,col,1);
        house(x,y-16.13,z,a,6.29,5.43,5,0x513659,0,true);
      }
      // 灯架以不等高的弧线呼应索道。远处留冷色天空，近处铜廊更暖。
      const strings=[
        [-23.4,19.1,5.24,-16.1,17.1,-13.25,2.47],
        [-34,27.23,-4.32,-38.9,22.64,15.56,2.14],
        [-25.6,24.3,-29.33,-11.15,18.3,-42.25,1.52],
        [25.1,14.64,-44.3,36.64,17.66,-62.2,2.36],
        [-9.74,16.3,-48.3,-2.62,10.64,-68.5,2.38]
      ];
      for(const [x,y,z,X,Y,Z,sag] of strings){
        let last=[x,y,z];
        for(let i=1;i<=16;i++){
          const u=i/16,pt=[mix(x,X,u),mix(y,Y,u)-4*sag*u*(1-u),mix(z,Z,u)];
          pipe(last,pt,.024,ink,4);
          if(i<16){
            const r=i%3?.079:.131;
            jewel(...pt,r,i%5?ivory:0x84edff);
            glow(...pt,1.31,i%5?0xff974b:0x39cfff,.62,.17);
          }
          last=pt;
        }
      }
    });
    model(scene,function 远岛(){
      // 远桥斜穿两个街区的屋顶，桥心留出整段航道。另一条灯街从下方沿谷地弯向右岸。
      const ridge=(t,l,h)=>[t-31.8,13.57+.149*t+h,-52.2-.317*t-2*sin(.082*t)+l];
      bridge(ridge,3,31.6,3.91,'gallery');
      for(let j=1;j<=21;j++){
        const t=j*4.32;
        pipe(ridge(t,1.761,.024),ridge(t,1.761,.89),.079,iron,5);
        jewel(...ridge(t,1.761,1.03),.181,ivory);
        glow(...ridge(t,1.76,1.13),1.86,0xff9836,.69,.17);
      }
      bridge(arc(28.6,6.8,-92,2.96,-37,.083),3,14.6,2.76,'gold');
      // 飞行方向的远景分三层，雾里的塔顶，错层的街桥，近些的塔楼窗口。
      bridge(arc(-11.4,26.24,-111.5,1.32,61,-.09),4,13.8,2.37,'pale');
      for(const [x,y,z,a,floors,col] of [
        [12.4,19.8,-133.7,.28,6,0x724786],[22.6,16.2,-138,-.19,7,0xb53552],
        [31,21.3,-119,-.48,5,0x277496],[31.3,10.2,-112.2,-.86,5,0xd3653d],
        [48.8,9.3,-82.2,-.92,4,0x633883],[54.2,5.41,-69.38,-1.22,6,0x24639b]
      ]){
        house(x,y,z,a,7.21,6.52,floors,col,1);
        house(x,y-22.56,z,a,7.58,6.93,7,0x5b4472,0,true);
      }
      for(const [x,y,z,col] of [
        [24,15,-97,0x335dfc],[14,20,-118,0x5d83fa],[29,19,-64,0x6159ff],
        [-41,23,-6,0x4266fe],[-23,13,5,0xde4a65],[-24,22,-32,0xad4f9a]
      ])glow(x,y,z,14,col,.46);
    });
    model(scene,function 低檐(){
      // 低层铺面贴在花廊左下，最高的脊瓦也低于桥面。屋面斜穿视线，右侧留出金盘。
      house(4.1,-15.08,-61.5,-.09,4.64,6.83,4,0xa24a44,1,true);
      local(4.1,-.71,-61.5,-.09,()=>{
        const eave=2.69,end=3.82;
        block(0,-1.46,0,4.82,.31,7.14,0x612640);
        for(const k of [-1,1]){
          const z=k*(end-.239);
          face([-2.39,-1.38,z],[2.39,-1.38,z],[0,-.041,z],null,0xb64437);
          pipe([0,-1.43,z],[0,-.05,z],.085,gold);
          for(const j of [-1,1]){
            pipe([0,0,k*end],[j*eave,-1.33,k*end],.069,copper,6,175);
            pipe([j*1.33,-1.41,z],[0,-.17,z],.051,iron);
          }
          // 叠瓦的阴边，檐口的釉光和少量铜钉随透视一起掠过。
          const pt=(v,z,h=0)=>[k*v*eave,-v*1.33+h,z];
          for(let row=0;row<7;row++){
            const l=row/7,r=(row+1)/7;
            for(let i=0;i<14;i++){
              const a=end*(i/7-1),b=a+end/7;
              const tint=[0xa73729,0xb93928,0xca4b2d,0xe66736,0xbb3b2b][(i*7+row*2+Math.floor(i/3))%5];
              face(pt(l,a),pt(l,b),pt(r,b,.06),pt(r,a,.06),tint,19);
              face(pt(r,a),pt(r,b),pt(r,b,.06),pt(r,a,.06),0x662237);
              if(i%3===0)pipe(pt(l,a,.021),pt(r,a,.064),.024,0xf48243,4,120);
            }
          }
          for(const z of [-3.34,-2.19,-.71,.71,2.19,3.34]){
            pipe([k*2.15,-2.52,z],pt(.98,z,-.11),.071,iron,5);
            jewel(...pt(1,z,-.09),.063,lit);
          }
          pipe(pt(1,-end),pt(1,end),.082,copper,6,162);
          for(const z of [-2.83,1.38]){
            jewel(...pt(.99,z,-.27),.142,0xffcb71);
            glow(...pt(.99,z,-.31),1.27,0xff6327,.59,.22);
          }
        }
        pipe([0,.021,-end],[0,.021,end],.126,0xdc5834,8,136);
        for(let i=-3;i<=3;i++)pipe([0,.024,i*1.15-.042],[0,.024,i*1.15+.042],.14,gold,8,143);
      });
    });
    model(scene,function 灯市(){
      // 深处的小阁楼只留屋脊和窄窗，位置沿两道桥错开，远景不重复近处的整栋楼。
      for(const [x,z,height,angle] of [[43,-92,26,-.77],[20,-116.6,29,-.29],[3,-117,31,.24],
        [-13,-109,24,.46],[53,-63,31,-1.27],[-52,31,34,1.55],[-60,-21,31,1.22]]){
        local(x,0,z,angle,()=>{
          for(let j=-2;j<=2;j++){
            const mid=j*4.38,z=2.62*cos(j*2.816+x),h=height+6.46*sin(x*.56+j*1.35);
            const litColors=[0xfcd296,0xb5bffc,0xff9348,0x68bdea,0xffaf79];
            block(mid,h*.5,z,4.163,h,4.2,j%2?0x392859:0x24457c,12);
            const peak=[mid,h+1.46,2.1+z];
            face([mid-2.161,h,2.1+z],peak,[mid+2.161,h,2.1+z],null,0x772649);
            for(const k of [-1,1]){
              face([mid+2.161*k,h,2.1+z],peak,[mid,h+1.46,z-2.1],[mid+2.161*k,h,z-2.1],0x293d7f);
            }
            jewel(...peak,.122,0xffd26c,253);
            glow(...peak,1.61,0xff9439,.54,.11);
            for(let u=h-1.42;u>3;u-=2.22)for(let k=-1;k<=1;k++){
              const shade=sin(u*2.762+mid*3.59+z*2.03+k);
              if(shade<-.515)continue;
              const tint=litColors[Math.floor((shade+1)*2.46)];
              strip(mid+k*1.15,u,z+2.13,.53,.98,tint,246);
              if(shade>.71)glow(mid+k*1.15,u,z+2.17,1.44,tint,.48,.28);
            }
          }
        });
      }
    });
    const lanternHooks=[[21.03,12.76,-45.98],[20.92,12.68,-44.18],[21.66,12.49,-48.04]];
    model(scene,function 悬街(){
      for(const [x,y,z] of lanternHooks){
        pipe([x,y,z],[24,y,z],.05,copper,4,125);
        pipe([x+.12,y-.04,z],[23.61,y-.77,z],.042,iron,4);
      }
      // 东侧悬铺从原有二层阳台挑出。弧形铜栏先贴近，檐下另一层石桥再从后面掠出。
      local(23.25,9.96,-45.45,-1.74,()=>{
        const rim=(i,y=0,l=0)=>[i*.54,y,2.07+.56*cos(.227*i)+l];
        for(let i=-8;i<8;i++){
          const x=i*.54;
          face([x,0,0],[x+.54,0,0],rim(i+1),rim(i),i%3===0?0xc8855b:0xa9624d,38);
          face(rim(i),rim(i+1),rim(i+1,-.48),rim(i,-.48),0x41315f);
          face(rim(i,-.48),rim(i+1,-.48),[x+.54,-.48,0],[x,-.48,0],0x221938);
          for(const y of [.028,-.394,.96])pipe(rim(i,y),rim(i+1,y),.046,copper,4,142);
          pipe(rim(i,.053),rim(i,.93),.037,iron,4);
          if(i%2===0){
            pipe([x,-2.14,.1],rim(i,-.51),.111,iron,5);
            jewel(...rim(i,-.23,.036),.092,lit);
            glow(...rim(i,-.22,.079),.92,0xff8829,.68,.064);
            face(rim(i,.21),rim(i+1,.63),rim(i+2,.21),null,0x297487);
            pipe(rim(i,.217),rim(i+1,.638),.031,gold,4,120);
            pipe(rim(i+1,.638),rim(i+2,.217),.031,gold,4,120);
          }
        }
        for(const k of [-1,1]){
          const x=k*4.32;
          face([x,0,0],rim(k*8),rim(k*8,-.48),[x,-.48,0],0x713351);
          pipe(rim(k*8,.96),[x,.96,.08],.04,copper,5,131);
          pipe(rim(k*8),rim(k*8,2.67),.081,iron,6);
          jewel(...rim(k*8,2.91),.22,ivory);
          glow(...rim(k*8,2.9),1.71,0xff742a,.79,.24);
          pipe(rim(k*8,2.64),[x,2.77,.04],.077,copper,5);
          for(const i of [3,5,7])pot(...rim(k*i,.015,-.42),.22);
        }
        // 两顶高低错开的半圆篷，暖色下缘映到近处的扶手上。
        for(const k of [-1,1]){
          const canopyPoint=(i,j)=>[k*(.12+i*.49),2.88+.24*k-.72*(1-cos(j*.37)),.03+2.49*sin(j*.37)];
          for(let i=0;i<8;i++){
            const fabric=i%2?(k>0?0xc53041:0x1d8d91):0xffd69a;
            for(let j=0;j<4;j++)face(canopyPoint(i,j),canopyPoint(i+1,j),
              canopyPoint(i+1,j+1),canopyPoint(i,j+1),fabric);
            const [x,y,z]=canopyPoint(i+.5,4);
            face(canopyPoint(i,4),canopyPoint(i+1,4),[x,y-.27,z],null,fabric);
            if(i%3===1){
              jewel(x,y-.22,z,.093,lit);
              glow(x,y-.29,z,1.14,0xff882e,.46,.081);
            }
          }
        }
      });
      const spur=(t,l,h)=>[22.32+t*.92+l*.14,9.95+.09*t+h,-49.1-3.6*sin(t*.12)+l];
      bridge(spur,2,16.9,2.54,'pale');
      const stair=arc(27.32,-5.15,-47.75,.71,53,-.093);
      bridge(stair,3,14.61,3.26,'pale');
      for(let j=0;j<29;j++){
        const a=stair(j*1.52+.42,1.39,.121);
        jewel(...a,.104,0x90eeff);glow(...a,.87,0x3ca8ff,.57,.07);
      }
      // 坡道临谷的一侧设暖色挑灯，细短的冷色地灯勾出内弧。
      for(let j=0;j<14;j++){
        const point=stair(j*3.1,-1.604,.131);
        const top=stair(j*3.1,-1.604,.934);
        pipe(point,top,.058,iron,4);jewel(...top,.142,lit);
        glow(...top,1.359,0xff842b,.74,.15);
        pipe(point,stair((j+1)*3.1,-1.604,.131),.046,copper,4,126);
      }
      house(43.7,-9.62,-59.3,-1.08,6.17,6.48,5,0xa5445c,1);
      house(43.7,-29.03,-59.3,-1.08,6.52,6.74,6,0x4f376d,0,true);
    });
    model(scene,function 玻璃花房(){
      // 在陶瓦与临街店面之间接一间拱顶花房。脊线和分段窗框朝左后方退去。
      house(.42,-14.5,-70.82,.095,4.14,8.52,4,0x396790,1,true);
      local(.42,-1.55,-70.82,.095,()=>{
        const pointAt=(i,z)=>[2.293*cos(i*PI/12),.916+1.578*sin(i*PI/12),z];
        block(0,.381,0,4.61,.829,8.76,0x7d3450);
        block(0,.886,0,4.72,.126,8.92,copper,163);
        for(let i=0;i<12;i++){
          for(let j=-4;j<4;j++){
            const z=j*1.096,Z=(j+1)*1.096;
            const col=(i+3*j)%5===0?0xffba70:i%4===0?0x287992:0x276083;
            face(pointAt(i,z),pointAt(i,Z),pointAt(i+1,Z),pointAt(i+1,z),
              col,col===0xffba70?250:28);
            pipe(pointAt(i,z),pointAt(i+1,z),j%2?.023:.044,copper,4,135);
          }
          pipe(pointAt(i,-4.41),pointAt(i,4.41),.037,iron,4);
          for(const k of [-1,1]){
            const a=pointAt(i,k*4.39),b=pointAt(i+1,k*4.39);
            pipe(a,b,.071,gold,5,125);
            face(a,b,[0,.928,k*4.39],null,i%2?0x197e86:0x1bc5bf,28);
            if(i%2===0)pipe(a,[0,.928,k*4.39],.048,copper,5);
          }
        }
        pipe(pointAt(6,-4.41),pointAt(6,4.41),.094,copper,6,118);
        for(const z of [-3.88,-1.29,1.29,3.88]){
          pipe([0,2.495,z],[0,2.774,z],.05,copper,5,125);
          jewel(0,2.898,z,.157,ivory);glow(0,2.898,z,1.49,0xff832e,.64,.16);
        }
      });
    });
    const bells=[];
    for(const [x,y,z] of lanternHooks){
      const lantern=model(scene,()=>{
        pipe([0,0,0],[0,-.61,0],.024,copper,4,137);
        turned(0,-.95,0,[[-.38,0],[-.27,.18,gold],[-.18,.27,0xff5746],
          [.16,.27,lit],[.29,.21,0xff8353],[.37,.12,copper],[.43,0]],gold,8,.95,240);
        glow(0,-.96,0,1.24,0xff6a24,.74,.285);
        pipe([0,-1.32,0],[0,-1.66,0],.03,0xdc3058,4,160);
      });
      lantern.position.set(x,y,z);bells.push(lantern);
    }
    const petals=model(scene,function 落花(){
      for(let i=0;i<43;i++){
        const z=-68.3-.449*i+.42*sin(i*7.33),x=road(z)-2.22+.83*cos(i*2.74);
        const r=.068+.021*sin(4.23*i),a=2.15*i,y=.049;
        const leaf=(w,h)=>[x+r*(w*cos(a)-h*sin(a)),y+.012*w,z+r*(w*sin(a)+h*cos(a))];
        face(leaf(-1,0),leaf(.2,.62),leaf(.97,0),leaf(-.02,-.52),[0xe44262,0xff939e,0xe68c47][i%3],125);
      }
    });
    const petalsPos=petals.geometry.attributes.position,restPetals=petalsPos.array.slice();
    petalsPos.setUsage(T.DynamicDrawUsage);
    const hero=new T.Group();hero.name='驿使';scene.add(hero);
    const plume=0xffefa8,coat=0x4738a3,shadowBlue=0x221147,scarf=0xe41740;
    const body=model(hero,()=>{
      turned(0,0,0,[[.44,.22],[.47,.344,shadowBlue],[.525,.355,gold],[.557,.356,coat],
        [.617,.337,0xe27551],[.72,.289,coat],[.89,.224,0x46329f],[1.09,.276,coat],[1.18,.187]],coat,18,.87,94);
      for(let j=0;j<12;j++){
        const a=tau*j/12;
        local(0,0,0,a,()=>{
          face([-.06,.574,.304],[0,.497,.318],[.06,.574,.304],[0,.647,.296],gold,165);
        });
      }
      turned(0,0,0,[[1.084,.239],[1.134,.334,0xf7566d],[1.194,.337],[1.23,.31,0xc52750],
        [1.254,.29,lit]],scarf,16,.91,152);
      // 背后的铜制星盘和两片羽纹。
      orb(0,.866,.195,.214,.219,.079,shadowBlue,12);
      orb(0,.866,.256,.174,.178,.057,gold,12,168);
      orb(0,.866,.298,.128,.131,.044,0x17638c,12,140);
      jewel(0,.874,.342,.092,ivory);
      glow(0,.872,.409,.56,0xff9835,.75,.03);
      for(const k of [-1,1])for(let j=0;j<3;j++)
        pipe([k*.126,.895-j*.057,.244],[k*(.29-j*.035),1.025-j*.075,.182],.026,gold,5,182,.009);
    });
    body.name='衣身';
    const cloth=body.geometry.attributes.position,restCloth=cloth.array.slice();
    cloth.setUsage(T.DynamicDrawUsage);
    let lastKnee=0;
    const head=model(body,()=>{
      orb(0,.027,0,.331,.337,.307,0x352776,18,113);
      orb(0,-.013,-.089,.297,.245,.262,0x25163e,16);
      turned(0,0,0,[[.079,.334],[.112,.345],[.159,.322,0x3e63b8],[.25,.25,0x3367ae],
        [.325,.149,0x5d75da],[.359,0,coat]],gold,18,.954,144);
      for(const k of [-1,1]){
        orb(k*.121,-.011,-.329,.039,.079,.019,ivory,8,255);
        orb(k*.303,.003,-.003,.064,.143,.132,copper,9,147);
        jewel(k*.358,.019,.004,.063,lit);
        face([k*.245,.155,.143],[k*.377,.171,.112],[k*.434,.329,.205],null,gold,167);
        face([k*.251,.13,.143],[k*.335,.079,.135],[k*.438,.233,.251],null,lit,225);
      }
      for(let i=0;i<8;i++){
        const a=PI*i/16,b=PI*(i+1)/16;
        pipe([0,.034+.34*sin(a),.323*cos(a)],[0,.034+.34*sin(b),.323*cos(b)],.016,gold,5,186);
      }
      jewel(0,.112,.333,.054,ivory);
      const p=[0,.307,.037],q=[-.18,.548,.325],r=[-.301,.527,.473];
      face(p,[-.139,.37,.295],r,q,plume,203);
      face(p,[-.082,.52,.161],q,null,0xffca6e,218);
      pipe(p,r,.019,gold,5,189,.008);
      for(let i=0;i<4;i++){
        const x=-.067*i,y=.341+.044*i,z=.09+i*.084;
        face([x,y,z],[x-.03,y+.065,z+.104],[x-.14,y+.032,z+.119],null,ivory,224);
      }
    });
    head.name='羽盔';head.position.y=1.38;
    const limbs=[],ribbons=[];
    for(const k of [-1,1]){
      const arm=model(body,()=>{
        orb(0,-.149,0,.102,.219,.108,coat,9,110);
        orb(0,-.007,0,.129,.125,.129,0x544eb6,10,114);
        turned(0,0,0,[[-.289,.085],[-.236,.116,gold],[-.194,.115]],coat,10,1,145);
      });
      arm.position.set(k*.236,1.082,0);
      const hand=model(arm,()=>{
        turned(0,0,0,[[-.281,.073],[-.188,.091,copper],[-.126,.099,gold],[0,.097,0x43328e]],coat,9,1,147);
        orb(0,-.285,0,.093,.106,.091,shadowBlue);
        jewel(k*.045,-.278,.068,.035,ivory);
      });
      hand.position.y=-.259;
      const leg=model(hero,()=>{
        pipe([0,0,0],[0,-.27,0],.106,0x392254,9,65,.082);
        orb(0,-.273,0,.096,.092,.093,0x4a2d68);
      });
      leg.position.set(k*.128,.62,0);
      const boot=model(leg,()=>{
        turned(0,0,0,[[-.313,.069],[-.242,.081],[-.099,.107,0x71304c],
          [-.05,.116,copper],[-.023,.113,gold],[0,.093,0x432344]],0x4f203e,9,1,131);
        orb(0,-.286,-.054,.103,.071,.156,0x321732);
        orb(0,-.3,-.129,.098,.048,.095,copper,8,120);
      });
      boot.position.y=-.264;
      const hem=[];
      const wing=model(body,()=>{
        // 蝶鸢以两张拱起的翼膜承风。外缘分瓣，外侧嵌蓝绿的眼纹。
        const bay=u=>abs(sin(PI*u*5));
        const panel=(u,v)=>{
          const length=3.42*u,d=sin(PI*u),lobe=bay(u);
          const edge=2.31+1.06*sin(u*PI*.727)+u*.21-.38*smooth(.73,1,u);
          const depth=(.39+1.61*sin(u*PI*.83))*sqrt(max(0,1-u*u));
          return [k*length,edge+sin(PI*v)*depth*(.053+.114*lobe)-v*depth*(.62+.145*lobe+.174*smooth(.19,.62,u)),
            -.43-1.08*d+.63*u+v*depth*(1.63+.083*lobe)];
        };
        const N=40;
        for(let i=0;i<N;i++){
          const a=i/N,b=(i+1)/N;
          const rows=[0,.041,.086,.36,.61,.695,.732,.838,.908,.944,1];
          const colors=[0xffd079,0xcf5624,0xff9a27,0xffc164,0xf26a20,
            0xfcb668,0x006879,0x162561,0xe78222,0xffd77e];
          const va=81+Math.round(8*bay(a)),vb=81+Math.round(8*bay(b));
          for(let j=1;j<rows.length;j++){
            const l=rows[j-1],r=rows[j];
            if(j===rows.length-1){
              if(i%2===0)hem.push(batch.xyz.length/3+1);
              if(i===N-1)hem.push(batch.xyz.length/3+2);
            }
            const silk=j>=2&&j<=5;
            face(panel(a,l),panel(a,r),panel(b,r),panel(b,l),colors[j-1],silk?va:j===7||j===8?150:247);
            if(silk){
              // 用每个四边形两侧的高度插值，同一片布面上不再靠断开的色带模拟明暗。
              const n=batch.col.length;
              batch.col[n-1]=batch.col[n-5]=vb;
            }
          }
          if(i%8===0){
            for(let j=0;j<8;j++){
              const u=j/8,v=(j+1)/8;
              pipe(panel(a,u),panel(a,v),.021,gold,5,183);
            }
          }
          if(i%8===4){
            const pt=panel(a,.97);
            jewel(...pt,.058,lit);glow(...pt,.42,0xffa335,.59);
            for(const k of [-1,1]){
              let v=panel(a,.112);
              for(let j=1;j<=7;j++){
                const w=panel(a+k*sin(PI*j/7)*.043,.112+.069*j);
                v[1]+=.012;w[1]+=.012;
                pipe(v,w,.009,0xffdb91,4,249);v=w;
              }
            }
          }
        }
        // 金色骨架支在手腕上，翼尖挂着两盏小灯。
        const [X,Y,Z]=panel(.96,.41);
        const rib=u=>[X*u,mix(1.91,Y,u),mix(.013,Z,u)];
        for(let i=0;i<8;i++)pipe(rib(i/8),rib((i+1)/8),.031,gold,6,181);
        const grip=[k*.493,1.25,.065];
        pipe([k*.38,1.25,.065],[k*.603,1.25,.065],.032,copper,6,174);
        pipe(grip,panel(.32,.54),.019,ivory,5,230);
        pipe(grip,panel(.64,.36),.022,gold,5,194);
        for(let i=0;i<32;i++){
          const a=i*tau/32,b=(i+1)*tau/32;
          const at=(t,f)=>{
            const [x,y,z]=panel(.68+.117*f*cos(t),.452+.218*f*sin(t));
            return [x,y+.062,z+.054];
          };
          for(const [r,R,col] of [[1,.84,0xeb9241],[.84,.64,ivory],[.64,.35,0x16738c],[.35,0,0xb9ffff]])
            face(at(a,r),at(b,r),at(b,R),at(a,R),col,225);
        }
        jewel(...panel(1,0),.108,ivory);
        glow(...panel(1,0),.69,0xffb232,.88);
      });
      const tail=model(body,()=>{
        face([0,2.1,.07],[k*.47,2.27,.084],[k*1.41,1.6,.631],[k*1.03,1.287,.926],0x25a3b1,171);
        face([k*.03,2.107,.11],[k*.93,1.504,.93],[k*1.35,1.31,1.29],null,0xffbb4a,231);
        pipe([k*.03,2.107,.11],[k*1.35,1.31,1.29],.018,ivory,5,240);
        jewel(k*1.35,1.31,1.29,.069,ivory);
      });
      wing.name='蝶翼';
      // 翼面、铜肋和边灯共用弯曲权重。保留平展形态，每帧从原形计算，无累积变形。
      const panels=[wing,...wing.children].map(mesh=>{
        const attr=mesh.geometry.attributes.position;
        attr.setUsage(T.DynamicDrawUsage);
        const rest=attr.array.slice(),weight=new Float32Array(attr.count);
        for(let i=0;i<attr.count;i++)weight[i]=smooth(.61,3.2,abs(rest[i*3]));
        return {attr,rest,weight};
      });
      const lamps=wing.children[0].geometry.attributes.pigment;
      lamps.setUsage(T.DynamicDrawUsage);
      limbs.push({k,arm,hand,leg,boot,wing,tail,panels,hem,lamps,baseLight:lamps.array.slice()});
      const segments=[];
      let parent=body;
      for(let i=0;i<7;i++){
        const r=.096-i*.006,d=k===1?.121:.173;
        const segment=model(parent,()=>{
          face([-r,0,-.015],[r,0,-.015],[r,.027,d],[-r,.027,d],i===5?gold:scarf,157);
          face([-r,0,-.015],[-r+.019,0,-.015],[-r+.019,.027,d],[-r,.027,d],0xffb048,227);
        });
        if(i===0)segment.position.set(k*.097-.104,1.161,.191);
        else segment.position.set(0,.027,d);
        parent=segment;segments.push(segment);
      }
      ribbons.push({k,segments});
    }
    const contact=new T.Mesh(new T.PlaneGeometry(1.34,.94),new T.ShaderMaterial({
      depthWrite:false,transparent:true,
      vertexShader:`varying vec2 coord;void main(){coord=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 coord;void main(){gl_FragColor=vec4(.103,.023,.18,.61*exp(-dot(coord,coord)*11.));}`
    }));
    contact.rotation.x=-PI/2;scene.add(contact);

    function pose(){
      const t=reduced?0:s.time,a=s.air;
      const flying=s.phase==='air'||s.phase==='miss',aboard=s.phase==='car';
      const run=clamp(abs(s.v)*.205,0,1),stride=sin(s.step),lift=smooth(0,1,s.wing);
      const stepOut=flying?1-smooth(.16,.42,a):0;
      const push=flying?smooth(0,.117,a)*smooth(.239,.127,a):0;
      const kick=flying?smooth(.085,.254,a)*smooth(.579,.281,a):0;
      const landed=s.phase==='land';
      const land=landed?smooth(0,.174,s.land)*(1-smooth(.247,.622,s.land)):0;
      const wind=flying?smooth(.21,.57,a):0;
      const brace=wind*smooth(-48,-53,s.z)*smooth(4.24,.2,s.y);
      const bounce=flying?lift*(-.38*s.flex+.017*s.flexRate):landed&&!reduced?.067*smooth(.38,.57,s.land)*smooth(.84,.57,s.land):0;
      const gait=landed?run*smooth(.29,.55,s.land):run;
      const sway=aboard?.03*sin(s.ride*3.1):0;
      // 进弯先转头再压肩，飞行时靴子和围巾晚于持鸢的手臂回正。
      const bend=s.phase==='walk'?run*Math.sign(s.v):0;
      const glance=bend*smooth(6.6,8.2,s.walk)*(1-smooth(8.7,11.67,s.walk));
      const lean=bend*smooth(7.84,9.52,s.walk)*(1-smooth(10.21,12.61,s.walk));
      const leanBack=reduced?s.bank:s.trailing;
      const deck=aboard?1:flying?smooth(.39,.21,a):s.phase==='walk'?smooth(board-2.5,board,s.walk):0;
      hero.position.set(s.x,s.y+.048+.047*deck,s.z);hero.rotation.y=-s.yaw;
      body.position.y=abs(stride)*gait*.058+.017*sin(t*3)-.289*land+bounce-.117*push+.046*kick;
      body.position.z=.19*land;
      // 膝部抬起时收短衣摆，站直或重飞还原。靴尖与小腿在背面也可见。
      if(lastKnee!==land){
        lastKnee=land;
        for(let i=1;i<restCloth.length;i+=3)if(restCloth[i]<.71){
          cloth.array[i]=restCloth[i]+.127*land*smooth(.71,.463,restCloth[i]);
        }
        cloth.needsUpdate=true;
      }
      body.position.x=-.19*s.bank-.045*lean+s.swing;
      body.rotation.set(-run*.114-wind*.16-land*.449+.055*brace-.17*push-.11*kick,0,-s.bank*.8-.157*lean+sway+cos(s.step)*.047*gait+.58*s.swing);
      head.rotation.set(.041*sin(t*2.9)+wind*.125-.139*land,-.395*glance-.09*run*cos(s.step)-.1*sin(t*1.6),.055*cos(t*2.1)+.14*s.bank);
      // 边灯只在撑开与归拢时掠亮。折入背后前先熄灭，避免多盏灯叠在头盔上。
      const power=smooth(.2,.49,lift)*(.24+(reduced?0:.66*exp(-((lift-.68)**2)/.024)));
      for(const {k,arm,hand,leg,boot,wing,tail,panels,lamps,baseLight} of limbs){
        const beat=k*stride*(gait+.53*stepOut)+k*.13*kick;
        const trail=(wind-brace)+(landed?1-smooth(0,.17,s.land):0)*.13;
        // 接近砖面先放下双脚。小腿向后折，鞋尖维持贴地，双臂随后收拢。
        leg.position.x=k*(.128+.064*land)+s.bank*.205+.032*lean+.89*s.swing;
        leg.rotation.z=-.66*leanBack+k*(.084*wind+.291*land)+.96*s.swing;
        leg.rotation.x=beat*(.76+.23*stepOut)-.47*trail+.171*k*trail*sin(a*4.32)+1.146*land+.127*k*(brace+land)+.55*push+(.759*k+.076)*kick;
        boot.rotation.x=-.19-.669*max(0,beat)-.411*trail-1.984*land-.91*push-.544*kick;
        leg.position.y=.62+bounce-.077*push+.024*kick;
        if(landed||push>0){
          // 蹬离车板时脚跟支撑，触地屈膝时则把重量过渡到鞋尖。
          const hip=leg.rotation.x,foot=hip+boot.rotation.x;
          if(landed){
            const ground=.264*cos(hip)+.3*cos(foot)-.129*sin(foot)+.058;
            leg.position.y=mix(.62,ground,smooth(0,.18,land));
          }else{
            const u=cos(foot),v=sin(foot);
            const heel=.286*u-.054*v+Math.hypot(.071*u,.156*v);
            const toe=.3*u-.129*v+Math.hypot(.048*u,.095*v);
            leg.position.y=max(leg.position.y,.264*cos(hip)+max(heel,toe)-.015);
          }
        }
        arm.rotation.x=-beat*.91+.039*cos(t*3.71+k)+.137*lift+.816*land;
        arm.rotation.z=k*(.201+.45*wind+1.75*lift+.49*land);
        hand.rotation.x=.25+.32*run;
        hand.rotation.z=k*.45*lift;
        wing.visible=tail.visible=lift>.002;
        if(wing.visible){
          for(let i=3;i<baseLight.length;i+=4)lamps.array[i]=baseLight[i]*power;
          lamps.needsUpdate=true;
          // 刚离开敞口，先撑起中脊，再张开外页，立即左打也避开车顶。
          const fold=.67*(1-lift)+.11*sin(lift*PI);
          const foldDown=landed?smooth(.27,0,lift):0,h=.74+.26*lift-.58*foldDown;
          wing.scale.set(.126+.874*lift*smooth(.39,.806,a),h,.23+.77*lift);
          wing.position.x=k*2.08*h*sin(fold);
          wing.position.y=.35-.058*lift+2.08*h*(1-cos(fold))-.56*bounce+.76*foldDown;
          wing.rotation.z=k*(fold+.018*sin(4.4*t))+.17*(s.bank-leanBack)-.58*s.swing;
          wing.rotation.x=.037+.031*sin(2.94*t)+.024*s.flexRate;
          if(!reduced){
            const bend=clamp(s.flex+k*(.186*(s.bank-leanBack)+s.tip),-.276,.287);
            const c=cos(bend)-1,q=sin(bend),twist=.36*s.flex-.061*s.flexRate-.23*k*s.tip;
            for(const {attr,rest,weight} of panels){
              const p=attr.array;
              for(let i=0,j=0;i<attr.count;i++,j+=3){
                const w=weight[i],u=k*rest[j]-.8,v=rest[j+1]-3.086;
                p[j]=rest[j]+k*w*(c*u-q*v);
                p[j+1]=rest[j+1]+w*(q*u+c*v+twist*(rest[j+2]-.1));
                p[j+2]=rest[j+2]-w*twist*v;
              }
              attr.needsUpdate=true;
            }
          }
          tail.position.y=.292*lift;tail.scale.set(lift,1,lift);
          tail.rotation.x=.072*sin(5.1*t)-.071*s.flexRate;
          tail.rotation.z=.31*(s.bank-leanBack)+.68*s.tip;
        }
      }
      const drift=landed?1-smooth(.17,.72,s.land):wind;
      const sweep=mix(-.176-.614*run-.38*lean,-.375-1.43*leanBack-.86*s.tip,drift)-.31*land;
      for(const {k,segments} of ribbons){
        let angle=0;
        for(let i=0;i<segments.length;i++){
          // 着地时布尾因惯性扬起。颈侧先落下，重力带着远端再多摆一拍。
          const age=s.land-.043*i;
          const stream=landed?1-smooth(.118,.499,age):wind;
          const drive=max(run,stream);
          const rest=1.664-.86*exp(-i*.86)+.044*sin(t*2.41-i*.72);
          const lag=landed&&!reduced?.29*sin(9.7*age)*smooth(0,.145,age)*smooth(.824,.32,age):0;
          const pitch=mix(rest,.424+.21*sin(t*6.4-i*.83+k)+.062*i,drive)-lag*(1-run);
          segments[i].rotation.set(pitch-angle,i?.041*cos(i*.81-t*4.38):sweep+k*.17,.023);
          angle=pitch;
        }
      }
      coach.position.set(carX(s.q),carY(s.q),-1.85-s.q);
      gate.position.y=-.705*(1-smooth(0,.51,s.ride));
      coach.rotation.z=sway;
      const passing=s.phase==='land'?s.air+s.land:s.phase==='miss'?s.air:s.phase==='air'?s.air:0;
      // 短线车从东侧悬街发车，沿判定用的横索往返，避开西侧拱脚。
      const x=tramX(passing);
      under.position.set(x,wireY(x)-4.595,wireZ(x));
      const lampZ=-68.4+13.9*cos(.948*(passing-6.071));
      redCar.position.set(lampX(lampZ),lampY-4.177,lampZ);
      redCar.rotation.z=reduced?0:.044*sin(passing*2.51);
      for(const {car,x,y,z,X,Z,offset,speed} of shuttles){
        const u=.5-.5*cos(PI*(s.time*speed+offset));
        car.position.set(mix(x,X,u),y-4.595,mix(z,Z,u));
        car.rotation.z=.034*sin(t*1.8+offset*11);
      }
      const mark=s.phase==='land'?1-smooth(.086,.68,s.land):1;
      rosette.visible=mark>0;rosette.material.uniforms.opacity.value=mark;
      rosette.children[0].visible=mark>.92;
      pulse.visible=!reduced&&s.phase==='land'&&s.land<.61;
      if(pulse.visible){
        const u=s.land/.61;
        pulse.position.set(s.landing.x,.071,s.landing.z);
        pulse.scale.setScalar(.54+2.58*(1-(1-u)*(1-u)));
        pulse.material.uniforms.age.value=u;
      }
      const foot=flying?0:s.y;
      contact.visible=!flying||s.y<5&&s.y>0&&s.z< -53&&abs(s.x-road(s.z))<3.92;
      contact.position.set(s.x,foot+(aboard?.119:.076),s.z);
      contact.scale.setScalar(flying?1+s.y*.085:1+.16*land);
      if(!reduced&&s.z< -36){
        // 低空飞过时的尾风稍稍卷起花瓣。停稳后只剩几瓣随巷风跳动。
        for(let i=0;i<restPetals.length;i+=12){
          const z=restPetals[i+2],wind=smooth(7,0,abs(z-s.z))*max(lift,run);
          const flutter=max(0,sin(t*1.96+i*.031))**7;
          const up=wind*.51+.21*flutter,a=3.37*t+.12*i;
          for(let j=i;j<i+12;j+=3){
            petalsPos.array[j]=restPetals[j]+up*(1.12+.7*cos(a));
            petalsPos.array[j+1]=restPetals[j+1]+up*(.96+.34*cos(a+(j-i)*.37));
            petalsPos.array[j+2]=restPetals[j+2]+up*(.82*sin(a)-1);
          }
        }
        petalsPos.needsUpdate=true;
      }
      for(const bell of bells){
        const wake=1-smooth(0,8,abs(s.z-bell.position.z));
        bell.rotation.x=reduced?0:(.18+.31*wake)*sin(t*3.53+bell.position.z*.44);
        bell.rotation.z=reduced?0:.144*cos(t*2.7+bell.position.z*.52);
      }
      sparks.position.set(.56*sin(t*.4),.42*sin(t*.62),.56*cos(t*.45));
    }
    function lens(){
      let reach=cam.arm*(small?1.147:1),angle=cam.yaw;
      if(s.phase==='air'||s.phase==='miss'||s.phase==='land'){
        const close=smooth(.24,.91,s.air)*(1-smooth(.29,.61,s.land));
        reach*=1-(small?.025:.097+.053*smooth(-34,-43,s.z)*(1-smooth(-46,-55,s.z)))*close;
      }
      camera.fov=small?75:51;
      // 窄屏的前向视野较短，抬镜经过花房时给翼下的预报线多留一指。
      let pitch=cam.pitch+(small?.018-.047*smooth(-48,-53,s.z)*smooth(-61,-57,s.z):0);
      if(small){
        // 竖幅在展翼前让出转向时朝镜头靠近的外翼。
        reach+=s.phase==='air'||s.phase==='miss'?smooth(.16,.59,s.air)*(1.36+.99*abs(s.bank)+1.02*(1-smooth(.62,1.18,s.air))):
          s.phase==='land'?(1.36+.99*abs(s.bank))*(1-smooth(0,.41,s.land)):0;
      }
      // 从飞行方向回推镜头臂和横索的交点，俯冲时让机位从索上方越过。
      if(s.phase==='air'||s.phase==='miss'){
        const depth=wireZ(cam.x)-cam.z,slope=cos(angle)-.58*sin(angle);
        // 收翼俯冲时按最近遮挡物的实际高度抬臂，依次跨过横索、车顶和站台棚。
        const wire=depth/slope,roof=(depth-2.34)/slope,edge=(depth-6.41)/slope;
        function over(t,height,amount){
          if(t<=0||t>=reach+3||height<=cam.y)return;
          const safe=min(1.24,atan2(height-cam.y,max(t,.84)));
          pitch+=max(0,safe-pitch)*smooth(0,.64,t)*smooth(reach+3,reach*.94,t)*amount;
        }
        const falling=1-smooth(.28,.99,s.wing);
        over(wire+.29*falling,wireY(cam.x-wire*sin(angle))+.75+1.02*falling,1);
        const car=tramX(s.air),x=cam.x-edge*sin(angle);
        over(roof,wireY(car)-.041,smooth(4.79,2.77,abs(cam.x-roof*sin(angle)-car)));
        // 从月台末端急坠时，提前让镜头抬过最后一段栏杆。
        over(edge+.59*falling*smooth(1.05,0,edge),7.64+1.82*smooth(.4,-2.9,x),smooth(8.7,5.86,x));
      }
      // 街侧反打时，后臂先缩到阳台之前，收回视角后沿原轨迹伸展。
      if(s.phase==='land'){
        const slope=road(cam.z-.5)-road(cam.z+.5),normal=atan2(slope,1);
        const gap=max(.15,cam.x-road(cam.z)+2.35-.78*smooth(-84,-100,cam.z))/sqrt(1+slope*slope);
        angle=min(angle,normal+Math.asin(min(.995,gap/4.15)));
        reach=min(reach,gap/max(.001,sin(angle-normal)*cos(pitch)));
        // 站在桥东回望时，镜头停在灯车索道内侧。往回走时也避开蓝车横索。
        const east=-sin(angle)-lampSlope*cos(angle);
        if(east>0)reach=min(reach,(lampX(cam.z)-cam.x-3.63)/(east*cos(pitch)));
        const depth=wireZ(cam.x)-cam.z;
        const slopeToWire=cos(angle)-.58*sin(angle);
        if(slopeToWire>0)reach=min(reach,max(2.5,(depth-2.94)/(slopeToWire*cos(pitch))));
      }
      const horizontal=reach*cos(pitch);
      camera.position.set(cam.x-sin(angle)*horizontal,cam.y+reach*sin(pitch),cam.z+cos(angle)*horizontal);
      camera.rotation.set(-pitch,-angle,cam.roll,'YXZ');
      const anchor=cam.anchor+(small?-.054:.048*smooth(.074,.36,abs(s.bank))*smooth(0,.35,s.wing));
      camera.setViewOffset(w,h,w*cam.lead,-h*(anchor-.5),w,h);
      camera.updateMatrixWorld();
      sky.material.uniforms.unproject.value.extractRotation(camera.matrixWorld).multiply(camera.projectionMatrixInverse);
    }
    const cursor=new T.Vector3();
    return {
      render(renderer,aim){
        pose();lens();renderer.render(scene,camera);
        if(aim?.distance){
          cursor.copy(rosette.position).project(camera);
          aim.tx=(1+cursor.x)*w/2;aim.ty=(1-cursor.y)*h/2;
        }else if(aim&&aim.dx!=null){
          // 点和环始终成对移动。离舱时目标还在画外，把两者一起平移至屏边，保留横向间距和方向。
          cursor.set(aim.x,.08,aim.z).project(camera);
          const px=(1+cursor.x)*w/2,pad=small?22:27;
          aim.py=(1-cursor.y)*h/2;
          cursor.set(aim.x+aim.dx,.08,aim.z).project(camera);
          const tx=(1+cursor.x)*w/2,dx=clamp(tx-px,2*pad-w,w-2*pad);
          aim.tx=clamp(tx,pad+max(0,dx),w-pad+min(0,dx));
          aim.px=aim.tx-dx;aim.ty=(1-cursor.y)*h/2;
          const left=min(aim.px,aim.tx),right=max(aim.px,aim.tx);
          // 让开靴子、下垂的翼缘和车顶滑轮，不让指引穿过人物或在倾翼时消失。
          cursor.copy(hero.position).project(camera);
          const x=(1+cursor.x)*w/2,y=(1-cursor.y)*h/2,d=max(left-x,x-right);
          aim.floor=y+(small?23:32)-max(0,d-(small?28:48))*2;
          for(const {wing,hem} of limbs)if(wing.visible){
            for(const i of hem){
              cursor.fromBufferAttribute(wing.geometry.attributes.position,i).applyMatrix4(wing.matrixWorld).project(camera);
              const X=(1+cursor.x)*w/2,Y=(1-cursor.y)*h/2;
              aim.floor=max(aim.floor,Y+pad+8-max(0,left-X-pad,X-right-pad)*1.5);
            }
          }
          cursor.set(under.position.x,under.position.y+4.43,under.position.z).project(camera);
          const X=(1+cursor.x)*w/2,Y=(1-cursor.y)*h/2;
          const near=smooth(2*pad,pad,max(left-X,X-right))*smooth(56,24,abs(Y-max(aim.py,aim.ty)));
          aim.raise=near*clamp(max(aim.py,aim.ty)-Y+(small?35:49),0,29);
        }
      },
      dispose(){
        scene.traverse(m=>m.geometry?.dispose());
        pulse.material.dispose();rosette.material.dispose();canvasGrain.dispose();paint.dispose();luminous.dispose();sky.material.dispose();contact.material.dispose();
      }
    };
  }

  function hud(c,aim){
    const R=controls(),air=s.phase==='air',land=s.phase==='land',fail=s.phase==='miss',car=s.phase==='car';
    const wait=car&&s.ride<ready,ink='#15112dca',milk='#fff2d6',gold='#ffcf79',cyan='#adfcfe';
    const title=(text,x,y,size,color=milk,align='center')=>label(c,text,x,y,size,color,620,align);
    c.save();c.lineJoin=c.lineCap='round';
    c.shadowColor='#210d36aa';c.shadowBlur=6;
    if(s.paused||fail){
      c.fillStyle=s.paused?'#110e265c':'#210d3854';c.fillRect(0,0,w,h);
      if(aim?.distance){
        // 眼前的弯桥是下一层，真正的目的地投在远处花廊的金盘上。
        const {tx,ty,distance}=aim,r=small?10:13,b=small?77:94;
        const x=clamp(tx,b+6,w-b-6),y=max(24,ty-46);
        path(c,[tx,ty-r,x,y+14],gold,1.8);
        oval(c,tx,ty,r,r,'#31203b99','#220f32',5);
        oval(c,tx,ty,r,r,null,'#ffe792',2.6);
        box(c,x-b,y-17,2*b,34,17,ink,'#ffecb392');
        title('距花廊金环约 '+distance+' 米',x,y,small?15:18,gold);
        const line=h*(small?.68:.765);
        title('收翼太早，没飞到花廊',w/2,line,small?23:31);
        title('下次跃出后，一直按住展翼到落地',w/2,line+37,small?16:21,cyan);
      }else{
        const y=h*.35;
        title(fail?'没落到花廊':'已暂停',w/2,y,small?26:34);
        title(fail?s.reason+'，再试一次':air?'按住展翼，继续滑翔':'点一下继续',w/2,y+41,small?16:21,gold);
      }
    }
    c.shadowBlur=0;
    for(const [name,[x,y,r]] of Object.entries(R)){
      if(name==='retry'&&(s.phase==='walk'||fail))continue;
      if(name==='look'){
        if(!small||!canPin())continue;
        oval(c,x,y,r,r,ink,hot===name?gold:cyan,1.6);
        if(s.pinned){
          c.strokeStyle=cyan;c.lineWidth=2;
          c.beginPath();c.arc(x,y-8,7,-PI*.83,PI*.77);c.stroke();
          path(c,[x-6,y-16,x-6,y-10,x,y-10],cyan,2.1);
        }else{
          for(const k of [-1,1])path(c,[x+3.5*k,y-14,x+3.5*k,y-4],cyan,3.7);
        }
        title(s.pinned?'回正':'停住',x,y+11,13,cyan);
      }else if(name==='left'||name==='right'){
        if(!land&&!air)continue;
        // 方向键只回显真实按键。主键滑动只在指边回应，回中时让开提示。
        const sign=name==='left'?-1:1;
        const enabled=land||aim?.dx==null||!aim.preparing&&!aim.aligned&&sign*aim.dx>0;
        const active=enabled&&pressing(name);
        c.save();
        if(air&&!active)c.globalAlpha=aim?.aligned?.56:.7;
        oval(c,x,y,r,r,active?'#ffe39eda':ink,active||hot===name&&enabled?gold:'#ffefca9b',1.45);
        path(c,[x-sign*5,y-11,x+sign*7,y,x-sign*5,y+11],active?'#3e2d4d':milk,3.8);
        c.restore();
      }else if(name==='retry'){
        oval(c,x,y,r,r,ink,hot===name?gold:'#ffefcabc',1.32);
        c.strokeStyle=milk;c.lineWidth=2.2;
        c.beginPath();c.arc(x,y,9.3,-PI*.81,PI*.79);c.stroke();
        path(c,[x-7.9,y-11,x-7.9,y-4,x-.9,y-4],milk,2.1);
      }else{
        const active=pressing('action')||pressing('forward'),base=active?'#005566da':ink;
        oval(c,x,y,r,r,base,wait?'#ffebc599':active?cyan:gold,2.1);
        oval(c,x,y,r-5,r-5,null,hot===name?milk:'#ffefca79',1);
        if(wait){
          c.beginPath();c.arc(x,y,r-2,-PI/2,-PI/2+tau*s.ride/ready);
          c.strokeStyle=cyan;c.lineWidth=4;c.stroke();
        }
        let text=fail?'回缆车':wait?'缆车行进':car?(pressing('action')?'松开再按':'按住跃出'):air?'按住展翼':s.paused?'继续':'按住前进';
        if(air&&pressing('action')){
          // 滑杆短竖线只代表指位。青菱形只在预计落点出现。
          let pivot=x;
          for(const p of fingers.values())if(p.name==='action')pivot=clamp(p.startX,r+16,w-r-16);
          const turn=steering(),centered=abs(turn)<=.1,bar=y-r-28;
          const delta=centered?0:turn*r,back=aim.back;
          aim.pivot=pivot;aim.bar=bar;
          text=aim.aligned&&centered?'保持展翼':'按住展翼';
          const direct=aim.dx!=null&&!aim.aligned&&!aim.preparing&&!aim.moving;
          const header=direct?24:0;
          box(c,pivot-r-13,bar-16-header,2*r+26,32+header,14,'#140f2be6',aim.aligned?cyan:'#ffecb396',1.4);
          path(c,[pivot-r,bar,pivot+r,bar],'#ffefca80',2);
          for(const side of [-1,1])path(c,[pivot-4,bar+side*9,pivot+4,bar+side*9],milk,1.7);
          if(direct)title(aim.cue.slice(1)+'，青点入环',pivot,bar-24,small?15:17,gold);
          if(back){
            // 小幅侧压时将箭头下移，留足指向中位的宽度。
            const gap=abs(delta),end=pivot-back*clamp(gap-19,-7,6);
            const shaft=bar+7*smooth(21,14,gap),width=clamp(gap-9,6,9);
            path(c,[pivot-back*max(gap,17),shaft,end,shaft],cyan,3);
            path(c,[end-width*back,shaft-6,end,shaft,end-width*back,shaft+6],cyan,3.3);
          }else if(!aim.aligned&&aim.dx!=null&&centered){
            const sign=Math.sign(aim.dx),tip=pivot+sign*(r-5);
            path(c,[tip-sign*7,bar-6,tip,bar,tip-sign*7,bar+6],gold,2.6);
          }
          box(c,pivot+delta-3,bar-8,6,16,2,centered?milk:gold,'#2d1f3a',1);
        }
        title(text,x,y+12,small?15:17,active?cyan:milk);
        const mid=y-12;
        if(!air&&!car&&!fail){
          for(let j=0;j<2;j++)path(c,[x-10,mid+j*7,x,mid-6+j*7,x+10,mid+j*7],gold,2.5);
        }else for(const i of [-1,1]){
          path(c,[x,mid+4,x+i*11,mid-6,x+i*22,mid-8,x+i*16,mid,x+i*8,mid+3],gold,1.56,'#ecad49af');
        }
      }
    }
    if(!fail&&!s.paused){
      const size=small?15:19;
      if(air){
        const {px,py,tx,ty,guide,aligned,dx,cue,steady,preparing,moving}=aim;
        const altitude='高 '+max(0,Math.ceil(s.y))+' 米',y0=small?41:49;
        const status=dx==null?(pressing('action')?guide:'按住可再展翼')+' · '+altitude:altitude;
        const wide=dx==null?size*(guide.length+7)*.5+10:size*2.7;
        box(c,16,y0-18,wide*2,36,18,ink,'#ffecb380',1);
        title(status,16+wide,y0+1,size,dx==null?gold:milk);
        if(dx!=null){
          const note=aligned||preparing?cue:moving?'还差 '+abs(dx).toFixed(1)+' 米':'预计落点';
          const r=small?9:11,ring=r+4.5;
          const half=note.length*size*.5+(moving?1:10)+(aim.back?11:0);
          // 大幅偏航快要触地时，若上移长线会横穿靴子，就把伸向操作区的那一端收进来。
          const inset=small?0:smooth(aim.bar-107,aim.bar-63,aim.floor??0);
          const lo=inset*(R.right[0]+R.right[2]+ring+77);
          const hi=w-inset*(w-aim.pivot+R.action[2]+ring+96);
          const x=clamp(px??w*.5,lo,hi),X=clamp(tx??x,lo,hi),left=min(x,X);
          // 整组随预报点走。靠近按键时一起上移，越索准备回中时把字放到点旁，留出下方的滑轮。
          const side=(preparing||aligned)&&left>half*2+ring+17&&max(x,X)<w*.5-18;
          const cx=side?left-ring-8-half:clamp((x+X)/2,half+8,w-half-8);
          const edge=min(aim.pivot-R.action[2]-14-max(cx+half,x+ring,X+ring),
            min(cx-half,x-ring,X-ring)-R.right[0]-R.right[2]);
          const cap=mix(aim.bar-(moving||preparing||aligned?82:108),h-82,smooth(0,84,edge));
          const end=max(py??0,ty??0),start=min(py??0,ty??0);
          const offset=min(cap-end,max((aim.floor??h*.64)-start,-(aim.raise??0)));
          const y=(py??0)+offset,Y=(ty??0)+offset;
          const len=Math.hypot(X-x,Y-y);
          c.save();
          if(steady)c.globalAlpha=smooth(1.63,2.85,s.y);
          if(len>r+ring+9){
            const ux=(X-x)/len,uy=(Y-y)/len;
            const tx=X-ux*(ring+4),ty=Y-uy*(ring+4),d=min(r,(len-ring-r)*.47);
            const stem=[x-uy*1.9,y+ux*1.9,tx,ty,x+uy*1.9,y-ux*1.9];
            const arrow=[tx-d*ux+.72*d*uy,ty-d*uy-.72*d*ux,tx,ty,tx-d*ux-.72*d*uy,ty-d*uy+.72*d*ux];
            path(c,stem,'#180d2a',4.4,'#180d2a');path(c,arrow,'#180d2a',6.5);
            path(c,stem,cyan,1.3,cyan);path(c,arrow,milk,2.7);
          }
          oval(c,X,Y,ring,ring,'#201334de','#190d2b',6);
          oval(c,X,Y,ring,ring,null,'#ffda56',3.3);
          path(c,[x,y-r,x+r,y,x,y+r,x-r,y,x,y-r],'#082140',3,'#4cffff');
          oval(c,x,y,2.5,2.5,'white');
          if(!steady){
            const cy=side?(y+Y)/2:max(y,Y)+ring+21;
            box(c,cx-half,cy-16,half*2,32,13,'#16102df2',aligned?cyan:'#b2f6ffaf',1.2);
            if(aim.back){
              const d=aim.back,u=cx+d*(half-9);
              path(c,[u-d*15,cy,u,cy],cyan,2.6);
              path(c,[u-d*6,cy-5,u,cy,u-d*6,cy+5],cyan,2.6);
            }
            title(note,cx-(aim.back?aim.back*11:0),cy+1,size,aligned?cyan:preparing?gold:milk);
          }
          c.restore();
        }
      }else if(land&&s.land>.24){
        const text=returning()?'视角回正中':s.pinned?'点按回正视角':canPin()?'点按停住视角':s.land<2.8?'已落到花廊':'拖动画面环视';
        const y=small?41:49;
        box(c,w/2-92,y-21,184,42,21,ink,canPin()?cyan:'#ffecb393',1);
        title(text,w/2,y+1,size,canPin()?cyan:gold);
      }else if(car&&!wait){
        const x=small?146:w/2,y=small?h-75:h-49;
        box(c,x-79,y-18,158,36,18,ink,'#ffecb388',1);
        title(pressing('action')?'松开再按住跃出':'跃出后继续按住',x,y,size);
      }
    }
    c.restore();
  }
  function draw(c){
    stage??=makeStage3D();
    world??=build();
    const renderer=stage.renderer(c,w,h);
    let aim=null;
    if(s.phase==='air'&&!s.paused)aim=forecast();
    if(s.phase==='miss'&&s.y<0&&s.z>=-53){
      aim={distance:Math.round(Math.hypot(s.x-road(touchdown),s.z-touchdown))};
    }
    world.render(renderer,aim);
    c.drawImage(renderer.domElement,0,0,w,h);
    hud(c,aim);
  }
  function describe(){
    const aim=s.phase==='air'?forecast():null;
    const note=s.phase==='walk'?'金铃站，距缆车 '+Math.ceil(board-s.walk)+' 米':
      s.phase==='car'?(s.ride<ready?'缆车行进，离台 '+Math.floor(s.q)+' 米':pressing('action')?'拱前就绪，松开再按住跃出':'拱前就绪，按住跃出'):
      s.phase==='air'?(s.air<.386?'离舱':s.wing>.91?'展翼滑翔':pressing('action')?'正在展翼':'收翼下坠')+
        '，高 '+max(0,Math.ceil(s.y))+' 米，'+(aim.dx!=null&&!aim.aligned?'预计':'')+aim.guide+(aim.cue?'，'+aim.cue:'')+(aim.back?(aim.back<0?'（向左）':'（向右）'):''):
      s.phase==='miss'?'落空，'+s.reason+'，回缆车重试':
      s.land<=.24?'双脚触地，屈膝收翼':
        '已落到花廊，离中线 '+abs(s.landing.offset).toFixed(1)+' 米，'+(abs(cam.yaw-s.yaw)>.25?'环视街侧':'身后视角')+(s.pinned?'，已停住视角，点按回正':returning()?'，视角回正中':'');
    return (s.paused?'已暂停，':'')+note+'，起跳 '+s.attempts+' 次';
  }
  function replay(frame){
    const pos=controls().action,point=(dx=0)=>({id:1,x:pos[0]+dx,y:pos[1]});
    if(frame===20||frame===383)down(point());
    if(frame===205||frame===816)up(point());
    if(frame===551)move(point(small?48:74));
    if(frame===634)move(point());
    if(frame===923)down({id:1,x:w*.29,y:h*.5});
    if(frame>923&&frame<=1038){
      const u=smooth(923,1038,frame);
      move({id:1,x:w*.29+u*(small?174:344),y:h*(.5+.05*u)});
    }
    if(frame===1110)up({id:1});
    return frame>=1220;
  }
  resize(1280);
  return {get w(){return w;},get h(){return h;},state:s,resize,draw,tick,down,move,up,key,release,blur,replay,describe,
    hover(p){hot=p?hit(p):'';},dispose(){world?.dispose();stage?.dispose();}};
}
