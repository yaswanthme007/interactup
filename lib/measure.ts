// Turns loudness readings, and words if the visitor asked for them, into the numbers we show. Runs on the device.
export type Result = { talk: number; pause: number; steady: number | null; words: number | null; wpm: number | null; fillers: number | null; text: string; wave: number[] }
export const languages = { en: { name: 'English', code: 'en-IN' }, hi: { name: 'हिन्दी', code: 'hi-IN' }, ta: { name: 'தமிழ்', code: 'ta-IN' }, bn: { name: 'বাংলা', code: 'bn-IN' }, mr: { name: 'मराठी', code: 'mr-IN' } } as const
export type Lang = keyof typeof languages
const FILL = /\b(um+|uh+|erm+|hmm+|like|basically|actually|literally|you know|i mean|sort of|kind of)\b/gi
const fillWords: Record<string, string[]> = { hi: ['मतलब', 'यानी', 'यानि', 'अरे', 'उम्म', 'हम्म'], ta: ['அதாவது', 'வந்து', 'அப்புறம்', 'ம்ம்'], bn: ['মানে', 'ইয়ে', 'আসলে', 'উম'], mr: ['म्हणजे', 'मग', 'अरे', 'हम्म'] }
export const countFillers = (text: string, lang: string) => (lang === 'en' ? (text.match(FILL) || []).length : text.split(/[\s,.।!?]+/).filter(w => fillWords[lang]?.includes(w)).length)

export function measure(s: number[], seconds: number, text: string | null, lang = 'en'): Result {
  const sorted = [...s].sort((a, b) => a - b), floor = sorted[Math.floor(s.length * 0.15)] ?? 0, gate = Math.max(0.014, Math.min(floor * 2.2, 0.05))
  const step = s.length ? seconds / s.length : 0.05; let gap = 0, pause = 0, on = 0; const loud: number[] = []; let begun = false
  for (const x of s) { if (x > gate) { on++; loud.push(x); gap = 0; begun = true } else if (begun) { gap++; pause = Math.max(pause, gap) } }
  const avg = loud.reduce((a, b) => a + b, 0) / (loud.length || 1), sd = Math.sqrt(loud.reduce((a, b) => a + (b - avg) ** 2, 0) / (loud.length || 1)), talk = on * step
  const words = text ? text.split(/\s+/).filter(Boolean).length : null, bins = 96, per = Math.max(1, s.length / bins)
  return { talk, pause: pause * step, steady: loud.length > 40 ? Math.round(Math.max(0, Math.min(100, 118 - (sd / avg) * 100))) : null, words, wpm: words && talk > 3 ? Math.round(words / (seconds / 60)) : null, fillers: text ? countFillers(text, lang) : null, text: text ?? '', wave: Array.from({ length: bins }, (_, i) => Math.max(0, ...s.slice(Math.floor(i * per), Math.floor((i + 1) * per)))) }
}
export function drawWave(c: HTMLCanvasElement, w: number[], color = '#ff8fb6') { const g = c.getContext('2d')!, m = Math.max(...w, 0.02); g.clearRect(0, 0, c.width, c.height); g.fillStyle = color; w.forEach((v, i) => { const h = 6 + (v / m) * 150; g.fillRect(i * 10, (160 - h) / 2, 6, h) }) }
