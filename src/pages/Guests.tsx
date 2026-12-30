import { toBlob } from "html-to-image"
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { CLUBS, DEPT, DESKS, DUTY, UNIS, uniOf } from "../data/places"
import { OFFICE, TRACKS, TrackId, chennai, dm, dow, longDate, track } from "../data/programme"
import { find } from "../lib/store"
import { cx, still } from "../lib/util"
import { Crew, Person, Shared, leave, roomFor, useVault } from "../lib/vault"
import { Foot } from "../parts/Foot"
import { CoreBack, Pass, Shut } from "../parts/Pass"
import { CheckInButton, Link } from "../parts/Shell"
import { Gift } from "../parts/NameKolam"
import { Study } from "../parts/Study"
import { Programme } from "./Programme"

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ł/g, "l")

export function Guests() {
  const { status, me, desk, lead, greet, room, shared } = useVault(), [open, setOpen] = useState<Person | null>(null)
  if (desk && shared && greet) return <Office />
  if (desk && shared) return <Desk all={shared.people} />
  if (lead) return <Programme />
  const shut = TRACKS.flatMap((t) => Array.from({ length: t.n }, (_, i) => ({ t: t.id, k: t.id + i, o: (i + 0.5) / t.n }))).sort((a, b) => a.o - b.o)
  return (
    <div className="guests" data-tone="ink">
      <section className="g-head">
        <h1>{me ? (me.kind === "guest" ? "This one is yours" : "Your tag") : "Thirty-five passes"}</h1>
        <p>{me ? (me.kind === "guest" ? "It lives here, on your phone. Open it, pull it, turn it over for your room and your timetable." : me.club === "core" ? "It lives here, on your phone. You choose your own work, so there is no rota on it. The rest of the team is below." : "It lives here, on your phone. Open it, and turn it over for your days. The rest of the team is below.") : "One for each guest, in six designs, and every one of them is locked. Yours opens with the code on your card."}</p>
        {status === "shut" && <CheckInButton className="btn btn-y">Enter my code</CheckInButton>}
      </section>
      {me?.kind === "guest" && shared && <Yours me={me} shared={shared} />}
      {me ? <div className="g-mine"><ul className="wall"><Peg g={me} open={() => setOpen(me)} /></ul>
        <div className="g-next">
          <Link to="people">Meet the others<span>Who they are, and something to play with</span></Link>
          <Link to="volunteers">Meet the team<span>All the volunteers, and their tags</span></Link>
          {room && <Link to="hostel">Find your room<span>{room.no}{room.floor && ", " + room.floor}. Only you can see this</span></Link>}
          <Link to="map">{me.kind === "guest" ? "Find your class" : "Find your way"}<span>Where to be each day, and how to walk there</span></Link>
          <button type="button" className="quiet" onClick={() => leave()}>Not {me.call}? Check out of this phone</button>
        </div></div>
        : <ul className="wall">{status !== "waiting" && shut.map((x) => <li key={x.k}><CheckInButton className="peg"><Shut t={x.t} /></CheckInButton></li>)}</ul>}
      {me && shared && <Pairs me={me} shared={shared} />}
      {me?.kind === "guest" && <Gift me={me} />}
      {me?.kind === "guest" && me.desk && shared && <Study me={me} shared={shared} />}
      {me?.kind === "crew" && shared && <section className="g-team"><h2 className="h">Everyone on the team</h2><CrewWall crew={shared.crew} /></section>}
      <Foot sign="Glad you|are here" />
      {open && <Held g={open} close={() => setOpen(null)} />}
    </div>
  )
}

/** The first thing a guest sees: their own volunteers, whether each one is here today, and one tap to call. */
export function Yours({ me, shared }: { me: Extract<Person, { kind: "guest" }>; shared: Shared }) {
  const { phones } = useVault(), i = DUTY.indexOf(chennai().date), list = (me.hosts || []).flatMap((id) => shared.crew.find((c) => c.id === id) || [])
  if (!list.length) return null
  const here = (c: Crew) => i >= 0 && !!c.d[i], ask = list.find((c) => here(c) && c.d[i] !== "S") || list.find(here)
  const back = (c: Crew) => { const j = c.d.findIndex((x, k) => k > i && !!x); return j < 0 ? "Off today" : `Off today, back on ${dm(DUTY[j])}` }
  return (
    <section className="g-yours" aria-labelledby="yours">
      <h2 id="yours">Your volunteers</h2>
      <ul>{list.map((c) => <li key={c.id} className={cx(c === ask && "is-ask")}>
        <p><b>{c.call}</b><span>{i < 0 ? "Here to help you" : c === ask ? "Here today. Ask first" : here(c) ? "Here today" : back(c)}</span></p>
        {phones[c.id] ? <a className="pill" href={"tel:" + phones[c.id].replace(/ /g, "")} aria-label={`Call ${c.call}, ${phones[c.id]}`}>Call<small>{phones[c.id]}</small></a> : <span className="g-tag">Look for the tag</span>}
      </li>)}</ul>
    </section>
  )
}

