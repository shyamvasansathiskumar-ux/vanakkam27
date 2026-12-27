import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { UNIS, uniOf } from "../data/places"
import { track } from "../data/programme"
import { cx, still } from "../lib/util"
import { Guest, useVault } from "../lib/vault"
import { Board } from "../parts/Board"
import { Globe } from "../parts/Globe"
import { Pass } from "../parts/Pass"
import { CheckInButton, useNav } from "../parts/Shell"
import { TOYS } from "../parts/Toys"

/** To say out loud, for the ones who have not told us about themselves yet. */
const ASK = ["What do people always get wrong about your city?", "What did you eat for breakfast at home?", "Which song would you play on the bus?", "What can you cook without a recipe?", "Which word in your language has no English?", "What did you pack and already regret?", "Window or aisle, and why?", "What would you show us first in your town?", "What do you know far too much about?", "Which smell means home?", "What did you want to be before this?", "Which film have you seen the most?", "What made you say yes to this trip?", "What is a good day off?"]
const letters = (s: string) => s.replace(/^Dr\. /, "").normalize("NFD").replace(/[^a-z]/gi, "").toUpperCase()
// Who has already been up is kept as numbers, for this tab only.
const KEY = "ccc27.up", load = (): number[] => { try { return JSON.parse(sessionStorage.getItem(KEY) || "[]") } catch { return [] } }

/** For the hall: one guest at a time, on the big screen, as they walk up. */
export function Intro() {
  const { shared } = useVault(), { go } = useNav(), [up, setUp] = useState<number[]>(load), [now, setNow] = useState(-1), [spin, setSpin] = useState<string | null>(null), T = useRef<number[]>([])
  // guests sit together by university, so a delegation comes up together
  const all = useMemo(() => { const o = Object.keys(UNIS); return shared ? [...shared.guests].sort((a, b) => o.indexOf(a.uni!) - o.indexOf(b.uni!) || a.name.localeCompare(b.name)) : [] }, [shared])
  useEffect(() => { try { sessionStorage.setItem(KEY, JSON.stringify(up)) } catch { /* fine */ } }, [up])
  useEffect(() => () => T.current.forEach(clearTimeout), [])
  const open = useCallback((i: number) => { setNow(i); setUp((u) => (u.includes(i) ? u : [...u, i])); scrollTo(0, 0) }, [])
  const next = useCallback((d: number) => { if (now < 0) return open(0); const n = now + d; if (n < 0 || n >= all.length) setNow(-1); else open(n) }, [now, all.length, open])
  const draw = useCallback(() => {
    if (spin !== null) return
    const left = all.map((_, i) => i).filter((i) => !up.includes(i)), pool = left.length ? left : all.map((_, i) => i), win = pool[Math.floor(Math.random() * pool.length)]
    if (still()) return open(win)
    let t = 0; for (let k = 0; k < 17; k++) { t += 55 + k * k * 1.15; const nm = k === 16 ? all[win].call : all[pool[Math.floor(Math.random() * pool.length)]].call; T.current.push(window.setTimeout(() => setSpin(nm), t)) }
    T.current.push(window.setTimeout(() => { setSpin(null); open(win) }, t + 950))
  }, [spin, all, up, open])
  useEffect(() => {
    if (!shared) return
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest?.("input,textarea") || e.metaKey || e.ctrlKey || e.altKey || spin !== null) return
      if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); next(1) } else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); next(-1) } else if (e.key === "Escape") setNow(-1)
      else if (e.key.toLowerCase() === "r") draw(); else if (e.key.toLowerCase() === "f") { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}) }
    }
    addEventListener("keydown", k); return () => removeEventListener("keydown", k)
  }, [shared, next, draw, spin])
  if (!shared) return <div className="intro"><section className="in-lobby" data-tone="cobalt"><h1>Come up and say hello</h1><p className="in-lead">This page is for the hall, on the big screen. It opens with a code.</p><CheckInButton className="btn">Check in</CheckInButton></section></div>
  const g = now >= 0 ? all[now] : null
  return (
    <div className="intro">
      {g ? <One key={g.id} g={g} n={now} of={all.length} next={next} draw={draw} lobby={() => setNow(-1)} /> : (
        <section className="in-lobby" data-tone="cobalt">
          <div className="in-top"><h1>Come up and say hello</h1><div><p className="in-lead">{up.length === 0 ? "Thirty-five people, one minute each. Your page opens as you walk up." : up.length < all.length ? `${up.length} up, ${all.length - up.length} to go.` : "That is everybody. Now find the ones you want to talk to."}</p>
            <div className="in-acts"><button type="button" className="btn" onClick={draw}>Draw a name</button><button type="button" className="pill" onClick={() => open(all.findIndex((_, i) => !up.includes(i)) < 0 ? 0 : all.findIndex((_, i) => !up.includes(i)))}>{up.length ? "Next in line" : "Start in order"}</button><button type="button" className="pill" onClick={() => document.documentElement.requestFullscreen?.().catch(() => {})}>Full screen</button>{up.length > 0 && <button type="button" className="pill" onClick={() => setUp([])}>Start again</button>}<button type="button" className="pill" onClick={() => go("people")}>Back to People</button></div></div></div>
          <ul className="in-faces">{all.map((x, i) => <li key={x.id}><button type="button" className={cx(up.includes(i) && "is-up")} onClick={() => open(i)}><span className="in-dot">{x.photo ? <img src={x.photo} alt="" width={520} height={650} /> : null}</span><b>{x.call}</b><small>{uniOf(x)?.city}</small></button></li>)}</ul>
          <p className="in-keys"><kbd>→</kbd> next <kbd>←</kbd> back <kbd>R</kbd> draw a name <kbd>F</kbd> full screen <kbd>Esc</kbd> everyone</p>
        </section>)}
      {spin !== null && <div className="in-spin" role="status"><small>And the next one is</small><b key={spin} style={{ fontSize: `min(${Math.min(30, 150 / Math.max(4, spin.length))}vw, 52vh)` }}>{spin}</b></div>}
    </div>
  )
}

