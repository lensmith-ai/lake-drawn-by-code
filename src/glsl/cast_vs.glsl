// cast: the shadows of near trees and stones, laid on the ground away from the one light (from the second beauty step on).
// Contract: in = the same placement rule as scatter and the light direction; out = a soft mask on visible ground only.
uniform vec4 uWin,uGrid;uniform float uCamH,uFirst,uLayer;uniform int uRule;uniform vec2 uCols;uniform vec3 uL;
out vec2 vQ;out float vZ;
void main(){
 int cols=int(uCols.x),id=gl_InstanceID+int(uFirst);vec2 cell=vec2(float(id%cols),float(id/cols));
 vec2 key=cell+vec2(uLayer*1000.,float(uRule)*517.);
 vec2 xz=uGrid.xy+(cell+vec2(h1(key),h1(key+vec2(31,7))))*uGrid.zw;
 float hw,ht,base;vec2 at=xz;
 if(!place(uRule,at,key,hw,ht,base)){gl_Position=vec4(2,2,2,1);return;}
 vec2 d=-uL.xz;float hl=length(d);d/=max(hl,1e-3);
 float len=min(ht*hl/max(uL.y,.08),ht*3.5);
 vec2 q=vec2((gl_VertexID&1)==0?-1.:1.,float(gl_VertexID/2)/3.);
 vec2 p=at+vec2(-d.y,d.x)*q.x*hw*1.15+d*q.y*len;
 vec3 w=vec3(p.x,max(H(p),0.)+.04,p.y);float Z=max(w.z,.1);
 vec2 s=vec2(w.x/Z,(w.y-uCamH)/Z);vQ=q;vZ=Z;gl_Position=vec4((s-uWin.xy)/uWin.zw*Z,0,Z);
}
