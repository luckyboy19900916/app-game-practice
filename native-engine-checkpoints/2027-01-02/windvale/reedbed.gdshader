shader_type spatial;
render_mode cull_disabled,world_vertex_coords,diffuse_lambert;
uniform float age;
uniform sampler2D grit : repeat_enable,filter_linear_mipmap;
varying vec3 base;
varying vec3 norm;
varying vec3 spot;
varying float kind;

vec4 sand(vec2 uv){return texture(grit,uv/128.);}
void vertex(){
	vec3 root=MODEL_MATRIX[3].xyz;
	norm=normalize(NORMAL);
	vec3 q=VERTEX;
	float tide=sin(.61*age+root.x*2.+root.z*1.66);
	float air=sin(age*2.08-.81*root.x-.44*root.z)+.44*cos(age*3.29+root.z*1.39);
	kind=UV.x;
	float h=max(0.,q.y-root.y);
	if(kind>.5 && kind<1.5){
		q.xz+=h*h*vec2(.106,.039)*air;
		q.x+=h*.021*sin(5.7*q.z+age*3.1);
	}
	if(kind>1.5 && kind<2.5){
		q.y+=.014*tide+.017*(q.z-root.z)*sin(1.7*age+root.x);
	}
	if(kind>3.5 && kind<4.5){
		q.xz+=h*vec2(.19,.103)*sin(2.51*age+q.y*6.4+root.x+root.z);
	}
	spot=q;
	VERTEX=q;
	base=pow(max(COLOR.rgb,vec3(0.)),vec3(2.17));
}

void fragment(){
	vec3 c=base;
	float rough=.83;
	vec3 n=normalize(norm);
	vec3 w=spot;
	if(kind<.5){
		vec2 p=w.xz+vec2(.71,.38)*w.y;
		vec4 bank=sand(p*3.81);
		vec4 chips=sand(p*17.62+bank.xy*.94);
		vec4 mica=sand(p*75.2+chips.zw*1.45);
		vec4 dust=sand(p*217.);
		vec4 fb=bank*.36+chips*.31+mica*.21+dust*.12;
		float lift=w.y+.245*w.x-.132*w.z+.094*bank.g+.029*chips.b+.007*mica.x;
		float vein=abs(fract(lift*3.76+.11*sin(p.x*3.7))-.51);
		float aa=clamp(fwidth(vein),0.,.26);
		float quartz=(1.-smoothstep(.007,.03+aa,vein))*smoothstep(.42,.69,fb.w);
		float fissure=(1.-smoothstep(.004,.017+aa,abs(vein-.072)))*smoothstep(.29,.63,fb.g);
		float grit_mask=fb.z-.51+.133*(dust.r-.55);
		float crush=smoothstep(.74,.92,mica.g*.61+dust.b*.39);
		float wet=1.-smoothstep(.49,.66,w.y+.087*(chips.g-.5));
		c*=.86+grit_mask*.89-.31*fissure+.144*crush;
		c=mix(c,vec3(.513,.49,.34),quartz*.61);
		float moss=smoothstep(.37,.551,fb.x-.48+.41*n.y+.2*(bank.g-.5)+.167*(mica.r-.5));
		vec3 tuft=mix(vec3(.028,.066,.018),vec3(.169,.222,.046),smoothstep(.29,.76,fb.w));
		c=mix(c,tuft,moss*.91);
		c*=1.-.47*wet;
		float line=1.-smoothstep(.0,.028,abs(w.y-.495+.026*(chips.g-.5)));
		c+=vec3(.046,.071,.053)*line;
		n=normalize(n+vec3(mica.xz-.5,0.).xzy*.212+vec3(chips.r-.5,0.,chips.g-.5)*.182);
		rough=mix(.83+.103*moss,.224+.146*fb.r,wet);
	}else if(kind<1.5 || (kind>3.5 && kind<4.5)){
		vec4 leaf=sand(w.xz*5.13+w.y*.76);
		float stripe=sin(w.y*8.37+w.z*3.8+w.x*2.68);
		float dew=1.-smoothstep(.54,.69,w.y);
		c*=.782+.077*stripe+.13*(leaf.b-.52)-.12*dew;
		BACKLIGHT=c*.37;
		EMISSION=c*.047;
		rough=mix(.721,.497,dew);
	}else if(kind>2.5 && kind<3.5){
		// Sand tongues, fine shell and dry wash line.
		vec2 p=w.xz;
		vec4 l=sand(p*1.87);
		vec4 m=sand(p*8.53+l.zw*.78);
		vec4 s=sand(p*36.4+m.xy*.68);
		vec4 grain=sand(p*114.8);
		float fleck=smoothstep(.69,.87,s.r*.7+grain.g*.3);
		float sunken=smoothstep(.157,.83,UV.y+.16*(l.a-.5));
		float band=sin(p.x*13.7+p.y*9.4+4.92*l.r+1.53*m.g);
		float variation=.42*l.g+.27*m.r+.18*s.y+.13*grain.w-.5;
		c=mix(vec3(.473,.352,.191),vec3(.144,.224,.147),sunken*.756);
		c*=.94+.069*band+.94*variation+.174*(grain.r-.5);
		c=mix(c,mix(vec3(.08,.072,.041),vec3(.72,.692,.439),m.y),fleck*.672);
		n=normalize(n+vec3(grain.r-.5,0.,grain.z-.5)*.22+vec3(s.g-.5,0.,s.a-.5)*.176);
		rough=.875;
	}else{
		BACKLIGHT=c*.099;
		rough=.574;
	}
	NORMAL=normalize(mat3(VIEW_MATRIX)*n);
	ALBEDO=c;
	ROUGHNESS=rough;
	SPECULAR=.29;
}
