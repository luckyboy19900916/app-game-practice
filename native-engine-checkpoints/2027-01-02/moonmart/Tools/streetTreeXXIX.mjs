// Keep the existing survey, pruning, planting sequence and shared bark.
// Across the crossing, a preserved-area foliage cluster is a very poor
// silhouette for the light. Retain individual blades in that footprint.
// The other street trees keep their original Nanite path and material.
import trees from './streetTreeXXIII.mjs'
export default function streetTreeXXIX(T,add){
 trees(T,(g,o,mat,area,custom)=>{
  if(mat!=='canopy')return add(g,o,mat,area,custom)
  const a=g.attributes,src=g.index.array,p=a.position
  // Keep the source normals of the bent blades and their hand-painted
  // UVs. Splitting complete triangles also keeps the kerb weeds intact.
  const parts=[[],[]]
  for(let i=0;i<src.length;i+=3){
   const at=src[i]
   const close=p.getZ(at)>6.44&&p.getY(at)>2.
   parts[close?1:0].push(src[i],src[i+1],src[i+2])
  }
  for(let k=0;k<2;k++){
   const list=parts[k]
   if(!list.length)continue
   const remap=new Int32Array(p.count).fill(-1),points=[],tri=[]
   for(const j of list){
    if(remap[j]<0){remap[j]=points.length;points.push(j)}
    tri.push(remap[j])
   }
   const out=new T.BufferGeometry()
   for(const [name,source] of Object.entries(a)){
    const n=source.itemSize,data=new Float32Array(points.length*n)
    let offset=0
    for(const old of points)for(let j=0;j<n;j++)data[offset++]=source.array[n*old+j]
    out.setAttribute(name,new T.BufferAttribute(data,n))
   }
   out.setIndex(tri)
   add(out,o,k?'leaf29':mat,k?'southPlane29':area,custom)
   out.dispose()
  }
 })
}
