shader_type spatial;
render_mode specular_schlick_ggx,cull_back;
uniform vec4 clay_color : source_color=vec4(1.);
uniform sampler2D clay_texture : source_color,filter_linear_mipmap,repeat_enable;
uniform bool has_texture=false;
uniform bool vertex_tint=false;
uniform float clay_roughness=.82;
uniform float clay_metallic=0.;
uniform float clay_specular=.5;
uniform mat4 eye_from_world;
uniform float aperture=1.;
uniform float half_width=.14;
uniform float half_height=.10;
uniform float center_z=.012;
varying vec3 eye_local;
void vertex(){
    // Do not squash the actual iris, pupil, glint or eyeball. Their shape
    // and material remain the original 3D clay ellipsoid. The eyelid
    // opening is measured in the actual anchored facial plane.
    eye_local=(eye_from_world*MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
}
void fragment(){
    if(aperture<.97){
        float u=clamp(abs(eye_local.x)/max(.001,half_width),0.,1.);
        float soft_arch=1.-u*u;
        float opening=half_height*max(.08,aperture)*(.68+.32*soft_arch);
        float center=center_z-.006*soft_arch;
        // Upper lid lowers over pupil more than the lower lid rises;
        // underlying real forehead appears through the covered shape.
        if(eye_local.z<center-opening*.82 || eye_local.z>center+opening*1.10){discard;}
    }
    vec4 c=clay_color;
    if(has_texture){c*=texture(clay_texture,UV);}
    if(vertex_tint){c*=COLOR;}
    ALBEDO=c.rgb;ROUGHNESS=clay_roughness;METALLIC=clay_metallic;SPECULAR=clay_specular;
}

