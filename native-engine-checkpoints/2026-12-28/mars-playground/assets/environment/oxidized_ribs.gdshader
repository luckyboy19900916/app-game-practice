shader_type spatial;
render_mode cull_disabled;
varying vec3 w;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.)),f.x),f.y);}
void vertex(){w=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
 float weather=.60*n(vec2(w.x*5.1+w.y*1.3,w.z*5.3))+.40*n(w.xz*19.3+vec2(w.y*15.,-w.y*8.));
 float oxide=smoothstep(.42,.72,weather);
 vec3 rust=vec3(.15,.046,.024);
 vec3 steel=COLOR.rgb*(.84+.18*weather);
 ALBEDO=mix(steel,rust,oxide*.65);
 METALLIC=mix(.48,.09,oxide);
 ROUGHNESS=.48+.37*oxide;
 SPECULAR=.22;
}
