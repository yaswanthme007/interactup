'use client'
import Link from 'next/link'
import { useSyncExternalStore } from 'react'
import { tame, unpack } from '@/lib/share'
const n = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max ? Math.round(v) : null)
export function Record() {
  const h = useSyncExternalStore(f => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, () => location.hash, () => ''), m = h.match(/^#r=(.+)$/), d = m ? (unpack(m[1]) as any) : null, v = d && { days: n(d.d, 9999), best: n(d.b, 9999), min: n(d.m, 99999), rounds: n(d.r, 99999), at: n(d.t, 4e12) }
  if (!v || Object.values(v).some(x => x === null)) return <><h1>No record here.</h1><p className="lead">This page shows a practice record when you scan the code on one. Make your own by practising.</p><div className="row"><Link className="btn ink" href="/hall">Step onto the stage</Link></div></>
  return <><h1>{tame(d.n, 40) || 'Someone'} kept showing up.</h1><p className="lead">Up to {new Date(v.at!).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}.</p><dl className="stats"><div><dt>days practised</dt><dd>{v.days}</dd></div><div><dt>days in a row</dt><dd>{v.best}</dd></div><div><dt>minutes of talking</dt><dd>{v.min}</dd></div><div><dt>rounds</dt><dd>{v.rounds}</dd></div></dl><p className="hint">These numbers were recorded by the person’s own browser and are carried in the link. We haven’t checked them, and this isn’t a certificate from InteractUp.</p><div className="row"><Link className="btn ink" href="/hall">Start yours</Link></div></>
}
