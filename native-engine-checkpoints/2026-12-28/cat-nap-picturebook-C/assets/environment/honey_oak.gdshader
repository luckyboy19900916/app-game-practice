shader_type spatial;
render_mode cull_disabled,diffuse_burley,specular_schlick_ggx;
varying vec3 wp;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return .62*n(p)+.27*n(p*2.11+5.2)+.11*n(p*4.17+17.);}
void vertex(){wp=(MODEL_MATRIX*vec4(VERTEX,1)).xyz;}
void fragment(){
 // A warm, softly varied wide-board oak; grain follows each stave, not
 // high-frequency checker noise. Seams are shallow, never black strips.
 vec2 p=wp.xz;
 float u=(p.y+30.)/.70;
 float row=floor(u),across=fract(u);
 float v=(p.x+30.)/3.45+h(vec2(row,3.2))*5.3;
 float piece=floor(v),along=fract(v);
 float rnd=h(vec2(row,piece));
 float warp=.09*(2.*fb(vec2(across*3.3,p.x*.75+row))-1.);
 float broad=n(vec2((across+warp)*6.1,p.x*.53+row*9.6));
 float grain=n(vec2((across+warp)*24.,p.x*1.15+row*11.6));
 float ridge=.5+.5*sin((across+warp)*54.+broad*4.3);
 float pore=n(vec2(across*110.,p.x*13.0+row*5.));
 vec3 wood=mix(vec3(.267,.164,.097),vec3(.404,.280,.174),.22+.67*rnd);
 wood*=.885+.120*broad+.071*grain+.022*pore+.019*ridge;
 vec2 k=vec2(across-(.22+.56*h(vec2(row,piece+31.))),along-(.24+.52*h(vec2(piece+3.,row+7.))));
 float d=length(k*vec2(3.3,8.));
 float knot=(1.-smoothstep(.20,.64,d))*step(.78,rnd);
 wood*=1.-knot*.12*(.65+.35*sin(d*34.+broad*4.));
 float lx=min(across,1.-across);
 float lz=min(along,1.-along);
 float seam=max(1.-smoothstep(.004,.014,lx),1.-smoothstep(.0016,.0054,lz));
 wood=mix(wood,vec3(.204,.135,.081),seam*.41);
 float bevel=(smoothstep(.008,.019,lx)*(1.-smoothstep(.025,.043,lx)));
 wood+=vec3(.030,.018,.010)*bevel*.18;
 float foot=max(length(dFdx(p)),length(dFdy(p)));
 float close=1.-smoothstep(.006,.036,foot);
 float micro=(.006*grain+.003*ridge+.0015*pore)*close-.006*seam;
 vec2 g=vec2(dFdx(micro),dFdy(micro));
 NORMAL=normalize(NORMAL+vec3(g.x,-g.y,0.)*1.9);
 ALBEDO=wood;ROUGHNESS=.79+.09*broad;METALLIC=0.;SPECULAR=.13;
}


