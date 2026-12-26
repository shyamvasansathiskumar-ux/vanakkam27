import { CSSProperties, ReactNode } from "react"
import mark from "../assets/irc-mark.png"
import { CLUBS, DEPT, UNIS, YEAR, uniOf } from "../data/places"
import { TrackId, track } from "../data/programme"
import { Crew, Guest, Person, roomFor, useVault } from "../lib/vault"
import { layoutLine } from "../lib/pixel"
import { cx, rand } from "../lib/util"
import { Mark, Pixels } from "./Shell"

const seed = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7)

const initials = (g: Person) => { const w = g.name.replace(/^Dr\. /, "").split(/[ .]+/).filter(Boolean); return w.length > 1 ? w[0][0] + w[w.length - 1][0] : w[0][0] }

/** Portrait, or the guest's initials in the headline's own bitmap letters. */
function Face({ g }: { g: Person }) {
  const src = g.photo
  if (src) return <img className="face" src={src} alt={g.name} width={520} height={650} draggable={false} />
  const L = layoutLine(initials(g)), r: ReactNode[] = [], W = L.cols + 3
  for (let y = 0; y < 10; y++) for (let x = 0; x < L.cols; x++) if (L.on[y * L.cols + x]) r.push(<rect key={x + "," + y} x={x} y={y} width=".84" height=".84" />)
  return <svg className="face face-px" viewBox={`-1.5 ${-(W * 1.25 - 10) / 2} ${W} ${W * 1.25}`} role="img" aria-label={g.name} fill="currentColor">{r}</svg>
}
/** The first name as large as the pass allows. */
const Big = ({ children, room, max }: { children: string; room: number; max: number }) => <b className="big" style={{ fontSize: Math.min(max, room / (children.length * 0.56)) + "cqw" }}>{children}</b>
const Full = ({ g }: { g: Guest }) => <span className="full">{g.name}{g.role ? ", " + g.role.toLowerCase() : ""}</span>
const UniLine = ({ g }: { g: Guest }) => { const u = uniOf(g); return u ? <span className="uni">{u.name}<br />{u.city}, {u.country}</span> : null }

