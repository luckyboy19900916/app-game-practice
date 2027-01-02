shader_type canvas_item;
uniform sampler2D src:hint_screen_texture,filter_linear,repeat_disable;
uniform vec2 sun_pos;
uniform float intensity;
void fragment(){
 vec2 uv=SCREEN_UV;
 vec3 c=textureLod(src,uv,0.).rgb;
 vec2 v=(sun_pos-uv);
 float r=length(v*vec2(1.77778,1.));
 float a=0.;
 float decay=1.;
 if(intensity>.001) for(int i=0;i<12;i++){
  vec3 tap=textureLod(src,uv+v*(float(i)*.036),0.).rgb;
  a+=smoothstep(.76,.99,tap.r)*smoothstep(.48,.88,tap.g)*decay;
  decay*=.889;
 }
 float sun=exp(-4.7*r)+.56*exp(-12.*r);
 float shaft=a*.0214*intensity*exp(-r*1.2);
 c=(c-.45)*1.105+.45;
 c+=vec3(.023,.014,.051)*(1.-smoothstep(.08,.65,c.g));
 c+=vec3(1.,.51,.18)*(sun*.213*intensity+shaft);
 c*=1.-.29*dot(uv-.5,uv-.5);
 COLOR=vec4(c,1.);
}