import type { Metadata } from 'next'
import { Head } from '@/components/Head'
import { Record } from '@/components/Record'
export const metadata: Metadata = { title: 'Practice record', description: 'A self-recorded practice record.' }
export default function Page() { return <Head set="join" tone="pink" full mirror={false}><Record /></Head> }
