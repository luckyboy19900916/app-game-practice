// A small cutout atlas is made from twigs and leaves. Its four variants
// are used on clusters pointing in different directions throughout each crown.
function harborBoughs(){
 const a=document.createElement('canvas');a.width=a.height=1024
 const d=a.getContext('2d'),rr=rng(35361)
 for(let page=0;page<4;page++){
   d.save();d.translate(256+(page%2)*512,256+floor(page/2)*512)
   for(let j=0;j<27;j++){
     const ang=j*2.39996,rad=38+149*sqrt(j/27),x=cos(ang)*rad,y=sin(ang)*rad*.879
     d.strokeStyle='rgb(83,68,64)';d.lineWidth=2.6;d.beginPath();d.moveTo(0,18);d.quadraticCurveTo(x*.59,y*.33,x,y);d.stroke()
     for(let k=0;k<28;k++){
       let q=k*2.4+rr()*.4,w=61*sqrt(rr()),m=x+cos(q)*w,n=y+sin(q)*w*.77
       if(hypot(m,n)>(228+15*cos(q*3)))continue
       let l=6.7+rr()*15.6,g=floor(132+rr()*98-n*.101)
       d.fillStyle='rgb('+g+','+g+','+g+')'
       d.beginPath();d.ellipse(m,n,l,l*(.34+rr()*.4),q-.3+rr()*1.2,0,TAU);d.fill()
     }
   }
   d.restore()
 }
 let atlas=new T.CanvasTexture(a);atlas.anisotropy=4
 const pos=[],col=[],uv=[],idx=[]
 const rnd=rng(76412),r=(a,b)=>lerp(a,b,rnd())
 function card(p,w,h,angle,pitch,tint,offset=0){
    let k=pos.length/3,variant=floor(rnd()*4),u=(variant%2)/2,v=floor(variant/2)/2
    let dir=V(cos(angle),0,sin(angle)).multiplyScalar(w)
    let across=V(-sin(angle)*cos(pitch),sin(pitch),cos(angle)*cos(pitch)).multiplyScalar(h)
    for(let [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
       let t=p.clone().addScaledVector(dir,x).addScaledVector(across,y)
       const s=(1+y*.18+x*.083)*(.92+rnd()*.182)
       pos.push(t.x,t.y,t.z);col.push(tint.r*s,tint.g*s,tint.b*s)
       uv.push(u+.25+.244*x,v+.25+.244*y)
    }
    idx.push(k,k+1,k+2,k+2,k+3,k)
 }
 function tuft(p,w,color,plum,angle){
    let tint=C(color),s=plum?1.21:1.09
    for(let j=0;j<6;j++){
      let a=j*2.4+angle,b=r(.39,1.31)
      const q=p.clone().add(radial(.29*w,a,w*r(-.22,.22)))
      let f=tint.clone().lerp(C(plum?0xffcdbe:0xa4ba61),r(0,plum?.41:.136)).multiplyScalar(r(.68,1.23)*s)
      card(q,w*r(.81,1.17),w*r(.44,.83),a,j===0?0:b,f)
      if(j===3||j===5)card(q.clone().add(V(0,.14*w,0)),w*.63,w*.36,a+.38,.92,f.clone().multiplyScalar(1.52))
    }
 }
 function finish(parent,fx){
    const g=new T.BufferGeometry()
    g.setIndex(idx)
    for(let [key,d,n] of [['position',pos,3],['color',col,3],['uv',uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(d,n))
    const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...fx.u,leaves:{value:atlas}},vertexColors:true,vertexShader:'uniform float tideClock;\n'+`
    varying vec3 branchColor;
    varying vec2 leafUV;
    varying vec3 loc;
    void main(){
      vec3 p=position;
      p.x+=sin(tideClock*1.92+p.x*1.14-p.z*.76)*(.016+.006*p.y)+cos(tideClock*3.66+p.y*5.)*.009;
      p.z+=cos(tideClock*1.34+p.z+p.x)*.024;
      loc=p;leafUV=uv;branchColor=color;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,fragmentShader:fx.glsl+`
    varying vec3 branchColor;
    varying vec2 leafUV;
    varying vec3 loc;
    uniform sampler2D leaves;
    void main(){
      vec4 b=texture2D(leaves,leafUV);
      if(b.a<.40)discard;
      riverCut(loc);
      float d=distance(loc,cameraPosition);
      vec3 light=mix(vec3(1.36,1.34,1.18),vec3(.235,.345,.644),tideNight);
      float bounce=pow(max(0.,sin(loc.x*1.7+loc.z)*.5+.45),4.)*(1.-smoothstep(.0,3.7,loc.y));
      vec3 c=branchColor*(light+vec3(1.3,.42,.073)*bounce*tideNight)*(.76+loc.y*.08);
      c*=mix(.42,1.18,smoothstep(.09,1.,b.r));
      vec3 haze=mix(vec3(.213,.514,.588),vec3(.019,.043,.099),tideNight);
      gl_FragColor=vec4(mix(c,haze,.59*smoothstep(13.,52.,d)),1.);
    }`})
    mesh(parent,g,mat,false)
 }
 return {tuft,finish}
}
// A soft-edged cutaway between the camera and the player avoids the shore
// obstructing the boat even if the camera goes straight through a treetop.
function harborShade(){
 const u={tideCaptain:{value:V()},tideClock:{value:0},tideNight:{value:1},waveDetail:{value:motes}}
 const glsl=`
 uniform vec3 tideCaptain;
 uniform float tideClock,tideNight;
 uniform sampler2D waveDetail;
 void riverCut(vec3 p){
   vec3 axis=tideCaptain-cameraPosition;
   float d=length(axis);
   float t=dot(p-cameraPosition,axis)/max(.01,d*d);
   float r=length(p-cameraPosition-axis*t);
   float cut=(1.-smoothstep(.775,.81,t))*(1.-smoothstep(.458*d+.53,.501*d+.59,r));
   if(t<.57||cut>.975)discard;
   if(cut>0. && fract(52.982*fract(.06711056*gl_FragCoord.x+.00583715*gl_FragCoord.y))<cut)discard;
 }`
 function make(mat,kind){
   let m=mat.clone()
   m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,u)
    s.vertexShader='varying vec3 tideP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntideP=(modelMatrix*vec4(transformed,1.)).xyz;')
    s.fragmentShader=glsl+'\nvarying vec3 tideP;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    riverCut(tideP);
    vec2 loc25=tideP.xz+vec2(.61,.37)*tideP.y;
    vec4 grain25=texture2D(waveDetail,loc25*.19);
    float dot25=texture2D(waveDetail,loc25*1.22).y;
    vec4 pat25=texture2D(waveDetail,loc25*.024);
    float depth25=distance(cameraPosition,tideP);
    ${kind==='rock'?`
     float slope25=abs(normalize(cross(dFdx(tideP),dFdy(tideP))).y);
     float moss25=smoothstep(.54,.86,slope25*.69+grain25.z*.31+pat25.y*.26);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.141,.221,.087),moss25*.66);
     diffuseColor.rgb*=.47+.29*grain25.x+.33*pat25.z+dot25*.25;
     diffuseColor.rgb*=.69+smoothstep(.01,.49,tideP.y+grain25.w*.092)*.35;
     diffuseColor.rgb+=vec3(.038,.032,.024)*smoothstep(.65,.85,.43*grain25.x+.57*pat25.x);`:kind==='wood'?`
     diffuseColor.rgb*=.83+.178*grain25.z+.19*pat25.r;`:``}
    `).replace('#include <fog_fragment>',`#include <fog_fragment>
    vec3 coastFog=mix(vec3(.201,.43,.465),vec3(.014,.037,.112),tideNight);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,coastFog,smoothstep(14.,54.,depth25)*.58);`)
   }
   m.customProgramCacheKey=()=>kind+'-25'
   return m
 }
 return {glsl,u,make,move(t,pos){u.tideClock.value=t;u.tideNight.value=night;u.tideCaptain.value.copy(pos);u.tideCaptain.value.y=.59}}
}
