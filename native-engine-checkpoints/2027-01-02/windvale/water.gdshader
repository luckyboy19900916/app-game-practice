shader_type spatial;
render_mode unshaded;
uniform sampler2D topo:filter_linear,repeat_disable;
uniform sampler2D reflection:filter_linear,repeat_disable;
varying vec3 w;
uniform int trail_count=0;
uniform vec4 crests[20];
uniform vec2 strength[20];
vec3 nearest_edge(vec2 p, vec2 a, vec2 b, int j, vec3 best){
 vec2 v=b-a;
 float x=clamp(dot(p-a,v)/max(dot(v,v),.00001),0.,1.);
 vec2 q=(a-p)+v*x;
 float r=dot(q,q);
 if (r<best.x)return vec3(r,mix(strength[j-1],strength[j],x));
 return best;
}

float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 p){
 return .57*noise(p)+.29*noise(p*2.11+5.)+.14*noise(p*4.34-3.);
}

void vertex(){w=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
 vec2 p=w.xz;
 float t=TIME;
 float coast=texture(topo,(p+vec2(92.5,154.5))/vec2(185.,205.)).r;
 float sea=1.-smoothstep(-2.,.03,coast);
 vec2 uv=p*vec2(.95,5.);
 float d=fbm(uv*.48+vec2(-.3*t,.94*t));
 float rip=noise(uv*1.35+vec2(t,.6*t)+d*2.);
 float waves=sin(coast*17.+t*3.+d*3.);
 float foam=1.-smoothstep(.015,.25,-coast+waves*.072);
 float depth=clamp(sea+.16*(d-.5),0.,1.);
 vec3 view=normalize(w-CAMERA_POSITION_WORLD);
 vec3 col=mix(vec3(.125,.58,.47),vec3(.004,.165,.199),depth);
 vec2 ruv=vec2(SCREEN_UV.x,1.-SCREEN_UV.y);
 ruv+=vec2(.009*(rip-.5),.056*(d-.5)+.02*(rip-.5));
 vec3 image=texture(reflection,ruv).rgb;
 float fres=pow(1.-abs(view.y),2.);
 col=mix(col,image,.18+.49*fres);
 float ray=abs(view.x+.065+(d-.5)*.19);
 float light=exp(-ray*11.);
 float sun=pow(max(0.,1.-ray*6.),3.);
 float spark=smoothstep(.63,.86,.53*rip+.47*d);
 col+=vec3(1.,.51,.18)*(.18*light+sun*.54);
 col+=vec3(1.,.76,.4)*spark*(.32+light*5.6);
 col+=vec3(1.,.96,.71)*smoothstep(.72,.96,rip)*sun*3.;
 col+=vec3(.28,.36,.32)*smoothstep(.82,.95,noise(uv*vec2(.55,1.6)+vec2(0.,t)+d));
 vec2 splash=(p-vec2(-4.41,-65.89))*vec2(.58,1.);
 float pool=length(splash);
 float current=sin(pool*7.-TIME*5.+d*5.);
 float eddy=(1.-smoothstep(.55,4.8,pool))*(.39+.45*rip+.51*current);
 col=mix(col,vec3(.18,.76,.71),1.-smoothstep(.5,5.3,pool));
 foam+=clamp(eddy+.8*(1.-smoothstep(1.8,3.1,pool)),0.,1.);
 if(trail_count>=2 && distance(p,crests[0].xy)<20.){
  vec3 best=vec3(6.,1.,0.);
  for(int i=1;i<trail_count;i++){
   best=nearest_edge(p,crests[i-1].xy,crests[i].xy,i,best);
   best=nearest_edge(p,crests[i-1].zw,crests[i].zw,i,best);
  }
  float age=best.y;
  float froth=fbm(p*vec2(5.3,4.)+vec2(t*.7,t*1.2));
  float dist=sqrt(best.x)+.41*(froth-.5)+.19*(rip-.5);
  float width=.17+.39*age;
  float rim=1.-smoothstep(.01,.113,abs(dist-width-.18));
  float wake=1.-smoothstep(width*.21,width+.12,dist);
  float power=(1.-smoothstep(.07,.96,age))*best.z;
  float crest=smoothstep(.42,.76,.6*froth+.4*rip+.22*wake-.096*age);
  vec3 bubbles=mix(vec3(.04,.54,.63),vec3(.95,1.,.99),crest);
  col=mix(col,bubbles,power*clamp(wake+.52*rim,0.,1.));
 }
 ALBEDO=mix(col,vec3(.74,.82,.72),min(foam,1.)*.61);
}