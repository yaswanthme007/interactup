'use client'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { voice } from '@/lib/voice'
import list from '@/content/topics.json'
import { useSentence } from '@/lib/sentence'

const LEN = 30, FILL = /\b(um+|uh+|erm+|hmm+|like|basically|actually|literally|you know|i mean|sort of|kind of)\b/gi
type Result = { talk: number; pause: number; steady: number | null; words: number | null; wpm: number | null; fillers: number | null; text: string; wave: number[] }
type Step = 'ready' | 'asking' | 'count' | 'live' | 'done' | 'blocked'

function advice(r: Result): { say: string; href: string; go: string } {
  if (r.talk < 6) return { say: 'You barely spoke, and that is normal the first time. Say the topic out loud as your first sentence. It buys you five seconds to think.', href: '/programs#connect', go: 'Start in a small circle' }
  if (r.pause > 4) return { say: `Your longest gap was ${r.pause.toFixed(1)} seconds. When you get stuck, repeat your last point as a question and answer it.`, href: '/programs#fluency', go: 'Practise in a fluency batch of 4' }
  if (r.fillers !== null && r.fillers > 5) return { say: `${r.fillers} filler words. Try closing your mouth between sentences. A silent pause sounds more certain than “um”.`, href: '/programs#fluency', go: 'Practise in a fluency batch of 4' }
  if (r.wpm !== null && r.wpm > 170) return { say: `${r.wpm} words a minute is quick. Land one idea, breathe, then start the next.`, href: '/programs#theatre', go: 'Work on delivery with Theatre' }
  if (r.steady !== null && r.steady < 45) return { say: 'Your volume moved around a lot. Pick someone at the back of an imaginary room and keep talking to them.', href: '/programs#theatre', go: 'Work on projection with Theatre' }
  return { say: 'That held together well. Now try it with someone arguing back.', href: '/events', go: 'Enter a competition' }
}

