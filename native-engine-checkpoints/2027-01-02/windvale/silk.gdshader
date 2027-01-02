shader_type spatial;
render_mode cull_disabled,unshaded;

float band(float d,float r){
 float aa=clamp(fwidth(d)*.49,.001,.08);
 return 1.-smoothstep(r-aa,r+aa,abs(d));
}
void fragment(){
 float layer=step(1.5,UV.x);
 float x=UV.x-layer*2.;
 float y=UV.y;
 float t=(1.-y)*mix(8.45,7.75,layer);
 float k=abs(x-.5);
 vec3 edge=vec3(1.,.82,.47);
 vec3 gold=vec3(1.,.49,.065);
 vec3 vermilion=mix(vec3(.79,.017,.006),vec3(.94,.054,.008),smoothstep(.12,.92,y));
 vec3 ink=mix(vermilion,vec3(.43,.009,.005),.39*layer);
 // Woven binding, double pinstripe and a diamond cut-out in a rising sun.
 float binding=band(.5-k,.079);
 float thread=band(.5-k-.105,.014);
 ink=mix(ink,gold,thread);
 ink=mix(ink,edge,max(binding,band(t,.094)));
 float chevrons=max(band(t-.27-.43*k,.058),band(t-1.19-.43*k,.055));
 ink=mix(ink,edge,chevrons);
 float diamond=k+abs(t-.782)*.74;
 float emblem=band(diamond-.205,.060);
 emblem=max(emblem,band(length(vec2(x-.5,t-.782)),.066));
 ink=mix(ink,edge,emblem);
 ink=mix(ink,gold,band(t-1.46-.43*k,.025));
 float spark=band(k+abs(t-1.83)*.65,.105);
 ink=mix(ink,gold,spark);
 vec3 n=normalize(NORMAL);
 float tilt=abs(dot(n,normalize(vec3(.49,.68,.53))));
 float shade=.62+.47*tilt;
 float rim=pow(1.-abs(dot(n,VIEW)),3.);
 float light=smoothstep(.02,.33,y);
 ALBEDO=ink*shade*(.62+.38*light)+vec3(.18,.067,.02)*rim;
}