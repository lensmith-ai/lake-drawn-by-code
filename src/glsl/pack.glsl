// pack: how a surface point is stored between the two passes (color+material, normal+distance).
// Contract: in = albedo, material id, normal, distance; out = two RGBA8 texels, and the way back.
const float FARZ=20000.;
vec2 octEnc(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);vec2 e=n.z>=0.?n.xy:(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return e*.5+.5;}
vec3 octDec(vec2 e){e=e*2.-1.;vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));float t=max(-n.z,0.);n.xy+=vec2(n.x>=0.?-t:t,n.y>=0.?-t:t);return normalize(n);}
vec2 zEnc(float z){float v=clamp(log(max(z,1.))/log(FARZ),0.,1.)*65535.;float hi=floor(v/256.);return vec2(hi,floor(v-hi*256.))/255.;}
float zDec(vec2 c){return exp((c.x*255.*256.+c.y*255.)/65535.*log(FARZ));}
float zDepth(float z){return clamp(1.-1./max(z,1.001),0.,1.);}