/** Who looks after whom: a guest sees their own volunteers, a volunteer sees their own guests. The first name is the first person to ask. */
function Pairs({ me, shared }: { me: Person; shared: Shared }) {
  const [open, setOpen] = useState<Person | null>(null)
  const list: Person[] = me.kind === "guest" ? (me.hosts || []).flatMap((id) => shared.crew.find((c) => c.id === id) || []) : shared.guests.filter((g) => g.hosts?.includes(me.id)).sort((a, b) => a.hosts!.indexOf(me.id) - b.hosts!.indexOf(me.id))
  if (!list.length) return null
  const first = list[0].call, rest = list.slice(1).map((c) => c.call).join(" or ")
  return (
    <section className="g-pairs">
      <h2 className="h">{me.kind === "guest" ? "What they look like" : list.length > 1 ? "Your guests" : "Your guest"}</h2>
      <p>{me.kind === "guest" ? `${first} is the first person to ask, for anything at all.${rest && ` If ${first} is off that day, find ${rest}.`} Open a tag and turn it over to see their days.` : "Say hello to each of them today, and look out for them at every stop."}</p>
      <ul className="wall">{list.map((g) => <Peg key={g.id} g={g} open={() => setOpen(g)} />)}</ul>
      {open && <Held g={open} close={() => setOpen(null)} step={list.length > 1 ? (d) => setOpen(list[(list.indexOf(open) + d + list.length) % list.length]) : undefined} />}
    </section>
  )
}

/** Every volunteer's tag, for anyone who has checked in. Pick a club, or take one down and turn it over. */
export function CrewWall({ crew }: { crew: Crew[] }) {
  const [club, setClub] = useState(""), [open, setOpen] = useState<Person | null>(null), clubs = [...new Set(crew.map((c) => c.club))], list = crew.filter((c) => !club || c.club === (club === "-" ? "" : club))
  const step = (d: number) => open && setOpen(list[(list.indexOf(open as Crew) + d + list.length) % list.length] || open)
  return <>
    {clubs.length > 1 && <div className="g-tracks" role="group" aria-label="Show">{clubs.map((c) => { const id = c || "-", n = CLUBS[c] || "Other volunteers"; return <button key={id} type="button" aria-pressed={club === id} onClick={() => setClub(club === id ? "" : id)}><span className="sw" data-on={club === id ? "1" : "0"}><i /></span>{n}, {crew.filter((x) => x.club === c).length}</button> })}</div>}
    <ul className="wall">{list.map((g) => <Peg key={g.id} g={g} open={() => setOpen(g)} />)}</ul>
    {open && <Held g={open} close={() => setOpen(null)} step={step} />}
  </>
}

