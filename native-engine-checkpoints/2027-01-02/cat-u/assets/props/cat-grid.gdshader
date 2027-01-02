shader_type spatial;
render_mode unshaded, cull_disabled, blend_mix, depth_draw_never, shadows_disabled;

uniform int occupied_mask=0;
uniform int goal_mask=0;
uniform int preview_mask=0;
uniform int preview_state=0;
uniform int clipped_mask=0;
uniform int badge_corner=-1;
uniform float clock=0.;
uniform bool still_motion=false;
uniform float solved_fade=1.0;

varying vec2 gp;

void vertex() {
	gp=VERTEX.xz+vec2(2.0);
}
bool member(int mask,ivec2 c){
	if(c.x<0||c.y<0||c.x>=4||c.y>=4){return false;}
	return (mask & (1 << (c.y*4+c.x))) != 0;
}
float outside_edge(int mask,ivec2 c,vec2 f){
	float d=2.0;
	if(!member(mask,c+ivec2(-1,0))){d=min(d,f.x);}
	if(!member(mask,c+ivec2(1,0))){d=min(d,1.0-f.x);}
	if(!member(mask,c+ivec2(0,-1))){d=min(d,f.y);}
	if(!member(mask,c+ivec2(0,1))){d=min(d,1.0-f.y);}
	return d;
}
float stroke(float distance_to_line,float half_width,float aa){
	return 1.0-smoothstep(max(0.0,half_width-aa*.5),half_width+aa*.5,abs(distance_to_line));
}
vec4 layer(vec4 under,vec3 rgb,float opacity){
	float a=clamp(opacity,0.0,1.0);
	return vec4(under.rgb*(1.0-a)+rgb*a,under.a*(1.0-a)+a);
}
float seg(vec2 p,vec2 a,vec2 b){
	vec2 ab=b-a;
	return length(p-a-ab*clamp(dot(p-a,ab)/max(dot(ab,ab),.00001),0.0,1.0));
}
float tick_distance(vec2 f){
	return min(seg(f,vec2(.23,.51),vec2(.43,.69)),seg(f,vec2(.43,.69),vec2(.78,.31)));
}
float cross_distance(vec2 f){
	return min(seg(f,vec2(.29,.29),vec2(.71,.71)),seg(f,vec2(.71,.29),vec2(.29,.71)));
}
void fragment(){
	vec2 p=clamp(gp,vec2(.0001),vec2(3.9999));
	ivec2 c=ivec2(floor(p));
	vec2 f=fract(p);
	vec2 fd=fwidth(gp);
	float aa=clamp(max(fd.x,fd.y),.003,.058);
	int index=c.y*4+c.x;
	bool occ=member(occupied_mask,c);
	bool home=member(goal_mask,c);
	bool good=preview_state>0;
	bool bad=preview_state<0;
	int shown=preview_mask != 0 ? preview_mask : clipped_mask;
	bool live=preview_state!=0 && member(shown,c);
	vec3 ink=vec3(.073,.044,.050);
	vec3 linen=vec3(.92,.89,.74);
	vec3 jade=vec3(.49,.91,.82);
	vec3 wine=vec3(.29,.044,.042);
	vec3 rose=vec3(.99,.64,.49);
	vec4 outc=vec4(0.0);
	// Outside the actual grid, leave only the selected detached cloth
	// medallion. A check or cross is readable on the rim instead of under
	// the held animal. It follows sun-grid origin, not mouse overshoot.
	bool off=gp.x<0.0||gp.y<0.0||gp.x>4.0||gp.y>4.0;
	if(off){
		vec2 at=vec2(badge_corner%2==0?-.27:4.27,badge_corner<2?-.27:4.27);
		vec2 q=(gp-at)/.44+vec2(.5);
		float radius=length(gp-at);
		if(preview_state!=0 && badge_corner>=0 && radius<.23+aa){
			outc=layer(outc,ink,1.0-smoothstep(.212-aa,.218+aa,radius));
			outc=layer(outc,linen,1.0-smoothstep(.189-aa,.195+aa,radius));
			outc=layer(outc,good?vec3(.035,.22,.16):wine,1.0-smoothstep(.169-aa,.175+aa,radius));
			float symbol=(good?tick_distance(q):cross_distance(q))*.44;
			outc=layer(outc,ink,stroke(symbol,.038,aa)*.99);
			outc=layer(outc,linen,stroke(symbol,.023,aa)*.99);
		}
	}else{
	// Permanently legible but light seams. A warm linen core is paired
	// with a narrow dark rim: one survives both the sun and the blinds.
	float seam=min(min(f.x,1.0-f.x), min(f.y,1.0-f.y));
	float outer=min(min(p.x,4.0-p.x), min(p.y,4.0-p.y));
	// Quiet stitched dividers, no double white rail. Ink is only strong
	// while carrying a cat; the physical patch and 16 cells do not change.
	float sd=min(seam,outer);
	float atten=occ ? .16 : .64;
	vec3 stitch_ink=vec3(.27,.14,.125);
	// A quiet warm single seam and small corner stitch. No white double rail.
	outc=layer(outc,stitch_ink,stroke(sd,.013,aa)*atten);
	float corner=length(min(f,1.0-f));
	outc=layer(outc,stitch_ink,(1.0-smoothstep(.025-aa*.5,.025+aa*.5,corner))*(occ?.12:.23));
	if(home){
		float d=outside_edge(goal_mask,c,f);
		float dashed=smoothstep(.18,.34,fract((p.x+p.y)*2.4));
		float active_hand=preview_state!=0 ? 1.0 : 0.0;
		outc=layer(outc,vec3(.92,.65,.35),(.13+.045*active_hand)*(1.0-step(1.5,d)));
		outc=layer(outc,vec3(.125,.056,.041),stroke(abs(d-.062),.017+.005*active_hand,aa)*(.82+.12*active_hand)*dashed);
	}
	if(live){
		float d=outside_edge(shown,c,f);
		float ring=abs(d-.065);
		// Correct = a continuous inlaid band and a checkmark. Incorrect =
		// broken border, restrained diagonal hatch, and a crossed stitch.
		// Both states stay distinguishable in a monochrome screenshot.
		float dash=good ? 1.0 : (.17+.83*smoothstep(.29,.42,fract((p.x+p.y)*3.3)));
		float hatch=stroke(abs(fract((f.x+f.y)*4.0)-.5),.075,aa*3.0);
		outc=layer(outc,good?vec3(.18,.63,.49):rose,good?.26:(.10+.24*hatch));
		outc=layer(outc,good?vec3(.028,.113,.105):wine,stroke(ring,.046,aa)*.98*dash);
		outc=layer(outc,good?jade:linen,stroke(ring,.015,aa)*.99*dash);

	}
	if(bad && preview_mask==0){
		// No fully legal footprint, even if a clipped part is still visible.
		float d=abs(outer-.047);
		float dash=smoothstep(.25,.38,fract((p.x+p.y)*3.0));
		outc=layer(outc,wine,stroke(d,.035,aa)*dash*.94);
		outc=layer(outc,rose,stroke(d,.012,aa)*dash*.92);
	}
	}
	ALBEDO=outc.rgb/max(.00001,outc.a);
	ALPHA=outc.a*solved_fade;
}
