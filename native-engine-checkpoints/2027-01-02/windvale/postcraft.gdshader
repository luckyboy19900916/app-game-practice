shader_type spatial;
render_mode cull_disabled;
varying vec3 site;
void vertex(){site=VERTEX;}
void fragment(){
 float grain=sin(88.3*site.x+37.6*site.y+51.8*site.z+1.6*cos(site.y*8.+sin(site.z*1.7)));
 float chip=fract(sin(dot(floor(site*163.),vec3(5.478,63.87,28.41)))*14956.49);
 float h=clamp(UV.x,0.,1.);
 ALBEDO=COLOR.rgb*(.954+.062*chip+h*(.077*grain+.049*cos(grain+site.y*274.)));
 ROUGHNESS=mix(.381,.798,h);
 METALLIC=.024;
}
