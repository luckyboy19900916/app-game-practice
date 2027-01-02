shader_type spatial;
render_mode cull_disabled;
uniform float night_k=1.0;
uniform vec3 light_source = vec3(0.,0.,0.);
varying vec3 w;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.)),f.x),f.y);}
void vertex(){w=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
 // Cylindrical machining coordinates, world-locked weathering, and authored
 // bevel color variations. No screen-spaced painted seams.
 float tangent=atan(w.y,w.x)*7.5;
 vec2 p=vec2(tangent,w.z);
 float broad=.63*n(p*.44)+.37*n(p*1.3+4.7);
 float fine=n(p*vec2(13.1,2.7)+3.1);
 float grain=n(vec2(p.x*51.3,p.y*5.7));
 float corrosion=smoothstep(.66,.91,broad+.20*fine);
 float hair=1.-smoothstep(.05,.27,abs(grain-.45));
 vec3 base=COLOR.rgb*(.72+.35*broad+.10*fine);
 base=mix(base,base*vec3(.53,.73,.66),corrosion*.76);
 base+=vec3(.004,.006,.007)*hair*.38;
 float pitting=smoothstep(.77,.93,n(p*19.+9.));
 float seams=1.-smoothstep(.006,.025,abs(fract(p.x*.81+.11)-.50));
 base*=1.-.084*seams;
 base*=1.-.13*pitting;
 ALBEDO=base;
 METALLIC=mix(.56,.22,corrosion);
 ROUGHNESS=clamp(.35+.32*broad+.16*corrosion+.06*pitting,0.,1.);
 SPECULAR=.36;
 EMISSION=base*.09*night_k;
}
