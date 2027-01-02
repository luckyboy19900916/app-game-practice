// The course is parametrised by travel along its centreline. The boat integrates
// transverse acceleration and drag in small substeps, including between 30 Hz captures.
function reedChannel(){
 const r=11.76,length=r*TAU,angle=s=>s/r-.38
 const stations=[5.7,14.3,22.7,31.9,40.4,49.4,58.77,67.4]
 const offsets=[-.87,1.28,-1.37,-.19,1.52,-1.45,1.26,-.85]
 const radii=s=>r+.236*cos(2*angle(s)+.6)+.191*sin(3*angle(s))
 const place=(s,lane=0,y=0)=>{
   let a=angle(s),d=radii(s)+lane
   return V(sin(a)*d,y,cos(a)*d)
 }
 function gate(i,t){
   let lane=offsets[i]+(.126+.023*i)*sin(.87*t+2.1*i)
   return {pos:place(stations[i],lane),a:angle(stations[i]),lane}
 }
 const district=['松亭埠','枫叶汀','穿云桥','云栈','芦花滩','望月渡','长明塔','栖月屿']
 return {r,length,angle,stations,offsets,gate,radii,place,district}
}
function moonVoyage(){
 const course=reedChannel(),ship=moonFerry(),panel=ferryPanel(command),free=driftingCamera(ship)
 const group=branch(scene)
 let banks=null,lanterns=null,state=null,tipText='',atTip=0,prevDay=0
 let touch=new Map(),angleDrag=null,best={score:0,time:0}
 const vault='isle.moonFerry.1'
 try{
   let b=JSON.parse(localStorage.getItem(vault))
   if(b&&Number.isInteger(b.score)&&b.score>=0&&b.score<=1400&&Number.isFinite(b.time)&&b.time>0)best=b
 }catch{}
 function fresh(){
   return {s:0,elapsed:0,speed:0,lane:0,vx:0,at:course.place(0),head:course.angle(0)-PI/2,events:[],marks:Array(8).fill(0),n:0,score:0,count:0,perfect:0,run:0,level:0,total:0,pair:0,combo:0,
    can:false,ready:true,travel:false,finish:false,paused:false,lastCatch:-3,lead:0,bonus:0,zoom:0,angle:0,tilt:0,shake:0,pop:0,finishAt:0,view:0,record:false,starts:clock}
 }
 function clear(){
   touch.clear();angleDrag=null;tipText='';group.visible=false;panel.clear();free.clear()
   if(state||phase==='roam'){
     cat.rotation.set(0,0,0,'XYZ');head.rotation.x=0;parts.pawR.rotation.z=0
     state=null
   }
 }
 function start(){
   reset('ferry');hidden=false;state=fresh()
   panel.action(true);group.visible=true
   if(!banks){banks=cloudHarbor(group,course);lanterns=lightsOnWater(group,course)}
   state.starts=clock;last=null
 }
 function cue(text,duration=1.06){tipText=text;atTip=clock+duration}
 function sail(){
   if(!state)return
   if(state.finish){start();return}
   if(state.paused){pause();return}
   if(state.ready){
     state.travel=true;state.ready=false
     keys.clear();touch.clear()
     sound.cue('splash');sound.cue('glow')
     state.started=clock
     cue('第一盏在左边　·　驶入金圈后收灯',2.04)
     return
   }
   pull()
 }
 function pause(){
   if(!state||state.finish||state.ready)return
   state.paused=!state.paused;state.travel=!state.paused;keys.clear();touch.clear();angleDrag=null
   if(!state.paused){state.angle=state.tilt=0}
   tipText='';sound.cue('tap')
 }
 function command(a,id){
   if(a!=='up'&&a!=='rest')sound.enable()
   if(a==='start'){start();return}
   if(!state)return
   if(a==='sail')sail()
   if(a==='pause')pause()
   if(a==='home')reset('island')
   if(a==='view'){state.view=(state.view+1)%3;cue(['跟船','临水','俯瞰'][state.view],.8)}
   // A new steering press always supersedes the previous rudder. Supporting
   // this explicitly also recovers if a platform loses an earlier pointer-up.
   if(a==='left'||a==='right'){
     for(const [key,mode] of touch)if(mode==='left'||mode==='right')touch.delete(key)
   }
   if(a==='left'||a==='right'||a==='slow'||a==='fast')touch.set(id,a)
   if(a==='rest')touch.clear()
   if(a==='up')touch.delete(id)
 }
 function sample(){
   let g=state
   g.at.copy(course.place(g.s,g.lane))
   if(g.n<8){
    const aim=course.gate(g.n,g.elapsed)
    g.ax=aim.lane;g.dz=course.stations[g.n]-g.s;g.dx=aim.lane-g.lane
    g.can=g.travel&&abs(g.dx)<=.94&&abs(g.dz)<=1.08
   }else{g.ax=g.dx=g.dz=0;g.can=false}
 }
 function result(mark){
   let g=state,i=g.n,good=mark>0
   const duo=good&&i%2===1&&g.marks[i-1]>0
   let points=good?(mark===2?150:100)+(duo?50:0):0
   g.marks[i]=mark;g.score+=points;g.count+=Number(good);g.perfect+=Number(mark===2);g.pair+=Number(duo)
   g.run=good?g.run+1:0;g.combo=max(g.combo,g.run)
   g.events.push({i,t:g.elapsed,s:g.s,x:g.lane,aim:g.ax,dx:g.dx,dz:g.dz,mark,points,duo,score:g.score,v:g.speed})
   g.n++
   if(good){
      g.lastCatch=g.elapsed;g.bonus=duo?1.42:0
      cue((duo?'双灯顺流':mark===2?'正中灯心':'花灯入舟')+'　+'+points,1.39)
      lanterns.fire(g.at.x,g.at.z);lens.lake.wake(g.at,clock,1.28)
      sound.cue(duo?'release':'light',g.lane*.22)
   }else{
      cue(abs(g.dx)>.94?'擦过灯门　跟着水面箭头转向':'错过了　下一盏亮金时按空格',1.62)
      sound.cue('flap')
   }
   sample()
 }
 function pull(){
   let g=state
   if(!g?.travel||g.n>=8)return
   sample()
   if(g.can){result(abs(g.dx)<=.36&&abs(g.dz)<=.35?2:1);return}
   if(g.dz>1.08)cue('稍早　等灯圈亮起再按一次',.74)
   else cue((g.dx<0?'向左':'向右')+'靠近灯心',.55)
   sound.cue('tap')
 }
 function moor(){
   let g=state
   g.s=course.length;g.travel=false;g.finish=true;g.finishAt=clock;sample()
   g.record=g.score>best.score||(g.score===best.score&&(best.time===0||g.elapsed<best.time))
   if(g.record){best={score:g.score,time:g.elapsed};try{localStorage.setItem(vault,JSON.stringify(best))}catch{}}
   keys.clear();touch.clear();sound.cue('release');sound.cue('purr')
 }
 function update(dt){
   if(phase==='trail'){group.visible=false;return}
   if(phase==='roam'){free.move(dt);return}
   if(phase!=='ferry'||!state){group.visible=false;ship.pose(clock,dt,null);return}
   let g=state
   const holds=(c,a,b)=>keys.has(a)||keys.has(b)||[...touch.values()].includes(c)
   const rudder=Number(holds('right','KeyD','ArrowRight'))-Number(holds('left','KeyA','ArrowLeft'))
   const slow=holds('slow','KeyS','ArrowDown'),fast=holds('fast','KeyW','ArrowUp')
   g.rudder=rudder
   let remain=dt
   while(remain>.0000001&&g.travel){
     const step=min(remain,1/120);remain-=step
     const flow=.12*sin(g.s*.36)+.109*cos(g.elapsed*1.21)
     const throttle=(slow?.68:fast?2.58:1.62)+(g.bonus>0&&!slow?.49:0)
     g.speed=damp(g.speed,throttle,slow?5.7:2.92,step)
     g.vx=damp(g.vx,rudder*2.49+flow,rudder?6.42:7.2,step)
     g.s+=step*g.speed;g.elapsed+=step;g.bonus=max(0,g.bonus-step)
     g.lane+=step*g.vx
     if(abs(g.lane)>2.266){g.lane=clamp(g.lane,-2.266,2.266);g.vx=0}
     sample()
     if(g.n<8&&g.dz< -1.08)result(-1)
     if(g.s>=course.length){moor();break}
   }
   sample()
   let direction=course.angle(g.s)-PI/2-clamp(atan2(g.vx,g.speed+.21)*.67,-.65,.65)
   g.head=damp(g.head,direction,5.13,dt)
   g.pop=sin(PI*clamp((g.elapsed-g.lastCatch)/.8))
   if(!g.paused&&g.can&&!g.wasReady)sound.cue('glow',g.lane*.21)
   g.wasReady=g.can
   banks.tick(clock,g.at);lanterns.update(clock,g);ship.pose(clock,dt,g)
 }
 function camera(def,mid){
   let g=state,s=g.s,a=course.angle(s),f=V(cos(a),0,-sin(a)),b=V(sin(a),0,cos(a)),w=cam.aspect
   let heading=0,range=5.37,lift=2.922,along=1.52,bias=.542,insight=.88,base=.446,fov=46,fit=1.25,ap=.275
   if(g.view===1){
      range=4.39;lift=1.58;along=1.05;bias=.51;insight=.56;base=.575;fov=49;ap=.42
   }
   if(g.view===2){
      range=6.4;lift=8.76;along=1.46;bias=.69;insight=1.14;base=.09;fov=43;fit=1.13
   }
   if(g.ready){
      const age=clock-g.starts
      range=3.57;lift=1.59;along=.42;bias=1.8+.31*cos(age*.6);insight=.24;base=.528;fov=39;fit=1.41;ap=.69
   }else if(g.finish){
      const since=clock-g.finishAt,step=soft(.12,3.31,since)
      range=lerp(5.8,1.21,step);lift=lerp(3.7,2.11,step);along=.19
      bias=lerp(1.6,6.61,step);insight=.71;base=.707+.561*step;fov=42;fit=1.64;ap=.298
   }
   const center=course.place(s,g.lane*(g.ready||g.finish?1:.67))
   def.copy(center).addScaledVector(f,-range).addScaledVector(b,bias)
   mid.copy(center).addScaledVector(f,along).addScaledVector(b,-insight)
   def.y=lift;mid.y=base
   if(g.paused){
      mid.copy(g.at);mid.y=.498
      def.sub(mid).applyAxisAngle(up,g.angle).multiplyScalar(1+g.tilt).add(mid)
   }
   return [fov,ap,fit]
 }
 function dragStart(e){
   if(!state)return
   if(state.paused)angleDrag={x:e.clientX,y:e.clientY,a:state.angle,h:state.tilt}
   else if(state.travel)pull()
 }
 function dragMove(e){
   if(!state?.paused||!angleDrag)return
   state.angle=angleDrag.a-(e.clientX-angleDrag.x)*.01
   state.tilt=clamp(angleDrag.h+(e.clientY-angleDrag.y)*.004,-.54,.76)
 }
 function show(){
   if(free.state){free.show();return}
   panel.render(state,course,tipText&&clock<atTip?tipText:'',best)
 }
 function key(e){
   if(!state||phase!=='ferry')return false
   const code=e.code
   if(['Space','Enter','KeyQ','KeyC','KeyN','KeyR','KeyA','KeyD','KeyW','KeyS','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(code)){
     e.preventDefault()
     if(code==='Space'||code==='Enter')command('sail')
     else if(code==='KeyR'||code==='KeyN')start()
     else if(code==='KeyQ')pause()
     else if(code==='KeyC')command('view')
     else keys.add(code)
     return true
   }
   return false
 }
 return {start,clear,update,camera,key,show,free,ship,dragStart,dragMove,command,
    drop(){angleDrag=null},release(){free.reset();touch.clear();angleDrag=null},blur(){if(state?.travel)pause()},get state(){return state}}
}
