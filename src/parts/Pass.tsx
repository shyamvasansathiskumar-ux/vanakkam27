import { CSSProperties, ReactNode } from "react"
import mark from "../assets/irc-mark.png"
import { CLUBS, DEPT, ROLES, UNIS, YEAR, uniOf } from "../data/places"
import { TrackId, track } from "../data/programme"
import { Crew, Guest, Person, roomFor, useVault } from "../lib/vault"
import { layoutLine } from "../lib/pixel"
import { cx, rand } from "../lib/util"
import { G } from "./Board"
import { CORES, CoreDisc } from "./CoreDisc"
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

/** `formal` is the wording for the inauguration. */
type Front = { g: Guest; formal?: boolean }
const Cells = ({ v }: { v: [string, ReactNode][] }) => <dl>{v.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
/** Computing: the first name spelled in switches, eight to a letter. */
function Ct({ g }: Front) {
  const s = [...g.call.normalize("NFD").replace(/[^a-z]/gi, "").toUpperCase()]
  return <>
    <div className="ct-top"><Face g={g} /></div>
    <div className="ct-bits" style={{ "--n": s.length } as CSSProperties}>{s.map((c, i) => <p key={i}><b>{c}</b>{c.charCodeAt(0).toString(2).padStart(8, "0").split("").map((b, k) => <i key={k} data-b={b} />)}</p>)}</div>
    <div className="ct-foot"><Big room={86} max={17}>{g.call}</Big><Full g={g} /><UniLine g={g} /></div>
  </>
}
/** Business: a boarding pass that only goes one way. */
function Bw({ g, formal }: Front) {
  const k = seed(g.id)
  return <>
    <div className="bw-top"><span>{formal ? "Guest of the college" : "Boarding pass"}</span><Mark /></div>
    <div className="bw-route"><div><small>From</small><b>{uniOf(g)?.city || "Home"}</b></div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12h17M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.4" /></svg><div><small>To</small><b>Chennai</b></div></div>
    <div className="bw-face"><Face g={g} /><p className="bw-to"><b>MAA</b>Chennai, India</p></div>
    <div className="bw-name"><small>{formal ? "Name" : "Passenger"}</small><Big room={84} max={15}>{g.call}</Big><Full g={g} /></div>
    <Cells v={formal ? [["From", "29 Dec"], ["To", "11 Jan"], ["Days", "14"], ["Group", g.of]] : [["Boards", "29 Dec"], ["Lands", "11 Jan"], ["Gate", "Main"], ["Meal", "Yes"]]} />
    <div className="bw-tear" aria-hidden="true" />
    <div className="bw-bars" aria-hidden="true">{Array.from({ length: 47 }, (_, i) => <i key={i} style={{ flexGrow: 1 + Math.floor(rand(k + i) * 4), opacity: i % 2 ? 0 : 1 }} />)}</div>
  </>
}
/** Healthcare: a round dish and a steady pulse. */
function Hc({ g }: Front) {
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
function Sm({ g, formal }: Front) {
  const D = "6 1.6 1 1.6"
  return <>
    <div className="sm-draw">
      <svg viewBox="0 0 100 104" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth=".5"><path d="M8 4v96M5 7l3-3 3 3M5 97l3 3 3-3M17 101h78M20 98l-3 3 3 3M92 98l3 3-3 3M14 4h4M14 100h4" /><circle cx="56" cy="42" r="37" strokeDasharray={D} /><path d="M56 2v80M16 42h80" strokeDasharray={D} /></svg>
      <Face g={g} />
    </div>
    <div className="sm-block">
      <div className="w2"><small>{formal ? "Name" : "Part name"}</small><Big room={78} max={13}>{g.call}</Big></div>
      <div className="w2"><small>{formal ? "Full name" : "In full"}</small><Full g={g} /></div>
      <div className="w2"><small>{formal ? "University" : "Origin"}</small><span>{uniOf(g)?.name}</span></div>
      {formal ? <><div><small>Country</small><span>{uniOf(g)?.country}</span></div><div><small>Guest</small><span>{g.no} of {g.of}</span></div><div><small>Until</small><span>11 Jan</span></div></> : <><div><small>Scale</small><span>1:1</span></div><div><small>Sheet</small><span>{g.no} of {g.of}</span></div><div><small>Tolerance</small><span>High</span></div></>}
    </div>
  </>
}
/** Construction: a window in a brick wall. */
function Sc({ g }: Front) {
  return <>
    <svg className="sc-wall" viewBox="0 0 100 100" aria-hidden="true">{Array.from({ length: 14 }, (_, r) => Array.from({ length: 6 }, (_, c) => <rect key={r + "," + c} x={c * 20 - (r % 2) * 10 + 0.5} y={r * 7.2 + 0.5} width="19" height="6.2" />))}</svg>
    <div className="sc-arch"><Face g={g} /></div>
    <div className="sc-sill" />
    <div className="sc-foot"><Big room={86} max={20}>{g.call}</Big><Full g={g} /><UniLine g={g} /></div>
  </>
}
/** Food technology: the label on the packet. */
function Ft({ g, formal }: Front) {
  const u = uniOf(g)!
  return <>
    <div className="ft-face"><Face g={g} /></div>
    <div className="ft-side"><Pixels art="ft" /><p>From<b>{u.city}</b></p></div>
    <div className="ft-label">
      <Big room={82} max={15}>{g.call}</Big><Full g={g} />
      <p className="ft-serv"><b>{formal ? "Country" : "Serving size"}</b><span>{formal ? u.country : "1 guest"}</span></p>
      <p><b>{formal ? "With us until" : "Enjoy until"}</b><span>11 January 2027</span></p>
      <p><b>Workshop days</b><span>8</span></p>
      <p><b>{formal ? "Days in Chennai" : "Meals a day"}</b><span>{formal ? 14 : 4}</span></p>
      <p className="ft-note">{formal ? u.name : `${u.name}, ${u.country}. Keep hydrated. Do not refrigerate.`}</p>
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
    <Band c={c} />
  </>
}
const Band = ({ c }: { c: Crew }) => <div className="irc-band"><img src={mark} alt="" width={224} height={224} /><div><small>{ROLES[c.role || ""] || "Volunteer"}</small><b>{CLUBS.irc}</b><Days c={c} /></div></div>
/** A word thrown on a strip of switches. */
function Switches({ lines, cols }: { lines: string[]; cols: number }) {
  const rows = lines.length * 13 + 2, on = new Set<number>()
  lines.forEach((w, k) => { const x0 = Math.floor((cols - (w.length * 8 - 1)) / 2); [...w].forEach((ch, i) => G[ch].forEach((r, y) => [...r].forEach((z, x) => { if (z === "#") on.add((y + 2 + k * 13) * cols + x0 + i * 8 + x) }))) })
  return <svg className="sws" viewBox={`0 0 ${cols * 4} ${rows * 3.6}`} aria-hidden="true">{Array.from({ length: cols * rows }, (_, i) => { const x = i % cols, y = (i - x) / cols, k = on.has(i); return <g key={i} transform={`translate(${x * 4 + 0.3} ${y * 3.6 + 0.5})`}><rect width="3.4" height="2.4" rx="1.2" className={k ? "s-on" : "s-off"} /><circle cx={k ? 2.2 : 1.2} cy="1.2" r=".85" className={k ? "k-on" : "k-off"} /></g> })}</svg>
}
/** The President: his office in switches, lit up in the night sky over the Danube. */
function President({ c }: { c: Crew }) {
  return <>
    {c.photo ? <img className="night" src={c.photo} alt={c.name} width={1100} height={1039} draggable={false} /> : <div className="of-face"><Face g={c} /></div>}
    <div className="of-top"><Switches lines={["PRESIDENT"]} cols={75} /></div>
    <div className="of-foot"><Big room={86} max={16.5}>{c.call}</Big><About c={c} /></div>
    <Band c={c} />
  </>
}
/** The Vice President: the same panel in two lines, and the lines of the globe behind her, in dots. */
function Vice({ c }: { c: Crew }) {
  const d: ReactNode[] = [], put = (x: number, y: number, s: number) => d.push(<circle key={d.length} cx={x.toFixed(2)} cy={y.toFixed(2)} r={s} />)
  for (let i = 0; i < 96; i++) { const a = (i / 96) * Math.PI * 2; put(Math.cos(a) * 45, Math.sin(a) * 45, 0.95) }
  for (const m of [-0.86, -0.5, 0, 0.5, 0.86]) for (let i = -21; i <= 21; i++) { const v = (i / 22) * Math.PI / 2; put(Math.cos(v) * 45 * m, Math.sin(v) * 45, 0.7) }
  for (const v of [-0.62, 0, 0.62]) { const w = Math.cos(v) * 45, n = Math.round(w / 2.3); for (let i = -n; i <= n; i++) put((i / n) * w, Math.sin(v) * 45, 0.7) }
  return <>
    <div className="of-top"><Switches lines={["VICE", "PRESIDENT"]} cols={75} /></div>
    <div className="of-face"><svg className="burst" viewBox="-50 -52 100 100" aria-hidden="true">{d}</svg><Face g={c} /></div>
    <div className="of-foot"><Big room={86} max={17}>{c.call}</Big><About c={c} /></div>
    <Band c={c} />
  </>
}
/** The Treasurer: a coin with a milled edge. */
function Treasurer({ c }: { c: Crew }) {
  return <>
    <svg className="coin" viewBox="-50 -50 100 100" aria-hidden="true">
      <circle r="49.4" className="c-rim" />{Array.from({ length: 120 }, (_, i) => <rect key={i} x="-.55" y="-49.4" width="1.1" height="3.4" transform={`rotate(${i * 3})`} className="c-mill" />)}
      <circle r="45.2" className="c-field" /><circle r="33.2" className="c-in" />
      <defs><path id="coin-a" d="M0 36.6A36.6 36.6 0 1 1 .01 36.6" /><path id="coin-b" d="M0 -41.6A41.6 41.6 0 1 0 .01 -41.6" /></defs>
      <text textAnchor="middle"><textPath href="#coin-a" startOffset="50%">TREASURER</textPath></text>
      <text textAnchor="middle" className="c-low"><textPath href="#coin-b" startOffset="50%">REPRESENT, DON’T RELOCATE</textPath></text>
      {[-1, 1].map((k) => <circle key={k} cx={k * 39.1} cy="-1" r="1.7" className="c-mill" />)}
    </svg>
    <div className="irc-face"><Face g={c} /></div>
    <div className="irc-foot"><Big room={86} max={18}>{c.call}</Big><About c={c} /></div>
    <Band c={c} />
  </>
}
/** The Joint Secretary: two circles that only work together, and she is where they meet. */
function Secretary({ c }: { c: Crew }) {
  const ring = (x: number, r: number, n: number, s: number) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return <circle key={i} cx={(x + Math.cos(a) * r).toFixed(2)} cy={(Math.sin(a) * r).toFixed(2)} r={s} /> })
  return <>
    <svg className="joint" viewBox="-50 -40 100 80" aria-hidden="true">
      <defs><path id="jo-a" d="M-14 27.2A27.2 27.2 0 0 1 -14 -27.2" /><path id="jo-b" d="M14 -27.2A27.2 27.2 0 0 1 14 27.2" /><clipPath id="jo-c"><circle cx="-14" r="36" /></clipPath></defs>
      <circle cx="-14" r="36" fill="#f6d400" /><circle cx="14" r="36" fill="#2236d9" /><circle cx="14" r="36" fill="#0d0d0d" clipPath="url(#jo-c)" />
      <g fill="#0d0d0d">{ring(-14, 34.6, 84, 0.4)}</g><g fill="#f4f5fa">{ring(14, 34.6, 84, 0.4)}</g>
      <text textAnchor="middle" fill="#0d0d0d"><textPath href="#jo-a" startOffset="50%">JOINT</textPath></text>
      <text textAnchor="middle" fill="#f6d400"><textPath href="#jo-b" startOffset="50%">SECRETARY</textPath></text>
      <circle r="24.6" fill="#f4f5fa" />
    </svg>
    <div className="irc-face"><Face g={c} /></div>
    <div className="irc-foot"><Big room={86} max={18}>{c.call}</Big><About c={c} /></div>
    <Band c={c} />
  </>
}
/** External relations: a stamp, already cancelled, on an envelope that has somewhere to be. */
function External({ c }: { c: Crew }) {
  const W = 66, H = 75, n = 13, m = 15, s = (k: number, N: number, L: number) => ((k + 0.5) / N) * L, holes: [number, number][] = []
  for (let i = 0; i < n; i++) holes.push([s(i, n, W), 0], [s(i, n, W), H]); for (let i = 0; i < m; i++) holes.push([0, s(i, m, H)], [W, s(i, m, H)])
  return <>
    <div className="air" aria-hidden="true" />
    <div className="air-in" aria-hidden="true" />
    <div className="stamp-box">
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true"><defs><mask id="perf"><rect width={W} height={H} fill="#fff" />{holes.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.55" fill="#000" />)}</mask></defs><rect width={W} height={H} fill="#fff" mask="url(#perf)" /><rect x="3.4" y="3.4" width={W - 6.8} height={H - 6.8} fill="#f6d400" /></svg>
      <div className="stamp-face"><Face g={c} /></div>
      <p className="st-v">’27</p><p className="st-c">REC</p>
    </div>
    <svg className="postmark" viewBox="-30 -30 104 60" aria-hidden="true" fill="none" stroke="#0d0d0d">
      <defs><path id="pm-a" d="M-18.6 0A18.6 18.6 0 0 1 18.6 0" /><path id="pm-b" d="M-23.6 0A23.6 23.6 0 0 0 23.6 0" /></defs>
      <circle r="27" strokeWidth="1.7" /><circle r="15.6" strokeWidth="1.1" />
      <text textAnchor="middle"><textPath href="#pm-a" startOffset="50%">EXTERNAL</textPath></text><text textAnchor="middle"><textPath href="#pm-b" startOffset="50%">RELATIONS</textPath></text>
      <text textAnchor="middle" y="-2.2" className="pm-1">HEAD</text><text textAnchor="middle" y="6.6" className="pm-2">REC ’27</text>
      {[-13.5, -6.75, 0, 6.75, 13.5].map((y) => <path key={y} strokeWidth="1.5" d={`M${Math.sqrt(27 * 27 - y * y).toFixed(1)} ${y}q5 -4 10 0t10 0t10 0t10 0`} />)}
    </svg>
    <div className="irc-foot"><Big room={82} max={17}>{c.call}</Big><About c={c} /></div>
    <Band c={c} />
  </>
}
const OFFICER = { secretary: Secretary, external: External, president: President, vp: Vice, treasurer: Treasurer }
/** Everyone else on the team: initials thrown on a panel of switches, or the portrait when we have it. */
function Team({ c }: { c: Crew }) {
  const L = layoutLine(initials(c)), W = 18, H = 13, x0 = Math.floor((W - L.cols) / 2), on = (x: number, y: number) => x >= x0 && x < x0 + L.cols && y >= 1 && y < 11 && L.on[(y - 1) * L.cols + x - x0]
  return <>
    <div className="tm-club"><small>{CLUBS[c.club] ? "Volunteer" : "Code. Create. Connect. ’27"}</small><b>{CLUBS[c.club] || "Volunteer"}</b></div>
    {c.photo ? <div className="tm-face"><Face g={c} /></div> : <svg className="tm-panel" viewBox={`0 0 ${W * 4} ${H * 4.4}`} role="img" aria-label={c.name}>{Array.from({ length: W * H }, (_, i) => { const x = i % W, y = (i - x) / W, k = on(x, y); return <g key={i} transform={`translate(${x * 4 + 0.3} ${y * 4.4 + 0.9})`}><rect width="3.4" height="2.5" rx="1.25" fill={k ? "#f6d400" : "#2a2b34"} /><circle cx={k ? 2.15 : 1.25} cy="1.25" r=".88" fill={k ? "#0d0d0d" : "#0d0d0d"} /></g> })}</svg>}
    <div className="tm-foot"><Big room={86} max={18}>{c.call}</Big><About c={c} /><Days c={c} /></div>
  </>
}

