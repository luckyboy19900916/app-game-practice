shader_type spatial;
render_mode cull_disabled;
uniform sampler2D grain : repeat_enable, filter_linear_mipmap;
varying vec3 world;
varying vec3 ground_n;

void vertex() {
 world=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
 ground_n=NORMAL;
}
vec4 field(vec2 p){return texture(grain,p/256.);}
float band(float a,float b,float x){return 1.-smoothstep(a,b,x);}

void fragment(){
 vec2 p=world.xz+vec2(.21,.39)*world.y;
 vec2 lane=UV;
 vec4 slope=field(p*.14);
 vec4 patchy=field(p*.87);
 vec4 leaf=field(p*5.72);
 vec4 rough=field(p*24.7);
 vec4 sand=field(p*98.);
 float m=slope.r*.47+patchy.g*.32+leaf.r*.21;
 float noise=.45*leaf.g+.37*rough.r+.18*sand.g-.5;
 // Dappled meadow, washed shoreline and exposed strata on steeper slopes.
 vec3 field_col=mix(vec3(.044,.111,.048),vec3(.264,.345,.069),smoothstep(.12,.93,m));
 field_col=mix(field_col,vec3(.41,.326,.095),smoothstep(.47,.84,slope.b*.61+patchy.a*.39)*.64);
 vec3 rock=mix(vec3(.082,.097,.113),vec3(.354,.321,.256),patchy.r*.58+leaf.b*.42);
 float cliff=band(.54,.87,ground_n.y+noise*.24);
 vec3 base=mix(field_col,rock,cliff);
 base=mix(rock*vec3(1.19,1.06,.87),base,smoothstep(.11,.89,world.y+noise*.26));
 // Edge bleed at three scales, clay shoulders, worn centre grass and twin wheel lines.
 float side=abs(lane.x);
 float edge=side+(m-.5)*.61+noise*.27;
 float trail=band(2.18,2.72,edge);
 vec4 brushed=field(lane*vec2(7.2,.67));
 float slip=.061*sin(lane.y*.34)+.04*sin(lane.y*.73)+.028*(brushed.y-.5);
 float x=abs(lane.x+slip);
 float rut=x-.883-.046*sin(lane.y*.58);
 float wheel=band(.072,.32,abs(rut)+noise*.077);
 float border=band(.012,.077,abs(abs(rut)-.199)+noise*.035);
 float sweep=band(.57,1.93,x);
 float centre=band(.07,.55,x+noise*.15)*smoothstep(.45,.75,patchy.g*.36+slope.g*.64);
 vec3 soil=mix(vec3(.29,.131,.052),vec3(.625,.369,.166),.62+.23*(patchy.b-.5)+noise*.41);
 soil*=.87+.22*sweep+.22*wheel-.136*border+(.15*brushed.x-.078)*(1.+wheel);
 soil=mix(soil,vec3(.362,.292,.097),centre*.57);
 soil*=.93+.14*sand.y+.11*(rough.z-.52);
 vec4 scuff=field(lane*vec2(39.,2.73));
 float drag=band(.135,.27,abs(rut))*smoothstep(.39,.65,brushed.a);
 float streak=(scuff.r-.5)*drag;
 soil*=.97+.33*streak+.09*(rough.a-.5);
 soil*=mix(vec3(1.),vec3(.83,.68,.56),smoothstep(.62,.9,m+.11*scuff.g));
 float pebble=smoothstep(.792,.923,rough.w)*band(9.,24.,length(CAMERA_POSITION_WORLD-world));
 soil=mix(soil,mix(vec3(.161,.077,.056),vec3(.86,.602,.34),sand.r),pebble*.66);
 float mud=band(2.53,3.05,edge)*smoothstep(1.78,2.57,edge);
 base=mix(base,soil*.79,mud*patchy.b*.74);
 base=mix(base,soil,trail);
 // Broken bands of light across both track and hillside, independent of cascades.
 float shade=smoothstep(.24,.79,field(p*.082+vec2(.046*TIME,.003*TIME)).a);
 ALBEDO=base*(.86+.19*shade+.42*noise);
 vec2 grit=(sand.rg-.5)*.13+(rough.gb-.5)*.17;
 grit.x+=clamp(rut*4.,-.9,.9)*wheel*.125*trail*sign(lane.x);
 NORMAL=normalize(mat3(VIEW_MATRIX)*(ground_n+vec3(grit.x,0.,grit.y)));
 SPECULAR=.19;
 ROUGHNESS=.95-.113*wheel*trail;
}

