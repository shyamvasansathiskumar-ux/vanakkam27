import { useEffect, useRef, useState } from "react"
import { coarse, still } from "../lib/util"
import { Pixels } from "./Shell"

// Small things from a Chennai street, in the same squares as the headline. Push them, throw them, or tap one for its name.
const ITEMS = [
  { art: "kaapi", x: 7, y: 19, mx: 85, my: 23, name: "Kaapi", say: "Filter coffee. It arrives in two cups, and you pour it from one to the other until you look like you know what you are doing." },
  { art: "auto", x: 22, y: 13, mx: 0, my: 0, name: "Auto", say: "Three wheels, one horn, no reverse gear that anyone has ever seen used." },
  { art: "malli", x: 28, y: 32, mx: 6, my: 29, name: "Malli", say: "Jasmine, sold by the arm’s length and worn in the hair. You will smell it before you see it." },
  { art: "plane", x: 73, y: 14, mx: 0, my: 0, name: "MAA", say: "Chennai, as your luggage tag spells it. The letters are left over from the city’s old name, Madras." },
  { art: "murukku", x: 86, y: 25, mx: 86, my: 44, name: "Murukku", say: "A crunchy spiral of rice flour. The word means twisted. One is never enough." },
  { art: "kite", x: 94, y: 11, mx: 0, my: 0, name: "Kaathadi", say: "A kite, or a paper windmill. The sea breeze on the Marina is very good at both." },
] as const

export function Bits() {
  const box = useRef<HTMLDivElement>(null), [say, setSay] = useState<number | null>(null)
  const small = useRef(innerWidth < 760 || innerWidth / innerHeight < 0.95).current, list = ITEMS.map((x, i) => ({ ...x, i })).filter((x) => !small || x.mx)
  useEffect(() => {
    const el = box.current!, items = [...el.querySelectorAll<HTMLElement>(".bit")], S = items.map((_, i) => ({ x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0, hold: false, ph: i * 1.7, moved: 0 })), quiet = still(), touch = coarse()
    let raf = 0, last = performance.now(), px = -9999, py = -9999, held = -1, hx = 0, hy = 0
    const mv = (e: PointerEvent) => { if (held >= 0) { const s = S[held], dx = e.clientX - px, dy = e.clientY - py; s.vx = dx * 26; s.vy = dy * 26; s.x = e.clientX - hx; s.y = e.clientY - hy; s.moved += Math.abs(dx) + Math.abs(dy) } px = e.clientX; py = e.clientY }
    const dn = (e: PointerEvent) => { const i = items.indexOf((e.target as HTMLElement).closest?.(".bit") as HTMLElement); if (i < 0) return; held = i; S[i].hold = true; S[i].moved = 0; hx = e.clientX - S[i].x; hy = e.clientY - S[i].y; px = e.clientX; py = e.clientY }
    const up = () => { if (held >= 0) { S[held].hold = false; S[held].vr += S[held].vx * 0.4; held = -1 } }
    const click = (e: MouseEvent) => { const i = items.indexOf((e.target as HTMLElement).closest?.(".bit") as HTMLElement); if (i < 0 || S[i].moved > 8) return; S[i].vy -= 420; S[i].vr += 260 }
    el.addEventListener("pointerdown", dn); el.addEventListener("click", click); addEventListener("pointermove", mv, { passive: true }); addEventListener("pointerup", up); addEventListener("pointercancel", up)
    const f = (n: number) => {
      raf = requestAnimationFrame(f)
      const dt = Math.max(0, Math.min(0.03, (n - last) / 1000)); last = n
      if (el.parentElement!.style.visibility === "hidden") return
      items.forEach((it, i) => {
        const s = S[i]
        if (!s.hold) {
          if (!touch && held < 0) { const b = it.getBoundingClientRect(), dx = b.left + b.width / 2 - px, dy = b.top + b.height / 2 - py, d = Math.hypot(dx, dy) + 1; if (d < 130 && d > 30) { const k = (1 - d / 130) * 900; s.vx += (dx / d) * k * dt; s.vy += (dy / d) * k * dt } }
          s.vx += (-34 * s.x - 4.2 * s.vx) * dt; s.vy += (-34 * s.y - 4.2 * s.vy) * dt; s.x += s.vx * dt; s.y += s.vy * dt
        }
        s.vr += (-30 * s.r - 4 * s.vr) * dt; s.r += s.vr * dt
        const t = quiet ? 0 : n / 1000
        it.style.transform = `translate(${s.x.toFixed(1)}px,${(s.y + Math.sin(t * 1.1 + s.ph) * 7).toFixed(1)}px) rotate(${(s.r + Math.sin(t * 0.8 + s.ph) * 5).toFixed(1)}deg)`
      })
    }
    raf = requestAnimationFrame(f)
    return () => { cancelAnimationFrame(raf); el.removeEventListener("pointerdown", dn); el.removeEventListener("click", click); removeEventListener("pointermove", mv); removeEventListener("pointerup", up); removeEventListener("pointercancel", up) }
  }, [])
  useEffect(() => { if (say === null) return; const t = setTimeout(() => setSay(null), 6000); return () => clearTimeout(t) }, [say])
  return (
    <div ref={box} data-small={small ? "" : undefined}>
      {list.map((x) => <button key={x.art} type="button" className="bit" style={{ left: (small ? x.mx : x.x) + "%", top: (small ? x.my : x.y) + "%" }} aria-label={x.name + ". " + x.say} onClick={() => setSay(say === x.i ? null : x.i)}><Pixels art={x.art} /></button>)}
      {say !== null && <p className="bit-say" key={say} role="status"><b>{ITEMS[say].name}</b>{ITEMS[say].say}</p>}
    </div>
  )
}
