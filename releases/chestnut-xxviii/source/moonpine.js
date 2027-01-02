function makeMoonPine(T,parent,env) {
  // A cloud-pruned island evergreen with a long windswept western limb.
  // All geometry bakes to three indexed meshes in island space.
  const V=(x,y,z)=>new T.Vector3(x,y,z), U=V(0,1,0), X=V(1,0,0)
  const color=s=>new T.Color(s), tau=Math.PI*2, {sin,cos}=Math
  let seed=984193
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const range=(a,b)=>a+r()*(b-a), radial=a=>V(cos(a),0,sin(a))
  const sat=x=>Math.max(0,Math.min(1,x))
  const group=new T.Group()
  group.name='月屿 · 倚风'
  parent.add(group)
  let phaseAtBase=0
  function batch(){
    const pos=[],norm=[],col=[],idx=[],uv=[],bend=[],branches=[]
    return {
      vertex(p,n,c,u=0,v=0,s=0){
        pos.push(p.x,p.y,p.z); norm.push(n.x,n.y,n.z)
        col.push(c.r,c.g,c.b); uv.push(u,v); bend.push(s); branches.push(phaseAtBase)
        return bend.length-1
      },
      face(a,b,c){idx.push(a,b,c)},
      finish(mat,name,shadow=true){
        const geo=new T.BufferGeometry()
        for(const [k,a,m] of [['position',pos,3],['normal',norm,3],['color',col,3],['uv',uv,2],['sway',bend,1]])
          geo.setAttribute(k,new T.Float32BufferAttribute(a,m))
        if(mat!==barkMat)geo.setAttribute("twigPhase",new T.Float32BufferAttribute(branches,1))
        geo.setIndex(idx)
        const o=new T.Mesh(geo,mat)
        o.name=name; o.castShadow=shadow; o.receiveShadow=true
        group.add(o)
        return o
      }
    }
  }
  const bark=batch(),twigs=batch(),leaves=batch()
  const chestnut=color(0x504441),umber=color(0x856e5b),ash=color(0x998369)
  // The bearing wood is sampled at the actual grow rings. Anchor a new
  // lateral to the centre of one of these rings, including on tight bends.
  const scaffold=[]
  let collect=false
  function anchor(query){
    let min=Infinity,closest=query
    for(const p of scaffold){
      const d=p.distanceToSquared(query)
      if(d<min){min=d;closest=p}
    }
    return closest.clone()
  }
  function bough(path,rad,n=9,slices=0,tint=1) {
    const pts=path.map(a=>Array.isArray(a)?V(...a):a)
    const curve=new T.CatmullRomCurve3(pts)
    const steps=slices||Math.max(6,(pts.length-1)*3)
    const bud=r()*tau, len=curve.getLength()
    let prev,axis,perp,roll=0
    curve.frames=[]
    for(let j=0;j<=steps;j++){
      const u=j/steps, t=u*(rad.length-1), k=Math.min(rad.length-2,Math.floor(t))
      const w=T.MathUtils.lerp(rad[k],rad[k+1],t-k)*(1+.042*sin(t*4.35+bud))
      const p=curve.getPoint(u), d=curve.getTangent(u)
      if(collect)scaffold.push(p)
      if(!axis)axis=Math.abs(d.y)>.77?X.clone():U.clone()
      axis.addScaledVector(d,-axis.dot(d)).normalize()
      perp=d.clone().cross(axis).normalize()
      const strip=[],ring=n>14?[]:null
      roll=u*1.21+.19*sin(4*u+bud)+.057*sin(14*u+bud)
      for(let i=0;i<=n;i++){
        const a=i*tau/n, b=a+roll
        const vein=.088*sin(4*a+bud+4*u)+.065*sin(7*a-bud+1.6*u)+.034*cos(12*a+7*u)+.044*cos(3*a+11*u)*sin(a-13*u)
        const dir=axis.clone().multiplyScalar(cos(b)).addScaledVector(perp,sin(b))
        const q=p.clone().addScaledVector(dir,w*(1+vein))
        if(ring)ring.push(q)
        const no=dir.clone().addScaledVector(d,.12)
        const curl=.17*sin(4*a+1+3*u+bud)+.18*cos(7*a-bud+u)
        no.addScaledVector(axis,-sin(b)*curl).addScaledVector(perp,cos(b)*curl).normalize()
        const c=chestnut.clone().lerp(umber,sat(.5+vein*3.8+.11*sin(17*a+bud+u)))
        c.lerp(ash,.12+.08*sin(a*6+bud+u)).multiplyScalar(tint*(.84+.16*sin(7*a+bud+1.1*u))*(.75+.25*sat(u*6)))
        strip.push(bark.vertex(q,no,c,i*rad[0]*tau/n+.035*bud,u*len,q.y<3.48?q.y-env.ground(q.x,q.z):1.2))
        if(i&&j){
          bark.face(prev[i-1],prev[i],strip[i])
          bark.face(strip[i],strip[i-1],prev[i-1])
        }
      }
      prev=strip
      if(n>14)curve.frames.push({p,ring})
    }
    return curve
  }
  // A tapered, triangular-cross-section shoot. Stems share the same gust as their blade.
  const twigColor=color(0x534234)
  function twig(a,b,w,tip,sa=0,sb=0){
    const d=b.clone().sub(a).normalize()
    let axis=(Math.abs(d.y)>.8?X:U).clone().cross(d).normalize(),row=[]
    if(tip<.001){
      const k=twigs.vertex(b,d,twigColor,0,0,sb)
      for(let i=0;i<3;i++){
        const n=axis.clone().applyAxisAngle(d,tau*i/3)
        twigs.vertex(a.clone().addScaledVector(n,w),n,twigColor,0,0,sa)
      }
      for(let i=0;i<3;i++)twigs.face(k+i+1,k+(i+1)%3+1,k)
      return
    }
    for(let i=0;i<3;i++){
      const n=axis.clone().applyAxisAngle(d,tau*i/3)
      const ix=twigs.vertex(a.clone().addScaledVector(n,w),n,twigColor,0,0,sa)
      twigs.vertex(b.clone().addScaledVector(n,tip),n,twigColor,0,0,sb)
      row.push(ix)
    }
    for(let i=0;i<3;i++){
      const x=row[i],y=row[(i+1)%3]
      twigs.face(x,y,y+1); twigs.face(y+1,x+1,x)
    }
  }

  function roots(x,y,z,size,number){
    for(let j=0;j<number;j++){
      const a=(j+.15)*tau/number+range(-.15,.15)
      const ray=radial(a), side=radial(a+Math.PI*.5)
      const extent=size*range(1.12,1.86)*(ray.x>.27 ? .51:1)
      const w=range(.126,.243)*size
      const lift=size>.6 ? V(.09,0,.32):V(.083*size,0,.069*size)
      const shoulder=V(x,y+.96*size,z).add(lift)
      const bend=V(x,y+(.51+.092*sin(3*a))*size,z).addScaledVector(lift,.63).addScaledVector(ray,.28*size).addScaledVector(side,.043*size)
      const hill=V(x,y+.241*size,z).addScaledVector(lift,.29).addScaledVector(ray,.405*size)
      let path=[shoulder,bend,hill],widths=[w*.53,w*.64,w*.92]
      const sw=range(-.17,.17)

      for(let i=1;i<=9;i++){
        const t=i/9
        const q=V(x,0,z).addScaledVector(ray,.282*size+t*(extent-.282*size)).addScaledVector(side,size*(sw*sin(6*t)*(t+.12)+.032*sin(13*t+a)))
        const g=env.ground(q.x,q.z)
        q.y=g+size*(-.006+.22*Math.pow(1-t,5)+.043*sin(t*13+a)-.094*Math.pow(t,5)-(i===9 ? .16:0))
        path.push(q)
        widths.push(w*(1-t*.91))
      }
      bough(path,widths,size>.6 ? 9:5,size>.6 ? 17:11,.85)
      if(size>.6){
        const split=path[5], child=[split]
        for(let i=1;i<5;i++){
          const p=split.clone().addScaledVector(side,sw<0?i*.11:-i*.11).addScaledVector(ray,.058*i)
          p.y=env.ground(p.x,p.z)+(i===4?-.092:-.006*i)
          child.push(p)
        }
        bough(child,[.056,.047,.032,.015,.004],6,7,.88)
      }
    }
  }
  const palettes=[
    [0x162e2b,0x315a49,0x658b54,0xb8c765],
    [0x16272b,0x2b5447,0x548356,0x96b970],
    [0x283528,0x466339,0x749155,0xbcc165]
  ].map(a=>a.map(color))
  // Whorls are made from individual folded leaves. Their hinge follows the
  // midrib, so both sides catch light at a grazing angle.
  function blade(p,axis,len,normal,c,s,flex){
    const n=normal.clone().addScaledVector(axis,-axis.dot(normal)).normalize()
    const edge=n.clone().cross(axis).normalize()
    const spread=range(.114,.202)
    const b=p.clone().addScaledVector(axis,len*.423)
    const tip=p.clone().addScaledVector(axis,len).addScaledVector(n,-len*flex).addScaledVector(edge,len*.093*sin(phaseAtBase+6.78*p.z))
    const crest=b.clone().addScaledVector(n,len*.062)
    const left=b.clone().addScaledVector(edge,len*spread)
    const right=b.clone().addScaledVector(edge,-len*spread*.91).addScaledVector(axis,len*.105)
    const mid=n.clone().lerp(normal,.44).normalize()
    const id=leaves.vertex(p,mid,c.clone().multiplyScalar(.51),0,0,s)
    leaves.vertex(left,mid.clone().addScaledVector(edge,.335).normalize(),c,.423,1,s+.079)
    leaves.vertex(tip,mid.clone().addScaledVector(axis,.16).normalize(),c.clone().multiplyScalar(1.27),1,0,s+.214)
    leaves.vertex(right,mid.clone().addScaledVector(edge,-.37).normalize(),c.clone().multiplyScalar(.866),.528,-1,s+.104)
    leaves.vertex(crest,mid,c.clone().multiplyScalar(1.04),.423,0,s+.079)
    for(let j=0;j<4;j++)leaves.face(id+j,id+4,id+(j+1)%4)
  }
  function pad(start,x,y,z,rx,ry,rz,qty,pal=0,scale=1,lean=0){
    // Use distinct shelves for the long low limb, the inward-facing
    // fan, the upper screen and the cap. Open small windows to the sky.
    const high=y>3.5
    if(high){
      if(y<4.64){
        y-=.125+.084*sin(7*x+z)
        ry*=.84;rz*=1.14;rx*=1.057
        lean=lean*.67+.056
        if(z>-.3)z+=.192
      }else if(y<5.41){
        if(x<-3.55){x-=.19;y+=.171;z-=.083}
        else if(x<-2.7){y+=.042;z-=.241}
        else z+=.135
        rx*=.972;ry*=.839
      }else if(y<6.12){
        if(x<-3.4)y+=.115
        else if(x<-2.5)z-=.186
        else if(z>-.51){z+=.298;y-=.129}
        ry*=.94
      }else{
        if(x< -2.3){z+=.17;y+=.1}
        if(x> -1.15){x-=.022;y+=.15}
        ry*=1.064
      }
    }
    // Keep a slit of sky between the crown and the nearest finial.
    if(high&&x>-1.98&&y>5.08){
      const f=sat((x+1.98)/.85)
      x-=(.296+.101*sat((6.17-y)/.61))*f;rx*=1-.139*f
      if(y<6.25)y+=.09*f
    }
    const crown=V(x,y,z)
    const center=crown.clone().addScaledVector(U,-ry*.64)
    const src=anchor(V(...start))
    const elbow=src.clone().lerp(center,.47).add(V(range(-.069,.069),-.061,range(-.073,.073)))
    const w=scale*(qty>17 ? .045:.029)
    const bearer=bough([src,elbow,center],[w,w*.66,w*.19],5,6,.84)
    const tones=palettes[pal]
    const phase=tau*r()
    for(let i=0;i<qty;i++){
      const a=i*2.4+phase+range(-.34,.34)
      const dist=Math.sqrt((i+.3)/qty)*range(.89,1.143)
      const dx=cos(a)*dist,dz=sin(a)*dist
      const height=.94-1.01*dist*dist+range(-.309,.314)+lean*dx+.27*sin(a*3+phase)+.113*cos(a*5+phase)
      const end=crown.clone().add(V(rx*dx,height*ry,rz*dz))
      const base=bearer.getPoint(1-Math.floor(r()*3)/6)
      const stalk=base.clone().lerp(end,.53).add(V(range(-.05,.05),-.066*scale,range(-.047,.047)))
      phaseAtBase=base.x*2.1-base.z*.83+base.y*.932+a*.132
      twig(base,stalk,.012*scale,.0066*scale,0,.24)
      twig(stalk,end,.007*scale,.0019*scale,.24,.67)
      const light=sat(.396+.302*height-.115*dx+.089*dz+.098*cos(1.7*x+3.25*y-.86*z)+range(-.132,.15))
      const outward=radial(a)
      const hang=sat(-height*.64+dist*.58+range(-.48,.13))
      for(let k=0;k<4;k++){
        const spread=a+(k-1.75)*1.63+range(-.38,.38)
        const f=.169+.277*k,flex=.24+.43*f
        const p=stalk.clone().lerp(end,f)
        const ray=radial(spread).addScaledVector(outward,.46).normalize()
        const reach=scale*range(.128,.269)
        const tip=p.clone().addScaledVector(ray,reach).addScaledVector(U,range(.025,.166)*scale-.16*hang)
        twig(p,tip,.0037*scale,.00069,flex,.933)
        const num=6+Math.floor(r()*4)
        const angle=Math.atan2(ray.z,ray.x),fresh=r()>.773
        for(let j=0;j<num;j++){
          const u=(j+.51)/num
          const origin=p.clone().lerp(tip,u)
          const dir=radial(angle+(j%2===0?-1:1)*range(.54,1.34)*(1.12-u*.61))
          dir.y=range(-.413,.598)+u*.33-hang*.758
          dir.normalize()
          const normal=U.clone().addScaledVector(radial(a+r()*tau),range(.13,.73)).addScaledVector(outward,.43).normalize()
          const tint=sat(light*.782+u*.25+range(-.103,.11)+(fresh ? .103:0))
          const t=tint*2.996,index=t|0
          const c=tones[index].clone().lerp(tones[index+1],t-index).multiplyScalar(range(.851,1.115)*(.891+.18*height))
          blade(origin,dir,scale*range(.124,.222),normal,c,flex+(.933-flex)*u,range(.043,.218))
        }
      }
    }
  }
  // The main line bends towards the viewer, then folds back over itself.
  roots(-1.83,2.24,-.82,1,10)
  collect=true
  const trunk=bough([
    [-1.83,1.974,-.82],[-1.847,2.285,-.82],[-1.68,2.84,-.593],
    [-1.777,3.38,-.44],[-2.157,3.725,-.496],[-2.54,4.069,-.79],
    [-2.632,4.51,-.86],[-2.504,4.806,-.84],[-2.276,5.127,-1.119],
    [-2.408,5.601,-1.27],[-2.215,5.907,-1.406],[-1.85,6.36,-1.26]
  ],[.555,.437,.332,.303,.311,.238,.208,.165,.176,.123,.078,.012],36,89)
  const west=bough([
    [-2.232,3.842,-.581],[-2.717,4.131,-.625],[-3.208,4.276,-.53],
    [-3.688,4.231,-.435],[-4.139,4.192,-.275],[-4.582,4.256,-.174],
    [-4.93,4.135,-.1]
  ],[.234,.202,.157,.122,.095,.061,.006],16,34)
  bough([[-1.79,2.83,-.57],[-2.343,3.048,-.516],[-2.521,3.426,-.396],[-2.733,3.745,-.335],[-3.157,4.117,-.359],[-3.4,4.375,-.393]],
    [.151,.118,.093,.071,.056,.004],12,26)
  bough([[-3.187,4.237,-.531],[-3.452,4.463,-.591],[-3.791,4.877,-.879],[-4.12,5.073,-.946]], [.12,.105,.056,.015],10,13)
  bough([[-2.636,4.413,-.87],[-2.988,4.74,-1.09],[-3.119,5.168,-1.364],[-3.411,5.548,-1.284],[-3.797,5.788,-1.45]], [.16,.136,.093,.063,.006],12,19)
  bough([[-2.516,4.758,-.873],[-2.135,4.944,-.441],[-1.951,5.236,-.347],[-1.796,5.329,-.2]], [.118,.082,.049,.012],10,16)
  bough([[-2.285,5.129,-1.075],[-2.095,5.36,-1.406],[-1.886,5.519,-1.669],[-1.776,5.746,-1.748],[-1.598,5.983,-1.89],[-1.573,6.167,-2.131]], [.136,.11,.082,.059,.029,.007],11,19)
  bough([[-2.384,5.55,-1.286],[-2.811,5.815,-1.281],[-3.004,6.084,-1.33],[-3.236,6.29,-1.101]], [.105,.083,.063,.013],9,13)
  bough([[-2.2,5.887,-1.409],[-1.702,6.063,-1.346],[-1.556,6.151,-1.305],[-1.462,6.157,-1.449]], [.073,.048,.025,.007],9,12)
  collect=false
  // Some old wood is visible through the surrounding shoots.
  for(const [curve,t,x,y,z] of [[west,.74,-4.594,4.235,.26],[west,.426,-3.756,4.146,.207],[trunk,.388,-2.773,3.956,-1.379],[trunk,.657,-2.989,5.16,.012]]){
    const base=curve.getPoint(t), tip=V(x,y,z)
    const mid=base.clone().lerp(tip,.63).add(V(.061,-.108,.042))
    bough([base,mid,tip],[.058,.029,.0021],7,8,.77)
    twig(mid,tip.clone().add(V(-.125,.12,-.07)),.018,.004)
  }
  // The long low western shelf has a ragged edge, with light under the high crown.
  for(const a of [
    [[-4.567,4.253,-.17], -4.804,4.232,.006,.344,.169,.306,13,0,.87,.19],
    [[-4.178,4.207,-.263],-4.432,4.312,-.492,.532,.251,.319,23,0,.91,.37],
    [[-3.862,4.235,-.39],-4.026,4.364,.179,.57,.245,.309,21,1,.94,.08],
    [[-3.468,4.24,-.492],-3.515,4.5,-.112,.472,.226,.511,24,0,1,.34],
    [[-3.818,4.9,-.878],-4.112,4.874,-.771,.542,.206,.465,23,0,.88,.36],
    [[-3.650,4.74,-.783],-3.793,4.99,-1.352,.414,.35,.45,19,1,.88],
    [[-2.798,4.589,-.98],-3.121,4.829,-.68,.442,.209,.398,17,0,.87,.19],
    [[-3.098,5.153,-1.322],-3.385,5.439,-.882,.632,.244,.326,22,0,.9,-.01],
    [[-3.413,5.55,-1.307],-3.835,5.684,-1.512,.443,.202,.372,14,1,.95,-.45],
    [[-3.373,5.489,-1.318],-3.184,5.775,-1.7,.596,.386,.473,27,1,1.02,-.08],
    [[-2.409,5.557,-1.27],-2.402,5.91,-1.994,.548,.35,.393,24,0,1],
    [[-1.964,5.227,-.34],-1.972,5.457,-.116,.51,.225,.361,25,0,.926,-.16],
    [[-2.06,5.102,-.428],-2.455,5.738,-.458,.485,.316,.41,22,1,1,.16],
    [[-2.826,5.794,-1.284],-2.916,5.971,-.727,.517,.222,.494,27,0,1.04,-.3],
    [[-3.028,6.138,-1.3],-3.117,6.272,-1.301,.443,.264,.411,19,1,.89,.29],
    [[-2.748,5.787,-1.29],-2.596,6.406,-1.284,.493,.316,.472,25,0,1,.38],
    [[-2.067,6.118,-1.285],-2.002,6.519,-1.406,.581,.341,.433,29,0,1,-.14],
    [[-2.157,5.989,-1.36],-2.05,6.164,-.763,.674,.331,.32,31,1,.96,-.1],
    [[-1.551,6.114,-1.329],-1.57,6.379,-1.661,.434,.264,.481,24,0,.99,-.19],
    [[-1.478,6.135,-1.319],-1.581,6.101,-.785,.361,.22,.352,21,0,.92,-.28],
    [[-1.534,5.746,-1.748],-1.536,5.981,-1.245,.262,.174,.342,11,1,.76,-.32],
    [[-1.353,5.983,-1.89],-1.357,6.246,-1.964,.417,.251,.374,21,0,.88,-.16],
    [[-1.53,5.38,-1.71],-1.358,5.755,-2.127,.446,.217,.439,17,1,.856,.14]
  ])pad(...a)

  // Near, middle and far sprays at different pitches overlap in projection.
  // The rightmost branches rise behind the ridge of the roof.
  for(const a of [
    [[-4.837,4.164,-.116],-5.065,4.048,.046,.35,.254,.337,13,0,.863,.61],
    [[-4.222,4.19,-.27],-4.773,4.397,-.183,.428,.288,.392,16,1,.934,.58],
    [[-3.399,4.373,-.39],-3.635,4.552,.363,.453,.303,.367,14,0,.925,-.24],
    [[-3.805,4.877,-.877],-3.957,4.913,-.163,.354,.302,.295,16,1,.95,.56],
    [[-3.41,5.54,-1.3],-3.971,5.439,-1.003,.586,.349,.456,21,0,.97,.54],
    [[-3.41,5.54,-1.3],-3.713,5.797,-.63,.552,.337,.535,19,0,.918,.45],
    [[-2.527,4.763,-.864],-2.936,4.962,.048,.411,.311,.418,14,1,.89,.44],
    [[-2.607,4.543,-.845],-2.771,4.32,-1.783,.538,.341,.45,18,0,1,.57],
    [[-2.009,5.31,-1.404],-1.875,5.714,-1.29,.49,.454,.49,20,1,1,.36],
    [[-1.357,5.982,-1.886],-1.222,6.104,-1.882,.396,.267,.491,21,0,.962,.46],
    [[-1.255,6.164,-1.449],-.778,6.57,-1.718,.608,.287,.456,23,0,.969,-.42],
    [[-2.214,5.911,-1.406],-2.527,6.084,-.496,.57,.402,.493,18,0,1,.38]
  ])pad(...a)

  // Companion trees sit down-slope. The eastern one opens like a fan. The western shrub
  // leans over the shore but stays behind the pierced scholar's rock.
  function companion(x,z,size,side,low,pal){
    const y=env.ground(x,z)
    const p=(i,j,k)=>[x+i*size*side,y+j*size*(low ? .76:1),z+k*size]
    const axis=[[0,-.081,0],[.058,.28,.067],[.227,.606,.12],[.179,.947,.025],[.295,1.247,-.036],[.694,1.55,-.083],[.862,1.8,-.111]]
    roots(x,y,z,.392*size,6)
    collect=true
    bough(axis.map(a=>p(...a)),[.16,.099,.084,.067,.047,.029,.009].map(n=>n*size),10,21,.77)
    bough([p(.214,.65,.113),p(-.18,.865,.06),p(-.34,1.149,.127),p(-.685,1.359,.224)],[.068,.048,.033,.008].map(n=>n*size),8,11)
    bough([p(.174,.91,.041),p(.428,1.02,.34),p(.767,1.236,.484),p(1.139,1.38,.417)],[.049,.034,.023,.006].map(n=>n*size),7,10)
    bough([p(.338,1.276,-.06),p(.029,1.468,-.179),p(-.115,1.716,-.249),p(-.024,1.859,-.356)],[.043,.025,.019,.003].map(n=>n*size),7,12)
    collect=false
    const pads=low?[
      [1,.64,.702,.337],[2,.316,.933,-.25],[2,-.165,.942,.315],[3,-.623,1.303,.186],[4,-.415,1.591,-.33],[4,.101,1.726,-.192],[4,.176,1.475,.423],[5,.745,1.669,-.296],[5,.991,1.495,.342]
    ]:[
      [1,-.387,.77,.32],[2,.629,.852,-.222],[3,-.71,1.374,.159],[3,-.34,1.234,.472],[4,.076,1.363,-.533],[4,-.134,1.81,-.303],[4,.58,1.21,.492],[5,1.023,1.438,.357],[5,.548,1.603,-.08],[6,.781,1.86,-.184]
    ]
    for(const [i,a,b,c] of pads)pad(p(...axis[i]),...p(a,b,c),range(.309,.478)*size,range(.216,.34)*size,range(.304,.422)*size,low?12:14,r()<.38?0:pal,.719*size,range(-.41,.36))
  }
  companion(4.59,-.55,1.006,1,false,1)
  companion(-4.225,-1.33,.932,-1,true,2)
  // Carved ropes of bark track the changing frame of each bough. At the ends
  // their centre line dives under the main surface to seal the join.
  function flutes(curve,n,maxWidth){
    const rows=curve.frames
    const last=rows.length-1,m=rows[0].ring.length-1
    for(let j=0;j<n;j++) {
      const start=Math.floor(range(0,.62)*last)
      const end=Math.min(last,start+Math.round(range(.25,.55)*last))
      const path=[],widths=[]
      const w=range(.39,1.)*maxWidth, phase=range(0,tau),k=(j+.3*r())*m/n
      for(let i=start;i<=end;i+=2){
        const f=(i-start)/(end-start)
        const {p,ring}=rows[i]
        const a=k+m*(1+.015*sin(7*f+phase)+.023*sin(3*f+phase))
        const low=Math.floor(a)
        const q=ring[low%m].clone().lerp(ring[(low+1)%m],a-low)
        const taper=Math.pow(Math.max(.01,sin(Math.PI*f)),.65)
        const radius=Math.min(q.distanceTo(p)*.185,w)
        q.lerp(p,(1.-taper*.81)*radius/q.distanceTo(p))
        path.push(q); widths.push(radius*taper)
      }
      bough(path,widths,5,Math.max(5,path.length),range(.71,1.08))
    }
  }
  flutes(trunk,22,.039)
  flutes(west,7,.024)

  // Living spurs push out from old pruning cuts, breaking up the crown's edge.
  const spurs=[
    [[-2.501,4.77,-.88],-2.152,4.986,-.532,.295,.155,.304,10,1,.74,-.44],
    [[-2.682,4.151,-.581],-3.067,4.247,.274,.386,.141,.259,10,0,.85,.36],
    [[-4.139,4.192,-.275],-4.387,4.557,.184,.312,.177,.36,9,0,.76,.45],
    [[-1.516,6.111,-1.34],-1.593,6.397,-.345,.339,.175,.317,12,0,.843,.08],
    [[-2.236,5.93,-1.4],-2.156,6.29,.202,.445,.192,.288,13,1,.87,.34],
    [[-3.335,5.534,-1.264],-3.318,5.629,.054,.426,.201,.333,14,0,.936,-.179],
    [[-3.651,4.24,-.4],-3.701,4.228,.038,.187,.106,.181,7,1,.657,-.22],
    [[-2.723,4.126,-.6],-2.844,4.398,-.125,.269,.137,.227,9,1,.674,.27],
    [[-2.394,4.948,-.721],-2.8,5.166,-.33,.197,.156,.332,8,0,.734,.47],
    [[-1.577,5.35,-1.67],-1.656,5.544,-1.351,.227,.106,.23,7,0,.702,-.42],
    [[-2.573,5.661,-1.26],-2.57,5.997,-.104,.278,.121,.212,8,0,.69,.49],
    [[-1.758,6.047,-1.347],-1.785,6.447,-.422,.269,.214,.24,9,0,.692,.13],
    [[-4.334,4.212,-.243],-4.598,4.269,.378,.293,.138,.231,7,0,.705,-.59]
  ]
  for(const a of spurs)pad(...a)

  // The windward edge divides into a long trailing spur and a higher
  // shoulder, with clear sky between the lowest and middle branches.
  collect=true
  bough([[-3.396,5.528,-1.294],[-3.742,5.553,-1.127],[-4.011,5.691,-1.159],[-4.283,5.721,-1.468]],[.064,.051,.032,.007],9,14)
  bough([[-4.489,4.257,-.206],[-4.616,4.123,.007],[-4.711,3.968,.132],[-4.92,3.944,.278]],[.052,.034,.021,.004],8,10)
  collect=false
  for(const a of [
    [[-3.747,5.565,-1.136],-4.051,5.763,-.927,.656,.476,.542,20,0,.962,-.64],
    [[-4.278,5.717,-1.455],-4.582,5.367,-1.246,.537,.371,.447,15,0,.919,.38],
    [[-3.195,6.26,-1.116],-3.549,6.264,-1.206,.617,.344,.49,22,0,.984,.54],
    [[-3.379,5.55,-1.277],-3.343,5.986,-.305,.407,.347,.44,11,1,.937,.15],
    [[-4.751,3.964,.165],-4.493,4.043,.21,.497,.263,.427,14,0,.924,.41],
    [[-4.915,3.943,.272],-4.984,3.986,.348,.374,.19,.412,10,1,.827,.46],
    [[-3.716,4.228,-.432],-3.479,4.215,.034,.34,.217,.394,9,0,.793,-.32],
    [[-2.431,4.813,-.787],-2.26,5.188,.006,.328,.198,.315,8,0,.762,.42],
  ])pad(...a)

  // A few curled moss fans nest in actual clefts of the lower stem. Sample
  // the face itself, rather than a cylinder around the nominal trunk.
  for(const [row,az] of [[9,.55],[10,.87],[11,1.26],[12,1.34],[16,2.27],[24,2.24],[27,1.93],[30,.93]]){
    const section=trunk.frames[row],direction=radial(az)
    const index=section.ring.slice(0,-1).reduce((best,p,i)=>
      p.dot(direction)>section.ring[best].dot(direction)?i:best,0)
    const left=section.ring[index],right=section.ring[(index+1)%36]
    phaseAtBase=az
    for(let j=0;j<4;j++){
      const p=left.clone().lerp(right,(j+r())*.25).addScaledVector(direction,-.003)
      const fresh=palettes[2][2].clone().multiplyScalar(range(.39,.794))
      for(let k=0;k<5;k++){
        const axis=radial(az+range(-1.08,1.08)).addScaledVector(U,range(-.2,1.64)).normalize()
        blade(p,axis,range(.021,.058),U,fresh,0,.31)
      }
    }
  }
  // A warm face on the inner trunk supports small drooping fern fronds.
  // Their root and central rib follow a true ring on the wood.
  for(const [row,az] of [[8,1.04],[12,.93],[17,2.16],[20,2.34],[24,1.17],[28,1.82],[34,1.51]]){
    const arc=trunk.frames[row],dir=radial(az)
    const toe=arc.ring.reduce((a,p)=>p.dot(dir)>a.dot(dir)?p:a).clone().addScaledVector(dir,-.008)
    for(let f=0;f<4;f++){
      const a=az+range(-1.05,1.05)
      const stretch=range(.069,.179)
      const axis=radial(a)
      const b=toe.clone().addScaledVector(axis,.37*stretch).addScaledVector(U,.54*stretch)
      const q=toe.clone().addScaledVector(axis,stretch).addScaledVector(U,stretch*range(-.41,.39))
      phaseAtBase=a
      twig(toe,b,.003,.002,0,.099);twig(b,q,.002,.00079,.099,.21)
      for(let i=0;i<9;i++){
        const k=i*.109
        const origin=k<.42?toe.clone().lerp(b,k/.42):b.clone().lerp(q,(k-.42)/.58)
        const fresh=palettes[2][1].clone().lerp(palettes[2][3],k*.46+.13)
        const sprout=radial(a+(i%2?1:-1)*(.83-.36*k)).addScaledVector(U,.22-k*.56).normalize()
        blade(origin,sprout,(.31-.206*k)*stretch,U,fresh,k*.19,.18)
      }
    }
  }
  // Tiny shoots in the sheltered forks retain the negative space under the crown.
  for(const a of [
    [[-2.687,3.72,-.34],-2.932,3.812,-.031,.184,.117,.152,5,0,.566,-.41],
    [[-1.971,5.233,-.344],-2.086,5.273,-.014,.198,.15,.142,4,0,.644,.44],
    [[-2.689,4.121,-.6],-2.733,4.268,-.137,.205,.147,.152,4,1,.592,-.38]
  ])pad(...a)

  // Cambium curls over two old pruning wounds. The lip follows the
  // local grain and sinks below the bark before its outer edge.
  for(const [row,az,size] of [[22,1.28,.073],[34,2.14,.055]]){
    const arc=trunk.frames[row],dir=radial(az)
    const base=arc.ring.reduce((a,p)=>p.dot(dir)>a.dot(dir)?p:a)
    const n=base.clone().sub(arc.p).normalize()
    const along=trunk.frames[row+1].p.clone().sub(trunk.frames[row-1].p).normalize()
    const side=along.clone().cross(n).normalize()
    let prev
    for(const [w,h,tint,bias] of [[.002,.12,0x291d19,0],[.23,.131,0x44352c,-.15],[.34,.22,0x653e24,-.72],[.48,.372,0x90775f,-.39],[.59,.34,0x705d4c,.19],[.84,.115,0x736054,.37],[1.17,-.64,0x756457,.52]]){
      const strip=[]
      for(let i=0;i<=16;i++){
        const angle=tau*i/16, x=cos(angle),y=sin(angle),swirl=.098*sin(3*angle+az)+.063*sin(5*angle)
        const u=(x*(1+swirl)-.14*y*y-.097*y)*w,v=y*(1+.26*swirl)*w*(1.25+w*.49)
        const p=base.clone().addScaledVector(n,(h+swirl*.295)*size).addScaledVector(side,u*size).addScaledVector(along,v*size)
        const norm=n.clone().addScaledVector(side,x*bias).addScaledVector(along,y*bias*.78).normalize()
        strip.push(bark.vertex(p,norm,color(tint),u*size,v*size,1.2))
        if(i&&prev){
          bark.face(prev[i-1],strip[i-1],strip[i]);bark.face(prev[i-1],strip[i],prev[i])
        }
      }
      prev=strip
    }
  }
  // Upward-twisting basal ridges sampled from the same profile.
  for(const k of [30,25,20,15]){
    const path=[],radii=[]
    for(let j=0;j<=10;j++){
      const row=5+2*j,arc=trunk.frames[row],q=arc.ring[(k+Math.floor(.38*j))%36].clone()
      const peak=sin(j*.314159)
      q.lerp(arc.p,.04+.18*(1.-peak))
      path.push(q);radii.push((.085+.012*sin(k))*(1.-.049*j)*peak+.002)
    }
    bough(path,radii,7,16,.91)
  }

  const uniforms={pineClock:{value:0},pineWind:{value:.35},pineNight:{value:0},pineLit:{value:0}}
  const vary=`uniform float pineNight,pineLit,pineClock,pineWind;
  varying float pineHeight;
  varying vec2 pineUV;
  varying vec3 pineLoc;`
  function hook(mat,which){
    mat.customProgramCacheKey=()=>'moonpine-25-'+which
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,uniforms)
      const displacement=which===0?'':`
      // A whole spray shares its phase. A leaf base then follows exactly
      // the interpolated bend of the twig, even during the strongest gust.
      float swell=sin(pineClock*1.36+position.x*.94-position.z*.53-position.y*.26);
      float gust=.53+.47*sin(.796*pineClock+position.x*.388+position.z*.287);
      float wave=(.89+.35*gust)*(.47*sin(pineClock*1.81+twigPhase)+.284*sin(3.69*pineClock-.75*twigPhase)+.92*swell);
      float ripple=uv.x*sin(pineClock*6.42+position.x*13.7-position.y*8.11+position.z*5.92);
      transformed+=(pineWind+.105)*(sway*vec3(.082*wave+.015,.023*wave,.043*wave)+.011*ripple*vec3(-.31,1.,.59));
      `
      shader.vertexShader='attribute float sway;attribute float twigPhase;\n'+vary+'\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n pineUV=uv;pineLoc=position;pineHeight=sway;\n'+displacement)
      if(which===3)return
      let pattern=''
      if(which===0)pattern=`
        vec2 q=pineUV*vec2(.9,1.1);
        float rough=pineNoise(pineLoc*vec3(10.,8.,10.));
        float granule=pineNoise(pineLoc*29.+5.12);
        float hair=pineNoise(pineLoc*98.+7.24);
        float filterFine=1.-smoothstep(.01,.03,length(fwidth(pineLoc)));
        hair=mix(.5,hair,filterFine);
        float a=q.x+.052*sin(q.y*3.29+q.x*4.)+.017*sin(q.x*19.-q.y*7.)+.021*rough+.008*granule;
        float rib=sin(a*96.+.93*sin(q.y*14.+4.*q.x));
        float groove=smoothstep(.35,.972,sin(a*53.-q.y*2.15+rib*.55));
        float fine=sin(a*284.+q.y*3.+.69*cos(a*70.+q.y*14.));
        float fade=1.-smoothstep(.24,1.2,fwidth(q.x)*22.);
        float knots=sin(q.y*27.+2.*sin(q.x*71.))*sin(a*70.-q.y*24.);
        diffuseColor.rgb*=1.+fade*(.148*rib-.23*groove+.123*fine+.094*knots)+.21*(granule+hair-1.);
        float dampSoil=1.-smoothstep(.06,1.032,pineHeight+.13*rough);
        float creases=smoothstep(.62,.92,cos(a*117.+.62*rib+rough*5.19+granule))*(.45+.55*rough);
        diffuseColor.rgb*=1.-.295*creases*fade;
        float treePatch=pineNoise(pineLoc*4.03);
        float stain=.49*treePatch+.24*rough+.17*granule+.1*hair;
        float moss=smoothstep(.652,.789,stain+.219*dampSoil+.061*groove);
        vec3 fern=mix(vec3(.041,.067,.023),vec3(.172,.243,.078),clamp(hair*.61+.88*granule-.312,0.,1.));
        diffuseColor.rgb=mix(diffuseColor.rgb,fern,.9*moss);
        float scale=smoothstep(.726,.821,.55*granule+.32*hair+.28*treePatch);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.333,.169),.49*scale);
        diffuseColor.rgb*=.57+.43*smoothstep(-.047,.23,pineHeight);
        float barkRelief=fade*(.12*rib-.65*groove+.3*fine-.33*creases)+.81*granule+hair*.88+moss;
      `
      if(which===2)pattern=`
        float mid=(1.-smoothstep(.06,.175,abs(pineUV.y)))*(1.-smoothstep(.08,.41,fwidth(pineUV.y)));
        float shade=sin(pineLoc.x*4.14+pineLoc.z*1.57+sin(pineLoc.y*8.27))*.163+.106*sin(6.86*pineLoc.y-.91*pineLoc.x);
        float shimmer=.108*sin(13.*pineLoc.x+5.3*pineLoc.y+pineClock*1.65);
        float filtered=1.-smoothstep(.06,.314,fwidth(pineUV.x));
        float ribs=sin(36.*(pineUV.x-.211*abs(pineUV.y)));
        float tip=smoothstep(.71,.99,pineUV.x);
        diffuseColor.rgb*=.914+.116*tip+.08*ribs*filtered;
        diffuseColor.rgb+=vec3(.032,.037,.008)*mid*filtered;
        diffuseColor.rgb*=.935+.15*mid+shimmer*pineWind+shade;
        diffuseColor.rgb*=mix(vec3(1.),vec3(1.12,1.09,1.11),pineNight);
      `
      shader.fragmentShader=vary+'\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+pattern)
      if(which===0){
        shader.fragmentShader=`
         float pineHash(vec3 p){
           p=fract(p*vec3(.1031,.1030,.0973));
           p+=dot(p,p.yxz+33.33);
           return fract((p.x+p.y)*p.z);
         }
         float pineNoise(vec3 v){
           vec3 p=floor(v), f=fract(v);
           f=f*f*(3.-2.*f);
           vec2 s=vec2(0.,1.);
           vec2 lo=mix(vec2(pineHash(p),pineHash(p+s.sst)),vec2(pineHash(p+s.tss),pineHash(p+s.tst)),f.x);
           vec2 hi=mix(vec2(pineHash(p+s.sts),pineHash(p+s.stt)),vec2(pineHash(p+s.tts),pineHash(p+1.)),f.x);
           vec2 v2=mix(lo,hi,f.y);
           return mix(v2.x,v2.y,f.z);
         }
        `+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
          #include <normal_fragment_maps>
          // Resolve the change of bark height in screen space at the current pixel size.
          vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
          vec3 tx=cross(dy,normal), ty=cross(normal,dx);
          float det=dot(dx,tx);
          vec3 slope=tx*dFdx(barkRelief)+ty*dFdy(barkRelief);
          normal=normalize(normal-.0024*sign(det)*slope/max(abs(det),1e-6));
        `)
      }
      if(which===2)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        // A broad transmission term preserves detail on the underside
        // and reduces sparkle when a blade is only a few pixels wide.
        float distant=smoothstep(7.,20.,length(vViewPosition));
        vec3 softLight=mix(vec3(.76,.82,.79),vec3(.24,.36,.59),pineNight);
        outgoingLight=mix(outgoingLight,diffuseColor.rgb*softLight,.09+.21*distant);
        // Light filtering through the upper leaves, warm bounce below.
        vec3 key=normalize(vec3(-6.,9.,4.));
        vec3 keyInView=(viewMatrix*vec4(key,0.)).xyz;
        #if NUM_DIR_LIGHTS > 0
          keyInView=directionalLights[0].direction;
        #endif
        float back=pow(max(0.,dot(normalize(vViewPosition),-keyInView)),2.);
        float bud=smoothstep(.10,.34,diffuseColor.g);
        float edge=.42+.58*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
        vec3 skyTint=mix(vec3(.99,.84,.479),vec3(.39,.612,1.),pineNight);
        outgoingLight+=skyTint*diffuseColor.rgb*bud*edge*(.269+.62*back+.092*tip);
        vec3 stoveDelta=pineLoc-vec3(-1.17,3.79,.095);
        float bounce=.6*exp(-.808*dot(stoveDelta,stoveDelta))*pineNight;
        outgoingLight+=vec3(1.,.319,.07)*bounce*(.312+pineLit*.73)*(.15+diffuseColor.g);
        float lumin=dot(outgoingLight,vec3(.23,.62,.15));
        float moon=pineNight*(.259+.073*sin(pineLoc.x*3.6+pineLoc.y*2.8));
        outgoingLight=mix(outgoingLight,vec3(lumin*.825,lumin,lumin*1.21),moon);
        #include <opaque_fragment>
      `).replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        totalEmissiveRadiance+=diffuseColor.rgb*mix(vec3(.038,.073,.046),vec3(.044,.064,.096),pineNight);
      `)
      if(which===0)shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        totalEmissiveRadiance+=diffuseColor.rgb*pineNight*vec3(.108,.145,.242);
        vec3 delta=pineLoc-vec3(-1.25,3.38,.04);
        totalEmissiveRadiance+=(.41+pineLit*.72)*pineNight*exp(-dot(delta,delta)*.679)*diffuseColor.rgb*vec3(.68,.402,.165);
      `)
    }
    return mat
  }
  const barkMat=hook(new T.MeshStandardMaterial({vertexColors:true,roughness:.88}),0)
  const branchMat=hook(new T.MeshLambertMaterial({vertexColors:true}),1)
  const bladeMat=hook(new T.MeshStandardMaterial({vertexColors:true,roughness:.776,side:T.DoubleSide}),2)
  bark.finish(barkMat,'盘根')
  twigs.finish(branchMat,'风枝',false)
  const foliage=leaves.finish(bladeMat,'细叶')
  foliage.customDepthMaterial=hook(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide}),3)
  return {update(t,night,wind,lit){
    uniforms.pineClock.value=t
    uniforms.pineNight.value=night
    uniforms.pineWind.value=wind
    uniforms.pineLit.value=lit
  }}
}
