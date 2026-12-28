// noise: hashes and value noise, the only source of variety. Integer hash, so the same seed gives the same rocks.
// Contract: in = a position (and uSeed); out = numbers in 0..1. Technique: Inigo Quilez, value noise derivatives.
uniform float uSeed;
// integer mixing step: fmix32 from MurmurHash3 by Austin Appleby, who placed it in the public domain
uint mx(uint h){h^=h>>16u;h*=2246822507u;h^=h>>13u;h*=3266489909u;h^=h>>16u;return h;}
float h1(vec2 p){ivec2 i=ivec2(floor(p));return float(mx(mx(uint(i.x)*2654435761u^uint(int(uSeed)))^uint(i.y))>>8u)*(1./16777215.);}
vec3 nd(vec2 p){vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.),du=30.*f*f*(f*(f-2.)+1.);
 float a=h1(i),b=h1(i+vec2(1,0)),c=h1(i+vec2(0,1)),d=h1(i+vec2(1,1));
 return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+d)*u.x*u.y,du*(vec2(b-a,c-a)+(a-b-c+d)*u.yx));}
float n2(vec2 p){vec2 i=floor(p),f=p-i,u=f*f*(3.-2.*f);
 return mix(mix(h1(i),h1(i+vec2(1,0)),u.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),u.x),u.y);}
const mat2 M2=mat2(.8,.6,-.6,.8);
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n2(p);p=M2*p*2.03;a*=.5;}return s;}
