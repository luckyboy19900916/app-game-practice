#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec3 aPosition;
layout(location=1) in vec2 aUV;
layout(location=2) in vec3 aNormal;
uniform int uKind;
out vec2 vUV;out vec3 vWorld;out vec3 vNormal;
void main(){vUV=aUV;vWorld=aPosition;vNormal=aNormal;
 if(uKind==2){gl_Position=vec4(aPosition.x/390.0*2.0-1.0,1.0-aPosition.y/220.0*2.0,0.,1.);}
 else{float d=aPosition.z;float x=195.0+325.0*aPosition.x/d,y=16.0+325.0*(.573-aPosition.y)/d;gl_Position=vec4((x/390.0*2.0-1.0)*d,(1.0-y/220.0*2.0)*d,(d-1.35)*.45*d,d);}
}
