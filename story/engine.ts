import * as THREE from 'three'
import india from '@/content/india.json'
import { voice } from '@/lib/voice'
import { Behind, C, Headline, backdrop, bubbleGeometry, col, glass, pearl, type Look } from './glass'

// One set of speech bubbles, eight arrangements. Every arrangement is a list of targets
// stored in a texture; bubbles blend from one list to the next as you scroll.
export const SCENES = 8
export const RING = 13
const TEX_W = 128, TAU = Math.PI * 2

export type Hero = { x: number; y: number; sx: number; sy: number; color: THREE.Color; rough: number; dots: number }
export type Layout = { W: number; H: number; portrait: boolean; grid: { cols: number; rows: number }; heroes: Hero[] }

const LOOKS: Look[] = [
  { base: C.sky, lit: C.skyLit }, { base: C.wings, lit: C.wingsLit }, { base: C.blush, lit: C.blushLit },
  { base: '#ff86b0', lit: '#ffc0d4', right: '#93bdec', rightLit: '#cfe5fb' }, { base: '#ffe3e4', lit: '#ffffff' },
  { base: C.breath, lit: C.breathLit }, { base: C.wings, lit: '#3d0a1f' }, { base: C.sky, lit: C.skyLit },
]
const CLOSING = [true, false, false, false, false, true, false]
const rand = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }
const smooth = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }

const CROWD = /* glsl */ `
  attribute float aIndex; uniform sampler2D tPos, tCol;
  uniform int uRows; uniform float uA, uB, uMix, uTime, uMotion, uOdd, uOddAmt, uPR, uRT, uNear, uGlow, uCount;
  uniform vec2 uPointer, uRipple; varying vec3 vN, vC, vV; varying float vHot;
  float hash(float n){ return fract(sin(n*127.1+311.7)*43758.5453); }
  void main(){
    int i = int(aIndex+.5); ivec2 c = ivec2(i % ${TEX_W}, i / ${TEX_W}), a = c + ivec2(0, int(uA)*uRows), b = c + ivec2(0, int(uB)*uRows);
    vec4 pa = texelFetch(tPos,a,0), pb = texelFetch(tPos,b,0), ca = texelFetch(tCol,a,0), cb = texelFetch(tCol,b,0);
    float r = hash(aIndex), m = smoothstep(0.,1.,clamp(uMix*1.55 - r*.55,0.,1.));
    vec3 p = mix(pa.xyz,pb.xyz,m); float s = mix(pa.w,pb.w,m)*(aIndex<${RING}.5 ? uNear : 1.), yaw = mix(ca.w,cb.w,m); vec3 col = mix(ca.rgb,cb.rgb,m);
    float fly = sin(3.14159*m); p.z += fly*(r-.35)*5.; p.y += fly*(hash(aIndex+7.)-.5)*2.2; yaw += fly*(r-.5)*6.; s += fly*.05*r*step(.001,s);
    yaw += step(abs(aIndex-uOdd),.5)*uOddAmt*3.14159;
    float t = uTime*(.7+r*.6)+r*6.283; p.y += sin(t)*.05*uMotion*min(s*2.,1.);
    vec2 dv = p.xy-uPointer; float f = exp(-dot(dv,dv)/(uPR*uPR))*uMotion; p.xy += normalize(dv+1e-4)*f*min(.42,.1+s*.4); s *= 1.+f*.3;
    float w = uRT<0. ? 0. : exp(-pow(distance(p.xy,uRipple)-uRT*5.5,2.)*3.5)*exp(-uRT*.6); s *= 1.+w*1.7; p.z += w*.9;
    s *= mix(1., smoothstep(0.,.04,uCount-r), uGlow);
    vHot = uGlow*(f*.8 + w*1.4 + .35*pow(.5+.5*sin(uTime*(1.+r*2.)+r*40.),6.)*uMotion); vC = mix(col, vec3(1.,.86,.8), min(1., w*(1.-uGlow)));
    float cy = cos(yaw), sy = sin(yaw), rz = sin(t*.8)*.07*uMotion+f*.25, cz = cos(rz), sz = sin(rz);
    mat3 R = mat3(cy,0.,-sy, 0.,1.,0., sy,0.,cy)*mat3(cz,sz,0., -sz,cz,0., 0.,0.,1.);
    vec4 mv = viewMatrix*vec4(p+R*(position*s),1.); vN = normalize(mat3(viewMatrix)*(R*normal)); vV = -mv.xyz; gl_Position = projectionMatrix*mv;
  }`
