'use client'
import { useEffect, useRef, useState } from 'react'
import { immersion, tracks, hubs, collegeBenefits } from '@/content/site'
import data from '@/content/immersion.json'
import ladder from '@/content/ladder.json'
import { shuffle } from '@/lib/shuffle'
import { Form } from './Form'

/** Drag, swipe, tap or use arrow keys to throw the front bubble to the back. */
export function BenefitDeck() {
  const [order, setOrder] = useState(collegeBenefits.map((_, i) => i)), drag = useRef<{ x: number; el: HTMLElement } | null>(null)
  const next = (dir = 1) => setOrder(o => (dir > 0 ? [...o.slice(1), o[0]] : [o[o.length - 1], ...o.slice(0, -1)]))
  return <div className="deck-wrap"><ul className="deck" tabIndex={0} aria-label="Benefits for partner colleges. Use the arrow keys to move through them." onKeyDown={e => { if (e.key === 'ArrowRight') next(); if (e.key === 'ArrowLeft') next(-1) }}>
    {collegeBenefits.map(([t, k, d], i) => { const z = order.indexOf(i); return <li key={t} style={{ '--z': z } as React.CSSProperties} aria-hidden={z !== 0} className={z === 0 ? 'front' : ''}
      onPointerDown={e => { if (z) return; drag.current = { x: e.clientX, el: e.currentTarget }; e.currentTarget.setPointerCapture(e.pointerId); e.currentTarget.style.transition = 'none' }}
      onPointerMove={e => { const g = drag.current; if (!g) return; const dx = e.clientX - g.x; g.el.style.transform = `translateX(${dx}px) rotate(${dx / 28}deg)` }}
      onPointerUp={e => { const g = drag.current; if (!g) return; drag.current = null; g.el.style.transition = ''; g.el.style.transform = ''; if (Math.abs(e.clientX - g.x) > 70 || Math.abs(e.clientX - g.x) < 5) next() }}
      onPointerCancel={() => { const g = drag.current; if (g) { g.el.style.transition = ''; g.el.style.transform = ''; drag.current = null } }}>
      <h3>{t}</h3><p className="strong">{k}</p><p>{d}</p></li> })}</ul>
    <div className="row"><button className="btn line-ink" onClick={() => next(-1)}>Previous</button><button className="btn ink" onClick={() => next()}>Next benefit</button><span className="hint" role="status">{order[0] + 1} of {collegeBenefits.length}</span></div></div>
}

export function Tracks() {
  const [on, setOn] = useState(0), t = tracks[on]
  return <div className="tracks"><ul role="tablist" aria-label="Project tracks" onKeyDown={e => { const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); const n = (on + d + tracks.length) % tracks.length; setOn(n); (e.currentTarget.children[n].firstChild as HTMLElement).focus() } }}>{tracks.map((x, i) => <li key={x.id} role="presentation"><button role="tab" id={'t-' + x.id} aria-selected={on === i} aria-controls="track" tabIndex={on === i ? 0 : -1} onClick={() => setOn(i)}><b>{x.name}</b><span>{x.short}</span></button></li>)}</ul>
    <div className="track" id="track" role="tabpanel" aria-labelledby={'t-' + t.id} key={t.id}><Shelf seed={on} /><p className="hint">{t.past ? 'Past live project, pan-India' : 'Pan-India live project track'}</p><h3>{t.name}</h3><p className="strong">{t.team}</p><p>{t.text}</p><ul className="places">{[...hubs, 'Tier-2/3 hubs'].map(h => <li key={h}>{h}</li>)}</ul></div></div>
}
const icons = [(i: number) => i === 17, (i: number) => i % 4 === 1, (i: number) => i < 14, (i: number) => (i * 7) % 5 < 2, (i: number) => i % 8 >= 2 && i % 8 < 6, (i: number) => [3, 4, 10, 11, 12, 13, 17, 18, 19, 20, 21, 22].includes(i)]
function Shelf({ seed }: { seed: number }) { return <svg className="shelf" viewBox="0 0 160 62" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <path key={i} style={{ animationDelay: (i % 8) * 35 + Math.floor(i / 8) * 60 + 'ms' }} className={icons[seed](i) ? 'on' : ''} transform={`translate(${(i % 8) * 20 + 1} ${Math.floor(i / 8) * 21}) scale(.37)`} d="M24 2C11 2 2 8.6 2 18c0 5 2.5 9.2 6.7 12.1C8.5 33 7.3 35.6 5 38c4.7-.5 8.6-2 11.6-4.7 2.3.5 4.8.7 7.4.7 13 0 22-6.6 22-16S37 2 24 2Z" />)}</svg> }

