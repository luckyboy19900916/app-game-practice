shader_type spatial;
varying float shade;
void vertex(){
 float h=VERTEX.y+.5;
 float a=atan(VERTEX.x,VERTEX.z);
 float f=sin(a*9.0)+.56*sin(a*6.0+.3);
 VERTEX.xz*=.94+f*.145;
 VERTEX.y+=.088*f*(1.-h);
 shade=.66+.55*h+.068*f;
}
void fragment(){
 ALBEDO=pow(COLOR.rgb,vec3(2.21))*shade;
 ROUGHNESS=.92;
}