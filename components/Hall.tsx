'use client'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import data from '@/content/practice.json'
import type { Hall as Scene } from '@/story/hall'
import { voice } from '@/lib/voice'
import { applause, cough, note, useSound, whisper } from '@/lib/sound'
import { useSentence } from '@/lib/sentence'
import { drawWave, languages, measure, type Lang, type Result } from '@/lib/measure'
import { addRound, indiaDay, nextTopicIn, streak, useRounds, type Round } from '@/lib/practice'
import { coach, compare, type Advice } from '@/lib/coach'
import { copy, pack, tame, unpack, whatsapp } from '@/lib/share'

type Mode = 'open' | 'debate' | 'interview' | 'twister' | 'script' | 'breathe'
type Step = 'set' | 'ask' | 'count' | 'live' | 'reply' | 'done' | 'blocked' | 'breath'
type Prompt = { say: string; len: number; over?: string; reply?: string }
const modes: [Mode, string, string][] = [['open', 'Open floor', 'One topic, and the stage is yours.'], ['debate', 'Debate', 'The hall argues back. Twice.'], ['interview', 'Interview', 'Three questions, 45 seconds each.'], ['twister', 'Tongue twisters', 'Three of them, against the clock.'], ['script', 'My own script', 'Your words, scrolling at your pace.'], ['breathe', 'Just breathe', 'One minute, before anything else.']]
const lens = [30, 60, 120, 300], paces = [110, 130, 150], nameLen = (s: number) => (s < 60 ? `${s} seconds` : s === 60 ? '1 minute' : `${s / 60} minutes`)
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, pickSome = <T,>(l: readonly T[], n: number) => [...l].sort(() => Math.random() - 0.5).slice(0, n)
const breaths = [['Breathe in', 4], ['Hold', 4], ['Breathe out', 6]] as const, ROUNDS = 4
/** Reads a line aloud with the browser's own voice, only while sound is on. */
function read(text: string, code: string) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = code; u.rate = 0.98; const v = speechSynthesis.getVoices().find(x => x.lang.replace('_', '-') === code); if (v) u.voice = v; speechSynthesis.speak(u) } catch { /* the words are on screen anyway */ } }
const close = (said: string, want: string) => { const w = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, '').split(/\s+/).filter(Boolean), a = w(said), b = w(want); if (!b.length) return 0; let hit = 0; for (const x of b) { const i = a.indexOf(x); if (i >= 0) { hit++; a.splice(i, 1) } } return Math.round((hit / b.length) * 100) }
const hashNow = () => (typeof location === 'undefined' ? '' : location.hash), onHash = (f: () => void) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }

