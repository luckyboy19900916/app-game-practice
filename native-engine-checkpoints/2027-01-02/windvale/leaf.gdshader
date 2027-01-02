shader_type spatial;
render_mode cull_disabled;
varying float depth;
void vertex(){
 vec3 w=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
 float wave=sin(w.x*.85+w.z*.44+TIME*2.3);
 VERTEX.x+=.085*wave+.038*sin(w.y*4.+w.z*3.+TIME*4.);
 VERTEX.y+=.035*sin(w.z*2.+TIME*2.7);
 depth=.84+.42*VERTEX.y+.072*sin(11.*w.z+4.*w.x);
}
void fragment(){
 vec3 c=pow(COLOR.rgb,vec3(2.18))*depth;
 ALBEDO=c;
 BACKLIGHT=c*.42;
 EMISSION=c*.107;
 ROUGHNESS=.97;
}