export const PERIOD = 18;
export const PACE = 0.9;
export const TILE = PERIOD * PACE;
export const TAU = Math.PI * 2;
export const clamp = (x, lo, hi) => Math.min(Math.max(x, lo), hi);
export const mod = (x, y) => ((x % y) + y) % y;
export const mix = (a,b,x) => a+(b-a)*x;
export function smooth(a,b,x) { const t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); }
export function rng(s) { let p=s>>>0; return () => { p=(p+0x6d2b79f5)>>>0; let n=Math.imul(p^p>>>15,p|1); n^=n+Math.imul(n^n>>>7,n|61); return ((n^n>>>14)>>>0)/4294967296; }; }
export function timeline(seconds) {
  const u = mod(seconds, PERIOD) / PERIOD;
  const a = TAU*u;
  const traverse=Math.sin(a-.66);
  const birdPath = [-.34+1.19*traverse+.21*Math.sin(2*a-.27), 7.91+.39*Math.sin(2*a-.38)+.34*Math.sin(a-.46), -6.61+.91*Math.cos(a+.28)];
  const envelope = .09+.91*Math.pow(.5+.5*Math.cos(2*a-.64),5);
  const wing = p => {const f=13*a-p*.77-.23*Math.cos(a);return (Math.sin(f)+.17*Math.sin(2*f+.45))*envelope;};
  const bank=.30*Math.sin(a-.73)+.08*Math.sin(a*2+.6);
  return {u, a, bank, travel: TILE*u, cameraX: Math.sin(a)*.28, cameraY: 1.60+.035*Math.sin(9*a), birdPath, wing};
}
export function owlFlightCenter(m,follow=true,original=false){
  const [x,y,z]=m.birdPath;
  if(original)return [x,y,z];
  if(!follow)return [x*.47+.08,3.65+(y-7.90)*.37,z*.48-.16];
  const glide=Math.cos(m.a-.76);
  return [x*.44+.16,3.57+(y-7.90)*.35+.30*glide,z*.47-.13-.81*glide];
}
export function groveFov(aspect,companion=false){
  // Protect the wings rather than forcing the landscape pan into a tall crop.
  const base=aspect<.79?72:63;
  return base+(companion?8*(1-smooth(.43,.62,aspect)):0);
}
export function groveView(m,{ride=true,framing=true,follow=true,companion=false,aspect=1.9}={}){
  const glide=Math.cos(m.a-.76);
  // A lower, slightly off-center eye reduces angular separation between
  // near bird and far sun. Pitch alone only pans the two together.
  const view={
    eye:[m.cameraX+(ride?.45:0),m.cameraY-(ride?.81-.15*glide:0),0],
    target:[
      .66+(framing?.21:0)+m.cameraX*.6+(follow?Math.sin(m.a-.66)*.26:0)-(ride?2.25:0),
      10.92+(follow?.27*glide:0)-(ride?2.02+.36*glide:0),-10.1
    ],
    roll:-.091+.025*Math.sin(m.a)-(framing?.17*Math.cos(m.a):0)
  };
  if(companion&&ride){
    // Stay with the bird first. Ease toward the open air bank while it
    // crosses; don't pan it back into the center. Camera origin never moves.
    const air=smooth(.22,.92,.50-.50*Math.cos(m.a));
    const width=smooth(.47,1.62,aspect);
    const birdX=owlFlightCenter(m,follow)[0];
    const track=.54*Math.tanh((birdX-view.eye[0])*1.18);
    view.target[0]+=width*(track*(1-air)-4.15*air);
    view.target[1]-=.70*air*(.10+.90*width);
    view.roll+=.048*air*width;
  }
  return view;
}
export function groveLayout(seed=48) {
  const random=rng(seed), out=[];
  const add=(x,z,scale,form,yaw)=>out.push({x,z,scale,form,yaw});
  // The trees form ragged walls. The gap is a positive-space composition, not a gradient mask.
  for (const side of [-1, 1]) {
    for (let row=0; row<3; row++) {
      const n=8;
      for(let i=0;i<n;i++){
        const x=side*(2.45+row*3.48+random()*2.75+(side>0?.62*Math.sin(i*1.9):.68*Math.cos(i*2.2)));
        const z=-(i+(row*.47)+random()*.65+(side===1?.55:0))*TILE/n;
        const scale=(.66+.63*random())*(1+.08*row);
        const yaw=TAU*random();
        add(x,z,scale,Math.floor(random()*5),yaw);
      }
    }
  }
  return out;
}
export function fogVisibility(distance, density) { return Math.exp(-Math.max(0,distance)*density); }
export const SEASONS = [
  {name:'Summer', zh:'夏', sky:[.27,.39,.42], horizon:[.33,.48,.49], sun:[1.0,.87,.62], fog:[.18,.41,.47], bark:[.10,.19,.19], lit:[.32,.40,.11], shadow:[.013,.036,.027], accent:[.59,.64,.26], density:.036, snow:0},
  {name:'Autumn', zh:'秋', sky:[.35,.51,.53], horizon:[.64,.60,.43], sun:[1.,.78,.47], fog:[.44,.43,.29], bark:[.18,.15,.135], lit:[.62,.36,.088], shadow:[.12,.052,.024], accent:[.83,.62,.23], density:.050, snow:0},
  {name:'Winter', zh:'冬', sky:[.52,.58,.63], horizon:[.72,.76,.78], sun:[.93,.88,.76], fog:[.49,.56,.65], bark:[.19,.20,.21], lit:[.55,.36,.18], shadow:[.13,.105,.083], accent:[.67,.47,.28], density:.060, snow:1},
];

