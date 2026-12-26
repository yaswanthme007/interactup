'use client'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { Atlas } from '@/story/atlas'
import { cities, isCity } from '@/lib/cities'
import { copy, pack, tame, unpack, whatsapp } from '@/lib/share'
import { setSentence, useSentence, maxSentence } from '@/lib/sentence'
import { chord } from '@/lib/sound'

type Voice = { n: string; c: string; s: string }
const MAX = 20, hashNow = () => location.hash, onHash = (f: () => void) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }
const parse = (h: string): Voice[] => { const m = h.match(/^#chain=(.+)$/), l = m ? unpack(m[1]) : null; return Array.isArray(l) ? l.slice(0, MAX).flatMap(v => { const s = tame(v?.s, maxSentence), c = String(v?.c ?? ''); return s && isCity(c) ? [{ n: tame(v?.n, 24), c, s }] : [] }) : [] }
/** A microphone passed from friend to friend. The link itself holds every voice, so there is no database. */
export function Chain() {
  const root = useRef<HTMLElement>(null), cv = useRef<HTMLCanvasElement>(null), atlas = useRef<Atlas | null>(null), tags = useRef<HTMLOListElement>(null), hash = useSyncExternalStore(onHash, hashNow, () => ''), came = useMemo(() => parse(hash), [hash]), mine = useSentence()
  const [added, setAdded] = useState<Voice | null>(null), [name, setName] = useState(''), [city, setCity] = useState(''), [say, setSay] = useState<string | null>(null), [err, setErr] = useState(''), [ok, setOk] = useState(false), text = say ?? mine
  const voices = useMemo(() => (added ? [...came, added] : came), [came, added]), voicesNow = useRef(voices); voicesNow.current = voices
  useEffect(() => {
    let dead = false; const el = root.current!, box = cv.current!
    import('@/story/atlas').then(({ Atlas }) => { if (dead) return; try { const a = (atlas.current = new Atlas(box, { reduced: matchMedia('(prefers-reduced-motion: reduce)').matches })); a.set(voicesNow.current.map(v => v.c)); a.onFrame = x => { if (!el.dataset.ready) el.dataset.ready = '1'; [...(tags.current?.children ?? [])].forEach((t, i) => { const p = x.spot(i); if (p) (t as HTMLElement).style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)` }) } } catch { el.dataset.flat = '1' } }).catch(() => { el.dataset.flat = '1' })
    let from: { x: number; y: number; a: readonly [number, number] } | null = null
    const down = (e: PointerEvent) => { if (e.pointerType === 'mouse' && atlas.current) { from = { x: e.clientX, y: e.clientY, a: atlas.current.turned }; box.setPointerCapture(e.pointerId) } }, move = (e: PointerEvent) => { if (from) atlas.current?.turn(from.a[0] + (e.clientX - from.x) * 0.004, from.a[1] + (e.clientY - from.y) * 0.002) }, up = () => { from = null }
    box.addEventListener('pointerdown', down); box.addEventListener('pointermove', move); box.addEventListener('pointerup', up)
    return () => { dead = true; box.removeEventListener('pointerdown', down); box.removeEventListener('pointermove', move); box.removeEventListener('pointerup', up); atlas.current?.dispose(); atlas.current = null }
  }, [])
  useEffect(() => { atlas.current?.set(voices.map(v => v.c)) }, [voices])
  useEffect(() => { setAdded(null) }, [came])
  const link = () => `${location.origin}/together#chain=${pack(voices)}`, places = new Set(voices.map(v => v.c)).size
  const add = (e: React.FormEvent) => { e.preventDefault(); const s = tame(text, maxSentence); if (!s) return setErr('Write one sentence first.'); if (!city) return setErr('Pick the city nearest you.'); setErr(''); setSentence(s); setAdded({ n: tame(name, 24), c: city, s }); chord() }
  return <section className="chain head dark" ref={root}>
    <div className="wrap split">
      <div className="chain-copy">
        <h1>Pass the microphone.</h1>
        <p className="lead">{added ? `Your voice is on the map. Send the link on, and the next person adds theirs.` : came.length ? `${came.length} ${came.length === 1 ? 'voice has' : 'voices have'} reached you from ${places} ${places === 1 ? 'city' : 'cities'}. Add yours, then send it on.` : 'Say one thing, light up your city, and send the link to a friend. They add their voice and send it on. Watch it cross the country.'}</p>
        {added ? <div className="chain-done"><p className="topic-now">“{added.s}”</p><div className="row"><a className="btn" href={whatsapp(`${voices.length > 1 ? `${voices.length} of us have` : 'I'} said it out loud. Your turn. Add your voice and pass it on: ${typeof window === 'undefined' ? '' : link()}`)} target="_blank" rel="noopener">Pass it on WhatsApp</a><button className="btn line" onClick={async () => setOk(await copy(link()))}>{ok ? 'Link copied' : 'Copy the link'}</button><button className="plain" onClick={() => { setAdded(null); setOk(false) }}>Change mine</button></div></div>
          : came.length >= MAX ? <p className="err">This chain is full at {MAX} voices. Start a new one from the menu.</p>
            : <form className="form chain-form" onSubmit={add} noValidate><div className="field wide"><label htmlFor="cs">What do you want to say?</label><input id="cs" value={text} maxLength={maxSentence} onChange={e => setSay(e.target.value)} placeholder="The sentence you didn’t say" autoComplete="off" /></div><div className="field"><label htmlFor="cc">Your city</label><select id="cc" value={city} onChange={e => setCity(e.target.value)}><option value="">Choose the nearest</option>{cities.map(c => <option key={c}>{c}</option>)}</select></div><div className="field"><label htmlFor="cn">First name <small>(optional)</small></label><input id="cn" value={name} maxLength={24} onChange={e => setName(e.target.value)} autoComplete="given-name" /></div><div className="wide">{err && <p className="err" role="alert">{err}</p>}<button className="btn">Add my voice</button></div></form>}
        <p className="hint">Everything travels inside the link. Nothing is stored on a server, and anyone who gets the link can read it.</p>
      </div>
      <div className="atlas"><canvas ref={cv} aria-hidden="true" /><ol ref={tags} className="tags3d" aria-label="Voices so far">{voices.map((v, i) => <li key={i} className={i === voices.length - 1 ? 'new' : ''}><p><b>{v.n || 'Someone'}, {v.c}</b><q>{v.s}</q></p></li>)}</ol></div>
    </div>
  </section>
}
