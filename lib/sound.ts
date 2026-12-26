import { useSyncExternalStore } from 'react'
// Small sounds made on the spot, no audio files. Off until the visitor turns them on.
let ctx: AudioContext | null = null, out: GainNode | null = null, on = false
const subs = new Set<() => void>()
/** Raag Bhupali: five notes that never clash, so any order of taps is a tune. */
const scale = [0, 2, 4, 7, 9], hz = (i: number) => 220 * Math.pow(2, (scale[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5)) / 12)
export function setSound(v: boolean) {
  on = v
  if (v && !ctx) {
    ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = 0.5
    const echo = ctx.createDelay(1), back = ctx.createGain(), soft = ctx.createBiquadFilter(); echo.delayTime.value = 0.23; back.gain.value = 0.26; soft.frequency.value = 1500
    out.connect(ctx.destination); out.connect(echo); echo.connect(soft); soft.connect(back); back.connect(echo); back.connect(ctx.destination)
  }
  if (v) { ctx!.resume(); note(5); note(7, 0.1) }
  subs.forEach(f => f())
}
export const useSound = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f) } }, () => on, () => false)
function tone(from: number, to: number, len: number, vol: number, type: OscillatorType = 'sine', wait = 0) {
  if (!on || !ctx || !out) return
  const t = ctx.currentTime + wait, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type
  o.frequency.setValueAtTime(from, t); if (to !== from) o.frequency.exponentialRampToValueAtTime(to, t + len * 0.5)
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.02)
}
/** A tapped glass: a clear note with a thin ring above it. */
export function note(i: number, wait = 0) { const f = hz(i); tone(f, f, 1.1, 0.3, 'sine', wait); tone(f * 2.76, f * 2.76, 0.35, 0.05, 'sine', wait) }
export const pop = (i = 0) => { tone(260 + i * 60, 900 + i * 90, 0.13, 0.4); note(i + 3, 0.05) }
export const dull = () => tone(150, 95, 0.22, 0.35, 'triangle')
export const chord = () => [0, 2, 4, 5, 7].forEach((n, i) => note(n + 2, i * 0.09))
/** Breath and hands: a short burst of filtered noise. */
function hiss(len: number, vol: number, freq: number, wait = 0, q = 0.8) {
  if (!on || !ctx || !out) return
  const t = ctx.currentTime + wait, n = Math.floor(ctx.sampleRate * len), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.4)
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol; s.connect(f); f.connect(g); g.connect(out); s.start(t)
}
export const applause = (size = 1) => { const n = Math.round(30 + 150 * size); for (let i = 0; i < n; i++) hiss(0.05, 0.16 + Math.random() * 0.16, 900 + Math.random() * 1700, Math.pow(Math.random(), 1.25) * (1.4 + size * 2.2), 0.7) }
export const cough = () => { hiss(0.16, 0.5, 520, 0, 1.2); hiss(0.22, 0.42, 430, 0.24, 1.2) }
export const whisper = () => { for (let i = 0; i < 9; i++) hiss(0.09 + Math.random() * 0.08, 0.09, 2600 + Math.random() * 1800, i * 0.13, 1.6) }
export const smash = () => { for (let i = 0; i < 16; i++) { const f = 1400 + Math.random() * 3800; tone(f, f * 0.96, 0.25 + Math.random() * 0.6, 0.07, 'sine', Math.random() * 0.3) } hiss(0.3, 0.5, 3200) }
