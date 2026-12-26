'use client'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import type { Engine } from './engine'
import { voice } from '@/lib/voice'
import { programmes, groups, hubs } from '@/content/site'
import topics from '@/content/topics.json'

const chapters = ['Hello', 'Silence', 'First words', 'Someone answers', 'A circle', 'Real work', '6,000 voices', 'Your turn']
const hellos = [['नमस्ते', 'deva', 'Hindi'], ['வணக்கம்', 'tamil', 'Tamil'], ['নমস্কার', 'bangla', 'Bangla']] as const
const motions = [
  ['Group projects should be banned.', 'One person always ends up doing all of it.', 'That person needs to learn to say no.'],
  ['Attendance should be optional.', 'If the class is good, people will come.', 'Showing up is half of what you learn.'],
  ['Everyone should do one stand-up set.', 'Nothing kills stage fear faster.', 'Some fears are doing their job.'],
]
const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n))
const ringOrder = groups.flatMap(g => programmes.filter(p => p.group === g.id))

export function Story() {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), eng = useRef<Engine | null>(null)
  const [here, setHere] = useState(0)
  const [mic, setMic] = useState<'idle' | 'asking' | 'on' | 'heard' | 'no'>('idle')
  const [hello, setHello] = useState(-1)
  const [motion, setMotion] = useState(0), [side, setSide] = useState(0)
  const [pick, setPick] = useState<number | null>(null)
  const [found, setFound] = useState(0), [miss, setMiss] = useState(false)
  const heard = useRef({ loud: 0, quiet: 0 })

  useEffect(() => {
    const el = root.current!, q = <T extends Element = HTMLElement>(s: string) => [...el.querySelectorAll<T & HTMLElement>(s)]
    const scenes = q('.scene'), title = el.querySelector<HTMLElement>('.hero-title')!, stage = el.querySelector<HTMLElement>('.stage')!
    const ring = q('.ring-btn'), hub = q('.hub'), topicBox = el.querySelector<HTMLElement>('.in-hero')!, reply = el.querySelector<HTMLElement>('.reply')!
    const sides = q('.side'), count = el.querySelector<HTMLElement>('.count')!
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
      hub.forEach((b, i) => { const [x, y] = e.hub(hubs[i]); b.style.transform = `translate(${x}px,${y}px) translate(${hubs[i] === 'Mumbai' ? 'calc(-100% + 17px)' : '-17px'},-50%)` })
      const c = e.heroRect(7), card = el.querySelector<HTMLElement>('.answers')!; card.style.width = c.w * 0.8 + 'px'
    }
    let phase = -1
    const paint = (p: number, e?: Engine) => {
      if (Math.abs(p - phase) < 0.0005) return
      phase = p
      scenes.forEach((s, i) => { const d = Math.abs(p - i); s.style.setProperty('--v', clamp(1.55 - d * 2.1).toFixed(3)); s.toggleAttribute('data-live', d < 0.5) })
      stage.style.backgroundColor = ['#cb220f', '#1f0410', '#ffd6db', '#ffc0d4', '#ffe3e4', '#a9cbf0', '#1f0410', '#cb220f'][Math.round(p)]
      count.textContent = Math.max(1, Math.round(6000 * Math.pow(clamp((p - 5.1) / 0.85), 3))).toLocaleString('en-IN')
      el.style.setProperty('--p', String(p / 7))
    }
    measure(); paint(target)
    const start = () => import('./engine').then(({ Engine }) => {
      if (dead) return
      try {
        const e = (eng.current = new Engine(canvas.current!, { reduced, headline: title })); measure(); layout(e)
        e.odd(12); e.onFrame = x => { paint(x.phase, x); if (canvas.current?.dataset.ready) el.dataset.ready = '1' }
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
      if (voice.level > 0.16) { h.loud++; h.quiet = 0 } else h.quiet++
      if (h.loud > 5 && h.quiet > 9) { h.loud = 0; setHello(n => (n + 1) % hellos.length); setMic(m => (m === 'on' ? 'heard' : m)) }
    }, 50)
    return () => { dead = true; clearTimeout(idle); clearInterval(ear); ro.disconnect(); removeEventListener('scroll', scroll); removeEventListener('pointermove', move); document.removeEventListener('pointerleave', leave); eng.current?.dispose(); eng.current = null; voice.hold(false); voice.stop() }
  }, [])

  useEffect(() => { if (eng.current) eng.current.hideDots = hello >= 0 }, [hello])
  useEffect(() => { if (here > 1 && voice.on) { voice.stop(); setMic('idle') } }, [here])
  useEffect(() => { eng.current?.highlight(pick === null ? 0 : pick + 1) }, [pick])
  useEffect(() => { if (eng.current) eng.current.swapTo = side }, [side])

  const speak = async () => { if (voice.on) { voice.stop(); setMic('idle'); return } setMic('asking'); try { await voice.start(); setMic('on') } catch { setMic('no') } }
  const press = (v: boolean) => { voice.hold(v); if (!v && heard.current.loud > 5) { heard.current.loud = 0; setHello(n => (n + 1) % hellos.length) } }
  const go = (i: number) => { const s = root.current!.querySelectorAll<HTMLElement>('.scene')[i]; scrollTo({ top: s.offsetTop + root.current!.offsetTop, behavior: document.documentElement.dataset.motion === 'off' ? 'auto' : 'smooth' }) }
  const audit = (ev: React.MouseEvent) => {
    const e = eng.current; if (!e || (ev.target as Element).closest('a,button')) return
    const { cols, rows } = e.layout.grid; let best = 0, d = 1e9
    for (let i = 1; i <= cols * rows; i++) { const [x, y] = e.at(5, i), k = Math.hypot(x - ev.clientX, y - ev.clientY); if (k < d) { d = k; best = i } }
    if (d > e.at(5, 1)[2] * 1.8) return
    if (best === e.oddIndex) { e.ripple(ev.clientX, ev.clientY); let n = best; while (n === best) n = 1 + Math.floor(Math.random() * cols * rows); setFound(f => f + 1); setMiss(false); setTimeout(() => eng.current?.odd(n), 500) } else setMiss(true)
  }
  const wave = (ev: React.MouseEvent) => { if (!(ev.target as Element).closest('a')) { const h = (ev.target as Element).closest('.hub')?.getBoundingClientRect(); eng.current?.ripple(h ? ((ev.target as Element).closest('.left') ? h.right - 17 : h.left + 17) : ev.clientX, h ? h.top + h.height / 2 : ev.clientY) } }

  const [topic, yes, no] = motions[motion], chosen = pick === null ? null : ringOrder[pick]
  return (
    <div className="story" ref={root}>
      <div className="stage" aria-hidden="true">
        <canvas ref={canvas} />
      </div>

      <div className="scenes">
        <section className="scene on-ink" aria-label={chapters[0]}><div className="pin">
          <h1 className="hero-title" aria-label="Say it out loud."><span>Say it</span><br /><span>out</span> <br className="only-tall" /><span>loud.</span></h1>
          <div className="hero-foot">
            <p className="lead">A free community where 6,000+ students and young professionals across India practise speaking, compete, and build real projects together.</p>
            <div className="hero-act">
            <div className="row">
              {mic === 'no'
                ? <button className="btn" onPointerDown={() => press(true)} onPointerUp={() => press(false)} onPointerLeave={() => press(false)} onKeyDown={e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press(true) } }} onKeyUp={() => press(false)}>Hold to speak up</button>
                : <button className="btn" onClick={speak} aria-pressed={mic === 'on' || mic === 'heard'}>{mic === 'asking' ? 'Allow the microphone' : mic === 'on' ? 'Listening. Say hello' : mic === 'heard' ? 'Stop listening' : 'Say hello'}</button>}
              <Link className="btn line" href="/join">Find your place</Link>
            </div>
            <p className="hint" role="status">{mic === 'no' ? 'No microphone, no problem. Hold the button and watch the bubble.' : mic === 'on' ? 'Louder makes it grow.' : mic === 'heard' ? 'It heard you. Try again, louder.' : 'Uses your microphone to move the bubble. Nothing is recorded.'}</p>
            <button className="plain skip-story" onClick={() => go(7)}>Skip the story</button>
            </div>
          </div>
          <p className={`reply ${hello >= 0 ? hellos[hello][1] : ''}`} key={hello} aria-live="polite">{hello >= 0 && <><span lang={{ deva: 'hi', tamil: 'ta', bangla: 'bn' }[hellos[hello][1]]}>{hellos[hello][0]}</span></>}</p>
        </div></section>

        <section className="scene on-ink hush" aria-label={chapters[1]}><div className="pin"><div className="copy">
          <h2>You know the answer.<br />Your hand stays down.</h2>
        </div></div></section>

        <section className="scene" aria-label={chapters[2]}><div className="pin">
          <div className="copy">
            <h2>Thirty seconds is enough to start.</h2>
            <p>One random topic. No audience. You talk, and you find out how long you paused, how steady you sounded, and what to try next.</p>
            <div className="row"><Link className="btn ink" href="/speak">Take the 30-second mic</Link></div>
          </div>
          <p className="in-hero">{topics[7]}</p>
        </div></section>

        <section className="scene" aria-label={chapters[3]}><div className="pin">
          <div className="copy top">
            <h2>Then someone disagrees. Good.</h2>
            <p className="motion-line">{topic}</p>
            <div className="row">
              <button className="btn ink" onClick={() => setSide(s => 1 - s)}>Now argue the other side</button>
              <button className="btn line-ink" onClick={() => setMotion(m => (m + 1) % motions.length)}>New topic</button>
              <Link className="link" href="/events">See open competitions</Link>
            </div>
            <p className="hint" role="status">{side ? 'You just switched sides. That is a Turncoat round.' : 'You are the pink one.'}</p>
          </div>
          <p className="side">{yes}</p><p className="side">{no}</p>
        </div></section>

        <section className="scene ring" aria-label={chapters[4]}><div className="pin" onPointerLeave={() => setPick(null)}>
          <div className="middle" aria-live="polite">
            {chosen
              ? <><h2>{chosen.name}</h2><p>{chosen.desc}</p><Link className="link" href={`/programs#${chosen.id}`}>Open {chosen.short}</Link></>
              : <><h2>Pull up a chair.</h2><p>Thirteen programmes, all under one roof. Pick a bubble.</p><Link className="btn ink" href="/programs">Browse programmes</Link></>}
          </div>
          {ringOrder.map((p, i) => <button key={p.id} className="ring-btn" onPointerEnter={e => e.pointerType === 'mouse' && setPick(i)} onFocus={() => setPick(i)} onClick={() => setPick(i)} aria-pressed={pick === i}><span>{p.short}</span></button>)}
        </div></section>

        <section className="scene" aria-label={chapters[5]}><div className="pin" onClick={audit}>
          <div className="copy">
            <h2>Now do it for a real company.</h2>
            <p>Mystery audits, stock audits, youth research. Student teams run them in stores and warehouses across Indian cities.</p>
            <p className="dare" role="status">{found === 0 ? (miss ? 'Not that one. Look at the tails.' : 'Try one: a bubble on these shelves is facing the wrong way. Tap it.') : miss ? `Not that one. ${found} found so far.` : `Found ${found}. That is what an auditor does all day. There is another.`}</p>
            <div className="row"><Link className="btn ink" href="/partners">Work with our teams</Link></div>
          </div>
        </div></section>

        <section className="scene on-ink" aria-label={chapters[6]}><div className="pin" onClick={wave}>
          <div className="copy">
            <p className="count" aria-hidden="true">1</p>
            <h2><span className="sr">6,000+ </span>voices, and it started with one.</h2>
            <p>45+ campuses. Tap a city, or anywhere on the map, and watch it carry.</p>
            <div className="row"><Link className="btn ink" href="/colleges">Bring it to your campus</Link></div>
          </div>
          {hubs.map(h => <button key={h} className={`hub ${h === 'Mumbai' ? 'left' : ''}`}><i />{h}</button>)}
        </div></section>

        <section className="scene last" aria-label={chapters[7]}><div className="pin">
          <div className="answers">
            <h2>What brings you here?</h2>
            <ul>
              <li><Link href="/join">I want to speak better</Link></li>
              <li><Link href="/colleges">I’m at a college</Link></li>
              <li><Link href="/partners">I represent a company</Link></li>
              <li><Link href="/programs?group=exec">I’m building something</Link></li>
            </ul>
          </div>
        </div></section>
      </div>

      <nav className={`rail ${[0, 1, 6, 7].includes(here) ? 'lit' : ''}`} aria-label="Story chapters"><ol>{chapters.map((c, i) => <li key={c}><button onClick={() => go(i)} aria-current={here === i ? 'step' : undefined}><span>{c}</span></button></li>)}</ol></nav>
    </div>
  )
}
