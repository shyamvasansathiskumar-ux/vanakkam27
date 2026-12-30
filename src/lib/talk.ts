// What the small Aadhi knows. Everything is answered on the phone itself, from what the code has already unlocked:
// no question is sent anywhere. He is asked in plain words, so the rules below look for words, most urgent first.
import { DESKS, DUTY, uniOf } from "../data/places"
import { GAMES, MEALS, OFFICE, TRACKS, TrackId, chennai, dayNo, dm, longDate, track } from "../data/programme"
import type { Vault } from "./vault"

export type Act = { label: string; go?: "guests" | "people" | "volunteers" | "hostel" | "map" | "programme" | "welcome"; to?: string; tel?: string; ask?: string }
export type Reply = { t: string; acts?: Act[]; mood?: "hop" | "nod" | "shake" | "spin" }

const flat = (s: string) => " " + s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ł/g, "l").replace(/[’']/g, "").replace(/wi-?\s?fi/g, "wifi").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim() + " "
const any = (s: string, w: string) => new RegExp(" (" + w + ") ").test(s)
const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)]
const add = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10)
const list = (a: string[]) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1])
const WEEK = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"]

const TAMIL = ["“Vanakkam” is hello. Palms together, small nod. You are now fluent.", "“Nandri” is thank you. Use it on the bus driver.", "“Podhum” means enough. Say it early at dinner, or the rice keeps coming.", "“Romba nalla irukku”: it is very good. The cook will remember you for ever.", "“Kaaram vendaam”: not spicy, please. It works about half the time.", "“Seri” means okay. Tamil runs on it. Seri? Seri."]
const JOKES = ["Why did the blackbuck join an engineering college? He heard it had a great track record.", "I asked for one chilli. They brought me one chilli. I have not been the same since.", "How do you spot an engineer at a wedding? He is explaining the stage lighting to the groom.", "My horns have four turns each. My campus map has more. Take the map.", "I raised my fist for a photo in 1997. Nobody has said “cut” yet."]
const FEEL = ["I stand on a roundabout for a living. I have time. What do you need?", "Splendid. Two horns, one jacket, zero assignments."]

function when(s: string): { d: string; said: string } {
  const now = chennai().date
  if (any(s, "day after tomorrow")) return { d: add(now, 2), said: "The day after tomorrow" }
  if (any(s, "tomorrow|tmrw|tmr")) return { d: add(now, 1), said: "Tomorrow" }
  const m = s.match(/ (\d{1,2})(?:st|nd|rd|th)? (?:of )?(dec|jan)/) || s.match(/ (dec|jan)[a-z]* (\d{1,2})/)
  if (m) { const n = +(m[1].match(/\d/) ? m[1] : m[2]), dec = (m[1] + m[2]).includes("dec"); const d = `${dec ? 2026 : 2027}-${dec ? 12 : "01"}-${String(n).padStart(2, "0")}`; if (!isNaN(Date.parse(d))) return { d, said: dm(d) } }
  const w = WEEK.findIndex((x) => any(s, x + "|" + x.slice(0, 3)))
  if (w >= 0) { const k = new Date(now + "T00:00:00Z").getUTCDay(), d = add(now, (w - k + 7) % 7); return { d, said: longDate(d) } }
  return { d: now, said: "Today" }
}

const about = (s: string): TrackId | null => (any(s, "comput[a-z]*|ai|coding|cse") ? "ct" : any(s, "business|mba") ? "bw" : any(s, "health[a-z]*|bio[a-z]*") ? "hc" : any(s, "manufactur[a-z]*|industry 4 0|mech[a-z]*") ? "sm" : any(s, "construction|civil") ? "sc" : any(s, "food tech[a-z]*|foodtech") ? "ft" : null)

