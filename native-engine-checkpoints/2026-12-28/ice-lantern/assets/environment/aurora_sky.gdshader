shader_type sky;
uniform float night=0.;
uniform float aurora=0.;
uniform float clock=0.;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1)),f.x),f.y);}
void sky(){
 vec3 d=normalize(EYEDIR);float y=max(d.y,0.);
 vec3 color=mix(mix(vec3(.060,.038,.070),vec3(.012,.019,.042),night),vec3(.006,.014,.041),smoothstep(0.,.58,y));
 if(!AT_CUBEMAP_PASS){
  float longitude=atan(d.x,-d.z);
  vec2 uv=vec2(longitude*1.93,d.y*3.6);
  float band=exp(-pow((uv.y-.82-.26*sin(uv.x*2.1+clock*.02))/.43,2.));
  float folded=pow(.5+.5*sin(uv.x*6.+2.2*n(vec2(uv.x*3.3,clock*.03))),2.);
  float ribs=.4+.6*n(uv*vec2(42.,.6)+clock*.006);
  color+=aurora*band*folded*ribs*vec3(.021,.16,.105);
  color+=aurora*band*pow(.5+.5*sin(uv.x*4.9-1.8),6.)*vec3(.06,.021,.095);
  vec2 cells=d.xz/max(.11,y+.13)*147.;
  float star=step(.9968,h(floor(cells)))*(1.-smoothstep(.10,.31,length(fract(cells)-.5)));
  color+=vec3(.20,.30,.45)*star*night*smoothstep(.08,.39,y);
 }
 COLOR=color;
}