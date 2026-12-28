shader_type spatial;
render_mode cull_disabled;
uniform sampler2D mirror_tex : source_color, hint_default_black, filter_linear, repeat_disable;
uniform float mirror_amount=0.0;
uniform float rain_strength=1.0;
uniform float rain_clock=0.0;
uniform float clear_amount=0.0;
varying vec3 wp;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h2(vec2 p){return vec2(h(p+vec2(9.4,3.7)),h(p+vec2(31.2,8.6)));}
float n(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
 return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.)),f.x),f.y);
}
float fb(vec2 p){return .57*n(p)+.28*n(p*2.07+6.)+.15*n(p*4.17+13.2);}
float ring_drop(vec2 p,float t){
 float ripple=0.;
 for(int i=0;i<3;i++){
  float k=float(i);
  vec2 q=p*(1.5+.92*k)+vec2(7.3*k,13.2*k);
  vec2 id=floor(q);float seed=h(id+23.1*k);
  float age=fract(t*(.72+.66*seed)+seed*8.7);
  vec2 center=fract(q)-(.21+.58*h2(id+vec2(k,17.7)));
  float r=length(center);
  float ring=(1.-smoothstep(.008,.045,abs(r-age*.48)))*(1.-age)*(1.-age);
  ripple+=ring*step(.31,seed);
 }
 return ripple;
}
float paint(vec2 p){
 float front=step(3.55,p.y)*(1.-step(5.45,p.y));
 float xx=(p.x+4.6)/.52;
 float stripes=(1.-smoothstep(.245,.285,abs(fract(xx+.5)-.5)))*step(-4.76,p.x)*(1.-step(-1.85,p.x));
 float side=(1.-smoothstep(.055,.078,abs(p.x-4.35)))*(1.-smoothstep(.3,.43,abs(fract((p.y-2.6)/1.5+.5)-.5)*1.5))*step(-2.35,p.y)*(1.-step(3.05,p.y));
 return max(front*stripes,side)*mix(.73,1.,n(p*53.));
}
vec3 soft_source(vec3 eye,vec3 light,vec2 p,vec3 colour,float strength){
 vec3 v=vec3(light.x,-light.y,light.z);
 float a=clamp(eye.y/max(.01,eye.y-v.y),0.,1.);
 vec2 spot=mix(eye,v,a).xz;
 // Directional scatter along the actual camera-to-reflection locus.
 vec2 direction=normalize(eye.xz-spot+vec2(.0001));
 vec2 q=p-spot;
 vec2 side=vec2(-direction.y,direction.x);
 vec2 d=vec2(dot(q,side)/.63,dot(q,direction)/1.32);
 return colour*exp(-dot(d,d)*.94)*strength;
}
void vertex(){wp=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
 vec2 p=wp.xz;
 float coarse=fb(p*.79+4.0);
 float low=fb(p*.36+13.3);
 float field=smoothstep(.32,.65,coarse*.66+low*.34);
 float track=exp(-pow((p.y-3.39)/.53,2.))+exp(-pow((p.x-3.95)/.44,2.));
 float puddle=clamp(field*.80+track*.24,0.,1.);
 float grit=n(p*71.);
 float aggregate=n(p*18.7+9.);
 float rings=ring_drop(p,rain_clock)*rain_strength;
 float paintmask=paint(p);
 vec3 base=mix(vec3(.051,.045,.086),vec3(.030,.030,.061),puddle);
 base*=.78+.25*aggregate+.16*grit;
 base=mix(base,vec3(.31,.32,.37)*( .76+.24*grit),paintmask*.78);
 float rough=clamp(mix(.73,.30,puddle)+paintmask*.13,.26,.88);
 vec2 wav=vec2(n(p*3.1+vec2(rain_clock*.34,.7)),n(p*3.0+vec2(19.2,-rain_clock*.31)))-.5;
 float phase=.48+.52*rain_strength;
 vec2 m=vec2(1.-SCREEN_UV.x,SCREEN_UV.y)+wav*mix(.0095,.0039,puddle)*phase+vec2(.0011,.0034)*rings;
 vec2 point=clamp(m,vec2(.002),vec2(.998));
 vec2 texel=1./max(vec2(1.),vec2(textureSize(mirror_tex,0)));
 // Nine real viewport samples, lengthwise water-scatter not a flat
 // mirror or a painted sign decal. The deepest pockets stay sharper.
 float blur=max(texel.y*1.1,mix(.0168,.0052,puddle))*(.78+.22*rain_strength);
 // The real mirror's fine pixel lettering naturally scatters sideways
 // through the shallow rough water. Symmetric cross taps suppress pixel
 // comb patterns without sacrificing the existing long vertical colours.
 float cross_blur=max(texel.x*1.55,mix(.0058,.0029,puddle));
 vec4 refl=texture(mirror_tex,point)*.22;
 refl+=texture(mirror_tex,clamp(point+vec2(0.,blur),vec2(.001),vec2(.999)))*.155;
 refl+=texture(mirror_tex,clamp(point-vec2(0.,blur),vec2(.001),vec2(.999)))*.155;
 refl+=texture(mirror_tex,clamp(point+vec2(cross_blur*.64,blur*2.08),vec2(.001),vec2(.999)))*.085;
 refl+=texture(mirror_tex,clamp(point-vec2(cross_blur*.64,blur*2.08),vec2(.001),vec2(.999)))*.085;
 refl+=texture(mirror_tex,clamp(point+vec2(texel.x*.95,blur*3.05),vec2(.001),vec2(.999)))*.045;
 refl+=texture(mirror_tex,clamp(point-vec2(texel.x*.95,blur*3.05),vec2(.001),vec2(.999)))*.045;
 refl+=texture(mirror_tex,clamp(point+vec2(cross_blur,0.),vec2(.001),vec2(.999)))*.105;
 refl+=texture(mirror_tex,clamp(point-vec2(cross_blur,0.),vec2(.001),vec2(.999)))*.105;
 float edge=smoothstep(.001,.025,min(min(m.x,m.y),min(1.-m.x,1.-m.y)));
 vec3 eye=CAMERA_POSITION_WORLD;
 vec3 V=normalize(eye-wp);
 float fr=.37+.56*pow(1.-max(V.y,0.),2.1);
 vec3 reflected=refl.rgb;
 float high=max(reflected.r,max(reflected.g,reflected.b));
 reflected/=1.+high*.27;
 reflected=mix(vec3(dot(reflected,vec3(.29,.51,.20))),reflected,1.12);
 float wet=mix(.58,1.03,puddle)*(1.-paintmask*.35);
 float weight=mirror_amount*edge*fr*wet*refl.a;
 vec3 ghost=soft_source(eye,vec3(-1.2,4.33,.95),p,vec3(.80,.045,.34),.069)
 +soft_source(eye,vec3(2.54,3.9,.75),p,vec3(.030,.53,.76),.058)
 +soft_source(eye,vec3(-1.5,2.55,1.23),p,vec3(.89,.40,.11),.052)
 +soft_source(eye,vec3(1.25,2.64,2.15),p,vec3(.19,.52,.87),.059);
 ghost*=.58+.42*puddle;
 vec2 micro=vec2(dFdx(aggregate*.012+rings*.012),dFdy(aggregate*.012+rings*.012));
 NORMAL=normalize(NORMAL+vec3(micro.x,-micro.y,0.)*2.4);
 ALBEDO=base;
 METALLIC=.06;ROUGHNESS=rough;SPECULAR=.43;
 vec3 diffuse_wet=base*vec3(.19,.16,.28)*(.52+.48*puddle);
 EMISSION=reflected*weight*1.11+ghost*(.61+.39*(1.-mirror_amount))+diffuse_wet+rings*(reflected*weight*.38+vec3(.010,.018,.028));
}
