shader_type spatial;
render_mode cull_disabled;
uniform vec4 tint:source_color=vec4(.44,.41,.53,1.);
uniform float weather=1.;
uniform float tiled=1.;
varying vec3 wp;
varying vec3 wn0;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.)),f.x),f.y);}
float fb(vec2 p){return .57*n(p)+.29*n(p*2.08+17.)+.14*n(p*4.12+7.13);}
void vertex(){wp=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;wn0=normalize(mat3(MODEL_MATRIX)*NORMAL);}
void fragment(){
 vec2 p=(abs(wn0.x)>abs(wn0.z))?wp.zy:wp.xy;
 if(abs(wn0.y)>.6)p=wp.xz;
 vec2 g=p/vec2(.33,.21);
 g.x+=mod(floor(g.y),2.)*.5;
 vec2 id=floor(g),f=abs(fract(g)-.5);
 float seam=max(smoothstep(.457,.489,f.x),smoothstep(.445,.493,f.y))*tiled;
 float blot=fb(p*.93+17.7);
 float rust=fb(p*vec2(8.,.66)+19.7);
 float wear=smoothstep(.58,.84,blot*.64+rust*.36);
 float micro=n(p*39.0);
 vec3 c=tint.rgb*(.82+.22*h(id)+.11*micro);
 c=mix(c,c*vec3(.65,.61,.68),wear*.38*weather);
 c=mix(c,c*vec3(.48,.47,.56),seam*.74);
 float damp=smoothstep(.43,.83,rust)*weather;
 vec2 grad=vec2(dFdx(seam*.015+micro*.003),dFdy(seam*.015+micro*.003));
 NORMAL=normalize(NORMAL-vec3(grad.x,-grad.y,0.)*2.0);
 ALBEDO=c;
 METALLIC=.035;ROUGHNESS=.76-.18*damp;SPECULAR=.28;
}
