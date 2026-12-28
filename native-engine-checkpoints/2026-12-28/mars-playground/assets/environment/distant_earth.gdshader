shader_type spatial;
render_mode unshaded,cull_back,fog_disabled;
varying vec3 g;
varying vec3 wp;
float h(vec3 p){vec3 q=fract(p*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1.,0.,0.)),f.x),mix(h(i+vec3(0.,1.,0.)),h(i+vec3(1.,1.,0.)),f.x),f.y),
mix(mix(h(i+vec3(0.,0.,1.)),h(i+vec3(1.,0.,1.)),f.x),mix(h(i+vec3(0.,1.,1.)),h(i+vec3(1.)),f.x),f.y),f.z);}
float fb(vec3 p){float s=0.,a=.54;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.1+vec3(11.,7.,4.);a*=.48;}return s;}
void vertex(){g=normalize(VERTEX);wp=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
 vec3 p=normalize(g);vec3 wn=normalize(mat3(INV_VIEW_MATRIX)*NORMAL);
 vec3 V=normalize(CAMERA_POSITION_WORLD-wp),sun=normalize(vec3(.94,.02,.22));
 float day=dot(wn,sun);
 float continent=smoothstep(.46,.56,fb(p*3.75+17.1));
 vec3 ocean=mix(vec3(.004,.031,.128),vec3(.010,.10,.255),n(p*7.9));
 vec3 soil=mix(vec3(.082,.146,.105),vec3(.139,.18,.11),n(p*9.1));
 vec3 c=mix(ocean,soil,continent);
 float ice=smoothstep(.78,.96,abs(p.y));
 c=mix(c,vec3(.31,.43,.59),ice*.69);
 float cloud=smoothstep(.55,.74,fb(p*6.3+vec3(8.,5.,11.))+.11*n(p*17.));
 c=mix(c,vec3(.39,.49,.66),cloud*.82);
 c*=.035+.985*max(day,0.);
 float rim=pow(clamp(1.-dot(V,wn),0.,1.),2.8);
 c+=vec3(.053,.18,.43)*rim*(.13+.87*smoothstep(-.2,.35,day));
 ALBEDO=c;
}
