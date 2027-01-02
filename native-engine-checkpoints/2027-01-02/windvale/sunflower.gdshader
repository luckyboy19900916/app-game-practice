shader_type spatial;
render_mode cull_disabled, world_vertex_coords, diffuse_lambert, specular_schlick_ggx;
uniform vec3 bike;
uniform float elapsed;
uniform float station;
varying vec3 tint;
varying vec3 n_world;
varying flat float tag;
varying float shade;
varying float warm;
varying float sunlit;
varying vec3 fibre;
varying float scatter;

void vertex(){
 vec3 origin=MODEL_MATRIX[3].xyz;
 vec3 q=VERTEX;
 float h=max(0.,q.y-origin.y);
 vec4 random=INSTANCE_CUSTOM;
 tag=UV2.x;
 // Long travelling gusts pass through the rows. Individual stalks lag a
 // little behind; motion is evaluated from each root across all LODs.
 float pulse=sin(origin.x*.66+origin.z*.51-2.14*elapsed)+.37*sin(.52*origin.z-.89*origin.x-3.36*elapsed);
 float breeze=sin(.274*origin.x-.33*origin.z-1.68*elapsed)+.31*sin(random.y*6.283+elapsed*2.11);
 float sway=.58*breeze+.4*pulse;
 float head=step(1.5,UV2.y);
 float leaf=UV2.y-2.*head;
 vec3 n=NORMAL;
 if(head>.5){
  vec3 center=(MODEL_MATRIX*vec4(0.,1.5643,.05184,1.)).xyz;
  vec3 axis=normalize(MODEL_MATRIX[0].xyz);
  float angle=1.31*(random.w-.4)+.115*sway+.046*sin(elapsed*2.65+random.z*6.28);
  float sn=sin(angle),cs=cos(angle);
  float width=length(MODEL_MATRIX[0].xyz);
  float height=length(MODEL_MATRIX[1].xyz);
  vec3 d=(q-center)*(.72+.34*random.x);
  // A long stem need not mean that the disk itself is long and narrow.
  d.y*=mix(1.,width/max(height,.04),.69);
  // Heads roll around their own axis; the base of the calyx stays put.
  vec3 face=normalize(MODEL_MATRIX[2].xyz+.2374*MODEL_MATRIX[1].xyz);
  float twist=6.283*random.z;
  float st=sin(twist),ct=cos(twist);
  d=d*ct+cross(face,d)*st+face*dot(face,d)*(1.-ct);
  n=n*ct+cross(face,n)*st+face*dot(face,n)*(1.-ct);
  q=center+d*cs+cross(axis,d)*sn+axis*dot(axis,d)*(1.-cs);
  n=n*cs+cross(axis,n)*sn+axis*dot(axis,n)*(1.-cs);
  h=max(0.,center.y-origin.y);
 }
 vec2 lean=(random.xz-.5)*vec2(.119,.128);
 vec2 shift=(vec2(.066,.034)*sway+lean)*h*h;
 if(head<.5&&(tag<5.5||tag>6.5)) {
  shift+=vec2(.057,.043)*h*h*pulse*(1.-smoothstep(.45,.92,h));
 }
 float air=sin(4.2*elapsed+q.x*4.+q.z*3.7+random.x*6.);
 if(tag>.5&&tag<2.5) {
  float flutter=leaf*air*(tag>1.5?.0042:.026);
  q.y+=flutter;
  n.xz+=vec2(.91,.51)*flutter*5.;
 } else if(tag>5.5&&tag<6.5) {
  // Individual blades fan away from the centre of a tuft. The very
  // shortest cohort bends outward and stays in contact with the soil.
  float bent=leaf*leaf;
  float lax=(.045+.233*random.z)*bent;
  shift+=(q.xz-origin.xz)*lax+vec2(.11,.066)*h*leaf*pulse;
  q.y+=.009*air*leaf-h*.31*lax;
  n.xz+=vec2(.093,.064)*leaf*pulse;
 }
 vec2 off=origin.xz-bike.xz;
 float brush=(1.-smoothstep(.35,1.19,abs(off.x)))*(1.-smoothstep(.12,off.y>0.?3.48:1.14,abs(off.y)));
 q.xz+=shift+vec2(sign(off.x)*.48,-.32)*brush*h;
 q.y-=h*.38*brush;
 float distance=abs(station+origin.z);
 float retreat=smoothstep(92.+random.y*14.,121.,distance);
 q.y-=2.6*retreat;
 VERTEX=q;
 n_world=normalize(n+vec3(-shift.x,.0,-shift.y));
 tint=pow(max(COLOR.rgb,vec3(0.)),vec3(2.18));
 float blotch=.48*sin(origin.x*.52-origin.z*.39+q.y*.36)+.32*sin(origin.z*.78+origin.x*.88)+.2*cos(origin.x*1.72+origin.z*1.07);
 float gap=smoothstep(-.52,.72,blotch+.66*random.w-.38+.44*(h-1.11));
 sunlit=.65*gap+.35*random.z;
 float falloff=smoothstep(28.,88.,distance);
 shade=(.49+.521*sunlit+.033*pulse)*(1.-.234*falloff);
 if(tag<1.5)shade*=.64+.36*smoothstep(-.08,1.29,h);
 if(tag>3.5)shade=.786+.189*sunlit+.039*pulse;
 if(tag>5.5&&tag<6.5){
  shade*=(.612+.18*random.x+.236*blotch+.33*leaf)*(.673+.351*smoothstep(.02,.33,h));
  // The warm and cool clumps cross the edges of the field. Only the
  // dry tips and grain should catch the same gold as the outer petals.
  float straw=smoothstep(.18,.82,blotch+.449*random.x)*leaf;
  tint*=mix(vec3(.719,.898,1.021),vec3(1.191,.961,.629),straw);
 }
 warm=.5+.33*breeze+.14*pulse;
 if(tag>1.5&&tag<2.5){
  tint*=vec3(1.012,.647+.387*random.y+.124*blotch,.398+.493*random.x);
 }else if(((tag>4.5&&tag<5.5)||tag>6.5)&&tint.g>.42){
  if(random.x>.846)tint*=vec3(1.,.72,.087);
  else if(random.x<.12)tint*=vec3(.41,.48,1.);
  tint*=.893;
 }else if(tag<1.5||(tag>5.5&&tag<6.5)){
  tint*=vec3(.76+.22*random.w,.72+.32*random.z,.86+.49*random.w)*(.834+.166*smoothstep(.0,1.38,h));
 }
}

