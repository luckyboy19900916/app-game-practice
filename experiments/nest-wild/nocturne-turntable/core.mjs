export const period=30;
export const mod=(x,n)=>((x%n)+n)%n;
export function ease(a,b,x){const v=Math.max(0,Math.min(1,(x-a)/(b-a)));return v*v*(3-2*v)}
export function frameAt(t,lift=false){
  const s=mod(t,period),exit=1-ease(27,29.4,s);
  return {sceneTime:s,spin:s/period*Math.PI*2,house:ease(.4,4.5,s)*exit,
    glow:lift?0:ease(5.5,9.5,s)*exit,needle:lift?1:0};
}

// Design at one known frame and unspin into the physical record. Nothing is
// billboarded; at every other phase the same nine houses really turn in depth.
export function platterLocal(x,z){
  const a=9/period*2*Math.PI,c=Math.cos(a),s=Math.sin(a);
  return [c*x-s*z,s*x+c*z];
}
export const villageBanks=[
  [-2.16, .56,.83,3,.06],[-1.43,1.11,.64,2,.33],[-2.12,-.63,.53,1,-.25],
  [1.59,-.69,.88,3,-.21],[2.19,.20,.68,2,.39],[1.07,-1.20,.52,2,.12],
  [.56,-1.88,.45,1,.67],[-.35,-1.82,.46,2,-.34],[.70,1.75,.39,1,.17],
].map(([x,z,size,floors,angle])=>[...platterLocal(x,z),size,floors,angle]);
export function lowPortrait(aspect){
  // Bound the widest visible rim in landscape, and reserve the same gutters
  // in portrait without shrinking the art twice using a hard-coded distance.
  const z=Math.max(11.7,8.85/(2*Math.tan(22*Math.PI/360)*Math.max(.3,aspect)));
  return {z,y:.53+z*.097,targetY:.62,fov:22};
}
export function silkSpine(u,k,t){
  const a=(t-9)*2*Math.PI/period,flat=(1+Math.cos(a))*.5;
  const split=(k-1)*u,arch=Math.sin(Math.PI*u);
  return [u*(3.35*Math.cos(a)+.37)+arch*(.42+.64*Math.sin(a))+.09*split,
    Math.sin(u*(1.46+.86*flat))*(1.49-.52*flat)+arch*.19+.20*split,
    u*(1.30*Math.sin(a)-.38)+arch*.42+.28*split];
}

// One connected ruled surface: the luminous crest is also the upper edge of
// the veil. The smaller fold rides inside the veil's footprint at a new depth.
export function sailRow(u,t,tangent,originX=0){
  const a=(t-9)*2*Math.PI/period,flat=(1+Math.cos(a))*.5;
  const arch=Math.sin(Math.PI*u),flank=Math.sin(Math.PI*u*.83);
  const span=2.08+1.74*flat;
  // Compress only the travel beyond the plinth; leave the moving emitter exact.
  const excess=span+originX-3.35;
  const reach=span-.90*ease(0,.65,excess)*Math.max(0,excess);
  const rise=.99+.36*(1-flat),fan=ease(.26,.83,1-flat);
  const bend=ease(.06,.30,u),follow=.96*u/.25;
  const turn=ease(.52,1,u);
  const x=(1-fan)*(reach*u+.38*arch*(1-flat))+fan*(.51*arch-1.43*turn);
  const y=(1-fan)*(rise*Math.sin((1.42+.97*flat)*u)+.12*arch)+fan*(1.19*Math.sin(u*2.34)+.08*arch);
  const z=(1-fan)*(.57*flank-.57*u+u*.54*Math.sin(a))+fan*(.16*arch-.58*turn);
  return [x*bend+tangent[0]*follow*(1-bend),
    y*bend+tangent[1]*follow*(1-bend),
    z*bend+tangent[2]*follow*(1-bend),
    Math.pow(arch,.70)*ease(.05,.29,u)*(.78+.23*fan),
    .70*arch*Math.sin(u*4.2+a*.59)+.41*(1-flat),fan];
}
export function sailVertex(row,u,v,fold,out){
  const [x,y,z,width,twist,fan]=row;
  const q=fold?.39+.47*v:v,roll=q*q,depth=Math.sin(q*Math.PI*.92);
  // One dominant drape; the shadow fold sits deeper and curls inward.
  out[0]=x-width*fan*(.85*q+.44*roll)+.073*width*depth+(fold?.09*width:0);
  out[1]=y-width*((.79-.17*fan)*q+(.20+.11*fan)*roll)+.12*width*Math.sin(Math.PI*q)*twist+(fold?.05*width*Math.sin(u*2.8):0);
  out[2]=z+width*(depth*(.41+twist*.46)-.37*roll)+(fold?-.21*width:0);
  return out;
}

