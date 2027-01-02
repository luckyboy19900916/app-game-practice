shader_type spatial;
render_mode unshaded,cull_disabled;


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


void fragment(){
 vec2 p=UV-.5;
 float grit=fbm(p*vec2(19.,7.)-vec2(0.,TIME*.86));
 float l=length(p)+.063*grit;
 if(l>.51)discard;
 float foam=smoothstep(.59,.79,grit)+1.-smoothstep(.15,.43,l);
 ALBEDO=mix(vec3(.071,.45,.49),vec3(.97,.99,.94),foam);
}