/** The core volunteers: the heart of a machine, a ring for every letter of the name, larger than the tag that tries to hold it. */
function Core({ c }: { c: Crew }) {
  const n = Math.max(0, useVault().shared?.core.findIndex((x) => x.id === c.id) ?? 0), k = CORES[n % 3]
  return <div className="co" style={{ "--cb": k.bg, "--cf": k.fg, "--ch": k.hi } as CSSProperties}>
    <div className="co-art"><CoreDisc name={c.name} call={c.call} tone={n} /></div>
    <p className="co-top"><b>Core volunteer</b><span>’27</span></p>
    <div className="co-foot"><Big room={88} max={21}>{c.call}</Big>{c.name !== c.call && <span className="full">{c.name}</span>}<p>Code. Create. Connect.</p></div>
  </div>
}

/** The other side: the same rings, and at the centre a way into the website for whoever is asking. */
export function CoreBack({ c }: { c: Crew }) {
  const n = Math.max(0, useVault().shared?.core.findIndex((x) => x.id === c.id) ?? 0), k = CORES[n % 3]
  return <div className="pass pass-core"><div className="co co-back" style={{ "--cb": k.bg, "--cf": k.fg, "--ch": k.hi } as CSSProperties}>
    <div className="co-art"><CoreDisc name={c.name} call={c.call} tone={n} from={22} to={64} qr="https://shyamvasansathiskumar-ux.github.io/vanakkam27/" /></div>
    <p className="co-top"><b>Please ask {c.call.length > 11 ? "me" : c.call}</b><span>’27</span></p>
    <div className="co-foot"><ul><li>Venues and timings</li><li>Guests and volunteers</li><li>Buses and visits</li><li>Anything urgent</li></ul><p>In an emergency, call 108. If found, please return this tag to the International Relations Office, Rajalakshmi Engineering College, Thandalam, Chennai 602105.</p></div>
  </div></div>
}

/** `bare` leaves the room out: for the picture people save and send around. */
export function Pass({ g, bare, formal }: { g: Person; bare?: boolean; formal?: boolean }) {
  const v = useVault(), room = bare ? null : roomFor(v, g.id)
  if (g.kind === "crew") { const O = g.role && OFFICER[g.role]; return O ? <div className={cx("pass", "pass-" + g.role)}><O c={g} /></div> : g.club === "core" ? <div className="pass pass-core"><Core c={g} /></div> : g.club === "irc" ? <div className="pass pass-irc"><Irc c={g} /></div> : <div className="pass pass-tm"><Team c={g} /></div> }
  const F = FRONT[g.t]
  return <div className={cx("pass", "pass-" + g.t)}><F g={g} formal={formal} /><p className="pass-tag">{room ? <span className="key">{room.no}{room.floor && ", " + room.floor}</span> : <span>Code. Create. Connect. ’27</span>}<span>{track(g.t).short}</span></p></div>
}
/** A pass nobody has opened: only its workshop shows. */
export const Shut = ({ t }: { t: TrackId }) => <div className="pass pass-shut" data-t={t}><Pixels art={t} /><b>{track(t).short}</b><p><span className="sw" aria-hidden="true"><i /></span>Opens with its own code</p></div>
