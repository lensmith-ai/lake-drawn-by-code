// air: what distance does to a surface (haze toward the sky color) and the low mist sheet over ground and water.
// Contract: in = surface color, its point, the eye; out = the color seen through the air. Needs sky.
vec3 air(vec3 col,vec3 p,vec3 eye){
 vec3 v=p-eye;float dist=length(v);vec3 d=v/dist;
 float k=.11;float y0=eye.y,y1=p.y;
 float avg=abs(y1-y0)<.5?exp(-max(y0,0.)*k*.1):(exp(-max(min(y0,y1),0.)*.012)-exp(-max(max(y0,y1),0.)*.012))/(abs(y1-y0)*.012);
 float haze=1.-exp(-dist*(.00008+.00042*uMist)*(.35+avg));
 vec3 hc=skyBase(normalize(vec3(d.x,.05,d.z)));
 col=mix(col,hc*(1.-.12*uNight),haze);
 float low=exp(-max(p.y,0.)/(5.+14.*uMist));
 float patchy=smoothstep(.32,.75,fbm(vec2(p.x*.012+uClock*.02*(uWind+.1),p.z*.035)));
 float sheet=(1.-exp(-max(dist-60.,0.)*.0042))*low*patchy*uMist*1.15;
 col=mix(col,hc*.72+uHor*.3+uLC*.07,clamp(sheet,0.,.9));
 return col;}
