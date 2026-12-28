shader_type sky;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.)),f.x),f.y);}
float fb(vec2 p){return .54*n(p)+.29*n(p*2.03+11.)+.17*n(p*4.17+7.);}
float stars(vec2 p,float density,float size){
 vec2 cell=floor(p),sub=fract(p);
 float seed=h(cell);vec2 shift=vec2(h(cell+9.3),h(cell+27.1))*.56+.22;
 float rad=length(sub-shift);
 return step(density,seed)*(1.-smoothstep(size*.28,size,rad))*(.43+.57*h(cell+8.));
}
void sky(){
 vec3 d=normalize(EYEDIR);
 vec2 uv=vec2(atan(d.x,-d.z)*.15915494+.5,asin(d.y)*.318309886+.5);
 vec3 col=vec3(.0010,.0017,.0044);
 if(!AT_CUBEMAP_PASS){
  float latitude=d.y+.27*d.x-.19*d.z;
  float band=exp(-pow(latitude/.23,2.));
  float cloud=fb(uv*vec2(19.,13.)+vec2(7.,9.));
  float dust=smoothstep(.42,.76,cloud)*band;
  col+=vec3(.006,.011,.024)*dust*.48+vec3(.019,.006,.013)*dust*.23;
  col+=vec3(.40,.57,.76)*stars(uv*vec2(255.,139.),.986,.12);
  col+=vec3(.61,.52,.46)*stars(uv*vec2(97.,58.)+vec2(8.3,5.6),.987,.109);
  col+=vec3(.19,.26,.35)*stars(uv*vec2(420.,224.)+7.1,.981,.085)*(.28+.72*band);
 }
 COLOR=col;
}
