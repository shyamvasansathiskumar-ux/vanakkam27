import { useLayoutEffect, useRef } from "react"
import { find } from "../lib/store"
import { clamp01, damp, easeInOut3, still } from "../lib/util"

// The field of switches, after the switchboard-folio template (MIT, Kedhareswer Naidu).
export const G: Record<string, string[]> = {
  C: ["..#####", ".######", "###....", "##.....", "##.....", "##.....", "##.....", "##.....", "###....", ".######", "..#####"],
  H: ["##...##", "##...##", "##...##", "##...##", "#######", "#######", "##...##", "##...##", "##...##", "##...##", "##...##"],
  E: ["#######", "#######", "##.....", "##.....", "######.", "######.", "##.....", "##.....", "##.....", "#######", "#######"],
  N: ["##...##", "###..##", "###..##", "####.##", "####.##", "##.####", "##.####", "##..###", "##..###", "##...##", "##...##"],
  A: ["..###..", ".#####.", "###.###", "##...##", "##...##", "#######", "#######", "##...##", "##...##", "##...##", "##...##"],
  I: ["#######", "#######", "..###..", "..###..", "..###..", "..###..", "..###..", "..###..", "..###..", "#######", "#######"],
  R: ["######.", "#######", "##...##", "##...##", "#######", "######.", "##.##..", "##..##.", "##..##.", "##...##", "##...##"],
  B: ["######.", "#######", "##...##", "##...##", "######.", "######.", "##...##", "##...##", "##...##", "#######", "######."],
  D: ["#####..", "######.", "##..###", "##...##", "##...##", "##...##", "##...##", "##...##", "##..###", "######.", "#####.."],
  F: ["#######", "#######", "##.....", "##.....", "######.", "######.", "##.....", "##.....", "##.....", "##.....", "##....."],
  G: ["..#####", ".######", "###....", "##.....", "##.....", "##.####", "##.####", "##...##", "###..##", ".######", "..#####"],
  J: ["..#####", "..#####", ".....##", ".....##", ".....##", ".....##", ".....##", "##...##", "##...##", "#######", ".#####."],
  K: ["##...##", "##..###", "##.###.", "#####..", "####...", "####...", "#####..", "##.###.", "##..###", "##...##", "##...##"],
  L: ["##.....", "##.....", "##.....", "##.....", "##.....", "##.....", "##.....", "##.....", "##.....", "#######", "#######"],
  M: ["##...##", "###.###", "#######", "#######", "##.#.##", "##.#.##", "##...##", "##...##", "##...##", "##...##", "##...##"],
  O: [".#####.", "#######", "##...##", "##...##", "##...##", "##...##", "##...##", "##...##", "##...##", "#######", ".#####."],
  P: ["######.", "#######", "##...##", "##...##", "##...##", "#######", "######.", "##.....", "##.....", "##.....", "##....."],
  Q: [".#####.", "#######", "##...##", "##...##", "##...##", "##...##", "##...##", "##.#.##", "##..###", "#######", ".####.#"],
  S: [".######", "#######", "##.....", "##.....", "######.", ".######", ".....##", ".....##", ".....##", "#######", "######."],
  T: ["#######", "#######", "..###..", "..###..", "..###..", "..###..", "..###..", "..###..", "..###..", "..###..", "..###.."],
  U: ["##...##", "##...##", "##...##", "##...##", "##...##", "##...##", "##...##", "##...##", "##...##", "#######", ".#####."],
  V: ["##...##", "##...##", "##...##", "##...##", "##...##", "##...##", "##...##", "###.###", ".#####.", "..###..", "...#..."],
  X: ["##...##", "##...##", "###.###", ".#####.", "..###..", "..###..", "..###..", ".#####.", "###.###", "##...##", "##...##"],
  Y: ["##...##", "##...##", "###.###", ".#####.", "..###..", "..###..", "..###..", "..###..", "..###..", "..###..", "..###.."],
  Z: ["#######", "#######", "....###", "...###.", "...###.", "..###..", "..###..", ".###...", "###....", "#######", "#######"],
  W: ["##...##", "##...##", "##...##", "##...##", "##...##", "##.#.##", "##.#.##", "#######", "#######", "###.###", "##...##"],
}
const GW = 7, GH = 11, N = 40
const mix = (a: number[], b: number[], t: number) => "rgb(" + a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",") + ")"
const TR = Array.from({ length: N + 1 }, (_, i) => mix([27, 43, 184], [246, 212, 0], i / N))
const KN = Array.from({ length: N + 1 }, (_, i) => mix([122, 139, 246], [13, 13, 13], i / N))

