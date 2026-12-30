import { ReactNode, createContext, useCallback, useContext, useEffect, useRef, useState } from "react"
import { COBALT, Gl, INK, INK_FRAG, LOADER_FRAG, PAPER, YELLOW, drawInk, makeGl, releaseGl } from "../lib/ink"
import { ART, lit } from "../lib/pixel"
import { FINDS, FindId, allFound, forget, isFound, onFind, useFinds } from "../lib/store"
import { useVault } from "../lib/vault"
import { Buddy } from "./Buddy"
import { CheckIn } from "./CheckIn"
import { clamp01, cx, easeInOut3, easeOut3, rand, still } from "../lib/util"

const LAV: [number, number, number] = [0.561, 0.612, 1]
export const PAGES = [
  { id: "welcome", label: "Welcome", ground: YELLOW },
  { id: "guests", label: "Passes", ground: INK },
  { id: "programme", label: "My programme", ground: PAPER },
  { id: "people", label: "People", ground: LAV },
  { id: "volunteers", label: "Volunteers", ground: COBALT },
  { id: "hostel", label: "Hostel", ground: PAPER },
  { id: "map", label: "Campus map", ground: YELLOW },
] as const
export type PageId = (typeof PAGES)[number]["id"]
/** People who run a programme have a page of their own where everyone else has the passes. */
export const usePages = () => { const { lead } = useVault(); return PAGES.filter((p) => p.id !== (lead ? "guests" : "programme")) }
const read = (): PageId => PAGES.find((p) => p.id === location.hash.replace(/^#\/?/, "").split("/")[0])?.id || "welcome"

type Nav = { page: PageId; go: (p: PageId, at?: { x: number; y: number }) => void; checkIn: () => void }
const Ctx = createContext<Nav>({ page: "welcome", go: () => {}, checkIn: () => {} })
export const useNav = () => useContext(Ctx)
export const NavCtx = Ctx

/** A scanned code arrives as #/in/CODE. It is taken out of the address at once, so sharing the page never shares the code. */
function scanned(): string | null {
  const m = location.hash.match(/^#\/?in(?![a-z])(?:\/([^/?]*))?/i)
  if (!m) return null
  try { history.replaceState(null, "", location.pathname + location.search + "#/guests") } catch { location.hash = "/guests" }
  try { return decodeURIComponent(m[1] || "") } catch { return m[1] || "" }
}
const first = scanned()

export function CheckInButton({ className, children }: { className?: string; children: ReactNode }) {
  const { checkIn } = useNav()
  return <button type="button" className={className} onClick={checkIn}>{children}</button>
}

export function Link({ to, className, children, onGo, current }: { to: PageId; className?: string; children: ReactNode; onGo?: () => void; current?: boolean }) {
  const { go } = useContext(Ctx)
  return (
    <a href={"#/" + to} className={className} aria-current={current ? "page" : undefined} onClick={(e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return
      e.preventDefault(); onGo?.()
      const r = e.currentTarget.getBoundingClientRect()
      go(to, e.clientX ? { x: e.clientX, y: e.clientY } : { x: r.left + r.width / 2, y: r.top + r.height / 2 })
    }}>{children}</a>
  )
}

export const Mark = () => (
  <svg viewBox="0 0 24 24" className="mark" aria-hidden="true"><g fill="currentColor"><circle cx="12" cy="12" r="3.2" /><circle cx="5" cy="5" r="3" /><circle cx="19" cy="5" r="3" /><circle cx="5" cy="19" r="3" /><circle cx="19" cy="19" r="3" /></g></svg>
)
export function Pixels({ art }: { art: string }) {
  const a = ART[art]
  return <svg className="px" viewBox={`0 0 ${a[0].length} ${a.length}`} aria-hidden="true">{lit(a).map(([x, y]) => <rect key={x + "," + y} x={x} y={y} width=".84" height=".84" fill="currentColor" />)}</svg>
}

/** Opening: a dot, a mark of five dots, then a flood of yellow. Once per visit. */
function Loader({ done }: { done: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [gone, setGone] = useState(false)
  useEffect(() => {
    const c = ref.current!
    let seen = false
    try { seen = sessionStorage.getItem("ccc27.in") === "1"; sessionStorage.setItem("ccc27.in", "1") } catch { /* fine */ }
    const g = seen || still() || read() !== "welcome" ? null : makeGl(c, LOADER_FRAG)
    if (!g) { setGone(true); done(); return }
    const d = Math.min(window.devicePixelRatio || 1, 1.5)
    c.width = innerWidth * d; c.height = innerHeight * d
    let raf = 0, told = false
    const t0 = performance.now()
    const f = (n: number) => {
      const t = (n - t0) / 1000
      raf = requestAnimationFrame(f)
      g.gl.viewport(0, 0, c.width, c.height)
      g.gl.uniform2f(g.u("uRes"), c.width, c.height); g.gl.uniform1f(g.u("uDpr"), d); g.gl.uniform1f(g.u("uT"), t)
      g.gl.drawArrays(g.gl.TRIANGLES, 0, 3)
      c.style.opacity = String(1 - easeOut3(clamp01((t - 2.45) / 0.35)))
      if (t > 2.4 && !told) { told = true; done() }
      if (t > 2.85) { cancelAnimationFrame(raf); setGone(true) }
    }
    raf = requestAnimationFrame(f)
    return () => { cancelAnimationFrame(raf); releaseGl(g) }
  }, [])
  return gone ? null : <canvas ref={ref} className="loader" aria-hidden="true" />
}

export function Shell({ render }: { render: (p: PageId, ready: boolean) => ReactNode }) {
  const [page, setPage] = useState<PageId>(read)
  const [ready, setReady] = useState(false)
  const [menu, setMenu] = useState(false)
  const [card, setCard] = useState(false)
  const [tone, setTone] = useState("yellow")
  const [hide, setHide] = useState(false)
  const [ask, setAsk] = useState<{ code: string; k: number } | null>(first === null ? null : { code: first, k: 0 }), { status, me, lead, greet, shared, phones } = useVault(), pages = usePages()
  const flood = useRef<HTMLCanvasElement>(null), floodGl = useRef<Gl | null>(null), busy = useRef(false)
  const finds = useFinds()

  // changing page: ink spreads from where you pressed, in the colour of the page you are going to
  const go = useCallback((p: PageId, at = { x: innerWidth / 2, y: 0 }) => {
    setMenu(false)
    if (busy.current) return
    if (p === page) { scrollTo({ top: 0, behavior: still() ? "auto" : "smooth" }); return }
    const land = () => { try { history.pushState(null, "", "#/" + p) } catch { location.hash = "/" + p } setPage(p); scrollTo(0, 0) }
    const c = flood.current!
    c.style.display = "block"
    const g = still() ? null : (floodGl.current ||= makeGl(c, INK_FRAG))
    if (!g) { c.style.display = "none"; land(); return }
    busy.current = true
    const d = Math.min(devicePixelRatio || 1, 1), W = innerWidth, H = innerHeight
    c.width = W * d; c.height = H * d
    const far = Math.max(Math.hypot(at.x, at.y), Math.hypot(W - at.x, at.y), Math.hypot(at.x, H - at.y), Math.hypot(W - at.x, H - at.y)) * 1.12
    const ink = PAGES.find((x) => x.id === p)!.ground, t0 = performance.now()
    let landed = false
    const f = (n: number) => {
      const t = (n - t0) / 1000, k = easeInOut3(clamp01(t / 0.72)), drops = [{ x: at.x, y: at.y, r: 10 + far * k }]
      for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283 + rand(i) * 0.3, w = 0.72 + rand(i + 9) * 0.5; drops.push({ x: at.x + Math.cos(a) * far * k * w, y: at.y + Math.sin(a) * far * k * w, r: far * k * (0.16 + rand(i + 4) * 0.16) }) }
      if (t < 0.8) drawInk(g, d, drops, ink, t)
      else { if (!landed) { landed = true; land() } c.style.opacity = String(1 - clamp01((t - 0.86) / 0.22)) }
      if (t < 1.1) requestAnimationFrame(f)
      else { c.style.display = "none"; c.style.opacity = "1"; busy.current = false }
    }
    requestAnimationFrame(f)
  }, [page])

  useEffect(() => { const f = () => { const c = scanned(); if (c !== null) setAsk({ code: c, k: Date.now() }); setMenu(false); setPage(read()); scrollTo(0, 0) }; addEventListener("popstate", f); return () => removeEventListener("popstate", f) }, [])
  useEffect(() => { document.title = page === "welcome" ? "Code. Create. Connect. ’27" : PAGES.find((p) => p.id === page)!.label + ", Code. Create. Connect. ’27" }, [page])
  // the bar takes the colour of whatever is under it, and steps aside while you read down
  useEffect(() => {
    let y0 = scrollY, raf = 0
    setHide(false) // a new page always starts with the bar in place, even one that cannot scroll
    const f = () => {
      raf = 0
      const y = scrollY
      if (Math.abs(y - y0) > 6) { setHide(y > y0 && y > 120); y0 = y }
      for (const el of document.elementsFromPoint(innerWidth / 2, 34)) { const t = el.closest<HTMLElement>("main [data-tone]"); if (t) { setTone(t.dataset.tone!); break } }
    }
    const on = () => { if (!raf) raf = requestAnimationFrame(f) }
    f()
    const t = setTimeout(f, 60), i = setInterval(f, 700)
    addEventListener("scroll", on, { passive: true })
    return () => { removeEventListener("scroll", on); clearTimeout(t); clearInterval(i); cancelAnimationFrame(raf) }
  }, [page])
  useEffect(() => {
    if (!menu && !card) return
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") { setMenu(false); setCard(false) } }
    addEventListener("keydown", k); return () => removeEventListener("keydown", k)
  }, [menu, card])

  return (
    <Ctx.Provider value={{ page, go, checkIn: () => { setMenu(false); setAsk({ code: "", k: Date.now() }) } }}>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById("main")?.focus() }}>Skip to the page</a>
      <header className="bar" data-tone={menu ? "ink" : tone} data-hide={hide && !menu ? "" : undefined}>
        <Link to="welcome" className="brand"><Mark /><span>Code. Create. Connect.</span></Link>
        <nav aria-label="Pages" className="pills">{pages.map((p) => <Link key={p.id} to={p.id} current={p.id === page} className="pill">{p.label}</Link>)}</nav>
        <div className="bar-end">
          {status === "open" ? !lead && <Link to="guests" className="pill is-in">{me ? (me.kind === "crew" ? "My tag" : "My pass") : greet ? "Overview" : "Desk"}</Link> : status === "shut" && <CheckInButton className="pill is-in">Check in</CheckInButton>}
          {!lead && <button type="button" className="pill finds" onClick={() => setCard(true)} aria-label={`Hidden things found: ${finds.length} of ${FINDS.length}`}>
            <svg viewBox="0 0 11 11" aria-hidden="true">{FINDS.map((f, i) => <rect key={f.id} x={(i % 3) * 4} y={Math.floor(i / 3) * 4} width="3" height="3" fill="currentColor" opacity={finds.includes(f.id) ? 1 : 0.28} />)}</svg>
            {finds.length} found
          </button>}
          <button type="button" className="pill menu-btn" aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? "Close" : "Menu"}</button>
        </div>
      </header>
      {menu && <nav className="sheet" aria-label="All pages">{pages.map((p) => <Link key={p.id} to={p.id} current={p.id === page}>{p.label}</Link>)}
        {me?.kind === "guest" && shared && <ul className="sheet-call" aria-label="Your volunteers">{(me.hosts || []).flatMap((id) => shared.crew.find((c) => c.id === id) || []).map((c) => <li key={c.id}>{phones[c.id] ? <a href={"tel:" + phones[c.id].replace(/ /g, "")}>Call {c.call}</a> : <Link to="guests">{c.call}</Link>}</li>)}</ul>}
      </nav>}
      <main id="main" tabIndex={-1} key={page}>{render(page, ready)}</main>
      <canvas ref={flood} className="flood" aria-hidden="true" />
      <Loader done={() => setReady(true)} />
      {ask && <CheckIn key={ask.k} code={ask.code} close={() => setAsk(null)} done={() => { const to = lead ? "programme" : "guests"; setAsk(null); if (page !== to) go(to); else scrollTo(0, 0) }} />}
      <Buddy page={page} />
      {card && <Card close={() => setCard(false)} />}
      <Toast open={() => setCard(true)} />
    </Ctx.Provider>
  )
}

