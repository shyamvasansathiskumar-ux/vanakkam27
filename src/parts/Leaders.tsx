import { useEffect, useRef } from "react"
import { clamp01, damp, rand, still } from "../lib/util"

// The people who run the college, printed in the same dots as Aadhi. A portrait in src/assets/leaders is used as soon as
// it is there; until then the dots spell the initials. Titles as the college used them at its own events in 2026.
const FILES = import.meta.glob("../assets/leaders/*.{jpg,jpeg,png,webp}", { eager: true, query: "?inline", import: "default" }) as Record<string, string>
const LEADERS = [
  { id: "chairperson", name: "Dr. Thangam Meganathan", ini: "TM", role: "Chairperson, Rajalakshmi Institutions", say: "She heads the family of institutions this college belongs to. The college itself opened in 1997." },
  { id: "vice-chairman", name: "Mr. Abhay Meganathan", ini: "AM", role: "Vice Chairman", say: "In June 2026 he helped open the college’s second campus, inside a working business park in the south of the city." },
  { id: "principal", name: "Dr. S. N. Murugesan", ini: "SM", role: "Principal", say: "A mechanical engineer by training. The college your timetable happens in is his to run." },
]
const W = 300, H = 375, STEP = 5.2

function Dots({ id, ini, name }: { id: string; ini: string; name: string }) {
  const cv = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = cv.current!, g = c.getContext("2d")!, d = Math.min(devicePixelRatio || 1, 2); c.width = W * d; c.height = H * d
    let P: { x: number; y: number; r: number; a: number; b: number; k: number }[] = [], raf = 0, on = false, p = still() ? 1 : 0, last = performance.now(), mx = -999, my = -999, warm = 0
    const read = (img: CanvasImageSource | null, iw = 0, ih = 0) => {
      const q = document.createElement("canvas"); q.width = W; q.height = H; const x = q.getContext("2d", { willReadFrequently: true })!
      x.fillStyle = "#fff"; x.fillRect(0, 0, W, H)
      if (img) { const s = Math.max(W / iw, H / ih); x.filter = "grayscale(1) contrast(1.15)"; x.drawImage(img, (W - iw * s) / 2, (H - ih * s) * 0.2, iw * s, ih * s) }
      else {
        const o = x.createRadialGradient(W * 0.4, H * 0.3, 10, W * 0.5, H * 0.52, H * 0.62); o.addColorStop(0, "#f4f4f4"); o.addColorStop(0.75, "#c9c9c9"); o.addColorStop(1, "#8d8d8d"); x.fillStyle = o; x.fillRect(0, 0, W, H)
        x.font = `800 ${W * 0.6}px Anek, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; const t = x.createLinearGradient(0, H * 0.3, 0, H * 0.72); t.addColorStop(0, "#3a3a3a"); t.addColorStop(1, "#000"); x.fillStyle = t; x.letterSpacing = "-10px"; x.fillText(ini, W / 2 - 5, H * 0.54)
      }
      const D = x.getImageData(0, 0, W, H).data; P = []
      for (let j = 0, y = STEP / 2; y < H; y += STEP * 0.866, j++) for (let u = STEP / 2 + (j % 2) * STEP * 0.5; u < W; u += STEP) { const k = ((y | 0) * W + (u | 0)) * 4, v = 1 - D[k] / 255, n = P.length; if (v > 0.03) P.push({ x: u, y, r: Math.sqrt(v) * STEP * 0.56, a: rand(n + 1), b: rand(n + 0.5), k: rand(n + 9) }) }
      paint()
    }
    const paint = () => {
      g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); g.fillStyle = "#0d0d0d"; g.beginPath()
      for (const o of P) {
        const t = clamp01((p * 1.5 - o.k * 0.5)), e = 1 - Math.pow(1 - t, 3); if (e <= 0.01) continue
        let x = o.x + (o.a - 0.5) * 260 * (1 - e), y = o.y + ((o.b - 0.5) * 220 + 90) * (1 - e), r = o.r * (0.35 + 0.65 * e)
        if (warm > 0.01) { const dx = x - mx, dy = y - my, l = Math.hypot(dx, dy) + 0.01, f = warm * Math.exp(-(l * l) / 1500) * 15; x += (dx / l) * f; y += (dy / l) * f; r *= 1 + f * 0.02 }
        g.moveTo(x + r, y); g.arc(x, y, r, 0, 6.2832)
      }
      g.fill()
    }
    const f = (n: number) => {
      raf = requestAnimationFrame(f); const dt = Math.min(0.05, (n - last) / 1000); last = n
      if (!on) return
      const b = c.getBoundingClientRect(), to = Math.max(p, still() ? 1 : clamp01((innerHeight * 0.96 - b.top) / (innerHeight * 0.55))), q = damp(p, to, dt, 0.22), was = warm
      warm = damp(warm, mx > -900 ? 1 : 0, dt, 0.16)
      if (Math.abs(q - p) < 0.0004 && warm < 0.01 && was < 0.01) { if (to === 1 && p < 1) { p = 1; paint() } return }
      p = q; paint()
    }
    const mv = (e: PointerEvent) => { const b = c.getBoundingClientRect(); mx = ((e.clientX - b.left) / b.width) * W; my = ((e.clientY - b.top) / b.height) * H }, out = () => { mx = -999 }
    c.addEventListener("pointermove", mv); c.addEventListener("pointerleave", out)
    const io = new IntersectionObserver((x) => { on = x[0].isIntersecting; last = performance.now() }); io.observe(c)
    const file = Object.entries(FILES).find(([k]) => k.includes("/" + id + "."))?.[1]
    if (file) { const im = new Image(); im.onload = () => read(im, im.naturalWidth, im.naturalHeight); im.onerror = () => read(null); im.src = file } else document.fonts.ready.then(() => read(null))
    raf = requestAnimationFrame(f)
    return () => { cancelAnimationFrame(raf); io.disconnect(); c.removeEventListener("pointermove", mv); c.removeEventListener("pointerleave", out) }
  }, [])
  return <canvas ref={cv} role="img" aria-label={name} />
}

export function Leaders() {
  return (
    <section className="leaders" data-tone="yellow">
      <h2 className="h">The people whose guests you are</h2>
      <ul>{LEADERS.map((x) => <li key={x.id}><Dots id={x.id} ini={x.ini} name={x.name} /><h3>{x.name}</h3><p className="l-role">{x.role}</p><p>{x.say}</p></li>)}</ul>
    </section>
  )
}
