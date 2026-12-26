import type { Metadata } from 'next'
import { Head } from '@/components/Head'
import { Booth } from '@/components/Booth'
import { faq } from '@/content/site'
export const metadata: Metadata = { title: 'Speak', description: 'One random topic, thirty seconds, honest feedback. Runs in your browser.' }
export default function Page() { return <><Head set="speak" tone="dark" full mirror={false} anchor=".booth-bubble"><Booth /></Head>
  <section className="wrap body"><h2 className="big">People ask</h2><div className="faq">{faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section></> }
