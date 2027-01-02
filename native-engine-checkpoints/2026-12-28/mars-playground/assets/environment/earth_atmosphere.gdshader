shader_type spatial;
render_mode unshaded,cull_front,blend_add,depth_draw_never,fog_disabled;
varying vec3 wp;
void vertex(){wp=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
 vec3 wn=normalize(mat3(INV_VIEW_MATRIX)*NORMAL);
 vec3 V=normalize(CAMERA_POSITION_WORLD-wp);
 float rim=pow(1.-clamp(abs(dot(V,wn)),0.,1.),4.);
 ALBEDO=vec3(.09,.27,.63);
 ALPHA=rim*.13;
}