function Toast({ open }: { open: () => void }) {
  const [id, set] = useState<FindId | null>(null)
  useEffect(() => { let t = 0; const off = onFind((x) => { set(x); clearTimeout(t); t = window.setTimeout(() => set(null), 5200) }); return () => { off(); clearTimeout(t) } }, [])
  const f = FINDS.find((x) => x.id === id)
  return (
    <div className="toast-slot" role="status">
      {f && <button type="button" key={f.id} className="toast" onClick={() => { open(); set(null) }}><Pixels art={f.id} /><span><b>{allFound() ? "That’s all nine" : f.name}</b>{allFound() ? "There is a letter for you on the card." : f.got}</span></button>}
    </div>
  )
}

function Card({ close }: { close: () => void }) {
  const finds = useFinds(), all = finds.length === FINDS.length, ref = useRef<HTMLDivElement>(null)
  useEffect(() => { const b = document.activeElement as HTMLElement | null; ref.current?.focus(); document.documentElement.style.overflow = "hidden"; return () => { document.documentElement.style.overflow = ""; b?.focus?.() } }, [])
  return (
    <div className="veil" onPointerDown={(e) => { if (e.target === e.currentTarget) close() }}>
      <div ref={ref} className="card" role="dialog" aria-modal="true" aria-label="Hidden things" tabIndex={-1}>
        <div className="card-top"><div><h2>{all ? "All nine" : "Nine things are hidden on this site"}</h2><p>Every one of them is on this screen. There is nothing to look for on campus or in the hostel.</p></div><button type="button" className="pill" onClick={close}>Close</button></div>
        {all && <div className="letter">
          <p>Dear guest,</p>
          <p>You looked in every corner of this website, and you were kind to the blackbuck. We noticed.</p>
          <p>Chennai rewards people who look twice. Bring that with you, stay with your volunteers, and ask them about anything you spot. When you meet one of us, say “ninety tiles”. We will know what you did.</p>
          <p className="hand">International Relations Council, REC</p>
        </div>}
        <ul className="stamps">{FINDS.map((f) => <li key={f.id} className={cx(isFound(f.id) && "got")}><Pixels art={f.id} /><b>{isFound(f.id) ? f.name : "Not yet"}</b><p>{isFound(f.id) ? f.got : f.hint}</p></li>)}</ul>
        {finds.length > 0 && <button type="button" className="quiet" onClick={forget}>Start the hunt again</button>}
      </div>
    </div>
  )
}
