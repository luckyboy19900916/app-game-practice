shader_type spatial;
render_mode cull_disabled,unshaded;
varying vec2 paper;
float grain(vec2 x){vec3 p=fract(vec3(x.xyx)*vec3(.1031,.103,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float mask(float dist){float aa=max(.0015,fwidth(dist)*.52);return 1.-smoothstep(-aa,aa,dist);}
float stroke(float dist,float w){return mask(abs(dist)-w);}
uniform float gust=0.;
void vertex(){
 paper=VERTEX.xz;
 // Flex between the bamboo spars. The leading, trailing and central ribs stay fixed.
 float u=UV.x;
 float v=UV.y;
 float membrane=sin(u*3.14159)*sin(v*3.14159)*sin((v-.45)*3.14159);
 VERTEX.y+=membrane*(.035+gust*.12)*(.74+sin(23.*TIME+8.*VERTEX.x-11.*v));
}
void fragment(){
 vec2 p=vec2(abs(paper.x),paper.y);
 float u=UV.x;float v=UV.y;
 vec3 vermilion=vec3(.85,.047,.013);
 vec3 cinnabar=vec3(.47,.014,.008);
 vec3 ivory=vec3(1.,.83,.51);
 vec3 gold=vec3(1.,.445,.039);
 vec3 ink=vec3(.008,.05,.079);
 vec3 teal=vec3(.012,.24,.244);
 vec3 c=mix(vermilion,cinnabar,v*.44+u*.3);
 // Three tapered feathers on each wing, with gold stems.
 float f=v+.61*u-.21*u*u;
 c=mix(c,ink,mask(.904-f));
 c=mix(c,teal,mask(.99-f));
 c=mix(c,ivory,stroke(f-.928,.025));
 for(int j=0;j<3;j++){
  float o=float(j);
  float a=(u-.385-.133*o);
  float b=(f-.65-.174*o);
  float outline=length(vec2(a/(.256-.035*o),b/.108));
  c=mix(c,j==1?gold:ivory,mask(outline-1.));
  c=mix(c,j==1?cinnabar:vermilion,mask(outline-.66));
  c=mix(c,gold,stroke(b,.012)*mask(outline-.91));
 }
 c=mix(c,ink,mask(u-.122-.078*(1.-v)));
 c=mix(c,gold,stroke(u-.122-.078*(1.-v),.013));
 c=mix(c,ink,mask(.73-u));
 c=mix(c,gold,stroke(u-.746,.019));
 c=mix(c,vermilion,mask(.873-u));
 c=mix(c,ivory,stroke(u-.861,.016));
 // The rising sun and six swept rays.
 vec2 q=p-vec2(0.,-.19);
 float r=length(q);
 float theta=atan(q.y,max(.00001,q.x));
 c=mix(c,ivory,mask(r-.414));
 c=mix(c,ink,mask(r-.359));
 c=mix(c,gold,mask(r-.262));
 c=mix(c,ivory,mask(r-.154));
 c=mix(c,gold,mask(r-.48-.083*cos(theta*12.))*mask(.398-r)*mask(.48-cos(12.*theta)));
 float edge=min(v,1.-v);
 c=mix(c,ink,mask(edge-.055));
 c=mix(c,gold,stroke(edge-.069,.012));
 c=mix(c,ivory,stroke(edge-.027,.008));
 float thread=grain(floor(paper*vec2(133.,513.)));
 float strand=grain(floor(paper*vec2(719.,181.)));
 float mottled=grain(floor(paper*26.));
 c*=.81+.159*thread+.138*strand+.056*mottled;
 c*=.95+.086*sin(10.*u+v*3.)+.05*sin(TIME*2.7+u*6.);
 ALBEDO=c;
}
