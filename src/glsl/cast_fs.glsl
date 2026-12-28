// keep a shadow only where the pixel really is ground at that distance; boughs make the edge ragged.
uniform sampler2D uG0,uG1;uniform float uScale;
in vec2 vQ;in float vZ;out vec4 o;
void main(){
 ivec2 p=ivec2(gl_FragCoord.xy*uScale);float m=floor(texelFetch(uG0,p,0).a*255.+.5);
 if(!(m==1.||m==4.||m==8.||m==10.))discard;
 if(abs(zDec(texelFetch(uG1,p,0).ba)-vZ)>1.2+vZ*.03)discard;
 float w=(1.-vQ.y*.82)*(.7+.6*abs(fract(vQ.y*7.)-.5));
 o=vec4(smoothstep(w,w*.45,abs(vQ.x))*(1.-smoothstep(.75,1.,vQ.y)));
}
