import * as THREE from 'three'

// Shared look: blown glass, a lit studio, and a backdrop that the glass can bend.
export const col = (h: string) => new THREE.Color(h)
export const C = { wings: '#1f0410', wingsLit: '#5c0f2c', sindoor: '#a62b45', sindoorLit: '#c24d63', rani: '#f7619b', blush: '#ffd6db', blushLit: '#fff4f1', breath: '#a9cbf0', breathLit: '#e2f0fd', sky: '#bfd8f4', skyLit: '#f1f7fe' }

/** A pillow with a tail. The sphere's pole becomes the tail, so detail sits where it is needed. */
export function bubbleGeometry(w: number, h: number, depth = 0.66) {
  const g = new THREE.SphereGeometry(1, w, h), p = g.attributes.position as THREE.BufferAttribute
  const v = new THREE.Vector3(), dir = new THREE.Vector3(-0.62, -0.78, 0).normalize()
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir)
  const soft = (n: number) => Math.sign(n) * Math.pow(Math.abs(n), 0.8)
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyQuaternion(turn).normalize()
    const k = Math.pow(Math.max(0, v.dot(dir)), 22)
    p.setXYZ(i, soft(v.x) * 1.22 - k * 0.42, soft(v.y) * 0.92 - k * 0.56, soft(v.z) * depth * (1 - k * 0.5))
  }
  g.computeVertexNormals()
  // Close the seam where the sphere's first and last columns meet.
  const n = g.attributes.normal as THREE.BufferAttribute, a = new THREE.Vector3(), b = new THREE.Vector3()
  for (let y = 0; y <= h; y++) { const i = y * (w + 1), j = i + w; a.fromBufferAttribute(n, i).add(b.fromBufferAttribute(n, j)).normalize(); n.setXYZ(i, a.x, a.y, a.z); n.setXYZ(j, a.x, a.y, a.z) }
  return g
}

// Softboxes around the subject, found by ray instead of an environment map. This is what you see reflected.
const STUDIO = /* glsl */ `
  float uSoft = 0.;
  float panel(vec3 r, vec3 c, vec3 right, vec2 half_, float soft){
    float d = length(c); vec3 n = c/d, up = normalize(cross(n,right)); float k = dot(r,n); if(k<=.02) return 0.;
    vec3 q = r*(d/k); vec2 e = vec2(abs(dot(q,right)),abs(dot(q,up)))-half_; soft += uSoft; return smoothstep(soft,-soft,max(e.x,e.y))/(1.+uSoft*.55);
  }
  vec3 studio(vec3 r){
    vec3 c = vec3(.34,.24,.27)*.9 + vec3(.5,.36,.38)*smoothstep(-.4,1.,r.y);
    c += vec3(17.)*panel(r,vec3(-1.,8.,4.),vec3(1.,0.,0.),vec2(4.6,1.7),.5);
    c += vec3(15.,8.4,10.8)*panel(r,vec3(-8.,1.5,4.),normalize(vec3(.45,0.,.9)),vec2(.7,4.2),.35);
    c += vec3(13.,17.,21.)*panel(r,vec3(8.,.5,3.4),normalize(vec3(-.4,0.,.92)),vec2(.5,3.8),.3);
    c += vec3(7.,2.4,1.7)*panel(r,vec3(1.,-8.,2.5),vec3(1.,0.,0.),vec2(4.6,.8),.8);
    return c;
  }`

