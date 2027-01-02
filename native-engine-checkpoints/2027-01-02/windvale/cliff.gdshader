shader_type spatial;
render_mode cull_disabled;
varying vec3 world;



float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 p){
 return .57*noise(p)+.29*noise(p*2.11+5.)+.14*noise(p*4.34-3.);
}



void vertex(){
 world=VERTEX;
}
void fragment(){
 vec3 albedo=COLOR.rgb;
 if(UV.x>-.1){
  vec2 p=vec2(world.x+world.z*.63,world.y);
  float offset=fbm(p*.53);
  float vein=fbm(p*vec2(.73,4.7)+offset*.69);
  float grime=fbm(p*vec2(3.4,.51));
  float texture_noise=noise(p*23.);
  float layer=p.y*1.69+p.x*.21+offset*.81+.16*vein;
  float cracked=smoothstep(.854,.95,fract(layer))*(1.-smoothstep(.31,.63,vein));
  float detail=.64+.31*grime+.41*vein+.17*texture_noise-.41*cracked;
  albedo*=detail;
  float moss=1.-smoothstep(.12,.24,UV.x-p.y-1.49*(grime-.41)-1.16*(offset-.55)-.27*texture_noise);
  albedo=mix(albedo,mix(vec3(.061,.125,.048),vec3(.41,.42,.081),vein)*detail,moss*.89);
  albedo+=vec3(.036,.032,.021)*smoothstep(.68,.79,vein+.09*texture_noise);
 }
 ALBEDO=albedo;
 ROUGHNESS=.87;
}