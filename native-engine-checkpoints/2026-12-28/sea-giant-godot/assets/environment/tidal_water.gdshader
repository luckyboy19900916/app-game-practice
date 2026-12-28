shader_type spatial;
render_mode unshaded,cull_disabled,fog_disabled;

uniform float clock=0.0;
uniform float storm_strength=1.0;
uniform float lightning=0.0;
uniform float heart_glow=.90;
uniform float guide_light=0.0;
uniform vec3 heart_position=vec3(0.,4.,-3.5);
uniform vec3 guide_position=vec3(-5.,.4,-9.);
uniform vec2 wake_heading=vec2(0.,1.);
uniform float wake_strength=0.;
uniform float moon_reveal=0.;
uniform vec3 moon_dir=vec3(-.30,.36,-.90);
uniform sampler2D planar_color : source_color,hint_default_black,filter_linear,repeat_disable;
uniform float planar_amount=0.;
varying vec3 wpos;
varying vec2 grad_large;
varying float elevation;

float h(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise2(vec2 p){
 vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.)),f.x),f.y);
}
void swell(vec2 p,vec2 dir,float k,float amp,float speed,float bend,inout float y,inout vec2 grad){
 vec2 d=normalize(dir),across=vec2(-d.y,d.x);
 float angle=dot(p,across)*k*.41+clock*.17;
 float s=dot(p,d)*k+clock*speed+bend*sin(angle);
 float c=cos(s),a=sin(s);
 // Sharpen windward peaks without symmetric velvet-shaped creases.
 y+=amp*(a+.21*(a*a-.5));
 grad+=amp*(1.+.42*a)*c*k*(d+across*bend*.41*cos(angle));
}
void vertex(){
 // Progressive grid: sub-decimetre centre detail, metre-scale far horizon cells.
 vec2 q=VERTEX.xz, a=abs(q);
 vec2 p=sign(q)*(a*13.+a*a*a*95.);
 VERTEX.xz=p;
 float s=mix(.30,1.,storm_strength), y=0.; vec2 grad=vec2(0.);
 // Several unequal wavelength families. The cross-sea power is deliberately
 // lower than primary swell; patches vary over several metres.
 float gust=noise2(p*vec2(.13,.14)-vec2(clock*.16,clock*.080));
 float spread=mix(1.,.64+.86*gust,storm_strength);
 swell(p,vec2(.91,.36),.78,.164*s*spread,1.35,.81,y,grad);
 swell(p,vec2(.49,.87),1.327,.096*s*mix(1.05,.76,spread-.5),1.80,.95,y,grad);
 swell(p,vec2(-.12,-.99),1.935,.055*s,2.18,1.33,y,grad);
 swell(p,vec2(.99,-.13),2.83,.034*s,2.63,.72,y,grad);
 swell(p,vec2(.73,.68),4.05,.021*s,3.14,.56,y,grad);
 swell(p,vec2(-.69,.72),5.31,.013*s,3.57,.69,y,grad);
 float amp=1.-smoothstep(39.,93.,length(p));
 VERTEX.y+=y*amp; grad_large=grad*amp; elevation=y*amp;
 wpos=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
}
float fleck_ring(vec2 p, vec2 center, float r, float grain){
 vec2 v=p-center; float ds=dot(v,v);
 if(ds>(r+.30)*(r+.30) || ds<(r-.23)*(r-.23)){return 0.;}
 float ang=atan(v.y,v.x);
 float edge=r+.049*sin(ang*5.+clock*1.4)+.027*sin(ang*9.-clock*.72);
 float width=abs(sqrt(ds)-edge);
 return (1.-smoothstep(.018,.125,width))*smoothstep(.29,.70,grain+.13*sin(ang*4.+clock));
}
void fragment(){
 vec2 p=wpos.xz; vec3 v=normalize(CAMERA_POSITION_WORLD-wpos);
 float range=distance(CAMERA_POSITION_WORLD,wpos),storm=storm_strength;
 float d=1.-smoothstep(27.,73.,range);
 // Wind-aligned short waves and capillaries fade analytically to avoid distant shimmer.
 vec2 wind=vec2(.926,.378), crosswind=vec2(-wind.y,wind.x);
 vec2 axes=vec2(dot(p,wind),dot(p,crosswind));
 float field=noise2(axes*vec2(.36,.49)+vec2(-clock*.12,clock*.05));
 vec2 detail=axes+vec2(.38*sin(axes.y*.83-clock*.18)+.48*field,.29*sin(axes.x*.61+clock*.24)-.49*field);
 float n1=noise2(detail*vec2(1.44,2.52)+vec2(-clock*.34,clock*.17));
 float n2=noise2(detail*vec2(4.1,7.2)+vec2(-clock*.60,-clock*.27));
 float speckles=noise2(detail*vec2(7.8,3.3)+vec2(-clock*.51,clock*.20));
 float wavelet=sin(detail.x*10.5+2.1*sin(axes.y*1.5-clock*.22)+clock*3.3+field*5.);
 vec2 flow=vec2(.78,-.63);
 float crosslet=cos(dot(detail,flow)*16.4+n1*5.+clock*3.8);
 // Screen derivatives attenuate subpixel capillaries rather than relying on
 // a global distance mask (which caused glassy cloth at grazing view).
 float footprint=max(length(dFdx(p)),length(dFdy(p)));
 float mid=1.-smoothstep(.14,.71,footprint);
 float fin=1.-smoothstep(.045,.27,footprint);
 vec2 small=wind*(wavelet*.105*mid+(n1-.50)*.18*mid)+flow*(crosslet*.095*fin+(n2-.50)*.19*fin);
 vec2 slope=grad_large+small*mix(.51,1.,storm)*(.65+.35*field);

 vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
 vec3 R=reflect(-v,N);
 float fres=pow(clamp(1.-dot(N,v),0.,1.),4.);
 float crest=smoothstep(-.28,.28,elevation);
 vec3 abyss=mix(vec3(.0030,.010,.015),vec3(.0017,.0060,.012),storm);
 float texture_patch=(.22+.78*mid)*(.53+.47*n1);
 vec3 water=abyss+vec3(.0066,.0185,.027)*(crest*.27+texture_patch*.40);
 // Rough patches catch storm's cold open-sky rim in many discrete facets.
 float skylobe=pow(max(dot(R,normalize(vec3(-.38,.52,-.76))),0.),9.);
 water+=vec3(.009,.021,.038)*skylobe*(.41+.59*n1);
 // Silver-blue sky in wave facets, in the same direction as the moon and cloudy rim.
 vec3 refl_sky=mix(vec3(.018,.033,.052),vec3(.0035,.009,.020),smoothstep(.01,.68,R.y));
 float moonhit=max(dot(R,normalize(moon_dir)),0.);
 refl_sky+=vec3(.021,.035,.053)*pow(moonhit,16.)*(.35+.65*field);
 water=mix(water,refl_sky,.23+.54*fres);
 // Genuine mirrored scene: independent low-res shared-world view, not a screen-space decal.
 // Reflection camera has inverted x to remain right-handed; only its colour is sampled.
 vec2 uv=vec2(1.-SCREEN_UV.x,SCREEN_UV.y);
 vec3 right=INV_VIEW_MATRIX[0].xyz, up=INV_VIEW_MATRIX[1].xyz;
 vec3 ripple=vec3(slope.x,0.,slope.y);
 vec2 offset=vec2(dot(ripple,right),dot(ripple,up))*(.061+clamp(abs(elevation)*.07,0.,.018));
 uv+=offset*d;
 float onframe=smoothstep(.002,.055,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
 vec3 scene=texture(planar_color,clamp(uv,vec2(.001),vec2(.999))).rgb;
 // The sea absorbs the reflected image; break up reflections rather than turning the bay into a mirror.
 vec3 soaked=min(scene,vec3(.60)) * vec3(.37,.46,.57);
 float is_bright=smoothstep(.045,.29,max(max(scene.r,scene.g),scene.b));
 float breakup=mix(.55,1.,smoothstep(.26,.74,.44*n1+.37*n2+.19*speckles));
 float reflweight=(.19+.45*fres)*(.50+.50*n1)*planar_amount*onframe*mix(1.,breakup,is_bright);
 water=mix(water,soaked+abyss*.42,reflweight);
 float lunar_breakup=smoothstep(.23,.81,.57*n2+.43*speckles);
 water+=vec3(.084,.151,.216)*(pow(moonhit,192.)*.80+pow(moonhit,61.)*.045)*(.01+.99*moon_reveal)*(.18+.82*lunar_breakup)*d;
 // A narrow anisotropic gold glint, physically bounded to the projected heart; no foreground wash.
 vec3 L=normalize(heart_position-wpos);
 float l=length(heart_position-wpos),spec=max(dot(reflect(-L,N),v),0.);
 float glint=pow(spec,108.)*.22+pow(spec,32.)*.011;
 float nearness=1./(1.+.12*l*l);
 float gold=heart_glow*(glint*(.20+.80*smoothstep(.19,.80,n2*.55+speckles*.45))*(.30+2.4*nearness)+.011*nearness);
 water+=vec3(.92,.39,.073)*gold;
 // Broken lantern path follows the moving boat itself.
 vec2 route=guide_position.xz-heart_position.xz;
 float along=clamp(dot(p-heart_position.xz,route)/max(dot(route,route),.001),0.,1.);
 float span=length(p-heart_position.xz-along*route);
 float lane=exp(-pow(span/(.23+.42*along),2.))*smoothstep(.015,.16,along)*(1.-smoothstep(.96,1.,along));
 water+=vec3(.75,.31,.055)*guide_light*lane*(.032+.17*smoothstep(.48,.76,.62*n1+.38*n2))*(.63+.37*crest);
 // Discontinuous lacing on windward crests, plus a few true contact rings.
 // Sparse irregular whitecaps, driven by actual swell steepness rather
 // than a repeating white band. At distance retain broader patches only.
 float windward=smoothstep(.065,.22,dot(grad_large,wind)+.035*wavelet*mid);
 float lace=smoothstep(.36,.68,n1*.54+n2*.46);
 float breaker=smoothstep(.10,.27,elevation+.045*n1)*windward*lace;
 float hair=1.-smoothstep(.10,.44,abs(wavelet+.22*n2));
 float lace_rim=smoothstep(.36,.68,field)*smoothstep(.20,.66,n1);
 float gust_zone=smoothstep(.33,.76,field);
 float surf_edge=smoothstep(.16,.29,elevation+(.11*field-.06))*(.31+.69*lace);
 breaker=(breaker*(.65+.35*hair*mid)+.29*lace_rim*windward*hair*mid*smoothstep(.067,.20,elevation)+.38*gust_zone*surf_edge)*d*storm;
 water=mix(water,vec3(.087,.151,.176),clamp(breaker*.86,0.,.66));
 float foam=0.;
 if(abs(p.x)<4. && p.y>-8. && p.y<6.){
  foam=fleck_ring(p,vec2(2.,5.),.48,n2);
  foam=max(foam,fleck_ring(p,vec2(2.2,3.35),.48,n2));
  foam=max(foam,fleck_ring(p,vec2(1.65,1.65),.48,n2));
  foam=max(foam,fleck_ring(p,vec2(1.,0.),.48,n2));
  foam=max(foam,fleck_ring(p,vec2(.8,-1.6),.48,n2));
  foam=max(foam,fleck_ring(p,vec2(-.82,-5.),1.02,n2));
  foam=max(foam,fleck_ring(p,vec2(.82,-5.),1.04,n2));
 }
 // Local wake grows only while the target hull is moving.
 vec2 fromboat=p-guide_position.xz, sidev=vec2(-wake_heading.y,wake_heading.x);
 float behind=-dot(fromboat,wake_heading),side=abs(dot(fromboat,sidev));
 float wake=exp(-pow((side-(.32+.25*max(behind,0.)))/(.09+.065*max(behind,0.)),2.));
 wake*=smoothstep(-.05,.20,behind)*(1.-smoothstep(.35,2.65,behind))*wake_strength*(.2+.8*lace);
 foam=max(foam,wake);
 water=mix(water,vec3(.10,.167,.174),foam*(.33+.38*storm));
 water+=vec3(.040,.070,.13)*lightning*(.045+.15*fres+.25*breaker);
 vec3 horizon=mix(vec3(.009,.018,.029),vec3(.005,.013,.024),storm);
 water=mix(water,horizon,smoothstep(35.,122.,range)*.91);
 ALBEDO=water;
}