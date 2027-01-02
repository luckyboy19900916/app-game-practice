shader_type spatial;
render_mode cull_disabled,diffuse_burley,specular_schlick_ggx;
instance uniform float flip_time=0.;
instance uniform float hatch=0.;
instance uniform float rescued=0.;
instance uniform float token=0.;
varying float lit;
varying vec3 local;
float swell(float a,float z,float t){
 float rip=a*3.20+z*2.59-t;
 return a*(.268*sin(rip)*(.73+.30*a)+.039*sin(rip*2.+z*1.6)+.046)
       +.034*cos(t*.91-z*3.)*(.64+a);
}
void vertex() {
 local=VERTEX;
 float a=abs(VERTEX.x);
 float t=flip_time;
 float z=VERTEX.z;
 float thin=smoothstep(.39,1.74,z);
 float w=swell(a,z,t);
 VERTEX.y+=w+thin*.181*sin(z*4.07-1.25*t);
 VERTEX.x+=.239*thin*sin(z*3.9-t*.81+1.);
 if(UV2.x<.2){
  float dx=(swell(a+.005,z,t)-w)*200.*sign(local.x);
  float dz=(swell(a,z+.005,t)-w)*200.;
  NORMAL=normalize(NORMAL-vec3(dx,.0,dz)*NORMAL.y);
 }
 lit=sin(t*.782+z*6.+a*2.)*.5+.5;
}
float spot(vec2 p,float r,float blur){return 1.-smoothstep(r-blur,r+blur,length(p));}
float ink(float x,float r){return 1.-smoothstep(.58*r,1.14*r,abs(x));}
void fragment(){
 float a=abs(UV.x);
 float v=UV.y;
 float code=UV2.x;
 float kid=hatch;
 vec3 navy=vec3(.009,.039,.146);
 vec3 lagoon=vec3(.006,.318,.406);
 vec3 fire=vec3(.895,.119,.017);
 vec3 brass=vec3(.98,.49,.065);
 vec3 cream=vec3(1.,.936,.671);
 vec3 white=vec3(.798,1.,.973);
 vec3 mint=vec3(.095,.878,.806);
 vec3 blue=vec3(.021,.121,.371);
 vec3 main_hue=mix(lagoon,mix(fire,vec3(.023,.523,.764),token),kid);
 vec3 shadow_col=mix(navy,mix(vec3(.273,.038,.007),blue,token),kid);
 vec3 glow=mix(mint,mix(brass,white,token),kid);
 vec3 color=shadow_col;
 vec3 emit=vec3(0.);
 if(code<.4){
  float front=1.-v;
  float vein=sin(.39+a*14.+v*6.)*.024;
  float belly=1.-step(.0,UV2.y);
  float curve=v+.104*cos(5.*a+.16)+.056*sin(a*11.+.54);
  float mask=smoothstep(.044,.526,a)*smoothstep(.028,.30,v);
  color=mix(shadow_col,main_hue,.19+.81*mask);
  color*=.855+.19*cos(12.*v-5.*a)+.17*lit;
  color=mix(color,main_hue,ink(curve-.28,.16)*.75);
  float curvy=curve-.71+.024*sin(14.*a);
  color=mix(color,shadow_col,smoothstep(.026,.059,curvy));
  color=mix(color,glow,ink(curvy+.036,.032)*.65);
  float seam=ink(curvy-.033,.009)+ink(curve-.137,.012);
  color=mix(color,brass,clamp(seam*.98,.0,1.));
  float dist=abs(a-.113-.309*v+.034*cos(v*13.));
  float st=dist+.12*front;
  float arcs=ink(curve-.42,.014)*ink(a-.491,.318)*.94;
  float dots=.0;
  for(int i=0;i<3;i++){
   float id=float(i);
   float x=a*(14.+id*5.)+id*.25;
   vec2 pp=vec2((fract(x)-.5)/(14.+id*5.),(curve-.445-id*.063)*.52);
   dots+=spot(pp,.008+.008*sin(1.82*floor(x)+id*3.)*.76,.0043);
  }
  float emblem=length(vec2(a,local.z+.028));
  float star=ink(emblem-.148,.0075)+ink(abs(a*.97)+abs(local.z+.028)-.107,.012)+spot(vec2(a,local.z+.028),.039,.008);
  float specks=clamp(dots*smoothstep(.14,.248,a)+arcs+star,0.,1.);
  color=mix(color,white,specks);
  emit+=glow*(specks*.8+ink(curvy+.036,.032)*.13);
  float lip=ink(v-.068,.024)+ink(v-.938,.023)+smoothstep(.924,.988,a);
  color=mix(color,cream,min(1.,lip));
  color=mix(color,white,smoothstep(.74,.91,a)*.37);
  if(belly>.5){
   float pale=(1.-smoothstep(.40,.935,a))*.94;
   pale*=smoothstep(.018,.14,v)*(1.-smoothstep(.783,.978,v));
   color=mix(color,mix(cream,white,.65),pale);
   float gill=1.-smoothstep(.0005,.016,abs(fract((v-.13+.18*a)*21.)-.49)*.084);
   color*=1.-gill*ink(a-.128,.075)*ink(v-.292,.131)*.75;
  }
 }else if(code<1.5){
  color=mix(main_hue,glow,smoothstep(.35,1.,a));
  color=mix(color,brass,ink(a-.85,.056));
 }else if(code<2.5){
  color=mix(shadow_col,glow,smoothstep(.04,.94,a));
  color=mix(color,brass,smoothstep(.879,.934,a));
  emit+=glow*smoothstep(.48,.99,a)*.44;
 }else if(code<3.5){
  color=mix(mix(cream,brass,.44),glow,smoothstep(.04,.93,a));
  color=mix(color,main_hue,ink(a-.36,.058)+ink(a-.51,.035));
 }else if(code<4.5){
  color=mix(main_hue,brass,smoothstep(.44,.95,a));
 }else if(code<5.5){
  color=brass;
 }else if(code<6.5){
  color=vec3(.005,.012,.021);
 }else{
  color=white;emit=vec3(.72);
 }
 ALBEDO=color;
 ROUGHNESS=code>5.5?.21:.4;
 SPECULAR=.39;
 RIM=.34;
 RIM_TINT=.35;
 EMISSION=emit+color*(.099+kid*.279+rescued*.44);
}
