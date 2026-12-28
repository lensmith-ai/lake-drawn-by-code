// gl: the few WebGL2 calls the engine needs (program, texture, framebuffer). No library.
// Contract: in = a context and source strings; out = plain handles. Shaders compile without blocking when the browser allows.
export const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n';
export function program(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type); gl.shaderSource(s, HEAD + src); gl.compileShader(s); gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  return { p, u: {}, src: [vs, fs] };
}
export async function ready(gl, progs) {
  const ext = gl.getExtension('KHR_parallel_shader_compile');
  if (ext) while (progs.some((x) => !gl.getProgramParameter(x.p, ext.COMPLETION_STATUS_KHR)) && !gl.isContextLost()) await new Promise((r) => setTimeout(r, 8));
  for (const x of progs) {
    if (!gl.getProgramParameter(x.p, gl.LINK_STATUS)) {
      const log = gl.getAttachedShaders(x.p)?.map((s) => gl.getShaderInfoLog(s)).join('\n');
      throw new Error('shader: ' + gl.getProgramInfoLog(x.p) + ' ' + log);
    }
    // look every name up now: asking later would wait for the graphics chip and stall the page
    for (let i = 0, n = gl.getProgramParameter(x.p, gl.ACTIVE_UNIFORMS); i < n; i++) { const name = gl.getActiveUniform(x.p, i).name.replace('[0]', ''); x.u[name] = gl.getUniformLocation(x.p, name); }
    await new Promise((r) => setTimeout(r, 0));
  }
}
export function use(gl, pr, uniforms) {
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
export function texture(gl, w, h, internal = gl.RGBA8, filter = gl.NEAREST) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, internal, w, h);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  return { tex, w, h };
}
export function target(gl, textures, depth) {
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  textures.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t.tex, 0));
  gl.drawBuffers(textures.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
  let rb = null;
  if (depth) { rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, textures[0].w, textures[0].h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); }
  return { fb, rb, textures, w: textures[0].w, h: textures[0].h };
}
export function drop(gl, t) { if (!t) return; t.textures.forEach((x) => gl.deleteTexture(x.tex)); gl.deleteFramebuffer(t.fb); if (t.rb) gl.deleteRenderbuffer(t.rb); }
