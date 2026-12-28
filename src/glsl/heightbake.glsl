// heightbake: runs the scene's height rule once per texel.
uniform vec4 uBox;
in vec2 vUv;out vec4 o;
// a half float holds steps of 4 m exactly and the rest finely; the two are added back after filtering
void main(){float h=height(uBox.xy+vUv*uBox.zw),c=floor(h/4.)*4.;o=vec4(c,h-c,0,1);}
