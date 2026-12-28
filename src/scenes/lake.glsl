// scene "still water": the rules for this valley. Lake outline, mountains, ground cover, and where pines, stones and reeds stand.
float cap(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h);}
float lakeSd(vec2 p){
 float z=p.y;
 float c=26.*sin(z/170.);float w=mix(52.,135.,smoothstep(20.,210.,z))*(1.-.82*smoothstep(300.,520.,z));
 float wob=(fbm(p*.045)-.5)*16.+(fbm(p*.19)-.5)*4.;
 float d=abs(p.x-c)-w+wob;
 d=max(d,z-500.+wob*3.);
 float pen=min(length((p-vec2(17,62))*vec2(1,1.15))-17.,cap(p,vec2(22,64),vec2(120,82))-13.);
 d=max(d,-(pen+wob*.35));
 float fg=min(cap(p,vec2(-52,8),vec2(-17,27))-6.5,cap(p,vec2(48,6),vec2(27,32))-6.);
 d=max(d,-(fg+wob*.25));
 return d;}
float peak(vec2 p,vec2 c,float h,float r){vec2 q=p-c;q+=(vec2(fbm(p*.0021),fbm(p*.0021+7.))-.5)*r*.75;float k=length(q)/r;return h*pow(max(0.,1.-k*.62),2.3);}
float height(vec2 p){
 float d=lakeSd(p);
 if(d<0.)return max(d*.22,-6.);
 float h=min(d,9.)*.13+max(d-9.,0.)*.035+(fbm(p*.11)-.5)*1.3*smoothstep(0.,9.,d);
 float away=smoothstep(25.,330.,d)*smoothstep(120.,420.,p.y);
 h+=away*(20.+115.*fbm(p*.0042+3.))*smoothstep(0.,260.,d);
 float far=smoothstep(520.,1500.,p.y+abs(p.x)*.55);
 if(far>0.){
  float m=peak(p,vec2(-330,2500),690.,780.)+peak(p,vec2(930,3200),560.,900.)+peak(p,vec2(-1650,2900),520.,1000.)+peak(p,vec2(150,4200),480.,1300.)+peak(p,vec2(1700,2300),470.,800.)+peak(p,vec2(-900,1500),210.,520.)+peak(p,vec2(950,1350),250.,520.);
  vec2 q=p*.0031,dq=vec2(0);float a=1.,s=0.;
  for(int i=0;i<8;i++){vec3 n=nd(q);float r=1.-abs(n.x*2.-1.);dq+=n.yz*(n.x>.5?-1.:1.);s+=a*r*r/(1.+dot(dq,dq)*.35);a*=.5;q=M2*q*2.02;}
  h+=far*(m*(.7+.3*s)+(s-.62)*(40.+min(m,300.)*.34));
 }
 float pad=1.-smoothstep(6.,13.,length((p-vec2(11.5,56))*vec2(.85,1)));
 h=mix(h,1.35,pad*smoothstep(-.5,3.,d));
 return h;}
