shader_type spatial;
render_mode cull_disabled,diffuse_burley,specular_schlick_ggx;
uniform vec4 tint:source_color=vec4(.6,.4,.2,1.);
uniform int kind=0;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void fragment(){
 vec2 q=UV;vec3 c=tint.rgb;float rough=.87;float spec=.15;
 float broad=n(q*vec2(8.,6.));
 float aa=1.-smoothstep(.002,.025,max(length(dFdx(q)),length(dFdy(q))));
 if(kind==0){
  float woven=sin(q.x*325.)*sin(q.y*265.);
  c*=.95+.085*broad+.023*woven*aa;rough=.94;spec=.09;
 }else if(kind==1){
  float warp=n(q*vec2(6.,4.));
  float grain=.5+.5*sin(q.x*134.+warp*9.+q.y*2.5);
  c*=.94+.10*broad-.065*grain;rough=.72;spec=.19;
 }else if(kind==2){
  float band=.5+.5*sin(q.y*132.);
  float weave=.5+.5*sin(q.x*202.+PI*step(.5,fract(q.y*21.)));
  c*=.85+.075*band+.09*weave+.055*broad;rough=.89;spec=.12;
 }else if(kind==3){
  c*=.96+.075*broad+.016*n(q*64.);rough=.48+.12*broad;spec=.29;
 }else if(kind==4){
  float wrap=.5+.5*sin((q.x+.10*sin(q.y*13.+q.x*10.))*190.+q.y*66.);
  c*=.96+.065*broad-.047*wrap*aa;rough=.96;spec=.10;
 }else if(kind==5){
  c*=.94+.09*broad+.014*sin(q.x*260.)*aa;rough=.96;spec=.10;
 }else if(kind==6){
  float f=abs(q.x-.5);
  float vein=1.-smoothstep(.008,.020,f);
  float branches=pow(.5+.5*cos((q.y+f*.43)*128.),9.)*smoothstep(.04,.16,f);
  c*=.91+.155*broad+.065*vein+.036*branches;
  rough=.71;spec=.18;
 }else if(kind==9){
  // Blue-green real cloth, narrow contrasting linen/rose selvage and tactile weave.
  float woven=sin(q.x*280.)*sin(q.y*220.);
  float selv=1.-smoothstep(.018,.040,abs(q.x-.070));
  selv=max(selv,1.-smoothstep(.018,.040,abs(q.x-.930)));
  float endband=1.-smoothstep(.009,.024,abs(q.y-.936));
  c=mix(c,vec3(.27,.205,.151),selv*.43);
  c=mix(c,vec3(.39,.218,.198),endband*.46);
  c*=.93+.105*broad+.037*woven*aa;rough=.95;spec=.085;
 }else if(kind==10){
  // Satin matte painted joinery with subtle natural variation.
  c*=.965+.055*broad;rough=.85;spec=.13;
 }else if(kind==7){
  c*=.96+.055*broad;rough=.26;spec=.30;
 }
 ALBEDO=c;ROUGHNESS=rough;SPECULAR=spec;METALLIC=0.;
}

