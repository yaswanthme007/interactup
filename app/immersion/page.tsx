import type { Metadata } from 'next'
import { Head } from '@/components/Head'
import { immersion as d } from '@/content/site'
import { Estimator, MindGames, Itinerary, Landmarks } from '@/components/Play'
export const metadata: Metadata = { title: 'Delhi immersion', description: 'A 2 to 7 day university immersion in New Delhi: live markets, mind games and real feedback.' }
const Defs = ({ x }: { x: string[][] }) => <dl className="pillars">{x.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
const Tags = ({ x }: { x: string[] }) => <ul className="tags">{x.map(t => <li key={t}>{t}</li>)}</ul>
export default function Page() { return <>
  <Head set="immersion" tone="red"><div className="split"><div><h1>Leave the classroom. Take Delhi with you.</h1><p className="lead">{d.lead}</p><a className="btn ink" href="#cost">Estimate the cost</a></div><dl className="facts">{d.facts.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl></div></Head>
  <section className="wrap body"><h2 className="big">Every module runs in four steps</h2><ol className="cycle">{d.cycle.map(([a, b]) => <li key={a}><h3>{a}</h3><p>{b}</p></li>)}</ol><h3 className="mt">What students practise</h3><Tags x={d.competencies} /></section>
  <section className="band dark"><div className="wrap split top"><div><h2 className="big">The Real Delhi Market Challenge</h2><p className="lead">{d.market.text}</p></div><Tags x={d.market.list} /></div></section>
  <section className="wrap body"><h2 className="big">Ten mind games</h2><p className="lead">Tap one to see what it tests. Many more custom formats are calibrated to your department.</p><MindGames /></section>
  <section className="band blue"><div className="wrap"><h2 className="big">Stages with consequences</h2><Defs x={d.arenas} /><p className="lead mt">{d.credits.text}</p><Tags x={d.credits.list} /></div></section>
  <section className="wrap body"><h2 className="big">Day by day</h2><Itinerary /><h3 className="mt">Evenings</h3><Defs x={d.evenings} /></section>
  <section className="wrap body"><h2 className="big">Places you’ll stand in</h2><Landmarks /></section>
  <section className="band pink" id="cost"><div className="wrap"><h2 className="big">What it costs</h2><Estimator /></div></section>
  <section className="wrap body split top"><div><h2 className="big">Included</h2><ul className="ticks">{d.covered.map(x => <li key={x}>{x}</li>)}</ul></div><div><h2 className="big">What students leave with</h2><ul className="ticks">{d.outcomes.map(x => <li key={x}>{x}</li>)}</ul></div></section>
  <section className="wrap body"><h2 className="big">Afterwards</h2><Defs x={d.after} /><p className="hint">Subject to respective event eligibility and selection.</p></section></> }
