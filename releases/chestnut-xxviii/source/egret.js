function whiteHeron(){
 const v=branch(scene),torso=branch(v),chest=branch(torso),neck=branch(chest),skull=branch(neck),legs=branch(torso)
 const white=0xfffcf3,milk=0xd7e4e9,lilac=0x99b4cf,snow=0xf1f5fc,dark=0x333038,beak=0xfdbd4b
 const b=new Shapes(),tint=C(white)
 const tintFeather=(pt,n)=>C(0xc0d2de).lerp(tint,soft(-.85,.38,n.y))
 b.egg(V(0,.0,-.046),V(.163,.174,.327),tintFeather,[-.25,0,0],23)
 b.egg(V(0,.046,.124),V(.144,.173,.171),tintFeather,null,16)
 for(let i=-4;i<=4;i++)b.egg(V(i*.022,.049,-.335),V(.037,.025,.203-.041*abs(i*.25)),i%2?snow:milk,[.164,-i*.054,.0])
 b.done(chest)
 b.bend([V(0,.021,.14),V(0,.132,.242),V(0,.225,.19),V(0,.346,.033),V(0,.483,.041),V(0,.545,.128)],.063,tintFeather,24,10)
 b.egg(V(0,.075,.177),V(.108,.124,.115),milk,null,22)
 b.bend([V(0,.069,.162),V(0,.114,.229),V(0,.191,.236),V(0,.249,.171)],.067,tintFeather,21,12)
 b.done(neck)
 skull.position.set(0,.549,.14)
 b.egg(V(0,.009,.032),V(.092,.092,.134),tintFeather,null,21)
 for(let j=0;j<5;j++)b.egg(V(.012*j-.024,.036,-.114),V(.01,.012,.112-.013*abs(2-j)),snow,[-.21+j*.037,.039*(j-2),0],10)
 for(let dir of [-1,1]){
  const d=V(dir*.028,-.011,.084)
  b.tri(d,V(0,.031,.117),V(0,-.014,.453),beak)
  b.tri(d,V(0,-.048,.111),V(0,-.014,.453),0xde8537)
  b.bar(d,V(0,-.013,.451),.0018,dark,5)
  b.egg(V(.073*dir,.018,.09),V(.019,.031,.044),0xfad24a)
  b.egg(V(.083*dir,.021,.091),V(.016,.024,.023),0x18222d)
  b.egg(V(.096*dir,.029,.094),V(.005,.006,.006),0xffffff)
 }
 b.done(skull,lacquer)
 const wing=[],tucked=branch(chest)
 // Flight feathers rest against the flanks, their long vanes meeting above the tail.
 const feather=new Shapes(),quill=new Shapes(),roll=rng(5329)
 for(const dir of [-1,1]){
    feather.egg(V(dir*.104,.018,-.098),V(.082,.135,.292),tintFeather,[-.212,0,0],26)
    for(let j=0;j<5;j++){
       const x0=.104-j*.008
       feather.egg(V(dir*x0,.071-j*.021,-.279),V(.043,.027,.242-j*.012),j%2?milk:snow,[-.231+j*.048,dir*(.166+j*.018),dir*.132],16)
    }
    for(let row=0;row<4;row++){
       const count=7+row
       for(let j=0;j<count;j++){
         let u=j/(count-1),a=PI*u
         const x=dir*(.101+(.065-.01*row)*sin(a)),h=.124-.2*u-.011*row
         const z=.029-row*.073
         let l=.056+.052*sin(a)+.017*row
         const hue=C(0xc0d3df).lerp(C(0xfffef9),.31+.37*(1-u)+roll()*.28)
         feather.egg(V(x,h,z),V(.028,.028,l),hue,[-.17+.23*sin(a),dir*(.103+.071*row),0],13)
       }
    }
    for(let j=0;j<18;j++){
       const v=j/17,base=V(dir*(.032+.045*v),.084+.056*v,.154)
       quill.bend([base,V(dir*(.097+.025*v),.025+.044*v,.28-.047*v),V(dir*(.09+.013*v),-.101+.039*v,.303-.045*v)],.0023+roll()*.0035,v>.5?snow:milk,9,4)
    }
    quill.done(chest)
    for(let j=0;j<3;j++){
       const base=V(dir*(.017+.007*j),.064,-.028)
       quill.bend([base,V(dir*(.026+.008*j),.091-.012*j,-.108),V(dir*(.036+.01*j),.077-.013*j,-.174),V(dir*(.043+.009*j),.027-.017*j,-.269+.028*j)],.0038-j*.0005,milk,14,5)
    }
    quill.done(skull)
    feather.done(tucked)
 }
 for(let side of [-1,1]){
  let p=V(side*.059,-.092,-.027),joint=V(side*.069,-.264,-.104),ankle=V(side*.071,-.525,.013)
  b.bar(p,joint,.019,0x3b3940);b.bar(joint,ankle,.012,dark);b.egg(joint,V(.017,.021,.022),0x262d35)
  for(let j=-1;j<2;j++)b.bar(ankle,ankle.clone().add(V(j*.06,-.005,.091)),.0083,0xc39938,6)
  b.bar(ankle,ankle.clone().add(V(.006,-.005,-.042)),.008,0xb38534,6)
  b.done(legs)
  let a=branch(torso,V(side*.091,.063,.011)),hand=branch(a,V(side*.459,.02,-.022))
  b.egg(V(side*.231,0,-.043),V(.281,.063,.16),tintFeather,[0,.02,0],17)
  for(let i=0;i<11;i++){
    const u=i/10
    b.egg(V(side*(.074+u*.393),.002,-.163),V(.053,.023,.199-.044*u),i%2?white:milk,[.14,side*(.237-.137*u),.0],10)
    b.egg(V(side*(.051+.371*u),.034,-.043),V(.041,.03,.15),snow,[.033,.15*side,0],9)
  }
  b.done(a)
  b.egg(V(side*.121,.013,-.016),V(.22,.043,.14),tintFeather,[0,.113*side,0],15)
  for(let i=0;i<10;i++){
    const u=i/9,alpha=(.32+1.129*u)*side
    b.egg(V(side*(.055+.24*sqrt(u)),.02-i*.004,-.13+u*.155),V(.041,.013,.195+.191*u),i>8?lilac:i%2?milk:white,[.084,-alpha,.0],11)
  }
  b.done(hand)
  wing.push({a,hand,side})
 }
 const perch=V(-3.47,.92,2.48),cast=fadeShadow(scene,V(-3.47,.923,2.48),.84,.68,.78)
 const arc=new T.CatmullRomCurve3([perch.clone().addScaledVector(up,.53),V(-3.4,2.82,3.79),V(-1.78,2.63,5.23),V(1.44,1.85,5.78),V(4.28,2.65,4.97),V(5.79,3.99,1.62),V(4.68,5.68,-1.75),V(1.46,6.927,-3.87),V(-3.28,7.35,-4.),V(-6.83,5.44,-2.49),V(-6.33,3.76,1.49),V(-4.77,2.72,2.28),perch.clone().addScaledVector(up,.53)])
 let last=0
 function update(t,flight,look){
  const u=clamp(flight/9.31),ext=soft(.0,.54,flight)*(1-soft(8.84,9.31,flight))
  let fat=1-ext
  let f=sin(21.94*flight)+.125*sin(21.94*flight*2)
  let push=1-.893*soft(.31,.36,u)*(1-soft(.67,.77,u))
  let here=arc.getPointAt(u),ahead=arc.getTangentAt(u)
  v.position.copy(here)
  let facing=atan2(ahead.x,ahead.z)
  const normalYaw=.726+.233*cos(.74*t)
  v.rotation.y=normalYaw+atan2(sin(facing-normalYaw),cos(facing-normalYaw))*ext
  const tilt=asinSafe(ahead.y)
  torso.rotation.x=-ext*(tilt*.61+.04)+.012*f*ext-.013*sin(2*t)
  torso.rotation.z=sin(u*8.1)*-.184*ext
  torso.position.y=(.042*f*push+.061*sin(4.*t))*ext
  tucked.visible=ext<.66;tucked.scale.set(1-.53*ext,1-.45*ext,1-.45*ext)
  for(const w of wing){
    w.a.visible=ext>.045
    w.a.rotation.set(-.089,w.side*1.172*fat,w.side*((.194+.74*f*push)*ext-.38*fat),'YXZ')
    w.hand.rotation.set(.164*ext,w.side*(-1.505*fat+.087*ext),w.side*ext*(-.34+.57*cos(21.94*flight-.21)*push),'YXZ')
    w.a.scale.set(.19+.81*ext,.87,.55+ext*.447)
    w.a.position.x=w.side*(.11+.031*fat)
  }
  const tBow=exp(-1*(((t%6.4)-2.9)*3.)**2)
  neck.rotation.x=fat*(.176+.57*tBow)+ext*.898
  neck.rotation.y=fat*clamp(look*.043,-.25,.25)
  skull.rotation.x=-neck.rotation.x+.09+.31*tBow*fat
  legs.rotation.x=ext*1.45
  cast.visible=ext<.77
  return {at:v.position,ext}
 }
 function asinSafe(x){return Math.asin(clamp(x,-1,1))}
 return {update,node:v,perch}
}
