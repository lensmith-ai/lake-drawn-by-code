// water: ripples bend the mirrored view; a glancing look reflects more; the one light and the lamps draw paths across it.
// Contract: in = screen place on the lake, the lit mirror view (uSR); out = the water color through the air.
uniform sampler2D uSR,uSR0;uniform vec4 uWinG0;uniform float uMix;uniform vec3 uLamp[3];uniform float uLampOn,uQ;uniform vec4 uWinG;
// where a screen point sits in the cached buffers, which may have been painted with an older camera window
vec2 gUv(vec2 s){return clamp((s-uWinG.xy)/uWinG.zw*.5+.5,vec2(.001),vec2(.999));}
vec2 gUv0(vec2 s){return clamp((s-uWinG0.xy)/uWinG0.zw*.5+.5,vec2(.001),vec2(.999));}
vec2 ripple(vec2 p,float dist){
 float t=uClock*(.35+uWind),k=.35+1.5*uWind;
 vec3 a=nd(p*vec2(.35,.9)+vec2(t*.25,-t*.5));
 vec3 b=nd(M2*p*vec2(.9,2.2)+vec2(-t*.4,-t*.7));
 vec3 c=nd(p*vec2(.07,.19)+vec2(t*.06,-t*.1));
 float fade=1./(1.+dist*.012),gust=smoothstep(.35,.7,n2(p*vec2(.018,.045)+vec2(t*.03,0)));
 return (a.yz*vec2(.35,.9)*fade+b.yz*vec2(.9,2.2)*.35*fade*fade+c.yz*vec2(.07,.19)*1.2)*.045*k*(.35+1.3*gust);}
vec3 lampStreak(vec3 p,vec3 n){vec3 a=vec3(0),v=normalize(vec3(0,uCamH,0)-p);
 for(int i=0;i<3;i++){vec3 l=uLamp[i]-p;float r=length(l);a+=vec3(pow(max(dot(n,normalize(l/r+v)),0.),1500.)*26./(8.+r));}return a;}
vec3 lake(vec2 s){
 vec3 eye=vec3(0,uCamH,0),rd=normalize(vec3(s,1));
 float tw=uCamH/max(-s.y,1e-4);vec3 p=vec3(s.x*tw,0.,tw);
 vec2 g=ripple(p.xz,tw);
 vec3 n=normalize(vec3(-g.x,1,-g.y));
 vec2 off=vec2(g.x*.35,g.y*1.5)*(1.-.4*smoothstep(60.,400.,tw));
 vec4 m=texture(uSR,gUv(s+off*.36)*uQ);
 if(uMix<1.)m=mix(texture(uSR0,gUv0(s+off*.36)),m,uMix);
 vec2 rs=s+off*.18;
 vec3 refl=m.rgb;if(m.a<.995)refl+=(1.-m.a)*sky(normalize(vec3(rs.x,max(-rs.y,.004),1)));
 float f=.08+.92*pow(1.-max(dot(n,-rd),0.),4.);
 vec3 deep=(uZen*.16+uHor*.05)*vec3(.45,.85,.9);
 vec3 c=mix(deep,refl*.9,clamp(f*1.35,0.,.93));
 float nh=max(dot(n,normalize(uL-rd)),0.);
 float spark=smoothstep(.55,.95,n2(p.xz*vec2(2.4,6.)+uClock*2.));
 c+=uLC*(pow(nh,900.)*2.2*spark+pow(nh,120.)*.12)*(1.-.5*uNight)*(uL.z>0.?1.:.3);
 c+=vec3(1.,.55,.2)*lampStreak(p,n)*uLampOn;
 c=mix(c,c*vec3(.6,.55,.45)+vec3(.05,.045,.03)*(uLC+uHor),smoothstep(-.9,0.,H(p.xz))*.55);
 return air(c,p,eye);}
