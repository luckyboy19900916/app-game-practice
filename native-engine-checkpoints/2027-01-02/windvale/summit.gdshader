shader_type spatial;
uniform float evening=0.;
render_mode unshaded, fog_disabled, cull_disabled;
uniform float clock;
varying vec3 world;
varying vec3 dir;
varying vec3 pigment;
float hash(vec2 p){
 vec3 h=fract(p.xyx*vec3(.151,.193,.137));
 h+=dot(h,h.zyx+23.23);
 return fract((h.x+h.z)*h.y);
}
float grain(vec2 p){
 vec2 k=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(k),hash(k+vec2(1,0)),f.x),mix(hash(k+vec2(0,1)),hash(k+1.),f.x),f.y);
}
void vertex(){
 if(UV.x>3.5 && UV.x<4.5){
   float l=max(0.,VERTEX.x-UV.y);
   VERTEX.z+=l*.15*sin(l*1.45-clock*4.+UV.y*.37);
   VERTEX.y+=l*(.064*cos(l*1.37-clock*3.07)-.035);
 }
 if(UV.x>4.5 && UV.x<5.5){
   float drift=sin(VERTEX.x*1.8+VERTEX.y*.24+clock*2.);
   VERTEX.x+=UV.y*drift*.38;VERTEX.z+=UV.y*cos(clock*1.7+VERTEX.y*.38)*.21;
 }
 if(UV.x>6.5 && UV.x<7.5){
   VERTEX.y+=max(0.,VERTEX.y-7.18)*.32*sin(clock*4.31+UV.y*5.);
   VERTEX.x+=.31*sin(clock*2.9+UV.y*16.);
 }
 world=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
 dir=MODEL_NORMAL_MATRIX*NORMAL;
 pigment=pow(COLOR.rgb,vec3(2.12));
}
void fragment(){
 float mode=UV.x;
 float d=distance(CAMERA_POSITION_WORLD,world);
 vec3 n=normalize(dir),L=normalize(vec3(-65.,61.,-44.));
 vec3 paint=pigment;
 float haze=1.-exp(-max(0.,d-26.)*.00184);
 float lambert=dot(n,L);
 vec3 lit=vec3(.48,.56,.73)+max(lambert,0.)*vec3(1.17,.97,.78);
 vec3 c=lit*paint;
 if(mode<.5){
    vec3 crag=normalize(cross(dFdx(world),dFdy(world)));
    if(crag.y<0.)crag=-crag;
    n=normalize(mix(n,crag,.46));
    float e=world.y;
    vec2 base=world.xz+vec2(.27,.084)*e;
    float fold=grain(base*.049);
    float gouge=grain(base*.162+vec2(fold,0.));
    float stain=grain(base*.57);
    float gully=grain((base+gouge)*vec2(.185,.242)+vec2(-.21,.14)*e);
    float patch=.37*fold+.26*gouge+.17*stain+.2*gully;
    float up=n.y+.38*(patch-.5);
    float calc=dot(n,L)+.45*(patch-.5);
    float snowline=96.+17.*cos(world.x*.024+world.z*.018)+23.*(1.-n.y)+102.*(.5-patch);
    float stone=smoothstep(.25,.57,1.-up+.36*smoothstep(40.,93.,e));
    vec3 meadow=mix(vec3(.075,.164,.083),vec3(.36,.445,.131),smoothstep(.25,.71,patch));
    float bed=sin(dot(world,vec3(.085,.74,.071))+3.*fold+gouge);
    float rib=grain((world.xz+e*vec2(.13,-.049))*vec2(.36,.28)+.68*fold);
    float fracture=smoothstep(.069,.219,abs(rib-.443+.094*bed));
    vec3 flint=mix(vec3(.056,.078,.128),vec3(.382,.336,.271),patch+.111*bed+.31*(rib-.5));
    flint*=.683+.378*fracture;
    flint*=.842+.182*patch+.14*smoothstep(-.13,.22,bed);
    vec3 cliff=mix(meadow,flint,stone);
    float ice=smoothstep(-4.,4.,e-snowline)*smoothstep(.365,.62,up+.166*smoothstep(107.,217.,e)+.344*(gully-.5)+.139*(rib-.5));
    vec3 dry=cliff*(vec3(.365,.415,.53)+max(calc+.04,0.)*vec3(1.19,1.,.72));
    vec3 snow=mix(vec3(.242,.395,.593),vec3(1.69,1.53,1.374),smoothstep(-.18,.62,calc));
    c=mix(dry,snow,ice);
    float cuts=grain(base*vec2(.76,.53)+vec2(-.28,.63)*e+gully*.47);
    c*=(.724+.28*patch+.243*cuts)*(1.-.55*UV.y*UV.y);
    c*=.904+.12*smoothstep(.36,.57,gouge);
    // Sunlit ridges stand above the belt of suspended moisture.
    float light_band=smoothstep(.19,.61,fold+.13*gouge);
    c*=mix(.76,1.13,light_band);
    haze*=1.-.57*smoothstep(28.,162.,e);
    haze+=.078*(1.-smoothstep(15.,94.,e));
 }else if(mode>1.5 && mode<2.5){
    c*=.69+.39*grain(world.xz*.66+world.y*.9);
 }else if(mode>7.5){
    vec2 ledge=world.xz+world.y*vec2(.095,-.077);
    float vein=grain(ledge*.918);
    float pore=grain(ledge*2.41+vec2(.016,.29)*world.y);
    float drift=grain(ledge*.43+vec2(.037,-.04)*world.y);
    float bedding=fract(dot(world,vec3(.105,.516,.123))+.252*vein);
    float seam=smoothstep(.84,.969,bedding);
    float diffuse=max(dot(n,L),0.);
    float sky=.5+.5*n.y;
    c=paint*(vec3(.153,.186,.262)+vec3(.36,.336,.366)*sky+diffuse*vec3(1.17,.966,.75));
    c*=.40+.354*vein+.31*pore+.348*drift-.21*seam;
    vec3 moss=mix(vec3(.041,.106,.056),vec3(.37,.491,.071),vein);
    c=mix(c,moss*(.41+.35*sky+.49*diffuse),smoothstep(.46,.84,UV.y+.79*(drift-.5)+.27*(pore-.5)));
    haze*=.253;
 }else if(mode>6.5){
    c=vec3(.93,1.26,1.48);
    haze*=.49;
 }else if(mode>5.5){
    float sunrush=grain(world.xz*vec2(.249,.955)+clock*.64);
    float stream=grain(world.xz*vec2(.7,2.46)-clock*.832);
    c=mix(vec3(.06,.34,.371),vec3(.42,.79,.74),sunrush)+smoothstep(.68,.73,stream)*vec3(.86,.98,.95);
    haze*=.67;
 }else if(mode>4.5 && mode<5.5){
    float flow=grain(vec2(world.x*3.6,world.y*.38+clock*4.93));
    float foam=grain(vec2(world.x*1.4,world.y*.157+clock*1.94));
    float shimmer=.52*flow+.48*foam;
    float streak=grain(vec2(world.x*1.57,world.y*.047+clock*.41));
    if(UV.y>.373+shimmer*.72+streak*.219)discard;
    c=mix(vec3(.052,.307,.469),vec3(1.17,1.52,1.66),smoothstep(.286,.802,.47*shimmer+.53*streak+.068*UV.y));
    haze*=.45;
 }else{
    float field=grain(world.xz*.53+world.y*.42);
    vec3 eye=normalize(CAMERA_POSITION_WORLD-world);
    float gold=step(.5,paint.r)*step(.29,paint.g)*(1.-step(.49,paint.b));
    float glaze=step(paint.r,.053)*step(.085,paint.g);
    float bright=max(.0,lambert);
    float sun_edge=exp(-17.*abs(lambert-.07));
    float glint=pow(max(0.,dot(n,normalize(L+eye))),18.);
    float side=.5+.5*dot(n,normalize(vec3(-.75,.53,.65)));
    c=paint*(.89+.19*field)*(vec3(.195,.247,.32)+vec3(.64,.545,.42)*side+vec3(1.33,1.,.76)*bright);
    c*=.67+.33*smoothstep(-.81,.24,n.y);
    c+=paint*(.74*glint+.31*bright+sun_edge*.184)*(gold+.55*glaze);
    c+=vec3(1.,.73,.35)*(.035+1.15*glint)*gold;
    if(world.z> -361.&&mode<1.5){
       float band=cos(world.y*6.4+field*.16);
       float shade=.659+field*.34+.117*smoothstep(.72,.91,band);
       float glimmer=pow(max(0.,dot(n,normalize(eye+vec3(-.65,.5,.41)))),19.);
       c+=gold*(vec3(.067,.031,.014)+glimmer*vec3(.67,.45,.212));
       c*=shade;
       c+=vec3(.051,.027,.011)*gold*field;
    }
    if(mode>2.5&&mode<3.5){
       c+=paint*mix(.215,1.255,step(.32,paint.r));
       c+=glaze*vec3(.037,.127,.251)*smoothstep(.33,.92,side);
    }
    if(mode>3.5)c=paint*1.17;
    if(world.z< -671.&&mode<1.5){
       vec2 face=vec2(mix(world.x,world.z,abs(n.x)),world.y);
       face*=vec2(.37,.778);
       face.x+=.54*mod(floor(face.y),2.);
       vec2 m=abs(fract(face)-.5);
       float joint=max(m.x,m.y);
       float block=hash(floor(face));
       float grit=grain(world.xz*.63+world.y*.84);
       c*=.812+.161*block+.158*grit-.294*smoothstep(.414,.487,joint);
       float moss=grain(vec2(world.x*.45,world.y*.133))*.59+.41*grit;
       c=mix(c,vec3(.094,.206,.103),(.67-.53*smoothstep(10.,38.,world.y))*smoothstep(.49,.68,moss));
    }
    haze*=.213+.719*smoothstep(313.,661.,d);
 }
 vec3 mist=mix(vec3(.207,.35,.507),vec3(.496,.674,.818),smoothstep(305.,966.,d));
 c=mix(c,mist,clamp(haze,0.,.95));
 vec3 dusk=c*vec3(.831,.449,.388)+vec3(.012,.006,.032);
 dusk=mix(dusk,vec3(.535,.21,.134),clamp(haze*.49,0.,.77));
 if(mode<.5){
    float backlight=max(0.,dot(n,normalize(vec3(.25,.2,-.9))));
    dusk+=vec3(.336,.134,.027)*backlight*smoothstep(65.,169.,world.y);
 }
 if(mode>2.5&&mode<3.5)dusk+=vec3(.86,.328,.059)*step(.32,paint.r);
 ALBEDO=mix(c,dusk,evening);
}
