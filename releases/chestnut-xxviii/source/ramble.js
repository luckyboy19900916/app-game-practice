// A second, unrailed launch. Travel can be manual, tap-to-sail or piloted
// to a named anchorage. A photograph is always taken from the live WebGL canvas.
function driftingCamera(ship){
 const names=['月阁','鹭汀','松背','东阶']
 const polar=(a,r,y=0)=>V(sin(a)*r,y,cos(a)*r)
 const stations=[polar(.062,11.21),polar(-1.08,11.73),polar(-2.97,12.02),polar(1.162,11.7)]
 const dest=V(),delta=V(),front=V(),back=V(),test=V(),temp=V()
 const wrap=t=>atan2(sin(t),cos(t)),dir=p=>atan2(p.x,p.z)
 const markers=branch(scene),posts=[]
 let current=null,angle=0,height=0,down=null,mode=-1,auto=false,near=-1,ring=0,glide=0,hold=false,capture=-1
 let note='',until=0,sheetOpen=false,capAt=0,stopAt=0
 const photos=new Array(4).fill(null),storeName='isle.lens.25.'
 const el=id=>$('rr-'+id)
 const pane=document.createElement('section');pane.id='rivulet';pane.hidden=true
 const roamButton=document.createElement('button')
 roamButton.id='rd-roam';roamButton.textContent='泛舟寻景';roamButton.title='开篷船自由取景 · Y'
 $('vf-bar').insertBefore(roamButton,$('vf-home'))
 pane.innerHTML=`<style>
 #rivulet{position:absolute;inset:0;--bg:#061e33c9;--stroke:#ffe6ad42;--li:#ffdf9d}
 #rivulet button{font-size:14px;gap:10px;letter-spacing:.07em;height:39px;border:1px solid var(--stroke);border-radius:40px;background:var(--bg);text-align:center;white-space:nowrap;padding:0 16px;backdrop-filter:blur(12px)}
 #rivulet button:hover,#rivulet button.sel{background:#724320de;color:#fff1c5;border-color:#fbde97}
 #rivulet button.accent{background:#ffedc3;color:#4e2c14;text-shadow:none;font-weight:600}
 #rr-caption{position:absolute;top:var(--my);left:var(--mx);background:var(--bg);border:1px solid var(--stroke);border-radius:30px;padding:10px 18px;color:#fff3cc;font-size:14px}
 #rr-wrap{position:absolute;left:50%;bottom:var(--my);transform:translateX(-50%);display:grid;justify-items:center;gap:10px}
 #rr-row,#rr-locations,#rr-file{display:flex;align-items:center;gap:7px}
 #rr-text{text-align:center;white-space:nowrap;color:#fff4d5;background:var(--bg);font-size:13px;padding:6px 14px;border-radius:24px}
 #rr-locations b{display:inline-block;background:#f0b151;box-shadow:0 0 6px #ffc058;width:7px;height:7px;border-radius:50%}
 #rr-locations b[hidden]{display:none}
 #rr-sheet{position:absolute;inset:0;background:#04162bae;pointer-events:auto;display:flex;flex-direction:column;align-items:center;justify-content:center;backdrop-filter:blur(16px);gap:12px}
 #rr-contact{display:block;width:min(92vw,117vh,1120px);height:auto;max-height:77vh;object-fit:contain;box-shadow:0 11px 50px #06192ea0}
 #rr-contact.tall{height:min(74vh,164vw);width:auto;max-width:90vw}
 #rr-shutter{position:absolute;inset:0;background:#ffebcb;opacity:0;pointer-events:none}
 #rivulet #rr-file button{font-size:14px}
 @media(min-width:880px) and (min-height:520px){
 #rr-wrap{display:flex;justify-content:space-between;align-items:end;width:100%;left:0;bottom:var(--my);padding:0 var(--mx);transform:none;position:absolute}
 #rr-text{position:fixed;top:var(--my);left:50%;transform:translateX(-50%);padding:11px 19px}
 }
 @media(max-width:750px){
 #rr-caption{top:calc(var(--my) + 46px);font-size:12px;padding:7px 13px}
 #rivulet button{height:37px;font-size:12px;letter-spacing:0;padding:0 11px;gap:6px}
 #rr-text{font-size:12px;letter-spacing:0}
 #rr-row,#rr-locations{gap:6px}
 #rr-wrap{gap:7px}
 }
 @media(max-width:460px){
 #voyage #vf-bar{gap:5px}#voyage #vf-bar button{font-size:12px;height:37px;padding:0 9px;letter-spacing:.04em}
 #voyage #vf-ledger{padding:13px 14px}
 #rr-text{white-space:normal;min-width:min(287px,92vw)}
 }
 @media(max-height:460px){#rr-wrap{gap:4px;bottom:9px}#rr-caption{top:12px}#rivulet button{height:32px}#rr-text{padding-block:4px}#rr-contact{max-height:72vh}}
 </style>
 <div id="rr-caption"></div>
 <div id="rr-wrap"><div id="rr-text" role="status"></div>
 <div id="rr-locations">${names.map((n,k)=>'<button id="rr-p'+k+'"><b hidden></b>'+n+'</button>').join('')}</div>
 <div id="rr-row"><button id="rr-stop" title="Q　停船">停船</button><button id="rr-camera" title="空格　拍下本站">留影</button><button id="rr-book" title="U　翻看画册">画册</button><button id="rr-match" title="N　竞渡">竞渡</button></div></div>
 <div id="rr-sheet" hidden><canvas id="rr-contact"></canvas><div id="rr-file"><button id="rr-keep" class="accent">导出画册</button><button id="rr-close">回到湖上</button></div></div>
 <div id="rr-shutter"></div>`
 ui.box.append(pane)
 const mark=new Shapes(),petal=new Shapes()
 for(let j=0;j<16;j++){
    let a=TAU*j/16
    mark.bar(radial(.91,a),radial(.91,a+.168),.009,0xffbf58,4)
    petal.egg(radial(.082,a,.071),V(.046,.097,.047),j%2?0xf98134:0xfdd276,[0,0,.6],6)
 }
 const prototype=branch(markers);prototype.visible=false
 const pr=mark.done(prototype,luminous,false),bud=petal.done(prototype,luminous,false)
 for(let i=0;i<4;i++){
    let p=branch(markers,stations[i])
    p.position.y=.056
    const m=pr.clone(),n=bud.clone();p.add(m,n)
    n.position.x=1.11
    const halo=aura(p,V(1.11,.116,0),.97,0xffad3a,.49)
    posts.push({p,m,n,halo})
    try{
      const s=JSON.parse(localStorage.getItem(storeName+i))
      if(s&&typeof s.pic==='string'&&s.pic.startsWith('data:image/jpeg;base64,'))photos[i]=s
    }catch{}
 }
 markers.visible=false
 const report=(v,d=1.9)=>{note=v;until=clock+d}
 const flag=()=>{if(current){auto=false;mode=-1;current.speed=glide=current.vx=0;hold=true;keys.clear();report('小舟已停　拖动环顾　点水前行')}}
 function choose(i){
   if(!current||sheetOpen)return
   dest.copy(stations[i]);mode=i;auto=true;hold=false;angle=height=0;keys.clear()
   sound.cue('tap')
   report('去往'+names[i]+'　·　途中可按方向键接手')
 }
 function start(rejoin=null){
   const prev=last
   sound.enable();reset('roam');hidden=false;current={at:polar(-.377,11.66),head:-1.59,speed:0,vx:0,pop:0,travel:false,hit:0}
   hold=false;auto=false;sheetOpen=false;angle=height=glide=ring=0;down=null;near=-1;capture=-1
   pane.hidden=false;markers.visible=true;el('sheet').hidden=true
   if(rejoin){
     current.at.copy(rejoin.at);current.head=rejoin.head;hold=true;last=prev
     report('船已离岸　·　点水前行或选择渡口')
   }else{choose(0);last=null}
 }
 const fields=['ramble','anchor','nextPier','moored','photoCount','bearingX','bearingZ','shipYaw','driving','aground','helm','roamBook']
 function clear(){
   current=down=null;auto=false;mode=near=capture=-1;sheetOpen=false
   pane.hidden=true;markers.visible=false
   for(let n of fields)delete ui.box.dataset[n]
 }
 function bounds(q){
   // Hull clearance, not just the centre. The fish swim under the bow.
   if(env.edge(q.x,q.z)<1.076||hypot(q.x,q.z)>19.6)return false
   if(q.z>3.68&&q.z<5.28&&abs(q.x-2.14)<1.13)return false
   for(let l of lotus.positions)if(hypot(q.x-l.x,q.z-l.z)<1.07)return false
   return true
 }
 function valid(at,dir){
   temp.set(-sin(dir),0,-cos(dir))
   return bounds(at)&&bounds(front.copy(at).addScaledVector(temp,1.04))&&bounds(back.copy(at).addScaledVector(temp,-.99))
 }
 function move(dt){
   let g=current;if(!g)return
   let at=g.at
   const held=(a,b)=>keys.has(a)||keys.has(b)
   const spin=Number(held('KeyA','ArrowLeft'))-Number(held('KeyD','ArrowRight'))
   const row=Number(held('KeyW','ArrowUp'))-Number(held('KeyS','ArrowDown'))
   if((spin||row)&&!sheetOpen){hold=auto=false;mode=-1}
   if(sheetOpen)dt=0
   let remaining=dt
   while(remaining>.00001){
     let step=min(remaining,1/90);remaining-=step
     let steering=spin*1.69,goal=row*(row>0?4.15:2.22)
     if(auto){
        let alpha=dir(at),off=wrap(dir(dest)-alpha),radius=at.length(),length=at.distanceTo(dest)
        // Pass the headlands tangentially, then approach a berth directly.
        let corner=abs(off)>.46||radius<9.52&&abs(off)>.28
        let point=corner?polar(alpha+clamp(off,-.313,.313),11.82):dest
        delta.copy(point).sub(at)
        let turn=wrap(atan2(-delta.x,-delta.z)-g.head)
        steering=clamp(turn*3.67,-2.34,2.34)
        goal=min(length*1.72,4.39)*max(.0,cos(turn))**2
        if(length<.392){
          hold=true;auto=false;steering=0;goal=0;glide=0
          report(mode>=0?'已到'+names[mode]+'　按空格或点留影':'小舟靠稳了',2.1);sound.cue('glow')
        }
     }
     if(hold){steering=goal=0}
     glide=damp(glide,goal,6.12,step)
     g.vx=damp(g.vx,-steering*.64,7.21,step)
     let next=g.head+steering*step
     if(valid(at,next))g.head=next
     test.copy(at);test.x-=glide*sin(g.head)*step;test.z-=glide*cos(g.head)*step
     if(valid(test,g.head))at.copy(test)
     else{
       if(clock>stopAt){g.hit++;report('浅滩停舟　倒桨或另选渡口',1.4);stopAt=clock+1.39;sound.cue('splash')}
       auto=false;glide=0
     }
   }
   near=stations.findIndex(p=>p.distanceTo(at)<1.57)
   g.speed=abs(glide);g.travel=g.speed>.049&&!sheetOpen
   g.pop=.5*sin(PI*clamp((clock-capAt)/.69))
   ship.pose(clock,dt,g)
   for(let [i,q] of posts.entries()){
     q.p.visible=i!==near
     q.m.rotation.y=clock*.45;q.halo.material.opacity=mode===i?.65:.31
     q.n.position.y=.045*sin(clock*3+i)
   }
 }
 function camera(def,mid){
   const at=current.at,az=dir(at),d=at.length(),distance=clamp(5.67+height*.93,4.03,8.18)
   def.copy(at).add(polar(az+angle,distance,2.37+height))
   mid.copy(at).add(polar(az+angle,-2.62,1.485))
   const reach=def.length()
   // Lift the camera if the user swings it toward the central island.
   if(reach<10.07)def.y+=soft(10.07,5.49,reach)*6.16
   return [49.78,.263,1.14]
 }
 function downAt(e){
    if(!current||sheetOpen)return
    down={x:e.clientX,y:e.clientY,a:angle,b:height}
 }
 function look(e){
    if(!current||!down)return
    angle=down.a-(e.clientX-down.x)*.0081
    height=clamp(down.b+(e.clientY-down.y)*.016,-1.25,3.8)
 }
 function letGo(e){
    if(!current||!down||!e)return
    if(hypot(down.x-e.clientX,down.y-e.clientY)<7){
      angle=down.a;height=down.b
      pointer.set(e.clientX*2/innerWidth-1,1-e.clientY*2/innerHeight)
      ray.setFromCamera(pointer,cam)
      if(ray.ray.intersectPlane(surface,water)){
        dest.copy(water)
        if(dest.length()>17.8)dest.setLength(17.8)
        if(!bounds(dest)||env.edge(dest.x,dest.z)<1.31)report('请点开阔水面，或选择下方四处渡口')
        else{
          auto=true;mode=-1;hold=false;sound.cue('tap');lens.lake.wake(dest,clock,.87);keys.clear()
        }
      }
    }
    down=null
 }
 const num=()=>photos.filter(Boolean).length
 function photo(){
   if(!current||sheetOpen)return
   if(near<0){report('先到渡口留影　P 可随时存图');sound.cue('tap');return}
   capture=near
 }
 function expose(){
   if(capture<0)return
   const k=capture
   capture=-1;capAt=clock
   let plate=document.createElement('canvas'),ctx=plate.getContext('2d')
   const scale=min(1,1030/max(cv.width,cv.height))
   plate.width=round(cv.width*scale);plate.height=round(cv.height*scale)
   ctx.imageSmoothingQuality='high';ctx.drawImage(cv,0,0,plate.width,plate.height)
   photos[k]={pic:plate.toDataURL('image/jpeg',.925),w:plate.width,h:plate.height,night:night>.48}
   let persist=true
   try{localStorage.setItem(storeName+k,JSON.stringify(photos[k]))}catch{persist=false}
   report((persist?'已收录':'仅本次保留')+'　'+names[k]+'　'+num()+' / 4'+(num()===4?'　画册已集齐':''),2.41)
   el('shutter').animate([{opacity:.67},{opacity:0}],{duration:367})
   sound.cue('china')
 }
 async function book(){
   if(!current)return
   if(sheetOpen){sheetOpen=false;el('sheet').hidden=true;return}
   if(!num()){report('在四个渡口任选一处拍下第一张');return}
   sheetOpen=true;down=null;keys.clear();el('sheet').hidden=false
   let screen=el('contact'),paint=screen.getContext('2d')
   const tall=photos.filter(s=>s&&s.h>s.w).length>num()/2
   const w=tall?526:896,h=tall?872:504,edge=42,pad=21,hh=h+75
   screen.classList.toggle('tall',tall)
   screen.width=2*w+2*edge+pad;screen.height=2*hh+edge+139
   const words=(text,x,y,size,color='#1d3c40',font='KaiTi,STKaiti,SimSun,serif')=>{
     paint.font=size+'px '+font;paint.fillStyle=color;paint.fillText(text,x,y)
   }
   paint.fillStyle='#f8efd9';paint.fillRect(0,0,screen.width,screen.height)
   words('栖月屿　湖上四景',edge,82,54)
   words('泛舟寻景　　'+num()+' / 4',screen.width-316,79,28,'#74604a')
   paint.fillStyle='#cbbb9e';paint.fillRect(edge,111,screen.width-2*edge,2)
   for(let j=0;j<4;j++){
     let x=edge+(j%2)*(w+pad),y=139+floor(j/2)*hh,slot=photos[j]
     let panel=slot?'#10243b':'#e7dcc5'
     paint.fillStyle=panel;paint.fillRect(x,y,w,h)
     if(slot){
       let img=new Image();img.src=slot.pic;await img.decode()
       const factor=min(w/slot.w,h/slot.h),iw=slot.w*factor,ih=slot.h*factor
       paint.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih)
     }else words('待留影',x+w*.5-60,y+h/2+11,33,'#9c876a')
     paint.fillStyle='#ac472e';paint.fillRect(x,y+h+14,41,36)
     words('〇一二三四'[j+1],x+6,y+h+41,27,'#fff0cf')
     words(names[j]+(slot?'　／　'+(slot.night?'月夜':'晴日'):''),x+62,y+h+44,31)
   }
 }
 function saveBook(){
   const a=document.createElement('a')
   a.download='栖月屿-湖上四景-'+Date.now()+'.png'
   a.href=el('contact').toDataURL('image/png');a.click()
 }
 function show(){
   let g=current;if(!g)return
   expose()
   el('caption').textContent='泛舟寻景　'+num()+' / 4'
   el('camera').classList.toggle('accent',near>=0)
   for(let i=0;i<4;i++){
     let b=el('p'+i)
     b.firstElementChild.hidden=!photos[i];b.classList.toggle('sel',near===i||auto&&mode===i)
   }
   const status=auto?(mode<0?'驶向水面':names[mode]+'　'+dest.distanceTo(g.at).toFixed(1)+' 米'):(near>=0?names[near]+'　·　拖动取景　点留影':innerWidth<610?'点击水面前行　拖动环看':'W / S 进退　A / D 转舵　点水前行　拖动取景')
   el('text').textContent=clock<until?note:status
   const values=[1,near,mode,Number(hold),num(),g.at.x,g.at.z,g.head,Number(auto),g.hit,glide,Number(sheetOpen)]
   fields.forEach((k,i)=>ui.box.dataset[k]=String(round(values[i]*1000)/1000))
 }
 function key(e){
   if(!current)return false
   let c=e.code
   if(sheetOpen){if(c==='Escape'||c==='KeyU')book();if(c==='KeyP')saveBook();e.preventDefault();return true}
   if(c==='KeyQ')flag()
   else if(c==='KeyU')book()
   else if(c==='Space'||c==='Enter')photo()
   else if(c==='KeyR'||c==='KeyY')start()
   else if(['Digit1','Digit2','Digit3','Digit4'].includes(c))choose(Number(c.slice(-1))-1)
   else if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowRight','ArrowDown'].includes(c))keys.add(c)
   else return false
   e.preventDefault();return true
 }
 const bind=(b,fn)=>b.onclick=()=>{b.blur();sound.enable();fn()}
 bind(roamButton,start)
 for(let i=0;i<4;i++)bind(el('p'+i),()=>choose(i))
 for(let [k,fn] of Object.entries({stop:flag,camera:photo,match:()=>voyage.start(),book,keep:saveBook,close:book}))bind(el(k),fn)
 return {start,clear,key,show,move,camera,downAt,look,letGo,flag,choose,get bookOpen(){return sheetOpen},get intention(){return mode},reset(){down=null},get state(){return current}}
}
