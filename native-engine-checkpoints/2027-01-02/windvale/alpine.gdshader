shader_type sky;
float h2(vec2 p){
 vec3 q=fract(p.xyx*vec3(.124,.151,.106));
 q+=dot(q,q.yzx+24.22);return fract((q.x+q.y)*q.z);
}
float field(vec2 p){
 vec2 id=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(h2(id),h2(id+vec2(1.,0.)),f.x),mix(h2(id+vec2(0.,1.)),h2(id+1.),f.x),f.y);
}
float cloud(vec2 p){
 return .5*field(p)+.26*field(p*2.1+6.7)+.14*field(p*4.21+2.5)+.063*field(p*8.32-1.3)+.037*field(p*16.71);
}
void sky(){
 vec3 ray=EYEDIR;
 vec3 sun=normalize(vec3(-.72,.61,-.77));
 float distance_sun=distance(ray,sun);
 float amber=exp(-2.23*distance_sun);
 float y=max(.0,ray.y);
 vec3 c=mix(vec3(1.05,.79,.54),vec3(.060,.40,.78),smoothstep(.009,.245,y));
 c=mix(c,vec3(.024,.14,.44),smoothstep(.2,.77,y));
 vec2 uv=ray.xz/(y+.139)+vec2(-.0075*TIME,.0);
 float a=cloud(uv*1.77+vec2(1.12,.82));
 vec2 shift=normalize(vec2(.81,.69)+ray.xz*.3);
 float b=cloud(uv*1.77+vec2(1.12,.82)+shift*.104);
 float f=field(uv*2.45+.52);
 float wisp=field(uv*vec2(2.4,9.7));
 float edge=a+.045*(f-.5)+.021*(wisp-.5);
 float opacity=smoothstep(.474,.513,edge)*smoothstep(.035,.14,y);
 float sunny=clamp(.32+(a-b)*3.4+.65*(f-.38)+.22*wisp,.0,1.);
 float rim=1.-smoothstep(.481,.578,edge);
 vec3 shadow=mix(vec3(.30,.421,.56),vec3(.81,.83,.86),smoothstep(.27,.74,f));
 vec3 shade=mix(shadow,vec3(1.28,1.22,1.11),sunny)+rim*vec3(.41,.37,.29);
 c+=smoothstep(.63,.99,wisp)*vec3(.19,.16,.13)*smoothstep(.06,.3,y);
 c=mix(c,shade,opacity);
 c+=vec3(.47,.27,.105)*amber+vec3(1.57,1.11,.54)*exp(-16.*distance_sun);
 COLOR=mix(c,vec3(2.7,2.3,1.65),1.-smoothstep(.032,.039,distance_sun));
}