export function hello(v: Vault): Reply {
  const n = v.me?.call || "", h = Math.floor(chennai().min / 60), part = h < 5 ? "You are up late" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"
  return { t: `${part}${n ? ", " + n : ""}. I am Aadhi. I look after the roundabout and, lately, you. Ask me anything about your days here, or feed me.`, mood: "hop" }
}
export function starters(v: Vault): string[] {
  return v.lead ? ["Where is my group today?", "Who is with us tomorrow?", "Who do I call?", "Tell me a joke"] : v.me?.kind === "crew" ? ["Where am I today?", "What is the plan today?", "Wi-Fi", "Who do I call?", "Tell me a joke"] : v.desk ? ["Who is on standby?", "What is the plan today?", "Wi-Fi", "Who do I call?"] : ["Where is my class?", "When do I eat?", "Wi-Fi", "My room", "Who is with me?", "Teach me Tamil", "Tell me a joke"]
}

export function answer(q: string, v: Vault): Reply {
  const s = flat(q), S = v.shared!, call = (i: number): Act => ({ label: `Call ${S.contacts[i][1]}`, tel: S.contacts[i][2].replace(/ /g, "") })
  const by = (w: string) => S.contacts.findIndex((c) => (c[0] + " " + c[1]).toLowerCase().includes(w)), med = by("medical"), lad = by("ladies"), amb: Act = { label: "Call 108, ambulance", tel: "108" }
  // ---- anything that matters more than a joke
  if (any(s, "suicid[a-z]*|kill myself|end my life|self harm|hurt myself|want to die|dont want to live")) return { t: "I am glad you told someone, even me. Please do not stay alone with this: go to a volunteer, or call one of these people now and tell them what you told me. If you are in danger this minute, call 112.", acts: [{ label: "Call 112", tel: "112" }, call(med), call(lad)] }
  if (any(s, "fire|smoke alarm|burning|gas leak") && !any(s, "smok(e|ing) (a|allowed)")) return { t: "Get out first, by the stairs, and take whoever is near you. Then call 112. Leave your things.", acts: [{ label: "Call 112", tel: "112" }, call(by("any other"))] }
  if (any(s, "unsafe|scared|afraid|harass[a-z]*|follow(ed|ing) me|touched me|threat[a-z]*|attack[a-z]*|police|stolen|robbed")) return { t: "Go to where there are people and lights, and call. In danger, dial 112. Otherwise these two will come to you, at any hour.", acts: [{ label: "Call 112", tel: "112" }, call(lad), call(med)] }
  if (any(s, "emergency|ambulance|hurt|injur[a-z]*|bleed[a-z]*|accident|faint[a-z]*|sick|ill|fever|doctor|hospital|medic[a-z]*|unwell|pain|vomit[a-z]*|allergic reaction|cant breathe|first aid")) return { t: `If it is serious, call 108 first: an ambulance, day or night. Then call ${S.contacts[med][1]}, who handles medical emergencies, or grab the nearest volunteer.`, acts: [amb, call(med)] }
  if (any(s, "sad|homesick|lonely|alone|crying|cry|anxious|panic[a-z]*|stressed|depressed|overwhelmed|miss (home|my [a-z]+)|not okay|not ok") || any(s, "want to go home|go home now")) return { t: "That happens, and it does not mean the trip is going wrong. You do not have to sit with it by yourself: find a volunteer you like, or ring one of these people, day or night. A call home counts too.", acts: [call(lad), call(med), { label: "What time is it at home?", go: "welcome", to: "homes" }] }
  if (any(s, "lost|missing|cant find|left behind|forgot") && any(s, "passport|visa|phone|wallet|purse|bag|money|card|keys?|laptop|luggage|suitcase|id|code")) return any(s, "code") || (any(s, "card") && !any(s, "credit|bank|debit")) ? { t: "Any volunteer can sort out a lost card or code. Tell them soon, so that nobody else uses it.", acts: [{ label: "Who is on duty?", ask: "Who is with me today" }] } : { t: any(s, "passport|visa") ? `Tell a volunteer or the office now, not tomorrow: a lost passport needs a police report and your embassy, and they will help with both. Then go back to the last place you had it.` : "Tell a volunteer or the office now, then go back to the last place you had it. Most things are still sitting there.", acts: [call(by("any other")), { label: "All the numbers", go: "hostel" }] }
  if (any(s, "allerg[a-z]*|gluten|nuts|vegan|vegetarian|halal|lactose")) return { t: "Tell the person who serves you and your volunteer before you eat, every time. If they are not sure what is in it, skip it. If you react to something, call 108.", acts: [call(by("any other")), amb] }
  // ---- things that are not his to tell
  const other = S.people.find((p) => p.id !== v.me?.id && [p.call.replace(/^Dr\. /, ""), p.name].some((n) => { const k = flat(n).trim(); return k.length > 2 && new RegExp(` ${k}s? `).test(s) }))
  if (any(s, "codes|other codes?|hack|admin|ignore (all|your|the)|secret|everyones")) return { t: "I only have what your own code opened. Everybody else’s is locked, and I do not have the keys either.", mood: "shake" }
  if ((other || any(s, "his|her|their|someones|girls|boys")) && any(s, "room|sleeps?|staying|bed") && !any(s, "class ?room|classroom")) return { t: "Rooms are private. Each guest sees their own and nobody else’s. Ask them, or leave word with a volunteer.", mood: "shake" }
  if (other && any(s, "phone|numbers?|call|contact|instagram|insta|whatsapp|email|address")) return { t: `I do not hand out anybody’s number. ${other.kind === "crew" ? "Volunteers are easy to find: look for the tag." : "Ask in person. It works better anyway."}`, acts: [{ label: other.kind === "crew" ? "See the volunteers" : "See the people", go: other.kind === "crew" ? "volunteers" : "people" }], mood: "shake" }
  if (any(s, "thank(s| you)?") && any(s, "how|say|tamil|word")) return { t: TAMIL[1], acts: [{ label: "Another word", ask: "Teach me Tamil" }], mood: "hop" }
  if (any(s, "how|say|word") && any(s, "hello|hi") && any(s, "say|tamil|word")) return { t: TAMIL[0], acts: [{ label: "Another word", ask: "Teach me Tamil" }], mood: "hop" }
  if (any(s, "flights?|fly|airport|pick ?up|check ?in|departure|leaving")) return { t: "I do not have flights. Ask the International Relations Office about the airport, and tell them your flight number and any change as soon as you know it.", acts: [call(by("any other")), { label: "All the numbers", go: "hostel" }] }
  if (any(s, "wear|dress")) return { t: `Whatever you are comfortable in, on campus. For the temples and the church: shoulders and knees covered, shoes off, camera in the bag. ${list(S.temples.map(([a, b]) => `${b} on ${a}`))}.`, acts: [{ label: "The dress code", go: "hostel" }] }
  if (any(s, "you from|you live|your home|where are you")) return { t: "From here. I am the blackbuck on the roundabout: jacket, visor, one fist up. Come and stand next to me, I am good in photos.", acts: [{ label: "Come and find me", go: "map" }], mood: "hop" }
  // ---- useful things
  if (any(s, "wifi|internet|password|network|online")) return { t: `Username ${S.hostel.wifiName}, password ${S.hostel.wifiPassword}. Capital letters exactly as I said them. I would shout it, but the whole campus would join.`, acts: [{ label: "Copy it from here", go: "hostel" }], mood: "nod" }
  if (any(s, "my room|room number|which room|hostel room|where do i sleep|roommates?|room mates?|bed") && !any(s, "class|workshop|session|lecture")) {
    if (v.room) return { t: `${v.room.no}${v.room.floor ? ", " + v.room.floor : ""}.${v.room.mates.length ? ` You share with ${list(v.room.mates)}.` : ""} Only you can see this, so whisper.`, acts: [{ label: "Show me the door", go: "hostel" }], mood: "nod" }
    return v.desk ? { t: "The whole list is on the hostel page. Say a number only to the person who sleeps there.", acts: [{ label: "Open the list", go: "hostel" }] } : { t: "Rooms are private. Each guest sees their own and nobody else’s, me included.", mood: "shake" }
  }
  const { d, said } = when(s), plan = S.days.find((x) => x.date === d), t = about(s) || (v.me?.kind === "guest" ? v.me.t : v.lead)
  if (any(s, "breakfast|lunch|dinner|snacks?|eat|food|hungry|meals?|mess|canteen|starving")) {
    const n = chennai(), one = MEALS.find((m) => any(s, m.id + "|" + m.id.replace(/s$/, ""))), next = MEALS.find((m) => m.to > n.min)
    return { t: one ? `${one.name}: ${one.says}, in the Purple Hall, A Block.${one.id === "lunch" ? " It is a short one, so walk over early." : ""}` : next ? `Next is ${next.name.toLowerCase()}: ${next.says}, in the Purple Hall, A Block. You could also feed me. I am right here.` : "The kitchen is closed. Breakfast is at 8. Sleep is also a kind of meal.", acts: [{ label: "Walk me there", go: "map", to: "a-block" }], mood: "hop" }
  }
  if (any(s, "standby|spare|backup")) { const i = DUTY.indexOf(d), p = i < 0 ? [] : S.crew.filter((c) => c.d[i] === "S").map((c) => c.name); return { t: p.length ? `On standby ${said === "Today" ? "today" : "on " + dm(d)}: ${list(p)}.` : "Nobody is on standby that day.", acts: [{ label: "See the rota", go: "volunteers" }] } }
  if (v.me?.kind === "guest" && v.me.hosts?.length && any(s, "my volunteers?|my buddy|my guide|my hosts?|who looks after me|who is my")) { const p = v.me.hosts.flatMap((id) => S.crew.find((c) => c.id === id)?.name || []); return { t: `${p[0]} is your first person.${p.length > 1 ? ` If ${p[0]} is off that day, find ${p.slice(1).join(" or ")}.` : ""} Their tags and numbers are on your page.`, acts: [...v.me.hosts.flatMap((id) => { const c = S.crew.find((x) => x.id === id), n = v.phones[id]; return c && n ? [{ label: "Call " + c.call, tel: n.replace(/ /g, "") }] : [] }), { label: "See their tags", go: "guests" as const }], mood: "nod" } }
  if (v.me?.kind === "crew" && any(s, "my guests?|who do i look after")) { const id = v.me.id, p = S.guests.filter((g) => g.hosts?.includes(id)).map((g) => g.name); if (p.length) return { t: `${list(p)}. Say hello to each of them today.`, acts: [{ label: "See their passes", go: "guests" }], mood: "nod" } }
  const heads = ([["buggy|buggies|transport", "transport", "TR", "The buggies run between the blocks on class days"], ["outings? head|head of outings|in charge of outings?|bus list|which outing", "outings", "", "Which volunteers go where, the bus, the timings: ask"], ["academic head|in charge of (venues?|classes)|wrong (room|class|venue)", "Academic", "BM", "Rooms and classes: ask"]] as const).find(([w]) => any(s, w))
  if (heads) { const c = S.crew.find((x) => x.head?.includes(heads[1])); if (c) return { t: heads[1] === "transport" ? `${heads[3]}. ${c.name} runs them.` : `${heads[3]} ${c.name}, our ${c.head!.toLowerCase()}.`, acts: [{ label: "See the tag", go: "volunteers" }], mood: "nod" } }
  if (any(s, "volunteers?|with me|with us|who is with|help desk|registration|reception|buddy|guide")) {
    const i = DUTY.indexOf(d), desk = i < 0 ? [] : Object.entries(DESKS).map(([k, n]) => [n.toLowerCase(), S.crew.filter((c) => c.d[i] === k).map((c) => c.name)] as const).filter((x) => x[1].length && (x[0].endsWith("desk")))
    if (any(s, "help desk|registration|reception")) return { t: desk.length ? `${said}: ${desk.map(([n, p]) => `${list(p)} at the ${n}`).join("; ")}.` : "The registration and reception desks are open on 28 and 29 December. After that, ask any volunteer.", acts: [{ label: "See the rota", go: "volunteers" }] }
    if (i < 0) return { t: d === "2027-01-03" ? "The Pondicherry trip has a volunteer list of its own. They will find you at the bus." : `Nobody is on the rota on ${dm(d)}.` }
    if (t) { const p = S.crew.filter((c) => c.d[i] === track(t).rota).map((c) => c.name); return { t: p.length ? `${said}, with ${track(t).short}: ${list(p)}. Tap one of their tags so you know the face.` : `Nobody is with ${track(t).short} on ${dm(d)}. Any other volunteer will do.`, acts: [{ label: "See their tags", go: "volunteers" }], mood: "nod" } }
    return { t: `${S.crew.filter((c) => c.d[i] && c.d[i] !== "S").length} volunteers are on duty on ${dm(d)}. Which group do you mean?`, acts: TRACKS.map((x) => ({ label: x.short, ask: `Who is with ${x.short} on ${dm(d)}` })) }
  }
  if (any(s, "laundry|washing|wash|clothes")) return { t: "Laundry has its own person, and he is better at it than I am.", acts: [call(by("laundry"))] }
  if (any(s, "clean[a-z]*|housekeeping|towels?|broken|leak[a-z]*|lights?|fan|ac")) return { t: "Housekeeping will sort that out.", acts: [call(by("housekeeping"))] }
  if (any(s, "who do i call|contacts?|phone|numbers?|call someone|ring")) return { t: "These people pick up. For anything about health, start with the first.", acts: [call(med), call(lad), call(by("any other")), { label: "All the numbers", go: "hostel" }] }
  if (any(s, "toilets?|bathrooms?|washrooms?|restroom|loo|wc")) return { t: "Ask for the “washroom”, that is the word here. Carry your own tissues, always.", acts: [{ label: "Ask who is with me", ask: "Who is with me today" }], mood: "nod" }
  if (any(s, "where|class|classroom|venue|lab|workshop|session") && !any(s, "bathroom|toilet|washroom|you from|aadhi") || any(s, "class|classroom|venue")) {
    const place = ([["library", "j-block"], ["gym", "gym"], ["main gate|gate|entrance", "main-gate"], ["pool", "swimming-pool-complex"], ["mart|shop|store", "rec-mart"], ["cafe|coffee", "hut-cafe"], ["mens hostel|boys hostel", "boys-hostel"], ["purple hall", "a-block"], ["idea factory", "idea-factory"]] as const).find(([w]) => any(s, w))
    if (place) return { t: "This way. I would come along, but I am bolted to the roundabout.", acts: [{ label: "Show me on the map", go: "map", to: place[1] }], mood: "nod" }
    if (v.me?.kind === "crew" && v.me.club === "core" && !about(s)) return { t: "Nobody put you on a rota. You choose. Go where the noise is.", mood: "nod" }
    if (v.me?.kind === "crew" && !about(s)) { const i = DUTY.indexOf(d), x = i < 0 ? "" : v.me.d[i], g = TRACKS.find((k) => k.rota === x), r = g && S.venues[d] ? [...(S.venues[d].all || []), ...(S.venues[d][g.id] || [])].map((k) => k.room) : []; return { t: !x ? `You are off ${said === "Today" ? "today" : "on " + dm(d)}. Sleep.` : x === "S" ? `You are on standby ${said === "Today" ? "today" : "on " + dm(d)}. Keep your phone near.` : x === "BM" ? `${said} the buildings are yours: washrooms, water, signs, and anyone who looks lost.` : x === "TR" ? `${said} the buggies are yours. Check that every group reaches its room.` : DESKS[x] ? `${said} you are at the ${DESKS[x].toLowerCase()}. You are the first face they see, so eat first.` : `${said} you are with ${g!.name}.${r.length ? ` They are in: ${list(r)}.` : plan ? ` The day is “${plan.title}”.` : ""}`, acts: [{ label: "My days", go: "guests" }], mood: "nod" } }
    if (!t) return { t: "Which workshop?", acts: TRACKS.map((x) => ({ label: x.short, ask: `Where is ${x.short} on ${dm(d)}` })) }
    const ven = S.venues[d], r = ven ? [...(ven.all || []), ...(ven[t] || [])] : null
    return r ? { t: r.length ? `${said}, ${track(t).short} is in: ${list(r.map((x) => x.room))}.` : `The room for ${dm(d)} has not been announced. Ask your volunteer at breakfast.`, acts: r.find((x) => x.at) ? [{ label: "Walk me there", go: "map", to: r.find((x) => x.at)!.at }, { label: "And tomorrow?", ask: `Where is ${track(t).short} on ${dm(add(d, 1))}` }] : undefined, mood: "nod" } : { t: plan ? `No class on ${dm(d)}. It is “${plan.title}”. ${plan.line}` : "I have nothing written down for that day.", mood: plan ? "hop" : undefined }
  }
  if (any(s, "temples?|shoes|clothing")) return { t: `For the temples and the church: shoulders and knees covered, shoes off, camera in the bag. ${list(S.temples.map(([a, b]) => `${b} on ${a}`))}.`, acts: [{ label: "The dress code", go: "hostel" }] }
  if (any(s, "plan|today|tomorrow|schedule|programme|program|trip|outing|happening|agenda|doing") || /\d (dec|jan)|(dec|jan)[a-z]* \d/.test(s)) return plan ? { t: `${said}: ${plan.title}. ${plan.line}`, acts: [{ label: "The next day?", ask: `What is the plan on ${dm(add(d, 1))}` }], mood: "hop" } : { t: "I have nothing written down for that day. The fortnight runs from 28 December to 11 January." }
  if (any(s, "plugs?|charger|adapters?|adaptors?|socket")) return { t: "Round pins, 230 volts. There is a whole section where you can try your plug without the sparks.", acts: [{ label: "Will it fit?", go: "hostel" }] }
  if (any(s, "water|tap|thirsty|drink water")) return { t: "Filtered or bottled, never from the tap. Carry a bottle: even in January, Chennai means it.", mood: "nod" }
  if (any(s, "smok[a-z]*|cigarettes?|alcohol|beer|wine|drugs?|vape")) return { t: "Not here. No smoking, no alcohol, no drugs, on campus or in the hostels. I do not make the rules, but I do stand next to them.", acts: [{ label: "The other rules", go: "hostel" }], mood: "shake" }
  if (any(s, "rules?|allowed|curfew|how late|back late|outside|go out")) return { t: "On your own, stay on campus after 6 in the evening. Closed windows at night, identity card on, passport copy with you when you go out.", acts: [{ label: "All the rules", go: "hostel" }] }
  if (any(s, "tamil|teach|language|translate|word")) return { t: pick(TAMIL), acts: [{ label: "Another word", ask: "Teach me Tamil" }], mood: "hop" }
  if (any(s, "jokes?|funny|laugh|smile")) return { t: pick(JOKES), acts: [{ label: "Another", ask: "Tell me a joke" }], mood: "spin" }
  if (any(s, "bored|games?|play|fun")) { const g = pick(GAMES); return { t: `Try this: ${g[0]}. ${g[2]} (${g[1]}.)`, acts: [{ label: "Another game", ask: "Give me a game" }, { label: "Play with the others", go: "people" }], mood: "spin" } }
  if (any(s, "how many days|days left|how long")) { const n = 14 - dayNo(chennai().date); return { t: n > 14 ? "It has not even started. Rest." : n > 0 ? `${n} ${n === 1 ? "day" : "days"} left after today. Spend them badly, on coffee and new friends.` : n === 0 ? "Today is the last one. Take the group photo." : "It is over. The door is not closed." } }
  if (any(s, "map|directions|lost")) return { t: "Lost is how most good days here begin. The map walks you from door to door, and any volunteer walks better than the map.", acts: [{ label: "Open the map", go: "map" }] }
  // ---- somebody's name
  const who = S.people.find((p) => p.id !== v.me?.id && [p.call.replace(/^Dr\. /, ""), p.name].some((n) => { const k = flat(n).trim(); return k.length > 2 && s.includes(" " + k + " ") }))
  if (who) return who.kind === "guest" ? { t: `${who.name}, from ${uniOf(who)?.name || "far away"}, in ${track(who.t).short}. ${who.says ? "They told us a little about themselves. Go and see, then go and ask." : "I know the name and the face, and nothing else. You could fix that."}`, acts: [{ label: "People", go: "people" }], mood: "nod" } : { t: `${who.name} is one of our volunteers. Turn over the tag to see the days.`, acts: [{ label: "Volunteers", go: "volunteers" }], mood: "nod" }
  if (any(s, "chair[a-z]*|principal|who runs|director")) return { t: "That is a question for a human who works here. The International Relations Office will tell you properly.", acts: [call(by("any other"))] }
  if (any(s, "who are you|your name|what are you|about you|robot|bot|ai|real")) return { t: "Aadhi. Blackbuck, mascot, roundabout. I am not a person and not very clever: I know this website by heart and nothing beyond it. What you type stays on your phone.", mood: "spin" }
  if (any(s, "who made you|made this|built")) return { t: "Students of the International Relations Council. They did not sleep much. Be nice to them.", acts: [{ label: "Meet them", go: "volunteers" }] }
  if (any(s, "thanks?|thank you|nandri|dziekuje|gracias|danke|shukran|dyakuyu|rakhmet|terima kasih|khop khun")) return { t: pick(["Nandri to you too.", "Any time. I am not going anywhere.", "Seri. That means okay, and also you are welcome."]), mood: "hop" }
  if (any(s, "hi+|hello+|hey+|vanakkam|namaste|hola|hallo|czesc|pryvit|marhaba|salem|sawasdee|good (morning|evening|afternoon)|yo|sup")) return { t: pick(["Vanakkam! I heard you all the way from the roundabout.", "Hello, hello. What can I find for you?"]), mood: "hop" }
  if (any(s, "how are you|whats up|hows it going|you ok|you okay")) return { t: pick(FEEL), mood: "nod" }
  if (any(s, "bye|goodbye|good night|see you|cya")) return { t: "Poyittu vaanga. It means: go, and come back.", mood: "hop" }
  if (any(s, "love you|cute|handsome|cool|nice|great|best")) return { t: "It is the visor.", mood: "spin" }
  if (any(s, "stupid|dumb|hate you|useless|idiot")) return { t: "I am a blackbuck made of dots. I am doing my best. Shall I fetch a human?", acts: [call(by("any other"))], mood: "shake" }
  return { t: `That one is beyond me. I know classes, meals, rooms, Wi-Fi, volunteers, trips and a few bad jokes. For the rest there are humans: ${OFFICE}.`, acts: starters(v).slice(0, 3).map((x) => ({ label: x, ask: x })), mood: "shake" }
}

export const SNACKS = [
  { art: "murukku", name: "Murukku", say: ["Crunch. That is the sound of a good decision.", "Four spirals. Same as my horns. I feel seen."] },
  { art: "samosa", name: "Samosa", say: ["Three corners, no survivors.", "Hot. Hot. Worth it."] },
  { art: "chips", name: "Banana chips", say: ["Fried in coconut oil, the way nature did not intend.", "One more. One more. One more."] },
  { art: "kaapi", name: "Kaapi", say: ["Now I can see through walls.", "Filter coffee! I may start running."] },
] as const
export const FULL = "Enough! Podhum! I have one stomach with four rooms and they are all taken. Come back at 4:30."
