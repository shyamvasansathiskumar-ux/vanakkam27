import { useEffect, useMemo, useRef, useState } from "react"
import { MEALS, OFFICE, chennai } from "../data/programme"
import { DONTS, DOS } from "../data/rules"
import { layoutLine } from "../lib/pixel"
import { trip } from "../lib/store"
import { cx, rand } from "../lib/util"
import { useVault } from "../lib/vault"
import { Foot } from "../parts/Foot"
import { CheckInButton, Link, useNav } from "../parts/Shell"

/** Stars behind the heading. They show in the night colours. */
function Ceiling({ dark }: { dark: boolean }) {
  const s = useMemo(() => {
    const o: { x: number; y: number; r: number; a: number; d: number }[] = []
    ;["GOOD", "NIGHT"].forEach((w, li) => { const L = layoutLine(w); for (let y = 0; y < 10; y++) for (let x = 0; x < L.cols; x++) if (L.on[y * L.cols + x]) { const k = o.length; o.push({ x: 68 + (x - L.cols / 2) * 1.45 + (rand(k) - 0.5) * 0.4, y: 9 + li * 18 + y * 1.45 + (rand(k + 40) - 0.5) * 0.4, r: 0.62 + rand(k + 9) * 0.26, a: rand(k + 3) * 72, d: rand(k + 5) }) } })
    for (let i = 0; i < 46; i++) o.push({ x: rand(i + 300) * 100, y: rand(i + 400) * 56, r: 0.22 + rand(i + 500) * 0.34, a: rand(i) * 72, d: rand(i + 77) })
    return o.filter((p) => p.x > 46 || p.y < 34)
  }, [])
  const star = (r: number) => Array.from({ length: 10 }, (_, i) => { const q = i % 2 ? r * 0.45 : r, t = (i * Math.PI) / 5 - Math.PI / 2; return (q * Math.cos(t)).toFixed(2) + "," + (q * Math.sin(t)).toFixed(2) }).join(" ")
  return <svg className="ceiling" viewBox={innerWidth < 760 ? "43 -4 50 108" : "0 0 100 56"} preserveAspectRatio={innerWidth < 760 ? "xMidYMin slice" : "xMaxYMin slice"} aria-hidden="true">{s.map((p, i) => <polygon key={i} points={star(p.r)} transform={`translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${p.a.toFixed(0)})`} style={{ transitionDelay: dark ? 0.15 + p.d * 0.9 + "s" : "0s" }} />)}</svg>
}

function MealClock() {
  const [n, set] = useState(chennai)
  useEffect(() => { const i = setInterval(() => set(chennai()), 1000); return () => clearInterval(i) }, [])
  const now = MEALS.find((m) => n.min >= m.from && n.min < m.to), next = MEALS.find((m) => m.from > n.min) || MEALS[0], left = (next.from - n.min + 1440) % 1440
  const pt = (min: number, r: number) => { const a = (min / 1440) * Math.PI * 2 + Math.PI / 2; return [100 + Math.cos(a) * r, 100 + Math.sin(a) * r] }
  const arc = (a: number, b: number, r: number) => { const [x1, y1] = pt(a, r), [x2, y2] = pt(b, r); return `M${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}` }
  const [hx, hy] = pt(n.min + n.sec / 60, 78), two = (v: number) => String(v).padStart(2, "0")
  return (
    <section className="meals">
      <div className="dial">
        <svg viewBox="0 0 200 200" role="img" aria-label="A 24-hour clock with the four mealtimes marked">
          {Array.from({ length: 96 }, (_, i) => { const [a, b] = pt(i * 15, 96), [c, d] = pt(i * 15, i % 4 ? 92 : 88); return <line key={i} x1={a} y1={b} x2={c} y2={d} className="tick" /> })}
          {[0, 6, 12, 18].map((q) => { const [x, y] = pt(q * 60, 64); return <text key={q} x={x} y={y + 4} textAnchor="middle">{["midnight", "6 am", "noon", "6 pm"][q / 6]}</text> })}
          {MEALS.map((m) => <path key={m.id} d={arc(m.from, m.to, 88)} className={cx("meal-arc", (now || next) === m && "is-next")} />)}
          <line x1="100" y1="100" x2={hx} y2={hy} className="hand-h" /><circle cx="100" cy="100" r="5" className="hub" />
        </svg>
        <p><b>{two(Math.floor(n.min / 60))}:{two(n.min % 60)}</b> in Chennai</p>
      </div>
      <div>
        <h2 className="h">{now ? `${now.name} is being served` : `${next.name} in ${left >= 60 ? Math.floor(left / 60) + " h " : ""}${left % 60} min`}</h2>
        <p>All four meals are in the Purple Hall, in A Block. Lunch is short, so walk over early.</p>
        <ul className="meal-list">{MEALS.map((m) => <li key={m.id} className={cx(now === m && "is-now")}><b>{m.name}</b><span>{m.says}</span></li>)}</ul>
        <p>Tell the dining team about allergies on your first day. “No spice” is a request. “Allergic to nuts” is an instruction, and we will treat it as one.</p>
        <Link to="map" className="btn">Find the Purple Hall</Link>
      </div>
    </section>
  )
}