export const lacquerPlane=.049;
export function windowReflection(window,eye,facing,radius=3.37){
  // Mirror the light below the record. The sightline to that virtual light
  // intersects the real record at the glint; a window behind its own wall
  // doesn't illuminate that intersection.
  const h=window.y-lacquerPlane,v=eye.y-lacquerPlane;
  if(h<=.003||v<=0)return null;
  const t=v/(v+h),x=eye.x+(window.x-eye.x)*t,z=eye.z+(window.z-eye.z)*t;
  const dx=x-window.x,dz=z-window.z,dist=Math.hypot(dx,dz),front=(dx*facing.x+dz*facing.z)/Math.max(dist,1e-5);
  if(x*x+z*z>radius*radius||front<=.066)return null;
  return {x,z,front,angle:Math.atan2(dx,dz)};
}

export const townProfiles={
  lantern:{width:.83,depth:.92,wall:.67,step:.615,roofW:.87,roofD:.99,eaves:1.20,slit:.063,ink:.387},
  pagoda:{height:.895,width:.94,depth:1,wall:.61,step:.617,roofW:1.09,roofD:1.04,eaves:1.30,slit:.069,ink:.350},
  screen:{width:.91,depth:.94,wall:.59,step:.548,roofW:1.04,roofD:1.02,eaves:1.11,slit:.073,ink:.310},
  hut:{width:1.03,depth:.90,wall:.58,step:.55,roofW:1.02,roofD:1,eaves:1.07,slit:.084,ink:.257},
};
export const layeredTown=[
  [-2.14,.57,.74,3,.07,'lantern'],[-1.16,.31,.43,2,.42,'screen'],[-2.12,-1.18,.48,1,-.30,'hut'],
  [1.46,-.81,1.01,3,-.16,'pagoda'],[1.83,.34,.62,2,.38,'screen'],[1.60,-1.91,.45,2,.12,'screen'],
  [.53,-1.82,.44,1,.67,'hut'],[-.37,-1.84,.45,2,-.34,'hut'],[.82,1.65,.39,1,.17,'hut'],
].map(([x,z,size,floors,angle,profile])=>[...platterLocal(x,z),size,floors,angle,townProfiles[profile]]);

export const roadPlane=.044;
export const amberLipHeight=.038;
export function glazeCrossOffset(center,eye,cross){
  // Intersection of viewer -> virtual low rail with the real lacquer plane,
  // expressed as the shift across the concrete road ribbon.
  const viewY=Math.max(.02,eye.y-roadPlane);
  return ((eye.x-center.x)*cross.x+(eye.z-center.z)*cross.z)*amberLipHeight/(viewY+amberLipHeight);
}

// At four seconds the turning disc reveals these bands from the rear
// rooftops to the foreground. Every band's easing shares the exact loop end.
const angleAtRise=4/period*2*Math.PI;
const depthOrder=layeredTown.map(([x,z],i)=>({i,z:z*Math.cos(angleAtRise)-x*Math.sin(angleAtRise)})).sort((a,b)=>a.z-b.z);
export const houseDepthBand=layeredTown.map((_,i)=>Math.floor(depthOrder.findIndex(o=>o.i===i)/3));
const villageIntervals=[[.48,2.42],[1.45,3.88],[2.94,4.96]];
export const riseBaseY=.036;
export function villageBandRise(t,band){
  const seconds=mod(t,period),[first,last]=villageIntervals[band];
  return ease(first,last,seconds)*(1-ease(27,29.4,seconds));
}

function smoother(first,last,t){
  const p=Math.max(0,Math.min(1,(t-first)/(last-first)));
  return p*p*p*(p*(p*6-15)+10);
}
export function hornEntrance(t){
  const seconds=mod(t,period);
  // Keep the shell tucked as the settlement emerges. Reset only offstage,
  // after the town has already faded, so the next repeat has no angle pop.
  const tucked=Math.max(1-smoother(5.58,8.74,seconds),smoother(29.42,30,seconds));
  return {scale:1-.31*tucked,yaw:-1.17*tucked};
}
