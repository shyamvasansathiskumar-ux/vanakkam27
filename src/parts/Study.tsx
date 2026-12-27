// The professors' desk: shown under the pass of a visiting professor, and to nobody else.
// Their students and today's rooms, a card to hand out, something to play with, and a few doors worth knocking on.
import qrcode from "qrcode-generator"
import { useMemo, useRef, useState } from "react"
import { DUTY, uniOf } from "../data/places"
import { chennai, dm, dow, track } from "../data/programme"
import { clamp01, cx, rand, still } from "../lib/util"
import { Guest, Shared } from "../lib/vault"
import { Pad, dot, fill } from "./Toys"

const Y = "#f6d400", K = "#0d0d0d", B = "#2236d9", W = "#f4f5fa", L = "#8f9cff"
const KEEP = "ccc27.card"

export function Study({ me, shared }: { me: Guest; shared: Shared }) {
  const d = me.desk!
  return <section className="study" data-tone="ink">
    <div className="st-top"><h2 className="h">{d.hello}</h2><p>{d.line}</p></div>
    <Students me={me} shared={shared} />
    <CardOut me={me} />
    <div className="st-play"><div><h3>{d.toyTitle}</h3></div>{d.toy === "bottles" ? <Bottles say={d.toySay} done={d.toyDone} /> : <Leaf say={d.toySay} done={d.toyDone} />}</div>
    <div className="st-doors"><h3>Doors worth knocking on</h3><ul>{d.places.map(([n, w]) => <li key={n}><b>{n}</b><span>{w}</span></li>)}</ul><p>If you would like to visit one, tell the International Relations Office a few days ahead and ask them to arrange it.</p></div>
  </section>
}

function Students({ me, shared }: { me: Guest; shared: Shared }) {
  const days = DUTY.filter((x) => shared.venues[x]), today = chennai().date
  const [day, setDay] = useState(() => days.find((x) => x >= today) || days[days.length - 1])
  const mine = shared.guests.filter((g) => g.uni === me.uni && g.id !== me.id && !g.desk), v = shared.venues[day]
  return <div className="st-kids">
    <h3>{mine.length === 1 ? "Your student, day by day" : `Your ${mine.length} students, day by day`}</h3>
    <div className="dates" role="group" aria-label="Choose a day">{days.map((x) => <button key={x} type="button" aria-pressed={x === day} onClick={() => setDay(x)}><b>{dm(x).split(" ")[0]}</b>{dow(x)}</button>)}</div>
    <ul aria-live="polite">{mine.map((g) => { const r = [...(v?.all || []), ...(v?.[g.t] || [])]; return <li key={g.id}>{g.photo && <img src={g.photo} alt="" width={520} height={650} />}<div><b>{g.name}</b><span>{track(g.t).name}</span><span className="st-room">{r.length ? r.map((x) => x.room).join(", then ") : "Ask the coordinator"}</span></div></li> })}</ul>
  </div>
}

/** A visiting card that others can scan. What is typed stays on this phone. */
function CardOut({ me }: { me: Guest }) {
  const [f, setF] = useState<{ mail: string; phone: string }>(() => { try { return { mail: "", phone: "", ...JSON.parse(localStorage.getItem(KEEP) || "{}") } } catch { return { mail: "", phone: "" } } })
  const put = (k: "mail" | "phone") => (e: React.ChangeEvent<HTMLInputElement>) => { const n = { ...f, [k]: e.target.value }; setF(n); try { localStorage.setItem(KEEP, JSON.stringify(n)) } catch { /* fine */ } }
  const u = uniOf(me), clean = (s: string) => s.replace(/[\\;,\n]/g, (c) => (c === "\n" ? " " : "\\" + c)).trim(), ok = f.mail.includes("@") || f.phone.replace(/\D/g, "").length > 6
  const q = useMemo(() => {
    const bare = me.name.replace(/^Dr\. /, ""), w = bare.split(" "), last = w.pop()!, card = ["BEGIN:VCARD", "VERSION:3.0", `N:${clean(last)};${clean(w.join(" "))};;Dr.;`, `FN:${clean(me.name)}`, u && `ORG:${clean(u.name)}`, f.mail.includes("@") && `EMAIL:${clean(f.mail)}`, f.phone && `TEL:${clean(f.phone)}`, "END:VCARD"].filter(Boolean).join("\r\n")
    qrcode.stringToBytes = (s) => [...new TextEncoder().encode(s)]
    const c = qrcode(0, "M"); c.addData(card); c.make(); const n = c.getModuleCount(); let p = ""
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (c.isDark(y, x)) p += `M${x} ${y}h1v1h-1z`
    return { n, p }
  }, [f, me])
  return <div className="st-card">
    <div><h3>A card to hand out</h3><p>Add an email address or a phone number, then hold up your phone. Anyone who points a camera at it can save your details. What you type stays on this phone, and is never sent to us.</p>
      <label>Email<input type="email" inputMode="email" autoComplete="email" value={f.mail} onChange={put("mail")} /></label>
      <label>Phone, with the country code<input type="tel" inputMode="tel" autoComplete="tel" value={f.phone} onChange={put("phone")} /></label></div>
    <figure className={cx(!ok && "is-off")}><svg viewBox={`-3 -3 ${q.n + 6} ${q.n + 6}`} shapeRendering="crispEdges" role="img" aria-label={ok ? "Code with your contact details" : "Add an email address or phone number first"}><rect x="-3" y="-3" width={q.n + 6} height={q.n + 6} fill="#fff" /><path d={q.p} fill={K} /></svg>
      <figcaption><b>{me.name}</b>{u?.name}<br />{ok ? "Point a camera here" : "Add an email address or a phone number"}</figcaption></figure>
  </div>
}

