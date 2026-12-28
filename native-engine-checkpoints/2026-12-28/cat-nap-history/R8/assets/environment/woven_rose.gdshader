shader_type spatial;
render_mode cull_disabled,diffuse_burley,specular_schlick_ggx;
varying vec3 wp;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float rounded_box(vec2 p,vec2 half_size,float r){vec2 d=abs(p)-half_size+r;return length(max(d,vec2(0)))+min(max(d.x,d.y),0.)-r;}
void vertex(){wp=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
 // Natural apricot-oat wool with a narrow rose woven border. The central
 // board field is continuous and unpatterned: cats carry the colour story.
 vec2 q=wp.xz-vec2(.20,.175);
 float ed=rounded_box(q,vec2(2.70,3.475),.56);
 float variation=n(q*4.7);
 float fine=n(q*72.);
 vec3 wool=vec3(.590,.431,.327)*(.975+.047*variation);
 float border=smoothstep(-.266,-.222,ed);
 vec3 rose=mix(vec3(.458,.257,.238),vec3(.508,.311,.278),variation*.7+.14);
 wool=mix(wool,rose,border);
 float outer=smoothstep(-.055,-.022,ed);
 wool=mix(wool,vec3(.461,.270,.223),outer*.80);
 float piping=1.-smoothstep(.012,.030,abs(ed+.220));
 wool=mix(wool,vec3(.677,.494,.369),piping*.80);
 // Restrained short running stitches in the rose band, never gridlike.
 float seam=1.-smoothstep(.010,.022,abs(ed+.103));
 float along=(abs(q.x)>2.45?q.y:q.x)*29.;
 float stitch=smoothstep(-.40,.40,cos(along));
 wool=mix(wool,vec3(.734,.520,.407),seam*stitch*.47);
 float footprint=max(length(dFdx(q)),length(dFdy(q)));
 float close=1.-smoothstep(.0045,.026,footprint);
 float warp=sin(q.x*273.+.20*sin(q.y*17.));
 float weft=sin(q.y*288.+.21*sin(q.x*15.));
 float crossmix=.5+.42*sin(q.x*132.)*sin(q.y*142.);
 float woven=mix(warp,weft,crossmix);
 wool*=1.+(.023*woven+.019*(fine-.5))*close;
 float fibre=(.004*woven+.0035*fine)*close+.005*variation;
 vec2 slope=vec2(dFdx(fibre),dFdy(fibre));
 NORMAL=normalize(NORMAL+vec3(slope.x,-slope.y,0.)*1.35);
 ALBEDO=wool;METALLIC=0.;ROUGHNESS=.92+.042*variation;SPECULAR=.10;
}

