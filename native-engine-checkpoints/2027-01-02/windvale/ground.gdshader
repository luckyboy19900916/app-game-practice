shader_type spatial;
varying vec3 w;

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

uniform vec4 field;
float flow(vec2 p){
 float t=clamp((6.-p.y)/12.,0.,1.);
 float c=p.y>6.?sin(3.14159*(p.y-6.)/14.)*(1.13+.44*sin(field.z*2.1)):-2.2*t-sin(t*3.14159)*(.94+.55*sin(field.z*2.1));
 float v=1.-smoothstep(.65,2.04,abs(p.x-c));
 return field.w*v*smoothstep(-9.,-5.,p.y)*(1.-smoothstep(18.,20.,p.y));
}
float bow(vec2 p){
 float d=p.y-field.y;
 return field.w*(1.-smoothstep(.48,2.61,abs(p.x-field.x)))*smoothstep(-1.8,0.,d)*(1.-smoothstep(.18,6.,d));
}

void vertex(){w=VERTEX;}
void fragment(){
 vec2 uv=w.xz;
 float grit=fbm(uv*3.);
 float tint=fbm(uv*.24+vec2(.2*TIME,0.));
 float shadow=smoothstep(.35,.61,fbm(uv*.047+vec2(.056*TIME,2.1)));
 vec3 base=pow(COLOR.rgb,vec3(2.24));
 ALBEDO=base*(.92+.37*(grit-.5)+.25*(tint-.5))*(.82+.24*shadow);
 float stone=smoothstep(12.,19.,w.y)*smoothstep(70.,85.,-w.z);
 vec2 ledge=vec2(w.x+w.y*.17+w.z*.24,w.z*.95+w.y*.46);
 float grain=fbm(ledge*1.1);
 float fault=fbm(ledge*.42+vec2(grain,grain*.53));
 float rock=fbm(w.xy*vec2(1.17,.62)+vec2(w.z*.22,w.z*.36)+fault*2.);
 grain=grain*.32+rock*.68;
 float snow=smoothstep(27.,29.,w.y+12.*(grain-.5)+5.*(fault-.5)+2.*sin(w.x));
 vec3 cliff=mix(vec3(.051,.08,.145),vec3(.28,.32,.385),grain);
 cliff*=.57+.57*smoothstep(.33,.72,fbm(ledge*.44));
 vec3 peak=mix(cliff,vec3(.93,.81,.7)*(.88+grain*.18),snow);
 ALBEDO=mix(ALBEDO,peak*(.46+.78*rock),stone);
 float dirt=smoothstep(1.14,1.45,base.r/max(.035,base.g));
 ALBEDO*=1.+dirt*(.29*noise(uv*13.)-.22*fbm(uv*5.))*smoothstep(4.,9.,w.y);
 float f=flow(uv);
 ALBEDO=mix(ALBEDO,vec3(.66,.38,.039),f*.61)*(1.-.38*bow(uv));
 float fog=1.-exp(-.01*max(0.,-w.z-42.));
 vec3 haze=mix(vec3(.092,.14,.245),vec3(.67,.249,.121),exp(-abs(w.x+7.)*.05));
 EMISSION=haze*fog*.43;
 ROUGHNESS=.99;
}

