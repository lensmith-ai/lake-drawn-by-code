// terrain: heights kept in two textures (near fine, far wide) and the march that finds the ground along a ray.
// Contract: in = a scene's height rule baked by heightBake; out = H(xz), normal N(xz,step), march(origin,dir).
uniform sampler2D uNear,uFar;
const vec4 NEARB=vec4(-240.,0.,480.,640.),FARB=vec4(-3600.,-200.,7200.,6400.);
float H(vec2 p){vec2 a=(p-NEARB.xy)/NEARB.zw;
 if(a.x>.002&&a.x<.998&&a.y>.002&&a.y<.998)return dot(textureLod(uNear,a,0.).rg,vec2(1));
 return dot(textureLod(uFar,(p-FARB.xy)/FARB.zw,0.).rg,vec2(1));}
vec3 TN(vec2 p,float e){return normalize(vec3(H(p-vec2(e,0))-H(p+vec2(e,0)),2.*e,H(p-vec2(0,e))-H(p+vec2(0,e))));}
float march(vec3 ro,vec3 rd,float tmax){float t=.5,pt=0.,pd=0.;
 for(int i=0;i<420;i++){vec3 p=ro+rd*t;float d=p.y-H(p.xz);
  if(d<0.){float k=pd/(pd-d);t=mix(pt,t,k);return t;}
  pt=t;pd=d;t+=max(.1+t*.0016,d*.34);if(t>tmax||(rd.y>0.&&p.y>1200.))break;}
 return -1.;}
