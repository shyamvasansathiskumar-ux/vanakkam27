import type { CSSProperties } from "react"
import { useId, useMemo } from "react"
import qrcode from "qrcode-generator"

/** Three ways to colour a core. The wall alternates between them, so that no two neighbours match. */
export const CORES = [
  { bg: "#0d0d0d", fg: "#f4f5fa", hi: "#f6d400", in: "#f6d400", on: "#0d0d0d", rings: ["#2236d9", "#f6d400", "#8f9cff", "#f4f5fa"] },
  { bg: "#2236d9", fg: "#f4f5fa", hi: "#f6d400", in: "#f4f5fa", on: "#0d0d0d", rings: ["#f6d400", "#0d0d0d", "#8f9cff", "#f4f5fa"] },
  { bg: "#f6d400", fg: "#0d0d0d", hi: "#0d0d0d", in: "#0d0d0d", on: "#f6d400", rings: ["#0d0d0d", "#2236d9", "#f4f5fa", "#2236d9"] },
]
const plain = (s: string) => s.normalize("NFD").replace(/[^a-z]/gi, "").toUpperCase()

/** Which stretches of a ring are solid. The letter and its place in the name decide, so a name always gives the same core and no other name does. */
function arcs(code: number, k: number) {
  const n = 9 + ((code * 5 + k * 3) % 8), o: [number, number][] = []; let h = code * 7919 + k * 104729
  const next = () => (h = (h * 48271 + 11) % 2147483647) / 2147483647
  let at = next(); const step = 1 / n
  for (let i = 0; i < n;) { const len = Math.min(n - i, 1 + Math.floor(next() * 3)), gap = next() < 0.72 ? 0 : 1; o.push([at + i * step, len * step - 0.011]); i += len + gap }
  return o
}

/** The address of the website, as large as the core can hold it. */
function Qr({ text, cx, cy, r }: { text: string; cx: number; cy: number; r: number }) {
  const [d, n] = useMemo(() => { const q = qrcode(0, "M"); q.addData(text); q.make(); const n = q.getModuleCount(); let p = ""; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) p += `M${x} ${y}h1v1h-1z`; return [p, n] as const }, [text])
  const s = (r * 2 * 0.69) / n
  return <><circle cx={cx} cy={cy} r={r} fill="#fff" /><path d={d} fill="#0d0d0d" shapeRendering="crispEdges" transform={`translate(${cx - (n * s) / 2} ${cy - (n * s) / 2}) scale(${s})`} /></>
}

/** The heart of a machine: one ring for each letter of the name, and the initial at the centre. Every ring turns at its own speed. */
export function CoreDisc({ name, call, size = 100, cx = 50, cy = 50, from = 19, to = 62, tone = 0, still, qr }: { qr?: string; tone?: number; name: string; call: string; size?: number; cx?: number; cy?: number; from?: number; to?: number; still?: boolean }) {
  const id = useId().replace(/:/g, ""), c = CORES[tone % 3], L = [...plain(name)].slice(0, 13), text = from + 5.6, r0 = from + 9.4, w = (to - r0) / L.length, word = `${name.toUpperCase()}  •  `
  const times = Math.max(2, Math.round((2 * Math.PI * text) / (word.length * 2.75)))
  return (
    <svg className="core-disc" viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      {L.map((ch, k) => { const r = r0 + w * (k + 0.5), code = ch.charCodeAt(0) - 64
        return <g key={k} className="core-ring" style={{ "--t": 26 + ((code * 7) % 40) + k * 3 + "s", "--d": k % 2 ? "reverse" : "normal", transformOrigin: `${cx}px ${cy}px`, animationName: still ? "none" : undefined } as CSSProperties}>
          {arcs(code, k).map(([a, l], i) => { const s = a * Math.PI * 2, e = (a + l) * Math.PI * 2, q = (t: number) => `${(cx + Math.cos(t) * r).toFixed(2)} ${(cy + Math.sin(t) * r).toFixed(2)}`
            return <path key={i} d={`M${q(s)}A${r.toFixed(2)} ${r.toFixed(2)} 0 ${l > 0.5 ? 1 : 0} 1 ${q(e)}`} fill="none" stroke={c.rings[(code + k + (i % 5 === 4 ? 1 : 0)) % c.rings.length]} strokeWidth={(w * 0.8).toFixed(2)} />
          })}</g> })}
      <circle cx={cx} cy={cy} r={r0 - 0.4} fill={c.bg} />
      <defs><path id={id} d={`M${cx} ${cy - text}a${text} ${text} 0 1 1 -.01 0`} /></defs>
      <g className="core-ring" style={{ "--t": "44s", "--d": "normal", transformOrigin: `${cx}px ${cy}px`, animationName: still ? "none" : undefined } as CSSProperties}><text fill={c.fg} fontSize="4.1" fontWeight="750" textLength={2 * Math.PI * text - 0.6} lengthAdjust="spacing"><textPath href={"#" + id}>{word.repeat(times)}</textPath></text></g>
      <circle cx={cx} cy={cy} r={from} fill={c.in} />
      {qr ? <Qr text={qr} cx={cx} cy={cy} r={from} /> : <text x={cx} y={cy} fill={c.on} fontSize={from * 1.75} fontWeight="800" textAnchor="middle" dy=".335em" letterSpacing="-.04em">{plain(call)[0]}</text>}
    </svg>
  )
}
