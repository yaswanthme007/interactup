import type { Metadata } from 'next'
import { Head } from '@/components/Head'
import impact from '@/content/impact.json'
import people from '@/content/committee.json'
import { TellYours } from '@/components/Tools'
import { committeeBenefits, faq, links } from '@/content/site'
export const metadata: Metadata = { title: 'About', description: 'The mission, milestones and people behind InteractUp.' }
export default function Page() { return <>
  <Head set="about" tone="pink"><h1>A place to practise being heard.</h1><p className="lead">{impact.heroLead}</p></Head>
  <section className="wrap body"><h2 className="big">So far</h2><dl className="stats on-white">{impact.metrics.map(m => <div key={m.id}><dt>{m.label}<small>{m.sub}</small></dt><dd>{m.num}</dd></div>)}</dl><p className="hint">Figures as published in InteractUp’s own impact report.</p>
    <ul className="miles">{impact.hallOfFame.map(h => <li key={h.id}><h3>{h.title}</h3><p>{h.desc}</p></li>)}</ul></section>
  <section className="band blue"><div className="wrap"><h2 className="big">What we hold on to</h2><dl className="pillars">{impact.pillars.map(p => <div key={p.id}><dt>{p.title}</dt><dd>{p.desc}</dd></div>)}</dl></div></section>
  <section className="wrap body" id="committee"><h2 className="big">National Core Committee</h2><p className="lead">{people[0].tenure.replace(' - ', ' to ')}. United by a shared purpose of empowering individuals, nurturing talent, and creating opportunities for growth.</p>
    <ul className="people">{people.map((p, i) => <li key={p.name} tabIndex={0}><div className={`pic c${i % 4}`}>{p.image ? <img src={`/img/${p.image}.webp`} alt="" loading="lazy" /> : <span aria-hidden="true">{p.name[0]}</span>}<p>{p.trait.split(' | ').join('. ')}.</p></div><h3>{p.name}</h3><p>{p.role}</p></li>)}</ul></section>
  <section className="band dark" id="benefits"><div className="wrap"><h2 className="big">If you join the committee</h2><p className="lead">Benefits for National Core Committee members who volunteer for the NGO, as InteractUp publishes them.</p><div className="faq on-ink">{committeeBenefits.map(([a, b]) => <details key={a}><summary>{a}</summary><p>{b}</p></details>)}</div><a className="btn" href={`https://wa.me/${links.whatsappNumber}?text=${encodeURIComponent('Hi! I want to volunteer and become a Core Committee member.')}`} target="_blank" rel="noopener">Volunteer for the committee</a></div></section>
  <section className="wrap body" id="yours"><h2 className="big">The first time you spoke up</h2><p className="lead">Somebody in the last row needs to hear it.</p><TellYours /></section>
  <section className="wrap body"><h2 className="big">Questions</h2><div className="faq">{faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
    <h2 className="big mt">Talk to the team</h2><div className="row"><a className="btn ink" href={`https://wa.me/${links.whatsappNumber}`} target="_blank" rel="noopener">Chat on WhatsApp</a><a className="btn line-ink" href={links.linkedin} target="_blank" rel="noopener">LinkedIn</a><a className="btn line-ink" href={links.instagram} target="_blank" rel="noopener">Instagram</a></div></section></> }