void surface(vec3 p,vec3 n0,float t,out vec3 alb,inout vec3 n,out float mat){
 float detail=1./(1.+t*.012);
 vec3 a=nd(p.xz*1.3+p.y),b=nd(p.xz*.23+p.y*.4),c=nd(vec2(p.x*.045+p.z*.02,p.y*mix(.11,.035,smoothstep(300.,900.,t))));
 float big=fbm(p.xz*.006);
 mat=1.;
 float steep=1.-n0.y;
 vec3 rock=mix(vec3(.17,.155,.16),vec3(.34,.28,.25),big)*(.75+.5*c.x);
 rock*=.9+.2*n2(vec2((p.x+p.z)*.02,p.y*mix(.09,.03,smoothstep(300.,900.,t))+fbm(p.xz*.01)*6.));
 vec3 soil=mix(vec3(.10,.085,.055),vec3(.21,.16,.085),a.x);
 vec3 grass=mix(vec3(.075,.105,.035),vec3(.24,.20,.07),smoothstep(.35,.75,fbm(p.xz*.09)));
 float g=smoothstep(.45,.2,steep)*smoothstep(.15,1.2,p.y)*smoothstep(260.,130.,p.y);
 alb=mix(soil,grass*(.7+.6*a.x),g);
 alb=mix(alb,rock,max(smoothstep(.28,.45,steep),smoothstep(170.,330.,p.y)));
 float forest=smoothstep(1.5,8.,p.y)*smoothstep(250.+180.*big,150.,p.y)*smoothstep(.62,.35,steep)*smoothstep(1050.,1350.,p.z+abs(p.x)*.3);
 if(forest>0.){float sp=n2(p.xz*.19)*.6+n2(p.xz*.07)*.4;alb=mix(alb,mix(vec3(.022,.05,.045),vec3(.07,.11,.06),sp),forest*smoothstep(.2,.42,fbm(p.xz*.011)));mat=10.;n=normalize(n+vec3(sp-.5,0,n2(p.xz*.31)-.5)*1.3*forest);}
 if(p.y<.5){float peb=n2(p.xz*3.4);alb=mix(vec3(.15,.13,.11),vec3(.36,.31,.25),peb)*mix(.45,1.,smoothstep(0.,.45,p.y));detail*=1.6;}
 n=normalize(n+vec3(b.y*.22+a.y*.3*detail,0,b.z*.22+a.z*.3*detail)*(mat==10.?.3:1.)*(.4+.6*smoothstep(.1,.4,steep)));
 float line=165.+110.*big+45.*c.x;
 float snowy=smoothstep(line,line+55.,p.y)*smoothstep(.62,.40,steep+(b.x-.5)*.35+(c.x-.5)*.3);
 float gully=smoothstep(line-60.,line+20.,p.y)*smoothstep(.62,.8,nd(vec2(p.x*.024+fbm(p.xz*.004)*5.,p.y*.006)).x)*smoothstep(.75,.45,steep);
 snowy=clamp(max(snowy,gully*.9),0.,1.);
 if(snowy>0.){alb=mix(alb,vec3(.86,.88,.93),snowy);n=normalize(mix(n,n0,snowy*.6));mat=snowy>.5?1.:mat;}
}
uniform float uEdge;
bool place(int kind,inout vec2 xz,vec2 key,out float hw,out float ht,out float base){
 float d=lakeSd(xz),r=h1(key+vec2(13,57)),r2=h1(key+vec2(71,3));
 base=H(xz);hw=0.;ht=0.;
 if(kind==0){
  float zc=xz.y+abs(xz.x)*.3;
  if(d<1.6||base<.25||xz.y<15.)return false;
  float cab=length((xz-vec2(10.5,55))*vec2(1,1.2));
  if(cab<9.5)return false;
  if(xz.y<53.&&xz.x>-3.&&xz.x<24.)return false;
  if(xz.y<190.&&xz.x<-25.&&d<3.)return false;
  float dens=fbm(xz*.028+11.);
  bool fg=xz.y<36.&&xz.x>0.;
  if(xz.y<40.&&xz.x<0.)return false;
  if(!fg&&dens<.40&&cab>24.)return false;
  if(!fg&&r2<.1)return false;
  ht=mix(4.5,14.,r*r*.5+r*.5)*(.6+dens*.75);
  if(cab<20.)ht*=.82;
  if(d<5.)ht*=.6;
  if(fg)ht*=1.15;
  hw=ht*(.19+.08*r2);base-=.25;return true;}
 if(kind==4){
  float z=xz.y,i=mod(key.x,1000.);xz=vec2((uEdge+.015+.05*i+.03*(r-.5))*z,z);
  if(uEdge>-.35)return false;
  base=max(H(xz),0.)-.4;ht=(15.5-i*3.2)*(.85+.3*r);hw=ht*(.2+.05*r2);return true;}
 if(kind==5||kind==6){
  if(uEdge<=-.35)return false;
  float z=14.+7.*h1(key+vec2(4,4));xz=vec2((uEdge-.015+.15*r*r*(21.-z)/7.)*z,z);base=-.08;
  if(kind==5){ht=.12+.55*r2*r2;hw=ht*(1.+.5*r);base-=ht*.3;}else{ht=.5+1.1*r2;hw=ht*.5;}
  return true;}
 if(kind==3){
  if(d<2.||base<.4)return false;
  if(xz.y<=470.&&abs(xz.x)<200.)return false;
  if(base>170.+90.*fbm(xz*.006))return false;
  if(TN(xz,4.).y<.62||fbm(xz*.011)+.25*fbm(xz*.05)<.5)return false;
  ht=mix(7.,19.,r)*(.7+.6*fbm(xz*.02));hw=ht*(.2+.08*r2);base-=.6;return true;}
 if(kind==1){
  if(d<-1.6||d>4.5||xz.y<9.)return false;
  if(length((xz-vec2(11,55))*vec2(1,1.2))<6.)return false;
  float c=fbm(xz*.16+4.);if(r2>c*1.25-.12)return false;
  float sz=.12+pow(r,4.)*1.5*smoothstep(.3,.7,c);
  hw=sz*(1.+.6*h1(key+vec2(2,2)));ht=sz*1.15;base=max(base,0.)-ht*.36;return true;}
 if(kind==2){
  if(d<-2.2||d>3.||xz.y<13.)return false;
  if(fbm(xz*.13+vec2(9,2))<.56)return false;
  if(xz.x>-1.&&xz.x<13.&&xz.y<52.)return false;
  ht=.55+1.1*r;hw=ht*.55;base=max(base,0.)-.05;return true;}
 return false;}
