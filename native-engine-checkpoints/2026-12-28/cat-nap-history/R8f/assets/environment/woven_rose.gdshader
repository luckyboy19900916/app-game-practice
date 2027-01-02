shader_type spatial;
render_mode cull_disabled,diffuse_burley,specular_schlick_ggx;
varying vec3 wp;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float rounded_box(vec2 p,vec2 half_size,float r){vec2 d=abs(p)-half_size+r;return length(max(d,vec2(0)))+min(max(d.x,d.y),0.)-r;}
void vertex(){wp=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
 vec2 q=wp.xz-vec2(.20,.175);
 float ed=rounded_box(q,vec2(2.70,3.475),.56);
 float variation=n(q*4.7);
 float fine=n(q*75.);
 // Real fixed woven color-block in muted dusty rose. It covers both
 // actual board positions and clearly separates from the warm waiting apron.
 float field=rounded_box(wp.xz-vec2(.25,-.42),vec2(2.36,2.57),.34);
 float inside=1.-smoothstep(.006,.058,field);
 vec3 apron=vec3(.427,.282,.220);
 vec3 rose=vec3(.345,.181,.183);
 vec3 wool=mix(apron,rose,inside)*(.959+.079*variation);
 // Fine tonal woven selvage, never grid lines or artificial lighting.
 float seam_mid=1.-smoothstep(.009,.025,abs(field+.023));
 wool=mix(wool,vec3(.461,.283,.270),.38*seam_mid);
 float border=smoothstep(-.246,-.196,ed);
 vec3 binding=mix(vec3(.320,.146,.140),vec3(.380,.204,.181),variation*.7+.14);
 wool=mix(wool,binding,border);
 float outer=smoothstep(-.047,-.019,ed);
 wool=mix(wool,vec3(.305,.137,.120),outer*.76);
 float piping=1.-smoothstep(.010,.025,abs(ed+.197));
 wool=mix(wool,vec3(.542,.356,.242),piping*.65);
 float seam=1.-smoothstep(.009,.020,abs(ed+.097));
 float along=(abs(q.x)>2.45?q.y:q.x)*31.;
 float stitch=smoothstep(-.42,.38,cos(along));
 wool=mix(wool,vec3(.594,.395,.277),seam*stitch*.38);
 float footprint=max(length(dFdx(q)),length(dFdy(q)));
 float close=1.-smoothstep(.0045,.029,footprint);
 float warp=sin(q.x*270.+.23*sin(q.y*17.));
 float weft=sin(q.y*286.+.24*sin(q.x*15.));
 float crossmix=.5+.42*sin(q.x*133.)*sin(q.y*141.);
 float woven=mix(warp,weft,crossmix);
 wool*=1.+(.032*woven+.025*(fine-.5))*close;
  float threadmelange=n(vec2(q.x*36.,q.y*68.));
 wool*=.991+.018*threadmelange*close;
 float waiting=1.-inside;
 float quiet_end=(.5+.5*sin(q.y*33.+.34*sin(q.x*59.)))*waiting;
 wool*=1.+quiet_end*.013;
 float fibre=(.0042*woven+.0036*fine)*close+.006*variation;
 vec2 slope=vec2(dFdx(fibre),dFdy(fibre));
 NORMAL=normalize(NORMAL+vec3(slope.x,-slope.y,0.)*1.43);
 ALBEDO=wool;METALLIC=0.;ROUGHNESS=.92+.043*variation;SPECULAR=.105;
}

