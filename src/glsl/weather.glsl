// weather: falling snow in three depths and a smoke plume from one chimney or fire. Both move only while the clock runs.
// Contract: in = screen place, clock, wind, snow amount; out = the color with flakes and smoke laid over it.
uniform float uSnow,uPrecip;uniform vec3 uSmoke;
float flakes(vec2 uv,float sc,float sp){vec2 g=uv*sc;g.y+=uClock*sp;g.x+=sin(g.y*.7)*.3+uClock*uWind*sp*1.6;vec2 i=floor(g),f=g-i;
 float r=h1(i+vec2(sc,11));if(r>uSnow*.75)return 0.;vec2 c=vec2(h1(i+vec2(3,sc)),h1(i+vec2(sc,3)))*.6+.2;
 return smoothstep(.16,.02,length(f-c))*(.4+.6*h1(i));}
vec3 smoke(vec3 c,vec2 s,float z){
 vec2 sm=s-uSmoke.xy;
 if(sm.y<=0.||sm.y>.22||z<uSmoke.z-6.)return c;
 float t=sm.y/.22;
 float cx=sm.x-t*t*(.02+.14*uWind)-(fbm(vec2(sm.y*40.-uClock*.6,3.))-.5)*.035*t;
 float w=.0035+t*.022;float d=exp(-cx*cx/(w*w))*(1.-t)*smoothstep(0.,.02,t)*(.35+.9*fbm(vec2(cx*120.,sm.y*70.-uClock*1.1)));
 return mix(c,uHor*.55+uZen*.35+uLC*.18,clamp(d*.75,0.,1.));}
vec3 snowfall(vec3 c,vec2 fu){
 if(uSnow<=0.)return c;
 float f=flakes(fu,70.,3.)*.55+flakes(fu,38.,2.4)*.7+flakes(fu,17.,1.8)*.55;
 c=mix(c,c*.8+uHor*.12,uSnow*.18);return mix(c,uHor*.6+uZen*.4+uLC*.25+.08,clamp(f*uPrecip,0.,1.));}
