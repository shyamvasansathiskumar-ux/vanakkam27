import { useEffect, useLayoutEffect, useRef, useState } from "react"
import * as THREE from "three"
import art from "../assets/aadhi.webp"
import { COUNT, DATA } from "../data/points"
import { MEALS, chennai, dayNo } from "../data/programme"
import { INK, INK_FRAG, Trail, dry, drawInk, lay, makeGl, releaseGl, uploadTex } from "../lib/ink"
import { layoutLine, turn } from "../lib/pixel"
import { allFound, find } from "../lib/store"
import { clamp01, coarse, damp, easeInOut3, rand, smooth, still } from "../lib/util"
import { Link } from "./Shell"

// The first page follows the point-bust template (MIT, Kedhareswer Naidu): a bitmap headline that parts around a figure.
// Here it is Aadhi, as the college draws him. He is whole while he stands still. When he goes to dust, or turns into the
// campus, the drawing gives way to dots of the same colours in the same places.

const HELLOS: [string, string, string][] = [
  ["VANAKKAM", "Vanakkam", "Tamil"], ["CZESC", "Cześć", "Polish"], ["PRYVIT", "Pryvit", "Ukrainian"], ["HOLA", "Hola", "Spanish"], ["MARHABA", "Marhaba", "Arabic"],
  ["SALEM", "Sälem", "Kazakh"], ["SAWASDEE", "Sawasdee", "Thai"], ["HALLO", "Hallo", "German"], ["APA KHABAR", "Apa khabar", "Malay"], ["NAMASTE", "Namaste", "Hindi"],
]

const VERT = `
uniform mat4 uA,uB;uniform float uT,uIntro,uDust,uTime,uUnit,uPre,uShake,uHem,uSolid;uniform vec2 uPtr;uniform float uRip,uAspect;
attribute vec3 pB,nB,rnd,cA;attribute vec2 ik;varying float vA;varying vec3 vC;
void main(){
 float t=smoothstep(rnd.x*.45,.55+rnd.x*.45,uT);float k=sin(3.14159*t);
 vec3 a=(uA*vec4(position,1.)).xyz,b=(uB*vec4(pB,1.)).xyz;
 vec3 mid=mix(a,b,.5)+(rnd-.5)*vec3(3.2,2.4,1.8);
 vec3 w=mix(mix(a,mid,t),mix(mid,b,t),t);
 vec3 n=normalize(t<.5?uA[2].xyz:mat3(uB)*nB);
 float ds=smoothstep(rnd.y*.5,.5+rnd.y*.5,uDust);
 w+=(normalize(a-vec3(uA[3][0],uA[3][1]+.1,0.))*.5+(rnd-.5)*2.6)*ds*vec3(1.,.8,.5);w.y-=ds*ds*.5;
 float it=smoothstep(rnd.z*.55,.45+rnd.z*.55,uIntro);
 w+=(rnd-.5)*vec3(1.7,1.7,2.)*(1.-it);
 w.x+=sin(uTime*46.+rnd.x*3.)*.012*uShake;
 float loose=max(max(k,ds),1.-it);
 vec4 mv=viewMatrix*vec4(w,1.);
 float face=dot(n,normalize(cameraPosition-w));
 float vis=mix(smoothstep(.02,.34,face),1.,smoothstep(0.,.25,loose));
 float sz=mix(1.,.86,t)*sqrt(mix(ik.x,max(ik.y,.3),t))*2.55*vis*mix(1.,.72,loose);
 float hem=mix(smoothstep(uHem,uHem+.36,position.y),1.,max(t,ds));
 if(uPre>.5){sz=loose>.04||t>.5||face<.02?0.:3.7;mv.z-=.075;}
 vec4 cp=projectionMatrix*mv;vec2 nd=cp.xy/cp.w;vec2 dd=(nd-uPtr)*vec2(uAspect,1.);float d=length(dd)+1e-4;
 float push=uRip*exp(-d*d/.016)*(1.-t*.6);nd+=dd/d*vec2(1./uAspect,1.)*push*.045*(1.+.5*sin(d*52.-uTime*7.));cp.xy=nd*cp.w;
 gl_Position=sz<=.05?vec4(9.,9.,9.,1.):cp;gl_PointSize=max(sz*2.*uUnit/-mv.z,uPre>.5?0.:.9);vA=hem*it*min(1.,sz*3.)*(1.-smoothstep(.75,1.,uSolid));vC=mix(cA,vec3(.05),smoothstep(.25,.8,t));
}`
const FRAG = `varying float vA;varying vec3 vC;void main(){float d=length(gl_PointCoord-.5);float w=fwidth(d);float a=1.-smoothstep(.5-w*1.4,.5,d);if(a*vA<.02)discard;gl_FragColor=vec4(vC,a*vA);}`
/** The drawing itself, on one flat sheet that the pointer can ruffle like water. */
const ART_V = `uniform mat4 uA;varying vec2 vU,vN;void main(){vU=uv;vec4 p=projectionMatrix*viewMatrix*uA*vec4(position,1.);vN=p.xy/p.w;gl_Position=p;}`
const ART_F = `uniform sampler2D uM;uniform float uSolid,uHem,uTime,uRip,uAspect;uniform vec2 uPtr,uK;uniform float uCut;varying vec2 vU,vN;void main(){if(vN.y<uCut)discard;vec2 dd=(vN-uPtr)*vec2(uAspect,1.);float d=length(dd)+1e-4;float push=uRip*exp(-d*d/.016)*.03*(1.+.5*sin(d*52.-uTime*7.));vec4 c=texture2D(uM,vU-dd/d*vec2(1./uAspect,1.)*push*uK);gl_FragColor=vec4(c.rgb,c.a*uSolid*smoothstep(uHem,uHem+.36,vU.y*2.-1.));}`

