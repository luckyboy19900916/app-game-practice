import assert from 'node:assert/strict';
import {PerspectiveCamera, Vector3} from '../../../demos/beech-nest/vendor/three.module.min.js';
import {BANDS,LAYER_STEP,leafThrough} from './leaf-depth.mjs';
import {depthAffinity,fogGuideResolve,fogSize} from './fog-resolve.mjs';
import {SHAFT_SHEETS,shaftPlane,warmShaftProfile,warmBeamMass} from './warm-shafts.mjs';
import {selfCheck} from './clearance.mjs';
import {TAU, PERIOD, TILE, mod, timeline, groveLayout, fogVisibility, SEASONS, nearbyAirDensity, upperLeafOpens, groveView, groveFov, owlFlightCenter, groveMotes, motePosition, wingKeyTransmission, shootSprayPose} from './core.mjs';
let count=0;
function check(s,fn){fn();count++;console.log('✓',s);}
check('18-second trajectory repeats across positive and negative multiples',()=>{
  for(const t of [0,.15,.57,2.5,5.21,9.05,15.623,17.999]) {
    const f=timeline(t);
    for(const k of [-3,1,3]) {
      const z=timeline(t+PERIOD*k);
      assert(Math.abs(f.a-z.a)<1e-10);
      for(let i=0;i<3;i++){
        assert(Math.abs(f.birdPath[i]-z.birdPath[i])<1e-10);
        assert(Math.abs(f.wing(i)-z.wing(i))<1e-10);
      }
    }
  }
});
check('adjacent frames near the loop match normal camera velocity and owl continuity',()=>{
  for(const t of [.1,4,11,17.995]){
    const a=timeline(t),b=timeline(t+.01);
    assert(Math.abs(mod(b.travel-a.travel,TILE)-TILE*.01/PERIOD)<1e-9);
    assert(a.birdPath.every((p,k)=>Math.abs(p-b.birdPath[k])<.02));
  }
});
check('owl elbow and wrist are not copy-rotated pose channels',()=>{
  const f=timeline(4.31), d=[f.wing(0),f.wing(1),f.wing(2)];
  assert(new Set(d.map(v=>v.toFixed(5))).size===3);
});
check('irregular grove leaves a safe camera path and preserves deterministic placement',()=>{
  const rows=groveLayout();
  assert.deepEqual(rows,groveLayout());
  assert.notDeepEqual(rows,groveLayout(49));
  assert.equal(rows.length,48);
  assert.equal(rows.filter(p=>p.x<0).length,24);
  assert(rows.every(p=>Math.abs(p.x)>1.7&&p.yaw>=0&&p.yaw<=TAU));
  assert.equal(new Set(rows.map(p=>p.form)).size,5);
});
check('wrapped forest pattern agrees exactly at the known loop endpoints',()=>{
  const signature=t=>groveLayout().map(p=>mod(p.z+timeline(t).travel,TILE).toFixed(7));
  assert.deepEqual(signature(0),signature(PERIOD));
});
check('seasonal palettes give distinct leaf colors and only winter has snow',()=>{
  assert.equal(new Set(SEASONS.map(x=>x.lit.join())).size,3);
  assert.deepEqual(SEASONS.map(s=>s.snow),[0,0,1]);
});
check('atmospheric visibility attenuates with distance and fog density',()=>{
  assert(fogVisibility(8,.04)>fogVisibility(20,.04));
  assert(fogVisibility(20,.04)>fogVisibility(20,.06));
});
check('bounded air banks build opacity behind foreground bark and favor the left opening',()=>{
  // Integrate only as far as a mock surface on the ray; no screen-space mask.
  const beam=(x,z,end,phase=0)=>{
    const d=[x,4.1,z], len=Math.hypot(...d),step=.05;
    let depth=0;
    for(let k=step/2;k<end;k+=step){
      const f=k/len;
      depth+=nearbyAirDensity([x*f,1.6+d[1]*f,z*f],phase)*step*.223;
    }
    return 1-Math.exp(-depth);
  };
  const left=beam(-3,-6,20),right=beam(3,-6,20);
  assert(left>.55 && left>right*2 && beam(-3,-6,1)<.01);
  assert(Math.abs(left-beam(-3,-6,20,TAU))<1e-12);
  assert.equal(nearbyAirDensity([18,30,-60]),0);
});
check('warm skylight clears upper leaves along the solar ray, never removes bark or lower leaves',()=>{
  const sun=[-.18,.795,-.58];
  for (const time of [0,3,9,18]){
    const eye=timeline(time);
    for (let y=10;y<25;y+=.25){
      const h=(y-eye.cameraY)/sun[1],z=h*sun[2],x=eye.cameraX+h*sun[0];
      assert(upperLeafOpens([x,y,z],sun,true),`leaf along central ray ${time}, ${y}`);
      assert(!upperLeafOpens([x,y,z],sun,false),`bark along central ray ${time}, ${y}`);
      assert(!upperLeafOpens([x+5,y,z],sun,true),`leaf beyond canopy edge ${time}, ${y}`);
      assert(!upperLeafOpens([x,9.8,z],sun,true),`flight layer ${time}`);
    }
  }
});
check('lower ride brings the owl into the center without losing the warm canopy axis',()=>{
  const sun=new Vector3(-.18,.795,-.58).normalize(), frames=[];
  for(const time of [0,3,6,9,12,15,18]){
    const m=timeline(time), image=(ride,aspect)=>{
      const camera=new PerspectiveCamera(aspect<.79?72:63,aspect,.12,66);
      const view=groveView(m,{ride});
      camera.position.set(...view.eye);camera.lookAt(...view.target);camera.rotateZ(view.roll);camera.updateMatrixWorld(true);
      const uv=v=>{const p=v.project(camera);return [(1+p.x)/2,(1-p.y)/2];};
      const bird=uv(new Vector3(...owlFlightCenter(m))), axis=uv(camera.position.clone().addScaledVector(sun,55));
      return {view,bird,axis};
    };
    const old=image(false,1.9), now=image(true,1.9), narrow=image(true,.5);
    assert(now.bird[1] < old.bird[1]-.14, `phase ${time}`);
    assert(now.bird[1]-now.axis[1]<old.bird[1]-old.axis[1]-.09);
    assert(now.bird[0]>.45 && now.bird[0]<.56 && now.axis[0]>.42 && now.axis[0]<.49);
    assert(now.axis[1]>.25 && now.axis[1]<.34);
    assert(narrow.axis[0]>.28 && narrow.bird[0]<.67 && narrow.bird[1]>.37 && narrow.bird[1]<.55);
    const [x,y,z]=now.view.eye;
    assert(Math.abs(x)<.75 && y>.61 && y<1.01 && z===0);
    for(let h=10;h<25;h+=.25){
      const shift=(h-y)/sun.y;
      assert(upperLeafOpens([x+sun.x*shift,h,z+sun.z*shift],sun.toArray(),true));
    }
    frames.push(now);
  }
  assert.deepEqual(frames[0],frames.at(-1));
});
check('companion gaze opens the slate bank without changing the eye path or cropping the warm axis',()=>{
  const sun=new Vector3(-.18,.795,-.58).normalize();
  function project(time,aspect,companion){
    const m=timeline(time), view=groveView(m,{aspect,companion});
    const camera=new PerspectiveCamera(groveFov(aspect,companion),aspect,.12,66);
    camera.position.set(...view.eye);camera.lookAt(...view.target);camera.rotateZ(view.roll);camera.updateMatrixWorld(true);
    const screen=v=>{v.project(camera);return [v.x*.5+.5,.5-v.y*.5];};
    return {view,bird:screen(new Vector3(...owlFlightCenter(m))),solar:screen(camera.position.clone().addScaledVector(sun,55))};
  }
  const old=t=>project(t,1.9,false), next=t=>project(t,1.9,true);
  assert(Math.abs(old(3).bird[0]-next(3).bird[0])<.018);
  for(const t of [8,9]){
    assert(next(t).bird[0]-old(t).bird[0]>.11 && next(t).bird[0]<.70);
    assert(next(t).bird[1]<.43 && next(t).solar[0]>.55 && next(t).solar[1]>.18);
  }
  for(const aspect of [.44,.50,.70,1,1.9]){
    assert.deepEqual(project(0,aspect,true),project(18,aspect,true));
    let prev=null;
    for(let i=0;i<=180;i++){
      const t=i/10, n=project(t,aspect,true), o=project(t,aspect,false);
      assert.deepEqual(n.view.eye,o.view.eye);
      assert(n.solar[0]>.26 && n.solar[0]<.68 && n.solar[1]>.17 && n.solar[1]<.41);
      assert(n.bird[0]>.35 && n.bird[0]<.72 && n.bird[1]>.22 && n.bird[1]<.56);
      if(prev){
        assert(Math.abs(n.solar[0]-prev.solar[0])<.008);
        assert(Math.abs(n.solar[1]-prev.solar[1])<.008);
      }
      prev=n;
    }
  }
  assert.equal(groveFov(1.9,true),groveFov(1.9,false));
  assert(groveFov(.50,true)>groveFov(.50,false));
});
check('world motes are sparse near the eye, fixed at seed and close the animation loop',()=>{
  const motes=groveMotes();
  assert.deepEqual(motes,groveMotes());
  assert.notDeepEqual(motes,groveMotes(8238));
  assert.equal(motes.length,487);
  assert.deepEqual([0,1,2].map(i=>motes.filter(m=>m.layer===i).length),[39,190,258]);
  assert.equal(new Set(motes.map(m=>m.xyz.join(','))).size,motes.length);
  for(const m of motes){
    assert(m.diameter>=.030 && m.diameter<=.092 && m.xyz[2]<-2.6);
    const a=motePosition(m,0), b=motePosition(m,TAU), seam=motePosition(m,TAU-.002);
    assert(a.every((p,i)=>Math.abs(p-b[i])<1e-12&&Math.abs(p-seam[i])<.002));
    assert([0,1,2,3].some(k=>motePosition(m,k*Math.PI/2).some((p,i)=>Math.abs(p-m.xyz[i])>.1)));
  }
});
check('wing warm key is zero under opaque wood and keeps leaf transmission below open sun',()=>{
  for(const surround of [0,.19,.29,.50,.76,1]){
    assert.equal(wingKeyTransmission(0,surround),0);
    assert(wingKeyTransmission(.29,surround)>0);
    assert(wingKeyTransmission(.29,surround)<wingKeyTransmission(1,surround));
    assert(wingKeyTransmission(.29,surround)<=.29);
  }
  assert.equal(wingKeyTransmission(1,1),1);
  assert(wingKeyTransmission(1,0)<.70);
});
check('outer twig sprays anchor to actual wood, face alternating sides and do not accumulate at the tip',()=>{
  const from=[-.2,9.3,.8], to=[1.0,9.6,.47], d=to.map((v,k)=>v-from[k]);
  let prev=0, groups=new Set();
  for(let i=0;i<37;i++){
    const s=shootSprayPose(from,to,i,37,.62);
    assert(s.along>prev && s.along>.27 && s.along<.98);
    s.foot.forEach((p,k)=>assert(Math.abs(p-(from[k]+s.along*d[k]))<1e-10));
    assert(Math.sign(d[0]*s.vec[2]-d[2]*s.vec[0])===s.side);
    groups.add(s.group);
    prev=s.along;
  }
  assert(groups.size===10);
});
check('cumulative translucent depths preserve one leaf, darken overlapping leaves and never leak through bark',()=>{
  const several=[.66,1.8,3.8,7.1], offsets=[-.1,.4,1.0,2.2,5,10];
  const cards=BANDS.map(f=>several.filter(d=>d<f).length);
  assert.deepEqual(cards,[0,1,3,4]);
  assert.equal(Math.round(LAYER_STEP*255),32);
  assert.equal(leafThrough(-.1,cards),1);
  assert(Math.abs(leafThrough(.4,[0,0,0,0])-Math.exp(-.97))<1e-15);
  const light=offsets.map(t=>leafThrough(t,cards));
  assert(light.slice(1).every((v,i)=>v<light[i]));
  assert.equal(leafThrough(3,cards,0),0);
  assert(leafThrough(3,cards,1)>0);
});
check('depth-guided haze excludes background spill, retains same-depth support, and falls back for a thin blocker',()=>{
  const near={depth:3,bilinear:.18,color:.08}, far={depth:23,bilinear:.82,color:.72};
  assert.deepEqual(fogSize(448,310),[256,177]);
  assert.equal(depthAffinity(3,23),0);
  assert(Math.abs(fogGuideResolve(3,[near,far])-.08)<1e-10);
  assert(Math.abs(fogGuideResolve(23,[near,far])-.72)<1e-10);
  assert.equal(fogGuideResolve(1.8,[near,far]),null);
  assert.equal(fogGuideResolve(3,[{...near,bilinear:.05},far]),null);
  assert(depthAffinity(4,4.06)>.99 && depthAffinity(4,4.20)<.5);
});
check('warm ribs are slanted in world and view, finite, and receive no sun through real visibility zero',()=>{
  const sun=[-.18,.795,-.58], eyeDir=new Vector3(...sun).normalize();
  const project=(t,v)=>{
    const pos=groveView(timeline(t),{companion:true,aspect:448/310});
    const camera=new PerspectiveCamera(63,448/310,.12,66);
    camera.position.set(...pos.eye);camera.lookAt(...pos.target);camera.rotateZ(pos.roll);camera.updateMatrixWorld();
    return new Vector3(...v).project(camera);
  };
  const axis=(sheet,y)=>[sheet.center[0]+y*sun[0]/sun[1],y,sheet.center[1]+y*sun[2]/sun[1]];
  for(const sheet of SHAFT_SHEETS){
    const lo=axis(sheet,4.0), hi=axis(sheet,12), p=axis(sheet,7.6);
    assert(shaftPlane(lo,sun).every((v,k)=>Math.abs(v-shaftPlane(hi,sun)[k])<1e-12));
    assert(warmShaftProfile(p,sun,10)[0]>.60);
    assert(warmShaftProfile([p[0]+8,p[1],p[2]],sun,10)[0]===0);
    assert(warmShaftProfile(axis(sheet,20),sun,10)[0]===0);
    assert(warmBeamMass(p,sun,10,0,30)===0);
    assert(warmBeamMass(p,sun,10,1,9)===0);
    assert(warmBeamMass(p,sun,10,.29,30)<warmBeamMass(p,sun,10,1,30)*.29);
    for(const t of [3,8]){
      const a=project(t,lo),b=project(t,hi);
      assert(Math.abs(a.x-b.x)>(sheet===SHAFT_SHEETS[0]?.22:.065) && Math.abs(a.y-b.y)>.24);
    }
  }
  assert.equal(eyeDir.x<0 && eyeDir.y>0 && eyeDir.z<0,true);
});

check('wing intersection fixture distinguishes overlap, separation, and shader clipping',()=>{
  assert.deepEqual(selfCheck(),{injected:true,separated:true,discarded:true});
});
console.log(count+' assertions passed');
