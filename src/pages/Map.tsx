import { useEffect, useMemo, useRef, useState } from "react"
import * as THREE from "three"
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js"
import raw from "../data/campus.json"
import { TRACKS, TrackId, Venue, chennai, dm, dow } from "../data/programme"
import { find, trip } from "../lib/store"
import { clamp01, damp, easeInOut3, still } from "../lib/util"
import { useVault } from "../lib/vault"
import { CheckInButton, useNav } from "../parts/Shell"

type V2 = [number, number]
type Bld = { id: string; n: string; c: string; l: number; h: number; p: V2[] }
const CAMPUS = raw as unknown as { b: Bld[]; r: { k: string; w: number; p: V2[] }[]; a: { id: string; k: string; p: V2[] }[]; t: number[][] }
const mid = (p: V2[]): V2 => [p.reduce((a, q) => a + q[0], 0) / p.length, p.reduce((a, q) => a + q[1], 0) / p.length]
const B = new Map(CAMPUS.b.map((b) => [b.id, b]))
const NAME: Record<string, string> = { "main-gate": "Main gate", "a-block": "A Block", "b-block": "B Block", "c-block": "C Block", "d-block": "D Block", "i-block": "I Block and TIFAC", "j-block": "J Block and Library", "idea-factory": "Idea Factory", "tech-lounge": "Tech Lounge", "boys-hostel": "Men’s hostel", "ladies-hostel-3": "Ladies Hostel 3", "emerald-hostel": "Emerald Hostel", "ruby-hostel": "Ruby Hostel", "aadhi-statue": "Aadhi", "hut-cafe": "Hut Cafe", "rec-cafe": "REC Cafe", "garden-cafe": "Garden Cafe", "indoor-auditorium": "Indoor Auditorium", "swimming-pool-complex": "Swimming pool", "white-stairs": "White Stairs", "canteen-pg-block": "Canteen, PG Block", "rec-mart": "REC Mart", gym: "Gym", "teachers-hostel": "Faculty quarters", "automobile-block": "Automobile block", "maggi-hotspot": "Maggi Hotspot", "black-buck-cafe": "Black Buck Cafe", dominos: "Domino’s" }
const SAY: Record<string, string> = {
  "main-gate": "Where you come in. Visitor passes are issued here.", "a-block": "The front of the college, with the fountain. All your meals are here, in the Purple Hall.", "b-block": "Electronics and electrical engineering. The Industrial Automation Lab is room B305.", "c-block": "Mechanical and civil engineering.", "d-block": "Information technology, biotechnology and biomedical engineering, eight floors of it.",
  "i-block": "First-year classrooms, TIFAC and the MEMS lab.", "idea-factory": "Studio rooms KFR01 to KFR04.", "j-block": "The library, and the quietest seats on campus.", "aadhi-statue": "The mascot, on his roundabout. The usual meeting point.", "hut-cafe": "Tea, chaat and sandwiches in an open pavilion.", "canteen-pg-block": "The main canteen. The campus medical room is in this building.", "white-stairs": "Three long steps beside the ground, for sitting on.", "garden-cafe": "Dosas in a garden.", "rec-mart": "Notebooks, snacks and printing, from 9 am to 5 pm.", "indoor-auditorium": "Indoor courts, table tennis and carrom.",
}
const SHOWN = ["main-gate", "a-block", "b-block", "c-block", "idea-factory", "i-block", "j-block", "boys-hostel", "emerald-hostel", "ladies-hostel-3", "ruby-hostel", "aadhi-statue", "hut-cafe", "indoor-auditorium", "canteen-pg-block", "d-block"]
const ALL = [...SHOWN, ...CAMPUS.b.map((b) => b.id).filter((id) => !SHOWN.includes(id) && !["d-c-bridge", "gym-aadhi-statue"].includes(id))]
const STARTS = [["boys-hostel", "Men’s hostel"], ["ladies-hostel-3", "Ladies Hostel 3"], ["emerald-hostel", "Emerald Hostel"], ["ruby-hostel", "Ruby Hostel"], ["main-gate", "Main gate"], ["a-block", "Purple Hall"]] as const

