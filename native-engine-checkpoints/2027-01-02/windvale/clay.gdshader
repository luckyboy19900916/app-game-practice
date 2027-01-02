shader_type spatial;
render_mode cull_back;
uniform sampler2D grain : repeat_enable, filter_linear_mipmap;
uniform sampler2D root_cover : hint_default_black, repeat_disable, filter_linear_mipmap;
uniform vec2 ground_sun = vec2(-1.066,-.721);
uniform bool post_route = false;
varying vec3 world;
varying vec3 ground_n;

void vertex() {
 world=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
 ground_n=NORMAL;
}
vec4 field(vec2 p){return texture(grain,p/256.);}
float band(float a,float b,float x){return 1.-smoothstep(a,b,x);}

// The survey is in (lateral offset, station) metres. The long river split
// is present in both modes. Only the postal ride opens the ten short arcs.
// Group nearby turnouts so the overlapping tails match postal_survey.arm.
float turnout(float s,float center,float radius){
 return radius*band(0.,14.,abs(s-center));
}
float bays(vec2 survey){
 float s=survey.y;
 if(survey.x>0.){
  if(s<50.)return max(turnout(s,12.,3.4),turnout(s,35.5,4.4));
  if(s<90.)return turnout(s,75.,3.35);
  if(s<450.)return turnout(s,432.,4.);
  return turnout(s,642.,4.4);
 }
 if(s<122.)return max(turnout(s,86.,3.55),turnout(s,107.,4.25));
 if(s<172.)return turnout(s,157.,4.65);
 if(s<227.)return turnout(s,212.,3.65);
 return turnout(s,498.,3.7);
}

