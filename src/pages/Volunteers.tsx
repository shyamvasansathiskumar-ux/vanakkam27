import { CSSProperties, useMemo, useRef, useState } from "react"
import { DESKS, DEPT, DUTY, YEAR } from "../data/places"
import { TRACKS, chennai, dm, dow, longDate } from "../data/programme"
import { clamp01, cx, damp, still } from "../lib/util"
import { Person, Shared, useVault } from "../lib/vault"
import { Board } from "../parts/Board"
import { Foot } from "../parts/Foot"
import { CrewWall, Held, Peg, Yours } from "./Guests"
import { CheckInButton } from "../parts/Shell"
import { useScroll } from "./Welcome"

export function Volunteers() {
  const [flips, setFlips] = useState(0), { shared, me } = useVault()
  return (
    <div className="crew">
      <section className="c-hero" data-tone="cobalt">
        <Board word="CREW" count={setFlips} />
        <div className="c-copy" data-quiet><h1>Twenty-five students, and always one of them with you.</h1><p>{flips < 6 ? "On the bus, at the temple, in the queue for lunch. The tiles are yours: drag across them." : flips < 90 ? `${flips} tiles turned so far. Keep going.` : `${flips} tiles. That will do. Go and meet them.`}</p></div>
      </section>
      {shared ? <>{me?.kind === "guest" && <div className="c-yours" data-tone="ink"><Yours me={me} shared={shared} /></div>}<Rota crew={shared.crew} /><Core shared={shared} /><section className="c-tags" data-tone="ink"><h2 className="h">All the tags</h2><p>Open one, and turn it over to see which days they are with you.</p><CrewWall crew={shared.crew} /></section></> : <section className="c-day is-shut" data-tone="paper">
        <h2 className="h">Who is with whom</h2>
        <p>Names and days are for our guests and our team. Check in with your code and the rota appears.</p>
        <CheckInButton className="btn">Check in</CheckInButton>
      </section>}
      <Foot sign="Ask us|anything" />
    </div>
  )
}

/** The core volunteers have no days on the rota: they choose their own work. The President stands with them for the Council. */
function Core({ shared }: { shared: Shared }) {
  const [open, setOpen] = useState<Person | null>(null), irc = shared.crew.find((c) => c.role === "president"), all: Person[] = irc ? [...shared.core, irc] : shared.core
  if (!shared.core.length) return null
  return (
    <section className="c-core" data-tone="lav">
      <h2 className="h">The core volunteers</h2>
      <p>The people behind the whole fortnight. They choose their own work, so you will not find them on the rota: you will find them wherever something needs doing.{irc && ` ${irc.name} is with them for the International Relations Council.`}</p>
      <ul className="wall">{all.map((g) => <Peg key={g.id} g={g} open={() => setOpen(g)} />)}</ul>
      {open && <Held g={open} close={() => setOpen(null)} step={(d) => setOpen(all[(all.indexOf(open) + d + all.length) % all.length])} />}
    </section>
  )
}

