shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
varying vec3 p;
void vertex(){p=VERTEX;}
float h(vec3 v){return fract(sin(dot(v,vec3(51.71,27.12,95.43)))*43758.5453);}
float n3(vec3 v){
 vec3 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);
 float a=mix(h(i),h(i+vec3(1,0,0)),f.x);
 float b=mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x);
 float c=mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x);
 float d=mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x);
 return mix(mix(a,b,f.y),mix(c,d,f.y),f.z);
}
void fragment(){
 float top=smoothstep(-.28,.12,p.y);
 vec3 warp=vec3(n3(p*.77+vec3(4.1,8.,1.9)),n3(p*.77+vec3(-5.3,.8,-7.2)),n3(p*.77+vec3(7.1,-5.4,1.9)))-.5;
 vec3 q=p+warp*.44;
 float chunks=.57*n3(q*1.52)+.27*n3(q*3.9)+.16*n3(q*9.5);
 float grit=n3(q*54.);
 float veins=pow(.5+.5*sin(q.y*10.2+q.x*1.4+n3(q*3.)*5.9),13.)*(1.-top);
 vec3 cold=vec3(.067,.106,.118), warm=vec3(.32,.27,.19);
 vec3 dust=mix(cold,vec3(.16,.159,.134),chunks);
 vec3 hearth=mix(vec3(.19,.173,.14),warm,chunks);
 vec3 c=mix(dust,hearth,top);
 c*=.82+.22*chunks+.105*grit;
 c=mix(c,vec3(.31,.279,.22),veins*.19);
 ALBEDO=c;
 METALLIC=0.;
 ROUGHNESS=.85+.12*grit;
 SPECULAR=.27;
 EMISSION=c*.020;
}
