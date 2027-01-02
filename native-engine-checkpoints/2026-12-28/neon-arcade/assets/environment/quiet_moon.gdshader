shader_type spatial;
render_mode unshaded,cull_back,blend_mix,depth_draw_never,fog_disabled;
uniform float reveal=0.;
varying vec3 local_n;
float h(vec3 p){vec3 q=fract(p*.1031);q+=dot(q,q.zyx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1.,0.,0.)),f.x),mix(h(i+vec3(0.,1.,0.)),h(i+vec3(1.,1.,0.)),f.x),f.y),
mix(mix(h(i+vec3(0.,0.,1.)),h(i+vec3(1.,0.,1.)),f.x),mix(h(i+vec3(0.,1.,1.)),h(i+vec3(1.,1.,1.)),f.x),f.y),f.z);}
void vertex(){local_n=normalize(VERTEX);}
void fragment(){
 vec3 p=normalize(local_n);
 vec3 wn=normalize(mat3(INV_VIEW_MATRIX)*NORMAL);
 // Fixed sunlight from behind the visible world hemisphere produces the
 // true warm waxing crescent on the same stationary spherical mesh.
 float illum=dot(wn,normalize(vec3(-.887,-.129,-.110)));
 float crescent=smoothstep(-.018,.085,illum);
 float mare=smoothstep(.47,.73,n(p*4.4+6.)*.71+n(p*11.3)*.29);
 float highlands=n(p*24.);
 vec3 c=mix(vec3(.82,.72,.55),vec3(.62,.55,.43),mare*.50);
 c*=.91+.09*highlands;
 c*=.021+.979*crescent*(.76+.24*max(0.,illum));
 float rim=pow(1.-max(0.,dot(normalize(NORMAL),normalize(VIEW))),2.);
 c+=vec3(.016,.023,.047)*rim*(.22+.78*crescent);
 ALBEDO=c*1.25;
 ALPHA=reveal;
}
