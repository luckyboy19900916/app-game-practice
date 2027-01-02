shader_type spatial;
render_mode cull_disabled;
// 0 paint, 1 oak, 2 limestone, 3 limewash, 4 clay, 5 brass, 6 glazing,
// 7 pennant, 8 canvas, 9 vegetation, 10 amber light, 11 chimney steam.
uniform float breeze=0.;
varying float kind;
varying vec3 wood;
varying vec3 point;
varying vec3 plain;

float h(vec2 a){
 vec3 p=fract(vec3(a.xyx)*vec3(.1031,.1030,.0973));
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float grain(vec2 p){
 vec2 k=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(h(k),h(k+vec2(1.,0.)),f.x),mix(h(k+vec2(0.,1.)),h(k+1.),f.x),f.y);
}
void vertex(){
 kind=INSTANCE_CUSTOM.x;
 plain=VERTEX;
 vec3 dims=vec3(length(MODEL_MATRIX[0].xyz),length(MODEL_MATRIX[1].xyz),length(MODEL_MATRIX[2].xyz));
 vec3 q=VERTEX*dims;
 wood=(dims.y>dims.x&&dims.y>dims.z)?q.yxz:(dims.z>dims.x?q.zxy:q);
 if(kind>6.5&&kind<7.5){
  float a=VERTEX.x+.5;
  VERTEX.z+=a*sin(6.*breeze-4.2*a+MODEL_MATRIX[3].x)*.22;
  VERTEX.y+=.155*a*sin(5.2*breeze-5.*a);
 }
 if(kind>7.5&&kind<8.5){
  VERTEX.z+=.052*sin(3.9*breeze+UV.y*6.)*sin(UV.x*3.14159);
 }
 if(kind>8.5&&kind<9.5){
  VERTEX.x+=.081*(VERTEX.y+.5)*sin(breeze*2.76+MODEL_MATRIX[3].z+MODEL_MATRIX[3].x*.68);
 }
 if(kind>10.5&&kind<11.5){
  float age=fract(INSTANCE_CUSTOM.y+.183*breeze);
  VERTEX*=.38*(1.0-smoothstep(.77,1.,age))*(.64+age);
  VERTEX+=vec3(age*age*1.76+.093*sin(age*8.),1.79*age,.23*age);
 }
 point=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
}
void fragment(){
 vec3 col=COLOR.rgb;
 float rough=.82;
 float spec=.29;
 float emission=.052;
 vec2 wall=vec2(point.x+.698*point.z,point.y);
 if(kind>.5&&kind<1.5){
  vec2 p=vec2(wood.x,wood.y+.81*wood.z);
  float a=grain(p*vec2(1.5,7.));
  float line=(p.y+.015*sin(5.*p.x+2.7*a)+.041*a)*236.;
  float scale=1.-smoothstep(1.,4.,fwidth(line));
  col*=.84+.29*a+.063*sin(line)*scale;
  rough=.67;
 }else if(kind>1.5&&kind<3.5){
  float a=grain(wall*3.7),b=grain(wall*27.8);
  float pitted=.76+.31*a+.18*b;
  col*=kind<2.5?pitted:mix(.99,pitted,.61);
  rough=.93;
 }else if(kind>3.5&&kind<4.5){
  vec2 p=vec2(wood.x,wood.z+wood.y);
  col*=.848+.24*grain(p*vec2(4.,7.));
  rough=.72;
 }else if(kind>4.5&&kind<5.5){
  rough=.34;METALLIC=.49;spec=.52;emission=.12;
 }else if(kind>5.5&&kind<6.5){
  rough=.245;spec=.76;
  col*=.65+.6*UV.y+.16*grain(wall*1.1);
  emission=.19;
 }else if(kind>6.5&&kind<8.5){
  emission=.16;
  BACKLIGHT=col*.53;
  if(kind<7.5){
   vec2 s=(UV-vec2(.23,.5))*vec2(2.8,1.);
   float diamond=abs(s.x)+abs(s.y);
   col=mix(col,vec3(1.,.695,.099),1.-smoothstep(.175,.212,diamond));
   col=mix(col,vec3(1.,.84,.43),smoothstep(.401,.439,abs(UV.y-.5)));
  }
  if(kind>7.5){
   float batten=abs(fract(UV.y*10.+.5)-.5);
   float filt=fwidth(UV.y)*10.;
   float band=1.-smoothstep(.025,.066+.14*filt,batten);
   col=mix(col,vec3(.187,.083,.039),band*.76*(1.-smoothstep(.17,.46,filt)));
   float pleat=sin(UV.x*12.566+UV.y*.7);
   col*=.958+.048*pleat+.067*grain(UV*vec2(42.,13.));
   float seam=abs(fract(UV.x*4.+.5)-.5);
   col*=1.-.19*(1.-smoothstep(.006,.036,seam))*(1.-smoothstep(.025,.09,fwidth(UV.x)));
  }
 }else if(kind>9.5&&kind<10.5){
  emission=1.46;rough=.42;
 }else if(kind>10.5&&kind<11.5){
  emission=.22;col*=.81;
 }else if(kind>11.5){
  float radial=atan(plain.z,plain.x);
  float tile=radial*5.093;
  float x=abs(fract(tile)-.5);
  float fine=1.-smoothstep(.14,.57,fwidth(tile));
  col*=.87+.205*grain(vec2(radial*2.5,point.y*4.))+.098*cos(tile*6.283)*fine;
  col*=1.-.391*smoothstep(.423,.492,x)*fine;
  col*=.68+.32*smoothstep(-.51,-.299,plain.y);
 }
 ALBEDO=col;
 EMISSION=col*emission;
 SPECULAR=spec;
 ROUGHNESS=rough;
}
