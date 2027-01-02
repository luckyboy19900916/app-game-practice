// Dongbin after the shower. Geometry is expressed in metres, Y up.
// The shutter-side niche is 1.44 m wide between the brolly bin and planter.
export default function flowerXIV(T,add) {
  let state=410929
  const rand=()=> (state=Math.imul(state,16807)>>>0)/4294967296
  const {PI,sin,cos,sqrt}=Math,tau=2*PI,rad=180/PI
  const v=(...a)=>new T.Vector3(...a),up=v(0,1,0),one=[1,1,1],front=v(0,0,1)
  const mv=(p,d,k)=>p.clone().addScaledVector(d,k),pick=a=>a[Math.floor(rand()*a.length)]
  const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(.5,.5,1,9)
  const bead=new T.SphereGeometry(.5,7,5),seed=new T.IcosahedronGeometry(.5,0)
  const rotation=(a,b)=>new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(a,b)).toArray().slice(0,3).map(k=>k*rad)
  function put(g,p,s,color,mat='plastic',r=[0,0,0],glow=.4){
    add(g,{p:p.toArray(),s,r,color,glow},mat,'flowerXIV')
  }
  const board=(p,s,c,mat='wood',r)=>put(cube,p,s,c,mat,r)
  function rod(a,b,d,c,m='metal',g=tube){
    const t=b.clone().sub(a)
    put(g,a.clone().lerp(b,.5),[d,t.length(),d],c,m,rotation(up,t.normalize()))
  }
  function arc(points,d,c,m='metal',n=12){
    const g=new T.TubeGeometry(new T.CatmullRomCurve3(points),n,d/2,6,false)
    put(g,v(),one,c,m)
  }
  const brim=(p,r,d,c,n=28,rot=[90,0,0])=>put(new T.TorusGeometry(r,d,6,n),p,one,c,'metal',rot)
  function panel(pts,ix,c,m='plastic',double=true){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
    g.setIndex(ix);g.computeVertexNormals()
    put(g,v(),one,c,m)
    if(double){
      const rev=g.clone(),n=rev.attributes.normal.array
      for(let k=0;k<n.length;k++)n[k]*=-1
      rev.setIndex(ix.slice().reverse())
      put(rev,v(),one,new T.Color(c).multiplyScalar(.75),m)
    }
  }
  const zinc='#adb9b6',dark='#28373a',copper='#b87442',gold='#e6b060'
  // Reclaimed teak two-tier display. Drainage gaps and diagonal side braces.
  const X=2.56
  for(const s of [-1,1]){
    const x=X+s*.54
    for(let [z,h] of [[.24,.554],[.54,.554],[.866,.204]]){
      board(v(x,h/2,z),[.056,h,.057],'#653e2b')
      board(v(x,.034,z),[.06,.061,.062],dark,'metal')
      for(let y of [.115,h-.07])rod(v(x+.027*s,y,z),v(x+.032*s,y,z),.015,zinc)
    }
    board(v(x,.281,.607),[.033,.754,.046],'#976039','wood',[-58,0,0])
    for(const h of [.172,.527])board(v(x,h-.032,h<.2?.731:.393),[.058,.071,.343],'#af7146')
  }
  for(const [h,z] of [[.2,.736],[.555,.385]]){
    for(let j=-1;j<=1;j++)board(v(X,h-.017,z+j*.118),[1.19,.034,.112],['#b67743','#925337','#b47149'][j+1])
    board(v(X,h-.063,z+.156),[1.17,.087,.028],'#71412c')
    board(v(X,h+.009,z+.167),[1.189,.021,.018],'#b3784d')
    for(let s of [-1,1]){
      board(v(X+s*.519,h-.061,z+.172),[.046,.084,.007],copper,'metal')
      for(let k of [-1,1])rod(v(X+s*.519,h-.061+k*.025,z+.173),v(X+s*.519,h-.061+k*.025,z+.179),.012,gold)
    }
  }
  for(let i=0;i<3;i++)board(v(X,.264+i*.094,.263),[1.079,.08,.027],'#6c422d')
  // Galvanized, rolled steel milk pails with enamel stripes and a wet interior.
  function pail(x,y,z,r,h,c){
    const center=v(x,y,z)
    const g=new T.LatheGeometry([[.69,0],[.77,.01],[.779,.059],[.775,.084],[.99,.954],[.998,.994],[.95,1],[.938,.966],[.747,.09],[.01,.087]].map(([a,b])=>new T.Vector2(a*r,b*h)),32)
    put(g,center,one,c,'metal')
    for(let i of [.034,.783,.832,.98])brim(v(x,y+h*i,z),r*(i*.224+.777),i>.9?.006:.003,zinc)
    put(new T.CylinderGeometry(.884*r,.884*r,.003,28),v(x,y+.697*h,z),one,'#426768','metal')
    brim(v(x,y+.703*h,z),r*.875,.0016,'#94cdcc')
    for(let s of [-1,1])rod(v(x+s*r*.884,y+.684*h,z),v(x+s*r*1.026,y+.684*h,z),.022,zinc)
    const a=Array.from({length:11},(_,i)=>v(x+1.011*r*cos(i*PI/10),y+h*.68-.37*r*sin(i*PI/10),z+r*1.043*sin(i*PI/10)))
    arc(a,.005,zinc)
    rod(a[4],a[6],.015,'#60341d','wood')
    // Enamel crescent emblem, cut out with a second arc.
    const logo=v(x,y+.317*h,z+.852*r)
    rod(logo,mv(logo,front,.006),.068,'#123e40','plastic')
    brim(mv(logo,front,.006),.034,.0019,gold,20,[0,0,0])
    rod(mv(logo,front,.006),mv(logo,front,.008),.047,'#ffe1a1','plastic')
    let mask=logo.clone().add(v(.008,.007,.008))
    rod(mask,mv(mask,front,.001),.038,'#123e40','plastic')
    put(seed,mask.clone().add(v(.003,.001,.002)),[.005,.009,.005],'#ffdfa1','light')
    return v(x,y+h,z)
  }
  // A ruled blade with a raised midrib. The same construction, cupped,
  // produces a split petal. Explicit backs avoid relying on two-sided shaders.
  function blade(o,d,side,n,l,w,c,bend,kind=0){
    let pts=[],ix=[]
    const widths=kind===0?[.046,.81,1,.61,.023]:kind===1?[.13,.68,1,.72,.027]:[.14,.49,.85,1,.71]
    for(let j=0;j<5;j++){
      const t=j*.25
      for(let k=-1;k<=1;k++){
        let u=l*(t-(kind===2&&j===4&&!k?.059:0))
        let h=(bend*t*t+.076*sin(t*PI)+(kind===0?-.08:.05)*k*k*sin(PI*t))*l
        let p=mv(mv(mv(o,d,u),side,w*widths[j]*k),n,h)
        pts.push(p.x,p.y,p.z)
        let a=3*j+k+1
        if(j&&k<1)ix.push(a-3,a,a+1,a-3,a+1,a-2)
      }
    }
    panel(pts,ix,c,kind?'plastic':'fruit')
  }
  function drop(p,s){
    put(seed,p,[s,s*.86,s],'#a7cde5','light',[0,0,0],.13)
    put(seed,p.clone().add(v(s*.16,s*.23,s*.29)),[s*.45,s*.35,s*.45],'#e5fcff','light',[0,0,0],.32)
  }
  function spray(base,height,dx,dz,r,kind,i){
    const p=v(base.x+dx,base.y+height,base.z+dz)
    const start=v(base.x+.333*dx,base.y-.086,base.z+.27*dz)
    const joint=start.clone().lerp(p,.53).add(v(.014*cos(i*4),.045,-.018))
    const cc=pick(['#507431','#3f732c','#3d6835','#577837'])
    arc([start,joint,p],kind===0?.009:.005,cc,'plastic',7)
    for(let j=0;j<(kind===0?5:3);j++){
      const t=.3+.122*j
      const centre=t<.53?start.clone().lerp(joint,t/.53):joint.clone().lerp(p,(t-.53)/.47)
      const a=i*2.4+j*2.82
      const d=v(cos(a),.38+rand()*.58,sin(a)).normalize(),s=v(-sin(a),0,cos(a)),n=v().crossVectors(s,d)
      const len=(kind===0?.188:.119)*(.77+rand()*.31)
      blade(centre,d,s,n,len,len*(kind===0?.293:.21),pick(['#326d44','#529737','#799e38','#44794b','#83ad53']),-.43)
      if(j===1)drop(mv(mv(centre,d,len*.63),n,-.078*len),.007)
    }
    const axis=v(dx*3+rand()*.57-.28,.42+rand()*.77,.84+dz*3).normalize()
    const U=v().crossVectors(up,axis).normalize(),V=v().crossVectors(axis,U)
    const polar=(a)=>mv(U.clone().multiplyScalar(cos(a)),V,sin(a))
    const daisy=kind===2,warm=kind===0
    const pal=warm?['#ffb615','#ffd437','#ffcc29','#ffde5b']:daisy?['#ffeedf','#fff1d2','#fffbd7']:i%2?['#ea486c','#fb648e','#ff8b9c']:['#ff8e8a','#ffb4ae','#ffc1bc']
    const m=warm?15:daisy?10:8
    for(let row=0;row<(warm?2:1);row++)for(let j=0;j<m;j++){
      const a=tau*(j+row*.52)/m+i
      const d=polar(a),side=polar(a+PI/2)
      let o=mv(mv(p,d,r*(warm?.266:.158)),axis,row*.005)
      let len=r*(warm?.79:.844)*(.84+.17*rand())
      let curl=warm?(row?.099:-.197)+rand()*.113:(rand()-.56)*.306
      blade(o,d,side,axis,len,r*(warm?.167:daisy?.197:.286),pick(pal),curl,warm||daisy?1:2)
      if(j===2&&r>.05)drop(mv(mv(o,d,len*.5),axis,len*(curl*.25+.083)),.008)
    }
    const core=r*(warm?.435:.272)
    put(bead,p,[core*2,core*2,core*.99],warm?'#663423':'#f5990c','fruit',rotation(front,axis))
    for(let k=0;k<(warm?60:8);k++){
      const t=sqrt((k+.3)/(warm?60:8)),a=k*2.4
      const center=mv(mv(p,polar(a),t*core*.98),axis,core*.458*sqrt(1-t*t)+.002)
      const w=core*(warm?.204:.42)
      put(seed,center,[w,w,w],warm?t<.68?pick(['#854022','#612d17','#9e5b21']):pick(['#d68921','#eea434']):'#ffcd3c','fruit')
    }
  }

  const sunflower=pail(2.565,.555,.388,.144,.276,'#527c74')
  for(let [i,[h,x,z,r]] of [[.57,.028,-.072,.124],[.466,-.156,.043,.117],[.432,.167,.029,.106],[.302,.013,.135,.109],[.347,-.088,-.115,.082]].entries())spray(sunflower,h,x,z,r,0,i)
  for(let s of [-1,1]){
    const back=pail(X+s*.386,.555,.379,.132,.232,s<0?'#83928e':'#9a7772')
    const low=pail(X+s*.369,.2,.727,.119,.203,s<0?'#638279':'#8e999d')
    for(let i=0;i<11;i++){
      const t=i*2.4+s*1.2,l=.185*sqrt(i/11)
      spray(back,.473-l*.79+rand()*.068,l*cos(t),l*sin(t),.06+rand()*.031,1,i)
      spray(low,.338-l*.45+rand()*.042,l*cos(t),l*sin(t),.038+rand()*.025,2,i)
    }
  }
  // Watering can, loop handle and perforated brass rose.
  const jug=v(X+.01,.2,.731)
  put(new T.CylinderGeometry(.113,.128,.219,32),mv(jug,up,.111),one,'#336367','metal')
  for(let i of [0,.205,.22])brim(mv(jug,up,.005+i),i?.113:.128,.005,gold)
  put(tube,mv(jug,up,.224),[.212,.005,.212],dark,'metal')
  arc([[.074,.056],[.158,.045],[.206,.133],[.202,.208],[.091,.184]].map(([x,y])=>jug.clone().add(v(x,y,0))),.02,copper)
  arc([[-.105,.168],[-.092,.277],[0,.304],[.11,.268],[.109,.18]].map(([x,y])=>jug.clone().add(v(x,y,0))),.013,gold)
  const spout=jug.clone().add(v(-.178,.253,.04))
  rod(jug.clone().add(v(-.087,.036,.01)),spout,.073,'#346f72','metal',new T.CylinderGeometry(.225,.5,1,14))
  const norm=v(-.5,.79,.35).normalize(),u=v().crossVectors(up,norm).normalize(),w=v().crossVectors(norm,u)
  rod(spout,mv(spout,norm,.064),.085,copper,'metal',new T.CylinderGeometry(.5,.173,1,22))
  for(let i=0;i<12;i++){
    let p=mv(mv(mv(spout,norm,.064),u,.028*sin(i*2.4)),w,.028*cos(i*2.4))
    rod(p,mv(p,norm,.002),.006,dark)
  }
  // A pressed brass star set into the can. The pinpricks pick up the shop lights.
  const mark=jug.clone().add(v(0,.105,.121))
  rod(mark,mv(mark,front,.009),.095,'#163c39','plastic')
  brim(mv(mark,front,.009),.047,.0024,gold,22,[0,0,0])
  for(let j=0;j<8;j++){
    const a=j*PI/4,ray=v(cos(a),sin(a),0)
    const p=mv(mv(mark,ray,.023),front,.011)
    put(bead,p,[.022,.011,.005],gold,'metal',[0,0,a*rad])
  }
  put(bead,mv(mark,front,.012),[.021,.021,.005],gold,'metal')
  // Weatherproof string of pear bulbs hanging from the upper rack.
  for(let s of [-1,1]){
    const x=X+s*.413
    rod(v(x,.55,.225),v(x,1.691,.225),.021,dark)
    put(bead,v(x,1.691,.225),[.044,.044,.044],gold,'metal')
  }
  const point=t=>v(X+t*.413,1.669-.052*(1-t*t),.225+.045*(1-t*t))
  arc(Array.from({length:11},(_,i)=>point(i/5-1)),.007,dark)
  for(let i=-2.5;i<=2.5;i++){
    const p=point(i*.339)
    rod(p,mv(p,up,-.031),.017,copper)
    put(bead,mv(p,up,-.047),[.032,.043,.032],'#ffe3a1','light',[0,0,0],1.52)
  }
}