function Rota({ crew }: { crew: Shared["crew"] }) {
  const CREW = useMemo(() => crew.map((c) => ({ n: c.name, dept: c.dept, y: c.y, d: c.d, head: c.head })), [crew])
  const [i, setI] = useState(() => { const now = chennai().date, k = DUTY.findIndex((d) => d >= now); return now < DUTY[0] ? 1 : k < 0 ? DUTY.length - 1 : k })
  const { me } = useVault(), [who, setWho] = useState(me?.kind === "crew" ? me.name : "")
  const teams = useMemo(() => TRACKS.map((t) => ({ t, p: CREW.filter((c) => c.d[i] === t.rota) })), [i])
  const spare = CREW.filter((c) => c.d[i] === "S"), desk = CREW.filter((c) => DESKS[c.d[i]]), total = teams.reduce((a, x) => a + x.p.length, desk.length)
  const list = useRef<HTMLUListElement>(null), cur = useRef<number[]>([])
  useScroll((vh, dt) => {
    const b = list.current!.getBoundingClientRect()
    if (b.top > vh * 1.3 || b.bottom < -200) return
    list.current!.querySelectorAll<HTMLElement>(":scope > li").forEach((li, k) => {
      const c = cur.current[k] || 0, to = Math.max(c, clamp01((vh * 0.95 - li.getBoundingClientRect().top) / (vh * 0.3)))
      let v = still() ? 1 : damp(c, to, dt, 0.25)
      if (to - v < 0.004) v = to
      if (v !== c) { cur.current[k] = v; li.style.setProperty("--p", v.toFixed(3)); li.toggleAttribute("data-lit", v > 0.5) }
    })
  })
  const jump = (n: string) => { setWho(n); document.getElementById("v-" + CREW.findIndex((c) => c.n === n))?.scrollIntoView({ block: "center", behavior: still() ? "auto" : "smooth" }) }
  return (
    <>
      <section className="c-day" data-tone="paper">
        <h2 className="h">Who is with whom</h2>
        <div className="dates" role="group" aria-label="Choose a day">{DUTY.map((d, k) => <button key={d} type="button" aria-pressed={k === i} onClick={() => setI(k)}><b>{dm(d).split(" ")[0]}</b>{dow(d)}</button>)}</div>
        <p className="c-sum" aria-live="polite">{longDate(DUTY[i])}: {total} on duty{spare.length ? `, ${spare.length} on standby` : ""}.</p>
        <div className="teams" key={i}>{teams.map(({ t, p }) => (
          <div key={t.id} className={cx("team", !p.length && "is-off")}><h3>{t.short}<span>{p.length || ""}</span></h3>
            {p.length ? <ul>{p.map((c, k) => <li key={c.n} style={{ animationDelay: k * 40 + "ms" }}><button type="button" onClick={() => jump(c.n)}>{c.n}</button></li>)}</ul> : <p>Looked after by the other teams on this day.</p>}
          </div>))}</div>
        {desk.length > 0 && Object.entries(DESKS).filter(([k]) => CREW.some((c) => c.d[i] === k)).map(([k, n]) => <p key={k} className="c-spare c-desk"><b>{n}:</b> {CREW.filter((c) => c.d[i] === k).map((c) => c.n).join(" and ")}.</p>)}
        {spare.length > 0 && <p className="c-spare"><b>On standby:</b> {spare.map((c) => c.n).join(", ")}.</p>}
      </section>
      <section className="c-all" data-tone="paper">
        <h2 className="h">Everyone, and their days</h2>
        <div className="c-axis" aria-hidden="true"><span />{DUTY.map((d) => <i key={d}>{+d.slice(8)}</i>)}</div>
        <ul ref={list}>{CREW.map((c, k) => (
          <li key={c.n} id={"v-" + k} className={cx(who === c.n && "is-who")}>
            <button type="button" aria-expanded={who === c.n} onClick={() => setWho(who === c.n ? "" : c.n)}>
              <span className="c-name"><b>{c.n}</b><span>{c.head ? c.head : `${DEPT[c.dept] || c.dept}, ${YEAR[c.y].toLowerCase()} year`}</span></span>
              <span className="c-sws" role="img" aria-label={c.d.filter((x) => x && x !== "S").length + " days on duty"}>{c.d.map((x, d) => <span key={d} className="sw" data-on={x === "S" ? "s" : x ? "1" : "0"} style={{ "--d": d } as CSSProperties}><i /></span>)}</span>
            </button>
            {who === c.n && <p className="c-more">{c.d.map((x, d) => x && x !== "S" ? <span key={d}>{dm(DUTY[d])} <b>{TRACKS.find((t) => t.rota === x)?.short || DESKS[x]}</b></span> : null)}</p>}
          </li>))}</ul>
      </section>
    </>
  )
}
