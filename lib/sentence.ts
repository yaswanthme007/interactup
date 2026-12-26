import { useSyncExternalStore } from 'react'
// The one sentence a visitor didn't say. It follows them through the story and into the booth.
// Kept in this browser tab only, and gone when the tab closes.
const KEY = 'sentence', MAX = 80
let now: string | null = null
const subs = new Set<() => void>()
const read = () => { if (now === null) { try { now = sessionStorage.getItem(KEY) ?? '' } catch { now = '' } } return now }
export const maxSentence = MAX
export function setSentence(s: string) { now = s.replace(/\s+/g, ' ').trim().slice(0, MAX); try { sessionStorage.setItem(KEY, now) } catch {} subs.forEach(f => f()) }
export const useSentence = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f) } }, read, () => '')
