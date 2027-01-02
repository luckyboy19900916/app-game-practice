shader_type sky;
uniform float clear_amount=0.;
uniform float moon_reveal=0.;
uniform float lightning=0.;
uniform float drift=0.;
uniform vec3 moon_dir=vec3(-.30,.36,-.90);
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int k=0;k<4;k++){s+=a*n(p);p=mat2(vec2(.88,.48),vec2(-.48,.88))*p*2.07+11.7;a*=.50;}return s;}
void sky(){
 vec3 d=normalize(EYEDIR),md=normalize(moon_dir); float y=max(d.y,0.);
 float m=max(dot(d,md),0.);
 vec3 horizon=mix(vec3(.0044,.011,.023),vec3(.012,.022,.033),clear_amount);
 vec3 base=mix(horizon,vec3(.0018,.004,.012),smoothstep(.005,.84,y));
 if(!AT_CUBEMAP_PASS){
  float t=drift*.014;
  vec2 p=d.xz/max(.17,d.y+.26)*2.01;
  // Two independent cloud decks: high air veil and much darker broken sea-front shelf.
  vec2 uv=p*vec2(.90,1.28)+vec2(-t,t*.26);
  float low=fb(uv+vec2(4.3,1.9));
  float upwind=fb(uv+vec2(.17,.10)+vec2(4.3,1.9));
  float high=fb(uv*vec2(1.76,.67)+vec2(t*.30+11.,5.4));
  float clouds=smoothstep(.35+.22*clear_amount,.70+.18*clear_amount,low);
  float rim=clamp((upwind-low)*3.8,0.,.86);
  float vg=smoothstep(-.05,.18,d.y);
  base+=vec3(.007,.012,.024)*smoothstep(.47,.77,high)*(.55+.45*m)*vg;
  base+=vec3(.011,.022,.043)*pow(m,23.)*(.37+.63*high);
  vec3 bank=vec3(.0036,.0072,.015)+vec3(.009,.015,.024)*high;
  bank+=vec3(.038,.053,.073)*rim*(.35+.65*pow(m,4.));
  base=mix(base,bank,clouds*vg*(1.-clear_amount*.56));
  float visibility=1.-clouds*(.91-clear_amount*.70);
  base+=vec3(.012,.024,.052)*pow(m,70.)*(.4+.6*high)*visibility;
  base+=vec3(.035,.048,.081)*pow(m,330.)*visibility*moon_reveal;
  if(m>.99925 && moon_reveal>.001){
   vec3 mx=normalize(cross(vec3(0.,1.,0.),md)),my=normalize(cross(md,mx));
   vec2 lunar=vec2(dot(d,mx),dot(d,my))/.0306;
   float r2=dot(lunar,lunar);
   float mineral=fb(lunar*2.13+vec2(4.7,1.3));
   float maria=smoothstep(.38,.70,mineral+.06*n(lunar*6.6));
   float terrain=1.-.32*maria+.07*n(lunar*15.);
   float limb=1.-smoothstep(.62,1.12,r2);
   float disk=smoothstep(.99943,.99949,m);
   base+=vec3(.51,.48,.40)*terrain*mix(.73,1.,limb)*disk*visibility*moon_reveal;
  }
  vec2 stars=d.xz/max(.15,d.y+.32)*159.;
  float star=step(.9958,h(floor(stars)))*(1.-smoothstep(.035,.27,length(fract(stars)-.5)));
  base+=vec3(.24,.32,.44)*star*clear_amount*visibility*smoothstep(.10,.33,d.y);
  base+=vec3(.052,.083,.138)*lightning*(.12+.63*rim+.23*high)*vg;
  base=mix(horizon,base,smoothstep(-.07,.11,d.y));
 }
 COLOR=base;
}