/* ---- walking routes: every path cut into short steps, joined where they meet, then Dijkstra ---- */
const net = (() => {
  const N: V2[] = [], E: [number, number][][] = [], grid = new Map<string, number[]>(), g = 6
  const near = (x: number, y: number, r: number) => { const o: number[] = []; for (let i = Math.floor((x - r) / g); i <= Math.floor((x + r) / g); i++) for (let j = Math.floor((y - r) / g); j <= Math.floor((y + r) / g); j++) for (const k of grid.get(i + "," + j) || []) if (Math.hypot(N[k][0] - x, N[k][1] - y) <= r) o.push(k); return o }
  const node = (x: number, y: number) => { const e = near(x, y, 0.6)[0]; if (e !== undefined) return e; N.push([x, y]); E.push([]); const k = Math.floor(x / g) + "," + Math.floor(y / g); grid.set(k, [...(grid.get(k) || []), N.length - 1]); return N.length - 1 }
  const link = (a: number, b: number) => { if (a === b || E[a].some((x) => x[0] === b)) return; const d = Math.hypot(N[a][0] - N[b][0], N[a][1] - N[b][1]); E[a].push([b, d]); E[b].push([a, d]) }
  for (const r of CAMPUS.r) { let last = -1; for (let i = 0; i < r.p.length - 1; i++) { const a = r.p[i], b = r.p[i + 1], m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)); for (let k = 0; k <= m; k++) { const id = node(a[0] + ((b[0] - a[0]) * k) / m, a[1] + ((b[1] - a[1]) * k) / m); if (last >= 0) link(last, id); last = id } } }
  N.forEach((p, i) => near(p[0], p[1], 4.4).forEach((j) => link(i, j)))
  const close = (p: V2[]) => { let best = 0, bd = 1e9; N.forEach((q, i) => { p.forEach((a, k) => { const b = p[(k + 1) % p.length], L = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, t = clamp01(((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / (L || 1)), d = Math.hypot(a[0] + (b[0] - a[0]) * t - q[0], a[1] + (b[1] - a[1]) * t - q[1]); if (d < bd) { bd = d; best = i } }) }); return best }
  return { N, E, close }
})()
function route(a: string, b: string): { p: V2[]; m: number } {
  const { N, E, close } = net, s = close(B.get(a)!.p), t = close(B.get(b)!.p), D = new Float64Array(N.length).fill(1e9), from = new Int32Array(N.length).fill(-1), done = new Uint8Array(N.length)
  D[s] = 0
  for (;;) { let u = -1; for (let i = 0; i < N.length; i++) if (!done[i] && D[i] < 1e9 && (u < 0 || D[i] < D[u])) u = i; if (u < 0 || u === t) break; done[u] = 1; for (const [v, w] of E[u]) if (D[u] + w < D[v]) { D[v] = D[u] + w; from[v] = u } }
  const p: V2[] = []; for (let k = t; k >= 0; k = from[k]) p.unshift(N[k])
  return { p, m: D[t] < 1e9 ? D[t] : 0 }
}