/** Blown glass: bends and splits what is behind it, tints with depth, reflects the studio, has a soap-film edge. */
export function glass(color = '#ffdbe5', thickness = 1.5, rough = 0) {
  const u = { uTime: { value: 0 }, uVoice: { value: 0 }, uColor: { value: col(color) }, uThick: { value: thickness }, uRough: { value: rough }, uMilk: { value: 0 }, uFilm: { value: 1 }, tBack: { value: null as THREE.Texture | null } }
  const m = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: /* glsl */ `
      uniform float uTime, uVoice; varying vec3 vN, vP, vT; varying float vS;
      void main(){
        float wob = sin(position.x*2.6+uTime*4.6)*sin(position.y*3.1-uTime*3.9)+.5*sin(position.x*5.2-uTime*6.);
        vec3 q = position+normal*wob*(.012+.11*uVoice), nn = normal; vT = vec3(1.);
        #ifdef USE_INSTANCING
          q = (instanceMatrix*vec4(q,1.)).xyz; mat3 im = mat3(instanceMatrix); nn = im*(nn/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2]))); vS = length(im[0]);
        #else
          vS = min(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));
        #endif
        #ifdef USE_INSTANCING_COLOR
          vT = instanceColor.rgb;
        #endif
        vec4 mv = modelViewMatrix*vec4(q,1.); vP = mv.xyz; vN = normalize(normalMatrix*nn); gl_Position = projectionMatrix*mv;
      }`,
    fragmentShader: /* glsl */ `
      precision highp float; varying vec3 vN, vP, vT; varying float vS; uniform mat4 projectionMatrix;
      uniform sampler2D tBack; uniform vec3 uColor; uniform float uThick, uRough, uMilk, uFilm, uTime;
      ${STUDIO}
      vec2 through(vec3 v, vec3 n, float ior){ vec4 q = projectionMatrix*vec4(vP+refract(v,n,1./ior)*uThick*vS,1.); return q.xy/q.w*.5+.5; }
      vec3 behind(vec2 a, vec2 b, vec2 c){
        float l = uRough*6.; return vec3(textureLod(tBack,a,l).r, textureLod(tBack,b,l).g, textureLod(tBack,c,l).b);
      }
      void main(){
        vec3 n = normalize(vN), v = normalize(vP); float k = max(dot(n,-v),0.), f = pow(1.-k,5.), edge = pow(1.-k,2.2);
        vec2 g = through(v,n,1.21), rr = through(v,n,1.21-.012-.022*edge), bb = through(v,n,1.21+.012+.022*edge);
        vec3 c = behind(rr,g,bb);
        if(uRough>.02){ float w = uRough*.02; c = c*.4 + .15*(behind(rr+vec2(w,w),g+vec2(w,w),bb+vec2(w,w))+behind(rr-vec2(w,w),g-vec2(w,w),bb-vec2(w,w))+behind(rr+vec2(w,-w),g+vec2(w,-w),bb+vec2(w,-w))+behind(rr+vec2(-w,w),g+vec2(-w,w),bb+vec2(-w,w))); }
        vec3 tint = uColor*vT; c *= pow(max(tint,vec3(.02)),vec3(.62+1.5*edge)); c = mix(c,tint,uMilk);
        c += tint*.10*smoothstep(-.3,1.,n.y)+tint*.16*edge;                       // light caught in the body
        uSoft = uRough*7.; vec3 r = reflect(v,n), film = .5+.5*cos(6.2832*(vec3(1.,1.22,1.45)*(1.1+k*1.5+n.y*.35)+vec3(0.,.08,.2)));
        float F = .035+.965*f; c = mix(c, studio(r)*mix(vec3(1.),film*1.5,.55*uFilm), F*.55) + studio(r)*.022;
        c += film*uFilm*edge*edge*.55;                                               // soap film at the rim
        gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  })
  return { m, u }
}

/** Solid gloss, for the three dots. */
export const pearl = () => new THREE.ShaderMaterial({
  vertexShader: 'varying vec3 vN, vP; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vP = mv.xyz; vN = normalize(normalMatrix*normal); gl_Position = projectionMatrix*mv; }',
  fragmentShader: `varying vec3 vN, vP; ${STUDIO} void main(){ vec3 n = normalize(vN), v = normalize(vP); vec3 c = mix(vec3(1.,.62,.66),vec3(1.),smoothstep(-.7,.5,n.y)); c += studio(reflect(v,n))*.03; gl_FragColor = vec4(c,1.);\n#include <colorspace_fragment>\n}`,
})

/** Draws everything on layer 1 to a small picture first; the glass reads from that. */
export class Behind {
  rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, samples: 4 })
  size(w: number, h: number) { this.rt.setSize(Math.max(4, Math.round(w)), Math.max(4, Math.round(h))) }
  render(r: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.PerspectiveCamera) { cam.layers.set(1); r.setRenderTarget(this.rt); r.render(scene, cam); r.setRenderTarget(null); cam.layers.enable(0) }
}

