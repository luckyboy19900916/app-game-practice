shader_type spatial;
render_mode cull_disabled;
// R4: real woven rug, quiet playing field, patterned selvedge.
// The textile is fixed to the material and must never travel with the sun.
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
float rounded_box(vec2 p, vec2 half_size,float r){
 vec2 d=abs(p)-half_size+vec2(r);
 return length(max(d,vec2(0.0)))+min(max(d.x,d.y),0.0)-r;
}
float panes(vec3 p) {
 vec2 g=(p.xz+vec2(.55,.70)*(p.y-.05))-grid_origin;
 vec2 e=abs(g-2.0)-2.0;
 float interior=1.0-smoothstep(-.018,.071,max(e.x,e.y));
 vec2 f=abs(fract(g)-.5);
 float frames=smoothstep(.445,.495,max(f.x,f.y));
 return interior*(1.0-.86*frames);
}
void vertex(){wp=(MODEL_MATRIX*vec4(VERTEX,1.0)).xyz;}
void fragment(){
 vec2 q=wp.xz-vec2(0.0,.1);
 float edge_dist=rounded_box(q,vec2(2.75,3.50),.42);
 // Union of both physical 4x4 skylight positions (and every intermediate).
 // Decoration is kept out of the active field even after the afternoon shift.
 vec2 outside_bounds=abs(wp.xz-vec2(.25,-.45))-vec2(2.25,2.45);
 float decorated=smoothstep(.015,.50,max(outside_bounds.x,outside_bounds.y));
 float v=q.y*1.14+abs(fract(q.x/1.11)-.5)*1.12;
 float aa=max(fwidth(v)*.5,.025);
 float herring=smoothstep(.48-aa,.48+aa,abs(fract(v/1.10)-.5)*2.0);
 // Two muted rose yarns remain visible under the cat without alternating
 // near-white and red bands that read as competing drop targets.
 vec3 core=mix(vec3(.465,.230,.249),vec3(.558,.313,.315),.39+.28*herring);
 vec3 border=mix(vec3(.430,.191,.210),vec3(.641,.362,.329),.13+.59*herring);
 vec3 yarn=mix(core,border,decorated);
 float hem=smoothstep(-.211,-.175,edge_dist);
 float welt=smoothstep(-.083,-.043,edge_dist);
 yarn=mix(yarn,vec3(.622,.346,.318),hem*.81);
 yarn=mix(yarn,vec3(.412,.179,.193),welt*.93);
 // A two-thread running stitch at the hem, faint and physically filtered.
 float seam=1.0-smoothstep(.010,.023,abs(edge_dist+.133));
 float along=(abs(q.x)>2.51?q.y:q.x)*46.0;
 float stitch=.5+.5*cos(along);
 yarn=mix(yarn,vec3(.747,.506,.445),.32*seam*stitch);
 float footprint=max(length(dFdx(q)),length(dFdy(q)));
 float near_field=1.0-smoothstep(.005,.032,footprint);
 float warp=sin(q.x*295.31+sin(q.y*14.0)*.19);
 float weft=sin(q.y*277.5+sin(q.x*18.0)*.16);
 float crossmix=.50+.38*sin(q.x*143.54)*sin(q.y*147.36);
 float tuft=n2(q*72.0);
 float pile=n2(q*9.1+4.2);
 float woven=mix(warp,weft,crossmix);
 yarn*=.976+.049*pile+.025*(tuft-.5)*near_field;
 yarn*=1.0+.032*woven*near_field;
 float top=abs(dot(normalize(NORMAL),normalize(mat3(VIEW_MATRIX)*vec3(0.0,1.0,0.0))));
 yarn=mix(yarn,yarn*.69,1.0-smoothstep(.15,.78,top));
 float fibre=(.0045*woven+.0035*tuft)*near_field+.006*pile;
 vec2 slope=vec2(dFdx(fibre),dFdy(fibre));
 NORMAL=normalize(NORMAL+vec3(slope.x,-slope.y,0.0)*1.70);
 ALBEDO=yarn;
 METALLIC=0.0;ROUGHNESS=.928+.049*pile;SPECULAR=.085;
 EMISSION=yarn*vec3(.026,.020,.014)*panes(wp)*sun_strength;
}