'use client'
import { useEffect, useRef } from 'react'
import type { Blob, Tone } from '@/story/still'

const P = '#ff8fb6', B = '#9cc6f7', W = '#ffe4ea', R = '#ff6a48'
/** Different glass for each page, all from one mould. x and y are fractions from the centre. */
const sets: Record<string, [Blob[], Blob[]]> = {
  programs: [[{ x: 0.25, y: 0.08, s: 0.13, c: W }, { x: 0.41, y: -0.26, s: 0.062, c: R, flip: true, milk: 0.62 }, { x: 0.12, y: -0.3, s: 0.045, c: P, milk: 0.5 }, { x: 0.43, y: 0.27, s: 0.034, c: B }], [{ x: 0.14, y: 0.14, s: 0.19, c: W }, { x: -0.28, y: 0.22, s: 0.085, c: R, milk: 0.62 }]],
  events: [[{ x: 0.24, y: 0.04, s: 0.125, c: '#ffd9e4' }, { x: 0.41, y: -0.17, s: 0.085, c: B, flip: true, milk: 0.72 }], [{ x: -0.06, y: 0.1, s: 0.2, c: '#ffd9e4' }, { x: 0.32, y: 0.24, s: 0.095, c: B, flip: true, milk: 0.72 }]],
  speak: [[{ x: -0.25, y: 0, s: 0.16, c: '#ff8fae' }], [{ x: 0, y: 0.2, s: 0.3, c: '#ff8fae' }]],
  join: [[{ x: 0.4, y: 0.24, s: 0.08, c: W }, { x: 0.46, y: -0.1, s: 0.04, c: R, flip: true }], [{ x: 0.36, y: 0.4, s: 0.12, c: W }]],
  colleges: [[{ x: 0.13, y: 0.24, s: 0.09, c: W }, { x: 0.44, y: 0.3, s: 0.042, c: B, flip: true, milk: 0.6 }], [{ x: 0.31, y: -0.33, s: 0.085, c: W }]],
  partners: [[{ x: 0.27, y: 0.1, s: 0.1, c: P, milk: 0.4 }, { x: 0.41, y: 0.1, s: 0.072, c: W, flip: true }, { x: 0.3, y: -0.25, s: 0.06, c: R, milk: 0.62 }], [{ x: 0.02, y: 0.2, s: 0.14, c: P, milk: 0.4 }, { x: 0.34, y: 0.16, s: 0.085, c: W, flip: true }]],
  about: [[{ x: 0.28, y: 0.05, s: 0.14, c: R }, { x: 0.12, y: -0.33, s: 0.04, c: W }], [{ x: 0.16, y: 0.19, s: 0.16, c: R }]],
  immersion: [[{ x: 0.42, y: -0.2, s: 0.075, c: '#ffd9e4' }, { x: 0.45, y: 0.27, s: 0.045, c: B, flip: true, milk: 0.72 }], [{ x: 0.27, y: -0.24, s: 0.13, c: '#ffd9e4' }]],
  streak: [[{ x: 0.36, y: 0.33, s: 0.07, c: '#ff8fae' }, { x: 0.45, y: 0.12, s: 0.035, c: B, flip: true }], [{ x: 0.3, y: -0.21, s: 0.08, c: '#ff8fae' }]],
  lost: [[{ x: 0.25, y: 0, s: 0.15, c: '#ff8fae' }], [{ x: 0.1, y: 0.28, s: 0.17, c: '#ff8fae' }]],
}
export function Head({ set, tone, full, mirror = true, anchor, children }: { set: keyof typeof sets; tone: Tone; full?: boolean; mirror?: boolean; anchor?: string; children: React.ReactNode }) {
  const host = useRef<HTMLElement>(null), cv = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let off: (() => void) | undefined, dead = false
    const id = setTimeout(() => import('@/story/still').then(({ mountStill }) => { if (dead) return; try { off = mountStill(cv.current!, host.current!, { tone, blobs: sets[set][0], tall: sets[set][1], mirror, anchor }) } catch { /* the plain colour stays */ } }).catch(() => {}), 40)
    return () => { dead = true; clearTimeout(id); off?.() }
  }, [set, tone, mirror, anchor])
  return <section ref={host} className={`head ${tone} ${full ? 'full' : ''}`}><canvas ref={cv} className="glass" aria-hidden="true" /><div className="wrap">{children}</div></section>
}
