// relight: runs only when a value changes. Lights the stored surfaces and the sky; leaves a hole (alpha 0) where water is.
uniform sampler2D uG0,uG1,uMask;uniform float uMaskQ;uniform vec4 uWin;uniform float uMir;uniform vec2 uRes;uniform float uHeightLine;
out vec4 o;
void main(){
 vec2 uv=gl_FragCoord.xy/uRes;
 vec2 s=uWin.xy+(uv*2.-1.)*uWin.zw;vec3 eye=vec3(0,uCamH,0);
 vec4 a=texture(uG0,uv),b=texture(uG1,uv);float m=floor(a.a*255.+.5);
 // step 1: only the height of the land, one number per spot, as a grey level with a line every 40 m
 if(uStage<1.5){
  if(uMir>.5){o=vec4(0);return;}
  if(m<.5){o=vec4(.006,.008,.014,1);return;}
  float z=zDec(b.ba);vec2 xz=vec2(s.x*z,z);float h=m==3.?H(xz):uCamH+s.y*z;
  float g=h<0.?.012:.035+.8*pow(clamp(h/760.,0.,1.),.55);
  vec3 c=vec3(g);if(h>2.&&fract(h/40.)<clamp(z*.00002,.02,.12))c*=.6;
  float mk=uHeightLine*uHeightLine*700.+1.;if(h>0.&&abs(h-mk)<.6+mk*.035)c=vec3(1.,.43,.015);
  o=vec4(c,1);return;}
 if(m<.5){
  if(uMir>.5){o=vec4(0);return;}
  if(uStage<3.5){o=vec4(skyBase(normalize(vec3(s,1))),1);return;}
  vec3 c=sky(normalize(vec3(s,1)));o=vec4(mix(c,skyBase(normalize(vec3(s.x,.03,1)))+uLC*.04,uMist*exp(-max(s.y,0.)*14.)*.6),1);return;}
 if(m==3.){
  if(uStage>5.5){o=vec4(0);return;}
  // before the last step the water is only a flat sheet
  float t=uCamH/max(-s.y,1e-4);vec3 q=vec3(s.x*t,0.,t);vec3 w=vec3(.022,.042,.06)*(uLC*.5+uZen*2.+uHor);
  o=vec4(uStage>3.5?air(w,q,eye):w,1);return;}
 if(uMir<.5)gCast=texture(uMask,uv*uMaskQ).r;
 float z=zDec(b.ba);vec3 p=vec3(s.x*z,uCamH+s.y*z,z);if(uMir>.5)p.y=abs(p.y);
 vec3 c=shade(a.rgb,m,octDec(b.rg),p,z);
 o=vec4(uStage>3.5?air(c,p,eye):c,1);}
