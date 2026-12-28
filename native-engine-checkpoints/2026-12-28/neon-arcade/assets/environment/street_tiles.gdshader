shader_type spatial;
render_mode cull_disabled;
uniform vec4 tint:source_color=vec4(.36,.37,.49,1.);
uniform vec2 tile_size=vec2(.40,.40);
uniform float rain_strength=1.;
uniform float pattern_kind=0.;
varying vec3 wp;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.)),f.x),f.y);}
void vertex(){wp=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
 vec2 p=wp.xz/tile_size;
 p.x+=.5*mod(floor(p.y),2.)*step(.6,pattern_kind);
 vec2 id=floor(p),f=abs(fract(p)-.5);
 float seam=smoothstep(.466,.494,max(f.x,f.y));
 float scuff=n(wp.xz*30.1);
 float age=n(wp.xz*.75+9.83);
 float check=mod(id.x+id.y,2.);
 vec3 c=tint.rgb*(.82+.19*h(id)+.14*scuff);
 if(pattern_kind>.15 && pattern_kind<.6)c*=mix(.66,1.26,check);
 c=mix(c,c*vec3(.52,.54,.67),seam*.68);
 c*=.84+.16*age;
 vec2 grad=vec2(dFdx(seam*.012+scuff*.004),dFdy(seam*.012+scuff*.004));
 NORMAL=normalize(NORMAL-vec3(grad.x,-grad.y,0.)*2.3);
 ALBEDO=c;
 METALLIC=.025;ROUGHNESS=clamp(.62-.16*rain_strength+.10*age,.41,.84);SPECULAR=.32;
}
