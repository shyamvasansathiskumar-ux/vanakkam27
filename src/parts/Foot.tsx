import { useLayoutEffect, useRef } from "react"
import mark from "../assets/irc-mark.png"
import { OFFICE } from "../data/programme"
import { Drop, INK_FRAG, Trail, YELLOW, dry, drawInk, lay, makeGl, releaseGl, uploadTex } from "../lib/ink"
import { clamp01, easeOut3, still } from "../lib/util"
import { Link, usePages } from "./Shell"

/** Black footer. Yellow ink pours in, spreads across the sign-off, and follows the pointer. */
export function Foot({ sign }: { sign: string }) {
  const pages = usePages()
  const foot = useRef<HTMLElement>(null), cv = useRef<HTMLCanvasElement>(null), txt = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => {
    const el = foot.current!, c = cv.current!, g = makeGl(c, INK_FRAG), quiet = still()
    if (!g) return
    const dpr = Math.min(devicePixelRatio || 1, 1.5), trail: Trail = []
    let W = 1, H = 1, raf = 0, vis = false, lx = -1e4, ly = 0
    const paint = () => { // the letters, as a mask: ink turns to chrome where it crosses them
      const o = el.getBoundingClientRect(); W = o.width; H = o.height
      c.width = W * dpr; c.height = H * dpr
      const m = document.createElement("canvas"); m.width = c.width; m.height = c.height
      const x = m.getContext("2d")!, cs = getComputedStyle(txt.current!)
      x.scale(dpr, dpr); x.fillStyle = "#fff"; x.textBaseline = "alphabetic"; x.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
      ;(x as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = cs.letterSpacing
      txt.current!.querySelectorAll<HTMLElement>("span").forEach((s) => { const r = s.getBoundingClientRect(), k = x.measureText(s.textContent!), asc = k.fontBoundingBoxAscent; x.fillText(s.textContent!, r.left - o.left, r.top - o.top + (r.height - asc - k.fontBoundingBoxDescent) / 2 + asc) })
      uploadTex(g, m)
    }
    paint(); document.fonts?.ready.then(paint)
    const ro = new ResizeObserver(paint); ro.observe(el)
    const io = new IntersectionObserver((e) => { vis = e[0].isIntersecting }); io.observe(el)
    const move = (e: PointerEvent) => {
      if (quiet) return
      const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, d = Math.hypot(x - lx, y - ly)
      if (d < 14) return
      const n = lx < -1e3 ? 1 : Math.min(6, Math.ceil(d / 24)), t = performance.now() / 1000
      for (let i = 1; i <= n; i++) lay(trail, lx < -1e3 ? x : lx + ((x - lx) * i) / n, lx < -1e3 ? y : ly + ((y - ly) * i) / n, 24 + Math.min(1, d / 60) * 14, 0.6, t)
      lx = x; ly = y
    }
    const leave = () => { lx = -1e4 }
    el.addEventListener("pointermove", move); el.addEventListener("pointerleave", leave)
    const f = () => {
      raf = requestAnimationFrame(f)
      if (!vis) return
      const t = performance.now() / 1000, tw = quiet ? 0 : t, r = el.getBoundingClientRect(), s = txt.current!.getBoundingClientRect(), drops: Drop[] = []
      const enter = quiet ? 1 : clamp01((innerHeight - r.top) / Math.min(H * 0.9, innerHeight * 0.7)), u = Math.min(1, W / 1100)
      const sx = W * 0.62, py = s.top - r.top + s.height * 0.5, p1 = clamp01(enter / 0.45), p2 = easeOut3(clamp01((enter - 0.3) / 0.7))
      if (p1 > 0 && p2 < 0.85) for (let y = -20, w = (13 + 12 * (1 - p2 / 0.85)) * u; y < p1 * py; y += Math.max(w * 1.2, py / 24)) drops.push({ x: sx + Math.sin(y * 0.02 + tw * 2) * 4, y, r: w })
      if (p2 > 0) { const sp = 30 + p2 * W * 0.46, n = Math.min(36, Math.max(2, Math.ceil((2 * sp) / (34 * Math.max(0.6, u))))); for (let j = 0; j <= n; j++) { const q = j / n, x = sx - sp * 1.18 + q * 2 * sp + Math.sin(tw * 0.3) * 30 * u; drops.push({ x, y: py + (Math.sin(x * 0.008 / u + tw * 0.8) * 13 + (q - 0.5) * 30) * u, r: Math.max((sp * 2 / n) * 0.62, (15 + 16 * Math.sin(Math.PI * q)) * (0.7 + 0.3 * p2) * u) }) } }
      dry(trail, t, 22, drops)
      drawInk(g, dpr, drops, YELLOW, tw)
    }
    raf = requestAnimationFrame(f)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); releaseGl(g) }
  }, [sign])
  return (
    <footer ref={foot} className="foot" data-tone="ink">
      <h2 ref={txt} className="sign">{sign.split("|").map((l) => <span key={l}>{l}</span>)}</h2>
      <canvas ref={cv} aria-hidden="true" />
      <div className="foot-row">
        <div className="foot-who">
          <img src={mark} alt="International Relations Council" width={56} height={56} />
          <p>International Relations Office with the International Relations Council, Rajalakshmi Engineering College, Thandalam, Chennai 602105.</p>
        </div>
        <nav aria-label="Footer">{pages.map((p) => <Link key={p.id} to={p.id}>{p.label}</Link>)}</nav>
        <p><a href={"mailto:" + OFFICE}>Write to the office</a></p>
      </div>
    </footer>
  )
}
