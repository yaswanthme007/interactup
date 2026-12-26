import type { Metadata } from 'next'
import { Head } from '@/components/Head'
import { Ladder, PostBuilder } from '@/components/Play'
import { links } from '@/content/site'
export const metadata: Metadata = { title: 'Streak ladder', description: 'Win competitions, climb the ladder, and never lose your rank for losing a match.' }
export default function Page() { return <>
  <Head set="streak" tone="dark"><h1>Lose a match. Keep your rank.</h1><p className="lead">Win soft-skill competitions, fluency debates and showcases to climb from Bronze 2 to Gold 1. Each rank comes with a certificate that can be verified. Try it below.</p><Ladder /></Head>
  <section className="wrap body"><h2 className="big">Three rules</h2><dl className="pillars"><div><dt>Pauses on loss</dt><dd>Losing does not reset your rank. Your level is saved.</dd></div><div><dt>Resume journey</dt><dd>Your next victory picks up exactly where your streak paused.</dd></div><div><dt>LinkedIn verification</dt><dd>Every certificate includes a secure database verification ID for resumes and job applications.</dd></div></dl></section>
  <section className="wrap body split top"><div><h2 className="big">Tell LinkedIn</h2><p className="lead">Turn a win into a post you would actually publish.</p></div><PostBuilder /></section>
  <section className="band blue"><div className="wrap split"><div><h2 className="big">Certificates and the Streak Arena</h2><p className="lead">Recruiters and colleges can check a certificate by its ID. In the arena, each central event victory mints one permanent block on a growing landmass, and official 1v1 challenges transfer ownership between players. Both run on InteractUp’s live site.</p></div><div><a className="btn ink" href={links.arena} target="_blank" rel="noopener">Open the Streak Arena</a></div></div></section></> }
