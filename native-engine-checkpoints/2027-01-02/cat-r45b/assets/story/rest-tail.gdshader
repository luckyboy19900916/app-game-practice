shader_type spatial;
render_mode specular_schlick_ggx,cull_back;
uniform vec4 clay_color : source_color=vec4(1.);
uniform sampler2D clay_texture : source_color,filter_linear_mipmap,repeat_enable;
uniform bool has_texture=false;
uniform bool vertex_tint=false;
uniform float clay_roughness=.82;
uniform float clay_metallic=0.;
uniform float clay_specular=.5;
uniform vec3 tip_delta=vec3(0.);
void vertex(){
    // True arc-position weights on the original authored curled tail.
    // The base and actual body connection do not move.
    VERTEX+=tip_delta*UV2.x;
}
void fragment(){
    vec4 c=clay_color;
    if(has_texture){c*=texture(clay_texture,UV);}
    if(vertex_tint){c*=COLOR;}
    ALBEDO=c.rgb;ROUGHNESS=clay_roughness;METALLIC=clay_metallic;SPECULAR=clay_specular;
}

