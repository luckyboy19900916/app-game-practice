import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const M=require('./model.js');
const results=[];
function test(name,fn){fn();results.push(name);}
const f={cx:450,base:650,scale:110}, t=M.grow();
const eq=(a,b,why)=>assert.ok(Math.abs(a-b)<1e-9,why);
test('deterministic geometry and stable IDs',()=>{
  assert.deepEqual(t,M.grow());
  assert.notDeepEqual(t,M.grow(82118));
  assert.equal(new Set(t.strokes.map(s=>s.id)).size,t.strokes.length);
  assert.ok(t.strokes.length>1200);
});
test('spruce silhouette tapers upward',()=>{
  const avg=(min,max)=>{const list=t.strokes.filter(p=>p.tier>=min&&p.tier<=max);return list.reduce((s,o)=>s+Math.hypot(o.x,o.z),0)/list.length;};
  assert.ok(avg(1,4)>avg(9,13)*1.3);
  assert.ok(avg(9,13)>avg(20,24)*1.6);
});
test('yaw has real 3D parallax and keeps world geometry',()=>{
  const a=M.camera(0),b=M.camera(Math.PI/2),t0=t.strokes.find(p=>p.x>.5);
  assert.notEqual(M.project(t0,a,f).x,M.project(t0,b,f).x);
  const c=M.camera(2*Math.PI);
  for(const p of t.strokes.filter((_,i)=>i%61===0)){
    eq(M.project(p,a,f).x,M.project(p,c,f).x,'2π loop x');
    eq(M.project(p,a,f).y,M.project(p,c,f).y,'2π loop y');
  }
});
test('depth sort consistently draws farther marks first',()=>{
  for(const yaw of [0,.25,Math.PI,Math.PI*1.21]){
    const q=M.sortProjected(t.strokes,M.camera(yaw),f);
    assert.ok(q.every((x,i)=>i===0||q[i-1].z<=x.z));
  }
  const probe={x:0,y:1,z:1,id:4},other={x:0,y:1,z:-1,id:9};
  assert.equal(M.sortProjected([probe,other],M.camera(0),f)[1].o.id,4);
  assert.equal(M.sortProjected([probe,other],M.camera(Math.PI),f)[1].o.id,9);
});
test('picker accepts only painted alpha, respects rotation and frontmost depth',()=>{
  const mk=(id,z,opaque,a=0)=>({o:{id},x:20,y:30,z,w:18,h:8,a,alpha:.8,mask:{w:3,h:1,rgba:Uint8ClampedArray.from([0,0,0,opaque[0],0,0,0,opaque[1],0,0,0,opaque[2]])}});
  const far=mk(77,-2,[255,255,255]),near=mk(44,2,[0,255,0]),hidden={o:{id:99},x:20,y:30,z:3};
  assert.equal(M.nearest([far,near,hidden],20,30).id,44);
  assert.equal(M.nearest([far,near,hidden],13,30).id,77,'transparent foreground yields to painted background');
  assert.equal(M.nearest([near],13,30),null,'brush bounds are not filled hit areas');
  assert.equal(M.nearest([hidden],20,30),null,'raw unpainted point is not pickable');
  assert.equal(M.nearest([mk(1,2,[255,255,255],Math.PI/2)],20,37).id,1);
  assert.equal(M.nearest([mk(1,2,[255,255,255],Math.PI/2)],27,30),null);
});
test('broad watercolor planes stay in world sectors as the viewer turns',()=>{
  const planes=M.pigmentPlanes(t);assert.deepEqual(planes,M.pigmentPlanes(t));
  assert.equal(planes.length,30);assert.equal(new Set(planes.map(p=>p.angle)).size,6);
  assert.ok(planes.every(p=>p.anchors.length>0&&p.tips.length===18));
  assert.ok(planes.some(p=>p.light<-.8)&&planes.some(p=>p.light>.8));
  const v=planes[1].tips[3],a=M.project(v,M.camera(-.28),f),b=M.project(v,M.camera(1.37),f);
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>30,'paint plane must rotate along real branches');
});
test('wet scallops track real branches, while sparse lifts leave staggered spaces',()=>{
 const scallops=M.canopyScallops(t);assert.deepEqual(M.canopyScallops(t),scallops);
 assert.equal(scallops.length,18);assert.equal(new Set(scallops.map(p=>p.band)).size,5);
 for(const mark of scallops){
   const br=t.branches[mark.branchIndex],dx=br.b.x-br.a.x,dz=br.b.z-br.a.z;
   const u=((mark.x-br.a.x)*dx+(mark.z-br.a.z)*dz)/(dx*dx+dz*dz);
   assert.ok(u>=.32&&u<=.54&&mark.w>.22&&mark.h>=.15);
   eq(br.a.x+dx*u,mark.x,'brush x on a real branch');
   eq(br.a.z+dz*u,mark.z,'brush z on a real branch');
 }
 const base=t.strokes.filter(o=>(o.tier===26||o.v>.52||o.id%5===0)&&o.id%4!==0&&o.y>=1.17&&o.y<=4.29);
 const keep=base.filter(M.liftedBough);
 assert.ok(keep.length/base.length>.60&&keep.length/base.length<.70);
 assert.ok(t.strokes.filter(o=>o.y<1.17).every(M.liftedBough),'lower skirts are not trimmed');
 const a=M.camera(-.28),b=M.camera(1.47);
 assert.ok(scallops.filter(s=>Math.abs(M.project(s,a,f).x-M.project(s,b,f).x)>18).length>=7,'scallops move at distinct real depths');
});
test('low bough washes sit on real branches and retire only selected dry needles',()=>{
  const washes=M.lowerBoughs(t);assert.deepEqual(washes,M.lowerBoughs(t));
  assert.deepEqual([0,1,2].map(i=>washes.filter(o=>o.band===i).length),[4,4,3]);
  const a=M.camera(-.28),b=M.camera(1.47);
  let moved=0;
  for(const o of washes){
    const p=t.branches[o.branchIndex];
    eq(o.x,M.mix(p.a.x,p.b.x,o.brushK),'world branch x');
    eq(o.z,M.mix(p.a.z,p.b.z,o.brushK),'world branch z');
    assert.ok(o.y>=.36&&o.y<1.17&&o.w/o.h>2.5,'thin low wash, not an upright paper flap');
    if(Math.abs(M.project(o,a,f).x-M.project(o,b,f).x)>22)moved++;
  }
  assert.ok(moved>=7,'lower washes follow true branches in both viewing angles');
  const low=t.strokes.filter(o=>o.y>=.38&&o.y<=1.15&&(o.tier===26||o.v>.52||o.id%5===0)&&o.id%4!==0);
  assert.ok(low.filter(M.lowerDryLift).length/low.length>.62&&low.filter(M.lowerDryLift).length/low.length<.73);
  assert.ok(t.strokes.filter(o=>o.y>1.15).every(M.lowerDryLift),'higher needles unchanged');
});
test('three value masses keep one world light direction through both turns',()=>{
  const glazes=M.connectedGlazes(t);assert.deepEqual(M.connectedGlazes(t),glazes);
  assert.deepEqual([0,1,2].map(i=>glazes.filter(p=>p.zone===i).length),[3,2,3]);
  const a=M.camera(-.28),b=M.camera(1.47);
  let moved=0;
  for(const p of glazes){
    assert.ok(t.strokes.includes(p.branch));
    assert.ok(Math.hypot(p.center.x-p.branch.x,p.center.y-p.branch.y,p.center.z-p.branch.z)<.12);
    assert.ok(p.opacity<.6&&p.thickness>.35);
    if(Math.abs(M.project(p.center,a,f).x-M.project(p.center,b,f).x)>20)moved++;
  }
  assert.equal(moved,6);
  const light=M.pigmentZone({x:.4,y:2.28,z:-.36}), dark=M.pigmentZone({x:-.4,y:2.28,z:.36});
  assert.equal(light.zone,'sky');assert.equal(dark.zone,'core');assert.ok(light.tone-dark.tone>1.8);
  const totals=new Map();for(const o of t.strokes){const v=M.pigmentZone(o);totals.set(v.zone,1+(totals.get(v.zone)??0));}
  assert.deepEqual([...totals.entries()].sort(),[['core',697],['sky',235],['wrap',289]]);
  assert.ok(M.pigmentZone({x:.47,y:.63,z:.55}).nearLow>.38,'low front veil is selectively thinned');
  assert.equal(M.pigmentZone({x:.47,y:2.63,z:.55}).nearLow,0);
});
test('plane picker chooses a nearby branch only on visible paint',()=>{
  const o1={id:51},o2={id:52},o3={id:53};
  const glyph=[{x:2,y:1},{x:9,y:1},{x:9,y:9},{x:6,y:9},{x:6,y:4},{x:4,y:4},{x:4,y:9},{x:2,y:9}];
  const a={poly:glyph,alpha:.54,anchors:[{x:3,y:5,o:o1},{x:7,y:3,o:o2}]};
  const b={...a,alpha:.22,anchors:[{x:7,y:3,o:o3}]};
  assert.equal(M.nearest([a,b],7,4).id,52);
  assert.equal(M.nearest([a,b],3,8).id,51);
  assert.equal(M.nearest([a,b],5,8),null,'paper notch does not hang ornament');
  assert.equal(M.nearest([b],7,4),null,'translucent background does not hang ornament');
});
test('ground projection round-trips across yaw and zoom',()=>{
  for(const yaw of [-3,-.25,0,4.9]){
    const cam=M.camera(yaw,1.13);for(const p of [{x:.5,y:0,z:-1},{x:-1,y:0,z:.71}]){
      const q=M.project(p,cam,f),b=M.unprojectGround(q.x,q.y,cam,f);
      eq(p.x,b.x,'ground x');eq(p.z,b.z,'ground z');
    }
  }
});
test('pigment footprint follows the 3D snow plane, not the screen',()=>{
  const print=M.snowprint(t), f={cx:0,base:0,scale:1}, all=[print.outline,...print.tidelines];
  assert.deepEqual(print,M.snowprint(t));assert.ok(all.every(loop=>loop.length>=20&&loop.every(p=>p.y===0)));
  const c=M.camera(-.28),d=M.camera(1.37),tip=M.project(print.tip,c,f);
  const xs=t.strokes.map(p=>M.project(p,c,f).x), ratio=-tip.x/(Math.max(...xs)-Math.min(...xs));
  assert.ok(ratio>1.5&&ratio<1.9,'left shadow relative to tree anchor span at the starting pose');
  assert.ok(M.project(print.tip,d,f).x>1&&M.project(print.tip,d,f).y>tip.y+.75,'the same mark moves in depth when turned');
  for(const poly of all)for(const p of poly){const q=M.project(p,d,f),inv=M.unprojectGround(q.x,q.y,d,f);
    eq(inv.x,p.x,'pigment stays on snow x');eq(inv.z,p.z,'pigment stays on snow z');}
});
test('wax channels and pools remain on the same projected snow at two orientations',()=>{
  const print=M.snowprint(t), wet=M.snowPigment(print);
  assert.deepEqual(wet,M.snowPigment(print));
  assert.equal(wet.blooms.length,8);assert.equal(wet.sweeps.length,11);assert.equal(wet.cuts.length,9);
  assert.ok(wet.cuts.some(p=>p.opacity===1)&&wet.cuts.some(p=>p.opacity<1));
  const world=[...wet.blooms,...wet.sweeps,...wet.cuts].flatMap(group=>group.points);
  assert.ok(world.every(p=>p.y===0&&p.x>-5.35&&p.x<3.81&&p.z> -3.7&&p.z<4.1),'world points fit the baked alpha plane');
  const refs=wet.cuts.map(p=>p.center);
  const projectRef=(angle)=>{
    const cam=M.camera(angle),a=M.project({x:0,y:0,z:0},cam,f),bx=M.project({x:1,y:0,z:0},cam,f),bz=M.project({x:0,y:0,z:1},cam,f);
    return refs.map(o=>{
      const q=M.project(o,cam,f);
      eq(a.x+o.x*(bx.x-a.x)+o.z*(bz.x-a.x),q.x,'alpha atlas x matches the snow projection');
      eq(a.y+o.x*(bx.y-a.y)+o.z*(bz.y-a.y),q.y,'alpha atlas y matches the snow projection');
      return q;
    });
  };
  const near=projectRef(-.28),far=projectRef(1.47);
  assert.ok(near.filter((p,i)=>Math.hypot(p.x-far[i].x,p.y-far[i].y)>20).length>=7);
});
test('three curved shadow glazes leave real exits while keeping root and neighbouring washes connected',()=>{
  const print=M.snowprint(t), values=M.shadowGlazes(print);
  assert.deepEqual(M.shadowGlazes(print),values);
  assert.deepEqual(values.map(g=>g.role),['root','turn','lift']);
  const planar=points=>points.map(o=>({x:o.x,y:o.z}));
  const outline=planar(print.outline),glazes=values.map(v=>planar(v.points));
  const dry=M.snowPigment(print).sweeps.map(s=>planar(s.points));
  let count=0,ink=0,empty=0,rootSlots=0,rootTied=0,ab=0,bc=0;
  for(let x=-4.65;x<.74;x+=.032)for(let z=-2.1;z<3.7;z+=.032){
    if(!M.inside(outline,x,z))continue;
    const [a,b,c]=glazes.map(o=>M.inside(o,x,z));count++;ink+=a||b||c;
    if(!a&&!b&&!c&&!dry.some(p=>M.inside(p,x,z)))empty++;
    ab+=a&&b;bc+=b&&c;
    if(Math.hypot(x,z)<.32){rootSlots++;rootTied+=a||b||c;}
  }
  assert.ok(ink/count>.49&&ink/count<.57);
  assert.ok(empty/count>.44,'paper exits are holes in the pigment geometry, not painted white');
  assert.ok(rootTied/rootSlots>.93&&ab>1000&&bc>1000,'three distinct strokes still join near the roots and at both overlaps');
  for(const yaw of [-.28,1.47]){
    const cam=M.camera(yaw),a=M.project({x:0,y:0,z:0},cam,f),v=M.project({x:1,y:0,z:0},cam,f),w=M.project({x:0,y:0,z:1},cam,f);
    for(const p of values.flatMap(v=>v.points)){
      const q=M.project(p,cam,f);assert.equal(p.y,0);
      eq(a.x+p.x*(v.x-a.x)+p.z*(w.x-a.x),q.x,'the alpha atlas is attached to ground x');
      eq(a.y+p.x*(v.y-a.y)+p.z*(w.y-a.y),q.y,'the alpha atlas is attached to ground y');
    }
  }
});
test('snow lift has smooth opposing slopes with nonuniform gaps',()=>{
  assert.equal(M.snowReliefAt(-6,5),0);
  let low=0,high=0,sun=0,shade=0,maxDelta=0;
  for(let x=-3.45;x<=3.45;x+=.1)for(let z=-3.3;z<=3.3;z+=.1){
    const h=M.snowReliefAt(x,z),d=M.snowReliefAt(x+.052,z-.021)-M.snowReliefAt(x-.052,z+.021);
    if(h>.115)high++;if(h<.008)low++;
    if(d>.018)shade++;if(d<-.018)sun++;
    maxDelta=Math.max(maxDelta,Math.abs(M.snowReliefAt(x+.004,z)-h));
  }
  assert.ok(high>180&&low>1100,'localized relief, not uniform terrain darkening');
  assert.ok(sun>200&&shade>200,'both sides of the curved folds are resolved');
  assert.ok(maxDelta<.014,'sub-pixel perturbations must not create hard edge steps');
});
test('snow stroke interpolates densely but caps pathological input',()=>{
  let a={x:0,z:.4},b={x:1,z:1};
  const p=M.trailLine(a,b,.055);
  assert.ok(p.length>20&&p.length<24);
  eq(p.at(-1).x,b.x,'line end x');eq(p.at(-1).z,b.z,'line end z');
  const fast=M.trailLine(a,{x:20,z:20},.055,7);assert.equal(fast.length,7);
  eq(fast.at(-1).x,20,'capped line reaches endpoint x');eq(fast.at(-1).z,20,'capped line reaches endpoint z');
});
test('shake launches fixed-color baubles then removes them at ground',()=>{
  const o=M.ornamentAt({x:.32,y:2,z:1},13);assert.equal(o.color,3);
  assert.strictEqual(M.fall(o,300),o);
  const [a]=M.launch([o],300);
  assert.ok(M.fall(a,600).y<a.y);
  assert.equal(M.fall(a,2100),null);
  assert.strictEqual(M.launch([a],900)[0],a);
});

console.log(results.map(x=>'✓ '+x).join('\n')+'\n'+results.length+' passed; '+t.strokes.length+' stable strokes, '+t.branches.length+' branches.');
