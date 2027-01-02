shader_type spatial;
render_mode cull_disabled;
varying vec3 tint;
varying vec3 w;
varying vec3 norm;
varying float sway;
varying vec3 local;
// x encodes free length, y distinguishes stem, blade, crown, bloom and stone.
void vertex(){
 w=MODEL_MATRIX[3].xyz;
 vec3 q=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
 local=VERTEX;
 float pulse=sin(.64*q.x+.53*q.z-2.43*TIME)+.41*sin(.9*q.z-.56*q.x-3.9*TIME);
 float breeze=sin(.33*w.x-.28*w.z-1.64*TIME);
 float j=UV.y;
 sway=UV.x;
 float tree=step(1.6,j)*(1.-step(2.5,j));
 float bend=tree*.043*max(0.,VERTEX.y-.29)*breeze;
 float flick=tree*.009*sway*pulse;
 vec3 wave=vec3(bend+flick,.31*flick,.46*bend);
 wave+=vec3(.159,.012,.046)*(pulse+.53*breeze)*sway*sway*(1.-tree);
 VERTEX+=wave;
 float grass=step(.5,j)*(1.-step(1.5,j));
 norm=normalize(MODEL_NORMAL_MATRIX*NORMAL);
 norm=normalize(mix(norm,vec3(0.,1.,0.),grass*.58));
 tint=pow(max(COLOR.rgb,vec3(0.)),vec3(2.17));
 tint*=1.+grass*(.065*pulse+.073*breeze-.17);
 w=q;
}
void fragment(){
 vec3 c=tint;
 float rock=step(3.5,UV.y);
 float pattern=.5+.5*sin(w.x*6.+w.y*4.9)*sin(w.z*8.+w.y*13.);
 c*=.92+.16*pattern;
 float bark=step(1.9,UV.y)*(1.-step(2.1,UV.y))*(1.-step(.04,sway));
 float groove=dot(w.xz,vec2(38.1,51.9))+w.y*2.+sin(w.y*5.+w.x*5.)*.83;
 float ridge=.5+.5*cos(groove+.37*cos(2.29*groove));
 c*=1.+bark*(.39*ridge-.16+.07*sin(19.*w.y+groove*.07));
 float veins=.5+.5*sin(w.x*14.1+w.z*13.2+sin(w.y*12.+w.z*9.));
 float grain=sin(dot(w,vec3(11.,25.,31.))+sin(44.*w.y))*cos(dot(w,vec3(-13.,28.,26.))+veins*3.7);
 float moss=1.-smoothstep(.014,.151,local.y+.085*(veins-.5)+.036*grain);
 vec3 lichen=mix(vec3(.055,.119,.032),vec3(.244,.358,.07),ridge*.39+.61*veins);
 c=mix(c,lichen,bark*smoothstep(.21,.74,moss+.19*grain+.136*ridge));
 c=mix(c,vec3(.23,.246,.112),bark*.33*smoothstep(.59,.91,grain*.64+.46*veins-.55*local.y));
 float leaves=step(1.9,UV.y)*(1.-step(2.1,UV.y))*step(.05,sway);
 float gap=.5+.5*sin(dot(w,vec3(3.79,2.56,-4.93))+.29*sin(TIME+w.z));
 float spots=smoothstep(.48,.94,.44*gap+.43*pattern+.15*veins);
 c*=1.+leaves*(.47*spots-.11+.06*grain);
 c*=1.+rock*.109*sin(w.x*33.-w.y*66.+2.*sin(w.z*8.));
 NORMAL=normalize(mat3(VIEW_MATRIX)*norm);
 ALBEDO=c;
 BACKLIGHT=c*(.11+.34*sway)*(1.-rock);
 EMISSION=c*(.042+.085*sway)*(1.-rock);
 ROUGHNESS=.918;
 SPECULAR=.16;
}



