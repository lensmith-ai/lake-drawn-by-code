// light: one source. Lambert light, soft shadows marched over the height field, sky fill, warm lamps, snow and season.
// Contract: in = a stored surface and its point; out = its color under the current time, snow and season.
uniform float uSeason,uSnow,uLampOn,uStage,uShadows;uniform vec3 uLamp[3];
float gCast=0.;
float shadow(vec3 p,vec3 n,float dist){
 if(uStage<2.5)return 1.;
 if(dot(n,uL)<-.2)return 0.;
 float s=1.,t=.6+dist*.004;vec3 o=p+n*(.25+dist*.0025);
 for(int i=0;i<34;i++){vec3 q=o+uL*t;float d=q.y-H(q.xz);
  s=min(s,clamp(.5+d*9./t,0.,1.));if(s<.02||q.y>1100.)break;t+=max(.7+t*.09,d*.5);}
 s=s*s*(3.-2.*s);
 // step 3 lets the reader fade the cast shadows out and back in
 return uStage<3.5?mix(1.,s,uShadows):s;}
vec3 lampLight(vec3 p,vec3 n){vec3 a=vec3(0);
 for(int i=0;i<3;i++){vec3 l=uLamp[i]-p;float r2=dot(l,l);if(r2>2500.)continue;
  a+=vec3(1.,.55,.2)*(max(dot(n,l*inversesqrt(r2+.01)),0.)*.8+.2)*(i==2?4.:6.)/(3.+r2*.75);}
 return a*uLampOn;}
vec3 shade(vec3 alb,float m,vec3 n,vec3 p,float dist){
 // for a pine: its own number, 0 to 1, and back to the plain foliage materials (2, or 9 for a bough top)
 float tree=-1.;if(m>15.5){tree=floor((m-16.)*.5)/60.;m=mod(m,2.)<.5?2.:9.;}
 if(m==6.)return alb*(.5+2.5*uLampOn);
 float up=n.y;
 // autumn colour is gone once snow lies
 float fall=uSeason*(1.-smoothstep(.1,.6,uSnow));
 if(m==8.)alb=mix(alb,alb*vec3(1.75,.93,.5),fall);
 if(m==1.||m==10.)alb=mix(alb,alb*vec3(1.75,.95,.52),fall);
 if(m==10.&&n2(p.xz*.06)>.45)alb=mix(alb,vec3(.36,.19,.045),fall*.8);
// each tree turns by degrees, whole, some sooner than others, to its own larch ochre; about one in four stays green.
 // The boughs keep their light and dark.
 float turned=tree>=0.&&tree<.76?clamp((fall+min(fall*2.,.34)-tree*.9)*1.15,0.,1.):0.;
 if(turned>0.){float own=fract(tree*7.77+.13);
  vec3 ochre=mix(vec3(.23,.125,.036),vec3(.42,.245,.062),own);
  alb=mix(alb,ochre*clamp(dot(alb,vec3(.3,.6,.1))/.12,.5,1.35),turned);}
 float snow=0.;
 bool leaf=m==2.||m==9.||m==8.;bool leaf0=m==2.||m==9.;
 if(uSnow>0.){float g=n2(p.xz*1.7)*.5+n2(p.xz*.23+p.y)*.5;
  // on pines the snow lies on the tops of the boughs only, so each tree keeps its dark body and stands out
  float cap=(m==9.)?.95:(m==2.)?.06:smoothstep(.35,.85,up);
  snow=clamp((uSnow*1.7-g*.9)*2.2,0.,1.)*cap;
  if((m==2.||m==9.)&&snow<.5)alb*=1.-.3*uSnow;
  alb=mix(alb,vec3(.74,.79,.88),snow);
  // wind drifts: broad hollows that the low sun leaves in blue shade
  if(m==1.||m==10.)n=normalize(n+vec3(nd(p.xz*vec2(.09,.21)).y*.9+nd(p.xz*.5).y*.25,0,nd(p.xz*vec2(.09,.21)).z*.9)*snow*.55);}
 float nl=dot(n,uL);
 float dif=leaf?clamp(nl*.65+.35,0.,1.):max(nl,0.);
 float sh=shadow(p,leaf?vec3(0,1,0):n,dist)*(1.-.9*gCast);
 vec3 amb=mix(uHor*.45+uZen*.35,uZen*1.25+uHor*.12,clamp(up,0.,1.));
 amb*=.55+.45*clamp(up+.6,0.,1.);
 amb*=mix(.55,1.,smoothstep(0.,2.5,p.y-max(H(p.xz),0.)+(leaf0?0.:2.5)));
 // snow in shade takes its color from the blue sky; in sun it stays warm and below white
 vec3 fill=mix(amb*(.62+.55*uNight),uZen*vec3(.8,1.15,1.75)+amb*.1,snow*(1.-uNight*.6));
 // on a turned tree the sunny side leans warmer and the shaded side cooler and browner
 vec3 c=alb*(uLC*dif*sh*(1.85-.55*snow)*mix(vec3(1),vec3(1.12,.97,.78),turned)+fill*mix(vec3(1),vec3(.74,.72,.82),turned)+uHor*.12*max(-up,0.));
 if(leaf){float back=pow(max(dot(normalize(p-vec3(0,uCamH,0)),uL),0.),3.);c+=alb*uLC*back*sh*(1.6-.7*turned);
   c+=uLC*.035*pow(max(dot(n,normalize(uL+vec3(0,0,-1))),0.),6.)*sh;}
 if((m==1.||m==10.)&&alb.g>.55){c+=uLC*sh*.06*nl;}
 if(snow>.4&&dist<160.){float g=h1(floor(p.xz*14.));if(g>.995)c+=uLC*sh*(g-.995)*120.;}
 c+=alb*lampLight(p,n);
 return c;}