/** Computing: the first name spelled in switches, eight to a letter. */
function Ct({ g }: { g: Guest }) {
  const s = [...g.call.normalize("NFD").replace(/[^a-z]/gi, "").toUpperCase()]
  return <>
    <div className="ct-top"><Face g={g} /></div>
    <div className="ct-bits" style={{ "--n": s.length } as CSSProperties}>{s.map((c, i) => <p key={i}><b>{c}</b>{c.charCodeAt(0).toString(2).padStart(8, "0").split("").map((b, k) => <i key={k} data-b={b} />)}</p>)}</div>
    <div className="ct-foot"><Big room={86} max={17}>{g.call}</Big><Full g={g} /><UniLine g={g} /></div>
  </>
}
/** Business: a boarding pass that only goes one way. */
function Bw({ g }: { g: Guest }) {
  const k = seed(g.id)
  return <>
    <div className="bw-top"><span>Boarding pass</span><Mark /></div>
    <div className="bw-route"><div><small>From</small><b>{uniOf(g)?.city || "Home"}</b></div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12h17M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.4" /></svg><div><small>To</small><b>Chennai</b></div></div>
    <div className="bw-face"><Face g={g} /><p className="bw-to"><b>MAA</b>Chennai, India</p></div>
    <div className="bw-name"><small>Passenger</small><Big room={84} max={15}>{g.call}</Big><Full g={g} /></div>
    <dl><div><dt>Boards</dt><dd>29 Dec</dd></div><div><dt>Lands</dt><dd>11 Jan</dd></div><div><dt>Gate</dt><dd>Main</dd></div><div><dt>Meal</dt><dd>Yes</dd></div></dl>
    <div className="bw-tear" aria-hidden="true" />
    <div className="bw-bars" aria-hidden="true">{Array.from({ length: 47 }, (_, i) => <i key={i} style={{ flexGrow: 1 + Math.floor(rand(k + i) * 4), opacity: i % 2 ? 0 : 1 }} />)}</div>
  </>
}
/** Healthcare: a round dish and a steady pulse. */
function Hc({ g }: { g: Guest }) {
  let d = "M0 20"
  for (let i = 0; i < 5; i++) d += ` h12 q3 -5 6 0 h4 l2 4 l4 -${20 + Math.round(rand(seed(g.id) + i) * 6)} l4 26 l2 -8 h6`
  return <>
    <div className="hc-rule" aria-hidden="true">{Array.from({ length: 41 }, (_, i) => <i key={i} data-m={i % 5 ? undefined : ""} />)}</div>
    <div className="hc-dish"><Face g={g} /></div>
    <svg className="hc-pulse" viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke" /></svg>
    <div className="hc-foot"><Big room={76} max={19}>{g.call}</Big><Full g={g} /><UniLine g={g} /></div>
  </>
}
/** Manufacturing: a drawing sheet with its title block filled in. */
function Sm({ g }: { g: Guest }) {
  const D = "6 1.6 1 1.6"
  return <>
    <div className="sm-draw">
      <svg viewBox="0 0 100 104" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth=".5"><path d="M8 4v96M5 7l3-3 3 3M5 97l3 3 3-3M17 101h78M20 98l-3 3 3 3M92 98l3 3-3 3M14 4h4M14 100h4" /><circle cx="56" cy="42" r="37" strokeDasharray={D} /><path d="M56 2v80M16 42h80" strokeDasharray={D} /></svg>
      <Face g={g} />
    </div>
    <div className="sm-block">
      <div className="w2"><small>Part name</small><Big room={78} max={13}>{g.call}</Big></div>
      <div className="w2"><small>In full</small><Full g={g} /></div>
      <div className="w2"><small>Origin</small><span>{uniOf(g)?.name}</span></div>
      <div><small>Scale</small><span>1:1</span></div><div><small>Sheet</small><span>{g.no} of {g.of}</span></div><div><small>Tolerance</small><span>High</span></div>
    </div>
  </>
}
/** Construction: a window in a brick wall. */
function Sc({ g }: { g: Guest }) {
  return <>
    <svg className="sc-wall" viewBox="0 0 100 100" aria-hidden="true">{Array.from({ length: 14 }, (_, r) => Array.from({ length: 6 }, (_, c) => <rect key={r + "," + c} x={c * 20 - (r % 2) * 10 + 0.5} y={r * 7.2 + 0.5} width="19" height="6.2" />))}</svg>
    <div className="sc-arch"><Face g={g} /></div>
    <div className="sc-sill" />
    <div className="sc-foot"><Big room={86} max={20}>{g.call}</Big><Full g={g} /><UniLine g={g} /></div>
  </>
}
/** Food technology: the label on the packet. */
function Ft({ g }: { g: Guest }) {
  const u = uniOf(g)!
  return <>
    <div className="ft-face"><Face g={g} /></div>
    <div className="ft-side"><Pixels art="ft" /><p>From<b>{u.city}</b></p></div>
    <div className="ft-label">
      <Big room={82} max={15}>{g.call}</Big><Full g={g} />
      <p className="ft-serv"><b>Serving size</b><span>1 guest</span></p>
      <p><b>Enjoy until</b><span>11 January 2027</span></p>
      <p><b>Workshop days</b><span>8</span></p>
      <p><b>Meals a day</b><span>4</span></p>
      <p className="ft-note">{u.name}, {u.country}. Keep hydrated. Do not refrigerate.</p>
    </div>
  </>
}
const FRONT = { ct: Ct, bw: Bw, hc: Hc, sm: Sm, sc: Sc, ft: Ft }

/** Thirteen working days as thirteen switches. */
const Days = ({ c }: { c: Crew }) => <div className="t-days" aria-label={c.d.filter((x) => x && x !== "S").length + " days on duty"} role="img">{c.d.map((x, i) => <i key={i} data-on={x === "S" ? "s" : x ? "1" : "0"} />)}</div>
const About = ({ c }: { c: Crew }) => <span className="full">{c.name !== c.call && <>{c.name}<br /></>}{YEAR[c.y]} year, {DEPT[c.dept] || c.dept}</span>

