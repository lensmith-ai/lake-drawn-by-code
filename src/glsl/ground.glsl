// ground pass: for every pixel, march to the land or the lake and write what is there.
// Contract: in = camera window and the height textures; out = the two surface texels and depth. uMir=1 draws the lake's mirror view.
uniform vec4 uWin;uniform float uCamH,uMir,uPix;
in vec2 vUv;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){
 vec2 s=uWin.xy+(vUv*2.-1.)*uWin.zw;vec3 rd=vec3(s,1.),ro=vec3(0,uCamH,0);
 float tw=rd.y<0.?uCamH/-rd.y:1e9;float t;vec3 p;
 if(uMir>.5){
  if(rd.y>=0.){t=march(ro,rd,9000.);if(t<0.)discard;p=ro+rd*t;}
  else{vec3 r=vec3(rd.x,-rd.y,rd.z),o=ro+rd*tw;t=march(o,r,9000.);if(t<0.)discard;p=o+r*t;t+=tw;}
 } else {
  t=march(ro,rd,min(tw,9000.));
  if(t<0.){ if(tw>9000.)discard; o0=vec4(0,0,0,3./255.);o1=vec4(octEnc(vec3(0,1,0)),zEnc(tw));gl_FragDepth=zDepth(tw);return;}
  p=ro+rd*t;
 }
 // never sample slopes finer than the height map can hold, or far cliffs turn into comb lines
 float e=max(max(.25,t*uPix*.9),abs(p.x)<238.&&p.z<636.?.6:7.);vec3 n=TN(p.xz,e);
 vec3 alb;float mat;surface(p,n,t,alb,n,mat);
 o0=vec4(alb,mat/255.);o1=vec4(octEnc(n),zEnc(t));gl_FragDepth=zDepth(t);
}