function cloud() {
  const raw = atob(DATA), u8 = new Uint8Array(raw.length), n = COUNT
  for (let i = 0; i < raw.length; i++) u8[i] = raw.charCodeAt(i)
  const f = (a: ArrayLike<number>, k: number) => { const o = new Float32Array(a.length); for (let i = 0; i < o.length; i++) o[i] = a[i] * k; return o }
  const g = new THREE.BufferGeometry(), rnd = new Float32Array(n * 3), ik = new Float32Array(n * 2), at = new Float32Array(n * 3), xy = new Int16Array(u8.slice(0, n * 4).buffer), ib = u8.subarray(n * 16, n * 17)
  for (let i = 0; i < n; i++) { rnd[i * 3] = rand(i + 1); rnd[i * 3 + 1] = rand(i + 7.3); rnd[i * 3 + 2] = rand(i + 3.7); ik[i * 2] = 0.3; ik[i * 2 + 1] = ib[i] / 255; at[i * 3] = xy[i * 2] / 32767; at[i * 3 + 1] = xy[i * 2 + 1] / 32767 }
  const set = (k: string, a: Float32Array, s: number) => g.setAttribute(k, new THREE.BufferAttribute(a, s))
  set("position", at, 3); set("cA", f(u8.subarray(n * 4, n * 7), 1 / 255), 3)
  set("pB", f(new Int16Array(u8.slice(n * 7, n * 13).buffer), 2 / 32767), 3); set("nB", f(new Int8Array(u8.slice(n * 13, n * 16).buffer), 1 / 127), 3)
  set("rnd", rnd, 3); set("ik", ik, 2)
  return g
}

function status(): [string, string] {
  const n = chennai(), d = dayNo(n.date), s = (v: number, w: string) => `${v} ${w}${v === 1 ? "" : "s"}`
  if (d < 1 || (d === 1 && n.min < 540)) {
    const m = (1 - d) * 1440 + 540 - n.min, dd = Math.floor(m / 1440), hh = Math.floor((m % 1440) / 60)
    return [dd ? `${s(dd, "day")}, ${s(hh, "hour")}` : `${s(hh, "hour")}, ${m % 60} min`, "until the inauguration, 29 December, 9 am"]
  }
  if (d > 14) return ["Safe travels", "The fortnight is over. The door is not."]
  const meal = MEALS.find((x) => n.min < x.to)
  return [`Day ${d} of 14`, `${meal ? `${meal.name}: ${meal.says}.` : "Breakfast is at 8."}`]
}
function useStatus() {
  const [s, set] = useState(status)
  useEffect(() => { const i = setInterval(() => set(status()), 5000); return () => clearInterval(i) }, [])
  return s
}

