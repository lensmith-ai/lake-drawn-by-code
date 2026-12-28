// scatter: thousands of things placed by rule. The graphics chip picks each place from its number and the seed.
// Contract: in = instance number, a grid and the scene's place() rule; out = an upright card with its own seed. No stored positions.
uniform vec4 uWin,uGrid;uniform float uCamH,uMir,uPix,uKind,uLayer;uniform int uRule;uniform float uFirst;uniform vec2 uCols;
out vec2 vQ;out float vZ;flat out float vSeed;flat out vec3 vSize;
void main(){
 int cols=int(uCols.x),id=gl_InstanceID+int(uFirst);vec2 cell=vec2(float(id%cols),float(id/cols));
 vec2 key=cell+vec2(uLayer*1000.,float(uRule)*517.);
 vec2 j=vec2(h1(key),h1(key+vec2(31,7)));
 vec2 xz=uGrid.xy+(cell+j)*uGrid.zw;
 // cells far outside the view are dropped before the costly rule runs (rules 4 and up move their things, so they are kept)
 if(uRule<4&&abs(xz.x-uWin.x*xz.y)>uWin.z*max(xz.y,0.)+uGrid.z+14.){gl_Position=vec4(2,2,2,1);return;}
 float hw,ht,base;vec2 at=xz;bool ok=place(uRule,at,key,hw,ht,base);xz=at;
 if(!ok){gl_Position=vec4(2,2,2,1);return;}
 vec2 q=vec2((gl_VertexID&1)==0?-1.:1.,(gl_VertexID<2)?0.:1.);
 vec3 w=vec3(xz.x+q.x*hw,base+q.y*ht,xz.y);
 float Z=max(w.z,.1),y=uMir>.5?-w.y:w.y;
 vec2 s=vec2(w.x/Z,(y-uCamH)/Z);vec2 nd=(s-uWin.xy)/uWin.zw;
 vQ=q;vZ=Z;vSeed=h1(key+vec2(5,91));vSize=vec3(hw,ht,max(hw,ht)/(Z*uPix));
 gl_Position=vec4(nd*Z,(zDepth(Z)*2.-1.)*Z,Z);
}