export function Hall() {
  const cv = useRef<HTMLCanvasElement>(null), root = useRef<HTMLElement>(null), scene = useRef<Scene | null>(null), wave = useRef<HTMLCanvasElement>(null), head = useRef<HTMLDivElement>(null)
  const mine = useSentence(), sound = useSound(), rounds = useRounds(), hash = useSyncExternalStore(onHash, hashNow, () => '')
  const [mode, setMode] = useState<Mode>('open'), [step, setStep] = useState<Step>('set'), [lang, setLang] = useState<Lang>('en'), [len, setLen] = useState(60), [now, setNow] = useState<number | null>(null)
  const [pick, setPick] = useState<string | null>(null), [motion, setMotion] = useState(0), [side, setSide] = useState<'for' | 'against'>('for'), [script, setScript] = useState(''), [pace, setPace] = useState(130)
  const [words, setWords] = useState(false), [keep, setKeep] = useState(false), [noisy, setNoisy] = useState(false), [can, setCan] = useState({ words: false, keep: false })
  const [list, setList] = useState<Prompt[]>([]), [at, setAt] = useState(0), [t, setT] = useState(0), [live, setLive] = useState(''), [res, setRes] = useState<{ r: Result; round: Round; tip: Advice; quiet: boolean; counted: boolean } | null>(null), [times, setTimes] = useState<{ s: number; hit: number | null }[]>([]), [tape, setTape] = useState<string | null>(null), [copied, setCopied] = useState(false)
  const run = useRef<{ id: number; rec: any; tape: MediaRecorder | null; samples: number[]; secs: number; text: string; t0: number; stop: boolean; quiet: boolean; at: number; list: Prompt[]; heard: string }>({ id: 0, rec: null, tape: null, samples: [], secs: 0, text: '', t0: 0, stop: true, quiet: false, at: 0, list: [], heard: '' })
  const days = useMemo(() => streak(rounds, now ?? 0), [rounds, now])

  // A friend's dare arrives in the part of the link after #, which is never sent to a server.
  const dare = useMemo(() => { const m = hash.match(/^#dare=(.+)$/), d = m ? (unpack(m[1]) as any) : null, topic = tame(d?.t, 120); return d && topic ? { topic, len: lens.includes(d.l) ? (d.l as number) : 60, by: tame(d.n, 30), talk: typeof d.s === 'number' && d.s > 0 && d.s <= 300 ? Math.round(d.s) : null, lang: (d.g in languages ? d.g : 'en') as Lang } : null }, [hash])
  useEffect(() => { if (dare) { setMode('open'); setLen(dare.len); setLang(dare.lang); setPick(dare.topic) } }, [dare])
  useEffect(() => { setNow(Date.now()); const id = setInterval(() => setNow(Date.now()), 30000); setCan({ words: 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window, keep: 'MediaRecorder' in window }); const m = new URLSearchParams(location.search).get('mode'); if (modes.some(([x]) => x === m)) setMode(m as Mode); return () => clearInterval(id) }, [])
  const topics = data.topics[lang], today = now === null ? topics[0] : topics[indiaDay(now) % topics.length], topic = pick ?? today, bout = data.debates[motion]
  const scriptWords = script.trim().split(/\s+/).filter(Boolean).length, scriptLen = Math.max(10, Math.min(300, Math.round((scriptWords / pace) * 60)))

  useEffect(() => {
    let dead = false; const el = root.current!
    import('@/story/hall').then(({ Hall }) => { if (dead) return; try { const h = (scene.current = new Hall(cv.current!, { reduced: matchMedia('(prefers-reduced-motion: reduce)').matches })); h.walk = 0.62; h.shiftTo = innerWidth > 960 ? 0.2 : 0; h.onFrame = x => { if (x.ready && !el.dataset.ready) el.dataset.ready = '1' } } catch { el.dataset.flat = '1' } }).catch(() => { el.dataset.flat = '1' })
    const move = (e: PointerEvent) => { if (e.pointerType === 'mouse') scene.current?.point((e.clientX / innerWidth - 0.5) * 2, (0.5 - e.clientY / innerHeight) * 2) }
    addEventListener('pointermove', move, { passive: true }); const r = run.current
    return () => { dead = true; removeEventListener('pointermove', move); r.stop = true; clearInterval(r.id); try { r.rec?.stop() } catch {} try { if (r.tape?.state !== 'inactive') r.tape?.stop() } catch {} voice.stop(); try { speechSynthesis.cancel() } catch {} scene.current?.dispose(); scene.current = null }
  }, [])
  // One seat for each day of practice, up to a full house at thirty.
  useEffect(() => { const h = scene.current; if (!h) return; const on = step === 'live' || step === 'count' || step === 'reply'; h.fillTo = Math.min(1, 0.05 + (days.days / 30) * 0.95); h.leanTo = step === 'live' ? 1 : 0; h.shiftTo = innerWidth > 960 && !on && step !== 'breath' ? 0.2 : 0 })
  useEffect(() => { if (!noisy || step !== 'live') return; let id = 0; const go = () => { id = window.setTimeout(() => { if (Math.random() < 0.5) { scene.current?.cough(); cough() } else { scene.current?.whisper(); whisper() } go() }, 4500 + Math.random() * 5000) }; go(); return () => clearTimeout(id) }, [noisy, step])
  useEffect(() => { if (res && wave.current) drawWave(wave.current, res.r.wave, '#ffc93c') }, [res])
  useEffect(() => { if (tape) return () => URL.revokeObjectURL(tape) }, [tape])
  useEffect(() => { if (step === 'done') { scrollTo({ top: 0 }); head.current?.focus({ preventScroll: true }) } }, [step])
  // On a phone the button sits far down the page, so bring the stage back into view.
  useEffect(() => { if (step === 'count' || step === 'live' || step === 'reply' || step === 'breath') scrollTo({ top: 0 }) }, [step])

  const plan = (): Prompt[] => {
    if (mode === 'debate') { const other = side === 'for' ? bout.against : bout.for; return [{ say: bout.motion, over: side === 'for' ? 'You are for it. Open your case.' : 'You are against it. Open your case.', len: 30 }, ...other.map((o, i) => ({ say: o, reply: o, over: i ? 'Last word. Answer them.' : 'Answer that.', len: 20 }))] }
    if (mode === 'interview') return ['Tell me about yourself.', ...pickSome(data.interview.slice(1), 2)].map(q => ({ say: q, len: 45 }))
    if (mode === 'twister') return pickSome(data.twisters[lang], 3).map(q => ({ say: q, len: 20, over: 'Say it once, clearly. Then press done.' }))
    if (mode === 'script') return [{ say: script.trim(), len: scriptLen }]
    return [{ say: topic, len }]
  }
  const begin = async (quiet = false) => {
    const r = run.current; setRes(null); setTape(null); setTimes([]); setLive(''); setCopied(false); const l = plan(); setList(l); setAt(0)
    if (!quiet) { setStep('ask'); try { await voice.start() } catch { setStep('blocked'); return } }
    Object.assign(r, { samples: [], secs: 0, text: '', heard: '', stop: false, quiet, at: 0, list: l, rec: null, tape: null })
    if (keep && !quiet && voice.stream) try { const bits: Blob[] = [], m = new MediaRecorder(voice.stream); m.ondataavailable = e => bits.push(e.data); m.onstop = () => { if (!r.stop || bits.length) setTape(URL.createObjectURL(new Blob(bits, { type: m.mimeType }))) }; r.tape = m } catch { r.tape = null }
    if (words && can.words && !quiet) {
      const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition, rec = new SR(); rec.continuous = true; rec.interimResults = true; rec.lang = languages[lang].code; let base = ''
      rec.onresult = (e: any) => { let f = '', i = ''; for (const x of e.results) x.isFinal ? (f += x[0].transcript + ' ') : (i += x[0].transcript); r.text = (base + f + i).trim(); setLive(r.text) }
      rec.onend = () => { if (!r.stop) { base = r.text ? r.text + ' ' : ''; try { rec.start() } catch {} } }; r.rec = rec
    }
    countIn(0)
  }
  const countIn = (i: number) => { const r = run.current; setStep('count'); let n = 3; setT(n); note(2); clearInterval(r.id); r.id = window.setInterval(() => { n--; setT(n); note(n ? 2 : 7); if (n <= 0) { clearInterval(r.id); talk(i) } }, 800) }
  const talk = (i: number) => {
    const r = run.current, p = r.list[i]; if (r.stop) return; r.at = i; r.heard = r.text; setAt(i); setStep('live'); setT(p.len); const t0 = (r.t0 = performance.now())
    if (i === 0) { try { r.rec?.start() } catch { r.rec = null } try { r.tape?.start() } catch { r.tape = null } }
    clearInterval(r.id); r.id = window.setInterval(() => { const s = (performance.now() - t0) / 1000; r.samples.push(voice.raw); setT(Math.max(0, Math.ceil(p.len - s))); if (s >= p.len) next() }, 50)
  }
  const next = () => {
    const r = run.current; if (r.stop) return; clearInterval(r.id); const p = r.list[r.at], s = Math.min(p.len, (performance.now() - r.t0) / 1000); r.secs += s
    if (mode === 'twister') setTimes(x => [...x, { s, hit: r.rec ? close(r.text.slice(r.heard.length), p.say) : null }])
    const i = r.at + 1; if (i >= r.list.length) return finish()
    if (r.list[i].reply) { setAt(i); setStep('reply'); if (sound) read(r.list[i].say, 'en-IN') } else { if (mode === 'interview' && sound) read(r.list[i].say, 'en-IN'); talk(i) }
  }
  const finish = () => {
    const r = run.current; if (r.stop) return; r.stop = true; clearInterval(r.id); try { r.rec?.stop() } catch {} try { if (r.tape && r.tape.state !== 'inactive') r.tape.stop() } catch {} voice.stop(); try { speechSynthesis.cancel() } catch {}
    const m = measure(r.samples, r.secs, r.rec && r.text ? r.text : null, lang), total = r.list.reduce((a, p) => a + p.len, 0), counted = r.quiet ? r.secs >= total * 0.8 : m.talk >= 3
    const round: Round = { at: Date.now(), mode: r.quiet ? 'quiet' : mode, topic: mode === 'debate' ? bout.motion : mode === 'interview' ? 'Interview practice' : mode === 'script' ? 'My own script' : mode === 'twister' ? 'Tongue twisters' : topic, len: total, talk: r.quiet ? 0 : m.talk, pause: r.quiet ? 0 : m.pause, steady: m.steady, wpm: m.wpm, fillers: m.fillers, lang }
    setRes({ r: m, round, tip: coach(m, total, mode, lang), quiet: r.quiet, counted }); if (counted) { addRound(round); scene.current?.clap(5); setTimeout(() => applause(0.35 + Math.min(1, days.days / 30) * 0.65), 250) }
    setStep('done'); setNow(Date.now())
  }
  const leave = () => { const r = run.current; r.stop = true; clearInterval(r.id); try { r.rec?.stop() } catch {} try { if (r.tape && r.tape.state !== 'inactive') { r.tape.onstop = null; r.tape.stop() } } catch {} voice.stop(); try { speechSynthesis.cancel() } catch {} setStep('set') }
  const breathe = () => { const r = run.current; r.stop = false; setStep('breath'); const t0 = performance.now(), all = 14 * ROUNDS; clearInterval(r.id); setT(0); r.id = window.setInterval(() => { const s = (performance.now() - t0) / 1000; setT(s); if (s >= all) { clearInterval(r.id); setStep('set'); setMode('open') } }, 100) }
  const go = () => (mode === 'breathe' ? breathe() : begin())
  const link = useCallback(() => `${location.origin}/hall#dare=${pack({ t: tame(topic, 120), l: len, g: lang, ...(res && !res.quiet && res.round.mode === 'open' ? { s: Math.round(res.round.talk) } : {}) })}`, [topic, len, lang, res])
  const other = () => { const l = topics.filter(x => x !== topic); setPick(l[Math.floor(Math.random() * l.length)]) }
  const p = list[at], moved = res && !res.quiet ? compare(res.round, rounds) : null, phase = (() => { let s = t % 14; for (const [n, d] of breaths) { if (s < d) return { n, left: Math.ceil(d - s), k: n === 'Breathe in' ? s / d : n === 'Hold' ? 1 : 1 - s / d }; s -= d } return { n: 'Breathe in', left: 4, k: 0 } })()
  const busy = step === 'live' || step === 'count' || step === 'reply' || step === 'breath'

  return <section className={`hall ${busy ? 'busy' : ''}`} ref={root} data-step={step}>
    <div className="hall-stage" aria-hidden="true"><canvas ref={cv} /></div>
    <div className="hall-over on-ink">
      {(step === 'set' || step === 'ask' || step === 'blocked') && <div className="hall-set">
        <h1>{dare ? `${dare.by || 'A friend'} dares you.` : days.days ? 'They saved your stage.' : 'The hall is yours.'}</h1>
        <p className="lead">{dare ? `${dare.talk ? `They spoke for ${dare.talk} of ${dare.len} seconds. ` : ''}Same topic, same time. Your turn.` : days.days ? `${days.days} ${days.days === 1 ? 'day' : 'days'} of practice, so ${days.days >= 30 ? 'every seat is taken' : 'that many more seats are taken'}. ${days.today ? 'Today already counts.' : 'Speak today and more arrive.'}` : 'A few listeners came. Each day you practise, more seats fill. Thirty days is a full house.'}</p>
        <div className="modes" role="group" aria-label="What do you want to practise?">{modes.map(([m, n, d]) => <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}><b>{n}</b><span>{d}</span></button>)}</div>
        {mode === 'open' && <div className="setup"><p className="hint">{pick && pick !== today ? (dare && pick === dare.topic ? 'The dare' : pick === mine ? 'Your sentence' : 'Your topic') : `Today’s topic, the same for everyone${now ? `. Next one in ${nextTopicIn(now)}` : ''}`}</p><p className="topic-now" lang={lang}>{topic}</p>
          <div className="row tight"><button className="plain" onClick={other}>Another topic</button>{pick && pick !== today && <button className="plain" onClick={() => setPick(null)}>Today’s topic</button>}{mine && pick !== mine && <button className="plain" onClick={() => setPick(mine)}>Use my sentence</button>}</div>
          <div className="pills" role="group" aria-label="How long?">{lens.map(l => <button key={l} aria-pressed={len === l} onClick={() => setLen(l)}>{nameLen(l)}</button>)}</div></div>}
        {mode === 'debate' && <div className="setup"><p className="topic-now">{bout.motion}</p><div className="row tight"><button className="plain" onClick={() => setMotion((motion + 1) % data.debates.length)}>Another motion</button></div><div className="pills" role="group" aria-label="Your side"><button aria-pressed={side === 'for'} onClick={() => setSide('for')}>I’m for it</button><button aria-pressed={side === 'against'} onClick={() => setSide('against')}>I’m against it</button></div><p className="hint">30 seconds to open, then two replies of 20 seconds. {sound ? 'You’ll hear their side read out.' : 'Turn on sound to hear their side.'}</p></div>}
        {mode === 'interview' && <div className="setup"><p className="topic-now">Three questions. You won’t see them first.</p><p className="hint">It always opens with “Tell me about yourself.” Move on whenever you’re done.</p></div>}
        {mode === 'twister' && <div className="setup"><p className="topic-now">Three twisters, {languages[lang].name}.</p><p className="hint">Say each one once and press done. Turn on word counting to see how much of it came out right.</p></div>}
        {mode === 'script' && <div className="setup"><label htmlFor="script" className="sr">Your script</label><textarea id="script" rows={5} maxLength={4000} value={script} onChange={e => setScript(e.target.value)} placeholder="Paste or type what you want to say. It stays on this page." /><div className="pills" role="group" aria-label="Pace">{paces.map((x, i) => <button key={x} aria-pressed={pace === x} onClick={() => setPace(x)}>{['Calm', 'Natural', 'Brisk'][i]}</button>)}</div><p className="hint">{scriptWords ? `${scriptWords} words, about ${clock(scriptLen)} at ${pace} words a minute.${(scriptWords / pace) * 60 > 300 ? ' It will scroll faster to fit five minutes.' : ''}` : 'Add a few sentences to begin.'}</p></div>}
        {mode === 'breathe' && <div className="setup"><p className="topic-now">In for 4. Hold for 4. Out for 6.</p><p className="hint">Four times, no microphone. A longer breath out helps your body settle.</p></div>}
        {(mode === 'open' || mode === 'twister' || mode === 'script') && <div className="pills langs" role="group" aria-label="Language">{Object.entries(languages).map(([k, l]) => <button key={k} lang={k} aria-pressed={lang === k} onClick={() => { setLang(k as Lang); setPick(null) }}>{l.name}</button>)}</div>}
        {step === 'blocked' && <p className="err" role="alert">The microphone is off. Allow it from the icon beside the web address, or practise without it.</p>}
        <div className="row"><button className="btn" onClick={go} disabled={step === 'ask' || (mode === 'script' && scriptWords < 3)}>{step === 'ask' ? 'Allow the microphone' : mode === 'breathe' ? 'Start breathing' : 'Take the stage'}</button>{mode !== 'breathe' && <button className="btn line" onClick={() => begin(true)} disabled={step === 'ask' || (mode === 'script' && scriptWords < 3)}>Without a microphone</button>}</div>
        {mode !== 'breathe' && <details className="more"><summary>Make it harder, or keep a copy</summary>
          <label className="switch"><input type="checkbox" checked={noisy} onChange={e => setNoisy(e.target.checked)} /><span>A restless audience<small>Coughs and whispers while you talk. Turn sound on and wear headphones to hear them.</small></span></label>
          {can.keep && <label className="switch"><input type="checkbox" checked={keep} onChange={e => setKeep(e.target.checked)} /><span>Let me listen back<small>The sound stays on this page and is gone when you leave it.</small></span></label>}
          {can.words && <label className="switch"><input type="checkbox" checked={words} onChange={e => setWords(e.target.checked)} /><span>Count my words and fillers<small>Your browser may send the audio to its own speech service to write it down.</small></span></label>}</details>}
        <p className="hint">Timing and volume are measured on this device. Your results are saved only in this browser. <Link href="/progress">See them or delete them</Link>.</p>
      </div>}

      {step === 'count' && <div className="hall-mid"><p className="topic-now" lang={lang}>{mode === 'script' ? 'Look up. Breathe in.' : p?.say}</p><p className="tick" key={t}>{t}</p></div>}
      {step === 'live' && p && <div className="hall-mid live-now">
        {mode === 'script' ? <div className="prompter" tabIndex={0} aria-label="Your script"><p key={run.current.t0} style={{ '--secs': p.len + 's' } as React.CSSProperties}>{p.say}</p></div> : <><p className="over">{p.over ?? (list.length > 1 ? `Question ${at + 1} of ${list.length}` : '')}</p><p className="topic-now" lang={lang}>{p.say}</p></>}
        <p className="hall-clock" role="timer" aria-label={`${t} seconds left`}><b>{clock(t)}</b></p>
        <div className="row"><button className="btn" onClick={() => (at < list.length - 1 ? next() : mode === 'twister' ? next() : (run.current.secs += (performance.now() - run.current.t0) / 1000, finish()))}>{mode === 'twister' ? 'Done' : at < list.length - 1 ? (mode === 'debate' ? 'Hear their side' : 'Next question') : 'Finish'}</button><button className="plain" onClick={leave}>Leave the stage</button></div>
        {words && live && mode !== 'script' && <p className="heard" aria-live="off">{live.slice(-160)}</p>}</div>}
      {step === 'reply' && p && <div className="hall-mid"><p className="over">Someone in row {at + 1} stands up.</p><p className="say reply-say">{p.say}</p><div className="row"><button className="btn" onClick={() => { try { speechSynthesis.cancel() } catch {} talk(at) }}>Answer them</button><button className="plain" onClick={leave}>Leave the stage</button></div></div>}
      {step === 'breath' && <div className="hall-mid breath"><div className="lung" style={{ '--k': phase.k } as React.CSSProperties}><svg viewBox="0 0 48 40" aria-hidden="true"><path d="M24 2C11 2 2 8.6 2 18c0 5 2.5 9.2 6.7 12.1C8.5 33 7.3 35.6 5 38c4.7-.5 8.6-2 11.6-4.7 2.3.5 4.8.7 7.4.7 13 0 22-6.6 22-16S37 2 24 2Z" /></svg><p><span role="status">{phase.n}</span><b>{phase.left}</b></p></div><button className="plain" onClick={leave}>I’m ready now</button></div>}

      {step === 'done' && res && <div className="hall-set hall-done" tabIndex={-1} ref={head}>
        <h1>{!res.counted ? 'Not quite a round.' : days.days >= 30 ? 'Full house.' : 'They’re clapping.'}</h1>
        <p className="lead">{!res.counted ? 'We heard less than three seconds of speech, so it isn’t saved. Check that the right microphone is on, then try again.' : res.quiet ? 'You stayed up there for the whole time. Without a microphone there is nothing to measure, but the day counts.' : res.tip.good}</p>
        {res.counted && !res.quiet && <><canvas ref={wave} className="wave" width={960} height={160} role="img" aria-label="Your volume over the round" />
          {mode === 'twister' ? <dl className="scores">{times.map((x, i) => <div key={i}><dt>Twister {i + 1}</dt><dd>{x.s.toFixed(1)} s{x.hit !== null && <small> {x.hit}% clear</small>}</dd></div>)}</dl>
            : <dl className="scores"><div><dt>Talking</dt><dd>{Math.round(res.r.talk)} s</dd></div><div><dt>Longest pause</dt><dd>{res.r.pause.toFixed(1)} s</dd></div><div><dt>Steady volume</dt><dd>{res.r.steady === null ? 'Too short' : res.r.steady + '%'}</dd></div>{res.r.wpm !== null && <div><dt>Words a minute</dt><dd>{res.r.wpm}</dd></div>}{res.r.fillers !== null && <div><dt>Fillers</dt><dd>{res.r.fillers}</dd></div>}</dl>}
          {mode !== 'twister' && <div className="coach"><h2>Next time</h2><p>{res.tip.fix}</p>{res.tip.shape && <ul className="shape">{res.tip.shape.map(([s, ok]) => <li key={s} data-ok={ok || undefined}>{s}<span>{ok ? 'yes' : 'not yet'}</span></li>)}</ul>}</div>}
          {moved && moved.length > 0 && <div className="coach"><h2>Since last time</h2><table><thead><tr><th scope="col">Same kind of round</th><th scope="col">Before</th><th scope="col">Now</th></tr></thead><tbody>{moved.map(m => <tr key={m.label} data-better={m.better === null ? undefined : String(m.better)}><th scope="row">{m.label}</th><td>{m.was}{m.unit}</td><td>{m.now}{m.unit}<span className="sr">{m.better === null ? ', about the same' : m.better ? ', better' : ', worse'}</span></td></tr>)}</tbody></table></div>}</>}
        {tape && <div className="tape"><p className="hint">Listen back. It takes courage the first time.</p><audio controls src={tape} /></div>}
        <div className="row"><button className="btn" onClick={() => begin(res.quiet)}>Go again</button><button className="btn line" onClick={() => { const m = res.tip.mode; if (m === 'debate' && mode === 'debate') setSide(side === 'for' ? 'against' : 'for'); if (res.counted && !res.quiet) setMode(m); if (m === 'open' && mode === 'open') other(); setStep('set') }}>{res.counted && !res.quiet ? res.tip.drill : 'Change something'}</button></div>
        {res.counted && mode === 'open' && <div className="coach dare-out"><h2>Dare a friend</h2><p>Send them this exact topic{res.quiet ? '' : ` and your ${Math.round(res.r.talk)} seconds`}. The link holds everything; nothing goes to a server.</p><div className="row"><a className="btn line" href={whatsapp(`I just spoke on “${tame(topic, 120)}” for ${nameLen(len)}. Your turn: ${link()}`)} target="_blank" rel="noopener">Send on WhatsApp</a><button className="btn line" onClick={async () => setCopied(await copy(link()))}>{copied ? 'Link copied' : 'Copy the link'}</button></div></div>}
        <p className="row tight"><Link className="link" href="/progress">Add today to your garland</Link><button className="plain" onClick={() => setStep('set')}>Back to the start</button></p>
        {res.r.text && <details className="said"><summary>What you said</summary><p lang={lang}>{res.r.text}</p></details>}
      </div>}
    </div>
  </section>
}