/** Seven bottles. Move quickly across the tops and each one sounds, the way air does over any gap. */
const NOTES = [220, 247.5, 275, 330, 366.7, 440, 495]
function Bottles({ say, done }: { say: string; done: string }) {
  const s = useRef({ x: -99, y: -99, v: 0, ring: NOTES.map(() => 0), lit: NOTES.map(() => false), air: Array.from({ length: 60 }, (_, i) => ({ x: rand(i) * 1.2, y: rand(i + 90) })), a: null as AudioContext | null }), [n, setN] = useState(0)
  const at = (w: number, h: number, i: number) => { const bw = Math.min(w / 8.4, h * 0.2), x = w / 2 + (i - 3) * bw * 1.16; return { x, bw, top: h * 0.3, bot: h * 0.9, water: h * (0.86 - i * 0.055) } }
  const ring = (i: number) => {
    const q = s.current; if (q.ring[i] > 0.7) return
    q.ring[i] = 1; if (!q.lit[i]) { q.lit[i] = true; setN(q.lit.filter(Boolean).length) }
    const a = q.a; if (!a || a.state !== "running") return
    const o = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain(), g2 = a.createGain(), t = a.currentTime
    o.frequency.value = NOTES[i]; o2.frequency.value = NOTES[i] * 2.01; g2.gain.value = 0.12; o.connect(g); o2.connect(g2).connect(g); g.connect(a.destination)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.07); g.gain.exponentialRampToValueAtTime(0.001, t + 0.9); o.start(t); o2.start(t); o.stop(t + 1); o2.stop(t + 1)
  }
  return <Pad label="Seven bottles you can blow across" hint={n >= 7 ? done : say}
    down={(p) => { const q = s.current; try { q.a ||= new AudioContext(); q.a.resume() } catch { /* silent, then */ } q.x = p.x; q.y = p.y }}
    move={(p, held, w, h) => { const q = s.current, x0 = q.x; q.v = Math.max(-40, Math.min(40, p.x - x0)); q.x = p.x; q.y = p.y; if (!held && !matchMedia("(hover: hover)").matches) return; for (let i = 0; i < 7; i++) { const b = at(w, h, i); if (Math.abs(p.y - b.top) < h * 0.13 && ((x0 <= b.x && p.x >= b.x) || (x0 >= b.x && p.x <= b.x)) && Math.abs(p.x - x0) > 1 && x0 > -9) ring(i) } }}
    draw={(g, w, h, dt, t) => {
      const q = s.current; fill(g, B, w, h); q.v *= Math.exp(-dt / 0.35)
      for (const a of q.air) { a.x += (0.05 + q.v * 0.02) * dt * (still() ? 0.3 : 1) * 3; if (a.x > 1.1) a.x = -0.1; if (a.x < -0.1) a.x = 1.1; dot(g, a.x * w, h * (0.19 + a.y * 0.1), 1.6, "#8f9cff") }
      for (let i = 0; i < 7; i++) {
        const b = at(w, h, i), k = (q.ring[i] = Math.max(0, q.ring[i] - dt * 1.1)), sh = Math.sin(t * 60) * k * 1.6, nk = b.bw * 0.17, bd = b.bw * 0.45
        const body = () => { g.beginPath(); g.moveTo(b.x - nk + sh, b.top); g.lineTo(b.x - nk + sh, b.top + h * 0.13); g.quadraticCurveTo(b.x - bd, b.top + h * 0.19, b.x - bd, b.top + h * 0.28); g.lineTo(b.x - bd, b.bot - 6); g.quadraticCurveTo(b.x - bd, b.bot, b.x - bd + 6, b.bot); g.lineTo(b.x + bd - 6, b.bot); g.quadraticCurveTo(b.x + bd, b.bot, b.x + bd, b.bot - 6); g.lineTo(b.x + bd, b.top + h * 0.28); g.quadraticCurveTo(b.x + bd, b.top + h * 0.19, b.x + nk + sh, b.top + h * 0.13); g.lineTo(b.x + nk + sh, b.top) }
        g.save(); body(); g.closePath(); g.clip(); g.fillStyle = q.lit[i] ? Y : L; g.fillRect(b.x - bd, b.water + Math.sin(t * 3 + i) * 1.5, bd * 2, h); g.restore(); body(); g.lineWidth = 3; g.strokeStyle = W; g.stroke()
        for (let r = 0; r < 3; r++) if (k > 0) { g.globalAlpha = k * (1 - r * 0.28); g.lineWidth = 2.5; g.strokeStyle = Y; g.beginPath(); g.arc(b.x, b.top - 8, 12 + (1 - k) * 46 + r * 13, -2.5, -0.64); g.stroke(); g.globalAlpha = 1 }
      }
    }} />
}

