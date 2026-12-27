import { CSSProperties, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { uniOf } from "../data/places"
import { track } from "../data/programme"
import { cx, still } from "../lib/util"
import { Guest, useVault } from "../lib/vault"
import { NameKolam } from "../parts/NameKolam"
import { Pass } from "../parts/Pass"
import { CheckInButton, useNav } from "../parts/Shell"

// each country keeps one pair of colours, here and in the printed files
const TONE: Record<string, [bg: string, fg: string, hi: string, tone: string]> = { Ukraine: ["#f6d400", "#0d0d0d", "#2236d9", "yellow"], Thailand: ["#8f9cff", "#0d0d0d", "#0d0d0d", "lav"], Mexico: ["#2236d9", "#f4f5fa", "#f6d400", "cobalt"], Egypt: ["#0d0d0d", "#f4f5fa", "#f6d400", "ink"], Kazakhstan: ["#8f9cff", "#0d0d0d", "#0d0d0d", "lav"], Germany: ["#f6d400", "#0d0d0d", "#2236d9", "yellow"], Malaysia: ["#2236d9", "#f4f5fa", "#f6d400", "cobalt"], Poland: ["#0d0d0d", "#f4f5fa", "#f6d400", "ink"] }
const KEY = "ccc27.files", load = (): number[] => { try { return JSON.parse(sessionStorage.getItem(KEY) || "[]") } catch { return [] } }
type From = { x: number; y: number; w: number } | null

/** The case files: every pass on one wall, and a file behind each. For the introductions in the hall. */
export function Files() {
  const { shared } = useVault(), { go } = useNav(), [seen, setSeen] = useState<number[]>(load), [now, setNow] = useState(-1), [spin, setSpin] = useState<string | null>(null), T = useRef<number[]>([]), from = useRef<From>(null), back = useRef(0)
  // by country, as in the printed files, with the two professors at the end
  const all = useMemo(() => shared ? [...shared.guests].sort((a, b) => +!!a.desk - +!!b.desk || uniOf(a)!.country.localeCompare(uniOf(b)!.country) || uniOf(a)!.name.localeCompare(uniOf(b)!.name) || a.name.localeCompare(b.name)) : [], [shared])
  const groups = useMemo(() => { const m = new Map<string, number[]>(); all.forEach((g, i) => { const k = g.desk ? "The two professors" : uniOf(g)!.country; m.set(k, [...(m.get(k) || []), i]) }); return [...m] }, [all])
  useEffect(() => { try { sessionStorage.setItem(KEY, JSON.stringify(seen)) } catch { /* fine */ } }, [seen])
  useEffect(() => () => T.current.forEach(clearTimeout), [])
  const open = useCallback((i: number, el?: Element | null) => {
    const r = el?.getBoundingClientRect(); from.current = r ? { x: r.left, y: r.top, w: r.width } : null
    setNow((n) => { if (n < 0) back.current = scrollY; return i }); setSeen((u) => (u.includes(i) ? u : [...u, i])); scrollTo(0, 0)
  }, [])
  const wall = useCallback(() => { setNow(-1); requestAnimationFrame(() => scrollTo(0, back.current)) }, [])
  const next = useCallback((d: number) => { const n = now + d; if (now < 0) open(0); else if (n < 0 || n >= all.length) wall(); else open(n) }, [now, all.length, open, wall])
  const draw = useCallback(() => {
    if (spin !== null) return
    const left = all.map((_, i) => i).filter((i) => !seen.includes(i)), pool = left.length ? left : all.map((_, i) => i), win = pool[Math.floor(Math.random() * pool.length)]
    if (still()) return open(win)
    let t = 0; for (let k = 0; k < 17; k++) { t += 55 + k * k * 1.15; const nm = k === 16 ? all[win].call : all[pool[Math.floor(Math.random() * pool.length)]].call; T.current.push(window.setTimeout(() => setSpin(nm), t)) }
    T.current.push(window.setTimeout(() => { setSpin(null); open(win) }, t + 950))
  }, [spin, all, seen, open])
  const big = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}) }
  useEffect(() => {
    if (!shared) return
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest?.("input,textarea") || e.metaKey || e.ctrlKey || e.altKey || spin !== null) return
      if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); next(1) } else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); next(-1) } else if (e.key === "Escape") { if (now >= 0) wall() }
      else if (e.key.toLowerCase() === "r") draw(); else if (e.key.toLowerCase() === "f") big()
    }
    addEventListener("keydown", k); return () => removeEventListener("keydown", k)
  }, [shared, next, draw, spin, now, wall])
  if (!shared) return <div className="files"><section className="fi-wall" data-tone="yellow"><h1>Thirty-five case files</h1><p className="fi-lead">One for each guest of Code. Create. Connect. They open with a code.</p><p><CheckInButton className="btn">Check in</CheckInButton></p></section></div>
  const g = now >= 0 ? all[now] : null
  return (
    <div className="files">
      {g ? <File key={g.id} g={g} n={now} of={all.length} from={from.current} next={next} draw={draw} wall={wall} /> : (
        <section className="fi-wall" data-tone="yellow">
          <div className="fi-top"><h1>Thirty-five case files</h1><div><p className="fi-lead">{!seen.length ? "One for each guest of the programme. Choose a pass, and the file behind it opens." : seen.length < all.length ? `${seen.length} opened, ${all.length - seen.length} still closed.` : "All thirty-five have been opened. Now the conversations can begin."}</p>
            <div className="in-acts"><button type="button" className="btn" onClick={draw}>Draw a name</button><button type="button" className="pill" onClick={() => open(Math.max(0, all.findIndex((_, i) => !seen.includes(i))))}>{seen.length ? "Next in line" : "Start in order"}</button><button type="button" className="pill" onClick={big}>Full screen</button><button type="button" className="pill" onClick={() => go("intro")}>Globe and games</button>{seen.length > 0 && <button type="button" className="pill" onClick={() => setSeen([])}>Close all files</button>}<button type="button" className="pill" onClick={() => go("people")}>Back to People</button></div></div></div>
          {groups.map(([k, l]) => <div className="fi-set" key={k}><h2>{k}<small>{l.length === 1 ? "1 file" : l.length + " files"}</small></h2>
            <ul>{l.map((i) => { const x = all[i]; return <li key={x.id}><button type="button" className={cx("fi-id", seen.includes(i) && "is-seen")} onClick={(e) => open(i, e.currentTarget.querySelector(".pass"))} aria-label={`Open the file of ${x.name}`}><Pass g={x} bare /><span className="fi-cap"><b>{x.name}</b>{uniOf(x)?.city}. {track(x.t).short}</span></button></li> })}</ul></div>)}
          <p className="fi-keys"><kbd>→</kbd> next <kbd>←</kbd> back <kbd>Enter</kbd> today’s message <kbd>R</kbd> draw a name <kbd>F</kbd> full screen <kbd>Esc</kbd> the wall</p>
        </section>)}
      {spin !== null && <div className="in-spin" role="status"><small>And the next file is</small><b key={spin} style={{ fontSize: `min(${Math.min(30, 150 / Math.max(4, spin.length))}vw, 52vh)` }}>{spin}</b></div>}
    </div>
  )
}

