import { FormEvent, useEffect, useRef, useState } from "react"
import mark from "../assets/irc-mark.png"
import { uniOf } from "../data/places"
import { track } from "../data/programme"
import { find } from "../lib/store"
import { unlock, useVault } from "../lib/vault"
import { Board } from "./Board"

const when = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", hour12: true })
/** The name as the board can spell it. */
export const onBoard = (s: string) => s.replace(/^Dr\. /, "").replace(/ł/g, "l").normalize("NFD").replace(/[^a-z]/gi, "").toUpperCase()

/** Ask for the code; then the wall of switches turns over and spells the name of whoever it belongs to. */
export function CheckIn({ code, close, done }: { code: string; close: () => void; done: () => void }) {
  const [v, setV] = useState(code), [st, setSt] = useState<"ask" | "busy" | "no" | "old" | "in">(code ? "busy" : "ask")
  const { me, desk, lead, greet, since, shared } = useVault(), box = useRef<HTMLDivElement>(null), field = useRef<HTMLInputElement>(null)
  const go = async (c: string) => { setSt("busy"); const r = await unlock(c); setSt(r === "ok" ? "in" : r); if (r !== "ok") setTimeout(() => field.current?.select(), 30) }
  useEffect(() => {
    const b = document.activeElement as HTMLElement | null
    document.documentElement.style.overflow = "hidden"
    if (code) go(code); else field.current?.focus()
    return () => { document.documentElement.style.overflow = ""; b?.focus?.() }
  }, [])
  useEffect(() => { if (st === "in") box.current?.focus() }, [st])
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") st === "in" ? leave() : close() }; addEventListener("keydown", k); return () => removeEventListener("keydown", k) })
  const leave = () => { done(); if (me) setTimeout(() => find("stamp"), 900) }
  const submit = (e: FormEvent) => { e.preventDefault(); if (v.trim() && st !== "busy") go(v) }

  if (st === "in" && (me || desk || lead)) {
    const u = me?.kind === "guest" ? uniOf(me) : undefined
    const n = me?.kind === "guest" ? (me.hosts || []).flatMap((id) => shared?.crew.find((c) => c.id === id)?.call || []) : [], team = n.length ? `${n.slice(0, -1).join(", ")}${n.length > 1 ? " and " : ""}${n[n.length - 1]}` : ""
    return (
      <div ref={box} className="in" role="dialog" aria-modal="true" aria-label="You have checked in" tabIndex={-1}>
        <Board word={me ? onBoard(me.call) : lead ? "WELCOME" : "HELLO"} />
        <div className="in-copy" data-quiet>
          <div>
            <h2>{greet ? `Welcome, ${greet.name}.` : lead ? "Your programme is open." : !me ? "The desk is open." : me.kind === "crew" ? `${me.call}, you are on the team.` : `${me.call}, you have checked in.`}</h2>
            <p>{greet && lead ? <>{greet.dept}. This page presents {track(lead).name}: the guests, the venue for each day, and the volunteers assigned to them. Your code opens it on any phone or computer.</> : greet ? <>{greet.dept}. The complete programme is open to you: every guest, volunteer, venue and schedule, and the hostel allocation. We request you to keep the code confidential.</> : lead ? <>{track(lead).name}: your guests, where they are each day, and the volunteers who are with them. It opens with your code on any phone or computer.</> : !me ? "Every pass and every tag, on this device only. Check out when you are done."
              : me.kind === "crew" ? "Thank you, from the International Relations Office and the International Relations Council. Thirty-five people are about to meet Chennai, and you are the first friend they make here."
              : <>{u && <span lang="mul">{u.hello}. </span>}Welcome to Rajalakshmi Engineering College, from all of us at the International Relations Office and the International Relations Council.{team && ` Your ${n.length > 1 ? "volunteers are" : "volunteer is"} ${team}. You can call them from the next page.`}</>}</p>
          </div>
          <div className="in-end">
            <button type="button" className="btn btn-y" onClick={leave}>{lead ? "See my programme" : greet ? "Open the overview" : !me ? "See them all" : me.kind === "crew" ? "See my tag" : "See my pass"}</button>
            <p><img src={mark} alt="" width={40} height={40} />{when.format(new Date(since))}, Chennai time</p>
          </div>
        </div>
      </div>
    )
  }
  return (
    <div className="veil" onPointerDown={(e) => { if (e.target === e.currentTarget) close() }}>
      <div ref={box} className="card ask" role="dialog" aria-modal="true" aria-label="Check in">
        <div className="card-top"><h2>Check in</h2><button type="button" className="pill" onClick={close}>Close</button></div>
        <form onSubmit={submit}>
          <label htmlFor="code">Your code</label>
          <input id="code" ref={field} value={v} onChange={(e) => { setV(e.target.value.toUpperCase()); if (st !== "busy") setSt("ask") }} placeholder="XXXXX-XXXXX" autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false} enterKeyHint="go" aria-invalid={st === "no"} aria-describedby="code-say" />
          <p id="code-say" role="status">{st === "busy" ? "Looking for your name" : st === "no" ? "That code does not open anything. Check it against your card, or ask a volunteer." : st === "old" ? "This browser cannot open the lock. Try the link in Chrome or Safari." : "It is on the card we gave you: ten letters and numbers. It is yours alone, so keep it to yourself."}</p>
          <button type="submit" className="btn" disabled={st === "busy"}>{st === "busy" ? "One moment" : "Open"}</button>
        </form>
      </div>
    </div>
  )
}
