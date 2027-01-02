// Moon Mart • machined trim and rain collection, local metres, shop front +Z.
// All detail is static. Keep the 1.92 m blade travel and the projecting pull
// clear, including when the door is half open. No collision or light actors.
export default function frontXVII(T,add){
  const v=(...a)=>new T.Vector3(...a), unit=[1,1,1], zero=[0,0,0]
  const {PI,sin,cos}=Math,deg=180/PI,up=v(0,1,0)
  const cube=new T.BoxGeometry(), tube=new T.CylinderGeometry(.5,.5,1,10)
  const hex=new T.CylinderGeometry(.5,.5,1,6)
  const drop=new T.SphereGeometry(.5,8,6), tools=new Map()
  const joint='#16232a',seal='#0b141d',navy='#173341',lagoon='#145768'
  const patina='#328687',silver='#acbec3',steel='#526775',aluminium='#849da2'
  const darkBronze='#724334',copper='#b96236',rim='#e29c57',amber='#ffad53',ice='#73e4db'
  const put=(g,p,s,color,m='metal',r=zero,glow=.22)=>add(g,{p,s,r,color,glow},m,'frontXVII')
  const box=(p,s,color,m,r)=>put(cube,p,s,color,m,r)
  const line=(p,s,color,level,r)=>put(cube,p,s,color,'light',r,level)
  const rod=(a,b,d,c,m='metal',g=tube)=>{
    const p=v(...a),q=v(...b),diff=q.clone().sub(p)
    const r=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(up,diff.normalize()))
    put(g,p.lerp(q,.5).toArray(),[d,v(...a).distanceTo(q),d],c,m,[r.x*deg,r.y*deg,r.z*deg])
  }
  const bend=(p,d,c,m='metal',n=16)=>{
    const curve=new T.CatmullRomCurve3(p.map(x=>v(...x)))
    put(new T.TubeGeometry(curve,n,d/2,8),zero,unit,c,m)
  }
  function fastener(x,y,z,d=.018){
    put(tube,[x,y,z],[d*1.42,.003,d*1.42],joint,'metal',[90,0,0])
    put(hex,[x,y,z+.003],[d,.005,d],silver,'metal',[90,0,0])
    box([x,y,z+.0057],[d*.61,.0019,.001],joint,'plastic',[0,0,23])
  }
  // Folded octagonal sections. Flat and bevel bands have independent normals.
  function pressing(p,size,cut,c,m='metal',rot=zero){
    const k=size.join(',')+':'+cut
    if(!tools.has(k)){
      const [w,h,d]=size,bevel=Math.min(cut*.25,d*.24)
      const a=w/2-bevel,b=h/2-bevel,t=cut-bevel
      const loop=[[-a+t,-b],[a-t,-b],[a,-b+t],[a,b-t],[a-t,b],[-a+t,b],[-a,b-t],[-a,-b+t]]
      const shape=new T.Shape(loop.map(z=>new T.Vector2(...z)))
      const g=new T.ExtrudeGeometry(shape,{depth:d-2*bevel,bevelSegments:1,bevelSize:bevel,bevelThickness:bevel})
      tools.set(k,g.translate(0,0,-d*.5+bevel))
    }
    put(tools.get(k),p,unit,c,m,rot)
  }

  // Thin irregular frets along plated edges. Keep the steel exposure in
  // separate front-facing polygons so the warm undercoat peeks through.
  let state=1731
  const random=()=> (state=Math.imul(state,1664525)+1013904223>>>0)/4294967296
  function worn(x,y,z,width,count){
    for(let j=0;j<count;j++){
      const w=(.28+.66*random())*width/count,h=.001+.003*random()
      const a=x-width/2+width*j/count+.005*random(),b=y+random()*.005
      const pos=[a,b,z,a+w*.44,b+h*.15,z,a+w,b-h*.1,z,
        a+w*.73,b+h,z,a+w*.38,b+1.45*h,z,a+.1*w,b+.47*h,z]
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
      g.setAttribute('uv',new T.Float32BufferAttribute([0,0,.44,.15,1,-.1,.73,1,.38,1.45,.1,.47],2))
      g.setIndex([0,1,5,5,1,4,1,3,4,1,2,3]);g.computeVertexNormals()
      put(g,zero,unit,random()<.33?darkBronze:aluminium)
    }
  }

  // Sliding motor cover. Recess the original sensor inside an enamel brow.
  box([0,2.772,.07],[1.93,.047,.18],joint)
  box([0,2.768,.159],[1.92,.012,.013],silver)
  box([0,3.033,.116],[1.897,.067,.081],navy)
  box([0,3.057,.164],[1.92,.012,.024],silver)
  pressing([0,2.969,.102],[1.892,.112,.055],.016,lagoon,'paint')
  box([0,2.919,.14],[1.843,.007,.026],aluminium)
  box([0,2.947,.134],[1.83,.015,.012],joint)
  line([0,2.949,.142],[1.797,.005,.006],ice,.23)
  for(const s of [-1,1]){
    pressing([s*.536,2.851,.115],[.787,.117,.075],.014,steel)
    pressing([s*.532,2.851,.156],[.741,.096,.013],.01,navy,'paint')
    for(const x of [.192,.875])fastener(x*s,2.854,.164,.013)
    // Intake slots, turned louvres and service marks on the end of the casing.
    box([.716*s,2.853,.164],[.236,.057,.004],seal,'plastic')
    for(let j=-1;j<=1;j++)box([.716*s,2.856+.016*j,.17],[.225,.006,.014],aluminium,'metal',[22,0,0])
    for(let j=0;j<3;j++)box([(.288+j*.03)*s,2.854,.164],[.014,.048,.005],j===2?rim:silver,'paint',[0,0,-24*s])
    for(const y of [2.808,2.90])box([s*.472,y,.164],[.198,.004,.005],steel)
    // Motion detector optics either side of the existing green status LED.
    box([.128*s,2.849,.118],[.036,.114,.08],joint)
    put(tube,[.067*s,2.839,.15],[.052,.017,.052],aluminium,'metal',[90,0,0])
    put(tube,[.067*s,2.839,.161],[.041,.009,.041],seal,'metal',[90,0,0])
    put(drop,[.067*s,2.839,.168],[.031,.031,.019],patina)
    put(drop,[.067*s-.004,2.845,.176],[.008,.008,.004],ice,'light',zero,.11)
  }
  box([0,2.891,.155],[.29,.033,.089],joint,'metal',[8,0,0])
  box([0,2.871,.197],[.283,.006,.009],aluminium)
  for(let j=0;j<8;j++)box([-.098+j*.028,2.807,.151],[.014,.005,.014],seal)
  // Door jamb channels. Clear the projecting pull on the right by splitting
  // the front trim across its sweep height, and keep the original screw caps.
  for(const s of [-1,1]){
    const edge=.957*s
    const spans=s>0?[[.392,.749],[1.637,2.977]]:[[.393,2.977]]
    for(const [lo,hi] of spans){
      const y=(lo+hi)*.5,h=hi-lo
      box([edge+s*.021,y,.099],[.017,h,.021],joint)
      box([edge+s*.024,y,.111],[.008,h-.006,.006],silver)
      box([edge-s*.032,y,.104],[.012,h,.027],navy)
      box([edge-s*.032,y,.119],[.004,h-.006,.005],aluminium)
    }
    for(const y of [.446,2.702]){
      pressing([edge,y,.124],[.071,.118,.023],.009,steel)
      for(const h of [-1,1])fastener(edge,y+h*.037,.137,.011)
      line([edge,y,.139],[.049,.012,.005],ice,.16)
    }
    // Thin glazing seals at the header joint.
    pressing([edge,2.883,.129],[.09,.172,.042],.013,lagoon,'paint')
    for(const y of [2.831,2.933])fastener(edge,y,.151,.017)
    // Channel cladding below the opening.
    box([.962*s,.186,.184],[.078,.356,.043],steel)
    box([.962*s,.326,.21],[.084,.056,.017],navy)
    for(const y of [.062,.245])fastener(.963*s,y,.207)
  }

  // Existing panes keep their posters and turquoise sight strips. Add shaped
  // glazing beads, kickplates, drips and wall-end caps at the original mullions.
  for(const s of [-1,1]){
    for(const x of [2.54,4.13]){
      const ranges=s>0&&x===2.54?[[.395,1.364],[1.636,2.967]]:[[.395,2.967]]
      for(const [low,high] of ranges){
        const y=(low+high)*.5,h=high-low
        for(const d of [-1,1]){
          box([s*x+d*.028,y,.092],[.013,h,.015],joint)
          box([s*x+d*.03,y,.102],[.005,h-.006,.008],aluminium)
        }
      }
      // Service splice on the extrusion. Flat pins sit inside countersinks.
      pressing([s*x,1.805,.111],[.084,.225,.043],.012,steel)
      pressing([s*x,1.805,.136],[.069,.162,.011],.011,joint)
      box([s*x,1.805,.146],[.046,.132,.012],aluminium)
      for(const y of [1.756,1.854])fastener(s*x,y,.153,.013)
      box([s*x,1.805,.154],[.047,.018,.005],copper,'paint')
      for(const y of [.465,2.76]){
        pressing([s*x,y,.11],[.09,.069,.025],.012,steel)
        for(const d of [-1,1])fastener(s*x+d*.023,y,.124,.012)
      }
    }
    for(let i=0;i<3;i++){
      const x=s*(1.745+1.59*i),w=i===2?1.413:1.489
      box([x,3.023,.121],[w,.057,.039],joint)
      box([x,2.99,.143],[w-.008,.012,.018],silver)
      box([x,.377,.15],[w,.036,.071],steel,'metal',[9,0,0])
      box([x,.348,.192],[w,.014,.018],aluminium)
      const h=.088
      box([x,h,.17],[w,.156,.022],joint)
      for(let j=-1;j<=1;j++){
        const u=x+j*w/3
        box([u,h,.184],[w/3-.009,.137,.013],j===0?steel:'#405666')
        for(const k of [-1,1])fastener(u+.124*k,h+.031,.192,.014)
      }
      worn(x,h-.061,.192,w*.78,10)
      worn(x+.19,h+.045,.192,w*.49,7)
      box([x,.165,.176],[w+.006,.016,.026],aluminium)
      for(const d of [-1,1]){
        const u=x+d*(w/2-.105)
        box([u,.305,.168],[.065,.018,.013],seal,'plastic')
        box([u,.294,.178],[.07,.004,.018],silver)
      }
    }
  }

  // The original 24H blade is suspended on two narrow rods. Their tops
  // finish 16 cm below the header: extend them with slotted turnbuckles
  // and feed the light through a flexible cable in the adjacent mullion.
  const sx=-1.654
  for(const s of [-1,1]){
    const q=sx+.425*s
    box([q,2.992,.124],[.134,.058,.069],navy)
    for(const b of [-1,1])fastener(q+.045*b,2.998,.16,.012)
    rod([q,2.81,.094],[q,2.988,.094],.017,aluminium)
    for(const h of [2.27,2.811,2.917]){
      put(hex,[q,h,.094],[.039,.025,.039],steel)
      put(tube,[q,h-.015,.094],[.036,.007,.036],rim)
    }
    put(tube,[q,2.862,.094],[.029,.08,.029],navy)
    box([q,2.243,.105],[.088,.042,.052],joint)
    fastener(q,2.246,.132,.014)
    box([sx,1.98+s*.255,.108],[1.104,.018,.059],steel)
    box([sx,1.98+s*.252,.137],[1.076,.006,.008],aluminium)
    box([sx+s*.547,1.98,.108],[.021,.509,.056],joint)
    for(const b of [-1,1]){
      pressing([sx+s*.521,1.98+b*.229,.128],[.068,.059,.025],.012,steel)
      fastener(sx+s*.52,1.98+b*.23,.142,.016)
    }
  }
  bend([[-2.533,2.758,.099],[-2.473,2.718,.107],[-2.452,2.466,.121],
    [-2.412,2.283,.125],[-2.334,2.175,.135],[-2.202,2.151,.113]],.013,seal,'plastic',18)
  rod([-2.241,2.151,.115],[-2.187,2.151,.115],.03,steel)
  put(tube,[-2.534,2.748,.111],[.038,.066,.038],navy)

  // Stepped fascia under the illuminated sign. This is also the rain gutter.
  box([0,3.268,1.432],[12.202,.141,.208],navy,'paint')
  box([0,3.226,1.55],[12.222,.037,.064],aluminium)
  box([0,3.278,1.552],[12.236,.043,.039],joint)
  box([0,3.304,1.583],[12.24,.013,.039],steel)
  box([0,3.257,1.574],[12.218,.011,.013],patina)
  box([0,3.202,1.423],[12.171,.033,.213],joint)
  box([0,3.18,1.457],[11.13,.019,.072],steel)
  // Rubber-backed seams and retaining straps at the ends of gutter segments.
  for(let i=-2;i<=2;i++){
    const x=i*2.29
    for(const s of [-1,1]){
      box([x+s*.841,3.169,.93],[.055,.077,.269],steel)
      box([x+s*.815,3.144,.93],[.021,.022,.24],joint)
      box([x,3.169,.93+s*.122],[1.678,.071,.032],steel)
      box([x,3.132,.93+s*.101],[1.63,.012,.015],silver)
      for(const bias of [-1,1]){
        const q=x+s*.841,z=.93+bias*.079
        put(hex,[q,3.126,z],[.022,.012,.022],aluminium)
      }
      // Suspended housings cantilever from the bolted crossmembers.
      box([x+s*.741,3.206,.627],[.027,.035,.764],joint)
      box([x+s*.747,3.174,1.217],[.027,.043,.361],joint)
    }
    for(let j=-7;j<=7;j++)box([x+j*.103,3.137,.93],[.009,.019,.212],aluminium)
    for(const s of [-1,1]){
      if(s===-1&&i>-2)continue
      const q=x+s*1.145
      box([q,3.253,1.445],[.126,.145,.264],joint)
      box([q,3.252,1.579],[.077,.144,.028],steel)
      box([q,3.178,1.404],[.073,.027,.344],aluminium)
      for(const h of [-1,1])fastener(q,3.256+h*.042,1.594,.019)
      box([q,3.173,.781],[.058,.071,1.128],navy)
      box([q,3.133,.787],[.078,.014,1.12],aluminium)
    }
  }
  // The conduit curves around each light fitting. Saddle clips fasten the
  // horizontal run to the rear edge of the canopy rather than to the louvres.
  rod([-5.795,3.104,.253],[5.795,3.104,.253],.039,steel)
  for(let j=-2;j<=2;j++){
    const x=j*2.29
    box([x,3.121,.258],[.173,.103,.073],navy)
    box([x,3.121,.298],[.137,.071,.012],aluminium)
    for(const s of [-1,1]){
      fastener(x+.05*s,3.122,.305,.01)
      const q=x+.606*s
      box([q,3.106,.252],[.027,.055,.056],silver)
    }
    bend([[x,3.144,.28],[x,3.165,.357],[x,3.164,.683],[x,3.163,.833]],.019,joint)
  }
  // Bolted triangular outriggers, one at each end of the canopy.
  for(const s of [-1,1]){
    const x=s*5.766
    box([x,2.794,.361],[.204,.682,.048],navy)
    pressing([x,2.788,.387],[.156,.63,.017],.021,steel)
    box([x,3.098,.914],[.136,.132,1.145],joint)
    box([x,3.025,.915],[.151,.022,1.152],aluminium)
    rod([x,2.568,.397],[x,3.032,1.323],.074,steel)
    for(const a of [0,.843]){
      const y=2.568+.464*a,z=.397+.926*a
      rod([x,y,z],[x,y+.073,z+.146],.091,aluminium)
    }
    for(const a of [-1,1]){
      for(const y of [2.51,2.708,2.951])fastener(x+a*.053,y,.398,.017)
      box([x+a*.082,3.061,.764],[.017,.1,.685],steel)
    }
    // A weatherproof task light casts a short amber accent at the ends.
    pressing([x,2.864,.424],[.125,.166,.069],.02,joint)
    pressing([x,2.864,.46],[.099,.131,.015],.018,'#ce9341','paint')
    line([x,2.864,.474],[.079,.099,.021],'#ffba6b',.94)
    for(const a of [-1,1])box([x,2.864+.022*a,.488],[.092,.008,.013],darkBronze)
    box([x,2.95,.458],[.15,.017,.104],steel,'metal',[10,0,0])
    // Stainless skirting on brick piers, rain guards and enamel witness marks.
    box([x,.164,.38],[.296,.324,.041],joint)
    pressing([x,.156,.409],[.273,.276,.03],.028,steel)
    for(let j=0;j<3;j++)box([x,.125+j*.041,.427],[.188,.021,.029],aluminium,'metal',[23,0,0])
    for(const a of [-1,1]){
      for(const y of [.06,.256])fastener(x+.102*a,y,.427,.015)
      box([x+a*.118,.22,.428],[.014,.039,.008],rim,'paint')
    }
  }
  // Drain at the west pier, including a removable inspection bend.
  const west=-5.975
  bend([[west,3.223,1.415],[west,3.091,1.33],[west,3.042,.691],
    [west,2.983,.423],[west,2.878,.369],[west,2.769,.358]],.115,steel,'metal',28)
  // The existing vertical drain in rain.json is at x=-5.975, z=.358.
  // Its lower joint has an angled access cap and two concentric ferrules.
  rod([west,.59,.36],[west,.647,.479],.109,steel)
  rod([west,.643,.473],[west,.662,.509],.125,joint)
  rod([west,.66,.505],[west,.671,.526],.104,aluminium, 'metal',hex)
  rod([west,.67,.526],[west,.675,.537],.067,steel,'metal',hex)
  for(const y of [.248,1.075,1.666,2.069,2.741]){
    box([west+.089,y,.338],[.115,.079,.103],joint)
    put(tube,[west,y,.358],[.132,.069,.132],aluminium)
    put(tube,[west,y+.028,.358],[.142,.012,.142],copper)
    box([west+.078,y,.391],[.074,.053,.039],aluminium)
    fastener(west+.09,y,.412,.016)
  }
  put(tube,[west,.071,.358],[.164,.128,.164],joint)
  put(tube,[west,.112,.358],[.159,.021,.159],aluminium)
  // East pier rain chain. Cups are hollow spun copper with a flared rolled
  // lip, a dark folded return and alternating links through the throat.
  const ex=5.996,ez=.579
  const ring=(x,y,z,r,w,c,rot=[90,0,0],s=unit,n=18)=>{
    const key='ring'+[r,w,n]
    if(!tools.has(key))tools.set(key,new T.TorusGeometry(r,w,5,n))
    put(tools.get(key),[x,y,z],s,c,'metal',rot)
  }
  bend([[ex,3.246,1.461],[ex,3.114,1.422],[ex,3.069,1.132],[ex,3.036,.674],
    [ex,2.996,.604],[ex,2.907,ez]],.089,darkBronze,'metal',28)
  for(const [z,y] of [[.861,3.057],[1.228,3.08]]){
    ring(ex,y,z,.047,.007,rim,[0,0,0])
    box([ex-.057,y+.073,z],[.155,.028,.063],steel)
    for(const d of [-1,1])box([ex+d*.048,y+.033,z],[.012,.074,.047],copper)
  }
  put(tube,[ex,2.921,ez],[.113,.057,.113],copper)
  ring(ex,2.895,ez,.055,.006,rim)
  // Drainage stays, sized to clear the inset address plaque on the pier.
  for(const h of [.831,2.568]){
    box([ex,h,.455],[.038,.032,.121],darkBronze)
    ring(ex,h,ez,.076,.0045,copper)
    put(tube,[ex-.021,h,.358],[.14,.029,.14],steel)
  }
  const turn=list=>new T.LatheGeometry(list.map(([x,y])=>new T.Vector2(x,y)),16)
  const shell=turn([[.023,-.089],[.025,-.059],[.045,-.047],[.064,-.017],[.077,.028],[.087,.045]])
  const inner=turn([[.084,.045],[.072,.028],[.059,-.016],[.041,-.044],[.019,-.058],[.019,-.089]])
  for(let i=0;i<9;i++){
    const y=2.719-.291*i
    put(shell,[ex,y,ez],unit,i%3===2?'#995538':copper)
    put(inner,[ex,y,ez],unit,darkBronze)
    ring(ex,y+.045,ez,.085,.006,rim)
    ring(ex,y+.022,ez,.075,.0035,patina)
    ring(ex,y-.076,ez,.024,.004,rim)
    for(let j=0;j<6;j++){
      const a=j*PI/3+.16
      const dir=r=>[ex+r*sin(a),ez+r*cos(a)]
      const [x,z]=dir(.073)
      put(drop,[x,y+.016,z],[.01,.011,.01],rim)
      if(j%3===i%3){
        const [x1,z1]=dir(.082)
        put(drop,[x1,y+.034,z1],[.009,.019,.009],silver)
      }
    }
    for(let j=0;j<3;j++){
      const k=i*3+j
      ring(ex,2.851-.097*k,ez,.024,.0051,k%3?copper:rim,[0,k%2?90:0,0],[1,2.25,1],12)
    }
  }
  ring(ex,.226,ez,.024,.0051,copper,[0,90,0],[1,2.25,1],12)
  // Catch bowl, stainless strainer and tie rod.
  put(tube,[ex,.056,ez],[.214,.105,.214],joint)
  put(turn([[.082,.09],[.123,.151],[.14,.188],[.131,.189],[.112,.153],[.072,.092]]),[ex,0,ez],unit,patina)
  ring(ex,.19,ez,.136,.009,rim)
  put(tube,[ex,.131,ez],[.2,.019,.2],joint)
  for(let i=-3;i<=3;i++){
    const dx=i*.024,w=Math.sqrt(.101**2-dx*dx)
    box([ex+dx,.147,ez],[.009,.017,2*w],aluminium)
  }
  rod([ex-.094,.172,ez],[ex+.094,.172,ez],.016,copper)
}
