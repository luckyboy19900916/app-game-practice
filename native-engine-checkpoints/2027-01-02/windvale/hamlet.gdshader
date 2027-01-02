shader_type spatial;
render_mode cull_disabled;
varying vec3 grain_uv;
varying float kind;
uniform bool deck=false;
float noise(vec2 p){
 vec2 i=floor(p), f=fract(p);
 f=f*f*(3.-2.*f);
 vec4 h=fract(vec4(i.x,i.x+1.,i.x,i.x+1.)*.1271+vec4(i.y,i.y,i.y+1.,i.y+1.)*.3137);
 h=fract((h+33.33)*h*79.19);
 return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
}
void vertex(){
 kind=deck?1.:INSTANCE_CUSTOM.x;
 vec3 size=vec3(length(MODEL_MATRIX[0].xyz),length(MODEL_MATRIX[1].xyz),length(MODEL_MATRIX[2].xyz));
 if(kind>3.5){
  float phase=MODEL_MATRIX[3].x*.81+TIME*3.5;
  VERTEX.z+=.21*(.51+VERTEX.y)*sin(phase+VERTEX.x*2.+VERTEX.y*1.2);
 }
 vec3 q=VERTEX*size;
 grain_uv=deck?VERTEX:(size.y>size.x && size.y>size.z?q.yxz:(size.z>size.x?q.zxy:q));
}
void fragment(){
 vec3 col=COLOR.rgb;
 if(kind>.5 && kind<1.5){
   vec2 p=vec2(grain_uv.x,grain_uv.y+.91*grain_uv.z);
   float age=noise(p*vec2(1.71,7.2));
   float v=(p.y+.013*sin(7.*p.x)+.031*age)*320.;
   float line=sin(v)*.046*(1.-smoothstep(1.55,3.37,fwidth(v)));
   col*=.89+.23*age+line;
   if(deck){
    float v2=abs(fract((grain_uv.z+.125)*4.)-.5)*.25;
    float fine=1.-smoothstep(.041,.113,fwidth(grain_uv.z));
    float joint=1.-smoothstep(.002,.014,v2);
    float knot=noise(grain_uv.xz*vec2(2.39,46.));
    col*=(.676+.144*knot)*(1.-.64*joint*fine);
   }
 }else if(kind>2.5 && kind<3.5){
   col*=.81+.29*noise(7.2*vec2(grain_uv.x+grain_uv.z,grain_uv.y))+.087*noise(grain_uv.xy*31.);
 }
 ALBEDO=col;
 ROUGHNESS=.84;
 SPECULAR=.24;
 if(kind>1.5&&kind<2.5){
   EMISSION=col*1.42;
   ROUGHNESS=.41;
 }else{EMISSION=col*.062;}
 if(kind>3.5){BACKLIGHT=col*.47;EMISSION=col*.23;}
}