// Morning street. The previous layer already owns both the front sign and
// the inspection discs. Keep those unmodified, including their own seed.
import original from './pavementXXIII.mjs'
export default function pavementXXVI(T,add,solid){
  original(T,add,solid)
  let state=220325
  const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
  const between=(a,b)=>a+(b-a)*rand(),choose=a=>a[Math.floor(rand()*a.length)]
  const {sin,cos,PI,hypot,min,max}=Math
  const batch=new Map(),bed=-.018,walk=-.001
  const at=(p,h)=>[p[0],h,p[1]]
  // Direct world-space geometry, grouped by existing material and tint.
  function face(c,a,b,d,e,mat='plastic'){
    const key=mat+c
    if(!batch.has(key))batch.set(key,{mat,c,pos:[],ix:[]})
    const {pos,ix}=batch.get(key),off=pos.length/3
    pos.push(...a,...b,...d);ix.push(off,off+1,off+2)
    if(e){pos.push(...e);ix.push(off,off+2,off+3)}
  }
  const tar=['#393837','#353439','#3e3c3a','#333437'],lip=['#555451','#515051','#484848']
  const cement=['#6c6356','#756d60','#60594f']
  // Hairline joints meander between hand-placed controls. A broken bevel
  // appears on only one shoulder. All heights taper into the road plane.
  function split(guide,width,ground=bed,offset=0){
    const points=[guide[0]],slab=ground===walk
    for(let j=1;j<guide.length;j++){
      const a=guide[j-1],b=guide[j],dx=b[0]-a[0],dz=b[1]-a[1]
      const length=hypot(dx,dz),N=max(2,Math.round(length/.039))
      for(let k=1;k<=N;k++){
        const t=k/N,side=k===N?0:between(-.22,.22)/N
        points.push([a[0]+dx*t-dz*side,a[1]+dz*t+dx*side])
      }
    }
    let prev
    const side=rand()>.5?1:-1
    for(let k=0;k<points.length;k++){
      const a=points[max(0,k-1)],b=points[min(points.length-1,k+1)],q=points[k]
      const u=k/(points.length-1),taper=min(1,(1.018-u)*4)*(.63+.37*sin(u*PI))
      const w=width*taper*between(.29,.69),f=w/hypot(b[0]-a[0],b[1]-a[1])
      const pt=(s,h)=>[q[0]+(a[1]-b[1])*f*s,ground+offset+h,q[1]+(b[0]-a[0])*f*s]
      const row=[pt(-1,.00038),pt(0,.00065),pt(1,.00047),pt(side*between(1.4,3.12),.00012)]
      if(prev){
        const c=choose(slab?cement:tar)
        face(c,prev[0],prev[1],row[1],row[0])
        face(c,prev[1],prev[2],row[2],row[1])
        if(rand()>.31){
          const l=choose(slab?['#9d907a','#847562']:lip)
          if(side>0)face(l,prev[2],prev[3],row[3],row[2])
          else face(l,prev[3],prev[0],row[0],row[3])
        }
      }
      prev=row
    }
  }
  // A broken corner at the iron channel. The drain beds, gutter boat,
  // painted crossings and actual manhole are deliberately left uncovered.
  split([[4.707,3.454],[4.735,3.469],[4.746,3.564],[4.843,3.672],[4.831,3.72],[5.028,3.812],[5.113,3.969],[5.321,4.082],[5.352,4.144]],.014)
  split([[4.843,3.672],[4.724,3.743],[4.624,3.747],[4.522,3.828]],.007,bed,.00014)
  split([[5.028,3.812],[5.071,3.763],[5.202,3.756],[5.323,3.65],[5.354,3.563]],.008,bed,.00012)
  split([[3.152,4.494],[3.079,4.644],[2.917,4.701],[2.826,4.807],[2.783,4.779],[2.664,4.881]],.012)
  split([[3.079,4.644],[3.088,4.719],[2.985,4.911],[2.997,4.985]],.006,bed,.00011)
  split([[-2.726,5.93],[-2.65,5.974],[-2.575,6.139],[-2.386,6.212],[-2.249,6.192],[-2.149,6.274],[-2.119,6.388],[-2.029,6.477],[-2.109,6.643]],.013)
  split([[-2.386,6.212],[-2.453,6.326],[-2.445,6.434],[-2.51,6.494]],.006,bed,.00012)
  split([[-3.382,2.927],[-3.352,2.807],[-3.218,2.75],[-3.179,2.691],[-3.083,2.692],[-2.96,2.557]],.006,walk)
  split([[1.467,2.619],[1.267,2.708],[1.114,2.691],[1.022,2.716],[1.04,2.782],[.927,2.87],[.805,2.918]],.007,walk)
  split([[1.114,2.691],[1.026,2.641],[1.02,2.58]],.003,walk,.00013)
  split([[3.462,2.902],[3.578,2.815],[3.738,2.799]],.006,walk)
  // Faint remnants of a removed loading bay, on the approach side only.
  // The broken strokes are shallow, worn down to different widths. No
  // repeated dots or decorative traffic symbols near the delivery targets.
  function faded(a,b,width,paint,y=bed+.00084){
    const dx=b[0]-a[0],dz=b[1]-a[1],L=hypot(dx,dz)
    const N=max(4,Math.ceil(L/.043))
    const pt=(t,w)=>at([a[0]+t*dx-w*dz/L,a[1]+t*dz+w*dx/L],y)
    let prev
    for(let i=0;i<=N;i++){
      const t=i/N,s=width*(.29+.158*sin(4.3*t+.39))*(i===0||i===N?.63:1)
      const row=[pt(t,-s*between(.54,1.25)),pt(t,s*between(.67,1.11))]
      if(i&&rand()>.128){
        const c=choose(paint)
        face(c,prev[0],prev[1],row[1],rand()>.166?row[0]:null)
      }
      prev=row
    }
  }
  const chalk=['#8a8778','#999484','#a8a18e','#857f72']
  faded([-1.79,3.659],[-1.775,4.219],.046, chalk)
  faded([-1.755,4.232],[-1.56,4.224],.057,chalk)
  faded([-1.763,4.233],[-1.865,4.237],.052,chalk)
  faded([-5.446,3.619],[-5.438,3.998],.049,chalk)
  faded([-5.427,4.015],[-5.196,4.016],.05,chalk)
  // A patch of exposed stone beneath the rubber rub along the yellow
  // lane edge. The asphalt layer here sits above the old paint, not in it.
  const buff=['#625e55','#575750','#635d54','#706659']
  for(const [x,z,l,w] of [[-4.03,3.506,.328,.021],[-3.711,3.539,.146,.023],[-1.127,3.54,.197,.025],[.627,3.494,.221,.02],[3.832,3.498,.163,.019],[5.475,3.546,.36,.017]]){
    faded([x,z],[x+l,z+between(-.006,.004)],w,buff,-.01621)
  }
  // Two narrow rectangular keys and a flush brass valve-tag set in the
  // walk. The recess has rounded sides and a small oxidised chamfer.
  function marker(cx,cz,turn){
    const cs=cos(turn),sn=sin(turn)
    const q=(x,z,y)=>[cx+cs*x-sn*z,y,cz+sn*x+cs*z]
    const circle=(x,z,r,y,n=16)=>Array.from({length:n},(_,k)=>q(x+r*cos(2*PI*k/n),z+r*sin(2*PI*k/n),y))
    function rim(a,b,c,m){
      for(let i=0;i<a.length;i++){const j=(i+1)%a.length;face(c,a[i],b[i],b[j],a[j],m)}
    }
    function fill(a,o,c,m){for(let i=0;i<a.length;i++)face(c,o,a[(i+1)%a.length],a[i],null,m)}
    const outline=(r,y)=>Array.from({length:20},(_,i)=>{
      const a=Math.floor(i/5),t=(a+(i%5)*.25)*PI*.5
      return q((a===0||a===3?.102:-.102)+r*cos(t), (a<2?.052:-.052)+r*sin(t),y)
    })
    const a=outline(.026,-.00083),b=outline(.022,.00031),c=outline(.016,.00048),d=outline(.012,.00142)
    rim(a,b,'#48443b','plastic');rim(b,c,'#72695e','metal');rim(c,d,'#393936','metal');fill(d,q(0,0,.00142),'#605b4e','metal')
    for(const s of [-1,1]){
      const x=s*.095
      fill(circle(x,0,.012,.00178),q(x,0,.00178),'#363634','metal')
      fill(circle(x,0,.008,.00206,6),q(x,0,.00206),'#a19372','metal')
      face('#373433',q(x-.005,-.002,.0024),q(x-.005,.002,.0024),q(x+.005,.002,.0024),q(x+.005,-.002,.0024),'metal')
      for(let i=-2;i<=2;i++){
        const z=i*.021,x=s*.06
        face('#34332e',q(x-.013,z-.004,.00183),q(x-.013,z+.004,.00183),q(x+.013,z+.004,.00183),q(x+.013,z-.004,.00183),'metal')
      }
    }
    const bezel=circle(0,0,.043,.00163,24),button=circle(0,0,.036,.00257,24)
    rim(bezel,button,'#947041','metal');fill(button,q(0,0,.00257),'#ab8648','metal')
    rim(circle(0,0,.028,.00298),circle(0,0,.025,.00302),'#695234','metal')
    for(const s of [-1,1]){
      const path=[q(.003*s,-.009,.00311),q(-.003*s,-.009,.00311),q(-.016*s,.01,.00311),q(-.011*s,.01,.00311)]
      if(s<0)path.reverse()
      face('#64492e',...path,'metal')
    }
  }
  marker(-2.241,2.756,.013)
  marker(5.218,2.746,-.031)
  for(const {mat,c,pos,ix} of batch.values()){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setIndex(ix);g.computeVertexNormals()
    add(g,{color:c},mat,'shopXX',true)
  }
}
