import { BufferAttribute, BufferGeometry } from "three"
import { COUNT, DATA } from "../data/points"
import { rand } from "./util"

let bytes: Uint8Array | null = null
const all = () => { if (!bytes) { const raw = atob(DATA); bytes = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i) } return bytes }
const f = (a: ArrayLike<number>, k: number) => { const o = new Float32Array(a.length); for (let i = 0; i < o.length; i++) o[i] = a[i] * k; return o }

/** Aadhi and the campus, every dot of both, for the first page. */
export function both() {
  const u8 = all(), n = COUNT, g = new BufferGeometry(), rnd = new Float32Array(n * 3), ik = new Float32Array(n * 2), ia = u8.subarray(n * 18, n * 19), ib = u8.subarray(n * 19, n * 20)
  for (let i = 0; i < n; i++) { rnd[i * 3] = rand(i + 1); rnd[i * 3 + 1] = rand(i + 7.3); rnd[i * 3 + 2] = rand(i + 3.7); ik[i * 2] = ia[i] / 255; ik[i * 2 + 1] = ib[i] / 255 }
  const set = (k: string, a: Float32Array, s: number) => g.setAttribute(k, new BufferAttribute(a, s))
  set("position", f(new Int16Array(u8.buffer, 0, n * 3), 2 / 32767), 3); set("pB", f(new Int16Array(u8.buffer, n * 6, n * 3), 2 / 32767), 3)
  set("nA", f(new Int8Array(u8.buffer, n * 12, n * 3), 1 / 127), 3); set("nB", f(new Int8Array(u8.buffer, n * 15, n * 3), 1 / 127), 3)
  set("rnd", rnd, 3); set("ik", ik, 2)
  return g
}
/** Head and shoulders only, in fewer and larger dots, for the small one in the corner. */
export function bust(part: number) {
  const u8 = all(), n = COUNT, P = new Int16Array(u8.buffer, 0, n * 3), N = new Int8Array(u8.buffer, n * 12, n * 3), I = u8.subarray(n * 18, n * 19), p: number[] = [], m: number[] = [], k: number[] = []
  for (let i = 0; i < n * part; i++) if (P[i * 3 + 1] > 0.02 * 16383) { p.push(P[i * 3] / 16383.5, P[i * 3 + 1] / 16383.5, P[i * 3 + 2] / 16383.5); m.push(N[i * 3] / 127, N[i * 3 + 1] / 127, N[i * 3 + 2] / 127); k.push(I[i] / 255) }
  const g = new BufferGeometry()
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3)); g.setAttribute("nA", new BufferAttribute(new Float32Array(m), 3)); g.setAttribute("ik", new BufferAttribute(new Float32Array(k), 1))
  return g
}
