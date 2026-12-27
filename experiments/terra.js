// 林间一笔 · 0.5 m grid. The editor, brush, seedlings and walk camera use the same height field.
function terra(store,reduced=false){
  const edge=80,n=edge*4+1,total=n*n,cap=256;
  const {sin,cos,hypot,floor,abs,max,min}=Math;
  const tools=['地形','铺路','花草','植树','水岸','擦除','环视'];
  const meadowNotes=['碎花成片，偶有石块和倒木','细草间偶有石块和倒木'];
  const options=[['抬高','压低'],['红土','白沙','青石'],['花甸','细草'],['单株','成林'],['挖湖','填岸'],['全擦','花草','树木','路面'],[]];
  const lights=['晴昼','斜阳','晨雾'];
  // Name, crown colour, height and crown radius in metres.
  const species=[['夏栎',0x719636,5.9,2.78],['白桦',0x9ab646,8.2,1.58],['红枫',0xcc4425,6.1,2.52],
    ['蓝杉',0x568577,7.62,2.44],['银杏',0xe8a42d,7.2,2.44],['塔柏',0x587d34,8.6,1.02],
    ['山樱',0xf3a4ab,5.4,2.72],['垂柳',0x95ab3d,6.75,2.9]];
  const defaults={x:0,z:0,y:1.55,yaw:.71,pitch:.426,d:54};
  const desk={x:216,y:56,w:800,h:460},phone={x:0,y:54,w:390,h:453};
  let small=false,w=1280,h=720,V=desk,stage,world,press,cursor,hot='',age=0,notice=0,refresh=0;
  let terrainDirty=true,fieldDirty=true,treesDirty=true,shadowDirty=true,atlas,chart,pixels,chartDirty=true;
  const s={mode:'edit',tool:0,option:[0,0,0,0,0,0,0],width:[24,6,22,16,15,10,0],force:[75,92,84,100,14,0,0],soft:58,
    type:0,light:0,sun:53,grid:true,shadow:true,visible:[true,true,true,true,true],panel:true,
    camera:{...defaults},walk:null,note:'',undo:[],redo:[],selected:0,
    land:{height:new Float32Array(total),soil:new Uint8Array(total),tint:new Uint8Array(total),grass:new Uint8Array(total),
      grassCount:0,road:0,water:0,trees:[],nextId:1,route:[],maxHeight:0,action:'',stroke:0}};
  const smooth=t=>t*t*(3-2*t);
  function seed(i){
    i=Math.imul(i^(i>>>16),0x7feb352d);i=Math.imul(i^(i>>>15),0x846ca68b);
    return ((i^(i>>>16))>>>0)/4294967296;
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i*.5-edge,z=j*.5-edge;
    const a=sin(.108*x-.065*z)+.61*cos(.077*z+.175*x)+.23*sin(.276*z+.21*x);
    // Broad folds leave a flat valley floor and a steeper, sunlit shoulder.
    const ridge=max(0,sin(.18*x+.025*z-2.61+.15*sin(.2*z)));
    const bank=max(0,1-((x-30)/16)**2-((z+13)/12)**2);
    const y=1.54+a*(.23+min(.42,(x*x+z*z)*.000067))+.038*sin(.42*x)*cos(.56*z)+2.8*bank*bank
      +ridge**2.35*(1.21+.89*sin(.132*z))+.082*sin(.66*x+.51*z)*cos(.26*x-.91*z);
    s.land.height[j*n+i]=y;s.land.maxHeight=max(s.land.maxHeight,y);
  }
  // Match the exact diagonal of the two faces, even on a steep bank.
  function level(x,z,H=s.land.height){
    const u=clamp((x+edge)*2,0,n-1),v=clamp((z+edge)*2,0,n-1);
    const i=min(floor(u),n-2),j=min(floor(v),n-2),k=i+j*n,a=u-i,b=v-j;
    return a+b<1?H[k]*(1-a-b)+H[k+1]*a+H[k+n]*b:
      H[k+n+1]*(a+b-1)+H[k+1]*(1-b)+H[k+n]*(1-a);
  }
  function lens(v=V,cam=s.camera){
    const {x,y,z,yaw,pitch,d}=cam;
    const near=cos(pitch)*d;
    return {x:x+sin(yaw)*near,y:y+sin(pitch)*d,z:z+cos(yaw)*near,yaw,pitch,
      cx:v.x+v.w/2,cy:v.y+v.h/2,f:v===desk?540:276};
  }
  function project(q,x,y,z){
    const dx=x-q.x,dy=y-q.y,dz=z-q.z,b=dx*sin(q.yaw)+dz*cos(q.yaw);
    const scale=q.f/(-b*cos(q.pitch)-dy*sin(q.pitch));
    return {x:q.cx+scale*(dx*cos(q.yaw)-dz*sin(q.yaw)),y:q.cy+scale*(b*sin(q.pitch)-dy*cos(q.pitch)),scale};
  }
  function locate(p,H=s.land.height,q=lens()){
    const u=(p.x-q.cx)/q.f,v=(p.y-q.cy)/q.f,b=v*sin(q.pitch)-cos(q.pitch);
    const dx=cos(q.yaw)*u+sin(q.yaw)*b,dy=-sin(q.pitch)-v*cos(q.pitch),dz=cos(q.yaw)*b-sin(q.yaw)*u;
    if(dy>=0)return;
    const t0=max(0,(14-q.y)/dy),end=min(360,(-3-q.y)/dy);
    let last=t0;
    for(let d=t0;d<end;d+=.42){
      const x=q.x+dx*d,z=q.z+dz*d;
      if(abs(x)>edge||abs(z)>edge){last=d;continue;}
      const bottom=s.visible[4]?0:-3;
      if(q.y+d*dy<=max(bottom,level(x,z,H))){
        let a=last,b=d;
        for(let i=0;i<15;i++){
          const mid=(a+b)/2;
          if(q.y+dy*mid>max(bottom,level(q.x+dx*mid,q.z+dz*mid,H)))a=mid;else b=mid;
        }
        // Quantising the contact also keeps desktop and portrait rays on the same soil sample.
        return {x:Math.round((q.x+b*dx)*100)/100,z:Math.round((q.z+b*dz)*100)/100};
      }
      last=d;
    }
  }
  function report(msg){
    s.note=msg;notice=msg?1.8:0;
  }
  function dirty(all=true){
    if(all)terrainDirty=fieldDirty=treesDirty=shadowDirty=true;
    chartDirty=true;
  }
  function begin(action){
    const l=s.land;
    press.before=l;press.selected=s.selected;press.changed=false;
    s.land={...l,height:l.height.slice(),soil:l.soil.slice(),tint:l.tint.slice(),grass:l.grass.slice(),
      trees:l.trees.map(t=>({...t})),action};
  }
  function finish(cancel){
    if(!press?.before)return;
    if(cancel||!press.changed){
      s.land=press.before;
      if(cancel){s.selected=press.selected;report('已取消这一笔');dirty();}
      else if(press.kind==='brush'&&!s.note){
        if(s.tool===3)report('这里没有足够的空地');
        else if(s.tool===5)report('笔圈内没有可擦除的内容');
        else if(cursor&&level(cursor.x,cursor.z)<.06&&(s.tool===1||s.tool===2))report('请在岸上落笔');
      }
      return;
    }
    const l=s.land;
    if(press.route?.length>1){
      let r=press.route;
      const prev=press.before.route;
      const near=(a,b)=>hypot(a.x-b.x,a.z-b.z)<s.width[1]*.6;
      if(prev.length&&near(prev[prev.length-1],r[0]))r=prev.concat(r);
      if(r.length>3||!prev.length)l.route=r;
    }
    if(s.tool===0||s.tool===4){
      l.maxHeight=-3;for(let i=0;i<total;i++)l.maxHeight=max(l.height[i],l.maxHeight);
    }
    if(s.tool===2||s.tool===5)shadowDirty=true;
    l.stroke++;s.undo.push(press.before);if(s.undo.length>24)s.undo.shift();
    s.redo.length=0;
  }
  function history(redo){
    if(press){up({id:press.id},true);return;}
    const source=redo?s.redo:s.undo;
    if(!source.length){report(redo?'没有可重做的笔画':'没有可撤销的笔画');return;}
    const previous=s.land;
    (redo?s.undo:s.redo).push(previous);
    s.land=source.pop();s.selected=0;
    report((redo?'已重做 · ':'已撤销 · ')+(redo?s.land.action:previous.action));
    dirty();
  }
  function choose(t){
    s.tool=t;s.panel=t!==6;report('');
    if(!single())s.selected=0;
    if(t<5&&!s.visible[t]){s.visible[t]=true;dirty();}
  }
  const population=[0,1,1,2,1,2,2,3];
  function grow(x,z,k){
    const l=s.land;
    if(l.trees.length>=cap||abs(x)>edge-1||abs(z)>edge-1||level(x,z)<.14)return;
    if(l.trees.some(t=>(t.x-x)**2+(t.z-z)**2<(s.option[3]?6.45:1.44)))return;
    const height=s.option[3]&&s.type===3?.85+seed(k+99)**1.35*.54:.87+seed(k+99)*.28;
    const t={x,z,type:s.type,id:l.nextId++,yaw:tau*seed(k+53),scale:height*s.force[3]/100};
    l.trees.push(t);press.changed=true;treesDirty=shadowDirty=true;dirty(false);
    return t;
  }
  function plantStand(p,r){
    // Jitter a fixed lattice instead of generating new plants at the pointer event rate.
    const spacing=3.12;
    for(let v=floor((p.z-r)/spacing);v<=floor((p.z+r)/spacing);v++)
      for(let u=floor((p.x-r)/spacing);u<=floor((p.x+r)/spacing);u++){
        const k=2313+u+v*199,x=(u+.13+.74*seed(k))*spacing,z=(v+.13+.74*seed(k+783))*spacing;
        if((x-p.x)**2+(z-p.z)**2<=r*r)grow(x,z,k);
      }
    if(s.land.trees.length===cap)report('已达 '+cap+' 株，擦除后可继续');
  }
  function dab(p,strength){
    const t=s.tool,m=s.option[t],r=s.width[t]/2,l=s.land,base=press.before,force=s.force[t]/100;
    if(t===3){plantStand(p,r);return;}
    const x0=max(0,Math.ceil((p.x-r+edge)*2)),x1=min(n-1,floor((p.x+r+edge)*2));
    const z0=max(0,Math.ceil((p.z-r+edge)*2)),z1=min(n-1,floor((p.z+r+edge)*2));
    for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
      const u=i*.5-edge-p.x,v=j*.5-edge-p.z,d2=(u*u+v*v)/(r*r);
      if(d2>=1)continue;
      const k=j*n+i,prev=l.height[k],oldSoil=l.soil[k],oldGrass=l.grass[k],oldTint=l.tint[k];
      const f=smooth(min(1,(1-Math.sqrt(d2))/(s.soft*.01)));
      let y=prev,soil=oldSoil,grass=oldGrass,tint=oldTint;
      if(t===0){
        const lift=force*8.6*strength*(1-d2)**(1+s.soft*.014);
        y=m?max(-2.8,min(prev,base.height[k]-lift)):min(13.5,max(prev,base.height[k]+lift));
      }else if(t===1&&y>.05){
        soil=max(soil,Math.round(255*f*force*(1-.195*Math.sqrt(d2))));if(f>.06)tint=m;
        if(soil>142)grass=0;
      }else if(t===2&&y>.08&&soil<227){
        // A grass brush can reclaim soft shoulders, leaving the painted path itself intact.
        const margin=soil?clamp((229+8*sin(i*.88+j*.71)+5*cos(j*.47-i*.19)-soil)/11,0,1):1;
        const prob=force*f*margin;
        for(let a=0;a<3;a++)if(seed(k*3+a+470)<prob)grass|=1<<a;
        if(grass&&f>.15)grass=m?grass&7:grass|8;
      }else if(t===4){
        const target=m?1.58:-s.force[t]/10;
        const height=mix(base.height[k],target,smooth(min(1,(1-Math.sqrt(d2))/.51)));
        y=m?max(prev,height):min(prev,height);
      }else if(t===5){
        if(!m||m===1)grass=0;
        if(!m||m===3){soil=0;tint=0;}
      }
      if(y<.08){soil=0;grass=0;tint=0;}
      y=Math.fround(y);
      if(y===prev&&soil===oldSoil&&grass===oldGrass&&tint===oldTint)continue;
      press.changed=true;
      l.height[k]=y;l.soil[k]=soil;l.grass[k]=grass;l.tint[k]=tint;
      if(y>l.maxHeight)l.maxHeight=y;
      l.grassCount+=population[grass&7]-population[oldGrass&7];
      l.water+=Number(y<0)-Number(prev<0);
      l.road+=Number(soil>82)-Number(oldSoil>82);
      if(y!==prev)terrainDirty=treesDirty=shadowDirty=true;
      if(soil!==oldSoil)shadowDirty=true;
      fieldDirty=true;dirty(false);
    }
    if(t===0||t===4||t===5&&(!m||m===2)){
      const cnt=l.trees.length;
      l.trees=l.trees.filter(tree=>t===5?(tree.x-p.x)**2+(tree.z-p.z)**2>r*r:level(tree.x,tree.z)>.1);
      if(l.trees.length!==cnt){press.changed=true;treesDirty=shadowDirty=true;dirty(false);}
    }
  }
  function brush(p){
    // Sample the surface from pointer-down. Lifting a ridge cannot push the next ray down the hill.
    const a=press.last,inside=inView(p),b=locate({x:clamp(p.x,V.x,V.x+V.w),y:clamp(p.y,V.y,V.y+V.h)},press.before.height);
    cursor=inside?b:null;
    if(b&&(inside||a)){
      const d=a?hypot(b.x-a.x,b.z-a.z):0;
      const count=max(1,Math.ceil(d/min(1.05,s.width[s.tool]*.16)));
      for(let i=1;i<=count;i++){
        const pt=a?{x:mix(a.x,b.x,i/count),z:mix(a.z,b.z,i/count)}:b;
        // Raise gradually with distance, independent of input rate. A tap makes a small mound.
        const travel=press.travel+d*i/count;
        dab(pt,.14+.86*smooth(min(1,travel/min(28,1.14*s.width[s.tool]))));
        const last=press.route?.at(-1);
        if(press.route&&(!last||hypot(pt.x-last.x,pt.z-last.z)>.17))press.route.push({...pt,width:s.width[1]});
      }
      press.travel+=d;
    }
    press.last=inside?b:null;
  }

  const held=new Set();
  function switchMode(){
    held.clear();report('');hot='';
    if(s.mode==='play'){s.mode='edit';s.walk=null;return;}
    // The longest remaining painted run is the dolly. Water cuts it, as does a gap made with the eraser.
    let route=[],run=[];
    if(s.visible[1])for(const p of s.land.route){
      const k=Math.round((p.z+edge)*2)*n+Math.round((p.x+edge)*2),last=run[run.length-1];
      if(!s.land.soil[k]||level(p.x,p.z)<.06){run=[];continue;}
      let d=last?hypot(last.x-p.x,last.z-p.z):0;
      if(d>2){run=[];d=0;}
      run.push({...p,at:run.length?last.at+d:0});
      if(run[run.length-1].at>(route.at(-1)?.at||0))route=run;
    }
    const length=route.at(-1)?.at||0;
    const start=length>3?route[0]:locate({x:V.x+V.w*.5,y:V.y+V.h*.83})||s.camera;
    const breadth=length>3?min(1,start.width/8):0;
    s.walk={x:start.x,z:start.z,yaw:s.camera.yaw,pitch:-.035,travel:0,distance:0,angle:0,route,length,
      eye:1.55+.28*breadth,viewAngle:(small?.075:.21)*breadth,
      auto:!reduced&&length>3,enter:reduced?1:0,pace:0};
    if(length>3)follow();
    s.mode='play';
  }
  function follow(){
    const a=s.walk;
    function at(d){
      const j=a.route.findIndex(q=>q.at>=d);
      if(j<0)return a.route.at(-1);
      if(!j)return a.route[0];
      const p=a.route[j-1],q=a.route[j],u=(d-p.at)/(q.at-p.at);
      return {x:mix(p.x,q.x,u),z:mix(p.z,q.z,u)};
    }
    const p=at(a.travel),q=at(a.travel+8.5);
    a.x=p.x;a.z=p.z;
    if(hypot(p.x-q.x,p.z-q.z)>.1)a.yaw=Math.atan2(p.x-q.x,p.z-q.z)-a.viewAngle;
  }
  function viewpoint(){
    const q=lens(),a=s.walk;
    if(!a)return q;
    const t=smooth(a.enter),delta=a.yaw-q.yaw;
    const eye=max(0,level(a.x,a.z))+a.eye+(reduced?0:sin(a.angle)*.012);
    // Keep looking down at the bend until the eye is close to walking height.
    const tilt=t*(.32+.68*t);
    return {x:mix(q.x,a.x,t),z:mix(q.z,a.z,t),y:max(eye,mix(q.y,eye,t)),
      yaw:q.yaw+Math.atan2(sin(delta),cos(delta))*t,pitch:mix(q.pitch,a.pitch,tilt),cx:w/2,cy:h/2,f:mix(q.f,small?349:757,t)};
  }
  function travel(dt){
    const a=s.walk;
    if(a.enter<1){
      const duration=small?1.1:1.24,drop=min(dt,(1-a.enter)*duration);
      a.enter=min(1,a.enter+drop/duration);dt-=drop;
      if(!dt)return;
    }
    if(a.auto){
      const next=min(1,a.pace+dt/.42);
      const step=min(a.length-a.travel,dt*1.58*smooth((a.pace+next)*.5));
      a.pace=next;
      a.travel+=step;a.distance+=step;a.angle+=step*5;follow();
      if(a.travel>=a.length){a.auto=false;report('路到这里 · 用摇杆自由走动');}
      return;
    }
    const dx=Number(held.has('d')||held.has('arrowright'))-Number(held.has('a')||held.has('arrowleft'))+(press?.kind==='joystick'?press.u:0);
    const dz=Number(held.has('s')||held.has('arrowdown'))-Number(held.has('w')||held.has('arrowup'))+(press?.kind==='joystick'?press.v:0);
    if(!dx&&!dz)return;
    const speed=4.8*dt/max(1,hypot(dx,dz));
    const x=clamp(a.x+(cos(a.yaw)*dx+sin(a.yaw)*dz)*speed,-edge+1,edge-1);
    const z=clamp(a.z+(cos(a.yaw)*dz-sin(a.yaw)*dx)*speed,-edge+1,edge-1);
    if(level(x,z)<.06){if(!s.note)report('已到水边 · 换个方向');return;}
    const step=hypot(x-a.x,z-a.z);
    a.angle+=step*5;a.distance+=step;a.x=x;a.z=z;
  }
  const inView=p=>p.x>=V.x&&p.x<=V.x+V.w&&p.y>=V.y&&p.y<=V.y+V.h;
  const single=()=>s.tool===3&&!s.option[3];
  const selected=()=>s.land.trees.find(t=>t.id===s.selected);
  const title=()=>s.tool===6?'环视':s.tool===3?species[s.type][0]+(single()?'':'林'):options[s.tool][s.option[s.tool]];
  const panelHeight=()=>single()?0:s.tool===5?179:s.tool===3||s.tool===4?186:231;
  function controls(){
    const a=[];
    const put=(id,x,y,w,h,extra)=>a.push({id,x,y,w,h,...extra});
    const slider=(id,x,y,w,value,lo,hi,name,unit='')=>put(id,x,y,w,42,{kind:'slider',value,lo,hi,name,unit});
    if(s.walk){
      put('play',16,16,small?97:116,42);
      put('cycle',w-106,16,90,42);
      if(s.walk.length>3)put('auto',w/2-51,16,102,42);
      put('joystick',small?17:30,h-(small?132:144),114,114);
      return a;
    }
    const t=s.tool;
    function modes(x,y,width,height){
      const opts=options[t],span=width/opts.length;
      for(let j=0;j<opts.length;j++)put('opt'+j,x+span*j,y,span-3,height);
    }
    function sliders(x,y,width){
      const name=['力度','浓度','密度','树高','水深'][t],cap=t===3?155:t===4?26:100;
      slider('radius',x,y,width,s.width[t],2,36,'笔宽',' m');
      if(t<5)slider('strength',x,y+46,width,s.force[t],t===3?60:t===4?4:15,cap,name,t===4?' m':'%');
      if(t<3)slider('soft',x,y+92,width,s.soft,12,100,'柔边','%');
    }
    if(small){
      put('undo',91,4,43,45);put('redo',135,4,43,45);put('grid',183,4,43,45);
      put('cycle',230,4,66,45);put('play',300,6,82,41);
      for(let j=0;j<7;j++)put('tool'+j,5+j*54.5,517,53,56);
      if(t===6){
        put('home',13,597,90,40);slider('distance',118,587,250,s.camera.d,24,90,'距离',' m');
        slider('angle',18,649,153,Math.round(s.camera.pitch*180/Math.PI),18,78,'俯角','°');
        slider('sun',205,649,163,s.sun,0,180,'光向','°');
      }else if(t===3){
        modes(10,586,135,40);
        if(single()){
          put('remove',151,586,68,40);
          slider('size',230,581,145,Math.round((selected()?.scale||s.force[3]/100)*100),60,160,'树高','%');
        }else slider('radius',160,581,211,s.width[t],4,32,'笔宽',' m');
        for(let j=0;j<8;j++)put('asset'+j,3+j*48,635,47,105);
      }else{
        modes(13,587,368,40);slider('radius',17,640,164,s.width[t],2,36,'笔宽',' m');
        if(t<5)slider('strength',206,640,162,s.force[t],t===4?4:15,t===4?26:100,
          ['力度','浓度','密度','','水深'][t],t===4?' m':'%');
        if(t<3)slider('soft',17,692,351,s.soft,12,100,'柔边','%');
      }
    }else{
      put('undo',234,10,74,36);put('redo',314,10,74,36);
      put('play',636,9,92,38);put('home',1050,10,96,36);put('view',1151,10,109,36);
      for(let j=0;j<7;j++)put('tool'+j,228,70+j*35,34,34);
      for(let j=0;j<5;j++){
        put('layer'+j,12,138+j*35,j===0?192:160,33);
        if(j)put('eye'+j,172,138+j*35,35,33);
      }
      put('map',20,464,176,176);
      for(let j=0;j<8;j++)put('asset'+j,228+j*97,566,91,134);
      for(let j=0;j<3;j++)put('light'+j,1034+j*78,119,72,76);
      slider('sun',1037,209,221,s.sun,0,180,'光向','°');
      put('shadow',1030,260,232,34);put('grid',1030,299,232,34);
      slider('distance',1036,405,221,Math.round(s.camera.d),24,90,'距离',' m');
      slider('angle',1036,454,221,Math.round(s.camera.pitch*180/Math.PI),18,78,'俯角','°');
      if(single()){
        slider('size',1036,576,221,Math.round((selected()?.scale||s.force[3]/100)*100),60,160,'树高','%');
        put('remove',1034,644,224,41);
      }
      if(s.panel&&t!==6&&!single()){
        put('panel',271,70,178,panelHeight());put('close',414,74,30,30);
        modes(282,110,159,30);
        sliders(284,146,152);
      }else if(single())put('opt1',273,70,94,34);
    }
    return a;
  }
  function hit(p){
    return controls().reverse().find(b=>p.x>=b.x&&p.x<b.x+b.w&&p.y>=b.y&&p.y<b.y+b.h);
  }
  function activate(id){
    const j=Number(id.slice(-1));
    if(id.startsWith('layer')||id.startsWith('tool')){
      if(!small&&s.tool===j&&id.startsWith('tool')&&s.panel&&!single())s.panel=false;
      else choose(j);
    }else if(id.startsWith('eye')){
      s.visible[j]=!s.visible[j];dirty();
    }else if(id.startsWith('asset')){
      if(s.tool!==3)s.option[3]=0;
      s.type=j;s.selected=0;choose(3);
    }else if(id.startsWith('opt')){
      s.option[s.tool]=j;s.selected=0;s.panel=true;report('');
    }else if(id.startsWith('light')){s.light=j;shadowDirty=true;}
    else if(id==='cycle'){s.light=(s.light+1)%3;shadowDirty=true;}
    else if(id==='play')switchMode();
    else if(id==='auto'){
      if(s.walk.travel>=s.walk.length)s.walk.travel=0;
      s.walk.auto=!s.walk.auto;
    }else if(id==='undo'||id==='redo')history(id==='redo');
    else if(id==='home'){s.camera={...defaults};cursor=locate({x:710,y:264},s.land.height,lens(desk,defaults));}
    else if(id==='view')choose(6);
    else if(id==='grid')s.grid=!s.grid;
    else if(id==='shadow'){s.shadow=!s.shadow;shadowDirty=true;}
    else if(id==='close')s.panel=false;
    else if(id==='remove'&&selected()){
      press={};begin('移除'+species[s.type][0]);
      s.land.trees=s.land.trees.filter(t=>t.id!==s.selected);s.selected=0;
      press.changed=true;dirty();finish(false);press=null;
    }
  }
  function slide(p){
    const b=press.box;
    const v=Math.round(mix(b.lo,b.hi,clamp((p.x-b.x)/b.w,0,1)));
    if(b.id==='radius')s.width[s.tool]=v;
    else if(b.id==='strength')s.force[s.tool]=v;
    else if(b.id==='soft')s.soft=v;
    else if(b.id==='distance')s.camera.d=v;
    else if(b.id==='angle')s.camera.pitch=v*Math.PI/180;
    else if(b.id==='sun'){s.sun=v;shadowDirty=true;}
    else if(b.id==='size'){
      if(selected()){selected().scale=v/100;press.changed=true;treesDirty=shadowDirty=true;}
      else s.force[3]=v;
    }
  }
  function pickTree(p){
    const q=lens();let chosen,best=1;
    for(const t of s.land.trees){
      const y=level(t.x,t.z);
      const base=project(q,t.x,y,t.z),top=project(q,t.x,y+species[t.type][2]*t.scale,t.z);
      if(base.scale<=0)continue;
      const r=max(9,species[t.type][3]*t.scale*top.scale*.75);
      const d=hypot((p.x-(top.x+base.x)/2)/r,(p.y-mix(base.y,top.y,.53))/max(12,(base.y-top.y)*.63));
      if(d<best){best=d;chosen=t;}
    }
    return chosen;
  }
  function down(p){
    if(press)return;
    const b=hit(p);
    press={id:p.id,start:p,box:b,kind:b?.kind||'control',origin:{...s.camera}};
    if(b){
      if(b.kind==='slider'){
        if(b.id==='size'&&selected())begin('调整树高');
        slide(p);
      }else if(b.id==='joystick'){s.walk.auto=false;press.kind='joystick';move(p);}
      else if(b.id==='map'){press.kind='map';move(p);}
      return;
    }
    if(s.walk){
      press.kind='look';press.origin={...s.walk};return;
    }
    if(!inView(p)){press=null;return;}
    if(s.tool===6||p.shift){press.kind='view';cursor=null;return;}
    cursor=locate(p);
    if(!cursor){press=null;report('请在地面落笔');return;}
    if(!s.visible[s.tool]&&s.tool<5){s.visible[s.tool]=true;dirty();}
    report('');
    if(single()){
      const prior=pickTree(p);
      begin(prior?'移栽':title());
      const t=prior||grow(cursor.x,cursor.z,s.land.nextId*87);
      if(!t){
        finish(true);press=null;
        report(level(cursor.x,cursor.z)<.14?'水面不能种树':s.land.trees.length===cap?'树木已满，请先擦除':'种得太近，请留一点空隙');
        return;
      }
      s.selected=t.id;s.type=t.type;press.kind='tree';
      press.dx=t.x-cursor.x;press.dz=t.z-cursor.z;
      return;
    }
    press.kind='brush';press.travel=0;begin(title());
    if(s.tool===1)press.route=[];
    brush(p);
  }
  function move(p){
    if(p.id!==press?.id)return;
    const {kind,start,origin,box:b}=press;
    const dx=p.x-start.x,dy=p.y-start.y;
    if(kind==='brush')brush(p);
    else if(kind==='slider')slide(p);
    else if(kind==='tree'&&hypot(dx,dy)>3){
      const pt=inView(p)&&locate(p);
      if(!pt)return;
      const x=pt.x+press.dx,z=pt.z+press.dz;
      if(abs(x)>=edge-1||abs(z)>=edge-1||level(x,z)<.12){
        report('请移到岸上');return;
      }
      if(s.land.trees.some(t=>t.id!==s.selected&&hypot(t.x-x,t.z-z)<1.2))return;
      report('');Object.assign(selected(),{x,z});cursor=pt;press.changed=true;treesDirty=shadowDirty=true;dirty(false);
    }else if(kind==='map'){
      s.camera.x=(clamp((p.x-b.x)/b.w,.06,.94)-.5)*2*edge;
      s.camera.z=(clamp((p.y-b.y)/b.h,.06,.94)-.5)*2*edge;
      s.camera.y=max(0,level(s.camera.x,s.camera.z));cursor=null;
    }else if(kind==='view'){
      s.camera.yaw=origin.yaw-dx*.008;
      s.camera.pitch=clamp(origin.pitch+dy*.004,.315,1.36);
    }else if(kind==='look'&&hypot(dx,dy)>2){
      s.walk.auto=false;s.walk.yaw=origin.yaw-dx*.005;s.walk.pitch=clamp(origin.pitch-dy*.004,-.68,.74);
    }else if(kind==='joystick'){
      const u=p.x-b.x-57,v=p.y-b.y-57,scale=max(46,hypot(u,v));
      press.u=u/scale;press.v=v/scale;
    }
  }
  function up(p,cancel=false){
    if(!press||press.id!==p.id)return;
    const {kind,box:b,origin,before}=press;
    if(cancel){
      if(kind==='view'||kind==='map')s.camera=origin;
      if(kind==='look')s.walk=origin;
      if(kind==='slider'&&!before)slide({x:b.x+b.w*(b.value-b.lo)/(b.hi-b.lo)});
    }else if(p.x!=null&&kind!=='control')move(p);
    finish(cancel);press=null;
    if(kind==='brush'&&p.x!=null&&(s.tool===0||s.tool===4))cursor=inView(p)?locate(p):null;
    if(!cancel&&kind==='control'&&(p.x==null||hit(p)?.id===b.id))activate(b.id);
  }
  function hover(p){
    const b=p&&hit(p);hot=b?.id||'';
    if(!press&&!s.walk)cursor=p&&!b&&inView(p)?locate(p):null;
  }
  function blur(){
    if(press)up({id:press.id},true);
    held.clear();hot='';
    if(s.walk)s.walk.auto=false;
  }
  function key(k,repeat=false,e){
    const a=k.toLowerCase();
    if(a==='escape'){
      if(press)up({id:press.id},true);
      else if(s.walk)switchMode();
      else if(s.selected)s.selected=0;
      else s.panel=false;
      return true;
    }
    if(a==='enter'||a==='p'){
      if(!repeat){if(press)up({id:press.id},true);switchMode();}
      return true;
    }
    if(a==='l'){if(!repeat)activate('cycle');return true;}
    if(s.walk){
      if(['w','a','s','d','arrowleft','arrowup','arrowright','arrowdown'].includes(a)){
        held.add(a);s.walk.auto=false;return true;
      }
      if(a===' '&&s.walk.length>3){if(!repeat)activate('auto');return true;}
      return false;
    }
    if(a==='z'||a==='y'){history(a==='y'||!!e?.shiftKey);return true;}
    if(press)return false;
    if(/^[1-7]$/.test(a)){
      if(a==='4')s.option[3]=1;
      choose(Number(a)-1);return true;
    }
    if((a==='['||a===']')&&s.tool!==6){
      s.width[s.tool]=clamp(s.width[s.tool]+(a==='['?-2:2),2,36);return true;
    }
    const id={g:'grid',r:'home',delete:'remove',backspace:'remove'}[a];
    if(id){if(!repeat)activate(id);return true;}
    return false;
  }
  function resize(width){
    const narrow=width<660;
    if(small===narrow&&cursor!==undefined)return;
    if(press)up({id:press.id},true);
    small=narrow;w=small?390:1280;h=small?750:720;V=small?phone:desk;
    if(cursor===undefined)cursor=locate({x:710,y:264},s.land.height,lens(desk,defaults));
  }
  function tick(dt){
    if(!reduced)age+=dt;
    if(s.walk)travel(dt);
    if(notice>0&&(notice-=dt)<=0){s.note='';return true;}
    refresh+=dt;
    if(!s.walk&&(reduced||!s.land.water&&!s.land.grassCount&&!s.land.trees.length||refresh<1/30))return false;
    refresh=0;return true;
  }

  function paper(c,width,height){
    const sheet=c.canvas.ownerDocument?.createElement('canvas')||new c.canvas.constructor(width,height);
    sheet.width=width;sheet.height=height;
    return sheet;
  }
  // These sheets contain individual sprigs, never a camera-facing image of a tree.
  function sprig(c,kind){
    const page=paper(c,256,256),g=page.getContext('2d');
    let index=437;const rand=()=>seed(++index);
    const stroke=(x,y,X,Y,r,col)=>path(g,[x,y,X,Y],col,r);
    g.lineCap='round';
    if(kind==='bark'||kind==='birch'||kind==='log'){
      const birch=kind==='birch';
      g.fillStyle=birch?'#e6e5d9':kind==='log'?'#d4cfc5':'#cec6bc';g.fillRect(0,0,256,256);
      for(let j=0;j<800;j++){
        const x=rand()*256,y=rand()*280-48;
        path(g,[x,y,x+rand()*3-1.5,y+rand()*26,x+rand()*4-2,y+22+rand()*44],
          rand()>.5?'#44363250':'#fffcf545',.4+rand()*2.2);
      }
      if(birch){
        // Horizontal lenticels, split patches of dark inner bark and their curling paper edges.
        for(let i=0;i<214;i++){
          const x=rand()*256,y=rand()*256,b=.4+rand()**3*3;
          stroke(x,y+1,x+6+rand()*39,y+rand()*3,b*.74,'#fffef1b5');
          stroke(x,y,x+4+rand()*48,y+rand()*2,b,'#39352883');
        }
        for(let i=0;i<18;i++){
          const x=rand()*256,y=rand()*256,d=9+rand()*31;
          for(let j=-5;j<=5;j++){
            const r=(1-abs(j)*.156)*d;
            stroke(x-r*rand(),y+j*1.35,x+r*rand(),y+j*1.35+.5,1.9,j===-5?'#fffef1':'#242321e8');
          }
        }
      }else if(kind==='log'){
        // Broken fibres, raised edges and patches of lichen on the bark half of the sheet.
        for(let j=0;j<375;j++){
          const x=128+rand()*128,y=rand()*284-24,d=5+rand()**2*47,r=.4+rand()*1.7;
          const u=x+rand()*4-2,v=y+d*.58,z=u+rand()*4-2;
          path(g,[x,y,u,v,z,y+d],rand()<.4?'#61493f6b':'#593f3147',r);
          stroke(u+1,v,z+1,y+d,.54,'#fff9e385');
        }
        for(let j=0;j<36;j++){
          const x=128+rand()*128,y=rand()*256;
          for(let a=0;a<15;a++)oval(g,x+(rand()-.5)*8,y+(rand()-.5)*25,rand()*1.8,rand()*3,
            a%2?'#827a466a':'#d7e1a35e');
        }
        g.fillStyle='#422f24';g.fillRect(0,0,128,128);
        for(let i=21;i>0;i--)oval(g,64-i*.27,64+i*.11,2.7*i,2.63*i,i%2?'#deb67c':'#caa46e');
        for(let i=0;i<5;i++){
          const a=tau*rand();
          stroke(64+cos(a)*25,64+sin(a)*25,64+cos(a)*59,64+sin(a)*59,2,'#48372b');
        }
      }
    }else if(kind==='fir'){
      stroke(128,255,124,14,4,'#928473');
      for(let j=0;j<40;j++){
        const side=j%2?1:-1,r=1-j/46,y=235-j*5.25;
        const x=128+side*(56+rand()*60)*r,Y=y-22-rand()*35;
        stroke(127,y,x,Y,4,'#a4a8a0');
        for(let k=0;k<36;k++){
          const f=k/36,u=mix(127,x,f),v=mix(y,Y,f);
          const light=Math.round(155+rand()*98);
          stroke(u,v,u+side*(6+rand()*19),v-10-rand()*13+(k%2?24:0),1.6+rand()*1.7,'rgb('+light+','+light+','+light+')');
        }
      }
    }else{
      const droop=kind==='willow',large=kind==='papery',sprays=large?7:11;
      for(let j=0;j<sprays;j++){
        const a=(j/(sprays-1)-.5)*2.65,x=127+sin(a)*(73+rand()*43),y=125-cos(a)*95+rand()*35;
        const ox=129+rand()*58-29,oy=228+rand()*22;
        stroke(ox,oy,x,y,2,'#ac9062');
        const count=large?12:22;
        for(let k=0;k<count;k++){
          const t=.1+.9*k/count;
          const u=mix(ox,x,t)+rand()*36-18,v=mix(oy,y,t)+rand()*39-19;
          const size=(.82+rand()*.82)*(large?11:droop?13:9),light=floor(175+rand()*80);
          const shade='rgb('+light+','+min(light+5,255)+','+(light-8)+')';
          g.save();g.translate(u,v);g.rotate(droop?.45*(rand()-.5):a+rand()*3-1.5);
          g.scale(droop?.23:large?.83:.61,1);g.beginPath();g.moveTo(0,-size);
          if(large){
            for(const sign of [1,-1]){
              g.beginPath();
              g.moveTo(0,-size);
              for(let i=1;i<=16;i++){
                const f=i/16,width=sin(Math.PI*f)*(.47+f*.79)*(i%2?.82:1);
                g.lineTo(sign*size*width,(f*2-1)*size);
              }
              g.fillStyle=shade;g.fill();
            }
          }else{
            g.quadraticCurveTo(size*1.35,-size*.1,0,size);g.quadraticCurveTo(-size*1.35,0,0,-size);
            g.fillStyle=shade;g.fill();
          }
          if(large){
            g.fillStyle='#716c4049';g.fill();
            for(let i=-1;i<=1;i++)stroke(0,size*(.21+i*.33),size*.55,size*(i*.32-.09),.65,'#fffbd897');
          }
          stroke(0,-size*.8,0,size,1.3,'#ffffee7a');g.restore();
        }
      }
    }
    const tex=new THREE.CanvasTexture(page);
    tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
    tex.anisotropy=4;return tex;
  }
  function treeModel(type){
    const T=THREE,[,colour,height,radius]=species[type],spruce=type===3,needle=spruce||type===5,willow=type===7;
    const wood=new T.Color(type===1?0xf9f4de:type===6?0x604639:spruce?0xab835f:0x826149);
    const base=new T.Color(colour);
    let key=87003*(type+1);const rand=()=>seed(++key);
    const pt=(x,y,z)=>new T.Vector3(x,y,z);
    function batch(){
      const pos=[],normal=[],col=[],uv=[],faces=[];
      return {
        vertex(p,n,c,a,b){pos.push(p.x,p.y,p.z);normal.push(n.x,n.y,n.z);col.push(c.r,c.g,c.b);uv.push(a,b);},
        face(a,b,c,d){faces.push(a,b,c,a,c,d);},get size(){return pos.length/3;},
        mesh(){
          const g=new T.BufferGeometry();
          for(const [name,arr,dim] of [['position',pos,3],['normal',normal,3],['color',col,3],['uv',uv,2]])
            g.setAttribute(name,new T.Float32BufferAttribute(arr,dim));
          g.setIndex(faces);return g;
        }
      };
    }
    const stems=batch(),leaves=batch();
    function branch(a,b,r,s,sides=5){
      const axis=b.clone().sub(a).normalize(),u=pt(1,0,0).cross(axis).normalize(),v=axis.clone().cross(u);
      const ix=stems.size;
      for(let j=0;j<=sides;j++){
        const f=j/sides,normal=u.clone().multiplyScalar(cos(tau*f)).addScaledVector(v,sin(tau*f));
        const tint=wood.clone().multiplyScalar(.77+rand()*.35);
        stems.vertex(a.clone().addScaledVector(normal,r).addScaledVector(axis,-.16*r),normal,tint,f,a.y*.56);
        stems.vertex(b.clone().addScaledVector(normal,s).addScaledVector(axis,.16*s),normal,tint,f,b.y*.56);
        if(j){const k=ix+2*j;stems.face(k-2,k,k+1,k-1);}
      }
    }
    function spray(p,a,pitch,w,h,shade){
      const tangent=pt(cos(a),0,-sin(a)).multiplyScalar(.5*w);
      const up=pt(sin(a)*cos(pitch),sin(pitch),cos(a)*cos(pitch)).multiplyScalar(h*.5);
      const normal=pt(.42*sin(a)+p.x/radius,.66+rand()*.78,.42*cos(a)+p.z/radius).normalize();
      const tint=base.clone().multiplyScalar(shade*(.71+rand()*.69));
      tint.r*=.76+.55*rand();tint.g*=.8+rand()*.32;
      if(type===1)tint.multiplyScalar(1.25);
      if(spruce)tint.multiplyScalar(1.14);
      const ix=leaves.size;
      for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
        const at=p.clone().addScaledVector(tangent,u*2-1).addScaledVector(up,v*2-1);
        leaves.vertex(at,normal,tint.clone().multiplyScalar(v?1.38:.64),u,v);
      }
      leaves.face(ix,ix+1,ix+2,ix+3);
    }
    const spread=needle?.11:.42;
    const center=t=>pt(spread*sin(5*t)*t,t*height,spread*cos(6*t)*t);
    const trunk=type===1?.168:needle?.18:type===0?.37:.25;
    for(let i=0;i<8;i++){
      const a=i/8,b=(i+1)/8;
      branch(center(a),center(b),trunk*(1-a*.96)*(i?1:1.28),trunk*(1-b*.96),9);
      const ang=i*2.39;
      const spread=type===1?.48:.89;
      branch(center(type===1?.032:.078),pt(spread*cos(ang),-.24,spread*sin(ang)),trunk*.61,.034);
    }
    if(needle){
      // Pruned lower whorls leave light between spruces. Their uneven edge turns with each tree.
      for(let j=0;j<(spruce?12:14);j++){
        const t=spruce?.257+j*.062:.065+j*.066,r=radius*(spruce?1-.86*t:.28+.7*sin((t+.1)*2.87));
        const arms=spruce?6+j%3:9;
        for(let k=0;k<arms;k++){
          const a=k*tau/arms+j*2.4+rand()*.28,d=r*(.71+rand()*.41);
          const start=center(spruce?t+.094*sin(a)*(1-t):t),pitch=spruce?.1+rand()*.23:.78;
          const dir=pt(sin(a),sin(pitch),cos(a)).normalize();
          const w=spruce?d*.57+.29:d*.67+.38,h=spruce?d*.49+.53:d*.62+.69;
          branch(start,start.clone().addScaledVector(dir,.81*d),.043,.013,4);
          for(let l=0;l<3;l++){
            const mid=start.clone().addScaledVector(dir,d*(.32+l*.21));mid.y+=rand()*.25;
            spray(mid,a+(rand()-.5)*.8,pitch+rand()*.48,w,h,.88+t*.49);
          }
        }
      }
      for(let i=0;i<13;i++)spray(center(.94),tau*i/13,1.17,.54,1.45,1.6);
      if(spruce)for(let i=0;i<3;i++){
        const p=center(.125+.035*i),a=2.4*i;
        branch(p,p.clone().add(pt(.4*cos(a),.12,.4*sin(a))),.043,.014,4);
      }
    }else{
      const count=type===1?17:22;
      for(let j=0;j<count;j++){
        const u=(j+.15)/count,a=j*2.397+rand()*.5;
        const t=(type===1?.145:type===2?.205:type===4?.134:.32)+u*(type===4?.72:.54);
        const rad=radius*(.54+rand()*.29)*(type===4?1.06-u*.42:Math.sqrt(1-u**2));
        const start=center(t),elbow=start.clone().add(pt(sin(a)*rad*.42,.23+rand()*.6,cos(a)*rad*.42));
        branch(start,elbow,trunk*(1-u*.8)*.49,.044);
        for(let k=0;k<4;k++){
          const az=a+(k-1.5)*.48,d=rad*(.37+rand()*.39);
          const rise=(.22+rand()*.72)*(1.2-.76*u);
          const end=elbow.clone().add(pt(sin(az)*d,rise+(type===4?.47*sin(a*2):0),cos(az)*d));
          branch(elbow,end,.057,.014,4);
          const size=type===1?1.39:type===4?1.55:1.8;
          for(let i=0;i<5;i++){
            const yaw=az+tau*i/5+rand(),tilt=rand()*(type===1?1.04:1.28)+(type===1?.48:.07);
            const p=end.clone().add(pt(sin(yaw)*size*.23,rand()*.82-.16,cos(yaw)*size*.23));
            spray(p,yaw,tilt,size*(.71+.56*rand()),size*(.6+.53*rand()),.8+.79*u);
          }
          if(willow&&u<.72)for(let l=0;l<4;l++){
            const p=end.clone().add(pt(rand()*.7-.35,-.67-rand()*.55,rand()*.7-.35));
            spray(p,az+rand()-.5,-1.45,.7,1.62+rand()*1.36,1.06);
          }
        }
      }
    }
    return [stems.mesh(),leaves.mesh()];
  }

  function understory(kind){
    const T=THREE,pos=[],normal=[],col=[],tri=[],flex=[];
    let response=0;
    function point(a,r,y,color){
      pos.push(r*cos(a),y,r*sin(a));normal.push(.32*cos(a),.94,.32*sin(a));
      flex.push(response);
      const c=new T.Color(color);col.push(c.r,c.g,c.b);
    }
    if(kind!=='bud'){
      const fine=kind==='fine'||kind==='oats',oats=kind==='oats';
      for(let j=0;j<(oats?7:fine?12:8);j++){
        const a=2.397*j,h=(oats?.262:fine?.145:.19)+.31*seed(j+16),b=.067+.19*seed(j+61),k=pos.length/3;
        const tip=oats?0xe1c67c:j%4?0xadc358:0xd9c378,base=fine?.014:.017,mid=fine?.092:.098;
        response=oats?.54+.46*seed(j+884):fine?.14+.16*seed(j+338):0;
        point(a-1,base,-.022,0x374521);point(a+1,base,-.022,0x475323);
        point(a-mid,b*.47,h*.68,0x778437);point(a+mid,b*.47,h*.68,0x829444);
        point(a,b,h,tip);tri.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4);
        if(oats||fine&&j%3===0){
          const d=.025+.053*seed(47+j),y=.08+seed(16+j)*.066;
          point(a-.067,b+d*.35,h+y*.42,0xe9c87e);point(a+.067,b+d*.35,h+y*.42,0xfff9c8);
          point(a,b+d,h+y,0xffe6ab);tri.push(k+4,k+5,k+6,k+5,k+6,k+7);
        }
        if(fine&&j%2){
          const index=pos.length/3,lean=a+.41,r=.062+.066*seed(j+171);
          point(lean-.27,r,-.036,0x535125);point(lean+.27,r,-.036,0x5d5a28);
          point(lean,.183+b*.79,h*(.42+.2*seed(j+27)),0xb8b766);tri.push(index,index+1,index+2);
        }
      }
    }else{
      // Three unequal stems, each with a spiral of half-open bells and a pale tip.
      for(let j=0;j<3;j++){
        const a=j*2.39,k=pos.length/3,h=[.523,.393,.47][j],r=[.045,.187,.12][j];
        point(a-1,.011,0,0x354722);point(a+1,.011,0,0x455729);
        point(a-.044,r*.52,h*.56,0x8c944d);point(a+.044,r*.52,h*.56,0xb1a55f);
        point(a,r,h,0xc78889);
        tri.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4);
        for(let b=0;b<6;b++){
          const off=pos.length/3,u=a+b*2.399,y=h*(.59+.079*b+.023*seed(j*11+b));
          const d=r*(.52+(y/h-.56)*1.09),w=(.056-.0058*b)*(.67+.56*seed(173+j*13+b));
          point(a,d,y,j===1?0x962658:0xae3f69);
          for(let petal=-1;petal<=1;petal++){
            const dir=u+petal*.85,x=d*cos(a)+w*cos(dir),z=d*sin(a)+w*sin(dir);
            point(Math.atan2(z,x),hypot(x,z),y+w*(petal?.51:1.04),b===5?0xffced8:petal?0xcf669c:0xf49cba);
          }
          tri.push(off,off+1,off+2,off,off+2,off+3,off+1,off+2,off+3);
        }
      }
    }
    const g=new T.InstancedBufferGeometry();
    g.setAttribute('flex',new T.Float32BufferAttribute(flex,1));
    for(const [name,data] of [['position',pos],['normal',normal],['color',col]])g.setAttribute(name,new T.Float32BufferAttribute(data,3));
    g.setIndex(tri);
    const count=kind==='fine'?28000:kind==='oats'?512*32:total*(kind==='bud'?1:3);
    g.setAttribute('tuft',new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage));
    g.instanceCount=0;return g;
  }
  function fallenWood(){
    const T=THREE,pos=[],normal=[],uv=[],faces=[];
    // The branch stubs and the two torn ends share one bark / heartwood atlas and draw call.
    for(const [top,bottom,length,angle,y] of [[.166,.24,2,0,0],[.042,.083,.4,1.31,.31],[.028,.067,.32,-1.47,-.59]]){
      const piece=new T.CylinderGeometry(top,bottom,length,angle?7:16,angle?3:12),offset=pos.length/3;
      const {position,normal:norm,uv:coord}=piece.attributes;
      for(let i=0;i<position.count;i++){
        const x=position.getX(i),z=position.getZ(i),v=position.getY(i),u=coord.getX(i),t=coord.getY(i);
        const bark=abs(norm.getY(i))<.5;
        uv.push(bark?.51+.48*u:.25+.494*(u-.5),bark?t:.75+.494*(t-.5));
        const scale=1+.071*sin(17*x+12*z+v*2.7)+.042*sin(54*x+24*z+v*4.3);
        position.setXYZ(i,x*scale,v+.066*sin(32*z+39*x+v),z*scale);
      }
      piece.computeVertexNormals();
      piece.rotateZ(angle).rotateY(angle*1.49).translate(-sin(angle)*cos(angle*1.49)*.26,y,sin(angle)*sin(angle*1.49)*.26);
      pos.push(...position.array);normal.push(...norm.array);
      for(const index of piece.index.array)faces.push(offset+index);
    }
    const g=new T.BufferGeometry();
    for(const [name,data] of [['position',pos],['normal',normal],['uv',uv]])g.setAttribute(name,new T.Float32BufferAttribute(data,name==='uv'?2:3));
    g.setIndex(faces);return g;
  }
  function landscape(c,renderer){
    const T=THREE,scene=new T.Scene(),camera=new T.PerspectiveCamera(),sun=new T.DirectionalLight(),sky=new T.HemisphereLight();
    scene.fog=new T.Fog(0xd0e3e8,48,193);scene.add(sky,sun,sun.target);
    sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
    Object.assign(sun.shadow.camera,{left:-57,right:57,top:57,bottom:-57,near:1,far:240});
    sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.043;sun.shadow.bias=-.00019;sun.shadow.radius=1.6;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
    const noise=new Uint8Array(512*512*4),bath=new Uint8Array(total);
    for(let i=0;i<noise.length;i++)noise[i]=seed(i+7041)*255;
    const tex=new T.DataTexture(noise,512,512);tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
    const coast=new T.DataTexture(bath,n,n,T.RedFormat);
    coast.magFilter=coast.minFilter=T.LinearFilter;coast.needsUpdate=true;
    const u={uWind:{value:0},uGrain:{value:tex},uPoint:{value:new T.Vector3()},uLayers:{value:new T.Vector3()},
      uLevel:{value:coast},uSky:{value:new T.Color()},uSide:{value:edge}};
    // Keep Lambert's shadow receivers and fog while varying pigment and wind.
    function material(name,parameters,vars,vertex,fragment='',common=''){
      const m=new T.MeshLambertMaterial(parameters);
      m.customProgramCacheKey=()=>name;
      m.onBeforeCompile=shader=>{
        Object.assign(shader.uniforms,u);
        shader.vertexShader=vars+common+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+vertex);
        shader.fragmentShader=common+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+fragment);
        if(name==='canopy'||name==='meadow')shader.fragmentShader=shader.fragmentShader.replace(
          '#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal *= faceDirection;');
      };
      return m;
    }
    const pigment=material('ground',{},'attribute vec4 layers;\n','vPosition=position; vMix=layers;',`
      vec2 p = vPosition.xz;
      vec3 grain = texture2D(uGrain,p*.047).rgb;
      vec3 under = texture2D(uGrain,p*.0035).rgb;
      vec3 moss = texture2D(uGrain,p*.00039).rgb;
      float cover = vMix.y*uLayers.y;
      float dirt = clamp(vMix.x + (under.b-.5)*.24*min(1.,vMix.x*4.),0.,1.)*uLayers.x;
      dirt *= 1.-smoothstep(.035,.45,cover)*(.76+.24*under.g);
      float luma = .57*moss.r+.25*under.r+.18*grain.x;
      vec3 meadow = mix(vec3(.168,.248,.076),vec3(.284,.36,.15),luma);
      meadow *= 1.+(moss.g-.5)*.048+(under.g-.5)*.05+(grain.g-.5)*.12;
      meadow = mix(meadow,vec3(.128,.206,.041)*(.71+luma*.43),.91*cover);
      meadow *= 1.+cover*(.32*(under.b-.5)+.39*(grain.r-.5));
      vec3 soil = vMix.z<.5?vec3(.393,.182,.087):vMix.z<1.5?vec3(.657,.491,.278):vec3(.26,.253,.225);
      soil *= .63 + grain.y*.39 + under.x*.21 + moss.b*.15;
      soil += .094*smoothstep(.71,.95,grain.z)*smoothstep(.52,.9,under.z);
      vec3 field = mix(meadow,soil,dirt);
      float beach = 1.-smoothstep(.025,.43,vPosition.y+.14*(grain.y-.5)+.19*(under.z-.5));
      field = mix(field,vec3(.49,.365,.186)*(.8+.34*grain.x),beach);
      vec2 cells = p*.25;
      vec2 line = abs(fract(cells-.5)-.5)/max(fwidth(cells),vec2(.0001));
      float grid = 1.-smoothstep(.03,.89,min(line.x,line.y));
      field *= 1.-.185*grid*uLayers.z*(1.-cover*.82)*(1.-dirt*.45);
      field *= 1.-min(.59,vMix.w);
      if(uPoint.z>0.){
        float dist = length(uPoint.xy-p)/uPoint.z;
        field = mix(field,vec3(.10,.74,.72),.34*(1.-smoothstep(0.,1.,dist)));
      }
      diffuseColor.rgb=field;
    `,`
      varying vec3 vPosition;
      varying vec4 vMix;
      uniform sampler2D uGrain;
      uniform vec3 uPoint, uLayers;
    `);
    const g=new T.PlaneGeometry(2*edge,2*edge,n-1,n-1);g.rotateX(-Math.PI/2);
    g.setAttribute('layers',new T.BufferAttribute(new Float32Array(total*4),4).setUsage(T.DynamicDrawUsage));
    const ground=new T.Mesh(g,pigment);ground.frustumCulled=false;ground.receiveShadow=true;ground.castShadow=true;
    pigment.shadowSide=T.FrontSide;scene.add(ground);
    const waterMaterial=material('river',{},'','vPosition=position;',`
      vec2 p=vPosition.xz;
      vec2 uv=(p*2.+2.*uSide+.5)/(4.*uSide+1.);
      float deep=max(0.,3.-texture2D(uLevel,uv).r*6.);
      vec2 wave=vec2(p.x*.62,p.y)*.005;
      float ripple=texture2D(uGrain,wave+vec2(.00083,.00052)*uWind).r;
      float crossWave=texture2D(uGrain,wave*vec2(.63,1.52)-uWind*.00041).b;
      vec3 water=mix(vec3(.164,.548,.469),vec3(.019,.246,.32),smoothstep(.01,1.37,deep));
      water+=vec3(.084,.083,.05)*(ripple+crossWave-.92);
      float glint=smoothstep(.81,.98,.46*ripple+.54*crossWave);
      float foam=1.-smoothstep(.012,.115,.85*deep+.06*(ripple-.5));
      vec3 look=normalize(cameraPosition-vPosition);
      water=mix(water,uSky,pow(1.-clamp(look.y,0.,1.),4.)*.74);
      diffuseColor.rgb=water+(glint*.71+foam*.32)*vec3(.87,.99,.96);
    `,`
      varying vec3 vPosition;
      uniform sampler2D uGrain, uLevel;
      uniform float uWind,uSide;
      uniform vec3 uSky;
    `);
    const water=new T.Mesh(new T.PlaneGeometry(edge*2,edge*2).rotateX(-Math.PI/2),waterMaterial);
    water.receiveShadow=true;scene.add(water);
    const glade=material('meadow',{vertexColors:true,side:T.DoubleSide},`
      attribute vec4 tuft; attribute float flex; uniform float uWind;
    `,`
      vec2 p=tuft.xz;
      float a=p.x*23.68+p.y*17.82;
      float variation=fract(a*3.68);
      float gust=sin(dot(p,vec2(.58,.42))-uWind*1.86);
      float flutter=cos(a*.45+uWind*3.79+flex*5.7);
      float wind=gust+.39*cos(p.y*1.46-uWind*2.8)+.22*flutter;
      transformed.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*position.xz;
      float bend=position.y*position.y;
      transformed.xz+=bend*vec2(.38*wind+.46*(variation-.5),.18*gust+.12*flutter);
      // Stems share a gust, while flexible seedheads around logs lag by different amounts.
      transformed.xz+=bend*flex*vec2(.17*gust+.27*flutter,.074*wind-.26*flutter);
      transformed.y*=tuft.w*(1.-flex*bend*.11*wind*wind);
      transformed.xz*=.77+.32*tuft.w+.31*(variation-.5);
      transformed+=tuft.xyz;
      vColor.rgb*=(.73+.56*variation)*(1.+bend*(.32*gust+.16*flutter));
    `);
    const grass=new T.Mesh(understory('blade'),glade),flowers=new T.Mesh(understory('bud'),glade),fine=new T.Mesh(understory('fine'),glade);
    const oats=new T.Mesh(understory('oats'),glade);
    for(const mesh of [grass,flowers,fine,oats]){mesh.frustumCulled=false;mesh.receiveShadow=true;scene.add(mesh);}
    const gravel=new T.DodecahedronGeometry(1,1),nodes=gravel.attributes.position;
    for(let i=0;i<nodes.count;i++){
      const x=nodes.getX(i),y=nodes.getY(i),z=nodes.getZ(i),scale=.95+.096*sin(11*x+9*y+5*z);
      nodes.setXYZ(i,x*scale,y*scale,z*scale);
    }
    gravel.computeVertexNormals();
    const stone=material('stone',{},'','vStone=position;',`
      vec2 uv=vec2(vStone.x+.47*vStone.z,vStone.y+.72*vStone.z);
      vec3 grit=texture2D(uGrain,uv*.135).rgb;
      float fleck=texture2D(uGrain,uv*.018).b;
      diffuseColor.rgb*=.46+.64*grit.y+.47*fleck;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.21,.236,.07),smoothstep(.64,.86,fleck+.15*grit.x)*.69);
      diffuseColor.rgb*=.55+.45*smoothstep(-.4,.8,vStone.y);
    `,'varying vec3 vStone; uniform sampler2D uGrain;\n');
    const rocks=new T.InstancedMesh(gravel,stone,8192);
    const logs=new T.InstancedMesh(fallenWood(),new T.MeshLambertMaterial({map:sprig(c,'log')}),512);
    for(const mesh of [rocks,logs]){
      mesh.count=0;mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;scene.add(mesh);
    }
    const sway=`
      vec3 root=instanceMatrix[3].xyz;
      float wave=dot(root.xz,vec2(.58,.42))-uWind*1.86;
      float gust=sin(wave+.24*position.y)+.41*sin(position.y*.77-uWind*2.13);
      vec2 downwind=normalize(vec2(instanceMatrix[0].x,instanceMatrix[2].x));
      transformed.xz+=downwind*.02*gust*position.y;
    `;
    const barks=['bark','birch'].map(kind=>material('trunk',{vertexColors:true,map:sprig(c,kind)},'uniform float uWind;\n',sway));
    const mats=['leaf','fir','willow','papery'].map(kind=>material('canopy',{map:sprig(c,kind),vertexColors:true,
      side:T.DoubleSide,alphaTest:.29,alphaToCoverage:true},'uniform float uWind;\n',`
      ${sway}
      vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
      float rustle=sin(dot(p,vec3(2.44,2.1,1.78))-uWind*4.4);
      transformed.xz+=(downwind*.095*gust+vec2(.086,.048)*rustle)*uv.y;
      transformed.y+=(.078*rustle+.051*gust)*uv.y;
      vColor.rgb*=1.+(.25*rustle+.12*gust)*uv.y;
    `));
    const models=species.map((attr,i)=>treeModel(i).map((geo,j)=>{
      const mesh=new T.InstancedMesh(geo,j?mats[i===3||i===5?1:i===7?2:i===1?3:0]:barks[i===1?1:0],cap);
      mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;scene.add(mesh);return mesh;
    }));
    // Render the catalogue once from the same models used for placement.
    const preview=new T.OrthographicCamera(-38.4,38.4,10.5,-.35,.1,100);
    preview.position.set(0,2.1,26);preview.lookAt(0,2.1,0);preview.top-=2.1;preview.bottom-=2.1;preview.updateProjectionMatrix();
    sky.color.set(0xe4efff);sky.groundColor.set(0xffe2b9);sky.intensity=2.24;
    sun.color.set(0xfffbe9);sun.position.set(-46,69,55);sun.intensity=2.45;
    ground.visible=water.visible=false;scene.fog=null;
    const matrix=new T.Matrix4(),tint=new T.Color();
    models.forEach((list,i)=>list.forEach(mesh=>{
      mesh.count=1;mesh.setMatrixAt(0,matrix.makeTranslation((i-3.5)*9.6,0,0));mesh.setColorAt(0,tint);
    }));
    sun.castShadow=false;renderer.setClearColor(0,0);renderer.render(scene,preview);sun.castShadow=true;
    atlas=paper(c,renderer.domElement.width,renderer.domElement.height);
    atlas.getContext('2d').drawImage(renderer.domElement,0,0);
    scene.fog=new T.Fog(0xd0e3e8,50,207);ground.visible=true;
    return {scene,camera,sky,sun,ground,water,models,matrix,tint,grass,flowers,fine,oats,rocks,logs,bath,coast,u};
  }

  function upload(){
    const {ground,water,models,matrix,tint,grass,flowers,oats,rocks,logs,bath,coast}=world;
    const {position,normal,layers}=ground.geometry.attributes,l=s.land,H=l.height;
    if(terrainDirty){
      for(let j=0;j<n;j++)for(let i=0;i<n;i++){
        const k=i+j*n,x=H[i?k-1:k]-H[i===n-1?k:k+1],z=H[j?k-n:k]-H[j===n-1?k:k+n];
        const d=1/Math.sqrt(1+x*x+z*z);
        position.setY(k,H[k]);normal.setXYZ(k,x*d,d,z*d);
        bath[k]=clamp(Math.round((H[k]+3)*42.5),0,255);
      }
      position.needsUpdate=normal.needsUpdate=coast.needsUpdate=true;
    }
    water.visible=s.visible[4]&&l.water>0;
    if(fieldDirty){
      let count=0,tips=0;
      rocks.count=0;
      const size=new THREE.Vector3();
      const stems=grass.geometry.attributes.tuft,buds=flowers.geometry.attributes.tuft;
      for(let k=0;k<total;k++){
        const mask=l.grass[k],soil=l.soil[k];
        layers.setXYZ(k,soil/255,population[mask&7]/3,l.tint[k]);
        const shore=H[k]<.31&&H[k]>-.03&&s.visible[4],verge=soil>11&&soil<179&&s.visible[1];
        const outcrop=mask&&s.visible[2]&&soil<52&&seed(k+97)<.009;
        if(outcrop||(shore||verge)&&seed(947+k)<(shore?.36:.19)){
          const x=k%n*.5-edge,z=floor(k/n)*.5-edge;
          const radius=outcrop?.35+.54*seed(k+803):.043+.29*seed(994+k)**4;
          for(let j=0;j<(outcrop?3:1)&&rocks.count<rocks.instanceMatrix.count;j++){
            const r=radius*(j?.31+.29*seed(k+j):1),a=tau*seed(143+k+j),d=j?radius*(.89+.65*seed(k-j)):0;
            const u=x+d*cos(a),v=z+d*sin(a),base=level(u,v);
            if(j&&(!l.grass[Math.round((v+edge)*2)*n+Math.round((u+edge)*2)]||base<.08))continue;
            matrix.makeRotationY(a).scale(size.set(r*1.17,r*.82,r*.91)).setPosition(u,base+r*.13,v);
            tint.setHex(shore?0x9b9e8d:outcrop?0x92969e:0x978b79).multiplyScalar(.75+seed(242+k+j)*.58);
            rocks.setMatrixAt(rocks.count,matrix);rocks.setColorAt(rocks.count++,tint);
          }
        }
        if(!mask)continue;
        const x0=k%n*.5-edge,z0=floor(k/n)*.5-edge;
        const patch=.44*sin(.66*x0+1.6*z0)+.31*cos(1.47*x0-.39*z0)+.25*sin(2.12*x0+.5*z0);
        const vigor=(1-.65*min(1,soil/171))*(.93-.29*patch);
        const budsHere=(mask&8)&&soil<90&&patch+seed(k+817)*.34>.57;
        for(let j=0;j<3;j++){
          if(!(mask&(1<<j)))continue;
          const i=9*k+3*j,x=x0+(seed(i+4)-.5)*.49,z=z0+(seed(i+5)-.5)*.49;
          const y=level(x,z),scale=.69+.59*seed(i+6);
          stems.setXYZW(count++,x,y,z,scale*vigor);
          if(budsHere)buds.setXYZW(tips++,x,y,z,scale*(.74+.23*patch+.32*seed(i+872)));
        }
      }
      grass.geometry.instanceCount=count;flowers.geometry.instanceCount=tips;
      rocks.visible=rocks.count>0;
      if(rocks.visible)rocks.instanceMatrix.needsUpdate=rocks.instanceColor.needsUpdate=true;
      world.fineCenter=null;
      for(const attr of [stems,buds]){
        attr.clearUpdateRanges();attr.addUpdateRange(0,max(4,4*(attr===stems?count:tips)));attr.needsUpdate=true;
      }
    }
    if(treesDirty||fieldDirty){
      // Fallen logs belong to the painted meadow. Check both ends, then fit the axis to the slope.
      logs.count=0;
      const grain=oats.geometry.attributes.tuft;
      let ears=0;
      const up=new THREE.Vector3(0,1,0),dir=new THREE.Vector3(),turn=new THREE.Quaternion(),size=new THREE.Vector3();
      if(s.visible[2]&&s.visible[3]&&l.grassCount&&l.trees.length)for(let j=12;j<n-6;j+=12)for(let i=12;i<n-6;i+=12){
        const k=i+j*n;
        if(!l.grass[k]||l.soil[k]>50)continue;
        const dx=H[k+1]-H[k-1],dz=H[k+n]-H[k-n];
        if(hypot(dx,dz)<.14&&seed(415+k)<.77)continue;
        const uphill=min(1,.34/hypot(dx,dz));
        const x=i*.5-edge+seed(k+218)-.24+dx*uphill,z=j*.5-edge+seed(k+219)-.23+dz*uphill;
        const a=Math.atan2(dx,-dz)+.99*(seed(k+820)-.5),r=.89+.56*seed(k+43);
        const u=r*cos(a),v=r*sin(a);
        const clear=(x,z)=>{
          const cell=Math.round((z+edge)*2)*n+Math.round((x+edge)*2);
          return l.grass[cell]&&l.soil[cell]<90&&level(x,z)>.1;
        };
        if(!clear(x-u,z-v)||!clear(x+u,z+v)||!clear(x,z))continue;
        let nearest=Infinity;
        for(const t of l.trees)nearest=min(nearest,(t.x-x)**2+(t.z-z)**2);
        if(nearest>(6.5**2)||nearest<(r+.36)**2)continue;
        const low=level(x-u,z-v),high=level(x+u,z+v),h=.5*(low+high),scale=.86+.63*seed(k+44);
        if(abs(h-level(x,z))>.18)continue;
        dir.set(u,(high-low)*.5,v);
        size.set(scale,dir.length(),scale);
        matrix.makeRotationFromQuaternion(turn.setFromUnitVectors(up,dir.normalize())).scale(size).setPosition(x,h+.145*scale,z);
        logs.setMatrixAt(logs.count,matrix);
        tint.setHex(0xa08c76).multiplyScalar(.76+.39*seed(k+401));logs.setColorAt(logs.count++,tint);
        // The tall seedheads follow both sides of the timber, stopping at bare soil or water.
        for(let side=-1;side<=1;side+=2)for(let b=0;b<16;b++){
          const id=101*k+side*31+b,along=(b+seed(id))/7.3-1.09,across=side*(.21*scale+.24*seed(id+81))/r;
          const X=x+along*u-across*v,Z=z+along*v+across*u;
          if(clear(X,Z))grain.setXYZW(ears++,X,level(X,Z),Z,.65+.44*seed(id+96));
        }
      }
      oats.visible=ears>0;oats.geometry.instanceCount=ears;
      grain.clearUpdateRanges();grain.addUpdateRange(0,max(4,4*ears));grain.needsUpdate=true;
      logs.visible=logs.count>0;
      if(logs.visible)logs.instanceMatrix.needsUpdate=logs.instanceColor.needsUpdate=true;
    }
    if(treesDirty){
      const size=new THREE.Vector3();
      for(const list of models)for(const mesh of list)mesh.count=0;
      for(let i=0;i<total;i++)layers.setW(i,0);
      if(s.visible[3])for(const t of l.trees){
        const {x,z,scale,type}=t;
        matrix.makeRotationY(t.yaw).scale(size.setScalar(scale)).setPosition(x,level(x,z)-.06,z);
        tint.setRGB(.84+.38*seed(t.id),.87+.28*seed(t.id+20),.77+.42*seed(t.id+40));
        for(const mesh of models[type]){
          mesh.setMatrixAt(mesh.count,matrix);mesh.setColorAt(mesh.count++,tint);
        }
        // Short-range contact under the crown complements the moving directional shadow.
        const u=(x+edge)*2,v=(z+edge)*2,r=(species[type][3]+1)*scale*2;
        for(let j=max(0,Math.ceil(v-r));j<=min(n-1,v+r);j++)
          for(let i=max(0,Math.ceil(u-r));i<=min(n-1,u+r);i++){
            const k=i+j*n,f=max(0,1-hypot(i-u,j-v)/r);
            layers.setW(k,layers.getW(k)+f*f*.53);
          }
      }
      for(const list of models)for(const mesh of list){
        mesh.visible=mesh.count>0;mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
      }
    }
    if(treesDirty||fieldDirty)layers.needsUpdate=true;
    terrainDirty=fieldDirty=treesDirty=false;
    for(const mesh of [grass,flowers])mesh.visible=s.visible[2]&&mesh.geometry.instanceCount>0;
  }
  function nearGrass(q){
    const {fine,grass,flowers,fineCenter}=world;
    // Each clump keeps its roots. At a high viewpoint draw only the central flower spike.
    const buds=flowers.geometry;
    buds.setDrawRange(0,buds.index.count/3*(q.y<8?3:q.y<14?2:1));
    fine.visible=grass.visible&&(s.walk!==null||q.y<14);
    if(!fine.visible||fineCenter&&hypot(q.x-fineCenter.x,q.z-fineCenter.z)<2)return;
    const source=grass.geometry.attributes.tuft,attr=fine.geometry.attributes.tuft;
    let count=0;
    for(let i=0;i<grass.geometry.instanceCount;i++){
      const x=source.getX(i),z=source.getZ(i);
      if((x-q.x)**2+(z-q.z)**2>17*17)continue;
      const a=x*24.71+z*13.4,d=.213+.061*cos(a*3.1),u=x+cos(a)*d,v=z+sin(a)*d;
      attr.setXYZW(count++,u,level(u,v),v,source.getW(i)*(1.02+.15*sin(a*2.7)));
    }
    fine.geometry.instanceCount=count;
    attr.clearUpdateRanges();attr.addUpdateRange(0,max(4,count*4));attr.needsUpdate=true;
    world.fineCenter=q;
  }
  const climate=[
    [0xeaf5ff,0xffe3bd,1.51,0xfffae6,2.24,.985,0xd1e4eb,205,'#adcde4','#d2e4ed'],
    [0xfce2de,0xd7b5cf,1.11,0xffb166,4.96,.416,0xf6ca98,147,'#f1bc98','#ffe5bb'],
    [0xd6e8ff,0xb7bed1,2.01,0xffecc8,1.91,.612,0xd9e4dc,129,'#a4c4d2','#e1ece8']
  ];
  function render(c,q,v){
    if(!stage)stage=makeStage3D();
    if(!world)world=landscape(c,stage.renderer(c,1160,164));
    const renderer=stage.renderer(c,v.w,v.h);
    const {scene,camera,sky,sun,u}=world;
    if(terrainDirty||fieldDirty||treesDirty)upload();
    nearGrass(q);
    const [day,base,fill,direct,power,angle,haze,far,top,low]=climate[s.light];
    const a=s.sun*Math.PI/180-2.145+[0,-.52,2.24][s.light];
    sky.color.set(day);sky.groundColor.set(base);sky.intensity=fill;
    sun.position.set(sin(a)*cos(angle),sin(angle),cos(a)*cos(angle)).multiplyScalar(110);
    sun.color.set(direct);sun.intensity=power;sun.shadow.intensity=s.shadow?.93:0;
    scene.fog.color.set(haze);scene.fog.far=s.walk?far*.62:far;scene.fog.near=s.walk?12:43;
    if(shadowDirty){renderer.shadowMap.needsUpdate=true;shadowDirty=false;}
    u.uWind.value=age;u.uSky.value.set(haze);
    u.uLayers.value.set(+s.visible[1],+s.visible[2],Number(s.grid&&!s.walk));
    const painting=cursor&&!s.walk&&s.tool!==6&&!single();
    u.uPoint.value.set(cursor?.x||0,cursor?.z||0,painting?s.width[s.tool]/2:0);
    camera.near=.08;camera.far=380;camera.aspect=v.w/v.h;camera.fov=360/Math.PI*Math.atan(v.h/(2*q.f));
    camera.position.set(q.x,q.y,q.z);
    camera.lookAt(q.x-sin(q.yaw)*cos(q.pitch),q.y-sin(q.pitch),q.z-cos(q.yaw)*cos(q.pitch));
    camera.updateProjectionMatrix();renderer.render(scene,camera);
    c.fillStyle=ramp(c,v.y,v.h*(s.walk?.62:.5),[top,low]);c.fillRect(v.x,v.y,v.w,v.h);
    if(s.light===1){
      const glow=c.createRadialGradient(v.x+v.w*.64,v.y+v.h*.26,0,v.x+v.w*.64,v.y+v.h*.26,v.w*.45);
      glow.addColorStop(0,'#fffae5d0');glow.addColorStop(1,'#ffdfb400');
      c.fillStyle=glow;c.fillRect(v.x,v.y,v.w,v.h);
    }
    c.drawImage(renderer.domElement,v.x,v.y,v.w,v.h);
  }

  const ink='#1c302c',pine='#08694f',sub='#61756d',muted='#8a9b91',hair='#dae3dc',wash='#e6f3eb',milk='#fbfcfa';
  const lines={
    tool0:[[2,19,9,5,14,14,17,9,22,19,2,19],[6,12,9,14,11,11]],
    tool1:[[3,3,18,3,18,10,3,10,3,3],[18,6,21,6,21,13,11,13,11,16],[9,16,13,16,13,22,9,22,9,16]],
    tool2:[[4,21,20,21],[12,21,12,12,10,9,6,8,2,8,3,12,6,15,12,15],[12,12,13,7,17,4,22,3,21,8,17,11,12,12]],
    tool3:[[4,20,4,17,2,17,6,10,4,10,9,3,12,8],[9,19,13,13,11,13,16,5,21,13,19,13,23,19,9,19],[16,19,16,22],[6,17,8,17]],
    tool4:[[2,9,6,7,10,9,14,7,18,9,22,7],[2,14,6,12,10,14,14,12,18,14,22,12],[2,19,6,17,10,19,14,17,18,19,22,17]],
    tool5:[[2,15,14,3,22,11,12,21,8,21,2,15],[7,10,15,18],[12,21,22,21]],
    tool6:[[8,10,12,7,16,10,16,15,12,18,8,15,8,10],[8,10,12,13,16,10],[12,13,12,18],[4,18,2,15,2,8,6,4],[4,4,8,3,8,7],[20,6,22,9,22,16,18,20],[20,20,16,21,16,17]],
    undo:[[3,10,8,5],[3,10,8,15],[3,10,15,10,19,12,20,15,19,18,17,20,11,20]],
    redo:[[21,10,16,5],[21,10,16,15],[21,10,9,10,5,12,4,15,5,18,7,20,13,20]],
    home:[[3,9,3,3,9,3],[15,3,21,3,21,9],[3,15,3,21,9,21],[21,15,21,21,15,21],[9,12,15,12],[12,9,12,15]],
    layers:[[2,8,12,3,22,8,12,13,2,8],[2,12,12,17,22,12],[2,16,12,21,22,16]],
    grid:[[3,3,21,3,21,21,3,21,3,3],[3,9,21,9],[3,15,21,15],[9,3,9,21],[15,3,15,21]],
    pen:[[4,15,16,3,21,8,9,20,3,21,4,15],[13,6,18,11],[4,15,9,20]],
    play:[[6,3,21,12,6,21,6,3]],back:[[10,5,3,12,10,19],[3,12,21,12]],
    close:[[6,6,18,18],[18,6,6,18]],pause:[[8,5,8,19],[16,5,16,19]],
    camera:[[2,5,15,5,15,19,2,19,2,5],[15,10,22,6,22,18,15,14]],
    remove:[[3,6,21,6],[9,6,9,3,15,3,15,6],[6,6,7,21,17,21,18,6],[10,10,10,17],[14,10,14,17]],
    check:[[4,12,10,18,20,6]],pin:[[2,12,6,12],[18,12,22,12],[12,2,12,6],[12,18,12,22]],
    map:[[2,6,9,3,15,6,22,3,22,18,15,21,9,18,2,21,2,6],[9,3,9,18],[15,6,15,21]],
    up:[[12,20,12,4],[5,11,12,4,19,11]],down:[[12,4,12,20],[5,13,12,20,19,13]]
  };
  function icon(c,id,x,y,size,color=ink){
    c.save();c.translate(x,y);c.scale(size/24,size/24);c.translate(-12,-12);
    if(id==='sun'){
      oval(c,12,12,4.6,4.6,null,color,1.8);
      for(let i=0;i<8;i++){
        const a=i*tau/8;path(c,[12+cos(a)*8,12+sin(a)*8,12+cos(a)*10.7,12+sin(a)*10.7],color,1.7);
      }
    }else if(id==='eye'){
      c.beginPath();c.moveTo(2,12);c.bezierCurveTo(8,3,16,3,22,12);c.bezierCurveTo(16,21,8,21,2,12);
      c.lineWidth=1.6;c.strokeStyle=color;c.stroke();oval(c,12,12,3,3,color);
    }else{
      if(id==='pin')oval(c,12,12,8,8,null,color,1.6);
      for(const row of lines[id]||[])path(c,row,color,id==='pause'?3:1.75,id==='play'?color:null);
    }
    c.restore();
  }
  function card(c,x,y,width,height,r=8,color='#fffffff9'){
    c.save();c.shadowColor='#122e2436';c.shadowBlur=14;c.shadowOffsetY=3;
    box(c,x,y,width,height,r,color);c.restore();
  }
  function guide(c,q){
    const t=selected();
    if(t&&single()&&s.visible[3]){
      const y=level(t.x,t.z),r=species[t.type][3]*t.scale*1.14,high=species[t.type][2]*t.scale*1.09;
      const corners=[];
      for(let j=0;j<8;j++)corners.push(project(q,t.x+(j&1?r:-r),y+(j&4?high:0),t.z+(j&2?r:-r)));
      for(const [j,p] of corners.entries())for(const k of [1,2,4])if(!(j&k)){
        const b=corners[j+k];
        path(c,[p.x,p.y,b.x,b.y],'#57300c59',2.2);path(c,[p.x,p.y,b.x,b.y],'#ffd47c',1.22);
      }
    }
    if(!cursor||s.tool===6)return;
    const {x,z}=cursor,r=single()?.79:s.width[s.tool]/2;
    const pos=(x,z)=>project(q,x,max(s.visible[4]?0:-3,level(x,z)),z),p=pos(x,z);
    if(p.scale<=0)return;
    const shaping=press?.kind==='brush'&&(s.tool===0||s.tool===4);
    if(shaping){
      // Keep the projected footprint readable when the new crest folds across its far edge.
      c.save();c.setLineDash([5,5]);c.beginPath();
      let start=true;
      for(let i=0;i<=72;i++){
        const a=i*tau/72,u=x+r*cos(a),v=z+r*sin(a);
        const point=project(q,u,max(0,level(u,v,press.before.height)),v);
        if(point.scale<0||point.scale>q.f*4){start=true;continue;}
        if(start)c.moveTo(point.x,point.y);else c.lineTo(point.x,point.y);
        start=false;
      }
      c.strokeStyle='#e4ffff9c';c.lineWidth=1.2;c.stroke();c.restore();
    }
    let begin=true;
    c.beginPath();
    for(let i=0;i<=100;i++){
      const a=i*tau/100,b=pos(x+r*cos(a),z+r*sin(a));
      if(b.scale<0||b.scale>q.f*4){begin=true;continue;}
      if(begin)c.moveTo(b.x,b.y);else c.lineTo(b.x,b.y);
      begin=false;
    }
    c.strokeStyle='#174c5444';c.lineWidth=2.4;c.stroke();
    c.strokeStyle='#a8ffffeb';c.lineWidth=1.19;c.stroke();
    oval(c,p.x,p.y,3.8,3.8,'#2c726576','#eafffd',1.3);
    if(shaping){
      const y=level(x,z),from=level(x,z,press.before.height);
      const old=project(q,x,max(0,from),z);
      path(c,[old.x,old.y,p.x,p.y],'#12444399',3.8);
      path(c,[old.x,old.y,p.x,p.y],'#d9fff8',1.6);
      oval(c,old.x,old.y,3.5,3.5,'#426e647d','#fffffc',1.4);
      oval(c,p.x,p.y,7,7,'#087362','#dcfff6',1.5);
      oval(c,p.x,p.y,2.35,2.35,'#c8ffef');
      // The side is fixed at pen-down, even if the pointer doubles back along the ridge.
      const width=small?120:133,offset=press.start.x>V.x+V.w/2?-width-16:16;
      const top=clamp(min(p.y,old.y)-41,V.y+6,V.y+V.h-33);
      const gutter=small?6:s.panel?239:54;
      const left=clamp(p.x+offset,V.x+gutter,V.x+V.w-width-6);
      box(c,left,top,width,27,7,'#163b34ef');
      label(c,'原 '+from.toFixed(1)+' → 现 '+y.toFixed(1)+' m',left+width/2,top+14,small?11.4:12.5,'#f5fff8',600,'center');
    }
  }
  function compass(c,q){
    const x=V.x+V.w-(small?33:39),y=V.y+(small?39:45);
    for(const [dx,dy,name,color] of [[-sin(q.yaw),cos(q.yaw)*sin(q.pitch),'Z','#497eb7'],[cos(q.yaw),sin(q.yaw)*sin(q.pitch),'X','#d45b4b'],[0,-cos(q.pitch),'Y','#279165']]){
      const u=x+dx*25,v=y+dy*25;
      path(c,[x,y,u,v],color,1.35);oval(c,u,v,6.6,6.6,color);label(c,name,u,v+.4,9,'white',700,'center');
    }
    oval(c,x,y,2,2,'#dae9e9','#648a87');
  }
  function diagram(c,q){
    const l=s.land;
    if(chartDirty||!chart){
      if(!chart)chart=paper(c,n,n);
      const ctx=chart.getContext('2d');
      pixels??=ctx.createImageData(n,n);
      const data=pixels.data,colours=[[154,181,96],[109,153,64],[171,106,65],[84,166,171]];
      for(let i=0;i<total;i++){
        const y=l.height[i],shade=(l.height[i]-l.height[max(0,i-n-1)])*31;
        const light=shade+y*2.7+seed(i)*6,g=s.visible[2]&&l.grass[i]?1:0;
        const base=colours[y<0&&s.visible[4]?3:l.soil[i]>90&&s.visible[1]?2:g],k=4*i;
        data[k]=base[0]+light;data[k+1]=base[1]+light;data[k+2]=base[2]+light;data[k+3]=255;
      }
      ctx.putImageData(pixels,0,0);
      if(s.visible[3])for(const t of l.trees)oval(ctx,n*.5+2*t.x,n*.5+2*t.z,4*t.scale,4*t.scale,'#274c29cc');
      chartDirty=false;
    }
    c.save();box(c,20,464,176,176,9);c.clip();c.drawImage(chart,20,464,176,176);
    const x=108+q.x*1.1,y=552+q.z*1.1;
    const cone=[x,y];
    for(const angle of [q.yaw-.57,q.yaw+.57])cone.push(x-sin(angle)*82,y-cos(angle)*82);
    path(c,cone.concat(x,y),'#ffffffc0',1,'#ffffff2a');oval(c,x,y,4,4,pine,'white',2);
    if(cursor)oval(c,108+cursor.x*1.1,552+cursor.z*1.1,3,3,'#b1ffff','#135c5a',1.2);
    box(c,29,473,21,25,4,'#17332996');label(c,'N',39.5,487,11,'white',700,'center');
    c.restore();
  }
  function profile(c){
    const p=cursor||s.camera,y=level(p.x,p.z),x=1035;
    label(c,'海拔',x,551,14,ink,650);
    label(c,'X  '+p.x.toFixed(1)+'    Z  '+p.z.toFixed(1),1259,551,12,sub,500,'right');
    label(c,y.toFixed(2)+' m',x,588,26,pine,650);
    label(c,'峰顶  '+s.land.maxHeight.toFixed(1)+' m',1259,591,12,sub,500,'right');
    const points=[];
    for(let j=0;j<=224;j++){
      const u=clamp(p.x+(j-112)*.31,-edge,edge);
      points.push(x+j,675-level(u,p.z)*4.12);
    }
    path(c,points.concat([x+224,695,x,695]),null,1,ramp(c,620,74,['#88c4a4','#edf5ed']));
    path(c,points,'#57a279',1.4);
    path(c,[x,675,x+224,675],'#4997a36b',1.1);
    const py=675-y*4.12;
    c.save();c.setLineDash([3,3]);path(c,[x+112,py,x+112,614],'#2d6d5690',1.2);c.restore();
    oval(c,x+112,py,4.3,4.3,pine,'white',1.6);
  }
  function background(c,q){
    const l=s.land;
    c.fillStyle=milk;c.fillRect(0,0,w,h);
    if(small)return;
    for(const [x,X,y] of [[0,1280,55.5],[0,216,320.5],[0,216,411.5],[1016,1280,353.5],[1016,1280,516.5],[216,1016,515.5]])
      path(c,[x,y,X,y],hair,1);
    for(const x of [215.5,1016.5])path(c,[x,56,x,h],hair,1);
    function head(key,text,x,y){
      icon(c,key,x+10,y,19,pine);label(c,text,x+28,y,15,ink,660);
    }
    head('layers','场景图层',17,85);
    label(c,'05',195,85,12,muted,620,'right');
    box(c,12,104,192,31,5,'#edf2ed');
    path(c,[22,117,26,121,30,117],pine,1.7);label(c,'山风谷',39,120,13,ink,650);
    label(c,'160 × 160 m',193,120,11,sub,530,'right');
    head('undo','操作记录',17,346);label(c,l.action?l.stroke+' 笔':'',195,346,12,sub,580,'right');
    if(!l.action)label(c,'尚未落笔',20,381,13,muted);
    else{
      const names=s.undo.slice(-2).map(p=>p.action).concat(l.action).filter(Boolean);
      label(c,names.join('  ›  '),20,381,12,pine,560);
    }
    head('map','俯视图',17,439);label(c,'点按移景',195,439,11.8,sub,540,'right');
    diagram(c,q);
    path(c,[21,660,21,665,65,665,65,660],sub,1.3);label(c,'40 m',75,665,11.5,sub,520);
    label(c,'窗口 '+(s.grid?'· 4 m 网格':'· 无网格'),195,692,12,sub,540,'right');
    head('sun','日照环境',1034,85);head('camera','透视相机',1034,379);
    label(c,'3D',1258,379,12,pine,640,'right');
    if(single()){
      head('tool3',species[s.type][0],1034,547);
      label(c,selected()?'按住树木移栽':'点地面种植',1257,547,12,sub,530,'right');
    }else profile(c);
    head('tool3','树种库',229,541);
    label(c,s.tool===3&&s.option[3]?'选择树种，拖过坡地成林':'点选树种后落地种植    ·    4 切换成林笔刷',1002,541,12.5,sub,510,'right');
  }

  function skyChip(c,x,y,j,on){
    const cl=climate[j];
    c.save();box(c,x,y,72,76,8);c.clip();c.fillStyle=ramp(c,y,45,[cl[8],cl[9]]);c.fillRect(x,y,72,46);
    const sx=x+[47,22,44][j],sy=y+[12,25,20][j];
    oval(c,sx,sy,7,7,'#ffffecc2');oval(c,sx,sy,11,11,'#ffffff3c');
    for(let i=0;i<2;i++){
      const p=[x,y+46];
      for(let u=0;u<=72;u+=2)p.push(x+u,y+31+i*6+sin(u*.082+i*2+j)*4+cos(u*.16)*1.32);
      path(c,p.concat([x+72,y+46]),null,1,[['#9eb79c','#51825b'],['#dc9876','#995447'],['#9cb6b6','#6e8d92']][j][i]);
    }
    for(let k=0;k<8;k++){
      const u=x+9*k+1,v=y+34-seed(k*12+118)*12+4*sin(k*.67+j);
      path(c,[u,v,u+5,y+46,u-4,y+46],null,1,['#396547','#794038','#61828a'][j]);
    }
    c.fillStyle=on?wash:'#f2f5f2';c.fillRect(x,y+46,72,30);
    label(c,lights[j],x+36,y+61,13,on?pine:ink,on?650:510,'center');c.restore();
    box(c,x,y,72,76,8,null,on?pine:hair,on?1.7:1);
  }
  function slider(c,b,active){
    const {x,y,w,name,value,id,unit}=b;
    const px=x+w*(value-b.lo)/(b.hi-b.lo);
    const text=(id==='strength'&&s.tool===4?(value/10).toFixed(1):value)+unit;
    label(c,name,x,y+11,small?14:12.5,ink,550);
    label(c,text,x+w,y+11,small?14:12.7,pine,620,'right');
    box(c,x,y+29,w,3.2,2,hair);box(c,x,y+29,px-x,3.2,2,active?'#098f69':pine);
    oval(c,px,y+30.6,small?7:5.2,small?7:5.2,'white',pine,1.9);
  }
  function treeTile(c,b,j,on){
    const {x,y,w,h}=b,cx=x+w/2;
    box(c,x,y,w,h,7,on?'#e7f6ec':ramp(c,y,h,['#fafbf9','#f0f3ef']),on?pine:hot===b.id?'#92bcab':hair,on?1.65:1);
    const sw=atlas.width/8,size=small?47:89,base=small?y+66:y+99;
    oval(c,cx,base-3,size*.225,small?2:3.4,'#405e241a');
    c.drawImage(atlas,sw*j,0,sw,atlas.height,cx-size/2,base-size*1.13,size,size*1.13);
    if(on){
      oval(c,x+w-11,y+11,7,7,pine);icon(c,'check',x+w-11,y+11,11,'white');
    }
    label(c,species[j][0],cx,y+h-17,small?13:14,on?pine:ink,on?670:540,'center');
  }
  function toolbar(c,q){
    if(!s.walk){
      const offset=small?10:17;
      c.save();c.translate(offset,16);c.scale(small?.76:1,small?.76:1);
      path(c,[0,23,11,3,22,23],null,1,'#58ae78');
      path(c,[8,23,20,0,32,23],null,1,pine);
      path(c,[17,23,21,14,25,23],null,1,'#b3dfad');c.restore();
      label(c,'林间一笔',small?38:60,28,small?13.5:19,ink,700);
      if(!small){
        path(c,[215.5,14,215.5,42],hair,1);
        box(c,536,7,194,42,10,'#eaf0eb');box(c,539,10,95,36,8,'white',hair);
        icon(c,'pen',559,28,17,pine);label(c,'编辑',581,28,14,pine,650);
        card(c,226,68,38,249);path(c,[231,278.5,259,278.5],hair);
      }else path(c,[0,579,390,579],hair,1);
      compass(c,q);
    }
    const l=s.land;
    for(const b of controls()){
      const {x,y,w,h,id}=b,cx=x+w/2,cy=y+h/2,j=Number(id.slice(-1));
      const active=hot===id||press?.box?.id===id;
      if(b.kind==='slider'){slider(c,b,active);continue;}
      if(id==='panel'){
        card(c,x,y,w,h);
        label(c,tools[s.tool]+'笔刷',x+13,y+20,14.4,ink,680);
        if(s.tool===2)label(c,meadowNotes[s.option[2]],x+13,y+h-14,12.2,pine,540);
        if(s.tool===5)label(c,'保留坡度与水岸',x+13,y+h-17,12,sub,500);
        if(s.tool===3)label(c,species[s.type][0]+'    ·    间距约 3 m',x+13,y+h-15,12,sub,500);
      }else if(id==='close')icon(c,id,cx,cy,18,active?ink:sub);
      else if(id.startsWith('layer')){
        const name=['地形','路面','草甸','林木','水域'][j];
        const stats=[l.maxHeight.toFixed(1)+' m',Math.round(l.road/4)+' m²',l.grassCount.toLocaleString('en-US')+' 簇',l.trees.length+' 株',Math.round(l.water/4)+' m²'][j];
        const on=s.tool===j,col=!s.visible[j]?muted:on?pine:ink;
        if(on||active)box(c,x,y,192,h,5,on?wash:'#f2f6f1');
        icon(c,'tool'+j,32,cy,16.5,col);
        label(c,name,50,cy,13.2,col,on?650:540);label(c,stats,166,cy,11.8,on?pine:sub,530,'right');
      }else if(id.startsWith('eye')){
        icon(c,'eye',cx,cy,17,active?pine:sub);
        if(!s.visible[j])path(c,[cx-8,cy-7,cx+8,cy+7],ink,1.5);
      }else if(id.startsWith('tool')){
        const on=j===s.tool;
        if(active||on)box(c,x,y,w,h,7,on?wash:'#eef3ee');
        icon(c,id,cx,cy-(small?9:0),small?21:18.5,on?pine:ink);
        if(small)label(c,tools[j],cx,cy+14,12.5,on?pine:ink,on?680:550,'center');
      }else if(id.startsWith('asset'))treeTile(c,b,j,s.tool===3&&j===s.type);
      else if(id.startsWith('light'))skyChip(c,x,y,j,s.light===j);
      else if(id.startsWith('opt')){
        const on=s.option[s.tool]===j,solo=single()&&!small,arrow=s.tool===0;
        if(solo)card(c,x,y,w,h);
        else box(c,x,y,w,h,6,on?pine:active?wash:'#f0f4f0',on?null:hair);
        if(arrow)icon(c,j?'down':'up',cx-18,cy,14,on?'white':sub);
        if(small&&s.tool===2){
          label(c,options[2][j],cx,cy-8,14,on?'white':ink,630,'center');
          label(c,meadowNotes[j],cx,cy+9,11.8,on?'#effaf2':sub,520,'center');
        }else label(c,solo?'切到成林':options[s.tool][j],cx+(arrow?7:0),cy,small?14:12.7,on?'white':ink,610,'center');
      }else if(id==='undo'||id==='redo'){
        const ok=id==='undo'?l.action:s.redo.length,col=ok?ink:'#a7b3ae';
        if(active&&ok)box(c,x,y,w,h,6,wash);
        icon(c,id,small?cx:x+15,cy,small?21:18,col);
        if(!small)label(c,id==='undo'?'撤销':'重做',x+31,cy,13.5,col,550);
      }else if(id==='shadow'||id==='grid'){
        const on=s[id];
        if(small){
          if(on)box(c,x+3,y+3,w-6,h-6,9,wash);
          icon(c,'grid',cx,cy,19,on?pine:sub);
        }else{
          label(c,id==='grid'?'地面网格':'实时投影',x+6,cy,13.7,ink,550);
          box(c,x+w-43,cy-10,38,20,10,on?pine:'#cad4ce');
          oval(c,x+w-(on?15:33),cy,7.2,7.2,'white');
        }
      }else if(id==='play'||id==='auto'||id==='cycle'){
        const play=id==='play',cycle=id==='cycle';
        const glyph=play?s.walk?'back':'play':cycle?'sun':s.walk.auto?'pause':'play';
        const txt=play?s.walk?'返回编辑':'试玩':cycle?lights[s.light]:s.walk.auto?'暂停':'沿路走';
        const color=s.walk?'white':cycle?pine:small?'white':ink;
        if(s.walk)box(c,x,y,w,h,11,'#17352fd4','#fff5');
        else if(small&&play)box(c,x,y,w,h,10,pine);
        else if(active)box(c,x,y,w,h,8,wash);
        icon(c,glyph,cx-(play&&s.walk?32:id==='auto'?26:18),cy,16,color);
        label(c,txt,cx+11,cy+.3,s.walk||small?13:14,color,620,'center');
      }else if(id==='joystick'){
        const u=press?.kind==='joystick'?press.u:0,v=press?.kind==='joystick'?press.v:0;
        oval(c,cx,cy,55,55,'#16382d73','#ffffffe0',1.25);
        for(let i=0;i<4;i++){
          c.save();c.translate(cx,cy);c.rotate(i*tau/4);path(c,[-6,-38,0,-44,6,-38],'#ffffffe2',2);c.restore();
        }
        oval(c,cx+u*34,cy+v*34,20,20,'#ffffffe0','#a2cbb4',2);
      }else if(id==='home'||id==='view'||id==='remove'){
        const remove=id==='remove',on=id==='view'&&s.tool===6;
        const col=remove?selected()?'#9d3e2d':muted:on?pine:ink;
        box(c,x,y,w,h,7,active||on?wash:'white',hair);
        icon(c,id==='view'?'tool6':id,cx-(remove&&!small?32:20),cy,17,col);
        label(c,remove?small?'移除':'移除树木':id==='view'?'环视':'归位',cx+11,cy,13.5,col,570,'center');
      }
    }
  }
  function status(c){
    const l=s.land;
    let hint;
    if(s.walk)hint=s.walk.auto?'拖动转向，接手行走':small?'摇杆移动 · 拖动转向':'WASD 移动    ·    拖动转向';
    else if(small)hint=(s.tool===6?'拖动环视':title())+'   ·   '+l.trees.length+' 株树  /  '+l.grassCount+' 簇草  /  '+Math.round(l.water/4)+' m² 水面';
    else if(hot.startsWith('tool')&&!press){
      const i=Number(hot.slice(-1));hint=tools[i]+'    ·    '+['抬高或压低地面','选择红土、白沙或青石',meadowNotes[s.option[2]],'单株种植或拖动成林','挖出湖泊或填回陆地','只擦掉选中的种类','拖动旋转视角'][i];
    }else if(s.tool===2&&!s.panel)hint=title()+'    ·    '+meadowNotes[s.option[2]]+'    ·    [ ] 调笔宽';
    else hint=s.tool===6?'拖动旋转视角    ·    R 归位':single()?'点地面种植    ·    按住树木移栽    ·    4 成林':
      '拖动'+title()+'    ·    [ ] 调笔宽    ·    Shift + 拖动环视';
    const txt=s.note||hint,sz=small?12.4:12.8;
    c.font='550 '+sz+'px '+uiFont;
    const span=c.measureText(txt).width+23,x=s.walk?w-span-17:small?12:326,y=s.walk?h-50:small?V.y+12:527;
    const contrast=s.walk||s.note;
    box(c,x,y,span,28,6,contrast?'#16382ddb':small?'#fffffff2':'#eaf2eb');
    label(c,txt,x+11,y+14.5,sz,contrast?'white':ink,550);
  }
  function draw(c){
    const q=viewpoint(),v=s.walk?{x:0,y:0,w,h}:V;
    c.save();c.lineJoin=c.lineCap='round';
    if(!s.walk)background(c,q);
    c.save();c.beginPath();c.rect(v.x,v.y,v.w,v.h);c.clip();
    render(c,q,v);
    if(!s.walk)guide(c,q);
    c.restore();toolbar(c,q);status(c);c.restore();
  }

  function replay(frame){
    const steps={285:'2',522:'3',1092:'4',1246:'5',1325:'3',1604:'l',1640:'Enter'};
    if(steps[frame])key(steps[frame]);
    const taps={825:0,962:1,1032:3,1438:2,1505:1,1557:4};
    if(taps[frame]!=null){
      const tap=id=>{
        const b=controls().find(c=>c.id===id);
        const p={id:1,x:b.x+b.w/2,y:b.y+b.h/2};down(p);up(p);
      };
      if(small&&s.tool!==3){tap('tool3');tap('opt0');}
      tap('asset'+taps[frame]);
    }
    function sample(x,y){
      if(!small)return {x,y,id:1};
      const H=press?.before?.height||s.land.height;
      const p=locate({x,y},H,lens(desk,defaults));
      if(!p)return {x:195,y:57,id:1};
      const point=project(lens(),p.x,max(0,level(p.x,p.z,H)),p.z);
      return {id:1,x:point.x,y:point.y};
    }
    for(const [f,x,y] of [[874,532,296],[932,741,284],[977,434,362],[1454,732,317],[1470,637,317],[1485,576,377],
      [1525,718,372],[1540,671,395],[1573,775,404],[1589,735,385]]){
      if(f===frame){const p=sample(x,y);down(p);up(p);}
    }
    const strokes=[
      [[100,914,213],[155,804,207],[190,866,196],[221,925,211]],
      [[382,519,514],[417,612,416],[452,690,331],[495,614,224]],
      [[551,724,465],[611,944,408]],
      [[631,944,408],[679,844,303],[724,730,299],[762,520,328]],
      [[1170,920,206],[1199,662,216],[1208,758,221],[1211,803,244],[1223,983,352]],
      [[1261,829,351],[1307,898,401]],
      [[1337,407,471],[1370,554,301],[1386,566,249]],
      [[1396,706,437],[1422,746,336]]
    ];
    for(const points of strokes){
      const first=points[0],last=points.at(-1);
      if(frame<first[0]||frame>last[0])continue;
      if(frame===first[0])down(sample(first[1],first[2]));
      else{
        const i=points.findIndex(p=>p[0]>=frame),a=points[i-1],b=points[i],f=(frame-a[0])/(b[0]-a[0]);
        const point=sample(mix(a[1],b[1],f),mix(a[2],b[2],f));move(point);
        if(frame===last[0])up(point);
      }
    }
    for(const [start,end,x,y,X,Y] of [[48,99,710,264,914,213],[223,244,925,201,949,199],
      [288,375,949,199,519,510],[525,549,614,224,724,465],[1113,1165,741,284,920,206]]){
      if(frame>=start&&frame<=end){
        const t=smooth((frame-start)/(end-start));hover(sample(mix(x,X,t),mix(y,Y,t)));
      }
    }
    return frame>=1920;
  }
  function describe(){
    const l=s.land;
    const mode=s.walk?'林间试玩，'+(s.walk.auto?'沿路行走':'自由视角')+'，已走 '+s.walk.distance.toFixed(1)+' m':
      tools[s.tool]+'，'+title()+(s.tool!==6&&!single()?'，笔宽 '+s.width[s.tool]+' m':'');
    const height=cursor&&press?.kind==='brush'&&(s.tool===0||s.tool===4)?
      '，原高 '+level(cursor.x,cursor.z,press.before.height).toFixed(1)+' m，落点 '+level(cursor.x,cursor.z).toFixed(1)+' m':'';
    return mode+height+'，'+lights[s.light]+'，最高 '+l.maxHeight.toFixed(1)+' m，路面 '+Math.round(l.road/4)+
      ' m²，花草 '+l.grassCount+' 簇，树木 '+l.trees.length+' 株，水面 '+Math.round(l.water/4)+
      ' m²，已画 '+l.stroke+' 笔'+(!s.walk&&s.tool===2?'，'+meadowNotes[s.option[2]]:'')+(s.note?'，'+s.note:'');
  }
  resize(1280);
  return {get w(){return w;},get h(){return h;},state:s,resize,draw,tick,down,move,up,hover,blur,key,
    release(k){held.delete(k.toLowerCase());},describe,replay,dispose(){stage?.dispose();}};
}
