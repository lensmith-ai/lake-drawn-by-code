// props: the built things (cabin, dock) as triangles from the mesh kit.
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aC;layout(location=3) in vec2 aT;
uniform vec4 uWin;uniform float uCamH,uMir;
out vec3 vN,vW;out vec4 vC;out vec2 vT;out float vZ;
void main(){float Z=aP.z,y=uMir>.5?-aP.y:aP.y;vec2 s=vec2(aP.x/Z,(y-uCamH)/Z);vec2 d=(s-uWin.xy)/uWin.zw;
 vN=aN;vC=aC;vT=aT;vZ=Z;vW=aP;gl_Position=vec4(d*Z,(zDepth(Z)*2.-1.)*Z,Z);}
