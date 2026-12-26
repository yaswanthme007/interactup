import type { Metadata } from 'next'
import { Progress } from '@/components/Progress'
export const metadata: Metadata = { title: 'Your garland', description: 'Your practice, one marigold a day. Kept only in your browser.' }
export default function Page() { return <Progress /> }
