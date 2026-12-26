// One small thing to play with for each guest, made from what they told us about themselves.
import { ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react"
import { layoutLine, lit } from "../lib/pixel"
import { clamp01, damp, rand, still } from "../lib/util"

const Y = "#f6d400", K = "#0d0d0d", B = "#2236d9", W = "#f4f5fa", L = "#8f9cff"
type Pt = { x: number; y: number }
type Draw = (g: CanvasRenderingContext2D, w: number, h: number, dt: number, t: number) => void

/** A canvas that draws itself while it is on screen and hands back the pointer in its own pixels. */
function Pad({ draw, down, move, up, label, hint }: { draw: Draw; down?: (p: Pt, w: number, h: number) => void; move?: (p: Pt, held: boolean, w: number, h: number) => void; up?: () => void; label: string; hint?: ReactNode }) {
  const ref = useRef<HTMLCanvasElement>(null), f = useRef({ draw, down, move, up }); f.current = { draw, down, move, up }
  useLayoutEffect(() => {
    const c = ref.current!, g = c.getContext("2d")!; let raf = 0, last = performance.now(), on = false, w = 1, h = 1, held = false
    const size = () => { const d = Math.min(devicePixelRatio || 1, 2); w = c.clientWidth; h = c.clientHeight; c.width = w * d; c.height = h * d; g.setTransform(d, 0, 0, d, 0, 0) }
    size(); const ro = new ResizeObserver(size); ro.observe(c)
    const io = new IntersectionObserver((e) => { on = e[0].isIntersecting; last = performance.now() }); io.observe(c)
    const tick = (n: number) => { raf = requestAnimationFrame(tick); if (!on) return; const dt = Math.max(0, Math.min(0.05, (n - last) / 1000)); last = n; f.current.draw(g, w, h, dt, n / 1000) }
    raf = requestAnimationFrame(tick)
    const at = (e: PointerEvent) => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
    const d = (e: PointerEvent) => { held = true; try { c.setPointerCapture(e.pointerId) } catch { /* fine */ } f.current.down?.(at(e), w, h) }
    const m = (e: PointerEvent) => f.current.move?.(at(e), held, w, h), u = () => { if (held) { held = false; f.current.up?.() } }
    c.addEventListener("pointerdown", d); c.addEventListener("pointermove", m); c.addEventListener("pointerup", u); c.addEventListener("pointercancel", u)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); c.removeEventListener("pointerdown", d); c.removeEventListener("pointermove", m); c.removeEventListener("pointerup", u); c.removeEventListener("pointercancel", u) }
  }, [])
  return <div className="toy"><canvas ref={ref} role="img" aria-label={label} />{hint && <div className="toy-say">{hint}</div>}</div>
}
const fill = (g: CanvasRenderingContext2D, c: string, w: number, h: number) => { g.fillStyle = c; g.fillRect(0, 0, w, h) }
const dot = (g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }

/** A broad nib, thick one way and thin the other. */
function Pen() {
  const ink = useRef<(Pt & { w: number; b?: boolean })[]>([]), [n, setN] = useState(0)
  return <Pad label="A sheet of paper to sign" hint={<><span>{n ? "A fine hand." : "Sign here. The nib is broad."}</span>{n > 0 && <button type="button" onClick={() => { ink.current = []; setN(0) }}>New sheet</button>}</>}
    draw={(g, w, h) => {
      fill(g, "#e3e6f2", w, h); g.strokeStyle = "#b5b9cf"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(24, h * 0.72); g.lineTo(w - 24, h * 0.72); g.stroke()
      g.fillStyle = B; const P = ink.current
      for (let i = 0; i < P.length; i++) { const p = P[i], q = p.b || !i ? p : P[i - 1], ex = 6.2, ey = -4.4; g.beginPath(); g.moveTo(p.x - ex, p.y - ey); g.lineTo(p.x + ex, p.y + ey); g.lineTo(q.x + ex, q.y + ey); g.lineTo(q.x - ex, q.y - ey); g.fill(); g.lineWidth = 1.4; g.strokeStyle = B; g.stroke() }
    }}
    down={(p) => { ink.current.push({ ...p, w: 1, b: true }); setN((x) => x + 1) }} move={(p, held) => { if (held && ink.current.length < 4000) ink.current.push({ ...p, w: 1 }) }} />
}

