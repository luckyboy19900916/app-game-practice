shader_type spatial;
render_mode cull_disabled;
varying vec3 w;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.)),f.x),f.y);
}
float fb(vec2 p){return .57*n(p)+.28*n(p*2.07+13.)+.15*n(p*4.23+8.4);}
float fracture(vec2 p){
 vec2 i=floor(p),f=fract(p);float a=100.,b=100.;
 for(int x=-1;x<=1;x++){for(int y=-1;y<=1;y++){
  vec2 q=vec2(float(x),float(y));vec2 r=q+.13+.74*vec2(h(i+q),h(i+q+vec2(11.,7.)))-f;
  float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;
 }}
 return max(0.,sqrt(b)-sqrt(a));
}
void vertex(){w=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
 vec2 p=w.xz;
 vec2 wind=vec2(.83,.557),across=vec2(-wind.y,wind.x);
 vec2 axis=vec2(dot(p,wind),dot(p,across));
 float soil=fb(p*1.45+4.2);
 float windbed=fb(axis*vec2(1.8,5.4)+7.4);
 float fines=n(p*46.+vec2(5.4,8.2));
 float dust=n(p*111.0);
 float grit=n(vec2(p.x*12.+p.y*3.,p.y*19.));
 float iron=smoothstep(.58,.83,soil*.62+windbed*.38);
 // Real warm powdered iron palette, with enough green/blue reflection to
 // photograph amber under the lantern rather than pure dark brick red.
 vec3 oxide=mix(vec3(.252,.094,.048),vec3(.471,.190,.084),soil);
 vec3 ochre=vec3(.542,.256,.113);
 vec3 sand=mix(oxide,ochre,iron*.70);
 float ridge=abs(sin(axis.y*25.0+3.9*n(axis*vec2(1.12,.81)+8.)+.45*sin(axis.x*3.1)));
 float footprint=max(length(dFdx(p)),length(dFdy(p)));
 float near=1.-smoothstep(.012,.085,footprint);
 float patch=fb(p*.82+vec2(23.,-8.));
 float broad=n(p*.92+vec2(12.1,-7.3));
 sand*=.70+.33*windbed+.13*fines+.060*dust;
 sand*=.73+.44*patch+.13*broad;
 // Real patches of oxidised iron and differently compacted powdered sand.
 // Large mottles stay visible even when viewing from above the play area.
 sand=mix(sand,sand*vec3(.66,.57,.52),smoothstep(.53,.84,patch)*.47);
 float mineral_flecks=smoothstep(.87,.98,dust*.68+fines*.32)*near;
 sand+=vec3(.115,.068,.035)*mineral_flecks*.78;
 sand=mix(sand,sand*vec3(.61,.54,.49),smoothstep(.73,.94,grit)*.56);
 sand*=1.+(.105*(.5-ridge)+.065*(dust-.5))*near;
 // Crumbling dry crust appears only near the fragmented outside margins;
 // the actual child play pads remain soft, uncluttered sand.
 float perimeter=smoothstep(2.01,2.95,max(abs(p.x),abs(p.y)))*(.40+.60*n(p*.95));
 float dryline=fracture(p*2.23+vec2(n(p*3.1)*.38,n(p*2.4+13.)*.28));
 float crack=(1.-smoothstep(.008,.029,dryline))*perimeter;
 float ochre_edge=(smoothstep(.008,.022,dryline)*(1.-smoothstep(.035,.06,dryline)))*perimeter;
 sand*=1.-crack*.58;
 sand+=vec3(.104,.045,.016)*ochre_edge*.56;
 // Soft mineral crust, thin dusty wind ripples and tiny true normals.
 // World-space, low-frequency microrelief complements rather than
 // changes the exact collidable height field. It responds to the real lamp.
 vec2 q=p*.94+vec2(12.1,-7.3);
 float macro=n(q);
 vec2 grad=vec2(n(q+vec2(.047,0.))-macro,n(q+vec2(0.,.047))-macro)/.047;
 vec3 wn=normalize(mat3(INV_VIEW_MATRIX)*NORMAL);
 wn=normalize(wn-vec3(grad.x,0.,grad.y)*.17);
 float micro=near*(.025*fines+.016*ridge+.009*dust);
 vec2 slope=vec2(dFdx(micro),dFdy(micro));
 NORMAL=normalize(mat3(VIEW_MATRIX)*wn+vec3(slope.x,-slope.y,0.)*2.95);
 ALBEDO=sand;
 METALLIC=.015;ROUGHNESS=.88+.08*fines-.16*mineral_flecks;SPECULAR=.14+.29*mineral_flecks;
}