const SLIM = "Slim two-pin plugs go straight in. Thick ones with a round body usually do not, so bring one adapter."
const PLUGS: Record<string, { pins: "round" | "flat" | "uk"; type: string; say: string; ok: number }> = {
  Egypt: { pins: "round", type: "C and F", ok: 1, say: SLIM },
  Germany: { pins: "round", type: "C and F", ok: 1, say: "Your phone charger will fit. Your laptop’s thick plug probably will not, so bring one adapter." },
  Kazakhstan: { pins: "round", type: "C and F", ok: 1, say: SLIM },
  Malaysia: { pins: "uk", type: "G", ok: 0, say: "Three flat pins do not fit here, so bring an adapter. The voltage is the same, near enough." },
  Mexico: { pins: "flat", type: "A and B", ok: 0, say: "Two problems: the pins and the voltage. Bring an adapter, and check that every charger says 100–240 V. Leave the hair dryer at home." },
  Poland: { pins: "round", type: "C and E", ok: 1, say: "Slim two-pin plugs go straight in. Thick ones usually do not, so bring one adapter." },
  Thailand: { pins: "flat", type: "A, B, C and O", ok: 0, say: "Flat pins do not fit. Round two-pin ones do. The voltage is fine." },
  Ukraine: { pins: "round", type: "C and F", ok: 1, say: SLIM },
}
function Plugs() {
  const [c, set] = useState("Poland"), p = PLUGS[c]
  const pins = { round: [[34, 8, 53, 4], [34, 8, 89, 4]], flat: [[30, 3.4, 55, 0], [30, 3.4, 91, 0]], uk: [[32, 6, 46, 0], [38, 9, 70, 0], [32, 6, 98, 0]] }[p.pins]
  return (
    <section className="plugs">
      <div>
        <h2 className="h">Will your charger fit?</h2>
        <p>Indian sockets take round pins, types C, D and M, at 230 volts.</p>
        <div className="pick" role="group" aria-label="Where your plug is from">{Object.keys(PLUGS).map((k) => <button key={k} type="button" aria-pressed={k === c} onClick={() => set(k)}>{k}</button>)}</div>
      </div>
      <div className="plug-art" data-ok={p.ok}>
        <svg viewBox="0 0 300 150" aria-hidden="true">
          <g key={c} className="plug"><path d="M-70 75h84" /><rect x="10" y="38" width="66" height="74" rx="16" />{pins.map(([w, h, y, r]) => <rect key={y} x="75" y={y} width={w} height={h} rx={r} />)}</g>
          <g className="socket"><rect x="176" y="15" width="120" height="120" rx="14" /><circle cx="236" cy="46" r="10" /><circle cx="212" cy="90" r="7.5" /><circle cx="260" cy="90" r="7.5" /></g>
        </svg>
        <p aria-live="polite"><b>Type {p.type}.</b> {p.say}</p>
      </div>
    </section>
  )
}