/** A stamp for every place on the way. */
const PLACES = ["KANCHIPURAM", "MADRAS", "SANTHOME", "AUROVILLE", "PONDICHERRY", "MYLAPORE", "DAKSHINACHITRA", "MAHABALIPURAM"]
function Stamps() {
  const s = useRef<(Pt & { i: number; at: number; r: number })[]>([]), [n, setN] = useState(0)
  return <Pad label="A page for stamps" hint={<span>{n === 0 ? "Press anywhere. One stamp for each place you will see." : n < 8 ? `${8 - n} to go.` : "Full page. You will need a longer trip."}</span>}
    draw={(g, w, h, _dt, t) => {
      fill(g, Y, w, h); const k = Math.min(1, w / 520)
      for (const q of s.current) {
        const a = still() ? 1 : clamp01((t - q.at) / 0.16), z = (1 + (1 - a) * 0.8) * k; g.save(); g.translate(q.x, q.y); g.rotate(q.r); g.scale(z, z); g.globalAlpha = a; g.strokeStyle = g.fillStyle = [B, K][q.i % 2]; g.lineWidth = 3.4
        g.font = "800 17px Anek, sans-serif"; g.textAlign = "center"; const tw = Math.max(92, g.measureText(PLACES[q.i]).width + 26)
        if (q.i % 3 === 0) { g.beginPath(); g.ellipse(0, 0, tw / 2 + 8, 42, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(0, 0, tw / 2 + 1, 35, 0, 0, 7); g.lineWidth = 1.4; g.stroke() } else { g.strokeRect(-tw / 2, -30, tw, 60); g.lineWidth = 1.4; g.strokeRect(-tw / 2 + 6, -24, tw - 12, 48) }
        g.fillText(PLACES[q.i], 0, 3); g.font = "600 13px Anek, sans-serif"; g.fillText("ARRIVED", 0, 20); g.restore()
      }
    }}
    down={(p, w, h) => { if (s.current.length >= 8) { s.current = []; setN(0); return } const i = s.current.length; s.current.push({ x: Math.min(w - 70, Math.max(70, p.x)), y: Math.min(h - 70, Math.max(40, p.y)), i, at: performance.now() / 1000, r: (rand(i * 7 + p.x) - 0.5) * 0.7 }); setN(i + 1) }} />
}

/** One lift, one hello. */
const HI = ["Vanakkam", "Cześć", "Pryvit", "Hola", "Sälem", "Sawasdee", "Hallo", "Selamat", "Namaste", "Ahlan"]
function Reps() {
  const s = useRef({ y: 0, v: 0, up: false }), [n, setN] = useState(0)
  return <Pad label="A barbell" hint={<span>{n === 0 ? "Press and hold to lift. Let go to lower." : n < 10 ? `${n} of 10: ${HI[n - 1]}!` : "Ten hellos. That is the whole table."}</span>}
    draw={(g, w, h, dt) => {
      const q = s.current, top = q.y > 0.94; q.y = clamp01(damp(q.y, q.up ? 1 : 0, dt, q.up ? 0.34 : 0.16)); if (!top && q.y > 0.94) setN((x) => (x >= 10 ? 1 : x + 1))
      fill(g, B, w, h); const y = h * 0.7 - q.y * h * 0.36, m = w / 2, sag = (q.up ? 1 : 0.2) * (1 - q.y) * 9 + 2, r = Math.min(w * 0.36, 210)
      g.fillStyle = "#1a2ab4"; g.fillRect(0, h * 0.7 + 34, w, h)
      g.strokeStyle = W; g.lineWidth = 7; g.lineCap = "round"; g.beginPath(); g.moveTo(m - r - 34, y + sag); g.quadraticCurveTo(m, y - sag, m + r + 34, y + sag); g.stroke()
      const pl = Math.min(6, 2 + Math.ceil(n / 2.5))
      for (const d of [-1, 1]) for (let i = 0; i < pl; i++) { const ph = 64 - i * 7; g.fillStyle = i % 2 ? K : Y; g.beginPath(); g.roundRect(m + d * (r + i * 13) - 5.5, y + sag * 0.8 - ph / 2, 11, ph, 5); g.fill() }
      if (n) { g.fillStyle = Y; g.font = `800 ${Math.min(46, w * 0.1)}px Anek, sans-serif`; g.textAlign = "center"; g.globalAlpha = clamp01(q.y * 1.6); g.fillText(HI[n - 1], m, y - 24); g.globalAlpha = 1 }
    }}
    down={() => { s.current.up = true }} up={() => { s.current.up = false }} />
}

/** A tooth, waiting for an artist. */
const TOOTH = ["...####..####...", "..############..", ".##############.", ".##############.", ".##############.", ".##############.", "..############..", "..############..", "..############..", "..#####..#####..", "...####..####...", "...###....###...", "...###....###...", "....#......#...."]
function Tooth() {
  const [c, setC] = useState(B), col = useRef(c); col.current = c
  const px = useRef<Record<number, string>>({}), box = useRef({ x: 0, y: 0, s: 1 })
  const put = (p: Pt) => { const b = box.current, x = Math.floor((p.x - b.x) / b.s), y = Math.floor((p.y - b.y) / b.s); if (TOOTH[y]?.[x] === "#") px.current[y * 16 + x] = col.current }
  return <Pad label="A tooth made of squares, to colour in" hint={<><span>Drag to paint.</span><span className="swatches">{[B, Y, L, K, W].map((x) => <button key={x} type="button" aria-label={{ [B]: "Blue", [Y]: "Yellow", [L]: "Lavender", [K]: "Black", [W]: "White" }[x]} aria-pressed={c === x} style={{ background: x }} onClick={() => setC(x)} />)}</span></>}
    draw={(g, w, h) => { fill(g, K, w, h); const s = Math.floor(Math.min((h - 78) / 14, w / 18)), x0 = (w - s * 16) / 2, y0 = 14; box.current = { x: x0, y: y0, s }; TOOTH.forEach((r, y) => { for (let x = 0; x < 16; x++) if (r[x] === "#") { g.fillStyle = px.current[y * 16 + x] || W; g.fillRect(x0 + x * s, y0 + y * s, s - 1.5, s - 1.5) } }) }}
    down={put} move={(p, held) => held && put(p)} />
}

/** A lens. What looks like noise is a word. */
function Lens() {
  const p = useRef({ x: -1, y: -1, tx: -1, ty: -1 }), [seen, setSeen] = useState(false), run = useRef(0)
  const word = useRef(layoutLine("CURIOUS"))
  return <Pad label="A lens over a field of dots" hint={<span>{seen ? "Good word for a scientist." : "Move the lens. There is a word in the noise."}</span>}
    draw={(g, w, h, dt, t) => {
      const q = p.current; if (q.tx < 0) { q.tx = w * 0.16; q.ty = h * 0.4 } if (q.x < 0) { q.x = q.tx; q.y = q.ty } q.x = damp(q.x, q.tx, dt, 0.09); q.y = damp(q.y, q.ty, dt, 0.09)
      fill(g, W, w, h); const L0 = word.current, s = Math.min(w / (L0.cols + 8), h / 20), x0 = (w - L0.cols * s) / 2, y0 = h * 0.42 - 5 * s, nx = Math.ceil(w / s), ny = Math.ceil(h / s), R = Math.min(78, h * 0.3)
      const paint = (inside: boolean) => { for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const cx0 = Math.floor(x0 / s), wx = i - cx0, wy = j - Math.floor(y0 / s), on = wx >= 0 && wx < L0.cols && wy >= 0 && wy < 10 && L0.on[wy * L0.cols + wx], r = rand(i * 57 + j * 131), X = i * s + s / 2, Yy = j * s + s / 2
        if (inside) { if (Math.hypot(X - q.x, Yy - q.y) > R + s) continue; dot(g, X, Yy, on ? s * 0.46 : s * 0.12, on ? B : L) } else dot(g, X, Yy, s * (0.16 + 0.24 * (still() ? r : Math.abs(Math.sin(t * 0.7 + r * 40)))), "#b9bfd9") } }
      paint(false); g.save(); g.beginPath(); g.arc(q.x, q.y, R, 0, 7); g.clip(); fill(g, Y, w, h); paint(true); g.restore()
      g.strokeStyle = K; g.lineWidth = 7; g.beginPath(); g.arc(q.x, q.y, R, 0, 7); g.stroke(); g.lineCap = "round"; g.lineWidth = 13; g.beginPath(); g.moveTo(q.x + R * 0.76, q.y + R * 0.76); g.lineTo(q.x + R * 1.25, q.y + R * 1.25); g.stroke()
      if (q.x > w * 0.72) run.current = 1; if (run.current && !seen) setSeen(true)
    }}
    move={(a) => { p.current.tx = a.x; p.current.ty = a.y }} down={(a) => { p.current.tx = a.x; p.current.ty = a.y }} />
}

