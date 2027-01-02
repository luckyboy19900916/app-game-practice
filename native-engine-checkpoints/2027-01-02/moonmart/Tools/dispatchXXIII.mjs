// Morning delivery. One bundled paper, three enamel racks, receipts and sight markers.
// Vertices are in local metres. Vehicles and other scene props retain their own batches.
export default function dispatch(T,add){
 const blue='#165954',coral='#a63326',gold='#dd923a',cream='#eddcad',ink='#26241f',paper='#eedfbb',green='#197163',brass='#bb7928'
 let tag='postkits'
 const part=(g,p,s,c,r=[0,0,0],m='plastic')=>add(g,{group:tag,p,s,color:c,r,glow:3},m,'press')
 const box=(p,s,c,r,m)=>part(new T.BoxGeometry(1,1,1),p,s,c,r,m)
 const barrel=(p,s,c,r,m,N=22)=>part(new T.CylinderGeometry(1,1,1,N),p,s,c,r,m)
 const hoop=(p,d,t,c,m)=>part(new T.TorusGeometry(d,t,7,48),p,[1,1,1],c,[0,0,0],m)
 const tube=(points,r,c,m='metal',segments=20)=>part(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a))),segments,r,7),[0,0,0],[1,1,1],c,[0,0,0],m)
 const rack=[[4.79,1.74,blue],[-5.97,1.74,coral],[-1.57,1.74,'#274461']]
 let seed=61
 const rng=()=>((seed=seed*48271%2147483647)/2147483647)
 for(let [j,[x,z,c]] of rack.entries()){
   const at=(a,b,d)=>[x+a,b,d+z]
   // Braced frame, clip, wooden tray and a stack of previous editions.
   for(const u of [-1,1]){
     for(const v of [-1,1]){
       barrel(at(.345*u,.48,.144*v),[.022,.766,.022],c,[0,0,0],'metal')
       barrel(at(.345*u,.107,.144*v),[.032,.064,.032],ink)
     }
     box(at(u*.344,.313,0),[.043,.046,.337],c,undefined,'metal')
     tube([at(u*.331,.812,.165),at(u*.354,1.053,.139),at(u*.39,1.45,-.03),at(u*.377,1.7,-.091)],.018,c)
   }
   box(at(0,.356,0),[.704,.032,.327],'#673218')
   for(let i=0;i<11;i++){
     const xx=-.089+rng()*.03,a=-4+rng()*7
     box(at(xx,.385+.019*i,0),[.438,.018,.29],i%2?paper:'#c4bca3',[0,a,0])
   }
   for(let i of [-1,1])box(at(-.074+i*.131,.499,.004),[.014,.234,.322],coral)
   box(at(0,.763,0),[.765,.207,.434],c,undefined,'metal')
   box(at(0,.875,.024),[.812,.038,.538],brass)
   box(at(0,1.217,-.157),[.757,.709,.078],c,undefined,'metal')
   box(at(0,1.219,-.109),[.724,.643,.018],cream)
   box(at(0,1.219,-.095),[.699,.617,.018],c)
   box(at(0,1.191,-.041),[.64,.203,.098],ink)
   for(let y of [1.079,1.306])box(at(0,y,.019),[.671,.024,.103],brass)
   for(let side of [-1,1]){
     box(at(.326*side,1.192,-.009),[.017,.215,.087],gold)
     box(at(.336*side,1.012,.103),[.052,.278,.435],c,undefined,'metal')
     for(let k of [0,1])barrel(at(.307*side,.718+k*.091,.221),[.008,.01,.008],cream,[90,0,0])
     box(at(.216*side,1.427,-.055),[.124,.014,.026],cream)
   }
   // Sloped weather hood, a two-colour numeral and a brass envelope emblem.
   box(at(0,1.596,-.014),[.822,.048,.464],c,[8,0,0],'metal')
   box(at(0,1.551,.215),[.843,.037,.027],gold,[0,0,0],'metal')
   const segments=[[-.042,.038,.014,.075],[.042,.038,.014,.075],[0,.078,.1,.015],
    [-.042,-.038,.014,.075],[.042,-.038,.014,.075],[0,-.078,.1,.015],[0,0,.1,.015]]
   for(let k of [[1,4],[2,1,6,3,5],[2,1,6,4,5]][j]){
     const [a,b,w,h]=segments[k];box(at(a-(j===0?.042:0),1.421+b,-.061),[w,h,.018],cream)
   }
   box(at(0,.762,.222),[.234,.114,.016],cream)
   for(let side of [-1,1])box(at(.056*side,.777,.233),[.131,.013,.008],c,[0,0,side*31])
   // Receipt stays in the tray for the remainder of a successful round.
   tag='receipt'+j
   box(at(0,1.17,.084),[.41,.089,.309],paper,[14,0,2])
   box(at(0,1.172,.084),[.043,.093,.318],coral,[14,0,2])
   barrel(at(.225,1.737,-.016),[.005,.359,.005],brass)
   box(at(.325,1.854,-.016),[.193,.118,.012],coral,[0,-8,0])
   box(at(.294,1.837,.001),[.053,.018,.009],cream,[0,-8,-38])
   box(at(.343,1.856,.01),[.088,.018,.009],cream,[0,-8,48])
   tag='postkits'
 }
 // Local paper points along Unreal X; newspaper print follows the rolls.
 tag='gazette'
 const radial=(a,r,x=0)=>[x,Math.cos(a)*r,Math.sin(a)*r]
 barrel([0,0,0],[.058,.34,.058],paper,[0,0,90])
 for(let s of [-1,1]){
   barrel([.171*s,0,0],[.049,.002,.049],'#af9a7d',[0,0,90])
   for(let i=0;i<3;i++)barrel([s*(.173+i*.001),0,0],[.041-i*.011,.003,.041-i*.011],i%2?'#998e74':cream,[0,0,90])
   barrel([s*.09,0,0],[.0605,.023,.0605],coral,[0,0,90])
   barrel([s*.082,0,0],[.061,.004,.061],gold,[0,0,90])
 }
 for(let j=0;j<3;j++){
   let base=2*Math.PI*j/3
   for(let k=0;k<7;k++){
     let a=base+.127*k+.1
     for(let s of [-1,1])box(radial(a,.0584,s*.126),[.034+.019*rng(),.001,.0015],ink,[a*180/Math.PI,0,0])
   }
   for(let i=0;i<6;i++)box(radial(base+.66,.0585,-.055+i*.0215),[.013,.0015,.011+.016*rng()],ink,[(base+.66)*180/Math.PI,0,0])
   box(radial(base+.15,.0586),[.121,.0014,.006],green,[(base+.15)*180/Math.PI,0,0])
   box(radial(base+.284,.0586),[.075,.0014,.003],ink,[(base+.284)*180/Math.PI,0,0])
 }
 tag='guide'
 hoop([0,0,.01],.492,.017,'#ffc129','light')
 for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    box([Math.sin(a)*.501,Math.cos(a)*.501,.011],[.014,i%3?.052:.113,.016],'#ffdf7a',[0,0,-a*180/Math.PI],'light')
 }
 // Thick enough for the third-person reflections to keep their silhouettes.
 for(let i=0;i<8;i++){
   tag='trail'+i
   part(new T.SphereGeometry(1,9,7),[0,0,0],[.020+i*.00196,.020+i*.00196,.020+i*.00196],'#ffe877',[0,0,0],'light')
 }
 tag='crosshair'
 hoop([0,0,0],.105,.018,'#d7fff0','light')
 tag='lockring'
 hoop([0,0,0],.162,.028,'#23ff93','light')
 for(let t of [-1,1])box([.109*t,0,0],[.127,.017,.012],'#45ffb8',undefined,'light')
}
