#version 300 es
precision highp float;
precision highp int;
in vec2 vUV;in vec3 vWorld;in vec3 vNormal;
uniform sampler2D uTexture;
uniform sampler2D uMask;
uniform int uKind;
uniform bool uWet;
uniform float uTime;
uniform vec2 uResolution;
uniform vec4 uWaves[12];
uniform float uPhase[12];
out vec4 frag;
float ss(float a,float b,float x){float s=clamp((x-a)/(b-a),0.0,1.0);return s*s*(3.0-2.0*s);}
float wave(vec2 p){float x=p.x,z=p.y,u=x+.058*sin(5.0*z+2.0*x+uTime*.8),v=z+.047*sin(4.1*x-1.4*z+uTime*.6),h=0.;for(int i=0;i<12;i++){vec4 w=uWaves[i];h+=w.w*sin(w.x*u+w.y*v-w.z*uTime+uPhase[i]);}return h;}
void main(){vec4 a=texture(uTexture,vUV,uKind==2?-.22:-.65);if(a.a<.002)discard;a.rgb=clamp(a.rgb/a.a,0.0,1.0);
 if(uKind==2){frag=a;return;}
 vec3 n=normalize(vNormal);a.rgb*=.80+.23*abs(dot(n,vec3(-.35,.86,-.37)));
 if(uKind==1){vec2 uv=vec2(gl_FragCoord.x,uResolution.y-gl_FragCoord.y)/uResolution;float m=texture(uMask,uv).r;a.rgb*=vec3(.52,.64,.73);a.a*=.20*m;}
 else if(uWet){float d=vWorld.y-wave(vWorld.xz),wet=1.0-ss(.0007,.018,d);a.rgb=a.rgb*(1.0-.43*wet)+wet*vec3(3.,5.,6.)/255.0;a.a*=1.0-.47*(1.0-ss(-.003,.0003,d));}
 frag=a;
}
