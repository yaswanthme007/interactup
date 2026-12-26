import qrcode from 'qrcode-generator'
type G = CanvasRenderingContext2D & { fontStretch: string }
const BUBBLE = 'M24 2C11 2 2 8.6 2 18c0 5 2.5 9.2 6.7 12.1C8.5 33 7.3 35.6 5 38c4.7-.5 8.6-2 11.6-4.7 2.3.5 4.8.7 7.4.7 13 0 22-6.6 22-16S37 2 24 2Z'
const start = async (c: HTMLCanvasElement, w: number, h: number) => { await document.fonts.ready; c.width = w; c.height = h; const g = c.getContext('2d')! as G; try { g.fontStretch = 'expanded' } catch { /* normal width */ } g.textBaseline = 'alphabetic'; return { g, fam: getComputedStyle(document.body).fontFamily } }
function wrap(g: G, fam: string, text: string, wide: number, tall: number, from: number, weight = 800) { let size = from, lines: string[] = []; for (; size > 26; size -= 4) { g.font = `${weight} ${size}px ${fam}`; lines = []; let l = ''; for (const w of text.split(' ')) { if (l && g.measureText(l + ' ' + w).width > wide) { lines.push(l); l = w } else l = l ? l + ' ' + w : w } lines.push(l); if (lines.length * size <= tall && lines.every(x => g.measureText(x).width <= wide)) break } return { lines, size } }
export function qr(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number) { const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(), k = size / (n + 8); g.fillStyle = '#fff'; g.fillRect(x, y, size, size); g.fillStyle = '#1f0410'; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect(x + (c + 4) * k, y + (r + 4) * k, k + 0.4, k + 0.4) }

/** A poster a student can put up to find others who want a chapter. */
export async function campusPoster(c: HTMLCanvasElement, o: { college: string; when: string; where: string; link: string }) {
  const { g, fam } = await start(c, 1080, 1350); const bg = g.createRadialGradient(760, 420, 60, 540, 640, 1050); bg.addColorStop(0, '#ff6a48'); bg.addColorStop(1, '#cb220f'); g.fillStyle = bg; g.fillRect(0, 0, 1080, 1350)
  g.save(); g.translate(600, 880); g.scale(12, 12); g.globalAlpha = 0.95; g.fillStyle = '#ff9dbf'; g.fill(new Path2D(BUBBLE)); g.restore(); g.save(); g.translate(-150, 940); g.scale(8, 8); g.fillStyle = '#a9cbf0'; g.fill(new Path2D(BUBBLE)); g.restore()
  g.fillStyle = '#fff'; g.textAlign = 'left'; const h = wrap(g, fam, 'You know the answer. Come and say it.', 940, 420, 142); h.lines.forEach((l, i) => g.fillText(l, 66, 190 + i * h.size * 0.98)); let y = 190 + h.lines.length * h.size * 0.98 + 10
  const n = wrap(g, fam, `We want an InteractUp chapter at ${o.college || 'your college'}.`, 900, 160, 56, 650); n.lines.forEach((l, i) => g.fillText(l, 70, y + i * n.size * 1.12)); y += n.lines.length * n.size * 1.12
  g.font = `560 36px ${fam}`; g.fillText('Free practice in speaking, debate and interviews. No experience needed.', 70, y + 14, 940)
  g.fillStyle = '#1f0410'; g.fillRect(0, 1130, 1080, 220); g.fillStyle = '#fff'; g.font = `760 52px ${fam}`; g.fillText(o.when || 'Day and time', 70, 1222, 640); g.font = `520 40px ${fam}`; g.fillText(o.where || 'Place', 70, 1282, 640); qr(g, o.link, 838, 1150, 180)
}

/** A record of someone's own practice. It says plainly that it is self-recorded. */
export async function recordCard(c: HTMLCanvasElement, o: { name: string; days: number; best: number; minutes: number; rounds: number; date: string; link: string }) {
  const { g, fam } = await start(c, 1600, 1130); const bg = g.createLinearGradient(0, 0, 1600, 1130); bg.addColorStop(0, '#fff4f1'); bg.addColorStop(1, '#ffd0dc'); g.fillStyle = bg; g.fillRect(0, 0, 1600, 1130)
  // A garland across the top, one flower a day
  for (let i = 0; i < 30; i++) { const s = Math.floor(i / 10), k = ((i % 10) + 0.5) / 10, x = (s + k) * (1600 / 3), y = 46 + 4 * k * (1 - k) * 100, on = i < Math.min(30, o.days); for (let r = 4; r > 0; r--) { g.fillStyle = on ? ['', '#ffd45e', '#ffab1f', '#f98a0c', '#e0620a'][r] : ['', '#b9b07a', '#aaa06a', '#998f5b', '#857b4c'][r]; g.beginPath(); for (let a = 0; a <= 40; a++) { const t = (a / 40) * 6.2832, q = (on ? 8 : 5) * r * (1 + 0.14 * Math.sin(t * 9 + r + i)); g.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q) } g.fill() } }
  g.fillStyle = '#2a0616'; g.textAlign = 'left'; g.font = `600 38px ${fam}`; g.fillText('Practice record', 100, 290); const n = wrap(g, fam, o.name || 'Your name', 1080, 190, 150); n.lines.forEach((l, i) => g.fillText(l, 94, 300 + n.size * 0.92 + i * n.size)); const y = 300 + n.size * 0.92 + n.lines.length * n.size
  g.font = `560 44px ${fam}`; g.fillText('kept showing up to speak out loud.', 100, y + 4)
  ;([[String(o.days), 'days practised'], [String(o.best), 'days in a row'], [String(o.minutes), 'minutes on stage'], [String(o.rounds), 'rounds']] as const).forEach(([a, b], i) => { g.fillStyle = '#cb220f'; g.font = `800 120px ${fam}`; g.fillText(a, 100 + i * 288, 850, 260); g.fillStyle = '#2a0616'; g.font = `580 34px ${fam}`; g.fillText(b, 104 + i * 288, 902) })
  g.font = `480 29px ${fam}`; g.fillText(`Self-recorded in the speaker’s own browser, up to ${o.date}. Not a certificate from InteractUp.`, 100, 1040, 1080); qr(g, o.link, 1260, 740, 270); g.fillStyle = '#2a0616'; g.font = `560 28px ${fam}`; g.textAlign = 'center'; g.fillText('Scan to see the numbers', 1395, 1052)
}
