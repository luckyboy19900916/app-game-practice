shader_type sky;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.)),f.x),f.y);}
float points(vec2 p,float threshold,float r){
 vec2 cell=floor(p),q=fract(p)-(.20+.60*vec2(h(cell+17.),h(cell+9.3)));
 float seed=h(cell);
 return step(threshold,seed)*(1.-smoothstep(.015,r,length(q)))*(.42+.58*h(cell+27.));
}
void sky(){
 vec3 d=normalize(EYEDIR);
 vec2 uv=vec2(atan(d.x,-d.z)*.15915494+.5,asin(d.y)*.318309886+.5);
 // Distant night remains nearly black, with the faint residual warm-violet
 // of a tiny Martian diorama rather than an empty digital void.
 vec3 c=vec3(.0054,.0029,.0041);
 if(!AT_CUBEMAP_PASS){
  float dust=n(uv*14.2+3.1);
  float band=exp(-pow((d.y+d.x*.22+d.z*.32)/.32,2.));
  c+=vec3(.0023,.0017,.0038)*dust*band*.50;
  // Faint, smaller stars at three density and colour scales. All are in
  // fixed directions, not screen props and not part of ambient lighting.
  c+=vec3(.18,.22,.32)*points(uv*vec2(330.,190.),.976,.065);
  c+=vec3(.42,.45,.57)*points(uv*vec2(235.,130.)+7.7,.992,.073);
  c+=vec3(.25,.17,.13)*points(uv*vec2(300.,170.)+29.1,.991,.063);
 }
 COLOR=c;
}