function makeScene(host: HTMLElement, cv: HTMLCanvasElement, tags: HTMLElement, pick: (id: string) => void) {
  const quiet = still(), R = new THREE.WebGLRenderer({ canvas: cv, antialias: true })
  R.outputColorSpace = THREE.LinearSRGBColorSpace
  const managed = THREE.ColorManagement.enabled; THREE.ColorManagement.enabled = false
  const col = (h: string) => new THREE.Color(h), flat = (c: string) => new THREE.MeshBasicMaterial({ color: col(c), side: THREE.DoubleSide })
  const S = new THREE.Scene(); S.background = col("#f6d400")
  const cam = new THREE.PerspectiveCamera(26, 1, 60, 7000), ctl = new OrbitControls(cam, cv)
  Object.assign(ctl, { enableDamping: true, dampingFactor: 0.08, minPolarAngle: 0.02, maxPolarAngle: 1.22, minDistance: 200, maxDistance: 3200, zoomSpeed: 0.7 })
  const sheet = (p: V2[], y: number, c: string) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(p.map((q) => new THREE.Vector2(q[0], -q[1])))), flat(c)); m.rotation.x = -Math.PI / 2; m.position.y = y; S.add(m) }
  for (const a of CAMPUS.a) a.id === "campus-grounds" ? sheet(a.p, -0.5, "#ffe552") : sheet(a.p, a.k === "water" ? 1.1 : a.k === "pitch" ? 0.6 : a.id === "central-grassy-ground" ? 0.2 : 0, a.k === "water" ? "#2236d9" : a.k === "pitch" ? "#e3bd00" : a.k === "lawn" ? "#fff0a0" : "#f0ca00")
  const ribbon = (p: V2[], w: number, y: number, mat: THREE.Material) => {
    const v: number[] = [], ix: number[] = []
    p.forEach((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / l) * w * 0.5, nz = ((b[0] - a[0]) / l) * w * 0.5; v.push(q[0] + nx, y, q[1] + nz, q[0] - nx, y, q[1] - nz); if (i) { const k = i * 2; ix.push(k - 2, k, k - 1, k - 1, k, k + 1) } })
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix)
    const m = new THREE.Mesh(g, mat); S.add(m); return m
  }
  const road = flat("#f4f5fa"); CAMPUS.r.forEach((r, i) => ribbon(r.p, Math.max(2.4, r.w), 0.9 + i * 0.004, road))
  { const gr = CAMPUS.a.find((a) => a.id === "campus-grounds"); if (gr) ribbon([...gr.p, gr.p[0]], 2.2, 1.6, flat("#0d0d0d")) }
  // buildings: white boxes with ink windows and outlines; the ones you need turn cobalt
  const solid = new Map<string, { m: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; on: number; to: number }>(), K = 1.15
  for (const b of CAMPUS.b) {
    if (["d-c-bridge", "a-block-fountain", "aadhi-statue", "gym-aadhi-statue"].includes(b.id)) continue
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(b.p.map((q) => new THREE.Vector2(q[0], -q[1]))), { depth: b.h * K, bevelEnabled: false }); g.rotateX(-Math.PI / 2)
    const mat = new THREE.ShaderMaterial({ uniforms: { on: { value: 0 }, lv: { value: b.l }, H: { value: b.h * K } }, vertexShader: "varying vec3 n,w;void main(){n=normal;w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec3 n,w;uniform float on,lv,H;void main(){float top=step(.5,n.y);float sh=smoothstep(-.4,.4,n.x*.55+n.z*.3);vec3 p=mix(mix(vec3(.78,.80,.89),vec3(.93,.94,.975),sh),vec3(1.),top);vec3 b=mix(mix(vec3(.07,.13,.62),vec3(.133,.212,.851),sh),vec3(.22,.31,.96),top);vec3 c=mix(p,b,on);float al=abs(n.x)>abs(n.z)?w.z:w.x;float fy=fract(w.y/H*lv);float fx=fract(al/4.2);float win=(1.-top)*step(1.5,lv)*step(.3,fy)*step(fy,.68)*step(.3,fx)*step(fx,.74);gl_FragColor=vec4(mix(c,mix(vec3(.05),vec3(.965,.83,0.),on),win*.86),1.);}" })
    const m = new THREE.Mesh(g, mat); m.userData.id = b.id; S.add(m); solid.set(b.id, { m, on: 0, to: 0 })
    S.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 25), new THREE.LineBasicMaterial({ color: col("#0d0d0d") })))
  }
  // trees as ink dots
  const trees = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), flat("#cda800"), CAMPUS.t.length), M = new THREE.Matrix4()
  CAMPUS.t.forEach((t, i) => trees.setMatrixAt(i, M.makeScale(t[2] * 0.42, t[2] * 0.42, t[2] * 0.42).setPosition(t[0], t[3] * 0.4, t[1]))); S.add(trees)
  // small things: two blackbuck, one autorickshaw
  const ink = flat("#0d0d0d")
  const put = (g: THREE.Group, geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.z = rz; g.add(o); if (m !== ink) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: col("#0d0d0d") })); e.position.copy(o.position); g.add(e) } }
  const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d)
  const buck = (id: string, s: number) => {
    const [x, z] = mid(B.get(id)!.p), g = new THREE.Group()
    const w = flat("#f4f5fa"), limb = (x: number, y: number, z: number, l: number, r: number, rz: number) => put(g, new THREE.CylinderGeometry(r, r, l, 8), ink, x, y, z, rz)
    put(g, box(9, 4, 9), w, 0, 2, 0); limb(-1.6, 7, 0, 6.4, 0.95, -0.14); limb(1.6, 7, 0, 6.4, 0.95, 0.14); put(g, new THREE.CylinderGeometry(2.6, 1.9, 6, 8), ink, 0, 12.6, 0)
    limb(-3.6, 14.8, 0, 3.6, 0.8, 1.25); limb(-5.1, 17.4, 0, 4.6, 0.75, 0.05); put(g, new THREE.SphereGeometry(1.05, 10, 8), ink, -5.2, 20.2, 0); limb(3.5, 13.6, 0, 4, 0.8, -0.85 + 1.75); limb(3.6, 10.9, 0.4, 3.9, 0.72, -0.75)
    put(g, new THREE.SphereGeometry(1.7, 12, 10), ink, 0, 17.8, 0); put(g, box(3.7, 1.1, 1.6), w, 0, 18.1, 1.1); put(g, box(1.2, 1, 1.6), ink, 0, 17.1, 1.9)
    for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) put(g, box(0.75, 1.1, 0.75), ink, sx * (0.8 + i * 0.28 + (i % 2) * 0.4), 19.6 + i * 0.9, -i * 0.35)
    put(g, new THREE.SphereGeometry(13), new THREE.MeshBasicMaterial({ visible: false }), 0, 13, 0); g.traverse((o) => { o.userData.id = id }); g.children.filter((o) => o instanceof THREE.LineSegments && o.position.y === 13).forEach((o) => g.remove(o))
    g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = 0.8; S.add(g); return g
  }
  const hits: THREE.Object3D[] = [buck("aadhi-statue", 1.9), buck("gym-aadhi-statue", 1.1), ...[...solid.values()].map((x) => x.m)]
  const auto = new THREE.Group(), wheel = (l: number) => new THREE.CylinderGeometry(1.7, 1.7, l, 12).rotateX(Math.PI / 2)
  put(auto, box(10, 4, 6), flat("#ffd400"), 0, 4, 0); put(auto, box(7.5, 5, 5.8), ink, -1, 8.4, 0); put(auto, box(4.6, 3, 6.3), flat("#f4f5fa"), -0.4, 8.7, 0); put(auto, box(9, 1.3, 6.6), flat("#ffd400"), -0.6, 11.5, 0); put(auto, wheel(1.4), ink, 4, 1.7, 0); put(auto, wheel(6.8), ink, -3, 1.7, 0)
  const near = new THREE.Mesh(new THREE.SphereGeometry(14), new THREE.MeshBasicMaterial({ visible: false })); near.position.y = 5; auto.add(near); auto.traverse((o) => { o.userData.id = "auto" }); auto.scale.setScalar(1.3); S.add(auto)
  const stops = ["main-gate", "a-block", "tech-lounge", "j-block", "indoor-auditorium", "boys-hostel", "c-block", "idea-factory", "b-block", "main-gate"], loop: V2[] = stops.slice(1).flatMap((s, i) => route(stops[i], s).p), cum = [0]
  for (let i = 1; i < loop.length; i++) cum.push(cum[i - 1] + Math.hypot(loop[i][0] - loop[i - 1][0], loop[i][1] - loop[i - 1][1]))
  let caught = -1e5, dist = cum[cum.length - 1] * 0.62
  // labels
  const lab = ALL.map((id, rank) => { const el = document.createElement("button"); el.type = "button"; el.className = "tag"; el.textContent = NAME[id] || B.get(id)!.n.split(" · ")[0].split(" (")[0]; if (rank >= SHOWN.length) el.dataset.small = "1"; el.onclick = () => pick(id); tags.append(el); const b = B.get(id)!, [x, z] = mid(b.p); return { id, el, p: new THREE.Vector3(x, id === "aadhi-statue" ? 50 : b.h * K + 5, z), w: 0 } })
  // route
  let rib: THREE.Mesh | null = null, ribT = 1, rp: V2[] = []
  const dot = new THREE.Mesh(new THREE.SphereGeometry(5, 20, 14), ink); dot.visible = false; S.add(dot)
  const goal = { t: new THREE.Vector3(-10, 0, 10), d: 0, on: true }, slim = () => host.clientWidth <= 900, home = () => (slim() ? 1650 : 1180)
  let plan = false
  const every = CAMPUS.b.filter((b) => b.id !== "highway-entrance").flatMap((b) => b.p.flatMap((q) => [[q[0], 0, q[1]], [q[0], b.h * K, q[1]]])), probe = new THREE.Vector3()
  const whole = () => {
    const w = cv.clientWidth, h = cv.clientHeight, off = slim() ? 0 : Math.min(200, w * 0.13), top = slim() ? 92 : 104, side = slim() ? 16 : 40, left = slim() ? side : 486
    const xs = every.map((q) => q[0]), zs = every.map((q) => q[2]), c = new THREE.Vector3((Math.min(...xs) + Math.max(...xs)) / 2, 0, (Math.min(...zs) + Math.max(...zs)) / 2)
    const dir = plan ? new THREE.Vector3(0, 1, 0.0006) : new THREE.Vector3(-0.44, 0.62, 0.65); dir.normalize()
    const eye = cam.clone(); let lo = 300, hi = 3200, t = c.clone()
    for (let k = 0; k < 5; k++) { lo = 300; hi = 3200; for (let i = 0; i < 14; i++) { const d = (lo + hi) / 2; eye.position.copy(t).addScaledVector(dir, d); eye.lookAt(t); eye.updateMatrixWorld(); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const q of every) { probe.set(q[0], q[1], q[2]).project(eye); x0 = Math.min(x0, probe.x); x1 = Math.max(x1, probe.x); y0 = Math.min(y0, probe.y); y1 = Math.max(y1, probe.y) } const pw = ((x1 - x0) / 2) * w, ph = ((y1 - y0) / 2) * h; if (pw < w - left - side && ph < h - top - (slim() ? 112 : 70)) hi = d; else lo = d; if (i === 13) { const cx = ((x0 + x1) / 2 + 1) / 2 * w, cy = (1 - (y0 + y1) / 2) / 2 * h, wx = (left + w - side) / 2, wy = (top + h - (slim() ? 112 : 70)) / 2, per = (2 * d * Math.tan((13 * Math.PI) / 180)) / h, right = new THREE.Vector3(1, 0, 0).applyQuaternion(eye.quaternion).setY(0).normalize(), fwd = new THREE.Vector3(right.z, 0, -right.x), tilt = Math.max(0.35, dir.y); t.addScaledVector(right, (cx - wx) * per).addScaledVector(fwd, -(cy - wy) * per / tilt) } } }
    void off; return { t, d: hi, dir }
  }
  const fly = { on: false, dir: new THREE.Vector3() }
  const size = () => { const w = cv.clientWidth, h = cv.clientHeight; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(w, h, false); cam.aspect = w / h; if (slim()) cam.clearViewOffset(); else cam.setViewOffset(w, h, -Math.min(200, w * 0.13), 0, w, h); cam.updateProjectionMatrix(); lab.forEach((l) => { l.w = l.el.offsetWidth }) }
  { const w = Math.max(1, cv.clientWidth), h = Math.max(1, cv.clientHeight); cam.aspect = w / h; if (!slim()) cam.setViewOffset(w, h, -Math.min(200, w * 0.13), 0, w, h); cam.updateProjectionMatrix() }
  goal.d = home(); ctl.target.copy(goal.t); cam.position.set(goal.t.x - 0.44 * goal.d, goal.d * 0.62, goal.t.z + 0.65 * goal.d)
  ctl.addEventListener("start", () => { goal.on = false; fly.on = false })
  size(); { const v = whole(); goal.t.copy(v.t); goal.d = v.d; ctl.target.copy(v.t); cam.position.copy(v.t).addScaledVector(v.dir, v.d) } document.fonts?.ready.then(size)
  const ro = new ResizeObserver(size); ro.observe(cv)
  const ray = new THREE.Raycaster(), at = new THREE.Vector2(); let dn = { x: 0, y: 0 }
  const pickAt = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); at.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(at, cam); const a = ray.intersectObject(near)[0]; return a ? "auto" : (ray.intersectObjects(hits, true)[0]?.object.userData.id as string | undefined) }
  const down = (e: PointerEvent) => { dn = { x: e.clientX, y: e.clientY } }, up = (e: PointerEvent) => { if (Math.hypot(e.clientX - dn.x, e.clientY - dn.y) < 7) { const id = pickAt(e); if (id === "auto") { caught = performance.now(); find("auto") } if (id) pick(id) } }
  const hov = (e: PointerEvent) => { if (e.pointerType === "mouse" && !e.buttons) cv.style.cursor = pickAt(e) ? "pointer" : "grab" }
  cv.addEventListener("pointerdown", down); cv.addEventListener("pointerup", up); cv.addEventListener("pointermove", hov)
  let raf = 0, last = performance.now() + 1; const v = new THREE.Vector3(), a2 = new THREE.Vector3()
  const frame = (n: number) => {
    raf = requestAnimationFrame(frame)
    const dt = Math.max(0, Math.min(0.05, (n - last) / 1000)), t = n / 1000; last = n
    if (goal.on) { ctl.target.x = damp(ctl.target.x, goal.t.x, dt, 0.35); ctl.target.z = damp(ctl.target.z, goal.t.z, dt, 0.35); a2.copy(cam.position).sub(ctl.target); { const l = damp(a2.length(), goal.d, dt, 0.4); if (fly.on) { a2.normalize(); a2.lerp(fly.dir, 1 - Math.exp(-dt / 0.28)).normalize(); if (a2.distanceTo(fly.dir) < 0.002) fly.on = false } a2.setLength(l) } cam.position.copy(ctl.target).add(a2) }
    ctl.update()
    solid.forEach((s) => { if (Math.abs(s.on - s.to) > 0.002) { s.on = damp(s.on, s.to, dt, 0.14); s.m.material.uniforms.on.value = s.on } })
    { const hop = n - caught < 2600; if (!hop && !quiet) dist = (dist + dt * 22) % cum[cum.length - 1] // drives on the left
      let i = 1; while (i < cum.length - 1 && cum[i] < dist) i++
      const k = (dist - cum[i - 1]) / (cum[i] - cum[i - 1] || 1), p = loop[i - 1], q = loop[i], h = Math.atan2(-(q[1] - p[1]), q[0] - p[0]), s = auto.rotation.y; auto.rotation.y = s + Math.atan2(Math.sin(h - s), Math.cos(h - s)) * Math.min(1, dt * 7)
      auto.position.set(p[0] + (q[0] - p[0]) * k - Math.sin(h) * 1.6, hop && !quiet ? 0.9 + Math.abs(Math.sin((n - caught) / 130)) * 10 * (1 - (n - caught) / 2600) : 0.9, p[1] + (q[1] - p[1]) * k - Math.cos(h) * 1.6) }
    if (rib && ribT < 1) { ribT = Math.min(1, ribT + dt / (quiet ? 0.01 : 1.5)); rib.geometry.setDrawRange(0, Math.floor(easeInOut3(ribT) * (rp.length - 1)) * 6) }
    if (rib) { const s = ribT < 1 ? easeInOut3(ribT) * (rp.length - 1) : quiet ? rp.length - 1 : (t * 9) % (rp.length - 1), i = Math.min(rp.length - 2, Math.floor(s)), k = s - i; dot.position.set(rp[i][0] + (rp[i + 1][0] - rp[i][0]) * k, 5, rp[i][1] + (rp[i + 1][1] - rp[i][1]) * k) }
    R.render(S, cam)
    const W = cv.clientWidth, H = cv.clientHeight, used: number[][] = []
    for (const l of [...lab].sort((x, y) => (solid.get(y.id)?.to || 0) - (solid.get(x.id)?.to || 0))) {
      v.copy(l.p).project(cam)
      const x = ((v.x + 1) / 2) * W, y = ((1 - v.y) / 2) * H, b = [x - l.w / 2 - 4, y - 32, x + l.w / 2 + 4, y - 2], ok = v.z < 1 && b[0] > 4 && b[2] < W - 4 && y > 90 && y < H && !used.some((u) => b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1])
      if (ok) used.push(b)
      Object.assign(l.el.style, { transform: `translate(${(x - l.w / 2).toFixed(1)}px,${(y - 30).toFixed(1)}px)`, opacity: ok ? "1" : "0", pointerEvents: ok ? "auto" : "none" }); l.el.tabIndex = ok ? 0 : -1; l.el.dataset.on = solid.get(l.id)?.to ? "1" : "0"
    }
  }
  raf = requestAnimationFrame(frame)
  return {
    mark: (ids: string[]) => solid.forEach((s, id) => { s.to = ids.includes(id) ? 1 : 0 }),
    path: (p: V2[], follow: boolean) => {
      if (rib) { S.remove(rib); rib.geometry.dispose(); rib = null }
      dot.visible = p.length > 1; if (p.length < 2) return
      rp = new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(q[0], 0, q[1])), false, "centripetal").getPoints(p.length * 2).map((q) => [q.x, q.z] as V2)
      rib = ribbon(rp, 6, 1.8, ink); ribT = 0; rib.geometry.setDrawRange(0, 0)
      if (!follow) return
      if (plan) return
      const xs = rp.map((q) => q[0]), zs = rp.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs)
      goal.t.set((x0 + x1) / 2, 0, (z0 + z1) / 2); goal.d = Math.max(home() * 0.6, Math.min(home(), Math.max(x1 - x0, z1 - z0) * (slim() ? 4.6 : 3.2))); goal.on = true
    },
    zoom: (k: number) => { goal.t.copy(ctl.target); goal.d = Math.min(3200, Math.max(200, cam.position.distanceTo(ctl.target) * k)); goal.on = true },
    whole: () => { const v = whole(); goal.t.copy(v.t); goal.d = v.d; fly.dir.copy(v.dir); fly.on = true; goal.on = true },
    plan: (on: boolean) => { plan = on; ctl.enableRotate = !on; tags.dataset.plan = on ? "1" : "0"; const v = whole(); goal.t.copy(v.t); goal.d = v.d; fly.dir.copy(v.dir); fly.on = true; goal.on = true },
    look: (id: string) => { const b = B.get(id); if (!b) return; const [x, z] = mid(b.p); goal.t.set(x, 0, z); goal.d = home() * 0.6; goal.on = true },
    stop: () => { cancelAnimationFrame(raf); ro.disconnect(); ctl.dispose(); tags.replaceChildren(); cv.removeEventListener("pointerdown", down); cv.removeEventListener("pointerup", up); cv.removeEventListener("pointermove", hov); S.traverse((o) => (o as THREE.Mesh).geometry?.dispose?.()); R.dispose(); R.forceContextLoss(); THREE.ColorManagement.enabled = managed },
  }
}

