'use client'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { Words } from './Words'
import type { Hall } from '@/story/hall'
import { useSentence } from '@/lib/sentence'
import { applause } from '@/lib/sound'
import { useT } from '@/lib/lang'

// The second half of the story: from the last row to the microphone, and from one listener to a full house.
const acts = [
  { walk: 0, fill: 0, title: 'You have always\nsat in the last row.', text: 'It’s a good seat. Nobody asks you anything there.' },
  { walk: 0.42, fill: 0, title: 'One evening\nyou stand up.', text: 'The hall is empty. That makes it the best night to try.' },
  { walk: 1, fill: 0.035, title: 'Day 1. A handful of listeners.', text: 'Your voice shakes. They stay anyway.' },
  { walk: 1, fill: 0.4, title: 'Day 7. Word gets around.', text: 'You stop reading and start talking. Thirty seconds has become two minutes.' },
  { walk: 1, fill: 1, title: 'Day 30. A full house.', text: '' },
]
export function HallStory() {
  const root = useRef<HTMLElement>(null), cv = useRef<HTMLCanvasElement>(null), hall = useRef<Hall | null>(null), [at, setAt] = useState(0), mine = useSentence(), t = useT()
  useEffect(() => {
    const el = root.current!, caps = [...el.querySelectorAll<HTMLElement>('.act')]; let dead = false, was = -1, loading = false
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, S = (k: number) => k * k * (3 - 2 * k)
    const place = () => {
      const r = el.getBoundingClientRect(), vh = innerHeight, p = Math.max(0, Math.min(1, -r.top / (r.height - vh))) * (acts.length - 1), i = Math.min(acts.length - 2, Math.floor(p)), m = S(Math.max(0, Math.min(1, (p - i - 0.22) / 0.56))), n = Math.round(p)
      caps.forEach((c, j) => { const d = Math.abs(p - j); c.style.setProperty('--v', Math.max(0, Math.min(1, (0.46 - d) / 0.2)).toFixed(3)); c.style.setProperty('--s', p < j ? '1' : '-1'); c.toggleAttribute('data-live', d < 0.46) })
      const h = hall.current; if (h) { h.walkTo = acts[i].walk + (acts[i + 1].walk - acts[i].walk) * m; h.fillTo = acts[i].fill + (acts[i + 1].fill - acts[i].fill) * m; h.leanTo = p > 2 ? 0.8 : 0 }
      if (n !== was) { if (n === 4 && was >= 0) { h?.clap(5); applause(1) } was = n; setAt(n) }
    }
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting || loading) return; loading = true; import('@/story/hall').then(({ Hall }) => { if (dead) return; try { const h = (hall.current = new Hall(cv.current!, { reduced })); h.walk = 0; h.onFrame = x => { if (x.ready) el.dataset.ready = '1' }; place() } catch { el.dataset.flat = '1' } }).catch(() => { el.dataset.flat = '1' }) }, { rootMargin: '900px' }); io.observe(el)
    // A quiet voice on stage: the listeners respond even when no microphone is on.
    const talk = window.setInterval(() => { const h = hall.current; if (h && h.walkTo > 0.95 && !reduced) { const s = performance.now() / 1000; h.say(Math.max(0, Math.sin(s * 1.1)) * (0.25 + 0.3 * Math.abs(Math.sin(s * 5.3)))) } }, 60)
    const move = (e: PointerEvent) => { if (e.pointerType === 'mouse') hall.current?.point((e.clientX / innerWidth - 0.5) * 2, (0.5 - e.clientY / innerHeight) * 2) }
    place(); addEventListener('scroll', place, { passive: true }); addEventListener('resize', place); addEventListener('pointermove', move, { passive: true })
    return () => { dead = true; io.disconnect(); clearInterval(talk); removeEventListener('scroll', place); removeEventListener('resize', place); removeEventListener('pointermove', move); hall.current?.dispose(); hall.current = null }
  }, [])
  return <section className="acts" ref={root} aria-label="From the last row to the stage">
    <div className="acts-stage"><canvas ref={cv} aria-hidden="true" />
      {acts.map((a, i) => <div key={i} className={`act scene on-ink`}><h2><Words text={t(a.title)} /></h2>
        {i < 4 ? <p>{t(a.text)}</p> : <><p>{mine ? <>{t('They came to hear one thing.')} <q>{mine}</q></> : t('You showed up thirty times. So did they.')}</p><div className="row"><Link className="btn" href="/hall">{t('Step onto the stage')}</Link><Link className="btn line" href="/together">{t('Bring a friend')}</Link></div></>}
      </div>)}
      <p className="days-count" aria-hidden="true" data-on={at > 1 || undefined}>{at < 2 ? '' : at === 2 ? '1' : at === 3 ? '7' : '30'}</p>
    </div>
  </section>
}
