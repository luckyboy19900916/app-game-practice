shader_type spatial;
render_mode unshaded, blend_mix, cull_disabled, depth_draw_never, shadows_disabled;
uniform bool reduced = false;
varying vec4 state;
varying float variation;
void vertex(){
	state=INSTANCE_CUSTOM;
	variation=fract(float(INSTANCE_ID)*.61803);
	float pop=state.x*(1.0+.13*sin(state.z*3.14159));
	VERTEX.xz*=max(.001,pop);
}
float seg(vec2 p,vec2 a,vec2 b){
	vec2 q=b-a; return length(p-a-q*clamp(dot(p-a,q)/dot(q,q),0.,1.));
}
void fragment(){
	vec2 q=(UV-.5)*2.;
	float r=length(q);
	float phi=atan(q.x,q.y);
	float sector=mod(phi+0.523599,1.047198)-.523599;
	vec2 p=vec2(abs(sin(sector))*r,cos(sector)*r);
	float backbone=seg(p,vec2(0.),vec2(0.,.80));
	float small=seg(p,vec2(0.,.30),vec2(.164,.48));
	float forked=seg(p,vec2(0.,.50),vec2(.245,.76));
	float spike=seg(p,vec2(.145,.62),vec2(.241,.63));
	float d=min(min(backbone,small),min(forked,spike));
	float filigree=1.-smoothstep(.018,.035,d);
	float crystal=max(1.-smoothstep(.023,.056,seg(p,vec2(0.,.68),vec2(0.,.90))),exp(-r*r*42.));
	float lumen=1.-smoothstep(.036,.083,d);
	float haze=exp(-r*r*5.8)*smoothstep(.02,.18,state.x);
	float pulse= reduced?0.:.08*sin(TIME*2.4+variation*6.28);
	float warmth=state.y;
	vec3 silver=vec3(.43,.80,1.10);
	vec3 gold=vec3(1.65,.94,.33);
	vec3 color=mix(silver,gold,warmth)*(1.+pulse);
	ALBEDO=color*(.85+.28*filigree);
	EMISSION=color*(lumen*.41+crystal*(.76+warmth*.72)+haze*.16+state.z*.55);
	ALPHA=clamp((filigree*.85+lumen*.22+crystal*.95+haze*(.20+.26*warmth))*state.w,0.,1.);
	if (ALPHA<.003) discard;
}
