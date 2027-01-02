shader_type spatial;
render_mode cull_disabled;
uniform bool cloth=false;
varying vec3 point;
varying vec3 color;
float hash21(vec2 p){return fract(52.982*fract(.06711*p.x+.005837*p.y));}
void vertex(){
 point=VERTEX;
 color=pow(COLOR.rgb,vec3(2.2));
 if(cloth){
  float k=UV.y;
  float phase=point.z*2.71+sin(point.x*13.)*.043+TIME*6.19;
  VERTEX.y+=k*(.089*sin(phase)+.045*cos(1.63*phase)+.044*sin(TIME*.56));
  VERTEX.x+=k*k*(.122*cos(.92*phase)+.067*sin(.94*TIME));
 }
}
void fragment(){
 vec3 p=point;
 vec2 q=UV;
 vec3 c=color;
 if(cloth){
  c*=1.+.055*sin(981.*q.x)+.05*cos(436.*q.y);
  c*=1.+.088*cos(q.y*22.);
  BACKLIGHT=c*.56;
  ROUGHNESS=.87;
 }else{
  float n=hash21(floor(q*vec2(143.,17.)));
  float chip=hash21(floor(q*vec2(91.,62.)));
  float knot=sin(q.y*4.+p.x*.5)*.7+.53*sin(13.*q.y+1.8*sin(p.z*3.13));
  float ring=q.x*318.+knot*1.73+1.26*sin(q.y*7.+p.x);
  float g=sin(ring)+.45*sin(3.11*ring+sin(6.9*q.y))+.37*cos(q.y*12.+q.x*533.);
  float crack=pow(abs(g*.548),6.)*smoothstep(.17,.92,n);
  c*=1.+.114*g+.28*(n-.5)+.176*(chip-.5)-.74*crack;
  float gray=smoothstep(-.65,.76,sin(p.x*5.48+p.y*3.72)+sin(p.z*3.7+p.y*2.9)*.82);
  c=mix(c,vec3(.178,.144,.105),.18*gray);
  c=mix(c,vec3(.018,.011,.008),smoothstep(.95,1.,chip)*.43);
  ROUGHNESS=.847;
 }
 ALBEDO=c;
 SPECULAR=.191;
}
