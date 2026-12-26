import type { Metadata } from 'next'
import { Head } from '@/components/Head'
import Link from 'next/link'
import { EventList, Gallery } from '@/components/Events'
import { TeamUp } from '@/components/Tools'
import { announcements } from '@/content/site'
export const metadata: Metadata = { title: 'Events', description: 'Competitions you can enter now, with real closing dates, plus reels and posters from past events.' }
export default function Page() { return <>
  <Head set="events" tone="red"><h1>Don’t just watch. Jump in.</h1><p className="lead">Competitions, workshops and challenges you can enter. Closing dates come from the live event pages.</p></Head>
  <section className="wrap body"><EventList /></section>
  <section className="wrap body" id="team"><h2 className="big">Missing a teammate?</h2><p className="lead">Say what you bring and what you need. We write the message.</p><TeamUp /></section>
  <section className="band blue"><div className="wrap"><h2 className="big">It has been loud in here.</h2><p className="lead">Masterclasses, mock presses, debate battles and offline meetups.</p><Gallery /></div></section>
  <section className="wrap body"><h2 className="big">Announcements</h2><ul className="news">{announcements.map(a => <li key={a.title}><p className="hint">{a.date}, {a.tag.toLowerCase()}</p><h3>{a.title}</h3><p>{a.text}</p>{a.action && <a className="link" href={a.action.href} target="_blank" rel="noopener">{a.action.label}</a>}</li>)}</ul>
  <p className="aside">Keep winning? <Link className="link" href="/streak">See how the streak ladder works</Link>.</p></section></> }