const WORDS: [string, string, string][] = [
  ["வணக்கம்", "Vanakkam", "Hello. Palms together, if you like."],
  ["நன்றி", "Nandri", "Thank you."],
  ["தண்ணி", "Thanni", "Water."],
  ["போதும்", "Podhum", "Enough. Say it early at dinner, or the rice keeps coming."],
  ["காரம் வேண்டாம்", "Kaaram vendaam", "Not spicy, please."],
  ["ரொம்ப நல்லா இருக்கு", "Romba nalla irukku", "It is very good. The cook will remember you."],
  ["எவ்வளவு?", "Evvalavu?", "How much? Then look doubtful."],
  ["அண்ணா, அக்கா", "Anna, Akka", "Elder brother, elder sister. What to call the bus driver, the shopkeeper, and almost everyone else."],
  ["ஆமா, இல்லை", "Aama, Illai", "Yes, no. A sideways tilt of the head usually means yes as well."],
  ["போயிட்டு வரேன்", "Poyittu varen", "Goodbye. It means: I will go, and come back."],
]
function Tamil() {
  const [v, setV] = useState<SpeechSynthesisVoice | null>(null)
  useEffect(() => {
    const s = window.speechSynthesis; if (!s) return
    const f = () => setV(s.getVoices().find((x) => x.lang.toLowerCase().startsWith("ta")) || null)
    f(); s.addEventListener?.("voiceschanged", f); return () => s.removeEventListener?.("voiceschanged", f)
  }, [])
  const speak = (t: string) => { if (!v) return; const u = new SpeechSynthesisUtterance(t); u.voice = v; u.lang = "ta-IN"; u.rate = 0.85; speechSynthesis.cancel(); speechSynthesis.speak(u) }
  return (
    <section className="tamil">
      <h2 className="h">Ten things to say in Tamil</h2>
      <ul>{WORDS.map(([t, r, m]) => <li key={r}><b lang="ta">{t}</b><h3>{r}{v && <button type="button" onClick={() => speak(t)} aria-label={"Hear " + r}>Hear it</button>}</h3><p>{m}</p></li>)}</ul>
    </section>
  )
}

function Wifi() {
  const { shared } = useVault(), [said, setSaid] = useState("")
  const copy = async (k: string, v: string) => { try { await navigator.clipboard.writeText(v); setSaid(k + " copied") } catch { setSaid("Press and hold the text to copy it") } }
  const h = shared?.hostel
  return (
    <section className="wifi">
      <h2 className="h">Wi-Fi</h2>
      {h ? <><dl>{[["Username", h.wifiName], ["Password", h.wifiPassword]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd><button type="button" onClick={() => copy(k, v)}>Copy</button></div>)}</dl><p role="status">{said || "Type them exactly like this. The username is all small letters."}</p></> : <><p>The username and password appear here once you check in.</p><CheckInButton className="btn">Check in</CheckInButton></>}
    </section>
  )
}

/** The campus sheet as switches: do's are on, don'ts are off. Try to turn one the wrong way. */
function Rules() {
  const [no, setNo] = useState(""), t = useRef(0)
  useEffect(() => () => clearTimeout(t.current), [])
  const row = (on: boolean) => (x: string) => <li key={x}><button type="button" className={cx(no === x && "is-no")} onClick={() => { setNo(""); clearTimeout(t.current); requestAnimationFrame(() => setNo(x)); t.current = window.setTimeout(() => setNo(""), 700) }}><span className="sw" data-on={on ? "1" : "0"} aria-hidden="true"><i /></span><span>{x}</span></button></li>
  return (
    <section className="rules">
      <h2 className="h">Leave these on, and those off</h2>
      <p>The campus rules, as switches. They only stay one way.</p>
      <div><div><h3>Do</h3><ul>{DOS.map(row(true))}</ul></div><div><h3>Don’t</h3><ul>{DONTS.map(row(false))}</ul></div></div>
    </section>
  )
}

/** Your own room, for you. The whole list, for the desk. Nothing at all for anyone else. */
function YourRoom() {
  const { me, room, rooms, shared } = useVault(), { go } = useNav()
  if (rooms && shared) {
    const by = new Map<string, { no: string; floor: string; at: string; who: string[] }>()
    for (const g of shared.guests) { const r = rooms[g.id]; if (!r) continue; const k = r.at + r.no + (r.at ? "" : g.id), o = by.get(k) || { ...r, who: [] as string[] }; o.who.push(g.name); by.set(k, o) }
    const list = [...by.values()].sort((a, b) => a.at.localeCompare(b.at) || a.no.localeCompare(b.no, "en", { numeric: true }))
    return (
      <section className="keys">
        <h2 className="h">Everyone’s rooms</h2>
        <p>For the help desk only. Guests see their own room and nobody else’s. Say a room number quietly, and only to the person who sleeps in it.</p>
        {[["boys-hostel", "Men’s hostel"], ["ladies", "Ladies’ hostels"], ["", "Guest rooms"]].map(([at, n]) => <div key={n}><h3>{n}</h3><ul>{list.filter((r) => r.at === at).map((r) => <li key={r.no + r.who[0]}><b>{r.no}</b><span>{r.floor}</span><p>{r.who.join(", ")}</p></li>)}</ul></div>)}
      </section>
    )
  }
  if (me?.kind !== "guest" || !room) return null
  const num = room.no.replace(/^Room /, "")
  return (
    <section className="yours">
      <svg viewBox="0 0 200 280" aria-hidden="true"><rect className="d-wall" x="4" y="4" width="192" height="276" rx="10" /><rect className="d-leaf" x="24" y="24" width="152" height="256" rx="4" /><rect className="d-plate" x="50" y="58" width="100" height="56" rx="8" /><text x="100" y={num.length > 4 ? 94 : 100} textAnchor="middle" style={{ fontSize: num.length > 4 ? 19 : 42 }}>{num}</text><circle className="d-knob" cx="156" cy="164" r="7" /><path className="d-key" d="M156 164v26m-7 0h14v26h-14z" /></svg>
      <div>
        <h2 className="h">{room.no}{room.floor && ", " + room.floor}</h2>
        <p>{room.mates.length ? <>You share with {room.mates.length > 1 ? room.mates.slice(0, -1).join(", ") + " and " + room.mates[room.mates.length - 1] : room.mates[0]}. </> : null}{room.at === "boys-hostel" ? "It is in the men’s hostel, at the south end of the campus." : room.at === "ladies" ? "There is more than one ladies’ hostel here. A volunteer will walk you to the right one on your first day." : "A volunteer will walk you there on your first day."}</p>
        <p>Only you and the help desk can see this. Do not post it, and do not read it out in a crowd.</p>
        {room.at === "boys-hostel" && <button type="button" className="btn" onClick={(e) => { trip.from = "main-gate"; trip.to = "boys-hostel"; go("map", { x: e.clientX || innerWidth / 2, y: e.clientY || innerHeight / 2 }) }}>Walk there from the main gate</button>}
      </div>
    </section>
  )
}

