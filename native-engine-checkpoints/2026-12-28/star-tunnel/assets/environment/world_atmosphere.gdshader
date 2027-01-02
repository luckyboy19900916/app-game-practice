shader_type spatial;
render_mode unshaded,cull_front,blend_add,depth_draw_never,fog_disabled;
uniform vec3 light_dir=vec3(-.58,.72,.38);
varying vec3 w;
void vertex(){w=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
 vec3 wn=normalize(mat3(INV_VIEW_MATRIX)*NORMAL);
 vec3 V=normalize(CAMERA_POSITION_WORLD-w);
 float mu=abs(dot(wn,V));
 float side=smoothstep(-.23,.36,dot(wn,normalize(light_dir)));
 float rim=pow(max(0.,1.-mu),4.);
 ALBEDO=mix(vec3(.074,.25,.56),vec3(.15,.085,.049),exp(-pow(dot(wn,normalize(light_dir))/.18,2.))*.23);
 ALPHA=rim*(.035+.10*side);
}
