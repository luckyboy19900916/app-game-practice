// Street counter. Local centimetres in each movable assembly.
// All ceramic profiles, the gooseneck, foam drawings, berries & tools are original.
export default function coffee(T,add){
 let g='brewbase',seed=3981
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const M=Math,S=M.sin,C=M.cos,P=M.PI
 const gold='#d79944',brass='#e3ad62',honey='#a36537',oat='#fce8ba',porcelain='#fff1d5',tea='#176358',ink='#18272a',brown='#553426',jet='#141719',milk='#fff1cc',crema='#a35521',coffee='#522410',glz='glaze',met='metal',pol='polish',wd='butcher',pl='plastic'
 const origin=[0,0,0],one=[1,1,1]
 function part(geo,p,col,mat=glz,s=one,r=origin){
   add(geo,{p:p.map(x=>x*.01),s:s.map(x=>x*.01),color:col,group:g,r,glow:.4},mat,'stall')
 }
 const B=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,14,9)
 function box(x,y,z,w,h,d,c,m=pl,r){part(B,[x,y,z],c,m,[w,h,d],r)}
 function ball(x,y,z,w,h,d,c,m,r){part(sphere,[x,y,z],c,m,[w,h,d],r)}
 function tub(x,y,z,a,b,h,c,m,n=44,r){part(new T.CylinderGeometry(a,b,h,n),[x,y,z],c,m,one,r)}
 function ring(x,y,z,d,t,c,m=glz,r=[90,0,0],n=54){part(new T.TorusGeometry(d,t,8,n),[x,y,z],c,m,one,r)}
 function lat(x,y,z,points,c,m=glz,n=64){part(new T.LatheGeometry(points.map(a=>new T.Vector2(...a)),n),[x,y,z],c,m)}
 function tube(p,d,c,m=glz,n=16,w=8){
   part(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(a=>new T.Vector3(...a))),n,d,w),origin,c,m)
 }
 function drop(x,y,z,rx,ry,rz,ang,col=milk,m=glz){ball(x,y,z,rx,ry,rz,col,m,[0,ang,0])}
 function bean(x,y,z,angle){
   let a=angle*P/180,c=['#774226','#402014','#5e3117','#553020'][M.floor(rand()*4)]
   drop(x,y,z,.58,.34,.37,angle,c,pl)
   tube([-.45,-.18,.19,.47].map(t=>[x+t*C(a)+.07*S(a)*S(t*7),y+.33-t*t*.52,z-t*S(a)+.07*C(a)*S(t*7)]),.055,'#241610',pl,6,5)
 }
 // Warm end-grain maple, dark wood serving board and brushed edge inlay.
 for(let i=0;i<14;i++)
  box(0,-2.52,-40.7+i*6.3,108,3.98,6.26,['#cb9356','#db9e5b','#cf9155','#c58b55','#d79c64'][i%5],wd)
 for(let a of [-1,1]){
  box(a*32.5,-.41,0,.21,.22,80,brass,met)
  box(a*33.3,-.408,0,.086,.22,80,brass,met)
 }
 box(0,-.295,-20.65,53,.56,16.9,'#6b3020',wd)
 for(let z of [-29.05,-12.28])box(0,.13,z,53,.36,.36,brass,met)
 for(let x of [-26.36,26.36])box(x,.11,-20.65,.35,.33,16.65,brass,met)
 for(let x of [-17.5,0,17.5]){
   ring(x,.025,-20.8,6.11,.102,gold,met)
   ring(x,.02,-20.8,5.69,.045,gold,met)
   for(let i=0;i<24;i++)drop(x+6.47*C(i*P/12),.047,-20.8+6.47*S(i*P/12),.115,.049,.115,0,brass,met)
 }
 // A dark weighing mat with knurled markings and four buttons.
 box(0,-.32,0,23,.37,19.9,'#112624',pl)
 box(0,-.12,0,22.55,.22,19.45,'#144e4b',met)
 tub(0,-.07,0,8.59,8.82,.16,jet,met,80)
 for(let r of [6.96,7.48,8.16,8.5])ring(0,.013,0,r,.067,brass,met)
 for(let i=0;i<64;i++)box(7.84*S(P*i/32),.014,7.84*C(P*i/32),.075,.1,i%4?.19:.44,brass,met,[0,i*5.625,0])
 for(let a of [-1,1])for(let z of [8.39,-8.39]){
   tub(a*9.91,.044,z,.62,.64,.18,'#101a1c',met)
   tub(a*9.91,.18,z,.44,.44,.13,brass,met)
   box(a*9.91,.253,z,.56,.03,.09,jet,met,[0,a*36,0])
 }
 // Folded cloth on the right and a silver spoon.
 box(21.94,-.36,3.8,14.6,.4,23.3,'#e9c798',pl)
 box(21.98,-.06,3.9,14.19,.37,22.9,porcelain,pl)
 for(let i of [15.42,15.8,16.32,27.42,27.96,28.32])box(i,.147,3.86,.21,.04,22.68,tea,pl)
 for(let i=0;i<61;i++)box(15.08+i*.23,.056,15.59,.12,.106,.62+.38*rand(),oat,pl)
 for(let i=0;i<53;i++)box(22,.131,-7.12+i*.43,13.53,.037,.079,'#e0c495',pl)
 for(let k=0;k<2;k++){
   let x=19.62+k*4.62
   tube([[x,.61,-1],[x,.48,1.8],[x,.31,6.4],[x,.36,11.9]],.34,k?gold:'#d3d4c9',pol,13,10)
   drop(x,.35,10.09,.68,.18,2.47,0,k?gold:'#dbdaca',pol)
   let bowl=new T.SphereGeometry(1,36,14,0,P*2,P*.5,P*.5)
   part(bowl,[x,.879,-2.75],k?brass:'#f2e7cc',pol,[1.87,.688,2.98])
   part(bowl,[x,.88,-2.75],k?brass:'#ebddca',pol,[-1.77,.616,2.85])
   let tor=new T.TorusGeometry(1,.048,8,42)
   part(tor,[x,.88,-2.75],k?brass:'#dbdaca',pol,[1.82,2.94,1.55],[90,0,0])
 }
 // Copper hand grinder and beans on the left.
 let X=-32.7,Z=-17.4
 lat(X,0,Z,[[.001,-.42],[6.4,-.42],[6.8,0],[6.68,.73],[5.8,1.1],[5.6,2.46],[5.39,10.99],[5.94,11.11],[5.9,13.03],[5.34,13.45],[.01,13.5]],tea)
 for(let [y,r] of [[.92,5.91],[2.03,5.7],[8.4,5.61],[8.88,5.57],[10.96,5.82],[12.73,5.9]])ring(X,y,Z,r,.132,brass,pol)
 tub(X,13.89,Z,6.4,5.11,1.27,brass,met)
 lat(X,0,Z,[[4,13.41],[7.49,17.25],[7.57,17.65],[7.39,17.98],[7.03,17.91],[5.45,15.9],[.01,15.84]],'#d38f4b',pol)
 tub(X,16.24,Z,6.21,4.94,.66,brown,pl)
 for(let i=0;i<90;i++){
   let p=rand()*2*P,r=rand()**.52*6.03
   bean(X+C(p)*r,17.96-1.18*(r/6)**2+rand()*.61,Z+S(p)*r,rand()*180)
 }
 tub(X,19,Z,.59,.56,5.36,brass,met)
 tube([[X,20.91,Z],[X-4,21,Z],[X-6.5,22.3,Z-2],[X-11.6,22.33,Z-3]],.47,brass,pol)
 ball(X-11.6,23,Z-3,1.49,2.3,1.49,brown,wd)
 tub(-21,.24,6.35,7.25,6.49,1.45,'#bf7746',wd)
 tub(-21,.97,6.35,6.79,6.78,.115,'#70371a',wd)
 ring(-21,1.16,6.35,7.01,.259,'#c98041',wd)
 for(let i=0;i<141;i++){
    let a=rand()*P*2,r=rand()**.56*6.14
    bean(-21+S(a)*r,1.5+1.59*(1-(r/6.2)**2)+rand()*.48,6.35+C(a)*r,rand()*180)
 }
 for(let i=0;i<23;i++)bean(-12.51-rand()*13.6,-.17,14+rand()*6.63,rand()*180)
 for(let i=0;i<11;i++)bean(-13.32-rand()*11.9,-.17,-4.75-rand()*5.32,rand()*180)
 // Stacked takeaway sleeves, two croissants & a tiny enamel vase.
 for(let i=0;i<5;i++){
  let y=6.2+i*1.25
  tub(36.6,y,-19.14,5.26,3.52,13.21,'#dbb375',pl)
  ring(36.6,y+6.63,-19.14,5.2,.205,porcelain)
 }
 tub(36.6,6.46,-19.14,4.71,4.0,4.51,tea)
 tub(36.6,17.83,-19.14,4.91,4.9,.25,brown,pl)
 lat(25,0,-34.4,[[.01,0],[3.7,0],[4.56,1.67],[4.86,7.62],[4.1,9.36],[2.2,11.77],[2.2,14.91],[2.51,15.09],[2.49,16.25],[1.8,16.32],[1.74,12]],tea)
 for(let y of [3,3.6,4.2])ring(25,y,-34.4,4.65,.1,brass,met)
 for(let i=0;i<10;i++){
   let x=25+S(i*3.62)*(4+i*.85),z=-34+C(i*3.62)*5.1,y=21+rand()*12.2
   tube([[25,12,-34],[25,16,-34],[x, y-2,z],[x,y,z]],.137,'#5b712d',pl)
   for(let j=0;j<6;j++){let a=j*P/3;ball(x+1.1*C(a),y+.84*S(a),z+.24,.95,.56,.41,i%3?'#ffcf61':porcelain,pl,[12,0,j*60])}
   ball(x,y,z+.65,.72,.72,.52,i%3?'#9d4816':gold,pl)
   drop((x+25)*.5-1, (y+16)*.5,-34,2.4,.4,1.32,i*47,'#657730',pl)
 }
 for(let [x,z,side] of [[-36,7,1],[40,5,-1]]){
  tub(x,.17,z,8.5,6,1.11,porcelain)
  ring(x,.73,z,8.39,.13,gold,met)
  for(let j=-6;j<=6;j++){
    let t=j/6,w=1-t*t*.67
    ball(x+j*.93,.99+w*1.32,z+2.69*t*t,1.16*w+.38,1.86*w,3.78*w,j%2?'#cd6821':'#e69031',glz,[2,-t*46,0])
    ball(x+j*.93,.97+w*2.57,z+2.6*t*t,.64*w,.78*w,2.57*w,j%2?'#b35012':'#d67c17',pl,[4,-t*46,0])
  }
 }

 // Thick, two-tone dipped porcelain with a gold lip and a loop handle.
 for(let i=0;i<3;i++){
   g='brewcup'+i
   const glaze=[tea,'#b53e25','#355b89'][i]
   lat(0,0,0,[[.001,.01],[3.8,.01],[4.09,.13],[4.16,.39],[4.24,.52],[4.65,.91],[5.53,2.07],[6.07,4.23],[6.43,7.4],[6.58,8.75],[6.51,9.01],[6.4,9.15]],glaze,glz,84)
   lat(0,0,0,[[6.44,9.11],[6.35,9.19],[6.15,9.19],[6.05,9.06],[5.98,8.82],[5.86,6.42],[5.54,4.31],[4.97,2.58],[4.59,1.91],[3.84,1.23],[2.69,.89],[.002,.82]],porcelain,glz,84)
   for(let [r,y,t] of [[6.47,9.056,.099],[6.52,8.38,.095],[6.49,8.02,.049],[4.18,.47,.108]])ring(0,y,0,r,t,brass,pol)
   tube([[5.95,7.28,0],[7.84,7.62,0],[9.79,6.92,0],[10.29,5.29,0],[9.49,3.42,0],[7.8,2.41,0],[5.04,2.36,0]],.682,glaze,glz,38,14)
   tube([[8.62,7.59,.62],[9.46,7.22,.652],[9.93,6.75,.646]],.086,brass,pol)
   // Inlaid moon, rays and berries.
   ball(0,5.07,6.186,1.78,1.78,.137,brass,met,[-7,0,0])
   ball(.46,5.38,6.231,1.55,1.55,.161,glaze,glz,[-7,0,0])
   for(let a of [-.61,.56,1.2,-1.2]){
     let x=6.25*S(a),z=6.25*C(a)
     for(let j=0;j<3;j++)ball(x,3.8+j*1.24,z+(j-1)*.109,.167,.17,.166,brass,met)
   }
   ball(.97,5.22,6.432,.32,.33,.09,gold,pol)
   g='brewtop'+i
   const vapor=new T.PlaneGeometry(7.88,13.75)
   part(vapor,[-1.38,15.28,-.45],'#ca9975','aroma',one,[-12,7,6])
   part(vapor,[1.54,15.68,-2.01],'#593324','aroma',[.79,1.12,1],[-18,-26,-8])
   tub(0,8.37,0,6.038,6.032,.23,i===2?'#ba6d2a':crema,glz,88)
   for(let k=0;k<3;k++)ring(0,8.476,0,5.91-k*.14,.079,['#8e4018','#f1ba63','#d3853c'][k])
   for(let j=0;j<55;j++){
     let p=rand()*2*P,r=5.31+rand()*.51,l=rand()*.089+.04
     drop(r*S(p),8.517,r*C(p),l,l*.51,l,0,j%2?'#8b3d0e':'#f6c881')
   }
   // White ribbons drawn on the surface. Fern, heart, morning sun.
   const line=(p,d=.13,col=milk)=>tube(p.map(([x,z])=>[x,8.503,z]),d,col,glz,21,7)
   function heart(t,x,z,col,h){
     for(let s of [-1,1]){
      drop(x+s*t*.87,h,z-.73*t,1.33*t,.056,2.11*t,s*32,col)
      line([[x+s*1.94*t,z-.78*t],[x+s*1.2*t,z+.42*t],[x,z+t*2.2]],.19*t,col)
     }
   }
   if(!i){
    for(let k=0;k<6;k++){
      let t=k/5
      for(let s of [-1,1]){
       let x=s*(2.49-1.29*t),z=2.36-4.81*t
       drop(x*.81,8.573,z,2.02-t*.91,.082,.409,s*26,milk)
       line([[x*1.33,z-1.06],[x,z-.275],[x*.55,z+.314],[.09*s,z+.84]],.147)
      }
    }
    heart(.445,0,-3.52,milk,8.556)
    line([[0,-3.3],[.029,-.3],[.05,3.19],[-.59,4.51]],.192)
   } else if(i===1){
     for(let n=0;n<5;n++){
       let scale=1.0-.155*n
       const shape=new T.Shape()
       shape.moveTo(0,1.41)
       shape.bezierCurveTo(-3,5.88,-6.44,1.58,0,-4.09)
       shape.bezierCurveTo(6.44,1.58,3,5.88,0,1.41)
       part(new T.ExtrudeGeometry(shape,{depth:.035,steps:1,curveSegments:29,bevelEnabled:true,bevelThickness:.023,bevelSize:.045,bevelSegments:2}),[0,8.531+n*.05,-n*.219],n%2?crema:milk,glz,[scale,scale,1],[-90,0,0])
     }
     for(let s of [-1,1])line([[s*4.26,-1.61],[s*4.06,1],[s*2.35,3.1],[s*.59,4.14]],.154)
   }else{
     ring(0,8.51,0,2.39,.152,milk)
     drop(0,8.533,0,1.97,.083,1.97,0,milk)
     for(let j=0;j<14;j++){
       let t=j*2*P/14+P/14
       drop(3.7*S(t),8.55,3.7*C(t),.433,.086,1.12,180*t/P-17,milk)
     }
     for(let j=0;j<3;j++)drop(.62*S(j*2*P/3),8.615,.62*C(j*2*P/3),.212,.053,.2,0,crema)
   }
 }
 // A vacuum fluted copper kettle whose pivot lies at the lip of its spout.
 g='brewpot'
 X=-17
 lat(X,0,0,[[.01,-11],[6.65,-11],[7.57,-10.8],[7.98,-9.65],[8.08,-7.81],[7.01,-2.05],[6.06,.21],[5.77,1.29],[5.76,2.06],[.01,2.06]],'#ac542d',pol)
 for(let [y,r] of [[-10.51,7.81],[-9.87,8.01],[-8.92,8.06],[-8.26,8.08],[-7.6,8.09],[-6.92,7.98],[-6.27,7.84],[-5.61,7.75],[-4.92,7.57],[1.72,5.91]])ring(X,y,0,r,.143,brass,pol)
 lat(X,0,0,[[.01,2.13],[6.23,2.17],[6.31,2.47],[6.24,2.72],[4.91,2.82],[3.92,3.19],[.01,3.59]],ink,met)
 ring(X,2.52,0,6.25,.145,brass,pol)
 tub(X,3.95,0,.85,.95,1.17,brass,pol)
 ball(X,4.99,0,1.73,1.21,1.73,brown,wd)
 tube([[X-5.67,.17,0],[X-9,1.47,0],[X-13.3,.39,0],[X-14.64,-3.81,0],[X-13.64,-10.7,0],[X-12.64,-11.7,0]],1.155,ink,glz,38,13)
 tube([[X-6.25,-8.73,0],[X-9.55,-8.73,0],[X-14,-8.73,0]],.641,brass,met)
 tube([[-10.61,-8.21,0],[-7.16,-7.6,0],[-5.55,-2.3,0],[-4.38,-.15,0],[-2.51,.87,0],[-.84,.67,0],[0,0,0]],.724,'#dc8b4c',pol,43,14)
 tube([[-.57,.54,0],[-.24,.25,0],[0,0,0]],.803,brass,pol,8,12)
 ball(.063,-.083,0,.665,.09,.66,jet,glz,[0,0,35])
 // Matching enamel creamer, pinched at the spout.
 g='brewjug'
 lat(8,0,0,[[.01,-12.87],[5.43,-12.87],[5.79,-12.31],[6.09,-8.41],[5.46,-.88],[5.5,-.34],[5.39,-.18],[5.21,-.32],[5.17,-.72],[5.57,-10.92],[.01,-11.51]],'#dde3d9',pol)
 for(let y of [-12.15,-11.55,-.39])ring(8,y,0,y>-1?5.41:5.89,.118,brass,pol)
 tube([[13,-1.71,0],[17,-1.89,0],[18,-3.26,0],[16.28,-9.81,0],[13.51,-10,0]],.51,'#ccae7d',pol,19,10)
 tub(8,-1.69,0,5.31,5.21,.33,milk)
 for(let s of [-1,1])tube([[3,-.39,s*2.39],[2,-.27,s*1.55],[.18,-.06,s*.27]],.32,'#ddd3ba',pol,13,8)
 ball(2.67,-.83,0,2.88,.525,1.3,'#cedbd4',pol,[0,0,-12])
 ball(2.69,-.57,0,2.54,.373,1.01,milk,glz,[0,0,-12])
 for(let m=0;m<2;m++){
   g=m?'brewpale':'brewdark'
   let colour=m?porcelain:'#743313'
   lat(0,0,0,[[.43,0],[.227,2],[.201,9],[.26,14],[.36,19.97]],colour,glz,20)
   g=m?'brewcream':'brewblack'
   tub(0,-.18,0,5.99,5.93,.38,m?'#ba753b':'#481901',glz,76)
   for(let i=0;i<3;i++)ring(0,.018,0,5.81-.11*i,.091,m?'#e8af72':'#b96927')
   if(m)for(let j=0;j<8;j++){
     let t=j*P/4
     drop(S(t)*1.69,.038,C(t)*1.69,1.44,.067,2.57,45*j+33,milk)
   }
 }
 g='brewsplash'
 for(let r of [.39,.74,1.22])ring(0,.147,0,r,.054,'#efa75f')
 for(let i=0;i<7;i++)drop(S(i*4.25)*.59,.13+rand()*.63,C(i*4.25)*.65,.061,.087,.061,0,'#e9bf81')
}