export function Stage({ ready }: { ready: boolean }) {
  const track = useRef<HTMLElement>(null), pin = useRef<HTMLDivElement>(null)
  const head = useRef<HTMLCanvasElement>(null), inkc = useRef<HTMLCanvasElement>(null), glc = useRef<HTMLCanvasElement>(null)
  const copy = useRef<HTMLDivElement>(null), p1 = useRef<HTMLDivElement>(null), p2 = useRef<HTMLDivElement>(null), hold = useRef<HTMLButtonElement>(null)
  const [word, setWord] = useState(0), seen = useRef(new Set([0]))
  const api = useRef({ word: (_: number) => {}, party: () => {}, start: () => {} })
  const [a, b] = useStatus()

  const next = () => {
    const w = (word + 1) % HELLOS.length
    if (w === 0 && seen.current.size === HELLOS.length) { find("ink"); api.current.party() }
    seen.current.add(w); setWord(w); api.current.word(w)
  }
  useEffect(() => { if (ready) api.current.start() }, [ready])
  useEffect(() => {
    let buf = ""
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest?.("input,textarea") || e.key.length !== 1) return
      buf = (buf + e.key.toLowerCase()).slice(-8)
      if (buf === "vanakkam") { find("ink"); setWord(0); api.current.word(0); api.current.party(); scrollTo({ top: 0, behavior: still() ? "auto" : "smooth" }) }
    }
    addEventListener("keydown", key); return () => removeEventListener("keydown", key)
  }, [])

  useLayoutEffect(() => {
    const stage = pin.current!, tr = track.current!, hc = head.current!, ic = inkc.current!, gc = glc.current!, hb = hold.current!
    const quiet = still(), touch = coarse()
    let W = 1, H = 1, small = false, dpr = 1, raf = 0, last = performance.now(), born = -1, us = -1, seenIt = true
    // ---- points: a first pass lays down paper-coloured dots, so the far side and the ink stay behind him
    let R: THREE.WebGLRenderer | null = null
    try { R = new THREE.WebGLRenderer({ canvas: gc, alpha: true, antialias: false, powerPreference: "high-performance" }); R.outputColorSpace = THREE.LinearSRGBColorSpace } catch { gc.style.display = "none" }
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 1, 20)
    const U = { uA: { value: new THREE.Matrix4() }, uB: { value: new THREE.Matrix4() }, uT: { value: 0 }, uIntro: { value: quiet ? 1 : 0 }, uDust: { value: 0 }, uShake: { value: 0 }, uHem: { value: -1.12 }, uTime: { value: 0 }, uUnit: { value: 1 }, uPtr: { value: new THREE.Vector2(9, 9) }, uRip: { value: 0 }, uAspect: { value: 1 }, uSolid: { value: 0 }, uCut: { value: -1 }, uK: { value: new THREE.Vector2(0.5, 0.5) }, uM: { value: null as THREE.Texture | null } }
    const geo = cloud()
    for (const pre of [1, 0]) {
      const m = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms: { ...U, uPre: { value: pre } }, vertexShader: VERT, fragmentShader: pre ? "void main(){if(length(gl_PointCoord-.5)>.5)discard;gl_FragColor=vec4(.9647,.8314,0.,1.);}" : FRAG, transparent: true, depthTest: true, depthWrite: !!pre}))
      m.frustumCulled = false; m.renderOrder = pre ? 0 : 1; scene.add(m)
    }
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, vertexShader: ART_V, fragmentShader: ART_F, transparent: true, depthTest: false, depthWrite: false }))
    let drawn = false
    sheet.frustumCulled = false; sheet.renderOrder = 2; scene.add(sheet)
    const tex = new THREE.TextureLoader().load(art, (x) => { x.anisotropy = 4; U.uM.value = x; drawn = true })
    // ---- headline and ink
    const hg = hc.getContext("2d")!, G = makeGl(ic, INK_FRAG), mask = document.createElement("canvas")
    let cur = 0, halves = [layoutLine("VANA"), layoutLine("KKAM")], wordAt = -9, dirty = true, all = allFound() ? 1 : 0, box = { x: 0, y: 0, w: 1, h: 1 }
    const setHalves = () => { const w = HELLOS[cur][0], cut = w.includes(" ") ? w.indexOf(" ") : Math.ceil(w.length / 2); halves = small ? [layoutLine(w)] : [layoutLine(w.slice(0, cut)), layoutLine(w.slice(cut).trim())] }
    const party: { x: number; v: number; y: number; r: number }[] = []
    api.current = {
      word: (i) => { cur = i; setHalves(); wordAt = performance.now() / 1000; dirty = true },
      party: () => { all = 1; if (!quiet) for (let i = 0; i < 26; i++) party.push({ x: rand(i + 60) * W, y: -40 - rand(i + 9) * H * 0.9, v: 260 + rand(i + 5) * 340, r: 10 + rand(i + 2) * 26 }) },
      start: () => { if (born < 0) born = performance.now() / 1000 },
    }
    if (ready) api.current.start()
    // on tall screens he stands between the headline and the copy, whatever their heights
    let fit = { s: 0.7, y: -0.13 }, line = -1
    const pose = () => (small ? fit : { s: 1.06, y: -0.41 }) // on wide screens the bottom of the window cuts him at the waist
    const unit = () => H / (2 * 5.6 * Math.tan((14 * Math.PI) / 180))
    const size = () => {
      const r = stage.getBoundingClientRect()
      W = r.width; H = r.height; small = W < 760 || W / H < 0.95; dpr = Math.min(devicePixelRatio || 1, 2)
      R?.setPixelRatio(dpr); R?.setSize(W, H, false)
      hc.width = W * dpr; hc.height = H * dpr
      const id = Math.min(dpr, 1.5); ic.width = W * id; ic.height = H * id
      setHalves(); dirty = true
      if (small) { const u0 = unit(), top = 74 + ((W - 2 * Math.max(20, W * 0.028)) / 62) * 10 + 4, end = H - copy.current!.offsetHeight, s = Math.min((end - top) / u0 / 1.96, W / u0 / 1.9); fit = { s, y: (H / 2 - end) / u0 + 0.95 * s }; line = 1 - (2 * end) / H }
      const q = pose(), u = unit()
      Object.assign(hb.style, { width: q.s * u * 1.5 + "px", height: q.s * u * 1.8 + "px", left: W / 2 + "px", top: H / 2 - (q.y + 0.05 * q.s) * u + "px" })
    }
    const drawHead = (show: number) => {
      hg.setTransform(dpr, 0, 0, dpr, 0, 0); hg.clearRect(0, 0, W, H)
      const q = pose(), u = unit(), c0 = W / 2, m = Math.max(20, W * 0.028), gap = 0.93 * q.s * u
      let cw: number, lefts: number[], top: number
      if (small) { cw = (W - 2 * m) / halves[0].cols; if (halves[0].cols < 50) cw = Math.min(cw, (W - 2 * m) / 50); lefts = [m]; top = 74 }
      else { cw = Math.min((c0 - gap - m) / Math.max(...halves.map((h) => h.cols)), H * 0.028); lefts = [c0 - gap - halves[0].cols * cw, c0 + gap]; top = H / 2 - (q.y + 0.2 * q.s) * u - cw * 5.4 }
      const L1 = halves[halves.length - 1]; box = { x: lefts[0], y: top, w: lefts[lefts.length - 1] + L1.cols * cw - lefts[0], h: cw * 10 }
      if (show <= 0) return
      const g = Math.max(0.6, cw * 0.17); hg.fillStyle = "#0d0d0d"
      let k = 0
      halves.forEach((L, li) => { for (let y = 0; y < L.rows; y++) for (let x = 0; x < L.cols; x++) {
        if (!L.on[y * L.cols + x]) continue
        k++
        if (show < 1 && turn(k) * 0.98 > show) continue
        const px = lefts[li] + x * cw, py = top + y * cw
        hg.fillRect(px, py, cw - g, cw - g)
      } })
    }
    // ---- pointer
    const ptr = { x: 0, y: 0, on: false, e: 0, lx: -1e4, ly: 0 }
    let pressed = false, held = 0, dust = 0, dusting = false
    const move = (e: PointerEvent) => { const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; ptr.e = Math.min(1.5, ptr.e + Math.hypot(x - ptr.x, y - ptr.y) / 260); ptr.x = x; ptr.y = y; ptr.on = true }
    const leave = () => { ptr.on = false; ptr.lx = -1e4; pressed = false }
    const down = (e: Event) => { e.preventDefault(); pressed = true }, up = (e: Event) => { pressed = false; if ((e as PointerEvent).pointerType === "touch") leave() }
    const kd = (e: KeyboardEvent) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); pressed = true } }, stop = (e: Event) => e.preventDefault()
    stage.addEventListener("pointermove", move); stage.addEventListener("pointerdown", move); stage.addEventListener("pointerleave", leave)
    hb.addEventListener("pointerdown", down); addEventListener("pointerup", up); addEventListener("pointercancel", up)
    hb.addEventListener("keydown", kd); hb.addEventListener("keyup", up); hb.addEventListener("contextmenu", stop)

    const look = { y: 0.3, p: 0 }, trail: Trail = [], e = new THREE.Euler(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), m3 = new THREE.Matrix4()
    const put = (o: THREE.Matrix4, x: number, y: number, z: number, s: number, rx: number, ry: number, piv: number) => { e.set(rx, ry, 0, "XYZ"); o.makeTranslation(x, y + piv * s, z).multiply(m1.makeRotationFromEuler(e)).multiply(m2.makeScale(s, s, s)).multiply(m3.makeTranslation(0, -piv, 0)) }
    const mix = (p: number, q: number, t: number) => p + (q - p) * t
    const pane = (el: HTMLElement, on: number) => { el.style.visibility = on > 0.01 ? "visible" : "hidden"; el.style.setProperty("--on", on.toFixed(3)) }
    let shown = -1, sw = 0
    const frame = (nw: number) => {
      raf = requestAnimationFrame(frame)
      if (!seenIt) return
      const dt = Math.max(0, Math.min(0.05, (nw - last) / 1000)), tn = nw / 1000
      last = nw
      const u = Math.max(0, -tr.getBoundingClientRect().top / H)
      us = us < 0 || quiet ? u : damp(us, u, dt, 0.13)
      const t = born < 0 ? 0 : quiet ? 99 : tn - born
      const out = smooth(us, 0.1, 0.55), left = smooth(us, 0.3, 0.95), burst = clamp01((us - 1.6) / 0.95), settle = smooth(us, 2.3, 3)
      pane(copy.current!, 1 - out); pane(p1.current!, smooth(us, 0.75, 1.1) * (1 - smooth(us, 1.55, 1.8))); pane(p2.current!, smooth(us, 2.3, 2.7))
      hb.style.visibility = out < 0.2 ? "visible" : "hidden"
      // hold him and he goes to dust
      if (pressed && !dusting && out < 0.2) { held += dt; if (held > 1.15) { dusting = true; held = 0; pressed = false; find("aadhi") } } else if (!dusting) held = Math.max(0, held - dt * 3)
      if (dusting) { dust += dt / 2.6; if (dust >= 1) { dust = 0; dusting = false } }
      U.uDust.value = quiet ? 0 : dust < 0.42 ? easeInOut3(dust / 0.42) : 1 - easeInOut3((dust - 0.42) / 0.58)
      U.uShake.value = quiet ? 0 : clamp01(held / 1.15)
      // headline
      const show = (quiet ? 1 : clamp01((t - 0.55) / 0.9) * clamp01((tn - wordAt) / 0.55)) * (1 - out)
      if (dirty || Math.abs(show - shown) > 0.004 || (show === 1 && shown < 1) || (show === 0 && shown > 0)) {
        drawHead(show); shown = show; dirty = false
        if (G) { mask.width = ic.width; mask.height = ic.height; const x = mask.getContext("2d")!; x.drawImage(hc, 0, 0, mask.width, mask.height); x.globalCompositeOperation = "source-in"; x.fillStyle = "#fff"; x.fillRect(0, 0, mask.width, mask.height); uploadTex(G, mask) }
      }
      // ink
      ic.style.opacity = String(1 - smooth(us, 0.25, 0.6))
      if (G && us < 0.7) {
        const drops: { x: number; y: number; r: number }[] = [], un = box.h / 180
        if (!quiet && t > 0.9) {
          const q = 1 - Math.pow(1 - clamp01((t - 0.9) / 0.6), 3)
          for (let j = 0; j < 12; j++) { const v = j / 11; drops.push({ x: box.x + box.w * (0.1 + 0.075 * v) + Math.sin(tn * 1.7 - v * 4) * 5 * (1 - v), y: box.y + box.h * (0.02 - 0.34 * v + 0.1 * v * v) + Math.sin(tn * 2.1 - v * 3) * 3 * v, r: Math.max(10, 40 * (1 - v)) * un * q }) }
          if (t < 3.2) { // one stroke through the whole word
            const f = easeInOut3(clamp01((t - 1.15) / 1.35))
            while (sw < f) { lay(trail, box.x + box.w * (-0.02 + 1.04 * sw), box.y + box.h * (0.55 + 0.26 * Math.sin(sw * 9.2 + 0.6)), 27 * un * (0.86 + 0.22 * Math.sin(sw * 13)), 1.05, tn); sw += Math.max(0.021, (20 * un) / box.w) }
          }
        }
        if (!quiet && ptr.on && t > 1.2 && !(touch && pressed)) {
          const d = Math.hypot(ptr.x - ptr.lx, ptr.y - ptr.ly)
          if (d > 12) {
            const n = ptr.lx < -1e3 ? 1 : Math.min(6, Math.ceil(d / 22))
            for (let s = 1; s <= n; s++) lay(trail, ptr.lx < -1e3 ? ptr.x : mix(ptr.lx, ptr.x, s / n), ptr.lx < -1e3 ? ptr.y : mix(ptr.ly, ptr.y, s / n), (19 + 12 * Math.min(1, d / 60)) * Math.max(0.7, un), 0.35, tn)
            ptr.lx = ptr.x; ptr.ly = ptr.y
          }
        }
        for (let i = party.length - 1; i >= 0; i--) { const p = party[i]; p.y += p.v * dt; p.v += 420 * dt; if (p.y > H + 60) { party.splice(i, 1); continue } if (drops.length < 50 && p.y > -80) drops.push({ x: p.x, y: p.y, r: p.r }, { x: p.x, y: p.y - p.r * 1.3, r: p.r * 0.6 }) }
        dry(trail, tn, 18 * un, drops)
        if (!party.length) all = damp(all, allFound() ? 1 : 0, dt, 1.6)
        drawInk(G, ic.width / W, drops, INK, tn, { all })
      }
      // sculpture
      ptr.e *= Math.exp(-dt * 2.2)
      const nx = ptr.on ? (ptr.x / W) * 2 - 1 : 0, ny = ptr.on ? (ptr.y / H) * 2 - 1 : 0, q = pose(), A = W / H
      look.y = damp(look.y, ptr.on ? nx * 0.3 : quiet ? 0 : Math.sin(tn * 0.35) * 0.09, dt, 0.32); look.p = damp(look.p, ny * 0.07, dt, 0.32)
      put(U.uA.value, mix(0, small ? 0 : -0.44 * A, left), mix(q.y, small ? 0.36 : -0.4, left), mix(0, small ? 0 : 1.55, left), mix(q.s, small ? Math.min(0.64, A * 1.15) : q.s, left), look.p * (1 - left * 0.5), look.y, 0.2)
      put(U.uB.value, small ? 0 : 0.46 * A, small ? 0.62 : -0.02, small ? -1.4 : 0, small ? Math.min(1.1, A * 1.62) : Math.min(1.3, A * 0.8), 0.86 + look.p * 0.4, -0.55 + settle * 0.35 + look.y * 0.25 + (quiet ? 0 : Math.sin(tn * 0.12) * 0.12), 0)
      U.uHem.value = small ? mix(-1.5, -1, left) : -1.5; U.uCut.value = small ? mix(line, -1.02, smooth(left, 0, 0.35)) : -1.02
      U.uT.value = quiet ? (burst > 0.5 ? 1 : 0) : burst
      U.uTime.value = tn
      U.uSolid.value = drawn ? (quiet ? (burst > 0.5 ? 0 : 1) : smooth(t, 1.25, 1.65) * (1 - smooth(burst, 0, 0.05)) * (1 - smooth(U.uDust.value, 0, 0.06))) : 0
      if (born >= 0 && !quiet) U.uIntro.value = clamp01(t / 1.5)
      U.uPtr.value.set(ptr.on ? nx : 9, ptr.on ? -ny : 9)
      U.uRip.value = damp(U.uRip.value, quiet || !ptr.on ? 0 : Math.min(1, 0.35 + ptr.e), dt, 0.2)
      if (R) { cam.position.set(0, 0, 5.6); cam.aspect = A; cam.updateProjectionMatrix(); U.uAspect.value = A; { const sc = q.s * cam.projectionMatrix.elements[5] / 5.6; U.uK.value.set((0.5 * A) / sc, 0.5 / sc) } U.uUnit.value = 0.0041 * (H / (2 * Math.tan((14 * Math.PI) / 180))) * dpr * mix(q.s, small ? 0.62 : q.s, left); R.render(scene, cam) }
    }
    size()
    const ro = new ResizeObserver(size); ro.observe(stage); ro.observe(copy.current!)
    const io = new IntersectionObserver((x) => { seenIt = x[0].isIntersecting; last = performance.now() }); io.observe(tr)
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); geo.dispose(); sheet.geometry.dispose(); tex.dispose(); R?.dispose(); R?.forceContextLoss(); releaseGl(G) }
  }, [])

  return (
    <section ref={track} className="stage" data-tone="yellow">
      <div ref={pin} className="stage-pin">
        <button type="button" tabIndex={-1} className="stage-word" aria-hidden="true" onClick={next} />
        <canvas ref={head} aria-hidden="true" />
        <canvas ref={inkc} aria-hidden="true" />
        <canvas ref={glc} aria-hidden="true" />
        <button ref={hold} type="button" className="stage-hold" aria-label="Aadhi, the college mascot. Press and hold." />
        <div ref={copy} className="stage-copy">
          <div>
            <h1>Code. Create. Connect.&nbsp;’27</h1>
            <p>Rajalakshmi Engineering College welcomes thirty-five guests to two weeks of work and travel in Chennai, from 29 December to 11 January.</p>
          </div>
          <div className="stage-side">
            <button type="button" className="hello" onClick={next}><b lang="mul">{HELLOS[word][1]}</b> is hello in {HELLOS[word][2]}. <u>Another</u></button>
            <p className="clock"><b>{a}</b><span>{b}</span></p>
            <Link to="guests" className="btn">Find your pass</Link>
          </div>
        </div>
        <div ref={p1} className="pane pane-r">
          <h2>You have probably walked past him already.</h2>
          <p>This is Aadhi, the college mascot. He is a blackbuck in a track jacket, and he stands on the roundabout past the main gate with one fist in the air. His wild cousins live in the middle of Chennai, in Guindy National Park.</p>
        </div>
        <div ref={p2} className="pane pane-l">
          <h2>Then he becomes the whole campus.</h2>
          <p>Every roof here is a real one, measured. You will sleep, eat and work inside these walls for a fortnight: twenty-three acres at Thandalam, thirty-five kilometres from the city and its sea.</p>
          <Link to="map" className="btn">Walk around it</Link>
        </div>
      </div>
    </section>
  )
}
