shader_type spatial;
render_mode cull_disabled,diffuse_burley,specular_schlick_ggx;
uniform vec4 tint:source_color=vec4(.6,.4,.2,1.);
uniform int kind=0;
varying vec3 lp;
void vertex(){lp=VERTEX;}
float h(vec2 x){return fract(sin(dot(x,vec2(54.31,189.76)))*43758.545);}
float n(vec2 x){vec2 f=fract(x),i=floor(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void fragment(){
	vec2 q=UV;vec3 c=tint.rgb;float rough=.78;float spec=.25;
	float broad=n(q*vec2(8.,6.));
	if(kind==0){ // unbleached linen and felt
		float woven=sin(q.x*360.)*sin(q.y*255.);
		c*=.88+.14*broad+.04*woven;rough=.93;spec=.12;
	}else if(kind==1){ // honey-brown finished wood
		float warp=n(q*vec2(7.,4.));
		float grain=pow(.5+.5*sin(q.x*155.+warp*11.+q.y*2.7),8.);
		c*=.90+.13*broad-.16*grain;rough=.62;spec=.25;
	}else if(kind==2){ // split-rattan alternating over-under wicker
		float band=.5+.5*sin(q.y*143.);
		float weave=.5+.5*sin(q.x*233.+PI*step(.5,fract(q.y*23.)));
		c*=.74+.16*band+.17*weave+.07*broad;rough=.85;spec=.16;
	}else if(kind==3){ // pottery and vitreous rim
		c*=.92+.12*broad+.028*n(q*95.);rough=.32+.14*broad;spec=.40;
	}else if(kind==4){ // wool winding, convincing filaments at grazing view
		float warp=sin(q.y*14.+q.x*11.)*.14;
		float wrapped=pow(.5+.5*sin((q.x+warp)*220.+q.y*75.),9.);
		c*=.97+.07*broad-.18*wrapped;rough=.96;spec=.12;
	}else if(kind==5){ // corrugated Kraft paper
		c*=.87+.13*broad+.026*sin(q.x*330.);rough=.96;spec=.10;
	}else if(kind==6){ // pliant leaves with central vein and side veins
		float f=abs(q.x-.5);float vein=1.-smoothstep(.008,.023,f);
		float veins=pow(.5+.5*cos((q.y+f*.5)*165.),12.)*smoothstep(.04,.12,f);
		c*=.80+.21*broad+.11*vein+.065*veins;rough=.73;spec=.20;
	}else if(kind==7){ // water surface; gentle concentric tactile gloss
		float band=.5+.5*sin(length(q-.5)*64.+n(q*5.)*1.6);
		c*=.92+.085*band+.07*broad;rough=.22;spec=.34;
	}else{ // sisal rope wound over trunk
		float strand=sin(q.y*365.+q.x*17.);
		float twist=sin(q.x*290.+q.y*80.);
		c*=.79+.12*strand+.06*twist+.08*broad;rough=.92;spec=.12;
	}
	ALBEDO=c;ROUGHNESS=rough;SPECULAR=spec;
}
