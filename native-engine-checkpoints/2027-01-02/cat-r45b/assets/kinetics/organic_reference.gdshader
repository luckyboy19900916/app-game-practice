shader_type spatial;
render_mode specular_schlick_ggx,cull_disabled;
const int N=9;
uniform bool invalid_preview=false;
varying vec3 stitched_rest;
uniform vec3 rest_path[9];
uniform vec3 live_path[9];
uniform vec3 grip_pin=vec3(0.0);
uniform vec3 free_tail=vec3(0.0);
uniform vec3 wrist_axis_local=vec3(1.,0.,0.);
uniform vec3 wrist_pivot_local=vec3(0.);
uniform float wrist_curl=0.;
uniform float soft_contact=0.0; // legacy trace, not a second deformation
uniform float contact_rebound=0.0;
uniform float support_floor_local=0.0;
uniform float contact_vertical_gain=1.;
uniform vec3 contact_regions=vec3(0.0); // shoulder, abdomen, hip
uniform vec3 rebound_regions=vec3(0.0);
uniform vec2 cell_centers_local[4];
uniform int cell_count=0;
uniform vec3 attachment_shift_local=vec3(0.0); // actual shared attachment joint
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
    vec3 side=section_side(tangent);
    vec3 up=cross(tangent,side);
    return mat3(side,up,tangent);
}
vec3 transport(vec3 v,mat3 oldframe,mat3 liveframe){
    vec3 local=vec3(dot(v,oldframe[0]),dot(v,oldframe[1]),dot(v,oldframe[2]));
    return liveframe*local;
}
float body_region(float t){
    return smoothstep(.06,.28,t)*(1.-.65*smoothstep(.82,1.,t));
}
float local_contact(vec3 regions,float t){
    float blend=t<.5 ? mix(regions.x,regions.y,smoothstep(.15,.50,t)) : mix(regions.y,regions.z,smoothstep(.50,.88,t));
    return body_region(t)*blend;
}
bool in_registered_cells(vec2 p){
    for(int i=0;i<4;i++){
        if(i>=cell_count){break;}
        if(all(lessThanEqual(abs(p-cell_centers_local[i]),vec2(.500001)))){return true;}
    }
    return false;
}
bool has_grid_margin(vec2 p){
    return in_registered_cells(p)
        && in_registered_cells(p+vec2(.010,.010))
        && in_registered_cells(p+vec2(.010,-.010))
        && in_registered_cells(p+vec2(-.010,.010))
        && in_registered_cells(p+vec2(-.010,-.010));
}
vec2 contact_grid_delta(vec2 origin,vec2 delta){
    // Keep true original registered slots. A pre-existing small overhang
    // is not made worse or hidden by snapping a vertex into another cell.
    if(cell_count<=0 || dot(delta,delta)<.000000000001){return delta;}
    // An entirely interior segment in the same inset cell is convex.
    // This fast path has the same result as the exact checks below.
    for(int i=0;i<4;i++){
        if(i>=cell_count){break;}
        if(all(lessThanEqual(abs(origin-cell_centers_local[i]),vec2(.490)))
            &&all(lessThanEqual(abs(origin+delta-cell_centers_local[i]),vec2(.490)))){return delta;}
    }
    if(!has_grid_margin(origin)){
        return has_grid_margin(origin+delta) ? delta : vec2(0.);
    }
    float low=0.;
    for(int j=1;j<=4;j++){
        float high=float(j)*.25;
        if(!has_grid_margin(origin+delta*high)){
            // Stop at the first encountered unsafe interval; this also
            // preserves the missing corner of the registered L shape.
            for(int k=0;k<7;k++){
                float mid=(low+high)*.5;
                if(has_grid_margin(origin+delta*mid)){low=mid;}else{high=mid;}
            }
            return delta*low;
        }
        low=high;
    }
    return delta;
}
void vertex(){
    stitched_rest=VERTEX;
    float t=UV2.x;float weight=UV2.y;
    vec3 old=pos_at(rest_path,t);
    vec3 now=pos_at(live_path,t);
    mat3 ar=section_frame(tangent_at(rest_path,t));
    mat3 br=section_frame(tangent_at(live_path,t));
    vec3 rest_vertex=VERTEX;vec3 rest_normal=NORMAL;
    if(wrist_curl>.000001){
        vec3 v=rest_vertex-wrist_pivot_local;vec3 ax=wrist_axis_local;float cs=cos(wrist_curl);float sn=sin(wrist_curl);
        rest_vertex=wrist_pivot_local+v*cs+cross(ax,v)*sn+ax*dot(ax,v)*(1.-cs);
        rest_normal=rest_normal*cs+cross(ax,rest_normal)*sn+ax*dot(ax,rest_normal)*(1.-cs);
    }
    vec3 offset=rest_vertex-old;
    vec3 q=now+transport(offset,ar,br)-grip_pin;
    vec3 n=transport(rest_normal,ar,br);

    // The anatomical connector and all its rigid children share one
    // measured joint displacement (CPU fits the whole cluster to the floor
    // and cells). Toe beans, palm, muzzle, eye and ear roots do not expand.
    if(part_kind!=0){q+=attachment_shift_local;}
    if(part_kind==2){
        q+=free_tail*(weight*weight);
    }else if(part_kind==3){
        q+=free_tail*(.13*weight*weight);
    }

    // Separate measured contact phases travel from shoulder through
    // abdomen into hip. Local normal-direction width expands while the
    // longitudinal contour shortens a little. On the returning wave the
    // sectional width briefly contracts as the upper back rises; neither
    // root nor rigid whiskers/eyes are scaled. The registered root, face
    // distances and logical mask are not scaled. Independent CPU equation
    // deform_vertex() is kept identical, including actual grid clipping.
    float C=local_contact(contact_regions,t);
    float R=local_contact(rebound_regions,t);
    if(part_kind==0 && (C>0. || R>0.)){
        float h=max(0.,q.y-support_floor_local);
        float vertical_scale=1.+(-.34*C+.32*R)*contact_vertical_gain;
        q.y=support_floor_local+h*vertical_scale;
        float lateral=dot(offset,ar[0]);
        float spread_requested=lateral*(.38*C-.23*R);
        float spread=clamp(spread_requested,-.095,.095);
        float length_change=-.18*(t-.53)*(C-.55*R);
        vec2 side_plane=normalize(br[0].xz);
        vec2 long_plane=normalize(br[2].xz);
        vec2 delta=side_plane*spread+long_plane*length_change;
        vec2 fitted=contact_grid_delta(q.xz,delta);
        q.xz+=fitted;

        // Approximate analytic normal transport for contact's actual
        // sectional Jacobian. Use the clipped displacement magnitude to
        // avoid claiming unsaturated volume changes at the slot margin.
        float fit=length(delta)>.000001 ? clamp(length(fitted)/length(delta),0.,1.) : 1.;
        vec3 sh=vec3(side_plane.x,0.,side_plane.y);
        vec3 along=vec3(long_plane.x,0.,long_plane.y);
        float side_scale=abs(spread_requested)<.095 ? 1.+(.38*C-.23*R)*fit : 1.;
        float tlo=max(0.,t-.012);
        float thi=min(1.,t+.012);
        float dspan=max(.0001,thi-tlo);
        float arc_rate=max(.1,length(pos_at(live_path,thi)-pos_at(live_path,tlo))/dspan);
        float dC=(local_contact(contact_regions,thi)-local_contact(contact_regions,tlo))/dspan;
        float dR=(local_contact(rebound_regions,thi)-local_contact(rebound_regions,tlo))/dspan;
        float long_scale=max(.5,1.-.18*((C-.55*R)+(t-.53)*(dC-.55*dR))*fit/arc_rate);
        float side_slope=abs(spread_requested)<.095 ? lateral*(.38*dC-.23*dR)*fit/arc_rate : 0.;
        float vertical_slope=h*(-.34*dC+.32*dR)*contact_vertical_gain/arc_rate;
        n.y/=max(.15,vertical_scale);
        n+=sh*(dot(n,sh)*(1./side_scale-1.));
        n+=along*(dot(n,along)*(1./long_scale-1.)-(n.y*vertical_slope+dot(n,sh)*side_slope)/long_scale);
    }
    VERTEX=q;
    NORMAL=normalize(n);
}
void fragment(){
    vec4 c=clay_color;
    if(has_texture){c*=texture(clay_texture,UV);}
    if(vertex_tint){c*=COLOR;}
    // Illegal placement cues live on the board, never on the cat.
    // invalid_preview remains a compatible uniform; clay is unchanged.
    ALBEDO=c.rgb;ROUGHNESS=clay_roughness;METALLIC=clay_metallic;
}


