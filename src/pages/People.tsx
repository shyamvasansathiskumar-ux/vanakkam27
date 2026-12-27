import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { uniOf } from "../data/places"
import { OFFICE } from "../data/programme"
import { clamp01, cx, damp, still } from "../lib/util"
import { Guest, useVault } from "../lib/vault"
import { Foot } from "../parts/Foot"
import { Pass } from "../parts/Pass"
import { CheckInButton, useNav } from "../parts/Shell"
import { TOYS } from "../parts/Toys"

const LIKES: [string, string][] = [["travels", "travels"], ["moves", "keeps moving"], ["cooks", "cooks or bakes"], ["draws", "draws"], ["makes", "makes things"]]
/** Questions for the people we know least about. They are for asking out loud. */
const ASK = ["What do people always get wrong about your city?", "What did you eat for breakfast at home?", "Which song would you play on the bus?", "What is the longest walk you have ever taken?", "What can you cook without a recipe?", "Which word in your language has no English?", "What were you like at ten?", "What did you pack and already regret?", "Who should be famous but isn’t?", "What is the best thing you have ever fixed?", "Window or aisle, and why?", "What would you show us first in your town?", "What do you know far too much about?", "Which smell means home?", "What did you want to be before this?", "What is your most useful bad habit?", "Which film have you seen the most?", "What made you say yes to this trip?", "What is a good day off?", "Which subject would you ban?", "What have you never told a machine to do?", "What should we ask you instead?"]

export function People() {
  const { shared, me, desk, lead } = useVault(), { go } = useNav(), [like, setLike] = useState("")
  if (!shared) return (
    <div className="people">
      <section className="pe-head" data-tone="lav"><h1>Thirty-five people</h1><p>Who they are, in their own words, is for the people who are here. Check in with your code to meet them.</p><CheckInButton className="btn">Check in</CheckInButton></section>
      <Foot sign="Nice to|meet you" />
    </div>
  )
  const told = shared.guests.filter((g) => g.says), rest = shared.guests.filter((g) => !g.says)
  return (
    <div className="people">
      <section className="pe-head" data-tone="lav">
        <h1>What you told us, and what we say back</h1>
        <p>We asked what you study, what you do when nobody is marking it, and what you came for. {told.length} of you have answered so far. Each answer comes with something to play with.</p>
        {(desk || lead || me?.kind === "crew") && <button type="button" className="btn" onClick={(e) => go("intro", { x: e.clientX, y: e.clientY })}>Open the introductions, for the big screen</button>}
        <div className="pe-find" role="group" aria-label="Find people who">
          <span>Find someone who</span>{LIKES.map(([k, n]) => <button key={k} type="button" aria-pressed={like === k} onClick={() => { setLike(like === k ? "" : k); if (like !== k) setTimeout(() => document.querySelector(".pe-row.is-hit")?.scrollIntoView({ block: "center", behavior: still() ? "auto" : "smooth" }), 60) }}>{n}<i>{told.filter((g) => g.says!.likes.includes(k)).length}</i></button>)}
        </div>
      </section>
      <Thread people={told} like={like} me={me?.id || ""} />
      <Rest people={rest} />
      <Foot sign="Now go and|say hello" />
    </div>
  )
}

