shader_type spatial;
render_mode cull_disabled,unshaded,depth_draw_never,blend_mix;
uniform sampler2D grit:filter_linear_mipmap,repeat_enable;
uniform float clock;
uniform float dusk;
varying vec2 uv;
varying float kind;
varying float phase;
void vertex(){
 uv=UV;
 kind=COLOR.r;
 phase=COLOR.b*4.;
 if(kind<.4){
   VERTEX.x+=.039*sin(uv.x*24.+uv.y*7.-clock*4.)*uv.y;
   VERTEX.y+=.048*cos(uv.x*13.-clock*5.)*(1.-uv.y);
 }
}
vec4 f(vec2 x){return texture(grit,x/256.);}
void fragment(){
 float t=clock+phase;
 float y=sqrt(uv.y+.08);
 vec2 q=vec2(uv.x*28.,y*11.-t*5.);
 vec4 a=f(q*.27);
 vec4 b=f(q+vec2(a.y,0.));
 vec4 c=f(q*vec2(3.,1.57)+a.x);
 vec4 spray=f(q*vec2(6.8,3.51)+c.gr);
 float flow=a.r*.38+b.g*.28+c.a*.23+spray.w*.11;
 float crest=1.-smoothstep(.016,.127,uv.y);
 float bottom=smoothstep(.75,1.,uv.y);
 float froth=smoothstep(.37,.81,flow+bottom*.25+crest*.18);
 float opacity=(1.-smoothstep(.31,.56,abs(uv.x-.5)+.16*(a.w-.57)))*smoothstep(.012,.26,flow);
 vec3 tint=mix(vec3(.075,.326,.42),vec3(.76,.985,1.08),froth);
 if(kind>.4){
   vec2 x=uv*2.-1.;
   float d=length(x)+.19*(flow-.5)+.126*(a.b-.41);
   float bubbles=sin(26.*d-t*6.+a.b+c.r*3.74);
   tint=mix(vec3(.118,.641,.595),vec3(1.),.58+.29*bubbles+.18*spray.g);
   opacity=(1.-smoothstep(.21,.938,d+.091*bubbles-.083*c.b+.122*spray.a))*(.684+.24*spray.g);
 }
 ALBEDO=tint*(.88+.225*spray.a)*mix(vec3(.97,1.,1.),vec3(.9,.61,.44),dusk);
 ALPHA=opacity*(.76+.222*b.g);
}
