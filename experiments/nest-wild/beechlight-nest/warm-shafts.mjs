// Local air sheets share the light's transverse coordinates. The actual
// wood and leaf textures still determine whether any sun reaches a sample.
export const SHAFT_SHEETS=[
  {center:[-2.00,-1.02],scale:[1.04,.35],skew:.31,weight:1},
  {center:[ .37,-3.28],scale:[1.47,.49],skew:-.19,weight:.80}
];
const smooth=(a,b,x)=>{const k=Math.max(0,Math.min(1,(x-a)/(b-a)));return k*k*(3-2*k);};
export function shaftPlane([x,y,z],sun){
  return [x-y*sun[0]/sun[1],z-y*sun[2]/sun[1]];
}
export function warmShaftProfile(world,sun,travel){
  const [x,z]=shaftPlane(world,sun),y=world[1];
  const pockets=SHAFT_SHEETS.map(s=>{
    const v=z-s.center[1],a=(x-s.center[0]+s.skew*v)*s.scale[0],b=v*s.scale[1];
    const q=Math.max(0,1-a*a-b*b);
    return {rib:s.weight*q*q,halo:s.weight*Math.max(0,1-(a*a+b*b)*.32)};
  });
  const gate=smooth(2.6,4.7,y)*(1-smooth(12.0,17.4,y))*smooth(2.5,4.95,travel)*(1-smooth(20,32,travel));
  return [Math.min(1,pockets[0].rib+pockets[1].rib)*gate,Math.min(1,pockets[0].halo+pockets[1].halo)*gate];
}
export function warmBeamMass(world,sun,travel,visibility,receiver){
  if(travel>receiver)return 0;
  const [rib]=warmShaftProfile(world,sun,travel);
  return rib*visibility*(.20+.80*smooth(.08,.80,visibility));
}

const number=x=>Number.isInteger(x)?x+'.':String(x);
const vec=([x,z])=>`vec2(${number(x)},${number(z)})`;
export const WARM_SHAFT_GLSL=`
vec2 warmRib(vec2 plane,vec2 center,vec2 scale,float skew){
  vec2 d=plane-center;d.x+=skew*d.y;d*=scale;
  float r=dot(d,d);
  float core=max(0.,1.-r);
  return vec2(core*core,max(0.,1.-r*.32));
}
vec2 warmRibs(vec2 plane,float y,float throughView){
  vec2 lobes=${SHAFT_SHEETS.map(s=>number(s.weight)+'*warmRib(plane,'+vec(s.center)+','+vec(s.scale)+','+number(s.skew)+')').join('+')};
  float inAir=smoothstep(2.6,4.7,y)*(1.-smoothstep(12.,17.4,y))*smoothstep(2.5,4.95,throughView)*(1.-smoothstep(20.,32.,throughView));
  return min(vec2(1.),lobes)*inAir;
}
`;
