shader_type spatial;
render_mode cull_disabled,unshaded,depth_draw_never;
uniform float phase;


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
 MODELVIEW_MATRIX=VIEW_MATRIX*mat4(INV_VIEW_MATRIX[0],INV_VIEW_MATRIX[1],INV_VIEW_MATRIX[2],MODEL_MATRIX[3]);
 VERTEX.y+=sin(phase+TIME*1.46)*.33;
 VERTEX.x+=cos(TIME*1.28+phase)*.32;
}
void fragment(){
 float a=fbm(UV*4.+vec2(phase,TIME*.94));
 ALBEDO=vec3(.42,.61,.65);
 ALPHA=(1.-smoothstep(.04,.48,length(UV-.5)))*(.08+.36*a);
}