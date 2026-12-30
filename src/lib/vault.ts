// Every pass is locked with its owner's code. The page holds only locked data: without a code there is no name,
// photo, rota, timetable or phone number in it to find. A code opens its owner's pass, and the parts everyone who has
// checked in shares. The code is stretched (PBKDF2) into a key and a label; the label says
// which lock to try, the key opens it (AES-GCM). tools/seal.mjs makes the locks.
import { useSyncExternalStore } from "react"
import RAW from "../data/vault.json"
import type { Uni, UniId } from "../data/places"
import type { Day, TrackId, Venue } from "../data/programme"

export type Says = { study: string; off: string; came?: string; thrill?: string; reply: string; likes: string[]; toy: string }
/** What the two professors find under their pass. */
export type StudyDesk = { hello: string; line: string; toy: "bottles" | "leaf"; toyTitle: string; toySay: string; toyDone: string; places: [string, string][] }
export type Guest = { kind: "guest"; id: string; name: string; call: string; uni?: UniId; t: TrackId; role?: string; no: number; of: number; photo: string; says?: Says; desk?: StudyDesk; hosts?: string[] }
export type Crew = { kind: "crew"; id: string; name: string; call: string; club: string; role?: "president" | "vp" | "treasurer" | "secretary" | "external"; head?: string; dept: string; y: number; d: string[]; photo: string }
export type Person = Guest | Crew
export type Shared = { venues: Record<string, Partial<Record<TrackId | "all", Venue[]>>>; days: Day[]; hostel: { wifiName: string; wifiPassword: string }; contacts: [string, string, string][]; temples: [string, string][]; people: Person[]; guests: Guest[]; crew: Crew[]; core: Crew[] }
/** A hostel room. Only its owner and the desk can read one. */
export type Room = { no: string; floor: string; at: string; mates: string[] }
/** How a professor, the International Relations Office or the Principal is greeted. It is in their own lock and nowhere else. */
export type Greet = { name: string; dept: string; role: "faculty" | "office" | "principal" }
export type Vault = { greet: Greet | null; status: "waiting" | "shut" | "open"; me: Person | null; desk: boolean; lead: TrackId | null; room: Room | null; phones: Record<string, string>; rooms: Record<string, Room> | null; shared: Shared | null; since: string }
export type { Uni }

const V = RAW as { salt: string; rounds: number; shared: string; rooms: string; locks: Record<string, string> }
const KEY = "ccc27.key", IN = "ccc27.since", SHUT: Vault = { greet: null, status: "shut", me: null, desk: false, lead: null, room: null, phones: {}, rooms: null, shared: null, since: "" }
let now: Vault = { ...SHUT, status: "waiting" }
const subs = new Set<() => void>()
const set = (v: Vault) => { now = v; subs.forEach((f) => f()) }
export const useVault = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => now)

const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), text = (u: Uint8Array) => btoa(Array.from(u, (x) => String.fromCharCode(x)).join(""))
async function open<T>(raw: Uint8Array<ArrayBuffer>, lock: string): Promise<T> {
  const b = bytes(lock), key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"])
  const full = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(0, 12) }, key, b.slice(12)), v = new DataView(full), n = v.getUint32(0), m = v.getUint32(4)
  return { ...JSON.parse(new TextDecoder().decode(new Uint8Array(full, 8, n))), bytes: new Uint8Array(full, 8 + n, m) } as T
}
const read = (k: string) => { try { return localStorage.getItem(k) || "" } catch { return "" } }
const keep = (k: string, v: string) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k) } catch { /* storage is blocked: the pass opens for this visit only */ } }

async function enter(label: string, raw: Uint8Array<ArrayBuffer>) {
  const got = await open<{ id: string; common: string; room?: Room; phones?: Record<string, string>; key?: string; lead?: TrackId; greet?: Greet }>(raw, V.locks[label])
  const shared = await open<Shared & { bytes: Uint8Array }>(bytes(got.common), V.shared)
  let at = 0
  shared.people = (shared.people as (Person & { size: number })[]).map(({ size, ...x }) => ({ ...x, photo: size ? "data:image/webp;base64," + text(shared.bytes.subarray(at, (at += size))) : "" }) as Person)
  shared.guests = shared.people.filter((x) => x.kind === "guest"); shared.crew = shared.people.filter((x) => x.kind === "crew" && x.club !== "core") as Crew[]; shared.core = shared.people.filter((x) => x.kind === "crew" && x.club === "core") as Crew[]
  const desk = got.id === "desk", lead = got.lead || null, me = shared.people.find((x) => x.id === got.id) || null
  const rooms = got.key ? (await open<{ rooms: Record<string, Room> }>(bytes(got.key), V.rooms)).rooms : null
  if (!me && !desk && !lead) throw new Error("no such person")
  const since = read(IN) || new Date().toISOString()
  keep(KEY, label + " " + text(raw)); keep(IN, since)
  set({ status: "open", me, desk, lead, greet: got.greet || null, room: got.room || null, phones: got.phones || {}, rooms, shared, since })
}

/** The room of this guest, if this phone may know it. */
export const roomFor = (v: Vault, id: string): Room | null => (v.me?.id === id ? v.room : v.rooms?.[id]) || null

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
