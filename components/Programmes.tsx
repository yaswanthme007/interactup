'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { programmes, groups, startupGuide, nutrientsGuide, type Group } from '@/content/site'
import details from '@/content/programme-details.json'
import { shuffle } from '@/lib/shuffle'

export function Programmes() {
  const [group, setGroup] = useState<Group | 'all'>('all'), [open, setOpen] = useState<string | null>(null)
  useEffect(() => {
    const g = new URLSearchParams(location.search).get('group'); if (groups.some(x => x.id === g)) setGroup(g as Group)
    const f = () => { const h = location.hash.slice(1); if (programmes.some(p => p.id === h)) { setGroup('all'); setOpen(h); setTimeout(() => document.getElementById(h)?.scrollIntoView({ block: 'start' }), 80) } }
    f(); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f)
  }, [])
  return <>
    <div className="chips big-chips" role="group" aria-label="What do you want to do?"><button aria-pressed={group === 'all'} onClick={() => shuffle(() => setGroup('all'))}>All 13</button>{groups.map(g => <button key={g.id} className={g.id} aria-pressed={group === g.id} onClick={() => shuffle(() => setGroup(g.id))}>{g.name}<small>{g.line}</small></button>)}</div>
    <ul className="progs">{programmes.filter(p => group === 'all' || p.group === group).map(p => {
      const more = (p.details ?? []).map(d => details.find(x => x.id === d)!), is = open === p.id
      return <li key={p.id} id={p.id} className={`${p.group} ${is ? 'is-open' : ''}`} style={{ viewTransitionName: 'p-' + p.id }}>
        <h3><button aria-expanded={is} aria-controls={p.id + '-in'} onClick={() => shuffle(() => { setOpen(is ? null : p.id); history.replaceState(null, '', is ? location.pathname : '#' + p.id) })}>{p.name}<i aria-hidden="true" /></button></h3>
        <p className="tag">{p.tag}{more[0] && <b>{more.map(m => m.cost)[0]}</b>}</p>
        <div id={p.id + '-in'} hidden={!is} className="inside"><p className="strong">{p.desc}</p>
          {more.map(m => <section key={m.id}>{more.length > 1 && <h4>{m.name}</h4>}<p>{m.desc}</p><p>{m.details}</p><dl><div><dt>Cost</dt><dd>{m.cost}</dd></div><div><dt>Rhythm</dt><dd>{m.duration}</dd></div><div className="wide"><dt>What you get</dt><dd>{m.benefits}</dd></div></dl></section>)}
          {p.id === 'startup' && <dl>{startupGuide.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>}
          {p.id === 'nutrients' && <><p>{nutrientsGuide.how}</p><ul className="ticks">{nutrientsGuide.points.map(x => <li key={x}>{x}</li>)}</ul></>}
          <div className="row">{p.actions.map((a, i) => a.href.startsWith('/') ? <Link key={a.label} className="btn ink" href={a.href}>{a.label}</Link> : <a key={a.label} className={`btn ${i ? 'line-ink' : 'ink'}`} href={a.href} target="_blank" rel="noopener">{a.label}</a>)}</div>
        </div></li> })}</ul>
  </>
}
