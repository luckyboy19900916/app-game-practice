shader_type spatial;
render_mode cull_disabled;
varying vec3 w;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.)),f.x),f.y);}
void vertex(){w=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
 vec2 along=vec2(w.x*.81+w.z*.51,w.y);
 float minerals=n(along*vec2(3.12,3.61));
 float bed=abs(sin((w.y+.067*sin(w.x*2.13+w.z*1.77)+.038*n(w.xz*2.2))*29.0));
 float seams=smoothstep(.05,.19,bed);
 float powder=n(vec2(w.x*21.+w.y*8.,w.z*17.-w.y*6.));
 float inclusion=smoothstep(.52,.79,minerals);
 vec3 dark=vec3(.111,.043,.026),warm=vec3(.259,.118,.061);
 vec3 surface=mix(dark,warm,inclusion)*(.70+.30*seams);
 float pockets=smoothstep(.76,.93,n(along*vec2(6.4,3.5)+4.2));
 surface*=1.-.32*pockets;
 surface+=vec3(.063,.028,.012)*pow(max(0.,1.-bed),2.)*.27;
 ALBEDO=surface*(.82+.30*powder)*(.74+.26*COLOR.r);
 ROUGHNESS=.96;SPECULAR=.10;
}
