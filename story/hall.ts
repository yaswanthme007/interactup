import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { voice } from '@/lib/voice'
import { bubbleGeometry, col } from './glass'

// A hall with a stage, ten rows and a crowd of speech bubbles. The camera walks from the last row
// to the microphone; seats fill as `fill` rises. Your voice travels through the crowd row by row.
const ROWS = 10, HIST = 48, PETALS = 220, DUST = 260
const rand = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }
const smooth = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }
const rowY = (r: number) => -1.5 + r * 0.46, rowR = (r: number) => 13.4 + r * 1.95

const LIGHT = /* glsl */ `
  uniform float uHouse, uSpot; const vec3 FOG = vec3(.0137,.0012,.0052);
  vec3 lit(vec3 p, vec3 n, vec3 c){
    vec3 toMic = vec3(0.,1.2,0.)-p; float d = length(toMic); vec3 l = toMic/d;
    vec3 o = c*(.05+.17*uHouse)*(.55+.45*n.y);
    o += c*vec3(1.,.62,.42)*max(dot(n,l)*.75+.25,0.)*uSpot*13./(d*d*.32+7.);
    vec3 r = normalize(vec3(-p.x*.2,11.,-34.)-p); o += c*vec3(1.,.66,.22)*max(dot(n,r),0.)*(.12+.42*uHouse);
    float cone = smoothstep(2.5,1.1,length(p.xz-vec2(0.,.35)))*step(-.05,n.y); o += c*vec3(1.,.86,.72)*cone*2.1*uSpot*max(n.y,.25);
    return o;
  }
  vec3 fog(vec3 c, float d){ return mix(FOG,c,exp(-d*d*.00042)); }`

const PEOPLE = /* glsl */ `
  attribute vec4 aSeat; attribute vec3 aCol; attribute float aOrder; attribute float aId;
  uniform float uTime, uFill, uClap, uLean, uMotion, uOne, uOneAmt, uTwo, uTwoAmt; uniform float uHist[${HIST}];
  varying vec3 vN, vP, vC, vL; varying float vD, vHear;
  void main(){
    vL = position; float r = aSeat.w, on = smoothstep(0.,.03,uFill-aOrder), pop = on*(1.+.35*sin(on*3.1416));
    vec3 toMic = normalize(vec3(0.,1.4,.4)-aSeat.xyz); float yaw = atan(toMic.x,toMic.z);
    float far = length(aSeat.xz), k = clamp((far-7.)*1.35,0.,${HIST - 2}.); int i = int(k); float hear = mix(uHist[i],uHist[i+1],fract(k)); vHear = hear;
    float bob = sin(uTime*(.8+r*.7)+r*40.)*.028*uMotion, clap = abs(sin(uTime*(7.5+r*3.)+r*30.))*uClap;
    yaw += sin(uTime*(.3+r*.25)+r*20.)*.16*(1.-uLean)*uMotion;
    if(abs(aId-uTwo)<.5) yaw += 1.15*uTwoAmt; if(abs(aId-uTwo-1.)<.5) yaw -= 1.15*uTwoAmt;
    float jolt = abs(aId-uOne)<.5 ? uOneAmt : 0.;
    float pitch = uLean*.24+hear*.1-jolt*.55*abs(sin(uTime*17.)), roll = sin(uTime*(.6+r*.4)+r*9.)*.06*uMotion+(r-.5)*.12;
    vec3 q = position*(.46+r*.09)*pop*(1.+hear*.16); q.y *= 1.-clap*.1;
    float cp=cos(pitch), sp=sin(pitch), cr=cos(roll), sr=sin(roll), cy=cos(yaw), sy=sin(yaw);
    mat3 R = mat3(cy,0.,-sy, 0.,1.,0., sy,0.,cy)*mat3(1.,0.,0., 0.,cp,sp, 0.,-sp,cp)*mat3(cr,sr,0., -sr,cr,0., 0.,0.,1.);
    vec3 w = aSeat.xyz+vec3(0.,.86+bob+hear*.2+clap*.34+jolt*.1,0.)+R*q; vN = R*normal; vP = w; vC = aCol;
    vec4 mv = viewMatrix*vec4(w,1.); vD = -mv.z; gl_Position = projectionMatrix*mv;
  }`