/** Seven waves, tuned. They sound only while you press, so the page is never loud by surprise. */
const NOTE = [196, 220, 261.6, 293.7, 329.6, 392, 440]
function Waves() {
  const amp = useRef(NOTE.map(() => ({ a: 0, x: 0.5, t: 0 }))), last = useRef(-1), au = useRef<AudioContext | null>(null)
  useEffect(() => () => { au.current?.close().catch(() => {}) }, [])
  const ring = (i: number, x: number, loud: boolean) => {
    const q = amp.current[i]; q.a = 1; q.x = x; q.t = 0; if (!loud) return
    try { const c = (au.current ||= new AudioContext()), n = c.currentTime, o = c.createOscillator(), v = c.createGain(); o.type = "triangle"; o.frequency.value = NOTE[NOTE.length - 1 - i]; v.gain.setValueAtTime(0, n); v.gain.linearRampToValueAtTime(0.13, n + 0.012); v.gain.exponentialRampToValueAtTime(0.0008, n + 1.5); o.connect(v).connect(c.destination); o.start(n); o.stop(n + 1.6) } catch { /* no sound here */ }
  }
  const hit = (p: Pt, h: number) => Math.floor(((p.y - h * 0.1) / (h * 0.68)) * 7)
  return <Pad label="Seven waves you can pluck" hint={<span>Press and drag across the waves. With sound.</span>}
    draw={(g, w, h, dt, t) => {
      fill(g, B, w, h)
      amp.current.forEach((q, i) => { q.a *= Math.exp(-dt * 1.7); q.t += dt; const y0 = h * 0.1 + ((i + 0.5) / 7) * h * 0.68; g.strokeStyle = i % 3 === 1 ? Y : i % 3 ? L : W; g.lineWidth = 3 + q.a * 2; g.beginPath()
        for (let x = 0; x <= w; x += 6) { const u = x / w, e = Math.sin(Math.PI * u), v = (still() ? 0 : Math.sin(u * 14 + t * 1.1 + i * 1.3) * 5) + Math.sin(u * 9 * Math.PI + i) * Math.sin(q.t * 34) * 15 * q.a * e * Math.exp(-Math.pow((u - q.x) * 2.2, 2)); x ? g.lineTo(x, y0 + v) : g.moveTo(x, y0 + v) } g.stroke() })
    }}
    down={(p, w, h) => { const i = hit(p, h); last.current = i; if (i >= 0 && i < 7) ring(i, p.x / w, true) }}
    move={(p, held, w, h) => { const i = hit(p, h); if (i !== last.current) { last.current = i; if (i >= 0 && i < 7) ring(i, p.x / w, held) } }} />
}