const inr = (n: number) => '₹' + n.toLocaleString('en-IN')
export function Estimator() {
  const [s, setS] = useState(20), [d, setD] = useState(2), each = immersion.rate * d
  return <><div className="estimate"><div>
    <label>Students <output>{s}</output><input aria-label="Students" type="range" min={20} max={200} step={5} value={s} onChange={e => setS(+e.target.value)} style={{ '--f': (s - 20) / 180 } as React.CSSProperties} /></label>
    <label>Days in Delhi <output>{d}</output><input aria-label="Days in Delhi" type="range" min={2} max={7} value={d} onChange={e => setD(+e.target.value)} style={{ '--f': (d - 2) / 5 } as React.CSSProperties} /></label></div>
    <p className="total" aria-live="polite"><b>{inr(each * s)}</b><span>Starting total, {inr(each)} per student</span></p></div>
    <p className="hint">Final institutional quotes scale with accommodation tier, custom technical workshops, and extended Delhi/NCR industry visits.</p>
    <h3 className="mt">Ask for a tailored proposal</h3>
    <Form kind="immersion" send="Prepare my request" extra={{ Days: String(d) }} fields={[{ name: 'Institution', label: 'University or college name', auto: 'organization' }, { name: 'Name', label: 'Faculty member or coordinator', auto: 'name' }, { name: 'Contact', label: 'Official email or phone', auto: 'email' }, { name: 'Students', label: 'Cohort size', type: 'number', value: String(s) }, { name: 'Month', label: 'Preferred month', type: 'select', options: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] }]} /></>
}
const gcats = [['all', 'All 10'], ['strategy', 'Strategy and logic'], ['technical', 'Technical and market'], ['leadership', 'Leadership and ethics']]
export function MindGames() {
  const [c, setC] = useState('all'), [flip, setFlip] = useState<string | null>(null)
  return <><div className="chips" role="group" aria-label="Filter mind games">{gcats.map(([k, t]) => <button key={k} aria-pressed={c === k} onClick={() => shuffle(() => setC(k))}>{t}</button>)}</div>
    <ul className="games">{data.games.filter(g => c === 'all' || g.cat === c).map((g, i) => <li key={g.title} style={{ viewTransitionName: 'mg-' + data.games.indexOf(g) }}><button aria-expanded={flip === g.title} onClick={() => setFlip(flip === g.title ? null : g.title)}><span className="face"><b>{g.title}</b><span>{g.focus}</span></span><span className="back">{g.desc}<em>Fits {g.fit}</em></span></button></li>)}</ul></>
}
export function Itinerary() {
  const days = Object.entries(data.itinerary as Record<string, { title: string; items: string[] }>).sort(([a], [b]) => (a === 'ext' ? 1 : b === 'ext' ? -1 : +a - +b)), [k, setK] = useState('1'), d = (data.itinerary as any)[k]
  return <div className="days"><div className="chips" role="group" aria-label="Choose a day">{days.map(([x]) => <button key={x} aria-pressed={k === x} onClick={() => setK(x)}>{x === 'ext' ? 'Extra days (3 to 7+)' : x === '3' ? 'Day 3, check-out' : 'Day ' + x}</button>)}</div>
    <div key={k} className="day"><h3>{d.title.replace(/ — /, ': ')}</h3><ol>{d.items.map((x: string, i: number) => <li key={x} style={{ animationDelay: i * 70 + 'ms' }}>{x}</li>)}</ol></div></div>
}
export function Landmarks() {
  const [more, setMore] = useState(false)
  return <><ul className="marks">{data.landmarks.map(m => <li key={m.name}><img src={`/img/${m.img}.webp`} alt={m.name} loading="lazy" /><div><h3>{m.name}</h3><p className="hint">{m.tag}</p><p>{m.desc}</p></div></li>)}</ul>
    {more && <dl className="more-marks">{data.morePlaces.map(m => <div key={m.name}><dt>{m.name}</dt><dd>{m.desc}</dd></div>)}</dl>}
    <button className="btn line-ink" aria-expanded={more} onClick={() => setMore(!more)}>{more ? 'Show fewer places' : 'Seven more places'}</button></>
}