const LACQUER = /* glsl */ `
  varying vec3 vN, vC, vV; varying float vHot; uniform float uGlow;
  void main(){
    vec3 n = normalize(vN), v = normalize(vV), r = reflect(-v,n); float d = dot(n,normalize(vec3(-.3,.85,.5)))*.5+.5, fr = pow(1.-max(dot(n,v),0.),3.);
    vec3 c = mix(vC*vC*.55, vC, smoothstep(.1,.65,d)); c = mix(c, vC*1.25+.06, smoothstep(.7,1.,d));
    c += vec3(1.)*.62*smoothstep(.62,.8,r.y)*smoothstep(-.2,.3,r.z+.4);           // overhead softbox
    c += vec3(.62,.8,1.)*.5*smoothstep(.16,.04,abs(r.x-.78))*step(-.2,r.z);        // cool strip, right
    c += vec3(1.,.45,.62)*(.35*smoothstep(.2,.05,abs(r.x+.8)) + .4*fr);            // pink rim, left
    c = mix(c, vC*(1.05+.35*d)+vHot*vec3(.5,.34,.08), uGlow);
    gl_FragColor = vec4(c,1.);
    #include <colorspace_fragment>
  }`

export function layoutFor(aspect: number): Layout {
  const H = 10.09, W = H * aspect, portrait = aspect < 0.86, side = portrait ? 0 : W * 0.23, big = portrait ? Math.min(1.5, W * 0.33) : Math.min(2.45, W * 0.15)
  const h = (x: number, y: number, s: number, color: string, rough = 0, dots = 0, sy = s): Hero => ({ x, y, sx: s, sy, color: col(color), rough, dots })
  return {
    W, H, portrait, grid: portrait ? { cols: 5, rows: 6 } : { cols: 8, rows: 5 },
    heroes: [
      portrait ? h(W * 0.23, 0.12, W * 0.2, '#ff8fb6', 0, 1) : h(W * 0.285, 1.7, big * 0.88, '#ff8fb6', 0, 1),
      h(portrait ? 0 : W * 0.2, portrait ? -1.6 : 0, big * 0.42, '#ff9fb8', 0, 0.62),
      h(side, portrait ? -1.9 : -0.1, portrait ? W * 0.37 : big * 1.14, '#ff8fb6', 0.2),
      portrait ? h(-W * 0.07, -0.2, W * 0.32, '#ffc2cf', 0.18, 0, W * 0.24) : h(-W * 0.2, -1.1, Math.min(2.5, W * 0.15), '#ffc2cf', 0.18),
      h(0, 0, 0.01, '#ffc2cf'), h(0, 0, 0.01, '#ffffff'), h(portrait ? 0 : side, portrait ? -1.5 : 0, 0.01, '#ffffff'),
      portrait ? h(0, 0.1, W * 0.385, '#ffe9e4', 0.42, 0, 4.1) : h(0, 0, Math.min(W * 0.33, 6), '#ffe9e4', 0.42, 0, 4.05),
    ],
  }
}

