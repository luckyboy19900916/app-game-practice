shader_type sky;
uniform float cleared=0.;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.)),f.x),f.y);}
float fb(vec2 p){return .57*n(p)+.28*n(p*2.08+6.1)+.15*n(p*4.13+21.);}
void sky(){
 vec3 d=normalize(EYEDIR);
 vec2 uv=vec2(atan(d.x,-d.z)*.15915494+.5,asin(d.y)*.318309886+.5);
 vec3 bottom=vec3(.016,.0118,.029),top=vec3(.014,.0158,.043);
 vec3 c=mix(bottom,top,smoothstep(-.3,.75,d.y));
 if(!AT_CUBEMAP_PASS){
  float cloud=fb(vec2(uv.x*8.3,uv.y*17.2)+7.7);
  float band=exp(-pow((d.y+.06+.20*d.x)/.31,2.));
  c+=vec3(.018,.011,.025)*cloud*band*(1.-cleared*.63);
  vec2 grid=uv*vec2(450.,260.);
  vec2 q=fract(grid)-(.20+.60*vec2(h(floor(grid)+8.4),h(floor(grid)+13.2)));
  float star=step(.982,h(floor(grid)))*(1.-smoothstep(.018,.059,length(q)));
  vec2 small_grid=uv*vec2(780.,450.)+7.31;
  vec2 sid=floor(small_grid),sq=fract(small_grid)-(.20+.60*vec2(h(sid+8.41),h(sid+3.71)));
  float tiny=step(.955,h(sid+11.))*(1.-smoothstep(.012,.073,length(sq)));
  c+=vec3(.23,.30,.47)*star*(.025+.62*cleared)+vec3(.11,.13,.21)*tiny*cleared;
  // The visible moon is an actual fixed distant sphere, not a screen decal.
 }
 COLOR=c;
}
