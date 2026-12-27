// 溪岸四时 · All five lenses look at one valley. The mill, bridge walker,
// growing season, precipitation and sun keep independent clocks.
function brook(store,reduced=false){
  const seasons=['春季','夏季','秋季','冬季'], weather=['晴天','多云','小雨','飘雪','薄雾','雷雨'];
  const places=['山谷','农舍','篝火','池塘','山丘'];
  const {sin,cos,abs,hypot,PI}=Math;
  const smooth=t=>t*t*(3-2*t);
  const rampUp=(a,b,x)=>smooth(clamp((x-a)/(b-a),0,1));
  const poses=[
    // focus X Y Z, azimuth, elevation, distance
    [0,1.35,0, .354,.424,35],
    [-4.34,2.03,-1.21, .202,.328,16.3],
    [4.12,1.68,4.14, -.14,.275,9.9],
    [-2.14,1.44,4.43, .288,.441,15.31],
    [1.35,1.5,-2.25, -.44,.34,49]
  ];
  const s={season:2,weather:0,minute:1086,wind:.36,place:0,cam:poses[0].slice(),
    leaves:[0,0,1,0],sky:[1,0,0,0,0,0],hidden:false,tour:false,manual:false,
    t:0,windTime:0,flight:null};
  let w=1280,h=640,small=false,seasonChange,cloudChange,tourTime=0,hot,press,anchor,stage,world;
  let zoomTarget=0,zoomVelocity=0;
  const pointers=new Map();
  const clock=(minute=s.minute)=>String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0');
  const walkerPhase=()=>reduced?4:(s.t+.19)%20;
  const pace=.84;
  const walkerZ=()=>-.182+pace*(10-abs(walkerPhase()-10));
  const light=()=>s.minute<315||s.minute>1190?'夜色':s.minute<465?'晨光':s.minute<995?'白昼':'暮光';

  // Projection is shared by the camera and direct taps, including before the
  // first WebGL frame when a marker is replayed headlessly.
  function lens(){
    const [x,y,z,a,b,d]=s.cam;
    const f=small?mix(510,570,rampUp(10,30,d)):1000;
    return {x,y,z,a,b,d,f,cy:small?315:306};
  }
  function project(x,y,z){
    const c=lens(), u=x-c.x,v=z-c.z,q=u*sin(c.a)+v*cos(c.a),dy=y-c.y;
    const r=c.f/(c.d-q*cos(c.b)-dy*sin(c.b));
    return [w/2+r*(u*cos(c.a)-v*sin(c.a)),c.cy+r*(q*sin(c.b)-dy*cos(c.b)),r];
  }
  const landmarks=[
    [1,-4.55,3.8,-5.4,2.4],[1,-10.07,2.35,-.18,1.6],
    [2,4.72,1.42,4.21,.95],[3,-4.56,1.32,3.55,1.05],
    [3,-.48,.06,6.36,1.48],[4,8.15,4.45,-11.65,1.7]
  ];
  function landmark(p){
    for(const [i,x,y,z,size] of landmarks){
      const [u,v,r]=project(x,y,z);
      if(r>0&&(i!==s.place||s.manual)&&hypot(u-p.x,v-p.y)<Math.max(20,r*size))return i;
    }
  }
  let controls,sliders;
  function resize(width){
    const narrow=width<660;
    if(controls&&narrow===small)return;
    small=narrow;w=small?390:1280;h=small?730:640;
    blur();
    controls=[];
    const row=(name,n,x,step,y,hitWidth)=>{for(let i=0;i<n;i++)controls.push({name,i,x:x+i*step,y,r:hitWidth/2});};
    row('place',5,small?59:504,68,small?594:548,68);
    row('season',4,small?40:222,small?44:71,small?647:600,small?44:71);
    row('weather',6,small?36:498,small?40:43,small?700:600,small?40:43);
    row('tools',4,small?226:1100,small?41:44,small?34:37,small?41:44);
    sliders=small?[[231,309,647],[294,356,700]]:[[799,926,600],[1022,1092,600]];
  }
  function hit(p){
    for(const b of controls)if((!s.hidden||b.name==='tools'&&b.i===3)&&
      abs(p.x-b.x)<=b.r&&abs(p.y-b.y)<=22)return b;
    if(s.hidden)return;
    for(const [i,[x,x2,y]] of sliders.entries()){
      if(p.x>=x-27&&p.x<=x2+12&&abs(p.y-y)<=22)return {name:'slide',i,x,x2,y};
    }
    const i=landmark(p);
    if(i!=null)return {name:'look',i};
  }
  function stop(){
    if(s.flight)s.manual=true;
    s.tour=false;s.flight=null;zoomTarget=zoomVelocity=0;
  }
  function visit(i){
    zoomTarget=zoomVelocity=0;
    const target=poses[i].slice(),alongBank=s.place===1&&i===2;
    while(target[3]-s.cam[3]>PI)target[3]-=tau;
    while(target[3]-s.cam[3]<-PI)target[3]+=tau;
    s.place=i;s.manual=false;tourTime=0;
    if(reduced||target.every((v,n)=>abs(s.cam[n]-v)<.001)){s.cam=target;s.flight=null;return;}
    s.flight={from:s.cam.slice(),to:target,time:0,duration:1.16,alongBank};
  }
  // Successive wheel and button increments share one destination. Reversing
  // starts at the displayed distance, while two fingers own it directly.
  function zoom(factor,pinch=false){
    if(pinch||reduced||!zoomTarget||(factor-1)*(zoomTarget-s.cam[5])<0)stop();
    const next=clamp((zoomTarget||s.cam[5])*factor,7.8,57);
    s.manual=true;
    if(pinch||reduced)s.cam[5]=next;
    else zoomTarget=next;
  }
  function orbit(dx,dy,pan){
    stop();s.manual=true;
    const c=s.cam;
    if(pan){
      const r=c[5]/lens().f;
      c[0]=clamp(c[0]-r*(dx*cos(c[3])+dy*sin(c[3])/sin(c[4])),-12,12);
      c[2]=clamp(c[2]-r*(dy*cos(c[3])/sin(c[4])-dx*sin(c[3])),-13,10);
    }else{
      c[3]-=dx*(small?.008:.004);
      c[4]=clamp(c[4]+dy*(small?.004:.003),.2,1.13);
    }
  }
  function choose(name,i){
    if(name==='place'||name==='look'){s.tour=false;visit(i);}
    if(name==='season'&&s.season!==i){
      s.season=i;seasonChange={from:s.leaves.slice(),t:0};
    }
    if(name==='weather'&&s.weather!==i){
      s.weather=i;cloudChange={from:s.sky.slice(),t:0};
    }
    if(name==='tools'){
      if(i<2)zoom(i===0?1.26:1/1.26);
      if(i===2){
        if(s.tour)stop();
        else{s.tour=true;visit((s.place+1)%places.length);}
      }
      if(i===3)s.hidden=!s.hidden;
    }
    hot=null;
  }
  const dayWidth=330;
  function slide(p){
    const {b,dial}=press,t=clamp((p.x-b.x)/(b.x2-b.x),0,1);
    if(b.i){s.wind=t;return;}
    if(!small){s.minute=Math.round(1439*t);return;}
    if(!dial){
      // Grab the current thumb without requantizing it on the short rail.
      // A tap elsewhere still seeks immediately, including both endpoints.
      const thumb=mix(b.x,b.x2,s.minute/1439),tap=Math.round(1439*t);
      if(abs(p.x-thumb)>6.3)s.minute=tap;
      press.dial={x:p.x,value:s.minute,tap,fine:false};
      return;
    }
    // Keep fractional minutes between samples. A vertical change of scale
    // never seeks to the pointer's absolute horizontal position.
    dial.fine=p.y<b.y-(dial.fine?22:38);
    if(dial.fine||p.x!==dial.x)dial.tap=null;
    dial.value=clamp(dial.value+(p.x-dial.x)*(dial.fine?.25:1439/dayWidth),0,1439);
    dial.x=p.x;
    s.minute=Math.round(dial.value);
  }
  function down(p){
    const b=hit(p);
    if(press||pointers.size>=2)return;
    if(!pointers.size&&b&&b.name!=='look'){
      press={id:p.id,b,old:b.i?s.wind:s.minute,inside:true};
      if(b.name==='slide')slide(p);
      return;
    }
    if(!pointers.size){
      stop();
      anchor={x:p.x,y:p.y,i:b?.i,drag:false};
    }else anchor.drag=true;
    pointers.set(p.id,p);
  }
  function move(p){
    if(press?.id===p.id){
      if(press.b.name==='slide')slide(p);
      else press.inside=hit(p)===press.b;
      return;
    }
    const last=pointers.get(p.id);
    if(!last)return;
    pointers.set(p.id,p);
    if(pointers.size===2){
      const [u,v]=pointers.values(),other=u.id===p.id?v:u;
      zoom(Math.max(8,hypot(last.x-other.x,last.y-other.y))/Math.max(8,hypot(p.x-other.x,p.y-other.y)),true);
    }else if(anchor.drag||hypot(p.x-anchor.x,p.y-anchor.y)>4){
      const start=anchor.drag?last:anchor;
      orbit(p.x-start.x,p.y-start.y,p.shift);
      anchor.drag=true;
    }
  }
  function up(p,cancel=false){
    if(press?.id===p.id){
      const {b,old}=press;
      if(p.x!=null&&!cancel)move(p);
      if(b.name==='slide'){
        if(cancel){if(b.i)s.wind=old;else s.minute=old;}
        else if(press.dial?.tap!=null)s.minute=press.dial.tap;
      }else if(!cancel&&press.inside)choose(b.name,b.i);
      press=null;
    }else if(pointers.has(p.id)){
      if(p.x!=null&&!cancel)move(p);
      pointers.delete(p.id);
      if(!pointers.size){
        if(!cancel&&!anchor.drag&&anchor.i!=null)choose('look',anchor.i);
        anchor=null;
      }
    }
  }
  function blur(){
    if(press)up({id:press.id},true);
    pointers.clear();anchor=hot=null;
  }
  function key(k,repeat=false,e){
    const lower=k.toLowerCase(),i=['v','f','b','p','h'].indexOf(lower);
    if(k==='Escape'){blur();stop();s.hidden=false;}
    else if(k==='0'||i>=0)choose('place',Math.max(0,i));
    else if(/^[1-4]$/.test(k))choose('season',+k-1);
    else if(lower==='w')choose('weather',(s.weather+1)%6);
    else if(k==='+'||k==='='||k==='-'){
      const step=e?.deltaY ? clamp(e.deltaY*[.00165,.033,.23][e.deltaMode??0],-.236,.236) : k==='-' ? .155 : -.155;
      zoom(Math.exp(step));
    }
    else if(k==='['||k===']')s.minute=(s.minute+(k==='['?-60:60)+1440)%1440;
    else if(lower==='g')s.wind=(Math.round(s.wind*5)+1)%6/5;
    else if(lower==='t'||lower==='u'){if(!repeat)choose('tools',lower==='t'?2:3);}
    else if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(k))
      orbit((k==='ArrowRight'?-1:k==='ArrowLeft'?1:0)*(small?13:26),
        (k==='ArrowUp'?1:k==='ArrowDown'?-1:0)*20,e?.shiftKey);
    else return false;
    return true;
  }
  function tick(dt){
    if(reduced&&!seasonChange&&!cloudChange&&!s.tour)return false;
    if(!reduced){s.t+=dt;s.windTime+=dt*(.19+1.9*s.wind+.85*s.sky[5]);}
    if(seasonChange){
      const m=seasonChange;
      m.t=Math.min(1,m.t+dt/(reduced?.14:1.08));
      s.leaves=m.from.map((v,i)=>mix(v,+(i===s.season),smooth(m.t)));
      if(m.t===1)seasonChange=null;
    }
    if(cloudChange){
      const m=cloudChange;
      m.t=Math.min(1,m.t+dt/(reduced?.12:.79));
      s.sky=m.from.map((v,i)=>mix(v,+(i===s.weather),smooth(m.t)));
      if(m.t===1)cloudChange=null;
    }
    if(zoomTarget){
      // Analytic critically damped spring in log distance. Tick size can vary.
      const error=Math.log(s.cam[5]/zoomTarget),rate=16;
      const delta=(zoomVelocity+rate*error)*dt,decay=Math.exp(-rate*dt);
      zoomVelocity=(zoomVelocity-rate*delta)*decay;
      s.cam[5]=zoomTarget*Math.exp((error+delta)*decay);
      if(abs(error)<.0006&&abs(zoomVelocity)<.012){
        s.cam[5]=zoomTarget;zoomTarget=zoomVelocity=0;
      }
    }else if(s.flight){
      const m=s.flight;
      m.time=Math.min(1,m.time+dt/m.duration);
      const u=smooth(m.time),arc=sin(PI*u);
      s.cam=m.from.map((v,i)=>mix(v,m.to[i],u));
      s.cam[5]+=arc*.85;
      if(m.alongBank){
        // Skim the outer bank, turn past the maple, then settle by the fire.
        s.cam[2]+=1.45*arc;
        s.cam[3]+=.273*arc;
        s.cam[4]-=.048*arc;
      }
      if(m.time===1){s.cam=m.to;s.flight=null;}
    }else if(s.tour&&(tourTime+=dt)>3.9)visit((s.place+1)%5);
    return true;
  }
  function describe(){
    const wet=weather[s.weather],where=walkerZ();
    return seasons[s.season]+'，'+light()+' '+clock()+'，'+wet+'，'+places[s.place]+
      (s.flight?'移镜':s.manual?'手动':'机位')+'，距离 '+s.cam[5].toFixed(1)+'，风力 '+Math.round(s.wind*100)+'%'+
      (seasonChange?'，换季中':s.season===3?'，屋顶和桥面积雪':s.season===0?'，花树盛开':'')+
      (cloudChange?'，天色渐变':'')+'，红衣行人'+(where<1.397?'在菜园':where>5.827?'在对岸':'在桥上')+
      (press?.dial?(press.dial.fine?'，分钟微调':'，全天调时'):'')+
      (s.tour?'，巡游中':'')+(s.hidden?'，面板已收起':'');
  }
  function attach(canvas,paint){
    function wheel(e){
      e.preventDefault();
      if(e.deltaY){view.key(e.deltaY>0?'-':'+',false,e);paint();}
    }
    canvas.addEventListener('wheel',wheel,{passive:false});
    return ()=>canvas.removeEventListener('wheel',wheel);
  }

  function makeWorld(renderer){
    const T=THREE,scene=new T.Scene(),camera=new T.PerspectiveCamera(36,2,.15,180);
    const vec=(x,y,z)=>new T.Vector3(x,y,z);
    let seed=943715;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const between=(a,b)=>mix(a,b,random()),pick=a=>a[Math.floor(random()*a.length)];
    const rgb=c=>[c>>16,(c>>8)&255,c&255];
    function shade(c,k){
      if(Array.isArray(c))return c.map(t=>shade(t,k));
      const [r,g,b]=rgb(c).map(n=>Math.min(255,Math.round(n*k)));
      return (r<<16)+(g<<8)+b;
    }
    const palette=c=>Array.isArray(c)?c:[c,c,c,c];

    const sun=new T.DirectionalLight(),hemi=new T.HemisphereLight(),firelight=new T.PointLight(0xff7c26,5,4.2),
      porch=new T.PointLight(0xffab5d,2.1,4.5);
    firelight.position.set(4.55,1.87,4.26);porch.position.set(-4.3,3.2,-2.36);
    scene.add(sun,hemi,firelight,porch);
    scene.fog=new T.Fog(0xffe6c6,25,66);
    // At low elevations the far hillside dissolves into the horizon. Keep
    // that colour at the equator and let the sky cool towards the zenith.
    const dome=new T.Mesh(new T.SphereGeometry(158,24,36),new T.MeshBasicMaterial({
      side:T.BackSide,vertexColors:true,depthWrite:false,fog:false
    }));
    const directions=dome.geometry.attributes.position;
    const skyColors=new T.BufferAttribute(new Float32Array(directions.count*3),3);
    dome.geometry.setAttribute('color',skyColors);
    dome.renderOrder=1;scene.add(dome);
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
    sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);
    Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:.8,far:90});
    sun.shadow.normalBias=.023;sun.shadow.bias=-.00022;sun.shadow.radius=2.8;
    const U={
      year:{value:new T.Vector4()},breeze:{value:0},gust:{value:0},lamps:{value:1},flow:{value:0},focusDepth:{value:35},
      rainfall:{value:0},wetSky:{value:new T.Color()}
    };
    // A material carries its four pigments. The same deformation is also applied
    // in the depth pass so the bare winter crowns cast branch-sized shadows.
    function deform(shader){
      Object.assign(shader.uniforms,U);
      shader.vertexShader=`
        uniform vec4 year;
        uniform float breeze, gust;
        attribute vec4 motion;
        `+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          #ifdef USE_INSTANCING
            transformed *= 1.0-motion.y*year.w;
            float phase=dot(instanceMatrix[3].xz,vec2(.54,.31))+breeze*1.4;
            transformed.x += motion.x*gust*(.75*sin(phase)+.25*sin(2.43*phase));
          #endif
        `);
    }
    function seasonMaterial(kind){
      const mat=new T.MeshLambertMaterial();
      mat.customProgramCacheKey=()=>'brook.'+kind;
      mat.onBeforeCompile=shader=>{
        deform(shader);
        shader.vertexShader=`
          attribute vec3 june, october, january;
          uniform float lamps;
          varying vec3 vEmber;
          varying vec3 vSite;
          `+shader.vertexShader.replace('#include <normal_vertex>',`
            #include <normal_vertex>
            vec3 tint=vColor.rgb*year.x+june*year.y+october*year.z+january*year.w;
            float facing=inverseTransformDirection(normalize(transformedNormal),viewMatrix).y;
            tint=mix(tint,vec3(.961,.976,1.),motion.w*year.w*smoothstep(.32,.76,facing));
            vColor.rgb=pow(tint,vec3(2.2));
            vEmber=vColor.rgb*motion.z*(motion.z>1.5 ? 1.0 : lamps);
          `).replace('#include <project_vertex>',`
            #ifdef USE_INSTANCING
              vSite=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
            #else
              vSite=(modelMatrix*vec4(transformed,1.)).xyz;
            #endif
            #include <project_vertex>
          `);
        shader.fragmentShader=`
          varying vec3 vEmber;
          varying vec3 vSite;
          uniform float flow, lamps, rainfall;
          `+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
            #include <emissivemap_fragment>
            totalEmissiveRadiance+=vEmber;
          `);
        // A whole tree shares a single visibility test. Fade only foreground
        // trees that intersect the sightline. Screen-door coverage avoids
        // translucent sorting seams between the branches in different batches.
        if(kind==='grove'){
          shader.vertexShader=`
            attribute vec4 treeBase;
            uniform float focusDepth;
            varying float vCover;
          `+shader.vertexShader.replace('#include <project_vertex>',`
            vec3 foot=(viewMatrix*vec4(treeBase.xyz,1.)).xyz;
            float front=focusDepth+foot.z;
            float edge=max(abs(foot.x),max(foot.y,-foot.y-viewMatrix[1].y*treeBase.w));
            float aperture=min(5.,focusDepth*.15+.55)*clamp(-foot.z/focusDepth,0.,1.)+.32*treeBase.w;
            float gate=mix(min(focusDepth,18.),focusDepth,smoothstep(.29,.55,edge/treeBase.w));
            float nearTree=smoothstep(max(2.,gate*.21),max(3.5,gate*.29),front);
            float side=abs(foot.x)*projectionMatrix[0][0]/max(.1,-foot.z);
            float fade=mix(1.52,.62,smoothstep(.55,.79,side));
            vCover=mix(1.,smoothstep(aperture,aperture+fade,edge),nearTree);
            #include <project_vertex>
          `);
          shader.fragmentShader='varying float vCover;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
            #include <clipping_planes_fragment>
            if(vCover < .999 && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))) >= vCover)discard;
          `);
        }
        if(kind==='meadow'){
          shader.vertexShader='attribute float basin; varying float vBasin;\n'+
            shader.vertexShader.replace('#include <begin_vertex>',`
              #include <begin_vertex>
              vBasin=basin;
            `);
          shader.fragmentShader='varying float vBasin; uniform vec3 wetSky;\n'+
            shader.fragmentShader.replace('#include <opaque_fragment>',`
              if(rainfall>0.){
                float hollow=smoothstep(.55,.74,vBasin+rainfall*.12);
                float graze=1.-abs(dot(normalize(vViewPosition),normal));
                float ripple=sin(dot(vSite.xz,vec2(4.,18.))+flow*3.);
                outgoingLight*=1.-.15*rainfall;
                outgoingLight=mix(outgoingLight,wetSky,hollow*rainfall*(.34+.42*graze+.043*ripple));
              }
              #include <opaque_fragment>
            `);
        }
        if(kind==='water')shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec2 uvw=vSite.xz;
          float waves=sin(dot(uvw,vec2(4.,-7.))-1.4*flow)+.5*sin(uvw.x*9.+uvw.y*16.-2.*flow);
          float lines=sin(dot(uvw,vec2(8.,-21.))+waves*2.7-flow*2.3);
          float sparkle=smoothstep(.95,1.,lines)*smoothstep(.75,1.4,waves);
          float gloss=pow(clamp(1.-abs(dot(normalize(vViewPosition),normal)),0.,1.),2.);
          float twilight=smoothstep(.55,1.12,lamps);
          outgoingLight*=.95+.075*waves+.045*lines;
          outgoingLight+=vec3(.55,.9,1.)*(.013+.09*gloss+.24*sparkle)*(1.-.72*twilight);
          float grey=dot(outgoingLight,vec3(.213,.715,.072));
          outgoingLight=mix(outgoingLight,vec3(.68,.77,.83)*grey,.52*rainfall);
          vec2 lightPos=vec2(3.474,8.381);
          vec2 reflected=mix(lightPos,cameraPosition.xz,1.735/(1.735+cameraPosition.y));
          float shimmer=1.-smoothstep(.0,.79,length(uvw-reflected+vec2(.09*lines,.14*waves)));
          outgoingLight+=vec3(.78,.363,.102)*twilight*shimmer*(.38+.236*lines+.114*waves);
          float lip=uvw.x+.64*(uvw.y-1.5)+.47;
          float rush=smoothstep(-7.12,-6.9,lip)*(1.-smoothstep(-6.48,-6.1,lip));
          float current=sin(uvw.y*28.-uvw.x*20.+waves)*.12+sin(lip*15.-flow*8.)*.16;
          outgoingLight+=vec3(.34,.79,.82)*(.55+current)*rush*(1.-.68*twilight);
          #include <opaque_fragment>
        `);
      };
      return mat;
    }
    const wood=seasonMaterial('wood'),water=seasonMaterial('water'),land=seasonMaterial('meadow'),grove=seasonMaterial('grove');
    land.vertexColors=water.vertexColors=true;
    const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
    depth.onBeforeCompile=deform;
    const glass=new T.MeshPhongMaterial({color:0xc9f9ff,transparent:true,opacity:.24,
      specular:0xffffff,shininess:22,depthWrite:false,side:T.DoubleSide});
    const still=[0,0,0,0],cap=[0,0,0,1],warm=[0,0,.92,0],flame=[0,0,2.4,0];
    const forms={
      plank:new T.BoxGeometry(),pane:new T.BoxGeometry(),
      pebble:new T.IcosahedronGeometry(1),round:new T.IcosahedronGeometry(1,1),
      bush:new T.DodecahedronGeometry(1),cone:new T.ConeGeometry(1,1,8),
      pole:new T.CylinderGeometry(1,1,1,9),stem:new T.CylinderGeometry(.76,1,1,6),
      tower:new T.CylinderGeometry(.91,1,1,16),rim:new T.TorusGeometry(1,.059,5,28),
      reed:new T.ConeGeometry(1,1,4)
    };
    const prism=new T.Shape();
    prism.moveTo(-.5,0);prism.lineTo(.5,0);prism.lineTo(0,1);prism.closePath();
    forms.gable=new T.ExtrudeGeometry(prism,{depth:1,bevelEnabled:false}).translate(0,0,-.5).rotateY(PI/2);
    // Offset rings let the flame fold back over itself as each tongue rises.
    const rim=[],skin=[];
    for(const [y,r,x] of [[-.5,.48,0],[-.32,1,0],[-.13,.91,-.17],[.08,.616,.176],[.28,.32,.038],[.5,.008,-.46]]){
      for(let j=0;j<7;j++){
        const a=tau*j/7,n=rim.length/3,m=j===6?n-6:n+1;
        rim.push(x+r*cos(a),y,r*sin(a));
        if(n>=7)skin.push(n-7,n,m-7,m-7,n,m);
      }
    }
    forms.fire=new T.BufferGeometry();
    forms.fire.setAttribute('position',new T.Float32BufferAttribute(rim,3));
    forms.fire.setIndex(skin);forms.fire.computeVertexNormals();
    // Instance batches are split only at an articulated joint or a material
    // change. Each roof tile and each spoke still has its own transform.
    const batches=new Map(),tmp=new T.Object3D();
    let base=new T.Matrix4(),parent=scene,treeBase;
    function put(form,c,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,motion=still){
      if(!batches.has(parent))batches.set(parent,new Map());
      const set=batches.get(parent);
      if(!set.has(form))set.set(form,[]);
      tmp.position.set(x,y,z);tmp.scale.set(sx,sy,sz);
      if(rx?.isQuaternion)tmp.quaternion.copy(rx);
      else tmp.rotation.set(rx,ry,rz,'YXZ');
      tmp.updateMatrix();
      set.get(form).push({matrix:new T.Matrix4().multiplyMatrices(base,tmp.matrix),c:palette(c),motion,treeBase});
    }
    function local(x,y,z,angle,fn){
      const old=base;
      base=new T.Matrix4().makeRotationY(angle).setPosition(x,y,z).premultiply(old);
      fn();base=old;
    }
    function joint(x,y,z,angle,fn){
      const old=base,root=parent,part=new T.Group();
      root.add(part);
      new T.Matrix4().makeRotationY(angle).setPosition(x,y,z).premultiply(old)
        .decompose(part.position,part.quaternion,part.scale);
      base=new T.Matrix4();parent=part;
      fn();base=old;parent=root;return part;
    }
    function colors(geometry,list,instanced=false){
      const Attr=instanced?T.InstancedBufferAttribute:T.BufferAttribute;
      ['color','june','october','january'].forEach((name,i)=>{
        if(i===0&&instanced)return;
        const data=new Uint8Array(list.length*3);
        list.forEach(({c},j)=>data.set(rgb(c[i]),j*3));
        geometry.setAttribute(name,new Attr(data,3,true));
      });
      const motion=new Float32Array(list.length*4);
      list.forEach((v,j)=>motion.set(v.motion||still,j*4));
      geometry.setAttribute('motion',new Attr(motion,4));
    }
    function assemble(){
      for(const [root,group] of batches)for(const [form,list] of group){
        const geom=forms[form].clone(),pane=form==='pane';
        if(!pane)colors(geom,list,true);
        if(root===forest)geom.setAttribute('treeBase',new T.InstancedBufferAttribute(
          new Float32Array(list.flatMap(p=>p.treeBase)),4));
        const mesh=new T.InstancedMesh(geom,pane?glass:root===forest?grove:wood,list.length),tone=new T.Color();
        list.forEach(({matrix,c},i)=>{
          mesh.setMatrixAt(i,matrix);
          if(!pane)mesh.setColorAt(i,tone.setRGB(...rgb(c[0]).map(b=>b/255)));
        });
        if(!pane){
          mesh.castShadow=form!=='reed'&&form!=='fire';mesh.receiveShadow=true;
          mesh.customDepthMaterial=depth;
        }
        root.add(mesh);
      }
      batches.clear();
    }
    function block(c,x,y,z,w,h,d,rx=0,ry=0,rz=0,m=cap){put('plank',c,x,y,z,w,h,d,rx,ry,rz,m);}
    function orb(c,x,y,z,rx,ry,rz,m=still){put('round',c,x,y,z,rx,ry,rz,0,random()*tau,0,m);}
    function rock(c,x,y,z,rx,ry,rz,m=cap){put('bush',c,x,y,z,rx,ry,rz,.09,random()*tau,.08,m);}
    function post(c,x,y,z,r,h,m=cap){put('pole',c,x,y,z,r,h,r,0,0,0,m);}
    function rod(c,a,b,r,m=cap,shape='stem'){
      const d=vec(...b).sub(vec(...a)),length=d.length();
      const rot=new T.Quaternion().setFromUnitVectors(vec(0,1,0),d.normalize());
      put(shape,c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,length,r,rot,0,0,m);
    }
    const oak=0x844732,beam=0x53302b,larch=0xb46a42,canvas=0xffecc9,ink=0x303743;
    const roofTiles=[0xea8463,0xdb7758,0xcf6850,0xf39777,0xe68459,0xd3694d];
    const stones=[0xbba58a,0xcbb69d,0xc2aa99,0xd6c6b0,0xac9787,0xbda993];
    const logs=[0x9a583b,0x985032,0xad6c42,0xba7349,0xc0814c];
    const meadow=[0xc4e78a,0xb0df7d,0xf4db86,0xf4f8ff];
    const needles=[0x569b70,0x47976c,0x418869,0xd7e9ef];
    const bark=0x754533;

    // Two bands share the same curved river edge. The shelf under the mill
    // drops into the lily pond. Paths, reeds and foundations all sample it.
    const streamX=x=>mix(4+.57*(x+4)+.44*sin(.61*x+2.6)-12*rampUp(-9,-17,x),
      7.79+.1*(x-4)+.47*sin(x*.386)+1.8*rampUp(13,25,x)*sin(x*.26),rampUp(3.1,7.3,x));
    const breadth=x=>1.54+1.06*Math.exp(-((x+.4)**2)/9)+.74*rampUp(6,14,x);
    const waterY=(x,z)=>.7*rampUp(-6.43,-6.94,x+.64*(z-1.5)+.47);
    const bank=(x,z)=>abs(z-streamX(x))-breadth(x);
    function height(x,z){
      const outside=rampUp(7.5,23,hypot(x,z)),edge=bank(x,z);
      const hills=outside*(1.9+1.55*sin(x*.28+z*.18)+.93*cos(z*.31)+.87*cos(x*.53-z*.19))
        +rampUp(21,46,hypot(x,z))*(3.3+1.1*cos(z*.27));
      const slope=1-.86*rampUp(8,15,z)*(1-rampUp(10,24,abs(x)));
      const shallows=z>streamX(x)?.585*rampUp(2.94,7.3,x)*(1-rampUp(1.43,5.74,edge)):0;
      const landY=1.07-shallows+hills*slope*rampUp(.94,8.5,edge)+.055*sin(x*1.6+z*.45)*outside;
      return mix(waterY(x,z)-.12,landY,rampUp(-.11,.88,edge));
    }
    const trees=[];
    function treeSpot(x,z,k,fir,pink=false){
      trees.push({x,y:height(x,z)-.06,z,k,fir,pink});
    }
    [
      [-14.14,1.46,1.18,1],[-12.6,4.35,.86,0,1],[-13.27,8.52,1.25,1],[-9.26,7.78,.85,0,1],
      [-13.06,-6.45,1.05,0],[-11.93,-10.52,1.23,1],[-8.63,-10.54,.9,0,1],
      [-5.15,-11.65,1.19,1],[-2.72,-13.21,.89,0],[.22,-9.41,.84,0,1],[2.43,-12.77,1.25,1],
      [3.51,-9.33,.81,0],[11.96,-8.84,1.11,1],[12.35,-12.05,.95,0],[10.83,-5.24,.88,0,1],
      [12.26,-1.97,1.17,1],[10.24,2.27,.85,0],[12.94,5.12,1.21,1],[13.8,1.47,.96,0,1],
      [7.36,3.36,.98,0,1],[.21,-4.53,.81,0,1],[-12.48,-2.14,.95,0],
      [-9.73,15.02,1.05,0,1],[15.65,5.44,1.09,0],[14.36,-6.78,1.22,1],
      [15.96,24.55,.88,1],[6.22,11.46,.817,0,1],[18.16,19.36,1.08,0],
      [-11.23,22.69,.872,1],[-9.26,27.23,.824,0,1],[6.26,26.99,.896,0],[8.49,25.08,.844,1]
    ].forEach(a=>treeSpot(...a));
    for(let i=-9;i<=9;i++)for(let j=-10;j<=9;j++){
      const x=i*3.83+between(-1.14,1.14),z=j*3.55+between(-1.07,1.07);
      if(bank(x,z)<2||x>-14&&x<14&&z>-15&&z<11||random()<.28)continue;
      if(z>8&&x>-14&&x<20||trees.some(t=>hypot(t.x-x,t.z-z)<2.78))continue;
      treeSpot(x,z,between(.71,1.13),random()<.43,random()<.32);
    }
    const xs=[-78,-55,-43,-35,-30,-26,-22,-19,-17];
    for(let i=-64;i<=64;i++){
      xs.push(i/4);
      if(i>=-32&&i<-22)xs.push(i/4+.125);
    }
    xs.push(17,19,22,26,30,35,43,55,78);
    function grid(rows,evaluate,material,reverse=false){
      const points=[],indices=[],paints=[],basins=[],step=rows.length;
      xs.forEach((x,i)=>rows.forEach((row,j)=>{
        const [y,z,c,basin]=evaluate(x,row,i,j);
        points.push(x,y,z);paints.push({c});
        if(material===land)basins.push(basin);
        if(!i||!j)return;
        const n=i*step+j;
        indices.push(n-step-1,n-step,n-1,n-1,n-step,n);
      }));
      if(reverse)indices.reverse();
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
      if(basins.length)geometry.setAttribute('basin',new T.Float32BufferAttribute(basins,1));
      geometry.setIndex(indices);geometry.computeVertexNormals();colors(geometry,paints);
      const mesh=new T.Mesh(geometry,material);
      mesh.receiveShadow=true;scene.add(mesh);
    }
    const rows=[-.2,.06,.24,.43,.65,.87,1.17];
    for(let i=1.5;i<17;i+=.42)rows.push(i);
    rows.push(18,19,20,22,24,27,30,33,36,41,46,54,64,78,96,132);
    for(const sign of [-1,1])grid(rows,(x,e)=>{
      const z=streamX(x)+sign*(breadth(x)+e+between(-.04,.04));
      const y=height(x,z)+(e<.94?between(-.036,.036):0);
      let tint=meadow;
      if(e<.6)tint=e<.22?[0xa18b69,0x927c5d,0xa9835e,0x9ea5b8]:[0xdab784,0xc5ac78,0xe3b475,0xe0e7f2];
      else if(e<.86)tint=[0xb9cb63,0x98b755,0xeaba61,0xf2f7ff];
      else if((abs(x+4.55)<.75&&z<7&&z>-3)||
        (x>-6.7&&x<5.4&&abs(z+.94-.15*x)<.64)||
        (x>2.65&&x<4.2&&z>-.95&&z<5.4)||hypot(x-4.72,z-4.21)<1.3)tint=[0xeed294,0xe8c784,0xedc281,0xe0e9f2];
      let k=.994+.025*sin(x*1.6+z*.46)+.031*sin(x*.53-z*.26)+between(-.015,.015);
      if(e<.88)k*=.74+.28*rampUp(0,.82,e);
      for(const tree of trees){
        const dx=tree.x-x,dz=tree.z-z;
        if(abs(dx)<1.6&&abs(dz)<1.6)k*=.71+.29*rampUp(0,1.44,(dx*dx+dz*dz)/(tree.k*tree.k));
      }
      // Wet patches follow low, flat ground beside the stream. Keep them
      // fixed in world space while the camera or the rainfall changes.
      const basin=(.29+.26*sin(1.33*x+.56*z)+.27*cos(2.26*z-.67*x)+.13*sin(3.43*x-1.6*z))*
        rampUp(.59,1.25,e)*(1-rampUp(4.5,9,e))*(1-rampUp(1.13,1.77,y));
      return [y,z,shade(tint,k),basin];
    },land,sign===-1);
    grid(Array.from({length:17},(_,i)=>(i-8)/8),(x,t)=>{
      const z=streamX(x)+t*(breadth(x)+.16);
      const waves=.985+.055*sin(x*4.38+z*2.7)+between(-.04,.04);
      const waterTone=[0x529eaa,0x438f9a,0x659199,0x819fb7];
      return [waterY(x,z)+.008*sin(x*4+z*2),z,shade(waterTone,waves*(.79+.24*t*t))];
    },water);
    function foliage({x,y,z,k,fir,pink}){
      const h=k*between(2.01,2.44),stemColor=shade(bark,between(.76,1.11));
      put('stem',stemColor,x,y+h*.52,z,.175*k,h*1.12,.186*k);
      for(let j=0;j<3;j++){
        const a=j*2.09;
        rod(stemColor,[x+cos(a)*k*.36,y+.035,z+sin(a)*k*.36],[x,y+k*.58,z],k*.11);
      }
      if(fir){
        const col=shade(needles,between(.9,1.14));
        for(let j=0;j<3;j++){
          const r=k*(1.27-j*.26),center=y+k*(2.15+j*1.03);
          put('cone',shade(col,.87+j*.085),x,center,z,r,k*(2.25-j*.15),r,0,j*.57,0,[.016+j*.018,0,0,.68]);
        }
      }else{
        const tint=[pink?0xffc7df:pick([0x99cc68,0x9ed275,0xc7e67a]),
          pick([0x6aba59,0x7dc86b,0x92ce58,0x63b671]),pick([0xef794f,0xf3b24d,0xf8c764,0xf89155,0xeb6042]),0xe5eff8];
        const phase=random()*tau;
        for(let j=0;j<6;j++){
          const a=phase+j*tau/5,r=j===5?0:between(.63,.9)*k;
          const cx=x+cos(a)*r,cz=z+sin(a)*r,cy=y+h+k*(j===5?1.06:between(.12,.58));
          const size=(j===5?1.034:between(.736,.972))*k;
          rod(stemColor,[x,y+h*.65,z],[cx,cy,cz],k*.085);
          put('bush',shade(tint,between(.93,1.06)+(j===5?.04:0)),cx,cy,cz,size,size*.78,size*.92,
            between(-.33,.33),random()*tau,between(-.24,.24),[.055,.79,0,0]);
        }
      }
    }
    const forest=joint(0,0,0,0,()=>{
      for(const tree of trees){
        treeBase=[tree.x,tree.y,tree.z,tree.k*(tree.fir?5.18:4.13)];
        foliage(tree);
      }
      treeBase=null;
    });
    function tuft(x,z,k){
      const y=height(x,z);
      const palette=[0x86bd42,0x6ba23b,0xcd903b,0xacb9ce];
      for(let i=-1;i<2;i++){
        put('reed',shade(palette,between(.86,1.17)),x+i*.075*k,y+.112*k,z+random()*.08,
          .045*k,between(.22,.38)*k,.036*k,between(-.3,.3),0,-i*.34,[.37,.59,0,0]);
      }
    }
    for(const [near,far,count] of [[-23,19,1640],[19,35,310]])for(let i=0;i<count;i++){
      const x=between(-21,21),z=between(near,far);
      if(bank(x,z)<.71||x>-10.8&&x<7.2&&z>-9.4&&z<5.6)continue;
      if(i%11===0){
        const k=between(.23,.52);
        rock([0x96bf58,0x76ad47,0xe7a542,0xebeff6],x,height(x,z)+.1,z,k,k*.73,k*1.12);
      }else tuft(x,z,between(.48,1.3));
      if(i%7===0){
        const c=pick([0xff8461,0xfffcf6,0xc3a3ff,0xfb718b,0xffcc37]);
        for(let j=0;j<3;j++){
          const a=x+between(-.32,.32),b=z+between(-.32,.32),y=height(a,b)+between(.13,.25);
          put('reed',0x719943,a,y-.1,b,.02,.28,.02,0,0,0,[0,.9,0,0]);
          put('pebble',c,a,y,b,.085,.064,.083,0,j,0,[.29,.94,0,0]);
        }
      }
    }
    for(let i=0;i<186;i++){
      const x=between(-14,18),z=streamX(x)+pick([-1,1])*(breadth(x)+between(-.33,.85));
      if(abs(x+4.55)<.91||abs(x+6.82)<.6||abs(x-2.23)<1.26)continue;
      const r=between(.085,.42),y=Math.max(height(x,z),waterY(x,z));
      rock(pick(stones),x,y,z,r,r*between(.56,1.08),r*.84);
    }
    for(let i=0;i<44;i++){
      const x=between(-5.8,11),z=streamX(x)+pick([-1,1])*(breadth(x)-between(.11,.47));
      if(abs(x+4.55)<.84||abs(x-2.35)<1.09)continue;
      for(let j=0;j<7;j++){
        const h=between(.33,.9),dx=between(-.18,.18),dz=between(-.13,.13);
        put('reed',[0x9bc867,0x82ab54,0xe3b24d,0xe1ddcd],x+dx,h*.5,z+dz,.032,h,.028,0,0,-dx,[.38,.22,0,0]);
        if(j===0)rod(0x9c5d31,[x+dx,h-.065,z+dz],[x+dx,h+.12,z+dz],.034);
      }
    }

    // Masonry bonds turn each corner. Staggered clay tiles follow both
    // sloping rafters, with individual ridge caps and a continuous snow coat.
    function masonry(x,y,z,w,h,d,courses,unit=.49,colors=stones){
      const rise=h/courses;
      block(0x786357,x,y+h/2,z,w-.046,h-.015,d-.046);
      for(let j=0;j<courses;j++){
        const level=y+(j+.5)*rise;
        for(const [length,side] of [[w,0],[d,1]]){
          const n=Math.max(1,Math.round(length/unit)),advance=length/n,start=j%2?-.5:0;
          for(let k=start;k<n;k++){
            const l=Math.max(0,k),r=Math.min(n,k+1),len=advance*(r-l)-.021;
            const offset=((l+r)*.5-n*.5)*advance;
            for(const sign of [-1,1]){
              const c=pick(colors);
              if(side)block(c,x+sign*(w/2-.038),level,z+offset,.08,rise-.018,len);
              else block(c,x+offset,level,z+sign*(d/2-.038),len,rise-.018,.08);
            }
          }
        }
      }
    }
    function roof(x,y,z,w,d,r,unit=.46){
      const slope=Math.atan2(r,d/2),span=hypot(d/2,r);
      const n=Math.ceil(w/unit),rows=Math.ceil(span/(unit*.63)),rise=span/rows;
      for(const sign of [-1,1]){
        block(0x87372c,x,y+r*.5,z+sign*d*.25,w,.116,span,sign*slope);
        for(let j=0;j<rows;j++){
          const offset=(j+.5)*rise;
          for(let k=j%2?-.5:0;k<n;k++){
            const l=Math.max(0,k),u=Math.min(n,k+1),width=(u-l)*w/n;
            block(pick(roofTiles),x+((l+u)/n-1)*w*.5,y+r-offset*sin(slope)+.091,
              z+sign*(offset*cos(slope)+.048),width-.03,.091,rise-.024,sign*(slope+.066));
          }
        }
        block(beam,x,y-.048,z+sign*(d*.5-.03),w+.035,.131,.118);
        for(const end of [-1,1])block(0xaa4b34,x+end*(w/2-.04),y+r/2-.027,
          z+sign*d/4,.125,.18,span+.036,sign*slope);
      }
      for(let j=0;j<n;j++)
        put('pole',pick(roofTiles),x+((j+.5)/n-.5)*w,y+r+.096,z,.115,w/n-.012,.115,0,0,PI/2,cap);
    }
    function windowBox(x,y,z,w,h,pantry=false,flowers=false){
      const trim=.055,head=h*.5+.048;
      block(beam,x,y,z,w+.14,h+.14,.105);
      block(0xffbf55,x,y,z+.059,w,h,.027,0,0,0,warm);
      block(0xffde82,x,y+h*.23,z+.076,w-.024,h*.46,.018,0,0,0,warm);
      block(beam,x,y,z+.103,trim,h,.047);
      block(beam,x,y,z+.104,w,trim,.048);
      for(const sign of [-1,1]){
        block(oak,x,y+sign*head,z+.065,w+.22,.076,.16);
        if(pantry){
          const offset=x+sign*(w*.64+.12);
          block(0x497e78,offset,y,z+.067,w*.25,h+.058,.075);
          for(let i=0;i<5;i++)block(0x60988a,offset,y+(i-2)*h/6,z+.111,w*.224,.051,.041,.19);
        }
      }
      if(flowers){
        block(0x9c5330,x,y-head-.023,z+.168,w+.14,.17,.235);
        block(larch,x,y-head+.072,z+.178,w+.183,.043,.258);
        for(let i=0;i<6;i++){
          const u=x+w*(i/6-.42);
          rock(0x598343,u,y-head+.117,z+.228,.123,.075,.126);
          orb(pick([0xff8465,0xf5a1a5,0xffdb65,0xfff0da]),u,y-head+between(.14,.24),z+.235,.075,.078,.073,[0,.82,0,0]);
        }
      }
    }
    const haloMap=radialMap(true);
    const haloMaterial=new T.SpriteMaterial({map:haloMap,color:0xffaf52,transparent:true,
      blending:T.AdditiveBlending,depthWrite:false});
    function lantern(x,y,z,r=.1){
      post(ink,x,y-r*1.35,z,r*1.12,r*.39);
      post(0xffdc87,x,y,z,r,r*2.35,warm);
      put('cone',ink,x,y+r*1.55,z,r*1.5,r*1.09,r*1.5);
      post(ink,x,y+r*2.36,z,r*.17,r*.93);
      const halo=new T.Sprite(haloMaterial);
      halo.position.set(x,y,z).applyMatrix4(base);
      halo.scale.set(r*14,r*14,1);parent.add(halo);
    }
    function lampPost(x,y,z){
      post(beam,x,y+.74,z,.052,1.52);
      block(beam,x+.165,y+1.49,z,.47,.074,.082);
      lantern(x+.346,y+1.22,z,.092);
    }
    function barrel(x,y,z,k=1){
      post(oak,x,y+.27*k,z,.227*k,.51*k);
      post(larch,x,y+.27*k,z,.24*k,.35*k);
      for(const d of [.118,.412])post(0x585059,x,y+k*d,z,.249*k,k*.042);
      post(0xd49356,x,y+.535*k,z,.207*k,.034*k);
    }
    function steps(x,y,z,w,n,h,d){
      for(let j=0;j<n;j++){
        const rise=h*(n-j)/n;
        block(pick(stones),x,y+rise*.5,z+(j+.5)*d,w,rise,d+.016);
        block(0xd9c4a4,x,y+rise,z+(j+.5)*d,w+.075,.048,d+.031);
      }
    }
    // Farmhouse and bakery. The ridge, porch and dormer stay legible in the
    // close lens without changing models.
    local(-4.55,0,-5.4,0,()=>{
      masonry(0,1.0,.23,5.75,.93,5.29,4,.67);
      steps(.17,1.055,2.875,1.61,5,.88,.29);
      masonry(0,1.93,0,4.7,1.42,3.8,6,.61);
      block(0xffebc8,0,4.056,0,4.69,1.45,3.78);
      put('gable',canvas,0,4.74,0,4.68,1.39,3.8);
      for(const y of [2.03,3.35,4.74])block(beam,0,y,0,4.84,.132,3.94);
      for(const sign of [-1,1]){
        for(const x of [-2.32,-.69,.75,2.32])block(beam,x,4.04,sign*1.923,.118,1.36,.1);
        for(const z of [-1.84,-.74,.74,1.84])block(beam,sign*2.36,4.04,z,.104,1.36,.119);
        local(sign*2.353,0,0,sign*PI/2,()=>{
          windowBox(0,2.64,.015,.785,.77,true,true);
          windowBox(0,4.066,.015,.73,.752,true);
          windowBox(0,5.225,.015,.48,.52);
          for(const j of [-1,1])block(beam,j*.934,5.037,.029,.095,.85,.088,0,0,-j*.76);
        });
      }
      windowBox(-1.47,2.688,1.926,.788,.718,true,true);
      windowBox(1.61,2.688,1.926,.684,.718,false,true);
      for(const x of [-1.53,1.48])windowBox(x,4.08,1.93,.78,.721,true,true);
      windowBox(.039,4.066,1.937,.461,.601);
      block(beam,.171,2.602,1.965,.977,1.388,.165);
      for(let j=0;j<5;j++)block(pick(logs),-.138+j*.156,2.58,2.065,.149,1.29,.067);
      windowBox(.172,2.89,2.112,.434,.375);
      orb(0xfac156,.455,2.515,2.16,.045,.045,.045);
      for(let j=0;j<8;j++)block(pick(logs),.17,1.977,2.12+j*.111,1.659,.09,.102);
      for(const sign of [-1,1]){
        const x=.17+sign*.833;
        block(beam,x,2.747,2.95,.116,1.656,.124);
        block(oak,x,2.424,2.48,.112,.096,1.057);
        for(let j=0;j<3;j++)block(oak,x,2.2,2.267+j*.239,.049,.4,.055);
      }
      roof(.17,3.393,2.51,2.19,1.62,.28,.293);
      lantern(1.167,3.119,2.832,.085);
      roof(0,4.68,0,5.26,4.334,1.581,.451);
      local(-.861,0,1.34,-PI/2,()=>{
        block(canvas,0,5.526,0,1.094,.656,1.035);
        put('gable',canvas,0,5.837,0,1.094,.409,1.055);
        local(.546,0,0,PI/2,()=>windowBox(0,5.64,0,.573,.476));
        roof(-.024,5.81,0,1.445,1.31,.506,.312);
      });
      masonry(1.25,5.54,-.411,.605,1.446,.599,6,.297,[0xb25037,0x96412f,0xbd5f40]);
      block(beam,1.25,7.011,-.411,.794,.137,.75);
      for(const sign of [-1,1])post(0xbc5c42,1.25+.147*sign,7.159,-.411,.116,.242);
      for(const sign of [-1,1]){
        if(sign===-1)barrel(-2.58,1.937,2.23);
        for(let j=0;j<3;j++)block(pick(stones),sign*2.741,2.075,2.297-j*.594,.266,.27,.557);
      }
    });
    function fence(x,z,n,span,angle){
      local(x,0,z,angle,()=>{
        for(let i=0;i<=n;i++){
          const u=i*span;
          block(oak,u,1.421,0,.12,.868,.125);
          block(larch,u,1.855,0,.156,.085,.164);
          if(i)for(const y of [1.341,1.653])block(larch,u-span*.5,y,0,span,.121,.076);
        }
      });
    }
    local(-9.28,1.071,-6.98,-.048,()=>{
      masonry(0,0,0,3.412,.36,3.51,2);
      block(0xa73529,0,1.209,0,3.39,1.76,3.46);
      put('gable',0xd74839,0,2.044,0,3.362,1.093,3.46);
      for(let j=0;j<16;j++)block(pick([0xc7402e,0xd94737,0xd84133]),(j-7.5)*.208,1.222,1.751,.194,1.761,.076);
      for(const x of [-1.578,-.831,.831,1.578])block(canvas,x,1.159,1.827,.123,1.895,.108);
      block(canvas,0,1.968,1.83,3.394,.138,.101);
      for(const j of [-1,1])block(canvas,0,1.111,1.833,.104,2.095,.084,0,0,j*.776);
      roof(0,2.018,0,3.793,3.829,1.236);
      for(const [x,y,z] of [[-1.42,.258,2.342],[-.64,.232,2.36],[-1.092,.651,2.438]]){
        block(0xe4ab40,x,y,z,.715,.448,.549);
        for(const sign of [-1,1])block(0xa66532,x+sign*.199,y,z,.041,.456,.555);
      }
    });
    fence(-11.89,-4.114,3,1.338,0);
    fence(-12.172,-7.011,2,1.096,-1.37);

    let wheel,sails;
    local(-10.07,0,-.238,-.181,()=>{
      masonry(0,.224,0,3.407,1.916,3.011,7,.607);
      for(let j=0;j<7;j++)block(pick(logs),0,2.214+j*.18,0,3.408,.17,3.032);
      put('gable',oak,0,3.411,0,3.415,1.16,3.034);
      for(const x of [-1.648,1.648])block(beam,x,2.736,1.493,.142,1.287,.139);
      windowBox(-.482,2.735,1.532,.698,.602,true);
      windowBox(.671,2.735,1.532,.584,.602);
      local(1.715,0,-.218,PI/2,()=>windowBox(.031,2.872,0,.625,.559));
      roof(0,3.382,0,3.808,3.429,1.328,.425);
      block(beam,1.883,1.723,.758,1.15,.187,.219);
      wheel=joint(1.997,1.723,.758,PI/2,()=>{
        for(const z of [-.282,.282]){
          put('rim',beam,0,0,z,1.09,1.09,1.09);
          for(let j=0;j<4;j++)block(0x743c29,0,0,z,.096,2.149,.122,0,0,j*PI/4,still);
        }
        for(let j=0;j<16;j++){
          const a=j*tau/16;
          block(pick(logs),1.107*cos(a),1.107*sin(a),0,.265,.074,.656,0,0,a,still);
          if(j%2===0)put('pole',0xc08d50,1.07*cos(a),1.07*sin(a),.348,.042,.037,.042,PI/2);
        }
        put('pole',beam,0,0,.05,.195,.917,.195,PI/2);
        put('pole',0xe8a347,0,0,.53,.127,.069,.127,PI/2);
      });
      barrel(2.332,1.076,-.972,.87);
    });
    for(let i=0;i<6;i++){
      const z=-.856+i*.407;
      put('pole',pick(stones),-4.54+sin(i*1.77)*.062,1.089,z,.394,.071,.213,0,.139*cos(i),0,cap);
    }
    local(-5.677,1.061,.107,0,()=>{
      for(let i=0;i<4;i++)for(let j=0;j<8;j++){
        const a=tau*(j+i%2*.5)/8,r=i===3?.449:.426;
        block(pick(stones),sin(a)*r,.062+.134*i,cos(a)*r,.354,.125,i===3?.199:.14,0,a);
      }
      post(0x406571,0,.49,0,.362,.024);
      for(const x of [-.446,.446])block(oak,x,.936,0,.11,1.26,.125);
      put('pole',larch,0,1.139,0,.075,1.315,.075,0,0,PI/2);
      post(beam,0,.806,0,.013,.611);
      roof(0,1.367,0,1.43,1.265,.393,.231);
    });
    local(8.15,0,-11.65,.161,()=>{
      masonry(0,1,0,3.75,.777,3.693,3,.632);
      steps(0,1.039,1.845,1.338,4,.722,.298);
      put('tower',0xb7a090,0,2.637,0,1.557,1.82,1.557);
      for(let j=0;j<6;j++)for(let i=0;i<14;i++){
        const a=tau*(i+j%2*.5)/14,r=1.453-j*.0216;
        block(pick(stones),r*sin(a),1.931+.294*j,r*cos(a),r*.451,.273,.173,0,a);
      }
      for(let i=0;i<12;i++){
        const r=1.443-.042*i;
        post(pick(logs),0,3.632+i*.24,0,r,.228);
      }
      for(const [y,r] of [[3.5,1.48],[4.12,1.389],[5.16,1.189],[6.36,1.015]])
        post(beam,0,y,0,r,.105);
      block(beam,0,2.473,1.518,1.038,1.388,.176);
      block(oak,0,2.448,1.626,.849,1.34,.067);
      windowBox(0,2.748,1.687,.432,.368);
      for(const a of [-1.04,.46,1.77])local(0,0,0,a,()=>windowBox(0,4.282,1.292,.476,.676));
      for(let j=0;j<6;j++)post(pick(roofTiles),0,6.499+j*.187,0,1.215-j*.195,.251);
      put('cone',0xc74f32,0,7.02,0,1.206,1.339,1.206,0,0,0,cap);
      rod(beam,[-1.025,5.25,-.458],[-2.465,1.06,-.884],.095);
      rod(beam,[0,5.871,.84],[0,5.871,1.737],.18);
      sails=joint(0,5.871,1.687,0,()=>{
        for(let j=0;j<4;j++){
          const a=j*PI/2;
          const part=(c,x,y,w,h,d,z=0)=>block(c,x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z,w,h,d,0,0,a,still);
          part(beam,0,1.332,.096,2.73,.125);
          part(0xf8e7bf,.263,1.772,.528,1.758,.05,-.067);
          part(0xd95332,.265,2.437,.53,.174,.058,-.068);
          part(oak,.552,1.771,.054,1.858,.084);
          part(oak,.267,1.771,.035,1.795,.066);
          for(let k=0;k<8;k++)part(oak,.271,.892+k*.252,.625,.04,.084);
        }
        put('pole',beam,0,0,.048,.25,.395,.25,PI/2);
        orb(0xeea643,0,0,.254,.146,.146,.082);
      });
    });
    function sprout(x,y,z,c,k=1){
      for(const sign of [-1,1])put('pebble',0x719440,x+.075*sign*k,y+.134*k,z,
        .147*k,.078*k,.115*k,0,0,sign*.644,[.11,.75,0,0]);
      put('bush',c,x,y+.122*k,z,.118*k,.113*k,.104*k,0,random()*tau,0,[0,.47,0,.66]);
      put('reed',0x548742,x,y+.259*k,z,.062*k,.17*k,.053*k,0,0,-.34,[.16,.83,0,0]);
    }
    function sunflower(x,z,h){
      const y=height(x,z);
      post([0x60994e,0x60994e,0x79a857,0x8c9d69],x,y+h*.5,z,.034,h,still);
      for(const sign of [-1,1])put('pebble',[0x6da44b,0x6da44b,0x8eab44,0xb1b870],x+.092*sign,y+h*.571,z,
        .142,.072,.077,0,0,sign*.645,[.31,.31,0,.91]);
      for(let j=0;j<9;j++){
        const a=tau*j/9;
        put('pebble',[0xffca33,0xffca33,0xffca33,0xffda73],x+cos(a)*.169,y+h+sin(a)*.169,z,
          .112,.066,.059,0,0,a,[.21,.17,0,.91]);
      }
      put('pole',0x743a2a,x,y+h,z+.024,.128,.081,.128,PI/2,0,0,[.11,.12,0,1]);
    }
    local(5.347,1.353,-4.315,-.065,()=>{
      masonry(0,-.33,0,4.874,.505,3.613,3,.581);
      const width=2.302,z1=1.679,angle=Math.atan2(.796,width*.5);
      for(const x of [-width*.5,width*.5]){
        for(const sign of [-1,1]){
          const side=x+sign*width*.5;
          put('pane',0xffffff,side,.984,0,.015,1.63,z1*2);
          put('pane',0xffffff,x+sign*width*.25,2.186,0,1.4,.015,z1*2,0,0,-angle*sign);
          put('pane',0xffffff,x,.972,z1*sign,width,1.63,.016);
          for(const y of [.196,.918,1.797]){
            block(ink,side,y,0,.066,.072,z1*2+.046);
            block(ink,x,y,sign*z1,width,.074,.065);
          }
          for(let j=-1;j<2;j++)block(ink,x+j*.542,.971,z1*sign,.051,1.638,.059);
          const u=x+sign*.515;
          block(oak,u,.27,0,.761,.211,2.86);
          for(let j=-3;j<=3;j++)sprout(u,.39,j*.399,0xe66b43,1.52);
        }
        for(let j=0;j<5;j++){
          const z=z1*(j*.5-1);
          for(const sign of [-1,1]){
            block(ink,x+sign*width*.5,.989,z,.075,1.649,.068);
            block(ink,x+sign*width*.25,2.193,z,1.45,.071,.074,0,0,-sign*angle);
          }
        }
        block(ink,x,2.596,0,.086,.084,z1*2+.074);
        lantern(x,2.103,.045,.086);
      }
    });
    steps(4.202,1.069,-2.588,1.334,2,.435,.346);
    masonry(.045,.65,2.249,5.866,.71,.292,4,.433);
    for(let i=0;i<14;i++)block(0xd8c6b0,(i-6.5)*.417+.045,1.406,2.248,.4,.083,.392);
    for(const [x,z,crop] of [[-1.742,.135,0xf39131],[.045,.402,0x93bd4d],[1.864,.734,0xe97238]]){
      block(0x744431,x,1.182,z,1.582,.182,2.22);
      for(const sign of [-1,1]){
        block(larch,x+sign*.788,1.218,z,.077,.231,2.26);
        block(larch,x,1.218,z+sign*1.107,1.607,.231,.083);
      }
      for(let i=-1;i<=1;i++)for(let j=-2;j<=2;j++)
        sprout(x+i*.486,1.279,z+j*.42,crop,between(1.04,1.32));
    }
    for(const [x,z] of [[1.38,-.784],[-2.174,-1.778],[6.586,1.191],[2.99,.186]]){
      for(let j=-1;j<=1;j++)sunflower(x+j*.354,z+.114*j,between(.84,1.243));
    }
    fence(6.654,-.243,3,1.159,-.146);
    fence(10.27,.45,2,1.349,.994);

    // The bridge deck is the walking surface, including during spring thaw.
    const bridge=z=>1.118+.327*sin(PI*clamp((z-1.397)/4.43,0,1));
    const footpath=z=>mix(height(-4.55,z),bridge(z),rampUp(1.14,1.397,z)*(1-rampUp(5.827,6.15,z)));
    for(const z of [1.507,5.697])masonry(-4.55,.026,z,1.678,1.035,.614,5,.424);
    for(let i=0;i<20;i++){
      const z=1.397+(i+.5)*4.43/20;
      const slope=Math.atan((bridge(z-.109)-bridge(z+.109))/.218);
      block(pick(logs),-4.55,bridge(z)-.062,z,1.486,.124,.216,slope);
      for(const sign of [-1,1]){
        block(beam,-4.55+sign*.546,bridge(z)-.187,z,.122,.151,.239,slope);
        post(ink,-4.55+sign*.527,bridge(z)+.006,z,.018,.024);
      }
    }
    for(const x of [-5.214,-3.886]){
      for(let j=0;j<=6;j++){
        const z=1.397+4.43*j/6,d=4.43/6,y=bridge(z);
        block(beam,x,y+.347,z,.085,.777,.086);
        block(larch,x,y+.75,z,.12,.068,.126);
        if(j){
          const h=bridge(z-d);
          block(oak,x,(y+h)/2+.686,z-d/2,.095,.102,hypot(d,y-h)+.012,Math.atan((h-y)/d));
          rod(0x92623d,[x,h+.33,z-d],[x,y+.33,z],.024);
        }
      }
    }
    lampPost(-3.576,1.065,1.537);
    const dockX=2.283;
    for(let i=0;i<10;i++)block(pick(logs),dockX,.466,6.973+i*.221,2.279,.104,.211);
    for(const x of [dockX-1.027,dockX+1.027])for(const z of [7.017,8.033,8.864]){
      post(beam,x,.342,z,.086,1.025);
      post(larch,x,.873,z,.102,.056);
      post(0xdcb77c,x,.81,z,.098,.033);
    }
    for(let i=0;i<7;i++)block(pick(logs),dockX,.519+i*.088,9.102+i*.184,1.29,.109,.18);
    lampPost(3.128,.515,8.381);barrel(2.893,.527,7.23,.879);
    block(oak,1.736,.872,7.412,.857,.102,.347);
    for(const x of [1.402,2.081])block(beam,x,.692,7.412,.088,.366,.241);
    for(let j=0;j<18;j++){
      const x=between(-3.56,1.14),z=streamX(x)+between(-1.43,1.32);
      const r=between(.111,.235);
      post(pick([0x6da847,0x93bd47,0xb7cd47]),x,.031,z,r,.038,[0,.36,0,.62]);
      if(j%4===0){
        for(let i=0;i<5;i++){
          const a=tau*i/5;
          put('pebble',0xffb3bc,x+.069*cos(a),.1,z+.069*sin(a),.077,.075,.051,0,-a,.39,[0,.94,0,0]);
        }
        orb(0xffc143,x,.132,z,.055,.041,.046,[0,.96,0,0]);
      }
    }
    // Narrow strands turn white as they leave the raised shelf at the wheel.
    // The inclined ledge faces both the mill lens and the bridge.
    for(let j=0;j<19;j++){
      const z=.989+j*.08,x=-7.4-.64*(z-1.5),curl=.052*sin(j*2.38);
      const a=[x+.36*curl,.705+.21*curl,z],b=[x+.481+curl,.06-.48*curl,z+.307];
      rod(pick([0x8dd3db,0x69c2d0,0x55a8bc,0x9adde0]),a,b,.057+.13*curl,still,'pole');
      orb(pick([0xc3ebee,0x90d3d9,0xdeeef1]),b[0]+.052,.049,b[2]+.057,
        between(.102,.166),between(.076,.124),between(.088,.199));
    }
    // Camp and visitors. Cut faces are capped with smaller concentric discs.
    function seat(x,z,angle,length){
      local(x,1.294,z,angle,()=>{
        put('pole',0xa35b37,0,0,0,.223,length,.223,0,0,PI/2,cap);
        for(let i=1;i<8;i++){
          const x=length*(i/8-.5);
          put('pole',0x773c2a,x,0,0,.227,.018,.227,0,0,PI/2,cap);
          put('pole',larch,x+.015,0,0,.227,.012,.227,0,0,PI/2,cap);
        }
        for(const sign of [-1,1]){
          for(let j=0;j<3;j++)put('pole',[0xe7a454,0xbe793c,0xf2bc73][j],
            sign*(length/2+.011*j),0,0,.19-.054*j,.024,.19-.054*j,0,0,PI/2);
          post(beam,sign*length*.33,-.176,0,.119,.201);
        }
      });
    }
    seat(3.338,4.217,1.032,1.893);
    seat(6.139,4.719,-1.167,1.688);
    for(const [x,z,r] of [[6.734,5.32,.361],[5.661,3.349,.214],[5.882,3.28,.281],[2.67,4.889,.232]]){
      rock(pick(stones),x,1.083,z,r,r*.726,r*.886);
      tuft(x+.192,z-.094,1.032);
    }
    for(const [x,z,r] of [[6.95,5.259,.492],[7.37,5.39,.403],[2.33,4.661,.372],[7.76,3.471,.52]]){
      rock([0x96bf58,0x76ad47,0xe7a542,0xebeff6],x,1.152,z,r,r*.727,r*1.039);
      tuft(x-.19,z+.27,1.054);
    }
    const flames=[];
    local(4.72,1.072,4.21,0,()=>{
      post(0x745144,0,.038,0,.72,.066,still);
      for(let j=0;j<13;j++){
        const a=tau*j/13;
        rock(pick(stones),.697*cos(a),.144,.697*sin(a),.243,between(.174,.236),.232);
      }
      for(let j=0;j<7;j++){
        const a=tau*j/7;
        rod(0x723226,[.471*cos(a),.091,.471*sin(a)],[.239*cos(a),.473,.239*sin(a)],.084,still,'pole');
        post(0xee6426,.311*cos(a),.168,.311*sin(a),.093,.165,flame);
      }
      for(let j=0;j<7;j++){
        const a=j*tau/7;
        flames.push(joint(.162*cos(a),.148,.162*sin(a),-a,()=>{
          put('fire',j%3===0?0xff8818:0xf84312,0,.448,0,.181,.932,.198,0,0,.157,flame);
          put('fire',0xffb52c,.112,.361,0,.138,.744,.142,0,0,-.216,flame);
        }));
      }
    });
    const legBone=.214;
    function visitor(x,y,z,angle,coat,sitting,farmer=false){
      const legs=[],arms=[],knees=[],boots=[],walking=!sitting&&!farmer;
      const hip=sitting?.061:walking?.45:.359;
      let head;
      const body=joint(x,y,z,angle,()=>{
        put('tower',coat,0,hip+.185,0,.182,.394,.153);
        block(0xf1ad43,0,hip+.339,.011,.327,.072,.287,0,0,0,still);
        for(const side of [-1,1]){
          legs.push(joint(side*.083,hip,walking?0:.002,0,()=>{
            if(sitting){
              block(0x374454,0,-.058,.15,.123,.123,.328,0,0,0,still);
              block(0x374454,0,-.181,.277,.112,.235,.121,0,0,0,still);
              block(beam,0,-.323,.317,.141,.111,.193,0,0,0,still);
            }else if(walking){
              block(0x36554d,0,-.102,0,.12,.246,.137,0,0,0,still);
              knees.push(joint(0,-legBone,0,0,()=>{
                block(0x294641,0,-.099,0,.112,.23,.124,0,0,0,still);
                boots.push(joint(0,-legBone,0,0,()=>{
                  block(beam,0,-.034,.029,.14,.108,.216,0,0,0,still);
                }));
              }));
            }else{
              block(0x345f89,0,-.162,0,.112,.292,.132,0,0,0,still);
              block(beam,0,-.314,.026,.13,.104,.192,0,0,0,still);
            }
          }));
          arms.push(joint(side*(walking?.211:.185),hip+.292,.02,0,()=>{
            if(walking){
              block(coat,0,-.066,0,.126,.184,.131,0,0,0,still);
              block(coat,0,-.207,.027,.119,.162,.126,-.39,0,0,still);
              block(0xf1ad43,0,-.266,.051,.121,.044,.127,-.39,0,0,still);
              orb(0xf6b786,0,-.3,.069,.061,.071,.071);
            }else{
              block(coat,0,-.126,0,.114,.279,.133,0,0,0,still);
              orb(0xf1b381,0,-.271,0,.057,.068,.069);
            }
          }));
          if(sitting)arms[arms.length-1].rotation.x=-1.24;
        }
        if(sitting){
          post(0xf5ebca,0,hip+.205,.33,.111,.153,still);
          post(0x773d29,0,hip+.283,.33,.085,.009,still);
        }
        head=joint(0,hip+.519,.012,0,()=>{
          orb(0xf1b47f,0,0,0,.183,.182,.163);
          orb(0x67342a,0,.048,-.057,.196,.181,.159);
          for(const j of [-1,1]){
            orb(beam,.067*j,.008,.148,.021,.029,.018);
            orb(0xf18a69,.101*j,-.041,.127,.032,.018,.016);
          }
          if(sitting){
            orb(0xba5538,0,.154,-.014,.201,.133,.182);
            post(0xd3734c,0,.116,0,.214,.076,still);
            orb(0xffdbc3,0,.286,-.042,.059,.059,.056);
          }else{
            post(0xf6cb77,0,.136,-.018,.294,.046,still);
            post(0xe9b35d,0,.213,-.017,.181,.131,still);
            post(0xb84334,0,.183,-.017,.186,.045,still);
          }
        });
      });
      return {head,arms,legs,body,knees,boots,hip};
    }
    const walker=visitor(-4.55,1.128,1.7,0,0xe74035,false);
    const guest=visitor(3.339,1.493,4.18,1.02,0x16877e,true);
    const gardener=visitor(-.87,1.269,.905,-.773,0x3278a1,false,true);
    const sheep=[];
    for(const [x,z,a] of [[8.286,1.346,-.795],[9.727,.416,.38],[7.56,-1.341,1.497]]){
      const legs=[];
      let head;
      const body=joint(x,height(x,z),z,a,()=>{
        for(const u of [-.129,.129])for(const v of [-.173,.176]){
          legs.push(joint(u,.267,v,0,()=>post(ink,0,-.115,0,.044,.241,still)));
        }
        orb(0xfff4db,0,.364,0,.285,.237,.381);
        for(let j=0;j<5;j++)orb(j%2?0xfef5e0:0xfff7dc,.12*cos(tau*j/5),.454,.194*sin(tau*j/5),.151,.137,.159);
        head=joint(0,.419,.319,0,()=>{
          orb(0x493937,0,.019,.057,.165,.196,.17);
          for(const u of [-1,1]){
            orb(0x68504a,u*.139,.094,.036,.103,.057,.066);
            orb(canvas,u*.077,.028,.194,.036,.033,.031);
            orb(ink,u*.077,.026,.221,.019,.021,.019);
          }
          orb(canvas,0,.184,.023,.174,.088,.125);
        });
      });
      sheep.push({head,body,legs,x,z});
    }
    const ducks=[];
    for(let i=0;i<4;i++){
      const color=i%2?0x246e59:0xfff3d9;
      ducks.push(joint(0,0,0,0,()=>{
        orb(0xfff6df,0,.071,0,.119,.105,.197);
        orb(color,0,.192,.131,.094,.103,.095);
        block(0xffa52f,0,.174,.23,.09,.033,.079,0,0,0,still);
        for(const sign of [-1,1])orb(ink,.053*sign,.214,.197,.016,.017,.017);
      }));
    }
    assemble();

    // Wind and water are continuous clocks. Changing weather changes their
    // rates without sending a wheel, a walker or a smoke plume back to frame 0.
    const wakes=new T.InstancedMesh(new T.RingGeometry(.92,1,24).rotateX(-PI/2),
      new T.MeshBasicMaterial({color:0xc9f6f7,transparent:true,opacity:.65,depthWrite:false}),58);
    const smoke=new T.InstancedMesh(forms.pebble,new T.MeshBasicMaterial({
      color:0xfff6e5,transparent:true,opacity:.29,depthWrite:false}),12);
    const spray=new T.InstancedMesh(forms.pebble,new T.MeshBasicMaterial(),91);
    for(let i=0;i<spray.count;i++)spray.setColorAt(i,new T.Color(i<14?0xffbe47:0xe4ffff));
    function radialMap(soft){
      const pixels=new Uint8Array(32*32*4).fill(255);
      for(let y=0;y<32;y++)for(let x=0;x<32;x++){
        const r=hypot(x-15.5,y-15.5)/15.5;
        pixels[(y*32+x)*4+3]=255*(soft?Math.max(0,1-r)**2:1-rampUp(.58,1,r));
      }
      const map=new T.DataTexture(pixels,32,32);
      map.magFilter=T.LinearFilter;map.needsUpdate=true;
      return map;
    }
    const glow=new T.Sprite(new T.SpriteMaterial({map:haloMap,color:0xff9b35,transparent:true,
      blending:T.AdditiveBlending,depthWrite:false}));
    glow.position.set(4.72,1.66,4.21);glow.scale.set(2.64,2.52,1);scene.add(glow);
    const snowGeometry=new T.BufferGeometry(),rainGeometry=new T.BufferGeometry(),count=1320;
    snowGeometry.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3));
    rainGeometry.setAttribute('position',new T.BufferAttribute(new Float32Array(count*6),3));
    const rain=new T.LineSegments(rainGeometry,new T.LineBasicMaterial({
      color:0xe5f1ff,transparent:true,opacity:0,depthWrite:false}));
    const snow=new T.Points(snowGeometry,new T.PointsMaterial({color:0xfffcfa,size:.151,map:radialMap(false),
      transparent:true,opacity:0,depthWrite:false}));
    for(const obj of [wakes,smoke,spray,snow,rain]){
      obj.frustumCulled=false;scene.add(obj);
    }
    const seeds=Array.from({length:count},()=>[random(),random(),random(),random()]);
    function particle(mesh,i,x,y,z,k,dy=k,dz=k){
      tmp.position.set(x,y,z);tmp.rotation.set(0,i*1.319,0);tmp.scale.set(k,dy,dz);
      tmp.updateMatrix();mesh.setMatrixAt(i,tmp.matrix);
    }
    function atmosphere(c,t,wind){
      const [spring,summer,fall]=s.leaves,flakes=s.sky[3];
      const rainStrength=U.rainfall.value,drift=spring+fall+summer*.28;
      rain.visible=rainStrength>.01;
      rain.material.opacity=rainStrength*.37;
      snow.visible=flakes+drift>.01;
      snow.material.opacity=.92*flakes+.71*drift*(1-flakes);
      snow.material.color.setRGB(.99,.48+.41*spring,.088+.6*spring).lerp(new T.Color(0xffffff),flakes);
      const n=rain.visible?Math.round(count*(.48+.52*rainStrength)):0;
      const m=Math.round(55*drift+flakes*(count-56)),span=c.d*1.33;
      const r=rainGeometry.attributes.position,b=snowGeometry.attributes.position;
      for(let j=0;j<Math.max(n,m);j++){
        const [u,v,f,h]=seeds[j],x=c.x+span*(u-.5),z=c.z+span*(v-.5);
        if(j<n){
          const y=19-((19*f+t*(11+4*h))%19),dx=(1+wind*.58)*.147;
          r.setXYZ(j*2,x-y*dx,y,z);
          r.setXYZ(j*2+1,x-(y+.59)*dx,y+.59,z);
        }
        if(j<m){
          const y=17-((17*f+t*(.98+1.238*h))%17);
          b.setXYZ(j,x+sin(t*.72+j)*.31-y*wind*.19,y,z+.23*sin(t+j*.64));
        }
      }
      snowGeometry.setDrawRange(0,m);rainGeometry.setDrawRange(0,n*2);
      b.needsUpdate=!!m;r.needsUpdate=!!n;
      for(let j=0;j<12;j++){
        const k=(j/12+t*.223)%1,size=(.084+.239*k)*(1-rampUp(.68,1,k));
        particle(smoke,j,-3.3+k*wind*1.78+.068*sin(t*2+j),7.215+k*3.018,-5.814+k*.3,size);
      }
      smoke.instanceMatrix.needsUpdate=true;
      for(let j=0;j<spray.count;j++){
        const [u,v,f]=seeds[j],k=(f+t*.963)%1;
        if(j<14)particle(spray,j,4.72+.57*(u-.5)+k*wind*.4,1.467+k*1.81,4.21+.555*(v-.5),
          .021*(1-k),.061*(1-k),.023*(1-k));
        else{
          const z=.978+v*1.477,x=-7.4-.64*(z-1.5),fall=(f+t*(1.55+u*.75))%1;
          if(j<53)particle(spray,j,x+.52*fall,.75-.65*fall*fall,z+.33*fall,.026,.057+.073*fall,.029);
          else particle(spray,j,x+.55+u*.321,.053+.275*sin(fall*PI),z+.387,.046,.069*(1-fall),.048);
        }
      }
      spray.instanceMatrix.needsUpdate=true;
      for(let j=0;j<58;j++){
        const [u,v,f]=seeds[j],a=(t*.737+f)%1,x=-5.87+u*12.69;
        if(j<4){
          const pos=ducks[j].position;
          particle(wakes,j,pos.x,.044,pos.z,.196+.062*a,1,.231+.056*a);
        }else if(j<11){
          const z=1.473+v*1.483;
          particle(wakes,j,-6.572-.64*(z-1.5)+u*.653,.041,z,.07+.373*a,1,.11+.167*a);
        }else{
          const r=(.051+.16*a)*rainStrength;
          particle(wakes,j,x,.043,streamX(x)+(v-.5)*breadth(x)*1.716,r,1,r);
        }
      }
      wakes.count=rainStrength>.01?58:11;wakes.instanceMatrix.needsUpdate=true;
    }
    function animate(t){
      wheel.rotation.z=-t*.584;
      sails.rotation.z=.611-s.windTime*.571;
      const z=walkerZ(),turn=walkerPhase(),direction=turn<10?1:-1;
      const stride=.84,phase=turn*pace/stride;
      const walking=reduced?0:rampUp(0,.35,Math.min(turn,abs(turn-10),20-turn));
      walker.body.position.y=footpath(z)-.024-.036*cos(2*tau*phase)*walking;
      walker.body.position.z=z;
      walker.body.rotation.y=PI*(rampUp(9.78,10.22,turn)+rampUp(19.78,20.22,turn)+rampUp(-.22,.22,turn)-1);
      walker.head.rotation.y=sin(t*.996)*.196;
      for(let j=0;j<2;j++){
        // On the planted half of a stride the foot cancels the body's travel.
        // Solve the hip and knee against the sloping deck, then level the sole.
        const u=(phase+j*.5)%1,swing=clamp(2*u-1,0,1);
        const fore=stride*(.25-u+smooth(swing))*walking,at=z+direction*fore;
        const pitch=Math.atan((footpath(at-.09)-footpath(at+.09))/.18)*direction;
        const lift=.094*sin(PI*swing)**2*walking;
        const drop=walker.body.position.y+walker.hip-footpath(at)-.088/cos(pitch)-lift;
        const axis=Math.atan2(-fore,drop),flex=Math.acos(clamp(hypot(fore,drop)/(2*legBone),0,1));
        walker.legs[j].rotation.x=axis-flex;
        walker.knees[j].rotation.x=2*flex;
        walker.boots[j].rotation.x=pitch-axis-flex;
        walker.arms[j].rotation.set(.816*cos(tau*u)*walking-.093,0,(j?1:-1)*.177);
        gardener.arms[j].rotation.x=-.668+.487*sin(t*5.25+j*PI);
      }
      guest.head.rotation.y=-.248+.294*sin(t*.731);
      guest.head.rotation.x=.114+.095*cos(t*.963);
      gardener.head.rotation.x=.234+.206*sin(t*1.83);
      sheep.forEach(({head,body,legs,x,z},j)=>{
        const a=t*.503+j*2.35;
        head.rotation.x=.511+.528*sin(a*2.24);
        head.rotation.y=.284*cos(a*1.6);
        body.position.x=x+.253*sin(a);body.position.z=z+.169*cos(a);
        legs.forEach((leg,i)=>leg.rotation.x=.116*sin(a*6+(i%3)*PI));
      });
      ducks.forEach((duck,j)=>{
        const a=t*.433+j*PI*.5,r=.896+j*.143;
        duck.position.set(-1.019+1.473*r*cos(a),.05+.015*sin(t*3.91+j),6.017+r*sin(a)+.577*cos(a));
        duck.rotation.y=Math.atan2(-1.473*r*sin(a),r*cos(a)-.577*sin(a));
      });
      flames.forEach((f,j)=>{
        f.scale.y=.948+.282*sin(t*6.28+j*1.61)+.151*sin(t*11.11+j*1.717);
        f.rotation.z=.178*cos(t*5.123+j)-.218*cos(j*tau/7)*U.gust.value;
      });
    }
    function illuminate(c,t){
      const [,cloud,drizzle,flakes,mist,storm]=s.sky;
      const day=rampUp(276,435,s.minute)*(1-rampUp(1097,1218,s.minute));
      const warmLight=day*(1-rampUp(0,227,abs(s.minute-(s.minute<720?392:1098))));
      const cover=cloud*.6+drizzle*.755+flakes*.504+mist*.495+storm;
      const veil=cloud*.32+drizzle*.64+flakes*.506+mist*1.39+storm*.81;
      const wet=drizzle*.6+storm;
      const flash=reduced?0:storm*(1-rampUp(0,.27,abs(t%8.15-4.01)));
      const sky=new T.Color(0x293254).lerp(new T.Color(0xd0eef3),day)
        .lerp(new T.Color(0xf6c29d),warmLight).lerp(new T.Color(0x374363)
          .lerp(new T.Color(0x9eaec2),day).lerp(new T.Color(0xad9093),warmLight),cover*.858);
      dome.position.copy(camera.position);
      if(!scene.fog.color.equals(sky)){
        const zenith=new T.Color(0x101935).lerp(new T.Color(0x6bb2dc),day)
          .lerp(new T.Color(0x643560),warmLight).lerp(sky,.46*cover);
        for(let i=0;i<directions.count;i++){
          const k=rampUp(0,37,directions.getY(i));
          skyColors.setXYZ(i,mix(sky.r,zenith.r,k),mix(sky.g,zenith.g,k),mix(sky.b,zenith.b,k));
        }
        skyColors.needsUpdate=true;
      }
      U.rainfall.value=wet;
      U.wetSky.value.set(0xe2eef6).lerp(sky,1-.59*day);
      scene.fog.color.copy(sky);
      scene.fog.near=c.d-3.1-6.2*veil-Math.min(8,c.d*.26)*wet;
      scene.fog.far=c.d+47-26*veil-2.8*wet;
      const orbit=(s.minute/1440-.5)*PI;
      sun.position.set(-31*sin(orbit),31-13*warmLight,14+4*cos(orbit));
      sun.color.set(0xfff4e3).lerp(new T.Color(0xffe6be),warmLight);
      sun.intensity=day*(2.24+.19*warmLight)*(1-.785*cover);
      sun.shadow.intensity=.6-.241*cover;
      hemi.color.set(0x6982cb).lerp(new T.Color(0xeaf2ff),day);
      hemi.groundColor.set(0x695a82).lerp(new T.Color(0xffe5ce),day);
      hemi.intensity=.868+day*(1.084+.266*cover-.407*wet)+flash*.712;
      U.focusDepth.value=c.d;
      U.year.value.set(...s.leaves);
      U.gust.value=s.wind*.989+.429*storm;
      U.breeze.value=s.windTime;
      U.lamps.value=.276+.84*(1-day)+.395*warmLight+.198*cover;
      U.flow.value=t;
      const flicker=1+.147*sin(t*7.61)+.046*sin(t*3.86);
      firelight.intensity=(4.83+3.98*(1-day))*flicker;
      haloMaterial.opacity=.076+.088*warmLight+.558*(1-day);
      glow.material.opacity=(.273+.315*(1-day))*flicker;
      porch.intensity=1.61+5*(1-day);
    }
    return function render(c2){
      const c=lens(),t=s.t;
      camera.fov=Math.atan(h/(2*c.f))*360/PI;
      camera.setViewOffset(w,h,0,h/2-c.cy,w,h);
      camera.position.set(c.x+c.d*sin(c.a)*cos(c.b),c.y+c.d*sin(c.b),c.z+c.d*cos(c.a)*cos(c.b));
      camera.lookAt(c.x,c.y,c.z);
      illuminate(c,t);animate(t);atmosphere(c,t,U.gust.value);
      renderer.render(scene,camera);
      c2.drawImage(renderer.domElement,0,0,w,h);
    };
  }

  function icon(c,type,x,y,color,size=1){
    c.save();c.translate(x,y);c.scale(size,size);
    const line=(...p)=>path(c,p,color,1.52);
    const circle=(a,b,r)=>oval(c,a,b,r,r,null,color,1.4);
    c.strokeStyle=color;c.lineWidth=1.48;
    function sun(){
      circle(0,0,3.83);
      for(let j=0;j<8;j++){line(0,-6,0,-8);c.rotate(PI/4);}
    }
    function snow(){
      for(let j=0;j<6;j++){
        line(0,0,0,-8);line(-2.28,-4.68,0,-6.14,2.28,-4.68);
        c.rotate(PI/3);
      }
    }
    if(type==='春季'){
      for(let j=0;j<5;j++){oval(c,0,-4.632,2.469,2.968,null,color,1.25);c.rotate(tau/5);}
      circle(0,0,1.59);
    }else if(type==='秋季'){
      c.beginPath();c.moveTo(-5.5,4.619);c.bezierCurveTo(-9,-5,1.678,-4,6.718,-7.351);
      c.bezierCurveTo(8,3,1,7,-5.5,4.619);c.stroke();line(-7,7,2.6,-2.613);
    }else if(type==='夏季'||type==='晴天')sun();
    else if(type==='冬季'||type==='飘雪')snow();
    else if(type==='减'||type==='加'){
      line(-6,0,6,0);if(type==='加')line(0,-6,0,6);
    }else if(type==='巡游')line(-4.3,-6,6.4,0,-4.3,6,-4.3,-6);
    else if(type==='停下'){line(-2.988,-6,-2.988,6);line(2.988,-6,2.988,6);}
    else if(type==='藏'||type==='显'){
      c.beginPath();c.moveTo(-9,0);c.bezierCurveTo(-4,-7.9,4,-7.9,9,0);
      c.bezierCurveTo(4,7.9,-4,7.9,-9,0);c.stroke();circle(0,0,2.676);
      if(type==='藏')line(-7,-7,7,7);
    }else if(type==='风'){
      for(const [x,y,j] of [[2.3,-3,-1],[6,.4,-1],[2,4,1]]){
        c.beginPath();c.moveTo(-7,y);c.lineTo(x,y);c.bezierCurveTo(x+4,y,x+2,y+j*5.31,x,y+j*3);c.stroke();
      }
    }else{
      c.beginPath();c.moveTo(-4.56,1.61);c.bezierCurveTo(-10,1.61,-9,-5.417,-4.888,-4.981);
      c.bezierCurveTo(-3.23,-10,2.817,-8.93,4.147,-4.534);c.bezierCurveTo(9,-5.77,10.312,1.61,4.584,1.61);
      if(type==='多云')c.closePath();c.stroke();
      if(type==='小雨')for(let j=-1;j<2;j++)line(4.28*j+.55,3.26,4.28*j-.782,6.86);
      if(type==='薄雾'){line(-5.539,3.014,5.539,3.014);line(-3.431,6.213,3.431,6.213);}
      if(type==='雷雨')line(.61,-.95,-2.766,3.876,1.384,3.876,-.714,8.48);
    }
    c.restore();
  }
  function hud(c){
    const gold='#ffe486',white='#fffcf2',idle='#e5ebee',panel='rgba(16,26,32,.92)';
    const dial=press?.dial;
    const bar=(x,y,width,height,r=14)=>{
      c.save();c.shadowColor='#17202c49';c.shadowBlur=15;c.shadowOffsetY=5;
      box(c,x,y,width,height,r,panel,'#fff3',.9);
      c.restore();
    };
    c.save();c.lineCap=c.lineJoin='round';
    if(!s.hidden){
      const haze=c.createRadialGradient(0,0,0,0,0,small?222:316);
      haze.addColorStop(0,'rgba(24,36,37,.62)');haze.addColorStop(.52,'rgba(24,36,37,.27)');
      haze.addColorStop(1,'rgba(24,36,37,0)');c.fillStyle=haze;c.fillRect(0,0,322,322);
      c.save();c.shadowColor='#15282389';c.shadowBlur=5;c.shadowOffsetY=1;
      const left=small?17:25;
      label(c,'溪岸四时',left,small?26:31,small?22:25,white,700,'left',printFont);
      label(c,seasons[s.season]+'  ·  '+clock()+'  ·  '+weather[s.weather],left,small?51:59,small?13:15,white,600);
      const cue=s.manual?'手动视角  ·  轻点机位复位':small?'单指环视  ·  双指缩放':'拖动环视  ·  滚轮缩放  ·  Shift 拖动平移';
      label(c,cue,left,small?71:82,small?11.8:13,'#fffef3ed',500);
      c.restore();
      if(small){
        if(dial){
          const fine=dial.fine,left=(w-dayWidth)/2,cy=631;
          bar(12,572,366,98);
          icon(c,'晴天',39,595,gold);
          label(c,clock(),57,595,21,gold,650);
          label(c,fine?'分钟微调':'全天',127,595,13,white,600);
          label(c,fine?'下移回到全天':'上移后左右拖动微调',359,595,12.5,idle,500,'right');
          const px=fine?w/2:left+dayWidth*dial.value/1439;
          const step=fine?15:360;
          path(c,[left,cy,w-left,cy],'#ffffff45',3);
          if(!fine)path(c,[left,cy,px,cy],'#ffe486b8',3);
          for(let t=0;t<=(fine?1439:1440);t+=step/3){
            const x=fine?px+(t-dial.value)*4:left+dayWidth*t/1440;
            if(x<left||x>w-left)continue;
            const major=t%step===0;
            path(c,[x,cy-(major?9:4),x,cy-1],major?'#fffbd9cc':'#ffffff65',1.25);
            if(major&&(!fine||x>36&&x<w-36)){
              label(c,fine?clock(t):String(t/60),x,652,12,idle,500,'center');
            }
          }
          oval(c,px,cy,6,6,gold,'#171c1f',1.3);
        }else{
          bar(16,572,358,44);bar(12,624,366,46);
          path(c,[197,636,197,658],'#ffffff31');
        }
        bar(12,677,366,46);
        path(c,[260,689,260,711],'#ffffff31');
      }else{
        bar(461,529,358,38,12);bar(178,576,926,48,15);
        for(const x of [469,744,988])path(c,[x,590,x,610],'#ffffff34');
      }
      bar(small?201:1075,small?12:15,small?177:181,44);
      for(const [i,[x,right,y]] of sliders.entries()){
        if(dial&&!i)continue;
        const value=i?s.wind:s.minute/1439,px=mix(x,right,value);
        icon(c,i?'风':'晴天',x-(small?19:23),y,i?idle:gold,.918);
        box(c,x,y-2,right-x,4,2,'#ffffff3b');
        if(px-x>1)box(c,x,y-2,px-x,4,2,'#fbdc7a86');
        oval(c,px,y,6.284,6.284,gold,'#171c1f',1.171);
        if(!i)label(c,clock(),right+(small?34:33),y,small?12.4:13.6,white,600,'center');
        if(press?.b.name==='slide'&&press.b.i===i){
          const xx=clamp(px,48,w-48),yy=small?548:550;
          box(c,xx-36,yy-14,72,28,9,panel);
          label(c,i?'风 '+Math.round(s.wind*100)+'%':clock(),xx,yy,13,gold,600,'center');
        }
      }
    }else bar(w-(small?64:70),small?12:15,44,44);
    const tools=['减','加',s.tour?'停下':'巡游',s.hidden?'显':'藏'];
    for(const b of controls){
      const {x,y,name,i,r}=b;
      if(dial&&(name==='place'||name==='season'))continue;
      if(s.hidden&&!(name==='tools'&&i===3))continue;
      const active=name==='tools'?i===2&&s.tour:s[name]===i&&(name!=='place'||!s.manual);
      const held=press?.b===b&&press.inside;
      const color=active?gold:held||hot===b?white:idle;
      const height=small?34:name==='place'?28:33,rx=r-(name==='season'?3:4);
      if(held||active||hot===b)box(c,x-rx,y-height/2,rx*2,height,9,
        held?'#ffe89b60':active?'#e7c24b32':'#ffffff21');
      if(name==='place'){
        label(c,places[i],x,y,small?14:13.8,color,active?700:500,'center');
        if(active&&s.flight)box(c,x-21,y+height/2-2,42*s.flight.time,2,1,gold);
      }else if(name==='season'){
        if(!small)icon(c,seasons[i],x-16,y,color,.91);
        label(c,seasons[i],x+(small?0:9),y,small?13.5:14,color,active?700:500,'center');
      }else icon(c,name==='tools'?tools[i]:weather[i],x,y,color,name==='tools'?1.06:1);
    }
    if(hot&&!s.hidden&&!press&&!pointers.size){
      const {name,i}=hot;
      const tag=name==='weather'?weather[i]:name==='look'?'去'+places[i]:
        name==='tools'?['拉远','推近',s.tour?'停下':'巡游','收起'][i]:null;
      if(tag){
        const x=clamp(hot.x,43,w-43),y=name==='tools'?hot.y+47:name==='weather'?hot.y-(small?156:93):hot.y-32;
        box(c,x-34,y-13,68,26,8,panel);
        label(c,tag,x,y,12.5,white,600,'center');
      }
    }
    c.restore();
  }
  function draw(c){
    stage??=makeStage3D();
    const renderer=stage.renderer(c,w,h);
    world??=makeWorld(renderer);
    world(c);hud(c);
  }
  function replay(frame){
    const script={
      78:['season',3],182:['tools',0],203:['tools',0],249:['place',0],323:['season',0],
      398:['season',1],473:['season',2],528:['weather',2],601:['season',1],664:['weather',5],
      782:['season',0],865:['weather',0],876:['season',2],932:['place',1],1040:['tools',0],
      1093:['place',2],1223:['place',3],1336:['season',3],1428:['season',1],
      1455:['tools',0],1471:['tools',0],1487:['tools',0],1504:['tools',0],1520:['tools',0],
      1603:['season',3],1614:['place',3],1701:['tools',0]
    };
    const cmd=script[frame];
    if(cmd){
      const b=controls.find(item=>item.name===cmd[0]&&item.i===cmd[1]);
      const p={id:1,x:b.x,y:b.y};down(p);up(p);
    }
    function drag(frame0,n,dx,dy){
      const k=(frame-frame0)/n;
      if(k<0||k>1)return;
      const p={id:1,x:w*.29+smooth(k)*dx,y:h*.435+smooth(k)*dy};
      if(k===0)down(p);else move(p);
      if(k===1)up(p);
    }
    drag(9,53,small?-21:-42,small?8:11);
    drag(147,31,small?37:74,small?-7:-9);
    drag(1542,49,small?42:84,small?-42:-56);
    return frame>=1776;
  }
  resize(1280);
  const view={get w(){return w;},get h(){return h;},state:s,
    resize,draw,tick,down,move,up,key,blur,attach,replay,describe,
    hover(p){hot=p?hit(p):null;if(hot?.name==='look')Object.assign(hot,{x:p.x,y:p.y});},
    dispose(){stage?.dispose();stage=world=null;}
  };
  return view;
}
