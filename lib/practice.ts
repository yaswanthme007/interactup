import { useSyncExternalStore } from 'react'
// Every finished round, kept in this browser only. It feeds the streak, the garland, the hall and the record card.
export type Round = { at: number; mode: string; topic: string; len: number; talk: number; pause: number; steady: number | null; wpm: number | null; fillers: number | null; lang: string }
const KEY = 'rounds', MAX = 400, DAY = 864e5
const none: Round[] = []; let rounds: Round[] | null = null; const subs = new Set<() => void>()
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null)
/** Accepts only well-formed rounds, so an edited or old backup can't break a page. */
export function clean(list: unknown): Round[] {
  if (!Array.isArray(list)) return []
  return list.flatMap(r => { const at = num(r?.at); if (!r || at === null || at <= 0 || at > Date.now() + DAY) return []; return [{ at, mode: String(r.mode ?? 'open').slice(0, 20), topic: String(r.topic ?? '').slice(0, 200), len: num(r.len) ?? 0, talk: num(r.talk) ?? 0, pause: num(r.pause) ?? 0, steady: num(r.steady), wpm: num(r.wpm), fillers: num(r.fillers), lang: String(r.lang ?? 'en').slice(0, 5) }] }).sort((a, b) => a.at - b.at).slice(-MAX)
}
const read = () => { if (!rounds) { try { rounds = clean(JSON.parse(localStorage.getItem(KEY) ?? '[]')) } catch { rounds = [] } } return rounds }
function write(next: Round[]) { rounds = next; try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* private window: it lasts until the page closes */ } subs.forEach(f => f()) }
export const readRounds = () => read()
export const addRound = (r: Round) => write([...read(), r].slice(-MAX))
export const mergeRounds = (more: Round[]) => write([...new Map([...read(), ...more].map(r => [r.at, r])).values()].sort((a, b) => a.at - b.at).slice(-MAX))
export const clearRounds = () => write([])
export const useRounds = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f) } }, read, () => none)

/** A calendar day as a whole number, in the visitor's own time zone. */
export const dayOf = (at: number) => { const d = new Date(at); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY) }
export function streak(list: Round[], now: number) {
  const days = new Set(list.map(r => dayOf(r.at))), today = dayOf(now); let run = 0
  for (let d = days.has(today) ? today : today - 1; days.has(d); d--) run++
  let best = 0, k = 0, last = -9; for (const d of [...days].sort((a, b) => a - b)) { k = d === last + 1 ? k + 1 : 1; last = d; best = Math.max(best, k) }
  return { run, best, days: days.size, today: days.has(today), set: days }
}
/** The same number for everyone in the world on the same day in India. */
export const indiaDay = (now: number) => Math.floor((now + 5.5 * 36e5) / DAY)
export const nextTopicIn = (now: number) => { const ms = (indiaDay(now) + 1) * DAY - 5.5 * 36e5 - now, m = Math.floor(ms / 6e4); return m >= 60 ? `${Math.floor(m / 60)} hr ${m % 60} min` : `${m} min` }

export const badges: { id: string; name: string; how: string; got: (l: Round[], s: ReturnType<typeof streak>) => boolean }[] = [
  { id: 'first', name: 'First words', how: 'Finish one round', got: l => l.length >= 1 },
  { id: 'three', name: 'Three in a row', how: 'Practise three days running', got: (_, s) => s.best >= 3 },
  { id: 'week', name: 'A full week', how: 'Practise seven days running', got: (_, s) => s.best >= 7 },
  { id: 'month', name: 'Full house', how: 'Practise on thirty days', got: (_, s) => s.days >= 30 },
  { id: 'debate', name: 'Good. Someone disagreed', how: 'Finish a debate', got: l => l.some(r => r.mode === 'debate') },
  { id: 'interview', name: 'Tell me about yourself', how: 'Finish an interview', got: l => l.some(r => r.mode === 'interview') },
  { id: 'five', name: 'Five whole minutes', how: 'Finish a five-minute round', got: l => l.some(r => r.len >= 300 && r.talk >= 150) },
  { id: 'calm', name: 'No long silences', how: 'Speak 20 seconds or more with no gap over 2 seconds', got: l => l.some(r => r.talk >= 20 && r.pause <= 2) },
  { id: 'tongues', name: 'More than one tongue', how: 'Practise in two languages', got: l => new Set(l.map(r => r.lang)).size > 1 },
]
