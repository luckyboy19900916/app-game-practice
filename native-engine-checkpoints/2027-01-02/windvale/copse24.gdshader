shader_type spatial;
render_mode cull_disabled,diffuse_lambert;
uniform sampler2D shoots:filter_linear_mipmap,repeat_disable;
varying vec3 tint;
varying vec3 at;
varying vec3 norm;
varying float ground;

void vertex(){
 vec3 tree=MODEL_MATRIX[3].xyz;
 at=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
 ground=VERTEX.y;
 float breeze=sin(.33*tree.x-.28*tree.z-1.64*TIME);
 float bend=.043*max(0.,VERTEX.y-.29)*breeze;
 VERTEX+=vec3(bend,0.,.46*bend);
 if(UV.x>1.9){
  float tip=fract(UV.y*2.);
  float pulse=sin(.64*at.x+.53*at.z-2.43*TIME)+.41*sin(.9*at.z-.56*at.x-3.9*TIME);
  float flick=.0074*tip*pulse;
  VERTEX+=vec3(flick,.43*flick,.0037*tip*sin(at.x*2.+3.26*TIME+at.z));
 }
 norm=normalize(MODEL_NORMAL_MATRIX*NORMAL);
 tint=pow(max(COLOR.rgb,vec3(0.)),vec3(2.17));
 if(UV.x>1.9){
  float warmth=.5+.5*sin(tree.x*43.98+tree.z*12.5);
  tint*=mix(vec3(.93,.944,1.04),vec3(1.24,1.006,.884),warmth);
 }
}

void fragment(){
 vec3 n=normalize(norm);
 vec3 c=tint;
 if(UV.x>1.9){
  vec2 coord=UV-vec2(2.,0.);
  vec2 card=fract(coord*2.);
  vec4 imprint=texture(shoots,coord,-.55);
  float faraway=smoothstep(22.,137.,distance(CAMERA_POSITION_WORLD,at));
  float tip=abs(card.x*2.-1.)+.59*abs(card.y*2.-1.);
  float fade=1.-smoothstep(1.04,1.44,tip);
  if(imprint.r*mix(1.,fade,faraway)<mix(.437,.263,faraway))discard;
  vec3 ink=imprint.gba/max(.15,imprint.r);
  float pulse=sin(.92*at.x+1.36*at.y-.66*at.z+.17*sin(1.78*TIME+at.x));
  float fleck=.5+.5*sin(3.8*at.x+4.81*at.z+5.06*at.y)*cos(5.74*at.y+6.03*at.x);
  float sun=smoothstep(.25,.87,fleck*.49+.28*pulse+.46*ink.x);
  n=normalize(n+vec3(1.29*(ink.y-.5),.97*(ink.x-.48),.26*(card.x-.5)));
  c*=.329+1.016*ink.x+.26*sun+.064*pulse;
  c+=vec3(.052,.024,.001)*sun*ink.x;
  c=mix(c,vec3(.112,.064,.036),smoothstep(.42,.82,ink.z));
  BACKLIGHT=c*(.219+.21*ink.x);
  EMISSION=c*(.064+.081*sun);
 }else{
  float pattern=.5+.5*sin(at.x*6.+at.y*4.9)*sin(at.z*8.+at.y*13.);
  float groove=dot(at.xz,vec2(38.1,51.9))+at.y*2.+sin(at.y*5.+at.x*5.)*.83;
  float ridge=.5+.5*cos(groove+.37*cos(2.29*groove));
  c*=(.92+.16*pattern)*(.84+.39*ridge+.07*sin(19.*at.y+groove*.07));
  float veins=.5+.5*sin(at.x*14.1+at.z*13.2+sin(at.y*12.+at.z*9.));
  float grain=sin(dot(at,vec3(11.,25.,31.))+sin(44.*at.y))*cos(dot(at,vec3(-13.,28.,26.))+veins*3.7);
  float moss=1.-smoothstep(.014,.151,ground+.085*(veins-.5)+.036*grain);
  vec3 lichen=mix(vec3(.055,.119,.032),vec3(.244,.358,.07),ridge*.39+.61*veins);
  c=mix(c,lichen,smoothstep(.21,.74,moss+.19*grain+.136*ridge));
  c=mix(c,vec3(.23,.246,.112),.33*smoothstep(.59,.91,grain*.64+.46*veins-.55*ground));
  BACKLIGHT=c*.11;
  EMISSION=c*.042;
 }
 NORMAL=normalize(mat3(VIEW_MATRIX)*n);
 ALBEDO=c;
 ROUGHNESS=.91;
 SPECULAR=.16;
}