function buildTextures(N: number, L: Layout) {
  const rows = Math.ceil(N / TEX_W), size = TEX_W * rows * SCENES, pos = new Float32Array(size * 4), colr = new Float32Array(size * 4)
  const put = (f: number, i: number, x: number, y: number, z: number, s: number, c: THREE.Color, yaw = 0) => { const o = (f * rows * TEX_W + i) * 4; pos.set([x, y, z, s], o); colr.set([c.r, c.g, c.b, yaw], o) }
  const { W, H, portrait, heroes, grid } = L, pts = india.points, hubs = Object.values(india.hubs as unknown as Record<string, number[]>)
  const tall = portrait ? Math.min(H * 0.62, (W * 0.98) / india.aspect) : Math.min(H * 0.81, (W * 0.5) / india.aspect)
  const dot = india.spacing * tall * 0.33 * Math.sqrt(6000 / N), cell = portrait ? W / (grid.cols + 0.4) : Math.min(1.3, (W * 0.5) / grid.cols), cells = grid.cols * grid.rows
  const red = col('#c23a55'), pink = col('#ff6fa3'), amber = col('#9a5208'), marigold = col('#e8920f'), gold = col('#ffc93c'), pale = col('#ffd0dc'), blue = col('#8fbdf2'), tmp = new THREE.Color()
  const groupC = [col('#d4566c'), col('#ff7fb0'), col('#8dbdf5'), col('#ffc2b0')]
  for (let i = 0; i < N; i++) {
    for (const f of [0, 1, 2]) put(f, i, heroes[f].x, heroes[f].y, -0.4, 0, blue)
    if (i === 1) portrait ? put(3, i, W * 0.07, -3.05, 0, W * 0.27, col('#b5d6fb'), Math.PI) : put(3, i, W * 0.2, -1.1, 0, Math.min(2.5, W * 0.15), col('#b5d6fb'), Math.PI)
    else put(3, i, (i % 2 ? -1 : 1) * W * 0.2, -1.1, -0.5, 0, pink)
    const k = (i - 1 + RING) % RING, a = Math.PI / 2 - (k / RING) * TAU, rx = portrait ? W * 0.38 : Math.min(W * 0.4, 6.4), ry = portrait ? 3.75 : 3.5
    put(4, i, Math.cos(a) * rx, Math.sin(a) * ry - (portrait ? 0.15 : 0.3), 0, i <= RING ? (portrait ? 0.345 : 0.62) : 0, groupC[k < 3 ? 0 : k < 7 ? 1 : k < 10 ? 2 : 3], Math.cos(a) > 0.2 ? Math.PI : 0)
    const q = (i - 1 + cells) % cells, cx = q % grid.cols, cy = Math.floor(q / grid.cols)
    put(5, i, (cx - (grid.cols - 1) / 2) * cell + (portrait ? 0 : W * 0.195), ((grid.rows - 1) / 2 - cy) * cell * 1.02 - (portrait ? 2.05 : 0.1), 0, i <= cells ? cell * 0.36 : 0, tmp.copy(red).lerp(pink, cy / (grid.rows - 1)).clone())
    const x = pts[i * 2] / 10000, y = pts[i * 2 + 1] / 10000; let near = 9; for (const h of hubs) near = Math.min(near, Math.hypot(h[0] - x, h[1] - y))
    const heat = Math.exp(-near * near * 60) * 0.95 + rand(i + 50) * 0.16
    tmp.copy(amber).lerp(marigold, Math.min(1, heat * 1.6 + 0.15)).lerp(gold, Math.max(0, heat * 1.5 - 0.45))
    put(6, i, x * tall + (portrait ? 0 : W * 0.2), y * tall - (portrait ? 1.75 : 0.45), 0, dot * (0.72 + heat * 0.75), tmp.clone())
    put(7, i, 0, 0, -0.6, 0, pale)
  }
  const tex = (d: Float32Array) => { const t = new THREE.DataTexture(d, TEX_W, rows * SCENES, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t }
  return { pos: tex(pos), col: tex(colr), rows, tall, raw: pos, rawCol: colr }
}

export class Engine {
  layout!: Layout; phase = 0; target = 0; ready = false; width = 1; height = 1; hideDots = false
  /** 0: you argue for. 1: you have switched sides. */
  swapTo = 0
  /** 0: every doubt is still there. 1: none are left, and the bubble has room to speak. */
  courageTo = 0
  /** True once the visitor has put their own sentence in the glass. */
  spoken = false
  onFrame?: (e: Engine) => void
  private r: THREE.WebGLRenderer; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(35, 1, 0.1, 60); private behind = new Behind()
  private back = backdrop(); private head: Headline | null = null
  private shelf: THREE.InstancedMesh; private crowd: THREE.InstancedMesh; private near: THREE.InstancedMesh; private hero: THREE.Mesh; private dots: THREE.Mesh[] = []
  private hg = glass(); private ng = glass('#ffffff', 1.2)
  private u: Record<string, { value: any }>; private N: number; private data!: ReturnType<typeof buildTextures>
  private raf = 0; private last = 0; private time = 0; private slow = 0; private dpr: number; private swap = 0; private courage = 0; private jolt = 0; private born = 0; private warm = new THREE.Color('#b3194a')
  private broken = 0; private shards = Array.from({ length: 64 }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), s: 0, r: 0 })); private bits!: THREE.InstancedMesh; private bg = glass('#ffd9e4', 0.7)
  private pointer = new THREE.Vector2(99, 99); private pointerTo = new THREE.Vector2(99, 99); private follow = new THREE.Vector2()
  private hi = 0; private hiAmt = new Float32Array(RING + 1); private oddSpin = 1; private level = 0; private dummy = new THREE.Object3D(); private tc = new THREE.Color()

  constructor(private canvas: HTMLCanvasElement, private opts: { reduced: boolean; headline?: HTMLElement | null }) {
    const small = Math.min(innerWidth, innerHeight) < 700 || matchMedia('(pointer: coarse)').matches
    this.N = small ? 2400 : 6000; this.dpr = Math.min(devicePixelRatio || 1, small ? 1.6 : 1.75)
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    this.bits = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1, 0).scale(1, 1.5, 0.28), this.bg.m, 64); this.bits.frustumCulled = false; this.bits.visible = false
    this.hg.u.tBack.value = this.bg.u.tBack.value = this.ng.u.tBack.value = this.behind.rt.texture; this.cam.position.z = 16
    this.u = { tPos: { value: null }, tCol: { value: null }, uRows: { value: 1 }, uA: { value: 0 }, uB: { value: 0 }, uMix: { value: 0 }, uTime: { value: 0 }, uMotion: { value: 1 }, uOdd: { value: -1 }, uOddAmt: { value: 0 }, uPR: { value: 1.1 }, uPointer: { value: this.pointer }, uRipple: { value: new THREE.Vector2() }, uRT: { value: -1 }, uNear: { value: 0 }, uGlow: { value: 0 }, uCount: { value: 1.1 } }
    const lacquer = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: CROWD, fragmentShader: LACQUER })
    // Sixty can get large and are smooth; the other thousands are only ever dots.
    ;[this.shelf, this.crowd] = ([[24, 18, 1, 60], [8, 5, 61, this.N - 60]] as const).map(([w, h, from, count]) => {
      const g = bubbleGeometry(w, h, 0.55), idx = new Float32Array(count); for (let i = 0; i < count; i++) idx[i] = i + from
      g.setAttribute('aIndex', new THREE.InstancedBufferAttribute(idx, 1)); const mesh = new THREE.InstancedMesh(g, lacquer, count); mesh.frustumCulled = false; mesh.layers.set(1); return mesh
    })
    this.near = new THREE.InstancedMesh(bubbleGeometry(48, 36), this.ng.m, RING); this.near.frustumCulled = false
    this.near.setColorAt(0, this.tc)
    this.hero = new THREE.Mesh(bubbleGeometry(112, 84), this.hg.m)
    const dg = new THREE.SphereGeometry(0.135, 32, 24), dm = pearl()
    for (let i = 0; i < 3; i++) { const d = new THREE.Mesh(dg, dm); d.layers.set(1); this.dots.push(d); this.scene.add(d) }
    this.back.mesh.layers.set(1)
    this.scene.add(this.back.mesh, this.shelf, this.crowd, this.near, this.hero, this.bits)
    if (opts.headline) this.head = new Headline(opts.headline, this.back)
    this.resize(); this.back.u.uInk.value.copy(col('#2a0616')); document.fonts?.ready.then(() => this.head?.draw())
    this.last = performance.now(); this.raf = requestAnimationFrame(this.tick)
  }

  resize = () => {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight
    if (w === this.width && h === this.height && this.layout) return
    this.width = w; this.height = h; this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.behind.size(w * this.dpr * 0.6, h * this.dpr * 0.6); this.cam.aspect = w / h; this.cam.updateProjectionMatrix()
    this.layout = layoutFor(w / h); this.data?.pos.dispose(); this.data?.col.dispose(); this.data = buildTextures(this.N + 1, this.layout)
    this.u.tPos.value = this.data.pos; this.u.tCol.value = this.data.col; this.u.uRows.value = this.data.rows; this.back.u.uSize.value.set(this.layout.W, this.layout.H)
    Object.keys(india.hubs).forEach((n, i) => { if (i < 8) this.back.u.uHubs.value[i].set(...this.toWorld(...this.hub(n))) })
    this.head?.draw()
  }

  toScreen(x: number, y: number): [number, number] { const { W, H } = this.layout; return [(x / W + 0.5) * this.width, (0.5 - y / H) * this.height] }
  toWorld(px: number, py: number): [number, number] { const { W, H } = this.layout; return [(px / this.width - 0.5) * W, (0.5 - py / this.height) * H] }
  /** Where bubble i sits in arrangement f, in CSS pixels, with its radius. */
  at(f: number, i: number): [number, number, number] { const o = (f * this.data.rows * TEX_W + i) * 4, p = this.data.raw, [x, y] = this.toScreen(p[o], p[o + 1]); return [x, y, (p[o + 3] / this.layout.H) * this.height] }
  heroRect(f: number) { const h = this.layout.heroes[f], [x, y] = this.toScreen(h.x, h.y), k = this.height / this.layout.H; return { x, y, w: h.sx * 2.44 * k, h: h.sy * 1.84 * k } }
  hub(name: string): [number, number] { const p = (india.hubs as unknown as Record<string, number[]>)[name], { W, portrait } = this.layout; return this.toScreen(p[0] * this.data.tall + (portrait ? 0 : W * 0.2), p[1] * this.data.tall - (portrait ? 1.75 : 0.45)) }
  point(px: number, py: number) { this.pointerTo.set(...this.toWorld(px, py)) }
  unpoint() { this.pointerTo.set(99, 99) }
  ripple(px: number, py: number) { this.u.uRipple.value.set(...this.toWorld(px, py)); this.u.uRT.value = 0 }
  /** A tap on the glass. */
  poke(k = 0.7) { this.jolt = Math.min(1, this.jolt + k) }
  /** Where the first bubble is at this moment, in CSS pixels. */
  heroNow() { const h = this.hero, [x, y] = this.toScreen(h.position.x, h.position.y); return { x, y, w: (h.scale.x * 2.44 * this.height) / this.layout.H, tilt: h.rotation.y } }
  highlight(i: number) { this.hi = i }
  /** Draw the heading again, after its words change. */
  redraw() { this.head?.draw() }
  /** Shout, and the glass breaks. A new bubble is blown a moment later. */
  shatter() { if (this.broken > 0 || this.phase > 0.4) return false; this.broken = 2.1; this.shards.forEach((s, i) => { const a = rand(i) * TAU, b = (rand(i + 40) - 0.5) * 2, k = 2.6 + rand(i + 90) * 5; s.p.set(Math.cos(a) * this.hero.scale.x * 0.9 * rand(i + 7), b * this.hero.scale.y * 0.7, rand(i + 3) * 0.8).add(this.hero.position); s.v.set(Math.cos(a) * k, b * k + 2.2, (rand(i + 60) - 0.3) * 5); s.s = 0.08 + rand(i + 21) * 0.2; s.r = rand(i + 77) * 9 }); return true }
  odd(i: number) { this.u.uOdd.value = i; this.oddSpin = 0 }
  get oddIndex() { return this.u.uOdd.value as number }

  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick)
    const raw = (now - this.last) / 1000, dt = Math.min(0.05, raw), ease = (k: number) => 1 - Math.exp(-dt * k); this.last = now
    const host = this.canvas.getBoundingClientRect(); if (document.hidden || host.bottom < 0) return
    // Drop resolution if this device cannot keep up.
    if (this.ready && raw > 0.026 && raw < 1) { if ((this.slow += raw > 0.06 ? 4 : 1) >= 45 && this.dpr > 0.8) { this.dpr = this.dpr > 1 ? 1 : 0.75; this.slow = 0; this.r.setPixelRatio(this.dpr); this.r.setSize(this.width, this.height, false); this.behind.size(this.width * this.dpr * 0.6, this.height * this.dpr * 0.6) } } else if (this.slow > 0) this.slow -= 0.5
    const still = this.opts.reduced || document.documentElement.dataset.motion === 'off'; if (!still) this.time += dt
    this.phase = still ? Math.round(this.target) : this.phase + (this.target - this.phase) * ease(10)
    if (!Number.isFinite(this.phase)) this.phase = this.target = 0
    const s = Math.max(0, Math.min(SCENES - 1, this.phase)), a = Math.min(SCENES - 2, Math.floor(s)), m = s - a, u = this.u, L = this.layout, b = this.back.u, t = this.time
    u.uA.value = a; u.uB.value = a + 1; u.uMix.value = m; u.uTime.value = this.hg.u.uTime.value = this.ng.u.uTime.value = b.uTime.value = t; u.uMotion.value = still ? 0 : 1
    if (this.pointerTo.x > 90 || this.pointer.x > 90) this.pointer.copy(this.pointerTo); else this.pointer.lerp(this.pointerTo, ease(12))
    this.oddSpin = Math.min(1, this.oddSpin + dt * 2.5); u.uOddAmt.value = s > 4.05 && s < 5.95 ? this.oddSpin : 0; u.uPR.value = s > 5.5 ? 0.8 : 1.15
    if (u.uRT.value >= 0) { u.uRT.value += dt; if (u.uRT.value > 4) u.uRT.value = -1 }
    this.level += (voice.level - this.level) * ease(voice.level > this.level ? 18 : 6)
    const glow = smooth((s - 5.2) / 0.6) * (1 - smooth((s - 6.35) / 0.5)); u.uGlow.value = glow; b.uGlow.value = glow; b.uVoice.value = this.level; u.uCount.value = s < 6 ? 0.02 + 1.1 * Math.pow(smooth((s - 5.05) / 0.9), 1.4) : 1.1
    u.uNear.value = s <= 4 ? 0 : s >= 5 ? 1 : smooth((m - 0.25) / 0.5)

    // The first bubble. It is blown once when the page opens, and wobbles when tapped or hurried.
    this.jolt *= Math.exp(-dt * 3.2); this.courage += (this.courageTo - this.courage) * ease(4); this.born = Math.min(1, still || s > 0.5 ? 1 : this.born + dt / 1.7)
    const birth = this.born >= 1 ? 1 : 1 - Math.exp(-6.5 * this.born) * Math.cos(9 * this.born), rush = still ? 0 : Math.min(0.32, Math.abs(this.target - this.phase) * 0.5)
    const brave = (h: Hero, i: number) => (i === 1 ? { ...h, sx: h.sx * (1 + 1.35 * this.courage), sy: h.sy * (1 + 1.35 * this.courage) } : h)
    const A = brave(L.heroes[a], a), B = brave(L.heroes[a + 1], a + 1), e = smooth(m), mix = (x: number, y: number) => x + (y - x) * e, grow = Math.max(0.001, birth) * (1 + this.level * 0.3 + this.jolt * 0.1), sx = mix(A.sx, B.sx) * grow, sy = mix(A.sy, B.sy) * grow
    const has = !still && this.pointer.x < 90, roam = has ? Math.max(0, 1 - s * 1.6) : 0
    this.follow.x += ((has ? this.pointer.x - A.x : 0) * 0.42 * roam - this.follow.x) * ease(3.2); this.follow.y += ((has ? this.pointer.y - A.y : 0) * 0.42 * roam - this.follow.y) * ease(3.2)
    this.swap += (this.swapTo - this.swap) * ease(5)
    const near3 = smooth(1 - Math.abs(s - 3) * 2), sw = this.swap * near3, h3 = L.heroes[3], o1 = (3 * this.data.rows * TEX_W + 1) * 4, gx = this.data.raw[o1] - h3.x, gy = this.data.raw[o1 + 1] - h3.y
    this.hero.position.set(mix(A.x, B.x) + gx * sw + this.follow.x, mix(A.y, B.y) + gy * sw + this.follow.y + (still ? 0 : Math.sin(t * 1.1) * 0.08 * Math.min(1, sx)), Math.sin(Math.PI * sw) * 1.4); this.hero.scale.set(sx, sy, Math.min(sx, sy))
    const calm = s > 6.4 ? 0.15 : 1, tx = has ? this.pointer.x - this.hero.position.x : 0, ty = has ? this.pointer.y - this.hero.position.y : 0, clamp = (n: number, k: number) => Math.max(-k, Math.min(k, n)), sway = still ? 0 : 1
    this.hero.rotation.y += ((clamp(tx * 0.06, 0.45) + Math.sin(t * 0.6) * 0.16 * sway) * calm + sw * Math.PI - this.hero.rotation.y) * ease(8)
    this.hero.rotation.x += ((clamp(-ty * 0.06, 0.32) + Math.sin(t * 0.47) * 0.08 * sway) * calm - this.hero.rotation.x) * ease(5)
    if (this.broken > 0) { this.broken -= dt; const D = this.dummy; this.shards.forEach((q, i) => { q.v.y -= dt * 9.5; q.p.addScaledVector(q.v, dt); D.position.copy(q.p); D.rotation.set(q.r + t * 5, q.r * 2 + t * 4, q.r); D.scale.setScalar(q.s * Math.min(1, this.broken * 1.6)); D.updateMatrix(); this.bits.setMatrixAt(i, D.matrix) }); this.bits.instanceMatrix.needsUpdate = true; if (this.broken <= 0) { this.born = 0; this.jolt = 0 } }
    this.bits.visible = this.broken > 0; this.hero.visible = sx > 0.03 && this.broken <= 0; this.hg.u.uColor.value.copy(A.color).lerp(B.color, e); this.hg.u.uRough.value = mix(A.rough, B.rough); this.hg.u.uMilk.value = s > 6 ? 0.8 * e : s < 1 ? 0.22 * (1 - e) : 0; this.hg.u.uVoice.value = Math.min(1, this.level + this.jolt * 0.75 + rush)
    const dots = mix(A.dots, B.dots) * (this.hideDots ? 0 : 1) * (this.spoken ? 1 - smooth((s - 0.4) / 0.3) : 1)
    this.dots.forEach((d, i) => { d.position.set((i - 1) * 0.47, still || s > 0.6 ? 0 : Math.max(0, Math.sin(t * 4.2 - i * 0.75)) * 0.17, 0).multiply(this.hero.scale).applyEuler(this.hero.rotation).add(this.hero.position); d.scale.setScalar(Math.max(0.0001, sx * Math.min(1, dots * 1.6))); d.visible = dots > 0.02 && this.broken <= 0 })

    // The thirteen that are also glass
    this.near.visible = s > 2.02 && s < 4.98
    if (this.near.visible) {
      const P = this.data.raw, Q = this.data.rawCol, D = this.dummy, fade = s <= 4 ? 1 : 1 - smooth((m - 0.2) / 0.5)
      for (let i = 1; i <= RING; i++) {
        const oa = (a * this.data.rows * TEX_W + i) * 4, ob = oa + this.data.rows * TEX_W * 4, r = rand(i), k = smooth(m * 1.55 - r * 0.55), l = (F: Float32Array, j: number) => F[oa + j] + (F[ob + j] - F[oa + j]) * k, fly = Math.sin(Math.PI * k), isTwo = i === 1 ? sw : 0
        this.hiAmt[i] += ((this.hi === i ? 1 : 0) - this.hiAmt[i]) * ease(12); const hi = this.hiAmt[i], ph = t * (0.7 + r * 0.6) + r * 6.28
        let x = l(P, 0) - gx * isTwo, y = l(P, 1) - gy * isTwo + fly * (rand(i + 7) - 0.5) * 2 + (still ? 0 : Math.sin(ph) * 0.06)
        if (has) { const dx = x - this.pointer.x, dy = y - this.pointer.y, f = Math.exp(-(dx * dx + dy * dy) / 1.4) * 0.12; x -= dx * f; y -= dy * f }
        D.position.set(x, y, l(P, 2) + hi * 0.9 - Math.sin(Math.PI * isTwo) * 3); D.rotation.set(still ? 0 : Math.sin(ph * 0.8) * 0.14, l(Q, 3) + fly * (r - 0.5) * 5 + isTwo * Math.PI + (still ? 0 : Math.sin(ph * 0.6) * 0.22), 0); D.scale.setScalar(Math.max(0.0001, l(P, 3) * fade * (1 + hi * 0.42))); D.updateMatrix(); this.near.setMatrixAt(i - 1, D.matrix)
        this.near.setColorAt(i - 1, this.tc.setRGB(l(Q, 0), l(Q, 1), l(Q, 2)))
      }
      this.near.instanceMatrix.needsUpdate = true; this.near.instanceColor!.needsUpdate = true; this.ng.u.uRough.value = s < 3.5 ? 0.18 : 0
    }
    this.shelf.visible = s > 4.02; this.crowd.visible = s > 5.02

    this.back.set(LOOKS[a], LOOKS[a + 1], m, CLOSING[a]); if (a === 1) b.uA1.value.lerp(this.warm, this.courage * 0.75); if (a === 0) b.uB1.value.lerp(this.warm, this.courage * 0.75); b.uLight.value.set(this.hero.position.x, this.hero.position.y); b.uCast.value.copy(b.uLight.value); b.uShade.value = Math.min(1.7, sx) * (sx > 0.1 ? 1 : 0)
    this.head?.place(host, Math.max(0, Math.min(1, 1.35 - s * 2)))
    if (this.hero.visible || this.near.visible || this.bits.visible) this.behind.render(this.r, this.scene, this.cam)
    this.r.render(this.scene, this.cam)
    if (!this.ready) { this.ready = true; this.canvas.dataset.ready = '1' }
    this.onFrame?.(this)
  }

  dispose() {
    cancelAnimationFrame(this.raf); this.head?.dispose(); this.behind.rt.dispose(); this.data.pos.dispose(); this.data.col.dispose()
    this.scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose() } }); this.r.dispose()
  }
}
