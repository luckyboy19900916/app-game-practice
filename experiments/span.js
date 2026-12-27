// 星桥放鸢。世界坐标以米计，Y 向上。先走向 -X，在月台右转，顺 -Z 滑翔。
function span(store,reduced=false){
  const PI=Math.PI,{sin,cos,abs,min,max,sqrt,exp,atan2}=Math;
  const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a),0,1);return u*u*(3-2*u);};
  const follow=(a,b,k,dt)=>mix(a,b,1-exp(-k*dt));
  const pier=8.2+1.1*PI,board=pier+5.45,ready=2.9;
  const carY=q=>21-.64*sin(q*.088),carX=q=>-.125*q-.77*max(0,q-13);
  const touchdown=-72.3;
  const wireZ=x=>-41.02-.58*x,wireY=x=>10.58-.19*x-2.33*smooth(1,14,x);
  const road=z=>11.5+.7*sin((-z-67)*.085)+.014*max(0,-z-76)**2;
  const s={phase:'walk',time:0,walk:0,v:0,ride:0,q:0,air:0,land:0,wing:0,step:0,
    x:10.4,y:21,z:5.8,yaw:-PI/2,vx:0,vy:0,bank:0,turn:0,tilt:0,paused:false,reason:'',
    attempts:0,landing:null,lookHold:0};
  const cam={yaw:-PI/2,pitch:.332,arm:6.25,lead:0,anchor:.666,roll:0,x:10.4,y:21.9,z:5.8};
  const fingers=new Map(),held=new Set();
  let w,h,small,hot='',stage,world;
  function resize(width){
    small=width<660;
    w=small?390:1280;h=small?730:720;
  }
  function controls(){
    const x=w-(small?62:93),y=h-(small?75:83);
    return {action:[x,y,small?48:53],left:[small?52:80,y,small?34:38],right:[small?132:174,y,small?34:38],
      retry:[w-(small?40:56),small?40:49,small?25:26]};
  }
  function hit({x,y}){
    for(const [name,[a,b,r]] of Object.entries(controls())){
      if((name==='left'||name==='right')&&s.phase!=='air'&&s.phase!=='land')continue;
      if(name==='retry'&&(s.phase==='walk'||s.phase==='miss'))continue;
      if(Math.hypot(x-a,y-b)<r+7)return name;
    }
    return '';
  }
  const pressing=name=>held.has(name)||Array.from(fingers.values()).some(p=>p.name===name);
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
  function clear(){fingers.clear();held.clear();hot='';}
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
        bank:0,x:-1.625,y:carY(13),z:-14.85,yaw:.77,paused:false,reason:'',landing:null,lookHold:0});
    }
    followCamera(0,true);
  }
  function activate(){
    if(s.phase==='miss'){retry();return;}
    if(s.phase==='car'&&s.ride>=ready){
      s.phase='air';s.air=0;s.vx=6.6;s.vy=3.6;s.attempts++;
    }
  }
  function down(p){
    s.paused=false;
    const name=hit(p)||'view';
    if(name==='retry'){retry();return;}
    if(name==='action'&&s.phase==='miss'){retry();return;}
    fingers.set(p.id,{name,startX:p.x,x:p.x,y:p.y});
    if(name==='action')activate();
  }
  function move(p){
    const t=fingers.get(p.id);if(!t)return;
    if(s.phase==='land'&&t.name==='view'){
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
    return gap>0&&gap<3.6&&p.y<=wireY(p.x)+.29;
  }
  function forecast(){
    // 预报此刻滑回中位、继续按住展翼的结果。横风和当前侧速仍然生效。
    if(!pressing('action'))return {guide:'按住展翼'};
    if(s.y<=0)return {guide:'偏离花廊'};
    const p={x:s.x,y:s.y,z:s.z,air:s.air,wing:s.wing,vx:s.vx,vy:s.vy};
    while(p.y>0)if(flightStep(p,1/120,true,0))return {guide:'越索高度不足'};
    if(p.z>=-53)return {guide:'够不到花廊'};
    const dx=road(p.z)-p.x,aligned=abs(dx)<.65;
    const guide=aligned?'对准花廊':(dx>0?'向右':'向左')+' '+abs(dx).toFixed(1)+' 米';
    return {x:p.x,z:p.z,dx,aligned,guide};
  }
  function glide(dt){
    const lastY=s.y,turn=steering();
    const blocked=flightStep(s,dt,pressing('action'),turn);
    const a=s.air;
    s.q=13+min(28,max(0,a-.21)*5.45*smooth(.21,.98,a));
    if(a<.22){s.step+=dt*16;return;}
    s.bank=follow(s.bank,turn*.38,6,dt);
    s.yaw=follow(s.yaw,atan2(s.vx,8),8,dt);
    // 失速后若已经低于横过的缆绳，收在交会处前方，避免人物穿进下层车厢。
    if(blocked){
      s.phase='miss';s.reason='高度不足，没能越过缆绳';clear();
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
    s.wing=max(0,s.wing-dt*4.4);
    s.bank=follow(s.bank,0,10,dt);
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
    if(turning||pressing('view'))s.lookHold=0;
    else if(s.turn||s.tilt){
      s.lookHold+=dt;
      const rate=dir||reduced?3.6:5.16*smooth(.32,.5,s.lookHold);
      s.turn=follow(s.turn,0,rate,dt);s.tilt=follow(s.tilt,0,rate,dt);
    }
  }
  function followCamera(dt,snap=false){
    let yaw,pitch,arm,lead=0,anchor=.666,head=.9,roll=0;
    if(s.phase==='walk'){
      const u=smooth(5.1,board-1.42,s.walk);
      yaw=mix(-PI/2,-.43,u);
      pitch=.332-.083*u;arm=6.25+1.75*u;
    }else if(s.phase==='car'){
      const u=smooth(0,1.36,s.ride);
      yaw=-.43-.53*u+.37*smooth(1.62,ready,s.ride);pitch=.249+.052*u;
      arm=8+2.36*u-2.25*smooth(1.75,ready,s.ride);head=1.18;anchor=.593;
    }else if(s.phase==='air'||s.phase==='miss'){
      const u=smooth(.13,1.14,s.air),arch=smooth(.86,1.98,s.air),pass=smooth(-33,-43,s.z);
      const sweep=smooth(-44,-58,s.z),dive=smooth(-46,-62,s.z),flare=smooth(3.9,.18,s.y);
      // 先从拱下跟住横行缆车，越索后向桥外侧绕，俯视花廊和下层金桥。
      // 提前向右打满时，后臂留在右拱脚和悬街内侧。
      const clearPier=.42*smooth(11,15,s.x)*(1-smooth(-48,-58,s.z));
      yaw=mix(mix(-.59,.41,u)-.456*smooth(-29.5,-36,s.z)-.5*sweep+clearPier,.024,flare);
      pitch=mix(.301+.086*arch+.144*smooth(-30,-36,s.z)-.398*pass+.453*dive,.423,flare);
      arm=mix(8.11+1.86*u+1.32*(arch-pass)+1.62*dive,9.58,flare);
      head=1.18-.31*u;anchor=.593-.03*(arch-pass)+.044*flare;
      lead=.05*sweep*(1-flare);
      // 提前坠到花廊前时，错开眼前弯桥，露出横行车下方的远端金环。
      if(s.y<2.8&&s.z>=-53&&(s.phase==='miss'||s.z>-45&&s.wing<.1)){
        yaw=atan2(road(touchdown)-s.x,s.z-touchdown)+.246;pitch=.378;arm=7.6+3.4*s.wing;anchor=.59;
      }
      roll=reduced?0:s.bank*.04;
    }else{
      const u=smooth(0,.46,s.land),orbit=smooth(.06,1.4,abs(s.turn));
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
      side:T.DoubleSide,uniforms:{brush},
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
            rgb=tint.rgb*(.733+.32*paper.r)+vec3(.091,.027,.005)+vec3(.177,.196,.231)*glint;
          }else if(code>230.){
            rgb=tint.rgb;
          }else if(code>102.){
            rgb+=vec3(.107,.053,.019)+.22*spec+.117*edge;
          }else if(code>52.&&code<61.){
            float foil=(paper.r-.5)*.49+(paper.g-.5)*.67;
            float patina=texture2D(brush,worldPos.xz*.052).r;
            rgb=vec3(.961,.654,.072)+vec3(.57,.74,.27)*foil;
            rgb+=vec3(.22,.32,.201)*(paper.b*.97+patina-.44)+vec3(.045,.076,.02)*spec;
          }else if(code>66.&&code<71.){
            rgb+=vec3(.138,.097,.124)*(paper.r+paper.g-1.);
            rgb*=.86+.12*cos(worldPos.z*.82)+spec*.084;
          }else if(code>35.&&code<42.){
            float wood=texture2D(brush,worldPos.xz*vec2(.387,.034)).r;
            rgb+=(wood-.5)*vec3(.26,.143,.075)+vec3(.114,.042,.024)*spec;
          }else if(code>25.&&code<33.){
            vec3 R=reflect(-E,N);
            float light=pow(.5+.5*sin(dot(R,vec3(2.5,4.,-1.6))),6.);
            rgb+=vec3(.067,.126,.184)*paper.r+vec3(.22,.27,.189)*light+.22*spec;
          }else if(code>16.&&code<23.){
            float course=fract(worldPos.y*2.85);
            rgb*=.79+paper.r*.24+smoothstep(.77,1.,course)*.16;
            rgb+=vec3(.036,.054,.134)*spec;
          }else if(code>8.&&code<15.){
            float wash=texture2D(brush,coords*vec2(.038,.066)).r;
            rgb*=.755+.31*wash+.128*paper.g;
            float stipple=texture2D(brush,coords*vec2(.159,.523)).g-.5;
            rgb+=vec3(.081,.033,.074)*paper.r+.04*spec+.102*stipple;
            rgb+=vec3(.079,.036,.007)*pow(max(0.,sin(worldPos.y*1.988)),4.);
          }
          // 低处的冷紫雾藏住塔脚，离地越高，蓝紫雾色越深。
          float low=smoothstep(-43.,11.,worldPos.y);
          float drift=sin(.095*worldPos.x+.072*worldPos.z+.15*worldPos.y);
          vec3 haze=mix(vec3(.362,.164,.726),vec3(.118,.118,.41),low);
          haze+=drift*vec3(.058,.034,.064)+vec3(.072,.067,.109)*smoothstep(50.,155.,d);
          float mist=max(0.,d-7.)*.0107+max(0.,-worldPos.y-4.)*.019;
          float f=1.-exp(-mist*mist*.8-.37*mist);
          if(tint.a>.9)f*=.51+.49*smoothstep(44.,133.,d);
          rgb*=1.-.17*smoothstep(31.,79.,d);
          float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
          gl_FragColor=vec4(mix(rgb,haze,f)+(grain-.5)*.022,1.);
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
          radiance=pigment*vec4(1.,1.,1.,smoothstep(0.,1.,-p.z)*exp(-abs(p.z)*(flare.z>6. ? .006 : .008)));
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
          air=mix(air,vec3(.036,.049,.218),smoothstep(-.12,.62,D.y));
          air+=vec3(.237,.216,.354)*(clouds-.5);
          float d=distance(D,normalize(vec3(-1.,.167,-.305)));
          air+=vec3(.583,.581,.429)*exp(-d*d*50.);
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
        glow(x,y+.22,z,.83,0xffe6a1,.8,.29);
        glow(x,y-2.59,z,2.1,0xff7722,.33,.13);
      }
      glow(x,y+.22,z,full?2.07:2.73,0xff924e,.61,.24);
      glow(x,y+.19,z,full?3.9:4.7,0xff6441,.177,.114);
    }
    // 圆弧的里外缘共用切线和桥墩位置。坡度按中心线上的里程计算。
    const arc=(x,y,z,bearing,radius,grade)=>(t,l,h)=>{
      const a=bearing+t/radius;
      return [x+radius*(cos(bearing)-cos(a))+l*cos(a),y+h+grade*t,
        z+radius*(sin(bearing)-sin(a))+l*sin(a)];
    };
    function bridge(P,count,len,width,style){
      const half=width/2,street=style==='street',sun=style==='sun',detail=street||sun||style==='rib';
      const drop=min(12,len*.54),N=detail?24:12;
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
          lane(t,u,-half,half,0,0,amber?0xf9ae25:0x5c476c,amber?56:0);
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
          }
        }
        for(let i=0;i<N;i++){
          const a=PI*i/N,b=PI*(i+1)/N;
          const t=at+(1-cos(a))*len/2,u=at+(1-cos(b))*len/2;
          const y=-1.05-drop*(1-sin(a)),Y=-1.05-drop*(1-sin(b));
          face(P(t,-half,y),P(u,-half,Y),P(u,half,Y),P(t,half,y),0x302048);
          for(const k of [-1,1]){
            const l=k*half,R=l+.027*k;
            face(P(t,l,-.67),P(u,l,-.67),P(u,l,Y),P(t,l,y),style==='rib'?0x42305e:0x41244b,13);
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
            for(let row=0;row<11;row++)for(let col=0;col<=19;col++){
              const x=-half+.8+ww*row,t=at+d*(col-(row%2)*.5);
              const low=max(at,t)+.008,high=min(at+len,t+d)-.008;
              if(high>low)lane(low,high,x+.008,x+ww-.008,.021,.021,
                pick([0xa780a5,0x8e628d,0x805784,0xc095b2,0xa273a2,0xa07191]),69);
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
            lantern(...P(t,(i?1:-1)*(half-.18),0),false);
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
        if(!detail&&(j===0||j===count)){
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
      const overpass=(x,y,l)=>[x,y,-36.1+.185*(x-3)+l];
      bridge((t,l,y)=>overpass(t-36.4,25.48+y-.036*(t-39.4),l),4,27.3,4.36,'rib');
      // 右拱脚加一层承重肋，最外沿包铜，内侧保留透空的桁架。
      const brace=(u,l,h=0)=>overpass(18.2-15*u**1.3,
        13.54+10.63*(1-(1-u)**1.55)+.51*smooth(.73,1,u)+h,l);
      for(let i=0;i<18;i++){
        const a=i/18,b=(i+1)/18;
        face(brace(a,-2.07),brace(b,-2.07),brace(b,2.07),brace(a,2.07),i%2?0x4d2848:0x432542);
        for(const l of [-2.07,2.07]){
          pipe(brace(a,l),brace(b,l),.254,i%2?0x964742:0xc46342,8,121);
          pipe(brace(a,l,-.203),brace(b,l,-.203),.073,copper,6,171);
          if(i%2===0){
            pipe(brace(a,l),brace(b,l,1.85),.073,iron);
            pipe(brace(b,l,1.85),brace(b,l),.093,iron);
            jewel(...brace(b,l*.88,-.11),.122,lit);
          }
        }
      }
      // 从店面底层引出的金桥，掠下时透过花廊拱洞露出来。
      const lower=arc(3.8,-7.2,-77.5,1.88,-30.5,.065);
      bridge(lower,3,34/3,4.35,'gold');
      for(let j=0;j<34;j++)for(const k of [-1,1]){
        const p=lower(j+.5,k*1.98,.14);
        jewel(...p,.095,lit);
        if(j%3===0)glow(...p,1.29,0xff963b,.52,.13);
      }
      bridge(arc(14.68,0,-55,1.037,37,-.081),3,18,3.86,'gold');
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
      [29,16,-53,1.22,-47,4,18,-.086],[41,4,-86,1.66,42,4,16,.05],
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
      for(let row=0;row<floors;row++){
        const y=row*h,balcony=near&&(row===1||row===3&&random()<.53);
        const door=near&&row===0?Math.floor(random()*n):-1;
        const arched=near||row===floors-1||random()<.71;
        for(let i=0;i<n;i++){
          const x=(i+.5)*dx-width/2,glass=pick(windows),b=near&&row===0?.65:.79;
          const shade=sin(frame[0]*.87+frame[2]*.56+i*3.87+row*1.13);
          const dim=shade+.46*cos(frame[2]*.49+row*2.22)+.27*sin((i>>1)*1.79+frame[0]);
          const color=dim>(near?1.18:style===0?.31:.74)?0x19143c:glass;
          const litWindow=color>0x290000;
          if(i===door){
            arch(x,y,.035,1.56,2.77,0x9f653d);
            arch(x,y,.058,1.36,2.66,ink);
            block(x,y+1.02,.079,1.2,2.08,.063,0x503047);
            for(const k of [-1,1]){
              block(x+k*.72,y+1.02,.106,.12,2.045,.166,0xe29d6f);
              block(x+k*.267,y+1.53,.125,.432,.72,.041,0x301c3a);
              block(x+k*.267,y+.59,.125,.432,.84,.041,0x301c3a);
            }
            jewel(x+.42,y+1.06,.227,.072,gold,183);
            block(x,y+2.69,.294,1.83,.093,.65,gold,135);
            orb(x,y+2.49,.427,.141,.184,.141,ivory,7,255);
            glow(x,y+2.5,.51,1.91,0xff9239,.86,.19);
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
              strip(x,y+1.42,.035,paneWidth,1.36,color,litWindow?250:0);
              if(row%3===0||streetSide)strip(x,y+1.64,.053,paneWidth,.081,trim);
            }
            continue;
          }
          if(near){
            arch(x,y+b-.11,.023,1.391,2.08,0xb96949);
            arch(x,y+b-.08,.041,1.291,1.969,trim);
            arch(x,y+b,.067,paneWidth,1.783,color,litWindow?250:0);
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
            if(arched)arch(x,y+b,.035,paneWidth,1.68,color,litWindow?250:0);
            else strip(x,y+b+.766,.035,paneWidth,1.53,color,litWindow?250:0);
            strip(x,y+b+.761,.057,.061,1.53,trim);
            strip(x,y+b+1.089,.058,paneWidth,.067,trim);
            strip(x,y+b-.039,.061,paneWidth+.144,.092,trim);
          }
          if(glass>0x290000&&(near||random()<.49)&&litWindow)
            glow(x,y+b+1,.18,near?2.16:2.86,color,near?.37:.30,.3);
        }
        if(balcony){
          const d=width-.61;
          block(0,y+.031,.61,d,.179,1.24,0xdc9975);
          rail(0,y+.108,1.217,d);
          for(const k of [-1,1])pipe([k*(d/2-.16),y-.71,.022],[k*(d/2-.16),y,.99],.069,copper);
          if(row===1&&random()<.72)canopy(0,y+2.956,0,d,fabric);
          for(let j=0;j<4;j++)pot((j-1.5)*d/4,y+.153,1.006,.25);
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
          if(y< -13&&y> -49&&abs(x)<49){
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
          arch(0,v,r*.983,min(1,r*.27),1.52,pick(windows.slice(0,6)),255);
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
      [36,1,-34,-1.48],[47,11,-8,-1.75],[49,8,-61,-1.46],[46,-8,-102,-.9],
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
        const side=interior?1.77:1.55,top=crossing?2.92:interior?2.54:2.16;
        block(0,-.213,0,2.96,.406,side*2,col);
        block(0,-.41,0,3.03,.095,side*2+.05,copper,139);
        block(0,-.49,0,2.65,.094,side*2-.25,iron);
        block(0,-.01,0,3.08,.088,side*2+.06,gold,148);
        if(interior||crossing)for(let i=-5;i<=5;i++)block(i*.256,.05,0,.248,.06,side*2,i%2?0x934536:0x713439,37);
        else block(0,top*.49,0,2.69,top,side*2-.16,lit,255);
        for(const k of [-1,1]){
          local(0,0,k*side,k>0?0:PI,()=>{
            if(k===1&&interior){
              for(const i of [-1,1]){
                block(i*1.17,.366,0,.654,.614,.126,col);
                block(i*1.17,.661,0,.682,.08,.173,gold,142);
                jewel(i*1.21,.36,.078,.073,lit);
              }
            }else{
              block(0,.35,0,2.85,.665,.125,col);
              block(0,.675,0,2.97,.092,.166,gold,137);
              jewel(0,.22,.21,.272,ivory);
              glow(0,.22,.313,1.314,0xff9833,.69,.173);
            }
          });
          local(k*1.428,0,0,k*PI/2,()=>{
            if(!interior||k<0){
              block(0,.376,0,side*2,.68,.138,col);
              block(0,.719,0,side*2,.088,.177,gold,153);
              if(interior){
                for(let j=-2;j<=2;j++)for(const g of [-1,1]){
                  jewel(j*.577,.333,.067*g,.186,ink,0);
                  jewel(j*.577,.333,.153*g,.091,0x92f3ff);
                }
              }
            }else{
              for(const i of [-1,1]){
                block(i*1.39,.33,0,.75,.622,.152,col);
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
          face(roofAt(a,1),roofAt(b,1),roofAt(b,-1),roofAt(a,-1),col,28);
          for(const k of [-1,1]){
            face(roofAt(a,k),roofAt(b,k),[0,top-.026,(side+.165)*k],null,col);
            pipe(roofAt(a,k),roofAt(b,k),.047,gold,5,146);
          }
          if(interior||crossing)for(const k of [-.56,0,.56])pipe(roofAt(a,k,.014),roofAt(b,k,.014),.018,copper,5,146);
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
            if(interior){
              orb(u*.39,4.434,k*.32,.029,.127,.127,ink,8);
              orb(u*.42,4.434,k*.32,.034,.064,.064,gold,7,156);
            }
          }
        }
        if(crossing)for(const k of [-1,1]){
          local(0,0,k*side,k>0?0:PI,()=>{
            block(0,.412,-.335,2.57,.607,.487,0x236e83);
            block(0,.756,-.335,2.57,.087,.494,0x492542);
            block(0,top-.135,0,2.86,.266,.105,0x034963);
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
    const under=tram(false,0x128695,true);under.name='横行缆车';
    model(scene,function 城中缆绳(){
      const cross=x=>[x,wireY(x),wireZ(x)];
      rope(cross(-41),cross(1),.054);
      for(let x=1;x<14;x++)rope(cross(x),cross(x+1),.054);
      rope(cross(14),cross(43),.054);
      const lines=[[-63,36,-21,26,36,-12],[-59,19,32,-27,19,-58],[-34,11,17,22,11,-7],
        [12,35,16,34,35,-53],[-31,20,-82,23,20,-58],[-49,29,-48,32,29,-85],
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

    // 花廊地砖上的着陆纹，镶嵌图案与接地判定共用同一条桥中线。
    const rosette=model(scene,()=>{
      for(let i=0;i<16;i++){
        const at=(d,r)=>[cos(tau*(i+d)/16)*r,0,sin(tau*(i+d)/16)*r];
        for(const [r,R,col] of [[2.61,2.7,lit],[2.5,2.534,ivory],[1.68,1.755,gold]])
          face(at(0,r),at(0,R),at(1,R),at(1,r),col,255);
        face(at(.5,2.37),at(.91,2.04),at(.5,1.75),at(.09,2.04),ivory,255);
        face(at(0,.48),at(.5,1.57),at(1,.48),null,gold,255);
      }
      glow(0,.18,0,4.39,0xff7822,.47,.03);
    });
    rosette.name='花廊金盘';
    rosette.position.set(road(touchdown),.054,touchdown);
    const pulse=new T.Mesh(new T.RingGeometry(.955,1,52),new T.MeshBasicMaterial({
      color:0xffe379,transparent:true,depthWrite:false,blending:T.AdditiveBlending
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
        [28,11,-112,0xa24bff],[17,-27,-97,0xfe45ae],[6,-13,-86,0xee4cc2]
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
      house(-11.84,4.92,-43.87,1.09,7.1,6.44,4,0x188194,2);
      house(-11.84,-14.45,-43.87,1.09,7.43,6.84,6,0xc8773d,1,true);
      const a=arc(-26.5,6.04,-37.14,1.92,-37,.013);
      bridge(a,2,12.45,3.4,'pale');
      for(let i=0;i<3;i++)lantern(...a(3+7*i,-1.47,0));
    });
    model(scene,function 钟楼街(){
      // 钟楼两侧的屋檐逐层后退，从街角的缝隙可以看到远桥。
      for(const [x,y,z,a,n,col] of [
        [34.5,-5,-89,-.82,5,0xa9344a],[37,3,-98,-1.13,4,0x307997],
        [42.7,7,-105,-1.05,6,0xc55842],[24,3,-126,-.47,6,0x954661],
        [15,9,-123,.25,4,0x186c96],[-21,4,-86,.77,4,0xbc4b59],
        [-6,-12,-74,.36,3,0x1d6898]
      ]){
        house(x,y,z,a,7.5,7.7,n,col,1);
        house(x,y-22.66,z,a,7.72,7.98,7,0x742f55,0,true);
      }
      bridge(arc(20.3,17.4,-124,1.21,-33,-.1),2,11.3,2.52,'pale');
    });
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
      const wing=model(body,()=>{
        // 蝶鸢以两张拱起的翼膜承风。外缘分瓣，外侧嵌蓝绿的眼纹。
        const panel=(u,v)=>{
          const length=3.42*u,d=sin(PI*u),lobe=abs(sin(PI*u*5));
          const edge=2.18+1.16*sin(u*PI*.68)+u*.28;
          const depth=(.39+1.61*sin(u*PI*.83))*sqrt(max(0,1-u*u));
          return [k*length,edge+sin(PI*v)*.27-v*depth*(.59+.109*lobe),
            -.43-1.08*d+.63*u+v*depth*(1.63+.083*lobe)];
        };
        const N=40;
        for(let i=0;i<N;i++){
          const a=i/N,b=(i+1)/N;
          const rows=[0,.041,.086,.36,.61,.695,.732,.838,.908,.944,1];
          const colors=[ivory,0xe17a1f,i%8<4?0xffbd47:0xffce68,0xffe699,0xffab28,
            ivory,0x006f83,0x162561,0xffbd3f,ivory];
          for(let j=1;j<rows.length;j++){
            const l=rows[j-1],r=rows[j];
            face(panel(a,l),panel(a,r),panel(b,r),panel(b,l),colors[j-1],j<7||j>=9?247:150);
          }
          if(i%8===0){
            for(let j=0;j<8;j++){
              const u=j/8,v=(j+1)/8;
              pipe(panel(a*(.78+.22*u),u),panel(a*(.78+.22*v),v),.018,copper,4,236);
            }
          }
          if(i%8===4){
            const pt=panel(a,.97);
            jewel(...pt,.069,ivory);glow(...pt,.47,0xffb53d,.63);
            for(const k of [-1,1]){
              let v=panel(a,.112);
              for(let j=1;j<=7;j++){
                const w=panel(a+k*sin(PI*j/7)*.043,.112+.069*j);
                v[1]+=.012;w[1]+=.012;
                pipe(v,w,.009,ivory,4,249);v=w;
              }
            }
          }
        }
        // 金色骨架支在手腕上，翼尖挂着两盏小灯。
        pipe([0,1.91,.013],panel(.96,.41),.031,gold,6,181);
        const grip=[k*.493,1.25,.065];
        pipe([k*.38,1.25,.065],[k*.603,1.25,.065],.032,copper,6,174);
        pipe(grip,panel(.32,.54),.019,ivory,5,230);
        pipe(grip,panel(.64,.36),.022,gold,5,194);
        for(let i=0;i<32;i++){
          const a=i*tau/32,b=(i+1)*tau/32;
          const at=(t,f)=>{
            const [x,y,z]=panel(.685+.114*f*cos(t),.4+.22*f*sin(t));
            return [x,y+.033,z+.034];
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
      limbs.push({k,arm,hand,leg,boot,wing,tail});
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
      const stepOut=flying?1-smooth(.2,.44,a):0;
      const land=s.phase==='land'?sin(PI*smooth(0,.325,s.land)):0;
      const wind=flying?smooth(.21,.57,a):0;
      const sway=aboard?.03*sin(s.ride*3.1):0;
      hero.position.set(s.x,s.y+.048,s.z);hero.rotation.y=-s.yaw;
      body.position.y=abs(stride)*run*.058+.017*sin(t*3)-.108*land;
      body.rotation.set(-run*.114-wind*.16-land*.13,0,-s.bank*.69+sway+cos(s.step)*.047*run);
      head.rotation.set(.041*sin(t*2.9)+wind*.125,-.15*run*cos(s.step)-.15*sin(t*1.6),.055*cos(t*2.1));
      for(const {k,arm,hand,leg,boot,wing,tail} of limbs){
        const beat=k*stride*(run+stepOut);
        leg.rotation.x=beat*.76-.47*wind+.171*k*wind*sin(a*4.32)+.44*land;
        boot.rotation.x=-.19-.669*max(0,beat)-.411*wind-.53*land;
        arm.rotation.x=-beat*.91+.039*cos(t*3.71+k)+.137*lift;
        arm.rotation.z=k*(.201+.45*wind+1.75*lift);
        hand.rotation.x=.25+.32*run;
        hand.rotation.z=k*.45*lift;
        wing.visible=tail.visible=lift>.002;
        if(wing.visible){
          wing.scale.set(.126+.874*lift,.74+.26*lift,.23+.77*lift);
          wing.position.y=.35-.058*lift;
          wing.rotation.z=k*(.46*(1-lift)+.059*sin(4.4*t));
          wing.rotation.x=.052*sin(2.94*t);
          tail.position.y=.292*lift;tail.scale.set(lift,1,lift);
          tail.rotation.x=.072*sin(5.1*t);
        }
      }
      for(const {k,segments} of ribbons){
        let angle=0;
        for(let i=0;i<segments.length;i++){
          const pitch=.974-.55*max(run,wind)+.21*sin(t*6.4-i*.83+k)+.062*i;
          segments[i].rotation.set(pitch-angle,i?.041*cos(i*.81-t*4.38):-.79+k*.17,.023);
          angle=pitch;
        }
      }
      coach.position.set(carX(s.q),carY(s.q),-1.85-s.q);
      gate.position.y=-.705*(1-smooth(0,.51,s.ride));
      coach.rotation.z=sway;
      const passing=s.phase==='land'?s.air+s.land:s.phase==='miss'?s.air:s.phase==='air'?s.air:0;
      // 短线车从东侧悬街发车，沿判定用的横索往返，避开西侧拱脚。
      const x=6.35+12.18*cos(.767*max(0,passing-.5));
      under.position.set(x,wireY(x)-4.595,wireZ(x));
      for(const {car,x,y,z,X,Z,offset,speed} of shuttles){
        const u=.5-.5*cos(PI*(s.time*speed+offset));
        car.position.set(mix(x,X,u),y-4.595,mix(z,Z,u));
        car.rotation.z=.034*sin(t*1.8+offset*11);
      }
      pulse.visible=!reduced&&s.phase==='land'&&s.land<.71;
      if(pulse.visible){
        const u=s.land/.71;
        pulse.position.set(s.landing.x,.071,s.landing.z);
        pulse.scale.setScalar(.32+2.68*(1-(1-u)*(1-u)));
        pulse.material.opacity=(1-u)*.84;
      }
      const foot=flying?0:s.y;
      contact.visible=!flying||s.y<5&&s.y>0&&s.z< -53&&abs(s.x-road(s.z))<3.92;
      contact.position.set(s.x,foot+(aboard?.119:.076),s.z);
      contact.scale.setScalar(flying?1+s.y*.085:1);
      sparks.position.set(.56*sin(t*.4),.42*sin(t*.62),.56*cos(t*.45));
    }
    function lens(){
      let reach=cam.arm*(small?1.147:1),angle=cam.yaw;
      camera.fov=small?75:51;
      let pitch=cam.pitch+(small?.018:0);
      if(small){
        // 竖幅在展翼前让出转向时朝镜头靠近的外翼。
        reach+=s.phase==='air'||s.phase==='miss'?smooth(.16,.59,s.air)*(1.36+.99*abs(s.bank)+1.02*(1-smooth(.62,1.18,s.air))):
          s.phase==='land'?(1.36+.99*abs(s.bank))*(1-smooth(0,.41,s.land)):0;
      }
      // 从飞行方向回推镜头臂和横索的交点，俯冲时让机位从索上方越过。
      if(s.phase==='air'||s.phase==='miss'){
        const t=(wireZ(cam.x)-cam.z)/(cos(angle)-.58*sin(angle));
        if(t>0&&t<reach+3){
          const rise=wireY(cam.x-t*sin(angle))+1.21-cam.y;
          const safe=min(1.17,atan2(rise,t));
          pitch+=max(0,safe-pitch)*smooth(0,.58,t)*smooth(reach+3,reach*.94,t);
        }
      }
      // 街侧反打时，后臂先缩到阳台之前，收回视角后沿原轨迹伸展。
      if(s.phase==='land'){
        const slope=road(cam.z-.5)-road(cam.z+.5),normal=atan2(slope,1);
        const gap=max(.15,cam.x-road(cam.z)+2.35)/sqrt(1+slope*slope);
        angle=min(angle,normal+Math.asin(min(.995,gap/4.15)));
        reach=min(reach,gap/max(.001,sin(angle-normal)*cos(pitch)));
      }
      const horizontal=reach*cos(pitch);
      camera.position.set(cam.x-sin(angle)*horizontal,cam.y+reach*sin(pitch),cam.z+cos(angle)*horizontal);
      camera.rotation.set(-pitch,-angle,cam.roll,'YXZ');
      const anchor=cam.anchor-(small?.054:0);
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
        }else if(aim&&aim.dx!=null&&s.wing>.9&&s.z< -36.8&&s.y>1.8){
          cursor.set(aim.x,.08,aim.z).project(camera);
          aim.px=(1+cursor.x)*w/2;aim.py=(1-cursor.y)*h/2;
          cursor.set(aim.x+aim.dx,.08,aim.z).project(camera);
          aim.tx=(1+cursor.x)*w/2;aim.ty=(1-cursor.y)*h/2;
        }
      },
      dispose(){
        scene.traverse(m=>m.geometry?.dispose());
        pulse.material.dispose();canvasGrain.dispose();paint.dispose();luminous.dispose();sky.material.dispose();contact.material.dispose();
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
      if(name==='left'||name==='right'){
        if(!land&&!air)continue;
        const sign=name==='left'?-1:1;
        const active=air?sign*steering()>.1:pressing(name);
        oval(c,x,y,r,r,active?'#ffe39eda':ink,active||hot===name?gold:'#ffefca9b',1.45);
        path(c,[x-sign*5,y-11,x+sign*7,y,x-sign*5,y+11],active?'#3e2d4d':milk,3.8);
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
        let text=fail?'回缆车':wait?'缆车行进':car?'按住跃出':air?'按住展翼':s.paused?'继续':'按住前进';
        if(air&&pressing('action')){
          // 让按着展翼键的拇指上方也能看见中位和当前转向量。
          const turn=steering(),centered=abs(turn)<=.1,bar=y-r-18;
          const arrows=pressing('left')||pressing('right');
          text=!aim?.aligned?'滑动转向':centered?'保持展翼':arrows?'松开转向':'滑回中位';
          box(c,x-r-8,bar-10,r*2+16,20,10,ink,'#ffecb373');
          path(c,[x-r,bar,x+r,bar],'#ffefca9b',2);
          path(c,[x,bar-6,x,bar+6],cyan,2.3);
          if(aim?.aligned&&!centered){
            const d=turn>0?1:-1;
            path(c,[x+17*d,bar-5,x+10*d,bar,x+17*d,bar+5],cyan,2.3);
          }
          oval(c,x+turn*r,bar,5.6,5.6,centered?cyan:gold,'#2d1f3a',1.5);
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
        const {px,py,tx,ty,guide,aligned}=aim;
        if(px!=null){
          // 青色菱标是回中后的预计落点，金环是同一桥面横截线的中心。
          const r=small?6.5:8.5;
          c.save();
          c.globalAlpha=smooth(-36.8,-38.6,s.z)*smooth(1.8,3.2,s.y);
          c.shadowColor='#140824';c.shadowBlur=4;
          if(abs(tx-px)>r*2){
            path(c,[px,py,tx,ty],'#20102b',4);
            c.setLineDash([3,4]);path(c,[px,py,tx,ty],milk,1.8);c.setLineDash([]);
          }
          oval(c,tx,ty,r+4,r+4,'#2b163cca','#261334',5);
          oval(c,tx,ty,r+4,r+4,null,'#ffe790',2.6);
          c.shadowBlur=0;
          path(c,[px,py-r,px+r,py,px,py+r,px-r,py,px,py-r],'#033c59',2.5,'#65ffff');
          oval(c,px,py,1.8,1.8,'#fff');
          c.restore();
        }
        const y=small?41:49;
        const back=pressing('left')||pressing('right')?'松开方向键':'滑回中位';
        const text=guide+'   ·   '+(aligned&&abs(steering())>.1?back:'高 '+max(0,Math.ceil(s.y))+' 米');
        box(c,w/2-(small?112:140),y-21,small?224:280,42,21,ink,'#ffecb393',1);
        title(text,w/2,y+1,size,aligned?cyan:gold);
      }else if(land){
        const text=s.land<2.8?'已落到花廊':'拖动画面环视';
        const y=small?41:49;
        box(c,w/2-92,y-21,184,42,21,ink,'#ffecb393',1);
        title(text,w/2,y+1,size,gold);
      }else if(car&&!wait){
        const y=small?h-59:h-49;
        box(c,w/2-79,y-18,158,36,18,ink,'#ffecb388',1);
        title('跃出后继续按住',w/2,y,size);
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
    const note=s.phase==='walk'?'金铃站，距缆车 '+Math.ceil(board-s.walk)+' 米':
      s.phase==='car'?(s.ride<ready?'缆车行进，离台 '+Math.floor(s.q)+' 米':'拱前就绪，按住跃出'):
      s.phase==='air'?(s.air<.386?'离舱':s.wing>.91?'展翼滑翔':pressing('action')?'正在展翼':'收翼下坠')+
        '，高 '+max(0,Math.ceil(s.y))+' 米，'+forecast().guide:
      s.phase==='miss'?'落空，'+s.reason+'，回缆车重试':
        '已落到花廊，离中线 '+abs(s.landing.offset).toFixed(1)+' 米，'+(abs(cam.yaw-s.yaw)>.25?'环视街侧':'身后视角');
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