const PEOPLE_F = /* glsl */ `
  varying vec3 vN, vP, vC, vL; varying float vD, vHear; uniform float uTime; ${LIGHT}
  void main(){
    vec3 n = normalize(vN), v = normalize(cameraPosition-vP), r = reflect(-v,n); float f = pow(1.-max(dot(n,v),0.),3.);
    vec3 c = lit(vP,n,vC); c += vec3(1.,.8,.7)*.42*uSpot*smoothstep(.93,.985,dot(r,normalize(vec3(0.,2.,.6)-vP)))*smoothstep(30.,7.,vD);
    c += vec3(1.,.55,.16)*f*(.1+.42*uHouse); c *= 1.25; c += vC*vHear*.55; c += vec3(1.)*.3*smoothstep(.86,.95,r.y)*(.25+uHouse);
    // Three dots, as in the logo. They light up as your voice reaches this seat.
    float dots = 0.; for(int i=0;i<3;i++){ float hop = vHear*.16*max(0.,sin(uTime*9.-float(i)*.9)); dots = max(dots,smoothstep(.135,.1,length(vL.xy-vec2(float(i-1)*.42,.04+hop)))); }
    c = mix(c,mix(vec3(.1,.004,.02),vec3(1.,.93,.86),clamp(.12+vHear*1.6,0.,1.)),dots*step(.1,vL.z)*.92);
    gl_FragColor = vec4(fog(c,vD),1.);
    #include <colorspace_fragment>
  }`
const SOLID = /* glsl */ `
  varying vec3 vN, vP; varying vec2 vUv; varying float vD;
  void main(){ vUv = uv; vec4 w = modelMatrix*
  #ifdef USE_INSTANCING
    instanceMatrix*
  #endif
    vec4(position,1.); vec3 n = normal;
  #ifdef USE_INSTANCING
    n = mat3(instanceMatrix)*n;
  #endif
    vN = normalize(mat3(modelMatrix)*n); vP = w.xyz; vec4 mv = viewMatrix*w; vD = -mv.z; gl_Position = projectionMatrix*mv; }`

type Uni = Record<string, { value: any }>
export type HallOptions = { reduced: boolean; portrait?: () => boolean }

export class Hall {
  /** Where the visitor stands: 0 is the last row, 1 is at the microphone, facing the seats. */
  walkTo = 1; fillTo = 0.1; leanTo = 0; /** Slides the picture sideways to leave room for words. */ shiftTo = 0; ready = false; walk = 1; fill = 0
  onFrame?: (h: Hall) => void
  private r: THREE.WebGLRenderer; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(50, 1, 0.05, 90)
  private u: Uni = { uTime: { value: 0 }, uFill: { value: 0 }, uClap: { value: 0 }, uLean: { value: 0 }, uMotion: { value: 1 }, uOne: { value: -9 }, uOneAmt: { value: 0 }, uTwo: { value: -9 }, uTwoAmt: { value: 0 }, uHist: { value: new Float32Array(HIST) }, uHouse: { value: 0.1 }, uSpot: { value: 1 }, uFall: { value: 9 }, uPR: { value: 1 } }
  private path = new THREE.CatmullRomCurve3([[0, 5.0, -27.6], [0, 3.5, -20], [0, 1.6, -11], [0.7, 0.9, -5.6], [1.9, 1.75, -0.6], [0, 1.78, 2.35]].map(p => new THREE.Vector3(...(p as [number, number, number]))))
  private raf = 0; private last = 0; private t = 0; private slow = 0; private dpr: number; private w = 0; private h = 0; private beat = 0; private clapFor = 0; private seen = true
  private ptr = new THREE.Vector2(); private ptrTo = new THREE.Vector2(); private look = new THREE.Vector3(); private ro: ResizeObserver; private io: IntersectionObserver; count = 0; private lvl = 0; private shift = 0; private drawn = false

