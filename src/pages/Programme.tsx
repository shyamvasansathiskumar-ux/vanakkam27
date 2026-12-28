import { useState } from "react"
import { DEPT, DUTY, YEAR, uniOf } from "../data/places"
import { MEALS, OFFICE, chennai, dm, dow, longDate, track } from "../data/programme"
import { trip } from "../lib/store"
import { cx } from "../lib/util"
import type { TrackId } from "../data/programme"
import { Person, leave, useVault } from "../lib/vault"
import { Foot } from "../parts/Foot"
import { Pixels, useNav } from "../parts/Shell"
import { Guests, Held, Peg } from "./Guests"

const DAYS = Array.from({ length: 15 }, (_, i) => new Date(Date.UTC(2026, 11, 28 + i)).toISOString().slice(0, 10))

/** The page of the person who runs a programme: one group, one day at a time. It opens with their code and shows no name but the guests' and volunteers'. */
export function Programme({ of, back }: { of?: TrackId; back?: () => void }) {
  const { lead: own, greet, shared } = useVault(), lead = of || own, { go } = useNav(), [open, setOpen] = useState<Person | null>(null)
  const [day, setDay] = useState(() => { const d = chennai().date; return d < DAYS[0] ? DAYS[1] : d > DAYS[14] ? DAYS[14] : d })
  if (!lead || !shared) return <Guests />
  const t = track(lead), mine = shared.guests.filter((g) => g.t === lead), rooms = (d: string) => { const v = shared.venues[d]; return v ? [...(v.all || []), ...(v[lead] || [])] : null }
  const team = (d: string, k = t.rota) => { const i = DUTY.indexOf(d); return i < 0 ? [] : shared.crew.filter((c) => c.d[i] === k) }
  const plan = shared.days.find((d) => d.date === day), here = rooms(day), crew = team(day), spare = team(day, "S"), today = chennai().date
  const step = (n: number) => open && setOpen(mine[(mine.findIndex((g) => g.id === open.id) + n + mine.length) % mine.length])
  const where = (d: string) => { const r = rooms(d); return !r ? (shared.days.find((x) => x.date === d)?.title || "") : r.length ? r.map((x) => x.room).join("; ") : "To be announced" }
  return (
    <div className="prog" data-tone="paper">
      <section className="p-head">
        <div>{back ? <button type="button" className="pill p-back" onClick={back}>All six programmes</button> : greet && <p className="p-hi"><b>Welcome, {greet.name}</b>{greet.dept}</p>}<h1>{t.name}</h1><p>{mine.length === 1 ? "One guest" : mine.length + " guests"}, from {[...new Set(mine.map((g) => uniOf(g)?.country))].filter(Boolean).join(", ").replace(/, ([^,]*)$/, " and $1")}.{back ? "" : greet ? " The International Relations Office and the International Relations Council thank you for guiding them." : " This page is yours: your code opens it whenever you need it."}</p></div>
        <Pixels art={lead} />
      </section>
      <section className="p-day">
        <h2 className="vh">Day by day</h2>
        <div className="dates" role="group" aria-label="Choose a day">{DAYS.map((d) => <button key={d} type="button" aria-pressed={d === day} data-today={d === today ? "" : undefined} onClick={() => setDay(d)}><b>{+d.slice(8)}</b>{dow(d)}</button>)}</div>
        {plan?.agenda && <h3 className="ag-h">Schedule of the day</h3>}
        {plan?.agenda && <ol className="agenda">{plan.agenda.map(([t, w]) => <li key={t}><b>{t}</b><span>{w}</span></li>)}</ol>}
        <div className="p-now" aria-live="polite">
          <div className="p-where">
            <p>{longDate(day)}</p>
            {here ? <ul>{here.length ? here.map((r) => <li key={r.room}><b>{r.room}</b>{r.at && <button type="button" onClick={(e) => { trip.to = r.at!; go("map", { x: e.clientX || innerWidth / 2, y: e.clientY || innerHeight / 2 }) }}>On the map</button>}</li>) : <li><b>Room to be announced</b></li>}</ul> : <ul><li><b>{plan?.title}</b></li></ul>}
            {plan && <p>{here && <b>{plan.title}. </b>}{plan.line}</p>}
          </div>
          <div className="p-with">
            <h3>{crew.length ? `${crew.length} ${crew.length === 1 ? "volunteer" : "volunteers"} with ${back ? "this group" : "your group"}` : day === "2027-01-01" ? "No volunteers on New Year’s Day" : day === "2027-01-03" ? "The trip has a volunteer list of its own" : "No volunteers listed"}</h3>
            {crew.length > 0 && <ul>{crew.map((c) => <li key={c.id}><b>{c.name}</b><span>{DEPT[c.dept] || c.dept}, {YEAR[c.y].toLowerCase()} year</span></li>)}</ul>}
            {spare.length > 0 && <p>If someone cannot come, ask for {spare.map((c) => c.name).join(" or ")}. They are on standby for every group.</p>}
          </div>
        </div>
      </section>
      <section className="p-who" data-tone="ink">
        <h2 className="h">{back ? "The" : "Your"} {mine.length === 1 ? "guest" : "guests"}</h2>
        <ul className="wall">{mine.map((g) => <Peg key={g.id} g={g} open={() => setOpen(g)} />)}</ul>
      </section>
      <section className="p-list">
        <h2 className="h">Names for the register</h2>
        <div className="p-scroll"><table><thead><tr><th>Name</th><th>University</th><th>Studies</th></tr></thead><tbody>{mine.map((g) => <tr key={g.id}><th scope="row">{g.name}</th><td>{uniOf(g)?.name}, {uniOf(g)?.country}</td><td>{g.says?.study || g.role || "To be confirmed"}</td></tr>)}</tbody></table></div>
      </section>
      <section className="p-list">
        <h2 className="h">The whole fortnight</h2>
        <div className="p-scroll"><table><thead><tr><th>Day</th><th>Where</th><th>Volunteers</th></tr></thead><tbody>{DAYS.map((d) => <tr key={d} className={cx(d === today && "is-today")}><th scope="row">{dow(d)} {dm(d)}</th><td>{where(d)}</td><td>{team(d).map((c) => c.call).join(", ") || (d === "2027-01-03" ? "Separate list" : "None")}</td></tr>)}</tbody></table></div>
        <p>Meals are in the Purple Hall, A Block: {MEALS.map((m) => m.name.toLowerCase() + " " + m.says).join(", ")}.</p>
      </section>
      <section className="help">
        <h2 className="h">Who to call</h2>
        <ul>{shared.contacts.map(([what, who, no]) => <li key={who}><p>{what}</p><b>{who}</b><a href={"tel:" + no.replace(/ /g, "")}>{no}</a></li>)}</ul>
        <p>Anything wrong on this page? Write to <a href={"mailto:" + OFFICE}>{OFFICE}</a>.</p>
        <button type="button" className="quiet" onClick={() => leave()}>Check out of this device</button>
      </section>
      <Foot sign="Thank you for|your guidance" />
      {open && <Held g={open} close={() => setOpen(null)} step={mine.length > 1 ? step : undefined} />}
    </div>
  )
}
