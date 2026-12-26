import type { Metadata } from 'next'
import { Head } from '@/components/Head'
import Link from 'next/link'
import { Programmes } from '@/components/Programmes'
export const metadata: Metadata = { title: 'Programs', description: 'Thirteen programmes to speak, learn, build and belong. Most are free.' }
export default function Page() { return <><Head set="programs" tone="blue"><h1>What do you want to get good at?</h1><p className="lead">Thirteen programmes, from conquering stage fear and financial valuation to live industry projects and global exchanges. Pick a verb.</p></Head><section className="wrap body"><Programmes /><p className="aside">Not sure? <Link className="link" href="/join">Answer three questions</Link> and we’ll point you to one.</p></section></> }
