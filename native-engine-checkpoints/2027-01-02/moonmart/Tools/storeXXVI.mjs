// Moon Mart / the dairy window. All dimensions are metres. The door passes
// behind the display and the old paper notice at x=1.31 remains on the glass.
export default function storeXXVI(T,add,solid){
 const V=T.Vector3,zero=[0,0,0],one=[1,1,1],zUp=[90,0,0],pi=Math.PI
 const sea='#195447',edge='#476d5b',brass='#b5894f',ink='#192e30',gold='#e4ba72',rubber='#242826'
 const cream='#f6e5bf',milk='#ffeacc',red='#ac3929',blue='#146876',steel='#65726a',nickel='#a8aca1'
 let seed=91343
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const part=(g,p,s,c,mat='metal',r=zero)=>add(g,{p,s,r,color:c},mat,'store26')
 const cube=new T.BoxGeometry(),cyls=new Map()
 const box=(p,s,c,m,r)=>part(cube,p,s,c,m,r)
 const cyl=(p,d,h,c,m='metal',r=zUp,n=16)=>{
  if(!cyls.has(n))cyls.set(n,new T.CylinderGeometry(.5,.5,1,n))
  part(cyls.get(n),p,[d,h,d],c,m,r)
 }
 const rod=(p,q,d,c,m='metal',n=7)=>{
  const a=new V(...p),b=new V(...q),v=b.clone().sub(a),l=v.length()
  const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),v.normalize()))
  cyl(a.lerp(b,.5).toArray(),d,l,c,m,[e.x*180/pi,e.y*180/pi,e.z*180/pi],n)
 }
 const ring=(p,r,t,c,n=24)=>part(new T.TorusGeometry(r,t,5,n),p,one,c)
 const cable=(pts,d,c,m='plastic')=>part(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v=>new V(...v))),14,d/2,6),zero,one,c,m)
 const screw=(x,y,z,d=.015)=>{
  cyl([x,y,z],d*1.3,.0035,ink,'metal',zUp,10)
  cyl([x,y,z+.0032],d,.0042,nickel,'metal',zUp,7)
  box([x,y,z+.0055],[d*.76,d*.153,.001],rubber,'plastic',[0,0,rnd()*118])
 }
 // Rolled sheet, including a bevel on both rims.
 function panel([x,y,z],w,h,d,k,c,m='metal'){
  const u=w/2,v=h/2,r=Math.min(k,u*.58,v*.58),s=new T.Shape()
  s.moveTo(-u+r,-v);s.lineTo(u-r,-v);s.quadraticCurveTo(u,-v,u,-v+r)
  s.lineTo(u,v-r);s.quadraticCurveTo(u,v,u-r,v)
  s.lineTo(-u+r,v);s.quadraticCurveTo(-u,v,-u,v-r)
  s.lineTo(-u,-v+r);s.quadraticCurveTo(-u,-v,-u+r,-v)
  const b=Math.min(d*.18,r*.25,.002)
  const g=new T.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,curveSegments:3,bevelSegments:1})
  part(g,[x,y,z-d/2+b],one,c,m)
 }
 function scar(x,y,z,w,n,tone=brass){
  for(let i=0;i<n;i++){
   const a=x+(rnd()-.5)*w,b=y+(rnd()-.5)*.007,l=.004+rnd()**3*.034
   const verts=[a,b,z,a+l*.83,b-.0013,z,a+l,b+.001,z,a+l*.17,b+.0029*rnd(),z]
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals()
   part(g,zero,one,rnd()<.76?tone:'#736349','plastic')
  }
 }
 // Glazed transoms in an older green surround. Keep the winding gear on
 // the left clear. Both panes beside the automatic door remain transparent.
 for(const s of [-1,1]){
  for(const i of [1,2]){
   const x=s*(i===1?3.335:4.891),w=i===1?1.473:1.394
   const y=2.731
   for(const k of [-1,1]){
    box([x+k*w*.36,2.985,.096],[.039,.079,.028],sea)
    screw(x+k*w*.36,2.997,.112,.012)
    box([x,y+k*.223,.103],[w,.048,.057],ink)
    box([x,y+k*.222,.133],[w-.008,.037,.013],edge)
    box([x,y+k*.205,.14],[w-.037,.006,.009],brass)
    box([x+k*(w*.5-.021),y,.111],[.043,.421,.05],sea)
    for(const o of [-1,1])screw(x+o*(w*.5-.048),y+k*.224,.141)
   }
   // Alternating louvre lips are separated so they reveal the interior
   // obliquely. Patina is strongest below the low rail.
   const blades=(a,b)=>{
    const m=(a+b)/2,l=b-a
    for(let j=0;j<8;j++){
     const u=y+(j-3.5)*.0498
     box([m,u,.098],[l,.049,.012],['#607261','#546a5a','#647465'][j%3],'metal',[-38,0,0])
     box([m,u-.019,.115],[l,.0055,.011],j%3===0?'#8a9274':'#7c8c76')
    }
    if(l>.52)for(const k of [-1,1])box([m+l*k*.284,y,.122],[.008,.401,.008],steel)
   }
   if(s>0&&i===2){
    blades(x-w/2+.035,x-.237);blades(x+.237,x+w/2-.035)
   }else blades(x-w/2+.035,x+w/2-.035)
   scar(x,y-.232,.1415,w*.83,14,'#958369')
  }
  // Stamped sill, waxed green wood and a fine line of rubbed brass.
  for(const [ctr,w] of [[1.744,1.429],[3.337,1.481],[4.889,1.393]]){
   if(s>0&&ctr>4)continue
   const x=s*ctr
   box([x,.25,.145],[w,.159,.026],ink)
   for(const q of [-1,1]){
    const a=x+q*w*.248
    box([a,.253,.163],[w*.488,.148,.019],sea,'wood')
    box([a,.253,.175],[w*.445,.094,.013],'#396458','wood')
    box([a,.293,.183],[w*.444,.012,.01],edge)
    box([a,.205,.181],[w*.458,.01,.009],ink)
   }
   box([x,.326,.172],[w,.012,.022],brass)
   scar(x,.324,.184,w*.91,10,nickel)
   if(x<0)box([x,.978,.068],[w,.008,.067],brass)
  }
 }
 // Painted extractor at the vending end, with offset curved fins and a
 // removable wire guard. The window behind it is left untouched.
 {
  const x=4.891,y=2.73
  panel([x,y,.131],.473,.467,.102,.027,'#b4ab90')
  panel([x,y,.182],.443,.438,.019,.026,'#ded6bc','plastic')
  cyl([x,y,.194],.392,.01,'#36423b','plastic',zUp,44)
  cyl([x,y,.2],.355,.008,'#172123','plastic',zUp,44)
  for(let i=0;i<5;i++){
   const a=i*72,b=a*pi/180
   const fan=new T.Shape()
   fan.moveTo(.036,-.017);fan.quadraticCurveTo(.124,-.038,.169,-.009)
   fan.bezierCurveTo(.169,.033,.139,.089,.097,.104)
   fan.quadraticCurveTo(.073,.045,.032,.028);fan.lineTo(.036,-.017)
   part(new T.ExtrudeGeometry(fan,{depth:.003,bevelEnabled:false,curveSegments:5}),[x,y,.206],one,i%2?'#728071':'#636f63','metal',[0,0,a])
   rod([x+.062*Math.cos(b),y+.062*Math.sin(b),.218],[x+.185*Math.cos(b),y+.185*Math.sin(b),.211],.005,nickel)
  }
  cyl([x,y,.213],.111,.023,'#948e77','metal',zUp,24)
  cyl([x,y,.225],.083,.011,'#ced2bb','plastic',zUp,20)
  for(let j=0;j<9;j++)ring([x,y,.217],.065+j*.015,.002,j===8?nickel:'#9e9f8d',38)
  ring([x,y,.211],.189,.008,steel,40)
  for(let k of [-1,1])for(let o of [-1,1])screw(x+k*.192,y+o*.191,.194,.017)
  cable([[x+.161,y+.21,.16],[5.109,3.018,.181],[5.248,3.054,.17],[5.339,3.115,.171]],.019,rubber)
 }


 // Double-hook enamel milk advertisement. Letter strokes and the bottle
 // silhouette are solid relief, so the sign requires no separate atlas.
 {
  const x=1.935,y=2.123
  for(const k of [-1,1]){
   const a=x+k*.294
   box([a,3.021,.122],[.039,.058,.071],steel)
   screw(a,3.022,.16)
   rod([a,3.006,.149],[a,2.41,.149],.0055,brass)
   ring([a,2.395,.149],.016,.0033,brass,16)
   box([a,2.38,.148],[.018,.032,.017],sea)
  }
  panel([x,y,.149],.817,.517,.033,.042,ink)
  panel([x,y,.168],.809,.509,.012,.041,sea,'plastic')
  panel([x,y,.177],.776,.475,.009,.032,gold)
  panel([x,y,.183],.756,.455,.008,.025,cream,'plastic')
  for(const k of [-1,1])for(const j of [-1,1])screw(x+k*.356,y+j*.206,.188,.011)
  scar(x,y-.24,.182,.693,7,steel)
  const u=x-.213
  cyl([u,y,.19],.276,.005,'#e5983e','plastic',zUp,40)
  for(let i=0;i<12;i++){
   const a=i*pi/6+pi/12
   rod([u+Math.cos(a)*.112,y+Math.sin(a)*.112,.195],[u+Math.cos(a)*.091,y+Math.sin(a)*.091,.195],.008,cream,'plastic')
  }
  // Screen-printed two-colour milk bottle.
  const outline=new T.Shape()
  outline.moveTo(-.054,-.174);outline.lineTo(.054,-.174)
  outline.quadraticCurveTo(.076,-.174,.076,-.154);outline.lineTo(.076,.032)
  outline.bezierCurveTo(.076,.087,.041,.072,.041,.128);outline.lineTo(.041,.16)
  outline.lineTo(-.041,.16);outline.lineTo(-.041,.128)
  outline.bezierCurveTo(-.041,.072,-.076,.087,-.076,.032);outline.lineTo(-.076,-.154)
  outline.quadraticCurveTo(-.076,-.174,-.054,-.174)
  const bottle=new T.ExtrudeGeometry(outline,{depth:.005,bevelEnabled:false,curveSegments:5})
  part(bottle,[u,y,.199],[1.13,1.061,1],blue,'plastic')
  part(bottle,[u,y,.205],one,milk,'plastic')
  panel([u,y+.16,.211],.104,.034,.007,.012,red,'plastic')
  panel([u,y-.05,.211],.15,.127,.006,.009,blue,'plastic')
  cyl([u,y-.048,.217],.085,.004,milk,'plastic',zUp,22)
  cyl([u+.016,y-.035,.221],.069,.005,blue,'plastic',zUp,22)
  const glyph=(x0,y0,w,h,d,t,paths)=>{
   for(const path of paths)for(let i=2;i<path.length;i+=2){
    const a=j=>[x0-.041+w*path[j],y0+h*path[j+1],.194]
    rod(a(i-2),a(i),d,t,'plastic',10)
    if(i===2)cyl(a(0),d,d*.73,t,'plastic',zUp,10)
    cyl(a(i),d,d*.73,t,'plastic',zUp,10)
   }
  }
  glyph(1.938,2.145,.085,.135,.022,sea,[[0,0,0,1,.5,.44,1,1,1,0]])
  glyph(2.056,2.145,.037,.135,.022,sea,[[.5,0,.5,1],[0,1,1,1],[0,0,1,0]])
  glyph(2.131,2.145,.066,.135,.022,sea,[[0,1,0,0,1,0]])
  glyph(2.234,2.145,.074,.135,.022,sea,[[0,1,0,0],[0,.4,1,1],[.31,.6,1,0]])
  box([2.078,2.1,.191],[.379,.007,.005],brass)
  glyph(1.961,1.977,.068,.08,.0095,red,[[0,1,.5,.51,1,1],[.5,.51,.5,0],[.14,.47,.86,.47],[.14,.25,.86,.25]])
  glyph(2.069,1.963,.076,.1,.017,red,[[0,.97,.74,1,1,.79,.68,.52,.25,.52],[.68,.52,1,.29,.8,.04,.44,0,0,.08]])
  cyl([2.139,1.968,.196],.023,.01,red,'plastic')
  glyph(2.215,1.963,.076,.1,.017,red,[[1,1,.1,1,0,.56,.74,.56,1,.36,.9,.12,.63,0,.06,.03]])
 }
 // Sample bottles sit in a narrow cradle on the exterior of the window,
 // to the left of the flower stand's string of lights.
 {
  const x=1.856
  // Twin rails into the rigid mullion, behind the flower stand.
  box([2.54,1.16,.108],[.052,.258,.033],sea)
  for(const y of [1.077,1.248]){
   box([2.096,y,.111],[.881,.026,.019],sea)
   box([2.294,y+.006,.122],[.421,.006,.006],edge)
   screw(2.54,y,.126,.013)
  }
  box([x,1.266,.175],[.399,.027,.154],'#9b5e32','wood')
  box([x,1.308,.243],[.403,.06,.018],'#c08349','wood')
  for(const s of [-1,1]){
   const a=x+s*.188
   box([a,1.314,.166],[.022,.097,.145],'#a36d43','wood')
   box([a,1.162,.107],[.022,.233,.019],sea)
   rod([a,1.095,.115],[a,1.257,.184],.014,sea)
   box([a,1.353,.226],[.017,.149,.012],brass)
   screw(a,1.319,.254,.012)
  }
  rod([x-.193,1.42,.226],[x+.193,1.42,.226],.007,brass)
  const g=new T.LatheGeometry([[.002,0],[.034,0],[.041,.007],[.042,.015],[.042,.123],[.041,.136],[.037,.146],[.026,.166],[.023,.177],[.023,.195],[.027,.197],[.027,.204],[.025,.207]].map(a=>new T.Vector2(...a)),20)
  for(let j=0;j<3;j++){
   const a=x+(j-1)*.118,z=.172,c=[blue,red,sea][j]
   part(g,[a,1.279,z],one,[milk,'#f4d3a9','#faefd4'][j],'plastic')
   cyl([a,1.486,z],.057,.015,c,'metal',zero,20)
   cyl([a,1.495,z],.044,.003,cream,'plastic',zero)
   cyl([a,1.376,z],.087,.054,c,'plastic',zero,20)
   cyl([a,1.376,z+.042],.035,.005,cream,'plastic')
   cyl([a+.005,1.381,z+.045],.027,.003,c,'plastic')
   cyl([a,1.343,z],.087,.004,gold,'plastic',zero,20)
  }
  scar(x,1.294,.253,.329,9,'#ebbf84')
 }


 // Retrofit the coin vender. Original lit key centres, cans, letters,
 // price display and pickup aperture stay visible inside the seals.
 {
  const X=4.81
  const keyRim=new T.CylinderGeometry(.5,.5,1,14)
  const oxide='#7c3036',cherry='#a93337',wine='#602633'
  for(const s of [-1,1]){
   const x=X+s*.617
   box([x,1.337,.995],[.034,1.139,.071],wine,'plastic')
   box([x-s*.012,1.337,1.044],[.013,1.089,.051],rubber,'plastic')
   box([x+s*.004,1.337,1.041],[.016,1.124,.022],cherry)
   box([X,1.337+s*.552,1.019],[1.211,.031,.107],wine)
   box([X,1.337+s*.549,1.076],[1.211,.023,.012],cherry)
   box([X,1.337+s*.537,1.075],[1.211,.006,.012],nickel)
   for(const k of [-1,1]){
    screw(x,1.335+k*.536,1.054,.012)
    box([x+s*.017,.366+k*.22,.983],[.026,.106,.034],oxide)
    cyl([x+s*.035,.366+k*.22,.977],.027,.104,steel,'metal',zero,10)
   }
   box([x+s*.036,.994,.968],[.006,1.886,.01],oxide)
   box([x+s*.013,.97,.972],[.011,1.85,.013],'#bf4c48')
   box([X+s*.37,.337,1.053],[.023,.202,.037],oxide)
   box([X,.338+s*.086,1.057],[.72,.018,.031],oxide)
   screw(X+s*.369,.338,1.073,.013)
  }
  for(let row=0;row<3;row++){
   const y=.905+.321*row
   box([X,y-.028,1.022],[1.194,.01,.068],steel)
   box([X,y+.024,1.037],[1.19,.007,.032],nickel)
   for(let j=0;j<8;j++){
    const x=4.301+.145*j
    // Elliptical switch surrounds reveal the original rectangular lamp.
    const g=keyRim
    part(g,[x,y,1.049],[.094,.007,.041],steel,'metal',zUp)
    part(g,[x,y,1.056],[.084,.009,.036],rubber,'plastic',zUp)
    const d=(row*3+j)%5
    box([x,y+.14,1.09],[.042,.005,.004],[sea,red,blue,brass,ink][d],'plastic')
    box([x,y+.132,1.09],[.024,.003,.004],steel,'plastic')
    cyl([x,y+.15,1.091],.009,.005,red,'plastic',zUp,8)
   }
  }
  // Cast metal coin bezel, return paddle and lock.
  panel([5.106,.613,1.053],.128,.048,.012,.012,steel)
  panel([5.106,.613,1.06],.099,.021,.007,.007,nickel)
  box([5.106,.613,1.065],[.083,.009,.004],ink,'plastic')
  cyl([5.233,.613,1.053],.075,.012,steel)
  cyl([5.233,.613,1.066],.058,.022,'#bf372a','plastic')
  box([5.233,.611,1.08],[.029,.006,.01],cream,'plastic')
  for(const k of [-1,1])screw(5.159+.125*k,.718,1.049,.011)
  cyl([5.376,.628,.973],.066,.018,oxide)
  cyl([5.376,.628,.989],.045,.021,nickel)
  box([5.376,.628,1.001],[.005,.022,.004],ink,'plastic')
  box([X,.419,1.086],[.744,.028,.059],cherry,'metal',[13,0,0])
  box([X,.272,1.061],[.685,.008,.011],steel)
  box([X,.347,1.059],[.677,.093,.006],'#253338','plastic')
  box([X,.314,1.064],[.677,.008,.009],ink)
  panel([X,.318,1.074],.143,.027,.021,.008,nickel)
  scar(X,.408,1.115,.671,9,nickel)
  panel([X,.113,.971],.956,.105,.018,.015,wine)
  for(let j=0;j<5;j++){
   const y=.078+.017*j
   box([X,y,.983],[.921,.009,.007],ink,'plastic')
   box([X,y+.006,.989],[.921,.006,.012],oxide,'metal',[-23,0,0])
  }
  for(let j=-2;j<=2;j++)box([X+j*.175,.113,.993],[.014,.099,.009],oxide)
  scar(X,.061,.981,.856,14,nickel)
  scar(X,1.883,1.083,.97,10,'#eb9676')
 }
 // Recycled zinc umbrella bin. The stamp, tie straps and gathered
 // folds are contained inside the original sidewalk footprint.
 {
  const x=1.545,slate='#334150'
  for(let i=0;i<4;i++){
   const u=1.32+i*.153,y=[.7394,.7423,.7113,.7159][i]
   const c=['#0d5561','#9d324f','#243349','#db871b'][i]
   for(let j=0;j<8;j++){
    const a=j*pi/4
    const pt=(h,t,r)=>[u+r*Math.sin(a+t),y+h,.533+r*Math.cos(a+t)]
    rod(pt(-.124,-.18,.053),pt(.034,.02,.056),.011,c,'plastic',6)
    rod(pt(.034,.02,.056),pt(.136,.25,.056),.011,c,'plastic',6)
   }
   cyl([u,y+.034,.533],.125,.023,c,'plastic',zero)
   cyl([u,y+.034,.595],.012,.006,brass,'metal',zUp,8)
  }
  for(const k of [-1,1]){
   box([x+k*.314,.29,.687],[.023,.528,.014],slate)
   box([x+k*.31,.29,.696],[.005,.528,.006],nickel)
   box([x,.294+k*.248,.688],[.633,.018,.014],slate)
   for(const s of [-1,1])screw(x+k*.312,.29+s*.225,.7)
   for(let j=0;j<4;j++)box([x+k*(.16+.037*j),.29,.685],[.01,.401,.009],'#52657a')
  }
  panel([x,.316,.697],.23,.244,.015,.023,ink)
  panel([x,.316,.707],.213,.227,.009,.021,cream,'plastic')
  const seal=new T.Shape()
  seal.moveTo(-.087,0);seal.bezierCurveTo(-.067,.094,.068,.094,.087,0)
  for(let j=0;j<3;j++)seal.quadraticCurveTo(.058-j*.058,.024,.029-j*.058,0)
  rod([x,.276,.715],[x,.40,.715],.009,ink)
  cable([[x,.28,.715],[x,.253,.715],[x+.011,.245,.715],[x+.028,.247,.715],[x+.032,.259,.715]],.009,ink)
  part(new T.ExtrudeGeometry(seal,{depth:.004,bevelEnabled:false,curveSegments:9}),[x,.323,.719],one,red,'plastic')
  scar(x,.555,.696,.584,10,nickel)
 }
}

