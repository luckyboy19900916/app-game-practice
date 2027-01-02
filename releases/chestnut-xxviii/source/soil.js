// Shared survey for the curved steps, the lodging, roots and granite edge.
function moonSurvey(T){
 const {sin,cos,atan2,hypot,max,min,exp}=Math,V=(...p)=>new T.Vector3(...p)
 const ease=(a,b,t)=>{t=max(0,min(1,(t-a)/(b-a)));return t*t*(3-2*t)}
 const mix=(a,b,r)=>a+(b-a)*r
 function radius(theta){return 1+.063*sin(theta*5+.3)+.031*cos(theta*9-.4)+.047*sin(theta*2+.8)+.014*sin(theta*21)}
 function edge(x,z){return hypot(x/6.82,z/4.65)/radius(atan2(z/4.65,x/6.82))}
 function path(u){
  const x=1.88+1.45*sin(u*2.939)+.064*u,z=.32+u*3.24
  const y=2.56-2.16*(.82*ease(-.05,.86,u)+.18*u)
  return V(x,y,z)
 }
 function ground(x,z){
  const r=edge(x,z),a=atan2(z,x),t=path(min(1,max(0,(z-.32)/3.24)))
  const hill=hypot((x+.3)*.78,(z+.89)*1.11)
  const ripple=.07*sin(x*4.19-z*2.31)+.102*sin(x*1.41+z*3.74)+.071*sin(z*4.38-x*2.25)*cos(z*4.+x*2.8)
  let h=.445+1.936*(1-ease(1.31,3.76,hill))+ripple+.057*cos(a*5.)
  h+=.62*exp(-((x+4.68)**2+(z+1.87)**2)*.87)+.34*exp(-((x-4.55)**2+(z+.52)**2)*.94)
  h=mix(h,2.29,1-ease(1.59,2.17,hypot(x-.55,z+1)))
  h=mix(h,2.24,1-ease(.39,1.13,hypot(x+1.83,z+.82)))
  h=mix(h,.46,1-ease(.88,1.4,hypot(x+3.47,z-2.48)))
  h=mix(h,t.y-.146,(1-ease(.5,1.22,hypot(t.x-x,t.z-z)))*ease(-.47,.33,z))
  h=mix(h,.308,1-ease(.59,1.04,hypot(x-2.14,z-3.56)))
  h=mix(h,.289+.074*sin(x*6.)*sin(z*5.74),ease(.77,.938,r))
  return mix(h,-.48,ease(.938,1.097,r))
 }
 return {radius,edge,path,ground}
}
