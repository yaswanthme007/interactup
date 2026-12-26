import type { Metadata } from 'next'
import { Head } from '@/components/Head'
import { Editor } from '@/components/Editor'
export const metadata: Metadata = { title: 'Edit events', description: 'Change the events list without touching code.' }
export default function Page() { return <><Head set="events" tone="red"><h1>Edit the events.</h1><p className="lead">For the InteractUp team. Change what you need and download the file. Nothing here changes the live site by itself.</p></Head><section className="wrap body"><Editor /></section></> }
