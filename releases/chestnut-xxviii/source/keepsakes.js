// Little souvenirs of the garden. All dimensions are in room.cjs space,
// then baked to one vertex-coloured mesh per movable piece of furniture.
function makeKeepsakes(){
 const {sin,cos,PI:pi}=Math, tau=2*pi
 const flax='#ffdc93',milk='#fff4d5',white='#fff9ed',gold='#eda639',ochre='#ba692b',teal='#23646a',leaf='#619851',mint='#9bd9aa',jade='#258876',blue='#599eaf',pink='#fa8877',berry='#cb4332',ink='#39303c',wood='#9c5331',nut='#6a4035',honey='#f4bb70'
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.79})
 let points=[],normals=[],shades=[],indices=[]
 const frame=new T.Matrix4(),temp=new T.Matrix4(),xyz=vec(),unit=vec(1,1,1),rot=new T.Quaternion(),euler=new T.Euler(),origin=vec(),nmat=new T.Matrix3()
 const turn=(r)=>rot.setFromEuler(euler.set(...r))
 const local=(p,r,fn)=>{
   const old=frame.clone()
   frame.multiply(temp.compose(origin.set(...p),turn(r),unit));fn();frame.copy(old)
 }
 const round=new T.SphereGeometry(.5,10,7),small=new T.SphereGeometry(.5,7,4),cube=new T.BoxGeometry()
 const add=(geom,c,p=[0,0,0],r=[0,0,0],size=[1,1,1])=>{
   temp.compose(origin.set(...p),r.isQuaternion?r:turn(r),xyz.set(...size)).premultiply(frame)
   nmat.getNormalMatrix(temp)
   const base=points.length/3,tint=color(c),a=geom.attributes
   for(let i=0;i<a.position.count;i++){
     xyz.fromBufferAttribute(a.position,i).applyMatrix4(temp);points.push(xyz.x,xyz.y,xyz.z)
     xyz.fromBufferAttribute(a.normal,i).applyNormalMatrix(nmat);normals.push(xyz.x,xyz.y,xyz.z)
     shades.push(tint.r,tint.g,tint.b)
   }
   if(geom.index)for(const id of geom.index.array)indices.push(base+id)
   else for(let i=0;i<a.position.count;i++)indices.push(base+i)
 }
 function batch(name,fn){
   fn()
   const parent=name?groups['move_'+name]:scene,g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(points,3))
   g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
   g.setAttribute('color',new T.Float32BufferAttribute(shades,3))
   g.setIndex(indices)
   const mesh=new T.Mesh(g,material)
   mesh.name='keepsakes_'+(name||'gallery')
   if(name){
     mesh.position.copy(parent.userData.home).negate()
     // Hits on the flowers and radio select the same piece as their support.
     mesh.userData.tag=parent.name
     pickable.push(mesh)
   }
   mesh.castShadow=mesh.receiveShadow=true
   parent.add(mesh)
   points=[];normals=[];shades=[];indices=[]
 }
 const oval=(c,x,y,z,w,h=w,d=w,r)=>add(Math.max(w,h,d)>.054?round:small,c,[x,y,z],r,[w,h,d])
 const box=(c,x,y,z,w,h,d,b=0,r)=>b?add(fillet([w,h,d],b),c,[x,y,z],r):add(cube,c,[x,y,z],r,[w,h,d])
 const disk=(c,x,y,z,w,h,r,n=20)=>add(new T.CylinderGeometry(w/2,w/2,h,n),c,[x,y,z],r)
 const face=[pi/2,0,0]
 const line=(c,d,p,q)=>{
   const a=vec(...p),b=vec(...q),h=a.distanceTo(b),o=a.clone().lerp(b,.5)
   add(new T.CylinderGeometry(d/2,d/2,h,7),c,o.toArray(),rot.setFromUnitVectors(vec(0,1,0),b.sub(a).normalize()))
 }
 const cord=(c,d,pts,n=12,closed=false)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>vec(...p)),closed),n,d/2,5,closed),c)
 const ring=(c,x,y,z,r,d,rx=0)=>add(new T.TorusGeometry(r,d/2,6,32),c,[x,y,z],[rx,0,0])
 const circle=(n,fn)=>Array.from({length:n},(_,i)=>fn(i*tau/n,i))
 function bloom(x,y,z,r,c=milk,core=gold,count=6){
   circle(count,a=>oval(c,x+sin(a)*r*.59,y+cos(a)*r*.59,z,.56*r,.93*r,.35*r,[0,0,-a]))
   oval(core,x,y,z+.13*r,.83*r,.83*r,.49*r)
 }
 function sprig(x,y,z,r,c,lean){
   oval(c,x,y,z,.41*r,r,.21*r,[0,0,lean])
 }
 // A sprig and two daisy blossoms carved into the back of the chair.
 batch('chair',()=>{
   local([.07,.867,-.702],[0,0,0],()=>{
     box(nut,0,0,0,.534,.156,.016,.04)
     box(teal,0,0,.007,.519,.14,.014,.036)
     for(const s of [-1,1]){
       cord(mint,.006,[[0,-.022,.016],[s*.08,.011,.016],[s*.164,-.008,.016],[s*.216,.025,.016]])
       for(const [u,v,w] of [[.065,.025,.9],[.106,-.018,2.21],[.15,.016,.8],[.203,-.017,2.1]])sprig(u*s,v,.019,.054,u>.15?mint:flax,-w*s)
       bloom(.219*s,.027,.021,.026,pink)
       oval(ochre,.231*s,.149,.003,.025,.025,.009)
       for(const y of [.119,.262])disk(gold,s*.232,-y,-.04,.048,.013)
     }
     bloom(0,0,.019,.069,white,gold,8)
   })
 })
 // Daisies grow down a quilted valance. The gaps align with the existing tapes.
 batch('bed',()=>{
   const x=-2.087
   for(const s of [1,-1])local([x+s*.84,.62,1.244],[0,s*pi/2,0],()=>{
     const coords=[[-.73,.044,.002],[.73,.044,.002]]
     line(flax,.014,...coords)
     for(const t of [-1,1])cord(flax,.011,[[.73*t,.044,.002],[.748*t,.041,.002],[.748*t,.02,.004],[.73*t,.018,.006]],8)
     line(milk,.009,...coords.map(([u])=>[u,.018,.006]))
     for(let j=-2;j<=2;j++){
       const u=.337*j
       disk(ochre,u,-.068,.014,.036,.02,face,12)
       oval(ochre,u,-.068,.025,.053,.053,.016)
       oval(flax,u,-.068,.034,.034,.034,.012)
       for(const t of [-1,1])oval(wood,u+t*.006,-.068,.041,.006)
       const end=Math.abs(j)===2
       disk(end?nut:wood,u,-.366,-.016,.046,.024,face)
       oval(honey,u,-.366,-.005,.029,.029,.014)
     }
     for(let j=-2;j<2;j++){
       const u=.337*(j+.5)
       box('#ffdc9b',u,-.094,-.013,.329,.158,.039,.022)
       cord(milk,.014,circleArc(u),16)
       for(let k=-2;k<=2;k++){
         const h=-.173+.026*(k/2)**2
         oval(milk,u+.054*k,h,-.002,.067,.065,.023)
         oval(ochre,u+.054*k,h-.01,.011,.012,.012,.006)
       }
       for(const t of [-1,1]){
         cord(jade,.006,[[u,-.106,.01],[u+.076*t,-.09,.01],[u+.124*t,-.051,.01]],6)
         sprig(u+.066*t,-.067,.012,.063,jade,-.5*t)
         sprig(u+.095*t,-.101,.012,.065,leaf,1.22*t)
         oval(berry,u+.124*t,-.05,.013,.021)
       }
       bloom(u,-.105,.014,.048,berry,flax,6)
       box(wood,u,-.374,-.019,.25,.071,.012,.023)
       box(ochre,u,-.374,-.012,.235,.056,.009,.021)
       for(const t of [-1,1])sprig(u+.055*t,-.374,-.005,.063,honey,t*1.57)
       box(flax,u,-.374,-.004,.024,.024,.005,0,[0,0,pi/4])
     }
     function circleArc(u){return Array.from({length:9},(_,k)=>[u+(k-4)*.039,-.17+.044*((k-4)/4)**2,.009])}
   })
   for(let k=0;k<15;k++){
     const u=x-.784+k*.112,h=.695+.02*sin(2*k)
     oval(flax,u+.011,h,2.134,.037,.032,.033)
     for(let t=-1;t<=1;t++)line(milk,.009,[u+.011,h,2.134],[u+.011+.015*t,h-.05,2.14])
   }
   // Brass rings on the finials, and a matching band at the foot.
   for(const t of [-1,1]){
     disk(gold,x+.757*t,1.122,-.279,.135,.023)
     disk(honey,x+.757*t,1.105,-.279,.138,.009)
   }
   for(let j=-3;j<=3;j++){
     const u=x+j*.202
     oval(wood,u,.247,2.097,.027,.027,.014)
     box(flax,u,.247,2.104,.017,.017,.006,0,[0,0,pi/4])
   }
   for(let j=-3;j<3;j++){
     const u=x+(j+.5)*.202
     box(nut,u,.247,2.098,.162,.062,.011,.018)
     for(const t of [-1,1])sprig(u+.043*t,.247,2.105,.051,honey,t*1.57)
     box(flax,u,.247,2.106,.024,.024,.005,0,[0,0,pi/4])
   }
   // The duck has a miniature knotted neckerchief.
   local([x-.285,.978,.295],[0,0,0],()=>{
     ring(berry,0,0,0,.135,.039,pi/2)
     ring(flax,0,-.009,0,.152,.006,pi/2)
     for(const s of [-1,1])oval(berry,.071+s*.036,-.012,.145,.069,.081,.038,[0,0,.34*s])
     oval(pink,.07,-.009,.161,.044)
   })
 })
 // Retro wireless on the stack of books. The right side of the desktop
 // is a flat inlaid writing pad so the kitten can still jump to the sill.
 batch('desk',()=>{
   local([-.652,.922,-1.676],[0,-.124,0],()=>{
     box(teal,0,.113,0,.309,.198,.143,.034)
     box(mint,0,.114,.068,.287,.176,.013,.021)
     box('#377f77',0,.114,.074,.276,.165,.01,.017)
     for(const s of [-1,1]){
       box(nut,s*.101,.011,0,.054,.023,.088,.011)
       line(gold,.012,[s*.096,.202,0],[s*.096,.257,0])
       oval(gold,.096*s,.257,0,.021)
     }
     box(wood,0,.257,0,.183,.022,.029,.012)
     for(const [d,h,c] of [[.144,.081,flax],[.135,.085,ochre],[.128,.089,ink]])disk(c,-.057,.116,h,d,.007,face,32)
     for(let i=-4;i<=4;i++)box(honey,-.057,.116+i*.013,.092,2*Math.sqrt(.064**2-(.013*i)**2),.007,.007)
     box(nut,.079,.145,.08,.095,.049,.013,.006)
     box(flax,.079,.146,.088,.083,.036,.006)
     for(let i=-4;i<=4;i++)box(ink,.079+.008*i,.154,.092,.002,i%2?.01:.016,.004)
     box(berry,.093,.145,.093,.004,.031,.005)
     for(const x of [.054,.104]){
       disk(nut,x,.079,.083,.044,.014,face)
       disk(flax,x,.079,.094,.037,.015,face)
       box(wood,x-.003,.088,.102,.004,.014,.003,0,[0,0,.35])
     }
     line(nut,.008,[-.123,.201,-.039],[-.201,.408,-.041])
     oval(gold,-.201,.408,-.041,.021)
   })
   // Brass pulls on low wooden backplates.
   for(const x of [-.634,.02,.674]){
     box(nut,x,.648,-1.448,.086,.043,.008,.012)
     for(const s of [-1,1])oval(gold,x+.032*s,.648,-1.441,.009)
     oval(honey,x,.648,-1.408,.028,.028,.013)
   }
   local([.646,.813,-1.739],[0,0,0],()=>{
     box(teal,0,.002,0,.648,.004,.48,.033)
     for(const s of [-1,1]){
       box('#70ad98',.299*s,.005,0,.003,.001,.43)
       box('#70ad98',0,.005,.215*s,.601,.001,.003)
     }
     local([-.034,.007,.005],[0,-.15,0],()=>{
       box(flax,0,0,0,.334,.004,.223)
       box(milk,0,.002,0,.328,.003,.217)
       for(const s of [-1,1])line('#c79a60',.004,[0,.004,.039],[s*.16,.004,-.101])
       disk(berry,0,.007,.031,.061,.006)
       local([0,.011,.031],[-pi/2,0,0],()=>bloom(0,0,0,.019,flax,ochre))
       line(ink,.014,[.211,.012,-.125],[.181,.012,.097])
       line(gold,.017,[.205,.012,-.08],[.203,.012,-.066])
       line(gold,.009,[.181,.012,.097],[.179,.012,.114])
     })
   })
 })
 batch('nightstand',()=>{
   ring(ochre,-1.14,.906,-.952,.198,.009,pi/2)
   ring(honey,-1.14,.92,-.952,.198,.005,pi/2)
   ring(ochre,-1.14,1.125,-.952,.137,.008,pi/2)
   for(const y of [.238,.475]){
     disk(ochre,-1.14,y,-.689,.075,.016,face)
     ring(flax,-1.14,y,-.68,.032,.006)
     for(const t of [-1,1])sprig(-1.14+.075*t,y,-.691,.055,ochre,t*1.55)
   }
   // Clock below the lamp; brass bells on bent wire stands.
   local([-1.347,.644,-.769],[0,.095,0],()=>{
     for(const s of [-1,1]){
       line(nut,.018,[s*.063,.003,0],[s*.041,.051,0])
       oval(nut,s*.062,.005,0,.028,.011,.025)
       line(wood,.011,[s*.044,.18,0],[s*.076,.23,0])
       local([s*.071,.22,0],[0,0,-s*.64],()=>{
         oval(berry,0,0,0,.086,.063,.083)
         disk(gold,0,-.009,0,.088,.01)
         oval(ochre,0,.034,0,.018)
       })
     }
     disk(berry,0,.123,0,.198,.079,face,36)
     ring(ochre,0,.123,-.039,.092,.013)
     ring(flax,0,.123,.041,.093,.014)
     disk(white,0,.123,.041,.177,.008,face,32)
     circle(12,(a,i)=>oval(nut,.069*sin(a),.123+.069*cos(a),.046,i%3?.008:.014))
     line(ink,.008,[0,.123,.049],[.043,.163,.049])
     line(ink,.009,[0,.123,.049],[-.035,.138,.049])
     oval(gold,0,.123,.052,.021)
     cord(wood,.009,[[-.035,.204,0],[-.032,.249,0],[0,.261,0],[.032,.249,0],[.035,.204,0]])
   })
 })
 batch('cart',()=>{
   // A shallow wicker workbasket and small, individually wound balls of wool.
   local([1.983,.204,.071],[0,0,0],()=>{
     add(new T.CylinderGeometry(.189,.152,.131,28),wood,[0,.066,0])
     disk(nut,0,.132,0,.373,.009)
     circle(28,a=>line(flax,.011,[.15*sin(a),.003,.15*cos(a)],[.19*sin(a),.136,.19*cos(a)]))
     for(let i=0;i<9;i++){
       const r=.155+.0046*i,y=.008+.015*i
       cord(i%3?ochre:honey,.015,circle(56,(a,j)=>[(r+.004*cos(j*pi+i*pi))*sin(a),y,(r+.004*cos(j*pi+i*pi))*cos(a)]),72,true)
     }
     ring(honey,0,.138,0,.194,.022,pi/2)
     for(const [x,z,y,c,light,a] of [[-.062,.051,.156,berry,pink,.63],[.07,.025,.15,teal,'#58a394',-.56],[-.008,-.071,.177,gold,flax,.34]]){
       local([x,y,z],[0,0,a],()=>{
         oval(c,0,0,0,.143)
         for(let j=-3;j<=3;j++)ring(light,0,.012*j,0,Math.sqrt(.071**2-(j*.012)**2),.005,pi/2)
         local([0,0,0],[0,0,1.5],()=>{for(let j=-1;j<=1;j++)ring(c,0,.009*j,0,.074,.009,pi/2)})
       })
     }
     for(const t of [-1,1]){
       line(wood,.009,[-.02,.089,.015],[-.119+.041*t,.279,-.034])
       oval(berry,-.119+.041*t,.279,-.034,.021)
     }
     cord(pink,.009,[[-.058,.17,.12],[-.042,.155,.184],[-.04,.129,.208],[-.022,.039,.199],[.021,.006,.219],[.052,.004,.205],[.082,.005,.22]],18)
   })
   // A striped ceramic bud vase with a handful of little cosmos flowers.
   local([1.754,.5725,-.128],[0,0,0],()=>{
     const profile=[[0,0],[.063,0],[.064,.011],[.078,.032],[.083,.075],[.076,.105],[.046,.133],[.039,.153],[.04,.176],[.046,.181],[.045,.194],[.031,.194],[.031,.151],[0,.131]]
     add(new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),28),teal)
     for(const [r,y,c,d] of [[.08,.054,flax,.008],[.082,.073,white,.014],[.079,.094,flax,.007],[.043,.188,gold,.009]])ring(c,0,y,0,r,d,pi/2)
     for(const [x,y,c,k] of [[-.103,.304,white,0],[.004,.36,gold,1],[.084,.319,pink,2],[.032,.274,white,3],[-.064,.387,berry,4]]){
       cord(jade,.006,[[0,.143,0],[x*.16,.213,.01*sin(k*4)],[x*.53,lerp(.213,y,.48),.03*sin(k*4)],[x,y,.057*sin(k*4)]],7)
       local([x,y,.057*sin(k*4)],[-.43-.22*k,-.65+.2*sin(k),k],()=>bloom(0,0,0,k===1?.062:.045,c,k===1?wood:gold,8))
     }
     circle(7,(a,i)=>{
       const p=[.081*sin(a),.213+.054*sin(i*3.9),.076*cos(a)]
       line(jade,.005,[0,.186,0],p)
       oval(i%2?leaf:jade,...p,.038,.101,.017,[0,a,-.86-i*.1,'YXZ'])
     })
   })
   // A dotted plate rim, lace coasters, heart latte art and tiny crumbs.
   ring(berry,1.97,.602,.067,.189,.006,pi/2)
   ring(gold,1.97,.602,.067,.202,.005,pi/2)
   for(const [x,z,s] of [[2.494,.183,1.29],[2.37,-.099,.93]]){
     const h=.576+.118*s
     disk(flax,x,.575,z,.175*s,.004)
     circle(16,a=>oval(milk,x+.088*s*sin(a),.575,z+.088*s*cos(a),.029*s,.006,.029*s))
     local([x,h,z],[0,-.63,0],()=>{
       for(const t of [-1,1])oval(milk,t*.011,.0002,0,.028,.002,.049,[0,-t*.56,0])
       ring(honey,0,0,0,.045*s,.002,pi/2)
     })
   }
   for(let i=0;i<10;i++)oval(ochre,1.832+.016*i,.576,.287+.042*sin(i*1.72),.008+(i%3)*.002)
 })


 // The front of each cushion is an ellipsoid tilted eleven degrees.
 // Follow its curvature with felt petals and small pairs of sewn-in leaves.
 batch('couch',()=>{
   for(const s of [-1,1]){
     local([2.137+s*.356,.829,-1.749],[-.192,0,s*.384],()=>{
       circle(10,(a,i)=>{
         const px=.077*sin(a)-.011*s,py=.071*cos(a)-.028
         const pz=.129*Math.sqrt(1-(px/.3115)**2-(py/.29)**2)
         oval(milk,px,py,pz+.004,.042,.104,.024,[-.125*cos(a)+.04,.125*sin(a),-a])
         if(i%2)return
         const x=.176*sin(a),y=.165*cos(a)
         line(milk,.006,[x*.78,y*.78,.119],[x*1.17,y*1.17,.096])
         for(const k of [-1,1])oval(s>0?jade:mint,x+.021*k*cos(a),y-.021*k*sin(a),.106,.025,.072,.015,[-.29*cos(a),.29*sin(a),-a+k*.74])
       })
       ring(ochre,-.012*s,-.032,.14,.045,.009)
       oval(s>0?berry:gold,-.012*s,-.032,.147,.091,.091,.063)
     })
     for(const x of [1.541,2.733])disk(honey,x,.115,-1.627+s*.381,.086,.024)
   }
   // Ribbed throw over the seat's rolled lip. Each band follows the same
   // rounded edge. The lift of each stitched border is measured outwards.
   const hem=(u,v,lift=0)=>{
     const x=2.452+u+.012*sin(v*5)
     const fold=.006*cos(u*47+v*1.84)+.002*sin(u*130+v*2.3)
     const out=fold+lift+.010
     const theta=clamp((v-.183)/.133,0,pi/2)
     const y=.525+(.121+out)*cos(theta)-Math.max(0,v-.183-.133*pi/2)
     const z=-1.234+(.121+out)*sin(theta)+Math.min(0,v-.183)+.043*T.MathUtils.smoothstep(v,.35,.568)
     return [x,y,z]
   }
   function cloth(a,b,start,end,c,lift=0){
     const pts=[],ix=[],w=Math.ceil((b-a)*86),h=Math.ceil((end-start)*58)
     for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
       const u=lerp(a,b,i/w),v=lerp(start,end,j/h)
       pts.push(...hem(u,v,lift))
       const k=i+j*(w+1)
       if(i<w&&j<h)ix.push(k,k+w+1,k+1,k+1,k+w+1,k+w+2)
     }
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(ix);g.computeVertexNormals()
     add(g,c)
   }
   cloth(-.191,.191,0,.565,'#c55141')
   for(const [u,w] of [[-.178,.004],[-.156,.014],[.156,.014],[.178,.004]])cloth(u-w*.5,u+w*.5,0,.565,flax,.0025)
   for(const v of [.036,.049,.331,.348,.524,.538])cloth(-.19,.19,v,v+.008,flax,.0027)
   for(const v of [0,.565])cord('#c55141',.012,Array.from({length:22},(_,i)=>hem(-.19+.38*i/21,v)),34)
   for(const t of [-1,1])cord(pink,.01,Array.from({length:26},(_,i)=>hem(t*.19,.565*i/25)),35)
   for(const v of [.17,.435]){
     for(let i=-1;i<=1;i++){
       const u=i*.093
       const diamond=(w,h)=>[[0,-h],[w,0],[0,h],[-w,0],[0,-h]].map(([x,y])=>hem(u+x,v+y,.007))
       const d=diamond(.039,.063)
       for(let k=0;k<4;k++)line(flax,.009,d[k],d[k+1])
       const p=hem(u,v,.008)
       oval(milk,...p,.036,.045,.018,[v<.3?-pi/2:0,0,0])
     }
   }
   for(let i=0;i<=12;i++){
     const p=hem((i-6)*.031,.565)
     oval(flax,...p,.018)
     for(const t of [-1,1])line(milk,.006,p,[p[0]+t*.007,p[1]-.049+.007*sin(i*3),p[2]+.004])
   }
 })
 // Cut-paper postcards, a little replica of the lighthouse and the clock bezel.
 // Extrusion gives the relief a real edge in side views.
 batch('',()=>{
   function silhouette(c,z,pts){
     const sh=new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y)))
     add(new T.ExtrudeGeometry(sh,{depth:.004,bevelEnabled:false}),c,[0,0,z])
   }
   function sail(x,y,z){
     local([x,y,z],[0,0,0],()=>{
       silhouette(berry,0,[[-.047,0],[.047,0],[.03,-.018],[-.031,-.018]])
       box(nut,0,.042,.003,.005,.084,.002)
       silhouette(milk,.003,[[-.041,.011],[-.005,.073],[-.005,.011]])
       silhouette(white,.003,[[.006,.013],[.006,.056],[.039,.013]])
     })
   }
   for(const [i,[x,y,a]] of [[1.69,1.84,8],[2.20,1.586,-4],[2.69,1.751,7]].entries()){
     local([x,y+.03,-2.252],[0,0,a*pi/180],()=>{
       silhouette([jade,'#ba5333',teal][i],.017,[[-.147,-.132],[-.147,-.031],[-.072,.061],[.009,-.024],[.047,.017],[.095,-.039],[.147,.002],[.147,-.132]])
       silhouette(white,.021,[[-.103,.023],[-.072,.061],[-.039,.024],[-.063,.032],[-.077,.019],[-.088,.032]])
       silhouette([teal,'#734251',leaf][i],.024,[[-.147,-.131],[-.147,-.012],[-.06,-.045],[.025,-.065],[.147,-.028],[.147,-.131]])
       box(i===1?berry:i===2?'#96ba69':blue,0,-.102,.029,.294,.066,.004)
       if(!i)sail(.036,-.089,.034)
       else if(i===1){
         box(white,-.049,-.065,.034,.077,.054,.004)
         silhouette(teal,.036,[[-.103,-.04],[-.05,.005],[.004,-.04]])
         box(nut,-.061,-.074,.039,.021,.037,.005)
         box(gold,-.031,-.064,.039,.018,.016,.005)
       }
       else for(let k=0;k<4;k++){
         const u=-.102+.061*k,v=-.091+.019*sin(k*3.5)
         box(nut,u,v,.035,.006,.026,.004)
         silhouette(teal,.037,[[u-.029,v+.009],[u,v+.071+.023*sin(k*4)],[u+.029,v+.009]])
       }
       if(i!==2)for(let k=0;k<4;k++)box(milk,.071+.047*sin(k*4+i),-.124+k*.013,.043,.039,.005,.004)
       for(const t of [-1,1])line(ink,.005,[-.043,.082,.027],[-.043+.026*t,.092,.027])
       box(wood,-.057,-.171,.001,.141,.008,.003)
       bloom(.113,-.17,.001,.022,berry)
     })
     oval(ochre,x,y+.21,-2.224,.036)
   }
   ring(gold,2.232,2.2,-2.166,.344,.015)
   ring(ochre,2.232,2.2,-2.157,.308,.005)
   circle(60,(a,k)=>{if(k%5)oval(ochre,2.232+.285*sin(a),2.2+.285*cos(a),-2.156,.009)})
   oval(gold,2.232,2.2,-2.091,.017)
   // Add folded paper boats and distant gulls to the two mountain prints.
   for(const [z,y,w,h] of [[.1,2.21,1.19,1.08],[1.23,2.2,.75,.88]]){
     local([-2.867,y,z],[0,pi/2,0],()=>{
       for(let k=0;k<3;k++){
         const x=(.074+.079*k)*w,v=(.216-.062*sin(2.4*k))*h
         for(const t of [-1,1])cord(nut,.006,[[x-.001,v,.002],[x+t*.02,v+.014,.002],[x+t*.039,v+.017,.002]],5)
       }
       for(let k=0;k<3;k++)oval(milk,-w*.215+.03*k,.249*h,.002,.083,.018+.018*sin(k),.009)
       local([.18*w,-h*.302,.053],[0,0,0],()=>{
         silhouette(white,.001,[[-.09,0],[.09,0],[.045,-.051],[-.041,-.051]])
         silhouette(flax,.005,[[0,.059],[-.053,0],[.054,0]])
         silhouette('#ca8064',.008,[[-.071,-.018],[.088,0],[.045,-.051],[-.042,-.051]])
         for(let i=0;i<4;i++)box(milk,-.105*w+.047*cos(i*1.8),-.016*i,.005,.056,.005,.005)
       })
     })
   }
   local([-2.77,1.515,.145],[0,1.19,0],()=>{
     disk(teal,0,.011,0,.231,.021)
     disk(mint,0,.022,0,.206,.009)
     for(let i=0;i<4;i++)add(new T.CylinderGeometry(.064-(i+1)*.005,.064-i*.005,.047,20),i%2?berry:milk,[0,.05+.047*i,0])
     disk(teal,0,.217,0,.146,.014)
     disk(flax,0,.258,0,.097,.075)
     circle(7,a=>line(nut,.007,[.052*sin(a),.217,.052*cos(a)],[.052*sin(a),.298,.052*cos(a)]))
     add(new T.ConeGeometry(.079,.071,20),berry,[0,.329,0])
     oval(gold,0,.37,0,.023)
     box(teal,0,.057,.061,.04,.061,.012,.012)
     disk(teal,0,.14,.055,.028,.006,face)
     ring(ochre,0,.14,.058,.013,.004)
   })
   // A thin line of embroidery inside the carpet's existing flower border.
   circle(42,(a,k)=>{
     const t=a+.075,x=.124+.786*sin(t),z=.643+.729*cos(t)
     oval(k%3===1?milk:flax,x,.042,z,.029,.007,.017,[0,t,0])
   })
 })


}
