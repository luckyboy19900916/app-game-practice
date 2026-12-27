#version 300 es
precision highp float;
precision highp int;
uniform vec2 uResolution;
uniform float uTime;
uniform vec3 uLeaf;
uniform bool uPressure;
uniform float uImpactOffLane;
uniform sampler2D uDry;
uniform sampler2D uMask;
uniform sampler2D uEnv;
uniform highp sampler2D uHeight;
uniform vec4 uWaves[12];
uniform float uPhase[12];
out vec4 frag;
float sat(float x){return clamp(x,0.0,1.0);}
float ss(float a,float b,float x){float s=sat((x-a)/(b-a));return s*s*(3.0-2.0*s);}
vec3 windSurface(vec2 p){
 float x=p.x,z=p.y,t=uTime,u=x+.058*sin(5.0*z+2.0*x+t*.8),v=z+.047*sin(4.1*x-1.4*z+t*.6);
 float h=0.0,hu=0.0,hv=0.0;
 for(int i=0;i<12;i++){vec4 w=uWaves[i];float ph=w.x*u+w.y*v-w.z*t+uPhase[i],c=w.w*cos(ph);h+=w.w*sin(ph);hu+=w.x*c;hv+=w.y*c;}
 float g=.058*cos(5.0*z+2.0*x+t*.8),f=.047*cos(4.1*x-1.4*z+t*.6);
 return vec3(h,hu*(1.0+2.0*g)+hv*(4.1*f),hu*(5.0*g)+hv*(1.0-1.4*f));
}
float grid(vec2 q){
 if(q.x<0.0||q.y<0.0||q.x>231.0||q.y>191.0)return 0.0;
 ivec2 j=ivec2(min(floor(q),vec2(230,190)));vec2 a=q-vec2(j);
 float v00=texelFetch(uHeight,j,0).r,v10=texelFetch(uHeight,j+ivec2(1,0),0).r,v01=texelFetch(uHeight,j+ivec2(0,1),0).r,v11=texelFetch(uHeight,j+ivec2(1,1),0).r;
 return mix(mix(v00,v10,a.x),mix(v01,v11,a.x),a.y);
}
vec3 pressureSurface(vec2 p){
 if(!uPressure)return vec3(0.0);
 vec2 q=(p-vec2(-.64,.51))/.0075;
 return vec3(grid(q),(grid(q+vec2(.65,0))-grid(q-vec2(.65,0)))/(.00975),(grid(q+vec2(0,.65))-grid(q-vec2(0,.65)))/(.00975));
}
void main(){
 vec2 xy=vec2(gl_FragCoord.x,uResolution.y-gl_FragCoord.y)/uResolution*vec2(390,220);
 vec2 tex=xy/vec2(390,220);vec3 background=texture(uDry,tex).rgb;
 float m=texture(uMask,tex).r;float vign=clamp(1.0-.071*pow((xy.x-202.0)/216.0,2.0)-.040*pow((xy.y-116.0)/125.0,2.0),.82,1.0);
 if(m<.0001){frag=vec4(background*vign,1);return;}
 vec2 ray=vec2((xy.x-195.0)/325.0,-(xy.y-16.0)/325.0);vec3 rd=normalize(vec3(ray,1));float depth=-.573/ray.y;
 for(int k=0;k<2;k++){
  vec2 p=vec2(depth*ray.x,depth);vec3 h=windSurface(p)+pressureSurface(p);float den=ray.y-h.y*ray.x-h.z;
  den=abs(den)>.025?den:sign(den)*.025+.000001;depth-=clamp((.573+depth*ray.y-h.x)/den,-.075,.075);
 }
 vec2 p=vec2(depth*ray.x,depth);vec3 w=windSurface(p),pr=pressureSurface(p),g=w+pr;
 // The independently solved geometric pressure wave and anisotropic optical response
 // are separate. This is the frozen M3b color/roughness choice.
 float sx=.26*w.y+.48*pr.y,sz=.71*w.z+.92*pr.z;
 vec3 normal=normalize(vec3(-sx,1.0,-sz));float nd=dot(rd,normal);vec3 reflected=reflect(rd,normal);
 float fr=.02037+.97963*pow(1.0-clamp(-nd,0.0,1.0),5.0);
 vec3 unperturbedRay=reflect(rd,normalize(vec3(-.26*w.y,1.0,-.71*w.z)));
 float ambientAz=atan(rd.x,max(.03,rd.z));
 float az=atan(reflected.x,max(.03,reflected.z)),el=atan(reflected.y,length(reflected.xz));
 float ex=2010.0+1.90*(195.0+325.0*tan(clamp(az,-.56,.63))),ey=clamp(1004.0-390.0*el,575.0,1011.0);
 vec2 uv=(vec2(ex,ey)-vec2(1800,575)+.5)/vec2(920,437);
 vec3 env=texture(uEnv,uv).rgb*255.0;float blue=ss(.01,.38,el);
 vec3 surf=vec3(15,25,32)+env*vec3(.22,.25,.28)+vec3(46,58,71)*(.11+.082*blue)+fr*vec3(8,12,17);
 float facet=sat(.52+.56*g.z-.10*g.y);surf+=(facet-.48)*vec3(9,12,15);
 for(int i=0;i<2;i++){
  vec4 l=i==0?vec4(1.10,1.22,8.15,1.0):vec4(2.54,1.05,8.2,.58);
  vec3 L=vec3(l.x-p.x,l.y-g.x,l.z-p.y);float a=az-atan(L.x,max(.02,L.z)),b=el-atan(L.y,length(L.xz));
  float spec=exp(-.5*pow(a/.026,2.)-.5*pow(b/.33,2.)),broad=exp(-.5*pow(a/.053,2.)-.5*pow(b/.43,2.));
  // Physically motivated directional roughness support: an impact far from the actual
  // pre-existing lamp lanes may bend the reflected ray, but cannot saturate a complete
  // off-axis gold hoop. The lamp support is evaluated by the geometric flat azimuth
  // (the stable source column). Only the local pressure-slope region is affected. The approved
  // near-lane default contact obtains exactly zero extra attenuation.
  float localPressure=ss(.001,.023,length(pr.yz));
  float baseAngular=ambientAz-atan(L.x,max(.02,L.z));
  float baseSupport=exp(-.5*pow(baseAngular/.023,2.0));
  float off=uImpactOffLane*localPressure;
  spec*=mix(1.0,.025+.975*baseSupport,off);
  broad*=mix(1.0,.14+.86*baseSupport,off);
  float sharp=ss(-.062,.074,g.z-.08*g.y),dark=ss(-.12,-.012,g.z);
  surf+=l.w*spec*(.10+.76*sharp+.10*dark)*vec3(194,116,49)+l.w*broad*vec3(21,11,4);
 }
 if(uLeaf.x>-.1&&uLeaf.y<.115){float shade=1.0-.7*sat(uLeaf.y/.115);float s=exp(-.5*pow((p.x-uLeaf.x)/.062,2.)-.5*pow((p.y-uLeaf.z)/.055,2.));surf*=1.0-.31*shade*s;}
 float edge=99.0+.32*(xy.y-52.0);surf-=(12.0*exp(-pow((xy.x-edge)/24.0,2.0))+6.0*exp(-pow((389.0-xy.x)/45.0,2.0)))*vec3(.56,.62,.66);
 frag=vec4(clamp(mix(background,surf/255.0,m)*vign,0.,1.),1.);
}
