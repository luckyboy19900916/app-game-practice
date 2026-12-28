shader_type spatial;
render_mode unshaded, blend_mix, cull_disabled, depth_draw_never, shadows_disabled;
uniform bool fill_surface=false;
uniform bool heart=false;
uniform float settled : hint_range(0,1) = 0.;
uniform float brightness : hint_range(0,1) = 1.;
uniform float active : hint_range(0,1) = 0.;
uniform float glow_strength:hint_range(0,2)=1.;
uniform bool reduced=false;
varying vec2 world_xz;
void vertex(){world_xz=(MODEL_MATRIX*vec4(VERTEX,1.)).xz;}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void fragment(){
	float wav=reduced?1.:.95+.05*sin(TIME*1.65+UV.x*6.);
	float fra=clamp(.53+.53*noise(world_xz*12.)+.12*noise(world_xz*39.),0.,1.);
	if(fill_surface){
		float edge=smoothstep(.06,.96,UV.y);
		if(heart){
			// Light trapped in translucent ice: large warm faults under a cooler
			// core of clear ice, not a flat heart-colored decal.
			vec2 drift=vec2(noise(world_xz*2.4+vec2(4.7,-2.1)),
				noise(world_xz*2.4+vec2(-6.3,7.7)))-.5;
			vec2 grain=world_xz+drift*.40;
			float clouds=.62*noise(grain*3.4)+.26*noise(grain*7.7)+.12*noise(grain*18.5);
			float bands=sin(grain.x*13.4+grain.y*7.6+2.7*noise(grain*5.2));
			float fissures=pow(.5+.5*bands,10.)*smoothstep(.48,.84,clouds);
			float radial=.22+.78*pow(edge,1.80);
			float warm_field=radial*(.48+.52*smoothstep(.25,.79,clouds));
			float lit_rim=pow(edge,3.6)*(.31+.69*clouds);
			vec3 embers=vec3(.57,.059,.028);
			vec3 orange=vec3(1.18,.236,.046);
			vec3 retained_heat=mix(embers,orange,clamp(lit_rim+.22*clouds,0.,1.));
			ALBEDO=retained_heat*.80;
			EMISSION=retained_heat*(.22+.54*warm_field)*glow_strength
				+vec3(1.08,.36,.075)*fissures*.30*radial;
			ALPHA=brightness*wav*clamp(.055+warm_field*.47+fissures*.055,0.,.52);
		}else{
			float mask=pow(edge,1.75);
			float gl=(.62+.38*fra)*mask;
			vec3 honey=vec3(.78,.145,.065),apricot=vec3(1.20,.30,.08);
			ALBEDO=mix(honey,apricot,gl)*.82;
			EMISSION=mix(honey,apricot,gl)*(.15+.42*mask)*glow_strength;
			ALPHA=brightness*wav*gl*.10;
		}
	}else{
		float f=abs(UV.y*2.-1.);
		float sharp=exp(-pow(f/.13,2.));
		float rim=exp(-pow(f/.33,2.));
		float skirt=exp(-pow(f/.71,2.))*.68*(1.-smoothstep(.90,1.,f));
		float dots=.56+.44*smoothstep(.18,.55,fract(UV.x*20.));
		float light_value=mix(.35,1.,active);
		float d=mix(dots,1.,active);
		vec3 cool=vec3(.38,.72,1.0), core=vec3(2.30,1.04,.27);
		vec3 c=mix(cool,core,active);
		c=mix(c,vec3(.94,.48,.19),settled);
		ALBEDO=c*(.45+.45*sharp);
		EMISSION=c*(sharp*.85+rim*.29+skirt*.14)*glow_strength*(1.-settled*.48);
		ALPHA=brightness*d*light_value*wav*(sharp*.90+rim*.33+skirt*.26)*fra;
	}
	if(ALPHA<.003) discard;
}
