// Draw in a vertical world plane. The lake's reflection camera sees the same stars.
function fireflyInk(){
 const cap=1050,colors=[0xffcc50,0x70ffee,0xff80b1],p=new Float32Array(3*cap),color=new Float32Array(3*cap),radius=new Float32Array(cap)
 const model=new T.BufferGeometry()
 for(const [k,a,n] of [['position',p,3],['color',color,3],['radius',radius,1]])model.setAttribute(k,new T.BufferAttribute(a,n).setUsage(T.DynamicDrawUsage))
 model.setDrawRange(0,0)
 const glow=new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   uniforms:{size:{value:840},beat:{value:0}},
   vertexShader:`attribute vec3 color;attribute float radius;varying vec3 c;uniform float size,beat;
    void main(){float id=position.x*8.3+position.y*12.53;
      vec3 site=position+vec3(.009*cos(id+beat*.891),.009*sin(id+beat),.044*sin(id*.31+beat*.42));
      vec4 v=modelViewMatrix*vec4(site,1.);
      gl_Position=projectionMatrix*v;
      gl_PointSize=min(113.,radius*(.95+.161*sin(id*3.+beat*2.4))*size/max(.1,-v.z));
      c=color;}`,
   fragmentShader:`varying vec3 c;void main(){vec2 xy=gl_PointCoord*2.-1.;float d=dot(xy,xy);float a=.37*exp(-6.*d)+.91*exp(-76.*d);
     gl_FragColor=vec4(mix(c,vec3(1.),.21*exp(-100.*d)),a);}`
 })
 const sky=new T.Points(model,glow)
 sky.frustumCulled=false;sky.renderOrder=4;scene.add(sky)
 const center=V(5.685,4.772,.73),plane=new T.Plane(south,-.73),point=V(),ray=new T.Raycaster(),ndc=new T.Vector2()
 let strokes=[],saved=[],which=0,grip=null,active=false,at=-99,used=0,restore=false
 const deck=document.createElement('section')
 deck.id='starSketch'
 deck.innerHTML=`<style>
 #moon-ui.drawing>:not(style,#starSketch){display:none!important}
 #starSketch{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:clamp(9px,3.4vh,39px) 7px}
 #starSketch .sketchNote{display:flex;gap:10px;align-items:center;background:#0b2137bb;box-shadow:inset 0 0 0 1px #fff6d52e;border-radius:28px;padding:7px 12px;backdrop-filter:blur(12px);pointer-events:auto;font-size:14px}
 #starSketch p{margin:0;padding:3px 8px}
 #starSketch button{height:36px;padding:0 8px;font-size:14px;min-width:30px}
 #starSketch .pen{width:31px;height:31px;padding:0;color:var(--h);position:relative}
 #starSketch .pen::after{content:'';background:currentColor;width:16px;height:16px;border-radius:50%;box-shadow:0 0 12px currentColor}
 #starSketch .pen[aria-pressed=true]{outline:1px solid var(--h);background:color-mix(in srgb,var(--h) 17%,transparent)}
 #starSketch #sketchDone{background:#fff1c7;color:#572e0f;text-shadow:none;padding:0 15px}
 #sketchBound{position:absolute;left:50%;top:50%;width:min(70vw,70vh);height:min(70vw,70vh);border:1px dashed #ffefc650;box-shadow:0 0 0 1px #24416233;border-radius:12px;transform:translate(-50%,-50%);pointer-events:none}
 #sketchBound:after{content:attr(data-label);font-size:11px;color:#ffe2a3d9;position:absolute;bottom:5px;right:8px}
 @media(max-width:499px),(max-height:452px){#starSketch .sketchNote{font-size:12px;gap:4px;padding:5px 9px}#starSketch button{font-size:12px;padding:0 5px;height:32px}#starSketch .pen{width:26px;height:26px}#starSketch #sketchDone{padding:0 9px}#starSketch p{padding:3px}}
 </style>
 <div class="sketchNote"><p id="inkHint">用萤火画一幅星图</p><button id="sketchExit" title="取消 · Esc">取消</button></div>
 <div id="sketchBound"></div>
 <div class="sketchNote">
 <button aria-label="琥珀色" class="pen" style="--h:#ffcf69"></button>
 <button aria-label="青碧色" class="pen" style="--h:#76ffe8"></button>
 <button aria-label="桃粉色" class="pen" style="--h:#ff92bc"></button>
 <button id="sketchUndo" title="撤销 · Backspace">撤销</button>
 <button id="sketchClear">清空</button><button id="sketchDone" title="完成 · Enter">完成</button></div>`
 deck.hidden=true;ui.box.appendChild(deck)
 const pens=[...deck.querySelectorAll('.pen')]
 function select(n){
   which=n
   for(let [i,el] of pens.entries())el.setAttribute('aria-pressed',String(i===n))
 }
 function draw(){
    used=0
    for(const path of strokes){
       const tint=C(colors[path[0]])
       for(let j=1;j<path.length&&used<cap;j++){
          const [x,y]=path[j]
          p.set([x,y,.73],3*used)
          color.set([tint.r,tint.g,tint.b],3*used)
          radius[used]=j===1||j%11===0?.373:.236
          used++
       }
    }
    for(let a of Object.values(model.attributes))a.needsUpdate=true
    model.setDrawRange(0,used)
    $('sketchUndo').disabled=$('sketchClear').disabled=!strokes.length
    $('sketchBound').dataset.label=used>=cap?'已画满':Math.round(100*used/cap)+'%'
 }
 try{
   const a=JSON.parse(localStorage.getItem('isle.sketch.1')||'[]')
   const valid=Array.isArray(a)&&a.length<=cap&&a.every(row=>Array.isArray(row)&&row.length>1&&row.length<=cap+1&&[0,1,2].includes(row[0])&&row.slice(1).every(p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&abs(p[0]-center.x)<=2.22&&abs(p[1]-center.y)<=2.22))
   if(valid)strokes=a
 }catch{}
 select(0);draw()
 const allowed=()=>phase==='island'||phase==='wish'||tea.end
 function enter(){
   if(!allowed()||active)return
   saved=strokes.slice();grip=null;active=true;at=clock;deck.hidden=false
   restore=hidden;hidden=false;ui.box.classList.add('drawing')
   finder.reset();defer();zoom=false;focal=tilt=orbit=orbitTo=0
   cv.style.cursor='crosshair';sound.cue('light')
 }
 function leave(ok){
   if(!active)return
   if(ok){
      try{localStorage.setItem('isle.sketch.1',JSON.stringify(strokes));say(used?'星图已收好 · B 录制动态风景':'星图已清空',2.6)}
      catch{say('本次可看星图，浏览器未允许本地保存')}
      sound.cue('release')
   }else{strokes=saved;draw()}
   grip=null;hidden=restore;active=false;deck.hidden=true;ui.box.classList.remove('drawing');cv.style.cursor=''
 }
 function undo(){grip=null;strokes.pop();draw()}
 function locate(x,y){
    ndc.set(x/innerWidth*2-1,1-y/innerHeight*2)
    ray.setFromCamera(ndc,cam);if(!ray.ray.intersectPlane(plane,point))return false
    return abs(point.x-center.x)<2.15&&abs(point.y-center.y)<2.15
 }
 function down(e){
    if(clock-at<.84||used>=cap||!locate(e.clientX,e.clientY))return
    grip=[which,[point.x,point.y]];strokes.push(grip);draw()
    sound.cue('glow',clamp((point.x-center.x)*.5,-1,1))
 }
 function drag(e){
    if(!grip||used>=cap||!locate(e.clientX,e.clientY))return
    const [x,y]=grip.at(-1),d=hypot(point.x-x,point.y-y)
    const n=floor(d/.065)
    if(!n)return
    for(let j=1;j<=min(n,cap-used);j++){
       let u=.065*j/d
       grip.push([lerp(x,point.x,u),lerp(y,point.y,u)])
    }
    draw()
 }
 function key(k){
    if(k==='Escape')leave(false)
    if(k==='Enter'||k==='KeyG')leave(true)
    if(k==='Backspace')undo()
    if(/^Digit[123]$/.test(k))select(Number(k.at(-1))-1)
 }
 function tick(){
    $('mi-ink').hidden=!allowed()
    ui.box.dataset.stars=used;ui.box.dataset.sketch=active
    if(active){
       const ready=clock-at>=.84
       $('sketchBound').hidden=!ready
       const hint=!ready?'正在找一片星空…':used===cap?'点撤销可以腾出空间':'在框内拖动画星图'
       if($('inkHint').textContent!==hint)$('inkHint').textContent=hint
    }
    glow.uniforms.size.value=gfx.domElement.height/(2*Math.tan(cam.fov*PI/360))
    glow.uniforms.beat.value=clock
    sky.visible=used>0&&allowed()
 }
 function camera(def,middle){
    def.set(center.x,center.y,10.73);middle.copy(center)
    return [34.2,.69,1]
 }
 function bindTap(el,fn){
    // The browser may suppress a compatibility click immediately after a long swipe.
    let touched=-Infinity
    el.onpointerdown=e=>{
       if(e.pointerType!=='touch'||!e.isPrimary)return
       e.preventDefault();touched=performance.now();el.blur();fn()
    }
    el.onclick=e=>{
       if(e.detail>0&&performance.now()-touched<650)return
       el.blur();fn()
    }
 }
 for(let [i,b] of pens.entries())bindTap(b,()=>select(i))
 for(let [id,fn] of Object.entries({sketchUndo:undo,sketchClear:()=>{grip=null;strokes=[];draw()},sketchDone:()=>leave(true),sketchExit:()=>leave(false)})){
    bindTap($(id),fn)
 }
 return {tick,camera,enter,leave,key,down,drag,release(){grip=null},get active(){return active},get drawn(){return used>0}}
}
