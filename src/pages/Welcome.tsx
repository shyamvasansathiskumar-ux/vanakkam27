import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { UNIS } from "../data/places"
import { Day, GAMES, TRACKS, chennai, dm, dow } from "../data/programme"
import { Drop, INK_FRAG, drawInk, makeGl, releaseGl, uploadTex } from "../lib/ink"
import { ART, lit } from "../lib/pixel"
import { clamp01, cx, damp, easeInOut3, easeOut3, still } from "../lib/util"
import { useVault } from "../lib/vault"
import { Board } from "../parts/Board"
import { Foot } from "../parts/Foot"
import { Homes } from "../parts/Homes"
import { Leaders } from "../parts/Leaders"
import { Kolam } from "../parts/Kolam"
import { CheckInButton, Link, Pixels } from "../parts/Shell"
import { Stage } from "../parts/Stage"

/** A frame loop for things that follow the scroll. */
export function useScroll(fn: (vh: number, dt: number) => void) {
  const f = useRef(fn); f.current = fn
  useLayoutEffect(() => {
    let raf = 0, last = performance.now()
    const t = (n: number) => { raf = requestAnimationFrame(t); f.current(innerHeight, Math.max(0, Math.min(0.05, (n - last) / 1000))); last = n }
    raf = requestAnimationFrame(t)
    return () => cancelAnimationFrame(raf)
  }, [])
}

function Reel() {
  const sec = useRef<HTMLElement>(null), card = useRef<HTMLDivElement>(null)
  useScroll((vh) => {
    const r = sec.current!.getBoundingClientRect()
    if (r.top > vh || r.bottom < 0) return
    const k = still() ? 1 : easeInOut3(clamp01(-r.top / (vh * 0.7)))
    card.current!.style.clipPath = `inset(${((1 - k) * 30).toFixed(2)}% ${((1 - k) * 12).toFixed(2)}% 0% ${((1 - k) * 12).toFixed(2)}%)`
    card.current!.style.setProperty("--in", clamp01((k - 0.55) / 0.35).toFixed(3))
  })
  return (
    <section ref={sec} className="reel" data-tone="yellow">
      <div className="reel-pin"><div ref={card} className="reel-card" data-tone="cobalt">
        <Board word="CHENNAI" />
        <div className="reel-copy" data-quiet><h2>The city keeps its lights on.</h2><p>This wall is yours to play with. Drag across it and leave a mark.</p></div>
      </div></div>
    </section>
  )
}

const LINES = ["Thirty-five guests,", "nine universities,", "eight countries.", "Six workshops that begin", "on the same morning,", "and one dining hall", "where everybody ends up", "talking."]
function Manifesto() {
  const sec = useRef<HTMLElement>(null), edge = useRef<SVGPathElement>(null)
  useScroll((vh) => {
    const r = sec.current!.getBoundingClientRect()
    if (r.top > vh * 1.1 || r.bottom < 0) return
    const b = (1 - (still() ? 1 : clamp01((vh - r.top) / (vh * 0.9)))) * 100
    edge.current!.setAttribute("d", `M0,${b} C25,${b * 0.15} 75,${b * 0.15} 100,${b} L100,101 L0,101 Z`)
    sec.current!.querySelectorAll<HTMLElement>("i").forEach((el) => {
      const p = still() ? 1 : easeOut3(clamp01((vh * 0.96 - el.parentElement!.getBoundingClientRect().top) / (vh * 0.22)))
      el.style.transform = `translateY(${(1 - p) * 105}%)`
    })
  })
  const by = new Map<string, string[]>()
  Object.values(UNIS).forEach((u) => by.set(u.country, [...(by.get(u.country) || []), u.name]))
  return (
    <section ref={sec} className="mani" data-tone="yellow">
      <svg className="mani-edge" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path ref={edge} d="M0,100 C25,15 75,15 100,100 L100,101 L0,101 Z" fill="#f6d400" /></svg>
      <div className="mani-body">
        <h2>{LINES.map((l) => <span key={l}><i>{l} </i></span>)}</h2>
        <ul className="unis">{[...by].map(([c, u]) => <li key={c}><b>{c}</b>{u.map((x) => <span key={x}>{x}</span>)}</li>)}</ul>
      </div>
    </section>
  )
}

