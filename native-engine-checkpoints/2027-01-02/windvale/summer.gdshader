shader_type sky;
uniform float evening=0.;
uniform sampler2D grain:filter_linear_mipmap,repeat_enable;

// Interpolate adjacent horizontal slices of a deterministic noise volume.
float volume(vec3 p) {
 vec3 f=fract(p);
 vec3 ip=floor(p);
 f=f*f*(3.-2.*f);
 vec2 step_y=vec2(43.,19.);
 vec2 a=ip.xz+f.xz+step_y*ip.y+.5;
 return mix(textureLod(grain,a/256.,0.).b,textureLod(grain,(a+step_y)/256.,0.).b,f.y);
}
float mass(vec3 p) {
 return .49*volume(p)+.301*volume(p*2.14+17.)+.209*volume(p*4.21-4.);
}
float detail(vec3 p) {
 return .163*(volume(p*9.34+21.)-.5)+.092*(volume(p*19.87-14.)-.5);
}
void sky(){
 if(AT_CUBEMAP_PASS){
  COLOR=mix(vec3(.246,.44,.798),vec3(.683,.31,.17),evening);
 }else{
  vec3 v=EYEDIR;
  vec3 sun=normalize(mix(vec3(-.65,.61,-.44),vec3(.25,.20,-.90),evening));
  float glow=distance(sun,v);
  float h=max(.0,v.y);
  vec3 blue=mix(vec3(.715,1.044,1.25),vec3(.026,.311,.756),smoothstep(.015,.219,h));
  blue=mix(blue,vec3(.009,.087,.36),smoothstep(.129,.62,h));
  vec3 dusk=mix(vec3(1.62,.614,.171),vec3(.185,.124,.283),smoothstep(.009,.326,h));
  dusk=mix(dusk,vec3(.036,.072,.228),smoothstep(.182,.576,h));
  vec3 c=mix(blue,dusk,evening);
  float stream=TIME*.013;
  vec2 uv=v.xz/(.14+h);
  float wisps=mass(vec3(uv.x*2.2-stream,.075,uv.y*7.6));
  c+=smoothstep(.54,.79,wisps)*(.172-evening*.113)*smoothstep(.0,.11,h);
  c+=mix(vec3(1.,.88,.66),vec3(.93,.397,.061),evening)*(.35*exp(-2.7*glow)+1.74*exp(-17.*glow));
  c+=vec3(6.,5.,4.)*(1.-smoothstep(.028,.035,glow));
  c+=vec3(1.34,.491,.168)*evening*exp(-4.3*glow);
  if(h>.005){
   vec3 cloud_col=vec3(0.);
   float cover=0.;
   // Trace a curved cloud shell rather than stretching the hilltop
   // silhouettes against the lower surface of a horizontal layer.
   vec3 ray=normalize(v+vec3(0.,.28,0.));
   vec3 start=vec3(2.33-stream,.19,-1.17)+ray*4.56;
   float base=volume(start*.48+vec3(7.,12.,4.));
   vec3 bend=vec3(base-.5,.16*(base-.36),.12*(base-.5));
   float halo=exp(-2.85*glow);
   float gap=.057*exp(-13.*abs(v.x+.23));
   for(int i=0;i<12;i++){
    float w=float(i)/11.;
    vec3 p=start+ray*(w*.829)+bend;
    float dome=abs(w*2.-.96);
    float bulk=mass(p);
    float d=bulk-.552-.211*dome*dome+.097*(base-.5)-gap;
    if(d>-.099){
     d+=detail(p);
     float density=smoothstep(-.014,.104,d)*smoothstep(.49,.621,bulk);
     if(density>.001){
      float facing=mass(p+sun*.139);
      float back=volume(p+sun*.443);
      float shade=clamp(.488+3.1*(bulk-facing)+.82*(.50-back)+.364*(w-.42)+.43*(h-.17),0.,1.);
      float edge=(1.-smoothstep(.017,.136,d))*smoothstep(.12,.82,shade);
      vec3 silver=mix(vec3(.147,.237,.43),vec3(1.54,1.56,1.58),shade*shade);
      silver+=vec3(1.,.94,.796)*(.674*edge+.619*halo);
      vec3 amber=mix(vec3(.079,.058,.112),vec3(1.32,.474,.139),shade*shade);
      amber+=(edge*.65+1.03*halo*halo)*vec3(1.,.505,.141);
      cloud_col+=mix(silver,amber,evening)*density*(1.-cover);
      cover+=density*(1.-cover);
     }
    }
    if(cover>.991)break;
   }
   c+=(cloud_col-c*cover)*smoothstep(.018,.144,h);
   // Forward scattering from the smallest droplets around the sun.
   // Angular streaks are anchored to the light and fade behind thick cloud.
   if(glow<.76){
    vec2 lateral=(v.xy-sun.xy)/max(glow,.041);
    float rays=volume(vec3(lateral*7.,stream))*.71+volume(vec3(lateral*18.,stream+6.))*.29;
    float shafts=smoothstep(.44,.72,rays)*smoothstep(.035,.103,glow)*(1.-smoothstep(.13,.73,glow));
    vec3 beam=mix(vec3(.99,.926,.813),vec3(1.,.552,.195),evening);
    float disc=(1.-smoothstep(.015,.035,glow))*cover;
    c+=beam*(.156*shafts*(1.-cover*.77)+.77*cover*exp(-13.6*glow)+1.78*disc);
   }
  }
  COLOR=max(c,vec3(.0));
 }
}
