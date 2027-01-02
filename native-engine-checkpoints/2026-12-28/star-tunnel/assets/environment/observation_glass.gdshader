shader_type spatial;
render_mode cull_disabled,blend_mix,depth_draw_never;
uniform float brightness=1.;
varying vec3 w;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.)),f.x),f.y);}
void vertex(){w=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
 float c=clamp(abs(dot(NORMAL,VIEW)),0.,1.);
 float fres=pow(1.-c,3.1);
 float angle=atan(w.y,w.x);
 float scratches=(1.-smoothstep(.015,.045,abs(n(vec2(angle*74.,w.z*.25))-.5)))*n(vec2(angle*7.,w.z*2.3));
 vec3 hue=mix(vec3(.010,.045,.066),vec3(.029,.095,.102),fres);
 ALBEDO=hue;
 EMISSION=vec3(.015,.059,.065)*(.14+.86*fres)*brightness;
 METALLIC=.17;ROUGHNESS=.14;SPECULAR=.42;
 ALPHA=(.073+.22*fres+.032*scratches)*(.75+.25*brightness);
}
