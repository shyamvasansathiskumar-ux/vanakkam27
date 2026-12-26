// The metaball ink and the loader shader come from the molten-ink template (MIT, Kedhareswer Naidu).
const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"

export const INK_FRAG = [
  "precision highp float;",
  "uniform vec2 uRes;uniform float uDpr;uniform vec3 uPts[64];uniform int uCount;uniform float uTime;",
  "uniform vec3 uInk;uniform int uMode;uniform sampler2D uTex;uniform float uHasTex;uniform float uAll;",
  "float field(vec2 q){float f=0.;for(int i=0;i<64;i++){if(i>=uCount)break;vec3 b=uPts[i];vec2 d=q-b.xy;float k=clamp(1.-dot(d,d)/(4.*b.z*b.z+.001),0.,1.);f+=2.37*k*k*k;}return f;}",
  "void main(){",
  " vec2 q=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uDpr;",
  " float f=field(q);",
  " float w=fwidth(f)*1.2+0.02;",
  " float a=smoothstep(1.-w,1.+w,f);",
  " vec2 uv=gl_FragCoord.xy/uRes;",
  " vec4 tex=uHasTex>0.5?texture2D(uTex,uv):vec4(0.);",
  " vec3 col;",
  " if(uMode==1){",
  // reveal: the tiles inside, a dark rim just inside the edge offset down-left
  "  float fs=field(q+vec2(26.,-30.));",
  "  float rim=1.-smoothstep(1.,1.6,fs);",
  "  col=mix(tex.rgb,vec3(.133,.212,.851),rim);",
  " }else{",
  // ink: flat ink, but where it crosses the text it turns to thin-film chrome
  "  vec3 irid=0.55+0.45*cos(6.2832*(f*0.22+q.x*0.0016-q.y*0.001+uTime*0.12+vec3(0.,0.33,0.67)));",
  "  float edge=1.-smoothstep(1.,2.4,f);",
  "  vec3 chrome=mix(vec3(.97,.97,.95),irid,.18+.82*edge);",
  "  col=mix(uInk,chrome,max(tex.r,uAll));",
  " }",
  " gl_FragColor=vec4(col*a,a);",
  "}",
].join("\n")

// Loader: an X mark of five dots, then a 45-degree dot field that grows out of
// the centre, melts into stripes and floods yellow. The background is navy.
export const LOADER_FRAG = [
  "precision highp float;",
  "uniform vec2 uRes;uniform float uDpr;uniform float uT;",
  "float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}",
  "float cl(float x){return clamp(x,0.,1.);}",
  "float sp(float t,float a,float b){return cl((t-a)/(b-a));}",
  "float eo(float x){return 1.-pow(1.-x,3.);}",
  "float markSdf(vec2 q,float t){",
  " float grow=eo(sp(t,0.,.28));float sp2=eo(sp(t,.3,.8));",
  " float r=7.*grow+2.*sp2;float d=length(q)-r*(1.-sp2*.25);",
  " float s=14.*sp2;",
  " for(int i=0;i<4;i++){float a=.7854+1.5708*float(i);vec2 c=vec2(cos(a),sin(a))*s;d=smin(d,length(q-c)-r*.8,8.*sp2+.01);}",
  " return d;}",
  "float fieldSdf(vec2 q,float t,float maxD){",
  " float g=34.;mat2 R=mat2(.7071,-.7071,.7071,.7071);vec2 p=R*q;",
  " vec2 cell=floor(p/g);float d=1e5;",
  " float front=eo(sp(t,1.2,2.25))*maxD*1.15;float flood=sp(t,1.95,2.45);",
  // dots in one diagonal row melt together first (wavy stripes), rows only join in the flood
  " for(int j=-1;j<=1;j++){float dr=1e5;float kr=.01;",
  "  for(int i=-1;i<=1;i++){",
  "   vec2 c=(cell+vec2(float(i),float(j))+.5)*g;vec2 cw=c*R;float D=length(cw);",
  "   float on=cl((front-D)/(maxD*.12));",
  "   float core=cl(1.-D/(maxD*.6))*cl((t-1.4)/.55);",
  "   float r=g*(.13*on+.27*core*on)+g*1.2*flood*flood;",
  "   if(on<=0.)continue;",
  "   kr=max(kr,g*.55*core+g*.9*flood);",
  "   dr=smin(dr,length(p-c)-r,g*.55*core+g*.9*flood+.01);",
  "  }",
  "  d=smin(d,dr,g*.9*flood+.01);",
  " }",
  " return d;}",
  "void main(){",
  " vec2 q=(vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uDpr)-(uRes/uDpr)*vec2(.5,.5);",
  " float maxD=length(uRes/uDpr)*.5;",
  " vec3 navy=mix(vec3(.02,.05,.15),vec3(.09,.2,.48),cl(.5-q.y/(uRes.y/uDpr)+.2));",
  " vec3 yel=vec3(.97,.84,0.);",
  " float t=uT;vec3 col=navy;",
  // the mark
  " float md=markSdf(q,t);float mA=(1.-smoothstep(-.8,.8,md))*(1.-sp(t,1.05,1.35));",
  " vec3 mCol=mix(vec3(1.),yel,sp(t,.82,1.));col=mix(col,mCol,mA);",
  // the field, with a small colour split at its edges
  " float fa=1.-smoothstep(-.8,.8,fieldSdf(q,t,maxD));",
  " float fr=1.-smoothstep(-.8,.8,fieldSdf(q+vec2(1.6,0.),t,maxD));",
  " float fb=1.-smoothstep(-.8,.8,fieldSdf(q-vec2(1.6,0.),t,maxD));",
  " float toY=sp(t,1.8,2.3);",
  " vec3 dotCol=mix(vec3(1.),yel,toY);",
  " vec3 fcol=vec3(mix(col.r,dotCol.r,fr),mix(col.g,dotCol.g,fa),mix(col.b,dotCol.b,fb));",
  " col=fcol;",
  " gl_FragColor=vec4(col,1.);",
  "}",
].join("\n")

