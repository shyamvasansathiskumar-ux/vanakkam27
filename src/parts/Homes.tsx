import { useEffect, useState } from "react"
import { UNIS, uniOf } from "../data/places"
import { cx } from "../lib/util"
import { useVault } from "../lib/vault"

const CITY = Object.values(UNIS)
/** Minutes past midnight in a time zone, and how far that is from Chennai. */
function clock(tz: string) {
  const at = (z: string) => { const p = new Intl.DateTimeFormat("en-GB", { timeZone: z, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()), g = (t: string) => p.find((x) => x.type === t)!.value; return { m: +g("hour") * 60 + +g("minute"), d: g("weekday") } }
  const a = at(tz), c = at("Asia/Kolkata"); let gap = a.m - c.m
  if (gap > 720) gap -= 1440; if (gap < -780) gap += 1440
  return { min: a.m, day: a.d, same: a.d === c.d, gap }
}
const hm = (m: number) => { const x = ((m % 1440) + 1440) % 1440, h = Math.floor(x / 60), k = x % 60; return `${h % 12 || 12}${k ? ":" + String(k).padStart(2, "0") : ""} ${h < 12 ? "am" : "pm"}` }
const span = (g: number) => { const a = Math.abs(g), h = Math.floor(a / 60), m = a % 60; return (h ? `${h} h` : "") + (m ? `${h ? " " : ""}${m} min` : "") }

/** A clock face made of dots: sixty round the edge, and hands you could count. */
function Dial({ min }: { min: number }) {
  const night = min < 360 || min >= 1080, dots: [number, number, number][] = [], at = (a: number, r: number, s: number) => dots.push([Math.sin(a) * r, -Math.cos(a) * r, s]), h = (min / 720) * Math.PI * 2, m = ((min % 60) / 60) * Math.PI * 2
  for (let i = 0; i < 60; i++) at((i / 60) * Math.PI * 2, 44, i % 5 ? 0.9 : 2.1)
  for (let r = 0; r < 24; r += 4.4) at(h, r, 2.5)
  for (let r = 0; r < 37; r += 4.4) at(m, r, 1.7)
  return <svg viewBox="-50 -50 100 100" className={cx("dial-dots", night && "is-night")} aria-hidden="true"><circle r="49" className="face-bg" />{dots.map(([x, y, s], i) => <circle key={i} cx={x.toFixed(2)} cy={y.toFixed(2)} r={s} />)}</svg>
}

/** What time it is at home, for nine cities, and when to ring. */
export function Homes() {
  const { me } = useVault(), [, tick] = useState(0), mine = me?.kind === "guest" ? CITY.findIndex((u) => u === uniOf(me)) : -1, [pick, setPick] = useState(-1), i = pick >= 0 ? pick : mine >= 0 ? mine : 0
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 10000); return () => clearInterval(t) }, [])
  const u = CITY[i], c = clock(u.tz), up = c.min >= 480 && c.min < 1320
  return (
    <section className="homes" data-tone="lav">
      <div className="ho-top">
        <h2 className="h">What time is it at home?</h2>
        <div aria-live="polite">
          <p><b>{hm(c.min)} in {u.city}</b>{c.same ? "" : ", " + (c.gap < 0 ? "yesterday" : "tomorrow")}. {c.gap === 0 ? "The same as here." : `${span(c.gap)} ${c.gap < 0 ? "behind" : "ahead of"} Chennai.`}</p>
          <p>{up ? "They are up. Ring them." : "They are probably asleep. Let them be."} From Chennai, a good time to call is between {hm(480 - c.gap)} and {hm(1320 - c.gap)}.</p>
        </div>
      </div>
      <ul>{CITY.map((x, k) => { const t = clock(x.tz); return <li key={x.name}><button type="button" aria-pressed={k === i} onClick={() => setPick(k)}><Dial min={t.min} /><b>{x.city}</b><span>{hm(t.min)}</span></button></li> })}</ul>
    </section>
  )
}
