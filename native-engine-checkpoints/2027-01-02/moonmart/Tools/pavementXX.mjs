// The pressed brass letters are made from original profiles in a 100-unit
// em square. Both the stepped edge and the letters cast onto the panel.
export default function pavementXX(T,add,solid){
 const {sin,cos,PI}=Math
 const v=(...p)=>new T.Vector3(...p),up=v(0,1,0),unit=new T.BoxGeometry(),wheel=new T.CylinderGeometry(.5,.5,1,16)
 const batch='shopXX'
 let seed=997831
 const random=()=>((seed=seed*48271%2147483647)/2147483647)
 const target=(g,p,s,color,m='metal',r=[0,0,0])=>add(g,{p,s,r,color},m,batch)
 const box=(p,s,c,m='metal')=>target(unit,p,s,c,m)
 const stud=(p,r,h,c)=>target(wheel,p,[r*2,h,r*2],c,'metal',[90,0,0])
 function pipe(pts,rad,c){
   target(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>v(...p))),22,rad,8),[0,0,0],[1,1,1],c)
 }
 const teal='#155148',dark='#103933',forest='#194f45',light='#34705d',cream='#ffedbe',brass='#d6a563',bronze='#9d723d'
 // A cover fitted to the old lightbox at 1.70 m. It projects over the shop.
 box([0,3.95,1.7],[12.36,1.245,.086],dark,'plastic')
 for(let i=0;i<7;i++){
  box([0,3.42+i*.176,1.746],[12.234,.174,.04],[forest,teal,'#205744'][i%3],'wood')
 }
 for(let s of [-1,1]){
  box([0,3.95+s*.581,1.778],[12.344,.085,.154],dark)
  box([0,3.95+s*.55,1.842],[12.337,.032,.044],light)
  box([0,3.95+s*.522,1.831],[12.266,.022,.026],brass)
  box([0,3.95+s*.618,1.811],[12.474,.037,.19],'#2e5f52')
  box([s*6.122,3.95,1.785],[.103,1.18,.122],dark)
  box([s*6.072,3.95,1.834],[.02,1.075,.026],brass)
  for(let k=0;k<3;k++){
   stud([s*6.129,3.515+.43*k,1.846],.021,.021,bronze)
   stud([s*6.129,3.515+.43*k,1.859],.012,.009,brass)
  }
  for(let d of [-1,1]){
   box([s*3.757,3.95+d*.29,1.778],[.014,.284,.021],brass)
   box([s*4.803,3.95+d*.392,1.777],[1.56,.014,.024],brass)
  }
  target(unit,[s*3.757,3.95,1.791],[.085,.085,.046],brass,'metal',[0,0,45])
 }
 // Door-side local repair plates and brass fasteners.
 for(let i=0;i<29;i++){
   const x=(i-14)*.427
   for(const y of [3.357,4.543])stud([x,y,1.865],.011,.012,bronze)
 }
 const pts=(list,shape=new T.Shape())=>{
   shape.moveTo(list[0][0],list[0][1]);for(let q of list.slice(1))shape.lineTo(...q)
   shape.closePath();return shape
 }
 function ellipse(path,x,y,rx,ry,clock=false){
   path.absellipse(x,y,rx,ry,0,2*PI,clock,0);path.closePath();return path
 }
 function glyph(letter){
   let s=new T.Shape()
   if(letter==='M')return [95,pts([[0,0],[31,0],[31,7],[21,9],[21,77],[46,0],[53,0],[78,79],[78,9],[68,7],[68,0],[99,0],[99,7],[92,9],[92,91],[100,93],[100,100],[73,100],[51,32],[28,100],[0,100],[0,93],[8,91],[8,9],[0,7]])]
   if(letter==='O'){
     ellipse(s,43,50,43,51);s.holes.push(ellipse(new T.Path(),43,50,25,42,true));return [86,s]
   }
   if(letter==='N')return [87,pts([[0,0],[32,0],[32,7],[21,10],[21,74],[70,0],[80,0],[80,91],[88,93],[88,100],[57,100],[57,93],[68,90],[68,30],[22,100],[0,100],[0,93],[9,90],[9,9],[0,7]])]
   if(letter==='A'){
     pts([[0,0],[33,0],[33,7],[21,9],[29,31],[61,31],[68,9],[57,7],[57,0],[94,0],[94,7],[86,10],[52,101],[41,101],[7,9],[0,7]],s)
     s.holes.push(pts([[33,42],[45,77],[57,42]],new T.Path()));return [94,s]
   }
   if(letter==='R'){
     s.moveTo(0,0);for(let p of [[37,0],[37,7],[27,10],[27,44],[38,44],[63,0],[86,0],[86,7],[76,9],[54,46]])s.lineTo(...p)
     s.bezierCurveTo(90,54,87,100,44,100);s.lineTo(0,100);s.lineTo(0,93);s.lineTo(10,91);s.lineTo(10,9);s.lineTo(0,7);s.closePath()
     const hole=new T.Path();hole.moveTo(27,53);hole.lineTo(27,91);hole.lineTo(39,91);hole.bezierCurveTo(65,91,66,53,39,53);hole.closePath();s.holes.push(hole);return [86,s]
   }
   if(letter==='T')return [82,pts([[19,0],[62,0],[62,7],[49,10],[49,91],[68,91],[77,72],[83,72],[81,100],[1,100],[-1,72],[5,72],[14,91],[32,91],[32,10],[19,7]])]
   if(letter==='2'){
     s.moveTo(0,0);s.lineTo(64,0);s.lineTo(68,23);s.lineTo(60,23);s.lineTo(53,14);s.lineTo(20,14);s.bezierCurveTo(26,34,65,43,65,72);s.bezierCurveTo(65,112,4,111,1,76);s.lineTo(16,69);s.bezierCurveTo(26,118,66,82,38,51);s.bezierCurveTo(18,32,2,23,0,4);s.closePath();return [68,s]
   }
   if(letter==='4'){
    pts([[30,0],[69,0],[69,7],[60,9],[60,21],[73,21],[73,33],[60,33],[60,101],[46,101],[0,33],[0,21],[43,21],[43,9],[30,7]],s)
    s.holes.push(pts([[14,33],[44,77],[44,33]],new T.Path()));return [74,s]
   }
   if(letter==='H')return [90,pts([[0,0],[38,0],[38,7],[28,9],[28,45],[61,45],[61,9],[51,7],[51,0],[89,0],[89,7],[78,9],[78,91],[89,93],[89,100],[51,100],[51,93],[61,91],[61,56],[28,56],[28,91],[38,93],[38,100],[0,100],[0,93],[10,91],[10,9],[0,7]])]
   return [37,null]
 }
 function extrude(profile,x,y,scale,z,d,c,m='plastic',bev=.78){
   const g=new T.ExtrudeGeometry(profile,{depth:d,curveSegments:16,bevelThickness:bev,bevelSize:bev,bevelSegments:3,steps:1})
   target(g,[x,y,z],[scale,scale,scale],c,m)
 }
 function type(word,xmid,base,size,gap){
   const letters=Array.from(word,glyph)
   let x=xmid-(letters.reduce((w,k)=>k[0]+gap+w,0)-gap)*size/2
   for(const [w,profile] of letters){
    if(profile){
      extrude(profile,x,base,size,1.767,9,bronze,'metal',1.42)
      extrude(profile,x,base,size,1.767+size*9.5,2.2,cream,'plastic')
    }
    x+=(w+gap)*size
   }
 }
 type('MOON MART',0,3.611,.00669,15)
 type('24H',4.865,3.703,.00492,14)
 const moon=new T.Shape();moon.moveTo(77,94);moon.bezierCurveTo(52,88,42,58,56,35);moon.bezierCurveTo(67,18,88,14,106,25);moon.bezierCurveTo(89,-7,37,-14,15,19);moon.bezierCurveTo(-13,55,22,112,77,94)
 extrude(moon,-5.248,3.618,.0068,1.769,8,brass,'plastic')
 for(let [x,y,b] of [[-4.673,4.06,.122],[-4.39,3.952,.051],[-4.495,4.18,.039]]){
   let line=[]
   for(let j=0;j<8;j++)line.push([(j%2?.28:1)*cos(PI*j*.25),(j%2?.28:1)*1.19*sin(PI*j*.25)])
   extrude(pts(line),x,y,b,1.765,.41,cream,'plastic',.021)
 }
 // Thin hand-bent brackets. Lamps follow the sign's natural rhythm.
 for(let x of [-5.85,-3.757,0,3.757,5.85]){
   const socket='#183833'
   box([x,4.473,1.878],[.118,.131,.069],socket)
   for(let s of [-1,1])stud([x+s*.041,4.48,1.917],.009,.014,brass)
   pipe([[x,4.48,1.907],[x,4.59,2.019],[x,4.691,2.275],[x,4.58,2.454]],.018,socket)
   const g=new T.LatheGeometry([[.008,.106],[.051,.107],[.054,.063],[.121,.014],[.174,-.021],[.172,-.031],[.145,-.029],[.066,.008],[.016,.036]].map(a=>new T.Vector2(...a)),22)
   target(g,[x,4.49,2.448],[1,1,1],teal,'metal',[26,0,0])
   target(wheel,[x,4.484,2.439],[.25,.04,.25],'#f7dd9a','plastic',[26,0,0])
 }
}
