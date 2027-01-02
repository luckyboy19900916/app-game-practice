shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
float h(vec2 p){return fract(sin(dot(p,vec2(11.7,91.9)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void fragment(){
 float u=UV.x,v=UV.y;
 float grain=.91+.13*n(vec2(u*165.,v*12.))+.035*n(UV*250.);
 float pad=1.-smoothstep(.76,.95,v);
 float seam=(1.-smoothstep(.012,.035,min(abs(v-.22),abs(v-.58))))*.54;
 float rib=(1.-smoothstep(.013,.031,abs(fract(u*12.)-.5)))*smoothstep(.16,.32,v)*(1.-smoothstep(.55,.66,v));
 float badge=smoothstep(.7,.74,v)*(1.-smoothstep(.84,.85,v));
 vec3 base=mix(vec3(.15,.21,.20),vec3(.23,.26,.23),pad);
 base*=grain*(1.-.37*seam-.28*rib);
 base=mix(base,vec3(.28,.24,.14),badge*.45);
 ALBEDO=base;
 ROUGHNESS=.56+.10*n(UV*vec2(150.,6.));
 METALLIC=.38;
 SPECULAR=.36;
 EMISSION=base*.044;
}
