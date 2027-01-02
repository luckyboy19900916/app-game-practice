// The wide shot and window use the same precipitation field at different scales.
const skyFx=`
 uniform float rain,snow;
 float rand2(vec2 q){vec3 a=fract(q.xyx*vec3(.107,.119,.152));a+=dot(a,a.yzx+19.43);return fract((a.x+a.y)*a.z);}
 float shower(vec2 uv,float t,float scale){
   uv.x-=.21*uv.y;
   vec2 p=uv*vec2(59.,7.75)*scale;
   p.y+=t*8.5+19.*rand2(vec2(floor(p.x),4.5));
   vec2 id=floor(p);
   float v=rand2(id);
   vec2 f=fract(p)-.5;
   f.x+=(v-.5)*.71;
   f.y+=.27*sin(37.*v);
   return (1.-smoothstep(.02,.126,length(f*vec2(1.,.52))))*smoothstep(.22,.9,v);
 }
 float flakes(vec2 uv,float t,float scale){
   vec2 p=uv*scale;
   p.y+=t*.108*scale;p.x+=sin(p.y*.21-t*.51)*.57;
   vec2 id=floor(p);
   float v=rand2(id);
   vec2 f=fract(p)-.5;
   f.x+=.28*sin(v*88.+t*1.3);
   f.y+=.33*cos(v*47.);
   return (1.-smoothstep(.009,.068+.05*v,length(f)))*smoothstep(.19,.82,v);
 }
 float precipitation(vec2 p,float t){
   float v=0.;
   if(rain>.005)v+=rain*(.72*shower(p,t,1.)+.36*shower(p+.3,t*.88,1.8));
   if(snow>.005)v+=snow*(flakes(p,t,11.)+.74*flakes(p+.2,t*.8,19.)+.41*flakes(p-.1,t*.77,31.));
   return v;
 }
`
// Material-space detailing, attached to each instance before the group transforms.
function surface(o){
 const [x,y,z]=o.p,[w,h,d]=o.s,t=o.group
 if(o.glow)return ''
 if(t==='cat')return o.shape==='sphere'&&w>.1?'fur':o.shape==='sphere'&&y>.55&&z>.92?'glass':''
 if(t==='move_couch'&&y>.26||t==='move_bed'&&y>=.47&&y<.84&&z>-.1&&o.color!=='#e0a36a'||t==='move_chair'&&y===.50)return 'wool'
 if(!t&&y>0&&y<.055&&w>1)return 'rug'
 if(!t&&z<-1.9&&y>1.3&&h>1&&o.shape==='cyl')return 'curtain'
 if(!t&&y===1.59&&w+d>4)return 'paper'
 if(y<0||['#c48052','#e0a36a','#f6be7a','#ac6241','#85482f','#633a31'].includes(o.color)&&Math.max(w,h,d)>.13){
  return w>=h&&w>=d?'oakX':h>=d?'oakY':'oakZ'
 }
 return ''
}
function textile(m,f){
 if(!f)return
 if(f==='glass'){m.roughness=.14;return}
 const wood=f.startsWith('oak')
 m.roughness=wood?.52:.92
 m.customProgramCacheKey=()=>f
 m.onBeforeCompile=shader=>{
  shader.uniforms.fibreNoise={value:noise}
  shader.vertexShader='varying vec3 localPt;varying vec3 centerPt;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  localPt=(instanceMatrix*vec4(position,1.)).xyz;
  centerPt=instanceMatrix[3].xyz;
  `)
  shader.fragmentShader=`
   varying vec3 localPt,centerPt;
   uniform sampler2D fibreNoise;
   float texN(vec2 p){return texture2D(fibreNoise,p/256.).r-.5;}
  `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 P=localPt.${f==='oakY'?'yxz':f==='oakZ'?'zyx':'xyz'};
   vec2 tc=P.xz+P.y*vec2(.16,1.);
   float weft=0.;
   ${wood?`
   float phase=dot(centerPt,vec3(3.9,6.1,10.3));
   tc.y+=phase+.023*sin(tc.x*4.4+phase)+.009*texN(tc*vec2(4.,14.));
   vec2 knot=vec2(fract(tc.x*.52+phase)-.5,fract(tc.y*3.4)-.5);
   float ring=length(knot*vec2(1.85,1.));
   float bump=exp(-ring*ring*63.);
   tc.y+=.036*bump;
   float annual=sin((tc.y+.012*texN(tc*vec2(1.6,6.)))*193.);
   weft=.19*texN(tc*vec2(1.3,25.))+.11*texN(tc*vec2(8.,147.))+.082*annual-.167*pow(max(annual,0.),4.)-.36*bump+.042*sin(ring*96.)*exp(-ring*ring*19.);
   diffuseColor.rgb*=vec3(1.)+weft*vec3(.83,1.,1.15);
   `:f==='paper'?`
   vec2 cell=fract(vec2(P.x+P.z,P.y)*vec2(4.,4.))-.5;
   float mark=1.-smoothstep(.02,.045,length(cell));
   diffuseColor.rgb*=1.-.16*mark+.046*texN(tc*134.);
   `:f==='fur'?`
   vec2 flow=(localPt-centerPt).xy+localPt.z*vec2(.19,.43);
   flow.x+=sin(flow.y*9.)*.043+.22*flow.x*flow.y;
   float coat=texN(flow*vec2(426.,88.))+.46*texN(flow*vec2(144.,45.));
   weft=.21*coat;
   diffuseColor.rgb*=1.+weft;
   `:`
   vec2 fabric=tc;
   ${f==='rug'?`
   vec2 rt=(P.xz-vec2(.124,.643))*vec2(.93,1.);
   fabric=vec2(length(rt),atan(rt.y,rt.x)*.48);
   `:''}
   vec2 yarn=fabric*vec2(205.,175.);
   float weave=sin(yarn.x+.59*cos(yarn.y))*cos(yarn.y+.39*sin(yarn.x));
   float fall=1.-smoothstep(2.,4.6,length(fwidth(yarn)));
   weft=.206*weave*fall+.20*texN(tc*197.)+.086*texN(tc*72.);
   diffuseColor.rgb*=1.+weft;
   ${f==='curtain'?`
   vec2 tile=fract(vec2(P.x*6.4,P.y*5.))-0.5;
   float petal=.182+.045*cos(atan(tile.y,tile.x)*5.);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.63,.34),.61*(1.-smoothstep(petal-.026,petal+.026,length(tile))));
   `:''}
   `}
  `).replace('#include <normal_fragment_maps>',`
  #include <normal_fragment_maps>
  normal=normalize(normal+vec3(dFdx(weft),dFdy(weft),0.)*.36);
  `).replace('#include <opaque_fragment>',`
  ${wood||f==='paper'?'':'outgoingLight+=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.7)*diffuseColor.rgb*.36;'}
  #include <opaque_fragment>
  `)
 }
}
// Short tapered strands on the cat's silhouette. Direction combines gravity and the local normal.
function fibres(mesh,items){
 const coords=[],colors=[],normals=[]
 let seed=73
 const random=()=> (seed=seed*16807%2147483647)/2147483647
 const matrix=new T.Matrix4(),v=vec(),root=vec(),n=vec()
 for(const [i,o] of items.entries()){
  mesh.getMatrixAt(i,matrix)
  const col=color(o.color),count=Math.ceil(o.s[0]*o.s[1]*21000)
  for(let k=0;k<count;k++){
   v.setFromSphericalCoords(.5,Math.acos(2*random()-1),random()*Math.PI*2)
   root.copy(v).multiplyScalar(.985).applyMatrix4(matrix)
   n.copy(v).normalize();for(let j=0;j<3;j++)normals.push(n.x,n.y,n.z);n.y-=.45;n.x+=random()*.5-.25
   n.multiplyScalar(.007+.009*random())
   const q=.0016+.0014*random()
   coords.push(root.x-q,root.y,root.z-q,root.x+q,root.y,root.z+q,root.x+n.x,root.y+n.y,root.z+n.z)
   const shade=.96+.19*random()
   for(let j=0;j<3;j++)colors.push(col.r*shade,col.g*shade,col.b*shade)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setAttribute('position',new T.Float32BufferAttribute(coords,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const m=new T.MeshLambertMaterial({vertexColors:true,side:T.FrontSide})
 const fur=new T.Mesh(g,m);fur.receiveShadow=false;mesh.parent.add(fur)
}

function valleyWindow(){
 const win=new T.Mesh(new T.PlaneGeometry(2.24,1.74),new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{slide:uni.slide,rain:uni.rain,snow:uni.snow,day:uni.day,time:uni.clock},
   vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`
    varying vec2 v;uniform float day,time,slide;uniform sampler2D air,town,nearLayer;
    ${skyFx}
    // Slow coalescing beads with a meniscus, slim clear trail and distorted landscape.
    vec4 drop(vec2 p,float speed,float t){
      float lane=floor(p.x);
      float phase=rand2(vec2(lane,7.3));
      p.y+=speed*(t*(.54+.5*phase)+.29*sin(2.5*t+19.*phase))+33.*phase;
      vec2 id=floor(p);
      float r=rand2(id);
      vec2 f=fract(p)-.5;
      f.x+=(r-.5)*.46+speed*.087*sin(6.*f.y+7.*phase);
      f.y+=(r-.5)*.2;
      float size=.086+.112*r;
      vec2 local=f*vec2(1.,1.96)/size;
      float d=length(local);
      float mask=(1.-smoothstep(.81,1.12,d))*smoothstep(.13,.32,r);
      float tail=(1.-smoothstep(.0,.061,abs(f.x)))*smoothstep(.04,.14,f.y)*(1.-smoothstep(.2,.43,f.y))*min(1.,speed*3.);
      float rim=smoothstep(.45,.83,d)*(.14-.56*local.y);
      float shine=(1.-smoothstep(.02,.51,length(local-vec2(-.29,.37))))*1.83;
      return vec4(local*mask,rim*mask+shine*mask,tail);
    }
    void main(){
     if(v.x>1.-.5*slide)discard;
     vec2 shift=clamp(vec2(cameraPosition.x/(cameraPosition.z+2.2)-.55,cameraPosition.y/(cameraPosition.z+2.2)-.65),-.77,.77);
     vec2 uv=vec2(.5,.5)+(v-.5)*vec2(.55,.9);
     vec4 water=vec4(0.);
     if(rain>.005){
       water=drop(v*vec2(18.,6.),.69,time)+drop(v*vec2(32.,12.)+.59,.23,time)+drop(v*vec2(61.,24.)+.137,.025,time);
       uv-=water.xy*.035*rain;
     }

     float mist=smoothstep(.33,.512,max(abs(v.x-.5),abs(v.y-.5)));
     float alpha=rain*(length(water.xy)*.55+abs(water.z)*.7+water.w*.18)+(rain+snow)*mist*.43;
     vec3 col=mix(vec3(.1,.19,.27),vec3(.8,.93,1.),smoothstep(-.13,.35,water.z));
     gl_FragColor=vec4(col*(.63+.37*day),clamp(alpha,0.,.87));
    }`
 }))
 win.position.set(.05,1.965,-2.215);scene.add(win)
}
