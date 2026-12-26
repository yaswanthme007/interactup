import type { Metadata } from 'next'
import { Head } from '@/components/Head'
import { Tracks } from '@/components/Play'
import { Form } from '@/components/Form'
import { Brief } from '@/components/Tools'
import { stats, tracks } from '@/content/site'
export const metadata: Metadata = { title: 'Partners', description: 'Audits, youth research, campus activation and managed competitions, run by student teams across India.' }
export default function Page() { return <>
  <Head set="partners" tone="blue"><h1>Your next field team is in a classroom.</h1><p className="lead">Vetted, pan-India cohorts of student leaders carry out structured on-ground assignments: audits, research, campus launches and national competitions.</p><a className="btn ink" href="#propose">Propose a project</a></Head>
  <section className="wrap body"><h2 className="big">Six ways to work together</h2><Tracks /></section>
  <section className="band dark"><div className="wrap"><h2 className="big">The reach behind it</h2><dl className="stats">{stats.map(s => <div key={s.label}><dt>{s.label}</dt><dd>{s.n.toLocaleString('en-IN')}{s.suffix}</dd></div>)}</dl><p className="hint">Figures as published by InteractUp.</p></div></section>
  <section className="wrap body" id="brief"><h2 className="big">Write the brief in five taps</h2><p className="lead">Pick what fits. Send it, or take it to your next meeting.</p><Brief /></section>
  <section className="wrap body split top" id="propose"><div><h2 className="big">Propose a project</h2><p className="lead">A few lines are enough. What do you need done, where, and by when?</p></div><Form kind="partner" send="Send proposal" fields={[{ name: 'Name', label: 'Your name', auto: 'name' }, { name: 'Contact', label: 'Work email or phone', auto: 'email' }, { name: 'Company', label: 'Company or brand', auto: 'organization' }, { name: 'Project', label: 'Closest fit', type: 'select', options: [...tracks.map(t => t.name), 'Something else'] }, { name: 'Message', label: 'What do you need?', type: 'area' }]} /></section></> }
