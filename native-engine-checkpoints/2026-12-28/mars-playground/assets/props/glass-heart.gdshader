shader_type spatial;
render_mode unshaded,blend_mix,cull_back,depth_draw_never,shadows_disabled;
uniform float strength:hint_range(0,2)=.60;
varying vec3 loc;
void vertex(){loc=VERTEX;}
void fragment(){
 vec3 N=normalize(NORMAL), V=normalize(VIEW);
 float facing=max(0.,dot(N,V));
 float rim=pow(1.-facing,2.0);
 float broad=pow(max(0.,dot(N,normalize(vec3(-.43,.63,.65)))),15.);
 float spark=pow(max(0.,dot(N,normalize(vec3(-.48,.68,.51)))),72.);
 float lower=smoothstep(-.03,.33,-loc.y)*.22;
 vec3 amber=vec3(.68,.36,.11), cream=vec3(1.22,.96,.61);
 vec3 c=mix(amber,cream,broad*.7+spark*.22);
 ALBEDO=c*(.64+.20*strength)+cream*spark*.15;
 EMISSION=c*(rim*.18+broad*.13+lower)*strength;
 ALPHA=clamp((.045+rim*.255+broad*.27+spark*.22+lower*.11)*(.75+.25*strength),0.,.64);
}
