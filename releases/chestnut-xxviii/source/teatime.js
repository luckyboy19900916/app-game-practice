const moths=lanternMoths()
function summerParty(){
 const ware=gardenTea(),update=summerUI(hit)
 const chair=V(-.048,2.56,-.338)
 let mode='idle',epoch=0,walk=0,final=0,roundNo=0,seq=[],results=[],beat=-1,highlight=-1,shine=-1
 let index=0,levels=[0,0],down=false,points=0,errors=0,flowers=0,record=0,nextSound=-1,vessel=0,request=null
 const goal=()=>index?.802:.516
 const begin=what=>{mode=what;epoch=clock;beat=-1;highlight=-1;results=[];down=false;request=null}
 const pick=(n=3)=>floor(Math.random()*n)
 function pattern(){
    if(!roundNo){
       const first=pick(),second=(first+1+pick(2))%3
       seq=[first,second,3-first-second]
    }else{
       seq=seq.slice()
       for(let n=0;n<2;n++)seq.push((seq.at(-1)+1+pick(2))%3)
    }
 }
 const mistake=()=>{errors++;points-=30;sound.cue('flap')}
 const scoreNow=()=>max(0,points)
 try{record=Number(localStorage.getItem('isle.teatime.2'))||0}catch{}
 function clear(){
    begin('idle');roundNo=walk=final=index=points=errors=flowers=0;levels=[0,0];vessel=0
    parts.pawR.rotation.z=0
    if(lodge.teaSet)lodge.teaSet.visible=true
    ware.reset()
    for(const k of ['stage','round','pulse','accepted','cups','level','mark','pouring','teaScore','teaErrors','teaBest','teaPerfect','walk','final','bug1','bug2','bug3'])delete ui.box.dataset[k]
    update({mode})
 }
 function start(){
    reset('tea');hidden=false
    if(lodge.teaSet)lodge.teaSet.visible=false
    pattern();begin('listen')
 }
 function replay(){
    if(mode!=='echo')return
    points-=50*results.length
    sound.cue('tap')
    begin('listen')
 }
 function hit(i){
    if(mode!=='echo')return
    moths.flash(i,clock);highlight=i;shine=clock
    if(seq[results.length]!==i){
       points-=50*results.length;mistake()
       say('顺序有误，再看一次',1.28)
       begin('listen')
       return
    }
    points+=50
    results.push(i);sound.cue('light',(i-1)*.68)
    if(results.length===seq.length){
       begin('hike');sound.cue('purr')
    }
 }
 function focus(x,y){
    let best=Infinity,k=-1
    for(let i=0;i<3;i++){
       let [tx,ty]=screen(moths.flies[i].g.position)
       let d=hypot(tx-x,ty-y)
       if(d<best&&d<clamp(innerHeight*.117,50,112)){k=i;best=d}
    }
    return k
 }
 function press(token,x,y){
    sound.enable()
    if(mode==='echo'&&x!=null){const k=focus(x,y);if(k!==-1)hit(k)}
    if(mode==='pour'&&!down){
       down=true;request=token;nextSound=clock+.069;vessel=clock
    }
    if(mode==='feast'&&zoom)pat=clock
 }
 function cancel(){down=false;request=null}
 function drop(token){
    if(mode!=='pour'||!down||request!==token)return
    cancel()
    const d=levels[index]-goal()
    if(d<-.082){sound.cue('tap');return}
    if(d>.082){mistake();begin('drain');return}
    const perfect=abs(d)<=.036
    if(perfect)flowers++
    points+=perfect?150:100
    sound.cue('china',.2)
    index++
    if(index===1){
       say((perfect?'分毫不差　+150':'花朝入盏　+100'),1.19)
       begin('serve')
    }else{
       record=max(record,scoreNow())
       try{localStorage.setItem('isle.teatime.2',String(record))}catch{}
       begin('cheer')
       sound.cue('purr');pat=clock
    }
 }
 function tick(dt){
    const t=clock-epoch
    if(mode==='listen'){
       const lead=roundNo?.79:1.13
       const speed=roundNo?.822:.928
       const b=floor((t-lead)/speed)
       if(b>=0&&b<seq.length){
          if(b!==beat){
             beat=b
             highlight=seq[b];moths.flash(highlight,clock)
             sound.cue('glow',(highlight-1)*.65);shine=clock
          }
          if(clock-shine>.52)highlight=-1
       }
       if(b>=seq.length)begin('echo')
    }else if(mode==='echo'){
       if(clock-shine>.38)highlight=-1
    }else if(mode==='hike'){
       walk=roundNo?min(5.68,2.153+t):min(2.153,t)
       if(t>=(roundNo?3.527:2.153)){
          if(!roundNo){roundNo=1;pattern();begin('listen')}
          else {begin('serve');sound.cue('purr')}
       }
    }else if(mode==='serve'){
       if(t>(index?1.31:.82)){begin('pour');sound.cue('china')}
    }else if(mode==='pour'&&down){
       if(clock>=nextSound){sound.cue('tea',.21);nextSound=clock+.169}
       const rate=lerp(.12,.381,soft(.04,.29,clock-vessel))
       levels[index]=clamp(levels[index]+dt*rate,0,1.03)
       if(levels[index]>=1){mistake();begin('drain')}
    }else if(mode==='drain'){
       levels[index]=min(levels[index],1-soft(.2,.984,t))
       if(t>1.29){levels[index]=0;begin('pour')}
    }else if(mode==='cheer'){
       final=t
       if(t>2.18&&beat===-1){sound.cue('release');beat=1}
       if(t>4.8&&beat===1){sound.cue('light');beat=2}
       if(t>5.61)begin('feast')
    }else if(mode==='feast')final+=dt
    if(mode!=='idle')ware.animate(clock,dt,index,levels,down,levels[index]>.97,mode)
 }
 function pose(){
   const seated=soft(5.19,5.66,walk)
   if(walk>4.05){
      const u=soft(4.05,5.34,walk)
      cat.position.copy(env.path(0)).lerp(chair,u);cat.position.z-=.378*sin(PI*u)
      cat.position.y+=.043*abs(sin(4*PI*u))
   }
   if(!seated)return
   cat.position.lerp(chair,seated)
   const dir=.367+sin(clock*.92)*.042
   cat.rotation.y+=atan2(sin(dir-cat.rotation.y),cos(dir-cat.rotation.y))*seated
   let take=soft(.2,1.12,final)*(1-soft(1.56,2.64,final))
   let wave=1-soft(.17,1.22,clock-pat)
   head.rotation.x=lerp(head.rotation.x,.07+.059*sin(clock*1.63)+(down?.165:0)-.214*take-.091*wave,seated)
   head.rotation.y=lerp(head.rotation.y,.107+.114*sin(clock*1.886)-.21*wave,seated)
   head.rotation.z=lerp(head.rotation.z,-.114*sin(clock*2.14)-.16*wave,seated)
   parts.pawR.rotation.x+=take*2.05
   parts.pawR.rotation.z=take*.825
   parts.pawL.rotation.x*=1-seated
   parts.pawL.rotation.z*=1-seated
   role.position.copy(cat.position).add(V(.34,.58,.74))
 }
 function shot(def,middle){
    let progress=soft(.03,2.2,walk),hike=soft(2.3,4.18,walk)
    const toTea=soft(3.76,5.59,walk),close=toTea*(1-soft(2.02,5.425,final))
    let end=soft(2.02,5.425,final)
    let near=mode==='feast'&&zoom
    let a=near?1:close
    def.set(1.36,7.27,16.46).lerp(V(-.43,5.91,12.23),progress).lerp(V(3.112,4.92,7.33),hike)
    middle.set(.04,1.834,1.945).lerp(V(.28,2.698,1.14),progress).lerp(V(1.12,2.974,.27),hike)
    def.lerp(V(1.104+.099*sin(clock*.447),3.925+.051*sin(clock*.581),3.141),toTea)
    middle.lerp(V(.472,2.916,.063),toTea)
    if(!near){
       def.lerp(V(1.51,8.24,20.41),end)
       middle.lerp(V(.588,2.467,-.241),end)
    }
    if(mode==='feast'){
       def.sub(middle).applyAxisAngle(east,clamp(tilt,near?-.11:-.631,near?.14:.182)).applyAxisAngle(up,near?clamp(orbit,-.34,.29):orbit).add(middle)
    }
    const fov=lerp(lerp(34-progress*2.1,25.5,toTea),34.2,near?0:end)-focal*(near?3.15:8.83)
    const fit=lerp(lerp(1.346,1.165,toTea),1.434,near?0:end)
    return [fov,.51+.31*a,fit]
 }
 function lightScene(){
    if(mode==='idle')return
    const close=soft(4.13,5.43,walk)
    stove.intensity*=lerp(.81,.35,close)
    door.intensity*=lerp(1,.67,close)
    role.intensity=lerp(1.12,.396,close)
    if(mode==='feast'&&zoom)role.intensity=.34
 }
 function view(){
    update({mode,roundNo,highlight,seq,results,index,levels,zone:goal(),down,points:scoreNow(),record,errors,flowers})
    if(phase!=='tea')return
    Object.assign(ui.box.dataset,{stage:mode,round:roundNo+1,pulse:highlight+1,accepted:results.length,cups:index,level:(levels[index]||0).toFixed(4),mark:goal(),pouring:down,teaScore:scoreNow(),teaErrors:errors,teaBest:record,teaPerfect:flowers,walk:walk.toFixed(2),final:final.toFixed(2)})
    for(let i=0;i<3;i++)ui.box.dataset['bug'+(i+1)]=screen(moths.flies[i].g.position).join(',')
 }
 return {tick,start,clear,shot,pose,view,press,drop,cancel,replay,hit,lightScene,get carrier(){return ware.carrier},get walk(){return walk},get end(){return mode==='feast'},get mode(){return mode},get final(){return final},get count(){return (roundNo+index)/3}}
}
