import { useEffect, useRef } from "react"
import { LAND } from "../data/land"
import { clamp01, damp, easeInOut3, still } from "../lib/util"

const R = Math.PI / 180, HERE: [number, number] = [80.2, 13.02]
type V = [number, number, number]
const vec = ([lo, la]: readonly [number, number]): V => [Math.cos(la * R) * Math.sin(lo * R), Math.sin(la * R), Math.cos(la * R) * Math.cos(lo * R)]
const land: V[] = (() => { const b = atob(LAND), o: V[] = []; for (let i = 0; i < b.length; i += 2) o.push(vec([(b.charCodeAt(i) / 255) * 360 - 180, (b.charCodeAt(i + 1) / 255) * 180 - 90])); return o })()
const dotp = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
/** Kilometres from a city to this campus, as a bird with a passport would fly. */
export const kmFrom = (at: readonly [number, number]) => 6371 * Math.acos(Math.min(1, dotp(vec(at), vec(HERE))))

/** The world in dots. It starts over their city and turns with the flight until Chennai is in front. */
export function Globe({ at, km }: { at: readonly [number, number]; km?: (n: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null), tell = useRef(km); tell.current = km
  useEffect(() => {
    const c = ref.current!, g = c.getContext("2d")!, a = vec(at), b = vec(HERE), w = Math.acos(Math.min(1, dotp(a, b))), full = kmFrom(at), quiet = still()
    const on = (t: number, lift = 0): V => { const k = Math.sin((1 - t) * w) / Math.sin(w), m = Math.sin(t * w) / Math.sin(w), h = 1 + lift * Math.sin(Math.PI * t); return [(a[0] * k + b[0] * m) * h, (a[1] * k + b[1] * m) * h, (a[2] * k + b[2] * m) * h] }
    let raf = 0, last = performance.now(), T = quiet ? 9 : 0, W = 1, H = 1, mx = 0, my = 0, ox = 0, oy = 0, said = -1
    const size = () => { const d = Math.min(devicePixelRatio || 1, 2); W = c.clientWidth; H = c.clientHeight; c.width = W * d; c.height = H * d; g.setTransform(d, 0, 0, d, 0, 0) }
    size(); const ro = new ResizeObserver(size); ro.observe(c)
    const mv = (e: PointerEvent) => { const r = c.getBoundingClientRect(); mx = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / innerWidth)); my = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / innerHeight)) }
    addEventListener("pointermove", mv, { passive: true })
    const f = (n: number) => {
      raf = requestAnimationFrame(f); const dt = Math.max(0, Math.min(0.05, (n - last) / 1000)); last = n; T += dt
      const p = easeInOut3(clamp01((T - 0.9) / 2.6)), at0 = on(0.12 + p * 0.62); ox = damp(ox, mx * 0.7, dt, 0.2); oy = damp(oy, my * 0.4, dt, 0.2)
      const lo = Math.atan2(at0[0], at0[2]) + ox, la = Math.asin(Math.max(-1, Math.min(1, at0[1]))) * 0.75 + oy, cl = Math.cos(lo), sl = Math.sin(lo), ca = Math.cos(la), sa = Math.sin(la)
      const Q = Math.min(W, H) * 0.43, X = W / 2, Y = H / 2, turn = (v: V): V => { const x = v[0] * cl - v[2] * sl, z = v[0] * sl + v[2] * cl; return [x, v[1] * ca - z * sa, v[1] * sa + z * ca] }
      g.clearRect(0, 0, W, H); g.fillStyle = "#1a2ab4"; g.beginPath(); g.arc(X, Y, Q * 1.03, 0, 7); g.fill()
      const grow = clamp01(T / 0.8); g.fillStyle = "#8f9cff"
      for (const v of land) { const q = turn(v); if (q[2] < 0.02) continue; const s = Q * 0.0155 * (0.35 + 0.65 * q[2]) * grow; g.beginPath(); g.arc(X + q[0] * Q, Y - q[1] * Q, s, 0, 7); g.fill() }
      const N = 64, put = (v: V, s: number, col: string) => { const q = turn(v), far = Math.hypot(q[0], q[1]); if (q[2] < 0 && far < 1.02) return; g.fillStyle = col; g.beginPath(); g.arc(X + q[0] * Q, Y - q[1] * Q, s, 0, 7); g.fill() }
      const lift = 0.1 + w * 0.12
      for (let i = 0; i <= N; i++) { const t = i / N; if (t > p) break; put(on(t, lift), Q * 0.0115, "#f6d400") }
      put(a, Q * 0.034, "#f4f5fa"); if (!quiet) { const u = (T * 0.7) % 1; for (const [v, k] of [[a, 1 - p], [b, p]] as [V, number][]) { const q = turn(v); if (q[2] > 0 && k > 0.05) { g.globalAlpha = (1 - u) * k; g.strokeStyle = "#f6d400"; g.lineWidth = 2.5; g.beginPath(); g.arc(X + q[0] * Q, Y - q[1] * Q, Q * (0.03 + u * 0.13), 0, 7); g.stroke(); g.globalAlpha = 1 } } }
      if (p < 1) put(on(p, lift), Q * 0.03, "#f6d400"); put(b, Q * 0.04, p >= 1 ? "#f6d400" : "#4d5ee8")
      const k = Math.round((full * p) / 10) * 10; if (k !== said) { said = k; tell.current?.(k) }
    }
    raf = requestAnimationFrame(f); return () => { cancelAnimationFrame(raf); ro.disconnect(); removeEventListener("pointermove", mv) }
  }, [at])
  return <canvas ref={ref} role="img" aria-label="A globe with the flight to Chennai" />
}
