/** Physical shelf clips and curlable paper tabs. Local +Z is the front of a shelf. */
export default function shift({T,add,box,solid,bakery}){
 const part=(geom,p,s,r,color,m='metal')=>add(geom,{p,s,r,color},m,'shift');
 const block=(p,s,c,m,r=[0,0,0])=>part(box,p,s,r,c,m);
 const ink=(pic,cols=1,rows=1,bow=0)=>{
   const plane=new T.PlaneGeometry(1,1,cols,rows), {position,uv}=plane.attributes;
   for(let j=0;j<uv.count;j++){
     const x=uv.getX(j),y=uv.getY(j);
     if(bow)position.setZ(j,bow*((1-y)*(1-y)+.24*Math.sin(4*x)*(1-y)));
     uv.setXY(j,pic>=8?.005+.99*x:(pic%4+.013+.974*x)*.25,pic>=8?.005+.49*y:1-(Math.floor(pic/4)+.987-.974*y)*.25);
   }
   plane.computeVertexNormals();return plane
 };
 // Fabric ribs, brass woven edge, low rubber thresholds.
 block([0,.003,-.774],[1.678,.007,.861],'#171e24','plastic');
 part(ink(8),[0,.007,-.774],[1.65,.84,1],[-90,0,0],'#ffffff','ShiftIXprint');
 for(let dir of [-1,1])block([dir*.832,.005,-.774],[.013,.005,.854],'#101921','plastic');
 function card(x,y,z,pic,size,roll,side=false,cold=false){
   function loc(u,v,w){return side?[x+w,y+v,z-u]:[x+u,y+v,z+w]}
   const a=side?90:0;
   let depth=cold?.036:.076;
   block(loc(0,0,.006),[.056,.018,.016],'#c1c6bd','metal',[0,a,0]);
   block(loc(0,.003,depth*.5),[.009,.004,depth],'#bab4a5','metal',[0,a,0]);
   const r=[0,a,roll];
   block(loc(0,-.012,depth-.002),[.034,.031,.006],'#394844','plastic',r);
   part(ink(pic,4,5,cold?.008:.023),loc(0,-size*.436-.008,depth),[size*1.04,size,1],r,'#fff8ed','ShiftIXprint');
   block(loc(0,.002,depth+.003),[.022,.014,.007],'#d5ab64','metal',r)
 }
 // Small enough to clear moving panes and the three favour markers.
 for(let [x,l,pic,r] of [[-.902,3,0,5],[.17,4,3,-5],[1.2,3,6,-5],[-.161,1,1,4],[.874,1,7,-4],[-1.23,1,5,7]]){
   card(x,.324+l*.383,-6.565,pic,.141,r,false,true)
 }
 for(let [x,l,pic,r] of [[-4.27,3,2,6],[-2.4,2,3,-8],[-3.42,4,4,-4],[-3.76,1,7,3],[2.43,3,4,4],[3.43,2,3,-4],[4.52,4,2,7],[4.24,1,5,-6]]){
   card(x,.103+l*.39,-6.795,pic,.21,r)
 }
 for(let [z,l,pic,r] of [[-2.3,3,2,6],[-1.33,2,5,-5],[-3.124,4,7,-3],[-4.58,3,4,8],[-5.433,2,7,-5],[-6.323,4,3,6]]){
   card(-4.926,.103+l*.39,z,pic,.184,r,true)
 }
 if(bakery)solid.push([[-1.012,.81,-2.375],[.61,1.62,.794]]);
}
