"use strict";
(()=>{
const _m4=(()=>{
const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n';
function program(gl, vs, fs) {
const p = gl.createProgram();
for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
const s = gl.createShader(type); gl.shaderSource(s, HEAD + src); gl.compileShader(s); gl.attachShader(p, s);
}
gl.linkProgram(p);
return { p, u: {}, src: [vs, fs] };
}
async function ready(gl, progs) {
const ext = gl.getExtension('KHR_parallel_shader_compile');
if (ext) while (progs.some((x) => !gl.getProgramParameter(x.p, ext.COMPLETION_STATUS_KHR)) && !gl.isContextLost()) await new Promise((r) => setTimeout(r, 8));
for (const x of progs) {
if (!gl.getProgramParameter(x.p, gl.LINK_STATUS)) {
const log = gl.getAttachedShaders(x.p)?.map((s) => gl.getShaderInfoLog(s)).join('\n');
throw new Error('shader: ' + gl.getProgramInfoLog(x.p) + ' ' + log);
}
for (let i = 0, n = gl.getProgramParameter(x.p, gl.ACTIVE_UNIFORMS); i < n; i++) { const name = gl.getActiveUniform(x.p, i).name.replace('[0]', ''); x.u[name] = gl.getUniformLocation(x.p, name); }
await new Promise((r) => setTimeout(r, 0));
}
}
function use(gl, pr, uniforms) {
gl.useProgram(pr.p);
let unit = 0;
for (const k in uniforms) {
const v = uniforms[k];
const l = pr.u[k];
if (l === undefined) continue;
if (v && v.tex) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v.tex); gl.uniform1i(l, unit++); }
else if (typeof v === 'number') gl.uniform1f(l, v);
else if (v.length === 2) gl.uniform2fv(l, v);
else if (v.length === 3) gl.uniform3fv(l, v);
else if (v.length === 4) gl.uniform4fv(l, v);
else gl.uniform3fv(l, v);
}
}
function texture(gl, w, h, internal = gl.RGBA8, filter = gl.NEAREST) {
const tex = gl.createTexture();
gl.bindTexture(gl.TEXTURE_2D, tex);
gl.texStorage2D(gl.TEXTURE_2D, 1, internal, w, h);
for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
return { tex, w, h };
}
function target(gl, textures, depth) {
const fb = gl.createFramebuffer();
gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
textures.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t.tex, 0));
gl.drawBuffers(textures.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
let rb = null;
if (depth) { rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, textures[0].w, textures[0].h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); }
return { fb, rb, textures, w: textures[0].w, h: textures[0].h };
}
function drop(gl, t) { if (!t) return; t.textures.forEach((x) => gl.deleteTexture(x.tex)); gl.deleteFramebuffer(t.fb); if (t.rb) gl.deleteRenderbuffer(t.rb); }
return{HEAD,program,ready,use,texture,target,drop};})();
const _m5=(()=>{
const lerp = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const norm = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const KEY = [
[-0.30, [.005, .012, .038], [.032, .058, .12], [.04, .07, .14], [.2, .3, .55]],
[-0.10, [.012, .022, .07], [.075, .075, .16], [.12, .06, .12], [.12, .17, .34]],
[0.00, [.045, .08, .2], [.46, .22, .22], [.95, .3, .12], [.55, .2, .14]],
[0.11, [.04, .1, .3], [.74, .37, .24], [1.3, .52, .15], [2.7, 1.2, .48]],
[0.27, [.05, .15, .42], [.56, .5, .52], [1., .58, .26], [3., 1.85, .98]],
[0.70, [.075, .22, .55], [.42, .58, .76], [.45, .45, .4], [2.3, 2.1, 1.85]],
];
function lightAt(time) {
const a = (time - 6) / 12 * Math.PI, e = Math.sin(a) * 0.72;
let i = 0; while (i < KEY.length - 2 && e > KEY[i + 1][0]) i++;
const A = KEY[i], B = KEY[i + 1], t = sm(A[0], B[0], e);
const night = 1 - sm(-0.13, 0.01, e);
const sun = e > -0.048, m = (((time + 12) % 24) - 12) / 12;
const on = sun ? sm(0, 0.09, e) : sm(-0.06, -0.16, e);
const dir = sun ? norm([Math.cos(a) * 0.95, Math.max(e, 0.035) * 1.05, -0.28 + 0.3 * Math.abs(Math.cos(a))])
: norm([-0.01 + m * 0.5, 0.29 - m * m * 0.3, 0.92]);
const color = lerp(A[4], B[4], t).map((c) => c * on);
const around = sun ? sm(-0.048, 0, e) : sm(-0.048, -0.16, e);
const glow = lerp(A[3], B[3], t).map((c) => c * around);
return { dir, color, zen: lerp(A[1], B[1], t), hor: lerp(A[2], B[2], t), glow, night, moon: sun ? 0 : on, lamp: 1 - sm(0.06, 0.3, e) };
}
return{lightAt};})();
const _m6=(()=>{
function camera(scene, v, w, h) {
const f = scene.frame, asp = w / h;
const k = Math.min(1, Math.max(0, (asp - 0.6) / 0.8));
const half = f.tanTall + (f.tanWide - f.tanTall) * k;
const hz = f.horizonTall + (f.horizonWide - f.horizonTall) * k + Math.max(0, Math.min(0.1, (asp - 1.7) * 0.14));
const z = v.zoom;
const base = f.lookTall + (f.lookWide - f.lookTall) * k;
let cx = base, cy = (2 * hz - 1) * half;
const t = 1 - 1 / z;
cx += (f.focus[0] - cx) * t; cy += (f.focus[1] - cy) * t;
cx += v.panx * half * asp * t; cy += v.pany * half * t;
cy -= (v.lift || 0) * 2 * half / z;
return { win: [cx, cy, half * asp / z, half / z], edge: base - half * asp };
}
return{camera};})();
const _m7={default:"uniform float uSeed; uint mx(uint h){h^=h>>16u;h*=2246822507u;h^=h>>13u;h*=3266489909u;h^=h>>16u;return h;} float h1(vec2 p){ivec2 i=ivec2(floor(p));return float(mx(mx(uint(i.x)*2654435761u^uint(int(uSeed)))^uint(i.y))>>8u)*(1./16777215.);} vec3 nd(vec2 p){vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.),du=30.*f*f*(f*(f-2.)+1.); float a=h1(i),b=h1(i+vec2(1,0)),c=h1(i+vec2(0,1)),d=h1(i+vec2(1,1)); return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+d)*u.x*u.y,du*(vec2(b-a,c-a)+(a-b-c+d)*u.yx));} float n2(vec2 p){vec2 i=floor(p),f=p-i,u=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),u.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),u.x),u.y);} const mat2 M2=mat2(.8,.6,-.6,.8); float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n2(p);p=M2*p*2.03;a*=.5;}return s;} "};
const _m8={default:"const float FARZ=20000.; vec2 octEnc(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);vec2 e=n.z>=0.?n.xy:(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return e*.5+.5;} vec3 octDec(vec2 e){e=e*2.-1.;vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));float t=max(-n.z,0.);n.xy+=vec2(n.x>=0.?-t:t,n.y>=0.?-t:t);return normalize(n);} vec2 zEnc(float z){float v=clamp(log(max(z,1.))/log(FARZ),0.,1.)*65535.;float hi=floor(v/256.);return vec2(hi,floor(v-hi*256.))/255.;} float zDec(vec2 c){return exp((c.x*255.*256.+c.y*255.)/65535.*log(FARZ));} float zDepth(float z){return clamp(1.-1./max(z,1.001),0.,1.);} "};
const _m9={default:"out vec2 vUv; void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vUv=p;gl_Position=vec4(p*2.-1.,0,1);} "};
const _m10={default:"uniform sampler2D uNear,uFar; const vec4 NEARB=vec4(-240.,0.,480.,640.),FARB=vec4(-3600.,-200.,7200.,6400.); float H(vec2 p){vec2 a=(p-NEARB.xy)/NEARB.zw; if(a.x>.002&&a.x<.998&&a.y>.002&&a.y<.998)return dot(textureLod(uNear,a,0.).rg,vec2(1)); return dot(textureLod(uFar,(p-FARB.xy)/FARB.zw,0.).rg,vec2(1));} vec3 TN(vec2 p,float e){return normalize(vec3(H(p-vec2(e,0))-H(p+vec2(e,0)),2.*e,H(p-vec2(0,e))-H(p+vec2(0,e))));} float march(vec3 ro,vec3 rd,float tmax){float t=.5,pt=0.,pd=0.; for(int i=0;i<420;i++){vec3 p=ro+rd*t;float d=p.y-H(p.xz); if(d<0.){float k=pd/(pd-d);t=mix(pt,t,k);return t;} pt=t;pd=d;t+=max(.1+t*.0016,d*.34);if(t>tmax||(rd.y>0.&&p.y>1200.))break;} return -1.;} "};
const _m11={default:"uniform vec4 uBox; in vec2 vUv;out vec4 o; void main(){float h=height(uBox.xy+vUv*uBox.zw),c=floor(h/4.)*4.;o=vec4(c,h-c,0,1);} "};
const _m12={default:"uniform vec4 uWin;uniform float uCamH,uMir,uPix; in vec2 vUv;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1; void main(){ vec2 s=uWin.xy+(vUv*2.-1.)*uWin.zw;vec3 rd=vec3(s,1.),ro=vec3(0,uCamH,0); float tw=rd.y<0.?uCamH/-rd.y:1e9;float t;vec3 p; if(uMir>.5){ if(rd.y>=0.){t=march(ro,rd,9000.);if(t<0.)discard;p=ro+rd*t;} else{vec3 r=vec3(rd.x,-rd.y,rd.z),o=ro+rd*tw;t=march(o,r,9000.);if(t<0.)discard;p=o+r*t;t+=tw;} } else { t=march(ro,rd,min(tw,9000.)); if(t<0.){ if(tw>9000.)discard; o0=vec4(0,0,0,3./255.);o1=vec4(octEnc(vec3(0,1,0)),zEnc(tw));gl_FragDepth=zDepth(tw);return;} p=ro+rd*t; } float e=max(max(.25,t*uPix*.9),abs(p.x)<238.&&p.z<636.?.6:7.);vec3 n=TN(p.xz,e); vec3 alb;float mat;surface(p,n,t,alb,n,mat); o0=vec4(alb,mat/255.);o1=vec4(octEnc(n),zEnc(t));gl_FragDepth=zDepth(t); } "};
const _m13={default:"uniform vec4 uWin,uGrid;uniform float uCamH,uMir,uPix,uKind,uLayer;uniform int uRule;uniform float uFirst;uniform vec2 uCols; out vec2 vQ;out float vZ;flat out float vSeed;flat out vec3 vSize; void main(){ int cols=int(uCols.x),id=gl_InstanceID+int(uFirst);vec2 cell=vec2(float(id%cols),float(id/cols)); vec2 key=cell+vec2(uLayer*1000.,float(uRule)*517.); vec2 j=vec2(h1(key),h1(key+vec2(31,7))); vec2 xz=uGrid.xy+(cell+j)*uGrid.zw; if(uRule<4&&abs(xz.x-uWin.x*xz.y)>uWin.z*max(xz.y,0.)+uGrid.z+14.){gl_Position=vec4(2,2,2,1);return;} float hw,ht,base;vec2 at=xz;bool ok=place(uRule,at,key,hw,ht,base);xz=at; if(!ok){gl_Position=vec4(2,2,2,1);return;} vec2 q=vec2((gl_VertexID&1)==0?-1.:1.,(gl_VertexID<2)?0.:1.); vec3 w=vec3(xz.x+q.x*hw,base+q.y*ht,xz.y); float Z=max(w.z,.1),y=uMir>.5?-w.y:w.y; vec2 s=vec2(w.x/Z,(y-uCamH)/Z);vec2 nd=(s-uWin.xy)/uWin.zw; vQ=q;vZ=Z;vSeed=h1(key+vec2(5,91));vSize=vec3(hw,ht,max(hw,ht)/(Z*uPix)); gl_Position=vec4(nd*Z,(zDepth(Z)*2.-1.)*Z,Z); } "};
const _m14={default:"uniform float uKind,uFine;uniform vec3 uTint; in vec2 vQ;in float vZ;flat in float vSeed;flat in vec3 vSize; layout(location=0) out vec4 o0;layout(location=1) out vec4 o1; void put(vec3 a,float m,vec3 n){o0=vec4(a*uTint,m/255.);o1=vec4(octEnc(normalize(n)),zEnc(vZ));gl_FragDepth=zDepth(vZ);} void pine(){ float u=vQ.x,v=vQ.y,S=vSeed*97.,px=vSize.z; float N=floor(11.+vSeed*9.); float side=u<0.?-1.:1.; float droop=.55/N+.035; float au=abs(u+ .06*sin(v*7.+S)*(1.-v)); float tv=(v+au*au*droop*2.2)*N+h1(vec2(S,side*3.))*.6; float k=floor(tv),f=tv-k; float len=pow(clamp(1.-(k/N),0.,1.),.82)*(.62+.55*h1(vec2(k*7.+S,side)))+.035; float fine=px>22.?1.:0.; float nd1=n2(vec2(u*vSize.x*7.+S,v*vSize.y*9.)),nd2=fine*n2(vec2(u*vSize.x*23.-v*vSize.y*side*13.,v*vSize.y*21.+S)); float tip=len*(1.-.62*f*f)+(nd1-.5)*.16+(nd2-.5)*.13*fine; float trunk=.035*(1.-v)+.008; bool leaf=au<tip&&v>.07-au*.05&&v<.995; if(fine>0.&&leaf&&au>.08&&f>.55&&n2(vec2(u*vSize.x*5.+k*13.,v*vSize.y*4.))<.34*(f-.3))leaf=false; if(!leaf){if(au<trunk&&v<.9){put(vec3(.17,.12,.09),2.,vec3(u/trunk*.7,.1,-.7));return;}discard;} float across=clamp(u/max(len,.08),-1.,1.); float up=1.-f; vec3 n=vec3(across*.85+(nd2-.5)*.9,(.95-f*1.5)+(nd1-.5)*.6,-sqrt(max(.08,1.-across*across*.8))); float deep=clamp(au/max(tip,.01),0.,1.); vec3 col=mix(vec3(.035,.085,.075),vec3(.10,.19,.11),deep*.8+nd1*.35); col*=.75+.5*h1(vec2(S,4.)); if(h1(vec2(S,8.))>.9)col=mix(col,vec3(.22,.2,.07),.6); col*=(.72+.28*deep+.15*nd2)*(.42+.72*smoothstep(0.,.85,v)); if(uFine>0.&&px>50.){float su=abs(u)*vSize.x,sv=v*vSize.y;float g=n2(vec2((su+sv*1.7)*9.,(sv-su*.6)*2.6+S)); if(g<.34&&deep>.55)discard;col*=.72+.6*g;n.x+=(g-.5)*side*.7;n.y+=(n2(vec2(su*13.,sv*17.+S))-.5)*.8;} put(col,16.+2.*floor(fract(vSeed*13.7)*60.)+(f<.3&&deep>.35?1.:0.),n); } void stone(){ vec2 p=vec2(vQ.x,vQ.y*2.-1.);float S=vSeed*83.; float a=atan(p.y,p.x);float r=.74+.34*n2(vec2(a*1.9+S,S))+.08*n2(vec2(a*7.,S)); float d=length(p*vec2(1,1.05))/r;if(d>1.)discard; vec3 n=vec3(p/r,-sqrt(max(0.,1.-d*d))); vec2 g=p*vec2(vSize.x,vSize.y)*5.+S; vec3 b=nd(g*.7);vec3 c=nd(g*2.6); n.xy+=b.yz*.28+c.yz*.1;n.y+=.15; vec3 col=mix(vec3(.20,.19,.18),vec3(.38,.33,.27),h1(vec2(S,2.)))*(.7+.55*b.x+.2*c.x); if(c.x>.72&&p.y>.1)col=mix(col,vec3(.17,.2,.07),.7); put(col,4.,n); } void reed(){ float u=vQ.x,v=vQ.y,S=vSeed*71.;bool hit=false;float shade=0.; for(int i=0;i<9;i++){float fi=float(i); float x0=(h1(vec2(S,fi))-.5)*.8,lean=(h1(vec2(fi,S))-.5)*1.3,top=.45+.55*h1(vec2(S+fi,fi)); if(v>top)continue;float t=v/top;float x=x0+lean*t*t; float wd=max(.035*(1.-t),.7/max(vSize.z,1.)); if(abs(u-x)<wd){hit=true;shade=h1(vec2(fi,fi+S));}} if(!hit)discard; put(mix(vec3(.16,.17,.07),vec3(.46,.34,.14),shade)*(.45+.75*v),8.,vec3(u*.5,.5,-.7)); } void main(){ if(uKind<.5)pine();else if(uKind<1.5)stone();else reed(); } "};
const _m15={default:"layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aC;layout(location=3) in vec2 aT; uniform vec4 uWin;uniform float uCamH,uMir; out vec3 vN,vW;out vec4 vC;out vec2 vT;out float vZ; void main(){float Z=aP.z,y=uMir>.5?-aP.y:aP.y;vec2 s=vec2(aP.x/Z,(y-uCamH)/Z);vec2 d=(s-uWin.xy)/uWin.zw; vN=aN;vC=aC;vT=aT;vZ=Z;vW=aP;gl_Position=vec4(d*Z,(zDepth(Z)*2.-1.)*Z,Z);} "};
const _m16={default:"in vec3 vN,vW;in vec4 vC;in vec2 vT;in float vZ; layout(location=0) out vec4 o0;layout(location=1) out vec4 o1; void main(){ vec3 col=vC.rgb,n=normalize(vN);float m=floor(vC.a*255.+.5); if(m==5.){float g=n2(vec2(vT.x*2.2,vT.y*38.));float g2=n2(vec2(vT.x*14.,vT.y*9.));col*=.68+.5*g+.2*g2; n.y+=(g-.5)*.5;} else if(m==7.){vec2 q=vec2(vT.x*3.1,vT.y*3.4);q.x+=h1(vec2(floor(q.y),3.))*1.0;vec2 f=fract(q); col*=.62+.6*h1(floor(q)+vec2(77,0));col*=mix(.5,1.,smoothstep(0.,.22,f.y))*(f.x<.06?.6:1.);n.y+=(f.y-.5)*.35;} else if(m==4.){vec2 q=vec2(vT.x*2.6,vT.y*3.4);q.x+=floor(q.y)*.5;vec2 f=fract(q)-.5; col*=.65+.7*h1(floor(q)+vec2(9,9));if(max(abs(f.x),abs(f.y))>.42)col*=.45;n.xy+=f*.6;} else if(m==6.){vec2 f=fract(vT);float frame=min(min(f.x,1.-f.x),min(f.y,1.-f.y)); col=col*(.75+.35*n2(vT*3.))*(.75+.35*(1.-f.y));if(frame<.07){col=vec3(.12,.08,.05);m=5.;}} o0=vec4(col,m/255.);o1=vec4(octEnc(n),zEnc(vZ));gl_FragDepth=zDepth(vZ); } "};
const _m17={default:"uniform vec3 uL,uLC,uZen,uHor,uGlow;uniform float uNight,uMoon,uMist,uClock,uWind; vec3 skyBase(vec3 d){float y=max(d.y,0.); vec3 c=mix(uHor,uZen,pow(smoothstep(0.,.55,y),.62)); float m=max(dot(d,uL),0.); c+=uGlow*(pow(m,6.)*.32+pow(m,48.)*.45)*(1.-.6*smoothstep(0.,.5,y)); return c;} vec3 sky(vec3 d){ vec3 c=skyBase(d);float y=max(d.y,0.); float m=dot(d,uL); if(uNight>.01){vec2 g=d.xy/(d.z+.35)*170.;vec2 i=floor(g);float r=h1(i+vec2(400,3)); if(r>.975){vec2 o=vec2(h1(i+vec2(1,9)),h1(i+vec2(7,2)))*.6+.2;float s=smoothstep(.22,0.,length(g-i-o));c+=vec3(.75,.82,1.)*s*(r-.975)*55.*uNight*smoothstep(.0,.12,y);} vec2 mw=vec2(d.x*.8+d.y*.6,d.y*.8-d.x*.6);float band=exp(-pow((mw.y-.22)*5.,2.));c+=vec3(.05,.06,.1)*band*fbm(mw*14.)*uNight*2.*smoothstep(0.,.15,y); float md=smoothstep(.99972,.99984,m);c=mix(c,vec3(1.,.97,.9)*(.82+.35*fbm(d.xy*260.)),md*uMoon);c+=vec3(.25,.32,.48)*pow(max(m,0.),900.)*uMoon; } c+=uLC*smoothstep(.99982,.99993,m)*4.*(1.-uNight); if(y>0.){vec2 cp=d.xz/(y+.09);cp.x+=uClock*.004*uWind; float cl=fbm(cp*vec2(.55,1.7)+vec2(3,1))+.5*fbm(cp*vec2(2.1,5.)+fbm(cp*1.3)*1.5)-.25; float cov=smoothstep(.45,.82,cl)*smoothstep(.015,.11,y); float thick=smoothstep(.55,1.,cl); float lm=pow(max(m,0.),3.); vec3 lit=mix(uZen*.9+uHor*.45,uHor*.6+uLC*(.45+.8*lm),1.-thick*.8); c=mix(c,lit,cov*.82*(1.-.55*uNight)); } return c;} "};
const _m18={default:"vec3 air(vec3 col,vec3 p,vec3 eye){ vec3 v=p-eye;float dist=length(v);vec3 d=v/dist; float k=.11;float y0=eye.y,y1=p.y; float avg=abs(y1-y0)<.5?exp(-max(y0,0.)*k*.1):(exp(-max(min(y0,y1),0.)*.012)-exp(-max(max(y0,y1),0.)*.012))/(abs(y1-y0)*.012); float haze=1.-exp(-dist*(.00008+.00042*uMist)*(.35+avg)); vec3 hc=skyBase(normalize(vec3(d.x,.05,d.z))); col=mix(col,hc*(1.-.12*uNight),haze); float low=exp(-max(p.y,0.)/(5.+14.*uMist)); float patchy=smoothstep(.32,.75,fbm(vec2(p.x*.012+uClock*.02*(uWind+.1),p.z*.035))); float sheet=(1.-exp(-max(dist-60.,0.)*.0042))*low*patchy*uMist*1.15; col=mix(col,hc*.72+uHor*.3+uLC*.07,clamp(sheet,0.,.9)); return col;} "};
const _m19={default:"uniform float uSeason,uSnow,uLampOn,uStage,uShadows;uniform vec3 uLamp[3]; float gCast=0.; float shadow(vec3 p,vec3 n,float dist){ if(uStage<2.5)return 1.; if(dot(n,uL)<-.2)return 0.; float s=1.,t=.6+dist*.004;vec3 o=p+n*(.25+dist*.0025); for(int i=0;i<34;i++){vec3 q=o+uL*t;float d=q.y-H(q.xz); s=min(s,clamp(.5+d*9./t,0.,1.));if(s<.02||q.y>1100.)break;t+=max(.7+t*.09,d*.5);} s=s*s*(3.-2.*s); return uStage<3.5?mix(1.,s,uShadows):s;} vec3 lampLight(vec3 p,vec3 n){vec3 a=vec3(0); for(int i=0;i<3;i++){vec3 l=uLamp[i]-p;float r2=dot(l,l);if(r2>2500.)continue; a+=vec3(1.,.55,.2)*(max(dot(n,l*inversesqrt(r2+.01)),0.)*.8+.2)*(i==2?4.:6.)/(3.+r2*.75);} return a*uLampOn;} vec3 shade(vec3 alb,float m,vec3 n,vec3 p,float dist){ float tree=-1.;if(m>15.5){tree=floor((m-16.)*.5)/60.;m=mod(m,2.)<.5?2.:9.;} if(m==6.)return alb*(.5+2.5*uLampOn); float up=n.y; float fall=uSeason*(1.-smoothstep(.1,.6,uSnow)); if(m==8.)alb=mix(alb,alb*vec3(1.75,.93,.5),fall); if(m==1.||m==10.)alb=mix(alb,alb*vec3(1.75,.95,.52),fall); if(m==10.&&n2(p.xz*.06)>.45)alb=mix(alb,vec3(.36,.19,.045),fall*.8); float turned=tree>=0.&&tree<.76?clamp((fall+min(fall*2.,.34)-tree*.9)*1.15,0.,1.):0.; if(turned>0.){float own=fract(tree*7.77+.13); vec3 ochre=mix(vec3(.23,.125,.036),vec3(.42,.245,.062),own); alb=mix(alb,ochre*clamp(dot(alb,vec3(.3,.6,.1))/.12,.5,1.35),turned);} float snow=0.; bool leaf=m==2.||m==9.||m==8.;bool leaf0=m==2.||m==9.; if(uSnow>0.){float g=n2(p.xz*1.7)*.5+n2(p.xz*.23+p.y)*.5; float cap=(m==9.)?.95:(m==2.)?.06:smoothstep(.35,.85,up); snow=clamp((uSnow*1.7-g*.9)*2.2,0.,1.)*cap; if((m==2.||m==9.)&&snow<.5)alb*=1.-.3*uSnow; alb=mix(alb,vec3(.74,.79,.88),snow); if(m==1.||m==10.)n=normalize(n+vec3(nd(p.xz*vec2(.09,.21)).y*.9+nd(p.xz*.5).y*.25,0,nd(p.xz*vec2(.09,.21)).z*.9)*snow*.55);} float nl=dot(n,uL); float dif=leaf?clamp(nl*.65+.35,0.,1.):max(nl,0.); float sh=shadow(p,leaf?vec3(0,1,0):n,dist)*(1.-.9*gCast); vec3 amb=mix(uHor*.45+uZen*.35,uZen*1.25+uHor*.12,clamp(up,0.,1.)); amb*=.55+.45*clamp(up+.6,0.,1.); amb*=mix(.55,1.,smoothstep(0.,2.5,p.y-max(H(p.xz),0.)+(leaf0?0.:2.5))); vec3 fill=mix(amb*(.62+.55*uNight),uZen*vec3(.8,1.15,1.75)+amb*.1,snow*(1.-uNight*.6)); vec3 c=alb*(uLC*dif*sh*(1.85-.55*snow)*mix(vec3(1),vec3(1.12,.97,.78),turned)+fill*mix(vec3(1),vec3(.74,.72,.82),turned)+uHor*.12*max(-up,0.)); if(leaf){float back=pow(max(dot(normalize(p-vec3(0,uCamH,0)),uL),0.),3.);c+=alb*uLC*back*sh*(1.6-.7*turned); c+=uLC*.035*pow(max(dot(n,normalize(uL+vec3(0,0,-1))),0.),6.)*sh;} if((m==1.||m==10.)&&alb.g>.55){c+=uLC*sh*.06*nl;} if(snow>.4&&dist<160.){float g=h1(floor(p.xz*14.));if(g>.995)c+=uLC*sh*(g-.995)*120.;} c+=alb*lampLight(p,n); return c;} "};
const _m20={default:"uniform sampler2D uSR,uSR0;uniform vec4 uWinG0;uniform float uMix;uniform vec3 uLamp[3];uniform float uLampOn,uQ;uniform vec4 uWinG; vec2 gUv(vec2 s){return clamp((s-uWinG.xy)/uWinG.zw*.5+.5,vec2(.001),vec2(.999));} vec2 gUv0(vec2 s){return clamp((s-uWinG0.xy)/uWinG0.zw*.5+.5,vec2(.001),vec2(.999));} vec2 ripple(vec2 p,float dist){ float t=uClock*(.35+uWind),k=.35+1.5*uWind; vec3 a=nd(p*vec2(.35,.9)+vec2(t*.25,-t*.5)); vec3 b=nd(M2*p*vec2(.9,2.2)+vec2(-t*.4,-t*.7)); vec3 c=nd(p*vec2(.07,.19)+vec2(t*.06,-t*.1)); float fade=1./(1.+dist*.012),gust=smoothstep(.35,.7,n2(p*vec2(.018,.045)+vec2(t*.03,0))); return (a.yz*vec2(.35,.9)*fade+b.yz*vec2(.9,2.2)*.35*fade*fade+c.yz*vec2(.07,.19)*1.2)*.045*k*(.35+1.3*gust);} vec3 lampStreak(vec3 p,vec3 n){vec3 a=vec3(0),v=normalize(vec3(0,uCamH,0)-p); for(int i=0;i<3;i++){vec3 l=uLamp[i]-p;float r=length(l);a+=vec3(pow(max(dot(n,normalize(l/r+v)),0.),1500.)*26./(8.+r));}return a;} vec3 lake(vec2 s){ vec3 eye=vec3(0,uCamH,0),rd=normalize(vec3(s,1)); float tw=uCamH/max(-s.y,1e-4);vec3 p=vec3(s.x*tw,0.,tw); vec2 g=ripple(p.xz,tw); vec3 n=normalize(vec3(-g.x,1,-g.y)); vec2 off=vec2(g.x*.35,g.y*1.5)*(1.-.4*smoothstep(60.,400.,tw)); vec4 m=texture(uSR,gUv(s+off*.36)*uQ); if(uMix<1.)m=mix(texture(uSR0,gUv0(s+off*.36)),m,uMix); vec2 rs=s+off*.18; vec3 refl=m.rgb;if(m.a<.995)refl+=(1.-m.a)*sky(normalize(vec3(rs.x,max(-rs.y,.004),1))); float f=.08+.92*pow(1.-max(dot(n,-rd),0.),4.); vec3 deep=(uZen*.16+uHor*.05)*vec3(.45,.85,.9); vec3 c=mix(deep,refl*.9,clamp(f*1.35,0.,.93)); float nh=max(dot(n,normalize(uL-rd)),0.); float spark=smoothstep(.55,.95,n2(p.xz*vec2(2.4,6.)+uClock*2.)); c+=uLC*(pow(nh,900.)*2.2*spark+pow(nh,120.)*.12)*(1.-.5*uNight)*(uL.z>0.?1.:.3); c+=vec3(1.,.55,.2)*lampStreak(p,n)*uLampOn; c=mix(c,c*vec3(.6,.55,.45)+vec3(.05,.045,.03)*(uLC+uHor),smoothstep(-.9,0.,H(p.xz))*.55); return air(c,p,eye);} "};
const _m21={default:"uniform float uSnow,uPrecip;uniform vec3 uSmoke; float flakes(vec2 uv,float sc,float sp){vec2 g=uv*sc;g.y+=uClock*sp;g.x+=sin(g.y*.7)*.3+uClock*uWind*sp*1.6;vec2 i=floor(g),f=g-i; float r=h1(i+vec2(sc,11));if(r>uSnow*.75)return 0.;vec2 c=vec2(h1(i+vec2(3,sc)),h1(i+vec2(sc,3)))*.6+.2; return smoothstep(.16,.02,length(f-c))*(.4+.6*h1(i));} vec3 smoke(vec3 c,vec2 s,float z){ vec2 sm=s-uSmoke.xy; if(sm.y<=0.||sm.y>.22||z<uSmoke.z-6.)return c; float t=sm.y/.22; float cx=sm.x-t*t*(.02+.14*uWind)-(fbm(vec2(sm.y*40.-uClock*.6,3.))-.5)*.035*t; float w=.0035+t*.022;float d=exp(-cx*cx/(w*w))*(1.-t)*smoothstep(0.,.02,t)*(.35+.9*fbm(vec2(cx*120.,sm.y*70.-uClock*1.1))); return mix(c,uHor*.55+uZen*.35+uLC*.18,clamp(d*.75,0.,1.));} vec3 snowfall(vec3 c,vec2 fu){ if(uSnow<=0.)return c; float f=flakes(fu,70.,3.)*.55+flakes(fu,38.,2.4)*.7+flakes(fu,17.,1.8)*.55; c=mix(c,c*.8+uHor*.12,uSnow*.18);return mix(c,uHor*.6+uZen*.4+uLC*.25+.08,clamp(f*uPrecip,0.,1.));} "};
const _m22={default:"uniform sampler2D uG0,uG1,uMask;uniform float uMaskQ;uniform vec4 uWin;uniform float uMir;uniform vec2 uRes;uniform float uHeightLine; out vec4 o; void main(){ vec2 uv=gl_FragCoord.xy/uRes; vec2 s=uWin.xy+(uv*2.-1.)*uWin.zw;vec3 eye=vec3(0,uCamH,0); vec4 a=texture(uG0,uv),b=texture(uG1,uv);float m=floor(a.a*255.+.5); if(uStage<1.5){ if(uMir>.5){o=vec4(0);return;} if(m<.5){o=vec4(.006,.008,.014,1);return;} float z=zDec(b.ba);vec2 xz=vec2(s.x*z,z);float h=m==3.?H(xz):uCamH+s.y*z; float g=h<0.?.012:.035+.8*pow(clamp(h/760.,0.,1.),.55); vec3 c=vec3(g);if(h>2.&&fract(h/40.)<clamp(z*.00002,.02,.12))c*=.6; float mk=uHeightLine*uHeightLine*700.+1.;if(h>0.&&abs(h-mk)<.6+mk*.035)c=vec3(1.,.43,.015); o=vec4(c,1);return;} if(m<.5){ if(uMir>.5){o=vec4(0);return;} if(uStage<3.5){o=vec4(skyBase(normalize(vec3(s,1))),1);return;} vec3 c=sky(normalize(vec3(s,1)));o=vec4(mix(c,skyBase(normalize(vec3(s.x,.03,1)))+uLC*.04,uMist*exp(-max(s.y,0.)*14.)*.6),1);return;} if(m==3.){ if(uStage>5.5){o=vec4(0);return;} float t=uCamH/max(-s.y,1e-4);vec3 q=vec3(s.x*t,0.,t);vec3 w=vec3(.022,.042,.06)*(uLC*.5+uZen*2.+uHor); o=vec4(uStage>3.5?air(w,q,eye):w,1);return;} if(uMir<.5)gCast=texture(uMask,uv*uMaskQ).r; float z=zDec(b.ba);vec3 p=vec3(s.x*z,uCamH+s.y*z,z);if(uMir>.5)p.y=abs(p.y); vec3 c=shade(a.rgb,m,octDec(b.rg),p,z); o=vec4(uStage>3.5?air(c,p,eye):c,1);} "};
const _m23={default:"uniform sampler2D uS,uS0;uniform vec4 uWin;uniform vec2 uRes;uniform float uStage; in vec2 vUv;out vec4 o; void main(){ vec2 s=uWin.xy+(vUv*2.-1.)*uWin.zw; vec4 land=texture(uS,gUv(s)*uQ); if(uMix<1.)land=mix(texture(uS0,gUv0(s)),land,uMix); vec3 c=land.rgb;float z=land.a>.5?1e5:0.; if(land.a<.999&&s.y<0.){c+=(1.-land.a)*lake(s);z=uCamH/-s.y;} else if(land.a<.999&&land.a>0.)c/=land.a; if(uStage>4.5)c=smoke(c,s,z); float gl=0.;for(int i=0;i<2;i++){vec3 l=uLamp[i];vec2 d=s-vec2(l.x/l.z,(l.y-uCamH)/l.z);gl+=exp(-dot(d,d)*1800.)*.5+exp(-dot(d,d)*150.)*.12;} c+=vec3(1.,.55,.2)*gl*uLampOn*(.25+.5*uMist); vec2 fu=(vUv-.5)*vec2(uRes.x/uRes.y,1.); c=snowfall(c,fu); c*=1.-.3*dot(fu*.75,fu*.75); c=max(c,0.)*(.92-.2*uSnow*(1.-uNight*.8)); c=max(mix(vec3(dot(c,vec3(.25,.65,.1))),c,1.04),0.); c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2)); c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.; o=vec4(c,1);} "};
const _m24={default:"uniform vec4 uWin,uGrid;uniform float uCamH,uFirst,uLayer;uniform int uRule;uniform vec2 uCols;uniform vec3 uL; out vec2 vQ;out float vZ; void main(){ int cols=int(uCols.x),id=gl_InstanceID+int(uFirst);vec2 cell=vec2(float(id%cols),float(id/cols)); vec2 key=cell+vec2(uLayer*1000.,float(uRule)*517.); vec2 xz=uGrid.xy+(cell+vec2(h1(key),h1(key+vec2(31,7))))*uGrid.zw; float hw,ht,base;vec2 at=xz; if(!place(uRule,at,key,hw,ht,base)){gl_Position=vec4(2,2,2,1);return;} vec2 d=-uL.xz;float hl=length(d);d/=max(hl,1e-3); float len=min(ht*hl/max(uL.y,.08),ht*3.5); vec2 q=vec2((gl_VertexID&1)==0?-1.:1.,float(gl_VertexID/2)/3.); vec2 p=at+vec2(-d.y,d.x)*q.x*hw*1.15+d*q.y*len; vec3 w=vec3(p.x,max(H(p),0.)+.04,p.y);float Z=max(w.z,.1); vec2 s=vec2(w.x/Z,(w.y-uCamH)/Z);vQ=q;vZ=Z;gl_Position=vec4((s-uWin.xy)/uWin.zw*Z,0,Z); } "};
const _m25={default:"layout(location=0) in vec3 aP; uniform vec4 uWin;uniform float uCamH,uPad;uniform vec3 uL; out vec2 vQ;out float vZ; void main(){vec3 p=aP;float t=min(max(p.y-uPad,0.)/max(uL.y,.08),16.);p.xz-=uL.xz*t;p.y=min(p.y,uPad); float Z=max(p.z,.1);vec2 s=vec2(p.x/Z,(p.y-uCamH)/Z);vQ=vec2(0);vZ=Z;gl_Position=vec4((s-uWin.xy)/uWin.zw*Z,0,Z);} "};
const _m26={default:"uniform sampler2D uG0,uG1;uniform float uScale; in vec2 vQ;in float vZ;out vec4 o; void main(){ ivec2 p=ivec2(gl_FragCoord.xy*uScale);float m=floor(texelFetch(uG0,p,0).a*255.+.5); if(!(m==1.||m==4.||m==8.||m==10.))discard; if(abs(zDec(texelFetch(uG1,p,0).ba)-vZ)>1.2+vZ*.03)discard; float w=(1.-vQ.y*.82)*(.7+.6*abs(fract(vQ.y*7.)-.5)); o=vec4(smoothstep(w,w*.45,abs(vQ.x))*(1.-smoothstep(.75,1.,vQ.y))); } "};
const _m3=(()=>{const { program, ready, use, texture, target, drop }=_m4;const { lightAt }=_m5;const { camera }=_m6;const NOISE=_m7.default;const PACK=_m8.default;const QUAD=_m9.default;const TERRAIN=_m10.default;const HEIGHTBAKE=_m11.default;const GROUND=_m12.default;const SVS=_m13.default;const SFS=_m14.default;const MVS=_m15.default;const MFS=_m16.default;const SKY=_m17.default;const AIR=_m18.default;const LIGHT=_m19.default;const WATER=_m20.default;const WEATHER=_m21.default;const RELIGHT=_m22.default;const FRAME=_m23.default;const CAST_VS=_m24.default;const CAST_MVS=_m25.default;const CAST_FS=_m26.default;
const NEARB = [-240, 0, 480, 640], FARB = [-3600, -200, 7200, 6400];
async function createEngine(gl, scene) {
if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('no float buffers');
const common = NOISE + PACK;
const world = common + TERRAIN + scene.glsl;
const head = 'uniform float uCamH;';
const sources = {
bake: [QUAD, NOISE + 'float H(vec2 p){return 0.;}vec3 TN(vec2 p,float e){return vec3(0,1,0);}\n' + scene.glsl + HEIGHTBAKE],
ground: [QUAD, world + GROUND],
scatter: [world + SVS, common + SFS],
mesh: [common + MVS, common + MFS],
relight: [QUAD, common + TERRAIN + head + SKY + AIR + LIGHT + RELIGHT],
frame: [QUAD, common + TERRAIN + head + SKY + AIR + WATER + WEATHER + FRAME],
cast: [world + CAST_VS, common + CAST_FS],
castMesh: [common + CAST_MVS, common + CAST_FS],
};
const P = {};
for (const [name, [vs, fs]] of Object.entries(sources)) { P[name] = program(gl, vs, fs); await new Promise((r) => setTimeout(r, 0)); }
await ready(gl, Object.values(P));
const stats = { draws: 0, seeds: 0, bakes: 0, relights: 0, frames: 0 };
const made = scene.build();
await new Promise((r) => setTimeout(r, 0));
const vaoNone = gl.createVertexArray(), vaoMesh = gl.createVertexArray(), buf = gl.createBuffer();
gl.bindVertexArray(vaoMesh); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, made.mesh, gl.STATIC_DRAW);
[[0, 3, 0], [1, 3, 3], [2, 4, 6], [3, 2, 10]].forEach(([loc, n, off]) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 48, off * 4); });
gl.bindVertexArray(null);
const lamps = made.lamps.flat(), smoke = [made.smoke[0] / made.smoke[2], (made.smoke[1] - scene.camH) / made.smoke[2], made.smoke[2]];
const tri = () => { gl.bindVertexArray(vaoNone); gl.drawArrays(gl.TRIANGLES, 0, 3); stats.draws++; };
const HS = 1024, maps = () => [texture(gl, HS, HS, gl.RG16F, gl.LINEAR), texture(gl, HS, HS, gl.RG16F, gl.LINEAR)];
const worlds = [{ seed: null, h: maps() }, { seed: null, h: maps() }];
let front = {}, back = {}, W = 0, H = 0, ss = 1, baseSS = 1, tier = 0, quality = 1, outW = 0, outH = 0;
const sharpness = () => (tier > 1 ? Math.max(baseSS, Math.min(baseSS * 1.35, Math.sqrt(3.4e6 / (W * H)))) : baseSS);
function heights(set, seed, steps) {
let w = worlds.find((x) => x.seed === seed);
if (!w) {
w = worlds.find((x) => !front.h || x.h !== front.h) || worlds[0];
w.seed = seed; stats.seeds++;
[NEARB, FARB].forEach((box, i) => steps.push(() => {
const fb = target(gl, [w.h[i]]);
gl.viewport(0, 0, HS, HS); gl.disable(gl.DEPTH_TEST); gl.disable(gl.SCISSOR_TEST);
use(gl, P.bake, { uSeed: seed, uBox: box }); tri();
gl.deleteFramebuffer(fb.fb);
}));
}
set.seed = seed; set.h = w.h;
}
function allocate(set, k) {
const gw = Math.max(2, Math.round(W * k)), gh = Math.max(2, Math.round(H * k));
if (set.G && set.G.w === gw && set.G.h === gh) return;
for (const key of ['G', 'R', 'S', 'SR', 'M']) drop(gl, set[key]);
const rw = Math.max(2, gw >> 1), rh = Math.max(2, gh >> 1);
set.G = target(gl, [texture(gl, gw, gh), texture(gl, gw, gh)], true);
set.R = target(gl, [texture(gl, rw, rh), texture(gl, rw, rh)], true);
set.S = target(gl, [texture(gl, gw, gh, gl.RGBA16F, gl.LINEAR)]);
set.M = target(gl, [texture(gl, gw, gh)]);
set.SR = target(gl, [texture(gl, rw, rh, gl.RGBA16F, gl.LINEAR)]);
}
function paint(steps, T, set, v, cam, mir) {
const base = () => ({ uSeed: set.seed, uNear: set.h[0], uFar: set.h[1], uWin: cam.win, uCamH: scene.camH, uMir: mir, uPix: 2 * cam.win[3] / T.h, uEdge: cam.edge });
const into = (fn) => steps.push(() => {
gl.bindFramebuffer(gl.FRAMEBUFFER, T.fb); gl.viewport(0, 0, T.w, T.h); gl.disable(gl.SCISSOR_TEST); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS);
fn(); gl.bindVertexArray(null);
});
for (let i = 0; i < 4; i++) into(() => {
const y0 = Math.floor(T.h * i / 4), y1 = Math.floor(T.h * (i + 1) / 4);
if (!i) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); }
gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y0, T.w, y1 - y0); use(gl, P.ground, base()); tri(); gl.disable(gl.SCISSOR_TEST);
});
if (set.layer < 5) return;
scene.scatter.forEach((s, layer) => {
if ((s.tier || 0) > set.tier) return;
const n = s.cols * s.rows;
for (let first = 0; first < n; first += 8000) into(() => {
gl.bindVertexArray(vaoNone);
use(gl, P.scatter, { ...base(), uKind: s.shape, uTint: s.tint || [1, 1, 1], uLayer: layer, uGrid: s.grid, uCols: [s.cols, s.rows], uFirst: first, uFine: set.tier ? 1 : 0 });
gl.uniform1i(P.scatter.u.uRule, s.kind);
gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.min(8000, n - first)); stats.draws++;
});
});
into(() => {
gl.bindVertexArray(vaoMesh);
use(gl, P.mesh, { uSeed: set.seed, uWin: cam.win, uCamH: scene.camH, uMir: mir });
gl.drawArrays(gl.TRIANGLES, 0, made.mesh.length / 12); stats.draws++;
});
}
function cast(set, v, w, h) {
const L = lightAt(v.time).dir, base = { uSeed: set.seed, uNear: set.h[0], uFar: set.h[1], uWin: set.cam.win, uCamH: scene.camH, uL: L, uG0: set.G.textures[0], uG1: set.G.textures[1], uEdge: set.cam.edge };
gl.bindFramebuffer(gl.FRAMEBUFFER, set.M.fb); gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.SCISSOR_TEST);
gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
if (!set.tier || set.layer < 5) return;
gl.enable(gl.BLEND); gl.blendEquation(gl.MAX);
gl.bindVertexArray(vaoNone);
scene.scatter.forEach((s, layer) => {
if (!s.casts || (s.tier || 0) > set.tier) return;
use(gl, P.cast, { ...base, uGrid: s.grid, uCols: [s.cols, s.rows], uLayer: layer, uFirst: 0, uScale: set.G.w / w });
gl.uniform1i(P.cast.u.uRule, s.kind);
gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 8, s.cols * s.rows); stats.draws++;
});
gl.bindVertexArray(vaoMesh);
use(gl, P.castMesh, { ...base, uPad: scene.pad ?? 1.38, uScale: set.G.w / w });
gl.drawArrays(gl.TRIANGLES, 0, made.mesh.length / 12); stats.draws++;
gl.bindVertexArray(null); gl.disable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD);
}
function lightUniforms(v) {
const L = lightAt(v.time);
return { uL: L.dir, uLC: L.color, uZen: L.zen, uHor: L.hor, uGlow: L.glow, uNight: L.night, uMoon: L.moon, uLampOn: v.layer < 5 ? 0 : Math.max(L.lamp, v.snow * 0.75), uStage: v.layer, uHeightLine: v.heightLine, uShadows: v.shadows, uMist: v.mist, uWind: v.wind, uSnow: v.snow, uSeason: v.season, uCamH: scene.camH };
}
const setLamps = (p) => p.u.uLamp && gl.uniform3fv(p.u.uLamp, lamps);
return {
stats, scene,
get canFade() { return !!back.lit && back.cam.win.every((x, i) => Math.abs(x - front.cam.win[i]) < 1e-3); },
size(w, h, superSample) { W = w; H = h; baseSS = superSample; ss = sharpness(); outW = w; outH = h; },
setTier(t) { tier = t; ss = sharpness(); },
output(w, h) { outW = w; outH = h; },
get shown() { return front.cam ? { win: front.cam.win, seed: front.seed, w: front.G.w, h: front.G.h } : null; },
job(v, coarse = false) {
const steps = [], set = back;
allocate(set, coarse ? 0.5 : ss);
heights(set, v.seed, steps);
set.cam = camera(scene, v, W, H); set.tier = coarse ? 0 : tier; set.lit = false; set.layer = v.layer; set.W = W; set.H = H;
paint(steps, set.G, set, v, set.cam, 0); paint(steps, set.R, set, v, set.cam, 1);
steps.push(() => { stats.bakes++; back = front; front = set; });
return steps;
},
sync() {
const px = new Uint8Array(4), f = new Float32Array(4);
for (const [t, data, type] of [[front.G, px, gl.UNSIGNED_BYTE], [front.R, px, gl.UNSIGNED_BYTE], [front.S, f, gl.FLOAT], [front.SR, f, gl.FLOAT]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.readPixels(0, 0, 1, 1, gl.RGBA, type, data); }
gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
},
read() {
const G = front.G, out = [new Uint8Array(G.w * G.h * 4), new Uint8Array(G.w * G.h * 4)];
gl.bindFramebuffer(gl.FRAMEBUFFER, G.fb);
out.forEach((a, i) => { gl.readBuffer(gl.COLOR_ATTACHMENT0 + i); gl.readPixels(0, 0, G.w, G.h, gl.RGBA, gl.UNSIGNED_BYTE, a); });
return { w: G.w, h: G.h, win: front.cam.win, g0: out[0], g1: out[1] };
},
relight(v, q = 1) {
if (!front.cam) return;
quality = q;
const u = { ...lightUniforms(v), uSeed: front.seed, uNear: front.h[0], uFar: front.h[1], uWin: front.cam.win, uClock: 0 };
cast(front, v, Math.round(front.G.w * q), Math.round(front.G.h * q));
front.lit = true; front.v = { ...v };
for (const [S, G, mir] of [[front.S, front.G, 0], [front.SR, front.R, 1]]) {
const w = Math.round(S.w * q), h = Math.round(S.h * q);
gl.bindFramebuffer(gl.FRAMEBUFFER, S.fb); gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST);
use(gl, P.relight, { ...u, uMir: mir, uG0: G.textures[0], uG1: G.textures[1], uMask: front.M.textures[0], uRes: [w, h], uMaskQ: q });
setLamps(P.relight); tri();
}
stats.relights++;
},
frame(now, clock = 0, precip = 1, mix = 1, held = false) {
const v = held && front.v ? front.v : now;
if (!front.cam) return;
const cam = camera(scene, v, front.W, front.H), old = mix < 1 && back.lit ? back : front;
gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, outW, outH); gl.disable(gl.DEPTH_TEST);
use(gl, P.frame, { ...lightUniforms({ ...v, layer: front.layer }), uSeed: front.seed, uNear: front.h[0], uFar: front.h[1], uS: front.S.textures[0], uSR: front.SR.textures[0], uWin: cam.win, uWinG: front.cam.win, uQ: quality, uS0: old.S.textures[0], uSR0: old.SR.textures[0], uWinG0: old.cam.win, uMix: old === front ? 1 : mix, uRes: [outW, outH], uClock: clock, uSmoke: smoke, uPrecip: precip });
setLamps(P.frame); tri();
stats.frames++;
},
};
}
return{createEngine};})();
const _m27=(()=>{
const LADDER = [1, 0.75, 0.55, 0.4];
function createScheduler(engine, values, opts) {
const PLAY = opts.play ?? 8, gl = opts.gl, FADE = 450;
let raf = 0, stale = { bake: true, light: true }, job = null, jobAt = 0, fence = null, waited = 0, gaps = null, camAt = -1e9, pokedAt = 0, last = 0, clock = opts.clock ?? 3;
let hold = false, slow = [], still = false, first = true, lightQ = 1, stopped = false, owed = 0, rung = 0, scale = 1, count = 0, asked = -1, fadeAt = -1e9, burst = 2;
let tier = opts.tier ?? 0, settled = opts.tier !== undefined, paintMs = 0, earn = false;
engine.setTier(tier);
const moving = () => !still && !opts.hidden() && (values.wind > 0 || values.snow > 0) && (performance.now() - pokedAt) / 1000 < PLAY;
const unfinished = (f) => f && gl.clientWaitSync(f, 0, 0) === gl.TIMEOUT_EXPIRED;
const mark = () => { const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); return f; };
function slices(gap) {
const late = unfinished(fence), onTime = gap > 0 && gap < 22;
if (late && !onTime && ++waited < 3) return;
if (fence) { gl.deleteSync(fence); fence = null; burst = !late || onTime ? Math.min(16, burst * 2) : 4; }
waited = 0;
for (let i = 0; i < burst && job.length; i++) job.shift()();
if (job.length) fence = mark();
}
function judge() {
const onTime = Math.max(...gaps) <= 34;
gaps = null;
if (settled) return;
const t = performance.now(); engine.relight(values, 1); engine.sync(); const cost = performance.now() - t;
if (tier > 0 && (!onTime || cost > 45)) { tier--; settled = true; }
else if (onTime && cost < 25 && paintMs < 600 && rung === 0 && !still && tier < 2) tier++;
else { settled = true; return; }
engine.setTier(tier); stale.bake = true; camAt = -1e9; opts.onTier?.(tier);
}
function tick(now) {
raf = 0;
if (stopped || opts.hidden()) return;
count++;
const gap = last ? now - last : 0;
last = now;
let worked = false, relit = false;
if (gaps && gap) { gaps.push(gap); if (gaps.length >= 3) judge(); }
if (stale.bake && (first || stale.world)) {
const rough = engine.job(values, true); while (rough.length) rough.shift()();
job = null; stale.world = false; first = false; stale.light = true; camAt = now - 1000; worked = true;
} else if (stale.bake && now - camAt > 150) {
if (!job) { job = engine.job(values); jobAt = now; fadeAt = -1e9; burst = 2; }
slices(gap); worked = true;
if (!job.length) { job = null; hold = false; stale.bake = false; stale.light = false; paintMs = now - jobAt; lightQ = 1; engine.relight(values, 1); relit = true; fadeAt = still || !engine.canFade ? -1e9 : now; earn = true; opts.onFull?.(tier); }
}
const busy = performance.now() - pokedAt < 250;
if (stale.light && !hold) { lightQ = busy ? 0.6 : 1; engine.relight(values, lightQ); stale.light = false; worked = relit = true; }
else if (lightQ < 1 && !busy && !job && !hold) { lightQ = 1; engine.relight(values, 1); worked = relit = true; }
const run = moving(), mix = Math.min(1, (now - fadeAt) / FADE);
if (run) clock += Math.min(0.1, gap / 1000);
const want = run ? LADDER[rung] : 1;
if (want !== scale) { scale = want; opts.onScale(scale); }
if (!job || run || relit || mix < 1 || asked >= 0) engine.frame(values, clock, 1, mix, hold);
if (earn && mix >= 1) { earn = false; if (!settled) gaps = []; }
const lag = asked >= 0 ? count - asked : 0; asked = -1;
opts.onFrame?.({ worked, run, lag, rung: still ? LADDER.length : rung });
if (run && !job && !stale.bake && gap && gap < 1500) slow.push(gap); else if (!run) slow = [];
if (slow.length >= 6 && slow.reduce((a, b) => a + b, 0) > 1500) {
const p80 = [...slow].sort((a, b) => a - b)[Math.floor(slow.length * 0.8)];
slow = [];
if (p80 > 40) { if (rung < LADDER.length - 1) rung++; else still = true; opts.onSlow?.(p80, still ? LADDER.length : rung); }
}
if (run || stale.bake || (stale.light && !hold) || lightQ < 1 || mix < 1 || gaps || earn) { owed = 2; raf = requestAnimationFrame(tick); }
else if (owed > 0) { owed--; raf = requestAnimationFrame(tick); }
else { last = 0; slow = []; opts.onRest?.(); }
}
const wake = () => { if (!raf && !stopped) raf = requestAnimationFrame(tick); };
return {
poke(what) {
pokedAt = performance.now(); fadeAt = -1e9; gaps = null; if (asked < 0) asked = count;
if (what === 'world') { stale.bake = stale.world = true; job = null; }
if (what === 'camera') { stale.bake = true; job = null; camAt = pokedAt; }
if (what === 'light') stale.light = true;
if (what === 'layer') { stale.bake = true; job = null; hold = true; camAt = -1e9; }
wake();
},
wake() { last = 0; slow = []; wake(); },
setStill(on) { still = on; wake(); },
get still() { return still; },
stop() { stopped = true; cancelAnimationFrame(raf); raf = 0; },
};
}
return{LADDER,createScheduler};})();
const _m2=(()=>{const { createEngine }=_m3;const { createScheduler }=_m27;
function createHost(scene, send) {
let canvas, gl, engine = null, sched = null, values, box, shownBox, scaled = 1, opts, hidden = false, still = false, live = false, ext = null, stopped = false;
const state = (more) => send({ type: 'state', stats: engine && { ...engine.stats }, still: sched?.still, ...more });
function fit(scale) {
scaled = scale;
const w = Math.max(2, Math.round(shownBox.w * scale)), h = Math.max(2, Math.round(shownBox.h * scale));
if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
engine.output(w, h);
}
async function start() {
gl = gl || canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: !!opts.preserve, powerPreference: 'default' });
if (!gl) return send({ type: 'fail', why: 'no-webgl2' });
try {
const made = await createEngine(gl, scene);
if (gl.isContextLost()) return;
engine = made; live = false; send({ type: 'compiled' });
shownBox = box; canvas.width = box.w; canvas.height = box.h; engine.size(box.w, box.h, box.ss);
sched = createScheduler(engine, values, {
gl, play: opts.play, clock: opts.clock, tier: opts.tier, hidden: () => hidden, onScale: fit,
onTier: (tier) => send({ type: 'tier', tier }),
onFrame: (info) => { if (!live) { live = true; send({ type: 'live' }); } state({ resting: false, run: info.run, rung: info.rung, lag: info.lag || undefined }); },
onFull: (tier) => { shownBox = box; fit(scaled); send({ type: 'full', shown: engine.shown, tier }); },
onRest: () => state({ resting: true }),
onSlow: (ms, rung) => send({ type: 'slow', ms: Math.round(ms), rung }),
});
sched.setStill(still);
sched.poke('camera');
} catch (e) { send({ type: 'fail', why: 'error', message: String(e) }); }
}
function bench() {
const timed = (fn) => { engine.sync(); const t = performance.now(); fn(); engine.sync(); return performance.now() - t; };
const med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
const paintAll = () => { const job = engine.job(values); while (job.length) job.shift()(); };
shownBox = box; fit(1); paintAll(); engine.relight(values);
const idle = [];
for (let i = 0; i < 5; i++) idle.push(timed(() => {}));
const bakes = [], relights = [], frames = [];
for (let i = 0; i < 3; i++) bakes.push(timed(() => { paintAll(); engine.relight(values); }));
const d0 = engine.stats.draws; paintAll(); const perBake = engine.stats.draws - d0;
engine.relight(values);
for (let i = 0; i < 7; i++) relights.push(timed(() => engine.relight({ ...values, time: values.time + i * 0.01 })));
engine.relight(values);
for (let i = 0; i < 5; i++) frames.push(timed(() => { for (let k = 0; k < 10; k++) engine.frame(values, 3 + k / 60); }));
send({ type: 'bench', idle: med(idle), bake: med(bakes), relight: med(relights), frame: Math.max(0, med(frames) - med(idle)) / 10, perBake, shown: engine.shown, size: [canvas.width, canvas.height] });
}
return {
receive(m) {
if (m.type === 'init') {
send({ type: 'hello' });
canvas = m.canvas; values = m.values; box = m.box; opts = m.opts; hidden = m.hidden; still = m.still;
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); sched?.stop(); engine = sched = null; send({ type: 'lost' }); });
canvas.addEventListener('webglcontextrestored', () => { if (!stopped) start(); });
start(); return;
}
if (m.type === 'set') { Object.assign(values, m.values); sched?.poke(m.kind); }
else if (m.type === 'size') { box = m.box; if (engine) { engine.size(box.w, box.h, box.ss); engine.output(canvas.width, canvas.height); sched.poke('camera'); } }
else if (m.type === 'still') { still = m.on; sched?.setStill(still); }
else if (m.type === 'hidden') { hidden = m.on; if (!hidden) sched?.wake(); }
else if (m.type === 'bench') bench();
else if (m.type === 'lose') { ext = gl.getExtension('WEBGL_lose_context'); ext.loseContext(); }
else if (m.type === 'restore') ext?.restoreContext();
else if (m.type === 'stop') { stopped = true; sched?.stop(); gl?.getExtension('WEBGL_lose_context')?.loseContext(); engine = sched = null; }
},
};
}
return{createHost};})();
const _m28=(()=>{const { lightAt }=_m5;const { camera }=_m6;
function still(g, scene, v, w, h, quick) {
const L = lightAt(v.time), view = camera(scene, v, w, h), cam = view.win;
let n = v.seed * 2654435761 >>> 0;
const rnd = () => ((n = Math.imul(n ^ (n >>> 15), 2246822519) + 1013904223 >>> 0) / 4294967296);
const col = (c, k = 1) => 'rgb(' + c.map((x) => { x *= k * 0.92; return Math.round(255 * Math.pow(Math.max(0, Math.min(1, x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14))), 1 / 2.2)); }) + ')';
const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const X = (x, z) => ((x / z - cam[0]) / cam[2] * 0.5 + 0.5) * w;
const Y = (y, z) => (0.5 - ((y - scene.camH) / z - cam[1]) / cam[3] * 0.5) * h;
const lit = (a, k = 1) => a.map((x, i) => x * (L.color[i] * 0.55 * k + L.zen[i] * 1.1 + L.hor[i] * 0.3));
const air = (c, t) => mix(c, L.hor, t);
const col2 = (c) => col(c).match(/\d+/g).map(Number);
scene.still({ g, w, h, v, quick, edge: view.edge, L, rnd, col, col2, mix, lit, air, X, Y, horizon: Y(scene.camH, 1) });
}
return{still};})();
const _m29=(()=>{
const DEFAULTS = { seed: 7, time: 17.15, mist: 0.38, snow: 0, wind: 0.25, season: 0, zoom: 1, panx: 0, pany: 0, layer: 6, heightLine: 0.3, shadows: 1, lift: 0 };
const RANGE = { seed: [1, 999999], time: [0, 24], mist: [0, 1], snow: [0, 1], wind: [0, 1], season: [0, 1], zoom: [1, 3.5], panx: [-1, 1], pany: [-1, 1], layer: [1, 6], heightLine: [0, 1], shadows: [0, 1], lift: [0, 0.35] };
function clampValue(k, v) { const r = RANGE[k]; v = +v; if (!r || !isFinite(v)) return DEFAULTS[k]; return Math.min(r[1], Math.max(r[0], k === 'seed' || k === 'layer' ? Math.round(v) : v)); }
function fromHash(hash, base = DEFAULTS) {
const out = { ...base };
for (const part of String(hash || '').replace(/^#/, '').split('&')) { const [k, v] = part.split('='); if (k in RANGE) out[k] = clampValue(k, v); }
return out;
}
const toHash = (v) => '#' + Object.keys(RANGE).map((k) => k + '=' + Math.round(v[k] * 1000) / 1000).join('&');
return{DEFAULTS,clampValue,fromHash,toHash};})();
const _m1=(()=>{const { createHost }=_m2;const { still }=_m28;const { clampValue }=_m29;
const APP = self.document?.currentScript?.src;
function serveWorker(scene) {
const host = createHost(scene, (m) => postMessage(m));
onmessage = (e) => host.receive(e.data);
}
function createStage(box, scene, values, hooks = {}) {
const flat = box.querySelector('canvas.still');
let live = box.querySelector('canvas.live');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const times = { start: performance.now() };
const state = { stats: null, resting: false, rung: 0, lag: 0, still: false, rungs: [], thread: 'page', tier: 0, tries: 0 };
let send = null, lowPower = false, failed = '';
const wantStill = () => motion.matches || lowPower || !!navigator.connection?.saveData;
function size() {
const r = box.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
let w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr));
const cap = Math.sqrt(Math.min(1, 2.6e6 / (w * h)));
w = Math.round(w * cap); h = Math.round(h * cap);
return { w, h, ss: Math.min(dpr < 1.5 ? 1.5 : 1, Math.sqrt(3.2e6 / (w * h))) };
}
function drawFlat(quick) {
let { w, h } = size();
if (quick) { w = Math.round(w / 2); h = Math.round(h / 2); }
flat.width = w; flat.height = h;
still(flat.getContext('2d', { willReadFrequently: true }), scene, values, w, h, quick);
}
function showFlat(why) { delete box.dataset.busy; failed = why; drawFlat(); box.dataset.mode = 'still'; box.dataset.why = why; hooks.onMode?.('still', why); }
const WAITS = [400, 1200, 3000];
let generation = 0, retry = 0, hello = 0, noThread = false, gone = false, drop = () => {};
const newCanvas = () => { const fresh = live.cloneNode(); live.replaceWith(fresh); live = fresh; };
function restart() {
drop(); send = null;
newCanvas();
start();
}
addEventListener('pagehide', () => {
gone = true; generation++; clearTimeout(retry); clearTimeout(hello);
drop(); drop = () => {}; send = null;
newCanvas(); flat.width = flat.height = 0; box.dataset.mode = 'still';
});
addEventListener('pageshow', (e) => {
if (!e.persisted || !gone) return;
gone = false; failed = ''; state.tries = 0; drawFlat(true);
start();
});
function leaveThread() { clearTimeout(hello); noThread = true; restart(); }
function again(wait) {
clearTimeout(retry);
if (state.tries >= WAITS.length) return;
retry = setTimeout(() => {
state.tries++; box.dataset.tries = state.tries;
restart();
}, wait);
}
function onMessage(m) {
if (m.type === 'hello') { clearTimeout(hello); return; }
if (m.type === 'fail' && state.thread === 'second') { if (m.message) console.warn(m.message); leaveThread(); return; }
if (m.type === 'state') {
if (m.stats) state.stats = m.stats;
state.resting = !!m.resting; state.still = m.still;
if (m.lag) state.lag = m.lag;
if (m.rung !== undefined) state.rung = m.rung;
hooks.onState?.(state, m);
} else if (m.type === 'compiled') { times.compiled = performance.now(); box.dataset.step = 'ready'; }
else if (m.type === 'live') { clearTimeout(retry); box.dataset.mode = 'live'; box.dataset.step = 'rough'; delete box.dataset.why; failed = ''; times.first = performance.now(); hooks.onMode?.('live'); }
else if (m.type === 'full') { delete box.dataset.busy; times.full ??= performance.now(); box.dataset.step = 'sharp'; state.shown = m.shown; state.tier = m.tier; hooks.onFull?.(); }
else if (m.type === 'tier') state.tier = m.tier;
else if (m.type === 'slow') { box.dataset.slow = m.ms; state.rung = m.rung; state.rungs.push(m.rung); }
else if (m.type === 'lost') { showFlat('context-lost'); again(2500); }
else if (m.type === 'fail') { if (m.message) console.warn(m.message); showFlat(m.why); if (m.why === 'no-webgl2') again(WAITS[state.tries] ?? 0); }
else if (m.type === 'bench') hooks.onBench?.(m);
}
function start() {
if (gone || send) return;
const init = { type: 'init', values: { ...values }, box: size(), hidden: unseen(), still: wantStill(), opts: { play: hooks.play, clock: hooks.clock, preserve: hooks.preserve, tier: hooks.tier } };
box.dataset.tries = state.tries; box.dataset.step = 'starting';
const mine = ++generation, hear = (m) => { if (mine === generation) onMessage(m); };
let worker = null, off = null;
try {
if (noThread || !live.transferControlToOffscreen || !new OffscreenCanvas(1, 1).getContext) throw 0;
worker = new Worker(APP);
worker.onmessage = (e) => hear(e.data);
worker.onerror = () => hear({ type: 'fail', why: 'error' });
off = live.transferControlToOffscreen();
worker.postMessage({ ...init, canvas: off }, [off]);
send = (m) => worker.postMessage(m); drop = () => worker.terminate(); state.thread = 'second';
hello = setTimeout(() => { if (mine === generation) leaveThread(); }, 4000);
} catch (e) {
worker?.terminate();
if (off) newCanvas();
const host = createHost(scene, hear);
send = (m) => host.receive(m); drop = () => host.receive({ type: 'stop' }); state.thread = 'page';
send({ ...init, canvas: live });
}
}
motion.addEventListener?.('change', () => send?.({ type: 'still', on: wantStill() }));
let seen = true;
const unseen = () => document.hidden || !seen;
document.addEventListener('visibilitychange', () => send?.({ type: 'hidden', on: unseen() }));
new IntersectionObserver((list) => { seen = list[list.length - 1].isIntersecting; send?.({ type: 'hidden', on: unseen() }); }).observe(box);
navigator.getBattery?.().then((b) => {
const read = () => { lowPower = !b.charging && b.level <= 0.2; send?.({ type: 'still', on: wantStill() }); };
b.addEventListener('levelchange', read); b.addEventListener('chargingchange', read); read();
}).catch(() => {});
let pending = 0, was = '';
new ResizeObserver(() => {
cancelAnimationFrame(pending);
pending = requestAnimationFrame(() => {
const s = size(), key = s.w + 'x' + s.h;
if (box.dataset.mode === 'still') drawFlat(!failed);
if (was && key !== was) send?.({ type: 'size', box: s });
was = key;
});
}).observe(box);
drawFlat(true); box.dataset.mode = 'still'; times.still = performance.now();
requestAnimationFrame(() => { times.shown = performance.now(); setTimeout(start, 0); });
const KIND = { seed: 'world', zoom: 'camera', panx: 'camera', pany: 'camera', wind: 'motion', time: 'light', mist: 'light', snow: 'light', season: 'light', heightLine: 'light', shadows: 'light', lift: 'camera' };
return {
values, times, state,
set(key, value) {
const was = values[key];
values[key] = clampValue(key, value);
state.resting = false;
const kind = key === 'layer' ? ((was < 5) === (values[key] < 5) ? 'light' : 'layer') : KIND[key];
if (send && !failed && kind === 'layer') box.dataset.busy = 1;
if (send && !failed) send({ type: 'set', values: { [key]: values[key] }, kind }); else drawFlat(!failed);
},
send: (m) => { state.resting = false; send?.(m); },
setMany(changes) {
const next = {}; let repaint = false;
for (const key in changes) {
const value = clampValue(key, changes[key]), was = values[key];
if (value === was) continue;
if (key === 'layer' ? (was < 5) !== (value < 5) : KIND[key] === 'camera') repaint = true;
values[key] = next[key] = value;
}
if (!Object.keys(next).length) return;
state.resting = false;
if (!send || failed) return drawFlat(!failed);
if (repaint) box.dataset.busy = 1;
send({ type: 'set', values: next, kind: repaint ? 'layer' : 'light' });
},
};
}
return{serveWorker,createStage};})();
const _m31={default:"float cap(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h);} float lakeSd(vec2 p){ float z=p.y; float c=26.*sin(z/170.);float w=mix(52.,135.,smoothstep(20.,210.,z))*(1.-.82*smoothstep(300.,520.,z)); float wob=(fbm(p*.045)-.5)*16.+(fbm(p*.19)-.5)*4.; float d=abs(p.x-c)-w+wob; d=max(d,z-500.+wob*3.); float pen=min(length((p-vec2(17,62))*vec2(1,1.15))-17.,cap(p,vec2(22,64),vec2(120,82))-13.); d=max(d,-(pen+wob*.35)); float fg=min(cap(p,vec2(-52,8),vec2(-17,27))-6.5,cap(p,vec2(48,6),vec2(27,32))-6.); d=max(d,-(fg+wob*.25)); return d;} float peak(vec2 p,vec2 c,float h,float r){vec2 q=p-c;q+=(vec2(fbm(p*.0021),fbm(p*.0021+7.))-.5)*r*.75;float k=length(q)/r;return h*pow(max(0.,1.-k*.62),2.3);} float height(vec2 p){ float d=lakeSd(p); if(d<0.)return max(d*.22,-6.); float h=min(d,9.)*.13+max(d-9.,0.)*.035+(fbm(p*.11)-.5)*1.3*smoothstep(0.,9.,d); float away=smoothstep(25.,330.,d)*smoothstep(120.,420.,p.y); h+=away*(20.+115.*fbm(p*.0042+3.))*smoothstep(0.,260.,d); float far=smoothstep(520.,1500.,p.y+abs(p.x)*.55); if(far>0.){ float m=peak(p,vec2(-330,2500),690.,780.)+peak(p,vec2(930,3200),560.,900.)+peak(p,vec2(-1650,2900),520.,1000.)+peak(p,vec2(150,4200),480.,1300.)+peak(p,vec2(1700,2300),470.,800.)+peak(p,vec2(-900,1500),210.,520.)+peak(p,vec2(950,1350),250.,520.); vec2 q=p*.0031,dq=vec2(0);float a=1.,s=0.; for(int i=0;i<8;i++){vec3 n=nd(q);float r=1.-abs(n.x*2.-1.);dq+=n.yz*(n.x>.5?-1.:1.);s+=a*r*r/(1.+dot(dq,dq)*.35);a*=.5;q=M2*q*2.02;} h+=far*(m*(.7+.3*s)+(s-.62)*(40.+min(m,300.)*.34)); } float pad=1.-smoothstep(6.,13.,length((p-vec2(11.5,56))*vec2(.85,1))); h=mix(h,1.35,pad*smoothstep(-.5,3.,d)); return h;} void surface(vec3 p,vec3 n0,float t,out vec3 alb,inout vec3 n,out float mat){ float detail=1./(1.+t*.012); vec3 a=nd(p.xz*1.3+p.y),b=nd(p.xz*.23+p.y*.4),c=nd(vec2(p.x*.045+p.z*.02,p.y*mix(.11,.035,smoothstep(300.,900.,t)))); float big=fbm(p.xz*.006); mat=1.; float steep=1.-n0.y; vec3 rock=mix(vec3(.17,.155,.16),vec3(.34,.28,.25),big)*(.75+.5*c.x); rock*=.9+.2*n2(vec2((p.x+p.z)*.02,p.y*mix(.09,.03,smoothstep(300.,900.,t))+fbm(p.xz*.01)*6.)); vec3 soil=mix(vec3(.10,.085,.055),vec3(.21,.16,.085),a.x); vec3 grass=mix(vec3(.075,.105,.035),vec3(.24,.20,.07),smoothstep(.35,.75,fbm(p.xz*.09))); float g=smoothstep(.45,.2,steep)*smoothstep(.15,1.2,p.y)*smoothstep(260.,130.,p.y); alb=mix(soil,grass*(.7+.6*a.x),g); alb=mix(alb,rock,max(smoothstep(.28,.45,steep),smoothstep(170.,330.,p.y))); float forest=smoothstep(1.5,8.,p.y)*smoothstep(250.+180.*big,150.,p.y)*smoothstep(.62,.35,steep)*smoothstep(1050.,1350.,p.z+abs(p.x)*.3); if(forest>0.){float sp=n2(p.xz*.19)*.6+n2(p.xz*.07)*.4;alb=mix(alb,mix(vec3(.022,.05,.045),vec3(.07,.11,.06),sp),forest*smoothstep(.2,.42,fbm(p.xz*.011)));mat=10.;n=normalize(n+vec3(sp-.5,0,n2(p.xz*.31)-.5)*1.3*forest);} if(p.y<.5){float peb=n2(p.xz*3.4);alb=mix(vec3(.15,.13,.11),vec3(.36,.31,.25),peb)*mix(.45,1.,smoothstep(0.,.45,p.y));detail*=1.6;} n=normalize(n+vec3(b.y*.22+a.y*.3*detail,0,b.z*.22+a.z*.3*detail)*(mat==10.?.3:1.)*(.4+.6*smoothstep(.1,.4,steep))); float line=165.+110.*big+45.*c.x; float snowy=smoothstep(line,line+55.,p.y)*smoothstep(.62,.40,steep+(b.x-.5)*.35+(c.x-.5)*.3); float gully=smoothstep(line-60.,line+20.,p.y)*smoothstep(.62,.8,nd(vec2(p.x*.024+fbm(p.xz*.004)*5.,p.y*.006)).x)*smoothstep(.75,.45,steep); snowy=clamp(max(snowy,gully*.9),0.,1.); if(snowy>0.){alb=mix(alb,vec3(.86,.88,.93),snowy);n=normalize(mix(n,n0,snowy*.6));mat=snowy>.5?1.:mat;} } uniform float uEdge; bool place(int kind,inout vec2 xz,vec2 key,out float hw,out float ht,out float base){ float d=lakeSd(xz),r=h1(key+vec2(13,57)),r2=h1(key+vec2(71,3)); base=H(xz);hw=0.;ht=0.; if(kind==0){ float zc=xz.y+abs(xz.x)*.3; if(d<1.6||base<.25||xz.y<15.)return false; float cab=length((xz-vec2(10.5,55))*vec2(1,1.2)); if(cab<9.5)return false; if(xz.y<53.&&xz.x>-3.&&xz.x<24.)return false; if(xz.y<190.&&xz.x<-25.&&d<3.)return false; float dens=fbm(xz*.028+11.); bool fg=xz.y<36.&&xz.x>0.; if(xz.y<40.&&xz.x<0.)return false; if(!fg&&dens<.40&&cab>24.)return false; if(!fg&&r2<.1)return false; ht=mix(4.5,14.,r*r*.5+r*.5)*(.6+dens*.75); if(cab<20.)ht*=.82; if(d<5.)ht*=.6; if(fg)ht*=1.15; hw=ht*(.19+.08*r2);base-=.25;return true;} if(kind==4){ float z=xz.y,i=mod(key.x,1000.);xz=vec2((uEdge+.015+.05*i+.03*(r-.5))*z,z); if(uEdge>-.35)return false; base=max(H(xz),0.)-.4;ht=(15.5-i*3.2)*(.85+.3*r);hw=ht*(.2+.05*r2);return true;} if(kind==5||kind==6){ if(uEdge<=-.35)return false; float z=14.+7.*h1(key+vec2(4,4));xz=vec2((uEdge-.015+.15*r*r*(21.-z)/7.)*z,z);base=-.08; if(kind==5){ht=.12+.55*r2*r2;hw=ht*(1.+.5*r);base-=ht*.3;}else{ht=.5+1.1*r2;hw=ht*.5;} return true;} if(kind==3){ if(d<2.||base<.4)return false; if(xz.y<=470.&&abs(xz.x)<200.)return false; if(base>170.+90.*fbm(xz*.006))return false; if(TN(xz,4.).y<.62||fbm(xz*.011)+.25*fbm(xz*.05)<.5)return false; ht=mix(7.,19.,r)*(.7+.6*fbm(xz*.02));hw=ht*(.2+.08*r2);base-=.6;return true;} if(kind==1){ if(d<-1.6||d>4.5||xz.y<9.)return false; if(length((xz-vec2(11,55))*vec2(1,1.2))<6.)return false; float c=fbm(xz*.16+4.);if(r2>c*1.25-.12)return false; float sz=.12+pow(r,4.)*1.5*smoothstep(.3,.7,c); hw=sz*(1.+.6*h1(key+vec2(2,2)));ht=sz*1.15;base=max(base,0.)-ht*.36;return true;} if(kind==2){ if(d<-2.2||d>3.||xz.y<13.)return false; if(fbm(xz*.13+vec2(9,2))<.56)return false; if(xz.x>-1.&&xz.x<13.&&xz.y<52.)return false; ht=.55+1.1*r;hw=ht*.55;base=max(base,0.)-.05;return true;} return false;} "};
const _m32=(()=>{
function kit() {
const data = [];
let O = [0, 0, 0], c = 1, s = 0;
const W = (p) => [O[0] + p[0] * c + p[2] * s, O[1] + p[1], O[2] - p[0] * s + p[2] * c];
const D = (n) => [n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c];
const vert = (p, n, col, m, t) => data.push(...W(p), ...D(n), col[0], col[1], col[2], m / 255, t[0], t[1]);
const norm = (a, b, d) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; return n.map((x) => x / l); };
const api = {
data,
frame(origin, turn) { O = origin; c = Math.cos(turn); s = Math.sin(turn); },
point: (p) => W(p),
tri(p, col, m, t, n) { const nn = n || norm(p[0], p[1], p[2]); p.forEach((q, i) => vert(q, nn, col, m, t[i])); },
quad(a, b, d, e, col, m, uv, n) { const t = uv || [[0, 0], [Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), 0], [Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), Math.hypot(e[0] - a[0], e[1] - a[1], e[2] - a[2])], [0, Math.hypot(e[0] - a[0], e[1] - a[1], e[2] - a[2])]]; api.tri([a, b, d], col, m, [t[0], t[1], t[2]], n); api.tri([a, d, e], col, m, [t[0], t[2], t[3]], n); },
box(x0, y0, z0, x1, y1, z1, col, m) {
const P = (x, y, z) => [x ? x1 : x0, y ? y1 : y0, z ? z1 : z0];
api.quad(P(0, 0, 0), P(1, 0, 0), P(1, 1, 0), P(0, 1, 0), col, m, null, [0, 0, -1]);
api.quad(P(1, 0, 1), P(0, 0, 1), P(0, 1, 1), P(1, 1, 1), col, m, null, [0, 0, 1]);
api.quad(P(0, 0, 1), P(0, 0, 0), P(0, 1, 0), P(0, 1, 1), col, m, null, [-1, 0, 0]);
api.quad(P(1, 0, 0), P(1, 0, 1), P(1, 1, 1), P(1, 1, 0), col, m, null, [1, 0, 0]);
api.quad(P(0, 1, 0), P(1, 1, 0), P(1, 1, 1), P(0, 1, 1), col, m, null, [0, 1, 0]);
},
log(a, b, r, col, m, endCol) {
const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = Math.hypot(...d), ax = d.map((x) => x / len);
const up = Math.abs(ax[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
let u = [ax[1] * up[2] - ax[2] * up[1], ax[2] * up[0] - ax[0] * up[2], ax[0] * up[1] - ax[1] * up[0]]; const ul = Math.hypot(...u); u = u.map((x) => x / ul);
const v = [ax[1] * u[2] - ax[2] * u[1], ax[2] * u[0] - ax[0] * u[2], ax[0] * u[1] - ax[1] * u[0]];
const N = 8, ring = (i) => { const q = (i / N) * Math.PI * 2; return u.map((x, k) => x * Math.cos(q) + v[k] * Math.sin(q)); };
const at = (base, n) => base.map((x, k) => x + n[k] * r);
for (let i = 0; i < N; i++) {
const n0 = ring(i), n1 = ring(i + 1);
const p = [at(a, n0), at(b, n0), at(b, n1), at(a, n1)], n = [n0, n0, n1, n1], t = [[0, i / N], [len, i / N], [len, (i + 1) / N], [0, (i + 1) / N]];
for (const [x, y, z] of [[0, 1, 2], [0, 2, 3]]) for (const k of [x, y, z]) vert(p[k], n[k], col, m, t[k]);
if (endCol) { api.tri([a, at(a, n1), at(a, n0)], endCol, m, [[0, 0], [0.3, 0.3], [0, 0.3]], ax.map((x) => -x)); api.tri([b, at(b, n0), at(b, n1)], endCol, m, [[0, 0], [0.3, 0.3], [0, 0.3]], ax); }
}
},
};
return api;
}
return{kit};})();
const _m33=(()=>{
const _default={"colors":"i4KroI6qxauvkoaqkoaqkoaqkYxNf3REYEo4z6WDm3l4kW5ukW5nXUM6pYuYq4uIkW5tlniF6tO6l3qJjmxttY58yKuanHl30rGRjGdjjGZflHFzmYCV2b6ruZKC5sinzqaIn3pykmxmq4p/mnVwlG5plXFsyZ1Mxq2n5c6128Oz49LE8N7D6tfCkYxNf3REYEo4z6WDpYiPmHmDkW5nXUM6pImXkW5tpIeLjm1zzayYh2RikXB0l3yOi2dl1qyGj2tklXiFqIyRkG90k29tpYmW4MSn3rmS7de8lG9rmXd65sSa4sCamnh7m3h2yZ1M1Lqq27iT8d7C7dW04LqO16yEkYxNf3REYEo4z6WDqo2TmoCUkW5nXUM6n4SUj2tnv5+ej2xrlHV8pouVjmhilXR6knBynHyE6c6xknaEj2pox6aUmXqCnYOX69a85cqtoXt1lXFvnoKQlG5nzK+emnqCnnt+yZ1M4Miy4r6U7tvA8+PJ3raIy5p0kYxNf3REYEo4z6WDi2xzl3yMkW5nXUM6m36CzbatjW1dn4KLwaGBsJB+kXVlooWH9ejU48elhmNihGNbjW5hiWdhmXuHoIKJn4CEupSHlnBop4yQl3Z6nH2JlnR1pIt3nHp8yZ1M5tG2yrKJn3xY6tO43bSHv5BsYEc+aU5Bj29KeFpJoYlQiXNCjG9TjXRVXkU+j3Rkj2xbgl4ngnNAOUx1P1N9R1+MPE94PE94PE94GTc+EygyEBwmEhsvGidDFSE6FiI6Fy49GipPFyVDFiE7GShJGSdJGSlMFyM+FyM9KjlWFyM/FyI8FiE6FiA4GCVCGytSJDVYGCRAFyRAFSE5FiE6FSA3HixJFyM8FSA3FSA4DhQeGilLHy5OFyVGJDZcFCA8FCFAGTc+EygyEBwmEhsvGShJGCZGFiI6Fy49GipPFiI7GSdIFiI+FyRCFR83GCRBGitPFiI7FiE5FSA4GilMGilNFyRBFyM+HS9VGSdEFSA4GShIFiE6FyVCFR81FB83FyRCFiI+DhQeFyRDExwwHy5PEhw0EBgqEBcpGTc+EygyEBwmEhsvGShKGilOFiI6Fy49HjBWFSA4GSlOFiE6GCZFGipPFiE5GSdGGCVDGilMGSZGGShKFyI8GSdHGihJGyxSGipMGypKGSZBFiI8GipOFSA3FyRBFyVEFyVCDhQeFiNCEhsvJDVYFCA8EBcnDxcnGTc+EygyEBwmEhsvFyM/GypOFiI6Fy49Hi9OGShMFSQ4GCdIFCA4FSA5Ex4zGCZGGyxSFiI9FSA3FB4zFCA1FSA2GilMGyxQGipMITFSFiE5HTFVFyRBGShJFiM+Gi9IFyRCDhQeFyRBGCg9EBwpFSE9EBcoDxcmFCUyGCk1FCEvEhwrFio1FCUvGys7GC4/EiAsFCI1GyM0KC0hJjc8b5vFfaPHpbrPcp3Fcp3Fcp3Fo7Srh5mVxMrOsbK81tTX1tTV0M7Qoa+y6Onu0NLXxsfN6unsxsvX7u3u3dnZqq+5bYml09HUpa+71c/Op6ev3Nna5ujtnrDFubzFkaK2k56tt7zEw8DEu77Hs7nCqay2v77D0NbkydHfoq7C0NXhdZbAu8HPz9Pfo7Srh5mVxMrOsbK84ODl5OPl0M7Qoa+y6ent0s/Q2dvg3NvewcTNy8bI4N3ezdHbycTGnJ+r0szM5+Xn1tjfy87Wx8XI4uTpi5+2coeeqLXGvLzCzs7UbYOaeo6ly8zRzMvP0NbktcDSfIuej6PCaISrbXqPjZKho7Srh5mVxMrOsbK84OHm6Onu0M7Qoa+y6entzcjJ4+Xr0c7R4uDj5OTozsjI4d/fzMvP0NHWxcrW5+fr1dDQoay83t7h5ujtepi4jKC2z83Qz8zP293lb4Wdq7fI3t/k2dnb0Nbko7LJZnuTqbvZYYW1XW6Em5qjo7Srh5mVxMrOsbK84N7h5OTp0M7Qoa+y4ODi1dnjx8nK5OTomaazxcfO297i2t3ktcHUwcrc3Nve2NndzdDT3ODp6uns39/i39/hur7Grq623N/j1dXarLrP0tHWucLH2dja0NbkkKW/fpWpv8fQztHbcn2Rqay2vcfLzdPX1drfwsrQo7G3r7q7vMPKqLW+usLKr7W9zMzR6uvxnq2l","sky":"eHh4eHh4eHh4eHixeLa1trW2ubm2tra1tLSxr3h4eKyusbCysrO4t7e2tba3ubm1uLm6vL7DxMPBv7y/wsXGzdDW4ejr6efj4tnQ08q9trS0s7O4tbGzsLCys7Gvqamutby9vLrAxcjMzMzQz8rFx8rKxcC9vsG8t7e1s62tr7CvsLCtqqZ4q66tsLGxtrq7uru+vb/AwsXKx8jIyMfGxsI=","wood":"uri3tba1tLWztLOwtbOysLGurq6vrq6urbCurq2trauqqKmmpqakoaSgnqKioaGhoKCfnaCdnp+doZudnpydnZ+coKGenJ+fnZ2enZuenp2cmpubmZ2Zm5ubm5uampycnZ2eoJ+eoaChnp+foKCeoaCioqGioqOhpKSkoqOjoaWhpKajpaSnp6ypqampqayqrayrsKyzsrKzsri0t7G3uLg=","shore":"eDc1eHhYRF1hYmJjY2dnaGhpbGxsbG1tbW1ubm5ubm5ub29vb3BwcHBwcXFxcXFxcnJycnJycnJycnJyc3Nzc3Nzc3Nzc3Nzc3N0dHR0dHR0dHR0dHR0dHRKTk5OTU1NTU1MTExLS0pKSkptc3NzcnJybXJycnJLcnJuS3Jwb0tMTExNTW1xTExwTnBOT05PZ09vUGpQUFBQbGlRUVFRUVI=","top":"AAAAAAAAX2RnZmdqaWloAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVltaXF5dYF5eX19fX1hYWFVVVVVVVVVXV319VlZXV19gYWJfYV9eXmBiYFlfX2BfYV5cV1ZRW11XV15fXFRYWF1fXFteXFxgYGFgYWFfX19ZWVpdW10=","bot":"////////Xl1fXV5jY2Rk////////////////////////////////////////////////////////////////////////////////VlVVU1JRUlBQUFBRUFBQT09MTk5MTU1NTExMTEtLS0tLS0xKS0tLS0pKSkpKS0tLS0tKSktLTE1MTUxNTExMTk5PT09PT1BPUVBQUFBQUFBRUVBSUVI=","tips":[[-0.72,0.03,106],[0.648,0.008,81],[0.426,0.046,73],[0.153,0.005,72],[0.705,0.048,71],[0.681,0.043,70],[0.258,0.043,69],[0.39,0.027,67],[0.216,0.027,65],[0.336,0.013,65],[0.549,0.02,65],[0.054,-0.019,63],[0.186,0.034,63],[0.507,0.112,63],[0.303,-0.042,61],[0.612,0.082,60]]};
return{default:_default};})();
const _m30=(()=>{const glsl=_m31.default;const { kit }=_m32;const { lightAt }=_m5;const TRACE=_m33.default;
const _default={
name: 'still-water',
glsl,
camH: 7,
frame: { tanWide: 0.33, tanTall: 0.52, horizonWide: 0.56, horizonTall: 0.565, lookWide: 0.0, lookTall: 0.045, focus: [0.17, -0.085] },
scatter: [
{ kind: 3, shape: 0, grid: [-900, 180, 8, 9.5], cols: 225, rows: 145 },
{ kind: 0, shape: 0, grid: [-150, 14, 4.3, 4.9], cols: 70, rows: 100, casts: 1 },
{ kind: 1, shape: 1, grid: [-60, 8, 0.95, 0.95], cols: 140, rows: 110, casts: 1 },
{ kind: 4, shape: 0, grid: [-36, 27, 0.01, 6], cols: 3, rows: 2, casts: 1 },
{ kind: 2, shape: 2, grid: [-48, 12, 0.9, 0.9], cols: 96, rows: 80 },
{ kind: 5, shape: 1, grid: [0, 0, 0, 0], cols: 16, rows: 1 },
{ kind: 6, shape: 2, grid: [0, 0, 0, 0], cols: 14, rows: 1 },
{ kind: 1, shape: 1, grid: [-48.4, 10.3, 0.8, 0.8], cols: 110, rows: 100, tier: 1 },
{ kind: 2, shape: 2, grid: [-47.6, 12.4, 0.75, 0.75], cols: 100, rows: 80, tier: 1 },
],
build() {
const k = kit();
const logA = [0.36, 0.21, 0.11], logB = [0.29, 0.165, 0.09], end = [0.55, 0.38, 0.2], roof = [0.2, 0.13, 0.12], stone = [0.34, 0.31, 0.29], trim = [0.62, 0.45, 0.25], dark = [0.1, 0.07, 0.05];
const turn = 0.42, at = [8.6, 1.3, 52.5];
k.frame(at, turn);
const W = 3.7, Dp = 2.7, wall = 2.9, ridge = 5.25, r = 0.16;
k.box(-W - 0.15, -0.6, -Dp - 0.15, W + 0.15, 0.28, Dp + 0.15, stone, 4);
for (let i = 0; i < 9; i++) {
const y = 0.4 + i * r * 1.9, col = i % 2 ? logA : logB;
k.log([-W - 0.35, y, -Dp], [W + 0.35, y, -Dp], r, col, 5, end);
k.log([-W - 0.35, y, Dp], [W + 0.35, y, Dp], r, col, 5, end);
k.log([-W, y + r, -Dp - 0.35], [-W, y + r, Dp + 0.35], r, col, 5, end);
k.log([W, y + r, -Dp - 0.35], [W, y + r, Dp + 0.35], r, col, 5, end);
}
for (const sx of [-1, 1]) for (let i = 0; i < 9; i++) {
const y = wall + 0.18 + i * 0.26, half = Dp * (1 - (y - wall) / (ridge - wall));
if (half > 0.15) k.log([sx * W, y, -half], [sx * W, y, half], 0.135, i % 2 ? logB : logA, 5);
}
const eave = Dp + 0.65, ey = wall - 0.12, over = W + 0.6;
for (const sz of [-1, 1]) {
const n = [0, eave / Math.hypot(eave, ridge - ey), sz * (ridge - ey) / Math.hypot(eave, ridge - ey)];
k.quad([-over, ey, sz * eave], [over, ey, sz * eave], [over, ridge + 0.14, 0], [-over, ridge + 0.14, 0], roof, 7, null, n);
k.log([-over, ey, sz * eave], [over, ey, sz * eave], 0.085, dark, 5);
for (const sx of [-1, 1]) k.log([sx * over, ey, sz * eave], [sx * over, ridge + 0.14, 0], 0.095, trim, 5);
}
k.log([-over, ridge + 0.17, 0], [over, ridge + 0.17, 0], 0.11, dark, 5);
k.box(1.7, 3.6, -0.55, 2.55, 6.35, 0.35, stone, 4);
k.box(1.6, 6.35, -0.65, 2.65, 6.55, 0.45, dark, 4);
const front = -Dp - r - 0.02;
const windowF = (x, y, w, h) => {
k.box(x - w / 2 - 0.1, y - 0.1, front - 0.06, x + w / 2 + 0.1, y + h + 0.1, front + 0.04, trim, 5);
k.quad([x - w / 2, y, front - 0.07], [x + w / 2, y, front - 0.07], [x + w / 2, y + h, front - 0.07], [x - w / 2, y + h, front - 0.07], [1, 0.7, 0.3], 6, [[0, 0], [2, 0], [2, 2], [0, 2]], [0, 0, -1]);
};
windowF(-2.15, 1.15, 1.25, 1.15);
windowF(2.15, 1.15, 1.25, 1.15);
k.box(-0.75, 0.3, front - 0.07, 0.45, 2.55, front, trim, 5);
k.box(-0.62, 0.3, front - 0.1, 0.32, 2.42, front - 0.05, [0.3, 0.12, 0.08], 5);
const side = -W - r - 0.03;
k.box(side - 0.05, 1.15, -0.75, side + 0.04, 2.35, 0.65, trim, 5);
k.quad([side - 0.07, 1.25, 0.55], [side - 0.07, 1.25, -0.65], [side - 0.07, 2.25, -0.65], [side - 0.07, 2.25, 0.55], [1, 0.7, 0.3], 6, [[0, 0], [2, 0], [2, 2], [0, 2]], [-1, 0, 0]);
k.quad([side - 0.03, 3.4, 0.33], [side - 0.03, 3.4, -0.33], [side - 0.03, 4.0, -0.33], [side - 0.03, 4.0, 0.33], [1, 0.7, 0.3], 6, [[0, 0], [1, 0], [1, 1], [0, 1]], [-1, 0, 0]);
k.box(-1.6, 0.05, -Dp - 1.7, 1.3, 0.3, -Dp - 0.15, logA, 5);
for (const x of [-1.5, 1.2]) k.log([x, 0.2, -Dp - 1.55], [x, 2.75, -Dp - 1.55], 0.09, trim, 5);
k.quad([-1.85, 2.62, -Dp - 1.85], [1.55, 2.62, -Dp - 1.85], [1.55, 3.05, -Dp - 0.1], [-1.85, 3.05, -Dp - 0.1], roof, 7, null, [0, 0.97, -0.24]);
for (let row = 0; row < 4; row++) for (let i = 0; i < 7 - (row > 2); i++) k.log([W + 0.55, 0.45 + row * 0.27, -1.9 + i * 0.3 + (row % 2) * 0.15], [W + 1.25, 0.45 + row * 0.27, -1.9 + i * 0.3 + (row % 2) * 0.15], 0.14, logB, 5, end);
const lamps = [k.point([-2.15, 1.7, front - 0.4]), k.point([2.15, 1.7, front - 0.4])];
const smoke = k.point([2.1, 6.6, -0.1]);
k.frame([3.6, 0, 46.5], 0.72);
for (let i = 0; i < 24; i++) { const z = -i * 0.42; k.box(-0.85 - ((i * 7) % 3) * 0.03, 0.42, z - 0.36, 0.85 + ((i * 5) % 3) * 0.03, 0.52, z, i % 3 ? [0.34, 0.25, 0.17] : [0.27, 0.2, 0.14], 5); }
for (const x of [-0.8, 0.8]) { k.log([x, 0.36, 0.2], [x, 0.36, -10.1], 0.09, dark, 5); for (let i = 0; i < 4; i++) k.log([x * 1.08, -1, -0.3 - i * 3.2], [x * 1.08, i === 3 && x > 0 ? 2.1 : 0.8, -0.3 - i * 3.2], 0.11, logB, 5, end); }
k.box(0.72, 1.95, -10.04, 1.02, 2.35, -9.76, [1, 0.7, 0.3], 6);
k.box(0.68, 2.35, -10.08, 1.06, 2.45, -9.72, dark, 5);
lamps.push(k.point([0.87, 2.15, -9.9]));
k.frame([-0.3, 0, 40.6], 1.15);
const hull = [0.42, 0.11, 0.08], N = 12;
const rim = (i, side2) => { const t = i / N, x = -2 + t * 4; const w = 0.72 * Math.pow(Math.sin(Math.PI * (0.08 + 0.9 * t)), 0.6); return [x, 0.46 + 0.16 * Math.pow(Math.abs(t - 0.45) * 2, 2), side2 * w]; };
const keel = (i) => { const p = rim(i, 1); return [p[0] * 0.92, -0.05, 0]; };
for (let i = 0; i < N; i++) for (const sd of [-1, 1]) {
const a = rim(i, sd), b = rim(i + 1, sd), c2 = keel(i + 1), d = keel(i);
const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.14, (p[2] + q[2]) / 2 + sd * 0.2];
const m0 = mid(a, d), m1 = mid(b, c2);
k.quad(a, b, m1, m0, hull, 5, null, [0, 0.35, sd * 0.93]);
k.quad(m0, m1, c2, d, hull, 5, null, [0, -0.3, sd * 0.95]);
k.log(a, b, 0.05, trim, 5);
k.tri([[a[0], a[1] - 0.04, a[2]], [b[0], b[1] - 0.04, b[2]], [b[0] * 0.95, 0.16, 0]], logB, 5, [[0, 0], [0.3, 0], [0.3, 0.6]], [0, 1, 0]);
k.tri([[a[0], a[1] - 0.04, a[2]], [b[0] * 0.95, 0.16, 0], [a[0] * 0.95, 0.16, 0]], logB, 5, [[0, 0], [0.3, 0.6], [0, 0.6]], [0, 1, 0]);
}
for (const x of [-0.6, 0.6]) k.box(x - 0.14, 0.36, -0.66, x + 0.14, 0.42, 0.66, trim, 5);
return { mesh: new Float32Array(k.data), lamps, smoke };
},
still(k) {
const { g, w, h, v, L, rnd, X, Y, horizon: hz } = k;
const few = k.quick ? 0.3 : 1;
const bytes = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
const line = (t) => Array.from(bytes(t), (b) => b / 300 - 0.4);
const C = bytes(TRACE.colors), per = C.length / 9;
const n = L.night, sn = Math.min(1, v.snow / 0.8) * (1 - 0.75 * n);
const f = (l, i) => l.color[i] * 0.55 + l.zen[i] + l.hor[i] * 0.3;
const gain = [0, 1, 2].map((i) => { const day = f(lightAt(17.15), i) * (1 - sn) + f(lightAt(10), i) * sn; return n > 0.95 ? 1 : Math.pow((f(L, i) + 0.02) / (day * (1 - n) + f(lightAt(22.5), i) * n + 0.02), 0.4); });
const rgb = (i) => [0, 1, 2].map((c) => { const day = C[i * 3 + c], night = C[(per + i) * 3 + c], winter = C[(2 * per + i) * 3 + c], a = day + (night - day) * n; return Math.min(255, Math.round((a + (winter - a) * sn) * gain[c])); });
const css = (c, a = 1, m = 1) => 'rgba(' + Math.round(c[0] * m) + ',' + Math.round(c[1] * m) + ',' + Math.round(c[2] * m) + ',' + a + ')';
const SX = (i) => X(-0.8 + i * 0.01, 1), SY = (sy) => Y(7 + sy, 1);
const shape = (c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.fill(); };
const path = (ys, floor) => { g.beginPath(); g.moveTo(SX(0), floor); ys.forEach((sy, i) => g.lineTo(SX(i), SY(sy))); g.lineTo(SX(ys.length - 1), floor); };
const stops = [0.36, 0.3, 0.24, 0.17, 0.1, 0.05], sky = g.createLinearGradient(0, SY(0.4), 0, hz);
stops.forEach((sy, i) => sky.addColorStop(Math.max(0, Math.min(1, (0.4 - sy) / 0.4)), css(rgb(i))));
g.fillStyle = sky; g.fillRect(0, 0, w, h);
const low = Math.max(L.dir[2], 0.05), mx = X(L.dir[0] / low, 1), my = SY(L.dir[1] / low);
if (n > 0.5) { g.fillStyle = 'rgba(225,230,240,.9)'; g.beginPath(); g.arc(mx, my, h * 0.02, 0, 7); g.fill(); for (let i = 0; i < 200; i++) { const r = rnd() * 1.5; g.fillRect(rnd() * w, rnd() * hz * 0.7, r, r); } }
const peaks = line(TRACE.sky), woods = line(TRACE.wood);
const map = document.createElement('canvas'); map.width = 40; map.height = 4;
const mg = map.getContext('2d', { willReadFrequently: true });
for (let r = 0; r < 4; r++) for (let i = 0; i < 40; i++) { mg.fillStyle = css(rgb(6 + r * 40 + i)); mg.fillRect(i, r, 1, 1); }
let high = 0; for (const p of peaks) high = Math.max(high, p);
g.save(); path(peaks, hz); g.clip();
g.drawImage(map, SX(0) - (SX(4) - SX(0)) / 2, SY(high), SX(160) - SX(0), hz - SY(high));
for (let i = 0; i < 520 * few; i++) {
const at = 20 + (rnd() * 120 | 0), top = SY(peaks[at]), tall = hz - top, x = SX(at) + (rnd() - 0.5) * tall * 0.3, y = top + rnd() * tall * 0.6, d = tall * (0.03 + rnd() * 0.22), side = rnd() < 0.5 ? -1 : 1, col = rgb(6 + 40 * (rnd() * 2 | 0) + Math.max(0, Math.min(39, Math.round((at - 2) / 4))));
shape(css(col, 0.6, side < 0 ? 1.18 : 0.8), [[x, y], [x + side * d * 0.5, y + d], [x + side * d * 0.05, y + d * 0.7]]);
}
g.restore();
const wood = [0, 1, 2].map((i) => [rgb(166 + i * 2 - 0), rgb(167 + i * 2)]);
const third = (x) => (x < w * 0.4 ? 0 : x < w * 0.62 ? 1 : 2);
const fill = g.createLinearGradient(SX(20), 0, SX(140), 0);
fill.addColorStop(0.15, css(wood[0][1])); fill.addColorStop(0.5, css(wood[1][1])); fill.addColorStop(0.85, css(wood[2][1]));
path(woods, hz + 1); g.fillStyle = fill; g.fill();
const pine = (x, y, ht, c, c2) => {
const tiers = ht > h * 0.08 ? 14 : ht > 14 ? 6 : 3, left = [], right = [];
for (let i = 1; i <= tiers; i++) { const t = i / tiers, r = ht * 0.2 * Math.pow(t, 0.85); left.push([x - r * (0.75 + rnd() * 0.5), y - ht + ht * t * 0.96], [x - r * 0.35, y - ht + ht * t * 0.9]); right.push([x + r * 0.35, y - ht + ht * t * 0.9], [x + r * (0.75 + rnd() * 0.5), y - ht + ht * t * 0.96]); }
shape(c, [[x, y - ht], ...left, [x, y], ...right.reverse()]);
if (c2 && ht > 16) { g.strokeStyle = c2; g.lineWidth = Math.max(1, ht / 80); g.beginPath(); for (let i = 0; i < left.length; i += 2) { g.moveTo(x, left[i][1] - ht * 0.04); g.lineTo(left[i][0], left[i][1]); } g.stroke(); }
};
for (let i = 0; i < 1700 * few; i++) {
const at = rnd() * 160, j = at | 0, x = SX(at), top = woods[j] + (woods[Math.min(160, j + 1)] - woods[j]) * (at - j), y = SY(top * rnd() * 0.9), c = wood[third(x)];
pine(x, y + h * 0.008, h * (0.012 + rnd() * 0.018) * v.zoom, css(c[rnd() < 0.5 ? 0 : 1], 1, 0.75 + rnd() * 0.65));
}
g.fillStyle = css(rgb(5), 0.1 + v.mist * 0.3); g.fillRect(0, hz - h * 0.012, w, h * 0.012);
const shore = line(TRACE.shore);
const water = g.createLinearGradient(0, hz, 0, SY(-0.24));
[-0.02, -0.05, -0.1, -0.16, -0.22].forEach((sy, i) => water.addColorStop(Math.min(1, sy / -0.24), css(rgb(172 + i))));
g.save(); g.beginPath(); g.moveTo(0, h); shore.forEach((sy, i) => g.lineTo(SX(i), SY(Math.min(0, sy)))); g.lineTo(w, h); g.clip();
g.fillStyle = water; g.fillRect(0, hz, w, h - hz);
const m = document.createElement('canvas'); m.width = w; m.height = Math.max(1, hz | 0); m.getContext('2d', { willReadFrequently: true }).drawImage(g.canvas, 0, 0);
const row = Math.max(2, (h / (300 * few)) | 0);
g.globalAlpha = 0.55;
for (let y = hz; y < h; y += row) { const d = y - hz, off = Math.sin(d * 0.7) * d * 0.012 + (rnd() - 0.5) * (2 + d * 0.03 * (0.4 + v.wind)); g.drawImage(m, 0, Math.max(0, m.height - d - row), w, row, off, y, w, row); }
g.globalAlpha = 1;
g.fillStyle = css(rgb(4), 0.2);
for (let i = 0; i < 700 * few; i++) { const t = Math.pow(rnd(), 1.8); g.fillRect(rnd() * w, hz + t * (h - hz), 3 + t * w * 0.02, 1); }
g.restore();
const tops = line(TRACE.top), bots = line(TRACE.bot), ground = css(rgb(177));
for (let i = 0, run = []; i <= 161; i++) {
if (i < 161 && tops[i] > -0.39 && bots[i] < tops[i]) run.push(i);
else if (run.length) { shape(ground, run.map((j) => [SX(j), SY(tops[j])]).concat(run.reverse().map((j) => [SX(j), SY(bots[j]) + (rnd() - 0.5) * 3]))); run = []; }
}
const P = (x, y, z) => [X(x, z), Y(y, z)];
const T = 0.42, cabin = (x, y, z) => P(8.6 + x * Math.cos(T) + z * Math.sin(T), 1.3 + y, 52.5 - x * Math.sin(T) + z * Math.cos(T));
const lit = (c) => css(k.col2(k.lit(c)));
const face = (c, ...q) => shape(c, q.map((p) => cabin(...p)));
const wd = [0.34, 0.2, 0.1], roof = k.mix([0.2, 0.11, 0.1], [0.8, 0.83, 0.9], Math.min(1, v.snow * 1.3));
const pineC = rgb(178);
for (const [sx, sy, z] of TRACE.tips) { const x = X(sx, 1), foot = Y(1.2, z); pine(x, foot, Math.max(4, foot - SY(sy)), css(pineC), css(pineC, 0.8, 1.4)); }
face(lit([0.14, 0.08, 0.04]), [-3.7, 0, -2.7], [-3.7, 0, 2.7], [-3.7, 2.9, 2.7], [-3.7, 5.2, 0], [-3.7, 2.9, -2.7]);
face(lit(wd), [-3.7, 0, -2.7], [3.7, 0, -2.7], [3.7, 2.9, -2.7], [-3.7, 2.9, -2.7]);
for (let y = 0.2; y < 2.9; y += 0.31) face(lit([0.06, 0.035, 0.02]), [-3.9, y, -2.75], [3.9, y, -2.75], [3.9, y + 0.07, -2.75], [-3.9, y + 0.07, -2.75]);
face(lit([0.3, 0.28, 0.26]), [-3.8, -0.6, -2.8], [3.8, -0.6, -2.8], [3.8, 0.25, -2.8], [-3.8, 0.25, -2.8]);
face(lit(roof), [-4.3, 2.75, -3.35], [4.3, 2.75, -3.35], [4.3, 5.35, 0], [-4.3, 5.35, 0]);
for (let j = 0; j < 8; j++) for (let i = 0; i < 26; i++) { const t = j / 8, x = -4.3 + i * 0.33 + (j % 2) * 0.16, y = 2.75 + t * 2.6, z = -3.35 + t * 3.35; face('rgba(30,10,5,' + rnd() * 0.3 * (1 - v.snow) + ')', [x, y, z], [x + 0.3, y, z], [x + 0.3, y + 0.28, z + 0.36], [x, y + 0.28, z + 0.36]); }
face(lit([0.34, 0.31, 0.29]), [1.7, 3.8, -0.5], [2.55, 3.8, -0.5], [2.55, 6.5, -0.5], [1.7, 6.5, -0.5]);
face(lit([0.3, 0.12, 0.08]), [-0.62, 0.3, -2.8], [0.32, 0.3, -2.8], [0.32, 2.4, -2.8], [-0.62, 2.4, -2.8]);
const lamp = Math.max(L.lamp, v.snow * 0.75);
for (const x of [-2.15, 2.15]) {
const [x0, y0] = cabin(x - 0.62, 2.3, -2.82), [x1, y1] = cabin(x + 0.62, 1.15, -2.82);
g.shadowColor = '#ff9d2e'; g.shadowBlur = h * 0.05 * lamp; g.fillStyle = lamp > 0.3 ? '#ffe2ab' : lit([0.2, 0.2, 0.26]); g.fillRect(x0, y0, x1 - x0, y1 - y0); g.shadowBlur = 0;
g.fillStyle = '#2a1a0e'; g.fillRect((x0 + x1) / 2 - 1, y0, 2, y1 - y0); g.fillRect(x0, (y0 + y1) / 2 - 1, x1 - x0, 2);
g.fillStyle = 'rgba(255,178,84,' + 0.55 * lamp + ')'; for (let i = 0; i < 16; i++) { const y = 2 * Y(0, 50) - y1 + i * (y1 - y0) * 0.2; g.fillRect(x0 + (rnd() - 0.5) * i * 2, y, (x1 - x0) * (1 - i / 22), Math.max(1, (y1 - y0) * 0.08)); }
}
for (let i = 0; i < 17; i++) shape(lit([0.3 - rnd() * 0.1, 0.22 - rnd() * 0.07, 0.13]), [P(-2.6 + i * 0.37, 0.5, 38.6 + i * 0.47), P(-2.3 + i * 0.37, 0.5, 39 + i * 0.47), P(-1.2 + i * 0.37, 0.5, 38.1 + i * 0.47), P(-1.5 + i * 0.37, 0.5, 37.7 + i * 0.47)]);
for (let i = 0; i < 90 * few; i++) { const x = -1 + rnd() * 24, z = 46 + x * 0.3 + rnd() * 3; const tone = 0.35 + rnd(); g.fillStyle = lit([0.3 * tone, 0.27 * tone, 0.23 * tone]); g.beginPath(); g.ellipse(X(x, z), Y(rnd() * 0.3, z), (0.15 + rnd() * rnd()) * (X(1, z) - X(0, z)), (0.1 + rnd() * 0.2) * (Y(0, z) - Y(1, z)), 0, 0, 7); g.fill(); }
if (k.edge <= -0.35) for (let i = 2; i >= 0; i--) for (let j = 1; j >= 0; j--) { const z = 29 + j * 6 + rnd() * 2, x = (k.edge + 0.02 + 0.05 * i + 0.02 * rnd()) * z; pine(X(x, z), Y(0.2, z), Y(0, z) - Y((15.5 - i * 3.2) * (0.85 + 0.3 * rnd()), z), css(pineC, 1, 0.55 + 0.2 * j + 0.1 * i), css(pineC, 0.7, 1.35)); }
const reeds = css(k.mix(rgb(177), [200, 150, 60], 0.35 * (1 - n) * (1 - sn)), 0.9);
g.strokeStyle = reeds; g.lineWidth = 1.5;
for (let i = 0; i < 200 * few; i++) { const x = rnd() * w * (w > h ? 0.3 : 0.14), y = h - rnd() * h * 0.04, len = h * (0.01 + rnd() * 0.035); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, y - len * 0.7, x + (rnd() - 0.5) * len, y - len); g.stroke(); }
g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < v.snow * 700; i++) { const r = 1 + rnd() * 2; g.fillRect(rnd() * w, rnd() * h, r, r); }
},
};
return{default:_default};})();
const _m0=(()=>{const { createStage, serveWorker }=_m1;const scene=_m30.default;const { fromHash, DEFAULTS }=_m29;const { lightAt }=_m5;
if (!self.document) serveWorker(scene); else page();
function page() {
const $ = (id) => document.getElementById(id);
const clock = (t) => { const m = Math.round(t * 60) % 1440, h = Math.floor(m / 60); return (h % 12 || 12) + ':' + String(m % 60).padStart(2, '0') + (h < 12 ? ' am' : ' pm'); };
const num = (x) => String(Math.round(x * 100) / 100);
const STEPS = [
{ name: 'Height', key: 'heightLine', say: 'The land is one number per spot: how high it is. Lighter is higher, and the line marks one height.' },
{ name: 'Light', key: 'time', say: 'The sun is the only lamp: ground facing it is bright, facing away is dim. The lake is still flat.' },
{ name: 'Shadow', key: 'shadows', say: 'A hill in front of the sun casts shadow. Step shadows down to lose them. The lake is still flat.' },
{ name: 'Haze', key: 'mist', say: 'Far things fade into the sky color, so they look far away. The lake is still a flat sheet.' },
{ name: 'Trees and cabin', key: 'snow', say: 'Rules place every tree, stone and reed, and build the cabin. The lake is still a flat sheet.' },
{ name: 'Water', key: 'wind', say: 'The lake is the same scene drawn again upside down, then bent by ripples.' },
];
const HILLS = { time: 17.5, zoom: 1.7, panx: 1, pany: 0.6 };
const box = $('world'), over = $('over'), value = $('num');
const meta = Object.fromEntries([...document.querySelectorAll('.lk-v')].map((e) => [e.dataset.k, e]));
const values = fromHash(location.hash);
const liftFor = () => Math.round(Math.min(0.15, Math.max(0, over.offsetHeight / box.clientHeight - 0.27)) * 100) / 100;
values.lift = liftFor();
let key = 'time', step = 0, hour = null, peek = false, chosen = 'time';   // chosen: the reader's pick, kept through the steps
const stage = createStage(box, scene, values, {
preserve: /[#&]probe/.test(location.hash),
onMode: (mode) => flat(mode === 'still'),
});
window.__stage = stage;
const of = (k) => meta[k].dataset;
const PLAIN = { time: null, snow: 'More snow turns more of the picture white.', seed: 'This number moves the trees and the small strokes around.' };
function flat(plain) {
const had = over.contains(document.activeElement);
if (plain && step) go(0);
box.toggleAttribute('data-flat', plain);
$('plain').hidden = !plain; $('start').hidden = plain || step > 0; $('peek').hidden = plain;
for (const c of $('chips').children) c.hidden = plain && !(c.dataset.pick in PLAIN);
if (plain) { peek = false; if (!(key in PLAIN)) key = chosen = 'time'; }
show();
const at = document.activeElement;
if (had && (!at || at === document.body || at.closest('[hidden]'))) $('chips').querySelector(`[data-pick="${key}"]`).focus({ preventScroll: true });
}
const shown = () => (key === 'seed' ? String(values.seed) : num(values[key]));
function describe() {
const night = lightAt(values.time).night > 0.5, hourName = night ? 'at night, the cabin windows lit' : values.time < 10 ? 'in the morning' : values.time < 15.5 ? 'in the middle of the day' : 'in the evening';
const full = !box.hasAttribute('data-flat');
const extra = [values.snow >= 0.4 ? 'Snow covers the ground and the peaks.' : full && values.season >= 0.4 ? 'The trees have autumn colors.' : '', full && values.mist >= 0.6 ? 'Thick mist lies over the water.' : ''];
const text = ['A log cabin on a mountain lake with pine forest and snow peaks, ' + hourName + ', drawn by code.', ...extra].filter(Boolean).join(' ');
const picture = box.querySelector('canvas.still');
if (picture.getAttribute('aria-label') !== text) picture.setAttribute('aria-label', text);
}
function show() {
describe();
const m = of(key), v = values[key];
$('code-line').innerHTML = '';
const b = document.createElement('b'); b.textContent = shown();
$('code-line').append((key === 'heightLine' ? 'heightLine' : key) + ' = ', b);
const extra = key === 'time' ? clock(v) : key === 'seed' ? 'the valley number' : '';
$('note').textContent = extra;
value.setAttribute('aria-label', m.label); value.setAttribute('aria-valuemin', m.min); value.setAttribute('aria-valuemax', m.max); value.setAttribute('aria-valuenow', v);
value.setAttribute('aria-valuetext', key === 'time' ? shown() + ' hours, ' + clock(v) : shown() + (m.unit ? ' ' + m.unit : ''));
$('less').disabled = v <= +m.min; $('more').disabled = v >= +m.max;
$('less').setAttribute('aria-label', m.label + ': less'); $('more').setAttribute('aria-label', m.label + ': more');
for (const c of $('chips').children) c.setAttribute('aria-pressed', c.dataset.pick === key);
$('say').hidden = peek; $('say').textContent = step ? STEPS[step - 1].say : (box.hasAttribute('data-flat') && PLAIN[key]) || m.say;
for (const k in meta) {
const used = meta[k].querySelector('.lx-used');
used.hidden = !(peek && k === key);
if (k === key) for (const slot of used.querySelectorAll('.lx-slot')) slot.textContent = shown();
}
$('peek').setAttribute('aria-pressed', peek);
}
function light() {
const other = value.classList.contains('lk-lit');
value.classList.remove('lk-lit', 'lk-lit2'); value.classList.add(other ? 'lk-lit2' : 'lk-lit');
}
function set(v, fine) {
const m = of(key), s = fine ? (key === 'seed' ? 1 : 0.01) : 0.01;
const to = Math.min(+m.max, Math.max(+m.min, Math.round(v / s) * s));
if (to === values[key]) return;
stage.set(key, to); light(); show();
}
const by = (n) => set(values[key] + n * +of(key).step);
let timer = 0, held = null, repeated = false;
const stop = () => { clearTimeout(timer); clearInterval(timer); held = null; };
for (const [id, n] of [['less', -1], ['more', 1]]) {
const b = $(id);
b.addEventListener('pointerdown', (e) => { if (e.button > 0 || b.disabled) return; stop(); held = b; repeated = false; timer = setTimeout(() => { repeated = true; by(n); timer = setInterval(() => (b.disabled ? stop() : by(n)), 110); }, 420); });
b.addEventListener('pointerup', () => { if (held === b && !repeated) by(n); stop(); });
b.addEventListener('click', (e) => { if (e.detail === 0) by(n); });
b.addEventListener('pointerleave', stop);
b.addEventListener('contextmenu', (e) => e.preventDefault());
}
for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, stop);
let drag = null;
value.addEventListener('pointerdown', (e) => { if (e.button > 0) return; drag = { x: e.clientX, from: values[key], id: e.pointerId }; value.setPointerCapture(e.pointerId); });
value.addEventListener('pointermove', (e) => {
if (!drag || e.pointerId !== drag.id) return;
const dx = e.clientX - drag.x, m = of(key);
if (Math.abs(dx) > 4) set(drag.from + (key === 'seed' ? Math.round(dx / 24) : (dx / 240) * (+m.max - +m.min)), true);
});
for (const t of ['pointerup', 'pointercancel']) value.addEventListener(t, () => { drag = null; });
value.addEventListener('keydown', (e) => {
const n = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[e.key], m = of(key);
if (n) by(n); else if (e.key === 'Home') set(+m.min); else if (e.key === 'End') set(+m.max); else return;
e.preventDefault();
});
$('chips').addEventListener('click', (e) => { const c = e.target.closest('button'); if (c) { key = chosen = c.dataset.pick; show(); } });
$('peek').addEventListener('click', () => { peek = !peek; show(); });
$('reset').addEventListener('click', () => { const to = { ...DEFAULTS, lift: values.lift, layer: values.layer }; stage.setMany(to); light(); show(); });
function go(n) {
const early = n === 2 || n === 3;
if (early && hour === null) hour = values.time;
const was = step;
step = n;
const to = { layer: n || 6 };
if (was && STEPS[was - 1].key !== 'time') to[STEPS[was - 1].key] = DEFAULTS[STEPS[was - 1].key];
if (early || was === 2 || was === 3) for (const k of ['zoom', 'panx', 'pany']) to[k] = early ? HILLS[k] : DEFAULTS[k];
if (early) to.time = HILLS.time; else if (hour !== null) { to.time = hour; hour = null; }
stage.setMany(to);
key = n ? STEPS[n - 1].key : chosen;
$('chips').hidden = n > 0; $('head').hidden = !n;
$('start').hidden = n > 0; $('reset').hidden = n > 0; $('next').hidden = !n;
$('back').hidden = n < 2;
if (n) { $('count').textContent = 'Step ' + n + ' of 6: ' + STEPS[n - 1].name; $('next').textContent = n === 6 ? 'Done' : 'Next'; }
show();
const at = document.activeElement;
if (!at || at === document.body || at.hidden || at.closest('[hidden]')) (n ? $('next') : $('start')).focus({ preventScroll: true });
}
$('start').addEventListener('click', () => go(1));
$('back').addEventListener('click', () => go(step - 1));
$('next').addEventListener('click', () => go(step === 6 ? 0 : step + 1));
$('close').addEventListener('click', () => go(0));
box.addEventListener('pointerdown', () => { box.dataset.touched = 1; });
box.addEventListener('keydown', () => { box.dataset.touched = 1; });
box.addEventListener('click', (e) => { if (e.target.tagName === 'CANVAS') box.toggleAttribute('data-bare'); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') box.removeAttribute('data-bare'); });
const hide = $('hide'), named = () => { if (hide) hide.textContent = box.hasAttribute('data-bare') ? 'Show controls' : 'Hide controls'; };
hide?.addEventListener('click', () => box.toggleAttribute('data-bare'));
new MutationObserver(named).observe(box, { attributes: true, attributeFilter: ['data-bare'] });
new ResizeObserver(() => { const lift = liftFor(); if (!box.hasAttribute('data-bare') && Math.abs(lift - values.lift) > 0.005) stage.set('lift', lift); }).observe(box);
show();
}
return{};})();
})();