// Data is shared by generated GPU constants and the CPU ray fixture.
export const AIR_BANKS=[
  {center:[-3.1,5.0,-5.8], inverseRadius:[.21,.21,.19],motion:[1,0,0],strength:1},
  {center:[-4.6,10.1,-13],inverseRadius:[.15,.14,.13],motion:[-1,0,0],strength:.8},
  {center:[3.4,7.1,-11],inverseRadius:[.30,.20,.20],motion:[0,1,0],strength:.4}
];
const gl=n=>Number.isInteger(n)?n+'.0':String(n);
const vec=xyz=>'vec3('+xyz.map(gl).join(',')+')';
export const BANK_DENSITY_GLSL=AIR_BANKS.map(b=>
  gl(b.strength)+'*eddy(pos,'+vec(b.center)+'+drift*'+vec(b.motion)+','+vec(b.inverseRadius)+')'
).join('+');
export function nearbyAirDensity(pos,phase=0){
  const drift=.35*Math.sin(phase+.7);
  return AIR_BANKS.reduce((sum,b)=>{
    const [x,y,z]=pos.map((v,i)=>v-b.center[i]-drift*b.motion[i]);
    const q=[x-.30*y-.14*z,y+.24*z,z].map((v,i)=>v*b.inverseRadius[i]);
    const support=Math.max(0,1-q.reduce((v,w)=>v+w*w,0));
    return sum+b.strength*support*support;
  },0);
}

// Sun-aligned leaf-only skylight. In (x,z) at y=0, seeds describe a wide
// core and a smaller offset pocket connected along the right-hand edge.
const skyMouth={start:9.8,full:13.1,center:[.62,1.38],radius:[1.65,2.48],pocket:[1.59,.04],pocketRadius:[.80,1.08]};
const v2=xy=>'vec2('+xy.map(gl).join(',')+')';
export const CROWN_MOUTH_GLSL=`
float crownMouth(vec3 w,vec3 sunDirection){
  vec2 lightPlane=w.xz-sunDirection.xz*w.y/sunDirection.y;
  vec2 g=lightPlane-${v2(skyMouth.center)};
  g.x+=g.y*.30;
  vec2 core=g/${v2(skyMouth.radius)};
  vec2 pocket=(g-${v2(skyMouth.pocket)})/${v2(skyMouth.pocketRadius)};
  // High-frequency world-space ripples keep the cut from drawing an oval.
  float rag=.16*sin(w.z*2.1+w.y*1.49+g.x*3.3)
            +.11*sin(g.x*8.6-g.y*6.3+w.y*1.9)
            +.08*sin(g.x*15.0+g.y*13.0-w.y*4.9);
  return mix(.52,1.,smoothstep(${gl(skyMouth.start)},${gl(skyMouth.full)},w.y))
       +rag-min(dot(core,core),dot(pocket,pocket)+.09);
}
`;
export function upperLeafOpens([x,y,z],sunDirection,isLeaf){
  if(!isLeaf||y<=skyMouth.start)return false;
  const gz=z-sunDirection[2]*y/sunDirection[1]-skyMouth.center[1];
  const gx=x-sunDirection[0]*y/sunDirection[1]-skyMouth.center[0]+gz*.30;
  const d=(gx/skyMouth.radius[0])**2+(gz/skyMouth.radius[1])**2;
  const l=((gx-skyMouth.pocket[0])/skyMouth.pocketRadius[0])**2
        +((gz-skyMouth.pocket[1])/skyMouth.pocketRadius[1])**2+.09;
  const rag=.16*Math.sin(z*2.1+y*1.49+gx*3.3)
           +.11*Math.sin(gx*8.6-gz*6.3+y*1.9)
           +.08*Math.sin(gx*15+gz*13-y*4.9);
  return mix(.52,1,smooth(skyMouth.start,skyMouth.full,y))+rag>Math.min(d,l);
}

