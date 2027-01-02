// The shower falls in world space, with streaks winding around the observation
// point. The pavilion roof shelters the floor and the cat below its overhang.
function passingShower(){
  const n=10752,points=new Float32Array(n*6),index=new Float32Array(n*2)
  const ran=rng(80291)
  for(let i=0;i<n;i++){
    const p=[ran(),ran(),ran()]
    points.set(p,6*i);points.set(p,6*i+3)
    index[2*i]=0;index[2*i+1]=1
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(points,3))
  geo.setAttribute('tip',new T.BufferAttribute(index,1))
  const uniforms={amount:drizzle,sec:{value:0},eye28:{value:V()},dusk28:{value:0}}
  const mat=new T.ShaderMaterial({uniforms,depthWrite:false,transparent:true,blending:T.AdditiveBlending,vertexShader:`
  uniform float sec,amount,dusk28;
  uniform vec3 eye28;
  attribute float tip;
  varying vec4 streak;
  void main(){
    float s=fract(dot(position,vec3(15.34,6.71,103.36)));
    vec3 span=vec3(28.,11.,28.);
    vec3 fall=vec3(.128+.055*sin(sec*.73),-1.,-.044);
    vec3 p=position*span;
    p+=vec3(.94*sec-.53*cos(sec*.73),-(6.34+1.85*s)*sec,-.317*sec);
    p=mod(p-eye28+.5*span,span)-.5*span+eye28;
    float dist=distance(p,eye28);
    float fade=smoothstep(1.36,3.32,dist)*(1.-smoothstep(9.1,14.,dist));
    float head=abs(p.y-eye28.y);
    fade*=1.-smoothstep(4.21,5.48,head);
    vec2 porch=abs(p.xz-vec2(.54,-1.025));
    float covered=(1.-smoothstep(1.46,1.62,max(porch.x,porch.y)))*(1.-smoothstep(4.38,5.1,p.y));
    float lantern=1.-smoothstep(.31,1.61,distance(p,vec3(2.61,1.31,4.16)));
    vec3 ray=mix(vec3(.64,.83,.99),vec3(1.,.569,.188),lantern);
    fade*=smoothstep(-.06,.085,p.y)*(1.-covered);
    streak=vec4(ray,amount*fade*mix(.021,.127,s*s)*mix(1.,.536,tip)*(1.26-.42*dusk28));
    p+=fall*tip*(.079+.113*s);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,fragmentShader:`
   varying vec4 streak;
   void main(){gl_FragColor=streak;}
  `})
  const shower=new T.LineSegments(geo,mat)
  shower.frustumCulled=false;shower.renderOrder=8;shower.visible=false
  scene.add(shower)
  let rainy=false
  function toggle(){
    rainy=!rainy
    const btn=$('mi-shower')
    btn.classList.toggle('active',rainy);btn.setAttribute('aria-pressed',String(rainy))
    btn.title=rainy?'雨歇 · L':'听雨 · L'
    sound.cue('tap')
  }
  function update(dt){
    drizzle.value=damp(drizzle.value,Number(rainy),rainy?1.85:2.34,dt)
    if(!rainy&&drizzle.value<.002)drizzle.value=0
    shower.visible=drizzle.value>0
    uniforms.sec.value=clock;uniforms.eye28.value.copy(cam.position);uniforms.dusk28.value=night
  }
  return {toggle,update}
}