export type Gl = { gl: WebGLRenderingContext; prog: WebGLProgram; u: (n: string) => WebGLUniformLocation | null; tex: WebGLTexture | null }

export function makeGl(canvas: HTMLCanvasElement, frag: string): Gl | null {
  // a lost or blocked context paints the canvas white, so a canvas without working GL hides itself
  const off = () => {
    canvas.style.display = "none"
    return null
  }
  canvas.addEventListener("webglcontextlost", off)
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false })
  if (!gl || gl.isContextLost()) return off()
  gl.getExtension("OES_standard_derivatives")
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)
    if (!s) return null
    gl.shaderSource(s, src)
    gl.compileShader(s)
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null
  }
  const fragSrc = "#extension GL_OES_standard_derivatives : enable\n" + frag
  const vs = sh(gl.VERTEX_SHADER, VERT)
  const fs = sh(gl.FRAGMENT_SHADER, fragSrc)
  if (!vs || !fs) return off()
  const prog = gl.createProgram()
  if (!prog) return off()
  gl.attachShader(prog, vs)
  gl.attachShader(prog, fs)
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return off()
  gl.useProgram(prog)
  const buf = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(prog, "p")
  gl.enableVertexAttribArray(loc)
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
  const cache: Record<string, WebGLUniformLocation | null> = {}
  const u = (n: string) => (n in cache ? cache[n] : (cache[n] = gl.getUniformLocation(prog, n)))
  return { gl, prog, u, tex: null }
}

export function uploadTex(g: Gl, src: HTMLCanvasElement) {
  const { gl } = g
  if (!g.tex) g.tex = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, g.tex)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
}


export type Drop = { x: number; y: number; r: number }
export type Trail = (Drop & { born: number; hold: number })[]
const pts = new Float32Array(64 * 3)

export function drawInk(g: Gl | null, dpr: number, drops: Drop[], ink: readonly number[], t: number, o: { mode?: number; all?: number } = {}) {
  if (!g) return
  const { gl } = g
  gl.viewport(0, 0, gl.canvas.width, gl.canvas.height)
  gl.clearColor(0, 0, 0, 0)
  gl.clear(gl.COLOR_BUFFER_BIT)
  const n = Math.min(64, drops.length)
  pts.fill(0)
  for (let i = 0; i < n; i++) { pts[i * 3] = drops[i].x; pts[i * 3 + 1] = drops[i].y; pts[i * 3 + 2] = drops[i].r }
  gl.uniform2f(g.u("uRes"), gl.canvas.width, gl.canvas.height)
  gl.uniform1f(g.u("uDpr"), dpr)
  gl.uniform3fv(g.u("uPts"), pts)
  gl.uniform1i(g.u("uCount"), n)
  gl.uniform1f(g.u("uTime"), t)
  gl.uniform3f(g.u("uInk"), ink[0], ink[1], ink[2])
  gl.uniform1i(g.u("uMode"), o.mode || 0)
  gl.uniform1f(g.u("uAll"), o.all || 0)
  gl.uniform1f(g.u("uHasTex"), g.tex ? 1 : 0)
  if (g.tex) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, g.tex); gl.uniform1i(g.u("uTex"), 0) }
  gl.drawArrays(gl.TRIANGLES, 0, 3)
}
/** Ink keeps its width, then dries fast from the start of the stroke. */
function inkLife(age: number, hold: number) {
  if (age < hold) return 1
  const k = (age - hold) / 0.3
  return k >= 1 ? 0 : 1 - k * k
}
export function lay(trail: Trail, x: number, y: number, r: number, hold: number, born: number) {
  trail.push({ x, y, r, born, hold })
  if (trail.length > 50) trail.shift()
}
export function dry(trail: Trail, now: number, sag: number, out: Drop[], room = 64) {
  for (let i = trail.length - 1; i >= 0; i--) {
    const b = trail[i]
    const k = inkLife(now - b.born, b.hold)
    if (k <= 0) { trail.splice(i, 1); continue }
    if (out.length < room) out.push({ x: b.x, y: b.y + (1 - k) * sag, r: b.r * Math.sqrt(k) })
  }
}
export const YELLOW = [0.965, 0.83, 0], INK = [0.05, 0.05, 0.05], COBALT = [0.133, 0.212, 0.851], PAPER = [0.957, 0.961, 0.98]
export const releaseGl = (g: Gl | null) => { g?.gl.getExtension("WEBGL_lose_context")?.loseContext() }
