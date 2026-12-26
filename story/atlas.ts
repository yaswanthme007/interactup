import * as THREE from 'three'
import { mapPoints, mapXY } from '@/lib/cities'
import { bubbleGeometry, col } from './glass'

const S = 9.4, GLOSS = /* glsl */ `
  varying vec3 vN, vP; uniform vec3 uC; void main(){ vec3 n = normalize(vN), v = normalize(-vP), r = reflect(-v,n); float d = dot(n,normalize(vec3(-.3,.85,.5)))*.5+.5, f = pow(1.-max(dot(n,v),0.),3.);
  vec3 c = mix(uC*uC*.5,uC,smoothstep(.1,.65,d)); c += vec3(1.)*.6*smoothstep(.62,.8,r.y)*smoothstep(-.2,.3,r.z+.4)+vec3(1.,.75,.35)*f*.5; gl_FragColor = vec4(c,1.);
  #include <colorspace_fragment>
  }`
/** India as a table of lights. Each voice stands on its city, and an arc carries the microphone to the next. */
export class Atlas {
  onFrame?: (a: Atlas) => void; ready = false; w = 0; h = 0
  private r: THREE.WebGLRenderer; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(34, 1, 0.1, 80); private table = new THREE.Group(); private live = new THREE.Group()
  private raf = 0; private last = 0; private t = 0; private seen = true; private drawn = false; private ro: ResizeObserver; private io: IntersectionObserver; private dpr: number; private slow = 0
  private u: Record<string, { value: any }> = { uTime: { value: 0 }, uPR: { value: 1 }, uRing: { value: new THREE.Vector3(0, 0, 9) }, uHeat: { value: Array.from({ length: 24 }, () => new THREE.Vector2(99, 99)) } }
  private pins: { m: THREE.Mesh; born: number }[] = []; private spin = 0; private spinTo = 0; private tip = 0; private tipTo = 0; private geo = bubbleGeometry(40, 30, 0.6); private born = 0
  constructor(private cv: HTMLCanvasElement, private o: { reduced: boolean }) {
    this.dpr = Math.min(devicePixelRatio || 1, 1.6); this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); this.r.setClearColor(0, 0)
    const n = mapPoints.length / 2, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = (mapPoints[i * 2] / 10000) * S; a[i * 3 + 1] = (mapPoints[i * 2 + 1] / 10000) * S }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3))
    const land = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, vertexShader: `uniform float uTime, uPR; uniform vec3 uRing; uniform vec2 uHeat[24]; varying float vH; void main(){ vec3 p = position; float r = fract(sin(float(gl_VertexID)*127.1)*43758.5), h = 0.; for(int i=0;i<24;i++){ vec2 q = p.xy-uHeat[i]; h = max(h,exp(-dot(q,q)*3.2)); } float d = distance(p.xy,uRing.xy)-uRing.z*4.2, w = exp(-d*d*7.)*exp(-uRing.z*.75); p.z += w*.7+h*.09+sin(uTime*(.6+r)+r*30.)*.018; vH = clamp(h*.95+w*1.3+r*.16,0.,1.2); vec4 mv = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*mv; gl_PointSize = uPR*(62.+26.*h+50.*w)/-mv.z; }`, fragmentShader: `varying float vH; void main(){ vec2 q = gl_PointCoord-.5; float d = length(q)*2.; if(d>1.) discard; float n = sqrt(1.-d*d), l = clamp(.35+.5*n-q.y*.9,0.,1.3); vec3 c = mix(vec3(.24,.075,.012),vec3(.8,.3,.012),smoothstep(0.,.5,vH)); c = mix(c,vec3(1.,.6,.06),smoothstep(.45,1.,vH)); gl_FragColor = vec4(c*l,smoothstep(1.,.82,d));\n#include <colorspace_fragment>\n}` }))
    this.table.add(land, this.live); this.scene.add(this.table)
    this.ro = new ResizeObserver(this.size); this.ro.observe(cv); this.size(); this.io = new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; this.last = performance.now() }); this.io.observe(cv); this.last = performance.now(); this.raf = requestAnimationFrame(this.tick)
  }
  private size = () => { const w = this.cv.clientWidth, h = this.cv.clientHeight; if (!w || !h) return; this.w = w; this.h = h; this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; const fit = Math.min(1, (w / h) / 0.98); this.cam.position.set(0, -6.3 / fit, 13.9 / fit); this.cam.lookAt(0, 0.05, 0); this.cam.updateProjectionMatrix(); this.u.uPR.value = (h * this.dpr * fit) / 900 * 1.34; this.drawn = false }
  turn(x: number, y: number) { this.spinTo = Math.max(-0.7, Math.min(0.7, x)); this.tipTo = Math.max(-0.25, Math.min(0.3, y)) }
  get turned() { return [this.spinTo, this.tipTo] as const }
  set(cities: string[]) {
    for (const o of [...this.live.children] as THREE.Mesh[]) { this.live.remove(o); if (o.geometry !== this.geo) o.geometry.dispose(); (o.material as THREE.Material).dispose() } this.pins = []; this.born = this.t
    const tone = ['#ff6fa3', '#ffd0dc', '#8fbdf2', '#ff5b3a'].map(col), at = cities.map(c => { const [x, y] = mapXY(c); return new THREE.Vector3(x * S, y * S, 0) }), heat = this.u.uHeat.value as THREE.Vector2[]; heat.forEach((h, i) => (at[i] ? h.set(at[i].x, at[i].y) : h.set(99, 99)))
    at.forEach((p, i) => {
      const newest = i === at.length - 1, m = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ uniforms: { uC: { value: newest ? col('#ffffff') : tone[i % 4] } }, vertexShader: 'varying vec3 vN, vP; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vP = mv.xyz; vN = normalize(normalMatrix*normal); gl_Position = projectionMatrix*mv; }', fragmentShader: GLOSS })), same = at.slice(0, i).filter(q => q.distanceTo(p) < 0.1).length
      m.position.set(p.x + 0.12, p.y, 0.42 + same * 0.42); m.rotation.x = 1.05; m.userData.s = newest ? 0.36 : 0.25; this.live.add(m); this.pins.push({ m, born: i * 0.42 })
      if (i) { const a = at[i - 1], d = a.distanceTo(p); if (d > 0.1) { const c = new THREE.QuadraticBezierCurve3(a, a.clone().add(p).multiplyScalar(0.5).setZ(0.9 + d * 0.55), p), tube = new THREE.Mesh(new THREE.TubeGeometry(c, 60, 0.026, 6), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: this.u.uTime, uFrom: { value: this.t + i * 0.42 }, uK: { value: this.o.reduced ? 9 : 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 vUv; uniform float uTime, uFrom, uK; void main(){ float g = (uTime-uFrom)*1.6+uK; if(vUv.x>g) discard; float p = fract(vUv.x-uTime*.42), b = pow(p,9.); gl_FragColor = vec4(mix(vec3(1.,.5,.12),vec3(1.,.95,.75),b),.5+.5*b);\n#include <colorspace_fragment>\n}` })); this.live.add(tube) } }
    }); const l = at[at.length - 1]; if (l) (this.u.uRing.value as THREE.Vector3).set(l.x, l.y, -at.length * 0.42); this.drawn = false
  }
  /** Where a voice stands on the page, in CSS pixels. */
  spot(i: number): [number, number] | null { const p = this.pins[i]; if (!p) return null; const v = p.m.getWorldPosition(new THREE.Vector3()).project(this.cam); return [(v.x * 0.5 + 0.5) * this.w, (0.5 - v.y * 0.5) * this.h] }
  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick); const raw = (now - this.last) / 1000, dt = Math.min(0.05, raw), ease = (k: number) => 1 - Math.exp(-dt * k); this.last = now; if (!this.seen || document.hidden || !this.w) return
    const still = this.o.reduced || document.documentElement.dataset.motion === 'off'; if (still && this.drawn && Math.abs(this.spin - this.spinTo) + Math.abs(this.tip - this.tipTo) < 0.002) return
    if (this.ready && raw > 0.026 && raw < 1) { if ((this.slow += raw > 0.06 ? 4 : 1) >= 45 && this.dpr > 0.7) { this.dpr = this.dpr > 1 ? 1 : 0.7; this.slow = 0; this.size() } } else if (this.slow > 0) this.slow -= 0.5
    if (!still) this.t += dt; this.u.uTime.value = this.t; const ring = this.u.uRing.value as THREE.Vector3; ring.z = still ? 9 : Math.min(9, ring.z + dt)
    this.spin += (this.spinTo - this.spin) * (still ? 1 : ease(5)); this.tip += (this.tipTo - this.tip) * (still ? 1 : ease(5)); this.table.rotation.set(this.tip, 0, this.spin + (still ? 0 : Math.sin(this.t * 0.22) * 0.05))
    this.pins.forEach(({ m, born }, i) => { const a = still ? 1 : Math.max(0, Math.min(1, (this.t - this.born - born) / 0.7)), k = a >= 1 ? 1 : 1 - Math.exp(-6 * a) * Math.cos(9 * a); m.scale.setScalar(Math.max(0.0001, m.userData.s * k)); m.rotation.z = 0; m.rotation.y = -this.spin * 0.8 + (still ? 0 : Math.sin(this.t * 1.1 + i) * 0.2) })
    this.r.render(this.scene, this.cam); this.drawn = true; if (!this.ready) { this.ready = true; this.cv.dataset.ready = '1' } this.onFrame?.(this)
  }
  dispose() { cancelAnimationFrame(this.raf); this.ro.disconnect(); this.io.disconnect(); this.geo.dispose(); this.scene.traverse(o => { const m = o as THREE.Mesh; if (m.geometry) { m.geometry.dispose(); (m.material as THREE.Material).dispose() } }); this.r.dispose() }
}
