shader_type spatial;
render_mode cull_disabled;

// One panel woven on the bias. The spine follows the delayed physical
// solution from the CPU; the selvages carry faster independent folds.
uniform vec3 nodes[17];
uniform float clock;
uniform float pace;
uniform float twist;
uniform float bank;
uniform vec3 neck_axis;
uniform vec3 neck_rear;
varying float softened;
varying float trough;

vec3 centre(float u) {
 float f=clamp(u*16.,0.,15.9999);
 int i=int(f);
 float t=fract(f);
 vec3 a=nodes[max(0,i-1)], b=nodes[i], c=nodes[i+1], d=nodes[min(16,i+2)];
 if(i==0) a=b+(b-c);
 if(i==15) d=c+(c-b);
 return b+.5*t*((c-a)+t*((2.*a-5.*b+4.*c-d)+t*(3.*(b-c)+d-a)));
}
vec3 surface_at(vec2 st) {
 float u=clamp(st.y,0.,1.);
 float x=st.x*2.-1.;
 float neck=smoothstep(.0,.31,u);
 float body=smoothstep(.035,.85,u);
 float free_end=smoothstep(.62,1.,u);
 float t=clock-7.46*u+1.7*x+sin(x*4.15+u*3.7)*.19;
 float wave=sin(t*.79+sin(1.72*t)*.36);
 float edge=abs(x);
 vec3 mid=centre(u);
 vec3 dir=normalize(centre(u+.011)-centre(u-.011));
 vec3 horizontal=normalize(cross(vec3(0.,1.,0.),dir));
 vec3 vertical=normalize(cross(dir,horizontal));
 float angle=-.494-.236*body+.158*wave*(.15+.85*body)+.17*twist*body+.27*bank;
 vec3 across=mix(neck_axis,horizontal*cos(angle)+vertical*sin(angle),neck);
 vec3 normal=normalize(cross(dir,across));
 float width=.157+.112*smoothstep(.0,.583,u)+.009*free_end;
 width*=1.-.163*smoothstep(.72,1.,u);
 // The unequal corners and double return at the shoulders keep the
 // hem distinct from the fox brush. The broad face opens to the camera.
 mid+=x*width*across;
 mid-=neck_rear*(.058*x*x-.039*x+.043)*(1.-neck);
 mid-=dir*(.096*x*body+.081*(1.-x*x)*free_end+.026*sin(x*5.9+.4)*free_end);
 float flutes=sin(x*9.36+.65*sin(4.*u+.53*t))+.54*cos(12.46*x-2.21*u);
 float tension=.53+.47*neck;
 float folds=(.016*flutes+.006*sin(x*19.4+2.4*u+.31*t))*(1.-.61*free_end)*tension;
 folds+=neck*(.026-.093*x*x+.027*wave*body+.024*sin(1.3*t)*x*body);
 folds+=free_end*(.026+.018*pace)*sin(x*6.17-t*.91);
 folds+=.015*smoothstep(.86,1.,edge)*sin(.54*t+1.26*x)*neck;
 mid+=normal*folds;
 // Keep the left selvage off the leather map roll.
 mid.y+=.038*neck*(1.-body)*x*x;
 return mid;
}
void vertex(){
 VERTEX=surface_at(UV);
 vec3 along=surface_at(UV+vec2(0.,.002))-surface_at(UV-vec2(0.,.002));
 vec3 side=surface_at(UV+vec2(.003,0.))-surface_at(UV-vec2(.003,0.));
 NORMAL=normalize(cross(along,side));
 softened=dot(NORMAL,normalize(vec3(-.42,.63,.54)));
 trough=dot(NORMAL,normalize(vec3(.66,.57,-.39)));
}
float mark(float field,float width) {
 float aa=clamp(.57*fwidth(field),.00065,.04);
 return 1.-smoothstep(width-aa,width+aa,abs(field));
}
float disk(float field) {
 float aa=clamp(.61*fwidth(field),.00065,.04);
 return 1.-smoothstep(-aa,aa,field);
}
float weave(float p) {
 return sin(p)*(1.-smoothstep(1.,3.,fwidth(p)));
}
void fragment(){
 float u=UV.y, x=UV.x-.5;
 float edge=abs(x);
 float warp=weave(392.*x+sin(u*6.3)*4.);
 float weft=weave(681.*u+.51*cos(17.*x));
 float shade=clamp(.54+.25*softened+.158*trough+.071*sin(11.*x+u*5.)+.071*cos(x*18.+u*3.6),0.,1.);
 vec3 dye=mix(vec3(.084,.0036,.012),vec3(.329,.012,.019),shade);
 dye*=.85+.026*warp+.034*weft+.16*smoothstep(.07,.48,u);
 float binding=mark(edge-.481,.013);
 float seam=mark(edge-.447,.0035);
 float needle=mark(edge-.423,.005)*smoothstep(-.18,.26,weave(u*332.));
 float hem=u-.026*x*x+.021*cos(3.14159265*x);
 float edge_trim=max(mark(hem-.975,.008),mark(hem-.94,.0038));
 float ribbon=mark(hem-.917,.008)*smoothstep(-.36,.36,weave(91.*x));
 // Enamel sunrise and the two swept wings of a swallow. Brocade rays
 // fan out into the pleats, with an unbroken vermilion field between.
 vec2 p=vec2(x,(u-.547)*2.31)*1.041;
 float r=length(p);
 float crest=max(mark(r-.229,.010),mark(r-.257,.0038));
 float rays=0.;
 float a=atan(p.y,p.x+.000003);
 float spokes=cos(16.*a);
 float pennant=abs(r-.307)+.021*(1.-spokes)-.031;
 rays=disk(pennant)*(1.-smoothstep(.24,.41,fwidth(r)));
 float solar=disk(length(p-vec2(0.,-.092))-.061);
 float g=abs(p.x);
 float top=p.y-.036+g*.715-.018*sin(g*16.);
 float wing=disk(max(top-.036,.01-top-.059*(1.-g/.238)));
 wing*=disk(g-.216);
 wing=max(wing,mark(p.y-.111+g*.557,.012)*disk(g-.156));
 wing=max(wing,disk(g+abs(p.y-.079)*.56-.052));
 float stamp=max(max(crest,rays),max(solar,wing));
 float piping=mark(edge-.37,.0032)*smoothstep(.41,.71,u);
 float cross_stitch=mark(abs(fract(x*7.5)-.5)+50.*abs(hem-.948)-.33,.062);
 cross_stitch*=1.-smoothstep(.09,.42,fwidth(x*7.5));
 stamp=max(stamp,max(piping,cross_stitch));
 float deco=max(max(max(binding,seam),needle),max(max(edge_trim,ribbon),stamp));
 vec3 gold=mix(vec3(.541,.186,.026),vec3(.82,.507,.163),.36+.28*shade+.18*sin(x*12.-u*9.)+.064*weft);
 if(!FRONT_FACING){NORMAL=-NORMAL;dye*=.78;gold*=.79;}
 float grazing=pow(1.-max(0.,dot(normalize(VIEW),NORMAL)),3.);
 ALBEDO=mix(dye,gold,deco);
 ROUGHNESS=.789-.253*deco;
 SPECULAR=.196+.113*deco;
 EMISSION=.047*gold*deco+dye*(.051+.112*grazing);
}
