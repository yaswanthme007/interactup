import Link from 'next/link'
import { Story } from '@/story/Story'
import { OpenNow } from '@/components/Events'
import { HallStory } from '@/components/HallStory'
import { Faces } from '@/components/Faces'
import { Spoken } from '@/components/Words'
import { promises, intro } from '@/content/site'
import impact from '@/content/impact.json'

export default function Home() {
  return <>
    <Story />
    <HallStory />
    <Faces />
    <section className="wrap after"><h2 className="big">Open right now</h2><OpenNow /><p><Link className="link" href="/events">All competitions, reels and announcements</Link></p></section>
    <section className="band dark"><div className="wrap">
      <h2 className="sr">What InteractUp is</h2><Spoken text={intro} />
      <div className="promise">{promises.map(p => <article key={p.who}><h3>{p.who}</h3><p className="strong">{p.title}</p><p>{p.text}</p></article>)}</div>
    </div></section>
    <section className="wrap after"><h2 className="big">In their own words</h2>
      <div className="quotes">{impact.testimonials.map((t, i) => <figure key={t.id} className={`say s${i}`}><blockquote>{t.quote}</blockquote><figcaption><b>{t.name}</b> {t.role}</figcaption></figure>)}</div>
    </section>
  </>
}
