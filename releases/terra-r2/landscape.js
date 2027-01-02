// 林间一笔 · 0.5 m grid. The editor, brush, seedlings and walk camera use the same height field.
function terra(store,reduced=false){
  const edge=80,n=edge*4+1,total=n*n,cap=256,roadCut=82;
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
  let terrainDirty=true,fieldDirty=true,treesDirty=true,shadowDirty=true,atlas,chart,pixels,chartDirty=true,growthDirty=false;
  const sprouts=new Map();
  let catalog,pan,invalid,readout,strip=0,leaving,stick,priorLight=0,sunFade=1,transplantHint;
  const railEnd=184;
  const s={mode:'edit',tool:0,option:[0,0,0,0,0,0,0],width:[24,6,22,16,15,10,0],force:[75,92,84,100,14,0,0],soft:58,
    type:0,light:0,sun:53,grid:true,shadow:true,visible:[true,true,true,true,true],panel:true,
    camera:{...defaults},walk:null,note:'',undo:[],redo:[],selected:0,
    land:{height:new Float32Array(total),soil:new Uint8Array(total),tint:new Uint8Array(total),grass:new Uint8Array(total),
      grassCount:0,road:0,water:0,trees:[],nextId:1,route:[],maxHeight:0,action:'',stroke:0}};
  const smooth=t=>t*t*(3-2*t);
  function growth(id){
    const born=sprouts.get(id);
    return born===undefined?1:clamp((age-born)/.207,0,1);
  }
  const treeRise=f=>.025+.975*smooth(min(1,f*1.14));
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
  // Keep the solid terrain under the lake brush for stable stone and log anchors.
  s.land.relief=s.land.height;
  // Match the exact diagonal of the two faces, even on a steep bank.
  function level(x,z,H=s.land.height,sample){
    const u=clamp((x+edge)*2,0,n-1),v=clamp((z+edge)*2,0,n-1);
    const i=min(floor(u),n-2),j=min(floor(v),n-2),k=i+j*n,a=u-i,b=v-j;
    const corner=a+b<1?k:k+n+1;
    const A=sample?sample(corner):H[corner],B=sample?sample(k+1):H[k+1],C=sample?sample(k+n):H[k+n];
    return a+b<1?A*(1-a-b)+B*a+C*b:A*(a+b-1)+B*(1-b)+C*(1-a);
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
    press.before=l;press.selected=s.selected;press.type=s.type;press.changed=false;
    s.land={...l,height:l.height.slice(),soil:l.soil.slice(),tint:l.tint.slice(),grass:l.grass.slice(),
      trees:l.trees.map(t=>({...t})),action};
    if(s.tool===0)s.land.relief=s.land.height;
  }
  function finish(cancel){
    if(!press?.before)return;
    if(cancel||!press.changed){
      s.land=press.before;
      if(cancel){
        s.selected=press.selected;s.type=press.type;sprouts.clear();invalid=readout=null;
        if(s.tool===4)cursor=null;
        alignCatalog();report('已取消这一笔');dirty();
      }else if(press.kind==='brush'&&!s.note){
        if(s.tool===3)report('这里没有足够的空地');
        else if(s.tool===5)report('笔圈内没有可擦除的内容');
        else if(cursor&&level(cursor.x,cursor.z)<.06&&(s.tool===1||s.tool===2))report('请在岸上落笔');
      }
      return;
    }
    const l=s.land;
    l.selection=single()?[press.prior?.id||press.selected,s.selected]:null;
    if(press.kind==='brush'&&press.end){
      const loss=lakeLoss();
      readout={...press.end,text:inkChange(press.end),right:press.start.x<V.x+V.w/2,left:loss?1.8:.32,
        loss,removed:press.removed};
      if(loss)report('挖湖已移除 '+loss.replaceAll('−','')+'  ·  点撤销恢复');
    }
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
    if(catalog)alignCatalog();
    l.stroke++;s.undo.push(press.before);if(s.undo.length>24)s.undo.shift();
    s.redo.length=0;
  }
  function history(redo){
    if(press){up({id:press.id},true);return;}
    const source=redo?s.redo:s.undo;
    if(!source.length){report(redo?'没有可重做的笔画':'没有可撤销的笔画');return;}
    if(source.at(-1).project){
      const before=source.pop();
      (redo?s.undo:s.redo).push({project:snapshot()});
      applyProject(before.project);
      report(redo?'已重做 · 载入场景':'已撤销 · 载入场景');
      return;
    }
    const previous=s.land;
    (redo?s.undo:s.redo).push(previous);
    s.land=source.pop();sprouts.clear();pan=invalid=readout=null;
    if(s.tool===4)cursor=null;
    const focus=(redo?s.land:previous).selection;
    s.selected=single()&&focus?focus[+redo]:0;
    if(selected())s.type=selected().type;
    alignCatalog();revealAsset();
    report((redo?'已重做 · ':'已撤销 · ')+(redo?s.land.action:previous.action));
    dirty();
  }
  function choose(t){
    const opening=t===3&&s.tool!==3;
    s.tool=t;s.panel=t!==6;report('');invalid=readout=null;
    if(!single())s.selected=0;
    if(t!==3)catalog=null;else revealAsset();
    if(opening){catalog={};alignCatalog();}
    if(t<5&&!s.visible[t]){s.visible[t]=true;dirty();}
  }
  const population=[0,1,1,2,1,2,2,3];
  function grow(x,z,k){
    const l=s.land;
    if(l.trees.length>=cap||abs(x)>edge-1||abs(z)>edge-1||level(x,z)<.14)return;
    if(l.trees.some(t=>(t.x-x)**2+(t.z-z)**2<(s.option[3]?6.45:1.44)))return;
    const height=s.option[3]&&s.type===3?.85+seed(k+99)**1.35*.54:.87+seed(k+99)*.28;
    const t={x,z,type:s.type,id:l.nextId++,yaw:tau*seed(k+53),scale:height*s.force[3]/100};
    if(!reduced)sprouts.set(t.id,age+(s.option[3]?.009*(t.id%6):0));
    l.trees.push(t);press.changed=true;treesDirty=shadowDirty=true;dirty(false);
    if(catalog&&catalog.type!==s.type){catalog.type=s.type;catalog.start=0;}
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
  function basin(height,target,d2){
    return mix(height,target,smooth(clamp((1-Math.sqrt(d2))/.51,0,1)));
  }
  function lakePreview(){
    if(!cursor||press||s.walk||s.tool!==4||s.option[4]||readout)return;
    const {x,z}=cursor,r=s.width[4]/2,H=s.land.height;
    // Sample exactly the same three vertices as the tree root. The soft bank
    // can keep a tree alive even when its trunk is inside the brush circle.
    const sample=k=>{
      const dx=k%n*.5-edge-x,dz=floor(k/n)*.5-edge-z;
      return Math.fround(min(H[k],basin(H[k],-s.force[4]/10,(dx*dx+dz*dz)/(r*r))));
    };
    return s.land.trees.filter(t=>abs(t.x-x)<r+.5&&abs(t.z-z)<r+.5&&level(t.x,t.z,H,sample)<=.1);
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
        const height=basin(base.height[k],target,d2);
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
      l.road+=Number(soil>roadCut)-Number(oldSoil>roadCut);
      if(y!==prev)terrainDirty=treesDirty=shadowDirty=true;
      if(soil!==oldSoil)shadowDirty=true;
      fieldDirty=true;dirty(false);
    }
    if(t===0||t===4||t===5&&(!m||m===2)){
      const cnt=l.trees.length;
      l.trees=l.trees.filter(tree=>{
        if(t===5)return (tree.x-p.x)**2+(tree.z-p.z)**2>r*r;
        if(level(tree.x,tree.z)>.1)return true;
        if(t===4)(press.removed??=[]).push(tree);
        return false;
      });
      if(l.trees.length!==cnt){press.changed=true;treesDirty=shadowDirty=true;dirty(false);}
    }
  }
  function brush(p){
    // Sample the surface from pointer-down. Lifting a ridge cannot push the next ray down the hill.
    const a=press.last,inside=inView(p),b=locate({x:clamp(p.x,V.x,V.x+V.w),y:clamp(p.y,V.y,V.y+V.h)},press.before.height);
    cursor=inside?b:null;
    if(b&&(inside||a)){
      press.end=b;
      const d=a?hypot(b.x-a.x,b.z-a.z):0;
      const count=max(1,Math.ceil(d/min(1.05,s.width[s.tool]*.16)));
      for(let i=1;i<=count;i++){
        const pt=a?{x:mix(a.x,b.x,i/count),z:mix(a.z,b.z,i/count)}:b;
        // Raise gradually with distance, independent of input rate. A tap makes a small mound.
        const travel=press.travel+d*i/count;
        dab(pt,.14+.86*smooth(min(1,travel/min(28,1.14*s.width[s.tool]))));
        const last=press.route?.at(-1);
        if(press.route&&(!last||hypot(pt.x-last.x,pt.z-last.z)>.17))press.route.push({...pt,width:s.width[1],start:!a});
      }
      press.travel+=d;
    }
    press.last=inside?b:null;
  }

  const held=new Set();
  function switchMode(){
    held.clear();report('');hot='';leaving=pan=invalid=readout=stick=null;
    if(s.mode==='play'){
      if(!reduced&&s.walk.enter>0)leaving=s.walk;
      s.mode='edit';s.walk=null;return;
    }
    // The longest remaining painted run is the dolly. Water cuts it, as does a gap made with the eraser.
    let route=[],run=[];
    const runs=[];
    const painted=(x,z,cut=0)=>s.land.soil[Math.round((z+edge)*2)*n+Math.round((x+edge)*2)]>cut&&level(x,z)>=.06;
    if(s.visible[1])for(const p of s.land.route){
      if(!painted(p.x,p.z)){run=[];continue;}
      const last=run.at(-1);
      let d=last?hypot(last.x-p.x,last.z-p.z):0;
      if(last&&!d)continue;
      // Check the current surface every quarter cell. A pen-up gap needs real
      // road coverage, while a continuous stroke can be deliberately faint.
      for(let j=1,steps=Math.ceil(d*8);j<steps;j++){
        if(!painted(mix(last.x,p.x,j/steps),mix(last.z,p.z,j/steps),p.start?roadCut:0)){
          run=[];d=0;break;
        }
      }
      if(!run.length)runs.push(run);
      run.push({...p,at:run.length?last.at+d:0});
      if(run[run.length-1].at>(route.at(-1)?.at||0))route=run;
    }
    const length=route.at(-1)?.at||0;
    let start=length>3?route[0]:locate({x:V.x+V.w*.5,y:V.y+V.h*.83})||s.camera;
    if(level(start.x,start.z)<.06){
      // Digging a lake under the free-walk start should put the visitor on a bank.
      bank:for(let r=.5;r<edge*3;r+=.5)for(let j=0;j<20;j++){
        const x=start.x+r*cos(tau*j/20),z=start.z+r*sin(tau*j/20);
        if(abs(x)<edge-1&&abs(z)<edge-1&&level(x,z)>.14){start={x,z};break bank;}
      }
    }
    const breadth=length>3?min(1,start.width/8):0;
    s.walk={x:start.x,z:start.z,yaw:s.camera.yaw,pitch:-.035,travel:0,distance:0,angle:0,route,length,runs,
      eye:1.55+.28*breadth,viewAngle:(small?.075:.21)*breadth,
      auto:!reduced&&length>3,enter:reduced?1:0,pace:0};
    if(length>3)follow();
    s.mode='play';
  }
  function manual(){
    s.walk.auto=false;s.walk.pace=0;s.walk.join=null;s.walk.turn=null;
  }
  function resume(){
    const a=s.walk;
    let best=Infinity,join,route;
    // Project the traveller onto the nearest surviving segment, including a
    // shorter section left by the eraser. Never jump back to an old playhead.
    for(const run of a.runs){
      if(run.at(-1).at<=3)continue;
      for(let j=1;j<run.length;j++){
        const p=run[j-1],q=run[j],u=q.x-p.x,v=q.z-p.z;
        const f=clamp(((a.x-p.x)*u+(a.z-p.z)*v)/(u*u+v*v),0,1);
        const x=p.x+u*f,z=p.z+v*f,d=hypot(a.x-x,a.z-z);
        if(d<best){best=d;route=run;join={x,z,at:mix(p.at,q.at,f)};}
      }
    }
    for(let d=.16;d<best;d+=.16){
      if(level(mix(a.x,join.x,d/best),mix(a.z,join.z,d/best))<.06){
        report('隔着水面 · 请先走回岸边');return;
      }
    }
    a.length=route.at(-1).at;
    // At the end, turn around and retrace the same continuous path.
    if(a.length-join.at<.15){
      const index=a.runs.indexOf(route);
      route=route.slice().reverse().map(p=>({...p,at:a.length-p.at}));
      a.runs[index]=route;
      join.at=a.length-join.at;
    }
    a.route=route;a.travel=join.at;a.join=best>.001?join:null;
    a.turn=reduced?null:{yaw:a.yaw,pitch:a.pitch,t:0};
    a.auto=true;a.pace=0;report('');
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
    if(!a.join){
      const p=at(a.travel);a.x=p.x;a.z=p.z;
    }
    const q=at(a.travel+8.5);
    if(hypot(a.x-q.x,a.z-q.z)>.1)a.yaw=Math.atan2(a.x-q.x,a.z-q.z)-a.viewAngle;
  }
  function viewpoint(){
    const q=lens(),a=s.walk||leaving;
    if(!a)return q;
    const t=smooth(max(0,(a.enter-.09)/.91)),delta=a.yaw-q.yaw;
    const eye=max(0,level(a.x,a.z))+a.eye+(reduced?0:sin(a.angle)*.012);
    // Keep looking down at the bend until the eye is close to walking height.
    const tilt=t*(.32+.68*t);
    const stride=reduced?0:.026*sin(a.angle*.5);
    const x=mix(q.x,a.x+cos(a.yaw)*stride,t),z=mix(q.z,a.z-sin(a.yaw)*stride,t);
    return {x,z,y:max(level(x,z)+.82,mix(q.y,eye,t)),
      yaw:q.yaw+Math.atan2(sin(delta),cos(delta))*t,pitch:mix(q.pitch,a.pitch,tilt),progress:t,
      cx:mix(q.cx,w/2,t),cy:mix(q.cy,h/2,t),f:mix(q.f,small?349:757,t)};
  }
  function travel(dt){
    const a=s.walk;
    if(a.enter<1){
      const duration=small?1.1:1.24,remaining=(1-a.enter)*duration,drop=min(dt,remaining);
      a.enter=min(1,a.enter+drop/duration);
      // Start transferring weight in the last part of the descent.
      if(a.auto){dt-=min(dt,max(0,remaining-.09));if(!dt)return;}
    }
    if(a.auto){
      const next=min(1,a.pace+dt/.42);
      const step=dt*1.58*smooth((a.pace+next)*.5);
      a.pace=next;
      let forward=step;
      if(a.join){
        const dx=a.join.x-a.x,dz=a.join.z-a.z,d=hypot(dx,dz),f=min(1,step/d);
        a.x+=dx*f;a.z+=dz*f;
        a.distance+=d*f;a.angle+=d*f*5;forward-=d*f;
        if(f===1)a.join=null;
      }
      if(!a.join){
        const d=min(a.length-a.travel,max(0,forward));
        a.travel+=d;a.distance+=d;a.angle+=d*5;
      }
      follow();
      if(a.turn){
        const delta=a.yaw-a.turn.yaw;
        a.turn.t=min(1,a.turn.t+dt/.36);
        a.yaw=a.turn.yaw+Math.atan2(sin(delta),cos(delta))*smooth(a.turn.t);
        a.pitch=mix(a.turn.pitch,-.035,smooth(a.turn.t));
        if(a.turn.t===1)a.turn=null;
      }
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
  const treeSize=t=>'#'+t.id+'  ·  '+(species[t.type][2]*t.scale).toFixed(1)+' m';
  const treeName=t=>species[t.type][0]+' '+treeSize(t);
  const dragCue=()=>small&&transplantHint>0?'按住拖动移栽':'';
  const treeForm=t=>t.type===3?+(seed(t.id+501)<.55):t.type===2?t.id%3:0;
  const previewTree=()=>!small&&!press&&catalog&&s.visible[3]&&hot.startsWith('tree')?
    s.land.trees.find(t=>t.id===Number(hot.slice(4))&&t.id!==s.selected):null;
  function alignCatalog(){
    if(!catalog)return;
    catalog.open=false;
    const list=s.land.trees,tree=selected();
    catalog.type=list.some(t=>t.type===s.type)?s.type:list[0]?.type??s.type;
    const index=tree?list.filter(t=>t.type===catalog.type).indexOf(tree):-1;
    catalog.start=index<0?0:floor(index/3)*3;
  }
  function revealAsset(){
    if(small&&s.tool===3)strip=clamp(strip,max(0,s.type*70-306),min(railEnd,s.type*70));
  }
  function lakeLoss(){
    if(s.tool!==4||s.option[4])return '';
    const l=s.land,b=press.before,trees=b.trees.length-l.trees.length,grass=b.grassCount-l.grassCount,road=(b.road-l.road)/4;
    return [trees&&'−'+trees+' 株树',grass&&'−'+grass.toLocaleString('en-US')+' 簇草',road&&'−'+road+' m² 路'].filter(Boolean).join(' · ');
  }
  function inkChange({x,z}=cursor){
    const l=s.land,b=press.before;
    if(!s.tool)return '原 '+level(x,z,b.height).toFixed(1)+' → 现 '+level(x,z).toFixed(1)+' m';
    const amount=(value,unit)=>value?(value>0?'+':'−')+abs(value)+' '+unit:'';
    if(s.tool===4)return amount((l.water-b.water)/4,'m² 水面');
    return amount((l.water-b.water)/4,'m² 水面')||amount((l.road-b.road)/4,'m²')||
      amount(l.grassCount-b.grassCount,'簇')||amount(l.trees.length-b.trees.length,'株');
  }
  const title=()=>s.tool===6?'环视':s.tool===3?species[s.type][0]+(single()?'':'林'):options[s.tool][s.option[s.tool]];
  const panelHeight=()=>single()?0:s.tool===5?179:s.tool===3||s.tool===4?186:231;
  // Reaching the end can change the button while the pointer is still down.
  const walkAction=()=>s.walk.auto?'pause':'resume';
  function controls(walking=!!s.walk){
    const a=[];
    const put=(id,x,y,w,h,extra)=>a.push({id,x,y,w,h,...extra});
    const slider=(id,x,y,w,value,lo,hi,name,unit='')=>put(id,x,y,w,42,{kind:'slider',value,lo,hi,name,unit});
    if(walking){
      put('play',16,16,small?97:116,42);
      put('cycle',w-106,16,90,42);
      if(s.walk.length>3)put(walkAction(),w/2-51,16,102,42);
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
          put('remove',309,586,71,40);
          slider('size',158,581,134,Math.round((selected()?.scale||s.force[3]/100)*100),60,160,'树高','%');
        }else slider('radius',160,581,211,s.width[t],4,32,'笔宽',' m');
        put('rail',0,631,w,119);
        for(let j=0;j<8;j++)put('asset'+j,10+j*70-strip,635,64,100);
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
      if(catalog&&s.land.trees.length){
        const group=s.land.trees.filter(t=>t.type===catalog.type);
        const types=species.map((_,i)=>i).filter(i=>s.land.trees.some(t=>t.type===i));
        if(types.length>1){
          const at=types.indexOf(catalog.type);
          put('speciesPrev',11,326,33,35,{type:types[(at+types.length-1)%types.length]});
          put('speciesNext',172,326,33,35,{type:types[(at+1)%types.length]});
        }
        const page=catalog.open?24:3,row=catalog.open?610:366;
        put('speciesCount',44,326,128,35,{total:group.length});
        if(group.length>page){
          put('pagePrev',11,row,33,36,{start:catalog.start?catalog.start-page:floor((group.length-1)/page)*page});
          put('pageNext',172,row,33,36,{start:catalog.start+page<group.length?catalog.start+page:0});
        }
        group.slice(catalog.start,catalog.start+page).forEach((t,i)=>{
          if(catalog.open)put('tree'+t.id,12+49*(i%4),366+40*floor(i/4),45,36,{tree:t});
          else put('tree'+t.id,45+43*i,366,40,36,{tree:t});
        });
      }
      if(!catalog?.open)put('map',20,464,176,176);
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
  function activate(id,b){
    const j=Number(id.slice(-1));
    if(id==='layer3'){
      if(catalog)catalog=null;
      else if(s.tool!==3)choose(3);
      else{catalog={};alignCatalog();}
    }else if(id==='speciesCount'){
      catalog.open=!catalog.open;
      if(catalog.open)catalog.start=floor(catalog.start/24)*24;
      else if(catalog.type===selected()?.type)alignCatalog();
    }else if(id==='speciesPrev'||id==='speciesNext'){
      catalog.type=b.type;catalog.start=0;
    }else if(id.startsWith('page'))catalog.start=b.start;
    else if(id.startsWith('tree')){
      const t=b.tree,y=level(t.x,t.z);
      s.option[3]=0;s.type=t.type;choose(3);s.selected=t.id;cursor=null;
      const p=project(lens(),t.x,y,t.z);
      if(p.scale<=0||p.x<desk.x+63||p.x>desk.x+desk.w-22||p.y<desk.y+56||p.y>desk.y+desk.h-16){
        const to={x:t.x,z:t.z,y};
        if(reduced)Object.assign(s.camera,to);
        else pan={from:{...s.camera},to,t:0};
      }
    }else if(id.startsWith('layer')||id.startsWith('tool')){
      if(!small&&s.tool===j&&id.startsWith('tool')&&s.panel&&!single())s.panel=false;
      else choose(j);
    }else if(id.startsWith('eye')){
      s.visible[j]=!s.visible[j];dirty();
    }else if(id.startsWith('asset')){
      if(s.tool!==3)s.option[3]=0;
      s.type=j;s.selected=0;choose(3);alignCatalog();
    }else if(id.startsWith('opt')){
      s.option[s.tool]=j;s.selected=0;s.panel=true;report('');
    }else if(id.startsWith('light')||id==='cycle'){
      const next=id==='cycle'?(s.light+1)%3:j;
      if(next!==s.light){priorLight=s.light;s.light=next;sunFade=reduced?1:0;shadowDirty=true;}
    }else if(id==='play')switchMode();
    else if(id==='pause')manual();
    else if(id==='resume'){
      if(!held.size)resume();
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
      report('已移除'+species[s.type][0]);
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
      const tree=selected();
      if(tree){
        tree.scale=v/100;
        press.changed=press.before.trees.find(t=>t.id===s.selected).scale!==tree.scale;
        treesDirty=shadowDirty=chartDirty=true;
      }else s.force[3]=v;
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
      if(t.id===s.selected&&(d<1||dragCue()&&hypot(p.x-base.x,p.y-base.y)<=11))return t;
      if(d<best){best=d;chosen=t;}
    }
    return chosen;
  }
  function down(p){
    if(press)return;
    pan=invalid=readout=leaving=null;
    const b=hit(p);
    press={id:p.id,start:p,box:b,kind:b?.kind||'control',origin:{...s.camera},at:age};
    if(b){
      if(small&&(b.id==='rail'||b.id.startsWith('asset'))){
        press.kind='rail';press.offset=strip;
      }else if(b.kind==='slider'){
        if(b.id==='size'&&selected())begin('调整树高');
        slide(p);
      }else if(b.id==='joystick'){manual();stick=null;press.kind='joystick';move(p);}
      else if(b.id==='map'){press.kind='map';move(p);}
      return;
    }
    if(s.walk){
      press.kind='look';press.origin={...s.walk};manual();return;
    }
    if(!inView(p)){press=null;return;}
    if(s.tool===6||p.shift){press.kind='view';cursor=null;return;}
    const prior=single()&&s.visible[3]?pickTree(p):null;
    cursor=prior?{x:prior.x,z:prior.z}:locate(p);
    if(!cursor){press=null;report('请在地面落笔');return;}
    if(!s.visible[s.tool]&&s.tool<5){s.visible[s.tool]=true;dirty();}
    report('');
    if(single()){
      begin(prior?'移栽':title());
      const t=prior||grow(cursor.x,cursor.z,s.land.nextId*87);
      if(!t){
        finish(true);press=null;
        invalid={...cursor};
        report(level(cursor.x,cursor.z)<.14?'水面不能种树':s.land.trees.length===cap?'树木已满，请先擦除':'种得太近，请留一点空隙');
        return;
      }
      s.selected=t.id;s.type=t.type;press.kind='tree';
      alignCatalog();revealAsset();
      press.anchor=project(lens(),t.x,level(t.x,t.z),t.z);
      press.prior=prior;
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
    if(kind==='rail'){
      if(abs(dx)>7||abs(dy)>9)press.dragged=true;
      if(press.dragged)strip=clamp(press.offset-dx,0,railEnd);
    }else if(kind==='control'&&b.id==='remove'){
      if(p.x<b.x||p.x>=b.x+b.w||p.y<b.y||p.y>=b.y+b.h)press.dragged=true;
    }else if(kind==='brush')brush(p);
    else if(kind==='slider')slide(p);
    else if(kind==='tree'&&(press.moving||hypot(dx,dy)>3)){
      press.moving=true;
      if(small)transplantHint=0;
      const pt=inView(p)&&locate({x:press.anchor.x+dx,y:press.anchor.y+dy});
      if(!pt){press.outside=true;report('请移回山谷');return}
      press.outside=false;
      const {x,z}=pt;
      if(abs(x)>=edge-1||abs(z)>=edge-1||level(x,z)<.12){
        invalid={x,z};report(level(x,z)<.12?'请移到岸上':'请移回山谷');return;
      }
      if(s.land.trees.some(t=>t.id!==s.selected&&hypot(t.x-x,t.z-z)<1.2)){
        invalid={x,z,wait:invalid?.wait??.16};
        if(invalid.wait>0)report('');
        return;
      }
      invalid=null;report('');Object.assign(selected(),pt);cursor=pt;
      press.changed=press.prior?.x!==x||press.prior?.z!==z;
      treesDirty=shadowDirty=true;dirty(false);
    }else if(kind==='map'){
      s.camera.x=(clamp((p.x-b.x)/b.w,.06,.94)-.5)*2*edge;
      s.camera.z=(clamp((p.y-b.y)/b.h,.06,.94)-.5)*2*edge;
      s.camera.y=max(0,level(s.camera.x,s.camera.z));cursor=null;
    }else if(kind==='view'){
      s.camera.yaw=origin.yaw-dx*.008;
      s.camera.pitch=clamp(origin.pitch+dy*.004,.315,1.36);
    }else if(kind==='look'&&hypot(dx,dy)>2){
      s.walk.yaw=origin.yaw-dx*.005;s.walk.pitch=clamp(origin.pitch-dy*.004,-.68,.74);
    }else if(kind==='joystick'){
      const u=p.x-b.x-57,v=p.y-b.y-57,r=hypot(u,v),scale=r<=6?0:min(1,(r-6)/40)/r;
      press.u=u*scale;press.v=v*scale;
    }
  }
  function up(p,cancel=false){
    if(!press||press.id!==p.id)return;
    const {kind,box:b,origin,before}=press;
    if(cancel){
      if(kind==='rail')strip=press.offset;
      if(kind==='view'||kind==='map')s.camera=origin;
      if(kind==='look'){s.walk.yaw=origin.yaw;s.walk.pitch=origin.pitch;}
      if(kind==='slider'&&!before)slide({x:b.x+b.w*(b.value-b.lo)/(b.hi-b.lo)});
    }else if(p.x!=null&&kind!=='control')move(p);
    if(kind==='tree'&&!cancel){
      if(small&&transplantHint==null)transplantHint=2.1;
      if(invalid?.wait>0){invalid.wait=0;report('请留出树距');}
    }
    if(kind==='joystick'&&!reduced&&!cancel)stick={u:press.u,v:press.v,left:.105};
    const dragged=press.dragged;
    // Dropping in water must not commit the last dry waypoint.
    const refused=kind==='tree'&&!cancel&&(invalid||press.outside);
    const note=s.note;
    finish(cancel||refused);press=null;
    if(refused){cursor=null;report((note||'落点无效')+' · 移栽已撤回')}
    if(kind==='brush'&&p.x!=null&&(s.tool===0||s.tool===4&&!cancel))cursor=inView(p)?locate(p):null;
    if(!cancel&&!dragged&&(kind==='control'||kind==='rail')&&(p.x==null||hit(p)?.id===b.id))activate(b.id,b);
  }
  function hover(p){
    const b=p&&hit(p);hot=b?.id||'';
    if(!press&&!s.walk){
      cursor=p&&!b&&inView(p)?locate(p):null;
      if(readout?.loss&&cursor&&hypot(cursor.x-readout.x,cursor.z-readout.z)>.5)readout=null;
    }
  }
  function blur(){
    if(press)up({id:press.id},true);
    held.clear();hot='';
    if(s.walk)manual();
  }
  function key(k,repeat=false,e){
    const a=k.toLowerCase();
    leaving=pan=null;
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
        if(press?.box?.id==='resume')press.dragged=true;
        held.add(a);manual();return true;
      }
      if(a===' '&&s.walk.length>3){if(!repeat&&!press)activate(walkAction());return true;}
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
    revealAsset();
    if(cursor===undefined)cursor=locate({x:710,y:264},s.land.height,lens(desk,defaults));
  }
  function tick(dt){
    if(!reduced)age+=dt;
    let redraw=false;
    if(leaving){
      leaving.enter=max(0,leaving.enter-dt/(small?.525:.46));
      if(!leaving.enter)leaving=null;
      redraw=true;
    }
    if(stick&&(stick.left-=dt)<=0)stick=null;
    if(transplantHint>0&&(transplantHint-=dt)<=0)redraw=true;
    if(invalid?.wait>0&&(invalid.wait-=dt)<=0){report('请留出树距');redraw=true;}
    if(sunFade<1){
      sunFade=min(1,sunFade+dt/.39);
      redraw=shadowDirty=true;
    }
    if(readout){
      if((readout.left-=dt)<=0)readout=null;
      redraw=true;
    }
    if(pan){
      pan.t=min(1,pan.t+dt/.25);
      for(const field of ['x','z','y'])s.camera[field]=mix(pan.from[field],pan.to[field],smooth(pan.t));
      if(pan.t===1)pan=null;
      redraw=true;
    }
    if(sprouts.size){
      for(const [id,born] of sprouts)if(age-born>=.207)sprouts.delete(id);
      growthDirty=shadowDirty=true;
    }
    if(s.walk)travel(dt);
    if(notice>0&&!(invalid&&press)&&(notice-=dt)<=0){s.note='';invalid=null;return true;}
    if(redraw||press?.kind==='brush'&&!reduced&&age-press.at<.16)return true;
    refresh+=dt;
    if(!s.walk&&!growthDirty&&(reduced||!s.land.water&&!s.land.grassCount&&!s.land.trees.length||refresh<1/30))return false;
    refresh=0;return true;
  }

  function paper(c,width,height){
    const sheet=c.canvas.ownerDocument?.createElement('canvas')||new c.canvas.constructor(width,height);
    sheet.width=width;sheet.height=height;
    return sheet;
  }
  // These sheets contain individual sprigs, never a camera-facing image of a tree.
  function sprig(c,kind){
    const density=kind==='log'?3:1;
    const page=paper(c,256*density,256*density),g=page.getContext('2d');
    g.scale(density,density);
    let index=SCENE_SEED;const rand=()=>seed(++index);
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
        for(let i=0;i<48;i++){
          const x=129+i*2.7,y=rand()*225-35,width=.65+rand()*2.2;
          let u=x,v=y;
          for(let j=0;j<12;j++){
            const X=u+1.9*rand()-1,Y=v+5+11*rand();
            stroke(u,v,X,Y,width,rand()<.75?'#4b3529ac':'#786047a1');
            stroke(u+width*.73,v,X+width*.72,Y,width*.28,'#fff2c7ba');
            u=X;v=Y;
          }
        }
        for(let j=0;j<375;j++){
          const x=128+rand()*128,y=rand()*284-24,d=5+rand()**2*47,r=.4+rand()*1.7;
          const u=x+rand()*4-2,v=y+d*.58,z=u+rand()*4-2;
          path(g,[x,y,u,v,z,y+d],rand()<.4?'#61493f6b':'#593f3147',r);
          stroke(u+1,v,z+1,y+d,.54,'#fff9e385');
        }
        for(let j=0;j<9;j++){
          const x=134+rand()*114,y=(j+.22+.56*rand())*256/9,r=1.2+rand()*2.3;
          g.save();g.translate(x,y);g.rotate(rand()*.39-.19);
          for(let i=4;i>0;i--)oval(g,0,0,r*i*.33,r*i*.52,i%2?'#3a271dbc':'#f3d9a593');
          path(g,[0,-r*2,-.44,-r*3,1,-r*6],'#472414a1',.73);g.restore();
        }
        for(let j=0;j<1000;j++){
          const x=129+rand()*128,y=rand()*264-7;
          stroke(x,y,x+1.7*rand()-.86,y+1+rand()*7,.18+rand()*.45,rand()<.4?'#fff5cfb4':'#311d16a1');
        }
        for(let j=0;j<36;j++){
          const x=128+rand()*128,y=rand()*256;
          for(let a=0;a<15;a++)oval(g,x+(rand()-.5)*8,y+(rand()-.5)*25,rand()*1.8,rand()*3,
            a%2?'#827a466a':'#d7e1a35e');
        }
        g.fillStyle='#503727';g.fillRect(0,0,128,128);
        for(let i=84;i>0;i--){
          const a=tau*i/84,r=56+rand()*6;
          stroke(64+cos(a)*49,64+sin(a)*49,64+cos(a)*r,64+sin(a)*r,3,rand()<.5?'#774f34':'#62402e');
        }
        for(let i=21;i>0;i--){
          const ring=[];
          for(let j=0;j<=56;j++){
            const a=tau*j/56,r=i*(2.45+.063*sin(5*a+.1*i)+.055*cos(7*a));
            ring.push(66-i*.16+cos(a)*r,63+i*.1+sin(a)*r);
          }
          path(g,ring,null,1,i%2?'#ecca8e':'#ac754e');
        }
        for(let i=0;i<5;i++){
          const a=tau*rand();
          const u=a+.058;
          path(g,[64+cos(a)*19,64+sin(a)*19,64+cos(u)*42,64+sin(u)*42,64+cos(a)*56,64+sin(a)*56],'#51331f',2.2);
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
      const droop=kind==='willow',large=kind==='papery',maple=kind==='maple',sprays=maple?8:large?7:11;
      for(let j=0;j<sprays;j++){
        const a=(j/(sprays-1)-.5)*2.65,x=127+sin(a)*(73+rand()*43),y=125-cos(a)*95+rand()*35;
        const ox=129+rand()*58-29,oy=228+rand()*22;
        stroke(ox,oy,x,y,2,'#ac9062');
        const count=maple?13:large?12:22;
        for(let k=0;k<count;k++){
          const t=.1+.9*k/count;
          const u=mix(ox,x,t)+rand()*36-18,v=mix(oy,y,t)+rand()*39-19;
          const size=(.82+rand()*.82)*(maple?11.8:large?11:droop?13:9),light=floor(175+rand()*80);
          const shade='rgb('+light+','+min(light+5,255)+','+(light-8)+')';
          g.save();g.translate(u,v);g.rotate(droop?.45*(rand()-.5):a+rand()*3-1.5);
          g.scale(droop?.23:large?.83:maple?1:.61,1);g.beginPath();g.moveTo(0,-size);
          if(maple){
            // Five pointed lobes with small gaps at their bases, on the same textured twig.
            g.scale(size,size);
            path(g,[0,-1,.19,-.48,.33,-.57,.23,-.13,.91,-.56,.74,-.08,.96,-.08,.49,.21,
              .77,.45,.2,.4,0,.61,-.19,.46,-.78,.53,-.42,.15,-.94,-.02,-.78,-.13,-.94,-.58,
              -.28,-.09,-.33,-.55,-.17,-.41],null,1,shade);
            path(g,[0,.82,0,-.7], '#ffeda878',.083);
            path(g,[-.62,-.25,0,.23,.62,-.25], '#ffecc47b',.06);
            g.restore();continue;
          }else if(large){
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
  function treeModel(type,form=0){
    const T=THREE,[,colour,height,radius]=species[type],spruce=type===3,needle=spruce||type===5,willow=type===7;
    const wood=new T.Color(type===1?0xf9f4de:type===2?0x887568:type===6?0x604639:spruce?0x867767:0x826149);
    const base=new T.Color(colour);
    let key=87003*(type+1)+form*28471;const rand=()=>seed(++key);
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
    function branch(a,b,r,s,sides=5,bow=0){
      const axis=b.clone().sub(a).normalize(),u=pt(1,0,0).cross(axis).normalize(),v=axis.clone().cross(u);
      const ix=stems.size;
      const joint=bow?a.clone().lerp(b,.46).addScaledVector(pt(axis.z,0,-axis.x),bow*(rand()*2-1)):null;
      if(joint)joint.y-=bow*(.32+.58*rand());
      for(let j=0;j<=sides;j++){
        const f=j/sides,normal=u.clone().multiplyScalar(cos(tau*f)).addScaledVector(v,sin(tau*f));
        const tint=wood.clone().multiplyScalar(.77+rand()*.35);
        stems.vertex(a.clone().addScaledVector(normal,r).addScaledVector(axis,-.16*r),normal,tint,f,a.y*.56);
        if(joint)stems.vertex(joint.clone().addScaledVector(normal,(r+s)*.57),normal,tint,f,joint.y*.56);
        stems.vertex(b.clone().addScaledVector(normal,s).addScaledVector(axis,.16*s),normal,tint,f,b.y*.56);
        if(j){
          const span=joint?3:2,k=ix+span*j;
          stems.face(k-span,k,k+1,k-span+1);
          if(joint)stems.face(k-2,k+1,k+2,k-1);
        }
      }
      return joint;
    }
    function spray(p,a,pitch,w,h,shade){
      const tangent=pt(cos(a),0,-sin(a)).multiplyScalar(.5*w);
      const up=pt(sin(a)*cos(pitch),sin(pitch),cos(a)*cos(pitch)).multiplyScalar(h*.5);
      const normal=pt(.42*sin(a)+p.x/radius,.66+rand()*.78,.42*cos(a)+p.z/radius).normalize();
      const tint=base.clone().multiplyScalar(shade*(.71+rand()*.69));
      if(type===2){
        const sunlit=clamp(.27*(p.y-2.6)+.28*rand(),0,1);
        tint.setHex(0xad2526).lerp(new T.Color(0xf05a23),sunlit).multiplyScalar(shade*(.77+.49*rand()));
      }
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
    const spread=needle?.19:.42,phase=form*2.23;
    function center(t){
      const lean=type===2?.18*sin(8*t)*(1-t):0;
      return pt(spread*sin(5*t+phase)*t+lean*cos(phase),t*height,spread*cos(6*t)*t+lean*sin(phase));
    }
    const trunk=type===1?.168:needle?(form?.147:.193):type===0?.31:type===2?.193:.222;
    const steps=type===2?12:8;
    for(let i=0;i<steps;i++){
      const a=i/steps,b=(i+1)/steps;
      branch(center(a),center(b),trunk*(1-a*.96)*(i?1:1.22),trunk*(1-b*.96),9);
    }
    for(let i=0;i<(needle?5:7);i++){
      const ang=i*2.39+.34*rand(),reach=trunk*(1.94+1.47*rand());
      branch(center(.016+rand()*.028),pt(reach*cos(ang),-.18,reach*sin(ang)),trunk*(.34+.32*rand()),.025);
    }
    if(needle){
      // Some spruces retain sweeping low boughs, others are open below the crown.
      const rows=spruce?(form?10:12):14,skirt=form?.31:.104;
      for(let j=0;j<rows;j++){
        const tier=j/(rows-1);
        const t=spruce?mix(skirt,.94,tier)+.063*(rand()-.5)*sin(tier*Math.PI):.065+j*.066;
        const r=radius*(spruce?(1-.86*t)*(form?.91:1):.28+.7*sin((t+.1)*2.87));
        const arms=spruce?4+floor(5*rand()):9;
        for(let k=0;k<arms;k++){
          const a=k*tau/arms+j*2.4+rand()*.28,d=r*(.71+rand()*.41);
          const start=center(spruce?max(.08,t+(.086*sin(a+phase)+.095*(rand()-.5))*(1-t)):t);
          const pitch=spruce?.33*t+.39*rand()-(form?.13:.256):.78;
          const dir=pt(sin(a),sin(pitch),cos(a)).normalize();
          const w=spruce?d*.57+.29:d*.67+.38,h=spruce?d*.49+.53:d*.62+.69;
          branch(start,start.clone().addScaledVector(dir,.81*d),.043,.013,4);
          for(let l=0;l<3;l++){
            const mid=start.clone().addScaledVector(dir,d*(.32+l*.21));mid.y+=rand()*(spruce?.35:.25);
            spray(mid,a+(rand()-.5)*.8,pitch+rand()*(spruce?.75:.48),w,h,(spruce&&!form?.64:.88)+t*.49);
          }
        }
      }
      for(let i=0;i<13;i++)spray(center(.94),tau*i/13,1.17,.54,1.45,1.6);
      if(spruce&&form)for(let i=0;i<3;i++){
        const p=center(.125+.035*i),a=2.4*i;
        branch(p,p.clone().add(pt(.4*cos(a),.12,.4*sin(a))),.043,.014,4);
      }
    }else if(type===2){
      // Each maple has its own scaffold, including a light gap in the lower crown.
      const nLow=[5,7,6][form],nArms=nLow+11;
      for(let j=0;j<nArms;j++){
        const low=j<nLow,u=j/nArms,v=max(0,(j-nLow)/10);
        const t=low?mix([.184,.126,.145][form],.46,j/nLow)+.025*rand():.465+.4*v;
        const a=(2.18+.16*form)*j+rand()*.66+phase+.38*sin(2.17*j+phase);
        const d=radius*(.56+rand()*.46)*(1-.68*v*v),off=(rand()-.5)*.86;
        const start=center(t),elbow=start.clone().add(pt(sin(a+off)*d*.47,.15+rand()*.42,cos(a+off)*d*.47));
        const fork=branch(start,elbow,trunk*(.45-.32*u),.047-.03*u,6,.118+.13*seed(j+89*form));
        const up=low?.07+.49*rand():.33+.36*rand()-.17*u;
        for(let k=0;k<4;k++){
          const origin=k===3?fork:elbow;
          const az=a+[0,-.83,.58,1.14][k]+(rand()-.5)*.84,reach=(k?.15+.27*rand():.58)*d;
          const end=origin.clone().add(pt(sin(az)*reach,up+.39*rand()-(k?.23:0),cos(az)*reach));
          branch(origin,end,(.039-.021*u)*(k?.74:1),.008,4,.065+.067*rand());
          const sprays=low?(k===3?2:4):4+(k===0);
          const size=(low?k===3?.82:1.07:1.21)+rand()*.3;
          for(let i=0;i<sprays;i++){
            const yaw=az+tau*i/sprays+rand()*.65;
            const pitch=low&&i===3?.79+.58*rand():(low?-.16:.13)+rand()*1.28;
            const w=size*(.82+.38*rand()),h=size*(.77+.32*rand());
            const reach=h*.36*cos(pitch);
            const p=end.clone().add(pt(sin(yaw)*reach,h*.38*sin(pitch),cos(yaw)*reach));
            spray(p,yaw,pitch,w,h,.92+.51*u);
          }
        }
      }
    }else{
      const count=type===1?17:22;
      for(let j=0;j<count;j++){
        const u=(j+.15)/count,a=j*2.397+rand()*.5;
        const t=(type===1?.207:type===4?.134:.32)+u*(type===4?.72:.54);
        const rad=radius*(.54+rand()*.29)*(type===4?1.06-u*.42:Math.sqrt(1-u**2));
        const start=center(t),elbow=start.clone().add(pt(sin(a)*rad*.42,.23+rand()*.6,cos(a)*rad*.42));
        const fork=branch(start,elbow,trunk*(1-u*.8)*.46,.036,5,.12);
        for(let k=0;k<4;k++){
          const az=a+(k-1.5)*.48,d=rad*(.37+rand()*.39);
          const rise=(.22+rand()*.72)*(1.2-.76*u);
          const origin=k===3?fork:elbow;
          const end=origin.clone().add(pt(sin(az)*d,rise+(type===4?.36*sin(a*2):0),cos(az)*d));
          branch(origin,end,.034,.01,4,u<.35?.085:0);
          const size=type===1?1.16+.2*u:type===4?1.55:1.8;
          for(let i=0;i<(type===1&&u<.36?3:5);i++){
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
    const T=THREE,pos=[],normal=[],col=[],tri=[],flex=[],detail=[];
    let response=0,nearby=kind==='fine'||kind==='oats'?1:0;
    function point(a,r,y,color){
      pos.push(r*cos(a),y,r*sin(a));normal.push(.32*cos(a),.94,.32*sin(a));
      flex.push(response);detail.push(nearby);
      const c=new T.Color(color);col.push(c.r,c.g,c.b);
    }
    if(kind!=='bud'){
      const fine=kind==='fine'||kind==='oats',oats=kind==='oats';
      for(let j=0;j<(oats?5:fine?10:8);j++){
        const a=2.397*j,h=oats?.28+.24*seed(j+16)+(j%2)*.077:fine?.105+.19*seed(j+16):.19+.31*seed(j+16);
        const b=oats?.053+.117*seed(j+61):(fine?.116:.077)+.19*seed(j+61),k=pos.length/3;
        const tip=oats?0xc1ac61:j%4?0xadc358:0xd9c378,base=fine?.014:.017,mid=oats?.082:fine?.164:.098;
        response=oats?.54+.46*seed(j+884):fine?.14+.16*seed(j+338):0;
        point(a-1,base,-.022,0x374521);point(a+1,base,-.022,0x475323);
        point(a-mid,b*.47,h*.68,0x778437);point(a+mid,b*.47,h*.68,0x829444);
        point(a,b,h,tip);tri.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4);
        if(oats){
          // Unequal grains hang from a curved stem, finished with a fine awn.
          const d=.023+.046*seed(47+j),y=.09+seed(86+j)*.087,w=.013/(b+d*.4);
          point(a-w,b+d*.26,h+y*.57,0xe3aa54);point(a+w,b+d*.27,h+y*.37,0xf2cc72);
          point(a,b+d*.44+.014,h+y*.5,0xffefb8);point(a+w*.84,b+d*.62,h+y*.86,0xf4bf69);
          point(a-w*.64,b+d*.79,h+y*.76,0xffe7a9);point(a,b+d,h+y,0xffedb5);
          point(a,b+d*1.61,h+y*1.33,0xffebbd);
          tri.push(k+4,k+5,k+7,k+4,k+7,k+6,k+5,k+7,k+9,k+6,k+7,k+8,k+7,k+8,k+9,k+8,k+9,k+10,k+9,k+10,k+11);
          if(j%2){
            point(a+w*1.7,b+d*.4,h+y*.68,0xeccd8a);point(a+w*2.7,b+d*.46,h+y*1.08,0xffedbd);
            tri.push(k+6,k+12,k+8,k+12,k+13,k+8);
          }
        }else if(fine&&j%2){
          const index=pos.length/3,lean=a+.41,r=.062+.066*seed(j+171);
          point(lean-.27,r,-.036,0x535125);point(lean+.27,r,-.036,0x5d5a28);
          point(lean,.183+b*.79,h*(.42+.2*seed(j+27)),0xb8b766);tri.push(index,index+1,index+2);
        }
      }
    }else{
      // Three unequal stems, each with a spiral of half-open bells and a pale tip.
      for(let j=0;j<3;j++){
        nearby=j?1:0;response=.34+.067*j;
        const a=j*2.39,k=pos.length/3,h=[.523,.393,.47][j],r=[.045,.187,.12][j];
        point(a-1,.011,0,0x354722);point(a+1,.011,0,0x455729);
        point(a-.044,r*.52,h*.56,0x8c944d);point(a+.044,r*.52,h*.56,0xb1a55f);
        point(a,r,h,0xc78889);
        tri.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4);
        for(let b=0;b<6;b++){
          const off=pos.length/3,u=a+b*2.399,y=h*(.59+.079*b+.023*seed(j*11+b));
          const d=r*(.52+(y/h-.56)*1.09),w=(.064-.006*b)*(.69+.56*seed(173+j*13+b));
          point(a,d,y,j===1?0xa73168:0xc14272);
          for(let petal=-1;petal<=1;petal++){
            const twist=seed(428+j*23+b*3+petal),dir=u+petal*(.66+.48*twist);
            const span=w*(.73+.43*twist),x=d*cos(a)+span*cos(dir),z=d*sin(a)+span*sin(dir);
            point(Math.atan2(z,x),hypot(x,z),y+w*((petal?.27:.76)+.48*twist),b===5?0xffd5cd:petal?0xe778a5:0xffadc3);
          }
          tri.push(off,off+1,off+2,off,off+2,off+3,off+1,off+2,off+3);
        }
      }
    }
    const g=new T.InstancedBufferGeometry();
    g.setAttribute('flex',new T.Float32BufferAttribute(flex,1));
    g.setAttribute('nearby',new T.Float32BufferAttribute(detail,1));
    for(const [name,data] of [['position',pos],['normal',normal],['color',col]])g.setAttribute(name,new T.Float32BufferAttribute(data,3));
    g.setIndex(tri);
    const count=kind==='fine'?28000:kind==='oats'?14000:total*(kind==='bud'?1:3);
    g.setAttribute('tuft',new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage));
    g.setAttribute('shelter',new T.InstancedBufferAttribute(new Uint8Array(count),1,true).setUsage(T.DynamicDrawUsage));
    g.instanceCount=0;return g;
  }
  function fallenWood(){
    const T=THREE,pos=[],normal=[],uv=[],faces=[];
    // The branch stubs and the two torn ends share one bark / heartwood atlas and draw call.
    for(const [top,bottom,length,angle,y,twist] of [[.166,.24,2,0,0,0],[.035,.071,.32,1.29,.19,-.68],
      [.028,.067,.32,-1.38,-.58,.12],[.021,.055,.34,-1.04,.61,-2.92]]){
      const piece=new T.CylinderGeometry(top,bottom,length,angle?8:24,angle?3:12),offset=pos.length/3;
      const {position,normal:norm,uv:coord}=piece.attributes;
      for(let i=0;i<position.count;i++){
        const x=position.getX(i),z=position.getZ(i),v=position.getY(i),u=coord.getX(i),t=coord.getY(i);
        const bark=abs(norm.getY(i))<.5;
        uv.push(bark?.51+.48*u:.25+.484*(u-.5),bark?t:.75+.484*(t-.5));
        const scale=1+.064*sin(17*x+12*z+v*2.7)+.038*sin(54*x+24*z+v*4.3);
        const bow=angle?0:.043*(1-v*v);
        position.setXYZ(i,x*scale+bow,v+.021*sin(32*z+39*x+v),z*scale+bow*.49);
      }
      piece.computeVertexNormals();
      piece.rotateZ(angle).rotateY(twist).translate(-sin(angle)*cos(twist)*.26,y,sin(angle)*sin(twist)*.26);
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
    sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.043;sun.shadow.bias=-.00019;sun.shadow.radius=1.23;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
    const noise=new Uint8Array(512*512*4),bath=new Uint8Array(total);
    for(let i=0;i<noise.length;i++)noise[i]=seed(i+7041)*255;
    const tex=new T.DataTexture(noise,512,512);tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
    const coast=new T.DataTexture(bath,n,n,T.RedFormat);
    coast.magFilter=coast.minFilter=T.LinearFilter;coast.needsUpdate=true;
    const u={uWind:{value:0},uSun:{value:new T.Vector3(-.44,.68,.59)},uGrain:{value:tex},uPoint:{value:new T.Vector3()},uLayers:{value:new T.Vector4()},
      uLevel:{value:coast},uSky:{value:new T.Color()},uSide:{value:edge}};
    // Keep Lambert's shadow receivers and fog while varying pigment and wind.
    function material(name,parameters,vars,vertex,fragment='',common=''){
      const m=new T.MeshLambertMaterial(parameters);
      m.customProgramCacheKey=()=>name;
      m.onBeforeCompile=shader=>{
        Object.assign(shader.uniforms,u);
        shader.vertexShader=vars+common+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+vertex);
        shader.fragmentShader=common+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+fragment);
        if(name==='meadow')shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',`
          #include <beginnormal_vertex>
          float facing=tuft.x*23.68+tuft.z*17.82;
          mat2 orientation=mat2(cos(facing),-sin(facing),sin(facing),cos(facing));
          objectNormal.xz=orientation*objectNormal.xz;
        `);
        if(name==='canopy'||name==='meadow')shader.fragmentShader=shader.fragmentShader.replace(
          '#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal *= faceDirection;');
        // Keep sun flecks tied to the actual holes in the canopy shadow.
        if(name==='ground'||name==='meadow'||name==='stone'||name==='log')
          shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`
            #include <aomap_fragment>
            reflectedLight.directDiffuse *= vec3(1.34,1.39,1.36);
            reflectedLight.indirectDiffuse *= vec3(.78,.85,1.05);
          `);
      };
      return m;
    }
    const pigment=material('ground',{},'attribute vec4 layers;\n','vPosition=position; vMix=layers; vSlope=1.-normal.y;',`
      vec2 p = vPosition.xz;
      vec3 grain = texture2D(uGrain,p*.047).rgb;
      vec3 under = texture2D(uGrain,p*.0035).rgb;
      vec3 moss = texture2D(uGrain,p*.00039).rgb;
      float cover = vMix.y*uLayers.y*(1.-smoothstep(.72,.878,vMix.x*uLayers.x));
      float dirt = clamp(vMix.x + (under.b-.5)*.24*min(1.,vMix.x*4.),0.,1.)*uLayers.x;
      dirt *= 1.-smoothstep(.035,.45,cover)*(.76+.24*under.g);
      float luma = .57*moss.r+.25*under.r+.18*grain.x;
      vec3 meadow = mix(vec3(.168,.248,.076),vec3(.284,.36,.15),luma);
      meadow *= 1.+(moss.g-.5)*.048+(under.g-.5)*.05+(grain.g-.5)*.12;
      float crest=smoothstep(1.7,7.5,vPosition.y);
      meadow=mix(meadow,vec3(.218,.302,.106)+vec3(.039,.042,.016)*crest,.83*uLayers.w);
      meadow = mix(meadow,vec3(.128,.206,.041)*(.71+luma*.43),.91*cover);
      meadow *= 1.+cover*(.32*(under.b-.5)+.39*(grain.r-.5));
      vec3 soil = vMix.z<.5?vec3(.433,.198,.087):vMix.z<1.5?vec3(.657,.491,.278):vec3(.26,.253,.225);
      soil *= .63 + grain.y*.39 + under.x*.21 + moss.b*.15;
      soil += .094*smoothstep(.71,.95,grain.z)*smoothstep(.52,.9,under.z);
      vec3 field = mix(meadow,soil,dirt);
      float beach = 1.-smoothstep(.025,.43,vPosition.y+.14*(grain.y-.5)+.19*(under.z-.5));
      field = mix(field,vec3(.49,.365,.186)*(.8+.34*grain.x),beach);
      float litter = smoothstep(.27,.75,.47*moss.b+.53*under.g);
      field *= mix(mix(.88,1.14,litter),1.,.88*uLayers.w)*(1.-min(.73,vMix.w));
      if(uPoint.z>0.){
        float dist = length(uPoint.xy-p)/uPoint.z;
        field = mix(field,vec3(.10,.74,.72),.34*(1.-smoothstep(0.,1.,dist)));
      }
      vec2 cells = p*.25;
      vec2 px = max(fwidth(cells),vec2(.0001));
      vec2 line = abs(fract(cells-.5)-.5)/px;
      float grid = (1.-smoothstep(.08,1.04,min(line.x,line.y)))*(1.-smoothstep(.17,.55,max(px.x,px.y)));
      float steep=smoothstep(.002,.19,vSlope);
      // The editor grid is a near-field cue. Keep the brush footprint legible.
      grid *= 1.-smoothstep(30.,88.,distance(cameraPosition,vPosition));
      if(uPoint.z>0.) grid *= .17+.83*smoothstep(.75,1.24,length(uPoint.xy-p)/uPoint.z);
      field *= 1.-(.31+.19*steep)*grid*uLayers.z*(1.-cover*.82)*(1.-dirt*.6);
      diffuseColor.rgb=field;
    `,`
      varying vec3 vPosition;
      varying vec4 vMix;
      varying float vSlope;
      uniform sampler2D uGrain;
      uniform vec3 uPoint;
      uniform vec4 uLayers;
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
      float beam=pow(max(0.,dot(reflect(-look,vec3(0.,1.,0.)),uSun)),13.);
      diffuseColor.rgb=water+(glint*.52+foam*.32)*vec3(.87,.99,.96)
        +vec3(1.,.72,.34)*beam*(.17+1.93*smoothstep(.57,.94,ripple+crossWave*.35));
    `,`
      varying vec3 vPosition;
      uniform sampler2D uGrain, uLevel;
      uniform float uWind,uSide;
      uniform vec3 uSky,uSun;
    `);
    const water=new T.Mesh(new T.PlaneGeometry(edge*2,edge*2).rotateX(-Math.PI/2),waterMaterial);
    water.receiveShadow=true;scene.add(water);
    const glade=material('meadow',{vertexColors:true,side:T.DoubleSide},`
      attribute vec4 tuft; attribute float flex,nearby,shelter; uniform float uWind; uniform vec3 uSun;
    `,`
      vec2 p=tuft.xz;
      float a=facing;
      float variation=fract(a*3.68);
      float gust=sin(dot(p,vec2(.58,.42))-uWind*1.86);
      float flutter=cos(a*.45+uWind*3.79+flex*5.7-position.y*2.);
      float wind=gust+.39*cos(p.y*1.46-uWind*2.8)+.22*flutter;
      transformed.xz=orientation*position.xz;
      float bend=position.y*position.y;
      vec2 lean=vec2(.26*wind+.56*(variation-.5),.15*gust+.13*flutter);
      if(flex>.5){
        float nod=cos(a*.071+uWind*1.94+flex*3.62);
        lean=vec2(.136*wind+.58*(variation-.5)+.23*nod,.1*gust+.19*flutter+.32*(flex-.76));
      }
      transformed.xz+=bend*lean;
      transformed.y*=tuft.w*(1.-flex*bend*.06*wind*wind);
      transformed.xz*=.77+.32*tuft.w+.31*(variation-.5);
      transformed*=1.-shelter*.81;
      vec3 offset=tuft.xyz-cameraPosition;
      if(nearby>.5) transformed*=1.-smoothstep(64.,196.,dot(offset,offset));
      transformed+=tuft.xyz;
      vColor.rgb*=(.67+.68*variation)*(1.+bend*(.24*gust+.16*flutter))*(1.-.53*shelter);
      vWarm=flex>0.?flex*bend*smoothstep(.15,.83,dot(normalize(offset),uSun))*(1.-shelter):0.;
    `,`
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.72,.34)*vWarm;
    `,'varying float vWarm;\n');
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
    const barkMap=sprig(c,'log');
    const timber=material('log',{map:barkMap,bumpMap:barkMap,bumpScale:.38},'',
      'vFacing=normalize(mat3(instanceMatrix)*normal).y;',
      'diffuseColor.rgb*=.5+.78*smoothstep(-.86,.82,vFacing);','varying float vFacing;\n');
    const logs=new T.InstancedMesh(fallenWood(),timber,512);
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
    const mats=['leaf','fir','willow','papery','maple'].map(kind=>material('canopy',{map:sprig(c,kind),vertexColors:true,
      side:T.DoubleSide,alphaTest:.29,alphaToCoverage:true},'uniform float uWind; uniform vec3 uSun;\n',`
      ${sway}
      vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
      float rustle=sin(dot(p,vec3(2.44,2.1,1.78))-uWind*4.4);
      transformed.xz+=(downwind*.095*gust+vec2(.086,.048)*rustle)*uv.y;
      transformed.y+=(.078*rustle+.051*gust)*uv.y;
      vColor.rgb*=1.+(.15*rustle+.08*gust)*uv.y;
      float light=smoothstep(.34,.97,dot(normalize(p-cameraPosition),uSun));
      vWarm=light*(.036+.41*uv.y*uv.y)*clamp(position.y*.17,.23,1.);
    `,`
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.74,.44)*vWarm;
    `,'varying float vWarm;\n'));
    const forms=species.map((attr,i)=>Array.from({length:i===2?3:i===3?2:1},(_,form)=>treeModel(i,form).map((geo,j)=>{
      const mesh=new T.InstancedMesh(geo,j?mats[i===3||i===5?1:i===7?2:i===1?3:i===2?4:0]:barks[i===1?1:0],cap);
      mesh.count=0;mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;scene.add(mesh);return mesh;
    })));
    const models=forms.flat();
    // Render the catalogue once from the same models used for placement.
    const preview=new T.OrthographicCamera(-38.4,38.4,10.5,-.35,.1,100);
    preview.position.set(0,2.1,26);preview.lookAt(0,2.1,0);preview.top-=2.1;preview.bottom-=2.1;preview.updateProjectionMatrix();
    sky.color.set(0xe4efff);sky.groundColor.set(0xffe2b9);sky.intensity=2.24;
    sun.color.set(0xfffbe9);sun.position.set(-46,69,55);sun.intensity=2.45;
    ground.visible=water.visible=false;scene.fog=null;
    const matrix=new T.Matrix4(),tint=new T.Color();
    forms.forEach(([list],i)=>list.forEach(mesh=>{
      mesh.count=1;mesh.setMatrixAt(0,matrix.makeTranslation((i-3.5)*9.6,0,0));mesh.setColorAt(0,tint);
    }));
    sun.castShadow=false;renderer.setClearColor(0,0);renderer.render(scene,preview);sun.castShadow=true;
    atlas=paper(c,renderer.domElement.width,renderer.domElement.height);
    atlas.getContext('2d').drawImage(renderer.domElement,0,0);
    scene.fog=new T.Fog(0xd0e3e8,50,207);ground.visible=true;
    return {scene,camera,sky,sun,ground,water,models,forms,matrix,tint,grass,flowers,fine,oats,rocks,logs,bath,coast,u,
      shelter:new Uint8Array(total),skyTone:new T.Color()};
  }

  function upload(){
    const {ground,water,models,matrix,tint,grass,flowers,rocks,logs,bath,coast,shelter}=world;
    const {position,normal,layers}=ground.geometry.attributes,l=s.land,H=l.height,R=l.relief;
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
        const shore=R[k]<.31&&R[k]>.08&&s.visible[4],verge=soil>11&&soil<179&&s.visible[1];
        const x0=k%n*.5-edge,z0=floor(k/n)*.5-edge;
        const outcrop=mask&&s.visible[2]&&soil<45&&seed(k+97)<.0017+.009*max(0,cos(.53*x0+.41*z0));
        if(outcrop||(shore||verge)&&seed(947+k)<(shore?.33:.125)){
          const bank=outcrop&&hypot(R[k+1]-R[k-1],R[k+n]-R[k-n])>.13;
          const radius=outcrop?.31+(bank?.54:soil<12?.44:.29)*seed(k+803):.039+.21*seed(994+k)**4;
          for(let j=0;j<(bank?2:1)&&rocks.count<rocks.instanceMatrix.count;j++){
            const a=tau*seed(143+k+j),d=j?radius*(.89+.65*seed(k-j)):0;
            const u=x0+d*cos(a),v=z0+d*sin(a),base=level(u,v);
            const cell=Math.round((v+edge)*2)*n+Math.round((u+edge)*2);
            if(base<=.08||j&&(!l.grass[cell]||l.soil[cell]>65))continue;
            const r=radius*(j?.31+.29*seed(k+j):1)*smooth(min(1,(base-.08)/.37));
            matrix.makeRotationY(a).scale(size.set(r*1.17,r*.82,r*.91)).setPosition(u,base+r*.13,v);
            tint.setHex(shore?0x9b9e8d:outcrop?0x999784:0x978b79).multiplyScalar(.75+seed(242+k+j)*.58);
            rocks.setMatrixAt(rocks.count,matrix);rocks.setColorAt(rocks.count++,tint);
          }
        }
        if(!mask)continue;
        // On banks, drift along broken contours. In the valley the flowers
        // follow patches of soil instead of forming parallel stripes.
        const slope=smooth(min(1,(1-normal.getY(k))*18));
        const plain=.44*sin(.66*x0+1.6*z0)+.31*cos(1.47*x0-.39*z0)+.25*sin(2.12*x0+.5*z0);
        const patch=mix(plain,cos(R[k]*7.6+.13*x0+.81*sin(1.04*z0+.53*x0)),.61*slope);
        const vigor=(1-.89*smooth(clamp((soil-65)/143,0,1)))*(.91-.29*patch);
        const budsHere=(mask&8)&&soil<90&&patch+seed(k+817)*.34>.57-.055*slope;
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
      for(const attr of [stems,buds]){
        attr.clearUpdateRanges();attr.addUpdateRange(0,max(4,4*(attr===stems?count:tips)));attr.needsUpdate=true;
      }
    }
    if(treesDirty||fieldDirty){
      logs.count=0;
      for(let i=0;i<total;i++)layers.setW(i,0);
      shelter.fill(0);
      // The occupied footprint shades the soil and presses grass down. The softer
      // outer edge also keeps nearby seed heads from rising through the timber.
      function footprint(x,z,r,u=0,v=0){
        const reach=r+.9,len=u*u+v*v;
        const x0=max(0,Math.ceil((x+edge-abs(u)-reach)*2)),x1=min(n-1,(x+edge+abs(u)+reach)*2);
        const z0=max(0,Math.ceil((z+edge-abs(v)-reach)*2)),z1=min(n-1,(z+edge+abs(v)+reach)*2);
        for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
          const dx=i*.5-edge-x,dz=j*.5-edge-z,f=len?clamp((dx*u+dz*v)/len,-1,1):0;
          const k=j*n+i,d=hypot(dx-f*u,dz-f*v)-r;
          shelter[k]=max(shelter[k],Math.round(255*smooth(clamp((.9-d)/.88,0,1))));
          layers.setW(k,max(layers.getW(k),.68*smooth(clamp((.5-d)/.55,0,1))));
        }
      }
      const up=new THREE.Vector3(0,1,0),dir=new THREE.Vector3(),turn=new THREE.Quaternion(),size=new THREE.Vector3();
      for(let i=0;i<rocks.count;i++){
        rocks.getMatrixAt(i,matrix);
        const r=size.setFromMatrixScale(matrix).x;
        if(r>.32)footprint(matrix.elements[12],matrix.elements[14],r*.86);
      }
      // Fallen logs belong to the painted meadow. Check both ends, then fit the axis to the slope.
      if(s.visible[2]&&s.visible[3]&&l.grassCount&&l.trees.length)for(let j=12;j<n-6;j+=12)for(let i=12;i<n-6;i+=12){
        const k=i+j*n;
        if(!l.grass[k]||l.soil[k]>50)continue;
        const dx=R[k+1]-R[k-1],dz=R[k+n]-R[k-n];
        if(hypot(dx,dz)<.14&&seed(415+k)<.77)continue;
        const uphill=min(1.72,.59/hypot(dx,dz));
        const x=i*.5-edge+seed(k+218)-.24+dx*uphill,z=j*.5-edge+seed(k+219)-.23+dz*uphill;
        const a=Math.atan2(dx,-dz)+.99*(seed(k+820)-.5),r=.72+.41*seed(k+43);
        const u=r*cos(a),v=r*sin(a);
        const clear=(x,z)=>{
          const cell=Math.round((z+edge)*2)*n+Math.round((x+edge)*2);
          return l.grass[cell]&&l.soil[cell]<90&&level(x,z)>.1;
        };
        if(!clear(x-u,z-v)||!clear(x+u,z+v)||!clear(x,z))continue;
        let nearest=Infinity;
        for(const t of l.trees)nearest=min(nearest,(t.x-x)**2+(t.z-z)**2);
        if(nearest>(6.5**2)||nearest<(r+.36)**2)continue;
        const low=level(x-u,z-v),high=level(x+u,z+v),h=.5*(low+high),center=level(x,z);
        const support=min((min(low,high,center)-.1)/.4,(.21-abs(h-center))/.12);
        if(support<=0)continue;
        const scale=(.82+.52*seed(k+44))*smooth(min(1,support));
        dir.set(u,(high-low)*.5,v);
        size.set(scale,dir.length(),scale);
        matrix.makeRotationFromQuaternion(turn.setFromUnitVectors(up,dir.normalize())).scale(size).setPosition(x,h+.153*scale,z);
        logs.setMatrixAt(logs.count,matrix);
        tint.setHex(0xb7a58b).multiplyScalar(.76+.39*seed(k+401));logs.setColorAt(logs.count++,tint);
        footprint(x,z,.2*scale,u,v);
      }
      for(const {geometry} of [grass,flowers]){
        const {tuft,shelter:shade}=geometry.attributes;
        for(let i=0;i<geometry.instanceCount;i++)
          shade.array[i]=shelter[Math.round((tuft.getZ(i)+edge)*2)*n+Math.round((tuft.getX(i)+edge)*2)];
        shade.clearUpdateRanges();shade.addUpdateRange(0,max(1,geometry.instanceCount));shade.needsUpdate=true;
      }
      world.fineCenter=null;
      logs.visible=logs.count>0;
      if(logs.visible)logs.instanceMatrix.needsUpdate=logs.instanceColor.needsUpdate=true;
    }
    if(treesDirty||fieldDirty||growthDirty){
      const size=new THREE.Vector3();
      const updateModels=treesDirty||growthDirty;
      if(updateModels)for(const list of models)for(const mesh of list)mesh.count=0;
      if(s.visible[3])for(const t of l.trees){
        const {x,z,scale,type}=t;
        if(updateModels){
          const f=growth(t.id),rise=treeRise(f),crown=.015+.985*smooth(max(0,(f-.18)/.82));
          matrix.makeRotationY(t.yaw).scale(size.setScalar(scale)).setPosition(x,level(x,z)-.06,z);
          tint.setRGB(.84+.38*seed(t.id),.87+.28*seed(t.id+20),.77+.42*seed(t.id+40));
          const pair=world.forms[type][treeForm(t)];
          for(const mesh of pair){
            if(f<1){
              const radius=mesh===pair[0]?.18+.82*rise:crown;
              matrix.makeRotationY(t.yaw).scale(size.set(radius,rise,radius).multiplyScalar(scale)).setPosition(x,level(x,z)-.06,z);
            }
            mesh.setMatrixAt(mesh.count,matrix);
            if(treesDirty)mesh.setColorAt(mesh.count,tint);
            mesh.count++;
          }
        }
        if(!treesDirty&&!fieldDirty)continue;
        // Short-range contact under the crown complements the moving directional shadow.
        const u=(x+edge)*2,v=(z+edge)*2,r=(species[type][3]+1)*scale*2;
        for(let j=max(0,Math.ceil(v-r));j<=min(n-1,v+r);j++)
          for(let i=max(0,Math.ceil(u-r));i<=min(n-1,u+r);i++){
            const k=i+j*n,f=max(0,1-hypot(i-u,j-v)/r);
            layers.setW(k,layers.getW(k)+f*f*.53);
          }
      }
      if(updateModels)for(const list of models)for(const mesh of list){
        mesh.visible=mesh.count>0;
        if(mesh.count)mesh.instanceMatrix.needsUpdate=true;
        if(treesDirty&&mesh.count)mesh.instanceColor.needsUpdate=true;
      }
    }
    if(treesDirty||fieldDirty)layers.needsUpdate=true;
    terrainDirty=fieldDirty=treesDirty=growthDirty=false;
    for(const mesh of [grass,flowers])mesh.visible=s.visible[2]&&mesh.geometry.instanceCount>0;
  }
  function nearGrass(q){
    const {fine,grass,flowers,oats,fineCenter}=world,l=s.land;
    // The two extra flower stems and near grasses shrink with actual distance.
    // Only drop them from the draw list once they are completely out of range.
    const close=grass.visible&&q.y-l.maxHeight<14;
    const buds=flowers.geometry;
    buds.setDrawRange(0,close?buds.index.count:buds.index.count/3);
    fine.visible=close;oats.visible=close;
    if(!close||fineCenter&&hypot(q.x-fineCenter.x,q.z-fineCenter.z)<2)return;
    const source=grass.geometry.attributes.tuft,attr=fine.geometry.attributes.tuft,grain=oats.geometry.attributes.tuft;
    let count=0,ears=0;
    for(let i=0;i<grass.geometry.instanceCount;i++){
      const x=source.getX(i),z=source.getZ(i);
      if((x-q.x)**2+(z-q.z)**2>17*17)continue;
      const a=x*24.71+z*13.4;
      // Short blades close the root gaps. Bands of ripening grass cross clump
      // boundaries in world space so the grass stays put when turning the camera.
      const ripe=.44*sin(.82*x+.48*z)+.32*cos(1.54*z+.42*x)-.24*sin(1.59*x+1.86*z);
      for(let j=0;j<2;j++){
        const yaw=a+j*2.73,d=.174+.078*cos(a*3.1+j*1.6),u=x+cos(yaw)*d,v=z+sin(yaw)*d;
        const k=Math.round((v+edge)*2)*n+Math.round((u+edge)*2),soil=l.soil[k];
        if(abs(u)>edge||abs(v)>edge||!l.grass[k]||soil>210)continue;
        const y=level(u,v);if(y<.08)continue;
        const size=.96+.31*sin(a*2.7+j*3.62);
        const shade=world.shelter[k],fringe=max(0,1-abs(soil-71)/71);
        const rim=shade>8&&shade<209;
        if(j&&ripe+.24*sin(a*2.13)+.43*fringe+(rim?.54:0)>.12&&soil<150&&shade<209)
          grain.setXYZW(ears++,u,y,v,(.83+.41*ripe+.59*(size-.84)+.14*fringe)*(1-.36*soil/150)*(1-.46*shade/255));
        else attr.setXYZW(count++,u,y,v,source.getW(i)*size*(1-.8*shade/255));
      }
    }
    fine.geometry.instanceCount=count;oats.geometry.instanceCount=ears;
    for(const a of [attr,grain]){
      a.clearUpdateRanges();a.addUpdateRange(0,max(4,(a===attr?count:ears)*4));a.needsUpdate=true;
    }
    world.fineCenter=q;
  }
  const climate=[
    [0xeaf5ff,0xffe3bd,1.51,0xfffae6,2.24,.985,0xd1e4eb,205,'#adcde4','#d2e4ed',0],
    [0xffe9cf,0xd6becf,1.29,0xffba70,4.38,.389,0xf5cda0,147,'#efbc98','#ffe9c3',-1.6],
    [0xd6e8ff,0xb7bed1,2.01,0xffecc8,1.91,.612,0xd9e4dc,129,'#a4c4d2','#e1ece8',2.24]
  ];
  function render(c,q,v){
    if(!stage)stage=makeStage3D();
    if(!world)world=landscape(c,stage.renderer(c,1160,164));
    const renderer=stage.renderer(c,v.w,v.h);
    const {scene,camera,sky,sun,u}=world;
    if(terrainDirty||fieldDirty||treesDirty||growthDirty)upload();
    nearGrass(q);
    const from=climate[priorLight],to=climate[s.light],t=smooth(sunFade),travel=q.progress||0;
    const lerp=i=>mix(from[i],to[i],t),colour=(dst,i)=>dst.set(from[i]).lerp(world.tint.set(to[i]),t);
    const angle=lerp(5),delta=to[10]-from[10];
    const a=s.sun*Math.PI/180-2.145+from[10]+Math.atan2(sin(delta),cos(delta))*t;
    colour(sky.color,0);colour(sky.groundColor,1);sky.intensity=lerp(2);
    const ray=u.uSun.value.set(sin(a)*cos(angle),sin(angle),cos(a)*cos(angle));
    sun.position.copy(ray).multiplyScalar(110);
    colour(sun.color,3);sun.intensity=lerp(4);sun.shadow.intensity=s.shadow?.93:0;
    colour(scene.fog.color,6);scene.fog.far=lerp(7)*mix(1,.52,travel);scene.fog.near=mix(43,12,travel);
    if(shadowDirty){renderer.shadowMap.needsUpdate=true;shadowDirty=false;}
    u.uWind.value=age;u.uSky.value.copy(scene.fog.color);
    const edit=editorAlpha();
    u.uLayers.value.set(+s.visible[1],+s.visible[2],s.grid?edit:0,1-travel);
    const painting=cursor&&edit>0&&s.tool!==6&&!single();
    u.uPoint.value.set(cursor?.x||0,cursor?.z||0,painting?s.width[s.tool]/2:0);
    camera.near=.08;camera.far=380;camera.aspect=v.w/v.h;camera.fov=360/Math.PI*Math.atan(v.h/(2*q.f));
    camera.position.set(q.x,q.y,q.z);
    camera.lookAt(q.x-sin(q.yaw)*cos(q.pitch),q.y-sin(q.pitch),q.z-cos(q.yaw)*cos(q.pitch));
    if(q.progress!=null&&travel<1)camera.setViewOffset(w,h,w/2-q.cx,h/2-q.cy,w,h);
    else if(camera.view?.enabled)camera.clearViewOffset();
    camera.updateProjectionMatrix();renderer.render(scene,camera);
    const top=colour(world.skyTone,8).getStyle(),low=colour(world.skyTone,9).getStyle();
    const horizon=q.cy-q.f*Math.tan(q.pitch),band=mix(V.h*.5,h*.62,travel);
    c.fillStyle=ramp(c,mix(V.y,horizon-band,travel),band,[top,low]);c.fillRect(v.x,v.y,v.w,v.h);
    const centre=project(q,q.x+ray.x,q.y+ray.y,q.z+ray.z);
    if(centre.scale>0&&centre.scale<q.f*3){
      const {x,y}=centre,r=q.f*.66;
      const glow=c.createRadialGradient(x,y,0,x,y,r);
      glow.addColorStop(0,'#fffce6ed');glow.addColorStop(.28,'#fff2c75e');glow.addColorStop(1,'#ffdfb400');
      c.fillStyle=glow;c.fillRect(v.x,v.y,v.w,v.h);
      oval(c,x,y,q.f*.023,q.f*.023,'#fffbe0');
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
    function badge(p,text,right,warning=false,loss=''){
      if(!text&&!loss||p.scale<=0)return;
      if(!text)text=title();
      const size=small?11.8:12.4;
      c.font='600 '+size+'px '+uiFont;
      const height=loss?44:26,width=max(c.measureText(text).width,loss?c.measureText(loss).width:0)+21;
      const floor=V.y+(small?49:8),limit=V.y+V.h-height-7;
      let top=clamp(p.y-height-18,floor,limit);
      const gutter=small?6:top<315?s.panel&&!single()?239:54:8;
      const edge=V.x+V.w-width-(top<V.y+75?75:7);
      let left=clamp(p.x+(right?17:-width-17),V.x+gutter,edge);
      if((loss||preview?.length)&&left<maxRoot+14&&left+width>minRoot-14&&top+height>firstTag&&top<lastRoot){
        if(!right&&minRoot-width-24>V.x+gutter)left=minRoot-width-24;
        else if(right&&maxRoot+24<edge)left=maxRoot+24;
        else if(firstTag-height>=floor)top=firstTag-height;
        else if(lastRoot<=limit)top=lastRoot;
      }
      box(c,left,top,width,height,7,warning?'#713a13ee':'#163b34ef');
      label(c,text,left+width/2,top+13.3,size,warning?'#ffe0a9':'#f5fff8',600,'center');
      if(loss)label(c,loss,left+width/2,top+31,size,'#ffda8b',600,'center');
    }
    const sought=previewTree(),preview=lakePreview(),affected=sought?[sought]:preview||press?.removed||readout?.removed;
    let minRoot=Infinity,maxRoot=-Infinity,firstTag=Infinity,lastRoot=-Infinity;
    const tags=[],hue=sought?'#98fff1':preview?'#ffde82':'#ffb899';
    function numberTags(){
      for(const {x,y,id} of tags){
        box(c,x,y,36,19,5,sought?'#16473ff5':'#603711f5',hue,1.1);
        label(c,'#'+id,x+18,y+9.7,11.3,hue,680,'center');
      }
    }
    if(affected?.length){
      const H=preview||sought?s.land.height:press?.before?.height||s.undo.at(-1).height;
      const tip=cursor&&!sought&&!readout&&project(q,cursor.x,max(0,level(cursor.x,cursor.z)),cursor.z);
      for(const tree of affected){
        const {x,z,type,scale,id}=tree,y=level(x,z,H);
        const root=project(q,x,y,z),peak=project(q,x,y+species[type][2]*scale,z);
        if(root.scale<=0||peak.scale<=0||root.x<V.x-12||root.x>V.x+V.w+12)continue;
        minRoot=min(minRoot,root.x);maxRoot=max(maxRoot,root.x);
        const tx=(root.x+peak.x)*.5,ty=mix(root.y,peak.y,.59);
        const r=max(6,root.scale*species[type][3]*scale*(type===3?.63:.81));
        if(preview||sought)oval(c,tx,ty,r,max(r,(root.y-peak.y)*.41),sought?'#4ef4db45':'#ffb2294a',hue,1.5);
        c.save();if(!preview&&!sought)c.setLineDash([3,3]);
        path(c,[root.x,root.y,tx,ty],'#60320acc',3.4);
        path(c,[root.x,root.y,tx,ty],hue,1.7);c.restore();
        oval(c,root.x,root.y,7.3,7.3,sought?'#164d43':'#723b17',hue,1.45);
        icon(c,sought?'pin':'close',root.x,root.y,11,hue);
        const left=clamp(tx-18,V.x+4,V.x+V.w-40);
        let top=clamp(ty-10,V.y+(small?51:8),V.y+V.h-23);
        for(const tag of tags)if(abs(tag.x-left)<38&&abs(tag.y-top)<22)top=tag.y+22;
        if(tip&&abs(left+18-tip.x)<27&&abs(top+10-tip.y)<20)top=tip.y+11;
        if(tags.length<6&&top<root.y-24&&!tags.some(p=>abs(p.x-left)<38&&abs(p.y-top)<22))tags.push({x:left,y:top,id});
        firstTag=min(firstTag,top-6);lastRoot=max(lastRoot,root.y+13);
      }
      if(!cursor||readout||sought)numberTags();
    }
    if(readout){
      const {x,z,text,right,left,loss}=readout;
      c.save();if(!reduced)c.globalAlpha*=min(1,left/.13);
      badge(project(q,x,max(0,level(x,z)),z),text,right,false,loss);
      c.restore();
      if(loss)return;
    }
    if(sprouts.size&&s.visible[3])for(const tree of s.land.trees){
      if(!sprouts.has(tree.id))continue;
      const root=project(q,tree.x,level(tree.x,tree.z),tree.z);
      if(root.scale<=0)continue;
      const t=growth(tree.id),r=clamp(root.scale*.52,4,12)*(1-.43*t);
      c.save();c.globalAlpha*=1-t;
      oval(c,root.x,root.y,r,r*.49,'#ffd56e91','#fffabc',1.45);c.restore();
    }
    const t=selected();
    if(t&&single()&&s.visible[3]){
      const spruce=t.type===3,y=level(t.x,t.z),high=species[t.type][2]*t.scale*(spruce?1.035:1.09);
      const r=species[t.type][3]*t.scale*(spruce?treeForm(t)?.7:.92:1.14);
      const corners=[];
      for(let j=0;j<8;j++){
        const a=j&1?r:-r,b=(j&2?r:-r)*(spruce?.67:1);
        const x=spruce?a*cos(q.yaw)+b*sin(q.yaw):a,z=spruce?b*cos(q.yaw)-a*sin(q.yaw):b;
        corners.push(project(q,t.x+x,y+(j&4?high:0),t.z+z));
      }
      if(corners.every(p=>p.scale>0)){
        const root=project(q,t.x,y,t.z),peak=min(...corners.map(p=>p.y));
        // Grow the box around the same fixed root. Leave its text at the
        // final crown height so the label never races the new shoot.
        const f=growth(t.id),rise=treeRise(f);
        c.save();c.translate(root.x*(1-rise),root.y*(1-rise));c.scale(rise,rise);
        for(const [j,p] of corners.entries())for(const k of [1,2,4])if(!(j&k)){
          const b=corners[j+k];
          path(c,[p.x,p.y,b.x,b.y],'#57300c59',2.2);path(c,[p.x,p.y,b.x,b.y],'#ffd47c',1.22);
        }
        c.restore();
        const low=max(...corners.map(p=>p.y)),right=max(...corners.map(p=>p.x)),left=min(...corners.map(p=>p.x));
        const cue=dragCue(),floor=V.y+(small?51:8),value=treeName(t)+(cue?'   ·   '+cue:''),size=small?11.6:12.2;
        c.font='600 '+size+'px '+uiFont;
        const width=c.measureText(value).width+25;
        if(right>=V.x&&left<=V.x+V.w&&low>=floor&&peak<V.y+V.h){
          const x=clamp(peak-32>=floor?root.x-width*.5:right+width<V.x+V.w?right+5:left-width-5,
            V.x+(small?6:peak<130?158:55),V.x+V.w-width-(peak<V.y+115?78:7));
          const top=clamp(peak-32>=floor?peak-32:peak+8,floor,V.y+V.h-31);
          c.save();c.globalAlpha*=smooth(clamp((f-.25)/.54,0,1));
          box(c,x,top,width,25,6,'#233c31ec','#ffe29c',1.1);
          oval(c,x+10,top+12.5,3.2,3.2,'#ffd47c');
          label(c,value,x+18,top+12.8,size,'#fff5ce',600);
          c.restore();
          if(spruce)oval(c,root.x,root.y,10,6,'#412c12b3','#ffda7e',1.65);
          if(cue){
            const x=root.x,y=root.y;
            oval(c,x,y,10.5,10.5,'#173c34f5','#ffdc8d',1.5);
            for(const sign of [-1,1]){
              path(c,[x+4*sign,y-2.2,x+6.6*sign,y,x+4*sign,y+2.2],'#ffdc8d',1.5);
              path(c,[x-2.2,y+4*sign,x,y+6.6*sign,x+2.2,y+4*sign],'#ffdc8d',1.5);
            }
            oval(c,x,y,1.58,1.58,'#ffdc8d');
          }else oval(c,root.x,root.y,4,4,'#ffd47c','#53311e',1.22);
        }
      }
    }
    if(invalid){
      const p=project(q,invalid.x,max(0,level(invalid.x,invalid.z)),invalid.z);
      if(p.scale>0){
        oval(c,p.x,p.y,11,8,'#945224bf','#ffca66',1.8);
        icon(c,'close',p.x,p.y,13,'#ffecbb');
        const right=t?p.x>project(q,t.x,level(t.x,t.z),t.z).x:p.x<V.x+V.w/2;
        badge(p,s.note,right,true);
      }
      return;
    }
    if(!cursor||s.tool===6)return;
    const {x,z}=cursor,r=single()?.79:s.width[s.tool]/2;
    if(t&&s.visible[3]&&dragCue()&&t.x===x&&t.z===z)return;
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
    const active=press?.kind==='brush',radius=active?reduced?3:3+2*(1-smooth(min(1,(age-press.at)/.105))):4.4;
    if(!single()||!t||hypot(t.x-x,t.z-z)>.75)oval(c,p.x,p.y,radius,radius,'#2c726576','#eafffd',1.3);
    if(shaping){
      const from=level(x,z,press.before.height);
      const old=project(q,x,max(0,from),z);
      path(c,[old.x,old.y,p.x,p.y],'#12444399',3.8);
      path(c,[old.x,old.y,p.x,p.y],'#d9fff8',1.6);
      oval(c,old.x,old.y,3.5,3.5,'#426e647d','#fffffc',1.4);
      oval(c,p.x,p.y,radius+3,radius+3,'#087362','#dcfff6',1.5);
      oval(c,p.x,p.y,2.35,2.35,'#c8ffef');
    }
    if(!readout&&!sought&&tags.length)numberTags();
    if(active)badge(p,inkChange(),press.start.x<V.x+V.w/2,false,lakeLoss());
    else if(preview?.length){
      const right=p.x<V.x+V.w/2;
      badge({...p,x:right?max(p.x,maxRoot):min(p.x,minRoot)},'此处落笔将移除 '+preview.length+' 株树',right,true);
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
    const tree=selected();
    if(tree&&s.visible[3]){
      const x=108+tree.x*1.1,y=552+tree.z*1.1;
      oval(c,x,y,6,6,'#3a301f','#fffde8',1.5);oval(c,x,y,3.5,3.5,'#ffd47c');
    }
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
    if(!catalog){
      head('undo','操作记录',17,346);label(c,l.action?l.stroke+' 笔':'',195,346,12,sub,580,'right');
      if(!l.action)label(c,'尚未落笔',20,381,13,muted);
      else{
        const names=s.undo.slice(-2).map(p=>p.action).concat(l.action).filter(Boolean);
        label(c,names.join('  ›  '),20,381,12,pine,560);
      }
    }else if(!l.trees.length){
      head('tool3','还没有林木',17,346);label(c,'种下后可按编号查找',20,381,12,sub);
    }
    if(catalog?.open){
      box(c,1,362,214,348,0,milk);
      const tree=previewTree();
      label(c,tree?treeName(tree):'悬停看树冠，点编号选中',108,675,12,sub,550,'center');
    }else{
      head('map','俯视图',17,439);label(c,'点按移景',195,439,11.8,sub,540,'right');
      diagram(c,q);
      path(c,[21,660,21,665,65,665,65,660],sub,1.3);label(c,'40 m',75,665,11.5,sub,520);
      label(c,'窗口 '+(s.grid?'· 4 m 网格':'· 无网格'),195,692,12,sub,540,'right');
    }
    head('sun','日照环境',1034,85);head('camera','透视相机',1034,379);
    label(c,'3D',1258,379,12,pine,640,'right');
    if(single()){
      head('tool3',species[s.type][0],1034,547);
      label(c,selected()?treeSize(selected()):'新树高度',1257,547,12,sub,530,'right');
    }else profile(c);
    head('tool3','树种库',229,541);
    const guide=catalog?.open?'点左侧株数收起编号':single()?(catalog?'点左侧株数展开编号':'展开林木可按编号查找'):
      s.tool===3?'选择树种，拖过坡地成林':'点选树种后落地种植    ·    4 切换成林笔刷';
    label(c,guide,1002,541,12.5,sub,510,'right');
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
    const px=x+w*clamp((value-b.lo)/(b.hi-b.lo),0,1);
    const text=(id==='strength'&&s.tool===4?(value/10).toFixed(1):value)+unit;
    label(c,name,x,y+11,small?14:12.5,ink,550);
    label(c,text,x+w,y+11,small?14:12.7,pine,620,'right');
    box(c,x,y+29,w,3.2,2,hair);box(c,x,y+29,px-x,3.2,2,active?'#098f69':pine);
    oval(c,px,y+30.6,small?7:5.2,small?7:5.2,'white',pine,1.9);
  }
  function treeTile(c,b,j,on){
    const {x,y,w,h}=b,cx=x+w/2;
    box(c,x,y,w,h,7,on?'#e7f6ec':ramp(c,y,h,['#fafbf9','#f0f3ef']),on?pine:hot===b.id?'#92bcab':hair,on?1.65:1);
    const sw=atlas.width/8,size=small?60:89,base=small?y+71:y+99;
    oval(c,cx,base-3,size*.225,small?2:3.4,'#405e241a');
    c.drawImage(atlas,sw*j,0,sw,atlas.height,cx-size/2,base-size*1.13,size,size*1.13);
    if(on){
      oval(c,x+w-11,y+11,7,7,pine);icon(c,'check',x+w-11,y+11,11,'white');
    }
    label(c,species[j][0],cx,y+h-17,small?13:14,on?pine:ink,on?670:540,'center');
  }
  function toolbar(c,q,walking){
    if(!walking){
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
    for(const b of controls(walking)){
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
        if(j===3)path(c,catalog?[20,cy-2,24,cy+2,28,cy-2]:[22,cy-4,26,cy,22,cy+4],col,1.65);
        icon(c,'tool'+j,j===3?44:32,cy,16.5,col);
        label(c,name,j===3?60:50,cy,13.2,col,on?650:540);label(c,stats,166,cy,11.8,on?pine:sub,530,'right');
      }else if(id==='speciesCount'){
        box(c,x,y+2,w,h-4,6,active||catalog.open?wash:'#f1f5f0',hair);
        label(c,species[catalog.type][0]+'  ·  '+b.total+' 株',cx-8,cy,13.1,ink,620,'center');
        const d=catalog.open?-1:1;
        path(c,[x+w-21,cy-2*d,x+w-17,cy+2*d,x+w-13,cy-2*d],pine,1.6);
        if(catalog.open)label(c,(catalog.start+1)+'–'+min(catalog.start+24,b.total)+'  /  '+b.total,108,628,13,ink,590,'center');
      }else if(id.startsWith('page')||id.startsWith('species')){
        const d=id.endsWith('Next')?1:-1;
        if(active)box(c,x,y,w,h,7,wash);
        path(c,[cx-d*3,cy-5,cx+d*2,cy,cx-d*3,cy+5],pine,1.8);
      }else if(id.startsWith('tree')){
        const on=b.tree.id===s.selected;
        box(c,x,y,w,h,6,on?pine:active?wash:'#f0f4f0',on?null:hair);
        label(c,'#'+b.tree.id,cx,cy,12.4,on?'white':ink,610,'center');
      }else if(id.startsWith('eye')){
        icon(c,'eye',cx,cy,17,active?pine:sub);
        if(!s.visible[j])path(c,[cx-8,cy-7,cx+8,cy+7],ink,1.5);
      }else if(id.startsWith('tool')){
        const on=j===s.tool;
        if(active||on)box(c,x,y,w,h,7,on?wash:'#eef3ee');
        icon(c,id,cx,cy-(small?9:0),small?21:18.5,on?pine:ink);
        if(small)label(c,tools[j],cx,cy+14,12.5,on?pine:ink,on?680:550,'center');
      }else if(id==='rail'){
        box(c,10,741,370,3,2,hair);box(c,10+strip*370/554,741,370*370/554,3,2,'#90b49f');
      }else if(id.startsWith('asset')){
        if(!small||x+w>0&&x<390)treeTile(c,b,j,s.tool===3&&j===s.type);
      }else if(id.startsWith('light'))skyChip(c,x,y,j,s.light===j);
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
        const ok=id==='undo'?l.action:s.redo.length,restore=id==='undo'&&readout?.loss,col=restore?'#793814':ok?ink:'#a7b3ae';
        if(restore)box(c,x+2,y+2,w-4,h-4,7,'#ffedcd','#dca352');
        else if(active&&ok)box(c,x,y,w,h,6,wash);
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
      }else if(id==='play'||id==='pause'||id==='resume'||id==='cycle'){
        const play=id==='play',cycle=id==='cycle';
        const glyph=play?walking?'back':'play':cycle?'sun':id==='pause'?'pause':'play';
        const txt=play?walking?'返回编辑':'试玩':cycle?lights[s.light]:id==='pause'?'暂停':'沿路走';
        const color=walking?'white':cycle?pine:small?'white':ink;
        if(walking)box(c,x,y,w,h,11,'#17352fd4','#fff5');
        else if(small&&play)box(c,x,y,w,h,10,pine);
        else if(active)box(c,x,y,w,h,8,wash);
        icon(c,glyph,cx-(play&&walking?32:play||cycle?18:26),cy,16,color);
        label(c,txt,cx+11,cy+.3,walking||small?13:14,color,620,'center');
      }else if(id==='joystick'){
        const catchUp=stick?smooth(stick.left/.105):0;
        const u=press?.kind==='joystick'?press.u:stick?stick.u*catchUp:0;
        const v=press?.kind==='joystick'?press.v:stick?stick.v*catchUp:0;
        const heading=hypot(u,v)>.05&&press?.kind==='joystick'?Math.round(Math.atan2(u,-v)*4/tau+4)%4:-1;
        oval(c,cx,cy,55,55,'#16382d73','#ffffffe0',1.25);
        for(let i=0;i<4;i++){
          c.save();c.translate(cx,cy);c.rotate(i*tau/4);
          if(i===heading){
            c.beginPath();c.arc(0,0,53,-1.98,-1.16);c.strokeStyle='#ffdc87';c.lineWidth=4;c.stroke();
          }
          path(c,[-6,-38,0,-44,6,-38],heading<0?'#ffffffe2':heading===i?'#ffdc87':'#ffffff77',2);c.restore();
        }
        oval(c,cx+u*34,cy+v*34,20,20,'#ffffffe0','#a2cbb4',2);
      }else if(id==='home'||id==='view'||id==='remove'){
        const remove=id==='remove',on=id==='view'&&s.tool===6;
        const col=remove?selected()?'#9d3e2d':muted:on?pine:ink;
        const pressed=remove&&selected()&&press?.box?.id===id&&!press.dragged;
        box(c,x,y,w,h,7,pressed?'#ffd9cf':remove&&!selected()?'#eff2ee':active||on?wash:'white',pressed?'#b56851':hair);
        icon(c,id==='view'?'tool6':id,cx-(remove&&!small?32:20),cy,17,col);
        label(c,remove?small?'移除':'移除树木':id==='view'?'环视':'归位',cx+11,cy,13.5,col,570,'center');
      }
    }
  }
  function status(c,walking){
    const l=s.land;
    let hint;
    if(walking)hint=s.walk.auto?'拖动转向，接手行走':small?'摇杆移动 · 拖动转向':'WASD 移动    ·    拖动转向';
    else if(small&&s.tool===1)hint=title()+'   ·   路面 '+l.road/4+' m²   /   笔宽 '+s.width[1]+' m';
    else if(small)hint=(s.tool===6?'拖动环视':title())+'   ·   '+l.trees.length+' 株树  /  '+l.grassCount+' 簇草  /  '+Math.round(l.water/4)+' m² 水面';
    else if(hot.startsWith('tool')&&!press){
      const i=Number(hot.slice(-1));hint=tools[i]+'    ·    '+['抬高或压低地面','选择红土、白沙或青石',meadowNotes[s.option[2]],'单株种植或拖动成林','挖出湖泊或填回陆地','只擦掉选中的种类','拖动旋转视角'][i];
    }else if(s.tool===2&&!s.panel)hint=title()+'    ·    '+meadowNotes[s.option[2]]+'    ·    [ ] 调笔宽';
    else hint=s.tool===6?'拖动旋转视角    ·    R 归位':single()?'点地面种植    ·    按住树木移栽    ·    4 成林':
      '拖动'+title()+'    ·    [ ] 调笔宽    ·    Shift + 拖动环视';
    const undo=small&&readout?.loss?'挖湖'+(readout.removed?.length?'已移除 '+readout.removed.length+' 株树':'已更改地表')+'  ·  点左上角撤销':'';
    const txt=invalid?hint:undo||s.note||hint,sz=small?12.4:12.8;
    c.font='550 '+sz+'px '+uiFont;
    const span=c.measureText(txt).width+23,x=walking?w-span-17:small?12:326,y=walking?h-50:small?V.y+12:527;
    const contrast=walking||s.note&&!invalid;
    box(c,x,y,span,28,6,contrast?'#16382ddb':small?'#fffffff2':'#eaf2eb');
    label(c,txt,x+11,y+14.5,sz,contrast?'white':ink,550);
  }
  function editorAlpha(){
    return s.walk?1-smooth(min(1,s.walk.enter/.13)):leaving?1-smooth(min(1,leaving.enter/.26)):1;
  }
  function draw(c){
    const q=viewpoint(),full=s.walk||leaving,v=full?{x:0,y:0,w,h}:V,alpha=editorAlpha();
    c.save();c.lineJoin=c.lineCap='round';
    if(!full)background(c,q);
    c.save();c.beginPath();c.rect(v.x,v.y,v.w,v.h);c.clip();
    render(c,q,v);
    c.restore();
    if(alpha>0){
      c.save();c.globalAlpha=alpha;
      if(full){
        c.save();c.beginPath();c.rect(0,0,w,h);c.rect(V.x,V.y,V.w,V.h);c.clip('evenodd');
        background(c,q);c.restore();
      }
      c.save();c.beginPath();c.rect(V.x,V.y,V.w,V.h);c.clip();guide(c,q);c.restore();
      toolbar(c,q,false);status(c,false);c.restore();
    }
    if(s.walk){
      c.globalAlpha=smooth(clamp((s.walk.enter-.095)/.13,0,1));
      toolbar(c,q,true);status(c,true);
    }
    c.restore();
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
  function snapshot(){
    const {land,light,sun,grid,shadow,camera,visible}=s;
    return {land,light,sun,grid,shadow,camera:{...camera},visible:[...visible]};
  }
  function applyProject(data){
    held.clear();sprouts.clear();
    cursor=press=pan=readout=leaving=stick=invalid=catalog=null;
    hot='';notice=0;growthDirty=false;
    Object.assign(s,data,{selected:0,mode:'edit',walk:null,tool:0,panel:true,note:''});
    priorLight=s.light;sunFade=1;dirty();
  }
  function load(data){
    if(press)throw Error('请先完成当前笔画');
    s.undo.push({project:snapshot()});
    if(s.undo.length>24)s.undo.shift();
    s.redo.length=0;
    applyProject(data);
    report('场景已载入 · 可撤销');
  }
  function describe(){
    const l=s.land;
    const mode=s.walk?'林间试玩，'+(s.walk.auto?'沿路行走':'自由视角')+'，已走 '+s.walk.distance.toFixed(1)+' m':
      tools[s.tool]+'，'+title()+(s.tool!==6&&!single()?'，笔宽 '+s.width[s.tool]+' m':'');
    const height=cursor&&press?.kind==='brush'&&(s.tool===0||s.tool===4)?
      '，原高 '+level(cursor.x,cursor.z,press.before.height).toFixed(1)+' m，落点 '+level(cursor.x,cursor.z).toFixed(1)+' m':'';
    const tree=!s.walk&&selected(),ink=press?.kind==='brush'&&cursor&&s.tool?[inkChange(),lakeLoss()].filter(Boolean).join(' · '):'';
    const preview=lakePreview(),sought=previewTree();
    const risk=preview?.length?'，将移除 '+preview.length+' 株树，'+preview.slice(0,6).map(t=>'#'+t.id).join('、')+(preview.length>6?' 等':''):'';
    const cue=s.visible[3]?dragCue():'林木已隐藏';
    const focus=(tree?'，已选'+treeName(tree)+(cue?'，'+cue:''):'')+(sought?'，预览'+treeName(sought):'');
    return mode+height+(ink?'，本笔 '+ink:'')+risk+focus+'，'+lights[s.light]+'，最高 '+l.maxHeight.toFixed(1)+' m，路面 '+Math.round(l.road/4)+
      ' m²，花草 '+l.grassCount+' 簇，树木 '+l.trees.length+' 株，水面 '+Math.round(l.water/4)+
      ' m²，已画 '+l.stroke+' 笔'+(!s.walk&&s.tool===2?'，'+meadowNotes[s.option[2]]:'')+(s.note?'，'+s.note:'');
  }
  resize(1280);
  return {get w(){return w;},get h(){return h;},state:s,snapshot,load,busy:()=>!!press,ground:(x,z,H)=>level(x,z,H),resize,draw,tick,down,move,up,hover,blur,key,
    release(k){held.delete(k.toLowerCase());},describe,replay,dispose(){stage?.dispose();}};
}
