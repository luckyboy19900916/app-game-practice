shader_type spatial;
render_mode cull_disabled;
uniform vec3 dye : source_color=vec3(.84,.18,.07);
uniform float moment;
uniform float shift;
varying float silk;
void vertex(){
 float d=UV.x;
 float t=moment*3.31+shift;
 float w=sin(t-8.1*d+.5*cos(5.7*d+shift));
 VERTEX.z+=d*(.29*w+.085*cos(9.1*d-t*1.41));
 VERTEX.y+=d*(.23*sin(5.2*d-t*.64)+.094*cos(t*1.54-11.6*d));
 VERTEX.x+=d*.058*sin(t*2.+UV.y*20.);
 silk=.93+.07*w;
}
void fragment(){
 vec3 cream=vec3(1.,.863,.538);
 vec3 warm=vec3(1.,.47,.041);
 vec3 ink=vec3(.009,.045,.057);
 float x=UV.x;
 float y=UV.y;
 float v=abs(fract(y)-.5);
 float h=abs(v-.25)*4.;
 vec3 c=mix(dye*.67,dye*1.16,smoothstep(.1,.91,y));
 if(x>.255){
  vec2 pos=vec2(x*9.65,y*10.);
  pos.x-=mod(floor(pos.y),2.)*.5;
  float ring=length(vec2((fract(pos.x)-.24)*.84,fract(pos.y)-.5));
  float seam=1.-smoothstep(.01,.045,abs(ring-.46));
  c=mix(c,mix(cream,warm,.27),seam*(1.-smoothstep(.84,.99,x))*.82);
  c=mix(c,cream,.69*smoothstep(.31,.45,abs(y-.5)));
  if(x>.815)c=mix(c,dye,.74);
  if(x>.84)c=mix(c,cream,.7*step(.52,cos(86.*y+6.*x)));
 }
 if(x<.024||abs(x-.243)<.016||abs(x-.803)<.014)c=warm;
 if(abs(x-.225)<.009||abs(x-.04)<.009)c=cream;
 vec2 eye=vec2((x-.131)*7.21,(abs(y-.5)-.25)*5.13);
 float ball=length(eye);
 if(ball<.496)c=ink;
 if(ball<.438)c=cream;
 if(ball<.35)c=warm;
 if(ball<.293)c=ink;
 if(length(eye-vec2(-.091,.11))<.10)c=vec3(1.);
 c*=.92+.11*sin(UV.y*219.+x*6.);
 ALBEDO=c*silk;
 EMISSION=c*.10;
 ROUGHNESS=.59;
 BACKLIGHT=c*.45;
}