export function MapPage() {
  const { shared, me, lead, room } = useVault(), { go: turnTo } = useNav(), VENUES = shared?.venues || {}, days = Object.keys(VENUES)
  const [t, setT] = useState<TrackId>("ct"), [picked, setDay] = useState(""), day = picked || days.find((d) => d >= chennai().date) || days[days.length - 1] || ""
  useEffect(() => { if (me?.kind === "guest") setT(me.t); else if (lead) setT(lead) }, [me, lead])
  useEffect(() => { const f = () => { if (trip.from) setStart(trip.from); if (trip.to) { setTo(trip.to); setSeen(null) } }; addEventListener("trip", f); return () => { removeEventListener("trip", f); trip.from = trip.to = "" } }, [])
  const [flatMap, setFlat] = useState(false), [start, setStart] = useState<string>(trip.from || (room?.at === "boys-hostel" ? "boys-hostel" : "main-gate")), [to, setTo] = useState<string | null>(trip.to || null), [seen, setSeen] = useState<string | null>(null), [fail, setFail] = useState(false)
  const host = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), tags = useRef<HTMLDivElement>(null), api = useRef<ReturnType<typeof makeScene> | null>(null)
  const rooms: Venue[] = useMemo(() => [...(VENUES[day]?.all || []), ...(VENUES[day]?.[t] || [])], [shared, day, t])
  const target = to || rooms.find((r) => r.at)?.at || (shared ? null : "a-block")
  const way = useMemo(() => (target && target !== start ? route(start, target) : null), [target, start])
  useEffect(() => {
    try { api.current = makeScene(host.current!, cv.current!, tags.current!, (id) => { if (id === "gym-aadhi-statue") find("twin"); setSeen(id); if (!["auto", "gym-aadhi-statue", "aadhi-statue"].includes(id)) setTo(id) }) } catch { setFail(true) }
    return () => { api.current?.stop(); api.current = null }
  }, [])
  useEffect(() => { api.current?.mark([start, ...(target ? [target] : [])]); api.current?.path(way?.p || [], !!to); if (!way && target) api.current?.look(target) }, [way, target, start])
  const short = (id: string) => NAME[id] || B.get(id)?.n.split(" · ")[0] || "", go = (id: string) => { setTo(id); setSeen(null) }
  const mins = way ? Math.max(1, Math.round(way.m / 78)) : 0
  const card = !seen ? null : seen === "auto" ? ["You caught the auto", "He was going the same way anyway."] : seen === "gym-aadhi-statue" ? ["The other Aadhi", "Fewer people visit this one. He noticed that you did."] : [short(seen), SAY[seen] || B.get(seen)?.n.split(" · ")[1] || ""]
  return (
    <div className="map" data-tone="yellow" ref={host}>
      <canvas ref={cv} aria-label="A model of the campus. Drag to turn it, scroll or pinch to come closer." role="img" />
      <div ref={tags} className="tags" />
      {fail && <p className="map-fail">This browser cannot draw the model. The directions still work.</p>}
      <form className="way" onSubmit={(e) => e.preventDefault()}>
        <h1>How to get there</h1>
        {shared ? <div className="way-row">
          <label>Workshop<select value={t} onChange={(e) => { setT(e.target.value as TrackId); setTo(null); setSeen(null) }}>{TRACKS.map((x) => <option key={x.id} value={x.id}>{x.short}</option>)}</select></label>
          <label>Day<select value={day} onChange={(e) => { setDay(e.target.value); setTo(null); setSeen(null) }}>{days.map((d) => <option key={d} value={d}>{dow(d)} {dm(d)}</option>)}</select></label>
        </div> : <p className="way-in">Your own rooms, day by day, appear here once you <CheckInButton>check in</CheckInButton>.</p>}
        <label>Walking from<select value={start} onChange={(e) => setStart(e.target.value)}>{STARTS.map(([a, b]) => <option key={a} value={a}>{b}</option>)}</select></label>
        <label>Walking to<select value={target && SHOWN.includes(target) ? target : ""} onChange={(e) => go(e.target.value)}><option value="" disabled>{target ? short(target) : "Choose a place"}</option>{SHOWN.map((id) => <option key={id} value={id}>{id === "a-block" ? "Purple Hall, A Block" : NAME[id]}</option>)}</select></label>
        {shared && <ul className="rooms">
          {rooms.length ? rooms.map((r) => <li key={r.room}>{r.at ? <button type="button" aria-pressed={target === r.at} onClick={() => go(r.at!)}>{r.room}</button> : <span>{r.room}<small>{r.room === "Industry visit" ? "Your volunteers travel with you" : "Not on this map yet. A volunteer will walk you there"}</small></span>}</li>) : <li><span>To be announced<small>Ask your volunteer at breakfast</small></span></li>}
          <li><button type="button" aria-pressed={target === "a-block"} onClick={() => go("a-block")}>Purple Hall, for meals</button></li>
        </ul>}
        <p className="way-sum" aria-live="polite">{way ? <><b>{mins} min</b> on foot to {target === "a-block" ? "the Purple Hall" : short(target!)}, {Math.round(way.m / 10) * 10} metres</> : target ? "You are already there." : "Nothing to walk to on this one."}</p>
      </form>
      <div className="map-tools" role="group" aria-label="Move around the model">
        <button type="button" onClick={() => api.current?.zoom(0.62)} aria-label="Closer">+</button>
        <button type="button" onClick={() => api.current?.zoom(1.6)} aria-label="Further away">−</button>
        <button type="button" onClick={() => { setSeen(null); api.current?.whole() }}>Whole campus</button>
        <button type="button" aria-pressed={flatMap} onClick={() => { setSeen(null); setFlat(!flatMap); api.current?.plan(!flatMap) }}>{flatMap ? "3D model" : "Flat map"}</button>
        <button type="button" onClick={(e) => turnTo("welcome", { x: e.clientX, y: e.clientY })}>Leave</button>
      </div>
      {card && <div className="spot" role="status"><button type="button" onClick={() => setSeen(null)}>Close</button><h2>{card[0]}</h2><p>{card[1]}</p></div>}
      <p className="credit">Campus model from <a href="https://github.com/Naeha-S/rec-3d" target="_blank" rel="noreferrer">REC Campus 3D</a> (MIT). Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>.</p>
    </div>
  )
}
