shader_type spatial;
render_mode cull_disabled;
varying vec3 w;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.)),f.x),f.y);}
void vertex(){w=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
 vec3 p=w-vec3(-1.55,0.,-1.6);
 vec2 sheet=vec2(atan(p.z,p.x)*2.7,p.y);
 float base=n(sheet*2.1+vec2(5.,8.));
 float grains=.58*n(sheet*14.)+.42*n(sheet*53.+6.);
 float oxidation=smoothstep(.65,.89,.72*base+.28*grains);
 float streaks=n(sheet*vec2(22.,2.3)+7.3);
 float fine=n(sheet*vec2(117.,21.));
 vec3 bare=COLOR.rgb*(.71+.41*base+.09*grains);
 vec3 red_oxide=vec3(.18,.057,.029);
 vec3 coat=mix(bare,red_oxide,oxidation*.73);
 coat*=.82+.22*streaks+.06*fine;
 float flake=smoothstep(.82,.94,n(sheet*32.1));
 coat=mix(coat,coat*vec3(.52,.63,.67),flake*.36);
 ALBEDO=coat;
 METALLIC=mix(.29,.10,oxidation);
 ROUGHNESS=.62+.25*oxidation+.08*grains;SPECULAR=.19;
}