// Three spans are fixed in world coordinates. Rotate or lower the camera and
// they keep their parallax; sunlight and the depth buffer resolve visibility.
export const MOTE_STRATA=Object.freeze([
  {count:39, z:[-7.4,-2.65], center:-.85, spread:4.3, floor:1.40, crown:7.0, diameter:[.032,.073]},
  {count:190,z:[-19.3,-6.8], center:-2.30, spread:7.5, floor:2.30, crown:13.4,diameter:[.030,.075]},
  {count:258,z:[-38.2,-17.4],center:-4.15,spread:12.3,floor:3.90,crown:18.5,diameter:[.039,.092]}
]);
export function groveMotes(seed=8237){
  const random=rng(seed);
  return MOTE_STRATA.flatMap((s,layer)=>Array.from({length:s.count},(_,i)=>{
    const depth=(i+random())/s.count, x=(random()+random()-1)*s.spread+s.center;
    const y=mix(s.floor,s.crown,random()**.87);
    return {xyz:[x,y,mix(...s.z,depth)],ink:[random(),random(),random()],layer,diameter:mix(...s.diameter,random())};
  }));
}
const moteDrift=[.24,.20,.29];
function moteAmplitude(layer){return layer===0?1.:layer===1?1.35:1.8;}
export const MOTE_DRIFT_GLSL=`
vec3 advectMote(vec3 p,vec3 ink,float layer,float phase){
  float a=layer<.5?1.:layer<1.5?1.35:1.8;
  return p+a*${vec(moteDrift)}*vec3(
    .74*sin(phase+ink.x*6.283185307)+.26*sin(phase*2.+ink.z*6.283185307),
    sin(phase+ink.y*6.283185307),cos(phase+ink.z*6.283185307));
}
`;
export function motePosition(mote,phase){
  const [i,j,k]=mote.ink,a=moteAmplitude(mote.layer);
  const shape=[.74*Math.sin(phase+i*TAU)+.26*Math.sin(phase*2+k*TAU),
    Math.sin(phase+j*TAU),Math.cos(phase+k*TAU)];
  return mote.xyz.map((p,l)=>p+a*moteDrift[l]*shape[l]);
}

// PCF softness only widens an already-open direct ray. Neighbouring taps
// cannot turn a fully opaque center into a fictitious transparent branch.
export const WING_KEY_SOFTNESS=.34;
export const WING_KEY_GLSL=`
float wingKey(float center,float surround){
  return clamp(center,0.,1.)*mix(1.-${gl(WING_KEY_SOFTNESS)},1.,clamp(surround,0.,1.));
}
`;
export function wingKeyTransmission(center,surround){
  return clamp(center,0,1)*mix(1-WING_KEY_SOFTNESS,1,clamp(surround,0,1));
}

// The petiole starts on its woody shoot. A sparse alternation of little
// fans describes the outer shoot; nothing is scattered in a sphere around it.
export function shootSprayPose(from,to,i,count,tilt){
  const dx=to[0]-from[0],dy=to[1]-from[1],dz=to[2]-from[2];
  const l=Math.hypot(dx,dz)||1;
  const x=dx/l,z=dz/l;
  const group=Math.floor(i/4),rank=i%4,groups=Math.ceil(count/4);
  const side=(group+rank)%2===0?1:-1;
  // Two adjacent ranks share a short stem section, not a common billboard.
  const along=.27+.71*(group+.20+.16*rank+.10*tilt)/groups;
  const flare=(rank<2?.83:1.32)+(tilt-.5)*.27;
  const drift=.29+(1-rank/4)*.52;
  const vec=[x*drift-z*flare*side,.035+dy*.09+(tilt-.5)*.31,z*drift+x*flare*side];
  return {along,group,rank,side, foot:[from[0]+dx*along,from[1]+dy*along,from[2]+dz*along],vec};
}
