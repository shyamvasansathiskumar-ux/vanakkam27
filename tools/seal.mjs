// Locks every pass and tag with its own code and writes src/data/vault.json.
//   node tools/seal.mjs ../private            lock everything, making codes for anyone who has none
//   node tools/seal.mjs ../private --new ID   give one person a new code (the old one stops working)
// The private folder holds people.json, photos/<id>.webp and codes.json. It must never be committed.
import { webcrypto as C } from "node:crypto"
import fs from "node:fs"
import path from "node:path"

const dir = process.argv[2], again = process.argv[3] === "--new" ? process.argv[4] : ""
if (!dir) throw new Error("Say where the private folder is")
const ROUNDS = 300000, ABC = "0123456789ABCDEFGHJKMNPQRSTVWXYZ" // no I, L, O or U
const b64 = (u) => Buffer.from(u).toString("base64"), enc = new TextEncoder()
const make = (n) => [...C.getRandomValues(new Uint8Array(n))].map((x) => ABC[x & 31]).join("").replace(/.{5}(?=.)/g, "$&-")
const people = JSON.parse(fs.readFileSync(path.join(dir, "people.json"), "utf8")), codeFile = path.join(dir, "codes.json")
const codes = fs.existsSync(codeFile) ? JSON.parse(fs.readFileSync(codeFile, "utf8")) : { salt: b64(C.getRandomValues(new Uint8Array(16))), desk: make(20), who: {} }
const photo = (id) => { const f = path.join(dir, "photos", id + ".webp"); return fs.existsSync(f) ? fs.readFileSync(f) : Buffer.alloc(0) }

const everyone = [
  ...people.guests.map((g) => { const mates = people.guests.filter((x) => x.t === g.t); return { kind: "guest", ...g, no: mates.indexOf(g) + 1, of: mates.length, photo: photo(g.id) } }),
  ...people.crew.map((c) => ({ kind: "crew", ...c, photo: photo(c.id) })),
  ...(people.core || []).map((c) => ({ kind: "crew", club: "core", dept: "", y: 0, d: [], ...c, photo: photo(c.id) })), // they choose their own work, so they have no days
]
if (new Set(everyone.map((x) => x.id)).size !== everyone.length) throw new Error("Two people share an id")
if (again && ![...everyone, ...(people.leads || []), ...(people.staff || [])].some((x) => x.id === again)) throw new Error("Nobody has the id " + again)
codes.lead ||= {}; codes.staff ||= {}; codes.show ||= make(10) // show: the key inside the link to the introductions
const staff = people.staff || [] // professors, the International Relations Office and the Principal: each is greeted by name, and that name is only in their own lock
const leads = people.leads || [] // the people who run the six programmes: a code each, and no name anywhere on the site
for (const x of everyone) if (!codes.who[x.id] || x.id === again) codes.who[x.id] = make(10)
for (const x of leads) if (!codes.lead[x.id] || x.id === again) codes.lead[x.id] = make(10)

for (const x of staff) if (!codes.staff[x.id] || x.id === again) codes.staff[x.id] = make(10)

const salt = Buffer.from(codes.salt, "base64")
const derive = async (code) => new Uint8Array(await C.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-512", salt, iterations: ROUNDS }, await C.subtle.importKey("raw", enc.encode(code.replace(/-/g, "")), "PBKDF2", false, ["deriveBits"]), 512))
const lock = async (raw, { photo = Buffer.alloc(0), ...data }) => { // [length][text][photo], padded so the size of a lock says little about what is inside
  const words = enc.encode(JSON.stringify(data)), full = new Uint8Array(Math.ceil((8 + words.length + photo.length) / 512) * 512), at = new DataView(full.buffer)
  at.setUint32(0, words.length); at.setUint32(4, photo.length); full.set(words, 8); full.set(photo, 8 + words.length)
  const iv = C.getRandomValues(new Uint8Array(12)), key = await C.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt"])
  return b64(Buffer.concat([iv, Buffer.from(await C.subtle.encrypt({ name: "AES-GCM", iv }, key, full))]))
}
const common = C.getRandomValues(new Uint8Array(32)), key = C.getRandomValues(new Uint8Array(32)), locks = {}
const put = async (code, data) => { const b = await derive(code); locks[b64(b.slice(32, 48))] = await lock(b.slice(0, 32), { ...data, common: b64(common) }) }
// a hostel room is written in its owner's own lock, and once more in a list only the desk can open. It is not in what people share.
const roomOf = (g) => g.room && { ...g.room, mates: people.guests.filter((x) => x.id !== g.id && x.room?.no === g.room.no && x.room.at && x.room.at === g.room.at).map((x) => x.name) }
// a guest can call their own volunteers: those numbers are in that guest's lock and nowhere else
const phonesOf = (g) => g.hosts && Object.fromEntries(g.hosts.map((id) => [id, people.crew.find((c) => c.id === id)?.phone || ""]).filter(([, n]) => n))
for (const x of everyone) await put(codes.who[x.id], { id: x.id, room: roomOf(x), phones: phonesOf(x) })
for (const x of leads) await put(codes.lead[x.id], { id: "lead", lead: x.t })
for (const x of staff) { const greet = { name: x.name, dept: x.dept, role: x.role }; await put(codes.staff[x.id], x.t ? { id: "lead", lead: x.t, greet } : { id: "desk", key: b64(key), greet }) }
await put(codes.desk, { id: "desk", key: b64(key) })
const rooms = await lock(key, { rooms: Object.fromEntries(people.guests.map((g) => [g.id, roomOf(g)])) })
// what everybody who has checked in can see: the people, the rota, the plan, the contacts. Photographs follow in one run.
const shared = await lock(common, { ...people.shared, people: everyone.map(({ photo, room, file, phone, ...x }) => ({ ...x, size: photo.length })), photo: Buffer.concat(everyone.map((x) => x.photo)) })
fs.writeFileSync(codeFile, JSON.stringify(codes, null, 1))
fs.writeFileSync("src/data/vault.json", JSON.stringify({ salt: codes.salt, rounds: ROUNDS, shared, rooms, locks: Object.fromEntries(Object.entries(locks).sort(([a], [b]) => (a < b ? -1 : 1))) }))
console.log(everyone.length, "locked,", leads.length, "programme codes,", everyone.filter((x) => x.photo.length).length, "with a photo,", Math.round(fs.statSync("src/data/vault.json").size / 1024), "KB")
