// The Letter Landing. All distances are metres, +Y up and +Z towards the road.
export default function jettyXVII(T,add){
  const {PI,sin,cos}=Math,tau=PI*2,D=180/PI
  const v=(...a)=>new T.Vector3(...a),up=v(0,1,0),one=[1,1,1],zero=[0,0,0]
  const tube=new T.CylinderGeometry(.5,.5,1,14),box=new T.BoxGeometry()
  const sphere=new T.SphereGeometry(.5,20,14),seed=new T.SphereGeometry(.5,10,7)
  function put(g,p,s,color,mat='paper',r=zero,glow=.38){
    add(g,{p,s,r,color,glow},mat,'jettyXVII')
  }
  const egg=(p,s,c,m,r,k)=>put(s[0]>.025?sphere:seed,p,s,c,m,r,k)
  const plank=(p,s,c,m,r)=>put(box,p,s,c,m,r)
  function rod(a,b,d,c,m='paper'){
    const p=v(...a),q=v(...b),len=p.distanceTo(q)
    const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(up,q.clone().sub(p).normalize()))
    put(tube,p.lerp(q,.5).toArray(),[d,len,d],c,m,[rot.x*D,rot.y*D,rot.z*D])
  }
  function arc(a,d,c,m='paper',n=12){
    const path=new T.CatmullRomCurve3(a.map(p=>v(...p)))
    put(new T.TubeGeometry(path,n,d*.5,6),zero,one,c,m)
  }
  const ring=(p,r,d,c,m='paper',rot=[90,0,0],n=18)=>put(new T.TorusGeometry(r,d*.5,6,n),p,one,c,m,rot)
  const oak='#965335',bark='#5b2b24',wheat='#efb365',brass='#e29a42',silk='#ffe7b0',
        chalk='#fff6dc',jute='#d69552',rust='#983916',ink='#37232a',red='#c72e1c',lagoon='#00747a'
  // Floating logs under a slightly irregular nailed oak deck. Break up the
  // grain by sampling a different strip of the oak atlas on each plank.
  for(const z of [3.163,3.304,3.437]){
    rod([6.636,.010,z],[7.071,.010,z],.049,oak)
    for(const x of [6.635,7.071]){
      put(tube,[x,.010,z],[.041,.002,.041],wheat,'paper',[0,0,90])
      ring([x<6.7?x-.001:x+.001,.010,z],.013,.002,bark,'paper',[0,90,0])
    }
  }
  for(let i=0;i<11;i++){
    const x=6.644+.0418*i,top=.05+.0009*sin(i*7.51),length=.345+.005*sin(i*11.79)
    const plankGeo=box.clone(),uv=plankGeo.attributes.uv
    for(let j=0;j<uv.count;j++)uv.setXY(j,i*.071+uv.getX(j)*.071,uv.getY(j)*.72+.07*sin(i))
    put(plankGeo,[x,top-.011,3.3],[.0402,.022,length],['#ffedd2','#f4c79c','#ffd4a1','#ffdec0'][i%4],'oak')
    // Light-catching edge of the planed timbers and recessed square pegs.
    plank([x-.0194,top-.0001,3.3],[.0011,.0011,length-.002],i%2?wheat:jute)
    for(const s of [-1,1]){
      const z=3.3+s*.134
      for(const j of [-1,1])put(tube,[x+j*.0106,top,z],[.0036,.0017,.0036],ink,'metal')
      plank([x,top-.009,3.3+s*length/2],[.034,.0013,.001],i%2?jute:oak)
    }
  }
  for(const z of [3.137,3.458]){
    plank([6.853,.022,z],[.44,.012,.015],bark)
    plank([6.853,.024,z+.007],[.44,.002,.002],brass)
  }
  function post(x,z,h){
    put(tube,[x,(h-.018)/2,z],[.029,h+.018,.029],oak)
    put(tube,[x,h,z],[.031,.004,.031],wheat)
    ring([x,h+.002,z],.009,.0011,oak)
    for(let j=0;j<3;j++)ring([x,h-.01-j*.004,z],.0149,.0046,j===1?jute:wheat)
  }
  const posts=[[6.649,3.156,.108],[6.649,3.449,.087],[7.038,3.156,.101],[7.038,3.449,.089]]
  for(const p of posts)post(...p)
  // Mooring line draped on the far edge and a loose spiral on the jetty.
  const rope=[[6.643,.093,3.153],[6.705,.08,3.154],[6.798,.064,3.155],[6.935,.069,3.153],[7.039,.089,3.153]]
  arc(rope,.0064,wheat,'paper',34)
  arc(rope.map(([x,y,z])=>[x,y-.0015,z+.0016]),.0026,jute,'paper',34)
  const coil=Array.from({length:77},(_,i)=>{
    const a=i*tau/19,r=.009+.000346*i
    return [6.733+r*cos(a),.0541+.00054*sin(2*a),3.366+r*sin(a)]
  })
  arc(coil,.0045,jute,'paper',124)
  // Two individual outer strands wrap around the coils rather than
  // printed stripes. Keep the outer fibres in contact with the deck.
  for(let j=0;j<2;j++){
    const strand=Array.from({length:236},(_,i)=>{
      const a=i*tau*4/235,r=.009+.000346*i*76/235,
        t=j*PI+tau*(.052*i+.00053*i*i),k=r+.0018*cos(t)
      return [6.733+k*cos(a),.0541+.00054*sin(2*a)+.0018*sin(t),3.366+k*sin(a)]
    })
    arc(strand,.00136,j?wheat:'#f1c281','paper',250)
  }
  arc([coil[76],[6.767,.056,3.389],[6.714,.06,3.415],[6.652,.077,3.436],[6.633,.075,3.45],[6.657,.081,3.463],[6.692,.054,3.447]],.0048,jute,'paper',30)
  for(const s of [-1,1]){
    const z=3.292+s*.017
    put(tube,[6.658,.056,z],[.013,.012,.013],ink)
    ring([6.658,.055,z],.007,.002,brass)
  }
  rod([6.658,.064,3.258],[6.658,.064,3.326],.008,brass)
  // Three warm ribbed lanterns. Their ribs share the light's elliptical profile.
  function lamp(x,y,z,r){
    const h=1.153*r
    egg([x,y,z],[2*r,2*h,2*r],'#ff9831','light',zero,.52)
    for(let j=0;j<9;j++){
      const a=tau*j/9
      arc(Array.from({length:9},(_,k)=>{
        const b=(k/8*.77+.115)*PI
        return [x+(r+.0003)*sin(b)*cos(a),y+h*cos(b),z+(r+.0003)*sin(b)*sin(a)]
      }),.00132,'#cc5a21','paper',10)
    }
    for(const s of [-1,1]){
      put(tube,[x,y+h*.957*s,z],[r*1.14,.005,r*1.14],bark)
      ring([x,y+h*.875*s,z],r*.548,.0018,brass)
      ring([x,y+h*.736*s,z],r*.681,.0012,rust)
    }
  }
  lamp(6.649,.14,3.156,.027)
  put(tube,[6.649,.174,3.156],[.036,.005,.036],red)
  egg([6.649,.179,3.156],[.011,.008,.011],brass)
  // Shelter is a twelve-rib oil-paper umbrella with a scalloped hem,
  // centre collar and visible bamboo stretchers. The roof tilts to the lens.
  const X=6.935,Z=3.274,R=.159,H=.362
  const spoke=(a,r,h)=>[X+r*sin(a),h,Z+r*cos(a)]
  put(tube,[X,.208,Z],[.012,.316,.012],wheat)
  for(const [y,d,h,c] of [[.065,.041,.029,lagoon],[.084,.027,.009,brass],[.269,.022,.03,oak],[.28,.025,.006,brass],[.35,.026,.022,rust]]){
    put(tube,[X,y,Z],[d,h,d],c)
  }
  function roof(j,u,f){
    const a=tau*(j+u)/12+.061,r=R*f*(1-.024*sin(PI*u))
    return spoke(a,r,H-.027*f-.044*f*f-.011*f*cos(a)-.006*f*f*sin(PI*u))
  }
  for(let j=0;j<12;j++){
    const xy=[],uv=[],ix=[]
    for(let k=0;k<=7;k++)for(let i=0;i<=6;i++){
      const f=.036+.964*k/7,u=i/6,n=xy.length/3
      xy.push(...roof(j,u,f));uv.push(u,f)
      if(i&&k)ix.push(n-8,n-1,n,n-8,n,n-7)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xy,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(ix);g.computeVertexNormals()
    put(g,zero,one,['#007d82','#159b93','#00606e'][j%3])
    const rib=Array.from({length:7},(_,i)=>roof(j,0,.028+i*.162))
    arc(rib,.0028,wheat)
    const far=roof(j,0,.68)
    rod([X,.274,Z],far,.0025,oak)
    egg(far,[.005,.006,.005],brass)
    for(const [f,d,c] of [[1,.0039,silk],[.911,.0019,brass]]){
      arc(Array.from({length:7},(_,i)=>roof(j,i/6,f)),d,c,'paper',8)
    }
    // Gold foil blossoms, conforming to the four curved paper panels.
    if(j%2===0){
      const inkSpot=(u,f)=>{
        const p=roof(j,u,f);p[1]+=.00089;return p
      }
      for(let petal=0;petal<5;petal++){
        const a=tau*petal/5
        const at=(x,y)=>inkSpot(.5+.191*(x*cos(a)-y*sin(a)),.767+.082*(x*sin(a)+y*cos(a)))
        const g=new T.BufferGeometry()
        const pts=[at(.09,0),at(.42,-.25),at(.855,-.173),at(1,0),at(.855,.173),at(.42,.25)]
        g.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3))
        g.setAttribute('uv',new T.Float32BufferAttribute([0,.5,.42,0,.85,.16,1,.5,.85,.84,.42,1],2))
        g.setIndex([0,1,5,1,2,4,1,4,5,2,3,4]);g.computeVertexNormals()
        put(g,zero,one,petal%2?silk:wheat)
      }
      egg(inkSpot(.5,.767),[.005,.003,.005],brass)
    }
    const tip=rib[6]
    egg(tip,[.007,.007,.007],brass)
    if(j%3===1){
      const p=tip.slice();p[1]-=.012
      rod(tip,p,.0017,red)
      egg(p,[.008,.01,.008],red)
      p[1]-=.009
      put(tube,p,[.005,.015,.005],brass)
      for(const s of [-1,1])rod([p[0]+s*.0008,p[1]+.008,p[2]],[p[0]+s*.003,p[1]-.009,p[2]],.0016,red)
    }
  }
  put(tube,[X,H,Z],[.031,.008,.031],red)
  put(tube,[X,H+.005,Z],[.027,.003,.027],brass)
  egg([X,H+.012,Z],[.015,.017,.015],red)
  for(const j of [3,9]){
    const tip=roof(j,0,j===3?.852:.93),[x,y,z]=tip
    const h=j===3?.205:.212
    rod(tip,[x,h+.029,z],.0023,jute)
    lamp(x,h,z,.025)
    rod([x,h-.028,z],[x,h-.043,z],.0019,red)
    egg([x,h-.043,z],[.006,.008,.006],brass)
    put(tube,[x,h-.051,z],[.005,.011,.005],red)
  }

  // A tiny harbour postmaster holding the reply. The letter faces the
  // approaching boat, while one eye remains visible to a camera at +Z.
  // A straw mat under the postmaster picks up a warm edge from the lamps.
  // The broad outer stitching sits on the boards rather than the water plane.
  put(tube,[6.875,.0514,3.341],[.147,.0042,.147],'#81462c')
  for(let j=0;j<7;j++){
    ring([6.875,.053,3.341],.071-j*.0037,.00379,[jute,silk,lagoon,lagoon,silk,jute,oak][j],'paper',[90,0,0],32)
  }
  for(let j=0;j<24;j++){
    const a=j*tau/24
    rod([6.875+.061*cos(a),.055,3.341+.061*sin(a)],[6.875+.067*cos(a+.05),.055,3.341+.067*sin(a+.05)],.0013,silk)
  }
  const center=v(6.878,.052,3.339),yaw=-.819
  const local=(x,y,z)=>v(x,y,z).applyAxisAngle(up,yaw).add(center).toArray()
  function align(r){
    const rot=new T.Quaternion().setFromEuler(new T.Euler(...r.map(t=>t/D)))
    rot.premultiply(new T.Quaternion().setFromAxisAngle(up,yaw))
    const a=new T.Euler().setFromQuaternion(rot)
    return [a.x*D,a.y*D,a.z*D]
  }
  const bun=(p,s,c,r=zero)=>egg(local(...p),s,c,'paper',align(r))
  const fur='#f3aa58',cream='#ffebc9',blush='#ff8774',mint='#06aaa1'
  bun([0,.058,-.002],[.076,.094,.066],fur)
  bun([0,.053,.009],[.064,.082,.06],cream)
  bun([0,.036,-.035],[.032,.03,.031],chalk)
  bun([0,.123,0],[.099,.084,.089],fur)
  for(const s of [-1,1]){
    const ear=[s*.019,.172,-.009]
    const rot=[-14,0,-s*(s>0?19:8)]
    bun(ear,[.028,.081,.026],fur,rot)
    bun([s*.019,.174,.001],[.016,.062,.009],blush,rot)
    bun([s*.025,.016,.009],[.035,.031,.047],cream,[0,s*14,0])
    bun([s*.023,.126,.039],[.009,.013,.008],ink)
    bun([s*.023-.001,.128,.043],[.003,.003,.002],chalk)
    bun([s*.031,.115,.033],[.014,.007,.006],blush,[0,s*33,0])
    bun([s*.009,.112,.041],[.024,.018,.012],cream)
    bun([s*.036,.072,.019],[.024,.026,.035],fur,[-19,s*8,0])
  }
  bun([0,.117,.047],[.007,.005,.005],ink)
  for(const s of [-1,1]){
    arc([[0,.116,.0472],[0,.111,.0476],[s*.0038,.109,.0476],[s*.008,.1109,.0474]].map(p=>local(...p)),.00112,ink,'paper',8)
    bun([s*.011,.115,.047],[.00125,.0013,.0011],bark)
    bun([s*.015,.111,.0467],[.0013,.0014,.001],bark)
    bun([s*.024,.130,.0421],[.0016,.0016,.001],chalk)
  }
  bun([0,.089,0],[.084,.019,.078],lagoon)
  bun([0,.093,0],[.082,.016,.079],mint)
  bun([.035,.089,-.013],[.018,.021,.022],mint)
  arc([[.036,.086,-.015],[.051,.073,-.025],[.054,.072,-.054],[.065,.082,-.063]].map(p=>local(...p)),.011,lagoon)
  plank(local(0,.059,.041),[.083,.048,.006],silk,'paper',align(zero))
  plank(local(0,.059,.044),[.078,.044,.002],chalk,'paper',align(zero))
  for(const s of [-1,1]){
    rod(local(s*.039,.080,.045),local(0,.055,.045),.0015,brass)
    rod(local(s*.039,.038,.045),local(s*.012,.062,.045),.0011,wheat)
    bun([s*.039,.067,.043],[.017,.021,.019],cream)
  }
  bun([0,.055,.047],[.015,.015,.005],red)
  for(const s of [-1,1]){
    bun([s*.0016,.055,.0495],[.004,.007,.0014],wheat,[0,0,-s*33])
  }
  for(let i=0;i<5;i++){
    plank(local(-.031+i*.0031,.043,.0452),[.002,.003,.0008],i%2?lagoon:red,'paper',align([0,0,-25]))
  }
  // Engraved brass crescent and wave marks on the front rail.
  plank([6.861,.034,3.474],[.152,.027,.008],bark)
  plank([6.861,.034,3.479],[.148,.023,.003],lagoon)
  for(const s of [-1,1]){
    egg([6.861+.066*s,.034,3.481],[.004,.004,.003],brass)
    for(const y of [.032,.036]){
      arc(Array.from({length:11},(_,i)=>[6.861+s*(.015+i*.0038),y+.0012*sin(i*1.05),3.481]),.0012,silk,'paper',12)
    }
  }
  egg([6.861,.034,3.482],[.016,.016,.002],wheat,'light',zero,.29)
  egg([6.8644,.0363,3.483],[.0138,.0138,.002],lagoon)
}