/** For the Principal and the International Relations Office: the day at a glance, the six programmes, and then everybody. */
function Office() {
  const { greet, shared } = useVault(), [t, setT] = useState<TrackId | "">(""), S = shared!, DAYS = S.days.map((d) => d.date)
  const [day, setDay] = useState(() => { const d = chennai().date; return d < DAYS[0] ? DAYS[1] : d > DAYS[DAYS.length - 1] ? DAYS[DAYS.length - 1] : d })
  const pick = (x: TrackId | "") => { setT(x); scrollTo(0, 0) }
  if (t) return <Programme key={t} of={t} back={() => pick("")} />
  const plan = S.days.find((d) => d.date === day)!, v = S.venues[day], i = DUTY.indexOf(day), team = (k: string) => (i < 0 ? [] : S.crew.filter((c) => c.d[i] === k)), late = ["RG", "RC", "BM", "TR", "S"].map((k) => [k === "S" ? "Standby" : DESKS[k], team(k)] as const).filter(([, p]) => p.length)
  const facts: [number, string][] = [[S.guests.length, "guests"], [new Set(S.guests.map((g) => uniOf(g)?.country)).size, "countries"], [new Set(S.guests.map((g) => g.uni)).size, "universities"], [S.crew.length, "volunteers on the rota"], [S.core.length, "core volunteers"]]
  return <>
    <div className="prog office" data-tone="paper">
      <section className="p-head"><div>
        <p className="p-hi"><b>Welcome, {greet!.name}</b>{greet!.dept}</p>
        <h1>The programme at a glance</h1>
        <p>{greet!.role === "principal" ? "The International Relations Office and the International Relations Council thank you for your guidance and support. Everything about the programme is available to you here." : "Everything about the programme is available to you here: the day, the six programmes, the guests, the volunteers and the hostel allocation."}</p>
      </div></section>
      <section className="p-list"><ul className="o-facts">{facts.map(([n, w]) => <li key={w}><b>{n}</b>{w}</li>)}</ul></section>
      <section className="p-day">
        <h2 className="vh">Day by day</h2>
        <div className="dates" role="group" aria-label="Choose a day">{DAYS.map((d) => <button key={d} type="button" aria-pressed={d === day} data-today={d === chennai().date ? "" : undefined} onClick={() => setDay(d)}><b>{+d.slice(8)}</b>{dow(d)}</button>)}</div>
        <div className="o-day" aria-live="polite"><p>{longDate(day)}</p><h2 className="h">{plan.title}</h2><p>{plan.line}</p>{plan.agenda && <ol className="agenda">{plan.agenda.map(([t, w]) => <li key={t}><b>{t}</b><span>{w}</span></li>)}</ol>}</div>
        <div className="p-scroll"><table className="o-tab"><thead><tr><th>Programme</th><th>Guests</th><th>Venue</th><th>Volunteers</th></tr></thead><tbody>{TRACKS.map((x) => <tr key={x.id}><th scope="row"><button type="button" onClick={() => pick(x.id)}>{x.name}</button></th><td>{S.guests.filter((g) => g.t === x.id).length}</td><td>{v ? [...(v.all || []), ...(v[x.id] || [])].map((r) => r.room).join("; ") || "To be announced" : plan.title}</td><td>{team(x.rota).map((c) => c.name).join(", ") || (day === "2027-01-03" ? "Separate list" : "None")}</td></tr>)}</tbody></table></div>
        <p className="o-more">Select a programme to see its guests, venues and volunteers in full.{late.length > 0 && " " + late.map(([n, p]) => `${n}: ${p.map((c) => c.name).join(", ")}.`).join(" ")}</p>
      </section>
    </div>
    <Desk all={S.people} />
  </>
}

/** The office's view: every pass and every tag, with a search. */
function Desk({ all }: { all: Person[] }) {
  const { rooms, greet } = useVault(), [q, setQ] = useState(""), [t, setT] = useState<TrackId | "crew" | "">(""), [open, setOpen] = useState<Person | null>(null)
  const list = useMemo(() => all.filter((g) => (!t || (g.kind === "crew" ? t === "crew" : t === g.t)) && (!q.trim() || plain((g.kind === "crew" ? [g.name, CLUBS[g.club], DEPT[g.dept]] : [g.name, uniOf(g)?.name, uniOf(g)?.city, uniOf(g)?.country, track(g.t).name, rooms?.[g.id]?.no, rooms?.[g.id]?.floor]).join(" ")).includes(plain(q.trim())))), [all, rooms, q, t])
  const step = (d: number) => open && setOpen(list[(list.indexOf(open) + d + list.length) % list.length] || open)
  return (
    <div className="guests" data-tone="ink">
      <section className="g-head">
        {greet ? <h2 className="o-h">Guests and volunteers</h2> : <h1>The desk</h1>}
        <p>Thirty-five passes and {all.length - 35} tags, with every guest’s room. {greet ? "Select any of them to see the details." : "Only this device can see them all."} The list of rooms is on the <Link to="hostel">hostel page</Link>.</p>
        <button type="button" className="quiet" onClick={() => leave()}>Check out of this device</button>
        <div className="g-tools">
          <label className="search"><span className="vh">Search by name, room, university, club or country</span><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, room, university or country" autoComplete="off" /></label>
          <div className="g-tracks" role="group" aria-label="Show">{[...TRACKS.map((x) => [x.id, x.short] as const), ["crew", "Volunteers"] as const].map(([id, n]) => <button key={id} type="button" aria-pressed={t === id} onClick={() => setT(t === id ? "" : id)}><span className="sw" data-on={t === id ? "1" : "0"}><i /></span>{n}</button>)}</div>
        </div>
      </section>
      {list.length ? <ul className="wall">{list.map((g) => <Peg key={g.id} g={g} open={() => setOpen(g)} />)}</ul>
        : <p className="none">Nobody by that name on this list. Try a shorter spelling, or a country: {[...new Set(Object.values(UNIS).map((u) => u.country))].join(", ")}.</p>}
      <Foot sign="Glad they|are here" />
      {open && <Held g={open} close={() => setOpen(null)} step={step} />}
    </div>
  )
}

