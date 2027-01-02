shader_type spatial;
render_mode cull_disabled;

// Three unit tangents are integrated along each bias-cut panel. Turning
// changes the neck immediately, the tip only after the delayed wind load.
uniform float clock = 0.;
uniform float breeze = 0.;
uniform float turn = 0.;
uniform float strand = 0.;
uniform float flight = 0.;
uniform float pump = 0.;
uniform float pitch = 0.;
uniform float trail = 0.;
uniform float bank = 0.;
uniform float brake = 0.;
varying float pleat;

vec3 cloth(vec2 st) {
 float u=st.y, x=st.x-.5;
 float t=u*u;
 float f=1.-breeze;
 float slack=f*f;
 float sail=flight;
 float t0=clock-7.19*u*(1.-strand*.242)+strand*.17;
 float phase=t0+.227*sin(t0*.81+3.*u)+.21*turn;
 float wave=sin(phase)+.26*sin(1.74*phase+.45);
 float shoulder=smoothstep(.0,.34,u);
 float body=smoothstep(.0,.84,u);
 float lengthwise=1.326-.324*strand-.046*brake;
 float roll_load=turn-trail;

 vec3 neck=normalize(vec3(-.94+.49*sail-.08*turn,.127-.19*f+.36*sail,.95));
 vec3 mid=normalize(vec3(-.65+.25*strand-.243*turn+.12*sail,-.097-.56*slack-.11*strand+.175*sail,1.12-.23*slack));
 vec3 tip=normalize(vec3(-.29+.245*strand-.49*trail-.215*roll_load+.14*f*bank,
                -.219-1.32*slack-.246*brake-.12*strand+.162*pitch+.17*sail,1.08-.31*slack));
 vec3 c=lengthwise*(u*(1.-u+t*.333333)*neck+t*(1.-u*.666667)*mid+t*u*.333333*tip);
 vec3 tangent=normalize(mix(mix(neck,mid,u),mix(mid,tip,u),u));
 vec3 side=normalize(cross(vec3(0.,1.,0.),tangent));
 vec3 lift=cross(tangent,side);
 float billow=(.016+.044*breeze+.017*brake)*shoulder;
 c+=lift*(billow*(.49+.60*body)*wave+.021*pump*sin(u*3.14159)+.049*sail*shoulder);
 c+=side*(.043*u*(.34+.79*breeze)*sin(t0*.56+.33)-.076*t*roll_load);
 // The second lining lies under the leading panel. Equal propagation
 // speed along physical length keeps the two moving folds aligned.
 c.y-=.104*strand*shoulder*(1.-.49*slack-.43*sail);
 c.y-=u*(.044+.13*max(0.,bank))*(1.-sail);
 c.y-=.026*sin(3.14159*u)*(1.-sail);
 c.x+=strand*.029*shoulder;
 float twist=-.383-.379*shoulder+.147*strand+(.256+.091*brake)*u*sin(.668*phase+.21);
 twist+=.105*sin(phase*1.37+.46)*shoulder+.19*bank*body-.114*trail-.216*strand;
 vec3 cross_section=side*cos(twist)+lift*sin(twist);
 vec3 normal=lift*cos(twist)-side*sin(twist);
 float width=(.099+(.246-.126*strand)*shoulder)*(1.-.107*smoothstep(.74,1.,u));
 float rib=16.*x+.49*sin(.71*phase)+.47*strand;
 float roll=.019*sin(rib)+.005*cos(23.5*x-.34*phase);
 float curl=roll*(.33+.69*shoulder)-.126*x*x*shoulder+.021*shoulder;
 curl+=.018*sin(1.36*t0+7.*x)*smoothstep(.24,1.,u);
 curl+=.009*smoothstep(.414,.501,abs(x))*shoulder;
 float dart=pow(max(0.,1.-abs(2.*x)),1.21)*smoothstep(.906,1.,u)*(.071-.02*strand);
 c+=x*width*cross_section+normal*curl-dart*tangent;
 return c;
}
void vertex(){
 vec3 p=cloth(UV);
 vec3 along=cloth(UV+vec2(0.,.0014))-p;
 vec3 across=cloth(UV+vec2(.0014,0.))-p;
 NORMAL=normalize(cross(along,across));
 VERTEX=p;
 pleat=dot(NORMAL,normalize(vec3(.74,.68,.35)));
}
float line_mark(float x, float r) {
 float w=max(.001,min(.057,fwidth(x)*.66));
 return 1.-smoothstep(r-w,r+w,abs(x));
}
float thread(float p) {
 return sin(p)*(1.-smoothstep(.95,3.14,fwidth(p)));
}
void fragment(){
 float x=UV.x-.5;
 float u=UV.y;
 float edge=abs(x);
 float warp=thread(x*173.+sin(u*20.));
 float weft=thread(u*354.+.43*sin(x*8.));
 float radial=clamp(.38+.33*cos(x*5.2+u*1.94)+.13*pleat,0.,1.);
 vec3 silk=mix(vec3(.225,.006,.023),vec3(.67,.025,.017),radial);
 silk*=.89+.034*warp+.024*weft+.084*pleat;
 silk*=1.-.29*strand;
 silk*=.72+.28*smoothstep(.0,.18,u);
 float trim=max(line_mark(edge-.468,.018),line_mark(edge-.401,.006));
 float stitch=line_mark(edge-.358,.006)*smoothstep(-.22,.16,thread(u*238.));
 float hem=u+.049*(1.-2.*edge);
 float band=max(line_mark(hem-.881,.017),line_mark(hem-.848,.006));
 float seam=line_mark(hem-.978,.009);
 // Wind courier insignia, double pinstripe and a chevron bound hem.
 vec2 q=vec2(x,(u-.61)*3.94);
 float ring=length(q);
 float crest=line_mark(ring-.278,.017);
 float icon=max(line_mark(abs(q.x)+abs(q.y)-.189,.027),line_mark(ring,.061));
 for(int j=0;j<3;j++){
  float y=q.y+.22;
  float wing=line_mark(y+.10*float(j)+.47*edge,.021-.003*float(j));
  float keep=smoothstep(.012,.041,edge)*(1.-smoothstep(.313-.048*float(j),.34-.048*float(j),edge));
  crest=max(crest,wing*keep);
 }
 float pattern_x=(x+.44)*8.;
 float motif=abs(fract(pattern_x)-.5)+abs((hem-.928)*22.)-.319;
 float chevron=line_mark(motif,.082)*(1.-smoothstep(.34,.65,fwidth(pattern_x)));
 vec3 gold=mix(vec3(.97,.365,.054),vec3(1.,.792,.289),.57+.314*cos(15.*x+u*26.)+.071*weft);
 float ornament=max(crest,icon)*(1.-strand);
 float needle=max(max(ornament,trim),max(seam,band));
 needle=max(needle,max(stitch,chevron*(1.-strand)));
 if(!FRONT_FACING) NORMAL=-NORMAL;
 float sheen=pow(1.-clamp(dot(normalize(VIEW),NORMAL),0.,1.),3.);
 float hollow=.89+.11*smoothstep(.12,.74,abs(pleat));
 gold*=1.-.246*strand;
 ALBEDO=mix(silk*hollow,gold,needle);
 ROUGHNESS=.662-.235*needle;
 SPECULAR=.29+.19*needle;
 EMISSION=gold*needle*.089+silk*(.103+.164*sheen);
}