/** One lanyard that runs down the page, from tag to tag. */
function Thread({ people, like, me }: { people: Guest[]; like: string; me: string }) {
  const box = useRef<HTMLDivElement>(null), path = useRef<SVGPathElement>(null), [d, setD] = useState({ p: "", w: 1, h: 1 })
  useLayoutEffect(() => {
    const lay = () => {
      const b = box.current!, r = b.getBoundingClientRect(), at = [...b.querySelectorAll<HTMLElement>(".pe-tag")].map((e) => { const q = e.getBoundingClientRect(); return { x: q.left + q.width / 2 - r.left, y: q.top - r.top, b: q.bottom - r.top } })
      if (!at.length) return
      let p = `M${at[0].x} ${-40}L${at[0].x} ${at[0].y}`
      at.slice(1).forEach((a, i) => { const o = at[i], y0 = o.b - 30, m = (a.y - y0) * 0.55; p += `M${o.x} ${y0}C${o.x} ${y0 + m} ${a.x} ${a.y - m} ${a.x} ${a.y}` })
      setD({ p, w: r.width, h: r.height })
    }
    lay(); document.fonts?.ready.then(() => box.current && lay()); const ro = new ResizeObserver(lay); ro.observe(box.current!); return () => ro.disconnect()
  }, [])
  useLayoutEffect(() => {
    let raf = 0, last = performance.now(), v = 0
    const f = (n: number) => { raf = requestAnimationFrame(f); const dt = Math.max(0, Math.min(0.05, (n - last) / 1000)); last = n; const r = box.current!.getBoundingClientRect(), to = clamp01(((innerHeight * 0.8 - r.top) / r.height) * 1.04 + 0.01); v = still() ? 1 : damp(v, to, dt, 0.18); path.current?.setAttribute("stroke-dashoffset", (1 - v).toFixed(4)) }
    raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf)
  }, [])
  return (
    <div ref={box} className="pe-thread" data-tone="paper">
      <svg className="pe-line" viewBox={`0 0 ${d.w} ${d.h}`} width={d.w} height={d.h} aria-hidden="true"><defs><mask id="pe-on"><path ref={path} d={d.p.replace(/(?!^)M[^C]*C/g, "C")} pathLength={1} strokeDasharray="1" strokeDashoffset="1" stroke="#fff" strokeWidth="90" fill="none" /></mask></defs><path d={d.p} mask="url(#pe-on)" /></svg>
      {people.map((g, i) => <Row key={g.id} g={g} right={i % 2 === 1} hit={!!like && g.says!.likes.includes(like)} dim={!!like && !g.says!.likes.includes(like)} mine={g.id === me} />)}
    </div>
  )
}
const Row = ({ g, right, hit, dim, mine }: { g: Guest; right: boolean; hit: boolean; dim: boolean; mine: boolean }) => {
  const s = g.says!, Toy = TOYS[s.toy]
  return (
    <article className={cx("pe-row", right && "is-right", hit && "is-hit", dim && "is-dim")}>
      <div className="pe-tag"><i className="clip" aria-hidden="true" /><Pass g={g} /></div>
      <div className="pe-words">
        <h2>{g.call}{mine && <small>That’s you</small>}</h2>
        <dl>
          {s.study && <div><dt>Studies</dt><dd>{s.study}</dd></div>}
          {s.off && <div><dt>Off the clock</dt><dd>{s.off}</dd></div>}
          {s.came && <div><dt>Came for</dt><dd>{s.came}</dd></div>}
          {s.thrill && <div><dt>Excited by</dt><dd>{s.thrill}</dd></div>}
        </dl>
        <p className="pe-reply">{s.reply}</p>
        {Toy && Toy()}
      </div>
    </article>
  )
}

function Rest({ people }: { people: Guest[] }) {
  const [open, setOpen] = useState<Set<string>>(new Set()), order = useMemo(() => people.map((g, i) => ({ g, q: ASK[i % ASK.length] })), [people])
  useEffect(() => { setOpen(new Set()) }, [people])
  if (!people.length) return null
  return (
    <section className="pe-rest" data-tone="ink">
      <h2 className="h">{people.length} of you are still a mystery</h2>
      <p>We have your names and no stories. Turn a tag for a question, then find that person and ask it. If one of these is you, tell any volunteer your three things, or write to <a href={"mailto:" + OFFICE}>{OFFICE}</a>, and you get a page of your own.</p>
      <ul>{order.map(({ g, q }) => <li key={g.id}><button type="button" className={cx("flip", open.has(g.id) && "is-back")} aria-label={open.has(g.id) ? `${g.name}. Ask: ${q}` : `${g.name}. Turn for a question`} onClick={() => setOpen((s) => { const n = new Set(s); n.has(g.id) ? n.delete(g.id) : n.add(g.id); return n })}>
        <span className="side"><Pass g={g} /></span><span className="side side-b"><span className="pass pass-ask"><small>Ask {g.call}{uniOf(g) ? `, from ${uniOf(g)!.city}` : ""}</small><b>{q}</b></span></span>
      </button></li>)}</ul>
    </section>
  )
}
