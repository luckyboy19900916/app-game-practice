shader_type spatial;
render_mode unshaded,cull_disabled,blend_mix,depth_draw_never,shadows_disabled;
uniform vec4 cool:source_color=vec4(.48,.80,.95,1.);
void fragment(){
	vec2 uv=UV;
	float s=fract(uv.x*.80-uv.y*.52+.12);
	float band=smoothstep(.19,.26,s)*(1.-smoothstep(.40,.47,s));
	float faint=smoothstep(.54,.59,s)*(1.-smoothstep(.63,.70,s));
	float edge=1.-smoothstep(.008,.048,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
	float fresnel=pow(1.-abs(dot(normalize(NORMAL),normalize(VIEW))),2.6);
	// Keep the doll's eyes visible through every pane: reflection is restrained,
	// with thin incident glints instead of an opaque blue screen.
	ALBEDO=mix(cool.rgb,vec3(.87,.95,1.),.24*fresnel+.14*band);
	ALPHA=.025+.034*band+.020*faint+.055*edge+.032*fresnel;
}
