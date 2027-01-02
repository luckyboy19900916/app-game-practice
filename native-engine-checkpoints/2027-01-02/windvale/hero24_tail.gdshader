shader_type spatial;
// Spring motion travels from the root to the white brush tip.
// Local +Z is the tail axis, not the pivot's forward direction.
uniform float seconds=0.;
uniform float speed=0.;
uniform float bank=0.;
uniform float hop=0.;
uniform float whip=0.;
varying vec3 brush_pos;
void vertex() {
 vec3 p=VERTEX;
 brush_pos=p;
 float k=clamp(p.z*1.41,0.,1.);
 // Displace the shared edges of adjacent rings identically. The pale
 // guard hairs sweep backwards, gently breaking up the band boundaries.
 float polar=atan(p.x,p.y+.101*sin(k*3.14159)-.126*k*k+.001);
 float shape=sin(k*3.14159);
 float tuft=sin(6.*polar+12.*k)+.51*sin(11.*polar-16.*k)+.32*sin(9.*polar+25.*k);
 VERTEX.z+=.009*shape*tuft;
 VERTEX.xy+=.0025*shape*tuft*vec2(sin(polar),cos(polar));
 float a=seconds*3.54-k*3.25;
 float drift=.045*sin(a)+.023*sin(seconds*5.11-5.*k)-.064*bank;
 float nod=(.054*cos(a)+.029*speed*sin(6.11*seconds-3.4*k)+.10*whip)*(1.-.78*hop)-.171*hop;
 VERTEX.xy+=k*k*vec2(drift,nod);
 vec2 slope=2.82*k*vec2(drift,nod)+k*k*1.41*vec2(-.146*cos(a)-.115*cos(5.11*seconds-5.*k),.176*sin(a)-.098*speed*cos(6.11*seconds-3.4*k));
 slope.y+=hop*k*k*(.098*speed*cos(6.11*seconds-3.4*k)-.176*sin(a))*.78*1.41;
 NORMAL=normalize(vec3(NORMAL.xy,NORMAL.z-dot(NORMAL.xy,slope)));
}
void fragment() {
 float k=clamp(brush_pos.z*1.41,0.,1.);
 float a=atan(brush_pos.x,brush_pos.y+.101*sin(k*3.14159)-.126*k*k+.001);
 float phase=a*46.+5.7*sin(a*3.+brush_pos.z*5.7)+brush_pos.z*14.;
 float grain=cos(phase)*(1.-smoothstep(.82,3.1,fwidth(phase)));
 float tip=smoothstep(.26,.708,brush_pos.z);
 float fringe=cos(a*12.+brush_pos.z*22.);
 float light_wrap=smoothstep(-.81,.7,cos(a-.28));
 float halo=pow(1.-clamp(dot(normalize(VIEW),NORMAL),0.,1.),3.);
 vec3 tint=COLOR.rgb;
 if (!OUTPUT_IS_SRGB) {
  tint=mix(tint/12.92,pow((tint+.055)/1.055,vec3(2.4)),step(vec3(.04045),tint));
 }
 ALBEDO=tint*(.855+grain*.064+.043*fringe+.051*tip+.14*light_wrap);
 ROUGHNESS=.88;
 RIM=.195+.071*tip;
 RIM_TINT=.79;
 EMISSION=tint*.14*halo;
}