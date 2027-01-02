shader_type spatial;
render_mode unshaded;
uniform sampler2D lake_view:filter_linear,repeat_disable;
uniform sampler2D shores:filter_linear,repeat_disable;
varying vec3 wp;
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),a=fract(p);a=a*a*(3.-2.*a);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),a.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),a.x),a.y);
}
void vertex(){wp=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
 vec2 p=wp.xz;
 float t=TIME;
 vec2 u=p*vec2(1.66,4.8);
 float primary=noise(.62*u+vec2(-t*.66,t*.82));
 float detail=noise(1.45*u+primary*1.3-vec2(.17*t,.6*t));
 float chop=noise(u*vec2(.36,.95)-.975*t+detail);
 vec2 coord=vec2(SCREEN_UV.x,1.-SCREEN_UV.y);
 vec3 mirrored=texture(lake_view,coord+vec2((chop-.5)*.014,(primary-.5)*.062+(detail-.5)*.021)).rgb;
 float side=texture(shores,vec2((p.x+48.5)/96.,(16.5-p.y)/337.)).r;
 float depth=smoothstep(.02,1.0,-side+primary*.13);
 vec3 view=normalize(CAMERA_POSITION_WORLD-wp);
 float sheen=pow(1.-abs(view.y),2.);
 vec3 c=mix(vec3(.109,.65,.45),vec3(.009,.243,.303),depth);
 c=mix(c,mirrored,.15+.46*sheen);
 float fire=max(0.,.48*chop+.2*primary+.32*detail);
 c+=vec3(.97,1.,.94)*smoothstep(.80,.93,fire)*(.49+1.4*sheen);
 float line=smoothstep(.4,.91,cos(side*24.+2.*t+chop*3.));
 float crest=(1.-smoothstep(.03,.28,abs(side)))*(.32+.58*line);
 ALBEDO=mix(c,vec3(.69,.95,.77),crest);
}