function One({ g, n, of, next, draw, lobby }: { g: Guest; n: number; of: number; next: (d: number) => void; draw: () => void; lobby: () => void }) {
  const u = uniOf(g)!, s = g.says, [km, setKm] = useState(0), [play, setPlay] = useState(false), Toy = s && TOYS[s.toy], first = g.call.replace(/^Dr\. /, "")
  return (
    <section className="in-one" data-tone="cobalt">
      <i className="in-strap" aria-hidden="true" />
      <Board word={letters(g.call)} />
      <div className="in-low" data-quiet>
        <div className="in-pass"><Pass g={g} bare /></div>
        <div className="in-say">
          <p className="in-hello">{u.hello}, {g.call}</p>
          <p className="in-from">{u.name}. {u.city}, {u.country}. Here for {track(g.t).name}.</p>
          {s ? <dl>{s.study && <div><dt>Studies</dt><dd>{s.study}</dd></div>}{s.off && <div><dt>Off the clock</dt><dd>{s.off}</dd></div>}{(s.came || s.thrill) && <div><dt>{s.came ? "Came for" : "Excited by"}</dt><dd>{s.came || s.thrill}</dd></div>}</dl> : <p className="in-ask"><small>Ask {first}</small>{ASK[n % ASK.length]}</p>}
        </div>
        <div className="in-globe">{play && Toy ? Toy() : <><Globe at={u.at} km={setKm} /><p><b>{km.toLocaleString("en-GB")} km</b> to get to this room</p></>}</div>
      </div>
      <div className="in-bar" data-quiet>
        <button type="button" className="pill" onClick={() => next(-1)}>Back</button><button type="button" className="pill" onClick={lobby}>{n + 1} of {of}</button>{Toy && <button type="button" className="pill" onClick={() => setPlay(!play)}>{play ? "Show the flight" : `${first}’s game`}</button>}<button type="button" className="pill" onClick={draw}>Draw a name</button><button type="button" className="btn" onClick={() => next(1)}>{n + 1 < of ? "Next" : "Everyone"}</button>
      </div>
    </section>
  )
}
