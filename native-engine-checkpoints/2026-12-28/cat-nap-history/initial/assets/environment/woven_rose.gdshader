shader_type spatial;
render_mode cull_disabled;
uniform vec2 grid_origin=vec2(-2.0,-2.9);
uniform float sun_strength=1.0;
varying vec3 wp;
float h2(vec2 p) {
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float n2(vec2 p) {
 vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
 return mix(mix(h2(i),h2(i+vec2(1.0,0.0)),f.x),
 mix(h2(i+vec2(0.0,1.0)),h2(i+vec2(1.0)),f.x),f.y);
}
float rounded_box(vec2 p,vec2 half_size,float r){
 vec2 d=abs(p)-half_size+vec2(r);
 return length(max(d,vec2(0.0)))+min(max(d.x,d.y),0.0)-r;
}
float panes(vec3 p) {
 vec2 g=(p.xz+vec2(.55,.70)*(p.y-.05))-grid_origin;
 vec2 e=abs(g-2.0)-2.0;
 float interior=1.0-smoothstep(-.018,.071,max(e.x,e.y));
 float frames=smoothstep(.445,.495,max(abs(fract(g)-.5).x,abs(fract(g)-.5).y));
 return interior*(1.0-.86*frames);
}
void vertex(){wp=(MODEL_MATRIX*vec4(VERTEX,1.0)).xyz;}
void fragment(){
 vec2 q=wp.xz-vec2(0.0,.1);
 float edge_dist=rounded_box(q,vec2(2.75,3.50),.42);
 // Wide alternating warm pink chevrons, visibly woven rather than painted.
 float V=q.y*1.14+(abs(fract(q.x/1.11)-.5)*1.12);
 float stripe=smoothstep(.44,.54,abs(fract(V/1.10)-.5)*2.0);
 vec3 coral=vec3(.58,.145,.163);
 vec3 pale=vec3(.77,.355,.309);
 vec3 yarn=mix(coral,pale,stripe*.89);
 float inner=smoothstep(-.445,-.408,edge_dist);
 float outer=smoothstep(-.20,-.151,edge_dist);
 yarn=mix(yarn,vec3(.73,.357,.316),inner*.96);
 yarn=mix(yarn,vec3(.56,.128,.139),outer*.98);
 float over=step(.0,sin(q.x*295.31));
 float warp=sin(q.x*295.31+sin(q.y*14.0)*.19)*.5+.5;
 float weft=sin(q.y*277.5+sin(q.x*18.0)*.16)*.5+.5;
 float crossmix=.50+.40*sin(q.x*143.54)*sin(q.y*147.36);
 float tuft=n2(q*72.0);
 float pile=n2(q*9.1+4.2);
 float w=max(length(dFdx(q)),length(dFdy(q)));
 float near=1.0-smoothstep(.008,.040,w);
 float woven=mix(warp,weft,crossmix);
 yarn*=.93+.12*pile+.075*tuft*near;
 yarn*=1.0+(.10*(woven-.5)+.065*(over-.5)*sin(q.y*277.5))*near;
 // Warm binding thread and a brushed underside on the actual curved edge.
 float top=abs(dot(normalize(NORMAL),normalize(mat3(VIEW_MATRIX)*vec3(0.0,1.0,0.0))));
 yarn=mix(yarn,yarn*.62,1.0-smoothstep(.15,.78,top));
 float fibre=(.012*woven+.005*tuft)*near+.008*pile;
 vec2 slope=vec2(dFdx(fibre),dFdy(fibre));
 NORMAL=normalize(NORMAL+vec3(slope.x,-slope.y,0.0)*2.20);
 ALBEDO=yarn;
 METALLIC=0.0;ROUGHNESS=.90+.065*pile;SPECULAR=.12;
 // The small transmitted warm bounce follows the exact skylight. Actual
 // cast shadows, including bars passing across cats, come from the emitter
 // and shadow-only architectural aperture mesh above the room.
 EMISSION=yarn*vec3(.055,.030,.015)*panes(wp)*sun_strength;
}
