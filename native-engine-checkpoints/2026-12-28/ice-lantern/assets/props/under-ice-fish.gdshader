shader_type spatial;
render_mode unshaded, blend_mix, cull_disabled, depth_draw_never, shadows_disabled;
uniform float wake : hint_range(0,1)=0.;
uniform float opacity:hint_range(0,1)=0.;
uniform float phase=0.;
uniform vec3 tint=vec3(.96,.35,.105);
uniform bool reduced=false;
varying vec2 q;
void vertex(){
	q=VERTEX.xz;
	float f=pow(clamp((-.08-VERTEX.z)/.52,0.,1.),1.4);
	VERTEX.x+=sin(phase+VERTEX.z*5.4)*f*(.045+.10*wake)*(reduced?.22:1.);
}
float ellipse(vec2 p,vec2 c,vec2 radius){return (length((p-c)/radius)-1.)*min(radius.x,radius.y);}
float tri_tail(vec2 p){
	float tail=abs(p.x)-max(0.,(-p.y-.22)*.61);
	float notch=max(0.,.19-abs(p.x))*.47-.53-p.y;
	return max(tail,max(.22+p.y,notch));
}
void fragment(){
	vec2 p=q;
	float d=ellipse(p,vec2(0.,.10),vec2(.172,.35));
	float taper=abs(p.x)-mix(.035,.105,clamp((p.y+.31)/.15,0.,1.));
	float stem=max(taper,max(p.y+.12,-.39-p.y));
	float body=min(d,stem);
	float tail=tri_tail(p);
	vec2 side=vec2(abs(p.x),p.y);
	float fin=ellipse(vec2(side.x+.35*side.y,side.y),vec2(.145,-.055),vec2(.107,.14));
	float sd=min(min(body,tail),fin);
	float a=1.-smoothstep(-.004,.018,sd);
	float belly=clamp(exp(-abs(p.x)*9.)*.9,0.,1.);
	float scale_u=side.x*33.;
	float scale_v=p.y*38.+.5*floor(scale_u);
	float scales=(.85+.15*sin(scale_v*3.14159))*smoothstep(.0,.22,-body);
	float mottled=.5+.5*sin(p.x*39.+p.y*9.)*sin(p.y*30.+p.x*17.);
	vec3 glow=mix(tint,vec3(1.,.57,.23),belly*.44);
	glow=mix(glow,tint*.67,scales*.24+(.15*mottled));
	float sidefin=(1.-smoothstep(-.001,.014,min(fin,tail)))*smoothstep(-.015,.02,body);
	glow=mix(glow,tint*.82,sidefin*.66);
	float eye=1.-smoothstep(.021,.032,length(vec2(side.x-.089,p.y-.321)));
	float eye_shine=1.-smoothstep(.004,.008,length(vec2(side.x-.090,p.y-.329)));
	float tiny_mouth=.25*(1.-smoothstep(.008,.014,abs(p.y-.392)))*(1.-smoothstep(.03,.06,side.x));
	glow=mix(glow,vec3(.035,.052,.072),eye*.85+tiny_mouth);
	glow+=vec3(.68,.84,.88)*eye_shine;
	vec3 frozen=mix(vec3(.018,.061,.114),vec3(.059,.125,.18),belly*.48+scales*.28);
	float caustic=(.86+.14*sin(p.x*21.+p.y*18.+phase*.17));
	vec3 color=mix(frozen,glow*caustic,wake);
	float halo=exp(-max(0.,sd)*26.)*(1.-smoothstep(.49,.72,length(p)));
	ALBEDO=color*.77;
	EMISSION=color*(.23+.35*wake)+tint*halo*.12*wake;
	ALPHA=opacity*clamp(a*(.77+.09*wake)+halo*.13*wake,0.,1.);
	if(ALPHA<.002) discard;
}