/** In for four, hold for four, out for six. */
function Breath() {
  const [go, setGo] = useState(0), t0 = useRef(0), [say, setSay] = useState(""), was = useRef("")
  return <Pad label="A circle that breathes" hint={<span>{go ? say : "Press to begin. Three breaths."}</span>}
    draw={(g, w, h, _dt, t) => {
      const c = Math.min(h * 0.33, w * 0.3), s = go ? t - t0.current : 0, k = Math.floor(s / 14), u = s % 14
      let r = 0.42, txt = ""
      if (go && k < 3) { const e = (x: number) => x * x * (3 - 2 * x); r = u < 4 ? 0.42 + 0.58 * e(u / 4) : u < 8 ? 1 : 1 - 0.58 * e((u - 8) / 6); txt = `${u < 4 ? "In" : u < 8 ? "Hold" : "Out"}, ${Math.ceil(u < 4 ? 4 - u : u < 8 ? 8 - u : 14 - u)}. Breath ${k + 1} of 3.` } else if (go) txt = "Better. Now, lunch."
      if (txt !== was.current) { was.current = txt; setSay(txt) }
      fill(g, L, w, h); const m = w / 2, y = h * 0.42; for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + (still() ? 0 : t * 0.05); g.globalAlpha = 0.5; dot(g, m + Math.cos(a) * c * r * 0.52, y + Math.sin(a) * c * r * 0.52, c * r * 0.52, i % 2 ? W : Y) } g.globalAlpha = 1; dot(g, m, y, c * 0.2, K)
    }}
    down={() => { t0.current = performance.now() / 1000; setGo((x) => x + 1) }} />
}

