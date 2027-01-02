shader_type spatial;
render_mode unshaded,cull_disabled,shadows_disabled;
uniform float energy : hint_range(0,2) = .58;
varying vec3 loc;
void vertex(){loc=VERTEX;}
void fragment(){
 float face=abs(dot(normalize(NORMAL),normalize(VIEW)));
 float f=smoothstep(.10,.94,face);
 // Thick opal heart: the curved shoulder has amber depth, the lit interior
 // looks like a small glowing ember rather than a solid yellow label.
 float hotspot=exp(-dot((loc.xy-vec2(-.062,.066))*vec2(1.0,1.25),(loc.xy-vec2(-.062,.066))*vec2(1.0,1.25))*19.);
 float top=smoothstep(-.17,.16,loc.y);
 vec3 amber=vec3(.86,.183,.040);
 vec3 honey=vec3(1.55,.715,.234);
 vec3 glow=mix(amber,honey,.2+.72*pow(f,.82));
 glow*=.93+.09*top+.10*hotspot*f;
 ALBEDO=glow*energy;
 EMISSION=glow*.10*energy;
}