export type Look = { base: string; lit: string; right?: string; rightLit?: string }

const BACK = /* glsl */ `
  varying vec2 vUv;
  uniform float uGrain; uniform vec3 uA0, uA1, uB0, uB1, uAR, uARL, uBR, uBRL, uInk; uniform float uSplitA, uSplitB, uM, uClose, uTime, uVoice, uGlow, uTextA, uShade;
  uniform vec2 uSize, uLight, uCast; uniform vec4 uText; uniform vec2 uHubs[8]; uniform sampler2D tText;
  float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  vec3 look(vec3 base, vec3 lit, vec3 rb, vec3 rl, float split, vec2 p){
    float d = distance(p,uLight)/uSize.y; float f = exp(-d*d*6.);
    vec3 c = mix(base,lit,f);
    if(split>.5){ float e = p.x + sin(p.y*1.5+uTime*.9)*.13 + sin(p.y*3.7-uTime*1.3)*(.05+.5*uVoice);
      float dl = length((p-vec2(-uSize.x*.2,-.8))/uSize.y), dr = length((p-vec2(uSize.x*.2,-.8))/uSize.y);
      c = mix(mix(base,lit,exp(-dl*dl*5.)), mix(rb,rl,exp(-dr*dr*5.)), smoothstep(-.012,.012,e)); }
    return c;
  }
  void main(){
    vec2 p = (vUv-.5)*uSize;
    vec3 a = look(uA0,uA1,uAR,uARL,uSplitA,p), b = look(uB0,uB1,uBR,uBRL,uSplitB,p);
    vec2 q = p-uLight; float an = atan(q.y,q.x), d = length(q)*(1.+.035*sin(an*3.+uTime*.8)+.02*sin(an*7.-uTime)), R = length(uSize)*1.12, e = uM*uM*(3.-2.*uM);
    float rad = uClose>.5 ? (1.-e)*R : e*R, k = uClose>.5 ? smoothstep(rad-.03,rad+.5*(1.-e)+.02,d) : 1.-smoothstep(rad-.5*e-.02,rad+.03,d);
    if(uM<=.001) k = 0.; if(uM>=.999) k = 1.;
    vec3 c = mix(a,b,k);
    if(uTextA>.001){
      vec2 px = vec2(vUv.x, 1.-vUv.y); vec2 t = (px-uText.xy)/uText.zw;
      t.y += sin(t.x*14.-uTime*9.)*uVoice*.05; t.x += sin(t.y*9.+uTime*7.)*uVoice*.006;
      float ta = texture2D(tText,vec2(t.x,1.-t.y)).a; // read outside the test below, or a faint line shows at the edge
      if(t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.) c = mix(c,uInk,ta*uTextA);
    }
    // Light gathers under the glass, with a soft shade around it.
    vec2 s = (p-uCast-vec2(.35,-.75)); float o = dot(s*vec2(.8,1.15),s*vec2(.8,1.15));
    c *= mix(vec3(1.), vec3(.86,.7,.72), min(1.,uShade)*exp(-o/(uShade*uShade*2.6+.001))*step(.01,uShade));
    if(uGlow>.001) for(int i=0;i<8;i++){ vec2 g = p-uHubs[i]; float dd = dot(g,g); c += uGlow*(vec3(.16,.065,.008)*exp(-dd/1.0)+vec3(.12,.06,.01)*exp(-dd/.12)); }
    gl_FragColor = vec4(c,1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb += (h(gl_FragCoord.xy+fract(uTime))-.5)*uGrain;
  }`

