shader_type spatial;
render_mode unshaded,cull_disabled;
uniform int variant=0;
uniform float clock=0.;
varying vec2 p;
float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
void vertex(){p=UV;}
void fragment(){
 vec2 uv=p;
 vec3 c=vec3(.02,.018,.075);
 if(variant==0){
  vec2 g=floor(uv*vec2(12.,10.));vec2 f=fract(uv*vec2(12.,10.));
  float bricks=step(1.,g.y)*step(g.y,4.)*step(.13,f.x)*step(.13,f.y)*step(f.x,.87)*step(f.y,.87);
  float k=mod(g.x+g.y,3.);
  vec3 b=k<1.?vec3(.93,.13,.43):(k<2.?vec3(.14,.76,.93):vec3(.93,.62,.12));
  c=mix(c,b,bricks);
  float paddle=step(abs(uv.x-.5),.14)*step(.78,uv.y)*step(uv.y,.83);
  float ball=1.-smoothstep(.022,.030,length(uv-vec2(.51,.63)));
  c+=vec3(.66,1.,.61)*paddle+vec3(1.)*ball;
 }else if(variant==1){
  c=mix(vec3(.97,.43,.24),vec3(.22,.09,.37),smoothstep(.25,.77,uv.y));
  float hill=step(.53+abs(uv.x-.53)*.52,uv.y);
  c=mix(c,vec3(.10,.07,.26),hill);
  float sun=1.-smoothstep(.13,.137,length((uv-vec2(.5,.36))*vec2(1.,.90)));
  c+=vec3(1.,.66,.19)*sun*.86;
  c=mix(c,vec3(.92,.67,.36),step(abs(uv.x-.50),.012)*step(.59,uv.y));
 }else if(variant==2){
  c=mix(vec3(.11,.52,.93),vec3(.14,.65,.21),step(.68,uv.y));
  float coins=0.;
  for(int i=0;i<4;i++){vec2 q=uv-vec2(.25+float(i)*.13,.42-.06*mod(float(i),2.));coins=max(coins,1.-smoothstep(.024,.03,length(q)));}
  c+=vec3(.92,.67,.11)*coins;
  c=mix(c,vec3(.94,.25,.09),step(abs(uv.x-.50),.047)*step(.52,uv.y)*step(uv.y,.66));
 }else{
  vec2 g=floor(uv*vec2(9.,12.)),f=fract(uv*vec2(9.,12.));
  float a=step(3.,g.y)*step(.43,h(g))*step(.08,f.x)*step(f.x,.92)*step(.08,f.y)*step(f.y,.92);
  float k=mod(g.x+g.y,4.);
  vec3 b=k<1.?vec3(.94,.18,.38):(k<2.?vec3(.16,.85,1.):(k<3.?vec3(1.,.75,.15):vec3(.50,.88,.28)));
  c=mix(c,b,a);
 }
 float bezel=1.-smoothstep(.015,.038,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
 float scan=.91+.09*sin(uv.y*401.);
 ALBEDO=c*scan*(1.-bezel*.48)*1.00;
}
