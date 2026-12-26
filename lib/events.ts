import meta from '@/content/events.json'
import source from '@/content/competitions-source.json'

export type Ev = { id: string; title: string; desc: string; link: string; type: string; summary: string; opens: string | null; closes: string | null; team: string; mode: string; reward: string | null }
type Row = Omit<Ev, 'title' | 'desc' | 'link'> & { source?: string; title?: string; desc?: string; link?: string }
// Titles and links come from InteractUp's own list unless events.json gives its own, as events added in the editor do.
export const events: Ev[] = (meta as Row[]).map(({ source: s, ...m }) => {
  const c = source.find(x => x.id === s)
  return { ...m, title: m.title ?? c?.title ?? 'Event', desc: (m.desc ?? c?.desc ?? '').replace(/^Social Experiences Brand\n/, ''), link: m.link ?? c?.link ?? '/events' }
})
export const isOpen = (e: Ev, now: number) => !e.closes || Date.parse(e.closes) > now
export const niceDate = (iso: string) => new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(new Date(Date.parse(iso) - 1000))
export function left(iso: string, now: number) {
  const m = Math.floor((Date.parse(iso) - now) / 60000); if (m <= 0) return 'Closed'
  const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60)
  return d >= 2 ? `${d} days left` : d === 1 ? `1 day ${h} hr left` : h > 0 ? `${h} hr ${m % 60} min left` : `${m} min left`
}
export function downloadIcs(e: Ev) {
  if (!e.closes) return
  const f = (d: number) => new Date(d).toISOString().replace(/[-:]|\.\d{3}/g, ''), end = Date.parse(e.closes), esc = (s: string) => s.replace(/([,;\\])/g, '\\$1')
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//InteractUp concept//EN', 'BEGIN:VEVENT', `UID:${e.id}@interactup-concept`, `DTSTAMP:${f(Date.now())}`, `DTSTART:${f(end - 3600000)}`, `DTEND:${f(end)}`, `SUMMARY:${esc('Registration closes: ' + e.title)}`, `URL:${e.link}`, 'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Closes tomorrow', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = e.id + '.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
