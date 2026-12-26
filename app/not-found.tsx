import Link from 'next/link'
import { Head } from '@/components/Head'
export const metadata = { title: 'Page not found' }
export default function NotFound() { return <Head set="lost" tone="dark" full><h1>Lost your train of thought?</h1><p className="lead">Happens to every speaker. This page doesn’t exist, but these do.</p><div className="row"><Link className="btn" href="/">Start again</Link><Link className="btn line" href="/programs">Browse programmes</Link></div></Head> }