const TILE = ["#f4f5fa", "#8f9cff", "#f4f5fa", "#8f9cff", "#f4f5fa", "#8f9cff"], ON = ["#8f9cff", "#f4f5fa", "#8f9cff", "#f4f5fa", "#8f9cff", "#f4f5fa"]
/** Six workshops. A drop of ink follows the pointer and shows what is under the paper. */
function Tracks() {
  const sec = useRef<HTMLElement>(null), cv = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const el = sec.current!, c = cv.current!, g = still() ? null : makeGl(c, INK_FRAG)
    if (!g) { c.style.display = "none"; return }
    const dpr = Math.min(devicePixelRatio || 1, 1.5)
    let W = 1, H = 1, raf = 0, px = -1e4, py = -1e4, w = 0, init = false
    const paint = () => {
      const o = el.getBoundingClientRect(); W = o.width; H = o.height
      c.width = W * dpr; c.height = H * dpr
      const m = document.createElement("canvas"); m.width = c.width; m.height = c.height
      const x = m.getContext("2d")!; x.scale(dpr, dpr); x.fillStyle = "#f4f5fa"; x.fillRect(0, 0, W, H)
      el.querySelectorAll<HTMLElement>("li").forEach((li, i) => {
        const r = li.getBoundingClientRect(), X = r.left - o.left, Y = r.top - o.top, a = ART[TRACKS[i].id], s = (r.width * 1.12) / a[0].length // the picture again, too large for its tile
        x.fillStyle = TILE[i]; x.fillRect(X, Y, r.width + 1, r.height + 1)
        x.save(); x.beginPath(); x.rect(X, Y, r.width, r.height); x.clip(); x.fillStyle = ON[i]
        lit(a).forEach(([u, v]) => x.fillRect(X - r.width * 0.06 + u * s, Y + (r.height - a.length * s) / 2 + v * s, s * 0.84, s * 0.84))
        x.restore()
      })
      uploadTex(g, m)
    }
    paint()
    const ro = new ResizeObserver(paint); ro.observe(el)
    const mv = (e: PointerEvent) => { px = e.clientX; py = e.clientY }
    addEventListener("pointermove", mv, { passive: true })
    const chain = Array.from({ length: 9 }, () => ({ x: 0, y: 0 }))
    const f = () => {
      raf = requestAnimationFrame(f)
      const r = el.getBoundingClientRect(), vh = innerHeight
      if (r.top > vh || r.bottom < 0) return
      const t = performance.now() / 1000, inside = px > r.left && px < r.right && py > r.top && py < r.bottom
      w += 0.004
      const tx = inside ? px - r.left : W * (0.5 + 0.36 * Math.sin(w * 2.1)), ty = inside ? py - r.top : clamp01((vh * 0.5 - r.top) / H) * H + Math.sin(w * 3.3) * H * 0.08
      const base = Math.max(64, Math.min(W, 1400) * 0.105), hold = (v: number, m: number) => Math.min(H - m, Math.max(m, v))
      if (!init) { chain.forEach((q) => { q.x = tx; q.y = ty }); init = true }
      chain.forEach((q, i) => { const l = i ? chain[i - 1] : { x: tx, y: ty }, k = i ? 0.2 : 0.07; q.x += (l.x - q.x) * k; q.y += (hold(l.y, base * 1.25) - q.y) * k })
      const d: Drop[] = chain.map((q, i) => ({ x: q.x, y: q.y, r: base * (1 - i * 0.08) * (1 + 0.12 * Math.sin(t * 2.3 + i * 1.7)) }))
      for (let j = 0; j < 2; j++) { const a = t * (0.9 + j * 0.5) + j * 2.4; d.push({ x: chain[0].x + Math.cos(a) * base * 0.75, y: chain[0].y + Math.sin(a) * base * 0.6, r: base * (0.42 - j * 0.08) }) }
      drawInk(g, dpr, d, [0, 0, 0], t, { mode: 1 })
    }
    raf = requestAnimationFrame(f)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); removeEventListener("pointermove", mv); releaseGl(g) }
  }, [])
  return (
    <section ref={sec} className="tracks" data-tone="yellow">
      <canvas ref={cv} aria-hidden="true" />
      <h2 className="h">Six workshops</h2>
      <ul>{TRACKS.map((t) => { const n = t.n; return (
        <li key={t.id}><Pixels art={t.id} /><h3>{t.name}</h3><p>{t.line}</p><span className="n">{n} {n === 1 ? "guest" : "guests"}</span></li>
      ) })}</ul>
    </section>
  )
}