/** The name on as many lines as make it largest. */
function lines(name: string): [string[], number] {
  const w = name.split(" "), max = Math.min(3, w.length); let best: [string[], number] = [[name], 0]
  const go = (rest: string[], l: string[]) => { if (!rest.length) { const z = Math.min(1 / Math.max(...l.map((x) => x.length)) / 0.54, 0.33 / l.length); if (z > best[1]) best = [l, z]; return } if (l.length < max) for (let i = 1; i <= rest.length; i++) go(rest.slice(i), [...l, rest.slice(0, i).join(" ")]) }
  go(w, []); return best
}

function File({ g, n, of, from, next, draw, wall }: { g: Guest; n: number; of: number; from: From; next: (d: number) => void; draw: () => void; wall: () => void }) {
  const u = uniOf(g)!, s = g.says, [bg, fg, hi, tone] = TONE[u.country], root = useRef<HTMLElement>(null), id = useRef<HTMLDivElement>(null), [open, setOpen] = useState(false), [L, z] = useMemo(() => lines(g.name), [g]), first = g.call.replace(/^Dr\. /, "")
  // going in: the pass flies from the wall to its place while the folder opens around it
  useLayoutEffect(() => {
    if (still()) return
    const b = id.current!.getBoundingClientRect(), ease = "cubic-bezier(.22,1,.36,1)", A: Animation[] = []
    if (from) {
      const h = from.w * 1.54, r = `${Math.max(0, from.y)}px ${Math.max(0, innerWidth - from.x - from.w)}px ${Math.max(0, innerHeight - from.y - h)}px ${Math.max(0, from.x)}px`
      A.push(root.current!.animate([{ clipPath: `inset(${r} round 18px)` }, { clipPath: "inset(0px 0px 0px 0px round 0px)" }], { duration: 750, easing: ease }))
      A.push(id.current!.animate([{ transform: `translate(${from.x - b.left}px, ${from.y - b.top}px) scale(${from.w / b.width})` }, { transform: "none" }], { duration: 900, easing: ease }))
    } else A.push(id.current!.animate([{ transform: "translateY(-120%) rotate(-7deg)" }, { transform: "none" }], { duration: 900, easing: ease }))
    return () => A.forEach((a) => a.cancel())
  }, [from])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.key === "Enter" || e.key === " ") && !(e.target as HTMLElement).closest?.("button,a")) { e.preventDefault(); setOpen((o) => !o) } }
    addEventListener("keydown", k); return () => removeEventListener("keydown", k)
  }, [])
  const row = (t: string, d?: string) => d ? <div><dt>{t}</dt><dd>{d}</dd></div> : null
  return (
    <section ref={root} className="fi-file" data-tone={tone} style={{ "--bg": bg, "--fg": fg, "--hi": hi } as CSSProperties}>
      <p className="fi-tab">{u.country}, {u.city}</p><p className="fi-no">Case {n + 1} of {of}</p>
      <div className="fi-in">
        <div className="fi-left"><div ref={id} className="fi-pass"><Pass g={g} bare /></div></div>
        <div className="fi-mid">
          <h1 style={{ "--z": z.toFixed(4) } as CSSProperties}>{L.map((x) => <span key={x}>{x}</span>)}</h1>
          <p className="fi-uni">{u.name}. {track(g.t).name}.</p>
          <p className="fi-welcome"><b>{u.hello}, {g.call}.</b> {g.file?.welcome}</p>
          <dl>{row(g.desk ? "Work" : "Studies", s?.study || (g.desk ? "Aeronautics and astronautics" : "To be heard from " + first + ", in a moment"))}{row("Off the clock", s?.off)}{row(s?.came ? "Came for" : "Loves", s?.came || s?.thrill)}</dl>
        </div>
        <figure className="fi-kolam"><NameKolam name={g.name} /><figcaption>One line, drawn from the letters of this name. Nobody else has it.</figcaption></figure>
      </div>
      <button type="button" className={cx("fi-day", open && "is-open")} aria-expanded={open} onClick={() => setOpen(!open)}><span className="fi-seal">Message for today<i>Open it</i></span><span className="fi-note" aria-hidden={!open}><small>Message for today</small>{g.file?.day}</span></button>
      <div className="in-bar"><button type="button" className="pill" onClick={() => next(-1)}>Back</button><button type="button" className="pill" onClick={wall}>All the files</button><button type="button" className="pill" onClick={draw}>Draw a name</button><button type="button" className="btn" onClick={() => next(1)}>{n + 1 < of ? "Next file" : "Back to the wall"}</button></div>
    </section>
  )
}
