shader_type spatial;
render_mode cull_disabled,diffuse_lambert;
uniform sampler2D sprig:filter_linear_mipmap,repeat_disable;
varying vec3 tint;
varying vec3 local_n;
varying vec3 at;
varying float fine;
void vertex(){
 vec3 w=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
 float breeze=sin(.24*w.x+.41*w.z+TIME*1.41)+.54*cos(.42*w.z+TIME*.93);
 VERTEX.x+=step(-.5,UV2.x)*.009*max(VERTEX.y,0.)*breeze;
 VERTEX.z+=.003*UV.y*max(UV2.x,0.)*sin(2.5*w.y+w.x+TIME*2.18);
 local_n=normalize(mat3(MODEL_MATRIX)*NORMAL);
 tint=COLOR.rgb;
 at=w;
 fine=UV2.y;
}
void fragment(){
 vec3 n=normalize(local_n);
 vec3 c;
 if(UV2.x>.5){
  vec2 leaf=texture(sprig,UV,-.66).rg;
  float faraway=smoothstep(27.,150.,distance(CAMERA_POSITION_WORLD,at));
  float cutoff=mix(.385,.115,faraway);
  float taper=1.-smoothstep(.62,.98,abs(UV.x*2.-1.)+.59*UV.y*UV.y);
  if(leaf.r*mix(1.,taper,faraway)<cutoff){discard;}
  float sun=leaf.g/max(.08,leaf.r);
  vec3 green=mix(vec3(.113,.258,.216),vec3(.394,.495,.219),clamp(tint.r*2.12,0.,1.));
  green=mix(green,vec3(.617,.527,.228),smoothstep(.405,.81,tint.r));
  c=pow(green,vec3(2.13))*(.71+.89*sun)*fine;
  c+=vec3(.081,.076,.02)*max(0.,sun-.51)*smoothstep(.53,.91,UV.y);
  float bright=.83+.18*sin(.74*at.x+.41*at.y+at.z*.55)+.12*sin(12.*at.x+8.*at.z+7.*at.y);
  c*=bright;
  BACKLIGHT=c*.23;
  EMISSION=c*.105;
 }else if(UV2.x<-.5){
  float stripe=at.y+.24*at.z-.16*at.x+.077*sin(at.z*4.+at.x*5.2)+.049*sin(at.y*12.+at.x*7.1);
  float grain=sin(71.*stripe+.4*sin(at.x*35.))*sin(at.z*47.-at.x*14.2);
  float rib=sin(stripe*24.+.35*sin(at.y*4.+at.z*12.));
  c=pow(tint,vec3(2.22))*(.84+.083*grain+.049*rib);
  float moss=smoothstep(.91,1.23,n.y+.153*sin(at.x*4.6+at.z*7.)+.116*rib+.092*grain);
  c=mix(c,vec3(.085,.157,.043),moss*.8);
 }else{
  float grain=sin(18.*UV.x+sin(UV.y*11.)+cos(5.*at.z))+.55*cos(43.*UV.x+7.*at.x+sin(11.*at.y));
  c=vec3(.167,.092,.059)*fine*(.87+.14*grain);
 }
 NORMAL=normalize(mat3(VIEW_MATRIX)*n);
 ALBEDO=c;
 ROUGHNESS=.94;
 SPECULAR=.13;
}