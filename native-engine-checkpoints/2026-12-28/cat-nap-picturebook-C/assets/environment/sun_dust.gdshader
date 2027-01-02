shader_type spatial;
render_mode unshaded,blend_add,depth_draw_never,cull_disabled;
varying vec4 tint;
void vertex(){tint=COLOR;}
void fragment(){
 float facing=max(dot(normalize(NORMAL),normalize(VIEW)),0.0);
 ALBEDO=vec3(1.0,.72,.40);
 ALPHA=pow(facing,1.35)*tint.a;
}
