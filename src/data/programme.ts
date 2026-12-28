// The public part of the fortnight. Names, rooms, dates and the rota are in the vault (see tools/seal.mjs).

export type TrackId = "ct" | "bw" | "hc" | "sm" | "sc" | "ft"
export type Track = { id: TrackId; name: string; short: string; rota: string; n: number; line: string }

export const TRACKS: Track[] = [
  { id: "ct", name: "Computational Thinking & AI Innovation", short: "Computing", rota: "CSE", n: 13, line: "The largest group, with a room of its own for most of the fortnight." },
  { id: "bw", name: "Business Without Borders", short: "Business", rota: "MBA", n: 8, line: "Next door to Computing, with industry visits along the way." },
  { id: "hc", name: "Engineering Smarter Healthcare for a Better Tomorrow", short: "Healthcare", rota: "BT", n: 2, line: "Two guests, and a different laboratory almost every day." },
  { id: "sm", name: "Smart Manufacturing & Industry 4.0 Technologies", short: "Manufacturing", rota: "Mech", n: 4, line: "Automation, then robotics, then the TANCAM 3D hub." },
  { id: "sc", name: "Smart Sustainable Construction", short: "Construction", rota: "Civil", n: 1, line: "One guest, with a whole department at hand." },
  { id: "ft", name: "FoodTech Horizons", short: "Food technology", rota: "FT", n: 7, line: "A faculty lead and six students, all from Poznań." },
]
export const track = (id: TrackId) => TRACKS.find((t) => t.id === id)!

export type Venue = { room: string; at?: string }
export type Day = { date: string; title: string; line: string; agenda?: [string, string][] }
export const MEALS = [
  { id: "breakfast", name: "Breakfast", from: 480, to: 540, says: "8 to 9 am" },
  { id: "lunch", name: "Lunch", from: 750, to: 780, says: "12:30 to 1 pm" },
  { id: "snacks", name: "Snacks", from: 990, to: 1020, says: "4:30 pm" },
  { id: "dinner", name: "Dinner", from: 1200, to: 1260, says: "8 pm" },
]

export const GAMES: [string, string, string][] = [
  ["Silent birthday line", "5 minutes, everyone", "Line up by birthday, January to December, without a word."],
  ["Count to twenty", "5 minutes, 8 to 12 people", "Count aloud, one voice at a time, in no agreed order. If two people speak together, start again."],
  ["Say it in my language", "10 minutes, everyone", "Say a word from home and act it out. The bus guesses."],
  ["Rock paper scissors train", "5 minutes, everyone", "Losers join the queue behind the winner and cheer. It ends with two very long trains."],
  ["Drawing telephone", "15 minutes, groups of 6", "Write a line, draw it, describe the drawing, draw that. Compare the first with the last."],
  ["Story chain", "10 minutes, groups of 8", "One sentence each. The story must survive all eight of you."],
  ["Memory tray", "10 minutes, groups of 6", "Fifteen objects, thirty seconds, one list."],
  ["Four corners", "10 minutes, everyone", "Tea, coffee, juice, water. Walk to your corner and meet the people in it."],
  ["Paper tower", "15 minutes, groups of 5", "Ten sheets of paper, one roll of tape, the tallest tower that stands."],
]

export const OFFICE = "internationalrelations@rajalakshmi.edu.in"

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...o })
const F1 = fmt({ weekday: "short" }), F2 = fmt({ day: "numeric", month: "short" }), F3 = fmt({ weekday: "long", day: "numeric", month: "long" })
const at = (d: string) => new Date(d + "T00:00:00Z")
export const dow = (d: string) => F1.format(at(d))
export const dm = (d: string) => F2.format(at(d))
export const longDate = (d: string) => F3.format(at(d))

/** The clock in Chennai, wherever the reader is. `?at=2027-01-04T10:00` pretends it is another moment. */
export function chennai(): { date: string; min: number; sec: number } {
  const q = new URLSearchParams(location.search).get("at")
  const n = new Date(q ? Date.parse(q + (q.length < 17 ? ":00Z" : "Z")) : Date.now() + 330 * 60000)
  return { date: n.toISOString().slice(0, 10), min: n.getUTCHours() * 60 + n.getUTCMinutes(), sec: n.getUTCSeconds() }
}
export const dayNo = (d: string) => Math.round((+at(d) - +at("2026-12-29")) / 864e5) + 1
