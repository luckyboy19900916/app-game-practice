shader_type spatial;
render_mode cull_disabled;
varying vec3 w;
void vertex(){
 w=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
 float t=TIME*1.4;
 float gust=sin(w.x*.41+w.z*.22+t);
 VERTEX.x+=VERTEX.y*.017*gust+UV.x*.009*sin(2.3*t+w.z*2.+w.x*1.2);
 VERTEX.y+=.007*UV.x*sin(t*3.+w.y*2.4+w.z);
}
void fragment(){
 vec3 n=NORMAL*(FRONT_FACING?1.:-1.);
 NORMAL=n;
 vec3 c=pow(COLOR.rgb,vec3(2.15));
 float mottled=.91+.15*sin(w.x*2.81+w.y*3.)*sin(w.z*2.5-w.y*3.7);
 ALBEDO=c*mottled;
 BACKLIGHT=ALBEDO*UV.x*.31;
 EMISSION=c*UV.x*.13;
 ROUGHNESS=.96;
}