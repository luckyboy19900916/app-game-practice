shader_type spatial;
render_mode cull_disabled;
uniform vec3 player;
varying float tip;
varying float lane;
varying float trail;
varying float light;
uniform vec4 field;
float flow(vec2 p){
 float t=clamp((6.-p.y)/12.,0.,1.);
 float c=p.y>6.?sin(3.14159*(p.y-6.)/14.)*(1.13+.44*sin(field.z*2.1)):-2.2*t-sin(t*3.14159)*(.94+.55*sin(field.z*2.1));
 float v=1.-smoothstep(.65,2.04,abs(p.x-c));
 return field.w*v*smoothstep(-9.,-5.,p.y)*(1.-smoothstep(18.,20.,p.y));
}
float bow(vec2 p){
 float d=p.y-field.y;
 return field.w*(1.-smoothstep(.48,2.61,abs(p.x-field.x)))*smoothstep(-1.8,0.,d)*(1.-smoothstep(.18,6.,d));
}

void vertex(){
 vec3 w=MODEL_MATRIX[3].xyz;
 vec2 delta=w.xz-player.xz;
 float amt=(1.-smoothstep(0.,1.3,length(delta)))*(1.-smoothstep(1.8,3.1,player.y-w.y));
 float wave=sin(TIME*2.4+w.x*.68+w.z*.45)+sin(TIME*3.3-w.z*1.2)*.41;
 float wave2=sin(TIME*1.7-w.x*.29+w.z*.61);
 tip=clamp(VERTEX.y+.5,0.,1.);
 light=.92+.16*wave2;
 VERTEX.xz+=tip*tip*(vec2(1.15*wave+.66*wave2,.52*wave)+2.85*normalize(delta+vec2(.001))*amt);
 lane=flow(w.xz)*(.7+.3*sin(1.54*w.z+field.z*13.+.57*w.x));
 trail=bow(w.xz);
 VERTEX.y-=tip*(.19*lane+.51*trail);
 VERTEX.xyz+=inverse(mat3(MODEL_MATRIX))*(vec3(.33*trail*sign(w.x-field.x),0.,-.41*lane)*tip);
 NORMAL=vec3(0.,1.,.02);
}
void fragment(){
 NORMAL=normalize((VIEW_MATRIX*vec4(0.,1.,0.,0.)).xyz);
 ALBEDO=pow(COLOR.rgb,vec3(2.13))*mix(vec3(.32,.50,.43),vec3(1.15,1.13,.88),tip)*light;
 ALBEDO=mix(ALBEDO,vec3(.93,.48,.048),lane*.72);
 ALBEDO*=1.-.48*trail;
 EMISSION=vec3(.84,.48,.045)*lane*tip*tip;
 BACKLIGHT=ALBEDO*.26;
 ROUGHNESS=1.;
}