/** The International Relations Council: a portrait in a ring of the eight languages our guests say hello in. */
function Irc({ c }: { c: Crew }) {
  const hi = [...new Map(Object.values(UNIS).map((u) => [u.country, u.hello])).values()]
  // each word gets room for its own length, with a dot between neighbours
  const len = hi.map((h) => h.normalize("NFC").replace(/\p{M}/gu, "").length + 4), sum = len.reduce((a, b) => a + b, 0), from = len.map((_, i) => len.slice(0, i).reduce((a, b) => a + b, -len[0] / 2) / sum)
  return <>
    <svg className="irc-ring" viewBox="-50 -50 100 100" aria-hidden="true">
      <circle r="49" fill="#f6d400" /><circle r="34.5" fill="#f4f5fa" />
      <defs>{/* upper half reads clockwise, lower half the other way, so no word is upside down */}<path id="ring-a" d="M0 40A40 40 0 1 1 .01 40" /><path id="ring-b" d="M0 -43.4A43.4 43.4 0 1 0 .01 -43.4" /></defs>
      {hi.map((h, i) => { const k = (((from[i] + len[i] / sum / 2) * 100) + 100) % 100, low = k > 26 && k < 74; return <text key={h} textAnchor="middle"><textPath href={low ? "#ring-b" : "#ring-a"} startOffset={(low ? 100 - k : (k + 50) % 100) + "%"}>{h}</textPath></text> })}
      {hi.map((h, i) => <circle key={h} r=".9" cx="0" cy="-41.8" transform={`rotate(${(from[i] * 360).toFixed(1)})`} />)}
    </svg>
    <div className="irc-face"><Face g={c} /></div>
    <div className="irc-foot"><Big room={86} max={18}>{c.call}</Big><About c={c} /></div>
    <div className="irc-band"><img src={mark} alt="" width={224} height={224} /><div><b>{CLUBS.irc}</b><Days c={c} /></div></div>
  </>
}
/** Everyone else on the team: initials thrown on a panel of switches, or the portrait when we have it. */
function Team({ c }: { c: Crew }) {
  const L = layoutLine(initials(c)), W = 18, H = 13, x0 = Math.floor((W - L.cols) / 2), on = (x: number, y: number) => x >= x0 && x < x0 + L.cols && y >= 1 && y < 11 && L.on[(y - 1) * L.cols + x - x0]
  return <>
    <div className="tm-club"><small>{CLUBS[c.club] ? "Volunteer" : "Code. Create. Connect. ’27"}</small><b>{CLUBS[c.club] || "Volunteer"}</b></div>
    {c.photo ? <div className="tm-face"><Face g={c} /></div> : <svg className="tm-panel" viewBox={`0 0 ${W * 4} ${H * 4.4}`} role="img" aria-label={c.name}>{Array.from({ length: W * H }, (_, i) => { const x = i % W, y = (i - x) / W, k = on(x, y); return <g key={i} transform={`translate(${x * 4 + 0.3} ${y * 4.4 + 0.9})`}><rect width="3.4" height="2.5" rx="1.25" fill={k ? "#f6d400" : "#2a2b34"} /><circle cx={k ? 2.15 : 1.25} cy="1.25" r=".88" fill={k ? "#0d0d0d" : "#0d0d0d"} /></g> })}</svg>}
    <div className="tm-foot"><Big room={86} max={18}>{c.call}</Big><About c={c} /><Days c={c} /></div>
  </>
}

/** `bare` leaves the room out: for the picture people save and send around. */
export function Pass({ g, bare }: { g: Person; bare?: boolean }) {
  const v = useVault(), room = bare ? null : roomFor(v, g.id)
  if (g.kind === "crew") return g.club === "irc" ? <div className="pass pass-irc"><Irc c={g} /></div> : <div className="pass pass-tm"><Team c={g} /></div>
  const F = FRONT[g.t]
  return <div className={cx("pass", "pass-" + g.t)}><F g={g} /><p className="pass-tag">{room ? <span className="key">{room.no}{room.floor && ", " + room.floor}</span> : <span>Code. Create. Connect. ’27</span>}<span>{track(g.t).short}</span></p></div>
}
/** A pass nobody has opened: only its workshop shows. */
export const Shut = ({ t }: { t: TrackId }) => <div className="pass pass-shut" data-t={t}><Pixels art={t} /><b>{track(t).short}</b><p><span className="sw" aria-hidden="true"><i /></span>Opens with its own code</p></div>
