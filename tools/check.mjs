// Fails if a name, code, room or photo from the private folder can be read anywhere in this folder.
//   node tools/check.mjs ../private
import fs from "node:fs"
import path from "node:path"
const dir = process.argv[2], P = JSON.parse(fs.readFileSync(path.join(dir, "people.json"))), C = JSON.parse(fs.readFileSync(path.join(dir, "codes.json")))
const codes = [C.desk, ...Object.values(C.who), ...Object.values(C.lead || {}), ...Object.values(C.staff || {}), ...(C.show ? [C.show] : [])], words = new Set([...codes, ...codes.map((c) => c.replace(/-/g, ""))])
for (const x of [...P.guests, ...P.crew]) { words.add(x.name); words.add(x.id) ; for (const w of x.name.split(" ")) if (w.length > 5) words.add(w) }
for (const x of P.leads || []) { words.add(x.name); for (const w of x.name.split(" ")) if (w.length > 5) words.add(w) }
for (const x of P.staff || []) words.add(x.name)
for (const d of P.shared.days) words.add(d.line)
for (const c of P.core || []) words.add(c.name)
for (const g of P.guests) if (g.file) { words.add(g.file.welcome); words.add(g.file.day) }
for (const g of P.guests) if (g.says) for (const v of [g.says.study, g.says.off, g.says.came, g.says.reply]) if (v) words.add(v)
for (const [, who, no] of P.shared.contacts) { words.add(who); words.add(no); words.add(no.replace(/ /g, "")); words.add(no.replace(/ /g, "").slice(3)) }
for (const c of P.crew) if (c.phone) { words.add(c.phone); words.add(c.phone.replace(/ /g, "")); words.add(c.phone.replace(/ /g, "").slice(3)); words.add(c.phone.slice(4)) }
words.add(P.shared.hostel.wifiPassword)
for (const f of fs.readdirSync(path.join(dir, "photos"))) { const b = fs.readFileSync(path.join(dir, "photos", f)).toString("base64"); words.add(b.slice(3000, 3060)) }
let bad = 0, n = 0
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (["node_modules", ".git"].includes(e.name)) continue; const f = path.join(d, e.name); if (e.isDirectory()) { walk(f); continue } n++; const s = fs.readFileSync(f, "latin1"), u = fs.readFileSync(f, "utf8"); for (const w of words) if (w.length > 5 && (u.includes(w) || s.includes(w))) { bad++; console.log("FOUND", JSON.stringify(w.slice(0, 40)), "in", f) } } }
walk(".")
console.log(n, "files read,", words.size, "private strings looked for,", bad, "found"); process.exit(bad ? 1 : 0)
