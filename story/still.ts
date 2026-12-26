import * as THREE from 'three'
import { voice } from '@/lib/voice'
import { Behind, C, Headline, backdrop, bubbleGeometry, col, glass, type Look } from './glass'

export type Tone = 'red' | 'pink' | 'blue' | 'dark'
export type Blob = { x: number; y: number; s: number; c: string; flip?: boolean; milk?: number }
const LOOK: Record<Tone, Look> = { red: { base: C.sindoor, lit: C.sindoorLit }, pink: { base: '#ff9dbf', lit: '#ffe0ea' }, blue: { base: C.breath, lit: C.breathLit }, dark: { base: C.wings, lit: '#6d1233' } }

/** The same glass, composed once for the top of a page. */
export function mountStill(canvas: HTMLCanvasElement, host: HTMLElement, o: { tone: Tone; blobs: Blob[]; tall: Blob[]; mirror?: boolean; anchor?: string }) {
  const small = matchMedia('(pointer: coarse)').matches || innerWidth < 700, reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const r = new THREE.WebGLRenderer({ canvas, antialias: true }); let dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75)
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 1, 0.1, 60), behind = new Behind(), back = backdrop(), geo = bubbleGeometry(88, 66); cam.position.z = 16
  const h1 = o.mirror ? host.querySelector<HTMLElement>('h1') : null, head = h1 ? new Headline(h1, back) : null; if (h1) back.u.uInk.value.copy(col(getComputedStyle(h1).color))
  const items = o.blobs.map((b, i) => { const g = glass(b.c), m = new THREE.Mesh(geo, g.m); g.u.tBack.value = behind.rt.texture; g.u.uMilk.value = b.milk ?? 0; scene.add(m); return { m, g } }); back.mesh.layers.set(1); scene.add(back.mesh)
  back.set(LOOK[o.tone], LOOK[o.tone], 0, false)
  let W = 1, H = 10.09, w = 0, h = 0, raf = 0, last = performance.now(), t = 0, seen = true, lvl = 0, slow = 0, drawn = false; const ptr = new THREE.Vector2(99, 99), at = o.blobs.map(() => new THREE.Vector2())
  const size = () => { w = canvas.clientWidth; h = canvas.clientHeight; if (!w || !h) return; r.setPixelRatio(dpr); r.setSize(w, h, false); behind.size(w * dpr * 0.6, h * dpr * 0.6); cam.aspect = w / h; cam.updateProjectionMatrix(); W = H * cam.aspect; back.u.uSize.value.set(W, H); head?.draw(); drawn = false }
  const ro = new ResizeObserver(size); ro.observe(canvas); size(); document.fonts?.ready.then(() => head?.draw())
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting }); io.observe(canvas)
  const move = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; const b = canvas.getBoundingClientRect(); ptr.set(((e.clientX - b.left) / b.width - 0.5) * W, (0.5 - (e.clientY - b.top) / b.height) * H) }, out = () => ptr.set(99, 99)
  host.addEventListener('pointermove', move); host.addEventListener('pointerleave', out)
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick); const raw = (now - last) / 1000, dt = Math.min(0.05, raw), ease = (k: number) => 1 - Math.exp(-dt * k); last = now
    const still = reduced || document.documentElement.dataset.motion === 'off'; if (!seen || document.hidden || !w) return
    if (still && drawn && !voice.on && !o.anchor) { return }
    if (drawn && raw > 0.026 && raw < 1) { if ((slow += raw > 0.06 ? 4 : 1) >= 45 && dpr > 0.8) { dpr = dpr > 1 ? 1 : 0.75; slow = 0; r.setPixelRatio(dpr); r.setSize(w, h, false); behind.size(w * dpr * 0.6, h * dpr * 0.6) } } else if (slow > 0) slow -= 0.5
    if (!still) t += dt; lvl += (voice.level - lvl) * ease(voice.level > lvl ? 18 : 6)
    const rect = canvas.getBoundingClientRect(), tall = W / H < 0.95, set = tall ? o.tall : o.blobs, has = ptr.x < 90 && !still
    items.forEach(({ m, g }, i) => {
      const b = set[i]; if (!b) { m.visible = false; return } m.visible = true
      let x = b.x * W, y = b.y * H, s = b.s * Math.min(W, H * 1.7), sy = s
      if (i === 0 && o.anchor) { const a = host.querySelector(o.anchor)?.getBoundingClientRect(); if (a) { x = ((a.left + a.width / 2 - rect.left) / rect.width - 0.5) * W; y = (0.5 - (a.top + a.height * 0.46 - rect.top) / rect.height) * H; s = ((a.width / rect.width) * W) / 2.62; sy = ((a.height / rect.height) * H) / 2.35 } }
      const pull = i === 0 && !o.anchor ? 0.22 : i ? 0.05 * (i % 2 ? -1 : 1) : 0
      at[i].x += ((has ? (ptr.x - x) * pull : 0) - at[i].x) * ease(3); at[i].y += ((has ? (ptr.y - y) * pull : 0) - at[i].y) * ease(3)
      const p = i * 1.7, grow = i === 0 ? 1 + lvl * 0.22 : 1; m.position.set(x + at[i].x, y + at[i].y + (still ? 0 : Math.sin(t * 0.9 + p) * 0.12), i ? -0.6 - i * 0.2 : 0); m.scale.set(s * grow, sy * grow, Math.min(s, sy) * grow)
      const cl = (n: number, k: number) => Math.max(-k, Math.min(k, n)), dx = has ? ptr.x - m.position.x : 0, dy = has ? ptr.y - m.position.y : 0, k = o.anchor && !i ? 0.3 : 1
      m.rotation.y += ((b.flip ? Math.PI : 0) + (cl(dx * 0.06, 0.4) + (still ? 0 : Math.sin(t * 0.5 + p) * 0.2)) * k - m.rotation.y) * (drawn ? ease(5) : 1); m.rotation.x += ((cl(-dy * 0.05, 0.3) + (still ? 0 : Math.sin(t * 0.43 + p) * 0.1)) * k - m.rotation.x) * ease(5); g.u.uTime.value = t + p; g.u.uVoice.value = i ? 0 : lvl
    })
    const f = items[0].m; back.u.uTime.value = t; back.u.uVoice.value = lvl; back.u.uLight.value.set(f.position.x, f.position.y); back.u.uCast.value.copy(back.u.uLight.value); back.u.uShade.value = Math.min(1.7, f.scale.x)
    head?.place(rect, 1); behind.render(r, scene, cam); r.render(scene, cam); if (!drawn) { drawn = true; host.dataset.ready = '1'; if (head) host.dataset.mirror = '1' }
  }
  raf = requestAnimationFrame(tick)
  return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); host.removeEventListener('pointermove', move); host.removeEventListener('pointerleave', out); delete host.dataset.mirror; delete host.dataset.ready; head?.dispose(); geo.dispose(); items.forEach(i => i.g.m.dispose()); behind.rt.dispose(); (back.mesh.material as THREE.Material).dispose(); back.mesh.geometry.dispose(); r.dispose() }
}
