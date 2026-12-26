import type { Metadata } from 'next'
import { Hall } from '@/components/Hall'
export const metadata: Metadata = { title: 'The hall', description: 'A stage in your browser. Speeches, debates, interviews and tongue twisters, in five languages.' }
export default function Page() { return <Hall /> }
