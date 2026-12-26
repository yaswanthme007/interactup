const BUBBLE = 'M24 2C11 2 2 8.6 2 18c0 5 2.5 9.2 6.7 12.1C8.5 33 7.3 35.6 5 38c4.7-.5 8.6-2 11.6-4.7 2.3.5 4.8.7 7.4.7 13 0 22-6.6 22-16S37 2 24 2Z'
/** Draws the visitor's sentence as a picture, then shares it, or saves it where sharing isn't available. */
export async function keepCard(sentence: string, city: string | null) {
  await document.fonts.ready
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H
  const g = c.getContext('2d')! as CanvasRenderingContext2D & { fontStretch: string }, fam = getComputedStyle(document.body).fontFamily
  const bg = g.createRadialGradient(640, 480, 80, 540, 600, 980); bg.addColorStop(0, '#f95a37'); bg.addColorStop(1, '#cb220f'); g.fillStyle = bg; g.fillRect(0, 0, W, H)
  const glass = g.createLinearGradient(0, 2, 0, 36); glass.addColorStop(0, '#fff4f1'); glass.addColorStop(0.6, '#ffc9d8'); glass.addColorStop(1, '#ff9dbf')
  g.save(); g.translate(60, 110); g.scale(20, 21); g.shadowColor = '#7a0f0a66'; g.shadowBlur = 70; g.shadowOffsetY = 34; g.fillStyle = glass; g.fill(new Path2D(BUBBLE)); g.restore()
  g.strokeStyle = '#ffffffcc'; g.lineWidth = 15; g.lineCap = 'round'; g.beginPath(); g.moveTo(300, 226); g.quadraticCurveTo(540, 170, 740, 212); g.stroke()
  g.fillStyle = '#2a0616'; g.textAlign = 'center'; g.textBaseline = 'middle'; try { g.fontStretch = 'expanded' } catch {}
  let size = 104, lines: string[] = []
  for (; size > 40; size -= 4) {
    g.font = `800 ${size}px ${fam}`; lines = []; let line = ''
    for (const w of sentence.split(' ')) { if (line && g.measureText(line + ' ' + w).width > 700) { lines.push(line); line = w } else line = line ? line + ' ' + w : w }
    lines.push(line); if (lines.length * size * 1.08 < 400 && lines.every(l => g.measureText(l).width <= 720)) break
  }
  lines.forEach((l, i) => g.fillText(l, W / 2, 490 + (i - (lines.length - 1) / 2) * size * 1.08, 760))
  g.fillStyle = '#ffe9e6'; g.font = `800 88px ${fam}`; g.fillText('I said it out loud.', W / 2, 1090); g.font = `500 40px ${fam}`
  g.fillText(city ? `From ${city}, with InteractUp` : 'With InteractUp', W / 2, 1180)
  const b = await new Promise<Blob | null>(r => c.toBlob(r, 'image/png')); if (!b) return
  const file = new File([b], 'i-said-it-out-loud.png', { type: 'image/png' })
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return } catch (e) { if ((e as Error).name === 'AbortError') return } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
