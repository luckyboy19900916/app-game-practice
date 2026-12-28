shader_type spatial;
render_mode unshaded,blend_add,depth_draw_never,cull_disabled;
uniform vec2 panel_size=vec2(5.85,1.98);
uniform vec2 outer_size=vec2(5.34,1.49);
uniform vec2 inner_size=vec2(5.08,1.25);
uniform float outer_radius=.18;
uniform float inner_radius=.145;
uniform float outer_spread=.115;
uniform float inner_spread=.145;
uniform vec4 outer_color:source_color=vec4(.14,.76,.86,1.);
uniform vec4 inner_color:source_color=vec4(.95,.10,.51,1.);
uniform float outer_gain=.21;
uniform float inner_gain=.28;
uniform float center_gain=.028;
float rounded_box(vec2 p,vec2 half_size,float r){
 vec2 d=abs(p)-half_size+vec2(r);
 return length(max(d,vec2(0.)))+min(max(d.x,d.y),0.)-r;
}
void fragment(){
 vec2 p=(UV-.5)*panel_size;
 float a=abs(rounded_box(p,outer_size*.5,outer_radius))/max(.001,outer_spread);
 float b=abs(rounded_box(p,inner_size*.5,inner_radius))/max(.001,inner_spread);
 float oa=exp(-a*a)*outer_gain;
 float ia=exp(-b*b)*inner_gain;
 float middle=exp(-pow((p.x-.38)/(panel_size.x*.34),2.)-pow(p.y/(panel_size.y*.27),2.))*center_gain;
 float fall=1.-smoothstep(.445,.5,max(abs(UV.x-.5),abs(UV.y-.5)));
 float total=oa+ia+middle;
 // A local atmospheric scattering veil physically attached to the sign;
 // the actual round luminous tubes and font faces remain in front of it.
 ALBEDO=(outer_color.rgb*oa+inner_color.rgb*(ia+middle))/max(total,.0001);
 ALPHA=clamp(total*fall,0.,.42);
}
