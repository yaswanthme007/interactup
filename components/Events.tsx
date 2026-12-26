'use client'
import { useEffect, useRef, useState } from 'react'
import { events, isOpen, left, niceDate, downloadIcs, type Ev } from '@/lib/events'
import { shuffle } from '@/lib/shuffle'
import gallery from '@/content/gallery.json'

const useNow = () => { const [n, set] = useState<number | null>(null); useEffect(() => { set(Date.now()); const t = setInterval(() => set(Date.now()), 30000); return () => clearInterval(t) }, []); return n }

export function OpenNow() {
  const now = useNow(), list = events.filter(e => e.closes && (now === null || isOpen(e, now))).sort((a, b) => Date.parse(a.closes!) - Date.parse(b.closes!)).slice(0, 3)
  return <ul className="open-now">{list.map(e => <li key={e.id}><a href={e.link} target="_blank" rel="noopener"><h3>{e.title.split(':')[0].split(' (')[0]}</h3><p>{e.summary}</p><span className="due">{now === null ? 'Closes ' + niceDate(e.closes!) : left(e.closes!, now)}</span></a></li>)}</ul>
}

export function EventList() {
  const now = useNow(), [type, setType] = useState('All'), types = ['All', ...new Set(events.map(e => e.type))]
  const show = events.filter(e => type === 'All' || e.type === type), open = show.filter(e => now === null || isOpen(e, now)), shut = show.filter(e => now !== null && !isOpen(e, now))
  const item = (e: Ev, closed = false) => <li key={e.id} style={{ viewTransitionName: 'ev-' + e.id }} className={closed ? 'closed' : ''}>
    <details name="event"><summary>
      <span className="kind">{e.type}</span><h3>{e.title}</h3>
      <span className="due">{closed ? 'Closed ' + niceDate(e.closes!) : e.closes ? (now === null ? 'Closes ' + niceDate(e.closes) : left(e.closes, now)) : 'Always open'}</span>
    </summary><div className="inside"><p className="strong">{e.summary}</p><p>{e.desc}</p>
      <dl><div><dt>Who enters</dt><dd>{e.team}</dd></div><div><dt>Where</dt><dd>{e.mode}</dd></div>{e.reward && <div><dt>What you get</dt><dd>{e.reward}</dd></div>}{e.closes && <div><dt>Registration closes</dt><dd>{niceDate(e.closes)}</dd></div>}</dl>
      <div className="row"><a className="btn ink" href={e.link} target="_blank" rel="noopener">{closed ? 'See the event page' : e.link.includes('unstop') ? 'Register on Unstop' : e.link.includes('whatsapp') ? 'Join on WhatsApp' : 'Open the form'}</a>{e.closes && !closed && <button className="btn line-ink" onClick={() => downloadIcs(e)}>Add closing date to calendar</button>}</div>
    </div></details></li>
  return <>
    <div className="chips" role="group" aria-label="Filter by type">{types.map(t => <button key={t} aria-pressed={type === t} onClick={() => shuffle(() => setType(t))}>{t}</button>)}</div>
    <ul className="events">{open.map(e => item(e))}</ul>
    {open.length === 0 && <p>Nothing open in {type} right now. <button className="link" onClick={() => shuffle(() => setType('All'))}>Show everything</button></p>}
    {shut.length > 0 && <><h3 className="quiet">Just closed</h3><ul className="events">{shut.map(e => item(e, true))}</ul></>}
  </>
}

const cats = [['all', 'Everything'], ['videos', 'Reels and clips'], ['talks', 'Leader talks'], ['battles', 'Debates and battles'], ['workshops', 'Workshops and meetups']]
export function Gallery() {
  const [cat, setCat] = useState('all'), [at, setAt] = useState<number | null>(null), dlg = useRef<HTMLDialogElement>(null)
  const list = gallery.filter(g => cat === 'all' || g.category === cat), g = at === null ? null : list[at]
  useEffect(() => { const d = dlg.current!; if (g && !d.open) d.showModal(); if (!g && d.open) d.close() }, [g])
  const step = (n: number) => setAt(a => (a === null ? a : (a + n + list.length) % list.length))
  return <>
    <div className="chips" role="group" aria-label="Filter the archive">{cats.map(([k, t]) => <button key={k} aria-pressed={cat === k} onClick={() => shuffle(() => setCat(k))}>{t}</button>)}</div>
    <ul className="wall">{list.map((x, i) => <li key={x.id} style={{ viewTransitionName: 'g-' + x.id }}><button onClick={() => setAt(i)} className={x.type}><img src={`/img/${x.id}.webp`} alt="" loading="lazy" /><span>{x.title}{x.type === 'video' && <em>Play</em>}</span></button></li>)}</ul>
    <dialog ref={dlg} className="viewer" onClose={() => setAt(null)} onClick={e => e.target === dlg.current && setAt(null)} onKeyDown={e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1) }} aria-label={g?.title}>
      {g && <div className="viewer-in">{g.type === 'video' ? <video key={g.id} src={`/reels/${g.id}.mp4`} poster={`/img/${g.id}.webp`} controls autoPlay playsInline /> : <img src={`/img/${g.id}.webp`} alt={`Event poster: ${g.title}`} />}
        <div><p>{g.tag}</p><h3>{g.title}</h3><p>{g.desc}</p><div className="row"><button className="btn line" onClick={() => step(-1)}>Previous</button><button className="btn line" onClick={() => step(1)}>Next</button><button className="btn" onClick={() => setAt(null)}>Close</button></div></div></div>}
    </dialog>
  </>
}