export function Peg({ g, open }: { g: Person; open: () => void }) {
  const ref = useRef<HTMLButtonElement>(null)
  const tilt = (e: React.PointerEvent) => {
    if (e.pointerType === "touch" || still()) return
    const r = ref.current!.getBoundingClientRect(), s = ref.current!.style
    s.setProperty("--ry", ((e.clientX - r.left) / r.width - 0.5) * 16 + "deg"); s.setProperty("--rx", -((e.clientY - r.top) / r.height - 0.5) * 12 + "deg")
  }
  const flat = () => { const s = ref.current!.style; s.setProperty("--ry", "0deg"); s.setProperty("--rx", "0deg") }
  return <li><button ref={ref} type="button" className="peg" onPointerMove={tilt} onPointerLeave={flat} onClick={open} aria-label={`${g.name}. Open the ${g.kind === "crew" ? "tag" : "pass"}`}><Pass g={g} /></button></li>
}

/** The pass in your hand: a card you can pull, let go of, and turn. */
export function Held({ g, close, step }: { g: Person; close: () => void; step?: (d: number) => void }) {
  const { me, desk, phones } = useVault(), mine = desk || me?.id === g.id
  const rig = useRef<HTMLDivElement>(null), front = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null)
  const [back, setBack] = useState(false), [busy, setBusy] = useState(""), [bare, setBare] = useState(false)
  const sim = useRef({ a: 0, v: 0, y: 0, vy: 0, grab: null as null | { x: number; y: number; a: number }, moved: 0 })
  useEffect(() => { setBack(false); setBusy(""); const s = sim.current; if (!still()) { s.v = 2 * (g.id.length % 2 ? -1 : 1); s.y = -0.5; s.vy = 0 } }, [g])
  useEffect(() => { const b = document.activeElement as HTMLElement; box.current!.focus(); document.documentElement.style.overflow = "hidden"; return () => { document.documentElement.style.overflow = ""; b?.focus?.() } }, [])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") close(); if (e.key === "ArrowRight") step?.(1); if (e.key === "ArrowLeft") step?.(-1) }
    addEventListener("keydown", k); return () => removeEventListener("keydown", k)
  })
  useLayoutEffect(() => {
    let raf = 0, last = performance.now()
    const s = sim.current, aim = (e: { clientX: number; clientY: number }) => Math.atan2(innerWidth / 2 - e.clientX, Math.max(300, e.clientY + 60))
    const f = (n: number) => {
      raf = requestAnimationFrame(f)
      const dt = Math.max(0, Math.min(0.03, (n - last) / 1000)); last = n
      if (!s.grab) { s.v += (-26 * Math.sin(s.a) - 1.5 * s.v) * dt; s.a += s.v * dt }
      s.vy += (-90 * s.y - 13 * s.vy) * dt; s.y += s.vy * dt
      rig.current!.style.transform = `translateY(${(s.y * 100).toFixed(2)}vh) rotate(${((s.a * 180) / Math.PI).toFixed(3)}deg)`
    }
    raf = requestAnimationFrame(f)
    const mv = (e: PointerEvent) => {
      if (!s.grab) return
      const t = Math.max(-0.9, Math.min(0.9, aim(e) - s.grab.a))
      s.v = (t - s.a) * 22; s.a = t; s.moved += Math.abs(e.clientX - s.grab.x) + Math.abs(e.clientY - s.grab.y); s.grab.x = e.clientX; s.grab.y = e.clientY
    }
    const up = () => { if (s.grab && Math.abs(s.a) > 0.3) find("swing"); s.grab = null }
    addEventListener("pointermove", mv); addEventListener("pointerup", up); addEventListener("pointercancel", up)
    return () => { cancelAnimationFrame(raf); removeEventListener("pointermove", mv); removeEventListener("pointerup", up); removeEventListener("pointercancel", up) }
  }, [])
  const grab = (e: React.PointerEvent) => { const s = sim.current; s.moved = 0; s.grab = { x: e.clientX, y: e.clientY, a: Math.atan2(innerWidth / 2 - e.clientX, Math.max(300, e.clientY + 60)) - s.a } }
  const turn = () => { if (!back && mine) find("pass"); setBack(!back) }
  const save = async () => {
    setBusy("Preparing the image"); setBare(true) // the room number stays off the picture
    await new Promise((r) => setTimeout(r, 80))
    try {
      const b = await toBlob(front.current!.firstElementChild as HTMLElement, { pixelRatio: 3 })
      if (!b) throw new Error("empty")
      const f = new File([b], `CCC27 ${g.name.replace(/[^\p{L} ]/gu, "")}.png`, { type: "image/png" })
      if (/Mobi|Android/i.test(navigator.userAgent) && navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] })
      else { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000) }
      setBusy("Image ready")
    } catch (e) { setBusy((e as Error)?.name === "AbortError" ? "" : "That did not work in this browser. A screenshot will do, but it will show your room.") }
    setBare(false)
  }
  return (
    <div ref={box} className="hang" role="dialog" aria-modal="true" aria-label={"Pass for " + g.name} tabIndex={-1}>
      <div className="hang-bg" onClick={close} />
      <div ref={rig} className="rig">
        <div className="turn-wrap"><div className={cx("turn", back && "is-back")} onPointerDown={grab} onClick={() => { if (sim.current.moved < 12) turn() }}>
          <div ref={front} className="side" aria-hidden={back}><Pass g={g} bare={bare} /></div>
          <div className="side side-b" aria-hidden={!back}>
            <Back g={g} />
          </div>
        </div></div>
      </div>
      <div className="hang-tools">
        {busy && <p role="status">{busy}</p>}
        {mine ? <Live g={g} /> : <p className="live">{g.kind === "crew" ? "Volunteer" : "Guest"}</p>}
        {step && <button type="button" className="pill" onClick={() => step(-1)}>Previous</button>}
        {phones[g.id] && <a className="pill" href={"tel:" + phones[g.id].replace(/ /g, "")}>Call {g.call}</a>}
        <button type="button" className="pill is-main" onClick={turn}>Turn over</button>
        {mine && <button type="button" className="pill" onClick={save}>Save a picture</button>}
        {step && <button type="button" className="pill" onClick={() => step(1)}>Next</button>}
        <button type="button" className="pill" onClick={close}>Close</button>
      </div>
    </div>
  )
}

