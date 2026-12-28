// Four cumulative distance bands behind the first leaf. Each RGBA8 channel
// is an integer-ish counter (32 encoded levels per card), saturating at ~8.
// That cheap saturation is intentional: exp(-.97 * 9) is already < 0.001.
export const BANDS = [.30, 1.18, 3.9, 11.4];
export const LAYER_STEP = 32/255;
export const FIRST_BIAS = .032;
export const FIRST_RAMP = .165;
export const LEAF_K = .97;

export function countAtOffset(offset,counters){
  let height=0, count=0;
  for(let i=0;i<BANDS.length;i++){
    if(offset<BANDS[i]){
      const f=Math.max(0,(offset-height)/(BANDS[i]-height));
      return count+(counters[i]-count)*f;
    }
    height=BANDS[i];count=counters[i];
  }
  return count;
}
export function leafThrough(offset,counters,wood=1){
  const t=Math.max(0,Math.min(1,(offset-FIRST_BIAS)/(FIRST_RAMP-FIRST_BIAS)));
  return wood*Math.exp(-LEAF_K*(t*t*(3-2*t)+countAtOffset(Math.max(0,offset-FIRST_BIAS),counters)));
}

const vec=n=>'vec4('+n.map(a=>Number.isInteger(a)?a+'.':String(a)).join(',')+')';
export const DEPTH_LEAVES_GLSL=`
uniform sampler2D leafLayers;
uniform float leafLayerSpan;
uniform float leafLayersEnabled;
uniform vec2 leafLayerPixel;
const vec4 leafBandEnds=${vec(BANDS)};
vec4 leafLayerPacket(float firstDepth,float fragmentDepth){
  float behind=(fragmentDepth-firstDepth)*leafLayerSpan;
  if(behind<=${FIRST_BIAS})return vec4(0.);
  return (1.-step(leafBandEnds,vec4(behind)))*${LAYER_STEP};
}
float leafDepthLight(vec2 lookup,float firstDepth,float receiverDepth){
  float offset=(receiverDepth-firstDepth)*leafLayerSpan;
  if(offset<=${FIRST_BIAS})return 1.;
  vec4 all=texture2D(leafLayers,lookup)*${1/LAYER_STEP};
  vec4 skips=clamp((vec4(max(0.,offset-${FIRST_BIAS}))-vec4(0.,leafBandEnds.xyz))
                   /(leafBandEnds-vec4(0.,leafBandEnds.xyz)),0.,1.);
  float mass=smoothstep(${FIRST_BIAS},${FIRST_RAMP},offset)+dot(max(vec4(0.),all-vec4(0.,all.xyz)),skips);
  return exp(-${LEAF_K}*mass);
}
`;
