// frame: the cheap pass that runs while things move. Lit land and sky come from the cache; water, smoke, snow are new.
uniform sampler2D uS,uS0;uniform vec4 uWin;uniform vec2 uRes;uniform float uStage;
in vec2 vUv;out vec4 o;
void main(){
 vec2 s=uWin.xy+(vUv*2.-1.)*uWin.zw;
 vec4 land=texture(uS,gUv(s)*uQ);
 if(uMix<1.)land=mix(texture(uS0,gUv0(s)),land,uMix);
 vec3 c=land.rgb;float z=land.a>.5?1e5:0.;
 if(land.a<.999&&s.y<0.){c+=(1.-land.a)*lake(s);z=uCamH/-s.y;}
 else if(land.a<.999&&land.a>0.)c/=land.a;
 if(uStage>4.5)c=smoke(c,s,z);
 float gl=0.;for(int i=0;i<2;i++){vec3 l=uLamp[i];vec2 d=s-vec2(l.x/l.z,(l.y-uCamH)/l.z);gl+=exp(-dot(d,d)*1800.)*.5+exp(-dot(d,d)*150.)*.12;}
 c+=vec3(1.,.55,.2)*gl*uLampOn*(.25+.5*uMist);
 vec2 fu=(vUv-.5)*vec2(uRes.x/uRes.y,1.);
 c=snowfall(c,fu);
 c*=1.-.3*dot(fu*.75,fu*.75);
 c=max(c,0.)*(.92-.2*uSnow*(1.-uNight*.8));
 c=max(mix(vec3(dot(c,vec3(.25,.65,.1))),c,1.04),0.);
 c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
 c=pow(clamp(c,0.,1.),vec3(1./2.2));
 c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
 o=vec4(c,1);}
