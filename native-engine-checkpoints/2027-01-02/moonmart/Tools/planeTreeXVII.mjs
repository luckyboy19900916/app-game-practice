// Two wind-pruned plane trees. Each pollard has its own hand-drawn scaffold;
// only the short lateral shoots, petioles and leaf variations are seeded.
export default function planeTreeXVII(T,add){
 const {PI,sin,cos,max,min,abs,floor}=Math,tau=2*PI
 let seed=303023
 const rnd=()=> (seed=seed*48271%2147483647)/2147483647
 const pick=a=>a[floor(rnd()*a.length)],range=(a,b)=>a+(b-a)*rnd()
 const v=(...p)=>new T.Vector3(...p),up=v(0,1,0)
 let grain=54313
 const woodNoise=()=> (grain=grain*16807%2147483647)/2147483647
 const bark=['#644938','#534337','#775b41','#594639','#70553d']
 const colors=['#354b28','#485921','#586e2e','#657329','#80862d','#ab932f','#d39a29','#e5b439','#efbe48']
 const store=new Map()
 let near=false
 function put(p,idx,c,mat='oak',uv){
  const key=c+mat
  let m=store.get(key)
  if(!m||m.p.length>135000){
   if(m)send(m)
   store.set(key,m={p:[],ix:[],u:[],c,mat})
  }
  const n=m.p.length/3
  for(const pt of p){
   const z=!near&&pt.y<1.6?2.745+(pt.z-2.745)*.77:pt.z
   m.p.push(pt.x,pt.y,z)
   if(!uv)m.u.push((pt.x+.67*pt.z)*1.26,-pt.y*.67)
  }
  if(uv)m.u.push(...uv)
  for(const i of idx)m.ix.push(n+i)
 }
 function send({p,ix,u,c,mat}){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(u,2))
  g.setIndex(ix);g.computeVertexNormals()
  add(g,{color:c},mat,'planeXVII',true)
 }
 function limb(path,thick,end=.018,n=7){
  const rings=[]
  const step=thick>.053?3:1
  if(step===3)path=new T.CatmullRomCurve3(path).getPoints((path.length-1)*step)
  let side=null
  const twist=range(-.22,.22),palette=Array.from({length:n},()=>pick(bark))
  for(let i=0;i<path.length;i++){
   const p=path[i],f=i/(path.length-1),axis=path[min(i+1,path.length-1)].clone().sub(path[max(0,i-1)]).normalize()
   if(!side)side=abs(axis.z)>.8?v(1,0,0):v(0,0,1)
   side.addScaledVector(axis,-side.dot(axis)).normalize()
   const cross=axis.clone().cross(side)
   const ring=[]
   const r=end+(thick-end)*(1-f)**1.34
   for(let j=0;j<n;j++){
    const a=tau*j/n+twist*i/step,radius=r*(.96+.069*sin(j*2.73+i*.41/step)+.048*cos(3*a+f))
    ring.push(p.clone().addScaledVector(side,cos(a)*radius).addScaledVector(cross,sin(a)*radius))
   }
   rings.push(ring)
  }
  for(let j=0;j<n;j++){
   const pts=[],ix=[]
   for(const ring of rings){
    const a=ring[j],b=ring[(j+1)%n],i=pts.length
    if(i)ix.push(i-2,i-1,i,i,i-1,i+1)
    pts.push(a,b)
    if(i&&thick>.079){
     // Mottled exfoliation follows the quad rather than a planar projection.
     const L=pts[i-2],R=pts[i-1]
     const N=R.clone().sub(L).cross(a.clone().sub(L)).normalize().multiplyScalar(.0019)
     const evalAt=(u,w)=>L.clone().lerp(R,u).lerp(a.clone().lerp(b,u),w).add(N)
     const n=1+floor(woodNoise()*1.33)
     for(let k=0;k<n;k++){
      const u=.24+woodNoise()*.54,w=.25+woodNoise()*.46
      const sx=.064+.136*woodNoise(),sy=.07+.13*woodNoise()
      const pts=[evalAt(u,w)],ix=[]
      for(let q=0;q<9;q++){
       const a=q*tau/9
       pts.push(evalAt(u+sx*(cos(a)*(.61+.62*woodNoise())+.24*sin(a)),w+sy*sin(a)*(.61+.52*woodNoise())))
       ix.push(0,q+1,1+(q+1)%9)
      }
      put(pts,ix,['#462f1d','#867452','#908366','#5b5a37'][floor(woodNoise()*4)])
     }
    }
    if(i&&thick>.094&&i%(2*step)===0&&rnd()<.67){
     const prev=pts[i-2].clone().lerp(pts[i-1],.46)
     const mid=a.clone().lerp(b,.4)
     const d=prev.clone().lerp(mid,range(.23,.67))
     const across=b.clone().sub(a),lift=across.clone().cross(mid.clone().sub(prev)).normalize().multiplyScalar(.002)
     d.add(lift)
     const h=mid.clone().sub(prev).multiplyScalar(range(.09,.21))
     const at=(s,t)=>d.clone().addScaledVector(across,s).addScaledVector(h,t)
     put([at(-.16,-.8),at(.12,-1),at(.36,-.3),at(.19,.34),at(.21,1),at(-.16,.61),at(-.36,.3),at(-.25,-.2)],[0,1,2,0,2,3,0,3,5,5,3,4,5,6,0,0,6,7],pick(['#947a55','#9b8c6a','#b9aa7e','#3e372c']))
    }
   }
   put(pts,ix,palette[j])
  }
 }
 function guarded(p){
  if(near)return p.y<2.78||p.x>2.98||p.z<8.86
  return p.y>7.04||p.z<1.27||p.x> -7.83&&p.y<5.59||p.x> -6.49||p.y<3.98&&p.x> -10.41
 }
 function leaf(p,a,size,tone){
  const ax=v(cos(a),range(-1.19,.51),sin(a)).normalize()
  const side=v(-sin(a),range(-.59,.64),cos(a)).normalize()
  const mid=p.clone().addScaledVector(ax,size*.43);mid.y+=size*.155
  const pt=(s,f,h)=>p.clone().addScaledVector(side,s*size).addScaledVector(ax,f*size).addScaledVector(up,h*size)
  const pts=[p,mid,pt(-.46,.056,-.058),pt(-.33,.34,.01),pt(-.686,.594,-.081),pt(-.284,.558,.03),pt(-.127,.84,.017),pt(0,1.13,-.066),pt(.16,.81,.012),pt(.27,.54,.031),pt(.66,.6,-.057),pt(.31,.32,.014),pt(.43,.04,-.063)]
  if(near&&p.x>.1&&p.z<11.23&&p.y<4.1&&(p.y-1.64)<.86*((3.85-p.x)*.317+(11.5-p.z)*.948)){
   // Closer leaves have shoulders, rounded serrations and secondary points.
   const outline=[[-.26,.015],[-.47,.024],[-.415,.118],[-.485,.134],[-.348,.269],[-.31,.342],[-.592,.451],[-.535,.464],[-.677,.622],[-.532,.591],[-.562,.665],[-.296,.538],[-.251,.707],[-.168,.662],[-.182,.865],[-.11,.809],[0,1.106]]
   const loop=outline.concat(outline.slice(0,-1).reverse().map(([u,w])=>[-u,w]))
   const verts=[p,mid,...loop.map(([u,w])=>pt(u,w,.126*sin(w*3.1)-.28*u*u-.114*w*w))]
   const uv=[.5,0,.5,.38,...loop.flatMap(([u,w])=>[.5+u*.693,w*.886])]
   const ix=[1,0,2,1,verts.length-1,0]
   for(let j=2;j<verts.length-1;j++)ix.push(1,j,j+1)
   put(verts,ix,colors[min(8,max(0,tone+pick([-1,-1,0,0,0,1,1,2])))],'canopy',uv)
   return
  }
  if(p.y>4.86||near&&p.z>11.55){
   // Smaller silhouettes away from the camera retain the outer lobes.
   const reduced=[pts[0],pts[1],pts[2],pts[4],pts[5],pts[7],pts[9],pts[10],pts[12]]
   const ix=[1,0,2,1,8,0]
   for(let j=2;j<8;j++)ix.push(1,j,j+1)
   put(reduced,ix,colors[min(8,max(0,tone+pick([-1,-1,0,0,0,1,1,2])))],'canopy',
    [.5,0,.5,.38,.21,.04,.058,.52,.315,.50,.5,1,.68,.47,.928,.51,.78,.034])
   return
  }
  const uv=[.5,0,.5,.38]
  for(let i=2;i<pts.length;i++){
   const d=pts[i].clone().sub(p)
   uv.push(.5+d.dot(side)*.65/size,d.dot(ax)*.88/size)
  }
  const ix=[1,0,2,1,12,0]
  for(let j=2;j<12;j++)ix.push(1,j,j+1)
  put(pts,ix,colors[min(8,max(0,tone+pick([-1,-1,0,0,0,1,1,2])))],'canopy',uv)
 }
 function spray(root,direction,length,dye){
  const tip=root.clone().addScaledVector(direction,length)
  tip.y+=range(-.29,.18)
  if(guarded(tip))return
  const mid=root.clone().lerp(tip,.5).add(v(range(-.08,.08),.11,range(-.08,.08)))
  limb([root,mid,tip],.009,.0024,4)
  for(let i=0;i<4;i++){
   const start=i<2?root.clone().lerp(mid,.3+.35*i):mid.clone().lerp(tip,.15+.66*(i-2))
   const a=i*2.4+Math.atan2(direction.z,direction.x)
   const end=start.clone().add(v(cos(a)*range(.17,.33),range(-.18,.22),sin(a)*range(.17,.33)))
   if(guarded(end))continue
   limb([start,end],.0038,.0015,3)
   for(let j=0;j<7;j++){
    const origin=start.clone().lerp(end,(j+1)/7)
    leaf(origin,a+2.39996*j+range(-.45,.45),range(.085,.186),dye)
   }
  }
 }
 function sprayHead(p,reach,dye,number){
  const bias=rnd()*tau
  for(let i=0;i<number;i++){
   const a=bias+i*2.4,h=range(-.62,.91)
   const dir=v(cos(a),h,sin(a)).normalize()
   const q=p.clone().addScaledVector(dir,reach*range(.32,.82))
   if(guarded(q))continue
   const mid=p.clone().lerp(q,.48).add(v(range(-.08,.08),.08,range(-.08,.08)))
   limb([p,mid,q],.021,.006,5)
   for(let j=0;j<3;j++){
    const t=a+range(-1.43,1.43)
    spray(q,v(cos(t),range(-.68,.95),sin(t)).normalize(),reach*range(.31,.67),dye+(h>.4?1:0))
   }
  }
 }
 function branch(radius,points,reach,dye,count){
  const path=points.map(a=>v(...a))
  limb(path,radius,.021,radius>.14?12:8)
  if(!reach)return
  sprayHead(path.at(-1),reach,dye,count)
  if(path.length>=4)sprayHead(path.at(-2),reach*.62,max(0,dye-1),3)
 }
 function roots(x,y,z,r){
  for(let j=0;j<9;j++){
   const a=j*2.4,b=a+range(-.48,.48)
   const pt=(t,h,k)=>[x+cos(t)*r*k,y+h,z+sin(t)*r*k*.68]
   branch(.066,[pt(a,.26,.33),pt(a,.09,.6),pt(b,.026,.92),pt(b,-.021,1.3)])
  }
 }
 // North footway. Stay below the conductors, to the left of the lamp.
 roots(-10.92,-.001,2.77,.174)
 branch(.231,[[-10.92,-.04,2.765],[-10.91,.28,2.75],[-10.96,1.17,2.74],[-10.87,2.32,2.75],[-10.67,2.91,2.75],[-10.89,3.81,2.67],[-10.46,4.66,2.72],[-10.17,5.45,2.49],[-10.34,6.21,2.32]],1.02,2,9)
 branch(.117,[[-10.7,2.87,2.74],[-10.04,3.48,2.86],[-9.84,4.18,3.23],[-9.17,4.82,3.14],[-8.88,5.51,3.22]],.98,5,10)
 branch(.074,[[-9.18,4.82,3.14],[-8.68,5.62,2.88],[-8.19,6.09,2.73]],.84,5,9)
 branch(.064,[[-10.03,3.48,2.86],[-9.75,3.84,2.21],[-9.54,4.58,1.98]],.77,3,8)
 branch(.089,[[-10.88,3.8,2.67],[-11.65,4.27,2.53],[-12.29,4.46,2.54],[-12.77,5.05,2.14]],1.08,1,7)
 branch(.092,[[-10.82,2.46,2.75],[-11.21,3.42,3.26],[-11.39,3.77,3.93],[-11.13,4.42,4.36]],.88,2,8)
 branch(.072,[[-10.49,4.63,2.72],[-10.66,5.12,3.43],[-10.24,5.58,4.17]],1.1,3,8)
 branch(.075,[[-10.88,3.8,2.67],[-11.59,4.76,2.61],[-11.85,5.93,2.98]],1.09,3,8)
 // South footway. Sweeping boughs cross only the upper-left of the view.
 near=true
 roots(-.82,-.0225,12.99,.307)
 branch(.26,[[-.82,-.068,12.99],[-.84,.37,12.98],[-.8,1.41,12.94],[-.74,2.26,12.84],[-.53,3.09,12.64],[-.78,4.05,12.72],[-.58,4.78,12.37],[-.42,5.79,12.26]],1.24,2,8)
 branch(.141,[[-.73,2.43,12.79],[-.16,2.97,12.28],[.24,3.41,11.6],[.86,3.49,10.88],[1.38,3.59,10.36],[1.81,3.46,9.79]],.78,5,7)
 branch(.059,[[.86,3.49,10.88],[1.48,3.66,10.76],[2.14,3.59,10.36]],.72,4,6)
 branch(.089,[[.23,3.41,11.6],[.04,3.72,10.84],[.49,3.91,10.11],[.53,3.8,9.52]],.87,3,8)
 branch(.115,[[-.53,3.09,12.64],[-1.42,3.64,12.08],[-2.17,4.28,11.7],[-2.69,4.53,10.97]],1.09,2,7)
 branch(.109,[[-.77,4.04,12.72],[.09,4.55,12.53],[1.11,4.61,12.85],[1.73,4.96,12.47]],1.08,2,8)
 branch(.078,[[-.57,4.78,12.37],[-.28,4.96,11.39],[.5,5.48,10.8]],1.14,3,6)
 for(const m of store.values())send(m)
}
