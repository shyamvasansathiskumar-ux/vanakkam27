// A guest's own kolam, drawn as one line from the letters of the name (lib/name.ts).
import { toBlob } from "html-to-image"
import { CSSProperties, useLayoutEffect, useMemo, useRef, useState } from "react"
import { bare, nameKolam } from "../lib/name"
import { still } from "../lib/util"
import { Guest } from "../lib/vault"

/** Draws itself once, dots first, then the line. */
export function NameKolam({ name, seconds = 7, label = true }: { name: string; seconds?: number; label?: boolean }) {
  const k = useMemo(() => nameKolam(name), [name]), line = useRef<SVGPathElement>(null)
  const box = useMemo(() => { const xs = k.dots.map((d) => Math.abs(d[0])), m = Math.max(...xs) + 62; return `${-m} -462 ${m * 2} 924` }, [k])
  useLayoutEffect(() => {
    const p = line.current!; if (still() || !seconds) return
    const n = p.getTotalLength(); p.style.strokeDasharray = `${n} ${n}`
    const a = p.animate([{ strokeDashoffset: n }, { strokeDashoffset: 0 }], { duration: seconds * 1000, delay: 700, easing: "cubic-bezier(.45,.05,.4,1)", fill: "both" })
    a.onfinish = () => { p.style.strokeDasharray = ""; a.cancel() }
    return () => a.cancel()
  }, [k, seconds])
  return <svg className="nk" viewBox={box} role={label ? "img" : undefined} aria-hidden={!label || undefined} aria-label={label ? "A kolam drawn as one line from the letters of " + name : undefined}>
    {k.dots.map((d, i) => <circle key={i} className="nk-dot" cx={d[0]} cy={d[1]} r="11" style={{ "--i": i } as CSSProperties} />)}
    <path ref={line} className="nk-line" d={k.d} />
  </svg>
}

/** The present on a guest's own page. */
export function Gift({ me }: { me: Guest }) {
  const card = useRef<HTMLDivElement>(null), [busy, setBusy] = useState("")
  const save = async () => {
    setBusy("Making the picture")
    try {
      const b = await toBlob(card.current!, { pixelRatio: 3, backgroundColor: "#f6d400" }); if (!b) throw 0
      const f = new File([b], `Kolam of ${me.name}.png`, { type: "image/png" })
      if (navigator.canShare?.({ files: [f] }) && matchMedia("(pointer: coarse)").matches) await navigator.share({ files: [f] })
      else { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000) }
      setBusy("Picture ready")
    } catch (e) { setBusy((e as Error)?.name === "AbortError" ? "" : "That did not work in this browser. A screenshot will do.") }
  }
  return <section className="gift" data-tone="yellow">
    <div className="gift-say"><h2 className="h">We drew you something</h2>
      <p>In this part of India, people draw a kolam at the door each morning to welcome whoever comes. This one was drawn from the {bare(me.name).length} letters of your name: they choose the shape, and where the line crosses and turns. It is a single line with no beginning and no end, and nobody else has it.</p>
      <button type="button" className="btn" onClick={save}>Save the picture</button><span className="gift-busy" role="status">{busy}</span></div>
    <div className="gift-card" ref={card}><NameKolam name={me.name} seconds={9} /><p><b>{me.name}</b>One line, drawn from this name. Chennai, December 2026.</p></div>
  </section>
}
