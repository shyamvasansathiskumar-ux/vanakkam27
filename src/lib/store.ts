import { useSyncExternalStore } from "react"

export const FINDS = [
  { id: "aadhi", name: "Dust", hint: "Welcome page: press and hold on Aadhi, the blackbuck.", got: "He came apart, then pulled himself together." },
  { id: "ink", name: "Vanakkam", hint: "Welcome page: type a Tamil greeting, or tap through every hello.", got: "Said, and understood. The ink is showing off." },
  { id: "kolam", name: "One line", hint: "Welcome page: tap the kolam until its line closes.", got: "One unbroken line around every dot." },
  { id: "board", name: "Ninety tiles", hint: "Volunteers page: drag across the word CREW and turn over ninety tiles.", got: "Ninety tiles, one at a time. Somebody had to." },
  { id: "stamp", name: "Checked in", hint: "Enter the code on the card we gave you.", got: "You are on the list, and the board knows your name." },
  { id: "pass", name: "The small print", hint: "Passes page: yours has a back.", got: "You read the back. Most people don’t." },
  { id: "swing", name: "Full swing", hint: "Passes page: open yours, drag it to one side and let go.", got: "It swings. It will not fall off." },
  { id: "auto", name: "Three wheels", hint: "Map page: a small autorickshaw drives around the model. Click it.", got: "Caught. He was going the same way anyway." },
  { id: "twin", name: "The other one", hint: "Map page: there are two blackbuck on the model. Click the one beside the gym.", got: "The quieter Aadhi, near the gym." },
] as const
export type FindId = (typeof FINDS)[number]["id"]

const KEY = "ccc27.finds.27"
let found: string[] = []
try { localStorage.removeItem("ccc27.finds") } catch { /* fine */ } // finds from while the site was being built do not count
try { found = JSON.parse(localStorage.getItem(KEY) || "[]") } catch { /* storage is blocked: finds last for this visit */ }
found = found.filter((x) => FINDS.some((f) => f.id === x))
const subs = new Set<() => void>()
const say = new Set<(id: FindId) => void>()

export function find(id: FindId) {
  if (found.includes(id)) return
  found = [...found, id]
  try { localStorage.setItem(KEY, JSON.stringify(found)) } catch { /* as above */ }
  subs.forEach((f) => f())
  say.forEach((f) => f(id))
}
export function forget() {
  found = []
  try { localStorage.removeItem(KEY) } catch { /* as above */ }
  subs.forEach((f) => f())
}
export const isFound = (id: string) => found.includes(id)
export const onFind = (f: (id: FindId) => void) => { say.add(f); return () => { say.delete(f) } }
export const useFinds = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => found)
export const allFound = () => found.length >= FINDS.length

/** Where the map should start and end, when another page sends you there. */
export const trip = { from: "", to: "" }