export function Ladder() {
  const [lvl, setLvl] = useState(-1), [streak, setStreak] = useState(0), [hold, setHold] = useState(false), [log, setLog] = useState('You are a newcomer. Win a match to take your first step.')
  const win = () => { if (hold) { setHold(false); setStreak(1); setLog(`Reclaimed. ${ladder[lvl].name} is yours again.`); return } setStreak(streak + 1); if (lvl < ladder.length - 1) { setLvl(lvl + 1); setLog(`Promoted to ${ladder[lvl + 1].name}.`) } else setLog('Still at the top. Gold 1 is the maximum.') }
  const lose = () => { setStreak(0); if (lvl >= 0) { setHold(true); setLog(`You lost, but ${ladder[lvl].name} is saved. Win the next one to reclaim it.`) } else setLog('You lost, and nothing was taken away. Go again.') }
  return <div className="ladder"><ol>{[...ladder].reverse().map((l, i) => { const n = ladder.length - 1 - i; return <li key={l.name} className={`${l.name.split(' ')[0].toLowerCase()} ${n <= lvl ? 'got' : ''} ${n === lvl ? (hold ? 'at held' : 'at') : ''}`}><b>{l.name}</b><span>{l.badge}</span></li> })}</ol>
    <div><p className="big-n"><b>{streak}</b> win streak</p><p className="lead" role="status">{log}</p><div className="row"><button className="btn" onClick={win}>Win a match</button><button className="btn line" onClick={lose}>Lose a match</button><button className="plain" onClick={() => { setLvl(-1); setStreak(0); setHold(false); setLog('You are a newcomer. Win a match to take your first step.') }}>Reset</button></div></div></div>
}
const posts: Record<string, [string, (w: string) => string]> = {
  fluency: ['Finished a weekly fluency session', w => `I used to freeze when someone handed me a microphone. This week was different:\n\n"${w}"\n\nWeekly fluency batches with Mrs. Shweta Shukla have only 4 people, so everyone gets real feedback. The community is 100% free for students, professionals and creatives across every academic stream.\n\n#InteractUp #PublicSpeaking #StageFear #Confidence`],
  streak: ['Unlocked a streak certificate', w => `Consistency beats talent. I just locked in a verified rank on the InteractUp Streak Rewards ladder:\n\n"${w}"\n\nProgress is saved even when you lose a match, which takes away the fear of starting over.\n\n#SoftSkills #CareerGrowth #Discipline #InteractUp`],
  casing: ['Solved a case study challenge', w => `Today I worked with a team of student builders on a complex case inside InteractUp:\n\n"${w}"\n\nEngineering, medical, law, management and creative streams, one problem, no transactional networking.\n\n#Casing #Leadership #Collaboration #InteractUp`],
  wellness: ['Shared a milestone in Connect Circle', w => `We talk constantly about CVs and career growth. Emotional support is the ultimate soft skill. Today inside Connect Circle:\n\n"${w}"\n\nGroups of 10-12 peers sharing university bottlenecks, career anxieties and milestones in a safe, judgment-free circle.\n\n#MentalHealth #SupportCircles #StudentLife #InteractUp`],
  startup: ['Pitched a startup idea', w => `We tested, iterated and pitched our early-stage startup to fellow builders at the InteractUp Startup Check-ins:\n\n"${w}"\n\nFrom marketing strategy to co-founder matchmaking, we are turning theories into execution.\n\n#Startup #Entrepreneurship #Builders #InteractUp`],
}
export function PostBuilder() {
  const [k, setK] = useState('fluency'), [w, setW] = useState(''), [ok, setOk] = useState(false), text = posts[k][1](w.trim() || 'Describe your win and it appears here.')
  useEffect(() => { if (ok) { const t = setTimeout(() => setOk(false), 2200); return () => clearTimeout(t) } }, [ok])
  return <div className="builder"><div className="form one"><div className="field"><label htmlFor="pk">What did you do?</label><select id="pk" value={k} onChange={e => setK(e.target.value)}>{Object.entries(posts).map(([v, [t]]) => <option key={v} value={v}>{t}</option>)}</select></div><div className="field"><label htmlFor="pw">Your win, in one sentence</label><input id="pw" value={w} maxLength={200} placeholder="I spoke for two minutes without notes." onChange={e => setW(e.target.value)} /></div>
    <button className="btn ink" disabled={!w.trim()} onClick={() => navigator.clipboard.writeText(text).then(() => setOk(true), () => {})}>{ok ? 'Copied' : 'Copy post'}</button></div><div className="say post"><p>{text}</p></div></div>
}
