import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

/** One marigold: rings of ruffled petals, each standing a little more upright than the last. */
function marigold(lite: boolean) {
  const parts: THREE.BufferGeometry[] = []
  ;[[17, 0.5, 0.18], [15, 0.45, 0.42], [12, 0.37, 0.72], [9, 0.27, 1.02], [6, 0.15, 1.3]].forEach(([n, len, up], k) => {
    for (let i = 0; i < n; i++) {
      const g = new THREE.PlaneGeometry(0.21 - k * 0.012, len, lite ? 2 : 4, 3), p = g.attributes.position as THREE.BufferAttribute, tone = new Float32Array(p.count)
      for (let j = 0; j < p.count; j++) { const x = p.getX(j), y = p.getY(j) / len + 0.5; p.setXYZ(j, x * (0.45 + 0.75 * Math.sin(Math.min(1, y * 1.05) * 2)), y * len, Math.sin(x * 46 + i) * 0.022 * y + y * y * 0.07); tone[j] = y * 0.7 + k * 0.07 }
      g.setAttribute('aTone', new THREE.BufferAttribute(tone, 1)); g.rotateX(Math.PI / 2 - up - Math.sin(i * 5.1) * 0.09); g.translate(0, 0, 0); g.rotateY((i / n) * Math.PI * 2 + k * 0.31); g.translate(0, k * 0.035, 0); parts.push(g)
    }
  })
  const g = mergeGeometries(parts)!; parts.forEach(x => x.dispose()); g.rotateX(Math.PI / 2 - 0.25); g.computeVertexNormals(); return g
}
/** A string of thirty flowers, one for each of the last thirty days. Days you practised are in bloom. */
export class Garland {
  onFrame?: (g: Garland) => void
  private r: THREE.WebGLRenderer; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(32, 1, 0.1, 60); private u = { uTime: { value: 0 } }; private mesh: THREE.InstancedMesh; private on = new Float32Array(30); private at: THREE.Vector3[] = []; private string: THREE.Mesh
  private raf = 0; private last = 0; private t = 0; private seen = true; private drawn = false; private w = 0; private h = 0; private ro: ResizeObserver; private io: IntersectionObserver; private d = new THREE.Object3D(); private wake: THREE.InstancedBufferAttribute; private ptr = new THREE.Vector2(9, 9)
  constructor(private cv: HTMLCanvasElement, private days: boolean[], private o: { reduced: boolean }) {
    const lite = innerWidth < 700; this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6)); this.r.setClearColor(0, 0)
    const g = marigold(lite); this.wake = new THREE.InstancedBufferAttribute(this.on, 1); g.setAttribute('aOn', this.wake)
    this.mesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.DoubleSide, vertexShader: `attribute float aTone, aOn; varying vec3 vN, vP; varying float vT, vO, vI; void main(){ vec3 p = position; float close = 1.-aOn; p.xy *= mix(1.,.5,close); p.z = p.z*mix(1.,1.5,close)+close*.05; vT = aTone; vO = aOn; vI = float(gl_InstanceID); mat3 m = mat3(instanceMatrix); vN = normalize(normalMatrix*m*normal); vec4 mv = modelViewMatrix*instanceMatrix*vec4(p,1.); vP = mv.xyz; gl_Position = projectionMatrix*mv; }`, fragmentShader: `varying vec3 vN, vP; varying float vT, vO, vI; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; float l = dot(n,normalize(vec3(-.35,.8,.55)))*.5+.5, h = fract(sin(vI*91.7)*437.5); vec3 deep = mix(vec3(.6,.075,.0),vec3(.72,.17,.0),h), tip = mix(vec3(1.,.36,.005),vec3(1.,.63,.04),h); vec3 c = mix(deep,tip,smoothstep(.12,.95,vT)); vec3 bud = mix(vec3(.14,.13,.025),vec3(.32,.3,.07),vT); c = mix(bud,c,vO)*(.42+.85*l); c += vec3(1.,.8,.3)*pow(1.-max(dot(n,normalize(-vP)),0.),4.)*.12*vO; gl_FragColor = vec4(c,1.);\n#include <colorspace_fragment>\n}` }), 30); this.mesh.frustumCulled = false
    this.string = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#7c2b12' })); this.scene.add(this.string, this.mesh); this.cam.position.z = 14
    this.ro = new ResizeObserver(this.size); this.ro.observe(cv); this.size(); this.io = new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; this.last = performance.now() }); this.io.observe(cv); this.last = performance.now(); this.raf = requestAnimationFrame(this.tick)
  }
  set(days: boolean[]) { this.days = days; this.drawn = false }
  private size = () => {
    const w = this.cv.clientWidth, h = this.cv.clientHeight; if (!w || !h) return; this.w = w; this.h = h; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); const H = 2 * 14 * Math.tan((16 * Math.PI) / 180), W = H * this.cam.aspect, swags = W / H > 1.6 ? 2 : W / H > 0.95 ? 3 : 5, per = 30 / swags, rows = swags === 2 ? 1 : swags
    this.at = []; for (let i = 0; i < 30; i++) { const s = Math.floor(i / per), k = ((i % per) + 0.5) / per, e = 4 * k * (1 - k); if (rows === 1) this.at.push(new THREE.Vector3((-0.5 + (s + k) / swags) * W * 0.97, H * 0.31 - e * H * 0.52, 0)); else this.at.push(new THREE.Vector3((k - 0.5) * W * 0.94, H * 0.45 - (s / rows) * H * 0.95 - (e * H * 0.42) / rows, 0)) }
    // Oldest to newest reads left to right. Only the one-row layout has a continuous string.
    this.string.geometry.dispose(); this.string.geometry = mergeGeometries(Array.from({ length: swags }, (_, s) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-0.5, ...Array.from({ length: 11 }, (_, j) => j), 10.5].map(j => { const k = Math.max(0, Math.min(1, j / 10)), e = 4 * k * (1 - k); return rows === 1 ? new THREE.Vector3((-0.5 + (s + k) / swags) * W * 0.97, H * 0.31 - e * H * 0.52, -0.1) : new THREE.Vector3((k - 0.5) * W, H * 0.45 - (s / rows) * H * 0.95 - (e * H * 0.42) / rows, -0.1) })), 40, 0.03, 6)))!
    this.scale = rows === 1 ? Math.min(1.22, (W / 30) * 1.75) : Math.min(1.25, (W / per) * 1.12); this.drawn = false
  }
  private scale = 1
  point(x: number, y: number) { this.ptr.set(x, y) }
  spot(i: number): [number, number] { const v = this.at[i].clone().project(this.cam); return [(v.x * 0.5 + 0.5) * this.w, (0.5 - v.y * 0.5) * this.h] }
  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick); const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; if (!this.seen || document.hidden || !this.w) return
    const still = this.o.reduced || document.documentElement.dataset.motion === 'off'; if (still && this.drawn) return; this.t += dt
    for (let i = 0; i < 30; i++) { const to = this.days[i] && (still || this.t > 0.35 + i * 0.055) ? 1 : 0; this.on[i] += (to - this.on[i]) * (still ? 1 : 1 - Math.exp(-dt * 5)); const p = this.at[i], sway = still ? 0 : Math.sin(this.t * 0.9 + p.x * 0.5) * 0.07, near = still ? 0 : Math.exp(-((p.x - this.ptr.x * 4 * this.cam.aspect) ** 2 + (p.y - this.ptr.y * 4) ** 2) * 0.9); this.d.position.set(p.x + sway, p.y + sway * 0.25, (i % 2) * 0.14 + near * 0.6); this.d.rotation.set(-0.12 + sway - near * 0.3, Math.sin(i * 2.3) * 0.32 + sway * 1.5, i * 1.3 + near * 0.8); const o = this.on[i]; this.d.scale.setScalar(this.scale * (0.78 + 0.22 * o + 0.3 * Math.sin(Math.min(1, o) * Math.PI) * (still ? 0 : 1) + near * 0.16)); this.d.updateMatrix(); this.mesh.setMatrixAt(i, this.d.matrix) }
    this.wake.needsUpdate = true; this.mesh.instanceMatrix.needsUpdate = true; this.r.render(this.scene, this.cam); this.drawn = true; this.cv.dataset.ready = '1'; this.onFrame?.(this)
  }
  dispose() { cancelAnimationFrame(this.raf); this.ro.disconnect(); this.io.disconnect(); this.scene.traverse(o => { const m = o as THREE.Mesh; if (m.geometry) { m.geometry.dispose(); (m.material as THREE.Material).dispose() } }); this.r.dispose() }
}
