import { FormEvent, useEffect, useLayoutEffect, useRef, useState } from "react"
import * as THREE from "three"
import { bust } from "../lib/cloud"
import { trip } from "../lib/store"
import { FULL, Reply, SNACKS, answer, hello, starters } from "../lib/talk"
import { coarse, cx, damp, still } from "../lib/util"
import { useVault } from "../lib/vault"
import { Pixels, PageId, useNav } from "./Shell"

const VERT = `uniform float uUnit,uPre,uWake,uFat;attribute vec3 nA;attribute float ik;varying float vA;
void main(){vec4 w=modelMatrix*vec4(position,1.);vec3 n=normalize(mat3(modelMatrix)*nA);vec4 mv=viewMatrix*w;float face=dot(n,normalize(cameraPosition-w.xyz));
float s=pow(ik,.5+uFat*.55)*(2.55+uFat*1.5)*smoothstep(.02,.34,face)*mix(.8,1.,uWake);if(uPre>.5){s=face<.02?0.:2.6;mv.z-=.075;}
vA=min(1.,s*3.)*smoothstep(-.02,.2,position.y);gl_Position=s<=.05?vec4(9.):projectionMatrix*mv;gl_PointSize=max(s*2.*uUnit/-mv.z,uPre>.5?0.:.8);}`
const FRAG = `varying float vA;void main(){float d=length(gl_PointCoord-.5);float w=fwidth(d);float a=1.-smoothstep(.5-w*1.4,.5,d);if(a*vA<.03)discard;gl_FragColor=vec4(.05,.05,.05,a*vA);}`
type Mood = "hop" | "nod" | "shake" | "spin" | "munch"

/** Aadhi from the chest up, in the round, in the same dots as the big one. He looks at your pointer and reacts to what is said. */
function Bust({ awake, mood }: { awake: boolean; mood: { m: Mood; k: number } | null }) {
  const cv = useRef<HTMLCanvasElement>(null), act = useRef({ m: "" as string, t: 9 }), wake = useRef(awake)
  useEffect(() => { if (mood) act.current = { m: mood.m, t: 0 } }, [mood])
  useEffect(() => { if (awake && !wake.current) act.current = { m: "spin", t: 0 }; wake.current = awake }, [awake])
  useLayoutEffect(() => {
    const c = cv.current!; let R: THREE.WebGLRenderer
    try { R = new THREE.WebGLRenderer({ canvas: c, alpha: true, antialias: false }) } catch { return }
    R.outputColorSpace = THREE.LinearSRGBColorSpace
    const big = c.clientWidth > 130, part = big ? 0.5 : 0.8, tall = big ? 1.86 : 1.34, geo = bust(part), S = new THREE.Scene(), cam = new THREE.PerspectiveCamera((Math.atan(tall / 2 / 4.5) * 360) / Math.PI, 1, 0.5, 20), G = new THREE.Group(), U = { uFat: { value: big ? 0 : 1 }, uUnit: { value: 1 }, uWake: { value: wake.current ? 1 : 0 } }
    for (const pre of [1, 0]) { const m = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms: { ...U, uPre: { value: pre } }, vertexShader: VERT, fragmentShader: pre ? "void main(){if(length(gl_PointCoord-.5)>.5)discard;gl_FragColor=vec4(.9647,.8314,0.,1.);}" : FRAG, transparent: true, depthWrite: !!pre })); m.frustumCulled = false; m.renderOrder = pre ? 0 : 1; G.add(m) }
    S.add(G); cam.position.set(0, big ? 0.99 : 1.17, 4.5)
    const quiet = still(), touch = coarse(); let raf = 0, last = performance.now(), px = innerWidth / 2, py = innerHeight / 2, y = 0, p = 0
    const size = () => { const w = c.clientWidth, h = c.clientHeight, d = Math.min(devicePixelRatio || 1, 2); R.setPixelRatio(d); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); U.uUnit.value = ((0.0041 * h * 4.5) / tall) * d * (1.08 / Math.sqrt(part)) }
    const mv = (e: PointerEvent) => { px = e.clientX; py = e.clientY }
    addEventListener("pointermove", mv, { passive: true }); size(); const ro = new ResizeObserver(size); ro.observe(c)
    const f = (n: number) => {
      raf = requestAnimationFrame(f); const dt = Math.max(0, Math.min(0.05, (n - last) / 1000)); last = n; if (document.hidden) return
      const b = c.getBoundingClientRect(), t = n / 1000, a = act.current, w = wake.current, k = Math.max(0, 1 - a.t / 0.9); a.t += dt
      const tx = !w ? -0.75 : touch || quiet ? Math.sin(t * 0.5) * 0.18 : Math.max(-1, Math.min(1, (px - b.left - b.width / 2) / (innerWidth * 0.6))) * 0.85 - 0.1, ty = !w ? 0.2 : touch || quiet ? 0 : Math.max(-1, Math.min(1, (py - b.top - b.height / 2) / (innerHeight * 0.6))) * 0.24
      y = damp(y, tx, dt, 0.18); p = damp(p, ty, dt, 0.18); U.uWake.value = damp(U.uWake.value, w ? 1 : 0, dt, 0.3)
      let ry = y, rx = p, up = quiet ? 0 : Math.sin(t * (w ? 1.6 : 0.9)) * 0.012, sy = 1
      if (!quiet && k > 0) {
        if (a.m === "hop") up += Math.abs(Math.sin(a.t * 10)) * 0.2 * k
        if (a.m === "nod") rx += Math.sin(a.t * 13) * 0.2 * k
        if (a.m === "shake") ry += Math.sin(a.t * 17) * 0.42 * k
        if (a.m === "spin") { const q = 1 - Math.pow(k, 3); ry += q * Math.PI * 2; up += Math.sin(q * Math.PI) * 0.12 }
        if (a.m === "munch") { sy = 1 - Math.abs(Math.sin(a.t * 15)) * 0.045 * k; rx += Math.abs(Math.sin(a.t * 15)) * 0.07 * k }
      }
      G.rotation.set(rx, ry, 0); G.position.y = up; G.scale.y = sy; R.render(S, cam)
    }
    raf = requestAnimationFrame(f)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); removeEventListener("pointermove", mv); geo.dispose(); R.dispose(); R.forceContextLoss() }
  }, [])
  return <canvas ref={cv} aria-hidden="true" />
}