export function Booth() {
  const mine = useSentence(), topics = useMemo(() => (mine ? [mine, ...list] : list), [mine])
  const [step, setStep] = useState<Step>('ready'), [t, setT] = useState(0), [topic, setTopic] = useState(0), [write, setWrite] = useState(false), [can, setCan] = useState(false), [live, setLive] = useState(''), [res, setRes] = useState<Result | null>(null)
  const bub = useRef<SVGSVGElement>(null), wave = useRef<HTMLCanvasElement>(null), run = useRef<{ id: number; t0: number; rec: any; samples: number[]; text: string; stopped: boolean }>({ id: 0, t0: 0, rec: null, samples: [], text: '', stopped: true })
  useEffect(() => { setCan('SpeechRecognition' in window || 'webkitSpeechRecognition' in window); setTopic(sessionStorage.getItem('sentence') ? 0 : Math.floor(Math.random() * list.length)); const r = run.current; return () => { r.stopped = true; clearInterval(r.id); r.rec?.abort?.(); voice.stop() } }, [])
  useEffect(() => { let id = 0, l = 0; const f = () => { l += (voice.level - l) * 0.25; bub.current?.style.setProperty('--l', l.toFixed(3)); id = requestAnimationFrame(f) }; f(); return () => cancelAnimationFrame(id) }, [])
  useEffect(() => { if (res && wave.current) drawWave(wave.current, res.wave) }, [res])

  const begin = async () => {
    setStep('asking'); setLive(''); setRes(null); try { await voice.start() } catch { setStep('blocked'); return }
    const r = run.current; Object.assign(r, { samples: [], text: '', stopped: false, rec: null })
    setStep('count'); setT(3); let n = 3
    r.id = window.setInterval(() => { n--; setT(n); if (n <= 0) { clearInterval(r.id); talk() } }, 800)
  }
  const talk = () => {
    const r = run.current; if (r.stopped) return; setStep('live'); setT(LEN); const t0 = (r.t0 = performance.now())
    if (write && can) {
      const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition, rec = new SR(); r.rec = rec
      rec.continuous = true; rec.interimResults = true; rec.lang = 'en-IN'; let base = ''
      rec.onresult = (e: any) => { let f = '', i = ''; for (const x of e.results) x.isFinal ? (f += x[0].transcript + ' ') : (i += x[0].transcript); r.text = (base + f + i).trim(); setLive(r.text) }
      rec.onend = () => { if (!r.stopped) { base = r.text + ' '; try { rec.start() } catch {} } }
      try { rec.start() } catch { r.rec = null }
    }
    r.id = window.setInterval(() => { const s = (performance.now() - t0) / 1000; r.samples.push(voice.raw); setT(Math.max(0, Math.ceil(LEN - s))); if (s >= LEN) finish() }, 50)
  }
  const finish = () => {
    const r = run.current; if (r.stopped) return; r.stopped = true; clearInterval(r.id); try { r.rec?.stop() } catch {}
    voice.stop(); const s = r.samples, sorted = [...s].sort((a, b) => a - b), floor = sorted[Math.floor(s.length * 0.15)] ?? 0, gate = Math.max(0.014, Math.min(floor * 2.2, 0.05))
    const step = s.length ? Math.min(LEN, (performance.now() - r.t0) / 1000) / s.length : 0.05; let gap = 0, pause = 0, on = 0; const loud: number[] = []; let begun = false
    for (const x of s) { if (x > gate) { on++; loud.push(x); gap = 0; begun = true } else if (begun) { gap++; pause = Math.max(pause, gap) } }
    const avg = loud.reduce((a, b) => a + b, 0) / (loud.length || 1), sd = Math.sqrt(loud.reduce((a, b) => a + (b - avg) ** 2, 0) / (loud.length || 1)), talkS = on * step
    const words = r.rec && r.text ? r.text.split(/\s+/).length : null, bins = 96, per = Math.max(1, s.length / bins)
    setRes({ talk: talkS, pause: pause * step, steady: loud.length > 40 ? Math.round(Math.max(0, Math.min(100, 118 - (sd / avg) * 100))) : null, words, wpm: words && talkS > 3 ? Math.round(words / (s.length * step / 60)) : null, fillers: words ? (r.text.match(FILL) || []).length : null, text: r.text, wave: Array.from({ length: bins }, (_, i) => Math.max(0, ...s.slice(Math.floor(i * per), Math.floor((i + 1) * per)))) })
    setStep('done')
  }
  const again = () => { setTopic(n => (n + 1 + Math.floor(Math.random() * (topics.length - 1))) % topics.length); setStep('ready'); setRes(null); setLive('') }
  const save = async () => {
    if (!res) return; await document.fonts.ready; const c = document.createElement('canvas'); c.width = 1080; c.height = 1080; const g = c.getContext('2d')!, fam = getComputedStyle(document.body).fontFamily
    g.fillStyle = '#cb220f'; g.fillRect(0, 0, 1080, 1080); g.fillStyle = '#ffe3e4'; g.save(); g.translate(60, 60); g.scale(20, 19); g.fill(new Path2D('M24 2C11 2 2 8.6 2 18c0 5 2.5 9.2 6.7 12.1C8.5 33 7.3 35.6 5 38c4.7-.5 8.6-2 11.6-4.7 2.3.5 4.8.7 7.4.7 13 0 22-6.6 22-16S37 2 24 2Z')); g.restore()
    g.fillStyle = '#2a0616'; g.textAlign = 'center'; g.font = `800 150px ${fam}`; g.fillText(`${Math.round(res.talk)} seconds`, 540, 350); g.font = `500 44px ${fam}`
    const ws = topics[topic % topics.length].split(' '); let line = '', y = 430; for (const w of ws) { if (g.measureText(line + w).width > 700) { g.fillText(line.trim(), 540, y); y += 50; line = '' } line += w + ' ' } g.fillText(line.trim(), 540, y)
    const m = Math.max(...res.wave, 0.02); g.fillStyle = '#cb220f'; res.wave.forEach((v, i) => { const h = 8 + (v / m) * 120; g.fillRect(110 + i * 9, 880 - h / 2, 6, h) })
    g.fillStyle = '#fff'; g.font = `600 40px ${fam}`; g.fillText('I said it out loud. Your turn. InteractUp', 540, 1010)
    c.toBlob(b => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'my-30-seconds.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000) })
  }
  const tip = res && advice(res)
  return <div className={`booth ${step}`}>
    <div className="booth-bubble">
      <svg ref={bub} viewBox="0 0 48 40" aria-hidden="true"><path d="M24 2C11 2 2 8.6 2 18c0 5 2.5 9.2 6.7 12.1C8.5 33 7.3 35.6 5 38c4.7-.5 8.6-2 11.6-4.7 2.3.5 4.8.7 7.4.7 13 0 22-6.6 22-16S37 2 24 2Z" /></svg>
      <div className="booth-in">
        {step === 'count' ? <p className="tick" key={t}>{t}</p> : step === 'done' && res ? <><p className="tick">{Math.round(res.talk)}<small> of 30 seconds spoken</small></p></> : <><p className="topic">{topics[topic % topics.length]}</p>{step === 'live' && <p className="clock" role="timer">{t}</p>}</>}
      </div>
    </div>
    <div className="booth-side">
      {(step === 'ready' || step === 'asking') && <>
        <h1>Talk for thirty seconds.</h1><p className="lead">{mine && topic % topics.length === 0 ? 'You already have the first line. ' : ''}You get a topic, a count of three, and then the floor is yours. Nobody else can hear you.</p>
        <div className="row"><button className="btn" onClick={begin} disabled={step === 'asking'}>{step === 'asking' ? 'Allow the microphone' : 'Start my 30 seconds'}</button><button className="btn line" onClick={() => setTopic(n => (n + 1) % topics.length)}>Different topic</button></div>
        {can && <label className="switch"><input type="checkbox" checked={write} onChange={e => setWrite(e.target.checked)} /><span>Also count my words and fillers<small>Your browser may send the audio to its own speech service to write it down.</small></span></label>}
        <p className="hint">Timing and volume are measured on this device. Nothing is recorded.</p></>}
      {step === 'blocked' && <><h1>The microphone is off.</h1><p className="lead">Allow it from the icon beside the web address, then try again. Or say it to the mirror. That counts too.</p><div className="row"><button className="btn" onClick={begin}>Try again</button><Link className="btn line" href="/join">Practise with people instead</Link></div></>}
      {step === 'count' && <><h1>Breathe in.</h1></>}
      {step === 'live' && <><h1>Go.</h1><p className="lead live" aria-live="off">{live || 'Keep talking. The bubble is listening.'}</p><button className="btn line" onClick={finish}>Finish early</button></>}
      {step === 'done' && res && tip && <div tabIndex={-1} ref={n => n?.focus({ preventScroll: true })}>
        <h1>You said it.</h1><canvas ref={wave} className="wave" width={960} height={160} role="img" aria-label="Your volume over the thirty seconds" />
        <dl className="scores"><div><dt>Longest pause</dt><dd>{res.pause.toFixed(1)} s</dd></div><div><dt>Steady volume</dt><dd>{res.steady === null ? 'Too short' : res.steady + '%'}</dd></div>{res.wpm !== null && <div><dt>Words a minute</dt><dd>{res.wpm}</dd></div>}{res.fillers !== null && <div><dt>Filler words</dt><dd>{res.fillers}</dd></div>}</dl>
        <p className="tip">{tip.say}</p>
        <div className="row"><button className="btn" onClick={again}>Go again</button><Link className="btn line" href={tip.href}>{tip.go}</Link><button className="link" onClick={save}>Save my result card</button><a className="link" href="https://chat.whatsapp.com/DP8whg5bU2RAB50nalQCEU?mode=ac_t" target="_blank" rel="noopener">Share it in the WhatsApp group</a></div>
        {res.text && <details className="said"><summary>What you said</summary><p>{res.text}</p></details>}</div>}
    </div>
  </div>
}
function drawWave(c: HTMLCanvasElement, w: number[]) { const g = c.getContext('2d')!, m = Math.max(...w, 0.02); g.clearRect(0, 0, c.width, c.height); g.fillStyle = '#ff8fb6'; w.forEach((v, i) => { const h = 6 + (v / m) * 150; g.fillRect(i * 10, (160 - h) / 2, 6, h) }) }