vec4 stratum(vec2 q,vec2 rate,vec2 warp,vec2 dx,vec2 dy){
 vec2 k=rate/256.;
 return textureGrad(grain,q*k+warp/256.,dx*k,dy*k);
}
void fragment(){
 vec2 p=world.xz+vec2(.21,.39)*world.y;
 float eye=length(CAMERA_POSITION_WORLD-world);
 float close=band(8.,23.,eye);
 // Rotate the finer layers away from the station grid. Long patches
 // follow the contours, but sand and small stones stay in world space.
 vec4 slope=field(p*.14);
 vec4 patchy=field(vec2(p.x*.92+p.y*.358,p.y*.92-p.x*.358)*.924);
 vec4 leaf=field(vec2(.844*p.x-.536*p.y,.536*p.x+.844*p.y)*5.72);
 vec2 earth=vec2(.724*p.x+.69*p.y,.724*p.y-.69*p.x);
 vec4 rough=field(earth*24.7+.312*leaf.rb);
 vec4 sand=field(p*98.+.49*rough.bg);
 float m=slope.r*.47+patchy.g*.32+leaf.r*.21;
 float noise=.43*leaf.g+.38*rough.r+.19*sand.g-.5;
 float shade=smoothstep(.24,.79,field(p*.082+vec2(.046*TIME,.003*TIME)).a);

 float split=15.8*smoothstep(253.,310.,UV.y)*(1.-smoothstep(344.,401.,UV.y));
 // Do not let the sign change at the central line draw a hairline of
 // road down the middle of the water. Both banks face their own track.
 float hand=UV.x<0.?-1.:1.;
 float axis=UV.x-hand*split;
 float side=abs(axis);
 float scale=1.;
 float overlap=1.;
 if(post_route && abs(UV.x)<8. && split==0.){
  float spur=hand*bays(UV);
  // Half-width of 1.575 m at the mean grass line vs 2.34 m on the main lane.
  float offset=UV.x-spur;
  float other=abs(offset)+.765;
  float seam=side-other;
  if(seam>0.){
   side=other;
   axis=offset;
   scale=1.39;
  }
  // A churned junction has no clean tire line across its turning point.
  overlap=mix(1.,smoothstep(.01,.46,abs(seam)),smoothstep(.75,1.53,abs(spur)));
 }
 float edge=side+(m-.5)*.86+(patchy.r-.5)*.20+noise*.41+.101*(leaf.g-.5);
 float turf=smoothstep(1.78,2.65,edge)*band(3.42,5.8,side);
 vec3 field_col=mix(vec3(.023,.092,.046),vec3(.151,.242,.053),smoothstep(.12,.93,m));
 field_col=mix(field_col,vec3(.367,.291,.088),smoothstep(.47,.84,slope.b*.61+patchy.a*.39)*.64);
 // A short, shaded collar under the grass. Reuse the same clump
 // placement function as the low herb layer in sunflower.gd.
 float lush=.46+.26*cos(UV.y*.94+UV.x*1.72)+.16*sin(UV.y*1.94-UV.x*1.2)+.12*sin(3.3*UV.y+.7*UV.x);
 vec3 roots=mix(vec3(.041,.081,.025),vec3(.137,.194,.041),smoothstep(.09,.87,m+.15*noise));
 field_col=mix(field_col,roots*(1.14-.38*lush),turf*.87);
 // Broken colour across the grassland. The summer-dry tips gather on
 // shoulders of hills while the lower, steeper folds hold cool moisture.
 float pasture=smoothstep(.28,.79,.54*slope.a+.31*patchy.r+.15*leaf.b);
 float trace=smoothstep(.43,.71,.53*patchy.w+.29*leaf.b+.18*rough.g);
 field_col*=mix(vec3(.74,.89,1.18),vec3(1.27,1.12,.83),pasture);
 field_col*=.89+.22*trace+.183*(leaf.a-.5);
 vec3 base=field_col;
 // Keep the exposed seams in the bluffs and washed shore. Their
 // mineral layers aren't sampled under the road or the flat meadow.
 float cliff=band(.54,.87,ground_n.y+noise*.24);
 vec2 strata=vec2(world.x*.57-world.z*.86,world.y+world.x*.33-world.z*.28);
 vec2 gx=dFdx(strata),gy=dFdy(strata);
 if(cliff>.0 || world.y<1.48){
  vec3 rock=mix(vec3(.082,.097,.113),vec3(.354,.321,.256),patchy.r*.58+leaf.b*.42);
  vec4 seams=stratum(strata,vec2(.61,.79),patchy.gb*.34,gx,gy);
  vec4 vein=stratum(strata,vec2(4.52,6.24),.84*seams.br,gx,gy);
  vec4 shale=stratum(strata,vec2(16.03,19.5),vec2(.0),gx,gy);
  // Erosion is broken into outcrops, not periodic elevation contours.
  vec4 joints=stratum(strata,vec2(.241,.378),slope.bg*1.17+seams.gr*.11,gx,gy);
  float rockface=.57*joints.b+.32*seams.y+.11*vein.r;
  float cracks=band(.0,.056,abs(rockface-.505)+.027*shale.r);
  rock*=.49+.38*seams.r+.336*vein.b+.215*shale.a-.23*cracks;
  rock*=mix(vec3(.64,.69,.79),vec3(1.18,1.09,.956),smoothstep(.116,.811,joints.a+.21*seams.b));
  float moss=ground_n.y+.72*(seams.g-.46)+.48*(vein.b-.5)+.19*(shale.g-.44)+.95*(joints.g-.41);
  rock=mix(rock,field_col*.77,smoothstep(.25,.76,moss));
  base=mix(field_col,rock,cliff);
  base=mix(rock*vec3(1.19,1.06,.87),base,smoothstep(.62,1.34,world.y+noise*.26));
 }
 float wet=band(.498,.825,world.y+.084*(rough.g-.5)+.16*(leaf.g-.5));
 if(world.y<1.22){
  float tideline=world.y+.1*(rough.g-.5)+.14*(leaf.g-.5)+.21*(patchy.g-.5);
  float shingle=band(.63,.984,tideline);
  vec3 beach=mix(vec3(.109,.082,.046),vec3(.485,.39,.247),rough.g*.51+leaf.r*.49);
  base=mix(base,beach,shingle*(.44+.34*patchy.g));
  base*=mix(vec3(1.),vec3(.456,.55,.65),wet);
 }
 vec2 grit=(sand.rg-.5)*.192+(rough.gb-.5)*.209;
 float polish=0.;
 vec2 lane=vec2(axis*scale,UV.y);
 vec2 footprint=fwidth(lane);
 vec2 dx=dFdx(lane),dy=dFdy(lane);
 // Broad wheel beds live in the survey frame, allowing the grain and
 // debris below them to retain their world orientation on tight corners.
 if(side<3.21){
  vec2 along=vec2(6.8,.66)/256.;
  vec2 across=vec2(51.6,3.53)/256.;
  vec4 brushed=textureGrad(grain,lane*along,dx*along,dy*along);
  vec4 scuff=textureGrad(grain,lane*across,dx*across,dy*across);
  float irregular=.056*sin(lane.y*.333)+.043*sin(lane.y*.68)+.039*(brushed.y-.5);
  float x=abs(lane.x+irregular);
  float rut=x-.887-.031*sin(lane.y*.59);
  float w=abs(rut);
  float pressure=smoothstep(.2,.76,brushed.a*.37+.47*patchy.b+.16*rough.r);
  float wear=(.44+.56*pressure)*overlap;
  wear*=.46+.64*smoothstep(.137,.67,slope.g*.39+.39*patchy.a+.22*brushed.b);
  float wheel=band(.089,.291,w+noise*.088)*overlap;
  float crown=band(.057,.647,x+noise*.234)*smoothstep(.34,.81,brushed.g*.21+patchy.a*.55+slope.g*.24);
  float striations=(scuff.x-.5)*wheel*(.49+.51*pressure);
  float lip=band(.009,.064,abs(w-.153)+noise*.043);
  float rim=band(.009,.056,abs(w-.207+noise*.059));
  float trench=band(.013,.046,abs(rut+.053)+.033*noise)*(.39+.61*smoothstep(.24,.58,brushed.b));
  // Split lug impressions. A dark heel and a light, rolled toe suggest
  // a few millimetres of displaced material rather than a painted stripe.
  float cycle=(lane.y+.063*sin(.43*lane.y)+.098*sign(lane.x))*8.13;
  float phase=fract(cycle+w*2.64+step(.0,rut)*.276+.12*(rough.x-.5)+.09*(scuff.z-.5))-.5;
  float width=footprint.y*8.13+footprint.x*2.64;
  float filter_lug=band(.30,.90,width)*close;
  float stamp=band(.106,.152,w+noise*.021)*smoothstep(.002,.017,w)*filter_lug*wear;
  float groove=band(.096,.207+.145*width,abs(phase)+noise*.117)*stamp;
  float crest=band(.024,.112+.12*width,abs(phase-.166))*stamp;
  vec3 dirt=mix(vec3(.128,.058,.031),vec3(.438,.274,.147),.514+.346*(patchy.b-.5)+noise*.48+.094*brushed.w);
  vec3 soil=dirt*(.693+.306*band(.67,2.21,side));
  float press=band(.079,.144,w+noise*.023)*wear;
  soil*=1.+.183*wheel-.493*wear*lip+.241*wear*rim-.223*wear*trench+.517*striations;
  soil*=1.-.084*press-.422*groove+.225*crest;
  // Dried clay packs around displaced earth, paving the smoother ruts
  // in short sandy sections that taper out beside tufts of grass.
  float firm=smoothstep(.28,.74,.38*patchy.g+.37*brushed.w+.25*leaf.b);
  vec3 ochre=mix(vec3(.709,.612,.54),vec3(1.099,1.16,1.29),firm);
  soil*=mix(ochre,vec3(1.12,1.16,1.22),.32*wheel);
  soil*=1.+(.209*rough.r+.23*leaf.r-.219)*(1.-wheel*.67);
  soil*=1.-.245*smoothstep(1.29,2.28,edge)*smoothstep(.21,.77,.42*leaf.r+.58*brushed.b);
  // Dry fines collect where the tire lugs release. Broken mineral
  // streaks stay legible after the cross-cuts fade below one pixel.
  float streak=band(.007,.027,abs(rut-.088+noise*.019))*wear;
  soil*=1.-.184*streak+.248*press*(brushed.x-.5);
  soil*=.941+.126*brushed.x+.31*(sand.y-.5)+.24*(rough.z-.52);
  soil=mix(soil,soil*vec3(.69,.87,.52),crown*.37);
  // Compacted, darker swales and islands of ochre crust in the shoulders.
  float damp=smoothstep(.56,.84,m+.11*scuff.g);
  float bank=smoothstep(1.12,2.35,edge);
  float bloom=smoothstep(.5,.86,leaf.a*.45+patchy.a*.36+rough.r*.19);
  soil*=mix(vec3(1.),vec3(.663,.618,.556),damp*(.59+.35*bank));
  soil*=1.+.151*bloom-.134*smoothstep(.57,.73,rough.r)*(.57+.49*(1.-wheel));
  float scour=smoothstep(.47,.769,patchy.a*.37+leaf.g*.32+rough.a*.184+brushed.b*.126);
  soil*=1.+(.225*scour-.197)*bank;
  float clod=smoothstep(.641,.855,leaf.b)*smoothstep(.32,.75,rough.b);
  soil=mix(soil,vec3(.066,.039,.023),clod*(.49+.29*bank));
  // Windrows of sand, chips and half-buried angular flakes. Jitter
  // and tilt each flake and put contact shading on the ground around it.
  if(close>0.){
   vec2 bed=earth*8.41+leaf.gb*.097;
   vec4 fleck=textureLod(grain,(floor(bed)+.5)/256.,0.);
   vec2 local=fract(bed)-.5-(fleck.xy-.5)*.428;
   vec2 stone=vec2(local.x+(.92*fleck.x-.46)*local.y,local.y*(.91+.59*fleck.z));
   float radius=.066+.172*fleck.b*fleck.b+.029*bank;
   float shape=max(length(stone)*.866,dot(abs(stone),vec2(.797,.709)));
   float density=close*(1.-.61*wheel)*smoothstep(.31,.879,fleck.a+.116*bank+.21*noise);
   float bit=band(.73*radius,1.128*radius,shape)*density;
   float contact=band(.57*radius,1.45*radius,length(stone-vec2(.046,.018)));
   soil*=1.-.64*contact*density;
   vec3 chips=mix(vec3(.082,.052,.039),vec3(.416,.308,.196),fleck.y);
   float bevel=clamp((stone.x*.442+stone.y*.157)/radius,-.31,.37);
   soil=mix(soil,chips*(1.-bevel),bit);
   float pebble=smoothstep(.737,.938,rough.w)*close;
   soil=mix(soil,mix(vec3(.072,.044,.031),vec3(.447,.351,.214),sand.r),pebble*.71);
   grit+=vec2(stone.x*.724-stone.y*.69,stone.y*.724+stone.x*.69)*bit*1.91;
  }
  float line=edge+.284*(rough.w-.5)+.288*(leaf.b-.5)+.23*(leaf.r-.5)+.26*(patchy.a-.5);
  float trail=band(1.869,2.55,line);
  float fray=smoothstep(1.61,2.31,line)*smoothstep(.24,.84,.53*leaf.r+.47*rough.r+.22*(lush-.5));
  float mud=band(2.46,2.92,edge)*smoothstep(1.7,2.34,edge);
  base=mix(base,soil*.56,mud*(.22+.47*patchy.b));
  vec3 grass_tips=field_col*vec3(.879,.902,.797)*(.61+.786*rough.r);
  base=mix(base,soil,trail*(1.-.71*fray));
  base=mix(base,grass_tips,fray*.54*band(2.35,2.94,edge));
  // The normal points toward the bottom of the compressed band.
  grit.x-=clamp(rut*7.,-.96,.96)*wheel*.168*trail*sign(lane.x);
  grit.y+=trail*.221*(groove*sign(phase)-.53*crest);
  polish=wheel*trail;
 }
 // Contact darkening and the short shadow under the leaf skirt share
 // the actual density atlas. Only sample inside its planted strip.
 if(abs(world.x)<47. && side>1.43 && world.y>.43){
  vec2 root_uv=(world.xz*vec2(4.,-4.)+vec2(192.,96.))/vec2(384.,2944.);
  vec2 light_uv=vec2(4.,-4.)*ground_sun/vec2(384.,2944.);
  float root=textureLod(root_cover,root_uv,0.).r;
  float canopy=textureLod(root_cover,root_uv+light_uv*(.23+.18*(leaf.g-.5)),.92).r;
  float shadow=smoothstep(1.43,2.02,side)*(.467*root+.57*canopy)*band(47.,88.,eye);
  base*=vec3(1.)-vec3(.77,.651,.492)*clamp(shadow,0.,.97);
 }
 NORMAL=normalize(mat3(VIEW_MATRIX)*(ground_n+vec3(grit.x,0.,grit.y)));
 ALBEDO=base*(.79+.22*shade+.776*noise);
 SPECULAR=.127+.19*wet;
 ROUGHNESS=.964-.138*polish-.48*wet;
}
