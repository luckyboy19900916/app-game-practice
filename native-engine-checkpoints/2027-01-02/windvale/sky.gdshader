shader_type sky;

float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 p){
 return .57*noise(p)+.29*noise(p*2.11+5.)+.14*noise(p*4.34-3.);
}


float cumulus(vec2 p){
 return .51*noise(p)+.25*noise(p*2.21)+.129*noise(p*4.43)+.063*noise(p*8.94)+.032*noise(p*18.02)+.016*noise(p*36.);
}
void sky(){
 if(AT_CUBEMAP_PASS){ COLOR=vec3(.3,.35,.4); } else {
 vec3 d=EYEDIR;
 float h=max(0.,d.y);
 vec3 sun=normalize(vec3(-.065,.25,-1.));
 float angle=distance(d,sun);
 float flare=exp(-2.62*angle);
 vec3 horizon=vec3(.92,.42,.226);
 vec3 top=vec3(.048,.236,.55);
 vec3 col=mix(horizon,vec3(.113,.233,.47),smoothstep(.032,.41,h));
 col=mix(col,top,smoothstep(.28,.78,h));
 col+=flare*vec3(.48,.23,.037);
 // High cirrus and a backlit low cloud sheet.
 vec2 p=d.xz/(h+.115);
 vec2 wind=vec2(TIME*.011,0.);
 float cirrus=fbm(p*vec2(2.,11.)+wind);
 col+=vec3(.24,.14,.08)*smoothstep(.44,.83,cirrus);
 vec2 u=p*vec2(1.48,2.14)+wind;
 float a=cumulus(u);
 float mask=smoothstep(.48,.58,a)*smoothstep(.03,.19,h);
 float edge=clamp(.46+5.*(cumulus(u+vec2(.016,-.073))-a),0.,1.);
 vec3 shade=mix(vec3(.439,.306,.369),vec3(.9,.45,.225),flare);
 vec3 peach=mix(vec3(.89,.56,.33),vec3(1.11,.67,.318),flare);
 vec3 cloud=mix(shade,peach,edge);
 cloud+=vec3(.22,.13,.057)*(1.-smoothstep(.51,.63,a));
 col=mix(col,cloud,mask*.9);
 col+=vec3(1.11,.418,.058)*exp(-angle*6.4);
 col+=vec3(.77,.38,.032)*exp(-angle*24.);
 col=col/(1.+.47*col);
 col=mix(col,vec3(1.68,1.48,.91),1.-smoothstep(.036,.038,angle));
 COLOR=col;
 }
}