  constructor(private cv: HTMLCanvasElement, private o: HallOptions) {
    const small = Math.min(innerWidth, innerHeight) < 700 || matchMedia('(pointer: coarse)').matches; this.dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.6)
    this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); this.r.setClearColor(col('#1f0410'), 1)
    this.seats(small); this.room(); this.air(small)
    this.ro = new ResizeObserver(this.size); this.ro.observe(cv); this.size()
    this.io = new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; this.last = performance.now() }, { rootMargin: '80px' }); this.io.observe(cv)
    this.last = performance.now(); this.raf = requestAnimationFrame(this.tick)
  }
  private solid(body: string, extra: Uni = {}, more: THREE.ShaderMaterialParameters = {}) {
    return new THREE.ShaderMaterial({ uniforms: { ...this.u, ...extra }, vertexShader: SOLID, fragmentShader: `varying vec3 vN, vP; varying vec2 vUv; varying float vD; uniform float uTime, uMotion, uFill; ${LIGHT} void main(){ vec3 n = normalize(vN), c; ${body} gl_FragColor = vec4(fog(c,vD),1.);\n#include <colorspace_fragment>\n}`, ...more })
  }

  private seats(small: boolean) {
    const at: [number, number, number, number][] = []
    for (let r = 0; r < ROWS; r++) { const R = rowR(r), n = Math.floor((R * 1.22) / 1.42); for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n - 0.5) * 1.22, x = Math.sin(a) * R; if (Math.abs(x) < 0.95) continue; at.push([x, rowY(r), 6 - Math.cos(a) * R, r]) } }
    this.count = at.length
    // One shape for every chair: a rounded back, a cushion and a foot.
    const s = new THREE.Shape(); s.moveTo(-0.52, 0); s.lineTo(-0.52, 0.62); s.bezierCurveTo(-0.52, 1.1, 0.52, 1.1, 0.52, 0.62); s.lineTo(0.52, 0)
    const back = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: small ? 1 : 2, curveSegments: 10 }); back.translate(0, 0.28, -0.5)
    const cushion = new THREE.BoxGeometry(1, 0.17, 0.72), foot = new THREE.BoxGeometry(0.2, 0.34, 0.4); cushion.translate(0, 0.34, -0.06); foot.translate(0, 0.12, -0.1)
    const parts = [back, cushion.toNonIndexed(), foot.toNonIndexed()], chair = mergeGeometries(parts)!; parts.forEach(p => p.dispose()); cushion.dispose(); foot.dispose()
    const chairs = new THREE.InstancedMesh(chair, this.solid('c = lit(vP,n,vec3(.42,.025,.03)); c += vec3(1.,.4,.16)*.025*pow(max(n.y,0.),4.);'), at.length), d = new THREE.Object3D()
    const g = bubbleGeometry(small ? 16 : 22, small ? 12 : 16, 0.62), N = at.length, seat = new Float32Array(N * 4), colr = new Float32Array(N * 3), order = new Float32Array(N), id = new Float32Array(N)
    const tones = ['#ff6f91', '#ff9dbf', '#c23a55', '#ffd0dc', '#8fbdf2', '#ffb03a', '#d4566c'].map(col), mid = (c: number) => Math.abs(c)
    // People take the front and middle first, with a little disorder.
    const rank = at.map((p, i) => ({ i, k: p[3] * 1.5 + mid(p[0]) * 0.17 + rand(i) * 5.5 })).sort((a, b) => a.k - b.k)
    at.forEach(([x, y, z, r], i) => { d.position.set(x, y, z); d.rotation.y = Math.atan2(-x, 6 - z); d.updateMatrix(); chairs.setMatrixAt(i, d.matrix); seat.set([x, y, z, rand(i + 3)], i * 4); tones[Math.floor(rand(i + 90 + r) * tones.length)].toArray(colr, i * 3); id[i] = i })
    rank.forEach(({ i }, n) => { order[i] = (n + 0.2) / N * 0.96 })
    g.setAttribute('aSeat', new THREE.InstancedBufferAttribute(seat, 4)); g.setAttribute('aCol', new THREE.InstancedBufferAttribute(colr, 3)); g.setAttribute('aOrder', new THREE.InstancedBufferAttribute(order, 1)); g.setAttribute('aId', new THREE.InstancedBufferAttribute(id, 1))
    const crowd = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: PEOPLE, fragmentShader: PEOPLE_F }), N); crowd.frustumCulled = chairs.frustumCulled = false; this.scene.add(chairs, crowd)
  }

  private room() {
    const add = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); this.scene.add(o); return o }
    // Terraces under the rows
    const step = this.solid('float aisle = smoothstep(1.02,.94,abs(vP.x)); vec3 a = mix(vec3(.07,.016,.026),vec3(.5,.03,.03),aisle); c = lit(vP,n,a); c += vec3(1.,.55,.12)*aisle*smoothstep(.06,.0,abs(abs(vP.x)-.9))*(.25+.5*uHouse);')
    for (let r = 0; r < ROWS + 2; r++) { const R = rowR(r) - 0.9, s = new THREE.Shape(), a = 0.8; s.absarc(0, 0, R + 1.95, Math.PI / 2 - a, Math.PI / 2 + a, false); s.absarc(0, 0, R, Math.PI / 2 + a, Math.PI / 2 - a, true); const g = new THREE.ExtrudeGeometry(s, { depth: 0.46, bevelEnabled: false, curveSegments: 26 }); g.rotateX(-Math.PI / 2); add(g, step, 0, rowY(r) - 0.46, 6) }
    // Stage, curtain, walls
    add(new THREE.PlaneGeometry(60, 16).rotateX(-Math.PI / 2), this.solid('c = lit(vP,n,vec3(.05,.012,.02));'), 0, -1.55, -6)
    const wood = this.solid('float b = fract(vP.x*1.35), id = floor(vP.x*1.35), g = sin(vP.z*3.+id*19.+sin(vP.z*9.+id*7.)*.4); vec3 w = mix(vec3(.3,.085,.035),vec3(.42,.135,.055),.5+.5*g)*(.86+.14*sin(id*37.)); w *= smoothstep(0.,.03,b)*smoothstep(1.,.97,b)*.6+.4; c = lit(vP,n,w);')
    add(new THREE.CylinderGeometry(8.6, 8.6, 1.55, 72, 1, false, Math.PI / 2, Math.PI), wood, 0, -0.775, 4.2)
    add(new THREE.BoxGeometry(24, 1.55, 6), wood, 0, -0.775, 6)
    const cloth = new THREE.PlaneGeometry(30, 13, 180, 6), p = cloth.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sin(x * 3.1 + Math.sin(x * 0.9) * 1.6) * 0.34 + Math.sin(x * 7.3 + y * 0.12) * 0.07) } cloth.computeVertexNormals()
    const curtain = add(cloth, this.solid('float hem = smoothstep(.055,.045,vUv.y); vec3 a = mix(vec3(.62,.022,.02),vec3(.95,.5,.07),hem); c = lit(vP,n,a); float pool = exp(-dot((vP.xy-vec2(0.,3.))*vec2(.2,.24),(vP.xy-vec2(0.,3.))*vec2(.2,.24))); c += a*vec3(1.,.5,.36)*pool*.62*uSpot*max(n.z*-1.,0.);', {}, { side: THREE.DoubleSide }), 0, 6.3, 6.6); curtain.rotation.y = Math.PI
    add(new THREE.CylinderGeometry(35, 35, 20, 80, 1, true, Math.PI - 1.1, 2.2), this.solid('n = -n; float a = atan(vP.x,-vP.z+6.)*30., pil = smoothstep(.5,.44,abs(fract(a/3.4)-.5)); float door = step(abs(vP.x),1.25)*step(vP.y,5.6+sqrt(max(0.,1.5625-vP.x*vP.x))); vec3 w = mix(vec3(.12,.014,.032),vec3(.2,.02,.04),pil); c = lit(vP,n,w); c += vec3(1.,.42,.08)*.05*pil*exp(-abs(vP.y-8.)*.5)*(.4+uHouse); c = mix(c,vec3(1.,.62,.24)*(.55+.4*uHouse),door*smoothstep(1.25,1.1,abs(vP.x)));', {}, { side: THREE.BackSide }), 0, 5, 6)
    // The microphone
    const steel = this.solid('vec3 v = normalize(cameraPosition-vP), r = reflect(-v,n); c = vec3(.09,.05,.06)+vec3(1.,.82,.7)*(smoothstep(.55,.95,r.y)*.95+smoothstep(.8,.98,-r.z)*.35+.25*pow(1.-max(dot(n,v),0.),3.));')
    const mesh = this.solid('vec3 v = normalize(cameraPosition-vP), r = reflect(-v,n); vec2 q = fract(vUv*vec2(46.,26.))-.5; float hole = smoothstep(.5,.24,length(q)); c = mix(vec3(.75,.5,.42),vec3(.05,.015,.02),hole)*(.35+.9*max(n.y*.6+.5,0.)); c += vec3(1.,.8,.66)*smoothstep(.7,.98,r.y)*.6*(1.-hole);')
    add(new THREE.CylinderGeometry(0.014, 0.017, 1.3, 12), steel, 0, 0.65, 0); add(new THREE.CylinderGeometry(0.2, 0.23, 0.035, 40), steel, 0, 0.02, 0)
    const mic = new THREE.Group(), head = new THREE.Mesh(new THREE.SphereGeometry(0.062, 40, 28).scale(1, 1.12, 1), mesh), body = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.022, 0.2, 24), steel), ring = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.008, 10, 40).rotateX(Math.PI / 2), steel); body.position.y = -0.14; ring.position.y = -0.012; mic.add(head, body, ring); mic.position.set(0, 1.46, 0.02); mic.rotation.x = 0.42; this.scene.add(mic)
  }

  private air(small: boolean) {
    const u = this.u, light = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const
    // The beam, from the lamp above the last row down to the microphone
    const from = new THREE.Vector3(0, 10.6, -28), to = new THREE.Vector3(0, 0.1, 0.35), len = from.distanceTo(to), beam = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 1.75, len, 48, 1, true).translate(0, -len / 2, 0), new THREE.ShaderMaterial({ uniforms: u, ...light, side: THREE.DoubleSide, vertexShader: 'varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix*vec4(position,1.); vV = -mv.xyz; vN = normalMatrix*normal; gl_Position = projectionMatrix*mv; }', fragmentShader: 'varying vec2 vUv; varying vec3 vN, vV; uniform float uTime, uSpot; void main(){ float f = pow(abs(dot(normalize(vN),normalize(vV))),2.2), smoke = .75+.25*sin(vUv.y*9.-uTime*.35+sin(vUv.x*12.6+uTime*.2)*1.4); float near = smoothstep(.6,5.,length(vV)); gl_FragColor = vec4(vec3(1.,.72,.55)*f*smoke*near*(.07+.2*vUv.y*vUv.y)*uSpot,1.); }' }))
    beam.position.copy(from); beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), to.clone().sub(from).normalize()); this.scene.add(beam)
    // Marigold bulbs, strung in swags along the wall and over the stage
    const bulbs: number[] = [], swag = (n: number, f: (k: number) => [number, number, number]) => { for (let i = 0; i < n; i++) bulbs.push(...f(i / (n - 1))) }
    for (const [y, dip] of [[11.4, 1.5], [7.4, 0.9]]) for (let s = 0; s < 9; s++) swag(small ? 14 : 20, k => { const a = -0.95 + ((s + k) / 9) * 1.9, e = 4 * k * (1 - k); return [Math.sin(a) * 34.4, y - e * dip, 6 - Math.cos(a) * 34.4] })
    for (let s = 0; s < 5; s++) swag(small ? 16 : 24, k => { const e = 4 * k * (1 - k); return [-12.5 + (s + k) * 5, 9.6 - e * 1.6, 5.4] })
    const pts = (a: number[], v: string, f: string) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); const o = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, ...light, vertexShader: v, fragmentShader: f })); o.frustumCulled = false; this.scene.add(o); return o }
    pts(bulbs, 'uniform float uTime, uHouse, uPR; varying float vA; void main(){ float i = float(gl_VertexID), t = .72+.28*sin(uTime*1.7+i*2.4); vA = (.4+.75*uHouse)*t; vec4 mv = viewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mv; gl_PointSize = uPR*430./-mv.z; }', 'varying float vA; void main(){ float d = length(gl_PointCoord-.5)*2.; float g = pow(max(1.-d,0.),2.6)*.5+smoothstep(.36,.2,d); gl_FragColor = vec4(mix(vec3(1.,.42,.03),vec3(1.,.83,.45),smoothstep(.4,.1,d))*g*vA,1.); }')
    pts([0, 10.6, -28], 'uniform float uPR; varying float vF; void main(){ vec4 mv = viewMatrix*vec4(position,1.); vF = smoothstep(4.,16.,-mv.z); gl_Position = projectionMatrix*mv; gl_PointSize = uPR*230.; }', 'uniform float uSpot; varying float vF; void main(){ vec2 q = gl_PointCoord-.5; float d = length(q)*2.; float g = pow(max(1.-d,0.),3.)*.8+smoothstep(.12,.05,d)+.16*exp(-abs(q.y)*70.)*max(1.-d,0.); gl_FragColor = vec4(vec3(1.,.82,.68)*g*uSpot*vF,1.); }')
    const dust: number[] = []; for (let i = 0; i < DUST; i++) { const k = rand(i + 5), a = rand(i + 700) * 6.28, R = Math.sqrt(rand(i + 1300)) * (0.4 + k * 1.7); dust.push(Math.cos(a) * R, 11 - k * 10.6, -24 + k * 24 + Math.sin(a) * R) }
    pts(dust, 'uniform float uTime, uPR; varying float vA; void main(){ float i = float(gl_VertexID); vec3 p = position+vec3(sin(uTime*.21+i)*.5,sin(uTime*.16+i*1.7)*.6,cos(uTime*.18+i*2.3)*.5); vec4 mv = viewMatrix*vec4(p,1.); vA = .45*smoothstep(.5,2.5,-mv.z)*(.5+.5*sin(uTime+i*3.)); gl_Position = projectionMatrix*mv; gl_PointSize = uPR*min(26./-mv.z,9.); }', 'uniform float uSpot; varying float vA; void main(){ float d = length(gl_PointCoord-.5)*2.; gl_FragColor = vec4(vec3(1.,.76,.58)*pow(max(1.-d,0.),2.)*vA*uSpot,1.); }')
    // Petals, thrown at the end
    const pg = new THREE.PlaneGeometry(0.17, 0.12, 2, 1), pp = pg.attributes.position as THREE.BufferAttribute; for (let i = 0; i < pp.count; i++) pp.setZ(i, Math.abs(pp.getX(i)) * 0.35); const ids = new Float32Array(PETALS); for (let i = 0; i < PETALS; i++) ids[i] = i; pg.setAttribute('aId', new THREE.InstancedBufferAttribute(ids, 1))
    const petals = new THREE.InstancedMesh(pg, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: `attribute float aId; uniform float uTime, uFall; varying float vS, vH; float h(float n){ return fract(sin(n*127.1+311.7)*43758.5453); } void main(){ float r = h(aId), r2 = h(aId+50.), r3 = h(aId+99.), t = uFall-r*1.6, y = 6.8+r2*2.-t*(1.05+r3*.5), a = uTime*(1.4+r2*2.6)+r*30.; float on = step(0.,t)*smoothstep(-.6,0.,y+.9); mat3 R = mat3(cos(a),0.,-sin(a),0.,1.,0.,sin(a),0.,cos(a))*mat3(1.,0.,0.,0.,cos(a*.7),sin(a*.7),0.,-sin(a*.7),cos(a*.7)); vec3 w = vec3((r3-.5)*9.+sin(t*1.7+r*20.)*.5,max(y,.03),-6.+r2*7.)+R*position*on*(.7+r*.6); vS = .55+.45*abs((R*vec3(0.,0.,1.)).y); vH = r; gl_Position = projectionMatrix*viewMatrix*vec4(w,1.); }`, fragmentShader: 'varying float vS, vH; void main(){ gl_FragColor = vec4(mix(vec3(1.,.28,.01),vec3(1.,.62,.05),vH)*vS,1.);\n#include <colorspace_fragment>\n}' }), PETALS); petals.frustumCulled = false; this.scene.add(petals)
  }

  private size = () => { const w = this.cv.clientWidth, h = this.cv.clientHeight; if (!w || !h) return; this.w = w; this.h = h; this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w / h < 0.8 ? 66 : w / h < 1.3 ? 56 : 47; this.cam.updateProjectionMatrix(); this.u.uPR.value = (h * this.dpr) / 900; this.drawn = false }
  point(x: number, y: number) { this.ptrTo.set(x, y) }
  /** The seats clap, and petals fall on the stage. */
  clap(seconds = 4) { this.clapFor = seconds; this.u.uFall.value = 0; this.drawn = false }
  private someone(skip = 0) { const n = Math.max(1, Math.floor(this.fill * this.count)), a = (this.scene.children[1] as THREE.InstancedMesh).geometry.attributes.aOrder as THREE.BufferAttribute; for (let k = 0; k < 40; k++) { const i = Math.floor(Math.random() * (this.count - 1)); if (a.getX(i) * this.count < n && (!skip || a.getX(i + 1) * this.count < n)) return i } return -9 }
  cough() { this.u.uOne.value = this.someone(); this.u.uOneAmt.value = 1 }
  whisper() { this.u.uTwo.value = this.someone(1); this.beat = 2.6 }
  /** Pretend someone spoke, for the story scenes where no microphone is on. */
  say(k: number) { this.lvl = Math.max(this.lvl, k) }

  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick); const raw = (now - this.last) / 1000, dt = Math.min(0.05, raw), ease = (k: number) => 1 - Math.exp(-dt * k); this.last = now
    if (!this.seen || document.hidden || !this.w) return
    const still = this.o.reduced || document.documentElement.dataset.motion === 'off', u = this.u
    if (this.ready && raw > 0.026 && raw < 1) { if ((this.slow += raw > 0.06 ? 4 : 1) >= 45 && this.dpr > 0.7) { this.dpr = this.dpr > 1 ? 1 : 0.7; this.slow = 0; this.size() } } else if (this.slow > 0) this.slow -= 0.5
    if (!still) this.t += dt; u.uTime.value = this.t; u.uMotion.value = still ? 0 : 1
    const moved = Math.abs(this.walkTo - this.walk) + Math.abs(this.fillTo - this.fill) > 0.0005
    this.walk = still ? this.walkTo : this.walk + (this.walkTo - this.walk) * ease(4.5); this.fill = still ? this.fillTo : this.fill + (this.fillTo - this.fill) * ease(1.7)
    if (still && this.drawn && !moved && !voice.on) { this.onFrame?.(this); return }
    u.uFill.value = this.fill; u.uHouse.value = 0.1 + 0.9 * smooth(this.fill * 1.1); u.uLean.value += (this.leanTo - u.uLean.value) * ease(2)
    this.clapFor = Math.max(0, this.clapFor - dt); u.uClap.value += ((this.clapFor > 0 && !still ? 1 : 0) - u.uClap.value) * ease(6); u.uFall.value = still ? 99 : Math.min(99, u.uFall.value + dt)
    u.uOneAmt.value *= Math.exp(-dt * 3.4); this.beat = Math.max(0, this.beat - dt); u.uTwoAmt.value += ((this.beat > 0 ? 1 : 0) - u.uTwoAmt.value) * ease(6)
    this.lvl += ((voice.on || voice.held ? voice.level : 0) - this.lvl) * ease(14); const h = u.uHist.value as Float32Array; h.copyWithin(1, 0); h[0] = still ? 0 : this.lvl
    this.ptr.lerp(this.ptrTo, ease(3))
    const k = Math.max(0, Math.min(1, this.walk)), p = this.path.getPoint(k), yaw = Math.PI * smooth((k - 0.56) / 0.44), step = still ? 0 : Math.sin(k * 60) * 0.035 * Math.min(1, Math.abs(this.walkTo - this.walk) * 14)
    this.shift = still || !this.drawn ? this.shiftTo : this.shift + (this.shiftTo - this.shift) * ease(3); if (Math.abs(this.shift) > 0.001) this.cam.setViewOffset(this.w, this.h, -this.shift * this.w, 0, this.w, this.h); else this.cam.clearViewOffset()
    const far = this.cam.aspect < 0.8 ? 0.9 : 0; this.cam.position.set(p.x + (still ? 0 : Math.sin(this.t * 0.3) * 0.02), p.y + step + far * 0.12, p.z + far * k)
    // Look at the microphone on the way in, then turn round to the seats.
    const pitch = -0.16 * (1 - smooth(k * 1.6)) + (k > 0.7 ? -0.005 : 0.03); this.look.set(this.cam.position.x - Math.sin(yaw - this.ptr.x * 0.07) * 10, this.cam.position.y + Math.tan(pitch + this.ptr.y * 0.03) * 10, this.cam.position.z + Math.cos(yaw - this.ptr.x * 0.07) * 10); this.cam.lookAt(this.look)
    this.r.render(this.scene, this.cam); this.drawn = true; if (!this.ready) { this.ready = true; this.cv.dataset.ready = '1' } this.onFrame?.(this)
  }
  dispose() { cancelAnimationFrame(this.raf); this.ro.disconnect(); this.io.disconnect(); this.scene.traverse(o => { const m = o as THREE.Mesh; if (m.geometry) { m.geometry.dispose(); (m.material as THREE.Material).dispose() } }); this.r.dispose() }
}
