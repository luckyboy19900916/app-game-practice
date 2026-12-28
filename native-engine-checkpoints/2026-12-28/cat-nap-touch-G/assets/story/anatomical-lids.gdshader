shader_type spatial;
render_mode specular_schlick_ggx,cull_disabled;
uniform vec4 skin_albedo : source_color=vec4(1.0);
uniform vec3 skin_vertex_sample=vec3(1.0);
uniform float skin_roughness=.83;
uniform float skin_metallic=0.;
uniform float skin_specular=.5;
// Each transform maps the eye's anatomical anchor coordinates to the
// unit ellipsoid of the actual original skull/eye mesh. The skin
// envelope is a real curved front volume, not a screen-space mask.
uniform mat4 skull_inverse;
uniform mat4 eye0_inverse;
uniform mat4 eye1_inverse;
uniform mat4 eye2_inverse;
uniform mat4 eye3_inverse;
uniform int layer_count=3;
uniform float aperture=1.;
uniform float half_width=.14;
uniform float half_height=.10;
uniform float lid_side=1.;
uniform float almond_power=1.0;
uniform float lid_arc=.008;
float front_y(mat4 local_inverse,vec2 xz){
    vec3 p=(local_inverse*vec4(xz.x,0.,xz.y,1.)).xyz;
    vec3 d=(local_inverse*vec4(0.,1.,0.,0.)).xyz;
    float a=max(.0000001,dot(d,d));
    float b=dot(p,d);
    float c=dot(p,p)-1.;
    float v=b*b-a*c;
    if(v<0.){return -1000.;}
    return (-b+sqrt(v))/a;
}
float rounded_union(float a,float b){
    if(a< -900.){return b;}
    if(b< -900.){return a;}
    const float k=.009;
    float h=clamp(.5+.5*(b-a)/k,0.,1.);
    return mix(a,b,h)+k*h*(1.-h);
}
float lid_height(vec2 xz){
    float h=front_y(skull_inverse,xz);
    if(layer_count>0){h=rounded_union(h,front_y(eye0_inverse,xz));}
    if(layer_count>1){h=rounded_union(h,front_y(eye1_inverse,xz));}
    if(layer_count>2){h=rounded_union(h,front_y(eye2_inverse,xz));}
    if(layer_count>3){h=rounded_union(h,front_y(eye3_inverse,xz));}
    // Very outer skin corners may fall slightly past the approximate
    // cranial ellipsoid; they sink to the brow rather than float.
    return h< -900. ? -.015 : h;
}
vec2 opening_point(vec2 param){
    float u=param.x*2.-1.;
    float v=param.y;
    float arch=sqrt(max(0.,1.-u*u));
    float inner=pow(max(0.,1.-u*u),almond_power);
    float center=half_height*.11 + lid_arc*inner;
    // Both genuine skin lids taper to the same inner/outer eye corners.
    // The upper lid settles farther than the lower lid, yielding a
    // natural almond opening over the unchanged round iris and pupil.
    float x=u*half_width*mix(.84,1.14,v);
    float inner_edge=center+lid_side*half_height*aperture*inner*(lid_side<0.?.81:1.0);
    float outer_edge=center+lid_side*half_height*1.45*arch;
    return vec2(x,mix(inner_edge,outer_edge,v));
}
void vertex(){
    vec2 xz=opening_point(UV);
    float arch=1.-pow(UV.x*2.-1.,2.);
    float y=lid_height(xz)+.0042+.0032*max(0.,arch)*sin(3.14159265*UV.y);
    VERTEX=vec3(xz.x,y,xz.y);
    // Actual curved surface normal. No flat skin rectangle or discard.
    float eps=.0028;
    float dx=(lid_height(xz+vec2(eps,0.))-lid_height(xz-vec2(eps,0.)))/(2.*eps);
    float dz=(lid_height(xz+vec2(0.,eps))-lid_height(xz-vec2(0.,eps)))/(2.*eps);
    NORMAL=normalize(vec3(-dx,1.,-dz));
}
void fragment(){
    ALBEDO=skin_albedo.rgb*skin_vertex_sample;
    ROUGHNESS=skin_roughness;
    METALLIC=skin_metallic;
    SPECULAR=skin_specular;
}


