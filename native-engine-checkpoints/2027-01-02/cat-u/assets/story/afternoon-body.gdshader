shader_type spatial;
render_mode specular_schlick_ggx,cull_back;
uniform vec4 clay_color : source_color=vec4(1.);
uniform sampler2D clay_texture : source_color,filter_linear_mipmap,repeat_enable;
uniform bool has_texture=false;
uniform bool vertex_tint=false;
uniform float clay_roughness=.82;
uniform float clay_metallic=0.;
uniform float clay_specular=.5;
uniform mat3 mesh_from_model;
uniform vec3 front_shift=vec3(0.);
uniform vec3 belly_shift=vec3(0.);
uniform vec3 rump_shift=vec3(0.);
uniform vec3 tip_delta=vec3(0.);
vec3 local_body_field(float t){
    // True authored source longitudinal coordinate, common across
    // overlapping trunk/shoulder/limb surface vertices. Near the neck
    // and at the rump it has a stable plateau, with a continuous curved
    // difference through chest, abdomen, hip. No whole-cat scaling.
    if(t<.55){return mix(front_shift,belly_shift,smoothstep(.18,.55,t));}
    return mix(belly_shift,rump_shift,smoothstep(.55,.88,t));
}
void vertex(){
    VERTEX+=mesh_from_model*local_body_field(UV2.x);
    // The separate original grey/Kit real tail arc endpoint remains
    // available for the deliberate pet gesture. Body root stays
    // attached to the same rump field; tip is mesh-local.
    VERTEX+=tip_delta*UV2.y;
}
void fragment(){
    vec4 c=clay_color;
    if(has_texture){c*=texture(clay_texture,UV);}
    if(vertex_tint){c*=COLOR;}
    ALBEDO=c.rgb;ROUGHNESS=clay_roughness;METALLIC=clay_metallic;SPECULAR=clay_specular;
}

