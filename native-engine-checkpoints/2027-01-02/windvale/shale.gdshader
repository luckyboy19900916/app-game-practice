shader_type spatial;
render_mode cull_disabled;
uniform sampler2D grit : filter_linear_mipmap,repeat_enable;
varying vec3 p;
varying vec3 n;
varying vec3 rock;
void vertex(){
 p=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
 n=MODEL_NORMAL_MATRIX*NORMAL;
 rock=COLOR.rgb;
}
vec4 f(vec2 x){return texture(grit,x/256.);}
void fragment(){
 vec3 N=normalize(n);
 vec2 uv=vec2(p.x*.79-p.z*.77,p.y+p.z*.123+p.x*.156);
 vec4 a=f(uv*vec2(1.27,2.53)),b=f(uv*vec2(3.17,7.61)),c=f(uv*vec2(13.,41.));
 vec4 micro=f(uv*91.);
 float layer=.53*a.r+.314*b.g+.156*c.b;
 float cut=abs(fract(uv.y*2.14+.23*a.b+.163*b.b+.077*c.g)-.5);
 float split=1.-smoothstep(.01,.086,cut+.03*c.r);
 float joint=smoothstep(.64,.868,.6*c.b+.4*b.a);
 float ridge=.524+.41*layer+.39*c.r+.19*micro.b;
 vec3 paint=mix(vec3(.065,.069,.079),vec3(.46,.345,.19),.6*a.a+.27*b.b+.13*c.a);
 paint*=rock*(.78+.33*b.g)*ridge*(1.-.42*split-.37*joint);
 float moss=smoothstep(.514,1.12,N.y+.49*(a.g-.35)+.63*(b.r-.58)+.46*(c.a-.4));
 vec3 plant=mix(vec3(.042,.096,.021),vec3(.38,.463,.075),layer*ridge);
 paint=mix(paint,plant,moss);
 float wet=1.-smoothstep(.45,1.26,p.y+.23*b.g);
 paint*=1.-.45*wet;
 NORMAL=normalize(mat3(VIEW_MATRIX)*(N+(c.rgb-.5)*.42+(micro.rgb-.5)*.144));
 ALBEDO=paint;
 ROUGHNESS=.91-.41*wet;
 SPECULAR=.24+.23*wet;
}