/** How hot? */
const HOT = ["Plain. The cook is a little hurt.", "Gentle. A good place to start.", "Chennai, on a quiet day.", "Your nose has noticed.", "Ask for curd rice. Now."]
function Spice() {
  const [v, setV] = useState(1), a = useRef(1)
  return <div className="toy-wrap"><Pad label="A pan of butter masala" hint={<span>{HOT[v]}</span>}
    draw={(g, w, h, dt, t) => {
      a.current = damp(a.current, v, dt, 0.2); const q = a.current / 4, m = w / 2, y = h * 0.42, r = Math.min(h * 0.31, w * 0.34), mix = (p: number[], n: number[]) => `rgb(${p.map((x, i) => Math.round(x + (n[i] - x) * q)).join()})`
      fill(g, K, w, h); g.fillStyle = "#5b5e72"; g.beginPath(); g.roundRect(m + r * 0.9, y - 10, r * 1.1, 20, 10); g.fill(); dot(g, m, y, r * 1.1, "#5b5e72"); dot(g, m, y, r, mix([246, 212, 0], [214, 40, 20]))
      for (let i = 0; i < 9; i++) { const b = rand(i + 3) * 6.28, d = Math.sqrt(rand(i + 20)) * r * 0.72; g.save(); g.translate(m + Math.cos(b) * d, y + Math.sin(b) * d); g.rotate(b); g.fillStyle = W; g.beginPath(); g.roundRect(-11, -11, 22, 22, 6); g.fill(); g.restore() }
      const nb = still() ? 0 : 3 + Math.round(q * 16); for (let i = 0; i < nb; i++) { const u = (t * (0.6 + rand(i) * 0.7) + rand(i + 9)) % 1, b = rand(i + 40) * 6.28, d = Math.sqrt(rand(i + 60)) * r * 0.85; g.globalAlpha = 1 - u; g.strokeStyle = K; g.lineWidth = 2; g.beginPath(); g.arc(m + Math.cos(b) * d, y + Math.sin(b) * d, 2 + u * 9, 0, 7); g.stroke() } g.globalAlpha = 1
    }} /><input className="slide" type="range" min={0} max={4} step={1} value={v} onChange={(e) => setV(+e.target.value)} aria-label="How hot" aria-valuetext={HOT[v]} /></div>
}

/** Four syllables that every dancer here counts with. The rhythm grows by one each time. */
const SYL = ["tha", "ka", "dhi", "mi"]
function Beat() {
  const [seq, setSeq] = useState<number[]>([]), [i, setI] = useState(0), [lit0, setLit] = useState(-1), [say, setSay] = useState("Press start, watch, then repeat."), busy = useRef(false), T = useRef<number[]>([])
  useEffect(() => () => T.current.forEach(clearTimeout), [])
  const play = (s: number[]) => { busy.current = true; setI(0); s.forEach((x, k) => { T.current.push(window.setTimeout(() => setLit(x), 450 + k * 520), window.setTimeout(() => setLit(-1), 450 + k * 520 + 360)) }); T.current.push(window.setTimeout(() => { busy.current = false; setSay("Your turn.") }, 450 + s.length * 520)) }
  const next = (s: number[]) => { const n = [...s, Math.floor(Math.random() * 4)]; setSeq(n); setSay(`${n.length} ${n.length === 1 ? "beat" : "beats"}. Watch.`); play(n) }
  const tap = (k: number) => {
    if (busy.current || !seq.length) return
    setLit(k); T.current.push(window.setTimeout(() => setLit(-1), 180))
    if (seq[i] !== k) { setSay(`You kept ${seq.length - 1}. Even teachers lose count.`); setSeq([]); return }
    if (i + 1 === seq.length) { busy.current = true; setSay("Yes."); T.current.push(window.setTimeout(() => next(seq), 700)) } else setI(i + 1)
  }
  return <div className="toy beat"><div>{SYL.map((x, k) => <button key={x} type="button" data-on={lit0 === k ? "" : undefined} onClick={() => tap(k)}>{x}</button>)}</div><div className="toy-say"><span role="status">{say}</span>{!seq.length && <button type="button" onClick={() => next([])}>Start</button>}</div></div>
}

