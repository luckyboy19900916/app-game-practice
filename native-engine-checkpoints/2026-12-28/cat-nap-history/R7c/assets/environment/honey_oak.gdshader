shader_type spatial;
render_mode cull_disabled;
uniform vec2 grid_origin = vec2(-2.0,-2.9);
uniform float sun_strength = 1.0;
varying vec3 wp;
float hash2(vec2 p) {
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float n2(vec2 p) {
 vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
 return mix(mix(hash2(i),hash2(i+vec2(1.0,0.0)),f.x),
 mix(hash2(i+vec2(0.0,1.0)),hash2(i+vec2(1.0)),f.x),f.y);
}
float fb(vec2 p) { return .56*n2(p)+.29*n2(p*2.07+5.1)+.15*n2(p*4.13+19.3); }
float pane_light(vec2 g,vec2 cells,float bar) {
 vec2 edge=abs(g-cells*.5)-cells*.5;
 float inside=1.0-smoothstep(-.014,.06,max(edge.x,edge.y));
 vec2 f=abs(fract(g)-.5);
 float div=1.0-smoothstep(.5-bar-.015,.5-bar+.025,max(f.x,f.y));
 return inside*mix(.18,1.0,div);
}
float sun_diffuse(vec3 p) {
 vec2 q=p.xz+(vec2(.55,.70)*(p.y-.05))-(grid_origin-vec2(-2.0,-2.9));
 float sky=pane_light(q-vec2(-2.0,-2.9),vec2(4.0),.035);
 vec2 a=q-vec2(-5.4,-7.9);
 vec2 b=q-vec2(-12.6,-3.3);
 float side=max(pane_light(vec2(a.x-.62*a.y,a.y)/vec2(1.3,1.1),vec2(5.0,3.0),.044),
 pane_light(vec2(b.x-.62*b.y,b.y)/vec2(1.3,1.1),vec2(5.0,3.0),.044))*.84;
 return max(sky,side);
}
void vertex(){wp=(MODEL_MATRIX*vec4(VERTEX,1.0)).xyz;}
void fragment(){
 vec2 p=wp.xz;
 float u=(p.x+36.0)/.62;
 float board=floor(u),across=fract(u);
 float v=(p.y+36.0)/3.4+hash2(vec2(board,7.2))*7.0;
 float piece=floor(v),along=fract(v);
 float random=hash2(vec2(board,piece));
 vec2 local=vec2(across,p.y);
 float warp=(fb(vec2(across*2.2,p.y*.58+board))*2.0-1.0)*.115;
 float w1=n2(vec2((across+warp)*7.3,p.y*.68+board*11.0));
 float w2=n2(vec2((across+warp)*25.0,p.y*1.20+board*17.2));
 float pore=n2(vec2(across*96.0,p.y*12.1+board*9.3));
 float ridges=sin((across+warp)*53.0+w1*5.5+sin(p.y*.35+board)*1.1)*.5+.5;
 vec3 honey=mix(vec3(.306,.158,.082),vec3(.484,.284,.153),.27+.66*random);
 vec3 wood=honey*(.882+.128*w1+.074*w2+.028*pore);
 wood*=mix(.967,1.017,ridges);
 // Sparse small natural knots, aligned with individual planks.
 vec2 k=vec2(across-(.22+.56*hash2(vec2(board,piece+31.0))),
 along-(.21+.58*hash2(vec2(piece+3.0,board+5.0))));
 float knot_dist=length(k*vec2(3.6,8.7));
 float knot=(1.0-smoothstep(.23,.62,knot_dist))*step(.72,random);
 float knot_grain=.64+.36*sin(knot_dist*36.0+w1*4.0);
 wood*=1.0-knot*.126*knot_grain;
 float lx=min(across,1.0-across);
 float lz=min(along,1.0-along);
 float seam_x=1.0-smoothstep(.004,.016,lx);
 float seam_z=1.0-smoothstep(.0018,.0065,lz);
 float seam=max(seam_x,seam_z);
 float bevel=(smoothstep(.008,.018,lx)*(1.0-smoothstep(.027,.047,lx)))*.08;
 wood=mix(wood,vec3(.185,.101,.059),seam*.60);
 wood+=vec3(.085,.046,.022)*bevel;
 float micro=.010*w2+.004*ridges+.003*pore-.014*seam;
 vec2 grad=vec2(dFdx(micro),dFdy(micro));
 NORMAL=normalize(NORMAL+vec3(grad.x,-grad.y,0.0)*2.65);
 ALBEDO=wood;
 METALLIC=0.01;ROUGHNESS=.82+.09*w1;SPECULAR=.105;
 // A restrained multiply-scattered warm irradiance component. The actual
 // directional emitter and moving architectural shadow mesh provide the
 // direct light and cat/furniture cast shadows.
 float transport=sun_diffuse(wp);
 EMISSION=wood*vec3(.031,.022,.015)*transport*sun_strength;
}
