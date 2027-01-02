shader_type spatial;
render_mode cull_disabled;
uniform float breeze;
varying float kind;
varying vec3 local;
void vertex(){
 kind=INSTANCE_CUSTOM.x;
 local=VERTEX;
 if(kind>6.5&&kind<8.5){
  float lift=kind<7.5?UV.x:1.-UV.y;
  float wave=5.1*breeze+MODEL_MATRIX[3].x*.65+MODEL_MATRIX[3].z*.84;
  VERTEX.z+=lift*(.21*sin(wave-5.*lift)+.057*cos(wave*1.5-9.*UV.x+UV.y));
  VERTEX.y+=.13*lift*sin(wave-6.*lift);
 }
}
void fragment(){
 vec3 c=COLOR.rgb;
 float e=.082;
 ROUGHNESS=.73;
 if(kind>.5&&kind<1.5){
  float f=local.x*152.+local.z*134.+2.*sin(6.*local.y+12.*local.x);
  c*=1.+.083*sin(f)*(1.-smoothstep(1.,4.,fwidth(f)));
 }
 if(kind>4.5&&kind<5.5){
  METALLIC=.47;
  ROUGHNESS=.32;
  e=.16;
 }
 if(kind>6.5&&kind<8.5){
  e=.14;
  if(kind<7.5){
   vec2 p=abs((UV-vec2(.26,.5))*vec2(2.,1.));
   c=mix(c,vec3(1.,.8,.34),1.-smoothstep(.19,.214,p.x+p.y));
   c=mix(c,vec3(1.,.91,.66),smoothstep(.411,.43,abs(UV.y-.5)));
  }else{
   c=mix(c,vec3(1.,.85,.63),smoothstep(.845,.866,UV.y));
  }
  BACKLIGHT=c*.41;
 }
 if(kind>8.5){
  e=kind<9.5?.37:1.58;
  ROUGHNESS=.41;
 }
 ALBEDO=c;
 EMISSION=c*e;
}