export function Hostel() {
  const [dark, setDark] = useState(false), { shared } = useVault()
  const flip = () => setDark(!dark)
  return (
    <div className="hostel" data-dark={dark ? "" : undefined} data-tone={dark ? "ink" : "paper"}>
      <section className="room">
        <Ceiling dark={dark} />
        <div className="room-copy">
          <h1>{dark ? "Same room, later" : "Your room for the fortnight"}</h1>
          <p>{dark ? "Breakfast is at eight. Nobody will wake you, so set an alarm." : "You live on campus, in the hostel. The men’s and women’s hostels are separate buildings at the south end, a few minutes’ walk from everything on your timetable."}</p>
        </div>
        <button type="button" className="big-sw" role="switch" aria-checked={!dark} aria-label="Day or night colours for this page" onClick={flip}><i /></button>
      </section>
      <YourRoom />
      <MealClock />
      <Wifi />
      <section className="land">
        <h2 className="h">Your first day</h2>
        <dl>
          <div><dt>Show your passport and visa once</dt><dd>The hostel has to report every foreign guest’s stay within 24 hours of arrival. It takes a minute. After that, lock the originals away and carry copies.</dd></div>
          <div><dt>Drink filtered or bottled water</dt><dd>Never from the tap. Take a bottle on every outing.</dd></div>
          <div><dt>Dress for 21 to 30 degrees</dt><dd>Winter in Chennai is a warm day and a mild night, with the odd shower. Cotton, a hat, sleeves for the bus, and shoes that come off easily.</dd></div>
          <div><dt>Lost, or just unsure?</dt><dd>Four volunteers sit at two desks on 28 and 29 December: reception, then registration. After that, ask any volunteer: that is what the tags are for.</dd></div>
        </dl>
      </section>
      <Rules />
      <Plugs />
      <section className="temple">
        <h2 className="h">Three visits with a dress code</h2>
        <ul>
          {(shared?.temples || [["", "St Thomas Mount"], ["", "Kamakshi Amman Temple"], ["", "Santhome Church"], ["", "Kapaleeshwarar Temple"]]).map(([d, n]) => <li key={n}>{d && <b>{d}</b>}<h3>{n}</h3></li>)}
        </ul>
        <p>Cover your shoulders and knees. At the temples, shoes come off before you go in and the camera stays in your bag unless someone tells you otherwise. The innermost shrine is often for Hindus only. The courtyards, the pillars and the evening lamps are for everybody.</p>
      </section>
      <Tamil />
      <section className="help" id="help">
        <h2 className="h">Who to call</h2>
        {shared ? <ul>{shared.contacts.map(([what, who, no]) => <li key={who}><p>{what}</p><b>{who}</b><a href={"tel:" + no.replace(/ /g, "")}>{no}</a></li>)}</ul>
          : <><p>Names and phone numbers are for people who are here.</p><CheckInButton className="btn">Check in to see them</CheckInButton></>}
        <p>You can also ask the volunteer nearest to you, or write to <a href={"mailto:" + OFFICE}>{OFFICE}</a>.</p>
      </section>
      <Foot sign="Sleep well|eat better" />
    </div>
  )
}
