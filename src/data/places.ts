export type Uni = { name: string; city: string; country: string; hello: string; tz: string }
export const UNIS = {
  auk: { name: "American University Kyiv", city: "Kyiv", country: "Ukraine", hello: "Вітаємо", tz: "Europe/Kiev" },
  mut: { name: "Mahanakorn University of Technology", city: "Bangkok", country: "Thailand", hello: "ยินดีต้อนรับ", tz: "Asia/Bangkok" },
  uag: { name: "Universidad Autónoma de Guadalajara", city: "Guadalajara", country: "Mexico", hello: "Bienvenidos", tz: "America/Mexico_City" },
  uabc: { name: "Universidad Autónoma de Baja California", city: "Baja California", country: "Mexico", hello: "Bienvenidos", tz: "America/Tijuana" },
  galala: { name: "Galala University", city: "Galala City", country: "Egypt", hello: "أهلاً وسهلاً", tz: "Africa/Cairo" },
  inno: { name: "InnoTech University", city: "Almaty", country: "Kazakhstan", hello: "Қош келдіңіз", tz: "Asia/Almaty" },
  tud: { name: "TU Dortmund University", city: "Dortmund", country: "Germany", hello: "Willkommen", tz: "Europe/Berlin" },
  usm: { name: "University of Southampton Malaysia", city: "Johor", country: "Malaysia", hello: "Selamat datang", tz: "Asia/Kuala_Lumpur" },
  puls: { name: "Poznań University of Life Sciences", city: "Poznań", country: "Poland", hello: "Witamy", tz: "Europe/Warsaw" },
} satisfies Record<string, Uni>
export type UniId = keyof typeof UNIS
export const uniOf = (g: { uni?: UniId }): Uni | undefined => (g.uni ? UNIS[g.uni] : undefined)

/** Volunteers' clubs. A volunteer with no club yet has "Volunteer" on the tag. */
export const CLUBS: Record<string, string> = { irc: "International Relations Council", atrium: "Atrium", debate: "Debating Union", mun: "Model United Nations" }
export const DEPT: Record<string, string> = { BT: "Biotechnology", CSE: "Computer Science", ECE: "Electronics and Communication", MECH: "Mechanical", AIML: "AI and Machine Learning", CSBS: "Computer Science and Business Systems", "CSE (Cyber)": "Computer Science, Cyber Security" }
/** The officers of the International Relations Council who have a tag of their own design. */
export const ROLES: Record<string, string> = { president: "President", vp: "Vice President", treasurer: "Treasurer" }
export const YEAR = ["", "First", "Second", "Third", "Final"]
/** The thirteen working days, in the order of the rota. */
export const DUTY = ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-02", "2027-01-04", "2027-01-05", "2027-01-06", "2027-01-07", "2027-01-08", "2027-01-09", "2027-01-10", "2027-01-11"]
