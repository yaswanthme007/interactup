import { useSyncExternalStore } from 'react'
// Reading comfort and language. Remembered in this browser.
export type Prefs = { big: boolean; contrast: boolean; ui: 'en' | 'hi' | 'ta' }
const base: Prefs = { big: false, contrast: false, ui: 'en' }; let now: Prefs = base, loaded = false; const subs = new Set<() => void>()
const show = () => { const d = document.documentElement; d.dataset.text = now.big ? 'big' : ''; d.dataset.contrast = now.contrast ? 'high' : ''; d.dataset.ui = now.ui }
/** Called once after the page is ready, so the first paint always matches the server. */
export function loadPrefs() { if (loaded) return; loaded = true; try { const p = JSON.parse(localStorage.getItem('prefs') ?? '{}'); now = { big: p.big === true, contrast: p.contrast === true, ui: p.ui === 'hi' || p.ui === 'ta' ? p.ui : 'en' } } catch { /* keep the defaults */ } show(); subs.forEach(f => f()) }
export function setPrefs(p: Partial<Prefs>) { now = { ...now, ...p }; try { localStorage.setItem('prefs', JSON.stringify(now)) } catch { /* lasts until the page closes */ } show(); subs.forEach(f => f()) }
export const usePrefs = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f) } }, () => now, () => base)
