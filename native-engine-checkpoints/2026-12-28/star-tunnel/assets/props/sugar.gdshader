shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
uniform vec4 tint : source_color = vec4(1.,.53,.18,1.);
uniform float collect_boost : hint_range(0,1)=0.;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void fragment(){
	float rim=pow(.5+.5*sin(UV.y*6.2831853),5.);
	float grain=hash(floor(UV*vec2(120.,64.)));
	vec3 color=tint.rgb*(.85+.15*sin(UV.x*19.)*.12+.10*rim);
	vec3 inside=mix(color,vec3(.98,.80,.51)*tint.rgb,.28*rim);
	float crystals=smoothstep(.91,1.,grain);
	ALBEDO=inside;
	ROUGHNESS=.29+.10*crystals;
	METALLIC=.07;
	SPECULAR=.54;
	EMISSION=inside*(.34+.13*rim+.28*collect_boost)+tint.rgb*.075*crystals;
}
