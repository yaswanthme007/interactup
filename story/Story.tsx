'use client'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import type { Engine } from './engine'
import { Words } from '@/components/Words'
import { voice } from '@/lib/voice'
import { glide } from '@/lib/scroll'
import { chord, dull, note, pop, setSound, smash, useSound } from '@/lib/sound'
import { maxSentence, setSentence, useSentence } from '@/lib/sentence'
import { keepCard } from '@/lib/card'
import { canFilm, film } from '@/lib/film'
import { useT } from '@/lib/lang'
import { usePrefs } from '@/lib/prefs'
import { programmes, groups, hubs } from '@/content/site'
import topics from '@/content/topics.json'

const chapters = ['Hello', 'Silence', 'First words', 'Someone answers', 'A circle', 'Real work', '6,000 voices', 'Your turn']
const hellos = [['नमस्ते', 'deva', 'Hindi'], ['வணக்கம்', 'tamil', 'Tamil'], ['নমস্কার', 'bangla', 'Bangla']] as const
const motions = [
  ['Group projects should be banned.', 'One person always ends up doing all of it.', 'That person needs to learn to say no.'],
  ['Attendance should be optional.', 'If the class is good, people will come.', 'Showing up is half of what you learn.'],
  ['Everyone should do one stand-up set.', 'Nothing kills stage fear faster.', 'Some fears are doing their job.'],
]
// What keeps a hand down. x and y are offsets from the bubble, as parts of the screen: wide first, then tall.
const doubts: [string, number, number, number, number][] = [
  ['What if I’m wrong?', -0.115, -0.21, -0.24, -0.125], ['Everyone will stare.', 0.12, -0.26, 0.24, -0.1], ['My English isn’t perfect.', 0.18, 0.17, 0.25, 0.1],
  ['Someone else will say it.', 0.05, 0.28, 0.08, 0.185], ['It’s probably obvious.', -0.13, 0.21, -0.25, 0.115],
]
const starters = ['I have a different idea.', 'Can you explain that again?', 'I don’t agree with that.']
const WIDE = 600, clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n))
const ringOrder = groups.flatMap(g => programmes.filter(p => p.group === g.id))

