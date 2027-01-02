shader_type spatial;
render_mode unshaded,cull_disabled,depth_draw_never;
void fragment(){
 float d=abs(UV.x);
 float grip=abs(fract(UV.y*7.5+.276*d+.463*step(0.,UV.x))-.5);
 float groove=(1.-smoothstep(.137,.25,grip))*(1.-smoothstep(.58,.96,d));
 float ribs=1.-smoothstep(.055,.194,abs(d-.663));
 ALBEDO=vec3(.094,.039,.012);
 ALPHA=COLOR.a*(.157*groove+.21*ribs+.066*(1.-smoothstep(.36,.96,d)));
}
