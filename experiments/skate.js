// 风轮快递 · 一块板、一封信。沿路里程 d 和横向偏移 x 也是轨道、轮轴和镜头的坐标。
function skate(store,reduced=false){
  const PI=Math.PI, sin=Math.sin, cos=Math.cos, abs=Math.abs;
  const unit=t=>clamp(t,0,1);
  function ease(t){t=unit(t);return t*t*(3-2*t);}
  const raw=(t,a,b)=>unit((t-a)/(b-a)),smooth=(t,a,b)=>ease((t-a)/(b-a));
  const lane=2.1,goal=322,gravity=17.6,turnSec=.57;
  // 轨道的第一、末横坐标略有差异。磨轨时前后轴各自采样切线。
  const rails=[[19,52,0,.32],[92,124,-2.14,-1.92],[165,204,2.1,2.29],[226,262,-2.21,-1.98]];
  const ramps=[[59,65.5,.28,3.55],[133,140,-.9,3.7],[273,280,-1,3.8]];
  const blocks=[[78,.56,2.45],[111,1.36,2.8],[154,-1.65,2.6],[181,-.59,2.8],[233,.22,2.84],[293,-.8,2.65]];
  const gates=[86,128,209,267], railTop=.74, rampTop=.62;
  const truckZ=.452,wheelX=.226,wheelR=.069,wheelWidth=.09,footDepth=.52;
  const halfBoard=wheelX+wheelWidth*.5;
  // 金坡落点前留出一段接板轨。两轴先落在这段上，再过原来的锁轨计分线。
  const rightRail=rails[2],leadStart=rightRail[0]-3,rightEnd=rightRail[1],leftEntry=rails[3][0];
  const axleY=.091,axleRadius=.026,deckY=.16,contactY=deckY-axleY-axleRadius;
  const [forkEnd,forkX,forkWidth]=blocks[4],forkRight=forkX+forkWidth/2+halfBoard;
  const az=d=>-Math.atan(.3654*cos(.042*d+1.12)+.1875*cos(.075*d-1.42));
  const grade=d=>Math.atan((-.10034*sin(.058*d+.35)-.0539*sin(.11*d+.84))*cos(az(d)));
  // d 取世界纵向进度。把轮轴到墩脚的斜距投回纵向，标线和判定共用一个前缘。
  const reach=d=>(truckZ+wheelR+footDepth)*cos(az(d))*cos(grade(d));
  // 从右轨出口斜切到下一条左轨，路面的方向标与菱晶共用落点。
  const crossing=[[208,1.71,1.19],[214.35,.36,.64],[218.7,-.64,.64],[leftEntry,rails[3][2],railTop+.64]];
  const gems=crossing.slice(0,-1).map(([d,x,y])=>({d,x,y}));
  for(const [a,count,x,y] of [[5,3,0,0],[24,5,.05,railTop],[60,4,-2.15,0],[98,4,-2.1,railTop],
    [135,2,-1.28,.6],[170,6,2.16,railTop],[229,6,-2.14,railTop],[275,2,-1.06,.53],[303,4,0,0]]){
    for(let i=0;i<count;i++)gems.push({d:a+4.4*i,x,y:y+.64});
  }
  const railX=(rail,d)=>mix(rail[2],rail[3],smooth(d,rail[0],rail[1]));
  // 斜着切入金坡时，沿坡翼逐渐抬板。横截面和绘制时共用同一组尺寸。
  const wing=.82,crestHalf=pad=>pad[3]*.5-.42;
  const onPad=(pad,d,x)=>d>=pad[0]&&d<pad[1]&&abs(x-pad[2])<crestHalf(pad)+wing;
  const padY=(pad,d,x=pad[2])=>rampTop*raw(d,pad[0],pad[1])**1.5*unit((crestHalf(pad)+wing-abs(x-pad[2]))/wing);
  const step=1/120;
  const s={}, touches=new Map(), held=new Set();
  let w=1280,h=720,small=false,acc=0,stage,world;
  function reset(){
    touches.clear();held.clear();acc=0;
    Object.assign(s,{mode:'ready',d:0,x:0,dx:0,xGoal:0,y:0,dy:0,speed:0,t:0,idle:0,after:0,
      rail:-1,railAt:0,grindNext:0,seek:-1,approach:0,lead:0,boardY:0,skirt:0,pad:-1,air:false,lowPop:false,late:false,flip:'',flipAt:0,dir:1,
      crouch:0,prep:0,launch:-2,landing:-2,landPower:0,queued:false,score:0,combo:1,tricks:0,
      collected:new Set(),pickAt:-2,pick:null,notice:'',reward:null,noteAt:-2,points:0,bank:0,swing:0,
      checkpoint:0,waitingGate:0,checkpointScore:0,checkpointTricks:0,checkpointGems:new Set(),crashes:0,hit:null,camX:0,camH:0,camTurn:0,camBank:0});
  }
  reset();
  function note(text,points=0){
    s.notice=text;s.points=points;s.noteAt=s.t;s.score+=points;
  }
  function begin(){
    if(s.mode==='paused'){s.mode='run';return;}
    if(s.mode==='done'){reset();}
    if(s.mode==='fall'){
      if(s.after<.38)return;
      const {checkpoint,checkpointScore,checkpointTricks,checkpointGems,crashes}=s;
      reset();
      Object.assign(s,{d:checkpoint,score:checkpointScore,tricks:checkpointTricks,checkpoint,checkpointScore,
        checkpointTricks,checkpointGems,collected:new Set(checkpointGems),crashes,speed:checkpoint?9:0,t:checkpoint?2:0});
      note('重新出发');
    }
    s.mode='run';
  }
  function pause(){
    held.clear();touches.clear();s.queued=false;s.prep=0;
    if(s.mode==='run')s.mode='paused';
  }
  function pressed(action){
    if(held.has(action))return true;
    for(const p of touches.values())if(p.action===action)return true;
    return false;
  }
  function choose(action){
    if(action==='pause'){if(s.mode==='run')pause();else begin();return;}
    if(s.mode==='done'||s.mode==='fall'||s.mode==='paused'){begin();return;}
    if(s.mode==='ready')begin();
    if(action==='left'||action==='right'){
      s.xGoal=clamp(s.xGoal+(action==='left'?-lane:lane),-lane,lane);
    }else if(action==='jump'&&!s.air&&!s.prep){
      s.prep=step;
    }else if(action==='flip'){
      if(s.prep)s.queued=true;
      else if(s.air)trick();
      else note('先跳起，再翻板');
    }
  }
  // 以当前速度和离地高度预测剩余滞空时间，完整收板后才允许落地兑现。
  function remaining(){
    return (s.dy+Math.sqrt(s.dy*s.dy+2*gravity*Math.max(s.y,0)))/gravity;
  }
  const canFlip=()=>s.air&&!s.flip&&!s.late&&remaining()>=turnSec+.066;
  const flipTime=()=>unit((remaining()-turnSec)/.395);
  // 右轨落地后选择中道，才提示再按一次。选中左道就收起，不等横移结束。
  const nextLeft=()=>s.d>rightEnd&&s.d<leftEntry&&s.railAt>=rightRail[0]&&
    s.xGoal===0&&s.x<forkRight&&!s.air&&!s.prep;
  function trick(){
    if(s.flip||s.late)return;
    if(!canFlip()){
      s.late=true;s.combo=1;
      note((s.lowPop?'腾空太短':'太迟了')+' · 余高 '+s.y.toFixed(1)+' m');
      return;
    }
    s.flipAt=s.t;
    s.dir=pressed('left')?-1:pressed('right')?1:s.dx<-.1?-1:1;
    s.flip=pressed('left')||pressed('right')||abs(s.dx)>1.65?'侧空翻':'踢翻板';
    note(s.flip+' · 等待落地');
  }
  function launch(v){
    s.seek=-1;s.rail=-1;s.pad=-1;s.air=true;s.dy=v;s.launch=s.t;s.prep=0;
    s.late=false;s.flip='';
    // 自然滑出轨尾时，滞空时间可能从未够翻一周。不能把它判为按晚。
    s.lowPop=!canFlip();
    if(!s.points||!s.lowPop)s.notice='';
    if(s.queued)trick();
    s.queued=false;
  }
  function land(){
    s.landing=s.t;s.landPower=clamp(-s.dy/8,.57,1.2);s.air=false;s.dy=0;
    if(s.flip){
      note(s.flip+'落稳',(s.flip==='侧空翻'?560:380)*s.combo);
      s.tricks++;s.reward={text:s.notice,value:s.points,at:s.t};
    }else if(!s.late)note('稳稳接地',75*s.combo);
    else s.notice='上一跳'+s.notice;
    if(!s.late)s.combo=Math.min(8,s.combo+1);
    s.flip='';s.late=false;
  }
  function lock(index){
    s.rail=index;s.seek=-1;s.railAt=s.d;s.grindNext=s.d+12;
    s.x=railX(rails[index],s.d);s.xGoal=lane*Math.round(s.x/lane);s.dx=0;s.y=railTop;
    if(s.air)land();
    note('锁轨',180*s.combo);
  }
  function crash(d,x,width){
    const side=s.x<x?1:-1,edge=abs(s.x-x)>width*.5-halfBoard;
    s.hit={d,x:clamp(s.x+side*wheelX,x-width*.5,x+width*.5),
      y:s.y+wheelR,edge:edge?(side>0?'右前轮擦到墩左端':'左前轮擦到墩右端'):''};
    s.mode='fall';s.after=0;s.crashes++;s.combo=1;
    s.prep=0;s.queued=false;s.rail=-1;s.seek=-1;s.flip='';s.air=false;
    held.clear();touches.clear();
    note('撞上条纹墩');
  }
  function advance(){
    s.t+=step;
    const grind=pressed('grind');
    const before=s.d;
    s.speed+=(22.6+.7*sin(s.d*.059)-s.speed)*(1-Math.exp(-step*2.7));
    s.d+=s.speed*step;
    const rail=rails[s.rail],previousHeight=s.boardY;
    s.lead=0;
    if(rail&&(!grind||s.d>rail[1]))launch(s.prep?7.23:1.38);
    if(s.prep){
      s.prep+=step;
      if(s.prep>=.24||s.prep>=.075&&!pressed('jump'))launch(7.23+1.35*unit((s.prep-.075)/.16));
    }
    let target=s.xGoal;
    if(s.rail>=0){
      s.x=railX(rail,s.d);s.dx=0;
      if(s.d>=s.grindNext){
        s.combo=Math.min(8,s.combo+1);note('长磨轨',120*s.combo);s.grindNext+=12;
      }
    }else{
      // 从轨道入口前四米抬板，进轨时结束吸附。跳跃和松手都能在到达前打断。
      const near=rails.findIndex(r=>s.d>=r[0]-4.2&&s.d<r[1]-.7&&abs(s.x-railX(r,s.d))<1.17);
      if(near!==s.seek)s.approach=s.t;
      s.seek=grind?near:-1;
      const next=rails[s.seek];
      const rise=next?railTop*Math.min(smooth(s.d,next[0]-4.2,next[0]),smooth(s.t-s.approach,0,.142)):0;
      if(next)target=railX(next,s.d);
      else if(near>=0&&s.y<=railTop+.64&&(s.y<railTop||s.dy<2)){
        // 没按磨轨时轮子沿侧边让开，松手离轨也不会从金属条里穿过去。
        const line=railX(rails[near],s.d),side=s.x>line?1:-1;
        if(abs(target-line)<.66)target=line+side*.66;
      }
      const k=next?20:12;
      s.dx+=(k*k*(target-s.x)-2*k*s.dx)*step;
      s.x=clamp(s.x+s.dx*step,-2.85,2.85);
      if(s.air){
        s.y+=step*(s.dy-.5*gravity*step);s.dy-=gravity*step;
        // 正在翻转时让板完成收脚，不能因为附近有轨道就提前结算。
        if(next&&s.d>=next[0]&&s.y<=railTop&&s.dy<0&&abs(target-s.x)<.38&&(!s.flip||s.t-s.flipAt>=turnSec)){
          lock(s.seek);
        }else{
          const n=ramps.findIndex(r=>onPad(r,s.d,s.x)),ground=n<0?rise:padY(ramps[n],s.d,s.x);
          if(s.y<=ground&&s.dy<0){
            if(s.flip&&s.t-s.flipAt<turnSec){s.flip='';s.late=true;s.combo=1;note('未能及时收板');}
            s.y=ground;s.pad=n;land();
          }
        }
      }else if(next&&s.d>=next[0]&&rise>=railTop&&abs(s.x-target)<.38){
        lock(s.seek);
      }else{
        const pad=ramps[s.pad];
        if(pad&&s.d>=pad[1]){s.y=padY(pad,s.d,s.x);launch(Math.max(.3,8.42*s.y/rampTop));}
        else{
          s.pad=ramps.findIndex(r=>onPad(r,s.d,s.x));
          if(s.pad>=0)s.y=padY(ramps[s.pad],s.d,s.x);
          else if(next)s.y=rise;
          else if(s.y>.04)launch(.3);
          else s.y=0;
        }
      }
      // 抬板判定面仍决定腾空余量和收板时间。在接板轨上把余量换成轮轴距轨顶的高度，
      // 下落时逐渐收平板身，余量为零的同一步两轴触轨。横向没对准就不抬高。
      if(next===rightRail&&s.d<next[0]){
        const clearance=s.y-rise;
        s.lead=smooth(s.t-s.approach,0,s.air?.032:.075)*(1-smooth(abs(s.x+s.skirt-target),.035,.25))*
          (1-smooth(clearance,.87,1.22));
        s.boardY=mix(s.y,railTop-contactY+.3*clearance,s.lead);
      }
    }
    if(!s.lead)s.boardY=s.y-(rails[s.rail]===rightRail?contactY:0);
    // 接板轨比原来的计分线靠前，没按磨轨时也提前侧让。中途松手则沿弧线滑开。
    if(s.d>leadStart-3&&s.d<rightRail[0]+4&&!grind){
      const gap=s.x-railX(rightRail,s.d);
      const aside=(gap>0?1:-1)*Math.max(0,halfBoard+.22-abs(gap))*smooth(s.d,leadStart-3,leadStart-.5);
      s.skirt+=clamp(aside-s.skirt,-.077,.077);
      s.boardY=Math.max(s.boardY,previousHeight-.103);
    }else s.skirt+=clamp(-s.skirt,-.077,.077);
    for(const [d,x,width] of blocks){
      if(abs(s.d-d)<reach(d)&&abs(s.x-x)<width/2+halfBoard&&s.y<.89){
        if(before<=d-reach(d))s.d=d-reach(d);
        crash(d,x,width);return;
      }
    }
    for(const g of gems){
      if(abs(s.d-g.d)<.68&&abs(s.x-g.x)<.71&&abs(s.y+.61-g.y)<1.02&&!s.collected.has(g)){
        s.score+=50;s.collected.add(g);s.pick=g;s.pickAt=s.t;
      }
    }
    for(const gate of gates)if(before<gate&&s.d>=gate)s.waitingGate=gate;
    // 飞越邮驿时先等轮轴接地，再记下这次成功与已收走的菱晶。
    if(s.waitingGate&&!s.air){
      s.checkpoint=s.waitingGate;s.waitingGate=0;
      s.checkpointScore=s.score;s.checkpointTricks=s.tricks;s.checkpointGems=new Set(s.collected);
    }
    const turn=(pressed('left')?-1:0)+(pressed('right')?1:0);
    const load=clamp(-s.dx*.132-turn*.18,-1,1);
    s.bank+=(load-s.bank)*step*13;s.swing+=(s.bank-s.swing)*step*7;
    s.camX+=(s.x-s.camX)*step*6;
    s.camH+=((s.rail>=0?s.y:s.boardY)-s.camH)*step*(s.air?6:9);
    s.camTurn+=(s.bank-s.camTurn)*step*6;s.camBank+=(s.camTurn-s.camBank)*step*5;
    s.crouch+=(unit(s.prep/.112)-s.crouch)*step*(s.prep?26:19);
    if(s.d>=goal&&!s.air){
      s.mode='done';s.after=0;s.prep=0;s.crouch=0;
      held.clear();touches.clear();note('投递成功');
    }
  }
  function tick(dt){
    if(s.mode==='paused')return false;
    if(s.mode==='ready'){s.idle+=dt;return !reduced;}
    if(s.mode==='fall'||s.mode==='done'){s.after+=dt;return s.after<4;}
    acc+=dt;
    while(acc+1e-10>=step&&s.mode==='run'){acc-=step;advance();}
    if(s.mode!=='run')acc=0;
    return true;
  }
  function resize(width){small=width<660;w=small?390:1280;h=small?730:720;}
  function buttons(){
    return small?[['left',45,652,35],['right',120,652,35],['grind',235,650,40],['flip',330,563,36],['jump',334,656,45]]:
      [['left',75,649,34],['right',155,649,34],['grind',997,649,37],['flip',1094,649,37],['jump',1203,643,45]];
  }
  function down(p){
    if(s.mode==='fall'||s.mode==='paused'||s.mode==='done'){begin();return;}
    if(p.x>w-(small?54:90)&&p.y<(small?66:92)){choose('pause');return;}
    const action=buttons().find(([,x,y,r])=>Math.hypot(p.x-x,p.y-y)<r+6)?.[0]||'steer';
    touches.set(p.id,{action,start:p.x,from:s.xGoal});
    choose(action);
  }
  function move(p){
    const t=touches.get(p.id);
    if(t&&['left','right','steer'].includes(t.action)&&abs(t.start-p.x)>6){
      s.xGoal=clamp(t.from+(p.x-t.start)*lane/(small?68:155),-2.55,2.55);
    }
  }
  function up(p,cancel=false){
    const t=touches.get(p.id);
    touches.delete(p.id);
    if(cancel&&t?.action==='jump'&&!pressed('jump')){s.prep=0;s.queued=false;}
  }
  const keys={a:'left',arrowleft:'left',d:'right',arrowright:'right',' ':'jump',arrowup:'jump',f:'flip',e:'grind',
    p:'pause',escape:'pause',enter:'start',w:'start',r:'retry'};
  function key(k,repeat){
    const action=keys[k.toLowerCase()];
    if(!action)return false;
    if(repeat)return true;
    if(action==='retry'){
      if(s.mode==='fall')begin();
      else{reset();begin();}
    }else{
      if(['left','right','jump','grind'].includes(action))held.add(action);
      choose(action);
    }
    return true;
  }
  function release(k){held.delete(keys[k.toLowerCase()]);}
  function describe(){
    const mode={ready:'待发',paused:'已暂停',run:'配送中',fall:'摔倒',done:'投递成功'}[s.mode];
    const pose=s.mode==='fall'?'失衡':s.mode==='done'?'抵达':s.mode==='ready'?'踏板':s.rail>=0?'磨轨':s.air?s.flip?(s.t-s.flipAt>=turnSec?'收板':s.flip):s.dy>0?'腾空':'下落':
      s.prep?'蓄力':s.pad>=0?'上坡':s.t-s.landing<.35?'接地':'滑行';
    return mode+'，'+Math.min(goal,Math.floor(s.d))+' 米，'+Math.round((s.mode==='run'||s.mode==='paused'?s.speed:0)*3.6)+' 公里每小时，'+(s.x<-.8?'左道':s.x>.8?'右道':'中道')+
      '，'+pose+'，'+s.score+' 分，'+s.combo+' 倍，翻板成功 '+s.tricks+' 次'+(s.mode!=='done'&&s.t-s.noteAt<1.5&&s.notice?'，'+s.notice:'')+
      (s.mode==='fall'?(s.hit.edge?'，'+s.hit.edge:'')+'，点按从 '+s.checkpoint+' 米重试':s.mode==='run'?'，'+guidance():'');
  }

  function makeWorld(){
    const T=THREE,scene=new T.Scene(),camera=new T.PerspectiveCamera(51,w/h,.085,154);
    const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Y=V(0,1,0),Z=V(0,0,1);
    const group=(parent=scene)=>{const g=new T.Group();parent.add(g);return g;};
    const rot=(x,y,z,order='YXZ')=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,order));
    const between=(a,b)=>new T.Quaternion().setFromUnitVectors(Y,b.clone().sub(a).normalize());
    let seed=82649;
    function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
    const X=d=>-8.7*sin(.042*d+1.12)-2.5*sin(.075*d-1.42);
    const H=d=>1.73*cos(.058*d+.35)+.49*cos(.11*d+.84);
    function at(d,x=0,y=0){
      const a=az(d);return V(X(d)+x*cos(a),H(d)+y,-d+x*sin(a));
    }
    function orient(d,x,y,extra=0){
      return new T.Matrix4().compose(at(d,x,y),rot(grade(d)+extra,-az(d),0),V(1,1,1));
    }
    // 顶点保存美术色和自发光比例。风塔、栏杆和路面分段合批，逐帧只更新角色骨骼和可动件。
    const surface=new T.ShaderMaterial({
      side:T.DoubleSide,
      vertexShader:`
        attribute vec4 dye;
        varying vec3 pigment;
        void main(){
          vec4 mv=modelViewMatrix*vec4(position,1.);
          vec3 n=normalize(normalMatrix*normal);
          vec3 v=normalize(-mv.xyz);
          vec3 l=mat3(viewMatrix)*normalize(vec3(.64,.74,-.42));
          float d=dot(n,l);
          float t=dot(n,viewMatrix[1].xyz);
          float rim=1.-clamp(dot(n,v),0.,1.);
          float spec=pow(max(0.,dot(n,normalize(l+v))),20.);
          vec3 light=dye.rgb*(vec3(.765,.79,.86)+t*.096+d*.195)
             +vec3(.091,.046,.006)*max(0.,d)
             +vec3(.28,.145,.045)*rim*rim*max(.07,d+.43)*(1.-.91*max(0.,t))+vec3(.2,.15,.082)*spec;
          float fog=smoothstep(7.,116.,length(mv.xyz));
          pigment=mix(mix(light,dye.rgb,dye.a),vec3(1.,.794,.636),fog);
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:`
        varying vec3 pigment;
        void main(){gl_FragColor=vec4(pigment,1.);}
      `
    });
    const shade=new T.ShaderMaterial({
      side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
      vertexShader:`
        attribute vec4 dye;
        varying vec4 pigment;
        void main(){
          vec4 mv=modelViewMatrix*vec4(position,1.);
          pigment=vec4(dye.rgb,dye.a*(1.-smoothstep(8.,65.,length(mv.xyz))));
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:'varying vec4 pigment;void main(){gl_FragColor=pigment;}'
    });
    const primitives=new Map(),swatches=new Map(),cube=new T.BoxGeometry();
    function color(c){
      if(!swatches.has(c))swatches.set(c,[(c>>16)/255,(c>>8&255)/255,(c&255)/255]);
      return swatches.get(c);
    }
    function cylinder(n,r){
      const id=n+'c'+r;
      if(!primitives.has(id))primitives.set(id,new T.CylinderGeometry(r,1,1,n));
      return primitives.get(id);
    }
    const p0=V(),n0=V(),mat=new T.Matrix4(),normal=new T.Matrix3(),identity=new T.Quaternion();
    class Batch{
      constructor(){
        this.p=[];this.n=[];this.d=[];this.i=[];this.base=null;this.glow=0;
      }
      add(g,c,x,y,z,a,b,d,q=identity){
        const {position,normal:ns}=g.attributes,idx=g.index.array;
        const start=this.p.length/3,ink=color(c);
        mat.compose(p0.set(x,y,z),q,n0.set(a,b,d));
        if(this.base)mat.premultiply(this.base);
        normal.getNormalMatrix(mat);
        for(let i=0;i<position.count;i++){
          p0.fromBufferAttribute(position,i).applyMatrix4(mat);
          n0.fromBufferAttribute(ns,i).applyMatrix3(normal).normalize();
          this.p.push(p0.x,p0.y,p0.z);this.n.push(n0.x,n0.y,n0.z);
          this.d.push(ink[0],ink[1],ink[2],this.glow);
        }
        for(const v of idx)this.i.push(start+v);
      }
      block(c,x,y,z,a,b,d,q){this.add(cube,c,x,y,z,a,b,d,q);}
      orb(c,x,y,z,a,b=a,d=a,q,n=12){
        if(!primitives.has(n))primitives.set(n,new T.SphereGeometry(1,n,Math.ceil(n*.65)));
        this.add(primitives.get(n),c,x,y,z,a,b,d,q);
      }
      drum(c,x,y,z,r,t,h,n=12,q){this.add(cylinder(n,t/r),c,x,y,z,r,h,r,q);}
      rod(c,a,b,r,t=r,n=8){
        this.drum(c,(a.x+b.x)*.5,(a.y+b.y)*.5,(a.z+b.z)*.5,r,t,a.distanceTo(b),n,between(a,b));
      }
      hoop(c,x,y,z,r,t,q){
        const id='h'+t/r;
        if(!primitives.has(id))primitives.set(id,new T.TorusGeometry(1,t/r,6,24));
        this.add(primitives.get(id),c,x,y,z,r,r,r,q);
      }
      // 平面及渐变带。四个点直接用世界坐标，以保持道路分片共享边缘。
      quad(c,a,b,d,e,n,fade){
        const start=this.p.length/3,ink=color(c);
        n=n||b.clone().sub(a).cross(e.clone().sub(a)).normalize();
        let i=0;
        for(const p of [a,b,d,e]){
          this.p.push(p.x,p.y,p.z);this.n.push(n.x,n.y,n.z);
          this.d.push(ink[0],ink[1],ink[2],fade?fade[i++]:this.glow);
        }
        this.i.push(start,start+1,start+2,start,start+2,start+3);
      }
      oval(c,x,y,z,rx,rz,a,core=.52){
        const center=V(x,y,z);
        for(let i=0;i<24;i++){
          const v=tau*i/24,u=tau*(i+1)/24;
          const point=(k,r)=>V(x+rx*cos(k)*r,y,z+rz*sin(k)*r);
          this.quad(c,center,point(v,core),point(u,core),center,Y,[a,a*.84,a*.84,a]);
          this.quad(c,point(v,core),point(v,1),point(u,1),point(u,core),Y,[a*.84,0,0,a*.84]);
        }
      }
      mesh(parent=scene,material=surface){
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
        geo.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));
        geo.setAttribute('dye',new T.Float32BufferAttribute(this.d,4));
        geo.setIndex(this.i);
        const m=new T.Mesh(geo,material);parent.add(m);return m;
      }
    }
    const amber=0xffb640,gold=0xffce65,cream=0xfff1cc,pine=0x103f45,teal=0x137275,sea=0x45bdb0,
      mint=0x8bffdf,ink=0x19283e,rose=0xef4e3b,leather=0x683640,shadow=0x462341;
    const batches=[],mills=[],crystals=[],clouds=[];
    function ribbon(b,c,d,end,x,z,y,h=y){
      b.quad(c,at(d,x,y),at(d,z,h),at(end,z,h),at(end,x,y));
    }
    function road(start){
      const chunk=group(),b=new Batch(),ao=new Batch();
      batches.push([start,chunk]);
      for(let d=start;d<start+24;d++){
        const end=d+1;
        // 淡金路砖、窄接缝、内凹防护墙。明暗过渡在几何折面上完成。
        for(let i=0;i<3;i++){
          const a=-3.48+i*2.32,offset=i===1?2:0;
          const row=Math.floor((d+offset)/4);
          const tile=[0xe0b182,0xe0ab7c,0xdead7f,0xe2b181,0xe0ab83][(row*17+i*3+500)%5];
          ribbon(b,tile,d,end,a+.012,a+2.32,0);
          ribbon(b,0xaf775d,d,end,a,a+.012,0);
          if((d+offset)%4===0){
            ribbon(b,0xc38963,d,d+.018,a,a+2.32,.003);
            ribbon(b,0xf6c991,d+.018,d+.039,a,a+2.32,.003);
          }
        }
        for(const side of [-1,1]){
          const band=(l,r,u,v,c)=>{
            if(side===1)ribbon(b,c,d,end,l,r,u,v);
            else ribbon(b,c,d,end,-r,-l,v,u);
          };
          band(3.48,3.54,.001,.005,cream);
          band(3.54,3.74,.005,.028,Math.floor(d/2)%2?0xf56a3e:0xffe6b4);
          band(3.74,4.52,.028,.12,0x17716e);band(4.52,5.25,.12,.35,0x156c69);
          band(5.25,5.96,.35,.76,0x0d625d);band(5.96,6.53,.76,1.4,0x115855);
          band(6.53,6.85,1.4,2.1,0x10424b);band(6.85,6.9,2.1,2.36,pine);
          band(6.9,6.91,2.36,2.45,gold);band(6.91,7.3,2.45,2.45,0xf4a747);
          band(7.3,7.32,2.45,-1.4,0x6a4440);
          const l=3.1*side,r=3.74*side;
          ao.quad(shadow,at(d,l,.009),at(d,r,.03),at(end,r,.03),at(end,l,.009),Y,[0,.2,.2,0]);
          if(d%7===0){
            b.base=orient(d,side*6.79,2.44);
            b.drum(pine,0,.03,0,.122,.084,.59,8);
            b.drum(amber,0,.3,0,.119,.105,.07,10);
            b.glow=.7;b.orb(0xffdc76,0,.43,0,.126,.165,.126,undefined,8);b.glow=0;
            b.drum(pine,0,.575,0,.124,.036,.086,8);
            b.base=null;
          }
          if(d%6===0){
            for(let k=0;k<2;k++){
              const x=side*3.13,a=d+k*.41;
              b.quad(0xfde0a1,at(a,x-.139,.009),at(a+.18,x,.009),at(a+.32,x,.009),at(a+.14,x-.139,.009),Y);
              b.quad(0xfde0a1,at(a,x+.139,.009),at(a+.18,x,.009),at(a+.32,x,.009),at(a+.14,x+.139,.009),Y);
            }
          }
        }
        if(d%3===0){
          const x=(noise()-.5)*5.85;
          for(let j=0;j<3;j++){
            const l=x+.23*noise(),k=d+.4*noise();
            ribbon(b,j===1?0xf2c896:0xd9a67c,k,k+noise()*.36,l,l+.013,.008);
          }
        }
      }
      b.mesh(chunk);ao.mesh(chunk,shade);
    }
    for(let i=-24;i<goal+98;i+=24)road(i);
    {
      const b=new Batch();
      for(let i=1;i<crossing.length;i++){
        // 俯视时纵向距离被压短，箭头多偏向左侧，便于看出还需要换一次道。
        const [a,x]=crossing[i-1],[z,r]=crossing[i],slope=1.6*(r-x)/(z-a);
        for(const t of z===leftEntry?[.42,.8]:[.62]){
          const d=mix(a,z,t),u=mix(x,r,t);
          const point=(forward,side)=>at(d+forward-slope*side,u+side+slope*forward,.016);
          for(const j of [0,.48])for(const side of [-.32,.32])
            b.quad(teal,point(j-.42,side),point(j,0),point(j+.24,0),point(j-.18,side),Y);
        }
      }
      b.mesh();
    }
    function railMesh(rail){
      const a=rail===rightRail?leadStart:rail[0],z=rail[1],b=new Batch(),ao=new Batch();
      const p=(d,u,h)=>at(d,railX(rail,d)+u,h);
      for(let d=a;d<z;d++){
        const end=d+1;
        const band=(l,r,u,v,c)=>b.quad(c,p(d,l,u),p(d,r,v),p(end,r,v),p(end,l,u));
        b.glow=.63;band(-.132,.132,railTop,railTop,mint);b.glow=0;
        band(-.172,-.132,.7,.74,cream);band(.132,.172,.74,.7,0xf0ffdb);
        band(-.172,-.172,.46,.7,0x114c57);band(.172,.172,.7,.46,0x114c57);
        band(-.17,.17,.46,.46,pine);
        for(const side of [-.173,.173]){
          b.quad(0x33b7ae,p(d,side,.624),p(end,side,.624),p(end,side,.663),p(d,side,.663),V(Math.sign(side),0,0));
        }
        b.quad(0x4ab3a4,p(d,-.14,.742),p(d,.14,.742),p(d+.027,.14,.742),p(d+.027,-.14,.742),Y);
        if(d===a||d===z-1){
          const j=d===a?a:z;
          b.base=orient(j,railX(rail,j),0);b.block(pine,0,.59,0,.36,.25,.093);
          b.glow=.8;b.block(mint,0,.692,0,.372,.088,.106);b.glow=0;b.base=null;
        }
        if((d-a)%3===0){
          b.base=orient(d+.32,railX(rail,d+.32),0);
          b.drum(0xb55236,0,.229,0,.082,.064,.47,8);
          b.drum(amber,0,.39,0,.092,.13,.114,8);
          b.drum(pine,0,.05,0,.167,.112,.103,8);
          b.base=null;
        }
        for(const [x,y,u,v] of [[-.85,-.56,0,.24],[-.56,-.27,.24,.25],[-.27,.21,.25,0]])
          ao.quad(shadow,p(d,x,.012),p(d,y,.012),p(end,y,.012),p(end,x,.012),Y,[u,v,v,u]);
      }
      b.mesh();ao.mesh(scene,shade);
    }
    rails.forEach(railMesh);
    for(const ramp of ramps){
      const [a,z,x]=ramp,b=new Batch();
      const p=(d,u,y=0)=>at(d,x+u,padY(ramp,d)+y+.012);
      const half=crestHalf(ramp);
      for(let i=0;i<16;i++){
        const d=mix(a,z,i/16),end=mix(a,z,(i+1)/16);
        const band=(l,r,c)=>b.quad(c,p(d,l),p(d,r),p(end,r),p(end,l));
        band(-half,-half+.08,cream);band(half-.08,half,cream);
        band(-half+.08,half-.08,i%4===0?0xffbe38:0xef9931);
        for(const side of [-1,1]){
          const u=side*half,edge=x+side*(half+wing);
          b.quad(i%4===0?0xfda035:0xce6528,p(d,u),p(end,u),at(end,edge,.01),at(d,edge,.01),V(.5*side,.866,0));
          if(i===15)b.quad(0x763e36,p(z,u),at(z,x+u),at(z,edge,.01),at(z,edge,.01),Z);
          if(i%4===1){
            b.glow=.32;
            b.quad(0xfff0a2,p(d,side*(half-.19),.019),p(d+.59,0,.019),p(d+1,0,.019),p(d+.41,side*(half-.19),.019),Y);
            b.glow=0;
          }
        }
      }
      b.quad(0x763e36,p(z,-half),p(z,half),at(z,x+half),at(z,x-half));b.mesh();
    }
    for(const [d,x,width] of blocks){
      const b=new Batch(),ao=new Batch();
      b.block(0x712f32,0,.432,0,width,.84,.52);
      b.block(0xed4638,0,.45,.248,width-.06,.72,.034);
      for(let j=0;j<5;j++){
        const u=(j/5-.48)*width;
        b.quad(0x192a3e,V(u,.116,.27),V(u+.244,.116,.27),V(u+.46,.817,.27),V(u+.216,.817,.27),Z);
      }
      b.block(0xf85135,0,.85,0,width+.046,.127,.6);
      b.block(0xff9770,0,.897,.304,width+.036,.018,.016);
      b.block(ink,0,.095,0,width+.017,.125,.56);
      for(const side of [-1,1]){
        const u=side*(width/2-.146);
        b.drum(pine,u,.925,0,.106,.106,.068,8);
        b.glow=.67;b.orb(gold,u,.99,0,.092,.132,.092,undefined,8);b.glow=0;
        b.block(ink,u,.087,0,.29,.145,2*footDepth);
        b.block(amber,u,.151,footDepth-.058,.284,.034,.114);
        ao.oval(shadow,u,.021,0,.226,footDepth+.087,.62,.78);
      }
      const m=b.mesh();m.applyMatrix4(orient(d,x,0));
      ao.oval(shadow,0,.017,.044,width*.53,.46,.44,.73);
      ao.mesh(scene,shade).applyMatrix4(orient(d,x,0));
      // 红色边线表示板中心不能跨入的范围，覆盖两端墩脚及伸出的前轮。
      const zone=new Batch(),half=width*.5+halfBoard,front=d-reach(d);
      for(let j=0;j<7;j++){
        const z=front-j,a=z-1,alpha=.27*(1-j/7);
        zone.quad(0xad2428,at(a,x-half,.022),at(a,x+half,.022),at(z,x+half,.022),at(z,x-half,.022),Y,
          [alpha-.038,alpha-.038,alpha,alpha]);
        for(const sign of [-1,1]){
          const edge=x+sign*half,inner=edge-sign*.088;
          zone.quad(rose,at(a+.12,edge,.024),at(a+.12,inner,.024),at(z,inner,.024),at(z,edge,.024),
            Y,[.53,.53,.9,.9]);
          if(j%2===0){
            const tip=edge-sign*.454;
            zone.quad(0xffe69b,at(a+.18,inner,.026),at(a+.34,inner,.026),at(a+.64,tip,.026),
              at(a+.48,tip,.026),Y,[.9,.9,.8,.8]);
          }
        }
      }
      zone.quad(rose,at(front-.095,x-half,.024),at(front-.095,x+half,.024),at(front,x+half,.024),at(front,x-half,.024),
        Y,[.89,.89,.89,.89]);
      zone.mesh(scene,shade);
    }
    // 邮驿的翼章由相同的金属短条和菱形铆钉构成，亦出现在包扣和板底。
    function wings(b,x,y,z,k,c){
      for(const sign of [-1,1]){
        for(let i=0;i<3;i++){
          b.block(c,x+sign*k*(.45-.055*i),y+k*(.177-.163*i),z,k*(.61-.128*i),k*.103,k*.05,rot(0,0,sign*.15));
        }
      }
      b.block(c,x,y,z+.03*k,k*.31,k*.31,k*.063,rot(0,0,PI/4));
    }
    for(const d of [46,...gates,goal]){
      const b=new Batch(),finish=d===goal;
      for(const sign of [-1,1]){
        const x=sign*5.58;
        b.drum(pine,x,3.54,0,.144,.123,6.36,12);
        b.drum(0x187272,x,1.2,0,.275,.21,1.45,12);
        b.drum(gold,x,1.95,0,.239,.235,.093,12);
        b.drum(gold,x,6.29,0,.183,.201,.19,12);
        b.orb(amber,x,6.88,0,.201,.32,.201,undefined,8);
        b.rod(teal,V(x,5.08,0),V(x*.773,6.42,0),.085);
        for(let i=0;i<6;i++)b.block(gold,sign*(1.17+i*.716),6.49,.14,.29,.53,.04,rot(0,0,sign*.42));
        if(finish){
          b.block(rose,x,4.78,0,.83,2.77,.06);
          for(let j=0;j<4;j++)b.block(cream,x,5.5-j*.56,.037,.24,.24,.032,rot(0,0,.785));
        }
      }
      b.block(pine,0,6.49,0,11.31,.69,.27);
      b.block(0xe69435,0,6.87,0,11.35,.105,.35);
      b.block(0x228881,0,6.13,0,11.22,.065,.35);
      b.drum(gold,0,6.5,.18,.79,.79,.166,24,rot(PI/2,0,0));
      b.drum(finish?rose:teal,0,6.5,.265,.703,.703,.056,24,rot(PI/2,0,0));
      wings(b,0,6.49,.327,.83,cream);
      b.mesh().applyMatrix4(orient(d,0,0));
    }
    const gem=new Batch();
    gem.glow=.64;gem.drum(0xffac20,0,-.139,0,.002,.212,.31,5);
    gem.drum(0xffdd52,0,.11,0,.212,.002,.19,5);
    gem.glow=1;gem.drum(0xfff38f,0,.015,0,.215,.211,.04,5);
    gem.block(0xfffbc3,0,.037,.174,.102,.107,.026,rot(0,0,PI/4));
    const crystal=gem.mesh();
    for(const g of gems){
      const m=crystals.length?crystal.clone():crystal;
      if(crystals.length)scene.add(m);
      m.position.copy(at(g.d,g.x,g.y));crystals.push({g,m,base:m.position.y});
    }

    // 高架路两侧逐层排开珐琅风塔、铜管与风轮。仅近塔有窗框和旋转叶片。
    function tower(d,x,r,top,kind,far){
      const b=new Batch(),origin=at(d,x,top);
      const tile=[0xc86542,0xcf6446,0xdc7850,0x17837f,0xba573f,0xe68c55][kind];
      const dark=kind===3?pine:0x9d4537,cap=kind%2?0x187972:0xcd5f3d;
      const n=far?10:20,ht=Math.min(23,top+14);
      b.drum(tile,0,-ht/2,0,r*.916,r,ht,n);
      b.drum(dark,0,-r*.68,0,r*1.011,r*1.018,.16*r,n);
      b.drum(0xf5a251,0,-r*.62,0,r*1.016,r*1.022,.052*r,n);
      b.drum(pine,0,-.083*r,0,r*1.062,r*1.062,r*.186,n);
      b.drum(0xe6a24e,0,.033*r,0,r*1.079,r*1.036,r*.087,n);
      b.orb(cap,0,.02*r,0,r*1.012,r*.657,r*1.012,undefined,n);
      b.drum(amber,0,.667*r,0,r*.154,r*.105,.195*r,10);
      b.drum(pine,0,.9*r,0,r*.052,.024,.33*r,8);
      if(!far){
        b.drum(dark,0,-1.89*r,0,r*.993,r*1.009,.12*r,n);
        b.drum(0xffba57,0,-1.93*r,0,r*1.002,r*1.001,.032*r,n);
        for(let i=0;i<10;i++){
          const a=tau*(i+.25)/10,q=rot(0,a,0);
          const pane=(c,l,w,h,y)=>b.block(c,r*l*sin(a),r*y,r*l*cos(a),r*w,r*h,r*.037,q);
          pane(dark,1,.128,.33,-.377);
          pane(0xffbd67,1.018,.092,.285,-.39);
          pane(0xffe6a1,1.035,.092,.065,-.313);
          if(i%2===0){
            pane(0x9f4f3d,.99,.32,.056,-1.621);
            for(const sign of [-1,1]){
              const u=a+sign*.115;
              b.block(0xf59854,r*.986*sin(u),-r*1.276,r*.986*cos(u),r*.108,r*.533,.112,rot(0,u,0));
            }
          }
        }
        if(kind===1||kind===3||kind===5){
          b.drum(pine,0,1.16*r,0,r*.102,r*.043,1.12*r,10);
          const m=new Batch();
          m.drum(amber,0,0,0,r*.185,r*.115,.33,12,rot(PI/2,0,0));
          m.orb(cream,0,0,.2,r*.071);
          const count=kind===1?3:4;
          for(let j=0;j<count;j++){
            const a=tau*j/count,q=rot(0,0,a);
            m.block(0xac5e36,-r*.5*sin(a),r*.5*cos(a),-.02,r*.067,r*.866,.13,q);
            m.block(kind===5?0xffbd55:0xffe8a4,-r*.735*sin(a),r*.735*cos(a),.045,r*.175,r*.691,.084,q);
            m.block(rose,-r*1.016*sin(a),r*1.016*cos(a),.094,r*.175,r*.074,.032,q);
          }
          const axle=group();
          axle.position.copy(origin).add(V(0,1.557*r,.56));axle.rotation.y=-Math.sign(x)*.31;
          mills.push({d,m:m.mesh(axle),v:mix(.51,.91,noise()),angle:noise()*tau});
        }else{
          for(let i=0;i<3;i++){
            const h=r*(.53+.15*i);
            b.drum(gold,(i-1)*r*.167,r*.55+h*.5,0,.077,.077,h,7);
            b.drum(pine,(i-1)*r*.167,r*.55+h,0,.118,.123,.119,7);
          }
        }
      }
      const m=b.mesh();m.position.copy(origin);batches.push([d,m]);
    }
    for(const sign of [-1,1]){
      for(let d=-4+sign*3,i=0;d<goal+98;d+=14+noise()*9,i++){
        tower(d,sign*(11.2+noise()*6),2.68+noise()*1.8,4.18+noise()*7.8,(i*5+(sign<0?2:5))%6,false);
      }
      for(let j=0;j<24;j++){
        const d=-4+j*18.6;
        tower(d,sign*(22+noise()*21),3.7+noise()*3.2,5.3+noise()*13,Math.floor(noise()*6),true);
      }
    }
    for(let d=20;d<goal+111;d+=12){
      const b=new Batch(),r=2.3+noise()*2.9;b.glow=.49;
      for(let j=0;j<5;j++){
        const x=(j-2)*r*.89;
        b.orb(0xffedcc,x,(1-abs(x/r*.5))*r*.4,noise()*r,r*1.14,r*mix(.32,.68,noise()),r*.81,undefined,9);
      }
      b.orb(0xf7baa0,0,-.212*r,0,r*2.7,.252*r,r*1.19,undefined,10);
      const m=b.mesh(),x=(noise()-.5)*95;
      m.position.set(x,14.7+noise()*10,-d);
      clouds.push({d,m,x});
    }
    // 板鼻与板尾上翘，轮轴和板面组成一体。
    const rig=group(),roll=group(rig),pose=group(roll),deck=group(pose),body=group(pose),head=group(pose);
    const violet=0x663080,grip=0x382454,pink=0xe74791,fur=0x76637c,pearl=0xffedd7,
      blue=0x137a82,navy=0x203654,apricot=0xffaa33,rust=0xbe5532;
    roll.position.y=.79;pose.position.y=-.79;pose.scale.x=-1;
    const axleRot=rot(0,0,PI/2),wheels=[];
    {
      const b=new Batch();
      const arc=[[-.751,.11,.081],[-.718,.202,.068],[-.654,.257,.042],[-.498,.263,0],[.5,.263,0],[.64,.257,.039],[.707,.2,.069],[.74,.11,.084]];
      const pt=(i,sign,y)=>V(arc[i][1]*sign,arc[i][2]+y,arc[i][0]);
      for(let j=0;j<arc.length-1;j++){
        b.quad(grip,pt(j,-1,.035),pt(j,1,.035),pt(j+1,1,.035),pt(j+1,-1,.035),Y);
        b.quad(violet,pt(j,-1,-.033),pt(j,1,-.033),pt(j+1,1,-.033),pt(j+1,-1,-.033),V(0,-1,0));
        for(const sign of [-1,1]){
          for(const [a,d,c] of [[-.033,-.006,pink],[-.006,.013,cream],[.013,.035,violet]])
            b.quad(c,pt(j,sign,a),pt(j+1,sign,a),pt(j+1,sign,d),pt(j,sign,d),V(sign,0,0));
        }
      }
      for(const sign of [-1,1]){
        const j=sign<0?0:arc.length-1;
        b.quad(pink,pt(j,-1,-.033),pt(j,1,-.033),pt(j,1,.035),pt(j,-1,.035),V(0,0,sign));
        b.block(mint,0,.041,sign*.445,.49,.011,.029);
        b.block(ink,0,-.051,sign*truckZ,.19,.047,.09);
        b.drum(0xc9d1c5,0,-axleY,sign*truckZ,axleRadius,axleRadius,.506,10,axleRot);
        for(const side of [-1,1]){
          b.orb(cream,side*.091,.041,sign*.413,.014,.006,.014,undefined,6);
          const wheel=new Batch();
          wheel.drum(mint,0,0,0,wheelR,wheelR,wheelWidth,14,axleRot);
          wheel.drum(teal,side*.046,0,0,.047,.047,.014,14,axleRot);
          wheel.drum(gold,side*.054,0,0,.021,.021,.009,10,axleRot);
          wheel.block(cream,side*.056,.03,0,.008,.024,.016);
          const m=wheel.mesh(deck);m.position.set(side*wheelX,-axleY,sign*truckZ);wheels.push(m);
        }
      }
      for(const side of [-1,1]){
        b.block(pink,side*.176,-.04,0,.047,.014,.69,rot(0,side*.18,0));
        b.block(cream,side*.116,-.042,0,.028,.012,.39,rot(0,side*.19,0));
      }
      b.block(mint,0,-.044,-.035,.162,.015,.162,rot(0,.785,0));
      b.block(apricot,0,-.051,-.035,.078,.013,.078,rot(0,.785,0));
      b.mesh(deck);
    }
    const ears=[],eyes=[],tail=[],ribbons=[],arms=[],legs=[];
    {
      const b=new Batch();
      b.orb(navy,0,.003,0,.193,.133,.149);
      b.orb(blue,0,.189,0,.202,.244,.154);
      b.drum(0x134957,0,.055,0,.185,.186,.067,16);
      b.block(gold,.142,.058,-.1,.063,.071,.036,rot(0,-.43,0));
      b.block(leather,0,.213,.133,.062,.395,.045,rot(0,0,-.64));
      // 快递包带翻盖、角扣和封蜡。
      b.block(leather,0,.204,.174,.298,.25,.111);
      b.block(rust,0,.209,.204,.286,.232,.082);
      b.block(0xffcc79,0,.233,.251,.26,.154,.018);
      for(const sign of [-1,1]){
        b.rod(0xc95a33,V(sign*.122,.302,.263),V(0,.211,.263),.007);
        b.block(amber,sign*.105,.126,.249,.023,.052,.016);
      }
      b.drum(rose,0,.211,.275,.035,.035,.017,10,rot(PI/2,0,0));
      b.orb(rose,0,.374,0,.206,.075,.179);
      b.orb(0xff7443,0,.404,.004,.191,.043,.168);
      b.mesh(body);
    }
    {
      const b=new Batch();
      b.orb(fur,0,-.022,0,.268,.227,.249,undefined,22);
      b.orb(pearl,0,-.126,-.08,.233,.124,.189,undefined,18);
      b.orb(0xffc399,0,-.104,-.25,.073,.054,.068);
      b.orb(ink,0,-.084,-.307,.043,.031,.027);
      b.orb(cream,-.014,-.072,-.327,.011);
      for(const sign of [-1,1]){
        const eye=new Batch();
        eye.orb(ink,0,0,0,.035,.053,.024);
        eye.orb(0xffffff,.006,.018,-.019,.011,.011,.006);
        const m=eye.mesh(head);m.position.set(sign*.117,-.038,-.224);m.rotation.y=-sign*.435;eyes.push(m);
        b.orb(0xfa906f,sign*.172,-.11,-.181,.037,.023,.02,rot(0,-sign*.69,0));
        for(const side of [-1,1])b.rod(ink,V(sign*.105,-.115,-.229),V(sign*.26,-.12+side*.031,-.23),.004,.001,4);
      }
      // 羊皮飞行帽。镜片抬在额前，背面有和站门相同的双翼徽记。
      b.orb(apricot,0,.125,0,.304,.197,.306,undefined,24);
      b.drum(rust,0,.072,0,.296,.302,.047,28);
      b.drum(leather,0,.118,0,.307,.308,.064,28);
      b.drum(0xffc54e,0,.161,0,.303,.299,.022,28);
      for(let i=0;i<10;i++){
        const crown=(k,x)=>V(x,.125+.201*sin(k*PI/10),.311*cos(k*PI/10));
        b.quad(0xffe6a1,crown(i,-.026),crown(i,.026),crown(i+1,.026),crown(i+1,-.026),V(0,sin(i*PI/10),cos(i*PI/10)));
      }
      b.drum(pine,0,.147,.297,.096,.095,.028,20,rot(PI/2,0,0));
      b.hoop(gold,0,.147,.316,.088,.009);
      wings(b,0,.149,.322,.103,cream);
      for(const sign of [-1,1]){
        const q=rot(-.17,-sign*.344,0);
        b.orb(leather,sign*.113,.13,-.277,.112,.102,.056,q);
        b.orb(gold,sign*.116,.13,-.294,.099,.092,.057,q);
        b.orb(0x173b58,sign*.124,.129,-.305,.084,.078,.057,q);
        b.orb(0x56b9b8,sign*.127,.146,-.324,.071,.052,.046,q);
        b.orb(0xfffbdd,sign*.111,.168,-.36,.031,.013,.009,q);
        b.orb(rust,sign*.257,.009,.023,.062,.15,.117);
        b.drum(gold,sign*.3,.009,.023,.089,.089,.069,16,axleRot);
        b.drum(teal,sign*.341,.009,.023,.067,.067,.018,16,axleRot);
        b.drum(cream,sign*.356,.009,.023,.027,.027,.013,12,axleRot);
        const e=new Batch();
        e.orb(fur,0,.149,0,.077,.212,.064,undefined,14);
        e.orb(pearl,0,.201,-.024,.063,.136,.053);
        e.orb(0xf89171,0,.199,-.043,.044,.116,.043);
        e.orb(pearl,0,.292,.008,.057,.069,.051);
        const ear=e.mesh(head);
        ear.position.set(.163*sign,.237,.015);ears.push(ear);
      }
      b.mesh(head);
    }
    for(const sign of [-1,1]){
      const thigh=new Batch(),leg=new Batch(),boot=new Batch();
      thigh.drum(navy,0,.13,0,.105,.077,.26);
      thigh.orb(navy,0,.207,0,.093,.092,.091);
      thigh.drum(0x345268,0,.212,0,.091,.092,.035);
      leg.drum(fur,0,.137,0,.067,.058,.274);
      leg.drum(amber,0,.164,0,.071,.067,.153);
      leg.drum(pearl,0,.14,0,.073,.073,.029);
      leg.orb(blue,0,.012,0,.085,.079,.087);
      boot.orb(leather,0,-.042,-.031,.109,.066,.175);
      boot.orb(pearl,0,-.043,-.042,.115,.052,.179);
      boot.orb(rose,0,-.009,-.043,.112,.067,.166);
      boot.orb(0xff8054,0,.025,.012,.104,.099,.113);
      boot.drum(rust,0,.085,.018,.105,.095,.042);
      boot.block(pearl,0,.094,-.074,.108,.053,.032);
      boot.block(pearl,0,.055,-.113,.123,.021,.023);
      boot.block(pearl,0,.036,-.151,.115,.02,.023);
      boot.block(gold,0,.031,.121,.067,.083,.012);
      legs.push({sign,upper:thigh.mesh(pose),lower:leg.mesh(pose),foot:boot.mesh(pose)});
      const sleeve=new Batch(),arm=new Batch(),glove=new Batch();
      sleeve.orb(blue,0,.07,0,.097,.142,.091);
      sleeve.drum(0x1d525f,0,.157,0,.087,.078,.092);
      sleeve.drum(amber,0,.186,0,.084,.084,.035);
      arm.drum(fur,0,.106,0,.058,.052,.212,10);
      arm.orb(fur,0,.013,0,.065,.067,.066);
      arm.drum(leather,0,.188,0,.072,.077,.067,10);
      arm.drum(gold,0,.202,0,.078,.077,.019,10);
      glove.orb(pearl,0,.061,0,.08,.096,.066);
      glove.orb(0xffc398,-sign*.061,.031,.021,.041,.046,.048);
      arms.push({sign,upper:sleeve.mesh(pose),lower:arm.mesh(pose),hand:glove.mesh(pose)});
    }
    const tuft=new Batch();
    tuft.orb(pearl,0,.068,0,.075,.14,.078);
    tuft.drum(cream,0,.181,0,.058,.002,.131,11);
    for(let i=0;i<9;i++){
      const b=new Batch(),r=.035-.0011*i;
      b.drum(i>6?amber:i>4?leather:fur,0,.5,0,r,r-.001,1,7);
      tail.push(b.mesh(pose));
    }
    const tip=tuft.mesh(pose);
    for(let i=0;i<7;i++){
      const b=new Batch();
      b.block(i===5?cream:i%3===0?0xff6537:rose,0,.5,0,.088,1,.023);
      ribbons.push(b.mesh(pose));
    }
    const contact=new Batch();
    contact.oval(shadow,0,.008,0,.447,.625,.405,.81);
    const blob=contact.mesh(scene,shade);
    const cast=new Batch();
    cast.oval(shadow,-.32,.006,.23,.54,.36,.25);
    cast.oval(shadow,-.67,.007,.47,.31,.272,.215);
    const shadowBody=cast.mesh(scene,shade);
    const patch=new Batch();
    for(const side of [-1,1])for(const end of [-1,1])patch.oval(shadow,wheelX*side,.019,truckZ*end,.112,.156,.64);
    const wheelShadow=patch.mesh(scene,shade);
    const glow=new Batch();glow.oval(0xfff4a8,0,.009,0,.68,.94,.46);
    const flash=glow.mesh(scene,shade);
    // 二节肢体先求脚踝和手套的真实目标，再以膝、肘偏向定关节平面。
    function bend(pair,a,b,pole,len){
      const axis=b.clone().sub(a),distance=axis.length();axis.normalize();
      const joint=a.clone().lerp(b,.5);
      const side=pole.addScaledVector(axis,-pole.dot(axis)).normalize();
      joint.addScaledVector(side,Math.sqrt(Math.max(.0005,len*len-distance*distance*.25)));
      pair.upper.position.copy(a);pair.upper.quaternion.copy(between(a,joint));
      pair.lower.position.copy(joint);pair.lower.quaternion.copy(between(joint,b));
      pair.upper.scale.y=a.distanceTo(joint)/len;pair.lower.scale.y=joint.distanceTo(b)/len;
    }
    function rider(t){
      const fallen=s.mode==='fall',win=s.mode==='done',ready=s.mode==='ready';
      const fall=fallen?smooth(s.after,0,.414):0,sit=fallen?smooth(s.after,.38,.89):0,cheer=win?smooth(s.after,.1,.79):0;
      const firstPush=s.launch<0&&!s.checkpoint?1-unit(s.crouch*2):0;
      const push=firstPush*sin(PI*smooth(s.t,.015,.64));
      const idle=ready?1:firstPush*(1-smooth(s.t,0,.29)),glide=unit(s.speed/22);
      const pop=s.air?1-smooth(s.t-s.launch,.015,.238):0;
      const u=s.flip?unit((s.t-s.flipAt)/turnSec):0,turn=ease(u),flip=sin(PI*turn);
      const clear=smooth(u,0,.204)*(1-smooth(u,.791,1)),aerial=s.air?smooth(s.y,.015,1.42):0;
      const dive=s.air?(1-smooth(s.dy,-5,-.5))*smooth(s.y,.05,.83):0;
      const touch=s.t+s.after-s.landing,impact=touch<.35?sin(touch*18.6)*Math.exp(-touch*8)*s.landPower:0;
      const grind=s.rail>=0,grinding=grind?sin((s.d-s.railAt)*.33):0;
      const pad=ramps[s.pad];
      const incline=pad?Math.atan(1.5*s.y/Math.max(.01,s.d-pad[0])):0;
      const bank=pad?Math.atan((padY(pad,s.d,s.x+.225)-padY(pad,s.d,s.x-.225))/.45):0;
      const yaw=az(s.d)+s.dx*.021;
      const pitch=grade(s.d)+incline;
      const elevation=fallen?Math.max(0,s.y+Math.min(s.dy,0)*s.after-gravity*.5*s.after*s.after):s.boardY;
      const seated=grind||(!s.air&&s.lead===1&&s.d>=leadStart);
      if(seated){
        // 直接在轨面每米一段的折线上找两个接触点。轮子分跨两侧，压弯只动身体。
        const rail=grind?rails[s.rail]:rightRail,half=truckZ*cos(grade(s.d))*cos(az(s.d));
        const contact=d=>{
          const i=Math.floor(d);
          return at(i,railX(rail,i),railTop).lerp(at(i+1,railX(rail,i+1),railTop),d-i);
        };
        const rear=contact(s.d-half),front=contact(s.d+half);
        rig.quaternion.setFromRotationMatrix(mat.lookAt(rear,front,Y));
        rig.position.copy(rear).lerp(front,.5).addScaledVector(Y.clone().applyQuaternion(rig.quaternion),-contactY);
      }else{
        rig.position.copy(at(s.d,s.x+s.skirt,elevation));rig.quaternion.copy(rot(pitch,-yaw,0));
      }
      // 侧空翻时脚掌压着板一起过轴，先收膝再沿弯道伸腿。踢翻板才让板单独旋转。
      const sideFlip=s.flip==='侧空翻',tuck=sideFlip?clear:0;
      const invert=flip*flip*tuck;
      roll.rotation.set(.163*tuck-.304*invert,s.dir*(.178*sin(tau*turn)*tuck-.26*invert),sideFlip?-turn*tau*s.dir:0,'YXZ');
      const freePitch=pop*.289-aerial*.062+.052*flip-.144*dive,bc=seated?identity:rot(freePitch,.054*s.bank,-bank-.057*s.bank);
      if(s.lead&&!seated)bc.slerp(identity,s.lead);
      const toss=fallen?sin(PI*unit(s.after/.56)):0;
      deck.position.set(-s.dir*flip*.093+.94*fall,deckY+.091*pop+.4*toss+.057*tuck,.044*flip+fall*.72);
      const boardTurn=sideFlip?.128*sin(tau*u):-s.dir*turn*tau;
      deck.quaternion.copy(bc).multiply(rot(.6*toss,fall*2.11,boardTurn+fall*tau));
      for(const wheel of wheels)wheel.rotation.x=-s.d/wheelR;
      const bob=reduced||fallen?0:sin(t*(ready?3.14:9.85))*.011;
      const brace=grind?1:s.air?0:s.lead*smooth(touch,0,.09);
      const dip=(.157*s.crouch+.183*impact+.082*brace+.045*push+.069*dive)*(1-fall);
      const lean=(-.31*s.bank+.162*grinding+s.dir*flip*.403)*(1-fall);
      body.position.set(.085*s.bank-s.dir*flip*.082,.753+bob-dip+.085*pop+.146*clear-.24*tuck-.475*fall-.042*idle-.117*sit,.049+.057*dip+.426*fall);
      body.quaternion.copy(rot(-.242-.328*dip-.214*glide+.114*pop+.364*clear+1.87*fall+.35*cheer-.22*dive-.703*sit,
        -.639+.131*s.swing-.35*s.dir*flip-.39*idle+.161*grinding-.714*cheer-.236*sit,lean-.194*fall));
      const hip=(x,y,z)=>V(x,y,z).applyQuaternion(body.quaternion).add(body.position);
      head.position.copy(hip(0,.586,.005));
      head.quaternion.copy(rot(-.014-.127*glide-.204*dip+.094*flip+1.172*fall+.145*cheer-.225*dive-.98*sit,
        -.15-.323*s.bank+.173*grinding-2.42*(1-smooth(s.t,.02,.72))-2*cheer-.392*s.dir*flip-1.92*sit,
        lean*.69-.137*idle+.27*impact-.58*fall+.435*sit));
      for(let j=0;j<2;j++){
        const sign=j?1:-1;
        const flutter=reduced?0:sin(19.8*t+sign)*.086*glide+sin(4.2*t+sign)*.043;
        ears[j].rotation.set(.12+glide*.74+flutter+.226*impact-.23*pop-.37*clear-.7*fall,0,
          -sign*(.279+.13*aerial+flutter)-s.swing*.33);
        const blink=reduced?0:Math.pow(Math.max(0,cos(2.42*t+1.1)),85);
        eyes[j].scale.y=1-.93*blink;
      }
      for(const pair of legs){
        const {sign,foot}=pair;
        const kick=sign===1?Math.max(idle,push):0;
        const loose=clear-tuck,sole=sideFlip?deck.quaternion:bc;
        const ankle=V(.053*sign+kick*.366+loose*sign*.092+.26*sign*fall,
          .143+loose*(sign===1?.258:.33)-kick*.193+.071*fall,
          .302*sign+push*.218+.048*loose*sign-.333*fall).applyQuaternion(sole);
        if(sideFlip)ankle.add(deck.position);
        else ankle.y+=deck.position.y-.4*toss;
        if(fallen)ankle.lerp(V(sign*.241,.334-.212*sit,.061+sign*.09),fall);
        foot.position.copy(ankle);
        foot.quaternion.copy(sole).multiply(rot(-.257*loose+.21*push+.7*fall-.34*sit,(sign===1?-1.27:-.6)*(1-fall)-.32*fall,-.12*loose*sign));
        bend(pair,hip(.114*sign,-.015,0),ankle,V(.66+sign*.51,.24,-.91+sign*.22),.27);
      }
      for(const pair of arms){
        const {sign,hand}=pair;
        const shoulder=hip(sign*.183,.32,0);
        const spread=.45*aerial+.36*clear+(grind?.659:0);
        const offset=V(sign*(.176+.196*spread)+.071*s.swing,
          -.291+.32*spread+sign*(.155*s.bank-.17*grinding+.256*s.dir*flip)+(.15+.45*sign)*fall+.664*cheer,
          .089+sign*.114+.077*glide+sin(t*7+sign)*.021-.161*dive);
        if(sign===1){
          offset.y+=(.251+.072*sin(5*t))*idle;
          offset.z-=.227*idle;
        }
        if(fallen)offset.lerp(V(sign*.292,.093-(.346-.022*sign)*sit,.084+.089*sign),fall);
        if(win)offset.lerp(V(sign*.177,.24,.31*sign),cheer);
        offset.clampLength(.175,.433);
        hand.position.copy(shoulder).add(offset);
        bend(pair,shoulder,hand.position,V(sign*.72,-.37+.65*fall,.91),.22);
        hand.quaternion.copy(between(pair.lower.position,hand.position));
      }
      // 尾尖和围巾取滞后的压弯量，转向后依次越过中线。
      let p=hip(.087,0,.142);
      const base=p.clone();
      for(let j=0;j<tail.length;j++){
        const a=(j+1)/tail.length,q=V(base.x+a*(.469-.24*s.swing)+.081*sin(PI*a),
          base.y-.21*sin(a*PI)+.147*a+.073*sin(t*9-a*4)*a+.1*a*impact+.113*fall+.073*sit+.165*dive*a,
          base.z+.812*a-.107*a*a);
        const part=tail[j];part.position.copy(p);part.scale.y=p.distanceTo(q)+.012;part.quaternion.copy(between(p,q));p=q;
      }
      tip.position.copy(p);tip.quaternion.copy(tail[tail.length-1].quaternion);
      p=hip(-.118,.384,.122);
      const knot=p.clone();
      for(let j=0;j<ribbons.length;j++){
        const a=(j+1)/ribbons.length,q=V(knot.x-a*(.331+.126*s.swing)+sin(t*11-a*4)*.045*a,
          knot.y+a*(-.301+.303*glide)+sin(t*15-a*5)*.069*a+.14*fall*a,knot.z+a*(.297+glide*.337));
        const strip=ribbons[j];
        strip.position.copy(p);strip.scale.y=p.distanceTo(q)+.019;strip.quaternion.copy(between(p,q));p=q;
      }
      const floor=pad?s.y:0;
      wheelShadow.visible=!s.air&&s.rail<0&&s.y-floor<.04&&fall<.13;
      wheelShadow.position.copy(rig.position);wheelShadow.quaternion.copy(rot(pitch,-yaw,bank));
      for(const m of [blob,shadowBody,flash]){
        m.position.copy(at(s.d,s.x+s.skirt,floor+.008));m.quaternion.copy(rot(pitch,-az(s.d),bank));
      }
      if(fallen){
        blob.position.copy(at(s.d-.72*fall,s.x-.94*fall,.01));
        blob.quaternion.multiply(rot(0,-2.11*fall,0));
        shadowBody.position.copy(at(s.d-.391*fall,s.x+.374*fall,.012));
        if(s.after>.56){
          wheelShadow.visible=true;wheelShadow.position.copy(blob.position);wheelShadow.quaternion.copy(blob.quaternion);
        }
      }
      // 过凸坡时能看见轮子背后的投影。随离地间隙缩短，影子逐渐回到板下。
      const slopeLight=smooth(s.d,rightEnd-6,rightEnd+1)*(1-smooth(s.d,rightEnd+10,leftEntry));
      const cast=slopeLight*smooth(elevation,0,.24);
      if(cast){
        const d=s.d-cast*(.66+.23*elevation);
        blob.position.copy(at(d,s.x,.014));
        blob.quaternion.copy(rot(grade(d),-az(d),0));
        shadowBody.position.copy(blob.position);
        shadowBody.quaternion.copy(blob.quaternion);
      }
      blob.scale.set(1+.07*elevation,1,1-.09*elevation-.38*cast);
      shadowBody.scale.set(1-.22*elevation,1,1-.26*elevation+.44*fall);
      flash.visible=!reduced&&touch<.228&&!s.lead&&rails[s.rail]!==rightRail;
      if(flash.visible)flash.scale.setScalar(1.7*sin(PI*touch/.229));
    }
    function chase(){
      const start=1-smooth(s.t,.025,.695);
      const lift=s.mode==='done'?smooth(s.after,.04,1.46):0;
      const stop=s.mode==='fall'?smooth(s.after,.017,.693):0;
      const air=smooth(s.boardY,railTop,1.55),slow=reduced?.26:1;
      const u=s.flip?(s.t-s.flipAt)/turnSec:1;
      const spin=sin(PI*unit(u));
      // 进坡时先升高机位。以坡后绿轨所在一侧为观察点，侧翻中不绕到另一侧。
      const d=s.d,pad=ramps.find(([a,z])=>d>a-7&&d<z+43);
      const crest=pad?smooth(d,pad[0]-7,pad[1]+3)*(1-smooth(d,pad[1]+17,pad[1]+43)):0;
      const entry=pad&&rails.find(([a])=>a>pad[1]&&a<pad[1]+32);
      const side=entry?Math.sign(entry[2]):0;
      const bend=entry?Math.max(0,side*(az(entry[0])-az(d))-.16):0;
      const angle=side*(mix(small?.10:.14,.34,smooth(side*s.camX,-1.64,1.96))-.39*bend);
      // 右轨末端越过凸坡前先俯看下一条左轨和中道的墩脚。
      const preview=smooth(d,rightEnd-24,rightEnd-4)*(1-smooth(d,rightEnd+6,leftEntry+3));
      // 贴近障碍两端时从将要碰到的外轮一侧看过去，露出板鼻和底座。
      const block=blocks.find(([z])=>d>z-16&&d<z+9);
      const close=block?Math.sign(block[1]-s.camX)*smooth(d,block[0]-16,block[0]-3)*(1-smooth(d,block[0],block[0]+9))*
        (1-smooth(abs(abs(block[1]-s.camX)-block[2]/2),.27,1.08))*(1-smooth(s.camH,.05,.79)):0;
      const orbit=-(small?.465:.635)*start-lift*1.22-.328*stop+
        slow*(mix(-s.camTurn*.133-.194*spin*s.dir-air*.072,angle,crest)-.065*preview+.365*close);
      const L=(small?6.31:6.84)-start*(small?1.1:1.15)-lift*1.47+.235*air+.53*crest+.77*preview;
      const tangent=az(d),slope=grade(d)*.73+(H(d+17)-H(d))*.014;
      const base=at(d,mix(small?.59*s.camX+.34*s.x:.69*s.camX,(small?.92:.78)*mix(s.camX,s.x,.67),crest)-
        preview*s.camX*(small?.11:.22));
      const q=rot(slope,-tangent,0);
      const impact=s.t+s.after-s.landing;
      const rebound=impact<.3&&!s.lead&&rails[s.rail]!==rightRail?sin(impact*24)*Math.exp(-impact*13)*.109*s.landPower*slow:0;
      const follow=mix(s.camH,s.boardY,.85*smooth(d,leadStart-9,leadStart)*(1-smooth(d,leadStart+4,leadStart+11)));
      const lower=.52*smooth(d,rightEnd-3,rightEnd+4)*(1-smooth(d,rightEnd+8,leftEntry));
      const height=(small?2.59:2.46)+start*.036+follow*.62-rebound-.539*stop-.456*lift+1.52*crest+
        3.15*preview+.84*abs(close)-lower;
      const aim=(small?1.61:1.674)-(small?.347:.222)*start+follow*.53-rebound-.413*stop-.337*lift-.114*spin+
        (small?.3:.57)*preview-.32*lower;
      camera.position.copy(V(L*sin(orbit),height,L*cos(orbit)).applyQuaternion(q)).add(base);
      const target=V(-(small?.43:1.32)*start-.099*s.camTurn,aim,0).applyQuaternion(q).add(base);
      camera.lookAt(target);
      camera.rotateZ(slow*(-s.camBank*.046+spin*.049*s.dir-.056*stop));
      camera.fov=(small?62:49)+unit(s.speed/22)*4.7+.62*smooth(s.boardY,0,railTop)+air*1.08;
      camera.aspect=w/h;camera.updateProjectionMatrix();camera.updateMatrixWorld();
    }
    const project=p=>{
      const a=p.clone().project(camera);
      return {x:(1+a.x)*w*.5,y:(1-a.y)*h*.5,z:a.z};
    };
    function update(){
      const t=s.t+(reduced?0:s.idle)+s.after;
      for(const [d,m] of batches)m.visible=d>s.d-34&&d<s.d+121;
      for(const {m,d,x} of clouds){m.visible=d>s.d-25&&d<s.d+115;m.position.x=x+sin(t*.102+d)*1.32;}
      for(const {m,d,v,angle} of mills){
        m.visible=d>s.d-24&&d<s.d+101;m.rotation.z=t*v+angle;
      }
      for(const {g,m,base} of crystals){
        m.visible=g.d>s.d-6&&g.d<s.d+90&&!s.collected.has(g);
        m.rotation.y=t*3.2+g.d;m.position.y=base+.071*sin(t*3.79+g.d);
      }
      rider(t);chase();
    }
    function sky(c){
      const v=c.createLinearGradient(0,0,0,h*.66);
      v.addColorStop(0,'#6996ae');v.addColorStop(.265,'#ffc397');
      v.addColorStop(.62,'#ffdfa2');v.addColorStop(1,'#ed906f');
      c.fillStyle=v;c.fillRect(0,0,w,h);
      const sun=project(V(.31,.17,-1).multiplyScalar(118).add(camera.position));
      if(sun.z>1||sun.z<0)return;
      const r=h*.064;
      const g=c.createRadialGradient(sun.x,sun.y,.3*r,sun.x,sun.y,6*r);
      g.addColorStop(0,'#fffed5');g.addColorStop(.23,'#fff39abb');g.addColorStop(1,'#ffb44900');
      c.fillStyle=g;c.fillRect(0,0,w,h);oval(c,sun.x,sun.y,r,r,'#fffbea');
    }
    function dust(c){
      if(reduced)return;
      c.save();
      const t=s.t;
      const scale=small?.75:1;
      function glint(p,r,col){
        path(c,[p.x,p.y-r,p.x+r*.19,p.y-r*.2,p.x+r*.71,p.y,p.x+r*.19,p.y+r*.2,
          p.x,p.y+r,p.x-r*.19,p.y+r*.2,p.x-r*.71,p.y,p.x-r*.19,p.y-r*.2],null,0,col);
      }
      for(const {m,g} of crystals){
        if(!m.visible||g.d<s.d||g.d>s.d+22)continue;
        const p=project(m.position);
        if(p.z>1||p.z<0)continue;
        const r=h/(g.d-s.d+6.6);
        glint({x:p.x+r*.13,y:p.y-r*.12},r*(.089+.057*sin(t*9.3+g.d)),'#fffada');
      }
      if(s.rail>=0){
        // 后轴踏上轨面前由前轴擦出火星。沿板的局部正 Z（轨道切线反向）拖出余焰。
        const rail=rails[s.rail],outer=Math.sign(rail[2]),distance=s.d-s.railAt;
        const axle=s.d-rail[0]<truckZ?-truckZ:truckZ;
        const spark=(side,d,spread,lift)=>{
          const age=d/s.speed;
          return project(V(side*(.132+d*spread),contactY+age*(lift-10*age),axle+d)
            .applyQuaternion(rig.quaternion).add(rig.position));
        };
        for(let i=0;i<29;i++){
          const span=3.75+.48*sin(i*1.37),d=(distance+i*2.347)%span;
          if(d>=distance)continue;
          const side=outer?(i%4?outer:-outer):i%2?1:-1;
          const spread=.213+.113*sin(i*3.42),lift=1.38+1.04*sin(i*1.85);
          const end=Math.min(distance,d+.365+.17*cos(i*3.04));
          const p=spark(side,d,spread,lift),q=spark(side,end,spread,lift);
          c.globalAlpha=1-smooth(d/span,.35,1);
          path(c,[p.x,p.y,q.x,q.y],i%5?'#fff9c9':'#8cfff3',scale*(2.47-1.1*d/span));
        }
        c.globalAlpha=1;
        for(const side of [-1,1]){
          const p=spark(side,0,0,0),q=spark(side,Math.min(distance,.56+.17*sin(55*t+side)),.14,.91);
          path(c,[p.x,p.y,q.x,q.y],'#ffb64a',scale*5);
          path(c,[p.x,p.y,q.x,q.y],'#fffad9',scale*2.2);
          glint(p,scale*(9+6*sin(69*t+side)),'#fff9c6');
        }
      }
      const touch=raw(s.t+s.after-s.landing,0,.37);
      if(touch<1&&s.rail<0&&!s.lead){
        for(let i=0;i<13;i++){
          const sign=i%2?1:-1,d=s.d-.15-touch*(1.6+sin(i*11.11)*.8);
          const x=s.x+s.skirt+sign*(.23+touch*(.566+.372*sin(i*27.43)));
          const p=project(at(d,x,s.y+.045+sin(PI*touch)*(.13+.114*cos(i*24))));
          const r=(.7+.3*sin(i))*scale;
          c.globalAlpha=.78*(1-touch);
          oval(c,p.x,p.y,9*r,3.8*r,'#fff6ca');
        }
        c.globalAlpha=1;
      }
      if(s.pick&&t-s.pickAt<.296){
        const u=(t-s.pickAt)/.296;
        for(let i=0;i<8;i++){
          const a=tau*i/8+t*4.12;
          const p=project(at(s.d-.33,s.pick.x+cos(a)*(.25+.49*u),s.pick.y+.34*u+sin(a)*.47*u));
          glint(p,(1-u)*scale*9,'#fffa94');
        }
      }
      if(s.flip){
        const u=unit((t-s.flipAt)/turnSec);
        if(u>.093&&u<.932){
          for(let i=0;i<8;i++){
            const a=tau*.125*i;
            const p=project(at(s.d-.3,s.x+.97*cos(a+t*4.14),s.y+.79+.97*sin(a+t*4.14)));
            glint(p,scale*(i%2?3.5:6.5)*sin(PI*u),'#fff6a1');
          }
        }
      }
      if(s.mode==='fall'){
        if(s.after<.31){
          const hit=project(V(0,s.hit.y,footDepth).applyMatrix4(orient(s.hit.d,s.hit.x,0))),u=s.after/.31;
          c.globalAlpha=1-u;
          for(let i=0;i<9;i++){
            const a=i*tau/9+.32,r=scale*(18+31*u)*(i%2?.7:1);
            path(c,[hit.x+r*.44*cos(a),hit.y+r*.44*sin(a),hit.x+r*cos(a),hit.y+r*sin(a)],'#ffdc66',scale*4);
          }
          glint(hit,scale*(23-12*u),'#fffce7');
          c.globalAlpha=1;
        }
        const p=project(head.getWorldPosition(V(0,0,0)));
        for(let j=0;j<4;j++){
          const a=tau*j/4+s.after*4.82,r=small?34:45;
          glint({x:p.x+r*cos(a),y:p.y-r*1.21+r*.274*sin(a)},scale*13,'#fff078');
        }
      }
      if(s.mode==='done'){
        for(let i=0;i<89;i++){
          const u=unit(s.after)*((s.after*.519+i*.723)%1),x=w*(.5+.493*sin(9.78*i)+u*.042);
          c.save();c.translate(x,h*u);c.rotate(i*9+s.after*(i%7));
          c.fillStyle=['#fff29a','#f67538','#dff7e1','#43d3c7'][i%4];c.fillRect(0,0,6,12);c.restore();
        }
      }
      if(s.mode==='run'&&s.speed>17){
        for(let i=0;i<15;i++){
          const u=(s.t*1.71+i*.303)%1,sign=i%2?-1:1;
          const dx=sign*w*(.379+u*.16),dy=h*(.28+sin(i*67.1)*.282)*(.55+u*.57);
          c.globalAlpha=.154*sin(PI*u)*unit((s.speed-17)/5);
          path(c,[w*.5+dx,h*.42+dy,w*.5+dx*1.104,h*.42+dy*1.104],'#fff4d7',1.8);
        }
      }
      c.restore();
    }
    function render(c,renderer){
      update();sky(c);renderer.render(scene,camera);
      c.drawImage(renderer.domElement,0,0,w,h);dust(c);
      const left=nextLeft();
      if(s.mode!=='run'||!left&&!canFlip())return;
      const p=project(deck.getWorldPosition(V())),k=small?.82:1;
      c.save();c.translate(p.x,p.y+5);c.scale(k,k);
      if(left){
        path(c,[-66,-3,-51,-14,-52,-6,-37,-4,-41,7,-54,5,-55,14],'#123c48',4,'#94ffda');
      }else{
        const angle=.18+.65*flipTime();
        for(const side of [-1,1]){
          c.save();c.scale(side,1);c.beginPath();
          c.ellipse(0,0,75,37,0,-.62*angle,angle);
          c.lineWidth=8;c.strokeStyle='#754124b0';c.stroke();
          c.lineWidth=5;c.strokeStyle='#ffcb31';c.stroke();
          c.lineWidth=2;c.strokeStyle='#fffcc3';c.stroke();
          path(c,[75,-12,78,-3,84,0,78,3,75,12,72,3,66,0,72,-3],null,0,'#fffcc3');
          c.restore();
        }
      }
      c.restore();
    }
    return {render};
  }

  function guidance(){
    const fork=s.d>rightEnd-12&&s.d<forkEnd+reach(forkEnd);
    if(s.air){
      if(s.flip)return s.t-s.flipAt<turnSec?'收腿 · 等板面回正':'收板 · 准备落地';
      if(s.lowPop&&!fork)return s.d<ramps[0][1]?(s.late?'等金坡亮圈再翻':'离轨太低 · 等金坡'):'腾空太短 · 先落地';
      if(s.late)return '本跳已错过 · 等待接地';
      if(canFlip())return '现在翻板 · 转向可侧翻';
      return fork?'中道有墩 · 两侧可过':'已过翻板时机 · 准备落地';
    }
    if(s.prep)return '松开起跳';
    if(nextLeft())return '再左移一次 · 绕过条纹墩';
    if(fork&&s.x>forkRight)return s.d<leftEntry-7?'中道有墩 · 两侧可过':'保持右道 · 绕过条纹墩';
    if(s.rail===0&&s.d>rails[0][1]-17)return '起跳再翻 · 或等金坡';
    if(s.rail>=0)return '松开离轨 · 也可起跳';
    if(s.pad>=0)return '金坡自动起跳 · 等黄圈';
    if(ramps.some(([a,z,x,r])=>a<s.d+18&&z>s.d&&abs(s.x-x)<r/2))return '前方金坡 · 上坡自动起跳';
    const hazard=blocks.find(([d,x,width])=>d>s.d&&d<s.d+23.5&&abs(s.x-x)<width*.5+halfBoard);
    if(hazard)return '条纹墩 · 横移或跳起';
    const rail=rails.find(([a,z])=>a<s.d+26&&z>s.d+3);
    if(rail){
      const offset=railX(rail,s.d)-s.x;
      if(abs(offset)>1.16)return (offset<0?'向左':'向右')+'靠轨 · 按住磨轨';
      return pressed('grind')?'保持按住 · 即将上轨':'按住磨轨，沿绿轨滑行';
    }
    return '跳起后翻板 · 落稳得分';
  }
  function hud(c){
    const milk='#fff9dc',ink='#143641',mint='#84f6d5',honey='#ffce55';
    const wait=s.mode==='ready',paused=s.mode==='paused',lost=s.mode==='fall',won=s.mode==='done';
    const play=s.mode==='run',x0=w/2,sz=small?1:1.26;
    function big(text,x,y,size,color=milk,align='left',stroke=0){
      c.save();c.translate(x,y);c.transform(1,0,-.116,1,0,0);
      c.font='900 '+size+'px '+uiFont;c.textAlign=align;c.textBaseline='middle';
      c.shadowColor='#182631bc';c.shadowBlur=size*.169;c.shadowOffsetY=size*.093;
      if(stroke){c.lineWidth=stroke;c.strokeStyle='#1f303fc9';c.strokeText(text,0,0);}
      c.fillStyle=color;c.fillText(text,0,0);c.restore();
    }
    function seal(x,y,k){
      c.save();c.translate(x,y);c.scale(k,k);
      for(const sign of [-1,1]){
        for(let j=0;j<3;j++){
          const a=sign*11,b=sign*(26-j*4),u=-5+j*5;
          path(c,[a,u,b,u-2],milk,3.2);
        }
      }
      c.rotate(-.08);box(c,-10,-8,20,16,2,honey);
      path(c,[-8,-5,0,.6,8,-5],ink,2.1);c.restore();
    }
    function plate(x,y,b,h,col,r=10,edge){
      c.save();c.translate(x,y);c.transform(1,0,-.122,1,0,0);
      box(c,-b/2,-h/2,b,h,r,col,edge,1.3);c.restore();
    }
    const film=c.createLinearGradient(0,0,0,h);
    film.addColorStop(0,'#1c243d9e');film.addColorStop(.196,'#1f365000');
    film.addColorStop(.703,'#472e4400');film.addColorStop(1,'#0e253bd4');
    c.fillStyle=film;c.fillRect(0,0,w,h);
    const r=Math.hypot(w*.5,h*.5);
    const vignette=c.createRadialGradient(x0,h*.446,r*.41,x0,h*.446,r*1.12);
    vignette.addColorStop(0,'#48254700');vignette.addColorStop(.69,'#41244016');vignette.addColorStop(1,'#291c4158');
    c.fillStyle=vignette;c.fillRect(0,0,w,h);
    if(paused){c.fillStyle='#13274154';c.fillRect(0,0,w,h);}
    if(lost&&s.after<.31&&!reduced){c.fillStyle='rgba(255,111,55,'+(.35*(1-s.after/.31))+')';c.fillRect(0,0,w,h);}
    const top=small?32:49;
    seal(small?37:60,top,small?.738:1.08);
    big('风轮快递',small?61:97,top+1,small?21.5:31);
    const speed=Math.round((play||paused?s.speed:0)*3.6);
    plate(small?56:81,small?63:89,small?78:94,small?22:26,'#0b3342e0',6);
    label(c,speed+' km/h',small?56:81,small?64:90,small?13:15,mint,800,'center');
    const scoreX=w-(small?63:105),scoreY=small?30:49,active=!reduced&&s.points>0?1-smooth(s.t-s.noteAt,.02,.28):0;
    big(s.score.toLocaleString('en-US'),scoreX,scoreY+1,(small?27:45)+active*3,milk,'right');
    const bx=scoreX-(small?21:28),by=small?62:93;
    plate(bx,by,small?40:56,small?23:29,honey,5);
    label(c,'×'+s.combo,bx,by+.5,small?15:19,ink,900,'center');
    if(s.t-s.pickAt<.34&&play)big('+50',bx-(small?24:39),by,small?14:22,honey,'right');
    const pauseX=w-(small?31:50);
    if(play||wait||paused)oval(c,pauseX,top,small?18.5:24,small?18.5:24,'#0e3043b8','#fff5d88a',1.5);
    if(paused||wait)path(c,[pauseX-4*sz,top-6*sz,pauseX+6*sz,top,pauseX-4*sz,top+6*sz],null,0,milk);
    else if(play)for(const sign of [-1,1])box(c,pauseX+sign*3.7*sz-2,top-6*sz,4,12*sz,1.5,milk);
    const y=small?86:66,bar=small?146:307;
    big(Math.min(goal,Math.floor(s.d))+' / '+goal+' m',x0,y-(small?22:25),small?13:19,milk,'center');
    box(c,x0-bar*.5,y-3,bar,6,3,'#183447c4');
    if(s.d>0)box(c,x0-bar*.5,y-3,bar*unit(s.d/goal),6,3,mint);
    for(const d of [0,...gates,goal]){
      const x=x0-bar*.5+bar*d/goal,r=d===goal?5:3.5;
      c.save();c.translate(x,y);c.rotate(PI/4);
      box(c,-r,-r,r*2,r*2,1,s.d>=d?mint:milk,ink,1.22);c.restore();
    }
    const noteAge=s.t-s.noteAt;
    if(play&&s.notice&&noteAge<1.28){
      const lift=reduced?0:8*(1-smooth(noteAge,0,.14));
      const reward=s.reward&&s.reward.at>=s.launch&&s.t-s.reward.at<.82?s.reward:null;
      const text=reward?reward.text:s.notice,pts=reward?reward.value:s.points;
      const ty=(small?137:143)+lift;
      c.save();c.globalAlpha=1-smooth(noteAge,1,1.28);
      big(text+(pts?'  +'+pts:''),x0,ty,(small?21.5:31)+active*2,s.late?'#ffec8b':milk,'center',small?3:4);
      if(reward&&s.notice!==reward.text)big(s.notice+(s.points?'  +'+s.points:''),x0,ty+(small?30:39),small?15:21,mint,'center',3);
      c.restore();
    }
    if(play||wait){
      for(const [id,x,y,r] of buttons()){
        const on=pressed(id)||id==='grind'&&s.rail>=0||id==='flip'&&s.flip&&s.t-s.flipAt<turnSec;
        const arrow=id==='left'||id==='right',jump=id==='jump',flip=id==='flip';
        const accent=id==='grind'?mint:jump?honey:'#fff1d2';
        const fill=on?accent:'#123643d5';
        c.save();c.translate(x,y);if(on)c.scale(.925,.925);
        oval(c,0,4,r,r,'#0c202a9a');
        oval(c,0,0,r,r,fill,on?'#ffffff':arrow?'#fff8e892':accent,on?3:1.79);
        if(arrow){
          const dir=id==='left'?-1:1;
          path(c,[-6*dir,-17,5*dir,-6,-6*dir,5],on?ink:milk,4.7);
          label(c,small?(dir===1?'右':'左'):(dir===1?'D':'A'),0,18,small?14:16,on?ink:milk,820,'center');
        }else{
          const title=jump?'起跳':flip?'翻板':'磨轨';
          const col=on?ink:accent;
          if(small){
            if(jump)path(c,[-10,-10,0,-19,10,-10],col,3.3);
            else if(flip){
              c.beginPath();c.arc(0,-11,7,-.47*PI,1.1*PI);c.strokeStyle=col;c.lineWidth=2.75;c.stroke();
              path(c,[-2,-21,5,-18,-2,-14],null,0,col);
            }else{
              path(c,[-11,-11,11,-11,-11,-11,-11,-7],col,3.1);
              path(c,[11,-11,11,-7],col,3.1);
              path(c,[-6,-17,6,-17],col,2.6);
            }
          }else label(c,jump?'空格':flip?'F':'E',0,jump?-12:-10,jump?16:21,col,850,'center');
          label(c,title,0,small?10:jump?14:13,jump?20:17,col,840,'center');
          if(flip&&canFlip()||jump&&s.prep>0){
            c.lineWidth=4;c.strokeStyle=jump?milk:honey;
            c.beginPath();c.arc(0,0,r+5,-PI*.5,-PI*.5+tau*(jump?unit(s.prep/.24):flipTime()));c.stroke();
          }
        }
        c.restore();
      }
    }
    if(play){
      const guide=guidance(),tx=small?130:x0,ty=small?570:658;
      const n=small?14.5:18;
      c.font='720 '+n+'px '+uiFont;
      const textW=c.measureText(guide).width;
      box(c,tx-textW/2-16,ty-18,textW+32,36,19,guide.includes('墩')?'#8b302fef':'#103742e0');
      label(c,guide,tx,ty+1,n,milk,720,'center');
    }else{
      const px=wait&&small?132:x0,py=small?(wait?566:604):646;
      if(lost||paused||won){
        big(paused?'已暂停':lost?'撞上条纹墩':'投递成功！',x0,small?161:154,small?30:43,lost?'#ffdd8d':milk,'center',5);
        const detail=won?'翻板 '+s.tricks+' 次   ·   '+s.score.toLocaleString('en-US')+' 分':
          lost?(s.hit.edge?s.hit.edge+' · 提前换道或跳起':'下次试试提前换道或起跳'):'进度已保留';
        big(detail,x0,small?201:204,small?17:22,milk,'center',3);
      }
      if(!lost||s.after>=.38){
        const text=wait?'出发':paused?'继续滑行':won?'再送一趟':s.checkpoint?'从 '+s.checkpoint+' m 重试':'重新出发';
        const b=small?wait?187:235:240;
        plate(px,py+5,b,small?49:55,'#8e4b2b',15);
        plate(px,py,b,small?49:55,honey,15,'#fff1c1');
        const ay=py+1;
        label(c,text,px-9,ay,small?21:23,ink,900,'center');
        for(let i=0;i<2;i++){
          const ax=px+b/2-37+10*i;
          path(c,[ax,ay-6,ax+6,ay,ax,ay+6],ink,3.3);
        }
      }
    }
  }
  function draw(c){
    c.save();stage??=makeStage3D();world??=makeWorld();
    world.render(c,stage.renderer(c,w,h));hud(c);c.restore();
  }
  // 使用相同的双指操作演示，接手时宿主可以只释放这两个指针。
  function replay(frame){
    const f=frame-48;
    function press(action,id=1){
      const [,x,y]=buttons().find(b=>b[0]===action);
      down({id,x,y});
    }
    if(f===0||f===710){down({id:1,x:w*.5,y:h*.8});up({id:1});}
    if([46,248,438,798].includes(f))press('grind',2);
    if([164,354,566,872].includes(f))up({id:2});
    if([224,586,778].includes(f))press('left');
    if(f===744)press('jump');
    if([394,412,938].includes(f))press('right');
    if([238,410,432,600,756,794,948].includes(f))up({id:1});
    if([168,406,764,924].includes(f)){press('flip',2);up({id:2});}
    return f>=1140;
  }
  return {state:s,get w(){return w;},get h(){return h;},resize,draw,tick,down,move,up,
    key,release,blur:pause,describe,replay,dispose(){stage?.dispose();}};
}
