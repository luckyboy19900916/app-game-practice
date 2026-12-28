import * as T from '../../../demos/beech-nest/vendor/three.module.min.js';

export const FOG_SCALE=.57;
export const fogSize=(w,h)=>[Math.max(1,Math.ceil(w*FOG_SCALE)),Math.max(1,Math.ceil(h*FOG_SCALE))];
const DEPTH_BYTES=16777215;

export function depthAffinity(z0,z1){
  const max=.085+.048*Math.min(42,z0);
  const t=Math.max(0,Math.min(1,(Math.abs(z1-z0)-max*.31)/(max*.69)));
  return 1-t*t*(3-2*t);
}
export function fogGuideResolve(z,samples){
  const valid=samples.map(({depth,bilinear,color})=>({weight:depthAffinity(z,depth)*bilinear,color}));
  const total=valid.reduce((s,i)=>s+i.weight,0);
  if(total<.075)return null;
  return valid.reduce((s,i)=>s+i.weight*i.color,0)/total;
}

export const GUIDE_ENCODING=`
vec3 packGuide(float d){
  float v=min(${DEPTH_BYTES}.,floor(clamp(d,0.,1.)*${DEPTH_BYTES}.+.5));
  float r=floor(v/65536.);
  float g=floor((v-r*65536.)/256.);
  float b=v-r*65536.-g*256.;
  return vec3(r,g,b)/255.;
}
float unpackGuide(vec3 p){
  return dot(p,vec3(16711680.,65280.,255.))/${DEPTH_BYTES}.;
}
`;
export const GUIDE_SOURCE=`
${GUIDE_ENCODING}
uniform sampler2D depthTex;
uniform vec2 fullTexel;
varying vec2 uv0;
void main(){
  vec2 t=fullTexel*.51;
  // Choose the nearest endpoint in the low pixel's footprint. This cannot
  // assign that footprint more mist than the closest scene surface allows.
  float d=texture2D(depthTex,uv0).r;
  d=min(d,texture2D(depthTex,uv0+vec2(t.x,t.y)).r);
  d=min(d,texture2D(depthTex,uv0+vec2(-t.x,t.y)).r);
  d=min(d,texture2D(depthTex,uv0+vec2(t.x,-t.y)).r);
  d=min(d,texture2D(depthTex,uv0-t).r);
  gl_FragColor=vec4(packGuide(d),1.);
}
`;

export const GUIDE_RESOLVE=`
${GUIDE_ENCODING}
uniform sampler2D fogGuide;
uniform sampler2D lowFog;
uniform vec2 lowDims;
uniform vec2 fogClip;
uniform float showFogEdges;
float fogDepthMeters(float z){
  return min(42.,fogClip.x*fogClip.y/(fogClip.y-(fogClip.y-fogClip.x)*z));
}
float supportLayer(float z,float d){
  float cut=.085+.048*z;
  return 1.-smoothstep(.31*cut,cut,abs(z-d));
}
void fogTap(inout vec4 accum,inout float total,vec2 pixel,float spatial,float z){
  vec2 center=(clamp(pixel,vec2(0.),lowDims-1.)+.5)/lowDims;
  float d=fogDepthMeters(unpackGuide(texture2D(fogGuide,center).rgb));
  float f=spatial*supportLayer(z,d);
  // Disagreement is a hard rejection outside the depth range; geometry
  // colors and sun maps are not touched by this reconstruction pass.
  if(f<=0.)return;
  accum+=texture2D(lowFog,center)*f;total+=f;
}
vec4 reconstructFog(vec2 uv,float depth){
  vec2 xy=uv*lowDims-.5;
  vec2 p=floor(xy), w=fract(xy);
  float z=fogDepthMeters(depth);
  vec4 accum=vec4(0.);float total=0.;
  fogTap(accum,total,p,(1.-w.x)*(1.-w.y),z);
  fogTap(accum,total,p+vec2(1.,0.),w.x*(1.-w.y),z);
  fogTap(accum,total,p+vec2(0.,1.),(1.-w.x)*w.y,z);
  fogTap(accum,total,p+vec2(1.),w.x*w.y,z);
  return total>=.075?accum/total:vec4(0.,0.,0.,-1.);
}
`;

