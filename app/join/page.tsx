import type { Metadata } from 'next'
import { Head } from '@/components/Head'
import { Match } from '@/components/Match'
import { links } from '@/content/site'
export const metadata: Metadata = { title: 'Join', description: 'Three questions, then the InteractUp programme that suits you.' }
export default function Page() { return <><Head set="join" tone="pink" full mirror={false}><Match /></Head>
  <section className="wrap body slim"><h2 className="big">Rather just walk in?</h2><p className="lead">The WhatsApp community is the main entry point. Say hi, and join the weekend debates.</p><a className="btn ink" href={links.whatsapp} target="_blank" rel="noopener">Join the WhatsApp community</a></section></> }
