import { useEffect, useMemo, useRef, useState } from "react"
import { find } from "../lib/store"
import { cx, still } from "../lib/util"

/* A sikku kolam: a line that loops around a grid of dots. Between two neighbouring dots the line either
   crosses (a gate) or turns back (a wall). The number of separate loops depends on which are which,
   and a good kolam closes as a single line. Rows of 1, 3, 5, 3, 1 dots. */
const S = 100
type P = [number, number]
const DOTS: P[] = [1, 3, 5, 3, 1].flatMap((n, r) => Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * S, (r - 2) * S] as P))
const has = (x: number, y: number) => DOTS.some((d) => d[0] === x && d[1] === y)
const key = (p: P) => p[0] + "," + p[1]
const MIDS: P[] = []
for (const [x, y] of DOTS) { if (has(x + S, y)) MIDS.push([x + S / 2, y]); if (has(x, y + S)) MIDS.push([x, y + S / 2]) }
const upright = (x: number, y: number) => ((x / S) % 1 + 1) % 1 === 0.5 && ((y / S) % 1 + 1) % 1 === 0

/** Follow the line. It runs diagonally from one side of a dot's cell to the next; at a closed side it bounces. */
function trace(open: Set<string>) {
  const loops: P[][] = [], used = new Set<string>()
  const ports = DOTS.flatMap(([x, y]) => [[x + S / 2, y], [x - S / 2, y], [x, y + S / 2], [x, y - S / 2]] as P[])
  for (const p0 of ports) for (const d0 of [[1, 1], [-1, 1], [-1, -1], [1, -1]] as P[]) {
    let [x, y] = p0, [dx, dy] = d0
    const inside = upright(x, y) ? has(x + (dx * S) / 2, y) : has(x, y + (dy * S) / 2)
    if (!inside || used.has([x, y, dx, dy].join())) continue
    const loop: P[] = []
    for (let g = 0; g < 400; g++) {
      const id = [x, y, dx, dy].join()
      if (used.has(id)) break
      used.add(id); loop.push([x, y])
      x += (dx * S) / 2; y += (dy * S) / 2
      if (!open.has(x + "," + y)) { if (upright(x, y)) dx = -dx; else dy = -dy }
    }
    loop.forEach((b, i) => { const a = loop[(i + 1) % loop.length]; used.add([a[0], a[1], Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])].join()) }) // the same loop, walked backwards
    if (loop.length > 2) loops.push(loop)
  }
  return loops
}
/** Rounded path: gates are crossed at 45 degrees; walls are bulged around, a little inside the dot's own side. */
function path(loop: P[], open: Set<string>) {
  const n = loop.length, at = (i: number) => loop[(i + n * 2) % n]
  const pull = (i: number): P => {
    const q = at(i)
    if (open.has(key(q))) return q
    const a = at(i - 1), c: P = upright(q[0], q[1]) ? [a[0], q[1]] : [q[0], a[1]]
    return [q[0] + Math.sign(c[0] - q[0]) * 8, q[1] + Math.sign(c[1] - q[1]) * 8]
  }
  const along = (p: P, r: P): P => { const x = r[0] - p[0], y = r[1] - p[1], l = Math.hypot(x, y) || 1; return [x / l, y / l] }
  let d = ""
  for (let i = 0; i < n; i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2), k = 30, B = pull(i), C = pull(i + 1)
    const o = open.has(key(b)) ? along(b, c) : along(a, c), t = open.has(key(c)) ? along(b, c) : along(b, e)
    d += (i ? "" : `M${B[0]} ${B[1]}`) + `C${B[0] + o[0] * k} ${B[1] + o[1] * k} ${C[0] - t[0] * k} ${C[1] - t[1] * k} ${C[0]} ${C[1]}`
  }
  return d + "Z"
}

export function Kolam() {
  const [open, setOpen] = useState(() => new Set(MIDS.map(key)))
  const loops = useMemo(() => trace(open), [open]), one = loops.length === 1, g = useRef<SVGGElement>(null), touched = useRef(false)
  useEffect(() => {
    if (one && touched.current) find("kolam")
    if (!still() && touched.current) g.current?.querySelectorAll("path").forEach((p) => { const l = p.getTotalLength(); p.animate([{ strokeDasharray: l, strokeDashoffset: one ? l : l * 0.2 }, { strokeDasharray: l, strokeDashoffset: 0 }], { duration: one ? 2600 : 600, easing: one ? "ease-in-out" : "cubic-bezier(.22,1,.36,1)" }) })
  }, [loops, one])
  const flip = (k: string) => { touched.current = true; setOpen((o) => { const n = new Set(o); if (n.has(k)) n.delete(k); else n.add(k); return n }) }
  return (
    <div className={cx("kolam", one && "is-one")}>
      <svg viewBox="-290 -290 580 580" role="group" aria-label="A kolam you can redraw">
        <g ref={g} className="k-line">{loops.map((l, i) => <path key={i} d={path(l, open)} data-i={i % 3} />)}</g>
        {DOTS.map(([x, y]) => <circle key={x + "," + y} cx={x} cy={y} r="6" className="k-dot" />)}
        {MIDS.map((m) => { const k = key(m); return (
          <g key={k} className="k-gate" role="button" tabIndex={0} aria-pressed={open.has(k)} aria-label={open.has(k) ? "Crossing. Press to turn the line back here" : "Turn. Press to let the line cross here"} onClick={() => flip(k)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(k) } }}>
            <circle cx={m[0]} cy={m[1]} r="34" fill="transparent" /><circle cx={m[0]} cy={m[1]} r="13" className="k-hit" />
          </g>) })}
      </svg>
      <p className="k-say" role="status">{one ? "One line, and every dot is inside it." : `${loops.length} separate loops. Tap a crossing to turn the line back there.`}</p>
    </div>
  )
}