export function backdrop() {
  const v3 = () => ({ value: new THREE.Color() })
  const u: Record<string, { value: any }> = {
    uA0: v3(), uA1: v3(), uB0: v3(), uB1: v3(), uAR: v3(), uARL: v3(), uBR: v3(), uBRL: v3(), uInk: { value: col('#ffe9e6') }, uSplitA: { value: 0 }, uSplitB: { value: 0 },
    uM: { value: 0 }, uClose: { value: 0 }, uTime: { value: 0 }, uVoice: { value: 0 }, uGlow: { value: 0 }, uTextA: { value: 0 }, uShade: { value: 0 }, uGrain: { value: 0.022 },
    uSize: { value: new THREE.Vector2(1, 1) }, uLight: { value: new THREE.Vector2() }, uCast: { value: new THREE.Vector2() }, uText: { value: new THREE.Vector4(0, 0, 1, 1) },
    uHubs: { value: Array.from({ length: 8 }, () => new THREE.Vector2(999, 999)) }, tText: { value: new THREE.Texture() },
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 vUv; void main(){ vUv = position.xy*.5+.5; gl_Position = vec4(position.xy,.99999,1.); }', fragmentShader: BACK, depthWrite: false, depthTest: false }))
  mesh.frustumCulled = false; mesh.renderOrder = -10
  mesh.onBeforeRender = r => { u.uGrain.value = r.getRenderTarget() ? 0 : 0.022; (mesh.material as THREE.ShaderMaterial).uniformsNeedUpdate = true }
  const set = (a: Look, b: Look, m: number, close: boolean) => {
    u.uA0.value.set(a.base); u.uA1.value.set(a.lit); u.uB0.value.set(b.base); u.uB1.value.set(b.lit); u.uM.value = m; u.uClose.value = close ? 1 : 0
    u.uSplitA.value = a.right ? 1 : 0; u.uSplitB.value = b.right ? 1 : 0
    if (a.right) { u.uAR.value.set(a.right); u.uARL.value.set(a.rightLit!) } if (b.right) { u.uBR.value.set(b.right); u.uBRL.value.set(b.rightLit!) }
  }
  return { mesh, u, set }
}

/** Copies a real heading into a texture, line for line, so the glass can refract it. */
export class Headline {
  private canvas = document.createElement('canvas'); private tex: THREE.CanvasTexture | null = null; private box = { x: 0, y: 0, w: 1, h: 1 }
  constructor(private el: HTMLElement, private back: ReturnType<typeof backdrop>) {}
  draw() {
    const el = this.el, cs = getComputedStyle(el), r = el.getBoundingClientRect(), pad = parseFloat(cs.fontSize) * 0.3, d = Math.min(devicePixelRatio || 1, 2)
    const w = r.width + pad * 2, h = r.height + pad * 2; if (r.width < 2) return
    const c = this.canvas; c.width = Math.min(4096, w * d); c.height = Math.min(4096, h * d); const g = c.getContext('2d')! as CanvasRenderingContext2D & { fontStretch: string; letterSpacing: string }
    g.scale(c.width / w, c.height / h); g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; try { g.fontStretch = 'expanded'; g.letterSpacing = cs.letterSpacing } catch {}
    g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'
    const range = document.createRange(), walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    for (let n = walk.nextNode() as Text | null; n; n = walk.nextNode() as Text | null) {
      // Split each text node where the browser wrapped it.
      const words = [...n.data.matchAll(/\S+/g)]; let line: { t: string; l: number; r: number; top: number } | null = null
      const flush = () => { if (!line) return; const m = g.measureText(line.t), k = (line.r - line.l) / (m.width || 1); g.save(); g.translate(line.l - r.left + pad, line.top - r.top + pad + m.fontBoundingBoxAscent); g.scale(k, 1); g.fillText(line.t, 0, 0); g.restore() }
      for (const m of words) { range.setStart(n, m.index!); range.setEnd(n, m.index! + m[0].length); const b = range.getBoundingClientRect(); if (line && Math.abs((line as any).top - b.top) < 4) { line.t += ' ' + m[0]; line.r = b.right } else { flush(); line = { t: m[0], l: b.left, r: b.right, top: b.top } } }
      flush()
    }
    this.tex?.dispose(); this.tex = new THREE.CanvasTexture(c); this.tex.anisotropy = 4; this.back.u.tText.value = this.tex
    this.box = { x: pad, y: pad, w, h }
  }
  /** Keep the drawn heading exactly where the page has it. */
  place(host: DOMRect, alpha: number) {
    const u = this.back.u; u.uTextA.value = this.tex ? alpha : 0; if (!alpha || !this.tex) return
    const r = this.el.getBoundingClientRect(); u.uText.value.set((r.left - host.left - this.box.x) / host.width, (r.top - host.top - this.box.y) / host.height, this.box.w / host.width, this.box.h / host.height)
  }
  dispose() { this.tex?.dispose() }
}
