import type { Metadata } from 'next'
import { Head } from '@/components/Head'
import Link from 'next/link'
import { BenefitDeck } from '@/components/Play'
import { Form } from '@/components/Form'
import { CampusPoster } from '@/components/Tools'
export const metadata: Metadata = { title: 'Colleges', description: 'Open an official InteractUp chapter on your campus.' }
export default function Page() { return <>
  <Head set="colleges" tone="pink"><div className="split"><div><h1>Give your quietest students a microphone.</h1><p className="lead">An official InteractUp College Chapter brings verified campus visibility, student-support R&amp;D, live industry projects, curated internships and international delegation pathways to students across every academic stream.</p><a className="btn ink" href="#request">Request a chapter</a></div><p className="huge"><b>45+</b> campuses reached so far</p></div></Head>
  <section className="wrap body split top"><div><h2 className="big">What your campus gets</h2><p className="lead">Seven benefits for partner colleges. Throw the front one aside to see the next.</p></div><BenefitDeck /></section>
  <section className="band red"><div className="wrap split"><div><h2 className="big">Take a cohort to Delhi for two to seven days.</h2><p className="lead">Live market challenges, mind games and structured observation. From ₹3,000 per student per day, all-inclusive.</p></div><div><Link className="btn ink" href="/immersion">Plan an immersion</Link></div></div></section>
  <section className="wrap body" id="poster"><h2 className="big">No chapter yet? Start the crowd.</h2><p className="lead">Make a poster for your college, put it up, and see who turns up.</p><CampusPoster /></section>
  <section className="wrap body split top" id="request"><div><h2 className="big">Request a chapter</h2><p className="lead">Tell us who you are. Faculty and student leaders are both welcome.</p></div><Form kind="college" send="Request a chapter" fields={[{ name: 'Name', label: 'Your name', auto: 'name' }, { name: 'Contact', label: 'Phone or email', auto: 'email' }, { name: 'College', label: 'College or university', auto: 'organization' }, { name: 'Role', label: 'Your role', type: 'select', options: ['Student', 'Faculty', 'Placement cell', 'Dean or management'] }, { name: 'Message', label: 'What would help your students most?', type: 'area', optional: true }]} /></section></> }
