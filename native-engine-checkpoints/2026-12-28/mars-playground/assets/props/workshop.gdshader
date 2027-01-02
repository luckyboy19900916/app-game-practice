shader_type spatial;
render_mode cull_disabled,diffuse_burley,specular_schlick_ggx;
uniform vec4 tint:source_color=vec4(.58,.20,.12,1.);
uniform int kind=0;
varying vec3 local_pos;
void vertex(){local_pos=VERTEX;}
float h(vec2 p){return fract(sin(dot(p,vec2(51.71,91.9)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void fragment(){
 vec2 q=UV;
 float broad=n(q*vec2(8.,4.));
 vec3 col=tint.rgb;float surface_specular=.31;
 if(kind==0){ // oxide painted steel, old but smooth to hold
	float finish=.82+.19*n(q*vec2(81.,4.))+.075*n(q*vec2(190.,51.));
	float scratch=pow(.5+.5*sin(q.x*220.+n(q*8.)*12.),15.)*.13;
	col*=finish-.10*scratch;ROUGHNESS=.53+.18*broad;METALLIC=.49;
 }else if(kind==1){ // fine longitudinal wood with warm strand variation
	float warp=n(q*vec2(13.,2.8));
	float grain=.5+.5*sin(q.x*95.+13.*warp+1.5*sin(q.y*6.));
	float fibers=pow(grain,7.)+.35*pow(.5+.5*sin(q.x*250.+17.*warp),6.);
	float shade=.85+.16*broad-.17*fibers;
	col*=shade;ROUGHNESS=.80+.10*broad;METALLIC=0.;
 }else if(kind==2){ // supple toy cloth, almost felt
	float weave=.5+.5*sin(q.x*325.)*sin(q.y*247.);
	col*=.88+.13*broad+.065*weave;ROUGHNESS=.94;METALLIC=0.;
 }else if(kind==3){ // old honey-copper slide: little specular glare near the lamp
	// UV.y follows the actual sliding arc. More patina remains at the top;
	// gentle lengthwise wear catches the warm key without a white plaque.
	float run=smoothstep(.01,.90,q.y);
	float brush=.84+.12*n(q*vec2(90.,3.))+.055*n(q*vec2(225.,35.));
	float wear=.96+.04*sin(q.x*70.+n(q*vec2(19.,5.))*3.);
	col*=brush*wear*mix(.64,.93,run);ROUGHNESS=.63+.14*broad;METALLIC=.24;surface_specular=.15;
 }else if(kind==4){ // sand, not a perfect sphere
	float drift=.64*n(local_pos.xz*12.+local_pos.y*4.)+.26*n(local_pos.xz*28.)+.10*n(local_pos.xz*110.);
	col*=.75+.38*drift;ROUGHNESS=.98;METALLIC=0.;
 }else{ // warm padded leather
	col*=.86+.16*broad+.06*n(q*vec2(160.,170.));ROUGHNESS=.64+.09*broad;METALLIC=.03;
 }
 ALBEDO=col;SPECULAR=surface_specular;EMISSION=col*.025;
}
