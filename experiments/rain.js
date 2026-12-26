// 雨巷灯市 • u, v are distances on the street. Only the renderer and pointer rays use screen space.
function rain(store,reduced=false){
  const A=Math.sqrt(.75), pitch=.60, X=(u,v)=>A*u-.5*v, Y=(u,v)=>pitch*(.5*u+A*v);
  const keeperScale=1.145;
  const items=[
    {name:'茶棚',u:33,v:-63,z:91,stop:[4,-4]},
    {name:'伞铺',u:-356,v:-93,z:93,stop:[-272,-68]},
    {name:'后巷',u:-189,v:-367,z:95,stop:[-107,-401]},
    {name:'石池',u:-58,v:170,z:54,stop:[-125,164]}
  ];
  const stalls=[[124,-194],[-512,-194]];
  const roofLeft=i=>i===0?-108:-133;
  // Street boundary and the solid bases of the stalls, fish bowls, railings and carts.
  // Rectangles include the walker's radius. Overhanging cloth does not block the street.
  const bounds=[-740,-566,460,370],blocks=[
    ...stalls.map(([u,v])=>[u-141,v-112,u+141,v+112]),
    [75,-91,191,-30],[277,-129,351,-55],[-636,-102,-507,-19],
    [-508,-396,-422,-307],[-375,-454,-318,-359],
    [295,-457,450,-354],[-736,53,-620,183],[320,150,454,285],
    [-38,151,174,339],[11,125,132,355],[-57,193,192,300],
    [-247,243,-155,340],[-735,-546,-588,-455]
  ];
  const inside=(u,v,[x0,y0,x1,y1])=>u>x0&&u<x1&&v>y0&&v<y1;
  const clear=(u,v)=>u>=bounds[0]&&u<=bounds[2]&&v>=bounds[1]&&v<=bounds[3]&&!blocks.some(b=>inside(u,v,b));
  // An unobstructed segment may touch an edge or corner, but never cross the interior.
  function visible([u,v],[p,q]){
    const du=p-u,dv=q-v;
    for(const [x0,y0,x1,y1] of blocks){
      if(Math.max(u,p)<=x0||Math.min(u,p)>=x1||Math.max(v,q)<=y0||Math.min(v,q)>=y1)continue;
      const a=du?(x0-u)/du:-Infinity,b=du?(x1-u)/du:Infinity;
      const c=dv?(y0-v)/dv:-Infinity,d=dv?(y1-v)/dv:Infinity;
      if(Math.max(0,Math.min(a,b),Math.min(c,d))<Math.min(1,Math.max(a,b),Math.max(c,d))-1e-8)return false;
    }
    return true;
  }
  const span=([x,y],[p,q])=>Math.hypot(p-x,q-y);
  const corners=blocks.flatMap(([l,t,r,b])=>[[l,t],[l,b],[r,t],[r,b]]).filter(p=>clear(...p));
  const links=corners.map(a=>corners.map(b=>visible(a,b)?span(a,b):Infinity));
  function route(from,to){
    if(visible(from,to))return [to];
    const dist=corners.map(p=>visible(from,p)?span(from,p):Infinity);
    const prev=[],seen=new Set();
    let best=Infinity,end=-1;
    for(;;){
      let i=-1;
      for(let j=0;j<dist.length;j++)if(!seen.has(j)&&dist[j]<best&&(i<0||dist[j]<dist[i]))i=j;
      if(i<0)break;
      seen.add(i);
      const n=dist[i]+span(corners[i],to);
      if(n<best&&visible(corners[i],to)){end=i;best=n;}
      links[i].forEach((len,j)=>{if(dist[i]+len<dist[j]){dist[j]=dist[i]+len;prev[j]=i;}});
    }
    if(end<0)return [];
    const result=[to];
    for(let i=end;i!==undefined;i=prev[i])result.unshift(corners[i]);
    return result;
  }

  let w,h,small,zoom,ox,oy,press,buffer,front,lightmap,bloom,spray,rainFilm,vignette,art,dirty=true;
  const s={},held=new Set(),history=[],ripples=[],trail=[];
  const fromHere=()=>[s.u,s.v];
  const keyDirs={a:[-1,0],d:[1,0],w:[0,-1],s:[0,1],arrowup:[0,-1],arrowdown:[0,1],arrowleft:[-1,0],arrowright:[1,0]};
  function stage(u,v,z=0){
    return [ox+zoom*(X(u,v)-s.camX),oy+zoom*(Y(u,v)-z-s.camY)];
  }
  function controls(){
    return {action:[w*.5,h-(small?54:48)],undo:[w-(small?35:49),small?37:45],
      lamps:items.map(i=>stage(i.u,i.v,i.z))};
  }
  // Approximate the curved awning by its slope. Project a point on the
  // keeper onto that plane, then measure its signed distance to the edges.
  function eave(i,side,height){
    const [a,b]=stalls[i],v=s.v-b-.5*side;
    const shift=(184-height-.215*v)/(pitch+.215*A);
    const u=s.u-a+A*side+.5*shift;
    return Math.max(roofLeft(i)-u,u-133,Math.abs(v+A*shift)-117);
  }
  function approach(){
    let best=106;
    s.near=-1;
    items.forEach(({u,v},i)=>{
      const d=Math.hypot(u-s.u,v-s.v);
      if(d<best&&visible(fromHere(),[u,v])){s.near=i;best=d;}
    });
    s.goal=s.lit.indexOf(false);
    if(s.goal<0)s.goal=3;
    // Only dissolve the cloth if the sloping roof would hide the keeper's
    // face. At knee height it should keep a continuous, opaque edge.
    s.cover=0;s.occluder=-1;
    if(s.near!==3)s.warned=false;
    for(const [i,[a,b]] of stalls.entries()){
      const edge=eave(i,0,84*keeperScale);
      if((s.v<b-100||s.u<a-124)&&edge<74){
        s.cover=clamp((19-edge)/38,0,1);s.occluder=i;
      }
    }
  }
  function note(message,seconds=1.6){s.note=message;s.notice=seconds;dirty=true;}
  function stop(){
    held.clear();press=null;s.walk=[];s.moving=false;s.target=-1;dirty=true;
    return true;
  }
  function reset(){
    stop();history.length=ripples.length=trail.length=0;
    Object.assign(s,{u:0,v:0,dx:.72,dy:.7,facing:Math.atan2(.7,.72),bank:0,camX:0,camY:0,lit:[false,false,false],
      launched:false,note:'',notice:0,time:0,flash:0,gust:0,stride:0,pace:0,pose:0,last:-1,
      charge:0,release:0,petU:0,petV:0,petX:-1,petWalk:false});
    approach();
  }
  function resize(width){
    const was=small;
    small=width<660;w=small?430:1280;h=small?800:720;zoom=small?.78:1;
    ox=w*.5;oy=h*(small?.543:.56);
    if(was!==small){buffer=null;press=null;dirty=true;}
  }
  function undo(){
    stop();
    if(!history.length){note('还没有点灯');return;}
    const i=history.pop();
    if(i===3){s.launched=false;s.release=0;}
    else s.lit[i]=false;
    s.last=-1;s.pose=s.charge=0;
    if(!s.lit[0])trail.length=0;
    note(i===3?'已收回荷灯':items[i].name+'灯已熄灭');
    approach();
  }
  function face(u,v){
    const dx=X(u-s.u,v-s.v),dy=Y(u-s.u,v-s.v)/pitch,len=Math.hypot(dx,dy);
    if(len>.1){s.dx=dx/len;s.dy=dy/len;}
  }
  function interact(i=s.near){
    stop();
    if(i<0||i!==s.near){note('再靠近一些');return;}
    const lamp=items[i];
    face(lamp.u,lamp.v);
    if(i===3){
      if(s.launched){note('荷灯已入水');return;}
      if(s.goal!==3){s.warned=true;note('还差'+items.filter((_,k)=>s.lit[k]===false).map(o=>o.name).join('、')+'灯',2.2);return;}
      s.launched=true;s.release=reduced?4:0;
      note('三灯齐明，荷灯入水',3);
    }else{
      if(s.lit[i]){note(lamp.name+'灯已亮');return;}
      s.lit[i]=true;
      if(i===0){s.petU=s.u;s.petV=s.v;trail.push(fromHere());}
      note(lamp.name+'灯亮了',1.25);
    }
    history.push(i);s.last=i;s.pose=reduced?0:1;s.charge=reduced?0:1;
    approach();
  }
  function walkTo(u,v,target=-1){
    stop();s.note='';s.notice=0;
    const dest=[clamp(u,bounds[0],bounds[2]),clamp(v,bounds[1],bounds[3])];
    if(span([u,v],dest)>30)note('雨急，先留在灯市');
    // Tapping a solid wall selects the closest accessible edge facing the walker.
    if(!clear(...dest)){
      const choices=[];
      for(const b of blocks)if(inside(...dest,b)){
        const [l,t,r,z]=b;
        choices.push([l,dest[1]],[r,dest[1]],[dest[0],t],[dest[0],z]);
      }
      const valid=choices.filter(p=>clear(...p));
      const cost=p=>span(p,dest)+.7*span(p,fromHere());
      const best=valid.sort((a,b)=>cost(a)-cost(b))[0];
      if(!best){note('这里过不去');return;}
      dest[0]=best[0];dest[1]=best[1];
    }
    s.walk=route(fromHere(),dest);s.target=target;
    if(!s.walk.length)note('这里过不去');
  }
  function seek(i){
    if(i===s.near)interact(i);
    else walkTo(...items[i].stop,i);
  }
  function guide(){
    if(s.launched)return -1;
    if(s.target>=0&&s.walk.length&&s.near!==s.target)return s.target;
    if(s.near>=0&&!s.lit[s.near]&&!(s.near===3&&s.warned&&s.goal!==3))return s.near;
    return s.goal;
  }
  function down(p){
    if(press)return false;
    // Remember the displayed destination before the press stops auto-walk.
    const target=guide();
    stop();press={...p,x0:p.x,y0:p.y,drag:false,target};
    return true;
  }
  function move(p){
    if(!press||press.id!==p.id)return false;
    press.x=p.x;press.y=p.y;
    if(Math.hypot(p.x-press.x0,p.y-press.y0)>10)press.drag=true;
    return true;
  }
  function up(p,cancelled){
    if(!press||p.id!==press.id)return false;
    const {x,y,x0,y0,drag,target}=press;press=null;dirty=true;s.moving=false;
    const a=p.x??x,b=p.y??y;
    if(cancelled||drag||Math.hypot(a-x0,b-y0)>12||a<0||b<0||a>w||b>h)return true;
    const {action,undo:back,lamps}=controls();
    if(history.length&&Math.hypot(a-back[0],b-back[1])<(small?31:41)){undo();return true;}
    if(Math.abs(a-action[0])<(small?105:140)&&Math.abs(b-action[1])<35){
      if(s.launched)reset();else seek(target);
      return true;
    }
    let near=-1,best=small?40:52;
    lamps.forEach(([x,y],i)=>{
      const d=Math.hypot(a-x,b-y);
      if(d<best){best=d;near=i;}
    });
    const px=(a-ox)/zoom+s.camX,py=((b-oy)/zoom+s.camY)/pitch;
    const u=A*px+.5*py,v=-.5*px+A*py;
    if(near>=0)seek(near);
    else if(Math.hypot(u-68,v-246)<113)seek(3);
    else walkTo(u,v);
    return true;
  }
  function key(k,repeat){
    k=k.toLowerCase();
    if(keyDirs[k]){
      if(!repeat){s.walk=[];s.target=-1;press=null;held.add(k);s.note='';s.notice=0;}
    }else if(!['e','enter',' ','z','r','escape'].includes(k))return false;
    else if(!repeat){
      if(k==='r')reset();
      else if(k==='escape')stop();
      else if(k==='z')undo();
      else if(k==='enter'&&s.launched)reset();
      else if(k==='enter')seek(guide());
      else interact();
    }
    dirty=true;
    return true;
  }
  function release(k){return held.delete(k.toLowerCase());}
  function advance(dt){
    const u=s.u,v=s.v;
    let dx=0,dy=0;
    if(press?.drag){dx=press.x-press.x0;dy=press.y-press.y0;}
    else for(const k of held){dx+=keyDirs[k][0];dy+=keyDirs[k][1];}
    const len=Math.hypot(dx,dy);
    let distance=206*dt;
    if(len>.1){
      s.dx=dx/len;s.dy=dy/len;
      if(press?.drag)distance*=clamp(len/54,0,1);
      const du=distance*(A*s.dx+.5*s.dy),dv=distance*(-.5*s.dx+A*s.dy);
      if(clear(u+du,v))s.u+=du;
      if(clear(s.u,v+dv))s.v+=dv;
    }else while(s.walk.length){
      const goal=s.walk[0],d=span(fromHere(),goal);
      face(...goal);
      if(d<=distance){
        s.u=goal[0];s.v=goal[1];s.walk.shift();distance-=d;
        if(!s.walk.length&&s.target>=0){face(items[s.target].u,items[s.target].v);s.target=-1;}
      }else{
        s.u+=(goal[0]-s.u)*distance/d;s.v+=(goal[1]-s.v)*distance/d;break;
      }
    }
    // Turn the shoulders and the light through the short arc. Foot placement
    // and collision still respond to a direction change on the same tick.
    let angle=Math.atan2(s.dy,s.dx);
    if(s.target>=0&&s.walk.length===1&&span(fromHere(),s.walk[0])<43){
      const {u,v}=items[s.target];
      angle=Math.atan2(Y(u-s.u,v-s.v)/pitch,X(u-s.u,v-s.v));
    }
    const delta=angle-s.facing;
    const turn=clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-dt*15,dt*15);
    s.facing+=turn;
    s.bank=mix(s.bank,turn/(dt*15),1-Math.exp(-dt*12));
    const moved=Math.hypot(s.u-u,s.v-v);
    s.moving=moved>.02;
    if(s.moving){
      // At the front extreme of a stride the heel lands. Its ripple stays
      // at that point in the street after the walker takes the next step.
      const step=Math.floor(s.stride/Math.PI+.5);
      s.stride+=moved/18;
      if(!reduced&&Math.floor(s.stride/Math.PI+.5)!==step){
        const offset=step%2?-7:7;
        ripples.push({x:X(s.u,s.v)+s.dx*27-s.dy*offset,y:Y(s.u,s.v)+(s.dy*27+s.dx*offset)*pitch,born:s.time});
      }
      if(s.lit[0]&&span(trail[trail.length-1],fromHere())>=7)trail.push(fromHere());
    }
    s.petWalk=false;
    if(s.lit[0]&&trail.length>10){
      const [x,y]=trail[0],d=Math.hypot(x-s.petU,y-s.petV);
      if(d<dt*230){s.petU=x;s.petV=y;trail.shift();}
      else{
        const du=(x-s.petU)*dt*230/d,dv=(y-s.petV)*dt*230/d;
        s.petU+=du;s.petV+=dv;s.petX=Math.sign(X(du,dv));s.petWalk=true;
      }
    }
    s.pace=mix(s.pace,s.moving?1:0,1-Math.exp(-dt*20));
    if(s.moving)s.pose=0;
    const follow=reduced?1:1-Math.exp(-dt*8.6);
    s.camX=mix(s.camX,X(s.u,s.v),follow);
    s.camY=mix(s.camY,Y(s.u,s.v),follow);
    approach();
  }
  function tick(dt){
    const active=dirty||s.notice>0||s.walk.length>0||s.moving||!!press||held.size>0;
    s.time+=dt;
    while(ripples.length&&s.time-ripples[0].born>.62)ripples.shift();
    s.notice=Math.max(0,s.notice-dt);
    if(!s.notice)s.note='';
    s.pose=Math.max(0,s.pose-dt*1.35);
    s.charge=Math.max(0,s.charge-dt*.72);
    if(s.launched)s.release+=dt;
    const t=s.time%16.4-6;
    // Wind and illuminated spray arrive first. The slate-blue reflection
    // outlasts the brief highlight on the tiles.
    s.gust=reduced?0:clamp((t+.53)*3.2,0,1)*Math.exp(-Math.max(0,t+.09)*3.3);
    s.flash=reduced||t<0?0:Math.min(1,t*26)*Math.exp(-Math.max(0,t-.11)*6.13);
    for(let rest=dt;rest>1e-8;rest-=1/60)advance(Math.min(rest,1/60));
    dirty=false;
    return !reduced||active;
  }
  // Geometry is drawn in local shop coordinates, then baked once at the same fine
  // pixel pitch as the street. No external bitmaps or frame-by-frame texture reads.
  const S=.625;
  function sheet(main,width,height){
    const W=Math.ceil(width),H=Math.ceil(height);
    if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(W,H);
    if(typeof document==='undefined')return new main.canvas.constructor(W,H);
    return Object.assign(document.createElement('canvas'),{width:W,height:H});
  }
  function random(seed){
    return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  }
  function glow(c,x,y,rx,ry,col,strength=1){
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,col);g.addColorStop(.28,col+'a9');g.addColorStop(.62,col+'39');g.addColorStop(1,col+'00');
    c.save();c.translate(x,y);c.scale(rx,ry);c.globalAlpha*=strength;
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h);}
  function poly(c,col,...pts){path(c,pts,null,0,col);}
  function face3(c,points,fill,edge,width=1){
    const flat=[];
    for(const [u,v,z] of points)flat.push(X(u,v),Y(u,v)-z);
    path(c,flat,edge,width,fill);
  }
  function prism(c,u,v,z,width,depth,height,front,side,top){
    const l=u-width/2,r=u+width/2,t=v-depth/2,b=v+depth/2,h=z+height;
    if(front)face3(c,[[l,b,z],[r,b,z],[r,b,h],[l,b,h]],front);
    if(side)face3(c,[[r,b,z],[r,t,z],[r,t,h],[r,b,h]],side);
    if(top)face3(c,[[l,t,h],[r,t,h],[r,b,h],[l,b,h]],top);
  }
  function surface(c,u,v,z,plane,paint){
    c.save();
    const [dx,dy]=plane==='side'?[-.5,A*pitch]:[A,.5*pitch];
    c.transform(dx,dy,plane==='floor'?-.5:0,plane==='floor'?A*pitch:1,X(u,v),Y(u,v)-z);
    paint();c.restore();
  }
  function post(c,u,v,z,h,w=10){
    prism(c,u,v,z,w,w,h,'#733921','#361d1b','#aa6030');
    for(const a of [z+6,z+h-9])prism(c,u,v,a,w+2,w+2,5,'#4e3028','#2f2023','#ae7448');
    path(c,[X(u,v)-w*.25,Y(u,v)-z-13,X(u,v)-w*.25,Y(u,v)-z-h+8],'#f7924780',1.8);
  }
  function grain(c,seed){
    const {width:w,height:h}=c.canvas;
    const pixels=c.getImageData(0,0,w,h),a=pixels.data,rnd=random(seed);
    for(let i=0;i<a.length;i+=4){
      if(a[i+3]===0)continue;
      if(a[i+3]<255)a[i+3]=a[i+3]<75?0:Math.min(255,a[i+3]*1.3);
      const n=(rnd()-.55)*(.09*a[i]+7);
      a[i]+=n;a[i+1]+=n;a[i+2]+=n;
    }
    c.putImageData(pixels,0,0);
  }
  function paving(c,rnd,wet){
    rect(c,-1550,-1310,3100,2620,'#1b1b2b');
    const stone=['#414458','#363749','#4a414b','#475062','#3a394d','#363844','#4a4853','#59444a','#394356'];
    // Keep an alpha-only wetness map in street coordinates. Reflections follow
    // worn corners and shallow puddles instead of sliding across the grout.
    const film=wet.getContext('2d');
    film.scale(S,S);film.translate(992,696);
    film.save();film.transform(A,.5*pitch,-.5,A*pitch,0,0);
    surface(c,0,0,0,'floor',()=>{
      for(let v=-1270;v<1560;){
        const row=23+Math.floor(rnd()*12);
        for(let u=-1760-rnd()*43;u<1780;){
          const w=27+Math.floor(rnd()*6)*6,t=v+rnd()*3,h=row-1-rnd()*3;
          const x=X(u,v),y=Y(u,v);
          if(Math.abs(x)<1340&&Math.abs(y)<1000){
            const r=2+rnd()*5,p=rnd()*7+3;
            const col=stone[Math.floor(rnd()*stone.length)];
            const corners=[u+r,t,u+w-p,t+1,u+w-1,t+r,u+w-2,t+h-5,
              u+w-p,t+h,u+3,t+h-rnd()*2,u+1,t+h-r,u+1,t+p];
            poly(c,col,...corners);
            path(c,[u+4,t+h-3,u+w-p,t+h-1,u+w-2,t+h-6],'#171426a5',3);
            path(c,[u+3,t+p,u+r,t+1,u+w-p,t+1],'#a2a19a54',2);
            if(rnd()<.42){
              const d=u+8+rnd()*(w-18),l=t+rnd()*10;
              path(c,[d,l,d+5,l+4,d+1,l+8,d+5,l+12],'#1f192570',1.8);
            }
            for(let k=0;k<4;k++)rect(c,u+3+rnd()*(w-14),t+3+rnd()*(h-5),rnd()*9+1,rnd()*3+1,k%2?'#15132d3e':'#9992a04b');
            if(u>-970&&u<807&&v>-677&&v<553){
              const pool=.42+.17*Math.sin(.049*u+.024*v)+.25*Math.cos(.039*v-.018*u);
              const gloss=clamp(pool+rnd()*.78-.32,.11,1);
              film.globalAlpha=.07+gloss*gloss*.43;
              poly(film,'#fff',...corners);
              film.globalAlpha=.25+.52*gloss;
              const a=u+r+rnd()*(w-23),b=t+2;
              const ww=6+rnd()*Math.max(3,u+w-p-a-6);
              poly(film,'#fff',a,b,a+ww,b+1,a+ww-6,b+4,a+4,b+5);
              if(gloss>.43){
                const m=u+6+rnd()*(w-15),n=t+7+rnd()*(h-16);
                poly(film,'#fff',m-4,n,m+6,n-3,m+9,n+2,m+4,n+6,m-2,n+4);
                rect(film,u+3,t+p,3,rnd()*(h-p-3),'#fff');
              }
            }
          }
          u+=w;
        }
        v+=row;
      }
    });
    film.restore();
    // Water bridges the low sections of the grout. Several overlapping
    // translucent pools break up straight edges but keep the stone grain.
    const pool=random(11527);
    for(let i=0;i<122;i++){
      const x=pool()*1530-765,y=pool()*889-450;
      const rx=27+pool()*114,ry=rx*(.19+pool()*.28);
      glow(c,x,y,rx*1.6,ry*1.6,'#293948',.72);
      glow(film,x,y,rx,ry,'#ffffff',.46);
      for(let j=0;j<21;j++){
        const a=x+(pool()-.5)*rx*1.61,b=y+(pool()-.5)*ry*1.39,l=3+pool()*rx*.29;
        rect(c,a,b,l,1+pool()*3,j%3?'#1e2e393e':'#8aafbf38');
        if(j%3)rect(film,a,b,l,1+pool()*3.5,'#ffffff56');
      }
    }
    // Horizontal glints are level with the water even when the paving turns.
    for(let i=0;i<314;i++){
      const x=rnd()*1630-815,y=rnd()*1000-520;
      const scale=rnd()*88+28,lit=rnd()>.3;
      for(let j=0;j<20;j++){
        const a=x+(rnd()-.5)*scale,b=y+(rnd()-.5)*scale*.54;
        rect(c,a,b,3+rnd()*scale*.32,1+rnd()*4,lit?'#94a4b222':'#06061435');
        if(lit){
          rect(film,a,b,2+rnd()*10,rnd()*3+1.6,'#ffffff95');
          if(rnd()>.84)rect(c,a,b,3+rnd()*7,2.4,'#e1e4d6ab');
        }
      }
    }
    for(let i=0;i<350;i++){
      const x=(rnd()-.5)*2130,y=(rnd()-.5)*1520;
      const hue=['#f1883f','#845034','#806436','#ab4b26','#636344'][Math.floor(rnd()*5)];
      path(c,[x-4,y,x-1,y-2.5,x+6,y+1,x,y+3],null,0,hue);
    }
    for(const [x,y,rx,ry] of [[-98,161,500,219],[494,-110,200,372],[-522,-284,430,208]]){
      glow(c,x,y,rx,ry,'#141428',.48);
    }
    for(const [a,b,d,e] of blocks){
      const u=(a+d)*.5,v=(b+e)*.5,rx=Math.max(26,(d-a)*.8),ry=(e-b)*.47;
      glow(c,X(u,v)-18,Y(u,v)+9,rx*1.35,ry*1.52,'#0c0916',.79);
      glow(c,X(u,v),Y(u,v)+4,rx,ry,'#090819',.78);
    }
    for(const [u,v] of stalls){
      surface(c,u,v,0,'floor',()=>{
        rect(c,-134,-97,245,222,'#0e071575');
        rect(c,-122,85,246,13,'#31151b9e');
        for(let i=0;i<130;i++)rect(c,rnd()*258-133,101+rnd()*39,1+rnd()*7,1+rnd()*3,i%4?'#b2804a94':'#33251e');
      });
    }
  }

  function tub(c,rnd,x,y,r,h,plant=false){
    glow(c,x-4,y,r*1.65,r,'#0e0912',.85);
    oval(c,x,y,r*.83,r*.48,'#281720');
    const g=c.createLinearGradient(x-r,0,x+r,0);
    ['#422329','#b7662e','#864120','#4a2320','#261821'].forEach((col,i)=>g.addColorStop(i*.25,col));
    poly(c,g,x-r,y-h,x+r,y-h,x+r*.84,y+3,x,y+r*.48,x-r*.84,y+3);
    for(let i=0;i<9;i++){
      const a=i/8*Math.PI,b=Math.cos(a),d=Math.sin(a);
      path(c,[x+r*b,y-h+r*d*.45,x+r*b*.85,y+r*d*.48],'#21132287',1.6);
    }
    for(const offset of [7,h-8]){
      const points=[];
      for(let i=0;i<=12;i++){
        const a=i/12*Math.PI;
        points.push(x+r*Math.cos(a)*(1-offset/h*.13),y-h+offset+r*Math.sin(a)*.5);
      }
      path(c,points,'#291c24',5);
      path(c,points.slice(10,22),'#c98749',1.5);
    }
    oval(c,x,y-h,r,r*.49,'#442526','#aa6135',3);
    oval(c,x,y-h+1,r*.79,r*.35,plant?'#291b1c':'#495668');
    if(!plant){
      path(c,[x-r*.72,y-h+1,x-r*.43,y-h+4,x+r*.48,y-h+6],'#bec5b1',1.6);
      return;
    }
    brush(c,rnd,x,y-h,r*1.2,r*1.5,1);
  }
  function brush(c,rnd,x,y,w,h,bloom=0){
    const colors=['#222f31','#263425','#475629','#717239','#83903f','#977d31'];
    for(let j=0;j<Math.ceil(w*.52);j++){
      const a=(rnd()-.5)*2;
      const d=(1-Math.abs(a)*.45)*(.58+rnd()*.62);
      const x1=x+a*w,y1=y-d*h;
      path(c,[x,y,x+(x1-x)*.37,y1+h*.22,x1,y1],'#4b4323',2);
      for(let k=0;k<8;k++){
        const f=.17+k*.12;
        const u=mix(x,x1,f)+(rnd()-.5)*10,v=mix(y,y1,f)-Math.sin(f*Math.PI)*h*.16;
        const dx=(k%2?7:-7)*(.55+rnd()),dy=-3-rnd()*7;
        poly(c,colors[Math.min(5,Math.floor((f*.38+rnd()*.6)*6))],u,v,u+dx*.74,v+dy*.2,u+dx,v+dy,u+dx*.18,v+dy*.64);
      }
      if(bloom&&j%3===0){
        const color=bloom===1?'#e14427':'#e7aa56';
        for(let k=0;k<4;k++)oval(c,x1+Math.cos(k*1.57)*3,y1+Math.sin(k*1.57)*3,3,3,color);
        rect(c,x1-1,y1-1,3,2,'#ffd57d');
      }
    }
  }
  function crate(c,rnd,u,v,z,w,d,kind){
    prism(c,u,v,z,w,d,26,'#69351e','#472324','#46271b');
    for(let i=0;i<3;i++)prism(c,u,v,z+2+i*9,w+4,d+4,7,'#ad5b29','#66311b','#db8742');
    for(const a of [-1,1]){
      const l=u+a*(w*.5-6);
      prism(c,l,v+d*.5+2,z,7,5,29,'#67331c','#4f2c24','#cc7c42');
      rect(c,X(l,v+d*.5+4)-1,Y(l,v+d*.5+4)-23,2,2,'#deb575');
    }
    for(let j=0;j<3;j++)for(let i=0;i<Math.floor(w/11);i++){
      const a=u-w*.5+8+11*i+rnd()*4,b=v-d*.5+6+j*(d-11)*.5;
      const x=X(a,b),y=Y(a,b)-z-29-rnd()*4;
      const col=[['#c73918','#f6571d','#a42614'],['#dc7920','#ffab26','#f3871b'],['#678632','#8e9834','#6c6234']][kind][Math.floor(rnd()*3)];
      oval(c,x,y,6.8,6.8,'#743111');oval(c,x-.7,y-.9,6.1,5.9,col);
      rect(c,x-3,y-5,3,2,'#ffb762');
      poly(c,'#37421c',x,y-5,x+2,y-9,x+7,y-8,x+4,y-5);
    }
  }
  function lantern(c,x,y,r,lit=true,shade=false){
    const h=r*1.15;
    path(c,[x,y+h-2,x,y+h+r*.88],lit?'#9c3922':'#875130',2.4);
    poly(c,lit?'#c23621':'#7b3923',x-2,y+h+r*.21,x+2,y+h+r*.21,x+4,y+h+r*.9,x-4,y+h+r*.9);
    const g=c.createLinearGradient(x-r,y,x+r,y);
    const colors=!lit?['#44201a','#aa4923','#c06432','#91341f','#411b1b']:shade?
      ['#b93414','#fc7623','#ffd55e','#f26d1b','#a72912']:
      ['#ed5a19','#ffba41','#fff8ae','#ffbc48','#dd5611'];
    colors.forEach((v,i)=>g.addColorStop(i*.25,v));
    oval(c,x,y,r,h,g,'#552416',1.6);
    for(let j=-3;j<=3;j++){
      const f=j*.24,d=r*Math.sqrt(1-f*f),t=y+h*f;
      path(c,[x-d,t,x,t+2.7,x+d,t],lit?'#a82e1349':'#4a1f139e',1.3);
    }
    for(const sign of [-1,1]){
      oval(c,x,y+sign*h*.93,r*.55,r*.18,'#3b1a16');
      rect(c,x-r*.41,y+sign*h*.94-1,r*.82,1.9,'#e1a553');
    }
    if(!lit)path(c,[x-r*.55,y-h*.53,x-r*.36,y-h*.72,x-r*.14,y-h*.77],'#ffb96a',2);
  }
  function umbrella(c,rnd,x,y,r,tone){
    const tones=[['#bd291f','#eb5829','#86231f'],['#e1a34b','#f4bd63','#9e531f'],['#446b65','#668e74','#244452']][tone];
    oval(c,x,y+3,r,r*.49,'#29171f');
    for(let i=0;i<16;i++){
      const a=i/16*tau,b=(i+1)/16*tau;
      const X1=x+r*Math.cos(a),Y1=y+r*.5*Math.sin(a),X2=x+r*Math.cos(b),Y2=y+r*.5*Math.sin(b);
      poly(c,tones[i%2],x,y-r*.35,X1,Y1,X2,Y2);
      path(c,[x,y-r*.35,X1,Y1],tones[2],1.7);
      path(c,[X1,Y1,X2,Y2],'#e8ac63',1.8);
      if(i%2===1){
        const q=(a+b)*.5;
        oval(c,x+r*.82*Math.cos(q),y-r*.07+r*.41*Math.sin(q),2.6,1.9,'#ffe9b1');
      }
    }
    oval(c,x,y-r*.35,5.5,4,'#43201b');rect(c,x-2,y-r*.35-6,4,6,'#a25c32');
  }
  function stall(c,rnd,red){
    // Shaded inner shelves and the battened counter are separate from the canvas roof.
    prism(c,0,0,3,242,180,13,'#51221d','#381b1d','#884624');
    for(let i=0;i<9;i++)prism(c,0,-80+i*20,16,243,18,3,'#562b19','#622a1b',i%2?'#b4602b':'#9e562b');
    for(const a of [-1,1])post(c,a*114,-85,0,194,12);
    for(let i=0;i<8;i++){
      const a=-104+i*30;
      prism(c,a,-88,28,31,9,147,'#624025','#50251a','#9a4d25');
    }
    for(const z of [65,110]){
      prism(c,0,-69,z,239,43,9,'#67311b','#3c241d','#c46f33');
      for(let j=0;j<7;j++){
        const a=-92+j*32,b=-65;
        const x=X(a,b),y=Y(a,b)-z-13;
        const color=j%3===0?'#37716c':j%3===1?'#a43320':'#d99e46';
        oval(c,x,y-11,13,16,color,'#59281a',2);
        oval(c,x,y-25,8,3,'#ffb45b');
        rect(c,x-10,y-19,19,4,'#e1ac55');
      }
    }
    prism(c,-2,74,16,227,35,47,'#71321b','#3d201a','#b8692b');
    surface(c,-2,94,63,'front',()=>{
      for(let i=-110;i<113;i+=18)rect(c,i,2,15,42,rnd()<.6?'#884223':'#683219');
      for(let i=0;i<50;i++)rect(c,-108+rnd()*215,2+rnd()*35,1,6+rnd()*8,'#ce703837');
      rect(c,-112,34,224,6,'#53251b');rect(c,-113,36,225,2,'#ac603b');
      for(const x of [-106,-40,32,104])rect(c,x-2,0,5,45,'#512626');
    });
    prism(c,-1,74,62,244,56,7,'#ad5623','#5a2a19','#eb9542');
    prism(c,-1,74,68,244,56,3,'#ef9849','#955029','#cf7435');
    prism(c,105,4,18,25,121,43,'#704125','#50281c','#a9541e');
    for(let j=0;j<7;j++)prism(c,108,-52+j*17,23,26,15,37,'#704125',j%3?'#763b24':'#8c4423','#a9541e');
    prism(c,106,0,60,37,124,7,'#8e4a29','#9d512b','#e68938');
    for(let j=0;j<4;j++)prism(c,107,-45+j*23,69,34,20,3,'#c6753f','#b06030','#ce8047');
    if(!red){
      crate(c,rnd,46,74,72,65,41,2);
      for(const a of [-84,-45,-6]){
        const x=X(a,74),y=Y(a,74)-80;
        oval(c,x,y,17,7,'#653727');
        oval(c,x,y-6,13,10,'#c67030');
        oval(c,x,y-11,13,6,'#ffb25b');oval(c,x,y-11,10,4,'#6d2d18');
      }
    }else{
      for(let i=0;i<10;i++){
        const x=X(-91+i*20,71),y=Y(-91+i*20,71)-91;
        rect(c,x-5,y-23,9,35,i%3?'#ac5127':'#49674e');rect(c,x-2,y-31,3,9,'#e3a04d');
      }
      umbrella(c,rnd,70,-100,62,1);
    }
    surface(c,0,95,141,'front',()=>{
      rect(c,-114,0,228,124,ramp(c,0,124,['#200f12bf','#210e1c47','#18091691']));
    });
    surface(c,121,0,138,'side',()=>{
      rect(c,-84,13,170,114,ramp(c,13,114,['#26121dcf','#31121a53','#1a0b179f']));
    });
    for(const a of [-1,1]){
      post(c,a*114,87,0,166,12);
      path(c,[X(a*114,87),Y(a*114,87)-126,X(a*114,39),Y(a*114,39)-180],'#522420',8);
    }
    prism(c,0,91,139,256,12,17,'#863d24','#4a201c','#d07634');
    prism(c,0,92,145,258,14,4,'#e69942','#77341d','#b75d27');
  }
  function awning(c,rnd,red){
    const trim=red?'#bd4227':'#317067';
    const dark=red?'#762122':'#19444a';
    // Stitched cotton, slightly bowed across each rib. Worn light-coloured seams mark the pitch.
    const n=7,start=roofLeft(red?1:0),du=(133-start)/n;
    const curve=(u,v)=>184-.215*v+.00062*v*v+2*Math.cos((u-start)/du*tau);
    for(let i=0;i<n;i++){
      const l=start+du*i,r=l+du+.4;
      for(let j=0;j<8;j++){
        const a=-111+j*29,b=a+29.7;
        const field=red?['#a62b24','#aa2823','#c23025','#cd3b27','#c23623','#c63421','#e0442a','#d53a22']:
          ['#305553','#315955','#386357','#386655','#336556','#376d5e','#427662','#487763'];
        const stripe=['#dfa35b','#d59652','#e8ad61','#eec072','#edb769','#ecc374','#f9d588','#f6c875'];
        const corners=[[l,a,curve(l,a)],[r,a,curve(r,a)],[r,b,curve(r,b)],[l,b,curve(l,b)]];
        face3(c,corners,i%2?stripe[j]:field[j]);
        const x=X(l,a),y=Y(l,a)-curve(l,a),x1=X(l,b),y1=Y(l,b)-curve(l,b);
        path(c,[x,y,x1,y1],'#35191645',2.4);
        path(c,[x+1.6,y+.5,x1+1.6,y1+.5],'#ffd78961',1.5);
        if(i%2===0&&j===6)face3(c,[[l,a+10,curve(l,a+10)],[r,a+10,curve(r,a+10)],[r,a+13,curve(r,a+13)],[l,a+13,curve(l,a+13)]],'#e6b563');
      }
      const col=i%2?'#d99245':trim;
      surface(c,l,121,curve(l,121),'front',()=>{
        const d=24+2*Math.sin(i*3);
        poly(c,col,0,-1,du+1,-1,du+1,d-8,du-3,d-3,du*.5,d,5,d-2,0,d-7);
        rect(c,0,1,du,3,'#ffcf6e78');
        rect(c,0,3,2,d-9,'#331b1677');
        path(c,[1,d-10,6,d-5,du*.5,d-3,du-5,d-5,du-1,d-10],'#f4b64d',1.7);
        if(i%2===0)poly(c,'#f9d896',du*.5,6,du*.5+4,11,du*.5,16,du*.5-4,11);
      });
    }
    for(let i=0;i<80;i++){
      const u=start+5+rnd()*(124-start),v=rnd()*200-99;
      rect(c,X(u,v),Y(u,v)-curve(u,v)+1,rnd()*6+1,1+rnd()*1.7,i%5?'#43140720':'#ffeba44d');
    }
    for(let i=0;i<4;i++){
      const a=start+16+i*(102-start)/3;
      path(c,[X(a,-111),Y(a,-111)-curve(a,-111),X(a,-100),Y(a,-100)-curve(a,-100)],'#472419',5);
    }
    const seam=[];
    for(let i=0;i<=8;i++){
      const v=-111+i*29;
      seam.push(X(start,v),Y(start,v)-curve(start,v));
    }
    path(c,seam,'#321a19',5);path(c,seam,'#d7a552',2);
    const sign=red?-58:79;
    surface(c,sign,121,141,'front',()=>{
      path(c,[-16,-12,-15,8,16,8,15,-11],'#b3803b',2);
      rect(c,-23,4,46,55,'#482317');rect(c,-21,6,42,52,'#d28b38');
      rect(c,-19,8,38,47,dark);
      label(c,red?'伞':'茶',0,31,31,'#fee49b',700,'center',printFont);
      rect(c,-9,59,17,4,'#ffc579');
    });
    if(red)umbrella(c,rnd,-108,-58,54,2);
  }
  function lampstand(c,i){
    post(c,0,0,0,144,8);
    prism(c,-2,0,140,51,7,5,'#aa582c','#553221','#f0b342');
    path(c,[-18,-148,-14,-124],'#46271d',3);
    prism(c,0,0,1,22,22,8,'#572c24','#392028','#cf8c42');
    const {z}=items[i];
    path(c,[0,-139,0,-z-15],'#7e4920',2);
    lantern(c,0,-z,19,false);
    oval(c,-19,-149,3,3,'#d29841');
    // Each shop carries its own silhouette above the shared fire symbol.
    if(i===0){
      path(c,[4,-143,10,-152,22,-157],'#dba55c',2);
      poly(c,'#67ac70',9,-150,12,-160,25,-160,20,-154);
      poly(c,'#599968',14,-152,27,-154,31,-147,22,-147);
      path(c,[12,-153,21,-158],'#efdc7a',1.8);
    }else if(i===1){
      for(let j=0;j<6;j++){
        const a=-1.42+j*.48,b=a+.48;
        path(c,[0,-127,32*Math.sin(a),-128-32*Math.cos(a),32*Math.sin(b),-128-32*Math.cos(b),0,-127],
          '#5b301f',1.2,j%2?'#c73d26':'#faac4f');
      }
      oval(c,0,-128,5,4,'#eed899');
    }else{
      path(c,[-33,-153,-18,-146,0,-154,18,-146,33,-153,24,-139,-24,-139,-33,-153],
        '#291c24',2,'#275e70');
      path(c,[-31,-149,-21,-142,21,-142,31,-149],'#e1bd7b',2.8);
      oval(c,0,-157,4,6,'#ebad4d');
      for(const q of [-1,1])path(c,[q*24,-139,q*24,-119],'#c84123',3);
    }
  }
  function cottage(c,rnd,w,d,height,roofTint,open,sideFront){
    const l=w*.5,b=d*.5;
    prism(c,0,0,0,w+18,d+18,18,'#4c4350','#392f32','#887161');
    prism(c,0,0,18,w,d,height-18,'#ca8750','#846048','#40241d');
    for(let k=0;k<2;k++){
      const side=k===1,width=side?d:w,wall=side?'side':'front';
      const planks=Math.round(width/90),pitch=width/planks,top=height>241?2:1,story=(height-15)/top;
      surface(c,side?l:0,side?0:b,height,wall,()=>{
        rect(c,-width/2,0,width,height-14,side?'#6c412e':'#995c37');
        for(let i=0;i<planks;i++){
          const x=-width/2+pitch*i+pitch*.5;
          for(let j=0;j<top;j++){
            const y=j*story;
            const door=side===sideFront&&j===top-1&&i===Math.floor(planks/2);
            const lit=(door&&open)||rnd()>.54;
            rect(c,x-pitch*.5+3,y+1,pitch-6,story-8,side?'#7b4e32':'#be7e49');
            for(let t=0;t<45;t++)rect(c,x-pitch*.48+rnd()*(pitch-14),y+9+rnd()*(story-26),rnd()*12,1+rnd()*3,t%3?'#3f24121e':'#e4bb8e38');
            if(door){
              const pw=pitch-18;
              rect(c,x-pw*.5,y+13,pw,story-14,'#44241d');
              rect(c,x-pw*.5+5,y+18,pw-10,story-23,lit?'#fb9236':'#753f20');
              for(let a=-2;a<=2;a++)rect(c,x+pw*a/6-2,y+20,4,story-24,'#49241a');
              for(const yy of [26,54,story-44])rect(c,x-pw*.5+5,y+yy,pw-10,4,'#59211b');
              rect(c,x-pw*.5+5,y+story-36,pw-10,28,'#914821');
              rect(c,x-pw*.5+7,y+story-34,pw-14,3,'#e27726');
              rect(c,x-4,y+story-50,7,5,'#ffb84d');
            }else{
              const pw=Math.min(67,pitch-24),h=Math.min(70,story-32);
              rect(c,x-pw*.5-5,y+20,pw+10,h+10,'#4e251c');
              rect(c,x-pw*.5-3,y+22,pw+6,h+6,'#ad572b');
              rect(c,x-pw*.5,y+25,pw,h,lit?ramp(c,y+25,h,['#9d4024','#ffaa43','#ffda7c']):'#38272c');
              for(let a=1;a<6;a++)rect(c,x-pw*.5+a*pw/6-1.6,y+25,3.2,h,'#4e251b');
              for(let a=1;a<4;a++)rect(c,x-pw*.5,y+25+a*h/4-1.6,pw,3.2,'#43241f');
              rect(c,x-pw*.5-9,y+h+29,pw+18,5,'#5e3121');
              rect(c,x-pw*.5-8,y+h+28,pw+16,2,'#d7893f');
              path(c,[x-pw*.5-6,y+story-8,x-pw*.5+16,y+story-25],'#6b3223',6);
            }
            rect(c,x-pitch*.5-6,y,12,story,'#582a1c');
            rect(c,x-pitch*.5-5,y,3,story,'#c4672a');
          }
        }
        for(let j=0;j<top;j++){
          const y=j*story;
          rect(c,-width*.5,y,width,15,'#482219');rect(c,-width*.5,y+10,width,3,'#b06130');
          rect(c,-width*.5,y+12,width,34,ramp(c,y+12,34,['#230f13cf','#22151a00']));
        }
      });
    }
    for(const a of [-1,1])for(const q of [-1,1])if(q===1||a===1)post(c,a*l,q*b,0,height,14);
    if(open){
      if(sideFront){
        prism(c,l+28,28,0,60,134,9,'#432d28','#54362d','#95715e');
        prism(c,l+14,28,9,37,120,10,'#4d372e','#54362d','#bd8a5e');
      }else{
        prism(c,28,b+28,0,136,60,9,'#432d28','#54362d','#95715e');
        prism(c,28,b+14,9,120,37,10,'#4d372e','#54362d','#bd8a5e');
      }
    }
    // A concave tiled roof with raised corners. Both the ridge and rows share a height function.
    const R=l+39,D=b+40,rise=clamp(w*.42,82,165);
    const roof=(u,v)=>height+rise*Math.pow(1-Math.abs(u)/R,1.35)+38*Math.pow(Math.abs(v)/D,5)*Math.pow(Math.abs(u)/R,2);
    face3(c,[[-l,b,height-6],[l,b,height-6],[0,b,height+rise]],'#5b301f');
    for(let k=-4;k<=4;k++){
      const u=k*R/6;
      prism(c,u,b+2,height-10,9,9,roof(u,0)-height+7,'#723824','#40201d','#d37340');
    }
    for(const sign of [-1,1]){
      const tiles=Math.ceil(D/13),rows=Math.ceil(R/28);
      const rib=2*D/tiles,row=R/rows;
      for(let j=rows-1;j>=0;j--){
        const U=sign*j*row,V=sign*(j+1)*row;
        // The lip rests on the course beneath it. Stagger the joints, then
        // weather each enamel edge independently so lightning picks out the relief.
        const shift=(j%2)*rib*.5;
        for(let k=0;k<tiles+(j%2);k++){
          const a=Math.max(-D,-D+k*rib-shift),z=Math.min(D,-D+(k+1)*rib-shift);
          const bump=1.5+rnd()*3,wear=rnd();
          const h=roof(U,a),h1=roof(V,a)+bump,h2=roof(V,z)+bump,h3=roof(U,z);
          const shade=(sign>0?1:.70)*(.68+rnd()*.63)*roofTint;
          const col='rgb('+Math.floor(shade*68)+','+Math.floor(shade*83)+','+Math.floor(shade*108)+')';
          face3(c,[[U,a,h],[V,a,h1],[V,z,h2],[U,z,h3]],col,'#101722',2);
          const u=X(V,a),v=Y(V,a)-h1,x=X(V,z),y=Y(V,z)-h2;
          const bend=wear*4+1;
          path(c,[u,v,u-2,v+2,(u+x)*.5,(v+y)*.5+bend,x,y],'#080e16d1',4);
          path(c,[u,v-1,(u+x)*.5,(v+y)*.5+bend-2,x,y-1],wear>.78?'#7697b4c9':'#3e5b7485',2);
          const q=.25+rnd()*.49;
          path(c,[mix(u,X(U,a),q),mix(v,Y(U,a)-h,q)-2,u,v-1],
            wear>.58?'#91b6d2a6':'#7998b261',1.8+rnd()*2);
          if(wear>.6)rect(c,x+3,y-3,2+rnd()*3,1.9,'#b5d3e4c4');
        }
      }
      const edge=[];
      for(let j=0;j<=rows;j++){
        const u=sign*row*j;
        edge.push(X(u,D),Y(u,D)-roof(u,D));
      }
      path(c,edge,'#171823',13);path(c,edge,'#424b5e',5);
    }
    for(let i=0;i<d+98;i+=14){
      const v=-D-9+i,Z=height+rise+8;
      prism(c,0,v,Z-11,14,12,17,'#16202f','#27394b','#53616f');
      oval(c,X(0,v),Y(0,v)-Z-5,5,3,'#557188');
    }
    for(const a of [-1,1]){
      const x=X(0,a*D),y=Y(0,a*D)-height-rise-7;
      path(c,[x,y,x-9*a,y-7,x-14*a,y-21],'#202637',11);
      path(c,[x+1,y-6,x-6*a,y-10,x-14*a,y-22],'#617488',2.6);
    }
  }
  function pond(c,rnd){
    oval(c,0,0,111,65,'#282835');
    const shades=['#555361','#696772','#505465','#464250'];
    for(let j=0;j<24;j++){
      const a=j/24*tau,b=(j+1)/24*tau;
      const p=(angle,r,h)=>[Math.cos(angle)*r,Math.sin(angle)*r,h];
      if(Y(...p((a+b)*.5,1))>0)face3(c,[p(a,108,0),p(b,108,0),p(b,108,32),p(a,108,32)],shades[j%4],'#242131',2);
      face3(c,[p(a,111,34),p(b,111,34),p(b,88,34),p(a,88,34)],shades[(j*3)%4],'#252632',2);
      const [u,v,z]=p(a+.05,105,34);
      rect(c,X(u,v),Y(u,v)-z-1,4+rnd()*7,2.4,'#a49d90');
    }
    oval(c,0,-34,109,66,null,'#8a928f',2.1);
    for(let i=0;i<34;i++){
      const a=i/34*tau,x=Math.cos(a)*99,y=-34+Math.sin(a)*58;
      rect(c,x-4,y,4+Math.cos(i)*3,1.9,i%4?'#d9fac7a3':'#80c6e7c1');
    }
    oval(c,0,-34,90,54,'#262632','#a0b7bf',2.4);
    oval(c,0,-32,88,51,ramp(c,-84,104,['#25383c','#37656a','#19475b']));
    glow(c,37,-17,51,27,'#86ccc5',.34);
    glow(c,-28,-42,49,26,'#b67e55',.23);
    for(let i=0;i<70;i++){
      const a=rnd()*tau,r=rnd()*85;
      rect(c,r*Math.cos(a)-6,-32+r*.57*Math.sin(a),3+rnd()*11,2,rnd()>.26?'#c5cabb44':'#26302388');
    }
    for(let i=0;i<15;i++){
      const a=rnd()*tau,x=Math.cos(a)*72,y=-34+Math.sin(a)*42;
      oval(c,x,y,8+rnd()*8,8,'#2d4d31','#797441',1);
      path(c,[x+6,y-2,x,y,x+7,y+4],'#304541',2);
    }
    for(let a=-2;a<=2;a++){
      const x=-26+a*12,y=-58-a*3;
      path(c,[x,y,x+6,y-34,x+3,y-74-rnd()*29],'#6c722c',3);
      oval(c,x+3,y-73-a*8,3,11,'#aa762c');
    }
    // Carved carp spout.
    oval(c,6,-68,37,22,'#363844','#181828',2);
    oval(c,6,-80,32,17,'#626877','#232837',2);
    poly(c,'#494c5d',-20,-81,-11,-120,12,-127,21,-83,9,-75);
    path(c,[-17,-83,-10,-117,1,-121,-6,-81,-17,-83],null,0,'#798488');
    path(c,[15,-118,20,-86,13,-82,8,-118],null,0,'#343746');
    oval(c,0,-117,21,17,'#636d71');
    oval(c,-4,-128,29,13,'#36394b');
    oval(c,-4,-135,27,13,'#767571');
    path(c,[-12,-136,-21,-155,-9,-167,11,-161,11,-143,-8,-136],'#262838',2,'#786641');
    poly(c,'#b7843f',-21,-158,-34,-168,-23,-169,-27,-182,-10,-166);
    oval(c,9,-147,15,12,'#977243');oval(c,14,-151,3,3,'#211926');
    oval(c,24,-144,7,5,'#382528','#d29251',2);
    path(c,[0,-148,-8,-154,0,-161],'#c79655',2);
    path(c,[14,-159,3,-163,-9,-167,-19,-159],'#ffda82',2.8);
    path(c,[-10,-152,-4,-141,-17,-144,-19,-152],'#976130',1.7,'#e1a555');
    path(c,[9,-146,5,-142,6,-140,17,-141],'#694220',1.8);
    rect(c,14,-154,2.4,1.7,'#ffffcc');
    path(c,[-22,-137,-7,-131,9,-131,20,-134],'#ceb487',2.4);
    brush(c,rnd,-82,-36,25,48);
  }
  function railing(c,along){
    const pos=u=>along?[0,u]:[u,0];
    for(const h of [26,59])prism(c,0,0,h,along?10:194,along?194:10,8,'#70361d','#46251d','#b87236');
    for(let i=-1;i<2;i++){
      const [u,v]=pos(i*95);
      post(c,u,v,0,83,13);
      prism(c,u,v,80,18,18,7,'#864426','#42251c','#c17b38');
      oval(c,X(u,v),Y(u,v)-90,6,6,'#d88537');
    }
  }
  function town(main){
    const rnd=random(1705),objects=[],lights=[];
    const houses=new Map();
    function house(width,depth,height,tint,open,side){
      const shape=[width,depth,height,tint,open,side].join(',');
      if(!houses.has(shape)){
        const sprite=sheet(main,828*S,1036*S),g=sprite.getContext('2d');
        g.scale(S,S);g.translate(414,736);g.lineCap=g.lineJoin='round';
        cottage(g,rnd,width,depth,height,tint,open,side);
        grain(g,271+houses.size);
        houses.set(shape,sprite);
      }
      return houses.get(shape);
    }
    const floor=sheet(main,3040*S,2400*S),c=floor.getContext('2d');
    c.scale(S,S);c.translate(1520,1200);c.lineJoin=c.lineCap='round';
    const wet=sheet(main,1984*S,1392*S);
    paving(c,rnd,wet);
    function at(u,v,draw){
      c.save();c.translate(X(u,v),Y(u,v));draw(c);c.restore();
    }
    function light(u,v,z,r,energy,hue=0){
      lights.push({x:X(u,v),y:Y(u,v)-z,ground:Y(u,v),r,energy,hue});
    }
    surface(c,0,0,0,'floor',()=>{
      rect(c,-2200,-2200,4400,1595,'#193648');
      for(let j=0;j<1100;j++){
        const x=-1300+rnd()*2600,y=-1000+rnd()*395;
        rect(c,x,y,5+rnd()*52,1+rnd()*4,j%3?'#71829956':'#101829a7');
      }
      for(let i=0;i<34;i++){
        rect(c,-948+i*58,-617,56,33,'#777372');
        rect(c,-948+i*58,-617,56,4,'#b4a484');
      }
    });
    for(const [u,v] of [[-902,-934],[-506,-950],[-55,-1010],[401,-856],[789,-747],[-990,-464],[-972,-9],[-995,385]]){
      at(u,v,g=>g.drawImage(house(382,408,278,1,true,u<-800),-414,-736,828,1036));
    }
    // A stone staircase and a row of lamps continue the lane behind the awnings.
    at(-152,-633,g=>{
      for(let j=9;j>=0;j--){
        prism(g,0,44-j*26,j*10,207,29,10,'#4e4853','#403e49',j%3?'#726d70':'#655d5f');
        prism(g,0,56-j*26,j*10+8,207,5,3,'#696674','#3e3a42','#a89b81');
        for(const a of [-1,1])prism(g,a*111,44-j*26,j*10,18,29,32,'#675656','#464552','#7f6e58');
      }
    });
    for(const u of [-733,-543,-353,46,236,426]){
      at(u,-605,g=>railing(g,false));
    }
    for(const [u,v] of [[-247,-591],[355,-583],[-719,-113],[-518,-580],[-680,294]]){
      at(u,v,g=>{post(g,0,0,0,161);lantern(g,0,-141,15,true,true);});
      light(u,v,141,279,.77);
    }
    for(let i=0;i<18;i++){
      const u=i<10?-707+rnd()*1390:-785+rnd()*18,v=i<10?-618-rnd()*29:-500+rnd()*936;
      if(u<-17&&u>-280)continue;
      at(u,v,g=>brush(g,rnd,0,0,49+rnd()*48,76+rnd()*118,i%4===0?2:0));
    }
    grain(c,801);
    function card(u,v,width,top,bottom,paint,extent=null,kind='',index=0){
      const canvas=sheet(main,width*S,(top+bottom)*S),g=canvas.getContext('2d');
      g.scale(S,S);g.translate(width*.5,top);g.lineCap=g.lineJoin='round';
      paint(g);
      grain(g,objects.length*371+89);
      objects.push({canvas,u,v,x:X(u,v),y:Y(u,v),width,top,bottom,extent,kind,index});
    }
    for(const [u,v] of [[-660,741],[-267,823],[228,1360],[1013,824],[691,-394],[1080,132],[919,448]]){
      const dark=v>500;
      const canvas=dark?house(391,398,288,.51,false,false):house(382,408,278,1,true,true);
      objects.push({canvas,u,v,x:X(u,v),y:Y(u,v),width:828,top:736,bottom:300,extent:[196,199],kind:'house'});
    }
    // A little light behind the shutters gives the foreground roof a human scale.
    for(const v of [669,767]){
      card(-69,v,96,274,24,g=>surface(g,0,0,219,'side',()=>{
        rect(g,-30,-33,60,66,'#ffb759');
        for(let x=-30;x<=30;x+=10)rect(g,x-1.6,-33,3.2,66,'#59281e');
        for(let y=-33;y<=33;y+=17)rect(g,-30,y-1.6,60,3.2,'#43201a');
      }),null,'house');
      light(-69,v,219,82,.74);
    }
    for(const [u,v] of [[-715,389],[-525,389],[-335,389],[-145,389],[45,389],[235,389],[425,389]]){
      card(u,v,230,136,54,g=>railing(g,false),[95,4]);
    }
    for(const v of [-494,-304,-114,76,266])card(488,v,160,169,80,g=>railing(g,true),[4,95]);
    for(const [u,v,z] of [[443,-252,184],[431,51,164]]){
      card(u,v,89,239,39,g=>{
        post(g,0,0,0,z+33);
        lantern(g,0,-z,17,true,true);
      });
      light(u,v,z,254,.66);
    }
    for(const [i,[u,v]] of stalls.entries()){
      card(u,v,422,362,131,g=>stall(g,rnd,i===1),[122,91],'counter',i);
      card(u,v,422,362,18,g=>awning(g,rnd,i===1),[122,91],'stall',i);
      for(const sign of [-1,1]){
        const a=u+sign*101,b=v-97;
        if(sign>0)card(a,b,95,299,36,g=>{
          post(g,0,0,0,260,8);
          prism(g,13,0,257,38,7,5,'#c58148','#49291b','#edbd71');
          path(g,[22,-246,22,-236],'#663018',2);
          lantern(g,22,-220,11,true,true);
        });
        light(a+(sign>0?22:0),b,212,sign>0?280:216,sign>0?.83:.44);
      }
      const a=u+(i?-105:104),b=v+108;
      card(a,b,56,155,40,g=>lantern(g,0,-110,13,true,true));
      light(a,b,110,216,.52);
    }
    card(125,-57,156,119,51,g=>{
      crate(g,rnd,-26,0,0,61,39,0);crate(g,rnd,29,0,0,45,38,1);
    },[52,21]);
    card(-568,-51,196,160,91,g=>{
      crate(g,rnd,-40,0,0,48,41,0);tub(g,rnd,10,12,24,52);
      umbrella(g,rnd,-15,-67,58,1);
    },[66,22]);
    card(-458,-345,177,200,62,g=>{
      tub(g,rnd,26,10,31,53,true);
      tub(g,rnd,-27,-10,28,44,true);
      umbrella(g,rnd,5,-100,66,0);
    },[47,39]);
    card(367,-397,209,204,88,g=>{
      crate(g,rnd,29,-10,0,72,48,1);
      crate(g,rnd,-28,20,0,78,56,2);tub(g,rnd,-56,-19,30,65,true);
    },[75,44]);
    card(68,246,296,235,98,g=>{
      g.translate(-7,1);g.scale(1.115,1.06);
      pond(g,rnd);
    },[98,98],'pond');
    for(const [u,v,r,plant] of [[-354,-401,27,true],[307,-93,27,false],[-670,97,32,false],[360,208,37,true],[-194,289,29,true],
      [-640,-497,34,true],[-608,141,27,true],[315,-423,24,true]]){
      card(u,v,175,185,69,g=>tub(g,rnd,0,0,r,r*1.72,plant),[r*.71,r*.71]);
    }
    for(const [u,v] of [[-426,394],[433,378],[315,405],[485,129],[508,-87],[-762,-315],[494,-314],[-347,398],[229,413]]){
      card(u,v,225,230,48,g=>brush(g,rnd,0,0,74,128,1));
    }
    items.forEach(({u,v},i)=>{
      if(i<3)card(u,v,88,182,32,g=>lampstand(g,i),null,'lamp',i);
      else card(u,v,100,107,33,g=>{
        post(g,0,0,0,75,7);
        prism(g,0,0,33,69,7,43,'#814523','#48241d','#d78f47');
        surface(g,0,5,54,'front',()=>{
          rect(g,-30,-16,60,32,'#532c22');
          label(g,'荷灯',0,1,21,'#fdc57a',700,'center',printFont);
        });
      });
    });
    // The overlap order of solid footprints is fixed. The player can enter or
    // leave the gap between a roof and the props in front of it.
    objects.sort((a,b)=>a.y-b.y);
    // No lamp can reflect through a barrel, shop or roof. The silhouettes
    // are static, so punch them out of the street film only once.
    const film=wet.getContext('2d');
    film.globalCompositeOperation='destination-out';
    for(const o of objects)film.drawImage(o.canvas,o.x-o.width*.5,o.y-o.top,o.canvas.width/S,o.canvas.height/S);
    // Retain a single channel for the moving reflections. The blue film is
    // already cut to the street and only appears during a lightning strike.
    const rgba=film.getImageData(0,0,wet.width,wet.height).data;
    const gloss=new Uint8Array(wet.width*wet.height);
    for(let i=0;i<gloss.length;i++)gloss[i]=rgba[4*i+3];
    film.globalCompositeOperation='source-in';rect(film,-992,-696,1984,1392,'#83adc5');
    // Low-frequency turbulence in the illuminated spray. It drifts behind the
    // keeper, so the shoulder and hat still cut a sharp silhouette against it.
    const mist=sheet(main,177,116),fog=mist.getContext('2d');
    for(let i=0;i<42;i++){
      const angle=rnd()*tau,radius=Math.sqrt(rnd());
      const x=88+Math.cos(angle)*radius*57,y=58+Math.sin(angle)*radius*36;
      glow(fog,x,y,15+17*rnd(),9+12*rnd(),i%4?'#ff8b38':'#ffce60',.49);
    }
    // The illuminated mist around fixed eaves and windows changes much
    // more slowly than the hand lamp. Cache its spatial falloff in town space.
    const haze=sheet(main,950,750),air=haze.getContext('2d');
    air.scale(S/2,S/2);air.translate(1520,1200);air.globalCompositeOperation='screen';
    const shade=sheet(main,380,300),base=shade.getContext('2d');
    base.scale(S/5,S/5);base.translate(1520,1200);base.globalCompositeOperation='lighter';
    for(const L of lights){
      const {x,y,r,energy:q}=L;
      glow(base,x,y,r*1.16,r,'#ff8b42',q*.60);
      glow(air,x,y,r*1.38,r*1.21,'#ff5a18',q*.186);
      glow(air,x,y,r*.44,r*.41,'#ff6c20',q*.104);
      glow(air,x,y,32,31,'#ff9b37',q*.19);
      air.globalAlpha=q*.19;
      air.drawImage(mist,x-r*1.08,y-r*.79,r*2.15,r*1.28);
      air.globalAlpha=1;
    }
    // Skylight catches the pool rim and the water below the bronze fish.
    glow(base,X(68,246)-5,Y(68,246)-51,173,149,'#74acc7',.51);
    glow(base,X(68,246)-14,Y(68,246)-142,102,88,'#e0ad6c',.34);
    for(const [u,v] of stalls){
      const x=X(u-51,v+120),y=Y(u-51,v+120)-145;
      glow(base,x,y,172,140,'#ff8238',.36);
      glow(air,x,y,142,115,'#ff5c1e',.27);
      glow(air,x,y,76,58,'#ff8432',.53);
      glow(air,x,y,28,21,'#ffd472',.36);
    }
    const halo=sheet(main,286,258),g=halo.getContext('2d');
    g.translate(143,129);g.globalCompositeOperation='screen';
    glow(g,0,0,143,129,'#ff8432',.16);glow(g,0,0,43,43,'#ff8432',.073);
    // A long shower can put hundreds of rings on screen. Cache the twenty
    // pixel-sized radii for both a single ring and its double echo.
    const rings=sheet(main,600,32),ring=rings.getContext('2d');
    ring.scale(S,S);
    for(let i=0;i<20;i++){
      const x=(30*i+15)/S,r=i+1;
      for(const row of [8,24])oval(ring,x,row/S,r,r*.49,null,'#d9e8e4',1.65);
      oval(ring,x,24/S,r*.58,r*.29,null,'#cfbca3',1.5);
    }
    return {floor,wet,gloss,objects,lights,mist,haze,shade,halo,rings};
  }
  function pose(t){
    const dx=reduced?s.dx:Math.cos(s.facing),dy=reduced?s.dy:Math.sin(s.facing);
    const carry=clamp(2.2*dx+.64*dy,-1,1),sign=carry<0?-1:1;
    const run=reduced?0:s.pace,step=Math.sin(s.stride);
    const bob=run*(-4.1*Math.cos(2*s.stride-.28)+.7*Math.sin(4*s.stride))+.85*Math.sin(t*2.7);
    const reach=Math.sin(s.pose*Math.PI),z=bob-reach*2;
    const tilt=run*(.12*Math.abs(dx)+.052*step+.18*sign*s.bank);
    const lampX=Math.abs(carry)*(35+10*Math.abs(dx)+8*Math.sin(s.stride-.5)*run+3*reach);
    const lampY=-46+bob-z+(16-7*Math.abs(carry))*dy-29*reach+2.2*Math.sin(t*3.1);
    // Rotate the hand and its light together about the loaded hip.
    const x=sign*(lampX*Math.cos(tilt)-(lampY+36)*Math.sin(tilt));
    const y=z-36+lampX*Math.sin(tilt)+(lampY+36)*Math.cos(tilt);
    return {sign,run,step,reach,dx,dy,z,tilt,lampX,lampY,x:x*keeperScale,y:y*keeperScale};
  }
  function keeper(c,p,t){
    const {sign,run,step,reach,dx,dy,z,tilt,lampX,lampY}=p;
    const profile=Math.abs(dx),back=dy<-.39;
    const rim='#e5a84f',dark='#161828';
    c.save();c.scale(sign,1);
    // Hip, knee and toe are placed along the direction of travel. The raised leg
    // shortens before coming down. The cape trails the shoulder instead of the foot.
    for(const a of [-1,1]){
      const stride=step*a*24*run,up=Math.max(0,Math.cos(s.stride)*a)*14*run;
      const x=a*(9-profile*4)+stride*profile,y=stride*dy*.59-up;
      const leg=[a*6,-36+z,x*.53+3+up*.44,-16+z-up*.3,x,y-4];
      path(c,leg,dark,13);
      path(c,leg,'#624737',8);
      path(c,[x,y-13,x,y-4,x+4+3*profile,y-3],'#291d23',10);
      path(c,[x-4,y-10,x+4,y-10],'#b87739',3);
      path(c,[x+1,y-6,x+6,y-5],'#da8f45',1.8);
    }
    c.translate(0,z-36);c.rotate(tilt);c.translate(0,36);
    if(back)heldLight();
    const tail=-25+run*(-7-9*profile+7*Math.sin(s.stride-.89));
    const hem=-22-run*(3.6+4*Math.cos(s.stride-.6));
    const sleeve=-15-7*profile-13*run*step;
    path(c,[-12,-59,sleeve,-47+step*run*5,sleeve-1,-35+step*run*8],dark,13);
    path(c,[-12,-59,sleeve,-47+step*run*5,sleeve-1,-35+step*run*8],'#245367',8);
    oval(c,sleeve-1,-34+step*run*8,4,4,'#e69652');
    path(c,[0,-72,-17,-66,-23,-43,tail,hem,-9,-18,8,-17,25,-24,18,-57,8,-71],dark,4,'#174453');
    poly(c,'#20516b',-3,-67,-15,-61,-20,-41,tail+3,hem-2,-10,-20,-1,-43);
    poly(c,'#193042',-4,-67,6,-68,12,-32,23,-25,2,-19,-10,-22);
    poly(c,'#102530',-6,-62,-10,-22,-17,-20,-14,-42);
    path(c,[tail+3,hem-5,-12,-23,6,-22,23,-27],'#b78543',2.4);
    path(c,[14,-63,19,-47,24,-29],rim,2.4);
    if(back){
      path(c,[-12,-59,6,-61,14,-54,11,-32,-12,-32,-17,-41],dark,3,'#633522');
      rect(c,-12,-53,22,10,'#9a552e');rect(c,-4,-48,5,7,'#d7a455');
      rect(c,-10,-39,18,3,'#874924');
    }else{
      path(c,[-16,-60,2,-50,17,-40],'#422e23',6);
      path(c,[-14,-60,2,-51,17,-41],'#b98145',2.5);
      rect(c,-10,-46,6,6,'#e1a74e');
      path(c,[-19,-40,-11,-38,-12,-31,-19,-31],'#271c23',3,'#b66b28');
    }
    const scarf=tail-4+5*Math.sin(t*4.2);
    poly(c,'#a32a20',-10,-68,-28,-64,scarf-6,-56,scarf-11,-52,-31,-52,-16,-58);
    path(c,[-15,-61,-26,-55,scarf-7,-39,scarf-4,-34],'#b43223',6);
    path(c,[-21,-58,-31,-53,scarf-10,-54],'#f56429',2);
    oval(c,0,-66,21,11,'#aa271c','#401920',2);
    path(c,[-13,-64,3,-61,18,-66],'#fa6031',3);
    const x=profile*6+run*2;
    oval(c,x,-80,20,19,'#201721');
    if(back&&dy>-.8){
      const offset=12+(-dy-.39)*9;
      oval(c,x+offset-3,-77,17-offset*.55,9,'#b56337');
      oval(c,x+offset-10,-75,3.8,5,'#d98747');
      rect(c,x+offset-10,-72,2,4,'#ffc16b');
      path(c,[x+17,-79,x+18,-74,x+15,-71],'#f6bb6d',1.8);
    }else if(!back){
      oval(c,x+3,-78,15.2,12.5,'#c9793e');
      poly(c,'#f1a654',x+3,-84,x+16,-83,x+16,-75,x+10,-67,x,-70);
      oval(c,x-12,-76,4,5,'#a45a31');rect(c,x-12,-73,3,5,'#ffb44c');
      for(const q of [-1,1]){
        if(q===1&&profile>.93)continue;
        const a=x+2+q*(7-2.6*profile)+6*profile;
        rect(c,a-1.8,-80,3.8,5.4,'#24151b');rect(c,a,-80,1.8,2,'#fff6b8');
      }
      rect(c,x+12,-73,4,2,'#d9633b');
      poly(c,'#271d24',x-17,-89,x+3,-86,x-4,-80,x-5,-83,x-10,-74,x-13,-67,x-15,-80);
    }
    // A rain-shedding woven hat, with a red cord and a little gold ginkgo brooch.
    c.save();c.translate(x*.55,-88+3*dy);c.rotate(-.085+step*run*.072+reach*.12-tilt*.46);
    oval(c,0,1,36,9.5,'#311f1d','#221821',2);
    poly(c,'#794326',-36,0,-23,-9,-8,-21,3,-23,16,-14,35,-1,30,4,4,8,-19,6);
    poly(c,'#ab692e',-16,-11,0,-24,12,-18,31,-4,25,3,7,5);
    for(let i=0;i<13;i++){
      const a=i/12*Math.PI;
      path(c,[0,-22,Math.cos(a)*34,Math.sin(a)*7],i%2?'#59291681':'#f3bf607d',1.8);
    }
    path(c,[-36,0,-24,5,-4,8,17,7,33,3,36,-1],'#ffca66',3);
    oval(c,1,-22,7,4,'#5b3324');rect(c,-1,-27,4,6,'#f6c164');
    path(c,[-14,-15,3,-12,16,-15],'#ae2b1d',4);
    poly(c,'#ffc766',-22,-7,-28,-12,-24,-15,-18,-10,-18,-16,-13,-14,-15,-8);
    c.restore();
    if(!back)heldLight();
    function heldLight(){
      const arm=[11,-57,23,-48-reach*15,lampX-5,lampY-17];
      path(c,arm,dark,14);path(c,arm,'#193747',10);
      path(c,[20,-54-reach*16,lampX-6,lampY-21],'#e8a451',2.4);
      oval(c,lampX-5,lampY-18,5,5,'#f1ab61');
      path(c,[lampX-7,lampY-10,lampX-3,lampY-22,lampX+3,lampY-21,lampX+7,lampY-10],'#b8722c',2);
      lantern(c,lampX,lampY,10,true,false);
    }
    c.restore();
  }
  function kitten(c,t){
    const phase=t*12,walk=s.petWalk&&!reduced?1:0;
    c.save();c.translate(X(s.petU,s.petV),Y(s.petU,s.petV));c.scale(s.petX||1,1);
    const color='#df782e',light='#ffd798',dark='#5a2c20';
    oval(c,0,1,22,7,'#120d187a');
    for(let j=0;j<4;j++){
      const a=j<2?-1:1,b=j%2?1:-1,z=Math.sin(phase)*a*b*5*walk;
      path(c,[a*10,-13,a*10+z,-4-Math.max(0,z)],dark,5);
      rect(c,a*10+z-2,-4-Math.max(0,z),5,4,light);
    }
    const dy=2*Math.sin(t*4.4);
    path(c,[-12,-14,-19,-19,-24,-28+dy,-21,-32+dy],dark,7);
    path(c,[-12,-14,-19,-19,-24,-28+dy,-21,-32+dy],color,5);
    path(c,[-24,-28+dy,-21,-32+dy],light,5);
    oval(c,0,-14,17,9,color,dark,2);
    for(let i=0;i<3;i++)rect(c,-11+i*6,-21,3,6,'#a34c22');
    c.translate(12,-22+Math.sin(phase*2)*walk);
    poly(c,dark,-10,0,-9,-12,-1,-7,8,-13,10,1);
    oval(c,0,1,10,8,color,dark,1.5);
    oval(c,3,4,6,4,light);
    rect(c,-2,0,2.5,3,'#251422');rect(c,6,0,2.5,3,'#251422');
    c.restore();
  }
  // Rain density is independent of the display resolution. The drops drift through
  // world-space light pools, including the hand lamp when it changes direction.
  const rng=random(84201),drops=Array.from({length:1840},()=>({
    x:rng()*1600,y:rng()*1280,z:rng(),a:rng(),b:rng(),p:rng()*tau
  }));
  // The travelling gold reflection and the streaks land on a single additive
  // layer. Read the cached wetness channel, never pixels from a live frame.
  function reflections(lights,t,tx,ty){
    const {width:W,height:H,data}=rainFilm;
    const {wet,gloss}=art,mw=wet.width,mh=wet.height;
    const ox=mw/2-tx,oy=mh/2-ty;
    const px=X(s.u,s.v)*S+tx,py=Y(s.u,s.v)*S+ty;
    const ax=X(s.petU,s.petV)*S+tx,ay=Y(s.petU,s.petV)*S+ty;
    for(const L of lights){
      const x=L.x*S+tx,y=(L.ground+Math.min(126,(L.ground-L.y)*.71))*S+ty;
      if(x<-126||x>W+126||y<-87||y>H+87)continue;
      const end=Math.min(H,mh-oy,y+87);
      for(let j=Math.max(0,-oy,Math.ceil(y-87));j<end;j++){
        const dy=(j-y)/87,ty2=1-dy*dy;
        const wave=Math.sin(t*5+(j+oy)*.63)+.5*Math.sin(t*3-(j+oy)*1.13);
        const mid=x+wave*(2.5+dy*1.8),r=115*Math.sqrt(ty2);
        const edge=Math.min(W,mw-ox,mid+r),q=L.energy*(.635+.15*wave);
        const hide=j>py-89&&j<py+7,cat=s.lit[0]&&j>ay-21&&j<ay+2;
        const shadow=hide?Math.pow((j-py+42)/49,2):1;
        const pet=cat?Math.pow((j-ay+10)/13,2):1;
        for(let i=Math.max(0,-ox,Math.ceil(mid-r));i<edge;i++){
          let mask=gloss[(j+oy)*mw+i+ox];
          if(!mask)continue;
          if(hide&&Math.abs(i-px)<30)mask*=clamp((shadow+(i-px)*(i-px)/900-.67)*2.25,0,1);
          if(cat&&Math.abs(i-ax)<18)mask*=clamp((pet+(i-ax)*(i-ax)/324-.74)*2.8,0,1);
          const dx=(i-mid)/115;
          const beam=ty2-dx*dx;
          const core=Math.max(0,1-7*dx*dx-2*dy*dy);
          const light=mask*q*beam*beam;
          const k=(j*W+i)*4;
          data[k]+=light*(.74+.34*core);data[k+1]+=light*(.22+.56*core*core);
          data[k+2]+=light*(.075+.24*core*core);data[k+3]=255;
        }
      }
    }
  }
  function streetRain(c,t){
    c.save();
    for(let i=0;i<792;i++){
      const d=drops[i],k=(d.a+t*(.74+d.b*.65))%1;
      const x=d.x*1.21-968,y=d.y*1.06-678;
      if(k>.66||Math.abs(x-s.camX)>w/(zoom*2)+42||Math.abs(y-s.camY)>h/(zoom*2)+106)continue;
      c.globalAlpha=.87-k*1.23;
      const slot=Math.round(k*(8+d.z*21));
      c.drawImage(art.rings,30*slot,k>=.17&&d.b>.64?16:0,30,16,x-15/S,y-8/S,30/S,16/S);
      if(k<.17){
        const p=k/.17,h=(2+d.b*9)*p*(1-p)*4;
        rect(c,x-1,y-h,2.1,3.8,'#e6f4f3');
        rect(c,x+3.1*p,y-h*.51,2,2.3,'#f3d9b8');
      }
    }
    for(const f of ripples){
      const k=(s.time-f.born)/.62;
      c.globalAlpha=.91*(1-k);
      oval(c,f.x,f.y,9+k*26,4+k*16,null,'#ffe2a5',2.4);
      oval(c,f.x,f.y,5+k*18,3+k*11,null,'#d0a570',1.6);
      for(let j=0;j<11;j++){
        const d=drops[j],rise=(k-.5)*60;
        const x=f.x+Math.cos(d.p)*k*(31+d.z*23);
        const y=f.y+Math.sin(d.p)*k*22+(rise*rise/29-33)*(.52+d.a*.69);
        rect(c,x,y,2.1,3+d.b*3,j%3?'#ffdea4':'#c6ebef');
      }
    }
    c.restore();
  }
  // The translucent sheet of rain shares one additive pass. Sample a drop at
  // each scanline, spreading its energy between adjacent columns. This keeps
  // the head sharp even at low speed without stroking thousands of paths.
  const rainColors=[[116,140,190],[180,138,113],[220,140,97],[248,166,83],[255,188,101],[255,219,149]];
  const rainIntensity=[.12,.18,.26,.38,.50,.65];
  function rainVeil(c,t,lights,tx,ty){
    const {width:W,height:H,data}=rainFilm;
    data.fill(0);
    reflections(lights,t,tx,ty);
    const wind=.54+.085*Math.sin(t*1.35)+s.gust*.055;
    const waveX=s.camX-930*(s.time%16.4-5.86);
    const spanX=w/zoom+130,spanY=h/zoom+140;
    const ox=s.camX-spanX*.5,oy=s.camY-spanY*.56;
    const count=small?990:1810,drift=.54*t-.063*Math.cos(t*1.35);
    for(let i=0;i<count;i++){
      const d=drops[i],v=247+759*d.z*d.z;
      const x=(d.x/1600-.5)*spanX-v*drift+13*Math.sin(d.p+t);
      const y=(d.y/1280-.5)*spanY+t*v;
      const a=ox+(x-ox-spanX*Math.floor((x-ox)/spanX)),b=oy+(y-oy-spanY*Math.floor((y-oy)/spanY));
      const left=a*S+tx,top=b*S+ty;
      if(left<-3||left>W+23||top>H||top<-28)continue;
      const across=(a-waveX)*.0023+(b-s.camY)*.00074;
      let q=s.gust*Math.max(0,1-across*across)*.97;
      for(const L of lights){
        const dx=L.x-a,dy=L.y-b;
        const near=1-(dx*dx+dy*dy)/(L.r*L.r*1.03);
        if(near>0)q+=near*near*L.energy;
      }
      const n=d.z<.48?0:d.z<.86?1:2;
      const k=clamp(Math.floor(q*5.4*(.36+d.b)+d.a*.84),0,5);
      const color=rainColors[k];
      const strength=(rainIntensity[k]+s.flash*(k<2?.118:.035))*(.68+.21*n);
      const len=S*(3+29*d.z*d.z*d.z)*(.71+d.a*.58)*(1+s.gust*.08);
      const angle=wind+.18*(d.b-.5),bottom=top+len;
      const width=n===0?.77:n===1?1.16:1.78;
      for(let j=Math.max(0,Math.floor(top));j<Math.min(H,bottom+1);j++){
        const dy=j+.5-top,u=left-angle*dy;
        const tip=clamp(dy/len,0,1);
        const energy=strength*(.22+.91*tip)*clamp(Math.min(dy+1,bottom-j+.5),0,1);
        const m=Math.floor(u);
        for(let l=m-1;l<=m+1;l++){
          if(l<0||l>=W)continue;
          const weight=clamp((width+1)*.5-Math.abs(l+.5-u),0,width<1?width:1);
          if(!weight)continue;
          const pos=(j*W+l)*4,e=energy*weight;
          data[pos]+=color[0]*e;data[pos+1]+=color[1]*e;data[pos+2]+=color[2]*e;
          data[pos+3]=255;
        }
      }
    }
    spray.putImageData(rainFilm,0,0);
    c.save();c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='lighter';
    c.drawImage(spray.canvas,0,0);c.restore();
  }
  function roofDrops(c,t,i){
    for(let j=0;j<8;j++){
      const a=mix(roofLeft(i),133,j/7),x=X(a,121),y=Y(a,121)-139;
      const p=(t*1.85+j*.323)%1;
      if(j%3!==1)path(c,[x,y,x-.6,y+50+36*Math.sin(j+t*4),x-2,y+119],'#f9d19949',1.3);
      rect(c,x-3*p,y+p*139,1.9,6.6,'#ffd9a3a8');
      if(p>.7)oval(c,x-3,y+141,3+(p-.7)*25,2+(p-.7)*12,null,'#f8da9c9e',1.3);
    }
  }
  function pondMotion(c,t){
    c.translate(-7,1);c.scale(1.115,1.06);
    for(let j=0;j<13;j++){
      const d=drops[j],p=(t*.82+d.a)%1;
      const x=Math.cos(d.p)*69,y=-33+Math.sin(d.p)*41;
      if(Math.abs(x)<32&&y<-37)continue;
      rect(c,x-3+Math.sin(t*2+d.p)*3,y,4+7*d.b,2,p<.36?'#bee0d39a':'#86b4c680');
      if(j%3===0)oval(c,x,y,2+9*p,1+5*p,null,'#b5ced588',1.5);
    }
    for(let j=0;j<3;j++){
      const p=(t*1.9+j/3)%1;
      rect(c,24+26*p,-144+14*p+112*p*p,2+p,6+6*p,'#dbe9d2dc');
      oval(c,49,-18,3+13*p,2+7*p,null,'#c7e9efbd',1.7);
      rect(c,48+13*p,-20-33*p*(1-p),2.3,3.8,'#def6fbd4');
    }
    path(c,[24,-144,31,-132,38,-110,45,-65,49,-21],'#add6d992',4);
    path(c,[25,-144,31,-136,36,-124,43,-88,49,-43],'#deeeeaab',1.8);
    if(!s.launched)return;
    for(let j=0;j<5;j++){
      const elapsed=Math.max(0,s.release-j*.22);
      if(!elapsed)continue;
      const a=.56+j*tau/5+t*.13,open=clamp(elapsed/.55,0,1);
      const x=mix(-54,Math.cos(a)*60,open),y=mix(-79,-29+Math.sin(a)*31,open);
      glow(c,x,y,40,25,'#ff7b32',.74);oval(c,x,y+3,17,5,'#ffb04e');
      for(const side of [-1,1])poly(c,'#ee6d35',x,y+5,x-8*side,y-9,x-16*side,y-3,x-12*side,y+3);
      oval(c,x,y-1,8,6,'#ffd96c');oval(c,x,y-6,3,7,'#ffffcd');
    }
  }
  function fixture(c,obj,t){
    if(obj.kind==='stall'){
      roofDrops(c,t,obj.index);
      if(obj.index===0){
        for(let i=0;i<8;i++){
          const k=(t*.62+i/8)%1;
          const x=-107+Math.sin(k*9+t)*8-k*16;
          glow(c,x,-72-k*65,9+k*17,15+k*10,'#ffe49e',.25*(1-k));
        }
      }
    }else if(obj.kind==='pond')pondMotion(c,t);
    else if(obj.kind==='lamp'){
      const i=obj.index,y=-items[i].z;
      if(s.lit[i]){
        c.save();c.globalAlpha*=ignition(i);lantern(c,0,y,19);c.restore();
        if(s.last===i&&s.charge>0){
          const k=clamp(1.16-1.37*s.charge,0,1);
          if(k>0)for(let j=0;j<18;j++){
            const d=drops[j],r=14+k*(30+62*d.z);
            rect(c,Math.cos(d.p)*r,y+Math.sin(d.p)*r-r*.5,1+3*(1-k),2+3*(1-k),'#ffe58f');
          }
        }
      }else{
        const h=y-2+Math.sin(t*3)*1.5;
        path(c,[0,h-11,7,h,0,h+11,-7,h,0,h-11],'#ffe294',2,'#6b351e');
        rect(c,-2,h-2,4,4,'#fff6b8');
      }
    }
  }
  function ignition(i){
    return s.last===i?clamp(.24+(1-s.charge)*2.82,0,1):1;
  }
  function lampDetail(c,x,y,hx,hy,t,opacity){
    const i=s.near,lit=s.lit[i],flame=lit?ignition(i):0;
    c.save();c.globalAlpha=opacity;
    if(!lit){
      // A dark enamel lozenge keeps the empty lamp legible even beside a flame.
      const k=1.2*Math.sin(t*3.6);
      path(c,[x,y-16-k,x+12,y,x,y+16+k,x-12,y,x,y-16-k],'#311913',5,'#402119');
      path(c,[x,y-14-k,x+10,y,x,y+14+k,x-10,y,x,y-14-k],'#ffe490',2.6);
      oval(c,x,y,2.4,3.8,'#ffe6a4');
    }
    if(lit){
      c.globalAlpha=flame*opacity*.85;
      lantern(c,x,y,19,true,false);
      oval(c,x,y,19,21.5,null,'#913417',1.8);
      for(const q of [-1,1])path(c,[x+q*7,y-19,x+q*12,y-10,x+q*13,y+4,x+q*7,y+20],'#be4d247c',1.7);
      if(s.last===i&&s.charge>.7){
        const m=clamp((1-s.charge)/.30,0,1);
        for(let j=4;j>=0;j--){
          const a=Math.max(0,m-j*.046),u=mix(hx,x,a),v=mix(hy,y,a)-22*Math.sin(a*Math.PI);
          c.globalAlpha=opacity*(1-j*.16);
          oval(c,u,v,j===0?4:2.5,j===0?5:3,'#fff6b8','#ef7527',1.2);
        }
      }
    }
    c.restore();
  }
  function mood(c,t,lights,tx,ty){
    const map=lightmap.getContext('2d'),flash=s.flash;
    const d=S/5;
    map.setTransform(1,0,0,1,0,0);map.globalCompositeOperation='source-over';
    rect(map,0,0,lightmap.width,lightmap.height,'rgb('+(26+31*flash)+','+(29+53*flash)+','+(42+85*flash)+')');
    map.setTransform(d,0,0,d,tx/5,ty/5);
    map.globalCompositeOperation='lighter';
    map.globalAlpha=1-.25*flash;
    map.drawImage(art.shade,-1520,-1200,3040,2400);
    map.globalAlpha=1;
    if(flash>.004){
      glow(map,s.camX-225,s.camY-103,798,760,'#78abe9',.33*flash);
      glow(map,s.camX+465,s.camY+182,511,394,'#6da4da',.37*flash);
    }
    for(const L of lights){
      if(!L.hue)continue;
      const strength=L.energy*(.923+.015*Math.sin(t*5+L.x));
      glow(map,L.x,L.y,L.r*1.16,L.r,'#ffb758',strength*.62);
    }
    c.save();c.setTransform(1,0,0,1,0,0);
    c.imageSmoothingEnabled=true;c.globalCompositeOperation='multiply';
    c.drawImage(lightmap,0,0,lightmap.width*5,lightmap.height*5);
    c.restore();
    // Mist is broad and soft. Compose it at one third the street sampling
    // resolution, then screen it across the scene in a single pass.
    const g=bloom.getContext('2d');
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,bloom.width,bloom.height);
    g.setTransform(S/3,0,0,S/3,tx/3,ty/3);
    g.globalCompositeOperation='screen';
    g.globalAlpha=.94+.043*Math.sin(t*2.3)+.007*Math.cos(t*10)-.22*flash;
    g.drawImage(art.haze,-1520,-1200,3040,2400);
    g.globalAlpha=1;
    for(const L of lights){
      if(!L.hue)continue;
      const intensity=L.energy*(.91+.04*Math.sin(t*6+L.x)+.02*Math.sin(t*10+L.y));
      const w=L.r*1.34,h=L.r*1.23;
      g.globalAlpha=Math.min(1,intensity);
      g.drawImage(art.halo,L.x-w,L.y-h,2*w,2*h);
      g.globalAlpha=1;
      glow(g,L.x,L.y,29,30,'#ffd577',intensity*.17*(L.exposure??1));
    }
    const hand=lights[lights.length-1];
    glow(g,hand.x,hand.y,49,53,'#ffac34',.39*hand.exposure);
    glow(g,hand.x,hand.y,12,16,'#fff095',.67*hand.exposure);
    // Warm shafts catch in the spray, shivering gently downwind of the travelling lamp.
    const haze=.95+.26*Math.cos((t-6)*1.3);
    glow(g,hand.x-23,hand.y-44,348,268,'#ffb44c',.075*haze);
    g.globalAlpha=(.183+.14*s.gust)*haze;
    g.drawImage(art.mist,hand.x-297+47*Math.sin(t*.79),hand.y-278+17*Math.cos(t*.98),543,380);
    g.globalAlpha=1;
    if(flash>.004){
      g.globalAlpha=flash*.015;
      rect(g,s.camX-w/zoom,s.camY-h/zoom,2*w/zoom,2*h/zoom,'#beebff');
    }
    c.save();c.setTransform(1,0,0,1,0,0);
    c.imageSmoothingEnabled=true;c.globalCompositeOperation='screen';
    c.drawImage(bloom,0,0,bloom.width*3,bloom.height*3);
    c.restore();
  }
  function actionText(){
    if(s.launched)return '再巡一趟';
    const i=guide();
    if(s.near===i)return i===3?(s.goal===3?'放荷灯':'查看灯位'):'点亮'+items[i].name+'灯';
    return (s.target===i&&s.walk.length?'走向':'前往')+items[i].name;
  }
  function hint(){
    if(s.notice>0)return s.note;
    return s.near===3&&s.goal!==3&&!s.warned?'还缺 '+s.lit.filter(x=>!x).length+' 盏灯':'';
  }
  function hud(c,t){
    const {action,undo}=controls();
    const [x,y]=action,rad=small?19:23;
    const message=actionText(),fs=small?17:23;
    const width=fs*message.length+(small?66:92);
    c.save();
    // Three tiny lanterns are both the quest tally and a preview of the warm/cold state.
    for(let i=0;i<3;i++){
      const a=(small?28:40)+i*(small?29:38),b=small?31:40;
      path(c,[a,0,a,b-10],'#2b1721',2);
      if(s.lit[i])glow(c,a,b,28,30,'#ffb03d',.7);
      lantern(c,a,b,small?9:12,s.lit[i]);
    }
    const [u,v]=undo;
    if(history.length){
      oval(c,u,v,rad,rad,'#1a1114c2','#f4c98b7d',1.6);
      c.beginPath();c.arc(u,v+1,rad*.48,-2.62,1.97);
      c.strokeStyle='#ffdc9b';c.lineWidth=2.2;c.stroke();
      path(c,[u-rad*.53,v-rad*.54,u-rad*.52,v-rad*.06,u-rad*.01,v-rad*.12],'#ffe2ac',2.2);
    }
    const a=guide(),near=a===s.near||s.launched;
    const source=near?'#fff1c8':'#e9d8b7';
    const corner=x-width/2;
    box(c,corner,y-rad-3,width,rad*2+6,rad+3,'#140f12ca','#f7c88555',1.2);
    let pos=corner+(small?22:31);
    if(near){
      if(small){
        path(c,[pos,y-9,pos+7,y,pos,y+9,pos-7,y,pos,y-9],'#ffd789',1.8);
        oval(c,pos,y,2,2,'#ffd978');
      }else{
        box(c,pos-14,y-14,28,28,6,'#ffe9bd');
        label(c,s.launched?'↵':'E',pos,y+1,18,'#3b2619',700,'center');
      }
    }else{
      const k=items[a];
      c.save();c.translate(pos,y);c.rotate(Math.atan2(Y(k.u-s.u,k.v-s.v),X(k.u-s.u,k.v-s.v)));
      poly(c,'#f9c571',12,0,-8,-8,-3,0,-8,8);
      c.restore();
    }
    label(c,message,x+(small?13:18),y+1,fs,source,600,'center');
    const info=hint();
    if(info){
      const size=small?16:21;
      label(c,info,x+1,y-rad-27,size,'#110e18',600,'center');
      label(c,info,x,y-rad-29,size,'#ffe1a0',600,'center');
    }
    if(press?.drag){
      const dx=press.x-press.x0,dy=press.y-press.y0,d=Math.max(1,Math.hypot(dx,dy)/46);
      oval(c,press.x0,press.y0,48,48,'#150f1644','#ffdc9b84',1.8);
      oval(c,press.x0+dx/d,press.y0+dy/d,14,14,'#ffdda086','#ffedcd',1.3);
    }
    c.restore();
  }
  function draw(main){
    if(!art){
      art=rain.scenery?.deref();
      if(!art){
        art=town(main);
        // Replay jumps can reuse immutable scenery, without pinning a full map after leaving.
        if(typeof WeakRef!=='undefined')rain.scenery=new WeakRef(art);
      }
    }
    if(!buffer){
      buffer=sheet(main,w*S/zoom,h*S/zoom);
      front=sheet(main,buffer.width,buffer.height);
      lightmap=sheet(main,buffer.width/5,buffer.height/5);
      bloom=sheet(main,buffer.width/3,buffer.height/3);
      spray=sheet(main,buffer.width,buffer.height).getContext('2d',{alpha:false});
      rainFilm=spray.createImageData(buffer.width,buffer.height);
      vignette=sheet(main,buffer.width,buffer.height);
      const edge=vignette.getContext('2d'),cx=buffer.width/2,cy=buffer.height/2;
      edge.translate(cx,cy);edge.scale(cx,cy);
      const shade=edge.createRadialGradient(0,.01,.46,0,.01,1.51);
      shade.addColorStop(0,'#04051400');shade.addColorStop(.59,'#05081333');shade.addColorStop(1,'#03081b9d');
      rect(edge,-1,-1,2,2,shade);
    }
    const c=buffer.getContext('2d'),f=front.getContext('2d');
    const t=reduced?0:s.time;
    const tx=Math.round((ox/zoom-s.camX)*S),ty=Math.round((oy/zoom-s.camY)*S);
    const px=X(s.u,s.v),py=Y(s.u,s.v),p=pose(t);
    const hx=px+p.x,hy=py+p.y;
    const onScreen=(x,y,r)=>Math.abs(x-s.camX)<w/(zoom*2)+r&&Math.abs(y-s.camY)<h/(zoom*2)+r+65;
    const lights=art.lights.filter(L=>onScreen(L.x,L.y,L.r));
    for(let i=0;i<3;i++)if(s.lit[i]){
      const {u,v,z}=items[i];
      const energy=.67*ignition(i);
      lights.push({x:X(u,v),y:Y(u,v)-z,ground:Y(u,v),r:245,energy,hue:1});
    }
    if(s.launched)lights.push({x:X(68,246),y:Y(68,246)-36,ground:Y(68,246),r:220,energy:.66,hue:1});
    let exposure=p.dy<-.39?clamp((Math.abs(p.x)-14)/18,0,1):1;
    if(s.occluder>=0)exposure*=1-clamp(.52-eave(s.occluder,p.x,-p.y)/27,0,1)*(1-s.cover);
    lights.push({x:hx,y:hy,ground:py+2,r:250,energy:1.02-.21*s.cover,hue:1,exposure});
    for(const g of [c,f]){
      g.setTransform(1,0,0,1,0,0);
      g.clearRect(0,0,buffer.width,buffer.height);
      g.setTransform(S,0,0,S,tx,ty);g.imageSmoothingEnabled=false;
      g.lineJoin=g.lineCap='round';
    }
    c.drawImage(art.floor,-1520,-1200,3040,2400);
    if(s.flash>.004){
      c.save();c.globalAlpha=.54*Math.sqrt(s.flash);
      c.drawImage(art.wet,-992,-696,1984,1392);c.restore();
    }
    streetRain(c,t);
    if(s.walk.length){
      const [u,v]=s.walk[s.walk.length-1],x=X(u,v),y=Y(u,v);
      const q=21+3*Math.sin(t*5);
      oval(c,x,y,q,q*pitch,'#ffd58120','#ffe492',2.5);
      oval(c,x,y,5,3,'#ffe7a7');
    }
    const roofs=[],left=-tx/S,top=-ty/S,right=(buffer.width-tx)/S,bottom=(buffer.height-ty)/S;
    for(const o of art.objects){
      const margin=o.kind==='lamp'?112:o.width*.5;
      if(o.x+margin<left||o.x-margin>right||o.y-o.top>bottom||o.y+Math.max(o.bottom,112)<top)continue;
      const inFront=o.extent?s.u<o.u+o.extent[0]&&s.v<o.v+o.extent[1]:o.y>py;
      if(inFront&&o.kind==='house'){roofs.push(o);continue;}
      const g=inFront?f:c;
      g.save();g.translate(o.x,o.y);
      if(inFront&&o.index===s.occluder&&(o.kind==='stall'||o.kind==='counter')){
        const k=s.cover*s.cover*(3-2*s.cover);
        g.globalAlpha=1-(o.kind==='stall'?.76:.36)*k;
      }
      g.drawImage(o.canvas,-o.width*.5,-o.top,o.canvas.width/S,o.canvas.height/S);
      if(o.kind)fixture(g,o,t);
      g.restore();
    }
    c.save();c.globalCompositeOperation='screen';
    for(const L of lights){
      if(!L.hue)continue;
      const hand=L===lights[lights.length-1];
      const phase=t*.89+(hand?0:L.x*.03);
      const r=L.r*(hand?1.26:1.04);
      c.globalAlpha=L.energy*(hand?.63:.26);
      c.drawImage(art.mist,L.x-r+45*Math.cos(phase*.71),L.y-r*.72+17*Math.sin(phase),r*2,r*1.12);
    }
    c.globalAlpha=1-.32*s.cover;
    glow(c,hx,hy-8,233,167,'#ff9730',.26);
    glow(c,hx,hy-37,115,131,'#ffcc6d',.19);
    c.restore();
    if(s.lit[0]&&trail.length>6)kitten(c,t);
    c.save();c.translate(px,py);c.scale(keeperScale,keeperScale);
    glow(c,-p.sign*17,2,79,29,'#090918',.86);
    oval(c,0,1,31,11,'#1d1118a8');
    keeper(c,p,t);
    c.restore();
    // Low foreground props have their own small cutaway. Never punch a
    // circular hole through the edge of an awning.
    if(s.occluder<0||s.cover>0){
      f.save();f.globalCompositeOperation='destination-out';
      if(s.occluder>=0)f.globalAlpha=s.cover*s.cover*.89;
      const mask=f.createRadialGradient(px,py-90,18,px,py-90,92);
      mask.addColorStop(0,'#000000f6');mask.addColorStop(.51,'#000000cf');mask.addColorStop(1,'#00000000');
      rect(f,px-93,py-183,186,186,mask);f.restore();
    }
    c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(front,0,0);c.restore();
    if(roofs.length){
      // A house roof can hide the entire street. Open a wider sight line on
      // this layer only, leaving the closer railings, trees and stalls intact.
      f.save();f.setTransform(1,0,0,1,0,0);f.clearRect(0,0,buffer.width,buffer.height);f.restore();
      for(const o of roofs)f.drawImage(o.canvas,o.x-o.width*.5,o.y-o.top,o.canvas.width/S,o.canvas.height/S);
      f.save();f.globalCompositeOperation='destination-out';
      const aperture=f.createRadialGradient(px,py-41,74,px,py-41,245);
      aperture.addColorStop(0,'#000');aperture.addColorStop(.5,'#000000b5');aperture.addColorStop(1,'#00000000');
      rect(f,px-248,py-289,496,496,aperture);f.restore();
      c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(front,0,0);c.restore();
    }
    mood(c,t,lights,tx,ty);
    rainVeil(c,t,lights,tx,ty);
    if(s.near>=0&&s.near<3){
      const {u,v,z}=items[s.near],x=X(u,v),y=Y(u,v)-z;
      const near=clamp((106-Math.hypot(u-s.u,v-s.v))/16,0,1);
      const clearOfHat=clamp((Math.hypot(x-px,y-py+92)-30)/26,0,1);
      lampDetail(c,x,y,hx,hy,t,near*clearOfHat);
    }
    c.save();c.setTransform(1,0,0,1,0,0);
    c.drawImage(vignette,0,0);
    c.restore();
    main.save();main.imageSmoothingEnabled=false;
    main.drawImage(buffer,0,0,w,h);
    hud(main,t);
    main.restore();
  }
  function describe(){
    const info=hint();
    return '雨巷灯市，已点亮'+s.lit.filter(Boolean).length+'盏。'+(info?info+'。':'')+
      (s.launched?(s.note?'':'荷灯已入水。'):s.near>=0?'身旁是'+items[s.near].name+'。':'')+actionText()+'。';
  }
  function replay(frame){
    function tap([x,y]){down({x,y,id:1});up({x,y,id:1});}
    if(frame===45||frame===176||frame===478||frame===682||frame===948)key('e');
    if(frame===109)tap(controls().lamps[3]);
    if(frame===316)tap(stage(-240,20));
    if(frame===385)tap(controls().action);
    if(frame===522)tap(controls().action);
    if(frame===714)tap(stage(-38,-332));
    if(frame===764)tap(controls().action);
    return frame>=1050;
  }
  reset();resize(1280);
  return {get w(){return w;},get h(){return h;},state:s,resize,draw,describe,down,move,up,
    key,release,blur:stop,tick,replay,stage,controls};
}