export function createDepthGuidedFog(renderer,base,camera,debug=false){
  const ext=renderer.extensions;
  if(!ext.has('EXT_color_buffer_float')&&!ext.has('EXT_color_buffer_half_float'))return null;
  const rt=type=>new T.WebGLRenderTarget(1,1,{
    type,depthBuffer:false,stencilBuffer:false,magFilter:T.NearestFilter,minFilter:T.NearestFilter
  });
  const guide=rt(T.UnsignedByteType), low=rt(T.HalfFloatType);
  const fullTexel={value:new T.Vector2(1,1)}, lowDims={value:new T.Vector2(1,1)};
  const fogGuide={value:guide.texture};
  const quad=()=>new T.PlaneGeometry(2,2);
  const guideScene=new T.Scene(),lowScene=new T.Scene(), ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const material=(fragmentShader,uniforms)=>new T.ShaderMaterial({
    uniforms,fragmentShader,vertexShader:base.vertexShader,depthTest:false,depthWrite:false
  });
  const scenePass=(s,m)=>{
    const p=new T.Mesh(quad(),m);p.frustumCulled=false;s.add(p);
  };
  scenePass(guideScene,material(GUIDE_SOURCE,{fullTexel,depthTex:base.uniforms.depthTex}));

  const shader=base.fragmentShader,replace=(t,a,b)=>{
    if(!t.includes(a))throw new Error('Fog integration anchor changed: '+a.slice(0,60));
    return t.replace(a,b);
  };
  const fogBegin='      // Integrate only in front of the visible surface, through canopy-cast shadows.';
  const grain='      float h=hash(floor(gl_FragCoord.xy));';
  const post='      c=c*viewT+nearRadiance;';
  const collapse='      c+=scatter/max(.001,beam)*litRay*(1.-exp(-beam*(.156+density*1.5)))*1.05;';
  const offset='uniform mat4 invViewProjection;';
  const lowPath=replace(replace(shader,offset,
    GUIDE_ENCODING+'\n    uniform sampler2D fogGuide; uniform mat4 invViewProjection;'),
    'float d=texture2D(depthTex,p).r;', 'float d=unpackGuide(texture2D(fogGuide,p).rgb);');
  if(!lowPath.includes(collapse))throw new Error('Fog radiance anchor changed');
  const gathered=lowPath.slice(0,lowPath.indexOf(collapse))+collapse.replace('c+=','vec3 direct=')+
    '\n      gl_FragColor=vec4(direct*viewT+nearRadiance,viewT);\n    }';
  scenePass(lowScene,material(gathered,{...base.uniforms,fogGuide}));

  // Keep the full march in the shader for thin blockers not represented by
  // the bilateral footprint. The V27 base material itself is not changed.
  let highPath=replace(shader,offset,GUIDE_RESOLVE+'\n    uniform mat4 invViewProjection;');
  highPath=replace(highPath,grain,'');
  highPath=replace(highPath,fogBegin,`${grain}
      vec4 resolved=reconstructFog(p,d);
      if(showFogEdges>.5){
        gl_FragColor=resolved.a<0.?vec4(.99,.07,.11,1.):vec4(.08,.48,.43,1.);
        return;
      }
      if(resolved.a>=0.){c=c*resolved.a+resolved.rgb;}else{
${fogBegin}`);
  highPath=replace(highPath,post,post+'\n      }');
  const output=material(highPath,{...base.uniforms,fogGuide,lowDims,lowFog:{value:low.texture},
    fogClip:{value:new T.Vector2(camera.near,camera.far)},showFogEdges:{value:debug?1:0}});
  return {
    output,
    get size(){return lowDims.value.toArray();},
    resize(w,h){
      fullTexel.value.set(1/w,1/h);
      const [x,y]=fogSize(w,h);lowDims.value.set(x,y);guide.setSize(x,y);low.setSize(x,y);
    },
    render(){
      renderer.setRenderTarget(guide);renderer.render(guideScene,ortho);
      renderer.setRenderTarget(low);renderer.render(lowScene,ortho);
    }
  };
}
