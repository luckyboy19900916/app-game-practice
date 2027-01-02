shader_type spatial;
varying vec2 coord;
void vertex(){coord=UV;}
void fragment(){
 float r=coord.x*109.+sin(coord.y*7.)*.54;
 float stripes=sin(r)*.16+sin(2.23*r)*.082+sin(.42*r)*.15;
 ALBEDO=pow(COLOR.rgb,vec3(2.26))*(1.+stripes);
 ROUGHNESS=.95;
}