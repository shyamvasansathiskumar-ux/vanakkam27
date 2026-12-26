export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
export const span = (t: number, a: number, b: number) => clamp01((t - a) / (b - a))
export const smooth = (t: number, a: number, b: number) => { const k = span(t, a, b); return k * k * (3 - 2 * k) }
export const easeOut3 = (x: number) => 1 - Math.pow(1 - x, 3)
export const easeInOut3 = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
export const damp = (cur: number, to: number, dt: number, tau: number) => to + (cur - to) * Math.exp(-dt / tau)
export const rand = (i: number) => { const s = Math.sin(i * 12.9898) * 43758.5453; return s - Math.floor(s) }
export const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
export const coarse = () => window.matchMedia("(pointer: coarse)").matches
export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(" ")
