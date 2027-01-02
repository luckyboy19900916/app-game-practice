/** A tiny river in the gutter. All lengths here are metres. */
export default function skiffXVII(T,add){
 let seed=415230; const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const {sin,cos,PI}=Math, tau=2*PI, V=T.Vector3, of=(...a)=>new V(...a);
 const sphere=new T.SphereGeometry(.5,16,10),cube=new T.BoxGeometry(),can=new T.CylinderGeometry(.5,.5,1,14);
 const put=(g,p,s,color,mat='paper',r=[0,0,0],group='paper',glow=.46)=>add(g,{p,s,r,color,glow,group},mat,'skiff');
 function stroke(pts,r,c,m='paper',grp='paper'){
   let path=new T.CatmullRomCurve3(pts.map(v=>of(...v)));
   put(new T.TubeGeometry(path,Math.max(6,pts.length*2),r,6),[0,0,0],[1,1,1],c,m,[0,0,0],grp)
 }
 function fold(points,c){
   const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
   const a=[];for(let k=2;k<points.length;k++)a.push(0,k-1,k)
   geom.setIndex(a);geom.computeVertexNormals();put(geom,[0,0,0],[1,1,1],c)
 }
 // Red kraft paper, cream reverse and the gold edge of the folded sheet.
 for(const d of [-1,1])for(const s of [-1,1]){
   let keel=[s*.095,.0004,d*.033],tip=[s*.179,.091,0],mid=[0,.0565,d*.072];
   fold([[0,.0003,d*.042],keel,mid],d===s?'#c0361f':'#d1371a')
   fold([mid,keel,tip],s===1?'#ee5933':'#cb482b')
   fold([keel,[0,.0001,0],tip],'#71201a')
   fold([mid,tip,[s*.049,.0532,d*.042]],'#fff0b5')
   fold([[s*.049,.0532,d*.042],tip,[s*.052,.011,0]],'#edc985')
   stroke([mid,[s*.0895,.0738,d*.036],tip],.0018,'#ffe9ac')
   stroke([[0,.045,d*.0668],[s*.078,.0602,d*.036],[s*.159,.080,d*.0061]],.0008,'#ffba49')
   fold([[0,.055,d*.064],[s*.047,.054,d*.042],[0,.099,0]],'#fcdb97')
 }
 for(const s of [-1,1])fold([[s*.095,0,-.033],[s*.095,0,.033],[s*.179,.091,0]],'#a62d1d')
 // Ceramic rabbit passenger, ears, scarf and the small hand-held lantern.
 let pearl='#fff4d7',salmon='#fba786',ink='#372126',saffron='#e04123';
 function egg(x,y,z,l,h,b,c=pearl,r=[0,0,0],m='paper'){put(sphere,[x,y,z],[l,h,b],c,m,r)}
 egg(-.033,.074,0,.066,.091,.064)
 egg(-.032,.134,0,.091,.077,.088)
 for(const d of [-1,1]){
   egg(-.041,.186,d*.017,.026,.081,.025,pearl,[d*11,0,14])
   egg(-.032,.188,d*.018,.011,.064,.015,salmon,[d*11,0,14])
   egg(-.001,.137,d*.030,.011,.014,.011,ink)
   egg(.0028,.139,d*.033,.0043,.0043,.0043,'#ffffff')
   egg(-.005,.126,d*.035,.013,.008,.011,salmon)
   egg(-.015,.084,d*.023,.042,.023,.023,pearl,[0,0,5])
   egg(-.06,.075,d*.016,.033,.034,.033)
 }
 egg(.013,.13,0,.006,.004,.007,'#8a352a')
 egg(-.03,.103,0,.075,.015,.076,saffron)
 egg(-.055,.095,.026,.027,.022,.02,saffron)
 stroke([[-.055,.095,.028],[-.077,.08,.021],[-.11,.09,.019],[-.132,.084,.031]],.0058,saffron)
 // Ribbed, glowing paper globe in its bent brass stand.
 const brass='#cb8b41'
 stroke([[.081,.041,0],[.081,.139,0],[.068,.155,0],[.049,.148,0],[.049,.134,0]],.0019,brass)
 egg(.049,.107,0,.048,.053,.048,'#ffb94f',[0,0,0],'light')
 for(let i=0;i<8;i++){
   let a=i*tau/8
   stroke(Array.from({length:8},(_,j)=>{let b=j/7*2.7+.22;return [.049+.024*sin(b)*cos(a),.107+.026*cos(b),.024*sin(b)*sin(a)]}),.00065,'#df6c22')
 }
 for (let sy of [-1,1])put(can,[.049,.107+sy*.025,0],[.026,.0065,.026],brass)
 // The wake has detailed falling spray plus a soft bow and two shear lines.
 const plane=new T.PlaneGeometry()
 put(plane,[-.151,0,0],[.62,.344,1],'#ffffff','swash',[-90,0,0],'stream')
 for(let bank=0;bank<2;bank++){
   let x=bank===0?-1.87:3.08
   for(let i=0;i<48;i++){
     let p=rand()*tau,r=Math.sqrt(rand())
     let ox=x+.177*r*cos(p)*(bank===0?1.35:1), oz=3.618+.135*r*sin(p)
     put(sphere,[ox,-.006+(.012+.025*rand())*(1.-.86*r),oz],[.079+rand()*.054,.005,.024+rand()*.018],['#e59620','#914020','#f1aa27','#ba5220','#a74014','#f3c348'][i%6],'fruit',[rand()*24-12,rand()*150,rand()*35-17],'static')
   }
   for(let j=0;j<4;j++)stroke([[x-.102,.013,3.52+.051*j],[x-.035,.034,3.565+.046*j],[x+.11,.009,3.569+.05*j]],.003,'#643217','plastic','static')
 }
 // Each spray system uses a bounded pool of meshes. Stationary expanding rings
 // and parabolic glass beads use separate material paths and the same time origin.
 for(let i=0;i<4;i++){
   let group='ripple'+i
   put(plane,[0,0,0],[1.52,1.52,1],'#ffffff','stepring',[-90,0,0],group)
   for(let j=0;j<86;j++){
     let t=rand()*tau,k=.003+rand()*.0105;
     put(plane,[.03*cos(t),.003,.03*sin(t)],[k,k*(1.23+rand()),1],new T.Color(rand(),rand(),rand()),'stepbead',[0,360*rand(),rand()*40-20],group)
   }
 }
}
