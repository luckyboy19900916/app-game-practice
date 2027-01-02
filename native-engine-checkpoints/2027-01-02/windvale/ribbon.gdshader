shader_type spatial;
render_mode cull_disabled,unshaded;
void fragment(){
 float t=UV.y;
 float hem=min(UV.x,1.-UV.x);
 vec3 red=vec3(.79,.031,.008);
 vec3 saffron=vec3(1.,.56,.055);
 vec3 gold=vec3(.99,.82,.46);
 vec3 base=mix(red,saffron,smoothstep(.5,1.,t));
 if(hem<.115||mod(t+.025,.235)<.028)base=gold;
 ALBEDO=base*(.82+.18*sin(t*20.-TIME*4.));
}