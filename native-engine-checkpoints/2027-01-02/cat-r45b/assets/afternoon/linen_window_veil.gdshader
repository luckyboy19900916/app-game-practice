shader_type canvas_item;
render_mode unshaded, blend_mix;
uniform float cover : hint_range(0.0,1.0) = 0.0;
uniform sampler2D source_room : source_color, filter_linear, repeat_disable;
uniform bool has_source = false;
uniform vec4 oat : source_color = vec4(0.77,0.69,0.62,1.0);
uniform vec4 apricot : source_color = vec4(0.83,0.73,0.65,1.0);
// A single dim, warm linen gesture. No white flash, moving grain, text,
// lens flare or additional objects. Final contact shadows are genuine 3D.
void fragment(){
	float across=.72*(1.0-UV.x)+.28*UV.y;
	float h=cover*1.4-.20;
	float alpha=smoothstep(-.125,.125,h-across);
	if(cover<=.0001){alpha=0.0;}
	if(cover>=.9999){alpha=1.0;}
	float light=smoothstep(.04,.92,1.0-across);
	vec3 tint=mix(oat.rgb,apricot.rgb,light*.52);
	if(has_source){
		// The real solved room, captured once through the same camera without UI,
		// holds on one side of a gentle window-light edit. No fake foot travel.
		vec3 prev=texture(source_room,UV).rgb;
		float edge=1.0-smoothstep(.028,.15,abs(h-across));
		float gesture=.023*cover+.080*edge;
		tint=mix(prev,apricot.rgb,gesture);
	}
	COLOR=vec4(tint,alpha);
}
