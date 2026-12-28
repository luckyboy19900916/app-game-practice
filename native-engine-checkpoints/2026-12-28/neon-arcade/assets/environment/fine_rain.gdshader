shader_type spatial;
render_mode unshaded,blend_add,depth_draw_never,cull_disabled,skip_vertex_transform;
uniform float rain_strength=1.;
uniform float rain_clock=0.;
uniform float reduced=0.;
varying float strength;
varying vec3 tint;
void vertex(){
 vec3 center=(MODEL_MATRIX*vec4(0.,0.,0.,1.)).xyz;
 vec4 seed=INSTANCE_CUSTOM;
 float age=seed.r;
 float speed=6.7+seed.g*4.9;
 float y=mod(age*14.6-rain_clock*speed,14.6)-1.10;
 float frac_y=VERTEX.y+.5;
 float len=mix(.145,.49,seed.b)*(1.-.32*reduced);
 vec3 q=vec3(center.x-.083*y,y,center.z)+vec3(.083*len*frac_y,len*frac_y,.019*len*frac_y);
 bool sheltered=q.x>-4.58 && q.x<2.62 && q.z>-4.55 && q.z<1.64 && q.y<7.15;
 vec4 v=VIEW_MATRIX*vec4(q,1.);
 float depth=max(0.,-v.z);
 float px_width=(.0040+.000145*depth)*(.78+.54*seed.a);
 v.x+=VERTEX.x*px_width;
 VERTEX=v.xyz;NORMAL=vec3(0.,0.,1.);
 float pink=exp(-dot((q-vec3(-1.2,3.95,1.6))*vec3(.46,.47,.46),(q-vec3(-1.2,3.95,1.6))*vec3(.46,.47,.46)));
 float cyan=exp(-dot((q-vec3(2.6,3.0,1.3))*vec3(.44,.42,.48),(q-vec3(2.6,3.0,1.3))*vec3(.44,.42,.48)));
 tint=vec3(.15,.19,.33)+vec3(.22,.037,.13)*pink+vec3(.020,.18,.23)*cyan;
 strength=(.24+.51*seed.a)*(1.-frac_y*.82)*(sheltered?0.:1.)*step(-.05,y)*mix(1.,.63,smoothstep(12.,49.,depth));
}
void fragment(){ALBEDO=tint;ALPHA=strength*rain_strength*(.34-.14*reduced);}
