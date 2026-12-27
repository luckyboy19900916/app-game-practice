// 泊在晚霞里 · Both parking directions and every camera share metres and one clock.
function park(store,reduced=false){
  const PI=Math.PI, sin=Math.sin, cos=Math.cos, atan=Math.atan, abs=Math.abs;
  const lane=12.4, pitch=3, axle=1.37, wheel=.35;
  const lots=[{id:'A',x:0,z:0,side:1},{id:'B',x:lane,z:3,side:-1}];
  const s={slot:-1,out:false,phase:'select',time:0,playing:false,rate:1,note:'',
    get vehicle(){return carAt(s.time);},
    get camera(){return viewAt().name;},
    get gear(){return s.vehicle.gear;}
  };
  let w,h,small,stage,world,press,hot,alert,flash=0,age=0,turn=0;
  let from=0,to=0,spin=0,fromView=0;
  const shift=4.21,backing=4.39,hold=.09;
  const smooth=u=>(u=clamp(u,0,1),u*u*(3-2*u));
  const between=(v,a,b)=>smooth((v-a)/(b-a));
  const target=()=>lots[Math.max(0,s.slot)];
  const cruising=()=>s.phase==='drive';
  const end=()=>s.out?8.35:7.45;
  const duration=()=>end()+1.15;
  const reached=()=>cruising()&&s.time>=end();
  const near=()=>s.phase==='select'||s.phase==='aim'&&age<.84;
  const preview=()=>s.phase==='aim'&&s.out&&!near()?(reduced?1:between(spin,.735,1.13)):0;
  const widen=()=>reduced?+s.out:mix(fromView,+s.out,s.out?between(spin,.44,1.03):between(spin,0,.61));
  const fine=()=>press?.held>=hold;
  const onShift=()=>s.out&&abs(s.time-shift)<=.018;
  const showShift=()=>small&&!s.playing&&onShift();
  const expandedWidth=336;
  function resize(width){
    const narrow=width<660;
    if(narrow!==small){if(press)up(press,true);hot=null;}
    small=narrow;w=small?390:1280;h=small?730:720;
  }

  // Distances are measured at the rear axle. The front follows the wheelbase,
  // so moving the playhead backwards retraces the same swept curve and wheel roll.
  const radius=4.94,angle=.91,runout=1.59,exitRadius=4.7;
  const arc=radius*angle,enterArc=exitRadius*(PI/2-angle);
  const reach=runout+radius*sin(angle),stopZ=radius*(cos(angle)-1);
  const leadX=reach-exitRadius*(1-sin(angle)),leadZ=stopZ+exitRadius*cos(angle);
  const driveArc=6.39,frontX=7.81,turnIn=driveArc*PI/2;
  function travel(t,d,ramp){
    // Ease into a constant speed with non-zero starting acceleration. Reversing
    // this clock from rest moves the wheels on the very next simulation step.
    const u=clamp(t,0,1),a=Math.min(u,1-u),b=a/ramp;
    const dist=(a<ramp?.5*a*b*(1-.35*(1-b)**2):a-.5*ramp)/(1-ramp);
    return d*(u>.5?1-dist:dist);
  }
  function carAt(time){
    const lot=target(),side=lot.side,base=lot.z;
    let x,yaw,z,steer=0,roll=0,gear='D',trail=0;
    const start=13.1+axle-base;
    if(s.out&&time>=shift){
      const length=arc+runout+axle;
      const back=travel((time-backing)/(end()-backing),length,.22);
      yaw=Math.max(0,(arc-back)/radius);
      x=runout+radius*sin(yaw)-Math.max(0,back-arc);
      z=radius*(cos(yaw)-1);
      steer=atan(2*axle/radius)*between(time,4.14,4.42)*(1-between(back,arc-.42,arc+.42));
      roll=start-leadZ+enterArc-back;
      gear='R';trail=length-back;
    }else{
      const dist=start-(s.out?leadZ:driveArc);
      const full=s.out?dist+enterArc:dist+turnIn+frontX-driveArc-axle;
      const forward=travel(time/(s.out?shift:end()),full,s.out?.16:.17);
      const extra=forward-dist;
      const drift=(s.out?leadX:frontX)-lane/2;
      const u=Math.min(1,forward/dist),slope=6*drift*u*(1-u)/dist;
      const curvature=-6*drift*(1-2*u)/(dist*dist*(1+slope*slope)**1.5);
      steer=atan(2*axle*curvature)*between(forward,0,.7);
      if(extra<=0){
        x=lane/2+drift*smooth(u);
        yaw=PI/2-atan(slope);z=start-forward;
      }else if(s.out){
        yaw=PI/2-extra/exitRadius;
        x=leadX+exitRadius*(1-sin(yaw));z=leadZ-exitRadius*cos(yaw);
      }else{
        yaw=PI/2+Math.min(extra,turnIn)/driveArc;
        x=frontX-driveArc*(1-sin(yaw))-Math.max(0,extra-turnIn);
        z=driveArc*(1+cos(yaw));
      }
      const lock=s.out?-atan(2*axle/exitRadius):atan(2*axle/driveArc);
      steer=mix(steer,lock,between(extra,-.42,.42));
      steer*=s.out?1-between(time,3.98,shift):1-between(extra,turnIn-.73,turnIn+.05);
      roll=forward;
      trail=s.out?arc+runout+axle:full-forward;
    }
    const cx=x+axle*cos(yaw),cz=z-axle*sin(yaw);
    if(!cruising()||time>=end()&&s.rate>0)gear='P';
    else if(s.rate<0)gear=gear==='D'?'R':'D';
    return {x:lot.x+side*cx,z:base+cz,yaw:side===1?yaw:PI-yaw,steer:steer*side,roll,
      gear,trail,cx,cz};
  }
  function viewAt(){
    const t=s.time,lot=target(),car=carAt(t);
    const overhead=t>=3.48&&t<(s.out?4.97:4.58);
    let tx,ty,tz,d,b,p,f,name;
    // Focal length in logical pixels. The portrait camera is reframed at each cut.
    if(near()){
      name='全景';
      const a=s.phase==='aim'&&!reduced?between(age,0,.86):0;
      [tx,ty,tz,d,b,p,f]=small?[6.15,.38,6.45,16.9,.05,.67,352]:
        [5.95,.51,7.33,15.15-.24*a,.240+.012*a,.266,907];
    }else{
      if(s.phase==='aim'){
        name='预览';
        // Ease back after the blue car turns so the approach fits below it.
        const k=reduced?0:between(age,.9,4.3),a=widen();
        [tx,ty,tz,d,b,p,f]=small?[.44+1.36*a,.69+.13*a,.1-.70*a,8.35+1.28*a,1.04+.095*k+.258*a,.24+.062*a,519-25*a]:
          [.28+.99*a,.68+.07*a,.23+.43*a,8.45-.36*k+2.71*a,.81+.05*k+.211*a,.177-.016*a,986+94*a];
      }else if(overhead){
        name='俯视';
        const u=between(t,3.42,s.out?4.92:4.59);
        [tx,ty,tz,d,b,p,f]=small?[s.out?2.98:2.79,.16,s.out?-1.38:.56,24.5,s.out?-.46:.34,1.43,s.out?888:833]:
          [mix(3.84,3.43,u),.12,s.out?mix(.24,-.17,u):1.2,22.94-.60*u,.073+.080*u,1.46,1360];
      }else if(t<3.48){
        name='跟车';
        const u=between(t,0,3.5),bend=PI/2-(lot.side===1?car.yaw:PI-car.yaw);
        const b0=mix(.50,.232,u)-bend*.79;
        if(small){
          [tx,ty,tz,d,b,p,f]=[car.cx+.065,1.02,car.cz-.61,9.52+.40*u,.311-bend*.78,.201+.045*u,603];
        }else{
          [tx,ty,tz,d,b,p,f]=[car.cx+.54,.82,car.cz-.51,7.85+.80*u,b0,.096+.079*u,1035];
        }
      }else{
        name='入位';
        const u=between(t,s.out?5:4.58,end()),look=between(t,s.out?5.56:5.24,end());
        if(small){
          [tx,ty,tz,d,b,p,f]=[mix(3.21,.25,look),.75,mix(-.83,0,look),mix(10.85,8.18,u),.94+.35*u,.27-.143*u,502];
        }else{
          [tx,ty,tz,d,b,p,f]=[mix(1.85,.55,look),.731-.081*u,mix(-.47,-.492,look),mix(8.76,7.84,u),.70+.44*u,.132-.032*u,971];
        }
      }
      tx=lot.x+lot.side*tx;tz+=lot.z;b*=lot.side;
    }
    const eyeX=tx+d*sin(b)*cos(p),eyeY=ty+d*sin(p),eyeZ=tz+d*cos(b)*cos(p);
    return {car,tx,ty,tz,eyeX,eyeY,eyeZ,d,b,p,f,name};
  }
  function project(v,x,y,z){
    const a=x-v.tx,b=y-v.ty,r=z-v.tz,l=a*sin(v.b)+r*cos(v.b);
    const k=v.f/(v.d-l*cos(v.p)-b*sin(v.p));
    return [w/2+k*(a*cos(v.b)-r*sin(v.b)),h/2+k*(l*sin(v.p)-b*cos(v.p))];
  }
  function ground(v,point,y){
    const a=(point.x-w/2)/v.f,b=(h/2-point.y)/v.f;
    const t=(v.eyeY-y)/(sin(v.p)-b*cos(v.p));
    const q=cos(v.p)+b*sin(v.p);
    return [v.eyeX+t*(a*cos(v.b)-q*sin(v.b)),v.eyeZ+t*(-a*sin(v.b)-q*cos(v.b))];
  }
  // Keep the marker and hit target together on the aisle side of the stall.
  const slotPoint=(v,lot)=>project(v,lot.x+.51*lot.side,.86,lot.z);
  function available(p){
    const v=viewAt();
    if(near()){
      for(const [i,lot] of lots.entries()){
        const [px,py]=slotPoint(v,lot);
        if(Math.hypot(p.x-px,p.y-py)<(small?25:32))return 'lot'+i;
      }
    }
    if(!near()){
      const q=target();
      const [x,y]=project(v,q.x,.79,q.z);
      if(Math.hypot((p.x-x)/(small?114:174),(p.y-y)/(small?56:90))<=1)return 'flip';
    }
    for(const level of [.56,.08]){
      const [x,z]=ground(v,p,level);
      for(const [i,q] of lots.entries()){
        if(abs(x-q.x)<2.78&&abs(z-q.z)<1.50)return 'lot'+i;
      }
    }
    const [x,z]=ground(v,p,.82);
    for(const row of [-5.64,0,lane,lane+5.64]){
      const slot=Math.round(z/pitch);
      if(abs(x-row)<2.5&&slot>=-7&&slot<=6)return {x:row,z:slot*pitch};
    }
    return '';
  }
  function controls(){
    const left=(w-(small?366:568))/2;
    return {left,y:h-(small?50:53),play:left+(small?32:51),
      a:left+(small?65:108),b:left+(small?191:340),time:left+(small?222:384),
      reverse:left+(small?278:458),back:left+(small?335:531)};
  }
  function hit(p){
    const {left,y,a,b,back,reverse}=controls(),dx=p.x-w/2;
    if(s.phase==='aim'&&abs(p.y-y)<31&&abs(dx)<(small?180:218)){
      if(dx<(small?-95:-113))return 'reset';
      return dx<(small?47:54)?'flip':'start';
    }
    if(cruising()){
      if(abs(p.y-y)<32&&p.x>=left&&p.x<=w-left){
        if(p.x<a-9)return 'play';
        if(p.x<=b+16)return 'scrub';
        if(abs(p.x-back)<(small?31:37))return 'reset';
        if(abs(p.x-reverse)<(small?29:38))return reached()&&s.rate>0?'again':'reverse';
        return '';
      }
      return 'picture';
    }
    return available(p);
  }
  function select(index){
    flash=0;s.note='';
    if(!cruising()&&s.slot===index){
      fromView=widen();
      s.out=!s.out;
      from=turn;to=s.out?PI:0;spin=0;
      if(reduced)turn=to;
      return;
    }
    s.slot=index;s.phase='aim';s.out=false;s.time=0;s.playing=false;s.rate=1;
    age=turn=spin=from=to=fromView=0;
  }
  function act(action){
    if(!action)return;
    flash=0;s.note='';
    if(typeof action==='object'){
      alert=action;flash=1.2;s.note='该位已占用';return;
    }
    if(action==='reset'){
      s.slot=-1;s.phase='select';s.time=0;s.playing=false;s.out=false;s.rate=1;
      age=turn=spin=from=to=fromView=0;return;
    }
    if(action==='lot0'||action==='lot1'){select(+action.slice(3));return;}
    if(action==='flip'){if(s.slot>=0&&!cruising())select(s.slot);return;}
    if(!cruising()){
      if(s.slot<0){flash=1.2;alert=null;s.note='请先点选 A 或 B 位';return;}
      s.phase='drive';s.playing=true;s.time=0;s.rate=1;turn=to;
      return;
    }
    if(action==='again'){s.time=0;s.rate=1;s.playing=true;return;}
    if(reached()&&s.rate>0){
      // The final second only settles the lights. Depart directly from the
      // stopped pose, preserving position and switching gear in this event.
      s.time=end();s.rate=-1;s.playing=true;return;
    }
    if(action==='reverse'){
      s.rate=s.time<=0?1:-s.rate;
      s.playing=true;return;
    }
    s.playing=!s.playing;
  }
  function seek(t){
    s.time=clamp(t,0,duration());s.playing=false;
    if(s.time===0||reached())s.rate=1;
  }
  function scrub(x){
    const {a,b}=controls();
    // Keep quick seeks absolute. A held thumb uses the longer ruler, with
    // separate stops on the last forward frame and first reverse frame.
    let time=(x-a)/(b-a)*duration();
    if(fine()){
      time=press.anchor+(x-press.x)*duration()/expandedWidth;
      const edge=(w-expandedWidth)/2;
      if(x<edge)time*=smooth(x/edge);
      if(x>w-edge)time=mix(duration(),time,smooth((w-x)/edge));
      if(s.out&&abs(time-shift)<.14)time=time<shift?shift-1/60:shift;
    }
    if(press.held!=null&&x===press.x)time=press.anchor;
    s.rate=press.rate;seek(time);
  }
  function down(p){
    if(press)return false;
    const action=hit(p);
    press={...p,action,t:s.time,rate:s.rate};
    if(action==='scrub'){
      const {a,b}=controls();
      press.at=p.x;
      if(!small||abs(p.x-mix(a,b,s.time/duration()))>16)scrub(p.x);
      if(small){press.held=0;press.anchor=s.time;s.playing=false;}
    }
    return true;
  }
  function move(p){
    if(!press||p.id!==press.id)return false;
    if(press.action==='scrub'){
      press.at=p.x;
      if(press.held==null||fine())scrub(p.x);
    }
    else if(Math.hypot(p.x-press.x,p.y-press.y)>10)press.drag=true;
    return true;
  }
  function up(p,cancel=false){
    if(!press||p.id!==press.id)return false;
    const q=press;
    if(q.action==='scrub'){
      if(cancel){seek(q.t);s.rate=q.rate;}
      else scrub(p.x??q.at);
    }else if(!cancel&&!q.drag&&Math.hypot((p.x??q.x)-q.x,(p.y??q.y)-q.y)<=10)act(q.action);
    press=null;
    return true;
  }
  function blur(){
    if(press)up(press,true);
    hot=null;s.playing=false;
  }
  function key(k,repeat){
    if(k==='ArrowLeft'||k==='ArrowRight'){
      if(cruising())seek(s.time+(k==='ArrowLeft'?-.25:.25));
      else if(!repeat)select(k==='ArrowLeft'?0:1);
      return true;
    }
    const action={'1':'lot0','2':'lot1',f:'flip',r:'reverse',Escape:'reset',Enter:'play',' ':'play'}[k.length===1?k.toLowerCase():k];
    if(!action)return false;
    if(!repeat&&!press){
      if(action==='reverse'&&!cruising())return true;
      act(action);
    }
    return true;
  }
  function tick(dt){
    const changing=flash>0||s.phase==='aim'&&(age<4.4||spin<1.2)||turn!==to||s.playing;
    if(press?.held<hold){
      press.held+=dt;
      if(fine()){scrub(press.at);return true;}
    }
    if(flash>0&&(flash=Math.max(0,flash-dt))===0)s.note='';
    if(s.phase==='aim'){
      age+=dt;spin+=dt;
      if(turn!==to)turn=mix(from,to,between(spin,0,.78));
    }else if(cruising()&&s.playing){
      s.time=clamp(s.time+dt*s.rate,0,duration());
      if(s.rate>0?s.time>=duration():s.time<=0){
        s.playing=false;
        if(!s.time){s.phase='aim';age=1;s.rate=1;}
      }
    }
    return changing;
  }

  // Rendering is lazy. Selection, projection and replay also work before the first draw.
  function makeWorld(){
    const T=THREE;
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(),mirror=camera.clone();
    const pool=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearFilter,magFilter:T.LinearFilter});
    const skyUniform={value:null};
    const hero=new T.Group(),ghost=new T.Group(),wheels=[];
    scene.add(hero,ghost);
    let seed=365718;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
    const shader=(vertexShader,fragmentShader,uniforms={},settings={})=>
      new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,side:T.DoubleSide,...settings});
    function add(parent,geo,mat){
      const o=new T.Mesh(geo,mat);parent.add(o);return o;
    }
    function builder(){
      const pos=[],id=[],index=[];
      function patch(kind,m,n,at){
        const base=pos.length/3;
        for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){
          pos.push(...at(i/m,j/n));id.push(kind);
          if(i&&j){
            const d=base+i*(n+1)+j,a=d-n-2,b=d-1,c=d-n-1;
            index.push(a,b,d,a,d,c);
          }
        }
      }
      function line(kind,pts,r,sides=5,axis=[0,1,0]){
        const curve=pts.map(p=>vec(...p));
        const frames=curve.map((q,i)=>{
          const dir=vec().subVectors(curve[Math.min(i+1,curve.length-1)],curve[Math.max(0,i-1)]).normalize();
          const u=vec().crossVectors(dir,vec(...axis)).normalize();
          return [u,vec().crossVectors(dir,u)];
        });
        patch(kind,pts.length-1,sides,(t,v)=>{
          const i=Math.round(t*(pts.length-1)),[u,b]=frames[i];
          return curve[i].clone().addScaledVector(u,r*cos(v*tau)).addScaledVector(b,r*sin(v*tau)).toArray();
        });
      }
      function finish(){
        const g=new T.BufferGeometry();
        g.setIndex(index);
        g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
        g.setAttribute('part',new T.Float32BufferAttribute(id,1));
        g.computeVertexNormals();
        return g;
      }
      return {patch,line,finish};
    }
    // A lofted shoulder, real wheel cut-outs, a separate glazed canopy and swept light blades.
    // 0 paint, 1 glass, 2 lacquer, 3 brightwork, 4 rubber, 5 alloy, 6–8 lamps.
    function coach(style=0,detail=false){
      const {patch,line,finish}=builder();
      const long=style===1,high=style===2,low=style===3;
      const belt=long?.074:high?.104:low?-.041:0;
      const steps=detail?96:36;
      const samples=(n,at)=>Array.from({length:n+1},(_,i)=>at(i/n));
      const body=[
        [-2.34,.693,.838],[-2.31,.785,.88],[-2.21,.871,.944],[-2.08,.919,.966],
        [-1.76,.956,.97],[-1.42,.97,.966],[-.84,.93,.95],[-.18,.92,.932],
        [.76,.931,.893],[1.35,.968,.888],
        ...(high?[[1.65,.954,.827],[1.92,.907,.744],[2.146,.825,.652],[2.29,.707,.579],[2.34,.538,.547]]:
          long?[[1.69,.955,.826],[1.95,.907,.723],[2.19,.87,.646],[2.29,.783,.604],[2.34,.641,.572]]:
          low?[[1.62,.965,.871],[1.93,.954,.789],[2.13,.913,.726],[2.26,.841,.682],[2.34,.548,.652]]:
          [[1.67,.957,.866],[1.97,.915,.802],[2.16,.877,.747],[2.28,.808,.714],[2.34,.697,.691]])
      ];
      function shape(profile,x,j){
        let i=1;
        while(i<profile.length-1&&x>profile[i][0])i++;
        const a=profile[Math.max(0,i-2)],b=profile[i-1],c=profile[i],d=profile[Math.min(i+1,profile.length-1)];
        const length=c[0]-b[0],u=clamp((x-b[0])/length,0,1),v=1-u;
        const db=(c[j]-a[j])*length/(c[0]-a[0]),dc=(d[j]-b[j])*length/(d[0]-b[0]);
        return mix(b[j],c[j],u*u*(3-2*u))+u*v*(db*v-dc*u);
      }
      const width=x=>shape(body,x,1);
      const height=x=>shape(body,x,2)+belt;
      const contour=(x,v)=>height(x)+.038*(1-v*v)+.012*Math.exp(-220*(abs(v)-.85)**2)-.021*v**16;
      const arch=x=>{
        const diff=abs(abs(x)-axle),radius=.405;
        return .156+between(diff,radius+.025,radius-.018)*(.19+Math.sqrt(Math.max(0,radius*radius-diff*diff)));
      };
      const sideZ=(x,u)=>width(x)-.065*(1-u)**3-.014*Math.sin(PI*u)**2+.013*Math.exp(-((u-.83)**2)*94);
      const atSide=(x,v,sign,offset=0)=>{
        const u=(v-arch(x))/(contour(x,1)-arch(x));
        return [x,v,sign*(sideZ(x,clamp(u,0,1))+offset)];
      };
      const shellX=u=>2.34*sin((u-.5)*PI);
      patch(0,steps,detail?24:10,(u,v)=>{
        const x=shellX(u),t=v*2-1;
        return [x,contour(x,t),t*width(x)];
      });
      // Black undertray stops the road showing through the wheel wells.
      patch(9,1,1,(u,v)=>[mix(-2.27,2.25,u),.164,.68*(v*2-1)]);
      for(const sign of [-1,1]){
        patch(0,steps,detail?12:5,(u,v)=>{
          const x=shellX(u);return [x,mix(arch(x),contour(x,1),v),sign*sideZ(x,v)];
        });
        patch(9,steps,1,(u,v)=>{
          const x=shellX(u);return [x,arch(x)-.007,sign*mix(.58,sideZ(x,0),v)];
        });
        patch(9,14,1,(u,v)=>{
          const x=shellX(u);
          return [x,.165+v*Math.min(.624,height(x)-.21),.55*sign];
        });
        line(2,[[-.97,.16,sign*.84],[-.79,.139,sign*.88],[.94,.155,sign*.848]],.038);
        line(3,[[-.943,.186,sign*.875],[.932,.189,sign*.875]],.008);
        for(const x0 of [-axle,axle]){
          const hem=samples(detail?28:12,u=>{
            const x=x0+.411*cos(PI*u);
            return [x,.346+.41*sin(PI*u),sign*(width(x)-.047)];
          });
          line(high?2:0,hem,high?.027:.012,4,[0,0,1]);
          patch(9,detail?30:14,1,(u,v)=>[x0+.367*v*cos(u*tau),wheel+.367*v*sin(u*tau),sign*.685]);
        }
        // Curved front and rear valances, inset plate and diffuser.
        patch(0,detail?32:12,detail?9:5,(u,v)=>{
          const t=u*2-1,x=2.34*sign;
          return [x+sign*(1-t*t)*(1-v)*(.142*v-.024),
            mix(.156,contour(x,t),v),t*sideZ(x,v)];
        });
        patch(2,detail?24:10,3,(u,v)=>{
          const t=u*2-1;
          const rise=sign<0?.145+.026*cos(t*PI):long?.122+.082*cos(t*PI*.91):high?.093+.044*cos(t*PI):.141+.031*cos(t*PI);
          return [sign*(2.378-.022*t*t-.065*t**8),.152+v*rise,(high?.651:.756)*t];
        });
        if(detail){
          const vent=samples(18,u=>{
            const t=2*u-1;
            return [sign*(2.387-.021*t*t-.056*t**8),.195+.013*t*t,.751*t];
          });
          line(9,vent,.017);
          line(5,vent.map(([x,y,z])=>[x,y-.038,z]),.005,4);
        }
        if(sign<0){
          patch(10,4,1,(u,v)=>[-2.377,.388+v*.132,.49*(u-.5)]);
          if(detail)for(let k=-2;k<=2;k++)
            line(2,[[-2.38,.438,.073*k-.008],[-2.38,.49,.073*k+.007]],.008,4,[0,0,1]);
        }
      }
      // The wagon has a long, flat canopy and a steep screen. The crossover
      // and the lower coupe have distinct quarter glass, crowns and hood lines.
      const roof=long?[
        [-2.25,1.058,.815],[-2.03,1.449,.786],[-1.62,1.601,.752],[-.47,1.637,.753],
        [.17,1.609,.761],[.47,1.491,.775],[.95,1.221,.783],[1.41,.981,.818]
      ]:high?[
        [-1.976,1.105,.818],[-1.68,1.301,.774],[-1.19,1.528,.71],[-.55,1.602,.704],
        [.14,1.561,.717],[.55,1.402,.732],[.96,1.211,.752],[1.41,1.01,.807]
      ]:low?[
        [-1.976,.961,.816],[-1.53,1.105,.728],[-.89,1.303,.672],[-.25,1.396,.651],
        [.14,1.372,.667],[.65,1.192,.718],[1.08,.987,.752],[1.41,.865,.80]
      ]:[
        [-1.976,1.005,.826],[-1.63,1.136,.763],[-1.17,1.326,.727],[-.67,1.447,.701],
        [-.245,1.482,.698],[.228,1.449,.703],[.56,1.36,.712],[.955,1.137,.746],[1.41,.907,.81]
      ];
      const xmin=roof[0][0],xmax=1.41;
      function roofPoint(x,v){
        const z=shape(roof,x,2),windshield=sin(PI*clamp((x-.22)/1.19,0,1));
        const crown=.029+(high?.055:long?.027:.041)*windshield;
        return [x+.051*windshield*(1-v*v),shape(roof,x,1)+crown*(1-v*v)-.039*v**8,v*z];
      }
      function flank(x,v,sign){
        const hi=roofPoint(x,1),z=width(x)-.047;
        return [x,mix(contour(x,.94)-.012,hi[1],v),sign*(mix(z,hi[2],v)+.03*sin(v*PI))];
      }
      const leftGlass=long?-2.13:low?-1.65:-1.839;
      const roofGlass=long?.863:low?.847:.912;
      const panes=high?[[xmin,leftGlass,0],[leftGlass,-1.22,1],[-1.22,-.91,0],[-.91,1.258,1],[1.258,xmax,0]]:
        [[xmin,leftGlass,0],[leftGlass,1.293,1],[1.293,xmax,0]];
      for(const [a,b,part] of panes){
        patch(part,Math.max(4,Math.ceil((b-a)*(detail?15:7))),detail?20:12,(u,v)=>roofPoint(mix(a,b,u),roofGlass*(v*2-1)));
      }
      for(const sign of [-1,1]){
        patch(0,steps/2,5,(u,v)=>roofPoint(mix(xmin,xmax,u),sign*mix(roofGlass,1,v)));
        const sideStart=long?-2.013:low?-1.493:-1.58;
        const sideX=(u,v)=>mix(sideStart+(long?.133:low?.57:.465)*v,1.255-(long?.295:.198)*v,u);
        for(const [a,b,part] of [[0,.047,2],[.047,.925,1],[.925,1,2]]){
          patch(part,detail?30:14,part===1?6:1,(u,t)=>{
            const v=mix(a,b,t);
            return flank(sideX(u,v),v,sign);
          });
        }
        for(const dir of [-1,1]){
          patch(0,8,7,(u,v)=>flank(mix(dir<0?xmin:xmax,sideX(dir<0?0:1,v),u),v,sign));
        }
        patch(2,1,5,(u,v)=>{
          const q=flank(-.244+.081*u-.058*v,v,sign);q[2]+=sign*.008;return q;
        });
        if(detail||high)line(3,samples(20,u=>flank(sideX(u,.018),.02,sign)),.009,4);
        for(const handle of [-.934,.005]){
          const y=height(handle)-.135;
          line(2,[atSide(handle,y,sign,.004),atSide(handle+.165,y-.006,sign,.004)],.016);
          line(3,[atSide(handle+.014,y+.003,sign,.016),atSide(handle+.154,y,sign,.016)],.006,4);
        }
        if(detail){
          for(const [x0,lean] of [[-1.25,.408],[-.19,.047],[1.076,-.182]]){
            line(9,samples(15,u=>{
              const x=x0+lean*(1-u);
              return atSide(x,mix(Math.max(.24,arch(x)),height(x)-.024,u),sign,.001);
            }),.005,4,[0,0,1]);
          }
          line(2,samples(20,u=>{
            const x=mix(1.307,2.21,u),v=.752+.085*u;
            return [x,contour(x,v)+.003,sign*width(x)*v];
          }),.004,4,[0,0,1]);
        }
        // The wing mirrors use the same painted shell as the body.
        line(2,[[.93,1.017+belt,sign*.816],[.917,1.014+belt,sign*1.044]],.026);
        patch(0,detail?14:7,detail?10:4,(u,v)=>[.899+.096*cos(tau*u)*sin(PI*v),
          1.055+belt+.055*cos(PI*v),sign*(1.02+.138*sin(tau*u)*sin(PI*v))]);
        patch(1,detail?14:6,1,(u,v)=>[.817,1.055+belt+.042*sin(tau*u)*v,sign*(1.035+.098*cos(tau*u)*v)]);
      }
      for(const end of [-1,1]){
        const y0=(end===1?.622:.72)+belt;
        if(end===1&&style){
          for(const k of [-1,1]){
            if(high){
              // Tapered, recessed projector lenses wrap across the rounded fenders.
              patch(13,10,3,(u,v)=>{
                const x=2.295-.414*u,a=mix(.622+.305*u,.967,v);
                return [x,contour(x,a)+.009,k*a*width(x)];
              });
              line(2,[[2.319,.476,.538*k],[2.29,.498,.704*k],[2.173,.539,.798*k]],.016);
            }else if(long){
              const slot=[[2.377,.597,.419*k],[2.365,.603,.642*k],[2.309,.621,.772*k],[2.217,.645,.873*k]];
              line(2,slot,.034);
              line(13,slot.map(([x,y,z])=>[x+.024,y+.006,z]),.012,4);
            }else{
              line(2,[[2.387,.495,.506*k],[2.355,.525,.694*k],[2.276,.569,.829*k],[2.13,.642,.91*k]],.043);
              line(13,[[2.361,.546,.626*k],[2.317,.568,.788*k],[2.198,.643,.887*k]],.017);
              line(5,[[2.367,.294,.683*k],[2.30,.329,.785*k]],.009,4);
            }
          }
          continue;
        }
        if(end<0&&long){
          for(const k of [-1,1]){
            line(6,[[-2.38,.79,.396*k],[-2.36,.80,.698*k],[-2.28,.881,.814*k],[-2.10,.938,.906*k]],.039);
            line(6,[[-2.369,.687,.681*k],[-2.34,.80,.724*k]],.026);
          }
          continue;
        }
        const bar=samples(detail?42:16,u=>{
          const a=u*2-1,t=abs(a);
          return [end*(2.394-.054*t*t-.173*t**10),y0+.021*a*a+.069*t**9,.884*a];
        });
        line(2,bar,.036,6);
        line(end>0?7:6,bar.map(([x,y,z])=>[x+end*.029,y+.005,z*(1+.019*abs(z)**5)]),end>0?.016:.031,7);
        for(const k of [-1,1]){
          if(end>0){
            line(7,[[2.392,y0+.006,.403*k],[2.382,y0+.011,.665*k],[2.336,y0+.045,.806*k]],.022);
            line(7,[[2.341,y0+.019,.793*k],[2.362,y0-.102,.747*k]],.009);
          }else{
            line(8,[[-2.347,.391,.597*k],[-2.314,.392,.742*k]],.023);
            line(11,[[-2.346,.318,.593*k],[-2.323,.319,.726*k]],.013);
          }
        }
        if(detail){
          // Small two-piece nose mark and the raised spoiler lip.
          if(end>0){
            for(const sign of [-1,1])line(3,[[2.29,.765,0],[2.234,.784,sign*.068]],.009,4);
          }else{
            line(12,samples(32,u=>{
              const t=2*u-1,x=-2.299+.045*t*t;
              return [x,contour(x,t*.87)+.008,.72*t];
            }),.012);
          }
        }
      }
      return finish();
    }
    function rim(detail){
      const {patch,line,finish}=builder();
      const n=detail?40:16;
      const ring=(kind,r1,r2,z1,z2)=>patch(kind,n,1,(u,v)=>{
        const r=mix(r1,r2,v);return [cos(u*tau)*r,sin(u*tau)*r,mix(z1,z2,v)];
      });
      ring(4,.326,.35,-.118,-.076);ring(4,.35,.35,-.076,.079);
      ring(4,.35,.328,.079,.114);ring(4,.328,.249,.114,.117);
      ring(9,.326,0,-.118,-.118);
      ring(2,.25,0,.097,.097);ring(5,.242,.234,.119,.122);
      ring(9,.234,0,.111,.111);ring(5,.06,0,.128,.132);
      const spokes=detail?10:7;
      for(let j=0;j<spokes;j++){
        const a=tau*j/spokes;
        const p=(angle,r,z)=>[cos(angle)*r,sin(angle)*r,z];
        patch(5,2,1,(u,v)=>p(a+.125*u+(v-.5)*mix(.44,.108,u),mix(.048,.237,u),.125-.008*sin(PI*u)));
        if(detail){
          line(3,[p(a+.18,.086,.128),p(a+.17,.171,.128),p(a+.24,.234,.121)],.004,3,[0,0,1]);
          if(j%2===0)line(2,[p(a,.032,.136),p(a,.033,.136)],.008,4,[0,0,1]);
        }
      }
      if(detail)ring(3,.19,.187,.113,.113);
      return finish();
    }

    // Materials below work in display RGB. Both the reflected and the direct pass use
    // the same analytic dusk sky, strip lights and building at the end of the lane.
    const carVertex=`
      attribute float part;
      varying vec3 wp,wn,paint;
      varying float partId,roughness;
      uniform vec3 tint;
      void main(){
        mat4 m=modelMatrix;
        paint=tint;
        roughness=.16;
        #ifdef USE_INSTANCING
          m=m*instanceMatrix;
          roughness=.29+.42*fract(dot(instanceMatrix[3].xz,vec2(.373,.438)));
          #ifdef USE_INSTANCING_COLOR
            paint=instanceColor;
          #endif
        #endif
        vec4 p=m*vec4(position,1.);
        wp=p.xyz;wn=mat3(m)*normal;partId=part;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`;
    const carFragment=`
      varying vec3 wp,wn,paint;
      varying float partId,roughness;
      uniform vec3 lamp;
      uniform float opacity;
      uniform vec4 vehicle;
      float lobe(vec3 eye,vec3 source,float power){
        return pow(max(0.,dot(eye,normalize(source))),power);
      }
      void main(){
        vec3 view=normalize(cameraPosition-wp),n=normalize(wn);
        if(dot(n,view)<0.)n=-n;
        float facing=max(0.,dot(view,n));
        float rim=pow(1.-min(1.,facing),3.0);
        float id=floor(partId+.5);
        #ifdef GHOST
          vec3 beam=mix(vec3(.35,.71,.985),vec3(.83,.99,1.),rim+.19*n.y);
          float alpha=.50+.37*rim+.021*cos(111.*wp.y);
          if(id==1.){beam*=1.08;alpha-=.06;}
          if(id==2.||id==9.||id==4.){beam*=vec3(.55,.79,.99);alpha-=.11;}
          if(id==6.){beam=vec3(1.,.51,.59);alpha=.98;}
          if(id==7.){beam=vec3(.81,1.,1.);alpha=.96;}
          if(id==5.||id==3.)alpha=.68;
          // Retract the hologram where the arriving car covers the bay.
          vec2 delta=wp.xz-vehicle.xy;
          vec2 covered=abs(vec2(dot(delta,vehicle.zw),dot(delta,vec2(-vehicle.w,vehicle.z))))-vec2(2.36,.94);
          alpha*=smoothstep(-.044,.245,max(covered.x,covered.y));
          gl_FragColor=vec4(beam,opacity*alpha);
        #else
          vec3 r=reflect(-view,n);
          vec3 sky=mix(vec3(1.,.68,.54),vec3(.37,.32,.54),smoothstep(.0,.47,r.y));
          sky=mix(vec3(.07,.045,.097),sky,smoothstep(-.13,.126,r.y));
          float glint=lobe(r,vec3(-.93,.36,-.22),mix(67.,18.,roughness));
          float sun=lobe(r,vec3(-.93,.36,-.22),mix(390.,92.,roughness));
          float cool=lobe(r,vec3(.69,.32,-.67),65.);
          float crown=lobe(r,vec3(-.2,.87,.82),118.);
          vec3 gleam=vec3(1.,.82,.57)*(glint*.60+sun*1.12)+vec3(.59,.82,1.)*cool*.54+crown*.36;

          // Reflect the parking lights into ribbons. Their footprint widens
          // with surface roughness and turns with the local glass normal.
          vec2 lightPos=wp.xz+(7.6-wp.y)*r.xz/max(.12,r.y);
          vec2 p=mod(lightPos+vec2(9.,6.4),vec2(15.,12.8))-vec2(7.5,6.4);
          vec2 q=mod(lightPos+vec2(3.2,3.8),vec2(12.,16.))-vec2(6.,8.);
          p=vec2(.766*p.x,1.04*(p.y+.26*p.x+.074*p.x*p.x));
          q=vec2(.51*q.x,1.31*(q.y-.31*q.x+.062*q.x*q.x));
          float key=exp(-dot(p,p)/(.96+1.64*roughness)),fill=exp(-dot(q,q)/(.82+1.58*roughness));
          gleam+=smoothstep(.38,.86,r.y)*(vec3(.81,.694,.535)*key+vec3(.29,.386,.524)*fill);
          float hood=lobe(r,vec3(-.82,.572,.044),mix(105.,26.,roughness));
          float screen=lobe(r,vec3(-.563,.826,.047),mix(58.,18.,roughness));
          gleam+=vec3(1.,.876,.707)*(.82*hood+.59*screen);
          float sunset=smoothstep(-.4,.74,-r.x)*exp(-abs(r.y-.13)*12.);
          float rimLight=pow(max(0.,dot(r,normalize(vec3(-.42,.235,-.88)))),155.);
          gleam+=vec3(1.,.712,.473)*(.35*sunset+.89*rimLight);
          vec3 windowLight=normalize(vec3(-.12,.73,-.71));
          gleam+=vec3(1.,.87,.69)*(.39*lobe(r,windowLight,23.)+.71*lobe(r,windowLight,245.));
          float travel=(wp.z+33.)/max(.10,-r.z);
          vec2 facade=wp.xy+travel*r.xy;
          float span=smoothstep(-20.,-15.,facade.x)*(1.-smoothstep(42.,46.,facade.x))*smoothstep(.09,.4,-r.z);
          float glow=span*exp(-abs(facade.y-4.52)*1.06);
          float window=span*smoothstep(-1.23,.61,facade.y)*(1.-smoothstep(2.82,4.4,facade.y));
          gleam+=vec3(.46,.592,.78)*glow+vec3(1.,.69,.41)*window*(.30+.091*sin(facade.x*3.));
          gleam*=1.078-.34*roughness;
          float high=pow(max(0.,n.y),.6);
          float face=dot(n,normalize(vec3(-.7,1.,-.6)));
          float shade=.372+.34*high+.148*face+.051*n.z;
          float lift=smoothstep(.03,.85,wp.y);
          vec3 c=paint*shade*(.50+.55*lift)+vec3(.034,.009,.034);
          float shine=.075+.26*rim+.079*high;
          c+=sky*shine+gleam*(.48+.38*rim);
          c+=rim*vec3(.18,.111,.16);
          c+=vec3(.19,.132,.093)*smoothstep(.84,1.,rim)*smoothstep(.75,1.3,wp.y);
          if(id==1.)c=vec3(.023,.026,.057)+sky*(.128+.36*rim)+gleam*(.91+.18*rim);
          if(id==2.)c=vec3(.025,.022,.042)+sky*(.055+.13*rim)+gleam*.38;
          if(id==3.)c=.16+.55*sky+gleam;
          if(id==4.)c=vec3(.033,.031,.047)+.035*high+.047*rim+.055*gleam;
          if(id==5.)c=vec3(.46,.48,.56)*(.72+.21*face)+.16*sky+gleam*.7;
          // The running light retains a bright, fine core. The brake signal
          // changes the halo and wet-road spill independently of that core.
          if(id==6.)c=lamp.x>0.?mix(vec3(1.,.409,.346),vec3(1.,.852,.684),lamp.x)+.177*gleam+.047*rim:
            vec3(.235,.024,.044)+gleam*.21;
          if(id==7.)c=mix(vec3(.102,.097,.14)+gleam*.46,vec3(.827,.87,.933),lamp.y);
          if(id==8.)c=mix(vec3(.15,.16,.18),vec3(1.),lamp.z);
          if(id==9.)c=vec3(.024,.017,.031);
          if(id==10.)c=vec3(.38,.343,.383);
          if(id==11.)c=vec3(.37,.043,.064);
          if(id==12.)c=vec3(.90,.36,.25)+gleam*.27+vec3(.23,.36,.34)*lamp.x;
          if(id==13.)c=vec3(.082,.092,.127)+sky*.32+gleam*.81;
          // Let the glass and clear coat roll off before the lights clip.
          if(id<=5.||id==13.){
            vec3 peak=max(c-.68,vec3(0.));
            c-=peak*peak/(peak+.35);
          }
          c=mix(c,vec3(.52,.37,.45),.23*smoothstep(9.,47.,distance(cameraPosition,wp)));
          gl_FragColor=vec4(c,1.);
        #endif
      }`;
    const lamps={value:vec()},opacity={value:1},vehicle={value:new T.Vector4()};
    const heroMat=shader(carVertex,carFragment,{tint:{value:vec(.613,.013,.038)},lamp:lamps});
    const fleetMat=shader(carVertex,carFragment,{tint:{value:vec()},lamp:{value:vec()}});
    const ghostMat=shader(carVertex,carFragment,{tint:{value:vec()},opacity,vehicle},
      {defines:{GHOST:1},transparent:true,depthWrite:false,forceSinglePass:true});
    const ghostMask=shader(carVertex,'void main(){gl_FragColor=vec4(0.);}',{tint:{value:vec()}},
      {transparent:true,colorWrite:false,depthWrite:true,forceSinglePass:true});
    const mainBody=coach(0,true),mainRim=rim(true),fleetRim=rim(false);
    const designs=[coach(0),coach(1),coach(2),coach(3)];
    add(hero,mainBody,heroMat);
    function hologram(g){
      const o=new T.Group();ghost.add(o);
      add(o,g,ghostMask).renderOrder=5;
      add(o,g,ghostMat).renderOrder=6;
      return o;
    }
    hologram(designs[0]);
    for(const x of [-axle,axle])for(const side of [-1,1]){
      const wheelMesh=add(hero,mainRim,heroMat);
      wheelMesh.position.set(x,wheel,.815*side);
      wheels.push({wheelMesh,side,x});
      const g=hologram(fleetRim);g.position.copy(wheelMesh.position);
      g.rotation.y=side<0?PI:0;
    }
    const colors=[[.097,.089,.147],[.816,.812,.838],[.145,.187,.246],[.54,.497,.564],
      [.117,.108,.122],[.714,.711,.716],[.142,.222,.073],[.333,.263,.36]];
    const dummy=new T.Object3D();
    // Batch the standing vehicles by row and model; near rows can cull independently.
    for(const x of [-21.5,-5.64,0,lane,lane+5.64,33.9]){
      const cars=[];
      for(let j=-7;j<=6;j++){
        if((x===0&&j===0)||(x===lane&&j===1)||j>3&&(x===0||x===lane))continue;
        if(abs(x-6)>25&&random()<.11)continue;
        const lot=lots.find(q=>q.x===x),neighbor=lot?j-lot.z/pitch:100;
        let tint=colors[Math.floor(random()*colors.length)],style=Math.floor(random()*3);
        let direction=random()>.37?1:-1;
        if(abs(neighbor)===1){
          tint=colors[neighbor>0?6:1];style=neighbor>0?2:1;
          direction=lot.side;
        }
        if(x===0&&j< -1){
          const sequence=[[3,2,1],[1,5,-1],[0,0,1],[2,3,1],[3,4,-1],[1,1,-1]];
          const [variant,color,facing]=sequence[-j-2];
          style=variant;tint=colors[color];direction=facing;
        }
        if(x===lane&&j===0){style=3;tint=colors[2];direction=1;}
        if(x===lane&&j===-1){style=1;tint=colors[1];direction=-1;}
        if(x===0&&j===2){style=1;tint=colors[5];direction=-1;}
        if(x===0&&j===3){style=3;tint=colors[2];direction=1;}
        if(x===lane&&j===3){style=0;tint=colors[5];direction=1;}
        cars.push({style,tint,theta:direction>0?0:PI,x:x+(random()-.5)*.24,z:j*pitch+(random()-.5)*.16});
      }
      for(const [style,geo] of designs.entries()){
        const group=cars.filter(c=>c.style===style);
        if(!group.length)continue;
        const m=new T.InstancedMesh(geo,fleetMat,group.length);scene.add(m);
        group.forEach((car,i)=>{
          dummy.position.set(car.x,0,car.z);dummy.rotation.set(0,car.theta,0);dummy.updateMatrix();
          m.setMatrixAt(i,dummy.matrix);m.setColorAt(i,new T.Color(...car.tint));
        });
      }
      const m=new T.InstancedMesh(fleetRim,fleetMat,cars.length*4);
      scene.add(m);
      let i=0;
      for(const car of cars)for(const dz of [-1,1])for(const dx of [-axle,axle]){
        dummy.position.set(car.x+dx,wheel,car.z+dz*.815);
        dummy.rotation.set(0,dz===1?0:PI,0);dummy.updateMatrix();
        m.setMatrixAt(i++,dummy.matrix);
      }
    }

    // One small, tileable field supplies cloud wisps, fine grit, puddles and cracks.
    const size=512,data=new Uint8Array(size*size*4);
    for(let i=0;i<data.length;i+=4){
      data[i]=random()*256;data[i+1]=random()*256;data[i+3]=255;
    }
    const offset=(x,y)=>4*((x&511)+(y&511)*size);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=x&~31,j=y&~31,u=smooth((x-i)/32),v=smooth((y-j)/32);
      data[offset(x,y)+2]=mix(
        mix(data[offset(i,j)],data[offset(i+32,j)],u),
        mix(data[offset(i,j+32)],data[offset(i+32,j+32)],u),v);
    }
    function crack(x,y,a,n){
      for(let j=0;j<n;j++){
        a+=(random()-.5)*.81;
        const length=1+Math.floor(random()*4);
        for(let i=0;i<length;i++){
          x+=cos(a);y+=sin(a);
          data[offset(x,y)+3]=255*(.19+.44*random()+.25*j/n);
        }
        if(n>28&&random()<.028)crack(x,y,a+(random()>.5?.79:-.89),21);
      }
    }
    for(let i=0;i<10;i++)crack(random()*size,random()*size,random()*tau,105);
    const noise=new T.DataTexture(data,size,size,T.RGBAFormat);
    noise.wrapS=noise.wrapT=T.RepeatWrapping;
    noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipMapLinearFilter;
    noise.generateMipmaps=true;noise.needsUpdate=true;
    skyUniform.value=noise;
    const passVertex=`
      varying vec3 wp;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;
      }`;
    const sky=shader(passVertex,`
      varying vec3 wp;
      uniform sampler2D field;
      void main(){
        vec3 ray=normalize(wp-cameraPosition);
        vec2 st=ray.xz/(.54+max(0.,ray.y));
        vec2 t=vec2(atan(st.x,-st.y),ray.y*1.63);
        float cloud=texture2D(field,t*.33).b*.62+texture2D(field,t*.73).b*.27+texture2D(field,t*1.46).b*.11;
        float haze=smoothstep(-.075,.50,ray.y+.058*cloud);
        vec3 c=mix(vec3(.944,.686,.672),vec3(.236,.186,.374),pow(haze,.66));
        c+=vec3(.324,.203,.182)*(cloud-.49);
        c+=vec3(.134,.072,.062)*pow(max(0.,dot(ray,normalize(vec3(-.84,.077,-.47)))),12.);
        gl_FragColor=vec4(c,1.);
      }`,{field:skyUniform},{depthWrite:false,side:T.BackSide});
    add(scene,new T.SphereGeometry(160,28,18),sky).renderOrder=-3;

    // Camera-facing additive glows keep a hot optical core and a much softer aura.
    const haloVertex=`
      attribute vec3 hub;
      attribute vec3 dye;
      attribute float bulb;
      uniform vec3 lamp;
      varying vec2 cell;
      varying vec3 energy;
      varying float source;
      void main(){
        vec4 pos=modelMatrix*vec4(hub,1.);
        vec3 dir=normalize(cameraPosition-pos.xyz);
        float aim=dot(dir,normalize(modelMatrix[0].xyz));
        float a=1.;
        if(bulb>3.5){
          vec3 lightDir=normalize(vec3(.81,.125,.568));
          float edge=dot(dir,lightDir);
          a=smoothstep(.909,.996,edge);
          if(bulb>4.5)a=smoothstep(.966,.999,edge)*smoothstep(.51,.89,aim);
          if(bulb>5.5)a=smoothstep(.925,.998,dot(dir,normalize(vec3(1.,.104,-.041))));
        }else if(bulb>.5){
          float rear=bulb<1.5||bulb>2.5?1.:-1.;
          a=smoothstep(.03,.76,-aim*rear+.75*abs(dir.y));
          a*=bulb<1.5?lamp.x:bulb<2.5?lamp.y:lamp.z;
        }
        energy=dye*a;cell=uv;source=bulb;
        vec4 p=viewMatrix*pos;
        // Keep the glare on the lens, in front of the curved bumper, without
        // shifting its projected centre when the car rotates under the camera.
        float lift=bulb>3.5?1.26:bulb>.5?.79:.085;
        p.xy=(p.xy+position.xy)*(1.-lift/max(.21,-p.z));p.z+=lift;
        gl_Position=projectionMatrix*p;
      }`;
    const glowMat=shader(haloVertex,`
      varying vec2 cell;
      varying vec3 energy;
      varying float source;
      void main(){
        float q=dot(cell,cell);
        float amount;
        if(source>1.5&&source<2.5){
          // A narrow horizontal emitter with a soft, wide secondary bloom.
          vec2 core=cell*vec2(10.4,19.);
          amount=.109*exp(-q*3.8)+.138*exp(-q*12.)+.19*exp(-dot(core,core));
          amount+=.104*exp(-abs(cell.y)*111.-abs(cell.x)*6.2);
        }else if(source>3.5){
          amount=.168*exp(-q*3.9)+.236*exp(-q*17.)+.286*exp(-q*79.);
        }else{
          amount=.136*exp(-q*4.5)+.28*exp(-q*22.)+.55*exp(-q*132.);
          amount+=.38*exp(-abs(cell.y)*126.-abs(cell.x)*5.);
        }
        gl_FragColor=vec4(energy*amount,1.);
      }`,{lamp:lamps},{transparent:true,blending:T.AdditiveBlending,depthWrite:false,forceSinglePass:true});
    function glowSheet(parent,spots){
      const xy=[],uv=[],hub=[],dye=[],bulb=[],idx=[];
      for(const [x,y,z,rx,ry,col,kind] of spots){
        const i=xy.length/3;
        for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
          xy.push(a*rx,b*ry,0);uv.push(a,b);hub.push(x,y,z);dye.push(...col);bulb.push(kind||0);
        }
        idx.push(i,i+1,i+2,i,i+2,i+3);
      }
      const g=new T.BufferGeometry();
      for(const [name,array,n] of [['position',xy,3],['uv',uv,2],['hub',hub,3],['dye',dye,3],['bulb',bulb,1]])
        g.setAttribute(name,new T.Float32BufferAttribute(array,n));
      g.setIndex(idx);const m=add(parent,g,glowMat);m.frustumCulled=false;m.renderOrder=9;
    }
    const halo=[];
    for(const sign of [-1,1]){
      halo.push([2.42,.65,.637*sign,1.98,1.34,[.946,.965,1.01],2]);
      halo.push([2.43,.616,.488*sign,.93,.406,[.416,.409,.416],2]);
      halo.push([-2.36,.394,.69*sign,.49,.42,[1.23,1.16,1.07],3]);
      halo.push([-2.395,.744,.69*sign,1.45,1.37,[1.47,.15,.105],1]);
    }
    for(let i=-4;i<=4;i++)halo.push([-2.42,.729,.158*i,.68,.59,[.621,.094,.046],1]);
    halo.push([2.431,.636,0,1.92,.56,[.143,.154,.168],2]);
    halo.push([.63,1.39,.69,1.68,1.46,[1.38,1.14,.90],5]);
    glowSheet(hero,halo);

    const site=builder(),dots=[];
    for(const z of [-3.47,2.52]){
      dots.push([.808,z<0?1.303:1.34,z,1.68,1.41,[1.22,1.04,.81],4]);
    }
    dots.push([1.62,1.022,3.05,1.97,1.19,[.94,.823,.63],6]);
    dots.push([.684,1.407,3.12,1.71,1.23,[.62,.534,.40],6]);
    function block(kind,x,y,z,a,b,c){
      for(let j=0;j<3;j++)for(const side of [-.5,.5]){
        site.patch(kind,1,1,(u,v)=>{
          const t=[x,y,z],q=[a,b,c];
          t[j]+=q[j]*side;t[(j+1)%3]+=q[(j+1)%3]*(u-.5);t[(j+2)%3]+=q[(j+2)%3]*(v-.5);
          return t;
        });
      }
    }
    for(let i=0;i<55;i++){
      const a=i/55*tau;
      const r=82+random()*14,hh=2.46+random()*5.4;
      block(4,r*cos(a),hh*.5,r*sin(a),10+random()*13,hh,9+random()*14);
    }
    block(0,13,3.012,-35.13,57,6.04,3.7);
    block(1,13,2.139,-33,54.64,3.68,.22);
    block(6,13,.104,-32.42,57,.2,1.75);
    block(7,13,4.994,-32.89,57.56,2.02,.52);
    block(3,13,4.585,-32.57,57.1,.091,.14);
    for(let i=0;i<=33;i++)block(2,-14.32+i*1.655,2.128,-32.832,.129,3.852,.20);
    for(const x of [-2.83,15.23,-21.5,34]){
      for(const z of [-19.5,-4.5,10.5,25.5]){
        const ht=6.7+random()*.5;
        block(2,x,ht/2,z,.088,ht,.088);block(6,x,.334,z,.3,.668,.3);
        block(2,x,ht,z,.128,.088,3.46);
        for(const sign of [-1,1]){
          const zz=z+1.47*sign;
          block(5,x,ht-.044,zz,.131,.078,.52);
          dots.push([x,ht-.095,zz,1.37,.91,[.98,.822,.639]]);
        }
      }
    }
    // Winter branches and tiny warm lights, outside the two traffic lanes.
    function tree(x,z){
      const top=1.714+random()*.5;
      site.line(2,[[x,.09,z],[x+.033,top*.65,z+.035],[x,top,z]],.068,6,[1,0,0]);
      for(let i=0;i<6;i++){
        const a=i*PI/3+random()*.38;
        const joint=vec(x,top-.58*random(),z);
        const mid=joint.clone().add(vec(.57*cos(a),.84+random()*.42,.57*sin(a)));
        site.line(2,[joint.toArray(),mid.toArray()],.028,4,[1,0,0]);
        for(let j=-1;j<2;j++){
          const b=a+j*.67;
          const tip=mid.clone().add(vec(.51*cos(b),.46+random()*.59,.51*sin(b)));
          site.line(2,[mid.toArray(),tip.toArray()],.013,3,[1,0,0]);
          for(let k=0;k<4;k++){
            const light=mid.clone().lerp(tip,(k+.27)/4);
            dots.push([...light.toArray(),.111,.111,[1.54,1.38,1.08]]);
          }
        }
      }
    }
    for(let x=-37;x<=45;x+=7.15)tree(x,-29.4+random()*.61);
    for(let z=-24;z<33;z+=7.36){tree(-25.8,z);tree(38.5,z);}
    glowSheet(scene,dots);
    const siteMat=shader(`
      attribute float part;
      varying float partId;
      varying vec3 wp;
      void main(){
        partId=part;wp=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,`
      varying float partId;
      varying vec3 wp;
      float hash(vec2 p){return fract(sin(dot(p,vec2(27.632,88.713)))*573.22);}
      void main(){
        float id=floor(partId+.5);
        vec3 c=vec3(.088,.076,.121);
        if(id==1.){
          float top=smoothstep(.45,3.77,wp.y);
          c=mix(vec3(.979,.723,.461),vec3(1.,.954,.804),top);
          float xx=wp.x*4.36;
          float height=.67+1.118*hash(vec2(floor(xx),24.));
          if(wp.y<height&&wp.y>.63&&fract(xx)<.73)c*=vec3(.715,.693,.64);
          c*=.93+.043*cos(wp.x*3.761);
        }
        if(id==2.)c=vec3(.047,.036,.065)+.047*smoothstep(.5,6.8,wp.y);
        if(id==3.)c=vec3(.85,.96,1.);
        if(id==4.){
          vec2 uv=vec2((wp.x+wp.z)*.625,wp.y*.65);
          vec2 f=fract(uv);
          float n=hash(floor(uv));
          c=vec3(.044,.045,.097)+wp.y*.004;
          if(n>.79&&f.x>.13&&f.x<.56&&f.y>.46&&f.y<.71)
            c=mix(vec3(.989,.806,.544),vec3(.581,.742,1.),hash(-floor(uv)))*(.58+.27*n);
        }
        if(id==5.)c=vec3(1.,.96,.79);
        if(id==6.)c=vec3(.268,.224,.255);
        if(id==7.)c=vec3(.104,.126,.19)+vec3(.61,.76,.88)*.62*exp(-abs(wp.y-4.58)*4.2);
        gl_FragColor=vec4(c,1.);
      }`);
    add(scene,site.finish(),siteMat).renderOrder=1;

    const roadUniforms={
      reflected:{value:pool.texture},field:skyUniform,screen:{value:new T.Vector2()},
      vehicle,target:{value:new T.Vector4()},occupied:{value:vec()},lamp:lamps
    };
    const groundMat=shader(passVertex,`
      varying vec3 wp;
      uniform sampler2D reflected,field;
      uniform vec2 screen;
      uniform vec4 vehicle,target;
      uniform vec3 lamp,occupied;
      float rect(vec2 p,vec2 size,float r){
        vec2 d=abs(p)-size+r;
        return min(max(d.x,d.y),0.)+length(max(d,0.))-r;
      }
      float spot(vec2 v){return exp(-dot(v,v));}
      float lineGlow(vec2 v){
        float d=abs(rect(v,vec2(2.596,1.311),.103));
        float w=max(.011,fwidth(d)*.7);
        return (1.-smoothstep(.015,.03+w,d))*.54+.52*exp(-d*10.)+.17*exp(-d*2.7);
      }
      void main(){
        vec2 p=wp.xz;
        vec3 view=normalize(cameraPosition-wp);
        vec2 uv=gl_FragCoord.xy/screen;
        uv.y=1.-uv.y;
        vec4 grit=texture2D(field,p*.094);
        vec4 sand=texture2D(field,p*.587);
        vec4 ridges=texture2D(field,p*vec2(.042,.109)+.19);
        float puddle=smoothstep(.22,.74,.58*ridges.b+.34*grit.b+.16*sand.b);
        vec2 ripple=(.19+.93*(1.-puddle))*((sand.rg-.5)*.003+(grit.rg-.5)*.007+(ridges.rg-.5)*.005);
        ripple.y*=3.1;
        vec2 rough=vec2(.00072,.0031)*(.43+1.45*(1.-puddle));
        vec3 wet=.392*texture2D(reflected,uv+ripple).rgb+
          .304*(texture2D(reflected,uv+ripple+rough).rgb+texture2D(reflected,uv+ripple-rough).rgb);
        float grain=(grit.r-.5)*.047+(sand.r-.5)*.04+(grit.b-.47)*.023;
        vec3 tar=mix(vec3(.169,.146,.167),vec3(.11,.104,.137),puddle)+grain;
        tar*=.61+.39*grit.a;
        tar+=vec3(.076,.056,.031)*(.55+.45*cos(p.x*.357))*spot(vec2(0.,(p.y+5.)*.096));
        // Repeating stripe paint and occlusion below the four inner rows.
        float x=abs(p.x-6.2)-6.2,z=mod(p.y+1.5,3.)-1.5;
        float xx=min(abs(x),abs(x-5.64));
        float stripe=min(abs(x-2.82),max(1.5-abs(z),xx-2.703));
        float aa=clamp(fwidth(stripe),.005,.09);
        float paint=(1.-smoothstep(.037,.045+aa,stripe))*step(-22.51,p.y)*step(p.y,19.51);
        paint*=.86+.14*sand.g;
        tar=mix(tar,vec3(.75,.681,.622)*(.86+.14*grit.a),paint*.81);
        float reflectivity=(1.-smoothstep(.071,.63,view.y))*(.337+.476*puddle)*(.98-.52*paint);
        vec3 c=mix(tar,wet*vec3(.91,.853,.90)+grain,reflectivity);
        float empty=max(step(length(vec2(p.x*.5,p.y)),1.54),step(length(vec2((12.4-p.x)*.5,p.y-3.)),1.54));
        float parked=(1.-empty)*step(-22.5,p.y)*step(p.y,19.5)*(1.-step(10.49,p.y)*step(x,2.81));
        float under=rect(vec2(xx,z),vec2(2.156,.819),.34);
        c*=1.-parked*(.71-.71*smoothstep(-.13,.53,under));
        vec2 delta=p-vehicle.xy;
        vec2 local=vec2(dot(delta,vehicle.zw),dot(delta,vec2(-vehicle.w,vehicle.z)));
        float shadow=rect(local,vec2(2.242,.91),.54);
        float wheels=length((abs(local)-vec2(1.37,.82))*vec2(4.5,8.));
        c*=1.-.83*(1.-smoothstep(-.14,.42,shadow))-.135*(1.-smoothstep(.02,1.39,wheels));
        float head=local.x-2.228;
        float ahead=max(0.,head);
        float beams=spot(vec2(head*.296,(abs(local.y)-.59-.085*ahead)/(.61+.25*ahead)));
        c+=vec3(.217,.246,.292)*lamp.y*beams*smoothstep(-.15,.84,head);
        c+=vec3(.362,.017,.024)*lamp.x*spot((local+vec2(2.67,0.))*vec2(.81,.72));
        c+=vec3(.28,.283,.255)*lamp.z*spot(vec2(local.x+3.1,abs(local.y)-.63));
        // Reflect each luminous strip in the road plane. Ripple and puddle
        // width soften the projected lens, preserving a hot wet core.
        vec2 eye=cameraPosition.xz-vehicle.xy;
        eye=vec2(dot(eye,vehicle.zw),dot(eye,vec2(-vehicle.w,vehicle.z)));
        float front=step(0.,eye.x),facing=abs(eye.x)/length(vec3(eye,cameraPosition.y));
        vec2 hit=local+(local-eye)*mix(.733,.627,front)/cameraPosition.y;
        hit.x+=mix(2.42,-2.43,front);
        hit+=ripple*14.;
        // Stretch low-angle reflections along the line of sight. The two
        // bright contacts stay attached to their respective lamps.
        float strip=exp(-abs(hit.x)*(5.4+6.8*puddle))*(1.-smoothstep(.61,.946,abs(hit.y)));
        float pair=spot(vec2(hit.x*2.69,(abs(hit.y)-.624)*5.4));
        vec2 ray=eye/max(.01,length(eye));
        vec2 shine=hit-vec2(0.,clamp(hit.y,-.62,.62));
        float along=dot(shine,ray),across=dot(shine,vec2(-ray.y,ray.x));
        float spread=spot(vec2(along/(.57+.58*(1.-facing)),across*1.8));
        float lens=(.282*strip+.251*pair+.167*spread)*(.38+.65*puddle)*smoothstep(.25,.81,facing);
        c+=mix(vec3(1.,.17,.145)*lamp.x,vec3(.91,.935,1.)*lamp.y,front)*lens;
        float highlight=lineGlow(p-target.xy)*target.z;
        float freeSlots=(lineGlow(p)+lineGlow(p-vec2(12.4,3.)))*target.w;
        c+=vec3(.417,.791,1.)*(freeSlots+highlight);
        c+=vec3(.035,.178,.36)*target.z*(1.-smoothstep(-.14,.38,rect(p-target.xy,vec2(2.57,1.28),.18)));
        c+=vec3(.91,.353,.068)*lineGlow(p-occupied.xy)*occupied.z;
        gl_FragColor=vec4(c,1.);
      }`,roadUniforms);
    const pavement=add(scene,new T.PlaneGeometry(220,220),groundMat);
    pavement.rotation.x=-PI/2;pavement.renderOrder=1;
    // The reversing ribbon follows the actual rear axle arc. Its distance coordinate
    // stays attached to the ground during the top-down cut and any seek across it.
    const ribbonUniforms={guide:{value:new T.Vector4()}};
    const ribbonMat=shader(`
      varying vec2 track;
      void main(){
        track=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,`
      varying vec2 track;
      uniform vec4 guide;
      void main(){
        float d=track.x;
        float t=fract((d+.305*abs(track.y)*guide.w+guide.z)/1.065);
        float a=smoothstep(.01,.19,d)*(1.-smoothstep(guide.x-.15,guide.x+.1,d))*guide.y;
        float mark=smoothstep(.29,.92,t)*(1.-smoothstep(.978,1.,t));
        vec3 color=mix(vec3(.368,.604,.99),vec3(.927,.977,1.),mark);
        gl_FragColor=vec4(color,(.42+.57*mark)*a*(1.-smoothstep(.91,1.,abs(track.y))));
      }`,ribbonUniforms,{transparent:true,depthWrite:false,forceSinglePass:true});
    const tracks=[false,true].map(reverse=>{
      const g=new T.PlaneGeometry(1,1,86,1),p=g.attributes.position,q=g.attributes.uv;
      const r=reverse?radius:driveArc,start=reverse?runout:frontX-driveArc;
      // In D the ribbon continues along the tangent to the car centre at
      // the turning point. The car covers that last length as it slows.
      const span=start+axle+(reverse?arc+axle:turnIn);
      for(let i=0;i<p.count;i++){
        const d=q.getX(i)*span,lateral=q.getY(i)*2-1;
        const arcD=d-start-axle,advance=reverse?Math.max(0,arcD-arc):0;
        const a=Math.max(0,arcD-advance)/r;
        const x=start+Math.min(0,arcD)+(r+.308*lateral)*sin(a)+advance*cos(a);
        const z=((r+.308*lateral)*cos(a)-r)*(reverse?1:-1)-advance*sin(a);
        p.setXYZ(i,x,.024,z);q.setXY(i,d,lateral);
      }
      const m=add(scene,g,ribbonMat);m.renderOrder=3;return m;
    });
    // Trace the end of the forward leg from the aisle to the point where
    // the rear axle stops. The approach differs slightly between the bays.
    const approachRun=3.9;
    const approaches=lots.map(lot=>{
      const g=new T.PlaneGeometry(1,1,66,1),p=g.attributes.position,q=g.attributes.uv;
      const distance=13.1+axle-lot.z-leadZ;
      for(let i=0;i<p.count;i++){
        const d=q.getX(i)*(approachRun+enterArc),side=q.getY(i)*2-1;
        const left=Math.max(0,approachRun-d),a=Math.max(0,d-approachRun)/exitRadius;
        const x=mix(lane/2,leadX,smooth(1-left/distance))+exitRadius*(1-cos(a));
        const z=leadZ+left-exitRadius*sin(a);
        p.setXYZ(i,x+.345*side*cos(a),.024,z+.345*side*sin(a));
        q.setXY(i,d,side);
      }
      const m=add(scene,g,ribbonMat);m.renderOrder=3;
      m.position.set(lot.x,0,lot.z);m.scale.x=lot.side;
      return m;
    });
    function render(renderer,v){
      const car=v.car,lot=target(),t=s.time,picked=s.phase!=='select';
      hero.position.set(car.x,0,car.z);hero.rotation.y=car.yaw;
      for(const {wheelMesh,x,side} of wheels){
        const steer=x>0?car.steer:0;
        wheelMesh.rotation.set(0,steer+(side<0?PI:0),-side*car.roll/wheel,'YXZ');
      }
      const reverse=car.gear==='R',driving=cruising();
      const leaving=s.rate<0;
      const bright=1-between(t,end()+.18,end()+.89);
      // The brake catches the eye before the overhead cut at 3.48 s and
      // stays lit through the pause at the D → R change.
      const brake=Math.max(1-between(t,.13,.48),
        s.out?between(t,3.205,3.411)*(1-between(t,4.46,4.9)):0,
        leaving?0:between(t,end()-.68,end()-.20));
      lamps.value.set(.075+.925*brake*(.095+.905*bright),.64+.36*bright,reverse?1:0);
      ghost.position.set(lot.x,.04,lot.z);
      ghost.rotation.y=lot.side===1?PI-turn:turn;
      ghost.scale.setScalar(1-.13*sin(turn));
      opacity.value=driving?1-between(t,s.out?5.9:4.71,s.out?7.34:6.11):between(age,.043,.4);
      ghost.visible=picked&&opacity.value>.002;
      const strength=driving?1-between(t,end()+.055,end()+.79):between(age,0,.135);
      roadUniforms.vehicle.value.set(car.x,car.z,cos(car.yaw),-sin(car.yaw));
      roadUniforms.target.value.set(lot.x,lot.z,picked?strength:0,picked?0:.32);
      roadUniforms.occupied.value.set(alert?.x||0,alert?.z||0,alert?Math.min(1,flash*2.7):0);
      const alpha=between(t,s.out?2.34:2.08,s.out?2.80:2.82)*(1-between(t,end()-1.82,end()-.68));
      const nose=s.out?axle*(1-between(t,3.52,4.18)):0;
      // Pause the flowing pattern at standstill. Its tips follow the gear
      // indicator, including when inspecting either side of the shift.
      const direction=s.out&&t<shift?1:-1;
      const flow=s.out?Math.max(shift-t,t-backing,0):t;
      const sweep=preview();
      if(sweep>0)ribbonUniforms.guide.value.set((approachRun+enterArc)*sweep,.86*between(sweep,0,.26),-.82*sweep,1);
      else ribbonUniforms.guide.value.set(car.trail+nose,alpha,.61*flow,direction*s.rate);
      for(const [i,m] of approaches.entries())m.visible=i===s.slot&&sweep>0;
      for(const [i,m] of tracks.entries()){
        m.visible=driving&&i===+s.out&&alpha>.001;
        m.position.set(lot.x,0,lot.z);m.scale.x=lot.side;
      }
      const screen=renderer.getDrawingBufferSize(roadUniforms.screen.value);
      const ratio=Math.min(.65,1032/Math.max(screen.x,screen.y));
      pool.setSize(Math.max(1,Math.round(screen.x*ratio)),Math.max(1,Math.round(screen.y*ratio)));
      camera.fov=360/PI*atan(h/(2*v.f));camera.aspect=w/h;
      camera.near=.24;camera.far=220;camera.updateProjectionMatrix();
      camera.position.set(v.eyeX,v.eyeY,v.eyeZ);camera.lookAt(v.tx,v.ty,v.tz);
      if(v.p<1.20){
        mirror.copy(camera);mirror.position.y=-v.eyeY;mirror.lookAt(v.tx,-v.ty,v.tz);
        pavement.visible=false;
        renderer.setRenderTarget(pool);
        renderer.render(scene,mirror);
        renderer.setRenderTarget(null);
        pavement.visible=true;
      }
      renderer.render(scene,camera);
    }
    function dispose(){
      const used=new Set();
      scene.traverse(o=>{if(o.geometry){used.add(o.geometry);used.add(o.material);if(o.isInstancedMesh)used.add(o);}});
      for(const resource of used)resource.dispose();
      noise.dispose();pool.dispose();
    }
    return {render,dispose};
  }

  function frameLabel(){
    if(!onShift())return s.camera;
    return (s.time<shift)===(s.rate>0)?'换挡前':'换挡后';
  }
  function status(){
    if(s.note)return s.note;
    if(s.phase==='select')return '泊车动画预览 · 请选择车位';
    const name=target().id+' 位';
    if(s.phase==='aim')return name+(s.out?' · 先驶过，再倒入':' · 再点蓝车切换朝向');
    if(s.time>=end()&&s.rate>0)return name+'已停稳';
    if(!s.playing)return name+' · 已暂停'+(small&&!fine()?' · '+(onShift()?frameLabel():'按住滑块精调'):'');
    if(s.rate<0)return s.time>shift?'正在驶出 '+name:'正在返回起点';
    if(s.out){
      const car=s.vehicle;
      if(car.gear==='R')return (s.time<backing?'准备倒入 ':'正在倒入 ')+name;
      return (car.cz<3.8?'正在驶过 ':'正在接近 ')+name;
    }
    return s.time<3.35?'正在接近 '+name:'正在驶入 '+name;
  }
  function hud(c,v){
    const fg='#f8fbff',accent='#86dcff',edge='#edf8ff40';
    const {left,y,a,b,time,reverse,play,back}=controls();
    const text=(str,x,y,px,color=fg,weight=580)=>label(c,str,x,y,px,color,weight,'center');
    const active=id=>press?.action===id&&!press.drag||hot===id;
    const ring=(x,y,r,fill,line,width)=>oval(c,x,y,r,r,fill,line,width);
    function plate(x,y,width,height,r,fill){
      c.save();c.shadowColor='#080a195c';c.shadowBlur=15;c.shadowOffsetY=3;
      box(c,x-width/2,y-height/2,width,height,r,fill||'#0d111fca',edge,.95);
      c.restore();
    }
    function playIcon(x,y,r,color){
      path(c,[x-r*.64,y-r,x+r*.905,y,x-r*.64,y+r],null,1,color);
    }
    function loopIcon(x,y,color){
      c.beginPath();c.arc(x,y,8.5,-2.61,1.71);c.strokeStyle=color;c.lineWidth=1.8;c.stroke();
      path(c,[x-7.5,y-9.4,x-7.5,y-3.1,x-1.6,y-3.1],color,1.8);
      path(c,[x-8.5,y+2.7,x-6.3,y+5.9,x-3.7,y+7.7],color,1.8);
    }
    // A very light optical fall-off leaves the horizon open.
    const shade=c.createRadialGradient(w/2,h*.46,h*.36,w/2,h*.46,Math.hypot(w/2,h*.59));
    shade.addColorStop(0,'#08081800');shade.addColorStop(1,'#08071849');
    c.fillStyle=shade;c.fillRect(0,0,w,h);
    if(s.phase==='select'){
      for(const [i,lot] of lots.entries()){
        const [x,y]=slotPoint(v,lot);
        const focus=active('lot'+i),r=small?19:22;
        if(!small){
          const [sx,sy]=project(v,lot.x+lot.side*2.18,.073,lot.z);
          path(c,[x,y,sx,sy],'#95ddffaa',1.55);
          ring(sx,sy,4.8,'#255476','#b8ecff',1.36);
        }
        c.save();c.shadowColor='#1faeff';c.shadowBlur=14;
        ring(x,y,r+5,'#419bfd42','#a2e3ff70',1);
        ring(x,y,r,focus?'#e7faff':'#123651ce','#d3f5ff',1.8);
        c.restore();
        text(lot.id,x,y+.55,r,focus?'#18405a':fg,690);
      }
    }
    const banner=status(),sz=small?16.1:22;
    const completed=reached()&&s.rate>0;
    const gear=s.note?'!':completed?'✓':cruising()?s.gear:'';
    const cy=small?41:58;
    c.font='580 '+sz+'px '+uiFont;
    const size=c.measureText(banner).width,pad=gear?sz*1.63:0;
    const width=size+pad+(small?33:47);
    plate(w/2,cy,width,small?42:52,small?15:18);
    if(gear){
      const x=w/2-(size+pad)/2+sz*.6;
      if(completed){
        const r=small?8:11;
        path(c,[x-r,cy,x-r*.29,cy+r*.59,x+r,cy-r*.78],'#75f5ac',small?2.8:3.3);
      }else{
        const col=s.note?'#ffbd88':gear==='R'?'#ffce99':accent;
        box(c,x-sz*.56,cy-sz*.56,sz*1.12,sz*1.12,sz*.25,col+'21',col,1.28);
        text(gear,x,cy+.6,sz*.78,col,720);
      }
    }
    text(banner,w/2+pad/2,cy+.65,sz);
    if(s.phase==='select')return;
    if(s.phase==='aim'){
      const width=small?356:432,center=w/2,edge=small?47:54;
      const cut=small?-95:-113;
      plate(center,y,width,58,22,'#0b1120e2');
      const x=center+edge,reach=width/2-edge-5;
      box(c,x,y-24,reach,48,17,active('start')?'#e3f7ff':'#a0e3ff');
      playIcon(x+reach*.5-(small?39:45),y,7,'#102038');
      text('开始泊车',x+reach*.5+9,y+.55,small?15.5:17.5,'#102038',680);
      path(c,[center+cut,y-13,center+cut,y+13],'#e9f4ff4a',1);
      const reset=center+(-width/2+cut)/2,flip=center+(cut+edge)/2;
      path(c,[reset-18,y-5.5,reset-24,y,reset-18,y+5.5],active('reset')?accent:fg,1.8);
      text('重选',reset+7,y+.4,small?15:16.5,active('reset')?accent:fg);
      loopIcon(flip-(small?39:42),y,accent);
      text(s.out?'车头朝外':'车头朝内',flip+11,y+.55,small?15:17,active('flip')?accent:fg);
      return;
    }
    // While held, place a wide ruler above the finger. The neutral ticks
    // identify cuts and the amber notch marks the gear change itself.
    if(fine()){
      const left=(w-expandedWidth)/2,py=y-70,at=t=>left+expandedWidth*t/duration();
      const marker=at(s.time),warm='#ffce99',gearColor=s.gear==='R'?warm:accent;
      const snap=frameLabel();
      plate(w/2,py-11,366,69,19,'#0b1120f0');
      text('精调',left+15,py-24,14,accent);
      text(snap+'  ·  '+s.gear+' 挡',w/2,py-24,15,gearColor,640);
      text(s.time.toFixed(2)+' s',w-left-24,py-24,14);
      for(let i=0;i<=duration()*4;i++){
        const x=at(i/4);
        path(c,[x,py-4,x,py-(i%4?7:11)],i%4?'#e9f4ff40':'#e9f4ff96',1);
      }
      box(c,left,py-2.5,expandedWidth,5,2.5,'#798391bc');
      box(c,left,py-2.5,Math.max(1,marker-left),5,2.5,accent);
      for(const beat of [3.48,s.out?4.97:4.58,end()])ring(at(beat),py,3.6,fg);
      if(s.out){
        const x=at(shift);
        path(c,[x-4,py+12,x,py+6,x+4,py+12],null,0,warm);
        path(c,[x,py-9,x,py+4],warm,2.5);
      }
      ring(marker,py,12.5,gearColor+'30',gearColor+'85',1);
      ring(marker,py,8.1,fg,gearColor,2.2);
      return;
    }
    const done=reached()&&s.rate>0;
    plate(w/2,y,w-left*2,small?56:58,21,'#0b101ede');
    const ico=small?play:play-19;
    const pc=active('play')?accent:fg;
    if(s.playing&&!done){
      for(const sign of [-1,1])box(c,ico+sign*4.5-2.1,y-7.5,4.2,15,1.4,pc);
    }else if(!done)playIcon(ico,y,8.4,pc);
    if(!small||done)text(done?'驶出':s.playing?'暂停':'继续',small||done?play:play+10,y+.4,small?14.6:16,pc);
    const progress=a+(b-a)*s.time/duration();
    box(c,a,y-2.2,b-a,4.4,2.1,'#798391a0');
    box(c,a,y-2.2,Math.max(1,progress-a),4.4,2.1,accent);
    for(const beat of [3.48,s.out?4.97:4.58,end()]){
      const x=mix(a,b,beat/duration());
      ring(x,y,2.8,'#e7f6ffbc');
    }
    if(s.out){
      const x=mix(a,b,shift/duration());
      path(c,[x-4,y+11,x,y+5,x+4,y+11],null,0,'#ffce99');
    }
    ring(progress,y,active('scrub')?10:7.6,fg,'#86ddff',1.7);
    text(s.time.toFixed(showShift()?2:1)+'s',time,y+.35,small?13.5:15,'#d7e2ee',590);
    const col=active('reverse')||active('again')||s.rate<0?accent:fg;
    text(done?'重播':s.rate<0?'正放':'倒放',reverse,y+.4,small?14.4:16,col);
    path(c,[(reverse+back)/2,y-11,(reverse+back)/2,y+11],'#c6daee53',1);
    text('重选',back,y+.4,small?14.4:16,active('reset')?accent:fg);
  }
  function draw(c){
    stage??=makeStage3D();
    const renderer=stage.renderer(c,w,h);
    world??=makeWorld();
    const v=viewAt();
    world.render(renderer,v);
    c.save();c.drawImage(renderer.domElement,0,0,w,h);
    hud(c,v);c.restore();
  }
  function replay(frame){
    if(frame===53||frame===166||frame===242){
      const v=viewAt();
      const [x,y]=frame===53?slotPoint(v,lots[0]):frame===166?project(v,0,.82,0):
        [w/2+(small?115:132),controls().y];
      down({id:1,x,y});up({id:1,x,y});
    }
    return frame>=848;
  }
  function describe(){
    if(s.slot<0)return '泊车动画预览，全景，'+(s.note||'A 位与 B 位可选');
    const title='泊车动画预览，'+(near()||cruising()?s.camera+'，':'')+target().id+' 位，车头朝'+(s.out?'外':'内');
    if(!cruising())return title+'，'+(s.note||'点蓝车调头或开始泊车')+(preview()>0?'，路线预览，先驶过车位再倒入':'');
    const detail=fine()?'，精调，'+frameLabel():showShift()?'，'+frameLabel():'';
    return title+'，'+s.gear+' 挡，'+s.time.toFixed(detail?2:1)+' 秒，'+(reached()&&s.rate>0?'已停稳':s.playing?
      (s.rate<0?'倒放中，':'播放中，')+status():'已暂停')+detail;
  }
  resize(1280);
  return {get w(){return w;},get h(){return h;},state:s,resize,draw,tick,down,move,up,blur,key,describe,replay,
    hover(p){hot=p?hit(p):null;},dispose(){world?.dispose();stage?.dispose();}};
}
