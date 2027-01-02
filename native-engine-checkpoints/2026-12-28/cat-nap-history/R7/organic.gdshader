shader_type spatial;
render_mode specular_schlick_ggx,cull_disabled;
const int N=9;
uniform vec3 rest_path[9];
uniform vec3 live_path[9];
uniform vec3 grip_pin=vec3(0.0);
uniform vec3 free_tail=vec3(0.0);
uniform float soft_contact=0.0;
uniform float contact_rebound=0.0;
uniform int part_kind=0; // 0 body continuous,1 rigid accessory,2 tail,3 ear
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
vec3 rotate_y(vec3 p,float a){
    float c=cos(a);float s=sin(a);
    return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);
}
vec3 warp(vec3 v,float t,float weight){
    vec3 old=pos_at(rest_path,t);
    vec3 now=pos_at(live_path,t);
    vec3 a=pos_at(rest_path,min(t+.012,1.))-pos_at(rest_path,max(t-.012,0.));
    vec3 b=pos_at(live_path,min(t+.012,1.))-pos_at(live_path,max(t-.012,0.));
    float turn=atan(b.x,b.z)-atan(a.x,a.z);
    vec3 q=now+rotate_y(v-old,turn)-grip_pin;
    if(part_kind==2){
        float s=weight*weight;
        q+=free_tail*s;
    }else if(part_kind==3){
        q+=free_tail*(.13*weight*weight);
    }
    if(part_kind==0){
        float body=smoothstep(.02,.18,t)*(1.-smoothstep(.85,1.,t)*.50);
        q.y=max(0.,q.y*(1.-body*.20*soft_contact+body*.10*contact_rebound));
    }
    return q;
}
void vertex(){
    float t=UV2.x;float weight=UV2.y;
    vec3 a=pos_at(rest_path,min(t+.012,1.))-pos_at(rest_path,max(t-.012,0.));
    vec3 b=pos_at(live_path,min(t+.012,1.))-pos_at(live_path,max(t-.012,0.));
    float turn=atan(b.x,b.z)-atan(a.x,a.z);
    VERTEX=warp(VERTEX,t,weight);
    NORMAL=normalize(rotate_y(NORMAL,turn));
}
void fragment(){
    vec4 c=clay_color;
    if(has_texture){c*=texture(clay_texture,UV);}
    if(vertex_tint){c*=COLOR;}
    ALBEDO=c.rgb;ROUGHNESS=clay_roughness;METALLIC=clay_metallic;
}
