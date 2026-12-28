shader_type spatial;
render_mode cull_disabled,fog_disabled,ambient_light_disabled;
uniform float clock=0.;
uniform float dusk=0.;
uniform float aurora=0.;
uniform float heart_strength=0.;
uniform vec3 lamp_position=vec3(0.,.7,1.);
uniform vec3 skater_position=vec3(0.,0.,1.);
uniform sampler2D mirror_tex : source_color, hint_default_black, filter_linear, repeat_disable;
uniform float mirror_amount=0.;
uniform sampler2D fracture_map : hint_default_black,filter_linear_mipmap,repeat_enable;
varying vec3 wp;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 hash2(vec2 p){return vec2(hash(p),hash(p+vec2(29.5,7.3)));}
float n(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}
float fb(vec2 p){return .55*n(p)+.29*n(p*2.1+13.)+.16*n(p*4.3-7.1);}
vec2 fracture(vec2 p){
 vec2 i=floor(p), f=fract(p);float a=100.,b=100.;
 for(int j=-1;j<=1;j++){for(int k=-1;k<=1;k++){
   vec2 q=vec2(float(k),float(j));
   vec2 r=q+.12+.76*hash2(i+q)-f;
   float d=dot(r,r);
   if(d<a){b=a;a=d;}else if(d<b){b=d;}
 }}
 return vec2(sqrt(a),max(0.,sqrt(b)-sqrt(a)));
}
float line(float dist,float thick,float pix){return 1.-smoothstep(thick*.48,thick+pix,dist);}
float shimmer(vec2 p,float t){
 float x=p.x*.27+p.y*.096;
 float wiggle=p.y*.15+1.75*n(vec2(x*.78,t*.025))+t*.019;
 float fold=abs(sin(x*1.71+.90*sin(wiggle)+.49*sin(x*.93+wiggle*.86)));
 float ray=n(vec2(x*19.1+wiggle*4.81,3.6));
 return (pow(max(0.,1.-fold),3.)*.53+pow(max(0.,1.-fold),9.)*.47)*(.38+.62*ray);
}
void vertex(){wp=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
 vec2 p=wp.xz;
 vec3 view=normalize(CAMERA_POSITION_WORLD-wp);
 float pix=max(length(dFdx(p)),length(dFdy(p)));
 float close=1.-smoothstep(.011,.13,pix);
 vec2 wind=vec2(.91,.413),across=vec2(-wind.y,wind.x);
 vec2 uvw=vec2(dot(p,wind),dot(p,across));
 float broad=fb(uvw*.37+4.9);
 float frost=fb(uvw*vec2(1.14,1.78)+vec2(3.,31.));
 float pin=n(uvw*vec2(28.,17.));
 float brine=n(p*3.1+6.4);
 float haze=smoothstep(.59,.86,frost+.22*(broad-.48));
 float v1=n(uvw*vec2(1.4,13.5)+7.8);
 float v2=n(uvw*vec2(2.,38.)+33.);
 // Solid blue ice with frozen layers and matte frost; nothing continuously waves.
 float sunset=1.-smoothstep(.025,.52,dusk);
 // Ambient blue lake at dusk. Warmth comes only from a left-hand sunset
 // reflection lobe and physical shadow-casting key, rather than purple tint.
 vec3 base=mix(vec3(.010,.026,.063),vec3(.0055,.017,.052),dusk);
 vec3 r=reflect(-view,vec3(0.,1.,0.));
 vec2 sky_at=p+r.xz/max(.18,r.y)*5.9;
 float cloud=fb(sky_at*.19+2.1);
 float brush=n(uvw*vec2(.47,7.9)+13.);
 vec3 c=base*(.54+.56*broad+.12*v1+.21*brush);
 vec3 veil=mix(vec3(.011,.020,.043),vec3(.004,.020,.052),dusk);
 c+=veil*smoothstep(.28,.76,cloud)*(.63+.24*(1.-dusk));
 float west=exp(-pow(dot(p-vec2(-2.9,-1.5),normalize(vec2(.92,-.38)))/2.1,2.));
 float north=1.-smoothstep(-3.5,2.6,p.y+.28*p.x);
 float glancing=pow(max(dot(r,normalize(vec3(-.71,.43,-.49))),0.),5.);
 c+=sunset*vec3(.032,.009,.012)*(west*north*.55+glancing*.47)*(.5+.5*cloud);
 // Subsurface crystal swirls: broad, colored opacity changes, not surface waves.
 c*=.90+.17*fb(uvw*vec2(.82,1.7)+19.);
 // Aurora is a soft refracted reflected curtain under the immutable ice. The
 // stage control drives it; texture itself stays fixed in world space.
 float curtain=shimmer(sky_at,clock);
 float curtain2=shimmer(vec2(-sky_at.x*.64,sky_at.y*.92)+7.6,clock*.71);
 vec3 spectral=vec3(.008,.133,.100)*curtain+vec3(.055,.014,.096)*curtain2;
 c+=aurora*(spectral+vec3(.003,.036,.033))*(.44+.56*broad);
 // Original hand-authored procedural fracture paths, bent and bifurcated.
 // Two independently oriented world-locked scales break repeat periodicity.
 float main_fr=texture(fracture_map,p*.100+vec2(.29,.41)).r*(.48+.52*brine);
 float branch=texture(fracture_map,vec2(uvw.y,-uvw.x)*.067+vec2(.77,.17)).r*.34;
 float scar=max(main_fr,branch);
 // Ice microbubbles and frozen surface scratches do not animate.
 float scratches=(1.-smoothstep(.011,.057,abs(v2-.5)))*smoothstep(.67,.86,v1)*(.20+.80*close);
 vec2 cells=floor(p*7.2);
 float seed=hash(cells);
 vec2 bubble=fract(p*7.2)-(.25+.5*hash2(cells));
 float tiny=length(bubble)-(.022+.043*seed);
 float trapped=(1.-smoothstep(.005,.009+pix*7.2,abs(tiny)))*step(.945,seed)*close;
 float edge_grain=scar*.8+scratches*.08;
 // Reflect actual objects from the mirrored camera and preserve crisp
 // lantern/girl silhouettes. Fine frozen distortion is static, not water.
 vec2 m=vec2(1.-SCREEN_UV.x,SCREEN_UV.y);
 m+=(vec2(v1-.5,v2-.5)*.0012+vec2(frost-.5,broad-.5)*.0038)*(.25+.75*haze);
 float in_frame=smoothstep(.001,.035,min(min(m.x,m.y),min(1.-m.x,1.-m.y)));
 vec2 texel=1./max(vec2(1.),vec2(textureSize(mirror_tex,0)));
 vec2 point=clamp(m,vec2(.002),vec2(.998));
 // Actual multisampled reflection; a five-tap frozen translucent layer removes
 // abrupt pixel blocks and preserves genuine branches and character silhouette.
 vec4 reflection=texture(mirror_tex,point)*.48;
 reflection+=texture(mirror_tex,clamp(point+vec2(texel.x,0.)*.84,vec2(.001),vec2(.999)))*.13;
 reflection+=texture(mirror_tex,clamp(point-vec2(texel.x,0.)*.84,vec2(.001),vec2(.999)))*.13;
 reflection+=texture(mirror_tex,clamp(point+vec2(0.,texel.y)*.84,vec2(.001),vec2(.999)))*.13;
 reflection+=texture(mirror_tex,clamp(point-vec2(0.,texel.y)*.84,vec2(.001),vec2(.999)))*.13;
 vec3 reflected=reflection.rgb/max(.74,.78+.22*reflection.a);
 reflected*=mix(mix(vec3(.51,.62,.84),vec3(.42,.64,.90),dusk),vec3(.42,.70,.75),aurora*.7);
 float highlight=max(reflected.r,max(reflected.g,reflected.b));
 reflected/=1.+.43*highlight;
 float fresnel=.40+.42*pow(1.-max(dot(view,vec3(0.,1.,0.)),0.),2.3);
 float clear_ice=1.-haze*.60-edge_grain*.16;
 float weight=mirror_amount*reflection.a*in_frame*clear_ice*(fresnel+.17);
 c=mix(c,reflected,clamp(weight,0.,.88));
 c+=vec3(.032,.065,.118)*main_fr*.71+vec3(.018,.045,.083)*branch;
 c+=vec3(.020,.041,.073)*scratches*.27+vec3(.085,.13,.18)*trapped*.26;
 vec3 frost_c=mix(vec3(.031,.062,.103),vec3(.018,.057,.103),dusk);
 c=mix(c,c*.81+frost_c*.50,haze*.46);
 // Warm physically localized reflection under the lantern, softened by the ice.
 vec3 L=lamp_position-wp;float y=max(.13,L.y);
 vec3 eye=CAMERA_POSITION_WORLD;
 vec3 mirror_lamp=vec3(lamp_position.x,-max(.13,lamp_position.y),lamp_position.z);
 float intersection=clamp(eye.y/max(.15,eye.y-mirror_lamp.y),0.,1.);
 vec2 spot=mix(eye,mirror_lamp,intersection).xz;
 float radial=length(p-spot);
 float diffuse=exp(-radial*radial/.95);
 float close_glow=exp(-radial*radial/.105);
 vec3 launch=vec3(1.,.16,.035)*(.115*diffuse+.214*close_glow);
 vec3 h=normalize(normalize(L)+view);
 float spec=pow(max(h.y,0.),68.)*exp(-radial*radial/4.0);
 launch+=vec3(.70,.29,.070)*spec*.085;
 c+=launch*(.62+.38*broad)*mix(1.,.78,heart_strength);
 c+=vec3(.95,.37,.09)*scar*.035*diffuse;
 float heart_spread=exp(-dot(p-vec2(0.,-.6),p-vec2(0.,-.6))*.35);
 c+=heart_strength*heart_spread*vec3(.032,.009,.004);
 float range=length(p-skater_position.xz);
 c=mix(c,vec3(.015,.031,.054),smoothstep(17.,32.,range)*.70);
 // Real long tree shadows at sunset are visible in the diffuse near-surface
 // lobe, while object reflections remain independently accounted for above.
 ALBEDO=c*mix(.51,.94,sunset)+sunset*vec3(.012,.019,.030)*(.64+.36*brush);
 EMISSION=c*mix(.85,.63,sunset);
 ROUGHNESS=1.;
 SPECULAR=.0;
}