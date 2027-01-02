shader_type spatial;
render_mode specular_schlick_ggx,cull_disabled;
const int N=9;
uniform vec3 rest_path[9];
uniform vec3 live_path[9];
uniform vec3 grip_pin=vec3(0.0);
uniform vec3 free_tail=vec3(0.0);
uniform float soft_contact=0.0;
uniform float contact_rebound=0.0;
uniform float support_floor_local=0.0;
uniform int part_kind=0; // 0 continuous body, 1 rigid facial/paw group, 2 tail, 3 ear
uniform vec4 clay_color : source_color=vec4(1);
uniform sampler2D clay_texture : source_color,filter_linear_mipmap,repeat_enable;
uniform bool has_texture=false;
uniform bool vertex_tint=false;
uniform float clay_roughness=.84;
uniform float clay_metallic=0.;
vec3 ccurve(vec3 p0,vec3 p1,vec3 p2,vec3 p3,float t){
    return .5*(2.*p1+(-p0+p2)*t+(2.*p0-5.*p1+4.*p2-p3)*t*t+(-p0+3.*p1-3.*p2+p3)*t*t*t);
}
vec3 pos_at(vec3 path[9],float at){
    float u=clamp(at,0.,1.)*float(N-1);
    int i=min(int(floor(u)),N-2);
    float t=u-float(i);
    return ccurve(path[max(0,i-1)],path[i],path[i+1],path[min(N-1,i+2)],t);
}
vec3 tangent_at(vec3 path[9],float t){
    vec3 v=pos_at(path,min(t+.012,1.))-pos_at(path,max(t-.012,0.));
    return length(v)<.000001 ? vec3(0.,0.,1.) : normalize(v);
}
vec3 section_side(vec3 tangent){
    vec3 s=cross(vec3(0.,1.,0.),tangent);
    if(length(s)<.000001){s=cross(vec3(1.,0.,0.),tangent);}
    return normalize(s);
}
mat3 section_frame(vec3 tangent){
    // Orthonormal, right-handed cross-sectional frame. The local normal
    // follows the actual three-dimensional backbone, not a yaw-only ruler.
    vec3 side=section_side(tangent);
    vec3 up=cross(tangent,side);
    return mat3(side,up,tangent);
}
vec3 transport(vec3 v,mat3 oldframe,mat3 liveframe){
    vec3 local=vec3(dot(v,oldframe[0]),dot(v,oldframe[1]),dot(v,oldframe[2]));
    return liveframe*local;
}
float body_region(float t){
    // Anatomical shoulders into abdomen, then taper out through the hips.
    // Rigid marked face, paws, ear attachments are not compressed.
    return smoothstep(.06,.28,t)*(1.-.65*smoothstep(.82,1.,t));
}
void vertex(){
    float t=UV2.x;float weight=UV2.y;
    vec3 old=pos_at(rest_path,t);
    vec3 now=pos_at(live_path,t);
    mat3 ar=section_frame(tangent_at(rest_path,t));
    mat3 br=section_frame(tangent_at(live_path,t));
    vec3 offset=VERTEX-old;
    vec3 q=now+transport(offset,ar,br)-grip_pin;
    vec3 n=transport(NORMAL,ar,br);

    // Independently measured free tail and tiny ear flex; shared root
    // cross-section keeps anatomical bases attached. Face and toe beans
    // use a single t per authored group and so retain exact proportions.
    if(part_kind==2){
        q+=free_tail*(weight*weight);
    }else if(part_kind==3){
        q+=free_tail*(.13*weight*weight);
    }
    // Production contact formula is intentionally identical to CPU
    // deform_vertex() in the separate motion module. The actual floor in
    // root coordinates is measured after the hand/puzzle root settled.
    if(part_kind==0 && (soft_contact>0. || contact_rebound>0.)){
        float body=body_region(t);
        float h=max(0.,q.y-support_floor_local);
        float vertical_scale=1.-.36*body*soft_contact+.26*body*contact_rebound;
        q.y=support_floor_local+h*vertical_scale;
        float lateral=dot(offset,ar[0]);
        float requested_spread=lateral*.08*body*soft_contact;
        float spread=clamp(requested_spread,-.015,.015);
        vec2 side_plane=normalize(br[0].xz);
        q.xz+=side_plane*spread;

        // Same actual sectional rotation, then inverse of local contact
        // stretch factors for the smooth clay normals. Saturated side
        // displacement is locally constant, so only unsaturated vertices
        // gain the small lateral derivative. No fake rim or specular mask.
        n.y/=max(.15,vertical_scale);
        float lateral_scale=abs(requested_spread)<.015 ? 1.+.08*body*soft_contact : 1.;
        vec3 sh=vec3(side_plane.x,0.,side_plane.y);
        n+=sh*(dot(n,sh)*(1./lateral_scale-1.));
    }
    VERTEX=q;
    NORMAL=normalize(n);
}
void fragment(){
    vec4 c=clay_color;
    if(has_texture){c*=texture(clay_texture,UV);}
    if(vertex_tint){c*=COLOR;}
    ALBEDO=c.rgb;ROUGHNESS=clay_roughness;METALLIC=clay_metallic;
}