type Line = { me?: boolean; r: Reply; k: number }

/** The small Aadhi in the corner. He sleeps until you check in, then he talks, and he can be bribed. */
export function Buddy({ page }: { page: PageId }) {
  const v = useVault(), ok = v.status === "open", { go, checkIn } = useNav(), [open, setOpen] = useState(false), [lines, setLines] = useState<Line[]>([]), [q, setQ] = useState(""), [busy, setBusy] = useState(false), [mood, setMood] = useState<{ m: Mood; k: number } | null>(null), [fed, setFed] = useState(0), [fly, setFly] = useState<{ art: string; k: number; x: number; y: number } | null>(null), [seen, setSeen] = useState(page !== "welcome")
  const log = useRef<HTMLDivElement>(null), field = useRef<HTMLInputElement>(null), n = useRef(0), timer = useRef(0), box = useRef<HTMLDivElement>(null), who = v.me?.id || v.lead || (v.desk ? "desk" : "")
  // the big one has the first screen to himself
  useEffect(() => { const f = () => setSeen(page !== "welcome" || scrollY > innerHeight * 3.1); f(); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f) }, [page])
  useEffect(() => { setLines([]); setFed(0) }, [who])
  const feel = (m?: Mood) => m && setMood({ m, k: ++n.current })
  const say = (r: Reply, wait = 420) => { setBusy(true); clearTimeout(timer.current); timer.current = window.setTimeout(() => { setBusy(false); setLines((l) => [...l, { r, k: ++n.current }]); feel(r.mood) }, still() ? 0 : wait) }
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => { if (open && ok && !lines.length) say(hello(v), 250) }, [open, ok, who])
  useEffect(() => { const el = log.current; if (el) el.scrollTo({ top: el.scrollHeight, behavior: still() ? "auto" : "smooth" }) }, [lines, busy])
  useEffect(() => { if (!open) return; if (!coarse()) field.current?.focus(); const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false) }; addEventListener("keydown", k); return () => removeEventListener("keydown", k) }, [open, ok])
  const ask = (t: string) => { if (!t.trim() || busy) return; setLines((l) => [...l, { me: true, r: { t: t.trim() }, k: ++n.current }]); setQ(""); say(answer(t, v), 380 + Math.min(500, t.length * 12)) }
  const send = (e: FormEvent) => { e.preventDefault(); ask(q) }
  const feed = (i: number, e: React.MouseEvent) => {
    if (busy) return
    const b = (e.currentTarget as HTMLElement).getBoundingClientRect(), w = box.current!.getBoundingClientRect(), s = SNACKS[i], full = fed >= 6
    setFly({ art: s.art, k: ++n.current, x: b.left - w.left, y: b.top - w.top }); setTimeout(() => { setFly(null); feel(full ? "shake" : "munch") }, still() ? 0 : 620)
    setFed(full ? 0 : fed + 1); say({ t: full ? FULL : s.say[Math.floor(Math.random() * s.say.length)] }, 1100)
  }
  const last = lines[lines.length - 1]
  if (!open) return seen ? <button type="button" className={cx("buddy", page === "map" && "on-map")} onClick={() => { setOpen(true); feel("hop") }} aria-label={ok ? "Ask Aadhi" : "Aadhi is asleep. Check in to wake him."}><Bust awake={ok} mood={mood} /><span>{ok ? "Ask me" : "Zzz"}</span></button> : null
  return (
    <div ref={box} className="chat" role="dialog" aria-label="Ask Aadhi">
      <div className="chat-top"><Bust awake={ok} mood={mood} /><div><b>Aadhi</b><p>{ok ? (busy ? "is thinking" : fed ? `has had ${fed} ${fed === 1 ? "snack" : "snacks"}` : "is awake, and a little hungry") : "is asleep"}</p></div><button type="button" className="pill" onClick={() => setOpen(false)}>Close</button></div>
      {!ok ? <div className="chat-shut"><p>He only talks to people he knows. Check in with your code and he wakes up: he can find your class, your lunch and your volunteers, and he takes snacks.</p><button type="button" className="btn" onClick={() => { setOpen(false); checkIn() }}>Check in and wake him</button><button type="button" className="quiet" onClick={() => feel("shake")}>Poke him anyway</button></div> : <>
        <div ref={log} className="chat-log" aria-live="polite">{lines.map((l) => <div key={l.k} className={cx("say", l.me && "is-me")}><p>{l.r.t}</p>{l.r.acts && <div className="acts">{l.r.acts.map((a) => a.tel ? <a key={a.label} href={"tel:" + a.tel}>{a.label}</a> : <button key={a.label} type="button" onClick={(e) => { if (a.ask) return ask(a.ask); if (a.to && a.go === "map") { trip.from = v.room?.at === "boys-hostel" ? "boys-hostel" : "main-gate"; trip.to = a.to; dispatchEvent(new Event("trip")) } if (a.go === "welcome") setTimeout(() => document.querySelector(a.to === "homes" ? ".homes" : ".leaders")?.scrollIntoView({ behavior: still() ? "auto" : "smooth" }), page === "welcome" ? 60 : 1300); if (innerWidth < 760) setOpen(false); if (!(a.go === "welcome" && page === "welcome") && !(a.go === "map" && a.to && page === "map")) go(a.go as PageId, { x: e.clientX || 9, y: e.clientY || 9 }) }}>{a.label}</button>)}</div>}</div>)}
          {busy && <div className="say"><p className="dots" aria-label="Aadhi is thinking"><i /><i /><i /></p></div>}
          {!busy && last && !last.me && lines.length < 3 && <div className="chips">{starters(v).map((x) => <button key={x} type="button" onClick={() => ask(x)}>{x}</button>)}</div>}
        </div>
        <div className="tray" role="group" aria-label="Feed him">{SNACKS.map((s, i) => <button key={s.art} type="button" onClick={(e) => feed(i, e)} aria-label={"Give him " + s.name} title={s.name}><Pixels art={s.art} /></button>)}<span>Feed him</span></div>
        <form onSubmit={send}><label className="vh" htmlFor="ask-aadhi">Ask Aadhi</label><input id="ask-aadhi" ref={field} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask in plain words" autoComplete="off" enterKeyHint="send" maxLength={160} /><button type="submit" className="btn" disabled={busy || !q.trim()}>Ask</button></form>
        {fly && <span key={fly.k} className="fly" style={{ left: fly.x, top: fly.y }}><Pixels art={fly.art} /></span>}
      </>}
    </div>
  )
}
