// A kolam made from a name. The letters choose which neighbouring dots the line crosses between and where it turns
// back, always the same on the left and the right, and only choices that end in one single closed line are kept.
// They also choose the shape of the field of dots.
const S = 100
type P = [number, number]
type Field = { dots: P[]; has: (x: number, y: number) => boolean; gates: string[][] }
const id = (x: number, y: number) => (x || 0) + "," + (y || 0)
const upright = (x: number, y: number) => ((x / S) % 1 + 1) % 1 === 0.5 && ((y / S) % 1 + 1) % 1 === 0
// Widths of the first five rows. Neighbouring rows stay close in width, so no field has thin arms.
const SHAPES: number[][] = []
for (const a of [1, 3, 5]) for (const b of [3, 5, 7]) for (const c of [3, 5, 7]) for (const d of [5, 7, 9]) for (const e of [5, 7, 9]) if (b - a < 5 && b >= a && [b - c, c - d, d - e].every((x) => Math.abs(x) < 3) && Math.max(d, e) > 5) SHAPES.push([a, b, c, d, e])

/** Nine rows of dots, the same above and below the middle. */
function field(half: number[]): Field {
  const rows = [...half, ...half.slice(0, -1).reverse()], dots = rows.flatMap((n, r) => Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * S, (r - 4) * S] as P)), at = new Set(dots.map(String)), has = (x: number, y: number) => at.has(id(x, y)), gates: string[][] = []
  for (const [x, y] of dots) for (const [mx, my, ok] of [[x + S / 2, y, has(x + S, y)], [x, y + S / 2, has(x, y + S)]] as [number, number, boolean][]) if (ok && mx <= 0) gates.push(mx ? [id(mx, my), id(-mx, my)] : [id(mx, my)])
  return { dots, has, gates }
}

function trace(open: Set<string>, { dots, has }: Field) {
  const loops: P[][] = [], used = new Set<string>()
  for (const [cx, cy] of dots) for (const [x0, y0] of [[cx + S / 2, cy], [cx - S / 2, cy], [cx, cy + S / 2], [cx, cy - S / 2]]) for (const d of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    let x = x0, y = y0, dx = d[0], dy = d[1]
    if (used.has([x, y, dx, dy].join()) || !(upright(x, y) ? has(x + (dx * S) / 2, y) : has(x, y + (dy * S) / 2))) continue
    const loop: P[] = []
    for (let g = 0; g < 4000; g++) {
      const k = [x, y, dx, dy].join(); if (used.has(k)) break
      used.add(k); loop.push([x, y]); x += (dx * S) / 2; y += (dy * S) / 2
      if (!open.has(id(x, y))) { if (upright(x, y)) dx = -dx; else dy = -dy }
    }
    loop.forEach((b, i) => { const a = loop[(i + 1) % loop.length]; used.add([a[0], a[1], Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])].join()) })
    if (loop.length > 2) loops.push(loop)
  }
  return loops
}
function path(loop: P[], open: Set<string>) {
  const n = loop.length, q = (i: number) => loop[(i + n * 2) % n], shut = (p: P) => !open.has(id(p[0], p[1]))
  const pull = (i: number): P => { const p = q(i); if (!shut(p)) return p; const a = q(i - 1), c: P = upright(p[0], p[1]) ? [a[0], p[1]] : [p[0], a[1]]; return [p[0] + Math.sign(c[0] - p[0]) * 8, p[1] + Math.sign(c[1] - p[1]) * 8] }
  const along = (p: P, r: P): P => { const x = r[0] - p[0], y = r[1] - p[1], l = Math.hypot(x, y) || 1; return [x / l, y / l] }
  let d = ""
  for (let i = 0; i < n; i++) {
    const a = q(i - 1), b = q(i), c = q(i + 1), e = q(i + 2), k = 30, B = pull(i), C = pull(i + 1), o = shut(b) ? along(a, c) : along(b, c), t = shut(c) ? along(b, e) : along(b, c), f = (v: number) => +v.toFixed(1)
    d += (i ? "" : `M${f(B[0])} ${f(B[1])}`) + `C${f(B[0] + o[0] * k)} ${f(B[1] + o[1] * k)} ${f(C[0] - t[0] * k)} ${f(C[1] - t[1] * k)} ${f(C[0])} ${f(C[1])}`
  }
  return d + "Z"
}
/** Plain letters, for the switches and for the pattern. */
export const bare = (s: string) => s.replace(/^Dr\. /, "").normalize("NFD").replace(/ł/g, "l").replace(/[^a-z]/gi, "").toUpperCase()
export type NameKolam = { d: string; dots: [number, number][]; loops: number }
const kept = new Map<string, NameKolam>()
export function nameKolam(name: string): NameKolam {
  const word = bare(name), was = kept.get(word); if (was) return was
  let best: { open: Set<string>; loops: P[][]; f: Field } | null = null
  for (let salt = 0; salt < 60 && (!best || best.loops.length > 1); salt++) {
    let h = 2166136261 ^ salt; for (const c of word) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
    const next = () => { h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); return ((h ^= h >>> 16) >>> 0) / 4294967296 }
    const f = field(SHAPES[Math.floor(next() * SHAPES.length)]), top = 6 + Math.floor(next() * 9)
    const order = f.gates.map((_, i) => ({ i, k: next() })).sort((a, b) => a.k - b.k).map((x) => x.i), open = new Set(f.gates.flat())
    let loops = trace(open, f), shut = 0
    // first shut the crossings that join two lines into one, then a few more that keep it one
    for (let pass = 0; pass < 2; pass++) for (const i of order) {
      if (pass ? loops.length > 1 || shut >= top : loops.length === 1) break
      if (!f.gates[i].every((g) => open.has(g))) continue
      f.gates[i].forEach((g) => open.delete(g)); const l = trace(open, f)
      if (l.length < loops.length || (pass && l.length === 1)) { loops = l; shut++ } else f.gates[i].forEach((g) => open.add(g))
    }
    if (!best || loops.length < best.loops.length) best = { open, loops, f }
  }
  const b = best!, out = { d: b.loops.map((l) => path(l, b.open)).join(""), dots: b.f.dots, loops: b.loops.length }
  kept.set(word, out); return out
}
