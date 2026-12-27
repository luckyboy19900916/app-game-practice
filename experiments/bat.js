// 巷口六球 · The shrinking ring, the bat and the bounce share a clock.
// Distances in the lane are metres. The player faces down -Z.
function bat(store,reduced=false){
  const w=390,h=694,mid=w/2;
  const goals=[
    {name:'窗边风车',points:5,time:.88,at:[-2.95,4.52,-15.4]},
    {name:'屋顶风车',points:10,time:1.13,at:[3.49,7.88,-14.59]},
    {name:'飞越长巷',points:6,time:1.59,at:[-1.42,14.24,-48.7]}
  ];
  const arrivals=[90,85,82,92,76,81],release=.23,travel=.065,sweet=95,skim=205;
  const s={mode:'ready',paused:false,round:0,records:[],time:0,world:0,swing:null,judgement:'',error:null};
  const arrival=()=>arrivals[s.round]/60;
  const relative=()=>s.time-arrival();
  const offsetMs=()=>Math.round(relative()*1000)||0;
  const goal=()=>goals[s.round%3];
  const speed=()=>Math.round(3.6*16.3/(arrival()-release));
  const score=()=>s.records.reduce((a,b)=>a+b,0);
  const wickets=()=>s.records.filter(value=>!value).length;
  const award=()=>s.judgement==='正中甜区'?goal().points:s.judgement==='擦边'?1:0;
  const pitchHint='合圈时点场内，圈外也行';
  const hit=()=>award()>0;
  const contact=()=>hit()?s.swing+travel:arrival()+.28;
  const age=()=>s.time-contact();
  const duration=()=>hit()?(award()===1 ? .79:goal().time):.18;
  const isSix=()=>award()===6;
  const fadeStart=.76;
  const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
  const spin=t=>(reduced ? .68:14.7)*(1-Math.exp(-3.16*t));
  const sin=Math.sin,cos=Math.cos;
  function launch(retry){
    if(retry)s.records.length=s.round;
    else if(s.mode==='result'){
      if(s.round===5){s.round=0;s.records=[];}
      else s.round++;
    }
    s.mode='pitch';s.time=0;s.swing=s.error=null;s.judgement='';
  }
  function strike(){
    if(s.paused)return;
    if(s.mode==='ready'||s.mode==='result'){launch(false);return;}
    if(s.mode!=='pitch'||s.swing!==null)return;
    s.swing=s.time;
    s.error=offsetMs();
    s.judgement=s.error < -skim?'太早':s.error < -sweet?'擦边':s.error<=sweet?'正中甜区':'太晚';
  }
  function tick(dt){
    if(s.paused)return false;
    s.world+=dt;
    if(s.mode==='ready')return !reduced;
    s.time+=dt;
    if(s.mode==='pitch'&&age()>=0){
      if(!s.judgement)s.judgement='漏球';
      s.mode=hit()?'drive':'out';
    }
    if(s.mode!=='result'&&s.mode!=='pitch'&&age()>=duration()){
      s.records.push(award());
      s.mode='result';
    }
    return !reduced||s.mode!=='result'||age()<duration()+1;
  }
  let held=null;
  function down(p){
    if(held!==null)return;
    held=p.id;
    if((p.x>=w-68&&p.y<=71)||(s.paused&&Math.abs(p.x-mid)<94&&Math.abs(p.y-h*.55)<29)){
      s.paused=!s.paused;
      return;
    }
    if(s.paused)return;
    if(s.mode==='result'){
      if(p.y<h-84)return;
      if(p.x<155)launch(true);
      else strike();
    }else if(s.mode==='ready'||p.y>96||p.x>175)strike();
  }
  function up(p,cancel=false){
    if(held!==p.id)return;
    held=null;
    if(cancel)blur();
  }
  function blur(){
    held=null;
    if(s.mode!=='ready'&&s.mode!=='result')s.paused=true;
  }
  function key(k,repeat){
    k=k.toLowerCase();
    if(![' ','enter','p','r','escape'].includes(k))return false;
    if(repeat)return true;
    if(k==='p'||k==='escape')s.paused=!s.paused;
    else if(!s.paused){
      if(k==='r')launch(true);
      else if(k===' '||s.mode==='ready'||s.mode==='result')strike();
    }
    return true;
  }
  function replay(frame){
    if([39,129,252,337,476,558,724,796,985,1099,1186,1254,1338].includes(frame))key(' ');
    if(frame===902)key('r');
    return frame>=1510;
  }
  function timing(){
    if(s.error===null)return '未挥板';
    if(s.error===0)return '偏差 0 毫秒';
    return (s.error<0?'提前 ':'晚了 ')+Math.abs(s.error)+' 毫秒';
  }
  function describe(){
    const lead='第 '+(s.round+1)+' 球，'+goal().name+'，'+speed()+' 公里/时，';
    const line=score()+' 分，失门 '+wickets()+' 次';
    const state=s.mode==='ready'?'点场内发球，双圈重合时再点挥板':
      s.mode==='result'?(s.round===5?'六球结束':'本球结束')+'，本球 +'+award()+'，可重练或'+(s.round===5?'再开一局':'下一球'):
      s.mode==='out'?'横木落地':s.mode==='drive'?(award()===1?'贴地滚出':'追球'):
      hit()?'挥板中':s.time<release?'投手起势':relative()<-.38?'来球':offsetMs()<-sweet?'弹地':offsetMs()<=sweet?'双圈重合':'球已过板';
    const hint=s.mode==='pitch'&&s.swing===null&&offsetMs()<-sweet?'，'+pitchHint:
      s.mode==='result'&&award()>1?['，叶片带动窗扇','，支杆弯下回弹','，球飞过屋脊'][s.round%3]:'';
    return (s.paused?'暂停，按 P 继续，':'')+lead+line+'，'+(s.judgement?s.judgement+'，'+timing()+'，':'')+state+hint;
  }

  // The last few metres slow down. Even at opposite ends of the sweet
  // window the blade meets a slightly different point on the rising ball.
  function incoming(d){
    if(d<-.38){
      const u=clamp((arrival()+d-release)/(arrival()-release-.38),0,1);
      return [mix(.16,.42,u)+.20*sin(Math.PI*u),mix(1.707,.101,u)+2.73*u*(1-u),mix(-21.91,-9.445,u*(.64+.36*u))];
    }
    // Let an unreturned ball run through the crease once the green ring
    // closes. A swing already accepted still meets the original trajectory.
    const pass=hit()?0:clamp((d-sweet/1000)/(.28-sweet/1000),0,1);
    d+=.049*sin(Math.PI*pass)**2;
    const t=d-travel;
    return [mix(.42,-.258,ease((d+.38)/.53)),.745-3.25*t*t,
      -5.48+t*2.1-9.15*Math.min(t,0)**2-25*Math.min(0,d+.159)**2+32*Math.max(0,d-.155)**2];
  }
  function trajectory(t){
    if(t<0||s.mode==='ready')return incoming(s.mode==='ready'?-arrival():contact()+t-arrival());
    if(!hit())return [-.26+.54*t,Math.max(.09,.595+.72*t-6*t*t),-4.53+2.35*Math.min(t,.65)];
    // A six scores as it clears the near parapet. The same parabola
    // continues for another second as the camera coasts over the roofs.
    const start=incoming(s.swing+travel-arrival()),span=duration()-.085;
    const u=clamp(t-.085,0,span+(isSix()?1:0))/span;
    if(award()===1){
      return [mix(start[0],1.53,u),u<.22?mix(start[1],.09,(u/.22)**1.4):.09+.33*Math.abs(sin((u-.22)*10))*(1-u),mix(start[2],-13.6,1-(1-u)**1.4)];
    }
    const end=goal().at,arc=u*(1-u),a=s.round%3;
    return [mix(start[0],end[0],u)+(a===2?7.3*arc:0),mix(start[1],end[1],u)+arc*[3.85,7.4,10.7][a],mix(start[2],end[2],u)];
  }

  let stage,world,exposure;
  function build(renderer){
    const T=THREE,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
    let seed=34197;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(62.5,w/h,.05,185);
    scene.fog=new T.FogExp2(0xffe6d3,.015);
    const light=new T.DirectionalLight(0xffe2b3,3.98);
    light.target.position.set(0,1,-15);
    light.position.set(-11.5,19,-22.3);
    light.castShadow=true;
    light.shadow.mapSize.set(1536,1536);
    Object.assign(light.shadow.camera,{left:-16,right:16,top:15,bottom:-15,near:.3,far:48});
    light.shadow.camera.updateProjectionMatrix();
    light.shadow.normalBias=.018;
    light.shadow.bias=-.00015;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFShadowMap;
    renderer.shadowMap.autoUpdate=false;
    renderer.shadowMap.needsUpdate=true;
    scene.add(light,light.target,new T.HemisphereLight(0xabd5ff,0xffbc89,2.13));

    // Batch the painted solids of a facade or one moving joint. This leaves
    // the whole lane in a handful of draw calls regardless of window count.
    const paint=new T.MeshLambertMaterial({vertexColors:true});
    const pure=new T.MeshBasicMaterial({vertexColors:true});
    const cube=new T.BoxGeometry(1,1,1),bead=new T.SphereGeometry(1,12,8),cyl=new T.CylinderGeometry(1,1,1,10);
    const colors=new Map(),up=V(0,1,0);
    let pos=[],norm=[],rgb=[],idx=[];
    const mat=new T.Matrix4(),q=new T.Quaternion(),m3=new T.Matrix3(),v=V(),n=V();
    function solid(geo,x,y,z,sx,sy,sz,tint,rot,shade=.98){
      const {position:p,normal:a}=geo.attributes,base=pos.length/3;
      if(!colors.has(tint))colors.set(tint,new T.Color(tint));
      const col=colors.get(tint);
      if(rot?.isQuaternion)q.copy(rot);
      else if(rot)q.setFromEuler(new T.Euler(...rot));
      else q.identity();
      mat.compose(v.set(x,y,z),q,n.set(sx,sy,sz));
      m3.getNormalMatrix(mat);
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i).applyMatrix4(mat);
        n.fromBufferAttribute(a,i).applyNormalMatrix(m3);
        pos.push(v.x,v.y,v.z);
        norm.push(n.x,n.y,n.z);
        const b=(n.y<-.6 ? .79:1)*(v.y<y?shade:1);
        rgb.push(col.r*b,col.g*b,col.b*b);
      }
      const list=geo.index?.array;
      for(let i=0;i<(list?.length||p.count);i++)idx.push(base+(list?list[i]:i));
    }
    function block(x,y,z,a,b,c,color,rot,shade){solid(cube,x,y,z,a,b,c,color,rot,shade);}
    function ball(x,y,z,a,b,c,color,rot){solid(bead,x,y,z,a,b,c,color,rot,.88);}
    function rod(a,b,r,color){
      const start=V(...a),d=V(...b).sub(start),len=d.length();
      start.addScaledVector(d,.5);
      solid(cyl,start.x,start.y,start.z,r,len,r,color,new T.Quaternion().setFromUnitVectors(up,d.normalize()));
    }
    function finish(parent=scene,material=paint,shadow=false){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
      g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      g.setIndex(idx);
      const mesh=new T.Mesh(g,material);
      mesh.castShadow=mesh.receiveShadow=shadow;
      parent.add(mesh);
      pos=[];norm=[];rgb=[];idx=[];
      return mesh;
    }
    function group(parent,x,y,z){
      const node=new T.Group();
      node.position.set(x,y,z);parent.add(node);
      return node;
    }
    // A profile consists of elliptical rings [height, radius X, radius Z, centre X, centre Z].
    function shape(rings,color,count=14){
      const points=[],indices=[];
      rings.forEach(([y,rx,rz,x=0,z=0],j)=>{
        for(let i=0;i<count;i++){
          const a=tau*i/count;
          points.push(x+rx*cos(a),y,z+rz*sin(a));
          const k=j*count+i,l=j*count+(i+1)%count;
          if(j)indices.push(k-count,k,l,l,l-count,k-count);
        }
      });
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(points,3));
      g.setIndex(indices);g.computeVertexNormals();
      solid(g,0,0,0,1,1,1,color);
    }
    const cream=0xffeed2,navy=0x203051,berry=0xe9384d,mint=0x0ccba9,gold=0xffb523,wood=0x93492b;
    // Stone pavers repeat over eight metres. Their joints, chalk wear and
    // colour variation belong to the ground, so they move with the camera.
    const grid=Float32Array.from({length:256*256},()=>rand()-.5);
    function noise(x,z,period){
      const X=Math.floor(x),Z=Math.floor(z),u=x-X,k=z-Z;
      const i=X&(period-1),j=(X+1)&(period-1),a=(Z&(period-1))*256,b=((Z+1)&(period-1))*256;
      return mix(mix(grid[a+i],grid[a+j],u),mix(grid[b+i],grid[b+j],u),k);
    }
    const size=768,pixels=new Uint8ClampedArray(size*size*4);
    for(let i=0;i<size*size;i++){
      const x=(i%size)/size,z=Math.floor(i/size)/size;
      const mottled=noise(64*x,64*z,64),grit=noise(256*x,256*z,256);
      const a=10*x+.018*grit,b=12*z+.02*mottled+.008*grit;
      const crack=Math.min(Math.abs(a-Math.round(a)),Math.abs(b-Math.round(b)));
      const tile=grid[(Math.floor(a)&15)+256*(Math.floor(b)&15)];
      const detail=23*noise(8*x,8*z,8)+19*mottled+19*grit+12*(rand()-.5)+14*tile;
      const v=detail-(crack<.009?54:crack<.02?-8:0)-46*ease((Math.abs(x-.5)-.28)*6);
      pixels[i*4]=214+v;pixels[i*4+1]=195+v;pixels[i*4+2]=175+v;pixels[i*4+3]=255;
    }
    const stones=new T.DataTexture(new Uint8Array(pixels.buffer),size,size);
    stones.colorSpace=T.SRGBColorSpace;
    stones.wrapT=T.RepeatWrapping;stones.repeat.y=6;stones.generateMipmaps=true;
    stones.minFilter=T.LinearMipmapLinearFilter;stones.magFilter=T.LinearFilter;stones.anisotropy=4;
    stones.needsUpdate=true;
    const floor=new T.Mesh(new T.PlaneGeometry(8,48),new T.MeshLambertMaterial({map:stones}));
    floor.rotation.x=-Math.PI/2;floor.position.z=-21;floor.receiveShadow=true;scene.add(floor);
    for(const side of [-1,1]){
      block(3.43*side,.036,-18,.92,.075,36,0xc49572);
      for(let i=0;i<42;i++)block(2.98*side,.07,-.42-.85*i,.16,.14,.837,i%4?0xffcd90:0xf0af79);
      block(2.86*side,.004,-18,.08,.008,36,0x956653);
    }
    finish(scene,paint,true);
    for(let i=0;i<228;i++){
      const z=-4-rand()*20,x=(i%2?1:-1)*(.72+rand()*2.13);
      if(z>-6.7&&x<1.6&&x>-1.67)continue;
      block(x,.006,z,.026+rand()*.082,.011,.029+rand()*.029,[0xc99565,0xee8d5a,0xffcb43,0x94755f][i%4],[0,rand()*3,0]);
    }
    for(const [x,z,len,across] of [[-.26,-4.39,2.77,true],[-.26,-5.62,2.36,true],[-1.42,-4.98,2.88,false],[.90,-4.98,2.88,false],[-.26,-21.92,2.3,true]]){
      const steps=Math.round(len*45);
      for(let j=0;j<steps;j++){
        const d=(j/steps-.5)*len,b=(rand()-.5)*.021,r=.035+rand()*.028;
        if(rand()<.035)continue;
        block(x+(across?d:b),.003,z+(across?b:d),across ? .03:r,.005,across?r:.03,rand()<.22?0xb7bdb7:0xfff9df);
      }
    }
    finish(scene,pure);
    // Faded street furniture and parapets give a scale cue on lofted drives.
    const leaf=new T.IcosahedronGeometry(1,0);
    const plaster=[0x089f98,0xffc827,0xffcf9e,0x9357c1,0xe86751,0x28b995,0xea5674,0x57adce];
    for(let row=0;row<5;row++)for(let col=-5;col<=5;col++){
      if(!row&&!col)continue;
      const x=col*6.28+.32*rand(),z=-39.2-6.2*row+.45*rand();
      const tower=row===4&&col===-1;
      const top=col?4+rand()*5.4+(tower?2.45:0):[0,5.28,6.19,7.43,5.6][row];
      const tint=col?plaster[Math.floor(rand()*plaster.length)]:[0,0x8654a6,0xc14747,0x218687,0xe5a34d][row];
      const base=tower?0xc83642:tint;
      block(x,top/2,z,6.11,top,5.92,base,null,.69);
      block(x,top,z,6.21,.14,6,0xf2bd94);
      block(x,top-.16,z+2.982,6.11,.19,.075,0x9e5e56);
      for(let j=0;j<5;j++)block(x-2.5+j*1.25,top+.2,z+2.87,.69,.36,.19,base);
      for(let j=0;j<3;j++){
        block(x-1.82+j*1.82,top-1.28,z+2.98,.85,1.35,.055,0x523455);
        block(x-1.82+j*1.82,top-.58,z+3.06,1.04,.09,.26,cream);
        block(x-1.82+j*1.82,1.71,z+2.98,1.05,2.38,.05,0x68384c);
        if(tower||(row<3&&Math.abs(col)<=2)||!col){
          const a=x-1.82+j*1.82;
          block(a,top-1.26,z+3.03,.097,1.36,.108,cream);
          block(a,top-1.02,z+3.031,.91,.086,.102,cream);
          block(a,top-1.97,z+3.02,1.109,.145,.45,cream);
          block(a,top-.58,z+3.19,1.084,.093,.37,berry,[.43,0,0]);
          block(a,1.75,z+3.13,1.19,2.75,.081,cream);
          const door=col?0x683946:j===1?0x165878:0x436a80;
          block(a,1.74,z+3.21,1.03,2.65,.105,door);
          if(!col&&row===1){
            block(a,.218,z+3.32,1.3,.424,.7,0xf5c493);
            block(a,3.027,z+3.387,1.442,.148,.69,0xb64c47,[.284,0,0]);
            block(a,1.783,z+3.274,.036,2.614,.046,navy);
            for(const d of [-1,1]){
              block(a+d*.253,2.34,z+3.281,.343,.906,.049,0x204363);
              block(a+d*.253,1.14,z+3.281,.343,.852,.049,0x204363);
              ball(a+d*.124,1.704,z+3.337,.057,.058,.063,gold);
            }
          }
        }
      }
      // The water tank and two storeys of shutters give the ball a
      // recognisable landmark to clear beyond the last close terrace.
      if(tower){
        block(x,top-2.37,z+3.01,6.16,.11,.26,cream);
        for(let j=-1;j<=1;j++){
          const a=x+j*1.82;
          block(a,top-3.54,z+3,.94,1.42,.09,0x483049);
          block(a,top-3.54,z+3.06,.08,1.43,.07,cream);
          block(a,top-3.27,z+3.06,.94,.085,.07,cream);
          block(a,top-4.29,z+3.08,1.19,.137,.4,cream);
          for(const d of [-1,1])block(a+d*.55,top-1.28,z+3.04,.21,1.33,.12,0x138a81);
        }
      }
      if(!col&&row===2){
        // A shaded rooftop pavilion sits to one side of the six-run arc.
        const tx=x+1.87,tz=z+.54;
        block(tx+.176,top+.088,tz+.155,1.87,.015,1.89,0xb87763);
        block(tx,top+.19,tz,1.59,.34,1.59,0x772d47);
        for(const i of [-1,1])for(const j of [-1,1]){
          solid(cyl,tx+i*.56,top+1,tz+j*.56,.087,1.36,.087,cream);
          block(tx+i*.56,top+1.55,tz+j*.56,.244,.21,.244,0xffcb7a);
        }
        block(tx,top+1.76,tz,1.77,.19,1.77,0x963946);
        block(tx,top+1.87,tz,1.87,.09,1.87,cream);
        ball(tx,top+1.89,tz,.82,.84,.82,0x167479);
        solid(cyl,tx,top+2.84,tz,.034,.69,.034,0xb96834);
        ball(tx,top+3.16,tz,.097,.097,.097,gold);
      }else if(col&&rand()<.33){
        block(x+1.3,top+.48,z,1.58,.96,1.58,base);
        block(x+1.3,top+.96,z,1.73,.112,1.73,cream);
        ball(x+1.3,top+1,z,.82,.87,.82,col%2?0xb64c47:0x20838b);
        solid(cyl,x+1.3,top+1.88,z,.045,.69,.045,gold);
      }else if(col&&rand()<.55){
        solid(cyl,x-1.35,top+.6,z,.49,1.18,.49,navy);
        for(let j=0;j<3;j++)solid(cyl,x-1.35,top+.16+j*.46,z,.511,.048,.511,0x4e5e8a);
      }
      if((row<3&&Math.abs(col)<3)||(row===3&&(col===-1||!col))){
        for(const d of [-1,1])block(x+d*2.99,top+.195,z,.13,.54,5.93,base);
        block(x,top+.189,z-2.906,5.99,.471,.131,base);
        for(let j=0;j<8;j++)block(x-2.72+j*.78,top+.031,z,.72,.093,5.44,j%2?0xf6c29d:0xf9ccaa);
        if(!col&&row<3){
          // Woven rugs laid out to dry give a sense of the roof's scale.
          const rx=x+(row===1?1.17:-1.47),rz=z-.246;
          block(rx,top+.098,rz,1.968,.036,3.14,row===1?0x236481:0xb6444c);
          for(const d of [-1,1]){
            for(let j=0;j<3;j++)block(rx,top+.12,rz+d*(1.12+j*.111),1.959,.016,.058,j===1?gold:cream);
            for(let j=0;j<12;j++)block(rx-.9+j*.16,top+.092,rz+d*1.63,.042,.022,.13,cream);
          }
          for(const [i,tint] of [cream,0xe79328,0x28657c].entries()){
            const r=1-.27*i;
            block(rx,top+.127+i*.021,rz,r,.022,r,tint,[0,.785,0]);
          }
          for(const offset of row===1?[-2.26,-1.62,1.84]:[-2.16,-1.53]){
            const a=x+offset,b=z-2.32;
            solid(cyl,a+.1,top+.091,b+.058,.29,.016,.228,0xb87359);
            solid(cyl,a,top+.279,b,.184,.396,.184,0xa73928);
            solid(cyl,a,top+.436,b,.219,.079,.219,0xed793e);
            for(const d of [-1,0,1])solid(leaf,a+d*.134,top+.641,b,.119,.284,.124,d?0x267555:0x499850,[0,0,-.55*d]);
          }
        }
        if(col){
          const wall=x-3.08*Math.sign(col);
          for(let j=-1;j<2;j++){
            block(wall,top-1.38,z+1.76*j,.085,1.41,.84,0x4d3852);
            block(wall,top-.62,z+1.76*j,.33,.13,1.01,cream);
            block(wall,top-2.12,z+1.76*j,.21,.11,.93,cream);
          }
        }
      }
    }
    // A lower, hazier district separates the terraces from the foothills.
    for(let i=0;i<34;i++){
      const x=(i%17-8)*5.06+(i<17 ? .14:1.75),z=(i<17?-72:-84)+1.04*cos(i*3.13);
      const top=5.56+4.22*sin(i*3.674)**2+(i===7?1.69:i<17?0:1.04);
      const tint=[0xa76464,0x936582,0xeaa067,0x965366,0xd38773,0x649398][i%6];
      block(x,top/2,z,4.91,top,4.84,tint);
      block(x,top,z,4.98,.249,4.91,0xf5c496);
      if(i%3===0)block(x-.54,top+.602,z,2.47,1.211,3.14,tint);
      for(let j=-1;j<2;j++){
        const a=x+j*1.37;
        block(a,top-1.38,z+2.443,.707,1.274,.079,0x684568);
        if(i>=5&&i<=9){
          block(a,top-.69,z+2.54,.97,.12,.43,0xbb3541,[.34,0,0]);
          block(a,top-2.05,z+2.46,.92,.1,.24,cream);
          block(a,top-1.38,z+2.49,.066,1.28,.072,cream);
        }
      }
    }
    // The lane continues through the old gate. The open arch frames a
    // second stretch of sunlit paving behind the bowler.
    block(0,3.39,-32.91,6.8,.72,.69,0xeba04f);
    block(0,3.73,-32.79,7,.19,1.14,cream);
    block(0,3.064,-32.86,3.76,.096,.93,0x813843);
    for(const d of [-1,1]){
      block(d*2.53,1.55,-32.91,1.85,3.1,.69,0xdf8c49);
      block(d*1.67,1.52,-32.83,.24,3.04,.91,cream);
      block(d*1.66,.25,-32.81,.39,.5,1.09,0xb74732);
      block(d*1.38,2.85,-32.85,.88,.19,.88,cream,[0,0,-d*.63]);
      block(d*2.51,1.44,-32.54,.95,1.52,.32,0x265270);
      for(let j=0;j<5;j++)block(d*2.51,.91+.28*j,-32.36,.85,.132,.093,0x35948a,[.3,0,0],.65);
      block(d*2.51,2.31,-32.35,1.16,.11,.63,0xb93832,[.24,0,0]);
      block(d*2.51,.66,-32.35,1.08,.12,.43,cream);
    }
    for(let k=-15;k<=15;k++){
      const x=k*.201,y=3.51-.27*cos(k*.55)**2;
      ball(x,y,-32.23,.11,.13,.11,k%3?0xff932c:berry);
    }
    block(0,-.52,-41,145,.7,86,0xd7b684);
    finish();
    function flowers(x,y,z,scale=1){
      solid(cyl,x,y+.095*scale,z,.12*scale,.19*scale,.12*scale,0xdf512e);
      solid(cyl,x,y+.18*scale,z,.15*scale,.06*scale,.15*scale,0xf6854f);
      for(let i=0;i<7;i++){
        const a=i*2.4,r=(.08+.085*rand())*scale;
        solid(leaf,x+cos(a)*r,y+scale*(.29+rand()*.15),z+sin(a)*r,.101*scale,.19*scale,.107*scale,i%2?0x37a458:0x087865,[0,a,.74]);
        if(i%2)solid(leaf,x+.95*cos(a)*r,y+scale*(.45+rand()*.21),z+sin(a)*r,.09*scale,.085*scale,.098*scale,i%3?0xff2464:0xffae24);
      }
    }
    const panels=[];
    function shutter(x,y,z,tall,accent){
      block(x,y,z,.41,tall+.08,.087,accent);
      for(let i=-2;i<3;i++)block(x,y+i*.21,z+.05,.316,.145,.05,accent,[.23,0,0],.63);
    }
    function shutters(x,y,z,wide,tall,accent,open){
      block(x,y,z,wide+.19,tall+.18,.092,cream);
      block(x,y,z+.065,wide,tall,.061,0x303454);
      if(!open){
        block(x,y,z+.1,wide-.09,tall-.12,.04,0x527a90,null,.57);
        block(x,y,z+.139,.055,tall,.048,cream);
        block(x,y+.21,z+.135,wide,.064,.04,cream);
        for(let i=0;i<2;i++)block(x-.28+i*.115,y-.13,z+.128,.056,.55,.015,0x87c9d8,[0,0,-.47]);
        for(const side of [-1,1])shutter(x+side*(wide*.5+.25),y,z+.074,tall,accent);
      }
      block(x,y+tall*.5+.12,z+.14,wide+1,.087,.52,accent,[.23,0,0]);
      block(x,y-tall*.5-.09,z+.12,wide+.28,.106,.39,cream);
    }
    // Occlusion painted into the plaster stays visible on the shaded side
    // of the street, where a sun shadow would not reach the wall.
    function shadeUnder(x,y,width,drop,wall){
      const tint=new T.Color(wall).multiplyScalar(.31).getHex();
      block(x,y-drop/2,.021,width,drop,.006,tint,null,2.78);
    }
    function balcony(x,y,width,wall,cloth){
      shadeUnder(x,y-.13,width+.06,.84,wall);
      block(x,y-.07,.42,width+.16,.17,.93,cream);
      block(x,y-.19,.28,width+.08,.105,.72,0xad6a51);
      for(const d of [-1,1]){
        block(x+d*width*.38,y-.36,.22,.14,.12,.87,cream,[-.62,0,0]);
        block(x+d*width*.5,y+.395,.41,.075,.79,.075,navy);
        block(x+d*width*.5,y+.79,.42,.071,.089,.86,navy);
      }
      block(x,y+.77,.849,width+.08,.085,.081,navy);
      block(x,y+.145,.849,width+.03,.045,.056,navy);
      const bars=Math.round(width/.19);
      for(let k=0;k<=bars;k++)block(x+width*(k/bars-.5),y+.41,.85,.042,.82,.045,cream);
      if(cloth){
        const a=x-width*.19;
        block(a,y+.485,.909,.676,.66,.054,cloth,null,.65);
        block(a,y+.793,.833,.68,.054,.21,cloth);
        for(const k of [.212,.28,.67])block(a,y+k,.943,.674,.031,.011,cream);
      }else flowers(x+width*.29,y,.55,1.08);
    }
    function stall(x,wide,color){
      block(x,1.38,.105,wide,2.45,.19,0x472544);
      for(let j=0;j<4;j++){
        const y=.5+j*.445;
        block(x,y,.23,wide,.079,.35,wood);
        for(let k=0;k<8;k++)block(x-wide*.42+k*wide*.12,y+.198,.27,.15+rand()*.09,.24+rand()*.125,.22,plaster[(k*3+2*j)%8]);
      }
      block(x,.53,.57,wide,.85,.64,wood);
      block(x,.96,.58,wide+.13,.097,.76,0xffab5b);
      for(let i=0;i<28;i++)solid(leaf,x+(rand()-.5)*wide*.94,1.125+rand()*.15,.42+.4*rand(),.13,.124,.12,i%3?gold:berry);
      for(let j=0;j<9;j++){
        const a=x+(j-4)*wide/8;
        block(a,2.46,.63,wide/8,.075,1.37,j%2?cream:color,[.30,0,0]);
        block(a,2.17,1.26,wide/8,.205,.06,j%2?cream:color);
      }
    }
    const glints=[];
    const houses=[
      [-1,-2,-13.48,3.28,6.58,0],[-1,-13.48,-19.1,3.65,6.05,2],[-1,-19.1,-24.9,3.42,6.73,4],
      [-1,-24.9,-29.4,3.32,5.75,5],[-1,-29.4,-35.6,3.68,7.4,7],
      [1,-2,-13.41,3.24,5.91,1],[1,-13.41,-18.62,3.55,6.39,3],[1,-18.62,-23.9,3.67,6.77,0],
      [1,-23.9,-28.7,3.39,5.85,2],[1,-28.7,-35.6,3.44,6.67,6]
    ];
    for(const [side,near,far,x,top,color] of houses){
      const z=(near+far)/2,width=near-far,accent=[0xc63632,0xc13e28,0x008980,0xdd4c22,0x17616c,0x244962,0x772d47,0xbf4730][color];
      const house=group(scene,side*x,0,z);
      house.rotation.y=-side*Math.PI/2;
      const wall=plaster[color],end=color===2&&side===-1;
      for(let d=near-.35;d>far;d-=1.62){
        glints.push(V(side*(x-.22),top,d),V(side*(x-.53),2.95,d-.4));
      }
      block(0,top/2,-2.62,width,top,5.24,wall,null,.77);
      block(0,.29,.012,width,.45,.098,0xa65043);
      for(const y of [2.91,top]){
        block(0,y,-.09,width+.071,.164,.59,cream);
        block(0,y-.12,.02,width,.094,.22,0xec985c);
        shadeUnder(0,y-.16,width-.014,y===top?.61:.42,wall);
        if(y===top)block(0,y+.024,-2.61,width,.14,5.25,cream);
      }
      const cols=Math.floor(width/.4);
      for(let i=0;i<cols;i++)block((i-(cols-1)/2)*width/cols,top+.36,-.081,.218,.56,.14,color===1?wall:cream);
      block(0,top+.635,-.083,width+.07,.105,.261,cream);
      for(const a of [-1,1]){
        block(a*(width/2-.046),top/2,.016,.099,top,.09,wall);
        block(a*(width/2-.09),top+.31,-2.61,.15,.61,5,wall);
      }
      const gutter=width/2-.18;
      solid(cyl,gutter,top/2,.1,.047,top,.047,0x675269);
      for(let j=0;j<5;j++)block(gutter,.36+j*1.35,.1,.14,.065,.14,cream);
      for(let j=0;j<33;j++){
        const a=(rand()-.5)*width,k=.66+rand()*(top-.99);
        block(a,k,.007,rand()*.21+.032,.031+.061*rand(),.017,j%5?wall:0xe7986b,null,.47);
      }
      const shift=side>0?-1:1;
      if(color===1||color===0&&side===-1){
        const d=shift*(width*.5-1.67);
        shutters(d,1.56,.04,1.08,1.27,accent,false);
        shutters(d,4.36,.04,1.13,1.53,accent,false);
        balcony(d,3.14,2.49,wall,side>0?0x286587:0);
        shutters(d-3*shift,4.36,.04,1.37,1.66,accent,false);
        flowers(d+side*.21,.866,.24,side>0 ? .87:1.04);
        if(side>0)flowers(d-1.16,.104,.36,1.51);
        const a=d-2.72*shift;
        block(a,1.39,.056,1.79,2.42,.09,cream);
        block(a,1.38,.134,1.6,2.21,.066,accent);
        for(let i=0;i<11;i++)block(a,1.1+i*.11,.177,1.43,.063,.042,wood);
        block(a,.66,.43,1.85,.56,.58,0xcc5732);
        block(a,1,.43,2,.116,.64,cream);
        if(side<0){
          block(a,1.15,.42,1.44,.2,.39,0x844039);
          for(let j=0;j<7;j++){
            const x=a-.56+j*.19;
            solid(leaf,x,1.39,.42,.15,.25,.13,j%2?0x64b144:0x148873,[0,0,.4*sin(j*2.7)]);
            if(j%3)solid(leaf,x,1.59,.48,.082,.08,.08,gold);
          }
        }else flowers(a,1.026,.43,1.12);
      }else if(end){
        shutters(-.89,4.52,.045,1.51,1.66,0xe0433b,true);
        shutters(1.54,4.38,.035,.87,1.71,accent,false);
        balcony(1.58,3.03,1.92,wall);
        // The spindle sits in a brass shoe on the extended window sill.
        block(-.85,3.53,.39,.39,.115,.81,wood);
        block(-.85,3.606,.635,.21,.128,.203,gold);
        block(-.85,3.31,.097,.18,.43,.115,navy);
        rod([-.85,3.17,.085],[-.85,3.49,.681],.04,navy);
        shadeUnder(-.89,3.532,1.81,.37,wall);
        shutters(-1.35,1.69,.035,1.05,1.15,accent,false);
        flowers(-1.35,1.12,.25);
        block(-1.28,.53,.54,2.65,.13,.56,wood);
        for(const a of [-2.4,-.23])block(a,.3,.54,.106,.53,.49,navy);
        for(const a of [-1.18,-.9])block(a,.604,.54,.17,.025,.5,berry);
      }else{
        shutters(-width*.22,4.37,.024,.91,1.47,accent,false);
        shutters(width*.19,4.37,.024,.97,1.46,accent,false);
        balcony((color%2?1:-1)*width*.22,3.03,1.95,wall,color===4?0xf58438:color===2?berry:0);
        if(color===0||color===5||color===6){
          // A rolled bamboo blind and a pair of nested delivery crates.
          const a=-width*.232;
          block(a,1.38,.134,1.98,2.31,.19,navy);
          for(let j=0;j<15;j++)block(a,2.34-j*.144,.256,1.78,.139,.084,j%4?0xcf8245:0xb36436,[.16,0,0],.72);
          for(const d of [-1,1])block(a+d*.613,1.384,.313,.034,2.106,.02,wood);
          block(a,2.572,.417,2.27,.127,.91,accent,[.23,0,0]);
          for(let j=0;j<2;j++){
            const b=a+(j ? .32:-.43);
            block(b,.267,.518,.71,.421,.51,j?wood:0x466180);
            for(let k=0;k<3;k++)block(b,.153+k*.156,.787,.718,.119,.046,j?0xeb9c51:0x43888a);
            for(const d of [-1,1])block(b+.309*d,.304,.821,.075,.49,.038,0xffcb81);
          }
        }else{
          stall(-1.06,Math.min(2.56,width*.43),color===3?berry:color===4?mint:0xe88e24);
        }
      }
      if(width<8){
        const a=width*.235;
        block(a,1.36,.043,1.48,2.58,.075,cream);
        block(a,1.36,.105,1.31,2.42,.092,navy);
        for(let i=0;i<2;i++){
          const x=a+(i?-.299:.299);
          block(x,1.32,.16,.57,2.1,.084,accent);
          for(let j=0;j<2;j++)block(x,.748+j*.93,.213,.43,.81,.039,0x7d3943);
          ball(x+(i ? .20:-.20),1.37,.24,.055,.055,.055,gold);
        }
        block(a,.125,.32,1.72,.23,.69,cream);
        block(a,.06,.65,1.89,.12,.34,0xc97f58);
      }
      if(color===0||color===4||color===2){
        const a=width*.25;
        block(a,top+.44,-1.62,1.82,.81,1.85,wall);
        solid(cyl,a,top+1.46,-1.62,.73,1.38,.73,navy);
        for(let j=0;j<4;j++)solid(cyl,a,top+.88+.38*j,-1.62,.76,.063,.76,0x444663);
        solid(cyl,a,top+2.16,-1.62,.46,.12,.46,navy);
      }
      if(color===3||color===5){
        for(let i=0;i<4;i++)flowers(-width*.28+i*.71,top+.11,-.45,.9);
        block(-1.2,top+.72,-3.39,2.01,1.39,2.85,wall);
        block(-1.2,top+1.42,-3.39,2.16,.14,3,cream);
      }
      finish(house,paint,true);
      if(end)for(const side of [-1,1]){
        // The spindle kicks both leaves out of their recess. The nearer
        // one catches the gust first. Each rotates at its own brass hinge.
        const hinge=group(house,-.89+side*.8,4.52,.119);
        shutter(.205*side,0,0,1.66,0xe0433b);
        for(const d of [-1,1]){
          block(.194*side,.661*d,.048,.367,.057,.032,0x9b2b36);
          solid(cyl,0,.661*d,.04,.034,.166,.034,gold);
          ball(.309*side,.661*d,.064,.03,.03,.025,gold);
        }
        finish(hinge);
        panels.push({hinge,side});
      }
    }
    // Clotheslines run at different heights and depths. Each cloth pivots
    // around its own pegs, independent of the camera and of the other lines.
    const cloths=[],flags=[0x07c58d,0x2081ef,0xff4639,0xffcb25,0xf34f94,0x178cc1];
    const wires=[[-9.17,6.57,1.54,.18],[-8.75,6.59,-1.34,.235],[-21.45,6.44,-.86,.52],[-26.5,6.28,1.31,.76]];
    for(const [z,y,slope,sag] of wires){
      let prev;
      for(let j=0;j<=16;j++){
        const f=j/16,t=[mix(-3.7,3.7,f),y-sag*sin(Math.PI*f),z+slope*(.5-f)];
        if(prev)rod(prev,t,.012,navy);
        prev=t;
      }
    }
    finish();
    for(const [z,y,count,sag,shift] of [[-11.94,5.87,6,.35,0],[-18.97,5.62,9,.48,2],[-25.51,5.82,10,.53,5],[-31.75,5.41,12,.69,3]]){
      const onLine=t=>[mix(-3.52,3.52,t),y-sag*sin(Math.PI*t),z+.53*(t-.5)];
      for(let j=0;j<20;j++)rod(onLine(j/20),onLine((j+1)/20),.013,navy);
      finish();
      for(let j=0;j<count;j++){
        const [px,py,pz]=onLine(.061+.878*(j+.5)/count);
        const b=5.56/count,d=count===6&&j===3 ? .56:b*(.91+.32*rand()),color=flags[(j+shift)%flags.length];
        block(0,-d/2,0,b,d,.023,color,null,.79);
        block(0,-d*.924,.013,b,.034,.013,cream);
        block(-.34*b,0,.022,.035,.104,.04,wood);
        block(.34*b,0,.022,.035,.104,.04,wood);
        if((j+shift)%3===0){
          block(0,-d*.46,.017,b*.29,b*.29,.015,cream,[0,0,.785]);
          block(0,-d*.46,.033,b*.18,b*.18,.015,color,[0,0,.785]);
        }else if(j%2)block(0,-d*.835,.018,b,.024,.016,cream);
        const cloth=finish(scene,paint);
        cloth.position.set(px,py,pz);
        cloth.rotation.z=-.1*cos(Math.PI*j/count);
        cloth.castShadow=true;
        cloths.push(cloth);
        const corner=V();
        glints.push(corner);
        cloth.userData={corner,hem:V(-b*.5,-d,0)};
      }
    }

    // Folded paper vanes on a spindle. The two targets remain in the
    // architecture between balls, even when the other one is being aimed at.
    function triangle(a,b,c,color){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c],3));
      g.computeVertexNormals();
      solid(g,0,0,0,1,1,1,color);
    }
    const vanes=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    const mills=[],roofJoints=[];
    for(const i of [0,1]){
      const root=group(scene,...goals[i].at);
      root.rotation.y=i?-.43:1.04;
      const rad=i ? .827:.716;
      const length=i?1.47:.969;
      block(0,-length+.083,-.083,.11,.162,.109,gold);
      let hub=root;
      if(i){
        // Anchor the lower stem to the parapet. Short linked lengths of
        // cane above the brass clamp flex along the incoming ball's path.
        const flex=.834,step=flex/4;
        block(0,-(length+flex)*.5,-.078,.069,length-flex,.07,wood);
        block(0,-.842,-.137,.171,.096,.264,wood);
        block(0,-.908,-.102,.182,.056,.117,gold);
        finish(root);
        let link=group(root,0,-flex,-.078);
        for(let j=0;j<4;j++){
          roofJoints.push(link);
          block(0,step*.5,0,.072,step+.009,.071,wood);
          solid(cyl,0,.005,0,.059,.055,.059,j%2?berry:gold);
          finish(link);
          link=group(link,0,step,0);
        }
        hub=group(link,0,0,.078);
      }else block(0,-length*.5,-.078,.069,length,.07,wood);
      ball(0,0,0,.144,.144,.116,0x732243);
      finish(hub);
      for(let j=0;j<8;j++){
        const point=(a,r,z)=>[rad*r*cos((j+a)*Math.PI/4),rad*r*sin((j+a)*Math.PI/4),z];
        const shade=[berry,gold,mint,0x3e84eb][j%4];
        triangle([0,0,0],point(-.51,1,-.068),point(.17,.95,.092),shade);
        triangle([0,0,0],point(.17,.95,.092),point(.46,.51,.015),j%2?0xffd789:cream);
        triangle(point(-.34,.83,-.021),point(-.19,.66,.041),point(.018,.85,.076),cream);
      }
      ball(0,0,.11,.142,.142,.091,gold);
      ball(0,0,.19,.075,.075,.053,berry);
      mills.push(finish(hub,vanes));
    }

    const shadeSize=64,shadowPixels=new Uint8Array(shadeSize*shadeSize*4);
    for(let i=0;i<shadeSize*shadeSize;i++){
      const l=Math.hypot((i%shadeSize)-32,Math.floor(i/shadeSize)-32)/32;
      shadowPixels[i*4]=shadowPixels[i*4+1]=shadowPixels[i*4+2]=255;
      shadowPixels[i*4+3]=255*(1-ease((l-.23)/.77));
    }
    const smudge=new T.DataTexture(shadowPixels,shadeSize,shadeSize);
    smudge.needsUpdate=true;
    const quad=new T.PlaneGeometry(1,1);
    function shadow(x,z,width,depth,opacity){
      const mesh=new T.Mesh(quad,new T.MeshBasicMaterial({map:smudge,color:0x201128,transparent:true,opacity,depthWrite:false}));
      mesh.rotation.x=-Math.PI/2;mesh.scale.set(width,depth,1);
      mesh.position.set(x,.012,z);scene.add(mesh);
      return mesh;
    }
    const skin=0xb65a35,hair=0x291e34;
    const crowd=[];
    for(const [x,z,shirt,turn,k] of [[.38,-21.99,berry,0,1],[-2.25,-15.04,gold,.48,.94],[2.28,-17.29,0x22b574,-.53,.96],[-2.37,-23.7,0xf4768c,.84,1],[1.97,-26.2,0x5246be,-.55,.87]]){
      const spectator=group(scene,x,0,z);
      spectator.rotation.y=turn;spectator.scale.setScalar(k);
      const arms=[],isPitcher=!crowd.length;
      for(const d of [-1,1]){
        rod([d*.11,.69,0],[d*.167,.082,.047],.061,skin);
        rod([d*.11,.695,0],[d*.134,.4,.018],.091,navy);
        ball(d*.165,.077,.089,.092,.067,.153,cream);
      }
      shape([[.601,.185,.126],[.64,.204,.155],[1.088,.231,.137],[1.156,.136,.109],[1.171,.051,.056]],shirt);
      block(0,.944,.143,.32,.052,.025,cream);
      finish(spectator);
      ball(0,.157,0,.191,.209,.179,skin);
      ball(0,.275,-.031,.207,.142,.181,hair);
      if(isPitcher||turn<0){
        ball(0,.317,0,.217,.141,.184,cream);
        ball(0,.299,.14,.23,.033,.183,shirt);
      }
      for(const d of [-1,1])ball(.076*d,.176,.168,.022,.034,.014,hair);
      const face=finish(spectator);
      face.position.y=1.16;
      for(const d of [-1,1]){
        rod([0,0,0],[0,-.456,.056],.054,skin);
        rod([0,.045,0],[0,-.174,.02],.085,shirt);
        ball(0,-.481,.072,.077,.082,.071,skin);
        const arm=finish(spectator);
        arm.position.set(d*.215,1.096,0);arm.rotation.z=d*.18;
        arms.push(arm);
      }
      shadow(x,z,1.21,.78,.39);
      crowd.push({spectator,arms,face,turn});
    }
    // A flexed two-bone chain leaves the feet planted and both gloves on
    // the same moving handle throughout the cross-batted follow-through.
    function limb(){
      const part=finish();
      return (from,to)=>{
        const delta=to.clone().sub(from);
        part.position.copy(from);
        part.scale.y=delta.length();
        part.quaternion.setFromUnitVectors(up,delta.normalize());
      };
    }
    function joint(a,b,pole,bend){
      const axis=b.clone().sub(a).normalize();
      pole.addScaledVector(axis,-axis.dot(pole)).normalize();
      return a.clone().lerp(b,.5).addScaledVector(pole,bend);
    }
    const top=0x21bfab,welt=0x095977,sole=0x27365b;
    const torso=group(scene,0,0,0),head=group(scene,0,0,0);
    torso.scale.set(.93,.968,.95);
    head.scale.setScalar(.85);
    shape([[-.055,.16,.13],[0,.201,.143],[.054,.211,.151],[.117,.19,.144],[.339,.218,.153],[.41,.224,.128],[.465,.135,.117],[.476,.087,.09]],top,20);
    shape([[.01,.207,.149],[.034,.213,.155],[.044,.213,.155]],welt,20);
    shape([[.347,.223,.157],[.364,.228,.156],[.389,.228,.151]],cream,20);
    shape([[.439,.15,.125],[.474,.102,.107],[.48,.073,.082]],welt);
    solid(cyl,0,.483,0,.09,.157,.087,skin);
    // Flocked shirt number 07 with an offset dark underprint.
    for(const [offset,color] of [[-.012,welt],[0,cream]]){
      for(const [x,y,a,b] of [[-.066,.268,.096,.037],[-.066,.136,.096,.037],[-.101,.206,.029,.145],[-.03,.206,.029,.145],[.062,.269,.106,.037]]){
        block(x,y+offset,.16+offset*.53,a,b,.012,color);
      }
      block(.067,.204+offset,.16+offset*.53,.037,.179,.012,color,[0,0,-.405]);
    }
    finish(torso);
    ball(0,0,0,.212,.222,.212,0xc86a41);
    ball(0,.053,.041,.225,.21,.206,hair);
    for(const d of [-1,1]){
      ball(d*.211,-.014,-.013,.051,.074,.044,0xda7949);
      ball(d*.225,-.021,-.021,.038,.043,.039,0xb15236);
      ball(d*.228,-.068,0,.018,.02,.018,gold);
      ball(d*.11,-.014,-.181,.021,.036,.015,hair);
      block(d*.102,.036,-.185,.08,.021,.021,hair,[0,0,d*.19]);
    }
    for(let j=0;j<12;j++){
      const r=j*tau/12;
      ball(.158*cos(r),.174+.037*cos(4*r),.045+.154*sin(r),.085,.102,.079,j%2?hair:0x372339);
    }
    ball(.012,.211,.01,.149,.106,.158,0x352438);
    shape([[.042,.23,.242,0,.018],[.062,.252,.252,0,.018],[.129,.249,.246,0,.018],[.143,.223,.23,0,.018]],0xff303e,24);
    shape([[.065,.254,.254,0,.018],[.085,.253,.254,0,.018]],0xff9150,24);
    ball(-.182,.087,.194,.083,.086,.055,berry);
    ball(-.174,.083,.229,.05,.058,.032,0xff4632);
    finish(head);
    const sash=group(head,-.181,.085,.2);
    triangle([.018,.032,0],[-.259,-.034,.023],[-.132,-.105,.056],0xf12741);
    triangle([.022,0,.02],[-.133,-.194,.054],[-.047,-.176,.062],0xff452e);
    finish(sash,vanes);
    const limbs=[];
    shadow(-.86,-5.17,1.49,.97,.4);
    for(const d of [-1,1]){
      shape([[0,.116,.11],[.55,.114,.114],[1,.105,.099]],sole);
      shape([[.81,.109,.106],[.88,.113,.108]],mint);
      const thigh=limb();
      shape([[0,.087,.084],[.34,.083,.083],[.64,.064,.061],[1,.058,.063]],skin);
      shape([[.46,.081,.082],[.85,.069,.069],[.95,.072,.068]],cream);
      shape([[.52,.083,.085],[.60,.081,.081]],berry);
      const shin=limb();
      ball(0,-.029,-.047,.096,.069,.176,0xfff3d9);
      ball(0,-.07,-.054,.101,.034,.184,0xdd4d41);
      ball(0,.007,-.021,.084,.068,.084,welt);
      for(let k=0;k<3;k++)block(0,.024,-.075-k*.033,.09,.02,.009,cream,[.21,0,0]);
      const shoe=finish();
      const soleShade=shadow(0,0,.41,.58,.47);
      shape([[0,.091,.091],[.13,.098,.096],[.52,.096,.092],[.56,.087,.088]],top);
      shape([[.43,.101,.096],[.49,.10,.095]],cream);
      shape([[.51,.1,.095],[.6,.096,.091]],welt);
      shape([[.56,.067,.071],[1,.058,.059]],skin);
      const upper=limb();
      shape([[0,.064,.067],[.54,.064,.064],[1,.045,.051]],0xd57644);
      shape([[.66,.067,.07],[.82,.065,.067]],welt);
      shape([[.8,.069,.069],[1.021,.058,.065]],cream);
      const lower=limb();
      ball(0,0,0,.065,.064,.078,cream);
      for(let j=-1;j<2;j++)ball(0,j*.029,.035,.061,.017,.041,0xfff9e4);
      const glove=finish();
      limbs.push({d,thigh,shin,shoe,soleShade,upper,lower,glove});
    }
    // Grip, binding, raised spine, two-colour crest and bevelled willow blade.
    solid(cyl,0,.028,0,.028,.37,.028,berry);
    for(let i=0;i<8;i++)solid(cyl,0,-.133+i*.042,0,.03,.012,.03,i%3?navy:cream);
    solid(cyl,0,-.166,0,.039,.037,.039,navy);
    shape([[.16,.031,.028],[.246,.086,.044],[.748,.093,.052],[.819,.09,.04],[.846,.078,.031],[.85,.001,.001]],0xffc96e,12);
    shape([[.251,.09,.046],[.39,.09,.049]],0xe13243,12);
    shape([[.396,.09,.05],[.428,.09,.049]],welt,12);
    shape([[.732,.094,.053],[.76,.094,.053]],berry,12);
    for(const d of [-1,1]){
      block(0,.318,d*.046,.057,.058,.013,cream,[0,0,.785]);
      block(0,.574,d*.05,.013,.21,.008,0xe68c42);
    }
    const blade=finish();
    function pose(t){
      const ready=s.mode==='ready',swing=s.swing===null?-1:s.time-s.swing;
      // Do not wind up twice if a swing was attempted before the bounce.
      const prep=ease(((s.swing??s.time)-arrival()+.51)/.38);
      const frozen=hit()?clamp(swing-travel,0,.082):0;
      const elapsed=swing-frozen;
      const drive=ease(elapsed/travel),follow=ease((elapsed-travel)/.212),rest=ease((elapsed-.41)/.44);
      const weight=1-rest,twist=(drive*.46+follow*.73)*weight;
      const bend=prep*(1-follow)*weight,bob=(ready ? .014:.006)*sin(t*3.4);
      const glance=hit()?0:ease((age()-.105)/.39);
      const step=s.judgement==='擦边' ? .138*drive*(1-follow):0;
      torso.position.set(-.86+.044*bend+.068*twist,.696-.032*bend+.038*twist+bob,-5.17-.067*twist);
      torso.position.z-=step;
      torso.rotation.set(-.105-.126*bend+.19*follow*weight,-.47-.43*bend+twist-.81*glance,-.055-.067*bend+.171*twist);
      head.position.copy(V(.006,.603,.003).applyQuaternion(torso.quaternion)).add(torso.position);
      head.rotation.set(-.045-.139*bend+.19*twist-.33*glance,-.245+.21*twist-1.6*glance,.037+.071*twist);
      sash.rotation.set(-.11-.18*sin(5*t)-.61*twist,.18*sin(4*t),.04+.103*cos(7*t)+.21*twist);
      const grip=V(-.487,1.025+bob,-5.253).lerp(V(-.431,1.113,-5.256),prep*weight);
      const axis=V(.65,.39,.69).lerp(V(.18,.96,.29),prep*weight).normalize();
      const p=V(...incoming(hit()?s.swing+travel-arrival():travel));
      const contactDir=V(.62,-.639,-.452).normalize();
      const at=p.addScaledVector(contactDir,-.637);
      grip.lerp(at,drive*weight).lerp(V(-.877,1.256,-5.635),follow*weight);
      axis.lerp(contactDir,drive*weight).lerp(V(-.794,.609,-.107),follow*weight);
      axis.x+=.66*sin(drive*Math.PI)*weight;
      axis.z-=1.4*sin(follow*Math.PI)*weight;
      axis.lerp(V(.81,-.38,.22),glance);
      grip.y-=.151*glance;
      axis.normalize();
      blade.position.copy(grip);
      blade.quaternion.setFromUnitVectors(up,axis);
      blade.rotateY(-.41+drive*.46);
      for(const {d,thigh,shin,shoe,soleShade,upper,lower,glove} of limbs){
        const hip=torso.position.clone().add(V(d*.097,0,d*.081));
        const foot=d===1?V(-.711,.115+.042*twist,-4.972):V(-1.068,.115,-5.475-.082*twist-step);
        const knee=joint(hip,foot,V(.66,-.2,-.55),.092+.048*bend);
        thigh(hip,knee);shin(knee,foot);
        shoe.position.copy(foot);shoe.rotation.set(-.272*twist,d===1?-1.03+.29*twist:-.32,0);
        soleShade.position.x=foot.x+.052;soleShade.position.z=foot.z;
        const shoulder=V(d*.181,.375,.008).applyQuaternion(torso.quaternion).add(torso.position);
        const palm=grip.clone().addScaledVector(axis,d*.052);
        const elbow=joint(shoulder,palm,d===1?V(.73,.09,.66):V(-.46,.27,-.88),d===1 ? .167:.12);
        upper(shoulder,elbow);lower(elbow,palm);
        glove.position.copy(palm);glove.quaternion.copy(blade.quaternion);
      }
    }

    const poles=[],bails=[];
    block(-.26,.051,-4.52,.598,.102,.136,0xb9293f);
    block(-.26,.098,-4.52,.592,.023,.14,berry);
    finish();
    shadow(-.26,-4.52,1.14,.42,.49);
    for(let i=0;i<3;i++){
      solid(cyl,0,.365,0,.027,.739,.027,0xffc97e);
      solid(cyl,0,.647,0,.029,.106,.029,berry);
      solid(cyl,0,.148,0,.03,.067,.03,navy);
      const pole=finish();
      pole.position.set(-.26+(i-1)*.139,.083,-4.52);
      poles.push(pole);
    }
    for(let i=0;i<2;i++){
      rod([-.084,0,0],[.084,0,0],.017,cream);
      rod([-.052,0,0],[.052,0,0],.025,berry);
      bails.push(finish());
    }
    ball(0,0,0,.09,.09,.09,0xffe834);
    solid(cyl,0,0,0,.091,.022,.091,0xd63121);
    solid(cyl,0,0,0,.092,.008,.092,0xfffa93);
    const cricket=finish(scene,pure);
    const patch=shadow(0,0,.45,.28,.52);
    const project=p=>{
      const v=V(...p).project(camera);
      return [(v.x+1)*w/2,(1-v.y)*h/2,v.z];
    };
    const shutterCamera=camera.clone();
    function aim(camera,elapsed,point,loft){
      // The bat holds at contact before the camera moves. Aim along the
      // physical arc, banking slightly toward the balcony or the rooftop.
      const a=s.round%3,u=clamp((elapsed-.085)/(duration()-.085),0,1);
      const kick=reduced||elapsed<0?0:loft?ease(elapsed/.045)*(1-ease((elapsed-.058)/.204)):
        ease(elapsed/.04)*Math.max(0,1-elapsed/.27);
      const longDrive=loft&&a===2&&!reduced;
      const push=hit()?ease((u-.046)/.954):0;
      camera.position.set(0,2.44,0);
      if(!reduced){
        if(longDrive){
          // Duck beneath the first line at 12 m, crest the second at 19 m,
          // then carry the camera past the arch after the ball scores.
          const run=41*ease((elapsed-.107)/(duration()+.303))+4.7*ease((elapsed-1.42)/.92);
          camera.position.set(-.42*sin(run*.263)*ease(run/7),
            2.44+ease(run/16)+4.85*ease((run-9.5)/13.7)+2.31*ease((run-12)/11)+3.8*ease((run-18.1)/15),-run);
        }else if(hit()){
          const end=award()===1?V(.17,2.1,-.55):a?V(1.32,8.22,-9.76):V(.36,3.8,-11.22);
          camera.position.lerp(end,push);
          if(loft)camera.position.z-=.29*ease((elapsed-duration()+.18)/.83);
        }
        camera.position.z+=kick*(loft?1.14:hit() ? .22:.056);
        camera.position.x+=kick*.053*sin(86*elapsed);
        camera.position.y+=kick*.036*sin(58*elapsed);
      }
      const sight=reduced&&isSix()&&elapsed>=duration()?goal().at:point;
      const aspect=V(...sight).sub(camera.position).normalize();
      const look=V(0,-.047,-1);
      if(hit()){
        look.lerp(aspect,ease((u-.07)/.48)*(reduced ? .35:loft?1:.42));
        if(longDrive){
          look.x-=.063*sin(u*Math.PI*1.77);
          look.y-=.151*ease((u-.09)/.46)+.026*ease((u-.65)/.27);
          // Ease out of tracking at the crest so the falling ball can
          // pull away across the skyline instead of hanging in the frame.
          look.lerp(V(-.216,-.132,-1),ease((elapsed-duration()+.22)/.73));
        }else if(loft&&a===1&&!reduced){
          // Keep the lane in the left of the frame to show the drop
          // beneath the roof and leave room for the spindle to buckle.
          look.x-=.112*push;
          look.y-=.111*push;
        }else if(loft)look.y-=push*(a===0 ? .125:a===1 ? .065:.023);
      }
      const widen=longDrive?9.8*ease(u/.46)-13*ease((u-.69)/.39):push*(a===0?5:4);
      camera.fov=62.5+(loft?14.6:1.6)*kick+(reduced||!loft?0:widen);
      camera.lookAt(look.add(camera.position));
      if(!reduced)camera.rotateZ((a===0?1:-1)*.044*sin(Math.PI*push)+kick*.013*sin(75*elapsed));
      camera.updateProjectionMatrix();camera.updateMatrixWorld();
    }
    // Sample the same shot twice without rendering twice or depending on
    // the previous frame. Rail and cloth streaks follow their own depth.
    function sweep(elapsed){
      const start=Math.max(0,elapsed-.017);
      aim(shutterCamera,start,trajectory(start),true);
      const plane=5.3;
      const p=V(0,0,-plane).applyMatrix4(camera.matrixWorld).applyMatrix4(shutterCamera.matrixWorldInverse);
      const focal=shutterCamera.projectionMatrix.elements[5]*h*.5;
      const dx=-p.x*focal/p.z,dy=p.y*focal/p.z;
      const zoom=-plane*shutterCamera.projectionMatrix.elements[5]/(p.z*camera.projectionMatrix.elements[5])-1;
      const speed=Math.hypot(dx,dy,zoom*233);
      const gain=ease((speed-1)/12)*(1-ease((elapsed-duration()+.19)/.19));
      if(gain<=0)return null;
      const streaks=[];
      for(const pin of glints){
        p.copy(pin).applyMatrix4(camera.matrixWorldInverse);
        if(p.z>-.9||p.z< -11)continue;
        p.applyMatrix4(camera.projectionMatrix);
        if(Math.abs(p.x)>1.05||Math.abs(p.y)>1.03||Math.hypot(p.x,p.y)<.69)continue;
        const x=mid*(1+p.x),y=.5*h*(1-p.y);
        p.copy(pin).project(shutterCamera);
        const a=mid*(1+p.x)-x,b=.5*h*(1-p.y)-y,d=Math.hypot(a,b);
        if(d>11){
          const k=Math.min(1.46,64/d);
          streaks.push([x,y,a*k,b*k]);
        }
      }
      const scale=Math.min(1,33/speed);
      return {dx:dx*scale,dy:dy*scale,zoom:zoom*scale,gain,streaks};
    }
    function frame(){
      const t=reduced?0:s.world,elapsed=age();
      const out=!hit()&&elapsed>=0,fall=out?elapsed:0;
      const point=trajectory(elapsed);
      const loft=hit()&&award()!==1;
      const extra=clamp(elapsed-duration(),0,1.5);
      const a=s.round%3;
      pose(t);
      cloths.forEach((node,j)=>{
        node.rotation.x=.114+.17*sin(t*2.35+j*.85);
        node.rotation.y=-.09+.091*cos(t*2+j*.45);
      });
      const gust=loft&&!a?extra:0,impact=loft&&a===1?extra:0;
      const bend=(reduced ? .31:2.27)*Math.exp(-3.65*impact)*sin(10.7*impact);
      roofJoints.forEach((node,j)=>{
        const arc=(4-j)*bend*.1;
        node.rotation.set(-.91*arc,0,.42*arc);
      });
      panels.forEach(({hinge,side})=>{
        const f=Math.max(0,gust-(side<0 ? .009:.054));
        hinge.rotation.y=-side*(reduced ? .21:1.55)*(1-cos(18*f))*Math.exp(-4.25*f);
      });
      mills[0].rotation.z=-.35*t-spin(gust);
      mills[1].rotation.z=.35*t+(reduced ? .21:1.72)*(1-Math.exp(-5*impact))+.58*bend;
      crowd.forEach(({spectator,arms,face,turn},i)=>{
        const reaction=elapsed-[.13,.052,.189,.251,.33][i];
        const track=loft?ease(reaction/.22)*(1-ease((extra-.14)/.73)):0;
        const dx=point[0]-spectator.position.x,dz=point[2]-spectator.position.z;
        const yaw=clamp(Math.atan2(dx,Math.max(.35,dz))-turn,-1.23,1.23);
        face.rotation.y=track*yaw;
        face.rotation.x=-track*clamp(Math.atan2(point[1]-1.28,Math.hypot(dx,dz)),-.24,1.02);
        const jump=(reaction-.162)/(.31+i*.023);
        spectator.position.y=reduced||!loft||!i?0:.139*Math.max(0,4*jump*(1-jump));
        const toss=i||s.mode==='ready'?0:sin(Math.PI*clamp((s.time-.09)/.65,0,1));
        spectator.rotation.x=.026*sin(3*t+i)+.139*toss;
        if(!i)spectator.rotation.y=-.23*toss;
        const wind=s.mode==='ready'?0:ease(s.time/release);
        arms.forEach((arm,j)=>{
          const cheer=loft?ease((reaction-.042-.071*((i+j)%2))/.265)*(1-ease(extra/.93)):0;
          arm.rotation.z=(j?1:-1)*(.19+.067*sin(2*t+j+i)+cheer*(2.42+.26*sin(7*t+i+2*j)));
          if(!i&&!j){
            arm.rotation.z=-.064;
            arm.scale.y=1.255;
            arm.rotation.x=-2.83-.25*wind+2.6*ease((s.time-release)/.25);
          }
        });
      });
      poles.forEach((pole,i)=>{
        pole.rotation.x=[.18,1.39,.24][i]*ease(fall/.306);
        pole.rotation.z=[.149,-.98,-.27][i]*ease(fall/.316);
      });
      bails.forEach((bail,i)=>{
        const d=i?1:-1,f=Math.min(.60,fall);
        bail.position.set(-.26+d*(.068+f*.863),Math.max(.038,.834+(1.71-i*.48)*f-5.3*f*f),-4.52+f*(.31-i*.89)-.27*f*f);
        bail.rotation.set(0,d*f*9,d*f*15);
      });
      cricket.position.set(...point);cricket.rotation.set(t*9,0,t*4);
      cricket.visible=!loft||extra<=(isSix()?fadeStart:0);
      patch.visible=cricket.visible&&point[1]<2;
      patch.position.set(point[0],.018,point[2]);patch.material.opacity=.61-.18*point[1];
      aim(camera,elapsed,point,loft);
      renderer.render(scene,camera);
      let motion=null;
      if(loft&&!reduced&&s.mode==='drive'){
        for(const cloth of cloths){
          const {corner,hem}=cloth.userData;
          corner.copy(hem).applyMatrix4(cloth.matrixWorld);
        }
        motion=sweep(elapsed);
      }
      const ballRadius=.09*camera.projectionMatrix.elements[5]*h/(-2*cricket.position.clone().applyMatrix4(camera.matrixWorldInverse).z);
      const target=project(a===1?mills[1].getWorldPosition(V()).toArray():goal().at);
      return {point,project,ballRadius,motion,direction:camera.getWorldDirection(V()),target};
    }
    return {frame};
  }
  function sky(c,direction){
    const t=reduced?0:s.world;
    const dx=-direction.x*562,horizon=h*.5+direction.y*533;
    box(c,0,0,w,h,0,ramp(c,horizon-383,407,['#399ae3','#80d1ff','#cceaf6','#fff0ca','#ffbf9b']));
    for(let i=0;i<13;i++){
      const x=((21+i*243+dx+t*1.9)%789+789)%789-180;
      const y=horizon-82-((i*83)%311),scale=.55+.47*Math.abs(sin(i*83));
      c.save();c.translate(x,y);c.scale(scale*(i%2?-1:1),scale*(.86+.25*sin(34*i)));
      c.fillStyle=ramp(c,-53,71,['#fffdeefa','#fff5e3db','#fff1e296','#eadde700']);
      c.beginPath();c.moveTo(-125,1);
      c.bezierCurveTo(-117,-14,-89,-19,-74,-14);
      c.bezierCurveTo(-68,-33,-52,-36,-41,-34);
      c.bezierCurveTo(-16,-65,38,-62,56,-23);
      c.bezierCurveTo(91,-27,91,-8,97,-9);
      c.bezierCurveTo(114,-12,128,-7,132,2);
      c.quadraticCurveTo(161,9,-137,7);c.closePath();c.fill();
      oval(c,3,7,100,3,'#fffff142');oval(c,60,15,28,2,'#fff5cf61');
      c.restore();
    }
    // Two ridgelines beyond the last row of roofs.
    for(let j=0;j<2;j++){
      const line=[0,h];
      for(let x=0;x<=w+7;x+=7){
        const r=x-dx*.64+135*j;
        line.push(x,horizon-91+34*j+23*cos(r*.025)+5*cos(r*.109)+8*sin(r*.059)+3*sin(r*.288));
      }
      path(c,[...line,w,h],null,0,j?'#8f88ad66':'#b09eb360');
    }
    for(let i=0;i<5;i++){
      const x=(((t*12+368+i*24+dx)%654)+654)%654-116;
      const y=horizon-209-18*sin(i+1)-13*sin(t*.4);
      const lift=2.8*sin(5*t+i*.54);
      path(c,[x-5,y-lift,x-2,y-1,x,y+1,x+2,y-1,x+5,y-lift],'#455375bc',1.25);
    }
  }
  const ink='#192445',shell='#fffae4',yellow='#ffdc45',green='#68ffae',coral='#ff7762';
  function arc(c,x,y,r,start,end,color,line){
    c.beginPath();c.arc(x,y,r,start,end);c.lineWidth=line;c.strokeStyle=color;c.stroke();
  }
  function glow(c,x,y,r,center,edge){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,center);g.addColorStop(1,edge);oval(c,x,y,r,r,g);
  }
  function burst(c,x,y,time,good){
    const u=time/.335;
    if(u<0||u>=1||reduced)return;
    const r=37+57*Math.sqrt(u);
    c.save();c.translate(x,y);
    c.globalAlpha=1-u;
    glow(c,0,0,r,good?'#fffbd9':'#ffc88b',good?'#ffcd3100':'#fd522300');
    for(let i=0;i<15;i++){
      const a=i*2.399,b=4*(1-u),tail=(8+u*r),tip=tail+(17+29*cos(i*61)**2)*(1-u);
      c.save();c.rotate(a);
      path(c,[tail,-b,tip,0,tail,b],null,0,i%3?shell:good?yellow:coral);
      c.restore();
    }
    const p=[];
    for(let i=0;i<22;i++){
      const a=i*tau/22+u*.36,b=(i%2?14:28+23*sin(17*i)**2)*(1-u)**1.5;
      p.push(b*cos(a),b*sin(a));
    }
    path(c,p,null,0,shell);c.restore();
  }
  function drawPitch(c,{project,point,ballRadius,target}){
    const active=s.mode==='pitch',ready=s.mode==='ready',d=relative(),t=age();
    const [cx,cy]=project(incoming(travel));
    const [bx,by]=project(point);
    const v=reduced?0:s.world;
    if((active||ready||s.mode==='drive')&&s.round%3!==2&&award()!==1){
      const [x,y]=target;
      const r=Math.abs(x-project([goal().at[0]+1,goal().at[1],goal().at[2]])[0]);
      const rr=Math.max(26,r*(s.round%3 ? .95:.82));
      c.save();
      c.globalAlpha=clamp(1.05-.56*t,0,1)*.86;
      for(let j=0;j<4;j++){
        const a=v*1.25+j*tau/4;
        arc(c,x,y,rr,a,a+.95,'#a55620b3',3.9);
        arc(c,x,y,rr,a,a+.95,'#fff37c',2.45);
      }
      c.restore();
    }
    if(active&&s.time>release&&d<-.054){
      const u=ease((s.time-release)/.1);
      const pulse=clamp((d+.38)/.195,0,1);
      if(pulse>0&&pulse<1){
        const [x,y]=project([.42,.015,-9.445]);
        c.save();c.globalAlpha=1-pulse;
        oval(c,x,y,9+25*pulse,2+6*pulse,null,shell,2);
        for(let i=0;i<8;i++){
          const a=tau*i/8,r=14+15*pulse;
          oval(c,x+r*cos(a),y+8*sin(a)-sin(pulse*Math.PI)*(5+i),2,1.3,'#ffe79d');
        }
        c.restore();
      }
      c.save();c.globalAlpha=u*.76;
      for(let j=1;j<=6;j++){
        const [px,py]=project(incoming(d-.014*j)),[x,y]=project(incoming(d-.014*(j-1)));
        path(c,[x,y,px,py],j<4?'#ffe761a8':'#ffb62e59',8-j);
      }
      c.restore();
    }
    if(ready||active&&offsetMs()<=sweet){
      const missed=s.judgement==='太早',locked=offsetMs()>=-sweet&&!missed;
      const left=Math.max(0,-d-sweet/1000);
      const r=ready?84:24+171*(left<=.45?left:.45+.3*(1-Math.exp((.45-left)/.3)));
      c.save();
      c.globalAlpha=ready ? .79:1;
      c.shadowColor='#18284a99';c.shadowBlur=6;
      oval(c,cx,cy,23.5,23.5,locked?'#72ffd34c':'#28305d12','#fffeee',3.05);
      const color=missed?coral:locked?green:'#ffe74a';
      c.globalAlpha*=ready ? .73:ease((s.time-.12)/.345);
      c.shadowBlur=11;c.shadowColor=color;
      if(ready){
        for(let j=0;j<4;j++)arc(c,cx,cy,r,.26+j*tau/4,.95+j*tau/4,'#ffe069',2.9);
      }else{
        oval(c,cx,cy,r,r,null,color,locked?7:4.2);
        oval(c,cx,cy,r,r,null,locked?'#edfff8':missed?'#ffdab9':'#fff9b4',1.64);
        for(let i=0;i<4;i++){
          const angle=v*.93+i*tau/4,dx=cos(angle),dy=sin(angle);
          path(c,[cx+(r+3)*dx,cy+(r+3)*dy,cx+(r+9)*dx,cy+(r+9)*dy],color,2.4);
        }
      }
      c.restore();
    }
    const beyond=t-duration(),carry=isSix()&&s.mode==='result'&&beyond<1;
    const visibility=carry?1-ease((beyond-fadeStart)/(1-fadeStart)):1;
    if(!reduced&&award()>1&&t>.085&&(s.mode==='drive'||carry||beyond<.025)){
      const glowTime=clamp((t-.085)*13,0,1),flight=isSix()?visibility:clamp((.025-beyond)*21,0,1);
      const step=.007+.006*ease((beyond-.19)/.29);
      const tail=clamp(ballRadius/8,.29,1);
      c.save();c.globalAlpha=glowTime*flight;
      for(let i=15;i>0;i--){
        const a=Math.max(0,t-i*step),b=Math.max(0,t-(i-1)*step);
        const [x,y]=project(trajectory(a)),[ex,ey]=project(trajectory(b)),k=tail*(1-i/16);
        path(c,[x,y,ex,ey],'#ff8b164f',17*k);
        path(c,[x,y,ex,ey],'#ffdb3d',9.4*k);
        path(c,[x,y,ex,ey],'#fffab5',3.4*k);
      }
      glow(c,bx,by,22*tail,'#feffac','#ffb43300');
      c.restore();
    }
    if(active||s.mode==='drive'||carry){
      const radius=clamp(ballRadius,active?3:carry&&!reduced?1.52:2.38,11);
      c.save();c.globalAlpha=visibility;
      glow(c,bx,by,radius*2.45,active&&offsetMs()<-sweet?'#ffe95838':'#ffe9588c','#ffc21b00');
      if(!active&&award()>1&&t>.085){
        const r=radius;
        oval(c,bx,by,r,r,'#ffd12d','#5f2a28',clamp(.19*r,.73,1.65));
        oval(c,bx-.15*r,by-.21*r,r*.63,r*.62,'#fff888');
        oval(c,bx-.31*r,by-.38*r,r*.31,r*.26,'#fffef1');
      }else if(active&&s.time>=release){
        oval(c,bx,by,radius+.18,radius+.18,null,'#70310bcf',1.22);
        oval(c,bx-radius*.32,by-radius*.37,radius*.32,radius*.22,'#fffaaaed');
      }
      c.restore();
    }
    if(award()===1&&t>=0&&!reduced){
      for(const bounce of [0,.24,.46,.68]){
        const f=(t-bounce)/.232;
        if(f<0||f>1)continue;
        const [x,y]=project(trajectory(bounce));
        c.save();c.globalAlpha=.89*(1-f);
        for(let i=0;i<8;i++){
          const a=tau*i/8,r=6+f*23;
          path(c,[x+r*cos(a),y+9*sin(a)-sin(Math.PI*f)*13,x+(r+7)*cos(a),y+11*sin(a)-sin(Math.PI*f)*14],'#ffe18b',2.2);
        }
        c.restore();
      }
    }
    if(t>=0&&t<.35){
      if(!reduced&&award()>1&&t<.142){
        c.save();c.globalAlpha=.33*(1-ease(t/.142));
        box(c,0,0,w,h,0,'#fff0c1');c.restore();
      }
      const [x,y]=project(trajectory(0));
      if(award()!==1)burst(c,x,y,t,hit());
    }
    if(award()>1&&s.mode==='result'){
      const f=beyond,a=s.round%3;
      const [x,y]=target;
      if(a!==2)burst(c,x,y,f*2.1,true);
      if(f<.845&&!reduced){
        const [cx,cy]=project(goal().at);
        c.save();
        if(a===0&&f<.53){
          const turn=spin(f);
          c.globalAlpha=ease(f/.064)*(1-ease((f-.16)/.37));
          for(let j=0;j<4;j++){
            const start=turn+j*tau/4;
            arc(c,x,y,j%2?81:76,start,start+.87,shell,2.5);
            arc(c,x,y,j%2?86:81,start+.28,start+.74,yellow,1.44);
          }
        }else if(a===1&&f<.36){
          c.globalAlpha=ease(f/.03)*(1-ease((f-.093)/.267));
          for(let j=0;j<3;j++){
            c.beginPath();c.moveTo(cx+76+j*8,cy-53+j*14);
            c.quadraticCurveTo(cx+48+j*8,cy-23+j*14,x+55+j*6,y-23+j*14);
            c.strokeStyle=j===1?shell:yellow;c.lineWidth=j===1?2.7:1.75;c.stroke();
          }
        }
        if(a===0){
          c.globalAlpha=1-ease((f-.29)/.54);
          const radius=64*ease(f/.079);
          for(let i=1;i<=18;i++){
            const angle=i*2.401,dist=(86+122*Math.abs(sin(i*47)))*(1-Math.exp(-4.3*f));
            c.save();
            c.translate(x+dist*cos(angle)+radius*sin(angle),y+dist*sin(angle)-radius*cos(angle)+249*f*f-39*f);
            c.rotate(angle+f*(6+4*sin(i)));
            box(c,-3.22,-1.7,6.45,3.8+2*sin(31*f+i),.42,[shell,green,yellow,'#ff4965','#53c8ff'][i%5]);
            c.restore();
          }
        }
        if(f>.05){
          const k=ease((f-.05)/.69);
          c.globalAlpha=ease((f-.05)/.089)*(1-ease((f-.56)/.24));
          type(c,'+'+award(),a===2?277:cx+(a?73:-76),a===2?390-54*k:cy-65-29*k,27,yellow,ink,4.2);
        }
        c.restore();
      }
    }
  }
  function type(c,text,x,y,size,color,stroke=ink,width=4){
    c.font='900 '+size+'px '+uiFont;c.textAlign='center';c.textBaseline='middle';
    c.lineWidth=width;c.strokeStyle=stroke;
    c.strokeText(text,x,y+1.6);c.strokeText(text,x,y);
    c.fillStyle=color;c.fillText(text,x,y);
  }
  function button(c,x,y,width,text,hot,icon){
    c.save();c.translate(x,y);
    box(c,0,3,width,47,15,ink);
    box(c,0,0,width,46,15,hot?ramp(c,0,46,['#ffec6e','#ffbc24']):'#fff7d9',ink,2.5);
    path(c,[11,5,width-11,5],'#ffffff88',1.5);
    const a=width*.5-text.length*8.9-12;
    if(icon==='bat'){
      c.save();c.translate(a,23);c.rotate(.69);
      path(c,[0,3,0,13],ink,3);box(c,-4,-12,8,18,2,ink);
      path(c,[-3,1,3,1],yellow,1.65);c.restore();
    }else if(icon==='again'){
      arc(c,a,23.5,7.2,-1.07,3.45,ink,2.1);
      path(c,[a-10,23,a-6.2,17.4,a-2.7,23.7],null,0,ink);
    }else path(c,[a-3,16,a+5,23,a-3,30],ink,3.2);
    label(c,text,width*.5+11,23.8,17.6,ink,830,'center');
    c.restore();
  }
  function hud(c){
    const ready=s.mode==='ready',playing=s.mode==='pitch',result=s.mode==='result';
    const u=age()-duration(),d=offsetMs(),now=Math.abs(d)<=sweet;
    // The six chips are the scorecard itself. Retrying withdraws only
    // this ball, including a wicket, while earlier deliveries stay put.
    c.save();c.translate(13,13);
    box(c,0,2,151,66,14,'#14223fa6');
    box(c,0,0,151,65,14,'#182344ed','#fff6da',1.55);
    label(c,score(),12,21,30,shell,900);
    const q=14+c.measureText(String(score())).width;
    label(c,'分',q,24,13.4,shell,760);
    path(c,[76,11,76,31],'#ffffff67',1.3);
    label(c,'失门',85,21,13,'#ecddcc',620);
    label(c,wickets(),131,21.5,22,coral,900,'center');
    for(let j=0;j<6;j++){
      const x=18.1+j*23,done=s.records[j]!==undefined,active=s.round===j&&!result;
      const inked=done?(s.records[j]?yellow:coral):active?'#3ef4c9':'#354163';
      oval(c,x,49,9.34,9.34,inked,active?shell:'#ffffff47',1.36);
      if(done)label(c,s.records[j]||'×',x,49.5,s.records[j]===10?11.2:13.9,ink,900,'center');
      else if(active)path(c,[x-4,46,x,48,x+3.5,52],ink,1.47);
    }
    c.restore();
    if(ready||playing){
      c.save();
      type(c,goal().name+'  +'+goal().points,244,31,16,shell,ink,3.6);
      type(c,speed()+' km/h',244,53,14,yellow,ink,3.1);
      c.restore();
    }
    if(ready){
      box(c,0,h-94,w,94,0,ramp(c,h-94,94,['#15254a00','#15254a91']));
      button(c,23,h-63,146,'点按发球',true,'bat');
      type(c,'合圈再挥，圈外也行',269,h-40,15,shell,ink,3.5);
    }else if(playing){
      // The bat takes 65 ms to reach the ball after a successful input.
      // Reveal the judgement with the impact flash below.
      if(!hit()){
        const swung=s.swing!==null;
        const text=swung?s.judgement==='太早'?'出手太早':'出手太晚'
          :now?'现在挥板':d>sweet?'球已过板':pitchHint;
        const color=swung||d>sweet?coral:now?green:shell;
        type(c,text,mid,h-39,now?23:18,color,ink,4.2);
      }
    }else if(!result){
      const k=ease((age()+.02)/.11)*(1-ease((age()-.34)/.2));
      if(k>0){
        c.save();c.translate(286,624-19*k);c.rotate(-.061);
        const zoom=reduced?1:.73+.27*k;
        c.scale(zoom,zoom);c.globalAlpha=reduced?1:k;
        type(c,hit()?s.judgement+'！':'失门！',0,0,29,hit()?yellow:coral,ink,4.6);
        c.restore();
      }
    }else{
      const last=s.round===5;
      const title=hit()?(award()===1?'擦边滚出':goal().name)+'  +'+award():s.judgement+' · 失门';
      const hint=(last?'六球共 '+score()+' 分':hit()?s.judgement:'本球 0 分')+' · '+timing();
      c.save();c.translate(mid,133);c.rotate(-.041);
      const bounce=reduced?1:1+.104*sin(Math.min(1,u/.23)*Math.PI);
      c.scale(bounce,bounce);
      type(c,title,0,-12,31,hit()?yellow:'#ff8870',ink,5.5);
      type(c,hint,0,22,last?15:16,shell,ink,3.9);
      c.restore();
      box(c,0,h-110,w,110,0,ramp(c,h-110,110,['#15254a00','#132141ae']));
      button(c,14,h-67,135,'重练本球',false,'again');
      button(c,161,h-67,215,last?'再开六球':'下一球',true,'next');
    }
    if(s.paused){
      box(c,0,0,w,h,0,'#151c38a0');
      type(c,'已暂停',mid,h*.446,31,shell,ink,4.4);
      button(c,101,h*.55-23,188,'继续',true,'next');
    }
    oval(c,w-35,35,22,22,'#182344ed',shell,1.68);
    if(s.paused)path(c,[w-40,26,w-26,35,w-40,44],null,0,shell);
    else for(const i of [-1,1])box(c,w-37.7+i*4.55,26.5,5.3,17,1.6,shell);
  }
  // Integrate the projected motion across one exposure. Keep the centre
  // of the shot, the ball and all text out of the peripheral blur.
  function drawRush(c,scene,{motion,point,project}){
    if(!exposure){
      exposure=[0,1].map(()=>{
        const layer=c.canvas.ownerDocument?.createElement('canvas')||new c.canvas.constructor(w,h);
        layer.width=252;layer.height=448;
        const ctx=layer.getContext('2d');
        ctx.scale(layer.width/w,layer.height/h);
        return ctx;
      });
    }
    const [source,b]=exposure,{dx,dy,zoom,gain,streaks}=motion;
    // Sample just the transparent 3D layer, leaving mountains and sky sharp.
    source.globalCompositeOperation='copy';
    source.drawImage(scene,0,0,w,h);
    b.save();b.clearRect(0,0,w,h);
    b.globalCompositeOperation='lighter';
    b.globalAlpha=1/17;
    for(let i=-8;i<=8;i++){
      const f=i/16,k=zoom*f;
      b.drawImage(source.canvas,f*dx-k*mid,f*dy-k*h*.5,w*(1+k),h*(1+k));
    }
    b.globalAlpha=1;
    b.globalCompositeOperation='destination-in';
    b.save();b.scale(1,1.56);
    const mask=b.createRadialGradient(mid,204,62,mid,204,206);
    mask.addColorStop(0,'#0000');mask.addColorStop(.59,'#0009');mask.addColorStop(1,'#000f');
    b.fillStyle=mask;b.fillRect(0,0,w,h);
    b.restore();
    const [x,y]=project(point);
    b.globalCompositeOperation='destination-out';
    glow(b,x,y,72,'#000','#0000');
    b.restore();
    c.save();c.globalAlpha=.91*gain;c.drawImage(b.canvas,0,0,w,h);
    c.globalAlpha=.44*gain;
    for(const [a,d,u,v] of streaks){
      if(Math.hypot(x-a,y-d)<75)continue;
      path(c,[a-v*.024,d+u*.024,a+u,d+v,a+v*.024,d-u*.024],null,0,'#fff6bb');
    }
    c.restore();
  }
  function draw(c){
    stage??=makeStage3D();
    const renderer=stage.renderer(c,w,h);
    world??=build(renderer);
    const frame=world.frame();
    c.save();
    sky(c,frame.direction);
    c.drawImage(renderer.domElement,0,0,w,h);
    if(frame.motion)drawRush(c,renderer.domElement,frame);
    drawPitch(c,frame);
    hud(c);
    c.restore();
  }
  return {get w(){return w;},get h(){return h;},state:s,resize(){},draw,tick,down,move(){},up,key,blur,describe,replay,
    dispose(){exposure=null;stage?.dispose();}};
}
