/** Eastbank pedestrian crossing and rain displaced at four rolling contact patches. */
export default function crossing({T,add,box}){
 const geo=new T.PlaneGeometry();
 let seed=309817;
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 // Low retroreflective paint lies just above the 15 mm sunken roadway.
 function line(x,z,w,h,c){add(box,{p:[x,-.01665,z],s:[w,.0012,h],color:c},'roadink','crossing')}
 for(let i=0;i<14;i++)line(1.31,3.77+i*.562,2.35,.301,'#e0dcc7');
 line(-.693,5.419,.124,3.58,'#e3d7ab');
 for(let side of [-1,1]){
   for(let x of [-1.337,1.337]){
    const y=5.4+side*.812;
    // Each group is a short fan of droplets thrown backwards in taxi space.
    for(let j=0;j<185;j++){
      const size=.008+rand()*.018;
      const p=[x-16-.13-rand()*.032,.008+rand()*.036,y+side*(rand()*.16-.034)];
      add(geo,{p,s:[size,size*(1.09+rand()*1.4),1],r:[rand()*50-25,rand()*164-82,rand()*70-35],
        color:new T.Color(rand(),rand(),(side<0?0:.51)+.47*rand()),group:'tirespray'},'wheelmist','crossing')
    }
   }
 }
}
