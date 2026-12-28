shader_type spatial;
render_mode unshaded, cull_disabled, blend_mix, depth_draw_never, shadows_disabled;
uniform int occupied_mask=0;
uniform int goal_mask=0;
uniform int preview_mask=0;
uniform int preview_state=0;
uniform float clock=0.;
uniform bool still_motion=false;
varying vec2 gp;
void vertex(){gp=VERTEX.xz+vec2(2.);}
bool member(int mask,ivec2 c){
	if(c.x<0||c.y<0||c.x>=4||c.y>=4)return false;
	return ((mask >> (c.y*4+c.x)) & 1)!=0;
}
float boundary(int mask,ivec2 c,vec2 f){
	float d=2.;
	if(!member(mask,c+ivec2(-1,0)))d=min(d,f.x);
	if(!member(mask,c+ivec2(1,0)))d=min(d,1.-f.x);
	if(!member(mask,c+ivec2(0,-1)))d=min(d,f.y);
	if(!member(mask,c+ivec2(0,1)))d=min(d,1.-f.y);
	return d;
}
float hash2(vec2 p){return fract(sin(dot(p,vec2(127.17,311.77)))*43758.54);}
void fragment(){
	vec2 p=clamp(gp,vec2(.0001),vec2(3.9999));
	ivec2 c=ivec2(floor(p));vec2 f=fract(p);
	float pulse=still_motion? .5 : .5+.5*sin(clock*2.1);
	float wav=(hash2(floor(p*48.))-.5)*.008;
	vec3 color=vec3(.88,.45,.20);
	float a=0.;
	if(member(occupied_mask,c)){
		float d=boundary(occupied_mask,c,f);
		float soft=(1.-smoothstep(.015,.085,abs(d-.055)+wav))*.045;
		color=vec3(.92,.58,.26);a=.013+soft;
	}
	if(member(goal_mask,c)){
		float d=boundary(goal_mask,c,f);
		// One continuous toasted-copper thread around the whole target shape.
		// At the center of the warm solar highlight the dark stitch remains
		// visible; only the narrow inner gold stitch is dashed.
		float inside=smoothstep(.035,.16,d);
		float edge=1.-smoothstep(.021,.043,abs(d-.062)+wav*.6);
		float st=step(.38,fract((p.x+p.y)*6.2+wav*7.));
		float thin=(1.-smoothstep(.006,.020,abs(d-.115)+wav*.7))*st;
		color=mix(vec3(.68,.33,.09),vec3(.93,.55,.16),thin*.78);
		color=mix(color,vec3(.145,.043,.012),edge);
		a=max(a,max(inside*(.19+.030*pulse),max(thin*.57,edge*.94)));
	}
	if(preview_state!=0 && member(preview_mask,c)){
		float d=boundary(preview_mask,c,f);
		float edge=1.-smoothstep(.022,.046,abs(d-.052)+wav*.6);
		float fill=smoothstep(.025,.13,d);
		vec3 tint=preview_state>0?vec3(.25,.50,.26):vec3(.69,.19,.085);
		vec3 dyed=preview_state>0?vec3(.035,.17,.055):vec3(.31,.045,.018);
		float pattern=preview_state>0?1.:.62+.38*step(.40,fract((p.x+p.y)*4.7));
		color=mix(tint,dyed,edge);
		a=max(a,max(fill*.24,edge*.94*pattern));
	}
	if(preview_state<0 && preview_mask==0){
		float d=min(min(p.x,4.-p.x),min(p.y,4.-p.y));
		float outside=1.-smoothstep(.018,.044,abs(d-.060));
		float hint=.42+.58*step(.36,fract((p.x+p.y)*4.));
		color=mix(color,vec3(.32,.052,.019),outside);
		a=max(a,outside*hint*.85);
	}
	ALBEDO=color;
	ALPHA=clamp(a,0.,.95);
}
