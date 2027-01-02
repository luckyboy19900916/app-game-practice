shader_type spatial;
render_mode cull_disabled;
varying float brightness;

void vertex(){
 vec3 root=MODEL_MATRIX[3].xyz;
 float h=max(VERTEX.y,0.);
 float gust=sin(root.z*1.71+root.x*.45-TIME*3.98)+.44*sin(3.32*root.x+root.z*.9-TIME*5.31);
 brightness=.91+.19*gust+.17*h;
 vec3 bent=vec3(-.096+.132*gust,-.022*gust*gust,-.08-.072*cos(2.*TIME+root.x));
 VERTEX+=inverse(mat3(MODEL_MATRIX))*bent*(h*h);
}
void fragment(){
 NORMAL=normalize((VIEW_MATRIX*vec4(0.,1.,0.,0.)).xyz);
 ALBEDO=pow(max(vec3(0.),COLOR.rgb),vec3(2.05))*brightness;
 ROUGHNESS=.97;
 BACKLIGHT=ALBEDO*.33;
}