export function Story() {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), eng = useRef<Engine | null>(null)
  const [here, setHere] = useState(0)
  const [mic, setMic] = useState<'idle' | 'asking' | 'on' | 'heard' | 'no'>('idle')
  const [hello, setHello] = useState(-1)
  const [motion, setMotion] = useState(0), [side, setSide] = useState(0)
  const [pick, setPick] = useState<number | null>(null)
  const [found, setFound] = useState(0), [miss, setMiss] = useState(false)
  const mine = useSentence(), sound = useSound()
  const [popped, setPopped] = useState<number[]>([]), [draft, setDraft] = useState(''), [ready, setReady] = useState(false)
  const [city, setCity] = useState<string | null>(null), onMap = useRef(false), sayBox = useRef<HTMLInputElement>(null)
  const heard = useRef({ loud: 0, quiet: 0, shout: 0 }), taps = useRef<number[]>([]), [reel, setReel] = useState<number | null>(null), [filmable, setFilmable] = useState(false), t = useT(), { ui } = usePrefs()

  useEffect(() => {
    const el = root.current!, q = <T extends Element = HTMLElement>(s: string) => [...el.querySelectorAll<T & HTMLElement>(s)]
    const scenes = q('.scene'), title = el.querySelector<HTMLElement>('.hero-title')!, stage = el.querySelector<HTMLElement>('.stage')!
    const ring = q('.ring-btn'), hub = q('.hub'), topicBox = el.querySelector<HTMLElement>('.in-hero')!, reply = el.querySelector<HTMLElement>('.reply')!
    const sides = q('.side'), fears = q('.doubt'), carry = el.querySelector<HTMLElement>('.carry')!, count = el.querySelector<HTMLElement>('.count')!
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    let dead = false, last = -1, target = 0, first = true

    const measure = () => {
      const vh = stage.clientHeight; if (!vh) return; let p = 0
      for (let i = 1; i < scenes.length; i++) p += clamp((vh - scenes[i].getBoundingClientRect().top) / vh)
      target = p; if (eng.current) { eng.current.target = p; if (first) { eng.current.phase = p; first = false } }
      const n = Math.round(p); if (n !== last) { last = n; setHere(n) }
    }
    const place = (e: HTMLElement, x: number, y: number) => { e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)` }
    const layout = (e: Engine) => {
      const box = (el: HTMLElement, f: number, k = 0.74) => { const r = e.heroRect(f); place(el, r.x, r.y); el.style.width = r.w * k + 'px' }
      box(topicBox, 2); box(reply, 0, 0.9)
      const [ax, ay] = [e.heroRect(3).x, e.heroRect(3).y], [bx, by] = e.at(3, 1), w = e.heroRect(3).w * 0.72
      place(sides[0], ax, ay); place(sides[1], bx, by); sides.forEach(s => (s.style.width = w + 'px'))
      ring.forEach((b, i) => { const [x, y, r] = e.at(4, i + 1); place(b, x, y); b.style.setProperty('--r', r + 'px') })
      hub.forEach((b, i) => { const [x, y] = e.hub(hubs[i]); b.style.transform = `translate(${x}px,${y}px) translate(${hubs[i] === 'Mumbai' ? `max(calc(-100% + 17px), ${(8 - x).toFixed(0)}px)` : '-17px'},${hubs[i] === 'Mumbai' && e.layout.portrait ? '-125%' : '-50%'})` })
      const b1 = e.heroRect(1), tall = e.layout.portrait; fears.forEach((b, i) => { const d = doubts[i]; place(b, b1.x + d[tall ? 3 : 1] * e.width, b1.y + d[tall ? 4 : 2] * e.height) })
      const c = e.heroRect(7), card = el.querySelector<HTMLElement>('.answers')!; card.style.width = c.w * 0.8 + 'px'
    }
    let phase = -1
    const paint = (p: number, e?: Engine) => {
      if (Math.abs(p - phase) < 0.0005) return
      phase = p
      scenes.forEach((s, i) => { const d = Math.abs(p - i); s.style.setProperty('--v', clamp((0.5 - d) / 0.24).toFixed(3)); s.style.setProperty('--s', p < i ? '1' : '-1'); s.toggleAttribute('data-live', d < 0.5) })
      stage.style.backgroundColor = ['#cb220f', '#1f0410', '#ffd6db', '#ffc0d4', '#ffe3e4', '#a9cbf0', '#1f0410', '#cb220f'][Math.round(p)]
      count.textContent = (Math.max(1, Math.round(6000 * Math.pow(clamp((p - 5.1) / 0.85), 3))) + (onMap.current ? 1 : 0)).toLocaleString('en-IN')
      el.style.setProperty('--p', String(p / 7))
    }
    // The visitor's sentence rides inside the glass from the silence to the debate.
    const ride = (e: Engine) => {
      if (e.phase < 0.6) { const h = e.heroNow(); place(reply, h.x, h.y) }
      const a = clamp((e.phase - 0.62) / 0.2) * clamp((2.62 - e.phase) / 0.2); carry.style.opacity = a.toFixed(3); if (!a) return
      carry.style.color = `color-mix(in srgb, #2a0616 ${(clamp((e.phase - 1.35) / 0.3) * 100).toFixed(0)}%, #fff)`
      const h = e.heroNow(); carry.style.transform = `translate(${h.x.toFixed(1)}px,${h.y.toFixed(1)}px) translate(-50%,-50%) scale(${(h.w / WIDE).toFixed(4)}) rotateY(${(h.tilt * 0.6).toFixed(3)}rad)`
    }
    measure(); paint(target)
    const start = () => import('./engine').then(({ Engine }) => {
      if (dead) return
      try {
        const e = (eng.current = new Engine(canvas.current!, { reduced, headline: title })); measure(); layout(e)
        e.odd(12); e.onFrame = x => { paint(x.phase, x); ride(x); if (canvas.current?.dataset.ready) el.dataset.ready = '1' }
        if (location.hash === '#debug') (window as any).__engine = e
      } catch { el.dataset.flat = '1' }
    }).catch(() => { el.dataset.flat = '1' })
    const idle = window.setTimeout(start, 60)
    const scroll = () => { measure(); if (!eng.current) paint(target) }
    const resize = () => { const e = eng.current; if (e) { e.resize(); layout(e); phase = -1 } measure() }
    const ro = new ResizeObserver(resize); ro.observe(stage)
    const move = (ev: PointerEvent) => { if (ev.pointerType === 'mouse') eng.current?.point(ev.clientX, ev.clientY) }
    const leave = () => eng.current?.unpoint()
    addEventListener('scroll', scroll, { passive: true }); addEventListener('pointermove', move, { passive: true }); document.addEventListener('pointerleave', leave)
    // Listen for a word, then answer once it goes quiet.
    const ear = window.setInterval(() => {
      const h = heard.current; if (!voice.on && !voice.held) return
      h.shout = voice.level > 0.93 && !voice.held ? h.shout + 1 : Math.max(0, h.shout - 2); if (h.shout > 11) { h.shout = 0; if (eng.current?.shatter()) smash() }
      if (voice.level > 0.16) { h.loud++; h.quiet = 0 } else h.quiet++
      if (h.loud > 5 && h.quiet > 9) { h.loud = 0; setHello(n => (n + 1) % hellos.length); setMic(m => (m === 'on' ? 'heard' : m)) }
    }, 50)
    return () => { dead = true; clearTimeout(idle); clearInterval(ear); ro.disconnect(); removeEventListener('scroll', scroll); removeEventListener('pointermove', move); document.removeEventListener('pointerleave', leave); eng.current?.dispose(); eng.current = null; voice.hold(false); voice.stop() }
  }, [])

  useEffect(() => { if (eng.current) eng.current.hideDots = hello >= 0 }, [hello])
  useEffect(() => { if (here > 0) setHello(-1) }, [here])
  useEffect(() => { let on = true; canFilm().then(ok => { if (on) setFilmable(ok) }); return () => { on = false } }, [])
  useEffect(() => { const id = setTimeout(() => eng.current?.redraw(), 60), d = document.fonts?.ready.then(() => setTimeout(() => eng.current?.redraw(), 250)); void d; return () => clearTimeout(id) }, [ui])
  // Doubts leave one by one; a sentence sends away whatever is left.
  useEffect(() => { const e = eng.current; if (e) { e.courageTo = mine ? 1 : popped.length / doubts.length; e.spoken = !!mine } }, [popped, mine, here])
  useEffect(() => { setMotion(0); setSide(0) }, [mine])
  useEffect(() => { if (popped.length === doubts.length) setReady(true) }, [popped])
  useEffect(() => { if (here > 1 && voice.on) { voice.stop(); setMic('idle') } }, [here])
  useEffect(() => { eng.current?.highlight(pick === null ? 0 : pick + 1) }, [pick])
  useEffect(() => { if (eng.current) eng.current.swapTo = side }, [side])

  const speak = async () => { if (voice.on) { voice.stop(); setMic('idle'); return } setMic('asking'); try { await voice.start(); setMic('on') } catch { setMic('no') } }
  const press = (v: boolean) => { voice.hold(v); if (!v && heard.current.loud > 5) { heard.current.loud = 0; setHello(n => (n + 1) % hellos.length) } }
  const go = (i: number) => { const s = root.current!.querySelectorAll<HTMLElement>('.scene')[i]; glide(s.offsetTop + root.current!.offsetTop) }
  const tap = (ev: React.MouseEvent) => {
    const e = eng.current; if (!e || (ev.target as Element).closest('a,button')) return
    const h = e.heroNow(); if (Math.hypot(ev.clientX - h.x, (ev.clientY - h.y) * 1.3) > h.w * 0.52) return
    const n = performance.now(); taps.current = [...taps.current.filter(x => n - x < 2200), n]; if (taps.current.length >= 7) { taps.current = []; if (e.shatter()) { smash(); setHello(-1); return } }
    e.poke(); pop(hello + 1); setHello(n => (n + 1) % hellos.length)
  }
  const burst = (i: number) => { if (popped.includes(i)) return; pop(popped.length); eng.current?.poke(0.45); setPopped(p => [...p, i]) }
  const say = (s: string) => { if (!s.trim()) { sayBox.current?.focus(); return } setSentence(s); setPopped(doubts.map((_, i) => i)); eng.current?.poke(1); chord() }
  const change = () => { setDraft(mine); setSentence(''); setReady(true); setCity(null); onMap.current = false; setTimeout(() => sayBox.current?.focus({ preventScroll: true }), 30) }
  const choose = (i: number) => { if (i !== pick) note(i); setPick(i) }
  const land = (h: string) => { chord(); if (!mine) return; onMap.current = true; setCity(h); const c = root.current!.querySelector('.count')!; c.textContent = (6001).toLocaleString('en-IN') }
  const audit = (ev: React.MouseEvent) => {
    const e = eng.current; if (!e || (ev.target as Element).closest('a,button')) return
    const { cols, rows } = e.layout.grid; let best = 0, d = 1e9
    for (let i = 1; i <= cols * rows; i++) { const [x, y] = e.at(5, i), k = Math.hypot(x - ev.clientX, y - ev.clientY); if (k < d) { d = k; best = i } }
    if (d > e.at(5, 1)[2] * 1.8) return
    if (best === e.oddIndex) { pop(found % 6); e.ripple(ev.clientX, ev.clientY); let n = best; while (n === best) n = 1 + Math.floor(Math.random() * cols * rows); setFound(f => f + 1); setMiss(false); setTimeout(() => eng.current?.odd(n), 500) } else { dull(); setMiss(true) }
  }
  const wave = (ev: React.MouseEvent) => { if (!(ev.target as Element).closest('a')) { const h = (ev.target as Element).closest('.hub')?.getBoundingClientRect(); eng.current?.ripple(h ? ((ev.target as Element).closest('.left') ? h.right - 17 : h.left + 17) : ev.clientX, h ? h.top + h.height / 2 : ev.clientY) } }

  const rounds = mine ? [['You said it. Someone pushes back.', mine, 'I see it differently. Convince me.'], ...motions] : motions
  const [topic, yes, no] = rounds[motion % rounds.length], chosen = pick === null ? null : ringOrder[pick]
  return (
    <div className="story" ref={root}>
      <div className="stage" aria-hidden="true">
        <canvas ref={canvas} />
        <p className="carry" style={{ width: WIDE * 0.72, fontSize: Math.min(74, (WIDE * 0.56) / Math.sqrt(mine.length || 1)) }}>{mine}</p>
      </div>

      <div className="scenes">
        <section className="scene on-ink" aria-label={chapters[0]}><div className="pin" onClick={tap}>
          <h1 className="hero-title" lang={ui} aria-label="Say it out loud."><span>{t('Say it')}</span><br /><span>{t('out')}</span> <br className="only-tall" /><span>{t('loud.')}</span></h1>
          <div className="hero-foot">
            <p className="lead">{t('A free community where 6,000+ students and young professionals across India practise speaking, compete, and build real projects together.')}</p>
            <div className="hero-act">
            <div className="row">
              {mic === 'no'
                ? <button className="btn" onPointerDown={() => press(true)} onPointerUp={() => press(false)} onPointerLeave={() => press(false)} onKeyDown={e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press(true) } }} onKeyUp={() => press(false)}>{t('Hold to speak up')}</button>
                : <button className="btn" onClick={speak} aria-pressed={mic === 'on' || mic === 'heard'}>{mic === 'asking' ? t('Allow the microphone') : mic === 'on' ? t('Listening. Say hello') : mic === 'heard' ? t('Stop listening') : t('Say hello')}</button>}
              <Link className="btn line" href="/join">{t('Find your place')}</Link>
            </div>
            <p className="hint" role="status">{mic === 'no' ? t('No microphone, no problem. Hold the button and watch the bubble.') : mic === 'on' ? t('Louder makes it grow.') : mic === 'heard' ? t('It heard you. Try again, louder.') : t('Uses your microphone to move the bubble. Nothing is recorded. You can also just tap it.')}</p>
            <button className="plain skip-story" onClick={() => go(7)}>{t('Skip the story')}</button>
            </div>
          </div>
          <p className={`reply ${hello >= 0 ? hellos[hello][1] : ''}`} aria-live="polite">{hello >= 0 && <><span key={hello} lang={{ deva: 'hi', tamil: 'ta', bangla: 'bn' }[hellos[hello][1]]}>{hellos[hello][0]}</span></>}</p>
        </div></section>

        <section className="scene on-ink hush" aria-label={chapters[1]}><div className="pin"><div className="copy">
          {mine ? <div key="said" className="step"><h2><Words text={t('There it is.')} /></h2><p>{t('That sentence is yours now. Keep scrolling. It’s coming with you.')}</p><button className="plain" onClick={change}>{t('Change it')}</button></div>
            : ready ? <form key="say" className="step" onSubmit={e => { e.preventDefault(); say(draft) }}>
              <h2><Words text={t('So what were you\ngoing to say?')} /></h2>
              <div className="say-row"><input ref={sayBox} value={draft} maxLength={maxSentence} onChange={e => { setDraft(e.target.value); eng.current?.poke(0.09) }} aria-label="The sentence you didn’t say" placeholder={t('The sentence you didn’t say')} autoComplete="off" enterKeyHint="done" /><button className="btn">{ui === 'en' ? 'Say it' : t('Say it now')}</button></div>
              <p className="hint">{t('Can’t think of one? Borrow one of these. Either way it stays in this browser tab.')}</p><div className="starters">{starters.map(s => <button type="button" key={s} onClick={() => say(t(s))}>{t(s)}</button>)}</div></form>
            : <div key="hush" className="step"><h2><Words text={t('You know the answer.\nYour hand stays down.')} /></h2><p>{popped.length === 0 ? t('Pop the doubts, one at a time.') : `${doubts.length - popped.length} to go. Watch the bubble.`}</p><button className="plain" onClick={() => setReady(true)}>{t('I already know what I’d say')}</button></div>}
        </div>
          {doubts.map(([d], i) => <button key={d} className="doubt" data-gone={popped.includes(i) || !!mine || undefined} disabled={popped.includes(i) || !!mine} onClick={() => burst(i)} style={{ '--k': i, translate: `0 ${(doubts[i][2] < 0 ? -1 : 1) * popped.length * 2.3}vh` } as React.CSSProperties}><span>{t(d)}</span></button>)}
        </div></section>

        <section className="scene" aria-label={chapters[2]}><div className="pin">
          <div className="copy">
            <h2><Words text={t('Thirty seconds is enough to start.')} /></h2>
            <p>{mine ? t('Your sentence is the topic. No audience.') : t('One random topic. No audience.')} {t('You talk, and you find out how long you paused, how steady you sounded, and what to try next.')}</p>
            <div className="row"><Link className="btn ink" href="/speak">{t('Take the 30-second mic')}</Link></div>
          </div>
          <p className="in-hero" hidden={!!mine}>{topics[7]}</p>
        </div></section>

        <section className="scene" aria-label={chapters[3]}><div className="pin">
          <div className="copy top">
            <h2><Words text={t('Then someone disagrees. Good.')} /></h2>
            <p className="motion-line">{topic}</p>
            <div className="row">
              <button className="btn ink" onClick={() => { note(side ? 3 : 6); setSide(s => 1 - s) }}>{t('Now argue the other side')}</button>
              <button className="btn line-ink" onClick={() => setMotion(m => (m + 1) % rounds.length)}>{t('New topic')}</button>
              <Link className="link" href="/events">{t('See open competitions')}</Link>
            </div>
            <p className="hint" role="status">{side ? t('You just switched sides. That is a Turncoat round.') : t('You are the pink one.')}</p>
          </div>
          <p className="side">{yes}</p><p className="side">{no}</p>
        </div></section>

        <section className="scene ring" aria-label={chapters[4]}><div className="pin" onPointerLeave={() => setPick(null)}>
          <div className="middle" aria-live="polite">
            {chosen
              ? <><h2>{chosen.name}</h2><p>{chosen.desc}</p><Link className="link" href={`/programs#${chosen.id}`}>Open {chosen.short}</Link></>
              : <><h2>{t('Pull up a chair.')}</h2><p>{t('Thirteen programmes, all under one roof. Each bubble has its own note.')}</p><Link className="btn ink" href="/programs">{t('Browse programmes')}</Link>{!sound && <button className="plain turn-on" onClick={() => setSound(true)}>{t('Turn on sound and play them')}</button>}</>}
          </div>
          {ringOrder.map((p, i) => <button key={p.id} className="ring-btn" onPointerEnter={e => e.pointerType === 'mouse' && choose(i)} onFocus={() => choose(i)} onClick={() => { note(i); setPick(i) }} aria-pressed={pick === i}><span>{p.short}</span></button>)}
        </div></section>

        <section className="scene" aria-label={chapters[5]}><div className="pin" onClick={audit}>
          <div className="copy">
            <h2><Words text={t('Now do it for a real company.')} /></h2>
            <p>{t('Mystery audits, stock audits, youth research. Student teams run them in stores and warehouses across Indian cities.')}</p>
            <p className="dare" role="status">{found === 0 ? (miss ? t('Not that one. Look at the tails.') : t('Try one: a bubble on these shelves is facing the wrong way. Tap it.')) : miss ? `Not that one. ${found} found so far.` : `Found ${found}. That is what an auditor does all day. There is another.`}</p>
            <div className="row"><Link className="btn ink" href="/partners">{t('Work with our teams')}</Link></div>
          </div>
        </div></section>

        <section className="scene on-ink" aria-label={chapters[6]}><div className="pin" onClick={wave}>
          <div className="copy">
            <p className="count" aria-hidden="true">1</p>
            <h2><span className="sr">6,000+ </span><Words text={city ? t('voices. The newest one is yours.') : t('voices, and it started with one.')} /></h2>
            <p role="status">{city ? `${city} heard you. So did everywhere else.` : mine ? t('45+ campuses. Tap the city nearest you and put your sentence on the map.') : t('45+ campuses. Tap a city, or anywhere on the map, and watch it carry.')}</p>
            <div className="row"><Link className="btn ink" href="/colleges">{t('Bring it to your campus')}</Link></div>
          </div>
          {hubs.map(h => <button key={h} className={`hub ${h === 'Mumbai' ? 'left' : ''} ${city === h ? 'mine' : ''}`} onClick={() => land(h)}><i />{h}{city === h && <q className={h === 'Kolkata' ? 'to-left' : ''}>{mine}</q>}</button>)}
        </div></section>

        <section className="scene last" aria-label={chapters[7]}><div className="pin">
          <div className="answers">
            {mine ? <><h2>{t('You said it.')}</h2><p className="mine">“{mine}”</p><p>{t('Where do you want to say it next?')}</p></> : <h2>{t('What brings you here?')}</h2>}
            <ul>
              <li><Link href="/join">{t('I want to speak better')}</Link></li>
              <li><Link href="/colleges">{t('I’m at a college')}</Link></li>
              <li><Link href="/partners">{t('I represent a company')}</Link></li>
              <li><Link href="/programs?group=exec">{t('I’m building something')}</Link></li>
            </ul>
            {mine && <button className="plain" onClick={() => { chord(); keepCard(mine, city) }}>{t('Keep your sentence as a card')}</button>}
            {mine && filmable && <button className="plain film" disabled={reel !== null} onClick={async () => { setReel(0); try { await film(mine, city, setReel) } catch { setFilmable(false) } setReel(null) }}>{reel === null ? t('Film its journey') : `Filming, ${Math.round(reel * 100)}%`}</button>}
          </div>
        </div></section>
      </div>

      <nav className={`rail ${[0, 1, 6, 7].includes(here) ? 'lit' : ''}`} aria-label="Story chapters"><ol>{chapters.map((c, i) => <li key={c}><button onClick={() => go(i)} aria-current={here === i ? 'step' : undefined}><span>{c}</span></button></li>)}</ol></nav>
    </div>
  )
}
