import words from '@/content/lang.json'
import { usePrefs } from './prefs'
/** Looks a line up by its English. Anything without a translation stays in English. */
export function useT() { const { ui } = usePrefs(), d = ui === 'en' ? null : (words as unknown as Record<string, Record<string, string>>)[ui]; return (s: string) => d?.[s] ?? s }
