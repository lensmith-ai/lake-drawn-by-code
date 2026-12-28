// sky: gradient, glow around the one light, sun or moon disk, stars, clouds.
// Contract: in = a direction and the light's colors; out = sky(dir) and skyBase(dir), the same without disk, stars and clouds.
uniform vec3 uL,uLC,uZen,uHor,uGlow;uniform float uNight,uMoon,uMist,uClock,uWind;
vec3 skyBase(vec3 d){float y=max(d.y,0.);
 vec3 c=mix(uHor,uZen,pow(smoothstep(0.,.55,y),.62));
 float m=max(dot(d,uL),0.);
 c+=uGlow*(pow(m,6.)*.32+pow(m,48.)*.45)*(1.-.6*smoothstep(0.,.5,y));
 return c;}
vec3 sky(vec3 d){
 vec3 c=skyBase(d);float y=max(d.y,0.);
 float m=dot(d,uL);
 if(uNight>.01){vec2 g=d.xy/(d.z+.35)*170.;vec2 i=floor(g);float r=h1(i+vec2(400,3));
  if(r>.975){vec2 o=vec2(h1(i+vec2(1,9)),h1(i+vec2(7,2)))*.6+.2;float s=smoothstep(.22,0.,length(g-i-o));c+=vec3(.75,.82,1.)*s*(r-.975)*55.*uNight*smoothstep(.0,.12,y);}
  vec2 mw=vec2(d.x*.8+d.y*.6,d.y*.8-d.x*.6);float band=exp(-pow((mw.y-.22)*5.,2.));c+=vec3(.05,.06,.1)*band*fbm(mw*14.)*uNight*2.*smoothstep(0.,.15,y);
  float md=smoothstep(.99972,.99984,m);c=mix(c,vec3(1.,.97,.9)*(.82+.35*fbm(d.xy*260.)),md*uMoon);c+=vec3(.25,.32,.48)*pow(max(m,0.),900.)*uMoon;
 } 
 c+=uLC*smoothstep(.99982,.99993,m)*4.*(1.-uNight);
 if(y>0.){vec2 cp=d.xz/(y+.09);cp.x+=uClock*.004*uWind;
  float cl=fbm(cp*vec2(.55,1.7)+vec2(3,1))+.5*fbm(cp*vec2(2.1,5.)+fbm(cp*1.3)*1.5)-.25;
  float cov=smoothstep(.45,.82,cl)*smoothstep(.015,.11,y);
  float thick=smoothstep(.55,1.,cl);
  float lm=pow(max(m,0.),3.);
  vec3 lit=mix(uZen*.9+uHor*.45,uHor*.6+uLC*(.45+.8*lm),1.-thick*.8);
  c=mix(c,lit,cov*.82*(1.-.55*uNight));
 }
 return c;}
