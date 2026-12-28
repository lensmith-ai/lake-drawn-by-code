// scatter shapes: a pine (whorls of drooping boughs with needle fringe), a shore stone, a reed tuft.
// Contract: in = the card position and its seed; out = surface texels with a real normal, or nothing.
uniform float uKind,uFine;uniform vec3 uTint;
in vec2 vQ;in float vZ;flat in float vSeed;flat in vec3 vSize;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void put(vec3 a,float m,vec3 n){o0=vec4(a*uTint,m/255.);o1=vec4(octEnc(normalize(n)),zEnc(vZ));gl_FragDepth=zDepth(vZ);}
void pine(){
 float u=vQ.x,v=vQ.y,S=vSeed*97.,px=vSize.z;
 float N=floor(11.+vSeed*9.);
 float side=u<0.?-1.:1.;
 float droop=.55/N+.035;
 float au=abs(u+ .06*sin(v*7.+S)*(1.-v));
 float tv=(v+au*au*droop*2.2)*N+h1(vec2(S,side*3.))*.6;
 float k=floor(tv),f=tv-k;
 float len=pow(clamp(1.-(k/N),0.,1.),.82)*(.62+.55*h1(vec2(k*7.+S,side)))+.035;
 float fine=px>22.?1.:0.;
 float nd1=n2(vec2(u*vSize.x*7.+S,v*vSize.y*9.)),nd2=fine*n2(vec2(u*vSize.x*23.-v*vSize.y*side*13.,v*vSize.y*21.+S));
 float tip=len*(1.-.62*f*f)+(nd1-.5)*.16+(nd2-.5)*.13*fine;
 float trunk=.035*(1.-v)+.008;
 bool leaf=au<tip&&v>.07-au*.05&&v<.995;
 if(fine>0.&&leaf&&au>.08&&f>.55&&n2(vec2(u*vSize.x*5.+k*13.,v*vSize.y*4.))<.34*(f-.3))leaf=false;
 if(!leaf){if(au<trunk&&v<.9){put(vec3(.17,.12,.09),2.,vec3(u/trunk*.7,.1,-.7));return;}discard;}
 float across=clamp(u/max(len,.08),-1.,1.);
 float up=1.-f;
 vec3 n=vec3(across*.85+(nd2-.5)*.9,(.95-f*1.5)+(nd1-.5)*.6,-sqrt(max(.08,1.-across*across*.8)));
 float deep=clamp(au/max(tip,.01),0.,1.);
 vec3 col=mix(vec3(.035,.085,.075),vec3(.10,.19,.11),deep*.8+nd1*.35);
 col*=.75+.5*h1(vec2(S,4.));
 if(h1(vec2(S,8.))>.9)col=mix(col,vec3(.22,.2,.07),.6);
 col*=(.72+.28*deep+.15*nd2)*(.42+.72*smoothstep(0.,.85,v));
 // second beauty step: single sprigs along each bough, with air between them at the tips
 if(uFine>0.&&px>50.){float su=abs(u)*vSize.x,sv=v*vSize.y;float g=n2(vec2((su+sv*1.7)*9.,(sv-su*.6)*2.6+S));
  if(g<.34&&deep>.55)discard;col*=.72+.6*g;n.x+=(g-.5)*side*.7;n.y+=(n2(vec2(su*13.,sv*17.+S))-.5)*.8;}
 // a pine's material number carries which tree it is (60 steps) and whether this is a bough top, where snow lies
 put(col,16.+2.*floor(fract(vSeed*13.7)*60.)+(f<.3&&deep>.35?1.:0.),n);
}
void stone(){
 vec2 p=vec2(vQ.x,vQ.y*2.-1.);float S=vSeed*83.;
 float a=atan(p.y,p.x);float r=.74+.34*n2(vec2(a*1.9+S,S))+.08*n2(vec2(a*7.,S));
 float d=length(p*vec2(1,1.05))/r;if(d>1.)discard;
 vec3 n=vec3(p/r,-sqrt(max(0.,1.-d*d)));
 vec2 g=p*vec2(vSize.x,vSize.y)*5.+S;
 vec3 b=nd(g*.7);vec3 c=nd(g*2.6);
 n.xy+=b.yz*.28+c.yz*.1;n.y+=.15;
 vec3 col=mix(vec3(.20,.19,.18),vec3(.38,.33,.27),h1(vec2(S,2.)))*(.7+.55*b.x+.2*c.x);
 if(c.x>.72&&p.y>.1)col=mix(col,vec3(.17,.2,.07),.7);
 put(col,4.,n);
}
void reed(){
 float u=vQ.x,v=vQ.y,S=vSeed*71.;bool hit=false;float shade=0.;
 for(int i=0;i<9;i++){float fi=float(i);
  float x0=(h1(vec2(S,fi))-.5)*.8,lean=(h1(vec2(fi,S))-.5)*1.3,top=.45+.55*h1(vec2(S+fi,fi));
  if(v>top)continue;float t=v/top;float x=x0+lean*t*t;
  float wd=max(.035*(1.-t),.7/max(vSize.z,1.));
  if(abs(u-x)<wd){hit=true;shade=h1(vec2(fi,fi+S));}}
 if(!hit)discard;
 put(mix(vec3(.16,.17,.07),vec3(.46,.34,.14),shade)*(.45+.75*v),8.,vec3(u*.5,.5,-.7));
}
void main(){ if(uKind<.5)pine();else if(uKind<1.5)stone();else reed(); }
