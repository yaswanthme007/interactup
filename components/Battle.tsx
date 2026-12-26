'use client'
import { useEffect, useRef, useState } from 'react'
import { note, applause } from '@/lib/sound'
import { shuffle } from '@/lib/shuffle'
type Team = { id: number; name: string; pts: number }
const first: Team[] = [{ id: 1, name: 'Front benchers', pts: 0 }, { id: 2, name: 'Last row', pts: 0 }]
/** A scoreboard for a real room: put it on the projector and run a battle. */
export function Battle() {
  const [teams, setTeams] = useState<Team[]>(first), [secs, setSecs] = useState(60), [left, setLeft] = useState<number | null>(null), id = useRef(0), box = useRef<HTMLDivElement>(null), ready = useRef(false)
  useEffect(() => { try { const t = JSON.parse(localStorage.getItem('battle') ?? 'null'); if (Array.isArray(t) && t.length) setTeams(t.slice(0, 6).map((x, i) => ({ id: i + 1, name: String(x.name).slice(0, 28), pts: Math.max(0, Math.min(999, +x.pts || 0)) }))) } catch { /* start fresh */ } ready.current = true; return () => clearInterval(id.current) }, [])
  useEffect(() => { if (ready.current) try { localStorage.setItem('battle', JSON.stringify(teams)) } catch { /* lasts until the page closes */ } }, [teams])
  const top = Math.max(1, ...teams.map(t => t.pts)), score = (k: number, d: number) => { note(d > 0 ? 6 : 1); shuffle(() => setTeams(l => l.map(t => (t.id === k ? { ...t, pts: Math.max(0, Math.min(999, t.pts + d)) } : t)))) }
  const go = () => { clearInterval(id.current); if (left) { setLeft(null); return } const end = Date.now() + secs * 1000; setLeft(secs); note(7); id.current = window.setInterval(() => { const l = Math.max(0, Math.ceil((end - Date.now()) / 1000)); setLeft(l); if (!l) { clearInterval(id.current); applause(0.6) } }, 200) }
  const lead = teams.filter(t => t.pts === top && t.pts > 0)
  return <div className="battle" ref={box}>
    <div className="battle-top"><p className="battle-clock" role="timer">{left === null ? secs : left}<small>{left === null ? 'seconds each' : left ? 'keep talking' : 'time'}</small></p><div><div className="pills on-light" role="group" aria-label="Seconds for each speaker">{[30, 60, 120].map(s => <button key={s} aria-pressed={secs === s} onClick={() => { setSecs(s); setLeft(null); clearInterval(id.current) }}>{s}</button>)}</div><div className="row"><button className="btn ink" onClick={go}>{left ? 'Stop the clock' : 'Start the clock'}</button><button className="btn line-ink" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : box.current?.requestFullscreen?.())}>Fill the screen</button></div></div></div>
    <ol className="podium">{teams.map((t, i) => <li key={t.id} style={{ '--h': t.pts / top, viewTransitionName: 'team-' + t.id } as React.CSSProperties} className={`p${i % 4} ${lead.length === 1 && lead[0].id === t.id ? 'lead' : ''}`}><div className="block" aria-hidden="true"><i /><i /><i /></div><p className="pts">{t.pts}</p><input aria-label={`Team ${i + 1} name`} value={t.name} maxLength={28} onChange={e => setTeams(l => l.map(x => (x.id === t.id ? { ...x, name: e.target.value } : x)))} /><div className="pm"><button onClick={() => score(t.id, -1)} aria-label={`Take a point from ${t.name}`}>−</button><button onClick={() => score(t.id, 1)} aria-label={`Give ${t.name} a point`}>+</button></div></li>)}</ol>
    <div className="row"><button className="plain" disabled={teams.length > 5} onClick={() => shuffle(() => setTeams(l => [...l, { id: Math.max(0, ...l.map(x => x.id)) + 1, name: `Team ${l.length + 1}`, pts: 0 }]))}>Add a team</button><button className="plain" disabled={teams.length < 3} onClick={() => shuffle(() => setTeams(l => l.slice(0, -1)))}>Remove the last</button><button className="plain" onClick={() => shuffle(() => setTeams(l => l.map(t => ({ ...t, pts: 0 }))))}>Back to zero</button><p role="status" className="strong">{lead.length === 1 ? `${lead[0].name} lead${lead[0].name.endsWith('s') ? '' : 's'}.` : lead.length ? 'It’s a tie.' : 'Give the first point.'}</p></div>
  </div>
}
