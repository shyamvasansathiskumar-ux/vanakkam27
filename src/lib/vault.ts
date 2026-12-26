// Every pass is locked with its owner's code. The page holds only locked data: without a code there is no name,
// photo, rota or timetable in it to find. The code is stretched (PBKDF2) into a key and a label; the label says
// which lock to try, the key opens it (AES-GCM). tools/seal.mjs makes the locks.
import { useSyncExternalStore } from "react"
import RAW from "../data/vault.json"
import type { Uni, UniId } from "../data/places"
import type { Day, TrackId, Venue } from "../data/programme"

export type Guest = { kind: "guest"; id: string; name: string; call: string; uni?: UniId; t: TrackId; role?: string; no: number; of: number; photo: string }
export type Crew = { kind: "crew"; id: string; name: string; call: string; club: string; dept: string; y: number; d: string[]; photo: string }
export type Person = Guest | Crew
export type Shared = { venues: Record<string, Partial<Record<TrackId | "all", Venue[]>>>; days: Day[]; hostel: { wifiName: string; wifiPassword: string; warden: string }; temples: [string, string][]; crew: { n: string; dept: string; y: number; d: string[] }[] }
export type Vault = { status: "waiting" | "shut" | "open"; me: Person | null; desk: Person[] | null; shared: Shared | null; since: string }
export type { Uni }

const V = RAW as { salt: string; rounds: number; shared: string; locks: Record<string, string> }
const KEY = "ccc27.key", IN = "ccc27.since", SHUT: Vault = { status: "shut", me: null, desk: null, shared: null, since: "" }
let now: Vault = { ...SHUT, status: "waiting" }
const subs = new Set<() => void>()
const set = (v: Vault) => { now = v; subs.forEach((f) => f()) }
export const useVault = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => now)

const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), text = (u: Uint8Array) => btoa(Array.from(u, (x) => String.fromCharCode(x)).join(""))
async function open<T>(raw: Uint8Array<ArrayBuffer>, lock: string): Promise<T> {
  const b = bytes(lock), key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"])
  const full = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(0, 12) }, key, b.slice(12)), v = new DataView(full), n = v.getUint32(0), m = v.getUint32(4)
  return { photo: m ? "data:image/webp;base64," + text(new Uint8Array(full, 8 + n, m)) : "", ...JSON.parse(new TextDecoder().decode(new Uint8Array(full, 8, n))) } as T
}
const read = (k: string) => { try { return localStorage.getItem(k) || "" } catch { return "" } }
const keep = (k: string, v: string) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k) } catch { /* storage is blocked: the pass opens for this visit only */ } }

async function enter(label: string, raw: Uint8Array<ArrayBuffer>) {
  const got = await open<(Person | { kind: "desk"; keys: [string, string][] }) & { common: string }>(raw, V.locks[label])
  const shared = await open<Shared>(bytes(got.common), V.shared)
  const desk = got.kind === "desk" ? await Promise.all(got.keys.map(([l, k]) => open<Person>(bytes(k), V.locks[l]))) : null
  const since = read(IN) || new Date().toISOString()
  keep(KEY, label + " " + text(raw)); keep(IN, since)
  set({ status: "open", me: got.kind === "desk" ? null : got, desk, shared, since })
}

/** What people type: any case, any spacing, and O for 0 or I for 1 when they misread it. */
export const tidy = (s: string) => s.toUpperCase().replace(/O/g, "0").replace(/[IL]/g, "1").replace(/[^0-9A-Z]/g, "")

export async function unlock(typed: string): Promise<"ok" | "no" | "old"> {
  if (!globalThis.crypto?.subtle) return "old"
  const code = tidy(typed)
  if (code.length !== 10 && code.length !== 20) return "no"
  const b = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-512", salt: bytes(V.salt), iterations: V.rounds }, await crypto.subtle.importKey("raw", new TextEncoder().encode(code), "PBKDF2", false, ["deriveBits"]), 512))
  const label = text(b.slice(32, 48))
  if (!V.locks[label]) return "no"
  keep(IN, "")
  try { await enter(label, b.slice(0, 32)); return "ok" } catch { return "no" }
}
/** Forget the code on this phone. */
export const leave = () => { keep(KEY, ""); keep(IN, ""); set(SHUT) }

;(async () => {
  const [label, raw] = read(KEY).split(" ")
  try { if (!label || !raw || !V.locks[label]) throw 0; await enter(label, bytes(raw)) } catch { keep(KEY, ""); if (now.status === "waiting") set(SHUT) }
})()
