'use client'
import Link from 'next/link'
import { useState } from 'react'
import { quiz, programmes } from '@/content/site'
import details from '@/content/programme-details.json'
import { Form } from './Form'

const steps = ['profile', 'priority', 'commitment'] as const
// Same matching rules as InteractUp's current quiz.
function match(a: Record<string, string>) {
  const { profile: p, priority: w } = a
  const ids = w === 'speaking' ? ['fluency-sessions', 'weekend-sessions', 'theatre-group'] : w === 'branding' ? ['linkedin-branding', 'mind-nutrients'] : w === 'friendship' ? ['connect-circle', 'interactup-social', 'theatre-group']
    : p === 'student' ? ['fluency-sessions', 'weekend-sessions', 'connect-circle'] : p === 'mba-ca' ? ['linkedin-branding', 'mind-nutrients'] : p === 'founder' ? ['startup-group', 'blueprint-syndicate', 'linkedin-branding'] : ['connect-circle', 'weekend-sessions']
  const casual = /weekend|bi-weekly|monthly/i
  const list = ids.map(i => details.find(d => d.id === i)!)
  return a.commitment === 'casual' ? [...list].sort((x, y) => +casual.test(y.duration) - +casual.test(x.duration)) : list
}
export function Match() {
  const [n, setN] = useState(0), [a, setA] = useState<Record<string, string>>({})
  const label = (k: (typeof steps)[number]) => (quiz[k].options as readonly (readonly string[])[]).find(o => o[0] === a[k])?.[1] ?? ''
  if (n < 3) { const k = steps[n], s = quiz[k]
    return <div className="match"><div className="ask" key={k}>
      <p className="hint">Question {n + 1} of 3</p><h1 tabIndex={-1} ref={el => { if (n) el?.focus() }}>{s.q}</h1>
      <ul>{s.options.map(([v, t, sub]) => <li key={v}><button onClick={() => { setA(x => ({ ...x, [k]: v })); setN(n + 1) }} aria-pressed={a[k] === v}><b>{t}</b><span>{sub}</span></button></li>)}</ul>
      {n > 0 && <button className="plain" onClick={() => setN(n - 1)}>Back</button>}</div>
      <ol className="so-far" aria-label="Your answers">{steps.map((x, i) => <li key={x} className={i < n ? 'in' : ''}>{i < n ? label(x) : <span className="typing" aria-hidden="true"><i /><i /><i /></span>}</li>)}</ol>
    </div> }
  const m = match(a), prog = (id: string) => programmes.find(p => p.details?.includes(id))!
  return <div className="matched"><div>
    <p className="hint">{steps.map(label).join(', ')}</p><h1 tabIndex={-1} ref={el => el?.focus()}>Start with {m[0].name}.</h1>
    <p className="lead">{m[0].desc}</p><p>{m[0].details}</p><dl><div><dt>Cost</dt><dd>{m[0].cost}</dd></div><div><dt>Rhythm</dt><dd>{m[0].duration}</dd></div></dl>
    <div className="row"><a className="btn ink" href={m[0].applyUrl} target="_blank" rel="noopener">Apply now</a><button className="plain" onClick={() => { setN(0); setA({}) }}>Start over</button></div>
    <h2>Also a good fit</h2><ul className="also">{m.slice(1).map(x => <li key={x.id}><Link href={'/programs#' + prog(x.id).id}><b>{x.name}</b><span>{x.cost}, {x.duration.toLowerCase()}</span></Link></li>)}</ul></div>
    <div className="card-form"><h2>Or leave your details</h2><p>Someone from the community can write to you first.</p>
      <Form kind="join" send="Send my details" extra={{ 'Best match': m[0].name, About: label('profile'), Goal: label('priority'), Time: label('commitment') }} fields={[{ name: 'Name', label: 'Your name', auto: 'name' }, { name: 'Contact', label: 'Phone or email', auto: 'email' }, { name: 'City', label: 'City', optional: true, auto: 'address-level2' }]} /></div>
  </div>
}
