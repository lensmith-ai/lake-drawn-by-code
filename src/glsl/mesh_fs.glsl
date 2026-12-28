// prop materials: wood grain, shingles, chimney stone and window glass, all from rules.
in vec3 vN,vW;in vec4 vC;in vec2 vT;in float vZ;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){
 vec3 col=vC.rgb,n=normalize(vN);float m=floor(vC.a*255.+.5);
 if(m==5.){float g=n2(vec2(vT.x*2.2,vT.y*38.));float g2=n2(vec2(vT.x*14.,vT.y*9.));col*=.68+.5*g+.2*g2;
   n.y+=(g-.5)*.5;}
 else if(m==7.){vec2 q=vec2(vT.x*3.1,vT.y*3.4);q.x+=h1(vec2(floor(q.y),3.))*1.0;vec2 f=fract(q);
   col*=.62+.6*h1(floor(q)+vec2(77,0));col*=mix(.5,1.,smoothstep(0.,.22,f.y))*(f.x<.06?.6:1.);n.y+=(f.y-.5)*.35;}
 else if(m==4.){vec2 q=vec2(vT.x*2.6,vT.y*3.4);q.x+=floor(q.y)*.5;vec2 f=fract(q)-.5;
   col*=.65+.7*h1(floor(q)+vec2(9,9));if(max(abs(f.x),abs(f.y))>.42)col*=.45;n.xy+=f*.6;}
 else if(m==6.){vec2 f=fract(vT);float frame=min(min(f.x,1.-f.x),min(f.y,1.-f.y));
   col=col*(.75+.35*n2(vT*3.))*(.75+.35*(1.-f.y));if(frame<.07){col=vec3(.12,.08,.05);m=5.;}}
 o0=vec4(col,m/255.);o1=vec4(octEnc(n),zEnc(vZ));gl_FragDepth=zDepth(vZ);
}
