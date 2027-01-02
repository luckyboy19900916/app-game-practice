// Three little regulars, modelled in centimetres around the table.
// Place guesthead at (0,116,-59), 2 cm below the model-space bind pivot.
// Eyes relative to head (0,[24.04,23.81,24.94],24), guestpaw (21.6,102.6,-55.3).
export default function guestsXXIX(T,add,solid){
 const {PI,sin:S,cos:C,sqrt,abs,exp}=Math, tau=2*PI,rad=PI/180
 const ivory='#fff3d9',honey='#efb760',ink='#331b23',nut='#693d30',pink='#ff9891',white='#fffaf4',black='#170e19',wood='#944e31',iron='#233840',brass='#f5ba67'
 const mat='plastic',en='glaze',gold='polish',oak='butcher'
 const flat=[90,0,0],zero=[0,0,0],unit=[1,1,1],v=a=>new T.Vector3(...a)
 let group,origin
 function mesh(geo,p,c,m=mat,s=unit,r=zero){
   add(geo,{p:p.map((x,i)=>(x-origin[i])*.01),s:s.map(a=>a*.01),color:c,r,group,glow:1},m,'pals')
 }
 const spheres=new Map()
 function oval(x,y,z,a,b,d,c,r=zero,m=mat,n=12){
   if(!spheres.has(n))spheres.set(n,new T.SphereGeometry(1,n,Math.round(.68*n)))
   mesh(spheres.get(n),[x,y,z],c,m,[a,b,d],r)
 }
 function dot(x,y,z,d,c,m=mat,n=9){oval(x,y,z,d,d,d,c,zero,m,n)}
 function lat(x,y,z,profile,c,m=mat,n=32,r=zero){
   mesh(new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),n),[x,y,z],c,m,unit,r)
 }
 function ring(x,y,z,d,t,c,m=gold,r=flat,n=36,k=6){mesh(new T.TorusGeometry(d,t,k,n),[x,y,z],c,m,unit,r)}
 function line(points,d,c,m=mat,n=10,k=7){
   mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v)),n,d,k),zero,c,m)
 }
 function geo(pos,ix){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();return g
 }
 // Variable radius sweeps for plush limbs, curled tails and pinched ears.
 function sweep(points,radii,c,m=mat,n=18,k=12){
   const path=new T.CatmullRomCurve3(points.map(v)),arc=new T.CatmullRomCurve3(radii.map((q,i)=>new T.Vector3(...(typeof q==='number'?[q,q]:q),i)))
   const ps=[],id=[],side=new T.Vector3(0,0,1)
   for(let j=0;j<=n;j++){
     const t=j/n,o=path.getPoint(t),d=path.getTangent(t),r=arc.getPoint(t)
     const u=side.clone().cross(d).normalize()
     side.crossVectors(d,u).normalize()
     for(let i=0;i<k;i++){
       const a=tau*i/k
       ps.push(...o.clone().addScaledVector(u,r.x*C(a)).addScaledVector(side,r.y*S(a)).toArray())
       let l=j*k+i,b=j*k+(i+1)%k
       if(j<n)id.push(l,b,b+k,l,b+k,l+k)
     }
   }
   mesh(geo(ps,id),zero,c,m)
 }
 function leaf(x,y,z,angle,w,h,c,m=mat){
   const a=angle*rad
   sweep([[x,y,z],[x+h*.47*S(a),y+h*.47*C(a),z+.42],[x+h*S(a),y+h*C(a),z]],[.08,[w,w*.33],.034],c,m,8,7)
 }
 function blossom(x,y,z,r,col){
   for(let j=0;j<5;j++){
     let t=(j/5+.036)*tau
     oval(x+.54*r*S(t),y+.54*r*C(t),z,r*.361,r*.506,r*.171,col,[0,0,-t/rad],en,9)
   }
   dot(x,y,z+.102*r,.29*r,honey,gold)
 }
 function sign(i,c,light){
   // Chased brass hanging medallion. No part rises above tabletop.
   for(let s of [-1,1]){
     line([[s*6,86,34],[s*6,84,37.8],[s*6,79,37.8]],.73,brass,gold,7,7)
     dot(s*6,85.85,35.5,.68,brass,gold)
   }
   lat(0,72.7,37.6,[[.01,-1.1],[12,-1.1],[12.9,-.63],[13,.27],[12.31,.94],[.01,.94]],c,en,48,flat)
   for(let [r,t] of [[12.68,.59],[11.64,.15]])ring(0,72.7,38.5,r,t,brass,gold,zero,48)
   for(let s of [-1,1])for(let j=-2;j<=2;j++)dot(s*10.44*C(j*.24),72.7+10.44*S(j*.24),38.6,j?.24:.48,honey,gold)
   if(i===0){
     line([[-3.4,64.8,39.34],[-.74,71.2,39.7],[1.36,77.81,39.73]],.52,ivory)
     for(let s of [-1,1])for(let j=0;j<3;j++)
       leaf(-2.18+j*1.16+(s>0?.62:-.2),67.76+j*3.31+(s>0?.2:0),39.39,s*(61-j*8)+8,1.58-j*.17,7.16-j*.93,j===1?light:ivory)
     leaf(1.05,76.31,39.74,22,1.48,5.14,ivory)
   }else if(i===1){
     const shape=new T.Shape()
     shape.moveTo(0,4.34);shape.bezierCurveTo(-5,11.8,-14,3.3,0,-7.78);shape.bezierCurveTo(14,3.3,5,11.8,0,4.34)
     mesh(new T.ExtrudeGeometry(shape,{depth:.58,bevelThickness:.51,bevelSize:.57,bevelSegments:3,curveSegments:18}),[0,72.5,39.15],ivory,en)
     oval(-3.71,76.28,40.86,.72,1.41,.26,'#ffa391',[0,0,-42],en)
   }else blossom(0,72.7,39.56,8.38,ivory)
 }
 function table(i,c,light){
   lat(0,0,0,[[0,0],[21,0],[22,1],[21.6,2.5],[18,3.9],[9,5],[5,9],[4.1,13],[3.3,15],[3.3,68],[5.2,73],[9,79],[22,81],[22,83],[.001,83]],iron,en,40)
   for(let [y,r,d] of [[2.7,21,.62],[8,5.08,.76],[14.6,3.59,.57],[67,3.57,.62],[72,4.95,.73],[81.17,21.94,.61]])ring(0,y,0,r,d,brass,gold)
   lat(0,0,0,[[0,82.68],[31,82.68],[34,83.19],[36,84.45],[36,86],[0,86]],c,en,56)
   lat(0,0,0,[[0,85.9],[36,85.9],[36.55,86.54],[36.5,88.05],[35.71,89],[0,89]],'#d48a4e',oak,64)
   for(let [y,r,t] of [[88.2,36.22,.34],[85.73,36,.46],[83.43,34.2,.25],[88.95,33,.083]])ring(0,y,0,r,t,brass,gold,flat,60)
   sign(i,c,light)
   // Bentwood cafe seat with a piped leather cushion and footrest.
   for(let s of [-1,1])for(let a of [-1,1]){
     line([[s*21,1.91,-59+a*20],[s*18,23,-59+a*17],[s*14.5,44,-59+a*15]],2.35,wood,oak,7,9)
     dot(s*21,2.37,-59+a*20,2.31,iron)
   }
   ring(0,21,-59,24.6,1.53,wood,oak)
   lat(0,0,-59,[[0,43],[25,43],[28.7,45],[29,47.5],[28.18,49.2],[0,50]],wood,oak)
   oval(0,49,-59,28.72,5.02,28.72,c,zero,mat,24);ring(0,49,-59,28.63,.59,light)
   // Hemmed napkin and brass coffee spoon opposite the pastry. The
   // nearest edge is 16 cm off centre, leaving the service area clear.
   for(let [x,y,z,rx,ry,rz,col] of [[21,89.31,1,4.8,.29,12.3,c],[21.55,89.62,.89,4.64,.18,12.21,ivory]]){
     const sheet=new T.BoxGeometry(2,2,2)
     mesh(sheet,[x,y,z],col,mat,[rx,ry,rz],[0,4,0])
   }
   for(let n of [0,1,2])mesh(new T.BoxGeometry(),[22.17,89.824,8.82+n*.82],n===0?c:light,mat,[9.19,.046,n?.21:.72],[0,4,0])
   sweep([[20.79,90.02,-4.98],[21.41,90.1,.81],[22.73,90.02,7.63],[23.25,90.09,9],[23.48,90.13,9.6]],[[.454,.179],[.436,.226],[.78,.21],[.68,.222],[.02,.029]],brass,gold,18,9)
   oval(20.11,90.46,-7.19,1.81,.663,2.88,brass,[0,9,0],gold,18)
   oval(20.1,91.04,-7.21,1.39,.131,2.07,'#d69549',[0,9,0],gold,16)
   // A porcelain plate and iced sweet, away from the serving target.
   const x=-21,z=6
   lat(x,89,z,[[.01,0],[5.2,0],[7.9,1.17],[7.7,1.48],[5.3,.71],[.01,.52]],ivory,en)
   ring(x,90.4,z,7.6,.19,brass,gold)
   if(i===0){
     for(let j=-3;j<=3;j++){
       const f=1-abs(j)*.19
       oval(x+j*1.6,90+1.95*f,z+.38*j*j,1.88,2.23*f,3.72*f,j%2?'#cd6425':'#fba23c',[0,24*j,0],mat)
     }
   }else{
     for(let j=0;j<2;j++)oval(x,91.2+j*2.29,z,4.95,1.75,4.95,light,zero,mat,18)
     ring(x,92.32,z,4.31,.67,ivory,en)
     for(let j=-1;j<=1;j++)dot(x+j*1.47,95.46,z+abs(j)*.63,1.16,i===1?'#c92b37':'#302853',en)
   }
 }

 // Round-cheeked profile. All brows and spots ride the actual surface.
 function face(i,fur,dark,c,light){
   const W=[28.3,30.4,25.9][i],H=[23.1,22.68,23.35][i],D=[23.8,23.21,22.8][i],Y=142,Z=-56.5
   function width(y){return W*(1-.066*y+.068*exp(-((y+.31)**2)*10))}
   function skin(x,y){
     const q=(y-Y)/H
     return Z+D*sqrt(Math.max(.00001,1-q*q-(x/width(q))**2))
   }
   const dome=new T.SphereGeometry(1,56,35),p=dome.attributes.position
   for(let j=0;j<p.count;j++)p.setXYZ(j,p.getX(j)*width(p.getY(j)),p.getY(j)*H,p.getZ(j)*D)
   // Analytic profile normals keep the cap poles and UV seam continuous.
   const normal=dome.attributes.normal,tmp=new T.Vector3()
   for(let j=0;j<p.count;j++){
     const q=p.getY(j)/H,w=width(q),dw=(width(q+.001)-width(q-.001))*500
     tmp.set(p.getX(j)/(w*w),(q-p.getX(j)**2*dw/(w**3))/H,p.getZ(j)/(D*D)).normalize()
     normal.setXYZ(j,tmp.x,tmp.y,tmp.z)
   }
   mesh(dome,[0,Y,Z],fur)
   // Curved coloured panels. Matched across the cheek so the markings
   // read as a continuous coat even in profile.
   function spot(x,y,w,h,a,col,relief=.12,z=.084,slant=0,k=22){
     let ps=[x,y,skin(x,y)+z+relief],id=[]
     for(let j=1;j<=5;j++)for(let l=0;l<k;l++){
       const t=tau*l/k,u=j*C(t)*w/5*(1+slant*S(t)*j/5),b=j*S(t)*h/5
       const X=x+u*C(a)-b*S(a),B=y+u*S(a)+b*C(a)
       ps.push(X,B,skin(X,B)+z+relief*(1-j*j/25))
       const m=(j-1)*k+l+1,q=(j-1)*k+(l+1)%k+1
       if(j===1)id.push(0,m,q);else id.push(m-k,m,q,m-k,q,q-k)
     }
     mesh(geo(ps,id),zero,col)
   }
   const pad=i===1?'#ffe0b7':'#fff5d9',lip=i===2?'#bf6968':i===1?'#2a1922':'#87372d'
   for(let s of [-1,1]){
     if(i===1){
       spot(s*13.5,140.7,10.71,8.75,-s*.66,'#692b25',.27,.11,-.18)
       spot(s*10.71,142,6.72,5.38,-s*.55,'#401e26',.21,.39)
       spot(s*11.23,151.57,4.94,2.24,s*.24,pad,.31,.17)
       spot(s*20.57,146,3,6.89,s*.56,pad,.21,.44)
       spot(s*18,130.2,6.68,2.8,s*.49,pad,.28,.28)
       for(let j=0;j<3;j++)sweep([[s*22,141-j*4,-49],[s*29,140-j*4,-48],[s*(35.7-j),141-j*5.43,-49]],[[6,7],[3.75,4],.12],j===0?dark:pad,mat,12,12)
     }
     if(i===0){
       for(let j=0;j<3;j++)spot(s*(22.71-j*.53),136.02+j*4.97,5.24,1.03,.36*s,dark,.18,.11)
       spot(s*5.31,156.94,1.81,5.72,-s*.21,dark,.14,.09,.37)
       spot(s*10.49,149.51,3.08,.86,s*.165,nut,.2,.23)
       for(let j=0;j<2;j++)spot(s*(21.36+j*1.7),146.31+j*3.56,3.21,.7,.22*s,ivory)
     }
     if(i===2){
       spot(s*9.37,153.08,3.58,.74,-s*.23,'#ae6550')
       spot(s*18.47,137.29,4.12,2.69,s*.1,'#f9bead')
     }
     spot(s*(i===2?14.85:16.2),135.2,4.1,1.99,s*.117,i===1?'#c76851':'#f58977',.32,.66)
     for(let j=0;j<3;j++)spot(s*(14.93+j*1.06),135.03,.255,.71,-.3,ivory,.12,1.11,0,9)
     // Tapered tufts in front of ears.
     if(i<2)for(let j=0;j<3;j++)sweep([[s*18,156-j*2,-48],[s*(19+j*1.27),157.1-j*2,-46],[s*(22+j*1.9),159.3-j*2.7,-47]],[2.4,1.76,.05],fur,mat,7,8)
   }
   if(i===0)spot(0,157.73,2.096,6.99,0,dark,.24,.069,.363)
   if(i===1)spot(0,142,2.88,8.8,0,pad,.11,.083,-.73)
   // Velvet muzzle, rounded chin, raised split lip, nose and freckles.
   oval(0,131.1,-38.1,8.42,5.81,4.77,pad,zero,mat,24)
   for(let s of [-1,1]){
     oval(s*4.25,134.46,-34.82,6.74,4.91,4.39,pad,[0,s*15,s*4],mat,24)
     for(let j=0;j<3;j++){
       let x=5.17+j*1.31,y=134.33+(j===1?.71:0)
       if(i!==2)dot(s*x,y,-30.52-.28*(x-4.2),.33,nut)
     }
     line([[0,134.34,-30.55],[s*1.87,132.74,-30.14],[s*3.84,132.46,-30.45],[s*5.2,133.4,-30.96]],.319,ink,mat,14)
     if(i===0)for(let j=0;j<3;j++)sweep([[s*8.1,134.42-j,-32.23],[s*19.81,135.61-j*2.31,-32.99],[s*(31-j*1.26),137.61-j*4.4,-36.89]],[.19,.165,.045],'#684032',mat,12,5)
   }
   if(i===1){
     oval(0,131.4,-30.96,3.69,3.27,1.11,ink,zero,mat,20)
     oval(0,130.07,-30.01,2.69,1.52,.47,pink)
     for(let s of [-1,1])sweep([[s*2.61,132.78,-29.91],[s*2.56,132.16,-29.84],[s*2.34,131.49,-29.76]],[.62,.51,.04],white,mat,7,9)
   }else if(i===2){
     for(let s of [-1,1])oval(s*.945,132.12,-30.41,.916,1.663,.61,white,[0,0,-4*s],en,16)
   }else{
     oval(0,131.38,-31.17,2.5,2.19,1.17,ink,zero,mat,20)
     oval(.61,130.12,-30.16,1.77,1.39,.56,pink,[0,0,16])
   }
   line([[0,135.79,-29.95],[0,134.24,-30.17]],.331,ink)
   oval(0,136.44,-30.47,i===2?1.94:2.94,i===1?2.038:1.696,1.68,lip,zero,en,20)
   oval(0,135.62,-30.43,i===2?1.39:1.9,1.51,1.45,lip,zero,en,16)
   oval(-.77,136.99,-28.946,.66,.308,.282,pink)
   // Fine cheek fluff and brow tufts soften the outline against sunlight.
   if(i!==1)for(let s of [-1,1])for(let j=0;j<6;j++){
     let t=.08*j+.086,y=Y-H*t,x=width(-t)*sqrt(1-t*t),d=j%2?.937:1.69
     sweep([[s*(x-3.32),y+.99,Z+.19],[s*(x-.05),y,Z+.41],[s*(x+d),y-.81-j*.074,Z+.36]],[[1.91,1.7],[.84,.98],.04],fur,mat,6,7)
   }
   // A few soft locks below the ears break up the round outline.
   if(i!==1)for(let s of [-1,1])for(let j=0;j<3;j++){
     const x=s*(13.82+j*2.52),y=121.29+j*1.29
     sweep([[x*.87,y+6.82,-53],[x,y+2.96,-53],[x*1.106,y+.96,-53]],[[2.67,3.07],[2.21,2.62],.036],fur,mat,9,11)
   }
   group='guesteye'+i; origin=[0,[142.04,141.81,142.94][i],-35]
   // Glass eyes. Iris and the two porcelain catchlights remain legible
   // in shadow, while the cornea also receives the live specular.
   for(const s of [-1,1]){
     const x=s*[11.7,11.55,10.88][i],y=[142.04,141.81,142.94][i],z=skin(x,y)+.23
     const r=[0,s*16,0],iris=['#638578','#b56229','#714d39'][i]
     oval(x,y,z,4.54,5.61,3.09,black,r,en,24)
     oval(x+.31*s,y-.67,z+1.21,4.03,4.81,2.38,iris,r,en,22)
     oval(x+.46*s,y+.48,z+1.91,3.43,4.07,2.19,black,r,en,20)
     dot(x+.37*s-1.16,y+2.26,z+3.59,1.162,white,en,14)
     dot(x+.42*s+1.76,y-.92,z+3.74,.559,white,en)
     oval(x+.47*s-.3,y-3.43,z+2.87,1.03,.485,.19,i===0?'#a5dbb9':'#f6ba76',r,en)
     if(i===2)for(let j=0;j<2;j++)sweep([[x+s*2.8,y+3-j,z+1.25],[x+s*4.27,y+3.87-j,z+1.06],[x+s*(5.32+j),y+5.24-1.42*j,z+.85]],[.41,.354,.051],ink,mat,8,6)
   }
   group='guesthead'+i;origin=[0,118,-59]
   // Each silhouette can be read at the far end of the street.
   for(let s of [-1,1]){
     if(i===2){
       const lineEar=s<0?[[s*9,154,-61],[s*13,164,-61],[s*14,175,-60],[s*15,183,-58],[s*15,186,-57]]:[[9,154,-61],[15,165,-59],[22,174,-57],[29,175,-53],[33,169,-50],[32,164,-49]]
       const rr=s<0?[[4,3],[7.19,4.9],[7.48,5.01],[5.23,3.55],.14]:[[4,3],[7.3,5],[7.07,5],[6.2,4],[4.64,3.83],.15]
       sweep(lineEar,rr,fur,mat,33,22)
       sweep(s<0?[[-11,159,-57.63],[-13,166,-56.87],[-14,175,-55.26],[-15,182,-54.97],[-15,184,-55]]:[[11,159,-57],[15,165,-54.38],[22,174,-52.63],[29,175,-48.61],[33,169,-46.33],[32,166,-46.6]],s<0?[.26,[3.64,.91],[4.19,1.12],[2.61,.989],.18]:[.18,[3.79,.92],[4.08,1.2],[3.39,1.59],[2.83,.99],.15],'#f69991',mat,32,16)
       ring(s*10.54,142.87,-31.1,8.58,.61,'#473336',en,[0,s*15,0],40,8)
       ring(s*10.54,142.87,-30.91,8.57,.32,brass,gold,[0,s*15,0],40,7)
       line([[s*18.74,143,-33.36],[s*24.7,143.23,-43.1],[s*26,143.73,-52.4],[s*24.17,142.1,-63.43]],.63,nut)
       dot(s*18.71,143,-33.09,1.01,brass,gold)
     }else{
       const points=[[s*15.33,151,-60],[s*18.46,158,-61],[s*21.98,165,-62],[s*24.66,171,-63],[s*25.36,173,-63]]
       const rr=i===1?[[9,7],[12.12,9.38],[10.04,7.39],[5.91,4.27],.12]:[[9,7],[10.1,8],[6.49,6],[3.16,2.57],.16]
       sweep(points,rr,i===1?ivory:fur,mat,34,25)
       sweep([[s*18,154,-53],[s*20.5,160,-54],[s*23.56,166,-56.47],[s*25,170,-59.25]],[[2,2],[7.38-i,3.2],[3.64,2.5],.18],i===1?ink:'#d2634e',mat,21,14)
       if(!i)oval(s*21.87,161.12,-51.43,3.49,5.79,1.41,pink,[0,0,-s*29])
       for(let j=0;j<3;j++)sweep([[s*(17+j*2.4),154,-49],[s*(18.89+j*2.1),156.7,-49.5],[s*(20.56+j*2.32),158+j,-49.68]],[2.19,1.78,.07],pad,mat,7,8)
     }
   }
   if(i===2){
     line([[-2.83,143,-28.67],[0,144.34,-28.41],[2.83,143,-28.67]],.47,brass,gold)
     for(let j=0;j<3;j++)leaf(-13,159,-51.67,-71+j*39,2.721,9.3,'#517569')
     blossom(-14,159,-49,5.71,c);blossom(-18,155,-49.11,3.67,ivory)
   }else if(i===0){
     // Small postman's flat cap worn on one side.
     oval(5,162,-57,15.78,5.57,14.7,c,[1,0,-9],mat,26)
     oval(6,164.15,-57.42,15.46,5.67,14.43,light,[0,0,-9],mat,28)
     oval(6,160.66,-46,13.72,1.22,8.89,c,[8,0,-9],mat,25)
     dot(6.72,169.42,-57,1.77,c)
     for(let j=-1;j<=1;j++)line([[6,169.71,-56],[5+j*6.61,168.12-j*.94,-49],[5+j*10.21,165.56-j*1.27,-46.37],[5+j*10.33,163.82-j*1.58,-46.21]],.212,c)
     dot(6,162.66,-42.61,1.77,honey,gold)
     line([[-6.49,163.31,-47.18],[-3,163.11,-44],[5,161.47,-42.46],[13,160.22,-43.79],[18,159,-47.26]],.379,honey,mat,28)
     for(let j=-7;j<=7;j++){
       let a=j*.142
       line([[6+13.26*S(a),160.41-2.1*S(a),-46+8.89*C(a)],[6+13.26*S(a+.067),160.41-2.1*S(a+.067),-46+8.89*C(a+.067)]],.189,ivory,mat,3,5)
     }
   }else{
     for(let j=0;j<4;j++)sweep([[-9+4*j,159,-52],[-7+4*j,164,-53],[-2+4*j,167+2*S(j),-54.27],[1+4*j,166+1.21*S(j),-53]],[3.76,3.27,1.461,.1],fur,mat,13,9)
   }
 }

 function body(i,fur,dark,c,light){
   let paw=i===1?'#462332':ivory,cloth=i===0?'#fff0c9':i===1?'#24435a':'#ffd9ab'
   // A crescent of colour beyond the stool.
   if(i===2){
     oval(18,63,-81,13,12,12,white,zero,mat,18)
     for(let j=0;j<7;j++)dot(18+8*S(j),62+8*C(j),-86,6.8,fur)
   }else{
     const path=new T.CatmullRomCurve3([[-9,65,-76],[-36,61,-76],[-44,44,-56],[-42,27,-34],[-47,22,-15],[-58,35,-6],[-60,44,-5]].map(v))
     const coat=i?['#853325',fur,'#662d2b','#e37d39']: [fur,dark,fur,'#ffb24f']
     // All bands share a parallel-transport frame and smooth normals.
     // Each has an identical boundary row; a waved seam breaks up the rings.
     let ps=[],id=[],side=new T.Vector3(0,0,1),N=100,K=20
     for(let j=0;j<=N;j++){
       const t=j/N,u=path.getTangent(t),x=side.clone().cross(u).normalize()
       side.crossVectors(u,x).normalize()
       let r=(i?10.71:5.61)*(.76+.249*S((t+.01)*3.54))
       if(t>.893)r*=sqrt(Math.max(.000001,1-((t-.893)/.107)**2))
       for(let k=0;k<K;k++){
         let a=tau*k/K,f=t+.0053*S(a*4+t*16)*S(PI*t)
         const o=path.getPoint(f)
         ps.push(...o.addScaledVector(x,r*C(a)).addScaledVector(side,r*S(a)).toArray())
         let l=j*K+k,b=j*K+(k+1)%K
         if(j<N)id.push(l,b,b+K,l,b+K,l+K)
       }
     }
     const base=geo(ps,id)
     for(let j=0;j<10;j++){
       const g=new T.BufferGeometry()
       for(let prop of ['position','normal'])
         g.setAttribute(prop,new T.Float32BufferAttribute(base.attributes[prop].array.slice(30*K*j,30*K*j+33*K),3))
       g.setIndex(id.slice(60*K*j,60*K*(j+1)).map(v=>v-10*K*j))
       mesh(g,zero,j===9?ivory:coat[j%4])
     }
   }
   // Soft trunk, dungarees, a pair of kicking feet.
   oval(0,80,-59,25.7,31.26,23.56,c,zero,mat,28)
   oval(0,98,-59,24.73,25.61,21.87,cloth,zero,mat,28)
   oval(0,115,-57.35,18.63,17.05,17.46,fur,zero,mat,28)
   oval(0,89,-40,16.52,17.27,6.17,c,zero,mat,20)
   for(let s of [-1,1]){
     line([[s*12.57,94,-36.3],[s*13.43,102,-40.37],[s*14.72,111,-46.7],[s*15.14,116,-59],[s*17.33,106,-74]],3.64,c,mat,14,9)
     line([[s*13.5,98.21,-34.97],[s*14.16,102,-37.22],[s*15.17,108,-41.11],[s*16.32,114,-46.77]],.317,light)
     dot(s*12.02,97.82,-34.06,2.13,brass,gold);dot(s*12.05,97.87,-32.06,.71,nut)
     oval(s*14.35,64,-41,12.36,12.9,20.69,c,[16,0,0],mat,18)
     let dz=s===1?3:-1
     line([[s*14.61,59,-30],[s*16.02,54,-23],[s*17.53,41+dz,-19]],7.09,fur,mat,11,14)
     oval(s*15.61,57.02,-26.54,10.31,7.83,11.64,c,[16,0,0],mat,20)
     ring(s*15.79,53.86,-24.93,9.61,.639,light,mat,[67,0,0],27)
     oval(s*15.79,53.96,-24.83,9.87,4.48,9.87,c,[-23,0,0],mat,18)
     for(let k=0;k<2;k++)oval(s*17.46,45.29+dz+k*1.8,-20.381-k*.45,7.64,1.91,7.61,k?light:c,[16,0,0],mat,18)
     oval(s*17.56,41+dz,-14.57,9.52,9.1,13.61,paw,[23,s*11,0],mat,18)
     oval(s*17.56,43+dz,-17.57,9.87,7.1,10,c,[0,s*12,0]);for(let j=-1;j<=1;j++)oval(s*18.5+j*4.38,41.1+dz,-4.31-abs(j),3.23,4.84,3.71,paw)
     oval(s*18.4,35.25+dz,-9.29,4.14,3.31,3.48,pink)
   }
   // Matching embroidery on the bib.
   for(let s of [-1,1]){
     for(let j=0;j<6;j++){
       let x=s*(.6+j*1.44),y=94.41-.021*x*x
       let z=-40+6.17*sqrt(1-(x/16.52)**2-((y-89)/17.27)**2)
       oval(x,y,z+.086,.486,.172,.224,light,[0,0,-s*j*3],mat,8)
     }
   }
   // A bias-cut neckerchief follows the neckline, flares over the
   // shoulders, then hangs to one side. Close the cloth back into the
   // shirt, so no rim ever reads as a horizontal disk beneath the chin.
   const scarfColor=[c,'#752335',c][i]
   function scarf(t,f){
     const dip=Math.pow((1+C(t+[.34,-.017,.05][i]))*.5,6.4)
     const scallop=i===2?Math.pow(abs(C(t*6)),.64):0
     const radius=15.27+8.53*f+2.18*S(f*PI)+.55*S(t*5+f*1.7)*S(f*PI)
     const depth=15.61+7.98*f+2.78*S(f*PI)+dip*f*3
     const y=124.36-(10.01+[11.58,4.3,6.03][i]*dip+scallop*3.31)*f-(1-f)*dip*2.81+(i===0?2.6*S(t):.49*S(t))
     return [S(t)*radius,y,-57.36+C(t)*depth]
   }
   for(let [lo,hi,col] of [[0,.54,scarfColor],[.54,.93,i===2?ivory:scarfColor],[.93,1.01,i===0?light:i===1?nut:light]]){
     const pos=[],ids=[],k=104
     for(let j=0;j<=6;j++)for(let q=0;q<k;q++){
       pos.push(...scarf(tau*q/k,lo+j*(hi-lo)/6))
       let a=j*k+q,b=j*k+(q+1)%k
       if(j<6)ids.push(a,a+k,b,a+k,b+k,b)
     }
     mesh(geo(pos,ids),zero,col)
   }
   for(const u of [.51,1]){
     const edge=[]
     for(let k=0;k<=96;k++)edge.push(scarf(tau*k/96,u))
     line(edge,u===1?.556:.28,u===1?i===1?nut:light:ivory,mat,135,7)
   }
   if(i===0){
     for(let j=0;j<18;j++){
       const a=-1.5+j*.16
       line([scarf(a,.843),scarf(a+.047,.843),scarf(a+.089,.843)],.199,ivory,mat,4,5)
     }
     dot(-7.08,108.82,-31.87,2.24,nut);dot(-7.08,106.69,-30.52,3.41,brass,gold,18)
     dot(-7.08,105.86,-27.33,.735,ink)
     for(let s of [-1,1])line([[-7.08,105.86,-27.26],[-7.08+1.35*s,105.86,-27.43],[-7.08+2.3*s,105.86,-28.13]],.195,nut)
     for(let j=0;j<2;j++)sweep([[16,114,-45],[19+j*2,112-j*3,-42],[24.7-j*1.36,112-j*4,-42],[28.41-j*5,114-j*8,-43]],[2.96,3.62,[2.71,2.38],.091],j?light:c)
   }else if(i===1){
     // A smart red bow with double loops and a gold heart clasp.
     for(let s of [-1,1]){
       sweep([[s*2,110.92,-30],[s*7,111.38,-30.9],[s*11.64,111.88,-30.19],[s*13.87,112.97,-31.86]],[2.96,[5.32,3.47],[6.26,4.54],.163],c)
       line([[s*3.71,111,-28.11],[s*6.1,111.27,-27.51],[s*9.11,110.23,-26.61]],.347,light)
     }
     dot(0,110.34,-29,4.19,c,mat,14)
     for(let s of [-1,1])oval(s*.991,110.28,-24.96,1.37,2.39,.65,brass,[0,0,-s*32],gold,16)
   }else{
     for(let j=-2;j<=2;j++){
       const a=j*.5,p=scarf(a,.845)
       dot(...p,.72,brass,gold)
     }
     dot(1.11,109.21,-32.01,3.83,c);blossom(1.11,109.21,-29.45,5.88,c)
     for(let s of [-1,1])leaf(s*3.72,109.17,-30,s*64,1.77,7.11,'#468983')
   }
   if(i===0){
   // Resting paw over the far rim; sleeve meets the shoulder.
   sweep([[-18,102,-57],[-25,99,-51],[-27,96,-44],[-23,96,-34],[-22.55,96,-33.45]],[8.36,9.06,8.42,7.45,4.11],cloth)
   oval(-23.12,96,-34.19,7.92,7.93,3.1,c,[0,29,0],mat,18)
   oval(-22.69,96,-33.52,7.92,7.93,1.1,light,[0,29,0],mat,18)
   line([[-24.47,96,-40.12],[-20,95.89,-32],[-15.66,96.46,-26]],6.01,fur)
   oval(-15.85,95.57,-24.5,7.53,6.48,8.35,paw,zero,mat,18)
   for(let j=-1;j<=1;j++)oval(-15.76+j*4.22,93.16,-18.45-abs(j),2.85,3.84,3.32,paw)
   }else if(i===1){
     // The little gourmand is waiting with a gilt dessert spoon.
     sweep([[-17,103,-57],[-25,99,-52],[-31,94,-41],[-28,100,-31],[-27,102,-29]],[9,9.4,8.9,7.36,5],cloth)
     oval(-28,99,-32,8.5,3.19,8,c,[45,0,-11])
     sweep([[-28,99,-32],[-26,104,-28],[-24,109,-26]],[7,6,5.4],paw)
     oval(-24.71,109.52,-26.55,8.17,8.38,7.4,paw,zero,mat,20)
     line([[-20,102,-21.71],[-26.08,111,-20.88],[-33,124,-21.16]],.83,brass,gold,15,9)
     oval(-34.36,127.87,-21.16,3.54,5.83,1.52,brass,[0,-24,26],gold,23)
     oval(-34.29,127.86,-19.9,2.85,4.54,.363,'#d69944',[0,-24,26],gold,18)
     for(let j=-1;j<=1;j++)oval(-27.01+j*3.74,109.97-j*2.43,-21.26,3.23,3.09,3.58,paw)
   }else{
     // A pocket botanical notebook held against the chest.
     origin=[0,-1.99,0]
     sweep([[-18,102,-57],[-25,96,-49],[-30,94,-40],[-26,96,-30],[-25,97,-29]],[8.84,9.12,8,7.1,4],cloth)
     oval(-26,96,-30,8.41,7.16,3.13,c,[0,23,0])
     line([[-26,97,-32],[-22,98,-24],[-20,99,-21]],5.82,fur)
     for(let [z,w,h,d,col] of [[-27.21,19,24.1,.59,c],[-25.54,18.26,22.86,2.72,ivory],[-23.94,19,24.1,.6,c]]){
       mesh(new T.BoxGeometry(),[-13.51,101.98,z],col,mat,[w,h,d],[0,0,8])
     }
     line([[-24.74,112.34,-25.58],[-23.11,101.1,-25.58],[-21.44,88.89,-25.58]],1.986,c)
     line([[-19.7,110.83,-23.48],[-7.57,112.51,-23.48],[-5.11,93.17,-23.48]],.25,honey)
     blossom(-14.19,105.87,-23.23,4.8,light)
     line([[-14.19,103,-22.9],[-14.16,100,-23],[-12.3,97.44,-23]],.319,honey)
     leaf(-14.35,100.42,-22.68,68,1.29,5.22,'#89bc8a')
     oval(-21.91,98.06,-19.86,7.18,6.74,5.58,fur,zero,mat,18)
     for(let j=-1;j<=1;j++)oval(-17.16+j*.46,99+j*3.43,-18.34,3.6,2.22,3.23,ivory,[0,0,-10])
   }
   // Separate greeting arm. A round socket allows it to swing as a unit.
   group='guestpaw'+i;origin=[21.6,102.6,-55.3]
   dot(21.6,102.6,-55.3,9.49,cloth,mat,17)
   sweep([[21.6,102.6,-55.3],[28.81,99,-48],[34.5,100.76,-43],[36.7,104,-40]],[9,9.1,8.34,7.1],cloth)
   sweep([[34.88,101.21,-42],[39.47,108,-37],[42.38,115,-34],[43.22,121.7,-33]],[7.54,6.54,6.39,7.17],i===1?paw:fur)
   oval(35.94,102.01,-41.45,9.39,5.18,8.66,cloth,[30,0,-37],mat,18)
   oval(37.39,104.46,-39.37,9.21,3.08,9.13,c,[30,0,-37],mat,20)
   oval(37.86,105.16,-39.06,9.13,1.14,9.15,light,[30,0,-37],mat,22)
   oval(42.61,117.911,-34,8.41,6.76,7.45,paw,zero,mat,18)
   oval(42.51,122,-33.48,9.83,10.43,7.79,paw,zero,mat,22)
   oval(42.39,121.39,-26.41,5.27,4.51,1.74,pink,zero,mat,16)
   for(let j=-1;j<=1;j++){
     let x=42.51+5.55*j,y=131.11-abs(j)*1.46,z=-32.24
     oval(x,y,z,3.85,4.77,4.19,paw,[0,0,-j*18],mat,17)
     oval(x,y+.17,z+3.63,2.18,2.51,1.01,pink)
   }
   oval(34.81,121.08,-33,4.36,4.84,5.36,paw,[0,0,27])
   dot(34.81,121.93,-28.48,1.73,pink)
 }
 const palette=[
   ['#f89335','#b34521','#176358','#80ddb0'],
   ['#c14b20','#85311e','#b53e25','#ff9381'],
   ['#fff0d7','#9b6e50','#355b89','#95cdec']
 ]
 for(let i=0;i<3;i++){
   const [fur,dark,c,light]=palette[i]
   group='guest'+i;origin=zero
   table(i,c,light);body(i,fur,dark,c,light)
   group='guesthead'+i;origin=[0,118,-59]
   face(i,fur,dark,c,light)
 }
}