/** Fifteen rows. Each one switches itself on as it reaches the middle of the screen. Off, until you check in. */
function Days() {
  const { shared } = useVault()
  return (
    <section className="days" data-tone="paper">
      <h2 className="h">{shared ? "The fortnight, switched on one day at a time" : "Fifteen days, switched off for now"}</h2>
      {shared ? <DayList days={shared.days} /> : <div className="days-off">
        <div aria-hidden="true">{Array.from({ length: 15 }, (_, i) => <span key={i} className="sw"><i /></span>)}</div>
        <p>Where you will be on which day is for you, not for the internet. Enter your code and the plan switches on.</p>
        <CheckInButton className="btn">Check in</CheckInButton>
      </div>}
    </section>
  )
}
function DayList({ days }: { days: Day[] }) {
  const ol = useRef<HTMLOListElement>(null), cur = useRef<number[]>([]), today = chennai().date
  useScroll((vh, dt) => {
    const b = ol.current!.getBoundingClientRect()
    if (b.top > vh * 1.4 || b.bottom < -vh) return
    ol.current!.querySelectorAll<HTMLElement>("li").forEach((li, i) => {
      const to = clamp01((vh * 0.86 - li.getBoundingClientRect().top) / (vh * 0.3)), c = cur.current[i] ?? -1
      let v = still() ? 1 : damp(Math.max(0, c), to, dt, 0.3)
      if (Math.abs(v - to) < 0.002) v = to
      if (v !== c) { cur.current[i] = v; li.style.setProperty("--p", v.toFixed(4)) }
    })
  })
  return (
    <ol ref={ol}>{days.map((d) => (
      <li key={d.date} className={cx("day", d.date === today && "is-today")}>
        <span className="sw" aria-hidden="true"><i /></span><p className="when"><b>{dm(d.date)}</b>{d.date === today ? "Today" : dow(d.date)}</p><h3>{d.title}</h3><p className="what">{d.line}</p>
      </li>
    ))}</ol>
  )
}

function Bus() {
  const [i, set] = useState(0), [spin, setSpin] = useState(false), t = useRef(0)
  useEffect(() => () => clearInterval(t.current), [])
  const roll = () => {
    if (spin) return
    const to = (i + 1 + Math.floor(Math.random() * (GAMES.length - 1))) % GAMES.length
    if (still()) return set(to)
    setSpin(true)
    let k = 0
    t.current = window.setInterval(() => { k++; set((x) => (x + 1) % GAMES.length); if (k > 11) { clearInterval(t.current); set(to); setSpin(false) } }, 70)
  }
  const [n, w, h] = GAMES[i]
  return (
    <section className="bus" data-tone="cobalt">
      <h2 className="h">The bus is late. Play something.</h2>
      <div className="bus-card" aria-live={spin ? "off" : "polite"}><h3>{n}</h3><p>{h}</p><p>{w}</p></div>
      <button type="button" className="btn btn-y" onClick={roll}>Another game</button>
    </section>
  )
}

export function Welcome({ ready }: { ready: boolean }) {
  return (
    <>
      <Stage ready={ready} />
      <Reel />
      <Manifesto />
      <Homes />
      <Tracks />
      <Days />
      <section className="morning" data-tone="yellow">
        <div>
          <h2 className="h">Before the day starts, somebody draws this at the door.</h2>
          <p>A kolam is drawn in rice flour, at dawn, freehand. You arrive in Margazhi, the month when Chennai draws its best ones and spends the evenings at concerts. The rule for this kind: the line goes round every dot and comes home without a break.</p>
          <p>This one is in three pieces. Mend it.</p>
        </div>
        <Kolam />
      </section>
      <Bus />
      <Leaders />
      <section className="onward" data-tone="yellow">
        <Link to="guests">Passes<span>Yours opens with your code</span></Link>
        <Link to="people">People<span>Who is here, and something to play with</span></Link>
        <Link to="volunteers">Volunteers<span>Who is with you, and on which day</span></Link>
        <Link to="hostel">Hostel<span>Wi-Fi, contacts, meals, campus rules, Tamil</span></Link>
        <Link to="map">Campus map<span>How to get from bed to class</span></Link>
      </section>
      <Foot sign="Welcome|to REC" />
    </>
  )
}
