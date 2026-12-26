import { isCity, mapPoints, mapXY } from './cities'
import { save } from './share'
const FPS = 30, setup = (codec: string): VideoEncoderConfig => ({ codec, width: 720, height: 1280, bitrate: 5_000_000, framerate: FPS })
/** The first H.264 setting this browser can encode, or nothing. */
async function pick() { if (typeof VideoEncoder === 'undefined') return null; for (const c of ['avc1.42E01F', 'avc1.4d0028', 'avc1.640028']) { try { if ((await VideoEncoder.isConfigSupported(setup(c))).supported) return setup(c) } catch { /* try the next */ } } return null }
const BUBBLE = 'M24 2C11 2 2 8.6 2 18c0 5 2.5 9.2 6.7 12.1C8.5 33 7.3 35.6 5 38c4.7-.5 8.6-2 11.6-4.7 2.3.5 4.8.7 7.4.7 13 0 22-6.6 22-16S37 2 24 2Z'
const smooth = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }
export const canFilm = async () => !!(await pick())
/** Draws an eight-second film of the visitor's sentence: silence, a bubble, then the whole map. Encoded frame by frame on the device, so a slow phone takes longer but drops nothing. */
export async function film(sentence: string, city: string | null, onProgress: (k: number) => void) {
  const config = await pick(); if (!config) throw new Error('film'); const { Muxer, ArrayBufferTarget } = await import('mp4-muxer')
  await document.fonts.ready; const W = 720, H = 1280, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')! as CanvasRenderingContext2D & { fontStretch: string }, fam = getComputedStyle(document.body).fontFamily, shape = new Path2D(BUBBLE)
  const place = city && isCity(city) ? city : 'Delhi NCR', [cx, cy] = mapXY(place), S = 690, mx = (x: number) => W / 2 + x * S, my = (y: number) => 690 - y * S, LEN = 8.2
  const fit = (max: number, wide: number, size: number) => { let lines: string[] = []; for (; size > 24; size -= 3) { g.font = `800 ${size}px ${fam}`; lines = []; let l = ''; for (const w of sentence.split(' ')) { if (l && g.measureText(l + ' ' + w).width > wide) { lines.push(l); l = w } else l = l ? l + ' ' + w : w } lines.push(l); if (lines.length * size * 1.1 < max && lines.every(x => g.measureText(x).width <= wide + 10)) break } return { lines, size } }
  try { g.fontStretch = 'expanded' } catch { /* normal width then */ } g.textAlign = 'center'; g.textBaseline = 'middle'; const text = fit(230, 400, 62)
  const draw = (t: number) => {
    const warm = smooth((t - 1.4) / 0.9) * (1 - smooth((t - 3.9) / 0.9)); g.fillStyle = '#1f0410'; g.fillRect(0, 0, W, H); if (warm > 0) { const r = g.createRadialGradient(W / 2, 560, 20, W / 2, 560, 1100 * warm); r.addColorStop(0, '#f95a37'); r.addColorStop(0.7, '#cb220f'); r.addColorStop(1, '#cb220f00'); g.fillStyle = r; g.fillRect(0, 0, W, H) }
    const m = smooth((t - 4.1) / 0.9); if (m > 0) { const ring = Math.max(0, t - 5.1) * 0.62; for (let i = 0; i < mapPoints.length; i += 4) { const x = mapPoints[i] / 10000, y = mapPoints[i + 1] / 10000, d = Math.hypot(x - cx, y - cy), w = Math.exp(-Math.pow((d - ring) * 13, 2)) * (t > 5.1 ? 1 : 0), lit = Math.max(t > 5.1 && d < ring ? 0.75 : 0.22, w), z = 2 + w * 4; g.fillStyle = `rgba(${Math.round(150 + 105 * lit)},${Math.round(60 + 141 * lit)},${Math.round(8 + 52 * lit)},${m * (0.35 + 0.65 * lit)})`; g.beginPath(); g.arc(mx(x), my(y), z, 0, 7); g.fill() } }
    const born = smooth((t - 0.5) / 0.8), fly = smooth((t - 4.2) / 0.95), s = (4 + 9.4 * smooth((t - 1.3) / 0.8)) * born * (1 - 0.72 * fly) * (1 + Math.sin(t * 5) * 0.012), bx = W / 2 + (mx(cx) + 40 - W / 2) * fly, by = 560 + (my(cy) - 50 - 560) * fly - Math.sin(Math.PI * fly) * 90
    if (s > 0.05) { g.save(); g.translate(bx - 24 * s, by - 18 * s); g.scale(s, s); const l = g.createLinearGradient(0, 2, 0, 36); l.addColorStop(0, '#fff4f1'); l.addColorStop(0.6, '#ffc9d8'); l.addColorStop(1, '#ff9dbf'); g.fillStyle = l; g.fill(shape); g.restore() }
    const a = smooth((t - 2) / 0.4) * (1 - smooth((t - 4.1) / 0.35)); if (a > 0) { g.globalAlpha = a; g.fillStyle = '#2a0616'; g.font = `800 ${text.size}px ${fam}`; text.lines.forEach((l, i) => g.fillText(l, W / 2, 556 + (i - (text.lines.length - 1) / 2) * text.size * 1.1, 450)); g.globalAlpha = 1 }
    const say = (s: string, from: number, to: number, y: number, size: number) => { const k = smooth((t - from) / 0.4) * (1 - smooth((t - to) / 0.35)); if (!k) return; g.globalAlpha = k; g.fillStyle = '#fff'; g.font = `800 ${size}px ${fam}`; g.fillText(s, W / 2, y + (1 - k) * 18, 640); g.globalAlpha = 1 }
    say('I almost kept quiet.', 0.3, 2.1, 980, 50); say('Then I said it.', 2.4, 4.0, 980, 58); if (city) say(`${city} heard me.`, 5.2, 9, 175, 58); else say('Somebody heard me.', 5.2, 9, 175, 58); say('Your turn. Say it out loud.', 6.1, 9, 1135, 42)
  }
  const target = new ArrayBufferTarget(), mux = new Muxer({ target, video: { codec: 'avc', width: W, height: H, frameRate: FPS }, fastStart: 'in-memory' }); let broke: Error | null = null
  const enc = new VideoEncoder({ output: (chunk, meta) => mux.addVideoChunk(chunk, meta), error: e => { broke = e } }); enc.configure(config)
  try {
    for (let i = 0, n = Math.round(LEN * FPS); i < n; i++) { if (broke) throw broke; draw(i / FPS); const f = new VideoFrame(c, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); enc.encode(f, { keyFrame: i % 60 === 0 }); f.close(); if (i % 6 === 0) onProgress(i / n); do await new Promise(r => setTimeout(r)); while (enc.encodeQueueSize > 4 && !broke) }
    await enc.flush(); if (broke) throw broke; mux.finalize(); onProgress(1)
  } finally { if (enc.state !== 'closed') enc.close() }
  save(new Blob([target.buffer], { type: 'video/mp4' }), 'i-said-it-out-loud.mp4')
}
