shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
uniform float open_minus : hint_range(0.0,1.0)=0.0;
uniform float open_plus : hint_range(0.0,1.0)=0.0;
uniform vec2 gaze_minus=vec2(0.0);
uniform vec2 gaze_plus=vec2(0.0);
uniform float old_roughness=.895;
uniform float mirror_spec=.48;
varying vec3 authored_head;
varying float face_eligible;
varying vec3 coat_without_lid;
void vertex(){
	// These are original authored coordinates attached to the actual vertices:
	// they are invariant under the same real 21-bone skin and the two lid morphs.
	authored_head=vec3(UV,UV2.x);
	face_eligible=UV2.y;
	coat_without_lid=CUSTOM0.rgb;
}
void fragment(){
	vec3 coat=COLOR.rgb;
	float u=authored_head.x;
	float v=authored_head.y;
	float n=authored_head.z;
	float side=u<0.0?-1.0:1.0;
	float amt=u<0.0?open_minus:open_plus;
	vec2 gaze=u<0.0?gaze_minus:gaze_plus;
	float x=(abs(u)-.101)/.060;
	float old_x=(abs(u)-.101)/.058;
	float line=.004+.012*(1.0-old_x*old_x)+.010*old_x+.0016*side;
	float y=v-line;
	float t=sqrt(max(0.0,1.0-x*x));
	float old_half=.0115*t+.0018;
	float new_half=.0310*t+.0018;
	float ry=abs(y)/max(.0008,old_half);
	float face=smoothstep(.085,.115,n)*smoothstep(.9,.995,face_eligible);
	float local_mask=face*(1.0-smoothstep(.97,1.075,abs(x)));
	float a=smoothstep(.035,.28,amt);
	// Remove original dark painted sleeping line only from the real touched eye.
	// Unrelated markings, mouth, muzzle, fur and nose stay the original PBR.
	float clean_gate=local_mask*(1.0-smoothstep(.020,.032,abs(y)));
	coat=mix(coat,coat_without_lid,a*clean_gate);
	// This fixed source strip is the true continuously skinned inner surface:
	// its physical geometry expands by the same openness used here. The material
	// is on its actual recessed convex corneal vertices; no extra billboard,
	// alpha-cut fake foreground, or iris sphere pasted over original ink.
	float aperture=local_mask*(1.0-smoothstep(.89,1.07,ry))*a;
	vec2 ec=vec2(u-side*.101, y*(1.0+(new_half/old_half-1.0)*amt));
	vec2 eye=ec-gaze;
	float turn=length(eye)/.025;
	float iris=1.0-smoothstep(.88,.995,turn);
	float limbal=smoothstep(.73,.99,turn)*iris;
	float angle=atan(eye.y,eye.x);
	float grain=.94+.06*sin(angle*27.0+turn*11.0)+.032*sin(angle*13.0-turn*22.0);
	vec3 warm=vec3(.49,.241,.071)*grain;
	warm=mix(warm,vec3(.64,.349,.106),smoothstep(.11,.52,turn)*.53);
	warm=mix(warm,vec3(.111,.056,.027),limbal*.9);
	float pupil=1.0-smoothstep(.80,1.02,length(eye/vec2(.011,.027)));
	// Very modest cream corner; mostly amber cat iris and deep real pupil.
	vec3 sclera=mix(vec3(.278,.188,.119),vec3(.583,.448,.295),smoothstep(.70,1.02,abs(x))*.32);
	vec3 cornea=mix(sclera,warm,iris);
	cornea=mix(cornea,vec3(.027,.014,.014),pupil*iris);
	coat=mix(coat,cornea,aperture);
	// Original sleeping-lid pigment eases into a fine, dark anatomical edge
	// following the physically raised upper and lower lip, not a duplicate line.
	float rim=exp(-pow((ry-1.04)/.155,2.0))*local_mask*a;
	float upper=y>=0.?1.0:.53;
	coat=mix(coat,vec3(.088,.044,.037),rim*upper*.78);
	ALBEDO=coat;
	METALLIC=0.0;
	ROUGHNESS=mix(old_roughness,.37,aperture);
	SPECULAR=mix(mirror_spec,.46,aperture);
}
