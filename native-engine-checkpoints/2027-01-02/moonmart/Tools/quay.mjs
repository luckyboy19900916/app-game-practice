/* Riverside district, origin at the crossing, world Z -120 m. */
export default function quay({T,add,box,solid,lights}){
 let seed=628731;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const navy='#153544',brass='#d39647',foam='#bbd0ce',ink='#101d2a',iron='#22414d',hot='#ffbb65',cyan='#6cdbff';
 const W=p=>[p[0],p[1],p[2]-120];
 const shape=(geo,p,s,color,m='plastic',r=[0,0,0],g=.6)=>add(geo,{p:W(p),s,color,r,glow:g},m,'river');
 const B=(p,s,c,m='plastic',r,g)=>shape(box,p,s,c,m,r,g);
 const block=(p,s)=>solid.push([W(p),s]);
 const glow=(p,c,power,range)=>lights.push({p:W(p),color:c,power:power/.34,range});
 const round=new T.CylinderGeometry(1,1,1,12),rod=new T.CylinderGeometry(1,1,1,7);
 const pipe=(a,b,r,c,m='metal',int=.6)=>{
  const A=new T.Vector3(...a),D=new T.Vector3(...b).sub(A),Q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),D.clone().normalize());
  shape(rod,A.addScaledVector(D,.5).toArray(),[r,D.length(),r],c,m,new T.Euler().setFromQuaternion(Q).toArray().slice(0,3).map(a=>a*180/Math.PI),int)
 };
 const column=(x,z,y,h,r,c,m='metal')=>shape(round,[x,y,z],[r,h,r],c,m);
 const face=(p,w,h,region=0,yaw=0,lit=true)=>{
  const uvMap=[[0,0,2048,512],[0,512,2048,512],[0,1024,1024,1024],[1024,1024,1024,512],[1024,1536,1024,512]][region];
  let g=new T.PlaneGeometry(),uv=g.attributes.uv;
  for(let j=0;j<4;j++)uv.setXY(j,(uvMap[0]+5+(uvMap[2]-10)*uv.getX(j))/2048,1-(uvMap[1]+5+(uvMap[3]-10)*(1-uv.getY(j)))/2048);
  shape(g,p,[w,h,1],'#ffffff',lit?'Quaylitprint':'Quayprint',[0,yaw,0])
 };
 // A deep river backed by a layered skyline. Emissive rooms use deterministic occupancy.
 B([0,-1.31,-76],[310,.42,149],'#153447','river');
 for(let row=0;row<2;row++)for(let i=-14;i<=14;i++){
  let x=i*9.4+rand()*2.1,h=8+rand()*24+row*7;if(Math.abs(i)<4)h*=.66;
  let z=-83-row*22-rand()*11,w=6+rand()*3.3,skin=['#172d44','#1a2234','#22334d','#1e3041'][i+16&3];
  B([x,h/2-1,z],[w,h+1,8],skin);
  B([x,h-.34,z],[w+.22,.35,8.22],ink);
  if(i%4===0){
   B([x,h+.66,z],[w*.61,1.76,4.5],skin);pipe([x,h,z],[x,h+3,z],.058,ink);
   B([x,h+3,z],[.148,.169,.148],'#ff3c23','light',undefined,.8);
  }
  for(let k=1;k<h/2.28;k++){
   let a=rand()<.5?'#ffb565':'#60b9ea';
   if(rand()<.23)B([x,k*2.21,z+4.01],[w*.87,.059,.046],a,'light',undefined,.15);
   for(let l=-2;l<=2;l++)if(rand()<.45)B([x+l*w*.171,k*2.21+.68,z+4.016],[.52+rand()*.57,.42+rand()*.68,.041],rand()<.15?'#ffdfab':a,'light',undefined,.123+rand()*.47);
  }
 }
 for(let x of [-41,-23,25,61]){
  let h=x===25?49:37;
  for(let i=0;i<4;i++){
   let w=7.4-i;B([x,h*(i+.5)/4,-96],[w,h*.25,7.1],navy);
   for(let s of [-1,1])B([x+s*w*.437,h*(i+.5)/4,-92.39],[.146,h*.25,.114],x<0?'#ffb463':'#65d6ff','light',undefined,.61);
   for(let a=0;a<5;a++)B([x,h*(i+a*.2)/4,-92.41],[w*.79,.082,.104],cyan,'light',undefined,.15)
  }
  pipe([x,h,-96],[x,h+5,-96],.072,iron);B([x,h+5,-96],[.17,.259,.17],'#ff192f','light')
 }
 // Suspension bridge, double cables, towers, deck, bearings and quay lights.
 for(let sign of [-1,1]){
  let z=-52+sign*2.2;
  B([0,6.06,z],[156,1.16,.44],iron);B([0,6.42,z+.24],[156,.103,.051],hot,'light',undefined,.8);
  for(let x of [-22,22]){
   column(x,z,1.75,5.8,1.26,ink);
   B([x,11.08,z],[1.27,22.3,1.43],navy);
   for(let d of [-1,1])B([x+d*.46,13.7,z+.755],[.071,17.6,.082],'#72d5f6','light');
   B([x,21.28,z],[1.63,1.15,1.66],iron);B([x,22.34,z],[.36,.24,.36],'#ff5738','light')
  }
  const cable=x=>Math.abs(x)<=22?9.62+.024*x*x:8.07+.00912*(Math.abs(x)-60)**2;
  for(let j=-60;j<60;j++){
   let y=cable(j);
   pipe([j,y,z],[j+1,cable(j+1),z],.072,'#87e0fe','light',.39);
   if(j%2===0){pipe([j,y,z],[j,6.7,z],.023,foam);B([j,y,z],[.133,.136,.153],hot,'light',undefined,1.36)}
   if(j%5===0){pipe([j,6.6,z],[j,7.8,z],.038,iron);B([j,7.8,z],[.207,.094,.127],hot,'light')}
  }
 }
 B([0,6.16,-52],[156,.85,4.3],ink);
 for(let x of [-22,22])for(let y of [10.45,18.42])B([x,y,-52],[1.21,.92,5.2],iron);
 // Flood wall, damp promenade and T-shaped timber pier.
 B([0,-.83,20],[180,1.617,43.4],'#384e50','paving');
 block([0,-.23,7.58],[30,.43,18.56]);
 B([0,-.64,-1.625],[166,1.18,.26],'#777677','wall');
 for(let j=-29;j<=29;j++){
  for(let z of [-1.32,4.82,9.2])B([j*1.15,-.029,z],[1.127,.045,.24],'#4b6069','metal');
  for(let z of [5.08,9.45])B([j*1.15,-.021,z],[1.129,.045,.036],'#cc9863','metal')
 }
 block([-1.3,-.24,-3.784],[12.95,.477,4.18]);
 for(let j=0;j<24;j++){
  const z=-1.75-j*.175;
  for(let i=-2;i<2;i++)B([-1.3+(i+.5)*3.234,-.08,z],[3.226,.16,.171],['#9e7054','#805438','#a17547','#976542'][Math.floor(rand()*4)],'wood');
 }
 for(let x of [-7.62,-5.35,-3.3,-1.26,.93,3.02,5.02]){
  B([x,-.482,-3.79],[.23,.79,4.22],navy);
  for(let z of [-5.782,-1.95])column(x,z,-.69,1.69,.148,ink);
  for(let j=0;j<24;j++)column(x,-1.75-j*.175,.004,.013,.012,iron)
 }
 B([-1.3,.005,-5.065],[12.9,.011,.076],amber(),'paint');
 for(let z=-4.24;z<5.5;z+=.69)B([.86,.006,z],[.059,.012,.43],hot,'paint');
 function amber(){return '#feba41'}
 function fence(x,z,n,dx,dz){
  for(let i=0;i<=n;i++){
   let a=x+i*dx,b=z+i*dz;
   column(a,b,.542,1.07,.047,iron);column(a,b,.108,.204,.095,navy);
   column(a,b,1.086,.106,.064,brass);column(a,b,.856,.096,.052,hot,'light');
   if(i<n)for(let y of [.21,.47,.73,1.003])pipe([a,y,b],[a+dx,y,b+dz],y>1?.033:.016,y>1?brass:iron)
  }
  block([x+n*dx*.5,.57,z+n*dz*.5],[Math.abs(n*dx)+.12,1.25,Math.abs(n*dz)+.12])
 }
 fence(-7.68,-5.734,7,1.82,0);fence(-7.71,-5.71,3,0,1.342);fence(5.048,-5.71,3,0,1.342);
 fence(5.06,-1.64,17,1.66,0);fence(-7.76,-1.64,16,-1.66,0);
 block([0,1.2,11.03],[29,3,.3]);
 for(let x of [-13.26,13.26])block([x,1.5,4.7],[.24,3,14.2]);
 // Brass ship bell, mooring cleats, passenger signage and rescue ring.
 for(let x of [3.25]){
  B([x,.82,-5.46],[.18,1.65,.18],iron);B([x,1.817,-5.46],[.97,.97,.082],navy);
  face([x,1.82,-5.41],.921,.921,2,0,false);block([x,.917,-5.47],[.38,1.834,.282])
 }
 for(let x of [-6.98,-3.97,-.52,3.69]){
  column(x,-5.33,.179,.34,.101,navy);column(x,-5.33,.34,.069,.138,ink);
  for(let r=0;r<3;r++)shape(new T.TorusGeometry(.151+r*.032,.014,6,26),[x,.037,-5.33],[1,1,1],'#c69560','wood',[90,0,0])
 }
 const seaBell=new T.LatheGeometry([[.016,.3],[.084,.281],[.12,.215],[.149,.072],[.21,.023],[.206,0],[.175,.024],[.104,.204],[.054,.243]].map(p=>new T.Vector2(...p)),32);
 B([-4.11,1.14,-5.42],[.095,2.26,.108],foam,'metal');
 B([-4.39,2.22,-5.42],[.625,.07,.102],brass,'metal');
 pipe([-4.11,1.87,-5.42],[-4.51,2.22,-5.42],.026,brass);
 add(seaBell,{group:'chime',p:[0,-.30,0],s:[1,1,1],color:'#f5bd65'},'metal','river');
 add(rod,{group:'chime',p:[0,-.410,0],s:[.011,.77,.011],color:'#dbb778'},'metal','river');
 add(new T.SphereGeometry(.044,12,9),{group:'chime',p:[0,-.76,0],s:[1,1,1],color:hot,glow:.53},'light','river');
 add(new T.PlaneGeometry(),{group:'foam',p:[3,.0,0],s:[18,9.6,1],r:[-90,0,0],color:'#e0f7ff'},'wake','river');
 for(let i=0;i<8;i++)shape(new T.TorusGeometry(.307,.062,9,8,Math.PI*.25),[2.25,.884,-5.627],[1,1,1],i%2?'#f36c2c':foam,'plastic',[0,0,i*45]);

