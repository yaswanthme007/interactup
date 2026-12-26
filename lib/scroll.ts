import Lenis from 'lenis'
// Gives the mouse wheel weight. Touch, keyboard and assistive tech keep the browser's own scrolling.
let lenis: Lenis | null = null
export const still = () => document.documentElement.dataset.motion === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches
export function smoothScroll(want: boolean) {
  if (!want || still()) { lenis?.destroy(); lenis = null; return }
  lenis ??= new Lenis({ lerp: 0.1, autoRaf: true, prevent: n => !!n.closest?.('dialog[open], textarea') })
}
/** Forget any scroll still in flight, so a new page starts where it should. */
export function settle() { lenis?.stop(); lenis?.start() }
export function glide(top: number) {
  if (still()) return scrollTo({ top, behavior: 'auto' })
  if (lenis) lenis.scrollTo(top, { duration: Math.min(2.6, 0.9 + Math.abs(top - scrollY) / 5200), easing: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) })
  else scrollTo({ top, behavior: 'smooth' })
}
