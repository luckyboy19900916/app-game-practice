shader_type spatial;
render_mode cull_disabled,unshaded;
uniform float phase;
uniform float duration;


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
 VERTEX.z+=.056*sin(UV.x*24.+UV.y*4.-TIME*4.+phase);
 VERTEX.x+=.057*sin(UV.y*16.-TIME*7.+phase);
}
void fragment(){
 vec2 uv=UV;
 float speed=TIME/duration;
 float x=uv.x;
 float y=uv.y;
 float band=noise(vec2(x*13.+phase,0.));
 float stream=fbm(vec2(x*24.+phase,(y-speed)*5.3));
 float spray=noise(vec2(x*65.,(y-speed*1.12)*8.));
 float foam=smoothstep(.61,.87,stream+.16*spray);
 foam+=smoothstep(.91,1.,y)*.43+.29*(1.-smoothstep(-.07,.23,y));
 foam+=.27*smoothstep(.65,.91,band);
 float edge=min(x,1.-x);
 foam+=.45*(1.-smoothstep(.01,.08,edge));
 if(edge<.058*(stream+.73*spray))discard;
 vec3 water=mix(vec3(.037,.264,.375),vec3(.205,.55,.64),stream*.53+.41*band);
 water=mix(water,vec3(.73,.87,.81),clamp(foam,0.,1.));
 ALBEDO=water*(.85-.14*smoothstep(.7,1.,y)+.16*spray);
}