export default function night({add,T,box,part,cold}){
 function block(p,s,color,m='plastic',group='static'){add(box,{p,s,color,group},m,'night')}
 function decal(x,y,z,w,h,yaw,rect,m='Nightprint',group='static'){
  let geo=new T.PlaneGeometry(),uv=geo.attributes.uv;
  for(let i=0;i<4;i++)uv.setXY(i,(rect[0]+4+(rect[2]-8)*uv.getX(i))/2048,1-(rect[1]+4+(rect[3]-8)*(1-uv.getY(i)))/1024);
  add(geo,{p:[x,y,z],s:[w,h,1],r:[0,yaw,0],color:'#ffffff',group},m,'night')
 }
 for(let i=-9;i<=9;i++)block([i*.60,3.204,-3.24],[.018,.014,9.1],'#888984','metal')
 for(let i=-12;i<=1;i++)block([0,3.204,i*.60],[11.72,.014,.017],'#888984','metal')
 for(let x of [-3.3,1.5,3.3])for(let z of [-2.7,-5.1]){
  block([x,3.198,z],[.551,.015,.548],'#51565c')
  for(let l=-9;l<=9;l++)block([x,3.186,z+l*.027],[.523,.015,.016],'#aaadb1','metal')
 }
 for(let x of [-4.72,-2.36,0,2.36,4.72])for(let z of [-1.38,-3.74,-6.1]){
  for(let i of [-1,1])block([x,3.117,z+i*.168],[1.75,.027,.016],'#96a3a1','metal')
  for(let i=-11;i<=11;i++)block([x+i*.071,3.115,z],[.005,.008,.32],'#a6aeae','metal')
 }
 for(let s of [-1,1]){
  block([s*3.62,2.49,-7.134],[3.54,.043,.55],'#47382b','wood')
  for(let j=0;j<7;j++){
   let x=s*(2.14+j*.485),h=[.31,.405,.27,.36,.32,.42,.34][j];
   if(s<0&&j==2||s>0&&j==5)continue;
   let y=2.516+h/2;
   block([x,y,-7.115],[.435,h,.39],['#ac754a','#b4875d','#c89a60'][j%3])
   block([x-.14,y,-6.917],[.044,h,.005],'#daaf79')
   if(j%3)decal(x+.038,y,-6.911,.295,.149,0,[0,512,1024,512])
   else block([x+.125,y,-6.91],[.128,.078,.008],'#f4e7ce')
  }
  block([s*4.98,2.586,-6.71],[.012,1.22,.012],'#6c6969','metal')
  for(let k of [-1,1])decal(s*4.98,2.13,-6.7+k*.005,.325,.656,k===1?0:180,[1536,0,512,1024])
 }
}