// Pier lighting, small shops, park entrance and linear tree planters.
 function lamp(x,z,slim=false){
  let h=slim?2.31:3.95;
  column(x,z,h/2,h,.061,navy);column(x,z,.31,.62,.115,iron);column(x,z,.11,.21,.178,ink);
  for(let y of [h-.39,h-.44,.6,.54])column(x,z,y,.029,.093,brass);
  B([x,h-.14,z],[.287,.418,.287],hot,'light',undefined,1.18);
  for(let k of [-1,1])for(let l of [-1,1])B([x+.135*k,h-.14,z+.135*l],[.026,.436,.026],iron);
  B([x,h+.08,z],[.418,.047,.418],navy);B([x,h-.37,z],[.37,.063,.37],navy);
  shape(new T.ConeGeometry(.299,.197,4),[x,h+.18,z],[1,1,1],iron,'metal',[0,45,0]);
  glow([x,h-.339,z+.18],'#ffc06b',slim?6.4:24,slim?4.7:6.3)
 }
 for(let x of [-17.42,-11.13,-6.32,5.44,11.48,17.32])lamp(x,-1.12);
 lamp(-7.44,-3.02,true);lamp(4.844,-5.47,true);
 for(let x of [-8.5,8.5,-2.97,3.11])lamp(x,6.99);
 glow([-4.51,2.47,-4.03],'#ffb16a',9.5,4.1);glow([-2.31,3.04,-6.27],'#91c8ed',9.3,5.5);
 for(let [x,y,z,w,h,typ] of [[-5.14,2.36,-1.419,2.82,.68,1],[2.683,2.53,4.04,2.96,.723,0]]){
  for(let s of [-1,1]){
   column(x+s*w*.43,z,y*.5,y+.23,.059,iron);
   column(x+s*w*.43,z,.217,.47,.092,navy)
  }
  block([x,y/2,z],[w*.894,y,.18]);B([x,y,z],[w+.098,h+.129,.149],iron);
  B([x,y+h*.5+.061,z],[w+.19,.057,.266],brass);
  face([x,y,z+.076],w,h,typ);face([x,y,z-.076],w,h,typ,180)
 }
 for(let s of [-1,1]){
  const x=s*9.13,z=5.8;
  B([x,1.62,z],[5.84,3.26,4.83],navy,'brick');block([x,1.68,z],[5.96,3.36,5.07]);
  B([x,3.29,z],[6.64,.17,5.55],iron,'metal');B([x,3.115,z],[6.44,.047,5.54],hot,'light');
  for(let k=-2;k<=2;k++){
   let v=x+k*1.094;
   B([v,1.39,z-2.449],[1.037,1.874,.098],'#604130','wood');
   B([v,1.4,z-2.516],[.949,1.769,.053],k%2?'#f99b53':'#ffca80','light',undefined,.32);
   for(let y of [.78,1.66,2.141])B([v,y,z-2.567],[1.026,.041,.044],navy);
   for(let i=0;i<4;i++)B([v-.37+i*.236,1.83,z-2.551],[.145,.32,.11],['#542f22','#713c22','#435456'][i%3]);
   B([v,2.681,z-2.55],[1.12,.09,.78],k%2?'#ac4833':'#ffdda1','plastic',[-14,0,0]);
   B([v,2.51,z-2.932],[1.12,.178,.022],k%2?'#ac4833':'#ffdda1')
  }
  for(let z0 of [4.5,6.42]){
   B([x-s*2.954,1.544,z0],[.071,1.67,1.763],'#efab53','light',undefined,.32);
   for(let y of [.88,1.68,2.12])B([x-s*3.009,y,z0],[.06,.045,1.8],iron);
   for(let k of [-1,0,1])B([x-s*3.009,1.54,z0+k*.66],[.058,1.661,.063],iron)
  }
  B([x-s*3.14,2.77,z],[.108,1.19,2.19],ink);
  face([x-s*3.217,2.77,z],2.091,1.115,s>0?4:3,-s*90);
  glow([x-s*3.393,2.45,z],'#ffa459',11.61,4.9);glow([x,2.33,z-3.42],'#ffd69f',12.25,4.7)
 }
 const leaf=new T.IcosahedronGeometry(1,0);
 function tree(x,z,h,i){
  B([x,.21,z],[1.48,.394,1.52],iron,'paving');B([x,.429,z],[1.29,.059,1.326],'#292424','wood');
  block([x,.946,z],[1.45,1.87,1.52]);
  pipe([x,.41,z],[x-.174,h*.58,z+.126],.137,'#653f2a','wood');
  for(let k=0;k<8;k++){
   const a=k*2.397,b=.82+rand()*.96,p=[x+b*Math.sin(a),h*(.74+.44*rand()),z+b*Math.cos(a)];
   pipe([x-.174,h*.58,z+.126],p,.057,'#855e46','wood');
   for(let n=0;n<6;n++){
    const u=rand()*6.28,f=[p[0]+Math.sin(u)*.625,p[1]+rand()*.817-.17,p[2]+Math.cos(u)*.629];
    pipe(p,f,.017,'#795741','wood');
    for(let j=0;j<7;j++){
     let c=(i%3===0?['#de7a27','#d9932f','#9d401b']:['#28554b','#43814e','#70a146'])[Math.floor(rand()*3)];
     shape(leaf,[f[0]+rand()*.674-.33,f[1]+rand()*.58-.295,f[2]+rand()*.64-.32],[.187,.114,.287],c,'plastic',[rand()*79,rand()*180,rand()*96]);
    }
   }
  }
 }
 for(const [i,p] of [[-4.45,3.41],[4.5,7.06],[12.58,1.201],[-11.982,1.068],[7.56,1.113],[-6.93,9.775],[-5.8,8.321],[9.49,9.623],[2.912,9.573],[-2.61,9.55],[.11,10.42]].entries())tree(...p,3.33+rand()*1.26,i)
 for(let k=-6;k<7;k++){
  B([k*2.845,1.67,12.45],[2.88,3.48,.59],navy,'wall');
  B([k*2.845,3.488,12.45],[2.856,.135,.775],ink);
  B([k*2.845,3.437,12.042],[2.856,.029,.017],hot,'light',undefined,.315);
  B([k*2.845,2.147,19.07],[2.852,6.73+rand()*12.,8],navy,'brick')
 }
 for(let x of [-4.722,3.39,10.57]){
  let z=x===-4.722?1.2:1.978;
  block([x,.456,z],[1.752,.91,.606]);
  for(let k=-2;k<=2;k++){
   B([x,.48,z+.105*k],[1.79,.06,.091],'#b7723f','wood');
   B([x,.765+k*.102,z+.255],[1.791,.081,.055],'#9a613e','wood')
  }
  for(let d of [-1,1])B([x+d*.68,.224,z],[.096,.448,.457],navy,'metal')
 }
 const rain=new T.PlaneGeometry();
 for(let j=0;j<4670;j++)shape(rain,[rand()*25-12.5,0,rand()*17-6.89],[.003+rand()*.004,.095+rand()*.157,1],new T.Color(rand(),rand(),rand()),'drops',[0,rand()*110-55,-7]);
}
