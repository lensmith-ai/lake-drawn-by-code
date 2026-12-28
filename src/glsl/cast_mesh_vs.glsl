// shadows of the built things: every corner slid along the light down to the ground pad.
layout(location=0) in vec3 aP;
uniform vec4 uWin;uniform float uCamH,uPad;uniform vec3 uL;
out vec2 vQ;out float vZ;
void main(){vec3 p=aP;float t=min(max(p.y-uPad,0.)/max(uL.y,.08),16.);p.xz-=uL.xz*t;p.y=min(p.y,uPad);
 float Z=max(p.z,.1);vec2 s=vec2(p.x/Z,(p.y-uCamH)/Z);vQ=vec2(0);vZ=Z;gl_Position=vec4((s-uWin.xy)/uWin.zw*Z,0,Z);}
