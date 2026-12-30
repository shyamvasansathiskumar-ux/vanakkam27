export type Uni = { name: string; city: string; country: string; hello: string; tz: string; at: [number, number] }
export const UNIS = {
  auk: { name: "American University Kyiv", city: "Kyiv", country: "Ukraine", hello: "Вітаємо", tz: "Europe/Kiev", at: [30.52, 50.45] },
  mut: { name: "Mahanakorn University of Technology", city: "Bangkok", country: "Thailand", hello: "ยินดีต้อนรับ", tz: "Asia/Bangkok", at: [100.5, 13.75] },
  uag: { name: "Universidad Autónoma de Guadalajara", city: "Guadalajara", country: "Mexico", hello: "Bienvenidos", tz: "America/Mexico_City", at: [-103.35, 20.67] },
  uabc: { name: "Universidad Autónoma de Baja California", city: "Baja California", country: "Mexico", hello: "Bienvenidos", tz: "America/Tijuana", at: [-116.6, 31.87] },
  galala: { name: "Galala University", city: "Galala City", country: "Egypt", hello: "أهلاً وسهلاً", tz: "Africa/Cairo", at: [32.38, 29.45] },
  inno: { name: "InnoTech University", city: "Almaty", country: "Kazakhstan", hello: "Қош келдіңіз", tz: "Asia/Almaty", at: [76.92, 43.24] },
  tud: { name: "TU Dortmund University", city: "Dortmund", country: "Germany", hello: "Willkommen", tz: "Europe/Berlin", at: [7.47, 51.51] },
  usm: { name: "University of Southampton Malaysia", city: "Johor", country: "Malaysia", hello: "Selamat datang", tz: "Asia/Kuala_Lumpur", at: [103.76, 1.49] },
  puls: { name: "Poznań University of Life Sciences", city: "Poznań", country: "Poland", hello: "Witamy", tz: "Europe/Warsaw", at: [16.93, 52.41] },
} satisfies Record<string, Uni>
export type UniId = keyof typeof UNIS
export const uniOf = (g: { uni?: UniId }): Uni | undefined => (g.uni ? UNIS[g.uni] : undefined)

/** Volunteers' clubs. A volunteer with no club yet has "Volunteer" on the tag. */
export const CLUBS: Record<string, string> = { core: "Core volunteers", irc: "International Relations Council", atrium: "Atrium", debate: "Debating Union", mun: "Model United Nations" }
export const DEPT: Record<string, string> = { BT: "Biotechnology", CSE: "Computer Science", ECE: "Electronics and Communication", MECH: "Mechanical", AIML: "AI and Machine Learning", CSBS: "Computer Science and Business Systems", "CSE (Cyber)": "Computer Science, Cyber Security" }
/** The officers of the International Relations Council who have a tag of their own design. */
export const ROLES: Record<string, string> = { president: "President", vp: "Vice President", treasurer: "Treasurer", secretary: "Joint Secretary", external: "External Relations Head" }
/** The two desks of the first two days, as the rota writes them, and the two jobs on campus that belong to no group. */
export const DESKS: Record<string, string> = { RG: "Registration desk", RC: "Reception desk", BM: "Buildings and help", TR: "Campus buggies" }
export const YEAR = ["", "First", "Second", "Third", "Final"]
/** The thirteen working days, in the order of the rota. */
export const DUTY = ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-02", "2027-01-04", "2027-01-05", "2027-01-06", "2027-01-07", "2027-01-08", "2027-01-09", "2027-01-10", "2027-01-11"]