/** A banana leaf. Folding it towards you says the meal was good. */
function Leaf({ say, done }: { say: string; done: string }) {
  const s = useRef({ f: 0, to: 0, y0: 0, on: false }), [ok, setOk] = useState(false)
  return <Pad label="A banana leaf you can fold towards you" hint={ok ? done : say}
    down={(p, _w, h) => { const q = s.current; q.on = p.y < h * 0.55 || q.to > 0.9; q.y0 = p.y - q.to * h * 0.62 }}
    move={(p, held, _w, h) => { const q = s.current; if (held && q.on) q.to = clamp01((p.y - q.y0) / (h * 0.62)) }}
    up={() => { const q = s.current; q.on = false; q.to = q.to > 0.5 ? 1 : 0; if (q.to === 1) setOk(true) }}
    draw={(g, w, h, dt) => {
      const q = s.current; q.f += (q.to - q.f) * Math.min(1, dt * 9); fill(g, Y, w, h)
      const cx = w / 2, cy = h * 0.5, rx = Math.min(w * 0.44, h * 0.86), ry = h * 0.33, k = Math.cos(q.f * Math.PI), under = k < 0
      const half = (dir: number, dark: boolean) => { g.fillStyle = dark ? "#1b2bb8" : B; g.beginPath(); g.moveTo(cx - rx, cy); g.bezierCurveTo(cx - rx * 0.8, cy + dir * ry * 1.25, cx + rx * 0.55, cy + dir * ry * 1.25, cx + rx, cy); g.closePath(); g.fill(); for (let i = 1; i < 22; i++) { const x = cx - rx + (i / 22) * 2 * rx, e = 1 - Math.pow((x - cx) / rx, 2), n = Math.floor(11 * e); for (let j = 1; j < n; j++) dot(g, x + j * 2.2, cy + (dir * j * ry * 0.86) / 11, 1.7, dark ? L : "#6d7bf5") } }
      half(1, false); if (!under) half(-k, false)
      if (q.f < 0.5) { const a = 1 - q.f * 2; g.globalAlpha = a; for (const [x, y, r, c] of [[-0.45, 0.42, 0.13, W], [0.02, 0.5, 0.17, W], [0.42, 0.36, 0.1, Y], [-0.12, 0.2, 0.07, Y]] as const) dot(g, cx + x * rx, cy + y * ry, r * rx * 0.75, c); g.globalAlpha = 1 }
      if (under) half(-k, true)
      g.strokeStyle = W; g.lineWidth = 5; g.lineCap = "round"; g.beginPath(); g.moveTo(cx - rx, cy); g.lineTo(cx + rx + 8, cy); g.stroke()
      if (!ok && q.to < 0.05) { g.fillStyle = K; g.beginPath(); const y = cy - ry * 1.12; g.moveTo(cx - 11, y); g.lineTo(cx + 11, y); g.lineTo(cx, y + 14); g.fill() }
    }} />
}
