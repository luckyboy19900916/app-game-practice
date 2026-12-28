shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
uniform vec4 base_color : source_color = vec4(.34,.56,.53,1.);
uniform float progress : hint_range(0,1)=0.;
float h(vec2 p){return fract(sin(dot(p,vec2(17.21,127.1)))*43758.5453);}
float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void fragment(){
	float r=UV.x;
	float across=abs(UV.y-.5)*2.;
	float gradient=.60+.40*smoothstep(.08,.88,r);
	float enamel=(.88+.13*noise2(UV*vec2(32.,13.))+.035*noise2(UV*vec2(340.,19.)));
	vec3 col=base_color.rgb*gradient*enamel;
	float arc=1.-smoothstep(.005,.012,min(abs(r-.35),min(abs(r-.60),abs(r-.80))));
	float seam=smoothstep(.971,.997,across);
	col*=1.-.35*arc-.33*seam;
	float blade=smoothstep(.33,.41,r)*(1.-smoothstep(.79,.83,r));
	float motif=(1.-smoothstep(.018,.025,abs(across-abs(r-.59)*.57-.09)));
	float outer=smoothstep(.865,.887,r)*(1.-smoothstep(.939,.953,r));
	float weave=fract((UV.y*20.+r*17.)+.1);
	float stripe=step(.52,weave);
	vec3 brass=vec3(.42,.31,.12);
	col=mix(col,mix(brass,brass*.21,stripe),outer*.82);
	float inset=blade*motif;
	col=mix(col,vec3(.22,.45,.39),inset*.78);
	float opal=blade*exp(-pow((across-.145)/.019,2.))*(1.-smoothstep(.66,.75,r));
	ALBEDO=col;
	ROUGHNESS=.53-.13*inset+.08*noise2(UV*vec2(17.,4.));
	METALLIC=.43;
	SPECULAR=.34;
	EMISSION=opal*vec3(.05,.24,.20)*(.17+.83*progress)+col*.06;
}
