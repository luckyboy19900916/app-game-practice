// Diagnostic only. Every tested point is on both rendered triangle surfaces.
import * as THREE from '../../../demos/beech-nest/vendor/three.module.min.js';
const V=()=>new THREE.Vector3();
const a=V(),b=V(),c=V(),d=V(),e=V(),f=V(),dir=V(),hit=V();
const ray=new THREE.Ray();
export function triangleHit(p,q,allows=()=>true){
  [a,b,c].forEach((v,k)=>v.fromArray(p,k*3));
  [d,e,f].forEach((v,k)=>v.fromArray(q,k*3));
  for(const [corners,x,y,z] of [[[a,b,c],d,e,f],[[d,e,f],a,b,c]]){
    for(let i=0;i<3;i++){
      const s=corners[i],t=corners[(i+1)%3];
      const len=dir.subVectors(t,s).length();
      if(len<1e-9)continue;
      ray.set(s,dir.multiplyScalar(1/len));
      if(ray.intersectTriangle(x,y,z,false,hit)&&hit.distanceToSquared(s)<=len*len+1e-9&&allows(hit))return hit.toArray();
    }
  }
  return null;
}
export function worldTriangles(attr,matrix,start=0,end=attr.count){
  const v=V(),tris=[];
  for(let i=start;i<end;i+=3){
    const t=[];
    for(let k=0;k<3;k++){v.fromBufferAttribute(attr,i+k).applyMatrix4(matrix);t.push(v.x,v.y,v.z);}
    tris.push({t,box:bounds([t])});
  }
  return tris;
}
export function bounds(tris){
  const box=new THREE.Box3(),v=V();
  for(const t of tris)for(let j=0;j<9;j+=3)box.expandByPoint(v.fromArray(t,j));
  return box;
}
export function retained({x,y,z},travel){
  const g=(z-travel)*.3878509449;
  const lane=.38+1.28*Math.cos(g+.37)+.68*Math.sin(2*g+y*.24);
  return y<=4.8 || Math.abs(x-lane)>=.73+.39*Math.sin(2*g+y*.34);
}
export function selfCheck(){
  const wing=[-1,0,-1,1,0,-1,0,0,1],branch=[0,-1,-.5,0,1,-.5,0,1,.8];
  const separate=branch.map((v,i)=>i%3===0?v+3:v);
  return {injected:!!triangleHit(wing,branch),separated:!triangleHit(wing,separate),discarded:!triangleHit(wing,branch,()=>false)};
}
