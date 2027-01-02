// Eastbank, a walk-up over the 24 hour store. Metres, ground at y=0.
// The street sign finishes at 4.613. Keep its cap and the blade sign clear.
export default function facadeXX(T,add) {
  let seed=819042
  const rng=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const {cos,sin,PI,min,max,abs,floor}=Math, rad=PI/180
  const rand=(a,b)=>a+(b-a)*rng(),pick=a=>a[floor(rng()*a.length)]
  const tint=(c,k)=>new T.Color(c).multiplyScalar(k)
  const V=(...a)=>new T.Vector3(...a),zero=[0,0,0],unit=[1,1,1]
  const cube=new T.BoxGeometry(),pole=new T.CylinderGeometry(.5,.5,1,8)
  const tile=new T.PlaneGeometry(),up=V(0,1,0)
  const put=(g,p,s,color,m='clay',r=zero,glow=.02)=>add(g,{p,s,r,color,glow},m,'facadeXX')
  const box=(x,y,z,w,h,d,c,m,r)=>put(cube,[x,y,z],[w,h,d],c,m,r)
  const face=(x,y,z,w,h,c,m='plastic',r)=>put(tile,[x,y,z],[w,h,1],c,m,r)
  const rod=(p,q,d,c,m='metal',g=pole)=>{
    const a=V(...p),b=V(...q),v=b.clone().sub(a),l=v.length()
    const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(up,v.normalize()))
    put(g,a.lerp(b,.5).toArray(),[d,l,d],c,m,[e.x/rad,e.y/rad,e.z/rad])
  }
  function curve(p,d,c,m='metal',n=12){
    put(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(t=>V(...t))),n,d/2,6),zero,unit,c,m)
  }
  const tube=(x,y,z,d,h,c,m='metal',r=zero)=>put(pole,[x,y,z],[d,h,d],c,m,r)
  const ring=(x,y,z,d,w,c,n=22)=>put(new T.TorusGeometry(d/2,w/2,5,n),[x,y,z],unit,c,'metal')
  const mesh=(p,i,c,m='clay',smoothCap=false)=>{
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setIndex(i);g.computeVertexNormals()
    if(smoothCap){
      const n=g.attributes.normal
      for(let j=8;j<16;j++)n.setXYZ(j,0,0,1)
    }
    put(g,zero,unit,c,m)
  }
  // Independent back vertices prevent opposing faces from cancelling the
  // normals of a thin leaf or cotton sheet in the static-mesh importer.
  const sheet=(p,i,c)=>{
    const n=p.length/3
    mesh([...p,...p],[...i,...i.slice().reverse().map(j=>n+j)],c,'plastic')
  }
  const red=['#a95238','#b26348','#a3573e','#a45435','#9e5239','#bb6f4f',
    '#99543a','#a45a49','#984f38','#bf7456','#a96453','#944a31','#af6045','#ac614b']
  const fired=['#763d2d','#7d432f','#8e4430','#ac5937','#8d4c31']
  const lime='#b7a28b',oldStone='#ab9b84',cutStone='#c2ae93',soot='#6a5e51'
  const charcoal='#273537',zinc='#85908b',verdigris='#436460',bronze='#a17445'
  const iron='#35433f',pipe='#51423a',gasket='#182628',oak='#6d4c34'
  const base=4.54,course=.08,front=.455,bottom=base+9*course,span=36*course
  const bays=[[-4.61,1.43],[-2.36,1.43],[0,1.15],[2.36,1.43],[4.61,1.43]]
  // The rear shell also encloses the old roof services, which finish below y=10.
  box(0,7.11,-3.85,11.98,6.82,7.91,'#844835')
  box(0,4.123,.279,11.994,.847,.352,'#8a6550')
  // Each exposed stretcher has a recessed mortar joint and a worn arris.
  // Reduce the number of vertices on the returns by bedding flush brick slips.
  function brick(x,y,w,h,z,c){
    const a=w/2,b=h/2
    const p=[],i=[]
    const k=min(.028,a*.19,b*.84),A=rand(.002,k*.66),B=rand(.002,k),C=rand(.002,k*.81),D=rand(.002,k)
    const rim=[[-a+A,-b],[a-B,-b],[a,-b+B*.73],[a,b-C*.56],[a-C,b],[-a+D,b],[-a,b-D*.69],[-a,-b+A*.76]]
    for(let j=0;j<2;j++)for(const [u,v] of rim){
      const t=j?.004:0
      p.push(x+u*(1-t/a),y+v*(1-t/b),j?z+rand(-.0009,.0009):front-.001)
    }
    for(let j=0;j<8;j++){
      const k=(j+1)%8
      i.push(j,k,k+8,j,k+8,j+8)
      if(j>0&&j<7)i.push(8,j+8,j+9)
    }
    mesh(p,i,c,'clay',true)
  }
  function courseRun(l,r,y,num){
    const pitch=.252,head=num%6===0
    const n=max(1,Math.round((r-l)/(head?.135:pitch)))
    const size=(r-l)/n
    let x=l
    for(let j=0;j<n;j++){
      let end=j===n-1?r:l+size*(j+1-(num%2)*.48)+rand(-.012,.013)
      if(j===n-2&&num%2)end+=size*.22
      const u=(x+end)*.5,shadow=.89+.11*cos(u*1.89+y*.76)-.12*(y<4.97)
      const stain=abs(abs(u)-5.62)<.19?.76:1
      const faded=rng()<.057
      const c=tint(faded?pick(['#bc9079','#b28260','#90614c','#78604e']):pick(rng()<.08?fired:red),
        shadow*stain*rand(.88,1.22))
      const z=front+rand(.009,.019)
      brick(u,y+rand(-.0019,.0019),end-x-rand(.006,.012),rand(.066,.073),z,c)
      if(rng()<.12) {
        // A lost sliver of face and a small lime inclusion.
        const d=min((end-x)*.25,rand(.012,.064)),s=u+rand(-.2,.21)*(end-x),t=y+rand(-.018,.023)
        mesh([s,t,z+.002,s+d,t-.003,z+.002,s+d*.33,t+rand(.003,.012),z+.002],[0,1,2],tint(c,rand(.53,.76)))
      }
      x=end
    }
  }
  for(let num=0;num<74;num++){
    const y=base+course*(num+.5),local=(num-9)%36
    const voids=num>=9&&local>=0&&local<23?bays:[]
    let l=-5.99
    for(let j=0;j<=voids.length;j++){
      const r=j===voids.length?5.99:voids[j][0]-voids[j][1]/2
      box((l+r)/2,y,.274,r-l,course,.362,tint(lime,rand(.79,.99)))
      courseRun(l,r,y,num)
      if(j<voids.length)l=r+voids[j][1]
    }
    for(const side of [-1,1]){
      const start=-7.8,stop=.45
      let z=start
      for(let j=0;z<stop-.028;j++){
        const end=min(stop,z+((num%2===1&&!j)?.143:rand(.239,.275)))
        face(side*5.994,y,(z+end)/2,end-z-.009,.071,tint(pick(red),rand(.68,.97)),'clay',[0,side*90,0])
        z=end
      }
    }
  }
  // Deep eaves with an iron drip edge. Cast corbels sit on a double brick course.
  for(const [y,h,d,c] of [[7.434,.051,.083,soot],[7.493,.074,.128,oldStone],[7.55,.044,.151,cutStone],
    [10.25,.064,.102,soot],[10.315,.084,.161,cutStone],[10.456,.16,.115,oldStone],[10.576,.082,.27,lime]]){
    box(0,y,.411+d/2,12.066,h,d,c)
    for(const s of [-1,1])box(s*(5.93+d*.414),y,-3.715,.074+d*.66,h,8.24,c)
  }
  for(let j=-20;j<=20;j++){
    box(j*.29,10.421,.55,.152,.157,.191,cutStone)
    box(j*.29,10.503,.561,.176,.056,.203,lime)
  }
  box(0,10.651,-3.597,12.31,.084,8.62,iron,'metal')
  box(0,10.708,-3.598,12.33,.037,8.64,zinc,'metal')
  for(let i=-5;i<=5;i++)box(i*1.087,10.641,.715,.025,.098,.019,charcoal,'metal')
  // Folded zinc roof joining the old fascia. Its shallow fall runs to the street.
  box(0,4.526,.879,11.985,.078,.914,iron,'metal',[4,0,0])
  box(0,4.622,.49,11.985,.157,.118,verdigris,'metal')
  box(0,4.703,.496,11.979,.026,.146,zinc,'metal')
  for(let k=-8;k<=8;k++)box(k*.69,4.572,.924,.031,.041,.811,zinc,'metal',[4,0,0])


  // Flat segmented arches over a stone lintel. Alternate hard-fired headers.
  function header(x,y,w,storey){
    const n=w<1.3?13:17
    box(x,y+.122,.274,w,.244,.362,lime)
    for(let j=0;j<n;j++){
      const u=(j+.5)/n-.5,k=j===(n-1)/2
      const a=u*w,b=u*(w+.134),h=.216
      const d=w/n*.46,e=(w+.134)/n*.46
      const f=k?.537:rand(.491,.504)
      const p=[]
      for(const z of [.454,f])p.push(x+a-d,y+.009,z,x+a+d,y+.009,z,x+b+e,y+h,z,x+b-e,y+h,z)
      mesh(p,[4,5,6,4,6,7,0,1,5,5,4,0,1,2,6,6,5,1,2,3,7,7,6,2,3,0,4,4,7,3],k?cutStone:pick(storey?red:fired))
    }
    box(x,y+.239,.439,w+.243,.042,.202,cutStone)
    box(x,y+.007,.343,w+.144,.053,.364,oldStone)
    box(x,y-.014,.439,w+.107,.023,.08,soot)
  }
  // Anchored pleats live behind the moving sashes. Gather a few at waist level.
  const pleat=(x,y,w,s,hue,tie,amount)=>{
    const p=[],idx=[],n=30
    for(let k=0;k<=10;k++){
      const t=k/10,b=1-.53*tie*Math.exp(-((t-.377)**2)*17)
      for(let j=0;j<=n;j++){
        const u=j/n,a=u*PI*10
        const dist=w*(.495-u*b*amount)
        p.push(x+s*dist,y+.016+t*1.556+.013*cos(a)*(1-t),.175+.018*sin(a+t*.36)+.021*sin(PI*t))
        if(k&&j){
          const i=k*(n+1)+j
          idx.push(...(s===-1?[i,i-1,i-n-2,i,i-n-2,i-n-1]:[i,i-n-2,i-1,i,i-n-1,i-n-2]))
        }
      }
    }
    mesh(p,idx,hue,'plastic')
    if(tie)box(x+s*w*(.495-.2*amount),y+.6,.212,w*amount*.415,.048,.03,bronze,'wood')
  }
  function sash(x,y,W,h,hinge,angle,c,bar){
    // All offsets are measured from the hinge, so the joinery, glass and
    // handles stay together even on the open casements.
    const a=-hinge*angle*rad
    const local=(u,v,z)=>[x+cos(a)*u*hinge+sin(a)*z,y+v,.344-sin(a)*u*hinge+cos(a)*z]
    function board(u,v,z,w,h,d,hue,m='wood'){
      put(cube,local(u,v,z),[w,h,d],hue,m,[0,a/rad,0])
    }
    board(W*.5,.03,0,W,.056,.06,c)
    board(W*.5,h-.024,0,W,.047,.06,c)
    for(const u of [.024,W-.024])board(u,h*.5,0,.045,h,.061,c)
    for(const u of [.052,W-.052])board(u,h*.5,-.009,.014,h-.087,.031,gasket,'metal')
    put(tile,local(W*.5,h*.5,-.009),[W-.083,h-.075,1],'#accccd','glass',[0,a/rad,0])
    if(bar)board(W*.5,h*.525,.002,W-.082,.031,.039,c)
    board(W-.024,h*.418,.039,.023,.132,.015,pipe,'metal')
    board(W-.051,h*.441,.054,.079,.016,.02,bronze,'metal')
    for(const v of [.145,h-.145])tube(...local(.002,v,.033),.018,.103,zinc)
    for(let j=0;j<5;j++){
      const t=rand(.069,W-.067)
      board(t,.015,.0308,rand(.014,.079),rand(.003,.009),.002,pick([oak,iron,soot]),'plastic')
    }
  }
  function windowBay(id,x,y,w,row){
    const h=1.60,z=.315
    const paint=['#a5a38b','#6f8d80','#c3b292','#bfae91','#8f9e8c',
      '#b2ac94','#c6b79a','#9aa68c','#6f8173','#bbb09c'][id]
    const fabric=['#a4784d','#e1b891','#a4865d','#c5bc91','#b37247',
      '#b6b997','#ab6943','#d0a263','#adc0ab','#d8c097'][id]
    const dark=tint(paint,.51),back=['#4c4235','#2a3938','#25363c','#504135','#203339',
      '#213438','#544637','#2c3a3e','#303936','#4f4231'][id]
    header(x,y+h,w,row)
    face(x,y+h/2,.114,w+.013,h+.003,back)
    // Interior sheers, sun blinds and old roller shades.
    if(id===2||id===4||id===7){
      const length=[21,11,24][[2,4,7].indexOf(id)]
      for(let k=0;k<length;k++){
        box(x,y+1.51-.057*k,.194,w-.064,.054,.025,tint(fabric,rand(.82,1.13)),'wood',[-23,0,0])
      }
      for(const s of [-1,1])box(x+s*w*.31,y+1.54-.029*length,.219,.012,.057*length,.007,lime,'plastic')
      box(x,y+1.545-.057*length,.199,w-.048,.043,.043,oak,'wood')
    }else{
      for(const s of [-1,1])pleat(x,y,w,s,fabric,[1,3,8].includes(id),rand(.274,.47))
      if([0,3,6,9].includes(id)){
        // Warm interior lamp with a tapered paper shade, seen between curtains.
        const u=x+(id===6?.002:-.016)
        box(u,y+1.402,.143,.008,.392,.008,pipe,'plastic')
        put(new T.CylinderGeometry(.079,.156,.148,12),[u,y+1.158,.143],unit,'#ffb965','light',zero,.19)
        put(new T.SphereGeometry(.049,8,5),[u,y+1.092,.143],unit,'#ffeac8','light',zero,.34)
      }
    }
    // Weathered plaster reveals and two-piece sill.
    for(const s of [-1,1]){
      box(x+s*(w/2-.017),y+h/2,.298,.038,h,.302,oldStone)
      box(x+s*(w/2-.058),y+h/2,z,.054,h,.104,dark,'wood')
      box(x+s*(w/2-.037),y+h/2,.38,.059,h,.029,paint,'wood')
    }
    box(x,y-.038,.424,w+.232,.104,.463,oldStone)
    box(x,y-.094,.527,w+.163,.015,.109,soot)
    box(x,y+.011,.435,w+.252,.043,.471,cutStone,'clay',[3,0,0])
    box(x,y+.055,z,w-.064,.076,.131,paint,'wood')
    box(x,y+1.542,z,w-.041,.066,.108,paint,'wood')
    box(x,y+1.237,z,w-.063,.084,.128,paint,'wood')
    box(x,y+1.201,.387,w-.056,.025,.019,dark,'wood')
    const open={1:[0,19],4:[11,0],6:[26,0],8:[0,14]}[id]||[0,0]
    for(const s of [-1,1]){
      const X=x+s*(w/2-.084)
      sash(X,y+.093,w*.5-.088,1.102,-s,open[s===1?1:0],paint,id!==1&&id!==8)
    }
    const count=id===2||id===7?3:4
    face(x,y+1.392,.297,w-.157,.239,'#d4e5e9','glass')
    for(let i=1;i<count;i++)box(x+(i/count-.5)*(w-.147),y+1.392,.323,.031,.252,.065,paint,'wood')
    for(let i=0;i<count;i++)if((id===7||id===0||id===3)&&i%2===0){
      const X=x+((i+.5)/count-.5)*(w-.147)
      box(X,y+1.392,.344,.118,.118,.018,'#98723f','metal',[0,0,45])
      box(X,y+1.392,.358,.091,.091,.01,'#987344','plastic',[0,0,45])
    }
    if([0,3,7,9].includes(id))rail(x,y,w,id===7)
  }
  // Slender wrought iron pot guards with rolled collars and a paired central scroll.
  function rail(x,y,w,tall){
    const h=tall?.71:.467,half=w/2+.022,n=10
    for(const dy of [.05,h-.074,h]){
      rod([x-half,y+dy,.662],[x+half,y+dy,.662],dy===h?.032:.018,iron)
      for(const s of [-1,1])rod([x+s*half,y+dy,.38],[x+s*half,y+dy,.662],.021,iron)
    }
    for(let j=0;j<=n;j++){
      const u=x+(j/n*2-1)*half
      tube(u,y+h*.5,.662,j%n?.014:.026,h,iron)
      tube(u,y+h*.732,.662,.023,.037,bronze)
      if(j%2===1){
        const r=half/n*.92
        ring(u,y+h*.47,.665,2*r,.011,verdigris,12)
      }
    }
  }
  for(let j=0;j<2;j++)bays.forEach(([x,w],i)=>windowBay(i+5*j,x,bottom+j*span,w,j))


  // Outdoor condensers. Each fan has a deep steel shroud, stamped blades,
  // wire grille and service-side vents. The lines terminate at wall grommets.
  function cooler(x,y,reverse){
    const outer=reverse?'#b3c2bb':'#cfc4aa',grill=reverse?'#879794':'#aaad9d'
    const dark='#3b494a',dir=reverse?-1:1,u=x-.114*dir
    for(const s of [-1,1]){
      const X=x+s*.242
      box(X,y-.295,.744,.048,.047,.57,iron,'metal')
      box(X,y-.313,.494,.071,.448,.044,iron,'metal')
      rod([X,y-.494,.502],[X,y-.293,.97],.032,iron)
      for(const z of [0.761,0.954]){
        box(X,y-.262,z,.068,.031,.067,gasket,'plastic')
        tube(X,y-.272,z,.021,.074,zinc)
      }
    }
    box(x,y,0.847,.731,.502,.305,outer,'plastic')
    box(x,y+.249,0.845,.744,.019,.321,grill,'metal')
    box(x,y+.251,0.848,.748,.017,.324,outer,'plastic')
    box(x,y-.239,0.845,.738,.027,.32,grill,'metal')
    const disk=new T.CylinderGeometry(.5,.5,1,28)
    const circle=(z,r,c,m='metal')=>put(disk,[u,y,z],[r,.006,r],c,m,[90,0,0])
    circle(1.006,.449,dark)
    circle(1.010,.417,gasket,'plastic')
    for(let k=0;k<5;k++){
      const a=72*k*rad
      const p=[]
      for(const [r,t] of [[.036,-.53],[.151,-.55],[.201,-.35],[.201,.02],[.187,.185],[.093,-.011],[.033,.037]]){
        p.push(u+r*cos(a+t),y+r*sin(a+t),1.015)
      }
      mesh(p,[0,1,2,0,2,3,0,3,4,0,4,5,0,5,6],dark,'metal')
    }
    circle(1.019,.098,grill)
    circle(1.024,.071,outer,'plastic')
    for(let k=0;k<9;k++)ring(u,y,1.031,.097+.04*k,k===8?.013:.005,grill,26)
    for(let j=0;j<6;j++){
      const a=PI*(j+.19)/6,dx=.211*cos(a),dy=.211*sin(a)
      rod([u-dx,y-dy,1.033],[u+dx,y+dy,1.033],.0057,grill)
    }
    const panel=x+.232*dir
    box(panel,y,1.002,.191,.423,.007,grill,'metal')
    box(panel,y,1.007,.185,.416,.008,outer,'plastic')
    box(panel,y+.116,1.013,.138,.047,.007,verdigris,'plastic')
    for(let j=0;j<4;j++)box(panel+.038-.025*j,y+.116,1.017,.012,.024,.003,lime,'plastic',[0,0,20])
    for(let j=0;j<14;j++)box(panel,y-.169+.015*j,1.013,.13,.006,.004,dark,'metal')
    for(let j=0;j<12;j++)box(x-.367*dir,y+.003,0.738+j*.019,.009,.361,.007,dark,'metal')
    for(const sx of [-1,1])for(const sy of [-1,1])tube(x+sx*.343,y+sy*.221,1.005,.015,.007,iron,'metal',[90,0,0])
    const X=x+.372*dir
    curve([[X,y-.171,0.791],[X+.068*dir,y-.151,0.780],[X+.075*dir,y+.177,0.755],
      [X+.06*dir,y+.324,0.738],[X-.038*dir,y+.349,.496],[X-.043*dir,y+.357,.434]],.033,outer,'plastic')
    tube(X-.038*dir,y+.351,.473,.11,.027,soot,'metal',[90,0,0])
    curve([[X-.071*dir,y-.238,.734],[X-.082*dir,y-.37,.702],[X-.107*dir,y-.5,.522],
      [X-.231*dir,y-.526,.489],[x,y-.527,.453]],.018,pipe)
  }
  cooler(-3.487,5.527,false)
  cooler(3.483,8.366,true)
  // Drains, distribution boxes and cable drops.
  for(const sign of [-1,1]){
    const x=sign*5.704
    tube(x,7.409,.592,.091,5.568,verdigris)
    for(const y of [4.934,6.336,7.604,8.996,10.046]){
      tube(x,y,.592,.12,.093,iron)
      tube(x,y+.035,.592,.132,.014,zinc)
      box(x,y,.523,.21,.045,.095,pipe,'metal')
      for(const s of [-1,1])tube(x+s*.088,y,.575,.025,.02,zinc,'metal',[90,0,0])
    }
    put(new T.CylinderGeometry(.149,.057,.202,8),[x,10.156,.586],unit,verdigris,'metal')
    tube(x,10.242,.586,.307,.041,zinc)
    rod([x+.123,10.014,.498],[x+.123,4.618,.498],.02,pipe)
    for(let j=0;j<11;j++){
      box(x+.123,4.859+j*.494,.509,.053,.012,.025,zinc,'metal')
    }
    // Old stairwell windows set in the returns.
    for(const z of [-1.28,-5.042]){
      for(const y of [6.14,9.008]){
        box(sign*6.012,y,z,.041,1.258,1.115,soot)
        box(sign*6.036,y,z,.026,1.143,1.003,gasket,'plastic')
        for(let i=0;i<4;i++)for(let j=0;j<3;j++){
          box(sign*6.057,y+(j-1)*.366,z+(i-1.5)*.235,.027,.337,.209,
            pick(['#455858','#5c7270','#657471','#5d6964']),'metal')
        }
        box(sign*6.074,y-.625,z,.184,.08,1.296,cutStone)
        box(sign*6.047,y+.671,z,.143,.122,1.307,oldStone)
        for(const s of [-1,1])box(sign*6.063,y,z+.52*s,.086,1.161,.058,iron,'metal')
        for(let j=-1;j<=1;j++)box(sign*6.074,y,z+j*.235,.032,1.14,.023,iron,'metal')
        for(const s of [-1,1])box(sign*6.074,y+s*.183,z,.032,.03,1,iron,'metal')
      }
    }
    rod([6.072*sign,4.41,-3.17],[6.072*sign,10.419,-3.17],.084,iron)
    for(let j=0;j<5;j++)tube(6.072*sign,5.203+1.151*j,-3.17,.112,.077,zinc)
    rod([6.034*sign,4.41,-3.385],[6.034*sign,10.44,-3.385],.026,pipe)
    // The blade sign is supported by the existing 6.307 m pole.
    if(sign>0){
      for(const y of [4.832,6.749]){
        box(5.91,y,.486,.148,.121,.079,iron,'metal')
        rod([5.91,y,.51],[6.303,y,.831],.044,iron)
        box(6.308,y,.833,.141,.064,.163,zinc,'metal')
      }
      continue
    }
    const panel=x+.289
    box(panel,7.289,.577,.233,.28,.191,iron,'metal')
    box(panel,7.291,.684,.216,.253,.025,zinc,'metal')
    box(panel,7.299,.702,.16,.146,.017,verdigris,'metal')
    for(let j=0;j<3;j++)box(panel,7.255+.026*j,.714,.131,.012,.014,iron,'metal')
    rod([panel,7.132,.571],[panel,6.44,.57],.019,pipe)
  }
  // The two service bundles follow the stone string course.
  for(const dy of [0,.057]){
    const y=7.253+dy
    curve([[-5.42,y,.526],[-5.27,y+.036,.551],[-4.67,y-.071,.565],
      [-3.54,y+.051,.514],[-2.09,y-.019,.566],[-1.056,y+.052,.517],
      [.134,y+.005,.511],[1.115,y+.039,.531],[2.416,y-.039,.564],
      [3.543,y+.05,.51],[4.326,y-.016,.546],[5.579,y+.043,.521]],.016,pipe,'metal',33)
  }
  for(const x of [-3.54,-1.056,1.115,3.543,5.579])box(x,7.321,.509,.043,.136,.073,zinc,'metal')


  // An old cast cruciform tie plate. The threaded centre and paired leaves
  // are separate from the darker iron backing.
  function wallTie(x,y){
    for(let k=0;k<4;k++){
      const a=(45+90*k)*rad
      const p=[]
      for(const [u,v] of [[0,-.028],[.094,-.023],[.147,-.052],[.145,.05],[.095,.024],[0,.028]]){
        p.push(x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a),.492)
      }
      mesh(p,[0,1,4,0,4,5,1,2,4,2,3,4],pipe,'metal')
      rod([x,y,.495],[x+.134*cos(a),y+.134*sin(a),.495],.014,iron)
    }
    tube(x,y,.495,.102,.039,pipe,'metal',[90,0,0])
    tube(x,y,.522,.059,.031,zinc,'metal',[90,0,0])
    tube(x,y,.541,.034,.022,iron,'metal',[90,0,0])
  }
  for(const s of [-1,1])for(const y of [5.878,8.757])wallTie(1.12*s,y)
  // Windowsill herb pots, red geraniums and fleshy, trailing leaves.
  const petal=new T.IcosahedronGeometry(.5,0),leafColors=['#364d2a','#607937','#899344','#567243','#476032']
  function herb(x,y,z,h,pot,flower){
    put(new T.CylinderGeometry(h*.55,h*.409,h,12),[x,y+h/2,z],unit,pot)
    tube(x,y+.898*h,z,h*1.223,.169*h,tint(pot,1.27),'clay')
    tube(x,y+h,z,h*.949,.013,'#402e23','plastic')
    for(let k=0;k<19;k++){
      const a=k*2.399,spread=h*rand(.58,1.41),height=h*rand(.403,2.04)
      const p=[],idx=[]
      for(let j=0;j<=4;j++){
        const t=j/4,u=spread*t,d=.029*sin(PI*t)+.004
        const v=y+h+height*(1.74*t-t*t*.832)-.083*t**4
        const X=x+u*cos(a),Z=z+u*sin(a)
        for(const side of [-1,0,1])p.push(X-side*d*sin(a),v+(side?0:.009),Z+side*d*cos(a))
        const i=j*3
        if(j)for(const q of [i,i+1])idx.push(q-3,q-2,q,q,q-2,q+1)
      }
      sheet(p,idx,pick(leafColors))
      if(flower&&k<6){
        const u=x+cos(a)*h*.87,v=y+h*rand(2.053,3.68),w=z+sin(a)*h*.762
        rod([x,y+h,z],[u,v,w],.006,'#557437','plastic')
        put(petal,[u,v,w],[.055,.055,.055],'#fac653','plastic')
        for(let j=0;j<5;j++){
          const b=PI*.4*j+k*.875
          const c=cos(b),s=sin(b)
          const fold=rng()*.021
          const p=[]
          for(const [r,t,z] of [[0,0,.001],[.044,-.031,.014],[.067,-.021,.008],[.064,.018,.007],[.038,.031,.012],[.044,0,.02]]){
            p.push(u+c*r-s*t,v+s*r+c*t,w+z+fold*c)
          }
          sheet(p,[0,1,5,1,2,5,2,3,5,3,4,5,4,0,5],tint(flower,rand(.79,1.63)))
        }
      }
    }
  }
  herb(-4.959,5.29,.517,.192,'#a46447','#de4c35')
  herb(-4.683,5.29,.511,.142,'#c0a783','#bb3227')
  herb(-4.292,5.29,.506,.184,'#7e9a89')
  herb(2.598,5.29,.52,.19,'#a96442','#f3ac49')
  herb(2.229,5.29,.533,.155,'#dfba86')
  herb(1.98,5.29,.533,.125,'#a26744','#ec7a3b')
  herb(-4.912,8.17,.524,.169,'#9e6044')
  herb(-.257,8.17,.522,.182,'#a96b43','#c15747')
  herb(.043,8.17,.541,.132,'#a57453')
  // Folded cotton towels drying on the upstairs guard. A continuous mesh
  // follows both faces and the curved fold, with contrasting woven stripes.
  function towel(x,w,h,body,stripe){
    const y=8.14+.467,z=.662
    const path=[[.136,-.078],[.033,-.024],[.004,-.024],[-.023,-.016],[-.026,.003],[-.017,.027],
      [.018,.038],[h*.57,.048],[h-.092,.047],[h-.076,.049],[h-.066,.05],[h-.032,.051],[h-.012,.05],[h,.054]]
    for(let j=0;j<path.length-1;j++){
      const p=[],idx=[]
      for(let k=0;k<=20;k++){
        const u=k/20,dx=(u-.5)*w
        for(const [d,th] of [path[j],path[j+1]]){
          const r=Math.max(0,d/h)
          p.push(x+dx+r*.019*sin(6*u),y-d-.012*r*cos(7*u),z+th+.018*sin(u*18+d)*r+.006*cos(32*u)*r)
        }
        if(k>0){
          const a=k*2
          idx.push(a-2,a-1,a,a,a-1,a+1)
        }
      }
      sheet(p,idx,j===8||j===10?stripe:j===12?tint(body,.74):body)
    }
    for(const s of [-1,1]){
      box(x+s*w*.34,y+.03,z+.01,.027,.078,.061,oak,'wood',[14,0,5*s])
      box(x+s*w*.34,y+.025,z+.04,.029,.012,.013,bronze,'metal')
    }
  }
  towel(4.33,.52,.571,'#d6c5a0','#457b77')
  towel(4.902,.361,.416,'#417877','#c5ac81')

  // Cream sandstone shows rust staining immediately below the cramps.
  // Use narrow triangular runs, stopping at the lower edge of each course.
  function stains(x,y,z,len,color,count){
    for(let j=0;j<count;j++){
      const u=x+rand(-.048,.048),w=rand(.002,.011),d=rand(.14,1)*len
      mesh([u-w,y,z,u+w*.18,y-d,z,u+w,y,z],[0,1,2],tint(color,rand(.77,1.16)))
    }
  }
  for(let row=0;row<2;row++)for(const [x,w] of bays){
    const y=bottom+row*span
    for(const side of [-1,1]){
      const u=x+side*(w*.5-.091)
      box(u,y-.147,.499,.124,.129,.168,oldStone)
      box(u,y-.207,.491,.121,.064,.131,soot,'clay',[27,0,0])
      box(u,y-.123,.541,.148,.039,.124,cutStone)
      stains(u,y-.002,.6566,.082,'#867057',6)
      stains(u,y+1.622,.526,.029,'#816851',3)
      stains(x+side*.257,y-.006,.6566,.072,'#93856e',3)
    }
    for(let j=0;j<13;j++){
      const u=x+rand(-w*.49,w*.49),d=rand(.019,.072)
      mesh([u,y-.09,.6563,u+d,y-.09,.6563,u+d*.4,y-rand(.071,.086),.6563],[0,1,2],tint(soot,rand(.64,1.2)))
    }
  }
  // Glazed ceramic air vents sit just below the upper cornice.
  for(const x of [-3.488,-1.12,1.12,3.488]){
    box(x,9.819,.478,.317,.221,.048,oldStone)
    box(x,9.819,.504,.295,.199,.021,soot)
    box(x,9.819,.524,.274,.177,.029,'#93644b')
    for(let j=-2;j<=2;j++)for(const k of [-1,0,1]){
      box(x+.048*j,9.819+.049*k,.541,.028,.028,.005,'#462f26','plastic',[0,0,45])
    }
  }
}

