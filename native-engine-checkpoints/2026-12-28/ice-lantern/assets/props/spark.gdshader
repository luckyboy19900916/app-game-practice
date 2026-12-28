shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled;
varying vec4 info;
void vertex(){info=INSTANCE_CUSTOM;}
void fragment(){
	vec2 p=(UV-.5)*2.;
	float r=length(p);
	float core=exp(-r*r*13.);
	float twinkle=exp(-abs(p.x)*16.-abs(p.y)*3.)+exp(-abs(p.y)*16.-abs(p.x)*3.);
	float halo=exp(-r*r*4.5)*(1.-smoothstep(.65,1.,r));
	vec3 c=mix(vec3(.68,.88,1.12),vec3(1.9,1.13,.39),info.y);
	ALBEDO=c*(.52+.4*core);
	EMISSION=c*(core*.85+twinkle*.37+halo*.17);
	ALPHA=info.x*clamp(core+.37*twinkle+.19*halo,0.,1.);
	if(ALPHA<.003) discard;
}
