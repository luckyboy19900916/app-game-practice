shader_type spatial;
render_mode unshaded,depth_draw_always;

uniform float evening=0.;
uniform sampler2D lake_view:filter_linear,repeat_disable;
uniform sampler2D shores:filter_linear,repeat_disable;
uniform sampler2D river_bottom : hint_screen_texture,filter_linear,repeat_disable;
uniform sampler2D floor_depth : hint_depth_texture,filter_nearest,repeat_disable;
varying vec3 wp;

float hash(vec2 p) {
	vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
	q+=dot(q,q.yzx+33.33);
	return fract((q.x+q.y)*q.z);
}
float noise(vec2 p) {
	vec2 i=floor(p),a=fract(p);
	a=a*a*(3.-2.*a);
	return mix(mix(hash(i),hash(i+vec2(1.,0.)),a.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),a.x),a.y);
}
float range_z(vec2 uv,mat4 inverse_projection){
	float depth=texture(floor_depth,uv).r;
	vec4 q=inverse_projection*vec4(uv*2.-1.,depth,1.);
	return -q.z/max(q.w,.00005);
}
// Three interference directions in the cobble plane. The ridges drift
// with different periods so a stationary fish-eye view still has motion.
float light_net(vec2 q,float t){
	vec2 u=q*6.1;
	u+=.71*sin(u.yx*1.38+vec2(1.4,-1.24)*t)+.36*cos(u*2.31-.61*t);
	float f=sin(u.x*1.58+t)+cos(dot(u,vec2(.43,1.56))-.72*t)+.72*cos(dot(u,vec2(-1.3,1.24))+.63*t);
	return .49*(1.-smoothstep(.014,.35,abs(f-.22)))+.17*(1.-smoothstep(.15,.454,abs(f)));
}
void vertex(){wp=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
	vec2 p=wp.xz;
	float t=TIME;
	vec3 to_eye=CAMERA_POSITION_WORLD-wp;
	float dist=length(to_eye);
	vec3 v=to_eye/dist;
	float near=1.-smoothstep(15.,46.,dist);
	// The survey is continuous across both forks. Avoid grid-aligned foam
	// by measuring the exact submersion of opaque geometry in the near field.
	float h=texture(shores,vec2((p.x+96.5)/193.,(32.5-p.y)/761.)).r;
	vec2 u=p*vec2(1.25,3.74)+vec2(.81*p.y,-.97*p.x);
	float swell=noise(u*.32+vec2(-.18,.29)*t);
	float primary=noise(.81*u+vec2(-.52,.77)*t+swell*.71);
	float detail=noise(1.81*u+primary*1.17-vec2(.22,.95)*t);
	float chop=noise(u*vec2(.83,1.42)-.73*t+detail);
	float ripple=sin(dot(p,vec2(8.3,9.4))+2.3*t+5.*chop);
	float slope=(primary-.5)+.39*(detail-.5)+.17*(swell-.5);
	vec2 wave=vec2((chop-.5)*.017+.003*ripple,.041*slope);
	vec2 uv=SCREEN_UV;
	vec2 mirror_uv=vec2(uv.x,1.-uv.y);
	vec3 mirror=texture(lake_view,clamp(mirror_uv+wave,.001,.999)).rgb;
	float grazing=pow(1.-clamp(abs(v.y),0.,1.),3.);
	float deep=smoothstep(.12,1.69,-h+.26*swell-.16*detail);
	vec3 teal=mix(vec3(.072,.463,.34),vec3(.006,.167,.196),deep);
	vec3 sunset=vec3(.098,.064,.061)*evening;
	teal=mix(teal,teal*vec3(.71,.55,.69)+sunset,evening);
	float shallow=0.;
	float shore=0.;
	vec3 c=teal;
	if(near>.001){
		float eye_z=-VERTEX.z;
		float gap=max(0.,range_z(uv,INV_PROJECTION_MATRIX)-eye_z);
		float tilt=abs(v.y)/max(VIEW.z,.02);
		float below=min(gap*tilt,2.7);
		vec2 refract_uv=clamp(uv+vec2(wave.x,-wave.y*.48)*min(1.,gap*.67)*near,.001,.999);
		// Reject the offset when the ray lands on a reed in front of the
		// water. This also prevents the bicycle from bleeding into its edge.
		float intersect=range_z(refract_uv,INV_PROJECTION_MATRIX)-eye_z;
		refract_uv=mix(uv,refract_uv,smoothstep(.01,.32,intersect));
		vec3 floor_color=texture(river_bottom,refract_uv).rgb;
		float ray_length=min(6.,gap/max(VIEW.z,.02));
		vec2 bed=p-v.xz*ray_length+wave*2.31;
		vec3 absorption=exp(-vec3(1.33,.77,.68)*ray_length-vec3(.51,.29,.23)*below);
		float net=(light_net(bed,t)*.76+.46*light_net(bed.yx*1.27,t*.841))*smoothstep(.025,.38,ray_length)*(1.-smoothstep(7.,23.,dist));
		float sand=noise(bed*.83+2.*swell);
		floor_color*=1.04+net*.65;
		floor_color+=vec3(.32,.467,.304)*net*(1.-.66*evening);
		vec3 lagoon=mix(vec3(.138,.546,.373),vec3(.056,.504,.455),sand);
		lagoon=mix(lagoon,teal,smoothstep(.23,1.47,below));
		lagoon=mix(lagoon,lagoon*vec3(.93,.68,.69),evening);
		c=mix(c,mix(lagoon,floor_color,absorption),near);
		shallow=(1.-smoothstep(.03,1.04,below))*near;
		shore=(1.-smoothstep(.012,.26,gap))*near;
		// At grazing incidence the actual bottom ray touches the far edge
		// of the shelf before meeting deep water. Blend its optical thickness
		// across that silhouette using four inland taps of the terrain survey.
		float station=-p.y;
		float centre=8.77*sin((station-17.)*.032)+3.49*cos(station*.057+.14)+10.13*sin(station*.0168+1.33);
		float side=sign(p.x-centre);
		float width=4.51+1.31*sin(station*.247+.62*side)+.739*sin(station*.554+.19)+.24*sin(station*1.32);
		if(side<0.)width+=2.34*(1.-smoothstep(47.,82.,station));
		if(side>0.)width=mix(3.12,width,smoothstep(2.,8.,abs(station-166.)));
		vec2 measure=vec2((p.x+96.5)/193.,(32.5-p.y)/761.);
		vec2 reach=vec2(-side*width/193.,0.);
		float bank_color=0.;
		for(int i=0;i<4;i++){
			float inland=texture(shores,measure+reach*(.24+.16*float(i))).r;
			bank_color+=.25*smoothstep(-1.28,.79,inland+.19*(primary-.5));
		}
		float under_rock=1.-smoothstep(.087,.58,gap);
		float rim=max(under_rock,1.-smoothstep(.086,.56,-h));
		float opacity=max(rim,mix(1.,bank_color,smoothstep(.03,.46,-h)));
		opacity=mix(1.,opacity,1.-smoothstep(.49,.91,abs(v.y)));
		shallow*=opacity;
		c=mix(teal,c,opacity);
		c=mix(floor_color,c,smoothstep(.0,.093,gap));


	}
	float f=(.092+.369*grazing)*(1.-.58*shallow)*(1.-.91*shore);
	// Keep the sky in the reflection but leave colour in the shadows under
	// moored boats, shoreline foliage and the rocky edge.
	c=mix(c,mirror*(.819+.131*detail),f);
	float foam=smoothstep(.55,.84,detail*.56+.44*primary);
	float curl=smoothstep(.71,.96,sin(h*29.+3.3*swell+2.*t+.87*ripple));
	float glint=smoothstep(.735,.934,.47*primary+.18*detail+.35*chop+.053*ripple);
	float sunpath=exp(-4.2*length(v.xz-mix(vec2(.61,.4),vec2(-.25,.85),evening)));
	c+=vec3(.67,.81,.77)*glint*(.43+.63*grazing)*(1.-.73*shallow);
	c+=vec3(.26,.46,.36)*(.12+.72*curl)*foam*shallow*.57;
	float swash=shallow*smoothstep(.31,.72,.31*detail+.38*primary+.31*swell);
	c+=vec3(.079,.116,.074)*swash;
	c+=vec3(.94,1.,.86)*(.077+foam*.29)*shore;
	vec3 gleam=mix(vec3(1.,.84,.55),vec3(1.,.453,.164),evening);
	c+=gleam*sunpath*(.077+glint*2.7+2.*smoothstep(.47,.68,slope));
	ALBEDO=mix(c,c*vec3(1.,.71,.76)+vec3(.093,.034,.018),evening*.72);
}