/** A horse, and the clay pots people leave in the road. */
function Horse() {
  const s = useRef({ y: 0, v: 0, d: 0, sp: 150, pots: [520, 860, 1240] as number[], n: 0, stop: 0 }), [n, setN] = useState(0), [best, setBest] = useState(0)
  return <Pad label="A horse cantering. Press to jump" hint={<span>{n ? `${n} ${n === 1 ? "pot" : "pots"} cleared${best > n ? `, best ${best}` : ""}.` : "Press to jump the pots."}</span>}
    draw={(g, w, h, dt, t) => {
      const q = s.current, gy = h * 0.7, X = Math.min(130, w * 0.24); q.stop = Math.max(0, q.stop - dt); const sp = still() ? 0 : q.stop ? 0 : q.sp
      q.d += sp * dt; q.v += 1250 * dt; q.y = Math.min(0, q.y + q.v * dt); if (q.y === 0) q.v = 0
      q.pots = q.pots.map((p) => p - sp * dt); q.pots = q.pots.map((p) => { if (p < -40) { q.n++; q.sp = Math.min(330, q.sp + 7); setN(q.n); setBest((b) => Math.max(b, q.n)); return Math.max(...q.pots) + 260 + rand(q.d) * 300 } return p })
      if (!q.stop && q.pots.some((p) => Math.abs(p - X) < 20 && q.y > -24)) { q.stop = 0.7; q.n = 0; q.sp = 150; setN(0); q.pots = [X + 420, X + 780, X + 1150] }
      fill(g, Y, w, h); g.fillStyle = "#e3bd00"; g.fillRect(0, gy + 3, w, h); g.fillStyle = K; for (let i = 0; i < 12; i++) g.fillRect(((i * 130 - q.d) % (12 * 130) + 12 * 130) % (12 * 130) - 60, gy + 16 + (i % 3) * 7, 26, 2.5)
      for (const p of q.pots) { g.fillStyle = B; g.beginPath(); g.ellipse(p, gy - 11, 15, 13, 0, 0, 7); g.fill(); g.fillRect(p - 8, gy - 28, 16, 6); g.fillRect(p - 5, gy - 24, 10, 6) }
      const y = gy - 40 + q.y + (q.y ? 0 : Math.sin(q.d * 0.09) * 2.4), ph = q.d * 0.075, air = q.y < -4
      g.save(); g.translate(X, y); g.rotate(air ? clamp01(-q.v / 900 + 0.5) * -0.36 + 0.14 : Math.sin(q.d * 0.09 + 1) * 0.04); g.strokeStyle = K; g.fillStyle = K; g.lineCap = "round"; g.lineJoin = "round"; g.lineWidth = 6.5
      for (const [lx, o, f] of [[-20, 0, 0], [-15, 0.9, 0], [17, 2.6, 1], [22, 3.4, 1]]) { const a = air ? (f ? 0.9 : -0.9) : Math.sin(ph + o) * 0.8, b = air ? (f ? -0.8 : -0.4) : a - 0.35 - Math.cos(ph + o) * 0.5; g.beginPath(); g.moveTo(lx, 8); const kx = lx + Math.sin(a) * 17, ky = 8 + Math.cos(a) * 17; g.lineTo(kx, ky); g.lineTo(kx + Math.sin(b) * 17, ky + Math.cos(b) * 17); g.stroke() }
      g.beginPath(); g.ellipse(0, 0, 30, 14, -0.05, 0, 7); g.fill(); g.lineWidth = 14; g.beginPath(); g.moveTo(21, -4); g.lineTo(37, -27); g.stroke(); g.lineWidth = 10; g.beginPath(); g.moveTo(37, -28); g.lineTo(53, -20); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(36, -32); g.lineTo(38, -41); g.stroke()
      g.lineWidth = 5; const tw = Math.sin(t * 7) * 4; g.beginPath(); g.moveTo(-28, -5); g.quadraticCurveTo(-42, -8 + tw, -47, 9 + tw); g.stroke(); g.lineWidth = 4; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(24 + i * 3.6, -13 - i * 5.4); g.lineTo(14 + i * 3.2, -17 - i * 5 + tw * 0.6); g.stroke() }
      g.restore()
    }}
    down={() => { const q = s.current; if (q.y > -3) { q.v = -470; q.y = -4 } }} />
}

