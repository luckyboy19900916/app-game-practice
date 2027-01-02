shader_type spatial;
render_mode unshaded,cull_disabled,depth_draw_never;
varying float alpha;
void vertex(){
 float id=INSTANCE_CUSTOM.r;
 float phase=fract(.185*TIME+id);
 float theta=id*31.+TIME*.28;
 vec3 start=MODEL_MATRIX[3].xyz;
 vec3 p=start+vec3(.74*phase*phase+.18*sin(theta)*phase,phase*2.34,.23*phase*cos(theta));
 MODELVIEW_MATRIX=VIEW_MATRIX*mat4(INV_VIEW_MATRIX[0],INV_VIEW_MATRIX[1],INV_VIEW_MATRIX[2],vec4(p,1.));
 VERTEX.xy*=.33+phase*1.28;
 alpha=.234*smoothstep(0.,.157,phase)*(1.-smoothstep(.29,1.,phase));
}
void fragment(){
 vec2 q=UV-vec2(.5);
 float r=length(q)+.029*sin(19.*q.x+TIME*.67)*cos(q.y*23.-TIME*.36);
 ALBEDO=vec3(.92,.84,.69);
 ALPHA=alpha*(1.-smoothstep(.04,.50,r));
}