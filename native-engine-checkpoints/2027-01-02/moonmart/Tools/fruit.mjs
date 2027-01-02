export default function stand({T,add,solid}){
 let seed=935;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const box=new T.BoxGeometry(),apple=new T.SphereGeometry(.5,14,9),leaf=new T.SphereGeometry(.5,7,4),stem=new T.CylinderGeometry(.42,.5,1,5);
 const pos=apple.attributes.position;
 for(let i=0;i<pos.count;i++){
 let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),r=Math.hypot(x,z);
 let k=(1+y*.19)*(1+.044*Math.cos(Math.atan2(z,x)*5));
 pos.setXYZ(i,x*k,y*(1-.26*Math.exp(-r*r*34)),z*k)
 }
 apple.computeVertexNormals()
 function obj(g,p,s,color,m='plastic',r=[0,0,0]){add(g,{p,s,color,r},m,'fruit')}
 const a=-2.48,b=-4.7;
 solid.push([[a,.495,b],[2.03,.99,1.32]]);
 obj(box,[a,.364,b],[1.92,.728,1.18],'#174c48');
 obj(box,[a,.095,b],[1.94,.134,1.2],'#19232b');
 for(let s of [-1,1]){
 for(let i=0;i<20;i++)obj(box,[a-.891+.094*i,.435,b+s*.6],[.08,.53,.038],i%3?'#ad704e':'#955734','wood');
 for(let i=0;i<12;i++)obj(box,[a+.97*s,.435,b-.528+.096*i],[.035,.53,.084],i%3?'#ba8d5e':'#a7774b','wood')
 }
 obj(box,[a,.734,b],[2.02,.086,1.34],'#cd955c','wood');
 for(let j=0;j<2;j++)for(let i=0;i<3;i++){
 let x=a+.668*(i-1),z=b+(j-.5)*.64,t=j*3+i,base=.78+(i===1?.075:0);
 obj(box,[x,(base+.75)/2,z],[.632,base-.69,.613],'#533729','wood')
 for(let s of [-1,1])for(let l of [0,1]){
 obj(box,[x,base+.048+l*.079,z+s*.305],[.644,.067,.018],l?'#c99261':'#ae7245','wood')
 obj(box,[x+s*.31,base+.048+l*.079,z],[.018,.067,.6],l?'#cf9969':'#ac714f','wood')
 for(let ss of [-1,1])obj(box,[x+s*.287,base+.09,z+ss*.287],[.033,.208,.033],'#bb865c','wood')
 }
 for(let l=0;l<3;l++)for(let m=0;m<5-l;m++)for(let k=0;k<5-l;k++){
  if(l===2&&rand()<.25)continue;
  const X=x+(m-2+l*.5)*.111+rand()*.01,Y=base+.091+l*.084+rand()*.009,Z=z+(k-2+l*.5)*.109+rand()*.009;
  let c=new T.Color(['#af151c','#f89412','#add135','#fcce31','#ce2027','#76a71c'][t]).multiplyScalar(.73+rand()*.36);
  let w=.097+rand()*.016,h=w*(t==3?1.16:.96);
  obj(t==1?leaf:apple,[X,Y,Z],[w,h,w],c,'fruit',[rand()*32-16,rand()*170,rand()*22-11])
  if(l>=1&&t!==1){
    obj(stem,[X,Y+h*.43,Z],[.005,.033,.005],'#553421','plastic',[0,0,8]);
    if(rand()>.44)obj(leaf,[X+.014,Y+h*.52,Z],[.051,.007,.022],rand()>.5?'#4c8a16':'#24511b','plastic',[20,rand()*97,16])
  }
 }
 for(let s of [-1,1]){
 if((j==0)!=(s==-1))continue;
 obj(box,[x,base+.104,z+s*.324],[.277,.12,.024],'#1c282d')
 const g=new T.PlaneGeometry(),uv=g.attributes.uv;
 for(let n=0;n<4;n++)uv.setXY(n,(i*682+3+uv.getX(n)*672)/2048,1-(j*310+3+304*(1-uv.getY(n)))/1024)
 obj(g,[x,base+.104,z+s*.341],[.26,.11,1],'#ffffff','Fruitprint',[0,s==1?0:180,0])
 }
 }
}