/** Hold to gather yourself, let go to strike. */
function Break() {
  const s = useRef({ p: 0, held: false, hit: 0, ok: 0 }), [n, setN] = useState(0), [say, setSay] = useState("Hold. Let go inside the blue.")
  return <Pad label="Stacked boards" hint={<span>{say}</span>}
    draw={(g, w, h, dt) => {
      const q = s.current; q.p = q.held ? (q.p + dt * (0.75 + n * 0.16)) % 1.0001 : q.p; q.hit = Math.max(0, q.hit - dt)
      fill(g, "#e3e6f2", w, h); const m = w / 2, bw = Math.min(w * 0.56, 290), k = 1 + (n % 4), z = 0.24 - (n % 4) * 0.035, y0 = h * 0.3, open = q.ok && q.hit > 0 ? 1 - Math.pow(1 - clamp01((1.3 - q.hit) / 0.5), 3) : 0, sh = !q.ok && q.hit > 0 ? Math.sin(q.hit * 60) * 5 * q.hit : 0
      g.fillStyle = K; g.fillRect(m - bw / 2 - 2, y0 + k * 17 + 4, 20, h * 0.36); g.fillRect(m + bw / 2 - 18, y0 + k * 17 + 4, 20, h * 0.36)
      for (let i = 0; i < k; i++) for (const d of [-1, 1]) { g.save(); g.translate(m + (d * bw) / 2 + sh, y0 + i * 17); g.rotate(-d * open * (0.75 + i * 0.08)); g.fillStyle = i % 2 ? "#cfae00" : Y; g.beginPath(); g.moveTo(0, 0); g.lineTo((-d * bw) / 2 + (open ? d * 5 : 0), 0); g.lineTo((-d * bw) / 2 - (open ? d * 6 : 0), 14); g.lineTo(0, 14); g.fill(); g.restore() }
      const gy = h - 80, gw = Math.min(w - 48, 420), gx = m - gw / 2; g.fillStyle = "#b5b9cf"; g.beginPath(); g.roundRect(gx, gy, gw, 14, 7); g.fill(); g.fillStyle = B; g.beginPath(); g.roundRect(gx + gw * (0.8 - z / 2), gy, gw * z, 14, 7); g.fill(); dot(g, gx + gw * q.p, gy + 7, 12, K)
    }}
    down={() => { const q = s.current; if (q.hit > 0.3) return; q.held = true; q.p = 0; q.hit = 0; setSay("Breathe in.") }}
    up={() => { const q = s.current; if (!q.held) return; q.held = false; const z = 0.24 - (n % 4) * 0.035, ok = Math.abs(q.p - 0.8) < z / 2; q.ok = ok ? 1 : 0; q.hit = ok ? 1.3 : 0.7; if (ok) { setSay(n % 4 === 3 ? "Four boards. Osu." : `${(n % 4) + 1} down. One more board.`); setTimeout(() => setN((x) => x + 1), 1250) } else setSay(q.p < 0.8 ? "Too early. Again." : "Too late. Again.") }} />
}

