// Curved walnut tea tray with a fluted brass lip and coloured saucers.
// The same cup and foam assemblies move from the grinder to this tray,
// and then onwards to each table. Units here are centimetres.
export default function carry(T, add) {
 let group='runnertray'
 const walnut='#5c2a1d', ebony='#24181a', rim='#da9951', tea='#1a574e', rose='#c54930',bell='#38658d',milk='#ffebbc'
 const cube=new T.BoxGeometry(),sph=new T.SphereGeometry(1,12,8),metal='polish',base='butcher'
 const part=(g,p,c,mat='plastic',s=[1,1,1],r=[0,0,0])=>add(g,{p:p.map(q=>q*.01),s:s.map(q=>q*.01),r,color:c,glow:1.8,group},mat,'breakfast')
 function rimline(points,rad,c,m=metal,n=60){part(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),true),n,rad,7,true),[0,0,0],c,m)}
 const outline=(w,d,r,y)=>{
   const out=[]
   for(let a=0;a<4;a++){
     const x=(a===0||a===3?1:-1)*(w-r),z=(a<2?1:-1)*(d-r)
     for(let i=0;i<=9;i++){let u=(a+i/9)*Math.PI/2;out.push([x+r*Math.cos(u),y,z+r*Math.sin(u)])}
   }
   return out
 }
 const top=outline(31.25,13.67,4.11,0),contour=new T.Shape(top.map(([x,,z])=>new T.Vector2(x,z)))
 const body=new T.ExtrudeGeometry(contour,{depth:.67,bevelThickness:.28,bevelSize:.21,bevelSegments:3})
 part(body,[0,-1.77,0],walnut,base,[1,1,1],[-90,0,0])
 for(const [r,y,c,m] of [[.8,-.83,ebony,base],[.7,.07,walnut,base],[.32,.82,rim,metal]]){
    rimline(outline(31.24,13.72,4.11,y),r,c,m,160)
 }
 for(const k of [0,.58])rimline(outline(29.84-k,12.35-k,3.6,-.745),.076,rim,metal,144)
 for(let d of [-1,1]){
    const points=[[-28.4,-.19],[-31.6,.21],[-34.8,2.22],[-35.1,8.22]].map(([x,z])=>new T.Vector3(x*d,z*.27+.18,-6.58))
    points.push(new T.Vector3(-35.1*d,2.38,0))
    points.push(...points.slice(0,-1).reverse().map(p=>new T.Vector3(p.x,p.y,6.58)))
    part(new T.TubeGeometry(new T.CatmullRomCurve3(points),48,.623,10),[0,0,0],rim,metal)
    for(let j=-6;j<=6;j++){
      part(new T.CylinderGeometry(.87,.87,.84,15),[35.22*d,2.41,j*.83],j%2?'#723e27':'#8a4b2c',base,[1,1,1],[90,0,0])
    }
 }
 for(let i=0;i<3;i++){
   const x=18.87*(i-1),c=[tea,rose,bell][i]
   part(new T.CylinderGeometry(8.32,8.28,.54,70),[x,-.42,0],c,'glaze')
   for(const a of [7.54,8.34])part(new T.TorusGeometry(a,.149,7,55),[x,-.09,0],rim,metal,[1,1,1],[90,0,0])
   for(let j=0;j<=i;j++)part(sph,[x+1.98*(j-i/2),-.51,10.13],milk,metal,[.47,.41,.47])
   // Enamel waypoint discs at the front edge of each bistro table.
   group='badge'+i
   part(new T.CylinderGeometry(9.88,10.32,.38,48),[0,.21,0],c,'glaze')
   for(let y of [6.64,9.64])part(new T.TorusGeometry(y,.136,7,46),[0,.45,0],rim,metal,[1,1,1],[90,0,0])
   group='runnertray'
 }
 // Small padded cafe mitts close around the two grips. Hand, cuff and sleeve
 // are part of the rigid tray so they cannot drift during a turn or a spill.
 for(const d of [-1,1]){
   const knit='#fff1c6',edge='#ca8d4a',denim='#145057',rib='#298379'
   function pad(x,y,z,w,h,l,c,rot=0,tilt=0){
     part(sph,[x*d,y,z],c,'plastic',[w,h,l],[tilt,rot*d,0])
   }
   pad(37.68,1.81,1.13,3.53,3.9,5.02,knit,11,-4)
   for(let f=0;f<3;f++)pad(34.46,.72,-1.56+f*1.98,1.69,1.76,1.32,knit,-6,0)
   pad(34.98,4.59,1.22,1.78,1.88,3.37,knit,27,-6)
   pad(41.66,-.77,11.52,4.95,4.96,8.88,denim,22,21)
   for(const [z,r,c] of [[5.32,4.46,rib],[5.97,4.62,denim],[6.61,4.72,edge],[7.26,4.83,denim],[7.93,4.87,rib]]){
      pad(38.91+(z-5.32)*.43,1.29-(z-5.32)*.366,z,r,r,.76,c,22,21)
   }
   part(sph,[38.7*d,5.48,8.25],rim,metal,[.83,.59,.84])
 }
 group='choosering'
 part(new T.TorusGeometry(8.76,.152,7,69),[0,.22,0],'#ffb544','light',[1,1,1],[90,0,0])
 for(const d of [-1,1])part(cube,[1.14*d,.31,10.15],milk,'light',[2.89,.174,.57],[0,d*23,0])
 // A little cloud of sugar sparks that travels only with a successful handoff.
 group='toastburst'
 for(let i=0;i<25;i++){
   const t=i*2.4,x=Math.cos(t)*(8+6.7*Math.sin(i)),z=1.1*(10+4*Math.sin(2*i))*Math.sin(t)
   for(let j of [0,90])part(sph,[x,.67*i,z],i%3?'#ffb046':'#fff7ca','light',[.18,.71,.13],[0,-i*35,j+17])
 }
 group='spillbeads'
 for(let i=0;i<17;i++){
   const t=i*2.7
   part(sph,[5.5*Math.cos(t),2.19*Math.sin(t*2),7*Math.sin(t)],i%3?'#873c1a':milk,'glaze',[.42,.69,.42],[0,0,67*i])
 }
}
