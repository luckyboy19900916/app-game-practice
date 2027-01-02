shader_type spatial;
varying float edge;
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
 edge=VERTEX.x+.5;
 vec3 w=MODEL_MATRIX[3].xyz;
 float t=bow(w.xz);
 VERTEX.xyz+=inverse(mat3(MODEL_MATRIX))*vec3(.28*t*sign(w.x-field.x),-.16*t,-.22*flow(w.xz));
 VERTEX.y+=.14*sin(w.x*3.1+w.z+TIME*3.);
}
void fragment(){
 vec3 c=pow(COLOR.rgb,vec3(2.17));
 ALBEDO=mix(c*vec3(.77,.58,.64),c,edge);
 EMISSION=c*.095;
 BACKLIGHT=c*.34;
 ROUGHNESS=.83;
}