/** A dovetail, a little out of line. */
function Joint() {
  const s = useRef({ x: 150, y: 34, dx: 0, dy: 0, on: false, done: 0 }), [ok, setOk] = useState(false)
  const tail = (g: CanvasRenderingContext2D, d: number) => { g.beginPath(); g.moveTo(0, -52); for (const y of [-34, 0, 34]) { g.lineTo(0, y - 8); g.lineTo(-34, y - 14); g.lineTo(-34, y + 14); g.lineTo(0, y + 8) } g.lineTo(0, 52); g.lineTo(d, 52); g.lineTo(d, -52); g.closePath() }
  return <Pad label="Two boards with a dovetail joint" hint={<><span>{ok ? "It fits. No nails, no glue." : "Slide the loose board home."}</span>{ok && <button type="button" onClick={() => { Object.assign(s.current, { x: 120 + Math.random() * 60, y: (Math.random() - 0.5) * 90, done: 0 }); setOk(false) }}>Take it apart</button>}</>}
    draw={(g, w, h, dt, t) => {
      const q = s.current, m = w / 2, y = h * 0.4, D = Math.min(w * 0.36, 190); if (!q.on && !q.done && Math.hypot(q.x, q.y) < 17) { q.done = t; setOk(true) } if (q.done) { q.x = damp(q.x, 0, dt, 0.05); q.y = damp(q.y, 0, dt, 0.05) }
      fill(g, B, w, h); const grain = (x0: number, x1: number) => { g.strokeStyle = "rgb(13 13 13 / .22)"; g.lineWidth = 1.6; for (let i = -4; i <= 4; i++) { g.beginPath(); for (let x = x0; x <= x1; x += 10) { const v = i * 11 + Math.sin(x * 0.03 + i) * 3; x === x0 ? g.moveTo(x, v) : g.lineTo(x, v) } g.stroke() } }
      g.save(); g.translate(m + 17, y); g.save(); g.beginPath(); g.rect(-D - 17, -52, D + 17, 104); g.fillStyle = Y; g.fill(); g.clip(); grain(-D - 20, 10); g.restore(); g.save(); tail(g, 1); g.clip(); g.fillStyle = B; g.fillRect(-36, -53, 40, 106); g.restore()
      g.translate(q.x, q.y); g.save(); tail(g, D); g.fillStyle = q.done ? "#eac900" : W; g.fill(); g.clip(); grain(-40, D); g.restore(); g.strokeStyle = K; g.lineWidth = 2.5; tail(g, D); g.stroke(); g.restore()
    }}
    down={(p) => { const q = s.current; if (q.done) return; q.on = true; q.dx = p.x - q.x; q.dy = p.y - q.y }} move={(p, held, w) => { const q = s.current; if (held && q.on) { q.x = Math.max(0, Math.min(w * 0.4, p.x - q.dx)); q.y = Math.max(-70, Math.min(80, p.y - q.dy)) } }} up={() => { s.current.on = false }} />
}

/** The Taj Mahal, one light at a time. */
const TAJ = ["................#", "................#", "...............##", "..#...........###", ".###.........####", "..#.........#####", "..#....#....#####", "..#...###...#####", "..#..#####...####", "..#..#####...####", "..#...###..######", "..#..############", "..#..##.###.###..", "..#..##.###.##...", "..#..##.###.##...", "..#..##.###.##...", ".###.##.###.##...", "#################", "#################"].map((r) => r + [...r.slice(0, -1)].reverse().join(""))
function Taj() {
  const on = useRef(new Map<number, number>()), all = useRef(lit(TAJ)), [n, setN] = useState(0), box = useRef({ x: 0, y: 0, s: 1 }), N = all.current.length
  const put = (p: Pt) => { const b = box.current, t = performance.now() / 1000; let add = 0; all.current.forEach(([x, y], i) => { if (!on.current.has(i) && Math.hypot(b.x + (x + 0.5) * b.s - p.x, b.y + (y + 0.5) * b.s - p.y) < b.s * 2.3) { on.current.set(i, t); add++ } }); if (add) setN(on.current.size) }
  return <Pad label="The Taj Mahal in unlit squares" hint={<><span>{n >= N ? "There it is. Go and see the real one." : `${Math.round(1590 * (1 - n / N)).toLocaleString("en-GB")} km to go. Drag across the dark.`}</span>{n >= N && <button type="button" onClick={() => { on.current.clear(); setN(0) }}>Lights out</button>}</>}
    draw={(g, w, h, _dt, t) => { fill(g, K, w, h); const s = Math.min((w - 30) / 33, (h - 74) / 19), x0 = (w - s * 33) / 2, y0 = 14 + (h - 74 - s * 19) / 2; box.current = { x: x0, y: y0, s }; all.current.forEach(([x, y], i) => { const a = on.current.get(i), k = a === undefined ? 0 : clamp01((t - a) / 0.35); g.fillStyle = k ? (n >= N && !still() ? (Math.sin(t * 2 + x * 0.4 + y) > 0.6 ? W : Y) : Y) : "#262833"; const e = (s - 1.4) * (k ? 0.6 + 0.4 * k : 1); g.fillRect(x0 + x * s + (s - e) / 2, y0 + y * s + (s - e) / 2, e, e) }) }}
    down={put} move={(p, held) => held && put(p)} />
}

export const TOYS: Record<string, () => ReactNode> = { pen: () => <Pen />, stamps: () => <Stamps />, reps: () => <Reps />, tooth: () => <Tooth />, lens: () => <Lens />, waves: () => <Waves />, breath: () => <Breath />, spice: () => <Spice />, beat: () => <Beat />, horse: () => <Horse />, boards: () => <Break />, joint: () => <Joint />, taj: () => <Taj /> }