// Screen-space filter keeps subpixel veins and seeds from sparkling as
// the cycle moves. Smoothly fall back to the mean of the same pigment.
float stroke(float x, float width, float footprint){
 return 1.-smoothstep(width*.24,width+footprint*.43,abs(x));
}
void fragment(){
 vec3 c=tint*shade;
 vec3 n=normalize(n_world);
 float glow=.026;
 float backlight=.22;
 float grazing=1.-abs(dot(normalize(mat3(VIEW_MATRIX)*n),VIEW));
 vec3 transmission=vec3(1.,.92,.67);
 float rough=.795;
 if(tag>.5&&tag<1.5){
  float side=abs(2.*UV.x-1.);
  float s=UV.y;
  float px=fwidth(UV.x)*2.;
  float taper=1.-smoothstep(.32,.98,s);
  float rib=(s-.28*side*(1.-side*.33)*(.8+taper*.7))*7.+.18*side*side;
  rib+=.074*sin(17.*s+.75*UV.x)+.092*UV.x;
  float filter_rib=1.-smoothstep(.22,.77,fwidth(rib));
  float spine=stroke(side,.017+.027*taper,px)*(1.-smoothstep(.15,.57,px));
  float branch=stroke(fract(rib+.5)-.5,.061,fwidth(rib))*filter_rib;
  float branchlet=side*8.-.31*cos(6.283*rib)-rib;
  float hatch=stroke(fract(branchlet)-.5,.096,fwidth(branchlet))*(1.-smoothstep(.24,.69,fwidth(branchlet)));
  float vein=max(spine,branch*(1.-side*.65)*.72)+hatch*.24*filter_rib;
  float fine=sin(125.*side+21.*s)*sin(rib*32.);
  float mottling=cos(UV.x*22.+s*29.)*cos(s*34.-UV.x*13.);
  float fold=sin(6.283*rib)*filter_rib;
  float rim=smoothstep(.84,1.,side);
  float sunfleck=sin(16.*s+9.*side)*cos(4.*side-11.*s);
  float rust=smoothstep(.59,1.,mottling+.29*sunfleck)*rim;
  c*=.883+.46*vein+.082*fold+.106*mottling+.041*filter_rib*fine+.119*sunfleck;
  c=mix(c,vec3(.215,.098,.023),rust*.54);
  c+=vec3(.029,.038,.006)*vein+vec3(.029,.026,.005)*rim;
  // Lighter edge where the blade is thin, more blue in the deep folds.
  c+=vec3(.004,.006,.008)*(1.-sunlit)*(1.-side);
  c*=1.-.185*(1.-smoothstep(.08,.32,s));
  c+=vec3(.007,.009,.002)*warm*(.62+rim);
  n=normalize(n+vec3(.09,.103,.068)*fold);
  backlight=.47;
  transmission=vec3(1.24,1.,.41);
  glow=.037+.029*warm+.09*grazing*grazing;
  rough=.723;
 }else if(tag>1.5&&tag<2.5){
  float x=2.*UV.x-1.;
  float y=UV.y;
  float grain=1.-smoothstep(.063,.35,fwidth(x));
  float fibers=x*(18.-3.*y)+sin(5.*y+3.*x)*.61;
  float pleat=sin(8.*x+1.3*y+.42*sin(2.8*y));
  float rim=smoothstep(.84,1.,abs(x));
  n=normalize(n+vec3(.123,.145,.108)*(pleat+.39*grain*sin(fibers)));
  float streaks=sin(fibers*3.+sin(y*8.))*cos(x*39.-y*1.8);
  float age=sin(y*4.+x*11.)*.53+sin(y*12.-x*36.)*.47;
  float rib=cos(x*10.+age*.16)-.48*sin(fibers*1.72);
  float axial=1.-smoothstep(.0,.132,abs(x+.023*pleat));
  c*=.923+.123*grain*cos(fibers)+.081*pleat+.094*grain*streaks+.046*age*grain;
  c*=1.+(.068*rib-.096*axial)*grain;
  c*=.415+.722*smoothstep(.13,.66,y);
  c*=.84+.16*sin(3.14159*UV.x)+.098*rim;
  c+=vec3(.177,.131,.023)*smoothstep(.64,1.,y)*(.76+.32*sunlit);
  c+=vec3(.074,.049,.007)*rim*rim*grain;
  glow=.069+.043*warm+.058*rim;
  backlight=(.43+.421*sunlit)*(.45+.586*smoothstep(.19,.69,y)+.16*rim);
  transmission=vec3(1.16,.96,.47);
 }else if(tag>2.5&&tag<3.5){
  vec2 f=2.*UV-1.;
  float d=length(f);
  float angle=atan(f.y,f.x+.00001)*.15915494;
  float footprint=max(length(dFdx(f)),length(dFdy(f)));
  float detail=1.-smoothstep(.031,.124,footprint);
  float scale=log(max(d,.041));
  vec2 net=vec2(21.,34.)*angle+vec2(6.1,-3.74)*scale;
  net+=.052*sin(vec2(18.,25.)*d+vec2(5.,9.)*angle*6.283185);
  vec2 local=fract(net)-.5;
  vec2 cell=floor(net);
  float seed=fract(52.982*fract(dot(cell,vec2(.06711056,.00583715))));
  float mixup=sin(6.283*(13.*angle+d*9.))*sin(6.283*(8.*angle-d*4.));
  float bulb=1.-smoothstep(.1,.49+.078*mixup+.059*seed,length(local*vec2(.96,1.12)));
  float glint=1.-smoothstep(.04,.27,length(local-vec2(.08,.107+.098*seed)));
  float age=smoothstep(.19,.93,d);
  c=mix(vec3(.036,.017,.021),vec3(.116,.044,.015),age)*(.73+.27*sunlit);
  float weight=detail*smoothstep(.12,.43,d)*(1.-smoothstep(.12,.22,footprint/max(d,.05)));
  c*=1.+((bulb-.36)*1.49+.71*(seed-.5))*weight;
  c+=vec3(.216,.091,.021)*weight*glint*(.21+.79*age)*(.4+.89*seed);
  // The very small centre florets are still greenish and tightly packed.
  vec2 core=fract(vec2(f.x+.25*f.y,f.y)*18.)-.5;
  c+=vec3(.037,.024,.004)*(1.-smoothstep(.05,.5,length(core)))*detail*(1.-smoothstep(.12,.38,d));
  float ring=smoothstep(.765,.946,d+(.069*mixup+.058*seed-.029)*detail);
  c+=vec3(.124,.049,.004)*ring;
  c+=vec3(.077,.042,.022)*smoothstep(.129,.42,footprint);
  float floret=.5+.5*sin(6.283*(angle*49.+d*3.));
  c+=vec3(.37,.127,.017)*floret*ring*detail*smoothstep(.808,.973,d);
  float stamens=sin(6.283*(angle*66.+d*2.))*sin(d*101.+6.283*angle*7.);
  c+=vec3(.39,.147,.018)*ring*detail*smoothstep(.34,.95,stamens);
  float pollen=sin(6.283*(angle*55.+d*12.))*cos(6.283*(angle*34.-d*15.));
  c+=vec3(.68,.347,.054)*smoothstep(.42,.85,pollen)*ring*(1.-smoothstep(.011,.044,footprint));
  n=normalize(n+vec3(.36*local,.17)*weight*bulb);
  backlight=.037;
  glow=.041;
 }else if(tag>3.5&&tag<4.5){
  vec2 p=2.*UV-1.;
  float r=length(p);
  float a=atan(p.y,p.x+.00001);
  float detail=1.-smoothstep(.12,.39,fwidth(r));
  float stamens=.5+.5*cos(15.*a+r*3.);
  float anthers=smoothstep(.42,.73,stamens)*smoothstep(.55,.72,r)*(1.-smoothstep(.78,.97,r));
  c*=.81+.19*stamens*detail;
  c+=detail*vec3(.53,.24,.028)*anthers;
  c+=vec3(.12,.15,.028)*(1.-smoothstep(.17,.41,r))*detail;
  glow=.14;
 }else if(tag>4.5&&tag<5.5){
  c*=.83+.17*UV.y+.05*sin(11.*UV.x);
  if(tint.b<.08&&tint.g<.2) {
   float fold=sin(18.*UV.x+UV.y*2.);
   c*=.68+.32*UV.y+.09*fold;
   c+=vec3(.041,.017,.016)*UV.y;
   n=normalize(n+vec3(.074,.133,.021)*fold);
  }
  glow=.141;
  backlight=.48;
 }else if(tag>6.5){
  vec3 eye=tint.g>.24?vec3(.86,.43,.026):vec3(.048,.017,.024);
  c=mix(eye,c,smoothstep(.102,.192,length(UV-.5)));
  backlight=.46;
  glow=.14;
 }else if(tag>5.5){
  // A shallow longitudinal fold, soft veins and a translucent tip.
  // The awns have all-zero UV and retain the warm grain colour.
  float outcrop=UV.x-.5;
  float fine=1.-smoothstep(.135,.57,fwidth(UV.x));
  float fold=1.-smoothstep(.018,.118,abs(outcrop+.019));
  float keel=fold*fine*(1.-UV.y*.51);
  float thin=smoothstep(.066,.42,abs(outcrop))*fine;
  float glume=smoothstep(.33,.55,tint.r);
  backlight=.39+.186*UV.y+.096*glume;
  glow=.018+.041*warm+.016*UV.y;
  transmission=vec3(1.06,1.,.56);
  c*=.838+.159*UV.x+.19*UV.y+.21*keel+.089*thin;
  c+=vec3(.003,.007,.003)+vec3(.126,.104,.016)*glume;
  c+=vec3(.011,.016,.002)*UV.y*(thin+keel);
  n=normalize(n+vec3(.16,-.047,.135)*outcrop*(1.+fine));
 }else{
  float ridges=cos(56.55*UV.x)*(1.-smoothstep(.038,.13,fwidth(UV.x)));
  c*=.962+.078*ridges;
  glow=.038;
  backlight=.24;
 }
 NORMAL=normalize(mat3(VIEW_MATRIX)*n);
 ALBEDO=c;
 fibre=transmission;
 scatter=backlight;
 EMISSION=c*glow;
 ROUGHNESS=rough;
 SPECULAR=.073;
}
// Thin, matte tissue. Diffuse light on the lit side and a softer amber
// response on the other. Both depend on the actual light and cast shadows.
void light(){
 float ndl=dot(NORMAL,LIGHT);
 float forward=clamp(-dot(VIEW,LIGHT),0.,1.);
 float rim=forward*forward;
 vec3 incident=LIGHT_COLOR*ATTENUATION*.31831;
 float wrap=max(.0,(ndl+.14)*.87719);
 float translucent=max(.0,.23-.73*ndl)*(.65+.56*rim);
 DIFFUSE_LIGHT+=incident*(wrap+fibre*(scatter*translucent));
}