/** A clock that runs. A screenshot of somebody's pass has a clock that stopped. */
function Live({ g }: { g: Person }) {
  const [n, set] = useState(chennai)
  useEffect(() => { const i = setInterval(() => set(chennai()), 250); return () => clearInterval(i) }, [])
  const two = (v: number) => String(v).padStart(2, "0")
  return <p className="live"><span className="sw" data-odd={n.sec % 2 ? "" : undefined} aria-hidden="true"><i /></span>{g.kind === "crew" ? "Volunteer" : "Checked in"}, live at <b>{two(Math.floor(n.min / 60))}:{two(n.min % 60)}:{two(n.sec)}</b></p>
}

function Back({ g }: { g: Person }) {
  const v = useVault(), { shared } = v, room = roomFor(v, g.id)
  if (g.kind === "crew" && g.club === "core") return <CoreBack c={g} />
  if (g.kind === "crew") return (
    <div className="pass pass-back">
      <p className="b-hello">{g.call}’s days</p>{g.head && <p className="b-t">{g.head}</p>}
      <table><caption className="vh">Which group you are with</caption><tbody>{DUTY.map((d, i) => <tr key={d} className={cx(!g.d[i] && "is-off")}><th scope="row">{dm(d)}</th><td>{!g.d[i] ? "Off" : g.d[i] === "S" ? "Standby" : DESKS[g.d[i]] || TRACKS.find((t) => t.rota === g.d[i])?.name}</td></tr>)}</tbody></table>
      <p className="b-lost">Questions: {OFFICE}</p>
    </div>
  )
  const u = uniOf(g), days = Object.entries(shared?.venues || {}).map(([d, v]) => [d, v[g.t] || v.all || []] as const)
  return (
    <div className="pass pass-back">
      <p className="b-hello" lang="mul" style={(u?.hello.length || 0) > 11 ? { fontSize: "10cqw" } : undefined}>{u?.hello || "Welcome"}</p>
      <p className="b-tamil"><span lang="ta">நல்வரவு</span>, {g.call}</p>
      {room && <p className="b-room"><b>{room.no}</b>{room.floor && <span>{room.floor}</span>}</p>}
      <p className="b-t">{track(g.t).name}</p>
      <table><caption className="vh">Where you work</caption><tbody>{days.map(([d, v]) => <tr key={d}><th scope="row">{dm(d)}</th><td>{v.length ? v.map((x) => x.room.replace("Industrial Automation Lab", "Automation Lab").replace(", Academic Block ground floor", "")).join("; ") : "To be announced"}</td></tr>)}</tbody></table>
      <p className="b-lost">A keepsake. Wear the identity card the college gave you.{room && " Your room is left out of the picture you save."}</p>
    </div>
  )
}
