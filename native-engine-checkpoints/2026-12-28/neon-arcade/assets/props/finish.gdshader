shader_type spatial;
render_mode cull_disabled,diffuse_burley,specular_schlick_ggx;
uniform vec4 tint:source_color=vec4(.5,.3,.6,1.);
uniform int kind=0;
uniform float glow=0.;
varying vec3 p;
void vertex(){p=VERTEX;}
float h(vec2 q){return fract(sin(dot(q,vec2(51.73,187.39)))*43758.545);}
float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void fragment(){
	vec2 q=UV;vec3 c=tint.rgb;
	float soft=n(q*vec2(8.,6.));float fine=n(q*vec2(140.,90.));
	float rough=.49;float metal=.22;float sp=.37;
	if(kind==0){ // baked powder-coat enamel
		c*=.90+.12*soft+.025*fine;rough=.40+.09*soft;metal=.26;
	}else if(kind==1){ // brushed steel mechanical links
		float brush=.5+.5*sin(q.x*650.+n(q*vec2(20.,7.))*10.);
		c*=.88+.10*soft+.065*brush;rough=.31+.16*soft;metal=.73;sp=.5;
	}else if(kind==2){ // plush with embroidered cloth fibers
		float fleece=n(q*160.)*.50+n(q*330.)*.50;
		c*=.88+.15*soft+.11*fleece;rough=.94;metal=0.;sp=.19;
	}else if(kind==3){ // low-gloss painted plastic
		c*=.92+.08*soft;rough=.50;metal=.03;sp=.26;
	}else if(kind==4){ // felt collector's shelf
		c*=.88+.13*soft+.07*n(p.xz*95.);rough=.95;metal=0.;sp=.12;
	}else if(kind==5){ // luminous protected acrylic
		c*=.94+.05*soft;rough=.38;metal=.08;sp=.28;
	}else{ // corrugated friendly shelter
		c*=.88+.13*soft+.035*sin(q.x*280.);rough=.92;metal=0.;sp=.13;
	}
	ALBEDO=c;ROUGHNESS=rough;METALLIC=metal;SPECULAR=sp;EMISSION=c*glow;
}
