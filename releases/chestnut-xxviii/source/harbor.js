// Distant ridges and hand-built hamlets. All scenery beyond the channel is
// merged in a few meshes. Water and its reflections come from the lake pass.
function cloudHarbor(parent,course){
 const random=rng(350226),ri=(l,h)=>lerp(l,h,random()),one=a=>a[floor(random()*a.length)]
 const houses=new Shapes(),tiles=new Shapes(),leaves=new Shapes(),land=new Shapes(),light=new Shapes()
 const paper=C(0xffae49).multiplyScalar(1.63),sunset=C(0xff7725).multiplyScalar(1.8)
 const indigo=0x203745, dark=0x222830,stone=0x788482,chest=0x6b392a,coat=0xBA522D
 const oval=new T.IcosahedronGeometry(1,0),shore=branch(parent)
 const foliage=harborBoughs(),fx=harborShade()
 const block=fx.make(rough,'rock'),bark=fx.make(rough,'wood')
 const shale=new T.IcosahedronGeometry(1,1)
 let rock=shale.attributes.position
 for(let j=0;j<rock.count;j++){
   const x=rock.getX(j),z=rock.getZ(j),y=rock.getY(j),mul=1+.08*cos(4*x-7*z)*cos(4*y+8*z)
   rock.setXYZ(j,mul*x,mul*(y+.084*cos(3.7*x+1.246)*sin(4*z)),mul*z)
 }
 shale.computeVertexNormals()
 const ring=(r,t,y=0)=>V(sin(t)*r,y,cos(t)*r)
 function mound(p,s,c){
   land.add(shale,p,s,c,[.09*random(),random()*PI,.08*random()])
 }
 function pine(p,h,plum=false){
   let crown=V(ri(-.26,.22)*h,h,p.z*0+ri(-.18,.17)*h).add(p)
   houses.bar(p,crown,.045*h,0x45312a,5)
   for(let i=0;i<(plum?11:8);i++){
     let angle=i*2.4+p.x
     let q=p.clone().lerp(crown,.52+.44*i/9)
     let w=h*(.34-.21*i/9),at=q.clone().add(ring(w*ri(.5,1.19),angle,.079*h))
     houses.bar(q,at,.018*h,0x423024,4)
     const tone=plum?one([0xf1a7a3,0xc55661,0xdb7e87,0x9f535b,0xffcab2]):one([0x285853,0x2d644b,0x245351,0x42694a,0x4d7253,0x688255])
     ri(.72,1.4);ri(-.21,.22);foliage.tuft(at,w,tone,plum,angle)
     if(plum)for(let j=0;j<14;j++){
       let c=at.clone().add(ring(w*ri(.28,.87),j*2.17,w*ri(.19,.69)))
       leaves.add(oval,c,V(.009,.008,.008).multiplyScalar(h),one([0xffd7bd,0xdc7276,0xf6967c]))
     }
   }
 }
 function house(p,d,w,depth,height,storeys,tower=false){
   const angle=d+PI,A=cos(angle),B=sin(angle)
   const at=(x,y,z)=>V(p.x+A*x+B*z,p.y+y,p.z+A*z-B*x)
   const box=(dest,x,y,z,l,h,r,col)=>dest.box(at(x,y,z),V(l,h,r),col,[0,angle,0])
   // Preserve the shared sequence: one plaster sample, then two lights
   // and a tile per floor. Decorative variations use a private seed.
   const ivory=one([0xcebc9f,0xe7d7bc,0xb5997a,0xf2e5c9])
   const toss=rng(1+abs(round(4392*p.x+9316*p.z+307*w))),pick=a=>a[floor(toss()*a.length)]
   const gable=!tower&&toss()<.58,paint=tower?0x8c4028:pick([0x58322a,0x743828,0x49312c])
   const gilt=tower?0xc98a43:0x92816b,sides=[-1,1],accent=tower?0xb74a31:paint
   box(land,0,-.23,0,w*.985,.5,depth*.979,0x545f5d)
   box(land,0,.041,0,w*1.015,.092,depth*1.007,0x88918b)
   for(let i=0;i<6;i++){
     const a=(i-3)*w/6,b=a+w/6-.009,v=depth*.495
     land.quad(at(a,-.217,v),at(b,-.217,v),at(b,.001,v),at(a,.001,v),pick([0x848784,0x676f6e,0x797f76]))
   }
   let base=0
   for(let f=0;f<storeys;f++){
     const taper=pow(tower?.914:.957,f),h=height*taper,u=w*taper/2,v=depth*taper/2
     const top=f===storeys-1,wall=tower?0x9f462c:ivory
     const awake=[ri(0,1)>.26,ri(0,1)>.26],tile=one([0x23414e,0x334c58,0x304661,0x313c4c])
     const deck=tower||f>0||toss()>.59,mul=tower?.81:.88
     const y=l=>base+h*l
     box(houses,0,y(.353),0,u*2*mul,h*.686,v*2*mul,wall)
     if(!top){
       const width=tower?1.416:1.597
       box(houses,0,y(.96),0,u*width,h*.433,v*width,0x472822)
       if(tower){
         box(houses,0,y(1.01),0,u*1.465,h*.049,v*1.465,accent)
         box(houses,0,y(1.116),0,u*1.51,h*.027,v*1.51,0x956036)
         for(let s of sides)for(let i=-3;i<=3;i++){
           const l=i*.207
           houses.quad(at((l-.028)*u,y(.907),s*.728*v),at((l+.028)*u,y(.907),s*.728*v),
             at((l+.055)*u,y(1.153),s*.774*v),at((l-.055)*u,y(1.153),s*.774*v),i%2?0x954326:0x79402c)
         }
       }
     }
     box(houses,0,y(.724),0,u*1.955,h*.067,v*1.953,0x362622)
     box(tiles,0,y(.127),0,u*2.026,h*.072,v*2.01,f?0x532f26:0x4e565a)
     box(houses,0,y(.683),0,u*1.937,h*.093,v*1.936,paint)
     // Sliding shutters, lit transoms, inset muntins and a raised walkway.
     for(let face=0;face<4;face++){
       const front=face===0,side=face%2,s=face<2?1:-1,wide=side?v:u,deep=side?u:v
       const point=(l,k,z)=>side?at(deep*z*s,y(k),-s*l*wide):at(s*l*wide,y(k),deep*z*s)
       const pane=(shape,l,r,b,t,z,color)=>shape.quad(point(l,b,z),point(r,b,z),point(r,t,z),point(l,t,z),color)
       const bay=front||tower?3:2,span=(tower?1.4:1.49)/bay
       for(let j=0;j<bay;j++){
         const m=(j+.5-bay*.5)*span,door=j===1&&front&&!f, half=span*(front?.423:.347),lo=door?.154:.31
         const live=(front||awake[face%2]||tower)&&toss()>.157
         const warm=C(pick([0xffb04c,0xfba15b,0xf4b779,0xf29249,0xffca77])).multiplyScalar((.395+toss()*.483)*(tower?.895:1))
         pane(houses,m-half-.026,m+half+.026,lo-.028,.663,mul+.006,0x362727)
         pane(live?light:houses,m-half,m+half,lo,.582,mul+.012,live?warm:0x33434a)
         pane(live?light:houses,m-half,m+half,.598,.639,mul+.013,live?warm.clone().multiplyScalar(.641):0x60433c)
         if(front||tower||live)pane(houses,m-.012,m+.012,lo,.65,mul+.02,paint)
         if(front||tower||live){
           pane(houses,m-half,m+half,.493,.51,mul+.024,0x65382a)
           if(door)pane(houses,m-half,m+half,.158,.287,mul+.028,accent)
           if(front||tower)for(let s of sides)pane(houses,m+s*half*.66-.009,m+s*half*.66+.009,.507,.581,mul+.029,paint)
         }
       }
       for(let j=0;j<=bay;j++){
         let l=(j/bay-.5)*(mul*2+.042)
         pane(houses,l-.026,l+.026,.156,.718,mul+.032,accent)
         if(front||tower)pane(houses,l-.063,l+.063,.637,.71,mul+.04,gilt)
       }
       if(deck&&(tower||front)){
         pane(houses,-1,1,.277,.307,1,accent)
         pane(houses,-1,1,.201,.224,1,paint)
         for(let k=-5;k<=5;k++)pane(houses,k*.193-.012,k*.193+.012,.158,.316,1.004,k%2?paint:accent)
       }
     }
     for(const s of sides){
       box(houses,s*u*(mul+.018),y(.425),v*(mul+.032),.059,h*.64,.061,paint)
       if(tower||(!f&&s===(p.z>0?1:-1))||(!f&&toss()>.68)){
         const x=u*s*(mul-.047),z=v*1.053
         box(houses,x,y(.624),z,.022,h*.257,.022,0x533626)
         light.egg(at(x,y(.54),z),V(.058,.098,.058).multiplyScalar(h),toss()<.56?0xff8a32:0xf97531,null,5)
         box(houses,x,y(.413),z,.019,h*.101,.021,0xc03824)
         for(const k of [.455,.624])box(houses,x,y(k),z,h*.081,h*.021,h*.09,0x6c3822)
       }
     }
     // The inner roof dies into the next gallery. Flared eaves overhang
     // a shadowed timber fascia. Ribs follow the slope, not a flat roof.
     const reach=tower?1.258:1.133,rise=tower?.513:gable?.488:.424
     const peak=tower?.004:gable?.967:.532,edge=tower?.209:.111
     const fin=tower?0xa47f51:0x5b707d
     for(let face=0;face<4;face++){
       const s=face<2?1:-1,side=face%2
       function e(t,k,off=0){
         const l=u*lerp(reach,peak,k),r=v*reach*(1-k)
         return at(side?s*l:t*l,y(.746+rise*pow(k,1.71)+pow(t,4)*(edge*(1-k)+peak*.051*k)+off),side?t*r:s*r)
       }
       const N=side&&!tower?8:tower?12:16,J=top?4:2,stop=top?1:.647
       for(let i=0;i<N;i++){
         const a=2*i/N-1,b=a+2/N
         const col=C(tile).multiplyScalar(.772+.337*toss())
         for(let j=0;j<J;j++){
           const m=j/J*stop,n=(j+1)/J*stop
           tiles.quad(e(a,m),e(b,m),e(b,n),e(a,n),col)
           if(face===0||tower||(!side&&top)){
             const gap=.44/N
             tiles.quad(e(a,m,.015),e(a+gap,m,.002),e(a+gap,n,.002),e(a,n,.015),tower?0x486075:0x465e6a)
           }
         }
         tiles.quad(e(a,0,-.052),e(b,0,-.052),e(b,0),e(a,0),i%2?0x434d55:0x374652)
         houses.quad(e(a,0,-.08),e(b,0,-.08),e(b,0,-.05),e(a,0,-.05),paint)
       }
       if(!side){
         for(const q of sides){
           for(let j=0;j<J;j++){
             const a=j/J*stop,b=(j+1)/J*stop
             tiles.quad(e(q,a),e(q,b),e(q,b,.043),e(q,a,.043),fin)
           }
           const tip=e(q,0,.023)
           tiles.tri(tip,e(q,.16,.035),tip.clone().add(V(A*q*h*.033+s*B*h*.043,h*(tower?.079:.045),A*s*h*.043-B*q*h*.033)),fin)
         }
       }
       if(!top)tiles.quad(e(-1,stop),e(1,stop),e(1,stop,.135),e(-1,stop,.135),paint)
     }
     if(!tower&&top){
       const crest=(l,off)=>at(u*peak*l,y(.746+rise+.052*pow(l,4)+off),0)
       for(let j=0;j<6;j++)tiles.bar(crest(j/3-1,.022),crest((j+1)/3-1,.022),.031,fin,4)
       for(let s of sides)tiles.bar(crest(s,.017),crest(s*1.096,.086),.036,fin,4)
     }
     base+=1.086*h
   }
   if(tower){
     tiles.bar(at(0,base,0),at(0,base+1.49,0),.061,0x805332,6)
     for(let i=0;i<7;i++){
       const r=.205-i*.018
       tiles.egg(at(0,base+.32+.143*i,0),V(r,.051,r),0xd7a66a,null,7)
     }
     light.egg(at(0,base+1.48,0),V(.055,.097,.055),0xffc86a,null,6)
   }
 }
 // Staggered islets: breaks between them preserve the original far skyline.
 for(let [a,r,n,building] of [[.78,27,9,3],[1.912,23.7,12,2],[2.85,36,11,1],[4.23,24.3,12,2],[5.11,34,11,3],[5.61,20.6,5,0],[.02,39,8,1]]){
   let center=ring(r,a,0)
   mound(center,V(n*1.39,1.14,n*.91),0x394f50)
   for(let i=0;i<27;i++){
     const t=a+ri(-1,1)*n/r,q=ring(r+ri(-n*.33,n*.4),t,0),rise=ri(1,3.6)
     mound(q,V(ri(1.1,3.41),rise,ri(1.3,4.3)),one([0x59735c,0x456455,0x385454,0x727863]))
     pine(q.clone().add(V(0,.67*rise,0)),ri(1.85,5.02))
   }
   if(building===3)house(ring(r-2.17,a,1.98),a,3.65,3.66,1.89,5,true)
   for(let i=0;i<building*2+2;i++){
     const u=(i+.5)/(building*2+2)-.5,t=a+u*1.44*n/r
     const q=ring(r-n*.626-1.18*cos(u*4),t,.21)
     mound(q.clone().setY(0),V(2.39,.46,2.7),0x526059)
     house(q,t+ri(-.3,.35),ri(1.95,3.01),ri(1.86,2.42),ri(.95,1.41),random()<.54?2:1)
   }
   for(let i=0;i<17;i++){
     const t=a+ri(-.93,.93)*n/r,p=ring(r-.78*n+ri(-.98,.88),t,.19)
     mound(p,V(ri(.387,1.19),ri(.23,.74),ri(.4,1.35)),one([0x647573,0x71817c,0x66766a]))
     if(i%3===0)pine(p,ri(1.7,3.99),i%2===0)
   }
 }
 // Near-bank willow, rush, pink flowers and glints afford a sense of speed.
 const rush=new Shapes(),reedLight=new Shapes()
 for(let side of [-1,1]){
   for(let i=0;i<13;i++){
     if(side<0&&[0,1,11,12].includes(i))continue
     let a=(i+.28)*TAU/13
     let start=course.r+side*3.96
     for(let k=0;k<11;k++){
       let t=a+ri(-.122,.122),q=ring(start+side*ri(-.25,.85),t,ri(-.106,.028))
       let w=ri(.24,.72)
       mound(q,V(w,w*ri(.55,1.3),w*.74),one([0x465252,0x444950,0x526261,0x657466,0x728685]))
       if(k===0&&(side>0||i%4===0))pine(q,ri(1.71,3.82),i%3===0)
       for(let j=0;j<6;j++){
         let c=q.clone().add(ring(w*ri(.4,.94),ri(-PI,PI),.04))
         let h=ri(.26,.89)
         for(let l=0;l<5;l++){
           let d=ring(1,l*1.32+i*.41)
           let high=c.clone().addScaledVector(d,h*ri(.16,.43));high.y+=h*ri(.63,1.26)
           let m=c.clone().lerp(high,.42).addScaledVector(d,-.056)
           let right=V(-d.z,0,d.x).multiplyScalar(.023)
           const tint=one([0x567c49,0x91a457,0x598a65,0x4c8a76,0x71833b])
           rush.tri(c,m.clone().add(right),high,tint)
           rush.tri(c,high,m.clone().sub(right),tint)
           if(l===2&&j%3===0){
             const seed=high.clone().addScaledVector(up,.041)
             if(i%3===0)rush.egg(seed,V(.025,.136,.026),0xc08241,[0,0,.178*cos(i+k)],5)
             else for(let f=0;f<5;f++)rush.tri(high,seed.clone().add(ring(.086,f*1.25)),seed.clone().add(ring(.075,(f+1)*1.25)),i%2===0?0xf89d9b:0xefdfb8,up)
           }
         }
       }
     }
   }
 }
 // A low arched stone footbridge on the far inlet, in silhouette on the water.
 function viaduct(a,r,n){
   // Humped masonry crossing. The approaches return to the rock shelf,
   // while a lantern gallery occupies the flat central arches.
   const dir=ring(1,a+PI/2),from=(x,y,d)=>ring(r+d,a,y).addScaledVector(dir,x)
   const toss=rng(2829+n),pick=arr=>arr[floor(arr.length*toss())],sides=[-1,1]
   const ash=[0x828886,0x72817e,0x808987,0x737978,0x88908b]
   const limestone=[0xc1bdab,0xadaba0,0xaaa993,0xb5b6ac]
   const box=(m,x,y,d,w,h,l,c)=>m.box(from(x,y,d),V(w,h,l),c,[0,a,0])
   const span=4.9,end=span*n/2,roofEnd=span*(n-2)*.5
   const level=x=>3.21-1.05*pow(max(0,(abs(x)-roofEnd)/span),1.14)
   const line=(m,x,k,z,X,K,Z,w,c)=>m.bar(from(x,level(x)+k,z),from(X,level(X)+K,Z),w,c,4)
   const ochre=0xcc9047,red=0x9b462f,brown=0x603024,slate=0x344551
   // Waterline cutwaters and flared bases.
   for(let j=0;j<=n;j++){
     const x=span*j-end
     box(land,x,.334,0,.492,1.19,1.416,0x545e64)
     box(land,x,level(x)*.5,0,.458,level(x)-.082,1.279,0x79817d)
     box(land,x,.064,0,.732,.364,1.726,0x576462)
     box(land,x,.295,0,.636,.092,1.624,0x879288)
     box(land,x,.79,0,.592,.103,1.532,0x9c9a8e)
     for(const s of sides){
       for(let k=0;k<4;k++){
         const h=(level(x)-.85)/4,b=.812+k*h,t=b+h-.016
         land.quad(from(x-.227,b,s*.655),from(x+.227,b,s*.655),from(x+.227,t,s*.655),from(x-.227,t,s*.655),pick(ash))
       }
       const crest=level(x)-.856
       function seal(w,y,z,c){
         land.quad(from(x-w,y,z*s),from(x,y+w,z*s),from(x+w,y,z*s),from(x,y-w,z*s),c)
       }
       seal(.384,crest,.675,0x576363)
       seal(.319,crest,.679,0xaaa593)
       seal(.231,crest,.681,0x657072)
       for(let k=0;k<4;k++){
         const t=k*PI/2,at=(h,l)=>from(x+h*cos(t)-l*sin(t),crest+h*sin(t)+l*cos(t),s*.69)
         land.quad(at(0,0),at(.091,-.052),at(.183,0),at(.091,.052),0xc6ac75)
       }
       for(let k=0;k<3;k++){
         const y=level(x)-.252-k*.283,t=.295+.126*k
         land.quad(from(x-t,y,s*.658),from(x+t,y,s*.658),from(x+t,y+.023,s*.658),from(x-t,y+.023,s*.658),0x626d68)
       }
       land.tri(from(x-.28,.34,s*.746),from(x+.28,.34,s*.746),from(x,.34,s*1.24),0x8f968d)
       for(const q of sides)land.quad(from(x+q*.28,.34,s*.746),from(x,.34,s*1.24),from(x,-.081,s*1.24),from(x+q*.28,-.081,s*.746),stone)
     }
   }
   for(let j=0;j<n;j++){
     const start=span*j-end,mid=start+.5*span,h=level(mid)-.917
     function arch(t,q,s){
       const l=-cos(t*PI)*(2.195+q)
       return from(mid+l,.544+(h+q)*sin(t*PI)+.334*(level(mid+l)-level(mid)),s)
     }
     for(let k=0;k<19;k++){
       let t=k/19,u=(k+1)/19
       land.quad(arch(t,0,.673),arch(u,0,.673),arch(u,0,-.673),arch(t,0,-.673),pick([0x464e53,0x535b59,0x404b4c]))
       for(const s of sides){
         const vz=s*.643,x=mid-2.245*cos(t*PI),X=mid-2.245*cos(u*PI)
         const Z=(k===9?.717:.685)*s
         land.quad(arch(t,.043,vz),arch(u,.043,vz),from(X,level(X)-.049,vz),from(x,level(x)-.049,vz),pick(ash))
         const q=k===9?.309:.224
         tiles.quad(arch(t,0,Z),arch(u,0,Z),arch(u,q,Z),arch(t,q,Z),0x4e5b5e)
         tiles.quad(arch(t+.0015,.008,Z+s*.004),arch(u-.0015,.008,Z+s*.004),arch(u-.0015,q-.008,Z+s*.004),arch(t+.0015,q-.008,Z+s*.004),k===9?0xccac77:pick(limestone))
       }
     }
     // Deck and guard rails. The rails have openwork crossed diagonals.
     for(let k=0;k<6;k++){
       const x=start+k*span/6,X=x+span/6
       land.quad(from(x,level(x),-.76),from(X,level(X),-.76),from(X,level(X),.76),from(x,level(x),.76),0xa29787)
       for(const s of sides){
         const z=s*.681
         land.quad(from(x,level(x),s*.76),from(X,level(X),s*.76),from(X,level(X)-.115,s*.76),from(x,level(x)-.115,s*.76),pick(limestone))
         line(land,x,-.127,z,x,.474,z,.056,0xb6b39e)
         line(tiles,x,.396,z,X,.396,z,.045,brown)
         line(tiles,x,.104,z,X,.104,z,.034,red)
         for(const t of [.115,.387])line(houses,x,t,z,X,.502-t,z,.023,red)
       }
     }
   }
   // A pair of gently stepped eave courses. Shifted spans avoid the
   // appearance of a long unbroken strip at grazing incidence.
   function canopy(mid,width,y,depth,rise,sweep,high){
     const wing=width*.5,segments=high?24:16
     const crest=high?.37:.812
     for(let face=0;face<4;face++){
       const s=face<2?1:-1,side=face%2
       function roof(t,k,offset=0){
         const w=wing*(1-k*(1-crest)),z=depth*(1-k)
         return from(mid+(side?s*w:t*w),y+rise*pow(k,1.64)+sweep*pow(t,4)*(1-.75*k)+offset,side?t*z:s*z)
       }
       const count=side?8:segments
       for(let j=0;j<count;j++){
         let l=2*j/count-1,m=l+2/count
         const c=pick([0x3a505a,0x293f4d,0x334953,0x30495b])
         for(let u=0;u<4;u++){
           const f=u/4,g=f+.25
           tiles.quad(roof(l,f),roof(m,f),roof(m,g),roof(l,g),c)
           tiles.quad(roof(l,f,.029),roof(l+.37/count,f),roof(l+.37/count,g),roof(l,g,.029),0x475f70)
         }
         tiles.quad(roof(l,0),roof(m,0),roof(m,0,-.097),roof(l,0,-.097),slate)
         houses.quad(roof(l,0,-.097),roof(m,0,-.097),roof(m,0,-.15),roof(l,0,-.15),brown)
       }
       if(!side)for(const d of sides){
         for(let k=0;k<4;k++)tiles.bar(roof(d,k/4,.017),roof(d,(k+1)/4,.017),.062,0x55646d,5)
         const tip=roof(d,0)
         tiles.tri(tip,roof(d,.198,.049),roof(d,0,.186),ochre)
         if(high){
           houses.bar(tip,roof(d,0,-.357),.014,red,4)
           light.egg(roof(d,0,-.324),V(.066,.109,.066),0xfca843,null,5)
         }
       }
     }
     const cap=k=>from(mid+wing*k*crest,y+rise+.014+sweep*.25*pow(k,4),0)
     for(let j=-4;j<4;j++)tiles.bar(cap(j/4),cap((j+1)/4),.073,0x637280,5)
     for(const s of sides)tiles.bar(cap(s),cap(s).addScaledVector(dir,.166*s).addScaledVector(up,.156),.069,ochre,5)
   }
   const H=level(0),count=(n-2)*3
   for(const s of sides){
     const z=s*.605
     box(houses,0,H+1.399,z,roofEnd*2+.216,.192,.152,brown)
     box(houses,0,H+1.289,z,roofEnd*2+.184,.043,.129,ochre)
     for(let j=0;j<=count;j++){
       const x=j*span/3-roofEnd
       box(houses,x,H+.719,z,.105,1.451,.106,red)
       box(land,x,H+.103,z,.181,.218,.172,0xb0a691)
       box(houses,x,H+1.245,z,.311,.125,.184,red)
       for(const d of sides)if(abs(x+d*.29)<=roofEnd)line(houses,x,1.023,z,x+d*.299,1.315,z,.041,red)
       if(j%2===0||j===count){
         box(houses,x,H+1.155,z+s*.177,.051,.46,.044,brown)
         light.egg(from(x,H+1.047,s*.811),V(.109,.168,.109),j%4?0xf48638:0xfbb154,null,6)
         box(houses,x,H+.838,s*.811,.03,.141,.032,red)
       }
     }
   }
   for(const s of sides)canopy(s*roofEnd*.5,roofEnd+.58,H+1.532,.972,.547,.203,false)
   const width=n%2===0?2.87:2.354
   box(houses,0,H+2.166,0,width,.721,1.158,brown)
   box(tiles,0,H+2.063,0,width+.158,.068,1.299,0x455461)
   box(houses,0,H+2.477,0,width+.108,.065,1.264,ochre)
   for(const s of sides){
     for(let k=0;k<7;k++){
       const x=(k-3)*width/7,b=width*.055
       light.quad(from(x-b,H+2.136,s*.601),from(x+b,H+2.136,s*.601),from(x+b,H+2.418,s*.601),from(x-b,H+2.418,s*.601),pick([0xd37533,0xc3814d,0xf89746]))
     }
     box(houses,0,H+2.311,s*.619,width,.026,.029,red)
     for(let k=-3;k<=3;k++)box(houses,k*width/7,H+2.276,s*.613,.023,.294,.032,red)
   }
   canopy(0,width+1.358,H+2.528,1.217,.877,.379,true)
 }
 viaduct(1.35,25.6,6);viaduct(4.71,29,5)
 land.done(shore,block,false);houses.done(shore,bark,false);tiles.done(shore,bark,false)
 leaves.done(shore,bark,false);rush.done(shore,bark,false);foliage.finish(shore,fx)
 const lamps=fx.make(luminous,'paper')
 light.done(shore,lamps,false)
 const base=new Shapes(),bleed=new Shapes()
 for(let i=0;i<100;i++){
   const s=ri(0,TAU),d=course.r+(i%2?1:-1)*ri(3.02,3.57)
   const p=ring(d,s,.035)
   const k=ri(.056,.128)
   base.egg(p,V(k*1.33,.043,k*1.33),0x582a20,null,7)
   bleed.egg(p.clone().add(V(0,k+.018,0)),V(k*.78,k*.84,k*.76),i%3?sunset:paper,null,8)
   for(let j=0;j<7;j++){
     const q=p.clone().add(ring(k*.79,j*TAU/7,.053))
     bleed.egg(q,V(.04,.062,.073),i%2?0xfd7a34:0xf59a3e,[0,j*TAU/7,.13],6)
   }
 }
 const drift=branch(shore)
 bleed.done(drift,lamps,false);base.done(drift,bark,false)
 // Small airborne river lights only above the outlying villages.
 const sky=branch(parent)
 for(let i=0;i<135;i++){
    const a=ri(.2,TAU),p=ring(ri(23,55),a,ri(2.3,13.72)),k=ri(.052,.132)
    reedLight.egg(p,V(k,1.39*k,k),i%2?paper:sunset,null,6)
 }
 reedLight.done(sky,lamps,false)
 return {tick(t,p){
   fx.move(t,p)
   drift.rotation.y=.014*sin(t*.66);drift.position.y=.009*sin(t*2.18)
   sky.rotation.y=t*.009;sky.position.y=.31*sin(.54*t)
   lamps.color.setScalar(.77+night*.23+.041*sin(t*3.47))
 }}
}