export function Board({ word, count }: { word: string; count?: (n: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const cv = ref.current!, host = cv.parentElement!, ctx = cv.getContext("2d")!, quiet = still()
    let cols = 0, rows = 0, p = 20, ox = 0, oy = 0, dpr = 1, n = 0, W = 0, H = 0
    let on = new Uint8Array(0), from = new Float32Array(0), at = new Float32Array(0), lean = new Float32Array(0), was = new Float32Array(0), mute = new Uint8Array(0)
    let raf = 0, last = 0, clock = 0, wave = -1, vis = false, flips = 0
    const ptr = { x: -1e4, y: -1e4, on: false }
    let stroke: { m: number; x: number; y: number } | null = null
    const layout = () => {
      W = host.clientWidth; H = host.clientHeight; dpr = Math.min(2, devicePixelRatio || 1)
      const L = [...word], per = W < 620 && L.length > 4 ? Math.ceil(L.length / 2) : L.length, lines = [L.slice(0, per), L.slice(per)].filter((x) => x.length)
      const ww = per * (GW + 1) - 1, wh = lines.length * (GH + 2) - 2, hr = host.getBoundingClientRect()
      const q = [...host.querySelectorAll<HTMLElement>("[data-quiet]")].map((el) => { const r = el.getBoundingClientRect(); return { x: r.left - hr.left, y: r.top - hr.top, w: r.width, h: r.height } })
      const lo = Math.min(H, ...q.map((r) => r.y))
      p = Math.max(5, Math.floor(Math.min((W * 0.9) / ww, (lo * 0.72) / wh, 34) * dpr) / dpr)
      cols = Math.floor(W / p); ox = (W - cols * p) / 2
      const top = Math.max(p * 3, (lo - wh * p) * 0.56), r0 = Math.ceil(top / p)
      oy = top - r0 * p; rows = Math.ceil((H - oy) / p); n = cols * rows
      on = new Uint8Array(n); from = new Float32Array(n); at = new Float32Array(n).fill(-9); lean = new Float32Array(n); was = new Float32Array(n).fill(-9); mute = new Uint8Array(n)
      for (let i = 0; i < n; i++) { const c = i % cols, x = ox + c * p, y = oy + ((i - c) / cols) * p; if (y < 0 || y + p > H + 1 || q.some((r) => x + p > r.x - p && x < r.x + r.w + p && y + p > r.y - p * 0.8 && y < r.y + r.h + p * 0.8)) mute[i] = 1 }
      const c0 = Math.floor((cols - ww) / 2)
      lines.forEach((l, li) => { const s = Math.floor((ww - (l.length * (GW + 1) - 1)) / 2); l.forEach((ch, k) => G[ch]?.forEach((row, y) => { for (let x = 0; x < GW; x++) if (row[x] === "#") { const i = (r0 + li * (GH + 2) + y) * cols + c0 + s + k * (GW + 1) + x; if (i >= 0 && i < n && !mute[i]) { on[i] = 1; if (wave < 0) at[i] = 1e6 } } })) })
      cv.width = W * dpr; cv.height = H * dpr
    }
    const pos = (i: number) => { const t = clock - at[i], b = t <= 0 ? from[i] : from[i] + (on[i] - from[i]) * (quiet ? 1 : easeInOut3(clamp01(t / 0.34))); return clamp01(b + lean[i] * (on[i] ? -0.42 : 0.42)) }
    const cell = (i: number, v: number, a: number) => {
      const c = i % cols, P = p * dpr, x0 = Math.round((ox + c * p) * dpr), y0 = Math.round((oy + ((i - c) / cols) * p) * dpr)
      ctx.clearRect(x0, y0, Math.ceil(P), Math.ceil(P))
      if (a <= 0) return
      ctx.globalAlpha = a
      const w = Math.max(4, Math.round(P * 0.76)), h = Math.max(3, Math.round(P * 0.44)), tx = x0 + Math.round((P - w) / 2), ty = y0 + Math.round((P - h) / 2), r = h / 2, k = Math.round(v * N)
      ctx.fillStyle = TR[k]; ctx.beginPath(); ctx.roundRect(tx, ty, w, h, r); ctx.fill()
      ctx.fillStyle = KN[k]; ctx.beginPath(); ctx.arc(tx + r + (w - h) * v, ty + r, r - Math.max(1, h * 0.13), 0, 7); ctx.fill()
      ctx.globalAlpha = 1
    }
    const idx = (x: number, y: number) => { const c = Math.floor((x - ox) / p), r = Math.floor((y - oy) / p); if (c < 0 || r < 0 || c >= cols || r >= rows) return -1; const i = r * cols + c; return mute[i] ? -1 : i }
    const flip = (i: number, to: number) => {
      if (i < 0 || on[i] === to) return
      from[i] = pos(i); lean[i] = 0; on[i] = to; at[i] = clock; flips++; count?.(flips)
      if (flips === 90 && word === "CREW") find("board")
    }
    const local = (e: PointerEvent) => { const b = host.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top] as const }
    const move = (e: PointerEvent) => {
      const [x, y] = local(e); ptr.x = x; ptr.y = y; ptr.on = e.pointerType !== "touch"
      if (!stroke) return
      const s = Math.max(1, Math.ceil(Math.hypot(x - stroke.x, y - stroke.y) / (p * 0.4)))
      for (let k = 1; k <= s; k++) flip(idx(stroke.x + ((x - stroke.x) * k) / s, stroke.y + ((y - stroke.y) * k) / s), stroke.m)
      stroke.x = x; stroke.y = y
    }
    const down = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("a,button,[data-quiet]") || e.button > 0) return
      const [x, y] = local(e), i = idx(x, y)
      if (i < 0) return
      const m = on[i] ? 0 : 1
      stroke = { m, x, y }; flip(i, m)
      if (e.pointerType === "touch") { for (const j of [i - 1, i + 1, i - cols, i + cols]) if (j >= 0 && j < n && Math.abs((j % cols) - (i % cols)) <= 1 && !mute[j]) flip(j, m); return }
      try { host.setPointerCapture(e.pointerId) } catch { /* fine */ }
      e.preventDefault()
    }
    const up = () => { stroke = null }, out = () => { ptr.on = false }
    const frame = (nw: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.max(0, Math.min(0.05, (nw - last) / 1000)); last = nw
      if (!vis || !n) return
      clock += dt
      if (wave < 0) { wave = clock; for (let i = 0; i < n; i++) if (at[i] > 1e5) { const c = i % cols; at[i] = quiet ? -9 : wave + 0.35 + (c / cols) * 1.05 + (((i - c) / cols) % 13) * 0.012 } }
      const R = p * 3.4, front = quiet ? -1 : ((clock % 9) - 3) / 2.6
      for (let i = 0; i < n; i++) {
        if (mute[i]) continue
        const c = i % cols, r = (i - c) / cols
        let to = 0
        if (!quiet) {
          if (ptr.on && !stroke) { const dx = ox + (c + 0.5) * p - ptr.x, dy = oy + (r + 0.5) * p - ptr.y, d = Math.sqrt(dx * dx + dy * dy) / R; if (d < 1) to = (1 - d) * (1 - d) }
          if (front >= 0 && front < 1.2) { const u = Math.abs((c + r) / (cols + rows) - front); if (u < 0.06) to = Math.max(to, 0.32 * (1 - u / 0.06)) }
        }
        lean[i] = to > 0 || lean[i] > 0.001 ? damp(lean[i], to, dt, 0.16) : 0
        const v = pos(i), a = quiet ? 1 : clamp01((clock - wave - ((c + r) / (cols + rows)) * 0.55) / 0.22)
        if (Math.abs(v + a * 2 - was[i]) > 0.006) { was[i] = v + a * 2; cell(i, v, a) }
      }
    }
    layout()
    const ro = new ResizeObserver(() => { if (host.clientWidth !== W || Math.abs(host.clientHeight - H) > 90) layout() }); ro.observe(host)
    document.fonts?.ready.then(() => { if (wave < 0) layout() })
    const io = new IntersectionObserver((e) => { vis = e[0].intersectionRatio > 0.12 }, { threshold: [0, 0.12, 0.3] }); io.observe(host)
    host.addEventListener("pointermove", move); host.addEventListener("pointerdown", down); host.addEventListener("pointerup", up); host.addEventListener("pointercancel", up); host.addEventListener("pointerleave", out)
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); host.removeEventListener("pointermove", move); host.removeEventListener("pointerdown", down); host.removeEventListener("pointerup", up); host.removeEventListener("pointercancel", up); host.removeEventListener("pointerleave", out) }
  }, [word])
  return <canvas ref={ref} className="board" aria-hidden="true" />
}
