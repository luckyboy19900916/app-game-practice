shader_type spatial;
render_mode unshaded,cull_back,fog_disabled;
uniform vec3 light_dir=vec3(-.58,.72,.38);
uniform float clock=0.;
varying vec3 globe;
varying vec3 worldp;
float h(vec3 p){vec3 q=fract(p*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec3 p){
 vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h(i),h(i+vec3(1.,0.,0.)),f.x),mix(h(i+vec3(0.,1.,0.)),h(i+vec3(1.,1.,0.)),f.x),f.y),
 mix(mix(h(i+vec3(0.,0.,1.)),h(i+vec3(1.,0.,1.)),f.x),mix(h(i+vec3(0.,1.,1.)),h(i+vec3(1.)),f.x),f.y),f.z);
}
float fb(vec3 p){float s=0.,a=.54;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+vec3(8.6,3.9,2.4);a*=.48;}return s;}
void vertex(){globe=normalize(VERTEX);worldp=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
 vec3 p=normalize(globe);
 vec3 wn=normalize(mat3(INV_VIEW_MATRIX)*NORMAL);
 vec3 view=normalize(CAMERA_POSITION_WORLD-worldp);
 vec3 sun=normalize(light_dir);
 float lit=dot(wn,sun);
 float day=smoothstep(-.13,.15,lit);
 float elevation=fb(p*3.45+vec3(5.,.8,9.3))+.043*n(p*13.);
 float detail=fb(p*8.6+13.);
 float land=smoothstep(.47,.525,elevation);
 float coast=smoothstep(.415,.465,elevation)*(1.-land);
 float biome=smoothstep(.32,.74,detail);
 vec3 water=mix(vec3(.0048,.027,.105),vec3(.010,.066,.165),smoothstep(.20,.69,detail));
 water=mix(water,vec3(.023,.175,.235),coast*.77);
 vec3 grass=mix(vec3(.046,.105,.077),vec3(.137,.147,.079),biome);
 vec3 color=mix(water,grass,land);
 float frost=smoothstep(.73,.96,abs(p.y)+.046*n(p*5.3));
 color=mix(color,vec3(.35,.48,.60),frost*.79);
 // Multi-layer clouds form bands and broken spirals; their shadows on the
 // planet are displaced slightly toward the terminator.
 vec3 drift=p+vec3(clock*.0009,0.,clock*.0006);
 float cloud_field=fb(drift*5.9+vec3(14.,6.7,17.1))+.13*n(p*21.);
 float clouds=smoothstep(.545,.755,cloud_field);
 float cloud_shadow=smoothstep(.54,.70,fb((drift-vec3(.026,.01,.018))*5.9+vec3(14.,6.7,17.1)));
 color*=1.-cloud_shadow*.18*day;
 vec3 cloud_color=mix(vec3(.145,.211,.29),vec3(.43,.55,.67),smoothstep(.20,.82,lit));
 color=mix(color,cloud_color,clouds*.81);
 float diffuse=.09+.91*max(lit,0.);
 color*=diffuse;
 float ocean_glint=pow(max(dot(reflect(-sun,wn),view),0.),38.)*(1.-land)*(1.-clouds)*day;
 color+=vec3(.31,.46,.58)*ocean_glint*.32;
 float atmospheric=pow(1.-max(0.,dot(wn,view)),2.75);
 color+=vec3(.063,.185,.37)*atmospheric*(.19+.81*day);
 float warm_edge=exp(-pow(lit/.215,2.));
 color+=vec3(.058,.020,.008)*atmospheric*warm_edge;
 // Subtle pale blue night rim, not a full neon outline.
 color+=vec3(.002,.009,.021)*(1.-day);
 ALBEDO=color;
}
