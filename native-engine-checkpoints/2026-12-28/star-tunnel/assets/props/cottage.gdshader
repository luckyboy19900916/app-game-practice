shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
uniform vec4 tint : source_color = vec4(.82,.69,.47,1.);
uniform bool roof=false;
float h(vec2 p){return fract(sin(dot(p,vec2(19.19,127.1)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void fragment(){
	float broad=n(UV*vec2(34.,13.));float speckle=n(UV*vec2(200.,100.));
	vec3 c=tint.rgb*(.88+.16*broad+.065*speckle);
	if(roof){
		float ring=1.-smoothstep(.017,.075,abs(fract(UV.y*8.)-.5));
		float lap=1.-smoothstep(.02,.075,abs(fract(UV.x*36.+floor(UV.y*8.)*.5)-.5));
		c*=.99-ring*.19-lap*.08;
		c=mix(c,tint.rgb*.59,pow(1.-UV.y,2.)*.17);
		ROUGHNESS=.56+.14*broad;
	}else{
		float skirt=1.-smoothstep(.03,.17,UV.y);
		c*=.92+.08*broad-.1*skirt;
		ROUGHNESS=.81+.07*speckle;
	}
	ALBEDO=c;
	METALLIC=0.;
	EMISSION=c*.026;
}
